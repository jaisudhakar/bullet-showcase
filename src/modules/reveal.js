import { gsap } from 'gsap';
import { $$, reducedMotion } from './env.js';

/** Section headings rise out of a mask the first time they come into view. */
export function revealHeadings() {
  if (reducedMotion) return;
  $$('h2.display:not(.hero__title2), .own__title').forEach((el) => {
    gsap.from(el, {
      yPercent: 40,
      opacity: 0,
      duration: 1.2,
      ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      clearProps: 'transform,opacity',
    });
  });
}
