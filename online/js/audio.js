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
