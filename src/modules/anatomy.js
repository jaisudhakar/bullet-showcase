import { gsap } from 'gsap';
import { PARTS } from '../data.js';
import { $, $$, reducedMotion } from './env.js';

/**
 * A camera move over one photo. The scroll walks the camera from part to part:
 * overview → each part (move, then hold) → overview.
 */
export function initAnatomy() {
  const section = $('#anatomy');
  const view = $('[data-anatomy-view]');
  const cam = $('[data-anatomy-cam]');
  const dotsWrap = $('[data-anatomy-dots]');
  const list = $('[data-anatomy-list]');
  const nameEl = $('[data-anatomy-name]');
  const textEl = $('[data-anatomy-text]');
  const iEl = $('[data-anatomy-i]');
  $('[data-anatomy-n]').textContent = String(PARTS.length).padStart(2, '0');

  dotsWrap.innerHTML = PARTS.map((p) => `<i class="hotspot" style="left:${p.x * 100}%;top:${p.y * 100}%"></i>`).join('');
  list.innerHTML = PARTS.map((p, i) => `<li><button type="button" data-part="${i}">${p.name}</button></li>`).join('');
  const dots = $$('.hotspot', dotsWrap);
  const items = $$('button', list);

  let current = -2;
  const show = (i) => {
    if (i === current) return;
    current = i;
    const p = PARTS[Math.max(0, i)];
    nameEl.textContent = i < 0 ? 'The whole bike' : p.name;
    textEl.textContent = i < 0 ? 'Scroll to walk round it, part by part.' : p.text;
    iEl.textContent = i < 0 ? '00' : String(i + 1).padStart(2, '0');
    dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
    items.forEach((b, k) => b.classList.toggle('is-on', k === i));
    if (!reducedMotion) gsap.fromTo('[data-anatomy-card]', { y: 10, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out' });
  };

  // Where the camera must be so that point (x, y) of the photo sits at the anchor.
  const frame = (x, y, s) => {
    const w = cam.offsetWidth;
    const h = cam.offsetHeight;
    const vw = view.clientWidth;
    const vh = view.clientHeight;
    const narrow = vw < 760;
    const ax = s === 1 ? vw * 0.5 : vw * (narrow ? 0.5 : 0.42);
    const ay = s === 1 ? vh * 0.56 : vh * (narrow ? 0.38 : 0.5);
    return { x: ax - x * w * s - cam.offsetLeft, y: ay - y * h * s - cam.offsetTop, scale: s };
  };
  const overview = () => frame(0.5, 0.5, 1);

  if (reducedMotion) {
    gsap.set(cam, overview());
    show(-1);
    items.forEach((b, i) => b.addEventListener('click', () => { gsap.set(cam, frame(PARTS[i].x, PARTS[i].y, PARTS[i].zoom)); show(i); }));
    return;
  }

  const MOVE = 1;
  const HOLD = 0.8;
  const tl = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.7,
      invalidateOnRefresh: true,
    },
    onUpdate: () => {
        const t = tl.time();
        let idx = -1;
        PARTS.forEach((_, i) => {
          const at = HOLD + i * (MOVE + HOLD) + MOVE * 0.5;
          if (t >= at) idx = i;
        });
        if (t > HOLD + PARTS.length * (MOVE + HOLD) + MOVE * 0.5) idx = -1;
        show(idx);
    },
  });

  tl.set(cam, { x: () => overview().x, y: () => overview().y, scale: 1 }, 0);
  let t = HOLD;
  PARTS.forEach((p) => {
    tl.to(cam, {
      x: () => frame(p.x, p.y, p.zoom).x,
      y: () => frame(p.x, p.y, p.zoom).y,
      scale: p.zoom,
      duration: MOVE,
    }, t);
    t += MOVE + HOLD;
  });
  tl.to(cam, { x: () => overview().x, y: () => overview().y, scale: 1, duration: MOVE }, t);
  tl.to({}, { duration: HOLD * 0.6 });

  // Keep the dots the same size on screen while the photo zooms.
  gsap.ticker.add(() => {
    const s = gsap.getProperty(cam, 'scale') || 1;
    dotsWrap.style.setProperty('--s', (1 / s).toFixed(3));
  });
  $$('.hotspot').forEach((d) => (d.style.transform = 'scale(var(--s))'));

  // The list jumps straight to a part.
  items.forEach((b, i) => b.addEventListener('click', () => {
    const st = tl.scrollTrigger;
    const at = HOLD + i * (MOVE + HOLD) + MOVE + HOLD * 0.5;
    const y = st.start + (st.end - st.start) * (at / tl.duration());
    window.__scrollToY(y);
  }));

  show(-1);
}
