/**
 * Проверка автомобиля по VIN.
 *
 * Логика намеренно вынесена в чистые функции без DOM: их можно прогнать
 * в Node (`node --test tests/`) и убедиться, что вердикты не зависят от вёрстки.
 * Данные приходят из JSON-блока в странице, поэтому проверка работает
 * без сети и без отправки VIN на сервер.
 */

/** Оставляет только латиницу и цифры, приводит к верхнему регистру. */
export function normalizeVin(raw) {
  return String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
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
 * status: too_short | not_found | found
 * selected — модель, которую пользователь выбрал вручную (если выбрал).
 */
export function checkVehicle(models, rawVin, selectedPath = '') {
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

  if (result.status === 'found') {
    const items = result.matches
      .map(
        (model) =>
          `<li><a href="${escapeHtml(model.path)}">${escapeHtml(model.brand)} ${escapeHtml(
            model.model
          )}</a> — ${escapeHtml(model.basis)}</li>`
      )
      .join('');
    return [
      `<h3>${label('found')}: WMI ${escapeHtml(result.wmi)}</h3>`,
      `<ul>${items}</ul>`,
      `<p class="check-hint">${label('hint')}</p>`,
    ].join('');
  }

  const alternatives = Array.isArray(ui.alts) && ui.alts.length
    ? `<ul>${ui.alts.map((text) => `<li>${escapeHtml(text)}</li>`).join('')}</ul>`
    : '';

  const selectedNote = result.selected
    ? `<p>${escapeHtml(result.selected.brand)} ${escapeHtml(result.selected.model)} — ${escapeHtml(
        result.selected.basis
      )}</p>`
    : '';

  return [
    `<h3>${label('notfound')}: WMI ${escapeHtml(result.wmi)}</h3>`,
    selectedNote,
    alternatives,
    `<p class="check-hint">${label('hint')}</p>`,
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
