/**
 * Интерфейсные скрипты: мобильное меню, фильтры каталога, форма заявки.
 * Ничего не блокирует рендер: модуль подключается с defer-семантикой.
 */
import { initVinCheck } from './vincheck.js';

// Адрес от самого скрипта: сайт может лежать в подпапке, а не в корне домена.
const asset = (name) => new URL(`../img/${name}`, import.meta.url).href;

function initNavigation() {
  const toggle = document.querySelector('[data-nav-toggle]');
  const nav = document.querySelector('[data-nav]');
  if (!toggle || !nav) return;

  const close = () => {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  };

  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });

  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) close();
  });
}

function initFilters() {
  const form = document.querySelector('[data-filters]');
  const grid = document.querySelector('[data-models]');
  if (!form || !grid) return;

  const cards = Array.from(grid.querySelectorAll('.model-card'));
  const textInput = form.querySelector('[data-filter-text]');
  const chips = Array.from(form.querySelectorAll('[data-brand-chip]'));
  const counter = document.querySelector('[data-model-count]');
  let brand = '';

  const apply = () => {
    const query = (textInput?.value || '').trim().toLowerCase();
    let visible = 0;

    cards.forEach((card) => {
      const matchesText = !query || (card.dataset.text || '').toLowerCase().includes(query);
      const matchesBrand = !brand || card.dataset.brand === brand;
      const show = matchesText && matchesBrand;
      card.hidden = !show;
      if (show) visible += 1;
    });

    if (counter) counter.textContent = `${visible} / ${cards.length}`;
  };

  chips.forEach((chip) => chip.addEventListener('click', () => {
    brand = chip.dataset.brandChip;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    apply();
  }));
  form.addEventListener('input', apply);
  form.addEventListener('submit', (event) => event.preventDefault());
  apply();
}

// Выбор «Хочу … → кузов» на первом экране: машина на сцене меняется сразу.
function initPicker() {
  const body = new URLSearchParams(location.search).get('body');
  if (body && /^(sedan|crossover|wagon|hatchback|van|electric)$/.test(body)) {
    document.querySelectorAll('[data-body-car]').forEach((img) => { img.src = asset(`cars/${body}.webp`); });
    const chosen = document.querySelector('[data-chosen]');
    if (chosen) {
      chosen.querySelector('b').textContent = JSON.parse(chosen.dataset.bodies)[body];
      chosen.hidden = false;
    }
  }
  const form = document.querySelector('[data-picker]');
  if (!form) return;
  const select = form.querySelector('[data-picker-body]');
  select.addEventListener('change', () => window.dispatchEvent(new CustomEvent('hero:body', { detail: select.value })));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    location.href = `${form.querySelector('[data-picker-format]').value}?body=${select.value}`;
  });
}

