/* Dehesa Index — Previsión del tiempo a 7 días en la ficha de región (region.html). ES5, sin librerías.
   Lee data/weather-forecast.json (scripts/update-weather-forecast.py, MET Norway Locationforecast, CC BY 4.0): un punto representativo por región,
   máxima, mínima y lluvia por día en hora local, y avisos con umbrales propios (helada, calor fuerte, lluvia intensa), que NO son avisos oficiales.
   Si el fichero tiene más de 30 horas o no hay previsión para la región, no se pinta nada (la previsión vieja engaña más que ayudar).
   region.js llama a window.DehesaRegionForecast(H) y recibe { T: título por idioma, mod: función del bloque }. */
(function (global) {
  'use strict';
  var MAX_AGE_H = 30;
  var T = {
    es: { whole: 'Comunidad', byProv: { ES: 'Elige provincia (el punto es su capital):', FR: 'Elige departamento:', IT: 'Elige provincia:' }, provAlerts: { ES: 'Provincias con avisos', FR: 'Departamentos con avisos', IT: 'Provincias con avisos' }, pointCap: 'Punto de la previsión: la capital, {where}{alt} (el interior queda en alta montaña). Es un solo punto, no una media.', pointIn: 'Punto de la previsión: un punto del interior, {where}{alt}. Es un solo punto, no una media.', pointProv: 'Punto de la previsión: la capital de la provincia, {where}{alt}. Es un solo punto, no una media de la provincia.', t: 'Previsión a 7 días', sub: 'Máxima, mínima y lluvia de cada día en un punto de la región, con avisos para el campo.', today: 'Hoy', from: 'desde las {h} h',
      max: 'Máx.', min: 'Mín.', rain: 'Lluvia', frost: 'Helada', heat: 'Calor fuerte', wet: 'Lluvia intensa', none: 'Sin avisos de helada, calor fuerte ni lluvia intensa en los próximos 7 días.',
      alerts: 'Avisos', point: 'Punto de la previsión: {where}{alt}. Es un solo punto dentro de la región, no una media: en zonas de montaña o de costa el tiempo puede ser muy distinto a pocos kilómetros.',
      alt: ', a {m} m de altitud', upd: 'Previsión del modelo de {d}.', stale: 'Esta región no se pudo actualizar en la última pasada: es la previsión anterior.',
      thr: 'Umbrales de Dehesa Index (no son avisos oficiales): helada si la mínima es de {f} o menos, calor fuerte si la máxima pasa de {h}, lluvia intensa si el día suma {r} o más.',
      off: 'Avisos oficiales: ', day0: 'El primer día solo cuenta desde la hora de la previsión.' },
    en: { whole: 'Region', byProv: { ES: 'Choose a province (the point is its capital):', FR: 'Choose a department:', IT: 'Choose a province:' }, provAlerts: { ES: 'Provinces with alerts', FR: 'Departments with alerts', IT: 'Provinces with alerts' }, pointCap: 'Forecast point: the capital, {where}{alt} (the interior is high mountain). It is a single point, not an average.', pointIn: 'Forecast point: a point inside the area, {where}{alt}. It is a single point, not an average.', pointProv: 'Forecast point: the provincial capital, {where}{alt}. It is a single point, not a province average.', t: '7-day forecast', sub: 'Daily high, low and rainfall at one point in the region, with farm alerts.', today: 'Today', from: 'from {h}:00',
      max: 'High', min: 'Low', rain: 'Rain', frost: 'Frost', heat: 'Extreme heat', wet: 'Heavy rain', none: 'No frost, extreme heat or heavy rain alerts in the next 7 days.',
      alerts: 'Alerts', point: 'Forecast point: {where}{alt}. It is a single point inside the region, not an average: in mountain or coastal areas the weather can differ a lot within a few kilometres.',
      alt: ', {m} m above sea level', upd: 'Model run of {d}.', stale: 'This region could not be updated in the last run: this is the previous forecast.',
      thr: 'Dehesa Index thresholds (not official warnings): frost when the low is {f} or below, extreme heat when the high is above {h}, heavy rain when the day totals {r} or more.',
      off: 'Official warnings: ', day0: 'The first day only counts from the time of the forecast.' },
    fr: { whole: 'Communauté', byProv: { ES: 'Choisissez une province (le point est son chef-lieu) :', FR: 'Choisissez un département :', IT: 'Choisissez une province :' }, provAlerts: { ES: 'Provinces avec alertes', FR: 'Départements avec alertes', IT: 'Provinces avec alertes' }, pointCap: 'Point de prévision : le chef-lieu, {where}{alt} (l’intérieur est en haute montagne). C’est un seul point, pas une moyenne.', pointIn: 'Point de prévision : un point à l’intérieur, {where}{alt}. C’est un seul point, pas une moyenne.', pointProv: 'Point de prévision : le chef-lieu de la province, {where}{alt}. C’est un seul point, pas une moyenne de la province.', t: 'Prévisions à 7 jours', sub: 'Maximum, minimum et pluie de chaque jour en un point de la région, avec des alertes pour l’agriculture.', today: 'Aujourd’hui', from: 'à partir de {h} h',
      max: 'Max.', min: 'Min.', rain: 'Pluie', frost: 'Gel', heat: 'Forte chaleur', wet: 'Pluie intense', none: 'Pas d’alerte de gel, de forte chaleur ni de pluie intense dans les 7 prochains jours.',
      alerts: 'Alertes', point: 'Point de prévision : {where}{alt}. C’est un seul point dans la région, pas une moyenne : en montagne ou sur la côte, le temps peut changer beaucoup en quelques kilomètres.',
      alt: ', à {m} m d’altitude', upd: 'Run du modèle du {d}.', stale: 'Cette région n’a pas pu être mise à jour au dernier passage : c’est la prévision précédente.',
      thr: 'Seuils de Dehesa Index (ce ne sont pas des alertes officielles) : gel si le minimum est de {f} ou moins, forte chaleur si le maximum dépasse {h}, pluie intense si la journée cumule {r} ou plus.',
      off: 'Alertes officielles : ', day0: 'Le premier jour ne compte qu’à partir de l’heure de la prévision.' },
    it: { whole: 'Comunità', byProv: { ES: 'Scegli una provincia (il punto è il capoluogo):', FR: 'Scegli un dipartimento:', IT: 'Scegli una provincia:' }, provAlerts: { ES: 'Province con avvisi', FR: 'Dipartimenti con avvisi', IT: 'Province con avvisi' }, pointCap: 'Punto della previsione: il capoluogo, {where}{alt} (l’interno è in alta montagna). È un solo punto, non una media.', pointIn: 'Punto della previsione: un punto all’interno, {where}{alt}. È un solo punto, non una media.', pointProv: 'Punto della previsione: il capoluogo della provincia, {where}{alt}. È un solo punto, non una media della provincia.', t: 'Previsioni a 7 giorni', sub: 'Massima, minima e pioggia di ogni giorno in un punto della regione, con avvisi per l’agricoltura.', today: 'Oggi', from: 'dalle {h}',
      max: 'Max.', min: 'Min.', rain: 'Pioggia', frost: 'Gelata', heat: 'Caldo intenso', wet: 'Pioggia intensa', none: 'Nessun avviso di gelata, caldo intenso o pioggia intensa nei prossimi 7 giorni.',
      alerts: 'Avvisi', point: 'Punto della previsione: {where}{alt}. È un solo punto nella regione, non una media: in montagna o sulla costa il tempo può cambiare molto in pochi chilometri.',
      alt: ', a {m} m di altitudine', upd: 'Corsa del modello del {d}.', stale: 'Questa regione non è stata aggiornata nell’ultimo passaggio: è la previsione precedente.',
      thr: 'Soglie di Dehesa Index (non sono allerte ufficiali): gelata se la minima è di {f} o meno, caldo intenso se la massima supera {h}, pioggia intensa se il giorno somma {r} o più.',
      off: 'Allerte ufficiali: ', day0: 'Il primo giorno conta solo dall’ora della previsione.' }
  };
  // servicio oficial de avisos de cada país (Meteoalarm reúne los de los servicios meteorológicos europeos)
  var OFF = { US: ['National Weather Service', 'https://www.weather.gov/'], CA: ['Environment Canada', 'https://weather.gc.ca/'], AU: ['Bureau of Meteorology', 'https://www.bom.gov.au/'],
    UY: ['INUMET', 'https://www.inumet.gub.uy/'], AR: ['Servicio Meteorológico Nacional', 'https://www.smn.gob.ar/'], ES: ['AEMET', 'https://www.aemet.es/'] };
  var EU = ['Meteoalarm', 'https://meteoalarm.org/'];
  var COL = { F: '#2b6cb0', H: '#b4341f', R: '#2a6f97' };
  var file = null;

  global.DehesaRegionForecast = function (H) {
    function t() { return T[H.lang()] || T.es; }
    function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
    function us(c) { return c === 'US'; }
    function temp(c, v) { return us(c) ? H.nf(v * 9 / 5 + 32, 0) + ' °F' : H.nf(v, 0) + ' °C'; }
    function deg(c, v) { var n = Math.round(us(c) ? v * 9 / 5 + 32 : v); return H.nf(n === 0 ? 0 : n, 0) + '°'; }  // sin «-0°»
    function rain(c, v) { return us(c) ? H.nf(v / 25.4, v > 0 && v < 2.54 ? 2 : 1) + ' in' : H.nf(v, v > 0 && v < 1 ? 1 : 0) + ' mm'; }
    function todayIn(tz) { try { return new Date().toLocaleDateString('en-CA', { timeZone: tz }); } catch (e) { return new Date().toISOString().slice(0, 10); } }
    function wd(iso) { var p = iso.split('-'); try { return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).toLocaleDateString(H.lang(), { weekday: 'short', day: 'numeric', timeZone: 'UTC' }); } catch (e) { return iso.slice(5); } }
    function chip(k, x) { return '<span style="display:inline-block;font-size:11px;font-weight:700;color:#fff;background:' + COL[k] + ';border-radius:3px;padding:1px 5px;margin:2px 2px 0 0">' + H.esc(x) + '</span>'; }
    function panel(c, p, d) {
      var s = t(), th = d.thresholds || {}, today = todayIn(p.tz);
      var days = (p.days || []).filter(function (r) { return r[0] >= today; }).slice(0, 8);
      if (days.length < 3) return null;
      var lbl = { F: s.frost, H: s.heat, R: s.wet }, warn = [];
      var cells = days.map(function (r) {
        var head = r[0] === today ? s.today + (r.length > 5 ? '<br><span style="font-weight:400;color:var(--text-faint)">' + H.esc(fill(s.from, { h: r[5] })) + '</span>' : '') : H.esc(wd(r[0]));
        var fl = String(r[4] || '').split('').filter(function (k) { return lbl[k]; });
        fl.forEach(function (k) { warn.push([k, r[0]]); });
        return '<div style="flex:1 1 0;min-width:74px;border:1px solid var(--border);border-radius:6px;padding:7px 7px 6px;' + (fl.length ? 'border-color:' + COL[fl[0]] + ';' : '') + '">' +
          '<div style="font-size:12px;font-weight:700;margin-bottom:4px">' + head + '</div>' +
          '<div style="font-size:15px;white-space:nowrap"><span style="color:#b4341f;font-weight:700" title="' + H.esc(s.max) + '">' + H.esc(deg(c, r[1])) + '</span> <span style="color:var(--text-faint)">/</span> <span style="color:#2b6cb0;font-weight:700" title="' + H.esc(s.min) + '">' + H.esc(deg(c, r[2])) + '</span></div>' +
          '<div style="font-size:12px;color:var(--text-muted,var(--text-faint));margin-top:2px;white-space:nowrap">' + H.esc(rain(c, r[3])) + '</div>' +
          fl.map(function (k) { return chip(k, lbl[k]); }).join('') + '</div>';
      });
      var sum;
      if (warn.length) {
        var by = {}; warn.forEach(function (w) { (by[w[0]] = by[w[0]] || []).push(wd(w[1])); });
        sum = '<p style="margin:0 0 10px;font-size:14px"><b>' + H.esc(s.alerts) + ':</b> ' + ['F', 'H', 'R'].filter(function (k) { return by[k]; }).map(function (k) { return chip(k, lbl[k]) + ' ' + H.esc(by[k].join(', ')); }).join(' &nbsp; ') + '</p>';
      } else sum = '<p class="di-movers-hint" style="margin:0 0 10px">' + H.esc(s.none) + '</p>';
      var off = OFF[c] || EU, run = '';
      try { run = new Date(p.updatedAt).toLocaleString(H.lang(), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: p.tz }); } catch (e) { run = p.updatedAt; }
      var notes = [fill(!p.parent ? s.point : p.capital === false ? s.pointIn : p.capital === true ? s.pointCap : s.pointProv, { where: (p.place ? p.place + ' (' : '') + H.nf(p.lat, 2) + ', ' + H.nf(p.lon, 2) + (p.place ? ')' : ''), alt: p.alt != null ? fill(s.alt, { m: H.nf(p.alt, 0) }) : '' }), fill(s.upd, { d: run }) + (days[0].length > 5 ? ' ' + s.day0 : ''),
        fill(s.thr, { f: temp(c, th.frostC != null ? th.frostC : 0), h: temp(c, th.heatC != null ? th.heatC : 35), r: rain(c, th.rainMm != null ? th.rainMm : 20) })];
      if (p.stale) notes.unshift(s.stale);
      var leg = '<p class="di-movers-hint" style="margin:0 0 6px;font-size:12px"><span style="color:#b4341f;font-weight:700">' + H.esc(s.max) + '</span> / <span style="color:#2b6cb0;font-weight:700">' + H.esc(s.min) + '</span> (' + (us(c) ? '°F' : '°C') + ') · ' + H.esc(s.rain) + ' (' + (us(c) ? 'in' : 'mm') + ')</p>';
      return { warn: warn, html: sum + leg + '<div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:4px">' + cells.join('') + '</div>' +
        '<p class="di-movers-hint" style="margin:10px 0 0;font-size:12px">' + notes.map(H.esc).join(' ') + ' ' + H.esc(s.off) + '<a href="' + off[1] + '" rel="noopener">' + H.esc(off[0]) + '</a>.</p>' };
    }
    // pestañas de provincia: un solo escuchador para toda la página (sin onclick en línea, por la CSP)
    var wired = false;
    function wire() {
      if (wired || !document.addEventListener) return; wired = true;
      document.addEventListener('click', function (e) {
        var b = e.target; while (b && b !== document && !(b.getAttribute && b.getAttribute('data-fc-tab'))) b = b.parentNode;
        if (!b || b === document) return;
        var box = b.parentNode.parentNode, id = b.getAttribute('data-fc-tab'), i, bs = box.querySelectorAll('[data-fc-tab]'), ps = box.querySelectorAll('[data-fc-panel]');
        for (i = 0; i < bs.length; i++) { var on = bs[i].getAttribute('data-fc-tab') === id; bs[i].setAttribute('aria-pressed', on ? 'true' : 'false'); bs[i].style.background = on ? 'var(--accent,#2f6b3a)' : 'transparent'; bs[i].style.color = on ? '#fff' : 'inherit'; }
        for (i = 0; i < ps.length; i++) ps[i].style.display = ps[i].getAttribute('data-fc-panel') === id ? '' : 'none';
      });
    }
    function mod(x) {
      file = file || H.get('data/weather-forecast.json');
      return file.then(function (d) {
        if (!d || !d.points || !d.points[x.c] || !d.points[x.c][x.r]) return null;
        var age = (Date.now() - Date.parse(d.generatedAt)) / 3600000; if (!(age >= -1 && age <= MAX_AGE_H)) return null;
        var s = t(), provs = [], pv = (d.provinces || {})[x.c] || {};
        Object.keys(pv).sort().forEach(function (k) { if (pv[k].parent === x.r) provs.push(pv[k]); });
        // comunidad de una sola provincia: su capital es mejor punto que el centro geométrico
        var main = provs.length === 1 ? provs[0] : d.points[x.c][x.r];
        var m = panel(x.c, main, d); if (!m) return null;
        if (provs.length < 2) return H.card(s.t, s.sub, m.html, H.cite('met_norway'));
        wire();
        var lbl = { F: s.frost, H: s.heat, R: s.wet }, hot = { F: [], H: [], R: [] }, tabs = ['<button type="button" data-fc-tab="all" aria-pressed="true" style="font:inherit;font-size:13px;border:1px solid var(--border);border-radius:14px;padding:3px 10px;margin:0 4px 4px 0;cursor:pointer;background:var(--accent,#2f6b3a);color:#fff">' + H.esc(s.whole) + '</button>'],
          panels = ['<div data-fc-panel="all">' + m.html + '</div>'];
        provs.forEach(function (p, i) {
          var q = panel(x.c, p, d); if (!q) return;
          var ks = {}; q.warn.forEach(function (w) { ks[w[0]] = 1; });
          var kl = ['F', 'H', 'R'].filter(function (k) { return ks[k]; });
          kl.forEach(function (k) { hot[k].push(p.name); });
          tabs.push('<button type="button" data-fc-tab="p' + i + '" aria-pressed="false" style="font:inherit;font-size:13px;border:1px solid ' + (kl.length ? COL[kl[0]] : 'var(--border)') + ';border-radius:14px;padding:3px 10px;margin:0 4px 4px 0;cursor:pointer;background:transparent;color:inherit">' + H.esc(p.name) + '</button>');
          panels.push('<div data-fc-panel="p' + i + '" style="display:none">' + q.html + '</div>');
        });
        var head = '<p style="margin:0 0 6px;font-size:13px">' + H.esc(s.byProv[x.c] || s.byProv.ES) + '</p><div role="group" aria-label="' + H.esc(s.byProv[x.c] || s.byProv.ES) + '" style="margin:0 0 10px">' + tabs.join('') + '</div>' +
          (hot.F.length + hot.H.length + hot.R.length ? '<p style="margin:0 0 10px;font-size:14px"><b>' + H.esc(s.provAlerts[x.c] || s.provAlerts.ES) + ':</b></p><ul style="margin:0 0 10px;padding-left:18px;font-size:14px">' +
            ['F', 'H', 'R'].filter(function (k) { return hot[k].length; }).map(function (k) { return '<li style="margin:2px 0">' + chip(k, lbl[k]) + ' ' + H.esc(hot[k].join(', ')) + '</li>'; }).join('') + '</ul>' : '');
        return H.card(s.t, s.sub, '<div>' + head + panels.join('') + '</div>', H.cite('met_norway'));
      });
    }
    return { T: { es: T.es.t, en: T.en.t, fr: T.fr.t, it: T.it.t }, mod: mod };
  };
})(window);
