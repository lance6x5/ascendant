// The designs Ascendant offers, in the order the Design switch lists them. This is the only
// list: the switch in every design, the redirect in <head>, scripts/validate.mjs and the tests
// all read it. To add a design, add one line here and build its folder (see README).
//
// Plain script (no import/export), so it runs in <head> before the page draws, and Node can
// evaluate it with vm for the tests. It defines globalThis.AscendantDesigns.
//
//   value   what is saved under localStorage "ascendant.design" (never change one once shipped)
//   name    shown in the switch
//   note    a few words under the name in the switch
//   folder  where the design lives, relative to the site root ('' is the root itself)
//   ready   false shows "Coming soon" and opens the design on its home page only
//   hash    optional: rewrites a route for a design that names it differently
(function (root) {
  'use strict';

  var DESIGNS = [
    { value: 'index', name: 'Index', note: 'Swiss editorial', folder: 'index/', ready: true },
    { value: 'zine', name: 'Pocket Zine', note: 'Risograph print', folder: 'zine/', ready: false },
    { value: 'instrument', name: 'Instrument', note: 'Calm and precise', folder: 'instrument/', ready: false },
    { value: 'new', name: 'Expedition', note: 'Mountain map', folder: 'new/', ready: true },
    // Classic opens lessons on the poster and has no poster tab, so "/poster" routes drop it.
    { value: 'classic', name: 'Classic', note: 'The original look', folder: '', ready: true,
      hash: function (h) { return h.replace(/\/poster$/, ''); } },
  ];

  var DEFAULT = 'index';
  var KEY = 'ascendant.design';
  var PARAM = 'design';

  // Routes every complete design understands. A route outside this list (or a skip-link
  // anchor such as #main) is not carried across: the other design opens on its home page.
  var ROUTE_RE = /^#\/(?:module\/[\w-]+(?:\/(?:lessons|practice|poster))?|lesson\/[\w-]+(?:\/(?:read|poster))?|tag\/[\w-]+|saved|changelog|infographics|infographic\/[\w-]+)?$/;

  function find(value) {
    for (var i = 0; i < DESIGNS.length; i++) if (DESIGNS[i].value === value) return DESIGNS[i];
    return null;
  }

  /** The design a saved value stands for: unknown or missing values mean the default. */
  function resolve(value) {
    return find(value) ? value : DEFAULT;
  }

  /** The part of `hash` to carry into `value`'s design ('' when it would not make sense there). */
  function carryHash(value, hash) {
    var d = find(value);
    if (!d || !d.ready || !hash || !ROUTE_RE.test(hash)) return '';
    var out = d.hash ? d.hash(hash) : hash;
    return out === '#/' ? '' : out;
  }

  /**
   * Address of `value`'s design, seen from a page whose site root is `rootPath` ('./' at the
   * root, '../' one folder down). `keepParam` adds ?design=value so the target page knows the
   * choice even if this browser could not save it.
   */
  function urlFor(value, rootPath, hash, keepParam) {
    var d = find(resolve(value));
    return (rootPath || './') + d.folder + (keepParam ? '?' + PARAM + '=' + d.value : '') + carryHash(d.value, hash);
  }

  /**
   * What a page should do when it loads. Pure, so the tests can cover every case.
   *   here     this page's design value
   *   saved    the stored value (null when nothing is stored)
   *   param    the ?design= value in the address, if any
   *   canRead  false when the browser blocks storage
   * Returns { go: value or null, save: value or null }. go is null when the page should stay.
   * An explicit ?design= always wins; blocked storage never redirects, so nothing can loop.
   */
  function decide(here, saved, param, canRead) {
    if (param && find(param)) return { go: param === here ? null : param, save: param };
    if (!canRead) return { go: null, save: null };
    var want = resolve(saved);
    return { go: want === here ? null : want, save: null };
  }

  root.AscendantDesigns = {
    list: DESIGNS, DEFAULT: DEFAULT, KEY: KEY, PARAM: PARAM, ROUTE_RE: ROUTE_RE,
    find: find, resolve: resolve, carryHash: carryHash, urlFor: urlFor, decide: decide,
  };
})(typeof window !== 'undefined' ? window : globalThis);
