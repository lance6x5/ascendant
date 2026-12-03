// Flat-style office scenes for infographics, drawn with plain canvas calls (no image files,
// so exported PNGs never get "tainted"). Each scene draws in a 400×400 box and is clipped
// to a circle by drawScene(). Add a scene by writing a function and adding it to SCENES.

const P = {
  wall: '#f1e4cf', wallShade: '#e8d6ba', floor: '#d9c19d',
  wood: '#8f5f3b', woodTop: '#b37f53',
  navy: '#1d2a44', red: '#c8322b', teal: '#2f6f73', mustard: '#dca543', sage: '#8fae8b',
  cream: '#fffaf0', paper: '#fdf6e8', ink: '#1d2a44',
  sky: '#d4e5ec', city: '#a9bfcd', city2: '#90a8b9',
  metal: '#cdd3dd', metalDark: '#aab2c0', screen: '#2d3753',
  leaf: '#4f8a5b', leafDark: '#3a6b45', pot: '#c8693f',
  pants: '#2a3550',
};
const SKIN = ['#f2c9a8', '#d39a6f', '#8f5b3c', '#e8b48c'];
const HAIR = ['#2b2118', '#6b3e26', '#151515', '#b8732f'];

// ---------- primitives ----------

function rr(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function line(ctx, pts, stroke, width, cap = 'round') {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.lineJoin = 'round';
  ctx.stroke();
}
function sparkle(ctx, x, y, r, fill) {
  poly(ctx, [[x, y - r], [x + r * 0.25, y - r * 0.25], [x + r, y], [x + r * 0.25, y + r * 0.25],
    [x, y + r], [x - r * 0.25, y + r * 0.25], [x - r, y], [x - r * 0.25, y - r * 0.25]], fill);
}

// ---------- furniture & props ----------

function wall(ctx, color = P.wall) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 400, 400);
  // soft light from the top-left
  const g = ctx.createRadialGradient(110, 80, 20, 110, 80, 360);
  g.addColorStop(0, 'rgba(255,255,255,.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 400, 400);
}
function floor(ctx, y = 318) {
  rr(ctx, 0, y, 400, 400 - y, 0, P.floor);
  rr(ctx, 0, y, 400, 4, 0, P.wallShade);
}
function windowView(ctx, x, y, w, h) {
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 6, P.cream);
  rr(ctx, x, y, w, h, 3, P.sky);
  const buildings = [[0, .55, .16], [.14, .35, .14], [.27, .62, .12], [.38, .45, .18], [.55, .7, .1], [.64, .4, .17], [.8, .58, .2]];
  for (const [bx, bh, bw] of buildings) rr(ctx, x + bx * w, y + h * (1 - bh), bw * w, h * bh, 1, P.city);
  for (const [bx, bh, bw] of [[.07, .3, .12], [.46, .28, .14], [.72, .25, .12]]) rr(ctx, x + bx * w, y + h * (1 - bh), bw * w, h * bh, 1, P.city2);
  rr(ctx, x + w / 2 - 3, y, 6, h, 0, P.cream);
  rr(ctx, x, y + h * 0.45, w, 5, 0, P.cream);
}
function plant(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const leaves = [[-22, -46, -0.6], [20, -50, 0.6], [-6, -70, -0.15], [10, -66, 0.25], [-30, -24, -1], [28, -28, 1]];
  leaves.forEach(([lx, ly, rot], i) => ellipse(ctx, lx, ly, 11, 26, i % 2 ? P.leaf : P.leafDark, rot));
  poly(ctx, [[-22, -10], [22, -10], [16, 26], [-16, 26]], P.pot);
  rr(ctx, -25, -14, 50, 8, 3, '#b25a34');
  ctx.restore();
}
function desk(ctx, y, x1 = 30, x2 = 370) {
  rr(ctx, x1 + 14, y + 14, 12, 400 - y, 2, P.wood);
  rr(ctx, x2 - 26, y + 14, 12, 400 - y, 2, P.wood);
  rr(ctx, x1, y, x2 - x1, 16, 4, P.woodTop);
  rr(ctx, x1 + 6, y + 16, x2 - x1 - 12, 8, 0, P.wood);
}
function laptopBack(ctx, x, y) {
  rr(ctx, x - 48, y - 62, 96, 62, 6, P.metal);
  circle(ctx, x, y - 32, 6, P.metalDark);
  rr(ctx, x - 56, y - 2, 112, 6, 3, P.metalDark);
}
function mug(ctx, x, y, color = P.red) {
  ctx.beginPath();
  ctx.arc(x + 14, y + 12, 7, -Math.PI / 2, Math.PI / 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.stroke();
  rr(ctx, x - 12, y, 26, 28, [3, 3, 7, 7], color);
  line(ctx, [[x - 3, y - 6], [x - 1, y - 14]], 'rgba(29,42,68,.25)', 2);
  line(ctx, [[x + 5, y - 5], [x + 7, y - 15]], 'rgba(29,42,68,.25)', 2);
}
function notebook(ctx, x, y) {
  poly(ctx, [[x, y], [x + 50, y], [x + 58, y + 10], [x + 8, y + 10]], P.cream);
  line(ctx, [[x + 8, y + 4], [x + 40, y + 4]], P.metalDark, 1.5);
}
function clock(ctx, x, y, r) {
  circle(ctx, x, y, r + 4, P.navy);
  circle(ctx, x, y, r, P.cream);
  line(ctx, [[x, y], [x, y - r * 0.6]], P.navy, 3);
  line(ctx, [[x, y], [x + r * 0.45, y + r * 0.2]], P.red, 3);
  circle(ctx, x, y, 3, P.navy);
}
function stickyBoard(ctx, x, y) {
  rr(ctx, x, y, 110, 80, 6, P.cream);
  ctx.strokeStyle = P.metalDark;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, 110, 80);
  [[12, 12, P.mustard], [46, 10, P.teal], [80, 14, P.red], [20, 46, P.sage], [56, 44, P.mustard]].forEach(([nx, ny, c], i) => {
    ctx.save();
    ctx.translate(x + nx + 11, y + ny + 11);
    ctx.rotate((i % 2 ? 1 : -1) * 0.08);
    rr(ctx, -11, -11, 22, 22, 2, c);
    ctx.restore();
  });
}
function chartBoard(ctx, x, y) {
  line(ctx, [[x + 30, y + 110], [x + 15, y + 190]], P.wood, 6);
  line(ctx, [[x + 120, y + 110], [x + 135, y + 190]], P.wood, 6);
  rr(ctx, x - 6, y - 6, 162, 128, 8, P.navy);
  rr(ctx, x, y, 150, 116, 5, P.cream);
  [[22, 36, P.sage], [52, 54, P.teal], [82, 72, P.mustard], [112, 92, P.red]].forEach(([bx, bh, c]) => rr(ctx, x + bx, y + 104 - bh, 20, bh, 3, c));
  line(ctx, [[x + 22, y + 58], [x + 60, y + 42], [x + 90, y + 30], [x + 130, y + 10]], P.navy, 4);
  poly(ctx, [[x + 136, y + 4], [x + 124, y + 6], [x + 132, y + 16]], P.navy);
}
function bubble(ctx, x, y, w, h, { fill = P.cream, tail = 'left', icon = 'dots' } = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(29,42,68,.12)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  rr(ctx, x, y, w, h, 14, fill);
  const tx = tail === 'left' ? x + 18 : x + w - 18;
  poly(ctx, [[tx - 8, y + h - 2], [tx + 8, y + h - 2], [tx + (tail === 'left' ? -10 : 10), y + h + 14]], fill);
  ctx.restore();
  const cx = x + w / 2;
  const cy = y + h / 2;
  if (icon === 'dots') [-14, 0, 14].forEach(dx => circle(ctx, cx + dx, cy, 4.5, P.navy));
  if (icon === 'check') line(ctx, [[cx - 12, cy], [cx - 3, cy + 9], [cx + 13, cy - 9]], P.teal, 6);
  if (icon === 'lines') [[-12, 30], [0, 22], [12, 30]].forEach(([dy, lw]) => line(ctx, [[cx - lw / 2, cy + dy * 0.7], [cx + lw / 2, cy + dy * 0.7]], P.navy, 4));
  if (icon === 'star') sparkle(ctx, cx, cy, 15, P.mustard);
  if (icon === 'heart') {
    ctx.beginPath();
    ctx.moveTo(cx, cy + 10);
    ctx.bezierCurveTo(cx - 20, cy - 4, cx - 8, cy - 18, cx, cy - 7);
    ctx.bezierCurveTo(cx + 8, cy - 18, cx + 20, cy - 4, cx, cy + 10);
    ctx.fillStyle = P.red;
    ctx.fill();
  }
  if (icon === 'bulb') {
    circle(ctx, cx, cy - 3, 11, P.mustard);
    rr(ctx, cx - 6, cy + 7, 12, 8, 2, P.metalDark);
  }
  if (icon === 'mail') {
    rr(ctx, cx - 18, cy - 12, 36, 24, 3, P.paper);
    line(ctx, [[cx - 16, cy - 10], [cx, cy + 2], [cx + 16, cy - 10]], P.red, 3);
  }
}
function stairs(ctx) {
  const steps = 4;
  for (let i = 0; i < steps; i++) {
    const x = 40 + i * 80;
    const top = 350 - (i + 1) * 40;
    rr(ctx, x, top, 400 - x, 400 - top, [6, 0, 0, 0], i % 2 ? P.wallShade : '#dfc9a6');
    rr(ctx, x, top, 400 - x, 6, [6, 0, 0, 0], P.cream);
  }
}
function calendar(ctx, x, y) {
  rr(ctx, x, y, 100, 92, 6, P.cream);
  rr(ctx, x, y, 100, 22, [6, 6, 0, 0], P.red);
  [x + 24, x + 76].forEach(rx => rr(ctx, rx - 3, y - 6, 6, 14, 3, P.navy));
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 5; c++) {
      const marked = r === 1 && c === 3;
      rr(ctx, x + 10 + c * 17, y + 32 + r * 18, 13, 12, 2, marked ? P.mustard : P.wallShade);
    }
  }
}
function flag(ctx, x, y) {
  line(ctx, [[x, y], [x, y - 70]], P.navy, 4);
  poly(ctx, [[x + 2, y - 70], [x + 44, y - 58], [x + 2, y - 44]], P.red);
}

