import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ENGINEERING } from '../data.js';
import { $, $$, reducedMotion } from './env.js';

const NS = 'http://www.w3.org/2000/svg';

/** The exploded bike: labels with corner brackets and leader lines appear one by one as you scroll. */
export function initEngineering() {
  const section = $('#engineering');
  const svg = $('[data-eng-svg]');
  const list = $('[data-eng-list]');

  // The SVG shares the photo's 1000 × 565 box and is cropped the same way (slice = cover),
  // so every dot stays on its part at any screen size.
  // This is the part of the 1000-wide box the cover crop leaves on screen, so labels can be kept inside it.
  const visibleX = () => {
    const r = section.getBoundingClientRect();
    const vw = r.width || innerWidth;
    const vh = innerHeight;
    const shown = Math.min(1000, (vw / Math.max(vw / 1000, vh / 565)) / 1.12);
    return [500 - shown / 2 + 14, 500 + shown / 2 - 14];
  };

  const draw = () => {
  const [minX, maxX] = visibleX();
  svg.innerHTML = ENGINEERING.map((p, i) => {
    const w = Math.max(p.name.length * 10.4, p.spec.length * 6) + 34;
    const h = 46;
    const cx = Math.min(Math.max(p.lx, minX + w / 2), maxX - w / 2);
    const x0 = cx - w / 2;
    const y0 = p.ly - h / 2;
    // leader line ends on the nearest edge of the label
    let ex = cx;
    let ey = p.ly;
    if (p.y > y0 + h) ey = y0 + h;
    else if (p.y < y0) ey = y0;
    else ex = p.x < cx ? x0 : x0 + w;
    const c = 8;
    const br = `M${x0} ${y0 + c}V${y0}H${x0 + c} M${x0 + w - c} ${y0}H${x0 + w}V${y0 + c} M${x0 + w} ${y0 + h - c}V${y0 + h}H${x0 + w - c} M${x0 + c} ${y0 + h}H${x0}V${y0 + h - c}`;
    return `<g class="eng-part${i <= shown ? ' is-on' : ''}${i === shown ? ' is-current' : ''}">
      <line x1="${p.x}" y1="${p.y}" x2="${ex}" y2="${ey}" />
      <circle class="halo" cx="${p.x}" cy="${p.y}" r="7" />
      <circle class="dot" cx="${p.x}" cy="${p.y}" r="4" />
      <g class="label">
        <rect class="bg" x="${x0}" y="${y0}" width="${w}" height="${h}" />
        <path class="bracket" d="${br}" />
        <text class="name" x="${x0 + 14}" y="${y0 + 22}">${p.name}</text>
        <text class="spec" x="${x0 + 14}" y="${y0 + 37}">${p.spec}</text>
      </g>
    </g>`;
  }).join('');
  parts = $$('.eng-part', svg);
  };
  let parts = [];
  let shown = -1;
  draw();
  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { draw(); pan(); }, 150); });
  list.innerHTML = ENGINEERING.map((p) => `<li><strong>${p.name}</strong><span>${p.spec}</span></li>`).join('');

  // On phones the photo is wider than the screen: slide it so the current part sits in view.
  const narrow = matchMedia('(max-width: 900px)');
  const layers = $$('.eng__img, .eng__svg', section);
  const pan = () => {
    let x = 0;
    if (narrow.matches && shown >= 0) {
      const W = layers[0].offsetWidth;
      const vw = section.clientWidth;
      x = Math.min(0, Math.max(vw - W, vw / 2 - (ENGINEERING[shown].x / 1000) * W));
    }
    gsap.to(layers, { x, duration: reducedMotion ? 0 : 1.2, ease: 'expo.out', overwrite: 'auto' });
  };
  narrow.addEventListener('change', pan);

  const items = [...list.children];
  const show = (n) => {
    if (n === shown) return;
    shown = n;
    parts.forEach((g, i) => {
      g.classList.toggle('is-on', i <= n);
      g.classList.toggle('is-current', i === n);
    });
    items.forEach((li, i) => li.classList.toggle('is-on', i === n));
    pan();
  };

  if (reducedMotion) {
    section.style.height = 'auto';
    $('.eng__pin', section).style.position = 'relative';
    show(parts.length - 1);
    return;
  }

  ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      const p = (self.progress - 0.04) / 0.78;
      show(Math.min(parts.length - 1, Math.floor(p * parts.length)));
    },
  });
  gsap.fromTo('.eng__img, .eng__svg', { scale: 1.12 }, {
    scale: 1, ease: 'none',
    scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom bottom', scrub: true },
  });
  gsap.from('.eng__copy > *', {
    y: 40, opacity: 0, stagger: 0.1, duration: 1.2, ease: 'expo.out',
    scrollTrigger: { trigger: section, start: 'top 40%', once: true },
  });
}
