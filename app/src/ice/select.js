// A native <select> that can be searched. The select stays: its value, label, form and events work as usual,
// only its list is ours. The marker glides on Animate UI's Highlight spring. See CATALOG.md.
import { mountHighlight } from './highlight.js'
import { easeHeight } from './live.js'
import { mountPopover } from './presets.js'
import { words } from './words.js'

let serial = 0
const plain = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** @param {HTMLSelectElement} select Marked data-ice-search. Its text, if any, is the hint of the search field. */
export function mountSelect(select) {
  const doc = select.ownerDocument, events = new AbortController(), {signal} = events, id = 'ice-select-' + ++serial
  const box = /** @type {HTMLElement} */ (select.closest('.ice-field') ?? select), hint = select.dataset.iceSearch || words(select).find
  // The list lines up with the whole field, not with the text in it.
  box.setAttribute('data-ice-anchor', '')
  const panel = doc.createElement('div')
  panel.className = 'ice-select ice-layer'
  panel.setAttribute('role', 'dialog')
  panel.innerHTML = `<div class="ice-ask"><svg class="ice-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>
    <input role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="${id}" autocomplete="off" spellcheck="false"></div><div class="ice-found" id="${id}" role="listbox"></div>`
  const field = panel.querySelector('input'), list = /** @type {HTMLElement} */ (panel.querySelector('.ice-found'))
  field.placeholder = hint
  for (const el of [field, list, panel]) el.setAttribute('aria-label', select.getAttribute('aria-label') || select.labels?.[0]?.querySelector('span')?.textContent || hint)
  box.after(panel)

  let found = [], at = 0
  const options = () => /** @type {HTMLElement[]} */ ([...list.querySelectorAll('[role=option]')])
  function aim(index, scroll = false) {
    at = index
    options().forEach((el, i) => el.toggleAttribute('data-aim', i === at))
    const el = options()[at]
    el ? field.setAttribute('aria-activedescendant', el.id) : field.removeAttribute('aria-activedescendant')
    if (scroll) el?.scrollIntoView({block:'nearest'})
  }
  function fill() {
    const want = plain(field.value.trim())
    found = [...select.options].filter(option => !option.hidden && (option.value || !want) && plain(option.text).includes(want))
    list.replaceChildren(...list.querySelectorAll(':scope > .ice-highlight'))
    let group = null
    found.forEach((option, i) => {
      const parent = option.parentElement === select ? null : /** @type {HTMLOptGroupElement} */ (option.parentElement)
      if (parent && parent !== group) list.append(Object.assign(doc.createElement('h3'), {textContent:parent.label}))
      group = parent
      const el = doc.createElement('div')
      el.id = `${id}-${i}`
      el.setAttribute('role', 'option')
      el.setAttribute('aria-selected', String(option.selected))
      if (option.disabled || parent?.disabled) el.setAttribute('aria-disabled', 'true')
      el.append(Object.assign(doc.createElement('span'), {textContent:option.text}))
      if (option.dataset.note) el.append(Object.assign(doc.createElement('small'), {textContent:option.dataset.note}))
      list.append(el)
    })
    if (!found.length) list.append(Object.assign(doc.createElement('div'), {className:'ice-empty', textContent:words(select).nothing}))
    list.scrollTop = 0
    aim(want ? 0 : Math.max(0, found.findIndex(option => option.selected)), !want)
  }
  const marker = mountHighlight(list, {mode:'value', items:'[role=option]', selected:'[data-aim]', spring:{stiffness:350, damping:35}})
  const popover = mountPopover(select, panel, {onOpen() {
    panel.style.width = Math.max(200, box.offsetWidth) + 'px'
    field.value = ''
    fill()
    // The panel has to be in place before it may take the focus, or the page would scroll to where it was.
    queueMicrotask(() => { field.focus({preventScroll:true}); aim(at, true) })
  }})
  function choose(index) {
    const option = found[index]
    if (!option || option.disabled) return
    popover.close({focus:true})
    if (option.selected) return
    option.selected = true
    for (const type of ['input', 'change']) select.dispatchEvent(new Event(type, {bubbles:true}))
  }

  // The browser's own list stays shut: a mouse opens it on press, a finger after the touch, keys at once.
  select.addEventListener('mousedown', event => { if (!select.disabled) { event.preventDefault(); select.focus() } }, {signal})
  select.addEventListener('touchend', event => { if (!select.disabled && event.cancelable) { event.preventDefault(); popover.toggle() } }, {signal})
  select.addEventListener('keydown', event => {
    const letter = event.key.length === 1 && event.key !== ' ' && !event.metaKey && !event.ctrlKey && !event.altKey
    if (!letter && !['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) return
    event.preventDefault()
    popover.open()
    if (letter) queueMicrotask(() => { field.value = event.key; fill() })
  }, {signal})
  field.addEventListener('input', () => easeHeight(list, fill), {signal})
  field.addEventListener('keydown', event => {
    if (event.isComposing) return
    const step = {ArrowDown:1, ArrowUp:-1}[event.key]
    if (step && found.length) { event.preventDefault(); aim((at + step + found.length) % found.length, true) }
    if (event.key === 'Enter') { event.preventDefault(); choose(at) }
    if (event.key === 'Tab') popover.close({focus:true})
  }, {signal})
  const index = event => options().indexOf(event.target.closest('[role=option]'))
  list.addEventListener('pointermove', event => { const i = index(event); if (i >= 0 && i !== at) aim(i) }, {signal})
  list.addEventListener('click', event => { const i = index(event); if (i >= 0) choose(i) }, {signal})
  return {destroy() {
    events.abort()
    marker.destroy()
    popover.destroy()
    panel.remove()
    box.removeAttribute('data-ice-anchor')
  }}
}
