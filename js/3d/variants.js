// Пропорции и детали low-poly образа для каждой модели. Это стилизация силуэта,
// а не копия автомобиля: L — длина, H — высота салона, B — высота кузова,
// rr/r1 — сдвиг задней стойки (скошенность кормы), r — радиус колёс.
export const VARIANTS = {
  'lada-granta': { L: 0.86, H: 1.1, trunk: 0.14, r: 0.35, lamp: 'square', grille: 'bars' },
  'lada-iskra': { L: 0.9, H: 1.04, r1: 0.3, r0: 0.16, lamp: 'split', grille: 'wide', blackRoof: true },
  'lada-vesta': { L: 1.03, H: 0.9, r1: 0.22, trunk: 0.05, lamp: 'slim', grille: 'x' },
  'lada-aura': { L: 1.18, H: 0.98, trunk: 0.02, r: 0.45, lamp: 'slim', grille: 'x', chrome: true },
  'lada-largus': { L: 1.04, H: 1.34, r1: -0.12, rails: true, lamp: 'square', grille: 'x' },
  'lada-niva-legend': { L: 0.8, H: 1.0, B: 0.06, G: 0.1, r: 0.46, boxy: true, lamp: 'round', grille: 'bars', posts: [-0.35], flat: true },
  'lada-niva-travel': { L: 0.9, H: 1.02, G: 0.06, r: 0.48, clad: true, rails: true, lamp: 'square', grille: 'x', spare: false },
  'lada-azimut': { L: 0.97, H: 0.96, r1: 0.28, r: 0.47, clad: true, lamp: 'split', grille: 'x' },

  'moskvich-3': { L: 0.96, H: 1.04, r: 0.43, rails: true, lamp: 'split', grille: 'mesh' },
  'moskvich-3e': { L: 0.96, H: 1.04, r: 0.43, blackRoof: true, lightbar: true, lamp: 'slim', grille: 'none', ice: true },
  'moskvich-6': { L: 1.14, H: 0.9, r0: -0.55, r1: 0.1, lamp: 'slim', grille: 'wide', lightbar: true },
  'moskvich-8': { L: 1.14, H: 1.05, r: 0.48, rails: true, lamp: 'split', grille: 'mesh', posts: [-1.3, -0.25] },
  'moskvich-m70': { L: 1.08, H: 0.86, r1: 0.45, r: 0.47, lamp: 'slim', grille: 'wide', lightbar: true },
  'moskvich-m90': { L: 1.14, H: 1.12, B: 0.06, r: 0.52, boxy: true, clad: true, rails: true, lamp: 'square', grille: 'wide' },

  'sollers-sp7': { L: 1.02, H: 1.05, lamp: 'split', grille: 'wide', posts: [-1.45, -0.55, 0.4] },
  'sollers-sf1': { L: 1.0, H: 1.14, cargo: true, lamp: 'square', grille: 'bars' },

  'evolute-i-joy': { L: 0.9, H: 0.98, r: 0.43, lamp: 'split', ice: true },
  'evolute-i-sky': { L: 1.06, H: 0.86, r1: 0.35, lamp: 'slim', lightbar: true, ice: true },
  'evolute-i-space': { L: 1.04, H: 1.16, r0: -0.02, lamp: 'split', grille: 'none', rails: true },

  'voyah-free': { L: 1.1, H: 0.9, r1: 0.3, r: 0.53, lamp: 'slim', grille: 'bars', lightbar: true },
  'voyah-dream': { L: 1.04, H: 1.0, f0: 0.22, lamp: 'slim', grille: 'bars', lightbar: true, chrome: true },
  'voyah-passion': { L: 1.18, H: 0.9, r0: -0.3, lamp: 'slim', grille: 'bars', lightbar: true, chrome: true },

  'umo-5': { L: 0.93, H: 0.94, r1: 0.22, lamp: 'split', grille: 'none', ice: true },
  'kama-atom': { L: 0.92, H: 1.14, r1: -0.14, f0: 0.18, r: 0.42, lamp: 'round', grille: 'none', ice: true },

  'ats-2022-01-cng': { L: 0.98, H: 1.0, tank: 'roof', lamp: 'square', grille: 'bars' },
  'ats-2022-01-lpg': { L: 0.94, H: 0.96, tank: 'rear', lamp: 'square', grille: 'bars' },

  'haval-jolion': { L: 0.95, H: 1.0, r1: 0.14, r: 0.45, rails: true, clad: true, lamp: 'split', grille: 'mesh' },
  'haval-f7': { L: 1.06, H: 0.96, r1: 0.32, lamp: 'slim', grille: 'mesh' },
  'haval-f7x': { L: 1.06, H: 0.9, r1: 1.0, r0: 0.34, spoiler: true, blackRoof: true, lamp: 'slim', grille: 'mesh' },
  'haval-h3': { L: 0.92, H: 1.14, boxy: true, clad: true, spare: true, lamp: 'round', grille: 'wide', r: 0.52 },
  'haval-dargo': { L: 1.06, H: 1.08, B: 0.05, boxy: true, clad: true, lamp: 'round', grille: 'mesh', r: 0.5 },

  'tenet-t7': { L: 1.09, H: 1.04, rails: true, clad: true, lamp: 'slim', grille: 'wide' },
  'tenet-t4l': { L: 0.85, H: 1.1, r: 0.41, blackRoof: true, lamp: 'split', grille: 'wide' },
  'tenet-t8': { L: 1.16, H: 1.06, rails: true, chrome: true, lamp: 'split', grille: 'wide', posts: [-1.4, -0.3] },
  'tenet-a8': { L: 1.1, H: 0.8, B: -0.08, G: -0.06, r1: 0.4, lamp: 'slim', grille: 'wide' },

  'omoda-c5': { L: 0.95, H: 0.9, r1: 0.65, r0: 0.22, spoiler: true, blackRoof: true, lamp: 'split', grille: 'mesh' },
  'omoda-c7': { L: 1.1, H: 0.88, r1: 0.55, lamp: 'slim', grille: 'none', lightbar: true, r: 0.48 },

  'jetour-x70-plus': { L: 1.17, H: 1.12, rails: true, lamp: 'split', grille: 'mesh', posts: [-1.45, -0.35] },
  'jetour-dashing': { L: 1.0, H: 0.88, r1: 0.4, lamp: 'split', grille: 'x', r: 0.5 },

  'jeland-j6': { L: 1.08, H: 1.24, boxy: true, clad: true, rails: true, blackRoof: true, lamp: 'square', grille: 'bars', r: 0.46 },
};

