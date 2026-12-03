// Draws a shareable poster for a module onto a <canvas>, styled like a printed one-pager:
// big serif headline, numbered tips around a round illustration, "→ try saying" lines,
// paper texture and a follow footer. Always uses the light palette so the PNG looks the same
// in any theme. Records each tip's position so clicks can open the matching lesson.

import { drawScene, sceneNames } from './illustrations.js?v=1.3.0';

const W = 1080;            // logical width (px); height grows with content
const SCALE = 2;           // render at 2x so downloads stay crisp
const PAD = 62;
const COL_GAP = 60;
const COL_W = (W - PAD * 2 - COL_GAP) / 2;
const ART_D = 330;         // illustration diameter
const ART_GAP = 34;
const SIDE_W = (W - PAD * 2 - ART_D - ART_GAP * 2) / 2;
const ROW_PAD = 34;

const C = {
  bg: '#f6eee1',
  bgLight: '#fcf7ee',
  ink: '#1d2a44',
  soft: '#45506a',
  muted: '#7a8196',
  accent: '#c8322b',
  mark: '#ffe6a0',
  rule: '#d9cbb3',
};
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif';

const F = {
  brand: `700 21px ${SANS}`,
  title: `700 76px ${SERIF}`,
  subtitle: `italic 700 34px ${SERIF}`,
  num: `700 44px ${SERIF}`,
  tipTitle: `700 31px ${SERIF}`,
  body: `21px ${SANS}`,
  script: `italic 21px ${SERIF}`,
  arrow: `700 22px ${SANS}`,
  follow: `700 23px ${SANS}`,
  url: `600 20px ${SANS}`,
  small: `16px ${SANS}`,
};
const LH = { title: 82, subtitle: 42, tipTitle: 37, body: 31, script: 30 };

// ---------- Rich text: words made of segments, so [placeholders] can be highlighted ----------

