// Ночная зимняя Москва из low-poly: дома, фонари, снег и ориентиры.
import { THREE, C, facets, box, lambert, basic, ps2, canvasTexture, glow, rng } from './core.js';

let windowTextures;
function windows() {
  windowTextures ||= [0, 1, 2, 3].map((seed) => {
    const rand = rng(31 + seed);
    const tones = ['#ffcf5a', '#ffb23e', '#ffe9a8', '#9fd8ff'];
    return canvasTexture(64, 128, (g) => {
      g.fillStyle = ['#232650', '#1f2247', '#2a2555', '#1c2a4f'][seed];
      g.fillRect(0, 0, 64, 128);
      for (let y = 6; y < 122; y += 12) {
        for (let x = 6; x < 60; x += 11) {
          const lit = rand() > 0.62;
          g.fillStyle = lit ? tones[Math.floor(rand() * tones.length)] : '#14163a';
          g.fillRect(x, y, 6, 7);
        }
      }
    }, { repeat: true });
  });
  return windowTextures;
}

export function building(w, h, d, seed = 0) {
  const tex = windows()[seed % 4].clone();
  tex.needsUpdate = true;
  tex.repeat.set(Math.max(1, Math.round(w / 2.2)), Math.max(1, Math.round(h / 4.4)));
  const side = ps2(new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: '#7a7a7a', flatShading: true }));
  const roof = lambert('#2b2e5c');
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, roof, roof, side, side]);
  body.position.y = h / 2;
  g.add(body);
  g.add(box(w + 0.2, 0.18, d + 0.2, lambert('#dfe4ff'), 0, h + 0.08, 0));
  return g;
}

function cone(r, h, color, segments = 8, y = 0) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, segments), lambert(color));
  m.position.y = y + h / 2;
  return m;
}

function cyl(rTop, rBottom, h, color, segments = 8, y = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, segments), lambert(color));
  m.position.y = y + h / 2;
  return m;
}

function star(color, size, y) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(size), basic(color));
  g.add(m);
  const halo = glow(color, size * 6, 0.7);
  g.add(halo);
  g.position.y = y;
  return g;
}

/** Сталинская высотка: ступенчатый силуэт со шпилем. */
export function vysotka() {
  const g = new THREE.Group();
  const lit = (w, h, d, x, y, seed) => {
    const b = building(w, h, d, seed);
    b.position.set(x, y, 0);
    g.add(b);
  };
  lit(5.4, 7, 4, 0, 0, 1);
  lit(3.2, 5, 3.4, -4.3, 0, 2);
  lit(3.2, 5, 3.4, 4.3, 0, 2);
  lit(1.6, 6.8, 2.2, -4.6, 0, 3);
  lit(1.6, 6.8, 2.2, 4.6, 0, 3);
  lit(3.8, 5, 3.2, 0, 7, 0);
  lit(2.6, 3.6, 2.4, 0, 12, 1);
  lit(1.6, 2.2, 1.6, 0, 15.6, 2);
  for (const [x, y] of [[-4.6, 6.8], [4.6, 6.8], [-1.6, 12], [1.6, 12], [-2.4, 7], [2.4, 7]]) {
    const c = cone(0.35, 1.6, '#c9b27a', 6, y);
    c.position.x = x;
    g.add(c);
  }
  g.add(cone(0.75, 3, '#d9c48a', 8, 17.8));
  g.add(cyl(0.07, 0.12, 2, '#d9c48a', 6, 20.4));
  g.add(star('#ffd34d', 0.34, 22.7));
  return g;
}

function clockTexture() {
  return canvasTexture(64, 64, (g) => {
    g.fillStyle = '#12133a';
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = '#ffd97a';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(32, 32, 26, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(32, 32);
    g.lineTo(32, 12);
    g.moveTo(32, 32);
    g.lineTo(46, 32);
    g.stroke();
  });
}

/** Спасская башня с курантами и красной звездой. */
export function spasskaya() {
  const g = new THREE.Group();
  g.add(box(3.6, 8, 3.6, lambert(C.brick), 0, 4, 0));
  g.add(box(3.9, 0.4, 3.9, lambert(C.white), 0, 8.1, 0));
  g.add(box(2.9, 3, 2.9, lambert('#c2463a'), 0, 9.8, 0));
  const face = ps2(new THREE.MeshBasicMaterial({ map: clockTexture() }));
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.9, 12), face);
  clock.position.set(0, 9.8, 1.47);
  g.add(clock);
  for (const [x, z] of [[-1.5, 1.5], [1.5, 1.5], [-1.5, -1.5], [1.5, -1.5]]) {
    const s = cone(0.25, 1.4, C.white, 4, 11.3);
    s.position.x = x;
    s.position.z = z;
    g.add(s);
  }
  g.add(cyl(1.1, 1.25, 2, C.white, 8, 11.3));
  g.add(cyl(0.95, 1.0, 0.9, C.brick, 8, 13.3));
  g.add(cone(1.35, 4.6, C.green, 8, 14.2));
  g.add(star('#ff3b3b', 0.45, 19.4));
  return g;
}

