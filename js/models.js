import * as THREE from 'three';

// Modelos low-poly de los cinco hitos y la bahía de Puerto Montt.
const PAL = {
  sea: 0x2F6F86, seaLight: 0x6FA8B8, grass: 0x6E8C62, grass2: 0x587A50, forest: 0x3F6B4E,
  wood: 0x8A6440, woodLight: 0xB88A5C, dark: 0x2E2014, paper: 0xF3EEE2, orange: 0xE07A3F,
  rust: 0xB85A24, teal: 0x3E9C93, stone: 0x9A958A, asphalt: 0x3B3F44, navy: 0x0E2A3B, sky: 0xBCD3DC
};
export { PAL };

const mats = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!opts.unique && mats.has(key)) return mats.get(key);
  const { unique, ...rest } = opts;
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.02, flatShading: true, ...rest });
  if (!opts.unique) mats.set(key, m);
  return m;
}
const shadow = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
export function box(w, h, d, c, x = 0, y = 0, z = 0) { const m = shadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c))); m.position.set(x, y, z); return m; }
export function cone(r, h, c, x = 0, y = 0, z = 0, s = 7) { const m = shadow(new THREE.Mesh(new THREE.ConeGeometry(r, h, s), mat(c))); m.position.set(x, y, z); return m; }
export function cyl(rt, rb, h, c, x = 0, y = 0, z = 0, s = 10) { const m = shadow(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), mat(c))); m.position.set(x, y, z); return m; }
function rock(r, c, x, y, z) { const m = shadow(new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mat(c))); m.position.set(x, y, z); m.rotation.set(x, z, y); return m; }

export function tree(x, z, s = 1, c = PAL.forest) {
  const g = new THREE.Group();
  g.add(cyl(0.1 * s, 0.14 * s, 0.7 * s, 0x5A4030, 0, 0.35 * s, 0, 6));
  g.add(cone(0.7 * s, 1.3 * s, c, 0, 1.15 * s, 0, 7));
  g.add(cone(0.5 * s, 1.0 * s, c, 0, 1.7 * s, 0, 7));
  g.position.set(x, 0, z);
  g.rotation.y = x * 3.1 + z;
  return g;
}

function base(color = PAL.grass, r = 4.2) {
  const g = new THREE.Group();
  const top = shadow(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.02, 0.35, 48), mat(color)));
  top.position.y = -0.175;
  const soil = shadow(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 0.9, 0.9, 48), mat(0x6B5640)));
  soil.position.y = -0.8;
  g.add(top, soil);
  return g;
}

function boat(color, x, z, ry = 0) {
  const g = new THREE.Group();
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-0.9, 0); hullShape.lineTo(0.9, 0); hullShape.lineTo(1.2, 0.35); hullShape.lineTo(-1.1, 0.35); hullShape.closePath();
  const hull = shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(hullShape, { depth: 0.6, bevelEnabled: false }), mat(color)));
  hull.position.z = -0.3;
  g.add(hull);
  g.add(box(0.5, 0.35, 0.45, PAL.paper, -0.2, 0.52, 0));
  g.add(box(0.04, 0.8, 0.04, PAL.navy, 0.3, 0.75, 0));
  g.position.set(x, 0.02, z); g.rotation.y = ry; g.userData.boat = true;
  return g;
}

function house(x, z, wall, roof, s = 1) {
  const g = new THREE.Group();
  g.add(box(1.2 * s, 1 * s, 1 * s, wall, 0, 0.5 * s, 0));
  const r = cone(0.95 * s, 0.6 * s, roof, 0, 1.3 * s, 0, 4); r.rotation.y = Math.PI / 4; r.scale.z = 0.85; g.add(r);
  g.add(box(0.25 * s, 0.5 * s, 0.04, PAL.dark, 0, 0.25 * s, 0.51 * s));
  g.add(box(0.22 * s, 0.22 * s, 0.04, 0xDDEAF0, -0.35 * s, 0.6 * s, 0.51 * s));
  g.add(box(0.22 * s, 0.22 * s, 0.04, 0xDDEAF0, 0.35 * s, 0.6 * s, 0.51 * s));
  g.position.set(x, 0, z);
  return g;
}

