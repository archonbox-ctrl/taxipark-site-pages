/**
 * Проверка автомобиля по VIN.
 *
 * Логика намеренно вынесена в чистые функции без DOM: их можно прогнать
 * в Node (`node --test tests/`) и убедиться, что вердикты не зависят от вёрстки.
 * Данные приходят из JSON-блока в странице, поэтому проверка работает
 * без сети и без отправки VIN на сервер.
 */

// С русской раскладкой водитель набирает буквы, неотличимые от латинских. Буквы O в VIN не бывает: это ноль.
const LOOKALIKE = { А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', Р: 'P', С: 'C', Т: 'T', У: 'Y', Х: 'X', О: '0', O: '0' };

function latinize(raw) {
  return String(raw ?? '')
    .toUpperCase()
    .replace(/[АВЕКМНРСТУХОO]/g, (char) => LOOKALIKE[char]);
}

/** Оставляет только латиницу и цифры, приводит к верхнему регистру. */
export function normalizeVin(raw) {
  return latinize(raw).replace(/[^A-Z0-9]/g, '');
}

/** WMI — первые три символа VIN. */
export function wmiOf(raw) {
  return normalizeVin(raw).slice(0, 3);
}

/** Модели, у которых код производителя совпадает с введённым. */
export function findMatches(models, rawVin) {
  const wmi = wmiOf(rawVin);
  if (wmi.length < 3) return [];
  return models.filter((model) => Array.isArray(model.wmi) && model.wmi.includes(wmi));
}

/**
 * Возвращает структурированный вердикт.
 * status: retype | too_short | not_found | found
 * selected — модель, которую пользователь выбрал вручную (если выбрал).
 */
export function checkVehicle(models, rawVin, selectedPath = '') {
  // Молча выброшенная буква сдвигает код и даёт ложное «не возьмут».
  if (/(?![A-Z])\p{L}/u.test(latinize(rawVin))) {
    return { status: 'retype', vin: '', wmi: '' };
  }
  const vin = normalizeVin(rawVin);
  if (vin.length < 3) {
    return { status: 'too_short', vin, wmi: '' };
  }

  const wmi = vin.slice(0, 3);
  const matches = findMatches(models, vin);
  const selected = selectedPath
    ? models.find((model) => model.path === selectedPath)
    : undefined;

  if (matches.length === 0) {
    return { status: 'not_found', vin, wmi, selected };
  }

  return { status: 'found', vin, wmi, matches };
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Собирает HTML результата. Все подписи берутся из ui (i18n.json). */
export function formatResult(result, ui = {}) {
  const label = (key) => escapeHtml(ui[key] ?? '');

  if (result.status === 'too_short') {
    return `<p>${label('empty')}</p>`;
  }
  if (result.status === 'retype') {
    return `<p>${label('retype')}</p>`;
  }

  const found = result.status === 'found';
  const list = found
    ? `<ul>${result.matches
        .map((model) => `<li><a href="${escapeHtml(model.path)}">${escapeHtml(model.brand)} ${escapeHtml(model.model)}</a></li>`)
        .join('')}</ul>`
    : `<p>${label('except')}</p>`;
  const href = found ? '#zayavka' : escapeHtml(ui.quiz ?? '');

  return [
    `<div class="verdict ${found ? 'yes' : 'no'}">`,
    `<img class="verdict-pose" src="${new URL(`../img/mascot-${found ? 'yes' : 'no'}.webp`, import.meta.url).href}" alt="" width="${found ? 308 : 207}" height="600">`,
    `<h3>${label(found ? 'yes' : 'no')}</h3>`,
    `<p class="verdict-tip">${label(found ? 'yesTip' : 'noTip')}</p>`,
    `<a class="btn" href="${href}">${label(found ? 'yesBtn' : 'noBtn')}</a>`,
    '</div>',
    list,
    `<p class="check-hint">VIN ${escapeHtml(result.wmi)}… · ${label('hint')}</p>`,
  ].join('');
}

/**
 * Подключает виджет на странице. Если данных нет — молча выходит:
 * страница без чекера должна оставаться рабочей.
 */
export function initVinCheck(root = document) {
  const form = root.querySelector('[data-vin-form]');
  const resultBox = root.querySelector('[data-vin-result]');
  const modelsNode = root.getElementById?.('models-data') ?? root.querySelector('#models-data');
  const uiNode = root.querySelector('#check-ui');
  if (!form || !resultBox || !modelsNode) return;

  let models = [];
  let ui = {};
  try {
    models = JSON.parse(modelsNode.textContent || '[]');
    ui = uiNode ? JSON.parse(uiNode.textContent || '{}') : {};
  } catch (error) {
    console.warn('VIN-чекер: не удалось прочитать данные', error);
    return;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const result = checkVehicle(models, data.get('vin'), data.get('model'));
    resultBox.innerHTML = formatResult(result, ui);
    resultBox.hidden = false;
    document.dispatchEvent(new CustomEvent('vin:checked', { detail: { status: result.status } }));
    resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}
