<script setup lang="ts">
// “收藏”按钮和“我的收藏”入口。标志与白莲花相同（RIBBON）。
//   part="nav"     电脑：顶栏右侧，简繁按钮左边，“收藏”入口
//   part="screen"  手机：右上角菜单里的“我的收藏”
//   part="page"    文章页：“收藏”按钮（手机、平板在“目录 / 搜索”那一栏的右端；电脑在右上角，跟着文章不动）
//                  主页、目录页：同一位置是“我的收藏”入口
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, withBase } from 'vitepress'
import { data as texts } from './texts.data.mts'
import { RIBBON, isSaved, loadShelf, saved, textPath, toggleSaved } from './shelf'
import { T } from './zh'

const props = defineProps<{ part: 'nav' | 'screen' | 'page' }>()
const route = useRoute()
const bar = ref<Element | null>(null)
const ready = ref(false)
const path = computed(() => textPath(route.path))
const isText = computed(() => !!texts[path.value])
const onSavedPage = computed(() => path.value === '/saved/')
const on = computed(() => { saved.value; return isSaved(path.value) })

async function find() {
  await nextTick()
  bar.value = document.querySelector('.VPLocalNav .container')
}
onMounted(() => {
  loadShelf()
  ready.value = true
  if (props.part === 'page') find()
})
watch(() => route.path, () => { if (props.part === 'page') find() })
const toggle = () => toggleSaved(path.value, texts[path.value]?.[1] || '')
</script>

<template>
  <a v-if="part === 'nav'" class="dk-shelf-nav" :class="{ on: onSavedPage }" :href="withBase('/saved/')" title="我的收藏">
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path :d="RIBBON" /></svg><span>收藏</span>
  </a>
  <a v-else-if="part === 'screen'" class="dk-shelf-screen" :href="withBase('/saved/')">
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path :d="RIBBON" /></svg><span>我的收藏</span>
  </a>
  <template v-else-if="ready">
    <Teleport v-if="bar" :to="bar">
      <div class="dk-shelf-bar" data-zh>
        <button v-if="isText" class="dk-save" :class="{ on }" type="button" :aria-pressed="on"
          :title="on ? T('再点一下取消收藏', '再點一下取消收藏') : T('收藏这一篇', '收藏這一篇')" @click="toggle">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path :d="RIBBON" /></svg><span>{{ on ? '已收藏' : '收藏' }}</span>
        </button>
        <a v-if="!onSavedPage" class="dk-shelf-link" :class="{ beside: isText }" :href="withBase('/saved/')">
          <svg v-if="!isText" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path :d="RIBBON" /></svg><span>我的收藏</span>
        </a>
      </div>
    </Teleport>
    <button v-if="isText" class="dk-save dk-save-desk" :class="{ on }" type="button" :aria-pressed="on" data-zh
      :aria-label="on ? '已收藏' : '收藏'" :title="on ? T('再点一下取消收藏', '再點一下取消收藏') : T('收藏这一篇', '收藏這一篇')" @click="toggle">
      <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path :d="RIBBON" /></svg><span>{{ on ? '已收藏' : '收藏' }}</span>
    </button>
  </template>
</template>