// Блоки разделов: таксометр «чья машина», гараж аренды, инвентарь документов, выбор формата.
function initSectionBlocks() {
  const scheme = document.querySelector('[data-scheme]');
  if (scheme) {
    const range = scheme.querySelector('[data-taxo-range]');
    const value = scheme.querySelector('[data-taxo-value]');
    const owner = scheme.querySelector('[data-taxo-owner]');
    const paint = () => {
      const p = Number(range.value);
      value.textContent = `${p}%`;
      owner.textContent = p >= 100 ? scheme.dataset.after : scheme.dataset.before;
      scheme.classList.toggle('is-paid', p >= 100);
      range.style.setProperty('--p', `${p}%`);
    };
    let demo = 0;
    range.addEventListener('input', () => { cancelAnimationFrame(demo); demo = -1; paint(); });
    paint();
    if (!prefersReducedMotion) {
      const io = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        if (demo === -1) return;
        const start = performance.now() + 400;
        const step = (now) => {
          const p = Math.min(1, Math.max(0, (now - start) / 2600));
          range.value = String(Math.round(p * 100));
          paint();
          if (p < 1) demo = requestAnimationFrame(step);
        };
        demo = requestAnimationFrame(step);
      }, { threshold: 0.6 });
      io.observe(range);
    }
  }

  const rent = document.querySelector('[data-rentbox]');
  if (rent) {
    const spots = [...rent.querySelectorAll('[data-rent]')];
    const texts = [...rent.querySelectorAll('[data-rent-text]')];
    const pick = (i) => {
      spots.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.rent === i)));
      texts.forEach((t) => { t.hidden = t.dataset.rentText !== i; });
    };
    spots.forEach((b) => b.addEventListener('click', () => pick(b.dataset.rent)));
    pick('0');
  }

  const inv = document.querySelector('[data-inventory]');
  if (inv) {
    const slots = [...inv.querySelectorAll('.slot')];
    const count = inv.querySelector('[data-inv-count]');
    const done = inv.querySelector('[data-inv-done]');
    slots.forEach((slot) => slot.addEventListener('click', () => {
      slot.setAttribute('aria-pressed', String(slot.getAttribute('aria-pressed') !== 'true'));
      const got = slots.filter((s) => s.getAttribute('aria-pressed') === 'true').length;
      count.textContent = String(got);
      done.hidden = got < slots.length;
    }));
  }

  const sel = document.querySelector('[data-modesel]');
  if (sel) {
    const cards = [...sel.querySelectorAll('[data-sel-card]')];
    const tabs = [...sel.querySelectorAll('[data-sel-tab]')];
    let current = 0;
    const show = (i) => {
      current = (i + cards.length) % cards.length;
      cards.forEach((c, j) => c.classList.toggle('is-on', j === current));
      tabs.forEach((t, j) => t.setAttribute('aria-pressed', String(j === current)));
    };
    tabs.forEach((t) => t.addEventListener('click', () => show(Number(t.dataset.selTab))));
    sel.querySelectorAll('[data-sel-step]').forEach((b) => b.addEventListener('click', () => show(current + Number(b.dataset.selStep))));
    sel.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') show(current + 1);
      else if (e.key === 'ArrowLeft') show(current - 1);
    });
    let x = null;
    sel.addEventListener('touchstart', (e) => { x = e.touches[0].clientX; }, { passive: true });
    sel.addEventListener('touchend', (e) => {
      const dx = x === null ? 0 : e.changedTouches[0].clientX - x;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
      x = null;
    });
    sel.classList.add('is-ready');
    show(0);
  }
}

// Карточки машин крутятся при наведении, фокусе или касании: восемь заранее отрисованных ракурсов.
function initSpin() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.model-card').forEach((card) => {
    const shot = card.querySelector('[data-spin]');
    if (!shot) return;
    let layer = null;
    let timer = 0;
    const on = () => {
      clearTimeout(timer);
      if (layer) { card.classList.add('is-spinning'); return; }
      const img = new Image();
      img.onload = () => {
        layer = document.createElement('i');
        layer.className = 'spin';
        layer.style.backgroundImage = `url("${img.src}")`;
        shot.appendChild(layer);
        card.classList.add('is-spinning');
      };
      img.src = shot.dataset.spin;
    };
    const off = (delay = 0) => { timer = setTimeout(() => card.classList.remove('is-spinning'), delay); };
    card.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') on(); });
    card.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') off(); });
    card.addEventListener('focus', on);
    card.addEventListener('blur', () => off());
    card.addEventListener('touchstart', on, { passive: true });
    card.addEventListener('touchend', () => off(1600), { passive: true });
  });
}

/**
 * Атрибуция рекламы: UTM, yclid, gclid и referrer. Первый клик запоминается
 * на сессию, чтобы заявка не теряла источник, даже если человек ушёл
 * на другую страницу и вернулся.
 */
function captureAttribution() {
  const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'yclid', 'gclid'];
  const params = new URLSearchParams(location.search);
  const found = {};
  keys.forEach((k) => {
    const v = params.get(k);
    if (v) found[k] = v;
  });

  if (Object.keys(found).length === 0) {
    try {
      return JSON.parse(sessionStorage.getItem('attribution') || '{}');
    } catch {
      return {};
    }
  }

  found.landing = location.pathname;
  found.referrer = document.referrer || '';
  found.capturedAt = new Date().toISOString();
  try {
    sessionStorage.setItem('attribution', JSON.stringify(found));
  } catch {
    /* приватный режим — просто не сохраняем */
  }
  return found;
}

/** Цель в Метрике. Молча выходит, если счётчик не подключён или нет согласия. */
function reachGoal(name, params) {
  try {
    const node = document.getElementById('analytics-config');
    const id = node ? JSON.parse(node.textContent || '{}').ymId : '';
    if (id && window.ym) window.ym(Number(id), 'reachGoal', name, params);
  } catch {
    /* аналитика не должна ломать интерфейс */
  }
}

function initGoalTracking() {
  document.addEventListener('click', (event) => {
    const phone = event.target.closest('a[href^="tel:"]');
    if (phone) reachGoal('phone_click');
  });

  document.addEventListener('vin:checked', (event) => {
    reachGoal('vin_check', { status: event.detail?.status || 'unknown' });
  });

  document.addEventListener('quiz:complete', (event) => {
    reachGoal('quiz_complete', { choice: event.detail?.choice || 'unknown' });
  });
}

