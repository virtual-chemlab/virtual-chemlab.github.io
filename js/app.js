/* ChemLab Virtual - app shell: navigation, lab card (session profile), sound */
(function (global) {
  'use strict';
  var UI = global.UI, $ = UI.$, $$ = UI.$$, esc = UI.esc, SND = global.LabAudio;

  var COUNTRIES = ['Ghana', 'Nigeria', 'Kenya', 'Rwanda', 'Uganda', 'Tanzania', 'South Africa', 'Ethiopia', 'Egypt', 'Morocco', 'Senegal',
    "Cote d'Ivoire", 'Cameroon', 'Togo', 'Benin', 'Burkina Faso', 'Sierra Leone', 'Liberia', 'Gambia', 'Zambia', 'Zimbabwe', 'Malawi',
    'Botswana', 'Namibia', 'Mozambique', 'Angola', 'DR Congo', 'Sudan', 'Tunisia', 'Algeria', 'Mali', 'Niger', 'Burundi', 'Somalia',
    'United Kingdom', 'United States', 'Canada', 'India', 'Pakistan', 'Bangladesh', 'Philippines', 'Indonesia', 'Malaysia', 'Singapore',
    'China', 'Japan', 'South Korea', 'Australia', 'New Zealand', 'Germany', 'France', 'Spain', 'Italy', 'Portugal', 'Netherlands',
    'Brazil', 'Mexico', 'Argentina', 'Colombia', 'Jamaica', 'Trinidad and Tobago', 'Saudi Arabia', 'United Arab Emirates', 'Turkey'];

  function show(view) {
    $$('.tab').forEach(function (t) { t.classList.toggle('active', t.getAttribute('data-view') === view); });
    $$('.view').forEach(function (v) { v.classList.toggle('active', v.id === 'view-' + view); });
    if (view === 'profile') renderProfile();
    if (view !== 'industry' && global.Industry) global.Industry.stop();
    global.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function profile() { return UI.Store.get('profile', null); }
  function renderChip() {
    var p = profile();
    $('#userChip').innerHTML = p ? '<span class="avatar">' + esc(p.name.charAt(0).toUpperCase()) + '</span>' + esc(p.name) : 'Guest';
  }
  function openWelcome() {
    var p = profile() || {};
    $('#pfName').value = p.name || ''; $('#pfLevel').value = p.level || ''; $('#pfCountry').value = p.country || ''; $('#pfBio').value = p.bio || '';
    UI.openModal('welcome');
    setTimeout(function () { $('#pfName').focus(); }, 100);
  }
  function renderProfile() {
    var p = profile() || { name: 'Guest', level: '-', country: '-', bio: '' };
    var pts = UI.Store.get('points', 0);
    var rank = pts >= 200 ? 'Chief Chemist' : pts >= 120 ? 'Senior Chemist' : pts >= 60 ? 'Lab Technician' : pts >= 20 ? 'Apprentice' : 'Newcomer';
    $('#labCard').innerHTML = '<div class="card-badge"><div class="ptile" style="width:64px;height:64px;font-size:1.9rem"><small>118</small>Ch</div></div>' +
      '<div class="lc-title">ChemLab Virtual lab card</div><h2>' + esc(p.name) + '</h2>' +
      '<div class="lc-row"><span>Class</span><b>' + esc(p.level) + '</b></div>' +
      '<div class="lc-row"><span>Country</span><b>' + esc(p.country) + '</b></div>' +
      '<div class="lc-row"><span>Rank</span><b>' + rank + ' (' + pts + ' pts)</b></div>' +
      (p.bio ? '<blockquote>' + esc(p.bio) + '</blockquote>' : '') +
      '<button class="btn" id="editCard">Edit lab card</button> <button class="btn" id="resetSession">Start a fresh session</button>';
    $('#editCard').onclick = openWelcome;
    $('#resetSession').onclick = function () {
      var b = this;
      if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Click again to clear everything'; setTimeout(function () { delete b.dataset.armed; b.textContent = 'Start a fresh session'; }, 4000); return; }
      try { global.sessionStorage.clear(); } catch (e) { /* storage blocked */ }
      global.location.reload();
    };
    var st = UI.Store.get('stats', {});
    var nb = UI.Store.get('notebook', []);
    var items = [['Experiments run', st.reactions || 0], ['Chemicals added', st.additions || 0], ['Correct predictions', st.correct || 0],
      ['Equations balanced', st.balanced || 0], ['Safety slip-ups', st.mistakes || 0], ['Notebook entries', nb.length]];
    $('#statsBox').innerHTML = items.map(function (i) { return '<div class="stat"><b>' + i[1] + '</b><span>' + i[0] + '</span></div>'; }).join('');
  }

  function init() {
    $('#countries').innerHTML = COUNTRIES.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('');
    $$('.tab').forEach(function (t) { t.onclick = function () { SND.unlock(); SND.click(); show(t.getAttribute('data-view')); }; });
    $('#userChip').onclick = openWelcome;
    $('#welcomeForm').onsubmit = function (e) {
      e.preventDefault();
      var p = { name: $('#pfName').value.trim(), level: $('#pfLevel').value, country: $('#pfCountry').value.trim(), bio: $('#pfBio').value.trim() };
      if (!p.name || !p.level || !p.country) return;
      var first = !profile();
      UI.Store.set('profile', p);
      UI.closeModal('welcome');
      SND.unlock(); SND.success();
      renderChip(); renderProfile();
      if (first) UI.toast('Welcome, ' + esc(p.name) + '! Pick a chemical, choose your glassware and start experimenting.', 'good', 5000);
    };
    var muted = UI.Store.get('muted', false);
    SND.setMuted(muted); $('#soundBtn').classList.toggle('muted', muted);
    $('#soundBtn').onclick = function () {
      var m = !SND.isMuted(); SND.setMuted(m); UI.Store.set('muted', m); $('#soundBtn').classList.toggle('muted', m);
      if (!m) { SND.unlock(); SND.click(); }
    };
    $('#molClose').onclick = function () { UI.closeModal('molModal'); };
    $('#molModal').onclick = function (e) { if (e.target.id === 'molModal') UI.closeModal('molModal'); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') UI.closeModal('molModal'); });

    global.Lab.init();
    global.Balancer.init();
    global.Industry.init();
    renderChip();
    if (!profile()) openWelcome();
  }

  global.App = { show: show };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window);
