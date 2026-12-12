// Shared data layer for the designs: content loading, the visitor's saved progress, and the
// rules every design follows (what "next lesson" means, XP and badges, search, the changelog,
// backups, posters). No markup lives here: each design draws its own views on top of it.
//
// Import it from a design folder with the same ?v= tag as the page:
//   import * as core from '../assets/js/core.js?v=X.Y.Z';
//
// Saved progress is the one record every design shares (localStorage "ascendant"); fields a
// design does not use are kept as they are, so switching designs never loses anything.

import { compareVersions } from './semver.js?v=1.40.1';
import { normalizeStore, serializeBackup, parseBackup } from './backup.js?v=1.40.1';
import { XP_PER_LESSON, XP_PER_SCENARIO, BADGES, LEVELS, earnedBadges, levelInfo, maxXP, xpFor } from './game.js?v=1.40.1';
import { renderInfographic, renderLessonInfographic, canvasToBlob, hitTest } from './infographic.js?v=1.40.1';

export { XP_PER_LESSON, XP_PER_SCENARIO, BADGES, LEVELS, canvasToBlob, hitTest };

export const STORAGE_KEY = 'ascendant';
export const THEME_KEY = 'ascendant-theme';
/** The site root (where content/, version.json and CHANGELOG.md live), wherever the design is. */
export const ROOT_URL = new URL('../../', import.meta.url);

export const state = {
  version: '',
  released: '',
  modules: [],
  lessons: [],          // flat list, in course order
  lessonById: new Map(),
  moduleById: new Map(),
  store: loadStore(),
  answers: {},          // scenarioId -> chosen option index (this visit only)
};

// ---------- saved progress ----------

export function loadStore() {
  try {
    return normalizeStore(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return normalizeStore(null);
  }
}

/** Writes the record. Returns false when the browser blocks storage (tell the visitor). */
export function saveStore() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.store));
    return true;
  } catch (err) {
    console.error(err);
    return false;
  }
}

export const isPracticed = id => Boolean(state.store.practiced[id]);
export const isSaved = id => Boolean(state.store.saved[id]);
export const noteFor = id => state.store.notes[id]?.text || '';
export const noteUpdated = id => state.store.notes[id]?.updated || null;

/**
 * Marks a lesson practiced (or not). Returns what changed, so the design can celebrate:
 * { practiced, count, finishedModule, finishedAll, levelUp, badges: [badge…], saved }
 */
export function setPracticed(id, on = !isPracticed(id)) {
  const before = levelNow();
  if (on) state.store.practiced[id] = new Date().toISOString();
  else delete state.store.practiced[id];
  const badges = on ? checkBadges() : [];
  const saved = saveStore();
  const mod = moduleOf(state.lessonById.get(id));
  const after = levelNow();
  return {
    practiced: on,
    count: practicedCount(),
    finishedModule: on && mod && moduleDone(mod) === mod.lessons.length ? mod : null,
    finishedAll: on && practicedCount() === state.lessons.length,
    levelUp: after.index > before.index ? after : null,
    badges,
    saved,
  };
}

export function setSaved(id, on = !isSaved(id)) {
  if (on) state.store.saved[id] = true;
  else delete state.store.saved[id];
  return saveStore();
}

/** Saves a field note; empty text removes it. */
export function setNote(id, text) {
  if (String(text).trim()) state.store.notes[id] = { text: String(text).slice(0, 2000), updated: new Date().toISOString() };
  else delete state.store.notes[id];
  return saveStore();
}

// ---------- content ----------

