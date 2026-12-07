/* ============================================================
   ECHOZONE — settings.js
   授权开关 / 数据统计 / 导出 / 整份删除
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };

  function paint() {
    var s = EZStore.get();

    $$('[data-consent]').forEach(function (b) {
      var k = b.dataset.consent;
      b.setAttribute('aria-checked', String(!!s.consent[k]));
    });

    $('[data-stat-entries]').textContent = s.entries.length;
    $('[data-stat-cards]').textContent = s.cards.length;
    $('[data-stat-folds]').textContent = s.folds.length;

    var raw = '';
    try { raw = localStorage.getItem('echozone.v2') || ''; } catch (e) {}
    $('[data-stat-size]').textContent = raw ? (raw.length / 1024).toFixed(1) : '0';

    var st = $('[data-consent-state]');
    if (!s.consent.persist) {
      st.innerHTML = '长期保存<strong>未开启</strong>。你说的话只存在于当前标签页，' +
        '刷新或关闭后消失。此刻设备上没有保存任何内容。';
    } else {
      st.innerHTML = '长期保存<strong>已开启</strong>，数据存在这台设备的浏览器里' +
        '（约 ' + (raw.length / 1024).toFixed(1) + ' KB）。' +
        (s.consent.terrain ? '已确认的内容会参与认知地形汇集。' : '认知地形汇集未开启。');
    }

    $$('[data-theme-set]').forEach(function (b) {
      b.setAttribute('aria-checked', String(b.dataset.themeSet === s.theme));
    });
  }

  /* ---- 开关 ---- */
  $$('[data-consent]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-disabled') === 'true') {
        EZ.toast('这项功能还没有开放。');
        return;
      }
      var k = b.dataset.consent;
      var now = b.getAttribute('aria-checked') === 'true';
      var s = EZStore.get();

      // 关闭长期保存 = 删除数据，需要确认
      if (k === 'persist' && now) {
        var n = s.entries.length + s.cards.length + s.folds.length;
        if (n > 0 && !confirm('关闭长期保存会立即删除设备上已有的 ' + n + ' 条内容，且无法恢复。确定关闭吗？')) {
          return;
        }
      }
      // 认知地形依赖长期保存
      if (k === 'terrain' && !now && !s.consent.persist) {
        EZ.toast('需要先开启「长期保存」。');
        return;
      }

      var patch = {};
      patch[k] = !now;
      EZStore.setConsent(patch);
      paint();
      EZ.toast(!now ? '已开启。' : '已关闭，相关数据已删除。');
      EZ.announce(!now ? '已开启' : '已关闭');
    });
  });

  /* ---- 主题 ---- */
  $$('[data-theme-set]').forEach(function (b) {
    b.addEventListener('click', function () {
      EZStore.setPref('theme', b.dataset.themeSet);
      EZ.applyTheme(b.dataset.themeSet);
      paint();
    });
  });

  /* ---- 导出 ---- */
  $('[data-export]').addEventListener('click', function () {
    var s = EZStore.get();
    if (!s.entries.length && !s.cards.length) {
      EZ.toast('还没有任何记录可以导出。');
      return;
    }
    var blob = new Blob([EZStore.exportJSON()], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'echozone-export-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    EZ.toast('已导出。');
  });

  /* ---- 整份删除 ---- */
  $('[data-wipe]').addEventListener('click', function () {
    var s = EZStore.get();
    var n = s.entries.length + s.cards.length + s.folds.length;
    if (n === 0) {
      EZ.toast('设备上没有需要删除的内容。');
      return;
    }
    if (!confirm('将永久删除 ' + n + ' 条内容，并关闭长期保存。此操作无法撤销。确定继续吗？')) return;
    EZStore.wipe();
    paint();
    EZ.toast('已全部删除。');
    EZ.announce('所有记录已删除');
  });

  EZStore.subscribe(paint);
  paint();
})();
