/* ChemLab Virtual - synthesised lab sounds (Web Audio API, no files needed) */
(function (global) {
  'use strict';
  var ctx = null, master = null, muted = false, noiseBuf = null;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; return false; }
    return true;
  }
  function ok() { return !muted && init(); }

  function noise(dur, filterType, freq, q, vol, attack, when) {
    var t = ctx.currentTime + (when || 0);
    var src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    var f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q || 1;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.05);
    return { filter: f, gain: g, t: t };
  }
  function tone(freq, dur, type, vol, when, slideTo) {
    var t = ctx.currentTime + (when || 0);
    var o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }

  var S = {
    unlock: function () { init(); },
    setMuted: function (m) { muted = m; },
    isMuted: function () { return muted; },
    click: function () { if (!ok()) return; tone(900, 0.05, 'triangle', 0.08); },
    clink: function () { if (!ok()) return; tone(2600, 0.5, 'sine', 0.08); tone(3900, 0.35, 'sine', 0.05, 0.01); tone(5200, 0.25, 'sine', 0.03, 0.02); },
    drip: function () { if (!ok()) return; tone(1400 + Math.random() * 500, 0.09, 'sine', 0.12, 0, 500); },
    pour: function (sec) {
      if (!ok()) return; sec = sec || 1.2;
      var n = noise(sec, 'bandpass', 900, 0.8, 0.18, 0.15);
      n.filter.frequency.linearRampToValueAtTime(500, n.t + sec);
    },
    grains: function () { if (!ok()) return; for (var i = 0; i < 14; i++) noise(0.03, 'highpass', 4000, 1, 0.08, 0.002, i * 0.045 + Math.random() * 0.03); },
    beep: function () { if (!ok()) return; tone(1760, 0.12, 'square', 0.05); },
    fizz: function (intensity, sec) {
      if (!ok()) return; intensity = intensity || 0.5; sec = sec || 2.5;
      noise(sec, 'highpass', 3500, 0.7, 0.05 + intensity * 0.12, 0.2);
      for (var i = 0; i < 10 * intensity + 4; i++) tone(600 + Math.random() * 1400, 0.05, 'sine', 0.05, Math.random() * sec, 300);
    },
    bubble: function (n) { if (!ok()) return; n = n || 8; for (var i = 0; i < n; i++) tone(250 + Math.random() * 500, 0.12, 'sine', 0.09, i * 0.13 + Math.random() * 0.08, 900); },
    foam: function () { if (!ok()) return; var n = noise(3, 'lowpass', 600, 0.5, 0.25, 0.4); n.filter.frequency.linearRampToValueAtTime(1800, n.t + 1.5); S.bubble(16); },
    whoosh: function () { if (!ok()) return; var n = noise(1.4, 'bandpass', 300, 0.6, 0.35, 0.25); n.filter.frequency.exponentialRampToValueAtTime(1200, n.t + 0.6); },
    flame: function (sec) { if (!ok()) return; noise(sec || 2, 'lowpass', 500, 0.3, 0.12, 0.3); },
    pop: function () { if (!ok()) return; noise(0.12, 'bandpass', 1800, 2, 0.6, 0.002); tone(1200, 0.12, 'triangle', 0.25, 0, 2400); },
    boom: function (size) {
      if (!ok()) return; size = size || 1;
      noise(0.9 + size * 0.6, 'lowpass', 900, 0.6, 0.9, 0.004);
      tone(90, 0.8 + size * 0.4, 'sine', 0.8, 0, 30);
      noise(0.25, 'highpass', 2500, 0.5, 0.4, 0.002);
      if (size > 1) { for (var i = 0; i < 12; i++) tone(3000 + Math.random() * 3000, 0.2, 'sine', 0.04, 0.15 + Math.random() * 0.6); }
    },
    hiss: function (sec) { if (!ok()) return; noise(sec || 2, 'highpass', 5000, 0.4, 0.12, 0.05); },
    alarm: function () { if (!ok()) return; for (var i = 0; i < 6; i++) { tone(i % 2 ? 660 : 880, 0.26, 'square', 0.07, i * 0.3); } },
    sizzle: function () { if (!ok()) return; noise(1.6, 'bandpass', 2600, 1.5, 0.15, 0.05); },
    success: function () { if (!ok()) return; [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.25, 'triangle', 0.09, i * 0.09); }); },
    fail: function () { if (!ok()) return; tone(330, 0.25, 'triangle', 0.1); tone(247, 0.35, 'triangle', 0.1, 0.18); },
    ignite: function () { if (!ok()) return; noise(0.4, 'bandpass', 900, 0.7, 0.3, 0.02); }
  };
  global.LabAudio = S;
})(window);