async function fetchJSON(path, bust = state.version) {
  const url = new URL(path, ROOT_URL);
  if (bust) url.searchParams.set('v', bust);
  const res = await fetch(url, { cache: bust ? 'default' : 'no-store' });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

/** Loads version.json, content/index.json and every module. Call once before drawing. */
export async function loadContent() {
  const meta = await fetchJSON('version.json', null);   // always fresh; everything else is busted by version
  state.version = meta.version;
  state.released = meta.released;
  const index = await fetchJSON('content/index.json');
  state.modules = await Promise.all(index.modules.map(id => fetchJSON(`content/modules/${id}.json`)));
  for (const mod of state.modules) {
    state.moduleById.set(mod.id, mod);
    mod.lessons.forEach((lesson, i) => {
      lesson.moduleId = mod.id;
      lesson.index = i;
      state.lessons.push(lesson);
      state.lessonById.set(lesson.id, lesson);
    });
  }
  if (!state.store.lastSeenVersion) acknowledgeVersion();   // first visit: nothing is "new" yet
  checkBadges();   // existing progress may already meet a badge; unlock it quietly
  return state;
}

export const moduleOf = lesson => (lesson ? state.moduleById.get(lesson.moduleId) : null);
export const moduleNumber = mod => state.modules.indexOf(mod) + 1;
export const moduleDone = mod => mod.lessons.filter(l => isPracticed(l.id)).length;
export const moduleStatus = mod => {
  const done = moduleDone(mod);
  return done === mod.lessons.length ? 'done' : done ? 'started' : 'todo';
};
export const practicedCount = () => state.lessons.filter(l => isPracticed(l.id)).length;
export const totalScenarios = () => state.modules.reduce((n, m) => n + (m.scenarios?.length || 0), 0);

/** The first lesson not yet practiced, in course order (the first lesson once all are done). */
export const nextLesson = () => state.lessons.find(l => !isPracticed(l.id)) || state.lessons[0];
/** The first unpractised lesson in a module, or null when the module is done. */
export const nextInModule = mod => mod.lessons.find(l => !isPracticed(l.id)) || null;

export function moduleNeighbors(mod) {
  const i = state.modules.indexOf(mod);
  return { prev: state.modules[i - 1] || null, next: state.modules[i + 1] || null };
}

/** Previous and next lesson across the whole course. */
export function lessonNeighbors(lesson) {
  const i = state.lessons.indexOf(lesson);
  return { prev: state.lessons[i - 1] || null, next: state.lessons[i + 1] || null };
}

/** Rough reading time, at about 180 words a minute for short, practical text. */
export function readingMinutes(lesson) {
  const words = [lesson.summary, lesson.why, ...lesson.try, lesson.action].join(' ').split(/\s+/).length;
  return Math.max(1, Math.round(words / 180));
}

// ---------- what's new ----------

/** A lesson or module is "new" if it shipped after the version this visitor last acknowledged. */
export function isNew(item) {
  const seen = state.store.lastSeenVersion;
  return Boolean(seen && item.since && compareVersions(item.since, seen) > 0);
}
export const moduleIsNew = mod => mod.lessons.some(isNew) || isNew(mod);
/** The version the visitor saw last, when the app has been updated since; otherwise null. */
export const updatedFrom = () => (state.store.lastSeenVersion && state.store.lastSeenVersion !== state.version ? state.store.lastSeenVersion : null);

export function acknowledgeVersion() {
  if (state.store.lastSeenVersion !== state.version) {
    state.store.lastSeenVersion = state.version;
    saveStore();
  }
}

/** Fetches CHANGELOG.md and splits it into releases. Viewing it counts as "seen what's new". */
export async function loadChangelog() {
  const res = await fetch(new URL(`CHANGELOG.md?v=${encodeURIComponent(state.version)}`, ROOT_URL)).catch(() => null);
  const text = res?.ok ? await res.text() : '';
  acknowledgeVersion();
  return { ok: Boolean(text), releases: parseReleases(text) };
}

/** Splits Keep-a-Changelog text into [{ version, date, body, groups: [{ label, items }], total }]. */
export function parseReleases(text) {
  const releases = [];
  for (const block of String(text).replace(/\r\n/g, '\n').split(/^(?=## \[)/m).slice(1)) {
    const head = /^## \[([^\]]+)\](?:\s*-\s*(\S+))?/.exec(block);
    if (!head || head[1] === 'Unreleased') continue;
    const body = block.slice(head[0].length).trim();
    const groups = [];
    let current = null;
    for (const line of body.split('\n')) {
      const h = /^### (\w+)/.exec(line);
      if (h) { current = { label: h[1], items: 0 }; groups.push(current); }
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

// ---------- topics and search ----------

export const prettyTag = tag => tag.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());

/** [[tag, count]] sorted by count, then name. */
export function tagCounts() {
  const counts = new Map();
  for (const lesson of state.lessons) for (const t of lesson.tags || []) counts.set(t, (counts.get(t) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export const lessonsForTag = tag => state.lessons.filter(l => (l.tags || []).includes(tag));

/** Lessons containing every word of the query (title, summary, why, scripts, action, tags). */
export function searchLessons(query) {
  const terms = String(query).toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return state.lessons.filter(lesson => {
    const hay = [lesson.title, lesson.summary, lesson.why, lesson.action, ...lesson.try, ...(lesson.tags || [])].join(' ').toLowerCase();
    return terms.every(t => hay.includes(t));
  });
}

/** Same lesson for everyone on a given date. */
export function tipOfTheDay(date = new Date()) {
  const day = date.toLocaleDateString('en-CA');
  let hash = 0;
  for (const ch of day) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return state.lessons[hash % state.lessons.length];
}

/** A random lesson the visitor has not practiced yet (any lesson once all are done). */
export function surpriseLesson() {
  const open = state.lessons.filter(l => !isPracticed(l.id));
  const pool = open.length ? open : state.lessons;
  return pool[Math.floor(Math.random() * pool.length)];
}

// ---------- streak, XP, levels, badges ----------

/** Consecutive days (ending today or yesterday) with at least one lesson practiced. */
export function learningStreak(now = new Date()) {
  const days = new Set(Object.values(state.store.practiced)
    .map(v => new Date(v)).filter(d => !isNaN(d)).map(d => d.toLocaleDateString('en-CA')));
  const day = new Date(now);
  if (!days.has(day.toLocaleDateString('en-CA'))) day.setDate(day.getDate() - 1);   // today isn't over yet
  let streak = 0;
  while (days.has(day.toLocaleDateString('en-CA'))) { streak++; day.setDate(day.getDate() - 1); }
  return streak;
}

export function gameStats() {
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

/** { index, number, name, xp, next, toNext, pct, … } (the icon field is Classic's; designs draw their own). */
export const levelNow = () => levelInfo(xpFor(gameStats()), maxXP({ lessons: state.lessons.length, scenarios: totalScenarios() }));

/** Records newly earned badges and returns them (empty when nothing new). */
export function checkBadges() {
  const fresh = [];
  for (const id of earnedBadges(gameStats())) {
    if (state.store.badges[id]) continue;
    state.store.badges[id] = new Date().toISOString();
    fresh.push(BADGES.find(b => b.id === id));
  }
  if (fresh.length) saveStore();
  return fresh;
}

/** The secret badge: the classic cheat code typed anywhere outside a text field. */
export const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
export function foundSecret() {
  state.store.konami = true;
  saveStore();
  return checkBadges();
}

// ---------- practice scenarios ----------

export const scenarioById = id => state.modules.flatMap(m => m.scenarios || []).find(s => s.id === id) || null;
export const moduleOfScenario = id => state.modules.find(m => (m.scenarios || []).some(s => s.id === id)) || null;

/**
 * Records an answer for this visit. The first best answer to a scenario earns XP for good.
 * Returns { correct, firstTime, option, levelUp, badges }.
 */
export function answerScenario(scenarioId, optionIndex) {
  const sc = scenarioById(scenarioId);
  if (!sc) return null;
  state.answers[scenarioId] = optionIndex;
  const option = sc.options[optionIndex];
  const firstTime = Boolean(option.correct && !state.store.solved[scenarioId]);
  let levelUp = null;
  let badges = [];
  if (firstTime) {
    const before = levelNow();
    state.store.solved[scenarioId] = true;
    badges = checkBadges();
    saveStore();
    const after = levelNow();
    if (after.index > before.index) levelUp = after;
  }
  return { correct: Boolean(option.correct), firstTime, option, levelUp, badges };
}

/** { total, answered, correct, done } for this visit's answers in a module. */
export function practiceScore(mod) {
  const list = mod.scenarios || [];
  const answered = list.filter(sc => state.answers[sc.id] != null);
  const correct = answered.filter(sc => sc.options[state.answers[sc.id]]?.correct).length;
  return { total: list.length, answered: answered.length, correct, done: Boolean(list.length) && answered.length === list.length };
}

export function resetPractice(mod) {
  for (const sc of mod.scenarios || []) delete state.answers[sc.id];
}

// ---------- backup and reset ----------

/** { filename, text } for a backup file of everything saved in this browser. */
export function backupFile() {
  const day = new Date().toLocaleDateString('en-CA');
  return { filename: `ascendant-progress-${day}.json`, text: serializeBackup(state.store, { version: state.version }) };
}

/** Downloads the backup file. Returns its name. */
export function downloadBackup() {
  const { filename, text } = backupFile();
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: filename }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

/**
 * Reads a backup file's text. Throws an Error with a message for the visitor when it is not one.
 * Returns { summary, counts, apply() }; call apply() once the visitor confirms.
 */
export function readBackup(text) {
  const { store, counts } = parseBackup(text);
  return {
    counts,
    summary: `${counts.practiced} practiced, ${counts.saved} saved, ${counts.notes} notes`,
    apply() {
      state.store = { ...store, lastSeenVersion: state.store.lastSeenVersion || store.lastSeenVersion };
      checkBadges();
      return saveStore();
    },
  };
}

export const hasProgress = () => Boolean(practicedCount() || Object.keys(state.store.saved).length || Object.keys(state.store.notes).length
  || Object.keys(state.store.solved).length);

/** Clears practiced and saved lessons, notes, scenarios and badges (keeps the "seen" version). */
export function resetProgress() {
  Object.assign(state.store, { practiced: {}, saved: {}, solved: {}, badges: {}, notes: {}, konami: false });
  state.answers = {};
  return saveStore();
}

// ---------- posters ----------

/** Draws a poster canvas marked data-poster="module:<id>" or "lesson:<id>"; class "thumb" draws it small. */
export function renderPoster(canvas) {
  const [kind, id] = canvas.dataset.poster.split(':');
  const opts = { version: state.version, siteUrl: ROOT_URL.href, scale: canvas.classList.contains('thumb') ? 0.5 : 2 };
  if (kind === 'lesson') {
    const lesson = state.lessonById.get(id);
    if (lesson) renderLessonInfographic(canvas, { ...opts, lesson, index: state.lessons.indexOf(lesson), mod: moduleOf(lesson) });
  } else {
    const mod = state.moduleById.get(id);
    if (mod) renderInfographic(canvas, { ...opts, mod });
  }
}

/** Downloads a drawn poster canvas as PNG. */
export async function downloadPoster(canvas) {
  const url = URL.createObjectURL(await canvasToBlob(canvas));
  const name = `ascendant-${canvas.dataset.poster.split(':')[1]}-v${state.version}.png`;
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return name;
}

export const canCopyImage = () => Boolean(window.ClipboardItem && navigator.clipboard?.write);
export const copyPoster = canvas => navigator.clipboard.write([new ClipboardItem({ 'image/png': canvasToBlob(canvas) })]);

// ---------- small helpers ----------

/** Copies text; falls back to a hidden textarea where the async clipboard is unavailable. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = Object.assign(document.createElement('textarea'), { value: text });
    area.style.cssText = 'position:fixed;opacity:0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

/** The light/dark theme the visitor picked ('light' | 'dark'), or null to follow the system. Shared by every design. */
export function savedTheme() {
  try { const t = localStorage.getItem(THEME_KEY); return t === 'light' || t === 'dark' ? t : null; } catch { return null; }
}
/** Applies and saves a theme; null follows the system again. */
export function setTheme(theme) {
  const root = document.documentElement;
  if (theme) root.dataset.theme = theme; else delete root.dataset.theme;
  try { if (theme) localStorage.setItem(THEME_KEY, theme); else localStorage.removeItem(THEME_KEY); } catch { /* blocked: this visit only */ }
}
export const effectiveTheme = () => document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

/** Parses the address after "#" into [path, …params] for the routes every design shares (see designs.js). */
export function parseRoute(hash = location.hash) {
  const path = decodeURIComponent(hash.replace(/^#/, '')) || '/';
  const table = [
    [/^\/?$/, 'home'],
    [/^\/module\/([\w-]+)(?:\/(lessons|practice|poster))?$/, 'module'],
    [/^\/lesson\/([\w-]+)(?:\/(read|poster))?$/, 'lesson'],
    [/^\/tag\/([\w-]+)$/, 'tag'],
    [/^\/saved$/, 'saved'],
    [/^\/changelog$/, 'changelog'],
    [/^\/infographics$/, 'infographics'],
    [/^\/infographic\/([\w-]+)$/, 'module-poster'],   // links from v1.1.0
  ];
  for (const [re, name] of table) {
    const m = path.match(re);
    if (m) return { name, params: m.slice(1), path };
  }
  return { name: 'not-found', params: [], path };
}
