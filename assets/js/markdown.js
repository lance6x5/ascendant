// Minimal Markdown renderer for CHANGELOG.md (headings, lists, paragraphs, inline code/bold/links).
import { escapeHTML } from './html.js?v=1.27.0';

function inline(text) {
  return escapeHTML(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

export function renderMarkdown(source) {
  const out = [];
  let list = null;
  let para = [];

  const flushPara = () => {
    if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`);
    para = [];
  };
  const flushList = () => {
    if (list) out.push(`<ul>${list.map(item => `<li>${inline(item)}</li>`).join('')}</ul>`);
    list = null;
  };

  for (const line of source.replace(/\r\n/g, '\n').split('\n')) {
    const heading = /^(#{1,4})\s+(.*)$/.exec(line);
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line);

    if (/^\[[^\]]+\]:\s/.test(line)) continue;           // link reference definitions
    if (/^<!--.*-->$/.test(line.trim())) continue;       // single-line HTML comments

    if (heading) {
      flushPara(); flushList();
      // "## [1.2.0] - 2026-01-01" -> "1.2.0 - 2026-01-01"
      const level = heading[1].length;
      const text = heading[2].replace(/^\[([^\]]+)\]/, '$1');
      out.push(`<h${level}>${inline(text)}</h${level}>`);
    } else if (bullet) {
      flushPara();
      (list ||= []).push(bullet[1]);
    } else if (!line.trim()) {
      flushPara(); flushList();
    } else if (list && /^\s+/.test(line)) {
      list[list.length - 1] += ' ' + line.trim();        // wrapped list item
    } else {
      flushList();
      para.push(line.trim());
    }
  }
  flushPara(); flushList();
  return out.join('\n');
}
