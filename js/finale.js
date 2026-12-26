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
