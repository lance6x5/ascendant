// Dynamic motion: scroll reveals, count-ups, filling progress bars, 3D tilt cards, hero
// parallax, page transitions and confetti. Everything is skipped when the visitor's system
// asks for reduced motion.

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
export const motionOK = () => !reducedMotion.matches;

// Elements that slide/fade in as they scroll into view.
const REVEAL = '.card, .section-head, .tabs, .stats li, .chips, .breadcrumb, .lesson-section, .kbd-hint, .up-next';
const TILT = '.module-card, .module-nav-card, .tip, .infographic-card';

let observer;

function reveal(el) {
  el.classList.add('in');
  el.querySelectorAll('[data-count]').forEach(countUp);
  el.querySelectorAll('[data-width]').forEach(fill);
  if (el.matches('[data-width]')) fill(el);
}

/** Call after every render. `instant` skips animation (e.g. in-place refreshes). */
export function enhance(root, { instant = false } = {}) {
  const targets = [...root.querySelectorAll(REVEAL)].filter(el => !el.closest('.rise') && !el.closest('.reveal'));
  // Bars and counters that aren't inside a revealed element (e.g. in the hero) animate right away.
  const loose = [...root.querySelectorAll('[data-count], [data-width]')].filter(el => !targets.some(t => t.contains(el)));

  // Background tabs pause observers and animation frames; never leave content invisible.
  if (instant || !motionOK() || document.visibilityState === 'hidden') {
    targets.forEach(el => el.classList.add('reveal', 'in'));
    root.querySelectorAll('[data-count]').forEach(el => { el.textContent = el.dataset.count; });
    root.querySelectorAll('[data-width]').forEach(el => { el.style.width = el.dataset.width; });
    return;
  }

  observer ||= new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal(entry.target);
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });

  targets.forEach((el, i) => {
    el.classList.add('reveal');
    el.style.setProperty('--stagger', i % 8);
    observer.observe(el);
  });
  requestAnimationFrame(() => loose.forEach(reveal));
  if (finePointer.matches) {
    root.querySelectorAll(TILT).forEach(tilt);
    root.querySelectorAll('.hero-band').forEach(parallax);
  }
}

// ---------- counters & bars ----------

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

function fill(el) {
  requestAnimationFrame(() => { el.style.width = el.dataset.width; });
}

// ---------- 3D tilt with a moving shine ----------

function tilt(card) {
  if (card.dataset.tilt) return;
  card.dataset.tilt = '1';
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
  card.addEventListener('pointerleave', () => {
    card.style.transform = '';
  });
}

// ---------- hero parallax ----------

function parallax(hero) {
  if (hero.dataset.parallax) return;
  hero.dataset.parallax = '1';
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

// ---------- page transitions ----------

/** Runs `update` inside a View Transition when supported, so pages cross-fade and slide. */
export function transition(update) {
  if (!motionOK() || !document.startViewTransition) return update();
  return document.startViewTransition(update).finished.catch(() => {});
}

// ---------- confetti ----------

const COLORS = ['#c8322b', '#2f6f73', '#dca543', '#8a3b68', '#2f5f9e', '#5fcf8a'];

/** Bursts confetti from the center of `el`. */
export function confetti(el) {
  if (!motionOK()) return;
  const r = el.getBoundingClientRect();
  const ox = r.left + r.width / 2;
  const oy = r.top + r.height / 2;
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti';
  canvas.width = innerWidth * devicePixelRatio;
  canvas.height = innerHeight * devicePixelRatio;
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  ctx.scale(devicePixelRatio, devicePixelRatio);

  const parts = Array.from({ length: 90 }, () => {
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
}

// ---------- page-level effects (set up once) ----------

export function initGlobalMotion() {
  const header = document.querySelector('.site-header');
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.prepend(bar);
  const onScroll = () => {
    header.classList.toggle('scrolled', scrollY > 8);
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
}
