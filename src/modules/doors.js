import { gsap } from 'gsap';
import { TRIMS, FINISHES, inr } from '../data.js';
import { $, $$, reducedMotion } from './env.js';
import { setTrim } from './configurator.js';

/** Three leaning doors, one per trim. Opening a door stretches its name and brings out the bike. */
export function initDoors() {
  const wrap = $('[data-doors]');
  // The top trim stands in the middle, with its door open.
  const order = ['military', 'black-gold', 'standard'].map((id) => TRIMS.find((t) => t.id === id));
  wrap.innerHTML = order.map((t, i) => {
    const f = FINISHES.find((x) => x.id === t.finish);
    return `
    <article class="door${i === 1 ? ' is-open' : ''}" data-door="${t.id}">
      <button class="door__btn" type="button" aria-expanded="${i === 1}" aria-controls="door-${t.id}">
        <span class="sr-only">Open ${t.name}</span>
      </button>
      <div class="door__inner">
        <h3 class="door__label">${t.name}</h3>
        <img class="door__bike" src="${f.lineup}" alt="Bullet 350 ${t.name}" width="1000" height="667" loading="lazy" />
        <div class="door__info" id="door-${t.id}">
          <p>${t.line}</p>
          <p class="door__price">${inr(t.price)}<small>ex-showroom</small></p>
          <ul>${t.features.map((x) => `<li>${x}</li>`).join('')}</ul>
          <a class="btn btn--ink" href="#bike" data-configure="${t.id}"><span>Configure</span><i class="btn__dot" aria-hidden="true">→</i></a>
        </div>
      </div>
    </article>`;
  }).join('');

  const doors = $$('.door', wrap);
  const open = (door) => {
    doors.forEach((d) => {
      const on = d === door;
      d.classList.toggle('is-open', on);
      $('.door__btn', d).setAttribute('aria-expanded', String(on));
      $('.door__info', d).toggleAttribute('inert', !on);
    });
    if (!reducedMotion) {
      gsap.fromTo($('.door__bike', door), { x: 60 }, { x: 0, duration: 1.4, ease: 'expo.out' });
    }
  };
  doors.forEach((d) => {
    $('.door__btn', d).addEventListener('click', () => open(d));
    $('.door__info', d).toggleAttribute('inert', !d.classList.contains('is-open'));
  });
  wrap.addEventListener('click', (e) => {
    const a = e.target.closest('[data-configure]');
    if (a) setTrim(a.dataset.configure);
  });
}
