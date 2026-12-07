/* ============================================================
   ECHOZONE — app.js
   全局：导航、主题、揭示动画、Toast、品牌线迹注入
   ============================================================ */
(function (global) {
  'use strict';

  var doc = document;

  /* ----------------------------------------------------------
     THE THREAD — 品牌线迹（标志性符号）
     一条延伸、分叉、交汇、回到原点的线
     ---------------------------------------------------------- */
  var THREAD_PATHS = [
    // 主线：从左下起，向右延伸，在中间下沉，最终回到起点附近
    'M4 52 C 26 52, 30 22, 52 22 S 78 44, 96 44',
    // 分叉一：向上
    'M52 22 C 62 22, 66 8, 82 8',
    // 分叉二：向下
    'M52 22 C 56 34, 62 40, 74 44',
    // 回归：绕回原点
    'M96 44 C 96 62, 70 66, 48 62 C 26 58, 6 60, 4 52'
  ];

  function threadSVG(opts) {
    opts = opts || {};
    var w = opts.width || 100;
    var h = opts.height || 66;
    var cls = opts.className || '';
    var paths = THREAD_PATHS.map(function (d, i) {
      return '<path d="' + d + '" ' + (opts.grow ? 'style="--len:220"' : '') + '/>';
    }).join('');
    return '<svg class="thread-mark ' + cls + '" viewBox="0 0 100 ' + h +
      '" width="' + w + '" height="' + h + '" aria-hidden="true" focusable="false">' +
      paths + '</svg>';
  }

  function mountBrandMarks() {
    doc.querySelectorAll('[data-thread]').forEach(function (el) {
      var grow = el.hasAttribute('data-thread-grow');
      el.innerHTML = threadSVG({
 className: grow ? 'thread--grow' : '',
 width: el.dataset.w || 100,
        height: el.dataset.h || 66,
        grow: grow
      });
      if (grow) observe(el);
    });
  }

  /* ----------------------------------------------------------
     Reveal observer
     ---------------------------------------------------------- */
  var io = null;
  function observe(el) {
    if (typeof global.IntersectionObserver !== 'function') {
      el.classList.add('is-in');
      return;
    }
    if (!io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
     en.target.classList.add('is-in');
     io.unobserve(en.target);
          }
        });
      }, { rootMargin: '0px 0px -12% 0px', threshold: 0.06 });
    }
    io.observe(el);
  }

  function initReveals() {
    doc.querySelectorAll('[data-reveal]').forEach(function (el) {
      var d = el.getAttribute('data-reveal');
      if (d && d !== '') el.style.transitionDelay = d + 'ms';
      observe(el);
    });
  }

  /* ----------------------------------------------------------
     Theme
     ---------------------------------------------------------- */
  function applyTheme(pref) {
    var root = doc.documentElement;
    var dark = false;
    if (pref === 'dark') dark = true;
    else if (pref === 'light') dark = false;
    else dark = global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches;
    // 沉浸空间永远深色，不跟随主题
    if (doc.body.dataset.space === 'reflection') dark = true;
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    return dark;
  }

  function initTheme() {
    var s = global.EZStore ? global.EZStore.get() : { theme: 'auto' };
    applyTheme(s.theme);
    if (global.matchMedia) {
      global.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
        var cur = global.EZStore ? global.EZStore.get().theme : 'auto';
        if (cur === 'auto') applyTheme('auto');
      });
    }
  }

  /* ----------------------------------------------------------
     Nav
     ---------------------------------------------------------- */
  function initNav() {
    var toggle = doc.querySelector('[data-nav-toggle]');
    var links = doc.querySelector('[data-nav-links]');
    if (toggle && links) {
      toggle.addEventListener('click', function () {
        var open = links.dataset.open === 'true';
        links.dataset.open = String(!open);
 toggle.setAttribute('aria-expanded', String(!open));
      });
      links.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
   links.dataset.open = 'false';
   toggle.setAttribute('aria-expanded', 'false');
 });
      });
      doc.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && links.dataset.open === 'true') {
   links.dataset.open = 'false';
   toggle.setAttribute('aria-expanded', 'false');
   toggle.focus();
 }
      });
    }
  }

  /* ----------------------------------------------------------
     Toast
     ---------------------------------------------------------- */
  var toast = global.EZUI.toast;
  var announce = global.EZUI.announce;

  /* ----------------------------------------------------------
     Utility
     ---------------------------------------------------------- */
  function el(tag, cls, html) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtDate(iso, withTime) {
    var d = new Date(iso);
    if (isNaN(d)) return '—';
    var p = function (n) { return String(n).padStart(2, '0'); };
    var base = d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate());
    return withTime ? base + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) : base;
  }

  function relTime(iso) {
    var d = new Date(iso).getTime();
    var diff = Date.now() - d;
    var day = 86400000;
    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return Math.floor(diff / 60000) + ' 分钟前';
    if (diff < day) return Math.floor(diff / 3600000) + ' 小时前';
    if (diff < day * 30) return Math.floor(diff / day) + ' 天前';
    return fmtDate(iso);
  }

  /* Page-scoped motion control. No storage, data operations or input locks. */
  var motion = (function () {
    var media = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    var mode = 'running', suspended = false, held = new Set(), controls = null;
    var selector = '.thread--grow,.reveal__panel,.rv-word,.rv-view,.echo__node,.echo__link,.tr-map,.jn-fold,.jr-fold,.quiet,[data-reveal],.lp-sheet,[data-lp-thread]';
    function reduced() { return mode === 'skipped' || media.matches || !global.Element || !global.Element.prototype.animate; }
    function status() { return { mode: mode, reduced: reduced(), paused: mode === 'paused', hidden: !!doc.hidden || suspended }; }
    function animations() {
      if (!doc.getAnimations) return [];
      return doc.getAnimations().filter(function (a) {
        var target = a.effect && a.effect.target;
        return target && target.closest && target.closest(selector);
      });
    }
    function settle(a) {
      try { var timing = a.effect.getComputedTiming(); if (Number.isFinite(timing.endTime)) a.finish(); else a.cancel(); }
      catch (e) { a.cancel(); }
    }
    function sync() {
      var state = status(), stop = state.paused || state.hidden;
      var current = animations();
      if (state.reduced) { current.forEach(settle); held.clear(); }
      else if (stop) {
        current.forEach(function (a) { if (a.playState === 'running' || a.pending) { held.add(a); a.pause(); } });
      } else {
        held.forEach(function (a) {
          var target = a.effect && a.effect.target;
          if (!target || !target.isConnected) { held.delete(a); return; }
          if (target.closest('.reveal.is-paused')) return;
          if (a.playState === 'paused') a.play();
          held.delete(a);
        });
      }
      var root = doc.documentElement;
      root.dataset.motion = state.reduced ? 'reduced' : mode;
      root.toggleAttribute('data-motion-hidden', state.hidden);
      if (state.reduced) doc.querySelectorAll('[data-reveal]').forEach(function (el) { el.classList.add('is-in'); });
      if (controls) {
        var pause = controls.querySelector('[data-motion-pause]');
        pause.setAttribute('aria-pressed', String(state.paused));
        pause.textContent = state.paused ? '继续动效' : '暂停动效';
        pause.disabled = state.reduced;
        controls.querySelector('[data-motion-skip]').disabled = state.reduced;
        controls.querySelector('[data-motion-status]').textContent = mode === 'skipped' ? '已跳过本页动效' : (state.reduced ? '已减少动态效果' : (state.paused ? '本页动效已暂停，输入和保存仍可用' : '本页动效开启；Escape 跳过'));
      }
      doc.dispatchEvent(new CustomEvent('ez:motionchange', { detail: state }));
      return state;
    }
    function pause() { if (!reduced()) mode = 'paused'; return sync(); }
    function resume() { if (mode === 'paused') mode = 'running'; return sync(); }
    function skip() { mode = 'skipped'; var state = sync(); announce('已跳过本页动效，内容和操作保持可用'); return state; }
    function mount() {
      if (doc.querySelector('[data-motion-controls]')) return;
      controls = doc.createElement('div');
      controls.className = 'motion-controls shell';
      controls.setAttribute('data-motion-controls', '');
      controls.setAttribute('role', 'group');
      controls.setAttribute('aria-label', '页面动效控制');
      controls.innerHTML = '<p class="caption" data-motion-status role="status" aria-live="polite"></p><div class="motion-controls__actions"><button type="button" class="btn btn--sm" data-motion-pause aria-pressed="false">暂停动效</button><button type="button" class="btn btn--sm" data-motion-skip>跳过动效</button></div>';
      var footer = doc.querySelector('[data-footer]');
      if (footer) footer.before(controls); else doc.body.appendChild(controls);
      controls.querySelector('[data-motion-pause]').addEventListener('click', function () { if (mode === 'paused') resume(); else pause(); });
      controls.querySelector('[data-motion-skip]').addEventListener('click', skip);
      sync();
    }
    doc.addEventListener('visibilitychange', sync);
    global.addEventListener('pagehide', function () { suspended = true; sync(); });
    global.addEventListener('pageshow', function () { suspended = false; sync(); });
    doc.addEventListener('keydown', function (event) { if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) skip(); });
    if (media.addEventListener) media.addEventListener('change', sync);
    else if (media.addListener) media.addListener(sync);
    sync();
    global.setTimeout(mount, 0);
    return { pause: pause, resume: resume, skip: skip, refresh: sync, status: status, isReduced: reduced };
  })();

  function prefersReduced() { return motion.isReduced(); }

  function param(k, def) {
    var u = new URLSearchParams(location.search);
    return u.get(k) || def;
  }

  /* ----------------------------------------------------------
     Boot
     ---------------------------------------------------------- */
  function boot() {
    mountBrandMarks();
    initReveals();
    initTheme();
    initNav();
    doc.documentElement.classList.add('is-ready');
  }

  global.EZ = {
    threadSVG: threadSVG,
    observe: observe,
    reveal: initReveals,
    toast: toast,
    announce: announce,
    el: el,
    esc: esc,
    fmtDate: fmtDate,
    relTime: relTime,
    prefersReduced: prefersReduced,
    param: param,
    applyTheme: applyTheme,
    motion: motion
  };

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