// Cada hito devuelve { group, parts: [Group, Group, Group], water? }
export function buildHito(i) {
  const group = new THREE.Group();
  const parts = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
  let water = null;

  if (i === 0) { // Monte Verde
    group.add(base(PAL.grass));
    const estero = new THREE.Mesh(new THREE.CircleGeometry(1.4, 20), mat(PAL.seaLight, { unique: true, roughness: 0.3 }));
    estero.rotation.x = -Math.PI / 2; estero.position.set(2.2, 0.01, -1.4); estero.scale.set(1.3, 0.6, 1); group.add(estero);
    const hut = parts[0];
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3; hut.add(cyl(0.035, 0.035, 0.5, PAL.dark, Math.cos(a) * 0.18, 2.35, Math.sin(a) * 0.18, 5)); }
    hut.add(cone(1.55, 1.5, PAL.woodLight, 0, 1.45, 0, 9));
    hut.add(cyl(1.35, 1.45, 0.75, 0xA27850, 0, 0.375, 0, 9));
    hut.add(box(0.55, 0.65, 0.12, PAL.dark, 0, 0.33, 1.36));
    hut.position.set(-0.6, 0, 0.2);
    const fire = parts[1];
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; fire.add(rock(0.13, PAL.stone, 1.6 + Math.cos(a) * 0.38, 0.08, 1.5 + Math.sin(a) * 0.38)); }
    const flame = cone(0.22, 0.6, PAL.orange, 1.6, 0.35, 1.5, 5); flame.material = mat(PAL.orange, { emissive: 0xE0601F, emissiveIntensity: 0.9, unique: true }); flame.userData.flame = true; fire.add(flame);
    const l1 = box(0.7, 0.08, 0.08, PAL.wood, 1.6, 0.06, 1.5); l1.rotation.y = 0.6; fire.add(l1);
    [[-2.8, -1.3, 1.2], [-3.1, 0.7, 0.9], [-1.8, -2.6, 1.1], [0.4, -3.0, 0.95], [3.2, 0.9, 0.8], [2.9, 2.2, 0.7]].forEach(([x, z, s]) => parts[2].add(tree(x, z, s)));
  }

  if (i === 1) { // Hito Cero
    group.add(base(0x7E9468));
    const h = parts[0];
    h.add(box(1.6, 0.25, 1.1, PAL.stone, 0, 0.12, 0));
    h.add(box(0.85, 2.4, 0.45, PAL.paper, 0, 1.45, 0));
    h.add(box(0.95, 0.2, 0.55, PAL.orange, 0, 2.7, 0));
    h.add(box(0.6, 0.6, 0.05, PAL.navy, 0, 1.7, 0.24));
    h.position.set(-1.2, 0, 1.0);
    const r = parts[1];
    const road = box(1.3, 0.05, 7.6, PAL.asphalt, 1.0, 0.03, 0); r.add(road);
    for (let k = -3.4; k < 3.6; k += 0.9) r.add(box(0.07, 0.06, 0.45, 0xF3E3A0, 1.0, 0.06, k));
    r.add(box(0.35, 0.7, 0.05, 0xF3EEE2, 2.0, 0.6, 2.4)); r.add(cyl(0.03, 0.03, 0.6, PAL.stone, 2.0, 0.3, 2.4, 5));
    r.rotation.y = -0.15;
    [[-2.2, -2.2, 1.9, 2.6, 0x587A50], [-0.2, -3.0, 1.5, 2.0, 0x6E8C62], [2.9, -2.4, 1.4, 2.2, 0x4F6F4A], [-3.2, -0.3, 1.0, 1.4, 0x6E8C62]].forEach(([x, z, rr, hh, c]) => {
      parts[2].add(cone(rr, hh, c, x, hh / 2, z, 6));
      const snow = cone(rr * 0.35, hh * 0.35, PAL.paper, x, hh * 0.83, z, 6); parts[2].add(snow);
    });
  }

  if (i === 2) { // Isla Tenglo
    const sea = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.3, 0.3, 48, 1), mat(PAL.sea, { unique: true, roughness: 0.25, metalness: 0.1 }));
    sea.position.y = -0.15; sea.receiveShadow = true; group.add(sea); water = sea;
    const soil = shadow(new THREE.Mesh(new THREE.CylinderGeometry(4.3, 3.9, 0.9, 48), mat(0x24546A))); soil.position.y = -0.75; group.add(soil);
    const is = parts[0];
    const hill = shadow(new THREE.Mesh(new THREE.SphereGeometry(2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x8FB08A)));
    hill.scale.set(1.5, 0.75, 0.9); hill.position.set(-0.6, -0.05, -1); is.add(hill);
    is.add(tree(-1.9, -1.4, 0.6), tree(0.6, -1.7, 0.55), tree(-2.4, -0.4, 0.5));
    is.add(house(0.9, -0.2, 0xE9C9A0, PAL.rust, 0.5));
    parts[1].add(boat(PAL.orange, 2.0, 1.6, 0.4), boat(PAL.paper, 0.2, 2.3, -0.2), boat(PAL.teal, 2.6, -0.2, 1.2));
    const cr = parts[2];
    cr.add(box(0.12, 1.2, 0.12, PAL.paper, -0.6, 2.05, -1));
    cr.add(box(0.65, 0.12, 0.12, PAL.paper, -0.6, 2.35, -1));
  }

  if (i === 3) { // Casco histórico, catedral
    group.add(base(0x8F9A7A));
    const c = parts[0];
    c.add(box(3.2, 2.1, 2.4, 0xEFE7D6, 0, 1.05, -0.8));
    const roof = cone(2.25, 0.9, PAL.rust, 0, 2.55, -0.8, 4); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.78); c.add(roof);
    const ped = new THREE.Shape(); ped.moveTo(-1.75, 0); ped.lineTo(1.75, 0); ped.lineTo(0, 0.8); ped.closePath();
    const pm = shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(ped, { depth: 0.25, bevelEnabled: false }), mat(PAL.paper))); pm.position.set(0, 2.05, 0.55); c.add(pm);
    c.add(box(3.5, 0.22, 0.6, PAL.paper, 0, 1.95, 0.7));
    for (let k = 0; k < 6; k++) c.add(cyl(0.11, 0.13, 1.8, PAL.paper, -1.45 + k * 0.58, 0.95, 0.75, 10));
    c.add(box(3.6, 0.12, 1, PAL.stone, 0, 0.06, 0.8));
    c.add(box(0.55, 1.0, 0.05, PAL.wood, 0, 0.6, 0.42));
    const tower = new THREE.Group();
    tower.add(box(0.7, 1, 0.7, 0xEFE7D6, 0, 0.5, 0)); const tp = cone(0.55, 0.9, PAL.rust, 0, 1.45, 0, 4); tp.rotation.y = Math.PI / 4; tower.add(tp);
    tower.position.set(0, 2.8, -1.2); c.add(tower);
    const plaza = parts[1];
    plaza.add(box(5.2, 0.05, 1.8, 0xC9BFA8, 0, 0.03, 2.6));
    plaza.add(cyl(0.45, 0.5, 0.35, PAL.stone, 0, 0.2, 2.6, 12));
    const fw = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 12), mat(PAL.seaLight, { roughness: 0.2 })); fw.position.set(0, 0.38, 2.6); plaza.add(fw);
    [[-1.8, 2.5], [1.8, 2.5]].forEach(([x, z]) => { plaza.add(box(0.8, 0.08, 0.25, PAL.wood, x, 0.3, z)); plaza.add(box(0.06, 0.28, 0.2, PAL.dark, x - 0.3, 0.14, z), box(0.06, 0.28, 0.2, PAL.dark, x + 0.3, 0.14, z)); });
    [[-3.0, 1.6], [3.0, 1.6], [-3.1, -1.6], [3.1, -1.6], [-2.4, 3.2], [2.4, 3.2]].forEach(([x, z]) => parts[2].add(tree(x, z, 0.75, 0x4F7A4A)));
  }

  if (i === 4) { // Historia: puerto
    const sea = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.3, 0.3, 48, 1, false, Math.PI * 0.5, Math.PI), mat(PAL.sea, { unique: true, roughness: 0.25, metalness: 0.1 }));
    sea.position.y = -0.2; group.add(sea); water = sea;
    const land = shadow(new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.3, 0.35, 48, 1, false, -Math.PI * 0.5, Math.PI), mat(PAL.grass)));
    land.position.y = -0.175; group.add(land);
    const soil = shadow(new THREE.Mesh(new THREE.CylinderGeometry(4.3, 3.9, 0.9, 48), mat(0x6B5640))); soil.position.y = -0.8; group.add(soil);
    parts[0].add(boat(PAL.orange, 1.6, 1.4, 0.1), boat(0x5B8DB8, 2.4, -1.4, -0.3));
    const m = parts[1];
    m.add(box(0.8, 0.12, 3.2, PAL.wood, 0.9, 0.18, 0));
    for (let k = 0; k < 5; k++) { m.add(cyl(0.06, 0.06, 0.7, PAL.dark, 0.55, -0.05, -1.4 + k * 0.7, 6), cyl(0.06, 0.06, 0.7, PAL.dark, 1.25, -0.05, -1.4 + k * 0.7, 6)); }
    m.add(cyl(0.12, 0.14, 0.25, PAL.dark, 1.2, 0.36, 1.3, 8));
    const hs = parts[2];
    hs.add(house(-1.6, -1.8, 0xF3EEE2, PAL.navy), house(-2.6, 0.2, 0xE9C9A0, PAL.rust), house(-1.3, 1.9, 0xBCD3DC, PAL.teal), house(-0.8, 0.1, 0xD8B7A0, 0x7A3A2A, 0.8));
    hs.add(tree(-3.2, -1.8, 0.7), tree(-3.0, 2.0, 0.6));
  }

  parts.forEach((p, k) => { p.userData.part = k; group.add(p); });
  group.userData = { parts, water };
  return group;
}

