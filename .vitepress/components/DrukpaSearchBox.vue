<!-- 竹巴噶举定制搜索框（替换 VitePress 自带的 VPLocalSearchBox，见 config.mts）
     · 输入时不弹结果，按回车或点放大镜才搜
     · 显示关键词在所选范围里共出现几次、见于几篇；出现越多的文章越靠前，全部列出
     · 范围：默认是读者当前所在的板块（在首页就是全站），可一键换成全站，或展开勾选板块
     · 点开文章，关键词有淡淡的底色，可逐处跳转（网址带 ?hl=，见 theme/SearchHighlight.vue）
     · 跟随顶部“简/繁”按钮：繁体模式下输入繁体也能搜到，界面与结果显示繁体
     · 数据：public/search-data.json（构建时由 search-data.mts 从各篇原稿生成） -->
<script lang="ts" setup>
import { onKeyStroke, useEventListener, useScrollLock } from '@vueuse/core'
import { useFocusTrap } from '@vueuse/integrations/useFocusTrap'
import { inBrowser, useRoute, useRouter, withBase } from 'vitepress'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { anyRegex, countIn, excerpt, termRegexes, termsOf } from '../theme/searchMatch'

const emit = defineEmits<{ (e: 'close'): void }>()
const el = shallowRef<HTMLElement>()
const resultsEl = shallowRef<HTMLElement>()
const route = useRoute()
const router = useRouter()
const PAGE = 30

/* ---------- 数据（全站一个文件，取一次） ---------- */
type Doc = [url: string, title: string, mod: string, text: string]
interface Data { mods: [string, string][]; docs: Doc[] }
let dataP: Promise<Data> | null = (globalThis as any).__dkSearchData || null
function loadData() {
  if (!dataP) {
    dataP = fetch(withBase('/search-data.json')).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
    dataP.catch(() => { dataP = null; (globalThis as any).__dkSearchData = null })
    ;(globalThis as any).__dkSearchData = dataP
  }
  return dataP
}
const data = shallowRef<Data | null>(null)

/* ---------- 简繁 ---------- */
const zhMode = ref<'s' | 't'>('s')
try { zhMode.value = localStorage.getItem('zh-variant') === 't' ? 't' : 's' } catch (e) {}
const Z = (s: string, t: string) => (zhMode.value === 't' ? t : s)
let t2s: ((x: string) => string) | null = null
let t2sLoading: Promise<void> | null = null
function loadT2S() {
  if (t2s) return Promise.resolve()
  if (!t2sLoading) {
    t2sLoading = fetch(withBase('/opencc/t2cn.js'))
      .then((r) => r.text())
      .then((code) => {
        const mod: any = { exports: {} }
        new Function('exports', 'module', 'define', code)(mod.exports, mod, undefined)
        t2s = mod.exports.Converter({ from: 'tw', to: 'cn' })
      })
      .catch(() => { t2sLoading = null })
  }
  return t2sLoading
}
let s2t: ((x: string) => string) | null = null
function getS2T() {
  if (s2t) return s2t
  try { const O = (window as any).OpenCC; if (O?.Converter) s2t = O.Converter({ from: 'cn', to: 'tw' }) } catch (e) {}
  return s2t
}
function toTrad() {
  if (zhMode.value !== 't' || !el.value) return
  const conv = getS2T()
  if (!conv) return
  const w = document.createTreeWalker(el.value, NodeFilter.SHOW_TEXT)
  let n: Node | null
  while ((n = w.nextNode())) {
    const t = n as Text
    if (/[一-鿿]/.test(t.data)) { const v = conv(t.data); if (v !== t.data) t.data = v }
  }
}
const retrad = () => nextTick(toTrad)

/* ---------- 搜索 ---------- */
const filterText = ref('')
const asked = ref('')          // 读者输入的（结果对应的）关键词
const searching = ref(false)
const failed = ref(false)
interface Hit { i: number; n: number }
const allHits = shallowRef<Hit[]>([])
let re: RegExp | null = null

