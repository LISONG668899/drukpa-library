<script setup>
// 手机、平板（< 960px）上的顶部调整：
//   · 顶栏原来放“搜索”图标的位置，换成“主页”图标（slot: nav-bar-content-before）；
//   · “搜索”挪到下面一栏（Menu / Return to top）的正中，做成带文字的按钮。
// 搜索框本身仍是 VitePress 自带的那一个：这里只是替它“点一下”，不另建第二套搜索。
// 电脑上（≥ 960px）一切照旧，这两个按钮都不显示（见 custom.css）。
import { nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, withBase } from 'vitepress'

const props = defineProps({ part: { type: String, default: 'home' } })   // 'home' | 'search'
const route = useRoute()
const target = ref(null)

function find() {
  target.value = document.querySelector('.VPLocalNav .container')
}
onMounted(() => { if (props.part === 'search') find() })
watch(() => route.path, async () => { if (props.part === 'search') { await nextTick(); find() } })

function openSearch() {
  document.querySelector('.VPNavBarSearch .DocSearch-Button, .VPNavBarSearch button')?.click()
}
</script>

<template>
  <a v-if="part === 'home'" class="dk-home" :href="withBase('/')" aria-label="主页" title="主页">
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3.5 11 12 4l8.5 7" /><path d="M5.5 9.5V20h13V9.5" /><path d="M10 20v-5.5h4V20" />
    </svg>
  </a>
  <Teleport v-else-if="target" :to="target">
    <button class="dk-msearch" type="button" aria-label="搜索" @click="openSearch">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" />
      </svg>
      <span>搜索</span>
    </button>
  </Teleport>
</template>
