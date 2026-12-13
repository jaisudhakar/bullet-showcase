import { gsap } from 'gsap';
import { $, $$, reducedMotion } from './env.js';

let titleChars = [];

/**
 * The hero is a sticky screen inside a tall section. Scrolling it switches the lamp on,
 * runs the road towards you and swaps four messages.
 */
export function initHero() {
  const section = $('#home');
  const bike = $('[data-hero-bike]');
  const dashes = $('[data-dashes]');
  const title = $('[data-hero-title]');
  const eyebrow = $('[data-hero-eyebrow]');
  const hint = $('[data-hero-hint]');
  const msgs = $$('.hero__msg');
  titleChars = $$('.ch', title);

  gsap.set(bike, { x: 0, xPercent: -50 });
  if (reducedMotion) {
    bike.style.setProperty('--lit', 1);
    bike.style.setProperty('--lamp', 1);
    return;
  }

  gsap.set(titleChars, { yPercent: 110 });
  gsap.set(eyebrow, { opacity: 0, y: 12 });
  msgs.forEach((m) => gsap.set(m.querySelectorAll('b'), { yPercent: 110 }));
  gsap.set(msgs, { opacity: 1 });

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
  });

  // 0 → 1 over the whole section.
  tl.fromTo(bike, { '--lit': 0.15, '--lamp': 0 }, { '--lit': 1, '--lamp': 1, duration: 0.14 }, 0)
    .fromTo(bike, { scale: 0.84, yPercent: 4 }, { scale: 1.06, yPercent: -2, duration: 1 }, 0)
    .fromTo(dashes, { y: 0 }, { y: 2400, duration: 1 }, 0)
    .to(hint, { opacity: 0, duration: 0.05 }, 0.02)
    .to(titleChars, { yPercent: -110, stagger: 0.004, duration: 0.06 }, 0.18)
    .to(eyebrow, { opacity: 0, duration: 0.05 }, 0.18);

  const slots = [
    [0.26, 0.46],
    [0.52, 0.7],
    [0.76, null],
  ];
  msgs.forEach((m, i) => {
    const lines = m.querySelectorAll('b');
    const [inAt, outAt] = slots[i];
    tl.fromTo(lines, { yPercent: 110 }, { yPercent: 0, stagger: 0.02, duration: 0.07 }, inAt);
    if (outAt) tl.to(lines, { yPercent: -110, stagger: 0.02, duration: 0.07 }, outAt);
  });
  tl.to({}, { duration: 0.01 }, 0.99);
}

/** Timed intro after the preloader: the headline rises once. */
export function introHero() {
  if (reducedMotion) return;
  const eyebrow = $('[data-hero-eyebrow]');
  gsap.to(titleChars, { yPercent: 0, duration: 1.3, stagger: 0.03, ease: 'expo.out', delay: 0.1 });
  gsap.to(eyebrow, { opacity: 1, y: 0, duration: 1, delay: 0.5 });
  gsap.from('.hero__stats li', { y: 30, opacity: 0, duration: 1, stagger: 0.1, delay: 0.6 });
}
