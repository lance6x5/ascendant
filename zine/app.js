// Ascendant · Pocket Zine: views and router for the risograph zine design.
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
const modFolio = mod => pad(core.moduleNumber(mod));
const folio = lesson => `${modFolio(core.moduleOf(lesson))}.${lesson.index + 1}`;
// A slight, stable tilt per item so the page looks hand-placed but never jitters between renders.
const tilt = (i, amp = 1) => `${([-1, 0.6, -0.4, 0.9, -0.7, 0.3][i % 6] * amp).toFixed(2)}deg`;

// Typographic quotes and apostrophes for display text (copy buttons keep the original).
function smart(s) {
  return String(s ?? '')
    .replace(/(^|[\s(\[—-])"/g, '$1“').replace(/"/g, '”')
    .replace(/(^|[\s(\[—-])'/g, '$1‘').replace(/'/g, '’');
}
const t = s => smart(s);
// A "try saying" line with its [placeholders] in yellow highlighter.
const phrase = s => raw(escapeHTML(smart(s)).replace(/\[([^\]]+)\]/g, '<mark class="ph"><span class="br">[</span>$1<span class="br">]</span></mark>'));
// A title with its highlight word(s) on a pink band.
function titled(item) {
  const title = smart(item.title);
  const h = item.highlight && smart(item.highlight);
  const i = h ? title.toLowerCase().indexOf(h.toLowerCase()) : -1;
  if (i < 0) return title;
  return html`${title.slice(0, i)}<span class="hl">${title.slice(i, i + h.length)}</span>${title.slice(i + h.length)}`;
}
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const fmtDay = iso => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const newTag = show => (show ? html` <span class="tag-new">New</span>` : '');

/** Where "Practice" goes: the current module's scenarios, or the first module that has some. */
function practiceModule() {
  const cur = core.moduleOf(core.nextLesson());
  return cur?.scenarios?.length ? cur : state.modules.find(m => m.scenarios?.length) || state.modules[0];
}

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
  if (result.finishedAll) return toast(`All ${state.lessons.length} lessons practiced. Every stamp is on the card.`);
  if (result.levelUp) return toast(`Level ${result.levelUp.number}: ${result.levelUp.name}.`);
  if (result.badges?.length) return toast(`Sticker earned: ${result.badges.map(b => b.name).join(', ')}.`);
  if (result.finishedModule) return toast(`Module ${modFolio(result.finishedModule)} stamped.`);
  toast(fallback);
}

// ---------- shared pieces ----------

function crumbs(...parts) {
  return html`<nav class="crumb wrap" aria-label="Breadcrumb"><ol>${parts.map(([label, href], i) => html`
    <li>${href ? html`<a href="${href}">${i === 0 ? ic('arrow-left') : ''}<span>${label}</span></a>` : html`<span aria-current="page">${label}</span>`}</li>`)}</ol></nav>`;
}

function updateBanner() {
  const from = core.updatedFrom();
  if (!from) return '';
  return html`
    <div class="banner wrap" role="status">
      <p><span class="banner-tag">Fresh print</span> <strong>Issue ${state.version}</strong> is out since your last visit (${from}). New lessons are marked <span class="tag-new">New</span>.</p>
      <a class="link" href="#/changelog">See what’s new</a>
      <button type="button" class="tool round small" data-action="dismiss-banner" aria-label="Dismiss the update notice">${ic('x', { size: 18 })}</button>
    </div>`;
}

function lessonRow(lesson, { showModule = false, current = false } = {}) {
  const done = core.isPracticed(lesson.id);
  const note = core.noteFor(lesson.id);
  return html`
    <li class="lrow${done ? ' is-done' : ''}${current ? ' is-cur' : ''}">
      <a href="#/lesson/${lesson.id}">
        <span class="cn">${folio(lesson)}</span>
        <span class="ct">
          ${showModule ? html`<span class="lm">${t(core.moduleOf(lesson).title)}</span>` : ''}
          <span class="ctt">${t(lesson.title)}${newTag(core.isNew(lesson))}</span>
          <span class="cd">${t(lesson.summary)}</span>
        </span>
        <span class="st">
          ${note ? html`<span class="flag" title="Has a field note">${ic('pencil', { size: 18 })}<span class="sr">Has a field note.</span></span>` : ''}
          ${done ? html`<span class="tick">${ic('check', { size: 26, stroke: 3 })}<span class="sr">Practiced</span></span>` : current ? html`<span class="cur">Next up</span>` : ''}
        </span>
      </a>
    </li>`;
}

function topics(list, label) {
  return html`<nav class="topics" aria-label="${label}">${list.map(([tag, n], i) => html`<a href="#/tag/${tag}" style="--r:${tilt(i, 1.2)}">${core.prettyTag(tag)} <span>${n}</span></a>`)}</nav>`;
}

function posterCanvas(key, className, label = '') {
  return html`<canvas class="poster ${className}" data-poster="${key}" ${raw(label ? `role="img" aria-label="${escapeHTML(label)}"` : 'aria-hidden="true"')}></canvas>`;
}

function posterPanel(key, label, hint) {
  return html`
    <section class="poster-panel" aria-label="Poster">
      <div class="poster-bar">
        <button type="button" class="btn" data-action="download-poster" data-id="${key}">${ic('download')}Download PNG</button>
        ${core.canCopyImage() ? html`<button type="button" class="btn ghost" data-action="copy-poster" data-id="${key}">${ic('copy')}Copy image</button>` : ''}
        <p class="hint">${hint}</p>
      </div>
      <div class="poster-frame"><span class="tape" aria-hidden="true"></span>${posterCanvas(key, 'full', label)}</div>
    </section>`;
}

function sayList(lines, key) {
  return html`<ol class="coupons">${lines.map((s, i) => html`
    <li class="coupon" style="--r:${tilt(i + 1)}">
      <span class="cut" aria-hidden="true">${ic('scissors')}</span>
      <p>${phrase(s)}</p>
      <button type="button" class="copy" data-action="copy" data-text="${s}" aria-label="Copy line ${i + 1}${key === 'today' ? ' of today’s lesson' : ''}">${ic('copy', { size: 18 })}<span>Copy</span></button>
    </li>`)}</ol>`;
}

function statsList() {
  const lv = core.levelNow();
  const streak = core.learningStreak();
  const stamped = state.modules.filter(m => core.moduleStatus(m) === 'done').length;
  return html`
    <dl class="stats">
      <div><dt>Practiced</dt><dd>${core.practicedCount()}<small> of ${state.lessons.length}</small></dd></div>
      <div><dt>Stamps</dt><dd>${stamped}<small> of ${state.modules.length}</small></dd></div>
      <div><dt>Streak</dt><dd>${streak}<small> ${streak === 1 ? 'day' : 'days'}</small></dd></div>
      <div><dt>Level ${lv.number} · ${lv.xp} XP</dt><dd>${lv.name}</dd><dd class="xp">${lv.next ? `${lv.toNext} XP to ${lv.next.name}` : 'Top level'}</dd></div>
    </dl>`;
}

// ---------- home ----------

function stampCard(next, finished) {
  const cur = finished ? null : core.moduleOf(next);
  return state.modules.map((mod, i) => {
    const d = core.moduleDone(mod);
    const total = mod.lessons.length;
    const status = core.moduleStatus(mod);
    const cls = status === 'done' ? 'done' : mod === cur ? 'cur' : status === 'started' ? 'started' : '';
    const pct = Math.round(d / total * 100);
    const label = `Module ${modFolio(mod)}, ${smart(mod.title)}: ${d} of ${total} practiced${status === 'done' ? ', stamped' : mod === cur ? ', you are here' : ''}`;
    return html`<li class="stamp ${cls}" style="--r:${tilt(i, 6)};--p:${pct}%;--i:${i}">
      <a href="#/module/${mod.id}" aria-label="${label}" title="${label}">
        <span class="sn">${modFolio(mod)}</span>${status === 'done' ? html`<span class="sc">${ic('check', { size: 26, stroke: 3.2 })}</span>` : ''}
      </a></li>`;
  });
}

function howTo() {
  return html`
    <section class="howto wrap" aria-labelledby="how-title">
      <h2 class="h2" id="how-title">How this zine works</h2>
      <ol class="how-steps">
        <li style="--r:-1deg"><span class="hn" aria-hidden="true">1</span><strong>Read why it matters</strong><span>A short case for the habit, in about two minutes.</span></li>
        <li style="--r:.8deg"><span class="hn" aria-hidden="true">2</span><strong>Cut out the words</strong><span>Lines to say, with the bits to fill in <mark class="ph">highlighted</mark>. Copy one with a tap.</span></li>
        <li style="--r:-.5deg"><span class="hn" aria-hidden="true">3</span><strong>Do one thing this week</strong><span>Tick it when it is done. Finish a module to stamp your card.</span></li>
      </ol>
    </section>`;
}

function viewHome() {
  const done = core.practicedCount();
  const next = core.nextLesson();
  const nextMod = core.moduleOf(next);
  const finished = done === state.lessons.length;
  const tip = core.tipOfTheDay();
  const stamped = state.modules.filter(m => core.moduleStatus(m) === 'done').length;
  const mp = core.moduleDone(nextMod);
  return html`
    ${updateBanner()}
    <section class="cover wrap">
      <div class="halftone" aria-hidden="true"></div>
      <p class="kicker tnum">Ascendant · v${state.version} · Released ${state.released}</p>
      <h1 class="mis">Lead before you’re asked.</h1>
      <p class="cover-lede">Short, practical lessons for growing at work: why each habit matters, the exact words to try, and one thing to do this week.</p>
      <p class="sticker"><span class="big"><b>${state.lessons.length}</b> lessons</span><span class="small">${state.modules.length} modules · ${core.totalScenarios()} scenarios</span></p>
    </section>

    ${done ? '' : howTo()}

    <section class="card-sec wrap" aria-labelledby="sc">
      <div class="sec-head"><h2 id="sc" class="h2">Your stamp card</h2>
        <p class="typed">${done} of ${state.lessons.length} lessons practiced · ${plural(stamped, 'module')} stamped${finished ? '' : ` · module ${modFolio(nextMod)} is ${mp}/${nextMod.lessons.length}`}</p></div>
      <ol class="stamps">${stampCard(next, finished)}</ol>
      <p class="card-note">Finish every lesson in a module to stamp it. The dashed one is where you are. Select a stamp to open its module.</p>
      ${done ? statsList() : ''}
    </section>

    <div class="pair wrap">
      <section class="next" aria-labelledby="nx">
        <div class="slip" style="--r:-1.2deg">
          <span class="tape" aria-hidden="true"></span>
          <h2 class="h2 small" id="nx">${finished ? 'Read it again' : done ? 'Up next' : 'Start here'}</h2>
          <h3 class="slip-title"><a href="#/lesson/${next.id}">${titled(next)}</a></h3>
          <p class="slip-sum">${t(next.summary)}</p>
          <p class="typed">${modFolio(nextMod)} ${t(nextMod.title)} · lesson ${next.index + 1} of ${nextMod.lessons.length} · ${core.readingMinutes(next)} min</p>
          <div class="btn-row">
            <a class="btn" href="#/lesson/${next.id}">${done ? 'Read it now' : 'Read the first lesson'}${ic('arrow-right')}</a>
            <button type="button" class="btn ghost" data-action="surprise">${ic('shuffle')}Surprise me</button>
          </div>
        </div>
      </section>

      <section class="today" aria-labelledby="td">
        <h2 class="h2 small" id="td">Today’s coupon</h2>
        <p class="typed">${folio(tip)} · ${t(core.moduleOf(tip).title)}</p>
        <h3 class="today-title"><a href="#/lesson/${tip.id}">${t(tip.title)}</a></h3>
        ${sayList(tip.try.slice(0, 1), 'today')}
      </section>
    </div>

    <section class="find wrap" aria-labelledby="fd">
      <h2 class="h2" id="fd">Find a lesson</h2>
      <div class="field">
        ${ic('search')}
        <label class="sr" for="search">Search lessons</label>
        <input type="search" id="search" placeholder="Try “feedback” or “bad news”" autocomplete="off" aria-describedby="search-status">
      </div>
      <p class="search-status typed" id="search-status" role="status" aria-live="polite"></p>
      <ol class="lrows" id="search-results"></ol>
      ${topics(core.tagCounts().slice(0, 16), 'Browse by topic')}
    </section>

    <section class="contents wrap" aria-labelledby="ct">
      <h2 class="h2" id="ct">Contents</h2>
      <ol class="toc">${state.modules.map(mod => {
        const d = core.moduleDone(mod);
        const total = mod.lessons.length;
        const isCur = mod === nextMod && !finished;
        const complete = d === total;
        return html`
          <li class="${isCur ? 'is-cur' : ''}${complete ? ' is-done' : ''}">
            <a href="#/module/${mod.id}">
              <span class="cn">${modFolio(mod)}</span>
              <span class="ct"><span class="ctt">${t(mod.title)}${newTag(core.moduleIsNew(mod))}</span><span class="cd">${t(mod.description)}</span></span>
              <span class="lead" aria-hidden="true"></span>
              ${complete ? html`<span class="tick">${ic('check', { size: 26, stroke: 3 })}<span class="sr">Stamped: all ${total} practiced.</span></span>`
                : html`<span class="cnt">${d ? `${d}/${total}` : plural(total, 'lesson')}<span class="sr">${d ? ` practiced` : ''}</span></span>`}
            </a>
          </li>`;
      })}</ol>
    </section>`;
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
      ? `${plural(found.length, 'lesson')} match “${q}”.${found.length > 30 ? ' Showing the first 30.' : ''}`
      : `No lessons match “${q}”. Try a broader word, or pick a topic below.`;
    render(results, html`${found.slice(0, 30).map(l => lessonRow(l, { showModule: true }))}`);
  });
}

