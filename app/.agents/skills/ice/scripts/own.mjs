// What a project made or brought by itself although it belongs to Ice: icons, colors, libraries of parts.
// A comment "ice-own: why" lets through its line, the next one and the block that opens there; "ice-own-file: why" the whole file.
import { extname } from 'node:path'

const list = words => words.trim().split(/\s+/)
/** Packages by what Ice has instead. A star ends the beginning of a name. */
const libraries = {
  icons:list(`lucide* @lucide/* react-icons @heroicons/* heroicons @tabler/icons* tabler-icons @phosphor-icons/* phosphor-react @fortawesome/* font-awesome fontawesome bootstrap-icons
    @mui/icons-material @iconify/* iconify-icon @iconify-json/* feather-icons react-feather @radix-ui/react-icons @ant-design/icons* material-icons material-symbols @mdi/* remixicon @remixicon/* ionicons boxicons @primer/octicons* unplugin-icons`),
  charts:list(`chart.js react-chartjs-2 vue-chartjs recharts apexcharts react-apexcharts vue3-apexcharts echarts echarts-for-react highcharts* victory @nivo/* @visx/* plotly.js* react-plotly.js uplot frappe-charts @tremor/*`),
  motion:list(`framer-motion motion motion-v @react-spring/* react-spring animate.css aos auto-animate @formkit/auto-animate`),
  parts:list(`@mui/* @material-ui/* antd ant-design-vue @chakra-ui/* @mantine/* @radix-ui/* radix-ui radix-vue reka-ui @headlessui/* @nextui-org/* @heroui/* bootstrap react-bootstrap bootstrap-vue* semantic-ui* @fluentui/*
    element-plus element-ui vuetify primevue primereact primeng quasar naive-ui daisyui flowbite* shadcn* @blueprintjs/* @adobe/react-spectrum react-aria-components bulma foundation-sites materialize-css @angular/material
    @carbon/* @ark-ui/* @base-ui/* @base-ui-components/* preline @shoelace-style/* @awesome.me/webawesome bits-ui melt-ui @melt-ui/* sweetalert2 sonner vue-sonner svelte-sonner react-hot-toast react-toastify vaul cmdk tippy.js @tippyjs/* react-select react-modal`)
}
const libraryOf = name => Object.keys(libraries).find(kind => libraries[kind].some(item => item.endsWith('*') ? name.startsWith(item.slice(0, -1)) : name === item))
const instead = {icons:'Ice has icons, data-ice-icon', charts:'Ice has .ice-chart and .ice-spark', motion:'Ice has enter(), exit(), moveList() and springTo()', parts:'Ice has its own parts, see the index of CATALOG.md'}

const packageOf = path => path.match(/^(?:@[^/]+\/[^/@]+|[^/@]+)/)?.[0].toLowerCase() ?? ''
/** The package behind an address of a public CDN. */
function hosted(url) {
  if (/^(kit|use|pro)\.fontawesome\.com|^fonts\.googleapis\.com\/(icon|css2?\?family=Material)/.test(url)) return url.includes('google') ? 'material-symbols' : 'fontawesome'
  const path = url.match(/^(?:unpkg\.com|cdn\.jsdelivr\.net\/npm|esm\.sh|esm\.run|cdn\.skypack\.dev|cdnjs\.cloudflare\.com\/ajax\/libs)\/(.+)/)?.[1]
  return path ? packageOf(path) : ''
}

