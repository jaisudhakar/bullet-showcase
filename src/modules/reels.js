import { gsap } from 'gsap';
import { REELS, finishById, trimById, inr } from '../data.js';
import { $, $$, clamp, reducedMotion, isTouch } from './env.js';
import { setFinish } from './configurator.js';

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>';
const time = (s) => `0:${String(s).padStart(2, '0')}`;

/** Rider reels: a curved wheel of vertical clips, and a full-screen story viewer. */
export function initReels() {
  const section = $('#reels');
  const wheel = $('[data-reels-wheel]');
  const playBtn = $('[data-reels-play]');

  // Two laps of the reels make the wheel feel full.
  const cards = [...REELS, ...REELS].map((r, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'reel';
    b.dataset.reel = String(i % REELS.length);
    b.setAttribute('aria-label', `Play reel: ${r.title}, ${r.place}`);
    b.innerHTML = `
      <span class="reel__img" style="background-image:url(${r.src})"></span>
      <span class="reel__tag">${r.tag}</span>
      <span class="reel__time">${time(r.secs)}</span>
      <span class="reel__play">${PLAY}</span>
      <span class="reel__cap"><strong>${r.title}</strong><span>${r.place}</span></span>
      <span class="reel__bar"><i></i></span>`;
    wheel.appendChild(b);
    return b;
  });
  const N = cards.length;

  // ----- wheel layout -----
  const state = { pos: 0 };
  let active = 0;
  let spacing = 280;
  const measure = () => { spacing = cards[0].offsetWidth * (window.innerWidth < 760 ? 0.82 : 0.98); };
  measure();
  window.addEventListener('resize', () => { measure(); layout(); });

  function layout() {
    cards.forEach((c, i) => {
      let d = i - state.pos;
      d = ((d % N) + N + N / 2) % N - N / 2; // shortest way round
      const a = Math.abs(d);
      const x = d * spacing * (1 - Math.min(a, 4) * 0.045);
      const z = -a * a * 26 - a * 40;
      const ry = clamp(-d * 9, -40, 40);
      const s = 1 - Math.min(a, 4) * 0.075;
      c.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${(a * 6).toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) scale(${s.toFixed(3)})`;
      c.style.zIndex = String(100 - Math.round(a * 10));
      c.style.visibility = a > 4.6 ? 'hidden' : '';
    });
  }
  const setFront = () => {
    cards.forEach((c, i) => {
      const on = i === active;
      c.classList.toggle('is-front', on);
      c.tabIndex = on ? 0 : -1;
    });
  };
  function goTo(i, instant) {
    // move the shortest way to card i
    let d = i - (((state.pos % N) + N) % N);
    if (d > N / 2) d -= N;
    if (d < -N / 2) d += N;
    active = ((i % N) + N) % N;
    setFront();
    restartTimer();
    gsap.to(state, { pos: state.pos + d, duration: instant || reducedMotion ? 0 : 0.9, ease: 'expo.out', onUpdate: layout, overwrite: true });
  }
  layout();
  setFront();

  // ----- auto-advance -----
  let paused = false;
  let visible = false;
  let viewerOpen = false;
  let elapsed = 0;
  const bar = () => $('.reel__bar i', cards[active]);
  function restartTimer() {
    elapsed = 0;
    cards.forEach((c) => $('.reel__bar i', c).style.setProperty('--t', '0'));
  }
  gsap.ticker.add((_, dt) => {
    if (paused || !visible || viewerOpen || reducedMotion) return;
    elapsed += dt / 1000;
    const secs = REELS[+cards[active].dataset.reel].secs;
    bar().style.setProperty('--t', Math.min(1, elapsed / secs).toFixed(3));
    if (elapsed >= secs) goTo(active + 1);
  });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.3 }).observe(wheel);

  const setPaused = (p) => {
    paused = p;
    playBtn.setAttribute('aria-pressed', String(p));
    playBtn.setAttribute('aria-label', p ? 'Play the wheel' : 'Pause the wheel');
  };
  if (reducedMotion) setPaused(true);
  playBtn.addEventListener('click', () => setPaused(!paused));
  $('[data-reels-prev]').addEventListener('click', () => goTo(active - 1));
  $('[data-reels-next]').addEventListener('click', () => goTo(active + 1));
  wheel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1); cards[active].focus(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1); cards[active].focus(); }
  });

  // ----- drag -----
  let drag = null;
  wheel.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, pos: state.pos, moved: false, id: e.pointerId };
  });
  wheel.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 6) {
      drag.moved = true;
      wheel.setPointerCapture(drag.id);
      gsap.killTweensOf(state);
    }
    if (drag.moved) {
      state.pos = drag.pos - dx / spacing;
      layout();
    }
  });
  const endDrag = () => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    if (moved) goTo(Math.round(state.pos));
    return moved;
  };
  wheel.addEventListener('pointerup', (e) => {
    const moved = endDrag();
    if (moved) return;
    const card = e.target.closest('.reel');
    if (!card) return;
    const i = cards.indexOf(card);
    if (i === active) openViewer(+card.dataset.reel, card);
    else goTo(i);
  });
  wheel.addEventListener('pointercancel', endDrag);
  // keyboard "click"
  wheel.addEventListener('click', (e) => {
    if (e.detail !== 0) return; // mouse and touch are handled on pointerup
    const card = e.target.closest('.reel');
    if (card) openViewer(+card.dataset.reel, card);
  });

  // ----- viewer -----
  const viewer = $('[data-viewer]');
  const media = $('[data-viewer-media]');
  const bars = $('[data-viewer-bars]');
  const pauseBtn = $('[data-viewer-pause]');
  const prevSide = $('[data-viewer-prevcard]');
  const nextSide = $('[data-viewer-nextcard]');
  bars.innerHTML = REELS.map(() => '<i><b></b></i>').join('');
  const barEls = $$('b', bars);
  let vi = 0;
  let vElapsed = 0;
  let vPaused = false;
  let held = false;
  let returnFocus = null;

  function showReel(i) {
    vi = (i + REELS.length) % REELS.length;
    const r = REELS[vi];
    vElapsed = 0;
    media.innerHTML = `<span class="reel__img" style="background-image:url(${r.src}); --secs:${r.secs}s"></span>`;
    $('[data-viewer-bg]').style.backgroundImage = `url(${r.src})`;
    $('[data-viewer-place]').textContent = r.place;
    $('[data-viewer-title]').textContent = r.title;
    $('[data-viewer-text]').textContent = r.text;
    const f = finishById(r.match);
    $('[data-viewer-bike]').textContent = `Bullet 350 · ${f.name}`;
    $('[data-viewer-price]').textContent = inr(trimById(f.trim).price);
    $('[data-viewer-see]').dataset.finish = f.id;
    const p = REELS[(vi - 1 + REELS.length) % REELS.length];
    const n = REELS[(vi + 1) % REELS.length];
    prevSide.style.backgroundImage = `url(${p.src})`;
    prevSide.dataset.title = p.title;
    nextSide.style.backgroundImage = `url(${n.src})`;
    nextSide.dataset.title = n.title;
    barEls.forEach((b, j) => b.style.setProperty('--t', j < vi ? '1' : '0'));
  }
  const setVPaused = (p) => {
    vPaused = p;
    viewer.classList.toggle('is-paused', p || held);
    pauseBtn.classList.toggle('is-paused', p);
    pauseBtn.setAttribute('aria-label', p ? 'Play' : 'Pause');
  };
  function openViewer(i, from) {
    returnFocus = from || document.activeElement;
    viewerOpen = true;
    showReel(i);
    setVPaused(reducedMotion);
    viewer.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    window.__lenis?.stop();
    if (!reducedMotion) gsap.fromTo('[data-viewer-card]', { scale: 0.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: 'expo.out' });
    $('[data-viewer-close]').focus();
  }
  function closeViewer() {
    viewer.hidden = true;
    viewerOpen = false;
    document.documentElement.style.overflow = '';
    window.__lenis?.start();
    returnFocus?.focus?.({ preventScroll: true });
  }
  gsap.ticker.add((_, dt) => {
    if (!viewerOpen || vPaused || held) return;
    vElapsed += dt / 1000;
    const secs = REELS[vi].secs;
    barEls[vi].style.setProperty('--t', Math.min(1, vElapsed / secs).toFixed(3));
    if (vElapsed >= secs) showReel(vi + 1);
  });

  $('[data-viewer-close]').addEventListener('click', closeViewer);
  pauseBtn.addEventListener('click', () => setVPaused(!vPaused));
  prevSide.addEventListener('click', () => showReel(vi - 1));
  nextSide.addEventListener('click', () => showReel(vi + 1));
  $('[data-viewer-see]').addEventListener('click', (e) => {
    setFinish(e.currentTarget.dataset.finish);
    closeViewer();
  });
  // tap a side to skip, hold to pause
  $$('[data-viewer-tap]').forEach((zone) => {
    let t0 = 0;
    let holdTimer = 0;
    zone.addEventListener('pointerdown', () => {
      t0 = performance.now();
      holdTimer = setTimeout(() => { held = true; viewer.classList.add('is-paused'); }, 220);
    });
    const up = () => {
      clearTimeout(holdTimer);
      const wasHeld = held;
      held = false;
      viewer.classList.toggle('is-paused', vPaused);
      if (!wasHeld && performance.now() - t0 < 400) showReel(vi + Number(zone.dataset.viewerTap));
    };
    zone.addEventListener('pointerup', up);
    zone.addEventListener('pointercancel', () => { clearTimeout(holdTimer); held = false; viewer.classList.toggle('is-paused', vPaused); });
    zone.addEventListener('pointerleave', () => { if (held) up(); });
  });
  viewer.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeViewer(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); showReel(vi + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); showReel(vi - 1); }
    else if (e.key === ' ' && !e.target.closest('a, button:not([data-viewer-pause])')) { e.preventDefault(); setVPaused(!vPaused); }
    else if (e.key === 'Tab') {
      // keep focus inside the dialog
      const f = $$('button, a[href]', viewer).filter((el) => el.offsetParent !== null);
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  if (isTouch) section.classList.add('is-touch');
}
