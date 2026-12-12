// Pocket Zine icons: hand-drawn strokes, round ends, slightly uneven, 24px grid.
// Decorative (aria-hidden) unless the caller labels the control around them.
const P = {
  'arrow-right': '<path d="M3.5 12.5c5-.6 10-.4 16-.2M14 6.5l5.8 5.8-5.8 5.6"/>',
  'arrow-left': '<path d="M20.5 12.5c-5-.6-10-.4-16-.2M10 6.5L4.2 12.3l5.8 5.6"/>',
  check: '<path d="M4 13c2.3 1.7 4 3.6 5.5 5.9C12.4 12.8 16 7.9 20.5 4.4"/>',
  x: '<path d="M6 6.3c4 3.6 8 7.6 12 11.6M18.2 5.8C14 9.8 10 13.8 5.8 18"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M15 4.5H5.5A1.5 1.5 0 0 0 4 6v9.5"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.5L21 17M8.5 16.5L21 7"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.2"/><path d="M15.2 15.3c1.9 1.7 3.6 3.5 5.3 5.2"/>',
  bookmark: '<path d="M6.5 3.8h11v16.7l-5.6-4.3-5.4 4.3z"/>',
  link: '<path d="M10 14l4-4M8.5 11.5L6 14a3 3 0 0 0 4 4l2.5-2.5M15.5 12.5L18 10a3 3 0 0 0-4-4l-2.5 2.5"/>',
  download: '<path d="M12 4c.2 3.6.1 7.3 0 11M7 10.2l5 4.8 5-5M4 20c5.4-.3 10.7-.3 16 0"/>',
  upload: '<path d="M12 16c-.1-3.7 0-7.3 0-11M7 9.8L12 5l5 5M4 20c5.4-.3 10.7-.3 16 0"/>',
  reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4v5h5"/>',
  shuffle: '<path d="M4 7h3.5c4.5 0 4.5 10 9 10H20M4 17h3.5c1.5 0 2.4-1.1 3.2-2.6M13.3 9.6C14 8.1 15 7 16.5 7H20"/><path d="M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5"/>',
  pencil: '<path d="M4 20l1.1-4.6L15.6 5l3.4 3.4L8.6 18.9z"/><path d="M13.5 7.1l3.4 3.4"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  plus: '<path d="M12 4.5c.2 5 .1 10 0 15M4.5 12.2c5-.2 10-.1 15 0"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.4"/>',
  list: '<path d="M4 5.5c5.3-.3 10.7-.2 16 0M4 10.5c5.3-.2 10.7-.2 16 0M4 15.5c3.4-.2 6.7-.2 10 0M4 20.3c2.3-.2 4.7-.2 7 0"/>',
  poster: '<rect x="5" y="3.5" width="14" height="17" rx="1"/><path d="M8 8.3c2.7-.2 5.3-.2 8 0M8 12.2c2.7-.1 5.3-.1 8 0M8 16.2c1.3-.1 2.7-.1 4 0"/>',
  stamp: '<circle cx="12" cy="12" r="8.5" stroke-dasharray="2.4 2.2"/><path d="M8.5 12.6c1 .8 1.8 1.7 2.5 2.7 1.4-2.8 3-4.9 5-6.6"/>',
  page: '<path d="M6 3.5h8.5L18.5 7.5v13H6z"/><path d="M14 3.8V8h4.3"/>',
  module: '<path d="M4 6c2.8-1.4 5.5-1.4 8 .4 2.5-1.8 5.2-1.8 8-.4v13c-2.8-1.4-5.5-1.4-8 .4-2.5-1.8-5.2-1.8-8-.4z"/><path d="M12 6.4V19.4"/>',
  topic: '<path d="M4 12.4V4.5h7.9l8.6 8.6-7.9 7.9z"/><circle cx="8.3" cy="8.6" r="1.4"/>',
  lesson: '<path d="M6 4c4-.2 8-.2 12 0v16c-4 .2-8 .2-12 0z"/><path d="M9 8.5c2-.1 4-.1 6 0M9 12c2-.1 4-.1 6 0"/>',
  new: '<path d="M12 3.5l2 5.3 5.6.3-4.4 3.5 1.5 5.4L12 15l-4.7 3 1.5-5.4-4.4-3.5 5.6-.3z"/>',
  sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  moon: '<path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z"/>',
};

/** An inline SVG string. opts: { size = 22, stroke = 2.2, label } */
export function icon(name, { size = 22, stroke = 2.2, label } = {}) {
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="i i-${name}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" ${a11y}>${P[name] || ''}</svg>`;
}
