/* ECHOZONE — seven editable stages backed by one shared session. */
(function(global){
  'use strict';
  var STAGES=global.EZCognition ? global.EZCognition.stages : [
    {n:'01',key:'quote',cn:'原话',note:'保留原始表达。'}, {n:'02',key:'fact',cn:'事实',note:'逐条核对。'},
    {n:'03',key:'feel',cn:'感受',note:'由你命名。'}, {n:'04',key:'judge',cn:'判断',note:'分清评价与事实。'},
    {n:'05',key:'observe',cn:'观察',note:'推测附原话依据。'}, {n:'06',key:'views',cn:'多视角',note:'保留另一种可能。'},
    {n:'07',key:'mirror',cn:'镜像',note:'只留下已确认的理解。'}];
  var serial=0;
  function esc(t){return global.EZ.esc(t==null?'':String(t));}
  function say(t){if(global.EZ)global.EZ.announce(t);}
  function label(n){return n.status==='confirmed'?'你已确认':n.status==='rejected'?'已否决':'待你确认';}
  function Reveal(root,opts){
    this.root=root;this.opts=Object.assign({demo:true},opts||{});this.stage=0;this.paused=false;this.drafts={};this.session=null;this.id='rv-'+(++serial);this.build();
  }
  Reveal.prototype.build=function(){
    var self=this;this.root.classList.add('reveal');
    this.root.innerHTML='<nav class="reveal__rail" aria-label="显影阶段">'+STAGES.map(function(s,i){return '<button type="button" class="reveal__step" data-i="'+i+'" aria-controls="'+self.id+'-panel"><span class="reveal__step-n">'+s.n+'</span><span class="reveal__step-b"></span><span class="reveal__step-t">'+s.cn+'</span></button>';}).join('')+'</nav>'+
      '<div class="core-mode caption" data-rv-mode></div><section class="reveal__stage" id="'+this.id+'-panel" data-stage tabindex="-1"></section>'+
      '<div class="core-stage-actions"><button type="button" class="btn btn--sm" data-stage-edit>编辑本段</button><button type="button" class="btn btn--sm" data-stage-confirm>确认本段</button><button type="button" class="btn btn--sm" data-stage-reject>否决本段</button><span class="caption" data-stage-status role="status" aria-live="polite"></span></div>'+
      '<form class="core-stage-editor" data-stage-editor hidden><label for="'+this.id+'-edit">我的修订（原始表达保持原样）</label><textarea class="field" rows="3" id="'+this.id+'-edit" data-stage-text></textarea><div class="core-actions"><button class="btn btn--sm btn--primary" type="submit">应用修订，重新确认</button><button type="button" class="btn btn--sm" data-edit-cancel>取消</button></div></form>'+
      '<div class="reveal__bar"><p class="reveal__hint" data-hint></p><div class="core-actions"><button type="button" class="btn btn--sm" data-back>返回</button><button type="button" class="btn btn--sm" data-pause aria-pressed="false">暂停</button><button type="button" class="btn btn--sm btn--primary" data-next>继续</button></div></div><p class="caption" data-rv-status role="status" aria-live="polite"></p>';
    this.$stage=this.root.querySelector('[data-stage]');this.$hint=this.root.querySelector('[data-hint]');this.$next=this.root.querySelector('[data-next]');this.$back=this.root.querySelector('[data-back]');this.$pause=this.root.querySelector('[data-pause]');
    this.root.querySelectorAll('[data-i]').forEach(function(b){b.addEventListener('click',function(){self.go(+b.dataset.i);});});
    this.root.querySelector('.reveal__rail').addEventListener('keydown',function(e){var b=e.target.closest('[data-i]');if(!b)return;var i=+b.dataset.i;if(e.key==='ArrowRight')i=(i+1)%7;else if(e.key==='ArrowLeft')i=(i+6)%7;else if(e.key==='Home')i=0;else if(e.key==='End')i=6;else return;e.preventDefault();self.go(i);self.root.querySelector('[data-i="'+i+'"]').focus();});
    this.$back.addEventListener('click',function(){self.go(self.stage-1);});
    this.$next.addEventListener('click',function(){if(self.stage===6){if(self.opts.onComplete)self.opts.onComplete(self.collect());say('七段显影已完成，你仍可返回修改。');}else self.go(self.stage+1);});
    this.$pause.addEventListener('click',function(){self.paused=!self.paused;self.root.classList.toggle('is-paused',self.paused);self.$pause.setAttribute('aria-pressed',String(self.paused));self.$pause.textContent=self.paused?'继续动效':'暂停';if(global.EZ.motion)global.EZ.motion.refresh();say(self.paused?'显影动效已暂停，编辑和保存仍可用。':'显影动效已继续。');});
    this.root.querySelector('[data-stage-edit]').addEventListener('click',function(){var key=STAGES[self.stage].key,box=self.root.querySelector('[data-stage-editor]'),ta=box.querySelector('textarea');box.hidden=false;ta.value=Object.prototype.hasOwnProperty.call(self.drafts,key)?self.drafts[key]:(self.session.stageEdits[key] || (key==='quote'?self.session.source.text:self.session.items(key).map(function(n){return n.revision||n.text;}).join('\n')));ta.focus();});
    this.root.querySelector('[data-stage-text]').addEventListener('input',function(e){self.drafts[STAGES[self.stage].key]=e.target.value;});
    this.root.querySelector('[data-stage-editor]').addEventListener('submit',function(e){e.preventDefault();var key=STAGES[self.stage].key,t=this.querySelector('textarea').value;if(!t.trim()){self.message('修订还为空，请写一句自己的理解。');return;}self.session.editStage(key,t);this.hidden=true;self.root.querySelector('[data-stage-confirm]').focus();self.message('修订已应用；请明确确认后再带入镜像。');});
    this.root.querySelector('[data-edit-cancel]').addEventListener('click',function(){self.root.querySelector('[data-stage-editor]').hidden=true;self.root.querySelector('[data-stage-edit]').focus();});
    ['confirm','reject'].forEach(function(action){self.root.querySelector('[data-stage-'+action+']').addEventListener('click',function(){var key=STAGES[self.stage].key,ok=self.session.decideStage(key,action==='confirm'?'confirmed':'rejected');self.message(ok?(action==='confirm'?'本段已由你确认。':key==='mirror'?'镜像已标记为不认同；逐条理解仍可返回调整。':key==='quote'?'本段已标记为不认同；原话仍完整保留。':'本段已否决，相关理解已从镜像移除。'):'这一段还没有理解内容；可以先编辑，也可以直接继续。');});});
    this.$stage.addEventListener('click',function(e){var b=e.target.closest('[data-rv-action]');if(!b)return;var action=b.dataset.rvAction,id=b.dataset.node;
      if(action==='accept'||action==='reject'){self.session.decide(id,action==='accept'?'confirmed':'rejected');self.focusAction(id,action);}
      if(action==='source')self.locate(id);
      if(action==='edit'){var n=self.session.find(id),form=self.$stage.querySelector('[data-node-editor="'+id+'"]');form.hidden=false;form.querySelector('textarea').value=Object.prototype.hasOwnProperty.call(self.drafts,id)?self.drafts[id]:(n.revision||n.text);form.querySelector('textarea').focus();}
      if(action==='cancel'){self.$stage.querySelector('[data-node-editor="'+id+'"]').hidden=true;self.focusAction(id,'edit');}
      if(action==='save'){if(self.opts.onSave)self.opts.onSave(self.collect());else self.defaultSave();}
      if(action==='skip'){if(self.opts.onSkip)self.opts.onSkip();else self.message('这次先不保存，仍可继续修改。');}
    });
    this.$stage.addEventListener('input',function(e){if(e.target.matches('[data-node-draft]'))self.drafts[e.target.dataset.nodeDraft]=e.target.value;if(e.target.matches('[data-card-field]')){var patch={};patch[e.target.dataset.cardField]=e.target.value;self._typing=true;try{self.session.setCard(patch);}finally{self._typing=false;}}});
    this.$stage.addEventListener('submit',function(e){var f=e.target.closest('[data-node-editor]');if(!f)return;e.preventDefault();var id=f.dataset.nodeEditor,t=f.querySelector('textarea').value;if(!t.trim()){self.message('请填入修改后的理解。');return;}self.session.edit(id,t);self.focusAction(id,'accept');self.message('修改已保存为待确认；原话依据保持原样。');});
  };
  Reveal.prototype.message=function(t){this.root.querySelector('[data-rv-status]').textContent=t;say(t);};
  Reveal.prototype.focusAction=function(id,action){var el=this.$stage.querySelector('[data-rv-action="'+action+'"][data-node="'+id+'"]');if(el)el.focus();};
  Reveal.prototype.load=function(text,session){
    if(this.unsubscribe)this.unsubscribe();
    this.session=session && session.snapshot ? session : new global.EZCognition.Session(text,{demo:this.opts.demo,space:this.opts.space||'reflection'});
    this.text=this.session.source.text;this.data=this.session.data;this.stage=0;this.drafts={};var self=this;
    this.unsubscribe=this.session.subscribe(function(){if(!self._typing)self.render();if(self.opts.onChange)self.opts.onChange(self.collect());});
    this.render();
  };
  Reveal.prototype.collect=function(){return this.session.snapshot();};
  Reveal.prototype.go=function(i){if(!this.session)return;this.stage=Math.max(0,Math.min(6,i));this.root.querySelector('[data-stage-editor]').hidden=true;this.render();say('第'+STAGES[this.stage].n+'段：'+STAGES[this.stage].cn);};
  Reveal.prototype.render=function(){
    var s=STAGES[this.stage],self=this;
    this.root.querySelectorAll('[data-i]').forEach(function(b){var active=+b.dataset.i===self.stage;b.dataset.state=active?'now':'ready';if(active)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
    this.root.querySelector('[data-rv-mode]').textContent=this.session.demo?'审核示例 · 不是你的真实记录；每条理解仍由你决定。':'本地自我整理 · 尚未接入真实 AI；原话陈述与自己的理解分开保留。';
    this.$stage.setAttribute('aria-label',s.cn);this.$stage.dataset.key=s.key;
    if(s.key==='quote')this.$stage.innerHTML='<div class="rv-quote"><span class="tag tag--quote">原话 · 保持原样</span><blockquote class="core-original">'+esc(this.session.source.text)+'</blockquote>'+(this.session.stageEdits.quote?'<p class="index">你另写的修订</p><p class="core-original">'+esc(this.session.stageEdits.quote)+'</p>':'')+'<p class="caption">修订和原话同时保留。确认原话不会把任何推测计为你的认知。</p></div>';
    else if(s.key==='mirror')this.$stage.innerHTML=this.renderCard();
    else {var items=this.session.items(s.key);this.$stage.innerHTML='<p class="rv-lead">'+esc(s.note)+'</p>'+(items.length?'<div class="core-candidates">'+items.map(function(n){return self.renderNode(n);}).join('')+'</div>':'<p class="core-empty">这一段还没有候选理解。可以写下自己的'+esc(s.cn)+'，也可以暂时留白。</p>')+'<div data-rv-source hidden tabindex="-1" class="core-source"></div>';}
    this.$back.disabled=this.stage===0;this.$next.textContent=this.stage===6?'完成显影':'继续';this.$hint.textContent=s.n+' / 07 · '+s.note;
    this.root.querySelector('[data-stage-status]').textContent=this.session.stageStatus[s.key]==='confirmed'?'本段已确认':this.session.stageStatus[s.key]==='rejected'?'本段已否决':'本段尚未整体确认';
    if(global.EZ.motion)global.EZ.motion.refresh();
  };
  Reveal.prototype.renderNode=function(n){
    return '<article class="core-candidate rv-pattern" data-node-id="'+n.id+'"><div class="core-candidate-head"><span class="tag tag--'+(n.status==='confirmed'?'confirm':'guess')+'">'+esc(label(n))+'</span><span class="caption">'+(n.origin==='demo'?'审核示例':n.origin==='user'?'你的理解':'原话陈述')+'</span></div><h3 class="rv-pattern__t">'+esc(n.revision||n.text)+'</h3>'+(n.revision?'<p class="caption">原候选：'+esc(n.originalText)+'</p>':'')+'<p class="core-evidence"><span class="index">原话依据</span>「'+esc(n.evidence.quote)+'」</p><p class="caption">'+esc(n.reason)+'</p><details class="core-alternative"><summary>另一种可能</summary><p>'+esc(n.alternative)+'</p></details><div class="core-actions">'+[['source','定位原话'],['edit','修改'],['accept','确认'],['reject','否决']].map(function(a){return '<button type="button" class="btn btn--sm" data-rv-action="'+a[0]+'" data-node="'+n.id+'">'+a[1]+'</button>';}).join('')+'</div><form data-node-editor="'+n.id+'" hidden><label for="'+this.id+'-'+n.id+'">我的说法（应用后重新确认）</label><textarea class="field" rows="3" id="'+this.id+'-'+n.id+'" data-node-draft="'+n.id+'">'+esc(Object.prototype.hasOwnProperty.call(this.drafts,n.id)?this.drafts[n.id]:(n.revision||n.text))+'</textarea><div class="core-actions"><button type="submit" class="btn btn--sm">应用修改</button><button type="button" class="btn btn--sm" data-rv-action="cancel" data-node="'+n.id+'">取消</button></div></form></article>';
  };
  Reveal.prototype.locate=function(id){var n=this.session.find(id),box=this.$stage.querySelector('[data-rv-source]');if(!n || !box)return;var e=n.evidence,t=this.session.source.text;box.hidden=false;box.innerHTML='<p class="index">原始表达中的位置</p><p class="core-original">'+esc(t.slice(0,e.start))+'<mark>'+esc(t.slice(e.start,e.end))+'</mark>'+esc(t.slice(e.end))+'</p>';box.focus();say('已定位到原话依据。');};
  Reveal.prototype.renderCard=function(){var snap=this.session.snapshot(),c=snap.card;
    return '<div class="mirrorcard" data-mirrorcard><p class="index">MIRROR / 镜像</p><label for="'+this.id+'-title">镜像标题</label><input class="field" id="'+this.id+'-title" data-card-field="title" value="'+esc(c.title)+'"><h3>原始表达</h3><p class="core-original">'+esc(snap.source.text)+'</p><h3>你已确认的理解</h3>'+(snap.confirmed.length?'<ul class="rv-list">'+snap.confirmed.map(function(n){return '<li>'+esc(n.text)+'</li>';}).join('')+'</ul>':'<p class="caption">尚未确认任何理解；原话本身也值得留下。</p>')+'<label for="'+this.id+'-revision">现在的修订（与原话分开）</label><textarea class="field" id="'+this.id+'-revision" rows="2" data-card-field="revision">'+esc(c.revision||'')+'</textarea><label for="'+this.id+'-ask">带回去的问题</label><textarea class="field" id="'+this.id+'-ask" rows="2" data-card-field="ask">'+esc(c.ask)+'</textarea><p class="caption">来源：'+esc(snap.source.space)+' · '+esc(snap.source.at)+'</p><div class="core-actions"><button type="button" class="btn btn--primary" data-rv-action="save" data-save-card>保存这次镜像</button><button type="button" class="btn" data-rv-action="skip" data-skip-card>先不保存</button></div></div>';
  };
  Reveal.prototype.defaultSave=function(){var result=global.EZStore.saveReflection(this.collect());var state=global.EZStore.writeStatus();this.message(result.persisted?'已保存到设备，可以到长卷查看。':state.error?'设备保存失败，本次内容仍留在页面内存中。':'仅保留在本次页面会话，刷新后消失。');};
  Reveal.prototype.destroy=function(){if(this.unsubscribe)this.unsubscribe();this.unsubscribe=null;};
  global.EZReveal=Reveal;global.EZRevealStages=STAGES;
})(window);