async function commit() {
  const typed = filterText.value.trim()
  if (!typed) return
  searching.value = true
  failed.value = false
  try {
    let q = typed
    if (zhMode.value === 't') { await loadT2S(); if (t2s) q = t2s(q) }
    const d = data.value || (data.value = await loadData())
    const terms = termsOf(q)
    const res = termRegexes(terms)
    re = anyRegex(terms)
    const hits: Hit[] = []
    d.docs.forEach((doc, i) => {
      let n = 0
      for (const r of res) { const k = countIn(doc[3], r); if (!k) return; n += k }
      if (n) hits.push({ i, n })
    })
    hits.sort((a, b) => b.n - a.n || a.i - b.i)
    allHits.value = hits
    asked.value = typed
    if (!scopeSet) { sel.value = defaultScope(); scopeSet = true }
    shownN.value = PAGE
    selectedIndex.value = shown.value.length ? 0 : -1
  } catch (e) {
    failed.value = true
  } finally {
    searching.value = false
    retrad()
    nextTick(() => resultsEl.value?.scrollTo({ top: 0 }))
  }
}

/* ---------- 范围（板块） ---------- */
const mods = computed(() => data.value?.mods.map((m) => m[0]) || [])
const sel = ref<Set<string>>(new Set())      // 空 = 全站
let scopeSet = false
const panel = ref(false)
const here = computed(() => {
  let p = route.path
  try { p = decodeURIComponent(p) } catch (e) {}
  const m = p.split('/').filter(Boolean)[0] || ''
  return mods.value.includes(m) ? m : ''
})
const defaultScope = () => (here.value ? new Set([here.value]) : new Set<string>())
const modOf = (h: Hit) => data.value!.docs[h.i][2]
const hits = computed(() => (sel.value.size ? allHits.value.filter((h) => sel.value.has(modOf(h))) : allHits.value))
const total = computed(() => hits.value.reduce((a, h) => a + h.n, 0))
const perMod = computed(() => {
  const m = new Map<string, number>()
  for (const h of allHits.value) m.set(modOf(h), (m.get(modOf(h)) || 0) + 1)
  return m
})
const scopeName = computed(() => {
  if (!sel.value.size) return Z('全站', '全站')
  if (sel.value.has('__none__')) return Z('（未选范围）', '（未選範圍）')
  const names = mods.value.filter((m) => sel.value.has(m))
  return names.length > 3 ? names.slice(0, 3).join('、') + Z(` 等 ${names.length} 个板块`, ` 等 ${names.length} 個板塊`) : names.join('、')
})
function setSel(s: Set<string>) {
  if (s.size && s.size === mods.value.length && !s.has('__none__')) s = new Set()
  sel.value = s
  shownN.value = PAGE
  selectedIndex.value = shown.value.length ? 0 : -1
  retrad()
}
const isOn = (m: string) => !sel.value.size || sel.value.has(m)
function flip(m: string) {
  const s = new Set(sel.value.size ? sel.value : mods.value)
  s.delete('__none__')
  s.has(m) ? s.delete(m) : s.add(m)
  setSel(s.size ? s : new Set(['__none__']))
}
const onlyHere = computed(() => here.value && sel.value.size === 1 && sel.value.has(here.value))

/* ---------- 结果 ---------- */
const shownN = ref(PAGE)
const shown = computed(() => hits.value.slice(0, shownN.value))
const excerptOf = (h: Hit) => excerpt(data.value!.docs[h.i][3], re)
const hrefOf = (h: Hit) => withBase(data.value!.docs[h.i][0]) + '?hl=' + encodeURIComponent(asked.value)
function more() { shownN.value += PAGE; retrad() }
watch([shownN, panel], retrad)

/* ---------- 输入框 ---------- */
const searchInput = ref<HTMLInputElement>()
onMounted(() => {
  searchInput.value?.focus()
  loadData().then((d) => { data.value = d }).catch(() => {})
  if (zhMode.value === 't') loadT2S()
  retrad()
})
watch(filterText, (v) => {
  if (asked.value && v.trim() !== asked.value) { allHits.value = []; asked.value = '' }
})
function resetSearch() {
  filterText.value = ''
  allHits.value = []
  asked.value = ''
  nextTick(() => searchInput.value?.focus())
}
async function submitSearch() {
  await commit()
  searchInput.value?.blur()
}

