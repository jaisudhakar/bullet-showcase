import { gsap } from 'gsap';
import { $, reducedMotion } from './env.js';

/** Counts to 100 while the first picture and fonts load, then lifts away with a leaning edge. */
export function runPreloader() {
  const el = $('.preloader');
  const count = $('[data-count]');
  const img = $('.hero__bike img');

  const waits = [
    document.fonts ? document.fonts.ready : Promise.resolve(),
    img.complete ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = r; }),
  ];
  const ready = Promise.all(waits);
  const minTime = new Promise((r) => setTimeout(r, reducedMotion ? 0 : 1300));
  const maxTime = new Promise((r) => setTimeout(r, 6000));

  const state = { v: 0 };
  const tick = gsap.to(state, {
    v: 92,
    duration: 2.4,
    ease: 'power2.out',
    onUpdate: () => (count.textContent = String(Math.round(state.v)).padStart(3, '0')),
  });

  return Promise.race([Promise.all([ready, minTime]), maxTime]).then(
    () =>
      new Promise((resolve) => {
        tick.kill();
        if (reducedMotion) {
          el.remove();
          resolve();
          return;
        }
        const tl = gsap.timeline({ onComplete: () => { el.remove(); } });
        tl.to(state, {
          v: 100,
          duration: 0.35,
          ease: 'power1.out',
          onUpdate: () => (count.textContent = String(Math.round(state.v)).padStart(3, '0')),
        })
          .to('.preloader__inner', { y: -40, opacity: 0, duration: 0.6, ease: 'power3.in' }, '+=0.1')
          .to(el, {
            clipPath: 'polygon(0 0, 100% 0, 100% 0%, 0 0%)',
            duration: 1,
            ease: 'expo.inOut',
            onStart: () => setTimeout(resolve, 350),
          }, '-=0.2');
      })
  );
}
