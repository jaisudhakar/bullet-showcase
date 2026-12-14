import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { ROOMS, finishById, trimById, inr } from '../data.js';
import { $, clamp, lerp, reducedMotion, isTouch } from './env.js';
import { THREE, makeRenderer, canvasTexture, loadTexture, cutoutMaterial, loopWhileVisible, whenNear, domLayer, domImage } from './three-kit.js';
import { setFinish } from './configurator.js';

// Corridor size, in metres.
const W = 3.4; // half width
const H = 3.1; // wall height before the ceiling curves over
const PEAK = 4.5;
const TILE = 18; // the wall mural repeats every TILE metres
const CAM_Y = 1.55;
const END = 0.9; // share of the path the camera walks

const PATH = [
  [0, 4], [0, -8], [2.5, -18], [7, -27], [9.5, -37], [7.5, -47], [2, -55], [-2.5, -64], [-3, -75], [-0.5, -86], [1, -96],
].map(([x, z]) => new THREE.Vector3(x, 0, z));

// Where things stand along the path (0 to 1) and on which side.
const INTRO = { u: 0.085, side: 1 };
const FIRST_BIKE = { u: 0.03, side: -1, finish: 'black-gold' };
const ROOM_U = [0.2, 0.41, 0.62, 0.83];

const FONT = '"Saira Variable", "Saira", "Arial Narrow", sans-serif';

