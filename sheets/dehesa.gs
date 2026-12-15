/**
 * Dehesa Index para Google Sheets  (dehesaindex.com/hojas-de-calculo)
 * Pega este código en Extensiones > Apps Script, guarda, y usa =DEHESA("maiz";"us") en cualquier celda.
 * Los datos vienen de la API pública de Dehesa Index (sin clave). Cita siempre la fuente de cada dato:
 * =DEHESA("maiz";"us";"fuente") y =DEHESA("maiz";"us";"atribucion") te dan el texto exacto.
 */
var DEHESA_BASE = 'https://dehesaindex.com/data/api/v1/';
var DEHESA_TTL = 6 * 60 * 60; // segundos que se guarda la copia (la API se actualiza como mucho cada día)

var DEHESA_REGIONES = { us: 'us', usa: 'us', eeuu: 'us', 'ee.uu.': 'us', 'estados unidos': 'us', 'united states': 'us',
  eu: 'eu', ue: 'eu', europa: 'eu', europe: 'eu', 'union europea': 'eu', 'european union': 'eu',
  uk: 'uk', gb: 'uk', 'reino unido': 'uk', 'united kingdom': 'uk', ca: 'ca', canada: 'ca', 'canadá': 'ca' };
var DEHESA_CAMPOS = { valor: 'value', value: 'value', precio: 'value', price: 'value', fecha: 'date', date: 'date', unidad: 'unit', unit: 'unit',
  moneda: 'currency', currency: 'currency', cambio: 'changePct', change: 'changePct', anterior: 'previous', previous: 'previous',
  'fecha anterior': 'previousDate', fuente: 'sourceName', source: 'sourceName', atribucion: 'attribution', 'atribución': 'attribution', attribution: 'attribution',
  frecuencia: 'frequency', frequency: 'frequency' };

function dehesaNorm_(s) { return String(s).trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

/** Descarga latest.json una vez y guarda cada serie en la caché del script. */
function dehesaLatest_(id) {
  var cache = CacheService.getScriptCache(), hit = cache.get('dehesa:' + id);
  if (hit) return JSON.parse(hit);
  var resp = UrlFetchApp.fetch(DEHESA_BASE + 'latest.json', { muteHttpExceptions: true });
  if (resp.getResponseCode() !== 200) throw new Error('Dehesa Index no responde (' + resp.getResponseCode() + '). Prueba otra vez en unos minutos.');
  var list = JSON.parse(resp.getContentText()).series, found = null, put = {};
  list.forEach(function (x) { put['dehesa:' + x.id] = JSON.stringify(x); if (x.id === id) found = x; });
  var keys = Object.keys(put), i;
  for (i = 0; i < keys.length; i += 50) { var chunk = {}; keys.slice(i, i + 50).forEach(function (k) { chunk[k] = put[k]; }); cache.putAll(chunk, DEHESA_TTL); }
  if (!found) throw new Error('No existe la serie «' + id + '». Mira la lista en dehesaindex.com/api.');
  return found;
}

function dehesaId_(producto, region) {
  var r = DEHESA_REGIONES[dehesaNorm_(region)];
  if (!r) throw new Error('Región «' + region + '» desconocida: usa us, eu, uk o ca.');
  return r + '/' + dehesaNorm_(producto).replace(/[\s-]+/g, '_');
}

/**
 * Último dato publicado de un producto.
 * @param {string} producto  Código del producto, p. ej. "maiz", "trigo", "leche", "cerdo", "urea".
 * @param {string} region    "us", "eu", "uk" o "ca".
 * @param {string} campo     Opcional: "valor" (por defecto), "fecha", "unidad", "moneda", "cambio" (% frente al dato anterior), "anterior", "fuente", "atribucion".
 * @return El dato pedido.
 * @customfunction
 */
function DEHESA(producto, region, campo) {
  if (producto === undefined || region === undefined) throw new Error('Uso: =DEHESA("maiz";"us")');
  var f = DEHESA_CAMPOS[dehesaNorm_(campo || 'valor')];
  if (!f) throw new Error('Campo «' + campo + '» desconocido: valor, fecha, unidad, moneda, cambio, anterior, fuente o atribucion.');
  var x = dehesaLatest_(dehesaId_(producto, region)), v = x[f];
  return v === null || v === undefined ? '' : v;
}

/**
 * Historial de un producto: dos columnas (fecha, valor), de la más antigua a la más reciente.
 * @param {string} producto  Código del producto, p. ej. "maiz".
 * @param {string} region    "us", "eu", "uk" o "ca".
 * @param {number} n         Opcional: cuántos puntos devolver (los últimos n; por defecto 52).
 * @return Tabla de fecha y valor.
 * @customfunction
 */
function DEHESA_HISTORIAL(producto, region, n) {
  var id = dehesaId_(producto, region), count = Math.max(1, Math.min(5000, Number(n) || 52));
  var resp = UrlFetchApp.fetch(DEHESA_BASE + 'series/' + id + '.json', { muteHttpExceptions: true });
  if (resp.getResponseCode() === 404) throw new Error('No existe la serie «' + id + '». Mira la lista en dehesaindex.com/api.');
  if (resp.getResponseCode() !== 200) throw new Error('Dehesa Index no responde (' + resp.getResponseCode() + ').');
  return JSON.parse(resp.getContentText()).points.slice(-count);
}
