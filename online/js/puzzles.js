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
      el.innerHTML = `<svg class="clock-art" viewBox="0 0 120 120">${AE.Art.clock(60, 60, 50, cfg.clock[0], cfg.clock[1])}</svg>
        <div class="digits">${[0, 1, 2, 3].map((i) => `${i === 2 ? '<span class="colon">:</span>' : ''}<div class="digit">
          <button data-d="${i}" data-s="1" aria-label="höher">▲</button><div class="val" id="dg${i}">0</div><button data-d="${i}" data-s="-1" aria-label="tiefer">▼</button></div>`).join('')}</div>`;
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
