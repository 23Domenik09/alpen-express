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
