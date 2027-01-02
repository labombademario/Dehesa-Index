/* Dehesa Index — «Descargar imagen» en los graficos. Lo carga js/shared.js solo cuando aparece un grafico.
   Convierte el SVG visible en un PNG en el navegador (nada se envia) con el titulo del bloque, la leyenda, la fuente que haya junto
   al grafico y la direccion de la pagina, para que la cifra no circule sin origen. ES5. */
(function () {
  'use strict';
  var L = { es: ['Descargar imagen', 'No se pudo crear la imagen en este navegador.', 'Descargado el'], en: ['Download image', 'This browser could not create the image.', 'Downloaded on'],
    fr: ['Télécharger l’image', 'Ce navigateur n’a pas pu créer l’image.', 'Téléchargé le'], it: ['Scarica immagine', 'Il browser non è riuscito a creare l’immagine.', 'Scaricato il'] };
  var PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linejoin', 'stroke-linecap', 'opacity', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline', 'display', 'visibility'];
  var FONT = "'Public Sans',Helvetica,Arial,sans-serif";
  function lang() { var S = window.DehesaShared; return (S && S.getLang ? S.getLang() : document.documentElement.lang) || 'es'; }
  function t() { return L[lang()] || L.es; }
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  /* titulo: el de la pagina y el ultimo encabezado que precede al grafico */
  function titleOf(svg) {
    var h1 = document.querySelector('main h1') || document.querySelector('h1'), base = clean(h1 ? h1.textContent : document.title), last = '';
    [].forEach.call(document.querySelectorAll('main h2,main h3,main h4'), function (h) { if ((h.compareDocumentPosition(svg) & 4) && h.getBoundingClientRect().height && clean(h.textContent)) last = clean(h.textContent); });
    var d = svg.closest('details'), sm = d && d.querySelector('summary'), head = sm && clean((sm.querySelector('b,strong,h2,h3,h4,span') || sm).textContent);
    if (head && head.length < 90 && head !== base) last = last && last !== head && d.contains(svg) && d.querySelector('h2,h3,h4') ? head + ' · ' + last : head;
    return last && last !== base ? base + ' — ' + last : base;
  }
  function sourceOf(svg) {
    var n = svg.parentNode, k = 0;
    while (n && n !== document.body && n.tagName !== 'MAIN' && k++ < 4) {
      var els = n.querySelectorAll('p,small,div,span,li'), i, x;
      for (i = 0; i < els.length; i++) { x = clean(els[i].textContent); if (x.length < 320 && /^(Fuentes?|Sources?|Fonte|Fonti)\b/.test(x)) return x; }
      n = n.parentNode;
    }
    return '';
  }
  function background(el) {
    while (el && el.nodeType === 1) { var c = window.getComputedStyle(el).backgroundColor; if (c && c !== 'transparent' && !/, ?0\)$/.test(c)) return c; el = el.parentNode; }
    return '#ffffff';
  }
  function inline(from, to) {
    var cs = window.getComputedStyle(from), st = '', i, v;
    for (i = 0; i < PROPS.length; i++) { v = cs.getPropertyValue(PROPS[i]); if (v) st += PROPS[i] + ':' + v + ';'; }
    if (from.tagName === 'text' || from.tagName === 'tspan') st += 'font-family:' + FONT + ';';
    to.setAttribute('style', st); to.removeAttribute('class');
    for (i = 0; i < from.children.length; i++) inline(from.children[i], to.children[i]);
  }
  function legendOf(svg) {
    try { var sp = JSON.parse(svg.getAttribute('data-dh') || 'null'); return sp ? sp.s.filter(function (s) { return s.n; }).map(function (s) { var c = s.c, m = /^var\((--[\w-]+)(?:,\s*([^)]+))?\)$/.exec(c); if (m) c = clean(window.getComputedStyle(svg).getPropertyValue(m[1])) || m[2] || '#555'; return { n: s.n, c: c }; }) : []; } catch (e) { return []; }
  }
  function wrap(ctx, text, max) {
    var words = String(text).split(' '), lines = [], cur = '';
    words.forEach(function (w) { var nx = cur ? cur + ' ' + w : w; if (ctx.measureText(nx).width > max && cur) { lines.push(cur); cur = w; } else cur = nx; });
    if (cur) lines.push(cur); return lines;
  }
  function slug(s) { return clean(s).toLowerCase().normalize ? clean(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) : 'grafico'; }
  function fail() { window.alert(t()[1]); }
  function exportPng(svg) {
    var vb = svg.viewBox && svg.viewBox.baseVal, W = vb && vb.width ? vb.width : svg.getBoundingClientRect().width, H = vb && vb.height ? vb.height : svg.getBoundingClientRect().height;
    var copy = svg.cloneNode(true); inline(svg, copy);
    [].slice.call(copy.children).forEach(function (c) { if (c.tagName === 'g' && c.getAttribute('pointer-events') === 'none') copy.removeChild(c); });
    copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copy.setAttribute('width', W); copy.setAttribute('height', H); copy.removeAttribute('style');
    var url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml;charset=utf-8' })), img = new Image();
    var bg = background(svg), ink = window.getComputedStyle(document.body).color, title = titleOf(svg), src = sourceOf(svg), legend = legendOf(svg);
    img.onerror = function () { URL.revokeObjectURL(url); fail(); };
    img.onload = function () {
      try {
        var k = Math.max(1, 900 / W), w = Math.round(W * k), pad = 24, cv = document.createElement('canvas'), cx = cv.getContext('2d');
        cx.font = '700 20px ' + FONT; var tl = wrap(cx, title, w);
        cx.font = '12px ' + FONT; var now = new Date().toISOString().slice(0, 10);
        var foot = (src ? wrap(cx, src, w) : []).concat(wrap(cx, 'Dehesa Index · ' + location.host + location.pathname + location.search + ' · ' + t()[2] + ' ' + now, w));
        var rows = [], x = 0; cx.font = '13px ' + FONT;
        if (legend.length > 1) legend.forEach(function (s) { var wd = cx.measureText(s.n).width + 34; if (!rows.length || x + wd > w) { rows.push([]); x = 0; } rows[rows.length - 1].push({ s: s, x: x }); x += wd; });
        var h = pad * 2 + tl.length * 26 + 8 + Math.round(H * k) + rows.length * 20 + 10 + foot.length * 17;
        cv.width = (w + pad * 2) * 2; cv.height = h * 2; cx.scale(2, 2);
        cx.fillStyle = bg; cx.fillRect(0, 0, w + pad * 2, h);
        var y = pad; cx.textBaseline = 'top'; cx.fillStyle = ink; cx.font = '700 20px ' + FONT; tl.forEach(function (l) { cx.fillText(l, pad, y); y += 26; });
        y += 8; cx.drawImage(img, pad, y, w, Math.round(H * k)); y += Math.round(H * k);
        cx.font = '13px ' + FONT; rows.forEach(function (r) { r.forEach(function (it) { cx.fillStyle = it.s.c; cx.fillRect(pad + it.x, y + 4, 12, 4); cx.fillStyle = ink; cx.fillText(it.s.n, pad + it.x + 18, y); }); y += 20; });
        y += 10; cx.font = '12px ' + FONT; cx.fillStyle = ink; cx.globalAlpha = 0.72; foot.forEach(function (l) { cx.fillText(l, pad, y); y += 17; });
        URL.revokeObjectURL(url);
        cv.toBlob(function (b) {
          if (!b) { fail(); return; }
          var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (slug(title) || 'grafico') + '.png'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
        }, 'image/png');
      } catch (e) { fail(); }
    };
    img.src = url;
  }
  function isChart(svg) {
    if (svg.closest('a,button,nav,header,footer,[data-no-export],#di-overlay-root,.leaflet-container')) return false;
    if (!svg.getAttribute('viewBox')) return false;
    var r = svg.getBoundingClientRect(); return r.width >= 260 && r.height >= 70;
  }
  function decorate() {
    var list = document.querySelectorAll('main svg[data-dh], main svg[role="img"]'), i, svg, box, b;
    for (i = 0; i < list.length; i++) {
      svg = list[i]; box = svg.nextElementSibling;
      if (box && box.className.indexOf('di-img-dl') === 0) { if (box.firstChild.getAttribute('data-l') !== lang()) { box.firstChild.textContent = '⤓ ' + t()[0]; box.firstChild.setAttribute('data-l', lang()); } continue; }
      if (!isChart(svg)) continue;
      box = document.createElement('div'); box.className = 'di-img-dl no-print'; box.style.cssText = 'text-align:right;margin-top:4px';
      b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-l', lang()); b.textContent = '⤓ ' + t()[0];
      b.style.cssText = 'font:inherit;font-size:12px;background:none;border:1px solid var(--border,#e2ddd0);border-radius:6px;padding:4px 10px;cursor:pointer;color:var(--text-muted,#6b6558)';
      box.appendChild(b); svg.parentNode.insertBefore(box, svg.nextSibling);
    }
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.di-img-dl button') : null; if (!b) return;
    e.preventDefault(); var svg = b.parentNode.previousElementSibling; if (svg) exportPng(svg);
  });
  var tm = null;
  function later() { clearTimeout(tm); tm = setTimeout(decorate, 300); }
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('toggle', later, true); document.addEventListener('click', later, true); window.addEventListener('resize', later);
  window.DehesaChartExport = { decorate: decorate, exportPng: exportPng };
  decorate();
})();
