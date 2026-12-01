/* ChemLab Virtual - shared UI helpers */
(function (global) {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* sessionStorage with graceful fallback to memory */
  var mem = {};
  var Store = {
    get: function (k, def) {
      try { var v = global.sessionStorage.getItem('chemlab.' + k); if (v != null) return JSON.parse(v); } catch (e) { if (mem.hasOwnProperty(k)) return mem[k]; }
      return mem.hasOwnProperty(k) ? mem[k] : def;
    },
    set: function (k, v) {
      mem[k] = v;
      try { global.sessionStorage.setItem('chemlab.' + k, JSON.stringify(v)); } catch (e) { /* storage blocked: memory only */ }
    }
  };

  function toast(msg, kind, ms) {
    var wrap = $('#toasts');
    var t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.innerHTML = msg;
    wrap.appendChild(t);
    setTimeout(function () { t.classList.add('out'); }, ms || 3800);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, (ms || 3800) + 500);
  }

  function openModal(id) { var m = $('#' + id); m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); }
  function closeModal(id) { var m = $('#' + id); m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); }

  /* Simplified GHS-style hazard pictograms */
  var SYMBOL = {
    flammable: '<path d="M12 4c1.5 3 4 4.5 4 8a4 4 0 0 1-8 0c0-2 1-3 2-4.5.5 1.5 1.2 2 2 2 0-2-.8-3.5 0-5.5z" fill="#111"/><rect x="7" y="16.5" width="10" height="1.6" fill="#111"/>',
    toxic: '<circle cx="12" cy="10" r="4.2" fill="#111"/><rect x="9.6" y="13" width="4.8" height="2.6" rx=".6" fill="#111"/><circle cx="10.4" cy="9.6" r="1.1" fill="#fff"/><circle cx="13.6" cy="9.6" r="1.1" fill="#fff"/><path d="M6.5 16.5l11 2.5M17.5 16.5l-11 2.5" stroke="#111" stroke-width="1.3"/>',
    corrosive: '<path d="M7 6l2 2-1 1zM15 6l2 2-1 1z" fill="#111"/><path d="M8 10q.8 1.6 0 2.4-.8-.8 0-2.4zM16 10q.8 1.6 0 2.4-.8-.8 0-2.4z" fill="#111"/><rect x="5" y="15" width="6" height="2" fill="#111"/><rect x="13" y="15" width="6" height="2" fill="#111"/>',
    oxidizer: '<circle cx="12" cy="15" r="3.4" fill="none" stroke="#111" stroke-width="1.6"/><path d="M12 4c1 2 3 3 3 5.5a3 3 0 0 1-6 0c0-1.5.8-2.3 1.4-3.3.3 1 .8 1.4 1.4 1.4 0-1.4-.6-2.4.2-3.6z" fill="#111"/>',
    explosive: '<path d="M12 4l1.6 4 4-1.6-1.6 4 4 1.6-4 1.6 1.6 4-4-1.6L12 20l-1.6-4-4 1.6 1.6-4-4-1.6 4-1.6-1.6-4 4 1.6z" fill="#111"/>',
    harmful: '<rect x="10.8" y="5.5" width="2.4" height="8.5" rx="1" fill="#111"/><circle cx="12" cy="17" r="1.5" fill="#111"/>',
    irritant: '<rect x="10.8" y="5.5" width="2.4" height="8.5" rx="1" fill="#111"/><circle cx="12" cy="17" r="1.5" fill="#111"/>',
    water: '<path d="M9 6q3 4 3 6.5a3 3 0 0 1-6 0Q6 10 9 6z" fill="#111"/><path d="M15.5 9c1 2 3 3 3 5.5a3 3 0 0 1-6 0c0-1.5.8-2.3 1.4-3.3.3 1 .8 1.4 1.4 1.4 0-1.4-.6-2.4.2-3.6z" fill="#111"/>'
  };
  function hazardIcon(type, size) {
    var info = global.LabData.HAZARD_INFO[type] || { label: type, tip: '' };
    size = size || 22;
    return '<span class="haz" title="' + esc(info.label + ': ' + info.tip) + '"><svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '">' +
      '<path d="M12 1.2L22.8 12 12 22.8 1.2 12z" fill="#fff" stroke="#e11d2e" stroke-width="2"/>' + (SYMBOL[type] || SYMBOL.harmful) + '</svg></span>';
  }

  /* Bottle / jar / cylinder mini illustration for the chemical bank */
  function bottleSVG(c) {
    var col = c.col || (c.st === 'g' ? '#e5edf7' : '#d6ecff');
    if (c.ind) {
      var ic = { univ: '#2fbf3a', phph: '#f3f3f3', mo: '#ff9800', litmus: '#7b3fa0', btb: '#2f6fd6' }[c.ind];
      col = ic;
    }
    if (c.st === 'g') {
      return '<svg viewBox="0 0 40 56" class="bottle"><rect x="12" y="2" width="16" height="6" rx="2" fill="#6b7280"/><rect x="9" y="8" width="22" height="44" rx="10" fill="' +
        (c.col || '#94a3b8') + '" opacity="0.9"/><rect x="12" y="14" width="4" height="30" rx="2" fill="#fff" opacity="0.35"/><rect x="11" y="26" width="18" height="10" fill="#fff" opacity="0.85"/></svg>';
    }
    if (c.st === 's') {
      return '<svg viewBox="0 0 40 56" class="bottle"><rect x="10" y="4" width="20" height="7" rx="2" fill="#334155"/><rect x="7" y="11" width="26" height="41" rx="6" fill="#e8f4ff" opacity="0.25" stroke="#cfe6ff" stroke-width="1"/>' +
        '<path d="M8 52 V36 q6 -5 12 -2 q6 3 12 -1 V52z" fill="' + col + '"/><rect x="10" y="22" width="20" height="9" fill="#fff" opacity="0.85"/></svg>';
    }
    var dark = c.cat === 'acid' || (c.haz && c.haz.indexOf('toxic') >= 0);
    return '<svg viewBox="0 0 40 56" class="bottle"><rect x="14" y="2" width="12" height="8" rx="2" fill="' + (dark ? '#7f1d1d' : '#1e3a5f') + '"/><path d="M14 10h12v5l7 7v28a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V22l7-7z" fill="' +
      (dark ? '#7a4b1c' : '#e8f4ff') + '" opacity="' + (dark ? 0.55 : 0.25) + '" stroke="#cfe6ff" stroke-width="1"/>' +
      '<path d="M8 32h24v18a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z" fill="' + col + '" opacity="' + (c.col || c.ind ? 0.9 : 0.5) + '"/><rect x="10" y="22" width="20" height="8" fill="#fff" opacity="0.85"/></svg>';
  }

  global.UI = { $: $, $$: $$, esc: esc, Store: Store, toast: toast, openModal: openModal, closeModal: closeModal, hazardIcon: hazardIcon, bottleSVG: bottleSVG };
})(window);