// ---------- module ----------

const MODULE_TABS = [['lessons', 'Lessons'], ['practice', 'Practice'], ['poster', 'Poster']];

function viewModule(id, tab = 'lessons') {
  const mod = state.moduleById.get(id);
  if (!mod) return viewNotFound();
  const done = core.moduleDone(mod);
  const total = mod.lessons.length;
  const next = core.nextInModule(mod);
  const scen = mod.scenarios?.length || 0;
  if (tab === 'practice' && !scen) tab = 'lessons';
  const { prev: pm, next: nm } = core.moduleNeighbors(mod);
  const count = { lessons: total, practice: scen };
  const stamped = done === total;

  return html`
    ${crumbs(['Contents', '#/'], [`Module ${modFolio(mod)}`])}
    <header class="mod-head wrap">
      <div class="chap${stamped ? ' done' : ''}" aria-hidden="true"><span>Module</span><b>${modFolio(mod)}</b>${stamped ? html`<i>${ic('check', { size: 30, stroke: 3.2 })}</i>` : ''}</div>
      <div class="mod-body">
        <p class="typed">Module ${core.moduleNumber(mod)} of ${state.modules.length} · ${plural(total, 'lesson')}${scen ? ` · ${plural(scen, 'scenario')}` : ''}</p>
        <h1 class="l-title${mod.title.length > 30 ? ' long' : ''}">${t(mod.title)}${newTag(core.moduleIsNew(mod))}</h1>
        <p class="l-sum">${t(mod.description)}</p>
        <div class="mod-progress">
          <span class="dots" aria-hidden="true">${mod.lessons.map(l => html`<i class="${core.isPracticed(l.id) ? 'on' : ''}"></i>`)}</span>
          <span class="typed">${done} of ${total} practiced${stamped ? ' · stamped' : ''}</span>
          ${next ? html`<a class="btn" href="#/lesson/${next.id}">${done ? 'Continue' : 'Start this module'}${ic('arrow-right')}</a>` : ''}
        </div>
        ${mod.credit ? html`<p class="credit">${mod.credit.url ? html`<a href="${mod.credit.url}" target="_blank" rel="noopener">${t(mod.credit.text)}</a>` : t(mod.credit.text)}</p>` : ''}
      </div>
    </header>

    <div class="mod-main wrap">
      <nav class="tabs" aria-label="Module views">
        ${MODULE_TABS.filter(([k]) => k !== 'practice' || scen).map(([k, label]) => html`
          <a href="#/module/${mod.id}${k === 'lessons' ? '' : `/${k}`}" ${raw(k === tab ? 'aria-current="page"' : '')}>${label}${count[k] ? html` <span>${count[k]}</span>` : ''}</a>`)}
      </nav>
      ${tab === 'lessons' ? html`<ol class="lrows">${mod.lessons.map(l => lessonRow(l, { current: l === next }))}</ol>` : ''}
      ${tab === 'practice' ? practicePanel(mod) : ''}
      ${tab === 'poster' ? posterPanel(`module:${mod.id}`, `Poster for ${mod.title}`, 'Select a tip on the poster to open that lesson.') : ''}

      <nav class="pn" aria-label="Modules">
        ${pm ? html`<a class="pv" href="#/module/${pm.id}" data-pager="prev"><span class="typed">${ic('arrow-left')}Back · module ${modFolio(pm)}</span><span class="pt">${t(pm.title)}</span></a>` : html`<span></span>`}
        ${nm ? html`<a class="nx" href="#/module/${nm.id}" data-pager="next"><span class="typed">Turn the page · module ${modFolio(nm)}${ic('arrow-right')}</span><span class="pt">${t(nm.title)}</span></a>`
          : html`<a class="nx" href="#/" data-pager="next"><span class="typed">Contents${ic('arrow-right')}</span><span class="pt">That was the last module</span></a>`}
      </nav>
      <p class="kbd-hint typed">The ← and → keys turn the pages.</p>
    </div>`;
}

