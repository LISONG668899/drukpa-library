---
layout: page
title: 首页
---

<div class="dz-home">

  <div class="dz-zang">དཔལ་འབྲུག་པའི་དམ་ཆོས་ཟ་མ་ཏོག</div>
  <h1 class="dz-title">竹巴噶举妙法宝箧</h1>
  <img class="dz-emblem" src="/emblem.webp" alt="ཡོངས་རྫོགས་བསྟན་པའི་དཔལ་ལྡན་འབྲུག་པ།" width="288" height="240">

  <a class="dz-card" href="/祖师简介/">
    <span class="dz-card-tib">བླ་མ་གོང་མའི་རྣམ་ཐར</span>
    <span class="dz-card-zh">祖师简介</span>
  </a>
  <a class="dz-card" href="/祖师教言/">
    <span class="dz-card-tib">བླ་མ་གོང་མའི་ཞལ་གདམས</span>
    <span class="dz-card-zh">祖师教言</span>
  </a>
  <a class="dz-card" href="/皈依发心/">
    <span class="dz-card-tib">སྐྱབས་སེམས་ལེན་ཆོག་སྐོར</span>
    <span class="dz-card-zh">皈依发心</span>
  </a>
  <a class="dz-card" href="/达波四法/">
    <span class="dz-card-tib">དྭགས་པོའི་ཆོས་བཞི་སྐོར</span>
    <span class="dz-card-zh">达波四法</span>
  </a>
  <a class="dz-card" href="/大手印法/">
    <span class="dz-card-tib">ངེས་དོན་ཕྱག་རྒྱ་ཆེན་པོའི་སྐོར</span>
    <span class="dz-card-zh">大手印法</span>
  </a>
  <a class="dz-card" href="/不共引导/">
    <span class="dz-card-tib">ཐུན་མོང་མ་ཡིན་པ་ཁྲིད་ཀྱི་སྐོར</span>
    <span class="dz-card-zh">不共引导</span>
  </a>
  <a class="dz-card" href="/中阴教法/">
    <span class="dz-card-tib">བར་དོ་དང་འཕོ་བའི་སྐོར</span>
    <span class="dz-card-zh">中阴教法</span>
  </a>
  <a class="dz-card" href="/修法仪轨/">
    <span class="dz-card-tib">སྒྲུབ་ཐབས་དང་ཆོ་གའི་སྐོར</span>
    <span class="dz-card-zh">修法仪轨</span>
  </a>
  <a class="dz-card" href="/祈祷发愿/">
    <span class="dz-card-tib">གསོལ་འདེབས་སྨོན་ལམ་སྐོར</span>
    <span class="dz-card-zh">祈祷发愿</span>
  </a>
  <a class="dz-card" href="/其他资料/">
    <span class="dz-card-tib">གཞན་དག་རྒྱུན་ཤེས་ཀྱི་སྐོར</span>
    <span class="dz-card-zh">其他资料</span>
  </a>

</div>

<style>
@import url('https://fonts.googleapis.com/css2?family=Noto+Serif+Tibetan:wght@400;500&display=swap');

.dz-home {
  max-width: 760px;
  margin: 0 auto;
  padding: 40px 20px 64px;
}
.dz-emblem {
  display: block;
  width: 72px;
  height: auto;
  margin: -18px auto 26px;
}
.dz-zang {
  text-align: center;
  font-family: 'Noto Serif Tibetan', 'Microsoft Himalaya', 'Kailasa', 'Jomolhari', serif;
  font-size: 16px;
  line-height: 1.45;
  color: var(--vp-c-text-1);
  margin-bottom: 2px;
  white-space: nowrap;
}
.dz-title {
  text-align: center;
  font-size: 32px;
  font-weight: 700;
  line-height: 1.2;
  margin: 0 0 40px;
  border: 0;
  letter-spacing: 3px;
}
.dz-card {
  display: block;
  padding: 20px 24px;
  margin: 14px 0;
  text-align: center;
  font-size: 19px;
  font-weight: 600;
  color: var(--vp-c-text-1) !important;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  text-decoration: none !important;
  transition: transform .15s ease, box-shadow .2s ease, border-color .2s ease;
}
.dz-card:hover {
  border-color: #b06a43;
  color: #b06a43 !important;
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, .08);
}
.dz-card-tib {
  display: block;
  font-family: 'Noto Serif Tibetan', 'Microsoft Himalaya', 'Kailasa', 'Jomolhari', serif;
  font-size: 13px;
  font-weight: 400;
  color: var(--vp-c-text-2);
  line-height: 1.4;
  margin-bottom: 4px;
}
.dz-card-zh {
  display: block;
  font-size: 19px;
  font-weight: 600;
}
.dz-footer {
  margin-top: 56px;
  text-align: center;
}
.dz-copyicon {
  height: 44px;
  width: auto;
  max-width: 80%;
  display: inline-block;
  margin-bottom: 8px;
  opacity: .9;
}
.dz-copyright {
  font-size: 13px;
  color: var(--vp-c-text-3);
  letter-spacing: 1px;
}
@media (max-width: 640px) {
  .dz-home { padding: 28px 16px 48px; }
  .dz-zang { font-size: 13px; }
  .dz-title { font-size: 26px; margin-bottom: 32px; }
  .dz-emblem { width: 64px; margin: -14px auto 22px; }
  .dz-card { font-size: 17px; padding: 16px 18px; border-radius: 14px; }
  .dz-card-tib { font-size: 12px; }
  .dz-card-zh { font-size: 17px; }
}
</style>
