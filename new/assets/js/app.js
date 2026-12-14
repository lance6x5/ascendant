// ?v= query strings are rewritten by scripts/release.mjs so module caches bust on each release.
import { html, raw, render, withPlaceholders } from '../../../assets/js/html.js?v=1.44.1';
import { renderMarkdown } from '../../../assets/js/markdown.js?v=1.44.1';
import { compareVersions } from '../../../assets/js/semver.js?v=1.44.1';
import { renderInfographic, renderLessonInfographic, canvasToBlob, hitTest } from '../../../assets/js/infographic.js?v=1.44.1';
import { enhance, transition, celebrate, initGlobalMotion, motionOK, toast } from './motion.js?v=1.44.1';
import { initTheme, openPalette, paletteIsOpen } from './ui.js?v=1.44.1';
import { XP_PER_LESSON, XP_PER_SCENARIO, BADGES, earnedBadges, levelInfo, maxXP, xpFor } from './game.js?v=1.44.1';
import { icon } from './icons.js?v=1.44.1';
import { normalizeStore, serializeBackup, parseBackup } from '../../../assets/js/backup.js?v=1.44.1';

const STORAGE_KEY = 'ascendant';
// This design lives in new/; the lessons, version and changelog are shared with the classic design at the site root.
const SHARED = '../';
const main = document.getElementById('main');
const ic = (name, opts) => raw(icon(name, opts));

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
    return normalizeStore(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return normalizeStore(null);
  }
}

function saveStore() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.store));
  } catch (err) {
    console.error(err);
    toast('Could not save progress. This browser may be blocking storage.', 'info');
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
  1: 'First lesson logged. You have left the trailhead.',
  10: '10 lessons logged. The habit is forming.',
  25: '25 lessons logged. You are well above the tree line.',
  50: '50 lessons logged. That is serious altitude.',
};

const isPracticed = id => Boolean(state.store.practiced[id]);
const isSaved = id => Boolean(state.store.saved[id]);
const noteFor = id => state.store.notes[id]?.text || '';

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
  const meta = await fetchJSON(`${SHARED}version.json`, null);
  state.version = meta.version;
  state.released = meta.released;

  const index = await fetchJSON(`${SHARED}content/index.json`);
  state.modules = await Promise.all(
    index.modules.map(id => fetchJSON(`${SHARED}content/modules/${id}.json`))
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

// ---------- The expedition: camps, altitude, route ----------

const SUMMIT_M = 8000;
const formatM = m => `${Math.round(m).toLocaleString('en-US')} m`;
const campNumber = mod => state.modules.indexOf(mod) + 1;
// Camp 1 sits at 600 m and the last camp at 7,800 m, just below the 8,000 m summit.
const campAltitude = mod => {
  const n = Math.max(1, state.modules.length - 1);
  return Math.round((600 + (campNumber(mod) - 1) * (7200 / n)) / 10) * 10;
};
const practicedCount = () => state.lessons.filter(l => isPracticed(l.id)).length;
const altitude = () => (state.lessons.length ? Math.round((practicedCount() / state.lessons.length) * SUMMIT_M / 10) * 10 : 0);
const moduleDone = mod => mod.lessons.filter(l => isPracticed(l.id)).length;
const campStatus = mod => {
  const done = moduleDone(mod);
  return done === mod.lessons.length ? 'done' : done ? 'started' : 'todo';
};

// The first lesson not yet practiced (in order), for "Continue the climb".
function nextLesson() {
  return state.lessons.find(l => !isPracticed(l.id)) || state.lessons[0];
}

const fx = n => n.toFixed(1);

// Smooth curve through points (Catmull-Rom converted to cubic Béziers).
function smoothPath(pts) {
  let d = `M${fx(pts[0][0])} ${fx(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    d += `C${fx(p1[0] + (p2[0] - p0[0]) / 6)} ${fx(p1[1] + (p2[1] - p0[1]) / 6)} ${fx(p2[0] - (p3[0] - p1[0]) / 6)} ${fx(p2[1] - (p3[1] - p1[1]) / 6)} ${fx(p2[0])} ${fx(p2[1])}`;
  }
  return d;
}

// Mountain profile with the route climbing it: one tent per camp, the orange line drawn up to
// the visitor's altitude and a marker where they stand. Placed after render by placeRouteMarker().
const MAP = { w: 600, h: 420, base: 400, top: 44, summitX: 440, startX: 112 };
const altY = alt => MAP.base - (alt / SUMMIT_M) * (MAP.base - MAP.top);
const routeX = alt => {
  const t = alt / SUMMIT_M;
  return MAP.startX + t * (MAP.summitX - MAP.startX) + Math.sin(t * Math.PI * 4.5) * 56 * (1 - t);
};

function ridgePath() {
  // Left flank stays outside the route; small, fixed notches make it read as rock, not a triangle.
  const notch = [0, 14, 4, 18, 6, 12, 2, 16, 8, 10, 0];
  const left = notch.map((n, i) => {
    const t = i / (notch.length - 1);
    const y = MAP.base - t * (MAP.base - MAP.top);
    return [Math.max(0, t * MAP.summitX - n - 6), y];
  });
  left[left.length - 1] = [MAP.summitX, MAP.top];
  const right = [[470, 78], [492, 92], [516, 132], [548, 150], [574, 186], [600, 214], [600, MAP.base]];
  return 'M0 ' + MAP.base + ' ' + [...left, ...right].map(([x, y]) => `L${fx(x)} ${fx(y)}`).join(' ') + ' Z';
}

function routeMap({ compact = false } = {}) {
  const alt = altitude();
  const camps = state.modules.map(mod => ({ mod, alt: campAltitude(mod), status: campStatus(mod) }));
  const pts = [[MAP.startX, MAP.base], ...camps.map(c => [routeX(c.alt), altY(c.alt)]), [MAP.summitX, MAP.top]];
  const d = smoothPath(pts);
  const ridge = ridgePath();
  const done = camps.filter(c => c.status === 'done').length;
  const frac = alt / SUMMIT_M;
  // Strata every 400 m, gently waved, with a heavier index line every 2,000 m as on a printed map.
  const strata = [];
  for (let a = 400; a < SUMMIT_M; a += 400) {
    const y = altY(a);
    let d = `M0 ${fx(y)}`;
    for (let x = 0; x <= MAP.w; x += 40) d += ` L${x} ${fx(y + Math.sin(x / 70 + a / 900) * 5)}`;
    strata.push({ d, index: a % 2000 === 0 });
  }
  const label = `Route map. You are at ${formatM(alt)} of ${formatM(SUMMIT_M)}, with ${done} of ${camps.length} camps complete.`;
  return html`
    <svg class="route-map ${compact ? 'compact' : ''}" viewBox="0 0 ${MAP.w} ${MAP.h}" role="img" aria-label="${label}" data-frac="${frac}">
      <defs>
        <clipPath id="ridge-clip"><path d="${ridge}"></path></clipPath>
      </defs>
      <g class="rm-grid">
        ${[2000, 4000, 6000, 8000].map(a => html`
          <line x1="0" x2="${MAP.w}" y1="${fx(altY(a))}" y2="${fx(altY(a))}"></line>
          <text x="2" y="${fx(altY(a) - 6)}">${formatM(a)}</text>`)}
      </g>
      <path class="rm-ridge" d="${ridge}"></path>
      <g class="rm-contours" clip-path="url(#ridge-clip)">
        ${strata.map(s => html`<path class="${s.index ? 'index' : ''}" d="${s.d}"></path>`)}
      </g>
      <path class="rm-trail" d="${d}" pathLength="1000"></path>
      <path class="rm-route" d="${d}" pathLength="1000" style="stroke-dashoffset:1000" data-dash="${fx(1000 - frac * 1000)}"></path>
      <g class="rm-camps">
        ${camps.map(c => {
          const x = routeX(c.alt);
          const y = altY(c.alt);
          return html`<path class="camp ${c.status}" d="M${fx(x - 6)} ${fx(y + 5)}L${fx(x)} ${fx(y - 6)}L${fx(x + 6)} ${fx(y + 5)}Z"></path>`;
        })}
      </g>
      <g class="rm-summit">
        <path d="M${MAP.summitX} ${MAP.top}V${MAP.top - 30}"></path>
        <path class="rm-flag" d="M${MAP.summitX} ${MAP.top - 30}h18l-5 6 5 6h-18Z"></path>
      </g>
      <g class="rm-here" data-here>
        <circle r="13" class="rm-here-halo"></circle>
        <circle r="6.5" class="rm-here-dot"></circle>
      </g>
    </svg>`;
}

function placeRouteMarker(root = main) {
  root.querySelectorAll('svg.route-map').forEach(svg => {
    const path = svg.querySelector('.rm-trail');
    const here = svg.querySelector('[data-here]');
    if (!path || !here) return;
    const frac = Number(svg.dataset.frac) || 0;
    const p = path.getPointAtLength(path.getTotalLength() * frac);
    here.setAttribute('transform', `translate(${fx(p.x)} ${fx(p.y)})`);
  });
}

// ---------- Shared view pieces ----------

function progressBar(done, total, label = 'Lessons practiced') {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return html`
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}" aria-label="${label}">
      <span style="width:0" data-width="${pct}%"></span>
    </div>`;
}

function crumb(...parts) {
  return html`<nav class="breadcrumb" aria-label="Breadcrumb"><ol>${parts.map(([label, href]) => href
    ? html`<li><a href="${href}">${label}</a></li>`
    : html`<li><span aria-current="page">${label}</span></li>`)}</ol></nav>`;
}

function newBadge(show) {
  return show ? html` <span class="badge badge-new">New</span>` : '';
}

function lessonRow(lesson, { showModule = false, current = false } = {}) {
  const mod = state.moduleById.get(lesson.moduleId);
  const done = isPracticed(lesson.id);
  const hasNote = Boolean(noteFor(lesson.id));
  return html`
    <li class="pitch ${done ? 'done' : ''} ${current ? 'current' : ''}">
      <span class="pitch-node" aria-hidden="true">${done ? ic('check', { size: 16 }) : lesson.index + 1}</span>
      <a class="pitch-link" href="#/lesson/${lesson.id}">
        ${showModule ? html`<span class="pitch-camp">Camp ${campNumber(mod)} · ${mod.title}</span>` : ''}
        <span class="pitch-title" data-vt="title-lesson-${lesson.id}">${lesson.title}${newBadge(isNew(lesson))}</span>
        <span class="pitch-summary">${lesson.summary}</span>
        <span class="sr-only">${done ? '(practiced)' : ''}${hasNote ? ' (has a field note)' : ''}</span>
      </a>
      ${hasNote ? html`<span class="pitch-flag" title="Has a field note">${ic('pencil', { size: 16 })}</span>` : ''}
    </li>`;
}

// Each script is a button: click to copy it, then paste it into a real message.
function scripts(list) {
  return html`<ul class="scripts" role="list">${list.map(s => html`
    <li><button type="button" class="script" data-action="copy-script" data-text="${s}">
      <span class="script-text">${withPlaceholders(s)}</span>
      <span class="copy-hint">${ic('copy', { size: 16 })}<span class="copy-label">Copy</span></span>
    </button></li>`)}</ul>`;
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
    ${crumb(['Learn', '#/'], [`Topic: ${prettyTag(tag)}`])}
    <div class="page-col">
      <header class="page-head">
        <h1>${prettyTag(tag)}</h1>
        <p class="lead">${lessons.length} lessons across ${moduleCount} camp${moduleCount === 1 ? '' : 's'} touch on this.</p>
      </header>
      <ol class="pitch-list" role="list">${lessons.map(l => lessonRow(l, { showModule: true }))}</ol>
      <section aria-labelledby="other-topics">
        <h2 id="other-topics" class="section-title">Other topics</h2>
        <nav class="topics" aria-label="Other topics">
          ${tagCounts().filter(([t]) => t !== tag).slice(0, 12).map(([t, n]) => html`<a class="topic" href="#/tag/${t}">${prettyTag(t)} <span>${n}</span></a>`)}
        </nav>
      </section>
    </div>`;
}