/* ---------- 键盘 ---------- */
const selectedIndex = ref(-1)
function scrollSel() { nextTick(() => el.value?.querySelector('.result.selected')?.scrollIntoView({ block: 'nearest' })) }
onKeyStroke('ArrowUp', (e) => { if (!shown.value.length) return; e.preventDefault(); selectedIndex.value = (selectedIndex.value - 1 + shown.value.length) % shown.value.length; scrollSel() })
onKeyStroke('ArrowDown', (e) => { if (!shown.value.length) return; e.preventDefault(); selectedIndex.value = (selectedIndex.value + 1) % shown.value.length; scrollSel() })
onKeyStroke('Enter', (e) => {
  if (e.isComposing) return
  if (e.target instanceof HTMLButtonElement || (e.target instanceof HTMLInputElement && e.target.type === 'checkbox')) return
  if (e.target instanceof HTMLInputElement && filterText.value.trim() !== asked.value) { e.preventDefault(); commit(); return }
  const h = shown.value[selectedIndex.value]
  if (h) { e.preventDefault(); go(hrefOf(h)) }
})
onKeyStroke('Escape', () => { if (panel.value) panel.value = false; else emit('close') })
function go(href: string) { router.go(href); emit('close') }

/* ---------- 打开、关闭 ---------- */
const { activate } = useFocusTrap(el, { immediate: true, allowOutsideClick: true, clickOutsideDeactivates: true, escapeDeactivates: true })
onMounted(() => window.history.pushState(null, '', null))
useEventListener('popstate', (e) => { e.preventDefault(); emit('close') })
const isLocked = useScrollLock(inBrowser ? document.body : null)
onMounted(() => nextTick(() => { isLocked.value = true; nextTick().then(() => activate()) }))
onBeforeUnmount(() => { isLocked.value = false })
</script>

