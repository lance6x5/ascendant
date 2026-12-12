// Tests for the shared data layer the designs draw on (assets/js/core.js). Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseReleases, parseRoute, prettyTag, ROOT_URL } from '../assets/js/core.js';
import { designRegistry } from '../scripts/lib/project.mjs';

test('the shared root is the site root, wherever a design lives', () => {
  assert.match(ROOT_URL.href, /\/$/);
  assert.ok(!ROOT_URL.href.endsWith('/assets/'));
});

test('the changelog splits into releases with counts per section', () => {
  const text = '# Changelog\n\n## [Unreleased]\n\n## [1.2.0] - 2026-01-02\n\n### Added\n- One\n- Two\n\n### Fixed\n- Three\n\n## [1.1.0] - 2026-01-01\n\n### Changed\n- Four\n';
  const r = parseReleases(text);
  assert.deepEqual(r.map(x => [x.version, x.date, x.total]), [['1.2.0', '2026-01-02', 3], ['1.1.0', '2026-01-01', 1]]);
  assert.deepEqual(r[0].groups, [{ label: 'Added', items: 2 }, { label: 'Fixed', items: 1 }]);
});

test('routes every design shares are recognised, others are not found', () => {
  assert.deepEqual(parseRoute('#/'), { name: 'home', params: [], path: '/' });
  assert.equal(parseRoute('').name, 'home');
  assert.deepEqual(parseRoute('#/lesson/vis-line-to-repeat/poster').params, ['vis-line-to-repeat', 'poster']);
  assert.equal(parseRoute('#/module/visibility/practice').name, 'module');
  assert.equal(parseRoute('#/infographic/visibility').name, 'module-poster');
  assert.equal(parseRoute('#/settings').name, 'not-found');
});

test('the switch carries exactly the routes the shared router knows', async () => {
  const D = await designRegistry();
  for (const h of ['#/', '#/saved', '#/changelog', '#/infographics', '#/tag/feedback', '#/lesson/a-b', '#/lesson/a-b/read', '#/module/x/poster', '#/infographic/x']) {
    assert.ok(D.ROUTE_RE.test(h), h);
    assert.notEqual(parseRoute(h).name, 'not-found', h);
  }
  for (const h of ['#/settings', '#/lesson/a/b/c', '#main']) assert.ok(!D.ROUTE_RE.test(h), h);
});

test('topic names read as words', () => {
  assert.equal(prettyTag('managing-up'), 'Managing up');
});
