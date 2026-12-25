// Сцены сайта: главная (дорога по зимней Москве), маршрут по скроллу и гараж.
import { THREE, C, createView, dragSpin, hasWebGL, reducedMotion, small, box, lambert, basic, ps2, canvasTexture, glow, rng } from './core.js';
import { buildCar, checkerTexture, BODY_TYPES } from './car.js';
import { moscowSkyline, building, lamp, fir, snowPile, snowfall, lights, vysotka, spasskaya, stBasil, ostankino, moscowCity } from './moscow.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const fontsReady = () => (document.fonts ? Promise.race([document.fonts.load('800 30px Unbounded', 'ТАКСИ'), new Promise((r) => setTimeout(r, 1200))]) : Promise.resolve());

function roadTexture() {
  return canvasTexture(256, 256, (g) => {
    g.fillStyle = '#1c1e31';
    g.fillRect(0, 0, 256, 256);
    const rand = rng(12);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = rand() > 0.5 ? '#23263c' : '#181a2b';
      g.fillRect(rand() * 256, rand() * 256, 6, 3);
    }
    g.fillStyle = '#d7dcf5';
    g.fillRect(0, 14, 256, 6);
    g.fillRect(0, 236, 256, 6);
    g.fillStyle = '#ffc21a';
    g.fillRect(0, 124, 150, 7);
  }, { repeat: true });
}

function hero(host) {
  const view = createView(host, {
    fov: 38,
    lowRes: small ? 760 : 1000,
    onResize(v) {
      const wide = v.width > 900;
      v.camera.fov = wide ? 36 : 50;
      // На широком экране машина стоит правее текста, на узком — ниже него.
      if (wide) v.camera.setViewOffset(v.width, v.height, -v.width * 0.17, -v.height * 0.02, v.width, v.height);
      else v.camera.setViewOffset(v.width, v.height, 0, -v.height * 0.2, v.width, v.height);
      v.camera.updateProjectionMatrix();
    },
  });
  const { scene, camera } = view;
  scene.fog = new THREE.FogExp2('#2a2060', 0.0125);
  lights(scene);
  const warm = new THREE.PointLight('#ffb23e', 40, 18, 2);
  warm.position.set(-3, 3.5, -1);
  scene.add(warm);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), lambert('#3a3f73'));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  scene.add(ground);

  const roadTex = roadTexture();
  roadTex.repeat.set(30, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(240, 8), ps2(new THREE.MeshLambertMaterial({ map: roadTex }), { wobble: false }));
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0;
  scene.add(road);

  scene.add(moscowSkyline());

  // Ближний план повторяется кольцом, пока машина «едет».
  const SPAN = 84;
  const movers = [];
  const rand = rng(21);
  const add = (obj, x, y, z) => {
    obj.position.set(x, y, z);
    scene.add(obj);
    movers.push(obj);
    return obj;
  };
  for (let i = 0; i < 6; i++) add(lamp(), -SPAN / 2 + i * 14, 0, -5.4);
  for (let i = 0; i < 60; i++) add(snowPile(rand, 1), -SPAN / 2 + i * 1.4, 0.05, -4.6 - rand() * 0.6);
  for (let i = 0; i < 22; i++) add(fir(0.8 + rand() * 0.6), -SPAN / 2 + i * 3.9 + rand(), 0, -8 - rand() * 3);
  for (let i = 0; i < 12; i++) add(building(3 + rand() * 2, 2.4 + rand() * 2.6, 3, i), -SPAN / 2 + i * 7 + rand() * 2, 0, -15 - rand() * 3);

  const cars = new Map();
  let car;
  let drop = 0;
  const setCar = (type) => {
    if (!BODY_TYPES.includes(type)) return;
    const next = cars.get(type) || buildCar(type);
    cars.set(type, next);
    if (car) scene.remove(car);
    car = next;
    // Высокие кузова на телефоне иначе заезжают под требования на первом экране.
    car.scale.setScalar(view.width <= 900 && (type === 'van' || type === 'wagon') ? 0.84 : 1);
    scene.add(car);
  };
  setCar(document.querySelector('[data-picker-body]')?.value || 'sedan');
  window.addEventListener('hero:body', (e) => {
    setCar(e.detail);
    drop = reducedMotion ? 0 : 1;
    view.tick(0, 0);
  });

  const snow = snowfall(small ? 500 : 1100, { x: 50, y: 14, z: 30, cz: -6 });
  scene.add(snow);

  const moon = glow('#cfd8ff', 14, 0.55);
  moon.position.set(-26, 26, -60);
  scene.add(moon);
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(2, 10), new THREE.MeshBasicMaterial({ color: '#f4f1e8', fog: false }));
  moonDisc.position.copy(moon.position);
  scene.add(moonDisc);

  const spin = dragSpin(host.closest('[data-drag]') || host);
  const pointer = { x: 0, y: 0 };
  const eased = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX / window.innerWidth - 0.5;
    pointer.y = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  let flash = 0;
  host.closest('[data-drag]')?.addEventListener('dblclick', () => { flash = 1.2; });

  const SPEED = 7;
  view.run((dt, t) => {
    const scroll = clamp(window.scrollY / Math.max(1, view.height));
    eased.x += (pointer.x - eased.x) * 0.05;
    eased.y += (pointer.y - eased.y) * 0.05;
    const wide = view.width > 900;
    const orbit = 0.62 + eased.x * 0.35 - scroll * 0.5;
    const dist = (wide ? 11.2 : 12.5) + scroll * 7;
    camera.position.set(Math.sin(orbit) * dist, 2.5 - eased.y * 1.2 + scroll * 5, Math.cos(orbit) * dist);
    camera.lookAt(0, 1.25 + scroll * 2.5, 0);

    drop = Math.max(0, drop - dt * 2.4);
    car.rotation.y = spin.update() + drop * drop * 2;
    car.position.y = Math.abs(Math.sin(t * 9)) * 0.012 + drop * drop * 1.6;
    car.userData.drive(dt, SPEED);
    roadTex.offset.x = (roadTex.offset.x + (SPEED * dt) / 8) % 1;
    for (const m of movers) {
      m.position.x -= SPEED * dt;
      if (m.position.x < -SPAN / 2) m.position.x += SPAN;
    }
    snow.userData.fall(dt, t, 2.2);
    if (flash > 0) {
      flash -= dt;
      warm.intensity = 40 + (Math.sin(flash * 30) > 0 ? 120 : 0);
    } else {
      warm.intensity = 40;
    }
  });
}