function updateBanner() {
  const seen = state.store.lastSeenVersion;
  if (!seen || seen === state.version) return '';
  return html`
    <div class="banner" role="status">
      ${ic('sparkle')}
      <span><strong>Updated to v${state.version}</strong> since your last visit (v${seen}). New lessons are marked <span class="badge badge-new">New</span>.</span>
      <span class="btn-row">
        <a class="btn btn-quiet" href="#/changelog">See what's new</a>
        <button type="button" class="icon-btn" data-action="dismiss-banner" aria-label="Dismiss update notice">${ic('x')}</button>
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

function ledger() {
  const lv = levelNow();
  const streak = learningStreak();
  const done = practicedCount();
  return html`
    <section class="ledger" aria-label="Your progress">
      <dl>
        <div><dt>Altitude</dt><dd>${formatM(altitude())} <small>of ${formatM(SUMMIT_M)}</small></dd></div>
        <div><dt>Lessons logged</dt><dd>${done} <small>of ${state.lessons.length}</small></dd></div>
        <div><dt>Streak</dt><dd>${streak} <small>${streak === 1 ? 'day' : 'days'}</small></dd></div>
        <div class="ledger-level"><dt>Level ${lv.number}</dt>
          <dd>${ic(lv.icon, { size: 18 })} ${lv.name}
            <span class="progress xp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${lv.pct}" aria-label="Progress to the next level">
              <span style="width:0" data-width="${lv.pct}%"></span>
            </span>
            <small class="xp-note">${lv.next ? `${lv.xp} XP · ${lv.toNext} XP to ${lv.next.name}` : `${lv.xp} XP · top level`}</small>
          </dd>
        </div>
      </dl>
    </section>`;
}

function howItWorks() {
  return html`
    <section class="how" aria-labelledby="how-title">
      <h2 id="how-title" class="section-title">How each lesson works</h2>
      <ol class="how-steps" role="list">
        <li>${ic('log')}<div><strong>Read why it matters</strong><span>A short case for the habit, in two minutes.</span></div></li>
        <li>${ic('quote')}<div><strong>Borrow the words</strong><span>Scripts to copy, with the blanks marked.</span></div></li>
        <li>${ic('check')}<div><strong>Do one thing this week</strong><span>Tick it off and the lesson goes in your summit log.</span></div></li>
      </ol>
    </section>`;
}

function viewHome() {
  const tip = tipOfTheDay();
  const tipModule = state.moduleById.get(tip.moduleId);
  const done = practicedCount();
  const next = nextLesson();
  const nextMod = state.moduleById.get(next.moduleId);
  const finished = done === state.lessons.length;

  return html`
    ${updateBanner()}
    <section class="basecamp">
      <div class="basecamp-copy">
        <p class="kicker tnum">Ascendant · v${state.version} · Released ${state.released}</p>
        <h1>Lead before you're asked.</h1>
        <p class="lead">Short, practical lessons for growing at work: why each habit matters, the exact words to try, and one thing to do this week.</p>
        <div class="next-step">
          <p class="next-label">${finished ? 'You reached the summit. Review any lesson:' : done ? 'Next on your route' : 'Your first lesson'}</p>
          <a class="next-title" href="#/lesson/${next.id}">${next.title}</a>
          <p class="next-meta">Camp ${campNumber(nextMod)} · ${nextMod.title} · ${readingMinutes(next)} min read</p>
          <div class="btn-row">
            <a class="btn btn-primary" href="#/lesson/${next.id}">${done ? 'Continue the climb' : 'Start at Camp 1'} ${ic('arrow-right', { size: 18 })}</a>
            <button type="button" class="btn btn-quiet" data-action="surprise">${ic('shuffle', { size: 18 })} Surprise me</button>
          </div>
        </div>
      </div>
      <figure class="map-figure">
        ${routeMap()}
        <figcaption>${done
          ? html`You are at <strong>${formatM(altitude())}</strong>. Next: Camp ${campNumber(nextMod)}, ${nextMod.title}, at ${formatM(campAltitude(nextMod))}.`
          : html`You are at the trailhead. ${state.modules.length} camps, ${state.lessons.length} lessons, summit at ${formatM(SUMMIT_M)}.`}</figcaption>
      </figure>
    </section>

    ${done ? ledger() : howItWorks()}

    <section class="waypoint" aria-labelledby="tip-title">
      <div class="waypoint-head">
        ${ic('compass')}
        <p>Today's waypoint · Camp ${campNumber(tipModule)}, ${tipModule.title}</p>
      </div>
      <h2 id="tip-title"><a href="#/lesson/${tip.id}">${tip.title}</a></h2>
      <p>${tip.summary}</p>
      ${scripts(tip.try.slice(0, 1))}
    </section>

    <section class="finder" aria-labelledby="finder-title">
      <h2 id="finder-title" class="section-title">Find a lesson</h2>
      <div class="search-field">
        ${ic('search')}
        <label class="sr-only" for="search">Search lessons</label>
        <input type="search" id="search" placeholder="Try “feedback”, “bad news” or “promotion”" autocomplete="off" aria-describedby="search-status">
      </div>
      <p class="search-status" id="search-status" role="status" aria-live="polite"></p>
      <ol class="pitch-list" id="search-results" role="list"></ol>
      <nav class="topics" aria-label="Browse by topic">
        ${tagCounts().slice(0, 14).map(([t, n]) => html`<a class="topic" href="#/tag/${t}">${prettyTag(t)} <span>${n}</span></a>`)}
      </nav>
    </section>

    <section class="itinerary" aria-labelledby="route-title">
      <div class="itinerary-head">
        <h2 id="route-title" class="section-title">The route</h2>
        <p>${state.modules.length} camps from 600 m to the summit. Each camp is a short module of five or six lessons, with practice scenarios.</p>
      </div>
      <ol class="camps" role="list">
        ${state.modules.map(mod => {
          const doneHere = moduleDone(mod);
          const status = campStatus(mod);
          const isNext = mod === nextMod && !finished;
          return html`
            <li class="camp-row ${status} ${isNext ? 'next' : ''}">
              <span class="camp-alt">${formatM(campAltitude(mod))}</span>
              <span class="camp-node" aria-hidden="true">${status === 'done' ? ic('check', { size: 14 }) : ''}</span>
              <a class="camp-link" href="#/module/${mod.id}">
                <span class="camp-name"><span class="camp-num">Camp ${campNumber(mod)}</span>
                  <span class="camp-title" data-vt="title-module-${mod.id}">${mod.title}</span>${newBadge(mod.lessons.some(isNew))}</span>
                <span class="camp-desc">${mod.description}</span>
              </a>
              <span class="camp-meta">
                <span>${doneHere} / ${mod.lessons.length}</span>
                <span class="mini-progress" aria-hidden="true"><span style="width:0" data-width="${Math.round((doneHere / mod.lessons.length) * 100)}%"></span></span>
                ${isNext ? html`<span class="you-here">You are here</span>` : ''}
              </span>
            </li>`;
        })}
        <li class="camp-row summit ${finished ? 'done' : ''}">
          <span class="camp-alt">${formatM(SUMMIT_M)}</span>
          <span class="camp-node" aria-hidden="true">${ic('flag', { size: 14 })}</span>
          <span class="camp-link"><span class="camp-name"><span class="camp-title">Summit</span></span>
            <span class="camp-desc">${finished ? 'Every lesson logged. Well climbed.' : 'Log every lesson to stand here.'}</span></span>
        </li>
      </ol>
    </section>`;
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
  const status = document.getElementById('search-status');
  if (!input) return;
  input.addEventListener('input', () => {
    const q = input.value.trim();
    if (!q) { results.innerHTML = ''; status.textContent = ''; return; }
    const found = searchLessons(q);
    status.textContent = found.length
      ? `${found.length} lesson${found.length === 1 ? '' : 's'} match “${q}”.`
      : `No lessons match “${q}”. Try a broader word, or pick a topic below.`;
    render(results, html`${found.slice(0, 30).map(l => lessonRow(l, { showModule: true }))}`);
    enhance(results);
  });
}

const MODULE_TABS = [
  ['lessons', 'Lessons', 'log'],
  ['practice', 'Practice', 'target'],
  ['poster', 'Poster', 'image'],
];

function viewModule(id, tab = 'lessons') {
  const mod = state.moduleById.get(id);
  if (!mod) return viewNotFound();
  const done = moduleDone(mod);
  const tabs = MODULE_TABS.filter(([key]) => key !== 'practice' || mod.scenarios?.length);
  const count = { lessons: mod.lessons.length, practice: mod.scenarios?.length };
  const next = mod.lessons.find(l => !isPracticed(l.id));

  return html`
    ${crumb(['Learn', '#/'], [`Camp ${campNumber(mod)}`])}
    <div class="page-col">
      <header class="page-head camp-head">
        <p class="altitude-tag">${ic('tent', { size: 18 })} Camp ${campNumber(mod)} of ${state.modules.length} · ${formatM(campAltitude(mod))}</p>
        <h1 data-vt="title-module-${mod.id}">${mod.title}${newBadge(mod.lessons.some(isNew))}</h1>
        <p class="lead">${mod.description}</p>
        <div class="camp-progress">
          ${progressBar(done, mod.lessons.length)}
          <span>${done} of ${mod.lessons.length} lessons logged${next ? '' : ' · camp complete'}</span>
          ${next ? html`<a class="btn btn-primary" href="#/lesson/${next.id}">${done ? 'Continue' : 'Start this camp'} ${ic('arrow-right', { size: 18 })}</a>` : ''}
        </div>
        ${mod.credit ? html`<p class="credit">${mod.credit.url
          ? html`<a href="${mod.credit.url}" target="_blank" rel="noopener">${mod.credit.text}</a>`
          : mod.credit.text}</p>` : ''}
      </header>

      <nav class="tabs" aria-label="Camp views">
        ${tabs.map(([key, label, iconName]) => html`
          <a href="#/module/${mod.id}${key === 'lessons' ? '' : '/' + key}" ${raw(key === tab ? 'aria-current="page"' : '')}>
            ${ic(iconName, { size: 18 })}${label}${count[key] ? html` <span class="tab-count">${count[key]}</span>` : ''}
          </a>`)}
      </nav>

      ${tab === 'lessons' ? html`<ol class="pitch-list" role="list">${mod.lessons.map(l => lessonRow(l, { current: l === next }))}</ol>` : ''}
      ${tab === 'practice' ? html`
        <section aria-labelledby="practice-title">
          <h2 id="practice-title" class="section-title">What would you do?</h2>
          ${scoreCard(mod)}
          <div class="scenario-list">${(mod.scenarios || []).map(scenarioCard)}</div>
        </section>` : ''}
      ${tab === 'poster' ? infographicPanel(mod) : ''}

      ${moduleNav(mod)}
      <p class="kbd-hint">Tip: the ← and → keys move between camps.</p>
    </div>`;
}

function moduleNeighbors(mod) {
  const i = state.modules.indexOf(mod);
  return { prev: state.modules[i - 1], next: state.modules[i + 1] };
}

function moduleNavCard(mod, dir) {
  return html`
    <a class="trail-link ${dir}" href="#/module/${mod.id}" data-pager="${dir}">
      <span class="trail-dir">${dir === 'prev' ? html`${ic('arrow-left', { size: 16 })} Camp ${campNumber(mod)}` : html`Camp ${campNumber(mod)} ${ic('arrow-right', { size: 16 })}`}</span>
      <span class="trail-title">${mod.title}${newBadge(mod.lessons.some(isNew))}</span>
      <span class="trail-meta">${formatM(campAltitude(mod))} · ${moduleDone(mod)} of ${mod.lessons.length} logged</span>
    </a>`;
}

function moduleNav(mod) {
  const { prev, next } = moduleNeighbors(mod);
  return html`
    <nav class="trail-nav" aria-label="Camps">
      ${prev ? moduleNavCard(prev, 'prev') : html`<span></span>`}
      ${next
        ? moduleNavCard(next, 'next')
        : html`<a class="trail-link next" href="#/" data-pager="next">
            <span class="trail-dir">The summit ${ic('flag', { size: 16 })}</span>
            <span class="trail-title">This is the last camp</span>
            <span class="trail-meta">Back to the full route</span>
          </a>`}
    </nav>`;
}

function posterToolbar(key, hint) {
  const canCopy = Boolean(window.ClipboardItem && navigator.clipboard?.write);
  return html`
    <div class="poster-bar">
      <div class="btn-row">
        <button type="button" class="btn btn-primary" data-action="download-infographic" data-id="${key}">${ic('download', { size: 18 })} Download PNG</button>
        ${canCopy ? html`<button type="button" class="btn" data-action="copy-infographic" data-id="${key}">${ic('copy', { size: 18 })} Copy image</button>` : ''}
      </div>
      ${hint ? html`<p class="hint">${hint}</p>` : ''}
    </div>`;
}

function infographicPanel(mod) {
  return html`
    <section class="poster-panel" aria-label="Poster">
      ${posterToolbar(`module:${mod.id}`, 'Select a tip on the poster to open that lesson.')}
      ${posterCanvas(`module:${mod.id}`, 'full', `Poster for ${mod.title}`)}
    </section>`;
}

function scenarioCard(sc) {
  return html`
    <div class="scenario" data-scenario="${sc.id}">
      <fieldset>
        <legend>${sc.prompt}</legend>
        <div class="options">
          ${sc.options.map((opt, i) => html`
            <button type="button" class="option" data-action="answer" data-scenario="${sc.id}" data-option="${i}">
              <span class="option-key" aria-hidden="true">${String.fromCharCode(65 + i)}</span>
              <span class="option-text">${opt.text}</span>
            </button>`)}
        </div>
      </fieldset>
    </div>`;
}

function scoreCard(mod) {
  const total = mod.scenarios?.length || 0;
  const answered = (mod.scenarios || []).filter(sc => state.answers[sc.id] != null);
  const correct = answered.filter(sc => sc.options[state.answers[sc.id]]?.correct).length;
  const done = total && answered.length === total;
  return html`
    <div class="score-card ${done ? 'complete' : ''}" data-score="${mod.id}" aria-live="polite">
      <div>
        <p class="score-text">${done
          ? (correct === total ? `All ${total} best answers. Clean ascent.` : `${correct} of ${total} best answers.`)
          : `${answered.length} of ${total} answered · ${correct} best answer${correct === 1 ? '' : 's'}`}</p>
        <p class="muted">${done ? 'Try again to lock it in, or move on to the next camp.' : 'Pick what you would do. You will see why after you answer.'}</p>
      </div>
      ${answered.length ? html`<button type="button" class="btn" data-action="reset-practice" data-id="${mod.id}">${ic('reset', { size: 18 })} Try again</button>` : ''}
    </div>`;
}

function paintAnswer(card, sc, optionIndex) {
  card.classList.add('answered');
  card.querySelectorAll('.option').forEach((btn, i) => {
    const opt = sc.options[i];
    // aria-disabled instead of disabled, so keyboard focus stays on the chosen answer.
    btn.setAttribute('aria-disabled', 'true');
    // Reveal the right answer plus feedback on the one they picked.
    if (opt.correct) btn.classList.add('correct');
    if (i === optionIndex && !opt.correct) btn.classList.add('wrong');
    if (i === optionIndex || opt.correct) {
      const label = opt.correct ? 'Best answer. ' : 'Not the best choice. ';
      render(btn, html`<span class="option-key" aria-hidden="true">${opt.correct ? ic('check', { size: 16 }) : ic('x', { size: 16 })}</span>
        <span class="option-text">${opt.text}<span class="feedback"><strong>${label}</strong>${opt.feedback}</span></span>`);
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
  if (right) celebrate(button);
  toast(right ? `Best answer. +${XP_PER_SCENARIO} XP the first time` : 'Not quite. See why below.', right ? 'target' : 'info');

  // Refresh the score card in place.
  const score = main.querySelector(`[data-score="${CSS.escape(mod.id)}"]`);
  if (score) score.outerHTML = String(scoreCard(mod));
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

function practicedLabel(practiced) {
  return practiced ? html`${ic('check', { size: 18 })} Logged in summit log` : html`${ic('flag', { size: 18 })} Log as practiced`;
}

function viewLesson(id, tab = 'read') {
  const lesson = state.lessonById.get(id);
  if (!lesson) return viewNotFound();
  const mod = state.moduleById.get(lesson.moduleId);
  const prev = mod.lessons[lesson.index - 1];
  const next = mod.lessons[lesson.index + 1];
  const practiced = isPracticed(id);
  const saved = isSaved(id);
  const suffix = tab === 'poster' ? '/poster' : '';
  const base = `#/lesson/${id}`;
  const note = state.store.notes[id];
  const nextCamp = moduleNeighbors(mod).next;

  return html`
    ${crumb(['Learn', '#/'], [`Camp ${campNumber(mod)}: ${mod.title}`, `#/module/${mod.id}`], [`Lesson ${lesson.index + 1}`])}
    <div class="lesson-layout">
      <article class="reading" aria-labelledby="lesson-title">
        <header class="lesson-head">
          <h1 id="lesson-title" data-vt="title-lesson-${lesson.id}">${lesson.title}</h1>
          <p class="lesson-meta">
            <span>Lesson ${lesson.index + 1} of ${mod.lessons.length}</span>
            <span>${readingMinutes(lesson)} min read</span>
            ${isNew(lesson) ? html`<span class="badge badge-new">New</span>` : ''}
            ${practiced ? html`<span class="badge badge-done">${ic('check', { size: 14 })} Logged</span>` : ''}
          </p>
          <p class="lead">${lesson.summary}</p>
        </header>

        <nav class="tabs" aria-label="Lesson views">
          <a href="${base}" ${raw(tab === 'read' ? 'aria-current="page"' : '')}>${ic('log', { size: 18 })}Read</a>
          <a href="${base}/poster" ${raw(tab === 'poster' ? 'aria-current="page"' : '')}>${ic('image', { size: 18 })}Poster</a>
        </nav>

        ${tab === 'poster' ? html`
          <section class="poster-panel" aria-label="Lesson poster">
            ${posterToolbar(`lesson:${id}`, 'Share it with your team, or print it for your desk.')}
            ${posterCanvas(`lesson:${id}`, 'full', `Poster for ${lesson.title}`)}
          </section>` : html`
          <section class="lesson-section" aria-labelledby="why-title">
            <h2 id="why-title">Why it matters</h2>
            <p>${lesson.why}</p>
          </section>

          <section class="lesson-section" aria-labelledby="try-title">
            <h2 id="try-title">Try saying</h2>
            <p class="section-note">Fill in the <mark>[highlighted]</mark> parts. Select a line to copy it.</p>
            ${scripts(lesson.try)}
          </section>

          <section class="lesson-section" aria-labelledby="do-title">
            <h2 id="do-title">Do this week</h2>
            <ul class="checklist" role="list">
              <li>
                <button type="button" class="check-item" data-action="toggle-practiced" data-id="${id}" aria-pressed="${practiced}">
                  <span class="check-box" aria-hidden="true">${ic('check', { size: 18 })}</span>
                  <span class="check-text">${lesson.action}</span>
                </button>
                <p class="check-hint">${practiced ? 'Done and logged. Select it again to undo.' : 'Tick it once you have done it. The lesson goes in your summit log.'}</p>
              </li>
            </ul>
          </section>

          <section class="lesson-section notes" aria-labelledby="notes-title">
            <h2 id="notes-title"><label for="note-${id}">Field notes</label></h2>
            <p class="section-note" id="note-help-${id}">What happened when you tried it? Notes stay in this browser, and show in your summit log.</p>
            <textarea id="note-${id}" class="note-input" data-note="${id}" rows="4" maxlength="2000" aria-describedby="note-help-${id} note-status-${id}" placeholder="For example: used the first script in Tuesday's one-to-one.">${note?.text || ''}</textarea>
            <p class="note-status" id="note-status-${id}" role="status" aria-live="polite">${note ? `Saved ${new Date(note.updated).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` : ''}</p>
          </section>`}

        ${lesson.tags?.length ? html`<ul class="tags" aria-label="Topics">${lesson.tags.map(t => html`<li><a href="#/tag/${t}">${prettyTag(t)}</a></li>`)}</ul>` : ''}

        <div class="btn-row lesson-actions">
          <button type="button" class="btn btn-practice" data-action="toggle-practiced" data-id="${id}" aria-pressed="${practiced}">${practicedLabel(practiced)}</button>
          <button type="button" class="btn btn-save" data-action="toggle-saved" data-id="${id}" aria-pressed="${saved}">
            ${ic('bookmark', { size: 18 })} ${saved ? 'Saved' : 'Save for later'}
          </button>
          <button type="button" class="btn btn-quiet" data-action="copy-link">${ic('link', { size: 18 })} Copy link</button>
        </div>

        <nav class="trail-nav" aria-label="Lessons in this camp">
          ${prev ? html`<a class="trail-link prev" href="#/lesson/${prev.id}${suffix}" data-pager="prev">
              <span class="trail-dir">${ic('arrow-left', { size: 16 })} Lesson ${prev.index + 1}</span><span class="trail-title">${prev.title}</span></a>` : html`<span></span>`}
          ${next
            ? html`<a class="trail-link next" href="#/lesson/${next.id}${suffix}" data-pager="next">
                <span class="trail-dir">Lesson ${next.index + 1} ${ic('arrow-right', { size: 16 })}</span><span class="trail-title">${next.title}</span></a>`
            : mod.scenarios?.length
              ? html`<a class="trail-link next" href="#/module/${mod.id}/practice" data-pager="next">
                  <span class="trail-dir">Practice ${ic('arrow-right', { size: 16 })}</span><span class="trail-title">Test yourself on this camp</span></a>`
              : nextCamp ? html`<a class="trail-link next" href="#/module/${nextCamp.id}" data-pager="next">
                  <span class="trail-dir">Camp ${campNumber(nextCamp)} ${ic('arrow-right', { size: 16 })}</span><span class="trail-title">${nextCamp.title}</span></a>` : html`<span></span>`}
        </nav>
        <p class="kbd-hint">Tip: the ← and → keys move between lessons.</p>
      </article>

      <aside class="pitch-rail" aria-labelledby="rail-title">
        <h2 id="rail-title"><a href="#/module/${mod.id}">Camp ${campNumber(mod)} · ${formatM(campAltitude(mod))}</a></h2>
        <p class="rail-camp">${mod.title}</p>
        <ol class="rail-list" role="list">
          ${mod.lessons.map(l => html`
            <li class="${isPracticed(l.id) ? 'done' : ''} ${l === lesson ? 'here' : ''}">
              <span class="rail-node" aria-hidden="true">${isPracticed(l.id) ? ic('check', { size: 12 }) : ''}</span>
              ${l === lesson
                ? html`<span aria-current="page">${l.title}</span>`
                : html`<a href="#/lesson/${l.id}${suffix}">${l.title}</a>`}
            </li>`)}
        </ol>
        ${!next && nextCamp ? html`<p class="rail-next">Next camp: <a href="#/module/${nextCamp.id}">${nextCamp.title}</a></p>` : ''}
      </aside>
    </div>`;
}

// ---------- Summit log ----------

function dayLabel(date) {
  const today = new Date();
  const key = d => d.toLocaleDateString('en-CA');
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (key(date) === key(today)) return 'Today';
  if (key(date) === key(yesterday)) return 'Yesterday';
  return date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric' });
}

function summitLogEntries() {
  const entries = state.lessons
    .filter(l => isPracticed(l.id))
    .map(l => ({ lesson: l, date: new Date(state.store.practiced[l.id]) }))
    .map(e => (isNaN(e.date) ? { ...e, date: new Date(0) } : e))
    .sort((a, b) => b.date - a.date);
  const groups = [];
  for (const e of entries) {
    const label = e.date.getTime() ? dayLabel(e.date) : 'Earlier';
    if (groups.at(-1)?.label !== label) groups.push({ label, items: [] });
    groups.at(-1).items.push(e);
  }
  return groups;
}

function viewSaved() {
  const saved = state.lessons.filter(l => isSaved(l.id));
  const groups = summitLogEntries();
  const done = practicedCount();
  const earned = state.store.badges;
  const unlocked = BADGES.filter(b => earned[b.id]).length;
  const start = nextLesson();

  return html`
    <div class="page-col">
      <header class="page-head">
        <h1>Summit log</h1>
        <p class="lead">Lessons you have practiced, lessons saved for later, and your field notes. Everything stays in this browser.</p>
      </header>

      ${ledger()}

      <section aria-labelledby="saved-title">
        <h2 id="saved-title" class="section-title">Saved for later <span class="count">${saved.length}</span></h2>
        ${saved.length
          ? html`<ol class="pitch-list" role="list">${saved.map(l => lessonRow(l, { showModule: true }))}</ol>`
          : html`<div class="empty">
              ${ic('bookmark', { size: 28 })}
              <p>Nothing saved yet. Use <strong>Save for later</strong> on any lesson to keep it here.</p>
            </div>`}
      </section>

      <section aria-labelledby="log-title">
        <h2 id="log-title" class="section-title">The log <span class="count">${done}</span></h2>
        ${groups.length
          ? html`<div class="log">${groups.map(g => html`
              <section class="log-day" aria-label="${g.label}">
                <h3>${g.label}</h3>
                <ol role="list">${g.items.map(({ lesson, date }) => {
                  const mod = state.moduleById.get(lesson.moduleId);
                  const note = noteFor(lesson.id);
                  return html`
                    <li class="log-entry">
                      <span class="log-time">${date.getTime() ? date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : ''}</span>
                      <div>
                        <a href="#/lesson/${lesson.id}">${lesson.title}</a>
                        <span class="log-camp">Camp ${campNumber(mod)} · ${mod.title} · ${formatM(campAltitude(mod))}</span>
                        ${note ? html`<blockquote class="log-note">${ic('pencil', { size: 16 })}<span>${note}</span></blockquote>` : ''}
                      </div>
                    </li>`;
                })}</ol>
              </section>`)}</div>`
          : html`<div class="empty">
              ${ic('boot', { size: 28 })}
              <p>Your log is empty. Open a lesson, do the one thing it asks this week, then tick it off.</p>
              <a class="btn btn-primary" href="#/lesson/${start.id}">Open your first lesson ${ic('arrow-right', { size: 18 })}</a>
            </div>`}
      </section>

      <section aria-labelledby="badges-title">
        <h2 id="badges-title" class="section-title">Achievements <span class="count">${unlocked} of ${BADGES.length}</span></h2>
        <ul class="badge-grid" role="list">
          ${BADGES.map(b => {
            const got = Boolean(earned[b.id]);
            const hidden = b.secret && !got;
            return html`
              <li class="badge-tile ${got ? 'unlocked' : 'locked'}">
                <span class="bt-icon">${ic(hidden ? 'lock' : b.icon, { size: 22 })}</span>
                <span class="bt-text">
                  <strong>${hidden ? 'Secret' : b.name}</strong>
                  <small>${hidden ? 'Hint: an old, famous cheat code' : b.desc}</small>
                  <small class="bt-state">${got ? `Unlocked ${new Date(earned[b.id]).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` : 'Locked'}</small>
                </span>
              </li>`;
          })}
        </ul>
      </section>

      <section class="backup" aria-labelledby="backup-title">
        <h2 id="backup-title" class="section-title">Back up your progress</h2>
        <p>Progress lives only in this browser. Save a backup file to keep it safe, or to move it to another browser or computer.</p>
        <div class="btn-row">
          <button type="button" class="btn" data-action="export-progress">${ic('download', { size: 18 })} Save backup file</button>
          <label class="btn" for="import-file">${ic('upload', { size: 18 })} Load a backup</label>
          <input type="file" id="import-file" class="sr-only" accept="application/json,.json">
          ${done || saved.length || Object.keys(state.store.notes).length
            ? html`<button type="button" class="btn btn-danger" data-action="reset-progress">${ic('reset', { size: 18 })} Reset my progress</button>` : ''}
        </div>
        <p class="backup-status" id="backup-status" role="status" aria-live="polite"></p>
      </section>
    </div>`;
}

function exportProgress() {
  const text = serializeBackup(state.store, { version: state.version });
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const day = new Date().toLocaleDateString('en-CA');
  Object.assign(document.createElement('a'), { href: url, download: `ascendant-progress-${day}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  const status = document.getElementById('backup-status');
  if (status) status.textContent = `Backup saved as ascendant-progress-${day}.json.`;
  toast('Backup file saved', 'download');
}

async function importProgress(file) {
  const status = document.getElementById('backup-status');
  try {
    const { store, counts } = parseBackup(await file.text());
    const summary = `${counts.practiced} practiced, ${counts.saved} saved, ${counts.notes} notes`;
    if (!confirm(`Load this backup (${summary})? It replaces the progress in this browser.`)) return;
    state.store = { ...store, lastSeenVersion: state.store.lastSeenVersion || store.lastSeenVersion };
    saveStore();
    checkBadges({ silent: true });
    await route({ keepScroll: true });
    const after = document.getElementById('backup-status');
    if (after) after.textContent = `Backup loaded: ${summary}.`;
    toast('Backup loaded', 'upload');
  } catch (err) {
    if (status) {
      status.textContent = err.message;
      status.classList.add('error');
    }
  }
}

// ---------- What's new ----------

async function viewChangelog() {
  const res = await fetch(`${SHARED}CHANGELOG.md?v=${encodeURIComponent(state.version)}`).catch(() => null);
  const text = (res?.ok ? await res.text() : '# Changelog\n\nThe changelog could not be loaded. Check your connection and reload the page.')
    .replace(/^## \[Unreleased\]\s*(?=^## )/m, ''); // hide the section while it's empty
  // Visiting the changelog counts as "I've seen what's new".
  acknowledgeVersion();
  const releases = parseReleases(text);
  return html`
    <div class="page-col">
      <header class="page-head">
        <h1>What's new</h1>
        <p class="lead">Version ${state.version}, released ${state.released}. ${releases.length} releases, newest first.</p>
      </header>
      <div class="release-tools">
        <button type="button" class="btn btn-quiet" data-action="changelog-toggle">Expand all</button>
      </div>
      <div class="release-list">
        ${releases.map((r, i) => html`
          <details class="release" id="v-${r.version}" ${raw(i === 0 ? 'open' : '')}>
            <summary>
              <span class="rel-version">v${r.version}</span>
              <span class="rel-date">${r.date || ''}</span>
              ${i === 0 ? html`<span class="badge badge-new">Latest</span>` : ''}
              <span class="rel-counts">${r.groups.map(g => html`<span class="rel-count">${g.label} ${g.items}</span>`)}</span>
              <span class="rel-chevron" aria-hidden="true">${ic('arrow-right', { size: 16 })}</span>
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

// ---------- Posters ----------

function siteUrl() {
  return location.origin + location.pathname.replace(/index\.html$/, '');
}

function posterCanvas(key, className = '', label = '') {
  return html`<canvas class="infographic ${className}" data-poster="${key}" data-vt="poster-${key}" ${raw(label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"')}></canvas>`;
}

function viewInfographics() {
  return html`
    <div class="page-col wide">
      <header class="page-head">
        <h1>Infographics</h1>
        <p class="lead">A one-page poster for each of the ${state.modules.length} camps, plus one for every lesson inside them. Download one, paste it into a chat or print it for your team.</p>
      </header>
      <ul class="poster-grid" role="list">
        ${state.modules.map(mod => html`
          <li>
            <a class="poster-card" href="#/module/${mod.id}/poster">
              ${posterCanvas(`module:${mod.id}`, 'thumb')}
              <span class="poster-title">${mod.infographic?.title || mod.title}${newBadge(mod.lessons.some(isNew))}</span>
              <span class="poster-meta">Camp ${campNumber(mod)} · ${mod.lessons.length} tips</span>
            </a>
          </li>`)}
      </ul>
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
    <div class="page-col">
      <div class="empty not-found">
        ${ic('compass', { size: 40 })}
        <h1>Off the map</h1>
        <p>There is no page at this address. It may have moved, or the link may be mistyped.</p>
        <a class="btn btn-primary" href="#/">Back to the route ${ic('arrow-right', { size: 18 })}</a>
      </div>
    </div>`;
}

// ---------- XP, levels and achievements ----------

const totalScenarios = () => state.modules.reduce((n, m) => n + (m.scenarios?.length || 0), 0);

function gameStats() {
  const scenarioIds = new Set(state.modules.flatMap(m => (m.scenarios || []).map(sc => sc.id)));
  return {
    practiced: practicedCount(),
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
      celebrate(null, { big: true });
      toast(`Achievement unlocked: ${badge.name}`, badge.icon);
    }
  }
  if (changed) saveStore();
}

// Call after XP changes: announces a level-up, then any new badges.
function celebrateProgress(levelBefore) {
  const lv = levelNow();
  if (lv.index > levelBefore.index) {
    celebrate(null, { big: true });
    toast(`Level up: you are now ${/^[AEIOU]/.test(lv.name) ? 'an' : 'a'} ${lv.name}`, lv.icon);
  }
  checkBadges();
}

function surpriseLesson() {
  const unpracticed = state.lessons.filter(l => !isPracticed(l.id));
  const pool = unpracticed.length ? unpracticed : state.lessons;
  return pool[Math.floor(Math.random() * pool.length)];
}

// ---------- Floating lesson actions ----------

let stickyObserver = null;

// Keeps "Log as practiced" and "Save" within reach once the real buttons scroll out of view.
function setupStickyActions() {
  stickyObserver?.disconnect();
  document.querySelector('.sticky-actions')?.remove();
  const row = main.querySelector('.lesson-actions');
  const practice = row?.querySelector('[data-action="toggle-practiced"]');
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
    <button type="button" class="btn btn-practice" data-action="toggle-practiced" data-id="${lesson.id}" aria-pressed="${practiced}">${practicedLabel(practiced)}</button>
    <button type="button" class="btn btn-save" data-action="toggle-saved" data-id="${lesson.id}" aria-pressed="${saved}">${ic('bookmark', { size: 18 })} ${saved ? 'Saved' : 'Save'}</button>`);
  main.append(bar);

  // Show the bar only after the reader has scrolled past the header and before the real row.
  const head = main.querySelector('.lesson-head');
  let rowVisible = true;
  let headVisible = true;
  const update = () => bar.classList.toggle('show', !rowVisible && !headVisible);
  stickyObserver = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.target === row) rowVisible = e.isIntersecting;
      else headVisible = e.isIntersecting;
    }
    update();
  });
  stickyObserver.observe(row);
  if (head) stickyObserver.observe(head);
}

// ---------- Field notes ----------

function bindNotes() {
  main.querySelectorAll('textarea[data-note]').forEach(area => {
    const id = area.dataset.note;
    const status = document.getElementById(`note-status-${id}`);
    let timer;
    area.addEventListener('input', () => {
      const text = area.value;
      if (text.trim()) state.store.notes[id] = { text, updated: new Date().toISOString() };
      else delete state.store.notes[id];
      saveStore();
      clearTimeout(timer);
      status.textContent = 'Saving…';
      timer = setTimeout(() => { status.textContent = text.trim() ? 'Saved in this browser' : 'Note cleared'; }, 500);
    });
  });
}

// ---------- Quick search (Ctrl+K) ----------

function paletteItems() {
  const pages = [
    ['The route', '#/', 'map', 'All camps and lessons'],
    ['Infographics', '#/infographics', 'image', 'Every poster'],
    ['Summit log', '#/saved', 'log', 'Practiced, saved and notes'],
    ["What's new", '#/changelog', 'sparkle', 'Changelog'],
  ].map(([title, href, iconName, sub]) => ({ title, href, icon: iconName, sub: `Page · ${sub}`, featured: true }));
  const modules = state.modules.map(m => ({
    title: m.title, href: `#/module/${m.id}`, icon: 'tent', sub: `Camp ${campNumber(m)} · ${m.lessons.length} lessons`, featured: true,
  }));
  const lessons = state.lessons.map(l => {
    const m = state.moduleById.get(l.moduleId);
    return { title: l.title, href: `#/lesson/${l.id}`, icon: isPracticed(l.id) ? 'check' : 'log', sub: `Lesson · Camp ${campNumber(m)} · ${l.summary}` };
  });
  const topics = tagCounts().map(([t, n]) => ({ title: prettyTag(t), href: `#/tag/${t}`, icon: 'compass', sub: `Topic · ${n} lessons` }));
  const surprise = { title: 'Surprise me', href: `#/lesson/${surpriseLesson().id}`, icon: 'shuffle', sub: 'Open a random lesson you have not logged', featured: true };
  return [surprise, ...pages, ...modules, ...topics, ...lessons];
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
  celebrate(null, { big: true });
  toast('Secret found. You have excellent taste in keyboards.', 'key');
  state.store.konami = true;
  checkBadges();
  if (location.hash === '#/saved') route({ keepScroll: true });
});

