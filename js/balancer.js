/* ChemLab Virtual - equation balancer and challenge mode */
(function (global) {
  'use strict';
  var Chem = global.Chem, UI = global.UI, $ = UI.$, esc = UI.esc, SND = global.LabAudio;

  var CHALLENGES = {
    1: ['H2 + O2 -> H2O', 'Na + Cl2 -> NaCl', 'Mg + O2 -> MgO', 'N2 + H2 -> NH3', 'H2 + Cl2 -> HCl', 'Zn + HCl -> ZnCl2 + H2',
      'Fe + S -> FeS', 'Na + H2O -> NaOH + H2', 'Mg + HCl -> MgCl2 + H2', 'SO2 + O2 -> SO3', 'K + H2O -> KOH + H2',
      'CH4 + O2 -> CO2 + H2O', 'H2O2 -> H2O + O2', 'Ca + H2O -> Ca(OH)2 + H2', 'CuO + H2 -> Cu + H2O'],
    2: ['Fe + O2 -> Fe2O3', 'Al + O2 -> Al2O3', 'C3H8 + O2 -> CO2 + H2O', 'Fe2O3 + CO -> Fe + CO2', 'Al + HCl -> AlCl3 + H2',
      'Ca(OH)2 + HNO3 -> Ca(NO3)2 + H2O', 'Pb(NO3)2 + KI -> PbI2 + KNO3', 'NH3 + O2 -> NO + H2O', 'Fe2O3 + Al -> Al2O3 + Fe',
      'C2H5OH + O2 -> CO2 + H2O', 'Cu + AgNO3 -> Cu(NO3)2 + Ag', 'NO2 + H2O + O2 -> HNO3', 'Na2CO3 + HCl -> NaCl + H2O + CO2',
      'Al2O3 -> Al + O2', 'NH3 + H2SO4 -> (NH4)2SO4'],
    3: ['C6H12O6 + O2 -> CO2 + H2O', 'Cu + HNO3 -> Cu(NO3)2 + NO2 + H2O', 'C8H18 + O2 -> CO2 + H2O', 'KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2',
      'Al2(SO4)3 + Ca(OH)2 -> Al(OH)3 + CaSO4', 'FeS2 + O2 -> Fe2O3 + SO2', 'Ca3(PO4)2 + SiO2 + C -> CaSiO3 + P4 + CO',
      'K2Cr2O7 + HCl -> KCl + CrCl3 + Cl2 + H2O', 'Fe + H2O -> Fe3O4 + H2', 'Cu + HNO3 -> Cu(NO3)2 + NO + H2O',
      'C12H22O11 + O2 -> CO2 + H2O', 'P4 + O2 -> P4O10', 'Al + Fe3O4 -> Al2O3 + Fe', 'C2H6 + O2 -> CO2 + H2O', 'NH3 + O2 -> N2 + H2O']
  };

  var level = 1, current = null, streak = 0;

  function row(side, coef, formula) {
    var d = document.createElement('div');
    d.className = 'eq-row';
    d.innerHTML = '<input type="number" class="input coef-in" min="1" max="99" value="' + (coef || 1) + '" aria-label="Coefficient">' +
      '<input class="input mono f-in" value="' + esc(formula || '') + '" placeholder="Formula" aria-label="Formula">' +
      '<span class="mini"></span><button class="icon-btn rm" title="Remove" aria-label="Remove">' +
      '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button>';
    $('#' + (side === 'r' ? 'reactantRows' : 'productRows')).appendChild(d);
    d.querySelector('.rm').onclick = function () { d.parentNode.removeChild(d); update(); };
    d.querySelectorAll('input').forEach(function (i) { i.oninput = update; });
    return d;
  }
  function read(side) {
    var rows = Array.prototype.slice.call($('#' + (side === 'r' ? 'reactantRows' : 'productRows')).querySelectorAll('.eq-row'));
    return rows.map(function (r) {
      return { el: r, coef: Math.max(0, parseInt(r.querySelector('.coef-in').value, 10) || 0), formula: r.querySelector('.f-in').value.trim() };
    }).filter(function (x) { return x.formula; });
  }

  function update() {
    var R = read('r'), P = read('p');
    var errors = [];
    [R, P].forEach(function (list) {
      list.forEach(function (t) {
        var mini = t.el.querySelector('.mini');
        try { Chem.parseFormula(t.formula); t.el.classList.remove('err'); mini.innerHTML = global.MolAnim.miniMolecule(t.formula, 30); }
        catch (e) { t.el.classList.add('err'); mini.innerHTML = ''; errors.push(e.message); }
      });
    });
    if (!R.length || !P.length) { $('#eqDisplay').innerHTML = '<span class="muted">Add at least one reactant and one product.</span>'; $('#tallyTable').innerHTML = ''; legend([]); return null; }
    if (errors.length) { $('#eqDisplay').innerHTML = '<span class="err-text">' + esc(errors[0]) + '</span>'; $('#tallyTable').innerHTML = ''; return null; }
    $('#eqDisplay').innerHTML = Chem.equationHTML(R.map(function (x) { return x.formula; }), P.map(function (x) { return x.formula; }), R.map(function (x) { return x.coef; }), P.map(function (x) { return x.coef; }));
    var L = Chem.tally(R), Rt = Chem.tally(P);
    var els = Object.keys(L).concat(Object.keys(Rt)).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var ok = true;
    var html = '<table><tr><th>Element</th><th>Reactant side</th><th>Product side</th><th></th></tr>';
    els.forEach(function (e) {
      var a = L[e] || 0, b = Rt[e] || 0, good = a === b;
      if (!good) ok = false;
      html += '<tr class="' + (good ? 'ok' : 'no') + '"><td><span class="atom-dot" style="background:' + Chem.atomColor(e) + '"></span>' + e + ' <span class="muted small">' + (Chem.ELEMENT_NAMES[e] || '') + '</span></td>' +
        '<td>' + dots(e, a) + ' <b>' + a + '</b></td><td>' + dots(e, b) + ' <b>' + b + '</b></td><td>' + (good ? '<span class="ok-mark">OK</span>' : '<span class="no-mark">' + (a > b ? 'more on left' : 'more on right') + '</span>') + '</td></tr>';
    });
    $('#tallyTable').innerHTML = html + '</table>';
    legend(els);
    return { R: R, P: P, ok: ok, els: els };
  }
  function dots(e, n) {
    var s = '<span class="dots">';
    for (var i = 0; i < Math.min(n, 24); i++) s += '<i style="background:' + Chem.atomColor(e) + '"></i>';
    return s + (n > 24 ? '<em>+' + (n - 24) + '</em>' : '') + '</span>';
  }
  function legend(els) {
    $('#atomLegend').innerHTML = els.map(function (e) { return '<span><i style="background:' + Chem.atomColor(e) + '"></i>' + e + '</span>'; }).join('');
  }
  function msg(html, kind) { var m = $('#balanceMsg'); m.className = 'msg ' + (kind || ''); m.innerHTML = html; }

  function check() {
    SND.unlock();
    var u = update(); if (!u) { msg('Fix the formulas first.', 'bad'); return; }
    if (u.R.concat(u.P).some(function (t) { return t.coef < 1; })) { msg('Every coefficient must be at least 1.', 'bad'); SND.fail(); return; }
    if (u.ok) {
      var g = u.R.concat(u.P).map(function (t) { return t.coef; }).reduce(function (a, b) { return Chem.gcd(a, b); });
      if (g > 1) { msg('Balanced, but every coefficient can be divided by ' + g + '. Use the smallest whole numbers.', 'part'); return; }
      msg('Balanced! Every atom on the left is accounted for on the right.', 'good'); SND.success();
      animate();
    } else {
      msg('Not balanced yet. The red rows show which atoms do not match.', 'bad'); SND.fail();
    }
  }
  function hint() {
    var u = update(); if (!u) return;
    if (u.ok) { msg('It is already balanced.', 'good'); return; }
    var L = Chem.tally(u.R), Rt = Chem.tally(u.P);
    var bad = u.els.filter(function (e) { return (L[e] || 0) !== (Rt[e] || 0); });
    var pick = bad.filter(function (e) { return e !== 'H' && e !== 'O'; })[0] || bad[0];
    var tip = 'Start with <b>' + pick + '</b>: ' + (L[pick] || 0) + ' on the left, ' + (Rt[pick] || 0) + ' on the right.';
    if (pick === 'O' || pick === 'H') tip += ' Hydrogen and oxygen often appear in several substances, so balance them last.';
    if (bad.indexOf('O') >= 0 && bad.length === 1) tip += ' If an O2 needs a half, double every coefficient.';
    msg(tip, 'part');
  }
  function solve() {
    var u = update(); if (!u) return;
    var c = Chem.balance(u.R.map(function (t) { return t.formula; }), u.P.map(function (t) { return t.formula; }));
    if (!c) { msg('This equation cannot be balanced with these substances (or has more than one answer). Check the formulas.', 'bad'); return; }
    u.R.concat(u.P).forEach(function (t, i) { t.el.querySelector('.coef-in').value = c[i]; });
    update(); msg('Here is the balanced equation. Try a challenge to practise!', 'part');
  }
  function animate() {
    var u = update(); if (!u) return;
    if (!u.ok) { msg('Balance it first, otherwise some atoms would appear from nowhere!', 'bad'); return; }
    global.MolAnim.create($('#balanceMol'), u.R.map(function (t) { return { coef: t.coef, formula: t.formula }; }), u.P.map(function (t) { return { coef: t.coef, formula: t.formula }; }), { width: 640, height: 240 });
  }

  function load(reactants, products, coefs) {
    $('#reactantRows').innerHTML = ''; $('#productRows').innerHTML = '';
    reactants.forEach(function (f, i) { row('r', coefs ? coefs[i] : 1, f); });
    products.forEach(function (f, i) { row('p', coefs ? coefs[reactants.length + i] : 1, f); });
    msg('Set the coefficients so both sides have the same atoms.', '');
    update();
  }
  function loadText() {
    try {
      var e = Chem.parseEquation($('#eqText').value);
      load(e.reactants.map(function (t) { return t.formula; }), e.products.map(function (t) { return t.formula; }), e.reactants.concat(e.products).map(function (t) { return t.coef; }));
    } catch (err) { msg(esc(err.message), 'bad'); }
  }

  /* ---------- challenge mode ---------- */
  function newChallenge() {
    SND.unlock();
    var list = CHALLENGES[level];
    var pick;
    do { pick = list[Math.floor(Math.random() * list.length)]; } while (current && list.length > 1 && pick === current.text);
    var e = Chem.parseEquation(pick);
    current = { text: pick, r: e.reactants.map(function (t) { return t.formula; }), p: e.products.map(function (t) { return t.formula; }) };
    current.answer = Chem.balance(current.r, current.p);
    var inputs = function (list, off) {
      return list.map(function (f, i) {
        return '<span class="ch-term"><input type="number" min="1" max="99" class="input coef-in" data-i="' + (off + i) + '" placeholder="?">' + Chem.fmt(f) + '</span>';
      }).join(' <span class="plus">+</span> ');
    };
    $('#challengeCard').innerHTML = '<div class="ch-eq">' + inputs(current.r, 0) + ' <span class="arrow">&rarr;</span> ' + inputs(current.p, current.r.length) + '</div>' +
      '<div class="actions"><button class="btn primary" id="chCheck">Check</button><button class="btn" id="chToBuilder">Open in builder</button><button class="btn" id="chReveal">Reveal</button></div><div class="msg" id="chMsg"></div>';
    $('#chCheck').onclick = checkChallenge;
    $('#chReveal').onclick = function () {
      $('#challengeCard').querySelectorAll('.coef-in').forEach(function (inp) { inp.value = current.answer[+inp.getAttribute('data-i')]; });
      streak = 0; $('#streak').textContent = 'Streak 0';
      $('#chMsg').className = 'msg part'; $('#chMsg').textContent = 'Answer revealed. Streak reset. Try another!';
    };
    $('#chToBuilder').onclick = function () { load(current.r, current.p); };
    var first = $('#challengeCard').querySelector('.coef-in'); if (first) first.focus();
    $('#challengeCard').querySelectorAll('.coef-in').forEach(function (inp) { inp.onkeydown = function (ev) { if (ev.key === 'Enter') checkChallenge(); }; });
  }
  function checkChallenge() {
    var vals = [];
    $('#challengeCard').querySelectorAll('.coef-in').forEach(function (inp) { vals[+inp.getAttribute('data-i')] = parseInt(inp.value, 10) || 1; });
    var L = Chem.tally(current.r.map(function (f, i) { return { formula: f, coef: vals[i] }; }));
    var Rt = Chem.tally(current.p.map(function (f, i) { return { formula: f, coef: vals[current.r.length + i] }; }));
    var ok = Object.keys(L).every(function (k) { return L[k] === Rt[k]; }) && Object.keys(Rt).every(function (k) { return L[k] === Rt[k]; });
    var m = $('#chMsg');
    if (ok) {
      var g = vals.reduce(function (a, b) { return Chem.gcd(a, b); });
      streak++; $('#streak').textContent = 'Streak ' + streak;
      m.className = 'msg good';
      m.innerHTML = 'Correct!' + (g > 1 ? ' (Simplest form divides everything by ' + g + '.)' : '') + ' Watch the atoms below.';
      SND.success();
      global.Lab.points(level * 4 + (streak >= 3 ? 2 : 0), 'balanced an equation');
      var st = UI.Store.get('stats', {}); st.balanced = (st.balanced || 0) + 1; UI.Store.set('stats', st);
      global.MolAnim.create($('#balanceMol'), current.r.map(function (f, i) { return { formula: f, coef: vals[i] }; }), current.p.map(function (f, i) { return { formula: f, coef: vals[current.r.length + i] }; }), { width: 640, height: 240 });
      legend(Object.keys(L));
    } else {
      streak = 0; $('#streak').textContent = 'Streak 0';
      var bad = Object.keys(L).filter(function (k) { return L[k] !== Rt[k]; });
      m.className = 'msg bad'; m.innerHTML = 'Not quite. Check ' + bad.map(function (b) { return '<b>' + b + '</b> (' + L[b] + ' vs ' + (Rt[b] || 0) + ')'; }).join(', ') + '.';
      SND.fail();
    }
  }

  function init() {
    $('#addReactant').onclick = function () { row('r', 1, ''); };
    $('#addProduct').onclick = function () { row('p', 1, ''); };
    $('#checkBtn').onclick = check;
    $('#hintBtn').onclick = hint;
    $('#solveBtn').onclick = solve;
    $('#animateBtn').onclick = animate;
    $('#clearEq').onclick = function () { load(['', ''], ['']); $('#eqText').value = ''; };
    $('#eqLoad').onclick = loadText;
    $('#eqText').onkeydown = function (e) { if (e.key === 'Enter') loadText(); };
    $('#newChallenge').onclick = newChallenge;
    $('#levelChips').onclick = function (e) {
      var b = e.target.closest('[data-level]'); if (!b) return;
      level = +b.getAttribute('data-level');
      $('#levelChips').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('active', c === b); });
      newChallenge();
    };
    load(['H2', 'O2'], ['H2O']);
    newChallenge();
  }

  global.Balancer = { init: init, load: load, CHALLENGES: CHALLENGES };
})(window);
