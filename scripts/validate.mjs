#!/usr/bin/env node
// Checks content and version bookkeeping. Runs locally (`npm run validate`) and in CI.
//   --next X.Y.Z   (used by release.mjs) lessons not yet released must have "since": "X.Y.Z"

import { SEMVER_RE, compareVersions, bumpVersion } from '../assets/js/semver.js';
import { sceneNames, lessonSceneNames, iconNames, themeNames, LAYOUTS } from '../assets/js/illustrations.js';
import { highlightSet } from '../assets/js/infographic.js';
import { readJSON, readText, parseChangelog, hasEntries, cacheBustedFiles, CACHE_BUST_RE, designRegistry } from './lib/project.mjs';

const nextArg = process.argv.indexOf('--next');
const nextVersion = nextArg > -1 ? process.argv[nextArg + 1] : null;

const errors = [];
const err = msg => errors.push(msg);

// --- version.json ---
const meta = await readJSON('version.json');
if (!SEMVER_RE.test(meta.version)) err(`version.json: "${meta.version}" is not MAJOR.MINOR.PATCH`);
if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.released || '')) err('version.json: "released" must be YYYY-MM-DD');

// --- CHANGELOG.md ---
const { sections } = parseChangelog(await readText('CHANGELOG.md'));
if (sections[0]?.version !== 'Unreleased') err('CHANGELOG.md: first section must be "## [Unreleased]"');
const current = sections.find(s => s.version === meta.version);
if (!current) err(`CHANGELOG.md: missing a "## [${meta.version}]" section for the current version`);
else if (current.date !== meta.released) err(`CHANGELOG.md: ${meta.version} is dated ${current.date}, version.json says ${meta.released}`);
const unreleasedHasEntries = sections[0]?.version === 'Unreleased' && hasEntries(sections[0].body);
const released = sections.filter(s => s.version !== 'Unreleased');
for (let i = 1; i < released.length; i++) {
  if (compareVersions(released[i - 1].version, released[i].version) <= 0) {
    err(`CHANGELOG.md: versions out of order (${released[i - 1].version} listed above ${released[i].version})`);
  }
}

// --- designs (assets/js/designs.js) ---
const designs = await designRegistry();
const seenValues = new Set();
const seenFolders = new Set();
if (!designs.find(designs.DEFAULT)) err(`assets/js/designs.js: default "${designs.DEFAULT}" is not in the list`);
if (designs.resolve(null) !== designs.DEFAULT) err('assets/js/designs.js: a missing choice must open the default design');
for (const d of designs.list) {
  const where = `assets/js/designs.js: design "${d.value}"`;
  if (!/^[a-z][a-z0-9-]*$/.test(d.value || '')) err(`${where}: value must be lowercase letters, digits and dashes`);
  if (!d.name || !d.note) err(`${where}: needs a name and a note`);
  if (seenValues.has(d.value)) err(`${where}: duplicate value`);
  if (seenFolders.has(d.folder)) err(`${where}: folder "${d.folder}" is used twice`);
  if (d.folder !== '' && !/^[a-z0-9-]+\/$/.test(d.folder || '')) err(`${where}: folder must be '' or "name/"`);
  seenValues.add(d.value);
  seenFolders.add(d.folder);
  if (designs.resolve(d.value) !== d.value) err(`${where}: a saved "${d.value}" must open this design`);
  let page;
  try { page = await readText(`${d.folder}index.html`); } catch { err(`${where}: ${d.folder}index.html is missing`); continue; }
  const up = d.folder ? '../' : '';
  const root = d.folder ? '../' : './';
  if (!page.includes(`src="${up}assets/js/designs.js?v=`)) err(`${d.folder}index.html: must load ${up}assets/js/designs.js in <head>`);
  const tag = /<script src="([^"]*)design\.js\?v=[^"]*"([^>]*)><\/script>/.exec(page);
  if (!tag || tag[1] !== `${up}assets/js/`) err(`${d.folder}index.html: must load ${up}assets/js/design.js in <head>`);
  else {
    if (!tag[2].includes(`data-here="${d.value}"`)) err(`${d.folder}index.html: design.js needs data-here="${d.value}"`);
    if (!tag[2].includes(`data-root="${root}"`)) err(`${d.folder}index.html: design.js needs data-root="${root}"`);
    if (page.indexOf('designs.js?v=') > tag.index) err(`${d.folder}index.html: load designs.js before design.js`);
  }
  if (!page.includes('data-design-switch')) err(`${d.folder}index.html: needs a <div class="design-switch" data-design-switch></div> for the Design switch`);
  if (!page.includes(`${up}assets/css/design-switch.css?v=`)) err(`${d.folder}index.html: must link ${up}assets/css/design-switch.css`);
}

