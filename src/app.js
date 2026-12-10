import { call, manage, parseRoute, saveAddress, loadAddress } from './api.js';
const $ = id => document.getElementById(id);
const editor = $('editor');
let address = '';
let editing = null;
let connected = false;
let busy = false;
function message(text, error = false) { $('message').textContent = text; $('message').className = error ? 'error' : ''; }
function setConnected(value) { connected = value; $('connection').textContent = value ? 'Подключён' : 'Не подключён'; $('connection').classList.toggle('online', value); controls(); }
function controls() { $('save').disabled = !connected || busy; $('refresh').disabled = !connected || busy; $('connect').querySelector('button').disabled = busy; }
async function run(action) { if (busy) return; busy = true; controls(); try { await action(); } catch (e) { message(e.message, true); } finally { busy = false; controls(); } }
function reset() { editing = null; editor.reset(); $('save').textContent = 'Создать маршрут'; }
function fill(route) { editing = route.id; for (const key of ['method', 'path', 'status', 'delay']) editor.elements[key].value = route[key]; editor.elements.body.value = JSON.stringify(route.body, null, 2); $('save').textContent = 'Сохранить изменения'; }
function button(text, fn, className = 'secondary') { const b = document.createElement('button'); b.type = 'button'; b.className = className; b.textContent = text; b.addEventListener('click', fn); return b; }
async function refresh() {
  const routes = await manage(address, '/api/routes');
  $('count').textContent = routes.length;
  $('routes').replaceChildren();
  if (!routes.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'Нет маршрутов. Создайте первый слева.'; $('routes').append(p); }
  for (const r of routes) {
    const row = document.createElement('article'); row.className = 'route';
    const title = document.createElement('div'); title.className = 'route-title';
    const method = document.createElement('span'); method.className = 'method'; method.textContent = r.method;
    const path = document.createElement('strong'); path.textContent = '/mock' + r.path;
    const meta = document.createElement('small'); meta.textContent = `HTTP ${r.status} · ${r.delay} мс`;
    title.append(method, path, meta);
    const actions = document.createElement('div'); actions.className = 'route-actions';
    actions.append(button('Проверить', () => run(async () => {
      const start = performance.now(); $('result-meta').textContent = 'Выполняется запрос…'; $('result').textContent = '—';
      try { const result = await call(address, '/mock' + r.path, r.method); $('result-meta').textContent = `HTTP ${result.status} · ${Math.round(performance.now() - start)} мс`; $('result').textContent = result.data === null ? '(пустой ответ или JSON null)' : JSON.stringify(result.data, null, 2); } catch (e) { $('result-meta').textContent = 'Ошибка запроса'; throw e; }
    })), button('Изменить', () => { if (!busy) fill(r); }), button('Удалить', () => run(async () => {
      if (!confirm(`Удалить ${r.method} ${r.path}?`)) return;
      await manage(address, '/api/routes/' + r.id, 'DELETE'); if (editing === r.id) reset(); await refresh(); message('Маршрут удалён');
    }), 'danger'));
    row.append(title, actions); $('routes').append(row);
  }
}
async function connect() {
  setConnected(false); reset(); $('routes').textContent = ''; $('count').textContent = '0'; $('result').textContent = '—'; $('result-meta').textContent = 'Выберите маршрут.';
  address = saveAddress(localStorage, $('address').value); $('address').value = address;
  try { const health = await manage(address, '/health'); if (health?.ok !== true) throw new Error('Сервер не распознан'); await refresh(); setConnected(true); message('Соединение установлено'); } catch (e) { message('Не удалось подключиться: ' + e.message, true); }
}
$('connect').addEventListener('submit', e => { e.preventDefault(); run(connect); });
$('refresh').addEventListener('click', () => run(refresh)); $('reset').addEventListener('click', () => { if (!busy) reset(); });
editor.addEventListener('submit', e => { e.preventDefault(); if (!connected) return; run(async () => { const route = parseRoute(Object.fromEntries(new FormData(editor))); await manage(address, editing ? '/api/routes/' + editing : '/api/routes', editing ? 'PUT' : 'POST', route); reset(); await refresh(); message('Маршрут сохранён'); }); });
$('address').value = loadAddress(localStorage); if ($('address').value) run(connect);