// ---------- people ----------
// (x, y) is the base of the neck. Seated people are drawn waist-up; desks drawn after them hide the rest.

function person(ctx, { x, y, s = 1, skin = 0, hair = 0, style = 'short', shirt = P.navy, standing = false, arms = 'down', back = false, holding = 'cup' }) {
  const SK = SKIN[skin];
  const HR = HAIR[hair];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  if (style === 'long' && !back) rr(ctx, -28, -56, 56, 78, 26, HR);
  if (standing) {
    rr(ctx, -30, 84, 27, 100, 10, P.pants);
    rr(ctx, 3, 84, 27, 100, 10, P.pants);
    ellipse(ctx, -18, 186, 18, 8, P.navy);
    ellipse(ctx, 18, 186, 18, 8, P.navy);
  }

  // arms that hang behind the torso
  if (['down', 'cup', 'point'].includes(arms)) {
    rr(ctx, -50, 10, 17, 74, 9, shirt);
    circle(ctx, -41, 86, 8, SK);
  }
  if (arms === 'down') {
    rr(ctx, 33, 10, 17, 74, 9, shirt);
    circle(ctx, 41, 86, 8, SK);
  }
  if (arms === 'cup') rr(ctx, 33, 10, 17, 46, 9, shirt);

  rr(ctx, -9, -14, 18, 20, 4, SK);                       // neck
  rr(ctx, -40, 0, 80, 92, [32, 32, 10, 10], shirt);      // torso
  if (!back) poly(ctx, [[-11, 0], [0, 14], [11, 0]], P.cream);

  if (arms === 'type') {
    rr(ctx, -46, 30, 18, 56, 9, shirt);
    rr(ctx, 28, 30, 18, 56, 9, shirt);
    circle(ctx, -36, 86, 8, SK);
    circle(ctx, 36, 86, 8, SK);
  }
  if (arms === 'cup') {
    rr(ctx, 8, 40, 40, 17, 8, shirt);                    // forearm across body
    if (holding === 'clipboard') {
      rr(ctx, -14, 6, 36, 48, 4, P.woodTop);
      rr(ctx, -10, 12, 28, 38, 2, P.cream);
      rr(ctx, -2, 3, 12, 7, 2, P.metalDark);
      [20, 28, 36].forEach(ly => line(ctx, [[-5, ly], [12, ly]], P.metalDark, 2));
      line(ctx, [[-6, 43], [-2, 47], [6, 39]], P.teal, 2.5);
    } else {
      rr(ctx, -2, 22, 20, 26, [3, 3, 6, 6], P.cream);
      rr(ctx, -2, 30, 20, 8, 0, P.red);
    }
    circle(ctx, 10, 50, 7, SK);
  }
  if (arms === 'point') {            // right arm raised up and to the right
    ctx.save();
    ctx.translate(34, 14);
    ctx.rotate(-2.3);
    rr(ctx, -8, 0, 17, 70, 9, shirt);
    circle(ctx, 0, 74, 8, SK);
    ctx.restore();
  }

  ellipse(ctx, 0, -34, 22, 25, back ? HR : SK);          // head
  if (!back) {
    if (style === 'short' || style === 'bun' || style === 'curly') {
      ctx.beginPath();
      ctx.ellipse(0, -40, 24, 21, 0, Math.PI, 0);
      ctx.fillStyle = HR;
      ctx.fill();
      rr(ctx, -24, -42, 7, 14, 3, HR);
      rr(ctx, 17, -42, 7, 14, 3, HR);
    }
    if (style === 'long') {
      ctx.beginPath();
      ctx.ellipse(0, -42, 25, 20, 0, Math.PI, 0);
      ctx.fillStyle = HR;
      ctx.fill();
    }
    if (style === 'bun') circle(ctx, 0, -66, 11, HR);
    if (style === 'curly') [-18, -8, 4, 16].forEach(dx => circle(ctx, dx, -56 + Math.abs(dx) * 0.25, 10, HR));
  }
  ctx.restore();
}