export function kremlinWall(length = 26) {
  const g = new THREE.Group();
  g.add(box(length, 3, 1.2, lambert('#8f2c26'), 0, 1.5, 0));
  const merlon = lambert('#a8332a');
  const count = Math.floor(length / 1.1);
  for (let i = 0; i < count; i++) {
    const x = -length / 2 + 0.55 + i * 1.1;
    g.add(box(0.28, 0.8, 1.2, merlon, x - 0.18, 3.4, 0));
    g.add(box(0.28, 0.8, 1.2, merlon, x + 0.18, 3.4, 0));
  }
  return g;
}

function onion(r, colorA, colorB) {
  const profile = [[0.55, 0], [0.9, 0.25], [1.05, 0.65], [0.95, 1.05], [0.6, 1.45], [0.25, 1.8], [0.02, 2.2]];
  const seg = 10;
  const f = facets(5, 0.05);
  const pt = (i, k) => {
    const [pr, py] = profile[i];
    const a = (k / seg) * Math.PI * 2 + i * 0.28;
    return [Math.cos(a) * pr * r, py * r, Math.sin(a) * pr * r];
  };
  for (let i = 0; i < profile.length - 1; i++) {
    for (let k = 0; k < seg; k++) {
      f.quad(pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), pt(i + 1, k), k % 2 ? colorA : colorB);
    }
  }
  return f.mesh();
}

/** Храм Василия Блаженного: центральный шатёр и пёстрые луковки. */
export function stBasil() {
  const g = new THREE.Group();
  g.add(box(9, 2.2, 5, lambert('#9c3a2e'), 0, 1.1, 0));
  g.add(box(9.3, 0.3, 5.3, lambert(C.white), 0, 2.3, 0));
  g.add(cyl(1.5, 1.7, 5, '#b4483a', 8, 2.3));
  g.add(cone(1.6, 5, '#2e8a62', 8, 7.3));
  const top = onion(0.6, '#ffc21a', '#e99a00');
  top.position.y = 12.1;
  g.add(top);
  const domes = [
    [-3.4, 1.2, 4.2, 1.15, C.red, C.white],
    [3.4, 1.2, 4.2, 1.15, C.blue, C.white],
    [-1.9, 1.9, 5.3, 0.95, C.green, '#ffc21a'],
    [2.0, 1.9, 5.0, 0.95, '#ffc21a', C.red],
    [-3.9, -1.6, 5.6, 0.9, C.green, C.white],
    [3.9, -1.6, 5.4, 0.9, C.red, '#2e8a62'],
  ];
  for (const [x, z, h, r, a, b] of domes) {
    const tower = cyl(r * 0.55, r * 0.7, h, '#c0574a', 8, 0);
    tower.position.x = x;
    tower.position.z = z;
    g.add(tower);
    const ring = cyl(r * 0.75, r * 0.6, 0.35, C.white, 8, h);
    ring.position.x = x;
    ring.position.z = z;
    g.add(ring);
    const d = onion(r, a, b);
    d.position.set(x, h + 0.3, z);
    g.add(d);
    const pin = cyl(0.03, 0.03, 0.7, '#ffd34d', 4, h + 0.3 + r * 2.15);
    pin.position.x = x;
    pin.position.z = z;
    g.add(pin);
  }
  return g;
}

/** Останкинская телебашня. */
export function ostankino() {
  const g = new THREE.Group();
  g.add(cyl(0.45, 2.2, 9, '#5a5f8c', 8, 0));
  g.add(cyl(0.35, 0.45, 12, '#676c99', 8, 9));
  g.add(cyl(1.4, 0.9, 1.3, '#8d92bd', 10, 17));
  g.add(cyl(0.7, 1.2, 0.6, '#676c99', 10, 18.3));
  g.add(cyl(0.12, 0.3, 8, '#8d92bd', 6, 21));
  for (const y of [13, 18, 24, 29]) g.add(star('#ff4040', 0.16, y));
  return g;
}

function twisted(w, h, d, twist, color, lit) {
  const geo = new THREE.BoxGeometry(w, h, d, 1, 14, 1).toNonIndexed();
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + h / 2;
    const a = (y / h) * twist;
    const x = p.getX(i);
    const z = p.getZ(i);
    p.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a));
  }
  geo.computeVertexNormals();
  const tex = canvasTexture(32, 128, (g) => {
    const rand = rng(Math.round(h * 13));
    g.fillStyle = color;
    g.fillRect(0, 0, 32, 128);
    for (let y = 3; y < 128; y += 6) {
      g.fillStyle = rand() > 0.55 ? lit : 'rgba(255,255,255,0.14)';
      g.fillRect(2, y, 28, 2);
    }
  });
  return new THREE.Mesh(geo, ps2(new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: '#6a6a6a', flatShading: true })));
}

