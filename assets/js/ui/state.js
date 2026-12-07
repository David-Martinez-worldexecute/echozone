/* ECHOZONE shared presentation. No storage, API calls, or model decisions. */
(function (global) {
  'use strict';
  var doc = global.document;
  var active = new WeakMap();
  function escape(value) {
    return String(value == null ? '' : value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function toast(message, ms) {
    var host = doc.querySelector('.toast-host');
    if (!host) {
      host = doc.createElement('div');host.className='toast-host';host.setAttribute('role','status');host.setAttribute('aria-live','polite');doc.body.appendChild(host);
    }
    var item=doc.createElement('div');item.className='toast';item.textContent=message;host.appendChild(item);
    global.setTimeout(function(){item.style.transition='opacity 320ms ease';item.style.opacity='0';global.setTimeout(function(){item.remove();},340);},ms || 2600);
  }
  function announce(message) {
    var live=doc.getElementById('ez-live');
    if(!live){live=doc.createElement('div');live.id='ez-live';live.className='sr-only';live.setAttribute('aria-live','polite');live.setAttribute('role','status');doc.body.appendChild(live);}
    live.textContent='';global.setTimeout(function(){live.textContent=message;},60);
  }
  /** Actions are static application-owned markup, never user text. */
  function stateHTML(title,description,actions,eyebrow) {
    return '<div class="state"><p class="index">'+escape(eyebrow || 'JOURNAL')+'</p><p class="state__t">'+escape(title)+'</p><p class="state__d">'+escape(description)+'</p><div class="row jn-state-actions">'+(actions || '')+'</div></div>';
  }
  /** Marks real synchronous or Promise work; leaves inputs and navigation usable. */
  function perform(host,operation) {
    if(!host || typeof operation!=='function') throw new TypeError('Invalid UI operation.');
    if(active.has(host)) return {status:'blocked',persisted:false,error:null,code:'OPERATION_IN_PROGRESS',message:'正在处理，请稍候。'};
    var before=host.getAttribute('aria-busy');
    active.set(host,true);host.setAttribute('aria-busy','true');host.dataset.uiState='loading';
    function finish(result,failed){
      active.delete(host);
      if(before===null)host.removeAttribute('aria-busy');else host.setAttribute('aria-busy',before);
      host.dataset.uiState=failed || (result && result.status==='error')?'error':result && result.persisted?'saved':'ready';
      return result;
    }
    try {
      var result=operation();
      if(result && typeof result.then==='function')return Promise.resolve(result).then(function(value){return finish(value,false);},function(error){finish(null,true);throw error;});
      return finish(result,false);
    } catch(error){finish(null,true);throw error;}
  }
  global.EZUI=Object.freeze({toast:toast,announce:announce,stateHTML:stateHTML,perform:perform});
})(window);
