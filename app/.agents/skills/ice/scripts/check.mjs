// Compare a project with the copy of Ice it carries: edited files of the kit, icon names, attributes and
// classes that do not exist, icon buttons without a name, and what the project made by itself although Ice has it (own.mjs).
// Node 20+, no network, changes nothing.
//   node check.mjs [folder of the kit]
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { borrowed, describe, help, own as homemade } from './own.mjs'

export const LOCK = 'ice.lock.json'
export const walk = (dir, skip = () => false) => readdirSync(dir, {withFileTypes:true}).flatMap(item => {
  const path = join(dir, item.name)
  if (skip(item.name, path)) return []
  return item.isDirectory() ? walk(path, skip) : item.isFile() ? [path] : []
})
export const names = dir => walk(dir, name => name === LOCK || name === '.DS_Store').map(path => relative(dir, path).split(sep).join('/'))
export const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 16)
/** What the project wrote, from the current folder down. In a git repository what git ignores, a built site or an archive, is not anybody's source. */
export function sources() {
  const quiet = name => /^(node_modules|dist|build|out|coverage|vendor|target)$/.test(name) || (name.startsWith('.') && name !== '.')
  const git = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {encoding:'utf8', maxBuffer:1e9})
  const listed = git.status === 0 ? [...new Set(git.stdout.split('\0'))].filter(path => path && !path.split('/').some(quiet) && lstatSync(path, {throwIfNoEntry:false})?.isFile()) : []
  return listed.length ? listed.map(path => join(path)) : walk('.', quiet)
}
/** The kit's folder in this project: the one with a lock file. Several of them, in a repository with several apps, are for a person to choose from. */
export function find(given) {
  const usual = ['src/ice', 'ice', 'public/ice', 'app/ice', 'static/ice', 'assets/ice'].find(name => existsSync(join(name, LOCK)))
  const found = given ? [given] : usual ? [usual] : sources().filter(path => path.split(sep).at(-1) === LOCK).map(path => join(path, '..'))
  if (found.length > 1) throw new Error(`Ice is in several folders, say which one:\n  ${found.join('\n  ')}`)
  const [dir] = found
  if (!dir || !existsSync(join(dir, LOCK))) return null
  return {dir, lock:JSON.parse(readFileSync(join(dir, LOCK), 'utf8'))}
}
export const edited = ({dir, lock}) => Object.keys(lock.files).filter(name => !existsSync(join(dir, name)) || hash(join(dir, name)) !== lock.files[name])

// A whole opening tag: a > inside quotes or inside {() => …} does not end it.
const tag = /<button\b(?:[^>"'{]|"[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\})*>/g
/** @returns {Promise<{problems:string[], files:number, advice:string}>} */
export async function check(now) {
  let advice = ''
  const problems = edited(now).map(name => `${join(now.dir, name)}: edited, an update will stop here`)
  // By its text and not by its address: in a project with "type":"commonjs" Node would read the file as CommonJS and stop.
  const {icons} = await import('data:text/javascript;base64,' + readFileSync(join(now.dir, 'icon-set.js')).toString('base64'))
  const source = names(now.dir).filter(name => /\.(js|css|md)$/.test(name)).map(name => readFileSync(join(now.dir, name), 'utf8')).join('\n')
  const known = pattern => new Set(source.match(pattern))
  const attributes = known(/data-ice-[a-z-]*[a-z]/g), classes = known(/ice-[a-z-]*[a-z]/g)
  // dataset.iceTip in the code is data-ice-tip in the markup.
  for (const [, name] of source.matchAll(/dataset\.ice([A-Z]\w*)/g)) attributes.add('data-ice' + name.replace(/[A-Z]/g, c => '-' + c.toLowerCase()))
  // Neither this copy of the kit nor another one, in a repository with several apps, is the project's own code.
  const all = sources(), kits = [now.dir, ...all.filter(path => path.split(sep).at(-1) === LOCK).map(path => join(path, '..'))]
  const own = path => kits.every(dir => relative(dir, path).startsWith('..'))
  const files = all.filter(path => own(path) && /^\.(html|js|jsx|ts|tsx|mjs|vue|svelte|astro|php|erb|css|scss|sass|less|pcss)$/.test(extname(path)) && statSync(path).size < 1e6)
  const texts = new Map(files.map(file => [file, readFileSync(file, 'utf8')])), found = new Map()
  // Icons of the project: the names of the drawings in every file that calls addIcons().
  const added = new Set([...texts.values()].filter(text => /\baddIcons\s*\(/.test(text)).flatMap(text => [...text.matchAll(/(?<=[{,(\s])(["']?)([\w-]+)\1\s*:\s*\[/g)].map(m => m[2])))
  const drawn = name => icons[name] || added.has(name)
  for (const [file, text] of texts) {
    const report = (index, message) => problems.push(`${file}:${text.slice(0, index).split('\n').length}: ${message}`)
    for (const m of text.matchAll(/data-ice-icon=["']([\w-]+)["']|iceIcon\s*=\s*["']([\w-]+)["']/g)) if (!drawn(m[1] ?? m[2])) report(m.index, `no icon "${m[1] ?? m[2]}", see "Icon names" in CATALOG.md`)
    // data-ice-icon={playing ? 'pause' : 'play'}: the words after ? and :, not the ones compared.
    for (const m of text.matchAll(/data-ice-icon=\{([^}]*)\}/g)) for (const [, name] of m[1].matchAll(/(?:^|[?:|]|=>)\s*["'`]([\w-]+)["'`]/g)) if (!drawn(name)) report(m.index, `no icon "${name}", see "Icon names" in CATALOG.md`)
    for (const m of text.matchAll(/data-ice-[a-z-]*[a-z]/g)) if (!attributes.has(m[0])) report(m.index, `no attribute ${m[0]}`)
    for (const m of text.matchAll(/(?:class|className)=["']([^"']+)["']/g)) for (const name of m[1].split(/\s+/)) if (/^ice-/.test(name) && !classes.has(name)) report(m.index, `no class ${name}`)
    for (const m of text.matchAll(tag)) if (/\bice-square\b/.test(m[0]) && !/aria-label|data-ice-tip|aria-labelledby/.test(m[0])) report(m.index, 'an icon button without a name: add data-ice-tip or aria-label')
    const mine = homemade(file, text)
    found.set(file, mine)
    problems.push(...describe(file, mine))
    if (mine.length) advice = help
  }
  problems.push(...borrowed(found))
  return {problems, files:files.length, advice}
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let now
  try { now = find(process.argv[2]) } catch (error) { console.error(error.message); process.exit(1) }
  if (!now) { console.error('No ice.lock.json found. Run from the root of the project or pass the folder of the kit.'); process.exit(1) }
  const {problems, files, advice} = await check(now)
  if (problems.length) { console.error([...problems, advice && '\n' + advice].filter(Boolean).join('\n')); process.exit(1) }
  console.log(`Ice ${now.lock.version} in ${now.dir}: ${files} files checked, no problems.`)
}
