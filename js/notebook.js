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
