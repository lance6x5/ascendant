// Tests for the design registry and switch rules (assets/js/designs.js). Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { designRegistry, resolve as fromRoot, cacheBustedFiles, readText } from '../scripts/lib/project.mjs';

const D = await designRegistry();
const values = D.list.map(d => d.value);

test('five designs, Index first and the default', () => {
  assert.deepEqual(values, ['index', 'zine', 'instrument', 'new', 'classic']);
  assert.equal(D.DEFAULT, 'index');
  assert.equal(D.KEY, 'ascendant.design');
  assert.deepEqual(D.list.map(d => d.folder), ['index/', 'zine/', 'instrument/', 'new/', '']);
});

test('a missing or unknown saved value opens Index; explicit values stay', () => {
  for (const v of [null, undefined, '', 'garbage', 'Classic', 'NEW', 'index/']) assert.equal(D.resolve(v), 'index', String(v));
  for (const v of values) assert.equal(D.resolve(v), v);
});

test('visitors who chose Classic or Expedition keep them', () => {
  assert.deepEqual(D.decide('classic', 'classic', null, true), { go: null, save: null });
  assert.deepEqual(D.decide('new', 'new', null, true), { go: null, save: null });
  assert.deepEqual(D.decide('index', 'classic', null, true), { go: 'classic', save: null });
  assert.deepEqual(D.decide('index', 'new', null, true), { go: 'new', save: null });
});

test('first visit anywhere goes to Index', () => {
  assert.deepEqual(D.decide('classic', null, null, true), { go: 'index', save: null });
  assert.deepEqual(D.decide('new', 'nonsense', null, true), { go: 'index', save: null });
  assert.deepEqual(D.decide('index', null, null, true), { go: null, save: null });
});

test('blocked storage never redirects, so nothing can loop', () => {
  for (const here of values) assert.deepEqual(D.decide(here, null, null, false), { go: null, save: null });
});

test('?design= in the address wins over storage and is saved', () => {
  assert.deepEqual(D.decide('classic', 'index', 'classic', true), { go: null, save: 'classic' });
  assert.deepEqual(D.decide('classic', 'index', 'zine', false), { go: 'zine', save: 'zine' });
  assert.deepEqual(D.decide('index', 'index', 'bogus', true), { go: null, save: null });
});

test('switching keeps the lesson or page where both designs have it', () => {
  assert.equal(D.urlFor('index', '../', '#/lesson/vis-line-to-repeat'), '../index/#/lesson/vis-line-to-repeat');
  assert.equal(D.urlFor('new', './', '#/module/visibility/practice'), './new/#/module/visibility/practice');
  assert.equal(D.urlFor('classic', '../', '#/saved', true), '../?design=classic#/saved');
  assert.equal(D.urlFor('index', './', '#/', false), './index/');
});

test('Classic drops poster tabs it does not have', () => {
  assert.equal(D.carryHash('classic', '#/lesson/vis-line-to-repeat/poster'), '#/lesson/vis-line-to-repeat');
  assert.equal(D.carryHash('classic', '#/module/visibility/poster'), '#/module/visibility');
  assert.equal(D.carryHash('new', '#/lesson/vis-line-to-repeat/poster'), '#/lesson/vis-line-to-repeat/poster');
});

test('anchors, unknown routes and designs still being built open on the home page', () => {
  assert.equal(D.carryHash('index', '#main'), '');
  assert.equal(D.carryHash('index', '#/settings'), '');
  assert.equal(D.carryHash('index', '#/lesson/<script>'), '');
  for (const d of D.list.filter(x => !x.ready)) assert.equal(D.carryHash(d.value, '#/saved'), '');
});

test('every design folder has a page, and its files are cache-busted', async () => {
  for (const d of D.list) await access(fromRoot(`${d.folder}index.html`));
  const files = await cacheBustedFiles();
  for (const d of D.list.filter(x => x.folder)) assert.ok(files.includes(`${d.folder}index.html`), d.folder);
  assert.ok(files.includes('assets/js/designs.js') && files.includes('assets/js/core.js'));
});

test('every page loads the registry before the switch, with its own value', async () => {
  for (const d of D.list) {
    const page = await readText(`${d.folder}index.html`);
    const reg = page.indexOf('assets/js/designs.js?v=');
    const sw = page.search(/assets\/js\/design\.js\?v=[^"]*" data-here="([^"]+)"/);
    assert.ok(reg > -1 && sw > reg, `${d.folder}index.html loads designs.js then design.js`);
    assert.match(page, new RegExp(`data-here="${d.value}"`));
  }
});
