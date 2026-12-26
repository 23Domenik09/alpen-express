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
      el.innerHTML = `${art(cfg)}
        <div class="kp-display"><span id="kp-val"></span>${cfg.suffix ? `<small>${esc(cfg.suffix)}</small>` : ''}</div>
        <div class="kp">${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map((k) => `<button data-k="${k}" aria-label="${k === '⌫' ? 'löschen' : k === 'C' ? 'alles löschen' : k}">${k}</button>`).join('')}</div>`;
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
