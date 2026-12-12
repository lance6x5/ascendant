// Motion that carries meaning: progress bars fill to their value, the route line on the
// map climbs to the visitor's altitude, page changes cross-fade, toasts confirm actions and
// a contour ripple marks a lesson logged. When the system asks for reduced motion, every
// effect jumps straight to its final state.

import { icon } from './icons.js?v=1.39.0';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
export const motionOK = () => !reducedMotion.matches;

/** Call after every render. Sets bars and route lines to their values (animated via CSS). */
export function enhance(root, { instant = false } = {}) {
  assignTransitionNames(root);
  const settle = instant || !motionOK() || document.visibilityState === 'hidden';
  const apply = () => {
    root.querySelectorAll('[data-width]').forEach(el => { el.style.width = el.dataset.width; });
    root.querySelectorAll('[data-dash]').forEach(el => { el.style.strokeDashoffset = el.dataset.dash; });
  };
  if (settle) {
    root.classList.add('settled');
    apply();
    root.classList.remove('settled');
  } else {
    requestAnimationFrame(() => requestAnimationFrame(apply));
  }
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

// ---------- page transitions ----------

/** Runs `update` inside a View Transition when supported, so pages cross-fade and shared elements morph. */
export function transition(update) {
  if (!motionOK() || !document.startViewTransition || document.visibilityState === 'hidden') return update();
  return document.startViewTransition(update).finished.catch(() => {});
}

// ---------- toasts ----------

let toastHost;

/** Shows a short message at the bottom of the screen. `iconName` is a name from icons.js. */
export function toast(message, iconName = 'check') {
  toastHost ||= Object.assign(document.body.appendChild(document.createElement('div')), {
    className: 'toasts',
  });
  toastHost.setAttribute('role', 'status');
  toastHost.setAttribute('aria-live', 'polite');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span class="toast-icon">${icon(iconName, { size: 18 })}</span><span class="toast-text"></span>`;
  el.querySelector('.toast-text').textContent = message;
  toastHost.append(el);
  setTimeout(() => el.classList.add('out'), 2600);
  setTimeout(() => el.remove(), 3000);
}

// ---------- celebration ----------

/**
 * Contour lines ripple out from `el` (or from the middle of the screen), like rings on a
 * summit. `big` adds more rings for milestones, finished modules and level-ups.
 */
export function celebrate(el, { big = false } = {}) {
  if (!motionOK()) return;
  const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2.6, width: 0, height: 0 };
  const host = document.createElement('div');
  host.className = `contour-burst${big ? ' big' : ''}`;
  host.setAttribute('aria-hidden', 'true');
  host.style.left = `${r.left + r.width / 2}px`;
  host.style.top = `${r.top + r.height / 2}px`;
  const rings = big ? 5 : 3;
  for (let i = 0; i < rings; i++) {
    const ring = document.createElement('span');
    ring.style.setProperty('--i', i);
    host.append(ring);
  }
  document.body.append(host);
  setTimeout(() => host.remove(), big ? 1600 : 1100);
}

// ---------- page-level effects (set up once) ----------

export function initGlobalMotion() {
  const header = document.querySelector('.site-header');
  const top = document.createElement('button');
  top.type = 'button';
  top.className = 'to-top';
  top.setAttribute('aria-label', 'Back to top');
  top.innerHTML = icon('arrow-up');
  top.addEventListener('click', () => {
    scrollTo({ top: 0, behavior: motionOK() ? 'smooth' : 'auto' });
    document.getElementById('main')?.focus({ preventScroll: true });
  });
  document.body.append(top);

  const onScroll = () => {
    header.classList.toggle('scrolled', scrollY > 8);
    top.classList.toggle('show', scrollY > 900);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}
