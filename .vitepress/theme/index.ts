import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import { withBase } from 'vitepress'
import BackToHome from './BackToHome.vue'
import ChineseConvert from './ChineseConvert.vue'
import MobileNav from './MobileNav.vue'
import SearchHighlight from './SearchHighlight.vue'
import ReadTools from './ReadTools.vue'
import SaveText from './SaveText.vue'
import './custom.css'
import './read-tools.css'

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      // 简/繁切换按钮：顶部导航栏右侧（参考藏汉佛教精华）
      // 手机、平板：顶栏原搜索图标处换成“主页”图标；搜索挪到下一栏正中（MobileNav.vue）
      'nav-bar-content-before': () => h(MobileNav, { part: 'home' }),
      'nav-bar-content-after': () => [h(SaveText, { part: 'nav' }), h(ChineseConvert)],
      'nav-screen-content-before': () => h(SaveText, { part: 'screen' }),
      'layout-bottom': () => [
        h(BackToHome),
        h(MobileNav, { part: 'search' }),
        // 从搜索结果点进来：关键词底色与“上一处 / 下一处”
        h(SearchHighlight),
        // 文章页：字号、菩提叶书签；收藏按钮与“我的收藏”入口
        h(ReadTools),
        h(SaveText, { part: 'page' }),
        h('footer', { class: 'site-footer' }, [
          h('img', { class: 'site-footer-icon', src: withBase('/copy.png'), alt: '' }),
          h('div', { class: 'site-footer-text' }, '© 2026 竹巴噶举妙法宝箧')
        ])
      ]
    })
  }
}
