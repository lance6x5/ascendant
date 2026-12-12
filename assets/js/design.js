// The Design switch, shared by every design. Load it in <head> right after designs.js:
//
//   <script src="../assets/js/designs.js?v=X.Y.Z"></script>
//   <script src="../assets/js/design.js?v=X.Y.Z" data-here="index" data-root="../"></script>
//
//   data-here  this page's value in designs.js
//   data-root  path from this page to the site root ('./' at the root, '../' one folder down)
//
// It does two things:
// 1. Before the page draws, it sends the visitor to the design they chose (or the default, see
//    designs.js) with location.replace, so Back never bounces between designs. If the browser
//    blocks storage it stays put, so it can never loop.
// 2. It fills every <div class="design-switch" data-design-switch></div> on the page with a
//    "Design" button that opens a list of all designs, the current one marked. Choosing one
//    saves it and opens that design on the same lesson or page where both have it.
//    Style it with assets/css/design-switch.css and the --ds-* custom properties.
(function () {
  'use strict';
  var D = window.AscendantDesigns;
  var me = document.currentScript;
  if (!D || !me) return;
  var here = me.dataset.here;
  var rootPath = me.dataset.root || './';

  function readSaved() {
    try { return { ok: true, value: localStorage.getItem(D.KEY) }; } catch (e) { return { ok: false, value: null }; }
  }
  function save(value) {
    try { localStorage.setItem(D.KEY, value); return localStorage.getItem(D.KEY) === value; } catch (e) { return false; }
  }
  function paramValue() {
    try { return new URLSearchParams(location.search).get(D.PARAM); } catch (e) { return null; }
  }

  function check() {
    var saved = readSaved();
    var param = paramValue();
    var plan = D.decide(here, saved.value, param, saved.ok);
    var stored = plan.save ? save(plan.save) : false;
    if (plan.go) {
      // Keep ?design= on the way if it could not be saved, so the next page still knows.
      location.replace(D.urlFor(plan.go, rootPath, location.hash, plan.save && !stored));
      return true;
    }
    // Saved: tidy ?design= out of the address. Not saved: leave it, so a reload keeps the choice.
    if (param && stored && history.replaceState) {
      var rest = new URLSearchParams(location.search);
      rest.delete(D.PARAM);
      var q = rest.toString();
      history.replaceState(history.state, '', location.pathname + (q ? '?' + q : '') + location.hash);
    }
    return false;
  }

  check();
  // Coming back through the back/forward cache skips the check above, so run it again.
  window.addEventListener('pageshow', function (e) { if (e.persisted) check(); });

  // ---------- the switch ----------

  var CHEVRON = '<svg class="ds-chevron" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CHECK = '<svg class="ds-check" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var count = 0;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  function choose(value) {
    if (value === here) return;
    var stored = save(value);
    location.replace(D.urlFor(value, rootPath, location.hash, !stored));
  }

  function build(host) {
    var n = ++count;
    var cur = D.find(here) || D.find(D.DEFAULT);
    var items = D.list.map(function (d) {
      var isHere = d.value === here;
      return '<li><a class="ds-option" href="' + esc(D.urlFor(d.value, rootPath, '', true)) + '" data-design="' + esc(d.value) + '"' +
        (isHere ? ' aria-current="true"' : '') + '>' +
        '<span class="ds-text"><span class="ds-name">' + esc(d.name) + '</span>' +
        '<span class="ds-note">' + esc(d.ready ? d.note : 'Coming soon') + '</span></span>' +
        (isHere ? CHECK + '<span class="ds-sr"> (current design)</span>' : '') + '</a></li>';
    }).join('');
    host.innerHTML =
      '<button type="button" class="ds-toggle" aria-expanded="false" aria-controls="ds-panel-' + n + '">' +
        '<span class="ds-label">Design</span><span class="ds-sep" aria-hidden="true">:</span> <span class="ds-current">' + esc(cur.name) + '</span>' + CHEVRON +
      '</button>' +
      '<div class="ds-panel" id="ds-panel-' + n + '" hidden>' +
        '<p class="ds-title" id="ds-title-' + n + '">Choose a design</p>' +
        '<ul class="ds-list" aria-labelledby="ds-title-' + n + '">' + items + '</ul>' +
        '<p class="ds-foot">Your progress and notes are shared by every design.</p>' +
      '</div>';

    var button = host.querySelector('.ds-toggle');
    var panel = host.querySelector('.ds-panel');
    var links = function () { return Array.prototype.slice.call(panel.querySelectorAll('.ds-option')); };

    function refreshLinks() {
      // Each link carries the current lesson or page, so opening it in a new tab lands there too.
      links().forEach(function (a) { a.setAttribute('href', D.urlFor(a.dataset.design, rootPath, location.hash, true)); });
    }
    function open(focusFirst) {
      refreshLinks();
      panel.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      host.classList.add('is-open');
      if (focusFirst) (panel.querySelector('[aria-current]') || links()[0]).focus();
    }
    function close(refocus) {
      if (panel.hidden) return;
      panel.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      host.classList.remove('is-open');
      if (refocus) button.focus();
    }

    button.addEventListener('click', function () { panel.hidden ? open(false) : close(false); });
    button.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(true); }
    });
    panel.addEventListener('keydown', function (e) {
      var list = links();
      var i = list.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); list[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); list[list.length - 1].focus(); }
    });
    panel.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-design]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button > 0) return;   // new tab: let the link work
      e.preventDefault();
      if (a.dataset.design === here) close(true); else choose(a.dataset.design);
    });
    host.addEventListener('focusout', function (e) {
      if (!host.contains(e.relatedTarget)) close(false);
    });
    document.addEventListener('pointerdown', function (e) {
      if (!host.contains(e.target)) close(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden && !host.contains(document.activeElement)) close(false);
    });
  }

  function mount() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-design-switch]'), function (host) {
      if (!host.dataset.ready) { host.dataset.ready = '1'; build(host); }
    });
  }
  if (document.readyState === 'loading') {
    // Fill each switch as soon as the parser reaches it, before the first paint, so the header
    // never shifts; the DOMContentLoaded pass catches anything the observer missed.
    var watcher = window.MutationObserver ? new MutationObserver(mount) : null;
    if (watcher) watcher.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', function () { if (watcher) watcher.disconnect(); mount(); });
  } else {
    mount();
  }
  window.AscendantDesigns.mount = mount;
})();
