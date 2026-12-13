import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HERITAGE } from '../data.js';
import { $, $$, reducedMotion } from './env.js';

/** A sticky screen whose row of years slides sideways as you scroll down. */
export function initHeritage() {
  const section = $('#heritage');
  const track = $('[data-heritage]');
  const bar = $('[data-heritage-bar]');
  const road = $('[data-heritage-road]');

  track.innerHTML = HERITAGE.map(
    (e) => `
    <li class="era">
      <div class="era__img"><img src="${e.img}" alt="" loading="lazy" /></div>
      <p class="era__year">${e.year}</p>
      <h3>${e.title}</h3>
      <p>${e.text}</p>
      <i class="era__pin" aria-hidden="true"></i>
    </li>`
  ).join('');
  const eras = $$('.era', track);

  // Lay the dashed road through the pins under each year.
  const placeRoad = () => {
    const pin = $('.era__pin', track);
    const box = section.querySelector('.heritage__pin').getBoundingClientRect();
    const r = pin.getBoundingClientRect();
    section.style.setProperty('--road-y', `${r.top + r.height / 2 - box.top}px`);
  };
  placeRoad();
  window.addEventListener('resize', placeRoad);
  document.fonts?.ready.then(placeRoad);

  const setActive = () => {
    const mid = window.innerWidth * 0.5;
    let best = 0;
    let bestD = Infinity;
    eras.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const d = Math.abs(r.left + r.width * 0.35 - mid);
      if (d < bestD) { bestD = d; best = i; }
    });
    eras.forEach((el, i) => el.classList.toggle('is-active', i === best));
  };

  if (reducedMotion) {
    // No sideways ride: let the row scroll by hand.
    section.style.height = 'auto';
    $('.heritage__pin', section).style.position = 'relative';
    track.style.position = 'relative';
    track.style.overflowX = 'auto';
    track.style.paddingLeft = 'var(--gutter)';
    track.style.paddingTop = '200px';
    track.style.minHeight = '100vh';
    eras.forEach((e) => e.classList.add('is-active'));
    return;
  }

  const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
  gsap.to(track, {
    x: () => -distance(),
    ease: 'none',
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.8,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        bar.style.transform = `scaleX(${self.progress})`;
        road.style.strokeDashoffset = String(-self.progress * 600);
        setActive();
      },
    },
  });
  setActive();
  ScrollTrigger.addEventListener('refresh', setActive);
}
