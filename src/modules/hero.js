import { gsap } from 'gsap';
import { $, $$, reducedMotion } from './env.js';

/**
 * The walk-in: the camera pushes toward the showroom doors, the headline
 * flies past, and the view dissolves into the showroom floor.
 */
export function initHero() {
  const section = $('#home');
  const outside = $('[data-hero-outside]');
  const inside = $('[data-hero-inside]');
  const copy = $('[data-hero-copy]');
  const copyIn = $('[data-hero-copy-in]');
  const chev = $('.hero__chev');

  if (reducedMotion) {
    // No push-in: show the outside, then the inside as a plain second screen.
    section.style.height = 'auto';
    $('.hero__pin', section).style.position = 'relative';
    gsap.set(copyIn, { autoAlpha: 1 });
    gsap.set(inside, { opacity: 0 });
    return;
  }

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
  });

  tl.to(outside, { scale: 1.75, duration: 0.6 }, 0)
    .to($('[data-hero-title]'), { scale: 2.6, duration: 0.32, ease: 'power2.in' }, 0.04)
    .to($('[data-hero-title]'), { opacity: 0, duration: 0.14, ease: 'power1.in' }, 0.1)
    .to($('.hero__eyebrow', copy), { opacity: 0, duration: 0.1 }, 0.02)
    .to($('.hero__hint', copy), { opacity: 0, duration: 0.1 }, 0.02)
    .to(chev, { opacity: 0, duration: 0.1 }, 0.02)
    .fromTo(inside, { opacity: 0, scale: 1.25 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'power1.out' }, 0.42)
    .to(outside, { opacity: 0, duration: 0.2 }, 0.55)
    .fromTo(copyIn, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.2, ease: 'power2.out' }, 0.7)
    .to({}, { duration: 0.12 });
}

/** First paint: the headline words rise in one after the other. */
export function introHero() {
  if (reducedMotion) return;
  const words = $$('.hero__word');
  gsap.from(words, { yPercent: 70, opacity: 0, duration: 1.2, stagger: 0.08, ease: 'expo.out' });
  gsap.from('.hero__eyebrow, .hero__hint, .hero__stats li, .hero__chev', { y: 20, opacity: 0, duration: 1, stagger: 0.06, delay: 0.35, ease: 'expo.out', clearProps: 'transform' });
  gsap.from('[data-hero-outside] img', { scale: 1.12, duration: 2.4, ease: 'expo.out' });
}
