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
;
/* Alpen-Express – Audio: Zuggeräusche, Musik, Effekte (Web Audio API) und Erzählerstimme (Web Speech API) */
(function () {
  const A = AE.Audio = {};
  let ctx = null, master, musicGain, sfxGain, ambGain, ambFilter;
  let noiseBuf = null, brownBuf = null;
  let rumbleSrc = null, clackTimer = null, nextClack = 0, clackStep = 0;
  let musicTimer = null, musicMood = 'none', musicStep = 0, nextNote = 0;

  A.ready = () => !!ctx;

  A.init = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = AE.settings.sound ? 1 : 0;
    master.connect(ctx.destination);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.16; musicGain.connect(master);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.5; sfxGain.connect(master);
    ambFilter = ctx.createBiquadFilter(); ambFilter.type = 'lowpass'; ambFilter.frequency.value = 2400;
    ambGain = ctx.createGain(); ambGain.gain.value = 0;
    ambGain.connect(ambFilter); ambFilter.connect(master);
    noiseBuf = makeNoise(false);
    brownBuf = makeNoise(true);
    // iOS: stummen Ton abspielen, um die Ausgabe freizuschalten
    const o = ctx.createOscillator(), g = ctx.createGain();
    g.gain.value = 0; o.connect(g); g.connect(master); o.start(); o.stop(ctx.currentTime + 0.05);
    loadRecording();
  };

  function makeNoise(brown) {
    const len = ctx.sampleRate * 2;
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return b;
  }

  A.setEnabled = function (on) {
    AE.settings.sound = on;
    AE.saveSettings();
    if (ctx) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.05);
    if (!on && window.speechSynthesis) speechSynthesis.cancel();
  };

  /* ---------- Bausteine ---------- */
  function tone(freq, dur, opts) {
    if (!ctx) return;
    opts = opts || {};
    const t = ctx.currentTime + (opts.delay || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = opts.type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(opts.slide, t + dur);
    const vol = opts.vol || 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (opts.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(opts.out || sfxGain);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  function noiseBurst(dur, freq, opts) {
    if (!ctx) return;
    opts = opts || {};
    const t = opts.when || ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = opts.q || 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(opts.vol || 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(opts.out || sfxGain);
    s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  /* ---------- Effekte ---------- */
  A.sfx = function (name) {
    if (!ctx || !AE.settings.sound) return;
    switch (name) {
      case 'tap': tone(700, 0.07, { vol: 0.12 }); break;
      case 'coin': tone(1318, 0.09, { vol: 0.2, type: 'triangle' }); tone(1760, 0.35, { vol: 0.2, type: 'triangle', delay: 0.08 }); break;
      case 'correct': [60, 64, 67, 72, 76].forEach((n, i) => tone(midi(n + 12), 0.4, { vol: 0.18, type: 'triangle', delay: i * 0.09 })); break;
      case 'wrong': tone(220, 0.35, { vol: 0.14, type: 'sawtooth', slide: 130 }); break;
      case 'found': tone(988, 0.12, { vol: 0.16, type: 'triangle' }); tone(1480, 0.2, { vol: 0.14, type: 'triangle', delay: 0.07 }); break;
      case 'miss': tone(300, 0.12, { vol: 0.08, type: 'square', slide: 200 }); break;
      case 'clue': tone(880, 1.2, { vol: 0.16 }); tone(1320, 1.0, { vol: 0.09, delay: 0.02 }); tone(1760, 0.7, { vol: 0.05, delay: 0.04 }); break;
      case 'page': noiseBurst(0.18, 3200, { vol: 0.12, q: 0.7 }); break;
      case 'blip': tone(520, 0.03, { vol: 0.05, type: 'square' }); break;
      case 'whistle': whistle(); break;
      case 'door': noiseBurst(0.25, 500, { vol: 0.2 }); tone(110, 0.2, { vol: 0.15 }); break;
      case 'hint': tone(660, 0.15, { vol: 0.14, type: 'triangle' }); tone(990, 0.3, { vol: 0.12, type: 'triangle', delay: 0.1 }); break;
      case 'boom': tone(80, 1.2, { vol: 0.35, slide: 40 }); noiseBurst(0.8, 200, { vol: 0.25 }); break;
    }
  };

  function whistle() {
    const t = ctx.currentTime;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.08);
    g.gain.setValueAtTime(0.22, t + 1.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    f.connect(g); g.connect(sfxGain);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 6;
    const lg = ctx.createGain(); lg.gain.value = 6; lfo.connect(lg);
    [587, 740, 880].forEach((fr) => {
      const o = ctx.createOscillator(); o.type = 'square';
      o.frequency.setValueAtTime(fr * 0.94, t);
      o.frequency.linearRampToValueAtTime(fr, t + 0.15);
      lg.connect(o.frequency);
      o.connect(f); o.start(t); o.stop(t + 1.55);
    });
    lfo.start(t); lfo.stop(t + 1.55);
    noiseBurst(1.4, 2500, { vol: 0.05, q: 0.5 });
  }

  /* ---------- Zug-Atmosphäre ---------- */
  A.train = function (on, level) {
    if (!ctx) return;
    const vol = on ? (level || 0.5) : 0;
    ambGain.gain.setTargetAtTime(vol, ctx.currentTime, 0.6);
    if (on && !rumbleSrc) {
      rumbleSrc = ctx.createBufferSource();
      rumbleSrc.buffer = brownBuf; rumbleSrc.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160;
      const g = ctx.createGain(); g.gain.value = 0.9;
      rumbleSrc.connect(lp); lp.connect(g); g.connect(ambGain);
      rumbleSrc.start();
      nextClack = ctx.currentTime + 0.1;
      clackTimer = setInterval(scheduleClacks, 100);
    }
  };
  /* Im Tunnel: dumpfer */
  A.tunnel = function (on) {
    if (!ctx) return;
    ambFilter.frequency.setTargetAtTime(on ? 500 : 2400, ctx.currentTime, 0.4);
  };
  const CLACK_PATTERN = [0.18, 0.62, 0.18, 0.62]; // ta-dam … ta-dam …
  function scheduleClacks() {
    while (nextClack < ctx.currentTime + 0.3) {
      const t = nextClack;
      noiseBurst(0.05, 1700, { when: t, vol: 0.22, q: 1.2, out: ambGain });
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.1);
      g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      o.connect(g); g.connect(ambGain); o.start(t); o.stop(t + 0.15);
      nextClack += CLACK_PATTERN[clackStep % CLACK_PATTERN.length];
      clackStep++;
    }
  }

  /* ---------- Musik (einfacher Sequenzer) ---------- */
  const MOODS = {
    scene: { step: 0.36, chords: [[48, 60, 64, 67], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62]], pattern: [1, 2, 3, 2, 1, 2, 3, 2], vol: 0.5, type: 'triangle' },
    puzzle: { step: 0.42, chords: [[50, 62, 65, 69, 72], [43, 62, 65, 67, 71], [48, 60, 64, 67, 71], [45, 60, 64, 67, 69]], pattern: [1, 3, 2, 4, 1, 3, 2, 4], vol: 0.45, type: 'sine' },
    mystery: { step: 0.4, chords: [[45, 57, 60, 64], [41, 57, 60, 65], [38, 57, 62, 65], [40, 56, 59, 64]], pattern: [1, 2, 3, 2, 3, 2, 1, 2], vol: 0.55, type: 'triangle' },
    finale: { step: 0.24, chords: [[40, 52, 55, 59, 64], [41, 53, 56, 60, 65], [40, 52, 55, 59, 64], [39, 51, 54, 57, 63]], pattern: [1, 2, 1, 3, 1, 2, 1, 4], vol: 0.55, type: 'triangle' },
    happy: { step: 0.3, chords: [[48, 64, 67, 72], [53, 65, 69, 72], [43, 62, 67, 71], [48, 64, 67, 72]], pattern: [1, 2, 3, 2, 1, 2, 3, 2], vol: 0.5, type: 'triangle' }
  };
  A.music = function (mood) {
    if (!ctx || mood === musicMood) return;
    musicMood = mood;
    musicStep = 0;
    clearInterval(musicTimer);
    musicTimer = null;
    if (!MOODS[mood]) return;
    nextNote = ctx.currentTime + 0.2;
    musicTimer = setInterval(scheduleMusic, 60);
  };
  function scheduleMusic() {
    const m = MOODS[musicMood];
    if (!m) return;
    while (nextNote < ctx.currentTime + 0.25) {
      const bar = Math.floor(musicStep / m.pattern.length) % m.chords.length;
      const chord = m.chords[bar];
      const idx = m.pattern[musicStep % m.pattern.length];
      const t = nextNote;
      playNote(midi(chord[Math.min(idx, chord.length - 1)] + 12), m.step * 2.2, t, m.type, 0.22 * m.vol);
      if (musicStep % m.pattern.length === 0) playNote(midi(chord[0]), m.step * m.pattern.length, t, 'sine', 0.35 * m.vol);
      nextNote += m.step;
      musicStep++;
    }
  }
  function playNote(freq, dur, t, type, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(musicGain);
    o.start(t); o.stop(t + dur + 0.05);
  }

  /* ---------- Erzählerstimme ---------- */
  let voice = null;
  function pickVoice() {
    if (!window.speechSynthesis) return;
    const vs = speechSynthesis.getVoices();
    voice = vs.find((v) => /de-CH/i.test(v.lang)) || vs.find((v) => /de-DE/i.test(v.lang)) || vs.find((v) => /^de/i.test(v.lang)) || null;
  }
  if (window.speechSynthesis) {
    pickVoice();
    speechSynthesis.onvoiceschanged = pickVoice;
  }
  /* Eigene Aufnahme (data/stimme.js): eine Datei, pro Satz Abschnitte [von, bis, Pause danach] */
  let recBuf = null, recLoad = null, recNodes = [], recStop = null;
  function recording() { return AE.DATA.stimme && AE.DATA.stimme.aufnahme; }
  function loadRecording() {
    const a = recording();
    if (!a || !a.datei || !ctx) return null;
    if (!recLoad) {
      recLoad = fetch(a.datei)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then((ab) => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))
        .then((b) => (recBuf = b))
        .catch(() => null);
    }
    return recLoad;
  }
  /* spielt die Abschnitte nacheinander ab (mit kurzem Ein-/Ausblenden), gibt die Gesamtdauer in s zurück */
  function playRecording(parts) {
    const t0 = ctx.currentTime + 0.05, F = 0.008;
    let t = t0;
    recNodes = parts.map(([a, b, pause]) => {
      const s = ctx.createBufferSource(), g = ctx.createGain(), len = b - a;
      s.buffer = recBuf; s.connect(g); g.connect(master);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + F);
      g.gain.setValueAtTime(1, t + len - F); g.gain.linearRampToValueAtTime(0, t + len);
      s.start(t, a, len);
      t += len + (pause || 0);
      return s;
    });
    return t - t0;
  }

  /* Spricht den Text (idx = Nummer des Satzes in data/stimme.js); ruft done() auf, wenn fertig. */
  A.speak = function (text, done, idx) {
    let finished = false;
    const finish = () => { if (!finished) { finished = true; done && done(); } };
    const synth = () => {
      const est = 1200 + text.length * 75;
      if (!AE.settings.sound || !window.speechSynthesis || !voice) { setTimeout(finish, est * 0.8); return; }
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice; u.lang = voice.lang; u.rate = 0.93; u.pitch = 0.82; u.volume = 1;
      u.onend = finish; u.onerror = finish;
      speechSynthesis.speak(u);
      setTimeout(finish, est * 1.6);
    };
    const a = recording(), parts = a && a.teile && idx >= 0 && a.teile[idx];
    const load = parts && loadRecording();
    if (!load) { synth(); return; }
    // auf die Aufnahme warten (höchstens 4 s), sonst Computerstimme
    Promise.race([load, new Promise((r) => setTimeout(() => r(null), 4000))]).then((b) => {
      if (finished) return;
      if (!b) { synth(); return; }
      A.stopSpeech();
      const timer = setTimeout(() => { recStop = null; finish(); }, playRecording(parts) * 1000 + 150);
      recStop = () => { clearTimeout(timer); finish(); };
    });
  };
  A.stopSpeech = function () {
    if (window.speechSynthesis) speechSynthesis.cancel();
    recNodes.forEach((s) => { try { s.stop(); } catch (e) { /* schon fertig */ } });
    recNodes = [];
    if (recStop) { const f = recStop; recStop = null; f(); }
  };
})();
;
/* Alpen-Express – Grafiken: Figuren, Szenen, Icons (alles selbst gezeichnetes SVG) */
(function () {
  const A = AE.Art = {};
  const INK = '#3a2a20';
  const S = (w) => `stroke="${INK}" stroke-width="${w || 2.2}" stroke-linejoin="round" stroke-linecap="round"`;
  A.S = S;

  /* Zufall mit festem Startwert, damit Bilder immer gleich aussehen */
  A.rng = function (seed) {
    let s = seed % 2147483647; if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  };

  /* ================= FIGUREN (Brustbild, 120 × 140) ================= */
  const ear = (x, skin) => `<ellipse cx="${x}" cy="62" rx="4.5" ry="6.5" fill="${skin}" ${S(1.8)}/>`;
  const blush = (c) => `<circle cx="44" cy="70" r="5" fill="${c || '#f09a86'}" fill-opacity=".35"/><circle cx="76" cy="70" r="5" fill="${c || '#f09a86'}" fill-opacity=".35"/>`;

  const CHARS = {};

  CHARS.melanie = (o) => {
    const skin = '#f3cba8';
    return `
    <path d="M8 140 C10 113 29 101 60 99 C91 101 110 113 112 140Z" fill="#c9a877" ${S()}/>
    <path d="M30 118 L28 140 M92 118 L94 140" stroke="#a88a5c" stroke-width="2"/>
    <path d="M44 100 L60 127 L76 100 C70 97 50 97 44 100Z" fill="#8f8f93" ${S()}/>
    <path d="M44 100 L33 113 L44 119 L58 126Z" fill="#b8955f" ${S()}/>
    <path d="M76 100 L87 113 L76 119 L62 126Z" fill="#b8955f" ${S()}/>
    <path d="M50 83 L50 100 C55 104 65 104 70 100 L70 83Z" fill="${skin}" ${S()}/>
    <path d="M50 101 Q60 122 70 101" fill="none" stroke="#b08a2e" stroke-width="1.5" stroke-dasharray="2 1.5"/>
    <circle cx="60" cy="127" r="6.5" fill="#dfeef3" stroke="#b08a2e" stroke-width="2.4"/>
    <path d="M57 124 Q59 122 62 123" stroke="#fff" stroke-width="1.4" fill="none"/>
    <path d="M64 132 L68 137" stroke="#6b4a1e" stroke-width="3" stroke-linecap="round"/>
    ${ear(35.5, skin)}${ear(84.5, skin)}
    <ellipse cx="60" cy="60" rx="25" ry="29" fill="${skin}" ${S()}/>
    <path d="M34 60 C29 36 44 24 61 24 C80 24 93 36 86 60 C85 51 82 45 76 42 C70 46 56 45 47 37 C44 46 40 53 34 60Z" fill="#d9c79c" ${S()}/>
    <path d="M45 33 C55 29 69 30 79 38 M40 46 C42 40 46 36 50 34 M74 33 C80 36 85 42 86 50" stroke="#f0e7c9" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M52 36 C58 41 66 42 74 41" stroke="#b9a678" stroke-width="1.4" fill="none"/>
    <path d="M43 53 Q49 50 55 52.5" fill="none" stroke="#8a7550" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M65 52.5 Q71 50 77 53" fill="none" stroke="#8a7550" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="50" cy="60" rx="2.6" ry="3" fill="#2f4458"/><ellipse cx="70" cy="60" rx="2.6" ry="3" fill="#2f4458"/>
    <circle cx="51" cy="59" r=".9" fill="#fff"/><circle cx="71" cy="59" r=".9" fill="#fff"/>
    <rect x="41.5" y="54" width="17" height="12.5" rx="5.5" fill="#e6f6fb" fill-opacity=".28" stroke="#a9bfc8" stroke-width="1.1"/>
    <rect x="61.5" y="54" width="17" height="12.5" rx="5.5" fill="#e6f6fb" fill-opacity=".28" stroke="#a9bfc8" stroke-width="1.1"/>
    <path d="M58.5 58.5 Q60 56.5 61.5 58.5 M41.5 58 L35.5 59 M78.5 58 L84.5 59" stroke="#a9bfc8" stroke-width="1.2" fill="none"/>
    <path d="M60 62 Q56.5 70 61 71" fill="none" stroke="#c4906c" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M51 77.5 Q59 82.5 69 75.5" fill="none" stroke="#9c4a3c" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M69 75.5 l2.5 -1.2" stroke="#9c4a3c" stroke-width="1.6" stroke-linecap="round"/>
    ${blush()}
    <g class="hand">
      <path d="M24 140 L13 96 L29 93 L38 140Z" fill="#c9a877" ${S()}/>
      <path d="M12 96 L30 93 L29 99 L13 102Z" fill="#b8955f" ${S(1.8)}/>
      <rect x="10" y="70" width="20" height="25" rx="8" fill="${skin}" ${S(1.8)}/>
      <rect x="10.5" y="55" width="4.6" height="19" rx="2.3" fill="${skin}" ${S(1.6)}/>
      <rect x="15.2" y="52" width="4.6" height="21" rx="2.3" fill="${skin}" ${S(1.6)}/>
      <rect x="19.9" y="53" width="4.6" height="20" rx="2.3" fill="${skin}" ${S(1.6)}/>
      <rect x="24.6" y="57" width="4.4" height="17" rx="2.2" fill="${skin}" ${S(1.6)}/>
      <path d="M30 82 C35 79 37 74 35 71" fill="none" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/>
      <path d="M30 82 C35 79 37 74 35 71" fill="none" stroke="${skin}" stroke-width="2.6" stroke-linecap="round"/>
    </g>`;
  };

  CHARS.michael = () => {
    const skin = '#ebbd97';
    return `
    <path d="M33 106 C34 88 86 88 87 106 L80 113 L40 113Z" fill="#7a2232" ${S()}/>
    <path d="M7 140 C9 114 28 102 60 100 C92 102 111 114 113 140Z" fill="#8e2b3d" ${S()}/>
    <path d="M13 140 C15 120 25 108 44 104 L51 140Z" fill="#6f6a48" ${S()}/>
    <path d="M107 140 C105 120 95 108 76 104 L69 140Z" fill="#6f6a48" ${S()}/>
    <rect x="21" y="121" width="17" height="13" rx="2" fill="#5d5939" ${S(1.6)}/>
    <rect x="82" y="121" width="17" height="13" rx="2" fill="#5d5939" ${S(1.6)}/>
    <rect x="25.5" y="109" width="3.6" height="13" fill="#f2c531" ${S(1.2)}/><path d="M25.5 109 L27.3 104 L29.1 109Z" fill="#f3d9b5" ${S(1)}/>
    <rect x="31" y="113" width="5" height="9" rx="1" fill="#fff" ${S(1)}/>
    <rect x="87" y="108" width="5.5" height="11" rx="1.6" fill="#d23b2b" ${S(1.2)}/><path d="M89.7 108 V101" stroke="#9aa3ab" stroke-width="2"/>
    <rect x="93.5" y="114" width="4" height="8" rx="1" fill="#3b7fd0" ${S(1)}/>
    <path d="M54 105 L52 125 M66 105 L68 125" stroke="#efe6d6" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M50 84 L50 102 C55 106 65 106 70 102 L70 84Z" fill="${skin}" ${S()}/>
    ${ear(35.5, skin)}${ear(84.5, skin)}
    <path d="M36 56 C36 36 46 29 60 29 C76 29 85 37 84 57 C84 74 78 87 60 89 C44 87 36 74 36 56Z" fill="${skin}" ${S()}/>
    <path d="M38 64 C40 80 48 89 60 90 C72 89 80 80 82 64 C79 73 73 78 67 76.5 C63 75 57 75 53 76.5 C47 78 41 73 38 64Z" fill="#4a4038" fill-opacity=".33"/>
    <path d="M35 54 C32 36 44 25 60 25 C78 25 89 35 85 54 C83 46 80 42 76 40 L72 35 L66 38 L60 33 L54 38 L48 34 L44 40 C40 43 37 48 35 54Z" fill="#4c4c50" ${S()}/>
    <path d="M44 32 L48 29 M56 29 L60 27 M68 30 L72 28 M78 36 L81 39" stroke="#8d8d93" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M43.5 51.5 L55 50.5" stroke="#3a3a3e" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M65 49.5 Q70.5 46.5 76.5 50" stroke="#3a3a3e" stroke-width="3.2" stroke-linecap="round" fill="none"/>
    <circle cx="50" cy="59" r="2.6" fill="#4a2f1f"/><circle cx="70" cy="58.5" r="2.6" fill="#4a2f1f"/>
    <circle cx="50.9" cy="58.2" r=".9" fill="#fff"/><circle cx="70.9" cy="57.7" r=".9" fill="#fff"/>
    <path d="M41 54 H58 V62.5 Q58 65.5 55 65.5 H44 Q41 65.5 41 62.5Z" fill="#e6f6fb" fill-opacity=".2" stroke="#222" stroke-width="1.5"/>
    <path d="M62 54 H79 V62.5 Q79 65.5 76 65.5 H65 Q62 65.5 62 62.5Z" fill="#e6f6fb" fill-opacity=".2" stroke="#222" stroke-width="1.5"/>
    <path d="M41 54 H58 M62 54 H79" stroke="#151515" stroke-width="2.8"/>
    <path d="M58 57 Q60 55 62 57" stroke="#222" stroke-width="1.6" fill="none"/>
    <path d="M41 55.5 L34.5 58" stroke="#2b8be0" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M79 55.5 L85.5 58" stroke="#2b8be0" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M60 60 Q56 69 61 70" fill="none" stroke="#b9805c" stroke-width="1.8" stroke-linecap="round"/>
    <path class="mouth" d="M50 77.5 Q59 82 72 73.5" fill="none" stroke="#7a3a2c" stroke-width="2.3" stroke-linecap="round"/>
    <path class="mouth" d="M72 73.5 l3 -.6" stroke="#7a3a2c" stroke-width="1.6" stroke-linecap="round"/>
    <path class="mouth-grin" d="M49 75 Q60 87 74 71.5 Q63 79.5 49 75Z" fill="#fff" stroke="#7a3a2c" stroke-width="2" stroke-linejoin="round"/>`;
  };

  CHARS.graefin = (o) => {
    const skin = '#f1cfb4';
    const pearls = [[46.5, 105], [50.5, 109], [55, 111.8], [60, 112.8], [65, 111.8], [69.5, 109], [73.5, 105]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.3" fill="#fbf7ef" stroke="#9a8f80" stroke-width=".8"/>`).join('');
    const diamond = o.diamond ? `
      <path d="M60 114 L67 121 L60 132 L53 121Z" fill="#d6f3ff" stroke="#4c93bd" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M53 121 H67 M60 114 L57.5 121 L60 132 L62.5 121Z" fill="none" stroke="#7fbfe0" stroke-width="1"/>
      <path class="sparkle" d="M68 112 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6Z" fill="#fff"/>` : '';
    return `
    <path d="M8 140 C10 114 28 104 60 102 C92 104 110 114 112 140Z" fill="#5b2a6e" ${S()}/>
    <path d="M40 102 Q60 124 80 102Z" fill="${skin}" ${S()}/>
    <path d="M9 132 C6 112 22 100 40 103 C45 111 39 118 30 123 C23 128 15 133 9 132Z" fill="#efe9e1" ${S()}/>
    <path d="M111 132 C114 112 98 100 80 103 C75 111 81 118 90 123 C97 128 105 133 111 132Z" fill="#efe9e1" ${S()}/>
    <path d="M16 118 l3 -2 M24 112 l3 -1 M100 116 l-3 -2 M94 110 l-3 -1" stroke="#b9b1a5" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M51 84 L51 102 C56 106 64 106 69 102 L69 84Z" fill="${skin}" ${S()}/>
    ${pearls}${diamond}
    ${ear(36, skin)}${ear(84, skin)}
    <circle cx="36" cy="71" r="2.6" fill="#fbf7ef" stroke="#9a8f80" stroke-width=".8"/><circle cx="84" cy="71" r="2.6" fill="#fbf7ef" stroke="#9a8f80" stroke-width=".8"/>
    <ellipse cx="60" cy="60" rx="24" ry="28" fill="${skin}" ${S()}/>
    <circle cx="60" cy="19" r="12" fill="#e9e5de" ${S()}/>
    <path d="M34 61 C29 38 42 27 60 27 C78 27 91 38 86 61 C84 49 76 41 60 41 C46 41 38 49 34 61Z" fill="#e9e5de" ${S()}/>
    <path d="M40 46 C45 38 52 35 58 35 M64 35 C72 35 78 40 81 47 M54 16 C58 13 63 13 66 16" stroke="#b8b2a8" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M43 32 L47 25 L52 30 L56 21 L60 29 L64 21 L68 30 L73 25 L77 32" fill="none" stroke="#d4a937" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="60" cy="26" r="2" fill="#c8384a"/>
    <path d="M43 51 Q49 45 55 50" fill="none" stroke="#8b8278" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M65 50 Q71 45 77 51" fill="none" stroke="#8b8278" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="50" cy="60.5" r="2.4" fill="#3b2a3e"/><circle cx="70" cy="60.5" r="2.4" fill="#3b2a3e"/>
    <path d="M45 59 Q50 56 55 59 M65 59 Q70 56 75 59" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M44 65 Q47 67 50 66 M76 65 Q73 67 70 66 M50 74 Q48 77 49 80 M70 74 Q72 77 71 80" stroke="#c99a80" stroke-width="1.1" fill="none"/>
    <path d="M60 58 Q57.5 70 62 71" fill="none" stroke="#c4906c" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M53 78 Q56.5 75.5 60 77 Q63.5 75.5 67 78 Q60 82.5 53 78Z" fill="#b8323f" stroke="#7a1f28" stroke-width="1"/>
    ${blush('#e8889a')}`;
  };

  CHARS.schaffner = () => {
    const skin = '#eab894';
    return `
    <path d="M8 140 C10 114 28 102 60 100 C92 102 110 114 112 140Z" fill="#2c3e63" ${S()}/>
    <path d="M47 101 L60 120 L73 101Z" fill="#f5f1e6" ${S(1.8)}/>
    <path d="M57.5 106 L62.5 106 L63.5 122 L60 126 L56.5 122Z" fill="#9b2b2b" ${S(1.4)}/>
    <path d="M47 101 L38 113 L50 120 L58 127Z" fill="#22314f" ${S()}/>
    <path d="M73 101 L82 113 L70 120 L62 127Z" fill="#22314f" ${S()}/>
    <circle cx="48" cy="130" r="3" fill="#d4a937" ${S(1)}/><circle cx="72" cy="130" r="3" fill="#d4a937" ${S(1)}/>
    <path d="M18 122 L32 120 M88 120 L102 122" stroke="#d4a937" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M50 84 L50 101 C55 105 65 105 70 101 L70 84Z" fill="${skin}" ${S()}/>
    ${ear(33.5, skin)}${ear(86.5, skin)}
    <ellipse cx="60" cy="62" rx="26.5" ry="27" fill="${skin}" ${S()}/>
    <path d="M34 56 L34 70 L38 70 L38 54Z M86 56 L86 70 L82 70 L82 54Z" fill="#a3a3a3"/>
    <path d="M31 47 C31 28 89 28 89 47Z" fill="#2c3e63" ${S()}/>
    <rect x="31" y="42" width="58" height="8" fill="#1d2a44" ${S(1.8)}/>
    <path d="M29 50 Q60 57 91 50 L89 55 Q60 63 31 55Z" fill="#151515" ${S(1.8)}/>
    <circle cx="60" cy="38" r="5" fill="#d4a937" ${S(1.2)}/>
    <path d="M53 37 Q50 34 47 36 M67 37 Q70 34 73 36" stroke="#d4a937" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="60" cy="38" r="2" fill="none" stroke="#8a6a1e" stroke-width="1"/>
    <path d="M44 60 Q50 57.5 56 60 M64 60 Q70 57.5 76 60" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    <circle cx="50" cy="62" r="2.2" fill="#2a2a2a"/><circle cx="70" cy="62" r="2.2" fill="#2a2a2a"/>
    <path d="M45 66 Q50 68.5 55 66 M65 66 Q70 68.5 75 66" fill="none" stroke="#c48c6e" stroke-width="1.3"/>
    <path d="M43 56 L55 55 M65 55 L77 56" stroke="#8d8d8d" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="60" cy="69" r="5.2" fill="#e39a80" ${S(1.6)}/>
    <path d="M42 77 C47 70 55 71 60 74.5 C65 71 73 70 78 77 C71 79.5 65 78 60 76.5 C55 78 49 79.5 42 77Z" fill="#a8a8a8" ${S(1.6)}/>
    <path d="M55 82 Q60 84 65 82" fill="none" stroke="#7a3a2c" stroke-width="1.8" stroke-linecap="round"/>
    ${blush('#e8846c')}`;
  };

  CHARS.juwelier = () => {
    const skin = '#f0caa6';
    return `
    <path d="M10 140 C12 114 30 103 60 101 C90 103 108 114 110 140Z" fill="#22201f" ${S()}/>
    <path d="M42 102 L60 140 L78 102Z" fill="#7d2233" ${S()}/>
    <path d="M50 102 L60 124 L70 102Z" fill="#f5f1e6" ${S(1.6)}/>
    <path d="M51 104 L60 108 L51 112Z M69 104 L60 108 L69 112Z" fill="#111" ${S(1.2)}/>
    <circle cx="60" cy="128" r="1.8" fill="#d4a937"/><circle cx="60" cy="135" r="1.8" fill="#d4a937"/>
    <path d="M70 126 Q78 128 84 124" stroke="#d4a937" stroke-width="1.4" fill="none"/>
    <path d="M52 84 L52 102 C56 105 64 105 68 102 L68 84Z" fill="${skin}" ${S()}/>
    ${ear(37.5, skin)}${ear(82.5, skin)}
    <ellipse cx="60" cy="60" rx="22.5" ry="29" fill="${skin}" ${S()}/>
    <path d="M37 57 C33 34 47 27 62 27 C78 27 87 37 83 57 C81 45 73 38 63 38 C54 38 45 42 37 57Z" fill="#1d1b1e" ${S()}/>
    <path d="M37 57 C36 51 37 47 39 44 L40 55Z M83 57 C84 51 83 47 81 44 L80 55Z" fill="#9a9a9a"/>
    <path d="M52 30 C56 33 58 36 59 39" stroke="#55525a" stroke-width="1.4" fill="none"/>
    <path d="M43 52 Q49 48.5 55 51.5" fill="none" stroke="#1d1b1e" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M65 50 Q71 46 77 50" fill="none" stroke="#1d1b1e" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="50" cy="59.5" r="2.3" fill="#2a2a2a"/><circle cx="50.8" cy="58.8" r=".8" fill="#fff"/>
    <circle cx="70.5" cy="59.5" r="8" fill="#2c2c2c" ${S(1.6)}/>
    <circle cx="70.5" cy="59.5" r="5.3" fill="#a9d1e0"/>
    <circle cx="70.5" cy="59.5" r="3" fill="#2a2a2a"/><circle cx="71.5" cy="58.5" r="1.1" fill="#fff"/>
    <path d="M60 58 L56 70 L61 71" fill="none" stroke="#c4906c" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M51 75.5 Q55.5 73.5 60 74.5 Q64.5 73.5 69 75.5" fill="none" stroke="#1d1b1e" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M53 81 q3.5 -1.6 7 0 q3.5 1.6 7 0" fill="none" stroke="#8c3c30" stroke-width="1.8" stroke-linecap="round"/>`;
  };

  CHARS.koch = () => {
    const skin = '#eeb48f';
    return `
    <path d="M7 140 C9 113 28 102 60 100 C92 102 111 113 113 140Z" fill="#f7f4ec" ${S()}/>
    <path d="M60 104 L60 140" stroke="#d8d2c4" stroke-width="2"/>
    <g fill="#d8d2c4" stroke="${INK}" stroke-width="1"><circle cx="48" cy="118" r="2.6"/><circle cx="48" cy="131" r="2.6"/><circle cx="72" cy="118" r="2.6"/><circle cx="72" cy="131" r="2.6"/></g>
    <path d="M48 99 C53 106 67 106 72 99 L70 104 C65 110 55 110 50 104Z" fill="#c63a2e" ${S(1.6)}/>
    <path d="M57 106 L52 116 L58 114 L60 108Z M63 106 L68 116 L62 114 L60 108Z" fill="#c63a2e" ${S(1.4)}/>
    <path d="M51 86 L51 100 C56 103 64 103 69 100 L69 86Z" fill="${skin}" ${S()}/>
    ${ear(32.5, skin)}${ear(87.5, skin)}
    <ellipse cx="60" cy="64" rx="27.5" ry="26" fill="${skin}" ${S()}/>
    <path d="M37 47 L39 31 C28 27 29 9 43 10 C45 1 58 -1 62 6 C68 -1 81 1 81 10 C94 10 93 28 82 31 L84 47Z" fill="#fff" ${S()}/>
    <rect x="36" y="41" width="49" height="9" rx="2" fill="#f2efe6" ${S(1.8)}/>
    <path d="M52 14 C54 22 54 30 53 38 M68 14 C67 22 67 30 68 38" stroke="#d8d2c4" stroke-width="1.6" fill="none"/>
    <path d="M42 55 L55 58 M78 55 L65 58" stroke="#1d1b1e" stroke-width="3.4" stroke-linecap="round"/>
    <circle cx="50" cy="63" r="3" fill="#2a2a2a"/><circle cx="70" cy="63" r="3" fill="#2a2a2a"/>
    <circle cx="51" cy="62" r="1" fill="#fff"/><circle cx="71" cy="62" r="1" fill="#fff"/>
    <ellipse cx="60" cy="71" rx="6.5" ry="5.5" fill="#e59878" ${S(1.6)}/>
    <path d="M60 77 C54 72 46 73 44 78 C42 82 37 81 37 76 M60 77 C66 72 74 73 76 78 C78 82 83 81 83 76" fill="none" stroke="#1d1b1e" stroke-width="3.6" stroke-linecap="round"/>
    <ellipse cx="60" cy="83.5" rx="4.5" ry="2.6" fill="#7a2a24" ${S(1.2)}/>
    <circle cx="42" cy="73" r="6" fill="#e8846c" fill-opacity=".5"/><circle cx="78" cy="73" r="6" fill="#e8846c" fill-opacity=".5"/>`;
  };

  CHARS.kellnerin = () => {
    const skin = '#f3cdb0';
    return `
    <path d="M10 140 C12 114 30 102 60 100 C90 102 108 114 110 140Z" fill="#2a2426" ${S()}/>
    <path d="M40 116 L40 140 L80 140 L80 116 Q60 120 40 116Z" fill="#fbf8f0" ${S(1.8)}/>
    <path d="M42 116 L46 101 M78 116 L74 101" stroke="#fbf8f0" stroke-width="4"/>
    <path d="M44 100 C50 106 56 107 60 104 C56 112 46 112 44 100Z M76 100 C70 106 64 107 60 104 C64 112 74 112 76 100Z" fill="#fbf8f0" ${S(1.5)}/>
    <path d="M52 84 L52 102 C56 105 64 105 68 102 L68 84Z" fill="${skin}" ${S()}/>
    <path d="M35 64 C31 40 44 29 60 29 C76 29 89 40 85 64 C84 74 82 80 80 82 L40 82 C38 80 36 74 35 64Z" fill="#a24e2a" ${S()}/>
    <circle cx="60" cy="25" r="10.5" fill="#a24e2a" ${S()}/>
    <path d="M54 22 C57 19 63 19 66 22" stroke="#c46b40" stroke-width="1.6" fill="none"/>
    ${ear(37, skin)}${ear(83, skin)}
    <ellipse cx="60" cy="60" rx="23" ry="27" fill="${skin}" ${S()}/>
    <path d="M37 57 C38 40 48 33 60 33 C71 33 81 38 83 55 C78 46 71 42 62 44 C56 49 46 49 37 57Z" fill="#a24e2a" ${S()}/>
    <path d="M45 41 C50 37 56 36 60 36 M66 37 C72 38 77 42 80 47" stroke="#c46b40" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M40 38 Q60 28 80 38" fill="none" stroke="#fbf8f0" stroke-width="3.2" stroke-linecap="round"/>
    <rect x="81" y="43" width="3" height="19" rx="1" fill="#f2c531" ${S(1)} transform="rotate(18 82.5 52.5)"/>
    <path d="M44 53 Q49 50.5 54 52.5 M66 52.5 Q71 50.5 76 53" fill="none" stroke="#7a3a1e" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M46 60 Q50 57 54 60 M66 60 Q70 57 74 60" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M60 61 Q57.5 68.5 61 69.5" fill="none" stroke="#c4906c" stroke-width="1.7" stroke-linecap="round"/>
    <g fill="#c98a64"><circle cx="46" cy="66" r=".9"/><circle cx="49" cy="68" r=".9"/><circle cx="44" cy="69" r=".9"/><circle cx="74" cy="66" r=".9"/><circle cx="71" cy="68" r=".9"/><circle cx="76" cy="69" r=".9"/></g>
    <path d="M51 75.5 Q60 84 69 75.5" fill="none" stroke="#9c3a2c" stroke-width="2.3" stroke-linecap="round"/>
    ${blush()}`;
  };

  CHARS.fremder = () => {
    const skin = '#e3bc9c';
    return `
    <path d="M8 140 C10 113 28 101 60 99 C92 101 110 113 112 140Z" fill="#5c5f66" ${S()}/>
    <path d="M60 104 L60 140" stroke="#44474d" stroke-width="2"/>
    <circle cx="66" cy="120" r="2.4" fill="#2b2b33"/><circle cx="66" cy="132" r="2.4" fill="#2b2b33"/>
    <path d="M52 84 L52 100 L68 100 L68 84Z" fill="${skin}" ${S()}/>
    ${ear(37, skin)}${ear(83, skin)}
    <ellipse cx="60" cy="61" rx="23" ry="27" fill="${skin}" ${S()}/>
    <path d="M36 52 H84 V65 Q60 72 36 65Z" fill="#1c1a20" fill-opacity=".72"/>
    <circle class="eyeglow" cx="51" cy="60" r="1.3" fill="#fff6c8"/><circle class="eyeglow" cx="69" cy="60" r="1.3" fill="#fff6c8"/>
    <path d="M60 64 Q57.5 72 61 73" fill="none" stroke="#b9805c" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M54 80 H66" stroke="#6e3a2c" stroke-width="2" stroke-linecap="round"/>
    <path d="M33 106 L36 74 L50 90 L60 96 L70 90 L84 74 L87 106 Q60 112 33 106Z" fill="#4d5057" ${S()}/>
    <path d="M37 80 L48 92 M83 80 L72 92" stroke="#3b3e44" stroke-width="1.6"/>
    <path d="M37 47 C36 23 84 23 83 47Z" fill="#2b2b33" ${S()}/>
    <path d="M37 40 Q60 44 83 40 L83 47 Q60 51 37 47Z" fill="#6b1f2a" ${S(1.4)}/>
    <ellipse cx="60" cy="48" rx="42" ry="8.5" fill="#2b2b33" ${S()}/>
    <path d="M24 47 Q60 54 96 47" stroke="#45454f" stroke-width="1.4" fill="none"/>`;
  };

  /* ---------- Gemalte Bilder (aus data/bilder.js), sonst SVG-Zeichnung ---------- */
  const BILD = 'assets/bilder/spiel/';
  const bilder = () => (AE.DATA && AE.DATA.bilder) || { raeume: {}, figuren: {} };
  const VARIANTE = { hand: '-hand', grin: '-grinsen' };
  /* Name der Bilddatei für eine Figur (mit Pose-Variante, falls vorhanden) oder null */
  A.figImg = function (id, o) {
    o = o || {};
    const f = bilder().figuren;
    if (o.diamond && f[id + '-diamant']) return id + '-diamant';
    if (o.pose && VARIANTE[o.pose] && f[id + VARIANTE[o.pose]]) return id + VARIANTE[o.pose];
    return f[id] ? id : null;
  };
  /* Gemaltes Objekt (Münze, Notizbuch, Lok …) als Pfad oder null */
  A.obj = (name) => ((bilder().objekte || {})[name] ? BILD + 'objekte/' + name + '.png' : null);
  /* Für das CSS: auf <html> eine Klasse obj-<name> je vorhandenem Objekt (Rahmen, Reiter, Leiste) */
  /* Gemalte Oberflächen-Teile (Holz, Pause-Menü, Rätsel-Rahmen, Knöpfe, Hinweis-Karten, Plakette, Pfeil-Schild, Ausrufezeichen) */
  const UI_JPG = { 'holz-hintergrund': 1, 'raetsel-hintergrund': 1, 'pause-menue': 1 };
  A.ui = (name) => ((bilder().oberflaeche || {})[name] ? BILD + 'oberflaeche/' + name + (UI_JPG[name] ? '.jpg' : '.png') : null);
  document.addEventListener('DOMContentLoaded', () => {
    Object.keys(bilder().objekte || {}).forEach((n) => document.documentElement.classList.add('obj-' + n));
    Object.keys(bilder().oberflaeche || {}).forEach((n) => document.documentElement.classList.add('ui-' + n));
  });
  A.roomImg = (name) => (bilder().raeume[name] ? { src: BILD + 'raeume/' + name + '.jpg', w: bilder().raeume[name].w, h: bilder().raeume[name].h } : null);
  const imgTag = (src, x, y, w, h, extra) => `<image href="${src}" xlink:href="${src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet" ${extra || ''}/>`;
  A.imgTag = imgTag;
  /* Verläufe für Lok-Dampf (#<p>Puff) und Lampenschein (#<p>Glow); p = eindeutiges Kürzel pro SVG */
  A.steamDefs = (p) => `<radialGradient id="${p}Puff"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".5" stop-color="#eef1f6" stop-opacity=".65"/><stop offset=".8" stop-color="#dfe4ec" stop-opacity=".25"/><stop offset="1" stop-color="#d8dee8" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="${p}Glow"><stop offset="0" stop-color="#fff6cc" stop-opacity=".95"/><stop offset=".18" stop-color="#ffe08a" stop-opacity=".6"/><stop offset="1" stop-color="#ffc861" stop-opacity="0"/></radialGradient>`;

  /* Brustbild als <g> im Feld 120 × 140. o: { pose: 'hand' | 'grin', sil: true, diamond: true, cls } */
  A.bust = function (id, o) {
    o = o || {};
    const img = A.figImg(id, o);
    const cls = ['char', id, o.pose ? 'pose-' + o.pose : '', o.sil ? 'sil' : '', o.cls || '', img ? 'img' : ''].join(' ');
    if (img) return `<g class="${cls}">${imgTag(BILD + 'figuren/' + img + '-oben.png', 0, 0, 120, 140, o.sil ? 'filter="url(#silF)"' : '')}</g>`;
    return `<g class="${cls}">${CHARS[id](o)}</g>`;
  };
  A.place = function (id, x, y, s, o) {
    return `<g transform="translate(${x} ${y}) scale(${s || 1})">${A.bust(id, o)}</g>`;
  };
  /* Ganze, stehende Figur: x = Mitte, y = Scheitel, h = Höhe bis zu den Füssen (Raum-Koordinaten).
     Ohne gemaltes Bild: SVG-Brustbild in passender Grösse, unten ausgeblendet. */
  A.standing = function (id, x, y, h, o) {
    o = o || {};
    const img = A.figImg(id, o);
    if (img) {
      // Breite = echtes Seitenverhältnis des Bilds (aus data/bilder.js), damit der Rahmen genau um die Figur liegt
      const f = bilder().figuren[img];
      const r = f && f.w ? Math.min(0.5, f.w / f.h) : 0.5;
      return `<g class="char ${id} img">${imgTag(BILD + 'figuren/' + img + '.png', x - h * r / 2, y, h * r, h, o.sil ? 'filter="url(#silF)"' : '')}</g>`;
    }
    const s = h / 290;
    return `<g mask="url(#mFade)">${A.place(id, x - 60 * s, y, s, o)}</g>`;
  };
  /* Kopf-Ausschnitt fürs Sprechblasen-Porträt */
  A.portrait = function (id, o) {
    const img = A.figImg(id, o);
    if (img) return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><g class="char ${id} img">${imgTag(BILD + 'figuren/' + img + '-kopf.png', 0, 0, 100, 100)}</g></svg>`;
    return `<svg viewBox="10 10 100 100" xmlns="http://www.w3.org/2000/svg">${A.bust(id, o)}</svg>`;
  };
  A.full = function (id, o) {
    return `<svg viewBox="0 0 120 140" xmlns="http://www.w3.org/2000/svg">${A.bust(id, o)}</svg>`;
  };
  A.duo = function () {
    return `<svg viewBox="0 0 120 100" xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(-6 8) scale(.68)">${A.bust('melanie')}</g>
      <g transform="translate(44 8) scale(.68)">${A.bust('michael')}</g></svg>`;
  };

  /* ================= ICONS ================= */
  A.icon = {
    coin: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#e9b93c" stroke="${INK}" stroke-width="2"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#a7791c" stroke-width="1.5"/><path d="M10 9 L12 7.5 V16.5" stroke="#a7791c" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
    star: `<svg viewBox="0 0 24 24"><path d="M12 2 L14.9 8.6 L22 9.3 L16.6 14 L18.2 21 L12 17.3 L5.8 21 L7.4 14 L2 9.3 L9.1 8.6Z" fill="#f1c84a" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
    book: `<svg viewBox="0 0 28 28"><rect x="5" y="3" width="18" height="22" rx="2" fill="#b4372f" stroke="${INK}" stroke-width="2"/><rect x="8" y="3" width="15" height="22" fill="#f6ead0" stroke="${INK}" stroke-width="1.6"/><path d="M11 9 H20 M11 13 H20 M11 17 H17" stroke="#7a8db0" stroke-width="1.6"/><path d="M5 7 H8 M5 12 H8 M5 17 H8 M5 22 H8" stroke="${INK}" stroke-width="1.4"/></svg>`,
    soundOn: `<svg viewBox="0 0 28 28"><path d="M4 11 H9 L15 6 V22 L9 17 H4Z" fill="#c99a3b" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M18.5 10 Q21 14 18.5 18 M21.5 7.5 Q26 14 21.5 20.5" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
    soundOff: `<svg viewBox="0 0 28 28"><path d="M4 11 H9 L15 6 V22 L9 17 H4Z" fill="#9b8f80" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M18 10 L25 18 M25 10 L18 18" stroke="#b4372f" stroke-width="2.6" stroke-linecap="round"/></svg>`,
    menu: `<svg viewBox="0 0 28 28"><path d="M5 8 H23 M5 14 H23 M5 20 H23" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></svg>`,
    lock: `<svg viewBox="0 0 16 16"><rect x="3" y="7" width="10" height="8" rx="1.5" fill="#c99a3b" stroke="#1a120c" stroke-width="1.4"/><path d="M5 7 V5 a3 3 0 0 1 6 0 V7" fill="none" stroke="#1a120c" stroke-width="1.6"/></svg>`,
    close: `<svg viewBox="0 0 28 28"><path d="M7 7 L21 21 M21 7 L7 21" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/></svg>`,
    bulb: `<svg viewBox="0 0 24 24"><path d="M12 3 a6 6 0 0 0 -3.5 10.9 V17 H15.5 V13.9 A6 6 0 0 0 12 3Z" fill="#ffe27a" stroke="${INK}" stroke-width="1.8"/><path d="M9 19.5 H15 M10 22 H14" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    glasses: `<svg viewBox="0 0 24 24"><rect x="2" y="8" width="8.5" height="7" rx="3" fill="#e6f6fb" stroke="${INK}" stroke-width="1.6"/><rect x="13.5" y="8" width="8.5" height="7" rx="3" fill="#e6f6fb" stroke="${INK}" stroke-width="1.6"/><path d="M10.5 11 Q12 9.5 13.5 11" stroke="${INK}" stroke-width="1.6" fill="none"/></svg>`
  };

  /* Gemalte Münze / gemaltes Notizbuch statt der gezeichneten Symbole, sobald die Bilder da sind */
  const svgIcon = { coin: A.icon.coin, book: A.icon.book };
  const imgIcon = (src, vb) => `<svg viewBox="0 0 ${vb} ${vb}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${imgTag(src, 0, 0, vb, vb)}</svg>`;
  Object.defineProperty(A.icon, 'coin', { get: () => (A.obj('muenze') ? imgIcon(A.obj('muenze'), 24) : svgIcon.coin) });
  Object.defineProperty(A.icon, 'book', { get: () => (A.obj('notizbuch') ? imgIcon(A.obj('notizbuch'), 28) : svgIcon.book) });

  /* Wagen-Symbole für den Zugplan (46 × 22) */
  const wheels = `<circle cx="10" cy="19" r="2.6" fill="#222"/><circle cx="36" cy="19" r="2.6" fill="#222"/>`;
  A.wagonIcon = {
    lok: `<svg viewBox="0 0 46 22"><rect x="4" y="8" width="26" height="9" rx="4" fill="#2b2b2b" stroke="#111" stroke-width="1"/><rect x="28" y="3" width="14" height="14" rx="1" fill="#7a2232" stroke="#111" stroke-width="1"/><rect x="31" y="6" width="7" height="5" fill="#ffe08a"/><rect x="9" y="2" width="5" height="7" fill="#2b2b2b"/><circle cx="10" cy="18" r="3.4" fill="#b4372f" stroke="#111"/><circle cx="20" cy="18" r="3.4" fill="#b4372f" stroke="#111"/><circle cx="35" cy="19" r="2.6" fill="#222"/></svg>`,
    gepaeck: `<svg viewBox="0 0 46 22"><rect x="3" y="4" width="40" height="13" rx="2" fill="#6b3e22" stroke="#111"/><rect x="17" y="6" width="12" height="11" fill="#4a2a16" stroke="#111" stroke-width=".8"/><path d="M23 6 V17" stroke="#111" stroke-width=".8"/>${wheels}</svg>`,
    kueche: `<svg viewBox="0 0 46 22"><rect x="3" y="5" width="40" height="12" rx="2" fill="#1f3a6b" stroke="#111"/><rect x="31" y="1" width="4" height="5" fill="#555"/><rect x="8" y="8" width="7" height="5" fill="#ffe08a"/><rect x="19" y="8" width="7" height="5" fill="#ffe08a"/><path d="M3 15 H43" stroke="#c99a3b"/>${wheels}</svg>`,
    speise: `<svg viewBox="0 0 46 22"><rect x="3" y="4" width="40" height="13" rx="2" fill="#1f3a6b" stroke="#111"/><rect x="7" y="7" width="9" height="6" rx="1" fill="#ffe08a"/><rect x="19" y="7" width="9" height="6" rx="1" fill="#ffe08a"/><rect x="31" y="7" width="9" height="6" rx="1" fill="#ffe08a"/><path d="M3 15 H43" stroke="#c99a3b"/>${wheels}</svg>`,
    schlaf: `<svg viewBox="0 0 46 22"><rect x="3" y="4" width="40" height="13" rx="2" fill="#1f3a6b" stroke="#111"/><rect x="7" y="7" width="6" height="5" rx="1" fill="#ffe08a"/><rect x="16" y="7" width="6" height="5" rx="1" fill="#ffe08a"/><rect x="25" y="7" width="6" height="5" rx="1" fill="#ffe08a"/><rect x="34" y="7" width="6" height="5" rx="1" fill="#ffe08a"/><path d="M3 15 H43" stroke="#c99a3b"/>${wheels}</svg>`,
    aussicht: `<svg viewBox="0 0 46 22"><path d="M3 17 V9 Q3 3 12 3 H40 Q43 3 43 9 V17Z" fill="#1f3a6b" stroke="#111"/><path d="M6 10 Q7 5 13 5 H39 Q41 5 41 10Z" fill="#9fd0e8" stroke="#111" stroke-width=".8"/><path d="M3 15 H43" stroke="#c99a3b"/>${wheels}</svg>`
  };

  /* ================= SZENEN-BAUSTEINE ================= */

  /* Fenster mit Nachtlandschaft, fahrendem Wald und Schneefall */
  A.windowView = function (x, y, w, h, uid) {
    const r = A.rng(uid.length * 977 + w);
    let peaks = `M${x} ${y + h * 0.78}`;
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const px = x + (w / n) * i;
      peaks += ` L${px - w / n / 2} ${y + h * (0.42 + r() * 0.22)} L${px} ${y + h * (0.62 + r() * 0.12)}`;
    }
    peaks += ` L${x + w} ${y + h} L${x} ${y + h}Z`;
    let caps = '';
    for (let i = 0; i < n; i++) {
      const cx = x + (w / n) * (i + 0.5), cy = y + h * (0.46 + r() * 0.1);
      caps += `<path d="M${cx - 12} ${cy + 10} L${cx} ${cy - 6} L${cx + 12} ${cy + 10} L${cx + 5} ${cy + 6} L${cx} ${cy + 11} L${cx - 5} ${cy + 6}Z" fill="#dfe8f5" fill-opacity=".85"/>`;
    }
    let trees = '';
    for (let k = 0; k < 2; k++) {
      for (let tx = 0; tx < w; tx += 26) {
        const th = 26 + ((tx * 7) % 17), bx = x + tx + k * w, by = y + h;
        trees += `<path d="M${bx} ${by} L${bx + 9} ${by - th} L${bx + 18} ${by}Z" fill="#162238"/>`;
      }
    }
    let snow = '';
    const flakes = [];
    for (let i = 0; i < Math.round(w * h / 1400); i++) flakes.push([x + r() * w, r() * h, 1 + r() * 1.8]);
    for (let k = 0; k < 2; k++) flakes.forEach(([fx, fy, fr]) => { snow += `<circle cx="${fx.toFixed(1)}" cy="${(y - h + fy + k * h).toFixed(1)}" r="${fr.toFixed(1)}" fill="#fff" fill-opacity=".85"/>`; });
    return `<g>
      <clipPath id="wc-${uid}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/></clipPath>
      <g clip-path="url(#wc-${uid})">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#gNight)"/>
        <circle cx="${x + w * 0.78}" cy="${y + h * 0.22}" r="26" fill="#fff6d0" fill-opacity=".14"/>
        <circle cx="${x + w * 0.78}" cy="${y + h * 0.22}" r="13" fill="#f6efd0"/>
        <path d="${peaks}" fill="#3b4d7a"/>${caps}
        <g class="trees" style="--move:-${w}px;animation-duration:${(w / 70).toFixed(1)}s">${trees}</g>
        <g class="snow" style="--fall:${h}px;animation-duration:6s">${snow}</g>
      </g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="none" stroke="#c99a3b" stroke-width="8"/>
      <rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="13" fill="none" stroke="${INK}" stroke-width="2.4"/>
      <path d="M${x + 12} ${y + 14} L${x + 40} ${y + 10}" stroke="#fff" stroke-opacity=".25" stroke-width="5" stroke-linecap="round"/>
    </g>`;
  };

  /* Wanduhr mit Zeigern */
  A.clock = function (cx, cy, r, hh, mm) {
    let ticks = '';
    for (let i = 0; i < 12; i++) {
      const a = (i * 30) * Math.PI / 180;
      const r1 = r * (i % 3 === 0 ? 0.68 : 0.78), r2 = r * 0.88;
      ticks += `<line x1="${(cx + Math.sin(a) * r1).toFixed(1)}" y1="${(cy - Math.cos(a) * r1).toFixed(1)}" x2="${(cx + Math.sin(a) * r2).toFixed(1)}" y2="${(cy - Math.cos(a) * r2).toFixed(1)}" stroke="${INK}" stroke-width="${i % 3 === 0 ? 3 : 1.6}" stroke-linecap="round"/>`;
    }
    const ha = ((hh % 12) + mm / 60) * 30 * Math.PI / 180, ma = mm * 6 * Math.PI / 180;
    return `<g>
      <circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="#c99a3b" ${S(2.4)}/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#f8efd6" ${S(1.6)}/>
      ${ticks}
      <line x1="${cx}" y1="${cy}" x2="${(cx + Math.sin(ha) * r * 0.5).toFixed(1)}" y2="${(cy - Math.cos(ha) * r * 0.5).toFixed(1)}" stroke="${INK}" stroke-width="${Math.max(3, r / 7)}" stroke-linecap="round"/>
      <line x1="${cx}" y1="${cy}" x2="${(cx + Math.sin(ma) * r * 0.78).toFixed(1)}" y2="${(cy - Math.cos(ma) * r * 0.78).toFixed(1)}" stroke="${INK}" stroke-width="${Math.max(2, r / 11)}" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="${Math.max(2.5, r / 12)}" fill="#b4372f" ${S(1)}/>
    </g>`;
  };

  A.coinShape = (x, y, r) => {
    const m = A.obj('muenze');
    if (!m) return coinSvg(x, y, r);
    r = r || 9;
    return `<g transform="translate(${x} ${y})">${imgTag(m, -r * 1.3, -r * 1.3, r * 2.6, r * 2.6)}<path class="glint" d="M${r * 0.5} ${-r * 0.9} l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" fill="#fff"/></g>`;
  };
  const coinSvg = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r || 9}" fill="#e9b93c" ${S(2)}/><circle r="${(r || 9) * 0.62}" fill="none" stroke="#a7791c" stroke-width="1.4"/><path class="glint" d="M${(r || 9) * 0.4} ${-(r || 9) * 0.9} l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" fill="#fff"/></g>`;

  const DEFS = `<defs>
    <linearGradient id="gNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1533"/><stop offset="1" stop-color="#2d4274"/></linearGradient>
    <linearGradient id="gWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93603a"/><stop offset="1" stop-color="#6b3e22"/></linearGradient>
    <linearGradient id="gGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#356650"/><stop offset="1" stop-color="#28503e"/></linearGradient>
    <linearGradient id="gSteel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9aa3ab"/><stop offset="1" stop-color="#5e666e"/></linearGradient>
    <linearGradient id="gMirror" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d4e8ee"/><stop offset="1" stop-color="#7fa2b0"/></linearGradient>
    <radialGradient id="gGlow"><stop offset="0" stop-color="#ffe7a0" stop-opacity=".75"/><stop offset="1" stop-color="#ffe7a0" stop-opacity="0"/></radialGradient>
    <pattern id="pCarpet" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#7c1f24"/><path d="M20 4 L36 20 L20 36 L4 20Z" fill="none" stroke="#9b3a2f" stroke-width="3"/><circle cx="20" cy="20" r="3" fill="#c99a3b"/><circle cx="0" cy="0" r="2" fill="#c99a3b"/><circle cx="40" cy="40" r="2" fill="#c99a3b"/></pattern>
    <pattern id="pCarpet2" width="36" height="36" patternUnits="userSpaceOnUse"><rect width="36" height="36" fill="#5e1c2a"/><circle cx="18" cy="18" r="6" fill="none" stroke="#7d2a3a" stroke-width="3"/><circle cx="18" cy="18" r="1.8" fill="#c99a3b"/></pattern>
    <pattern id="pStripes" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#2f5a45"/><rect x="0" width="6" height="24" fill="#2a5040"/><circle cx="15" cy="12" r="1.6" fill="#c99a3b" fill-opacity=".5"/></pattern>
    <filter id="silF"><feColorMatrix type="matrix" values="0 0 0 0 .06  0 0 0 0 .04  0 0 0 0 .03  0 0 0 1 0"/></filter>
    <linearGradient id="gFade" x1="0" y1="0" x2="0" y2="1"><stop offset=".62" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
    <mask id="mFade" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#gFade)"/></mask>
  </defs>`;
  A.DEFS = DEFS;

  /* Nur die Zeiger einer Uhr (für die gemalte Wanduhr) */
  A.clockHands = function (cx, cy, r, hh, mm) {
    const ha = ((hh % 12) + mm / 60) * 30 * Math.PI / 180, ma = mm * 6 * Math.PI / 180;
    const hand = (a, len, w, c) => `<line x1="${(cx - Math.sin(a) * r * 0.12).toFixed(1)}" y1="${(cy + Math.cos(a) * r * 0.12).toFixed(1)}" x2="${(cx + Math.sin(a) * r * len).toFixed(1)}" y2="${(cy - Math.cos(a) * r * len).toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    return `<g>
      ${hand(ha, 0.52, r * 0.13 + 2, '#000')}${hand(ma, 0.8, r * 0.09 + 2, '#000')}
      ${hand(ha, 0.52, r * 0.13, '#2a1a10')}${hand(ma, 0.8, r * 0.09, '#2a1a10')}
      <circle cx="${cx}" cy="${cy}" r="${r * 0.09}" fill="#c99a3b" stroke="#2a1a10" stroke-width="2"/></g>`;
  };
  /* Wegweiser-Schild (Pfeil nach rechts), 112 × 42. Mit Bild: gemaltes Pfeil-Schild, Text mittig im Pergament.
     Die äussere Gruppe .clamp hält das Schild im sichtbaren Teil der Szene (siehe scenes.js). */
  A.signImg = (x, y, s, text, left) => {
    const src = A.ui('pfeil-schild');
    const tx = left ? 64 : 48;
    const img = left ? `<g transform="translate(112 0) scale(-1 1)">${imgTag(src, 0, 0, 112, 42, 'preserveAspectRatio="none"')}</g>` : imgTag(src, 0, 0, 112, 42, 'preserveAspectRatio="none"');
    return `<g class="clamp sign"><g transform="translate(${x} ${y}) scale(${s})" style="pointer-events:none">${img}
      <text x="${tx}" y="21.5" text-anchor="middle" dominant-baseline="central" font-family="Georgia, serif" font-weight="bold" font-size="13" fill="#3a2410">${text}</text></g></g>`;
  };
  A.signRight = (x, y, s, text) => (A.ui('pfeil-schild') ? A.signImg(x, y, s, text, false) : `<g class="clamp sign"><g transform="translate(${x} ${y}) scale(${s})" style="pointer-events:none">
      <path d="M112 22 L92 2 H0 V42 H92Z" fill="#f6ead0" ${S(2.4)}/>
      <text x="47" y="27" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-weight="bold" font-size="14" fill="${INK}">${text}</text></g></g>`);

  const lamp = (x, y) => `<g><circle cx="${x}" cy="${y + 8}" r="42" fill="url(#gGlow)"/><path d="M${x - 4} ${y - 14} H${x + 4} V${y - 2} H${x - 4}Z" fill="#c99a3b" ${S(1.6)}/><path d="M${x - 13} ${y + 12} Q${x} ${y - 6} ${x + 13} ${y + 12}Z" fill="#fff0c2" ${S(1.8)}/><path d="M${x - 15} ${y + 12} H${x + 15}" stroke="#c99a3b" stroke-width="3" stroke-linecap="round"/></g>`;

  const bottle = (x, y, h, c) => `<path d="M${x - 6} ${y} V${y - h + 14} Q${x - 6} ${y - h + 8} ${x - 2.5} ${y - h + 5} V${y - h} H${x + 2.5} V${y - h + 5} Q${x + 6} ${y - h + 8} ${x + 6} ${y - h + 14} V${y}Z" fill="${c}" ${S(1.6)}/><rect x="${x - 4.5}" y="${y - h * 0.5}" width="9" height="${h * 0.22}" fill="#f3e6c4" stroke="${INK}" stroke-width="1"/>`;

  /* ---------- Szene: Speisewagen (600 × 660) ---------- */
  A.sceneSpeisewagen = function () {
    let shelf1 = '', shelf2 = '';
    const cols = ['#2f6b3a', '#7a3a1e', '#cfe6e8', '#5b2a6e', '#b4862a', '#2f6b3a', '#8e2b3d'];
    for (let i = 0; i < 7; i++) shelf1 += bottle(412 + i * 26, 152, 40 + (i * 13) % 18, cols[i]);
    for (let i = 0; i < 6; i++) shelf2 += bottle(420 + i * 27, 227, 34 + (i * 11) % 14, cols[(i + 3) % 7]);
    return `${DEFS}
    <rect width="600" height="660" fill="url(#gWall)"/>
    <rect width="600" height="72" fill="#efdfb6"/>
    <path d="M0 0 H600 V30 Q300 8 0 30Z" fill="#f7ecd0"/>
    <path d="M0 72 H600" stroke="#c99a3b" stroke-width="6"/><path d="M0 75 H600" stroke="${INK}" stroke-width="2"/>
    <path d="M150 0 V72 M300 0 V72 M450 0 V72" stroke="#d8c493" stroke-width="3"/>
    <rect x="0" y="330" width="600" height="150" fill="#5a321b"/>
    <path d="M0 330 H600" stroke="#c99a3b" stroke-width="4"/>
    <g fill="none" stroke="#7a4a2a" stroke-width="3"><rect x="14" y="346" width="120" height="110" rx="6"/><rect x="150" y="346" width="120" height="110" rx="6"/></g>
    ${A.windowView(30, 112, 220, 186, 'sw1')}
    <path d="M14 100 C30 160 22 250 40 318 L16 318 Z" fill="#8f2430" ${S()}/>
    <path d="M266 100 C250 160 258 250 240 318 L264 318 Z" fill="#8f2430" ${S()}/>
    <path d="M10 96 H270" stroke="#c99a3b" stroke-width="7" stroke-linecap="round"/>
    <rect x="22" y="300" width="236" height="11" rx="2" fill="#4a2a16" ${S(1.8)}/>
    <rect x="280" y="122" width="90" height="348" fill="#5a3420" ${S(2.4)}/>
    <rect x="294" y="138" width="62" height="96" rx="6" fill="#22345c" ${S(2)}/>
    <path d="M302 150 L320 146" stroke="#fff" stroke-opacity=".3" stroke-width="5" stroke-linecap="round"/>
    <rect x="294" y="252" width="62" height="90" rx="4" fill="none" stroke="#7a4a2a" stroke-width="3"/>
    <rect x="294" y="356" width="62" height="96" rx="4" fill="none" stroke="#7a4a2a" stroke-width="3"/>
    <circle cx="359" cy="300" r="5" fill="#d4a937" ${S(1.4)}/>
    ${A.clock(325, 90, 26, 11, 57)}
    ${lamp(268, 160)}${lamp(386, 160)}
    <rect x="392" y="150" width="204" height="9" fill="#4a2a16" ${S(1.8)}/>
    <rect x="392" y="225" width="204" height="9" fill="#4a2a16" ${S(1.8)}/>
    ${shelf1}${shelf2}
    ${A.place('kellnerin', 438, 238, 1.05)}
    <rect x="388" y="378" width="212" height="17" fill="#3b2314" ${S(2)}/>
    <rect x="394" y="395" width="206" height="135" fill="#6b3e22" ${S(2)}/>
    <g fill="none" stroke="#8b5a33" stroke-width="3"><rect x="406" y="408" width="84" height="104" rx="5"/><rect x="502" y="408" width="84" height="104" rx="5"/></g>
    <path d="M394 518 H600" stroke="#c99a3b" stroke-width="5"/>
    <g transform="translate(556 368)">
      <circle r="9" fill="none" stroke="#c99a3b" stroke-width="3.2"/>
      <path d="M-4 6 L-9 22 M0 8 L0 25 M5 6 L11 20" stroke="#8a8f96" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M-4 6 L-9 22 M0 8 L0 25 M5 6 L11 20" stroke="#d4a937" stroke-width="1.2" stroke-linecap="round"/>
    </g>
    ${A.place('graefin', 92, 244, 1.18)}
    <path d="M206 362 L210 398 M200 362 Q206 372 212 362" stroke="${INK}" stroke-width="1.6" fill="#fff6d6" fill-opacity=".7"/>
    <path d="M249 312 L249 350" stroke="#1f4a2a" stroke-width="10" stroke-linecap="round"/>
    <path d="M249 310 L249 320" stroke="#d4a937" stroke-width="11"/>
    <path d="M232 350 L268 350 L262 398 L238 398Z" fill="url(#gSteel)" ${S(2)}/>
    <g fill="#e6f4fa" stroke="#9cc0d0" stroke-width="1"><rect x="236" y="342" width="11" height="10" rx="2"/><rect x="252" y="344" width="11" height="10" rx="2"/></g>
    <rect x="36" y="397" width="268" height="12" rx="3" fill="#fbf6ea" ${S(2)}/>
    <path d="M38 409 H302 V470 Q285 480 270 470 Q252 480 236 470 Q218 480 202 470 Q186 480 170 470 Q152 480 136 470 Q118 480 102 470 Q86 480 70 470 Q54 480 38 470Z" fill="#f4eedf" ${S(2)}/>
    ${A.place('schaffner', 266, 228, 1.0)}
    <path d="M286 364 H348 V404 H286Z" fill="#2c3e63" ${S(2)}/>
    <path d="M290 404 H316 V468 H290Z M320 404 H346 V468 H320Z" fill="#1d2a44" ${S(2)}/>
    <path d="M284 468 H318 V478 H284Z M318 468 H352 V478 H318Z" fill="#151515" ${S(1.6)}/>
    <rect x="0" y="478" width="600" height="182" fill="url(#pCarpet)"/>
    <path d="M0 478 H600" stroke="${INK}" stroke-width="3"/>
    <rect x="0" y="478" width="600" height="20" fill="#000" fill-opacity=".25"/>
    <rect x="20" y="588" width="264" height="56" fill="#160c06"/>
    <rect x="30" y="588" width="14" height="60" fill="#4a2a16" ${S(1.6)}/><rect x="258" y="588" width="14" height="60" fill="#4a2a16" ${S(1.6)}/>
    <circle cx="190" cy="626" r="2.2" fill="#ffe7a0" class="glint-static"/>
    <rect x="14" y="526" width="276" height="42" rx="14" fill="#9b2f35" ${S(2.4)}/>
    <g fill="#6e1c22"><circle cx="70" cy="546" r="3"/><circle cx="130" cy="546" r="3"/><circle cx="190" cy="546" r="3"/><circle cx="250" cy="546" r="3"/></g>
    <rect x="22" y="566" width="260" height="24" rx="4" fill="#6b3e22" ${S(2)}/>
    <path d="M30 578 H274" stroke="#8b5a33" stroke-width="2"/>`;
  };

  /* ---------- Szene: Abteil der Gräfin (600 × 660) ---------- */
  A.sceneAbteil4 = function () {
    return `${DEFS}
    <rect width="600" height="660" fill="url(#pStripes)"/>
    <rect width="600" height="44" fill="#6b3e22"/>
    <path d="M0 44 H600" stroke="#c99a3b" stroke-width="5"/>
    <rect x="0" y="330" width="600" height="230" fill="#5a3420"/>
    <path d="M0 330 H600" stroke="#c99a3b" stroke-width="5"/>
    <g fill="none" stroke="#7a4a2a" stroke-width="3"><rect x="226" y="346" width="70" height="130" rx="6"/></g>
    <ellipse cx="96" cy="172" rx="60" ry="78" fill="#c99a3b" ${S(2.4)}/>
    <ellipse cx="96" cy="172" rx="50" ry="68" fill="url(#gMirror)" ${S(1.6)}/>
    <g transform="translate(118 196) scale(-.32 .32)" opacity=".75">
      <rect x="0" y="0" width="130" height="180" fill="#6f7880" stroke="${INK}" stroke-width="5"/>
      <rect x="15" y="15" width="100" height="110" fill="#2a2e33"/>
      <g fill="#ddd"><circle cx="45" cy="150" r="5"/><circle cx="65" cy="150" r="5"/><circle cx="85" cy="150" r="5"/></g>
    </g>
    <path d="M62 128 L82 112 M68 150 L100 124" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/>
    ${A.windowView(176, 92, 236, 196, 'ab1')}
    <path d="M160 82 C176 140 168 230 186 300 L160 300Z" fill="#c99a3b" ${S(2)}/>
    <path d="M428 82 C412 140 420 230 402 300 L428 300Z" fill="#c99a3b" ${S(2)}/>
    <path d="M156 80 H432" stroke="#6b3e22" stroke-width="8" stroke-linecap="round"/>
    ${lamp(520, 66)}
    <rect x="440" y="190" width="132" height="180" rx="6" fill="url(#gSteel)" ${S(2.4)}/>
    <g fill="#4e555c"><circle cx="450" cy="200" r="2.6"/><circle cx="562" cy="200" r="2.6"/><circle cx="450" cy="360" r="2.6"/><circle cx="562" cy="360" r="2.6"/></g>
    <rect x="456" y="206" width="100" height="114" rx="4" fill="#25292e" ${S(2)}/>
    <ellipse cx="506" cy="300" rx="38" ry="12" fill="#8e1f2c" ${S(1.8)}/>
    <ellipse cx="506" cy="297" rx="12" ry="4" fill="#6e1522"/>
    <rect x="482" y="330" width="48" height="34" rx="3" fill="#3b4148" ${S(1.6)}/>
    <g fill="#d8dde2">${[0, 1, 2].map((c) => [0, 1, 2].map((rr) => `<rect x="${487 + c * 14}" y="${334 + rr * 9}" width="10" height="6" rx="1"/>`).join('')).join('')}</g>
    <path d="M572 192 L600 178 L600 384 L572 368Z" fill="#8a939b" ${S(2.2)}/>
    <circle cx="590" cy="280" r="7" fill="#c9ced3" ${S(1.6)}/>
    <rect x="0" y="378" width="218" height="74" rx="10" fill="#2e6b4f" ${S(2.4)}/>
    <path d="M10 398 H208 M10 420 H208" stroke="#255a42" stroke-width="2"/>
    <rect x="18" y="350" width="96" height="40" rx="18" fill="#fbf8f0" ${S(2.2)}/>
    <path d="M40 362 Q66 372 92 362" stroke="#d8d2c4" stroke-width="2" fill="none"/>
    <rect x="0" y="452" width="218" height="34" fill="#5a3420" ${S(2)}/>
    <rect x="10" y="486" width="16" height="74" fill="#4a2a16"/><rect x="190" y="486" width="16" height="74" fill="#4a2a16"/>
    <path d="M140 380 L208 380 L208 452 L172 452 Q150 420 140 380Z" fill="#7a2a3a" ${S(2)}/>
    <ellipse cx="350" cy="440" rx="54" ry="12" fill="#6b3e22" ${S(2.2)}/>
    <rect x="345" y="452" width="10" height="90" fill="#4a2a16" ${S(1.6)}/>
    <ellipse cx="350" cy="546" rx="34" ry="8" fill="#4a2a16" ${S(1.6)}/>
    <ellipse cx="334" cy="432" rx="18" ry="4.5" fill="#fbf8f0" ${S(1.4)}/>
    <path d="M323 418 H345 L342 431 Q334 435 326 431Z" fill="#fbf8f0" ${S(1.6)}/>
    <path d="M345 421 Q352 423 345 428" fill="none" stroke="${INK}" stroke-width="1.6"/>
    <path d="M328 412 Q330 406 328 400 M336 412 Q338 405 336 398" stroke="#fff" stroke-opacity=".6" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="M362 432 C360 414 384 410 386 432Z" fill="#fbf8f0" ${S(1.6)}/>
    <path d="M386 422 Q394 418 396 410" fill="none" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="374" cy="410" r="3" fill="#c99a3b"/>
    <rect x="504" y="386" width="96" height="216" fill="#7a5532" ${S(2.4)}/>
    <rect x="512" y="394" width="88" height="208" fill="#9b7448"/>
    ${A.place('juwelier', 484, 404, 1.0)}
    <path d="M504 544 H590 V602 H504Z" fill="#22201f" ${S(2)}/>
    <path d="M500 380 H600" stroke="#4a2a16" stroke-width="8"/>
    <path d="M240 504 L294 504 L286 572 L248 572Z" fill="#b8864a" ${S(2.2)}/>
    <path d="M244 520 H290 M246 538 H288 M247 556 H287" stroke="#8a5e2c" stroke-width="2"/>
    <circle cx="258" cy="500" r="9" fill="#fbf8f0" ${S(1.6)}/><circle cx="276" cy="498" r="8" fill="#f3ecd8" ${S(1.6)}/>
    <rect x="0" y="560" width="600" height="100" fill="url(#pCarpet2)"/>
    <path d="M0 560 H600" stroke="${INK}" stroke-width="3"/>
    <g transform="translate(10 596)">
      <path d="M0 22 L20 2 H112 V42 H20Z" fill="#f6ead0" ${S(2.4)}/>
      <text x="64" y="27" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-weight="bold" font-size="14" fill="${INK}">Speisewagen</text>
    </g>`;
  };

  /* Decke für hohe Bildschirme (Hochformat): wird oberhalb von y=0 gezeichnet */
  const chandelier = (x) => `<g>
    <path d="M${x} -400 V-120" stroke="#8a6a1e" stroke-width="3"/>
    <circle cx="${x}" cy="-60" r="70" fill="url(#gGlow)"/>
    <path d="M${x - 46} -88 Q${x} -60 ${x + 46} -88" fill="none" stroke="#c99a3b" stroke-width="5"/>
    <path d="M${x} -120 V-70" stroke="#c99a3b" stroke-width="6"/>
    ${[-46, -16, 16, 46].map((d) => `<path d="M${x + d - 8} -86 Q${x + d} -102 ${x + d + 8} -86Z" fill="#fff0c2" ${S(1.6)}/>`).join('')}
    <circle cx="${x}" cy="-66" r="7" fill="#c99a3b" ${S(1.6)}/></g>`;
  A.ceilingSpeisewagen = () => `
    <path d="M150 -900 V0 M300 -900 V0 M450 -900 V0" stroke="#d8c493" stroke-width="3"/>
    <path d="M-200 -160 H800" stroke="#d8c493" stroke-width="3"/>
    ${chandelier(150)}${chandelier(450)}
    <rect x="-200" y="-14" width="1000" height="14" fill="#e3cf9f"/>`;
  A.ceilingAbteil = () => `
    <path d="M-200 -30 H800" stroke="#4a2a16" stroke-width="4"/>
    <path d="M0 -900 V0 M200 -900 V0 M400 -900 V0" stroke="#5a3420" stroke-width="5"/>
    <rect x="20" y="-150" width="560" height="10" rx="4" fill="#c99a3b" ${S(2)}/>
    <path d="M40 -140 L40 -110 M300 -140 V-110 M560 -140 V-110" stroke="#c99a3b" stroke-width="5"/>
    <path d="M30 -110 H570" stroke="#c99a3b" stroke-width="4"/>
    <path d="M40 -120 Q60 -132 80 -120 Q100 -132 120 -120 Q140 -132 160 -120 Q180 -132 200 -120 Q220 -132 240 -120 Q260 -132 280 -120 Q300 -132 320 -120 Q340 -132 360 -120 Q380 -132 400 -120 Q420 -132 440 -120 Q460 -132 480 -120 Q500 -132 520 -120 Q540 -132 560 -120" fill="none" stroke="#a88a3a" stroke-width="2"/>
    <rect x="70" y="-232" width="190" height="82" rx="8" fill="#7a2232" ${S(2.4)}/>
    <path d="M70 -200 H260" stroke="#c99a3b" stroke-width="4"/><rect x="146" y="-246" width="40" height="16" rx="5" fill="none" ${S(3)}/>
    <ellipse cx="400" cy="-152" rx="70" ry="10" fill="#4e3d6e" ${S(2)}/>
    <path d="M330 -152 V-212 Q400 -226 470 -212 V-152" fill="#5b4a80" ${S(2.2)}/>
    <ellipse cx="400" cy="-212" rx="70" ry="12" fill="#6d5c94" ${S(2)}/>
    <path d="M336 -180 Q400 -190 464 -180" stroke="#f1d27a" stroke-width="4" fill="none"/>`;

  /* ================= RÄTSEL-GRAFIKEN ================= */

  /* R02: Tresor vorher/nachher (300 × 220) */
  A.safeCompare = function (after) {
    const pic = `<g transform="${after ? 'rotate(10 55 52)' : ''}">
      <rect x="30" y="30" width="50" height="44" fill="#c99a3b" ${S(1.8)}/>
      <rect x="35" y="35" width="40" height="34" fill="#9fc7de"/>
      <path d="M35 69 L48 48 L56 58 L63 46 L75 69Z" fill="#5a6f96"/>
      <path d="M45 53 L48 48 L51 53Z M60 51 L63 46 L66 51Z" fill="#fff"/>
    </g>`;
    const vase = after
      ? `<g transform="rotate(-82 262 150)"><path d="M253 150 Q248 132 256 122 H268 Q276 132 271 150Z" fill="#3b6fb0" ${S(1.6)}/></g>
         <path d="M240 147 L230 140 M244 146 L236 133 M238 150 L226 152" stroke="#3f7a4f" stroke-width="2"/>
         <circle cx="229" cy="139" r="4" fill="#d23b2b"/><circle cx="235" cy="132" r="4" fill="#f2c531"/><circle cx="225" cy="152" r="4" fill="#d23b2b"/>`
      : `<path d="M253 150 Q248 132 256 122 H268 Q276 132 271 150Z" fill="#3b6fb0" ${S(1.6)}/>
         <path d="M258 122 L252 100 M262 122 L263 94 M266 122 L274 102" stroke="#3f7a4f" stroke-width="2"/>
         <circle cx="252" cy="99" r="5" fill="#d23b2b" ${S(1)}/><circle cx="263" cy="92" r="5" fill="#f2c531" ${S(1)}/><circle cx="275" cy="100" r="5" fill="#d23b2b" ${S(1)}/>`;
    return `<svg viewBox="0 0 300 220" xmlns="http://www.w3.org/2000/svg">${DEFS}
      <rect width="300" height="220" fill="url(#pStripes)"/>
      <rect y="180" width="300" height="40" fill="url(#pCarpet2)"/><path d="M0 180 H300" stroke="${INK}" stroke-width="2"/>
      ${pic}
      <rect x="26" y="130" width="60" height="6" fill="#6b3e22" ${S(1.4)}/>
      ${after ? `<path d="M47 117 H63 L61 129 Q55 132 49 129Z" fill="#fbf8f0" ${S(1.4)}/><path d="M63 120 Q68 122 63 126" fill="none" stroke="${INK}" stroke-width="1.4"/>` : ''}
      <rect x="105" y="50" width="100" height="120" rx="4" fill="url(#gSteel)" ${S(2)}/>
      <rect x="117" y="62" width="76" height="78" rx="3" fill="#25292e" ${S(1.6)}/>
      <ellipse cx="155" cy="126" rx="27" ry="8" fill="#8e1f2c" ${S(1.4)}/>
      ${after ? '' : `<path d="M155 100 L164 109 L155 122 L146 109Z" fill="#d6f3ff" stroke="#4c93bd" stroke-width="1.6" stroke-linejoin="round"/><path d="M146 109 H164" stroke="#7fbfe0" stroke-width="1"/><path d="M168 98 l1.4 3.5 3.5 1.4 -3.5 1.4 -1.4 3.5 -1.4 -3.5 -3.5 -1.4 3.5 -1.4Z" fill="#fff"/>`}
      <g fill="#d8dde2"><rect x="137" y="148" width="8" height="5" rx="1"/><rect x="151" y="148" width="8" height="5" rx="1"/><rect x="165" y="148" width="8" height="5" rx="1"/><rect x="137" y="157" width="8" height="5" rx="1"/><rect x="151" y="157" width="8" height="5" rx="1"/><rect x="165" y="157" width="8" height="5" rx="1"/></g>
      <path d="M205 52 L228 44 L228 176 L205 168Z" fill="#8a939b" ${S(1.8)}/>
      <rect x="236" y="150" width="60" height="6" fill="#6b3e22" ${S(1.4)}/>
      ${vase}
      ${after ? `<path d="M168 204 C166 196 172 192 178 194 L182 188 L186 190 L184 196 L190 192 L193 195 L188 200 L194 200 L194 204 L186 206 C182 210 172 210 168 204Z" fill="#5b2a6e" ${S(1.4)}/>` : ''}
    </svg>`;
  };

  /* R04: Unter der Sitzbank (500 × 420) */
  A.underBench = function () {
    const r = A.rng(4242);
    let dust = '';
    for (let i = 0; i < 26; i++) {
      const x = 20 + r() * 460, y = 60 + r() * 340;
      dust += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(6 + r() * 12).toFixed(1)}" ry="${(3 + r() * 6).toFixed(1)}" fill="#8b7f72" fill-opacity="${(0.25 + r() * 0.3).toFixed(2)}"/>`;
    }
    let crumbs = '';
    for (let i = 0; i < 40; i++) crumbs += `<circle cx="${(10 + r() * 480).toFixed(0)}" cy="${(40 + r() * 370).toFixed(0)}" r="${(1 + r() * 2).toFixed(1)}" fill="#c9a77a" fill-opacity=".6"/>`;
    return `<svg viewBox="0 0 500 420" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="gTorch" cx="50%" cy="55%" r="65%"><stop offset="0" stop-color="#7a5a3a"/><stop offset=".7" stop-color="#3a2416"/><stop offset="1" stop-color="#1a0f08"/></radialGradient>
        <pattern id="pBoard" width="500" height="42" patternUnits="userSpaceOnUse"><path d="M0 41 H500" stroke="#000" stroke-opacity=".25" stroke-width="2"/></pattern>
      </defs>
      <rect width="500" height="420" fill="url(#gTorch)"/>
      <rect width="500" height="420" fill="url(#pBoard)"/>
      <rect width="500" height="38" fill="#2a160b"/><path d="M0 38 H500" stroke="#000" stroke-width="3"/>
      <rect x="22" y="0" width="26" height="420" fill="#4a2a16" stroke="#1a0f08" stroke-width="2"/>
      <rect x="452" y="0" width="26" height="420" fill="#4a2a16" stroke="#1a0f08" stroke-width="2"/>
      <rect x="238" y="0" width="22" height="200" fill="#3b2314" stroke="#1a0f08" stroke-width="2"/>
      <ellipse cx="249" cy="202" rx="26" ry="7" fill="#2a160b"/>
      ${dust}${crumbs}
      <path d="M60 280 C90 270 110 300 150 290 C190 280 200 310 230 300" fill="none" stroke="#b8a68a" stroke-width="2" stroke-opacity=".7"/>
      <g transform="translate(262 372)"><circle r="9" fill="#c63a2e" stroke="#1a0f08" stroke-width="1.5"/><circle r="5" fill="none" stroke="#8a2a20" stroke-width="1.4"/></g>
      <g transform="translate(64 118) rotate(30)"><ellipse rx="9" ry="5" fill="#c9a06a" stroke="#1a0f08" stroke-width="1.2"/><path d="M-2 -5 Q0 0 -2 5" stroke="#8a6a3a" fill="none"/></g>
      <rect x="300" y="250" width="30" height="20" rx="2" fill="#e8e0cc" fill-opacity=".7" transform="rotate(-14 315 260)"/>
      <!-- gesuchte Gegenstände -->
      ${A.coinShape(90, 330, 9)}
      <g transform="translate(210 250) rotate(22)"><rect x="-12" y="-7" width="24" height="14" rx="3" fill="#c8935a" stroke="#1a0f08" stroke-width="1.5"/><ellipse cx="12" cy="0" rx="3" ry="7" fill="#a8733a" stroke="#1a0f08" stroke-width="1.2"/><g fill="#8a5e2c"><circle cx="-5" cy="-2" r="1"/><circle cx="2" cy="3" r="1"/><circle cx="-1" cy="-3" r="1"/></g></g>
      <g transform="translate(330 340) rotate(-35)"><path d="M-15 -2 H13 Q16 0 13 2 H-15 M-15 -2 H11 L7 -5 L3 -2 L-1 -5 L-5 -2" fill="none" stroke="#111" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>
      <g transform="translate(420 220) rotate(-18)"><rect x="-16" y="-1.8" width="30" height="3.6" rx="1" fill="#e6c88a" stroke="#1a0f08" stroke-width=".8"/><ellipse cx="15" cy="0" rx="4" ry="3.2" fill="#c63a2e" stroke="#1a0f08" stroke-width="1"/></g>
      <g transform="translate(140 170)"><ellipse rx="13" ry="8.5" fill="none" stroke="#1a0f08" stroke-width="7"/><ellipse rx="13" ry="8.5" fill="none" stroke="#c9ced3" stroke-width="4.5"/></g>
      <g transform="translate(380 110)"><circle r="9.5" fill="#d4a937" stroke="#1a0f08" stroke-width="1.6"/><circle r="5" fill="none" stroke="#8a6a1e" stroke-width="1.3"/><path d="M-8 -3 Q-12 -6 -14 -2 M8 -3 Q12 -6 14 -2" stroke="#8a6a1e" stroke-width="1.4" fill="none"/><circle cx="-1.5" cy="0" r="1" fill="#1a0f08"/><circle cx="1.5" cy="0" r="1" fill="#1a0f08"/></g>
    </svg>`;
  };

  /* R05: Schlüssel und Türen */
  A.key = function (long, brass) {
    const len = long ? 58 : 34;
    const c = brass ? '#d4a937' : '#6c7178', d = brass ? '#8a6a1e' : '#3c4046';
    return `<svg viewBox="0 0 100 50" xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(${long ? 4 : 16} 0)">
        <circle cx="16" cy="25" r="12" fill="${c}" stroke="${d}" stroke-width="2.4"/><circle cx="16" cy="25" r="5" fill="#fffaf0" stroke="${d}" stroke-width="1.6"/>
        <rect x="27" y="22" width="${len}" height="6" rx="2" fill="${c}" stroke="${d}" stroke-width="1.8"/>
        <path d="M${27 + len - 14} 28 V36 H${27 + len - 9} V31 H${27 + len - 5} V38 H${27 + len} V28" fill="${c}" stroke="${d}" stroke-width="1.6" stroke-linejoin="round"/>
      </g></svg>`;
  };
  A.doorIcon = function (kind) {
    const icons = {
      kueche: `<path d="M18 22 H42 V34 Q42 38 38 38 H22 Q18 38 18 34Z" fill="#9aa3ab" ${S(1.6)}/><path d="M14 22 H46" ${S(2)}/><path d="M26 18 Q28 12 26 8 M34 18 Q36 12 34 8" stroke="#fff" stroke-width="1.8" fill="none"/>`,
      schlaf: `<rect x="12" y="24" width="36" height="10" rx="2" fill="#2e6b4f" ${S(1.6)}/><rect x="14" y="18" width="12" height="7" rx="3" fill="#fff" ${S(1.4)}/><path d="M12 34 V38 M48 34 V38" ${S(2)}/><path d="M38 10 a5 5 0 1 0 5 7 a4 4 0 0 1 -5 -7Z" fill="#f1d27a"/>`,
      gepaeck: `<rect x="16" y="16" width="28" height="20" rx="3" fill="#8b5a33" ${S(1.6)}/><path d="M25 16 V12 H35 V16" fill="none" ${S(1.8)}/><path d="M16 26 H44" stroke="#c99a3b" stroke-width="2"/>`,
      aussicht: `<rect x="12" y="10" width="36" height="26" rx="4" fill="#9fd0e8" ${S(1.6)}/><path d="M12 32 L24 18 L32 26 L38 20 L48 32" fill="#5a6f96" stroke="none"/><path d="M21.5 21 L24 18 L26.5 21Z" fill="#fff"/>`
    };
    return `<svg viewBox="0 0 60 44" xmlns="http://www.w3.org/2000/svg">${icons[kind]}</svg>`;
  };
  A.compartmentDoor = function (n) {
    return `<svg viewBox="0 0 60 44" xmlns="http://www.w3.org/2000/svg"><rect x="16" y="2" width="28" height="40" rx="3" fill="#5a3420" ${S(1.6)}/><circle cx="30" cy="16" r="9" fill="#f6ead0" stroke="#c99a3b" stroke-width="2"/><text x="30" y="20.5" text-anchor="middle" font-family="Georgia" font-weight="bold" font-size="13" fill="${INK}">${n}</text><circle cx="40" cy="30" r="2" fill="#d4a937"/></svg>`;
  };
})();
;
/* Alpen-Express – Figuren und Zugplan (Inhalt, kein Code) */
AE.DATA.chars = {
  melanie:   { name: 'Melanie', side: 'right' },
  michael:   { name: 'Michael', side: 'right' },
  graefin:   { name: 'Gräfin von Tschudenberg', side: 'left' },
  schaffner: { name: 'Schaffner Wäfler', side: 'left' },
  juwelier:  { name: 'Juwelier Sandoz', side: 'left' },
  koch:      { name: 'Koch Moret', side: 'left' },
  kellnerin: { name: 'Kellnerin Lotte', side: 'left' },
  fremder:   { get name() { return AE.state && AE.solved('R20') && AE.state.chapter >= 5 ? 'Henri Falk' : 'Der Fremde'; }, side: 'left' },
  erzaehler: { name: 'Erzähler', side: 'none' }
};

/* Reihenfolge der Steckbriefe im Notizbuch */
AE.DATA.suspects = [
  { id: 'graefin',   title: 'Gräfin Adelheid von Tschudenberg', role: 'Besitzerin des „Gletscherherzens“' },
  { id: 'schaffner', title: 'Ernst Wäfler',     role: 'Zugschaffner' },
  { id: 'juwelier',  title: 'Viktor Sandoz',    role: 'Juwelier aus Genf' },
  { id: 'koch',      title: 'Gaston Moret',     role: 'Koch' },
  { id: 'kellnerin', title: 'Lotte Imhof',      role: 'Kellnerin' },
  { id: 'fremder',
    title: () => (AE.solved('R20') ? 'Henri Falk' : '???'),
    role: () => (AE.solved('R20') ? 'Detektiv der Firnhorn-Versicherung' : 'Geheimnisvoller Fremder') }
];

/* Wagen von vorne nach hinten */
AE.DATA.train = [
  { id: 'lok',      name: 'Lokomotive',     short: 'Lok' },
  { id: 'gepaeck',  name: 'Gepäckwagen',    short: 'Gepäck' },
  { id: 'kueche',   name: 'Küche',          short: 'Küche' },
  { id: 'speise',   name: 'Speisewagen',    short: 'Speise' },
  { id: 'schlaf',   name: 'Schlafwagen',    short: 'Schlaf' },
  { id: 'aussicht', name: 'Aussichtswagen', short: 'Aussicht' }
];
;
/* Alpen-Express – weitere Grafiken: Ersatz-Räume (solange ein Bild fehlt) und Rätselgrafiken ab Kapitel 2 */
(function () {
  const A = AE.Art;
  const S = A.S;
  const INK = '#3a2a20';
  const M = (r) => AE.Game.mapRect(r);

  /* Wegweiser-Schild (Pfeil nach links) */
  A.signLeft = (x, y, s, text) => (A.ui('pfeil-schild') ? A.signImg(x, y, s, text, true) : `<g class="clamp sign"><g transform="translate(${x} ${y}) scale(${s})" style="pointer-events:none">
      <path d="M0 22 L20 2 H112 V42 H20Z" fill="#f6ead0" ${S(2.4)}/>
      <text x="65" y="27" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-weight="bold" font-size="14" fill="${INK}">${text}</text></g></g>`);

  /* ================= Ersatz-Raum (600 × 660) =================
     Zeichnet Wand, Boden und einfache Möbel an den Stellen der Tippflächen (Bildkoordinaten werden umgerechnet). */
  const PROP = {
    window: (x, y, w, h, i) => A.windowView(x + 6, y + 6, w - 12, h - 12, 'r' + i),
    door: (x, y, w, h, i, o) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#6b3e22" ${S(2.4)}/><rect x="${x + w * 0.15}" y="${y + h * 0.1}" width="${w * 0.7}" height="${h * 0.35}" rx="4" fill="#8a5530" ${S(1.6)}/><rect x="${x + w * 0.15}" y="${y + h * 0.52}" width="${w * 0.7}" height="${h * 0.38}" rx="4" fill="#8a5530" ${S(1.6)}/><circle cx="${x + w * 0.85}" cy="${y + h * 0.5}" r="5" fill="#e0b84a" ${S(1.4)}/>${o && o.label ? `<rect x="${x + w / 2 - 16}" y="${y + 10}" width="32" height="22" rx="4" fill="#e9c66a" ${S(1.6)}/><text x="${x + w / 2}" y="${y + 27}" text-anchor="middle" font-family="Georgia" font-weight="bold" font-size="16" fill="${INK}">${o.label}</text>` : ''}`,
    bed: (x, y, w, h) => `<rect x="${x}" y="${y + h * 0.25}" width="${w}" height="${h * 0.6}" rx="10" fill="#7c1f24" ${S(2.4)}/><rect x="${x + 8}" y="${y + h * 0.18}" width="${w * 0.3}" height="${h * 0.25}" rx="12" fill="#f3ead6" ${S(2)}/><rect x="${x}" y="${y + h * 0.4}" width="${w}" height="${h * 0.45}" rx="8" fill="#9b2c33" ${S(2)}/><path d="M${x + 10} ${y + h * 0.55} H${x + w - 10}" stroke="#c99a3b" stroke-width="3"/>`,
    suitcase: (x, y, w, h, i, o) => `<rect x="${x}" y="${y + h * 0.2}" width="${w}" height="${h * 0.8}" rx="10" fill="${(o && o.color) || '#8a5a2c'}" ${S(2.4)}/><path d="M${x + w * 0.38} ${y + h * 0.2} V${y + h * 0.05} H${x + w * 0.62} V${y + h * 0.2}" fill="none" ${S(3)}/><path d="M${x + w * 0.2} ${y + h * 0.2} V${y + h} M${x + w * 0.8} ${y + h * 0.2} V${y + h}" stroke="#4a2f1c" stroke-width="5"/><rect x="${x + w * 0.42}" y="${y + h * 0.48}" width="${w * 0.16}" height="${h * 0.16}" rx="3" fill="#d9b04a" ${S(1.6)}/>`,
    table: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${Math.min(18, h * 0.3)}" rx="4" fill="#8a5530" ${S(2.2)}/><path d="M${x + 14} ${y + 16} V${y + h} M${x + w - 14} ${y + 16} V${y + h}" ${S(5)}/>`,
    mirror: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="url(#gMirror)" stroke="#c99a3b" stroke-width="7"/><path d="M${x + w * 0.3} ${y + h * 0.2} L${x + w * 0.55} ${y + h * 0.12}" stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/>`,
    coat: (x, y, w, h) => `<path d="M${x + w / 2} ${y + 6} L${x + w * 0.1} ${y + h * 0.3} L${x + w * 0.15} ${y + h} H${x + w * 0.85} L${x + w * 0.9} ${y + h * 0.3}Z" fill="#3c4048" ${S(2.2)}/><ellipse cx="${x + w / 2}" cy="${y + 8}" rx="${w * 0.45}" ry="8" fill="#2a2c33" ${S(2)}/><rect x="${x + w * 0.28}" y="${y - 14}" width="${w * 0.44}" height="20" rx="6" fill="#2a2c33" ${S(2)}/>`,
    paper: (x, y, w, h) => `<g transform="rotate(-8 ${x + w / 2} ${y + h / 2})"><rect x="${x + w * 0.2}" y="${y + h * 0.25}" width="${w * 0.6}" height="${h * 0.5}" fill="#f6ead0" ${S(1.8)}/><path d="M${x + w * 0.3} ${y + h * 0.4} H${x + w * 0.7} M${x + w * 0.3} ${y + h * 0.52} H${x + w * 0.62}" stroke="#7a6a5a" stroke-width="2"/></g>`,
    lamp: (x, y, w, h) => `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${Math.max(w, h)}" fill="url(#gGlow)"/><path d="M${x} ${y + h} Q${x + w / 2} ${y} ${x + w} ${y + h}Z" fill="#fff0c2" ${S(2)}/>`,
    shelf: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#5a3520" ${S(2.2)}/>${[1, 2, 3].map((k) => `<path d="M${x} ${y + h * k / 4} H${x + w}" stroke="${INK}" stroke-width="3"/>`).join('')}`,
    plain: () => ''
  };
  A.room = function (o) {
    const props = (o.props || []).map(([type, r, extra], i) => { const [x, y, w, h] = M(r); return PROP[type](x, y, w, h, i, extra); }).join('');
    return `${A.DEFS}
      <rect width="600" height="660" fill="${o.wall || 'url(#gWall)'}"/>
      <rect width="600" height="64" fill="${o.ceiling || '#efdfb6'}"/><path d="M0 64 H600" stroke="#c99a3b" stroke-width="6"/>
      <rect y="470" width="600" height="190" fill="${o.floor || 'url(#pCarpet2)'}"/><path d="M0 470 H600" stroke="${INK}" stroke-width="3"/>
      ${[100, 300, 500].map((x) => `<circle cx="${x}" cy="40" r="60" fill="url(#gGlow)"/><circle cx="${x}" cy="40" r="11" fill="#fff0c2" ${S(1.6)}/>`).join('')}
      ${props}
      ${o.extra ? o.extra() : ''}`;
  };

  /* Handtasche der Gräfin (über das Raumbild gelegt) */
  A.handbag = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" style="pointer-events:none">
    <ellipse cx="50" cy="66" rx="52" ry="8" fill="#000" opacity=".3"/>
    <path d="M28 20 Q50 -8 72 20" fill="none" stroke="#2a1410" stroke-width="5"/>
    <path d="M6 22 H94 L88 64 H12Z" fill="#5a1626" ${S(2.4)}/><path d="M6 22 Q50 44 94 22" fill="#6e1e30" ${S(2)}/>
    <circle cx="50" cy="34" r="5" fill="#e0b84a" ${S(1.4)}/><path d="M60 50 l8 -12 l3 14" fill="#f3ead6" ${S(1.2)}/></g>`;

  /* ================= Rätselgrafiken Kapitel 2 ================= */

  /* R06: Koffer mit Zahlenschloss */
  A.jewelCase = () => `<svg viewBox="0 0 300 150" xmlns="http://www.w3.org/2000/svg">
    <rect x="30" y="30" width="240" height="110" rx="14" fill="#4b2c19" ${S(2.6)}/>
    <rect x="30" y="30" width="240" height="26" rx="12" fill="#5e3820" ${S(2)}/>
    <path d="M120 30 V12 H180 V30" fill="none" ${S(4)}/>
    <path d="M70 30 V140 M230 30 V140" stroke="#2c180c" stroke-width="7"/>
    <rect x="112" y="64" width="76" height="34" rx="6" fill="#d9b04a" ${S(2)}/>
    ${[0, 1, 2].map((i) => `<rect x="${120 + i * 22}" y="70" width="16" height="22" rx="3" fill="#f6ead0" ${S(1.4)}/><text x="${128 + i * 22}" y="86" text-anchor="middle" font-size="13" font-weight="bold" fill="${INK}">?</text>`).join('')}
    <text x="150" y="128" text-anchor="middle" font-family="Georgia" font-style="italic" font-size="13" fill="#e9c66a">V. Sandoz · Genève</text></svg>`;

  /* R07: Spuren im Lavendelpulver (100 × 120) */
  const powder = (inner) => `<svg viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="120" rx="8" fill="#7c1f24"/><rect width="100" height="120" rx="8" fill="#b9a3d6" fill-opacity=".45"/>${inner}</svg>`;
  const pair = (one) => `<g transform="translate(22 66) rotate(-6)">${one}</g><g transform="translate(56 18) rotate(6)">${one}</g>`;
  A.track = {
    sneaker: () => powder(pair(`<path d="M10 2 C22 0 26 14 24 26 C23 36 22 44 14 46 C6 46 2 38 3 26 C3 14 2 4 10 2Z" fill="#4b1c22"/>${[8, 14, 20, 26, 32, 38].map((y) => `<path d="M6 ${y} H22" stroke="#b9a3d6" stroke-width="2.4"/>`).join('')}`)),
    heel: () => powder(pair(`<path d="M8 2 C18 0 20 10 18 18 C16 24 6 24 4 16 C2 8 3 3 8 2Z" fill="#4b1c22"/><rect x="8" y="36" width="7" height="7" rx="2" fill="#4b1c22"/>`)),
    men: () => powder(pair(`<path d="M10 2 C20 0 23 12 21 22 C20 26 4 26 3 20 C2 10 3 3 10 2Z" fill="#4b1c22"/><path d="M5 31 H20 V44 Q12 48 5 44Z" fill="#4b1c22"/>`)),
    boot: () => powder(pair(`<path d="M10 0 C24 -2 28 14 26 28 C25 40 24 48 14 48 C4 48 0 40 1 28 C1 14 0 2 10 0Z" fill="#4b1c22"/>${[6, 12, 18, 24, 30, 36, 42].map((y) => `<path d="M4 ${y} L13 ${y + 3} L22 ${y}" stroke="#b9a3d6" stroke-width="2" fill="none"/>`).join('')}`)),
    sock: () => powder(pair(`<path d="M10 3 C19 2 21 14 20 24 C19 34 18 42 12 43 C5 43 3 35 4 25 C4 14 3 4 10 3Z" fill="#4b1c22" fill-opacity=".45"/>${[[6, 4], [10, 2], [14, 2], [18, 5]].map(([x, y]) => `<ellipse cx="${x}" cy="${y - 4}" rx="2.4" ry="3" fill="#4b1c22" fill-opacity=".45"/>`).join('')}`))
  };

  /* R08: Zettel des Fremden */
  A.strangerNote = () => `<svg viewBox="0 0 300 120" xmlns="http://www.w3.org/2000/svg">
    <g transform="rotate(-3 150 60)"><rect x="20" y="12" width="260" height="96" fill="#f3ead6" ${S(2)}/>
    <text x="150" y="58" text-anchor="middle" font-family="Courier New, monospace" font-weight="bold" font-size="22" fill="#1d2b4a">JUDHILQ</text>
    <text x="150" y="86" text-anchor="middle" font-family="Courier New, monospace" font-weight="bold" font-size="22" fill="#1d2b4a">EHREDFKWHQ</text>
    <text x="262" y="102" text-anchor="end" font-family="Courier New, monospace" font-size="11" fill="#555">A=D</text></g></svg>`;

  /* R10: Versicherungspolice (300 × 300, Inhalt für das Schiebepuzzle) */
  A.policyDoc = () => `
    <rect width="300" height="300" fill="#f6efdc"/>
    <rect x="8" y="8" width="284" height="284" fill="none" stroke="#1f3a6b" stroke-width="4"/>
    <rect x="14" y="14" width="272" height="272" fill="none" stroke="#c99a3b" stroke-width="1.5"/>
    <path d="M30 70 L55 30 L72 55 L84 40 L110 70Z" fill="#1f3a6b"/><path d="M55 30 L48 42 L56 40 L62 46Z" fill="#fff"/>
    <text x="122" y="48" font-family="Georgia" font-weight="bold" font-size="17" fill="#1f3a6b">FIRNHORN</text>
    <text x="122" y="66" font-family="Georgia" font-size="12" fill="#1f3a6b">Versicherungen · Bern</text>
    <text x="150" y="104" text-anchor="middle" font-family="Georgia" font-weight="bold" font-size="20" fill="${INK}">POLICE Nr. 4711</text>
    <path d="M40 116 H260" stroke="#c99a3b" stroke-width="2"/>
    <text x="40" y="140" font-family="Georgia" font-size="12" fill="${INK}">Versichert: Diamant „Gletscherherz“</text>
    <text x="40" y="160" font-family="Georgia" font-size="12" fill="${INK}">Inhaberin: A. von Tschudenberg</text>
    <text x="40" y="190" font-family="Georgia" font-size="13" fill="${INK}">Summe:</text>
    <text x="96" y="192" font-family="Georgia" font-weight="bold" font-size="20" fill="#b4372f">5 000 000 CHF</text>
    <text x="40" y="214" font-family="Georgia" font-style="italic" font-size="11.5" fill="#5a4a3a">Erhöht vor 3 Wochen (vorher 2 Mio.)</text>
    <path d="M40 252 Q60 236 80 252 T120 248" fill="none" stroke="#1d2b4a" stroke-width="2"/>
    <text x="40" y="270" font-family="Georgia" font-size="10" fill="#5a4a3a">Unterschrift</text>
    <g transform="rotate(-14 240 240)"><circle cx="240" cy="240" r="34" fill="none" stroke="#b4372f" stroke-width="4"/><circle cx="240" cy="240" r="27" fill="none" stroke="#b4372f" stroke-width="1.5"/>
    <text x="240" y="236" text-anchor="middle" font-family="Georgia" font-weight="bold" font-size="11" fill="#b4372f">GEPRÜFT</text><text x="240" y="252" text-anchor="middle" font-family="Georgia" font-size="9" fill="#b4372f">FIRNHORN</text></g>`;

  /* R11: Brief der Bank (300 × 200, für das Schnipsel-Puzzle) */
  A.bankLetter = () => `
    <rect width="300" height="200" fill="#fbf5e6"/>
    <g transform="translate(14 12)"><path d="M0 0 H36 V22 Q36 40 18 48 Q0 40 0 22Z" fill="#7a1f2a" ${S(1.6)}/><path d="M18 8 V38 M8 20 H28" stroke="#e9c66a" stroke-width="4"/></g>
    <text x="60" y="26" font-family="Georgia" font-weight="bold" font-size="15" fill="#7a1f2a">Bank Alpina</text>
    <text x="60" y="42" font-family="Georgia" font-size="10" fill="#5a4a3a">Zürich · seit 1871</text>
    <text x="286" y="26" text-anchor="end" font-family="Georgia" font-size="10" fill="#5a4a3a">12. November</text>
    <text x="20" y="80" font-family="Georgia" font-weight="bold" font-size="20" fill="#b4372f">LETZTE MAHNUNG</text>
    <text x="20" y="104" font-family="Georgia" font-size="11.5" fill="${INK}">Sehr geehrte Frau Gräfin,</text>
    <text x="20" y="122" font-family="Georgia" font-size="11.5" fill="${INK}">Ihre Schulden von 3,2 Millionen Franken</text>
    <text x="20" y="140" font-family="Georgia" font-size="11.5" fill="${INK}">sind bis Ende Monat zu begleichen.</text>
    <text x="20" y="158" font-family="Georgia" font-size="11.5" fill="${INK}">Sonst pfänden wir Ihr Schloss.</text>
    <path d="M200 178 Q215 164 230 178 T262 174" fill="none" stroke="#1d2b4a" stroke-width="2"/>
    <text x="230" y="194" text-anchor="middle" font-family="Georgia" font-size="9" fill="#5a4a3a">Direktion</text>`;

  /* ================= Rätselgrafiken Kapitel 3 ================= */

  /* R12: Rezeptkarte */
  A.recipeCard = () => `<svg viewBox="0 0 300 130" xmlns="http://www.w3.org/2000/svg">
    <g transform="rotate(-2 150 65)"><rect x="20" y="8" width="260" height="114" rx="4" fill="#fbf3dc" ${S(2)}/>
    <path d="M20 34 H280" stroke="#c0392b" stroke-width="1.5"/>${[56, 78, 100].map((y) => `<path d="M30 ${y} H270" stroke="#9cb4d4" stroke-width="1"/>`).join('')}
    <text x="150" y="27" text-anchor="middle" font-family="Georgia" font-weight="bold" font-size="16" fill="${INK}">Fondue moitié-moitié</text>
    <text x="34" y="52" font-family="Georgia" font-style="italic" font-size="14" fill="#1d2b4a">für 4 Personen:</text>
    <text x="34" y="74" font-family="Georgia" font-style="italic" font-size="14" fill="#1d2b4a">600 g Käse, Weisswein, Knoblauch</text>
    <text x="34" y="96" font-family="Georgia" font-style="italic" font-size="14" fill="#1d2b4a">Heute: 10 Personen!!</text>
    <path d="M220 100 q8 -14 16 0 q8 14 16 0" fill="none" stroke="#b4372f" stroke-width="2"/></g></svg>`;

  /* R13: Gewürzregal (500 × 420) mit 8 versteckten Dingen */
  A.spiceRack = function () {
    const r = A.rng(4242);
    const cols = ['#8a5a2c', '#b4862a', '#7a3a1e', '#a0522d', '#6b4a2a', '#c8a06a', '#5a3a22', '#9a6a3a'];
    let jars = '';
    [[40, 128], [40, 228], [40, 328]].forEach(([x0, y]) => {
      for (let x = x0; x < 470; x += 34 + Math.floor(r() * 10)) {
        const h = 46 + Math.floor(r() * 30), w = 26 + Math.floor(r() * 8), c = cols[Math.floor(r() * cols.length)];
        jars += `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" rx="5" fill="#e8dcc0" fill-opacity=".35" ${S(1.6)}/><rect x="${x + 2}" y="${y - h * 0.75}" width="${w - 4}" height="${h * 0.75 - 2}" rx="3" fill="${c}"/><rect x="${x - 1}" y="${y - h - 6}" width="${w + 2}" height="8" rx="2" fill="#b07a2a" ${S(1.2)}/><rect x="${x + 4}" y="${y - h * 0.55}" width="${w - 8}" height="12" fill="#f3ead6" opacity=".85"/>`;
      }
    });
    return `<svg viewBox="0 0 500 420" xmlns="http://www.w3.org/2000/svg">
      <rect width="500" height="420" fill="#6e3f1e"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${i * 64}" y="0" width="62" height="420" fill="#7a4824" opacity="${i % 2 ? .5 : .2}"/>`).join('')}
      <path d="M0 18 H500" stroke="#c99a3b" stroke-width="5"/>
      ${[52, 120, 190, 300, 420].map((x) => `<path d="M${x} 18 V36" ${S(2)}/><circle cx="${x}" cy="38" r="3" fill="#c99a3b"/>`).join('')}
      ${[130, 230, 330].map((y) => `<rect x="0" y="${y}" width="500" height="14" fill="#5a3520" ${S(2)}/>`).join('')}
      ${jars}
      <!-- Schneebesen (oben links) -->
      <g transform="translate(52 38)"><path d="M0 0 V22" ${S(3)}/><path d="M0 22 C-14 40 -10 66 0 70 C10 66 14 40 0 22 M0 22 C-6 40 -5 62 0 70 C5 62 6 40 0 22" fill="none" stroke="#9aa3ab" stroke-width="2"/></g>
      <!-- Knoblauch (oben) -->
      <g transform="translate(300 40)"><path d="M0 0 V10" ${S(1.6)}/><path d="M0 10 C-14 14 -14 34 0 36 C14 34 14 14 0 10Z" fill="#efe6d2" ${S(1.6)}/><path d="M0 12 V34 M-6 14 Q-8 26 -4 35 M6 14 Q8 26 4 35" stroke="#c8b898" stroke-width="1"/></g>
      <!-- Pfeffermühle -->
      <g transform="translate(112 252)"><rect x="-9" y="0" width="18" height="40" rx="7" fill="#3a2a20" ${S(1.6)}/><circle cx="0" cy="-4" r="5" fill="#3a2a20" ${S(1.4)}/><path d="M-9 14 H9" stroke="#c99a3b" stroke-width="2"/></g>
      <!-- Zimtstange -->
      <g transform="translate(386 118) rotate(-16)"><rect x="-26" y="-5" width="52" height="10" rx="5" fill="#8a4a24" ${S(1.4)}/><path d="M-22 0 H22" stroke="#6a3418" stroke-width="1.5"/></g>
      <!-- Muskatnuss -->
      <g transform="translate(300 220)"><ellipse rx="10" ry="8" fill="#7a4a2a" ${S(1.4)}/><path d="M-6 -3 Q0 2 6 -3 M-5 3 Q0 6 5 3" stroke="#5a3418" stroke-width="1.2" fill="none"/></g>
      <!-- Zuckerdose -->
      <g transform="translate(196 304)"><path d="M-20 0 H20 L16 24 H-16Z" fill="#f3f0e6" ${S(1.6)}/><ellipse cx="0" cy="0" rx="21" ry="5" fill="#fff" ${S(1.4)}/><circle cx="0" cy="-6" r="4" fill="#e0b84a" ${S(1.2)}/><path d="M-20 6 q-8 4 0 10 M20 6 q8 4 0 10" fill="none" ${S(1.4)}/></g>
      <!-- Lupe des Juweliers -->
      <g transform="translate(66 396) rotate(-30)"><circle r="14" fill="#cfe6ee" fill-opacity=".7" stroke="#c99a3b" stroke-width="4"/><rect x="13" y="-3" width="22" height="6" rx="3" fill="#3a2a20"/></g>
      <!-- Notizheft hinter dem Mehlsack -->
      <g transform="translate(452 318) rotate(12)"><rect x="-16" y="-20" width="32" height="40" rx="2" fill="#1f5a7a" ${S(1.6)}/><path d="M-12 -20 V20" stroke="#e9c66a" stroke-width="2"/><path d="M-6 -10 H10 M-6 -4 H8" stroke="#cfe6ee" stroke-width="1.5"/></g>
      <!-- Mehlsack -->
      <path d="M352 420 Q340 360 372 336 Q392 322 402 336 Q420 322 444 340 Q478 366 470 420Z" fill="#d8c8a0" ${S(2)}/><path d="M372 336 Q388 350 402 336" fill="none" ${S(1.6)}/><text x="412" y="392" text-anchor="middle" font-family="Georgia" font-weight="bold" font-size="18" fill="#8a6a3a">MEHL</text>
    </svg>`;
  };

  /* R14: Koffer für das Schiebe-Rätsel */
  A.trunkPiece = (p, w, h) => {
    const c = p.target ? '#b4862a' : ['#6b3e22', '#3e4a3a', '#7a2a24', '#4b2c19', '#5a4a3a'][p.id.length % 5 + (p.x + p.y) % 2];
    return `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="8" fill="${c}" ${S(2.4)}/>
      <rect x="9" y="9" width="${w - 18}" height="${h - 18}" rx="5" fill="none" stroke="#e9c66a" stroke-opacity=".5" stroke-width="2"/>
      ${p.dir === 'h' ? `<path d="M${w / 2 - 12} 3 v-0 M${w * 0.25} 3 V${h - 3} M${w * 0.75} 3 V${h - 3}" stroke="#2c180c" stroke-width="4"/>` : `<path d="M3 ${h * 0.25} H${w - 3} M3 ${h * 0.75} H${w - 3}" stroke="#2c180c" stroke-width="4"/>`}
      ${p.target ? `<text x="${w / 2}" y="${h / 2 + 6}" text-anchor="middle" font-family="Georgia" font-weight="bold" font-size="17" fill="#fff3d6" stroke="${INK}" stroke-width=".6">Truhe</text>` : `<rect x="${w / 2 - 6}" y="${h / 2 - 5}" width="12" height="10" rx="2" fill="#d9b04a" ${S(1.2)}/>`}`;
  };

  /* R15: Sicherungskasten (Kopf über dem Schalträtsel) */
  A.fuseBox = () => `<svg viewBox="0 0 300 50" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="6" width="280" height="38" rx="6" fill="#3a3a40" ${S(2)}/>
    <text x="150" y="31" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-weight="bold" font-size="15" fill="#e9c66a">NOTBELEUCHTUNG · SCHLAFWAGEN</text></svg>`;

  /* R16: Koffer im Netz (Farbe je nach Auswahl) */
  const COL = { rot: '#b4372f', braun: '#7a4a24', gruen: '#3e7a4a', grau: '#7d8288' };
  A.netCase = (vals) => {
    const c = vals.farbe ? COL[vals.farbe.id] : '#d8ccb0';
    return `<svg viewBox="0 0 100 80" xmlns="http://www.w3.org/2000/svg"><path d="M10 10 H90" stroke="#8a6a3a" stroke-width="2" stroke-dasharray="4 3"/>
      <rect x="14" y="22" width="72" height="50" rx="8" fill="${c}" ${S(2.2)}/><path d="M40 22 V14 H60 V22" fill="none" ${S(3)}/>
      ${vals.farbe ? '' : '<text x="50" y="54" text-anchor="middle" font-size="22" font-weight="bold" fill="#8a7a60">?</text>'}
      ${vals.besitzer ? `<rect x="24" y="44" width="52" height="16" rx="3" fill="#f6ead0" ${S(1.2)}/>` : ''}</svg>`;
  };

  /* ================= Rätselgrafiken Kapitel 4 ================= */

  /* R18: Fahrtenschreiber-Streifen */
  A.tachoStrip = () => `<svg viewBox="0 0 300 110" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="6" width="288" height="98" rx="6" fill="#f3ead6" ${S(2)}/>
    ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${20 + i * 43} 14 V86" stroke="#c9b48a" stroke-width="1"/>${i ? '' : `<text x="${20 + i * 43}" y="98" text-anchor="middle" font-size="9" fill="#5a4a3a">23:44</text>`}`).join('')}
    <text x="260" y="98" text-anchor="middle" font-size="9" fill="#5a4a3a">1 Strich = 1 min</text>
    <text x="12" y="26" font-size="9" fill="#5a4a3a">60</text><text x="12" y="70" font-size="9" fill="#5a4a3a">20</text>
    <path d="M20 26 H149" stroke="#b4372f" stroke-width="3"/><path d="M149 26 V70" stroke="#b4372f" stroke-width="2" stroke-dasharray="3 3"/>
    <path d="M149 70 H200" stroke="#b4372f" stroke-width="3"/><text x="230" y="60" text-anchor="middle" font-size="22" font-weight="bold" fill="#b4372f">?</text>
    <text x="84" y="44" text-anchor="middle" font-size="10" fill="#1d2b4a">3 km Tunnel</text><text x="176" y="84" text-anchor="middle" font-size="10" fill="#1d2b4a">1 km Firnloch</text></svg>`;

  /* R19: Manometer */
  A.gauges = () => `<svg viewBox="0 0 300 100" xmlns="http://www.w3.org/2000/svg">
    ${[2, 6, 12, 20, 30, '?'].map((v, i) => `<g transform="translate(${28 + i * 49} 50)"><circle r="22" fill="#f3ead6" stroke="#c99a3b" stroke-width="4"/><circle r="25" fill="none" ${S(1.6)}/>
      ${v === '?' ? '<text y="8" text-anchor="middle" font-size="22" font-weight="bold" fill="#b4372f">?</text>' : `<path d="M0 0 L${(Math.sin((v / 50 * 270 - 135) * Math.PI / 180) * 16).toFixed(1)} ${(-Math.cos((v / 50 * 270 - 135) * Math.PI / 180) * 16).toFixed(1)}" stroke="#b4372f" stroke-width="2.4" stroke-linecap="round"/><text y="17" text-anchor="middle" font-size="10" font-weight="bold" fill="${INK}">${v}</text>`}</g>`).join('')}</svg>`;

  /* R20: Morsetabelle */
  const MORSE = { A: '•–', B: '–•••', C: '–•–•', D: '–••', E: '•', F: '••–•', G: '––•', H: '••••', I: '••', J: '•–––', K: '–•–', L: '•–••', M: '––', N: '–•', O: '–––', P: '•––•', Q: '––•–', R: '•–•', S: '•••', T: '–', U: '••–', V: '•••–', W: '•––', X: '–••–', Y: '–•––', Z: '––••' };
  A.MORSE = MORSE;
  A.morseTable = () => `<div class="morse-table">${Object.keys(MORSE).map((k) => `<span><b>${k}</b> ${MORSE[k]}</span>`).join('')}</div>`;

  /* R21: Diamant unter der Lupe (zwei Fassungen mit Unterschieden) */
  A.diamond = function (copy) {
    const facets = [
      'M150 30 L105 70 L150 70Z', 'M150 30 L195 70 L150 70Z', 'M105 70 L60 70 L95 45Z', 'M195 70 L240 70 L205 45Z',
      'M95 45 L150 30 L105 70Z', 'M205 45 L150 30 L195 70Z'
    ];
    return `<svg viewBox="0 0 300 220" xmlns="http://www.w3.org/2000/svg">
      <rect width="300" height="220" fill="#1d2440"/>
      <circle cx="150" cy="110" r="104" fill="#25305a" stroke="#c99a3b" stroke-width="6"/>
      <path d="M60 70 L95 45 L150 30 L205 45 L240 70 L150 190Z" fill="#cfe9f5" ${S(2)}/>
      ${facets.map((d, i) => `<path d="${d}" fill="${i % 2 ? '#e8f6fb' : '#b8dceb'}" stroke="#3a4a6a" stroke-width="1.2"/>`).join('')}
      <path d="M60 70 L150 190 L105 70 M240 70 L150 190 L195 70 M150 70 L150 190" fill="none" stroke="#3a4a6a" stroke-width="1.2"/>
      ${copy ? '<path d="M105 70 L150 130" fill="none" stroke="#3a4a6a" stroke-width="1.2"/>' : '<path d="M105 70 L150 130 L195 70" fill="none" stroke="#3a4a6a" stroke-width="1.2"/>'}
      ${copy ? '' : '<g transform="translate(150 158)" stroke="#5a6a8a" stroke-width="1.4"><path d="M-5 0 H5 M-2.5 -4.3 L2.5 4.3 M2.5 -4.3 L-2.5 4.3"/></g>'}
      ${copy ? '<circle cx="128" cy="112" r="4" fill="#9fb8c8"/>' : ''}
      <path d="M215 56 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z" fill="#fff" opacity="${copy ? 0 : 1}"/>
      <text x="150" y="208" text-anchor="middle" font-family="Georgia" font-style="italic" font-size="11" fill="#e9c66a">${copy ? 'V.S. Genève' : 'A.I. Brienz'}</text>
      <path d="M60 70 L240 70" stroke="#3a4a6a" stroke-width="1.2"/>
      ${copy ? '<path d="M198 150 l12 -4" stroke="#fff" stroke-width="2"/>' : ''}
    </svg>`;
  };

  /* R22: Kohlebrocken und die eingewickelte Glühbirne */
  A.coalPiece = (p, w, h) => {
    if (p.target) return `<rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="14" fill="#d8ccb0" ${S(2.2)}/><path d="M${w / 2} 20 a14 14 0 0 0 -8 25 V${h / 2 + 12} H${w / 2 + 8} V45 A14 14 0 0 0 ${w / 2} 20Z" fill="#fff3c0" ${S(1.6)}/><path d="M${w / 2 - 6} ${h / 2 + 20} H${w / 2 + 6}" ${S(2)}/><path d="M10 ${h - 30} l12 -10 l8 12" stroke="#a89878" stroke-width="2" fill="none"/>`;
    const r = A.rng(p.x * 31 + p.y * 7 + p.len * 3 + (p.dir === 'h' ? 1 : 2));
    const pts = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      const k = 1.18 - r() * 0.12; // fast eckig füllen
      pts.push(`${Math.max(4, Math.min(w - 4, w / 2 + Math.cos(a) * (w / 2) * k)).toFixed(1)},${Math.max(4, Math.min(h - 4, h / 2 + Math.sin(a) * (h / 2) * k)).toFixed(1)}`);
    }
    return `<polygon points="${pts.join(' ')}" fill="#26262a" stroke="#0d0d10" stroke-width="2.4"/><path d="M${w * 0.3} ${h * 0.3} l10 -4" stroke="#6a6a74" stroke-width="3" stroke-linecap="round"/>`;
  };

  /* ================= Rätselgrafiken Kapitel 5 ================= */

  /* R24: Tastenfeld im Spiegel (gespiegelt dargestellt, mit leuchtenden Tasten) */
  A.mirrorKeypad = () => {
    const keys = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['', '0', '']];
    // Im Spiegel aufleuchtende Tasten (x, y) mit Reihenfolge: oben links, Mitte, unten rechts, oben rechts. Die Ziffern erkennt man im Spiegel nicht.
    const lit = { '0,0': 1, '1,1': 2, '2,2': 3, '2,0': 4 };
    let s = '';
    keys.forEach((row, y) => row.forEach((k, x) => {
      if (!k) return;
      const L = lit[`${x},${y}`];
      s += `<g transform="translate(${86 + x * 54} ${38 + y * 44})"><rect x="-22" y="-17" width="44" height="34" rx="6" fill="${L ? '#ffe27a' : '#cfd6dc'}" ${S(1.6)}/>
        ${L ? `<text y="7" text-anchor="middle" font-size="18" font-weight="bold" fill="#b4372f">${L}.</text>` : ''}</g>`;
    }));
    return `<svg viewBox="0 0 280 230" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="6" width="260" height="218" rx="100" fill="url(#gMirror)" stroke="#c99a3b" stroke-width="8"/>${s}
      <text x="140" y="222" text-anchor="middle" font-size="10" font-style="italic" fill="${INK}">So sah man es im Spiegel (Zahlen = Reihenfolge)</text></svg>`;
  };

  /* R25: Blatt vom Notizblock und Durchdruck */
  A.notePaper = () => `<rect width="300" height="200" fill="#f6efdc"/>${[40, 70, 100, 130, 160].map((y) => `<path d="M10 ${y} H290" stroke="#b8cce4" stroke-width="1"/>`).join('')}<path d="M40 0 V200" stroke="#e8a0a0" stroke-width="1.2"/>
    <text x="270" y="22" text-anchor="end" font-family="Georgia" font-size="9" fill="#9a8a7a">Alpen-Express · Speisewagen</text>`;
  A.noteText = (c) => `<g transform="rotate(-12 150 100)" font-family="Georgia, serif" font-style="italic" font-weight="bold" fill="${c}"><text x="70" y="96" font-size="44">3571</text><text x="70" y="146" font-size="28">Firnloch 23:47</text></g>`;
  /* Messpunkte entlang der Schrift (für die Fortschrittsanzeige beim Rubbeln) */
  A.noteSamples = () => {
    const pts = [];
    const rot = (x, y) => { const a = -12 * Math.PI / 180, dx = x - 150, dy = y - 100; return [150 + dx * Math.cos(a) - dy * Math.sin(a), 100 + dx * Math.sin(a) + dy * Math.cos(a)]; };
    for (let x = 76; x <= 170; x += 14) pts.push(rot(x, 82));
    for (let x = 74; x <= 250; x += 16) pts.push(rot(x, 137));
    return pts.map(([x, y]) => [Math.round(x), Math.round(y)]);
  };

  /* R26: Tabletts an der Barkante */
  A.trays = () => `<svg viewBox="0 0 300 150" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="300" height="150" fill="#f6efdc"/>
    <rect x="10" y="20" width="170" height="120" fill="#7a4a24" ${S(2)}/><path d="M180 20 V140" stroke="#c99a3b" stroke-width="4"/>
    ${[[6, 'A'], [9, 'B'], [12, 'C'], [16, 'D']].map(([o, l], i) => `<g transform="translate(0 ${28 + i * 28})"><rect x="${180 + o * 3 - 120}" y="0" width="120" height="18" rx="4" fill="#c9ced4" ${S(1.6)}/>
      <text x="${180 + o * 3 - 110}" y="13" font-size="11" font-weight="bold" fill="${INK}">${l}</text><text x="${180 + o * 3 + 8}" y="13" font-size="11" fill="#b4372f">${o} cm</text></g>`).join('')}
    <text x="95" y="14" text-anchor="middle" font-size="10" fill="${INK}">Bar</text><text x="240" y="14" text-anchor="middle" font-size="10" fill="${INK}">Überhang</text></svg>`;

  /* R27: Stoffproben unter der Lupe */
  A.crystal = (shape, color, rim) => {
    const r = A.rng(shape.length * 13 + color.length * 7 + (rim ? 3 : 0));
    let s = '';
    for (let i = 0; i < 7; i++) {
      const x = 18 + r() * 64, y = 18 + r() * 64, k = 5 + r() * 4;
      const d = shape === 'hex' ? `M${x - k} ${y} L${x - k / 2} ${y - k * .87} L${x + k / 2} ${y - k * .87} L${x + k} ${y} L${x + k / 2} ${y + k * .87} L${x - k / 2} ${y + k * .87}Z`
        : shape === 'round' ? `M${x - k} ${y} a${k} ${k} 0 1 0 ${2 * k} 0 a${k} ${k} 0 1 0 ${-2 * k} 0`
          : `M${x} ${y - k} L${x + k} ${y + k * .8} L${x - k} ${y + k * .8}Z`;
      s += `<path d="${d}" fill="${color}" stroke="${rim ? '#f3eaff' : '#2a1a3a'}" stroke-width="${rim ? 2 : 1}"/>`;
    }
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="46" fill="#e8e0d0" stroke="#c99a3b" stroke-width="5"/>
      <path d="M10 30 Q50 20 90 34 M10 50 Q50 40 90 54 M10 70 Q50 60 90 74" stroke="#cfc4b0" stroke-width="3" fill="none"/>${s}</svg>`;
  };

  /* R28: Eiswürfel im Kühler */
  A.iceCubes = () => `<svg viewBox="0 0 300 150" xmlns="http://www.w3.org/2000/svg">
    <path d="M40 20 H260 L245 140 H55Z" fill="#c9ced4" ${S(2.4)}/><path d="M50 40 H250 L238 132 H62Z" fill="#9fd0e8" fill-opacity=".7"/>
    ${[[80, 46], [150, 44], [205, 48]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-16" y="-14" width="32" height="28" rx="5" fill="#eaf7fc" stroke="#6a9ab0" stroke-width="2"/></g>`).join('')}
    <g transform="translate(130 112)"><rect x="-16" y="-14" width="32" height="28" rx="5" fill="#eaf7fc" stroke="#6a9ab0" stroke-width="2"/><text y="5" text-anchor="middle" font-size="14" font-weight="bold" fill="#3a6a80">?</text></g>
    <path d="M50 40 Q100 34 150 40 T250 40" fill="none" stroke="#fff" stroke-width="2"/></svg>`;

  /* Kleine Gegenstände, die über das Raumbild gelegt werden */
  A.notePadSmall = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(-8)" style="pointer-events:none"><rect x="0" y="0" width="70" height="50" rx="3" fill="#f6efdc" ${S(2)}/><rect x="0" y="0" width="70" height="9" fill="#b4372f" ${S(1.6)}/><path d="M8 22 H60 M8 32 H52" stroke="#b8cce4" stroke-width="1.5"/><path d="M58 40 l22 -20" stroke="#e0b84a" stroke-width="5" stroke-linecap="round"/></g>`;
  A.sampleBox = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" style="pointer-events:none">${[0, 1, 2].map((i) => `<g transform="translate(${i * 30} 0)"><rect x="0" y="0" width="26" height="34" rx="3" fill="#e8f0f4" fill-opacity=".85" ${S(1.6)}/><path d="M4 22 q9 -8 18 0" stroke="#8a5ac8" stroke-width="3" fill="none"/></g>`).join('')}</g>`;

  /* R29: Medaillon */
  A.medallion = () => `<svg viewBox="0 0 300 120" xmlns="http://www.w3.org/2000/svg">
    <circle cx="60" cy="60" r="44" fill="#d9b04a" ${S(2.4)}/><circle cx="60" cy="60" r="34" fill="#e9c66a" stroke="#a7791c" stroke-width="2"/>
    <path d="M60 16 V6" ${S(2)}/><circle cx="60" cy="4" r="4" fill="none" ${S(1.6)}/>
    <text x="60" y="56" text-anchor="middle" font-family="Georgia" font-style="italic" font-size="9" fill="#5a3a12">Für meine</text><text x="60" y="68" text-anchor="middle" font-family="Georgia" font-style="italic" font-size="9" fill="#5a3a12">Enkelin</text>
    <g transform="rotate(4 200 60)"><rect x="120" y="22" width="160" height="76" fill="#f3ead6" ${S(1.8)}/>
    <text x="200" y="48" text-anchor="middle" font-family="Georgia" font-size="11" fill="#5a4a3a">„A. I., Goldschmied, Brienz“</text>
    <text x="200" y="74" text-anchor="middle" font-family="Courier New, monospace" font-weight="bold" font-size="13" fill="#1d2b4a">Schlüssel = ?</text></g></svg>`;

  /* Bonusrätsel B3: Art-déco-Reiseplakat (300 × 300) */
  A.poster = () => {
    const rays = Array.from({ length: 13 }, (_, i) => {
      const a = (-90 - 72 + i * 12) * Math.PI / 180;
      return `<path d="M150 150 L${(150 + Math.cos(a) * 260).toFixed(0)} ${(150 + Math.sin(a) * 260).toFixed(0)}" stroke="#f6d27a" stroke-opacity="${i % 2 ? 0.18 : 0.32}" stroke-width="14"/>`;
    }).join('');
    const cars = [0, 1, 2].map((i) => `<rect x="${44 + i * 54}" y="196" width="50" height="22" rx="4" fill="#1f3a6b" ${S(1.6)}/>${[0, 1, 2].map((j) => `<rect x="${50 + i * 54 + j * 14}" y="201" width="9" height="8" rx="1" fill="#ffd979"/>`).join('')}`).join('');
    return `<rect width="300" height="300" fill="#e9b25a"/>
      <rect width="300" height="160" fill="#2c3e6e"/>${rays}
      <circle cx="150" cy="150" r="38" fill="#f6e3a8"/>
      <path d="M0 175 L50 110 L80 140 L120 80 L160 135 L200 95 L240 140 L270 115 L300 150 V200 H0Z" fill="#8fa3c8" ${S(1.8)}/>
      <path d="M120 80 L106 98 L118 96 L128 104 L134 92Z M200 95 L188 110 L200 108 L210 114Z" fill="#fff"/>
      <rect y="180" width="300" height="120" fill="#7a2232"/>
      <path d="M20 222 H290" stroke="#c99a3b" stroke-width="4"/>
      ${[40, 80, 120, 160, 200, 240].map((x) => `<path d="M${x} 222 v18 a16 16 0 0 0 32 0 v-18" fill="none" stroke="#c99a3b" stroke-width="3"/>`).join('')}
      ${cars}<rect x="206" y="190" width="18" height="28" rx="3" fill="#7a2232" ${S(1.6)}/><rect x="222" y="200" width="40" height="18" rx="8" fill="#2b2b2b" ${S(1.6)}/><rect x="248" y="186" width="8" height="14" fill="#2b2b2b"/>
      <circle cx="252" cy="178" r="7" fill="#eef1f5"/><circle cx="262" cy="168" r="9" fill="#eef1f5" fill-opacity=".8"/>
      <rect x="18" y="14" width="264" height="44" fill="#7a2232" stroke="#c99a3b" stroke-width="3"/>
      <text x="150" y="45" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="26" letter-spacing="3" fill="#f6d27a">ALPEN-EXPRESS</text>
      <text x="150" y="268" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="17" fill="#f6e3a8">Chur · Albula · St. Moritz</text>
      <rect x="4" y="4" width="292" height="292" fill="none" stroke="#c99a3b" stroke-width="6"/>`;
  };
})();
;
/* Alpen-Express – Kapitel 1 „Licht aus im Tunnel“
   Inhalt (Dialoge, Rätsel, Hinweise) getrennt vom Code.
   Dialogzeilen: [Figur, Text] oder [Figur, Text, Pose]. */

AE.DATA.chapters = AE.DATA.chapters || {};
AE.DATA.scenes = AE.DATA.scenes || {};
AE.DATA.puzzles = AE.DATA.puzzles || {};
AE.DATA.clues = AE.DATA.clues || {};
AE.DATA.questions = AE.DATA.questions || [];
AE.DATA.facts = AE.DATA.facts || [];

/* ================= KAPITEL ================= */
AE.DATA.chapters[1] = {
  nr: 1,
  title: 'Licht aus im Tunnel',
  puzzles: ['R01', 'R02', 'R03', 'R04', 'R05'],
  startScene: 'speisewagen',
  wagons: {
    speise: { scene: 'speisewagen', open: () => true },
    schlaf: { scene: 'abteil4', open: () => AE.solved('R01'), locked: 'Erst mal die Uhr im Speisewagen ansehen, dann gehen wir zum Tatort.' }
  },
  lockedText: 'Dieser Wagen ist noch verschlossen. Da kommen wir später hin.',
  tutorial: [
    ['michael', 'So, Melanie. Licht wieder an, Diamant weg, alle durcheinander. Typischer Freitagabend.'],
    ['melanie', 'Der Zug hält erst am Ziel, Michael. Also ist der Dieb noch hier an Bord. Fangen wir an.'],
    ['michael', 'Kurze Einführung für dich: Oben siehst du den Zugplan. Tipp auf einen Wagen, um hinzugehen. Graue Wagen mit Schloss sind noch zu.'],
    ['michael', 'In der Szene kannst du Personen und Dinge antippen. Ein rotes Ausrufezeichen heisst: Da gibt es etwas Neues.'],
    ['michael', 'Und halt die Augen offen: Irgendwo glänzt immer eine Münze. Mit Münzen kaufst du Hinweise, wenn ein Rätsel klemmt.'],
    ['michael', 'Alles Wichtige landet im Notizbuch, oben beim roten Buch: Hinweise, Verdächtige und offene Fragen.'],
    ['melanie', 'Schau dir zuerst die Wanduhr über der Tür an. Sie ist stehengeblieben, als der Strom ausfiel.']
  ],
  objective: function () {
    if (!AE.solved('R01')) return ['Sieh dir die stehengebliebene Wanduhr über der Tür an.'];
    const list = [];
    if (!AE.solved('R02')) list.push('Untersuche den Tresor im Abteil der Gräfin (Schlafwagen).');
    if (!AE.solved('R03')) list.push('Frag den Schaffner nach seiner Passagierliste.');
    if (!AE.solved('R04')) list.push('Unter der Sitzbank im Speisewagen glitzert etwas.');
    if (list.length) return list;
    if (!AE.solved('R05')) return ['Wem gehört der Schlüsselbund auf der Bar?'];
    return ['Kapitel 1 ist gelöst!'];
  }
};

/* ================= SZENEN ================= */
AE.DATA.scenes.speisewagen = {
  wagon: 'speise',
  title: 'Speisewagen',
  art: () => AE.Art.sceneSpeisewagen(),
  ext: { top: '#efdfb6', bottom: 'url(#pCarpet)', art: () => AE.Art.ceilingSpeisewagen() },
  /* Gemaltes Bild (1536 × 1024): Tippflächen [x, y, Breite, Höhe] in Zeichenreihenfolge (spätere liegen oben),
     Münzen [x, y], Figuren: Mitte x, Oberkante y, Grösse s, unten abgeschnitten bei clip oder ausgeblendet (fade) */
  bild: {
    name: 'speisewagen',
    focusX: 820,
    overlay: () => AE.Art.clockHands(833, 213, 44, 11, 57),
    chars: [
      { id: 'schaffner', x: 1075, y: 318, s: 1.6, clip: 540 },
      { id: 'kellnerin', x: 1432, y: 345, s: 1.65, clip: 562 },
      { id: 'graefin', x: 690, y: 450, s: 1.9, clip: 712 }
    ],
    coins: { c_sw_sill: [398, 548], c_sw_bar: [1075, 905], c_sw_shelf: [1262, 288] },
    spots: {
      bank: [0, 800, 560, 224],
      fenster: [140, 185, 280, 250],
      tuer: [752, 285, 180, 460],
      uhr: [770, 150, 126, 126],
      graefin: [578, 452, 224, 262],
      kuehler: [455, 560, 128, 180],
      schaffner: [982, 320, 186, 220],
      lotte: [1336, 352, 196, 210],
      schluessel: [1290, 570, 170, 90]
    }
  },
  coins: [
    { id: 'c_sw_sill', x: 238, y: 295 },
    { id: 'c_sw_bar', x: 432, y: 548 },
    { id: 'c_sw_shelf', x: 584, y: 214 }
  ],
  hotspots: [
    {
      id: 'uhr', x: 288, y: 56, w: 74, h: 70,
      mark: () => !AE.solved('R01'),
      tap: async (G) => {
        if (AE.solved('R01')) {
          await G.say([['melanie', 'Die Uhr zeigt immer noch 23:57. Das Licht ging also um 23:47 aus.']]);
          return;
        }
        await G.say([
          ['kellnerin', 'Die Uhr ist stehengeblieben, als der Strom weg war. Aber Vorsicht: Die geht seit Wochen 10 Minuten vor.'],
          ['michael', 'Ein Rätsel! Mein erstes heute. Na ja … mein erstes überhaupt heute.']
        ]);
        if (G.once('tip_hints')) {
          await G.say([
            ['michael', 'Kleiner Tipp: Unten im Rätsel gibt es drei Hinweis-Knöpfe. Der erste ist von mir, die anderen zwei sind Melanies „Brillenblick“.'],
            ['michael', 'Hinweise kosten normalerweise eine Münze. Bei diesem ersten Rätsel ist mein Hinweis gratis. Und ein Fehlversuch kostet nur ein paar Punkte.']
          ]);
        }
        G.puzzle('R01');
      }
    },
    {
      id: 'graefin', x: 100, y: 236, w: 132, h: 160,
      mark: () => AE.solved('R01') && !AE.flag('talk_graefin1'),
      tap: async (G) => {
        if (!AE.solved('R01')) {
          await G.say([
            ['graefin', 'Mein Gletscherherz! Das wertvollste Juwel der Schweiz! Und Sie stehen da und starren in die Luft?'],
            ['melanie', 'Wir fangen bei der Uhr an, Frau Gräfin. Die Zeit ist unser erster Zeuge.']
          ]);
        } else if (!AE.flag('talk_graefin1')) {
          await G.say([
            ['graefin', 'Ich sass hier, an meinem Tisch, als es dunkel wurde. Lotte hatte mir eben Champagner eingeschenkt.'],
            ['graefin', 'Und kaum war das Licht wieder an, schenkte sie gleich nach. Wenigstens auf das Personal ist Verlass.'],
            ['melanie', 'Und der Diamant?'],
            ['graefin', 'Nach dem Essen habe ich ihn in den Tresor in meinem Abteil gelegt. Nummer 4. Den Code kenne nur ich!'],
            ['michael', 'Sagt sie. Das sagen alle.']
          ]);
          G.setFlag('talk_graefin1');
        } else if (AE.solved('R02') && !AE.flag('talk_graefin2')) {
          await G.say([
            ['graefin', 'Kein Aufbruch? Das heisst, jemand kennt meinen Code? Unmöglich! Ich habe ihn niemandem verraten!'],
            ['melanie', 'Manchmal verrät man etwas, ohne es zu merken.']
          ]);
          G.setFlag('talk_graefin2');
        } else {
          await G.say([
            ['graefin', 'Finden Sie mein Gletscherherz! Sonst lasse ich diesen Zug anhalten!'],
            ['michael', 'Der Zug hält erst am Ziel, Frau Gräfin. Hat der Lokführer ganz klar gesagt. Zweimal.']
          ]);
        }
      }
    },
    {
      id: 'lotte', x: 446, y: 236, w: 120, h: 140,
      mark: () => AE.solved('R01') && !AE.flag('talk_lotte1'),
      tap: async (G) => {
        if (!AE.solved('R01')) {
          await G.say([['kellnerin', 'Schauen Sie sich mal die Uhr über der Tür an. Die ist genau beim Stromausfall stehengeblieben.']]);
        } else if (!AE.flag('talk_lotte1')) {
          await G.say([
            ['kellnerin', 'Ich stand die ganze Zeit hier hinter der Bar. Plötzlich war es stockdunkel …'],
            ['kellnerin', '… und dann ist mir auch noch ein Tablett mit sechs Gläsern heruntergefallen. Gaston in der Küche hat geflucht wie ein Bergführer.'],
            ['michael', 'Sechs Gläser? Autsch.'],
            ['kellnerin', 'Das zieht man mir bestimmt vom Lohn ab. Und dabei spare ich doch für mein eigenes kleines Café.']
          ]);
          G.setFlag('talk_lotte1');
        } else {
          await G.say([['kellnerin', 'Möchten Sie etwas Warmes trinken? Geht aufs Haus. Heute Nacht kann das jeder brauchen.']]);
        }
      }
    },
    {
      id: 'schaffner', x: 272, y: 222, w: 110, h: 250,
      mark: () => AE.solved('R01') && !AE.solved('R03'),
      tap: async (G) => {
        if (!AE.flag('talk_schaffner1')) {
          await G.say([
            ['schaffner', 'Wäfler, Zugschaffner, seit 22 Jahren auf dieser Strecke. So etwas ist mir noch nie passiert!'],
            ['melanie', 'Wo waren Sie während des Stromausfalls, Herr Wäfler?'],
            ['schaffner', 'Auf meinem Posten. Im Schlafwagen-Gang. Wie immer!'],
            ['michael', '(leise) Für einen, der auf dem Posten war, sieht er ziemlich verschlafen aus.']
          ]);
          G.setFlag('talk_schaffner1');
          if (!AE.solved('R01')) return;
        }
        if (!AE.solved('R01')) {
          await G.say([['schaffner', 'Fragen Sie, was Sie wollen. Aber schauen Sie zuerst auf die Uhr, da steht die Tatzeit!']]);
        } else if (!AE.solved('R03')) {
          await G.say([
            ['melanie', 'Wer wohnt eigentlich wo im Schlafwagen?'],
            ['schaffner', 'Das steht auf meiner Passagierliste. Hier. Sie hat leider … etwas Kaffee abbekommen.'],
            ['michael', 'Etwas? Die Liste ist ein Kaffee mit etwas Papier drin.']
          ]);
          G.puzzle('R03');
        } else if (AE.solved('R04') && !AE.flag('talk_schaffner_knopf')) {
          await G.say([
            ['melanie', 'Herr Wäfler, fehlt Ihnen zufällig ein Knopf?'],
            ['schaffner', 'Ein Knopf? Ich … äh … der hält schon seit Wochen nicht richtig. Hat nichts zu bedeuten!'],
            ['michael', 'Sagt der Mann mit dem Loch in der Uniform.']
          ]);
          G.setFlag('talk_schaffner_knopf');
        } else {
          await G.say([['schaffner', 'Ich muss meine Runde machen. Das heisst … ich sollte. Eigentlich.']]);
        }
      }
    },
    {
      id: 'bank', x: 14, y: 520, w: 280, h: 130,
      mark: () => AE.solved('R01') && !AE.solved('R04'),
      tap: async (G) => {
        if (!AE.solved('R01')) {
          await G.say([['michael', 'Da unten glitzert etwas. Aber zuerst die Uhr, sagt Melanie.']]);
        } else if (!AE.solved('R04')) {
          await G.say([
            ['michael', 'Da unten glitzert etwas. Ich krieche mal drunter.'],
            ['michael', 'Wenn ich stecken bleibe: Sag meiner Mutter, ich war tapfer.']
          ]);
          G.puzzle('R04');
        } else {
          await G.say([['michael', 'Unter der Bank ist jetzt alles sauber. Na ja, sauberer. Da war ein Stück Käse von 1987.']]);
        }
      }
    },
    {
      id: 'schluessel', x: 528, y: 344, w: 64, h: 64,
      mark: () => AE.solved('R02') && AE.solved('R03') && AE.solved('R04') && !AE.solved('R05'),
      tap: async (G) => {
        if (AE.solved('R05')) {
          await G.say([['melanie', 'Der Generalschlüssel lag während der Tatzeit offen auf der Bar. Das merken wir uns.']]);
        } else if (!(AE.solved('R02') && AE.solved('R03') && AE.solved('R04'))) {
          await G.say([
            ['melanie', 'Ein Schlüsselbund auf der Bar. Interessant.'],
            ['michael', 'Sollen wir den einstecken?'],
            ['melanie', 'Später. Erst sammeln wir mehr Hinweise.']
          ]);
        } else {
          await G.say([
            ['schaffner', 'Mein Schlüsselbund! Ach, da liegt er ja. Die Etiketten sind abgefallen, und jetzt weiss ich nicht mehr, welcher wohin gehört.'],
            ['michael', 'Lassen Sie mich mal. Schlüssel sind mein Fachgebiet. Gleich nach Snacks.']
          ]);
          G.puzzle('R05');
        }
      }
    },
    {
      id: 'tuer', x: 284, y: 130, w: 82, h: 90,
      tap: async (G) => {
        if (AE.solved('R01')) G.goto('abteil4');
        else await G.say([['melanie', 'Dahinter liegt der Schlafwagen. Aber zuerst brauchen wir die genaue Tatzeit. Schau dir die Uhr an.']]);
      }
    },
    {
      id: 'fenster', x: 40, y: 116, w: 60, h: 120,
      tap: async (G) => {
        await G.say([['melanie', 'Draussen nur Schnee und Felsen. Und der Zug hält erst am Ziel. Der Dieb kann also nicht weg.']]);
      }
    },
    {
      id: 'kuehler', x: 228, y: 306, w: 48, h: 96,
      tap: async (G) => {
        await G.say([
          ['michael', 'Champagner im Eiskübel. Die Gräfin weiss, wie man reist.'],
          ['melanie', 'Das Eis ist schon halb geschmolzen. Die Nacht wird lang.']
        ]);
      }
    }
  ]
};

AE.DATA.scenes.abteil4 = {
  wagon: 'schlaf',
  title: 'Schlafwagen · Abteil 4',
  art: () => AE.Art.sceneAbteil4(),
  ext: { top: '#6b3e22', bottom: 'url(#pCarpet2)', art: () => AE.Art.ceilingAbteil() },
  bild: {
    name: 'abteil4',
    focusX: 950,
    overlay: () => AE.Art.signRight(1352, 790, 1.6, AE.state.chapter >= 2 ? 'Gang' : 'Speisewagen'),
    chars: [
      { id: 'juwelier', x: 1450, y: 280, h: 660 }
    ],
    coins: { c_ab_pillow: [330, 700], c_ab_lamp: [738, 66], c_ab_korb_bonus: [1108, 835] },
    spots: {
      bett: [0, 560, 700, 464],
      fenster: [455, 205, 370, 320],
      spiegel: [105, 110, 155, 350],
      tresor: [955, 310, 315, 270],
      tee: [705, 550, 180, 120],
      korb: [1050, 815, 120, 160],
      juwelier: [1330, 300, 206, 380],
      zurueck: [1340, 690, 196, 334]
    }
  },
  coins: [
    { id: 'c_ab_pillow', x: 120, y: 386 },
    { id: 'c_ab_lamp', x: 520, y: 44 }
  ],
  onEnter: async (G) => {
    if (G.once('visit_abteil4')) {
      await G.say([
        ['melanie', 'Das Abteil der Gräfin. Hier ist es passiert.'],
        ['michael', 'Schick. Mein Abteil hat einen Haken für die Jacke. Einen.']
      ]);
    }
  },
  hotspots: [
    {
      id: 'tresor', x: 440, y: 186, w: 160, h: 186,
      mark: () => !AE.solved('R02'),
      tap: async (G) => {
        if (AE.solved('R02')) {
          await G.say([['melanie', 'Keine Kratzer, keine Spuren. Wer das war, kannte den Code.']]);
          return;
        }
        await G.say([
          ['melanie', 'Im Prospekt des Zuges gibt es ein Foto genau von diesem Abteil.'],
          ['michael', 'Dann vergleichen wir mal. Was ist jetzt anders als auf dem Foto?']
        ]);
        G.puzzle('R02');
      }
    },
    {
      id: 'spiegel', x: 36, y: 94, w: 120, h: 156,
      tap: async (G) => {
        await G.say([
          ['melanie', 'Ein Spiegel, genau gegenüber vom Tresor. Ein seltsamer Platz dafür.'],
          ['michael', 'Vielleicht schaut die Gräfin sich gern beim Reichsein zu.']
        ]);
      }
    },
    {
      id: 'tee', x: 300, y: 396, w: 104, h: 50,
      tap: async (G) => {
        await G.say([
          ['melanie', 'Eine Teetasse, noch lauwarm. Die Gräfin lässt sich jeden Abend Tee bringen.'],
          ['michael', 'Mit Goldrand. Sogar die Tasse ist reicher als ich.']
        ]);
      }
    },
    {
      id: 'fenster', x: 186, y: 100, w: 216, h: 180,
      tap: async (G) => {
        await G.say([
          ['michael', 'Schnee, Berge, Dunkelheit. Hübsch. Und keine Chance, hier rauszuklettern.'],
          ['melanie', 'Das Fenster ist von innen verriegelt. Der Dieb kam und ging durch die Tür.']
        ]);
      }
    },
    {
      id: 'korb', x: 232, y: 486, w: 70, h: 92,
      tap: async (G) => {
        if (G.once('korb_coin') && G.coin('c_ab_korb_bonus', 268, 500)) {
          await G.say([['michael', 'Eine Münze im Papierkorb! Reiche Leute werfen sogar Geld weg.']]);
        } else {
          await G.say([['melanie', 'Zerknülltes Papier. Das sehen wir uns später genauer an.']]);
        }
      }
    },
    {
      id: 'bett', x: 0, y: 396, w: 210, h: 60,
      tap: async (G) => {
        await G.say([['michael', 'Das Bett ist unberührt. Die Gräfin war ja die ganze Zeit im Speisewagen.']]);
      }
    },
    {
      id: 'juwelier', x: 490, y: 400, w: 110, h: 200,
      mark: () => !AE.flag('talk_juwelier1'),
      tap: async (G) => {
        if (!AE.flag('talk_juwelier1')) {
          await G.say([
            ['juwelier', 'Sandoz, Juwelier aus Genf. Ein Drama, ein Drama! Das Gletscherherz – ich hätte es so gern einmal unter meiner Lupe gehabt.'],
            ['melanie', 'Wo waren Sie, als das Licht ausging, Herr Sandoz?'],
            ['juwelier', 'In meinem Abteil. Allein. Ich habe geschlafen. Na ja … fast.'],
            ['michael', 'Fast geschlafen ist wie fast gestohlen.'],
            ['juwelier', 'Wie bitte?!']
          ]);
          G.setFlag('talk_juwelier1');
        } else if (AE.solved('R03')) {
          await G.say([['juwelier', 'Ja, ich wohne direkt nebenan. Na und? Das ist doch kein Verbrechen! … Oder?']]);
        } else {
          await G.say([['juwelier', 'Wenn Sie mich brauchen: Ich habe nichts zu verbergen. Gar nichts. Wirklich.']]);
        }
      }
    },
    {
      id: 'zurueck', x: 0, y: 576, w: 120, h: 84,
      tap: async (G) => G.goto('speisewagen')
    }
  ]
};

/* ================= RÄTSEL ================= */
const H = (who, text) => ({ who, text });

AE.DATA.puzzles.R01 = {
  nr: 1, chapter: 1, title: 'Die stehengebliebene Uhr', kind: 'Zahlen', place: 'Speisewagen',
  points: 20, min: 10, penalty: 2, freeHints: 1,
  type: 'time4',
  text: '<p>Die Wanduhr ist beim Stromausfall stehengeblieben. Sie zeigt <b>23:57 Uhr</b>.</p><p>Die Kellnerin sagt: „Die Uhr geht <b>10 Minuten vor</b>.“</p><p><b>Um wie viel Uhr ging das Licht aus?</b> Stell die Zeit ein und tippe auf „Prüfen“.</p>',
  cfg: { answer: '2347', clock: [11, 57] },
  hints: [
    H('michael', 'Wenn eine Uhr vorgeht, war es in Wirklichkeit früher, nicht später.'),
    H('melanie', 'Die Uhr zeigt also zu viel an. Du musst etwas abziehen.'),
    H('melanie', 'Rechne: 23:57 minus 10 Minuten.')
  ],
  clue: 'K_ZEIT',
  after: [
    ['melanie', '23:47 Uhr. Damit haben wir die Tatzeit.', 'hand'],
    ['michael', 'Notiert! Und jetzt?'],
    ['melanie', 'Jetzt der Tatort. Der Schlafwagen ist offen: Tipp oben im Zugplan auf „Schlaf“ oder hier auf die Tür.']
  ]
};

AE.DATA.puzzles.R02 = {
  nr: 2, chapter: 1, title: 'Spuren am Tresor', kind: 'Suchbild', place: 'Abteil 4',
  points: 20, min: 10, penalty: 2,
  type: 'spotdiff',
  text: '<p>Das erste Bild ist das Foto aus dem Prospekt, das zweite zeigt den Tresor jetzt.</p><p><b>Finde die 5 Unterschiede.</b> Tippe sie in einem der beiden Bilder an.</p>',
  cfg: {
    before: () => AE.Art.safeCompare(false),
    after: () => AE.Art.safeCompare(true),
    w: 300, h: 220,
    diffs: [
      { x: 155, y: 110, r: 26 },
      { x: 55, y: 52, r: 32 },
      { x: 258, y: 126, r: 40 },
      { x: 55, y: 122, r: 20 },
      { x: 180, y: 200, r: 24 }
    ]
  },
  hints: [
    H('michael', 'Schau zuerst aufs Grosse und dann in die Ecken.'),
    H('melanie', 'Ein Unterschied ist im Tresor selbst, die anderen vier sind im Raum rundherum.'),
    H('melanie', 'Achte auf das Bild an der Wand, die Regale links und rechts und den Boden.')
  ],
  clue: 'K_TRESOR',
  after: [
    ['melanie', 'Und das Wichtigste ist das, was fehlt: Kratzer. Keine einzige Aufbruchspur.'],
    ['melanie', 'Der Tresor wurde mit dem richtigen Code geöffnet.', 'hand'],
    ['michael', 'Und die Abteiltür war abgeschlossen, sagt die Gräfin. Der Dieb brauchte also auch einen Schlüssel.']
  ]
};

AE.DATA.puzzles.R03 = {
  nr: 3, chapter: 1, title: 'Der verschmierte Abteilplan', kind: 'Logik', place: 'Speisewagen',
  points: 20, min: 10, penalty: 2,
  type: 'assign',
  text: '<p>Wer wohnt in welchem Abteil? <b>Abteil 1</b> liegt direkt beim Speisewagen.</p><ol><li>Die Gräfin wollte Ruhe: Ihr Abteil liegt am Wagenende, <b>nicht</b> beim Speisewagen.</li><li>Der Juwelier wohnt <b>direkt neben</b> der Gräfin.</li><li>Michael: „Wir haben eine <b>gerade</b> Nummer!“</li></ol><p>Tippe eine Person an und dann ein Abteil.</p>',
  cfg: {
    slots: [
      { id: 'a1', label: '◂ Speise\u00ADwagen', art: () => AE.Art.compartmentDoor(1) },
      { id: 'a2', label: ' ', art: () => AE.Art.compartmentDoor(2) },
      { id: 'a3', label: ' ', art: () => AE.Art.compartmentDoor(3) },
      { id: 'a4', label: 'Wagen\u00ADende ▸', art: () => AE.Art.compartmentDoor(4) }
    ],
    chips: [
      { id: 'graefin', label: 'Gräfin', art: () => AE.Art.portrait('graefin') },
      { id: 'juwelier', label: 'Juwelier', art: () => AE.Art.portrait('juwelier') },
      { id: 'mm', label: 'Melanie & Michael', art: () => AE.Art.duo() },
      { id: 'fremder', label: 'Fremder', art: () => AE.Art.portrait('fremder') }
    ],
    solution: { a1: 'fremder', a2: 'mm', a3: 'juwelier', a4: 'graefin' }
  },
  hints: [
    H('michael', 'Fang bei der Gräfin an, da ist es am klarsten.'),
    H('melanie', 'Das Wagenende ohne Speisewagen ist Abteil 4. Dort wohnt die Gräfin.'),
    H('melanie', 'Neben Abteil 4 liegt nur Abteil 3. Welche gerade Nummer ist dann noch frei für uns?')
  ],
  clue: 'K_ABTEILE',
  after: [
    ['melanie', 'Der Juwelier wohnt also direkt neben der Gräfin.', 'hand'],
    ['michael', 'Praktisch. Für einen Dieb, meine ich.'],
    ['melanie', 'Und der Fremde wohnt ganz vorne beim Speisewagen. Den haben wir noch gar nicht gesehen.']
  ]
};

AE.DATA.puzzles.R04 = {
  nr: 4, chapter: 1, title: 'Unter der Sitzbank', kind: 'Suchbild', place: 'Speisewagen',
  points: 20, min: 10, penalty: 2,
  type: 'hidden',
  text: '<p>Michael liegt unter der Sitzbank und leuchtet mit der Taschenlampe.</p><p><b>Finde die 6 Gegenstände</b> aus der Liste.</p>',
  cfg: {
    art: () => AE.Art.underBench(),
    w: 500, h: 420,
    items: [
      { id: 'muenze', label: 'Münze', x: 90, y: 330, r: 32, coin: true },
      { id: 'korken', label: 'Korken', x: 210, y: 250, r: 32 },
      { id: 'nadel', label: 'Haarnadel', x: 330, y: 340, r: 32 },
      { id: 'zuendholz', label: 'Zündholz', x: 420, y: 220, r: 32 },
      { id: 'ring', label: 'Serviettenring', x: 140, y: 170, r: 32 },
      { id: 'knopf', label: 'Messingknopf', x: 380, y: 110, r: 32 }
    ]
  },
  hints: [
    H('michael', 'Ganz schön staubig hier unten. Schau auch in die dunklen Ecken neben den Beinen der Bank.'),
    H('melanie', 'Zwei Dinge liegen links, zwei in der Mitte und zwei rechts.'),
    H('melanie', 'Der Messingknopf liegt oben rechts beim Rand der Bank, das Zündholz etwas tiefer rechts.')
  ],
  clue: 'K_KNOPF',
  after: [
    ['michael', 'Geschafft! Und eine Münze hab ich auch gefunden. Die behalte ich als Gefahrenzulage.'],
    ['melanie', 'Ein Messingknopf mit Flügelrad. So einen trägt man an einer Uniform der Bahn.'],
    ['michael', 'Und wer trägt hier eine Uniform?']
  ]
};

AE.DATA.puzzles.R05 = {
  nr: 5, chapter: 1, title: 'Der Schlüsselbund', kind: 'Logik', place: 'Speisewagen',
  points: 20, min: 10, penalty: 2,
  type: 'assign',
  text: '<p>Vier Schlüssel ohne Etikett. Welcher passt zu welchem Wagen?</p><ol><li>Die <b>Messingschlüssel</b> gehören zu den Wagen für Fahrgäste: Schlafwagen und Aussichtswagen.</li><li>Der Küchenschlüssel ist <b>kurz</b>.</li><li>Der Schlafwagenschlüssel ist <b>länger</b> als der Aussichtswagenschlüssel.</li></ol><p>Tippe einen Schlüssel an und dann eine Tür.</p>',
  cfg: {
    slots: [
      { id: 'kueche', label: 'Küche', art: () => AE.Art.doorIcon('kueche') },
      { id: 'schlaf', label: 'Schlaf­wagen', art: () => AE.Art.doorIcon('schlaf') },
      { id: 'gepaeck', label: 'Gepäck­wagen', art: () => AE.Art.doorIcon('gepaeck') },
      { id: 'aussicht', label: 'Aussichts­wagen', art: () => AE.Art.doorIcon('aussicht') }
    ],
    chips: [
      { id: 'ml', label: 'Messing, lang', art: () => AE.Art.key(true, true) },
      { id: 'mk', label: 'Messing, kurz', art: () => AE.Art.key(false, true) },
      { id: 'el', label: 'Eisen, lang', art: () => AE.Art.key(true, false) },
      { id: 'ek', label: 'Eisen, kurz', art: () => AE.Art.key(false, false) }
    ],
    solution: { schlaf: 'ml', aussicht: 'mk', kueche: 'ek', gepaeck: 'el' }
  },
  hints: [
    H('michael', 'Sortier die Schlüssel zuerst nach Metall: Messing und Eisen.'),
    H('melanie', 'Regel 1 teilt sie in zwei Paare: Die Messingschlüssel gehören zu Schlafwagen und Aussichtswagen, die Eisenschlüssel zu Küche und Gepäckwagen.'),
    H('melanie', 'Bei den Messingschlüsseln entscheidet Regel 3, bei den Eisenschlüsseln Regel 2.')
  ],
  clue: 'K_SCHLUESSEL',
  after: [
    ['schaffner', 'Donnerwetter! Danke.'],
    ['kellnerin', 'Der Bund lag schon lange da. Seit halb zwölf bestimmt. Herr Wäfler hat ihn liegen lassen, als er Kaffee holte.'],
    ['schaffner', 'Ähm. Ja. Um 23:55 habe ich ihn … wieder geholt. Glaube ich.'],
    ['melanie', 'Also lag der Generalschlüssel während der Tatzeit offen auf der Bar. Jeder im Speisewagen hätte ihn nehmen können.', 'hand'],
    ['michael', 'Und dann hätte er ihn heimlich zurückgelegt. Frech!'],
    ['melanie', 'Wir haben die Tatzeit, wissen, wie der Tresor geöffnet wurde, und wie der Dieb ins Abteil kam. Jetzt nehmen wir uns den ganzen Schlafwagen vor.']
  ],
  onSolved: async (G) => { G.chapterEnd(1); }
};

/* ================= HINWEISE FÜRS NOTIZBUCH ================= */
Object.assign(AE.DATA.clues, {
  K_ZEIT: { title: 'Tatzeit: 23:47 Uhr', text: 'Die Wanduhr im Speisewagen blieb beim Stromausfall stehen. Sie geht 10 Minuten vor: Das Licht ging um 23:47 Uhr aus.' },
  K_TRESOR: { title: 'Kein Aufbruch', text: 'Am Tresor gibt es keine Kratzer und keine Aufbruchspuren. Er wurde mit dem richtigen Code geöffnet.' },
  K_ABTEILE: { title: 'Abteilplan', text: '1: der Fremde · 2: Melanie & Michael · 3: Juwelier Sandoz · 4: Gräfin. Der Juwelier wohnt direkt neben der Gräfin.' },
  K_KNOPF: { title: 'Ein Messingknopf', text: 'Unter einer Sitzbank im Speisewagen lag ein abgerissener Messingknopf mit Flügelrad, wie an einer Bahn-Uniform.' },
  K_SCHLUESSEL: { title: 'Der Generalschlüssel', text: 'Der Schlüsselbund des Schaffners lag von 23:30 bis 23:55 Uhr unbeaufsichtigt auf der Bar. Damit hätte jeder die Abteiltür der Gräfin öffnen können.' }
});

/* ================= OFFENE FRAGEN ================= */
AE.DATA.questions.push(
  { id: 'Q1', text: 'Um wie viel Uhr ging das Licht aus?', show: () => true, done: () => AE.solved('R01'), answer: 'Um 23:47 Uhr.' },
  { id: 'Q2', text: 'Wie wurde der Tresor geöffnet?', show: () => AE.solved('R01'), done: () => AE.solved('R02'), answer: 'Mit dem richtigen Code, ohne Gewalt.' },
  { id: 'Q3', text: 'Wer wohnt wo im Schlafwagen?', show: () => AE.solved('R01'), done: () => AE.solved('R03'), answer: '1 Fremder, 2 Melanie & Michael, 3 Juwelier, 4 Gräfin.' },
  { id: 'Q4', text: 'Wie kam der Dieb durch die verschlossene Abteiltür?', show: () => AE.solved('R02'), done: () => AE.solved('R05'), answer: 'Der Generalschlüssel lag offen auf der Bar.' },
  { id: 'Q5', text: 'Woher kannte der Dieb den Tresorcode?', show: () => AE.solved('R02'), done: () => false },
  { id: 'Q6', text: 'Wem gehört der Messingknopf?', show: () => AE.solved('R04'), done: () => false },
  { id: 'Q7', text: 'Wer hat das Gletscherherz gestohlen?', show: () => true, done: () => false }
);

/* ================= STECKBRIEF-EINTRÄGE ================= */
AE.DATA.facts.push(
  { who: 'graefin', text: 'Stolz, theatralisch, liebt Champagner.', show: () => true },
  { who: 'graefin', text: 'Alibi: sass während des Stromausfalls an ihrem Tisch im Speisewagen. Die Kellnerin schenkte ihr kurz vorher und gleich nachher Champagner ein.', show: () => AE.flag('talk_graefin1') },
  { who: 'graefin', text: 'Behauptet: Den Tresorcode kennt nur sie.', show: () => AE.flag('talk_graefin1') },

  { who: 'schaffner', text: 'Seit 22 Jahren auf dieser Strecke. Hat den Generalschlüssel für alle Wagen.', show: () => true },
  { who: 'schaffner', text: 'Alibi: „Auf meinem Posten im Schlafwagen-Gang.“ Wirkt allerdings ziemlich verschlafen.', show: () => AE.flag('talk_schaffner1') },
  { who: 'schaffner', text: 'Unter einer Bank lag ein Messingknopf wie an seiner Uniform. Er wird nervös, wenn man danach fragt.', show: () => AE.solved('R04') },
  { who: 'schaffner', text: 'Liess seinen Schlüsselbund von 23:30 bis 23:55 Uhr auf der Bar liegen.', show: () => AE.solved('R05') },

  { who: 'juwelier', text: 'Eitel, nervös, immer mit Lupe im Auge.', show: () => true },
  { who: 'juwelier', text: 'Alibi: allein in seinem Abteil, hat „fast“ geschlafen. Wollte das Gletscherherz unbedingt einmal sehen.', show: () => AE.flag('talk_juwelier1') },
  { who: 'juwelier', text: 'Wohnt in Abteil 3, direkt neben der Gräfin.', show: () => AE.solved('R03') },

  { who: 'koch', text: 'Temperamentvoll, flucht gern auf Französisch. Noch nicht befragt.', show: () => true },
  { who: 'koch', text: 'Hat laut der Kellnerin während des Stromausfalls in der Küche lautstark geflucht.', show: () => AE.flag('talk_lotte1') },

  { who: 'kellnerin', text: 'Freundlich, aufmerksam, hilfsbereit.', show: () => true },
  { who: 'kellnerin', text: 'Alibi: stand hinter der Bar. Im Dunkeln fiel ihr ein Tablett mit sechs Gläsern herunter.', show: () => AE.flag('talk_lotte1') },
  { who: 'kellnerin', text: 'Spart für ein eigenes kleines Café.', show: () => AE.flag('talk_lotte1') },

  { who: 'fremder', text: 'Hut, Mantel, spricht kaum. Wurde seit dem Stromausfall nicht gesehen.', show: () => true },
  { who: 'fremder', text: 'Wohnt in Abteil 1, direkt beim Speisewagen.', show: () => AE.solved('R03') }
);
;
/* Alpen-Express – Kapitel 2 „Schlaflos im Schlafwagen“
   Inhalt (Dialoge, Rätsel, Hinweise) getrennt vom Code. */

/* Kapitel beenden, wenn alle Rätsel gelöst sind (für Kapitel mit freier Reihenfolge) */
AE.DATA.finishIfDone = async function (G, n) {
  const ch = AE.DATA.chapters[n];
  if (AE.state.chapterDone[n] || !ch.puzzles.every((id) => AE.solved(id))) return;
  if (ch.outro) await G.say(ch.outro);
  await G.chapterEnd(n);
};

/* ================= KAPITEL ================= */
AE.DATA.chapters[2] = {
  nr: 2,
  title: 'Schlaflos im Schlafwagen',
  puzzles: ['R06', 'R07', 'R08', 'R09', 'R10', 'R11'],
  startScene: 'gang',
  wagons: {
    speise: { scene: 'speisewagen', open: () => true },
    schlaf: { scene: 'gang', open: () => true }
  },
  lockedText: 'Dieser Wagen ist noch verschlossen. Erst nehmen wir uns den Schlafwagen vor.',
  intro: [
    ['melanie', 'Der Schlafwagen. Vier Abteile, ein Gang, und irgendwo eine Spur.'],
    ['michael', 'Der Schaffner hat hier um elf Uhr Lavendelpulver auf den Teppich gestreut. Riecht wie bei meiner Grossmutter im Kleiderschrank.'],
    ['melanie', 'Lavendelpulver … Das ist besser als jeder Fingerabdruck. Schauen wir uns zuerst den Teppich an.'],
    ['michael', 'Tipp: Die Türen rechts führen in die Abteile 1 bis 4. Abteil 1 ist das vorderste.']
  ],
  objective: function () {
    const list = [];
    if (!AE.solved('R07')) list.push('Untersuche den Teppich im Gang.');
    if (!AE.solved('R06')) list.push('Besuche den Juwelier in Abteil 3.');
    if (!AE.solved('R08')) list.push('Sieh dich in Abteil 1 beim Fremden um.');
    if (!AE.solved('R10')) list.push('In Abteil 4 liegt die Handtasche der Gräfin.');
    if (!AE.solved('R11')) list.push('Im Papierkorb in Abteil 4 steckt ein zerrissener Brief.');
    if (list.length) return list;
    if (!AE.solved('R09')) return ['Stell den Schaffner im Gang zur Rede.'];
    return ['Kapitel 2 ist gelöst!'];
  },
  outro: [],

  /* Ergänzungen in Szenen aus Kapitel 1 */
  scenes: {
    speisewagen: {
      hotspots: [
        { id: 'tuer', tap: async (G) => G.goto('gang') },
        { id: 'schaffner', hide: () => AE.state.chapter < 4 }
      ],
      chars: [{ id: 'schaffner', hide: true }]
    },
    abteil4: {
      overlay: () => AE.solved('R10') ? '' : AE.Art.handbag(470, 690, 1.7),
      svgOverlay: () => AE.solved('R10') ? '' : AE.Art.handbag(150, 420, 0.8),
      chars: [{ id: 'juwelier', hide: true }],
      hotspots: [
        { id: 'juwelier', hide: () => true },
        { id: 'zurueck', tap: async (G) => G.goto('gang') },
        {
          id: 'tasche', img: [470, 680, 175, 120], x: 150, y: 410, w: 90, h: 70,
          hide: () => AE.solved('R10'),
          mark: () => !AE.solved('R10'),
          tap: async (G) => {
            await G.say([
              ['melanie', 'Die Handtasche der Gräfin. Sie hat sie in der Eile liegen lassen.'],
              ['michael', 'Darin liegt ein Dokument … in Streifen geschnitten. Wer schneidet denn Papier in Quadrate?'],
              ['melanie', 'Jemand, der etwas loswerden wollte und dann keine Zeit mehr hatte. Setzen wir es zusammen.']
            ]);
            G.puzzle('R10');
          }
        },
        {
          id: 'korb',
          mark: () => !AE.solved('R11'),
          tap: async (G) => {
            if (G.once('korb_coin')) G.coin('c_ab_korb_bonus', 268, 500);
            if (AE.solved('R11')) {
              await G.say([['melanie', 'Der Papierkorb ist jetzt leer. Den Brief haben wir.']]);
              return;
            }
            await G.say([
              ['michael', 'Zerrissenes Papier mit Goldrand. Sogar der Abfall der Gräfin ist vornehm.'],
              ['melanie', 'Sechs Schnipsel. Einige liegen verdreht. Versuchen wir es.']
            ]);
            G.puzzle('R11');
          }
        }
      ]
    }
  }
};

/* ================= SZENEN ================= */
/* Schlafwagen-Gang (gemaltes Bild vorhanden) */
AE.DATA.scenes.gang = {
  wagon: 'schlaf',
  title: 'Schlafwagen · Gang',
  svgChars: true,
  art: () => AE.Art.room({
    props: [
      ['window', [140, 80, 280, 560]],
      ['door', [1190, 110, 190, 420], { label: '1' }], ['door', [1062, 150, 120, 600], { label: '2' }],
      ['door', [960, 190, 95, 480], { label: '3' }], ['door', [896, 230, 62, 350], { label: '4' }],
      ['door', [775, 265, 75, 170]], ['table', [1180, 620, 356, 380]]
    ],
    floor: '#7c1f24',
    extra: () => AE.Art.signLeft(6, 590, 1, 'Speisewagen')
  }),
  ext: { top: '#efdfb6', bottom: '#7c1f24' },
  bild: {
    name: 'schlafwagen-gang',
    focusX: 900,
    overlay: () => AE.Art.signLeft(24, 900, 1.6, 'Speisewagen'),
    chars: [
      { id: 'schaffner', x: 640, y: 330, h: 600, show: () => AE.state.chapter === 2 }
    ],
    coins: { c_g_tablett: [1235, 700], c_g_teppich: [700, 980], c_g_lampe: [578, 205] },
    spots: {
      teppich: [470, 600, 700, 424],
      fenster: [120, 60, 310, 640],
      ende: [775, 265, 75, 170],
      tuer4: [896, 230, 62, 350],
      tuer3: [960, 190, 95, 480],
      tuer2: [1062, 150, 120, 600],
      tuer1: [1190, 110, 190, 420],
      wagen: [1180, 510, 356, 500],
      schaffner: [530, 330, 220, 600],
      zurueck: [0, 870, 330, 154]
    }
  },
  coins: [],
  onEnter: async (G) => {
    if (G.once('visit_gang')) {
      await G.say([['michael', 'Der Gang ist ganz schön lang. Und der Teppich ist voller Spuren.']]);
    }
  },
  hotspots: [
    {
      id: 'teppich',
      mark: () => !AE.solved('R07'),
      tap: async (G) => {
        if (AE.solved('R07')) {
          await G.say([['melanie', 'Die Strumpfspur führt vom Speisewagen-Ende bis zu Abteil 4 und wieder zurück.']]);
          return;
        }
        await G.say([
          ['schaffner', 'Ich habe um 23:00 Uhr frisches Lavendelpulver gestreut. Das saugt man erst am Morgen weg.'],
          ['melanie', 'Dann sieht man hier jeden Schritt seit elf Uhr. Michael, deine Turnschuhe kenne ich ja schon.'],
          ['michael', 'Grösse 45, bestes Profil im ganzen Zug.']
        ]);
        G.puzzle('R07');
      }
    },
    {
      id: 'fenster',
      tap: async (G) => {
        await G.say([['michael', 'Vollmond über dem Schnee. Schön. Wäre da nicht ein Dieb an Bord, würde ich glatt ein Gedicht schreiben.']]);
      }
    },
    {
      id: 'ende',
      tap: async (G) => {
        if (AE.state.chapter >= 5) { G.goto('aussicht'); return; }
        await G.say([
          ['melanie', 'Dahinter liegt der Aussichtswagen.'],
          ['schaffner', 'Die Tür ist abgeschlossen. Und während des Stromausfalls war sie das auch, das garantiere ich!'],
          ['michael', 'Sagt der Mann, der seinen Schlüsselbund auf der Bar vergisst.']
        ]);
      }
    },
    { id: 'tuer1', tap: async (G) => G.goto('abteil1') },
    {
      id: 'tuer2',
      tap: async (G) => {
        if (G.once('tuer2_coin')) {
          await G.say([
            ['michael', 'Unser Abteil! Moment … ich hab da noch was.'],
            ['michael', 'Eine Münze aus meiner Snack-Kasse. Für den Notfall.']
          ]);
          AE.addCoins(1);
          AE.Audio.sfx('coin');
          AE.toast('+1 Münze', 1000);
        } else {
          await G.say([['melanie', 'Unser Abteil. Schlafen können wir später.']]);
        }
      }
    },
    { id: 'tuer3', tap: async (G) => G.goto('abteil3') },
    { id: 'tuer4', tap: async (G) => G.goto('abteil4') },
    {
      id: 'wagen',
      tap: async (G) => {
        await G.say([
          ['michael', 'Der Teewagen. Silberkanne, Tassen mit Goldrand. Damit bringt das Personal abends den Tee in die Abteile.'],
          ['melanie', 'Die Tasse im Abteil der Gräfin hat denselben Goldrand.']
        ]);
      }
    },
    {
      id: 'schaffner',
      mark: () => ['R06', 'R07', 'R08', 'R10', 'R11'].every((id) => AE.solved(id)) && !AE.solved('R09'),
      hide: () => AE.state.chapter !== 2,
      tap: async (G) => {
        if (AE.solved('R09')) {
          await G.say([['schaffner', 'Ja, ja, ich war im Gepäckwagen. Aber gestohlen habe ich nichts! Ich habe … nur kurz die Augen zugemacht.']]);
          return;
        }
        if (!['R06', 'R07', 'R08', 'R10', 'R11'].every((id) => AE.solved(id))) {
          await G.say([
            ['schaffner', 'Ich stand hier, die ganze Zeit. Auf meinem Posten. Wie immer.'],
            ['melanie', 'Das hören wir uns später noch genauer an, Herr Wäfler.']
          ]);
          return;
        }
        await G.say([
          ['melanie', 'Wir haben alle drei gefragt. Und genau einer von ihnen sagt nicht die Wahrheit.'],
          ['juwelier', 'Der Schaffner lügt! Ich habe ihn im Gang nicht gesehen, und ich hatte die Tür einen Spalt offen!'],
          ['schaffner', 'Unsinn! Ich war die ganze Zeit auf meinem Posten im Gang!'],
          ['fremder', '(schreibt auf einen Zettel) „Der Juwelier sagt die Wahrheit.“'],
          ['michael', 'Drei Aussagen, ein Lügner. Das ist wie Kartenspielen mit meinem Onkel.']
        ]);
        G.puzzle('R09');
      }
    },
    { id: 'zurueck', tap: async (G) => G.goto('speisewagen') }
  ]
};

/* Abteil 3: Juwelier (noch kein gemaltes Bild: Ersatz-Zeichnung) */
AE.DATA.scenes.abteil3 = {
  wagon: 'schlaf',
  title: 'Schlafwagen · Abteil 3',
  svgChars: true,
  art: () => AE.Art.room({
    props: [
      ['window', [470, 160, 400, 320]], ['bed', [0, 560, 640, 464]], ['table', [700, 540, 270, 200]],
      ['suitcase', [900, 700, 330, 250], { color: '#4b2c19' }], ['door', [1350, 140, 186, 700]]
    ],
    extra: () => AE.Art.signRight(470, 600, 1, 'Gang')
  }),
  ext: { top: '#efdfb6', bottom: '#5e1c2a' },
  bild: {
    name: 'abteil3',
    focusX: 1000,
    overlay: () => AE.Art.signRight(1352, 860, 1.6, 'Gang'),
    chars: [{ id: 'juwelier', x: 1180, y: 280, h: 690 }],
    coins: { c_a3_kissen: [250, 610], c_a3_lampe: [372, 372] },
    spots: {
      bett: [0, 430, 555, 594],
      fenster: [565, 160, 350, 330],
      tisch: [555, 495, 485, 205],
      koffer: [150, 0, 265, 165],
      juwelier: [1065, 280, 230, 690],
      zurueck: [1305, 100, 231, 924]
    }
  },
  coins: [],
  onEnter: async (G) => {
    if (G.once('visit_abteil3')) {
      await G.say([
        ['juwelier', 'Was wollen Sie denn schon wieder? Ich habe nichts zu verbergen!'],
        ['michael', 'Das ist schon das dritte Mal, dass er das sagt.']
      ]);
    }
  },
  hotspots: [
    {
      id: 'koffer',
      mark: () => !AE.solved('R06'),
      tap: async (G) => {
        if (AE.solved('R06')) {
          await G.say([['melanie', 'Die Glaskopie liegt noch im Koffer. Perfekt geschliffen. Wer hat die bestellt?']]);
          return;
        }
        await G.say([
          ['melanie', 'Herr Sandoz, öffnen Sie bitte Ihren Koffer.'],
          ['juwelier', 'Ich … ich habe den Code vergessen! Wirklich! Ich weiss nur noch, dass er drei Stellen hat.'],
          ['juwelier', 'Die Quersumme ist 16, die erste Ziffer ist doppelt so gross wie die letzte, und die mittlere ist um eins grösser als die erste.'],
          ['michael', 'Für einen, der den Code vergessen hat, weiss er ziemlich viel darüber.']
        ]);
        G.puzzle('R06');
      }
    },
    {
      id: 'juwelier',
      tap: async (G) => {
        if (AE.solved('R21')) {
          await G.say([['juwelier', 'Ich habe nur meine Arbeit gemacht. Eine Kopie ist kein Verbrechen, solange niemand sie als echt verkauft!']]);
        } else if (AE.solved('R06')) {
          await G.say([
            ['juwelier', 'Ja, die Kopie ist von mir. Aber ich darf nicht sagen, für wen. Berufsgeheimnis!'],
            ['melanie', 'Dann finden wir es eben selbst heraus.']
          ]);
        } else {
          await G.say([['juwelier', 'Ich war die ganze Zeit hier, allein. Ich habe … gelesen. Im Dunkeln. Ähm.']]);
        }
      }
    },
    {
      id: 'tisch',
      tap: async (G) => {
        await G.say([
          ['melanie', 'Lupen, Pinzetten, ein Messgerät für Edelsteine. Ein Juwelier reist nie ohne Werkzeug.'],
          ['michael', 'Ich reise nie ohne Snacks. Jeder hat seine Prioritäten.']
        ]);
      }
    },
    { id: 'fenster', tap: async (G) => G.say([['michael', 'Die Wand zu Abteil 4 ist dünn. Man hört bestimmt jedes Klicken am Tresor.']]) },
    { id: 'bett', tap: async (G) => G.say([['melanie', 'Das Bett ist zerwühlt. Er hat sich hingelegt, aber geschlafen hat er kaum.']]) },
    { id: 'zurueck', tap: async (G) => G.goto('gang') }
  ]
};

/* Abteil 1: der Fremde (noch kein gemaltes Bild: Ersatz-Zeichnung) */
AE.DATA.scenes.abteil1 = {
  wagon: 'schlaf',
  title: 'Schlafwagen · Abteil 1',
  svgChars: true,
  art: () => AE.Art.room({
    wall: '#4a3a30',
    props: [
      ['window', [470, 160, 400, 320]], ['bed', [0, 560, 640, 464]], ['coat', [960, 220, 170, 360]],
      ['paper', [740, 860, 170, 120]], ['door', [1350, 140, 186, 700]]
    ],
    extra: () => AE.Art.signRight(470, 600, 1, 'Gang')
  }),
  ext: { top: '#efdfb6', bottom: '#5e1c2a' },
  bild: {
    name: 'abteil1',
    focusX: 1080,
    // Schild zum Gang und (bis R08 gelöst ist) der zerknüllte Zettel am Koffer unter dem Bett
    overlay: () => (AE.solved('R08') ? '' : `<g transform="translate(700 895) rotate(-8)">
        <path d="M-58 -26 L-14 -36 L28 -29 L60 -22 L51 8 L57 28 L6 36 L-41 30 L-60 11Z" fill="#efe4c8" stroke="#5a4630" stroke-width="3"/>
        <path d="M-14 -36 L-6 2 L-41 30 M28 -29 L6 36" fill="none" stroke="#c9b892" stroke-width="2"/>
        <path d="M-42 -12 H30 M-44 2 H38 M-38 16 H22" stroke="#4d5a86" stroke-width="3" stroke-dasharray="9 5"/></g>`) + AE.Art.signRight(1352, 860, 1.6, 'Gang'),
    chars: [{ id: 'fremder', x: 1440, y: 240, h: 730, show: () => AE.state.chapter < 5 }],
    coins: { c_a1_hut: [1238, 210], c_a1_bett: [470, 790] },
    spots: {
      bett: [0, 340, 620, 684],
      fenster: [580, 125, 345, 360],
      mantel: [1005, 70, 280, 830],
      zettel: [615, 845, 175, 105],
      fremder: [1310, 240, 226, 590],
      zurueck: [1330, 840, 206, 184]
    }
  },
  coins: [],
  onEnter: async (G) => {
    if (G.once('visit_abteil1')) {
      await G.say([
        ['fremder', '…'],
        ['michael', 'Guten Abend! … Sehr gesprächig, der Herr.'],
        ['melanie', 'Er sagt nichts, aber er beobachtet alles. Achte auf das, was er liegen lässt.']
      ]);
    }
  },
  hotspots: [
    {
      id: 'zettel',
      mark: () => !AE.solved('R08'),
      hide: () => AE.solved('R08'),
      tap: async (G) => {
        await G.say([
          ['michael', 'Da klemmt ein Zettel am Koffer unter dem Bett. Lauter Buchstabensalat.'],
          ['fremder', '(greift nach dem Zettel, zu spät)'],
          ['melanie', 'Eine Geheimschrift. Und in der Ecke steht klein: A=D.']
        ]);
        G.puzzle('R08');
      }
    },
    {
      id: 'fremder',
      hide: () => AE.state.chapter >= 5,
      tap: async (G) => {
        if (AE.solved('R20')) await G.say([['fremder', '(nickt Ihnen kurz zu und tippt an seinen Hut)']]);
        else if (AE.solved('R08')) {
          await G.say([
            ['melanie', 'Sie beobachten die Gräfin. In wessen Auftrag?'],
            ['fremder', '(schreibt) „Kein Kommentar.“'],
            ['michael', 'Wenigstens schreibt er schön.']
          ]);
        } else await G.say([['fremder', '(schaut aus dem Fenster und schweigt)']]);
      }
    },
    {
      id: 'mantel',
      tap: async (G) => {
        await G.say([
          ['michael', 'Ein Mantel mit vielen Innentaschen. Fast so viele wie meine Weste.'],
          ['melanie', 'Ein Notizblock, ein Bleistift und ein Fahrplan mit Anmerkungen. Er reist nicht zum Vergnügen.']
        ]);
      }
    },
    { id: 'fenster', tap: async (G) => G.say([['melanie', 'Von hier aus sieht man auf den Gang, wenn die Tür offen ist. Ein guter Platz für einen Beobachter.']]) },
    { id: 'bett', tap: async (G) => G.say([['michael', 'Das Bett ist nicht einmal aufgedeckt. Schläft der überhaupt?']]) },
    { id: 'zurueck', tap: async (G) => G.goto('gang') }
  ]
};

/* ================= RÄTSEL ================= */
(function () {
  const H = (who, text) => ({ who, text });
  const P = AE.DATA.puzzles;
  const base = { chapter: 2, points: 30, min: 15, penalty: 3 };

  P.R06 = Object.assign({}, base, {
    nr: 6, title: 'Der Koffer des Juweliers', kind: 'Zahlen', place: 'Abteil 3',
    type: 'code',
    text: '<p>Der Code des Koffers hat <b>3 Ziffern</b>.</p><ul><li>Die Quersumme ist <b>16</b>.</li><li>Die erste Ziffer ist <b>doppelt so gross</b> wie die letzte.</li><li>Die mittlere Ziffer ist <b>um 1 grösser</b> als die erste.</li></ul><p>Stell den Code ein und tippe auf „Prüfen“.</p>',
    cfg: { answer: '673', art: () => AE.Art.jewelCase(), wrongMsg: 'Der Koffer bleibt zu.' },
    hints: [
      H('michael', 'Probier für die letzte Ziffer einfach 1, 2, 3 … und rechne die anderen aus.'),
      H('melanie', 'Ist die letzte Ziffer x, dann ist die erste 2x und die mittlere 2x + 1.'),
      H('melanie', 'Zusammen ergibt das 5x + 1 = 16. Also ist x = 3.')
    ],
    clue: 'K_KOPIE',
    after: [
      ['michael', 'Klick! Und darin … das Gletscherherz!'],
      ['juwelier', 'Nein, nein, nein! Das ist Glas! Eine Kopie! Eine sehr gute Kopie, aber nur eine Kopie!'],
      ['melanie', 'Eine perfekte Glaskopie des gestohlenen Diamanten. Wer bestellt so etwas, und wozu?', 'hand']
    ]
  });

  P.R07 = Object.assign({}, base, {
    nr: 7, title: 'Spuren im Lavendelpulver', kind: 'Suchbild', place: 'Schlafwagen-Gang',
    type: 'choice',
    text: '<p>Seit 23:00 Uhr liegt Lavendelpulver auf dem Teppich. Fünf verschiedene Spuren führen durch den Gang.</p><p><b>Welche Spur stammt nicht von einem Schuh?</b></p>',
    cfg: {
      cols: 3,
      options: [
        { id: 'sneaker', label: 'Spur A', art: () => AE.Art.track.sneaker(), why: 'Grosse Profilsohle: Das sind Michaels Turnschuhe.' },
        { id: 'heel', label: 'Spur B', art: () => AE.Art.track.heel(), why: 'Kleiner Absatz: ein Damenschuh.' },
        { id: 'men', label: 'Spur C', art: () => AE.Art.track.men(), why: 'Sohle und Absatz: ein Herrenschuh.' },
        { id: 'sock', label: 'Spur D', art: () => AE.Art.track.sock() },
        { id: 'boot', label: 'Spur E', art: () => AE.Art.track.boot(), why: 'Grobes Zickzack-Profil: ein Arbeitsstiefel.' }
      ],
      answer: 'sock'
    },
    hints: [
      H('michael', 'Die grossen Profilsohlen sind meine, die kannst du streichen.'),
      H('melanie', 'Eine Spur hat keine Sohle und kein Profil.'),
      H('melanie', 'Sieh dir die Zehen an. Bei welcher Spur kann man sie erkennen?')
    ],
    clue: 'K_SOCKEN',
    after: [
      ['melanie', 'Keine Sohle, kein Absatz, aber Zehen. Jemand ist auf Socken oder Strümpfen gegangen.', 'hand'],
      ['michael', 'Die Spur kommt vom Speisewagen-Ende, geht bis zu Abteil 4 … und wieder zurück!'],
      ['melanie', 'Leise wie eine Katze. Und das Lavendelpulver steckt jetzt im Stoff. Das merken wir uns.']
    ]
  });

  P.R08 = Object.assign({}, base, {
    nr: 8, title: 'Der Zettel des Fremden', kind: 'Logik', place: 'Abteil 1',
    type: 'decode',
    text: '<p>Auf dem Zettel steht eine Geheimschrift. In der Ecke steht klein: <b>A=D</b>.</p><p>Tippe ein Feld an und wähle unten den richtigen Buchstaben. Gleiche Zeichen bekommen automatisch denselben Buchstaben.</p>',
    cfg: {
      words: [['J', 'U', 'D', 'H', 'I', 'L', 'Q'], ['E', 'H', 'R', 'E', 'D', 'F', 'K', 'W', 'H', 'Q']],
      plain: 'GRAEFIN BEOBACHTEN',
      propagate: true,
      given: { D: 'A' },
      table: AE.Art.strangerNote()
    },
    hints: [
      H('michael', 'A=D … Das ist irgendwie verschoben, oder?'),
      H('melanie', 'Jeder Buchstabe ist um gleich viele Stellen im Alphabet verschoben.'),
      H('melanie', 'Geh bei jedem Buchstaben 3 Stellen zurück: J wird zu G, U wird zu R …')
    ],
    clue: 'K_FREMDER',
    after: [
      ['michael', '„Gräfin beobachten“? Unheimlich.'],
      ['melanie', 'Der Fremde beobachtet die Gräfin. Und das klingt wie ein Auftrag.', 'hand'],
      ['fremder', '(zieht den Hut tiefer ins Gesicht)']
    ]
  });

  P.R09 = Object.assign({}, base, {
    nr: 9, title: 'Wer lügt?', kind: 'Logik', place: 'Schlafwagen-Gang',
    type: 'choice',
    text: '<p><b>Genau einer</b> der drei lügt.</p><ul><li>Juwelier: „Der Schaffner lügt.“</li><li>Schaffner: „Ich war die ganze Zeit auf meinem Posten im Gang.“</li><li>Fremder (schreibt): „Der Juwelier sagt die Wahrheit.“</li></ul><p><b>Wer lügt?</b></p>',
    cfg: {
      cols: 3,
      options: [
        { id: 'juwelier', label: 'Juwelier', art: () => AE.Art.portrait('juwelier'), why: 'Dann würde auch der Fremde lügen. Das wären zwei Lügner.' },
        { id: 'schaffner', label: 'Schaffner', art: () => AE.Art.portrait('schaffner') },
        { id: 'fremder', label: 'Fremder', art: () => AE.Art.portrait('fremder'), why: 'Dann würde auch der Juwelier lügen. Das wären zwei Lügner.' }
      ],
      answer: 'schaffner'
    },
    hints: [
      H('michael', 'Nimm einfach an, einer lügt, und schau, ob es aufgeht.'),
      H('melanie', 'Der Fremde und der Juwelier sagen entweder beide die Wahrheit oder lügen beide.'),
      H('melanie', 'Zwei Lügner sind verboten. Also sagen die beiden die Wahrheit.')
    ],
    clue: 'K_SCHAFFNER',
    after: [
      ['melanie', 'Herr Wäfler, Sie waren nicht auf Ihrem Posten.', 'hand'],
      ['schaffner', '…'],
      ['schaffner', 'Also gut. Ich war im Gepäckwagen. Nur kurz! Ich fahre seit Wochen Doppelschichten.'],
      ['michael', 'Im Gepäckwagen? Was macht man denn da um Mitternacht?'],
      ['schaffner', 'Das … sehen Sie am besten selbst. Die Küche und der Gepäckwagen sind ab jetzt offen.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 2); }
  });

  P.R10 = Object.assign({}, base, {
    nr: 10, title: 'Die Versicherungs\u00ADpolice', kind: 'Schiebepuzzle', place: 'Abteil 4',
    type: 'slide',
    text: '<p>Ein zerschnittenes Dokument aus der Handtasche. Tippe ein Teil neben der Lücke an, um es zu verschieben.</p><p><b>Setz das Dokument wieder zusammen.</b></p>',
    cfg: { n: 3, seed: 1910, moves: 60, art: () => AE.Art.policyDoc() },
    hints: [
      H('michael', 'Mach zuerst die obere Reihe fertig und rühr sie dann nicht mehr an.'),
      H('melanie', 'Danach die linke Spalte. Der Rest geht fast von allein.'),
      H('melanie', 'Das Teil mit dem roten Stempel gehört unten rechts hin.')
    ],
    clue: 'K_POLICE',
    after: [
      ['michael', 'Fünf Millionen Franken! Dafür könnte ich mir … alles kaufen. Zweimal.'],
      ['melanie', 'Und die Summe wurde erst vor drei Wochen erhöht. Ein seltsamer Zufall.', 'hand']
    ]
  });

  P.R11 = Object.assign({}, base, {
    nr: 11, title: 'Der zerrissene Brief', kind: 'Puzzle', place: 'Abteil 4',
    type: 'tiles',
    text: '<p>Sechs Schnipsel aus dem Papierkorb. <b>Leg den Brief wieder richtig zusammen.</b></p>',
    cfg: { cols: 3, rows: 2, art: () => AE.Art.bankLetter(), start: [[4, 2], [2, 0], [5, 1], [0, 0], [3, 2], [1, 0]] },
    hints: [
      H('michael', 'Die Teile mit geradem Rand gehören aussen hin.'),
      H('melanie', 'Der Briefkopf mit dem Bankwappen kommt nach oben links.'),
      H('melanie', 'Achte darauf, dass die Zeilen durchlaufen. Zwei Teile stehen auf dem Kopf, eines liegt quer.')
    ],
    clue: 'K_MAHNUNG',
    after: [
      ['michael', '„Letzte Mahnung“. 3,2 Millionen Schulden! Die Gräfin ist ja pleite!'],
      ['melanie', 'Pleite, ein hoch versicherter Diamant und eine Glaskopie. Das passt erstaunlich gut zusammen.', 'hand'],
      ['michael', 'Moment … glaubst du, sie hat sich selbst bestohlen?'],
      ['melanie', 'Ich glaube noch gar nichts. Ich sammle.']
    ]
  });
})();

/* ================= HINWEISE ================= */
Object.assign(AE.DATA.clues, {
  K_KOPIE: { title: 'Eine Glaskopie', text: 'Im Koffer des Juweliers liegt eine perfekte Glaskopie des Gletscherherzens. Für wen hat er sie gemacht?' },
  K_SOCKEN: { title: 'Spur auf Strümpfen', text: 'Jemand schlich auf Socken oder Strümpfen zum Tresor, vom Speisewagen-Ende her bis zu Abteil 4 und zurück. Im Stoff muss noch Lavendelpulver stecken.' },
  K_FREMDER: { title: 'Der Fremde beobachtet', text: 'Der Zettel des Fremden heisst entschlüsselt „GRÄFIN BEOBACHTEN“. Er beobachtet die Gräfin, offenbar im Auftrag.' },
  K_SCHAFFNER: { title: 'Der Schaffner log', text: 'Der Schaffner war während des Stromausfalls NICHT auf seinem Posten im Gang. Er gibt zu, im Gepäckwagen gewesen zu sein.' },
  K_POLICE: { title: 'Die Versicherung', text: 'Das Gletscherherz ist bei der Firnhorn-Versicherung für 5 Millionen Franken versichert. Die Summe wurde vor 3 Wochen erhöht.' },
  K_MAHNUNG: { title: 'Letzte Mahnung', text: 'Die Bank verlangt von der Gräfin 3,2 Millionen Franken. Sie hat grosse Schulden.' }
});

/* ================= OFFENE FRAGEN ================= */
AE.DATA.questions.push(
  { id: 'Q8', text: 'Wer ging auf Strümpfen zum Tresor?', show: () => AE.solved('R07'), done: () => AE.solved('R27') },
  { id: 'Q9', text: 'Für wen hat der Juwelier die Glaskopie gemacht?', show: () => AE.solved('R06'), done: () => AE.solved('R21'), answer: 'Für die Gräfin selbst.' },
  { id: 'Q10', text: 'Für wen arbeitet der Fremde?', show: () => AE.solved('R08'), done: () => AE.solved('R20'), answer: 'Für die Firnhorn-Versicherung.' },
  { id: 'Q11', text: 'Was hat der Schaffner im Gepäckwagen gemacht?', show: () => AE.solved('R09'), done: () => AE.solved('R14'), answer: 'Er hat geschlafen und den Stromausfall verpasst.' }
);
AE.DATA.questions.find((q) => q.id === 'Q6').done = () => AE.solved('R09');
AE.DATA.questions.find((q) => q.id === 'Q6').answer = 'Wohl dem Schaffner. Er war nicht auf seinem Posten.';

/* ================= STECKBRIEF-EINTRÄGE ================= */
AE.DATA.facts.push(
  { who: 'juwelier', text: 'Im Koffer liegt eine perfekte Glaskopie des Gletscherherzens. Für wen, verrät er nicht.', show: () => AE.solved('R06') },
  { who: 'fremder', text: 'Beobachtet die Gräfin, offenbar im Auftrag („GRÄFIN BEOBACHTEN“).', show: () => AE.solved('R08') },
  { who: 'schaffner', text: 'Hat gelogen: Er war während des Stromausfalls im Gepäckwagen, nicht im Gang.', show: () => AE.solved('R09') },
  { who: 'graefin', text: 'Der Diamant ist für 5 Millionen versichert. Die Summe wurde vor 3 Wochen erhöht.', show: () => AE.solved('R10') },
  { who: 'graefin', text: 'Hat 3,2 Millionen Franken Schulden bei der Bank („Letzte Mahnung“).', show: () => AE.solved('R11') }
);
;
/* Alpen-Express – Kapitel 3 „Hinter den Kulissen“
   Inhalt (Dialoge, Rätsel, Hinweise) getrennt vom Code. */

AE.DATA.chapters[3] = {
  nr: 3,
  title: 'Hinter den Kulissen',
  puzzles: ['R12', 'R13', 'R14', 'R15', 'R16', 'R17'],
  startScene: 'kueche',
  wagons: {
    speise: { scene: 'speisewagen', open: () => true },
    schlaf: { scene: 'gang', open: () => true },
    kueche: { scene: 'kueche', open: () => true },
    gepaeck: { scene: 'gepaeck', open: () => true }
  },
  lockedText: 'Die Lokomotive? Da lässt uns der Lokführer noch nicht hin.',
  intro: [
    ['koch', 'Sacré bleu! Wer lässt hier Detektive in meine Küche? Ich habe zehn Gäste und kein Fondue!'],
    ['michael', 'Wir sind ganz leise. Und wir essen auch nichts. Fast nichts.'],
    ['melanie', 'Hinter der Küche liegt der Gepäckwagen, wo der Schaffner angeblich nur kurz war. Beides sehen wir uns an.']
  ],
  objective: function () {
    const list = [];
    if (!AE.solved('R12')) list.push('Hilf dem Koch in der Küche mit seinem Rezept.');
    else if (!AE.solved('R13')) list.push('Durchsuche das Gewürzregal in der Küche.');
    if (!AE.solved('R14')) list.push('Im Gepäckwagen ist der Weg zur Schlafecke verstellt.');
    if (!AE.solved('R15')) list.push('Prüfe den Sicherungskasten im Gepäckwagen.');
    if (!AE.solved('R16')) list.push('Wem gehört der graue Koffer im Gepäcknetz?');
    if (!AE.solved('R17')) list.push('Ein Kaffeesack im Gepäckwagen ist schwerer als die anderen.');
    return list.length ? list : ['Kapitel 3 ist gelöst!'];
  },
  outro: [
    ['melanie', 'Der Schaffner hat geschlafen, der Koch schmuggelt Trüffel, der Fremde fotografiert die Gräfin … und die Notlampe wurde absichtlich lahmgelegt.'],
    ['michael', 'Jemand wusste also schon vorher, dass es dunkel wird. Aber woher?'],
    ['melanie', 'Das erfahren wir dort, wo man die Strecke am besten kennt: vorne auf der Lokomotive.']
  ]
};

/* ================= SZENEN ================= */
AE.DATA.scenes.kueche = {
  wagon: 'kueche',
  title: 'Küche',
  svgChars: true,
  art: () => AE.Art.room({
    wall: '#7a4824', floor: '#3a2a20',
    props: [
      ['window', [600, 260, 290, 220]], ['shelf', [1300, 0, 236, 560]], ['door', [1040, 200, 250, 610]],
      ['table', [460, 610, 620, 300]], ['suitcase', [1240, 760, 190, 220], { color: '#d8c8a0' }], ['shelf', [0, 440, 520, 580]]
    ],
    extra: () => AE.Art.signLeft(6, 600, 1, 'Gepäckwagen') + AE.Art.signRight(470, 600, 1, 'Speisewagen')
  }),
  ext: { top: '#efdfb6', bottom: '#3a2a20' },
  bild: {
    name: 'kueche',
    focusX: 820,
    overlay: () => AE.Art.signLeft(24, 900, 1.6, 'Gepäckwagen') + AE.Art.signRight(1352, 900, 1.6, 'Speisewagen'),
    chars: [{ id: 'koch', x: 905, y: 335, s: 2.0, clip: 640 }],
    coins: { c_k_topf: [960, 160], c_k_mehl: [1150, 950], c_k_fenster: [640, 455] },
    spots: {
      herd: [0, 440, 520, 440],
      fenster: [600, 250, 300, 240],
      kuehlkammer: [1040, 200, 250, 600],
      regal: [1300, 0, 236, 560],
      mehl: [1240, 760, 190, 220],
      tisch: [460, 620, 620, 290],
      koch: [790, 340, 230, 280],
      gepaeck: [0, 880, 330, 144],
      speise: [1340, 880, 196, 144]
    }
  },
  coins: [],
  hotspots: [
    {
      id: 'koch',
      mark: () => !AE.solved('R12') || (AE.solved('R13') && !AE.flag('talk_koch_heft')),
      tap: async (G) => {
        if (!AE.solved('R12')) {
          await G.say([
            ['koch', 'Moret, Gaston Moret. Ich koche seit zwanzig Jahren in diesem Zug, und noch nie war die Küche so voll Polizei!'],
            ['melanie', 'Detektive, Herr Moret. Wo waren Sie während des Stromausfalls?'],
            ['koch', 'Am Herd, wo sonst? Und jetzt helfen Sie mir lieber: Ich habe ein Rezept für 4 Personen, aber 10 Gäste wollen Fondue!']
          ]);
          G.puzzle('R12');
        } else if (AE.solved('R13') && !AE.flag('talk_koch_heft')) {
          await G.say([
            ['melanie', 'Herr Moret, wem gehört dieses Notizheft? Es lag hinter dem Mehl.'],
            ['koch', 'Das? Das ist Lottes Heft. Sie schreibt ständig hinein, wenn sie glaubt, keiner schaut hin.'],
            ['kellnerin', '(kommt herein) Oh! Mein Heft! Bitte, lesen Sie das nicht vor … Das ist ein Krimi. Mein erster. Ich schreibe über die Fahrgäste, weil sie so interessant sind.'],
            ['michael', 'Ein Krimi im Zug, in dem ein Diamant verschwindet? Sehr originell.'],
            ['kellnerin', 'Nein, bei mir verschwindet eine Torte! … Aber jetzt, wo Sie es sagen …']
          ]);
          G.setFlag('talk_koch_heft');
        } else if (AE.solved('R17')) {
          await G.say([['koch', 'Ja, ja, die Trüffel sind meine. Ich habe Schulden, d\'accord. Aber Trüffel schmuggeln ist kein Diamantenraub!']]);
        } else {
          await G.say([['koch', 'Im Dunkeln hörte ich in der Bar ein Tablett scheppern. Lotte, die Arme. Ich habe vor Schreck fast die Suppe versalzen.']]);
        }
      }
    },
    {
      id: 'regal',
      mark: () => AE.solved('R12') && !AE.solved('R13'),
      tap: async (G) => {
        if (!AE.solved('R12')) { await G.say([['koch', 'Finger weg von meinen Gewürzen! Erst das Fondue!']]); return; }
        if (AE.solved('R13')) { await G.say([['michael', 'Das Gewürzregal ist jetzt ordentlicher als je zuvor. Gern geschehen.']]); return; }
        await G.say([
          ['koch', 'Merci! Und jetzt finde ich meine Muskatnuss nicht! In diesem Regal versteckt sich alles vor mir.'],
          ['michael', 'Ich such mit. Ein Regal ist wie eine Weste: Je mehr Fächer, desto mehr verschwindet.']
        ]);
        G.puzzle('R13');
      }
    },
    {
      id: 'herd',
      tap: async (G) => G.say([
        ['michael', 'Der Topf blubbert, die Flammen sind blau. Hier stand der Koch also während des Stromausfalls.'],
        ['melanie', 'Und vom Herd bis zur Bar sind es nur ein paar Schritte. Er konnte das Scheppern gut hören.']
      ])
    },
    {
      id: 'kuehlkammer',
      tap: async (G) => {
        if (AE.solved('R17')) await G.say([['melanie', 'In der Kühlkammer liegt noch mehr Kaffee. Und es riecht verdächtig nach Trüffel.']]);
        else await G.say([['koch', 'Die Kühlkammer bleibt zu! Da drin ist … Käse. Nur Käse!'], ['michael', 'Er sagt „nur Käse“ wie andere „ich habe nichts zu verbergen“.']]);
      }
    },
    { id: 'mehl', tap: async (G) => G.say([['michael', 'Ein Mehlsack. Und Mehl auf dem Boden. Wer hier läuft, hinterlässt weisse Spuren.']]) },
    { id: 'tisch', tap: async (G) => G.say([['michael', 'Frische Karotten, Tomaten, Kräuter. Ob ich eine Karotte … Nein. Konzentration.']]) },
    { id: 'fenster', tap: async (G) => G.say([['melanie', 'Draussen schneit es stärker. Bis zum Ziel sind es noch zwei Stunden.']]) },
    { id: 'gepaeck', tap: async (G) => G.goto('gepaeck') },
    { id: 'speise', tap: async (G) => G.goto('speisewagen') }
  ]
};

AE.DATA.scenes.gepaeck = {
  wagon: 'gepaeck',
  title: 'Gepäckwagen',
  svgChars: true,
  art: () => AE.Art.room({
    wall: '#5a3520', floor: '#4a2f1c',
    props: [
      ['shelf', [0, 0, 620, 560]], ['door', [950, 40, 260, 760]], ['table', [330, 560, 450, 250]],
      ['suitcase', [205, 800, 510, 224], { color: '#3e3a34' }], ['suitcase', [0, 560, 260, 464], { color: '#c8a06a' }],
      ['bed', [1220, 490, 316, 480]], ['shelf', [1310, 0, 226, 180]], ['plain', [625, 115, 200, 215]]
    ],
    extra: () => `<rect x="244" y="74" width="78" height="84" rx="4" fill="#3a3a40" stroke="#3a2a20" stroke-width="2.4"/>` + AE.Art.signRight(470, 600, 1, 'Küche')
  }),
  ext: { top: '#5a3520', bottom: '#4a2f1c' },
  bild: {
    name: 'gepaeckwagen',
    focusX: 700,
    overlay: () => AE.Art.signRight(1352, 890, 1.6, 'Küche'),
    chars: [{ id: 'schaffner', x: 1080, y: 290, h: 530, show: () => AE.state.chapter === 3 }],
    coins: { c_gp_milch: [905, 640], c_gp_netz: [1420, 120], c_gp_tasse: [1505, 690] },
    spots: {
      regale: [0, 0, 620, 300],
      saecke: [0, 560, 240, 464],
      waage: [300, 420, 520, 230],
      sicherung: [625, 115, 200, 215],
      tuer: [950, 40, 260, 760],
      netz: [1310, 0, 226, 180],
      bett: [1220, 490, 316, 400],
      truhe: [205, 800, 510, 224],
      schaffner: [975, 290, 210, 530],
      kueche: [1340, 880, 196, 144]
    }
  },
  coins: [],
  onEnter: async (G) => {
    if (G.once('visit_gepaeck')) {
      await G.say([
        ['michael', 'Koffer, Truhen, Kaffeesäcke. Und es riecht nach … Kaffee. Überraschung.'],
        ['schaffner', 'Ähm. Ja. Hier war ich. Kurz.']
      ]);
    }
  },
  hotspots: [
    {
      id: 'truhe',
      mark: () => !AE.solved('R14'),
      tap: async (G) => {
        if (AE.solved('R14')) { await G.say([['michael', 'Die Truhe ist jetzt draussen. Mein Rücken auch.']]); return; }
        await G.say([
          ['melanie', 'Die Schlafecke dort hinten ist hinter Koffern verbarrikadiert. Interessant, dass jemand so viel Ordnung macht.'],
          ['michael', 'Ich schieb das mal frei. Die grosse Truhe muss zur Tür raus, dann kommen wir durch.']
        ]);
        G.puzzle('R14');
      }
    },
    {
      id: 'bett',
      tap: async (G) => {
        if (!AE.solved('R14')) { await G.say([['michael', 'Da hinten steht ein Bett! Aber der Weg ist mit Koffern zugestellt.']]); G.puzzle('R14'); return; }
        await G.say([['melanie', 'Die Decke ist noch warm, und der Wecker steht auf 23:55 Uhr. Herr Wäfler hat den ganzen Stromausfall verschlafen.']]);
      }
    },
    {
      id: 'sicherung',
      mark: () => !AE.solved('R15'),
      tap: async (G) => {
        if (AE.solved('R15')) { await G.say([['melanie', 'Alle Sicherungen sind wieder drin. Nur die Notlampe im Schlafwagen bleibt dunkel: Ihre Birne fehlt.']]); return; }
        await G.say([
          ['schaffner', 'Seltsam … Eigentlich geht im Schlafwagen bei Stromausfall eine Notlampe an. Heute nicht.'],
          ['michael', 'Der Sicherungskasten ist ein einziges Chaos. Jeder Schalter knipst auch seine Nachbarn um.'],
          ['melanie', 'Dann bringen wir Ordnung hinein. Alle neun Lampen müssen leuchten.']
        ]);
        G.puzzle('R15');
      }
    },
    {
      id: 'netz',
      mark: () => !AE.solved('R16'),
      tap: async (G) => {
        if (AE.solved('R16')) { await G.say([['michael', 'Fernglas und Fotos der Gräfin. Der Fremde nimmt seinen Auftrag ernst.']]); return; }
        await G.say([
          ['michael', 'Vier Koffer im Gepäcknetz. Einer ist grau und hat kein Namensschild.'],
          ['schaffner', 'Ich weiss nur noch ein paar Dinge, wie ich sie eingeladen habe. Ich sage sie Ihnen.']
        ]);
        G.puzzle('R16');
      }
    },
    {
      id: 'saecke',
      mark: () => !AE.solved('R17'),
      tap: async (G) => {
        if (AE.solved('R17')) { await G.say([['michael', 'Acht Säcke Kaffee und ein Sack voller Trüffel. Teurer Kaffee.']]); return; }
        await G.say([
          ['melanie', 'Neun Kaffeesäcke, alle gleich gross. Aber einer ist schwerer, das sieht man an der Naht.'],
          ['michael', 'Und da steht eine Balkenwaage. Der Schaffner sagt, sie hält höchstens zwei Wägungen aus, dann klemmt sie.']
        ]);
        G.puzzle('R17');
      }
    },
    { id: 'waage', tap: async (G) => { if (!AE.solved('R17')) G.puzzle('R17'); else await G.say([['michael', 'Die Waage klemmt jetzt. Wie angekündigt.']]); } },
    { id: 'regale', tap: async (G) => G.say([['melanie', 'Koffer aus aller Welt. Auf einem kleben Etiketten aus Genf, Paris und Brienz.']]) },
    {
      id: 'tuer',
      tap: async (G) => {
        if (AE.state.chapter >= 4) G.goto('lok');
        else await G.say([['schaffner', 'Dahinter geht es zur Lokomotive. Da lässt der Lokführer niemanden hin. Fast niemanden.']]);
      }
    },
    {
      id: 'schaffner',
      hide: () => AE.state.chapter !== 3,
      tap: async (G) => {
        if (AE.solved('R14')) await G.say([['schaffner', 'Ja, ich habe geschlafen. Doppelschichten seit Wochen! Bitte sagen Sie es nicht der Direktion.']]);
        else await G.say([['schaffner', 'Ich war nur ganz kurz hier. Um … nach dem Rechten zu sehen.']]);
      }
    },
    { id: 'kueche', tap: async (G) => G.goto('kueche') }
  ]
};

/* ================= RÄTSEL ================= */
(function () {
  const H = (who, text) => ({ who, text });
  const P = AE.DATA.puzzles;
  const base = { chapter: 3, points: 40, min: 20, penalty: 4, onSolved: async (G) => { await AE.DATA.finishIfDone(G, 3); } };

  P.R12 = Object.assign({}, base, {
    nr: 12, title: 'Das Fondue-Rezept', kind: 'Mathe', place: 'Küche',
    type: 'keypad',
    text: '<p>Fondue für <b>4 Personen</b> braucht <b>600 g Käse</b>.</p><p><b>Wie viel Käse braucht es für 10 Personen?</b> Tipp die Zahl ein.</p>',
    cfg: { answer: '1500', max: 5, suffix: 'g', art: () => AE.Art.recipeCard(), wrongMsg: 'Das reicht nicht für alle. Oder es bleibt zu viel übrig.' },
    hints: [
      H('michael', 'Rechne zuerst aus, wie viel eine Person bekommt.'),
      H('melanie', '600 g geteilt durch 4 Personen.'),
      H('melanie', 'Eine Person bekommt 150 g. Das mal 10.')
    ],
    clue: 'K_KOCH',
    after: [
      ['koch', '1500 Gramm! Magnifique! Sie sind ja besser als mein Lehrling.'],
      ['koch', 'Wissen Sie, als es dunkel wurde, stand ich genau hier am Herd. Und in der Bar hat es fürchterlich gescheppert. Ein ganzes Tablett!'],
      ['melanie', 'Er hat also gehört, wie Lotte in der Bar ein Tablett fallen liess. Das ist ihr Alibi.', 'hand']
    ]
  });

  P.R13 = Object.assign({}, base, {
    nr: 13, title: 'Das Gewürzregal', kind: 'Suchbild', place: 'Küche',
    type: 'hidden',
    text: '<p>Zwischen Töpfen und Gewürzen ist allerlei verschwunden. <b>Finde die 8 Dinge</b> aus der Liste.</p>',
    cfg: {
      art: () => AE.Art.spiceRack(),
      w: 500, h: 420,
      items: [
        { id: 'besen', label: 'Schneebesen', x: 52, y: 92, r: 30 },
        { id: 'knoblauch', label: 'Knoblauch', x: 300, y: 64, r: 28 },
        { id: 'muskat', label: 'Muskatnuss', x: 300, y: 220, r: 24 },
        { id: 'zimt', label: 'Zimtstange', x: 386, y: 118, r: 28 },
        { id: 'pfeffer', label: 'Pfeffermühle', x: 112, y: 270, r: 28 },
        { id: 'zucker', label: 'Zuckerdose', x: 196, y: 314, r: 28 },
        { id: 'lupe', label: 'Lupe (?!)', x: 76, y: 390, r: 28 },
        { id: 'heft', label: 'Notizheft', x: 452, y: 318, r: 28 }
      ]
    },
    hints: [
      H('michael', 'In einer Küche versteckt man Dinge gern dort, wo man selten hinschaut. Ganz oben!'),
      H('melanie', 'Drei Dinge sind fast gleich gefärbt wie die Gewürzgläser daneben.'),
      H('melanie', 'Schau hinter den Mehlsack, und unten links auf den Boden.')
    ],
    clue: 'K_HEFT',
    after: [
      ['michael', 'Die Muskatnuss! Und … eine Lupe? Die gehört doch dem Juwelier!'],
      ['melanie', 'Die hat er wohl beim Abendessen in der Küche vergessen. Viel spannender ist das hier: ein Notizheft hinter dem Mehl.'],
      ['michael', 'Da steht etwas über jeden Fahrgast! „Gräfin: trinkt zu viel Champagner.“ „Juwelier: nervös.“ „Detektivin: zu neugierig.“ Hey!'],
      ['melanie', 'Fragen wir den Koch, wem es gehört.', 'hand']
    ]
  });

  P.R14 = Object.assign({}, base, {
    nr: 14, title: 'Kofferstau', kind: 'Schiebepuzzle', place: 'Gepäckwagen',
    type: 'blocks',
    text: '<p>Koffer lassen sich nur in ihrer Längsrichtung schieben. <b>Bring die goldene Truhe rechts zur Tür hinaus.</b></p>',
    cfg: {
      w: 6, h: 6, exit: { side: 'right', row: 2 },
      pieces: [
        { id: 'T', x: 0, y: 2, len: 2, dir: 'h', target: true },
        { id: 'b', x: 0, y: 4, len: 2, dir: 'v' },
        { id: 'c', x: 3, y: 0, len: 3, dir: 'v' },
        { id: 'd', x: 1, y: 0, len: 2, dir: 'h' },
        { id: 'e', x: 2, y: 3, len: 2, dir: 'v' },
        { id: 'f', x: 4, y: 5, len: 2, dir: 'h' },
        { id: 'g', x: 1, y: 4, len: 2, dir: 'v' },
        { id: 'h', x: 3, y: 4, len: 2, dir: 'h' },
        { id: 'i', x: 5, y: 2, len: 3, dir: 'v' }
      ],
      pieceArt: (p, w, h) => AE.Art.trunkPiece(p, w, h)
    },
    hints: [
      H('michael', 'Die langen Koffer blockieren am meisten. Um die kümmerst du dich zuerst.'),
      H('melanie', 'Der lange senkrechte Koffer in der Mitte muss ganz nach unten. Dafür muss unten Platz sein.'),
      H('melanie', 'Auch der senkrechte Koffer ganz rechts muss ganz nach unten. Der kleine Koffer unter ihm muss dafür nach links.')
    ],
    clue: 'K_SCHLAFPLATZ',
    after: [
      ['michael', 'Geschafft! Und dahinter … ein gemütliches Bett. Mit warmer Decke.'],
      ['melanie', 'Und einem Wecker, gestellt auf 23:55 Uhr. Herr Wäfler, Sie haben den Stromausfall verschlafen.', 'hand'],
      ['schaffner', 'Ich … ja. Ich habe seit drei Wochen keinen freien Tag gehabt. Ich wollte nur zehn Minuten die Augen zumachen.'],
      ['michael', 'Und seinen Knopf hat er schon vorher verloren: im Speisewagen, beim Kaffeeholen um halb zwölf.']
    ]
  });

  P.R15 = Object.assign({}, base, {
    nr: 15, title: 'Der Sicherungskasten', kind: 'Logik', place: 'Gepäckwagen',
    type: 'lights',
    text: '<p>Jeder Schalter knipst seine eigene Lampe <b>und die direkten Nachbarn</b> (oben, unten, links, rechts) um.</p><p><b>Mach alle 9 Lampen an.</b></p>',
    cfg: { n: 3, start: [0, 2, 4, 7], art: () => AE.Art.fuseBox() },
    hints: [
      H('michael', 'Fang oben an und arbeite dich Reihe für Reihe nach unten.'),
      H('melanie', 'Brennt in einer Reihe eine Lampe nicht, drück den Schalter direkt darunter. So wird die obere Reihe hell.'),
      H('melanie', 'Bleibt unten etwas dunkel, fang neu an und drück zuerst eine andere Kombination in der obersten Reihe. Probier die Ecken.')
    ],
    clue: 'K_NOTLAMPE',
    after: [
      ['michael', 'Alle Lampen an! Nur … die Notlampe im Schlafwagen meldet immer noch einen Fehler.'],
      ['schaffner', 'Ich schaue nach. … Die Glühbirne ist weg! Jemand hat sie herausgedreht!'],
      ['melanie', 'Damit es im Schlafwagen während des Stromausfalls wirklich stockdunkel war. Der Diebstahl war geplant.', 'hand']
    ]
  });

  P.R16 = Object.assign({}, base, {
    nr: 16, title: 'Vier Koffer im Netz', kind: 'Logik', place: 'Gepäckwagen',
    type: 'table',
    text: '<p>Vier Koffer liegen im Netz (Platz 1 bis 4 von links).</p><ol><li>Der <b>rote</b> Koffer liegt <b>direkt links</b> vom Koffer des Juweliers.</li><li>Der Koch hat den <b>grünen</b> Koffer, er liegt <b>nicht am Rand</b>.</li><li>Der <b>graue</b> Koffer liegt <b>ganz rechts</b>.</li><li>Die Gräfin hat <b>keinen braunen</b> Koffer, und ihr Koffer liegt <b>links</b> vom Koffer des Kochs.</li></ol>',
    cfg: {
      slots: ['Platz 1', 'Platz 2', 'Platz 3', 'Platz 4'],
      cats: [
        { id: 'farbe', label: 'Farbe', values: [{ id: 'rot', label: 'rot' }, { id: 'braun', label: 'braun' }, { id: 'gruen', label: 'grün' }, { id: 'grau', label: 'grau' }] },
        { id: 'besitzer', label: 'Besitzer', values: [{ id: 'graefin', label: 'Gräfin' }, { id: 'juwelier', label: 'Juwelier' }, { id: 'koch', label: 'Koch' }, { id: 'fremder', label: 'Fremder' }] }
      ],
      solution: { farbe: ['rot', 'braun', 'gruen', 'grau'], besitzer: ['graefin', 'juwelier', 'koch', 'fremder'] },
      slotArt: (vals) => AE.Art.netCase(vals),
      wrongMsg: 'Da passt eine der Regeln noch nicht.'
    },
    hints: [
      H('michael', 'Grau ist schon klar: ganz rechts. Jetzt der Koch.'),
      H('melanie', 'Der Koch liegt auf Platz 2 oder 3. Probier beide Möglichkeiten aus.'),
      H('melanie', 'Liegt der Koch auf Platz 2, ist die Gräfin auf Platz 1 und rot. Wo wäre dann der Juwelier?')
    ],
    clue: 'K_FERNGLAS',
    after: [
      ['michael', 'Der graue Koffer gehört dem Fremden. Und er ist nicht abgeschlossen …'],
      ['melanie', 'Ein Fernglas und Fotos. Lauter Fotos der Gräfin: beim Einsteigen, beim Essen, vor ihrem Abteil.', 'hand'],
      ['michael', 'Entweder ist er ein grosser Fan, oder er arbeitet für jemanden.']
    ]
  });

  P.R17 = Object.assign({}, base, {
    nr: 17, title: 'Die Kaffeesack-Waage', kind: 'Logik', place: 'Gepäckwagen',
    type: 'weigh',
    text: '<p>Neun gleich aussehende Kaffeesäcke. <b>Einer ist schwerer.</b> Die Waage hält nur <b>2 Wägungen</b> aus.</p><p>Tippe einen Sack an, um ihn links, rechts oder wieder neben die Waage zu legen. Dann „Wiegen“. Zum Schluss den schweren Sack wählen.</p>',
    cfg: { n: 9, weighings: 2 },
    hints: [
      H('michael', 'Zwei Haufen sind zu wenig. Wie wär\'s mit drei?'),
      H('melanie', 'Teile die Säcke in drei Gruppen zu je 3. Leg zwei Gruppen auf die Waage.'),
      H('melanie', 'Bleibt die Waage im Gleichgewicht, ist der schwere Sack in der Gruppe daneben. Danach wiegst du aus der richtigen Gruppe 1 gegen 1.')
    ],
    clue: 'K_TRUEFFEL',
    after: [
      ['michael', 'Der schwere Sack! Da drin ist kein Kaffee … das sind schwarze Knollen. Kartoffeln?'],
      ['melanie', 'Trüffel. Sehr teure Trüffel, ohne Zollstempel.', 'hand'],
      ['koch', '(aus der Küche) Ah … die … die sind für die Sauce! Und vielleicht ein bisschen für den Verkauf. Ich habe Schulden beim Kartenspiel, voilà!']
    ]
  });
})();

/* ================= HINWEISE ================= */
Object.assign(AE.DATA.clues, {
  K_KOCH: { title: 'Das Scheppern in der Bar', text: 'Der Koch stand während des Stromausfalls am Herd. Er hörte in der Bar ein Tablett scheppern. Das gibt der Kellnerin ein Alibi.' },
  K_HEFT: { title: 'Lottes Notizheft', text: 'Hinter dem Mehl lag ein Heft mit Notizen über alle Fahrgäste. Es gehört der Kellnerin: Sie schreibt heimlich einen Krimi.' },
  K_SCHLAFPLATZ: { title: 'Der Schaffner schlief', text: 'Im Gepäckwagen ist der Schlafplatz des Schaffners, die Decke noch warm, der Wecker auf 23:55 gestellt. Er hat den Stromausfall verschlafen.' },
  K_NOTLAMPE: { title: 'Die Notlampe', text: 'Die Notlampe im Schlafwagen ging nicht an: Ihre Glühbirne wurde herausgedreht. Der Diebstahl war geplant!' },
  K_FERNGLAS: { title: 'Der graue Koffer', text: 'Im grauen Koffer des Fremden: ein Fernglas und viele Fotos der Gräfin.' },
  K_TRUEFFEL: { title: 'Geschmuggelte Trüffel', text: 'Im schweren Kaffeesack stecken geschmuggelte Trüffel. Der Koch hat Spielschulden und braucht dringend Geld.' }
});

/* ================= OFFENE FRAGEN ================= */
AE.DATA.questions.push(
  { id: 'Q12', text: 'Wer hat die Glühbirne der Notlampe herausgedreht, und wo ist sie?', show: () => AE.solved('R15'), done: () => AE.solved('R22'), answer: 'Die Birne lag im Kohlentender der Lok.' },
  { id: 'Q13', text: 'Woher wusste der Dieb, dass es im Tunnel dunkel wird?', show: () => AE.solved('R15'), done: () => AE.solved('R18'), answer: 'Das Licht geht im Firnloch auf jeder Fahrt aus.' }
);

/* ================= STECKBRIEF-EINTRÄGE ================= */
AE.DATA.facts.push(
  { who: 'koch', text: 'Alibi: stand am Herd. Hörte während des Stromausfalls in der Bar ein Tablett scheppern.', show: () => AE.solved('R12') },
  { who: 'koch', text: 'Schmuggelt Trüffel in Kaffeesäcken. Hat Spielschulden.', show: () => AE.solved('R17') },
  { who: 'kellnerin', text: 'Schreibt heimlich einen Krimi und macht sich Notizen über alle Fahrgäste.', show: () => AE.flag('talk_koch_heft') },
  { who: 'kellnerin', text: 'Der Koch hörte in der Bar ihr Tablett scheppern. Das stützt ihr Alibi.', show: () => AE.solved('R12') },
  { who: 'schaffner', text: 'Hat den Stromausfall im Gepäckwagen verschlafen (Wecker auf 23:55).', show: () => AE.solved('R14') },
  { who: 'fremder', text: 'Im grauen Koffer: Fernglas und Fotos der Gräfin.', show: () => AE.solved('R16') }
);
;
/* Alpen-Express – Kapitel 4 „Unter Dampf“
   Inhalt (Dialoge, Rätsel, Hinweise) getrennt vom Code. */

AE.DATA.chapters[4] = {
  nr: 4,
  title: 'Unter Dampf',
  puzzles: ['R18', 'R19', 'R20', 'R21', 'R22', 'R23'],
  startScene: 'lok',
  wagons: {
    lok: { scene: 'lok', open: () => true },
    speise: { scene: 'speisewagen', open: () => true },
    schlaf: { scene: 'gang', open: () => true },
    kueche: { scene: 'kueche', open: () => true },
    gepaeck: { scene: 'gepaeck', open: () => true }
  },
  lockedText: 'Der Aussichtswagen ist noch verschlossen.',
  intro: [
    ['michael', 'Die Lokomotive! Heiss, laut, und überall Hebel. Ich fass nichts an. Versprochen.'],
    ['melanie', 'Der Lokführer hat uns fünf Minuten gegeben. Er sagt, die Strecke kennt niemand so gut wie seine Maschine.'],
    ['melanie', 'Der Fahrtenschreiber links zeichnet jede Fahrt auf. Fangen wir dort an.']
  ],
  objective: function () {
    const list = [];
    if (!AE.solved('R18')) list.push('Lies den Fahrtenschreiber auf der Lok.');
    if (!AE.solved('R19')) list.push('Hilf beim Manometer auf der Lok.');
    if (!AE.solved('R20')) list.push('Am Telegrafen auf der Lok kommt ein Telegramm an.');
    if (!AE.solved('R22')) list.push('Im Kohlentender der Lok glänzt etwas.');
    if (!AE.solved('R21')) list.push('Vergleiche in Abteil 3 die Kopie mit dem echten Diamanten.');
    if (list.length) return list;
    if (!AE.solved('R23')) return ['Frag den Schaffner im Speisewagen nach den Wegen im Zug.'];
    return ['Kapitel 4 ist gelöst!'];
  },
  outro: [],

  scenes: {
    speisewagen: {
      chars: [{ id: 'schaffner', x: 1075, y: 318, s: 1.6, clip: 540 }],
      hotspots: [
        {
          id: 'schaffner',
          hide: () => false,
          mark: () => ['R18', 'R19', 'R20', 'R21', 'R22'].every((id) => AE.solved(id)) && !AE.solved('R23'),
          tap: async (G) => {
            if (AE.solved('R23')) { await G.say([['schaffner', 'Ich kenne jeden Meter dieses Zuges. Fragen Sie nur.']]); return; }
            if (!['R18', 'R19', 'R20', 'R21', 'R22'].every((id) => AE.solved(id))) {
              await G.say([['schaffner', 'Ich bin wieder hellwach, versprochen. Wenn Sie etwas über die Wege im Zug wissen wollen, fragen Sie mich, wenn Sie so weit sind.']]);
              return;
            }
            await G.say([
              ['melanie', 'Herr Wäfler, wie weit ist es von den einzelnen Plätzen bis zum Abteil 4?'],
              ['schaffner', 'Von der Bar 25 Meter, vom Tisch der Gräfin 28, von der Küche 35, vom Gepäckwagen 60. Und von Abteil 3 nur 3 Meter.'],
              ['michael', 'Im Dunkeln und auf Strümpfen läuft man langsam. Ich schätze einen halben Meter pro Sekunde.'],
              ['melanie', 'Und das Licht war genau drei Minuten aus. Rechnen wir.']
            ]);
            G.puzzle('R23');
          }
        }
      ]
    },
    gang: {
      hotspots: [
        { id: 'schaffner', hide: () => true }
      ]
    },
    abteil3: {
      hotspots: [
        {
          id: 'koffer',
          mark: () => !AE.solved('R21'),
          tap: async (G) => {
            if (AE.solved('R21')) { await G.say([['melanie', 'Die Kopie ist gut, aber nicht gut genug. Die Gräfin hat sie selbst bestellt.']]); return; }
            await G.say([
              ['melanie', 'Herr Sandoz, ich möchte Ihre Kopie mit diesem Foto vergleichen. Es zeigt das echte Gletscherherz unter der Lupe.'],
              ['juwelier', 'Bitte sehr. Sie werden keinen Unterschied finden. Ich bin der Beste in Genf!'],
              ['michael', 'Und der Bescheidenste.']
            ]);
            G.puzzle('R21');
          }
        }
      ]
    }
  }
};

/* ================= SZENE: Lokomotive ================= */
AE.DATA.scenes.lok = {
  wagon: 'lok',
  title: 'Lokomotive',
  svgChars: true,
  art: () => AE.Art.room({
    wall: '#3a2a20', floor: '#2a1d14', ceiling: '#4a3a30',
    props: [
      ['window', [270, 170, 250, 290]], ['shelf', [0, 480, 380, 260]], ['plain', [600, 60, 500, 260]],
      ['shelf', [1215, 280, 321, 320]], ['table', [0, 220, 260, 230]]
    ],
    extra: () => `<rect x="296" y="420" width="94" height="80" rx="40" fill="#e8601a" stroke="#3a2a20" stroke-width="3"/>${[255, 300, 345, 390].map((x) => `<circle cx="${x}" cy="90" r="20" fill="#f3ead6" stroke="#c99a3b" stroke-width="4"/>`).join('')}` + AE.Art.signRight(470, 600, 1, 'Gepäckwagen')
  }),
  ext: { top: '#4a3a30', bottom: '#2a1d14' },
  bild: {
    name: 'lokomotive',
    focusX: 760,
    overlay: () => AE.Art.signRight(1352, 880, 1.6, 'Gepäckwagen'),
    chars: [],
    coins: { c_l_lampe: [205, 180], c_l_sofa: [250, 920], c_l_tuch: [1460, 700] },
    spots: {
      fenster: [270, 170, 250, 290],
      fahrtenschreiber: [0, 220, 260, 240],
      telegraf: [0, 480, 380, 260],
      manometer: [600, 60, 500, 260],
      feuer: [760, 640, 230, 200],
      schaufel: [1180, 470, 170, 380],
      tender: [1215, 280, 321, 320],
      gepaeck: [1340, 870, 196, 154]
    }
  },
  coins: [],
  hotspots: [
    {
      id: 'fahrtenschreiber',
      mark: () => !AE.solved('R18'),
      tap: async (G) => {
        if (AE.solved('R18')) { await G.say([['melanie', 'Von 23:47 bis 23:50 im Dunkeln. Auf jeder einzelnen Fahrt.']]); return; }
        await G.say([
          ['michael', 'Der Fahrtenschreiber. Eine Linie, die rauf und runter geht. Wie mein Blutzucker.'],
          ['melanie', 'Er zeigt die Geschwindigkeit im Tunnel. Und der Lokführer hat uns etwas Wichtiges verraten: Unter 30 km/h lädt der Achsgenerator nicht, dann geht das Licht aus.']
        ]);
        G.puzzle('R18');
      }
    },
    {
      id: 'manometer',
      mark: () => !AE.solved('R19'),
      tap: async (G) => {
        if (AE.solved('R19')) { await G.say([['michael', '42. Die Antwort auf alles. Auch auf Dampfdruck, offenbar.']]); return; }
        await G.say([
          ['michael', 'Der Heizer hat eine Liste mit Druckwerten. Den nächsten Wert braucht er sofort, sonst pfeift der Kessel.'],
          ['melanie', 'Und dafür erzählt er uns, wer die Strecke so gut kennt wie er.']
        ]);
        G.puzzle('R19');
      }
    },
    {
      id: 'telegraf',
      mark: () => !AE.solved('R20'),
      tap: async (G) => {
        if (AE.solved('R20')) { await G.say([['melanie', 'Henri Falk, Versicherungsdetektiv. Der stille Herr hat endlich einen Namen.']]); return; }
        await G.say([
          ['michael', 'Der Telegraf tickt! Kurz, lang, kurz … Da kommt ein Telegramm an.'],
          ['melanie', 'Adressiert an „Abteil 1“. Das ist der Fremde. Schreiben wir mit.']
        ]);
        G.puzzle('R20');
      }
    },
    {
      id: 'tender',
      mark: () => !AE.solved('R22'),
      tap: async (G) => {
        if (AE.solved('R22')) { await G.say([['michael', 'Mehr Kohle als Glühbirnen. Jetzt jedenfalls.']]); return; }
        await G.say([
          ['melanie', 'Da, zwischen der Kohle. Etwas Glänzendes, in ein Tuch gewickelt.'],
          ['michael', 'Ich wusste, ich hätte Handschuhe einpacken sollen. Die Brocken klemmen. Ich muss sie geschickt verschieben, damit es unten rausfällt.']
        ]);
        G.puzzle('R22');
      }
    },
    { id: 'feuer', tap: async (G) => G.say([['michael', 'Wer hier etwas verbrennt, ist es los. Gut, dass der Dieb den Diamanten nicht verbrennen kann.']]) },
    { id: 'schaufel', tap: async (G) => G.say([['melanie', 'Eine Kohlenschaufel. Der Heizer schaufelt jede Viertelstunde nach.']]) },
    { id: 'fenster', tap: async (G) => G.say([['michael', 'Schienen, Schnee, und vorne gleich wieder ein Tunnel. Ich hasse Tunnel inzwischen.']]) },
    { id: 'gepaeck', tap: async (G) => G.goto('gepaeck') }
  ]
};

/* ================= RÄTSEL ================= */
(function () {
  const H = (who, text) => ({ who, text });
  const P = AE.DATA.puzzles;
  const base = { chapter: 4, points: 50, min: 25, penalty: 5 };
  const MORSE = AE.Art.MORSE;
  const morseWords = (plain) => plain.split(' ').map((w) => w.split('').map((c) => MORSE[c]));

  P.R18 = Object.assign({}, base, {
    nr: 18, title: 'Der Fahrtenschreiber', kind: 'Mathe', place: 'Lokomotive',
    type: 'time4',
    text: `<p>Der Zug fährt um <b>23:44</b> mit <b>60 km/h</b> in den Tunnel. Nach <b>3 km</b> beginnt die Steilstrecke „Firnloch“: <b>1 km</b> lang, nur <b>20 km/h</b>. Unter 30 km/h geht das Licht aus.</p><p><b>Wann geht das Licht wieder an?</b></p>${AE.Art.tachoStrip()}`,
    cfg: { answer: '2350', clock: [11, 44] },
    hints: [
      H('michael', '60 km/h heisst: 1 km pro Minute. Praktisch!'),
      H('melanie', 'Rechne zuerst aus, wann die Steilstrecke beginnt. Das sollte dir bekannt vorkommen.'),
      H('melanie', 'Das Firnloch beginnt um 23:47. Bei 20 km/h braucht man für 1 km genau 3 Minuten.')
    ],
    clue: 'K_FIRNLOCH',
    after: [
      ['melanie', '23:47 bis 23:50. Genau die Zeit des Stromausfalls.', 'hand'],
      ['michael', 'Und das passiert auf jeder Fahrt? Jedes Mal an derselben Stelle?'],
      ['melanie', 'Jedes Mal. Wer das wusste, konnte den Diebstahl auf die Sekunde planen.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 4); }
  });

  P.R19 = Object.assign({}, base, {
    nr: 19, title: 'Das Manometer', kind: 'Zahlen', place: 'Lokomotive',
    type: 'keypad',
    text: '<p>Der Heizer braucht den nächsten Druckwert:</p><p style="font-size:1.4em;text-align:center"><b>2 – 6 – 12 – 20 – 30 – ?</b></p>',
    cfg: { answer: '42', max: 3, art: () => AE.Art.gauges(), wrongMsg: 'Der Kessel pfeift empört.' },
    hints: [
      H('michael', 'Schau mal, wie gross die Sprünge sind.'),
      H('melanie', 'Die Abstände zwischen den Zahlen wachsen gleichmässig.'),
      H('melanie', '+4, +6, +8, +10 … und dann?')
    ],
    clue: 'K_STRECKE',
    after: [
      ['michael', 'Der Heizer sagt: Vom Firnloch weiss kaum jemand. Die Fahrgäste merken nur, dass kurz das Licht flackert.'],
      ['melanie', 'Aber wer die Strecke oft fährt, kennt es genau: der Schaffner, der Koch, die Kellnerin … und die Gräfin, die jedes Jahr mitfährt.', 'hand']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 4); }
  });

  P.R20 = Object.assign({}, base, {
    nr: 20, title: 'Das Telegramm', kind: 'Logik', place: 'Lokomotive',
    type: 'decode',
    text: '<p>Ein Telegramm im Morsecode. Lies jedes Zeichen in der Tabelle nach. <b>Gleiche Zeichen</b> bekommen automatisch denselben Buchstaben.</p>',
    cfg: {
      words: morseWords('FALK STOP VERDACHT GRAEFIN BESTAETIGEN STOP FIRNHORN'),
      plain: 'FALK STOP VERDACHT GRAEFIN BESTAETIGEN STOP FIRNHORN',
      propagate: true,
      tokClass: 'morse',
      table: AE.Art.morseTable()
    },
    hints: [
      H('michael', 'Kurz, lang … wie mein Schlaf diese Nacht.'),
      H('melanie', 'Jedes Kästchen ist ein Buchstabe. Ein Punkt ist kurz, ein Strich lang. Fang mit den kurzen Zeichen an.'),
      H('melanie', 'Das erste Wort ist ein Name mit 4 Buchstaben. Das zweite Wort steht in Telegrammen für einen Punkt.')
    ],
    clue: 'K_FALK',
    after: [
      ['michael', '„Falk, Stop, Verdacht Gräfin bestätigen, Stop, Firnhorn.“ Firnhorn? Wie die Versicherung!'],
      ['fremder', '(steht plötzlich hinter Ihnen) … Also gut. Sie haben es herausgefunden.'],
      ['fremder', 'Henri Falk, Detektiv der Firnhorn-Versicherung. Die Gräfin hat ihren Diamanten vor drei Wochen höher versichert. Wir dachten, sie will einen Diebstahl vortäuschen.'],
      ['michael', 'Er kann ja reden!'],
      ['fremder', 'Während des Stromausfalls sass ich im Aussichtswagen, direkt an der Tür zum Schlafwagen. Sie blieb zu, ich hätte es gehört. Der Dieb kam also vom anderen Ende: vom Speisewagen her.'],
      ['melanie', 'Das passt zur Strumpfspur im Lavendelpulver.', 'hand']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 4); }
  });

  P.R21 = Object.assign({}, base, {
    nr: 21, title: 'Echt oder falsch?', kind: 'Bilderrätsel', place: 'Abteil 3',
    type: 'spotdiff',
    text: '<p>Unter Melanies Lupe: links ein Foto des echten Gletscherherzens, rechts die Kopie aus dem Koffer. <b>Finde die 6 Unterschiede.</b></p>',
    cfg: {
      labels: ['Echtes Gletscherherz (Foto)', 'Kopie aus dem Koffer'],
      before: () => AE.Art.diamond(false),
      after: () => AE.Art.diamond(true),
      w: 300, h: 220,
      diffs: [
        { x: 150, y: 158, r: 18 },
        { x: 128, y: 112, r: 16 },
        { x: 174, y: 98, r: 24 },
        { x: 215, y: 63, r: 18 },
        { x: 150, y: 204, r: 22 },
        { x: 204, y: 148, r: 16 }
      ]
    },
    hints: [
      H('michael', 'Für mich sehen die gleich aus. Darum hab ich ja dich.'),
      H('melanie', 'Zwei Unterschiede sind in der Mitte des Steins, einer ganz unten.'),
      H('melanie', 'Das echte Gletscherherz hat einen winzigen Einschluss, der wie eine Schneeflocke aussieht.')
    ],
    clue: 'K_KOPIE_GRAEFIN',
    after: [
      ['melanie', 'Sechs Unterschiede, Herr Sandoz. Und ganz unten: Ihre eigene Signatur statt der des alten Goldschmieds.'],
      ['juwelier', '… Ich gebe auf. Die Gräfin hat die Kopie bei mir bestellt. Sie wollte den echten Stein heimlich verkaufen und die Kopie behalten, damit niemand merkt, dass sie pleite ist.'],
      ['michael', 'Und dann wird ihr der echte Stein gestohlen, bevor sie ihn verkaufen kann. Das nenn ich Pech.'],
      ['melanie', 'Pech, oder jemand wusste genau, wann der Stein im Tresor liegt.', 'hand']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 4); }
  });

  P.R22 = Object.assign({}, base, {
    nr: 22, title: 'Im Kohlentender', kind: 'Schiebepuzzle', place: 'Lokomotive',
    type: 'blocks',
    text: '<p>Die Kohlebrocken lassen sich nur in ihrer Längsrichtung schieben. <b>Schieb das eingewickelte Ding unten hinaus.</b></p>',
    cfg: {
      w: 6, h: 6, exit: { side: 'bottom', col: 2 },
      pieces: [
        { id: 'T', x: 2, y: 0, len: 2, dir: 'v', target: true },
        { id: 'b', x: 0, y: 1, len: 2, dir: 'h' },
        { id: 'c', x: 5, y: 1, len: 2, dir: 'v' },
        { id: 'd', x: 0, y: 4, len: 2, dir: 'h' },
        { id: 'e', x: 1, y: 2, len: 3, dir: 'h' },
        { id: 'f', x: 4, y: 1, len: 3, dir: 'v' },
        { id: 'g', x: 4, y: 5, len: 2, dir: 'h' },
        { id: 'h', x: 3, y: 0, len: 2, dir: 'h' },
        { id: 'i', x: 1, y: 3, len: 2, dir: 'h' },
        { id: 'j', x: 0, y: 2, len: 2, dir: 'v' }
      ],
      board: (w, h) => `<rect x="-8" y="-8" width="${w + 16}" height="${h + 16}" rx="10" fill="#1a1a1e"/>`,
      pieceArt: (p, w, h) => AE.Art.coalPiece(p, w, h)
    },
    hints: [
      H('michael', 'Ich wusste, ich hätte Handschuhe einpacken sollen.'),
      H('melanie', 'Der lange waagrechte Brocken in der Mitte muss ganz nach rechts.'),
      H('melanie', 'Dafür müssen zuerst die zwei senkrechten Brocken rechts aus dem Weg. Der lange davon muss nach unten.')
    ],
    clue: 'K_BIRNE',
    after: [
      ['michael', 'Plumps! Ein Tuch … und darin eine Glühbirne!'],
      ['melanie', 'Die Birne der Notlampe aus dem Schlafwagen. Hier sollte sie niemand finden.', 'hand'],
      ['michael', 'Der Heizer sagt, heute Abend waren nur zwei Leute auf der Lok: Um 22:30 hat Lotte Kaffee gebracht, und um 23:00 kam der Schaffner auf seinem Kontrollgang vorbei.'],
      ['melanie', 'Beide kurz vor dem Tunnel. Interessant.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 4); }
  });

  P.R23 = Object.assign({}, base, {
    nr: 23, title: 'Drei Minuten im Dunkeln', kind: 'Mathe', place: 'Speisewagen',
    type: 'multi',
    text: '<p>Im Dunkeln schafft man <b>0,5 m pro Sekunde</b>. Den Tresor öffnen dauert <b>60 s</b>. Hin und zurück muss alles in <b>180 s</b> passen.</p><p>Wege bis zum Abteil 4: Bar 25 m · Tisch der Gräfin 28 m · Küche 35 m · Gepäckwagen 60 m · Abteil 3: 3 m.</p><p><b>Von wo aus konnte man es schaffen?</b></p>',
    cfg: {
      options: [
        { id: 'bar', label: 'Bar (25 m)' },
        { id: 'tisch', label: 'Tisch der Gräfin (28 m)' },
        { id: 'kueche', label: 'Küche (35 m)' },
        { id: 'gepaeck', label: 'Gepäckwagen (60 m)' },
        { id: 'abteil3', label: 'Abteil 3 (3 m)' }
      ],
      answer: ['bar', 'tisch', 'abteil3'],
      wrongMsg: 'Rechne für jeden Ort nach: hin und zurück, plus die Zeit am Tresor.'
    },
    hints: [
      H('michael', 'Hin UND zurück, vergiss das nicht!'),
      H('melanie', 'Weg mal 2, geteilt durch 0,5, plus 60 Sekunden. Was über 180 liegt, fällt weg.'),
      H('melanie', 'Rechne die Küche: 2 × 35 = 70 m, das sind 140 s, plus 60 s = 200 s. Zu lang.')
    ],
    clue: 'K_WEG',
    after: [
      ['melanie', 'Bar 160 Sekunden, Tisch der Gräfin 172, Abteil 3 nur 72. Küche und Gepäckwagen fallen weg.', 'hand'],
      ['michael', 'Also: jemand aus dem Speisewagen, oder der Juwelier von nebenan.'],
      ['fremder', '(tippt an seinen Hut) Die Tür zum Aussichtswagen ist jetzt offen. Dort finden Sie, was die Nacht übrig gelassen hat.'],
      ['melanie', 'Dann ist es Zeit für den letzten Wagen.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 4); }
  });
})();

/* ================= HINWEISE ================= */
Object.assign(AE.DATA.clues, {
  K_FIRNLOCH: { title: 'Das Firnloch', text: 'Das Licht geht auf JEDER Fahrt an derselben Stelle aus, von 23:47 bis 23:50 (Steilstrecke „Firnloch“). Wer das wusste, konnte den Diebstahl planen.' },
  K_STRECKE: { title: 'Wer kennt das Firnloch?', text: 'Vom Firnloch wissen nur Leute, die die Strecke oft fahren: der Schaffner, der Koch, die Kellnerin und die Gräfin, die jedes Jahr mitfährt.' },
  K_FALK: { title: 'Henri Falk', text: 'Der Fremde ist Henri Falk, Detektiv der Firnhorn-Versicherung. Er sass im Aussichtswagen: Die Tür zum Schlafwagen blieb zu. Der Täter kam vom Speisewagen-Ende.' },
  K_KOPIE_GRAEFIN: { title: 'Die Kopie der Gräfin', text: 'Die Glaskopie hat die Gräfin selbst bestellt. Sie wollte den echten Diamanten heimlich verkaufen. Auf dem echten Stein steht die Signatur „A.I. Brienz“.' },
  K_BIRNE: { title: 'Die Birne im Kohlentender', text: 'Die Glühbirne der Notlampe lag im Kohlentender der Lok. Besuch auf der Lok gab es nur um 22:30 (Lotte mit Kaffee) und um 23:00 (Schaffner auf Kontrollgang).' },
  K_WEG: { title: 'Drei Minuten im Dunkeln', text: 'Nur wer im Speisewagen (Bar, Tisch der Gräfin) oder in Abteil 3 war, schaffte den Weg zum Tresor und zurück rechtzeitig.' }
});

/* ================= OFFENE FRAGEN ================= */
AE.DATA.questions.push(
  { id: 'Q14', text: 'Wer war um 22:30 und um 23:00 auf der Lok?', show: () => AE.solved('R22'), done: () => AE.solved('R22'), answer: 'Lotte (Kaffee) und der Schaffner (Kontrollgang).' },
  { id: 'Q15', text: 'Von wo aus konnte man den Diebstahl in drei Minuten schaffen?', show: () => AE.solved('R18'), done: () => AE.solved('R23'), answer: 'Von der Bar, vom Tisch der Gräfin oder aus Abteil 3.' }
);

/* ================= STECKBRIEF-EINTRÄGE ================= */
AE.DATA.facts.push(
  { who: 'fremder', text: 'Ist Henri Falk, Detektiv der Firnhorn-Versicherung. Verdächtigt die Gräfin, einen Diebstahl vorzutäuschen.', show: () => AE.solved('R20') },
  { who: 'fremder', text: 'Sass während des Stromausfalls im Aussichtswagen an der Tür zum Schlafwagen. Die Tür blieb zu.', show: () => AE.solved('R20') },
  { who: 'graefin', text: 'Hat die Glaskopie selbst bestellt, um den echten Stein heimlich zu verkaufen.', show: () => AE.solved('R21') },
  { who: 'graefin', text: 'Kennt das Firnloch: Sie fährt die Strecke jedes Jahr.', show: () => AE.solved('R19') },
  { who: 'juwelier', text: 'Hat die Kopie im Auftrag der Gräfin gemacht.', show: () => AE.solved('R21') },
  { who: 'kellnerin', text: 'Brachte um 22:30 Kaffee auf die Lok. Kennt das Firnloch.', show: () => AE.solved('R22') },
  { who: 'schaffner', text: 'War um 23:00 auf Kontrollgang auf der Lok. Kennt das Firnloch.', show: () => AE.solved('R22') },
  { who: 'koch', text: 'Kennt das Firnloch. Aus der Küche wäre der Weg zum Tresor aber zu weit gewesen.', show: () => AE.solved('R23') }
);
;
/* Alpen-Express – Kapitel 5 „Die Wahrheit im Aussichtswagen“
   Inhalt (Dialoge, Rätsel, Hinweise) getrennt vom Code. Finale und Auflösung: js/finale.js + data/finale-daten.js */

AE.DATA.chapters[5] = {
  nr: 5,
  title: 'Die Wahrheit im Aussichtswagen',
  puzzles: ['R24', 'R25', 'R26', 'R27', 'R28', 'R29', 'R30'],
  startScene: 'aussicht',
  wagons: {
    lok: { scene: 'lok', open: () => true },
    gepaeck: { scene: 'gepaeck', open: () => true },
    kueche: { scene: 'kueche', open: () => true },
    speise: { scene: 'speisewagen', open: () => true },
    schlaf: { scene: 'gang', open: () => true },
    aussicht: { scene: 'aussicht', open: () => true }
  },
  lockedText: '',
  intro: [
    ['melanie', 'Der Aussichtswagen. Hier sass Herr Falk, als das Licht ausging.'],
    ['michael', 'Und jetzt sitzen alle hier. Lotte hat die Bar hierher verlegt, die Gräfin ihren Champagner. Gemütlich, für einen Tatort.'],
    ['melanie', 'Wir sind nah dran, Michael. Ein paar Fragen sind noch offen: der Code, das Versteck, und wer wirklich wo war.']
  ],
  objective: function () {
    if (AE.state.caseSolved) return ['Der Fall ist gelöst! Im Hauptmenü warten Extras.'];
    const list = [];
    if (!AE.solved('R24')) list.push('Der Spiegel in Abteil 4 hängt genau gegenüber vom Tresor.');
    if (!AE.solved('R25')) list.push('Auf dem Tisch links im Aussichtswagen liegt ein Notizblock.');
    if (!AE.solved('R26')) list.push('Sieh dir die Tabletts an der Bar im Speisewagen an.');
    if (!AE.solved('R27')) list.push('Michael hat Stoffproben gesammelt (Tisch rechts im Aussichtswagen).');
    if (!AE.solved('R28')) list.push('Im Champagnerkühler auf der Bar im Aussichtswagen liegt ein seltsamer Eiswürfel.');
    if (!AE.solved('R29')) list.push('Zwischen den Kissen im Aussichtswagen glänzt etwas.');
    if (list.length) return list;
    if (!AE.solved('R30')) return ['Bitte Herrn Falk, alle Verdächtigen zu versammeln.'];
    return ['Finale: Wer hat das Gletscherherz gestohlen? Sprich mit Herrn Falk.'];
  },
  outro: [],

  scenes: {
    speisewagen: {
      chars: [{ id: 'kellnerin', hide: true }],
      hotspots: [
        { id: 'lotte', hide: () => true },
        {
          id: 'graefin',
          tap: async (G) => {
            if (AE.solved('R28')) await G.say([['graefin', 'Mein Gletscherherz ist wieder da! Jetzt will ich nur noch wissen, wer mir das angetan hat.']]);
            else await G.say([
              ['graefin', 'Finden Sie mein Gletscherherz! Mein Champagner steht schon im Aussichtswagen, aber mir ist nicht nach Feiern.'],
              ['michael', 'Dann schauen wir uns dort einmal um.']
            ]);
          }
        },
        {
          id: 'kuehler',
          tap: async (G) => G.say([['michael', 'Hier steht nur noch ein Ersatzkühler. Der Champagner der Gräfin ist jetzt im Aussichtswagen.']])
        },
        {
          id: 'schluessel',
          mark: () => !AE.solved('R26'),
          tap: async (G) => {
            if (AE.solved('R26')) { await G.say([['melanie', 'Das Tablett D stand so weit über der Kante, dass es beim Ruck von selbst fiel.']]); return; }
            await G.say([
              ['melanie', 'Hier an der Bar ist während des Stromausfalls das Tablett gefallen. Der Koch hat es gehört.'],
              ['michael', 'Lotte hat die Tabletts genau so wieder hingestellt, wie sie standen. Vier Stück, alle 40 Zentimeter breit.'],
              ['melanie', 'Und der Lokführer sagt: Am Anfang des Firnlochs gibt es einen kräftigen Ruck. Dann rutscht alles 6 Zentimeter nach vorn.']
            ]);
            G.puzzle('R26');
          }
        }
      ]
    },
    abteil4: {
      hotspots: [
        {
          id: 'spiegel',
          mark: () => !AE.solved('R24'),
          tap: async (G) => {
            if (AE.solved('R24')) { await G.say([['melanie', 'Wer an der Tür stand, sah den Code im Spiegel. Ganz einfach, wenn man links und rechts tauscht.']]); return; }
            await G.say([
              ['melanie', 'Der Spiegel hängt genau gegenüber vom Tresor. Wer an der Tür steht, sieht das Tastenfeld darin.'],
              ['graefin', '(von der Tür) Ich tippe den Code immer schnell, mit dem Rücken zur Tür. Niemand kann ihn sehen!'],
              ['michael', 'Mit dem Rücken zur Tür … und dem Gesicht zum Spiegel.'],
              ['melanie', 'Michael hat sich hingestellt, wo man beim Teebringen steht, und die Gräfin hat den Code nochmal getippt. Im Spiegel leuchteten vier Tasten auf.']
            ]);
            G.puzzle('R24');
          }
        }
      ]
    }
  }
};

/* ================= SZENE: Aussichtswagen ================= */
AE.DATA.scenes.aussicht = {
  wagon: 'aussicht',
  title: 'Aussichtswagen',
  svgChars: true,
  art: () => AE.Art.room({
    wall: '#5a2a1c', floor: '#7c1f24', ceiling: '#1d2440',
    props: [
      ['window', [170, 120, 310, 460]], ['window', [1010, 140, 230, 140]], ['table', [780, 480, 450, 200]],
      ['table', [330, 720, 320, 200]], ['table', [1210, 650, 260, 200]], ['lamp', [880, 20, 80, 70]]
    ],
    extra: () => AE.Art.signLeft(6, 600, 1, 'Schlafwagen')
  }),
  ext: { top: '#1d2440', bottom: '#7c1f24' },
  bild: {
    name: 'aussichtswagen',
    focusX: 900,
    overlay: () => AE.Art.signLeft(24, 900, 1.6, 'Schlafwagen') + (AE.solved('R25') ? '' : AE.Art.notePadSmall(470, 730, 1.3)) + (AE.solved('R27') ? '' : AE.Art.sampleBox(1300, 640, 1.2)),
    chars: [
      { id: 'kellnerin', x: 1010, y: 330, s: 1.3, clip: 495 },
      { id: 'fremder', x: 1270, y: 420, s: 1.6, clip: 625 }
    ],
    coins: { c_au_lampe: [570, 420], c_au_pflanze: [745, 560], c_au_teppich: [880, 920] },
    spots: {
      fenster: [170, 120, 310, 460],
      bar: [780, 480, 450, 200],
      kuehler: [850, 380, 110, 110],
      kellnerin: [930, 330, 160, 160],
      tisch_links: [340, 710, 320, 110],
      kissen: [235, 660, 140, 130],
      fremder: [1180, 420, 190, 200],
      tisch_rechts: [1220, 630, 260, 90],
      schlaf: [0, 870, 330, 154]
    }
  },
  coins: [],
  hotspots: [
    {
      id: 'tisch_links',
      mark: () => !AE.solved('R25'),
      tap: async (G) => {
        if (AE.solved('R25')) { await G.say([['melanie', '„3571 – Firnloch 23:47“. Code und Uhrzeit, fein säuberlich notiert.']]); return; }
        await G.say([
          ['michael', 'Ein Notizblock vom Speisewagen. Das oberste Blatt ist leer.'],
          ['melanie', 'Leer, aber nicht glatt. Da hat jemand auf dem Blatt darüber fest geschrieben. Hast du einen Bleistift?'],
          ['michael', 'Ich habe drei. Und einen Radiergummi in Form einer Lokomotive.']
        ]);
        G.puzzle('R25');
      }
    },
    {
      id: 'tisch_rechts',
      mark: () => !AE.solved('R27'),
      tap: async (G) => {
        if (AE.solved('R27')) { await G.say([['michael', 'Meine Sockenproben. Die Gräfin redet immer noch nicht mit mir.']]); return; }
        await G.say([
          ['michael', 'Tadaa! Während du nachgedacht hast, habe ich alle um eine Probe von ihren Socken oder Strümpfen gebeten.'],
          ['michael', 'Die Gräfin hat mich noch nie so angeschaut. Und ich glaube, Herr Falk notiert sich gerade meinen Namen.'],
          ['melanie', 'Sehr gut, Michael. Jetzt vergleichen wir sie mit dem Lavendelpulver vom Teppich.']
        ]);
        G.puzzle('R27');
      }
    },
    {
      id: 'kuehler',
      mark: () => !AE.solved('R28'),
      tap: async (G) => {
        if (AE.solved('R28')) { await G.say([['graefin', 'Mein Gletscherherz! In meinem eigenen Champagnerkühler! Die ganze Zeit!']]); return; }
        await G.say([
          ['graefin', 'Das ist mein Champagnerkühler aus dem Speisewagen. Lotte hat ihn nach dem Stromausfall frisch mit Eis gefüllt und hierher getragen.'],
          ['michael', 'Moment … da schwimmen Eiswürfel. Aber einer liegt ganz unten am Boden.'],
          ['melanie', 'Eis schwimmt. Normalerweise. Rechnen wir nach.']
        ]);
        G.puzzle('R28');
      }
    },
    {
      id: 'kissen',
      mark: () => !AE.solved('R29'),
      tap: async (G) => {
        if (AE.solved('R29')) { await G.say([['melanie', '„Der Graf hat betrogen.“ Und das Medaillon gehört einer Enkelin aus Brienz.']]); return; }
        await G.say([
          ['michael', 'Zwischen den Kissen steckt ein goldenes Medaillon! Darin ein kleiner Zettel mit Buchstabensalat.'],
          ['melanie', 'Und eine Gravur: „Für meine Enkelin – A. I., Goldschmied, Brienz“. Der Zettel ist verschlüsselt, aber diesmal ändert sich die Verschiebung bei jedem Buchstaben.'],
          ['michael', 'Das ist wie der Zettel aus Abteil 1, nur gemeiner.']
        ]);
        G.puzzle('R29');
      }
    },
    {
      id: 'fremder',
      mark: () => ['R24', 'R25', 'R26', 'R27', 'R28', 'R29'].every((id) => AE.solved(id)) && !AE.state.caseSolved,
      tap: async (G) => {
        if (AE.state.caseSolved) { await G.say([['fremder', 'Die Firnhorn-Versicherung dankt Ihnen. Ich hätte die falsche Person verdächtigt.']]); return; }
        if (!['R24', 'R25', 'R26', 'R27', 'R28', 'R29'].every((id) => AE.solved(id))) {
          await G.say([
            ['fremder', 'Ich beobachte. Das ist mein Beruf.'],
            ['melanie', 'Wenn wir alle Beweise haben, bitten wir Sie, alle hier zu versammeln.']
          ]);
          return;
        }
        if (!AE.solved('R30')) {
          await G.say([
            ['melanie', 'Herr Falk, bitte holen Sie alle hierher. Es wird Zeit für ein paar ehrliche Antworten.'],
            ['fremder', 'Mit Vergnügen.'],
            ['michael', '(flüstert) Jetzt wird es spannend. Ich hab extra Snacks mitgebracht.'],
            ['melanie', 'Jeder erzählt noch einmal seine Version. Hör genau zu: In jeder Runde passt eine Aussage nicht zu unseren Hinweisen.']
          ]);
          G.puzzle('R30');
          return;
        }
        AE.Finale.start(G);
      }
    },
    {
      id: 'kellnerin',
      tap: async (G) => {
        if (AE.state.caseSolved) { await G.say([['kellnerin', '…']]); return; }
        await G.say([['kellnerin', 'Noch etwas Warmes zu trinken? Die Nacht ist bald vorbei.']]);
      }
    },
    { id: 'bar', tap: async (G) => G.say([['michael', 'Die Bar ist hierher umgezogen. Lotte hat alles mitgenommen, sogar die Gläser.']]) },
    { id: 'fenster', tap: async (G) => G.say([['melanie', 'Der Himmel wird schon heller. In einer Stunde sind wir am Ziel.']]) },
    { id: 'schlaf', tap: async (G) => G.goto('gang') }
  ]
};

/* ================= RÄTSEL ================= */
(function () {
  const H = (who, text) => ({ who, text });
  const P = AE.DATA.puzzles;
  const base = { chapter: 5, points: 60, min: 30, penalty: 6 };

  /* Buchstabenverschiebung mit Schlüsselwort (zum Erzeugen des Geheimtextes, nachprüfbar) */
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function vigenere(plain, key) {
    let k = 0;
    return plain.split(' ').map((w) => w.split('').map((ch) => ABC[(ABC.indexOf(ch) + ABC.indexOf(key[k++ % key.length])) % 26]));
  }
  const VPLAIN = 'DER GRAF HAT BETROGEN';
  const VWORDS = vigenere(VPLAIN, 'FIRNLOCH');

  P.R24 = Object.assign({}, base, {
    nr: 24, title: 'Der Spiegel', kind: 'Logik', place: 'Abteil 4',
    type: 'keypad',
    text: '<p>Im Spiegel leuchteten nacheinander diese Tasten auf: <b>oben links, Mitte, unten rechts, oben rechts</b>.</p><p>Das echte Tastenfeld sieht so aus:<br><b>1 2 3 / 4 5 6 / 7 8 9 / 0</b></p><p><b>Wie lautet der echte Code?</b></p>',
    cfg: { answer: '3571', max: 4, art: () => AE.Art.mirrorKeypad(), wrongMsg: 'Der Tresor bleibt stumm.' },
    hints: [
      H('michael', 'Wenn ich in den Spiegel winke, winkt der mit der anderen Hand.'),
      H('melanie', 'Oben und unten bleiben gleich, nur links und rechts tauschen. Die Mitte bleibt die Mitte.'),
      H('melanie', 'Im Spiegel oben links ist in Wirklichkeit oben rechts, also die 3.')
    ],
    clue: 'K_SPIEGEL',
    after: [
      ['graefin', '3571! Das … das ist mein Code! Woher wissen Sie das?'],
      ['melanie', 'Aus Ihrem Spiegel, Frau Gräfin. Wer stand denn heute Abend an der Tür, als Sie den Tresor geöffnet haben?', 'hand'],
      ['graefin', 'Nur das Personal. Herr Wäfler hat das Bett gemacht. Und Lotte hat mir den Abendtee gebracht, wie jeden Abend.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 5); }
  });

  P.R25 = Object.assign({}, base, {
    nr: 25, title: 'Das leere Blatt', kind: 'Bilderrätsel', place: 'Aussichtswagen',
    type: 'rub',
    text: '<p>Ein scheinbar leeres Blatt vom Notizblock. <b>Reib mit dem Finger wie mit einem Bleistift darüber</b>, bis die Schrift erscheint.</p>',
    cfg: { paper: () => AE.Art.notePaper(), text: (c) => AE.Art.noteText(c), samples: AE.Art.noteSamples() },
    hints: [
      H('michael', 'Das hab ich als Kind mit Münzen gemacht!'),
      H('melanie', 'Reib ganz sanft über die Mitte des Blattes. Dort war der Druck am stärksten.'),
      H('melanie', 'Die Schrift steht schräg. Folge der Linie von links unten nach rechts oben, zwei Zeilen.')
    ],
    clue: 'K_DURCHDRUCK',
    after: [
      ['michael', '„3571 – Firnloch 23:47“. Der Tresorcode und die Zeit des Stromausfalls!'],
      ['melanie', 'Jemand hat sich das notiert, bevor es passiert ist. Und zwar auf einem Bestellblock des Speisewagens.', 'hand'],
      ['michael', 'Wer schreibt denn auf Bestellblöcke?'],
      ['melanie', 'Genau das ist die Frage.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 5); }
  });

  P.R26 = Object.assign({}, base, {
    nr: 26, title: 'Das Tablett, das von allein fiel', kind: 'Mathe', place: 'Speisewagen',
    type: 'choice',
    text: '<p>Vier Tabletts, je <b>40 cm</b> breit, stehen mit <b>6, 9, 12 und 16 cm</b> Überhang an der Barkante. Beim Ruck um 23:47 rutscht alles <b>6 cm</b> nach vorn.</p><p>Ein Tablett fällt, sobald <b>mehr als die Hälfte</b> übersteht. <b>Welches fällt?</b></p>',
    cfg: {
      art: () => AE.Art.trays(),
      cols: 2,
      options: [
        { id: 'a', label: 'Tablett A (6 cm)', why: 'Danach stehen 12 cm über. Das hält.' },
        { id: 'b', label: 'Tablett B (9 cm)', why: 'Danach stehen 15 cm über. Das hält.' },
        { id: 'c', label: 'Tablett C (12 cm)', why: 'Danach stehen 18 cm über. Knapp, aber es hält.' },
        { id: 'd', label: 'Tablett D (16 cm)' }
      ],
      answer: 'd'
    },
    hints: [
      H('michael', 'Mehr als die Hälfte von 40 … das schaff ich noch.'),
      H('melanie', 'Zähl zu jedem Überhang 6 cm dazu.'),
      H('melanie', 'Fallen tut nur, was danach über 20 cm übersteht.')
    ],
    clue: 'K_TABLETT',
    after: [
      ['melanie', 'Tablett D. 16 plus 6 sind 22 Zentimeter, mehr als die Hälfte. Es fiel ganz von allein, beim Ruck am Anfang des Firnlochs.', 'hand'],
      ['michael', 'Also hat der Koch gar nicht gehört, dass jemand an der Bar war. Er hat nur ein Tablett gehört, das von selbst fiel!'],
      ['melanie', 'Jemand hat es absichtlich so hingestellt. Ein Alibi, das sich selbst scheppert.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 5); }
  });

  const samples = [
    ['hex', '#5a8ac8', true], ['round', '#8a5ac8', true], ['hex', '#c85a8a', true],
    ['hex', '#8a5ac8', true], ['tri', '#8a5ac8', true], ['hex', '#6aa84a', true]
  ];
  P.R27 = Object.assign({}, base, {
    nr: 27, title: 'Michaels Socken-Kontrolle', kind: 'Bilderrätsel', place: 'Aussichtswagen',
    type: 'choice',
    text: '<p>Oben die Probe vom <b>Teppich im Gang</b>. Darunter sechs Stoffproben unter Melanies Lupe.</p><p><b>Welche Probe enthält dieselben Lavendelkristalle?</b> Achte auf Form und Farbe.</p>',
    cfg: {
      art: () => `<div class="ref-sample"><span>Teppich im Gang</span>${AE.Art.crystal('hex', '#8a5ac8', true)}</div>`,
      cols: 3,
      options: samples.map(([s, c, r], i) => ({ id: 'p' + (i + 1), label: 'Probe ' + (i + 1), art: () => AE.Art.crystal(s, c, r), why: i === 1 || i === 4 ? 'Die Farbe stimmt, aber die Form der Kristalle nicht.' : 'Die Farbe der Kristalle ist eine andere.' })),
      answer: 'p4'
    },
    hints: [
      H('michael', 'Ich habe alle um ihre Socken gebeten. Die Gräfin hat mich noch nie so angeschaut.'),
      H('melanie', 'Die Kristalle vom Teppich sind violett, sechseckig und haben einen hellen Rand.'),
      H('melanie', 'Drei Proben fallen wegen der Farbe weg, zwei wegen der Form.')
    ],
    clue: 'K_STRUMPF',
    after: [
      ['melanie', 'Probe 4. Genau dieselben Kristalle wie auf dem Teppich im Gang.', 'hand'],
      ['michael', 'Probe 4 … von wem war die noch? Ich hatte eine Liste … Ah, hier, auf meinem Handrücken!'],
      ['michael', 'Ich habe der Reihe nach gefragt: Gräfin, Koch, Juwelier, Kellnerin, Schaffner, Herr Falk.'],
      ['melanie', 'Dann wissen wir jetzt, wessen Strümpfe im Lavendel waren.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 5); }
  });

  P.R28 = Object.assign({}, base, {
    nr: 28, title: 'Der Eiswürfel, der nicht schwimmt', kind: 'Mathe', place: 'Aussichtswagen',
    type: 'choice',
    text: '<p>Eis schwimmt, weil es leichter ist als Wasser: <b>weniger als 1 g pro cm³</b>. Michael hat die Würfel gewogen und gemessen.</p><p><b>Welcher Würfel liegt am Boden?</b></p>',
    cfg: {
      art: () => AE.Art.iceCubes(),
      cols: 2,
      options: [
        { id: 'a', label: 'A: 18 g / 20 cm³', why: '18 ÷ 20 = 0,9 g/cm³. Der schwimmt.' },
        { id: 'b', label: 'B: 23 g / 20 cm³' },
        { id: 'c', label: 'C: 27 g / 30 cm³', why: '27 ÷ 30 = 0,9 g/cm³. Der schwimmt.' },
        { id: 'd', label: 'D: 9 g / 10 cm³', why: '9 ÷ 10 = 0,9 g/cm³. Der schwimmt.' }
      ],
      answer: 'b'
    },
    hints: [
      H('michael', 'Ein Eiswürfel, der untergeht? Das ist kein Eiswürfel, das ist ein Stein!'),
      H('melanie', 'Teile jeweils das Gewicht durch das Volumen.'),
      H('melanie', 'Nur einer kommt über 1 g pro cm³.')
    ],
    clue: 'K_EIS',
    after: [
      ['michael', 'Würfel B: 1,15 Gramm pro Kubikzentimeter. Ich hau ihn mal vorsichtig auf … '],
      ['michael', '… DA IST ER! Das Gletscherherz! Eingefroren in einem Eiswürfel!'],
      ['graefin', 'Mein Diamant! In meinem eigenen Kühler! Ich habe die ganze Zeit danebengesessen!'],
      ['melanie', 'Ein perfektes Versteck. Niemand sucht einen Diamanten im Champagner der Bestohlenen. Und wer den Kühler trägt, trägt die Beute.', 'hand']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 5); }
  });

  P.R29 = Object.assign({}, base, {
    nr: 29, title: 'Das Medaillon', kind: 'Logik', place: 'Aussichtswagen',
    type: 'decode',
    text: '<p>Jeder Buchstabe ist um einen anderen Wert verschoben. Der Wert steckt in einem <b>Schlüsselwort</b> (A = 0, B = 1, C = 2 …), das sich immer wiederholt. Das Schlüsselwort hast du in einem früheren Hinweis gelesen.</p><p>Verschieb jeden Buchstaben um den Wert seines Schlüsselbuchstabens <b>zurück</b>.</p>',
    cfg: {
      words: VWORDS,
      plain: VPLAIN,
      propagate: false,
      table: `${AE.Art.medallion()}<div class="abc-strip">${ABC.split('').map((c, i) => `<span><b>${c}</b>${i}</span>`).join('')}</div>`
    },
    hints: [
      H('michael', 'Das ist wie der Zettel aus Abteil 1, nur gemeiner: Hier hat jeder Buchstabe seinen eigenen Wert.'),
      H('melanie', 'Das Schlüsselwort ist ein Ort auf der Strecke, den nur Eingeweihte kennen. Es hat 8 Buchstaben.'),
      H('melanie', 'Das Schlüsselwort lautet FIRNLOCH. Der erste Buchstabe wird um F = 5 zurückgeschoben, der zweite um I = 8, und so weiter.')
    ],
    clue: 'K_MOTIV',
    after: [
      ['michael', '„Der Graf hat betrogen“?'],
      ['graefin', '… Mein verstorbener Mann. Er hat das Gletscherherz vor vielen Jahren von einem Goldschmied in Brienz bekommen. Billig. Sehr billig. Man sagt, der Mann ging danach bankrott.'],
      ['melanie', 'Ein Goldschmied mit den Initialen A. I. Und das Medaillon ist für seine Enkelin.', 'hand'],
      ['melanie', 'Dann gehörte das Gletscherherz früher einer anderen Familie. Und jemand aus dieser Familie wollte es zurückholen.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 5); }
  });

  P.R30 = Object.assign({}, base, {
    nr: 30, title: 'Das Kreuzverhör', kind: 'Logik', place: 'Aussichtswagen',
    type: 'crossexam',
    text: '<p>Alle erzählen noch einmal ihre Version. <b>Tippe auf die Aussage, die einem Hinweis widerspricht</b>, und dann auf den passenden Hinweis. Drei Runden.</p>',
    cfg: {
      rounds: [
        {
          who: 'graefin',
          statements: [
            { text: 'Ich sass die ganze Zeit an meinem Tisch im Speisewagen und habe mich nicht gerührt.' },
            { text: 'Niemand ausser mir kann meinen Tresorcode kennen. Ich tippe ihn immer mit dem Rücken zur Tür.', lie: true },
            { text: 'Lotte hat mir vor und gleich nach dem Stromausfall Champagner eingeschenkt.' }
          ],
          clues: ['K_SPIEGEL', 'K_DURCHDRUCK']
        },
        {
          who: 'koch',
          statements: [
            { text: 'Ich stand am Herd und habe die Suppe gerührt, die ganze Zeit.' },
            { text: 'Das Tablett ist gefallen, weil Lotte im Dunkeln dagegen gestossen ist. Sie war also an der Bar, das ist sicher.', lie: true },
            { text: 'Die Trüffel waren für die Sauce. Und ein ganz kleines bisschen für den Verkauf.' }
          ],
          clues: ['K_TABLETT']
        },
        {
          who: 'kellnerin',
          statements: [
            { text: 'Ich habe der Gräfin vorher und nachher Champagner eingeschenkt. Das hat sie selbst gesagt.' },
            { text: 'Im Dunkeln habe ich genau gesehen, wie die Gräfin aufgestanden und hinausgegangen ist.', lie: true },
            { text: 'Mein Krimi handelt von einer verschwundenen Torte, nicht von einem Diamanten.' }
          ],
          clues: ['K_FIRNLOCH', 'K_NOTLAMPE', 'K_ZEIT']
        }
      ]
    },
    hints: [
      H('michael', 'Hör genau hin. Irgendwer erzählt zu viel.'),
      H('melanie', 'Vergleiche jede Aussage mit dem, was wir über den Code, das Tablett und die Dunkelheit wissen.'),
      H('melanie', 'Achte darauf, wer etwas weiss, das man im Dunkeln gar nicht sehen konnte.')
    ],
    clue: 'K_WIDERSPRUCH',
    after: [
      ['melanie', 'Im Dunkeln konnte niemand sehen, wer aufsteht. Es war stockdunkel, im ganzen Zug.', 'hand'],
      ['melanie', 'Damit haben wir alles, was wir brauchen. Herr Falk, Frau Gräfin, meine Damen und Herren …'],
      ['michael', '(flüstert) Jetzt kommt der beste Teil.']
    ],
    onSolved: async (G) => { AE.Finale.start(G); }
  });
})();

/* ================= HINWEISE ================= */
Object.assign(AE.DATA.clues, {
  K_SPIEGEL: { title: 'Der Code im Spiegel', text: 'Der Tresorcode 3571 war im Spiegel gegenüber vom Tresor zu sehen. An der Tür standen heute Abend nur der Schaffner (Bett machen) und die Kellnerin (Abendtee).' },
  K_DURCHDRUCK: { title: 'Der Durchdruck', text: 'Auf einem Bestellblock des Speisewagens erschien der Durchdruck „3571 – Firnloch 23:47“. Jemand notierte Code und Zeit, bevor es passierte.' },
  K_TABLETT: { title: 'Das Tablett fiel von selbst', text: 'Das Tablett mit 16 cm Überhang fiel beim Ruck um 23:47 von selbst. Jemand hat es absichtlich so hingestellt. Das Scheppern beweist nicht, dass jemand an der Bar war.' },
  K_STRUMPF: { title: 'Lavendel in Probe 4', text: 'Probe 4 enthält dieselben Lavendelkristalle wie die Strumpfspur im Gang. Michael nahm die Proben der Reihe nach: Gräfin, Koch, Juwelier, Kellnerin, Schaffner, Herr Falk.' },
  K_EIS: { title: 'Der sinkende Eiswürfel', text: 'Das Gletscherherz war in einem Eiswürfel im Champagnerkühler der Gräfin eingefroren. Die Kellnerin hat den Kühler gefüllt und in den Aussichtswagen getragen.' },
  K_MOTIV: { title: 'Das Medaillon', text: '„DER GRAF HAT BETROGEN“. Das Gletscherherz gehörte früher einem Goldschmied „A. I.“ aus Brienz. Das Medaillon ist für seine Enkelin.' },
  K_WIDERSPRUCH: { title: 'Ein Widerspruch', text: 'Im Kreuzverhör behauptete jemand, im Dunkeln etwas gesehen zu haben. Doch es war im ganzen Zug stockdunkel.' }
});

/* ================= OFFENE FRAGEN ================= */
AE.DATA.questions.push(
  { id: 'Q16', text: 'Wo ist das Gletscherherz?', show: () => AE.state.chapter >= 5, done: () => AE.solved('R28'), answer: 'Eingefroren in einem Eiswürfel im Champagnerkühler.' },
  { id: 'Q17', text: 'Warum wurde das Gletscherherz gestohlen?', show: () => AE.state.chapter >= 5, done: () => AE.solved('R29'), answer: 'Der Graf hat einst einen Goldschmied aus Brienz betrogen.' }
);
AE.DATA.questions.find((q) => q.id === 'Q5').done = () => AE.solved('R24');
AE.DATA.questions.find((q) => q.id === 'Q5').answer = 'Durch den Spiegel gegenüber vom Tresor.';
AE.DATA.questions.find((q) => q.id === 'Q7').done = () => !!AE.state.caseSolved;
AE.DATA.questions.find((q) => q.id === 'Q7').answer = 'Gelöst! Siehe Auflösung.';

/* ================= STECKBRIEF-EINTRÄGE ================= */
AE.DATA.facts.push(
  { who: 'graefin', text: 'Ihr Code war im Spiegel zu sehen. Ihr verstorbener Mann soll einen Goldschmied aus Brienz betrogen haben.', show: () => AE.solved('R29') },
  { who: 'schaffner', text: 'Stand beim Bettenmachen an der Tür von Abteil 4.', show: () => AE.solved('R24') },
  { who: 'kellnerin', text: 'Brachte der Gräfin den Abendtee und stand dabei an der Tür von Abteil 4.', show: () => AE.solved('R24') },
  { who: 'kellnerin', text: 'Hat den Champagnerkühler der Gräfin gefüllt und in den Aussichtswagen getragen.', show: () => AE.solved('R28') }
);
;
/* Alpen-Express – Finale und Epilog (Base64-kodiert, damit die Auflösung beim Durchsehen der Dateien nicht versehentlich gelesen wird) */
AE.DATA.finaleKodiert = [
  'ewogICJjdWxwcml0IjogImtlbGxuZXJpbiIsCiAgInByb29mcyI6IFsiS19EVVJDSERSVUNLIiwgIktfU1RSVU1QRiIsICJLX0VJ',
  'UyIsICJLX1RBQkxFVFQiLCAiS19NT1RJViIsICJLX1NQSUVHRUwiLCAiS19XSURFUlNQUlVDSCIsICJLX1NUUkVDS0UiLCAiS19C',
  'SVJORSJdLAogICJ3cm9uZ1N1c3BlY3QiOiB7CiAgICAiZ3JhZWZpbiI6ICJEaWUgR3LDpGZpbiBow6R0dGUgZWluIE1vdGl2LCBh',
  'YmVyIGRlbmsgYW4gZGVuIER1cmNoZHJ1Y2s6IFdlciBzY2hyZWlidCBhdWYgQmVzdGVsbGJsw7Zja2U/IFVuZCB3ZXNzZW4gU3Ry',
  'w7xtcGZlIHdhcmVuIGltIExhdmVuZGVsPyIsCiAgICAic2NoYWZmbmVyIjogIkhlcnIgV8OkZmxlciBoYXQgZGVuIFN0cm9tYXVz',
  'ZmFsbCB2ZXJzY2hsYWZlbi4gRGVyIFdlY2tlciBpbSBHZXDDpGNrd2FnZW4gYmV3ZWlzdCBlcy4gVW5kIGRlciBHZXDDpGNrd2Fn',
  'ZW4gd2FyIHZpZWwgenUgd2VpdCB3ZWcuIiwKICAgICJqdXdlbGllciI6ICJIZXJyIFNhbmRveiB3YXIgbmFoIGRyYW4sIGFiZXIg',
  'ZXIga2FubnRlIGRhcyBGaXJubG9jaCBuaWNodC4gVW5kIHNlaW5lIFN0csO8bXBmZSB3YXJlbiBzYXViZXIuIiwKICAgICJrb2No',
  'IjogIkF1cyBkZXIgS8O8Y2hlIHfDpHJlIGRlciBXZWcgenVtIFRyZXNvciB6dSB3ZWl0IGdld2VzZW4uIERhcyBoYWJlbiB3aXIg',
  'YXVzZ2VyZWNobmV0LiIsCiAgICAiZnJlbWRlciI6ICJIZXJyIEZhbGsgc2FzcyBoaW50ZXIgZWluZXIgdmVyc2NobG9zc2VuZW4g',
  'VMO8ciBpbSBBdXNzaWNodHN3YWdlbi4gVW5kIGRpZSBTcHVyIGthbSB2b20gU3BlaXNld2FnZW4gaGVyLiIKICB9LAogICJ3cm9u',
  'Z1Byb29mIjogIkRpZSBQZXJzb24gc3RpbW10LiBBYmVyIG5pY2h0IGFsbGUgZHJlaSBCZXdlaXNlIHplaWdlbiB3aXJrbGljaCBh',
  'dWYgc2llLiBOaW1tIEhpbndlaXNlLCBkaWUgZGVuIENvZGUsIGRlbiBXZWcgb2RlciBkYXMgVmVyc3RlY2sgbWl0IGlociB2ZXJi',
  'aW5kZW4uIiwKICAiYWNjdXNlIjogWwogICAgWyJtZWxhbmllIiwgIkRhcyBHbGV0c2NoZXJoZXJ6IGhhdCBqZW1hbmQgZ2VzdG9o',
  'bGVuLCBkZXIgZGllIFN0cmVja2Uga2VubnQsIGRlbiBDb2RlIGltIFNwaWVnZWwgc2FoIHVuZCBnZW5hdSB3dXNzdGUsIHdhbm4g',
  'ZXMgZHVua2VsIHdpcmQuIl0sCiAgICBbIm1lbGFuaWUiLCAiRXMgd2FyZW4gU2llLCBMb3R0ZS4iXQogIF0sCiAgInJlc29sdXRp',
  'b24iOiBbCiAgICBbImtlbGxuZXJpbiIsICLigKYiXSwKICAgIFsibWVsYW5pZSIsICJCZWltIEFiZW5kdGVlIGhhYmVuIFNpZSBk',
  'ZW4gQ29kZSBpbSBTcGllZ2VsIGdlc2VoZW4gdW5kIGF1ZiBJaHJlbSBCZXN0ZWxsYmxvY2sgbm90aWVydDogMzU3MSwgRmlybmxv',
  'Y2ggMjM6NDcuIl0sCiAgICBbIm1lbGFuaWUiLCAiVW0gaGFsYiBlbGYgYnJhY2h0ZW4gU2llIGRlbSBMb2tmw7xocmVyIEthZmZl',
  'ZSB1bmQgbGllc3NlbiBkYWJlaSBkaWUgR2zDvGhiaXJuZSBkZXIgTm90bGFtcGUgaW0gS29obGVudGVuZGVyIHZlcnNjaHdpbmRl',
  'bi4iXSwKICAgIFsibWVsYW5pZSIsICJEYW5uIHN0ZWxsdGVuIFNpZSBlaW4gVGFibGV0dCBzbyB3ZWl0IMO8YmVyIGRpZSBCYXJr',
  'YW50ZSwgZGFzcyBlcyBiZWltIFJ1Y2sgaW0gRmlybmxvY2ggdm9uIHNlbGJzdCBmaWVsLiBEZXIgS29jaCBow7ZydGUgZGFzIFNj',
  'aGVwcGVybiB1bmQgZ2xhdWJ0ZSwgU2llIHNlaWVuIGFuIGRlciBCYXIuIl0sCiAgICBbIm1pY2hhZWwiLCAiVW5kIGRlciBHZW5l',
  'cmFsc2NobMO8c3NlbCBsYWcgcHJha3Rpc2NoZXJ3ZWlzZSBkaXJla3QgbmViZW4gSWhuZW4gYXVmIGRlciBCYXIuIl0sCiAgICBb',
  'Im1lbGFuaWUiLCAiU2NodWhlIGF1cywgYXVmIFN0csO8bXBmZW4gZHVyY2ggZGVuIEdhbmc6IDI1IE1ldGVyIGhpbiwgNjAgU2Vr',
  'dW5kZW4gYW0gVHJlc29yLCAyNSBNZXRlciB6dXLDvGNrLiAxNjAgU2VrdW5kZW4uIEdlcmFkZSByZWNodHplaXRpZywgdW0gZGVy',
  'IEdyw6RmaW4gbmFjaHp1c2NoZW5rZW4uIl0sCiAgICBbIm1lbGFuaWUiLCAiRGVuIERpYW1hbnRlbiBmcm9yZW4gU2llIGluIGVp',
  'bmVuIEVpc3fDvHJmZWwgdW5kIGxlZ3RlbiBpaG4gaW4gZGVuIENoYW1wYWduZXJrw7xobGVyIGRlciBHcsOkZmluLiBEYXMgc2lj',
  'aGVyc3RlIFZlcnN0ZWNrIGltIGdhbnplbiBadWcuIl0sCiAgICBbImtlbGxuZXJpbiIsICLigKYgRXIgaGF0IGlociBuaWUgZ2Vo',
  'w7ZydC4iXSwKICAgIFsia2VsbG5lcmluIiwgIk1laW4gR3Jvc3N2YXRlciwgQWxiZXJ0IEltaG9mLCBoYXQgZGFzIEdsZXRzY2hl',
  'cmhlcnogZ2VzY2hsaWZmZW4uIERlciBHcmFmIGhhdCBpaG4gYmV0cm9nZW4sIHVuZCBHcm9zc3ZhdGVyIGhhdCBhbGxlcyB2ZXJs',
  'b3Jlbi4gU2VpbmUgV2Vya3N0YXR0LCBzZWluIEhhdXMsIGFsbGVzLiJdLAogICAgWyJrZWxsbmVyaW4iLCAiSWNoIGFyYmVpdGUg',
  'c2VpdCBNb25hdGVuIGluIGRpZXNlbSBadWcgdW5kIGhhYmUgYXVmIGdlbmF1IGRpZXNlIE5hY2h0IGdld2FydGV0LiBJY2ggd29s',
  'bHRlIG51ciB6dXLDvGNraG9sZW4sIHdhcyBtZWluZXIgRmFtaWxpZSBnZWjDtnJ0LiJdLAogICAgWyJncmFlZmluIiwgIkljaCDi',
  'gKYgaWNoIHd1c3N0ZSBkYXMgbmljaHQuIEljaCB3dXNzdGUgd2lya2xpY2ggbmljaHQsIHdpZSBtZWluIE1hbm4genUgZGVtIFN0',
  'ZWluIGdla29tbWVuIGlzdC4iXSwKICAgIFsiZnJlbWRlciIsICJEaWUgRmlybmhvcm4tVmVyc2ljaGVydW5nIHdpcmQgZGVuIEZh',
  'bGwgcHLDvGZlbi4gQXVjaCBkZW4gYWx0ZW4gS2F1Zi4gVW5kIElocmUgS29waWUsIEZyYXUgR3LDpGZpbi4iXSwKICAgIFsiZ3Jh',
  'ZWZpbiIsICJKYS4gSmEsIG5hdMO8cmxpY2guIl0sCiAgICBbIm1pY2hhZWwiLCAiVW5kIExvdHRlPyBXYXMgd2lyZCBqZXR6dCBh',
  'dXMgaWhyPyJdLAogICAgWyJtZWxhbmllIiwgIkRhcyBlbnRzY2hlaWRldCBlaW4gR2VyaWNodC4gQWJlciB2aWVsbGVpY2h0IGjD',
  'tnJ0IGVzIHNpY2ggYXVjaCBkaWUgR2VzY2hpY2h0ZSB2b20gR29sZHNjaG1pZWQgYXVzIEJyaWVueiBhbi4iLCAiaGFuZCJdLAog',
  'ICAgWyJrZWxsbmVyaW4iLCAiV2lzc2VuIFNpZSB3YXM/IE1laW4gS3JpbWkgaGF0IGpldHp0IHdlbmlnc3RlbnMgZWluIEVuZGUu',
  'IE51ciBkaWUgRGV0ZWt0aXZpbiBkYXJpbiBpc3QgZWluIGJpc3NjaGVuIHp1IHNjaGxhdS4iXSwKICAgIFsibWljaGFlbCIsICJG',
  'YWxsIGdlbMO2c3QhIFVuZCBpY2ggaGFiZSBIdW5nZXIuIiwgImdyaW4iXQogIF0sCiAgImVwaWxvZ0ludHJvIjogWwogICAgWyJl',
  'cnphZWhsZXIiLCAiRGVyIE1vcmdlbiBkw6RtbWVydC4gRGVyIEFscGVuLUV4cHJlc3Mgcm9sbHQgcMO8bmt0bGljaCBpbiBkZW4g',
  'QmFobmhvZiBlaW4uIl0sCiAgICBbIm1lbGFuaWUiLCAiRGFzIHdhciBlaW5lIGxhbmdlIE5hY2h0LCBNaWNoYWVsLiJdLAogICAg',
  'WyJtaWNoYWVsIiwgIkRhIGtvbW10IGRlciBMb2tmw7xocmVyLiBFciBoYXQgZWluZW4gVW1zY2hsYWcg4oCmIOKAnkbDvHIgRGV0',
  'ZWt0aXZpbiBNZWxhbmll4oCcLiJdLAogICAgWyJtZWxhbmllIiwgIktlaW4gQWJzZW5kZXIuIE51ciBaYWhsZW5wYWFyZS4gVW5k',
  'IHVudGVuIGVpbiBlaW56ZWxuZXMgTS4iXQogIF0sCiAgInIzMSI6IHsKICAgICJwbGFpbiI6ICJHVVQgR0VNQUNIVCBXSVIgU0VI',
  'RU4gVU5TIElNIEJFUk5JTkEgRVhQUkVTUyBNIiwKICAgICJ0ZXh0IjogIjxwPkltIEJyaWVmIHN0ZWhlbiBudXIgWmFobGVucGFh',
  'cmUuIEplZGVzIFBhYXIgemVpZ3QgYXVmIGVpbmVuIEJ1Y2hzdGFiZW4gaW4gZWluZW0gR2l0dGVyIG1pdCA1IFplaWxlbiB1bmQg',
  'NSBTcGFsdGVuLiA8Yj5FbnRzY2hsw7xzc2xlIGRlbiBCcmllZi48L2I+PC9wPiIsCiAgICAiaGludHMiOiBbCiAgICAgIFsibWlj',
  'aGFlbCIsICJad2VpdGVyIFp1ZywgZHJpdHRlciBXYWdlbj8gTmVpbiDigKYgWmVpbGUgdW5kIFNwYWx0ZSEiXSwKICAgICAgWyJt',
  'ZWxhbmllIiwgIkRpZSBlcnN0ZSBaYWhsIGlzdCBkaWUgWmVpbGUsIGRpZSB6d2VpdGUgZGllIFNwYWx0ZS4gRGFzIEFscGhhYmV0',
  'IHN0ZWh0IFplaWxlIGbDvHIgWmVpbGUgaW0gR2l0dGVyLiJdLAogICAgICBbIm1lbGFuaWUiLCAiMS0xIGlzdCBBLCAxLTIgaXN0',
  'IEIsIDItMSBpc3QgRi4gSW0gR2l0dGVyIGZlaGx0IGRhcyBKLiJdCiAgICBdCiAgfSwKICAiZXBpbG9nQWZ0ZXIiOiBbCiAgICBb',
  'Im1pY2hhZWwiLCAi4oCeR3V0IGdlbWFjaHQuIFdpciBzZWhlbiB1bnMgaW0gQmVybmluYS1FeHByZXNzLiBNLuKAnCBXZXIgaXN0',
  'IE0/Il0sCiAgICBbIm1lbGFuaWUiLCAiSmVtYW5kLCBkZXIgdW5zIGhldXRlIE5hY2h0IGJlb2JhY2h0ZXQgaGF0LiBVbmQgamVt',
  'YW5kLCBkZXIgd2Vpc3MsIHdvaGluIHdpciBhbHMgTsOkY2hzdGVzIGZhaHJlbi4iLCAiaGFuZCJdLAogICAgWyJtaWNoYWVsIiwg',
  'IkljaCBob2ZmZSBudXIsIGltIEJlcm5pbmEtRXhwcmVzcyBnaWJ0IGVzIGVpbmVuIFNwZWlzZXdhZ2VuLiJdLAogICAgWyJlcnph',
  'ZWhsZXIiLCAiRm9ydHNldHp1bmcgZm9sZ3Qg4oCmIl0KICBdCn0K'
].join('');
;
/* Alpen-Express – Extras: Freischaltungen, Galerie, Minispiele und Bonusrätsel (Inhalt, kein Code) */
AE.DATA.extras = {
  /* Ab dieser Punktzahl wird das Extra frei (der Hauptfall braucht keine Punkte) */
  unlocks: [
    { id: 'galerie', points: 150, title: 'Figuren-Galerie', text: 'Alle Figuren mit ihren Steckbriefen.' },
    { id: 'koffer', points: 300, title: 'Koffer stapeln', text: 'Minispiel: Pack das Gepäcknetz ganz voll.' },
    { id: 'B1', points: 450, title: 'Bonusrätsel 1', text: 'Die Begegnung am Albula.' },
    { id: 'weichen', points: 600, title: 'Weichen stellen', text: 'Minispiel: Bring den Zug ans richtige Ziel.' },
    { id: 'B2', points: 750, title: 'Bonusrätsel 2', text: 'Michaels Westentaschen.' },
    { id: 'kueche', points: 900, title: 'Gerichte zusammen\u00ADstellen', text: 'Minispiel: Jeder Gast bekommt das passende Essen.' },
    { id: 'B3', points: 1000, title: 'Bonusrätsel 3', text: 'Das Reiseplakat.' }
  ],

  /* Galerie: Melanie und Michael (die Verdächtigen kommen aus dem Notizbuch) */
  heroes: [
    { id: 'melanie', title: 'Detektivin Melanie', role: 'Detektivin', facts: [
      'Kurze, blond-graue Haare, randlose Brille, beiger Trenchcoat.',
      'Trägt immer eine Lupe an einer Kette.',
      'Bemerkt Details, die alle anderen übersehen. Ihre Tipps heissen „Brillenblick“.',
      'Hebt die Hand, wenn ein Rätsel gelöst ist.'
    ] },
    { id: 'michael', title: 'Detektiv Michael', role: 'Detektiv', facts: [
      'Dreitagebart, Brille mit blauen Bügeln, weinroter Kapuzenpullover.',
      'Seine Weste hat 14 Taschen: Werkzeug, Notizblock und vor allem Snacks.',
      'Öffnet Schlösser, kriecht unter Sitzbänke und befragt das Personal.',
      'Hat für jede Lage einen lockeren Spruch.'
    ] }
  ],

  /* Koffer stapeln: Raster (b × h) und Gepäckstücke [Breite, Höhe, Farbe]. Jedes Level geht genau auf. */
  koffer: [
    { w: 4, h: 3, intro: 'Vier Koffer, ein Gepäcknetz. Das schaffst du mit links.',
      pieces: [[2, 2, '#8a4a2a'], [1, 2, '#2f5d8a'], [2, 2, '#6a7a3a'], [1, 2, '#b4372f']] },
    { w: 5, h: 4, intro: 'Die Gräfin reist nie mit wenig Gepäck.',
      pieces: [[2, 3, '#8a4a2a'], [2, 2, '#2f5d8a'], [1, 3, '#6a7a3a'], [2, 1, '#b4372f'], [3, 1, '#c99a3b'], [1, 2, '#5a3a6a']] },
    { w: 6, h: 4, intro: 'Ganz schön eng. Und wem gehört eigentlich die Hutschachtel?',
      pieces: [[3, 2, '#8a4a2a'], [1, 4, '#2f5d8a'], [2, 2, '#6a7a3a'], [3, 1, '#b4372f'], [1, 3, '#c99a3b'], [3, 1, '#5a3a6a'], [1, 1, '#d77a9a']] }
  ],

  /* Weichen stellen: Gleisplan mit Weichen (sw), Stationen (end) und Halten (stop).
     Der Zug fährt von "start" los. Ziel erreichen, gesperrte Gleise meiden, Pflichthalte anfahren. */
  weichen: [
    { intro: 'Der Express soll nach Pontresina. Tippe auf die Weichen, dann auf „Abfahrt“.',
      target: 'C', must: [], blocked: [],
      nodes: {
        start: { x: 30, y: 180, next: 's1' },
        s1: { x: 140, y: 180, sw: ['s2', 's3'] },
        s2: { x: 280, y: 100, sw: ['A', 'B'] },
        s3: { x: 280, y: 260, sw: ['C', 'D'] },
        A: { x: 520, y: 50, end: 'Davos' },
        B: { x: 520, y: 140, end: 'Klosters' },
        C: { x: 520, y: 220, end: 'Pontresina' },
        D: { x: 520, y: 310, end: 'Tirano' }
      } },
    { intro: 'Erst die Post abholen, dann nach Bergün. Achtung: Ein Gleis ist verschüttet!',
      target: 'C', must: ['post'], blocked: [['s2', 's3']],
      nodes: {
        start: { x: 30, y: 200, next: 's1' },
        s1: { x: 110, y: 200, sw: ['s2', 'post'] },
        s2: { x: 220, y: 110, sw: ['A', 's3'] },
        post: { x: 220, y: 290, stop: 'Post', next: 's3' },
        s3: { x: 340, y: 200, sw: ['B', 's4'] },
        s4: { x: 440, y: 280, sw: ['D', 'C'] },
        A: { x: 540, y: 50, end: 'Chur' },
        B: { x: 540, y: 140, end: 'Filisur' },
        D: { x: 540, y: 230, end: 'Preda' },
        C: { x: 540, y: 330, end: 'Bergün' }
      } },
    { intro: 'Nach St. Moritz, mit Halt bei der Post. Und um die Lawine herum!',
      target: 'Z', must: ['post'], blocked: [['s4', 's7']],
      nodes: {
        start: { x: 20, y: 190, next: 's1' },
        s1: { x: 90, y: 190, sw: ['s3', 's2'] },
        s2: { x: 180, y: 100, sw: ['s4', 'post'] },
        s3: { x: 180, y: 280, sw: ['s5', 's4'] },
        post: { x: 280, y: 40, stop: 'Post', next: 's6' },
        s4: { x: 290, y: 190, sw: ['s7', 's6'] },
        s5: { x: 290, y: 320, sw: ['X', 's7'] },
        s6: { x: 400, y: 90, sw: ['A', 's7'] },
        s7: { x: 420, y: 240, sw: ['B', 'Z'] },
        A: { x: 540, y: 40, end: 'Samedan' },
        B: { x: 540, y: 160, end: 'Celerina' },
        Z: { x: 540, y: 270, end: 'St. Moritz' },
        X: { x: 540, y: 340, end: 'Abstellgleis' }
      } }
  ],

  /* Gerichte zusammenstellen: jedem Gast genau ein Gericht. ok = Gerichte, die zum Wunsch passen. Jedes Level hat genau eine Lösung. */
  kueche: [
    { intro: 'Drei Gäste, drei Teller. Gaston schaut dir über die Schulter.',
      dishes: { ris: 'Trüffelrisotto', for: 'Forelle blau', roe: 'Rösti mit Bratwurst' },
      guests: [
        { who: 'graefin', wish: 'Bitte nur etwas mit Trüffel.', ok: ['ris'] },
        { who: 'juwelier', wish: 'Fisch? Niemals.', ok: ['ris', 'roe'] },
        { who: 'michael', wish: 'Ich nehme, was übrig bleibt.', ok: ['ris', 'for', 'roe'] }
      ] },
    { intro: 'Vier Bestellungen auf einmal. Lies die Wünsche genau!',
      dishes: { fon: 'Käsefondue', sup: 'Bündner Gerstensuppe', sal: 'Nüsslisalat mit Ei', ges: 'Zürcher Geschnetzeltes' },
      guests: [
        { who: 'schaffner', wish: 'Etwas Warmes, aber bitte ohne Käse.', ok: ['sup', 'ges'] },
        { who: 'kellnerin', wish: 'Vegetarisch, bitte.', ok: ['fon', 'sal'] },
        { who: 'fremder', wish: '… Kalt.', ok: ['sal'] },
        { who: 'juwelier', wish: 'Fleisch. Aber keine Suppe, die tropft auf die Krawatte.', ok: ['ges'] }
      ] },
    { intro: 'Der grosse Abschiedsabend. Fünf Gäste, fünf Gerichte.',
      dishes: { cap: 'Capuns', pol: 'Polenta mit Pilzen', fo2: 'Forelle blau', mer: 'Meringue mit Doppelrahm', nus: 'Engadiner Nusstorte' },
      guests: [
        { who: 'graefin', wish: 'Etwas Süsses. Aber keine Nüsse, davon bekomme ich Flecken.', ok: ['mer'] },
        { who: 'juwelier', wish: 'Nichts Kaltes und kein Fleisch.', ok: ['pol', 'fo2'] },
        { who: 'melanie', wish: 'Ich hätte gern Fisch.', ok: ['fo2'] },
        { who: 'michael', wish: 'Hauptsache süss!', ok: ['mer', 'nus'] },
        { who: 'koch', wish: 'Ich esse, was übrig bleibt. Wie immer.', ok: ['cap', 'pol', 'fo2', 'mer', 'nus'] }
      ] }
  ]
};

/* ================= BONUSRÄTSEL ================= */
(function () {
  const P = AE.DATA.puzzles;
  const H = (who, text) => ({ who, text });
  const base = { chapter: 0, bonus: true, points: 40, min: 20, penalty: 4 };

  // Begegnung: Alpen-Express ab 20:00 mit 60 km/h; um 20:30 sind 30 km gefahren, 60 km fehlen.
  // Beide zusammen 100 km/h → 36 min → Treffpunkt 21:06.
  P.B1 = Object.assign({}, base, {
    nr: 'B1', title: 'Die Begegnung am Albula', kind: 'Mathe', place: 'Bonus',
    type: 'choice',
    text: '<p>Der Alpen-Express fährt um <b>20:00</b> in Chur ab, mit <b>60 km/h</b>. Die Strecke bis St. Moritz ist <b>90 km</b> lang.</p><p>Um <b>20:30</b> fährt in St. Moritz ein Gegenzug los, mit <b>40 km/h</b>, auf derselben Strecke.</p><p><b>Um wie viel Uhr kreuzen sich die beiden Züge?</b></p>',
    cfg: {
      cols: 2,
      options: [
        { id: 'a', label: '20:54', why: 'So wäre es, wenn beide um 20:00 losfahren würden. Der Gegenzug startet aber später.' },
        { id: 'b', label: '21:00', why: 'Rechne nach, wie weit der Express um 20:30 schon gefahren ist.' },
        { id: 'c', label: '21:06' },
        { id: 'd', label: '21:15', why: 'Zu spät. Beide Züge fahren ja aufeinander zu.' }
      ],
      answer: 'c'
    },
    hints: [
      H('michael', 'Zwei Züge, eine Strecke. Hoffentlich gibt es ein Ausweichgleis!'),
      H('melanie', 'Um 20:30 ist der Express schon 30 km weit. Es fehlen noch 60 km.'),
      H('melanie', 'Ab 20:30 kommen sich die Züge jede Stunde 100 km näher. Wie lange brauchen sie für 60 km?')
    ]
  });

  // Snacks: Schokolade s, Nüsse 2s, Kekse s + 3 → 4s + 3 = 23 → s = 5, Nüsse = 10.
  P.B2 = Object.assign({}, base, {
    nr: 'B2', title: 'Michaels Westentaschen', kind: 'Logik', place: 'Bonus',
    type: 'keypad',
    text: '<p>In Michaels Westentaschen stecken <b>23 Snacks</b>: Schokoriegel, Nusspäckchen und Kekse.</p><p>Es sind <b>doppelt so viele Nusspäckchen wie Schokoriegel</b> und <b>3 Kekse mehr als Schokoriegel</b>.</p><p><b>Wie viele Nusspäckchen hat Michael dabei?</b></p>',
    cfg: { answer: '10', max: 2, wrongMsg: 'Michael zählt nach … nein, das stimmt nicht.' },
    hints: [
      H('michael', 'Ich habe nachgezählt. Zweimal. Dann habe ich einen Keks gegessen und musste neu anfangen.'),
      H('melanie', 'Nenne die Zahl der Schokoriegel S. Dann gibt es 2 × S Nüsse und S + 3 Kekse.'),
      H('melanie', 'S + 2S + S + 3 = 23. Also ist 4 × S = 20.')
    ]
  });

  P.B3 = Object.assign({}, base, {
    nr: 'B3', title: 'Das Reiseplakat', kind: 'Schiebepuzzle', place: 'Bonus',
    points: 50, min: 25, penalty: 5,
    type: 'slide',
    text: '<p>Das alte Reiseplakat des Alpen-Express ist in 15 Teile zerfallen. Tippe ein Teil neben der Lücke an, um es zu verschieben.</p><p><b>Setz das Plakat wieder zusammen.</b></p>',
    cfg: { n: 4, seed: 2026, moves: 140, art: () => AE.Art.poster() },
    hints: [
      H('michael', 'Fünfzehn Teile! Beim letzten Mal waren es neun, und das war schon knapp.'),
      H('melanie', 'Löse zuerst die oberste Reihe, dann die zweite. Danach bleibt ein 2-Reihen-Rätsel übrig.'),
      H('melanie', 'Die letzten zwei Reihen löst du Spalte für Spalte von links nach rechts.')
    ]
  });
})();
;
/* Automatisch erzeugt von tools/bilder-vorbereiten.ps1 – nicht von Hand ändern.
   Liste der gemalten Bilder, die schon vorhanden sind. Fehlt ein Bild, zeigt das Spiel die SVG-Zeichnung. */
window.AE = window.AE || {};
AE.DATA = AE.DATA || {};
AE.DATA.bilder = {
  raeume: {
    'abteil1': { w: 1536, h: 1024 },
    'abteil3': { w: 1536, h: 1024 },
    'abteil4': { w: 1536, h: 1024 },
    'aussichtswagen': { w: 1536, h: 1024 },
    'gepaeckwagen': { w: 1536, h: 1024 },
    'intro-bruecke': { w: 1536, h: 1024 },
    'intro-tunnel': { w: 1536, h: 1024 },
    'kueche': { w: 1536, h: 1024 },
    'lokomotive': { w: 1536, h: 1024 },
    'schlafwagen-gang': { w: 1536, h: 1024 },
    'speisewagen': { w: 1536, h: 1024 }
  },
  figuren: {
    'melanie': { w: 340, h: 1000 },
    'michael': { w: 345, h: 1000 },
    'melanie-hand': { w: 399, h: 1000 },
    'michael-grinsen': { w: 386, h: 1000 },
    'graefin-diamant': { w: 387, h: 1000 },
    'graefin': { w: 366, h: 1000 },
    'schaffner': { w: 393, h: 1000 },
    'juwelier': { w: 366, h: 1000 },
    'koch': { w: 422, h: 1000 },
    'kellnerin': { w: 442, h: 1000 },
    'fremder': { w: 361, h: 1000 }
  },
  objekte: {
    'notizbuch': { w: 506, h: 640 },
    'leiste': { w: 1200, h: 141 },
    'papier': { w: 900, h: 387 },
    'knopf-rot': { w: 346, h: 137 },
    'knopf-gelb': { w: 346, h: 137 },
    'knopf-gruen': { w: 346, h: 138 },
    'knopf-blau': { w: 346, h: 138 },
    'diamant': { w: 400, h: 360 },
    'muenze': { w: 160, h: 137 },
    'lok': { w: 700, h: 230 },
    'wagen': { w: 700, h: 186 }
  },
  oberflaeche: {
    'raetsel-hintergrund': { w: 1200, h: 800 },
    'holz-hintergrund': { w: 480, h: 1440 },
    'pause-menue': { w: 900, h: 805 },
    'pfeil-schild': { w: 420, h: 159 },
    'ausrufezeichen': { w: 128, h: 126 },
    'knopf': { w: 360, h: 146 },
    'knopf-gold': { w: 360, h: 149 },
    'karte-hinweis': { w: 320, h: 207 },
    'karte-brillenblick': { w: 320, h: 206 },
    'plakette': { w: 135, h: 160 }
  }
};
;
/* Alpen-Express – Erzählerstimme im Intro.
   texte:    die Sätze des Erzählers (auch Untertitel).
   aufnahme: eigene Aufnahme als EINE Datei. Pro Satz eine Liste von Abschnitten
             [von, bis, Pause danach] in Sekunden. Fehlt die Aufnahme, spricht die Computerstimme. */
window.AE = window.AE || {};
AE.DATA = AE.DATA || {};
AE.DATA.stimme = {
  texte: [
    'Die Alpen, kurz vor Mitternacht. Der Alpen-Express ist auf seiner berühmtesten Fahrt – mit dem wertvollsten Diamanten der Schweiz an Bord.',
    'Doch im langen Firntunnel geht plötzlich das Licht aus …',
    '… und als es wieder hell wird, ist der Diamant verschwunden. Der Dieb ist noch an Bord.',
    'Zum Glück reisen Detektivin Melanie und Detektiv Michael mit. Hilf ihnen, Rätsel zu lösen, Hinweise zu sammeln und den Dieb zu entlarven!'
  ],
  aufnahme: {
    datei: 'assets/sounds/erzaehler/erzaehler.mp3',
    teile: [
      // „Die Alpen, kurz vor Mitternacht.“ | „Der Alpen-Express … Fahrt –“ | „mit dem … an Bord.“
      [[0.00, 2.00, 0.55], [2.32, 5.16, 0.3], [5.46, 8.15]],
      // „Doch im langen Firntunnel geht plötzlich das Licht aus …“
      [[8.50, 11.41]],
      // „… und als es wieder hell wird, ist der Diamant verschwunden.“ | „Der Dieb ist noch an Bord.“
      [[11.41, 14.50, 0.6], [14.66, 16.03]],
      // „Zum Glück reisen Detektivin Melanie und Detektiv Michael mit.“ | „Hilf ihnen, … zu entlarven!“
      [[16.24, 20.02, 0.45], [20.30, 24.86]]
    ]
  }
};
;
/* Alpen-Express – Dialoge: Comic-Sprechblasen mit Figurenporträt */
(function () {
  const D = AE.Dialog = {};
  let queue = [], resolveFn = null, typing = null, full = '', active = false, current = Promise.resolve();

  D.isActive = () => active;

  /* lines: [[who, text, pose?], …] → Promise, wenn alle Zeilen durch sind */
  D.play = function (lines) {
    // Spricht gerade noch jemand, zuerst ausreden lassen (sonst ginge der erste Dialog verloren und das Spiel bliebe stehen)
    if (active) return current.then(() => D.play(lines));
    current = new Promise((resolve) => {
      if (!lines || !lines.length) { resolve(); return; }
      queue = lines.map((l) => Array.isArray(l) ? { who: l[0], text: l[1], pose: l[2] } : l);
      resolveFn = resolve;
      active = true;
      AE.$('#dialog-block').hidden = false;
      next();
    });
    return current;
  };

  function next() {
    const box = AE.$('#dialog');
    if (!queue.length) {
      box.hidden = true;
      AE.$('#dialog-block').hidden = true;
      active = false;
      const r = resolveFn; resolveFn = null;
      r && r();
      return;
    }
    const line = queue.shift();
    const ch = AE.DATA.chars[line.who] || { name: line.who, side: 'left' };
    box.className = ch.side === 'right' ? 'right' : (ch.side === 'none' ? 'narrator' : '');
    const por = box.querySelector('.dlg-portrait');
    if (ch.side === 'none') { por.className = 'dlg-portrait none'; por.innerHTML = ''; }
    else {
      por.className = 'dlg-portrait';
      por.innerHTML = line.pose === 'hand' ? AE.Art.full(line.who, { pose: 'hand' }) : AE.Art.portrait(line.who, { pose: line.pose });
    }
    box.querySelector('.dlg-name').textContent = typeof ch.name === 'function' ? ch.name() : ch.name;
    box.hidden = false;
    // Animation neu starten
    box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
    typeText(line.text);
  }

  function typeText(text) {
    const el = AE.$('#dialog .dlg-text');
    const nextMark = AE.$('#dialog .dlg-next');
    full = text;
    let i = 0;
    el.textContent = '';
    nextMark.style.visibility = 'hidden';
    clearInterval(typing);
    typing = setInterval(() => {
      i += 2;
      el.textContent = full.slice(0, i);
      if (i % 6 === 0) AE.Audio.sfx('blip');
      if (i >= full.length) finishTyping();
    }, 28);
  }
  function finishTyping() {
    clearInterval(typing);
    typing = null;
    AE.$('#dialog .dlg-text').textContent = full;
    AE.$('#dialog .dlg-next').style.visibility = 'visible';
  }

  function advance(e) {
    if (!active) return;
    e && e.preventDefault();
    if (typing) { finishTyping(); return; }
    AE.Audio.sfx('tap');
    next();
  }

  document.addEventListener('DOMContentLoaded', () => {
    AE.$('#dialog-block').addEventListener('click', advance);
    AE.$('#dialog').addEventListener('click', advance);
  });
})();
;
/* Alpen-Express – Notizbuch: Hinweise, Steckbriefe, offene Fragen, Rätselliste */
(function () {
  const N = AE.Notebook = {};
  let tab = 'hinweise';

  const TABS = [
    { id: 'hinweise', label: 'Hinweise' },
    { id: 'verdaechtige', label: 'Verdächtige' },
    { id: 'fragen', label: 'Fragen' },
    { id: 'raetsel', label: 'Rätsel' }
  ];

  N.open = function (startTab) {
    if (startTab) tab = startTab;
    AE.Audio.sfx('page');
    render();
    AE.$('#notebook').hidden = false;
  };
  N.close = function () {
    AE.$('#notebook').hidden = true;
    // Hinweise gelten jetzt als gelesen
    AE.state.seenClues = AE.state.clues.slice();
    AE.save();
    AE.Game.renderHud();
  };
  N.unseen = () => AE.state.clues.filter((c) => !AE.state.seenClues.includes(c)).length;

  function render() {
    const nb = AE.$('#notebook');
    nb.innerHTML = `<div class="nb">
      <div class="nb-head"><h2>Michaels Notizbuch</h2><button class="icon-btn" data-close aria-label="Schliessen">${AE.Art.icon.close}</button></div>
      <div class="nb-tabs">${TABS.map((t) => `<button class="nb-tab ${t.id === tab ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`).join('')}</div>
      <div class="nb-page">${page()}</div>
    </div>`;
    nb.onclick = (e) => {
      if (e.target === nb || e.target.closest('[data-close]')) { AE.Audio.sfx('tap'); N.close(); return; }
      const t = e.target.closest('[data-tab]');
      if (t) { tab = t.dataset.tab; AE.Audio.sfx('page'); render(); }
    };
  }

  function page() {
    const s = AE.state;
    if (tab === 'hinweise') {
      if (!s.clues.length) return '<p class="nb-empty">Noch keine Hinweise. Löse Rätsel, um Hinweise zu sammeln.</p>';
      return s.clues.slice().reverse().map((id) => {
        const c = AE.DATA.clues[id];
        const isNew = !s.seenClues.includes(id);
        return `<div class="nb-card ${isNew ? 'new' : ''}"><b>${isNew ? '★ ' : ''}${AE.esc(c.title)}</b>${AE.esc(c.text)}</div>`;
      }).join('');
    }
    if (tab === 'verdaechtige') {
      return AE.DATA.suspects.map((sp) => {
        const facts = AE.DATA.facts.filter((f) => f.who === sp.id && f.show());
        return `<div class="suspect"><div class="sp">${AE.Art.portrait(sp.id)}</div><div>
          <h3>${AE.esc(typeof sp.title === 'function' ? sp.title() : sp.title)}</h3><small>${AE.esc(typeof sp.role === 'function' ? sp.role() : sp.role)}</small>
          <ul>${facts.map((f) => `<li>${AE.esc(f.text)}</li>`).join('')}</ul></div></div>`;
      }).join('');
    }
    if (tab === 'fragen') {
      const qs = AE.DATA.questions.filter((q) => q.show());
      return qs.map((q) => {
        const d = q.done();
        return `<div class="q-item ${d ? 'done' : ''}"><span class="qi">${d ? '✔' : '?'}</span><div>${AE.esc(q.text)}${d && q.answer ? `<small>${AE.esc(q.answer)}</small>` : ''}</div></div>`;
      }).join('');
    }
    // Rätselliste: alle Kapitel bis zum aktuellen, das aktuelle zuerst
    let html = '';
    for (let n = s.chapter; n >= 1; n--) {
      const ch = AE.DATA.chapters[n];
      if (!ch) continue;
      html += `<p><b>Kapitel ${ch.nr}: ${AE.esc(ch.title)}</b></p>` + ch.puzzles.map((id) => {
        const p = AE.DATA.puzzles[id];
        const sol = s.solved[id];
        return `<div class="pz-list-item ${sol ? 'ok' : ''}"><span class="n">${p.nr}</span><span>${sol ? AE.esc(p.title) : '???'}<br><small>${AE.esc(p.kind)} · ${AE.esc(p.place)}</small></span><b>${sol ? sol.points + ' P' : '–'}</b></div>`;
      }).join('');
    }
    return html + `<p style="margin-top:12px">Gesamtpunkte: <b>${s.points}</b></p>`;
  }
})();
;
/* Alpen-Express – Rätsel-Engine: Rahmen, Punkte, Hinweise und Rätseltypen */
(function () {
  const P = AE.Puzzles = {};
  P.types = {};
  let cur = null;

  const HINT_LABELS = ['Hinweis 1<br><small>Michael</small>', 'Brillenblick 1<br><small>Melanie</small>', 'Brillenblick 2<br><small>Melanie</small>'];

  P.value = function (id) {
    const d = AE.DATA.puzzles[id];
    const a = AE.state.attempts[id] || 0;
    return Math.max(d.min, d.points - d.penalty * a);
  };

  P.open = function (id) {
    const def = AE.DATA.puzzles[id];
    if (!def || AE.solved(id)) return;
    cur = { id, def, check: null };
    const el = AE.$('#puzzle');
    el.innerHTML = `
      <div class="pz-head">
        <div class="pz-num">${String(def.nr).padStart(2, '0')}</div>
        <div class="pz-title"><b>${AE.esc(def.title)}</b><small>${AE.esc(def.kind)} · ${AE.esc(def.place)}</small></div>
        <div class="pz-value">Wert<b id="pz-val">${P.value(id)}</b>Punkte</div>
        <button class="icon-btn" id="pz-close" aria-label="Rätsel verlassen">${AE.Art.icon.close}</button>
      </div>
      <div class="pz-body">
        <div class="pz-text panel">${def.text}</div>
        <div class="pz-play" id="pz-play"></div>
        <div class="pz-msg" id="pz-msg"></div>
        <div class="pz-side-hints"><div class="pz-hints" id="pz-hints"></div><div id="pz-hintboxes"></div></div>
      </div>
      <button id="pz-more" type="button" hidden>▼ Weiter unten geht es weiter</button>
      <div class="pz-foot">
        <button class="btn" id="pz-back">Zurück</button>
        <button class="btn btn-green" id="pz-check" disabled>Prüfen</button>
      </div>`;
    el.hidden = false;
    AE.$('#pz-close').onclick = P.close;
    AE.$('#pz-back').onclick = P.close;
    AE.$('#pz-check').onclick = () => { if (cur && cur.check) { AE.Audio.sfx('tap'); cur.check(); } };
    renderHints();
    // nur einmal werten, und nur solange genau dieses Raetsel offen ist (schnelles Doppeltippen, Schliessen kurz vor dem Ende)
    const me = cur;
    const live = () => cur === me && !AE.solved(id);
    const api = {
      solve: () => { if (live()) solve(); },
      wrong: (msg) => { if (live()) wrong(msg); },
      canCheck: (on) => { AE.$('#pz-check').disabled = !on; },
      onCheck: (fn) => { cur.check = fn; },
      noCheck: () => { AE.$('#pz-check').hidden = true; },
      msg: (t, ok) => { const m = AE.$('#pz-msg'); m.textContent = t || ''; m.className = 'pz-msg' + (ok ? ' ok' : ''); }
    };
    const draw = () => {
      try { P.types[def.type].render(AE.$('#pz-play'), def.cfg, api); }
      catch (e) { problem(id, e); }
      watchMore();
    };
    AE.Audio.music('puzzle');
    if (P.types[def.type]) { draw(); return; }
    // Rätselteile fehlen (Datei beim Start nicht angekommen): jetzt nachladen
    AE.$('#pz-play').innerHTML = '<p class="pz-note">Rätsel wird geladen …</p>';
    const s = document.createElement('script');
    s.src = 'js/puzzles2.js?neu=' + Date.now();
    s.onload = s.onerror = () => { if (cur === me) draw(); };
    document.body.appendChild(s);
  };

  /* Statt einer leeren Fläche: Meldung mit Knopf */
  function problem(id, e) {
    if (window.console) console.error('Rätsel ' + id, e);
    AE.$('#pz-play').innerHTML = `<div class="panel pz-text"><p><b>Dieses Rätsel konnte nicht geladen werden.</b></p><p>Prüfe die Internetverbindung und lade das Spiel neu. Dein Spielstand bleibt erhalten.</p>
      <button class="btn btn-gold" id="pz-reload">Neu laden</button><p><small>${AE.esc(id + ': ' + (e && e.message))}</small></p></div>`;
    AE.$('#pz-reload').onclick = () => location.reload();
  }

  /* Kleine Bildschirme: Knopf „Weiter unten“, solange ein Teil des Rätsels noch verdeckt ist */
  function watchMore() {
    const body = AE.$('#puzzle .pz-body'), more = AE.$('#pz-more');
    const check = () => {
      const play = AE.$('#pz-play');
      if (!play || !play.lastElementChild) return;
      const keys = play.querySelector('.dc-keys'), cell = play.querySelector('.dc-cell');
      if (keys && cell) {
        // Geheimschrift: die Buchstaben-Tastatur klebt unten, der Knopf steht darüber
        const top = keys.getBoundingClientRect().top;
        more.style.bottom = Math.round(window.innerHeight - top + 6) + 'px';
        more.hidden = cell.getBoundingClientRect().bottom <= top;
        return;
      }
      more.hidden = play.lastElementChild.getBoundingClientRect().bottom - body.getBoundingClientRect().bottom < 30;
    };
    body.onscroll = check;
    more.onclick = () => { AE.Audio.sfx('tap'); body.scrollTop += Math.round(body.clientHeight * 0.7); };
    check();
    setTimeout(check, 400);
    window.onresize = () => { if (AE.$('#pz-more') === more) check(); };
  }

  // Rätsel können auch aus den Extras im Hauptmenü geöffnet werden: dann gibt es keine Szene zum Auffrischen
  const inGame = () => !AE.$('#game').hidden;
  const backToPlace = () => {
    AE.Audio.music(inGame() ? 'scene' : 'mystery');
    if (inGame()) AE.Game.refresh();
    if (AE.Extras) AE.Extras.refresh();
  };

  P.close = function () {
    AE.Audio.sfx('tap');
    AE.$('#puzzle').hidden = true;
    AE.$('#puzzle').innerHTML = '';
    cur = null;
    backToPlace();
  };

  /* ---------- Hinweise ---------- */
  function renderHints() {
    const { id, def } = cur;
    const opened = AE.state.hints[id] || 0;
    const free = def.freeHints || 0;
    AE.$('#pz-hints').innerHTML = def.hints.map((h, i) => {
      let cls = 'hint-btn ' + (i === 0 ? 'h-michael' : 'h-melanie'), cost = '';
      if (i < opened) { cls += ' open'; cost = '<span class="cost done">✓ offen</span>'; }
      else if (i > opened) { cls += ' locked'; cost = `<span class="cost">${AE.Art.icon.lock.replace('<svg', '<svg width="16" height="16"')}</span>`; }
      else cost = i < free ? '<span class="cost">gratis</span>' : `<span class="cost">${AE.Art.icon.coin} 1</span>`;
      return `<button class="${cls}" data-h="${i}">${i === 0 ? AE.Art.icon.bulb.replace('<svg', '<svg width="18" height="18"') : AE.Art.icon.glasses.replace('<svg', '<svg width="18" height="18"')}<span>${HINT_LABELS[i]}</span>${cost}</button>`;
    }).join('');
    AE.$('#pz-hintboxes').innerHTML = def.hints.slice(0, opened).map((h, i) => hintBox(h, i)).join('');
    AE.$('#pz-hints').onclick = (e) => {
      const b = e.target.closest('[data-h]');
      if (b) buyHint(+b.dataset.h);
    };
  }
  function hintBox(h, i) {
    const name = i === 0 ? 'Michael' : 'Brillenblick ' + i;
    return `<div class="hint-box"><div class="hp">${AE.Art.portrait(h.who)}</div><div><b>${name}</b><p>${AE.esc(h.text)}</p></div></div>`;
  }
  function buyHint(i) {
    const { id, def } = cur;
    const opened = AE.state.hints[id] || 0;
    if (i < opened) {
      const box = AE.$$('#pz-hintboxes .hint-box')[i];
      box && box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    if (i > opened) { AE.toast('Erst den vorherigen Hinweis öffnen.'); return; }
    const free = i < (def.freeHints || 0);
    if (!free && AE.state.coins < 1) {
      AE.Audio.sfx('wrong');
      AE.toast('Keine Münzen mehr! Such in den Szenen nach glänzenden Stellen.', 2600);
      return;
    }
    if (!free) AE.state.coins -= 1;
    AE.state.hints[id] = opened + 1;
    AE.save();
    AE.Audio.sfx('hint');
    AE.Game.renderHud(!free);
    renderHints();
    const boxes = AE.$$('#pz-hintboxes .hint-box');
    const last = boxes[boxes.length - 1];
    last && last.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* ---------- Ergebnis ---------- */
  function wrong(msg) {
    const { id } = cur;
    AE.state.attempts[id] = (AE.state.attempts[id] || 0) + 1;
    AE.save();
    AE.Audio.sfx('wrong');
    const v = P.value(id);
    AE.$('#pz-val').textContent = v;
    const play = AE.$('#pz-play');
    play.classList.remove('shake'); void play.offsetWidth; play.classList.add('shake');
    const m = AE.$('#pz-msg');
    m.className = 'pz-msg';
    m.textContent = (msg || 'Das stimmt leider noch nicht.') + ` Wert jetzt: ${v} Punkte.`;
    // Kleine Bildschirme: so weit rollen, dass die Meldung sichtbar ist
    const body = AE.$('#puzzle .pz-body');
    const under = m.getBoundingClientRect().bottom - (body.getBoundingClientRect().bottom - body.clientTop - 4);
    if (under > 0) body.scrollTop += Math.ceil(under);
  }

  function solve() {
    const { id, def } = cur;
    const pts = P.value(id);
    AE.state.solved[id] = { points: pts };
    AE.state.points += pts;
    AE.addClue(def.clue);
    AE.save();
    AE.Audio.sfx('correct');
    setTimeout(() => AE.Audio.sfx('clue'), 500);
    const c = AE.DATA.clues[def.clue];
    const conf = Array.from({ length: 24 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${['#e8463a', '#f1c84a', '#5fa56a', '#3b7fd0', '#c99a3b'][i % 5]};animation-delay:${(i % 8) * 0.08}s"></i>`).join('');
    const box = AE.$('#solved');
    box.innerHTML = `<div class="panel solved-box"><div class="confetti">${conf}</div>
      <h2>Gelöst!</h2>
      <div class="solved-por">${AE.Art.full('melanie', { pose: 'hand' })}</div>
      <div class="solved-pts">${AE.Art.icon.star.replace('<svg', '<svg width="24" height="24" style="vertical-align:-4px"')} +${pts} Punkte</div>
      ${c ? `<div class="clue-card"><b>Neuer Hinweis: ${AE.esc(c.title)}</b>${AE.esc(c.text)}</div>` : ''}
      <button class="btn btn-gold" id="solved-ok">Weiter</button></div>`;
    box.hidden = false;
    AE.$('#solved-ok').onclick = async () => {
      AE.Audio.sfx('tap');
      box.hidden = true;
      AE.$('#puzzle').hidden = true;
      AE.$('#puzzle').innerHTML = '';
      cur = null;
      backToPlace();
      if (def.bonus) return;
      if (def.after) await AE.Dialog.play(def.after);
      if (def.onSolved) await def.onSolved(AE.Game.api);
      AE.Game.refresh();
    };
  }

  /* SVG-Koordinaten eines Tipps */
  function svgPoint(svg, e) {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  const NS = 'http://www.w3.org/2000/svg';
  function addSvg(svg, tag, attrs) {
    const n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k]));
    svg.appendChild(n);
    return n;
  }
  function missMark(svg, x, y) {
    const g = addSvg(svg, 'g', {});
    const s = 9;
    addSvg(g, 'path', { d: `M${x - s} ${y - s} L${x + s} ${y + s} M${x + s} ${y - s} L${x - s} ${y + s}`, class: 'miss-x' });
    g.firstChild.setAttribute('class', 'miss-x');
    setTimeout(() => g.remove(), 800);
  }

  /* ================= TYP: Uhrzeit mit 4 Ziffern ================= */
  P.types.time4 = {
    render(el, cfg, api) {
      const d = [0, 0, 0, 0];
      const max = (i) => i === 0 ? 2 : i === 1 ? (d[0] === 2 ? 3 : 9) : i === 2 ? 5 : 9;
      el.innerHTML = `<div class="uhr-wrap"><svg class="clock-art" viewBox="0 0 120 120">${AE.Art.clock(60, 60, 50, cfg.clock[0], cfg.clock[1])}</svg>
        <div class="digits">${[0, 1, 2, 3].map((i) => `${i === 2 ? '<span class="colon">:</span>' : ''}<div class="digit">
          <button data-d="${i}" data-s="1" aria-label="höher">▲</button><div class="val" id="dg${i}">0</div><button data-d="${i}" data-s="-1" aria-label="tiefer">▼</button></div>`).join('')}</div></div>`;
      const show = () => d.forEach((v, i) => { AE.$('#dg' + i).textContent = v; });
      el.querySelector('.digits').onclick = (e) => {
        const b = e.target.closest('[data-d]');
        if (!b) return;
        const i = +b.dataset.d, s = +b.dataset.s, m = max(i);
        d[i] = (d[i] + s + m + 1) % (m + 1);
        if (d[0] === 2 && d[1] > 3) d[1] = 3;
        AE.Audio.sfx('blip');
        show();
        api.msg('');
      };
      api.canCheck(true);
      api.onCheck(() => {
        if (d.join('') === cfg.answer) api.solve();
        else api.wrong();
      });
    }
  };

  /* ================= TYP: Unterschiede finden ================= */
  P.types.spotdiff = {
    render(el, cfg, api) {
      api.noCheck();
      const found = new Set();
      let misses = 0;
      el.innerHTML = `<div class="pics">
          <div class="pic"><span class="pic-label">${(cfg.labels && cfg.labels[0]) || 'Prospekt (vorher)'}</span>${cfg.before()}</div>
          <div class="pic"><span class="pic-label">${(cfg.labels && cfg.labels[1]) || 'Jetzt'}</span>${cfg.after()}</div>
        </div><div class="found-count" id="fc">Gefunden: 0 / ${cfg.diffs.length}</div>`;
      const svgs = AE.$$('.pic svg', el);
      // gefundene Ringe wieder anzeigen (falls neu geöffnet)
      svgs.forEach((svg) => svg.addEventListener('click', (e) => {
        const p = svgPoint(svg, e);
        const idx = cfg.diffs.findIndex((d, i) => !found.has(i) && Math.hypot(d.x - p.x, d.y - p.y) <= d.r + 6);
        if (idx >= 0) {
          found.add(idx);
          const d = cfg.diffs[idx];
          svgs.forEach((s) => addSvg(s, 'circle', { cx: d.x, cy: d.y, r: d.r, class: 'found-ring' }));
          AE.Audio.sfx('found');
          AE.$('#fc').textContent = `Gefunden: ${found.size} / ${cfg.diffs.length}`;
          misses = 0;
          if (found.size === cfg.diffs.length) setTimeout(api.solve, 700);
        } else if (!cfg.diffs.some((d) => Math.hypot(d.x - p.x, d.y - p.y) <= d.r + 6)) {
          missMark(svg, p.x, p.y);
          AE.Audio.sfx('miss');
          misses++;
          if (misses >= 5) { misses = 0; api.wrong('Zu viele Fehltipps!'); }
        }
      }));
    }
  };

  /* ================= TYP: Versteckte Gegenstände ================= */
  P.types.hidden = {
    render(el, cfg, api) {
      api.noCheck();
      const found = new Set();
      let misses = 0;
      el.innerHTML = `<div class="pics single"><div class="pic">${cfg.art()}</div></div>
        <div class="find-list" id="fl">${cfg.items.map((it) => `<span data-it="${it.id}">${AE.esc(it.label)}</span>`).join('')}</div>`;
      const svg = AE.$('.pic svg', el);
      svg.addEventListener('click', (e) => {
        const p = svgPoint(svg, e);
        const it = cfg.items.find((x) => !found.has(x.id) && Math.hypot(x.x - p.x, x.y - p.y) <= x.r);
        if (it) {
          found.add(it.id);
          addSvg(svg, 'circle', { cx: it.x, cy: it.y, r: it.r, class: 'found-ring' });
          AE.$(`[data-it="${it.id}"]`, el).classList.add('done');
          AE.Audio.sfx(it.coin ? 'coin' : 'found');
          if (it.coin && !AE.flag('pz_muenze_' + it.id)) { AE.setFlag('pz_muenze_' + it.id); AE.addCoins(1); }
          misses = 0;
          if (found.size === cfg.items.length) setTimeout(api.solve, 700);
        } else if (!cfg.items.some((x) => Math.hypot(x.x - p.x, x.y - p.y) <= x.r)) {
          missMark(svg, p.x, p.y);
          AE.Audio.sfx('miss');
          misses++;
          if (misses >= 6) { misses = 0; api.wrong('Zu viele Fehltipps!'); }
        }
      });
    }
  };

  /* ================= TYP: Zuordnen (Personen → Abteile, Schlüssel → Türen) ================= */
  P.types.assign = {
    render(el, cfg, api) {
      const place = {};   // slotId → chipId
      let sel = null;
      const chipHtml = (c, inSlot) => `<div class="chip ${sel === c.id && !inSlot ? 'sel' : ''}" data-chip="${c.id}">${c.art()}<span>${AE.esc(c.label)}</span></div>`;
      const draw = () => {
        const placed = Object.values(place);
        el.innerHTML = `<div class="assign">
          <div class="slots">${cfg.slots.map((s) => {
            const c = place[s.id] && cfg.chips.find((x) => x.id === place[s.id]);
            return `<div class="slot ${sel && !c ? 'target' : ''}" data-slot="${s.id}">
              <div class="slot-art">${s.art()}</div><div class="slot-label">${AE.esc(s.label)}</div>
              <div class="slot-place">${c ? chipHtml(c, true) : ''}</div></div>`;
          }).join('')}</div>
          <div class="chips">${cfg.chips.filter((c) => !placed.includes(c.id)).map((c) => chipHtml(c, false)).join('')}</div>
        </div>`;
        api.canCheck(Object.keys(place).length === cfg.slots.length);
      };
      el.onclick = (e) => {
        const slotEl = e.target.closest('[data-slot]');
        const chipEl = e.target.closest('[data-chip]');
        api.msg('');
        if (slotEl) {
          const sid = slotEl.dataset.slot;
          if (sel) {
            // Chip aus anderem Slot entfernen
            Object.keys(place).forEach((k) => { if (place[k] === sel) delete place[k]; });
            place[sid] = sel;
            sel = null;
            AE.Audio.sfx('found');
          } else if (place[sid]) {
            sel = place[sid];
            delete place[sid];
            AE.Audio.sfx('tap');
          }
          draw();
          return;
        }
        if (chipEl) {
          const cid = chipEl.dataset.chip;
          sel = sel === cid ? null : cid;
          AE.Audio.sfx('tap');
          draw();
        }
      };
      api.onCheck(() => {
        const ok = cfg.slots.every((s) => place[s.id] === cfg.solution[s.id]);
        if (ok) api.solve();
        else api.wrong();
      });
      draw();
    }
  };
})();
;
/* Alpen-Express – weitere Rätseltypen (Kapitel 2–5 und Bonus)
   code      Zahlenschloss mit Rädchen
   keypad    Zifferntastatur (Zahl eintippen)
   choice    eine Antwort auswählen
   multi     mehrere Antworten auswählen
   decode    Geheimschrift Buchstabe für Buchstabe entschlüsseln
   slide     Schiebepuzzle (n × n)
   tiles     Schnipsel drehen und tauschen
   blocks    Klötze/Koffer schieben (wie im Gepäckwagen)
   lights    Lichter-Schalträtsel
   weigh     Balkenwaage mit 2 Wägungen
   table     Logik-Tabelle (pro Platz Werte wählen)
   rub       Durchdruck freirubbeln
   crossexam Kreuzverhör: Aussage + widersprechender Hinweis */
(function () {
  const P = AE.Puzzles;
  const T = P.types;
  const esc = AE.esc;
  const NS = 'http://www.w3.org/2000/svg';

  function svgPoint(svg, e) {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  const art = (cfg) => (cfg.art ? `<div class="pz-art">${cfg.art()}</div>` : '');
  const use = (id) => `<use href="#${id}" xlink:href="#${id}"/>`;

  /* ================= Zahlenschloss ================= */
  T.code = {
    render(el, cfg, api) {
      const n = cfg.answer.length;
      const d = Array(n).fill(0);
      el.innerHTML = `<div class="code-wrap">${art(cfg)}<div class="digits lock">${d.map((_, i) => `<div class="digit">
        <button data-d="${i}" data-s="1" aria-label="höher">▲</button><div class="val" id="cd${i}">0</div><button data-d="${i}" data-s="-1" aria-label="tiefer">▼</button></div>`).join('')}</div></div>`;
      el.querySelector('.digits').onclick = (e) => {
        const b = e.target.closest('[data-d]');
        if (!b) return;
        const i = +b.dataset.d;
        d[i] = (d[i] + +b.dataset.s + 10) % 10;
        AE.$('#cd' + i).textContent = d[i];
        AE.Audio.sfx('blip');
        api.msg('');
      };
      api.canCheck(true);
      api.onCheck(() => (d.join('') === cfg.answer ? api.solve() : api.wrong(cfg.wrongMsg)));
    }
  };

  /* ================= Zifferntastatur ================= */
  T.keypad = {
    render(el, cfg, api) {
      let v = '';
      const max = cfg.max || 6;
      el.innerHTML = `<div class="kp-wrap">${art(cfg)}<div class="kp-feld">
        <div class="kp-display"><span id="kp-val"></span>${cfg.suffix ? `<small>${esc(cfg.suffix)}</small>` : ''}</div>
        <div class="kp">${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map((k) => `<button data-k="${k}" aria-label="${k === '⌫' ? 'löschen' : k === 'C' ? 'alles löschen' : k}">${k}</button>`).join('')}</div></div></div>`;
      const show = () => { AE.$('#kp-val').textContent = v || '–'; api.canCheck(v.length > 0); };
      el.querySelector('.kp').onclick = (e) => {
        const b = e.target.closest('[data-k]');
        if (!b) return;
        const k = b.dataset.k;
        if (k === '⌫') v = v.slice(0, -1);
        else if (k === 'C') v = '';
        else if (v.length < max) v += k;
        AE.Audio.sfx('blip');
        api.msg('');
        show();
      };
      api.onCheck(() => {
        if (v === cfg.answer) api.solve();
        else { api.wrong(cfg.wrongMsg); v = ''; show(); }
      });
      show();
    }
  };

  /* ================= Auswahl (eine / mehrere) ================= */
  function optionsHtml(cfg, sel) {
    return `<div class="opts${cfg.cols ? ' cols' + cfg.cols : ''}">${cfg.options.map((o) => `<button class="opt${sel.has(o.id) ? ' sel' : ''}${o.art ? '' : ' text'}" data-o="${o.id}">
      ${o.art ? `<span class="opt-art">${o.art()}</span>` : ''}<span class="opt-label">${o.label}</span></button>`).join('')}</div>`;
  }
  T.choice = {
    render(el, cfg, api) {
      let sel = null;
      const draw = () => { el.innerHTML = art(cfg) + optionsHtml(cfg, new Set(sel ? [sel] : [])); api.canCheck(!!sel); };
      el.onclick = (e) => {
        const b = e.target.closest('[data-o]');
        if (!b) return;
        sel = b.dataset.o;
        AE.Audio.sfx('tap');
        api.msg('');
        draw();
      };
      api.onCheck(() => {
        if (sel === cfg.answer) api.solve();
        else { const o = cfg.options.find((x) => x.id === sel); api.wrong(o && o.why); }
      });
      draw();
    }
  };
  T.multi = {
    render(el, cfg, api) {
      const sel = new Set();
      const draw = () => { el.innerHTML = art(cfg) + optionsHtml(cfg, sel) + '<p class="pz-note">Du kannst mehrere antippen.</p>'; api.canCheck(sel.size > 0); };
      el.onclick = (e) => {
        const b = e.target.closest('[data-o]');
        if (!b) return;
        const id = b.dataset.o;
        if (sel.has(id)) sel.delete(id); else sel.add(id);
        AE.Audio.sfx('tap');
        api.msg('');
        draw();
      };
      api.onCheck(() => {
        const ok = cfg.answer.length === sel.size && cfg.answer.every((a) => sel.has(a));
        if (ok) api.solve(); else api.wrong(cfg.wrongMsg);
      });
      draw();
    }
  };

  /* ================= Geheimschrift ================= */
  T.decode = {
    render(el, cfg, api) {
      const plainWords = cfg.plain.split(' ');
      const cells = [];
      cfg.words.forEach((w, wi) => w.forEach((t, i) => cells.push({ tok: t, ans: plainWords[wi][i] })));
      const given = cfg.given || {};
      const val = cells.map((c) => given[c.tok] || '');
      let cur = val.findIndex((v) => !v), follow = false;
      // Tablet: Tabelle, Felder und Tasten einzeln anordnen, damit eine Nachschlage-Tabelle beim Tippen sichtbar bleibt
      const lage = (n) => { el.classList.add(n); el.closest('.pz-body').classList.add(n + '-body'); };
      if (cfg.table) lage('geheim');
      if (cfg.table && /morse-table|pb-grid/.test(cfg.table)) lage('nachschlag');
      const draw = () => {
        let k = 0;
        el.innerHTML = `${cfg.table ? `<div class="dc-table">${cfg.table}</div>` : ''}
          <div class="dc-words${cfg.tokClass ? ' wrap' : ''}">${cfg.words.map((w) => `<div class="dc-word">${w.map(() => {
            const i = k++;
            const c = cells[i];
            const hl = cur >= 0 && i !== cur && cfg.propagate && cells[cur].tok === c.tok;
            return `<button class="dc-cell${cfg.tokClass ? ' wide' : ''}${i === cur ? ' cur' : ''}${hl ? ' hl' : ''}${given[c.tok] ? ' given' : ''}" data-c="${i}"><small class="${cfg.tokClass || ''}">${esc(c.tok)}</small><b>${val[i] || ''}</b></button>`;
          }).join('')}</div>`).join('')}</div>
          <div class="dc-keys">${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => `<button data-l="${ch}">${ch}</button>`).join('')}<button data-l="del" class="wide" aria-label="löschen">⌫</button></div>`;
        api.canCheck(val.every((v) => v));
        // nach einer Eingabe zum naechsten leeren Feld mitscrollen
        if (follow) { follow = false; const n = el.querySelector('.dc-cell.cur'); if (n) n.scrollIntoView({ block: 'nearest' }); }
      };
      const setVal = (i, l) => {
        if (cfg.propagate) cells.forEach((c, j) => { if (c.tok === cells[i].tok) val[j] = l; });
        else val[i] = l;
      };
      el.onclick = (e) => {
        const c = e.target.closest('[data-c]');
        const l = e.target.closest('[data-l]');
        if (c) { cur = +c.dataset.c; AE.Audio.sfx('tap'); draw(); return; }
        if (!l || cur < 0 || given[cells[cur].tok]) return;
        if (l.dataset.l === 'del') setVal(cur, '');
        else {
          setVal(cur, l.dataset.l);
          for (let s = 1; s <= cells.length; s++) { const j = (cur + s) % cells.length; if (!val[j]) { cur = j; break; } }
          follow = true;
        }
        AE.Audio.sfx('blip');
        api.msg('');
        draw();
      };
      api.onCheck(() => {
        const bad = cells.filter((c, i) => val[i] !== c.ans).length;
        if (!bad) api.solve();
        else api.wrong(bad === 1 ? 'Ein Buchstabe stimmt noch nicht.' : `${bad} Buchstaben stimmen noch nicht.`);
      });
      draw();
    }
  };

  /* ================= Schiebepuzzle ================= */
  T.slide = {
    render(el, cfg, api) {
      api.noCheck();
      const n = cfg.n, S = 300 / n, N = n * n, B = N - 1;
      const nb = (c) => { const x = c % n, y = Math.floor(c / n), a = []; if (x > 0) a.push(c - 1); if (x < n - 1) a.push(c + 1); if (y > 0) a.push(c - n); if (y < n - 1) a.push(c + n); return a; };
      const r = AE.Art.rng(cfg.seed || 7);
      const pos = [...Array(N).keys()]; // pos[Feld] = Teil
      let blank = B, prev = -1;
      const solved = () => pos.every((t, c) => t === c);
      for (let k = 0; k < (cfg.moves || 90) || solved(); k++) {
        const opts = nb(blank).filter((c) => c !== prev);
        const c = opts[Math.floor(r() * opts.length)];
        [pos[blank], pos[c]] = [pos[c], pos[blank]];
        prev = blank; blank = c;
      }
      let moves = 0;
      el.innerHTML = `<div class="pic slide-pic"><svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
          <defs><g id="slArt">${cfg.art()}</g></defs><rect width="300" height="300" fill="#2a1d14"/>
          <g id="slTiles">${[...Array(B).keys()].map((t) => `<g class="sl-tile" data-t="${t}"><svg width="${S}" height="${S}" viewBox="${(t % n) * S} ${Math.floor(t / n) * S} ${S} ${S}">${use('slArt')}</svg><rect class="sl-edge" width="${S}" height="${S}" rx="3"/></g>`).join('')}</g>
          <g id="slFull" opacity="0" pointer-events="none" style="transition:opacity .6s">${use('slArt')}</g></svg></div>
        <div class="found-count">Züge: <span id="sl-m">0</span></div>`;
      const place = () => pos.forEach((t, c) => {
        if (t === B) return;
        const g = el.querySelector(`[data-t="${t}"]`);
        g.style.transform = `translate(${(c % n) * S}px, ${Math.floor(c / n) * S}px)`;
      });
      place();
      el.querySelector('#slTiles').onclick = (e) => {
        const g = e.target.closest('[data-t]');
        if (!g) return;
        const c = pos.indexOf(+g.dataset.t);
        if (!nb(blank).includes(c)) { AE.Audio.sfx('miss'); return; }
        [pos[blank], pos[c]] = [pos[c], pos[blank]];
        blank = c;
        AE.$('#sl-m').textContent = ++moves;
        AE.Audio.sfx('blip');
        place();
        if (solved()) { el.querySelector('#slFull').setAttribute('opacity', '1'); setTimeout(api.solve, 900); }
      };
    }
  };

  /* ================= Schnipsel drehen und tauschen ================= */
  T.tiles = {
    render(el, cfg, api) {
      api.noCheck();
      const C = cfg.cols, R = cfg.rows, S = 100;
      const at = cfg.start.map(([t, rot]) => ({ t, rot }));
      let sel = -1, done = false, rotated = false;
      el.innerHTML = `<div class="pic tiles-pic"><svg viewBox="0 0 ${C * S} ${R * S}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
          <defs><g id="tlArt">${cfg.art()}</g></defs><rect width="${C * S}" height="${R * S}" fill="#4a2f1c"/><g id="tlTiles"></g></svg></div>
        <p class="pz-note">Teil antippen: auswählen · gleiches Teil nochmal antippen: drehen · ausgewähltes Teil, dann ein anderes antippen: tauschen</p>`;
      const g = el.querySelector('#tlTiles');
      const draw = () => {
        g.innerHTML = at.map((a, c) => {
          const cx = (c % C) * S, cy = Math.floor(c / C) * S, tx = (a.t % C) * S, ty = Math.floor(a.t / C) * S;
          return `<g data-c="${c}" transform="translate(${cx} ${cy})"><g transform="rotate(${a.rot * 90} 50 50)"><svg width="100" height="100" viewBox="${tx} ${ty} 100 100">${use('tlArt')}</svg></g>
            <rect class="tl-edge${sel === c ? ' sel' : ''}" x="2" y="2" width="96" height="96" rx="4"/></g>`;
        }).join('');
      };
      g.onclick = (e) => {
        if (done) return;
        const t = e.target.closest('[data-c]');
        if (!t) return;
        const c = +t.dataset.c;
        // Nach dem Drehen wählt ein Tipp auf ein anderes Teil dieses aus (statt zu tauschen)
        if (sel === -1 || (rotated && sel !== c)) { sel = c; rotated = false; AE.Audio.sfx('tap'); }
        else if (sel === c) { at[c].rot = (at[c].rot + 1) % 4; rotated = true; AE.Audio.sfx('blip'); }
        else { [at[sel], at[c]] = [at[c], at[sel]]; sel = -1; AE.Audio.sfx('found'); }
        draw();
        if (at.every((a, i) => a.t === i && a.rot === 0)) { done = true; sel = -1; draw(); setTimeout(api.solve, 800); }
      };
      draw();
    }
  };

  /* ================= Klötze schieben ================= */
  /* Löser (Breitensuche), auch zum Prüfen der Level: gibt die Mindestzahl Züge zurück oder -1 */
  P.blocksSolve = function (cfg) {
    const W = cfg.w, H = cfg.h, ps = cfg.pieces;
    const key = (st) => st.join(',');
    const start = ps.map((p) => (p.dir === 'h' ? p.x : p.y));
    const win = (st) => {
      const ti = ps.findIndex((p) => p.target), p = ps[ti];
      return cfg.exit.side === 'right' ? st[ti] + p.len === W : st[ti] + p.len === H;
    };
    const grid = (st) => {
      const g = Array(W * H).fill(-1);
      ps.forEach((p, i) => { for (let k = 0; k < p.len; k++) { const x = p.dir === 'h' ? st[i] + k : p.x, y = p.dir === 'h' ? p.y : st[i] + k; g[y * W + x] = i; } });
      return g;
    };
    const seen = new Map([[key(start), 0]]);
    let q = [start];
    while (q.length) {
      const nq = [];
      for (const st of q) {
        const d = seen.get(key(st));
        if (win(st)) return d;
        const g = grid(st);
        ps.forEach((p, i) => {
          for (const dir of [-1, 1]) {
            for (let s = 1; ; s++) {
              const v = st[i] + dir * s;
              const lo = v, hi = v + p.len - 1;
              if (lo < 0 || hi >= (p.dir === 'h' ? W : H)) break;
              const cell = dir < 0 ? lo : hi;
              const x = p.dir === 'h' ? cell : p.x, y = p.dir === 'h' ? p.y : cell;
              if (g[y * W + x] !== -1 && g[y * W + x] !== i) break;
              const ns = st.slice(); ns[i] = v;
              const k = key(ns);
              if (!seen.has(k)) { seen.set(k, d + 1); nq.push(ns); }
            }
          }
        });
      }
      q = nq;
    }
    return -1;
  };
  T.blocks = {
    render(el, cfg, api) {
      api.noCheck();
      const W = cfg.w, H = cfg.h, S = 60;
      const right = cfg.exit.side === 'right';
      let pcs, moves, done;
      const reset = () => { pcs = cfg.pieces.map((p) => Object.assign({}, p)); moves = 0; done = false; };
      reset();
      const vbW = W * S + (right ? 50 : 0), vbH = H * S + (right ? 0 : 50);
      el.innerHTML = `<div class="pic blocks-pic"><svg viewBox="-8 -8 ${vbW + 16} ${vbH + 16}" style="touch-action:none" xmlns="http://www.w3.org/2000/svg">
          ${cfg.board ? cfg.board(W * S, H * S) : `<rect x="-8" y="-8" width="${W * S + 16}" height="${H * S + 16}" rx="10" fill="#3b2414"/>`}
          ${[...Array(W * H).keys()].map((i) => `<rect x="${(i % W) * S + 2}" y="${Math.floor(i / W) * S + 2}" width="${S - 4}" height="${S - 4}" rx="6" fill="#000" fill-opacity=".18"/>`).join('')}
          ${right ? `<path d="M${W * S} ${cfg.exit.row * S + 4} h40 v${S - 8} h-40" fill="#f1d27a" fill-opacity=".35" stroke="#f1d27a" stroke-width="3"/><text x="${W * S + 22}" y="${cfg.exit.row * S + S / 2 + 6}" text-anchor="middle" font-size="18" font-weight="bold" fill="#fff3d6">▶</text>`
          : `<path d="M${cfg.exit.col * S + 4} ${H * S} v40 h${S - 8} v-40" fill="#f1d27a" fill-opacity=".35" stroke="#f1d27a" stroke-width="3"/><text x="${cfg.exit.col * S + S / 2}" y="${H * S + 32}" text-anchor="middle" font-size="18" font-weight="bold" fill="#fff3d6">▼</text>`}
          <g id="bk"></g></svg></div>
        <div class="found-count">Züge: <span id="bk-m">0</span></div>
        <p class="pz-note">Teile mit dem Finger in ihrer Längsrichtung schieben.</p>
        <button class="btn btn-small" id="bk-reset">Neu anfangen</button>`;
      const svg = el.querySelector('svg');
      const g = el.querySelector('#bk');
      const occ = (skip) => {
        const o = Array(W * H).fill(false);
        pcs.forEach((p, i) => { if (i === skip) return; for (let k = 0; k < p.len; k++) o[(p.dir === 'h' ? p.y : p.y + k) * W + (p.dir === 'h' ? p.x + k : p.x)] = true; });
        return o;
      };
      const draw = () => {
        g.innerHTML = pcs.map((p, i) => {
          const w = p.dir === 'h' ? p.len * S : S, h = p.dir === 'h' ? S : p.len * S;
          return `<g class="bk-p" data-p="${i}" style="transform:translate(${p.x * S}px,${p.y * S}px)">${cfg.pieceArt(p, w, h)}</g>`;
        }).join('');
        AE.$('#bk-m').textContent = moves;
      };
      let drag = null;
      svg.addEventListener('pointerdown', (e) => {
        if (done) return;
        const pe = e.target.closest('[data-p]');
        if (!pe) return;
        const i = +pe.dataset.p, p = pcs[i];
        const o = occ(i);
        // freier Bereich in Längsrichtung
        let min = p.dir === 'h' ? p.x : p.y, max = min;
        if (p.dir === 'h') { while (min > 0 && !o[p.y * W + min - 1]) min--; while (max + p.len < W && !o[p.y * W + max + p.len]) max++; }
        else { while (min > 0 && !o[(min - 1) * W + p.x]) min--; while (max + p.len < H && !o[(max + p.len) * W + p.x]) max++; }
        drag = { i, el: pe, start: svgPoint(svg, e), from: p.dir === 'h' ? p.x : p.y, min, max };
        svg.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      svg.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const p = pcs[drag.i], pt = svgPoint(svg, e);
        const delta = (p.dir === 'h' ? pt.x - drag.start.x : pt.y - drag.start.y) / S;
        const v = Math.max(drag.min, Math.min(drag.max, drag.from + delta));
        drag.v = v;
        drag.el.style.transform = p.dir === 'h' ? `translate(${v * S}px,${p.y * S}px)` : `translate(${p.x * S}px,${v * S}px)`;
      });
      const end = () => {
        if (!drag) return;
        const p = pcs[drag.i];
        const v = Math.round(drag.v === undefined ? drag.from : drag.v);
        if (v !== drag.from) { if (p.dir === 'h') p.x = v; else p.y = v; moves++; AE.Audio.sfx('blip'); }
        drag = null;
        draw();
        const t = pcs.find((q) => q.target);
        if (right ? t.x + t.len === W && t.y === cfg.exit.row : t.y + t.len === H && t.x === cfg.exit.col) {
          done = true;
          AE.Audio.sfx('found');
          const te = g.querySelector(`[data-p="${pcs.indexOf(t)}"]`);
          te.style.transition = 'transform .7s ease-in';
          te.style.transform = right ? `translate(${(t.x + 2) * S}px,${t.y * S}px)` : `translate(${t.x * S}px,${(t.y + 2) * S}px)`;
          setTimeout(api.solve, 900);
        }
      };
      svg.addEventListener('pointerup', end);
      svg.addEventListener('pointercancel', end);
      el.querySelector('#bk-reset').onclick = () => { AE.Audio.sfx('tap'); reset(); draw(); };
      draw();
    }
  };

  /* ================= Lichter-Schalträtsel ================= */
  T.lights = {
    render(el, cfg, api) {
      api.noCheck();
      const n = cfg.n || 3;
      let on, presses, done = false;
      const press = (i) => {
        const x = i % n, y = Math.floor(i / n);
        [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const X = x + dx, Y = y + dy; if (X >= 0 && X < n && Y >= 0 && Y < n) on[Y * n + X] = !on[Y * n + X]; });
      };
      const reset = () => { on = Array(n * n).fill(true); cfg.start.forEach(press); presses = 0; };
      reset();
      const lamp = (lit) => `<svg viewBox="0 0 60 70"><circle cx="30" cy="28" r="${lit ? 26 : 0}" fill="#ffe7a0" opacity=".45"/><path d="M30 8 a16 16 0 0 0 -9 29 V46 H39 V37 A16 16 0 0 0 30 8Z" fill="${lit ? '#ffe27a' : '#6b6152'}" stroke="#3a2a20" stroke-width="2.5"/><path d="M22 52 H38 M24 58 H36" stroke="#3a2a20" stroke-width="3" stroke-linecap="round"/></svg>`;
      const draw = () => {
        el.innerHTML = `${art(cfg)}<div class="lt-grid" style="grid-template-columns:repeat(${n},1fr)">${on.map((v, i) => `<button class="lt${v ? ' on' : ''}" data-i="${i}" aria-label="Schalter ${i + 1}">${lamp(v)}<span class="lt-sw"></span></button>`).join('')}</div>
          <div class="found-count">Schaltungen: ${presses}</div><button class="btn btn-small" id="lt-reset">Neu anfangen</button>`;
      };
      el.onclick = (e) => {
        if (done) return;
        if (e.target.closest('#lt-reset')) { AE.Audio.sfx('tap'); reset(); draw(); return; }
        const b = e.target.closest('[data-i]');
        if (!b) return;
        press(+b.dataset.i);
        presses++;
        AE.Audio.sfx('blip');
        draw();
        if (on.every(Boolean)) { done = true; AE.Audio.sfx('found'); setTimeout(api.solve, 800); }
      };
      draw();
    }
  };

  /* ================= Balkenwaage =================
     Der schwere Sack wird erst festgelegt, wenn es nicht mehr anders geht:
     So kann man nur mit klugen Wägungen sicher gewinnen, nicht durch Glück. */
  T.weigh = {
    render(el, cfg, api) {
      api.noCheck();
      const N = cfg.n || 9, MAXW = cfg.weighings || 2;
      let loc, cand, used, picking, tilt, log;
      const reset = () => { loc = Array(N).fill(''); cand = new Set([...Array(N).keys()]); used = 0; picking = false; tilt = 0; log = []; };
      reset();
      const sack = (nr, small) => `<svg viewBox="0 0 40 46"><path d="M10 12 Q6 40 12 44 H28 Q34 40 30 12Z" fill="#c8a06a" stroke="#3a2a20" stroke-width="2"/><path d="M10 12 Q20 4 30 12 L27 8 Q20 2 13 8Z" fill="#a8804a" stroke="#3a2a20" stroke-width="2"/>${small ? '' : `<text x="20" y="34" text-anchor="middle" font-size="14" font-weight="bold" fill="#3a2a20">${nr}</text>`}</svg>`;
      const draw = () => {
        const L = [], R = [];
        loc.forEach((l, i) => { if (l === 'L') L.push(i); if (l === 'R') R.push(i); });
        const a = tilt * 9;
        const pan = (list, x) => list.map((i, k) => `<g transform="translate(${x - 44 + (k % 4) * 22} ${-34 - Math.floor(k / 4) * 18})"><svg width="22" height="25" viewBox="0 0 40 46">${sack(i + 1, true).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></g>`).join('');
        el.innerHTML = `<svg class="wg-scale" viewBox="0 0 320 180">
            <path d="M150 170 h20 l-4 -110 h-12Z" fill="#8a6a1e" stroke="#3a2a20" stroke-width="2"/><rect x="110" y="168" width="100" height="10" rx="4" fill="#5a3a22" stroke="#3a2a20" stroke-width="2"/>
            <g transform="rotate(${a} 160 60)"><rect x="40" y="56" width="240" height="8" rx="4" fill="#c99a3b" stroke="#3a2a20" stroke-width="2"/></g>
            ${[[-1, 50, L], [1, 270, R]].map(([s, x, list]) => { const y = 60 + s * Math.sin(a * Math.PI / 180) * 110; return `<g transform="translate(${x} ${y.toFixed(1)})"><path d="M0 0 L-40 60 M0 0 L40 60" stroke="#3a2a20" stroke-width="1.5"/><path d="M-48 60 h96 q-8 16 -48 16 q-40 0 -48 -16Z" fill="#d4a937" stroke="#3a2a20" stroke-width="2"/><g transform="translate(0 60)">${pan(list, 0)}</g></g>`; }).join('')}
            <circle cx="160" cy="60" r="6" fill="#3a2a20"/></svg>
          <div class="wg-sacks">${loc.map((l, i) => `<button class="wg-sack${l ? ' on' + l : ''}${picking ? ' pick' : ''}" data-s="${i}">${sack(i + 1)}<span>${l === 'L' ? 'links' : l === 'R' ? 'rechts' : '&nbsp;'}</span></button>`).join('')}</div>
          <div class="wg-btns"><button class="btn" id="wg-weigh" ${used >= MAXW || picking ? 'disabled' : ''}>Wiegen (noch ${MAXW - used})</button><button class="btn ${picking ? 'btn-gold' : ''}" id="wg-pick">${picking ? 'Welcher Sack? Antippen!' : 'Schweren Sack wählen'}</button></div>
          <div class="wg-log">${log.map((t) => `<div>${t}</div>`).join('') || '<div>Tippe Säcke an, um sie links oder rechts auf die Waage zu legen.</div>'}</div>`;
      };
      el.onclick = (e) => {
        if (e.target.closest('#wg-pick')) { picking = !picking; AE.Audio.sfx('tap'); draw(); return; }
        if (e.target.closest('#wg-weigh')) {
          const L = [], R = [];
          loc.forEach((l, i) => { if (l === 'L') L.push(i); if (l === 'R') R.push(i); });
          if (!L.length || L.length !== R.length) { AE.Audio.sfx('miss'); api.msg('Leg links und rechts gleich viele Säcke auf die Waage.'); return; }
          const A = [...cand].filter((i) => L.includes(i)), B = [...cand].filter((i) => R.includes(i)), C = [...cand].filter((i) => !L.includes(i) && !R.includes(i));
          let res = C, t = 0;
          if (A.length > res.length) { res = A; t = -1; }
          if (B.length > res.length) { res = B; t = 1; }
          cand = new Set(res);
          tilt = t;
          used++;
          log.push(`Wägung ${used}: ${L.map((i) => i + 1).join(', ')} gegen ${R.map((i) => i + 1).join(', ')} → ${t === 0 ? 'Gleichgewicht' : t < 0 ? 'links schwerer' : 'rechts schwerer'}`);
          AE.Audio.sfx('door');
          api.msg('');
          draw();
          return;
        }
        const b = e.target.closest('[data-s]');
        if (!b) return;
        const i = +b.dataset.s;
        if (picking) {
          if (cand.size === 1 && cand.has(i)) { AE.Audio.sfx('found'); setTimeout(api.solve, 500); return; }
          const other = [...cand].filter((x) => x !== i);
          const truth = other.length ? other[0] : [...Array(N).keys()].find((x) => x !== i);
          api.wrong(`Leider nein, der schwere Sack war Nr. ${truth + 1}. Mit klugen Wägungen findet man ihn sicher.`);
          reset();
          setTimeout(draw, 50);
          return;
        }
        loc[i] = loc[i] === '' ? 'L' : loc[i] === 'L' ? 'R' : '';
        AE.Audio.sfx('blip');
        api.msg('');
        draw();
      };
      draw();
    }
  };

  /* ================= Logik-Tabelle ================= */
  T.table = {
    render(el, cfg, api) {
      const sel = {};
      cfg.cats.forEach((c) => { sel[c.id] = cfg.slots.map(() => -1); });
      const draw = () => {
        el.innerHTML = `<div class="tb">${cfg.slots.map((s, si) => {
          const vals = {};
          cfg.cats.forEach((c) => { vals[c.id] = sel[c.id][si] >= 0 ? c.values[sel[c.id][si]] : null; });
          return `<div class="tb-col"><div class="tb-head">${esc(s)}</div><div class="tb-art">${cfg.slotArt(vals)}</div>
            ${cfg.cats.map((c) => `<button class="tb-btn" data-c="${c.id}" data-s="${si}"><small>${esc(c.label)}</small><b>${vals[c.id] ? esc(vals[c.id].label) : '?'}</b></button>`).join('')}</div>`;
        }).join('')}</div><p class="pz-note">Tippe auf ein Feld, um den nächsten Wert zu wählen.</p>`;
        api.canCheck(cfg.cats.every((c) => sel[c.id].every((v) => v >= 0)));
      };
      el.onclick = (e) => {
        const b = e.target.closest('[data-c]');
        if (!b) return;
        const c = cfg.cats.find((x) => x.id === b.dataset.c), si = +b.dataset.s;
        sel[c.id][si] = (sel[c.id][si] + 1) % c.values.length;
        AE.Audio.sfx('blip');
        api.msg('');
        draw();
      };
      api.onCheck(() => {
        const ok = cfg.cats.every((c) => sel[c.id].every((v, si) => c.values[v].id === cfg.solution[c.id][si]));
        if (ok) api.solve(); else api.wrong(cfg.wrongMsg);
      });
      draw();
    }
  };

  /* ================= Durchdruck freirubbeln ================= */
  T.rub = {
    render(el, cfg, api) {
      api.noCheck();
      el.innerHTML = `<div class="pic rub-pic"><svg viewBox="0 0 300 200" style="touch-action:none" xmlns="http://www.w3.org/2000/svg">
          <defs><mask id="rbM" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="200"><rect width="300" height="200" fill="#000"/><g id="rbS" fill="#fff"></g></mask>
          <filter id="rbN"><feTurbulence baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .3  0 0 0 0 .32  0 0 0 .9 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
          ${cfg.paper()}
          <g opacity=".035">${cfg.text('#3a3a44')}</g>
          <g mask="url(#rbM)"><rect width="300" height="200" fill="#55555e" opacity=".55"/><g>${cfg.text('#f3eedf')}</g></g>
        </svg></div><div class="found-count" id="rb-p">Reib mit dem Finger über das Blatt.</div>`;
      const svg = el.querySelector('svg'), strokes = el.querySelector('#rbS');
      const pts = cfg.samples;
      const hit = pts.map(() => false);
      let down = false, last = null, done = false;
      const add = (p) => {
        if (last && Math.hypot(p.x - last.x, p.y - last.y) < 4) return;
        last = p;
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('cx', p.x.toFixed(1)); c.setAttribute('cy', p.y.toFixed(1)); c.setAttribute('r', 11);
        strokes.appendChild(c);
        pts.forEach((q, i) => { if (!hit[i] && Math.hypot(q[0] - p.x, q[1] - p.y) < 13) hit[i] = true; });
        const share = hit.filter(Boolean).length / pts.length;
        AE.$('#rb-p').textContent = `Freigelegt: ${Math.round(share * 100)} %`;
        if (share >= 0.8 && !done) {
          done = true;
          const r = document.createElementNS(NS, 'rect');
          r.setAttribute('width', 300); r.setAttribute('height', 200);
          strokes.appendChild(r);
          AE.Audio.sfx('found');
          setTimeout(api.solve, 1400);
        }
      };
      svg.addEventListener('pointerdown', (e) => { down = true; svg.setPointerCapture(e.pointerId); add(svgPoint(svg, e)); e.preventDefault(); });
      svg.addEventListener('pointermove', (e) => { if (down && !done) add(svgPoint(svg, e)); });
      const up = () => { down = false; last = null; };
      svg.addEventListener('pointerup', up);
      svg.addEventListener('pointercancel', up);
    }
  };

  /* ================= Kreuzverhör ================= */
  T.crossexam = {
    render(el, cfg, api) {
      let round = 0, sS = -1, sC = null;
      const draw = () => {
        const r = cfg.rounds[round];
        const ch = AE.DATA.chars[r.who];
        el.innerHTML = `<div class="cx">
          <div class="cx-head"><div class="cx-por">${AE.Art.portrait(r.who)}</div><div><small>Runde ${round + 1} von ${cfg.rounds.length}</small><b>${esc(ch.name)}</b></div></div>
          <div class="cx-st">${r.statements.map((s, i) => `<button class="cx-s${sS === i ? ' sel' : ''}" data-st="${i}">„${esc(s.text)}“</button>`).join('')}</div>
          <div class="cx-q">Welcher Hinweis aus dem Notizbuch widerspricht?</div>
          <div class="cx-clues">${AE.state.clues.map((id) => `<button class="cx-c${sC === id ? ' sel' : ''}" data-cl="${id}">${esc(AE.DATA.clues[id].title)}</button>`).join('')}</div></div>`;
        api.canCheck(sS >= 0 && !!sC);
      };
      el.onclick = (e) => {
        const s = e.target.closest('[data-st]'), c = e.target.closest('[data-cl]');
        if (s) sS = +s.dataset.st;
        else if (c) sC = c.dataset.cl;
        else return;
        AE.Audio.sfx('tap');
        api.msg('');
        draw();
      };
      api.onCheck(() => {
        const r = cfg.rounds[round], st = r.statements[sS];
        if (st.lie && r.clues.includes(sC)) {
          AE.Audio.sfx('found');
          round++;
          sS = -1; sC = null;
          if (round >= cfg.rounds.length) { api.solve(); return; }
          api.msg('Widerspruch gefunden! Nächste Runde.', true);
          draw();
        } else api.wrong(st.lie ? 'Die Aussage ist verdächtig, aber dieser Hinweis passt nicht dazu.' : 'Diese Aussage passt zu den Hinweisen.');
      });
      draw();
    }
  };
})();
;
/* Alpen-Express – Szenen, Zugplan, Anzeige oben, Seitenleiste */
(function () {
  const G = AE.Game = {};
  let busy = false;

  const chapter = () => AE.DATA.chapters[AE.state.chapter];

  /* Schnittstelle für die Inhalte in data/*.js */
  G.api = {
    say: (lines) => AE.Dialog.play(lines),
    puzzle: (id) => AE.Puzzles.open(id),
    setFlag: (n) => AE.setFlag(n),
    once: (n) => { if (AE.flag(n)) return false; AE.setFlag(n); return true; },
    goto: (id) => G.goto(id),
    coin: (id, x, y) => giveCoin(id, x, y),
    chapterEnd: (nr) => chapterEnd(nr)
  };

  G.start = async function () {
    AE.showScreen('game');
    AE.Audio.train(true, 0.45);
    AE.Audio.music('scene');
    G.renderAll();
    if (!AE.state.tutorialDone) {
      await AE.wait(400);
      await AE.Dialog.play(chapter().tutorial);
      AE.state.tutorialDone = true;
      AE.save();
      G.refresh();
    } else if (AE.state.chapterDone[AE.state.chapter] && AE.DATA.chapters[AE.state.chapter + 1]) {
      await G.nextChapter();
    } else {
      await enterScene(true);
    }
  };

  G.renderAll = function () {
    renderTrain();
    G.renderHud();
    renderScene();
    renderSide();
  };
  G.refresh = function () {
    if (AE.$('#game').hidden) return;
    G.renderAll();
  };

  G.goto = async function (id) {
    if (id === AE.state.scene) return;
    AE.Audio.sfx('door');
    AE.state.scene = id;
    AE.save();
    const sc = AE.$('#scene');
    sc.style.transition = 'opacity .25s';
    sc.style.opacity = '0';
    await AE.wait(250);
    G.renderAll();
    sc.style.opacity = '1';
    await enterScene(false);
  };

  async function enterScene() {
    const conf = sceneConf(AE.state.scene);
    if (conf.onEnter) { await conf.onEnter(G.api); G.refresh(); }
  }

  /* Nächstes Kapitel beginnen */
  G.nextChapter = async function () {
    const n = AE.state.chapter + 1;
    const ch = AE.DATA.chapters[n];
    if (!ch) return;
    AE.state.chapter = n;
    AE.save();
    AE.Audio.sfx('whistle');
    const card = document.createElement('div');
    card.className = 'chapter-card';
    card.innerHTML = `<small>Kapitel ${n}</small><b>${AE.esc(ch.title)}</b>`;
    AE.$('#game').appendChild(card);
    setTimeout(() => card.remove(), 2600);
    AE.state.scene = ch.startScene;
    AE.save();
    G.renderAll();
    await AE.wait(1600);
    if (ch.intro) await AE.Dialog.play(ch.intro);
    G.refresh();
    await enterScene();
  };

  /* ---------- Zugplan ---------- */
  // gemalte Lok bzw. gemalter Wagen, sonst das kleine SVG-Symbol
  function wagonPic(id) {
    const src = AE.Art.obj(id === 'lok' ? 'lok' : 'wagen');
    return src ? `<img class="wagon-pic ${id === 'lok' ? 'lok' : ''}" src="${src}" alt="">` : AE.Art.wagonIcon[id];
  }
  function renderTrain() {
    const ch = chapter();
    const curWagon = AE.DATA.scenes[AE.state.scene].wagon;
    AE.$('#trainmap').innerHTML = AE.DATA.train.map((w) => {
      const conf = ch.wagons[w.id];
      const open = conf && conf.open();
      const isNew = open && w.id !== curWagon && !AE.state.visited[w.id];
      return `<button class="wagon ${w.id === curWagon ? 'current' : ''} ${open ? '' : 'locked'} ${isNew ? 'new' : ''}" data-wagon="${w.id}" aria-label="${w.name}">
        ${wagonPic(w.id)}<span>${w.short}</span>${open ? '' : `<span class="lock">${AE.Art.icon.lock}</span>`}</button>`;
    }).join('');
    AE.state.visited[curWagon] = true;
  }

  /* ---------- Anzeige oben ---------- */
  G.renderHud = function (bumpCoins) {
    const s = AE.state;
    AE.$('#hud-coins').innerHTML = `${AE.Art.icon.coin}<span>${s.coins}</span>`;
    AE.$('#hud-points').innerHTML = `${AE.Art.icon.star}<span>${s.points}</span>`;
    const unseen = AE.Notebook.unseen();
    AE.$('#btn-notebook').innerHTML = AE.Art.icon.book + (unseen ? `<span class="badge">${unseen}</span>` : '');
    AE.$('#btn-sound').innerHTML = AE.settings.sound ? AE.Art.icon.soundOn : AE.Art.icon.soundOff;
    AE.$('#btn-menu').innerHTML = AE.Art.icon.menu;
    if (bumpCoins) {
      const c = AE.$('#hud-coins');
      c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
    }
  };

  /* ---------- Szene ---------- */
  let cur = null;          // aktives gemaltes Raumbild { def, room, k } oder null
  let lastScene = null;    // für das Beibehalten der Wisch-Position

  function sceneBild(def) {
    const room = def.bild && AE.Art.roomImg(def.bild.name);
    return room ? { b: def.bild, room, k: def.bild.k || 2.5 } : null;
  }

  /* Szene mit allen Ergänzungen aus den Kapiteln 1 … aktuelles Kapitel.
     Ein Kapitel kann pro Szene Tippflächen ersetzen/ergänzen (gleiche id = ersetzen),
     Figuren ein-/ausblenden (hide: true), Münzen, eine Zusatzgrafik (overlay) und onEnter festlegen. */
  function sceneConf(id) {
    const def = AE.DATA.scenes[id];
    const conf = {
      def, title: def.title, onEnter: def.onEnter,
      hotspots: def.hotspots.slice(),
      chars: def.bild ? (def.bild.chars || []).slice() : [],
      coins: (def.coins || []).slice(),
      overlays: def.bild && def.bild.overlay ? [def.bild.overlay] : [],
      svgOverlays: []
    };
    for (let n = 1; n <= AE.state.chapter; n++) {
      const ch = AE.DATA.chapters[n];
      const o = ch && ch.scenes && ch.scenes[id];
      if (!o) continue;
      (o.hotspots || []).forEach((h) => {
        const i = conf.hotspots.findIndex((x) => x.id === h.id);
        if (i >= 0) conf.hotspots[i] = Object.assign({}, conf.hotspots[i], h);
        else conf.hotspots.push(h);
      });
      (o.chars || []).forEach((c) => {
        const i = conf.chars.findIndex((x) => x.id === c.id);
        if (i >= 0) { if (c.hide) conf.chars.splice(i, 1); else conf.chars[i] = Object.assign({}, conf.chars[i], c); }
        else if (!c.hide) conf.chars.push(c);
      });
      (o.coins || []).forEach((c) => conf.coins.push(c));
      if (o.overlay) conf.overlays.push(o.overlay);
      if (o.svgOverlay) conf.svgOverlays.push(o.svgOverlay);
      if (o.onEnter) conf.onEnter = o.onEnter;
      if (o.title) conf.title = o.title;
    }
    // Münzen, die nur im Bild-Eintrag stehen, gehören ebenfalls zur Szene
    if (def.bild && def.bild.coins) Object.keys(def.bild.coins).forEach((cid) => { if (!conf.coins.some((c) => c.id === cid)) conf.coins.push({ id: cid }); });
    conf.hotspots = conf.hotspots.filter((h) => !h.hide || !h.hide());
    conf.chars = conf.chars.filter((c) => !c.show || c.show());
    return conf;
  }
  G.sceneConf = sceneConf;

  function renderScene() {
    const def = AE.DATA.scenes[AE.state.scene];
    const sc = AE.$('#scene');
    const keepScroll = lastScene === AE.state.scene ? sc.scrollLeft : null;
    lastScene = AE.state.scene;
    cur = sceneBild(def);
    const conf = sceneConf(AE.state.scene);
    if (cur) renderImageScene(conf, keepScroll);
    else {
      sc.classList.remove('pan');
      renderSvgScene(conf);
    }
    AE.$('#scene-title').textContent = conf.title;
    const obj = chapter().objective();
    AE.$('#objective-bar').innerHTML = `<b>Ziel:</b><span>${AE.esc(obj[0])}${obj.length > 1 ? ` <small>(+${obj.length - 1})</small>` : ''}</span>`;
  }

  /* Gemaltes Raumbild mit Figuren, Tippflächen und Münzen darüber */
  function renderImageScene(conf, keepScroll) {
    const { b, room, k } = cur;
    const coins = conf.coins.filter((c) => !AE.state.coinsFound.includes(c.id) && (b.coins[c.id] || c.img))
      .map((c) => {
        const [x, y] = b.coins[c.id] || c.img;
        return `<g class="clamp"><g class="coin" data-coin="${c.id}"><circle class="hit" cx="${x}" cy="${y}" r="${26 * k}"/>${AE.Art.coinShape(x, y, 8 * k)}</g></g>`;
      }).join('');
    const order = Object.keys(b.spots).concat(conf.hotspots.filter((h) => h.img && !b.spots[h.id]).map((h) => h.id));
    const hs = order.map((id) => {
      const h = conf.hotspots.find((x) => x.id === id);
      if (!h) return '';
      const [x, y, w, hh] = h.img || b.spots[id];
      const my = Math.max(16 * k, y + 4 * k);
      const mark = h.mark && h.mark() && AE.state.tutorialDone
        ? `<g class="clamp"><g transform="translate(${x + w / 2} ${my}) scale(${k})">${markShape()}</g></g>` : '';
      return `<g class="hs" data-hs="${id}"><rect class="hs-area" x="${x}" y="${y}" width="${w}" height="${hh}" rx="${12 * k}"/>${mark}</g>`;
    }).join('');
    let clips = '';
    const chars = conf.chars.map((c, i) => {
      const fig = c.h ? AE.Art.standing(c.id, c.x, c.y, c.h, c.o) : AE.Art.place(c.id, c.x - 60 * c.s, c.y, c.s, c.o);
      if (c.clip) {
        clips += `<clipPath id="cc${i}"><rect x="-99" y="-99" width="${room.w + 200}" height="${c.clip + 99}"/></clipPath>`;
        return `<g clip-path="url(#cc${i})">${fig}</g>`;
      }
      // ganze Figuren (nicht absichtlich angeschnittene) bleiben ganz im Bild
      return c.fade ? `<g mask="url(#mFade)">${fig}</g>` : `<g class="clamp fig">${fig}</g>`;
    }).join('');
    const sc = AE.$('#scene');
    sc.innerHTML = `<svg class="room" viewBox="0 0 ${room.w} ${room.h}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
      ${AE.Art.DEFS}<defs>${clips}</defs>
      ${AE.Art.imgTag(room.src, 0, 0, room.w, room.h, 'preserveAspectRatio="none"')}
      ${chars}${conf.overlays.map((f) => f()).join('')}
      <g>${hs}</g><g>${coins}</g></svg>`;
    fitScene();
    if (sc.classList.contains('pan')) {
      const scale = sc.scrollWidth / room.w;
      sc.scrollLeft = keepScroll !== null ? keepScroll : (b.focusX || room.w / 2) * scale - sc.clientWidth / 2;
      if (keepScroll === null && G.api.once('tip_wischen')) {
        // Tipp erst zeigen, wenn gerade niemand spricht (sonst überdeckt er die erste Sprechblase)
        const tip = () => (AE.Dialog.isActive() ? setTimeout(tip, 600) : AE.toast('Tipp: Wische zur Seite, um den ganzen Wagen zu sehen.', 3200));
        setTimeout(tip, 900);
      }
    }
    updateArrows();
  }

  /* Ausrufezeichen über Personen und Gegenständen (Mittelpunkt 0/0, ca. 30 × 30): gemalt oder gezeichnet */
  function markShape(cx, cy) {
    const src = AE.Art.ui('ausrufezeichen');
    const x = cx || 0, y = cy || 0;
    return src
      ? `<g class="hs-mark img">${AE.Art.imgTag(src, x - 15, y - 15, 30, 30)}</g>`
      : `<g class="hs-mark"><circle cx="${x}" cy="${y}" r="13"/><text x="${x}" y="${y}">!</text></g>`;
  }

  /* Ersatz-Zeichnung ohne Bild: Koordinaten aus dem Bild (1536 × 1024) auf die SVG-Szene (600 × 660) umrechnen */
  const MX = 600 / 1536, MY = 660 / 1024;
  G.mapRect = (r) => [Math.round(r[0] * MX), Math.round(r[1] * MY), Math.round(r[2] * MX), Math.round(r[3] * MY)];
  function svgRect(def, h) {
    if (h.x !== undefined) return h;
    const r = h.img || (def.bild && def.bild.spots && def.bild.spots[h.id]);
    if (!r) return null;
    const [x, y, w, hh] = G.mapRect(r);
    return Object.assign({}, h, { x, y, w, h: hh });
  }
  function svgCoin(def, c) {
    if (c.x !== undefined) return c;
    const p = c.img || (def.bild && def.bild.coins && def.bild.coins[c.id]);
    return p ? Object.assign({}, c, { x: Math.round(p[0] * MX), y: Math.round(p[1] * MY) }) : null;
  }
  G.svgCoin = svgCoin;

  function renderSvgScene(conf) {
    const def = conf.def;
    if (def.bild && def.bild.coins) Object.keys(def.bild.coins).forEach((id) => { if (!conf.coins.some((c) => c.id === id)) conf.coins.push({ id }); });
    const coins = conf.coins.filter((c) => !AE.state.coinsFound.includes(c.id)).map((c) => svgCoin(def, c)).filter(Boolean)
      .map((c) => `<g class="coin" data-coin="${c.id}"><circle class="hit" cx="${c.x}" cy="${c.y}" r="26"/>${AE.Art.coinShape(c.x, c.y, 8)}</g>`).join('');
    const hs = conf.hotspots.map((h) => svgRect(def, h)).filter(Boolean).map((h) => {
      const mark = h.mark && h.mark() && AE.state.tutorialDone ? markShape(h.x + h.w / 2, Math.max(19, h.y + 4)) : '';
      return `<g class="hs" data-hs="${h.id}"><rect class="hs-area" x="${h.x}" y="${h.y}" width="${h.w}" height="${h.h}" rx="12"/>${mark}</g>`;
    }).join('');
    const ext = def.ext ? `<rect x="-200" y="-900" width="1000" height="900" fill="${def.ext.top}"/><rect x="-200" y="659" width="1000" height="900" fill="${def.ext.bottom}"/>${def.ext.art ? def.ext.art() : ''}` : '';
    // Figuren aus der Bild-Fassung (nur bei Ersatz-Räumen, die alten SVG-Szenen zeichnen ihre Figuren selbst)
    const chars = def.svgChars ? conf.chars.map((c) => {
      if (c.h) return AE.Art.standing(c.id, c.x * MX, c.y * MY, c.h * MY, c.o);
      const s = c.s * 0.62;
      const fig = AE.Art.place(c.id, c.x * MX - 60 * s, c.y * MY, s, c.o);
      return c.fade ? `<g mask="url(#mFade)">${fig}</g>` : fig;
    }).join('') : '';
    AE.$('#scene').innerHTML = `<svg viewBox="0 0 600 660" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${def.art()}${ext}${chars}${conf.svgOverlays.map((f) => f()).join('')}<g>${hs}</g><g>${coins}</g></svg>`;
    fitScene();
    updateArrows();
  }

  /* Bildgrösse an den Platz anpassen.
     Gemaltes Bild: schmaler Platz → Höhe füllen und seitlich wischen; breiter Platz → Breite füllen, oben/unten etwas abschneiden.
     SVG-Szene (Hochformat): oben und unten verlängern statt leere Balken zu zeigen. */
  function fitScene() {
    const svg = AE.$('#scene svg');
    const wrap = AE.$('#scene-wrap');
    if (!svg || !wrap.clientWidth) return;
    const w = wrap.clientWidth, h = wrap.clientHeight;
    const sc = AE.$('#scene');
    if (cur) {
      const { room, b } = cur;
      if (w / h < room.w / room.h) {
        svg.style.width = Math.round(h * room.w / room.h) + 'px';
        svg.style.height = h + 'px';
        svg.setAttribute('viewBox', `0 0 ${room.w} ${room.h}`);
        sc.classList.add('pan');
      } else {
        svg.style.width = w + 'px';
        svg.style.height = h + 'px';
        const vh = room.w * h / w;
        const fy = b.focusY || room.h / 2;
        let y = fy - vh / 2;
        // Ausschnitt so legen, dass alle ganzen Figuren hineinpassen (wenn möglich)
        const m = 10 * room.w / w;
        let f0 = Infinity, f1 = -Infinity;
        AE.$$('.clamp.fig', svg).forEach((g) => { g.removeAttribute('transform'); const bb = g.getBBox(); f0 = Math.min(f0, bb.y); f1 = Math.max(f1, bb.y + bb.height); });
        if (f1 > f0 && f1 - f0 <= vh - 2 * m) y = Math.min(Math.max(y, f1 + m - vh), f0 - m);
        y = Math.max(0, Math.min(room.h - vh, y));
        svg.setAttribute('viewBox', `0 ${y.toFixed(1)} ${room.w} ${vh.toFixed(1)}`);
        sc.classList.remove('pan');
      }
      clampItems(svg);
      return;
    }
    svg.style.width = svg.style.height = '';
    if (h / w > 660 / 600) {
      const H = Math.min(600 * h / w, 1400);
      svg.setAttribute('viewBox', `0 ${(-(H - 660) * 0.55).toFixed(1)} 600 ${H.toFixed(1)}`);
    } else svg.setAttribute('viewBox', '0 0 600 660');
  }
  /* Alles mit der Klasse .clamp (Ausrufezeichen, Schilder, Münzen, ganze Figuren) vollständig in den sichtbaren
     Ausschnitt schieben, mit etwas Abstand zum Rand. Unten bleibt Platz für die Ziel-Leiste (nur Hochformat);
     Figuren dürfen hinter der Ziel-Leiste stehen, aber nie aus dem Bild ragen. */
  function clampItems(svg) {
    const vb = svg.viewBox.baseVal;
    if (!vb || !vb.height || !svg.clientHeight) return;
    const u = vb.height / svg.clientHeight;            // Bild-Einheiten pro Bildschirm-Pixel
    const ob = AE.$('#objective-bar');
    const obPx = ob && ob.offsetParent && getComputedStyle(ob).display !== 'none' ? ob.offsetHeight + 14 : 0;
    // oben: Platz für das Ortsschild (bleibt beim Wischen stehen, würde sonst ein „!“ verdecken)
    const tl = AE.$('#scene-title');
    const tPx = tl && tl.offsetHeight ? tl.offsetTop + tl.offsetHeight + 12 : 10;
    const m = 10 * u;
    AE.$$('.clamp', svg).forEach((g) => {
      g.removeAttribute('transform');
      const bb = g.getBBox();
      if (!bb.width && !bb.height) return;
      const fig = g.classList.contains('fig');
      const L = vb.x + m, R = vb.x + vb.width - m, T = vb.y + (fig ? 4 * u : Math.max(m, tPx * u));
      const B = vb.y + vb.height - (fig ? 4 * u : Math.max(m, obPx * u));
      let dx = 0, dy = 0;
      if (bb.width <= R - L) { if (bb.x < L) dx = L - bb.x; else if (bb.x + bb.width > R) dx = R - bb.x - bb.width; }
      if (bb.height <= B - T) { if (bb.y < T) dy = T - bb.y; else if (bb.y + bb.height > B) dy = B - bb.y - bb.height; } else dy = T - bb.y;
      if (dx || dy) g.setAttribute('transform', `translate(${dx.toFixed(1)} ${dy.toFixed(1)})`);
    });
  }

  window.addEventListener('resize', () => {
    if (AE.$('#game').hidden) return;
    const sc = AE.$('#scene');
    const mid = sc.scrollWidth ? (sc.scrollLeft + sc.clientWidth / 2) / sc.scrollWidth : 0.5;
    fitScene();
    if (sc.classList.contains('pan')) sc.scrollLeft = mid * sc.scrollWidth - sc.clientWidth / 2;
    updateArrows();
  });

  /* Pfeile links/rechts, wenn man den Wagen seitlich verschieben kann */
  function updateArrows() {
    const sc = AE.$('#scene');
    const l = AE.$('#pan-left'), r = AE.$('#pan-right');
    if (!l) return;
    const pan = sc.classList.contains('pan');
    l.hidden = !pan || sc.scrollLeft < 8;
    r.hidden = !pan || sc.scrollLeft > sc.scrollWidth - sc.clientWidth - 8;
  }
  function panBy(dir) {
    const sc = AE.$('#scene');
    AE.Audio.sfx('tap');
    sc.scrollBy({ left: dir * sc.clientWidth * 0.6, behavior: 'smooth' });
  }
  /* Koordinaten einer Münze im aktuellen Bild (Inhalte geben die SVG-Koordinaten an) */
  function coinXY(id, x, y) {
    if (cur && cur.b.coins[id]) return cur.b.coins[id];
    const extra = cur && sceneConf(AE.state.scene).coins.find((c) => c.id === id && c.img);
    if (extra) return extra.img;
    if (cur) return null;
    if (x === undefined) {
      const cf = sceneConf(AE.state.scene);
      const c = svgCoin(cf.def, cf.coins.find((q) => q.id === id) || { id });
      return c ? [c.x, c.y] : null;
    }
    return [x, y];
  }

  /* ---------- Seitenleiste (Tablet quer) ---------- */
  function renderSide() {
    const obj = chapter().objective();
    const last = AE.state.clues.slice(-3).reverse();
    AE.$('#side-info').innerHTML = `
      <div class="side-sec"><h3>Kapitel ${chapter().nr}: ${AE.esc(chapter().title)}</h3>
        <div class="side-card"><b>Ziel</b><ul>${obj.map((o) => `<li>${AE.esc(o)}</li>`).join('')}</ul></div></div>
      <div class="side-sec"><h3>Neueste Hinweise</h3>
        ${last.length ? last.map((id) => `<div class="side-card"><b>${AE.esc(AE.DATA.clues[id].title)}</b><br>${AE.esc(AE.DATA.clues[id].text)}</div>`).join('') : '<div class="side-card"><i>Noch keine Hinweise.</i></div>'}
        <button class="btn btn-small" data-open-nb style="width:100%">${AE.Art.icon.book.replace('<svg', '<svg width="24" height="24"')} Notizbuch öffnen</button></div>`;
  }

  /* ---------- Münzen ---------- */
  function giveCoin(id, x, y) {
    if (AE.state.coinsFound.includes(id)) return false;
    AE.state.coinsFound.push(id);
    AE.addCoins(1);
    AE.Audio.sfx('coin');
    const p = coinXY(id, x, y);
    if (p) {
      const svg = AE.$('#scene svg');
      if (svg) {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.innerHTML = AE.Art.coinShape(p[0], p[1], 9 * (cur ? cur.k : 1));
        g.setAttribute('class', 'coin taken');
        svg.appendChild(g);
        setTimeout(() => g.remove(), 800);
      }
    }
    AE.toast('+1 Münze', 1000);
    return true;
  }

  /* ---------- Kapitel-Ende ---------- */
  async function chapterEnd(nr) {
    AE.state.chapterDone[nr] = true;
    AE.save();
    AE.Audio.music('happy');
    AE.Audio.sfx('whistle');
    const ch = AE.DATA.chapters[nr];
    const next = AE.DATA.chapters[nr + 1];
    const sum = ch.puzzles.reduce((a, id) => a + (AE.state.solved[id] ? AE.state.solved[id].points : 0), 0);
    const max = ch.puzzles.reduce((a, id) => a + AE.DATA.puzzles[id].points, 0);
    const box = AE.$('#solved');
    box.innerHTML = `<div class="panel solved-box chapter-box">
      <h2>Kapitel ${nr} gelöst!</h2>
      <p style="margin:4px 0 0;font-family:Georgia;font-size:1.15rem"><b>„${AE.esc(ch.title)}“</b></p>
      <div style="display:flex;justify-content:center;gap:4px;height:150px">
        <div style="width:130px">${AE.Art.full('melanie', { pose: 'hand' })}</div>
        <div style="width:130px">${AE.Art.full('michael', { pose: 'grin' })}</div>
      </div>
      <div class="solved-pts">${AE.Art.icon.star.replace('<svg', '<svg width="24" height="24" style="vertical-align:-4px"')} ${sum} von ${max} Punkten</div>
      ${next ? `<p>Der Dieb ist noch an Bord … Weiter geht es mit <b>Kapitel ${nr + 1}: „${AE.esc(next.title)}“</b>.</p>` : ''}
      <div class="modal-btns">${next ? `<button class="btn btn-gold" data-v="next">Weiter zu Kapitel ${nr + 1}</button>` : `<button class="btn btn-gold" data-v="stay">Weiter</button>`}<button class="btn" data-v="menu">Zum Hauptmenü</button></div></div>`;
    box.hidden = false;
    const choice = await new Promise((res) => {
      box.onclick = (e) => {
        const b = e.target.closest('[data-v]');
        if (!b) return;
        AE.Audio.sfx('tap');
        box.hidden = true;
        box.onclick = null;
        AE.Audio.music('scene');
        if (b.dataset.v === 'menu') AE.Main.toMenu();
        res(b.dataset.v);
      };
    });
    if (choice === 'next') await G.nextChapter();
  }

  /* ---------- Pause-Menü ---------- */
  const PAUSE = [
    { label: 'Weiterspielen', cls: 'btn-gold', value: 'go' },
    { label: 'Extras', value: 'extras' },
    { label: 'Intro ansehen', value: 'intro' },
    { label: 'Zum Hauptmenü', value: 'menu' }
  ];
  const PAUSE_TEXT = 'Dein Spielstand wird automatisch gespeichert.';
  // Lage der 4 gemalten Schilder im Bild pause-menue (in % von Breite/Höhe, ausgemessen)
  const PLATE = { left: 5.67, width: 88.78, height: 14.16, tops: [27.70, 43.11, 58.39, 73.42] };
  function pauseMenu() {
    if (!AE.Art.ui('pause-menue')) return AE.modal('Pause', PAUSE_TEXT, PAUSE);
    return new Promise((resolve) => {
      const m = AE.$('#modal');
      m.innerHTML = `<div class="modal-wrap"><div class="pause-shadow"><div class="pause-panel" role="dialog" aria-label="Pause">
        <div class="pause-top"><h2>Pause</h2><p>${PAUSE_TEXT}</p></div>
        ${PAUSE.map((b, i) => `<button class="pause-btn${i === 0 ? ' gold' : ''}" data-i="${i}" style="left:${PLATE.left}%;width:${PLATE.width}%;height:${PLATE.height}%;top:${PLATE.tops[i]}%">${AE.esc(b.label)}</button>`).join('')}
      </div></div></div>`;
      m.hidden = false;
      m.onclick = (e) => {
        const b = e.target.closest('button[data-i]');
        if (!b) return;
        AE.Audio.sfx('tap');
        m.hidden = true;
        m.onclick = null;
        resolve(PAUSE[+b.dataset.i].value);
      };
    });
  }

  /* ---------- Eingaben ---------- */
  function ripple(e) {
    const wrap = AE.$('#scene-wrap');
    const r = wrap.getBoundingClientRect();
    const d = document.createElement('div');
    d.className = 'ripple';
    d.style.left = (e.clientX - r.left) + 'px';
    d.style.top = (e.clientY - r.top) + 'px';
    wrap.appendChild(d);
    setTimeout(() => d.remove(), 500);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const wrap = AE.$('#scene-wrap');
    wrap.insertAdjacentHTML('beforeend', '<button id="pan-left" class="pan-arrow left" aria-label="Nach links schauen" hidden>‹</button><button id="pan-right" class="pan-arrow right" aria-label="Nach rechts schauen" hidden>›</button>');
    AE.$('#pan-left').addEventListener('click', () => panBy(-1));
    AE.$('#pan-right').addEventListener('click', () => panBy(1));
    AE.$('#scene').addEventListener('scroll', updateArrows, { passive: true });

    AE.$('#scene').addEventListener('click', async (e) => {
      if (busy || AE.Dialog.isActive()) return;
      const coin = e.target.closest('[data-coin]');
      if (coin) {
        const id = coin.dataset.coin;
        const cf = sceneConf(AE.state.scene);
        const c = (cur ? cf.coins.find((x) => x.id === id) : svgCoin(cf.def, cf.coins.find((x) => x.id === id) || { id })) || { id };
        coin.remove();
        giveCoin(c.id, c.x, c.y);
        return;
      }
      const h = e.target.closest('[data-hs]');
      if (!h) return;
      ripple(e);
      AE.Audio.sfx('tap');
      const def = sceneConf(AE.state.scene).hotspots.find((x) => x.id === h.dataset.hs);
      busy = true;
      try { await def.tap(G.api); } finally { busy = false; }
      G.refresh();
    });

    AE.$('#trainmap').addEventListener('click', async (e) => {
      const b = e.target.closest('[data-wagon]');
      if (!b || busy || AE.Dialog.isActive()) return;
      const conf = chapter().wagons[b.dataset.wagon];
      if (!conf || !conf.open()) {
        AE.Audio.sfx('miss');
        busy = true;
        await AE.Dialog.play([['michael', (conf && conf.locked) || chapter().lockedText]]);
        busy = false;
        return;
      }
      G.goto(conf.scene);
    });

    AE.$('#btn-notebook').addEventListener('click', () => AE.Notebook.open());
    AE.$('#side-info').addEventListener('click', (e) => { if (e.target.closest('[data-open-nb]')) AE.Notebook.open(); });
    AE.$('#objective-bar').addEventListener('click', () => AE.Notebook.open('fragen'));
    AE.$('#btn-sound').addEventListener('click', () => {
      AE.Audio.setEnabled(!AE.settings.sound);
      AE.Audio.sfx('tap');
      G.renderHud();
    });
    AE.$('#btn-menu').addEventListener('click', async () => {
      AE.Audio.sfx('tap');
      const v = await pauseMenu();
      if (v === 'menu') AE.Main.toMenu();
      if (v === 'extras') AE.Extras.open();
      if (v === 'intro') AE.Intro.play(() => { AE.showScreen('game'); AE.Audio.music('scene'); AE.Audio.train(true, 0.45); G.refresh(); });
    });
  });
})();
;
/* Alpen-Express – Finale (Täter wählen und mit 3 Beweisen belegen), Auflösung, Epilog und Schlussbild.
   Der Inhalt steht kodiert in data/finale-daten.js. */
(function () {
  const F = AE.Finale = {};
  const PENALTY = 20;
  let D = null;

  function data() {
    if (!D) {
      const bin = atob(AE.DATA.finaleKodiert);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      D = JSON.parse(new TextDecoder('utf-8').decode(bytes));
    }
    return D;
  }

  /* ---------- Epilog-Rätsel R31: Zahlengitter (5 × 5, ohne J) ---------- */
  const GRID = 'ABCDEFGHIKLMNOPQRSTUVWXYZ';
  const polybius = (plain) => plain.split(' ').map((w) => w.split('').map((c) => {
    const i = GRID.indexOf(c);
    return `${Math.floor(i / 5) + 1}-${(i % 5) + 1}`;
  }));
  const gridHtml = () => `<table class="pb-grid"><tr><th></th>${[1, 2, 3, 4, 5].map((n) => `<th>${n}</th>`).join('')}</tr>
    ${[1, 2, 3, 4, 5].map((r) => `<tr><th>${r}</th>${[1, 2, 3, 4, 5].map((c) => `<td>${r === 1 && c === 1 ? 'A' : ''}</td>`).join('')}</tr>`).join('')}</table>
    <p class="pz-note">Das Alphabet steht Zeile für Zeile im Gitter. Das J fehlt.</p>`;

  function ensureR31() {
    if (AE.DATA.puzzles.R31) return;
    const d = data();
    AE.DATA.clues.K_BRIEF = { title: 'Der Brief von „M.“', text: '„Gut gemacht. Wir sehen uns im Bernina-Express. M.“ Wer ist M?' };
    AE.DATA.puzzles.R31 = {
      nr: 31, chapter: 5, title: 'Der Brief von „M.“', kind: 'Zahlen', place: 'Bahnhof',
      points: 50, min: 25, penalty: 5,
      type: 'decode',
      text: d.r31.text,
      cfg: { words: polybius(d.r31.plain), plain: d.r31.plain, propagate: true, table: gridHtml() },
      hints: d.r31.hints.map(([who, text]) => ({ who, text })),
      clue: 'K_BRIEF',
      after: d.epilogAfter,
      onSolved: async () => { showEnd(); }
    };
  }

  /* ---------- Einstieg ---------- */
  F.start = async function (G) {
    const s = AE.state;
    if (s.caseSolved) {
      ensureR31();
      if (!AE.solved('R31')) AE.Puzzles.open('R31');
      else showEnd();
      return;
    }
    AE.Audio.music('finale');
    if (!AE.flag('finale_intro')) {
      await AE.Dialog.play([
        ['melanie', 'Alle sind hier. Zeit für die Wahrheit.'],
        ['michael', 'Kleiner Tipp: Du wählst jetzt, wer es war, und belegst es mit drei Beweisen aus dem Notizbuch. Ein falscher Versuch kostet 20 Punkte, aber du kannst es immer wieder probieren.']
      ]);
      AE.setFlag('finale_intro');
    }
    choose(null);
  };

  /* ---------- Auswahl ---------- */
  function overlay() {
    let o = AE.$('#finale');
    if (!o) {
      o = document.createElement('div');
      o.id = 'finale';
      o.className = 'overlay';
      AE.$('#app').appendChild(o);
    }
    o.hidden = false;
    return o;
  }
  function closeOverlay() { const o = AE.$('#finale'); if (o) { o.hidden = true; o.innerHTML = ''; } }

  function choose(presetSuspect) {
    const o = overlay();
    let who = presetSuspect;
    const sel = new Set();
    const draw = () => {
      const step2 = !!who;
      o.innerHTML = `<div class="fin">
        <div class="fin-head"><h2>Wer hat das Gletscherherz gestohlen?</h2>
          <div class="fin-pts">${AE.Art.icon.star.replace('<svg', '<svg width="22" height="22"')} ${AE.state.points}</div>
          <button class="icon-btn" data-x aria-label="Später">${AE.Art.icon.close}</button></div>
        <p class="fin-step"><b>Schritt 1:</b> Tippe auf die Person.</p>
        <div class="fin-sus">${AE.DATA.suspects.map((sp) => `<button class="fin-s${who === sp.id ? ' sel' : ''}" data-s="${sp.id}">
          <span class="fin-por">${AE.Art.portrait(sp.id)}</span><span>${AE.esc(typeof sp.title === 'function' ? sp.title() : sp.title)}</span></button>`).join('')}</div>
        ${step2 ? `<p class="fin-step"><b>Schritt 2:</b> Wähle genau <b>3 Beweise</b> (${sel.size} / 3).</p>
        <div class="fin-clues">${AE.state.clues.filter((id) => AE.DATA.clues[id]).map((id) => `<button class="fin-c${sel.has(id) ? ' sel' : ''}" data-c="${id}"><b>${AE.esc(AE.DATA.clues[id].title)}</b><small>${AE.esc(AE.DATA.clues[id].text)}</small></button>`).join('')}</div>` : ''}
        <div class="fin-foot"><button class="btn btn-gold" data-go ${step2 && sel.size === 3 ? '' : 'disabled'}>Anklagen!</button></div></div>`;
    };
    o.onclick = async (e) => {
      if (e.target.closest('[data-x]')) { AE.Audio.sfx('tap'); closeOverlay(); AE.Audio.music('scene'); return; }
      const s = e.target.closest('[data-s]');
      const c = e.target.closest('[data-c]');
      if (s) { who = s.dataset.s; AE.Audio.sfx('tap'); draw(); return; }
      if (c) {
        const id = c.dataset.c;
        if (sel.has(id)) sel.delete(id); else if (sel.size < 3) sel.add(id); else { AE.toast('Höchstens 3 Beweise. Tippe einen an, um ihn abzuwählen.'); return; }
        AE.Audio.sfx('blip');
        draw();
        return;
      }
      if (e.target.closest('[data-go]')) { AE.Audio.sfx('tap'); await accuse(who, [...sel]); }
    };
    draw();
  }

  async function accuse(who, proofs) {
    const d = data();
    closeOverlay();
    const okWho = who === d.culprit;
    const okProofs = proofs.length === 3 && proofs.every((id) => d.proofs.includes(id));
    if (okWho && okProofs) { await solved(); return; }
    AE.Audio.sfx('wrong');
    const before = AE.state.points;
    AE.state.points = Math.max(0, AE.state.points - PENALTY);
    AE.state.finaleTries = (AE.state.finaleTries || 0) + 1;
    AE.save();
    AE.Game.renderHud();
    await AE.Dialog.play([
      okWho ? ['michael', 'Hm. Alle schauen uns fragend an.'] : [who, `Ich? Das ist doch lächerlich!`],
      ['melanie', okWho ? d.wrongProof : d.wrongSuspect[who] || 'Das passt noch nicht zusammen.'],
      ['michael', before > 0 ? `Das kostet uns ${before - AE.state.points} Punkte. Aber wir versuchen es nochmal!` : 'Punkte haben wir keine mehr, aber aufgeben gilt nicht!']
    ]);
    choose(okWho ? who : null);
  }

  async function solved() {
    const d = data();
    AE.Audio.music('finale');
    await AE.Dialog.play(d.accuse);
    await AE.Dialog.play(d.resolution);
    AE.state.caseSolved = true;
    AE.state.chapterDone[5] = true;
    AE.save();
    AE.Audio.music('happy');
    AE.Audio.sfx('whistle');
    await caseCard();
    AE.Game.refresh();
    await AE.Dialog.play(d.epilogIntro);
    ensureR31();
    AE.Puzzles.open('R31');
  }

  /* Zwischenbild „Fall gelöst“ */
  function caseCard() {
    return new Promise((res) => {
      const box = AE.$('#solved');
      box.innerHTML = `<div class="panel solved-box chapter-box">
        <h2>Fall gelöst!</h2>
        <p style="margin:4px 0 0;font-family:Georgia;font-size:1.15rem"><b>„Das Gletscherherz“</b></p>
        ${AE.Art.obj('diamant') ? `<img class="case-diamond" src="${AE.Art.obj('diamant')}" alt="Das Gletscherherz">` : ''}
        <div style="display:flex;justify-content:center;gap:4px;height:150px">
          <div style="width:130px">${AE.Art.full('melanie', { pose: 'hand' })}</div>
          <div style="width:130px">${AE.Art.full('michael', { pose: 'grin' })}</div>
        </div>
        <div class="solved-pts">${AE.Art.icon.star.replace('<svg', '<svg width="24" height="24" style="vertical-align:-4px"')} ${AE.state.points} Punkte</div>
        <p>Der Alpen-Express erreicht sein Ziel. Doch da wartet noch ein letzter Brief …</p>
        <div class="modal-btns"><button class="btn btn-gold" data-v="ok">Weiter</button></div></div>`;
      box.hidden = false;
      box.onclick = (e) => {
        if (!e.target.closest('[data-v]')) return;
        AE.Audio.sfx('tap');
        box.hidden = true;
        box.onclick = null;
        res();
      };
    });
  }

  /* Schlussbild nach dem Epilog */
  function showEnd() {
    AE.state.gameFinished = true;
    AE.save();
    AE.Audio.music('happy');
    const s = AE.state;
    const ids = Object.keys(AE.DATA.puzzles).filter((id) => !AE.DATA.puzzles[id].bonus);
    const max = ids.reduce((a, id) => a + AE.DATA.puzzles[id].points, 0);
    // Punkte aus dem Fall: gelöste Rätsel minus Abzüge für falsche Anklagen (ohne Bonusrätsel)
    const casePts = Math.max(0, ids.reduce((a, id) => a + ((s.solved[id] && s.solved[id].points) || 0), 0) - PENALTY * (s.finaleTries || 0));
    const share = casePts / max;
    const rank = share > 0.9 ? 'Meisterdetektiv' : share > 0.75 ? 'Scharfer Blick' : share > 0.5 ? 'Guter Spürsinn' : 'Hartnäckige Spürnase';
    const box = AE.$('#solved');
    box.innerHTML = `<div class="panel solved-box chapter-box end-box">
      <h2>Ende</h2>
      <p style="margin:2px 0 6px;font-family:Georgia;font-size:1.2rem"><b>Alpen-Express – Melanie &amp; Michael ermitteln</b></p>
      <div style="display:flex;justify-content:center;gap:4px;height:140px">
        <div style="width:120px">${AE.Art.full('melanie', { pose: 'hand' })}</div>
        <div style="width:120px">${AE.Art.full('michael', { pose: 'grin' })}</div>
      </div>
      <div class="solved-pts">${AE.Art.icon.star.replace('<svg', '<svg width="24" height="24" style="vertical-align:-4px"')} ${casePts} von ${max} Punkten</div>
      <p>Rang: <b>${rank}</b></p>
      <p><i>Fortsetzung folgt … im Haus der dreizehn Uhren.</i></p>
      <p style="font-size:.9rem">Teil 2 wartet schon – und weil du diesen Fall gelöst hast, gibt es dort <b>3 Bonus-Münzen</b>.</p>
      <p style="font-size:.9rem">Mit deinen Punkten schaltest du im Hauptmenü Extras frei.</p>
      <div class="modal-btns"><button class="btn btn-gold" data-v="teil2">Weiter zu Teil 2 ▸</button><button class="btn" data-v="menu">Zum Hauptmenü</button><button class="btn" data-v="stay">Im Zug bleiben</button></div></div>`;
    box.hidden = false;
    box.onclick = (e) => {
      const b = e.target.closest('[data-v]');
      if (!b) return;
      AE.Audio.sfx('tap');
      box.hidden = true;
      box.onclick = null;
      AE.Audio.music('scene');
      if (b.dataset.v === 'teil2') { location.href = 'https://23domenik09.github.io/haus-der-13-uhren/'; return; }
      if (b.dataset.v === 'menu') AE.Main.toMenu();
      else AE.Game.refresh();
    };
  }
  F.showEnd = showEnd;

  // R31 schon beim Laden bereitstellen (für Notizbuch und Punkte-Summe)
  try { ensureR31(); } catch (e) { /* ohne Finale-Daten weiterspielen */ }
})();
;
/* Alpen-Express – Extras: Übersicht, Figuren-Galerie, Minispiele (Koffer stapeln, Weichen stellen, Gerichte) und Bonusrätsel */
(function () {
  const X = AE.Extras = {};
  const NS = 'http://www.w3.org/2000/svg';
  const esc = AE.esc;
  const D = () => AE.DATA.extras;
  const val = (v) => (typeof v === 'function' ? v() : v);
  const ex = () => { AE.state.extras = AE.state.extras || {}; return AE.state.extras; };
  const isOpen = (u) => AE.state.points >= u.points;
  let el = null;

  /* ---------- Rahmen ---------- */
  function frame(title, body, back) {
    el.innerHTML = `<div class="ex">
      <div class="ex-head">
        ${back ? `<button class="icon-btn ex-back" data-back aria-label="Zurück zur Übersicht">‹</button>` : ''}
        <h2>${esc(title)}</h2>
        <div class="fin-pts">${AE.Art.icon.star.replace('<svg', '<svg width="22" height="22"')} ${AE.state.points}</div>
        <button class="icon-btn" data-close aria-label="Extras schliessen">${AE.Art.icon.close}</button>
      </div>
      <div class="ex-body">${body}</div></div>`;
    el.querySelector('[data-close]').onclick = () => { AE.Audio.sfx('tap'); X.close(); };
    const b = el.querySelector('[data-back]');
    if (b) b.onclick = () => { AE.Audio.sfx('tap'); home(); };
  }

  X.open = function () {
    if (!AE.state) AE.state = AE.loadState();
    if (!AE.state) { AE.toast('Starte zuerst ein Spiel.'); return; }
    el = AE.$('#extras');
    el.hidden = false;
    home();
  };
  X.close = function () {
    if (!el) return;
    el.hidden = true;
    el.innerHTML = '';
    if (!AE.$('#game').hidden) AE.Game.refresh();
  };
  X.refresh = function () { if (el && !el.hidden) home(); };

  /* ---------- Übersicht ---------- */
  function status(u) {
    const e = ex();
    if (AE.DATA.puzzles[u.id]) return AE.solved(u.id) ? '✓ gelöst' : 'neu';
    if (u.id === 'galerie') return '';
    const n = (D()[u.id] || []).length;
    const done = e[u.id] || 0;
    return done >= n ? '✓ alle Level' : `Level ${done + 1} von ${n}`;
  }
  function home() {
    const list = D().unlocks.map((u) => {
      const open = isOpen(u);
      return `<button class="ex-card${open ? '' : ' locked'}" data-u="${u.id}">
        <b>${open ? esc(u.title) : '🔒 ' + esc(u.title)}</b>
        <small>${open ? esc(u.text) : `Frei ab ${u.points} Punkten (noch ${u.points - AE.state.points})`}</small>
        ${open ? (status(u) ? `<span class="ex-st">${status(u)}</span>` : '') :`<span class="ex-bar"><i style="width:${Math.min(100, Math.round(AE.state.points / u.points * 100))}%"></i></span>`}
      </button>`;
    }).join('');
    frame('Extras', `<p class="ex-intro">Mit deinen Punkten aus dem Fall schaltest du Extras frei. Der Fall selbst bleibt immer lösbar, auch mit wenigen Punkten.</p><div class="ex-grid">${list}</div>`);
    el.querySelector('.ex-grid').onclick = (e) => {
      const c = e.target.closest('[data-u]');
      if (!c) return;
      const u = D().unlocks.find((x) => x.id === c.dataset.u);
      if (!isOpen(u)) { AE.Audio.sfx('wrong'); AE.toast(`Noch ${u.points - AE.state.points} Punkte bis „${u.title}“.`); return; }
      AE.Audio.sfx('tap');
      if (u.id === 'galerie') gallery();
      else if (u.id === 'koffer') koffer();
      else if (u.id === 'weichen') weichen();
      else if (u.id === 'kueche') kueche();
      else if (AE.DATA.puzzles[u.id]) {
        if (AE.solved(u.id)) { AE.toast('Schon gelöst. Gut gemacht!'); return; }
        AE.Puzzles.open(u.id);
      }
    };
  }

  /* ---------- Figuren-Galerie ---------- */
  function people() {
    const heroes = D().heroes.map((h) => ({ id: h.id, title: h.title, role: h.role, facts: h.facts }));
    const sus = AE.DATA.suspects.map((s) => ({
      id: s.id, title: val(s.title), role: val(s.role),
      facts: (AE.DATA.facts || []).filter((f) => f.who === s.id && f.show()).map((f) => f.text)
    }));
    return heroes.concat(sus);
  }
  function gallery() {
    const ps = people();
    frame('Figuren-Galerie', `<div class="gal-grid">${ps.map((p) => `<button class="gal-card" data-p="${p.id}">
        <span class="gal-fig">${AE.Art.full(p.id)}</span><b>${esc(p.title)}</b><small>${esc(p.role)}</small></button>`).join('')}</div>`, true);
    el.querySelector('.gal-grid').onclick = (e) => {
      const c = e.target.closest('[data-p]');
      if (!c) return;
      AE.Audio.sfx('tap');
      const p = ps.find((x) => x.id === c.dataset.p);
      frame(p.title, `<div class="gal-detail"><div class="gal-big">${AE.Art.full(p.id, p.id === 'melanie' ? { pose: 'hand' } : p.id === 'michael' ? { pose: 'grin' } : undefined)}</div>
        <div class="panel gal-text"><p class="gal-role">${esc(p.role)}</p><ul>${p.facts.map((f) => `<li>${esc(f)}</li>`).join('') || '<li>Noch nichts bekannt.</li>'}</ul>
        <button class="btn" data-gal>Zur Galerie</button></div></div>`, true);
      el.querySelector('[data-gal]').onclick = () => { AE.Audio.sfx('tap'); gallery(); };
    };
  }

  /* Levelwahl (nur bis zum nächsten ungelösten Level) */
  function tabs(key, cur) {
    const n = D()[key].length, done = ex()[key] || 0;
    return `<div class="ex-tabs">${Array.from({ length: n }, (_, i) => `<button class="ex-tab${i === cur ? ' sel' : ''}" data-lv="${i}" ${i > done ? 'disabled' : ''}>${i < done ? '✓ ' : ''}Level ${i + 1}</button>`).join('')}</div>`;
  }
  function onTabs(fn) {
    const t = el.querySelector('.ex-tabs');
    if (t) t.onclick = (e) => { const b = e.target.closest('[data-lv]'); if (b && !b.disabled) { AE.Audio.sfx('tap'); fn(+b.dataset.lv); } };
  }
  function levelDone(key, lv, msg, again) {
    const e = ex();
    e[key] = Math.max(e[key] || 0, lv + 1);
    AE.save();
    AE.Audio.sfx('correct');
    const n = D()[key].length;
    const box = el.querySelector('.ex-result');
    box.innerHTML = `<div class="panel ex-win"><b>${esc(msg)}</b>
      <div class="modal-btns">${lv + 1 < n ? `<button class="btn btn-gold" data-next>Nächstes Level</button>` : '<p>Alle Level geschafft!</p>'}<button class="btn" data-again>Nochmal</button><button class="btn" data-home>Zur Übersicht</button></div></div>`;
    box.hidden = false;
    box.onclick = (ev) => {
      if (ev.target.closest('[data-next]')) { AE.Audio.sfx('tap'); again(lv + 1); }
      else if (ev.target.closest('[data-again]')) { AE.Audio.sfx('tap'); again(lv); }
      else if (ev.target.closest('[data-home]')) { AE.Audio.sfx('tap'); home(); }
    };
  }
  const firstOpen = (key) => Math.min(ex()[key] || 0, D()[key].length - 1);

  /* ---------- Minispiel: Koffer stapeln ---------- */
  const C = 50;
  function suitcase(x, y, w, h, color) {
    const W = w * C - 6, Hh = h * C - 6;
    if (w === 1 && h === 1) {
      return `<g transform="translate(${x + 3} ${y + 3})"><ellipse cx="${W / 2}" cy="${Hh / 2 + 4}" rx="${W / 2}" ry="${Hh / 2 - 4}" fill="${color}" stroke="#3a2a20" stroke-width="2"/><ellipse cx="${W / 2}" cy="${Hh / 2 - 2}" rx="${W / 2 - 2}" ry="${Hh / 3}" fill="#f2b8c8" stroke="#3a2a20" stroke-width="1.6"/></g>`;
    }
    const strap = w >= h
      ? `<path d="M${W * 0.28} 3 V${Hh - 3} M${W * 0.72} 3 V${Hh - 3}" stroke="#3a2a20" stroke-opacity=".55" stroke-width="3"/>`
      : `<path d="M3 ${Hh * 0.28} H${W - 3} M3 ${Hh * 0.72} H${W - 3}" stroke="#3a2a20" stroke-opacity=".55" stroke-width="3"/>`;
    return `<g transform="translate(${x + 3} ${y + 3})"><rect width="${W}" height="${Hh}" rx="7" fill="${color}" stroke="#3a2a20" stroke-width="2"/>
      <rect x="4" y="4" width="${W - 8}" height="${Hh - 8}" rx="5" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>${strap}
      <rect x="${W / 2 - 9}" y="${Hh / 2 - 5}" width="18" height="10" rx="3" fill="#e0b84a" stroke="#3a2a20" stroke-width="1.5"/></g>`;
  }
  function koffer(lv) {
    if (lv === undefined) lv = firstOpen('koffer');
    const L = D().koffer[lv];
    const pcs = L.pieces.map(([w, h, color], i) => ({ i, w, h, color, at: null }));
    let sel = 0;
    const occ = () => {
      const g = Array.from({ length: L.h }, () => Array(L.w).fill(-1));
      pcs.forEach((p) => { if (p.at) for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) g[p.at[1] + y][p.at[0] + x] = p.i; });
      return g;
    };
    const fits = (p, cx, cy, g) => {
      if (cx + p.w > L.w || cy + p.h > L.h) return false;
      for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (g[cy + y][cx + x] !== -1) return false;
      return true;
    };
    frame('Koffer stapeln', `${tabs('koffer', lv)}<p class="ex-intro">${esc(L.intro)} <b>Tippe einen Koffer an, dann ein Feld im Gepäcknetz.</b> Nochmal tippen dreht ihn.</p>
      <div class="kf-wrap"><svg class="kf-net" viewBox="-10 -10 ${L.w * C + 20} ${L.h * C + 20}" xmlns="${NS}"></svg>
      <div class="kf-side"><div class="kf-tray"></div><button class="btn" data-rot>Drehen ↻</button></div></div>
      <div class="ex-result" hidden></div>`, true);
    onTabs(koffer);
    const svg = el.querySelector('.kf-net'), tray = el.querySelector('.kf-tray');
    const draw = () => {
      let s = `<rect x="-8" y="-8" width="${L.w * C + 16}" height="${L.h * C + 16}" rx="8" fill="#5a3a22" stroke="#c99a3b" stroke-width="4"/>`;
      for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) s += `<rect class="kf-cell" data-x="${x}" data-y="${y}" x="${x * C + 1}" y="${y * C + 1}" width="${C - 2}" height="${C - 2}" fill="#3a2616" stroke="#8a6a3a" stroke-dasharray="4 3"/>`;
      pcs.forEach((p) => { if (p.at) s += `<g class="kf-placed" data-p="${p.i}">${suitcase(p.at[0] * C, p.at[1] * C, p.w, p.h, p.color)}</g>`; });
      svg.innerHTML = s;
      tray.innerHTML = pcs.filter((p) => !p.at).map((p) => `<button class="kf-piece${p.i === sel ? ' sel' : ''}" data-p="${p.i}" aria-label="Koffer ${p.w} mal ${p.h}">
          <svg viewBox="0 0 ${p.w * C} ${p.h * C}" style="width:${p.w * 32}px;height:${p.h * 32}px">${suitcase(0, 0, p.w, p.h, p.color)}</svg></button>`).join('') || '<p>Alles verstaut!</p>';
    };
    const nextFree = () => { const f = pcs.find((p) => !p.at); sel = f ? f.i : -1; };
    tray.onclick = (e) => {
      const b = e.target.closest('[data-p]');
      if (!b) return;
      const i = +b.dataset.p;
      if (i === sel) { const p = pcs[i]; [p.w, p.h] = [p.h, p.w]; AE.Audio.sfx('blip'); } else { sel = i; AE.Audio.sfx('tap'); }
      draw();
    };
    el.querySelector('[data-rot]').onclick = () => {
      if (sel < 0) return;
      const p = pcs[sel]; [p.w, p.h] = [p.h, p.w];
      AE.Audio.sfx('blip');
      draw();
    };
    svg.onclick = (e) => {
      const placed = e.target.closest('.kf-placed');
      if (placed) { const p = pcs[+placed.dataset.p]; p.at = null; sel = p.i; AE.Audio.sfx('tap'); draw(); return; }
      const cell = e.target.closest('.kf-cell');
      if (!cell || sel < 0) return;
      const p = pcs[sel], g = occ();
      let cx = +cell.dataset.x, cy = +cell.dataset.y;
      // Passt er nicht genau dort, rückt er so weit nach links/oben, wie nötig
      cx = Math.min(cx, L.w - p.w); cy = Math.min(cy, L.h - p.h);
      if (cx < 0 || cy < 0 || !fits(p, cx, cy, g)) { AE.Audio.sfx('wrong'); AE.toast('Da passt er nicht hin.'); return; }
      p.at = [cx, cy];
      AE.Audio.sfx('found');
      nextFree();
      draw();
      if (pcs.every((q) => q.at)) setTimeout(() => levelDone('koffer', lv, ['Perfekt verstaut! Michael klatscht Beifall.', 'Die Gräfin nickt anerkennend. Das kommt selten vor.', 'Kein Zentimeter Platz verschenkt. Meisterhaft!'][lv] || 'Geschafft!', koffer), 400);
    };
    draw();
  }

  /* ---------- Minispiel: Weichen stellen ---------- */
  function weichen(lv) {
    if (lv === undefined) lv = firstOpen('weichen');
    const L = D().weichen[lv];
    const N = L.nodes;
    const state = {};
    Object.keys(N).forEach((k) => { if (N[k].sw) state[k] = 0; });
    const isBlocked = (a, b) => L.blocked.some(([p, q]) => p === a && q === b);
    let running = false;
    frame('Weichen stellen', `${tabs('weichen', lv)}<p class="ex-intro">${esc(L.intro)}</p>
      <div class="ws-pic"><svg class="ws-map" viewBox="0 0 600 370" xmlns="${NS}"></svg></div>
      <div class="ws-foot"><span class="ws-msg"></span><button class="btn btn-gold" data-go>Abfahrt!</button></div>
      <div class="ex-result" hidden></div>`, true);
    onTabs(weichen);
    const svg = el.querySelector('.ws-map'), msg = el.querySelector('.ws-msg'), pic = el.querySelector('.ws-pic');
    // schmales Handy: Plan ist breiter als der Bildschirm
    if (pic.scrollWidth > pic.clientWidth + 4) el.querySelector('.ex-intro').insertAdjacentHTML('beforeend', ' <b>Wische den Plan zur Seite, um alle Stationen zu sehen.</b>');
    const line = (a, b, cls) => `<line class="${cls}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
    const draw = () => {
      let s = '<rect width="600" height="370" fill="#e8efe6"/><path d="M0 370 L0 300 Q120 260 220 330 T600 300 V370Z" fill="#cfdccb"/>';
      // Gleise
      Object.keys(N).forEach((k) => {
        const n = N[k];
        if (n.next) s += line(n, N[n.next], 'ws-rail on');
        if (n.sw) n.sw.forEach((t, i) => { s += line(n, N[t], 'ws-rail' + (state[k] === i ? ' on' : ' off')); });
      });
      // Sperren
      L.blocked.forEach(([a, b]) => {
        const m = { x: (N[a].x + N[b].x) / 2, y: (N[a].y + N[b].y) / 2 };
        s += `<g transform="translate(${m.x} ${m.y})"><circle r="16" fill="#fff" stroke="#b4372f" stroke-width="3"/><path d="M-11 6 L-4 -6 L2 2 L6 -3 L11 6Z" fill="#8a8a8a" stroke="#3a2a20" stroke-width="1.5"/></g>`;
      });
      // Knoten
      Object.keys(N).forEach((k) => {
        const n = N[k];
        if (n.sw) {
          const t = N[n.sw[state[k]]], a = Math.atan2(t.y - n.y, t.x - n.x);
          s += `<g class="ws-sw" data-sw="${k}"><circle r="30" cx="${n.x}" cy="${n.y}" fill="transparent"/><circle r="17" cx="${n.x}" cy="${n.y}" fill="#c99a3b" stroke="#3a2a20" stroke-width="3"/>
            <path d="M${n.x} ${n.y} L${(n.x + Math.cos(a) * 12).toFixed(1)} ${(n.y + Math.sin(a) * 12).toFixed(1)}" stroke="#3a2a20" stroke-width="4" stroke-linecap="round"/></g>`;
        } else if (n.end) {
          const tgt = k === L.target;
          s += `<g><rect x="${n.x - 52}" y="${n.y - 15}" width="104" height="30" rx="6" fill="${tgt ? '#f1d27a' : '#fff'}" stroke="#3a2a20" stroke-width="${tgt ? 3 : 2}"/>
            <text x="${n.x}" y="${n.y + 5}" text-anchor="middle" font-size="14" font-weight="bold" fill="#3a2a20">${tgt ? '★ ' : ''}${esc(n.end)}</text></g>`;
        } else if (n.stop) {
          s += `<g transform="translate(${n.x} ${n.y})"><path d="M-18 4 V-10 L0 -24 L18 -10 V4Z" fill="#f6c84a" stroke="#3a2a20" stroke-width="2"/><rect x="-18" y="4" width="36" height="16" fill="#fff" stroke="#3a2a20" stroke-width="2"/>
            <text y="16" text-anchor="middle" font-size="11" font-weight="bold" fill="#3a2a20">${esc(n.stop)}</text></g>`;
        } else if (k === 'start') {
          s += `<g transform="translate(${n.x} ${n.y})"><rect x="-16" y="-24" width="32" height="18" rx="4" fill="#7a2232" stroke="#3a2a20" stroke-width="2"/><text y="12" text-anchor="middle" font-size="11" font-weight="bold" fill="#3a2a20">Start</text></g>`;
        }
      });
      s += '<g class="ws-train" style="display:none"><circle r="11" fill="#1f3a6b" stroke="#ffd979" stroke-width="3"/></g>';
      svg.innerHTML = s;
    };
    svg.onclick = (e) => {
      if (running) return;
      const g = e.target.closest('[data-sw]');
      if (!g) return;
      const k = g.dataset.sw;
      state[k] = 1 - state[k];
      AE.Audio.sfx('blip');
      msg.textContent = '';
      draw();
    };
    const route = () => {
      const path = ['start'], seen = new Set(['start']);
      let cur = 'start';
      for (let i = 0; i < 40; i++) {
        const n = N[cur];
        if (n.end) return { path, end: cur };
        const nx = n.next || n.sw[state[cur]];
        if (isBlocked(cur, nx)) return { path, blockedTo: nx };
        if (seen.has(nx)) return { path, loop: true };
        path.push(nx); seen.add(nx); cur = nx;
      }
      return { path, loop: true };
    };
    el.querySelector('[data-go]').onclick = () => {
      if (running) return;
      running = true;
      AE.Audio.sfx('whistle');
      const r = route();
      const pts = r.path.map((k) => N[k]);
      if (r.blockedTo) { const a = N[r.path[r.path.length - 1]], b = N[r.blockedTo]; pts.push({ x: a.x + (b.x - a.x) * 0.38, y: a.y + (b.y - a.y) * 0.38 }); }
      const train = svg.querySelector('.ws-train');
      train.style.display = '';
      let seg = 0, t = 0, last = performance.now();
      const step = (now) => {
        const dt = Math.min(150, now - last); last = now;
        const a = pts[seg], b = pts[seg + 1];
        if (!b) { finish(r); return; }
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        t += dt * 0.32 / len;
        if (t >= 1) { t = 0; seg++; AE.Audio.sfx('tap'); requestAnimationFrame(step); return; }
        pic.scrollLeft = (a.x + (b.x - a.x) * t) / 600 * pic.scrollWidth - pic.clientWidth / 2; // Zug im Blick behalten
        train.setAttribute('transform', `translate(${(a.x + (b.x - a.x) * t).toFixed(1)} ${(a.y + (b.y - a.y) * t).toFixed(1)})`);
        requestAnimationFrame(step);
      };
      train.setAttribute('transform', `translate(${pts[0].x} ${pts[0].y})`);
      requestAnimationFrame(step);
    };
    const finish = (r) => {
      running = false;
      if (r.blockedTo) { AE.Audio.sfx('wrong'); msg.textContent = 'Halt! Das Gleis ist verschüttet. Stell die Weichen anders.'; return; }
      if (r.end !== L.target) { AE.Audio.sfx('wrong'); msg.textContent = `Der Zug ist ${N[r.end].end === 'Abstellgleis' ? 'auf dem' : 'in'} ${N[r.end].end} gelandet. Falsches Ziel!`; return; }
      const missing = L.must.filter((k) => !r.path.includes(k));
      if (missing.length) { AE.Audio.sfx('wrong'); msg.textContent = 'Richtiges Ziel, aber die Post wurde nicht abgeholt!'; return; }
      levelDone('weichen', lv, ['Pünktlich in Pontresina!', 'Post abgeholt und sicher in Bergün!', 'Um die Lawine herum bis nach St. Moritz. Bravo!'][lv] || 'Angekommen!', weichen);
    };
    draw();
  }

  /* ---------- Minispiel: Gerichte zusammenstellen ---------- */
  function kueche(lv) {
    if (lv === undefined) lv = firstOpen('kueche');
    const L = D().kueche[lv];
    const dishIds = Object.keys(L.dishes);
    const order = dishIds.slice().sort((a, b) => L.dishes[a].localeCompare(L.dishes[b], 'de'));
    const asg = L.guests.map(() => null);
    let sel = null, bad = [];
    frame('Gerichte zusammen\u00ADstellen', `${tabs('kueche', lv)}<p class="ex-intro">${esc(L.intro)} <b>Tippe ein Gericht an, dann den Gast.</b> Jedes Gericht gibt es nur einmal.</p>
      <div class="kc-wrap"><div class="kc-dishes"></div><div class="kc-guests"></div></div>
      <div class="ws-foot"><span class="ws-msg"></span><button class="btn btn-gold" data-go disabled>Servieren!</button></div>
      <div class="ex-result" hidden></div>`, true);
    onTabs(kueche);
    const dEl = el.querySelector('.kc-dishes'), gEl = el.querySelector('.kc-guests'), msg = el.querySelector('.ws-msg'), go = el.querySelector('[data-go]');
    const draw = () => {
      dEl.innerHTML = order.map((d) => {
        const used = asg.includes(d);
        return `<button class="kc-dish${sel === d ? ' sel' : ''}${used ? ' used' : ''}" data-d="${d}">🍽 ${esc(L.dishes[d])}</button>`;
      }).join('');
      gEl.innerHTML = L.guests.map((g, i) => `<button class="kc-guest${bad.includes(i) ? ' bad' : ''}" data-g="${i}">
          <span class="kc-por">${AE.Art.portrait(g.who)}</span>
          <span class="kc-txt"><b>${esc(AE.DATA.chars[g.who].name)}</b><i>„${esc(g.wish)}“</i>
          <span class="kc-slot">${asg[i] ? '🍽 ' + esc(L.dishes[asg[i]]) : 'Noch kein Teller'}</span></span></button>`).join('');
      go.disabled = asg.some((a) => !a);
    };
    dEl.onclick = (e) => {
      const b = e.target.closest('[data-d]');
      if (!b) return;
      sel = sel === b.dataset.d ? null : b.dataset.d;
      AE.Audio.sfx('tap');
      draw();
    };
    gEl.onclick = (e) => {
      const b = e.target.closest('[data-g]');
      if (!b) return;
      const i = +b.dataset.g;
      bad = [];
      msg.textContent = '';
      if (sel) {
        const j = asg.indexOf(sel);
        if (j >= 0) asg[j] = null;
        asg[i] = sel;
        sel = null;
        AE.Audio.sfx('found');
      } else if (asg[i]) { sel = asg[i]; asg[i] = null; AE.Audio.sfx('tap'); } else { AE.toast('Wähle zuerst ein Gericht.'); return; }
      draw();
    };
    go.onclick = () => {
      bad = L.guests.map((g, i) => (g.ok.includes(asg[i]) ? -1 : i)).filter((i) => i >= 0);
      if (bad.length) {
        AE.Audio.sfx('wrong');
        msg.textContent = bad.length === 1 ? 'Ein Gast schaut sehr unglücklich auf seinen Teller.' : `${bad.length} Gäste sind nicht zufrieden.`;
        draw();
        return;
      }
      draw();
      levelDone('kueche', lv, ['Alle satt und zufrieden! Gaston ist gerührt.', 'Vier zufriedene Gäste. Nicht einmal der Fremde hat sich beschwert.', 'Ein Festmahl! Gaston nennt dich ab jetzt „Chef“.'][lv] || 'Serviert!', kueche);
    };
    draw();
  }
})();
;
/* Alpen-Express – Intro-Trickfilm (SVG/CSS/JS), ca. 30 Sekunden */
(function () {
  const I = AE.Intro = {};
  const A = AE.Art;
  const INK = '#3a2a20';
  let token = null;

  // Erzählertexte stehen in data/stimme.js (dort später auch die eigenen Aufnahmen)
  const LINES = AE.DATA.stimme.texte;

  /* ---------- Bausteine ---------- */
  function stars(n) {
    const r = A.rng(777);
    let s = '';
    for (let i = 0; i < n; i++) s += `<circle class="star" cx="${(r() * 1600).toFixed(0)}" cy="${(r() * 420).toFixed(0)}" r="${(1 + r() * 2).toFixed(1)}" fill="#fff" style="animation-delay:${(r() * 3).toFixed(2)}s"/>`;
    return s;
  }
  function range(seed, baseY, amp, color, capColor) {
    const r = A.rng(seed);
    let d = `M0 900 L0 ${baseY}`;
    let caps = '';
    for (let x = 0; x <= 1600; x += 160) {
      const peakX = x + 80, peakY = baseY - amp * (0.5 + r() * 0.5);
      d += ` L${peakX} ${peakY.toFixed(0)} L${x + 160} ${(baseY - amp * 0.15 * r()).toFixed(0)}`;
      if (capColor) caps += `<path d="M${peakX - 34} ${(peakY + 40).toFixed(0)} L${peakX} ${peakY.toFixed(0)} L${peakX + 34} ${(peakY + 40).toFixed(0)} L${peakX + 14} ${(peakY + 30).toFixed(0)} L${peakX} ${(peakY + 44).toFixed(0)} L${peakX - 14} ${(peakY + 30).toFixed(0)}Z" fill="${capColor}"/>`;
    }
    d += ' L1600 900Z';
    return `<path d="${d}" fill="${color}"/>${caps}`;
  }
  function snowLayer(n, seed) {
    const r = A.rng(seed);
    let s = '';
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) {
      const rr = A.rng(seed + i * 13);
      s += `<circle cx="${(rr() * 1600).toFixed(0)}" cy="${(rr() * 900 - 900 + k * 900).toFixed(0)}" r="${(1.5 + rr() * 3).toFixed(1)}" fill="#fff" fill-opacity=".8"/>`;
    }
    r();
    return `<g class="snow" style="--fall:900px;animation-duration:9s">${s}</g>`;
  }
  /* Zug, fährt nach rechts, Lok vorne rechts. Länge ca. 1060, Schienenhöhe y=590 */
  function train() {
    const painted = paintedTrain();
    if (painted) return painted;
    const car = (x) => `<g>
      <rect x="${x}" y="462" width="230" height="112" rx="10" fill="#1f3a6b" stroke="#0c1424" stroke-width="3"/>
      <path d="M${x - 4} 466 Q${x + 115} 438 ${x + 234} 466Z" fill="#14264a" stroke="#0c1424" stroke-width="3"/>
      ${[0, 1, 2, 3, 4].map((i) => `<rect x="${x + 14 + i * 43}" y="482" width="32" height="34" rx="4" fill="#ffd979"/><rect x="${x + 14 + i * 43}" y="482" width="32" height="34" rx="4" fill="#fff" fill-opacity=".25"/>`).join('')}
      <path d="M${x} 540 H${x + 230}" stroke="#c99a3b" stroke-width="5"/>
      <circle cx="${x + 40}" cy="580" r="14" fill="#222" stroke="#0c1424" stroke-width="3"/><circle cx="${x + 190}" cy="580" r="14" fill="#222" stroke="#0c1424" stroke-width="3"/>
      <rect x="${x + 230}" y="530" width="12" height="10" fill="#111"/></g>`;
    const puffs = [0, 0.4, 0.8, 1.2].map((d) => `<circle class="puff" cx="1006" cy="440" r="22" fill="#e8ecf2" style="animation-delay:${d}s"/>`).join('');
    return `<g>
      ${car(0)}${car(242)}${car(484)}
      <rect x="728" y="500" width="100" height="74" rx="6" fill="#2a2a2a" stroke="#0c1424" stroke-width="3"/>
      <path d="M734 500 Q778 480 822 500Z" fill="#111"/>
      <circle cx="752" cy="580" r="13" fill="#222"/><circle cx="804" cy="580" r="13" fill="#222"/>
      <rect x="836" y="450" width="74" height="124" rx="6" fill="#7a2232" stroke="#0c1424" stroke-width="3"/>
      <rect x="828" y="440" width="90" height="16" rx="4" fill="#111"/>
      <rect x="850" y="468" width="44" height="36" rx="4" fill="#ffd979"/>
      <rect x="906" y="494" width="140" height="66" rx="30" fill="#2b2b2b" stroke="#0c1424" stroke-width="3"/>
      <path d="M930 494 V560 M970 494 V560 M1010 494 V560" stroke="#c99a3b" stroke-width="4"/>
      <rect x="992" y="448" width="28" height="48" fill="#2b2b2b" stroke="#0c1424" stroke-width="3"/>
      <rect x="986" y="440" width="40" height="12" rx="3" fill="#111"/>
      <circle cx="1050" cy="512" r="14" fill="#fff4b0"/><circle cx="1050" cy="512" r="40" fill="#fff4b0" fill-opacity=".25"/>
      <path d="M1046 560 L1080 590 L1040 590Z" fill="#b4372f" stroke="#0c1424" stroke-width="2"/>
      ${[880, 950, 1010].map((x) => `<circle cx="${x}" cy="566" r="24" fill="#b4372f" stroke="#0c1424" stroke-width="3"/><circle cx="${x}" cy="566" r="6" fill="#0c1424"/>`).join('')}
      <path d="M880 566 H1010" stroke="#9aa3ab" stroke-width="5"/>
      ${puffs}
    </g>`;
  }
  /* Gemalter Zug (Lok + 3 Wagen), gleiche Lage wie der gezeichnete: Front bei x ≈ 1060, Räder auf y = 590 */
  function paintedTrain() {
    const o = (AE.DATA.bilder && AE.DATA.bilder.objekte) || {};
    if (!o.lok || !o.wagen) return null;
    const W = 330, wh = Math.round(W * o.wagen.h / o.wagen.w), lh = Math.round(W * o.lok.h / o.lok.w);
    const x0 = 1060 - 4 * W - 12;
    const cars = [0, 1, 2].map((i) => A.imgTag(A.obj('wagen'), x0 + i * (W + 4), 593 - wh, W, wh)).join('');
    const lx = x0 + 3 * (W + 4);
    const cx = Math.round(lx + W * 0.83), cy = 593 - lh;
    // weicher Dampf und warmer Lampenschein (Verläufe statt flacher Scheiben)
    const puffs = [0, 0.27, 0.53, 0.8, 1.07, 1.33].map((d) => `<circle class="puff" cx="${cx}" cy="${cy - 2}" r="22" fill="url(#iPuff)" style="animation-delay:${d}s"/>`).join('');
    const hx = Math.round(lx + W * 0.905), hy = Math.round(593 - lh * 0.53);
    return `<g><defs>${A.steamDefs('i')}</defs>${cars}${A.imgTag(A.obj('lok'), lx, 593 - lh, W, lh)}
      <circle cx="${hx}" cy="${hy}" r="40" fill="url(#iGlow)"/>${puffs}</g>`;
  }
  function bridge() {
    let arches = '';
    for (let x = -100; x < 1700; x += 200) {
      arches += `<path d="M${x} 612 H${x + 200} V900 H${x + 170} V720 Q${x + 100} 630 ${x + 30} 720 V900 H${x}Z" fill="#4f4c5e" stroke="#2a2836" stroke-width="3"/>`;
    }
    return `<rect x="-100" y="590" width="1800" height="24" fill="#3a3848" stroke="#22202c" stroke-width="3"/>${arches}
      <path d="M-100 590 H1700" stroke="#9aa3ab" stroke-width="3"/>`;
  }

  /* ---------- Einstellungen je nach Bildschirm ---------- */
  function layout() { return window.innerHeight > window.innerWidth; }

  /* Gemaltes Bild (1536 × 1024) auf die Bühne 1600 × 900 legen: volle Breite, oben 80 abgeschnitten */
  function bg(name, dx, dim) {
    const r = A.roomImg(name);
    if (!r) return '';
    const w = 1600, h = Math.round(1600 * r.h / r.w);
    return A.imgTag(r.src, dx || 0, -80, w, h, 'preserveAspectRatio="none"') + (dim ? `<rect width="1600" height="900" fill="#0a0604" opacity="${dim}"/>` : '');
  }

  /* ---------- Szenen ---------- */
  function shot1() {
    if (A.roomImg('intro-bruecke')) {
      // Schienen auf dem gemalten Viadukt liegen bei y ≈ 434 (Räder bei 593 · 2.29 − 924).
      // Zug 2,29-fach: Wagen 757 breit wie im Titelbild
      return `<g id="cam" class="i-cam">
          ${bg('intro-bruecke')}
          <g transform="translate(0 -924) scale(2.29)"><g id="train" style="transform:translateX(-1150px)">${train()}</g></g>
          ${snowLayer(50, 5)}
        </g>`;
    }
    return `<defs>
        <linearGradient id="iSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070d24"/><stop offset=".7" stop-color="#1e2f5c"/><stop offset="1" stop-color="#34497c"/></linearGradient>
        <radialGradient id="iMoon"><stop offset="0" stop-color="#fff6d0" stop-opacity=".5"/><stop offset="1" stop-color="#fff6d0" stop-opacity="0"/></radialGradient>
      </defs>
      <g id="cam" class="i-cam">
        <rect width="1600" height="900" fill="url(#iSky)"/>
        ${stars(70)}
        <circle cx="930" cy="160" r="110" fill="url(#iMoon)"/><circle cx="930" cy="160" r="44" fill="#f6efd0"/>
        <circle cx="915" cy="150" r="8" fill="#e2d9b8"/><circle cx="944" cy="176" r="5" fill="#e2d9b8"/>
        ${range(11, 470, 230, '#3b4d7a', '#dfe8f5')}
        ${range(23, 560, 160, '#26365e', '#c9d6ea')}
        <rect y="640" width="1600" height="260" fill="#121a33"/>
        ${bridge()}
        <g id="train" style="transform:translateX(-1150px)">${train()}</g>
        ${snowLayer(60, 5)}
      </g>`;
  }
  function shot2a() {
    if (A.roomImg('abteil4')) {
      return `<g id="cam" class="i-cam" style="transform-origin:800px 520px">
          ${bg('abteil4', 0, 0.35)}
          <circle cx="800" cy="440" r="380" fill="url(#gGlow)"/>
          <g transform="translate(620 251) scale(3)">${A.bust('graefin', { diamond: true })}</g>
          <g transform="translate(0 ${A.figImg('graefin', { diamond: true }) === 'graefin-diamant' ? -160 : 0})">
          <path d="M790 600 l8 20 20 8 -20 8 -8 20 -8 -20 -20 -8 20 -8Z" class="sparkle" fill="#fff"/>
          <path d="M850 640 l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5Z" class="sparkle" fill="#fff" style="animation-delay:.5s"/>
          <path d="M748 650 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z" class="sparkle" fill="#fff" style="animation-delay:.9s"/></g>
          <defs><linearGradient id="iTable" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a3a1c"/><stop offset=".25" stop-color="#4a2210"/><stop offset="1" stop-color="#1e0d06"/></linearGradient></defs>
          <rect x="-50" y="668" width="1700" height="300" fill="url(#iTable)"/>
          <path d="M-50 670 H1650" stroke="#e0b25a" stroke-width="6"/>
          <ellipse cx="800" cy="690" rx="420" ry="14" fill="#ffd98a" opacity=".25"/>
        </g>`;
    }
    return `<g id="cam" class="i-cam" style="transform-origin:800px 620px">
        <rect width="1600" height="900" fill="#5b2a3a"/>
        ${Array.from({ length: 34 }, (_, i) => `<rect x="${i * 48}" y="0" width="14" height="900" fill="#4d2231"/>`).join('')}
        <circle cx="800" cy="360" r="420" fill="url(#gGlow)"/>
        ${A.windowView(560, 130, 480, 300, 'intro2')}
        <g transform="translate(620 251) scale(3)">${A.bust('graefin', { diamond: true })}</g>
        <path d="M790 600 l8 20 20 8 -20 8 -8 20 -8 -20 -20 -8 20 -8Z" class="sparkle" fill="#fff"/>
        <path d="M850 640 l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5Z" class="sparkle" fill="#fff" style="animation-delay:.5s"/>
        <path d="M748 650 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z" class="sparkle" fill="#fff" style="animation-delay:.9s"/>
        <rect x="0" y="668" width="1600" height="232" fill="#f4eedf" stroke="${INK}" stroke-width="5"/>
        <path d="M0 668 H1600" stroke="#c99a3b" stroke-width="8"/>
      </g>`;
  }
  function shot2b() {
    if (A.roomImg('intro-tunnel')) {
      // Kamera fährt in die Tunnelöffnung (Mitte bei 802 / 500)
      return `<g id="cam" class="i-cam" style="transform-origin:802px 500px">${bg('intro-tunnel')}</g>
        ${snowLayer(40, 9)}
        <rect id="blackout" width="1600" height="900" fill="#000" opacity="0" class="i-fade"/>`;
    }
    return `<defs><clipPath id="tunnelClip"><rect x="-2000" y="0" width="2862" height="900"/></clipPath>
        <linearGradient id="iSky2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070d24"/><stop offset="1" stop-color="#26365e"/></linearGradient></defs>
      <rect width="1600" height="900" fill="url(#iSky2)"/>
      ${stars(40)}
      ${range(41, 520, 200, '#3b4d7a', '#dfe8f5')}
      <g transform="translate(-80 0)">
      <path d="M760 900 L760 360 Q820 200 1000 150 Q1300 120 1600 260 L1600 900Z" fill="#4a4a5c" stroke="#2a2836" stroke-width="4"/>
      <path d="M800 280 Q860 220 960 196 L1000 230 Q900 250 840 300Z" fill="#dfe8f5"/>
      <path d="M860 620 V470 Q860 400 940 400 Q1020 400 1020 470 V620Z" fill="#050508"/>
      <g clip-path="url(#tunnelClip)"><g id="train" style="transform:translateX(-1150px)">${train()}</g></g>
      <path d="M840 620 V468 Q840 380 940 380 Q1040 380 1040 468 V620 H1020 V470 Q1020 400 940 400 Q860 400 860 470 V620Z" fill="#6d6a78" stroke="#2a2836" stroke-width="4"/>
      <path d="M900 384 L906 404 M940 380 V400 M980 384 L974 404" stroke="#2a2836" stroke-width="3"/>
      </g>
      <rect x="0" y="618" width="1600" height="282" fill="#121a33"/>
      <path d="M0 618 H1600" stroke="#9aa3ab" stroke-width="4"/>
      ${snowLayer(40, 9)}
      <rect id="blackout" width="1600" height="900" fill="#000" opacity="0" class="i-fade"/>`;
  }
  function shot3(portrait) {
    const ids = ['graefin', 'schaffner', 'juwelier', 'koch', 'kellnerin', 'fremder'];
    let sils = '';
    ids.forEach((id, i) => {
      let x, y, s;
      if (portrait) { s = 1.05; const col = i % 3, row = Math.floor(i / 3); x = 603 + col * 134; y = 360 + row * 165; }
      else { s = 1.3; x = 297 + i * 170; y = 430; }
      sils += `<g transform="translate(${x} ${y}) scale(${s})"><g class="i-pop sil-pop" style="opacity:0;transform:scale(.4)">${A.bust(id, { sil: true })}</g></g>`;
    });
    if (A.roomImg('abteil4')) {
      // Gemaltes Abteil mit offenem, leerem Tresor (bei x ≈ 1156); im Hochformat Tresor in die Mitte schieben
      return `<rect width="1600" height="900" fill="#000"/>
        <g id="lightOn" opacity="0">
          ${bg('abteil4', portrait ? -356 : -120)}
          <rect id="dim" width="1600" height="900" fill="#0a0604" opacity="0" style="transition:opacity .8s"/>
          ${sils}
        </g>`;
    }
    return `<rect width="1600" height="900" fill="#000"/>
      <g id="lightOn" opacity="0">
        <rect width="1600" height="900" fill="#3a2414"/>
        <circle cx="800" cy="420" r="520" fill="url(#gGlow)"/>
        <g id="safe" class="i-fade">
          <g transform="translate(650 230)">
            <rect x="0" y="0" width="300" height="360" rx="12" fill="url(#gSteel)" stroke="${INK}" stroke-width="6"/>
            <rect x="34" y="34" width="232" height="230" rx="8" fill="#1d2025" stroke="${INK}" stroke-width="4"/>
            <ellipse cx="150" cy="220" rx="88" ry="26" fill="#8e1f2c" stroke="${INK}" stroke-width="4"/>
            <ellipse cx="150" cy="212" rx="28" ry="8" fill="#6e1522"/>
            <text x="150" y="170" text-anchor="middle" font-family="Georgia" font-weight="bold" font-size="110" fill="#f1d27a" stroke="${INK}" stroke-width="4">?</text>
            <path d="M300 4 L370 -24 L370 386 L300 356Z" fill="#8a939b" stroke="${INK}" stroke-width="5"/>
          </g>
        </g>
        ${sils}
      </g>`;
  }
  function shot4(portrait) {
    const s = portrait ? 1.7 : 2.3;
    const floor = portrait ? 700 : 690;
    const w = 120 * s, h = 140 * s, top = floor - h;
    const mx = 800 - w - 4, kx = 804;
    const titleSize = portrait ? 50 : 130;
    const logo = `<g id="logo" class="i-fade" opacity="0">
        <text x="800" y="${portrait ? 300 : 250}" text-anchor="middle" font-family="Georgia" font-style="italic" font-weight="bold" font-size="${titleSize}" fill="#8e2b3d" stroke="#f1d27a" stroke-width="5" paint-order="stroke">Alpen-Express</text>
        <text x="800" y="${(portrait ? 300 : 250) + titleSize * 0.6}" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-weight="bold" font-size="${titleSize * 0.32}" fill="#fff3d6" stroke="${INK}" stroke-width="4" paint-order="stroke">Melanie &amp; Michael ermitteln</text>
      </g>`;
    if (A.roomImg('speisewagen')) {
      return `${bg('speisewagen', 0, 0.3)}
        <circle cx="800" cy="520" r="520" fill="url(#gGlow)" opacity=".6"/>
        <g mask="url(#mFade)">
          <g id="mel" class="i-slide" style="transform:translateX(-700px)"><g transform="translate(${mx} ${top}) scale(${s})">${A.bust('melanie', { cls: 'mel-char' })}</g></g>
          <g id="mic" class="i-slide" style="transform:translateX(700px)"><g transform="translate(${kx} ${top}) scale(${s})">${A.bust('michael', { cls: 'mic-char' })}</g></g>
        </g>
        ${logo}`;
    }
    return `<rect width="1600" height="900" fill="#7a4a2a"/>
      ${Array.from({ length: 9 }, (_, i) => `<rect x="${i * 200 - 40}" y="0" width="12" height="900" fill="#6b3e22"/>`).join('')}
      ${A.windowView(140, 150, 340, 260, 'i4a')}${A.windowView(1120, 150, 340, 260, 'i4b')}
      <circle cx="800" cy="520" r="520" fill="url(#gGlow)"/>
      <g id="mel" class="i-slide" style="transform:translateX(-700px)"><g transform="translate(${mx} ${top}) scale(${s})">${A.bust('melanie', { cls: 'mel-char' })}</g></g>
      <g id="mic" class="i-slide" style="transform:translateX(700px)"><g transform="translate(${kx} ${top}) scale(${s})">${A.bust('michael', { cls: 'mic-char' })}</g></g>
      <rect x="0" y="${floor - 10}" width="1600" height="${910 - floor}" fill="#4a2a16" stroke="${INK}" stroke-width="5"/>
      <path d="M0 ${floor - 6} H1600" stroke="#c99a3b" stroke-width="8"/>
      <g id="logo" class="i-fade" opacity="0">
        <text x="800" y="${portrait ? 300 : 250}" text-anchor="middle" font-family="Georgia" font-style="italic" font-weight="bold" font-size="${titleSize}" fill="#8e2b3d" stroke="#f1d27a" stroke-width="5" paint-order="stroke">Alpen-Express</text>
        <text x="800" y="${(portrait ? 300 : 250) + titleSize * 0.6}" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-weight="bold" font-size="${titleSize * 0.32}" fill="#fff3d6" stroke="${INK}" stroke-width="4" paint-order="stroke">Melanie &amp; Michael ermitteln</text>
      </g>`;
  }

  /* ---------- Ablauf ---------- */
  function W(t, ms) {
    return new Promise((res, rej) => setTimeout(() => (t.cancel ? rej(new Error('skip')) : res()), ms));
  }
  function setStage(html) {
    AE.$('#intro-stage').innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${A.DEFS}${html}</svg>`;
  }
  function sub(text) {
    const el = AE.$('#intro-sub');
    if (!text) { el.classList.remove('show'); return; }
    el.textContent = text;
    el.classList.add('show');
  }
  function narrate(t, delay, text) {
    return W(t, delay).then(() => new Promise((res) => { if (t.cancel) return res(); sub(text); AE.Audio.speak(text, res, LINES.indexOf(text)); }));
  }
  const $ = (sel) => AE.$('#intro-stage ' + sel);
  function anim(el, from, to, transition) {
    if (!el) return;
    el.style.transition = 'none';
    el.style.transform = from;
    void el.getBoundingClientRect();
    el.style.transition = transition;
    el.style.transform = to;
  }

  async function run(t) {
    const portrait = layout();
    // 1) Nacht, Alpen, Zug auf der Brücke
    setStage(shot1());
    AE.Audio.train(true, 0.6);
    AE.Audio.tunnel(false);
    await W(t, 60);
    // gemaltes Viadukt: grosser Zug (2,29-fach) fährt ein, bis die Lok rechts hinausfährt (≈ Tempo wie im Titelbild)
    anim($('#train'), 'translateX(-1150px)', A.roomImg('intro-bruecke') ? 'translateX(-274px)' : 'translateX(1650px)', 'transform 9s linear');
    anim($('#cam'), 'scale(1)', 'scale(1.12)', 'transform 9s ease-in-out');
    setTimeout(() => { if (!t.cancel) AE.Audio.sfx('whistle'); }, 1200);
    await Promise.all([W(t, 8500), narrate(t, 500, LINES[0]).then(() => W(t, 400))]);
    sub('');

    // 2a) Die Gräfin und ihr Diamant
    setStage(shot2a());
    await W(t, 60);
    anim($('#cam'), 'scale(1)', 'scale(1.18)', 'transform 4s ease-in-out');
    AE.$('#intro-sub').textContent = 'Gräfin von Tschudenberg und ihr „Gletscherherz“';
    AE.$('#intro-sub').classList.add('show');
    AE.Audio.sfx('clue');
    await W(t, 3400);
    sub('');

    // 2b) Einfahrt in den Tunnel, alles wird dunkel
    setStage(shot2b());
    await W(t, 60);
    anim($('#train'), 'translateX(-1150px)', 'translateX(-60px)', 'transform 3.6s linear');
    if (!$('#train')) anim($('#cam'), 'scale(1)', 'scale(3.6)', 'transform 3.5s ease-in');
    AE.Audio.sfx('whistle');
    const n2 = narrate(t, 300, LINES[1]);
    await W(t, 2600);
    AE.Audio.tunnel(true);
    await W(t, 900);
    $('#blackout').setAttribute('opacity', '1');
    AE.Audio.sfx('boom');
    await Promise.all([W(t, 900), n2]);
    sub('');

    // 3) Licht an: Tresor leer, sechs Schatten
    setStage(shot3(portrait));
    AE.Audio.train(true, 0.35);
    await W(t, 400);
    const lo = $('#lightOn');
    lo.setAttribute('opacity', '1');
    lo.classList.add('flicker');
    AE.Audio.tunnel(false);
    const n3 = narrate(t, 900, LINES[2]);
    await W(t, 2400);
    const safe = $('#safe');
    if (safe) safe.style.opacity = '.18';
    const dim = $('#dim');
    if (dim) dim.setAttribute('opacity', '.62');
    const pops = AE.$$('#intro-stage .sil-pop');
    for (let i = 0; i < pops.length; i++) {
      pops[i].style.opacity = '1';
      pops[i].style.transform = 'scale(1)';
      AE.Audio.sfx('miss');
      await W(t, 380);
    }
    await Promise.all([W(t, 1200), n3.then(() => W(t, 300))]);
    sub('');

    // 4) Auftritt Melanie und Michael
    setStage(shot4(portrait));
    AE.Audio.music('happy');
    await W(t, 60);
    $('#mel').style.transform = 'translateX(0)';
    $('#mic').style.transform = 'translateX(0)';
    const n4 = narrate(t, 600, LINES[3]);
    await W(t, 2000);
    const mel = AE.$('#intro-stage .mel-char');
    mel && mel.classList.add('pose-hand');
    AE.Audio.sfx('found');
    await W(t, 900);
    const mic = AE.$('#intro-stage .mic-char');
    mic && mic.classList.add('pose-grin');
    await W(t, 1500);
    $('#logo').setAttribute('opacity', '1');
    AE.Audio.sfx('whistle');
    await Promise.all([W(t, 3000), n4.then(() => W(t, 800))]);
  }

  I.play = function (done) {
    if (token) token.cancel = true;
    const t = token = { cancel: false, done: false };
    AE.showScreen('intro');
    AE.Audio.init();
    AE.Audio.music('mystery');
    const finish = () => {
      if (t.done) return;
      t.done = true;
      t.cancel = true;
      AE.Audio.stopSpeech();
      AE.Audio.tunnel(false);
      sub('');
      AE.$('#intro-stage').innerHTML = '';
      done && done();
    };
    AE.$('#intro-skip').onclick = () => { AE.Audio.sfx('tap'); finish(); };
    run(t).then(finish).catch(() => { /* übersprungen */ });
  };
})();
;
/* Vollbild, "Als App speichern" und Spielen ohne Internet.
   Gemeinsame Datei für beide Spiele (Teil 2 bindet sie von hier ein). */
(function () {
  const A = AE.App = {};
  const root = document.documentElement;
  const mq = (m) => !!(window.matchMedia && matchMedia('(display-mode: ' + m + ')').matches);
  // Vom Startbildschirm geöffnet? Dann läuft das Spiel schon als App (nur beim Start prüfen, der Vollbild-Knopf ändert diesen Wert auch)
  const alsApp = navigator.standalone === true || mq('standalone') || mq('fullscreen');
  const ua = navigator.userAgent;
  const iPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const iOS = iPad || /iPhone|iPod/.test(ua);
  let angebot = null;   // Installations-Angebot des Browsers (Chrome, Edge, Samsung)

  /* ---------- Vollbild ---------- */
  const an = root.requestFullscreen || root.webkitRequestFullscreen;
  const aus = document.exitFullscreen || document.webkitExitFullscreen;
  const moeglich = !alsApp && !!an && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const istVoll = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  A.istVoll = istVoll;

  A.umschalten = async function () {
    try {
      if (istVoll()) await aus.call(document);
      else await an.call(root, { navigationUI: 'hide' });
    } catch (e) {
      AE.toast('Vollbild geht in diesem Browser leider nicht.', 2600);
    }
  };

  const INK = '#3a2a20';
  const bild = (voll) => `<svg viewBox="0 0 28 28"><path d="${voll
    ? 'M11 5 V11 H5 M17 5 V11 H23 M11 23 V17 H5 M17 23 V17 H23'
    : 'M5 11 V5 H11 M17 5 H23 V11 M23 17 V23 H17 M11 23 H5 V17'}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  function zeigen() {
    const v = istVoll(), m = AE.$('#m-voll'), h = AE.$('#btn-voll');
    if (m) { m.hidden = !moeglich; m.textContent = v ? 'Vollbild aus' : 'Vollbild'; }
    if (h) { h.innerHTML = bild(v); h.setAttribute('aria-label', v ? 'Vollbild beenden' : 'Vollbild'); }
    const a = AE.$('#m-app');
    if (a) a.hidden = alsApp;
  }

  /* ---------- Als App speichern ---------- */
  function anleitung() {
    const stand = '<br><br>Dein jetziger Spielstand wird dabei nicht übernommen. Speichere das Spiel darum am besten, bevor du anfängst.';
    if (iOS) {
      return 'So geht es in Safari:<br><b>1.</b> Tippe auf das Teilen-Symbol (Viereck mit Pfeil nach oben).'
        + '<br><b>2.</b> Wähle «Zum Home-Bildschirm» und dann «Hinzufügen».<br><b>3.</b> Öffne das Spiel über das neue Symbol.' + stand;
    }
    if (/Android/.test(ua)) {
      return 'So geht es in Chrome:<br><b>1.</b> Tippe oben rechts auf die drei Punkte.'
        + '<br><b>2.</b> Wähle «Zum Startbildschirm hinzufügen» oder «App installieren».<br><b>3.</b> Öffne das Spiel über das neue Symbol.';
    }
    return 'In Chrome oder Edge: Klicke rechts in der Adresszeile auf das Symbol zum Installieren. Danach startet das Spiel in einem eigenen Fenster.';
  }

  A.speichern = async function () {
    if (angebot) {
      const e = angebot;
      angebot = null;
      e.prompt();
      return;
    }
    await AE.modal('Als App speichern', anleitung(), [{ label: 'Verstanden', cls: 'btn-gold', value: true }]);
  };
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); angebot = e; });

  /* ---------- Ohne Internet (nur in der hochgeladenen Fassung, siehe werkzeuge/) ---------- */
  function offline() {
    if (!root.hasAttribute('data-offline') || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('sw.js').catch(() => { /* Spiel läuft trotzdem, einfach nur mit Internet */ });
    // bereit = alle Dateien sind auf dem Gerät
    navigator.serviceWorker.ready.then(() => {
      const f = AE.$('.menu-foot');
      if (f && !f.querySelector('.off')) f.insertAdjacentHTML('beforeend', '<span class="off"><br>✓ Auch ohne Internet spielbar</span>');
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const tipp = (el, fn) => { if (el) el.addEventListener('click', () => { AE.Audio.init(); AE.Audio.sfx('tap'); fn(); }); };
    if (moeglich) {
      AE.$('#btn-sound').insertAdjacentHTML('afterend', '<button id="btn-voll" class="icon-btn"></button>');
      tipp(AE.$('#btn-voll'), A.umschalten);
    }
    tipp(AE.$('#m-voll'), A.umschalten);
    tipp(AE.$('#m-app'), A.speichern);
    ['fullscreenchange', 'webkitfullscreenchange'].forEach((n) => document.addEventListener(n, zeigen));
    zeigen();
  });
  window.addEventListener('load', offline);
})();
;
/* Alpen-Express – Start, Hauptmenü */
(function () {
  const M = AE.Main = {};

  function menuBackground() {
    const r = AE.Art.rng(99);
    let stars = '';
    for (let i = 0; i < 60; i++) stars += `<circle class="star" cx="${(r() * 1600).toFixed(0)}" cy="${(r() * 400).toFixed(0)}" r="${(1 + r() * 1.8).toFixed(1)}" fill="#fff" style="animation-delay:${(r() * 3).toFixed(1)}s"/>`;
    let peaks = 'M0 900 L0 520';
    for (let x = 0; x <= 1600; x += 140) peaks += ` L${x + 70} ${(300 + r() * 160).toFixed(0)} L${x + 140} ${(480 + r() * 60).toFixed(0)}`;
    peaks += ' L1600 900Z';
    let flakes = '';
    for (let k = 0; k < 2; k++) for (let i = 0; i < 50; i++) {
      const q = AE.Art.rng(500 + i * 7);
      flakes += `<circle cx="${(q() * 1600).toFixed(0)}" cy="${(q() * 900 - 900 + k * 900).toFixed(0)}" r="${(1.5 + q() * 2.5).toFixed(1)}" fill="#fff" fill-opacity=".8"/>`;
    }
    let train = '';
    for (let i = 0; i < 4; i++) {
      train += `<rect x="${i * 120}" y="0" width="112" height="44" rx="6" fill="#1f3a6b" stroke="#0c1424" stroke-width="2"/>
        ${[0, 1, 2, 3].map((j) => `<rect x="${i * 120 + 10 + j * 25}" y="10" width="17" height="15" rx="2" fill="#ffd979"/>`).join('')}`;
    }
    train += `<rect x="480" y="-6" width="40" height="50" rx="4" fill="#7a2232" stroke="#0c1424" stroke-width="2"/><rect x="516" y="12" width="80" height="32" rx="14" fill="#2b2b2b" stroke="#0c1424" stroke-width="2"/><rect x="570" y="-10" width="14" height="24" fill="#2b2b2b"/>
      <circle class="puff" cx="577" cy="-16" r="10" fill="#e8ecf2"/><circle class="puff" cx="577" cy="-16" r="10" fill="#e8ecf2" style="animation-delay:.8s"/>`;
    // gemalter Zug (Lok und 3 Wagen), Räder unten bei y = 44 wie beim gezeichneten Zug.
    // Grösse: Lok und Wagen je 757 breit (4,4-mal die frühere Grösse 172). Tempo: 4-mal so schnell wie früher (1600 in 26 s).
    const o = (AE.DATA.bilder && AE.DATA.bilder.objekte) || {};
    let move = 1600, dur = 26;
    if (o.lok && o.wagen) {
      const W = 757, gap = Math.round(W * 0.02);
      const wh = Math.round(W * o.wagen.h / o.wagen.w), lh = Math.round(W * o.lok.h / o.lok.w);
      const lx = 3 * (W + gap);
      const hx = Math.round(lx + W * 0.905), hy = Math.round(44 - lh * 0.57);
      const cx = Math.round(lx + W * 0.81), cy = 44 - lh, pr = Math.round(W * 0.06);
      train = [0, 1, 2].map((i) => AE.Art.imgTag(AE.Art.obj('wagen'), i * (W + gap), 44 - wh, W, wh)).join('')
        + AE.Art.imgTag(AE.Art.obj('lok'), lx, 44 - lh, W, lh)
        + `<circle cx="${hx}" cy="${hy}" r="${Math.round(W * 0.09)}" fill="url(#mGlow)"/>`
        + [0, 0.4, 0.8, 1.2].map((d) => `<circle class="puff" cx="${cx}" cy="${cy - Math.round(pr * 0.2)}" r="${pr}" fill="url(#mPuff)" style="animation-delay:${d}s"/>`).join('');
      // Zug ist länger als das Bild: Strecke = Zuglänge + Lücke, Dauer passend zum Tempo
      move = Math.max(1600, lx + W + 300);
      dur = +(26 / 4 * move / 1600).toFixed(1);
    }
    const room = AE.Art.roomImg('intro-bruecke');
    if (room) {
      // gemaltes Viadukt: Schienen bei y ≈ 434, der Zug fährt darüber
      return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
        <defs>${AE.Art.steamDefs('m')}</defs>
        ${AE.Art.imgTag(room.src, 0, -80, 1600, Math.round(1600 * room.h / room.w), 'preserveAspectRatio="none"')}
        <g class="trees" style="--move:${move}px;animation-duration:${dur}s"><g transform="translate(${-move} 390)">${train}</g><g transform="translate(0 390)">${train}</g></g>
        <g class="snow" style="--fall:900px;animation-duration:10s">${flakes}</g>
      </svg>`;
    }
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="mSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070d24"/><stop offset="1" stop-color="#34497c"/></linearGradient></defs>
      <rect width="1600" height="900" fill="url(#mSky)"/>${stars}
      <circle cx="1220" cy="150" r="46" fill="#f6efd0"/>
      <path d="${peaks}" fill="#55699c" stroke="#2a3a66" stroke-width="3"/>
      <rect y="700" width="1600" height="200" fill="#16213f"/>
      <path d="M0 700 H1600" stroke="#9aa3ab" stroke-width="3"/>
      <g class="trees" style="--move:1600px;animation-duration:26s"><g transform="translate(-1600 656)">${train}</g><g transform="translate(0 656)">${train}</g></g>
      <g class="snow" style="--fall:900px;animation-duration:10s">${flakes}</g>
    </svg>`;
  }

  M.toMenu = function () {
    AE.Audio.stopSpeech();
    AE.Audio.train(false);
    AE.Audio.music('mystery');
    AE.showScreen('menu');
    updateMenu();
  };

  /* Hinweis im Menü auf Teil 2 (mit Bonus, wenn dieser Fall gelöst ist) */
  function teil2Hinweis() {
    const box = AE.$('#m-teil2');
    if (!box) return;
    const fertig = !!(AE.state && AE.state.gameFinished) || (function () { try { const s = JSON.parse(localStorage.getItem('alpenexpress-save-v1')); return !!(s && s.gameFinished); } catch (e) { return false; } })();
    box.innerHTML = (fertig
      ? '✓ Fall gelöst! In <b>Teil 2 – Das Haus der dreizehn Uhren</b> warten <b>3 Bonus-Münzen</b> auf dich.'
      : 'Neu: <b>Teil 2 – Das Haus der dreizehn Uhren</b>. Löst du zuerst diesen Fall, gibt es dort <b>3 Bonus-Münzen</b>.')
      + '<br><a class="menu-teil-link" href="https://23domenik09.github.io/haus-der-13-uhren/">Zu Teil 2 ▸</a>';
  }

  function updateMenu() {
    teil2Hinweis();
    const has = !!AE.loadState();
    AE.$('#m-continue').hidden = !has;
    AE.$('#m-reset').hidden = !has;
    AE.$('#m-extras').hidden = !has;
    AE.$('#m-new').classList.toggle('btn-gold', !has);
    AE.$('#m-sound').textContent = 'Ton: ' + (AE.settings.sound ? 'an' : 'aus');
  }

  function startNew() {
    AE.state = AE.newState();
    AE.save();
    AE.Intro.play(() => {
      AE.state.introSeen = true;
      AE.save();
      AE.Game.start();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    AE.loadSettings();
    AE.$('#menu-bg').innerHTML = menuBackground();
    updateMenu();

    AE.$('#m-new').onclick = async () => {
      AE.Audio.init();
      AE.Audio.sfx('tap');
      if (AE.loadState()) {
        const v = await AE.modal('Neues Spiel?', 'Dein bisheriger Spielstand wird dabei überschrieben.', [
          { label: 'Ja, neu beginnen', cls: 'btn-gold', value: true },
          { label: 'Abbrechen', value: false }
        ]);
        if (!v) return;
      }
      startNew();
    };
    AE.$('#m-continue').onclick = () => {
      AE.Audio.init();
      AE.Audio.sfx('tap');
      AE.state = AE.loadState();
      if (!AE.state.introSeen) { startNew(); return; }
      AE.Game.start();
    };
    AE.$('#m-extras').onclick = () => {
      AE.Audio.init();
      AE.Audio.sfx('tap');
      AE.state = AE.loadState();
      AE.Extras.open();
    };
    AE.$('#m-intro').onclick = () => {
      AE.Audio.init();
      AE.Audio.sfx('tap');
      AE.Intro.play(() => M.toMenu());
    };
    AE.$('#m-sound').onclick = () => {
      AE.Audio.init();
      AE.Audio.setEnabled(!AE.settings.sound);
      AE.Audio.sfx('tap');
      updateMenu();
    };
    AE.$('#m-reset').onclick = async () => {
      AE.Audio.init();
      AE.Audio.sfx('tap');
      const v = await AE.modal('Spielstand löschen?', 'Alle Fortschritte, Punkte und Münzen gehen verloren. Das kann man nicht rückgängig machen.', [
        { label: 'Ja, löschen', value: true },
        { label: 'Abbrechen', cls: 'btn-gold', value: false }
      ]);
      if (v) { AE.clearState(); updateMenu(); AE.toast('Spielstand gelöscht.'); }
    };
    // Musik im Menü startet beim ersten Tippen (Browser-Regel)
    document.addEventListener('pointerdown', function first() {
      AE.Audio.init();
      if (!AE.$('#menu').hidden) AE.Audio.music('mystery');
      document.removeEventListener('pointerdown', first);
    });
  });
})();
;
