// 当前是简体还是繁体（ChineseConvert.vue 切换时更新）。
// 会变动的按钮文字自己写好简繁两份，用 T(简, 繁) 取；外层元素加 data-zh，ChineseConvert 就不再去转它。
import { ref } from 'vue'

export const trad = ref(false)
export const T = (s: string, t: string) => (trad.value ? t : s)
