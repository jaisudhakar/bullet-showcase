import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { TRIMS, FINISHES, LIGHTS, SPECS, inr } from '../data.js';
import { $, $$, clamp, radioGroup, reducedMotion } from './env.js';

// Shared state so other sections (doors, booking, EMI) can read and set the choice.
export const choice = { trim: 'black-gold', finish: 'black-gold', light: 'studio' };
const listeners = new Set();
export const onChoice = (fn) => listeners.add(fn);
let api = null;
export const setTrim = (id) => api?.trims.pick(id, true);
/** Pick a paint from elsewhere on the page; the trim follows the paint. */
export const setFinish = (id) => {
  if (!api) return;
  const f = FINISHES.find((x) => x.id === id);
  if (f && f.trim !== choice.trim) api.trims.pick(f.trim, false);
  api.finishes.pick(id, true);
};

const loaded = new Map();
function loadImage(src) {
  if (!loaded.has(src)) {
    loaded.set(src, new Promise((res) => {
      const i = new Image();
      i.onload = i.onerror = () => res(src);
      i.src = src;
    }));
  }
  return loaded.get(src);
}

export function initConfigurator() {
  const section = $('#bike');
  const stage = $('[data-stage]');
  const bike = $('[data-config-bike]');
  const img = $('[data-config-img]');
  const mirror = $('[data-config-mirror]');

  $('[data-specs]').innerHTML = SPECS.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');

  // Paint
  const finishWrap = $('[data-finishes]');
  const finishes = radioGroup(finishWrap, FINISHES, (id, user) => {
    const f = FINISHES.find((x) => x.id === id);
    choice.finish = id;
    $('[data-finish-name]').textContent = f.name;
    if (!user) return;
    if (f.trim !== choice.trim) api?.trims.pick(f.trim, false);
    img.classList.add('is-swapping');
    loadImage(f.src).then(() => {
      img.src = f.src;
      mirror.src = f.src;
      img.alt = `Bullet 350 in ${f.name}`;
      requestAnimationFrame(() => img.classList.remove('is-swapping'));
    });
  }, choice.finish);
  finishes.buttons.forEach((b) => {
    const f = FINISHES.find((x) => x.id === b.dataset.id);
    b.style.setProperty('--sw', f.hex);
    if (f.ring) b.style.setProperty('--ring', f.ring);
    b.setAttribute('aria-label', f.name);
    b.title = f.name;
  });

  // Trim
  const trims = radioGroup($('[data-trims]'), TRIMS, (id, user) => {
    const t = TRIMS.find((x) => x.id === id);
    choice.trim = id;
    $('[data-trim-name]').textContent = t.name;
    animatePrice(t.price);
    if (user && FINISHES.find((x) => x.id === choice.finish)?.trim !== id) finishes.pick(t.finish, true);
    listeners.forEach((fn) => fn(choice));
  }, choice.trim);
  trims.buttons.forEach((b) => (b.textContent = TRIMS.find((x) => x.id === b.dataset.id).name));

  // Light
  const lights = radioGroup($('[data-lights]'), LIGHTS, (id) => {
    choice.light = id;
    section.dataset.light = id;
  }, choice.light);
  lights.buttons.forEach((b) => (b.textContent = LIGHTS.find((x) => x.id === b.dataset.id).name));

  api = { trims, finishes, lights };

  // Warm the other paints once the page is idle.
  setTimeout(() => FINISHES.forEach((f) => loadImage(f.src)), 4000);

  // Drag to turn: a photo cannot really turn, so it swings a little in 3D and springs back.
  let startX = 0;
  let dragging = false;
  const turn = { ry: 0 };
  const paintTurn = () => bike.style.setProperty('--ry', turn.ry.toFixed(2) + 'deg');
  const ry = (v) => gsap.to(turn, { ry: v, duration: 0.6, ease: 'power3.out', overwrite: true, onUpdate: paintTurn });
  stage.addEventListener('pointerdown', (e) => {
    dragging = true;
    startX = e.clientX;
    stage.classList.add('is-dragging');
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    ry(clamp((e.clientX - startX) * 0.09, -24, 24));
  });
  const release = () => {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove('is-dragging');
    gsap.to(turn, { ry: 0, duration: 1.4, ease: 'elastic.out(1, 0.45)', overwrite: true, onUpdate: paintTurn });
  };
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);

  // Buttons
  $('[data-book-this]').addEventListener('click', () => {
    const sel = $('[data-book-trim]');
    if (sel) sel.value = choice.trim;
  });
  $('[data-start-engine]').addEventListener('click', () => {
    window.__scrollToId?.('thump');
    setTimeout(() => window.__startEngine?.(), reducedMotion ? 0 : 900);
  });

  if (reducedMotion) return;

  // The numeral rises out of the floor and the bike rolls in.
  const digits = $$('[data-numeral] span');
  gsap.set(digits, { yPercent: 40, opacity: 0 });
  gsap.set(bike, { '--ix': '-120px', opacity: 0 });
  ScrollTrigger.create({
    trigger: section,
    start: 'top 65%',
    once: true,
    onEnter: () => {
      gsap.to(digits, { yPercent: 0, opacity: 1, duration: 1.4, stagger: 0.12, ease: 'expo.out' });
      gsap.to(bike, { '--ix': '0px', opacity: 1, duration: 1.6, ease: 'expo.out', delay: 0.25 });
    },
  });
  // Light parallax on the numeral while the section passes.
  gsap.fromTo('[data-numeral]', { y: 60 }, {
    y: -40, ease: 'none',
    scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true },
  });
}

const priceEl = () => $('[data-price]');
const priceState = { v: 216000 };
function animatePrice(to) {
  const el = priceEl();
  if (reducedMotion) { el.textContent = inr(to); return; }
  gsap.to(priceState, {
    v: to, duration: 0.9, ease: 'expo.out',
    onUpdate: () => (el.textContent = inr(priceState.v)),
  });
}
