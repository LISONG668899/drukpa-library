// 全站文章的篇名（构建时从各板块目录页的卡片读出）：网址 → [藏文名, 汉文名, 作者]
// “我的收藏”页照这份显示，目录里改了篇名，收藏页自动跟着变；是不是“文章”也以这份为准。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export type Texts = Record<string, [bo: string, zh: string, sub: string]>
declare const data: Texts
export { data }

const root = fileURLToPath(new URL('../..', import.meta.url))
const SKIP = new Set(['node_modules', 'public', 'docs', 'drukpa', 'contact', 'saved'])
const pick = (html: string, cls: string) =>
  (html.match(new RegExp(`class="${cls}"[^>]*>([\\s\\S]*?)</span>`)) || ['', ''])[1].replace(/<[^>]+>/g, '').trim()

export default {
  watch: ['../../*/index.md'],
  load(): Texts {
    const out: Texts = {}
    for (const d of fs.readdirSync(root, { withFileTypes: true })) {
      if (!d.isDirectory() || SKIP.has(d.name) || d.name.startsWith('.')) continue
      const f = path.join(root, d.name, 'index.md')
      if (!fs.existsSync(f)) continue
      const md = fs.readFileSync(f, 'utf8')
      for (const m of md.matchAll(/<a class="cat-card" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
        const url = decodeURIComponent(new URL(m[1], `http://x/${d.name}/`).pathname).replace(/\/?$/, '/')
        out[url] = [pick(m[2], 'cat-tib-sm'), pick(m[2], 'cat-title'), pick(m[2], 'cat-sub')]
      }
    }
    // 单独成页、没有目录卡片的一篇
    out['/竹巴噶举简介/'] = ['', '竹巴噶举传承简介', '']
    return out
  }
}
