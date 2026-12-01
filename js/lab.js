/* ChemLab Virtual - the virtual laboratory */
(function (global) {
  'use strict';
  var Chem = global.Chem, D = global.LabData, CHEM = D.CHEM, UI = global.UI, $ = UI.$, $$ = UI.$$, esc = UI.esc;
  var FX = global.LabFX, SND = global.LabAudio;
  var OFF = { x: 100, y: 70 }; // vessel group offset inside the stage

  var GEOM = {
    testtube: { d: 'M82,40 L82,222 A18,18 0 0 0 118,222 L118,40', top: 52, bottom: 239, band: [87, 113], mouth: [82, 118, 40], stand: 'clamp' },
    beaker: { d: 'M48,58 L48,234 Q48,246 60,246 L140,246 Q152,246 152,234 L152,58', top: 74, bottom: 245, band: [56, 144], mouth: [48, 152, 58], stand: 'tripod', lip: true },
    conical: { d: 'M88,40 L88,112 L46,230 Q42,243 56,243 L144,243 Q158,243 154,230 L112,112 L112,40', top: 122, bottom: 242, band: [64, 136], mouth: [88, 112, 40], stand: 'tripod' },
    rbf: { d: 'M90,40 L90,136 A55,55 0 1 0 110,136 L110,40', top: 146, bottom: 244, band: [64, 136], mouth: [90, 110, 40], stand: 'clamp' },
    crucible: { d: 'M64,176 L75,238 Q77,246 88,246 L112,246 Q123,246 125,238 L136,176', top: 186, bottom: 245, band: [80, 120], mouth: [64, 136, 176], stand: 'tripod' }
  };

  var S = {
    vessel: 'beaker', items: [], solvent: 0, heat: false, hood: false, temp: 22, broken: false,
    selected: null, cat: 'all', search: '', weighed: 0, unmixed: false, busy: false,
    cloud: null, gasTint: null, level: 0, lastInd: null, warned: {}, heatTimer: null
  };

  /* ---------------- helpers ---------------- */
  function chem(id) { return CHEM[id]; }
  function key(id) {
    var c = CHEM[id];
    if (id === 'H2O') return 'H2O|l';
    return (c.f || id) + '|' + (c.st === 'aq' ? 'aq' : c.st);
  }
  function fmtF(id) { var c = CHEM[id]; return c.f ? Chem.fmt(c.f) : ''; }
  function stateSym(id, forceGas) {
    var c = CHEM[id];
    if (forceGas) return '(g)';
    return '(' + (id === 'H2O' ? 'l' : c.st) + ')';
  }
  function liquidVol() {
    var v = S.solvent;
    S.items.forEach(function (it) { if (CHEM[it.id].st === 'l') v += it.vol || 0; });
    return v;
  }
  function round(x, n) { var p = Math.pow(10, n || 2); return Math.round(x * p) / p; }
  function fmtAmount(mol) {
    if (mol >= 1) return round(mol, 2) + ' mol';
    if (mol >= 0.001) return round(mol * 1000, 1) + ' mmol';
    return round(mol * 1e6, 0) + ' umol';
  }
  function points(delta, why) {
    var p = Math.max(0, (UI.Store.get('points', 0) || 0) + delta);
    UI.Store.set('points', p);
    $('#pointsBadge').textContent = p + ' pts';
    if (delta) {
      $('#pointsBadge').classList.remove('bump'); void $('#pointsBadge').offsetWidth; $('#pointsBadge').classList.add('bump');
      if (why) UI.toast((delta > 0 ? '+' : '') + delta + ' pts: ' + why, delta > 0 ? 'good' : 'bad', 2600);
    }
  }
  function stat(k, d) { var st = UI.Store.get('stats', {}); st[k] = (st[k] || 0) + (d || 1); UI.Store.set('stats', st); }

  /* ---------------- chemical bank ---------------- */
  function shelf() {
    return Object.keys(CHEM).filter(function (k) { return CHEM[k].shelf !== false; });
  }
  function renderCats() {
    $('#bankCats').innerHTML = D.CATEGORIES.map(function (c) {
      return '<button class="chip' + (S.cat === c.id ? ' active' : '') + '" data-cat="' + c.id + '">' + c.name + '</button>';
    }).join('');
  }
  function renderBank() {
    var q = S.search.toLowerCase().replace(/\s+/g, '');
    var list = shelf().filter(function (k) {
      var c = CHEM[k];
      if (S.cat !== 'all' && c.cat !== S.cat) return false;
      if (!q) return true;
      return c.n.toLowerCase().replace(/\s+/g, '').indexOf(q) >= 0 || (c.f && c.f.toLowerCase().indexOf(q) >= 0);
    });
    $('#bankCount').textContent = list.length + ' items';
    $('#bankList').innerHTML = list.map(function (k) {
      var c = CHEM[k];
      return '<button class="bottle-card cat-' + c.cat + (S.selected === k ? ' selected' : '') + '" data-id="' + esc(k) + '" title="' + esc(c.desc || c.n) + '">' +
        UI.bottleSVG(c) + '<span class="b-name">' + esc(c.n) + '</span><span class="b-formula">' + (c.f ? Chem.fmt(c.f) : '&nbsp;') + '</span>' +
        (c.haz && c.haz.length ? '<span class="b-haz">' + c.haz.slice(0, 2).map(function (h) { return UI.hazardIcon(h, 14); }).join('') + '</span>' : '') +
        '</button>';
    }).join('') || '<p class="muted small">Nothing matches.</p>';
  }

  /* ---------------- glassware ---------------- */
  var GLASS_ICONS = {
    testtube: '<path d="M10 3v15a3 3 0 0 0 6 0V3" />',
    beaker: '<path d="M5 4v15a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V4M4 4h3" />',
    conical: '<path d="M10 3v6l-6 10a1.5 1.5 0 0 0 1.3 2h13.4a1.5 1.5 0 0 0 1.3-2l-6-10V3" />',
    rbf: '<path d="M10.5 3v7a6 6 0 1 0 3 0V3" />',
    crucible: '<path d="M4 10l2 9h12l2-9z" />'
  };
  function renderGlassware() {
    $('#glassware').innerHTML = Object.keys(D.VESSELS).map(function (v) {
      return '<button class="glass-btn' + (S.vessel === v ? ' active' : '') + '" data-v="' + v + '" title="' + D.VESSELS[v].name + ' (' + D.VESSELS[v].cap + ' mL)">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">' + GLASS_ICONS[v] + '</svg><span>' + D.VESSELS[v].name + '</span></button>';
    }).join('');
  }
  function setVessel(v, silent) {
    if (v === S.vessel && !silent) return;
    var vol = liquidVol();
    if (vol > D.VESSELS[v].cap) { UI.toast('Too much liquid (' + round(vol, 1) + ' mL) to pour into a ' + D.VESSELS[v].name.toLowerCase() + '.', 'bad'); return; }
    var had = S.items.length || S.solvent > 0;
    S.vessel = v;
    var g = GEOM[v];
    $('#vclipPath').setAttribute('d', g.d);
    $('#glass').setAttribute('d', g.d + (g.lip ? ' M44,58 L48,58 M152,58 L156,58' : ''));
    $('#glassFill').setAttribute('d', g.d);
    $('#clamp').classList.toggle('hidden', g.stand !== 'clamp');
    $('#tripod').classList.toggle('hidden', g.stand !== 'tripod');
    var grads = '';
    if (v !== 'crucible') {
      for (var i = 1; i <= 4; i++) {
        var y = g.bottom - (g.bottom - g.top) * i / 5;
        grads += '<line x1="' + (g.band[1] - 8) + '" x2="' + g.band[1] + '" y1="' + y + '" y2="' + y + '" />';
      }
    }
    $('#grads').innerHTML = grads;
    $('#vesselName').textContent = D.VESSELS[v].name + ' (' + D.VESSELS[v].cap + ' mL)';
    renderGlassware();
    if (!silent) { SND.clink(); if (had) UI.toast('Contents transferred to the ' + D.VESSELS[v].name.toLowerCase() + '.'); }
    S.level = -1;
    render();
    renderDispense();
  }

  /* ---------------- chemistry state ---------------- */
  function computePH() {
    var V = liquidVol() / 1000;
    if (V < 0.0005) return null;
    var Ha = 0, Ba = 0, WA = 0, WB = 0, pKa = 4.76, pKb = 4.75, salts = [];
    S.items.forEach(function (it) {
      var c = CHEM[it.id];
      if (c.st === 's' || c.st === 'g') return;
      if (c.acid) Ha += it.mol * c.acid;
      if (c.base) Ba += it.mol * c.base;
      if (c.pKa) { WA += it.mol; pKa = c.pKa; }
      if (c.pKb) { WB += it.mol; pKb = c.pKb; }
      if (c.ph) salts.push({ ph: c.ph, w: it.mol });
    });
    var d = Ha - Ba, pH, eps = 1e-9;
    if (d > eps) {
      var d2 = d - WB;
      if (d2 > eps) pH = -Math.log10(d2 / V);
      else { var wbl = WB - d; pH = wbl > eps ? 14 - (pKb + Math.log10(d / wbl)) : 5.3; }
    } else if (d < -eps) {
      var e = -d - WA;
      if (e > eps) pH = 14 + Math.log10(e / V);
      else { var wal = WA + d; pH = wal > eps ? pKa + Math.log10(-d / wal) : 8.8; }
    } else if (WA > eps && WB > eps) {
      pH = 7;
    } else if (WA > eps) {
      pH = 0.5 * (pKa - Math.log10(WA / V));
    } else if (WB > eps) {
      pH = 14 - 0.5 * (pKb - Math.log10(WB / V));
    } else if (salts.length) {
      salts.sort(function (a, b) { return b.w * Math.abs(b.ph - 7) - a.w * Math.abs(a.ph - 7); });
      pH = salts[0].ph;
    } else pH = 7;
    return Math.max(0, Math.min(14, pH));
  }

  function solutionColor(pH) {
    var V = Math.max(liquidVol() / 1000, 0.0005);
    var sum = 0, r = 0, g = 0, b = 0;
    var hasStarch = false, hasIodine = false;
    S.items.forEach(function (it) {
      var c = CHEM[it.id];
      if (it.id === 'starch') hasStarch = true;
      if (it.id === 'I2aq') hasIodine = true;
      if (c.st !== 'aq' && c.st !== 'l') return;
      if (!c.col || c.ind) return;
      var w = (it.mol > 0 ? it.mol / V : (it.vol || 1) / 100) * (c.cs || 1);
      var p = parseInt(c.col.slice(1), 16);
      r += ((p >> 16) & 255) * w; g += ((p >> 8) & 255) * w; b += (p & 255) * w; sum += w;
    });
    var col = '#d6ecff', alpha = 0.28;
    if (sum > 0) {
      col = '#' + ((1 << 24) + (Math.round(r / sum) << 16) + (Math.round(g / sum) << 8) + Math.round(b / sum)).toString(16).slice(1);
      alpha = 0.22 + 0.68 * (1 - Math.exp(-sum * 0.9));
    }
    if (hasStarch && hasIodine) { col = '#141a4a'; alpha = 0.92; }
    var ind = S.items.filter(function (it) { return CHEM[it.id].ind; });
    if (ind.length && pH != null) {
      var last = ind[ind.length - 1];
      var ic = D.INDICATORS[CHEM[last.id].ind](pH);
      if (ic) { col = D.lerpHex(col, ic.c, 0.8); alpha = Math.max(alpha, ic.a); }
    }
    if (S.cloud && performance.now() < S.cloud.until) {
      var k = (S.cloud.until - performance.now()) / S.cloud.dur;
      col = D.lerpHex(col, S.cloud.col, 0.6 * k); alpha = Math.max(alpha, 0.85 * k);
    }
    return { col: col, alpha: alpha };
  }

  /* ---------------- rendering ---------------- */
  function animateLevel(target) {
    var start = S.level < 0 ? target : S.level, t0 = performance.now(), dur = 900;
    function step(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      S.level = start + (target - start) * e;
      drawLevel();
      if (k < 1) global.requestAnimationFrame(step);
    }
    global.requestAnimationFrame(step);
  }
  function surfaceY() {
    var g = GEOM[S.vessel];
    // slightly non-linear so small volumes are still visible
    var frac = Math.pow(Math.min(1, Math.max(0, S.level) / D.VESSELS[S.vessel].cap), 0.6);
    return g.bottom - frac * (g.bottom - g.top);
  }
  function drawLevel() {
    var g = GEOM[S.vessel];
    var y = surfaceY();
    var liq = $('#liquid'), top = $('#liquidTop');
    liq.setAttribute('y', y.toFixed(2)); liq.setAttribute('height', Math.max(0, 262 - y).toFixed(2));
    top.setAttribute('y', (y - 0.5).toFixed(2)); top.setAttribute('opacity', S.level > 0.3 ? 0.45 : 0);
    var solidTop = solidsTop();
    FX.setVessel({ cx: OFF.x + 100, x0: OFF.x + g.band[0], x1: OFF.x + g.band[1], bottom: OFF.y + Math.min(g.bottom - 2, solidTop),
      surface: OFF.y + (S.level > 0.3 ? y : solidTop), mouthY: OFF.y + g.mouth[2], mouthX0: OFF.x + g.mouth[0] + 4, mouthX1: OFF.x + g.mouth[1] - 4, hasLiquid: S.level > 0.3 });
  }
  var _solidsTop = 245;
  function solidsTop() { return _solidsTop; }

  function renderSolids() {
    var g = GEOM[S.vessel];
    var y = g.bottom;
    var html = '';
    var solids = S.items.filter(function (it) { return CHEM[it.id].st === 's' && it.mol > 1e-7; });
    solids.forEach(function (it, idx) {
      var c = CHEM[it.id];
      var mass = c.f ? it.mol * Chem.molarMass(c.f) : 1;
      var h = Math.max(3, Math.min(28, 3 + Math.sqrt(mass) * 4));
      var look = c.ppt ? 'ppt' : (c.look || 'powder');
      var x0 = 30, x1 = 170, cx = 100;
      if (look === 'lump') {
        html += '<ellipse cx="' + (cx + (idx % 2 ? 14 : -10)) + '" cy="' + (y - h / 2) + '" rx="' + (h * 0.9 + 4) + '" ry="' + (h / 2) + '" fill="' + c.col + '" stroke="rgba(0,0,0,.35)" />';
        y -= h * 0.6;
      } else if (look === 'ribbon') {
        var pts = [];
        for (var i = 0; i <= 12; i++) pts.push((cx - 28 + i * 4.7).toFixed(1) + ',' + (y - 4 - Math.abs(Math.sin(i * 0.9)) * 8).toFixed(1));
        html += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + c.col + '" stroke-width="3" stroke-linecap="round"/>';
        y -= 6;
      } else if (look === 'turnings') {
        var p2 = [];
        for (var j = 0; j <= 14; j++) p2.push((cx - 30 + j * 4.3).toFixed(1) + ',' + (y - 3 - (j % 2) * 7).toFixed(1));
        html += '<polyline points="' + p2.join(' ') + '" fill="none" stroke="' + c.col + '" stroke-width="2.2"/>';
        y -= 7;
      } else if (look === 'granules' || look === 'chips') {
        var n = Math.min(14, 3 + Math.round(mass * 1.5));
        for (var k = 0; k < n; k++) {
          var gx = cx - 30 + ((k * 37) % 60), gy = y - 4 - Math.floor(k / 6) * 6;
          html += '<ellipse cx="' + gx + '" cy="' + gy + '" rx="' + (look === 'chips' ? 6 : 4) + '" ry="' + (look === 'chips' ? 4 : 3.2) + '" fill="' + c.col + '" stroke="rgba(0,0,0,.3)" stroke-width=".6"/>';
        }
        y -= 4 + Math.ceil(n / 6) * 5;
      } else {
        var top = y - h;
        var wave = 'M' + x0 + ',' + y + ' L' + x0 + ',' + (top + 2);
        for (var w = 0; w <= 7; w++) wave += ' Q' + (x0 + w * 20 + 10) + ',' + (top - 2 + (w % 2) * 4) + ' ' + (x0 + (w + 1) * 20) + ',' + (top + 1);
        wave += ' L' + x1 + ',' + y + 'Z';
        html += '<path d="' + wave + '" fill="' + c.col + '" opacity="' + (look === 'ppt' ? 0.95 : 1) + '"/>';
        if (c.deposit) html += '<path d="' + wave + '" fill="url(#glassShine)" opacity="0.6"/>';
        y = top;
      }
    });
    _solidsTop = y;
    $('#solids').innerHTML = html;
  }

  function render() {
    var pH = computePH();
    var col = solutionColor(pH);
    var liq = $('#liquid');
    liq.setAttribute('fill', col.col);
    liq.style.fill = col.col;
    liq.style.opacity = col.alpha.toFixed(2);
    renderSolids();
    var vol = liquidVol();
    if (S.level < 0) { S.level = vol; drawLevel(); } else if (Math.abs(S.level - vol) > 0.01) animateLevel(vol); else drawLevel();
    // gas tint
    var gasItems = S.items.filter(function (it) { return CHEM[it.id].st === 'g' && CHEM[it.id].col; });
    var gf = $('#gasFill');
    if (S.gasTint && performance.now() < S.gasTint.until) { gf.style.fill = S.gasTint.col; gf.style.opacity = S.hood ? 0.15 : 0.45; }
    else if (gasItems.length) { gf.style.fill = CHEM[gasItems[0].id].col; gf.style.opacity = 0.4; }
    else { gf.style.opacity = 0; }
    $('#phVal').textContent = pH == null ? '--' : pH.toFixed(1);
    $('#phBadge').style.borderColor = pH == null ? '' : D.INDICATORS.univ(pH).c;
    $('#volVal').textContent = round(vol, 1);
    $('#tempVal').textContent = S.temp.toFixed(1);
    $('#tempBadge').classList.toggle('hot', S.temp > 45);
    $('#cracks').classList.toggle('hidden', !S.broken);
    $('#unmixedTag').classList.toggle('hidden', !S.unmixed || S.broken);
    renderContents(pH);
  }

  function renderContents(pH) {
    var list = $('#contentsList');
    if (!S.items.length && S.solvent <= 0) {
      list.innerHTML = '<li class="muted">Empty. Pick a chemical from the bank.</li>';
      $('#contentsMeta').textContent = D.VESSELS[S.vessel].name;
      return;
    }
    var html = '';
    if (S.solvent > 0.01) html += '<li><span class="dot" style="background:#9fd2ff"></span><span class="c-name">Water (solvent)</span><span class="c-amt">' + round(S.solvent, 1) + ' mL</span></li>';
    S.items.forEach(function (it) {
      var c = CHEM[it.id];
      if (it.mol <= 1e-9 && !c.ind && it.id !== 'starch') return;
      var amt = c.ind || it.id === 'starch' ? (it.drops || 0) + ' drops' :
        (c.st === 's' && c.f ? round(it.mol * Chem.molarMass(c.f), 2) + ' g' : fmtAmount(it.mol));
      if (c.st === 'l' && it.vol) amt += ' / ' + round(it.vol, 1) + ' mL';
      html += '<li><span class="dot" style="background:' + (c.col || (c.st === 'g' ? '#cbd5e1' : '#e2f1ff')) + '"></span><span class="c-name">' + esc(c.n) +
        ' <span class="formula">' + fmtF(it.id) + '<i>' + stateSym(it.id) + '</i></span></span><span class="c-amt">' + amt + '</span></li>';
    });
    list.innerHTML = html;
    $('#contentsMeta').textContent = D.VESSELS[S.vessel].name + (pH != null ? ' | pH ' + pH.toFixed(1) : '');
  }

  /* ---------------- dispensing ---------------- */
  function toolFor(c) {
    if (c.ind || c.id === 'starch') return 'dropper';
    if (c.st === 's') return 'balance';
    if (c.st === 'g') return 'gas';
    return 'pipette';
  }
  function renderDispense() {
    var box = $('#dispense');
    var id = S.selected;
    if (!id) {
      box.innerHTML = '<div class="dispense-empty"><svg viewBox="0 0 24 24" width="28" height="28"><path d="M9 3h6M10 3v6L5 18a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>' +
        '<div><b>Select a chemical</b><br><span class="muted small">Liquids go in with a pipette, solids are weighed on the balance first, gases are bubbled in through a delivery tube.</span></div></div>';
      return;
    }
    var c = CHEM[id]; c.id = id;
    var tool = toolFor(c);
    var cap = D.VESSELS[S.vessel].cap;
    var head = '<div class="sel-head">' + UI.bottleSVG(c) + '<div><b>' + esc(c.n) + '</b> <span class="formula">' + fmtF(id) + '</span><br>' +
      '<span class="muted small">' + esc(c.desc || '') + '</span><div class="haz-row">' + (c.haz || []).map(function (h) { return UI.hazardIcon(h, 20); }).join('') + '</div></div></div>';
    var body = '';
    if (tool === 'pipette') {
      var max = Math.min(50, cap);
      var def = Math.min(10, Math.round(cap / 4));
      body = '<div class="tool-row"><span class="tool-tag">Pipette</span>' +
        '<input type="range" id="volRange" min="1" max="' + max + '" value="' + def + '"> <span class="mono"><b id="volOut">' + def + '</b> mL</span></div>' +
        '<div class="tool-row"><button class="btn primary" id="addLiquid">Pipette into ' + D.VESSELS[S.vessel].name.toLowerCase() + '</button>' +
        '<button class="btn" id="addDrop">Add 1 drop</button></div>' +
        (c.conc ? '<div class="muted small">Concentration ' + c.conc + ' mol/L' + (c.st === 'l' ? ' (concentrated)' : '') + '</div>' : '');
    } else if (tool === 'dropper') {
      body = '<div class="tool-row"><span class="tool-tag">Dropper</span><button class="btn primary" id="addInd">Add 3 drops</button></div>';
    } else if (tool === 'gas') {
      body = '<div class="tool-row"><span class="tool-tag">Gas jar + delivery tube</span>' +
        '<input type="range" id="gasRange" min="10" max="500" step="10" value="100"> <span class="mono"><b id="gasOut">100</b> mL</span></div>' +
        '<div class="tool-row"><button class="btn primary" id="addGas">Bubble gas in</button></div>';
    } else {
      body = '<div class="balance-ui">' + balanceSVG(c) +
        '<div class="bal-controls"><div class="tool-row"><span class="tool-tag">Balance</span><input type="range" id="massRange" min="0.1" max="10" step="0.1" value="2"> <span class="mono"><b id="massOut">2.0</b> g</span></div>' +
        '<div class="tool-row"><button class="btn" id="tareBtn">Tare</button><button class="btn" id="weighBtn">Weigh out</button>' +
        '<button class="btn primary" id="transferBtn" ' + (S.weighed > 0 ? '' : 'disabled') + '>Transfer to vessel</button></div>' +
        '<div class="muted small">Solids must be weighed before they go in. Molar mass ' + (c.f ? round(Chem.molarMass(c.f), 2) + ' g/mol' : '-') + '</div></div></div>';
    }
    box.innerHTML = head + body;
    var vr = $('#volRange'); if (vr) vr.oninput = function () { $('#volOut').textContent = vr.value; };
    var gr = $('#gasRange'); if (gr) gr.oninput = function () { $('#gasOut').textContent = gr.value; };
    var mr = $('#massRange'); if (mr) mr.oninput = function () { $('#massOut').textContent = parseFloat(mr.value).toFixed(1); };
    bind('#addLiquid', function () { addLiquid(id, parseFloat($('#volRange').value)); });
    bind('#addDrop', function () { addLiquid(id, 0.05, true); });
    bind('#addInd', function () { addIndicator(id); });
    bind('#addGas', function () { addGas(id, parseFloat($('#gasRange').value)); });
    bind('#tareBtn', function () { S.weighed = 0; setReading(0); setHeap(0); SND.beep(); $('#transferBtn').disabled = true; });
    bind('#weighBtn', function () { weighOut(id, parseFloat($('#massRange').value)); });
    bind('#transferBtn', function () { transferSolid(id); });
    if (tool === 'balance') { setReading(S.weighed); setHeap(S.weighed); }
  }
  function bind(sel, fn) { var e = $(sel); if (e) e.onclick = function () { SND.unlock(); fn(); }; }

  function balanceSVG(c) {
    return '<svg viewBox="0 0 220 120" class="balance-svg">' +
      '<rect x="20" y="70" width="180" height="40" rx="8" fill="#e5e7eb" stroke="#9ca3af"/>' +
      '<rect x="60" y="82" width="100" height="20" rx="3" fill="#0b1220"/>' +
      '<text id="balText" x="150" y="97" text-anchor="end" class="bal-text">0.00 g</text>' +
      '<rect x="40" y="62" width="140" height="8" rx="3" fill="#cbd5e1" stroke="#94a3b8"/>' +
      '<path d="M70 62 L78 48 H142 L150 62Z" fill="#f8fafc" stroke="#94a3b8"/>' +
      '<path id="balHeap" d="M90 50 Q110 50 130 50 Z" fill="' + (c.col || '#fff') + '" stroke="rgba(0,0,0,.25)"/>' +
      '<circle cx="34" cy="92" r="4" fill="#46a758"/></svg>';
  }
  function setReading(g) { var t = $('#balText'); if (t) t.textContent = g.toFixed(2) + ' g'; }
  function setHeap(g) {
    var h = Math.min(22, Math.sqrt(g) * 6);
    var p = $('#balHeap'); if (p) p.setAttribute('d', 'M' + (110 - 14 - h * 0.6) + ' 49 Q110 ' + (49 - h * 1.6) + ' ' + (110 + 14 + h * 0.6) + ' 49 Z');
  }
  function weighOut(id, grams) {
    if (S.busy) return;
    S.busy = true;
    var target = grams + (Math.random() - 0.5) * 0.02;
    var t0 = performance.now(), start = S.weighed;
    SND.grains();
    function step(now) {
      var k = Math.min(1, (now - t0) / 1200);
      var v = start + (target - start) * (1 - Math.pow(1 - k, 2)) + (k < 1 ? (Math.random() - 0.5) * 0.05 : 0);
      setReading(Math.max(0, v)); setHeap(Math.max(0, v));
      if (k < 1) global.requestAnimationFrame(step);
      else { S.weighed = Math.max(0, target); setReading(S.weighed); SND.beep(); S.busy = false; var b = $('#transferBtn'); if (b) b.disabled = false; }
    }
    global.requestAnimationFrame(step);
  }

  function canAdd() {
    if (S.broken) { UI.toast('The glassware is broken. Press Empty &amp; wash to clean up first.', 'bad'); return false; }
    if (S.busy) return false;
    return true;
  }
  function hazardCheck(id) {
    var c = CHEM[id];
    if (!c.haz) return;
    if (c.haz.indexOf('corrosive') >= 0 && !$('#gearGloves').checked && !S.warned[id + 'g']) {
      S.warned[id + 'g'] = 1; UI.toast('<b>' + esc(c.n) + '</b> is corrosive. Put on gloves.', 'warn');
    }
    if ((c.haz.indexOf('corrosive') >= 0 || c.haz.indexOf('water') >= 0) && !$('#gearGoggles').checked && !S.warned[id + 'e']) {
      S.warned[id + 'e'] = 1; UI.toast('Goggles! Splashes of <b>' + esc(c.n) + '</b> can blind you.', 'warn');
    }
    if (c.haz.indexOf('toxic') >= 0 && c.st === 'g' && !S.hood && !S.warned[id + 'h']) {
      S.warned[id + 'h'] = 1; UI.toast('Toxic gas: switch on the fume hood.', 'warn');
    }
  }

  function mouthStage() { var g = GEOM[S.vessel]; return { x: OFF.x + 100, y: OFF.y + g.mouth[2] }; }
  function showTool(id, x, y, extra) {
    var el = $('#' + id);
    el.classList.remove('hidden');
    el.style.transition = 'none';
    el.style.transform = 'translate(' + x + 'px,' + (y - 160) + 'px)' + (extra || '');
    el.style.opacity = '0';
    void el.getBoundingClientRect();
    el.style.transition = '';
    el.style.transform = 'translate(' + x + 'px,' + y + 'px)' + (extra || '');
    el.style.opacity = '1';
    return el;
  }
  function hideTool(id) {
    var el = $('#' + id);
    var t = el.style.transform.replace(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/, function (m, x, y) { return 'translate(' + x + 'px,' + (parseFloat(y) - 160) + 'px)'; });
    el.style.transform = t; el.style.opacity = '0';
    setTimeout(function () { el.classList.add('hidden'); }, 450);
  }

  function addLiquid(id, vol, drop) {
    if (!canAdd()) return;
    var c = CHEM[id];
    var cap = D.VESSELS[S.vessel].cap;
    if (liquidVol() + vol > cap + 0.001) {
      UI.toast('That would overflow the ' + D.VESSELS[S.vessel].name.toLowerCase() + '. Choose a bigger vessel or less liquid.', 'bad');
      return;
    }
    hazardCheck(id);
    S.busy = true;
    var m = mouthStage();
    showTool('pipette', m.x, m.y - 6);
    $('#pipetteLiquid').style.fill = c.col || '#bfe3ff';
    $('#pipetteLiquid').setAttribute('height', 88); $('#pipetteLiquid').setAttribute('y', -90);
    var nd = drop ? 1 : Math.min(10, Math.max(2, Math.round(vol / 2)));
    setTimeout(function () {
      FX.drops(c.col || '#bfe3ff', nd, m.y + 2);
      for (var i = 0; i < nd; i++) setTimeout(SND.drip, i * 180 + 150);
      if (!drop && vol > 6) SND.pour(Math.min(1.8, 0.6 + vol / 30));
      var pl = $('#pipetteLiquid');
      pl.style.transition = 'height ' + (nd * 0.18) + 's linear, y ' + (nd * 0.18) + 's linear';
      pl.setAttribute('height', drop ? 80 : 4); pl.setAttribute('y', drop ? -82 : -6);
      setTimeout(function () {
        commitLiquid(id, vol);
        hideTool('pipette');
        S.busy = false;
        afterAdd(id);
      }, nd * 180 + 250);
    }, 500);
  }

  function commitLiquid(id, vol) {
    var c = CHEM[id];
    var concAcid = S.items.filter(function (it) { return CHEM[it.id].st === 'l' && CHEM[it.id].acid; });
    if (id === 'H2O') {
      if (concAcid.length) {
        var acidVol = concAcid.reduce(function (a, it) { return a + it.vol; }, 0);
        if (S.solvent < acidVol) waterIntoAcid();
      }
      S.solvent += vol;
    } else if (c.st === 'aq') {
      S.solvent += vol;
      addItem(id, (c.conc || 0) * vol / 1000, 0);
    } else if (c.st === 'l') {
      var mol = c.conc ? c.conc * vol / 1000 : (c.dens * vol) / Chem.molarMass(c.f);
      addItem(id, mol, vol);
      if (c.acid && S.solvent > 0) acidIntoWater(vol);
    }
    dilute();
    dissolveSolids();
  }
  function addItem(id, mol, vol, extra) {
    var it = S.items.filter(function (x) { return x.id === id; })[0];
    if (it) { it.mol += mol; it.vol = (it.vol || 0) + (vol || 0); }
    else { it = { id: id, mol: mol, vol: vol || 0 }; S.items.push(it); }
    if (extra) for (var k in extra) it[k] = (it[k] || 0) + extra[k];
    return it;
  }
  /* Concentrated acids become dilute once water is present */
  function dilute() {
    if (S.solvent <= 0) return;
    S.items.forEach(function (it) {
      var c = CHEM[it.id];
      if (c.st === 'l' && c.acid) {
        var dil = it.id === 'H2SO4c' ? 'H2SO4' : (it.id === 'HNO3c' ? 'HNO3' : null);
        if (!dil) return;
        S.solvent += it.vol; it.vol = 0;
        addItem(dil, it.mol, 0); it.mol = 0;
        S.temp = Math.min(95, S.temp + 18);
      }
    });
    S.items = S.items.filter(function (it) { return it.mol > 1e-10 || CHEM[it.id].ind || it.id === 'starch'; });
  }
  function dissolveSolids() {
    if (S.solvent <= 0) return;
    S.items.forEach(function (it) {
      if (it.id === 'NaOHs' && it.mol > 0) { addItem('NaOHaq', it.mol, 0); it.mol = 0; S.temp = Math.min(80, S.temp + 15); FX.steam(0.4, 1500); UI.toast('Sodium hydroxide dissolves exothermically: the vessel gets hot.', 'warn'); }
      if (it.id === 'CuSO4.5H2O' && it.mol > 0) { addItem('CuSO4', it.mol, 0); it.mol = 0; }
    });
    S.items = S.items.filter(function (it) { return it.mol > 1e-10 || CHEM[it.id].ind || it.id === 'starch'; });
  }
  function waterIntoAcid() {
    setTimeout(function () {
      FX.steam(1, 2500); FX.sparks('#d6ecff', 30); SND.sizzle(); shake(1);
      S.temp = 98;
      danger('Water added to concentrated acid', 'The water boils on the surface of the dense acid and spits droplets of hot acid out. Always add acid to water, slowly.', 2);
      if (!$('#gearGoggles').checked) points(-5, 'acid splash without goggles');
      stat('mistakes');
    }, 300);
  }
  function acidIntoWater() {
    setTimeout(function () { FX.steam(0.3, 1200); UI.toast('Acid added to water: the right way round. The solution warms up.', 'good'); }, 400);
  }

  function addIndicator(id) {
    if (!canAdd()) return;
    if (liquidVol() < 0.5) { UI.toast('Indicators need a solution to show a colour. Add some liquid first.', 'warn'); }
    var c = CHEM[id];
    S.busy = true;
    var m = mouthStage();
    showTool('pipette', m.x, m.y - 6);
    $('#pipetteLiquid').style.fill = '#e5e5e5';
    setTimeout(function () {
      FX.drops('#e7e7e7', 3, m.y + 2);
      [0, 180, 360].forEach(function (t) { setTimeout(SND.drip, t + 150); });
      setTimeout(function () {
        S.solvent += 0.15;
        var it = addItem(id, 0, 0); it.drops = (it.drops || 0) + 3;
        S.items.splice(S.items.indexOf(it), 1); S.items.push(it);
        hideTool('pipette'); S.busy = false;
        render();
        var pH = computePH();
        if (pH != null && c.ind) {
          UI.toast(esc(c.n) + ' shows pH ' + pH.toFixed(1) + ': ' + phWord(pH) + '.', '', 3000);
        }
      }, 800);
    }, 500);
  }
  function phWord(pH) {
    if (pH < 3) return 'strongly acidic'; if (pH < 6.5) return 'acidic'; if (pH <= 7.5) return 'neutral';
    if (pH <= 11) return 'alkaline'; return 'strongly alkaline';
  }

  function addGas(id, vol) {
    if (!canAdd()) return;
    hazardCheck(id);
    S.busy = true;
    var t = $('#gasTube'); t.classList.remove('hidden'); t.style.opacity = 1;
    var g = GEOM[S.vessel];
    t.querySelectorAll('path').forEach(function (p) { p.setAttribute('d', 'M400 60 H 210 Q200 60 200 70 V ' + (OFF.y + g.bottom - 14)); });
    if (liquidVol() > 0.5) { FX.gasIn(1800); SND.bubble(14); } else { SND.hiss(1.5); }
    var c = CHEM[id];
    if (c.col) { S.gasTint = { col: c.col, until: performance.now() + 2500 }; }
    setTimeout(function () {
      addItem(id, vol / 24000, 0);
      t.style.opacity = 0; setTimeout(function () { t.classList.add('hidden'); }, 400);
      S.busy = false;
      afterAdd(id);
    }, 1900);
  }

  function transferSolid(id) {
    if (!canAdd()) return;
    if (S.weighed <= 0) { UI.toast('Weigh the solid on the balance first.', 'warn'); return; }
    hazardCheck(id);
    var c = CHEM[id];
    S.busy = true;
    var m = mouthStage();
    var sp = $('#spatula');
    $('#spatulaHeap').setAttribute('fill', c.col || '#fff');
    $('#spatulaHeap').style.opacity = 1;
    showTool('spatula', m.x + 22, m.y - 10, ' rotate(0deg)');
    setTimeout(function () {
      sp.style.transform = 'translate(' + (m.x + 22) + 'px,' + (m.y - 10) + 'px) rotate(28deg)';
      FX.grains(c.col || '#ffffff', Math.min(60, 12 + Math.round(S.weighed * 6)), m.y + 6);
      SND.grains();
      $('#spatulaHeap').style.opacity = 0;
      setTimeout(function () {
        var mol = c.f ? S.weighed / Chem.molarMass(c.f) : 0;
        addItem(id, mol, 0);
        S.weighed = 0; setReading(0); setHeap(0);
        var b = $('#transferBtn'); if (b) b.disabled = true;
        dissolveSolids();
        hideTool('spatula'); S.busy = false;
        afterAdd(id);
      }, 900);
    }, 550);
  }

  function afterAdd(id) {
    stat('additions');
    var distinct = S.items.filter(function (it) { return !CHEM[it.id].ind && it.id !== 'starch'; }).length + (S.solvent > 0 ? 1 : 0);
    S.unmixed = distinct >= 2;
    render();
    if (!$('#predictMode').checked) { setTimeout(function () { mix(true); }, 200); }
    else if (S.unmixed) {
      var preview = findReactions(true);
      if (preview.length) $('#unmixedTag').textContent = 'Not yet mixed. Make your prediction, then press Mix & observe.';
      else $('#unmixedTag').textContent = 'Not yet mixed: press Mix & observe';
    }
  }

  /* ---------------- reactions ---------------- */
  function avail(k, r) {
    if (k === 'H2O|l') return S.solvent / 18;
    var sum = 0;
    S.items.forEach(function (it) { if (key(it.id) === k) sum += it.mol; });
    if (k === 'O2|g' && r && r.air && S.heat) sum = Infinity;
    return sum;
  }
  function reactionCoefs(r) {
    if (r._coef) return r._coef;
    var rf = r.r.map(function (x) { return CHEM[x].f; }), pf = r.p.map(function (x) { return CHEM[x].f; });
    r._coef = r.coef || Chem.balance(rf, pf);
    return r._coef;
  }
  function eligible(r, done) {
    if (done && done[r.id]) return false;
    if (r.heat && !S.heat) return false;
    var dryNeeded = r.dry || (r.air && r.r.some(function (x) { return CHEM[x].st !== 'g'; }));
    if (dryNeeded && liquidVol() > 1) return false;
    for (var i = 0; i < r.r.length; i++) if (!(avail(key(r.r[i]), r) > 1e-9)) return false;
    if (r.cat) for (i = 0; i < r.cat.length; i++) if (!(avail(key(r.cat[i])) > 1e-9)) return false;
    return !!reactionCoefs(r);
  }
  function score(r) { return r.r.length * 10 + (r.priority || 0) + (r.gen ? 0 : 1); }
  function findReactions(previewOnly, done) {
    var cands = D.REACTIONS.filter(function (r) { return eligible(r, done); });
    cands.sort(function (a, b) { return score(b) - score(a); });
    return cands;
  }
  function consume(k, mol) {
    if (k === 'H2O|l') { S.solvent = Math.max(0, S.solvent - mol * 18); return; }
    var left = mol;
    S.items.forEach(function (it) {
      if (left <= 0 || key(it.id) !== k) return;
      var take = Math.min(it.mol, left);
      if (it.vol && it.mol > 0) it.vol *= (it.mol - take) / it.mol;
      it.mol -= take; left -= take;
    });
  }
  function applyReaction(r) {
    var coef = reactionCoefs(r);
    var ext = Infinity, limiting = null;
    r.r.forEach(function (x, i) {
      var a = avail(key(x), r) / coef[i];
      if (a < ext) { ext = a; limiting = x; }
    });
    var before = {};
    r.r.forEach(function (x) { before[x] = avail(key(x), r); });
    r.r.forEach(function (x, i) { if (!(x === 'O2' && r.air && S.heat && avail('O2|g') <= 0)) consume(key(x), coef[i] * ext); });
    var released = [];
    r.p.forEach(function (x, i) {
      var c = CHEM[x], mol = coef[r.r.length + i] * ext;
      if (x === 'H2O') { S.solvent += mol * 18; return; }
      if (c.st === 'g') { released.push({ id: x, mol: mol }); return; }
      addItem(x, mol, 0);
    });
    S.items = S.items.filter(function (it) { return it.mol > 1e-10 || CHEM[it.id].ind || it.id === 'starch'; });
    return { r: r, coef: coef, ext: ext, limiting: limiting, before: before, released: released };
  }

  function mix(auto) {
    if (S.busy || S.broken) { if (S.broken) UI.toast('Clean up the broken glass first (Empty &amp; wash).', 'bad'); return; }
    if (!S.items.length && S.solvent <= 0) { UI.toast('The vessel is empty. Add something from the chemical bank.'); return; }
    SND.unlock();
    S.busy = true;
    var rod = $('#rod'), g = GEOM[S.vessel];
    var canStir = liquidVol() > 0.5;
    if (canStir) {
      rod.classList.remove('hidden');
      rod.style.transform = 'translate(' + (OFF.x + 100) + 'px,' + (OFF.y + g.bottom - 6) + 'px)';
      rod.classList.add('stirring');
      SND.clink();
    }
    setTimeout(function () {
      rod.classList.remove('stirring'); rod.classList.add('hidden');
      S.busy = false;
      runReactions(auto);
    }, canStir ? 1100 : 200);
  }

  function runReactions(auto) {
    var done = {}, results = [];
    for (var n = 0; n < 6; n++) {
      var c = findReactions(false, done);
      if (!c.length) break;
      var res = applyReaction(c[0]);
      done[c[0].id] = true;
      if (res.ext > 1e-12) results.push(res);
    }
    S.unmixed = false;
    $('#unmixedTag').classList.add('hidden');
    var prediction = readPrediction();
    if (!results.length) {
      render();
      noReaction(prediction, auto);
      return;
    }
    stat('reactions');
    playEffects(results);
    setTimeout(function () { render(); }, 300);
    report(results, prediction);
  }

  /* ---------------- effects ---------------- */
  function shake(level) {
    var w = $('#stageWrap');
    w.classList.remove('shake', 'shake2'); void w.offsetWidth;
    w.classList.add(level > 1 ? 'shake2' : 'shake');
    if (level > 1) { document.body.classList.remove('bodyshake'); void document.body.offsetWidth; document.body.classList.add('bodyshake'); }
  }
  function flash(color, dur) {
    var f = $('#flash');
    f.style.background = color || '#ffffff';
    f.style.transition = 'none'; f.style.opacity = '0.95';
    void f.offsetWidth;
    f.style.transition = 'opacity ' + (dur || 600) + 'ms ease-out'; f.style.opacity = '0';
  }
  function danger(title, text, level) {
    var b = $('#dangerBanner');
    b.innerHTML = '<div class="db-icon">' + UI.hazardIcon(level >= 3 ? 'toxic' : 'harmful', 34) + '</div><div><b>' + esc(title) + '</b><br>' + esc(text) + '</div>';
    b.className = 'danger-banner level' + level;
    clearTimeout(b._t); b._t = setTimeout(function () { b.classList.add('hidden'); }, 6500);
    if (level >= 3) {
      var v = $('#vignette'); v.classList.remove('on'); void v.offsetWidth; v.classList.add('on');
    }
  }

  function playEffects(results) {
    var fx = {}, maxHaz = 0, toxicName = null, gasCol = null;
    results.forEach(function (res) {
      var f = res.r.fx || {};
      for (var k in f) if (f.hasOwnProperty(k)) {
        if (typeof f[k] === 'number') fx[k] = Math.max(fx[k] || 0, f[k]); else fx[k] = fx[k] || f[k];
      }
      maxHaz = Math.max(maxHaz, res.r.hazard || 0);
      if (f.toxic) toxicName = f.toxic;
      if (f.gas) gasCol = f.gas;
    });
    var surfaceAt = liquidVol() > 0.5 ? 'surface' : 'mouth';
    if (fx.heat) { S.temp = Math.min(99, S.temp + 8 + 12 * fx.heat); }
    if (fx.fizz) { FX.bubbles(fx.fizz, 3500); SND.fizz(fx.fizz, 3); }
    if (fx.foam) { FX.foam(fx.foam, 3500); SND.foam(); FX.bubbles(1, 2500); }
    if (fx.ppt) {
      S.cloud = { col: fx.ppt, until: performance.now() + 2600, dur: 2600 };
      FX.precipitate(fx.ppt, 2200);
      var cl = setInterval(function () { render(); }, 120);
      setTimeout(function () { clearInterval(cl); S.cloud = null; render(); }, 2700);
      SND.bubble(3);
    }
    if (fx.sparkle) FX.glitter('#fff2a0', 3500);
    if (fx.deposit) FX.glitter(fx.deposit === '#d9dde2' ? '#ffffff' : '#ffd0a8', 2500);
    if (fx.dart) { FX.dart(fx.dart, 3200); SND.sizzle(); }
    if (fx.flame) {
      FX.flame(fx.flame, fx.light ? 2500 : 3000, fx.explosion ? 1.3 : 1, fx.dart ? 'surface' : (surfaceAt === 'surface' ? 'surface' : 'mouth'));
      SND.whoosh(); SND.flame(2.5);
    }
    if (fx.glow) { FX.glow(fx.glow, 3500, 70); SND.sizzle(); }
    if (fx.light) { flash('#ffffff', 1800); FX.glow('#ffffff', 2500, 180); SND.sizzle(); }
    if (fx.sparks) FX.sparkShower('#ffe08a', 2500, 40 + fx.sparks * 80);
    if (fx.smoke) FX.smoke(fx.smoke, 0.8, 3500);
    if (fx.steam) FX.steam(fx.steam, 3000);
    if (fx.spit) { FX.sparks('#d6ecff', 25, 'surface'); SND.sizzle(); }
    if (fx.snake) { FX.startSnake(6000); SND.hiss(4); }
    if (fx.pop) setTimeout(function () { SND.pop(); FX.explosion(0.35, '#ffb300'); }, 1200);
    if (fx.explosion) {
      var size = fx.explosion;
      setTimeout(function () {
        SND.boom(size); FX.explosion(size, '#ffb24a'); flash('#fff1c4', 500 + size * 300); shake(size);
        if (size >= 2 && !$('#gearGoggles').checked) points(-5, 'explosion without goggles');
        if (size >= 2) {
          S.broken = true; FX.shatter(); SND.clink();
          setTimeout(function () { render(); UI.toast('The glassware shattered. Press Empty &amp; wash to clean up.', 'bad', 5000); }, 600);
        }
      }, fx.dart ? 1400 : 300);
    }
    if (gasCol) {
      S.gasTint = { col: gasCol, until: performance.now() + (S.hood ? 2500 : 7000) };
      FX.smoke(gasCol, toxicName ? 1 : 0.6, 4500, { alpha: 0.6 });
      var gi = setInterval(render, 300); setTimeout(function () { clearInterval(gi); render(); }, 7200);
    }
    if (toxicName) {
      setTimeout(function () {
        if (S.hood) {
          danger('Toxic gas extracted', toxicName + ' was pulled away by the fume hood. Good practice.', 1);
          points(5, 'used the fume hood');
        } else {
          SND.alarm();
          danger('DANGER: ' + toxicName + ' released', 'In a real lab this gas could seriously injure or kill. Evacuate, ventilate, and next time use the fume hood.', 3);
          points(-10, 'toxic gas without fume hood');
          stat('mistakes');
        }
      }, 700);
    } else if (maxHaz >= 3) {
      setTimeout(function () { danger('Extremely hazardous reaction', 'This is a teacher-only demonstration behind a safety screen.', 3); }, 900);
    }
    if (maxHaz >= 2) {
      var full = $('#gearGoggles').checked && $('#gearGloves').checked && $('#gearCoat').checked;
      if (full) points(3, 'full safety gear'); else if (!$('#gearGoggles').checked) UI.toast('This reaction is hazardous. Where are your goggles?', 'warn');
    }
    if (!fx.fizz && !fx.foam && !fx.ppt && !fx.flame && !fx.explosion && !gasCol && !fx.dart) SND.success();
  }

  /* ---------------- prediction + report ---------------- */
  function readPrediction() {
    var txt = $('#predictInput').value.trim(), none = $('#predictNone').checked;
    if (!txt && !none) return null;
    var keys = [], bad = [];
    if (txt) {
      txt.replace(/\u2192|->|=/g, '+').split('+').forEach(function (t) {
        t = t.trim().replace(/\((aq|s|l|g)\)$/i, '').replace(/^\d+\s*/, '');
        if (!t) return;
        try { keys.push(Chem.compositionKey(t)); } catch (e) { bad.push(t); }
      });
    }
    return { text: txt, none: none, keys: keys, bad: bad };
  }
  function clearPrediction() { $('#predictInput').value = ''; $('#predictNone').checked = false; }

  function judge(prediction, results) {
    if (!prediction) return '';
    var html = '<div class="verdict ';
    if (!results.length) {
      if (prediction.none) { points(10, 'correct prediction'); stat('correct'); SND.success(); return html + 'good">Your prediction: no reaction. Correct!</div>'; }
      return html + 'bad">You predicted ' + esc(prediction.text) + ', but nothing happened.</div>';
    }
    if (prediction.none) { SND.fail(); return html + 'bad">You predicted no reaction, but something did happen.</div>'; }
    var actual = {};
    results.forEach(function (res) { res.r.p.forEach(function (x) { actual[Chem.compositionKey(CHEM[x].f)] = CHEM[x].f; }); });
    var keys = Object.keys(actual);
    var hit = prediction.keys.filter(function (k) { return actual[k]; });
    var extra = prediction.keys.length - hit.length;
    var all = hit.length === keys.length && extra === 0;
    if (all) { points(10, 'perfect prediction'); stat('correct'); SND.success(); }
    else if (hit.length) points(4, 'partly correct prediction');
    else SND.fail();
    return html + (all ? 'good' : (hit.length ? 'part' : 'bad')) + '">Your prediction <span class="mono">' + esc(prediction.text) + '</span>: ' +
      (all ? 'spot on!' : 'matched ' + hit.length + ' of ' + keys.length + ' products' + (extra > 0 ? ', plus ' + extra + ' that did not form' : '') + '.') +
      (prediction.bad.length ? ' (Could not read: ' + esc(prediction.bad.join(', ')) + ')' : '') + '</div>';
  }

  function eqTerms(r, coef) {
    var rT = r.r.map(function (x, i) { return { f: CHEM[x].f, c: coef[i], id: x }; });
    var pT = r.p.map(function (x, i) { return { f: CHEM[x].f, c: coef[r.r.length + i], id: x }; });
    return { r: rT, p: pT };
  }
  function eqHTML(r, coef) {
    var t = eqTerms(r, coef);
    function side(list) {
      return list.map(function (x) {
        return '<span class="term">' + (x.c > 1 ? '<b class="coef">' + x.c + '</b>' : '') + Chem.fmt(x.f) + '<i class="st">' + stateSym(x.id) + '</i></span>';
      }).join(' <span class="plus">+</span> ');
    }
    var cat = r.cat ? '<span class="cat-over">' + r.cat.map(function (x) { return Chem.fmt(CHEM[x].f); }).join(', ') + '</span>' : '';
    var heat = r.heat ? '<span class="cat-over">heat</span>' : '';
    return side(t.r) + ' <span class="arrow">' + (cat || heat ? '<span class="over">' + (cat || heat) + '</span>' : '') + '&rarr;</span> ' + side(t.p);
  }

  function report(results, prediction) {
    var html = judge(prediction, results);
    results.forEach(function (res, idx) {
      var r = res.r;
      var vHint = r.vessel && r.vessel !== S.vessel ? '<div class="tip">Lab tip: this is usually done in a ' + D.VESSELS[r.vessel].name.toLowerCase() + '.</div>' : '';
      var rows = r.r.map(function (x, i) {
        var used = res.coef[i] * res.ext;
        var isAir = x === 'O2' && r.air && !isFinite(res.before[x]);
        var isSolvent = x === 'H2O';
        return '<tr><td>' + Chem.fmt(CHEM[x].f) + '</td><td>' + (isAir ? 'from air' : fmtAmount(used)) + '</td><td>' +
          (isAir || isSolvent ? '<span class="muted">excess</span>' : (res.limiting === x ? '<b class="lim">limiting</b>' : 'excess')) + '</td></tr>';
      }).join('') + r.p.map(function (x, i) {
        var mol = res.coef[r.r.length + i] * res.ext;
        return '<tr class="prod"><td>' + Chem.fmt(CHEM[x].f) + '</td><td>' + fmtAmount(mol) + '</td><td>' + round(mol * Chem.molarMass(CHEM[x].f), 3) + ' g formed</td></tr>';
      }).join('');
      html += '<div class="rx">' +
        '<div class="rx-head"><b>' + esc(r.name) + '</b><span class="tag ' + (r.hazard >= 3 ? 'red' : r.hazard >= 2 ? 'amber' : '') + '">' + esc(r.type) + '</span></div>' +
        '<div class="eq-line">' + eqHTML(r, res.coef) + '</div>' +
        '<p><b>You observe:</b> ' + esc(r.obs) + (r.fx && r.fx.smell ? ' ' + esc(r.fx.smell) + '.' : '') + '</p>' +
        '<p><b>Why:</b> ' + esc(r.explain) + '</p>' +
        (r.safety ? '<p class="safety"><b>Safety:</b> ' + esc(r.safety) + '</p>' : '') + vHint +
        '<details><summary>Amounts (stoichiometry)</summary><table class="amt"><tr><th>Substance</th><th>Amount</th><th></th></tr>' + rows + '</table></details>' +
        '<div class="rx-actions"><button class="btn small" data-anim="' + idx + '">Animate atoms</button><button class="btn small" data-practise="' + idx + '">Practise balancing this</button></div>' +
        '</div>';
    });
    var rep = $('#report');
    rep.classList.remove('muted');
    rep.innerHTML = html;
    rep.querySelectorAll('[data-anim]').forEach(function (b) { b.onclick = function () { animateRes(results[+b.getAttribute('data-anim')]); }; });
    rep.querySelectorAll('[data-practise]').forEach(function (b) {
      b.onclick = function () {
        var res = results[+b.getAttribute('data-practise')];
        global.Balancer.load(res.r.r.map(function (x) { return CHEM[x].f; }), res.r.p.map(function (x) { return CHEM[x].f; }));
        global.App.show('balance');
      };
    });
    $('#reportCard').classList.remove('pulse'); void $('#reportCard').offsetWidth; $('#reportCard').classList.add('pulse');
    results.forEach(function (res) {
      notebookAdd({ name: res.r.name, eq: eqHTML(res.r, res.coef), haz: res.r.hazard || 0, verdict: prediction ? (/class="verdict good/.test(html) ? 'good' : (/verdict part/.test(html) ? 'part' : 'bad')) : '' });
    });
    clearPrediction();
  }
  function animateRes(res) {
    var t = eqTerms(res.r, res.coef);
    $('#molTitle').textContent = res.r.name;
    $('#molEq').innerHTML = eqHTML(res.r, res.coef);
    UI.openModal('molModal');
    var a = global.MolAnim.create($('#molStage'), t.r.map(function (x) { return { coef: x.c, formula: x.f }; }), t.p.map(function (x) { return { coef: x.c, formula: x.f }; }), { width: 760, height: 280 });
    $('#molReplay').onclick = function () { a.play(); };
  }

  function noReaction(prediction, auto) {
    var present = {};
    S.items.forEach(function (it) { if (it.mol > 0) present[it.id] = true; });
    if (S.solvent > 0) present.H2O = true;
    var hints = D.HINTS.filter(function (h) {
      if (!h.has.every(function (x) { return present[x]; })) return false;
      if (h.needsHeatFor) return !S.heat;
      return true;
    }).map(function (h) { return h.msg; });
    var metals = Object.keys(present).filter(function (x) { return CHEM[x].cat === 'element' && D.SERIES.indexOf(CHEM[x].f) >= 0; });
    var saltMetal = { CuSO4: 'Cu', AgNO3: 'Ag', FeSO4: 'Fe', 'Pb(NO3)2': 'Pb' };
    metals.forEach(function (m) {
      Object.keys(saltMetal).forEach(function (s) {
        if (present[s] && D.SERIES.indexOf(CHEM[m].f) > D.SERIES.indexOf(saltMetal[s])) {
          hints.push(CHEM[m].n.split(' ')[0] + ' is less reactive than ' + saltMetal[s] + ', so it cannot displace it from ' + CHEM[s].n.toLowerCase() + '.');
        }
      });
    });
    var reactive = Object.keys(present).filter(function (x) { return !CHEM[x].ind && x !== 'starch'; });
    if (reactive.length <= 1 && !hints.length) hints.push('Only one substance is in the vessel. Add a second chemical or try heating.');
    var heatList = D.REACTIONS.filter(function (r) {
      return r.heat && !S.heat && r.r.every(function (x) { return avail(key(x), { air: r.air }) > 0 || (x === 'O2' && r.air); });
    });
    if (heatList.length) hints.push('Something may happen if you heat this. Turn on the Bunsen burner.');
    var html = judge(prediction, []);
    var pH = computePH();
    html += '<div class="rx"><div class="rx-head"><b>No chemical reaction observed</b><span class="tag">Physical mixing</span></div>' +
      '<p>The substances simply mix' + (pH != null ? ' (pH ' + pH.toFixed(1) + ', ' + phWord(pH) + ')' : '') + '.</p>' +
      (hints.length ? '<ul class="hints">' + hints.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
    if (!auto || prediction) { var rep = $('#report'); rep.classList.remove('muted'); rep.innerHTML = html; }
    clearPrediction();
  }

  /* ---------------- notebook ---------------- */
  function notebookAdd(entry) {
    var nb = UI.Store.get('notebook', []);
    entry.t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    nb.unshift(entry); if (nb.length > 40) nb.length = 40;
    UI.Store.set('notebook', nb);
    renderNotebook();
  }
  function renderNotebook() {
    var nb = UI.Store.get('notebook', []);
    $('#notebook').innerHTML = nb.length ? nb.map(function (e) {
      return '<li class="' + (e.haz >= 3 ? 'haz3' : '') + '"><div><b>' + esc(e.name) + '</b> <span class="muted small">' + esc(e.t) + '</span>' +
        (e.verdict ? ' <span class="v ' + e.verdict + '">' + (e.verdict === 'good' ? 'predicted' : e.verdict === 'part' ? 'partly' : 'missed') + '</span>' : '') +
        '</div><div class="eq-line small">' + e.eq + '</div></li>';
    }).join('') : '<li class="muted small">Your experiments will be logged here.</li>';
  }

  /* ---------------- burner, hood, empty ---------------- */
  function setHeat(on) {
    S.heat = on;
    $('#heatBtn').setAttribute('aria-pressed', on);
    $('#heatBtn').classList.toggle('on', on);
    $('#burnerFlame').classList.toggle('on', on);
    if (on) {
      SND.ignite();
      clearTimeout(S.heatTimer);
      S.heatTimer = setTimeout(function () {
        if (!S.heat || S.busy || S.broken) return;
        if (S.items.length || S.solvent > 0) {
          var c = findReactions(false, {});
          if (c.some(function (r) { return r.heat; }) || !$('#predictMode').checked) runReactions(false);
        }
      }, 1600);
    }
  }
  function tick() {
    var target = S.heat ? (liquidVol() > 0.5 ? 100 : 350) : 22;
    var rate = S.heat ? 2.4 : 0.6;
    if (Math.abs(S.temp - target) > 0.2) {
      S.temp += Math.sign(target - S.temp) * Math.min(rate, Math.abs(target - S.temp));
      if (S.temp > 100 && liquidVol() > 0.5) S.temp = 100;
      $('#tempVal').textContent = S.temp.toFixed(1);
      $('#tempBadge').classList.toggle('hot', S.temp > 45);
    }
    if (S.heat && liquidVol() > 0.5 && S.temp >= 96 && !S.broken) FX.boil(520);
  }
  function setHood(on) {
    S.hood = on; FX.setHood(on);
    $('#hoodBtn').setAttribute('aria-pressed', on);
    $('#hoodBtn').classList.toggle('on', on);
    $('#hood').classList.toggle('on', on);
    if (on) SND.whoosh();
  }
  function emptyVessel() {
    if (S.busy) return;
    if (!S.items.length && S.solvent <= 0 && !S.broken) return;
    var wasBroken = S.broken;
    S.items = []; S.solvent = 0; S.broken = false; S.unmixed = false; S.cloud = null; S.gasTint = null; S.temp = Math.min(S.temp, 30);
    FX.clearAll();
    SND.pour(1); if (wasBroken) setTimeout(SND.clink, 300);
    UI.toast(wasBroken ? 'Broken glass swept up and replaced with a new ' + D.VESSELS[S.vessel].name.toLowerCase() + '.' : 'Vessel emptied into the waste beaker and rinsed.');
    render();
  }

  /* ---------------- init ---------------- */
  function init() {
    FX.init($('#fxCanvas'));
    renderCats(); renderBank(); renderGlassware();
    setVessel('beaker', true);
    renderDispense(); renderNotebook();
    points(0);
    $('#bankCats').onclick = function (e) { var b = e.target.closest('[data-cat]'); if (!b) return; S.cat = b.getAttribute('data-cat'); renderCats(); renderBank(); SND.click(); };
    $('#bankSearch').oninput = function () { S.search = this.value; renderBank(); };
    $('#bankList').onclick = function (e) {
      var b = e.target.closest('[data-id]'); if (!b) return;
      SND.unlock(); SND.click();
      var id = b.getAttribute('data-id');
      if (S.selected !== id) S.weighed = 0;
      S.selected = id; renderBank(); renderDispense();
      if (global.innerWidth < 1100) $('#dispense').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
    $('#glassware').onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; SND.unlock(); setVessel(b.getAttribute('data-v')); };
    $('#mixBtn').onclick = function () { mix(false); };
    $('#heatBtn').onclick = function () { SND.unlock(); setHeat(!S.heat); };
    $('#hoodBtn').onclick = function () { SND.unlock(); setHood(!S.hood); };
    $('#emptyBtn').onclick = function () { SND.unlock(); emptyVessel(); };
    $('#clearNotebook').onclick = function () { UI.Store.set('notebook', []); renderNotebook(); };
    $('#predictNone').onchange = function () { if (this.checked) $('#predictInput').value = ''; };
    $('#predictInput').oninput = function () { if (this.value) $('#predictNone').checked = false; };
    setInterval(tick, 500);
  }

  global.Lab = { init: init, state: S, points: points, renderNotebook: renderNotebook, select: function (id) { S.selected = id; renderBank(); renderDispense(); } };
})(window);