function initLeadForm() {
  const form = document.querySelector('[data-lead-form]');
  if (!form) return;

  const status = form.querySelector('[data-form-status]');
  const pose = form.querySelector('[data-form-pose]');
  const mood = (name) => {
    if (!pose) return;
    pose.hidden = !name;
    if (name) pose.src = asset(`mascot-${name}.webp`);
  };
  const endpoint = (form.dataset.endpoint || '').trim();

  const digits = (value) => (value || '').replace(/\D/g, '');
  const say = (text, kind) => {
    if (!status) return;
    status.textContent = text;
    status.classList.remove('ok', 'warn', 'error');
    if (kind) status.classList.add(kind);
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);

    // Honeypot: заполненное поле — почти наверняка бот. Молча «успех»,
    // чтобы не подсказывать боту, что его поймали.
    if ((data.get('company') || '').trim() !== '') return;

    const name = (data.get('name') || '').trim();
    const phone = digits(data.get('phone'));
    const consent = data.get('consent');

    mood('');
    if (name.length < 2 || phone.length < 10) {
      say(form.dataset.msgError || 'Проверьте имя и телефон.', 'error');
      return;
    }
    if (!consent) {
      say(form.dataset.msgError || 'Нужно согласие на обработку данных.', 'error');
      return;
    }

    const payload = {
      name,
      phone,
      comment: (data.get('comment') || '').trim(),
      source: data.get('source') || location.pathname,
      consent: true,
      page: location.href,
      sentAt: new Date().toISOString(),
      attribution: captureAttribution(),
    };

    // Пока шлюз не подключён, форма работает в демо-режиме: заявка
    // не покидает браузер, но пользователь получает понятный ответ.
    if (!endpoint) {
      console.info('Демо-режим формы, заявка не отправлена:', payload);
      say(form.dataset.msgOk || 'Сайт в тестовом режиме, заявка не отправлена.', 'warn');
      mood('stall');
      return;
    }

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      say(form.dataset.msgOk || 'Спасибо! Заявка принята.', 'ok');
      mood('sent');
      form.reset();
    } catch (error) {
      console.error('Не удалось отправить заявку', error);
      mood('stall');
      say(form.dataset.msgError || 'Не удалось отправить. Позвоните нам.', 'error');
    }
  });
}

/**
 * Согласие на аналитику и отложенная загрузка внешних сервисов.
 * Ничего не грузим до решения пользователя: это и приватность, и скорость.
 */
function initCookieConsent() {
  const banner = document.querySelector('[data-cookie]');
  const configNode = document.getElementById('analytics-config');
  if (!configNode) return;

  let config = {};
  try {
    config = JSON.parse(configNode.textContent || '{}');
  } catch {
    return;
  }

  const KEY = 'cookie_consent_v1';
  const saved = localStorage.getItem(KEY);

  const loadAnalytics = () => {
    if (config.ymId) {
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://mc.yandex.ru/metrika/tag.js';
      script.onload = () => {
        window.ym?.(Number(config.ymId), 'init', {
          clickmap: true,
          trackLinks: true,
          accurateTrackBounce: true,
          webvisor: false,
        });
      };
      document.head.appendChild(script);
    }

    // Коллтрекинг подключается тем же принципом: только после согласия.
    if (config.calltracking && config.calltrackingScript) {
      const script = document.createElement('script');
      script.async = true;
      script.src = config.calltrackingScript;
      document.head.appendChild(script);
    }
  };

  if (saved === 'yes') {
    loadAnalytics();
    return;
  }
  if (saved === 'no' || !banner) return;

  banner.hidden = false;
  banner.querySelector('[data-cookie-accept]')?.addEventListener('click', () => {
    localStorage.setItem(KEY, 'yes');
    banner.hidden = true;
    loadAnalytics();
  });
  banner.querySelector('[data-cookie-decline]')?.addEventListener('click', () => {
    localStorage.setItem(KEY, 'no');
    banner.hidden = true;
  });
}

/**
 * Квиз подбора. Без цен: результат — рекомендованный формат и приглашение
 * к разговору. Шаги лежат в HTML, здесь только навигация и подсчёт.
 */
