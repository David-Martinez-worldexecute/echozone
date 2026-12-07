/* ============================================================
   ECHOZONE — listen.js
   自由 / 引导表达 · 语音输入 · 退出 · 危机优先
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };

  var input = $('#ls-input');
  var promptBox = $('[data-ls-prompt]');
  var safety = $('[data-ls-safety]');
  var quiet = $('[data-quiet]');
  var mode = 'free';
  var step = 0;
  var safetyAck = false;

  /* 引导问题：短、开放、不评判 */
  var PROMPTS = [
    '今天有哪一刻，你希望可以重来？',
    '最近有什么事，你一直没跟任何人说？',
    '如果现在可以取消一件事，你会取消哪件？',
    '有什么东西，你以为自己早就不在意了？',
    '最近一次觉得轻松，是在做什么？',
    '你最近常对自己说哪一句话？',
    '有谁的话，你到现在还记得？'
  ];

  /* ---------- 模式切换 ---------- */
  document.querySelectorAll('[data-mode]').forEach(function (b) {
    b.addEventListener('click', function () {
      mode = b.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach(function (x) {
        x.setAttribute('aria-checked', String(x === b));
      });
      promptBox.hidden = mode !== 'guided';
      if (mode === 'guided') nextPrompt(0);
      input.focus();
      EZ.announce(mode === 'guided' ? '已切换到引导表达' : '已切换到自由表达');
    });
  });

  function nextPrompt(delta) {
    if (delta !== 0) step = (step + 1) % PROMPTS.length;
    $('[data-ls-step]').textContent = (step + 1) + ' / ' + PROMPTS.length;
    $('[data-ls-q]').textContent = PROMPTS[step];
  }

  $('[data-ls-skip]').addEventListener('click', function () { nextPrompt(1); });
  $('[data-ls-free]').addEventListener('click', function () {
    document.querySelector('[data-mode="free"]').click();
  });

  /* ---------- 字数 ---------- */
  input.addEventListener('input', function () {
    $('[data-ls-count]').textContent = input.value.length;
    checkSafety(input.value);
  });

  /* ---------- 危机优先 ----------
     有意保守：只匹配明确的自伤/自杀表述，不做情绪推断。
     命中后不阻断表达，但把现实支持渠道放在最前面。      */
  var RISK = [
    '自杀', '不想活', '想死', '活不下去', '结束自己',
    '伤害自己', '自残', '割腕', '跳楼', '了结自己', '没有活下去的意义'
  ];

  function checkSafety(text) {
    if (safetyAck) return;
    var hit = RISK.some(function (k) { return text.indexOf(k) > -1; });
    if (hit && safety.hidden) {
      safety.hidden = false;
      safety.scrollIntoView({ behavior: EZ.prefersReduced() ? 'auto' : 'smooth', block: 'center' });
      EZ.announce('已显示安全提示');
    }
  }

  $('[data-ls-safety-ok]').addEventListener('click', function () {
    safetyAck = true;
    safety.hidden = true;
    input.focus();
  });

  /* ---------- 语音输入 ---------- */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var rec = null, listening = false;
  var voiceBtn = $('[data-ls-voice]');
  var voiceT = $('[data-ls-voice-t]');

  if (!SR) {
    voiceBtn.disabled = true;
    voiceBtn.title = '当前浏览器不支持语音识别';
    voiceT.textContent = '语音输入（本浏览器不支持）';
  } else {
    voiceBtn.addEventListener('click', function () {
      if (listening) { stopVoice(); return; }
      try {
        rec = new SR();
        rec.lang = 'zh-CN';
        rec.continuous = true;
        rec.interimResults = true;
        var base = input.value;
        rec.onresult = function (e) {
          var txt = '';
          for (var i = e.resultIndex; i < e.results.length; i++) {
            txt += e.results[i][0].transcript;
          }
          input.value = (base ? base + ' ' : '') + txt;
          $('[data-ls-count]').textContent = input.value.length;
          checkSafety(input.value);
        };
        rec.onerror = function (ev) {
          stopVoice();
          EZ.toast(ev.error === 'not-allowed'
            ? '没有麦克风权限，语音输入已停止。'
            : '语音识别出错，已停止。可以继续打字。');
        };
        rec.onend = function () { if (listening) stopVoice(); };
        rec.start();
        listening = true;
        voiceBtn.setAttribute('aria-pressed', 'true');
        voiceT.textContent = '正在听…点击停止';
        EZ.announce('语音输入已开始');
      } catch (err) {
        EZ.toast('无法启动语音输入。');
      }
    });
  }

  function stopVoice() {
    listening = false;
    try { if (rec) rec.stop(); } catch (e) {}
    voiceBtn.setAttribute('aria-pressed', 'false');
    voiceT.textContent = '语音输入';
  }

  var inlineReveal = null;
  /* ---------- 交给显影 ---------- */
  $('[data-ls-go]').addEventListener('click', function () {
    var v = input.value;
    if (!v.trim()) {
      input.focus();
      EZ.toast('先写一点，哪怕一句。');
      return;
    }
    stopVoice();
    // No cross-page persistence is needed for an in-page workspace.
    var host = document.querySelector('[data-listen-reveal]');
    if (!host) { host = document.createElement('section'); host.className = 'core-inline-reveal'; host.dataset.listenReveal = ''; input.closest('.shell').appendChild(host); }
    if (!inlineReveal) inlineReveal = new EZReveal(host, {space:'listen', onSave:function(data){
      var r=EZUI.perform(host,function(){return EZReflectionService.save(data);});
      inlineReveal.message(r.status==='blocked'?'长期保存未开启，当前输入与显影仍留在此页。':r.persisted?'已保存到设备，可以到长卷查看。':'设备保存失败，内容仍留在当前页面，可重试。');
    }});
    inlineReveal.load(v);host.scrollIntoView({behavior:EZ.prefersReduced()?'auto':'smooth',block:'start'});

  });

  /* ---------- 退出 ---------- */
  $('[data-ls-exit]').addEventListener('click', function () {
    stopVoice();
    quiet.hidden = false;
    quiet.scrollIntoView({ behavior: EZ.prefersReduced() ? 'auto' : 'smooth', block: 'start' });
    EZ.announce('已进入留白时刻');
  });

  $('[data-quiet-back]').addEventListener('click', function () {
    quiet.hidden = true;
    input.focus();
    input.scrollIntoView({ behavior: EZ.prefersReduced() ? 'auto' : 'smooth', block: 'center' });
  });

  /* 草稿回填（从自我镜像返回时） */
  if (location.hash === '#draft') {
    var draft = EZStore.takeDraft();
    if (draft) {
      input.value = draft;
      $('[data-ls-count]').textContent = draft.length;
    }
  }

  input.focus();
})();
