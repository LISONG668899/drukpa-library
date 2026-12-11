// ============================================================
// 站内搜索：在一段文字里找关键词（搜索框的计数、摘要，文章页的关键词底色共用）
// · 空格分开的几个词都要出现（与）；每篇的次数 = 各词出现次数之和
// · 汉字：字与字之间容许有空白、换行；繁体模式下，每个字的繁体写法也算
// · 藏文：按音节整体比对（不会把 “སེམས” 算进 “སེམས་ཅན” 以外的半个音节里），音节之间容许音节点、空格
// · 拉丁字母：不分大小写，整词比对
// ============================================================
const HAN = /[㐀-鿿豈-﫿]/
const BO = /[ཀ-ྼ]/
const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** 关键词 → 各词（去掉重复、标点） */
export function termsOf(q: string): string[] {
  const out: string[] = []
  for (let w of q.trim().split(/\s+/)) {
    w = w.replace(/^[\p{P}།-༔]+|[\p{P}།-༔]+$/gu, '').replace(/[་༌]+$/, '')
    if (w && !out.includes(w)) out.push(w)
  }
  return out
}

function termPattern(term: string, alt?: (c: string) => string): string {
  if (BO.test(term)) {
    const syl = term.split(/[་༌\s]+/).filter(Boolean).map(reEsc)
    return `(?<![\\u0F40-\\u0FBC])${syl.join('[\\u0F0B\\u0F0C\\s]+')}(?![\\u0F40-\\u0FBC])`
  }
  if (HAN.test(term)) {
    return [...term].map((c) => {
      if (!HAN.test(c)) return reEsc(c)
      const t = alt ? alt(c) : c
      return t && t !== c && t.length === 1 ? `[${c}${t}]` : reEsc(c)
    }).join('\\s*')
  }
  return `(?<![\\p{L}\\p{N}])${reEsc(term)}(?![\\p{L}\\p{N}])`
}

/** 每个词一个正则（计数用） */
export const termRegexes = (terms: string[], alt?: (c: string) => string) =>
  terms.map((t) => new RegExp(termPattern(t, alt), 'giu'))
/** 所有词合成一个正则（标亮用；长的词在前） */
export function anyRegex(terms: string[], alt?: (c: string) => string): RegExp | null {
  if (!terms.length) return null
  return new RegExp(terms.slice().sort((a, b) => b.length - a.length).map((t) => termPattern(t, alt)).join('|'), 'giu')
}
export function countIn(text: string, re: RegExp): number {
  re.lastIndex = 0
  let n = 0
  for (const m of text.matchAll(re)) if (m[0]) n++
  return n
}
export function rangesIn(text: string, re: RegExp | null, limit = Infinity): [number, number][] {
  if (!re) return []
  re.lastIndex = 0
  const out: [number, number][] = []
  for (const m of text.matchAll(re)) {
    if (!m[0]) continue
    out.push([m.index!, m.index! + m[0].length])
    if (out.length >= limit) break
  }
  return out
}

const escH = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
/** 摘要：第一处前后各取一些字，关键词加 <mark> */
export function excerpt(text: string, re: RegExp | null, before = 36, after = 90): string {
  const hs = rangesIn(text, re, 100)
  if (!hs.length) return escH(text.slice(0, before + after)).replace(/\s+/g, ' ')
  const s0 = hs[0][0]
  let a = Math.max(0, s0 - before)
  const nl = text.lastIndexOf('\n', s0)
  if (nl >= a) a = nl + 1
  const b = Math.min(text.length, s0 + after)
  let html = a > 0 ? '…' : '', at = a
  for (const [x, y] of hs) {
    if (x < a) continue
    if (x >= b) break
    html += escH(text.slice(at, x)) + '<mark>' + escH(text.slice(x, Math.min(y, b))) + '</mark>'
    at = Math.min(y, b)
  }
  return (html + escH(text.slice(at, b)) + (b < text.length ? '…' : '')).replace(/\s+/g, ' ')
}
