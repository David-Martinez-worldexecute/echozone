/* ============================================================
   ECHOZONE — nav.js
   统一导航 / 页脚渲染（保证 8 个一级空间在所有页面一致）
   ============================================================ */
(function (global) {
  'use strict';

  var SPACES = [
    { n: '01', id: 'home',     cn: '首页',     en: 'HOME',       href: 'index.html' },
    { n: '02', id: 'listen',   cn: '倾听',     en: 'LISTEN',     href: 'listen.html' },
    { n: '03', id: 'reflection', cn: '自我镜像', en: 'REFLECTION', href: 'reflection.html' },
    { n: '04', id: 'explore',  cn: '自我探索', en: 'EXPLORE',    href: 'explore.html' },
    { n: '05', id: 'journal',  cn: '我的长卷', en: 'JOURNAL',    href: 'journal.html' },
    { n: '06', id: 'discover', cn: '思想空间', en: 'DISCOVER',   href: 'discover.html' },
    { n: '07', id: 'lab',      cn: '实验室',   en: 'LAB', href: 'lab.html' },
    { n: '08', id: 'settings', cn: '设置',     en: 'SETTINGS',   href: 'settings.html' }
  ];

  function render() {
    var host = document.querySelector('[data-nav]');
    if (!host) return;
    var current = host.getAttribute('data-nav') || '';
    var esc = global.EZ ? global.EZ.esc : function (s) { return s; };

    var links = SPACES.map(function (s) {
      return '<a class="nav__link" href="' + s.href + '"' +
 (s.id === current ? ' aria-current="page"' : '') + '>' +
        '<span class="num">' + s.n + '</span>' + esc(s.cn) + '</a>';
    }).join('');

    host.innerHTML =
      '<div class="nav__inner">' +
        '<a class="brand" href="index.html" aria-label="ECHOZONE 此间 首页">' +
          '<span class="brand__mark" data-thread data-w="22" data-h="15"></span>' +
          '<span class="brand__name">ECHOZONE</span>' +
   '<span class="brand__sub hide-sm">此间</span>' +
        '</a>' +
 '<nav class="nav__links" data-nav-links aria-label="产品空间导航">' + links +
   '<a class="nav__link nav__link--aside" href="landing.html">品牌</a>' +
        '</nav>' +
        '<div class="nav__actions">' +
          '<a class="btn btn--sm" href="jury.html">评审演示</a>' +
          '<button class="nav__toggle" data-nav-toggle aria-expanded="false" aria-label="展开导航">' +
     '<svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true">' +
       '<path d="M0 1h18M0 6h18M0 11h18" stroke="currentColor" stroke-width="1.2" fill="none"/>' +
     '</svg>' +
          '</button>' +
 '</div>' +
      '</div>';
  }

  function footer() {
    var host = document.querySelector('[data-footer]');
    if (!host) return;
    host.innerHTML =
      '<div class="shell">' +
 '<div class="thread-band" aria-hidden="true">' +
   '<svg viewBox="0 0 1200 44" preserveAspectRatio="none" width="100%" height="44">' +
     '<path d="M0 32 C 180 32, 220 10, 400 10 S 620 34, 800 34 S 1020 12, 1200 12"/>' +
     '<path d="M400 10 C 480 10, 500 2, 560 2"/>' +
     '<path d="M800 34 C 860 34, 880 42, 940 42"/>' +
   '</svg>' +
        '</div>' +
        '<div class="grid" style="padding-block:40px 28px">' +
          '<div class="c-5 md-12">' +
            '<p class="serif" style="font-size:1.35rem;line-height:1.5;margin:0 0 14px">在答案出现之前，<br>先重新听见自己。</p>' +
     '<p class="index">ECHOZONE — A SPACE TO UNDERSTAND YOURSELF</p>' +
          '</div>' +
          '<div class="c-3 start-7 md-12">' +
     '<p class="index" style="margin-bottom:14px">PRODUCT</p>' +
     '<div class="stack" style="--s-4:9px">' +
       SPACES.slice(0, 4).map(function (s) {
         return '<a class="caption" style="display:block" href="' + s.href + '">' + s.cn + ' / ' + s.en + '</a>';
       }).join('') +
     '</div>' +
          '</div>' +
          '<div class="c-3 md-12">' +
            '<p class="index" style="margin-bottom:14px">MORE</p>' +
     '<div class="stack" style="--s-4:9px">' +
       '<a class="caption" style="display:block" href="landing.html">品牌故事 / BRAND</a>' +
       '<a class="caption" style="display:block" href="lab.html">此间实验室 / LAB</a>' +
       '<a class="caption" style="display:block" href="jury.html">评审演示 / JURY</a>' +
'<a class="caption" style="display:block" href="settings.html">隐私与数据 / PRIVACY</a>' +
     '</div>' +
   '</div>' +
 '</div>' +
        '<hr class="rule">' +
        '<div class="row row--between" style="padding-block:18px 34px">' +
   '<p class="index" style="margin:0">© 2026 ECHOZONE 此间</p>' +
   '<p class="caption" style="margin:0;max-width:46ch">此间不提供医疗或心理诊断，不能替代专业心理治疗与危机干预。</p>' +
        '</div>' +
      '</div>';
  }

  function boot() {
    render();
    footer();
    if (global.EZ) {
      // 重新挂载线迹与导航交互
      document.querySelectorAll('[data-thread]').forEach(function (el) {
 if (!el.firstChild) el.innerHTML = global.EZ.threadSVG({ width: el.dataset.w || 100, height: el.dataset.h || 66 });
      });
    }
    var toggle = document.querySelector('[data-nav-toggle]');
    var links = document.querySelector('[data-nav-links]');
    if (toggle && links) {
      toggle.addEventListener('click', function () {
 var open = links.dataset.open === 'true';
        links.dataset.open = String(!open);
        toggle.setAttribute('aria-expanded', String(!open));
      });
    }
  }

  global.EZNav = { spaces: SPACES, render: boot };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
