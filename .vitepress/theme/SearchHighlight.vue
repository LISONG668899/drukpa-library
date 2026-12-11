<script setup lang="ts">
// 从搜索结果点进来（网址带 ?hl=关键词）：正文里的关键词标上淡淡的底色，底部有“上一处 / 下一处”
// 繁体模式下，关键词的繁体写法也一并标出（搜索框里的计数、摘要用的是同一套比对：searchMatch.ts）
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'
import { anyRegex, rangesIn, termsOf } from './searchMatch'

const route = useRoute()
const marks = ref<HTMLElement[]>([])
const cur = ref(-1)
const trad = ref(false)
const Z = (s: string, t: string) => (trad.value ? t : s)

function s2tChar(): ((c: string) => string) | undefined {
  try {
    const O = (window as any).OpenCC
    if (O?.Converter) { const f = O.Converter({ from: 'cn', to: 'tw' }); return (c: string) => f(c) }
  } catch (e) {}
  return undefined
}
function t2sChar(): ((c: string) => string) | undefined {
  try {
    const O = (window as any).OpenCC
    if (O?.Converter) { const f = O.Converter({ from: 'tw', to: 'cn' }); return (c: string) => f(c) }
  } catch (e) {}
  return undefined
}

function clear(keepUrl = true) {
  for (const m of marks.value) {
    const p = m.parentNode
    m.replaceWith(document.createTextNode(m.textContent || ''))
    p?.normalize()
  }
  marks.value = []
  cur.value = -1
  if (!keepUrl) {
    const u = new URL(location.href)
    u.searchParams.delete('hl')
    history.replaceState(history.state, '', u.pathname + u.search + u.hash)
  }
}

async function apply() {
  marks.value = []
  cur.value = -1
  const q = new URLSearchParams(location.search).get('hl')
  if (!q) return
  await nextTick()
  await new Promise((r) => setTimeout(r, 120))
  try { trad.value = localStorage.getItem('zh-variant') === 't' } catch (e) {}
  // 本站文章多用 layout: page（正文在 .VPPage 里，没有 .vp-doc）
  const root = (document.querySelector('.VPDoc .vp-doc') || document.querySelector('.VPPage') || document.querySelector('.VPContent')) as HTMLElement | null
  if (!root) return
  // 关键词可能是繁体输入的：先转回简体；正文是繁体时，每个字的繁体也算
  const toS = t2sChar()
  const terms = termsOf(toS ? toS(q) : q)
  const re = anyRegex(terms, s2tChar())
  if (!re) return
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest('mark, script, style, .header-anchor') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  })
  const nodes: Text[] = []
  while (walker.nextNode()) nodes.push(walker.currentNode as Text)
  const out: HTMLElement[] = []
  for (const node of nodes) {
    const s = node.nodeValue || ''
    const hs = rangesIn(s, re)
    if (!hs.length) continue
    const frag = document.createDocumentFragment()
    let at = 0
    for (const [x, y] of hs) {
      if (x > at) frag.append(s.slice(at, x))
      const mk = document.createElement('mark')
      mk.className = 'dk-hl'
      mk.textContent = s.slice(x, y)
      frag.append(mk)
      out.push(mk)
      at = y
    }
    if (at < s.length) frag.append(s.slice(at))
    node.parentNode!.replaceChild(frag, node)
  }
  marks.value = out
  if (out.length) jump(0)
}

function navH() {
  const n = document.querySelector('.VPNav') as HTMLElement | null
  return n ? n.getBoundingClientRect().bottom : 64
}
function jump(i: number) {
  const n = marks.value.length
  if (!n) return
  if (cur.value >= 0) marks.value[cur.value]?.classList.remove('is-cur')
  cur.value = (i + n) % n
  const m = marks.value[cur.value]
  m.classList.add('is-cur')
  const y = m.getBoundingClientRect().top + window.scrollY - (window.innerHeight + navH()) / 2 + 20
  window.scrollTo({ top: Math.max(0, y), behavior: i === 0 && cur.value === 0 ? 'auto' : 'smooth' })
}

onMounted(apply)
watch(() => route.path, () => { marks.value = []; apply() })
onBeforeUnmount(() => (marks.value = []))
</script>

<template>
  <div v-if="marks.length" class="dk-hl-nav" role="toolbar">
    <button type="button" :title="Z('上一处', '上一處')" :aria-label="Z('上一处', '上一處')" @click="jump(cur - 1)">‹</button>
    <span class="dk-hl-pos">{{ cur + 1 }} / {{ marks.length }}</span>
    <button type="button" :title="Z('下一处', '下一處')" :aria-label="Z('下一处', '下一處')" @click="jump(cur + 1)">›</button>
    <button type="button" class="dk-hl-x" :title="Z('去掉底色', '去掉底色')" :aria-label="Z('去掉底色', '去掉底色')" @click="clear(false)">×</button>
  </div>
</template>