<template>
  <Teleport to="body">
    <div ref="el" role="dialog" aria-modal="true" class="VPLocalSearchBox">
      <div class="backdrop" @click="$emit('close')" />
      <div class="shell">
        <form class="search-bar" @submit.prevent="submitSearch">
          <label id="localsearch-label" for="localsearch-input" class="sr-only">{{ Z('搜索', '搜尋') }}</label>
          <input
            ref="searchInput"
            v-model="filterText"
            aria-labelledby="localsearch-label"
            autocapitalize="off"
            autocomplete="off"
            autocorrect="off"
            class="search-input"
            id="localsearch-input"
            enterkeyhint="search"
            maxlength="64"
            spellcheck="false"
            type="search"
          />
          <div class="search-actions">
            <button class="submit-button" type="submit" :title="Z('搜索', '搜尋')" :aria-label="Z('搜索', '搜尋')">
              <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true"><circle cx="10.6" cy="10.6" r="6.25" stroke="currentColor" stroke-width="1.8"/><path d="M15.15 15.15 21 21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
            </button>
            <button class="clear-button" type="button" :disabled="!filterText" :title="Z('清除', '清除')" @click="resetSearch">
              <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
            </button>
          </div>
        </form>

        <div v-if="searching" class="no-results">{{ Z('正在搜索……', '正在搜尋……') }}</div>
        <div v-else-if="failed" class="no-results">{{ Z('搜索暂时不可用，请稍后再试', '搜尋暫時不可用，請稍後再試') }}</div>
        <template v-else-if="asked && data">
          <div class="dk-sum">
            <p class="dk-sum-line">
              <template v-if="hits.length">
                “<strong>{{ asked }}</strong>”{{ Z('在', '在') }}<b class="dk-scope-name">{{ scopeName }}</b>{{ Z('共出现', '共出現') }} <b>{{ total }}</b> {{ Z('次，见于', '次，見於') }} <b>{{ hits.length }}</b> {{ Z('篇文章', '篇文章') }}
              </template>
              <template v-else>
                <b class="dk-scope-name">{{ scopeName }}</b>{{ Z('里没有找到', '裡沒有找到') }}“<strong>{{ asked }}</strong>”
              </template>
            </p>
            <div class="dk-scopes">
              <button v-if="here" type="button" :class="{ on: onlyHere }" @click="setSel(new Set([here]))">{{ here }}<i>{{ perMod.get(here) || 0 }}</i></button>
              <button type="button" :class="{ on: !sel.size }" @click="setSel(new Set())">{{ Z('全站', '全站') }}<i>{{ allHits.length }}</i></button>
              <button type="button" class="dk-pick" :class="{ open: panel }" :aria-expanded="panel" @click="panel = !panel">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /></svg>
                {{ Z('选择范围', '選擇範圍') }}
              </button>
            </div>
            <div v-if="panel" class="dk-tree">
              <div class="dk-tree-tools">
                <button type="button" @click="setSel(new Set())">{{ Z('全选', '全選') }}</button>
                <button type="button" @click="setSel(new Set(['__none__']))">{{ Z('全不选', '全不選') }}</button>
                <button type="button" class="dk-tree-done" @click="panel = false">{{ Z('完成', '完成') }}</button>
              </div>
              <label v-for="m in mods" :key="m" class="dk-row" :class="{ dim: !perMod.get(m) }">
                <input type="checkbox" :checked="isOn(m)" @change="flip(m)" />
                <span>{{ m }}</span>
                <i v-if="perMod.get(m)">{{ perMod.get(m) }}</i>
              </label>
            </div>
          </div>

          <ul ref="resultsEl" class="results">
            <li v-for="(h, index) in shown" :key="h.i">
              <a :href="hrefOf(h)" class="result" :class="{ selected: selectedIndex === index }" @click.prevent="go(hrefOf(h))" @mouseenter="selectedIndex = index">
                <div>
                  <div class="titles">
                    <span class="title main"><span class="text">{{ data.docs[h.i][1] }}</span></span>
                  </div>
                  <div class="dk-meta"><span>{{ data.docs[h.i][2] }}</span><b>{{ Z(`出现 ${h.n} 次`, `出現 ${h.n} 次`) }}</b></div>
                  <div class="excerpt-wrapper">
                    <div class="excerpt" inert><div class="vp-doc dk-ex" v-html="excerptOf(h)" /></div>
                  </div>
                </div>
              </a>
            </li>
            <li v-if="hits.length > shownN" class="dk-more-li">
              <button type="button" class="dk-more" @click="more">{{ Z('显示更多', '顯示更多') }}（{{ shownN }} / {{ hits.length }}）</button>
            </li>
          </ul>
        </template>
      </div>
    </div>
  </Teleport>
</template>

