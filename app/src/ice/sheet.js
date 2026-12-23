// Code with its changes and a scroller that follows its end. The looks are in sheet.css, the markup in CATALOG.md.
import { motionAllowed } from './spring.js'
import { words } from './words.js'

/* ---------------------------------------------------------------- Code */

/** @typedef {{kind:string, text:string, number?:number, mark?:[number, number], quiet?:number}} Line */

const word = /[\p{L}\p{N}_]/u
/** The part in which two lines differ, whole words. Lines with little in common have no such part. @returns {[number, number]} */
function middle(a, b) {
  const most = Math.min(a.length, b.length)
  let start = 1, end = 0
  while (start < most && a[start] === b[start]) start++
  while (end < most - start && a.at(-1 - end) === b.at(-1 - end)) end++
  const whole = (text, at) => word.test(text[at - 1] ?? '') && word.test(text[at] ?? '')
  while (start > 1 && (whole(a, start) || whole(b, start))) start--
  while (end && (whole(a, a.length - end) || whole(b, b.length - end))) end--
  const same = a.slice(1, start).trim().length + (end ? a.slice(-end).trim().length : 0)
  return same / Math.max(1, Math.max(a.trim().length, b.trim().length) - 1) < .4 ? [0, 0] : [start, end]
}

/** A diff as `git diff` prints it, one file or many, or bare lines that begin with + and -. @param {string} text @returns {Line[]} */
export function readDiff(text) {
  const rows = /** @type {Line[]} */ ([]), strict = /^@@ -\d/m.test(text)
  let before = 1, after = 1, left = strict ? 0 : Infinity, right = left
  for (const line of text.split('\n')) {
    const part = line.match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/)
    if (part) {
      [before, left, after, right] = [Number(part[1]), Number(part[2] ?? 1), Number(part[3]), Number(part[4] ?? 1)]
      rows.push({kind:'@', text:line})
    } else if (/^diff --git /.test(line)) {
      // Everything before the name is kept for copying and not shown.
      const at = line.lastIndexOf(' b/')
      rows.push({kind:'file', text:line, quiet:at < 0 ? 11 : at + 3})
      if (strict) left = right = 0
    } else if (line[0] === '\\') rows.push({kind:'note', text:line})
    else if (strict ? left <= 0 && right <= 0 : /^(---|\+\+\+|index|(new|deleted) file) /.test(line) && before === 1 && after === 1) rows.push({kind:'head', text:line})
    else if (line[0] === '+') { rows.push({kind:'+', text:line, number:after++}); right-- }
    else if (line[0] === '-') { rows.push({kind:'-', text:line, number:before++}); left-- }
    else { rows.push({kind:' ', text:line, number:after}); before++; after++; left--; right-- }
  }
  // As many lines went as came: they answer each other one by one.
  for (let i = 0; i < rows.length; i++) if (rows[i].kind === '-') {
    let went = 0, came = 0
    while (rows[i + went]?.kind === '-') went++
    while (rows[i + went + came]?.kind === '+') came++
    if (went === came && went <= 40) for (let k = 0; k < went; k++) {
      const a = rows[i + k], b = rows[i + went + k], [start, end] = middle(a.text, b.text)
      if (!start) continue
      if (a.text.length - end > start) a.mark = [start, a.text.length - end]
      if (b.text.length - end > start) b.mark = [start, b.text.length - end]
    }
    i += went + came - 1
  }
  return rows
}

