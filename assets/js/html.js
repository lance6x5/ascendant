// Tiny safe templating: every interpolated value is HTML-escaped unless wrapped in raw().

class Raw {
  constructor(value) { this.value = value; }
  toString() { return this.value; }
}

export const raw = value => new Raw(value);

export function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);
}

function format(value) {
  if (value == null || value === false) return '';
  if (value instanceof Raw) return value.value;
  if (Array.isArray(value)) return value.map(format).join('');
  return escapeHTML(value);
}

export function html(strings, ...values) {
  return raw(strings.reduce((out, str, i) => out + str + (i < values.length ? format(values[i]) : ''), ''));
}

export function render(el, content) {
  el.innerHTML = format(content);
}

// Highlights [placeholders] in scripts so readers see what to fill in.
export function withPlaceholders(text) {
  return raw(escapeHTML(text).replace(/\[([^\]]+)\]/g, '<mark>[$1]</mark>'));
}
