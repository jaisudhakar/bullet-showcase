import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SHOWROOM } from '../data.js';
import { $, reducedMotion, isTouch } from './env.js';

/** The last ride: the bike rolls in from the left and uncovers the headline as it passes. */
export function initFooter() {
  $('[data-showroom]').innerHTML = [SHOWROOM.name, ...SHOWROOM.address].join('<br>');
  $('[data-hours]').innerHTML = SHOWROOM.hours.map(([d, h]) => `<dt>${d}</dt><dd>${h}</dd>`).join('');
  const mail = $('[data-mail]');
  mail.href = `mailto:${SHOWROOM.email}`;
  mail.textContent = SHOWROOM.email;
  $('[data-phone]').textContent = SHOWROOM.phone;

  const plate = $('[data-footer]');
  const bike = $('[data-footer-bike]');
  const title = $('[data-footer-title]');
  const btn = $('[data-footer-btn]');

  // Point at the button: the road runs and the front wheel comes up.
  if (!isTouch && !reducedMotion) {
    btn.addEventListener('pointerenter', () => plate.classList.add('is-revving'));
    btn.addEventListener('pointerleave', () => plate.classList.remove('is-revving'));
    btn.addEventListener('focus', () => plate.classList.add('is-revving'));
    btn.addEventListener('blur', () => plate.classList.remove('is-revving'));
  }

  if (reducedMotion) return;

  title.style.setProperty('--reveal', '100%');
  gsap.set(bike, { x: () => -(bike.getBoundingClientRect().right + 40) });

  ScrollTrigger.create({
    trigger: plate,
    start: 'top 70%',
    once: true,
    onEnter: () => {
      const titleBox = title.getBoundingClientRect();
      const tl = gsap.timeline();
      tl.to(bike, {
        x: 0,
        duration: 2,
        ease: 'power3.out',
        onUpdate: () => {
          // The rear tyre is at about 18% of the photo's width.
          const b = bike.getBoundingClientRect();
          const rear = b.left + b.width * 0.18;
          const share = (rear - titleBox.left) / titleBox.width;
          const hide = Math.max(0, Math.min(100, 100 - share * 100));
          title.style.setProperty('--reveal', hide + '%');
        },
        onComplete: () => title.style.setProperty('--reveal', '0%'),
      })
        // braking: the nose dips, then settles
        .to($('img', bike), { rotate: 2.5, transformOrigin: '80% 90%', duration: 0.25, ease: 'power2.out' }, '-=0.55')
        .to($('img', bike), { rotate: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)', clearProps: 'all' });
    },
  });
}
