// ?v= query strings are rewritten by scripts/release.mjs so module caches bust on each release.
import { html, raw, render, withPlaceholders } from './html.js?v=1.44.1';
import { renderMarkdown } from './markdown.js?v=1.44.1';
import { compareVersions } from './semver.js?v=1.44.1';
import { renderInfographic, renderLessonInfographic, canvasToBlob, hitTest } from './infographic.js?v=1.44.1';
import { drawScene, drawLessonScene, lessonArt, moduleSceneName, THEMES, themeNames } from './illustrations.js?v=1.44.1';
import { enhance, transition, confetti, initGlobalMotion, motionOK, toast } from './motion.js?v=1.44.1';
import { initTheme, openPalette, paletteIsOpen } from './ui.js?v=1.44.1';
import { XP_PER_LESSON, XP_PER_SCENARIO, BADGES, earnedBadges, levelInfo, maxXP, xpFor } from './game.js?v=1.44.1';

const STORAGE_KEY = 'ascendant';
const main = document.getElementById('main');

const state = {
  version: '',
  released: '',
  modules: [],
  lessons: [],          // flat list, in display order
  lessonById: new Map(),
  moduleById: new Map(),
  store: loadStore(),
  answers: {},          // scenarioId -> chosen option index (this visit only)
};

// ---------- Persistence ----------

function loadStore() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    return { practiced: {}, saved: {}, solved: {}, badges: {}, konami: false, lastSeenVersion: null, ...data };
  } catch {
    return { practiced: {}, saved: {}, solved: {}, badges: {}, konami: false, lastSeenVersion: null };
  }
}

// The new design (new/) shares this record and adds fields such as field notes; they are kept as they are.
function saveStore() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.store));
  } catch (err) {
    console.error(err);
    toast('Could not save progress. This browser may be blocking storage.', 'ℹ️');
  }
}

// Consecutive days (ending today or yesterday) on which at least one lesson was practiced.
function learningStreak() {
  const days = new Set(Object.values(state.store.practiced)
    .map(v => new Date(v)).filter(d => !isNaN(d)).map(d => d.toLocaleDateString('en-CA')));
  const day = new Date();
  if (!days.has(day.toLocaleDateString('en-CA'))) day.setDate(day.getDate() - 1);   // today isn't over yet
  let streak = 0;
  while (days.has(day.toLocaleDateString('en-CA'))) { streak++; day.setDate(day.getDate() - 1); }
  return streak;
}

const MILESTONES = {
  1: 'First lesson practiced. A great start!',
  10: '10 lessons practiced. You are building a habit!',
  25: '25 lessons practiced. Quarter of the way there, and then some!',
  50: '50 lessons practiced. That is serious commitment!',
};

const isPracticed = id => Boolean(state.store.practiced[id]);
const isSaved = id => Boolean(state.store.saved[id]);

// A lesson is "new" if it shipped in a version after the one this visitor last acknowledged.
function isNew(item) {
  const seen = state.store.lastSeenVersion;
  return Boolean(seen && item.since && compareVersions(item.since, seen) > 0);
}

function acknowledgeVersion() {
  if (state.store.lastSeenVersion !== state.version) {
    state.store.lastSeenVersion = state.version;
    saveStore();
  }
}

// ---------- Data loading ----------

async function fetchJSON(path, bust = state.version) {
  const url = bust ? `${path}?v=${encodeURIComponent(bust)}` : path;
  const res = await fetch(url, { cache: bust ? 'default' : 'no-store' });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

async function loadContent() {
  // version.json is always fetched fresh; everything else is cache-busted by version.
  const meta = await fetchJSON('version.json', null);
  state.version = meta.version;
  state.released = meta.released;

  const index = await fetchJSON('content/index.json');
  state.modules = await Promise.all(
    index.modules.map(id => fetchJSON(`content/modules/${id}.json`))
  );

  for (const mod of state.modules) {
    state.moduleById.set(mod.id, mod);
    mod.lessons.forEach((lesson, i) => {
      lesson.moduleId = mod.id;
      lesson.index = i;
      state.lessons.push(lesson);
      state.lessonById.set(lesson.id, lesson);
    });
  }

  // First visit: nothing is "new" to this person yet.
  if (!state.store.lastSeenVersion) acknowledgeVersion();
}

// ---------- Shared view pieces ----------

function progressBar(done, total) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return html`
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}" aria-label="Lessons practiced">
      <span style="width:0" data-width="${pct}%"></span>
    </div>
    <div class="progress-label">${done} of ${total} lessons practiced</div>`;
}

// Small illustrated medallion; painted after render by renderArt().
// `vt` names the element for shared-element page transitions (same name = morph between pages).
function artCanvas(key, size, className = '', vt = '') {
  return html`<canvas class="art ${className}" data-art="${key}" data-size="${size}" ${raw(vt ? `data-vt="${vt}"` : '')} style="width:${size}px;height:${size}px" aria-hidden="true"></canvas>`;
}

// Circular progress ring; the stroke animates in when revealed.
function ring(pct, label, { size = 132, sub = '' } = {}) {
  return html`
    <div class="ring-wrap" style="--size:${size}px">
      <svg class="ring" viewBox="0 0 120 120" aria-hidden="true">
        <circle class="ring-bg" cx="60" cy="60" r="52"></circle>
        <circle class="ring-fg" cx="60" cy="60" r="52" pathLength="100" style="stroke-dashoffset:100" data-ring="${100 - pct}"></circle>
      </svg>
      <span class="ring-label"><strong data-count="${pct}">${pct}</strong><small>%</small>${sub ? html`<em>${sub}</em>` : ''}</span>
      <span class="sr-only">${label}</span>
    </div>`;
}

// Illustrated header used by the list-style pages (infographics, my lessons, changelog).
function pageHero({ eyebrow, title, lead, art, accent = 'var(--accent)', extra = '' }) {
  return html`
    <header class="page-hero rise" style="--accent-local:${accent}">
      <div class="page-hero-copy">
        <p class="eyebrow">${eyebrow}</p>
        <h1>${title}</h1>
        ${lead ? html`<p class="lead">${lead}</p>` : ''}
        ${extra}
      </div>
      ${art}
    </header>`;
}

function renderArt(canvas) {
  const [kind, id] = canvas.dataset.art.split(':');
  const d = Number(canvas.dataset.size) * 2;
  canvas.width = canvas.height = d;
  const ctx = canvas.getContext('2d');
  const opts = { ring: false, shadow: false, vignette: false };
  if (kind === 'lesson') {
    const lesson = state.lessonById.get(id);
    drawLessonScene(ctx, lesson, state.lessons.indexOf(lesson), d / 2, d / 2, d, opts);
  } else {
    drawScene(ctx, moduleSceneName(state.moduleById.get(id)), d / 2, d / 2, d, opts);
  }
}

