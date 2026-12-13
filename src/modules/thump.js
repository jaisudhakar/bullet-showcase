import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, reducedMotion } from './env.js';

const IDLE = 950;
const REDLINE = 5600;
const MAX_DIAL = 6000;

/**
 * A single-cylinder four-stroke fires once every two turns of the crank,
 * so the gap between beats is 120 / rpm seconds. Every beat is built from
 * three short sounds: a low body thump, a muffled exhaust rumble and a small crack.
 */
class Thumper {
  constructor(onBeat) {
    this.onBeat = onBeat;
    this.rpm = 0;
    this.target = IDLE;
    this.running = false;
  }

  start() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    this.ctx = new Ctx();
    const ctx = this.ctx;
    if (ctx.state === 'suspended') ctx.resume();

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master.connect(comp).connect(ctx.destination);
    this.master.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 0.4);

    // One second of noise, reused by every beat.
    const len = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    this.running = true;
    this.rpm = 2200; // the starter catches high, then settles
    this.target = IDLE;
    this.next = ctx.currentTime + 0.08;
    this.timer = setInterval(() => this.schedule(), 25);
    return true;
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    clearInterval(this.timer);
    const ctx = this.ctx;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setValueAtTime(this.master.gain.value, ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.35);
    setTimeout(() => ctx.close(), 500);
    this.rpm = 0;
  }

  schedule() {
    const ctx = this.ctx;
    // rpm chases the throttle: quick to rise, slower to fall
    const rate = this.target > this.rpm ? 0.09 : 0.045;
    this.rpm += (this.target - this.rpm) * rate;
    while (this.next < ctx.currentTime + 0.12) {
      const lumpy = this.rpm < 1400 ? 1 + (Math.random() - 0.5) * 0.12 : 1 + (Math.random() - 0.5) * 0.03;
      const gap = (120 / this.rpm) * lumpy;
      this.beat(this.next, gap);
      const when = this.next;
      setTimeout(() => this.onBeat(this.rpm), Math.max(0, (when - ctx.currentTime) * 1000));
      this.next += gap;
    }
  }

  beat(t, gap) {
    const ctx = this.ctx;
    const len = Math.min(0.16, gap * 1.25);
    const load = Math.min(1, (this.rpm - IDLE) / (REDLINE - IDLE));

    // body: a falling low sine
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(72 + load * 40, t);
    osc.frequency.exponentialRampToValueAtTime(38 + load * 20, t + len);
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.95, t + 0.004);
    og.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(og).connect(this.master);
    osc.start(t);
    osc.stop(t + len + 0.02);

    // exhaust: low-passed noise
    const n1 = ctx.createBufferSource();
    n1.buffer = this.noise;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260 + load * 900;
    lp.Q.value = 3;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(0.9, t + 0.006);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + len * 1.1);
    n1.connect(lp).connect(ng).connect(this.master);
    n1.start(t, Math.random() * 0.5, len * 1.2);

    // crack: a short band of mid noise
    const n2 = ctx.createBufferSource();
    n2.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900 + load * 1400;
    bp.Q.value = 1.2;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, t);
    cg.gain.exponentialRampToValueAtTime(0.18 + load * 0.25, t + 0.002);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    n2.connect(bp).connect(cg).connect(this.master);
    n2.start(t, Math.random() * 0.5, 0.05);
  }
}

export function initThump() {
  const section = $('#thump');
  const ignition = $('[data-ignition]');
  const label = $('[data-ignition-label]');
  const throttle = $('[data-throttle]');
  const needle = $('[data-needle]');
  const rpmEl = $('[data-rpm]');
  const letters = $$('[data-thump-word] span');
  const ringsWrap = $('[data-thump-rings]');

  // Dial ticks: 0 to 6 (× 1000 rpm) across a half circle.
  const ticks = $('[data-ticks]');
  let tickSvg = '';
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    const x1 = 110 + Math.cos(a) * 78, y1 = 120 + Math.sin(a) * 78;
    const x2 = 110 + Math.cos(a) * 68, y2 = 120 + Math.sin(a) * 68;
    const tx = 110 + Math.cos(a) * 56, ty = 124 + Math.sin(a) * 56;
    tickSvg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><text x="${tx}" y="${ty}">${i}</text>`;
  }
  ticks.innerHTML = tickSvg;

  // A small pool of rings that ripple out on each beat.
  const rings = Array.from({ length: 8 }, () => {
    const r = document.createElement('i');
    ringsWrap.appendChild(r);
    return r;
  });
  let ringIdx = 0;
  let letterIdx = 0;

  const onBeat = (rpm) => {
    if (reducedMotion) return;
    const r = rings[ringIdx++ % rings.length];
    const load = Math.min(1, (rpm - IDLE) / (REDLINE - IDLE));
    gsap.fromTo(r, { scale: 0.6, opacity: 0.55 }, { scale: 4 + load * 2, opacity: 0, duration: 1.1, ease: 'power2.out', overwrite: true });
    const l = letters[letterIdx++ % letters.length];
    gsap.fromTo(l, { yPercent: 0, scaleY: 1 }, { keyframes: [{ yPercent: -4 - load * 4, scaleY: 1.03, duration: 0.05 }, { yPercent: 0, scaleY: 1, duration: 0.18, ease: 'power2.out' }], overwrite: true });
  };

  const engine = new Thumper(onBeat);

  // Dial follows the engine every frame while it runs.
  let shown = 0;
  gsap.ticker.add(() => {
    const target = engine.running ? engine.rpm : 0;
    shown += (target - shown) * 0.2;
    if (Math.abs(shown) < 1 && !engine.running) shown = 0;
    needle.style.transform = `rotate(${-90 + (shown / MAX_DIAL) * 180}deg)`;
    rpmEl.textContent = Math.round(shown / 10) * 10;
  });

  const start = () => {
    if (engine.running) return;
    if (!engine.start()) return;
    ignition.setAttribute('aria-pressed', 'true');
    label.textContent = 'Stop';
    throttle.disabled = false;
  };
  const stop = () => {
    engine.stop();
    ignition.setAttribute('aria-pressed', 'false');
    label.textContent = 'Start';
    throttle.disabled = true;
    throttle.classList.remove('is-held');
  };
  window.__startEngine = start;

  ignition.addEventListener('click', () => (engine.running ? stop() : start()));

  const press = (e) => {
    if (!engine.running) return;
    e.preventDefault();
    engine.target = REDLINE;
    throttle.classList.add('is-held');
  };
  const releaseThrottle = () => {
    engine.target = IDLE;
    throttle.classList.remove('is-held');
  };
  throttle.addEventListener('pointerdown', (e) => { throttle.setPointerCapture(e.pointerId); press(e); });
  throttle.addEventListener('pointerup', releaseThrottle);
  throttle.addEventListener('pointercancel', releaseThrottle);
  throttle.addEventListener('lostpointercapture', releaseThrottle);
  throttle.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) press(e); });
  throttle.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') releaseThrottle(); });
  throttle.addEventListener('contextmenu', (e) => e.preventDefault());

  // Nobody listening, no engine.
  ScrollTrigger.create({
    trigger: section,
    start: 'top bottom',
    end: 'bottom top',
    onLeave: stop,
    onLeaveBack: stop,
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
}