function numberSign(n, label) {
  const tex = canvasTexture(256, 96, (g, w, h) => {
    g.fillStyle = '#10112c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffc21a';
    g.fillRect(0, 0, 80, h);
    g.fillStyle = '#141526';
    g.font = '800 44px Unbounded, Arial Black, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(n, 40, h / 2 + 2);
    g.fillStyle = '#f4f1e8';
    g.font = '700 26px Unbounded, Arial Black, sans-serif';
    g.textAlign = 'left';
    g.fillText(label, 94, h / 2 + 2, 154);
  });
  const g = new THREE.Group();
  const post = lambert('#3a3e66');
  g.add(box(0.18, 4, 0.18, post, -2.9, 2, 0));
  g.add(box(0.18, 4, 0.18, post, 2.9, 2, 0));
  g.add(box(6, 0.18, 0.18, post, 0, 4, 0));
  const face = ps2(new THREE.MeshBasicMaterial({ map: tex }));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.35), face);
  board.position.set(0, 3.2, 0.05);
  g.add(board);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.35), basic('#1a1c3e'));
  back.position.set(0, 3.2, -0.05);
  back.rotation.y = Math.PI;
  g.add(back);
  return g;
}

function route(host) {
  const section = host.closest('[data-route]');
  const panels = [...section.querySelectorAll('[data-step]')];
  const meter = section.querySelector('[data-route-meter]');
  const view = createView(host, {
    fov: 46,
    lowRes: small ? 720 : 960,
    onResize(v) {
      if (v.width > 900) v.camera.setViewOffset(v.width, v.height, -v.width * 0.16, 0, v.width, v.height);
      else v.camera.setViewOffset(v.width, v.height, 0, v.height * 0.16, v.width, v.height);
      v.camera.updateProjectionMatrix();
    },
  });
  const { scene, camera, renderer } = view;
  const night = new THREE.Color('#15163c');
  const dawn = new THREE.Color('#c9647a');
  scene.fog = new THREE.Fog(night.clone(), 26, 85);
  lights(scene);
  const sun = new THREE.DirectionalLight('#ff9a5a', 0);
  sun.position.set(-10, 6, -20);
  scene.add(sun);

  const curve = new THREE.CatmullRomCurve3(
    [[0, 0], [2, -18], [-9, -34], [-4, -52], [10, -66], [8, -86], [-6, -100], [-4, -118], [2, -134]].map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    'catmullrom',
    0.5,
  );

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 340, 30, 34), lambert('#444a85'));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.06, -70);
  scene.add(ground);

  // Лента дороги по кривой.
  const N = 260;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const p = curve.getPointAt(u);
    const tan = curve.getTangentAt(u);
    const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize().multiplyScalar(3.2);
    pos.push(p.x - side.x, 0.01, p.z - side.z, p.x + side.x, 0.01, p.z + side.z);
    uv.push(u * 40, 1, u * 40, 0);
    if (i < N) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, ps2(new THREE.MeshLambertMaterial({ map: roadTexture(), side: THREE.DoubleSide }), { wobble: false })));

  const samples = curve.getSpacedPoints(120);
  const clear = (x, z, r) => samples.every((p) => Math.hypot(p.x - x, p.z - z) > r);
  const rand = rng(44);
  for (let i = 0; i < 150; i++) {
    const p = samples[Math.floor(rand() * samples.length)];
    const x = p.x + (rand() - 0.5) * 60;
    const z = p.z + (rand() - 0.5) * 16;
    if (!clear(x, z, 12)) continue;
    const obj = rand() > 0.45 ? building(2 + rand() * 2.5, 2 + rand() * 5, 2 + rand() * 2.5, i) : fir(0.8 + rand() * 0.8);
    obj.position.set(x, 0, z);
    scene.add(obj);
  }
  const streetLamps = [];
  for (let i = 0; i < 26; i++) {
    const u = (i + 0.5) / 26;
    const p = curve.getPointAt(u);
    const tan = curve.getTangentAt(u);
    const dir = i % 2 ? 1 : -1;
    const l = lamp();
    l.position.set(p.x - tan.z * 3.9 * dir, 0, p.z + tan.x * 3.9 * dir);
    l.rotation.y = Math.atan2(tan.z * dir, -tan.x * dir);
    streetLamps.push(l);
    scene.add(l);
  }
  const landmark = (obj, x, z, s) => {
    obj.position.set(x, 0, z);
    obj.scale.setScalar(s);
    scene.add(obj);
  };
  landmark(spasskaya(), 16, -40, 0.7);
  landmark(stBasil(), -22, -62, 0.8);
  landmark(vysotka(), 26, -100, 0.9);
  landmark(moscowCity(), -26, -120, 0.9);
  landmark(ostankino(), 18, -150, 1);
  landmark(vysotka(), -16, -165, 1.1);

  // Ворота контрольных точек.
  const marks = panels.map((panel, i) => {
    const u = 0.08 + (i / Math.max(1, panels.length - 1)) * 0.82;
    const p = curve.getPointAt(Math.min(1, u + 0.035));
    const tan = curve.getTangentAt(Math.min(1, u + 0.035));
    const sign = numberSign(String(i + 1).padStart(2, '0'), panel.dataset.short || '');
    sign.position.copy(p);
    sign.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI;
    const materials = [];
    sign.traverse((o) => { if (o.material) { o.material.transparent = true; materials.push(o.material); } });
    scene.add(sign);
    return { u, at: Math.min(1, u + 0.035), sign, materials };
  });

  const car = buildCar('crossover');
  scene.add(car);
  const snow = snowfall(small ? 400 : 800, { x: 40, y: 14, z: 40, cz: 0 });
  scene.add(snow);

  let smooth = 0;
  let prev = 0;
  let active = -1;
  const pos3 = new THREE.Vector3();
  const look = new THREE.Vector3();
  const color = new THREE.Color();

  view.run((dt, t) => {
    const rect = section.getBoundingClientRect();
    const progress = clamp(-rect.top / Math.max(1, rect.height - window.innerHeight));
    smooth = reducedMotion ? progress : smooth + (progress - smooth) * Math.min(1, dt * 5);
    const u = clamp(0.02 + smooth * 0.92);
    const p = curve.getPointAt(u);
    const tan = curve.getTangentAt(u);
    car.position.set(p.x - tan.z * -1.3, 0, p.z + tan.x * -1.3);
    car.rotation.y = Math.atan2(-tan.z, tan.x);
    car.userData.drive(dt, (smooth - prev) * curve.getLength() / Math.max(dt, 0.001) + 0.5);
    prev = smooth;

    const wide = view.width > 900;
    const back = wide ? 9.5 : 12;
    const swing = Math.sin(smooth * Math.PI * 3) * (wide ? 4.5 : 0.8);
    pos3.set(p.x - tan.x * back - tan.z * swing, (wide ? 4.6 : 6.4) + Math.sin(smooth * Math.PI * 2) * 0.8, p.z - tan.z * back + tan.x * swing);
    camera.position.lerp(pos3, reducedMotion ? 1 : Math.min(1, dt * 6));
    // На узком экране держим в центре саму машину, а не дорогу впереди.
    if (wide) look.set(p.x + tan.x * 5, 1.4, p.z + tan.z * 5);
    else look.set(car.position.x + tan.x * 2.5, 1, car.position.z + tan.z * 2.5);
    camera.lookAt(look);
    // Фонарь ближе машины перечёркивает её и закрывает часть кадра.
    const toCar = Math.hypot(car.position.x - camera.position.x, car.position.z - camera.position.z);
    streetLamps.forEach((l) => { l.visible = Math.hypot(l.position.x - camera.position.x, l.position.z - camera.position.z) > toCar + 1.5; });

    color.copy(night).lerp(dawn, clamp((smooth - 0.35) / 0.65));
    scene.fog.color.copy(color);
    renderer.setClearColor(color, 1);
    sun.intensity = clamp((smooth - 0.4) / 0.6) * 1.8;
    snow.position.set(p.x, 0, p.z - 6);
    snow.userData.fall(dt, t, 0.4);

    let now = 0;
    const length = curve.getLength();
    const narrow = view.width <= 900;
    marks.forEach(({ u: m, at, sign, materials }, i) => {
      if (u >= m - 0.09) now = i;
      const ahead = (at - u) * length;
      const fade = 1 - clamp((7 - ahead) / 5);
      materials.forEach((material) => { material.opacity = fade; });
      sign.visible = fade > 0;
      sign.scale.setScalar(narrow ? 0.62 : 1);
    });
    if (now !== active) {
      active = now;
      panels.forEach((el, i) => el.classList.toggle('is-active', i === active));
    }
    if (meter) meter.style.transform = `scaleX(${smooth})`;
  });
  section.classList.add('has-scene');
}

