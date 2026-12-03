<script setup>
// 左下角“返回”（首页以外常驻）；右下角“返回顶部”（往下滚过一屏左右才出现）。
// 返回：在本站里点进来的，退回上一页（回到原来的位置）；直接打开链接进来的，回到上一级目录。
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter, withBase } from 'vitepress'

const route = useRoute()
const router = useRouter()
const ready = ref(false)
const isHome = computed(() => {
  const p = decodeURIComponent(route.path)
  return p === '/' || p === '/index.html'
})

const stack = []
let popped = false
const here = () => location.pathname + location.search
function goBack() {
  if (stack.length > 1) { history.back(); return }
  const p = decodeURIComponent(route.path).replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '')
  const parent = p.replace(/\/[^/]*$/, '/') || '/'
  router.go(withBase(parent))
}

const showTop = ref(false)
const onScroll = () => { showTop.value = window.scrollY > Math.max(500, window.innerHeight * 0.85) }
function goTop() {
  window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

onMounted(() => {
  ready.value = true
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  stack.push(here())
  const prev = router.onAfterRouteChange
  router.onAfterRouteChange = (to) => {
    const u = here()
    if (popped && stack.length > 1 && stack[stack.length - 2] === u) stack.pop()
    else if (stack[stack.length - 1] !== u) stack.push(u)
    popped = false
    return prev?.(to)
  }
  window.addEventListener('popstate', () => { popped = true })
})
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
})
</script>

<template>
  <Transition name="dk-fade">
    <button v-if="ready && !isHome" class="dk-float dk-back" type="button" aria-label="返回上一页" title="返回" @click="goBack">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H6m6-6-6 6 6 6"/></svg>
    </button>
  </Transition>
  <Transition name="dk-fade">
    <button v-if="showTop" class="dk-float dk-top" type="button" aria-label="返回顶部" title="返回顶部" @click="goTop">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V6m-6 6 6-6 6 6"/></svg>
    </button>
  </Transition>
</template>
