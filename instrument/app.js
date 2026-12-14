// Ascendant · Instrument: views and router for the industrial design.
// Data, progress and rules come from the shared core (assets/js/core.js); this file only draws.
// ?v= query strings are rewritten by scripts/release.mjs so module caches bust on each release.
import { html, raw, render, escapeHTML } from '../assets/js/html.js?v=1.44.1';
import { renderMarkdown } from '../assets/js/markdown.js?v=1.44.1';
import { openPalette, paletteIsOpen, bindPaletteKeys } from '../assets/js/palette.js?v=1.44.1';
import * as core from '../assets/js/core.js?v=1.44.1';
import { icon } from './icons.js?v=1.44.1';

const { state } = core;
const main = document.getElementById('main');
const ic = (name, opts) => raw(icon(name, opts));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- typography helpers ----------

const pad = n => String(n).padStart(2, '0');
const modNo = mod => pad(core.moduleNumber(mod));
const folio = lesson => `${modNo(core.moduleOf(lesson))}.${lesson.index + 1}`;

// Typographic quotes and apostrophes for display text (copy buttons keep the original).
function smart(s) {
  return String(s ?? '')
    .replace(/(^|[\s(\[—-])"/g, '$1“').replace(/"/g, '”')
    .replace(/(^|[\s(\[—-])'/g, '$1‘').replace(/'/g, '’');
}
const t = s => smart(s);
// A "try saying" line with its [placeholders] marked.
const phrase = s => raw(escapeHTML(smart(s)).replace(/\[([^\]]+)\]/g, '<mark class="ph"><span class="br">[</span>$1<span class="br">]</span></mark>'));
// A title with its highlight word(s) underlined in orange.
function titled(item) {
  const title = smart(item.title);
  const h = item.highlight && smart(item.highlight);
  const i = h ? title.toLowerCase().indexOf(h.toLowerCase()) : -1;
  if (i < 0) return title;
  return html`${title.slice(0, i)}<em class="hl">${title.slice(i, i + h.length)}</em>${title.slice(i + h.length)}`;
}
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const fmtDay = iso => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const newTag = show => (show ? html` <span class="tag-new mono">NEW</span>` : '');

// ---------- toast ----------

let toastTimer;
function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}
const saveFailed = () => toast('Could not save. This browser may be blocking storage.');

// Announces what a change earned, most important first.
function announce(result, fallback) {
  if (!result.saved && result.saved !== undefined) return saveFailed();
  if (result.finishedAll) return toast(`All ${state.lessons.length} lessons practiced. The dial is at full scale.`);
  if (result.levelUp) return toast(`Level ${result.levelUp.number}: ${result.levelUp.name}.`);
  if (result.badges?.length) return toast(`Achievement: ${result.badges.map(b => b.name).join(', ')}.`);
  if (result.finishedModule) return toast(`Module ${modNo(result.finishedModule)} complete. All lights on.`);
  toast(fallback);
}

// ---------- shared pieces ----------

const ledClass = (lesson, next) => (core.isPracticed(lesson.id) ? 'on' : lesson === next ? 'nx' : '');
const led = cls => html`<i class="led ${cls}" aria-hidden="true"></i>`;

function leds(mod, next = core.nextLesson()) {
  return html`<span class="leds" aria-hidden="true">${mod.lessons.map(l => html`<i class="led ${ledClass(l, next)}"></i>`)}</span>`;
}

function crumbs(back, label, href = '#/') {
  return html`<div class="wrap crumbs"><a class="back" href="${href}">${ic('arrow-left')}${back}</a>${label ? html`<span class="mono crumb-l">${label}</span>` : ''}</div>`;
}

function updateBanner() {
  const from = core.updatedFrom();
  if (!from) return '';
  return html`
    <div class="wrap"><div class="banner panel" role="status">
      ${led('nx')}
      <p><strong>Updated to <span class="mono">v${state.version}</span></strong> since your last visit (<span class="mono">v${from}</span>). New lessons carry a <span class="tag-new mono">NEW</span> tag.</p>
      <a class="link" href="#/changelog">See what’s new</a>
      <button type="button" class="sq" data-action="dismiss-banner" aria-label="Dismiss the update notice">${ic('x')}</button>
    </div></div>`;
}

/** A lesson as one row of a numbered list: light, number, title and summary, status. */
function lessonRow(lesson, { showModule = false, next = core.nextLesson(), suffix = '' } = {}) {
  const done = core.isPracticed(lesson.id);
  const note = core.noteFor(lesson.id);
  const isNext = !done && lesson === next;
  return html`
    <li>
      <a class="row${done ? ' is-done' : ''}${isNext ? ' is-next' : ''}" href="#/lesson/${lesson.id}${suffix}">
        ${led(ledClass(lesson, next))}
        <span class="mono row-n">${folio(lesson)}</span>
        <span class="row-t">
          ${showModule ? html`<span class="row-m">${t(core.moduleOf(lesson).title)}</span>` : ''}
          <span class="row-h">${t(lesson.title)}${newTag(core.isNew(lesson))}</span>
          <span class="row-d">${t(lesson.summary)}</span>
        </span>
        <span class="row-s mono">
          ${note ? html`<span class="flag" title="Has a field note">${ic('pencil', { size: 16 })}<span class="sr">Has a field note.</span></span>` : ''}
          ${done ? 'DONE' : isNext ? 'NEXT' : ''}
        </span>
      </a>
    </li>`;
}

function topics(list, label) {
  return html`<nav class="topics" aria-label="${label}">${list.map(([tag, n]) => html`<a class="chip" href="#/tag/${tag}">${core.prettyTag(tag)} <span class="mono">${n}</span></a>`)}</nav>`;
}

function posterCanvas(key, className, label = '') {
  return html`<canvas class="poster ${className}" data-poster="${key}" ${raw(label ? `role="img" aria-label="${escapeHTML(label)}"` : 'aria-hidden="true"')}></canvas>`;
}

function posterPanel(key, label, hint) {
  return html`
    <section class="poster-panel" aria-label="Poster">
      <div class="poster-bar">
        <button type="button" class="go" data-action="download-poster" data-id="${key}">${ic('download')}Download PNG</button>
        ${core.canCopyImage() ? html`<button type="button" class="btn" data-action="copy-poster" data-id="${key}">${ic('copy')}Copy image</button>` : ''}
        <p class="hint">${hint}</p>
      </div>
      <div class="poster-frame">${posterCanvas(key, 'full', label)}</div>
    </section>`;
}

/** Tabs drawn as a segmented selector. items: [[href, label, count, current]] */
function segTabs(label, items) {
  return html`<nav class="seg tabs" aria-label="${label}">${items.map(([href, text, count, cur]) => html`
    <a href="${href}" ${raw(cur ? 'aria-current="page"' : '')}>${text}${count ? html` <span class="mono">${count}</span>` : ''}</a>`)}</nav>`;
}

// ---------- the dial ----------

function dial(done, total, { size = 'big', label } = {}) {
  const cx = 180, cy = 180, R = 150;
  const pt = (f, r) => { const a = (135 + 270 * f) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  const majors = new Set([0, Math.round(total / 4), Math.round(total / 2), Math.round(total * 3 / 4), total]);
  const bounds = new Set();
  let acc = 0;
  for (const m of state.modules) { acc += m.lessons.length; bounds.add(acc); }
  const out = [];
  for (let i = 0; i <= total; i++) {
    const major = majors.has(i);
    const len = major ? 18 : bounds.has(i) ? 10 : 5;
    const [x1, y1] = pt(i / total, R);
    const [x2, y2] = pt(i / total, R - len);
    out.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="tk${done && i <= done ? ' on' : ''}${major ? ' mj' : ''}"/>`);
    if (major) {
      const [nx, ny] = pt(i / total, R - 36);
      out.push(`<text x="${nx.toFixed(1)}" y="${(ny + 5).toFixed(1)}" class="num">${i}</text>`);
    }
  }
  const angle = 135 + 270 * (total ? done / total : 0);
  return html`<svg class="dial ${size}" viewBox="0 0 360 330" role="img" aria-label="${label || `Progress dial: ${done} of ${total} lessons practiced`}">
    <circle cx="180" cy="180" r="164" class="bezel"/>${raw(out.join(''))}
    <g class="needle" style="--a:${angle.toFixed(2)}deg"><line x1="180" y1="180" x2="322" y2="180"/></g>
    <circle cx="180" cy="180" r="11" class="hub"/>
    <text x="180" y="240" class="dial-read">${done}</text>
    <text x="180" y="264" class="unit">PRACTICED</text>
  </svg>`;
}

// ---------- home ----------

function howItWorks() {
  return html`
    <section class="wrap" aria-labelledby="how-title">
      <div class="panel how">
        <h2 class="label mono" id="how-title">How it works</h2>
        <ol class="how-steps">
          <li><span class="dot">1</span><strong>Read why it matters</strong><span>A short case for the habit, in about two minutes.</span></li>
          <li><span class="dot">2</span><strong>Borrow the words</strong><span>Lines to say, with the parts to fill in marked. Copy one with a tap.</span></li>
          <li><span class="dot">3</span><strong>Do one thing this week</strong><span>Flip the switch when it is done. The lesson is logged in My lessons.</span></li>
        </ol>
      </div>
    </section>`;
}

function readouts() {
  const lv = core.levelNow();
  const streak = core.learningStreak();
  const pct = lv.pct ?? 0;   // 0-100 within the current level
  return html`
    <dl class="readouts">
      <div><dt class="mono">PRACTICED</dt><dd><span class="mono big">${core.practicedCount()}</span><small class="mono"> / ${state.lessons.length}</small></dd></div>
      <div><dt class="mono">STREAK</dt><dd><span class="mono big">${streak}</span><small> ${streak === 1 ? 'day' : 'days'}</small></dd></div>
      <div><dt class="mono">LEVEL ${lv.number}</dt><dd><span class="lv">${lv.name}</span></dd></div>
      <div><dt class="mono">EXPERIENCE</dt><dd><span class="mono big">${lv.xp}</span><small> XP${lv.next ? ` · ${lv.toNext} to ${lv.next.name}` : ' · top level'}</small>
        <span class="meter" aria-hidden="true"><i style="width:${Math.min(100, Math.max(0, pct))}%"></i></span></dd></div>
    </dl>`;
}

/** The module bank: keys in course order; the current module is a big key, started ones are wide. */
function keyBank(next, finished) {
  const cur = finished ? null : core.moduleOf(next);
  return html`<ol class="bank">${state.modules.map(mod => {
    const d = core.moduleDone(mod);
    const total = mod.lessons.length;
    const status = core.moduleStatus(mod);
    const isCur = mod === cur;
    const kind = isCur ? 'k-cur' : status === 'started' ? 'k-wide' : status === 'done' ? 'k-done' : 'k-todo';
    const readout = status === 'done' ? 'COMPLETE' : d ? `${d} OF ${total}` : `${total} LESSONS`;
    return html`
      <li class="${kind}">
        <a class="key" href="#/module/${mod.id}">
          <span class="key-top"><span class="mono kn">${modNo(mod)}</span>${leds(mod, next)}</span>
          <span class="key-t">${t(mod.title)}${newTag(core.moduleIsNew(mod))}</span>
          ${isCur ? html`<span class="key-d">${t(mod.description)}</span>` : ''}
          <span class="mono key-s">${status === 'done' ? html`${ic('check', { size: 14 })}` : ''}${readout}${isCur ? ' · CURRENT' : ''}</span>
          <span class="sr">${d} of ${total} lessons practiced.</span>
        </a>
      </li>`;
  })}</ol>`;
}

function viewHome() {
  const done = core.practicedCount();
  const total = state.lessons.length;
  const next = core.nextLesson();
  const finished = done === total;
  const cur = core.moduleOf(next);
  const curDone = core.moduleDone(cur);
  const tip = core.tipOfTheDay();
  return html`
    ${updateBanner()}
    <section class="wrap" aria-labelledby="hero-title">
      <div class="panel hero">
        <div class="hero-copy">
          <p class="kicker tnum">Ascendant · v${state.version} · Released ${state.released}</p>
          <h1 id="hero-title">Lead before you’re asked.</h1>
          <p class="lede">Short, practical lessons for growing at work: why each habit matters, the exact words to try, and one thing to do this week.</p>
          <dl class="spec">
            <div><dt class="mono">MODULES</dt><dd class="mono">${state.modules.length}</dd></div>
            <div><dt class="mono">LESSONS</dt><dd class="mono">${total}</dd></div>
            <div><dt class="mono">SCENARIOS</dt><dd class="mono">${core.totalScenarios()}</dd></div>
          </dl>
        </div>
        <div class="hero-dial">${dial(done, total)}</div>
      </div>
    </section>

    ${done ? '' : howItWorks()}

    <div class="wrap duo">
      <section class="panel next" aria-labelledby="nx">
        <h2 class="label mono" id="nx">${finished ? 'Review' : done ? 'Up next' : 'First lesson'}</h2>
        <h3 class="next-t"><a href="#/lesson/${next.id}">${titled(next)}</a></h3>
        <p class="next-s">${t(next.summary)}</p>
        <div class="next-row">
          <a class="go" href="#/lesson/${next.id}">${finished ? 'Open lesson' : done ? 'Continue' : 'Start lesson'}${ic('arrow-right')}</a>
          <button type="button" class="btn" data-action="surprise">${ic('shuffle')}Surprise me</button>
        </div>
        <p class="mono meta">${folio(next)} · LESSON ${next.index + 1} OF ${cur.lessons.length} · ${core.readingMinutes(next)} MIN</p>
      </section>
      <section class="panel cur" aria-labelledby="cm">
        <h2 class="label mono" id="cm">Module ${modNo(cur)} · ${curDone} of ${cur.lessons.length}</h2>
        <p class="cur-t"><a href="#/module/${cur.id}">${t(cur.title)}</a></p>
        <ol class="steps">${cur.lessons.map(l => html`
          <li><a class="step ${ledClass(l, next)}" href="#/lesson/${l.id}">${led(ledClass(l, next))}<span class="mono">${folio(l)}</span><span class="step-t">${t(l.title)}</span>${core.isPracticed(l.id) ? html`<span class="sr">practiced</span>` : l === next ? html`<span class="sr">next</span>` : ''}</a></li>`)}
        </ol>
      </section>
    </div>

    ${done ? html`<section class="wrap" aria-label="Your readings"><div class="panel strip">${readouts()}</div></section>` : ''}

    <section class="wrap mods" aria-labelledby="am">
      <div class="mods-head">
        <h2 id="am">All modules</h2>
        <p class="mono key-legend" aria-hidden="true"><span>${led('on')}PRACTICED</span><span>${led('nx')}NEXT</span><span>${led('')}NOT YET</span></p>
      </div>
      <div class="bank-plate">${keyBank(next, finished)}</div>
    </section>

    <div class="wrap duo lower">
      <section class="panel today" aria-labelledby="td">
        <h2 class="label mono" id="td">Today’s lesson · ${folio(tip)}</h2>
        <h3 class="today-t"><a href="#/lesson/${tip.id}">${t(tip.title)}</a></h3>
        <p class="next-s">${t(tip.summary)}</p>
        ${sayList(tip.try.slice(0, 1), 'today')}
      </section>
      <section class="panel find" aria-labelledby="fd">
        <h2 class="label mono" id="fd">Find a lesson</h2>
        <div class="field">
          ${ic('search')}
          <label class="sr" for="search">Search lessons</label>
          <input type="search" id="search" placeholder="Try “feedback” or “bad news”" autocomplete="off" aria-describedby="search-status">
        </div>
        <p class="search-status" id="search-status" role="status" aria-live="polite"></p>
        <ol class="rows" id="search-results"></ol>
        ${topics(core.tagCounts().slice(0, 12), 'Browse by topic')}
      </section>
    </div>`;
}

function bindSearch() {
  const input = document.getElementById('search');
  if (!input) return;
  const results = document.getElementById('search-results');
  const status = document.getElementById('search-status');
  input.addEventListener('input', () => {
    const q = input.value.trim();
    if (!q) { results.innerHTML = ''; status.textContent = ''; return; }
    const found = core.searchLessons(q);
    status.textContent = found.length
      ? `${plural(found.length, 'lesson')} match “${q}”.${found.length > 20 ? ' Showing the first 20.' : ''}`
      : `No lessons match “${q}”. Try a broader word, or pick a topic below.`;
    render(results, html`${found.slice(0, 20).map(l => lessonRow(l, { showModule: true }))}`);
  });
}

// ---------- "try saying" ----------

function sayList(lines, key) {
  return html`<ol class="wells">${lines.map((s, i) => html`
    <li class="well">
      <span class="mono line-n">LINE ${i + 1}</span>
      <p>${phrase(s)}</p>
      <button type="button" class="sq copy" data-action="copy" data-text="${s}" aria-label="Copy line ${i + 1}${key === 'today' ? ' of today’s lesson' : ''}">${ic('copy')}<span class="sq-done">${ic('check')}</span></button>
    </li>`)}</ol>`;
}

// ---------- module ----------

function viewModule(id, tab = 'lessons') {
  const mod = state.moduleById.get(id);
  if (!mod) return viewNotFound();
  const done = core.moduleDone(mod);
  const total = mod.lessons.length;
  const next = core.nextInModule(mod);
  const scen = mod.scenarios?.length || 0;
  if (tab === 'practice' && !scen) tab = 'lessons';
  const { prev: pm, next: nm } = core.moduleNeighbors(mod);
  const base = `#/module/${mod.id}`;

  return html`
    ${crumbs('All modules', `MODULE ${core.moduleNumber(mod)} OF ${state.modules.length}`)}
    <section class="wrap" aria-labelledby="mod-title">
      <div class="panel mod-head">
        <div class="plate" aria-hidden="true"><span class="mono plate-n">${modNo(mod)}</span>${leds(mod)}</div>
        <div class="mod-body">
          <p class="label mono">${plural(total, 'lesson')}${scen ? ` · ${plural(scen, 'scenario')}` : ''}</p>
          <h1 id="mod-title" class="mod-t">${t(mod.title)}${newTag(core.moduleIsNew(mod))}</h1>
          <p class="sum">${t(mod.description)}</p>
          <div class="mod-progress">
            <span class="mono">${done} OF ${total} PRACTICED${next ? '' : ' · COMPLETE'}</span>
            ${next ? html`<a class="go" href="#/lesson/${next.id}">${done ? 'Continue' : 'Start this module'}${ic('arrow-right')}</a>` : ''}
          </div>
          ${mod.credit ? html`<p class="credit">${mod.credit.url ? html`<a class="link" href="${mod.credit.url}" target="_blank" rel="noopener">${t(mod.credit.text)}</a>` : t(mod.credit.text)}</p>` : ''}
        </div>
      </div>
    </section>

    <div class="wrap mod-main">
      ${segTabs('Module views', [
        [base, 'Lessons', total, tab === 'lessons'],
        ...(scen ? [[`${base}/practice`, 'Practice', scen, tab === 'practice']] : []),
        [`${base}/poster`, 'Poster', 0, tab === 'poster'],
      ])}
      <div class="panel mod-panel">
        ${tab === 'lessons' ? html`<ol class="rows">${mod.lessons.map(l => lessonRow(l, { next: next || null }))}</ol>` : ''}
        ${tab === 'practice' ? practicePanel(mod) : ''}
        ${tab === 'poster' ? posterPanel(`module:${mod.id}`, `Poster for ${mod.title}`, 'Select a tip on the poster to open that lesson.') : ''}
      </div>
    </div>

    <nav class="wrap pn" aria-label="Modules">
      ${pm ? html`<a class="key pv" href="#/module/${pm.id}" data-pager="prev"><span class="mono">${ic('arrow-left', { size: 16 })}MODULE ${modNo(pm)}</span><span class="key-t">${t(pm.title)}</span></a>` : html`<span></span>`}
      ${nm ? html`<a class="key nx" href="#/module/${nm.id}" data-pager="next"><span class="mono">MODULE ${modNo(nm)}${ic('arrow-right', { size: 16 })}</span><span class="key-t">${t(nm.title)}</span></a>`
        : html`<a class="key nx" href="#/" data-pager="next"><span class="mono">ALL MODULES${ic('arrow-right', { size: 16 })}</span><span class="key-t">This is the last module</span></a>`}
    </nav>
    <p class="wrap kbd-hint">The ← and → keys move between modules.</p>`;
}

function practicePanel(mod) {
  return html`
    <section class="practice" aria-labelledby="practice-title">
      <h2 id="practice-title" class="sec-h">What would you do?</h2>
      ${scoreLine(mod)}
      <div class="scenarios">${mod.scenarios.map((sc, i) => html`
        <div class="scenario" data-scenario="${sc.id}">
          <fieldset>
            <legend><span class="dot">${i + 1}</span><span>${t(sc.prompt)}</span></legend>
            <div class="options">${sc.options.map((opt, j) => html`
              <button type="button" class="option" data-action="answer" data-scenario="${sc.id}" data-option="${j}">
                <span class="cap mono" aria-hidden="true">${String.fromCharCode(65 + j)}</span>
                <span class="ot">${t(opt.text)}</span>
              </button>`)}
            </div>
          </fieldset>
        </div>`)}
      </div>
    </section>`;
}

function scoreLine(mod) {
  const s = core.practiceScore(mod);
  return html`
    <div class="score" data-score="${mod.id}" aria-live="polite">
      <p><strong class="mono">${s.done ? (s.correct === s.total ? `ALL ${s.total} BEST ANSWERS` : `${s.correct} OF ${s.total} BEST ANSWERS`) : `${s.answered} OF ${s.total} ANSWERED · ${s.correct} BEST`}</strong>
        <span>${s.done ? 'Try again to lock it in, or move on to the next module.' : 'Pick what you would do. You see why after you answer.'}</span></p>
      ${s.answered ? html`<button type="button" class="btn" data-action="reset-practice" data-id="${mod.id}">${ic('reset')}Try again</button>` : ''}
    </div>`;
}

function paintAnswer(card, sc, chosen) {
  card.classList.add('answered');
  card.querySelectorAll('.option').forEach((btn, i) => {
    const opt = sc.options[i];
    btn.setAttribute('aria-disabled', 'true');   // not disabled, so focus stays on the chosen answer
    if (opt.correct) btn.classList.add('correct');
    if (i === chosen && !opt.correct) btn.classList.add('wrong');
    if (i === chosen) btn.classList.add('chosen');
    if (i === chosen || opt.correct) {
      render(btn, html`<span class="cap" aria-hidden="true">${opt.correct ? ic('check', { size: 18 }) : ic('x', { size: 18 })}</span>
        <span class="ot">${t(opt.text)}<span class="fb"><strong>${opt.correct ? 'Best answer. ' : 'Not the best choice. '}</strong>${t(opt.feedback)}</span></span>`);
    }
  });
}

function restoreAnswers() {
  main.querySelectorAll('.scenario[data-scenario]').forEach(card => {
    const id = card.dataset.scenario;
    if (state.answers[id] != null) paintAnswer(card, core.scenarioById(id), state.answers[id]);
  });
}

// ---------- lesson ----------

const STEPS = [['why', 'Why it matters', 'Why'], ['say', 'Try saying', 'Say'], ['do', 'Do this week', 'Do'], ['notes', 'Field notes', 'Notes']];

function viewLesson(id, tab = 'read') {
  const lesson = state.lessonById.get(id);
  if (!lesson) return viewNotFound();
  const mod = core.moduleOf(lesson);
  const done = core.isPracticed(id);
  const saved = core.isSaved(id);
  const { prev, next } = core.lessonNeighbors(lesson);
  const suffix = tab === 'poster' ? '/poster' : '';
  const note = core.noteFor(id);
  const updated = core.noteUpdated(id);
  const lastInModule = lesson.index === mod.lessons.length - 1;
  const upNext = core.nextLesson();
  const reading = tab === 'read';

  return html`
    ${crumbs(html`<span class="mono">${modNo(mod)}</span> ${t(mod.title)}`, `LESSON ${lesson.index + 1} OF ${mod.lessons.length} · ${core.readingMinutes(lesson)} MIN`, `#/module/${mod.id}`)}
    <div class="wrap lesson">
      <aside class="side" aria-label="This module">
        <div class="panel side-in">
          <p class="mono side-n">LESSON ${folio(lesson)}</p>
          ${reading ? html`<nav aria-label="Steps in this lesson"><ol class="ctrl">${STEPS.map(([k, label], i) => html`
            <li><a href="#${k}" data-step="${k}"><span class="dot">${i + 1}</span>${label}</a></li>`)}</ol></nav>` : ''}
          <nav aria-labelledby="in-mod"><p class="mono side-h" id="in-mod">IN THIS MODULE</p>
            <ol class="mlist">${mod.lessons.map(l => html`
              <li><a class="${l === lesson ? 'is-here' : ''}" href="#/lesson/${l.id}${suffix}" ${raw(l === lesson ? 'aria-current="page"' : '')}>
                ${led(ledClass(l, upNext))}<span class="mono">${folio(l)}</span><span>${t(l.title)}</span>${core.isPracticed(l.id) ? html`<span class="sr">practiced</span>` : ''}
              </a></li>`)}
            </ol>
            ${mod.scenarios?.length ? html`<a class="side-link" href="#/module/${mod.id}/practice">${ic('target', { size: 18 })}Practice this module</a>` : ''}
          </nav>
        </div>
      </aside>

      <article class="panel read" aria-labelledby="lesson-title">
        <h1 id="lesson-title">${titled(lesson)}</h1>
        <p class="sum">${t(lesson.summary)}</p>
        <p class="l-meta">
          ${core.isNew(lesson) ? html`<span class="tag-new mono">NEW</span>` : ''}
          ${done ? html`<span class="mono ok">${led('on')}PRACTICED ${fmtDay(state.store.practiced[id]).toUpperCase()}</span>` : ''}
          ${saved ? html`<span class="mono">${ic('bookmark', { size: 16 })}SAVED</span>` : ''}
        </p>

        ${segTabs('Lesson views', [[`#/lesson/${id}`, 'Read', 0, reading], [`#/lesson/${id}/poster`, 'Poster', 0, !reading]])}

        ${reading ? html`
          <nav class="stepbar" aria-label="Steps in this lesson"><ol>${STEPS.map(([k, , short], i) => html`
            <li><a href="#${k}" data-step="${k}"><span class="dot">${i + 1}</span>${short}</a></li>`)}</ol></nav>

          <section id="why" class="sec" aria-labelledby="why-h"><h2 id="why-h"><span class="dot">1</span>Why it matters</h2><p class="body">${t(lesson.why)}</p></section>

          <section id="say" class="sec" aria-labelledby="say-h"><h2 id="say-h"><span class="dot">2</span>Try saying</h2>
            ${sayList(lesson.try, 'lesson')}
            <p class="hint">Words in <mark class="ph"><span class="br">[</span>brackets<span class="br">]</span></mark> are yours to fill in.</p>
          </section>

          <section id="do" class="sec" aria-labelledby="do-h"><h2 id="do-h"><span class="dot">3</span>Do this week</h2>
            <div class="act${done ? ' is-on' : ''}">
              <p class="act-t" id="act-t">${t(lesson.action)}</p>
              <div class="act-ctl">
                <button class="switch" type="button" role="switch" id="sw" data-action="practiced" data-id="${id}" aria-checked="${String(done)}" aria-labelledby="act-t" aria-describedby="act-s">
                  <span class="sw-track"><span class="sw-thumb"></span></span>
                </button>
                <span class="sw-l" aria-hidden="true">${done ? 'Done' : 'Not yet'}</span>
                ${led(done ? 'on' : '')}
              </div>
              <p class="act-s mono" id="act-s" aria-live="polite">${done ? `LOGGED ${fmtDay(state.store.practiced[id]).toUpperCase()}. SWITCH OFF TO UNDO.` : 'SWITCH ON WHEN DONE. THE LESSON IS LOGGED.'}</p>
            </div>
          </section>

          <section id="notes" class="sec" aria-labelledby="note-h"><h2 id="note-h"><span class="dot">4</span><label for="note">Field notes</label></h2>
            <p class="hint" id="note-help">What happened when you tried it? Notes stay in this browser and show in My lessons.</p>
            <textarea id="note" class="note" data-note="${id}" rows="4" maxlength="2000" aria-describedby="note-help note-status" placeholder="For example: used the first line in Tuesday’s one-to-one.">${note}</textarea>
            <p class="note-status mono" id="note-status" role="status" aria-live="polite">${updated ? `SAVED ${fmtDay(updated).toUpperCase()}` : ''}</p>
          </section>`
        : posterPanel(`lesson:${id}`, `Poster for ${lesson.title}`, 'Share it with your team, or print it for your desk.')}

        ${lesson.tags?.length ? html`<div class="sec tags-sec"><h2>Topics</h2>${topics(lesson.tags.map(tag => [tag, core.lessonsForTag(tag).length]), 'Topics of this lesson')}</div>` : ''}

        <div class="btn-row actions">
          <button type="button" class="btn" data-action="saved" data-id="${id}" aria-pressed="${String(saved)}">${ic('bookmark')}${saved ? 'Saved for later' : 'Save for later'}</button>
          <button type="button" class="btn" data-action="copy-link">${ic('link')}Copy link</button>
        </div>
      </article>
    </div>

    <nav class="wrap pn lesson-pn" aria-label="Previous and next lesson">
      ${prev ? html`<a class="key pv" href="#/lesson/${prev.id}${suffix}" data-pager="prev"><span class="mono">${ic('arrow-left', { size: 16 })}PREVIOUS · ${folio(prev)}</span><span class="key-t">${t(prev.title)}</span></a>` : html`<span></span>`}
      ${lastInModule && mod.scenarios?.length && reading
        ? html`<a class="key nx" href="#/module/${mod.id}/practice" data-pager="next"><span class="mono">PRACTICE · MODULE ${modNo(mod)}${ic('arrow-right', { size: 16 })}</span><span class="key-t">Test yourself on this module</span></a>`
        : next ? html`<a class="key nx" href="#/lesson/${next.id}${suffix}" data-pager="next"><span class="mono">NEXT · ${folio(next)}${ic('arrow-right', { size: 16 })}</span><span class="key-t">${t(next.title)}</span></a>` : html`<span></span>`}
    </nav>
    <p class="wrap kbd-hint lesson-hint">The ← and → keys move between lessons.</p>`;
}

function bindNotes() {
  const area = main.querySelector('textarea[data-note]');
  if (!area) return;
  const status = document.getElementById('note-status');
  let timer;
  area.addEventListener('input', () => {
    const ok = core.setNote(area.dataset.note, area.value);
    clearTimeout(timer);
    status.textContent = 'SAVING…';
    timer = setTimeout(() => {
      status.textContent = !ok ? 'COULD NOT SAVE: THIS BROWSER IS BLOCKING STORAGE.' : area.value.trim() ? 'SAVED IN THIS BROWSER' : 'NOTE CLEARED';
    }, 500);
  });
}

// ---------- topic ----------

function viewTag(tag) {
  const lessons = core.lessonsForTag(tag);
  if (!lessons.length) return viewNotFound();
  const mods = new Set(lessons.map(l => l.moduleId)).size;
  return html`
    ${crumbs('All modules', 'TOPIC')}
    <div class="wrap page">
      <header class="page-head">
        <h1>${core.prettyTag(tag)}</h1>
        <p class="sum">${plural(lessons.length, 'lesson')} across ${plural(mods, 'module')}.</p>
      </header>
      <div class="panel page-panel"><ol class="rows">${lessons.map(l => lessonRow(l, { showModule: true }))}</ol></div>
      <section class="panel page-panel" aria-labelledby="ot"><h2 class="sec-h" id="ot">Other topics</h2>
        ${topics(core.tagCounts().filter(([x]) => x !== tag).slice(0, 14), 'Other topics')}</section>
    </div>`;
}

// ---------- my lessons ----------

function logGroups() {
  const today = new Date();
  const key = d => d.toLocaleDateString('en-CA');
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const label = d => (!d.getTime() ? 'Earlier'
    : key(d) === key(today) ? 'Today' : key(d) === key(yesterday) ? 'Yesterday'
    : d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric' }));
  const entries = state.lessons.filter(l => core.isPracticed(l.id))
    .map(l => { const d = new Date(state.store.practiced[l.id]); return { lesson: l, date: isNaN(d) ? new Date(0) : d }; })
    .sort((a, b) => b.date - a.date);
  const groups = [];
  for (const e of entries) {
    const l = label(e.date);
    if (groups.at(-1)?.label !== l) groups.push({ label: l, items: [] });
    groups.at(-1).items.push(e);
  }
  return groups;
}

function viewSaved() {
  const saved = state.lessons.filter(l => core.isSaved(l.id));
  const groups = logGroups();
  const done = core.practicedCount();
  const notes = state.lessons.filter(l => core.noteFor(l.id) && !core.isPracticed(l.id));
  const earned = state.store.badges;
  const unlocked = core.BADGES.filter(b => earned[b.id]).length;
  const theme = core.savedTheme() || 'system';
  return html`
    <div class="wrap page">
      <header class="page-head">
        <h1>My lessons</h1>
        <p class="sum">What you have practiced, saved and noted, your achievements and your settings. Everything stays in this browser.</p>
      </header>

      <section class="panel page-panel mine-top" aria-label="Your readings">
        <div class="mine-dial">${dial(done, state.lessons.length, { size: 'small' })}</div>
        ${readouts()}
      </section>

      <section class="panel page-panel" aria-labelledby="sv"><h2 class="sec-h" id="sv">Saved for later <span class="mono count">${saved.length}</span></h2>
        ${saved.length ? html`<ol class="rows">${saved.map(l => lessonRow(l, { showModule: true }))}</ol>`
          : html`<p class="empty">Nothing saved yet. Use <strong>Save for later</strong> on any lesson to keep it here.</p>`}
      </section>

      <section class="panel page-panel" aria-labelledby="lg"><h2 class="sec-h" id="lg">Practice log, with field notes <span class="mono count">${done}</span></h2>
        ${groups.length ? html`<div class="log">${groups.map(g => html`
          <section class="log-day" aria-label="${g.label}"><h3 class="mono">${g.label.toUpperCase()}</h3>
            <ol>${g.items.map(({ lesson, date }) => {
              const note = core.noteFor(lesson.id);
              return html`<li>
                <span class="mono log-time">${date.getTime() ? date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : ''}</span>
                <div>${led('on')}<a href="#/lesson/${lesson.id}"><span class="mono">${folio(lesson)}</span> ${t(lesson.title)}</a>
                  <span class="log-m">${t(core.moduleOf(lesson).title)}</span>
                  ${note ? html`<blockquote class="log-note">${ic('pencil', { size: 16 })}<span>${note}</span></blockquote>` : ''}</div>
              </li>`;
            })}</ol>
          </section>`)}</div>`
          : html`<div class="empty"><p>Your log is empty. Open a lesson, do the one thing it asks this week, then flip the switch.</p>
              <a class="go" href="#/lesson/${core.nextLesson().id}">Open your first lesson${ic('arrow-right')}</a></div>`}
        ${notes.length ? html`<h3 class="sec-h small">Notes on lessons not yet practiced</h3>
          <ol class="log-notes">${notes.map(l => html`<li><a href="#/lesson/${l.id}"><span class="mono">${folio(l)}</span> ${t(l.title)}</a>
            <blockquote class="log-note">${ic('pencil', { size: 16 })}<span>${core.noteFor(l.id)}</span></blockquote></li>`)}</ol>` : ''}
      </section>

      <section class="panel page-panel" aria-labelledby="ac"><h2 class="sec-h" id="ac">Achievements <span class="mono count">${unlocked} OF ${core.BADGES.length}</span></h2>
        <ol class="badges">${core.BADGES.map(b => {
          const got = Boolean(earned[b.id]);
          const hidden = b.secret && !got;
          return html`<li class="${got ? 'got' : ''}">
            ${led(got ? 'on' : '')}
            <span class="bt"><strong>${hidden ? 'Secret' : b.name}</strong><span>${hidden ? 'Hint: an old, famous cheat code' : b.desc}</span></span>
            <span class="bs mono">${got ? `ON ${fmtDay(earned[b.id]).toUpperCase()}` : hidden ? html`${ic('lock', { size: 14 })}LOCKED` : 'LOCKED'}</span>
          </li>`;
        })}</ol>
      </section>

      <section class="panel page-panel" aria-labelledby="st"><h2 class="sec-h" id="st">Settings</h2>
        <fieldset class="setting">
          <legend>Theme</legend>
          <div class="seg radios">${[['system', 'Match this device'], ['light', 'Light'], ['dark', 'Dark']].map(([v, label]) => html`
            <label><input type="radio" name="theme" value="${v}" data-action="theme-choice" ${raw(theme === v ? 'checked' : '')}><span>${label}</span></label>`)}
          </div>
        </fieldset>
        <div class="setting">
          <p class="legend" id="design-setting">Design</p>
          <p class="hint">Five looks, one set of lessons. Your progress, saved lessons and notes come with you.</p>
          <div class="design-switch in-page" data-design-switch></div>
        </div>
      </section>

      <section class="panel page-panel" aria-labelledby="bk"><h2 class="sec-h" id="bk">Back up your progress</h2>
        <p class="body">Progress lives only in this browser. Save a backup file to keep it safe, or to move it to another browser or computer.</p>
        <div class="btn-row">
          <button type="button" class="go" data-action="export">${ic('download')}Save backup file</button>
          <label class="btn" for="import-file">${ic('upload')}Load a backup</label>
          <input type="file" id="import-file" class="sr" accept="application/json,.json">
          ${core.hasProgress() ? html`<button type="button" class="btn danger" data-action="reset">${ic('reset')}Reset my progress</button>` : ''}
        </div>
        <p class="backup-status" id="backup-status" role="status" aria-live="polite"></p>
      </section>
    </div>`;
}

async function importBackup(file) {
  const status = document.getElementById('backup-status');
  try {
    const backup = core.readBackup(await file.text());
    if (!confirm(`Load this backup (${backup.summary})? It replaces the progress in this browser.`)) return;
    if (!backup.apply()) return saveFailed();
    await route({ keepScroll: true });
    const after = document.getElementById('backup-status');
    if (after) after.textContent = `Backup loaded: ${backup.summary}.`;
    toast('Backup loaded.');
  } catch (err) {
    if (status) { status.textContent = err.message; status.classList.add('error'); }
  }
}

// ---------- what's new ----------

async function viewChangelog() {
  const { ok, releases } = await core.loadChangelog();
  return html`
    <div class="wrap page">
      <header class="page-head">
        <h1>What’s new</h1>
        <p class="sum">Version <span class="mono">${state.version}</span>, released <span class="mono">${state.released}</span>. ${ok ? `${releases.length} releases, newest first.` : 'The changelog could not be loaded. Check your connection and reload the page.'}</p>
      </header>
      ${ok ? html`<div class="rel-tools"><button type="button" class="btn" data-action="changelog-toggle">${ic('plus')}Expand all</button></div>` : ''}
      <div class="releases">${releases.map((r, i) => html`
        <details class="release panel" ${raw(i === 0 ? 'open' : '')}>
          <summary>
            ${led(i === 0 ? 'nx' : '')}
            <span class="rv mono">v${r.version}</span>
            <span class="rd mono">${r.date}</span>
            ${i === 0 ? html`<span class="tag-new mono">LATEST</span>` : ''}
            <span class="rc mono">${r.groups.map(g => html`<span>${g.label.toUpperCase()} ${g.items}</span>`)}</span>
            <span class="chev" aria-hidden="true">${ic('plus', { size: 18 })}</span>
          </summary>
          <div class="md">${raw(renderMarkdown(r.body))}</div>
        </details>`)}
      </div>
    </div>`;
}

// ---------- posters ----------

function viewInfographics() {
  return html`
    <div class="wrap page">
      <header class="page-head">
        <h1>Posters</h1>
        <p class="sum">A one-page poster for each of the ${state.modules.length} modules, and one for every lesson inside them. Download one, paste it into a chat or print it for your team.</p>
      </header>
      <ol class="poster-grid">${state.modules.map(mod => html`
        <li><a class="poster-key" href="#/module/${mod.id}/poster">
          <span class="pf">${posterCanvas(`module:${mod.id}`, 'thumb')}</span>
          <span class="pk-n mono">${modNo(mod)} · ${plural(mod.lessons.length, 'TIP').toUpperCase()}</span>
          <span class="pk-t">${t(mod.infographic?.title || mod.title)}${newTag(core.moduleIsNew(mod))}</span>
        </a></li>`)}
      </ol>
    </div>`;
}

async function sharePoster(action, key, button) {
  const canvas = main.querySelector(`canvas[data-poster="${CSS.escape(key)}"]`);
  if (!canvas) return;
  button.disabled = true;
  try {
    if (action === 'copy-poster') { await core.copyPoster(canvas); toast('Poster copied. Paste it anywhere.'); }
    else { await core.downloadPoster(canvas); toast('Poster downloaded.'); }
  } catch (err) {
    console.error(err);
    toast(action === 'copy-poster' ? 'Copy failed. Try Download instead.' : 'Download failed. Try again.');
  }
  button.disabled = false;
}

// ---------- not found ----------

function viewNotFound() {
  return html`
    <div class="wrap page">
      <div class="panel nf">
        <div class="nf-dial">${dial(0, state.lessons.length || 1, { size: 'small', label: 'A dial reading zero' })}</div>
        <div>
          <p class="label mono">ERROR 404 · NO SIGNAL</p>
          <h1>Nothing at this address</h1>
          <p class="sum">There is no page here. It may have moved, or the link may be mistyped.</p>
          <p><a class="go" href="#/">Back to all modules${ic('arrow-right')}</a></p>
        </div>
      </div>
    </div>`;
}

// ---------- theme ----------

const themeButton = document.getElementById('theme-toggle');
function paintTheme() {
  const dark = core.effectiveTheme() === 'dark';
  themeButton.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#141413' : '#e6e5e0');
}
themeButton.addEventListener('click', () => {
  core.setTheme(core.effectiveTheme() === 'dark' ? 'light' : 'dark');
  paintTheme();
  const radio = main.querySelector(`input[name="theme"][value="${core.savedTheme() || 'system'}"]`);
  if (radio) radio.checked = true;
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintTheme);

// ---------- quick search ----------

function paletteItems() {
  const pages = [
    ['Learn', '#/', 'All modules and your progress'],
    ['Posters', '#/infographics', 'Every module poster'],
    ['My lessons', '#/saved', 'Practiced, saved, notes and settings'],
    ['What’s new', '#/changelog', 'Changelog'],
  ].map(([title, href, sub]) => ({ title, href, icon: 'page', sub: `Page · ${sub}`, featured: true }));
  const modules = state.modules.map(m => ({ title: m.title, href: `#/module/${m.id}`, icon: 'module', sub: `Module ${modNo(m)} · ${plural(m.lessons.length, 'lesson')}`, featured: true }));
  const topicItems = core.tagCounts().map(([tag, n]) => ({ title: core.prettyTag(tag), href: `#/tag/${tag}`, icon: 'topic', sub: `Topic · ${plural(n, 'lesson')}` }));
  const lessons = state.lessons.map(l => ({ title: l.title, href: `#/lesson/${l.id}`, icon: core.isPracticed(l.id) ? 'check' : 'lesson', sub: `Lesson ${folio(l)} · ${l.summary}` }));
  const surprise = { title: 'Surprise me', href: `#/lesson/${core.surpriseLesson().id}`, icon: 'shuffle', sub: 'Open a random lesson you have not practiced', featured: true };
  return [surprise, ...pages, ...modules, ...topicItems, ...lessons];
}
const showPalette = () => openPalette(paletteItems, { icon: name => icon(name, { size: 18 }), placeholder: 'Jump to a lesson, module or topic…' });
bindPaletteKeys(showPalette);

// ---------- router ----------

let firstRender = true;

async function route({ keepScroll = false } = {}) {
  const r = core.parseRoute();
  const [a, b] = r.params;
  let view;
  let nav = 'home';
  switch (r.name) {
    case 'home': view = viewHome(); break;
    case 'module': view = viewModule(a, b || 'lessons'); break;
    case 'module-poster': view = viewModule(a, 'poster'); nav = 'infographics'; break;
    case 'lesson': view = viewLesson(a, b === 'poster' ? 'poster' : 'read'); break;
    case 'tag': view = viewTag(a); break;
    case 'saved': view = viewSaved(); nav = 'saved'; break;
    case 'changelog': view = await viewChangelog(); nav = 'changelog'; break;
    case 'infographics': view = viewInfographics(); nav = 'infographics'; break;
    default: view = viewNotFound(); nav = null;
  }
  const focusKey = keepScroll ? focusSelector(document.activeElement) : null;
  const y = scrollY;

  render(main, view);
  document.body.dataset.view = r.name;
  main.querySelectorAll('canvas[data-poster]').forEach(core.renderPoster);
  restoreAnswers();
  bindSearch();
  bindNotes();
  window.AscendantDesigns?.mount?.();
  document.getElementById('import-file')?.addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (file) importBackup(file);
    e.target.value = '';
  });
  document.querySelectorAll('[data-nav]').forEach(el => {
    if (el.dataset.nav === nav) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });
  const h1 = main.querySelector('h1');
  document.title = h1 && r.name !== 'home' ? `${h1.textContent.trim()} · Ascendant` : `Ascendant v${state.version} · Lead before you’re asked`;

  if (keepScroll) {
    main.classList.add('settled');
    window.scrollTo(0, y);
    if (focusKey) main.querySelector(focusKey)?.focus({ preventScroll: true });
  } else {
    main.classList.remove('settled');
    if (!firstRender) {
      window.scrollTo(0, 0);
      if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
      enter();
    }
  }
  firstRender = false;
}

// Re-rendering replaces the control that was used; find its replacement to keep keyboard focus.
function focusSelector(el) {
  if (!el || !main.contains(el)) return null;
  if (el.id) return `#${CSS.escape(el.id)}`;
  if (el.dataset.action) return `[data-action="${el.dataset.action}"]${el.dataset.id ? `[data-id="${CSS.escape(el.dataset.id)}"]` : ''}`;
  return null;
}

// A short page transition: the new page powers on (fades up 6px, about 200ms). Reduced motion: none.
function enter() {
  if (reduceMotion.matches) return;
  main.classList.remove('enter');
  void main.offsetWidth;
  main.classList.add('enter');
}
main.addEventListener('animationend', e => { if (e.target === main) main.classList.remove('enter'); });

window.addEventListener('hashchange', () => {
  // Skip-link and in-lesson step anchors (#why, #say…) keep the current page.
  if (location.hash && !location.hash.startsWith('#/')) return;
  route();
});

// ---------- events ----------

main.addEventListener('change', event => {
  const el = event.target;
  if (el.dataset.action === 'theme-choice') {
    core.setTheme(el.value === 'system' ? null : el.value);
    paintTheme();
  }
});

main.addEventListener('click', event => {
  if (event.target.matches('canvas.poster.full')) {
    const lessonId = core.hitTest(event.target, event);
    if (lessonId) location.hash = `#/lesson/${lessonId}`;
    return;
  }
  // Step links (#why, #say, #do, #notes) scroll within the lesson without leaving the route.
  const step = event.target.closest('a[data-step]');
  if (step) {
    event.preventDefault();
    const target = document.getElementById(step.dataset.step);
    if (target) {
      target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      const h = target.querySelector('h2');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }
    return;
  }
  const el = event.target.closest('[data-action]');
  if (!el || el.getAttribute('aria-disabled') === 'true' || el.matches('input')) return;
  const { action, id } = el.dataset;

  if (action === 'practiced') {
    const on = el.getAttribute('aria-checked') !== 'true';
    const result = core.setPracticed(id, on);
    announce(result, on ? 'Logged as practiced.' : 'Removed from practiced.');
    route({ keepScroll: true });
  } else if (action === 'copy') {
    core.copyText(el.dataset.text).then(ok => toast(ok ? 'Copied. Fill in the brackets before you say it.' : 'Copy is blocked here; select the line instead.'));
    el.classList.add('copied');
    setTimeout(() => el.classList.remove('copied'), 1600);
  } else if (action === 'copy-link') {
    core.copyText(location.href).then(ok => toast(ok ? 'Link copied.' : 'Copy is blocked here.'));
  } else if (action === 'saved') {
    const on = !core.isSaved(id);
    if (!core.setSaved(id, on)) saveFailed();
    else toast(on ? 'Saved for later. Find it in My lessons.' : 'Removed from saved lessons.');
    route({ keepScroll: true });
  } else if (action === 'surprise') {
    location.hash = `#/lesson/${core.surpriseLesson().id}`;
  } else if (action === 'answer') {
    const sc = core.scenarioById(el.dataset.scenario);
    const card = el.closest('.scenario');
    const result = core.answerScenario(sc.id, Number(el.dataset.option));
    paintAnswer(card, sc, Number(el.dataset.option));
    const mod = core.moduleOfScenario(sc.id);
    main.querySelector(`[data-score="${CSS.escape(mod.id)}"]`).outerHTML = String(scoreLine(mod));
    if (result.correct) announce(result, result.firstTime ? `Best answer. +${core.XP_PER_SCENARIO} XP.` : 'Best answer.');
    else toast('Not quite. See why below.');
  } else if (action === 'reset-practice') {
    core.resetPractice(state.moduleById.get(id));
    route({ keepScroll: true });
  } else if (action === 'dismiss-banner') {
    core.acknowledgeVersion();
    el.closest('.wrap')?.remove();
    main.focus({ preventScroll: true });
  } else if (action === 'download-poster' || action === 'copy-poster') {
    sharePoster(action, id, el);
  } else if (action === 'changelog-toggle') {
    const all = [...main.querySelectorAll('details.release')];
    const open = all.some(d => !d.open);
    all.forEach(d => { d.open = open; });
    render(el, html`${ic(open ? 'x' : 'plus')}${open ? 'Collapse all' : 'Expand all'}`);
  } else if (action === 'export') {
    const name = core.downloadBackup();
    document.getElementById('backup-status').textContent = `Backup saved as ${name}.`;
    toast('Backup file saved.');
  } else if (action === 'reset') {
    if (confirm('Clear every practiced lesson, saved lesson, field note and achievement in this browser? Save a backup first if you may want them back.')) {
      if (!core.resetProgress()) saveFailed(); else toast('Progress reset.');
      route();
    }
  }
});

// Keyboard: ← and → move between lessons or modules; the old cheat code unlocks the secret badge.
let konamiPos = 0;
document.addEventListener('keydown', event => {
  if (event.target.closest?.('input, textarea, select, [contenteditable], [role="switch"]') || paletteIsOpen()) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  konamiPos = key === core.KONAMI[konamiPos] ? konamiPos + 1 : (key === core.KONAMI[0] ? 1 : 0);
  if (konamiPos === core.KONAMI.length) {
    konamiPos = 0;
    const fresh = core.foundSecret();
    toast(fresh.length ? 'Secret found. Achievement unlocked: Easter egg hunter.' : 'Secret found again.');
    if (core.parseRoute().name === 'saved') route({ keepScroll: true });
    return;
  }
  if (konamiPos >= 4 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const dir = { ArrowLeft: 'prev', ArrowRight: 'next' }[event.key];
  const link = dir && main.querySelector(`[data-pager="${dir}"]`);
  if (link) location.hash = link.getAttribute('href');
});

// ---------- boot ----------

(async function boot() {
  paintTheme();
  document.getElementById('open-palette').addEventListener('click', showPalette);
  document.getElementById('open-palette-mobile').addEventListener('click', showPalette);
  try {
    await core.loadContent();
    document.getElementById('footer-version').textContent = `v${state.version}`;
    await route();
  } catch (err) {
    console.error(err);
    const hint = location.protocol === 'file:'
      ? html`This app must be served over HTTP. Run <code>npm run serve</code> and open <a href="http://localhost:8080/instrument/">localhost:8080/instrument/</a>.`
      : html`Check your connection and reload the page. (${err.message})`;
    render(main, html`<div class="wrap page"><header class="page-head"><h1>The lessons could not load</h1><p class="sum">${hint}</p></header></div>`);
  }
})();