// Splits text into words; each word is a list of { t, mark } segments. Tracks [ ... ] across spaces.
function toWords(text, { accentWords } = {}) {
  let inMark = false;
  return text.split(/\s+/).filter(Boolean).map(word => {
    const segs = [];
    let cur = '';
    let curMark = inMark;
    for (const ch of word) {
      if (ch === '[') {
        if (cur) segs.push({ t: cur, mark: curMark });
        cur = ch; curMark = inMark = true;
      } else if (ch === ']') {
        segs.push({ t: cur + ch, mark: true });
        cur = ''; curMark = inMark = false;
      } else {
        cur += ch;
      }
    }
    if (cur) segs.push({ t: cur, mark: curMark });
    const accent = accentWords?.has(word.toLowerCase().replace(/[^\p{L}\p{N}']/gu, ''));
    return { segs, accent };
  });
}

function wrap(ctx, text, font, maxWidth, opts) {
  ctx.font = font;
  const space = ctx.measureText(' ').width;
  const lines = [];
  let line = [];
  let lineW = 0;
  for (const word of toWords(text, opts)) {
    word.w = word.segs.reduce((sum, s) => sum + ctx.measureText(s.t).width, 0);
    const next = line.length ? lineW + space + word.w : word.w;
    if (line.length && next > maxWidth) {
      lines.push({ words: line, w: lineW });
      line = [word]; lineW = word.w;
    } else {
      line.push(word); lineW = next;
    }
  }
  if (line.length) lines.push({ words: line, w: lineW });
  return { lines, font, space };
}

const blockHeight = (block, lineHeight) => block.lines.length * lineHeight;

function drawLines(ctx, block, x, y, lineHeight, { color, align = 'left', width = 0 }) {
  ctx.font = block.font;
  ctx.textBaseline = 'top';
  const size = parseInt(/(\d+)px/.exec(block.font)[1], 10);
  block.lines.forEach((line, i) => {
    let cx = align === 'center' ? x + (width - line.w) / 2 : x;
    const ty = y + i * lineHeight + (lineHeight - size) / 2;
    line.words.forEach((word, wi) => {
      const prev = line.words[wi - 1];
      // Extend the highlight across spaces inside a multi-word [placeholder].
      if (prev && prev.segs.at(-1).mark && word.segs[0].mark && !prev.segs.at(-1).t.endsWith(']')) {
        ctx.fillStyle = C.mark;
        ctx.fillRect(cx - block.space, ty - 2, block.space, size + 5);
      }
      for (const seg of word.segs) {
        const sw = ctx.measureText(seg.t).width;
        if (seg.mark) {
          ctx.fillStyle = C.mark;
          ctx.fillRect(cx, ty - 2, sw, size + 5);
        }
        ctx.fillStyle = word.accent ? C.accent : color;
        ctx.fillText(seg.t, cx, ty);
        cx += sw;
      }
      cx += block.space;
    });
  });
  return block.lines.length * lineHeight;
}

// ---------- Layout ----------

function layoutTip(ctx, lesson, n, width) {
  ctx.font = F.num;
  const numW = ctx.measureText(`${n}.`).width + 12;
  ctx.font = F.arrow;
  const arrowW = ctx.measureText('→ ').width;
  const title = wrap(ctx, lesson.title, F.tipTitle, width - numW);
  const body = wrap(ctx, lesson.summary, F.body, width);
  const script = wrap(ctx, `“${lesson.try[0]}”`, F.script, width - arrowW);
  const height = Math.max(blockHeight(title, LH.tipTitle), 44) + 12 + blockHeight(body, LH.body) + 14 + blockHeight(script, LH.script);
  return { id: lesson.id, n, numW, arrowW, width, title, body, script, height };
}

// Rows mirror a printed one-pager: 1 & 2 on top, 3 · illustration · 4 in the middle, the rest in pairs.
function planRows(lessons) {
  const idx = lessons.map((_, i) => i);
  if (idx.length <= 2) return [{ type: 'feature', items: idx }];
  const rows = [{ type: 'pair', items: idx.slice(0, 2) }, { type: 'feature', items: idx.slice(2, 4) }];
  for (let i = 4; i < idx.length; i += 2) rows.push({ type: idx.length - i === 1 ? 'single' : 'pair', items: idx.slice(i, i + 2) });
  return rows;
}

function layout(ctx, mod) {
  const ig = mod.infographic || {};
  const accentWords = new Set((ig.highlight || '').toLowerCase().split(/\s+/).filter(Boolean));
  const title = wrap(ctx, ig.title || mod.title, F.title, W - PAD * 2, { accentWords });
  const subtitle = wrap(ctx, ig.subtitle || `${mod.lessons.length} habits to practice this week`, F.subtitle, W - PAD * 2 - 80);

  const rows = planRows(mod.lessons).map(row => {
    const width = row.type === 'feature' ? SIDE_W : row.type === 'single' ? W - PAD * 2 : COL_W;
    const tips = row.items.map(i => layoutTip(ctx, mod.lessons[i], i + 1, width));
    const tipsH = Math.max(0, ...tips.map(t => t.height));
    return { ...row, tips, height: row.type === 'feature' ? Math.max(tipsH, ART_D + 16) : tipsH };
  });

  const headerH = 50 + 56 + blockHeight(title, LH.title) + 14 + blockHeight(subtitle, LH.subtitle) + 64;
  const bodyH = rows.reduce((sum, r) => sum + r.height + ROW_PAD * 2, 0);
  const footerH = 140 + (mod.credit ? 30 : 0);
  return { title, subtitle, rows, headerH, height: Math.ceil(headerH + bodyH + footerH) };
}

// ---------- Drawing helpers ----------

// Small deterministic PRNG so the paper grain is identical on every render.
function prng(seed) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function paper(ctx, h) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, h);
  const g = ctx.createRadialGradient(W / 2, h * 0.35, 80, W / 2, h * 0.4, Math.max(W, h) * 0.75);
  g.addColorStop(0, C.bgLight);
  g.addColorStop(1, 'rgba(246,238,225,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, h);
  const rand = prng(7);
  for (let i = 0; i < (W * h) / 140; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(120,90,50,.045)' : 'rgba(255,255,255,.12)';
    const s = 0.6 + rand() * 1.4;
    ctx.fillRect(rand() * W, rand() * h, s, s);
  }
}

function drawLogo(ctx, x, y, size, { ink = C.ink, accent = C.accent } = {}) {
  const s = size / 32;
  ctx.lineWidth = 3.5 * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const chevron = (pts, color) => {
    ctx.strokeStyle = color;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, x + px * s, y + py * s));
    ctx.stroke();
  };
  chevron([[7, 24], [16, 15], [25, 24]], ink);
  chevron([[10.5, 13.5], [16, 8], [21.5, 13.5]], accent);
}

