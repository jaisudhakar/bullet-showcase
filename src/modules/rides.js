import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { RIDES } from '../data.js';
import { $, $$, reducedMotion } from './env.js';

/** Route cards standing on a wheel. Drag, swipe, arrows or keys turn it; it settles on a card. */
export function initRides() {
  const ring = $('[data-ring]');
  const spin = $('[data-ring-spin]');
  const label = $('[data-ring-label]');
  const N = RIDES.length;
  const STEP = 360 / N;

  spin.innerHTML = RIDES.map((r, i) => {
    const pts = r.path.match(/-?\d+(\.\d+)?/g).map(Number);
    const [sx, sy] = pts;
    const [ex, ey] = pts.slice(-2);
    return `
    <article class="route" data-route="${i}" aria-roledescription="slide" aria-label="${i + 1} of ${N}: ${r.name}">
      <div class="route__map">
        <svg viewBox="0 0 160 100" aria-hidden="true">
          <path class="bg" d="${r.path}" />
          <path class="fg" d="${r.path}" pathLength="1" />
          <circle cx="${sx}" cy="${sy}" r="4" /><circle cx="${ex}" cy="${ey}" r="5" />
        </svg>
      </div>
      <h3>${r.name}</h3>
      <p>${r.note}</p>
      <dl>
        <div><dt>Distance</dt><dd>${r.km} km</dd></div>
        <div><dt>Riding</dt><dd>${r.hours}</dd></div>
        <div><dt>Best</dt><dd>${r.season}</dd></div>
      </dl>
    </article>`;
  }).join('');
  const cards = $$('.route', spin);

  let radius = 0;
  const layout = () => {
    const w = cards[0].offsetWidth;
    radius = Math.round((w / 2) / Math.tan(Math.PI / N)) + 40;
    cards.forEach((c, i) => (c.style.transform = `rotateY(${i * STEP}deg) translateZ(${radius}px)`));
    paint();
  };

  const state = { angle: 0 };
  let front = -1;
  const paint = () => {
    spin.style.transform = `translateZ(${-radius}px) rotateX(-4deg) rotateY(${state.angle}deg)`;
    const idx = ((Math.round(-state.angle / STEP) % N) + N) % N;
    if (idx !== front) {
      front = idx;
      cards.forEach((c, i) => {
        c.classList.toggle('is-front', i === idx);
        c.setAttribute('aria-hidden', String(i !== idx));
      });
      label.textContent = `${idx + 1} / ${N} · ${RIDES[idx].name}`;
      if (!reducedMotion) {
        const fg = $('.fg', cards[idx]);
        gsap.fromTo(fg, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' });
      }
    }
  };

  const goTo = (target) => {
    gsap.to(state, {
      angle: target,
      duration: reducedMotion ? 0 : 1.1,
      ease: 'expo.out',
      overwrite: true,
      onUpdate: paint,
    });
  };
  const snap = () => goTo(Math.round(state.angle / STEP) * STEP);
  const step = (d) => goTo(Math.round(state.angle / STEP) * STEP - d * STEP);

  $('[data-ring-prev]').addEventListener('click', () => step(-1));
  $('[data-ring-next]').addEventListener('click', () => step(1));
  ring.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });

  // Drag with a little throw.
  let dragging = false;
  let lastX = 0;
  let vel = 0;
  let moved = 0;
  ring.addEventListener('pointerdown', (e) => {
    dragging = true;
    moved = 0;
    lastX = e.clientX;
    vel = 0;
    gsap.killTweensOf(state);
    ring.classList.add('is-dragging');
    ring.setPointerCapture(e.pointerId);
  });
  ring.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    moved += Math.abs(dx);
    vel = dx * 0.25;
    state.angle += dx * 0.25;
    paint();
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    ring.classList.remove('is-dragging');
    goTo(Math.round((state.angle + vel * 6) / STEP) * STEP);
  };
  ring.addEventListener('pointerup', end);
  ring.addEventListener('pointercancel', end);

  layout();
  window.addEventListener('resize', layout);
  ScrollTrigger.addEventListener('refresh', layout);

  // Slow drift while nobody touches it and it is on screen.
  if (reducedMotion) return;
  let visible = false;
  let idle = 0;
  ScrollTrigger.create({ trigger: ring, start: 'top bottom', end: 'bottom top', onToggle: (s) => (visible = s.isActive) });
  ring.addEventListener('pointerenter', () => (idle = -1e9));
  ring.addEventListener('pointerleave', () => (idle = 0));
  ring.addEventListener('focusin', () => (idle = -1e9));
  ring.addEventListener('focusout', () => (idle = 0));
  setInterval(() => {
    if (!visible || dragging || gsap.isTweening(state)) return;
    idle += 1;
    if (idle >= 4) { idle = 0; step(1); }
  }, 1000);
  void snap;
}
