// ============================================================
// 收藏与书签：不注册、不上传，只存在读者自己的浏览器里。
//   收藏 dk-saved      [{ path, title, at }]                 整篇收进“我的收藏”
//   书签 dk-bookmarks  [{ path, title, para, pct, at }]      每篇一枚（照白莲花的做法）
// 书签记的是“第几段”，不是滚动比例：换了字号、屏幕宽窄、简繁，仍回到同一段。
// 除非读者自己删除，一直留在原处；本站不自动记录读过什么。
// ============================================================
import { ref } from 'vue'

export interface Saved { path: string; title: string; at: number }
export interface Bookmark { path: string; title: string; para: number; pct: number; at: number }

const K_SAVED = 'dk-saved'
const K_BM = 'dk-bookmarks'
export const saved = ref<Saved[]>([])
export const bookmarks = ref<Bookmark[]>([])

function read<T extends { path: string }>(key: string): T[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(v) ? v.filter((x) => x && typeof x.path === 'string') : []
  } catch { return [] }
}
function write(key: string, v: unknown) {
  try { localStorage.setItem(key, JSON.stringify(v)) } catch {}
}
/** 每次改动之前先重读一遍：读者可能在另一个窗口里也收藏过 */
export function loadShelf() {
  saved.value = read<Saved>(K_SAVED)
  bookmarks.value = read<Bookmark>(K_BM)
}

/** 同一篇只有一种写法：汉字不编码、结尾带“/” */
export function textPath(p: string) {
  try { p = decodeURIComponent(p) } catch {}
  return p.replace(/[?#].*$/, '').replace(/index(\.html)?$/, '').replace(/\.html$/, '').replace(/\/?$/, '/')
}

export const isSaved = (path: string) => saved.value.some((x) => x.path === path)
export function toggleSaved(path: string, title: string) {
  loadShelf()
  saved.value = isSaved(path) ? saved.value.filter((x) => x.path !== path) : [{ path, title, at: Date.now() }, ...saved.value]
  write(K_SAVED, saved.value)
}

export const getBookmark = (path: string) => bookmarks.value.find((x) => x.path === path)
export function setBookmark(path: string, title: string, para: number, pct: number) {
  loadShelf()
  bookmarks.value = [{ path, title, para, pct, at: Date.now() }, ...bookmarks.value.filter((x) => x.path !== path)]
  write(K_BM, bookmarks.value)
}
export function removeBookmark(path: string) {
  loadShelf()
  bookmarks.value = bookmarks.value.filter((x) => x.path !== path)
  write(K_BM, bookmarks.value)
}

/** 菩提叶（与白莲花同一组图）：leaf.webp 绿叶 = 已放书签；leaf-line.webp 线描 = 还没放 */
export const leaf = (h: number, line = false) =>
  `<img class="dk-leaf${line ? ' is-line' : ''}" src="/${line ? 'leaf-line' : 'leaf'}.webp" width="${Math.round(h * 0.72)}" height="${h}" alt="" aria-hidden="true" draggable="false">`
/** 收藏的标志（与白莲花相同） */
export const RIBBON = 'M6.25 3.25h11.5v17.5L12 16.5l-5.75 4.25Z'