function rule(ctx, x1, y1, x2, y2, color = C.rule) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function ornament(ctx, y) {
  const cx = W / 2;
  rule(ctx, cx - 120, y, cx - 18, y, C.accent);
  rule(ctx, cx + 18, y, cx + 120, y, C.accent);
  ctx.save();
  ctx.translate(cx, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = C.accent;
  ctx.fillRect(-5, -5, 10, 10);
  ctx.restore();
}

function drawTip(ctx, tip, x, y, hits) {
  ctx.textBaseline = 'top';
  ctx.font = F.num;
  ctx.fillStyle = C.accent;
  ctx.fillText(`${tip.n}.`, x, y - 4);
  const titleH = Math.max(blockHeight(tip.title, LH.tipTitle), 44);
  drawLines(ctx, tip.title, x + tip.numW, y + (tip.title.lines.length === 1 ? 4 : 0), LH.tipTitle, { color: C.ink });
  let cy = y + titleH + 12;
  cy += drawLines(ctx, tip.body, x, cy, LH.body, { color: C.soft }) + 14;
  ctx.font = F.arrow;
  ctx.fillStyle = C.accent;
  ctx.fillText('→', x, cy + (LH.script - 22) / 2);
  drawLines(ctx, tip.script, x + tip.arrowW, cy, LH.script, { color: C.ink });
  hits.push({ id: tip.id, x: x - 12, y: y - 12, w: tip.width + 24, h: tip.height + 24 });
}

// ---------- Public API ----------

/**
 * Renders `mod` onto `canvas` and stores clickable tip areas on `canvas.infographicHits`
 * (in logical 1080px-wide coordinates).
 */
export function renderInfographic(canvas, { mod, version, siteUrl }) {
  const ctx = canvas.getContext('2d');
  const L = layout(ctx, mod);
  const hits = [];

  canvas.width = W * SCALE;            // resizing resets the context state
  canvas.height = L.height * SCALE;
  ctx.scale(SCALE, SCALE);
  paper(ctx, L.height);

  // Header: brand, headline, subtitle, ornament
  let y = 50;
  ctx.font = F.brand;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '5px';
  const brandW = ctx.measureText('ASCENDANT').width + 42;
  const bx = (W - brandW) / 2;
  drawLogo(ctx, bx, y - 6, 32);
  ctx.fillStyle = C.ink;
  ctx.textBaseline = 'top';
  ctx.fillText('ASCENDANT', bx + 42, y + 2);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  y += 56;
  y += drawLines(ctx, L.title, PAD, y, LH.title, { color: C.ink, align: 'center', width: W - PAD * 2 }) + 14;
  y += drawLines(ctx, L.subtitle, PAD + 40, y, LH.subtitle, { color: C.accent, align: 'center', width: W - PAD * 2 - 80 });
  ornament(ctx, y + 30);

  // Body rows
  y = L.headerH;
  rule(ctx, PAD, y, W - PAD, y);
  const scene = mod.infographic?.scene || (sceneNames.includes(mod.id) ? mod.id : 'desk');
  for (const row of L.rows) {
    const top = y + ROW_PAD;
    if (row.type === 'pair') {
      row.tips.forEach((tip, i) => drawTip(ctx, tip, PAD + i * (COL_W + COL_GAP), top, hits));
      rule(ctx, W / 2, y + 18, W / 2, y + row.height + ROW_PAD * 2 - 18);
    } else if (row.type === 'single') {
      drawTip(ctx, row.tips[0], PAD, top, hits);
    } else {
      drawScene(ctx, scene, W / 2, top + row.height / 2, ART_D);
      const [left, right] = row.tips;
      if (left) drawTip(ctx, left, PAD, top + (row.height - left.height) / 2, hits);
      if (right) drawTip(ctx, right, W - PAD - SIDE_W, top + (row.height - right.height) / 2, hits);
    }
    y += row.height + ROW_PAD * 2;
    rule(ctx, PAD, y, W - PAD, y);
  }

  // Footer: avatar + follow line, like a creator's sign-off
  y += 34;
  const ax = W / 2;
  const url = siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
  ctx.font = F.follow;
  const followText = 'Follow Ascendant for the unwritten rules at work';
  const textW = Math.max(ctx.measureText(followText).width, (ctx.font = F.url, ctx.measureText(url).width));
  const blockX = ax - (textW + 76) / 2;
  ctx.beginPath();
  ctx.arc(blockX + 30, y + 30, 30, 0, Math.PI * 2);
  ctx.fillStyle = C.ink;
  ctx.fill();
  drawLogo(ctx, blockX + 10, y + 9, 40, { ink: '#fffaf0', accent: '#ff6b5e' });
  ctx.textBaseline = 'top';
  ctx.font = F.follow;
  ctx.fillStyle = C.ink;
  ctx.fillText(followText, blockX + 76, y + 4);
  ctx.font = F.url;
  ctx.fillStyle = C.accent;
  ctx.fillText(url, blockX + 76, y + 36);

  y += 84;
  ctx.font = F.small;
  ctx.fillStyle = C.muted;
  ctx.textAlign = 'center';
  ctx.fillText(`Free lessons, scripts and practice scenarios · v${version}`, W / 2, y);
  if (mod.credit) ctx.fillText(mod.credit.text, W / 2, y + 26);
  ctx.textAlign = 'left';

  canvas.infographicHits = hits;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label',
    `Infographic: ${ig(mod).title}. ${ig(mod).subtitle}. ` +
    mod.lessons.map((l, i) => `${i + 1}. ${l.title}`).join('. '));
}

const ig = mod => ({
  title: mod.infographic?.title || mod.title,
  subtitle: mod.infographic?.subtitle || `${mod.lessons.length} habits to practice this week`,
});

/** Returns the lesson id under a click/pointer event, or null. */
export function hitTest(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * W;
  const y = ((event.clientY - rect.top) / rect.height) * (canvas.height / SCALE);
  const hit = (canvas.infographicHits || []).find(h => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
  return hit ? hit.id : null;
}

export function canvasToBlob(canvas) {
  return new Promise((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Could not create image'))), 'image/png'));
}