// ---------- Router ----------

const routes = [
  [/^\/?$/, viewHome, 'home'],
  [/^\/module\/([\w-]+)(?:\/(lessons|practice|poster))?$/, (id, tab) => viewModule(id, tab || 'lessons'), 'home'],
  [/^\/lesson\/([\w-]+)(?:\/(read|poster))?$/, (id, tab) => viewLesson(id, tab === 'poster' ? 'poster' : 'read'), 'home'],
  [/^\/tag\/([\w-]+)$/, viewTag, 'home'],
  [/^\/saved$/, viewSaved, 'saved'],
  [/^\/changelog$/, viewChangelog, 'changelog'],
  [/^\/infographics$/, viewInfographics, 'infographics'],
  [/^\/infographic\/([\w-]+)$/, id => viewModule(id, 'poster'), 'infographics'],   // links from v1.1.0
];

async function route({ keepScroll = false } = {}) {
  const path = decodeURIComponent(location.hash.replace(/^#/, '')) || '/';
  const match = routes.find(([re]) => re.test(path));
  const [re, view, nav] = match || [null, viewNotFound, null];
  const params = re ? path.match(re).slice(1) : [];
  const active = document.activeElement;
  const focused = keepScroll && active?.dataset?.action ? `.${active.classList[0]}[data-action="${active.dataset.action}"]` : null;

  render(main, await view(...params));
  document.body.dataset.view = nav === 'home' && /^\/lesson\//.test(path) ? 'lesson' : nav || 'none';
  main.querySelectorAll('canvas[data-poster]').forEach(renderPoster);
  restoreAnswers();
  setupStickyActions();
  placeRouteMarker();
  enhance(main, { instant: keepScroll });

  document.querySelectorAll('[data-nav]').forEach(a => {
    if (a.dataset.nav === nav) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  const h1 = main.querySelector('h1');
  document.title = h1 && path !== '/' ? `${h1.textContent.trim()} · Ascendant` : `Ascendant v${state.version} · Lead before you're asked`;
  if (!keepScroll) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  } else if (focused) {
    // Re-rendering replaces the button that was pressed; keep keyboard focus on its replacement.
    main.querySelector(focused)?.focus({ preventScroll: true });
  }
  bindSearch();
  bindNotes();
  document.getElementById('import-file')?.addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (file) importProgress(file);
    e.target.value = '';
  });
}

// ---------- Events ----------

main.addEventListener('click', event => {
  if (event.target.matches('canvas.infographic.full')) {
    const lessonId = hitTest(event.target, event);
    if (lessonId) location.hash = `#/lesson/${lessonId}`;
    return;
  }
  const el = event.target.closest('[data-action]');
  if (!el || el.getAttribute('aria-disabled') === 'true') return;
  const { action, id } = el.dataset;

  if (action === 'toggle-practiced') {
    const levelBefore = levelNow();
    if (isPracticed(id)) {
      delete state.store.practiced[id];
      toast('Removed from your summit log', 'reset');
    } else {
      state.store.practiced[id] = new Date().toISOString();
      const done = practicedCount();
      const milestone = MILESTONES[done];
      const mod = state.moduleById.get(state.lessonById.get(id).moduleId);
      if (done === state.lessons.length) {
        celebrate(null, { big: true });
        toast(`Summit reached: all ${done} lessons logged.`, 'flag');
      } else if (milestone) {
        celebrate(el, { big: true });
        toast(milestone, 'peak');
      } else if (moduleDone(mod) === mod.lessons.length) {
        celebrate(el, { big: true });
        toast(`Camp ${campNumber(mod)} complete. +${XP_PER_LESSON} XP`, 'tent');
      } else {
        celebrate(el);
        toast(`Logged. You are at ${formatM(altitude())}. +${XP_PER_LESSON} XP`, 'flag');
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
    toast(`Here's one to try: ${pick.title}`, 'shuffle');
    location.hash = `#/lesson/${pick.id}`;
  } else if (action === 'toggle-saved') {
    if (isSaved(id)) {
      delete state.store.saved[id];
      toast('Removed from saved lessons', 'bookmark');
    } else {
      state.store.saved[id] = true;
      toast('Saved for later. Find it in your summit log.', 'bookmark');
    }
    saveStore();
    route({ keepScroll: true });
  } else if (action === 'copy-script') {
    copyText(el.dataset.text);
    const label = el.querySelector('.copy-label');
    el.classList.add('copied');
    if (label) label.textContent = 'Copied';
    toast('Copied. Paste it into your message and fill in the blanks.', 'copy');
    setTimeout(() => { el.classList.remove('copied'); if (label) label.textContent = 'Copy'; }, 1800);
  } else if (action === 'copy-link') {
    copyText(location.href);
    toast('Link copied', 'link');
  } else if (action === 'answer') {
    answerScenario(el.dataset.scenario, Number(el.dataset.option), el);
  } else if (action === 'reset-practice') {
    for (const sc of state.moduleById.get(id).scenarios || []) delete state.answers[sc.id];
    route({ keepScroll: true });
  } else if (action === 'dismiss-banner') {
    acknowledgeVersion();
    el.closest('.banner')?.remove();
    main.focus({ preventScroll: true });
  } else if (action === 'download-infographic' || action === 'copy-infographic') {
    shareInfographic(action, id, el);
  } else if (action === 'export-progress') {
    exportProgress();
  } else if (action === 'reset-progress') {
    if (confirm('Clear every practiced lesson, saved lesson, field note and achievement in this browser? Save a backup first if you may want them back.')) {
      Object.assign(state.store, { practiced: {}, saved: {}, solved: {}, badges: {}, notes: {}, konami: false });
      saveStore();
      toast('Progress reset', 'reset');
      route();
    }
  }
});

async function shareInfographic(action, id, button) {
  const canvas = main.querySelector(`canvas[data-poster="${CSS.escape(id)}"]`);
  const label = button.innerHTML;
  button.disabled = true;
  try {
    if (action === 'copy-infographic') {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': canvasToBlob(canvas) })]);
      button.innerHTML = icon('check', { size: 18 }) + ' Copied';
      toast('Poster copied. Paste it anywhere.', 'copy');
    } else {
      const url = URL.createObjectURL(await canvasToBlob(canvas));
      const a = Object.assign(document.createElement('a'), { href: url, download: `ascendant-${id.split(':')[1]}-v${state.version}.png` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      button.innerHTML = icon('check', { size: 18 }) + ' Downloaded';
      toast('Poster downloaded', 'download');
    }
  } catch (err) {
    console.error(err);
    button.textContent = action === 'copy-infographic' ? 'Copy failed. Try Download instead.' : 'Download failed. Try again.';
  }
  setTimeout(() => { button.innerHTML = label; button.disabled = false; }, 2200);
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
      : html`<p>Check your connection and reload the page. (${err.message})</p>`;
    render(main, html`<div class="page-col"><div class="empty">${ic('compass', { size: 40 })}<h1>The lessons could not load</h1>${hint}</div></div>`);
  }
})();
