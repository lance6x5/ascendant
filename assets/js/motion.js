// Dynamic motion: scroll reveals, count-ups, filling bars and rings, 3D tilt cards, cursor
// glow, hero parallax, magnetic buttons, ripples, toasts, shared-element page transitions,
// confetti and a back-to-top button. Everything degrades gracefully when the visitor's
// system asks for reduced motion, and content never stays hidden in background tabs.

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
export const motionOK = () => !reducedMotion.matches;

// Elements that slide/fade in as they scroll into view.
const REVEAL = [
  '.card', '.section-head', '.tabs', '.stats li', '.chips', '.breadcrumb', '.lesson-section', '.script',
  '.kbd-hint', '.up-next', '.timeline > *', '.ring-wrap', '.empty-art',
].join(', ');
const TILT = '.module-card, .module-nav-card, .tip, .infographic-card';
const GLOW = '.page-hero, .score-card, .progress-card, .empty';
const ANIMATED_VALUES = '[data-count], [data-width], [data-ring]';

let observer;

function reveal(el) {
  el.classList.add('in');
  el.querySelectorAll(ANIMATED_VALUES).forEach(animateValue);
  if (el.matches(ANIMATED_VALUES)) animateValue(el);
}

function animateValue(el) {
  if (el.dataset.count != null) countUp(el);
  if (el.dataset.width != null) requestAnimationFrame(() => { el.style.width = el.dataset.width; });
  if (el.dataset.ring != null) requestAnimationFrame(() => { el.style.strokeDashoffset = el.dataset.ring; });
}

function settleValue(el) {
  if (el.dataset.count != null) el.textContent = el.dataset.count;
  if (el.dataset.width != null) el.style.width = el.dataset.width;
  if (el.dataset.ring != null) el.style.strokeDashoffset = el.dataset.ring;
}

/** Call after every render. `instant` skips animation (e.g. in-place refreshes). */
export function enhance(root, { instant = false } = {}) {
  assignTransitionNames(root);
  const targets = [...root.querySelectorAll(REVEAL)].filter(el => !el.closest('.rise') && !el.classList.contains('reveal'));
  // Values that aren't inside a revealed element (e.g. in the hero) animate right away.
  const loose = [...root.querySelectorAll(ANIMATED_VALUES)].filter(el => !targets.some(t => t.contains(el)));

  // Background tabs pause observers and animation frames; never leave content invisible.
  if (instant || !motionOK() || document.visibilityState === 'hidden') {
    targets.forEach(el => el.classList.add('reveal', 'in'));
    root.querySelectorAll(ANIMATED_VALUES).forEach(settleValue);
    return;
  }

  observer ||= new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal(entry.target);
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });

  splitHeadings(root);

  targets.forEach((el, i) => {
    el.classList.add('reveal');
    el.style.setProperty('--stagger', i % 8);
    observer.observe(el);
  });
  loose.forEach(animateValue);

  if (finePointer.matches) {
    root.querySelectorAll(TILT).forEach(tilt);
    root.querySelectorAll(GLOW).forEach(glow);
    root.querySelectorAll('.hero-band').forEach(parallax);
    root.querySelectorAll('.magnetic').forEach(magnetic);
  }
}

// Page headings rise in word by word (the home headline is already authored this way).
function splitHeadings(root) {
  root.querySelectorAll('.page-hero h1, .not-found h1').forEach(h => {
    if (h.dataset.split || h.querySelector('.word')) return;
    h.dataset.split = '1';
    const text = h.textContent.trim();
    h.setAttribute('aria-label', text);
    h.classList.add('words');
    h.textContent = '';
    text.split(/\s+/).forEach((word, i, all) => {
      const span = document.createElement('span');
      span.className = 'word';
      span.setAttribute('aria-hidden', 'true');
      span.style.setProperty('--i', i);
      span.textContent = word;
      h.append(span);
      if (i < all.length - 1) h.append(' ');
    });
  });
}

// Shared-element transitions: the same data-vt name on two pages morphs one into the other.
function assignTransitionNames(root) {
  const used = new Set();
  root.querySelectorAll('[data-vt]').forEach(el => {
    const name = el.dataset.vt.replace(/[^\w-]/g, '-');
    if (used.has(name)) return;
    used.add(name);
    el.style.viewTransitionName = name;
  });
}

// ---------- counters ----------