function initQuiz() {
  const quiz = document.querySelector('[data-quiz]');
  if (!quiz) return;

  const steps = Array.from(quiz.querySelectorAll('.quiz-step'));
  const bar = quiz.querySelector('.quiz-progress span');
  const next = quiz.querySelector('[data-quiz-next]');
  const back = quiz.querySelector('[data-quiz-back]');
  const result = quiz.querySelector('.quiz-result');
  const resultText = quiz.querySelector('[data-quiz-result-text]');
  let current = 0;

  const show = (index) => {
    current = Math.max(0, Math.min(index, steps.length - 1));
    steps.forEach((step, i) => step.classList.toggle('active', i === current));
    if (bar) bar.style.width = `${((current + 1) / steps.length) * 100}%`;
    if (back) back.disabled = current === 0;
    if (next) next.hidden = current === steps.length - 1;
  };

  const collect = () => {
    const answers = {};
    steps.forEach((step) => {
      const checked = step.querySelector('input:checked');
      if (checked) answers[checked.name] = checked.value;
    });
    return answers;
  };

  const finish = () => {
    const answers = collect();
    // Тексты результата приходят из шаблона на языке страницы.
    const choice = answers.goal || 'credit';
    // Без стажа или с чужими правами формат не советуем: платить пришлось бы, а возить нельзя.
    let text = result?.dataset[choice] || result?.dataset.credit || '';
    let suits = true;
    if (answers.experience && answers.experience !== 'more3') { text = result?.dataset.stazh || text; suits = false; }
    else if (answers.rights === 'other') { text = result?.dataset.rights || text; suits = false; }
    if (resultText) resultText.textContent = text;
    const pose = quiz.querySelector('[data-quiz-pose]');
    if (pose) pose.src = asset(`mascot-${suits ? 'yes' : 'no'}.webp`);
    quiz.querySelector('.quiz-form')?.classList.add('quiz-hidden');
    result?.classList.add('show');
    document.dispatchEvent(new CustomEvent('quiz:complete', { detail: { choice } }));
  };

  next?.addEventListener('click', () => {
    const step = steps[current];
    if (step?.querySelector('input') && !step.querySelector('input:checked')) {
      step.querySelector('input')?.focus();
      return;
    }
    if (current === steps.length - 1) finish();
    else show(current + 1);
  });

  back?.addEventListener('click', () => show(current - 1));
  show(0);
}

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function initLenis() {
  if (prefersReducedMotion || typeof window.Lenis !== 'function') return;
  const lenis = new window.Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 0.95,
  });
  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);

  // Якорные ссылки ведём через Lenis, чтобы не было рывка.
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute('href');
    if (!id || id === '#') return;
    const target = document.querySelector(id);
    if (!target) return;
    event.preventDefault();
    lenis.scrollTo(target, { offset: -84 });
  });
}

function initCounters() {
  const nodes = Array.from(document.querySelectorAll('[data-count]'));
  if (!nodes.length) return;
  if (prefersReducedMotion) {
    nodes.forEach((n) => { n.textContent = n.dataset.count; });
    return;
  }
  const animate = (el) => {
    const target = Number(el.dataset.count) || 0;
    const duration = 900;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      animate(entry.target);
      io.unobserve(entry.target);
    });
  }, { threshold: 0.4 });
  nodes.forEach((n) => {
    n.textContent = '0';
    io.observe(n);
  });
}

function initTilt() {
  if (prefersReducedMotion) return;
  const cards = Array.from(document.querySelectorAll('[data-tilt]'));
  cards.forEach((card) => {
    let raf = 0;
    card.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const rect = card.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        card.style.setProperty('--ry', `${(px - 0.5) * 8}deg`);
        card.style.setProperty('--rx', `${(0.5 - py) * 8}deg`);
      });
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--rx', '0deg');
    });
  });
}

function initMagnetic() {
  if (prefersReducedMotion) return;
  const buttons = Array.from(document.querySelectorAll('.btn-magnetic'));
  buttons.forEach((btn) => {
    btn.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const rect = btn.getBoundingClientRect();
      const x = event.clientX - (rect.left + rect.width / 2);
      const y = event.clientY - (rect.top + rect.height / 2);
      btn.style.setProperty('--mx', `${x * 0.18}px`);
      btn.style.setProperty('--my', `${y * 0.28}px`);
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.setProperty('--mx', '0px');
      btn.style.setProperty('--my', '0px');
    });
  });
}

initNavigation();
initFilters();
initPicker();
initSectionBlocks();
initSpin();
initLeadForm();
initCookieConsent();
initGoalTracking();
initQuiz();
initVinCheck(document);
initLenis();
initCounters();
initTilt();
initMagnetic();
