<script setup lang="ts">
// 我的收藏（/saved/）：上面是收藏的文章，下面是书签。篇名从目录里取（texts.data.mts），与目录一致。
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { data as texts } from './texts.data.mts'
import { RIBBON, bookmarks, getBookmark, leaf, loadShelf, removeBookmark, saved, toggleSaved } from './shelf'
import { T } from './zh'

onMounted(loadShelf)
const name = (x: { path: string; title: string }) => texts[x.path] || ['', x.title || x.path, '']
const list = computed(() => saved.value.map((x) => ({ ...x, n: name(x) })))
const marks = computed(() => bookmarks.value.map((x) => ({ ...x, n: name(x) })))
</script>

<template>
  <div class="dk-saved">
    <p v-if="!list.length && !marks.length" class="dk-saved-none" data-zh>{{ T('还没有收藏的文章', '還沒有收藏的文章') }}</p>

    <ul v-if="list.length">
      <li v-for="x in list" :key="x.path">
        <a class="dk-saved-t" :href="withBase(x.path)">
          <span v-if="x.n[0]" class="cat-tib-sm">{{ x.n[0] }}</span>
          <span class="cat-title">{{ x.n[1] }}</span>
          <span v-if="x.n[2]" class="cat-sub">{{ x.n[2] }}</span>
        </a>
        <span class="dk-saved-op" data-zh>
          <i v-if="getBookmark(x.path)" :title="T('有书签', '有書籤')" v-html="leaf(18)"></i>
          <button type="button" @click="toggleSaved(x.path, x.title)">取消</button>
        </span>
      </li>
    </ul>

    <template v-if="marks.length">
      <h2 data-zh>{{ T('书签', '書籤') }}</h2>
      <ul>
        <li v-for="x in marks" :key="x.path">
          <a class="dk-saved-t" :href="withBase(x.path)">
            <span class="cat-title">{{ x.n[1] }}</span>
          </a>
          <span class="dk-saved-op" data-zh>
            <i v-html="leaf(18)"></i><em>{{ x.pct }}%</em>
            <button type="button" @click="removeBookmark(x.path)">{{ T('删除', '刪除') }}</button>
          </span>
        </li>
      </ul>
    </template>

    <div class="dk-saved-how">
      <p><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path :d="RIBBON" /></svg>文章页上点“收藏”，这一篇就收进这里；再点一下取消。</p>
      <p><i v-html="leaf(18, true)"></i>想记住读到哪里，点右下角的菩提叶，书签就放在屏幕中间那一段；下次打开这一篇，直接回到那里。</p>
      <p class="is-note">收藏和书签只存在您这台设备的浏览器里，换设备或清除浏览器数据后会消失。</p>
    </div>
  </div>
</template>
