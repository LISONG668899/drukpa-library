import { defineConfig } from 'vitepress'
import { withPwa } from '@vite-pwa/vitepress'
import { fileURLToPath, URL } from 'node:url'
import { writeSearchData } from './search-data.mts'

// 站内全文搜索的数据（public/search-data.json）：每次启动开发服务器、构建网站时重新生成
writeSearchData(fileURLToPath(new URL('..', import.meta.url)))

const SITE_URL = 'https://DrukpaTrove.org'
const SITE_TITLE = '竹巴噶举妙法宝箧'
const SITE_DESCRIPTION = '竹巴噶举 · 藏汉译传法要'
const APP_NAME = 'Drukpa'
const OG_IMAGE = `${SITE_URL}/og-cover.png`

function getPageUrl(relativePath: string) {
  const pagePath = relativePath
    .replace(/(^|\/)index\.md$/, '$1')
    .replace(/\.md$/, '.html')
  return encodeURI(`${SITE_URL}/${pagePath}`)
}

function upsertMeta(
  head: any[],
  attrName: 'property' | 'name',
  attrValue: string,
  content: string
) {
  const existing = head.find((item) => {
    return item[0] === 'meta' && item[1]?.[attrName] === attrValue
  })
  if (existing) {
    existing[1].content = content
    return
  }
  head.push(['meta', { [attrName]: attrValue, content }])
}

