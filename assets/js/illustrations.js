// Flat-style office scenes for infographics, drawn with plain canvas calls (no image files,
// so exported PNGs never get "tainted"). Each scene draws in a 400×400 box and is clipped
// to a circle. Module posters use SCENES (one per module). Lesson posters use TEMPLATES,
// which are filled in per lesson (icon, people, colors) so every lesson looks different.

const P = {
  wall: '#f1e4cf', wallShade: '#e8d6ba', floor: '#d9c19d',
  wood: '#8f5f3b', woodTop: '#b37f53',
  navy: '#1d2a44', red: '#c8322b', teal: '#2f6f73', mustard: '#dca543', sage: '#8fae8b',
  cream: '#fffaf0', paper: '#fdf6e8', ink: '#1d2a44',
  sky: '#d4e5ec', city: '#a9bfcd', city2: '#90a8b9',
  metal: '#cdd3dd', metalDark: '#aab2c0', screen: '#2d3753',
  leaf: '#4f8a5b', leafDark: '#3a6b45', pot: '#c8693f',
  pants: '#2a3550',
  plum: '#7a3e65', blue: '#3f6fa8',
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
  drawIcon(ctx, icon, x + w / 2, y + h / 2, Math.min(w, h) / 56);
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
  if (['down', 'cup', 'point', 'raise'].includes(arms)) {
    rr(ctx, -50, 10, 17, 74, 9, shirt);
    circle(ctx, -41, 86, 8, SK);
  }
  if (arms === 'down' || arms === 'point-left') {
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
    if (holding === 'phone') {
      rr(ctx, -4, 14, 22, 38, 4, P.navy);
      rr(ctx, -1, 18, 16, 28, 2, P.sky);
    } else if (holding === 'clipboard') {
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
  // Raised arms: right arm up-right (point), near vertical (raise), or left arm up-left (point-left)
  const raised = { point: [34, -2.3], raise: [34, -2.85], 'point-left': [-34, 2.3] }[arms];
  if (raised) {
    ctx.save();
    ctx.translate(raised[0], 14);
    ctx.rotate(raised[1]);
    rr(ctx, -8, 0, 17, 70, 9, shirt);
    circle(ctx, 0, 74, arms === 'raise' ? 10 : 8, SK);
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

  'negotiating-raise'(ctx) {
    wall(ctx);
    windowView(ctx, 140, 34, 120, 100);
    bubble(ctx, 30, 72, 92, 62, { tail: 'right', icon: 'money' });
    bubble(ctx, 278, 72, 92, 62, { tail: 'left', icon: 'chart' });
    sparkle(ctx, 200, 156, 9, P.mustard);
    person(ctx, { x: 112, y: 198, s: 0.88, skin: 2, hair: 1, style: 'bun', shirt: P.teal, arms: 'down' });
    person(ctx, { x: 288, y: 198, s: 0.88, skin: 0, hair: 0, style: 'short', shirt: P.navy, arms: 'down' });
    desk(ctx, 282, 60, 340);
    notebook(ctx, 120, 272);
    mug(ctx, 262, 254, P.red);
  },

  'difficult-conversations'(ctx) {
    wall(ctx);
    floor(ctx, 336);
    windowView(ctx, 140, 34, 120, 96);
    bubble(ctx, 30, 70, 92, 62, { tail: 'right', icon: 'cloud' });
    bubble(ctx, 278, 70, 92, 62, { tail: 'left', icon: 'heart' });
    person(ctx, { x: 112, y: 198, s: 0.88, skin: 3, hair: 2, style: 'curly', shirt: P.plum, arms: 'down' });
    person(ctx, { x: 288, y: 198, s: 0.88, skin: 1, hair: 3, style: 'long', shirt: P.teal, arms: 'down' });
    desk(ctx, 282, 60, 340);
    mug(ctx, 138, 254, P.mustard);
    mug(ctx, 252, 254, P.navy);
    plant(ctx, 360, 330, 0.7);
  },

  'executive-presence'(ctx) {
    wall(ctx);
    floor(ctx, 336);
    windowView(ctx, 36, 58, 100, 88);
    bubble(ctx, 262, 56, 96, 62, { tail: 'left', icon: 'crown' });
    sparkle(ctx, 232, 86, 8, P.mustard);
    sparkle(ctx, 372, 150, 6, P.red);
    person(ctx, { x: 200, y: 140, s: 0.92, skin: 2, hair: 2, style: 'short', shirt: P.navy, standing: true, arms: 'point-left' });
    podium(ctx, 200, 252, P.teal);
    person(ctx, { x: 72, y: 372, s: 0.78, skin: 0, hair: 1, style: 'bun', shirt: P.red, back: true, arms: 'none' });
    person(ctx, { x: 330, y: 372, s: 0.78, skin: 3, hair: 3, style: 'curly', shirt: P.mustard, back: true, arms: 'none' });
  },

  'time-management'(ctx) {
    wall(ctx);
    floor(ctx, 336);
    clock(ctx, 92, 84, 28);
    bigCalendar(ctx, 218, 52, P.red);
    sparkle(ctx, 190, 70, 7, P.mustard);
    sparkle(ctx, 384, 70, 8, P.teal);
    person(ctx, { x: 128, y: 164, s: 0.9, skin: 1, hair: 0, style: 'short', shirt: P.teal, standing: true, arms: 'point' });
    plant(ctx, 352, 330, 0.8);
  },

  'personal-brand'(ctx) {
    wall(ctx);
    floor(ctx, 336);
    iconBoard(ctx, 226, 54, 130, 96, 'star', P.plum);
    bubble(ctx, 40, 70, 90, 60, { tail: 'right', icon: 'heart' });
    sparkle(ctx, 198, 62, 8, P.mustard);
    sparkle(ctx, 372, 190, 7, P.red);
    person(ctx, { x: 150, y: 170, s: 0.9, skin: 3, hair: 1, style: 'bun', shirt: P.plum, standing: true, arms: 'point' });
    plant(ctx, 350, 330, 0.8);
  },

  'emotional-intelligence'(ctx) {
    wall(ctx);
    floor(ctx, 336);
    thoughtCloud(ctx, 38, 40, 150, 104, 'heart');
    circle(ctx, 150, 152, 8, P.cream);
    circle(ctx, 162, 168, 5, P.cream);
    bubble(ctx, 272, 70, 92, 60, { tail: 'left', icon: 'dots' });
    sparkle(ctx, 236, 64, 8, P.mustard);
    person(ctx, { x: 138, y: 198, s: 0.88, skin: 1, hair: 3, style: 'curly', shirt: P.plum, arms: 'down' });
    person(ctx, { x: 288, y: 198, s: 0.88, skin: 0, hair: 0, style: 'short', shirt: P.teal, arms: 'down' });
    desk(ctx, 284, 60, 340);
    mug(ctx, 148, 256, P.red);
    plant(ctx, 362, 330, 0.65);
  },

  'strategic-thinking'(ctx) {
    wall(ctx);
    floor(ctx, 336);
    easel(ctx, 40, 62, 150, 106, 'target', P.blue);
    thoughtCloud(ctx, 238, 36, 130, 92, 'bulb');
    circle(ctx, 252, 138, 7, P.cream);
    circle(ctx, 262, 152, 4, P.cream);
    sparkle(ctx, 214, 214, 7, P.mustard);
    person(ctx, { x: 292, y: 176, s: 0.9, skin: 2, hair: 2, style: 'short', shirt: P.blue, standing: true, arms: 'point-left' });
    plant(ctx, 360, 332, 0.7);
  },

  delegation(ctx) {
    wall(ctx);
    floor(ctx, 336);
    checklist(ctx, 38, 58, 158, 3, 'check', P.teal);
    bubble(ctx, 226, 34, 84, 54, { tail: 'left', icon: 'star' });
    sparkle(ctx, 372, 96, 7, P.mustard);
    person(ctx, { x: 246, y: 176, s: 0.85, skin: 0, hair: 3, style: 'long', shirt: P.teal, standing: true, arms: 'cup', holding: 'clipboard' });
    person(ctx, { x: 342, y: 184, s: 0.8, skin: 2, hair: 2, style: 'short', shirt: P.mustard, standing: true, arms: 'down' });
    plant(ctx, 76, 332, 0.7);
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

// ---------- icons (bubbles, boards, badges) ----------
// Each icon is drawn centered on (cx, cy) at roughly 40×40 × s.

function star5(ctx, cx, cy, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r * 0.45 : r;
    ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

const ICONS = {
  dots: (ctx, x, y) => [-14, 0, 14].forEach(dx => circle(ctx, x + dx, y, 4.5, P.navy)),
  check: (ctx, x, y) => line(ctx, [[x - 13, y], [x - 3, y + 10], [x + 14, y - 10]], P.teal, 6),
  lines: (ctx, x, y) => [[-9, 30], [0, 22], [9, 30]].forEach(([dy, lw]) => line(ctx, [[x - lw / 2, y + dy], [x + lw / 2, y + dy]], P.navy, 4)),
  star: (ctx, x, y) => star5(ctx, x, y, 17, P.mustard),
  heart: (ctx, x, y) => {
    ctx.beginPath();
    ctx.moveTo(x, y + 12);
    ctx.bezierCurveTo(x - 22, y - 3, x - 9, y - 20, x, y - 7);
    ctx.bezierCurveTo(x + 9, y - 20, x + 22, y - 3, x, y + 12);
    ctx.fillStyle = P.red;
    ctx.fill();
  },
  bulb: (ctx, x, y) => {
    circle(ctx, x, y - 4, 12, P.mustard);
    rr(ctx, x - 6, y + 7, 12, 9, 2, P.metalDark);
    [[-20, -14, -14, -10], [20, -14, 14, -10], [0, -26, 0, -20]].forEach(([x1, y1, x2, y2]) => line(ctx, [[x + x1, y + y1], [x + x2, y + y2]], P.mustard, 3));
  },
  mail: (ctx, x, y) => {
    rr(ctx, x - 19, y - 13, 38, 26, 3, P.paper);
    ctx.strokeStyle = P.metalDark;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 19, y - 13, 38, 26);
    line(ctx, [[x - 17, y - 11], [x, y + 2], [x + 17, y - 11]], P.red, 3);
  },
  question: (ctx, x, y) => glyph(ctx, '?', x, y, P.red),
  exclaim: (ctx, x, y) => glyph(ctx, '!', x, y, P.red),
  target: (ctx, x, y) => {
    circle(ctx, x, y, 17, P.red);
    circle(ctx, x, y, 12, P.cream);
    circle(ctx, x, y, 7, P.red);
    line(ctx, [[x, y], [x + 18, y - 16]], P.navy, 3);
    poly(ctx, [[x + 18, y - 16], [x + 12, y - 17], [x + 17, y - 11]], P.navy);
  },
  chart: (ctx, x, y) => [[-15, 12, P.teal], [-3, 20, P.mustard], [9, 30, P.red]].forEach(([dx, h, c]) => rr(ctx, x + dx, y + 14 - h, 9, h, 2, c)),
  clock: (ctx, x, y) => clock(ctx, x, y, 14),
  list: (ctx, x, y) => [-11, 0, 11].forEach((dy, i) => {
    rr(ctx, x - 17, y + dy - 4, 8, 8, 2, i < 2 ? P.teal : P.metalDark);
    line(ctx, [[x - 4, y + dy], [x + 17, y + dy]], P.navy, 3);
  }),
  up: (ctx, x, y) => {
    line(ctx, [[x, y + 16], [x, y - 12]], P.teal, 6);
    poly(ctx, [[x - 13, y - 6], [x, y - 20], [x + 13, y - 6]], P.teal);
  },
  stop: (ctx, x, y) => {
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + (i * Math.PI) / 4;
      pts.push([x + Math.cos(a) * 18, y + Math.sin(a) * 18]);
    }
    poly(ctx, pts, P.red);
    rr(ctx, x - 10, y - 3, 20, 6, 2, P.cream);
  },
  people: (ctx, x, y) => [[-14, P.teal], [14, P.mustard], [0, P.navy]].forEach(([dx, c]) => {
    circle(ctx, x + dx, y - 6, 6, c);
    rr(ctx, x + dx - 9, y + 2, 18, 12, [8, 8, 2, 2], c);
  }),
  calendar: (ctx, x, y) => {
    rr(ctx, x - 17, y - 14, 34, 30, 4, P.paper);
    rr(ctx, x - 17, y - 14, 34, 9, [4, 4, 0, 0], P.red);
    rr(ctx, x + 2, y + 1, 8, 8, 2, P.mustard);
  },
  money: (ctx, x, y) => {
    [12, 4, -4].forEach(dy => {
      ellipse(ctx, x, y + dy + 3, 17, 7, '#b8862a');
      ellipse(ctx, x, y + dy, 17, 7, P.mustard);
    });
    glyph(ctx, '$', x, y - 13, '#8a5d12');
  },
  cloud: (ctx, x, y) => {
    circle(ctx, x + 10, y - 8, 11, P.mustard);
    [[0, 2, 12], [-11, 6, 9], [11, 6, 9], [3, -5, 10]].forEach(([dx, dy, r]) => circle(ctx, x + dx - 3, y + dy, r, P.metalDark));
    rr(ctx, x - 23, y + 4, 40, 12, 6, P.metalDark);
    line(ctx, [[x - 6, y + 16], [x - 10, y + 24], [x - 3, y + 24], [x - 7, y + 32]], P.mustard, 2.5);
  },
  crown: (ctx, x, y) => {
    poly(ctx, [[x - 18, y + 12], [x - 20, y - 10], [x - 9, y], [x, y - 14], [x + 9, y], [x + 20, y - 10], [x + 18, y + 12]], P.mustard);
    rr(ctx, x - 18, y + 12, 36, 6, 2, '#b8862a');
    [[-20, -10], [0, -14], [20, -10]].forEach(([dx, dy]) => circle(ctx, x + dx, y + dy, 3.5, P.red));
  },
  flag: (ctx, x, y) => {
    line(ctx, [[x - 8, y + 16], [x - 8, y - 16]], P.navy, 3);
    poly(ctx, [[x - 7, y - 16], [x + 15, y - 9], [x - 7, y - 2]], P.red);
  },
};

function glyph(ctx, ch, x, y, color) {
  ctx.font = '700 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(ch, x, y + 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

export const iconNames = Object.keys(ICONS);

function drawIcon(ctx, name, cx, cy, s = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  (ICONS[name] || ICONS.dots)(ctx, 0, 0);
  ctx.restore();
}

// ---------- extra props for lesson scenes ----------

function iconBoard(ctx, x, y, w, h, icon, frame = P.navy) {
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 8, frame);
  rr(ctx, x, y, w, h, 5, P.cream);
  drawIcon(ctx, icon, x + w / 2, y + h / 2, Math.min(w, h) / 46);
}
function easel(ctx, x, y, w, h, icon, frame) {
  line(ctx, [[x + w * 0.2, y + h], [x + w * 0.1, y + h + 80]], P.wood, 6);
  line(ctx, [[x + w * 0.8, y + h], [x + w * 0.9, y + h + 80]], P.wood, 6);
  iconBoard(ctx, x, y, w, h, icon, frame);
}
function checklist(ctx, x, y, w, rows, icon, frame) {
  const h = 34 + rows * 30;
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 8, frame);
  rr(ctx, x, y, w, h, 5, P.cream);
  rr(ctx, x + 14, y + 12, w * 0.5, 7, 3, frame);
  for (let i = 0; i < rows; i++) {
    const ry = y + 38 + i * 30;
    rr(ctx, x + 14, ry - 8, 16, 16, 3, i < rows - 1 ? P.teal : P.wallShade);
    if (i < rows - 1) line(ctx, [[x + 17, ry], [x + 21, ry + 4], [x + 28, ry - 4]], P.cream, 2.5);
    line(ctx, [[x + 42, ry], [x + w - 20 - (i % 2) * 30, ry]], P.metalDark, 4);
  }
  badge(ctx, x + w - 8, y + 4, 24, icon);
}
function badge(ctx, x, y, r, icon) {
  ctx.save();
  ctx.shadowColor = 'rgba(29,42,68,.18)';
  ctx.shadowBlur = 6;
  circle(ctx, x, y, r, P.cream);
  ctx.restore();
  drawIcon(ctx, icon, x, y, r / 26);
}
function bigCalendar(ctx, x, y, frame) {
  rr(ctx, x, y, 150, 132, 8, P.cream);
  rr(ctx, x, y, 150, 30, [8, 8, 0, 0], frame);
  [x + 34, x + 116].forEach(rx => rr(ctx, rx - 4, y - 8, 8, 18, 4, P.navy));
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 6; c++) {
      const marked = r === 2 && c === 3;
      rr(ctx, x + 12 + c * 22, y + 42 + r * 21, 17, 15, 3, marked ? P.mustard : P.wallShade);
    }
  }
  line(ctx, [[x + 76, y + 92], [x + 82, y + 98], [x + 92, y + 86]], P.navy, 3);
}
function thoughtCloud(ctx, x, y, w, h, icon) {
  ctx.save();
  ctx.shadowColor = 'rgba(29,42,68,.12)';
  ctx.shadowBlur = 8;
  ctx.fillStyle = P.cream;
  ctx.beginPath();
  [[0.25, 0.55, 0.28], [0.5, 0.4, 0.34], [0.75, 0.55, 0.28], [0.5, 0.68, 0.3]].forEach(([fx, fy, fr]) => {
    ctx.moveTo(x + fx * w + fr * h, y + fy * h);
    ctx.arc(x + fx * w, y + fy * h, fr * h, 0, Math.PI * 2);
  });
  ctx.fill();
  ctx.restore();
  drawIcon(ctx, icon, x + w / 2, y + h * 0.53, h / 60);
}
function paperStack(ctx, x, y) {
  [[0, P.mustard], [1, P.teal], [2, P.cream], [3, P.red], [4, P.cream], [5, P.sage]].forEach(([i, c]) => {
    ctx.save();
    ctx.translate(x, y - i * 17);
    ctx.rotate((i % 2 ? 1 : -1) * 0.05);
    rr(ctx, -40, -14, 80, 15, 2, c);
    ctx.restore();
  });
}
function podium(ctx, x, y, color) {
  poly(ctx, [[x - 50, y], [x + 50, y], [x + 40, y + 90], [x - 40, y + 90]], color);
  rr(ctx, x - 58, y - 10, 116, 14, 4, P.navy);
  line(ctx, [[x + 16, y - 10], [x + 30, y - 42]], P.metalDark, 3);
  circle(ctx, x + 31, y - 46, 6, P.navy);
}

// ---------- lesson scene templates ----------
// v = { icon, icon2, people: [p0, p1, p2, p3], accent, wall, variant }

const pp = (v, i, extra) => ({ ...v.people[i], ...extra });

const TEMPLATES = {
  desk(ctx, v) {
    wall(ctx, v.wall);
    if (v.variant % 2) bigCalendar(ctx, 40, 50, v.accent); else windowView(ctx, 48, 52, 150, 128);
    bubble(ctx, 236, 56, 112, 72, { tail: 'left', icon: v.icon });
    person(ctx, pp(v, 0, { x: 200, y: 176, arms: 'type' }));
    desk(ctx, 264);
    laptopBack(ctx, 200, 264);
    mug(ctx, 304, 236, v.accent);
    notebook(ctx, 68, 254);
  },

  presenting(ctx, v) {
    wall(ctx, v.wall);
    floor(ctx, 330);
    easel(ctx, 196, 74, 150, 112, v.icon, v.accent);
    sparkle(ctx, 372, 64, 9, P.mustard);
    person(ctx, pp(v, 0, { x: 118, y: 132, s: 0.95, standing: true, arms: 'point' }));
    person(ctx, pp(v, 1, { x: 72, y: 352, s: 0.8, back: true, arms: 'none' }));
    person(ctx, pp(v, 2, { x: 200, y: 360, s: 0.85, back: true, arms: 'none' }));
    person(ctx, pp(v, 3, { x: 330, y: 352, s: 0.8, back: true, arms: 'none' }));
  },

  'one-on-one'(ctx, v) {
    wall(ctx, v.wall);
    if (v.variant % 2) clock(ctx, 200, 70, 26); else windowView(ctx, 140, 36, 120, 100);
    bubble(ctx, 34, 76, 88, 60, { tail: 'right', icon: v.icon });
    bubble(ctx, 278, 76, 88, 60, { tail: 'left', icon: v.icon2 || 'dots' });
    person(ctx, pp(v, 0, { x: 112, y: 200, s: 0.88, arms: 'down' }));
    person(ctx, pp(v, 1, { x: 288, y: 200, s: 0.88, arms: 'down' }));
    desk(ctx, 284, 70, 330);
    mug(ctx, 140, 256, v.accent);
    notebook(ctx, 214, 274);
  },

  meeting(ctx, v) {
    wall(ctx, v.wall);
    clock(ctx, 84, 84, 26);
    iconBoard(ctx, 244, 44, 104, 76, v.icon, v.accent);
    person(ctx, pp(v, 1, { x: 100, y: 196, s: 0.85, arms: 'down' }));
    person(ctx, pp(v, 2, { x: 300, y: 196, s: 0.85, arms: 'down' }));
    person(ctx, pp(v, 0, { x: 200, y: 182, s: 0.9, arms: 'down' }));
    ellipse(ctx, 200, 312, 190, 50, P.wood);
    ellipse(ctx, 200, 302, 186, 46, P.woodTop);
    notebook(ctx, 90, 292);
    notebook(ctx, 250, 296);
    mug(ctx, 196, 276, v.accent);
  },

  hallway(ctx, v) {
    wall(ctx, v.wall);
    floor(ctx, 336);
    windowView(ctx, 128, 40, 144, 110);
    bubble(ctx, 40, 70, 84, 56, { tail: 'right', icon: v.icon });
    bubble(ctx, 278, 74, 84, 56, { tail: 'left', icon: v.icon2 || 'dots' });
    person(ctx, pp(v, 0, { x: 128, y: 162, s: 0.9, standing: true, arms: 'cup' }));
    person(ctx, pp(v, 1, { x: 272, y: 162, s: 0.9, standing: true, arms: 'cup' }));
    plant(ctx, 362, 330, 0.8);
  },

  stairs(ctx, v) {
    wall(ctx, v.wall);
    windowView(ctx, 40, 56, 120, 104);
    stairs(ctx);
    flag(ctx, 336, 190);
    bubble(ctx, 236, 74, 78, 54, { tail: 'left', icon: v.icon });
    sparkle(ctx, 352, 78, 8, P.mustard);
    person(ctx, pp(v, 0, { x: 172, y: 136, s: 0.72, standing: true, arms: 'point' }));
  },

  'manager-desk'(ctx, v) {
    wall(ctx, v.wall);
    floor(ctx, 334);
    calendar(ctx, 166, 44);
    bubble(ctx, 96, 40, 80, 54, { tail: 'left', icon: v.icon });
    sparkle(ctx, 300, 70, 8, P.mustard);
    person(ctx, pp(v, 1, { x: 294, y: 182, s: 0.9, arms: 'type' }));
    desk(ctx, 266, 180, 390);
    laptopBack(ctx, 296, 266);
    mug(ctx, 352, 238, v.accent);
    person(ctx, pp(v, 0, { x: 112, y: 150, s: 0.86, standing: true, arms: 'cup', holding: 'clipboard' }));
  },

  thinking(ctx, v) {
    wall(ctx, v.wall);
    windowView(ctx, 36, 70, 104, 92);
    thoughtCloud(ctx, 214, 44, 150, 104, v.icon);
    circle(ctx, 204, 160, 9, P.cream);
    circle(ctx, 190, 178, 6, P.cream);
    person(ctx, pp(v, 0, { x: 160, y: 200, s: 0.95, arms: 'down' }));
    desk(ctx, 282, 40, 300);
    notebook(ctx, 70, 272);
    mug(ctx, 240, 254, v.accent);
    plant(ctx, 344, 300, 0.85);
  },

  calendar(ctx, v) {
    wall(ctx, v.wall);
    floor(ctx, 334);
    bigCalendar(ctx, 196, 70, v.accent);
    badge(ctx, 346, 70, 26, v.icon);
    clock(ctx, 92, 82, 24);
    person(ctx, pp(v, 0, { x: 132, y: 150, s: 0.9, standing: true, arms: 'point' }));
    plant(ctx, 336, 322, 0.75);
  },

  phone(ctx, v) {
    wall(ctx, v.wall);
    floor(ctx, 334);
    windowView(ctx, 34, 60, 110, 96);
    bubble(ctx, 222, 90, 132, 58, { tail: 'left', icon: v.icon });
    bubble(ctx, 236, 172, 112, 50, { tail: 'left', icon: v.icon2 || 'dots' });
    person(ctx, pp(v, 0, { x: 150, y: 150, s: 0.9, standing: true, arms: 'cup', holding: 'phone' }));
  },

  stop(ctx, v) {
    wall(ctx, v.wall);
    floor(ctx, 334);
    paperStack(ctx, 300, 318);
    bubble(ctx, 40, 66, 92, 64, { tail: 'right', icon: v.icon });
    person(ctx, pp(v, 0, { x: 176, y: 150, s: 0.9, standing: true, arms: 'raise' }));
    sparkle(ctx, 330, 140, 7, P.mustard);
  },

  spotlight(ctx, v) {
    wall(ctx, '#2a3550');
    const g = ctx.createLinearGradient(200, 0, 200, 340);
    g.addColorStop(0, 'rgba(255,240,200,.65)');
    g.addColorStop(1, 'rgba(255,240,200,.12)');
    poly(ctx, [[170, 0], [230, 0], [320, 340], [80, 340]], g);
    ellipse(ctx, 200, 344, 160, 30, '#3a4766');
    ellipse(ctx, 200, 338, 150, 24, 'rgba(255,240,200,.35)');
    [[70, 80, 10], [330, 100, 8], [110, 170, 6], [300, 200, 9]].forEach(([x, y, r]) => sparkle(ctx, x, y, r, P.mustard));
    person(ctx, pp(v, 0, { x: 200, y: 150, s: 0.9, standing: true, arms: 'raise' }));
    badge(ctx, 292, 70, 28, v.icon);
  },

  notebook(ctx, v) {
    wall(ctx, v.wall);
    floor(ctx, 336);
    checklist(ctx, 52, 58, 196, 4, v.icon, v.accent);
    person(ctx, pp(v, 0, { x: 318, y: 152, s: 0.86, standing: true, arms: 'point-left' }));
    plant(ctx, 92, 330, 0.8);
  },
};

export const lessonSceneNames = Object.keys(TEMPLATES);

// ---------- themes, layouts and per-lesson art ----------

export const THEMES = {
  red: { accent: '#c8322b', bg: '#f6eee1', bgLight: '#fcf7ee', fleck: '#ebe0cd', wall: '#f1e4cf', action: '#1d2a44' },
  teal: { accent: '#2b6f73', bg: '#edf1e8', bgLight: '#f7f9f3', fleck: '#dde4d6', wall: '#e5ece0', action: '#1e4547' },
  plum: { accent: '#8a3b68', bg: '#f6ece9', bgLight: '#fcf6f4', fleck: '#e9dbd6', wall: '#f2e1dd', action: '#362039' },
  gold: { accent: '#9c6a0e', bg: '#f7f0de', bgLight: '#fcf9ee', fleck: '#eadfc4', wall: '#f3e6c7', action: '#2b2a36' },
  blue: { accent: '#2f5f9e', bg: '#ecf0f4', bgLight: '#f7f9fb', fleck: '#dbe2ea', wall: '#e2e9f0', action: '#1b2945' },
};
export const themeNames = Object.keys(THEMES);
export const LAYOUTS = ['split', 'hero', 'mirror'];

const SHIRTS = [P.navy, P.red, P.teal, P.mustard, P.sage, P.plum, P.blue];
const STYLES = ['short', 'long', 'bun', 'curly'];

function hashString(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}
function seeded(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// Keyword fallbacks so lessons without an "art" block still get a fitting scene.
const AUTO = [
  [/present|stage|spotlight/i, 'spotlight', 'star'],
  [/meeting|agenda|room/i, 'meeting', 'list'],
  [/feedback|praise/i, 'one-on-one', 'heart'],
  [/number|data|metric|chart/i, 'presenting', 'chart'],
  [/email|write|update|message/i, 'desk', 'mail'],
  [/time|date|deadline|early/i, 'calendar', 'clock'],
  [/career|level|promot|grow/i, 'stairs', 'up'],
  [/\bno\b|focus|priorit/i, 'stop', 'stop'],
  [/question|ask|why/i, 'thinking', 'question'],
  [/manager|boss/i, 'manager-desk', 'check'],
];

/**
 * Resolves the visual identity of a lesson: scene, icons, theme, layout and cast.
 * `index` is the lesson's position across all modules, so neighbors never share a theme.
 */
export function lessonArt(lesson, index = 0) {
  const art = lesson.art || {};
  const rand = seeded(hashString(lesson.id));
  const text = `${lesson.title} ${(lesson.tags || []).join(' ')}`;
  const auto = AUTO.find(([re]) => re.test(text));
  const scene = art.scene || (auto ? auto[1] : lessonSceneNames[hashString(lesson.id) % lessonSceneNames.length]);
  const theme = THEMES[art.theme] ? art.theme : themeNames[index % themeNames.length];
  const t = THEMES[theme];
  const people = [0, 1, 2, 3].map(i => ({
    skin: Math.floor(rand() * 4),
    hair: Math.floor(rand() * 4),
    style: STYLES[Math.floor(rand() * STYLES.length)],
    shirt: i === 0 ? t.accent : SHIRTS[Math.floor(rand() * SHIRTS.length)],
  }));
  return {
    scene,
    theme,
    layout: LAYOUTS.includes(art.layout) ? art.layout : LAYOUTS[index % LAYOUTS.length],
    v: {
      icon: art.icon || (auto ? auto[2] : 'bulb'),
      icon2: art.icon2,
      people,
      accent: t.accent,
      wall: t.wall,
      variant: Math.floor(rand() * 4),
    },
  };
}

// ---------- medallion rendering ----------

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

/**
 * Draws `paint(ctx)` (a 400×400 scene) clipped to a circle of diameter d at (cx, cy).
 * opts: { ring, shadow, vignette, edge (hex of the surrounding paper), ringColor }
 */
function medallion(ctx, cx, cy, d, paint, { ring = true, shadow = true, vignette = true, edge = '#f7f1e6', ringColor = 'rgba(200,50,43,.35)' } = {}) {
  if (shadow) {
    ctx.save();
    ctx.shadowColor = 'rgba(29,42,68,.18)';
    ctx.shadowBlur = d * 0.09;
    ctx.shadowOffsetY = d * 0.03;
    circle(ctx, cx, cy, d / 2, P.wall);
    ctx.restore();
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx - d / 2, cy - d / 2);
  ctx.scale(d / 400, d / 400);
  paint(ctx);
  ctx.restore();

  // fade the edge into the paper, like a vignette photo
  if (vignette) {
    const rgb = hexToRgb(edge);
    const g = ctx.createRadialGradient(cx, cy, d * 0.36, cx, cy, d / 2);
    g.addColorStop(0, `rgba(${rgb},0)`);
    g.addColorStop(1, `rgba(${rgb},.5)`);
    circle(ctx, cx, cy, d / 2, g);
  }
  if (ring) {
    ctx.beginPath();
    ctx.arc(cx, cy, d / 2 + 8, 0, Math.PI * 2);
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

/** Module scene (used on module posters and module cards). */
export function drawScene(ctx, name, cx, cy, d, opts) {
  medallion(ctx, cx, cy, d, SCENES[name] || SCENES.desk, opts);
}

/** Lesson scene: a template filled in with this lesson's icon, cast and theme. */
export function drawLessonScene(ctx, lesson, index, cx, cy, d, opts = {}) {
  const { scene, theme, v } = lessonArt(lesson, index);
  const t = THEMES[theme];
  medallion(ctx, cx, cy, d, c => TEMPLATES[scene](c, v), {
    edge: t.bg,
    ringColor: `rgba(${hexToRgb(t.accent)},.4)`,
    ...opts,
  });
}

export const moduleSceneName = mod => mod.infographic?.scene || (sceneNames.includes(mod.id) ? mod.id : 'desk');