function garage(host) {
  const root = host.closest('[data-garage]');
  const view = createView(host, {
    fov: 34,
    lowRes: small ? 700 : 900,
    onResize(v) {
      v.camera.fov = v.width / v.height < 1.2 ? 44 : 32;
      v.camera.updateProjectionMatrix();
    },
  });
  const { scene, camera } = view;
  scene.fog = new THREE.Fog('#14163a', 18, 40);
  lights(scene);
  const spot = new THREE.SpotLight('#ffe2a0', 120, 30, 0.6, 0.8, 1.6);
  spot.position.set(0, 9, 3);
  scene.add(spot, spot.target);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(22, 12), lambert('#262a56'));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.3;
  scene.add(floor);
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.8, 0.3, 14), lambert('#3b4076'));
  stage.position.y = -0.16;
  scene.add(stage);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.05, 4, 14), basic(C.yellow));
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);
  const tex = checkerTexture().clone();
  tex.needsUpdate = true;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(5, 1);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(3.66, 3.72, 0.16, 14, 1, true), ps2(new THREE.MeshBasicMaterial({ map: tex })));
  skirt.position.y = -0.18;
  scene.add(skirt);
  const metal = lambert('#474d8a');
  for (const x of [-6, 6]) {
    scene.add(box(0.5, 7, 0.5, metal, x, 3.2, -4));
    scene.add(box(0.56, 1.4, 0.56, basic(C.yellow), x, 0.4, -4));
  }
  scene.add(box(12.5, 0.4, 0.5, metal, 0, 6.6, -4));
  for (const x of [-3.2, 3.2]) {
    scene.add(box(2.4, 0.1, 0.34, basic('#bfe9ff'), x, 6.3, -3.8));
    const g = glow('#9fd8ff', 4, 0.35);
    g.position.set(x, 6.2, -3.6);
    scene.add(g);
  }
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2 + (i % 2); j++) {
      const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.2, 5, 9), lambert('#15162a'));
      tyre.rotation.x = Math.PI / 2;
      tyre.position.set(-5 + i * 1.05, -0.1 + j * 0.4, -5.2);
      scene.add(tyre);
    }
  }

  const holder = new THREE.Group();
  scene.add(holder);
  const cache = new Map();
  let car;
  let drop = 0;
  const setBody = (type) => {
    if (!BODY_TYPES.includes(type)) return;
    if (car) holder.remove(car);
    car = cache.get(type) || buildCar(type, { model: type === root.dataset.body ? root.dataset.model : '' });
    cache.set(type, car);
    holder.add(car);
    drop = reducedMotion ? 0 : 1;
    view.tick(0, 0);
  };

  const spin = dragSpin(host);
  spin.angle = -0.7;
  host.addEventListener('spin', () => view.tick(0, 0));
  view.run((dt) => {
    if (!car) return;
    drop = Math.max(0, drop - dt * 2.6);
    if (!spin.dragging) spin.angle += dt * 0.35;
    holder.rotation.y = spin.update() + drop * drop * 2.4;
    car.position.y = drop * drop * 2.2;
    camera.position.set(0, 3.1, 9.8);
    camera.lookAt(0, 0.95, 0);
  });

  const buttons = [...root.querySelectorAll('[data-body-btn]')];
  const lists = [...root.querySelectorAll('[data-body-list]')];
  const select = (type) => {
    setBody(type);
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.bodyBtn === type)));
    lists.forEach((l) => { l.hidden = l.dataset.bodyList !== type; });
  };
  buttons.forEach((b) => b.addEventListener('click', () => select(b.dataset.bodyBtn)));
  select(root.dataset.body || buttons[0]?.dataset.bodyBtn || 'sedan');
}

const SCENES = { hero, route, garage };

async function boot() {
  const hosts = [...document.querySelectorAll('[data-scene]')];
  if (!hosts.length) return;
  if (!hasWebGL()) {
    document.documentElement.classList.add('no-webgl');
    return;
  }
  await fontsReady();
  for (const host of hosts) {
    const make = SCENES[host.dataset.scene];
    if (!make) continue;
    const start = () => {
      try {
        make(host);
      } catch (error) {
        console.warn('3D scene disabled', error);
        host.classList.remove('is-live');
      }
    };
    if (host.dataset.scene === 'hero') start();
    else {
      // Дальние сцены строим, когда они приближаются к экрану.
      const io = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        start();
      }, { rootMargin: '600px' });
      io.observe(host);
    }
  }
  window.dispatchEvent(new CustomEvent('scenes:ready'));
}

boot();