/** The white gallery: walk down a curved corridor of posters, photos and bikes on plinths. */
export function initGallery() {
  const section = $('#gallery');
  const pin = $('[data-gallery-pin]');
  const canvas = $('[data-gallery-canvas]');
  const labelList = $('[data-gallery-labels]');
  const tabsWrap = $('[data-gallery-tabs]');

  // Plain version, used without WebGL.
  $('[data-gallery-fallback]').innerHTML = ROOMS.map((r) => `
    <li><img src="${r.photo}" alt="${r.caption}" loading="lazy" /><h3>${r.poster}</h3><p><strong>${r.sub}.</strong> ${r.text}</p></li>`).join('');

  const renderer = makeRenderer(canvas);
  if (!renderer) {
    section.classList.add('is-flat');
    return;
  }

  // Rooms as tabs along the bottom.
  tabsWrap.innerHTML = ROOMS.map((r, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-room="${i}">${r.tab}</button>`).join('');
  const tabs = [...tabsWrap.children];

  const curve = new THREE.CatmullRomCurve3(PATH, false, 'catmullrom', 0.5);
  const LEN = curve.getLength();
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color('#f2f0ec');
  scene.background = fogColor;
  scene.fog = new THREE.Fog(fogColor, 12, 48);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 80);
  // Photos WebGL may not use (page opened from disk) are shown as plain images on this layer.
  const dom = domLayer(canvas);
  const domItems = []; // { obj, opacity } placed in 3D, faded by fog and hidden behind walls

  scene.add(new THREE.HemisphereLight('#ffffff', '#cfc9c0', 2.2));
  const sun = new THREE.DirectionalLight('#ffffff', 1.2);
  sun.position.set(3, 8, 2);
  scene.add(sun);

  const frameAt = (u) => {
    const p = curve.getPointAt(clamp(u, 0, 1));
    const t = curve.getTangentAt(clamp(u, 0, 1));
    const left = new THREE.Vector3(t.z, 0, -t.x).normalize();
    return { p, t, left };
  };

  const useMirror = !isTouch && !reducedMotion;
  let built = false;
  const labelItems = [];
  const billboards = [];
  // The path as points, to tell when a wall stands between the camera and a plain image.
  const pathPts = curve.getSpacedPoints(300);

  async function build() {
    try { await document.fonts.load(`900 100px ${FONT}`); } catch { /* use fallback font */ }

    scene.add(makeTunnel(curve, LEN));

    // Floor: a mirror under a milky layer, for the polished look.
    if (useMirror) {
      const mirror = new Reflector(new THREE.PlaneGeometry(80, 140), {
        textureWidth: Math.round(window.innerWidth * 0.6),
        textureHeight: Math.round(window.innerHeight * 0.6),
        color: 0xb8b4ae,
      });
      mirror.rotation.x = -Math.PI / 2;
      mirror.position.set(3, -0.002, -45);
      scene.add(mirror);
    }
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 140),
      new THREE.MeshBasicMaterial({ color: '#efece7', transparent: useMirror, opacity: useMirror ? 0.72 : 1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(3, 0, -45);
    scene.add(floor);
    scene.add(makeRoad(curve, LEN));

    // The big words at the start.
    {
      const { p, left } = frameAt(INTRO.u);
      const { t } = frameAt(INTRO.u);
      const tex = canvasTexture(2048, 1100, drawBigWords);
      const size = 5.8;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * (1100 / 2048)), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false }));
      m.position.copy(p).addScaledVector(left, -INTRO.side * (W - 1.3)).setY(1.75);
      // Stands along the wall, turned about 28° toward the walker, like a sign on a bend.
      const a = 0.5;
      const n = left.clone().multiplyScalar(INTRO.side * Math.cos(a)).addScaledVector(t, -Math.sin(a));
      m.lookAt(m.position.clone().add(n));
      scene.add(m);
    }

    // Rooms: a poster and a framed photo on one wall, a bike on a plinth across the road.
    const photos = await Promise.all(ROOMS.map((r) => loadTexture(r.photo)));
    ROOMS.forEach((room, i) => {
      const u = ROOM_U[i];
      const side = i % 2 === 0 ? -1 : 1; // -1 left wall, 1 right wall
      addPoster(room, u, side);
      addPhoto(room, photos[i], u + 0.04, side);
      addBike(room.bike, u + 0.018, -side);
    });
    addBike(FIRST_BIKE.finish, FIRST_BIKE.u, FIRST_BIKE.side);
    built = true;
  }

  function onWall(u, side, height, inset = 0.06) {
    const { p, left } = frameAt(u);
    const pos = p.clone().addScaledVector(left, -side * (W - inset)).setY(height);
    const target = p.clone().setY(height);
    return { pos, target };
  }

  function addPoster(room, u, side) {
    const { pos, target } = onWall(u, side, 1.85);
    const g = new THREE.Group();
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.45, 0.08), new THREE.MeshLambertMaterial({ color: '#141210' }));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.3), new THREE.MeshBasicMaterial({ map: canvasTexture(560, 805, (c, w, h) => drawPoster(c, w, h, room)) }));
    face.position.z = 0.045;
    g.add(back, face);
    g.position.copy(pos);
    g.lookAt(target);
    g.rotateY(side * 0.12);
    scene.add(g);
  }

  function addPhoto(room, tex, u, side) {
    const { pos, target } = onWall(u, side, 1.75);
    const g = new THREE.Group();
    const fw = 1.25;
    const fh = 1.6;
    const back = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.14, fh + 0.14, 0.06), new THREE.MeshLambertMaterial({ color: '#191715' }));
    g.add(back);
    if (!tex) {
      dom.get();
      const pic = domImage(room.photo, fw, fh, { cover: true });
      pic.position.z = 0.04;
      g.add(pic);
      domItems.push({ obj: pic, opacity: 1 });
    } else {
      // cover-crop the photo into the frame
      const ia = tex.image.width / tex.image.height;
      const fa = fw / fh;
      if (ia > fa) { tex.repeat.set(fa / ia, 1); tex.offset.set((1 - fa / ia) / 2, 0); } else { tex.repeat.set(1, ia / fa); tex.offset.set(0, (1 - ia / fa) / 2); }
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshBasicMaterial({ map: tex }));
      pic.position.z = 0.035;
      g.add(pic);
    }
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.26), new THREE.MeshBasicMaterial({ map: canvasTexture(440, 104, (c, w, h) => drawPlaque(c, w, h, room)) }));
    plaque.position.set(-0.07, -fh / 2 - 0.26, 0.035);
    g.add(plaque);
    g.position.copy(pos);
    g.lookAt(target);
    g.rotateY(side * 0.08);
    scene.add(g);
  }

  async function addBike(finishId, u, side) {
    const f = finishById(finishId);
    const { p, left } = frameAt(u);
    const base = p.clone().addScaledVector(left, -side * (W - 1.25));

    const plinth = new THREE.Group();
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.04, 0.34, 64), new THREE.MeshLambertMaterial({ color: '#fbfaf8' }));
    top.position.y = 0.17;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.045, 1.045, 0.06, 64, 1, true), new THREE.MeshBasicMaterial({ color: '#7a1219' }));
    band.position.y = 0.05;
    plinth.add(top, band);
    plinth.position.copy(base);
    scene.add(plinth);

    const tex = await loadTexture(f.lineup);
    const bw = 2.3;
    const bh = bw * (667 / 1000); // the line-up photos are 1000 × 667
    const y = 0.34 + bh / 2 - 0.02;
    if (tex) {
      const mat = cutoutMaterial(tex, { fogColor: '#f2f0ec' });
      const bike = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), mat);
      bike.position.copy(base).setY(y);
      scene.add(bike);
      billboards.push({ mesh: bike, side });
    } else {
      dom.get();
      const bike = domImage(f.lineup, bw, bh);
      bike.position.copy(base).setY(y);
      scene.add(bike);
      billboards.push({ mesh: bike, side });
      domItems.push({ obj: bike, opacity: 1 });
      if (useMirror) {
        // the mirror floor cannot see plain images, so add the reflection by hand
        const refl = domImage(f.lineup, bw, bh, { reflection: true });
        refl.position.copy(base).setY(-y);
        scene.add(refl);
        billboards.push({ mesh: refl, side });
        domItems.push({ obj: refl, opacity: 0.3 });
      }
    }

    const t = trimById(f.trim);
    const li = document.createElement('li');
    li.innerHTML = `<a class="plinth-tag" href="#bike" data-finish="${f.id}" tabindex="-1"><b>${f.name}</b><span>Configure · ${inr(t.price)}</span></a>`;
    li.style.opacity = '0';
    labelList.appendChild(li);
    li.firstElementChild.addEventListener('click', () => setFinish(f.id));
    labelItems.push({ li, a: li.firstElementChild, at: base.clone().setY(0.36).addScaledVector(left, side * 0.95) });
  }

  // ----- size -----
  function resize() {
    const w = pin.clientWidth;
    const h = pin.clientHeight;
    renderer.setSize(w, h, false);
    dom.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 1 ? 74 : 62;
    camera.updateProjectionMatrix();
  }
  resize();

  // ----- scroll drives the walk -----
  let target = 0;
  let current = 0;
  let room = 0;
  const st = reducedMotion
    ? null
    : ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => { target = self.progress * END; },
    });
  if (reducedMotion) {
    section.style.height = 'auto';
    pin.style.position = 'relative';
  }
  const goRoom = (i) => {
    const u = ROOM_U[i] - 0.055;
    if (st) window.__scrollToY?.(st.start + (u / END) * (st.end - st.start));
    else { target = current = u; }
  };
  tabs.forEach((b, i) => b.addEventListener('click', () => goRoom(i)));
  tabsWrap.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    const n = clamp(room + d, 0, ROOMS.length - 1);
    tabs[n].focus();
    goRoom(n);
  });

  // A little look-around with the mouse.
  const sway = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!isTouch && !reducedMotion) {
    pin.addEventListener('pointermove', (e) => {
      const r = pin.getBoundingClientRect();
      sway.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      sway.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
  }

  whenNear(section, build, '150% 0px');

  const v = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  const look = new THREE.Vector3();
  const frame = (dt) => {
    if (!built) return;
    const k = dt ? 1 - Math.pow(0.0005, dt) : 1;
    current = lerp(current, target, k);
    sway.x = lerp(sway.x, sway.tx, k * 0.5);
    sway.y = lerp(sway.y, sway.ty, k * 0.5);

    const { p, left } = frameAt(current);
    camPos.copy(p).addScaledVector(left, -sway.x * 0.35).setY(CAM_Y - sway.y * 0.12);
    look.copy(frameAt(Math.min(current + 0.035, 1)).p).setY(CAM_Y - 0.12).addScaledVector(left, sway.x * 0.6);
    camera.position.copy(camPos);
    camera.lookAt(look);

    // Bikes turn on their plinths to keep facing you, a little off-angle.
    billboards.forEach((b) => {
      const ang = Math.atan2(camPos.x - b.mesh.position.x, camPos.z - b.mesh.position.z);
      b.mesh.rotation.y = ang + b.side * 0.55;
    });

    renderer.render(scene, camera);
    if (dom.on) {
      domItems.forEach((d) => {
        d.obj.getWorldPosition(v);
        const dist = v.distanceTo(camPos);
        const inView = v.clone().project(camera).z < 1 && dist < 46;
        const shown = inView && !behindWall(camPos, v);
        d.obj.visible = shown;
        if (shown) d.obj.element.style.opacity = (d.opacity * (1 - clamp((dist - 12) / 36, 0, 1))).toFixed(3); // the scene's fog
      });
      dom.render(scene, camera);
    }

    // Which room are we in?
    let r = 0;
    ROOM_U.forEach((u, i) => { if (current >= u - 0.09) r = i; });
    if (r !== room) {
      room = r;
      tabs.forEach((b, i) => b.setAttribute('aria-selected', String(i === r)));
    }

    // Plinth labels follow their bikes on screen.
    const w = pin.clientWidth;
    const h = pin.clientHeight;
    labelItems.forEach((l) => {
      v.copy(l.at);
      const dist = v.distanceTo(camPos);
      v.project(camera);
      const px = (v.x * 0.5 + 0.5) * w;
      const y = (-v.y * 0.5 + 0.5) * h;
      const show = v.z < 1 && dist < 16 && Math.abs(v.x) < 1.1 && y < h - 120;
      const s = clamp(5 / dist, 0.55, 1.25);
      // keep the whole tag on screen (it is centred on x)
      l.w ||= l.li.offsetWidth;
      const half = (l.w * s) / 2 + 8;
      const x = half * 2 < w ? clamp(px, half, w - half) : px;
      l.li.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(3)}) translate(-50%, 0)`;
      l.li.style.opacity = show ? String(clamp((16 - dist) / 5, 0, 1)) : '0';
      const on = show && dist < 12;
      if (on !== l.on) {
        l.on = on;
        l.a.tabIndex = on ? 0 : -1;
        l.a.style.pointerEvents = on ? 'auto' : 'none';
      }
    });
  };
  // Plain images sit on top of the canvas, so hide one when the corridor bends between it and the camera:
  // a straight line that leaves the tube somewhere along the way passes through a wall.
  const probe = new THREE.Vector3();
  function behindWall(from, to) {
    for (let k = 1; k <= 7; k++) {
      probe.lerpVectors(from, to, k / 8);
      let best = Infinity;
      for (const q of pathPts) {
        const dx = q.x - probe.x;
        const dz = q.z - probe.z;
        const d = dx * dx + dz * dz;
        if (d < best) best = d;
      }
      if (Math.sqrt(best) > W - 0.15) return true;
    }
    return false;
  }

  loopWhileVisible(pin, frame, resize);
  ScrollTrigger.addEventListener('refresh', resize);
}