export function animateHito(group, t) {
  group.traverse((o) => {
    if (o.userData.flame) { o.scale.y = 1 + Math.sin(t * 9) * 0.15; o.scale.x = o.scale.z = 1 + Math.sin(t * 7 + 1) * 0.08; }
  });
  const w = group.userData.water;
  if (w) w.position.y = -0.17 + Math.sin(t * 1.3) * 0.02;
  group.traverse((o) => { if (o.userData.boat) { o.rotation.z = Math.sin(t * 1.5 + o.position.x * 2) * 0.06; o.position.y = 0.02 + Math.sin(t * 1.2 + o.position.z) * 0.03; } });
}

// Resalta una de las tres partes del modelo
export function focusPart(group, k) {
  group.userData.parts.forEach((p, i) => p.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.userData.own) { o.material = o.material.clone(); o.userData.own = true; o.userData.baseEm = o.material.emissive.getHex(); o.userData.baseEi = o.material.emissiveIntensity; }
    const on = k == null || i === k;
    o.material.transparent = !on; o.material.opacity = on ? 1 : 0.35; o.material.depthWrite = on;
    o.material.emissive.setHex(on && k != null ? 0x3a1e08 : o.userData.baseEm);
    o.material.emissiveIntensity = on && k != null ? 0.35 : o.userData.baseEi;
  }));
}

