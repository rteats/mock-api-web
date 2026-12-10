export function normalizeAddress(value) {
  const input = value.trim();
  if (!input) throw new Error('Введите адрес сервера');
  const url = new URL(/^https?:\/\//i.test(input) ? input : `http://${input}`);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error('Укажите только адрес и порт сервера');
  return url.origin;
}
export function saveAddress(storage, value) {
  const address = normalizeAddress(value);
  storage.setItem('mock-api-address', address);
  return address;
}
export function loadAddress(storage) {
  return storage.getItem('mock-api-address') || '';
}
export function parseRoute(fields) {
  const { method, path, status, delay, body } = fields;
  if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) throw new Error('Неверный метод');
  if (!/^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(path) || path.length > 200) throw new Error('Введите путь, например /users');
  if (!String(status).trim() || !Number.isInteger(Number(status)) || Number(status) < 200 || Number(status) > 599) throw new Error('Код ответа должен быть от 200 до 599');
  if (!String(delay).trim() || !Number.isInteger(Number(delay)) || Number(delay) < 0 || Number(delay) > 5000) throw new Error('Задержка должна быть от 0 до 5000 мс');
  let parsed;
  try { parsed = JSON.parse(body); } catch { throw new Error('Некорректный JSON ответа'); }
  return { method, path, status: Number(status), delay: Number(delay), body: parsed };
}
export async function call(address, path, method = 'GET', body, fetcher = fetch) {
  const response = await fetcher(normalizeAddress(address) + path, { method, headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  let data = null;
  if (text) { try { data = JSON.parse(text); } catch { data = text; } }
  return { status: response.status, ok: response.ok, data };
}
export async function manage(address, path, method, body, fetcher = fetch) {
  const result = await call(address, path, method, body, fetcher);
  if (!result.ok) throw new Error(result.data?.error || `HTTP ${result.status}`);
  return result.data;
}
