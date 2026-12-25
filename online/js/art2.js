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
