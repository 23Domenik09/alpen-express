/* Alpen-Express – Engine: Spielstand, Hilfsfunktionen, Bildschirme */
window.AE = window.AE || {};
AE.DATA = AE.DATA || {};

(function () {
  const SAVE_KEY = 'alpenexpress-save-v1';
  const SETTINGS_KEY = 'alpenexpress-settings-v1';

  AE.$ = (sel, root) => (root || document).querySelector(sel);
  AE.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  AE.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Einstellungen ---------- */
  AE.settings = { sound: true };
  AE.loadSettings = function () {
    try {
      const s = JSON.parse(localStorage.getItem(SETTINGS_KEY));
      if (s) Object.assign(AE.settings, s);
    } catch (e) { /* ignorieren */ }
  };
  AE.saveSettings = function () {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(AE.settings)); } catch (e) { /* voll/gesperrt */ }
  };

  /* ---------- Spielstand ---------- */
  AE.newState = function () {
    return {
      v: 1,
      introSeen: false,
      tutorialDone: false,
      chapter: 1,
      scene: 'speisewagen',
      coins: 2,
      points: 0,
      solved: {},      // { R01: { points: 18 } }
      attempts: {},    // { R01: 1 }
      hints: {},       // { R01: 2 } = Anzahl geöffneter Hinweise
      coinsFound: [],
      clues: [],       // Reihenfolge = Fundreihenfolge
      seenClues: [],
      flags: {},
      visited: {},
      chapterDone: {}
    };
  };
  AE.state = null;

  AE.save = function () {
    if (!AE.state) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(AE.state)); } catch (e) { /* voll/gesperrt */ }
  };
  AE.loadState = function () {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (s && s.v === 1) return Object.assign(AE.newState(), s);
    } catch (e) { /* kaputt */ }
    return null;
  };
  AE.clearState = function () {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* egal */ }
    AE.state = null;
  };

  /* ---------- Zustand abfragen/ändern ---------- */
  AE.flag = (name) => !!(AE.state && AE.state.flags[name]);
  AE.setFlag = function (name, val) {
    AE.state.flags[name] = val === undefined ? true : val;
    AE.save();
  };
  AE.solved = (id) => !!(AE.state && AE.state.solved[id]);
  AE.addCoins = function (n) {
    AE.state.coins += n;
    AE.save();
    if (AE.Game) AE.Game.renderHud(true);
  };
  AE.addClue = function (id) {
    if (!id || AE.state.clues.includes(id)) return;
    AE.state.clues.push(id);
    AE.save();
  };

  /* ---------- Bildschirme & Overlays ---------- */
  AE.showScreen = function (id) {
    ['menu', 'intro', 'game'].forEach((s) => { AE.$('#' + s).hidden = s !== id; });
  };

  let toastTimer = null;
  AE.toast = function (text, ms) {
    const t = AE.$('#toast');
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, ms || 1800);
  };

  /* Einfaches Auswahlfenster: buttons = [{label, cls, value}] → Promise(value) */
  AE.modal = function (title, text, buttons) {
    return new Promise((resolve) => {
      const m = AE.$('#modal');
      m.innerHTML = `<div class="modal-wrap"><div class="panel modal-box">
        <h2>${AE.esc(title)}</h2>${text ? `<p>${text}</p>` : ''}
        <div class="modal-btns">${buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-i="${i}">${AE.esc(b.label)}</button>`).join('')}</div>
      </div></div>`;
      m.hidden = false;
      m.onclick = (e) => {
        const b = e.target.closest('button[data-i]');
        if (!b) return;
        if (AE.Audio) AE.Audio.sfx('tap');
        m.hidden = true;
        m.onclick = null;
        resolve(buttons[+b.dataset.i].value);
      };
    });
  };

  AE.wait = (ms) => new Promise((r) => setTimeout(r, ms));
})();
