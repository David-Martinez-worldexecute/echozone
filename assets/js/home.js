/* ============================================================
   ECHOZONE — home.js
   ============================================================ */
(function () {
  'use strict';

  var input = document.getElementById('hero-input');
  var beginBtn = document.querySelector('[data-begin]');
  var seedBtn = document.querySelector('[data-seed]');
  var seedsBox = document.querySelector('[data-seeds]');
  var preview = document.getElementById('reveal-preview');
  var root = document.querySelector('[data-reveal-root]');
  var titleEl = document.querySelector('[data-rv-title]');
  var descEl = document.querySelector('[data-rv-desc]');

  var reveal = null;

  /* ---------------- 主视觉：线迹场 ---------------- */
  function buildThreadField(host) {
    if (!host) return;
    // 主轨迹：从原点出发，多次分叉，最终回到原点
    var main =
      'M60 300 C 90 300, 96 216, 132 216 ' +
      'S 178 268, 214 268 S 268 170, 300 170 ' +
      'S 338 232, 368 210';
    var b1 = 'M132 216 C 152 216, 156 150, 186 150 S 226 176, 248 176';
    var b2 = 'M214 268 C 224 300, 240 322, 272 330';
    var b3 = 'M300 170 C 322 170, 330 118, 356 112';
    var back =
      'M368 210 C 380 262, 330 300, 268 306 ' +
      'C 200 312, 150 340, 104 336 C 60 332, 48 316, 60 300';

    // 每一处线端都收在节点上，与原点的处理方式一致——没有裸端
    var nodes = [
      { x: 132, y: 216, r: 5 },   // 第一处分叉
      { x: 214, y: 268, r: 5 },   // 第二处分叉
      { x: 300, y: 170, r: 5.5 }, // 第三处分叉
      { x: 368, y: 210, r: 4.5 }, // 主线折返点
      { x: 248, y: 176, r: 4 },   // 分叉一 端点
      { x: 272, y: 330, r: 4 },   // 分叉二 端点
      { x: 356, y: 112, r: 4 }    // 分叉三 端点
    ];

    // viewBox 收紧到实际内容边界 + 留白，避免端点被裁切与右上空洞
    var svg =
      '<svg viewBox="8 92 390 262" role="presentation">' +
      '<circle class="halo" cx="60" cy="300" r="26"/>' +
      '<circle class="halo" cx="60" cy="300" r="46" opacity="0.14"/>' +
      '<path d="' + main + '"/>' +
      '<path d="' + b1 + '" opacity="0.78"/>' +
      '<path d="' + b2 + '" opacity="0.78"/>' +
      '<path d="' + b3 + '" opacity="0.78"/>' +
      '<path d="' + back + '" opacity="0.86"/>' +
      nodes.map(function (n, i) {
 return '<circle class="node" cx="' + n.x + '" cy="' + n.y + '" r="' + n.r + '"/>';
      }).join('') +
      '<circle class="origin" cx="60" cy="300" r="4"/>' +
      '</svg>';

    host.innerHTML = svg;
    var paths = host.querySelectorAll('path');
    paths.forEach(function (p, i) {
      var len = p.getTotalLength ? p.getTotalLength() : 600;
      p.style.stroke = 'var(--mark)';
      p.style.fill = 'none';
      p.style.strokeWidth = i === 0 ? '2.6' : '1.8';
      p.style.strokeLinecap = 'round';
      p.style.strokeDasharray = len;
      p.style.strokeDashoffset = len;
      if (!EZ.prefersReduced()) {
        p.style.transition = 'stroke-dashoffset 1500ms cubic-bezier(0.16,1,0.3,1) ' + (i * 220) + 'ms';
        requestAnimationFrame(function () {
   setTimeout(function () { p.style.strokeDashoffset = 0; }, 60);
        });
      } else {
        p.style.strokeDashoffset = 0;
      }
    });
    // 节点延迟出现
    host.querySelectorAll('.node, .origin, .halo').forEach(function (c, i) {
      c.style.opacity = 0;
      if (!EZ.prefersReduced()) {
 c.style.transition = 'opacity 700ms ease ' + (900 + i * 140) + 'ms';
      }
      requestAnimationFrame(function () { c.style.opacity = ''; });
    });
  }

  /* ---------------- 快捷开头 ---------------- */
  var SEEDS = [
    { k: '工作', t: '我做出了一件还不错的事，但我不觉得那是我的。' },
    { k: '关系', t: '我在等一个人先开口，但我不确定自己是不是真的想她开口。' },
    { k: '自我', t: '我一直很努力，但我说不清是为了什么。' },
    { k: '选择', t: '所有人都说这个选择很好，我却一直在找一个不去的理由。' }
  ];

  function buildSeeds() {
    seedsBox.innerHTML = SEEDS.map(function (s, i) {
      return '<button class="seed" data-seed-i="' + i + '">' +
        '<span class="seed__k">' + s.k + '</span>' +
        '<span class="seed__t">' + s.t + '</span>' +
        '<span class="seed__go">用这句</span>' +
        '</button>';
    }).join('');
    seedsBox.querySelectorAll('.seed').forEach(function (b) {
      b.addEventListener('click', function () {
        input.value = SEEDS[+b.dataset.seedI].t;
        input.focus();
 autoGrow();
 EZ.announce('已填入开头，可以继续修改');
      });
    });
  }

  function autoGrow() {
    input.style.height = 'auto';
    input.style.height = Math.max(input.scrollHeight, 54) + 'px';
  }

  /* ---------------- 开始显影 ---------------- */
  function start(text) {
    var t = typeof text === 'string' ? text : ''; 
    if (!t.trim()) {
      input.focus();
      input.setAttribute('aria-invalid', 'true');
      EZ.toast('先写一句吧，哪怕只有几个字。');
      return;
    }
    input.removeAttribute('aria-invalid');

    preview.hidden = false;
    titleEl.textContent = '「' + (t.length > 22 ? t.slice(0, 22) + '…' : t) + '」';
    descEl.textContent = '本地自我整理：原话、候选理解和你的确认分别保留。';

    if (!reveal) {
      reveal = new EZReveal(root, {
        demo: true, space: 'home',
        onSave: function (data) {
   handleSave(data);
        }
      });
    }
    reveal.load(t);

    setTimeout(function () {
      preview.scrollIntoView({ behavior: EZ.prefersReduced() ? 'auto' : 'smooth', block: 'start' });
    }, 80);

    EZ.announce('显影开始');
  }

  function handleSave(data) {
    var result = EZUI.perform(root, function () { return EZReflectionService.save(data); });
    reveal.message(result.status === 'blocked' ? '长期保存未开启，本次内容仍在页面里。' : result.persisted ? '已保存到设备，可以到长卷查看。' : '设备保存失败，本次内容仍在页面中，可重试。');
  }

  /* ---------------- 绑定 ---------------- */
  if (beginBtn) beginBtn.addEventListener('click', function () { start(input.value); });

  if (input) {
    input.addEventListener('input', autoGrow);
    input.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        start(input.value);
      }
    });
  }

  if (seedBtn) {
    seedBtn.addEventListener('click', function () {
      var open = !seedsBox.hidden;
      seedsBox.hidden = open;
      seedBtn.textContent = open ? '给我一个开头' : '收起';
      seedBtn.setAttribute('aria-expanded', String(!open));
      if (!open) {
 var f = seedsBox.querySelector('.seed');
 if (f) f.focus();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {}, { once: true });

  buildThreadField(document.querySelector('[data-thread-field]'));
  buildSeeds();
})();
