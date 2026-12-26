// Home hero: a 3D stack of folded garments that grows with the order quantity. Drag to turn it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const MAX = 225;
const PALETTE = ['#3b3b3d', '#63683f', '#ff5a2a', '#d9d9d2', '#ffffff', '#2b3f86'], STEP = .165;
const PALETTES = { tee: ['#ffffff', '#f2f1ea', '#001b4d', '#ffb800'], cap: ['#1d1f24', '#2b3f86', '#63683f', '#d9d9d2'] };
// Back row first, so the tallest piles stand behind the shorter ones. h = share of the pieces each pile gets.
const PILES = [
  { x: -1.45, z: -1.35, h: 1.15 }, { x: 0.05, z: -1.45, h: 1.45 }, { x: 1.55, z: -1.3, h: 1.0 },
  { x: -1.55, z: 0, h: 0.95 }, { x: 0, z: -0.05, h: 1.05 }, { x: 1.5, z: 0.05, h: 1.5 },
  { x: -1.5, z: 1.35, h: 0.8 }, { x: 0.02, z: 1.3, h: 0.65 }, { x: 1.5, z: 1.4, h: 0.9 }
];
const visibleFor = q => Math.min(MAX, Math.max(1, Math.round(q <= 10 ? q : 10 + (Math.log10(q) - 1) * 70)));
const rand = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

