// Low-poly такси шести типов кузова. Ось X — вперёд, Y — вверх.
import { THREE, C, facets, box, lambert, basic, ps2, canvasTexture, glow } from './core.js';
import { VARIANTS, shapeFor } from './variants.js';

// low: [x, низ, верх, полуширина] вдоль кузова; cab: задняя и передняя стойки остекления.
const BODIES = {
  sedan: {
    low: [[-2.22, 0.5, 0.9, 0.74], [-2.08, 0.32, 1.02, 0.86], [-1.25, 0.3, 1.05, 0.92], [0.95, 0.3, 1.0, 0.92], [1.85, 0.3, 0.9, 0.88], [2.2, 0.42, 0.76, 0.76]],
    cab: { r0: -1.5, r1: -0.92, f1: 0.3, f0: 1.02, roof: 1.55, posts: [-0.25] },
    wheels: { r: 0.4, front: 1.38, rear: -1.38 },
  },
  crossover: {
    low: [[-2.14, 0.56, 1.08, 0.8], [-2.0, 0.4, 1.2, 0.92], [-1.25, 0.4, 1.2, 0.97], [1.0, 0.4, 1.14, 0.97], [1.85, 0.4, 1.04, 0.93], [2.12, 0.52, 0.9, 0.8]],
    cab: { r0: -2.04, r1: -1.72, f1: 0.34, f0: 1.04, roof: 1.84, posts: [-1.1, -0.2] },
    wheels: { r: 0.46, front: 1.36, rear: -1.36 },
  },
  wagon: {
    low: [[-2.22, 0.5, 0.94, 0.76], [-2.1, 0.32, 1.04, 0.86], [-1.25, 0.3, 1.04, 0.92], [0.95, 0.3, 1.0, 0.92], [1.85, 0.3, 0.9, 0.88], [2.2, 0.42, 0.76, 0.76]],
    cab: { r0: -2.14, r1: -1.9, f1: 0.3, f0: 1.02, roof: 1.6, posts: [-1.2, -0.25] },
    wheels: { r: 0.4, front: 1.38, rear: -1.38 },
  },
  hatchback: {
    low: [[-1.86, 0.5, 0.96, 0.74], [-1.74, 0.32, 1.06, 0.86], [-1.0, 0.3, 1.06, 0.9], [0.9, 0.3, 1.0, 0.9], [1.6, 0.3, 0.9, 0.86], [1.92, 0.42, 0.74, 0.72]],
    cab: { r0: -1.76, r1: -1.34, f1: 0.2, f0: 0.98, roof: 1.62, posts: [-0.45] },
    wheels: { r: 0.39, front: 1.18, rear: -1.14 },
  },
  van: {
    low: [[-2.42, 0.5, 1.2, 0.9], [-2.3, 0.4, 1.24, 0.98], [-1.2, 0.4, 1.24, 1.0], [1.5, 0.4, 1.2, 1.0], [2.14, 0.42, 1.02, 0.96], [2.34, 0.54, 0.84, 0.86]],
    cab: { r0: -2.4, r1: -2.3, f1: 1.34, f0: 1.98, roof: 2.34, posts: [-1.15, 0.2] },
    wheels: { r: 0.44, front: 1.55, rear: -1.6 },
  },
  electric: {
    low: [[-2.16, 0.56, 0.98, 0.8], [-1.96, 0.38, 1.12, 0.93], [-1.2, 0.36, 1.14, 0.97], [0.9, 0.36, 1.08, 0.97], [1.85, 0.36, 0.92, 0.92], [2.18, 0.46, 0.72, 0.78]],
    cab: { r0: -1.9, r1: -1.0, f1: 0.25, f0: 1.14, roof: 1.68, posts: [-0.35] },
    wheels: { r: 0.45, front: 1.42, rear: -1.4 },
  },
};

export const BODY_TYPES = Object.keys(BODIES);

