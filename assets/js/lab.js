/* ============================================================
   ECHOZONE — lab.js
   六步流水线 + 交互演示台 + 五层可信度
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };

  var SAMPLE = '这次汇报我又搞砸了。其实没人说我什么，但我一走下台就知道，我不行。';

  var STEPS = [
    {
      id: 'extract', n: '01', cn: '原话提取',
      d: '保留原句，不做改写。',
      view: function (d) {
        return '<p class="lab-in">' + EZ.esc(SAMPLE) + '</p>' +
          '<div class="lab-out">' +
            '<div class="lab-cell"><span class="tag tag--quote">原话</span>' +
            '<p><strong>逐字保留</strong>，包括语气词、重复、没说完的句子。</p>' +
            '<p>系统可以在这里做任何事，唯独不能改这句话。</p></div>' +
            '<div class="lab-cell"><span class="tag tag--quote">为什么</span>' +
            '<p>一旦改写，后面的一切都建立在系统的版本上，而不是你的。</p>' +
            '<p>原话是所有回溯的终点——任何时候都能退回到它。</p></div>' +
          '</div>' +
          '<pre class="lab-code"><span class="c">// 数据结构</span>\n' +
          '<span class="k">entry</span> = {\n' +
          '  <span class="k">text</span>: <span class="s">"原始输入，永不修改"</span>,\n' +
          '  <span class="k">at</span>: <span class="s">ISO 时间戳</span>,\n' +
          '  <span class="k">derived</span>: [...]  <span class="c">// 所有加工结果另存</span>\n' +
          '}</pre>' +
          '<p class="lab-note"><strong>关键约束：</strong>衍生内容（关键词、推测、视角）' +
          '永远存在 <span class="mono">derived</span> 字段里，与 <span class="mono">text</span> 物理隔离。' +
          '删除所有衍生数据，原话仍然完整。</p>';
      }
    },
    {
      id: 'words', n: '02', cn: '关键词',
      d: '标出承载重量的词。',
      view: function (d) {
        return '<p class="lab-in">' + EZ.esc(SAMPLE) + '</p>' +
          '<div class="lab-out">' + d.keywords.map(function (k) {
            var M = {
              event: ['事件', '动作或时间里的转折点'],
              fact: ['事实', '可被第三方核对的陈述'],
              judge: ['判断', '含有一个标准——而标准往往是你自己带来的'],
              feel: ['感受', '描述你在世界里的位置，不是世界本身']
            }[k.type] || ['其他', ''];
            return '<div class="lab-cell">' +
              '<span class="tag tag--' + (k.type === 'judge' ? 'guess' : (k.type === 'feel' ? 'feel' : 'fact')) +
              '">' + M[0] + '</span>' +
              '<p><strong>「' + EZ.esc(k.w) + '」</strong></p><p>' + M[1] + '</p></div>';
          }).join('') + '</div>' +
          '<p class="lab-note"><strong>为什么要分类：</strong>「我搞砸了」是事件判断，' +
          '「我不行」是对人的判断。它们被写在同一个句子里，但性质完全不同。' +
          '分类不是为了精确，是为了让你看见这个跳转。</p>';
      }
    },
    {
      id: 'layers', n: '03', cn: '事实 / 感受',
      d: '把可核对与不可核对分开。',
      view: function (d) {
        return '<div class="lab-out">' +
          '<div class="lab-cell"><span class="tag tag--fact">事实层</span>' +
          d.facts.map(function (f) { return '<p>' + EZ.esc(f) + '</p>'; }).join('') +
          '<p style="margin-top:10px;opacity:.75">判定标准：换一个人在场，也能确认这件事发生过。</p></div>' +
          '<div class="lab-cell"><span class="tag tag--feel">感受层</span>' +
          d.feelings.map(function (f) {
            return '<p><strong>' + EZ.esc(f.t) + '</strong></p><p>' + EZ.esc(f.note) + '</p>';
          }).join('') +
          '<p style="margin-top:10px;opacity:.75">判定标准：只在你这一侧成立，无法被外部核实，也不需要。</p></div>' +
          '</div>' +
          '<p class="lab-note"><strong>为什么这一步最难：</strong>大量表达把感受写成了事实。' +
          '「他不喜欢我」听起来像事实，实际是推测；「他没回我消息」才是事实。' +
          '分层是把这两者重新分开。</p>';
      }
    },
    {
      id: 'pattern', n: '04', cn: '思维模式',
      d: '提出可能，附依据与反例。',
      view: function (d) {
        return '<div class="lab-out">' + d.hypotheses.map(function (h, i) {
          return '<div class="lab-cell">' +
            '<span class="tag tag--guess">推测 ' + (i + 1) + '</span>' +
            '<p><strong>' + EZ.esc(h.t) + '</strong></p>' +
            '<p><span class="index">依据</span> ' + EZ.esc(h.hint) + '</p>' +
            '<p><span class="index">反例</span> ' + EZ.esc(h.alt) + '</p></div>';
        }).join('') + '</div>' +
          '<p class="lab-note"><strong>为什么每条推测都必须带反例：</strong>' +
          '只给一种解释，用户会被说服；给两种，用户才会开始判断。' +
          '有反例的推测才是一面镜子，没有反例的推测是一个结论。</p>';
      }
    },
    {
      id: 'view', n: '05', cn: '多视角',
      d: '换位置看同一件事。',
      view: function (d) {
        return '<div class="lab-out">' + d.perspectives.map(function (p) {
          return '<div class="lab-cell">' +
            '<span class="tag tag--quote">' + EZ.esc(p.who) + '</span>' +
            '<p>' + EZ.esc(p.body) + '</p></div>';
        }).join('') + '</div>' +
          '<p class="lab-note"><strong>视角不是建议：</strong>它们不告诉你该怎么办，' +
          '只是让你从三个不同的位置看同一句话。哪个位置让你觉得「说得像」，' +
          '那个位置本身就是信息。</p>';
      }
    },
    {
      id: 'tune', n: '06', cn: '校准与沉淀',
      d: '你确认之后才写入记录。',
      view: function () {
        return '<pre class="lab-code"><span class="c">// 五档反馈</span>\n' +
          '<span class="k">agree</span>   → 计入记录，标记「你确认」\n' +
          '<span class="k">part</span>    → 计入记录，标记「部分确认」\n' +
          '<span class="k">no</span>      → <span class="s">丢弃，不追问，不换说法重提</span>\n' +
          '<span class="k">edit</span>    → <span class="s">用你的改写替换，原推测不保留</span>\n' +
          '<span class="k">unsure</span>  → 保持待确认，<span class="s">不计入任何画像</span>\n' +
          '\n' +
          '<span class="c">// 写入前必须成立</span>\n' +
          '<span class="k">if</span> (!consent.persist) <span class="k">return</span>;  ' +
          '<span class="c">// 无授权不落盘</span>\n' +
          '<span class="k">if</span> (verdict === <span class="s">"no"</span> || ' +
          'verdict === <span class="s">"unsure"</span>) <span class="k">return</span>;</pre>' +
          '<div class="lab-out">' +
            '<div class="lab-cell"><span class="tag tag--confirm">写入的记录</span>' +
            '<p>你的原话 · 事实层 · 感受层 · <strong>仅你确认过的推测</strong> · 你的改写</p>' +
            '<p>AI 的原始推测、未确认项，全部不写入。</p></div>' +
            '<div class="lab-cell"><span class="tag tag--guess">不写入的内容</span>' +
            '<p>被否决的推测 · 待确认项 · 模型的中间推理过程 · 任何形式的画像标签</p>' +
            '<p>没有授权时，连上面这些也都不存在。</p></div>' +
          '</div>';
      }
    }
  ];

  var current = 0;
  var demo = EZCorpus.get('fail');

  /* ---- 流水线 ---- */
  var pipe = $('[data-lab-pipe]');
  pipe.innerHTML = STEPS.map(function (s, i) {
    return '<button class="lab-step" data-step="' + i + '" role="tab" aria-selected="' + (i === 0) + '">' +
      '<span class="lab-step__n">' + s.n + '</span>' +
      '<p class="lab-step__t">' + s.cn + '</p>' +
      '<p class="lab-step__d">' + s.d + '</p>' +
    '</button>';
  }).join('');

  /* ---- 演示台 tabs ---- */
  var tabs = $('[data-lab-tabs]');
  tabs.innerHTML = STEPS.map(function (s, i) {
    return '<button class="lab-tab" role="tab" data-tab="' + i + '" aria-selected="' + (i === 0) + '">' +
      s.n + ' ' + s.cn + '</button>';
  }).join('');

  function paint(i) {
    current = i;
    pipe.querySelectorAll('[data-step]').forEach(function (b) {
      b.setAttribute('aria-selected', String(+b.dataset.step === i));
    });
    tabs.querySelectorAll('[data-tab]').forEach(function (b) {
      b.setAttribute('aria-selected', String(+b.dataset.tab === i));
    });
    $('[data-lab-view]').innerHTML = STEPS[i].view(demo);
    EZ.announce('第 ' + STEPS[i].n + ' 步：' + STEPS[i].cn);
  }

  pipe.querySelectorAll('[data-step]').forEach(function (b) {
    b.addEventListener('click', function () { paint(+b.dataset.step); });
  });
  tabs.querySelectorAll('[data-tab]').forEach(function (b) {
    b.addEventListener('click', function () { paint(+b.dataset.tab); });
  });

  paint(0);

  /* ---- 五层可信度 ---- */
  var TIERS = [
    ['用户原话', '你输入的原文，逐字保留，任何加工都不能覆盖它。', 'entry.text'],
    ['明确的事实', '可以被第三方核对的部分。「他两周没回我消息」。', 'derived.facts'],
    ['表达的感受', '只在你这侧成立。「我觉得被丢下了」。', 'derived.feelings'],
    ['AI 的可能解释', '推测。带依据、带反例、默认不算数。', 'derived.hypotheses'],
    ['用户确认的内容', '你点过头或改写过的。唯一会进入长期记录的部分。', 'entry.confirmed']
  ];

  $('[data-lab-tiers]').innerHTML = TIERS.map(function (t, i) {
    var tag = ['quote', 'fact', 'feel', 'guess', 'confirm'][i];
    return '<div class="lab-tier-row">' +
      '<span class="tag tag--' + tag + '">' + t[0] + '</span>' +
      '<p class="lab-tier-row__d">' + t[1] + '</p>' +
      '<p class="lab-tier-row__s">' + t[2] + '</p>' +
    '</div>';
  }).join('');
})();
