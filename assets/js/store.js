/* ============================================================
   ECHOZONE — store.js
   本地记录层 + 授权闸门
   ------------------------------------------------------------
   原则：
   1. 未经用户显式授权，任何个人表达都只存在于内存（刷新即消失）。
   2. 授权范围可逐项开关，且随时可全部删除。
   3. 演示语料与用户数据物理隔离，永不混写。
   ============================================================ */
(function (global) {
  'use strict';

  var KEY = 'echozone.v2';
  var DRAFT_KEY = 'echozone.draft';
  var VER = 1;

  var DEFAULTS = {
    version: VER,
    consent: {
      persist: false,       // 长期保存记录
      terrain: false,       // 允许用于认知地形汇集
      anonymous: false      // 匿名化主题库（默认关闭，默认永不开启）
    },
    entries: [],            // 用户记录
    cards: [],       // 镜像卡
    folds: [],       // 时间折页回应
    theme: 'auto',
    reduceMotion: 'auto',
    seeded: false
  };

  var state = null;
  var listeners = [];
  var lastWrite = { persisted:false, attempted:false, error:null, mode:"memory" };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function readRaw() {
    try {
      var raw = global.localStorage.getItem(KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== VER) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function normalize(data) {
    var out = clone(DEFAULTS);
    if (!data) return out;
    if (data.consent) {
      out.consent.persist = !!data.consent.persist;
      out.consent.terrain = !!data.consent.terrain;
      out.consent.anonymous = false; // 永远不信任持久化的匿名授权
    }
    out.entries = Array.isArray(data.entries) ? data.entries : [];
    out.cards = (Array.isArray(data.cards) ? data.cards : []).map(function(c){return cardSnapshot(c,out.entries);});
    out.folds = (Array.isArray(data.folds) ? data.folds : []).map(function(f){return foldSnapshot(f,out.entries);});
    out.theme = data.theme || 'auto';
    out.reduceMotion = data.reduceMotion || 'auto';
    out.seeded = !!data.seeded;
    return out;
  }

  function init() {
    state = normalize(readRaw());
    // 若未授权持久化，清掉可能残留的磁盘数据
    if (!state.consent.persist) {
      state.entries = [];
      state.cards = [];
      state.folds = [];
      try { global.localStorage.removeItem(KEY); } catch (e) {}
    }
    return state;
  }

  function snapshot() { return clone(state); }

  function emit() {
    var snap = snapshot();
    listeners.forEach(function (fn) {
      try { fn(snap); } catch (e) {}
    });
    try {
      global.dispatchEvent(new CustomEvent('ez:change', { detail: snap }));
    } catch (e) {}
  }

  function commit() {
    lastWrite = {persisted:false, attempted:!!state.consent.persist, error:null, mode:state.consent.persist ? "failed" : "memory"};
    if (state.consent.persist) {
      try {
        global.localStorage.setItem(KEY, JSON.stringify(state));
        lastWrite.persisted = true; lastWrite.mode = "disk";
      } catch (e) {
        lastWrite.error = String(e && e.message || e);
        // 配额或隐私模式失败：降级为内存态，并广播
        try {
   global.dispatchEvent(new CustomEvent('ez:persist-failed'));
        } catch (err) {}
      }
    } else {
      try { global.localStorage.removeItem(KEY); } catch (e) {}
    }
    emit();
  }

  function uid(p) {
    return (p || 'e') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }


  function evidenceOK(source,e) {
    return !!(source && typeof source.text==='string' && e && e.sourceId===source.id && Number.isInteger(e.start) && Number.isInteger(e.end) && e.start>=0 && e.end>e.start && e.end<=source.text.length && source.text.slice(e.start,e.end)===e.quote);
  }
  function confirmedFor(e) {
    if(!e) return [];
    if(e.schema===2 && Array.isArray(e.nodes)) return e.nodes.filter(function(n){return n.type!=='Original' && !n.superseded && n.status==='confirmed' && typeof n.acceptedText==='string' && n.acceptedText.trim() && n.acceptedText===(n.revisionSet?n.revision:(n.revision||n.text)) && evidenceOK(e.source,n.evidence);}).map(function(n){return n.acceptedText;});
    var result=[];
    Object.keys(e.verdicts||{}).forEach(function(k){
      var v=e.verdicts[k],h=(e.hypotheses||[])[k],ed=(e.edits||{})[k];
      if(v==='agree' && h && typeof h.t==='string' && h.t.trim()) result.push(h.t);
      if(v==='edit' && typeof ed==='string' && ed.trim()) result.push(ed);
    });
    return result;
  }
  function cardSnapshot(input,entries) {
    var c=clone(input),e=entries.find(function(x){return x.id===c.entryId;});
    if(typeof c.sourceText!=='string') c.sourceText=e && typeof e.text==='string' ? e.text : '';
    if(typeof c.sourceAt!=='string') c.sourceAt=e && e.at || '';
    if(typeof c.source!=='string') c.source=e && e.space || '';
    if(!Array.isArray(c.confirmed)) c.confirmed=confirmedFor(e);
    c.confirmed=c.confirmed.filter(function(t){return typeof t==='string' && t.trim();});
    c.revision=typeof c.revision==='string' ? c.revision : '';
    c.ask=typeof c.ask==='string' ? c.ask : '';
    c.favorite=c.favorite===true;
    return c;
  }
  function foldSnapshot(input,entries) {
    var f=clone(input),e=entries.find(function(x){return x.id===f.entryId;});
    if(typeof f.pastText!=='string') f.pastText=e && typeof e.text==='string' ? e.text : '';
    if(typeof f.pastAt!=='string') f.pastAt=e && e.at || '';
    return f;
  }

  var Store = {
    init: init,
    get: snapshot,
    uid: uid,

    subscribe: function (fn) {
      listeners.push(fn);
      return function () {
        listeners = listeners.filter(function (l) { return l !== fn; });
      };
    },

    /* ---- 授权 ---- */
    setConsent: function (patch) {
      var wasPersist = state.consent.persist;
      Object.keys(patch).forEach(function (k) {
        if (k === 'anonymous') {
          state.consent.anonymous = !!patch[k];
        } else if (k in state.consent) {
          state.consent[k] = !!patch[k];
        }
      });
      // 关闭长期保存 = 真删除：磁盘与内存副本同时清除。
      // 只清磁盘是不够的——否则重新开启时旧数据会被写回，
      // 与界面承诺的「不留副本」不符。
      if (wasPersist && !state.consent.persist) {
        state.entries = [];
        state.cards = [];
        state.folds = [];
      }
      // 关闭长期保存时，依赖它的汇集授权也必须失效
      if (!state.consent.persist) {
        state.consent.terrain = false;
        try { global.localStorage.removeItem(KEY); } catch (e) {}
        try { global.sessionStorage.removeItem(DRAFT_KEY); } catch (e) {}
      }
      commit();
    },

    /* ---- 记录：原话与已确认内容分别保留 ---- */
    confirmedFor: confirmedFor,
    writeStatus: function(){return clone(lastWrite);},
    addEntry: function (entry) {
      var e=Object.assign({id:uid('entry'),at:new Date().toISOString(),text:'',space:'listen',keywords:[],facts:[],feelings:[],hypotheses:[],perspectives:[],nodes:[],confirmed:[],demo:false},clone(entry || {}));
      e.id=uid('entry');
      if(typeof e.text!=='string') e.text='';
      if(e.schema===2) e.confirmed=confirmedFor(e);
      state.entries.unshift(e);commit();return clone(e);
    },
    updateEntry: function(id,patch){
      var e=state.entries.find(function(x){return x.id===id;});if(!e)return null;
      if(patch && typeof patch.revision==='string') e.revision=patch.revision;
      if(patch && typeof patch.favorite==='boolean') e.favorite=patch.favorite;
      e.updatedAt=new Date().toISOString();commit();return clone(e);
    },
    getEntry: function(id){var e=state.entries.find(function(x){return x.id===id;});return e?clone(e):null;},
    removeEntry: function(id){state.entries=state.entries.filter(function(e){return e.id!==id;});state.cards=state.cards.filter(function(c){return c.entryId!==id;});commit();},
    /* ---- 镜像卡：原文与确认快照在创建后保持不变 ---- */
    addCard: function(card){
      var c=cardSnapshot(Object.assign({at:new Date().toISOString(),demo:false},clone(card||{})),state.entries);
      c.id=uid('card');state.cards.unshift(c);commit();return clone(c);
    },
    getCard:function(id){var c=state.cards.find(function(x){return x.id===id;});return c?clone(c):null;},
    updateCard:function(id,patch){
      var c=state.cards.find(function(x){return x.id===id;});if(!c)return null;
      ['title','ask','revision'].forEach(function(k){if(patch && typeof patch[k]==='string')c[k]=patch[k];});
      c.updatedAt=new Date().toISOString();commit();return clone(c);
    },
    setCardFavorite:function(id,value){var c=state.cards.find(function(x){return x.id===id;});if(!c || typeof value!=='boolean')return null;c.favorite=value;commit();return clone(c);},
    removeCard:function(id){state.cards=state.cards.filter(function(c){return c.id!==id;});commit();},
    exportCardJSON:function(id){var c=Store.getCard(id);return c?JSON.stringify({app:'ECHOZONE 此间',exportedAt:new Date().toISOString(),card:c},null,2):null;},
    /* ---- 整段保存：确认投影、来源与原子内存更新 ---- */
    saveReflection:function(snapshot,opts){
      if(!snapshot || snapshot.schema!==2 || !snapshot.source || typeof snapshot.source.text!=='string' || !snapshot.source.text.trim() || !Array.isArray(snapshot.nodes))throw Error('显影快照不完整。');
      if(snapshot.text!==snapshot.source.text || snapshot.nodes.some(function(n){return !evidenceOK(snapshot.source,n.evidence);}))throw Error('原话依据与来源不一致。');
      var token=opts && opts.idempotencyKey || snapshot.id+':'+snapshot.revision;
      var previous=state.entries.find(function(e){return e.saveToken===token;});
      if(previous){commit();return {entry:clone(previous),card:clone(state.cards.find(function(c){return c.entryId===previous.id;})||null),persisted:lastWrite.persisted,duplicate:true};}
      var e=Object.assign(clone(snapshot),{id:uid('entry'),at:snapshot.source.at,text:snapshot.source.text,space:snapshot.source.space,saveToken:token,confirmed:confirmedFor(snapshot)});
      var draft=snapshot.card||{}, c=cardSnapshot({id:uid('card'),entryId:e.id,at:new Date().toISOString(),title:typeof draft.title==='string'?draft.title:'我的镜像',ask:typeof draft.ask==='string'?draft.ask:'',line:e.confirmed.join('；'),keep:e.text,sourceText:e.text,sourceAt:e.at,source:e.space,confirmed:e.confirmed,revision:typeof draft.revision==='string'?draft.revision:'',userRevisions:clone(snapshot.revisions||[]),favorite:false,demo:!!snapshot.demo},[e]);
      state.entries.unshift(e);state.cards.unshift(c);commit();
      return {entry:clone(e),card:clone(c),persisted:lastWrite.persisted,duplicate:false};
    },
    /* ---- 时间折页：创建时捕获过去，只追加现在 ---- */
    addFold:function(fold){
      if(!fold || typeof fold.text!=='string' || !fold.text.trim())return null;
      var f=foldSnapshot(Object.assign({at:new Date().toISOString()},clone(fold)),state.entries);
      f.id=uid('fold');state.folds.unshift(f);commit();return clone(f);
    },
    foldsFor:function(entryId){return clone(state.folds.filter(function(f){return f.entryId===entryId;}));},

    /* ---- 全部删除 ---- */
    wipe: function () {
      state.entries = [];
      state.cards = [];
      state.folds = [];
      state.consent.persist = false;
      state.consent.terrain = false;
      state.consent.anonymous = false;
      try { global.localStorage.removeItem(KEY); } catch (e) {}
      // 整份删除必须覆盖缓存与可控副本（计划书第九章）
      try { global.sessionStorage.removeItem(DRAFT_KEY); } catch (e) {}
      emit();
    },

    /* ---- 跨页草稿 ----
       监听页 → 自我镜像页 需要把用户刚写的原话带过去。
       原先 listen.js 直接写 sessionStorage，绕过了全部授权逻辑：
         · 未授权状态下也在落盘
         · wipe() 删不掉它
         · 设置页的「我的数据」统计里看不见它
       现改为受 consent.persist 约束，并在消费后立即清除。 */
    setDraft: function (text) {
      if (!state.consent.persist) return false;
      try {
        global.sessionStorage.setItem(DRAFT_KEY, String(text == null ? '' : text));
        return true;
      } catch (e) { return false; }
    },

    takeDraft: function () {
      try {
        var v = global.sessionStorage.getItem(DRAFT_KEY);
        if (v !== null) global.sessionStorage.removeItem(DRAFT_KEY);
        return v;
      } catch (e) { return null; }
    },

    clearDraft: function () {
      try { global.sessionStorage.removeItem(DRAFT_KEY); } catch (e) {}
    },

    hasDraft: function () {
      try { return global.sessionStorage.getItem(DRAFT_KEY) !== null; }
      catch (e) { return false; }
    },

    /* ---- 偏好 ---- */
    setPref: function (k, v) {
      if (k === 'theme' || k === 'reduceMotion') state[k] = v;
      commit();
    },

    exportJSON: function () {
      return JSON.stringify({
        app: 'ECHOZONE 此间',
 exportedAt: new Date().toISOString(),
        consent: state.consent,
        entries: state.entries,
 cards: state.cards,
        folds: state.folds
      }, null, 2);
    }
  };

  global.EZStore = Store;
  global.EZStore.init();
})(window);
