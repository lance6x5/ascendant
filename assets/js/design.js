// Design switch: Classic (the site root) or New (new/). Loaded as a plain script in the <head> of
// both index.html files, so a visitor whose saved choice is the other design is sent there before
// the page draws. The choice is kept in this browser; a first-time visitor gets Classic.
//   <script src="assets/js/design.js" data-here="classic" data-other="new/"></script>
//   <script src="../assets/js/design.js" data-here="new" data-other="../"></script>
(function () {
  var KEY = 'ascendant.design';
  var me = document.currentScript;
  var here = me.dataset.here;
  var other = me.dataset.other;

  function saved() {
    try { return localStorage.getItem(KEY) === 'new' ? 'new' : 'classic'; } catch (e) { return here; }
  }

  // Open the other design on the same page. replace() adds no history entry, so Back leaves
  // the app instead of bouncing between the two designs.
  function go(design, base) {
    var hash = location.hash;
    if (design === 'classic') hash = hash.replace(/\/poster$/, '');   // Classic shows the poster by default
    location.replace(base + hash);
  }

  function check() {
    if (saved() !== here) go(saved(), other);
  }

  check();
  // Coming back through the back/forward cache skips the check above, so run it again.
  window.addEventListener('pageshow', function (e) { if (e.persisted) check(); });

  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[data-design]');
    if (!link) return;
    e.preventDefault();
    var design = link.dataset.design;
    try { localStorage.setItem(KEY, design); } catch (err) { /* storage blocked: switch for this visit only */ }
    if (design !== here) go(design, link.getAttribute('href'));
  });
})();