export function lights(scene) {
  const hemi = new THREE.HemisphereLight(0xFFF4E6, 0x3E5A4A, 1.6);
  const sun = new THREE.DirectionalLight(0xFFE2C2, 2.6);
  sun.position.set(6, 10, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
  sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.02;
  scene.add(hemi, sun);
  return { hemi, sun };
}

// Bahía de Puerto Montt para la portada
export function buildBay() {
  const g = new THREE.Group();
  const seaGeo = new THREE.PlaneGeometry(80, 60, 70, 50);
  seaGeo.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(seaGeo, mat(PAL.sea, { unique: true, roughness: 0.35, metalness: 0.15 }));
  sea.receiveShadow = true; sea.position.set(0, 0, 8);
  const base = seaGeo.attributes.position.array.slice();
  g.add(sea);

  // costa con la ciudad (arriba en z negativo)
  const shore = shadow(new THREE.Mesh(new THREE.BoxGeometry(80, 1.4, 22), mat(PAL.grass2)));
  shore.position.set(0, 0.3, -15); g.add(shore);
  const beach = shadow(new THREE.Mesh(new THREE.BoxGeometry(80, 0.6, 1.6), mat(0xCDBE9C)));
  beach.position.set(0, 0.2, -3.6); g.add(beach);
  // costanera
  g.add(box(80, 0.08, 0.9, 0x55595E, 0, 1.03, -4.9));
  // cerros detrás
  const hills = [[-26, -22, 9, 6], [-12, -26, 11, 8], [4, -24, 10, 7], [18, -27, 12, 9], [32, -23, 9, 6]];
  hills.forEach(([x, z, r, h]) => { const m = cone(r, h, 0x587A50, x, h / 2 + 0.9, z, 7); m.scale.z = 0.6; g.add(m); });
  // volcán Calbuco al fondo, con nieve
  const vol = cone(10, 9, 0x6E7F8A, 34, 5.4, -34, 9); g.add(vol); g.add(cone(3.4, 3.1, PAL.paper, 34, 8.4, -34, 9));
  // ciudad
  const rand = (s) => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
  const wall = [0xF3EEE2, 0xE9C9A0, 0xBCD3DC, 0xD8B7A0, 0xE2D4B8, 0xC4D6C2];
  const roofs = [PAL.rust, PAL.navy, PAL.teal, 0x7A3A2A, 0x4A5866];
  for (let k = 0; k < 120; k++) {
    const x = -34 + rand(k) * 68, z = -6.5 - rand(k + 9) * 9;
    if (Math.abs(x + 2) < 2.6 && z > -11) continue; // plaza
    const h = 0.8 + rand(k + 3) * (z > -9 ? 1.6 : 1.0) + (Math.abs(x) < 8 ? rand(k + 5) * 2.4 : 0);
    const w = 0.9 + rand(k + 1) * 0.8;
    const b = box(w, h, w * 0.9, wall[k % wall.length], x, 1 + h / 2, z); g.add(b);
    if (h < 2.2) { const r = cone(w * 0.78, 0.5, roofs[k % roofs.length], x, 1 + h + 0.25, z, 4); r.rotation.y = Math.PI / 4; g.add(r); }
  }
  for (let k = 0; k < 40; k++) g.add(tree(-36 + rand(k + 50) * 72, -14 - rand(k + 70) * 6, 0.8 + rand(k) * 0.4, 0x4F7A4A));
  g.children.slice(-40).forEach((t) => (t.position.y = 1));
  // catedral en la plaza
  const cat = buildHito(3).userData.parts[0].clone(); cat.scale.setScalar(0.45); cat.position.set(-2, 1, -9.5); g.add(cat);
  // muelle y lanchas
  g.add(box(1, 0.2, 5, PAL.wood, 9, 0.35, -1.5));
  g.add(boat(PAL.orange, 10.5, 0.2, 0.2), boat(PAL.paper, 6.6, 1.6, -0.5), boat(PAL.teal, 3, 6, 1.1), boat(0x5B8DB8, -9, 3.5, 0.8));
  // Isla Tenglo
  const isl = shadow(new THREE.Mesh(new THREE.SphereGeometry(5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x7FA678)));
  isl.scale.set(2.6, 0.45, 0.7); isl.position.set(-6, -0.3, 9); g.add(isl);
  for (let k = 0; k < 14; k++) g.add(tree(-16 + k * 1.5, 9 + Math.sin(k) * 1.2, 0.55, 0x4F7A4A));
  g.children.slice(-14).forEach((t, k) => (t.position.y = 1.3 - Math.abs(k - 7) * 0.17));
  g.add(box(0.12, 1.0, 0.12, PAL.paper, -6, 2.6, 9.2), box(0.55, 0.12, 0.12, PAL.paper, -6, 2.85, 9.2));
  // Hito cero, a la derecha
  g.add(box(0.5, 1.6, 0.3, PAL.paper, 24, 1.8, -5.4), box(0.58, 0.14, 0.36, PAL.orange, 24, 2.65, -5.4));
  g.add(box(1, 0.06, 18, PAL.asphalt, 26, 1.03, -14));

  g.userData.tick = (t) => {
    const p = seaGeo.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const x = base[v * 3], z = base[v * 3 + 2];
      p.array[v * 3 + 1] = Math.sin(x * 0.35 + t * 0.9) * 0.12 + Math.cos(z * 0.45 + t * 0.7) * 0.1;
    }
    p.needsUpdate = true; seaGeo.computeVertexNormals();
  };
  // puntos de los hitos en la escena, para las etiquetas
  g.userData.anchors = [
    new THREE.Vector3(-22, 3.2, -10),  // Monte Verde (hacia el oeste)
    new THREE.Vector3(24, 4.2, -5.4),  // Hito Cero
    new THREE.Vector3(-6, 4.4, 9.2),   // Tenglo
    new THREE.Vector3(-2, 5.2, -9.5),  // Casco
    new THREE.Vector3(9, 2.6, -1.5)    // Puerto
  ];
  return g;
}
