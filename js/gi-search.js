/* Dehesa Index — buscador de denominaciones de origen (portada de /denominaciones/). ES5, sin librerias.
   Lee la configuracion de la propia pagina (#gi-cfg: idioma, textos, paises) y el indice data/gi/search.json, que se pide solo al usar el buscador.
   Cada resultado lleva a la ficha de la denominacion (si existe en este idioma) o a su fila en la pagina del pais. */
(function () {
  'use strict';
  var cfgEl = document.getElementById('gi-cfg'), q = document.getElementById('gi-q');
  if (!cfgEl || !q) return;
  var cfg;
  try { cfg = JSON.parse(cfgEl.textContent); } catch (e) { return; }
  var cSel = document.getElementById('gi-c'), pSel = document.getElementById('gi-p'), tBox = document.getElementById('gi-t'),
    nEl = document.getElementById('gi-n'), resEl = document.getElementById('gi-res'), moreBtn = document.getElementById('gi-more');
  var T = cfg.T, PAGE = 40, DATA = null, loading = false, failed = false, shown = PAGE, ty = '';
  var CMAP = {}; cfg.cs.forEach(function (c, i) { CMAP[i] = c; });
  var CATS = {}; cfg.catk.forEach(function (k) { CATS[k] = 1; });

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function norm(s) {
    s = String(s).toLowerCase();
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return s.replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ı/g, 'i').replace(/[^a-z0-9\u0370-\u03ff\u0400-\u04ff\u4e00-\u9fff]+/g, ' ').replace(/^ +| +$/g, '');
  }
  function prodLabel(p) { return cfg.kinds[p] || cfg.cats[p] || p; }
  function kindOf(p) { return CATS[p] ? 'food' : p; }

  function drawTypes() {
    var h = '<button type="button" class="di-gi-chip' + (ty === '' ? ' active' : '') + '" data-t="">' + esc(T.allt) + '</button>';
    cfg.tyList.slice(0, 2).forEach(function (x, i) { h += '<button type="button" class="di-gi-chip' + (ty === String(i) ? ' active' : '') + '" data-t="' + i + '">' + esc(cfg.ty[x]) + '</button>'; });
    tBox.innerHTML = h;
  }

  function load() {
    if (DATA || loading) return;
    loading = true; nEl.textContent = T.loading;
    fetch(cfg.up + 'data/gi/search.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
      DATA = j.items.map(function (it) { return { n: it[0], tr: it[1], c: it[2], p: it[3], t: it[4], y: it[5], s: it[6], k: norm(it[0] + ' ' + it[1]) }; });
      loading = false; shown = PAGE; run();
    }).catch(function () { loading = false; failed = true; nEl.textContent = T.err; });
  }

  function hrefOf(it) {
    var c = CMAP[it.c]; if (!c) return '#';
    return c[2] + '/' + (cfg.detail ? it.s + '/' : '#' + it.s);
  }

  function run() {
    drawTypes();
    var qs = norm(q.value), cc = cSel.value, pp = pSel.value;
    if (!qs && !cc && !pp && ty === '') { resEl.innerHTML = ''; moreBtn.hidden = true; nEl.textContent = T.hint; return; }
    if (!DATA) { load(); return; }
    var toks = qs ? qs.split(' ') : [], first = toks[0] || '';
    var L = DATA.filter(function (it) {
      if (cc && cfg.cs[it.c][0] !== cc) return false;
      if (pp && !(pp === 'food' ? CATS[it.p] : it.p === pp)) return false;
      if (ty !== '' && String(it.t) !== ty) return false;
      for (var i = 0; i < toks.length; i++) if (it.k.indexOf(toks[i]) < 0) return false;
      return true;
    });
    if (first) L.sort(function (a, b) {
      var pa = a.k.indexOf(first) === 0 ? 0 : 1, pb = b.k.indexOf(first) === 0 ? 0 : 1;
      return pa !== pb ? pa - pb : a.n.localeCompare(b.n, cfg.loc);
    });
    nEl.textContent = L.length === 0 ? T.none : L.length === 1 ? T.one : T.res.replace('{n}', L.length.toLocaleString(cfg.loc));
    var page = L.slice(0, shown);
    resEl.innerHTML = page.map(function (it) {
      var c = CMAP[it.c], tag = cfg.tyList[it.t];
      return '<li class="di-gi-item"><a class="di-gi-name" href="' + esc(hrefOf(it)) + '">' + esc(it.n) + '</a> <span class="di-gi-tag di-gi-' + esc(tag) + '">' + esc(cfg.ty[tag]) + '</span> <span class="di-gi-year">' + esc(prodLabel(it.p)) + ' · ' + esc(c ? c[1] : '') + (it.y ? ' · ' + esc(T.since) + ' ' + it.y : '') + '</span></li>';
    }).join('');
    moreBtn.hidden = L.length <= shown;
    moreBtn.setAttribute('data-n', L.length);
  }

  function reset() { shown = PAGE; run(); }
  q.addEventListener('input', function () { load(); reset(); });
  q.addEventListener('focus', load);
  cSel.addEventListener('change', function () { load(); reset(); });
  pSel.addEventListener('change', function () { load(); reset(); });
  tBox.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('button') : null; if (!b) return;
    ty = b.getAttribute('data-t'); reset();
  });
  moreBtn.addEventListener('click', function () { shown += PAGE; run(); });
  // enlaces con filtros: ?q=rioja&c=ES&p=wine
  try {
    var m, u = location.search;
    if ((m = /[?&]q=([^&]*)/.exec(u))) q.value = decodeURIComponent(m[1].replace(/\+/g, ' '));
    if ((m = /[?&]c=([A-Z]{2})/.exec(u))) cSel.value = m[1];
    if ((m = /[?&]p=([a-z]+)/.exec(u))) pSel.value = m[1];
  } catch (e) { /* sin filtros en la URL */ }
  drawTypes();
  if (q.value || cSel.value || pSel.value) load();
})();
