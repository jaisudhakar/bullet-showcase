import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { OFFERS } from '../data.js';
import { $, reducedMotion } from './env.js';

/** The leaning offers band: drifts on its own and speeds up with the scroll. */
export function initBand(getLenis) {
  const inner = $('[data-band]');
  const set = OFFERS.map((o) => `<span class="band__item">${o}<i aria-hidden="true">////</i></span>`).join('');
  inner.innerHTML = set + set + set;
  [...inner.children].forEach((el, i) => { if (i >= OFFERS.length) el.setAttribute('aria-hidden', 'true'); });
  if (reducedMotion) return;

  let x = 0;
  let width = 0;
  let visible = false;
  const measure = () => (width = inner.scrollWidth / 3);
  measure();
  ScrollTrigger.addEventListener('refresh', measure);
  ScrollTrigger.create({
    trigger: inner.parentElement,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (s) => (visible = s.isActive),
  });

  gsap.ticker.add((_, dt) => {
    if (!visible || !width) return;
    const v = getLenis()?.velocity ?? 0;
    x -= (0.06 + Math.min(Math.abs(v) * 0.04, 0.9)) * dt;
    if (x <= -width) x += width;
    inner.style.transform = `translate3d(${x}px,0,0)`;
  });
}
