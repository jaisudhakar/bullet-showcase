import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { NAV } from '../data.js';
import { $, $$ } from './env.js';

export function initHeader() {
  const header = $('[data-header]');
  const list = $('[data-nav]');
  const mobileList = $('[data-mobile-nav]');
  const footerList = $('[data-footer-nav]');
  const btn = $('[data-menu-btn]');
  const menu = $('[data-menu]');

  const link = (item) => `<li><a href="#${item.id}" data-link="${item.id}">${item.label}</a></li>`;
  list.innerHTML = NAV.map(link).join('');
  mobileList.innerHTML = NAV.map(link).join('');
  footerList.innerHTML = NAV.filter((n) => n.id !== 'contact').map(link).join('');

  // Mark the section in view (some links cover more than one section).
  const links = $$('a[data-link]', header).concat($$('a[data-link]', mobileList));
  NAV.forEach((item) => {
    [item.id, ...(item.also || [])].forEach((id) => {
      const sec = document.getElementById(id);
      if (!sec) return;
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 50%',
        end: 'bottom 50%',
        onToggle: (self) => {
          if (!self.isActive) return;
          links.forEach((a) => {
            const on = a.dataset.link === item.id;
            a.classList.toggle('is-active', on);
            if (on) a.setAttribute('aria-current', 'true');
            else a.removeAttribute('aria-current');
          });
        },
      });
    });
  });

  // Thin progress line under the pill.
  const bar = $('[data-progress]');
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => bar.style.setProperty('--p', self.progress.toFixed(4)),
  });

  // Hide while scrolling down, come back on the way up.
  let last = 0;
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      const y = self.scroll();
      const down = y > last;
      header.classList.toggle('is-hidden', down && y > 240 && !menu.classList.contains('is-open'));
      last = y;
    },
  });
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));

  // Phone menu.
  const setOpen = (open) => {
    btn.setAttribute('aria-expanded', String(open));
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add('is-open'));
      document.documentElement.style.overflow = 'hidden';
    } else {
      menu.classList.remove('is-open');
      document.documentElement.style.overflow = '';
      setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 800);
    }
  };
  btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) { setOpen(false); btn.focus(); }
  });
}
