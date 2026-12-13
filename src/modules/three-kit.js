import * as THREE from 'three';
import { isTouch } from './env.js';

/** A renderer on the given canvas, or null when WebGL is not available. */
export function makeRenderer(canvas, { alpha = false } = {}) {
  try {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    return renderer;
  } catch {
    return null;
  }
}

/** Draws into a fresh canvas and wraps it as a texture. */
export function canvasTexture(w, h, draw, { repeat = false, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
  }
  return t;
}

const loader = new THREE.TextureLoader();
export function loadTexture(src) {
  return new Promise((resolve) => {
    loader.load(src, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      resolve(t);
    }, undefined, () => resolve(null));
  });
}

/**
 * Unlit cut-out for photos with transparency (the bikes).
 * uDim darkens, uOpacity fades, uFade > 0 turns it into a floor reflection that dies off upward.
 */
export function cutoutMaterial(map, { fade = 0, opacity = 1, fogColor = null } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: map },
      uDim: { value: 1 },
      uOpacity: { value: opacity },
      uFade: { value: fade },
      uFog: { value: fogColor ? new THREE.Color(fogColor) : new THREE.Color(0) },
      uFogAmt: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform float uDim;
      uniform float uOpacity;
      uniform float uFade;
      uniform vec3 uFog;
      uniform float uFogAmt;
      varying vec2 vUv;
      void main() {
        vec4 c = texture2D(map, vUv);
        float a = c.a * uOpacity;
        if (uFade > 0.0) a *= (1.0 - smoothstep(0.0, uFade, vUv.y)) * 0.42;
        if (a < 0.02) discard;
        vec3 col = mix(c.rgb * uDim, uFog, uFogAmt);
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: fade === 0,
  });
}

/** A soft round glow, for headlamps and dust. */
export function glowTexture(inner = 'rgba(255,244,214,1)', outer = 'rgba(255,214,140,0)') {
  return canvasTexture(128, 128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    r.addColorStop(0, inner);
    r.addColorStop(0.25, inner.replace(/[\d.]+\)$/, '0.6)'));
    r.addColorStop(1, outer);
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
  });
}

/**
 * Runs `frame(dt, t)` only while `el` is on screen, and calls `resize()` when it changes size.
 * Returns { start, stop, wake } so callers can force a frame when idle.
 */
export function loopWhileVisible(el, frame, resize) {
  let raf = 0;
  let last = 0;
  let visible = false;
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min((now - (last || now)) / 1000, 0.05);
    last = now;
    frame(dt, now / 1000);
  };
  const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) start(); else stop();
  }, { rootMargin: '10% 0px' }).observe(el);
  new ResizeObserver(() => { resize(); if (!visible) frame(0, performance.now() / 1000); }).observe(el);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(); else if (visible) start();
  });
  return { start, stop };
}

/** Calls `fn` once, when `el` first comes within `margin` of the screen. */
export function whenNear(el, fn, margin = '120% 0px') {
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    fn();
  }, { rootMargin: margin });
  io.observe(el);
}

export { THREE };
