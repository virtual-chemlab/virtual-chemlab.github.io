/* ChemLab Virtual - core chemistry engine
 * Formula parsing, molar masses, equation balancing, display helpers.
 * Plain ASCII formulas: H2SO4, Ca(OH)2, CuSO4.5H2O (dot = hydrate)
 */
(function (global) {
  'use strict';

  var ATOMIC_MASS = {
    H: 1.008, He: 4.003, Li: 6.94, Be: 9.012, B: 10.81, C: 12.011, N: 14.007, O: 15.999,
    F: 18.998, Ne: 20.18, Na: 22.99, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974,
    S: 32.06, Cl: 35.45, Ar: 39.948, K: 39.098, Ca: 40.078, Ti: 47.867, V: 50.942,
    Cr: 51.996, Mn: 54.938, Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38,
    Br: 79.904, Rb: 85.468, Sr: 87.62, Ag: 107.868, Sn: 118.71, I: 126.904, Ba: 137.327,
    Pt: 195.084, Au: 196.967, Hg: 200.59, Pb: 207.2, Rh: 102.906, Cs: 132.905, U: 238.029
  };

  var ELEMENT_NAMES = {
    H: 'Hydrogen', He: 'Helium', Li: 'Lithium', Be: 'Beryllium', B: 'Boron', C: 'Carbon',
    N: 'Nitrogen', O: 'Oxygen', F: 'Fluorine', Ne: 'Neon', Na: 'Sodium', Mg: 'Magnesium',
    Al: 'Aluminium', Si: 'Silicon', P: 'Phosphorus', S: 'Sulfur', Cl: 'Chlorine', Ar: 'Argon',
    K: 'Potassium', Ca: 'Calcium', Ti: 'Titanium', V: 'Vanadium', Cr: 'Chromium',
    Mn: 'Manganese', Fe: 'Iron', Co: 'Cobalt', Ni: 'Nickel', Cu: 'Copper', Zn: 'Zinc',
    Br: 'Bromine', Rb: 'Rubidium', Sr: 'Strontium', Ag: 'Silver', Sn: 'Tin', I: 'Iodine',
    Ba: 'Barium', Pt: 'Platinum', Au: 'Gold', Hg: 'Mercury', Pb: 'Lead', Rh: 'Rhodium',
    Cs: 'Caesium', U: 'Uranium'
  };

  /* CPK-style colours for atom spheres */
  var ATOM_COLOR = {
    H: '#f4f4f4', C: '#3b3b3b', N: '#3050f8', O: '#ff2d2d', F: '#90e050', Cl: '#1ff01f',
    Br: '#a62929', I: '#940094', S: '#ffd423', P: '#ff8000', Na: '#ab5cf2', K: '#8f40d4',
    Li: '#cc80ff', Ca: '#3dff00', Mg: '#8aff00', Fe: '#e06633', Cu: '#c88033', Zn: '#7d80b0',
    Al: '#bfa6a6', Ag: '#c0c0c0', Pb: '#575961', Ba: '#00c900', Mn: '#9c7ac7', Cr: '#8a99c7',
    Si: '#f0c8a0', V: '#a6a6ab', Pt: '#d0d0e0', Au: '#ffd123', Hg: '#b8b8d0', Ni: '#50d050',
    Co: '#f090a0', Sn: '#668080', Rh: '#0a7d8c'
  };

  function atomColor(el) { return ATOM_COLOR[el] || '#ff69b4'; }
  function atomRadius(el) {
    if (el === 'H') return 6;
    var m = ATOMIC_MASS[el] || 20;
    if (m < 20) return 9;
    if (m < 60) return 10.5;
    return 12;
  }

  function addCounts(a, b, mult) {
    for (var k in b) { if (b.hasOwnProperty(k)) { a[k] = (a[k] || 0) + b[k] * mult; } }
    return a;
  }

  /* Parse a formula into {El: count}. Throws Error on bad input. */
  function parseFormula(formula) {
    var f = String(formula).trim()
      .replace(/\((aq|s|l|g)\)$/i, '')
      .replace(/\s+/g, '');
    if (!f) throw new Error('Empty formula');
    var parts = f.split(/[.*]/);
    var total = {};
    for (var p = 0; p < parts.length; p++) {
      var part = parts[p];
      var lead = part.match(/^(\d+)(.*)$/);
      var mult = 1;
      if (lead && p > 0) { mult = parseInt(lead[1], 10); part = lead[2]; }
      addCounts(total, parseGroup(part), mult);
    }
    return total;
  }

  function parseGroup(s) {
    var stack = [{}];
    var i = 0;
    while (i < s.length) {
      var ch = s[i];
      if (ch === '(' || ch === '[') { stack.push({}); i++; continue; }
      if (ch === ')' || ch === ']') {
        if (stack.length < 2) throw new Error('Unbalanced brackets in ' + s);
        i++;
        var num = '';
        while (i < s.length && /\d/.test(s[i])) { num += s[i]; i++; }
        var grp = stack.pop();
        addCounts(stack[stack.length - 1], grp, num ? parseInt(num, 10) : 1);
        continue;
      }
      if (/[A-Z]/.test(ch)) {
        var el = ch; i++;
        while (i < s.length && /[a-z]/.test(s[i])) { el += s[i]; i++; }
        if (!ATOMIC_MASS.hasOwnProperty(el)) throw new Error('Unknown element "' + el + '"');
        var n = '';
        while (i < s.length && /\d/.test(s[i])) { n += s[i]; i++; }
        var top = stack[stack.length - 1];
        top[el] = (top[el] || 0) + (n ? parseInt(n, 10) : 1);
        continue;
      }
      throw new Error('Unexpected character "' + ch + '" in ' + s);
    }
    if (stack.length !== 1) throw new Error('Unbalanced brackets in ' + s);
    return stack[0];
  }

  function molarMass(formula) {
    var c = parseFormula(formula), m = 0;
    for (var el in c) { if (c.hasOwnProperty(el)) m += ATOMIC_MASS[el] * c[el]; }
    return m;
  }

  /* Canonical composition key, used to compare student guesses */
  function compositionKey(formula) {
    var c = parseFormula(formula);
    return Object.keys(c).sort().map(function (k) { return k + c[k]; }).join('');
  }

  /* Display formula as HTML with subscripts and hydrate dot */
  function fmt(formula) {
    if (!formula) return '';
    return String(formula).split('.').map(function (seg, i) {
      var lead = '';
      if (i > 0) { var m = seg.match(/^(\d+)(.*)$/); if (m) { lead = m[1]; seg = m[2]; } }
      return lead + seg.replace(/([A-Za-z\)\]])(\d+)/g, '$1<sub>$2</sub>');
    }).join('&middot;');
  }

  /* ---------- Rational arithmetic for exact balancing ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a; }
  function lcm(a, b) { return a / gcd(a, b) * b; }
  function Fr(n, d) {
    if (d === undefined) d = 1;
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d) || 1;
    return { n: n / g, d: d / g };
  }
  function fsub(a, b) { return Fr(a.n * b.d - b.n * a.d, a.d * b.d); }
  function fmul(a, b) { return Fr(a.n * b.n, a.d * b.d); }
  function fdiv(a, b) { return Fr(a.n * b.d, a.d * b.n); }

  /* Balance: arrays of formula strings. Returns integer coefficient array
   * [reactants..., products...] or null if impossible / ambiguous. */
  function balance(reactants, products) {
    var species = reactants.concat(products);
    var comps = species.map(parseFormula);
    var elements = {};
    comps.forEach(function (c) { for (var k in c) elements[k] = true; });
    var els = Object.keys(elements);
    var nCols = species.length;
    var M = els.map(function (el) {
      return species.map(function (_, j) {
        var v = comps[j][el] || 0;
        return Fr(j < reactants.length ? v : -v);
      });
    });
    // Row reduce
    var pivCols = [], r = 0;
    for (var c = 0; c < nCols && r < M.length; c++) {
      var piv = -1;
      for (var i = r; i < M.length; i++) { if (M[i][c].n !== 0) { piv = i; break; } }
      if (piv < 0) continue;
      var tmp = M[r]; M[r] = M[piv]; M[piv] = tmp;
      var pv = M[r][c];
      for (var j = 0; j < nCols; j++) M[r][j] = fdiv(M[r][j], pv);
      for (i = 0; i < M.length; i++) {
        if (i !== r && M[i][c].n !== 0) {
          var f = M[i][c];
          for (j = 0; j < nCols; j++) M[i][j] = fsub(M[i][j], fmul(f, M[r][j]));
        }
      }
      pivCols.push(c); r++;
    }
    var free = [];
    for (c = 0; c < nCols; c++) if (pivCols.indexOf(c) < 0) free.push(c);
    if (free.length !== 1) return null;
    var fc = free[0];
    var sol = new Array(nCols);
    sol[fc] = Fr(1);
    for (i = 0; i < pivCols.length; i++) {
      sol[pivCols[i]] = Fr(-M[i][fc].n, M[i][fc].d);
    }
    var L = 1;
    sol.forEach(function (x) { L = lcm(L, x.d); });
    var ints = sol.map(function (x) { return x.n * (L / x.d); });
    if (ints.every(function (x) { return x < 0; })) ints = ints.map(function (x) { return -x; });
    if (ints.some(function (x) { return x <= 0; })) return null;
    var G = ints.reduce(function (a, b) { return gcd(a, b); });
    return ints.map(function (x) { return x / G; });
  }

  /* Tally atoms for one side given [{coef, formula}] */
  function tally(terms) {
    var t = {};
    terms.forEach(function (term) { addCounts(t, parseFormula(term.formula), term.coef); });
    return t;
  }

  /* Parse a typed equation like "2H2 + O2 -> 2H2O" */
  function parseEquation(text) {
    var s = String(text).replace(/\u2192|=>|-->|=|\u21cc|<=>|<->/g, '->');
    var sides = s.split('->');
    if (sides.length !== 2) throw new Error('Use -> (or =) between reactants and products');
    function side(str) {
      return str.split('+').map(function (t) { return t.trim(); }).filter(Boolean).map(function (t) {
        t = t.replace(/\((aq|s|l|g)\)$/i, '');
        var m = t.match(/^(\d+)\s*(.+)$/);
        if (m && /^[A-Z(\[]/.test(m[2])) return { coef: parseInt(m[1], 10), formula: m[2].trim() };
        return { coef: 1, formula: t };
      });
    }
    var r = side(sides[0]), p = side(sides[1]);
    if (!r.length || !p.length) throw new Error('Both sides need at least one substance');
    r.concat(p).forEach(function (x) { parseFormula(x.formula); });
    return { reactants: r, products: p };
  }

  function equationHTML(reactants, products, rCoef, pCoef, arrow) {
    function side(list, coefs) {
      return list.map(function (f, i) {
        var c = coefs ? coefs[i] : 1;
        return '<span class="term">' + (c > 1 ? '<b class="coef">' + c + '</b>' : '') + fmt(f) + '</span>';
      }).join(' <span class="plus">+</span> ');
    }
    return side(reactants, rCoef) + ' <span class="arrow">' + (arrow || '&rarr;') + '</span> ' + side(products, pCoef);
  }

  global.Chem = {
    ATOMIC_MASS: ATOMIC_MASS,
    ELEMENT_NAMES: ELEMENT_NAMES,
    atomColor: atomColor,
    atomRadius: atomRadius,
    parseFormula: parseFormula,
    molarMass: molarMass,
    compositionKey: compositionKey,
    fmt: fmt,
    balance: balance,
    tally: tally,
    parseEquation: parseEquation,
    equationHTML: equationHTML,
    gcd: gcd,
    lcm: lcm
  };
})(typeof window !== 'undefined' ? window : globalThis);
