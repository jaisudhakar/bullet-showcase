import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $$, isTouch, reducedMotion } from './env.js';

const REST = 62;
const WIDE = 108;

/** Splits every .stretch headline into letters so each can change width on its own. */
export function splitStretch() {
  $$('.stretch').forEach((el) => {
    if (el.dataset.split) return;
    el.dataset.split = '1';
    const text = el.textContent;
    el.setAttribute('aria-label', text);
    el.textContent = '';
    for (const c of text) {
      const s = document.createElement('span');
      s.className = 'ch';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = c === ' ' ? ' ' : c;
      el.appendChild(s);
    }
    if (!isTouch && !reducedMotion) attachHover(el);
  });
}

// Letters under the cursor open up; the rest stay narrow.
function attachHover(el) {
  const chars = [...el.children];
  let centres = [];
  let raf = 0;
  let px = 0;
  el.addEventListener('pointerenter', () => {
    centres = chars.map((c) => {
      const r = c.getBoundingClientRect();
      return r.left + r.width / 2;
    });
  });
  el.addEventListener('pointermove', (e) => {
    px = e.clientX;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const size = parseFloat(getComputedStyle(el).fontSize) || 100;
      chars.forEach((c, i) => {
        const d = (px - centres[i]) / (size * 0.9);
        const w = REST + (WIDE - REST) * Math.exp(-d * d);
        c.style.setProperty('--w', w.toFixed(1) + '%');
      });
    });
  });
  el.addEventListener('pointerleave', () => {
    chars.forEach((c) => c.style.removeProperty('--w'));
  });
}

/** Section headings rise letter by letter the first time they come into view. */
export function revealHeadings() {
  if (reducedMotion) return;
  $$('h2 .stretch, .own__title .stretch').forEach((el) => {
    const chars = el.querySelectorAll('.ch');
    gsap.set(el, { clipPath: 'inset(-50% -10% 0 -10%)' });
    gsap.from(chars, {
      yPercent: 105,
      duration: 1.1,
      stagger: 0.035,
      ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      onComplete: () => gsap.set(el, { clearProps: 'clipPath' }),
    });
  });
  ScrollTrigger.refresh();
}
