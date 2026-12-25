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