/* ---------- geometry ---------- */

/** The tunnel: walls and curved ceiling swept along the path, as one mesh. */
function makeTunnel(curve, LEN) {
  // Cross-section from the left floor edge, up and over, down to the right floor edge.
  const prof = [];
  const wallSteps = 8;
  for (let i = 0; i <= wallSteps; i++) prof.push([-W, (i / wallSteps) * H]);
  const arcSteps = 28;
  for (let i = 1; i < arcSteps; i++) {
    const a = Math.PI - (i / arcSteps) * Math.PI;
    prof.push([Math.cos(a) * W, H + Math.sin(a) * (PEAK - H)]);
  }
  for (let i = wallSteps; i >= 0; i--) prof.push([W, (i / wallSteps) * H]);
  // v follows the length along the profile
  const vs = [0];
  for (let i = 1; i < prof.length; i++) vs.push(vs[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const total = vs[vs.length - 1];

  const segs = 420;
  const pos = [];
  const uv = [];
  const idx = [];
  const P = new THREE.Vector3();
  for (let s = 0; s <= segs; s++) {
    const u = s / segs;
    curve.getPointAt(u, P);
    const t = curve.getTangentAt(u);
    const left = new THREE.Vector3(t.z, 0, -t.x).normalize();
    prof.forEach(([x, y], j) => {
      pos.push(P.x - left.x * x, y, P.z - left.z * x);
      uv.push((u * LEN) / TILE, vs[j] / total);
    });
  }
  const n = prof.length;
  for (let s = 0; s < segs; s++) {
    for (let j = 0; j < n - 1; j++) {
      const a = s * n + j;
      const b = a + n;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);

  // Where the walls end and the ceiling starts, as shares of the profile.
  const wallV = vs[wallSteps] / total;
  const tex = canvasTexture(2048, 1024, (g, w, h) => drawTunnel(g, w, h, wallV), { repeat: true });
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
}

/** The road: dark asphalt, white edges and a dashed centre line. */
function makeRoad(curve, LEN) {
  const half = 1.2;
  const segs = 420;
  const pos = [];
  const uv = [];
  const idx = [];
  const P = new THREE.Vector3();
  for (let s = 0; s <= segs; s++) {
    const u = s / segs;
    curve.getPointAt(u, P);
    const t = curve.getTangentAt(u);
    const left = new THREE.Vector3(t.z, 0, -t.x).normalize();
    pos.push(P.x + left.x * half, 0.006, P.z + left.z * half, P.x - left.x * half, 0.006, P.z - left.z * half);
    const along = (u * LEN) / 6;
    uv.push(0, along, 1, along);
  }
  for (let s = 0; s < segs; s++) {
    const a = s * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const tex = canvasTexture(256, 1024, (g, w, h) => {
    g.fillStyle = '#2a2a2c';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    g.fillStyle = '#f4f2ee';
    g.fillRect(10, 0, 9, h);
    g.fillRect(w - 19, 0, 9, h);
    for (let y = 0; y < h; y += 256) g.fillRect(w / 2 - 5, y + 40, 10, 150);
  });
  tex.wrapT = THREE.RepeatWrapping;
  const road = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.94, side: THREE.DoubleSide }));
  road.renderOrder = 2;
  return road;
}

/* ---------- canvas paintings ---------- */

function drawTunnel(g, w, h, wallV) {
  const wallPx = wallV * h; // height of one wall in the texture
  // base: warm white, brighter toward the ceiling
  const base = g.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, '#e7e3dd');
  base.addColorStop(wallV, '#f6f4f1');
  base.addColorStop(0.5, '#e4e0da');
  base.addColorStop(1 - wallV, '#f6f4f1');
  base.addColorStop(1, '#e7e3dd');
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);

  // ceiling light strip with glow
  const cy = h * 0.47;
  const glow = g.createLinearGradient(0, cy - 60, 0, cy + 60);
  glow.addColorStop(0, 'rgba(255,250,240,0)');
  glow.addColorStop(0.5, 'rgba(255,250,240,1)');
  glow.addColorStop(1, 'rgba(255,250,240,0)');
  g.fillStyle = glow;
  g.fillRect(0, cy - 60, w, 120);
  g.fillStyle = '#ffffff';
  g.fillRect(0, cy - 7, w, 14);

  // the two walls: canvas row 0 is the right wall's floor edge, the last row is the left wall's
  const walls = [
    { y0: 0, flip: false },
    { y0: h - wallPx, flip: true },
  ];
  walls.forEach(({ y0, flip }) => {
    g.save();
    // local coords: 0 = floor, wallPx = top of wall
    g.translate(0, flip ? h : 0);
    g.scale(1, flip ? -1 : 1);
    const Y = (hFromFloor) => hFromFloor * wallPx; // share of wall height to pixels

    // panel seams
    g.fillStyle = 'rgba(0,0,0,.05)';
    for (let x = 0; x < w; x += 170) g.fillRect(x, Y(0.06), 3, Y(0.94));

    // mountains (pale maroon, then gold) low on the wall
    const ridge = (amp, base, color, seed) => {
      g.beginPath();
      g.moveTo(0, Y(0));
      for (let x = 0; x <= w; x += 16) {
        const k = (x / w) * Math.PI * 2;
        const yy = base + amp * (0.55 * Math.sin(k * 3 + seed) + 0.3 * Math.sin(k * 7 + seed * 2) + 0.15 * Math.sin(k * 13 + seed));
        g.lineTo(x, Y(yy));
      }
      g.lineTo(w, Y(0));
      g.closePath();
      g.fillStyle = color;
      g.fill();
    };
    ridge(0.12, 0.42, 'rgba(122,18,25,.14)', 1.3);
    ridge(0.1, 0.33, 'rgba(201,161,74,.32)', 2.1);

    // flowing bands: maroon, ink, gold
    const wave = (y, amp, thick, color, phase) => {
      g.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const k = (x / w) * Math.PI * 2 * 2;
        g.lineTo(x, Y(y + amp * Math.sin(k + phase)));
      }
      for (let x = w; x >= 0; x -= 8) {
        const k = (x / w) * Math.PI * 2 * 2;
        g.lineTo(x, Y(y + thick + amp * Math.sin(k + phase + 0.25)));
      }
      g.closePath();
      g.fillStyle = color;
      g.fill();
    };
    wave(0.26, 0.05, 0.11, '#7a1219', 0);
    wave(0.405, 0.05, 0.035, '#151312', 0.3);
    wave(0.47, 0.05, 0.018, '#c9a14a', 0.5);

    // glowing skirting line where wall meets floor
    const sk = g.createLinearGradient(0, Y(0), 0, Y(0.12));
    sk.addColorStop(0, 'rgba(161,29,38,.95)');
    sk.addColorStop(0.25, 'rgba(201,161,74,.55)');
    sk.addColorStop(1, 'rgba(201,161,74,0)');
    g.fillStyle = sk;
    g.fillRect(0, Y(0), w, Y(0.12));
    g.restore();
  });
}