export function shapeFor(base, v) {
  if (!v) return base;
  const L = v.L ?? 1;
  const B = v.B ?? 0;
  const G = v.G ?? 0;
  const belt = base.low[2][2];
  const rear = base.cab.r0 * L;
  const low = base.low.map(([x, yb, yt, w]) => {
    const sx = x * L;
    const trunk = v.trunk && sx < rear + 0.25 ? v.trunk : 0;
    return [sx, yb + G, yt + B + G + trunk, w];
  });
  const cab = base.cab;
  const roof = belt + B + G + (cab.roof - belt) * (v.H ?? 1);
  let r0 = cab.r0 * L + (v.r0 ?? 0);
  let r1 = cab.r1 * L + (v.r1 ?? 0);
  if (v.boxy) r1 = r0 + 0.1;
  const f0 = cab.f0 * L + (v.f0 ?? 0);
  const f1 = v.flat ? f0 - 0.28 : cab.f1 * L;
  r0 = Math.max(r0, low[0][0] + 0.02);
  r1 = Math.max(r1, r0 + 0.04);
  return {
    low,
    cab: { r0, r1, f1, f0, roof, posts: v.posts ? v.posts.map((p) => p * L) : cab.posts.map((p) => p * L) },
    wheels: { r: v.r ?? base.wheels.r, front: base.wheels.front * L, rear: base.wheels.rear * L },
  };
}