export default withPwa(defineConfig({
  base: '/',
  lang: 'zh-CN',

  title: SITE_TITLE,
  description: SITE_DESCRIPTION,

  sitemap: {
    hostname: SITE_URL
  },
  lastUpdated: true,

  // 用定制的搜索框替换 VitePress 自带的：输入时不弹出结果，按回车才搜索
  vite: {
    resolve: {
      alias: [
        {
          find: /^.*\/VPLocalSearchBox\.vue$/,
          replacement: fileURLToPath(
            new URL('./components/DrukpaSearchBox.vue', import.meta.url)
          )
        }
      ]
    }
  },

  head: [
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['link', { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' }],
    ['link', { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' }],
    ['link', { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' }],
    ['meta', { name: 'theme-color', content: '#b06a43' }],
    ['meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }],
    ['meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'default' }],
    ['meta', { name: 'apple-mobile-web-app-title', content: APP_NAME }],
    ['script', {}, "(function(){var L=[];function f(k,a){L.push(k+': '+[].map.call(a,function(x){return x&&x.stack?x.stack:x&&x.outerHTML?x.outerHTML.slice(0,200):String(x)}).join(' '))}['error','warn'].forEach(function(k){var o=console[k];console[k]=function(){f(k,arguments);o.apply(console,arguments)}});addEventListener('error',function(e){f('EV',[e.message||'',e.target&&(e.target.src||e.target.href)||'',e.error])},true);addEventListener('unhandledrejection',function(e){f('REJ',[e.reason])});setInterval(function(){var d=document.getElementById('dbgx');if(!d){d=document.createElement('pre');d.id='dbgx';d.setAttribute('role','log');document.body.appendChild(d)}d.textContent='DBG '+L.length+' '+L.join(' || ').slice(0,3000)},400)})()"],
    // 读者选过的字号：页面显示之前就设好，免得先小后大跳一下（按钮在 theme/ReadTools.vue）
    ['script', {}, "try{var s=+localStorage.getItem('dk-read-scale');if(s>0)document.documentElement.style.setProperty('--dk-scale',s)}catch(e){}"]
  ],

  themeConfig: {
    siteTitle: SITE_TITLE,
    // 界面文字改成中文（手机第二栏的 Menu、菜单里的 Appearance 等）
    sidebarMenuLabel: '目录',
    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换到浅色',
    darkModeSwitchTitle: '切换到深色',
    returnToTopLabel: '回到顶部',
    logo: '/logo.png',
    nav: [
      { text: '主页', link: '/' },
      { text: '关于我们', link: '/关于我们/' },
      { text: '竹巴噶举', link: '/竹巴噶举简介/' }
    ],
    sidebar: [
      {
        text: '内容导航',
        items: [
          { text: '竹巴噶举', link: '/竹巴噶举简介/' }
        ]
      }
    ],
    search: {
      provider: 'local',
      options: {
        // 默认展开每条结果的正文摘录，方便确认关键词出现在哪里
        detailedView: true,

        // ===== 让整页正文都进入搜索索引 =====
        // VitePress 只收录 Markdown 标题（# / ##）之后的文字；
        // 本站文章正文多用 HTML 书写、没有 Markdown 标题，会被整篇漏掉。
        // 这里在每页开头补一个以页面标题命名的隐形标题，整页内容就都能搜到。
        _render: (src, env, md) => {
          const html = md.render(src, env)
          if (env.frontmatter?.search === false) return ''
          // 不收录 VitePress 自带的示例页和说明文件
          if (/^(README|api-examples|markdown-examples)\.md$/i.test(env.relativePath)) return ''
          const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)
          const title = String(
            env.frontmatter?.title ||
              (h1 ? h1[1].replace(/<[^>]+>/g, '') : '') ||
              env.relativePath.replace(/(^|\/)index\.md$/, '').replace(/\.md$/, '') ||
              '主页'
          ).trim()
          return `<h1>${title}<a class="header-anchor" href="#"></a></h1>\n` + html
        },

        // 每次打开搜索框都是空的，不自动带出上次的关键词和结果
        disableQueryPersistence: true,

        // ===== 中文/藏文分词 =====
        // VitePress 默认只按空格和标点切词，中文整句连写会变成一个“词”，
        // 所以搜“大手印”往往搜不到。这里改为：汉字切成单字 + 两字组，
        // 藏文按音节点（ཙེག་）切成音节。
        // 注意：这两个函数会被原样送到浏览器执行，函数内部不能引用外部变量。
        miniSearch: {
          options: {
            // 建索引时用：汉字单字 + 相邻两字
            tokenize: (text) => {
              const tokens = []
              const parts = text.split(/[\n\r\s\p{Z}\p{P}]+/u)
              for (const part of parts) {
                if (!part) continue
                const segs = part.match(/[㐀-鿿豈-﫿]+|[^㐀-鿿豈-﫿]+/g) || []
                for (const seg of segs) {
                  if (/^[㐀-鿿豈-﫿]/.test(seg)) {
                    for (let i = 0; i < seg.length; i++) {
                      tokens.push(seg[i])
                      if (i + 1 < seg.length) tokens.push(seg.slice(i, i + 2))
                    }
                  } else {
                    tokens.push(seg)
                  }
                }
              }
              return tokens
            }
          },
          searchOptions: {
            // 搜索时用：只取相邻两字（单字查询则用单字），
            // 并要求全部命中，相当于按连续词组查找
            tokenize: (text) => {
              const tokens = []
              const parts = text.split(/[\n\r\s\p{Z}\p{P}]+/u)
              for (const part of parts) {
                if (!part) continue
                const segs = part.match(/[㐀-鿿豈-﫿]+|[^㐀-鿿豈-﫿]+/g) || []
                for (const seg of segs) {
                  if (/^[㐀-鿿豈-﫿]/.test(seg)) {
                    if (seg.length === 1) {
                      tokens.push(seg)
                    } else {
                      for (let i = 0; i + 1 < seg.length; i++) tokens.push(seg.slice(i, i + 2))
                    }
                  } else {
                    tokens.push(seg)
                  }
                }
              }
              return tokens
            },
            combineWith: 'AND',
            fuzzy: false,
            prefix: true,
            boost: { title: 4, text: 2, titles: 1 }
          }
        },

        translations: {
          button: { buttonText: '搜索', buttonAriaLabel: '搜索' },
          modal: {
            displayDetails: '显示详细列表',
            resetButtonTitle: '清除查询条件',
            backButtonTitle: '关闭搜索',
            noResultsText: '无法找到相关结果',
            footer: {
              selectText: '选择',
              navigateText: '切换',
              closeText: '关闭'
            }
          }
        }
      }
    }
  },

  // ===== PWA（渐进式网页应用）=====
  pwa: {
    registerType: 'autoUpdate',
    includeAssets: ['favicon-32x32.png', 'favicon-16x16.png', 'apple-touch-icon.png'],
    manifest: {
      id: '/',
      name: APP_NAME,
      short_name: APP_NAME,
      description: SITE_DESCRIPTION,
      lang: 'zh-CN',
      theme_color: '#b06a43',
      background_color: '#ffffff',
      display: 'standalone',
      orientation: 'portrait',
      scope: '/',
      start_url: '/',
      prefer_related_applications: false,
      icons: [
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
      ]
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,woff2,woff,ttf,png,jpg,jpeg,svg,webp,ico}'],
      maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      cleanupOutdatedCaches: true,
      // 网址后面带参数（?v=2、?hl=关键词、微信加的 ?from=… 等）时，照样从离线缓存里取那一页
      ignoreURLParametersMatching: [/.*/],
      // 缓存里没有的网址交给服务器，不再一律拿主页顶替（插件默认是 'index.html'，老读者因此被带到主页）
      navigateFallback: null
    }
  }
}))
