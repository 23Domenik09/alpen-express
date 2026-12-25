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
