/* ECHOZONE phase 3: shared, in-memory reflection state. No storage or network. */
(function (global) {
  'use strict';
  var STAGES = [
    { n:'01', key:'quote', cn:'原话', note:'保留原始表达，修订另存。' },
    { n:'02', key:'fact', cn:'事实', note:'区分原话陈述与已经核实的事实。' },
    { n:'03', key:'feel', cn:'感受', note:'感受由你命名和确认。' },
    { n:'04', key:'judge', cn:'判断', note:'看见评价，不把它当成事实。' },
    { n:'05', key:'observe', cn:'观察', note:'每一种推测都回到原话核对。' },
    { n:'06', key:'views', cn:'多视角', note:'另一种可能，保留不同意的权利。' },
    { n:'07', key:'mirror', cn:'镜像', note:'只带走你明确确认的理解。' }
  ];
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function uid() { return 'reflection_' + Date.now().toString(36) + Math.random().toString(36).slice(2,9); }
  function literalEvidence(source, text) {
    var start = source.text.indexOf(text);
    if (start < 0 || !text) { start = 0; text = source.text; }
    return { sourceId:source.id, start:start, end:start + text.length, quote:text };
  }
  function evidenceValid(source, e) {
    return !!(e && e.sourceId === source.id && Number.isInteger(e.start) && Number.isInteger(e.end) && e.start >= 0 && e.end > e.start && e.end <= source.text.length && source.text.slice(e.start,e.end) === e.quote);
  }
  function Session(text, opts) {
    opts = opts || {};
    if (typeof text !== 'string' || !text.trim()) throw Error('请先写下原话。');
    this.id = uid(); this.version = 0; this.listeners = [];
    this.source = Object.freeze({id:this.id + '_source', text:text, at:new Date().toISOString(), space:opts.space || 'reflection'});
    var corpus = global.EZCorpus && global.EZCorpus.all;
    this.data = (opts.demo !== false && corpus && corpus.find(function (c) { return c.sample === text && (!opts.corpusId || opts.corpusId === c.id); })) || null;
    this.demo = !!this.data; this.corpusId = this.data ? this.data.id : null;
    this.nodes = [{id:'q', type:'Original', stage:'quote', text:text, originalText:text, revision:'', status:'source', hidden:false, origin:'user', evidence:literalEvidence(this.source,text), reason:'原始表达，保留原样。', alternative:''}];
    this.stageStatus = {}; this.stageEdits = {}; this.revisions = []; this.decisions = [];
    this.card = {title:this.demo ? this.data.mirror.title : '这次，我想看清的事', ask:this.demo ? this.data.mirror.ask : '下一次遇见它，我想怎样回应？', revision:''};
    this.seed();
  }
  Session.prototype.seed = function () {
    var self=this, d=this.data;
    function add(stage,type,text,reason,alternative,quote,origin) {
      self.nodes.push({id:'n'+self.nodes.length, type:type, stage:stage, text:String(text), originalText:String(text), revision:'', status:'pending', hidden:false, origin:origin || (d?'demo':'source'), evidence:literalEvidence(self.source,quote || ''), reason:reason || '请回到原话逐字核对，由你确认。', alternative:alternative || '也可能有尚未写出来的情况。'});
    }
    if (d) {
      d.facts.forEach(function (t) { add('fact','Fact',t,'审核示例对原话陈述的整理；尚待你的确认。'); });
      d.feelings.forEach(function (f) { add('feel','Feeling',f.t,f.note,'这个感受也可能不符合你此刻的体验。'); });
      d.keywords.filter(function(k){return k.type==='judge';}).forEach(function(k){add('judge','Hypothesis',k.w,'这段评价逐字出现在原话里；是否认可这句评价，由你决定。','一次经历还可能有其他解释。',k.w);});
      d.hypotheses.forEach(function (h) { add('observe','Hypothesis',h.t,h.hint,h.alt); });
      d.perspectives.forEach(function (v) { add('views','Hypothesis',v.body,v.who,'这只是一个示例视角，你可以删去或另写。'); });
    } else {
      var sentences = self.source.text.match(/[^。！？\n]+[。！？]?/g) || [self.source.text];
      sentences.slice(0,8).forEach(function(t){if(t.trim()) add('fact','Fact',t,'这是原话中的陈述，还没有经过独立核实。','你可以补充可核实的时间、行为或证据。',t);});
      var feelings = ['难过','害怕','焦虑','开心','失望','疲惫','委屈','生气','紧张','羞耻'];
      feelings.forEach(function(t){if(self.source.text.indexOf(t)>=0) add('feel','Feeling',t,'这个词逐字出现在原话中。','同一表达也可能同时包含其他感受。',t);});
    }
  };
  Session.prototype.subscribe = function (fn) {
    var self=this; this.listeners.push(fn);
    return function(){self.listeners=self.listeners.filter(function(x){return x!==fn;});};
  };
  Session.prototype.notify = function (reason) {
    this.version++; var self=this;
    this.listeners.slice().forEach(function(fn){fn(self,reason);});
  };
  Session.prototype.items = function (stage) { return this.nodes.filter(function(n){return n.stage===stage && n.type!=='Original' && !n.superseded;}); };
  Session.prototype.find = function (id) { return this.nodes.find(function(n){return n.id===id;}) || null; };
  Session.prototype.edit = function (id, text) {
    var n=this.find(id); if(!n || n.type==='Original' || n.superseded || typeof text!=='string') return false;
    this.revisions.push({nodeId:id, before:n.revision || n.text, after:text, at:new Date().toISOString()});
    n.revision=text; n.revisionSet=true; n.status='pending'; delete n.acceptedText;
    this.stageStatus[n.stage]='pending'; this.stageStatus.mirror='pending'; this.notify('edit'); return true;
  };
  Session.prototype.decide = function (id, status) {
    var n=this.find(id); if(!n || n.type==='Original' || n.superseded || ['confirmed','rejected','pending'].indexOf(status)<0) return false;
    var t=n.revisionSet ? n.revision : (n.revision || n.text);
    if(status==='confirmed' && (!t.trim() || !evidenceValid(this.source,n.evidence))) return false;
    n.status=status;
    if(status==='confirmed') n.acceptedText=t; else delete n.acceptedText;
    this.decisions.push({nodeId:id,status:status,text:t,at:new Date().toISOString()});
    this.stageStatus[n.stage]='pending'; this.stageStatus.mirror='pending'; this.notify('decision'); return true;
  };
  Session.prototype.decideStage = function (stage, status) {
    if(!STAGES.some(function(s){return s.key===stage;}) || ['confirmed','rejected','pending'].indexOf(status)<0) return false;
    var self=this, items=this.items(stage).filter(function(n){return !n.superseded;});
    if(status==='confirmed' && ((!items.length && stage!=='quote' && stage!=='mirror') || items.some(function(n){var t=n.revisionSet?n.revision:(n.revision||n.text);return !t.trim() || !evidenceValid(self.source,n.evidence);}))) return false;
    items.forEach(function(n){n.status=status;if(status==='confirmed') n.acceptedText=n.revisionSet?n.revision:(n.revision||n.text);else delete n.acceptedText;});
    this.stageStatus[stage]=status; if(stage!=='mirror')this.stageStatus.mirror='pending'; this.decisions.push({stage:stage,status:status,at:new Date().toISOString()});
    self.notify('stage-decision'); return true;
  };
  Session.prototype.editStage = function (stage,text) {
    if(!STAGES.some(function(s){return s.key===stage;}) || typeof text!=='string' || !text.trim()) return false;
    if(stage==='quote') {this.stageEdits.quote=text;this.card.revision=text;this.revisions.push({stage:stage,before:this.source.text,after:text,at:new Date().toISOString()});}
    else if(stage==='mirror') {this.card.revision=text;this.stageEdits.mirror=text;}
    else {
      this.items(stage).forEach(function(n){n.status='rejected';n.superseded=true;delete n.acceptedText;});
      var id='manual-'+stage, n=this.find(id);
      if(!n) {n={id:id,type:stage==='fact'?'Fact':(stage==='feel'?'Feeling':'Hypothesis'),stage:stage,text:text,originalText:text,revision:'',status:'pending',hidden:false,origin:'user',evidence:literalEvidence(this.source,''),reason:'你对这段原话补充的理解，确认后才进入镜像。',alternative:'也可以先留空。'};this.nodes.push(n);}
      else {n.revision=text; n.revisionSet=true; n.status='pending'; delete n.acceptedText;}
      n.superseded=false;
      this.stageEdits[stage]=text;
      this.revisions.push({stage:stage,nodeId:id,after:text,at:new Date().toISOString()});
    }
    this.stageStatus[stage]='pending';this.stageStatus.mirror='pending';this.notify('stage-edit');return true;
  };
  Session.prototype.hide = function (id, hidden) {
    var n=this.find(id); if(!n || n.type==='Original') return false;
    n.hidden=!!hidden;this.notify('visibility');return true;
  };
  Session.prototype.restoreHidden = function () {this.nodes.forEach(function(n){n.hidden=false;});this.notify('restore-hidden');};
  Session.prototype.setCard = function(patch) {
    var self=this,changed=false;if(!patch || typeof patch!=='object')return false;
    ['title','ask','revision'].forEach(function(k){if(typeof patch[k]==='string' && self.card[k]!==patch[k]){self.card[k]=patch[k];changed=true;}});
    if(changed){this.stageStatus.mirror='pending';this.notify('card-edit');}return changed;
  };
  Session.prototype.confirmed = function () {
    var source=this.source;
    return this.nodes.filter(function(n){return n.type!=='Original' && !n.superseded && n.status==='confirmed' && n.acceptedText === (n.revisionSet?n.revision:(n.revision||n.text)) && n.acceptedText.trim() && evidenceValid(source,n.evidence);}).map(function(n){return {id:n.id,text:n.acceptedText,type:n.type,stage:n.stage,evidence:copy(n.evidence),origin:n.revision?'user-edited':n.origin};});
  };
  Session.prototype.snapshot = function () {
    var hs=this.nodes.filter(function(n){return n.stage==='observe' && !n.superseded;}), verdicts={}, edits={};
    hs.forEach(function(n,i){if(n.status==='confirmed'){verdicts[i]=n.revision?'edit':'agree';if(n.revision)edits[i]=n.revision;}else if(n.status==='rejected')verdicts[i]='no';});
    return copy({schema:2,id:this.id,revision:this.version,source:this.source,text:this.source.text,at:this.source.at,space:this.source.space,demo:this.demo,corpusId:this.corpusId,nodes:this.nodes,confirmed:this.confirmed(),stages:this.stageStatus,stageEdits:this.stageEdits,revisions:this.revisions,decisions:this.decisions,card:this.card,hypotheses:hs.map(function(n){return {t:n.originalText,hint:n.reason,alt:n.alternative};}),verdicts:verdicts,edits:edits});
  };
  global.EZCognition={Session:Session,stages:STAGES,evidenceValid:evidenceValid};
})(window);
