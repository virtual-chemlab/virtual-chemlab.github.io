/* ChemLab Virtual - particle effects drawn on a canvas over the bench.
 * All coordinates are in "stage units": a 400 x 420 box that matches the SVG viewBox.
 */
(function (global) {
  'use strict';
  var W = 400, H = 420;
  var cv, ctx, parts = [], emitters = [], glows = [], last = 0, hood = false;
  var snake = null, running = false;
  var G = { cx: 200, x0: 160, x1: 240, bottom: 330, surface: 330, mouthY: 130, mouthX0: 185, mouthX1: 215, hasLiquid: false };

  function rand(a, b) { return a + Math.random() * (b - a); }
  function hexA(hex, a) {
    if (!hex) hex = '#ffffff';
    var p = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((p >> 16) & 255) + ',' + ((p >> 8) & 255) + ',' + (p & 255) + ',' + a.toFixed(3) + ')';
  }
  function lighten(hex, t) { return global.LabData.lerpHex(hex || '#ffffff', '#ffffff', t); }

  function init(canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    cv.width = W * 2; cv.height = H * 2;
    if (!running) { running = true; global.requestAnimationFrame(loop); }
  }
  function setVessel(g) { for (var k in g) if (g.hasOwnProperty(k)) G[k] = g[k]; }
  function setHood(on) { hood = !!on; }

  function add(p) { if (parts.length < 1400) parts.push(p); }
  function emit(dur, rate, fn) { emitters.push({ until: performance.now() + dur, rate: rate, acc: 0, fn: fn }); }

  /* ---------- public effects ---------- */
  function bubbles(intensity, dur, color) {
    intensity = intensity == null ? 0.5 : intensity;
    emit(dur || 2500, 10 + intensity * 70, function () {
      if (!G.hasLiquid) return;
      add({ t: 'bubble', x: rand(G.x0, G.x1), y: G.bottom - rand(1, 6), vx: 0, vy: -rand(25, 60) * (0.6 + intensity),
        r: rand(1.2, 2.6 + intensity * 2.2), life: 0, max: 8, col: color || '#ffffff', ph: rand(0, 6) });
    });
  }
  function boil(dur) { bubbles(0.55, dur || 1000); steam(0.25, dur || 1000); }
  function drops(color, n, fromY) {
    for (var i = 0; i < n; i++) {
      add({ t: 'drop', x: G.cx + rand(-1.5, 1.5), y: fromY, vx: 0, vy: 0, delay: i * 0.18, r: 2.6, life: 0, max: 6, col: color || '#bfe3ff' });
    }
  }
  function grains(color, n, fromY) {
    for (var i = 0; i < n; i++) {
      add({ t: 'grain', x: G.cx + rand(-6, 6), y: fromY + rand(-3, 3), vx: rand(-8, 8), vy: rand(0, 30), delay: i * 0.02, s: rand(1.2, 2.6), life: 0, max: 6, col: color || '#ffffff' });
    }
  }
  function gasIn(dur) {
    emit(dur || 1800, 18, function () {
      add({ t: 'bubble', x: G.cx + rand(-3, 3), y: G.bottom - 8, vx: rand(-5, 5), vy: -rand(40, 70), r: rand(2, 4), life: 0, max: 8, col: '#ffffff', ph: rand(0, 6) });
    });
  }
  function smoke(color, amount, dur, opts) {
    opts = opts || {};
    emit(dur || 3000, 6 + amount * 30, function () {
      add({ t: 'smoke', x: rand(G.mouthX0, G.mouthX1), y: G.mouthY + rand(-2, 4), vx: rand(-10, 10), vy: -rand(14, 34) * (opts.speed || 1),
        r: rand(6, 12), grow: rand(10, 22), life: 0, max: rand(3, 5.5), col: color || '#dddddd', a: opts.alpha || 0.5 });
    });
  }
  function steam(amount, dur) { smoke('#ffffff', amount, dur, { alpha: 0.35, speed: 1.4 }); }
  function flame(color, dur, size, at) {
    size = size || 1;
    emit(dur || 2500, 60 * size, function () {
      var y = at === 'surface' ? G.surface : G.mouthY;
      var x0 = at === 'surface' ? G.x0 : G.mouthX0, x1 = at === 'surface' ? G.x1 : G.mouthX1;
      add({ t: 'flame', x: rand(x0, x1), y: y + 2, vx: rand(-8, 8), vy: -rand(40, 80) * size, r: rand(4, 9) * size, life: 0, max: rand(0.4, 0.8), col: color || '#ffb300' });
    });
  }
  function sparks(color, n, at) {
    var y = at === 'surface' ? G.surface : G.mouthY;
    for (var i = 0; i < n; i++) {
      var a = rand(-Math.PI, 0), sp = rand(80, 260);
      add({ t: 'spark', x: G.cx + rand(-10, 10), y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: rand(0.6, 1.4), col: color || '#ffe08a' });
    }
  }
  function sparkShower(color, dur, rate) { emit(dur, rate || 60, function () { sparks(color, 1); }); }
  function explosion(size, color) {
    size = size || 1;
    var cy = G.hasLiquid ? G.surface : G.mouthY + 60;
    for (var i = 0; i < 70 * size; i++) {
      var a = rand(0, Math.PI * 2), sp = rand(60, 320) * size;
      add({ t: 'spark', x: G.cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0, max: rand(0.5, 1.3), col: color || '#ffcf4a' });
    }
    for (i = 0; i < 18 * size; i++) {
      add({ t: 'fire', x: G.cx + rand(-20, 20), y: cy + rand(-20, 10), vx: rand(-60, 60) * size, vy: rand(-90, -10) * size, r: rand(10, 24) * size, life: 0, max: rand(0.5, 0.9), col: color || '#ff8a00' });
    }
    for (i = 0; i < 14 * size; i++) {
      add({ t: 'smoke', x: G.cx + rand(-25, 25), y: cy + rand(-30, 0), vx: rand(-40, 40), vy: -rand(10, 50), r: rand(12, 22), grow: rand(20, 40), life: 0, max: rand(2, 4), col: '#5a5550', a: 0.55 });
    }
    glow('#ffd27a', 600, 260 * size, cy);
  }
  function shatter() {
    for (var i = 0; i < 26; i++) {
      var a = rand(-Math.PI, 0), sp = rand(80, 260);
      add({ t: 'shard', x: G.cx + rand(-30, 30), y: G.surface + rand(-30, 20), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: rand(0, 6), vr: rand(-12, 12), s: rand(3, 9), life: 0, max: 2.5 });
    }
  }
  function foam(color, dur) {
    emit(dur || 3500, 40, function () {
      var side = Math.random() < 0.5 ? -1 : 1;
      add({ t: 'foam', x: rand(G.mouthX0, G.mouthX1), y: G.mouthY + 8, vx: side * rand(5, 45), vy: -rand(60, 140), r: rand(5, 11), life: 0, max: rand(5, 8), col: color || '#ffffff' });
    });
  }
  function precipitate(color, dur) {
    emit(dur || 2500, 90, function () {
      if (!G.hasLiquid) return;
      add({ t: 'ppt', x: rand(G.x0, G.x1), y: rand(G.surface + 2, G.bottom - 4), vx: rand(-4, 4), vy: rand(6, 18), r: rand(0.8, 1.8), life: 0, max: rand(2.5, 4), col: color || '#ffffff' });
    });
  }
  function glitter(color, dur) {
    emit(dur || 3000, 25, function () {
      if (!G.hasLiquid) return;
      add({ t: 'glint', x: rand(G.x0, G.x1), y: rand(G.surface + 4, G.bottom - 4), vx: rand(-6, 6), vy: rand(4, 12), life: 0, max: rand(1, 2), col: color || '#fff6a0' });
    });
  }
  function dart(color, dur) {
    var start = performance.now(), x = G.cx, vx = 70;
    emit(dur || 3500, 60, function (now) {
      var t = (now - start) / 1000;
      vx += rand(-120, 120) * 0.05;
      x += vx * 0.016;
      if (x < G.x0 + 4) { x = G.x0 + 4; vx = Math.abs(vx); }
      if (x > G.x1 - 4) { x = G.x1 - 4; vx = -Math.abs(vx); }
      var r = Math.max(1.5, 6 * (1 - t / ((dur || 3500) / 1000)));
      add({ t: 'ball', x: x, y: G.surface - 1, life: 0, max: 0.03, r: r, col: color });
      if (Math.random() < 0.5) add({ t: 'bubble', x: x + rand(-4, 4), y: G.surface + 3, vx: 0, vy: -10, r: rand(1, 2), life: 0, max: 0.3, col: '#ffffff', ph: 0 });
      if (Math.random() < 0.25) add({ t: 'smoke', x: x, y: G.surface - 4, vx: rand(-6, 6), vy: -rand(20, 30), r: 3, grow: 10, life: 0, max: 1.2, col: '#ffffff', a: 0.4 });
    });
  }
  function glow(color, dur, radius, y) {
    glows.push({ col: color, until: performance.now() + dur, start: performance.now(), dur: dur, r: radius || 80, y: y == null ? G.bottom - 10 : y });
  }
  function startSnake(dur) { snake = { start: performance.now(), dur: dur || 6000, top: G.bottom - 4, target: Math.max(10, G.mouthY - 90) }; }
  function clearAll() { parts = []; emitters = []; glows = []; snake = null; }

  /* ---------- loop ---------- */
  function loop(now) {
    global.requestAnimationFrame(loop);
    if (!ctx) return;
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    // emitters
    for (var i = emitters.length - 1; i >= 0; i--) {
      var e = emitters[i];
      if (now > e.until) { emitters.splice(i, 1); continue; }
      e.acc += e.rate * dt;
      while (e.acc >= 1) { e.acc -= 1; e.fn(now); }
    }
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // glows
    for (i = glows.length - 1; i >= 0; i--) {
      var g = glows[i];
      if (now > g.until) { glows.splice(i, 1); continue; }
      var k = (now - g.start) / g.dur, a = Math.sin(Math.PI * Math.min(1, k)) * 0.85;
      var grd = ctx.createRadialGradient(G.cx, g.y, 2, G.cx, g.y, g.r);
      grd.addColorStop(0, hexA(g.col, a)); grd.addColorStop(1, hexA(g.col, 0));
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = grd; ctx.fillRect(G.cx - g.r, g.y - g.r, g.r * 2, g.r * 2);
      ctx.globalCompositeOperation = 'source-over';
    }

    if (snake) drawSnake(now);

    for (i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      if (p.delay) { p.delay -= dt; if (p.delay > 0) continue; p.delay = 0; }
      p.life += dt;
      if (p.life > p.max) { parts.splice(i, 1); continue; }
      var lf = p.life / p.max;
      switch (p.t) {
        case 'bubble':
          p.ph += dt * 8; p.x += Math.sin(p.ph) * 0.4; p.y += p.vy * dt;
          if (p.y < G.surface + p.r) { if (Math.random() < 0.3) add({ t: 'ripple', x: p.x, y: G.surface, life: 0, max: 0.35, r: p.r }); parts.splice(i, 1); continue; }
          ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 0.8;
          ctx.fillStyle = 'rgba(255,255,255,0.18)';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); ctx.stroke();
          break;
        case 'ripple':
          ctx.strokeStyle = 'rgba(255,255,255,' + (0.6 * (1 - lf)).toFixed(2) + ')'; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r + lf * 8, 1 + lf * 1.5, 0, 0, 6.283); ctx.stroke();
          break;
        case 'drop':
          p.vy += 600 * dt; p.y += p.vy * dt;
          if (p.y >= G.surface) { add({ t: 'ripple', x: p.x, y: G.surface, life: 0, max: 0.4, r: 3 }); parts.splice(i, 1); continue; }
          ctx.fillStyle = hexA(p.col, 0.9);
          ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 0.8, p.r * 1.15, 0, 0, 6.283); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(p.x - 0.7, p.y - 0.8, 0.7, 0, 6.283); ctx.fill();
          break;
        case 'grain':
          p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
          var floor = G.hasLiquid ? G.surface : G.bottom - 3;
          if (p.y >= floor) {
            if (G.hasLiquid && p.y < G.bottom - 3) { p.vy = 25; p.vx = 0; p.y = Math.max(p.y, floor); if (p.y > G.bottom - 4) { parts.splice(i, 1); continue; } }
            else { parts.splice(i, 1); continue; }
          }
          ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, p.s, p.s);
          break;
        case 'smoke':
          var drift = hood ? -120 : 0;
          if (hood) { p.vx += (G.cx - p.x) * dt * 0.8; p.vy += drift * dt; }
          p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.grow * dt;
          var sa = p.a * (lf < 0.15 ? lf / 0.15 : (1 - lf));
          var sg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          sg.addColorStop(0, hexA(p.col, sa)); sg.addColorStop(1, hexA(p.col, 0));
          ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
          break;
        case 'flame':
        case 'fire':
          p.x += p.vx * dt; p.y += p.vy * dt;
          var fr = p.r * (1 - lf * 0.7);
          ctx.globalCompositeOperation = 'lighter';
          var fg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, fr);
          fg.addColorStop(0, hexA(lighten(p.col, 0.7), 0.9 * (1 - lf)));
          fg.addColorStop(0.5, hexA(p.col, 0.6 * (1 - lf)));
          fg.addColorStop(1, hexA(p.col, 0));
          ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(p.x, p.y, fr, 0, 6.283); ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
          break;
        case 'spark':
          p.vy += 300 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = hexA(p.col, 1 - lf); ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); ctx.stroke();
          ctx.globalCompositeOperation = 'source-over';
          break;
        case 'foam':
          p.vy += 140 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.y > G.bottom + 20) { p.y = G.bottom + 20; p.vy = 0; p.vx *= 0.9; }
          ctx.fillStyle = hexA(p.col, 0.95 * (lf > 0.8 ? (1 - lf) / 0.2 : 1));
          ctx.strokeStyle = 'rgba(200,200,200,' + (0.5 * (1 - lf)).toFixed(2) + ')'; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); ctx.stroke();
          break;
        case 'ppt':
          p.x += p.vx * dt; p.y = Math.min(G.bottom - 3, p.y + p.vy * dt);
          ctx.fillStyle = hexA(p.col, 0.9 * (1 - lf * 0.5));
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
          break;
        case 'glint':
          p.x += p.vx * dt; p.y = Math.min(G.bottom - 3, p.y + p.vy * dt);
          var gl = Math.sin(lf * Math.PI);
          ctx.strokeStyle = hexA(p.col, gl); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p.x - 2.5, p.y); ctx.lineTo(p.x + 2.5, p.y); ctx.moveTo(p.x, p.y - 2.5); ctx.lineTo(p.x, p.y + 2.5); ctx.stroke();
          break;
        case 'ball':
          ctx.fillStyle = p.col; ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); ctx.stroke();
          break;
        case 'shard':
          p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = 'rgba(210,235,255,' + (0.8 * (1 - lf)).toFixed(2) + ')';
          ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(-p.s, 0); ctx.lineTo(p.s * 0.3, -p.s * 0.6); ctx.lineTo(p.s * 0.6, p.s * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
          break;
      }
    }
  }

  function drawSnake(now) {
    var k = Math.min(1, (now - snake.start) / snake.dur);
    var ease = 1 - Math.pow(1 - k, 2);
    var top = snake.top + (snake.target - snake.top) * ease;
    var w = (G.x1 - G.x0) * 0.42;
    ctx.fillStyle = '#141210';
    ctx.beginPath();
    var steps = 18;
    for (var i = 0; i <= steps; i++) {
      var y = G.bottom - 2 - (G.bottom - 2 - top) * (i / steps);
      var x = G.cx - w + Math.sin(i * 1.3 + now / 600) * 3 + (i / steps) * 4;
      if (i === 0) ctx.moveTo(G.cx - w * 1.4, G.bottom - 2); ctx.lineTo(x, y);
    }
    for (i = steps; i >= 0; i--) {
      var y2 = G.bottom - 2 - (G.bottom - 2 - top) * (i / steps);
      var x2 = G.cx + w + Math.sin(i * 1.1 + now / 500) * 3 - (i / steps) * 3;
      ctx.lineTo(x2, y2);
    }
    ctx.lineTo(G.cx + w * 1.4, G.bottom - 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(80,70,60,0.6)';
    for (i = 0; i < 40; i++) {
      var yy = top + ((i * 37) % 100) / 100 * (G.bottom - top);
      var xx = G.cx + (((i * 53) % 100) / 100 - 0.5) * w * 1.6;
      ctx.beginPath(); ctx.arc(xx, yy, 1.2, 0, 6.283); ctx.fill();
    }
    if (k < 1 && Math.random() < 0.6) {
      add({ t: 'smoke', x: G.cx + rand(-w, w), y: top, vx: rand(-8, 8), vy: -rand(20, 40), r: 6, grow: 18, life: 0, max: 2.5, col: '#ffffff', a: 0.45 });
    }
  }

  global.LabFX = {
    init: init, setVessel: setVessel, setHood: setHood, bubbles: bubbles, boil: boil, drops: drops, grains: grains,
    gasIn: gasIn, smoke: smoke, steam: steam, flame: flame, sparks: sparks, sparkShower: sparkShower, explosion: explosion,
    shatter: shatter, foam: foam, precipitate: precipitate, glitter: glitter, dart: dart, glow: glow, startSnake: startSnake,
    clearAll: clearAll
  };
})(window);
