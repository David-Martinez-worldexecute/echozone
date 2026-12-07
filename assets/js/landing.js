/* ECHOZONE / progressive enhancement: chapter anchors also work without JavaScript. */
(function () {
  'use strict';
  var header = document.querySelector('.lp-nav');
  var chapters = Array.prototype.slice.call(document.querySelectorAll('main > section[id]'));
  var links = Array.prototype.slice.call(document.querySelectorAll('.lp-nav__links a'));
  var bar = document.querySelector('[data-progress]');
  var active = '';
  var pending = false;
  var motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  var entrances = new WeakMap();
  function entranceState(section) {
    var state = entrances.get(section);
    if (!state) { state = { inside: false, generation: 0, animations: [] }; entrances.set(section, state); }
    return state;
  }
  function cancelEntrance(section) {
    var state = entranceState(section);
    state.generation += 1;
    state.animations.forEach(function (animation) { animation.cancel(); });
    state.animations = [];
    section.dataset.lpMotion = 'shown';
  }
  function entranceTargets(section) {
    var sheet = section.querySelector('.lp-sheet');
    if (!sheet) return [];
    var targets = [];
    Array.prototype.forEach.call(sheet.children, function (block) {
      if (block.matches('.lp-heading,.lp-split,.lp-experience,.lp-hero__grid,.lp-qgrid,.lp-trust,.lp-closing__body')) {
        Array.prototype.forEach.call(block.children, function (child) {
          if (child.matches('.lp-hero__copy')) targets = targets.concat(Array.prototype.slice.call(child.children));
          else targets.push(child);
        });
      } else targets.push(block);
    });
    return targets;
  }
  function playEntrance(section) {
    cancelEntrance(section);
    var state = entranceState(section);
    if (motionPreference.matches || document.hidden || !Element.prototype.animate ||
        (window.EZ && (EZ.prefersReduced() || (EZ.motion && EZ.motion.status().paused)))) return;
    var generation = state.generation;
    var targets = entranceTargets(section);
    section.dataset.lpMotion = 'entering';
    section.dataset.lpEntryCount = String((Number(section.dataset.lpEntryCount) || 0) + 1);
    targets.forEach(function (target, index) {
      var animation = target.animate([
        { opacity: 0, transform: 'translateY(20px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 620, delay: Math.min(index, 6) * 65, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
      animation.id = 'lp-entry-' + section.id + '-' + index;
      state.animations.push(animation);
    });
    Promise.all(state.animations.map(function (animation) { return animation.finished.catch(function () {}); })).then(function () {
      if (state.generation !== generation) return;
      state.animations = [];
      section.dataset.lpMotion = 'shown';
    });
  }
  function updateEntrance(section, rect, navHeight) {
    var state = entranceState(section);
    var edge = Math.min(96, Math.max(24, (innerHeight - navHeight) * 0.18));
    var visible = rect.top < innerHeight - edge && rect.bottom > navHeight + edge;
    if (visible && !state.inside) { state.inside = true; playEntrance(section); }
    else if (rect.bottom <= navHeight || rect.top >= innerHeight + 32) {
      state.inside = false;
      if (state.animations.length) cancelEntrance(section);
    }
  }
  function settleEntrances() { chapters.forEach(cancelEntrance); }
  function motionChanged() {
    settleEntrances();
    chapters.forEach(function (section) { entranceState(section).inside = false; });
    schedule();
  }
  if (motionPreference.addEventListener) motionPreference.addEventListener('change', motionChanged);
  else if (motionPreference.addListener) motionPreference.addListener(motionChanged);
  document.addEventListener('visibilitychange', function () {
    if (!window.EZ || !EZ.motion) motionChanged(); else schedule();
  });
  document.addEventListener('ez:motionchange', function () {
    if (window.EZ && EZ.prefersReduced()) settleEntrances();
    schedule();
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') settleEntrances();
  });
  window.addEventListener('beforeprint', settleEntrances);
  function sync() {
    pending = false;
    var navHeight = header ? header.getBoundingClientRect().height : 0;
    var anchorLine = navHeight + Math.max(0, (window.innerHeight - navHeight) * 0.25);
    var current = chapters[0];
    chapters.forEach(function (section) {
      var rect = section.getBoundingClientRect();
      if (rect.top <= anchorLine) current = section;
      updateEntrance(section, rect, navHeight);
    });
    if (current && current.id !== active) {
      active = current.id;
      links.forEach(function (link) {
        if (link.hash === '#' + active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    if (bar) {
      var root = document.documentElement;
      var max = root.scrollHeight - root.clientHeight;
      bar.style.width = (max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) * 100 : 0).toFixed(2) + '%';
    }
  }
  function schedule() {
    if (!pending) { pending = true; requestAnimationFrame(sync); }
  }
  function measureHeader() {
    if (!header) return;
    var value = Math.ceil(header.getBoundingClientRect().height) + 'px';
    document.documentElement.style.setProperty('--lp-nav-height', value);
    document.body.style.setProperty('--lp-nav-height', value);
    schedule();
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', measureHeader, { passive: true });
  window.addEventListener('pageshow', measureHeader);
  document.addEventListener('visibilitychange', schedule);
  if (header && window.ResizeObserver) new ResizeObserver(measureHeader).observe(header);
  document.querySelectorAll('a[href^="#ch"]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      var section = document.getElementById(link.hash.slice(1));
      if (section) setTimeout(function () { section.focus({ preventScroll: true }); }, 0);
    });
  });

  var host = document.querySelector('[data-lp-stages]');
  if (host && window.EZRevealStages && window.EZ) {
    host.innerHTML = EZRevealStages.map(function (stage) {
      return '<li class="lp-stage"><span class="lp-stage__n">' + EZ.esc(stage.n) + '</span>' +
        '<p class="lp-stage__t">' + EZ.esc(stage.cn) + '</p>' +
        '<p class="lp-stage__d">' + EZ.esc(stage.note) + '</p></li>';
    }).join('');
  }
  var thread = document.querySelector('[data-lp-thread]');
  if (thread) {
    thread.innerHTML = '<svg viewBox="0 0 352 160" aria-hidden="true">' +
      '<g fill="none" stroke="var(--mark)" stroke-width="1.3">' +
      '<path d="M16 98 C64 98 68 42 122 42 S206 116 262 100 S308 28 336 28"/>' +
      '<path d="M122 42 C151 42 158 18 190 18 M262 100 C285 100 284 140 320 140"/>' +
      '<circle cx="16" cy="98" r="18" opacity=".28"/>' +
      '<circle cx="122" cy="42" r="4" fill="var(--bg)"/><circle cx="262" cy="100" r="4" fill="var(--bg)"/>' +
      '</g><circle cx="16" cy="98" r="4" fill="var(--mark)"/>' +
      '<circle cx="190" cy="18" r="3" fill="var(--mark)"/>' +
      '<circle cx="336" cy="28" r="3" fill="var(--mark)"/>' +
      '<circle cx="320" cy="140" r="3" fill="var(--mark)"/></svg>';
  }
  measureHeader();
  sync();
})();