let count = 0
/** @param {HTMLElement} el */
function mountSource(el) {
  const doc = el.ownerDocument, pre = /** @type {HTMLElement|null} */ (el.querySelector(':scope > pre'))
  if (!pre) return null
  const code = () => /** @type {HTMLElement} */ (pre.querySelector(':scope > code') ?? pre)
  const make = (tag, className, text = '') => Object.assign(doc.createElement(tag), {className, textContent:text})

  /** The numbers and the marks. The text itself stays the same letter for letter: it is what gets copied and what a framework compares. */
  function lines() {
    const box = code(), mode = el.dataset.iceSource, text = box.textContent
    if (mode !== 'diff' && mode !== 'lines') { if (box.querySelector(':scope > .ice-line')) box.textContent = text; return null }
    const body = text.endsWith('\n') ? text.slice(0, -1) : text, first = Number(el.dataset.iceFrom ?? 1) || 1
    const rows = mode === 'diff' ? readDiff(body) : body.split('\n').map((line, i) => /** @type {Line} */ ({kind:'', text:line, number:first + i}))
    const named = el.querySelector(':scope > figcaption') && rows.filter(row => row.kind === 'file').length < 2
    const list = doc.createDocumentFragment()
    rows.forEach((row, i) => {
      const line = make('span', 'ice-line'), end = i < rows.length - 1 || text.endsWith('\n') ? '\n' : ''
      if (row.kind) line.dataset.line = row.kind
      if (row.number) line.dataset.number = String(row.number)
      line.hidden = row.kind === 'head' || row.kind === 'file' && !!named
      if (row.quiet) {
        const quiet = make('span', '', row.text.slice(0, row.quiet))
        quiet.hidden = true
        line.append(quiet, row.text.slice(row.quiet) + end)
      } else if (row.mark) line.append(row.text.slice(0, row.mark[0]), make('mark', '', row.text.slice(...row.mark)), row.text.slice(row.mark[1]) + end)
      else line.textContent = row.text + end
      list.append(line)
    })
    box.style.setProperty('--ice-digits', String(Math.max(2, ...rows.map(row => String(row.number ?? '').length))))
    box.replaceChildren(list)
    return rows
  }

  /** The copy button and how much has changed. @param {Line[]|null} rows */
  function face(rows) {
    const name = /** @type {HTMLElement|null} */ (el.querySelector(':scope > figcaption')), say = words(el), box = code()
    box.id ||= 'ice-source-' + ++count
    const place = name ?? el
    if (!place.querySelector(':scope > .ice-source-copy')) {
      const button = /** @type {HTMLButtonElement} */ (make('button', 'ice-quiet ice-square ice-source-copy'))
      button.type = 'button'
      button.setAttribute('aria-label', say.copy)
      button.dataset.iceCopy = '#' + box.id
      button.innerHTML = '<i data-ice-icon="copy"></i>'
      place.append(button)
    }
    let sum = name?.querySelector(':scope > .ice-changes')
    if (!rows || el.dataset.iceSource !== 'diff') return sum?.remove()
    if (!name) return
    const plus = rows.filter(row => row.kind === '+').length, minus = rows.filter(row => row.kind === '-').length
    if (!sum) name.insertBefore(sum = make('span', 'ice-changes'), name.children[1] ?? name.firstElementChild)
    sum.setAttribute('role', 'img')
    sum.setAttribute('aria-label', `${say.added}: ${plus}, ${say.removed}: ${minus}`)
    sum.replaceChildren(make('span', '', '+' + plus), make('span', '', '\u2212' + minus))
  }

  // A long block is read with the keyboard too.
  if (!pre.hasAttribute('tabindex')) pre.tabIndex = 0
  const watched = {childList:true, characterData:true, subtree:true}
  const draw = () => {
    observer.disconnect()
    face(lines())
    observer.observe(pre, watched)
    observer.observe(el, {attributes:true, attributeFilter:['data-ice-source', 'data-ice-from'], childList:true})
  }
  const observer = new MutationObserver(draw)
  draw()
  return {destroy() { observer.disconnect() }}
}

/* ---------------------------------------------------------------- Follow */

/** Stays at the end while new lines come. Someone who scrolled up to read stays where they are; at the end it follows again. @param {HTMLElement} el */
function mountFollow(el) {
  const events = new AbortController()
  let following = true, last = 0
  const rest = () => el.scrollHeight - el.clientHeight - el.scrollTop
  const go = smooth => { if (following && rest() > 0) el.scrollTo({top:el.scrollHeight, behavior:smooth && rest() < el.clientHeight && motionAllowed(el) ? 'smooth' : 'instant'}) }
  // Its own way down is long: only a step up says that a person took over.
  el.addEventListener('scroll', () => {
    if (rest() < 24) following = true
    else if (el.scrollTop < last - 1) following = false
    last = el.scrollTop
  }, {signal:events.signal, passive:true})
  const lines = new MutationObserver(records => {
    const added = records.flatMap(record => [...record.addedNodes]).filter(node => node.nodeType === 1 && /** @type {Element} */ (node).matches('.ice-log > *, .ice-feed > *'))
    if (added.length < 12 && motionAllowed(el)) for (const node of added) /** @type {Element} */ (node).animate([{opacity:0}, {opacity:1}], {duration:240, easing:'ease-out'})
    go(true)
  })
  lines.observe(el, {childList:true, characterData:true, subtree:true})
  const size = new ResizeObserver(() => go(false))
  size.observe(el)
  if (!el.hasAttribute('tabindex')) el.tabIndex = 0
  go(false)
  return {destroy() { events.abort(); lines.disconnect(); size.disconnect() }}
}

/** Mounted by mountIce. @param {HTMLElement} root */
export function mountSheets(root) {
  /** @type {Map<Element, {destroy:()=>void}>} */
  const mounted = new Map()
  const add = (selector, mount) => { for (const el of root.querySelectorAll(selector)) if (!mounted.has(el)) { const handle = mount(el); if (handle) mounted.set(el, handle) } }
  function scan() {
    for (const [el, handle] of mounted) if (!root.contains(el)) { handle.destroy(); mounted.delete(el) }
    add('.ice-source', mountSource)
    add('[data-ice-follow]', mountFollow)
  }
  scan()
  return Object.assign(() => { for (const handle of mounted.values()) handle.destroy() }, {scan})
}
