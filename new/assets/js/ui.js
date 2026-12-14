// Chrome-level UI: light/dark theme toggle with a circular reveal, and a Ctrl+K command
// palette.

import { motionOK } from './motion.js?v=1.42.0';
import { icon as drawIcon } from './icons.js?v=1.42.0';

const THEME_KEY = 'ascendant-theme';

// ---------- theme ----------

const systemDark = matchMedia('(prefers-color-scheme: dark)');
const currentTheme = () => document.documentElement.dataset.theme || (systemDark.matches ? 'dark' : 'light');

function applyTheme(theme, button) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0e1318' : '#f1ede2');
  if (button) {
    button.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    button.setAttribute('aria-pressed', String(theme === 'dark'));
  }
}

/** Wires up the header toggle. The saved choice itself is applied earlier by an inline script in index.html. */
export function initTheme(button) {
  applyTheme(currentTheme(), button);
  button.addEventListener('click', event => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    if (!document.startViewTransition || !motionOK() || document.visibilityState === 'hidden') {
      applyTheme(next, button);
      return;
    }
    // The new theme grows out of the button as a circle.
    const x = event.clientX || innerWidth - 40;
    const y = event.clientY || 30;
    root.style.setProperty('--tx', `${x}px`);
    root.style.setProperty('--ty', `${y}px`);
    root.style.setProperty('--tr', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    root.classList.add('theme-switching');
    document.startViewTransition(() => applyTheme(next, button)).finished
      .catch(() => {})
      .finally(() => root.classList.remove('theme-switching'));
  });
}

// ---------- command palette ----------

let palette;

function score(item, terms) {
  const hay = `${item.title} ${item.sub}`.toLowerCase();
  let total = 0;
  for (const t of terms) {
    const i = hay.indexOf(t);
    if (i < 0) return -1;
    total += i === 0 ? 3 : item.title.toLowerCase().includes(t) ? 2 : 1;
  }
  return total;
}

function buildPalette() {
  const root = document.createElement('div');
  root.className = 'palette';
  root.hidden = true;
  root.innerHTML = `
    <div class="palette-backdrop" data-close></div>
    <div class="palette-box" role="dialog" aria-modal="true" aria-label="Quick search">
      <input class="palette-input" type="text" placeholder="Jump to a lesson, camp or page…" aria-label="Search lessons, camps and pages" autocomplete="off"
             role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list">
      <ul class="palette-list" id="palette-list" role="listbox"></ul>
      <div class="palette-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
    </div>`;
  document.body.append(root);
  return root;
}

/**
 * Opens the palette. `getItems()` returns [{ title, sub, icon, href }].
 * Choosing an item navigates to its href.
 */
export function openPalette(getItems) {
  palette ||= buildPalette();
  const input = palette.querySelector('.palette-input');
  const list = palette.querySelector('.palette-list');
  const items = getItems();
  let results = [];
  let active = 0;

  const paint = () => {
    list.replaceChildren(...results.map((item, i) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.id = `palette-opt-${i}`;
      li.setAttribute('aria-selected', String(i === active));
      li.className = i === active ? 'active' : '';
      const icon = document.createElement('span');
      icon.className = 'palette-icon';
      icon.innerHTML = drawIcon(item.icon);
      const text = document.createElement('span');
      text.className = 'palette-text';
      const title = document.createElement('strong');
      title.textContent = item.title;
      const sub = document.createElement('small');
      sub.textContent = item.sub;
      text.append(title, sub);
      li.append(icon, text);
      li.addEventListener('pointermove', () => { if (active !== i) { active = i; paint(); } });
      li.addEventListener('click', () => choose(item));
      return li;
    }));
    if (!results.length) {
      const empty = document.createElement('li');
      empty.className = 'palette-empty';
      empty.textContent = 'No matches. Try another word.';
      list.append(empty);
    }
    input.setAttribute('aria-activedescendant', results.length ? `palette-opt-${active}` : '');
    list.querySelector('.active')?.scrollIntoView({ block: 'nearest' });
  };

  const search = () => {
    const terms = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    results = (terms.length
      ? items.map(item => [item, score(item, terms)]).filter(([, s]) => s >= 0).sort((a, b) => b[1] - a[1]).map(([item]) => item)
      : items.filter(item => item.featured)).slice(0, 9);
    active = 0;
    paint();
  };

  const close = () => {
    palette.hidden = true;
    palette.classList.remove('open');
    document.removeEventListener('keydown', onKey, true);
    input.removeEventListener('input', search);
    previouslyFocused?.focus?.();
  };
  const choose = item => { close(); location.hash = item.href; };
  const onKey = e => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(active + 1, results.length - 1); paint(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(active - 1, 0); paint(); }
    else if (e.key === 'Enter' && results[active]) { e.preventDefault(); choose(results[active]); }
    else if (e.key === 'Tab') { e.preventDefault(); }   // keep focus inside the dialog
  };

  const previouslyFocused = document.activeElement;
  palette.querySelector('[data-close]').onclick = close;
  input.value = '';
  palette.hidden = false;
  requestAnimationFrame(() => palette.classList.add('open'));
  document.addEventListener('keydown', onKey, true);
  input.addEventListener('input', search);
  search();
  input.focus();
}

export const paletteIsOpen = () => Boolean(palette && !palette.hidden);
