/* ChemLab Virtual - atom rearrangement animation.
 * Draws reactant molecules as ball clusters, then flies every atom to its
 * place in the product molecules. Works for any balanced equation.
 */
(function (global) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var D = 15; // bond spacing
  var uid = 0;

  function hexSpiral(n) {
    var pts = [[0, 0]];
    var ring = 1;
    var dirs = [[1, 0], [0.5, 0.866], [-0.5, 0.866], [-1, 0], [-0.5, -0.866], [0.5, -0.866]];
    while (pts.length < n) {
      var x = dirs[4][0] * ring, y = dirs[4][1] * ring;
      for (var side = 0; side < 6 && pts.length < n; side++) {
        for (var s = 0; s < ring && pts.length < n; s++) {
          pts.push([x, y]);
          x += dirs[side][0]; y += dirs[side][1];
        }
      }
      ring++;
    }
    return pts.map(function (p) { return [p[0] * D, p[1] * D]; });
  }

  /* Returns [{el, x, y}] around the origin */
  function layoutMolecule(formula) {
    var counts = global.Chem.parseFormula(formula);
    var m = String(formula).match(/^C(\d+)H(\d+)$/);
    if (m) {
      var n = parseInt(m[1], 10), h = parseInt(m[2], 10);
      if (n >= 2 && (h === 2 * n + 2 || h === 2 * n)) return chain(n, h);
    }
    var els = Object.keys(counts);
    var heavy = els.filter(function (e) { return e !== 'H' && e !== 'O'; });
    heavy.sort(function (a, b) { return counts[a] - counts[b]; });
    var order = [];
    heavy.forEach(function (e) { for (var i = 0; i < counts[e]; i++) order.push(e); });
    if (counts.O) for (var i = 0; i < counts.O; i++) order.push('O');
    if (counts.H) for (i = 0; i < counts.H; i++) order.push('H');
    var pts = hexSpiral(order.length);
    return order.map(function (el, i) { return { el: el, x: pts[i][0], y: pts[i][1] }; });
  }

  function chain(n, h) {
    var atoms = [], hs = [];
    for (var i = 0; i < n; i++) {
      var hc = (i === 0 || i === n - 1) ? 3 : 2;
      hs.push(hc);
    }
    if (h === 2 * n) { hs[0] -= 1; hs[1] -= 1; }
    for (i = 0; i < n; i++) {
      var cx = i * D * 1.1, cy = (i % 2) * D * 0.5;
      atoms.push({ el: 'C', x: cx, y: cy });
      var up = (i % 2) ? 1 : -1;
      var spots = [[0, up * D * 0.95], [0, -up * D * 0.95]];
      if (i === 0) spots.unshift([-D * 0.95, 0]);
      if (i === n - 1) spots.unshift([D * 0.95, 0]);
      for (var k = 0; k < hs[i]; k++) atoms.push({ el: 'H', x: cx + spots[k][0], y: cy + spots[k][1] });
    }
    return atoms;
  }

  function bbox(atoms) {
    var b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    atoms.forEach(function (a) {
      var r = global.Chem.atomRadius(a.el);
      b.x0 = Math.min(b.x0, a.x - r); b.x1 = Math.max(b.x1, a.x + r);
      b.y0 = Math.min(b.y0, a.y - r); b.y1 = Math.max(b.y1, a.y + r);
    });
    return b;
  }

  /* Place molecules of one side in a region; returns {mols:[{formula, atoms(abs), cx, cy, label}], scale} */
  function layoutSide(terms, x0, x1, h) {
    var mols = [];
    terms.forEach(function (t) {
      var lay = layoutMolecule(t.formula);
      for (var c = 0; c < Math.min(t.coef, 12); c++) mols.push({ formula: t.formula, atoms: lay.map(function (a) { return { el: a.el, x: a.x, y: a.y }; }) });
    });
    mols.forEach(function (m) {
      var b = bbox(m.atoms);
      m.w = b.x1 - b.x0; m.h = b.y1 - b.y0;
      m.atoms.forEach(function (a) { a.x -= b.x0; a.y -= b.y0; });
    });
    var width = x1 - x0, gap = 14;
    function pack(s) {
      var rows = [], row = [], rw = 0;
      mols.forEach(function (m) {
        var w = m.w * s;
        if (row.length && rw + w + gap > width) { rows.push(row); row = []; rw = 0; }
        row.push(m); rw += w + gap;
      });
      if (row.length) rows.push(row);
      var th = 0;
      rows.forEach(function (r) { th += Math.max.apply(null, r.map(function (m) { return m.h * s; })) + gap + 14; });
      return { rows: rows, th: th };
    }
    var s = 1, p = pack(s);
    while ((p.th > h - 10) && s > 0.25) { s *= 0.9; p = pack(s); }
    var y = Math.max(6, (h - p.th) / 2);
    p.rows.forEach(function (r) {
      var rh = Math.max.apply(null, r.map(function (m) { return m.h * s; }));
      var rw = r.reduce(function (acc, m) { return acc + m.w * s + gap; }, -gap);
      var x = x0 + (width - rw) / 2;
      r.forEach(function (m) {
        var oy = y + (rh - m.h * s) / 2;
        m.atoms.forEach(function (a) { a.x = x + a.x * s; a.y = oy + a.y * s; });
        m.cx = x + m.w * s / 2; m.cy = y + rh + 10; m.s = s;
        x += m.w * s + gap;
      });
      y += rh + gap + 14;
    });
    return { mols: mols, scale: s };
  }

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs.hasOwnProperty(k)) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function bondsFor(mol, s) {
    var out = [];
    for (var i = 0; i < mol.atoms.length; i++) {
      for (var j = i + 1; j < mol.atoms.length; j++) {
        var a = mol.atoms[i], b = mol.atoms[j];
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < D * 1.12 * s && !(a.el === 'H' && b.el === 'H' && mol.atoms.length > 2)) out.push([a, b]);
      }
    }
    return out;
  }

  /* Main entry: build animation inside a container element */
  function create(container, reactants, products, opts) {
    opts = opts || {};
    var W = opts.width || 640, H = opts.height || 220;
    container.innerHTML = '';
    var id = 'mol' + (++uid);
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'mol-svg', role: 'img', 'aria-label': 'Atoms rearranging during the reaction' }, container);
    var defs = el('defs', {}, svg);
    var used = {};
    function grad(e) {
      if (used[e]) return 'url(#' + id + e + ')';
      used[e] = true;
      var g = el('radialGradient', { id: id + e, cx: '35%', cy: '30%', r: '70%' }, defs);
      el('stop', { offset: '0%', 'stop-color': '#ffffff', 'stop-opacity': '0.95' }, g);
      el('stop', { offset: '35%', 'stop-color': global.Chem.atomColor(e) }, g);
      el('stop', { offset: '100%', 'stop-color': global.LabData.lerpHex(global.Chem.atomColor(e), '#000000', 0.45) }, g);
      return 'url(#' + id + e + ')';
    }
    var left = layoutSide(reactants, 8, W * 0.44, H - 18);
    var right = layoutSide(products, W * 0.56, W - 8, H - 18);
    var arrow = el('g', { class: 'mol-arrow' }, svg);
    el('line', { x1: W * 0.455, y1: H / 2, x2: W * 0.545, y2: H / 2, stroke: 'currentColor', 'stroke-width': 2.5 }, arrow);
    el('path', { d: 'M' + (W * 0.545) + ',' + (H / 2) + ' l-9,-6 v12 z', fill: 'currentColor' }, arrow);

    var bondL = el('g', { class: 'bonds' }, svg), bondR = el('g', { class: 'bonds' }, svg);
    left.mols.forEach(function (m) { bondsFor(m, left.scale).forEach(function (b) { el('line', { x1: b[0].x, y1: b[0].y, x2: b[1].x, y2: b[1].y }, bondL); }); });
    right.mols.forEach(function (m) { bondsFor(m, right.scale).forEach(function (b) { el('line', { x1: b[0].x, y1: b[0].y, x2: b[1].x, y2: b[1].y }, bondR); }); });
    bondR.style.opacity = 0;

    var labL = el('g', { class: 'mol-labels' }, svg), labR = el('g', { class: 'mol-labels' }, svg);
    function labels(side, g) {
      var seen = {};
      side.mols.forEach(function (m) {
        var t = el('text', { x: m.cx, y: m.cy, 'text-anchor': 'middle' }, g);
        t.textContent = m.formula;
        seen[m.formula] = true;
      });
    }
    labels(left, labL); labels(right, labR); labR.style.opacity = 0;

    // pair atoms
    var pool = {};
    right.mols.forEach(function (m) { m.atoms.forEach(function (a) { (pool[a.el] = pool[a.el] || []).push(a); }); });
    var atomsG = el('g', {}, svg);
    var moving = [];
    left.mols.forEach(function (m, mi) {
      m.atoms.forEach(function (a) {
        var list = pool[a.el];
        var target = list && list.length ? list.shift() : null;
        var r = global.Chem.atomRadius(a.el) * left.scale;
        var c = el('circle', { cx: a.x, cy: a.y, r: r, fill: grad(a.el), stroke: 'rgba(0,0,0,0.35)', 'stroke-width': 0.6 }, atomsG);
        var title = el('title', {}, c); title.textContent = (global.Chem.ELEMENT_NAMES[a.el] || a.el);
        moving.push({ c: c, sx: a.x, sy: a.y, tx: target ? target.x : a.x, ty: target ? target.y : a.y, r0: r,
          r1: global.Chem.atomRadius(a.el) * right.scale, mi: mi, ok: !!target, ph: Math.random() * 6 });
      });
    });
    var mismatch = Object.keys(pool).some(function (k) { return pool[k].length; }) || moving.some(function (m) { return !m.ok; });

    var raf = null, t0 = 0, DUR = opts.duration || 3200;
    function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    function frame(now) {
      if (!t0) t0 = now;
      var t = (now - t0) / DUR;
      moving.forEach(function (m) {
        var x, y, r;
        if (t < 0.25) {
          var w = Math.sin(now / 90 + m.ph) * 0.8 * (t / 0.25);
          x = m.sx + w; y = m.sy + Math.cos(now / 110 + m.ph) * 0.8 * (t / 0.25); r = m.r0;
        } else if (t < 0.85) {
          var k = ease((t - 0.25) / 0.6);
          var arc = Math.sin(k * Math.PI) * (m.mi % 2 ? 26 : -26);
          x = m.sx + (m.tx - m.sx) * k; y = m.sy + (m.ty - m.sy) * k + arc; r = m.r0 + (m.r1 - m.r0) * k;
        } else {
          var settle = Math.max(0, 1 - (t - 0.85) / 0.15);
          x = m.tx + Math.sin(now / 90 + m.ph) * 0.8 * settle; y = m.ty; r = m.r1;
        }
        if (!m.ok) { m.c.style.opacity = Math.max(0.15, 1 - t); }
        m.c.setAttribute('cx', x.toFixed(2)); m.c.setAttribute('cy', y.toFixed(2)); m.c.setAttribute('r', r.toFixed(2));
      });
      bondL.style.opacity = Math.max(0, 1 - t / 0.3);
      labL.style.opacity = Math.max(0, 1 - t / 0.3);
      bondR.style.opacity = Math.max(0, Math.min(1, (t - 0.8) / 0.2));
      labR.style.opacity = Math.max(0, Math.min(1, (t - 0.8) / 0.2));
      if (t < 1) raf = global.requestAnimationFrame(frame);
      else { raf = null; if (opts.onDone) opts.onDone(); }
    }
    function play() {
      if (raf) global.cancelAnimationFrame(raf);
      t0 = 0;
      raf = global.requestAnimationFrame(frame);
    }
    if (opts.autoplay !== false) setTimeout(play, 250);
    return { play: play, mismatch: mismatch };
  }

  /* Static cluster picture of one molecule (used in balancer tallies) */
  function miniMolecule(formula, size) {
    var atoms;
    try { atoms = layoutMolecule(formula); } catch (e) { return ''; }
    var b = bbox(atoms), w = b.x1 - b.x0, h = b.y1 - b.y0;
    var s = (size || 40) / Math.max(w, h);
    var parts = atoms.map(function (a) {
      return '<circle cx="' + ((a.x - b.x0) * s).toFixed(1) + '" cy="' + ((a.y - b.y0) * s).toFixed(1) + '" r="' + (global.Chem.atomRadius(a.el) * s).toFixed(1) +
        '" fill="' + global.Chem.atomColor(a.el) + '" stroke="rgba(0,0,0,.4)" stroke-width=".6"/>';
    }).join('');
    return '<svg class="mini-mol" viewBox="-2 -2 ' + (w * s + 4).toFixed(1) + ' ' + (h * s + 4).toFixed(1) + '" width="' + (w * s + 4).toFixed(0) + '" height="' + (h * s + 4).toFixed(0) + '">' + parts + '</svg>';
  }

  global.MolAnim = { create: create, miniMolecule: miniMolecule, layoutMolecule: layoutMolecule };
})(window);