function practicePanel(mod) {
  return html`
    <section class="practice" aria-labelledby="practice-title">
      <h2 id="practice-title" class="h2">What would you do?</h2>
      ${scoreLine(mod)}
      <div class="scenarios">${mod.scenarios.map((sc, i) => html`
        <div class="scenario" data-scenario="${sc.id}" style="--r:${tilt(i, 0.5)}">
          <fieldset>
            <legend><span class="qn">Q${i + 1}</span><span class="qt">${t(sc.prompt)}</span></legend>
            <div class="options">${sc.options.map((opt, j) => html`
              <button type="button" class="option" data-action="answer" data-scenario="${sc.id}" data-option="${j}">
                <span class="bubble" aria-hidden="true">${String.fromCharCode(65 + j)}</span>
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
      <p><strong>${s.done ? (s.correct === s.total ? `All ${s.total} best answers.` : `${s.correct} of ${s.total} best answers.`) : `${s.answered} of ${s.total} answered · ${plural(s.correct, 'best answer')}`}</strong>
        <span>${s.done ? 'Try again to lock it in, or turn to the next module.' : 'Pick what you would do. You see why after you answer.'}</span></p>
      ${s.answered ? html`<button type="button" class="btn ghost" data-action="reset-practice" data-id="${mod.id}">${ic('reset')}Try again</button>` : ''}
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
      render(btn, html`<span class="bubble" aria-hidden="true">${opt.correct ? ic('check', { size: 20, stroke: 3 }) : ic('x', { size: 18, stroke: 3 })}</span>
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
  const long = lesson.title.length > 34;

  return html`
    ${crumbs(['Contents', '#/'], [`${modFolio(mod)} ${smart(mod.title)}`, `#/module/${mod.id}`], [`Lesson ${lesson.index + 1} of ${mod.lessons.length}`])}
    <article class="spread wrap${tab === 'poster' ? ' is-poster' : ''}" aria-labelledby="lesson-title">
      <div class="left">
        <p class="typed kick"><span class="fol">${folio(lesson)}</span> · ${core.readingMinutes(lesson)} min read
          ${core.isNew(lesson) ? html` <span class="tag-new">New</span>` : ''}</p>
        <h1 class="l-title${long ? ' long' : ''}" id="lesson-title">${titled(lesson)}</h1>
        <p class="l-sum">${t(lesson.summary)}</p>
        <p class="l-meta typed">
          ${done ? html`<span>${ic('check', { size: 18, stroke: 3 })}Practiced ${fmtDay(state.store.practiced[id])}</span>` : ''}
          ${saved ? html`<span>${ic('bookmark', { size: 18 })}Saved</span>` : ''}
        </p>
        <nav class="tabs" aria-label="Lesson views">
          <a href="#/lesson/${id}" ${raw(tab === 'read' ? 'aria-current="page"' : '')}>Read</a>
          <a href="#/lesson/${id}/poster" ${raw(tab === 'poster' ? 'aria-current="page"' : '')}>Poster</a>
        </nav>
        ${tab === 'read' ? html`<section class="why" aria-labelledby="why-h"><h2 class="h2 small" id="why-h">Why it matters</h2><p class="dropcap">${t(lesson.why)}</p></section>` : ''}
      </div>

      <div class="right">
        ${tab === 'poster' ? posterPanel(`lesson:${id}`, `Poster for ${lesson.title}`, 'Share it with your team, or print it for your desk.') : html`
          <section aria-labelledby="try-h"><h2 class="h2 small" id="try-h">Try saying</h2>
            <p class="typed note-hint">Cut these out and keep them. Fill in the <mark class="ph"><span class="br">[</span>highlighted<span class="br">]</span></mark> bits.</p>
            ${sayList(lesson.try, 'lesson')}
          </section>

          <section class="task${done ? ' is-done' : ''}" style="--r:.8deg" aria-labelledby="do-h"><span class="tape" aria-hidden="true"></span>
            <h2 class="h2 small" id="do-h">Do this week</h2>
            <input type="checkbox" id="act" data-action="practiced" data-id="${id}" ${raw(done ? 'checked' : '')} aria-describedby="act-s">
            <label for="act"><span class="box" aria-hidden="true">${ic('check', { size: 34, stroke: 3.4 })}</span><span class="task-t">${t(lesson.action)}</span></label>
            <p class="typed task-s" id="act-s" aria-live="polite">${done ? `Done ${fmtDay(state.store.practiced[id])}. It’s in My lessons. Untick to undo.` : 'Tick the box when you’ve done it. It goes in My lessons.'}</p>
          </section>

          <section class="notes" aria-labelledby="note-h"><h2 class="h2 small" id="note-h"><label for="note">Field notes</label></h2>
            <p class="typed note-hint" id="note-help">What happened when you tried it? Notes stay in this browser and show in My lessons.</p>
            <textarea id="note" data-note="${id}" rows="5" maxlength="2000" aria-describedby="note-help note-status" placeholder="For example: used the first line in Tuesday’s one-to-one.">${note}</textarea>
            <p class="note-status typed" id="note-status" role="status" aria-live="polite">${updated ? `Saved ${fmtDay(updated)}` : ''}</p>
          </section>`}
      </div>
      <div class="after">
        ${lesson.tags?.length ? html`<div class="tags-sec"><h2 class="h2 small">Topics</h2>${topics(lesson.tags.map(tag => [tag, core.lessonsForTag(tag).length]), 'Topics of this lesson')}</div>` : ''}
        <div class="btn-row actions">
          <button type="button" class="btn ghost" data-action="saved" data-id="${id}" aria-pressed="${saved}">${ic('bookmark')}${saved ? 'Saved for later' : 'Save for later'}</button>
          <button type="button" class="btn ghost" data-action="copy-link">${ic('link')}Copy link</button>
        </div>
      </div>
    </article>

    <nav class="pn wrap" aria-label="Previous and next lesson">
      ${prev ? html`<a class="pv" href="#/lesson/${prev.id}${suffix}" data-pager="prev"><span class="typed">${ic('arrow-left')}Back · ${folio(prev)}</span><span class="pt">${t(prev.title)}</span></a>` : html`<span></span>`}
      ${lastInModule && mod.scenarios?.length && tab === 'read'
        ? html`<a class="nx" href="#/module/${mod.id}/practice" data-pager="next"><span class="typed">Practice · module ${modFolio(mod)}${ic('arrow-right')}</span><span class="pt">Test yourself on this module</span></a>`
        : next ? html`<a class="nx" href="#/lesson/${next.id}${suffix}" data-pager="next"><span class="typed">Turn the page · ${folio(next)}${ic('arrow-right')}</span><span class="pt">${t(next.title)}</span></a>` : html`<span></span>`}
    </nav>
    <p class="kbd-hint typed wrap">The ← and → keys turn the pages.</p>

    <section class="chapter wrap" aria-labelledby="ch">
      <h2 class="h2 small" id="ch">In this module</h2>
      <ol class="toc mini">${mod.lessons.map(l => html`
        <li class="${l === lesson ? 'is-here' : ''}"><a href="#/lesson/${l.id}${suffix}" ${raw(l === lesson ? 'aria-current="page"' : '')}>
          <span class="cn">${folio(l)}</span><span class="ctt">${t(l.title)}</span>
          ${core.isPracticed(l.id) ? html`<span class="tick">${ic('check', { size: 24, stroke: 3 })}<span class="sr">practiced</span></span>` : html`<span></span>`}
        </a></li>`)}
      </ol>
      ${mod.scenarios?.length ? html`<a class="link" href="#/module/${mod.id}/practice">${ic('target', { size: 20 })}Practice this module: ${plural(mod.scenarios.length, 'scenario')}</a>` : ''}
    </section>`;
}

function bindNotes() {
  const area = main.querySelector('textarea[data-note]');
  if (!area) return;
  const status = document.getElementById('note-status');
  let timer;
  area.addEventListener('input', () => {
    const ok = core.setNote(area.dataset.note, area.value);
    clearTimeout(timer);
    status.textContent = 'Saving…';
    timer = setTimeout(() => {
      status.textContent = !ok ? 'Could not save: this browser is blocking storage.' : area.value.trim() ? 'Saved in this browser' : 'Note cleared';
    }, 500);
  });
}

// ---------- topic ----------

function viewTag(tag) {
  const lessons = core.lessonsForTag(tag);
  if (!lessons.length) return viewNotFound();
  const mods = new Set(lessons.map(l => l.moduleId)).size;
  return html`
    ${crumbs(['Contents', '#/'], [`Topic: ${core.prettyTag(tag)}`])}
    <div class="page wrap">
      <header class="page-head"><p class="typed">Topic</p><h1 class="l-title">${core.prettyTag(tag)}</h1>
        <p class="l-sum">${plural(lessons.length, 'lesson')} across ${plural(mods, 'module')}.</p></header>
      <ol class="lrows">${lessons.map(l => lessonRow(l, { showModule: true }))}</ol>
      <section class="block" aria-labelledby="ot"><h2 class="h2 small" id="ot">Other topics</h2>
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
    <div class="page wrap">
      <header class="page-head">
        <h1 class="l-title">My lessons</h1>
        <p class="l-sum">What you have practiced, saved and noted, your stickers and your settings. Everything stays in this browser.</p>
        <p class="jump typed">Jump to: <a href="#sv" data-jump>Saved</a> <a href="#lg" data-jump>Log</a> <a href="#ac" data-jump>Stickers</a> <a href="#st" data-jump>Settings</a> <a href="#bk" data-jump>Backup</a> <a href="#/changelog">What’s new</a></p>
      </header>
      <div class="mine">
      <div class="mine-side">${statsList()}</div>
      <div class="mine-main">
      <section class="block" aria-labelledby="sv"><h2 class="h2" id="sv" tabindex="-1">Saved for later <span class="count">${saved.length}</span></h2>
        ${saved.length ? html`<ol class="lrows">${saved.map(l => lessonRow(l, { showModule: true }))}</ol>`
          : html`<p class="empty">Nothing saved yet. Use <strong>Save for later</strong> on any lesson to keep it here.</p>`}
      </section>

      <section class="block" aria-labelledby="lg"><h2 class="h2" id="lg" tabindex="-1">Practice log <span class="count">${done}</span></h2>
        ${groups.length ? html`<div class="log">${groups.map(g => html`
          <section class="log-day" aria-label="${g.label}"><h3 class="typed">${g.label}</h3>
            <ol>${g.items.map(({ lesson, date }) => {
              const note = core.noteFor(lesson.id);
              return html`<li>
                <span class="lt-time typed">${date.getTime() ? date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : ''}</span>
                <div><a href="#/lesson/${lesson.id}"><span class="cn">${folio(lesson)}</span> ${t(lesson.title)}</a>
                  <span class="lm">${t(core.moduleOf(lesson).title)}</span>
                  ${note ? html`<blockquote class="log-note">${ic('pencil', { size: 18 })}<span>${note}</span></blockquote>` : ''}</div>
              </li>`;
            })}</ol>
          </section>`)}</div>`
          : html`<div class="empty"><p>Your log is empty. Open a lesson, do the one thing it asks this week, then tick it.</p>
              <a class="btn" href="#/lesson/${core.nextLesson().id}">Open your first lesson${ic('arrow-right')}</a></div>`}
        ${notes.length ? html`<h3 class="h2 small sub">Notes on lessons not yet practiced</h3>
          <ol class="log-notes">${notes.map(l => html`<li><a href="#/lesson/${l.id}"><span class="cn">${folio(l)}</span> ${t(l.title)}</a>
            <blockquote class="log-note">${ic('pencil', { size: 18 })}<span>${core.noteFor(l.id)}</span></blockquote></li>`)}</ol>` : ''}
      </section>

      </div>
      <div class="mine-side">
      <section class="block" aria-labelledby="ac"><h2 class="h2" id="ac" tabindex="-1">Stickers <span class="count">${unlocked} of ${core.BADGES.length}</span></h2>
        <ol class="badges">${core.BADGES.map((b, i) => {
          const got = Boolean(earned[b.id]);
          const hidden = b.secret && !got;
          return html`<li class="${got ? 'got' : ''}" style="--r:${tilt(i, 3)}">
            <span class="bx" aria-hidden="true">${got ? ic('check', { size: 26, stroke: 3.2 }) : hidden ? ic('lock', { size: 20 }) : html`<span>${pad(i + 1)}</span>`}</span>
            <span class="bt"><strong>${hidden ? 'Secret' : b.name}</strong><span>${hidden ? 'Hint: an old, famous cheat code' : b.desc}</span>
              <span class="bs typed">${got ? `Earned ${fmtDay(earned[b.id])}` : 'Not yet'}</span></span>
          </li>`;
        })}</ol>
      </section>

      <section class="block" aria-labelledby="st"><h2 class="h2" id="st" tabindex="-1">Settings</h2>
        <fieldset class="setting">
          <legend>Theme</legend>
          <div class="seg">${[['system', 'Match this device'], ['light', 'Light'], ['dark', 'Dark']].map(([v, label]) => html`
            <label><input type="radio" name="theme" value="${v}" data-action="theme-choice" ${raw(theme === v ? 'checked' : '')}><span>${label}</span></label>`)}
          </div>
        </fieldset>
        <div class="setting">
          <p class="legend">Design</p>
          <p class="hint">Five looks, one set of lessons. Your progress, saved lessons and notes come with you.</p>
          <div class="design-switch in-page" data-design-switch></div>
        </div>
      </section>

      <section class="block" aria-labelledby="bk"><h2 class="h2" id="bk" tabindex="-1">Back up your progress</h2>
        <p class="body">Progress lives only in this browser. Save a backup file to keep it safe, or to move it to another browser or computer.</p>
        <div class="btn-row">
          <button type="button" class="btn" data-action="export">${ic('download')}Save backup file</button>
          <label class="btn ghost" for="import-file">${ic('upload')}Load a backup</label>
          <input type="file" id="import-file" class="sr" accept="application/json,.json">
          ${core.hasProgress() ? html`<button type="button" class="btn ghost danger" data-action="reset">${ic('reset')}Reset my progress</button>` : ''}
        </div>
        <p class="backup-status typed" id="backup-status" role="status" aria-live="polite"></p>
      </section>
      </div>
      </div>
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
    <div class="page wrap">
      <header class="page-head">
        <p class="typed">Back issues</p>
        <h1 class="l-title">What’s new</h1>
        <p class="l-sum">This is issue ${state.version}, printed ${state.released}. ${ok ? `${releases.length} issues so far, newest first.` : 'The changelog could not be loaded. Check your connection and reload the page.'}</p>
      </header>
      ${ok ? html`<div class="rel-tools"><button type="button" class="btn ghost" data-action="changelog-toggle">${ic('plus')}Expand all</button></div>` : ''}
      <div class="releases">${releases.map((r, i) => html`
        <details class="release" ${raw(i === 0 ? 'open' : '')}>
          <summary>
            <span class="rv">No. ${r.version}</span>
            <span class="rd typed">${r.date}</span>
            ${i === 0 ? html`<span class="tag-new">Latest</span>` : ''}
            <span class="rc typed">${r.groups.map(g => html`<span>${g.label} ${g.items}</span>`)}</span>
            <span class="chev" aria-hidden="true">${ic('plus', { size: 20 })}</span>
          </summary>
          <div class="md">${raw(renderMarkdown(r.body))}</div>
        </details>`)}
      </div>
    </div>`;
}

// ---------- posters ----------

function viewInfographics() {
  return html`
    <div class="page wrap">
      <header class="page-head">
        <p class="typed">Pull-outs</p>
        <h1 class="l-title">Posters</h1>
        <p class="l-sum">A one-page poster for each of the ${state.modules.length} modules, and one for every lesson inside them. Download one, paste it into a chat or pin it up for your team.</p>
      </header>
      <ol class="poster-grid">${state.modules.map((mod, i) => html`
        <li style="--r:${tilt(i, 1.4)}"><a href="#/module/${mod.id}/poster">
          <span class="pf"><span class="tape" aria-hidden="true"></span>${posterCanvas(`module:${mod.id}`, 'thumb')}</span>
          <span class="pn-n">${modFolio(mod)}</span>
          <span class="pn-t">${t(mod.infographic?.title || mod.title)}${newTag(core.moduleIsNew(mod))}</span>
          <span class="pn-m typed">${plural(mod.lessons.length, 'tip')}</span>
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
    <div class="page wrap">
      <header class="page-head lost">
        <p class="big-no" aria-hidden="true">404</p>
        <h1 class="l-title">This page was torn out</h1>
        <p class="l-sum">There is nothing at this address. It may have moved, or the link may be mistyped.</p>
        <p><a class="btn" href="#/">Back to the contents${ic('arrow-right')}</a></p>
      </header>
    </div>`;
}

// ---------- theme ----------

const themeButton = document.getElementById('theme-toggle');
function paintTheme() {
  const dark = core.effectiveTheme() === 'dark';
  themeButton.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f1c17' : '#fafaf6');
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
  const pm = practiceModule();
  const pages = [
    ['Contents', '#/', 'All modules and your stamp card'],
    ['Practice', `#/module/${pm.id}/practice`, `Scenarios for module ${modFolio(pm)}`],
    ['Posters', '#/infographics', 'Every module poster'],
    ['My lessons', '#/saved', 'Practiced, saved, notes and settings'],
    ['What’s new', '#/changelog', 'Back issues'],
  ].map(([title, href, sub]) => ({ title, href, icon: 'page', sub: `Page · ${sub}`, featured: true }));
  const modules = state.modules.map(m => ({ title: m.title, href: `#/module/${m.id}`, icon: 'module', sub: `Module ${modFolio(m)} · ${plural(m.lessons.length, 'lesson')}`, featured: true }));
  const topicItems = core.tagCounts().map(([tag, n]) => ({ title: core.prettyTag(tag), href: `#/tag/${tag}`, icon: 'topic', sub: `Topic · ${plural(n, 'lesson')}` }));
  const lessons = state.lessons.map(l => ({ title: l.title, href: `#/lesson/${l.id}`, icon: core.isPracticed(l.id) ? 'check' : 'lesson', sub: `Lesson ${folio(l)} · ${l.summary}` }));
  const surprise = { title: 'Surprise me', href: `#/lesson/${core.surpriseLesson().id}`, icon: 'shuffle', sub: 'Open a random lesson you have not practiced', featured: true };
  return [surprise, ...pages, ...modules, ...topicItems, ...lessons];
}
const showPalette = () => openPalette(paletteItems, { icon: name => icon(name, { size: 20 }), placeholder: 'Jump to a lesson, module or topic…' });
bindPaletteKeys(showPalette);

// ---------- router ----------

let firstRender = true;

function paintNav(nav) {
  const href = `#/module/${practiceModule().id}/practice`;
  document.querySelectorAll('[data-practice-link]').forEach(a => a.setAttribute('href', href));
  document.querySelectorAll('[data-nav]').forEach(el => {
    if (el.dataset.nav === nav) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });
}

async function route({ keepScroll = false } = {}) {
  const r = core.parseRoute();
  const [a, b] = r.params;
  let view;
  let nav = 'home';
  switch (r.name) {
    case 'home': view = viewHome(); break;
    case 'module':
      view = viewModule(a, b || 'lessons');
      nav = b === 'practice' ? 'practice' : b === 'poster' ? 'infographics' : 'home';
      break;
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
  main.classList.toggle('fresh', !keepScroll);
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
  paintNav(nav);
  const h1 = main.querySelector('h1');
  document.title = h1 && r.name !== 'home' ? `${h1.textContent.trim()} · Ascendant` : `Ascendant v${state.version} · Lead before you’re asked`;

  if (keepScroll) {
    window.scrollTo(0, y);
    if (focusKey) main.querySelector(focusKey)?.focus({ preventScroll: true });
  } else {
    if (!firstRender) {
      window.scrollTo(0, 0);
      if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
      turnPage();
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

// A short page turn (about 260ms): the new page swings in from its spine. Under reduced motion
// the CSS swaps it for a still crossfade with no movement.
function turnPage() {
  main.classList.remove('turn');
  void main.offsetWidth;
  main.classList.add('turn');
}
main.addEventListener('animationend', e => { if (e.target === main) main.classList.remove('turn'); });

window.addEventListener('hashchange', () => {
  // Skip-link and other in-page anchors keep the current page.
  if (location.hash && !location.hash.startsWith('#/')) return;
  route();
});

// ---------- events ----------

main.addEventListener('change', event => {
  const el = event.target;
  if (el.dataset.action === 'practiced') {
    const result = core.setPracticed(el.dataset.id, el.checked);
    announce(result, el.checked ? 'Ticked. Logged as practiced.' : 'Taken off your practiced list.');
    route({ keepScroll: true });
  } else if (el.dataset.action === 'theme-choice') {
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
  const jump = event.target.closest('a[data-jump]');
  if (jump) {
    // In-page links on My lessons: scroll without changing the route.
    event.preventDefault();
    const target = document.getElementById(jump.getAttribute('href').slice(1));
    target?.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    target?.focus({ preventScroll: true });
    return;
  }
  const el = event.target.closest('[data-action]');
  if (!el || el.getAttribute('aria-disabled') === 'true' || el.matches('input')) return;
  const { action, id } = el.dataset;

  if (action === 'copy') {
    core.copyText(el.dataset.text).then(ok => toast(ok ? 'Copied. Fill in the highlighted bits before you say it.' : 'Copy is blocked here; select the line instead.'));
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
    el.closest('.banner')?.remove();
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
    if (confirm('Clear every practiced lesson, saved lesson, field note and sticker in this browser? Save a backup first if you may want them back.')) {
      if (!core.resetProgress()) saveFailed(); else toast('Progress reset. A clean stamp card.');
      route();
    }
  }
});

// Keyboard: ← and → turn the pages; the old cheat code unlocks the secret sticker.
let konamiPos = 0;
document.addEventListener('keydown', event => {
  if (event.target.closest?.('input, textarea, select, [contenteditable]') || paletteIsOpen()) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  konamiPos = key === core.KONAMI[konamiPos] ? konamiPos + 1 : (key === core.KONAMI[0] ? 1 : 0);
  if (konamiPos === core.KONAMI.length) {
    konamiPos = 0;
    const fresh = core.foundSecret();
    toast(fresh.length ? 'Secret found. Sticker earned: Easter egg hunter.' : 'Secret found again.');
    if (core.parseRoute().name === 'saved') route({ keepScroll: true });
    return;
  }
  if (konamiPos >= 4 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  if (event.target.closest?.('.design-switch, .ds-panel')) return;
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
    document.getElementById('issue').textContent = state.version;
    document.getElementById('footer-version').textContent = `Issue ${state.version}`;
    await route();
  } catch (err) {
    console.error(err);
    const hint = location.protocol === 'file:'
      ? html`This app must be served over HTTP. Run <code>npm run serve</code> and open <a href="http://localhost:8080/zine/">localhost:8080/zine/</a>.`
      : html`Check your connection and reload the page. (${err.message})`;
    render(main, html`<div class="page wrap"><header class="page-head"><h1 class="l-title">The lessons could not load</h1><p class="l-sum">${hint}</p></header></div>`);
  }
})();
