// Движение: мозаика первого экрана, строка, параллакс, появление, печать реплик.
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);

const header = document.querySelector('[data-header]');
const hero = document.querySelector('[data-hero]');
const frame = document.querySelector('[data-hero-frame]');
const heroCopy = [...document.querySelectorAll('[data-hero-copy]')];
const mosaic = document.querySelector('[data-mosaic]');
const shade = document.querySelector('.hero-shade');
const ticker = document.querySelector('[data-ticker] .ticker-track');
const parallax = [...document.querySelectorAll('[data-parallax]')];
const sticky = document.querySelector('[data-sticky]');
const lead = document.getElementById('zayavka');
const mosaicOn = window.matchMedia('(min-width: 981px) and (min-height: 620px)');

let lastY = window.scrollY;
let velocity = 0;
let offset = 0;
let prevTime = 0;

function heroStep() {
  if (!hero || !frame || reduced) return;
  if (!mosaicOn.matches) {
    frame.style.transform = '';
    mosaic?.style.removeProperty('--head');
    heroCopy.forEach((el) => { el.style.opacity = ''; el.style.translate = ''; el.inert = false; });
    return;
  }
  const rect = hero.getBoundingClientRect();
  const p = clamp(-rect.top / Math.max(1, rect.height - window.innerHeight));
  const s = 1 - 0.572 * smooth(clamp((p - 0.12) / 0.7));
  const fade = clamp(p / 0.2);
  // Заголовок мозаики проявляется, когда кадр уже освободил ему место.
  mosaic?.style.setProperty('--head', String(clamp((p - 0.62) / 0.16)));
  if (shade) shade.style.opacity = String(1 - fade);
  frame.style.transform = s < 0.999 ? `scale(${s})` : '';
  heroCopy.forEach((el) => {
    el.style.opacity = String(1 - fade);
    el.style.translate = `0 ${-60 * fade}px`;
    el.inert = fade > 0.9;
  });
}

function update(time) {
  const y = window.scrollY;
  const dt = Math.min(0.05, prevTime ? (time - prevTime) / 1000 : 0.016);
  prevTime = time;
  velocity += ((y - lastY) - velocity) * 0.1;
  const down = y > lastY;

  if (header) {
    header.classList.toggle('is-scrolled', y > 24);
    if (Math.abs(y - lastY) > 2) header.classList.toggle('is-hidden', down && y > window.innerHeight * 1.2);
  }
  if (sticky) {
    // Нижняя панель не закрывает кнопки первого экрана и блок звонка.
    const box = lead?.getBoundingClientRect();
    const overLead = box && box.top < window.innerHeight * 0.8 && box.bottom > 0;
    sticky.classList.toggle('is-off', Boolean(overLead) || (Boolean(hero) && y < window.innerHeight * 0.6));
  }
  heroStep();

  if (!reduced) {
    if (ticker) {
      const width = ticker.scrollWidth / 3;
      offset = (offset + dt * 60 + Math.abs(velocity) * 0.8) % Math.max(1, width);
      ticker.style.transform = `translateX(${-offset}px)`;
    }
    for (const el of parallax) {
      const host = el.parentElement.getBoundingClientRect();
      if (host.bottom < 0 || host.top > window.innerHeight) continue;
      const depth = Number(el.dataset.parallax);
      el.style.translate = `0 ${(host.top + host.height / 2 - window.innerHeight / 2) * -depth * 0.5}px`;
    }
  }
  lastY = y;
  requestAnimationFrame(update);
}

function splitHeadings() {
  const nodes = [...document.querySelectorAll('[data-split]')];
  if (reduced) return;
  for (const el of nodes) {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', words.join(' '));
    el.textContent = '';
    words.forEach((word, i) => {
      const outer = document.createElement('span');
      outer.className = 'w';
      outer.setAttribute('aria-hidden', 'true');
      outer.style.setProperty('--i', String(Math.min(i, 10)));
      const inner = document.createElement('span');
      inner.textContent = word;
      outer.appendChild(inner);
      el.append(outer, ' ');
    });
  }
}

// Шаги, пункты и строки таблиц на внутренних страницах появляются по очереди.
function stagger() {
  if (reduced || document.body.classList.contains('page-home')) return;
  document.querySelectorAll('.prose .steps, .prose .num, .prose .bul, .prose tbody').forEach((list) => {
    [...list.children].forEach((el, i) => {
      el.setAttribute('data-reveal', '');
      el.dataset.delay = String(Math.min(i, 6) * 90);
    });
  });
}

// Реплика печатается по буквам; невидимый остаток держит высоту блока.
function typeText(el) {
  const text = el.textContent;
  const shown = document.createElement('span');
  const rest = document.createElement('span');
  rest.className = 'type-rest';
  rest.textContent = text;
  el.textContent = '';
  el.append(shown, rest);
  let i = 0;
  shown.classList.add('typing');
  const tick = () => {
    i += 1;
    shown.textContent = text.slice(0, i);
    rest.textContent = text.slice(i);
    if (i < text.length) setTimeout(tick, 11);
    else shown.classList.remove('typing');
  };
  setTimeout(tick, 100);
}

function roll(el) {
  const target = Number(el.dataset.roll);
  if (!Number.isFinite(target)) return;
  const start = performance.now();
  const step = (now) => {
    const p = clamp((now - start) / 1400);
    el.textContent = String(Math.round(target * (1 - (1 - p) ** 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function observe() {
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      io.unobserve(el);
      if (el.hasAttribute('data-reveal')) {
        el.style.transitionDelay = `${Number(el.dataset.delay || 0)}ms`;
        el.classList.add('revealed');
        el.addEventListener('transitionend', () => { el.style.transitionDelay = ''; }, { once: true });
      }
      if (el.hasAttribute('data-split')) el.classList.add('split-in');
      if (el.hasAttribute('data-type') && !reduced) typeText(el);
      if (el.hasAttribute('data-roll') && !reduced) roll(el);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  // Если на странице загрузочный экран, ждём, пока он уйдёт.
  const delay = document.documentElement.classList.contains('boot-on') ? 1500 : 0;
  setTimeout(() => document.querySelectorAll('[data-reveal],[data-split],[data-type],[data-roll]').forEach((el) => io.observe(el)), delay);
}

// Переход: шторка закрывает экран до загрузки новой страницы, там она уезжает (CSS .wipe-in).
function wipe() {
  if (reduced) return;
  const layer = document.querySelector('.wipe');
  if (!layer) return;
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.target === '_blank') return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname) return;
    event.preventDefault();
    document.documentElement.classList.remove('wipe-in');
    layer.classList.add('is-on');
    try { sessionStorage.setItem('wipe', '1'); } catch { /* приватный режим */ }
    setTimeout(() => { location.href = url.href; }, 220);
  });
  window.addEventListener('pageshow', () => layer.classList.remove('is-on'));
}

splitHeadings();
stagger();
observe();
wipe();
requestAnimationFrame(update);