let checkerTex;
export function checkerTexture() {
  checkerTex ||= canvasTexture(128, 16, (g) => {
    for (let i = 0; i < 16; i++) {
      for (let j = 0; j < 2; j++) {
        g.fillStyle = (i + j) % 2 ? '#141526' : '#f4f1e8';
        g.fillRect(i * 8, j * 8, 8, 8);
      }
    }
  });
  return checkerTex;
}

function signTexture() {
  return canvasTexture(128, 48, (g, w, h) => {
    g.fillStyle = '#ffe27a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#141526';
    g.font = '800 30px Unbounded, Arial Black, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('ТАКСИ', w / 2, h / 2 + 2);
  });
}

function loft(f, rings, color, closed = true) {
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i];
    const b = rings[i + 1];
    const n = closed ? a.length : a.length - 1;
    for (let k = 0; k < n; k++) {
      const k2 = (k + 1) % a.length;
      f.quad(a[k], b[k], b[k2], a[k2], typeof color === 'function' ? color(i, k) : color);
    }
  }
}

function cap(f, ring, color) {
  const c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length, s[2] + p[2] / ring.length], [0, 0, 0]);
  for (let k = 0; k < ring.length; k++) f.tri(c, ring[k], ring[(k + 1) % ring.length], color);
}

function beam(from, to, thick, material) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(thick, a.distanceTo(b), thick), material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  return mesh;
}

function wheel(r) {
  const g = new THREE.Group();
  const spin = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.3, 10), lambert('#15162a'));
  tire.rotation.x = Math.PI / 2;
  spin.add(tire);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.33, 8), lambert('#c9cde0'));
  hub.rotation.x = Math.PI / 2;
  spin.add(hub);
  const spokeMat = lambert('#54597a');
  for (let i = 0; i < 3; i++) {
    const s = box(r * 0.14, r * 1.06, 0.35, spokeMat);
    s.rotation.z = (i / 3) * Math.PI;
    spin.add(s);
  }
  g.add(spin);
  g.userData.spin = spin;
  g.userData.r = r;
  return g;
}

