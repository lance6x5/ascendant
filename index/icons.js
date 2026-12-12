// Index design icons: straight strokes, square ends, one weight, 24px grid. Decorative unless labelled.
const P = {
  'arrow-right': '<path d="M4 12h15M13 6l6 6-6 6"/>',
  'arrow-left': '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  'arrow-up': '<path d="M12 20V5M6 11l6-6 6 6"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  copy: '<rect x="8" y="8" width="12" height="12"/><path d="M16 4H4v12"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/>',
  bookmark: '<path d="M6 3.5h12v17l-6-4.5-6 4.5z"/>',
  link: '<path d="M10 14l4-4M8.5 11.5L6 14a3 3 0 0 0 4 4l2.5-2.5M15.5 12.5L18 10a3 3 0 0 0-4-4l-2.5 2.5"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>',
  upload: '<path d="M12 16V5M7 10l5-5 5 5M4 20h16"/>',
  reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4v5h5"/>',
  image: '<rect x="5" y="3.5" width="14" height="17"/><path d="M8 8h8M8 12h8M8 16h4"/>',
  list: '<path d="M4 5h16M4 10h16M4 15h10M4 20h7"/>',
  target: '<rect x="4" y="4" width="16" height="16"/><rect x="9" y="9" width="6" height="6"/>',
  pencil: '<path d="M4 20l1-4.5L15.5 5l3.5 3.5L8.5 19z"/><path d="M13.5 7l3.5 3.5"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
  shuffle: '<path d="M4 7h3.5c4.5 0 4.5 10 9 10H20M4 17h3.5c1.5 0 2.4-1.1 3.2-2.6M13.3 9.6C14 8.1 15 7 16.5 7H20"/><path d="M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5"/>',
  page: '<path d="M6 3.5h8.5l3.5 3.5v13.5H6z"/><path d="M14 3.5V7.5h4"/>',
  module: '<path d="M4 4h16v16H4zM4 9h16"/>',
  lesson: '<path d="M4 5h16M4 10h16M4 15h10"/>',
  topic: '<path d="M4 12l8-8h8v8l-8 8z"/><path d="M15.5 8.5h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  info: '<rect x="4" y="4" width="16" height="16"/><path d="M12 11v6M12 7.5v1"/>',
};

export function icon(name, { size = 20, label = '' } = {}) {
  const body = P[name] || P.page;
  const a11y = label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="i" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" ${a11y}>${body}</svg>`;
}
