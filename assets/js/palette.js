// Quick search (Ctrl+K or "/"): a dialog that jumps to a lesson, module, topic or page.
// Shared by the designs; each one styles .palette, .palette-box, .palette-input, .palette-list,
// .palette-icon, .palette-text, .palette-empty and .palette-foot, and passes its own icons.
//
//   import { openPalette, paletteIsOpen, bindPaletteKeys } from '../assets/js/palette.js?v=X.Y.Z';
//   bindPaletteKeys(() => openPalette(items, { icon: name => svgString }));
//
// items: [{ title, sub, href, icon, featured }]. With an empty query the featured items show.

let palette;
let opts = {};

function score(item, terms) {
  const hay = `${item.title} ${item.sub || ''}`.toLowerCase();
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
      <input class="palette-input" type="text" aria-label="Search lessons, modules and pages" autocomplete="off"
             role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list">
      <ul class="palette-list" id="palette-list" role="listbox" aria-label="Results"></ul>
      <p class="palette-status" role="status" aria-live="polite"></p>
      <div class="palette-foot" aria-hidden="true"><span><kbd>↑&#xFE0E;</kbd><kbd>↓&#xFE0E;</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
    </div>`;
  document.body.append(root);
  return root;
}

/**
 * Opens the palette. `getItems` is an array or a function returning one.
 * options: { icon(name) → SVG string, placeholder }
 */
export function openPalette(getItems, options = {}) {
  opts = options;
  palette ||= buildPalette();
  const input = palette.querySelector('.palette-input');
  const list = palette.querySelector('.palette-list');
  const status = palette.querySelector('.palette-status');
  const items = typeof getItems === 'function' ? getItems() : getItems;
  input.placeholder = opts.placeholder || 'Jump to a lesson, module or page…';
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
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = opts.icon ? opts.icon(item.icon) : '';
      const text = document.createElement('span');
      text.className = 'palette-text';
      const title = document.createElement('strong');
      title.textContent = item.title;
      const sub = document.createElement('small');
      sub.textContent = item.sub || '';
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
    status.textContent = terms.length ? (results.length ? `${results.length} result${results.length === 1 ? '' : 's'}` : 'No matches') : '';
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

/** Opens the palette on Ctrl+K / Cmd+K anywhere, or "/" outside a text field. */
export function bindPaletteKeys(open) {
  document.addEventListener('keydown', event => {
    const typing = event.target.closest?.('input, textarea, select, [contenteditable]');
    const combo = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
    if (combo || (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey)) {
      event.preventDefault();
      if (!paletteIsOpen()) open();
    }
  });
}
