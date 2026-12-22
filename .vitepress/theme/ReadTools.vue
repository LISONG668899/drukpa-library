<script setup lang="ts">
// 文章页右下角的两个按钮：字号、书签（菩提叶）。
// · 字号：点开是“＋ / 百分比 / －”，藏文、汉文、标题、小字一起按比例变（article.css 里的 --dk-scale），记在本机，各篇通用；
//   调的时候，屏幕上正在读的那一段不跳走。
// · 书签（照白莲花）：没有书签时是线描菩提叶，点一下，书签放在屏幕视觉中心那一段的开头，变成绿叶；
//   已有书签时点开：回到书签 / 删除书签。再打开这一篇（不是从搜索结果来）直接回到书签处，可点“从头读”。
// · 目录页上，放了书签的文章，卡片角上有一片小绿叶。
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'
import { data as texts } from './texts.data.mts'
import { bookmarks, getBookmark, leaf, loadShelf, removeBookmark, setBookmark, textPath } from './shelf'
import { T } from './zh'

const route = useRoute()
const root = ref<HTMLElement | null>(null)      // 当前页的正文（.dk-art）；目录页、主页没有
const isText = ref(false)                       // 可以放书签的文章（“关于我们”只有字号）
const path = computed(() => textPath(route.path))

/* ---------- 屏幕上真正看得见正文的范围：顶栏以下、页脚以上 ---------- */
function headerH() {
  let h = 0
  for (const s of ['.VPNav', '.VPLocalNav']) {
    const e = document.querySelector<HTMLElement>(s)
    if (!e) continue
    const st = getComputedStyle(e)
    if (st.display !== 'none' && (st.position === 'fixed' || st.position === 'sticky')) h = Math.max(h, e.getBoundingClientRect().bottom)
  }
  return h
}
function footTop() {
  const f = document.querySelector('.site-footer')
  return f ? f.getBoundingClientRect().top : window.innerHeight
}
const middle = () => (headerH() + footTop()) / 2
const blocks = () => (root.value ? (Array.from(root.value.children) as HTMLElement[]) : [])

/* ---------- 字号 ---------- */
const STEPS = [0.8, 0.9, 1, 1.1, 1.2, 1.35, 1.5, 1.75]
const SIZE_KEY = 'dk-read-scale'
const idx = ref(STEPS.indexOf(1))
const sizeOpen = ref(false)
function step(d: number) {
  const n = Math.min(STEPS.length - 1, Math.max(0, idx.value + d))
  if (n === idx.value) return
  const top = headerH() + 8
  const anchor = window.scrollY > 4 ? blocks().find((b) => b.getBoundingClientRect().bottom > top) : undefined
  const y = anchor?.getBoundingClientRect().top || 0
  idx.value = n
  document.documentElement.style.setProperty('--dk-scale', String(STEPS[n]))
  try { localStorage.setItem(SIZE_KEY, String(STEPS[n])) } catch {}
  if (anchor) window.scrollBy({ top: anchor.getBoundingClientRect().top - y, behavior: 'instant' as ScrollBehavior })
}

/* ---------- 书签 ---------- */
const menu = ref(false)
const here = computed(() => bookmarks.value.find((b) => b.path === path.value))
const toast = ref<'' | 'placed' | 'back' | 'removed'>('')
let toastTimer = 0
function say(k: typeof toast.value, ms: number) {
  toast.value = k
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => (toast.value = ''), ms)
}
/** 在书签那一段的开头画上绿叶。绿叶浮在字的左边，不占位置，不会把偈颂挤偏 */
function drawMark(): HTMLElement | null {
  document.querySelectorAll('.dk-bm-mark').forEach((m) => m.remove())
  const b = isText.value ? getBookmark(path.value) : undefined
  const el = b && blocks()[b.para]
  if (!el) return null
  const mk = document.createElement('i')
  mk.className = 'dk-bm-mark'
  mk.innerHTML = leaf(20)
  if (el.tagName === 'IMG') return el              // 插图上不画，只回到那里
  // 藏文偈颂每句包着 <span>（手机上一句一行）：绿叶放进第一句里，才贴着第一个字
  const first = el.firstElementChild
  const into = first && first.tagName === 'SPAN' && !(first.previousSibling?.textContent || '').trim() ? first : el
  into.prepend(mk)
  return el
}
let userMoved = false
const moved = () => { userMoved = true }
/** 把书签那一段的开头放到屏幕视觉中心。字体、简繁转换稍后才好，位置会变，所以再对几次；读者自己动了就不再管 */
function toMark() {
  const b = getBookmark(path.value)
  const el = b && blocks()[b.para]
  if (!el) return
  userMoved = false
  const go = () => {
    if (userMoved || !el.isConnected) return
    const d = el.getBoundingClientRect().top - middle()
    if (Math.abs(d) > 2) window.scrollTo({ top: Math.max(0, window.scrollY + d), behavior: 'instant' as ScrollBehavior })
    lastY = window.scrollY                          // 这不是读者在往下读，按钮不变淡
  }
  go()
  requestAnimationFrame(() => requestAnimationFrame(go))
  for (const ms of [120, 400, 900]) setTimeout(go, ms)
}
function put() {
  const bs = blocks()
  if (!bs.length) return
  const y = middle()
  let k = 0, best = Infinity
  bs.forEach((b, i) => {
    const r = b.getBoundingClientRect()
    if (!r.height) return
    const d = r.top <= y && r.bottom >= y ? 0 : Math.min(Math.abs(r.top - y), Math.abs(r.bottom - y))
    if (d < best) { best = d; k = i }
  })
  const max = document.documentElement.scrollHeight - window.innerHeight
  const pct = max <= 48 ? 0 : Math.max(0, Math.min(100, Math.round((window.scrollY / max) * 100)))
  setBookmark(path.value, texts[path.value]?.[1] || '', k, pct)
  drawMark()
  say('placed', 2500)
}
function onLeaf() {
  sizeOpen.value = false
  loadShelf()
  if (here.value) menu.value = !menu.value
  else put()
}
function goMark() { menu.value = false; toast.value = ''; toMark() }
function delMark() { menu.value = false; removeBookmark(path.value); drawMark(); say('removed', 2500) }
function toTop() { userMoved = true; toast.value = ''; window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }) }

