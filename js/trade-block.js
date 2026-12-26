/* Bloque «comercio exterior» de una ficha de producto: exportaciones e importaciones de un pais de la UE (Eurostat Comext, data/views/trade-products/<CC>.json). Plegado.
   Uso: DITradeBlock.html(doc, cc, codigo, idioma, {name: nombreDelPais, note: aviso del codigo, open: true}) */
(function (global) {
  var T = {
    es: { h: 'Comercio exterior · {c}', how: 'En valor. Código de aduana {k}. Incluye el comercio dentro de la UE y la reexportación.', exp: 'Exportaciones', imp: 'Importaciones', tot: 'Total {y}', more: 'Ver el mapa y la evolución', src: 'Fuente' },
    en: { h: 'Foreign trade · {c}', how: 'By value. Customs code {k}. Includes intra-EU trade and re-exports.', exp: 'Exports', imp: 'Imports', tot: 'Total {y}', more: 'See the map and the trend', src: 'Source' },
    fr: { h: 'Commerce extérieur · {c}', how: 'En valeur. Code douanier {k}. Inclut le commerce intra-UE et les réexportations.', exp: 'Exportations', imp: 'Importations', tot: 'Total {y}', more: 'Voir la carte et l’évolution', src: 'Source' },
    it: { h: 'Commercio estero · {c}', how: 'In valore. Codice doganale {k}. Include il commercio intra-UE e le riesportazioni.', exp: 'Esportazioni', imp: 'Importazioni', tot: 'Totale {y}', more: 'Vedi la mappa e l’andamento', src: 'Fonte' }
  };
  var LOC = { es: 'es-ES', en: 'en-GB', fr: 'fr-FR', it: 'it-IT' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function cname(c, lg) { var i = c === 'EL' ? 'GR' : c === 'UK' ? 'GB' : c; try { return new Intl.DisplayNames([LOC[lg]], { type: 'region' }).of(i) || c; } catch (e) { return c; } }
  function nf(v, d, lg) { try { return v.toLocaleString(LOC[lg], { minimumFractionDigits: d, maximumFractionDigits: d }); } catch (e) { return v.toFixed(d); } }
  function node(doc, cc, code) { var r = doc && doc.reporters && doc.reporters[cc]; return r && r[code] || null; }
  function row(a, b) { return '<div class="di-info-stat-row"><span>' + a + '</span><span>' + b + '</span></div>'; }
  function body(doc, cc, code, lg, o) {
    var TK = node(doc, cc, code); if (!TK) return '';
    var t = T[lg] || T.es, ty = doc.years, ti = ty.length - 1;
    var me = function (v) { return nf(v, v >= 100 ? 0 : v >= 1 ? 1 : 2, lg) + ' M€'; };
    var side = function (dir) {
      var x = TK[dir]; if (!x || !x.world || x.world[ti] == null) return '';
      var v = x.world[ti], pv = x.world[ti - 1], ch = pv ? (v / pv - 1) * 100 : null, ps = (x.partners || []).filter(function (p) { return p.v && p.v[ti] > 0; }).slice(0, 5);
      return '<h3 class="di-info-card-title gb-sub" style="margin-top:14px">' + t[dir] + '</h3><div class="di-info-stat-list" style="max-width:640px">' +
        row(t.tot.replace('{y}', ty[ti]), '<b>' + me(v) + '</b>' + (pv ? ' · ' + ty[ti - 1] + ': ' + me(pv) + (ch == null ? '' : ' (' + (ch > 0 ? '+' : ch < 0 ? '−' : '') + nf(Math.abs(ch), 0, lg) + ' %)') : '')) +
        ps.map(function (p, j) { return row((['🥇', '🥈', '🥉'][j] || (j + 1) + '.') + ' ' + esc(cname(p.c, lg)), me(p.v[ti])); }).join('') + '</div>';
    };
    var k = code.split('-').join(' + ');
    return '<p class="di-field-hint" style="margin:8px 0 0">' + (o && o.note ? esc(o.note.charAt(0).toUpperCase() + o.note.slice(1)) + '. ' : '') + esc(t.how.replace('{k}', k)) + '</p>' + side('exp') + side('imp') +
      '<p style="margin:10px 0 0"><a href="comercio-pais.html?c=' + cc + '&amp;p=' + code + '">' + esc(t.more) + '</a></p><p class="di-movers-hint" style="margin:8px 0 0">' + esc(t.src) + ': <a href="https://ec.europa.eu/eurostat/web/international-trade-in-goods" target="_blank" rel="noopener noreferrer">Eurostat, Comext</a></p>';
  }
  function title(cc, lg, o) { return (T[lg] || T.es).h.replace('{c}', o && o.name || cname(cc, lg)); }
  function html(doc, cc, code, lg, o) {
    var b = body(doc, cc, code, lg, o); if (!b) return '';
    return '<section class="di-card ps-rm wp-card gb-card vg-card"><details class="vg-trade"><summary><h2 class="ps-rm-h" style="display:inline">' + esc(title(cc, lg, o)) + '</h2></summary>' + b + '</details></section>';
  }
  global.DITradeBlock = { html: html, body: body, has: node, cname: cname };
})(window);