export function mountStack(canvas, { qty, still = false, host, tints, center = false, kind = 'cloth' }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); // throws without WebGL
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 100), group = new THREE.Group();
  scene.add(group, new THREE.HemisphereLight('#ffffff', '#6f7ca8', 2.1));
  const sun = new THREE.DirectionalLight('#ffffff', 1.7);
  sun.position.set(-5, 11, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: .22 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const mat = new THREE.MeshStandardMaterial({ roughness: .85 });
  const mesh = (geo, material = mat) => {
    const m = new THREE.InstancedMesh(geo, material, MAX);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m); return m;
  };
  const collar = new THREE.TorusGeometry(.2, .05, 8, 20, Math.PI); collar.rotateX(Math.PI / 2);
  const garment = [{ m: mesh(new RoundedBoxGeometry(1.2, .15, 1.05, 2, .055)), off: [0, 0, 0] }, { m: mesh(collar), off: [0, .085, -.2] },
    { m: mesh(new THREE.BoxGeometry(.14, .06, .02), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .7 })), off: [.34, 0, .53], plain: true }];
  const crown = new THREE.SphereGeometry(.46, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2); crown.scale(1, .48, 1);
  const brim = new THREE.CylinderGeometry(.34, .34, .045, 20, 1, false, -Math.PI / 2, Math.PI);
  const capSet = [{ m: mesh(crown), off: [0, -.07, 0] }, { m: mesh(brim), off: [0, -.06, .42] }];
  const sets = { cloth: garment, tee: garment, cap: capSet };
  let parts = sets[kind];
  for (const part of capSet) part.m.visible = kind === 'cap';
  for (const part of garment) part.m.visible = kind !== 'cap';

  let items = [], shown = 0, raf = 0, last = 0, yaw = -.32, height = 1, fit = 1;
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  // With tints, pieces take each line's colour in proportion to its quantity.
  const colourAt = i => {
    const total = tints?.reduce((a, t) => a + t.n, 0); if (!total) return null;
    let upto = 0; for (const t of tints) { upto += t.n / total; if (i / shown < upto) return t.c || '#d9d9d2'; }
    return tints[tints.length - 1].c || '#d9d9d2';
  };

  // Fill piles in proportion to their weight, one piece at a time, so growing the order only adds pieces on top.
  const layout = () => {
    const count = PILES.map(() => 0), out = [];
    const order = [4, 1, 5, 3, 7, 0, 8, 2, 6];
    for (let i = 0; i < MAX; i++) {
      const used = Math.min(9, 1 + Math.floor(i / 3));
      let best = order[0];
      for (const p of order.slice(0, used)) if ((count[p] + 1) / PILES[p].h < (count[best] + 1) / PILES[best].h) best = p;
      const level = count[best]++, pile = PILES[best];
      out.push({ x: pile.x + (rand(i) - .5) * .09, z: pile.z + (rand(i + 500) - .5) * .09, y: STEP / 2 + level * STEP, r: (rand(i + 900) - .5) * .08,
        colour: PALETTE[(best + (level % 9 === 7 ? 2 : 0)) % PALETTE.length], drop: 0 });
    }
    return out;
  };

  const paint = () => {
    for (const part of parts) {
      part.m.count = shown;
      for (let i = 0; i < shown; i++) {
        const it = items[i], c = Math.cos(it.r), s = Math.sin(it.r), [ox, oy, oz] = part.off;
        dummy.position.set(it.x + ox * c + oz * s, it.y + oy + it.drop, it.z - ox * s + oz * c);
        dummy.rotation.set(0, it.r, 0); dummy.updateMatrix(); part.m.setMatrixAt(i, dummy.matrix);
        if (!part.plain) part.m.setColorAt(i, tint.set(colourAt(i) || (kind === 'cloth' ? it.colour : PALETTES[kind][i % 14 < 7 ? 0 : (i % 3) + 1])));
      }
      part.m.instanceMatrix.needsUpdate = true;
      if (part.m.instanceColor) part.m.instanceColor.needsUpdate = true;
    }
  };

  const target = () => items.slice(0, shown).reduce((h, it) => Math.max(h, it.y), 0) + .25;
  const place = () => {
    const dist = (8.5 + height * 1.7) * fit;
    camera.position.set(0, height * .5 + dist * .42, dist);
    camera.lookAt(0, height * .45, 0);
    group.rotation.y = yaw;
  };

  const frame = now => {
    raf = 0;
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    let moving = false;
    for (let i = 0; i < shown; i++) if (items[i].drop > 0) { items[i].drop = Math.max(0, items[i].drop - dt * (6 + items[i].drop * 5)); moving = true; }
    const t = target();
    if (Math.abs(t - height) > .005) { height = still ? t : height + (t - height) * Math.min(1, dt * 6); moving = true; }
    paint(); place(); renderer.render(scene, camera);
    if (moving) kick();
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  const setCount = n => {
    for (let i = shown; i < n; i++) items[i].drop = still ? 0 : 1.6 + (i - shown) * .03;
    shown = n; kick();
  };

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const narrow = w < 860;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; fit = narrow ? Math.max(1.25, .95 / camera.aspect) : Math.max(1, 1.5 / camera.aspect);
    // Shift the picture so the stack sits to the right of the headline, or below it on phones.
    if (center) { fit = Math.max(1, 1.15 / camera.aspect); camera.setViewOffset(w, h, 0, -h * .04, w, h); }
    else camera.setViewOffset(w, h, narrow ? 0 : -w * .22, -h * (narrow ? .2 : .08), w, h);
    camera.updateProjectionMatrix(); kick();
  };

  let drag = null;
  const el = host || canvas;
  const down = e => { if (e.target.closest?.('a,button,input')) return; drag = e.clientX; };
  const move = e => { if (drag === null) return; yaw += (e.clientX - drag) * .008; drag = e.clientX; kick(); };
  const up = () => { drag = null; };
  el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const ro = new ResizeObserver(resize); ro.observe(canvas);

  items = layout(); resize(); setCount(visibleFor(qty)); if (still) height = target();

  return {
    qty: q => setCount(visibleFor(q)),
    still: v => { still = v; kick(); },
    tint: t => { tints = t; kick(); },
    world: (k, q) => { kind = k; for (const p of parts) p.m.visible = false; parts = sets[k]; for (const p of parts) p.m.visible = true; shown = 0; items = layout(); setCount(visibleFor(q)); },
    stop() {
      cancelAnimationFrame(raf); ro.disconnect();
      el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
      renderer.dispose();
    }
  };
}
