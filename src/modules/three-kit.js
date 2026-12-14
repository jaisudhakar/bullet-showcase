import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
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

/*
 * Plain-image fallback. When a page is opened straight from disk (file://), or a photo
 * comes from another origin, the browser lets <img> show it but will not hand it to
 * WebGL. Then the photo is placed as a normal <img> (or a div with a background
 * image) in the same 3D space, on a CSS 3D layer laid over the canvas.
 */
const PX = 320; // CSS pixels per scene unit: keeps the images sharp

/** A CSS 3D layer over `canvas`, made the first time a photo needs it. */
export function domLayer(canvas) {
  let r = null;
  return {
    get on() { return !!r; },
    get() {
      if (!r) {
        r = new CSS3DRenderer();
        Object.assign(r.domElement.style, { position: 'absolute', left: '0', top: '0', pointerEvents: 'none' });
        r.domElement.setAttribute('aria-hidden', 'true');
        canvas.after(r.domElement);
        r.setSize(canvas.clientWidth, canvas.clientHeight);
      }
      return r;
    },
    setSize(w, h) { r?.setSize(w, h); },
    render(scene, camera) { r?.render(scene, camera); },
  };
}

/**
 * A photo `w` × `h` scene units, as a plane facing +z like a PlaneGeometry.
 * cover: crop to fill (for framed photos). reflection: flipped, fading out away from the floor.
 */
export function domImage(src, w, h, { cover = false, reflection = false, opacity = 1 } = {}) {
  const el = document.createElement(cover ? 'div' : 'img');
  if (cover) {
    el.style.background = `url("${src}") center / cover no-repeat`;
  } else {
    el.src = src;
    el.alt = '';
    el.decoding = 'async';
    el.draggable = false;
  }
  el.style.width = `${Math.round(w * PX)}px`;
  el.style.height = `${Math.round(h * PX)}px`;
  el.style.opacity = String(opacity);
  if (reflection) {
    // flipped, so the element's bottom edge is the one touching the floor
    const mask = 'linear-gradient(to top, rgba(0,0,0,.55), rgba(0,0,0,0) 55%)';
    el.style.maskImage = mask;
    el.style.webkitMaskImage = mask;
  }
  const obj = new CSS3DObject(el);
  obj.scale.set(1 / PX, (reflection ? -1 : 1) / PX, 1 / PX);
  return obj;
}

/** A soft round glow as a CSS 3D element (headlamps in the plain-image fallback). */
export function domGlow(size) {
  const el = document.createElement('div');
  el.style.width = el.style.height = `${Math.round(size * PX)}px`;
  el.style.borderRadius = '50%';
  el.style.background = 'radial-gradient(circle, rgba(255,244,214,.95), rgba(255,226,170,.5) 25%, rgba(255,214,140,0) 70%)';
  el.style.opacity = '0';
  const obj = new CSS3DObject(el);
  obj.scale.setScalar(1 / PX);
  return obj;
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
