// Draws a shareable poster for a module onto a <canvas>: headline, numbered tips in two
// columns, and a "→ try saying" line per tip. Always uses the light palette so the PNG
// looks the same no matter which theme the viewer is using.

const W = 1080;          // logical width (px); height grows with content
const SCALE = 2;         // render at 2x so downloads stay crisp
const PAD = 64;
const COL_GAP = 56;
const COL_W = (W - PAD * 2 - COL_GAP) / 2;

const C = {
  bg: '#f7f1e6',
  ink: '#1d2a44',
  soft: '#4a5570',
  muted: '#7a8196',
  accent: '#c8322b',
  mark: '#ffe8a3',
  rule: '#e0d4bf',
};
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif';

const FONTS = {
  brand: `700 22px ${SANS}`,
  title: `700 66px ${SERIF}`,
  subtitle: `italic 700 32px ${SERIF}`,
  num: `700 34px ${SERIF}`,
  tipTitle: `700 30px ${SERIF}`,
  body: `22px ${SANS}`,
  script: `italic 22px ${SERIF}`,
  arrow: `700 22px ${SANS}`,
  footer: `600 20px ${SANS}`,
  small: `17px ${SANS}`,
};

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
        ctx.fillRect(cx - block.space, ty - 3, block.space, size + 6);
      }
      for (const seg of word.segs) {
        const sw = ctx.measureText(seg.t).width;
        if (seg.mark) {
          ctx.fillStyle = C.mark;
          ctx.fillRect(cx, ty - 3, sw, size + 6);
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

const blockHeight = (block, lineHeight) => block.lines.length * lineHeight;

// ---------- Layout ----------

const LH = { title: 76, subtitle: 42, tipTitle: 37, body: 32, script: 31 };

function layoutTip(ctx, lesson, n) {
  ctx.font = FONTS.num;
  const numW = ctx.measureText(`${n}.`).width + 12;
  ctx.font = FONTS.arrow;
  const arrowW = ctx.measureText('→ ').width;
  const title = wrap(ctx, lesson.title, FONTS.tipTitle, COL_W - numW);
  const body = wrap(ctx, lesson.summary, FONTS.body, COL_W);
  const script = wrap(ctx, `“${lesson.try[0]}”`, FONTS.script, COL_W - arrowW);
  const height = blockHeight(title, LH.tipTitle) + 14 + blockHeight(body, LH.body) + 16 + blockHeight(script, LH.script);
  return { n, numW, arrowW, title, body, script, height };
}

function layout(ctx, mod) {
  const ig = mod.infographic || {};
  const accentWords = new Set((ig.highlight || '').toLowerCase().split(/\s+/).filter(Boolean));
  const title = wrap(ctx, ig.title || mod.title, FONTS.title, W - PAD * 2, { accentWords });
  const subtitle = wrap(ctx, ig.subtitle || `${mod.lessons.length} habits to practice this week`, FONTS.subtitle, W - PAD * 2);
  const tips = mod.lessons.map((lesson, i) => layoutTip(ctx, lesson, i + 1));

  const rows = [];
  for (let i = 0; i < tips.length; i += 2) {
    const pair = tips.slice(i, i + 2);
    rows.push({ tips: pair, height: Math.max(...pair.map(t => t.height)) });
  }

  const headerH = 48 + 30 + blockHeight(title, LH.title) + 12 + blockHeight(subtitle, LH.subtitle) + 40;
  const ROW_PAD = 36;
  const bodyH = rows.reduce((sum, r) => sum + r.height + ROW_PAD * 2, 0);
  const footerH = 110 + (mod.credit ? 28 : 0);
  return { title, subtitle, rows, ROW_PAD, headerH, height: headerH + bodyH + footerH };
}

// ---------- Drawing ----------

function drawLogo(ctx, x, y, size) {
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
  chevron([[7, 24], [16, 15], [25, 24]], C.ink);
  chevron([[10.5, 13.5], [16, 8], [21.5, 13.5]], C.accent);
}

function rule(ctx, x1, y1, x2, y2) {
  ctx.strokeStyle = C.rule;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawTip(ctx, tip, x, y) {
  ctx.font = FONTS.num;
  ctx.textBaseline = 'top';
  ctx.fillStyle = C.accent;
  ctx.fillText(`${tip.n}.`, x, y + (LH.tipTitle - 34) / 2);
  y += drawLines(ctx, tip.title, x + tip.numW, y, LH.tipTitle, { color: C.ink }) + 14;
  y += drawLines(ctx, tip.body, x, y, LH.body, { color: C.soft }) + 16;
  ctx.font = FONTS.arrow;
  ctx.fillStyle = C.accent;
  ctx.fillText('→', x, y + (LH.script - 22) / 2);
  drawLines(ctx, tip.script, x + tip.arrowW, y, LH.script, { color: C.ink });
}

/**
 * Renders `mod` onto `canvas`.
 * @param {HTMLCanvasElement} canvas
 * @param {{ mod: object, version: string, siteUrl: string }} opts
 */
export function renderInfographic(canvas, { mod, version, siteUrl }) {
  const ctx = canvas.getContext('2d');
  const L = layout(ctx, mod);

  canvas.width = W * SCALE;            // resizing resets the context state
  canvas.height = Math.ceil(L.height) * SCALE;
  ctx.scale(SCALE, SCALE);

  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, L.height);
  ctx.fillStyle = C.accent;
  ctx.fillRect(0, 0, W, 10);

  // Header
  let y = 48;
  ctx.font = FONTS.brand;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
  const brandW = ctx.measureText('ASCENDANT').width + 40;
  const bx = (W - brandW) / 2;
  drawLogo(ctx, bx, y - 4, 30);
  ctx.fillStyle = C.ink;
  ctx.textBaseline = 'top';
  ctx.fillText('ASCENDANT', bx + 40, y + 2);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  y += 30 + 30;
  y += drawLines(ctx, L.title, PAD, y, LH.title, { color: C.ink, align: 'center', width: W - PAD * 2 }) + 12;
  drawLines(ctx, L.subtitle, PAD, y, LH.subtitle, { color: C.accent, align: 'center', width: W - PAD * 2 });

  // Tips grid, with rules between rows and a divider between columns (like a printed poster)
  y = L.headerH;
  rule(ctx, PAD, y, W - PAD, y);
  for (const row of L.rows) {
    const top = y + L.ROW_PAD;
    row.tips.forEach((tip, i) => drawTip(ctx, tip, PAD + i * (COL_W + COL_GAP), top));
    if (row.tips.length === 2) rule(ctx, W / 2, y + 20, W / 2, y + row.height + L.ROW_PAD * 2 - 20);
    y += row.height + L.ROW_PAD * 2;
    rule(ctx, PAD, y, W - PAD, y);
  }

  // Footer
  y += 34;
  ctx.textBaseline = 'top';
  ctx.font = FONTS.footer;
  ctx.fillStyle = C.ink;
  ctx.fillText('Lead before you’re asked.', PAD, y);
  ctx.textAlign = 'right';
  ctx.fillStyle = C.accent;
  ctx.fillText(siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, ''), W - PAD, y);
  ctx.textAlign = 'left';
  y += 34;
  ctx.font = FONTS.small;
  ctx.fillStyle = C.muted;
  ctx.fillText(`More lessons, scripts and practice scenarios in the free Ascendant app · v${version}`, PAD, y);
  if (mod.credit) ctx.fillText(mod.credit.text, PAD, y + 28);

  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label',
    `Infographic: ${(mod.infographic?.title || mod.title)}. ` +
    mod.lessons.map((l, i) => `${i + 1}. ${l.title}`).join('. '));
}

export function canvasToBlob(canvas) {
  return new Promise((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Could not create image'))), 'image/png'));
}
