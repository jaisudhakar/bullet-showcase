import '@fontsource-variable/saira/wdth.css';
import '@fontsource-variable/fraunces/wght-italic.css';
import './styles/base.css';
import './styles/top.css';
import './styles/middle.css';
import './styles/bottom.css';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

import { reducedMotion, isTouch } from './modules/env.js';
import { splitStretch, revealHeadings } from './modules/stretch.js';
import { runPreloader } from './modules/preloader.js';
import { initHeader } from './modules/header.js';
import { initHero, introHero } from './modules/hero.js';
import { initConfigurator } from './modules/configurator.js';
import { initHeritage } from './modules/heritage.js';
import { initBand } from './modules/band.js';
import { initDoors } from './modules/doors.js';
import { initAnatomy } from './modules/anatomy.js';
import { initThump } from './modules/thump.js';
import { initRides } from './modules/rides.js';
import { initOwn } from './modules/own.js';
import { initFooter } from './modules/footer.js';

gsap.registerPlugin(ScrollTrigger);
gsap.defaults({ ease: 'expo.out' });

// Smooth scroll on laptops; phones keep their own native scrolling.
let lenis = null;
if (!reducedMotion && !isTouch) {
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}

export function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.4 });
  else el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
}
window.__scrollToId = scrollToId;
window.__scrollToY = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.2 }) : window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' }));

// In-page links go through the same scroll so Lenis stays in charge.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href').slice(1);
  if (!id || !document.getElementById(id)) return;
  e.preventDefault();
  scrollToId(id);
  history.replaceState(null, '', '#' + id);
});

splitStretch();
initHeader();
initHero();
initConfigurator();
initHeritage();
initBand(() => lenis);
initDoors();
initAnatomy();
initThump();
initRides();
initOwn();
initFooter();

runPreloader().then(() => {
  document.body.classList.remove('is-loading');
  if (lenis) lenis.start();
  introHero();
  revealHeadings();
  ScrollTrigger.refresh();
  if (location.hash.length > 1) setTimeout(() => scrollToId(location.hash.slice(1)), 200);
});

// Fonts change line lengths: measure again once they are in.
document.fonts?.ready.then(() => ScrollTrigger.refresh());