function setFont(g, weight, size, stretch = 'extra-condensed') {
  g.font = `${weight} ${size}px ${FONT}`;
  if ('fontStretch' in g) g.fontStretch = stretch;
}

function drawBigWords(g, w, h) {
  const lines = ['RIDDEN BY', 'HEART'];
  setFont(g, 900, 430);
  const widest = Math.max(...lines.map((l) => g.measureText(l).width));
  if (widest > w - 110) setFont(g, 900, Math.floor((430 * (w - 110)) / widest));
  g.textBaseline = 'alphabetic';
  lines.forEach((text, i) => {
    const y = 440 + i * 470;
    const x = 40;
    for (let d = 26; d > 0; d--) {
      g.fillStyle = d > 20 ? '#4a0b10' : d > 8 ? '#7a1219' : '#a11d26';
      g.fillText(text, x + d * 0.9, y + d * 0.55);
    }
    g.fillStyle = i === 1 ? '#7a1219' : '#151312';
    g.fillText(text, x, y);
    if (i === 1) {
      g.strokeStyle = '#c9a14a';
      g.lineWidth = 6;
      g.strokeText(text, x, y);
    }
  });
}

function drawPoster(g, w, h, room) {
  g.fillStyle = '#151312';
  g.fillRect(0, 0, w, h);
  // slanted bands
  g.fillStyle = '#7a1219';
  g.beginPath();
  g.moveTo(0, h * 0.2); g.lineTo(w, h * 0.08); g.lineTo(w, h * 0.42); g.lineTo(0, h * 0.54);
  g.fill();
  g.fillStyle = '#c9a14a';
  g.beginPath();
  g.moveTo(0, h * 0.57); g.lineTo(w, h * 0.45); g.lineTo(w, h * 0.48); g.lineTo(0, h * 0.6);
  g.fill();
  g.fillStyle = '#f6f2ea';
  setFont(g, 900, room.poster.length > 5 ? 150 : 200);
  g.textBaseline = 'alphabetic';
  g.save();
  g.translate(36, h * 0.86);
  g.rotate(-0.06);
  g.fillText(room.poster.toUpperCase(), 0, 0);
  setFont(g, 600, 34, 'normal');
  g.fillStyle = '#ecd08a';
  g.fillText(room.sub, 4, 52);
  g.restore();
}

function drawPlaque(g, w, h, room) {
  g.fillStyle = '#151312';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#7a1219';
  g.fillRect(0, 0, 10, h);
  setFont(g, 800, 38, 'semi-condensed');
  g.fillStyle = '#ffffff';
  g.textBaseline = 'middle';
  g.fillText(room.caption, 28, h * 0.38);
  setFont(g, 500, 24, 'normal');
  g.fillStyle = '#ecd08a';
  g.fillText(room.sub, 28, h * 0.74);
}