/** Башни Москва-Сити, одна скрученная. */
export function moscowCity() {
  const g = new THREE.Group();
  const a = twisted(2.6, 18, 2.6, 1.5, '#1d3a78', '#9fe6ff');
  g.add(a);
  const b = twisted(2.4, 22, 2.2, 0, '#2a2f66', '#ffd27a');
  b.position.set(3.4, 0, -1);
  g.add(b);
  const c = twisted(2.8, 14, 2.4, -0.35, '#213060', '#bfeaff');
  c.position.set(-3.5, 0, -0.5);
  g.add(c);
  const d = twisted(1.8, 25, 1.8, 0.2, '#243b70', '#ffb0a0');
  d.position.set(6.2, 0, 0.5);
  g.add(d);
  return g;
}

export function lamp() {
  const g = new THREE.Group();
  const metal = lambert('#3a3e66');
  g.add(box(0.14, 3.6, 0.14, metal, 0, 1.8, 0));
  g.add(box(0.12, 0.12, 1.1, metal, 0, 3.6, 0.5));
  g.add(box(0.46, 0.14, 0.34, basic('#ffd97a'), 0, 3.52, 1.05));
  const halo = glow('#ffbe4a', 2.4, 0.55);
  halo.position.set(0, 3.45, 1.1);
  g.add(halo);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffb23e', transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.5, 8, 1, true), beamMat);
  beam.position.set(0, 1.75, 1.05);
  g.add(beam);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.5, 8), new THREE.MeshBasicMaterial({ color: '#ffb23e', transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.045, 1.05);
  g.add(pool);
  return g;
}

export function fir(scale = 1) {
  const g = new THREE.Group();
  g.add(cyl(0.12, 0.16, 0.5, '#4a2f25', 5, 0));
  for (let i = 0; i < 3; i++) {
    g.add(cone(0.95 - i * 0.24, 0.95, '#1f5c50', 6, 0.4 + i * 0.5));
    g.add(cone(0.5 - i * 0.12, 0.28, '#dfe6ff', 6, 1.08 + i * 0.5));
  }
  g.scale.setScalar(scale);
  return g;
}

export function snowPile(rand, scale = 1) {
  const geo = new THREE.IcosahedronGeometry(0.5, 0);
  const m = new THREE.Mesh(geo, lambert('#cdd5ff'));
  m.scale.set((0.8 + rand() * 1.4) * scale, (0.25 + rand() * 0.3) * scale, (0.5 + rand() * 0.5) * scale);
  m.rotation.y = rand() * Math.PI;
  return m;
}

export function snowfall(count, area) {
  const rand = rng(99);
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (rand() - 0.5) * area.x;
    pos[i * 3 + 1] = rand() * area.y;
    pos[i * 3 + 2] = (rand() - 0.5) * area.z + area.cz;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#f1f4ff', size: 0.06, transparent: true, opacity: 0.85, depthWrite: false }));
  points.userData.fall = (dt, t, drift = 0) => {
    for (let i = 0; i < count; i++) {
      let y = pos[i * 3 + 1] - dt * (0.8 + (i % 5) * 0.18);
      let x = pos[i * 3] - dt * drift + Math.sin(t + i) * dt * 0.25;
      if (y < 0) y += area.y;
      if (x < -area.x / 2) x += area.x;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return points;
}

export function moscowSkyline() {
  const g = new THREE.Group();
  const place = (obj, x, z, s = 1) => {
    obj.position.set(x, 0, z);
    obj.scale.setScalar(s);
    g.add(obj);
    return obj;
  };
  // Расстановка рассчитана под камеру главной: высотка стоит над машиной.
  place(vysotka(), -23, -48, 0.76);
  place(spasskaya(), -8, -31, 0.7);
  place(kremlinWall(18), -18, -31, 0.7);
  place(stBasil(), -34, -42, 0.9);
  place(ostankino(), -55, -55, 0.95);
  place(moscowCity(), 30, -48, 0.9);
  const rand = rng(5);
  for (let i = 0; i < 46; i++) {
    const x = -66 + i * 2.9 + rand() * 1.4;
    const h = 2.5 + rand() * 6;
    const b = building(2 + rand() * 1.6, h, 2.5, i);
    b.position.set(x, 0, -52 - rand() * 10);
    g.add(b);
  }
  return g;
}

export function lights(scene) {
  scene.add(new THREE.HemisphereLight('#8c9bff', '#3b2414', 1.25));
  const key = new THREE.DirectionalLight('#ffe2b8', 2.1);
  key.position.set(6, 8, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#6fb6ff', 1.3);
  rim.position.set(-8, 5, -4);
  scene.add(rim);
}