export function buildCar(type = 'sedan', { paint = C.yellow, model = '' } = {}) {
  const v = VARIANTS[model];
  const def = shapeFor(BODIES[type] || BODIES.sedan, v);
  const car = new THREE.Group();
  const f = facets(11 + type.length);
  const paintLow = new THREE.Color(paint).multiplyScalar(0.72).getStyle();
  const electric = v ? Boolean(v.ice) : type === 'electric';
  const lampStyle = v?.lamp ?? (electric ? 'slim' : 'square');
  const grille = v?.grille ?? (electric ? 'none' : 'bars');

  const rings = def.low.map(([x, yb, yt, w]) => [
    [x, yb, -w * 0.84], [x, yb + 0.2, -w], [x, yt - 0.12, -w * 0.99], [x, yt, -w * 0.86], [x, yt + 0.03, 0],
    [x, yt, w * 0.86], [x, yt - 0.12, w * 0.99], [x, yb + 0.2, w], [x, yb, w * 0.84], [x, yb - 0.01, 0],
  ]);
  loft(f, rings, (i, k) => (k === 0 || k >= 7 ? '#24253c' : k === 1 || k === 6 ? paint : k === 2 || k === 5 ? paintLow : paint));
  cap(f, rings[0], paint);
  cap(f, rings[rings.length - 1], paint);

  // Остекление и крыша.
  const { r0, r1, f1, f0, roof, posts } = def.cab;
  const beltAt = (x) => {
    const l = def.low;
    for (let i = 0; i < l.length - 1; i++) {
      if (x >= l[i][0] && x <= l[i + 1][0]) {
        const t = (x - l[i][0]) / (l[i + 1][0] - l[i][0]);
        return [l[i][2] + (l[i + 1][2] - l[i][2]) * t, l[i][3] + (l[i + 1][3] - l[i][3]) * t];
      }
    }
    return [l[0][2], l[0][3]];
  };
  const wr = def.low[2][3] * 0.76;
  const ringAt = (x, top) => {
    const [belt, w] = beltAt(x);
    const bw = w * 0.88;
    const y = top ? roof : belt + 0.01;
    const tw = top ? wr : bw;
    return [[x, belt, -bw], [x, y, -tw], [x, y + 0.05, 0], [x, y, tw], [x, belt, bw]];
  };
  const cabRings = [ringAt(r0, false), ringAt(r1, true), ringAt(f1, true), ringAt(f0, false)];
  loft(f, cabRings, (i, k) => (i === 1 && (k === 1 || k === 2) ? (v?.blackRoof ? '#1d1e33' : paint) : C.glass), false);
  car.add(f.mesh());

  // Блик на лобовом стекле.
  const shine = facets(3, 0);
  const [, a1, a2] = cabRings[2];
  const [, b1, b2] = cabRings[3];
  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t + 0.012, p[1] + (q[1] - p[1]) * t + 0.012, p[2] + (q[2] - p[2]) * t];
  shine.quad(lerp(a1, b1, 0.1), lerp(a2, b2, 0.45), lerp(a2, b2, 0.62), lerp(a1, b1, 0.24), '#7e9ae0');
  car.add(shine.mesh());

  const paintMat = lambert(v?.blackRoof ? '#1d1e33' : paint);
  for (const side of [1, 4]) {
    const s = side === 1 ? 0 : 4;
    const t = side === 1 ? 1 : 3;
    car.add(beam(cabRings[0][s], cabRings[1][t], 0.09, paintMat));
    car.add(beam(cabRings[1][t], cabRings[2][t], 0.08, paintMat));
    car.add(beam(cabRings[2][t], cabRings[3][s], 0.08, paintMat));
    for (const px of posts) {
      const low = ringAt(px, false)[s];
      const high = ringAt(px, true)[t];
      car.add(beam(low, high, 0.09, lambert('#1d1e33')));
    }
  }

  const [nose, noseW] = [def.low[def.low.length - 1][0], def.low[def.low.length - 1][3]];
  const [tail, tailW] = [def.low[0][0], def.low[0][3]];
  const noseTop = def.low[def.low.length - 1][2];
  const tailTop = def.low[0][2];
  const lampF = basic(electric ? C.ice : '#fff3c4');
  const lampR = basic('#ff3b2f');
  for (const side of [-1, 1]) {
    const lz = side * (noseW - 0.26);
    if (lampStyle === 'slim') car.add(box(0.08, 0.07, 0.56, lampF, nose + 0.02, noseTop - 0.08, side * (noseW - 0.32)));
    else if (lampStyle === 'split') {
      car.add(box(0.08, 0.05, 0.4, lampF, nose + 0.02, noseTop - 0.04, lz));
      car.add(box(0.08, 0.13, 0.22, lampF, nose + 0.02, noseTop - 0.24, side * (noseW - 0.16)));
    } else if (lampStyle === 'round') {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 8), lampF);
      lamp.rotation.z = Math.PI / 2;
      lamp.position.set(nose + 0.02, noseTop - 0.12, lz);
      car.add(lamp);
    } else car.add(box(0.08, 0.17, 0.36, lampF, nose + 0.02, noseTop - 0.1, lz));
    car.add(box(0.06, 0.13, 0.34, lampR, tail - 0.02, tailTop - 0.14, side * (tailW - 0.2)));
    car.add(box(0.05, 0.1, 0.14, basic(C.orange), nose + 0.02, noseTop - 0.1, side * (noseW - 0.02)));
    const g1 = glow('#ffe7a0', 0.9, 0.5);
    g1.position.set(nose + 0.15, noseTop - 0.1, side * (noseW - 0.26));
    car.add(g1);
    const g2 = glow('#ff4433', 0.6, 0.5);
    g2.position.set(tail - 0.15, tailTop - 0.14, side * (tailW - 0.2));
    car.add(g2);
    // Зеркала.
    const [belt, w] = beltAt(f0 - 0.12);
    car.add(box(0.16, 0.14, 0.24, lambert('#1d1e33'), f0 - 0.1, belt + 0.1, side * (w * 0.92 + 0.14)));
  }
  const grilleMat = lambert('#14152a');
  if (grille === 'bars') {
    for (let i = 0; i < 3; i++) car.add(box(0.04, 0.035, noseW * 0.8, grilleMat, nose + 0.03, noseTop - 0.2 - i * 0.065, 0));
  } else if (grille === 'mesh') {
    car.add(box(0.04, 0.3, noseW * 1.0, grilleMat, nose + 0.03, noseTop - 0.24, 0));
    for (let i = -2; i <= 2; i++) car.add(box(0.05, 0.3, 0.035, lambert('#c9cde0'), nose + 0.04, noseTop - 0.24, i * noseW * 0.2));
  } else if (grille === 'wide') {
    car.add(box(0.04, 0.24, noseW * 1.45, grilleMat, nose + 0.03, noseTop - 0.22, 0));
    car.add(box(0.05, 0.04, noseW * 1.45, lambert('#c9cde0'), nose + 0.04, noseTop - 0.1, 0));
  } else if (grille === 'x') {
    for (const tilt of [-0.55, 0.55]) {
      const bar = box(0.05, 0.05, noseW * 1.2, lambert('#c9cde0'), nose + 0.04, noseTop - 0.2, 0);
      bar.rotation.x = tilt * 0.4;
      car.add(bar);
    }
  }
  if (electric) car.add(box(0.04, 0.045, noseW * 1.3, basic(C.ice), nose + 0.03, noseTop - 0.03, 0));
  if (v?.lightbar) car.add(box(0.05, 0.07, tailW * 1.7, basic('#ff3b2f'), tail - 0.03, tailTop - 0.14, 0));
  if (v?.chrome) {
    // Только по дверям и под самой низкой точкой подоконной линии: над капотом полоска повисала бы в воздухе.
    const chromeY = Math.min(beltAt(r0)[0], beltAt(f0)[0], def.low[2][2]) - 0.07;
    for (const side of [-1, 1]) car.add(box(f0 - r0, 0.035, 0.02, basic('#dfe4ff'), (r0 + f0) / 2, chromeY, side * (def.low[2][3] + 0.015)));
  }
  if (v?.spoiler) car.add(box(0.42, 0.07, wr * 1.9, lambert('#14152a'), r1 - 0.14, roof + 0.02, 0));
  if (v?.clad) {
    const clad = lambert('#1a1b30');
    for (const side of [-1, 1]) car.add(box((nose - tail) * 0.9, 0.24, 0.05, clad, (nose + tail) / 2, def.low[2][1] + 0.1, side * (def.low[2][3] + 0.02)));
  }
  if (v?.rails) {
    const rail = lambert('#14152a');
    for (const side of [-1, 1]) car.add(box((f1 - r1) * 0.92, 0.07, 0.07, rail, (r1 + f1) / 2, roof + 0.11, side * wr * 0.86));
  }
  if (v?.spare) {
    const spare = new THREE.Mesh(new THREE.TorusGeometry(def.wheels.r * 0.75, def.wheels.r * 0.3, 6, 10), lambert('#15162a'));
    spare.rotation.y = Math.PI / 2;
    spare.position.set(tail - 0.16, tailTop - 0.05, 0);
    car.add(spare);
  }
  if (v?.cargo) {
    // Глухие борта грузового фургона повторяют наклон стёкол.
    const split = f1 - 0.95;
    const panels = facets(5, 0);
    const [belt, w] = beltAt((split + r1) / 2);
    for (const side of [-1, 1]) {
      const zb = side * (w * 0.88 + 0.015);
      const zt = side * (wr + 0.015);
      const q = [[r0, belt + 0.02, zb], [split, belt + 0.02, zb], [split, roof - 0.01, zt], [r1, roof - 0.01, zt]];
      panels.quad(...(side > 0 ? q : [...q].reverse()), paint);
    }
    const mesh = panels.mesh();
    mesh.material.side = THREE.DoubleSide;
    car.add(mesh);
  }
  if (v?.tank === 'roof') {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, (f1 - r1) * 0.55, 8), lambert('#d9dcee'));
    tank.rotation.z = Math.PI / 2;
    tank.position.set(r1 + (f1 - r1) * 0.32, roof + 0.26, 0);
    car.add(tank);
  } else if (v?.tank === 'rear') {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, tailW * 1.6, 8), lambert('#d9dcee'));
    tank.rotation.x = Math.PI / 2;
    tank.position.set(tail - 0.2, def.low[0][1] + 0.34, 0);
    car.add(tank);
  }
  const bumper = lambert('#24253c');
  car.add(box(0.14, 0.17, noseW * 2 - 0.06, bumper, nose - 0.01, def.low[def.low.length - 1][1] + 0.02, 0));
  car.add(box(0.14, 0.17, tailW * 2 - 0.06, bumper, tail + 0.01, def.low[0][1] + 0.02, 0));
  car.add(box(0.03, 0.12, 0.5, basic('#e8eaf2'), nose + 0.075, def.low[def.low.length - 1][1] + 0.05, 0));

  // Шашечки на борту.
  const tex = checkerTexture().clone();
  tex.needsUpdate = true;
  const stripeMat = ps2(new THREE.MeshLambertMaterial({ map: tex }));
  const midW = def.low[2][3];
  const stripeY = def.low[2][1] + 0.42;
  const len = def.wheels.front - def.wheels.rear - def.wheels.r * 2.4;
  const stripeX = (def.wheels.front + def.wheels.rear) / 2;
  for (const side of [-1, 1]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(len, len / 8), stripeMat);
    s.position.set(stripeX, stripeY, side * (midW + 0.012));
    if (side < 0) s.rotation.y = Math.PI;
    car.add(s);
  }

  // Фонарь «ТАКСИ».
  const signFace = ps2(new THREE.MeshBasicMaterial({ map: signTexture() }));
  const signSide = basic('#ffc21a');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.7), [signFace, signFace, signSide, signSide, signSide, signSide]);
  const signX = (r1 + f1) / 2;
  sign.position.set(signX, roof + 0.19, 0);
  car.add(sign);
  car.add(box(0.36, 0.05, 0.76, lambert('#14152a'), signX, roof + 0.065, 0));
  const signGlow = glow('#ffd34d', 1.7, 0.45);
  signGlow.position.copy(sign.position);
  car.add(signGlow);

  const wheels = [];
  const arch = lambert('#10111f', { side: THREE.DoubleSide });
  for (const x of [def.wheels.front, def.wheels.rear]) {
    for (const side of [-1, 1]) {
      const r = def.wheels.r;
      const half = new THREE.Mesh(new THREE.RingGeometry(r * 0.95, r * 1.2, 8, 1, 0, Math.PI), arch);
      half.position.set(x, r, side * (midW + 0.022));
      car.add(half);
      const w = wheel(r);
      w.position.set(x, r, side * (midW - 0.1));
      car.add(w);
      wheels.push(w);
    }
  }

  // Тень-пятно под машиной.
  const shadowTex = canvasTexture(64, 64, (g) => {
    const grad = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    grad.addColorStop(0, 'rgba(0,0,0,0.75)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.4), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  car.add(shadow);

  car.userData = {
    wheels,
    type,
    drive(dt, speed) {
      for (const w of wheels) w.userData.spin.rotation.z -= (speed * dt) / w.userData.r;
    },
  };
  return car;
}
