/* ============================================================
   ECHOZONE — jury.js
   七幕评审演示。不注册、不配置 Key、不写入设备。
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };

  var ACTS = [
    { n: 'I',    t: '品牌理念' },
    { n: 'II',   t: '一句困惑' },
    { n: 'III',  t: '思想显影' },
    { n: 'IV',   t: '回声场' },
    { n: 'V',    t: '修正 AI' },
    { n: 'VI',   t: '镜像卡' },
    { n: 'VII',  t: '时间折页' },
    { n: '—',    t: '结语' }
  ];

  var act = 1;
  var reached = 1;
  var picked = null;   // 选中的语料
  var reveal = null, echo = null, session = null;
  var verdict = null;
  var userRewrite = '';
  var foldText = '';

  /* ---------- 幕次导航 ---------- */
  var actsHost = $('[data-acts]');
  function paintActs() {
    actsHost.innerHTML = ACTS.map(function (a, i) {
      var k = i + 1;
      var state = k < act ? 'done' : (k === act ? 'now' : 'todo');
      var locked = k > reached;
      return '<button class="jr-actbtn" data-goto="' + k + '" data-state="' + state + '" ' +
        'data-locked="' + locked + '"' + (locked ? ' aria-disabled="true"' : '') + '>' +
        '<span class="n">' + a.n + '</span>' + EZ.esc(a.t) + '</button>';
    }).join('');
    actsHost.querySelectorAll('[data-goto]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.locked === 'true') {
          EZ.toast('请先完成当前这一幕。');
          return;
        }
        go(+b.dataset.goto);
      });
    });
  }

  function go(k) {
    if (k < 1) k = 1;
    if (k > ACTS.length) k = ACTS.length;
    // 第三幕之后必须先选一句话
    if (k >= 3 && !picked) {
      k = 2;
      EZ.toast('先选一句话，或者自己写一句。');
    }
    act = k;
    reached = Math.max(reached, k);
    document.querySelectorAll('[data-act]').forEach(function (s) {
      s.hidden = +s.dataset.act !== act;
    });
    paintActs();
    window.scrollTo({ top: 0, behavior: EZ.prefersReduced() ? 'auto' : 'smooth' });
    EZ.announce('第 ' + act + ' 幕：' + ACTS[act - 1].t);
    if (act === 4 && echo) setTimeout(function () { echo.draw(); }, 60);
    if (act === 5) paintCorrect();
    if (act === 6) paintCard();
    if (act === 7) paintFold();
    if (act === 8) paintRecap();
  }

  document.querySelectorAll('[data-next-act]').forEach(function (b) {
    b.addEventListener('click', function () { go(act + 1); });
  });

  /* ---------- 第二幕：选句 ---------- */
  var picks = $('[data-jr-picks]');
  picks.innerHTML = EZCorpus.all.map(function (c) {
    return '<button class="jr-pick" data-cid="' + c.id + '">' +
      '<span class="index">' + EZ.esc(c.label) + '</span>' +
      '<span class="jr-pick__t">「' + EZ.esc(c.sample) + '」</span>' +
      '<span class="tag tag--demo">示例</span>' +
      '</button>';
  }).join('');

  picks.querySelectorAll('.jr-pick').forEach(function (b) {
    b.addEventListener('click', function () {
      start(EZCorpus.get(b.dataset.cid), null);
    });
  });

  $('[data-jr-own-go]').addEventListener('click', function () {
    var v = $('#jr-input').value;
    if (!v.trim()) {
      $('#jr-input').focus();
      EZ.toast('写一句话，哪怕只有几个字。');
      return;
    }
    start(EZCorpus.match(v), v);
  });

  function start(corpus, ownText) {
    var text = ownText == null ? corpus.sample : ownText;
    session = new EZCognition.Session(text, {demo:true, corpusId:corpus.id, space:'jury'});
    picked = Object.assign({}, session.data || {}, {_text:text});

    if (!reveal) {
      reveal = new EZReveal($('[data-jr-reveal]'), {
        demo: true,
        onComplete: function () {
          $('[data-jr-reveal-done]').hidden = false;
          EZ.announce('七层显影已完成');
        },
        onSave: function () { go(6); },
        onSkip: function () { go(6); }
      });
    }
    reveal.load(picked._text, session);
    $('[data-jr-reveal-done]').hidden = true;

    if (!echo) echo = new EZEchoField($('[data-jr-echo]'), { demo: true });
    echo.load(picked._text, session.corpusId, session);

    verdict = null;
    userRewrite = '';
    foldText = '';
    go(3);
  }

  /* ---------- 第五幕：修正 AI ---------- */
  function paintCorrect() {
    var node=session.items('observe')[0], box=$('[data-jr-correct]');
    box.innerHTML='<span class="tag tag--guess">'+(session.demo?'审核示例候选':'本地自我整理')+'</span><p class="jr-correct__claim">'+EZ.esc(node?(node.revision||node.text):'尚未生成观察。你可以先写下自己的理解。')+'</p>'+
      (node?'<p class="core-evidence">原话依据：「'+EZ.esc(node.evidence.quote)+'」</p>':'')+
      '<div class="rv-verdicts">'+['认同','部分认同','不认同','需要修改','暂不确定'].map(function(v){return '<button type="button" class="rv-verdict" data-v="'+v+'" aria-pressed="'+(v===verdict)+'">'+v+'</button>';}).join('')+'</div><div class="jr-correct__result" data-jr-result role="status" aria-live="polite"></div>';
    box.querySelectorAll('[data-v]').forEach(function(button){button.addEventListener('click',function(){
      verdict=button.dataset.v;box.querySelectorAll('[data-v]').forEach(function(x){x.setAttribute('aria-pressed',String(x===button));});var out=box.querySelector('[data-jr-result]');
      if(verdict==='需要修改'){
        out.innerHTML='<label for="jr-rw">用自己的说法修正，原候选与原话同时保留</label><textarea class="field" id="jr-rw" data-jr-rw rows="3">'+EZ.esc(userRewrite)+'</textarea><button class="btn btn--sm" data-jr-rw-save>应用并明确确认</button>';
        out.querySelector('[data-jr-rw]').addEventListener('input',function(e){userRewrite=e.target.value;});
        out.querySelector('[data-jr-rw-save]').addEventListener('click',function(){var t=out.querySelector('textarea').value;if(!t.trim()){EZ.announce('请先写下自己的理解。');return;}if(!node){session.editStage('observe',t);node=session.items('observe').find(function(n){return n.id==='manual-observe';});}else session.edit(node.id,t);session.decide(node.id,'confirmed');userRewrite=t;out.innerHTML='<p>你的说法已确认；原始表达与修订记录仍保留。</p>';});
      }else{
        if(node)session.decide(node.id,verdict==='认同'?'confirmed':verdict==='不认同'?'rejected':'pending');
        out.textContent=verdict==='认同'?(node?'已确认这条理解，将进入镜像。':'当前没有候选理解；可以先写自己的说法。'):verdict==='不认同'?'已否决这条理解，镜像不再包含它。':'仍为待确认；部分认同与暂不确定均不计入已确认理解。';
      }
      EZ.announce('已选择：'+verdict);
    });});
  }

  /* ---------- 第六幕：镜像卡 ---------- */
  function paintCard() {
    var snap=session.snapshot(),c=snap.card,box=$('[data-jr-card]');
    box.innerHTML='<div class="mirrorcard"><p class="index">MIRROR CARD / 当前页面演示</p><label for="jr-card-title">标题</label><input class="field" id="jr-card-title" data-jr-card-field="title" value="'+EZ.esc(c.title)+'"><h3>原始表达</h3><p class="core-original">'+EZ.esc(snap.source.text)+'</p><h3>你已确认的理解</h3>'+(snap.confirmed.length?'<ul>'+snap.confirmed.map(function(n){return '<li>'+EZ.esc(n.text)+'</li>';}).join('')+'</ul>':'<p>尚未确认任何理解。</p>')+'<label for="jr-card-revision">现在的修订</label><textarea class="field" id="jr-card-revision" rows="2" data-jr-card-field="revision">'+EZ.esc(c.revision)+'</textarea><label for="jr-card-ask">带回去的问题</label><textarea class="field" id="jr-card-ask" rows="2" data-jr-card-field="ask">'+EZ.esc(c.ask)+'</textarea><p class="caption">来源：'+EZ.esc(snap.source.space)+' · '+EZ.esc(snap.source.at)+'。本页演示不保存到设备。</p></div>';
    box.querySelectorAll('[data-jr-card-field]').forEach(function(el){el.addEventListener('input',function(){var p={};p[el.dataset.jrCardField]=el.value;session.setCard(p);});});
  }

  /* ---------- 第七幕：时间折页 ---------- */
  function paintFold() {
    $('[data-jr-fold]').innerHTML =
      '<div class="jr-fold' + (EZ.prefersReduced() ? '' : ' fold-in') + '">' +
        '<div class="jr-fold__side jr-fold__side--past">' +
          '<p class="index">' + EZ.esc(EZ.fmtDate(session.source.at)) + ' · 原始表达</p>' +
          '<p class="jr-fold__q">「' + EZ.esc(picked._text) + '」</p>' +
          '<p class="jr-fold__diff">本页保留开始显影时的原话。' +
          '现在的回应与它分开显示。</p>' +
        '</div>' +
        '<div class="jr-fold__crease" aria-hidden="true"></div>' +
        '<div class="jr-fold__side jr-fold__side--now">' +
          '<p class="index">' + EZ.fmtDate(new Date().toISOString()) + ' · 现在</p>' +
          '<label class="sr-only" for="jr-fold-ta">现在的你会怎么说</label>' +
          '<textarea class="field" id="jr-fold-ta" rows="4" ' +
          'placeholder="现在再读这句话，你想补一句什么？">' + EZ.esc(foldText) + '</textarea>' +
          '<button class="btn btn--sm btn--primary" style="margin-top:12px" data-jr-fold-save>' +
          '保存这次回应</button>' +
          '<div data-jr-fold-out></div>' +
        '</div>' +
      '</div>';

    var ta = $('#jr-fold-ta');
    ta.addEventListener('input', function () { foldText = ta.value; });
    $('[data-jr-fold-save]').addEventListener('click', function () {
      var v = ta.value.trim();
      if (!v) { EZ.toast('先写一句现在的理解。'); return; }
      foldText = v;
      $('[data-jr-fold-out]').innerHTML =
        '<div class="jr-fold__diff"><span class="tag tag--confirm">已对照</span><br>' +
        '两层并排留着，<strong>过去那句不会被改写</strong>。' +
        '差异本身就是你这半年的变化。<br>' +
        '<span class="caption">演示模式下这次回应不会写入设备。</span></div>';
      EZ.toast('已对照。过去的原话保持原样。');
      EZ.announce('时间折页已对照');
    });
  }

  /* ---------- 结语回顾 ---------- */
  function paintRecap() {
    var items = [
      { k: '你的原话', v: '「' + (picked._text.length > 18 ? picked._text.slice(0, 18) + '…' : picked._text) + '」' },
      { k: '显影层数', v: '7 层，可暂停可回退' },
      { k: '你的态度', v: verdict || '未表态（也允许）' },
      { k: '写入设备', v: '0 条 — 未授权不保存' }
    ];
    $('[data-jr-recap]').innerHTML = items.map(function (i) {
      return '<div class="jr-recap__i"><span class="index">' + EZ.esc(i.k) + '</span>' +
        '<p>' + EZ.esc(i.v) + '</p></div>';
    }).join('');
  }

  $('[data-jr-restart]').addEventListener('click', function () {
    picked = null; verdict = null; userRewrite = ''; foldText = '';
    reached = 2;
    $('#jr-input').value = '';
    go(2);
  });

  /* ---------- 键盘：左右方向键切幕 ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.target.closest('textarea, input, button, a, [role=button], [contenteditable=true]')) return;
    if (e.key === 'ArrowRight') go(act + 1);
    if (e.key === 'ArrowLeft') go(act - 1);
  });

  paintActs();
})();