function countUp(el) {
  if (el.dataset.counted) return;
  el.dataset.counted = '1';
  const target = Number(el.dataset.count);
  const start = performance.now();
  const duration = 1100;
  const step = now => {
    const t = Math.min(1, (now - start) / duration);
    el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------- pointer effects ----------

function once(el, key) {
  if (el.dataset[key]) return false;
  el.dataset[key] = '1';
  return true;
}

function tilt(card) {
  if (!once(card, 'tilt')) return;
  card.classList.add('tilt');
  const shine = document.createElement('span');
  shine.className = 'shine';
  shine.setAttribute('aria-hidden', 'true');
  card.append(shine);
  card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    const max = card.matches('.tip') ? 3 : 7;
    card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg) translateY(-4px)`;
    card.style.setProperty('--mx', `${x * 100}%`);
    card.style.setProperty('--my', `${y * 100}%`);
  });
  card.addEventListener('pointerleave', () => { card.style.transform = ''; });
}

// A soft spotlight that follows the cursor across large panels.
function glow(el) {
  if (!once(el, 'glow')) return;
  el.classList.add('glow');
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--gx', `${e.clientX - r.left}px`);
    el.style.setProperty('--gy', `${e.clientY - r.top}px`);
  });
}

function parallax(hero) {
  if (!once(hero, 'parallax')) return;
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    hero.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  });
  hero.addEventListener('pointerleave', () => {
    hero.style.setProperty('--px', 0);
    hero.style.setProperty('--py', 0);
  });
}

// Buttons that lean toward the cursor.
function magnetic(btn) {
  if (!once(btn, 'magnetic')) return;
  btn.addEventListener('pointermove', e => {
    const r = btn.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    btn.style.translate = `${dx * 0.18}px ${dy * 0.3}px`;
  });
  btn.addEventListener('pointerleave', () => { btn.style.translate = ''; });
}

// Material-style ripple from the click point.
function ripple(e) {
  const host = e.target.closest('.btn, .option, .tabs a, .chips a, .site-nav a');
  if (!host || !motionOK()) return;
  const r = host.getBoundingClientRect();
  const size = Math.max(r.width, r.height) * 2;
  const dot = document.createElement('span');
  dot.className = 'ripple';
  dot.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
  host.classList.add('has-ripple');
  host.append(dot);
  dot.addEventListener('animationend', () => dot.remove());
}

// ---------- page transitions ----------

/** Runs `update` inside a View Transition when supported, so pages cross-fade and shared elements morph. */
export function transition(update) {
  if (!motionOK() || !document.startViewTransition || document.visibilityState === 'hidden') return update();
  return document.startViewTransition(update).finished.catch(() => {});
}

// ---------- toasts ----------

let toastHost;

/** Shows a short message that slides in at the bottom of the screen. */
export function toast(message, icon = '✓') {
  toastHost ||= Object.assign(document.body.appendChild(document.createElement('div')), {
    className: 'toasts',
  });
  toastHost.setAttribute('role', 'status');
  toastHost.setAttribute('aria-live', 'polite');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = '<span class="toast-icon"></span><span class="toast-text"></span>';
  el.querySelector('.toast-icon').textContent = icon;
  el.querySelector('.toast-text').textContent = message;
  toastHost.append(el);
  setTimeout(() => el.classList.add('out'), 2400);
  setTimeout(() => el.remove(), 2900);
}

// ---------- confetti ----------

const COLORS = ['#c8322b', '#2f6f73', '#dca543', '#8a3b68', '#2f5f9e', '#5fcf8a'];

/** Bursts confetti from the center of `el` (or the screen center). */
export function confetti(el, count = 90) {
  if (!motionOK()) return;
  const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 3, width: 0, height: 0 };
  const ox = r.left + r.width / 2;
  const oy = r.top + r.height / 2;
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti';
  canvas.width = innerWidth * devicePixelRatio;
  canvas.height = innerHeight * devicePixelRatio;
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  ctx.scale(devicePixelRatio, devicePixelRatio);

  const parts = Array.from({ length: count }, () => {
    const a = Math.random() * Math.PI * 2;
    const v = 4 + Math.random() * 7;
    return {
      x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5,
      s: 5 + Math.random() * 6, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
      c: COLORS[Math.floor(Math.random() * COLORS.length)], round: Math.random() > 0.6,
    };
  });
  const start = performance.now();
  const frame = now => {
    const t = now - start;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalAlpha = Math.max(0, 1 - t / 1600);
    for (const p of parts) {
      p.vy += 0.28;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.s / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      }
      ctx.restore();
    }
    if (t < 1600) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
  setTimeout(() => canvas.remove(), 2500);   // safety net if frames are paused
}

// ---------- page-level effects (set up once) ----------

export function initGlobalMotion() {
  const header = document.querySelector('.site-header');
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.prepend(bar);

  const top = document.createElement('button');
  top.type = 'button';
  top.className = 'to-top';
  top.setAttribute('aria-label', 'Back to top');
  top.textContent = '↑';
  top.addEventListener('click', () => scrollTo({ top: 0, behavior: motionOK() ? 'smooth' : 'auto' }));
  document.body.append(top);

  const onScroll = () => {
    header.classList.toggle('scrolled', scrollY > 8);
    top.classList.toggle('show', scrollY > 600);
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  document.addEventListener('pointerdown', ripple);
  onScroll();
}
