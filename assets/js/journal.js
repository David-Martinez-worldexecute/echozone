/* ECHOZONE — journal: immutable sources, confirmed snapshots, separate revisions. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var list = $('[data-jn-list]');
  var detail = $('[data-jn-detail]');
  var detailBody = $('[data-jn-detail-body]');
  var stats = $('[data-jn-stats]');
  var status = $('[data-jn-status]');
  var filter = 'all';
  var openId = null;
  var editor = null;
  var foldDrafts = Object.create(null);
  var savedFoldDrafts = Object.create(null);

  function esc(value) { return EZ.esc(value); }
  function date(value) { return value ? EZ.fmtDate(value, true) : '时间未记录'; }
  function confirmed(entry) { return EZStore.confirmedFor(entry); }
  function focusControl(attr, id) {
    var target = Array.from(document.querySelectorAll('[' + attr + ']')).find(function (el) {
      return el.getAttribute(attr) === id;
    });
    if (target) target.focus(); else list.focus();
  }
  function say(message) {
    status.textContent = message;
    EZ.announce(message);
  }
  function writeMessage(action) {
    var result = EZStore.writeStatus();
    if (result.persisted) say(action + '，已保存在这台设备。');
    else if (result.mode === 'failed') say(action + '仅保留在本次页面内；设备保存失败，离开前请导出备份。');
    else say(action + '，仅保留在本次页面内；长期保存尚未开启。');
  }
  function state(title, description, actions) {
    return EZUI.stateHTML(title, description, actions, 'JOURNAL');
  }
  function render() {
    var s = EZStore.get();
    var hasData = s.entries.length || s.cards.length || s.folds.length;
    stats.hidden = !hasData;
    $('[data-s-entries]').textContent = s.entries.length;
    $('[data-s-cards]').textContent = s.cards.length;
    $('[data-s-confirmed]').textContent = s.entries.reduce(function (n, e) { return n + confirmed(e).length; }, 0);
    $('[data-s-folds]').textContent = s.folds.length;
    detail.hidden = true;
    if (filter === 'cards' || filter === 'favorites') { renderCards(s); return; }
    if (filter === 'folds') { renderFolds(s); return; }
    if (!hasData) {
      list.innerHTML = state(s.consent.persist ? '长卷是空的' : '长卷还没有开启长期保存',
        s.consent.persist ? '保存一份表达与确认，第一条记录就会出现在这里。' :
          '你仍可整理当下的表达。若希望刷新后继续回看，请在设置里开启长期保存。',
        '<a class="btn btn--primary" href="listen.html">新的表达</a>' +
          (!s.consent.persist ? '<a class="btn" href="settings.html">保存设置</a>' : ''));
      return;
    }
    var groups = Object.create(null);
    s.entries.forEach(function (e) {
      var y = new Date(e.at).getFullYear();
      y = Number.isFinite(y) ? String(y) : '时间未记录';
      (groups[y] = groups[y] || []).push(e);
    });
    var html = Object.keys(groups).sort().reverse().map(function (year) {
      return '<div class="jn-year"><span class="jn-year__n">' + esc(year) + '</span>' +
        '<span class="jn-year__c">' + groups[year].length + ' 条记录</span></div>' +
        groups[year].map(function (e) {
          var count = confirmed(e).length;
          var folds = s.folds.filter(function (f) { return f.entryId === e.id; }).length;
          return '<button type="button" class="jn-item" data-open="' + esc(e.id) + '" aria-controls="jn-detail-body" aria-expanded="' +
            (openId === e.id) + '"><span class="jn-item__date">' + esc(date(e.at)) + '</span><span class="jn-item__body">' +
            '<span class="jn-item__q">「' + esc(e.text) + '」</span><span class="jn-item__tags">' +
            (e.demo ? '<span class="tag tag--demo">示例语料</span>' : '') +
            '<span class="tag tag--confirm">已确认 ' + count + ' 条</span>' +
            (folds ? '<span class="tag tag--quote">折页 ' + folds + '</span>' : '') +
            '</span></span><span class="jn-item__meta">' + (openId === e.id ? '收起 −' : '展开 +') + '</span></button>';
        }).join('');
    }).join('');
    // Independent cards and orphan folds remain discoverable without an entry.
    if (s.cards.length) html += '<h2 class="jn-collection-title">镜像卡 · ' + s.cards.length + '</h2>' + cardsHTML(s.cards);
    var orphans = s.folds.filter(function (f) { return !s.entries.some(function (e) { return e.id === f.entryId; }); });
    if (orphans.length) html += '<h2 class="jn-collection-title">保留的时间折页 · ' + orphans.length + '</h2>' + foldsHTML(orphans);
    list.innerHTML = html;
    bindCards();
    list.querySelectorAll('[data-open]').forEach(function (button) {
      button.addEventListener('click', function () {
        openId = openId === button.dataset.open ? null : button.dataset.open;
        render();
        if (openId) {
          renderDetail(openId);
          $('[data-jn-close]').focus();
          detail.scrollIntoView({ behavior: EZ.prefersReduced() ? 'auto' : 'smooth', block: 'start' });
        } else focusControl('data-open', button.dataset.open);
      });
    });
    if (openId) renderDetail(openId);
  }

  function foldsHTML(folds) {
    return folds.map(function (f) {
      return '<article class="jn-fold jn-fold--saved"><div class="jn-fold__side jn-fold__side--past">' +
        '<p class="index">' + esc(date(f.pastAt)) + ' · 当时的原话</p><p class="jn-fold__q">' +
        (typeof f.pastText === 'string' && f.pastText ? '「' + esc(f.pastText) + '」' :
          '<span class="muted">旧折页未留下原话快照；这次回应仍保留。</span>') + '</p></div>' +
        '<div class="jn-fold__crease" aria-hidden="true"></div><div class="jn-fold__side jn-fold__side--now">' +
        '<p class="index">' + esc(date(f.at)) + ' · 后来的理解</p><p class="jn-fold__q">' + esc(f.text) + '</p></div></article>';
    }).join('');
  }
  function renderFolds(s) {
    list.innerHTML = s.folds.length ? foldsHTML(s.folds) : state('还没有时间折页',
      '打开一条记录，另写一句现在的理解。过去的原话保持原样。');
  }
  function confirmedHTML(items) {
    return items.length ? '<ul class="jn-list jn-confirmed">' + items.map(function (text) {
      return '<li>' + esc(text) + '</li>';
    }).join('') + '</ul>' : '<p class="caption">还没有明确确认的理解；部分认可、否决和暂不确定均未计入。</p>';
  }
  function revisionHistoryHTML(revisions) {
    var items = (Array.isArray(revisions) ? revisions : []).filter(function (r) { return r && typeof r.after === 'string'; });
    if (!items.length) return '';
    return '<details class="jn-history"><summary>保存时的个人修订 · ' + items.length + '</summary>' + items.map(function (r) {
      return '<div class="jn-fold__entry"><p class="index">' + esc(date(r.at)) + '</p><p class="jn-card__text">' + esc(r.after) + '</p></div>';
    }).join('') + '</details>';
  }
  function renderDetail(id) {
    var e = EZStore.getEntry(id);
    if (!e) { openId = null; detail.hidden = true; return; }
    var folds = EZStore.foldsFor(id);
    detail.hidden = false;
    detailBody.innerHTML = '<div class="jn-detail"><div class="jn-detail__h"><div class="jn-detail__source">' +
      '<p class="index">RECORD / ' + esc(date(e.at)) + '</p><blockquote class="jn-detail__q">' + esc(e.text) +
      '</blockquote></div><div class="row jn-actions"><button type="button" class="btn btn--sm" data-jn-close>收起</button>' +
      '<button type="button" class="btn btn--sm" data-jn-del>删除这条记录</button></div></div>' +
      '<section class="jn-sec"><h3 class="jn-sec__h">已确认的理解</h3>' + confirmedHTML(confirmed(e)) +
      '<p class="caption">这是保存时明确确认的内容。原话与个人修订分别保留。</p>' + revisionHistoryHTML(e.revisions) + '</section>' +
      '<section class="jn-sec"><h3 class="jn-sec__h">时间折页</h3><p class="caption">过去保持原样，现在另起一层。删除原记录后，已有折页仍独立保留。</p>' +
      (folds.length ? '<details class="jn-history"><summary>回看已有折页 · ' + folds.length + '</summary>' + foldsHTML(folds) + '</details>' : '') +
      '<div class="jn-fold"><div class="jn-fold__side jn-fold__side--past"><p class="index">' + esc(date(e.at)) + ' · 当时</p>' +
      '<p class="jn-fold__q">「' + esc(e.text) + '」</p></div><div class="jn-fold__crease" aria-hidden="true"></div>' +
      '<form class="jn-fold__side jn-fold__side--now" data-fold-form><label class="index" for="fold-ta">现在的理解</label>' +
      '<textarea class="field" id="fold-ta" rows="4" placeholder="现在再读这句话，你想补一句什么？">' +
      esc(foldDrafts[id] || '') + '</textarea><div class="row jn-actions"><button class="btn btn--primary" type="submit" data-jn-fold-save>' +
      '保存时间折页</button></div></form></div></section></div>';
    $('[data-jn-close]').addEventListener('click', function () { openId = null; render(); focusControl('data-open', id); });
    $('[data-jn-del]').addEventListener('click', function () {
      if (!confirm('删除这条记录及关联镜像卡？已有时间折页继续保留。此操作不可撤销。')) return;
      EZStore.removeEntry(id);
      delete foldDrafts[id];
      if (editor && !EZStore.getCard(editor.id)) editor = null;
      openId = null;
      render();
      writeMessage('记录及关联镜像卡已移除，已有折页保留');
      list.focus();
    });
    $('#fold-ta').addEventListener('input', function (event) { foldDrafts[id] = event.target.value; });
    $('[data-fold-form]').addEventListener('submit', function (event) {
      event.preventDefault();
      var text = $('#fold-ta').value.trim();
      if (!text) { say('先写一句现在的理解。'); $('#fold-ta').focus(); return; }
      if (savedFoldDrafts[id] === text) { say('这句回应已保留在本次页面内，请先导出备份；如需补充，请另写一句。'); return; }
      var result = EZStore.addFold({ entryId: id, text: text });
      if (!result) { say('来源已变化，请重新打开这条记录；输入仍保留。'); return; }
      if (EZStore.writeStatus().mode === 'failed') savedFoldDrafts[id] = text;
      else { delete foldDrafts[id]; delete savedFoldDrafts[id]; }
      render();
      writeMessage('时间折页已添加，过去的原话保持原样');
      $('#fold-ta').focus();
    });
  }

  function sourceLabel(source) {
    return ({ landing: '表达入口', home: '表达入口', reflection: '自我镜像', listen: '听见自己', jury: '内在陪审团' })[source] ||
      (typeof source === 'string' && source ? source : '旧卡未记录入口');
  }
  function cardsHTML(cards) {
    return '<div class="jn-cards">' + cards.map(function (c) {
      var editing = editor && editor.id === c.id;
      var items = Array.isArray(c.confirmed) ? c.confirmed.filter(function (x) { return typeof x === 'string' && x.trim(); }) : [];
      return '<article class="jn-card" data-card="' + esc(c.id) + '"><div class="jn-card__meta"><span class="index">' + esc(date(c.at)) + '</span>' +
        (c.demo ? '<span class="tag tag--demo">示例</span>' : '') + '</div><h3 class="jn-card__t">' + esc(c.title || '我的镜像') + '</h3>' +
        '<p class="caption">来源：' + esc(sourceLabel(c.source)) + ' · 原话时间：' + esc(date(c.sourceAt)) + '</p>' +
        '<details class="jn-card__source"><summary>原话 · 完整保留</summary><blockquote class="jn-card__quote">' +
        (c.sourceText ? esc(c.sourceText) : '旧卡未留下原话快照。') + '</blockquote></details>' +
        '<h4 class="jn-card__label">已确认的理解</h4>' + confirmedHTML(items) +
        '<h4 class="jn-card__label">我的修订</h4><p class="jn-card__text">' + esc(c.revision || '尚未添加个人修订。') + '</p>' + revisionHistoryHTML(c.userRevisions) +
        '<h4 class="jn-card__label">留给自己的问题</h4><p class="jn-card__text">' + esc(c.ask || '尚未留下问题。') + '</p>' +
        (editing ? '<form class="jn-card__editor" data-card-form="' + esc(c.id) + '"><p class="caption">编辑标题、问题与个人修订；原话和确认快照保持原样。</p>' +
          '<label>标题<input class="field" name="title" value="' + esc(editor.title) + '"></label>' +
          '<label>我的修订<textarea class="field" name="revision" rows="3">' + esc(editor.revision) + '</textarea></label>' +
          '<label>留给自己的问题<textarea class="field" name="ask" rows="2">' + esc(editor.ask) + '</textarea></label>' +
          '<div class="jn-actions"><button class="btn btn--sm btn--primary" type="submit">保存修改</button>' +
          '<button class="btn btn--sm" type="button" data-card-cancel="' + esc(c.id) + '">取消编辑</button></div></form>' : '') +
        '<div class="jn-card__acts"><button type="button" class="btn btn--sm" data-card-edit="' + esc(c.id) + '">编辑</button>' +
        '<button type="button" class="btn btn--sm" data-card-favorite="' + esc(c.id) + '" aria-pressed="' + !!c.favorite + '">' +
        (c.favorite ? '取消收藏' : '收藏') + '</button><button type="button" class="btn btn--sm" data-card-export="' + esc(c.id) + '">导出这张</button>' +
        '<button type="button" class="btn btn--sm" data-card-del="' + esc(c.id) + '">删除</button></div></article>';
    }).join('') + '</div>';
  }
  function renderCards(s) {
    var cards = filter === 'favorites' ? s.cards.filter(function (c) { return c.favorite === true; }) : s.cards;
    list.innerHTML = cards.length ? cardsHTML(cards) : state(filter === 'favorites' ? '还没有收藏的镜像卡' : '还没有镜像卡',
      filter === 'favorites' ? '在镜像卡下点「收藏」，就能在这里再次找到。' : '保存一次显影后的镜像，原话和已确认的理解会一起留下。',
      '<a class="btn" href="reflection.html">去自我镜像</a>');
    bindCards();
  }
  function bindCards() {
    list.querySelectorAll('[data-card-edit]').forEach(function (button) {
      button.addEventListener('click', function () {
        var c = EZStore.getCard(button.dataset.cardEdit);
        if (!c) return;
        if (editor && editor.id !== c.id && !confirm('放下尚未保存的卡片修改，编辑另一张？')) return;
        if (!editor || editor.id !== c.id) editor = { id: c.id, title: c.title || '', ask: c.ask || '', revision: c.revision || '' };
        render();
        list.querySelector('[data-card-form] input').focus();
      });
    });
    list.querySelectorAll('[data-card-form]').forEach(function (form) {
      form.addEventListener('input', function (event) {
        if (editor && ['title', 'ask', 'revision'].indexOf(event.target.name) !== -1) editor[event.target.name] = event.target.value;
      });
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        if (!editor || editor.id !== form.dataset.cardForm) return;
        var id = editor.id;
        var result = EZStore.updateCard(id, { title: editor.title, ask: editor.ask, revision: editor.revision });
        if (!result) { say('这张卡片已移除；编辑内容仍保留在表单中。'); return; }
        var failed = EZStore.writeStatus().mode === 'failed';
        if (!failed) editor = null;
        render();
        writeMessage('卡片修改已应用');
        if (failed) list.querySelector('[data-card-form] input').focus();
        else focusControl('data-card-edit', id);
      });
    });
    list.querySelectorAll('[data-card-cancel]').forEach(function (button) {
      button.addEventListener('click', function () { editor = null; render(); focusControl('data-card-edit', button.dataset.cardCancel); });
    });
    list.querySelectorAll('[data-card-favorite]').forEach(function (button) {
      button.addEventListener('click', function () {
        var id = button.dataset.cardFavorite;
        var c = EZStore.getCard(id);
        if (!c) return;
        EZStore.setCardFavorite(id, !c.favorite);
        render();
        writeMessage(c.favorite ? '已取消收藏' : '已收藏');
        focusControl('data-card-favorite', id);
      });
    });
    list.querySelectorAll('[data-card-export]').forEach(function (button) {
      button.addEventListener('click', function () {
        var json = EZStore.exportCardJSON(button.dataset.cardExport);
        if (json) download(json, 'echozone-card'); else say('这张卡片已移除。');
      });
    });
    list.querySelectorAll('[data-card-del]').forEach(function (button) {
      button.addEventListener('click', function () {
        var id = button.dataset.cardDel;
        if (!confirm('删除这张镜像卡？原记录和时间折页继续保留。此操作不可撤销。')) return;
        EZStore.removeCard(id);
        if (editor && editor.id === id) editor = null;
        render();
        writeMessage('镜像卡已移除');
        list.focus();
      });
    });
  }
  function download(json, prefix) {
    var url = URL.createObjectURL(new Blob([json], { type: 'application/json;charset=utf-8' }));
    var link = document.createElement('a');
    link.href = url;
    link.download = prefix + '-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    say('已生成导出文件；请在浏览器下载中查看。');
  }
  document.querySelectorAll('[data-filter]').forEach(function (button) {
    button.addEventListener('click', function () {
      filter = button.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
      openId = null;
      render();
    });
  });
  $('[data-jn-export]').addEventListener('click', function () {
    var s = EZStore.get();
    if (!s.entries.length && !s.cards.length && !s.folds.length) { say('还没有内容可以导出。'); return; }
    download(EZStore.exportJSON(), 'echozone-journal');
  });
  render();
  var initial = EZStore.writeStatus();
  if (initial.mode === 'failed') say('设备保存失败；当前内容仅保留在本次页面内，请导出备份。');
  else if (!EZStore.get().consent.persist) say('长期保存尚未开启；当前内容仅在本次页面内可用。');
})();
