import { gsap } from 'gsap';
import { FINISHES, trimById, inr } from '../data.js';
import { $, clamp, lerp, reducedMotion, isTouch } from './env.js';
import { THREE, makeRenderer, canvasTexture, loadTexture, cutoutMaterial, glowTexture, loopWhileVisible, whenNear, domLayer, domImage, domGlow } from './three-kit.js';
import { setFinish } from './configurator.js';

// Bike photos are 1000 × 667; in the scene a bike is 2.5 units long.
const BIKE_W = 3.1;
const BIKE_H = BIKE_W * (667 / 1000);
// Where each bike parks: x across, z toward the camera, and a slight turn.
const SLOTS = [
  { x: -5.4, z: 0.9, ry: -0.42 },
  { x: -2.75, z: -1.0, ry: -0.36 },
  { x: 0, z: 1.4, ry: -0.3 },
  { x: 2.75, z: -1.0, ry: -0.36 },
  { x: 5.4, z: 0.9, ry: -0.42 },
];
// The headlamp in the photo (share of width, share of height from the bottom).
const LAMP = { u: 0.79, v: 0.72 };

/** "Choose your Bullet": five paints ride into a showroom bay and park. Pick one to configure it. */
export function initLineup() {
  const section = $('#bikes');
  const canvas = $('[data-lineup-canvas]');
  const labelList = $('[data-lineup-labels]');

  // Labels are real buttons, so the section works with a keyboard and without WebGL.
  labelList.innerHTML = FINISHES.map((f) => {
    const t = trimById(f.trim);
    return `<li><button class="lineup__pick" type="button" data-pick="${f.id}">
      <img src="${f.lineup}" alt="" loading="lazy" />
      <strong>${f.name}</strong><span>${inr(t.price)}</span></button></li>`;
  }).join('');
  const labels = [...labelList.children];
  const picks = labels.map((li) => li.firstElementChild);

  const choose = (id) => {
    setFinish(id);
    window.__scrollToId?.('bike');
  };
  picks.forEach((b) => b.addEventListener('click', () => choose(b.dataset.pick)));

  const renderer = makeRenderer(canvas);
  if (!renderer) {
    section.classList.add('is-flat');
    return;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#140807');
  const dom = domLayer(canvas); // plain <img> bikes, only if WebGL may not use the photos
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  // Ribbed curtain wall, lit from the middle.
  const curtain = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 14),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(2048, 512, (g, w, h) => {
        const folds = 120;
        for (let i = 0; i < w; i++) {
          const f = (i / w) * folds * Math.PI * 2;
          const s = 0.5 + 0.5 * Math.sin(f) + 0.12 * Math.sin(f * 2.3 + 1);
          const centre = Math.exp(-(((i / w) - 0.5) ** 2) / 0.05);
          const lit = 0.28 + 0.72 * centre;
          const r = (60 + 150 * s) * lit;
          const gg = (16 + 60 * s) * lit;
          const b = (10 + 34 * s) * lit;
          g.fillStyle = `rgb(${r | 0},${gg | 0},${b | 0})`;
          g.fillRect(i, 0, 1, h);
        }
        const v = g.createLinearGradient(0, 0, 0, h);
        v.addColorStop(0, 'rgba(10,4,3,.85)');
        v.addColorStop(0.35, 'rgba(10,4,3,0)');
        v.addColorStop(0.8, 'rgba(10,4,3,.1)');
        v.addColorStop(1, 'rgba(10,4,3,.75)');
        g.fillStyle = v;
        g.fillRect(0, 0, w, h);
      }),
    })
  );
  curtain.position.set(0, 4.6, -4.2);
  scene.add(curtain);

  // Dark polished floor; the reflections show through it.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 24),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.86,
      map: canvasTexture(1024, 1024, (g, w, h) => {
        const r = g.createRadialGradient(w / 2, h * 0.35, 0, w / 2, h * 0.35, w * 0.7);
        r.addColorStop(0, '#3a2724');
        r.addColorStop(0.6, '#1d1514');
        r.addColorStop(1, '#0c0909');
        g.fillStyle = r;
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) {
          g.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`;
          g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
      }),
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 4);
  floor.renderOrder = 1;
  scene.add(floor);

  // Painted parking bays under each bike.
  const lineMat = new THREE.MeshBasicMaterial({ color: '#e9e1d4', transparent: true, opacity: 0.75 });
  const addStrip = (parent, w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.004, z);
    m.renderOrder = 2;
    parent.add(m);
  };

  // Dust drifting in the light.
  const dustCount = isTouch ? 90 : 180;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 16;
    dustPos[i * 3 + 1] = Math.random() * 6;
    dustPos[i * 3 + 2] = -3.5 + Math.random() * 6;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    size: 0.05, map: glowTexture(), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffd9a0',
  }));
  scene.add(dust);

  const glowTex = glowTexture();
  const bikes = FINISHES.map((f, i) => {
    const slot = SLOTS[i];
    const group = new THREE.Group();
    group.position.set(slot.x, 0, slot.z);
    group.rotation.y = slot.ry;

    const bay = new THREE.Group();
    addStrip(bay, BIKE_W + 0.5, 0.05, 0, -0.6);
    addStrip(bay, 0.05, 1.3, -(BIKE_W + 0.5) / 2, 0.02);
    addStrip(bay, 0.05, 1.3, (BIKE_W + 0.5) / 2, 0.02);
    bay.position.copy(group.position);
    bay.rotation.y = slot.ry;
    scene.add(bay);

    const rider = new THREE.Group(); // moves during the ride-in, inside the parked group
    group.add(rider);
    const mat = cutoutMaterial(null);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(BIKE_W, BIKE_H), mat);
    mesh.position.y = BIKE_H / 2 - 0.02;
    mesh.renderOrder = 4;
    rider.add(mesh);

    const rmat = cutoutMaterial(null, { fade: 0.55 });
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(BIKE_W, BIKE_H), rmat);
    mirror.scale.y = -1;
    mirror.position.y = -BIKE_H / 2 + 0.02;
    mirror.renderOrder = 0;
    rider.add(mirror);

    const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    lamp.scale.set(1.1, 1.1, 1);
    lamp.position.set((LAMP.u - 0.5) * BIKE_W + 0.05, LAMP.v * BIKE_H, 0.05);
    lamp.renderOrder = 5;
    rider.add(lamp);

    mesh.userData.index = i;
    rider.visible = false;
    scene.add(group);
    return { f, slot, group, rider, mesh, mirror, mat, rmat, lamp, hot: 0, dim: 1, ready: false };
  });
  const meshes = bikes.map((b) => b.mesh);

  // ----- camera framing -----
  let narrow = false;
  let focus = 2;
  const cam = { x: 0 };
  const VFOV = 30;
  function resize() {
    const w = section.clientWidth;
    const h = section.clientHeight;
    renderer.setSize(w, h, false);
    dom.setSize(w, h);
    camera.aspect = w / h;
    narrow = camera.aspect < 0.95;
    const halfW = narrow ? 2.05 : 7.5;
    const tanH = Math.tan(THREE.MathUtils.degToRad(VFOV / 2)) * camera.aspect;
    const dist = Math.max(halfW / tanH, 8);
    camera.fov = VFOV;
    camera.userData.dist = dist;
    camera.updateProjectionMatrix();
  }
  resize();

  // ----- pointer -----
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hot = -1;
  const setHot = (i) => {
    if (i === hot) return;
    hot = i;
    labelList.classList.toggle('has-hot', i >= 0);
    picks.forEach((p, j) => p.classList.toggle('is-hot', j === i));
    canvas.style.cursor = i >= 0 ? 'pointer' : '';
  };
  const hitTest = (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    // A photo is mostly empty space: only count hits on solid pixels.
    for (const hit of ray.intersectObjects(meshes, false)) {
      const b = bikes[hit.object.userData.index];
      if (!b.ready) continue;
      // with the plain-image fallback there is no alpha to read: use the bike's rough outline
      const solid = b.alpha ? alphaAt(b.alpha, hit.uv) > 40 : hit.uv.x > 0.06 && hit.uv.x < 0.94 && hit.uv.y > 0.04 && hit.uv.y < 0.9;
      if (solid) return hit.object.userData.index;
    }
    return -1;
  };
  if (!isTouch) {
    canvas.addEventListener('pointermove', (e) => setHot(hitTest(e)));
    canvas.addEventListener('pointerleave', () => setHot(-1));
    picks.forEach((p, i) => {
      p.addEventListener('pointerenter', () => setHot(i));
      p.addEventListener('pointerleave', () => setHot(-1));
      p.addEventListener('focus', () => setHot(i));
      p.addEventListener('blur', () => setHot(-1));
    });
  }
  let downX = 0;
  let downT = 0;
  canvas.addEventListener('pointerdown', (e) => { downX = e.clientX; downT = performance.now(); });
  canvas.addEventListener('pointerup', (e) => {
    const dx = e.clientX - downX;
    if (narrow && Math.abs(dx) > 40) { step(dx < 0 ? 1 : -1); return; }
    if (performance.now() - downT > 500) return;
    const i = hitTest(e);
    if (i >= 0) choose(bikes[i].f.id);
  });
  const step = (d) => { focus = clamp(focus + d, 0, bikes.length - 1); };
  $('[data-lineup-prev]').addEventListener('click', () => step(-1));
  $('[data-lineup-next]').addEventListener('click', () => step(1));

  // ----- load the photos, then ride in when the section is on screen -----
  let entered = false;
  const rideIn = () => {
    if (entered) return;
    entered = true;
    bikes.forEach((b, i) => {
      if (reducedMotion) { b.lamp.material.opacity = 0.35; return; }
      const order = [2, 1, 3, 0, 4].indexOf(i);
      const delay = 0.15 + order * 0.22;
      gsap.fromTo(b.rider.position, { x: -16 }, { x: 0, duration: 2.3, delay, ease: 'power3.out' });
      gsap.fromTo(b.lamp.material, { opacity: 0.95 }, { opacity: 0.35, duration: 1.6, delay: delay + 1.4 });
      // brake: the nose dips and settles
      gsap.timeline({ delay: delay + 1.55 })
        .to(b.rider.rotation, { z: -0.035, duration: 0.22, ease: 'power2.out' })
        .to(b.rider.rotation, { z: 0, duration: 1.1, ease: 'elastic.out(1, 0.35)' });
    });
  };
  whenNear(section, async () => {
    const textures = await Promise.all(FINISHES.map((f) => loadTexture(f.lineup)));
    textures.forEach((t, i) => {
      const b = bikes[i];
      if (t) {
        b.mat.uniforms.map.value = t;
        b.rmat.uniforms.map.value = t;
        b.alpha = readAlpha(t.image);
      } else useDomImage(b);
      b.ready = true;
      b.rider.visible = true;
      if (!reducedMotion && !entered) b.rider.position.x = -16;
    });
    if (!reducedMotion) {
      new IntersectionObserver(([e], io) => {
        if (e.isIntersecting) { io.disconnect(); rideIn(); }
      }, { threshold: 0.35 }).observe(section);
    } else rideIn();
  });

  // WebGL may not use the photo (page opened from disk): show it as a plain image in the same place.
  function useDomImage(b) {
    dom.get();
    b.mat.visible = false; // the plane stays for pointer hit tests
    b.rmat.visible = false;
    b.lamp.visible = false;
    const img = domImage(b.f.lineup, BIKE_W, BIKE_H);
    img.position.copy(b.mesh.position);
    const refl = domImage(b.f.lineup, BIKE_W, BIKE_H, { reflection: true, opacity: 0.4 });
    refl.position.copy(b.mirror.position);
    const glow = domGlow(1.1);
    glow.position.copy(b.lamp.position).setZ(0.08);
    b.rider.add(img, refl, glow);
    b.domEls = [img.element, refl.element];
    b.domGlow = glow.element;
  }

  // ----- render -----
  const v = new THREE.Vector3();
  const frame = (dt, t) => {
    const k = 1 - Math.pow(0.001, dt || 0.016);
    const target = narrow ? bikes[focus].slot.x : 0;
    cam.x = lerp(cam.x, target, dt ? k * 0.9 : 1);
    const dist = camera.userData.dist;
    camera.position.set(cam.x, 2.3, (narrow ? bikes[focus].slot.z : 0) + dist);
    camera.lookAt(cam.x, narrow ? 1.2 : 1.75, 0);

    bikes.forEach((b, i) => {
      const isHot = narrow ? i === focus : i === hot;
      const anyHot = narrow ? true : hot >= 0;
      b.hot = lerp(b.hot, isHot ? 1 : 0, dt ? k * 0.6 : 1);
      b.dim = lerp(b.dim, anyHot && !isHot ? 0.42 : 1, dt ? k * 0.6 : 1);
      b.group.position.z = b.slot.z + b.hot * 0.45;
      b.group.scale.setScalar(1 + b.hot * 0.04);
      b.mat.uniforms.uDim.value = b.dim;
      b.rmat.uniforms.uDim.value = b.dim;
      if (b.domEls) {
        const f = `brightness(${b.dim.toFixed(3)})`;
        if (b.domFilter !== f) { b.domFilter = f; b.domEls.forEach((el) => { el.style.filter = f; }); }
        b.domGlow.style.opacity = String(b.lamp.material.opacity.toFixed(3));
      }
    });

    if (!reducedMotion && dt) {
      const p = dust.geometry.attributes.position;
      for (let i = 0; i < dustCount; i++) {
        let y = p.getY(i) + dt * 0.08;
        if (y > 6) y = 0;
        p.setY(i, y);
        p.setX(i, p.getX(i) + Math.sin(t * 0.5 + i) * dt * 0.02);
      }
      p.needsUpdate = true;
    }

    renderer.render(scene, camera);
    dom.render(scene, camera);

    // Labels sit on the floor in front of each bike.
    const w = section.clientWidth;
    const h = section.clientHeight;
    bikes.forEach((b, i) => {
      v.set(0, -0.12, 0.75);
      b.rider.localToWorld(v);
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * w;
      const y = (-v.y * 0.5 + 0.5) * h;
      labels[i].style.transform = `translate(${x.toFixed(1)}px, ${Math.min(y, h - 70).toFixed(1)}px) translate(-50%, 0)`;
      labels[i].style.visibility = b.ready ? '' : 'hidden';
    });
  };
  loopWhileVisible(section, frame, resize);
}

/** Keeps the photo's alpha channel at low resolution for hit tests. */
function readAlpha(img) {
  const w = 200;
  const h = Math.round((img.height / img.width) * w);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  return { w, h, data: g.getImageData(0, 0, w, h).data };
}
function alphaAt(a, uv) {
  const x = Math.min(a.w - 1, Math.max(0, Math.floor(uv.x * a.w)));
  const y = Math.min(a.h - 1, Math.max(0, Math.floor((1 - uv.y) * a.h)));
  return a.data[(y * a.w + x) * 4 + 3];
}

