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