// --- cache-busting strings ---
for (const file of await cacheBustedFiles()) {
  for (const [, v] of (await readText(file)).matchAll(CACHE_BUST_RE)) {
    if (v !== meta.version) err(`${file}: ?v=${v} does not match version ${meta.version} (run the release script)`);
  }
}

// --- content ---
const index = await readJSON('content/index.json');
const lessonIds = new Set();
const scenarioIds = new Set();
const requireFields = (obj, fields, where) => {
  for (const f of fields) {
    const v = obj[f];
    if (v == null || v === '' || (Array.isArray(v) && !v.length)) err(`${where}: missing "${f}"`);
  }
};
const checkSince = (since, where) => {
  if (!SEMVER_RE.test(since || '')) return err(`${where}: "since" must be a version like 1.2.0`);
  if (compareVersions(since, meta.version) <= 0) return;
  // Content waiting for the next release: allowed only if it targets a version you could release next.
  const candidates = nextVersion ? [nextVersion] : ['patch', 'minor', 'major'].map(l => bumpVersion(meta.version, l));
  if (!unreleasedHasEntries) {
    err(`${where}: since ${since} is newer than ${meta.version}, but [Unreleased] in CHANGELOG.md is empty. Describe the change there.`);
  } else if (!candidates.includes(since)) {
    err(`${where}: since ${since} should be ${candidates.join(' or ')} (the version this content will ship in)`);
  } else {
    pending.add(since);
  }
};
const pending = new Set();

let lessonCount = 0;
for (const moduleId of index.modules) {
  const file = `content/modules/${moduleId}.json`;
  let mod;
  try { mod = await readJSON(file); } catch (e) { err(`${file}: ${e.message}`); continue; }

  if (mod.id !== moduleId) err(`${file}: id "${mod.id}" must match its file name / index entry "${moduleId}"`);
  requireFields(mod, ['title', 'icon', 'description', 'lessons'], file);
  checkSince(mod.since, file);
  if (mod.infographic) {
    const { title = mod.title, highlight, scene } = mod.infographic;
    if (scene && !sceneNames.includes(scene)) err(`${file}: infographic.scene "${scene}" is not one of: ${sceneNames.join(', ')}`);
    if (highlight && !title.toLowerCase().includes(highlight.toLowerCase())) {
      err(`${file}: infographic.highlight "${highlight}" does not appear in its title "${title}"`);
    }
  }

  for (const [i, lesson] of (mod.lessons || []).entries()) {
    const where = `${file} lesson #${i + 1} (${lesson.id || '?'})`;
    requireFields(lesson, ['id', 'title', 'summary', 'why', 'try', 'action'], where);
    checkSince(lesson.since, where);
    if (lessonIds.has(lesson.id)) err(`${where}: duplicate lesson id`);
    if (lesson.id && !/^[a-z0-9-]+$/.test(lesson.id)) err(`${where}: id must be lowercase letters, digits and dashes`);
    lessonIds.add(lesson.id);
    if (lesson.highlight) {
      const titleWords = highlightSet(lesson.title);
      for (const w of highlightSet(lesson.highlight)) if (!titleWords.has(w)) err(`${where}: highlight word "${w}" is not in the title`);
    }
    const art = lesson.art || {};
    const allowed = { scene: lessonSceneNames, icon: iconNames, icon2: iconNames, theme: themeNames, layout: LAYOUTS };
    for (const [key, names] of Object.entries(allowed)) {
      if (art[key] && !names.includes(art[key])) err(`${where}: art.${key} "${art[key]}" must be one of: ${names.join(', ')}`);
    }
    lessonCount++;
  }

  for (const sc of mod.scenarios || []) {
    const where = `${file} scenario ${sc.id || '?'}`;
    requireFields(sc, ['id', 'prompt', 'options'], where);
    if (scenarioIds.has(sc.id)) err(`${where}: duplicate scenario id`);
    scenarioIds.add(sc.id);
    const correct = (sc.options || []).filter(o => o.correct).length;
    if (correct !== 1) err(`${where}: needs exactly one option with "correct": true (found ${correct})`);
    (sc.options || []).forEach((o, j) => requireFields(o, ['text', 'feedback'], `${where} option ${j + 1}`));
  }
}

// --- report ---
if (errors.length) {
  for (const e of errors) console.error(`✗ ${e}`);
  console.error(`\n${errors.length} problem(s) found.`);
  process.exit(1);
}
const pendingNote = pending.size ? ` (includes content pending release as v${[...pending].join(', v')})` : '';
console.log(`✓ v${meta.version}: ${index.modules.length} modules, ${lessonCount} lessons, ${scenarioIds.size} scenarios, ${designs.list.length} designs (default ${designs.DEFAULT})${pendingNote}. All good.`);
