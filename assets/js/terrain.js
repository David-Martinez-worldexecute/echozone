/* ============================================================
   ECHOZONE — terrain.js
   COGNITIVE TERRAIN / 认知地形
   ------------------------------------------------------------
   数据只来自用户授权的记录。
   没有真实记录时，展示明确标记的演示样例，绝不虚构成真实数据。
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };

  /* 六块地形：任务书指定的六个主题 */
  var REGIONS = [
    { id: 'self',   n: '01', cn: '自我评价', keys: ['我不行', '搞砸', '应该', '判断'] },
    { id: 'rel',    n: '02', cn: '人际关系', keys: ['等', '她', '联系', '朋友'] },
    { id: 'grow',   n: '03', cn: '学习成长', keys: ['努力', '汇报', '准备'] },
    { id: 'future', n: '04', cn: '未来选择', keys: ['offer', '选择', '过去', '想去'] },
    { id: 'alone',  n: '05', cn: '孤独与归属', keys: ['没和任何人', '解释', '独处', '孤独'] },
    { id: 'free',   n: '06', cn: '自由与责任', keys: ['应该', '必须', '没关系', '意义'] }
  ];

  /* 地形几何：确定性布局，像一张等高线地图 */
  var GEO = {
    self:   { cx: 0.26, cy: 0.30, rx: 0.19, ry: 0.17 },
    rel:    { cx: 0.64, cy: 0.24, rx: 0.17, ry: 0.15 },
    grow:   { cx: 0.46, cy: 0.52, rx: 0.16, ry: 0.14 },
    future: { cx: 0.78, cy: 0.56, rx: 0.16, ry: 0.15 },
    alone:  { cx: 0.22, cy: 0.70, rx: 0.17, ry: 0.15 },
    free:   { cx: 0.56, cy: 0.80, rx: 0.15, ry: 0.13 }
  };

  var selected = null;
  var axis = 'theme';
  var isDemo = false;
  var data = {};   // regionId -> { facts:[], confirms:[], guesses:[] }

  /* ---------- 汇集数据 ---------- */
  function collect() {
    var s = EZStore.get();
    data = {};
    REGIONS.forEach(function (r) { data[r.id] = { facts: [], confirms: [], guesses: [] }; });

    var authorized = s.consent.persist && s.consent.terrain;
    var entries = authorized ? s.entries : [];
    isDemo = entries.length === 0;

    if (isDemo) {
      // 演示样例：由语料库生成，明确标为演示
      EZCorpus.all.forEach(function (c) {
        var r = regionFor(c.sample + ' ' + c.label);
        c.facts.forEach(function (f) { data[r].facts.push({ t: f, src: c.sample, demo: true }); });
        c.hypotheses.forEach(function (h) {
          data[r].guesses.push({ t: h.t, src: c.sample, demo: true });
        });
      });
      return { authorized: authorized, count: 0 };
    }

    entries.forEach(function (e) {
      var r = regionFor(e.text);
      (e.facts || []).forEach(function (f) { data[r].facts.push({ t: f, src: e.text }); });
      (e.hypotheses || []).forEach(function (h, i) {
        var v = (e.verdicts || {})[i];
        var ed = (e.edits || {})[i];
        if (v === 'agree' || v === 'part') {
          data[r].confirms.push({ t: h.t, src: e.text, v: v });
        } else if (v === 'edit' && ed) {
          data[r].confirms.push({ t: ed, src: e.text, v: 'edit' });
        } else if (v !== 'no') {
          data[r].guesses.push({ t: h.t, src: e.text });
        }
      });
    });
    return { authorized: authorized, count: entries.length };
  }

  function regionFor(text) {
    var best = REGIONS[0].id, score = -1;
    REGIONS.forEach(function (r) {
      var sc = 0;
      r.keys.forEach(function (k) { if (text.indexOf(k) > -1) sc += k.length; });
      if (sc > score) { score = sc; best = r.id; }
    });
    return best;
  }

  /* ---------- 来源状态条 ---------- */
  function paintSource(meta) {
    var el = $('[data-tr-source]');
    var s = EZStore.get();
    if (!s.consent.persist) {
      el.innerHTML = '<span class="tag tag--demo">演示样例</span>' +
        '<span>长期保存未授权，所以这里<strong>没有你的任何数据</strong>。' +
        '下面的地形由示例语料生成，仅用于说明结构。</span>' +
        '<a class="tlink" href="settings.html" style="margin-left:auto">去设置授权 →</a>';
    } else if (!s.consent.terrain) {
      el.innerHTML = '<span class="tag tag--demo">演示样例</span>' +
        '<span>你已开启长期保存，但<strong>未授权汇集成地形</strong>。' +
        '需要单独授权后，你确认过的内容才会出现在这里。</span>' +
        '<a class="tlink" href="settings.html" style="margin-left:auto">去授权 →</a>';
    } else if (meta.count === 0) {
      el.innerHTML = '<span class="tag tag--demo">演示样例</span>' +
        '<span>已授权，但<strong>还没有记录</strong>。下面是示例结构，' +
        '等你留下内容后会被真实数据替换。</span>' +
        '<a class="tlink" href="listen.html" style="margin-left:auto">去表达 →</a>';
    } else {
      el.innerHTML = '<span class="tag tag--confirm">你的数据</span>' +
        '<span>来自 <strong>' + meta.count + '</strong> 条你授权的记录。' +
        'AI 推测以虚线标出，不计入已确认内容。</span>';
    }
  }

  /* ---------- 画地形 ---------- */
  function draw() {
    var map = $('[data-tr-map]');
    var svg = $('[data-tr-svg]');
    var w = map.clientWidth, h = map.clientHeight;
    if (w < 40) return;
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);

    var html = '';

    // 背景等高线：横向起伏，像地图底图
    for (var i = 1; i <= 7; i++) {
      var y = (h / 8) * i;
      html += '<path class="tr-contour tr-contour--in" d="M0 ' + y +
        ' C ' + (w * 0.25) + ' ' + (y - 16) + ', ' + (w * 0.55) + ' ' + (y + 18) + ', ' + w + ' ' + (y - 8) + '"/>';
    }

    REGIONS.forEach(function (r) {
      var g = GEO[r.id];
      var cx = g.cx * w, cy = g.cy * h, rx = g.rx * w, ry = g.ry * h;
      var d = data[r.id];
      var all = [].concat(
        d.facts.map(function (x) { return { k: 'fact', x: x }; }),
        d.confirms.map(function (x) { return { k: 'confirm', x: x }; }),
        d.guesses.map(function (x) { return { k: 'guess', x: x }; })
      );

      html += '<g class="tr-region' + (selected === r.id ? ' is-sel' : '') + '" ' +
        'data-r="' + r.id + '" tabindex="0" role="button" ' +
        'aria-label="' + r.cn + '，共 ' + all.length + ' 个节点">';

      // 三层等高线表达「密度 = 内容多少」
      var layers = Math.min(3, Math.max(1, Math.ceil(all.length / 3)));
      for (var L = layers; L >= 1; L--) {
        var f = 0.55 + L * 0.15;
        html += '<ellipse class="tr-contour" cx="' + cx + '" cy="' + cy +
          '" rx="' + (rx * f).toFixed(1) + '" ry="' + (ry * f).toFixed(1) + '"/>';
      }
      html += '<ellipse class="tr-region__fill" cx="' + cx + '" cy="' + cy +
        '" rx="' + rx.toFixed(1) + '" ry="' + ry.toFixed(1) + '"/>';

      // 节点：围绕中心确定性分布
      all.slice(0, 9).forEach(function (item, k) {
        var ang = (Math.PI * 2 / Math.max(all.length, 6)) * k - Math.PI / 2;
        var nx = cx + Math.cos(ang) * rx * 0.52;
        var ny = cy + Math.sin(ang) * ry * 0.52;
        html += '<circle class="tr-node tr-node--' + item.k + '" cx="' + nx.toFixed(1) +
          '" cy="' + ny.toFixed(1) + '" r="' + (item.k === 'guess' ? 4 : 3.2) + '"/>';
      });

      html += '<text class="tr-region__n" x="' + cx + '" y="' + (cy - ry - 16) + '" text-anchor="middle">' +
        r.n + '</text>';
      html += '<text class="tr-region__label" x="' + cx + '" y="' + (cy - ry - 2) + '" text-anchor="middle">' +
        r.cn + '</text>';
      html += '</g>';
    });

    svg.innerHTML = html;

    // ---- TerrainMotion ----
    // 为每条等高线计算真实路径长度，作为描出动画的起点。
    // 用 getTotalLength() 而非估算值，保证不同尺寸下动画都从「未画」开始。
    if (!EZ.prefersReduced()) {
      svg.querySelectorAll('.tr-contour').forEach(function (c, i) {
        var len = 0;
        try { len = c.getTotalLength(); } catch (e) { len = 0; }
        if (len > 0) {
          c.style.setProperty('--contour-len', len.toFixed(0));
          c.style.setProperty('--contour-d', (i * 60) + 'ms');
        }
      });
      // 节点延迟：等高线画完（约 1400ms）后浮现
      svg.querySelectorAll('.tr-node').forEach(function (n, i) {
        n.style.setProperty('--node-d', (640 + i * 40) + 'ms');
      });
      armTerrainDraw(map);
    }

    svg.querySelectorAll('.tr-region').forEach(function (g) {
      var pick = function () { select(g.dataset.r); };
      g.addEventListener('click', pick);
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); }
      });
    });

    // 图例
    if (!map.querySelector('.tr-legend')) {
      var lg = document.createElement('div');
      lg.className = 'tr-legend';
      lg.innerHTML =
        '<span><i data-k="fact"></i>事实</span>' +
        '<span><i data-k="confirm"></i>你已确认</span>' +
        '<span><i data-k="guess"></i>AI 推测</span>';
      map.appendChild(lg);
    }
  }


  /* TerrainMotion 触发：地图首次进入视口时才播放，且只播一次。
     避免在用户还没滚动到时就空放动画，也避免 resize 重绘时重复播放。 */
  var terrainDrawn = false;
  function armTerrainDraw(map) {
    if (terrainDrawn) { map.classList.add('is-drawn'); return; }
    if (!('IntersectionObserver' in window)) {
      map.classList.add('is-drawn'); terrainDrawn = true; return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        map.classList.add('is-drawn');
        terrainDrawn = true;
        io.disconnect();
      });
    }, { threshold: 0.15 });
    io.observe(map);
  }

  /* ---------- 侧栏 ---------- */
  function select(id) {
    selected = id;
    draw();
    paintSide();
    var r = REGIONS.find(function (x) { return x.id === id; });
    if (r) EZ.announce('已选择地形：' + r.cn);
  }

  function paintSide() {
    var side = $('[data-tr-side]');
    if (!selected) {
      side.innerHTML = '<p class="index">NO REGION SELECTED</p>' +
        '<p class="tr-side__sum" style="margin-top:14px">' +
        '点击地图上任意一块地形，看它由哪些内容构成。' +
        '等高线越密，说明这个主题你留下的内容越多。</p>' +
        '<p class="tr-empty">虚线节点是 AI 的推测。它们不构成关于你的结论，' +
        '只有你确认过的内容才会变成实心节点。</p>';
      return;
    }
    var r = REGIONS.find(function (x) { return x.id === selected; });
    var d = data[selected];
    var total = d.facts.length + d.confirms.length + d.guesses.length;

    side.innerHTML =
      '<p class="index">' + r.n + ' / ' + r.cn.toUpperCase() + '</p>' +
      '<h2 class="tr-side__t">' + r.cn + '</h2>' +
      '<p class="tr-side__sum">共 ' + total + ' 个节点' +
        (isDemo ? ' · <span class="tag tag--demo">演示</span>' : '') + '</p>' +

      group('事实', 'fact', d.facts, '这个主题下还没有事实性陈述。') +
      group('你已确认', 'confirm', d.confirms, '你还没有在这个主题下确认过任何理解。') +
      group('AI 推测（待确认）', 'guess', d.guesses, '没有待确认的推测。');
  }

  function group(title, tag, items, empty) {
    return '<div class="tr-group">' +
      '<div class="tr-group__h"><span class="tag tag--' + tag + '">' + title + '</span>' +
      '<span class="index">' + items.length + '</span></div>' +
      (items.length
        ? '<ul class="tr-items">' + items.slice(0, 6).map(function (i) {
            return '<li>' + EZ.esc(i.t) + '</li>';
          }).join('') + '</ul>'
        : '<p class="tr-empty">' + empty + '</p>') +
      '</div>';
  }

  /* ---------- 维度视图 ---------- */
  function paintAxis() {
    var host = $('[data-tr-axis-view]');
    if (axis === 'theme') {
      host.innerHTML = '<div class="tr-bars">' + REGIONS.map(function (r) {
        var d = data[r.id];
        var t = d.facts.length + d.confirms.length + d.guesses.length;
        var max = Math.max.apply(null, REGIONS.map(function (x) {
          var y = data[x.id]; return y.facts.length + y.confirms.length + y.guesses.length;
        })) || 1;
        return bar(r.cn, d, t, max);
      }).join('') + '</div>';
    } else if (axis === 'trust') {
      var tot = { facts: 0, confirms: 0, guesses: 0 };
      REGIONS.forEach(function (r) {
        tot.facts += data[r.id].facts.length;
        tot.confirms += data[r.id].confirms.length;
        tot.guesses += data[r.id].guesses.length;
      });
      var all = tot.facts + tot.confirms + tot.guesses || 1;
      host.innerHTML = '<div class="tr-bars">' +
        [['事实（可核对）', tot.facts, 'fact'],
         ['你确认的理解', tot.confirms, 'confirm'],
         ['AI 推测（待确认）', tot.guesses, 'guess']].map(function (x) {
          return '<div class="tr-bar"><span class="tr-bar__k">' + x[0] + '</span>' +
            '<span class="tr-bar__track"><span class="tr-bar__seg tr-bar__seg--' + x[2] +
            '" style="width:' + (x[1] / all * 100).toFixed(1) + '%"></span></span>' +
            '<span class="tr-bar__v">' + x[1] + '</span></div>';
        }).join('') + '</div>' +
        '<p class="caption" style="margin-top:16px;max-width:46em">' +
        '健康的比例是：事实与你确认的内容占多数，AI 推测只是少量待处理项。' +
        '如果虚线部分长期偏多，说明 AI 说了很多你没点头的话——那些都不算。</p>';
    } else {
      var s = EZStore.get();
      if (!s.entries.length) {
        host.innerHTML = '<p class="tr-empty" style="margin-top:18px">' +
          '还没有真实记录，无法按时间排列。时间维度只使用你自己的记录，不使用演示样例。</p>';
        return;
      }
      host.innerHTML = '<div class="tr-bars">' + s.entries.slice(0, 12).map(function (e) {
        var nv = Object.keys(e.verdicts || {}).length;
        return '<div class="tr-bar"><span class="tr-bar__k mono" style="font-size:0.75rem">' +
          EZ.fmtDate(e.at) + '</span>' +
          '<span class="tr-bar__k" style="color:var(--fg-muted)">「' +
          EZ.esc(e.text.length > 26 ? e.text.slice(0, 26) + '…' : e.text) + '」</span>' +
          '<span class="tr-bar__v">' + nv + ' 校准</span></div>';
      }).join('') + '</div>';
    }
  }

  function bar(k, d, total, max) {
    var pct = function (n) { return (n / max * 100).toFixed(1) + '%'; };
    return '<div class="tr-bar"><span class="tr-bar__k">' + k + '</span>' +
      '<span class="tr-bar__track">' +
        '<span class="tr-bar__seg tr-bar__seg--fact" style="width:' + pct(d.facts.length) + '"></span>' +
        '<span class="tr-bar__seg tr-bar__seg--confirm" style="width:' + pct(d.confirms.length) + '"></span>' +
        '<span class="tr-bar__seg tr-bar__seg--guess" style="width:' + pct(d.guesses.length) + '"></span>' +
      '</span>' +
      '<span class="tr-bar__v">' + total + '</span></div>';
  }

  document.querySelectorAll('[data-axis]').forEach(function (b) {
    b.addEventListener('click', function () {
      axis = b.dataset.axis;
      document.querySelectorAll('[data-axis]').forEach(function (x) {
        x.setAttribute('aria-pressed', String(x === b));
      });
      paintAxis();
    });
  });

  /* ---------- 启动 ---------- */
  function boot() {
    var meta = collect();
    paintSource(meta);
    draw();
    paintSide();
    paintAxis();
  }

  window.addEventListener('resize', function () {
    clearTimeout(window._trT);
    window._trT = setTimeout(draw, 160);
  });

  boot();
})();
