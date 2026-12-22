// ============================================================
// 站内全文搜索的数据：每次启动开发服务器或构建网站时，从各篇文章（Markdown/HTML 原稿）取出纯文字，
// 写成 public/search-data.json（不进 Git）。浏览器搜索时取这一个文件，在本机逐篇数出关键词出现的次数
// （见 components/DrukpaSearchBox.vue、theme/SearchHighlight.vue）。
// 全站文字不多（约二百万字），一个文件就够，不需要另建索引。
//
// 文件格式：{ mods: [[目录名, 藏文名], …], docs: [[网址, 篇名, 目录名, 正文纯文字], …] }
// 目录（板块）的顺序照首页；文章篇名优先取板块页卡片上的中文名。
// ============================================================
import fs from 'node:fs'
import path from 'node:path'

const SKIP_TOP = new Set(['node_modules', 'public', 'docs', 'drukpa', 'contact', 'saved', '.vitepress', '.git'])

const ENT: Record<string, string> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'" }
function plain(md: string): string {
  return md
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h\d|tr|td|blockquote|section)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#?\w+);/g, (m, k) => ENT[k] ?? (k[0] === '#' ? String.fromCodePoint(parseInt(k.slice(1).replace(/^x/, '0x'))) : m))
    .replace(/^\s{0,3}(#{1,6}|>+|[-*+]|\d+\.)\s+/gm, '')
    .replace(/\*\*|__/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[ \t　]+\n/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim()
}
const fmTitle = (md: string) => (md.match(/^---\n[\s\S]*?^title:\s*["']?(.+?)["']?\s*$/m) || [])[1]

export function buildSearchData(root: string) {
  // 板块顺序：首页卡片
  const home = fs.readFileSync(path.join(root, 'index.md'), 'utf8')
  const order = [...home.matchAll(/href="\/([^/"]+)\/"/g)].map((m) => decodeURIComponent(m[1]))
  const tops = fs.readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !SKIP_TOP.has(d.name) && !d.name.startsWith('.'))
    .map((d) => d.name)
  tops.sort((a, b) => (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999))

  const mods: [string, string][] = []
  const docs: [string, string, string, string][] = []
  for (const mod of tops) {
    const dir = path.join(root, mod)
    const idx = path.join(dir, 'index.md')
    const idxMd = fs.existsSync(idx) ? fs.readFileSync(idx, 'utf8') : ''
    const tib = (idxMd.match(/<p class="cat-tib">([^<]+)<\/p>/) || [])[1] || ''
    // 板块页卡片：网址 → 中文篇名
    const card = new Map<string, string>()
    for (const m of idxMd.matchAll(/<a class="cat-card" href="\.\/([^"]+?)\/?"[^>]*>[\s\S]*?<span class="cat-title">([^<]+)<\/span>/g)) card.set(m[1], m[2].trim())
    const cardOrder = [...card.keys()]
    const subs = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
    subs.sort((a, b) => (cardOrder.indexOf(a) + 1 || 999) - (cardOrder.indexOf(b) + 1 || 999) || a.localeCompare(b))
    const before = docs.length
    for (const sub of subs) {
      const f = path.join(dir, sub, 'index.md')
      if (!fs.existsSync(f)) continue
      const md = fs.readFileSync(f, 'utf8')
      docs.push([`/${mod}/${sub}/`, card.get(sub) || fmTitle(md) || sub, mod, plain(md)])
    }
    // 没有下一层文章的板块（如“竹巴噶举简介”“关于我们”）：板块页本身就是一篇
    if (docs.length === before && idxMd) docs.push([`/${mod}/`, fmTitle(idxMd) || mod, mod, plain(idxMd)])
    if (docs.length > before) mods.push([mod, tib])
  }
  return { mods, docs }
}

export function writeSearchData(root: string) {
  const data = buildSearchData(root)
  const out = path.join(root, 'public', 'search-data.json')
  const json = JSON.stringify(data)
  if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== json) fs.writeFileSync(out, json)
  return data
}
