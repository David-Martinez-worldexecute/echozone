/* One source, one shared session: stages ↔ field → explicit device save. */
(function(){
  'use strict';
  var $=function(s){return document.querySelector(s);},input=$('#rf-input'),startBox=$('[data-start]'),work=$('[data-work]'),quiet=$('[data-quiet]'),note=$('[data-quiet-note]');
  var session=null,reveal=null,echo=null,lastResult=null;
  $('[data-rf-topics]').innerHTML=EZCorpus.all.map(function(c){return '<button type="button" class="rf-topic" data-cid="'+c.id+'"><span class="rf-topic__k index">'+EZ.esc(c.label)+'</span><span class="rf-topic__t">「'+EZ.esc(c.sample)+'」</span><span class="tag tag--demo">示例</span></button>';}).join('');
  $('[data-rf-topics]').addEventListener('click',function(e){var b=e.target.closest('[data-cid]');if(b){var c=EZCorpus.get(b.dataset.cid);begin(c.sample,c.id);}});
  function begin(text,corpusId){
    if(typeof text!=='string'||!text.trim()){input.focus();EZ.toast('先写一句吧。');return;}
    session=new EZCognition.Session(text,{demo:true,corpusId:corpusId,space:'reflection'});lastResult=null;
    startBox.hidden=true;work.hidden=false;quiet.hidden=true;
    if(!reveal)reveal=new EZReveal($('[data-reveal-root]'),{onComplete:function(){switchTab('echo');$('.rf-tab[data-tab="echo"]').focus();},onSave:function(){showQuiet(persist());},onSkip:function(){showQuiet(false);}});
    if(!echo)echo=new EZEchoField($('[data-echo-root]'),{});
    reveal.load(text,session);echo.load(text,session.corpusId,session);switchTab('reveal');
    work.scrollIntoView({behavior:EZ.prefersReduced()?'auto':'smooth',block:'start'});
  }
  function switchTab(name){
    document.querySelectorAll('.rf-tab').forEach(function(t){var selected=t.dataset.tab===name;t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1;t.id='rf-tab-'+t.dataset.tab;t.setAttribute('aria-controls','rf-pane-'+t.dataset.tab);});
    document.querySelectorAll('[data-pane]').forEach(function(p){p.hidden=p.dataset.pane!==name;p.id='rf-pane-'+p.dataset.pane;p.setAttribute('role','tabpanel');p.setAttribute('aria-labelledby','rf-tab-'+p.dataset.pane);});
    if(name==='echo'&&echo)echo.draw();EZ.announce(name==='echo'?'已切换到回声场':'已切换到思想显影');
  }
  document.querySelectorAll('.rf-tab').forEach(function(t){t.addEventListener('click',function(){switchTab(t.dataset.tab);});t.addEventListener('keydown',function(e){var tabs=Array.from(document.querySelectorAll('.rf-tab')),i=tabs.indexOf(t);if(e.key==='ArrowRight')i=(i+1)%tabs.length;else if(e.key==='ArrowLeft')i=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')i=0;else if(e.key==='End')i=tabs.length-1;else return;e.preventDefault();switchTab(tabs[i].dataset.tab);tabs[i].focus();});});
  $('[data-rf-go]').addEventListener('click',function(){begin(input.value);});
  input.addEventListener('keydown',function(e){if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();begin(input.value);}});
  $('[data-rf-restart]').addEventListener('click',function(){work.hidden=true;quiet.hidden=true;startBox.hidden=false;input.value=session?session.source.text:input.value;input.focus();EZ.announce('已回到入口，原话仍在输入框里。');});
  function persist(){
    if(!session)return false;
    lastResult=EZUI.perform(work,function(){return EZReflectionService.save(session.snapshot());});
    if(lastResult.status==='blocked'){lastResult=null;EZ.announce('长期保存未开启，这次内容仍在当前页面。');return false;}
    return !!lastResult.persisted;
  }
  function showQuiet(saved){quiet.hidden=false;
    if(saved)note.innerHTML='已保存原话、确认与修订。<a class="tlink" href="journal.html">到我的长卷查看 →</a>';
    else if(lastResult&&(lastResult.error||EZStore.writeStatus().error))note.textContent='设备保存失败；本次内容仍在页面内，可继续编辑或重试保存。';
    else note.innerHTML='本次还没有保存到设备，内容仍在当前页面。<a class="tlink" href="settings.html">长期保存设置 →</a>';
    quiet.scrollIntoView({behavior:EZ.prefersReduced()?'auto':'smooth',block:'start'});EZ.announce(saved?'已保存到设备。':'本次内容仍在当前页面。');
  }
  $('[data-quiet-save]').addEventListener('click',function(){showQuiet(persist());});
  $('[data-quiet-drop]').addEventListener('click',function(){note.textContent=lastResult&&lastResult.persisted?'这条已经保存到设备，可在长卷里删除。':'这次先不保存；刷新或离开页面后，本次工作区会消失。';EZ.announce(note.textContent);});
  switchTab('reveal');
  var topic=EZ.param('topic');if(topic&&EZCorpus.get(topic)){var c=EZCorpus.get(topic);begin(c.sample,c.id);}
  if(location.hash==='#from-listen'){var draft=EZStore.takeDraft();if(typeof draft==='string'&&draft.trim()){input.value=draft;begin(draft);}else EZ.announce('没有待接收的草稿；可以直接在这里写一句。');}
})();
