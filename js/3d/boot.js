// 3D — украшение: на слабом телефоне и в режиме экономии трафика его даже не скачиваем.
const net = navigator.connection;
const memory = navigator.deviceMemory ?? 8;
const weak = net?.saveData || /(^|-)[23]g$/.test(net?.effectiveType ?? '') || memory <= 2
  || (memory <= 4 && navigator.hardwareConcurrency <= 4);

if (weak) {
  // Тот же вид страницы, что и без WebGL: постер вместо сцены и обычный список вместо маршрута.
  document.documentElement.classList.add('no-webgl');
} else {
  // Сначала страница должна стать читаемой и нажимаемой, потом сцена.
  const start = () => (window.requestIdleCallback ?? setTimeout)(() => import('./scenes.js'), { timeout: 2000 });
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}