const names = 'white|black|gr[ae]y|silver|red|maroon|orange|yellow|gold|olive|lime|green|teal|cyan|aqua|blue|navy|purple|magenta|fuchsia|pink|brown|beige|tomato|crimson|coral|salmon|indigo|violet'
const literal = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b|(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\((?!\s*from\b)(?![^)]*var\()[^)]*\)/i
const named = new RegExp(`(?<![\\w-])(?:${names})(?![\\w(-])`, 'i')
const utility = /(?<![\w-])(?:bg|text|border|ring|fill|stroke|from|via|to|shadow|outline|divide|accent|caret|decoration|placeholder)-(?:(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}|white|black|\[(?:#|rgb|hsl|oklch)[^\]]*\])(?![\w-])/g
const space = text => text.replace(/[^\n]/g, ' ')

/** The literal color of one declaration. --ice-* are the places where the kit asks for a color; a mask has no color, only a shape. */
function colorOf(property, value) {
  if (/^--ice-|^(-webkit-)?mask|^webkitMask|^content$/i.test(property)) return null
  return value.match(literal)?.[0] ?? (/color|background|border|fill|stroke|outline|shadow/i.test(property) ? value.match(named)?.[0] : null) ?? null
}

/** @param {string} file @param {string} text @returns {{line:number, kind:'icon'|'color'|'library', what:string}[]} */
export function own(file, text) {
  if (/\.(test|spec)\.\w+$|\.min\.\w+$|\.d\.ts$/.test(file) || /ice-own-file:[ \t]*[\w\p{L}]/u.test(text)) return []
  const found = [], lineOf = index => text.slice(0, index).split('\n').length, spared = new Set()
  // Comments: read the marks, then forget the words, keeping every line in its place. In image/* no comment begins.
  const code = text.replace(/<!--[\s\S]*?-->|(?<![\w*"'])\/\*[\s\S]*?\*\/|(?<=^|\s)\/\/[^\n]*/gm, (comment, index) => {
    if (/ice-own:[ \t]*[\w\p{L}]/u.test(comment)) {
      const end = index + comment.length, first = lineOf(index)
      let last = lineOf(end) + 1
      const open = text.slice(end).match(/^[^\n]*\n?[^\n{]*\{/)
      if (open) {
        let at = end + open[0].length, depth = 1
        for (; at < text.length && depth; at++) depth += text[at] === '{' ? 1 : text[at] === '}' ? -1 : 0
        last = Math.max(last, lineOf(at))
      }
      for (let line = first; line <= last; line++) spared.add(line)
    }
    return space(comment)
  })
  const add = (index, kind, what) => { const line = lineOf(index); if (!spared.has(line)) found.push({line, kind, what}) }

  for (const m of code.matchAll(/<svg\b|url\(\s*["']?data:image\/svg/g)) add(m.index, 'icon', m[0])

  for (const m of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*|@(?:import|use|plugin)\s+(?:url\(\s*)?)["']([^"'\s]+)["']/g)) { const name = packageOf(m[1]); if (libraryOf(name)) add(m.index, 'library', name) }
  for (const m of code.matchAll(/https?:\/\/([^\s"'`<>)]+)/g)) { const name = hosted(m[1]); if (name && libraryOf(name)) add(m.index, 'library', name) }

  /** A sheet or the inside of style="…". */
  const sheet = (css, at) => {
    const bare = css.replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, space)
    for (const m of bare.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?=[;}]|$)/g)) { const color = colorOf(m[1], m[2]); if (color) add(at + m.index, 'color', color) }
  }
  /** The inside of style={{…}} or :style="{…}". */
  const object = (body, at) => { for (const m of body.matchAll(/(['"]?)([\w-]+)\1\s*:\s*(['"`])([^'"`]*)\3/g)) { const color = colorOf(m[2], m[4]); if (color) add(at + m.index, 'color', color) } }
  if (/^\.(css|scss|sass|less|pcss)$/.test(extname(file))) sheet(code, 0)
  else {
    const inside = (pattern, read) => { for (const m of code.matchAll(pattern)) read(m[1], m.index + m[0].indexOf(m[1])) }
    inside(/<style\b[^>]*>([\s\S]*?)<\/style>/g, sheet)
    inside(/\b(?:styled\b[^`\n]*|css|createGlobalStyle|injectGlobal)`([^`]*)`/g, sheet)
    inside(/\bstyle=\{\{([\s\S]*?)\}\}/g, object)
    inside(/\bstyle="([^"]*)"/g, (css, at) => (/^\s*[{[]/.test(css) ? object : sheet)(css, at))
    inside(/\bstyle='([^']*)'/g, sheet)
    for (const m of code.matchAll(/\.style\.(\w+)\s*=\s*["'`]([^"'`]*)["'`]|\.setProperty\(\s*["'`]([\w-]+)["'`]\s*,\s*["'`]([^"'`]*)["'`]/g)) { const color = colorOf(m[1] ?? m[3], m[2] ?? m[4]); if (color) add(m.index, 'color', color) }
    for (const m of code.matchAll(utility)) add(m.index, 'color', m[0])
  }
  return found
}

/** One line per file and kind: a sheet full of colors is one problem, not forty. */
export function describe(file, found) {
  const groups = new Map()
  for (const item of found) { const key = item.kind === 'library' ? item.what : item.kind; groups.set(key, [...groups.get(key) ?? [], item]) }
  return [...groups.values()].map(items => {
    items.sort((a, b) => a.line - b.line)
    const lines = [...new Set(items.map(item => item.line))], more = lines.length - 6, {kind, what} = items[0]
    const message = kind === 'library' ? `"${what}": ${instead[libraryOf(what)]}` : kind === 'icon' ? 'an icon of its own: take <i data-ice-icon="…">' : `a color of its own, ${what}: take a token, see "Tokens" in CATALOG.md`
    return `${file}:${more > 0 ? `${lines.slice(0, 6).join(', ')} and ${more} more` : lines.join(', ')}: ${message}`
  })
}

export const help = `Ice has nothing that fits? Add it to Ice, not to this project: "A part is missing" in the skill ice.
A logo, an illustration or colors of data belong here: say so in a comment on the line above, "ice-own: the logo of the company".`