const moduleAccent = mod => THEMES[themeNames[state.modules.indexOf(mod) % themeNames.length]].accent;
const lessonAccent = lesson => THEMES[lessonArt(lesson, state.lessons.indexOf(lesson)).theme].accent;

function sectionHead(title, id, extra = '') {
  return html`<div class="section-head"><h2 id="${id}">${title}</h2><span class="ornament" aria-hidden="true"></span>${extra}</div>`;
}

// The first lesson not yet practiced (in order), for "Continue learning".
function nextLesson() {
  return state.lessons.find(l => !isPracticed(l.id)) || state.lessons[0];
}

function lessonRow(lesson, { showModule = false } = {}) {
  const mod = state.moduleById.get(lesson.moduleId);
  const done = isPracticed(lesson.id);
  return html`
    <li>
      <a class="card lesson-row" href="#/lesson/${lesson.id}" style="--accent-local:${lessonAccent(lesson)}">
        <span class="lesson-art">
          ${artCanvas(`lesson:${lesson.id}`, 64, '', `art-lesson-${lesson.id}`)}
          <span class="lesson-num ${done ? 'done' : ''}" aria-hidden="true">${done ? '✓' : lesson.index + 1}</span>
        </span>
        <div>
          ${showModule ? html`<span class="module-name">${mod.icon} ${mod.title}</span>` : ''}
          <h3 data-vt="title-lesson-${lesson.id}">${lesson.title} ${isNew(lesson) ? html`<span class="badge badge-new">New</span>` : ''}
            ${done ? html`<span class="sr-only">(practiced)</span>` : ''}</h3>
          <p>${lesson.summary}</p>
        </div>
      </a>
    </li>`;
}

// Each script is a button: click to copy it, then paste it into a real message.
function scripts(list) {
  return html`<div class="scripts">${list.map(s => html`
    <button type="button" class="script" data-action="copy-script" data-text="${s}" title="Click to copy">
      ${withPlaceholders(s)}<span class="copy-hint" aria-hidden="true">Copy</span>
    </button>`)}</div>`;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Fallback for browsers or contexts without the async clipboard API.
    const area = Object.assign(document.createElement('textarea'), { value: text });
    area.style.cssText = 'position:fixed;opacity:0';
    document.body.append(area);
    area.select();
    document.execCommand('copy');
    area.remove();
  }
}

// Rough reading time, at ~180 words a minute for short, practical text.
function readingMinutes(lesson) {
  const words = [lesson.summary, lesson.why, ...lesson.try, lesson.action].join(' ').split(/\s+/).length;
  return Math.max(1, Math.round(words / 180));
}

// ---------- Topics (tags) ----------

const prettyTag = tag => tag.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());