<style>
html.dark .VPLocalSearchBox { --dk-accent: #d49a74; --dk-hover: rgba(212, 154, 116, .12); }
</style>

<style scoped>
.VPLocalSearchBox {
  /* 【竹巴定制】网站主色 */
  --vp-c-brand-1: #b06a43;
  --vp-c-brand-2: #9a5a37;
  --vp-c-brand-3: #b06a43;
  --vp-local-search-highlight-bg: #b06a43;
  --vp-local-search-highlight-text: #fff;
  --vp-local-search-result-selected-border: #b06a43;
  --dk-accent: #b06a43;
  --dk-hover: rgba(176, 106, 67, .1);
  position: fixed;
  z-index: 100;
  inset: 0;
  display: flex;
}

.backdrop {
  position: absolute;
  inset: 0;
  background: var(--vp-backdrop-bg-color);
  transition: opacity 0.5s;
}

.shell {
  position: relative;
  padding: 12px;
  /* 【竹巴定制】上下居中 */
  margin: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
  /* 跟随浅色/深色模式：与页面同底色 */
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  box-shadow: 0 12px 40px rgba(0, 0, 0, .18);
  width: min(100vw - 60px, 900px);
  height: min-content;
  max-height: min(100vh - 128px, 900px);
  border-radius: 6px;
}

@media (max-width: 767px) {
  .shell {
    /* 【竹巴定制】手机上不再全屏贴顶，改为中间的卡片；
       放在屏幕约三成高度处，弹出键盘后也不会被挡住 */
    margin: 28vh auto auto;
    width: calc(100vw - 24px);
    height: min-content;
    max-height: 60vh;
    border-radius: 10px;
  }
}

.search-bar {
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  display: flex;
  align-items: center;
  height: 48px;
  padding: 0 4px 0 8px;
  cursor: text;
}

@media (max-width: 767px) {
  .search-bar {
    padding: 0 8px;
  }
}

.search-bar:focus-within {
  border-color: var(--vp-c-brand-1);
}

.local-search-icon {
  display: block;
  font-size: 18px;
}

.navigate-icon {
  display: block;
  font-size: 14px;
}

.search-icon {
  margin: 8px;
}

@media (max-width: 767px) {
  .search-icon {
    display: none;
  }
}

/* 【竹巴定制】右侧只留“搜索”“清除”两个图标按钮，颜色随网站主色 */
.search-actions button.submit-button,
.search-actions button.clear-button {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  padding: 0;
  border-radius: 6px;
}
.search-actions button.submit-button { color: var(--dk-accent); }
.search-actions button.clear-button { color: var(--vp-c-text-2); }
.search-actions button.submit-button:hover,
.search-actions button.clear-button:not([disabled]):hover {
  background: var(--dk-hover);
  color: var(--dk-accent);
}
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

/* 【竹巴定制】隐藏浏览器自带的“×”，避免与右侧清除键重复 */
.search-input::-webkit-search-cancel-button {
  -webkit-appearance: none;
  display: none;
}

.search-input {
  padding: 6px 12px;
  font-size: inherit;
  width: 100%;
}

@media (max-width: 767px) {
  .search-input {
    padding: 6px 4px;
  }
}

.search-actions {
  display: flex;
  gap: 4px;
}

@media (any-pointer: coarse) {
  .search-actions {
    gap: 8px;
  }
}

.search-actions button {
  padding: 8px;
}

.search-actions button:not([disabled]):hover,
.toggle-layout-button.detailed-list {
  color: var(--vp-c-brand-1);
}

.search-actions button.clear-button:disabled {
  opacity: 0.37;
}

.search-keyboard-shortcuts {
  font-size: 0.8rem;
  opacity: 75%;
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  line-height: 14px;
}

.search-keyboard-shortcuts span {
  display: flex;
  align-items: center;
  gap: 4px;
}

@media (max-width: 767px) {
  .search-keyboard-shortcuts {
    display: none;
  }
}

.search-keyboard-shortcuts kbd {
  background: rgba(128, 128, 128, 0.1);
  border-radius: 4px;
  padding: 3px 6px;
  min-width: 24px;
  display: inline-block;
  text-align: center;
  vertical-align: middle;
  border: 1px solid rgba(128, 128, 128, 0.15);
  box-shadow: 0 2px 2px 0 rgba(0, 0, 0, 0.1);
}

.results {
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.result {
  display: flex;
  align-items: center;
  gap: 8px;
  border-radius: 4px;
  transition: none;
  line-height: 1rem;
  border: solid 2px var(--vp-local-search-result-border);
  outline: none;
}

.result > div {
  margin: 12px;
  width: 100%;
  overflow: hidden;
}

@media (max-width: 767px) {
  .result > div {
    margin: 8px;
  }
}

.titles {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  position: relative;
  z-index: 1001;
  padding: 2px 0;
}

.title {
  display: flex;
  align-items: center;
  gap: 4px;
}

.title.main {
  font-weight: 500;
}

.title-icon {
  opacity: 0.5;
  font-weight: 500;
  color: var(--vp-c-brand-1);
}

.title svg {
  opacity: 0.5;
}

.result.selected {
  --vp-local-search-result-bg: var(--vp-local-search-result-selected-bg);
  border-color: var(--vp-local-search-result-selected-border);
}

.excerpt-wrapper {
  position: relative;
}

.excerpt {
  opacity: 50%;
  pointer-events: none;
  max-height: 140px;
  overflow: hidden;
  position: relative;
  margin-top: 4px;
}

.result.selected .excerpt {
  opacity: 1;
}

.excerpt :deep(*) {
  font-size: 0.8rem !important;
  line-height: 130% !important;
}

.titles :deep(mark),
.excerpt :deep(mark) {
  background-color: var(--vp-local-search-highlight-bg);
  color: var(--vp-local-search-highlight-text);
  border-radius: 2px;
  padding: 0 2px;
}

.excerpt :deep(.vp-code-group) .tabs {
  display: none;
}

.excerpt :deep(.vp-code-group) div[class*='language-'] {
  border-radius: 8px !important;
}

.excerpt-gradient-bottom {
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 100%;
  height: 8px;
  background: linear-gradient(transparent, var(--vp-local-search-result-bg));
  z-index: 1000;
}

.excerpt-gradient-top {
  position: absolute;
  top: -1px;
  left: 0;
  width: 100%;
  height: 8px;
  background: linear-gradient(var(--vp-local-search-result-bg), transparent);
  z-index: 1000;
}

.result.selected .titles,
.result.selected .title-icon {
  color: var(--vp-c-brand-1) !important;
}

.no-results {
  font-size: 0.9rem;
  text-align: center;
  padding: 12px;
}

svg {
  flex: none;
}

/* 【竹巴定制】次数、范围 */
.dk-sum { padding: 0 2px; }
.dk-sum-line { margin: 0 0 8px; font-size: 14px; line-height: 1.7; color: var(--vp-c-text-2); }
.dk-sum-line strong, .dk-sum-line b { color: var(--vp-c-text-1); }
.dk-sum-line .dk-scope-name { color: var(--dk-accent); font-weight: 600; }
.dk-scopes { display: flex; flex-wrap: wrap; gap: 6px; }
.dk-scopes button { display: inline-flex; align-items: center; gap: 6px; padding: 3px 11px; border: 1px solid var(--vp-c-divider); border-radius: 999px; font-size: 13px; color: var(--vp-c-text-2); }
.dk-scopes button i { font-style: normal; font-size: 12px; color: var(--vp-c-text-3); }
.dk-scopes button.on, .dk-scopes button.open { border-color: var(--dk-accent); color: var(--dk-accent); background: var(--dk-hover); }
.dk-tree { margin-top: 10px; padding: 8px 10px; border: 1px solid var(--vp-c-divider); border-radius: 8px; font-size: 14px; display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 2px 14px; }
.dk-tree-tools { grid-column: 1 / -1; display: flex; gap: 14px; padding-bottom: 4px; font-size: 13px; color: var(--dk-accent); }
.dk-tree-done { margin-left: auto; font-weight: 600; }
.dk-row { display: flex; align-items: center; gap: 7px; min-height: 30px; cursor: pointer; }
.dk-row.dim { opacity: .45; }
.dk-row input { accent-color: var(--dk-accent); width: 15px; height: 15px; }
.dk-row i { margin-left: auto; font-style: normal; font-size: 12px; color: var(--vp-c-text-3); }
.dk-meta { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 3px; font-size: 12.5px; line-height: 1.4; color: var(--vp-c-text-3); }
.dk-meta b { font-weight: 500; color: var(--dk-accent); }
.excerpt .dk-ex { font-size: 13.5px !important; line-height: 1.8 !important; font-family: var(--vp-font-family-base), "Noto Serif Tibetan Web" !important; }
.dk-sum-line strong { font-family: var(--vp-font-family-base), "Noto Serif Tibetan Web"; }
.excerpt .dk-ex :deep(mark) { background: rgba(176, 106, 67, .2); color: inherit; padding: 0 1px; }
.excerpt { opacity: .8; max-height: none; }
.search-input { font-family: var(--vp-font-family-base), "Noto Serif Tibetan Web"; }
.dk-more-li { list-style: none; text-align: center; }
.dk-more { margin: 6px auto 2px; padding: 6px 16px; border: 1px solid var(--vp-c-divider); border-radius: 999px; font-size: 13px; color: var(--dk-accent); }
</style>