/* ---------- 目录页：放了书签的文章，卡片角上一片小绿叶 ---------- */
function decorate() {
  document.querySelectorAll('.dk-card-leaf').forEach((e) => e.remove())
  if (!bookmarks.value.length) return
  document.querySelectorAll<HTMLAnchorElement>('.cat-page .cat-card').forEach((a) => {
    if (!getBookmark(textPath(new URL(a.href).pathname))) return
    const i = document.createElement('i')
    i.className = 'dk-card-leaf'
    i.innerHTML = leaf(18)
    a.append(i)
  })
}

/* ---------- 换页 ---------- */
let turn = 0
async function onPage() {
  const my = ++turn
  menu.value = sizeOpen.value = false
  toast.value = ''
  document.documentElement.classList.remove('dk-quiet')
  await nextTick()
  if (my !== turn) return
  loadShelf()
  root.value = document.querySelector<HTMLElement>('.VPContent .dk-art')
  isText.value = !!root.value && !!texts[path.value]
  document.documentElement.classList.toggle('dk-reading', !!root.value)
  if (!root.value) { decorate(); return }
  if (!drawMark()) return
  if (new URLSearchParams(location.search).get('hl') || location.hash) return   // 从搜索结果来的，停在关键词那里
  try { await document.fonts?.ready } catch {}
  requestAnimationFrame(() => {
    if (my !== turn) return
    toMark()
    say('back', 6000)
  })
}

/* ---------- 手机上往下读时，按钮变淡，不挡字；往回拨一点就恢复 ---------- */
let lastY = 0
function onScroll() {
  const y = window.scrollY
  const h = document.documentElement
  if (!root.value || menu.value || sizeOpen.value || y < 80 || y > h.scrollHeight - window.innerHeight - 40 || lastY - y > 8) h.classList.remove('dk-quiet')
  else if (y - lastY > 8) h.classList.add('dk-quiet')
  else return
  lastY = y
}
watch([menu, sizeOpen], ([m, s]) => { if (m || s) document.documentElement.classList.remove('dk-quiet') })
function onDoc(e: Event) {
  if ((e.target as HTMLElement)?.closest?.('.dk-tools')) return
  menu.value = sizeOpen.value = false
}

const ready = ref(false)
onMounted(() => {
  ready.value = true
  try { const i = STEPS.indexOf(Number(localStorage.getItem(SIZE_KEY))); if (i >= 0) idx.value = i } catch {}
  document.documentElement.style.setProperty('--dk-scale', String(STEPS[idx.value]))
  window.addEventListener('scroll', onScroll, { passive: true })
  for (const ev of ['wheel', 'touchstart', 'keydown']) window.addEventListener(ev, moved, { passive: true })
  document.addEventListener('click', onDoc)
  onPage()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  for (const ev of ['wheel', 'touchstart', 'keydown']) window.removeEventListener(ev, moved)
  document.removeEventListener('click', onDoc)
  clearTimeout(toastTimer)
})
watch(() => route.path, onPage)
</script>

<template>
  <div v-if="ready && root" class="dk-tools" data-zh>
    <template v-if="isText && !sizeOpen">
      <div v-if="menu" class="dk-bm-menu" role="menu">
        <button type="button" role="menuitem" @click="goMark">{{ T('回到书签', '回到書籤') }}</button>
        <button type="button" role="menuitem" class="is-del" @click="delMark">{{ T('删除书签', '刪除書籤') }}</button>
      </div>
      <button class="dk-float dk-bm" type="button" :aria-expanded="here ? menu : undefined"
        :title="here ? T('书签', '書籤') : T('在这里放书签', '在這裡放書籤')"
        :aria-label="here ? T('书签', '書籤') : T('在这里放书签', '在這裡放書籤')"
        @click="onLeaf" v-html="leaf(26, !here)"></button>
    </template>
    <div class="dk-size" :class="{ open: sizeOpen }">
      <template v-if="sizeOpen">
        <button type="button" :disabled="idx === STEPS.length - 1" :title="T('放大', '放大')" :aria-label="T('放大', '放大')" @click="step(1)">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
        <span class="dk-size-val">{{ Math.round(STEPS[idx] * 100) }}%</span>
        <button type="button" :disabled="idx === 0" :title="T('缩小', '縮小')" :aria-label="T('缩小', '縮小')" @click="step(-1)">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
        </button>
      </template>
      <button class="dk-float dk-size-main" type="button" :aria-expanded="sizeOpen" :title="T('字号', '字號')" :aria-label="T('字号', '字號')"
        @click="sizeOpen = !sizeOpen; menu = false">
        <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 19 8 6l5 13M4.8 14.5h6.4M14 19l3.5-9 3.5 9M15.2 16h4.6" />
        </svg>
      </button>
    </div>
  </div>
  <div v-if="toast" class="dk-toast" role="status" data-zh>
    <span v-html="leaf(18)"></span>
    <span>{{ toast === 'placed' ? T('书签已放好', '書籤已放好') : toast === 'removed' ? T('书签已删除', '書籤已刪除') : T('回到书签', '回到書籤') }}</span>
    <button v-if="toast === 'back'" type="button" @click="toTop">{{ T('从头读', '從頭讀') }}</button>
  </div>
</template>
