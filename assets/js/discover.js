/* ============================================================
   ECHOZONE — discover.js
   思想空间：五个方向的专题阅读
   每篇末尾通向一次真实的个人探索（带 topic 深链）
   ============================================================ */
(function () {
  'use strict';

  var CATS = [
    {
      n: '01',
      cn: '哲学',
      en: 'PHILOSOPHY',
      d: '那些两千年没有答案、但每代人都要重新问一次的问题。',
      pieces: [
        {
          k: '自由与责任',
          t: '如果一切都可以解释，还有谁需要负责？',
          b: '决定论说，你的每个选择都有前因。存在主义说，正因为没有预设的意义，' +
             '你才必须为自己的选择负全责。两种说法都成立，而人就活在这个夹缝里。',
          q: '「我也没办法，我就是这样的人。」——这句话是解释，还是免责？',
          topic: 'choice'
        },
        {
          k: '自我同一性',
          t: '十年前的你和现在的你，是同一个人吗？',
          b: '忒修斯之船的问题换到人身上更锋利：细胞换过了，观念改过了，' +
             '连记忆都被重写过几轮。把这些串成「一个人」的，到底是什么？',
          q: '你现在最不认同过去自己的哪一个决定？',
          topic: 'fail'
        }
      ]
    },
    {
      n: '02',
      cn: '文学',
      en: 'LITERATURE',
      d: '写作者比我们更早一步，把说不出口的东西写了出来。',
      pieces: [
        {
          k: '孤独',
          t: '人群里的孤独，比独处时更重。',
          b: '文学反复写这件事：在一桌人的笑声里突然失声，在最热闹的时刻最想离开。' +
             '不是不被爱，是不被理解——而后者更难说明。',
          q: '最近一次在人群里想走，是什么时候？',
          topic: 'alone'
        },
        {
          k: '告别',
          t: '大多数告别没有仪式。',
          b: '小说里的离别有站台、有雨、有回头。真实的告别往往是某个人不再回消息，' +
             '而你也没有再问。它结束在一个没有被标记的日子里。',
          q: '有哪一段关系，你至今不确定它是否已经结束？',
          topic: 'leave'
        }
      ]
    },
    {
      n: '03',
      cn: '认知科学',
      en: 'COGNITIVE SCIENCE',
      d: '你的大脑如何在你不知情的时候替你做决定。',
      pieces: [
        {
          k: '归因偏差',
          t: '别人失败是因为能力，我失败是因为运气——反过来也成立。',
          b: '我们解释自己和解释他人用的是两套标准。更麻烦的是，有些人把这套标准反转了：' +
             '对别人宽容，对自己严苛，于是每次失败都变成关于自身的证据。',
          q: '如果这件事发生在你朋友身上，你会怎么评价他？',
          topic: 'fail'
        },
        {
          k: '情绪标签',
          t: '把感受命名，强度就会下降。',
          b: '研究发现，准确说出「我现在是焦虑」会降低杏仁核活跃度。' +
             '这是此间把事实与感受分层的原因之一——命名本身就是一种处理。',
          q: '此刻你的感受，如果只能用一个词，是哪个词？',
          topic: 'work'
        }
      ]
    },
    {
      n: '04',
      cn: '社会关系',
      en: 'SOCIAL',
      d: '我们在关系里的位置，常常不是自己选的。',
      pieces: [
        {
          k: '期待管理',
          t: '等待别人先开口，是一种成本很高的安全策略。',
          b: '不主动，关系就还没有被正式判定结束。你把决定权交出去，' +
             '同时保留了「还没输」的空间。代价是这段时间全部由你承担。',
          q: '你在等谁先开口？如果对方也在等呢？',
          topic: 'leave'
        },
        {
          k: '拒绝的权利',
          t: '拒绝不需要论证。',
          b: '很多人拒绝不了的不是邀约，是「解释为什么不去」这件事。' +
             '一旦默认拒绝必须附带充分理由，社交就变成了举证责任。',
          q: '上一次你明明不想去却去了，是因为什么？',
          topic: 'alone'
        }
      ]
    },
    {
      n: '05',
      cn: 'AI 时代',
      en: 'AI ERA',
      d: '当机器开始回答一切，人的位置在哪里。',
      pieces: [
        {
          k: '答案通胀',
          t: '答案变便宜之后，提问变贵了。',
          b: '任何问题三秒内都能得到一份条理清晰的回答。于是真正稀缺的不再是答案，' +
             '而是「我到底想问什么」——这件事没有人能代你完成。',
          q: '你最近问 AI 的问题里，哪一个其实不是你真正想问的？',
          topic: 'choice'
        },
        {
          k: '镜子还是judge',
          t: 'AI 说你是什么样的人，这句话凭什么成立？',
          b: '模型可以从几百字里生成一份听起来很准的人格描述。' +
             '问题是它没有任何方式验证，而你很可能因为「说得挺像」就接受了。' +
             '此间的全部设计都在抵抗这一点：推测必须标注，确认权在你。',
          q: '有没有一次，你因为 AI 说得像，就接受了一个关于自己的判断？',
          topic: 'work'
        }
      ]
    }
  ];

  var host = document.querySelector('[data-dc-cats]');
  var openIdx = null;

  function render() {
    host.innerHTML = CATS.map(function (c, i) {
      var open = openIdx === i;
      return '<section class="dc-cat">' +
        '<button class="dc-cat__h" data-cat="' + i + '" aria-expanded="' + open + '" ' +
        'aria-controls="dc-body-' + i + '">' +
          '<span class="dc-cat__n">' + c.n + '</span>' +
          '<span>' +
            '<span class="dc-cat__t">' + EZ.esc(c.cn) +
              ' <span class="index" style="margin-left:8px">' + c.en + '</span></span>' +
            '<span class="dc-cat__d">' + EZ.esc(c.d) + '</span>' +
          '</span>' +
          '<span class="dc-cat__sign">' + (open ? '−' : '+') + '</span>' +
        '</button>' +
        (open ? '<div class="dc-cat__body" id="dc-body-' + i + '">' +
          '<div class="dc-pieces">' + c.pieces.map(function (p) {
            return '<article class="dc-piece">' +
              '<span class="index dc-piece__k">' + EZ.esc(p.k) + '</span>' +
              '<h3 class="dc-piece__t">' + EZ.esc(p.t) + '</h3>' +
              '<p class="dc-piece__b">' + EZ.esc(p.b) + '</p>' +
              '<blockquote class="dc-piece__q">' + EZ.esc(p.q) + '</blockquote>' +
              '<a class="tlink" href="reflection.html?topic=' + p.topic + '">' +
              '带着这个问题去探索 →</a>' +
            '</article>';
          }).join('') + '</div>' +
        '</div>' : '') +
      '</section>';
    }).join('');

    host.querySelectorAll('[data-cat]').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.dataset.cat;
        openIdx = (openIdx === i) ? null : i;
        render();
        if (openIdx !== null) {
          var el = host.querySelector('[aria-controls="dc-body-' + openIdx + '"]');
          if (el) EZ.announce('已展开：' + CATS[openIdx].cn);
        }
      });
    });
  }

  render();
})();