function tagCounts() {
  const counts = new Map();
  for (const lesson of state.lessons) for (const t of lesson.tags || []) counts.set(t, (counts.get(t) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function viewTag(tag) {
  const lessons = state.lessons.filter(l => (l.tags || []).includes(tag));
  if (!lessons.length) return viewNotFound();
  const moduleCount = new Set(lessons.map(l => l.moduleId)).size;
  return html`
    <nav class="breadcrumb" aria-label="Breadcrumb"><a href="#/">Learn</a> / Topics / ${prettyTag(tag)}</nav>
    <div class="stack">
      ${pageHero({
        eyebrow: '🏷️ Topic',
        title: prettyTag(tag),
        lead: `${lessons.length} lessons across ${moduleCount} module${moduleCount === 1 ? '' : 's'} touch on this.`,
        art: artCanvas(`module:${lessons[0].moduleId}`, 160, 'page-hero-art'),
      })}
      <ul class="lesson-list">${lessons.map(l => lessonRow(l, { showModule: true }))}</ul>
      <nav class="chips" aria-label="Other topics">
        ${tagCounts().filter(([t]) => t !== tag).slice(0, 10).map(([t]) => html`<a href="#/tag/${t}">#${t}</a>`)}
      </nav>
    </div>`;
}

function updateBanner() {
  const seen = state.store.lastSeenVersion;
  if (!seen || seen === state.version) return '';
  return html`
    <div class="banner" role="status">
      <span>✨ <strong>Updated to v${state.version}</strong> (you last visited on v${seen}). New lessons are marked <span class="badge badge-new">New</span>.</span>
      <span class="btn-row">
        <a class="btn" href="#/changelog">See what's new</a>
        <button type="button" data-action="dismiss-banner" aria-label="Dismiss">✕</button>
      </span>
    </div>`;
}

// Deterministic "tip of the day": same lesson for everyone on a given date.
function tipOfTheDay() {
  const today = new Date().toLocaleDateString('en-CA'); // local YYYY-MM-DD
  let hash = 0;
  for (const ch of today) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return state.lessons[hash % state.lessons.length];
}

// ---------- Views ----------

function streakChip() {
  const n = learningStreak();
  return html`
    <div class="streak ${n ? 'on' : ''}" title="${n ? 'Days in a row with a practiced lesson' : 'Practice a lesson today to start a streak'}">
      <span class="flame" aria-hidden="true">🔥</span>
      <span><strong data-count="${n}">${n}</strong> day streak</span>
    </div>`;
}

function viewHome() {
  const tip = tipOfTheDay();
  const tipModule = state.moduleById.get(tip.moduleId);
  const practicedCount = state.lessons.filter(l => isPracticed(l.id)).length;
  const next = nextLesson();
  const heroModule = state.moduleById.get(tip.moduleId);
  const scenarioCount = state.modules.reduce((n, m) => n + (m.scenarios?.length || 0), 0);

  return html`
    ${updateBanner()}
    <div class="stack">
      <section class="hero-band rise">
        <div class="hero-copy">
          <p class="eyebrow">Ascendant · v${state.version} · Practical career growth</p>
          <h1 class="words"><span class="word" style="--i:0">Lead</span> <span class="word swash" style="--i:1">before</span> <span class="word" style="--i:2">you're</span> <span class="word" style="--i:3">asked.</span></h1>
          <p class="lead">Short, practical lessons with the exact words to try, one small action for this week, and a shareable infographic for every idea.</p>
          <div class="btn-row">
            <a class="btn btn-primary btn-lg magnetic" href="#/lesson/${next.id}">${practicedCount ? 'Continue learning' : 'Start learning'} →</a>
            <a class="btn btn-ghost btn-lg" href="#/infographics">🖼️ Browse infographics</a>
            <button type="button" class="btn btn-ghost btn-lg" data-action="surprise">🎲 Surprise me</button>
          </div>
          <ul class="stats" aria-label="What's inside">
            <li><strong data-count="${state.modules.length}">${state.modules.length}</strong> modules</li>
            <li><strong data-count="${state.lessons.length}">${state.lessons.length}</strong> lessons</li>
            <li><strong data-count="${scenarioCount}">${scenarioCount}</strong> practice scenarios</li>
          </ul>
        </div>
        <div class="hero-art" aria-hidden="true">
          <span class="hero-ring"></span>
          ${artCanvas(`module:${heroModule.id}`, 300, 'hero-medallion show')}
          ${artCanvas(`module:${heroModule.id}`, 300, 'hero-medallion')}
          <a class="hero-caption" href="#/module/${heroModule.id}">${heroModule.icon} ${heroModule.title}</a>
          <span class="float-chip c1">💬 Try saying…</span>
          <span class="float-chip c2">✅ Do this week</span>
          <span class="float-chip c3">⭐ Get noticed</span>
        </div>
      </section>

      <div class="marquee" aria-hidden="true">
        <div class="marquee-track">
          ${[...state.modules, ...state.modules].map(m => html`<span style="--accent-local:${moduleAccent(m)}">${m.icon} ${m.title}</span>`)}
        </div>
      </div>

      <section class="card progress-card"  aria-label="Your progress">
        <div>
          <p class="eyebrow">Your progress</p>
          ${progressBar(practicedCount, state.lessons.length)}
        </div>
        ${streakChip()}
        <a class="btn" href="#/saved">My lessons →</a>
      </section>

      ${levelCard()}

      <section class="card tip" style="--accent-local:${lessonAccent(tip)}" aria-labelledby="tip-title">
        <a class="tip-art" href="#/lesson/${tip.id}" tabindex="-1">${artCanvas(`lesson:${tip.id}`, 150)}</a>
        <div>
          <p class="eyebrow">☀️ Tip of the day · ${tipModule.icon} ${tipModule.title}</p>
          <h2 id="tip-title">${tip.title}</h2>
          <p class="lead">${tip.summary}</p>
          ${scripts(tip.try.slice(0, 1))}
          <p style="margin-top:16px"><a class="btn btn-primary" href="#/lesson/${tip.id}">Open lesson →</a></p>
        </div>
      </section>

      <section class="search"  aria-label="Search lessons">
        <input type="search" id="search" placeholder="🔍  Search lessons, e.g. feedback, presenting, bad news…" autocomplete="off">
        <ul class="lesson-list" id="search-results" style="margin-top:12px"></ul>
      </section>

      <section aria-labelledby="topics-title">
        ${sectionHead('Browse by topic', 'topics-title')}
        <div class="topics">
          ${tagCounts().slice(0, 14).map(([t, n]) => html`<a class="topic" href="#/tag/${t}">#${t} <span>${n}</span></a>`)}
        </div>
      </section>

      <section aria-labelledby="modules-title">
        ${sectionHead('Modules', 'modules-title')}
        <div class="grid module-grid">
          ${state.modules.map((mod, i) => {
            const done = mod.lessons.filter(l => isPracticed(l.id)).length;
            const pct = Math.round((done / mod.lessons.length) * 100);
            const hasNew = mod.lessons.some(isNew);
            return html`
              <a class="card module-card" style="--accent-local:${moduleAccent(mod)}" href="#/module/${mod.id}">
                <span class="module-card-art">${artCanvas(`module:${mod.id}`, 116, '', `art-module-${mod.id}`)}</span>
                <span class="module-kicker">Module ${i + 1} · ${mod.icon}</span>
                <h3 data-vt="title-module-${mod.id}">${mod.title} ${hasNew ? html`<span class="badge badge-new">New</span>` : ''}</h3>
                <p>${mod.description}</p>
                <span class="mini-progress" aria-hidden="true"><span style="width:0" data-width="${pct}%"></span></span>
                <span class="meta">${mod.lessons.length} lessons · ${mod.scenarios?.length || 0} scenarios · ${done} practiced</span>
              </a>`;
          })}
        </div>
      </section>
    </div>`;
}

function searchLessons(query) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return state.lessons.filter(lesson => {
    const haystack = [lesson.title, lesson.summary, lesson.why, lesson.action, ...lesson.try, ...(lesson.tags || [])]
      .join(' ').toLowerCase();
    return terms.every(t => haystack.includes(t));
  });
}

function bindSearch() {
  const input = document.getElementById('search');
  const results = document.getElementById('search-results');
  if (!input) return;
  input.addEventListener('input', () => {
    const q = input.value.trim();
    if (!q) { results.innerHTML = ''; return; }
    const found = searchLessons(q);
    render(results, found.length
      ? html`${found.map(l => lessonRow(l, { showModule: true }))}`
      : html`<li class="muted">No lessons match “${q}”.</li>`);
    results.querySelectorAll('canvas[data-art]').forEach(renderArt);
    enhance(results);
  });
}

const MODULE_TABS = [
  ['infographic', '🖼️ Infographic'],
  ['lessons', '📚 Lessons'],
  ['practice', '🎯 Practice'],
];

function viewModule(id, tab = 'infographic') {
  const mod = state.moduleById.get(id);
  if (!mod) return viewNotFound();
  const done = mod.lessons.filter(l => isPracticed(l.id)).length;
  const tabs = MODULE_TABS.filter(([key]) => key !== 'practice' || mod.scenarios?.length);
  const count = { lessons: mod.lessons.length, practice: mod.scenarios?.length };

  return html`
    <nav class="breadcrumb" aria-label="Breadcrumb"><a href="#/">Learn</a> / ${mod.title}</nav>
    <div class="stack">
      <header class="page-hero rise" style="--accent-local:${moduleAccent(mod)}">
        <div class="page-hero-copy">
        <p class="eyebrow">${mod.icon} Module ${state.modules.indexOf(mod) + 1} of ${state.modules.length}
          ${mod.lessons.some(isNew) ? html`<span class="badge badge-new">New</span>` : ''}</p>
        <h1 data-vt="title-module-${mod.id}">${mod.title}</h1>
        <p class="lead">${mod.description}</p>
        ${mod.credit ? html`<p class="muted"><small>${mod.credit.url
          ? html`<a href="${mod.credit.url}" target="_blank" rel="noopener">${mod.credit.text}</a>`
          : mod.credit.text}</small></p>` : ''}
        ${progressBar(done, mod.lessons.length)}
        </div>
        ${artCanvas(`module:${mod.id}`, 180, 'page-hero-art', `art-module-${mod.id}`)}
      </header>

      <nav class="tabs rise" style="--d:1" aria-label="Module views">
        ${tabs.map(([key, label]) => html`
          <a href="#/module/${mod.id}${key === 'infographic' ? '' : '/' + key}" ${raw(key === tab ? 'aria-current="page"' : '')}>
            ${label}${count[key] ? html` <span class="tab-count">${count[key]}</span>` : ''}
          </a>`)}
      </nav>

      ${tab === 'lessons' ? html`<ol class="lesson-list">${mod.lessons.map(l => lessonRow(l))}</ol>` : ''}
      ${tab === 'practice' ? html`
        <section aria-labelledby="practice-title">
          <div class="section-head"><h2 id="practice-title">What would you do?</h2><span class="ornament" aria-hidden="true"></span></div>
          ${scoreCard(mod)}
          <div class="stack" style="margin-top:20px">${(mod.scenarios || []).map(scenarioCard)}</div>
        </section>` : ''}
      ${tab === 'infographic' ? infographicPanel(mod) : ''}

      ${moduleNav(mod)}
      <p class="kbd-hint">Tip: use ← and → keys to move between modules.</p>
    </div>`;
}

function moduleNeighbors(mod) {
  const i = state.modules.indexOf(mod);
  return { prev: state.modules[i - 1], next: state.modules[i + 1] };
}

function moduleNavCard(mod, dir) {
  const done = mod.lessons.filter(l => isPracticed(l.id)).length;
  return html`
    <a class="card module-nav-card ${dir}" href="#/module/${mod.id}" data-pager="${dir}">
      <span class="eyebrow">${dir === 'prev' ? '← Previous module' : 'Next module →'}</span>
      <span class="module-nav-title">${mod.icon} ${mod.title}
        ${mod.lessons.some(isNew) ? html`<span class="badge badge-new">New</span>` : ''}</span>
      <span class="meta">${mod.lessons.length} lessons · ${done} practiced</span>
    </a>`;
}

function moduleNav(mod) {
  const { prev, next } = moduleNeighbors(mod);
  return html`
    <nav class="module-nav" aria-label="Module navigation">
      ${prev ? moduleNavCard(prev, 'prev') : html`<span></span>`}
      ${next
        ? moduleNavCard(next, 'next')
        : html`<a class="card module-nav-card next" href="#/" data-pager="next">
            <span class="eyebrow">You've reached the last module 🎉</span>
            <span class="module-nav-title">Back to all modules →</span>
            <span class="meta">Pick a module to review, or check your progress in My lessons.</span>
          </a>`}
    </nav>`;
}

function posterToolbar(key, hint) {
  const canCopy = Boolean(window.ClipboardItem && navigator.clipboard?.write);
  return html`
    <div class="btn-row">
      <button type="button" class="btn btn-primary" data-action="download-infographic" data-id="${key}">⬇ Download PNG</button>
      ${canCopy ? html`<button type="button" class="btn" data-action="copy-infographic" data-id="${key}">📋 Copy image</button>` : ''}
      ${hint ? html`<span class="muted hint">${hint}</span>` : ''}
    </div>`;
}

function infographicPanel(mod) {
  return html`
    <section class="stack" aria-label="Infographic">
      ${posterToolbar(`module:${mod.id}`, 'Tip: click any tip on the poster to open that lesson.')}
      ${posterCanvas(`module:${mod.id}`, 'full card')}
      <nav class="chips" aria-label="Lessons in this infographic">
        ${mod.lessons.map((l, i) => html`
          <a href="#/lesson/${l.id}" class="${isPracticed(l.id) ? 'done' : ''}" title="${l.title}">${i + 1}. ${l.title}</a>`)}
      </nav>
    </section>`;
}

function scenarioCard(sc) {
  return html`
    <div class="card scenario" data-scenario="${sc.id}">
      <fieldset>
        <legend>${sc.prompt}</legend>
        <div class="options">
          ${sc.options.map((opt, i) => html`
            <button type="button" class="option" data-action="answer" data-scenario="${sc.id}" data-option="${i}">
              ${opt.text}
            </button>`)}
        </div>
      </fieldset>
    </div>`;
}

function scoreCard(mod) {
  const total = mod.scenarios?.length || 0;
  const answered = (mod.scenarios || []).filter(sc => state.answers[sc.id] != null);
  const correct = answered.filter(sc => sc.options[state.answers[sc.id]]?.correct).length;
  const pct = total ? Math.round((answered.length / total) * 100) : 0;
  const done = total && answered.length === total;
  return html`
    <div class="card score-card ${done ? 'complete' : ''}" data-score="${mod.id}">
      ${ring(pct, `${answered.length} of ${total} answered`, { size: 96, sub: 'done' })}
      <div>
        <p class="eyebrow">Your practice score</p>
        <h3 class="score-text">${done
          ? (correct === total ? `Perfect! ${correct} of ${total} best answers 🎉` : `${correct} of ${total} best answers. Nice work!`)
          : `${answered.length} of ${total} answered · ${correct} best answer${correct === 1 ? '' : 's'}`}</h3>
        <p class="muted">${done ? 'Try again to lock it in, or move on to the next module.' : 'Pick what you would do. You will see why after you answer.'}</p>
      </div>
      ${answered.length ? html`<button type="button" class="btn" data-action="reset-practice" data-id="${mod.id}">↺ Try again</button>` : ''}
    </div>`;
}

function paintAnswer(card, sc, optionIndex) {
  card.classList.add('answered');
  card.querySelectorAll('.option').forEach((btn, i) => {
    const opt = sc.options[i];
    btn.disabled = true;
    // Reveal the right answer plus feedback on the one they picked.
    if (opt.correct) btn.classList.add('correct');
    if (i === optionIndex && !opt.correct) btn.classList.add('wrong');
    if (i === optionIndex || opt.correct) {
      const label = opt.correct ? '✓ Best answer. ' : '✗ ';
      render(btn, html`${opt.text}<span class="feedback"><strong>${label}</strong>${opt.feedback}</span>`);
    }
  });
}

function answerScenario(scenarioId, optionIndex, button) {
  const mod = state.modules.find(m => (m.scenarios || []).some(s => s.id === scenarioId));
  const sc = mod?.scenarios.find(s => s.id === scenarioId);
  const card = main.querySelector(`.scenario[data-scenario="${CSS.escape(scenarioId)}"]`);
  if (!sc || !card) return;
  state.answers[scenarioId] = optionIndex;
  paintAnswer(card, sc, optionIndex);
  const right = sc.options[optionIndex].correct;
  if (right && !state.store.solved[scenarioId]) {
    const levelBefore = levelNow();
    state.store.solved[scenarioId] = true;
    saveStore();
    celebrateProgress(levelBefore);
  }
  if (right) confetti(button, 40);
  toast(right ? 'Best answer!' : 'Not quite. See why below.', right ? '🎯' : '💡');

  // Refresh the score card in place and celebrate a finished set.
  const score = main.querySelector(`[data-score="${CSS.escape(mod.id)}"]`);
  if (score) {
    score.outerHTML = String(scoreCard(mod));
    enhance(main);
  }
  if (mod.scenarios.every(s => state.answers[s.id] != null)) {
    setTimeout(() => confetti(null, 160), 350);
  }
}

// Re-apply answers given earlier in this visit (e.g. after switching tabs).
function restoreAnswers() {
  main.querySelectorAll('.scenario[data-scenario]').forEach(card => {
    const id = card.dataset.scenario;
    if (state.answers[id] == null) return;
    const sc = state.modules.flatMap(m => m.scenarios || []).find(s => s.id === id);
    paintAnswer(card, sc, state.answers[id]);
  });
}

function viewLesson(id, tab = 'infographic') {
  const lesson = state.lessonById.get(id);
  if (!lesson) return viewNotFound();
  const mod = state.moduleById.get(lesson.moduleId);
  const prev = mod.lessons[lesson.index - 1];
  const next = mod.lessons[lesson.index + 1];
  const practiced = isPracticed(id);
  const saved = isSaved(id);
  const suffix = tab === 'read' ? '/read' : '';

  const base = `#/lesson/${id}`;
  return html`
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a href="#/">Learn</a> / <a href="#/module/${mod.id}/lessons">${mod.title}</a>
    </nav>
    <article class="stack">
      <header class="page-hero rise" style="--accent-local:${lessonAccent(lesson)}">
        <div class="page-hero-copy">
        <p class="eyebrow">${mod.icon} Lesson ${lesson.index + 1} of ${mod.lessons.length} · ${readingMinutes(lesson)} min read
          ${isNew(lesson) ? html`<span class="badge badge-new">New</span>` : ''}
          ${practiced ? html`<span class="badge badge-done">Practiced</span>` : ''}</p>
        <h1 data-vt="title-lesson-${lesson.id}">${lesson.title}</h1>
        <p class="lead">${lesson.summary}</p>
        </div>
        ${artCanvas(`lesson:${id}`, 150, 'page-hero-art', `art-lesson-${id}`)}
      </header>

      <nav class="tabs rise" style="--d:1" aria-label="Lesson views">
        <a href="${base}" ${raw(tab === 'infographic' ? 'aria-current="page"' : '')}>🖼️ Infographic</a>
        <a href="${base}/read" ${raw(tab === 'read' ? 'aria-current="page"' : '')}>📖 Read</a>
      </nav>

      ${tab === 'infographic' ? html`
        <section class="stack" aria-label="Lesson infographic">
          ${posterToolbar(`lesson:${id}`, 'Share it with your team or save it for later.')}
          ${posterCanvas(`lesson:${id}`, 'full card')}
        </section>` : html`
        <section class="lesson-section">
          <h2>Why it matters</h2>
          <p>${lesson.why}</p>
        </section>

        <section class="lesson-section">
          <h2>Try saying</h2>
          ${scripts(lesson.try)}
        </section>

        <section class="action-box lesson-section">
          <h2>Do this week</h2>
          <p>${lesson.action}</p>
        </section>`}

      ${lesson.tags?.length ? html`<ul class="tags" aria-label="Tags">${lesson.tags.map(t => html`<li><a href="#/tag/${t}">#${t}</a></li>`)}</ul>` : ''}

      <div class="btn-row">
        <button type="button" class="btn btn-practice" data-action="toggle-practiced" data-id="${id}" aria-pressed="${practiced}">
          ${practiced ? '✓ Practiced' : 'Mark as practiced'}
        </button>
        <button type="button" class="btn btn-save" data-action="toggle-saved" data-id="${id}" aria-pressed="${saved}">
          ${saved ? '★ Saved' : '☆ Save for later'}
        </button>
        <button type="button" class="btn" data-action="copy-link">🔗 Copy link</button>
      </div>

      <nav class="pager" aria-label="Lesson navigation">
        ${prev ? html`<a class="btn" href="#/lesson/${prev.id}${suffix}" data-pager="prev">← ${prev.title}</a>` : html`<span></span>`}
        ${next
          ? html`<a class="btn btn-primary" href="#/lesson/${next.id}${suffix}" data-pager="next">${next.title} →</a>`
          : html`<a class="btn btn-primary" href="#/module/${mod.id}/practice" data-pager="next">Practice what you learned →</a>`}
      </nav>
      ${!next && moduleNeighbors(mod).next ? html`
        <p class="up-next">Finished this module? Up next:
          <a href="#/module/${moduleNeighbors(mod).next.id}">${moduleNeighbors(mod).next.icon} ${moduleNeighbors(mod).next.title} →</a></p>` : ''}
      <p class="kbd-hint">Tip: use ← and → keys to move between lessons.</p>
    </article>`;
}

function viewSaved() {
  const saved = state.lessons.filter(l => isSaved(l.id));
  const practiced = state.lessons.filter(l => isPracticed(l.id));
  const pct = Math.round((practiced.length / state.lessons.length) * 100);
  const section = (title, id, list, emptyText, emptyArt) => html`
    <section aria-labelledby="${id}">
      ${sectionHead(html`${title} <span class="muted">(${list.length})</span>`, id)}
      ${list.length
        ? html`<ul class="lesson-list">${list.map(l => lessonRow(l, { showModule: true }))}</ul>`
        : html`<div class="card empty">
            <span class="empty-art">${artCanvas(emptyArt, 110, 'float')}</span>
            <p>${emptyText}</p>
            <a class="btn btn-primary" href="#/lesson/${nextLesson().id}">Start a lesson →</a>
          </div>`}
    </section>`;

  return html`
    <div class="stack">
      ${pageHero({
        eyebrow: '📌 Your space',
        title: 'My lessons',
        lead: `${practiced.length} practiced · ${saved.length} saved · ${state.lessons.length - practiced.length} to go · Level ${levelNow().number} ${levelNow().name}`,
        art: ring(pct, `${pct}% of lessons practiced`, { size: 150, sub: 'practiced' }),
      })}
      ${badgesSection()}
      ${section('Saved for later', 'saved-title', saved, 'Nothing saved yet. Tap “Save for later” on any lesson.', 'module:communicating-up')}
      ${section('Practiced', 'practiced-title', practiced, 'Nothing practiced yet. Try one lesson this week.', 'module:owning-growth')}
      ${practiced.length || saved.length ? html`
        <p><button type="button" class="btn" data-action="reset-progress">Reset my progress</button></p>` : ''}
    </div>`;
}

async function viewChangelog() {
  const res = await fetch(`CHANGELOG.md?v=${encodeURIComponent(state.version)}`);
  const text = (res.ok ? await res.text() : '# Changelog\n\nCould not load the changelog.')
    .replace(/^## \[Unreleased\]\s*(?=^## )/m, ''); // hide the section while it's empty
  // Visiting the changelog counts as "I've seen what's new".
  acknowledgeVersion();
  const releases = parseReleases(text);
  const counts = releases.reduce((n, r) => n + r.total, 0);
  return html`
    <div class="stack">
      ${pageHero({
        eyebrow: `✨ v${state.version} · released ${state.released}`,
        title: 'What\u2019s new',
        lead: `${releases.length} releases, ${counts} changes. Newest first. Tap a release to open it.`,
        art: artCanvas('module:owning-growth', 160, 'page-hero-art'),
      })}
      <nav class="release-jump" aria-label="Jump to a release">
        ${releases.map((r, i) => html`<a href="#/changelog" data-jump="v-${r.version}" class="${i === 0 ? 'latest' : ''}">v${r.version}</a>`)}
        <button type="button" class="release-toggle" data-action="changelog-toggle">Expand all</button>
      </nav>
      <div class="release-list">
        ${releases.map((r, i) => html`
          <details class="card release" id="v-${r.version}" ${raw(i === 0 ? 'open' : '')}>
            <summary>
              <span class="rel-version">v${r.version}</span>
              <span class="rel-date">${r.date || ''}</span>
              ${i === 0 ? html`<span class="badge badge-new">Latest</span>` : ''}
              <span class="rel-counts">${r.groups.map(g => html`<span class="rel-count ${g.kind}">${g.label} ${g.items}</span>`)}</span>
              <span class="rel-chevron" aria-hidden="true">▾</span>
            </summary>
            <div class="markdown release-body">${raw(renderMarkdown(r.body))}</div>
          </details>`)}
      </div>
    </div>`;
}

// Splits CHANGELOG.md into releases, each with a count of bullets per section (Added, Changed, ...).
function parseReleases(text) {
  const releases = [];
  for (const block of text.split(/^(?=## \[)/m).slice(1)) {
    const head = /^## \[([^\]]+)\](?:\s*-\s*(\S+))?/.exec(block);
    if (!head || head[1] === 'Unreleased') continue;
    const body = block.slice(head[0].length).trim();
    const groups = [];
    let current = null;
    for (const line of body.split('\n')) {
      const h = /^### (\w+)/.exec(line);
      if (h) { current = { label: h[1], kind: h[1].toLowerCase(), items: 0 }; groups.push(current); }
      else if (current && /^\s*[-*]\s+\S/.test(line)) current.items++;
    }
    releases.push({
      version: head[1],
      date: head[2] || '',
      body,
      groups: groups.filter(g => g.items),
      total: groups.reduce((n, g) => n + g.items, 0),
    });
  }
  return releases;
}

function siteUrl() {
  return location.origin + location.pathname.replace(/index\.html$/, '');
}

function posterCanvas(key, className = '') {
  return html`<canvas class="infographic ${className}" data-poster="${key}" data-vt="poster-${key}"></canvas>`;
}

function viewInfographics() {
  return html`
    <div class="stack">
      ${pageHero({
        eyebrow: '🖼️ Share the ideas',
        title: 'Infographics',
        lead: `${state.modules.length} module posters and ${state.lessons.length} lesson posters. Download them, paste them into a chat, or print them for your team. Hover a poster to preview it.`,
        art: artCanvas('module:visibility', 160, 'page-hero-art'),
      })}
      <div class="grid infographic-grid">
        ${state.modules.map(mod => html`
          <a class="card module-card infographic-card" href="#/module/${mod.id}">
            ${posterCanvas(`module:${mod.id}`, 'thumb')}
            <h3>${mod.infographic?.title || mod.title} ${mod.lessons.some(isNew) ? html`<span class="badge badge-new">New</span>` : ''}</h3>
            <span class="meta">${mod.icon} ${mod.title}</span>
          </a>`)}
      </div>
    </div>`;
}

function renderPoster(canvas) {
  const [kind, id] = canvas.dataset.poster.split(':');
  // Thumbnails only need a fraction of the pixels of a full-size download.
  const opts = { version: state.version, siteUrl: siteUrl(), scale: canvas.classList.contains('thumb') ? 0.5 : 2 };
  if (kind === 'lesson') {
    const lesson = state.lessonById.get(id);
    renderLessonInfographic(canvas, { ...opts, lesson, index: state.lessons.indexOf(lesson), mod: state.moduleById.get(lesson.moduleId) });
  } else {
    renderInfographic(canvas, { ...opts, mod: state.moduleById.get(id) });
  }
}

function viewNotFound() {
  return html`
    <div class="card empty not-found">
      <span class="empty-art">${artCanvas('module:influence', 160, 'float')}</span>
      <p class="big-404" aria-hidden="true">404</p>
      <h1>This page wandered off</h1>
      <p>That page doesn't exist, but there's plenty to learn elsewhere.</p>
      <a class="btn btn-primary magnetic" href="#/">Take me home →</a>
    </div>`;
}

// ---------- XP, levels and achievements ----------

const totalScenarios = () => state.modules.reduce((n, m) => n + (m.scenarios?.length || 0), 0);

function gameStats() {
  const scenarioIds = new Set(state.modules.flatMap(m => (m.scenarios || []).map(sc => sc.id)));
  return {
    practiced: state.lessons.filter(l => isPracticed(l.id)).length,
    solved: Object.keys(state.store.solved).filter(id => scenarioIds.has(id)).length,
    streak: learningStreak(),
    modulesDone: state.modules.filter(m => m.lessons.every(l => isPracticed(l.id))).length,
    totalLessons: state.lessons.length,
    konami: Boolean(state.store.konami),
  };
}

const levelNow = () => levelInfo(xpFor(gameStats()), maxXP({ lessons: state.lessons.length, scenarios: totalScenarios() }));

// Records any newly earned badges. `silent` unlocks quietly (used on load for existing progress).
function checkBadges({ silent = false } = {}) {
  let changed = false;
  for (const id of earnedBadges(gameStats())) {
    if (state.store.badges[id]) continue;
    state.store.badges[id] = new Date().toISOString();
    changed = true;
    if (!silent) {
      const badge = BADGES.find(b => b.id === id);
      confetti(null, 120);
      toast(`Badge unlocked: ${badge.name}`, badge.icon);
    }
  }
  if (changed) saveStore();
}

// Call after XP changes: announces a level-up, then any new badges.
function celebrateProgress(levelBefore) {
  const lv = levelNow();
  if (lv.index > levelBefore.index) {
    confetti(null, 300);
    toast(`Level up! You're now a ${lv.name}`, lv.icon);
  }
  checkBadges();
}

function levelCard() {
  const lv = levelNow();
  return html`
    <section class="card level-card" aria-label="Your level">
      <div class="level-badge" aria-hidden="true"><span class="lb-icon">${lv.icon}</span><span class="lb-num">Lv ${lv.number}</span></div>
      <div class="level-body">
        <p class="eyebrow">Your level</p>
        <h3>${lv.name}</h3>
        <p class="muted">${lv.next
          ? html`<strong data-count="${lv.xp}">${lv.xp}</strong> XP · ${lv.toNext} XP to ${lv.next.name} ${lv.next.icon}`
          : html`<strong>${lv.xp}</strong> XP · Top level reached! 🚀`}</p>
        <div class="progress xp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${lv.pct}" aria-label="Progress to next level">
          <span style="width:0" data-width="${lv.pct}%"></span>
        </div>
        <p class="xp-hint">+${XP_PER_LESSON} XP per lesson · +${XP_PER_SCENARIO} XP per best answer</p>
      </div>
      <a class="btn" href="#/saved">Achievements →</a>
    </section>`;
}

function badgesSection() {
  const earned = state.store.badges;
  const unlocked = BADGES.filter(b => earned[b.id]).length;
  return html`
    <section aria-labelledby="badges-title">
      ${sectionHead(html`Achievements <span class="muted">(${unlocked}/${BADGES.length})</span>`, 'badges-title')}
      <ul class="badge-grid">
        ${BADGES.map(b => {
          const got = Boolean(earned[b.id]);
          const hidden = b.secret && !got;
          return html`
            <li class="badge-tile ${got ? 'unlocked' : 'locked'}" title="${got ? `Unlocked ${new Date(earned[b.id]).toLocaleDateString()}` : (hidden ? 'A secret' : b.desc)}">
              <span class="bt-icon" aria-hidden="true">${hidden ? '❔' : b.icon}</span>
              <strong>${hidden ? 'Secret' : b.name}</strong>
              <small>${hidden ? 'Hint: an old, famous cheat code' : b.desc}</small>
              <span class="sr-only">${got ? '(unlocked)' : '(locked)'}</span>
            </li>`;
        })}
      </ul>
    </section>`;
}

function surpriseLesson() {
  const unpracticed = state.lessons.filter(l => !isPracticed(l.id));
  const pool = unpracticed.length ? unpracticed : state.lessons;
  return pool[Math.floor(Math.random() * pool.length)];
}

// ---------- Floating lesson actions ----------

let stickyObserver = null;

// Keeps "Mark as practiced" and "Save" within reach once the real buttons scroll out of view.
function setupStickyActions() {
  stickyObserver?.disconnect();
  const practice = main.querySelector('[data-action="toggle-practiced"]');
  const row = practice?.closest('.btn-row');
  const lesson = practice && state.lessonById.get(practice.dataset.id);
  if (!row || !lesson) return;

  const practiced = isPracticed(lesson.id);
  const saved = isSaved(lesson.id);
  const bar = document.createElement('div');
  bar.className = 'sticky-actions';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Lesson actions');
  bar.innerHTML = String(html`
    <span class="sa-title">${lesson.title}</span>
    <button type="button" class="btn btn-practice" data-action="toggle-practiced" data-id="${lesson.id}" aria-pressed="${practiced}">
      ${practiced ? '✓ Practiced' : 'Mark as practiced'}
    </button>
    <button type="button" class="btn btn-save" data-action="toggle-saved" data-id="${lesson.id}" aria-pressed="${saved}">
      ${saved ? '★ Saved' : '☆ Save'}
    </button>`);
  main.append(bar);

  stickyObserver = new IntersectionObserver(([entry]) => bar.classList.toggle('show', !entry.isIntersecting));
  stickyObserver.observe(row);
}

// ---------- Quick search (Ctrl+K) ----------

function paletteItems() {
  const pages = [
    ['Home', '#/', '🏠', 'Learn'],
    ['Infographics', '#/infographics', '🖼️', 'Browse every poster'],
    ['My lessons', '#/saved', '📌', 'Saved and practiced'],
    ["What's new", '#/changelog', '✨', 'Changelog'],
  ].map(([title, href, icon, sub]) => ({ title, href, icon, sub: `Page · ${sub}`, featured: true }));
  const modules = state.modules.map(m => ({
    title: m.title, href: `#/module/${m.id}`, icon: m.icon, sub: `Module · ${m.lessons.length} lessons`, featured: true,
  }));
  const lessons = state.lessons.map(l => {
    const m = state.moduleById.get(l.moduleId);
    return { title: l.title, href: `#/lesson/${l.id}`, icon: m.icon, sub: `Lesson · ${m.title} · ${l.summary}` };
  });
  const topics = tagCounts().map(([t, n]) => ({ title: `#${t}`, href: `#/tag/${t}`, icon: '🏷️', sub: `Topic · ${n} lessons` }));
  const surprise = { title: 'Surprise me', href: `#/lesson/${surpriseLesson().id}`, icon: '🎲', sub: 'Page · Open a random lesson', featured: true };
  return [surprise, ...modules, ...pages, ...topics, ...lessons];
}

const showPalette = () => openPalette(paletteItems);

document.addEventListener('keydown', event => {
  const typing = event.target.closest?.('input, textarea, select');
  const combo = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
  if (combo || (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey)) {
    event.preventDefault();
    if (!paletteIsOpen()) showPalette();
  }
});

// ---------- Easter egg ----------

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let konamiPos = 0;

document.addEventListener('keydown', event => {
  if (event.target.closest?.('input, textarea, select')) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  konamiPos = key === KONAMI[konamiPos] ? konamiPos + 1 : (key === KONAMI[0] ? 1 : 0);
  if (konamiPos < KONAMI.length) return;
  konamiPos = 0;
  [0, 450, 900].forEach(delay => setTimeout(() => confetti(null, 300), delay));
  toast('Secret unlocked! You have excellent taste in keyboards.', '🕹️');
  state.store.konami = true;
  checkBadges();
  if (location.hash === '#/saved') route({ keepScroll: true });
});

// ---------- Hero illustration carousel ----------

let heroTimer = null;

function startHeroCycle() {
  clearInterval(heroTimer);
  const art = main.querySelector('.hero-art');
  if (!art || !motionOK()) return;
  const [a, b] = art.querySelectorAll('canvas.hero-medallion');
  const caption = art.querySelector('.hero-caption');
  let i = state.modules.findIndex(m => a.dataset.art === `module:${m.id}`);
  let front = a;
  heroTimer = setInterval(() => {
    if (!document.body.contains(art)) return clearInterval(heroTimer);
    i = (i + 1) % state.modules.length;
    const mod = state.modules[i];
    const back = front === a ? b : a;
    back.dataset.art = `module:${mod.id}`;
    renderArt(back);
    back.classList.add('show');
    front.classList.remove('show');
    front = back;
    caption.classList.remove('swap');
    void caption.offsetWidth;            // restart the caption animation
    caption.classList.add('swap');
    caption.href = `#/module/${mod.id}`;
    caption.textContent = `${mod.icon} ${mod.title}`;
  }, 3800);
}

// ---------- Router ----------

const routes = [
  [/^\/?$/, viewHome, 'home'],
  [/^\/module\/([\w-]+)(?:\/(lessons|practice))?$/, viewModule, 'home'],
  [/^\/lesson\/([\w-]+)(?:\/(read))?$/, (id, tab) => viewLesson(id, tab || 'infographic'), 'home'],
  [/^\/tag\/([\w-]+)$/, viewTag, 'home'],
  [/^\/saved$/, viewSaved, 'saved'],
  [/^\/changelog$/, viewChangelog, 'changelog'],
  [/^\/infographics$/, viewInfographics, 'infographics'],
  [/^\/infographic\/([\w-]+)$/, id => viewModule(id), 'home'],   // links from v1.1.0
];

async function route({ keepScroll = false } = {}) {
  const path = decodeURIComponent(location.hash.replace(/^#/, '')) || '/';
  const match = routes.find(([re]) => re.test(path));
  const [re, view, nav] = match || [null, viewNotFound, null];
  const params = re ? path.match(re).slice(1) : [];

  render(main, await view(...params));
  main.classList.toggle('no-anim', keepScroll);
  main.querySelectorAll('canvas[data-poster]').forEach(renderPoster);
  main.querySelectorAll('canvas[data-art]').forEach(renderArt);
  restoreAnswers();
  setupStickyActions();
  enhance(main, { instant: keepScroll });
  startHeroCycle();

  document.querySelectorAll('[data-nav]').forEach(a => {
    if (a.dataset.nav === nav) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  const h1 = main.querySelector('h1');
  // The home tab shows the version, so it's always clear which release you're looking at.
  document.title = path === '/' || path === ''
    ? `Ascendant v${state.version} · Lead before you’re asked`
    : h1 ? `${h1.textContent.trim()} · Ascendant` : 'Ascendant';
  if (!keepScroll) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  bindSearch();
}

// ---------- Events ----------

main.addEventListener('click', event => {
  const jump = event.target.closest('a[data-jump]');
  if (jump) {
    // Jump bar: open that release and scroll to it, without changing the page.
    event.preventDefault();
    const target = document.getElementById(jump.dataset.jump);
    if (target) {
      target.open = true;
      target.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: 'start' });
    }
    return;
  }
  if (event.target.matches('canvas.infographic.full')) {
    const lessonId = hitTest(event.target, event);
    if (lessonId) location.hash = `#/lesson/${lessonId}`;
    return;
  }
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const { action, id } = el.dataset;

  if (action === 'toggle-practiced') {
    const levelBefore = levelNow();
    if (isPracticed(id)) delete state.store.practiced[id];
    else {
      state.store.practiced[id] = new Date().toISOString();
      const done = state.lessons.filter(l => isPracticed(l.id)).length;
      const milestone = MILESTONES[done];
      if (done === state.lessons.length) {
        confetti(null, 240);
        toast(`You finished all ${done} lessons! 🎓`, '🏆');
      } else if (milestone) {
        confetti(el, 150);
        toast(milestone, '🏅');
      } else {
        confetti(el);
        toast(`Marked as practiced. +${XP_PER_LESSON} XP`, '🎉');
      }
    }
    saveStore();
    if (isPracticed(id)) celebrateProgress(levelBefore);
    route({ keepScroll: true });
  } else if (action === 'changelog-toggle') {
    const releases = [...main.querySelectorAll('details.release')];
    const open = releases.some(d => !d.open);
    releases.forEach(d => { d.open = open; });
    el.textContent = open ? 'Collapse all' : 'Expand all';
  } else if (action === 'surprise') {
    const pick = surpriseLesson();
    toast(`Here's one to try: ${pick.title}`, '🎲');
    location.hash = `#/lesson/${pick.id}`;
  } else if (action === 'toggle-saved') {
    if (isSaved(id)) {
      delete state.store.saved[id];
      toast('Removed from saved lessons', '☆');
    } else {
      state.store.saved[id] = true;
      toast('Saved for later', '★');
    }
    saveStore();
    route({ keepScroll: true });
  } else if (action === 'copy-script') {
    copyText(el.dataset.text);
    const hint = el.querySelector('.copy-hint');
    el.classList.add('copied');
    if (hint) hint.textContent = '✓ Copied';
    toast('Copied. Paste it into your message.', '📋');
    setTimeout(() => { el.classList.remove('copied'); if (hint) hint.textContent = 'Copy'; }, 1800);
  } else if (action === 'copy-link') {
    copyText(location.href);
    toast('Link copied', '🔗');
  } else if (action === 'answer') {
    answerScenario(el.dataset.scenario, Number(el.dataset.option), el);
  } else if (action === 'reset-practice') {
    for (const sc of state.moduleById.get(id).scenarios || []) delete state.answers[sc.id];
    route({ keepScroll: true });
  } else if (action === 'dismiss-banner') {
    acknowledgeVersion();
    el.closest('.banner')?.remove();
  } else if (action === 'download-infographic' || action === 'copy-infographic') {
    shareInfographic(action, id, el);
  } else if (action === 'reset-progress') {
    if (confirm('Clear all practiced and saved lessons in this browser?')) {
      state.store.practiced = {};
      state.store.saved = {};
      state.store.solved = {};
      state.store.badges = {};
      state.store.konami = false;
      saveStore();
      toast('Progress reset', '↺');
      route();
    }
  }
});

async function shareInfographic(action, id, button) {
  const canvas = main.querySelector(`canvas[data-poster="${CSS.escape(id)}"]`);
  const label = button.textContent;
  try {
    if (action === 'copy-infographic') {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': canvasToBlob(canvas) })]);
      button.textContent = '✓ Copied';
      toast('Infographic copied. Paste it anywhere.', '📋');
    } else {
      const url = URL.createObjectURL(await canvasToBlob(canvas));
      const a = Object.assign(document.createElement('a'), { href: url, download: `ascendant-${id.split(':')[1]}-v${state.version}.png` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      button.textContent = '✓ Downloaded';
      toast('Infographic downloaded', '⬇');
    }
  } catch (err) {
    console.error(err);
    button.textContent = 'Something went wrong';
  }
  setTimeout(() => { button.textContent = label; }, 2000);
}

main.addEventListener('mousemove', event => {
  if (event.target.matches('canvas.infographic.full')) {
    event.target.style.cursor = hitTest(event.target, event) ? 'pointer' : 'default';
  }
});

document.addEventListener('keydown', event => {
  if (paletteIsOpen() || konamiPos >= 4 || event.target.closest?.('input, textarea, select') || event.metaKey || event.ctrlKey || event.altKey) return;
  const dir = { ArrowLeft: 'prev', ArrowRight: 'next' }[event.key];
  const link = dir && main.querySelector(`[data-pager="${dir}"]`);
  if (link) location.hash = link.getAttribute('href');
});

window.addEventListener('hashchange', () => transition(() => route()));

// ---------- Boot ----------

(async function boot() {
  try {
    initGlobalMotion();
    initTheme(document.getElementById('theme-toggle'));
    document.getElementById('open-palette').addEventListener('click', showPalette);
    document.getElementById('open-palette-mobile')?.addEventListener('click', showPalette);
    await loadContent();
    checkBadges({ silent: true });
    document.getElementById('footer-version').textContent = `v${state.version}`;
    await route();
  } catch (err) {
    console.error(err);
    const hint = location.protocol === 'file:'
      ? html`<p>This app must be served over HTTP. Run <code>npm run serve</code> and open <a href="http://localhost:8080">http://localhost:8080</a>.</p>`
      : html`<p class="muted">${err.message}</p>`;
    render(main, html`<div class="card empty"><h1>Couldn't load content</h1>${hint}</div>`);
  }
})();