// ---------- scenes ----------

const SCENES = {
  desk(ctx) {
    wall(ctx);
    windowView(ctx, 48, 52, 150, 128);
    plant(ctx, 330, 236, 0.95);
    person(ctx, { x: 200, y: 172, skin: 0, hair: 1, style: 'long', shirt: P.teal, arms: 'type' });
    desk(ctx, 262);
    laptopBack(ctx, 200, 262);
    mug(ctx, 300, 234);
    notebook(ctx, 70, 252);
  },

  visibility(ctx) {
    wall(ctx);
    floor(ctx, 330);
    chartBoard(ctx, 198, 80);
    sparkle(ctx, 372, 70, 10, P.mustard);
    sparkle(ctx, 182, 62, 7, P.red);
    person(ctx, { x: 120, y: 132, s: 0.95, skin: 1, hair: 2, style: 'bun', shirt: P.red, standing: true, arms: 'point' });
    // audience, seen from behind
    person(ctx, { x: 70, y: 352, s: 0.8, skin: 0, hair: 1, style: 'short', shirt: P.navy, back: true, arms: 'none' });
    person(ctx, { x: 200, y: 360, s: 0.85, skin: 2, hair: 2, style: 'short', shirt: P.teal, back: true, arms: 'none' });
    person(ctx, { x: 330, y: 352, s: 0.8, skin: 3, hair: 3, style: 'long', shirt: P.mustard, back: true, arms: 'none' });
  },

  'communicating-up'(ctx) {
    wall(ctx);
    windowView(ctx, 36, 60, 130, 120);
    bubble(ctx, 236, 58, 120, 72, { tail: 'left', icon: 'mail' });
    sparkle(ctx, 370, 150, 8, P.mustard);
    person(ctx, { x: 200, y: 178, skin: 2, hair: 2, style: 'short', shirt: P.navy, arms: 'type' });
    desk(ctx, 266);
    laptopBack(ctx, 200, 266);
    mug(ctx, 92, 238, P.teal);
    plant(ctx, 336, 244, 0.8);
  },

  meetings(ctx) {
    wall(ctx);
    clock(ctx, 84, 82, 28);
    stickyBoard(ctx, 236, 46);
    person(ctx, { x: 100, y: 196, s: 0.85, skin: 3, hair: 0, style: 'short', shirt: P.mustard, arms: 'down' });
    person(ctx, { x: 300, y: 196, s: 0.85, skin: 1, hair: 1, style: 'curly', shirt: P.teal, arms: 'down' });
    person(ctx, { x: 200, y: 182, s: 0.9, skin: 0, hair: 3, style: 'long', shirt: P.red, arms: 'down' });
    ellipse(ctx, 200, 312, 190, 50, P.wood);
    ellipse(ctx, 200, 302, 186, 46, P.woodTop);
    notebook(ctx, 90, 292);
    notebook(ctx, 250, 296);
    mug(ctx, 196, 276, P.navy);
  },

  influence(ctx) {
    wall(ctx);
    floor(ctx, 336);
    windowView(ctx, 128, 40, 144, 110);
    bubble(ctx, 40, 66, 84, 56, { tail: 'right', icon: 'bulb' });
    bubble(ctx, 278, 70, 84, 56, { tail: 'left', icon: 'dots' });
    person(ctx, { x: 128, y: 162, s: 0.9, skin: 0, hair: 0, style: 'short', shirt: P.navy, standing: true, arms: 'cup' });
    person(ctx, { x: 272, y: 162, s: 0.9, skin: 2, hair: 2, style: 'long', shirt: P.mustard, standing: true, arms: 'cup' });
    plant(ctx, 362, 330, 0.8);
  },

  'owning-growth'(ctx) {
    wall(ctx);
    windowView(ctx, 40, 56, 120, 104);
    stairs(ctx);
    flag(ctx, 336, 190);
    sparkle(ctx, 300, 84, 10, P.mustard);
    sparkle(ctx, 360, 66, 6, P.red);
    sparkle(ctx, 250, 120, 6, P.teal);
    person(ctx, { x: 172, y: 136, s: 0.72, skin: 3, hair: 1, style: 'bun', shirt: P.teal, standing: true, arms: 'point' });
  },

  'managing-up'(ctx) {
    wall(ctx);
    floor(ctx, 334);
    calendar(ctx, 166, 44);
    bubble(ctx, 96, 40, 80, 54, { tail: 'left', icon: 'check' });
    sparkle(ctx, 300, 70, 8, P.mustard);
    person(ctx, { x: 294, y: 182, s: 0.9, skin: 1, hair: 2, style: 'short', shirt: P.navy, arms: 'type' });
    desk(ctx, 266, 180, 390);
    laptopBack(ctx, 296, 266);
    mug(ctx, 352, 238, P.red);
    person(ctx, { x: 112, y: 150, s: 0.86, skin: 0, hair: 3, style: 'long', shirt: P.teal, standing: true, arms: 'cup', holding: 'clipboard' });
  },

  feedback(ctx) {
    wall(ctx);
    windowView(ctx, 140, 36, 120, 100);
    bubble(ctx, 34, 70, 86, 60, { tail: 'right', icon: 'star' });
    bubble(ctx, 280, 70, 86, 60, { tail: 'left', icon: 'check' });
    person(ctx, { x: 112, y: 198, s: 0.88, skin: 1, hair: 0, style: 'short', shirt: P.red, arms: 'down' });
    person(ctx, { x: 288, y: 198, s: 0.88, skin: 0, hair: 3, style: 'long', shirt: P.navy, arms: 'down' });
    desk(ctx, 282, 70, 330);
    mug(ctx, 140, 254, P.teal);
    mug(ctx, 250, 254, P.mustard);
  },
};

export const sceneNames = Object.keys(SCENES);

/** Draws a scene clipped to a circle of diameter d centered at (cx, cy). */
export function drawScene(ctx, name, cx, cy, d) {
  const scene = SCENES[name] || SCENES.desk;
  ctx.save();
  // soft drop shadow under the medallion
  ctx.shadowColor = 'rgba(29,42,68,.18)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  circle(ctx, cx, cy, d / 2, P.wall);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx - d / 2, cy - d / 2);
  ctx.scale(d / 400, d / 400);
  scene(ctx);
  ctx.restore();

  // fade the edge into the paper, like a vignette photo
  const g = ctx.createRadialGradient(cx, cy, d * 0.36, cx, cy, d / 2);
  g.addColorStop(0, 'rgba(247,241,230,0)');
  g.addColorStop(1, 'rgba(247,241,230,.55)');
  circle(ctx, cx, cy, d / 2, g);
  ctx.beginPath();
  ctx.arc(cx, cy, d / 2 + 8, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(200,50,43,.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([2, 7]);
  ctx.stroke();
  ctx.setLineDash([]);
}
