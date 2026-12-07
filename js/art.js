/* Alpen-Express – Grafiken: Figuren, Szenen, Icons (alles selbst gezeichnetes SVG) */
(function () {
  const A = AE.Art = {};
  const INK = '#3a2a20';
  const S = (w) => `stroke="${INK}" stroke-width="${w || 2.2}" stroke-linejoin="round" stroke-linecap="round"`;
  A.S = S;

  /* Zufall mit festem Startwert, damit Bilder immer gleich aussehen */
  A.rng = function (seed) {
    let s = seed % 2147483647; if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  };

  /* ================= FIGUREN (Brustbild, 120 × 140) ================= */
  const ear = (x, skin) => `<ellipse cx="${x}" cy="62" rx="4.5" ry="6.5" fill="${skin}" ${S(1.8)}/>`;
  const blush = (c) => `<circle cx="44" cy="70" r="5" fill="${c || '#f09a86'}" fill-opacity=".35"/><circle cx="76" cy="70" r="5" fill="${c || '#f09a86'}" fill-opacity=".35"/>`;

  const CHARS = {};

  CHARS.melanie = (o) => {
    const skin = '#f3cba8';
    return `
    <path d="M8 140 C10 113 29 101 60 99 C91 101 110 113 112 140Z" fill="#c9a877" ${S()}/>
    <path d="M30 118 L28 140 M92 118 L94 140" stroke="#a88a5c" stroke-width="2"/>
    <path d="M44 100 L60 127 L76 100 C70 97 50 97 44 100Z" fill="#8f8f93" ${S()}/>
    <path d="M44 100 L33 113 L44 119 L58 126Z" fill="#b8955f" ${S()}/>
    <path d="M76 100 L87 113 L76 119 L62 126Z" fill="#b8955f" ${S()}/>
    <path d="M50 83 L50 100 C55 104 65 104 70 100 L70 83Z" fill="${skin}" ${S()}/>
    <path d="M50 101 Q60 122 70 101" fill="none" stroke="#b08a2e" stroke-width="1.5" stroke-dasharray="2 1.5"/>
    <circle cx="60" cy="127" r="6.5" fill="#dfeef3" stroke="#b08a2e" stroke-width="2.4"/>
    <path d="M57 124 Q59 122 62 123" stroke="#fff" stroke-width="1.4" fill="none"/>
    <path d="M64 132 L68 137" stroke="#6b4a1e" stroke-width="3" stroke-linecap="round"/>
    ${ear(35.5, skin)}${ear(84.5, skin)}
    <ellipse cx="60" cy="60" rx="25" ry="29" fill="${skin}" ${S()}/>
    <path d="M34 60 C29 36 44 24 61 24 C80 24 93 36 86 60 C85 51 82 45 76 42 C70 46 56 45 47 37 C44 46 40 53 34 60Z" fill="#d9c79c" ${S()}/>
    <path d="M45 33 C55 29 69 30 79 38 M40 46 C42 40 46 36 50 34 M74 33 C80 36 85 42 86 50" stroke="#f0e7c9" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M52 36 C58 41 66 42 74 41" stroke="#b9a678" stroke-width="1.4" fill="none"/>
    <path d="M43 53 Q49 50 55 52.5" fill="none" stroke="#8a7550" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M65 52.5 Q71 50 77 53" fill="none" stroke="#8a7550" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="50" cy="60" rx="2.6" ry="3" fill="#2f4458"/><ellipse cx="70" cy="60" rx="2.6" ry="3" fill="#2f4458"/>
    <circle cx="51" cy="59" r=".9" fill="#fff"/><circle cx="71" cy="59" r=".9" fill="#fff"/>
    <rect x="41.5" y="54" width="17" height="12.5" rx="5.5" fill="#e6f6fb" fill-opacity=".28" stroke="#a9bfc8" stroke-width="1.1"/>
    <rect x="61.5" y="54" width="17" height="12.5" rx="5.5" fill="#e6f6fb" fill-opacity=".28" stroke="#a9bfc8" stroke-width="1.1"/>
    <path d="M58.5 58.5 Q60 56.5 61.5 58.5 M41.5 58 L35.5 59 M78.5 58 L84.5 59" stroke="#a9bfc8" stroke-width="1.2" fill="none"/>
    <path d="M60 62 Q56.5 70 61 71" fill="none" stroke="#c4906c" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M51 77.5 Q59 82.5 69 75.5" fill="none" stroke="#9c4a3c" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M69 75.5 l2.5 -1.2" stroke="#9c4a3c" stroke-width="1.6" stroke-linecap="round"/>
    ${blush()}
    <g class="hand">
      <path d="M24 140 L13 96 L29 93 L38 140Z" fill="#c9a877" ${S()}/>
      <path d="M12 96 L30 93 L29 99 L13 102Z" fill="#b8955f" ${S(1.8)}/>
      <rect x="10" y="70" width="20" height="25" rx="8" fill="${skin}" ${S(1.8)}/>
      <rect x="10.5" y="55" width="4.6" height="19" rx="2.3" fill="${skin}" ${S(1.6)}/>
      <rect x="15.2" y="52" width="4.6" height="21" rx="2.3" fill="${skin}" ${S(1.6)}/>
      <rect x="19.9" y="53" width="4.6" height="20" rx="2.3" fill="${skin}" ${S(1.6)}/>
      <rect x="24.6" y="57" width="4.4" height="17" rx="2.2" fill="${skin}" ${S(1.6)}/>
      <path d="M30 82 C35 79 37 74 35 71" fill="none" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/>
      <path d="M30 82 C35 79 37 74 35 71" fill="none" stroke="${skin}" stroke-width="2.6" stroke-linecap="round"/>
    </g>`;
  };

  CHARS.michael = () => {
    const skin = '#ebbd97';
    return `
    <path d="M33 106 C34 88 86 88 87 106 L80 113 L40 113Z" fill="#7a2232" ${S()}/>
    <path d="M7 140 C9 114 28 102 60 100 C92 102 111 114 113 140Z" fill="#8e2b3d" ${S()}/>
    <path d="M13 140 C15 120 25 108 44 104 L51 140Z" fill="#6f6a48" ${S()}/>
    <path d="M107 140 C105 120 95 108 76 104 L69 140Z" fill="#6f6a48" ${S()}/>
    <rect x="21" y="121" width="17" height="13" rx="2" fill="#5d5939" ${S(1.6)}/>
    <rect x="82" y="121" width="17" height="13" rx="2" fill="#5d5939" ${S(1.6)}/>
    <rect x="25.5" y="109" width="3.6" height="13" fill="#f2c531" ${S(1.2)}/><path d="M25.5 109 L27.3 104 L29.1 109Z" fill="#f3d9b5" ${S(1)}/>
    <rect x="31" y="113" width="5" height="9" rx="1" fill="#fff" ${S(1)}/>
    <rect x="87" y="108" width="5.5" height="11" rx="1.6" fill="#d23b2b" ${S(1.2)}/><path d="M89.7 108 V101" stroke="#9aa3ab" stroke-width="2"/>
    <rect x="93.5" y="114" width="4" height="8" rx="1" fill="#3b7fd0" ${S(1)}/>
    <path d="M54 105 L52 125 M66 105 L68 125" stroke="#efe6d6" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M50 84 L50 102 C55 106 65 106 70 102 L70 84Z" fill="${skin}" ${S()}/>
    ${ear(35.5, skin)}${ear(84.5, skin)}
    <path d="M36 56 C36 36 46 29 60 29 C76 29 85 37 84 57 C84 74 78 87 60 89 C44 87 36 74 36 56Z" fill="${skin}" ${S()}/>
    <path d="M38 64 C40 80 48 89 60 90 C72 89 80 80 82 64 C79 73 73 78 67 76.5 C63 75 57 75 53 76.5 C47 78 41 73 38 64Z" fill="#4a4038" fill-opacity=".33"/>
    <path d="M35 54 C32 36 44 25 60 25 C78 25 89 35 85 54 C83 46 80 42 76 40 L72 35 L66 38 L60 33 L54 38 L48 34 L44 40 C40 43 37 48 35 54Z" fill="#4c4c50" ${S()}/>
    <path d="M44 32 L48 29 M56 29 L60 27 M68 30 L72 28 M78 36 L81 39" stroke="#8d8d93" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M43.5 51.5 L55 50.5" stroke="#3a3a3e" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M65 49.5 Q70.5 46.5 76.5 50" stroke="#3a3a3e" stroke-width="3.2" stroke-linecap="round" fill="none"/>
    <circle cx="50" cy="59" r="2.6" fill="#4a2f1f"/><circle cx="70" cy="58.5" r="2.6" fill="#4a2f1f"/>
    <circle cx="50.9" cy="58.2" r=".9" fill="#fff"/><circle cx="70.9" cy="57.7" r=".9" fill="#fff"/>
    <path d="M41 54 H58 V62.5 Q58 65.5 55 65.5 H44 Q41 65.5 41 62.5Z" fill="#e6f6fb" fill-opacity=".2" stroke="#222" stroke-width="1.5"/>
    <path d="M62 54 H79 V62.5 Q79 65.5 76 65.5 H65 Q62 65.5 62 62.5Z" fill="#e6f6fb" fill-opacity=".2" stroke="#222" stroke-width="1.5"/>
    <path d="M41 54 H58 M62 54 H79" stroke="#151515" stroke-width="2.8"/>
    <path d="M58 57 Q60 55 62 57" stroke="#222" stroke-width="1.6" fill="none"/>
    <path d="M41 55.5 L34.5 58" stroke="#2b8be0" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M79 55.5 L85.5 58" stroke="#2b8be0" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M60 60 Q56 69 61 70" fill="none" stroke="#b9805c" stroke-width="1.8" stroke-linecap="round"/>
    <path class="mouth" d="M50 77.5 Q59 82 72 73.5" fill="none" stroke="#7a3a2c" stroke-width="2.3" stroke-linecap="round"/>
    <path class="mouth" d="M72 73.5 l3 -.6" stroke="#7a3a2c" stroke-width="1.6" stroke-linecap="round"/>
    <path class="mouth-grin" d="M49 75 Q60 87 74 71.5 Q63 79.5 49 75Z" fill="#fff" stroke="#7a3a2c" stroke-width="2" stroke-linejoin="round"/>`;
  };

  CHARS.graefin = (o) => {
    const skin = '#f1cfb4';
    const pearls = [[46.5, 105], [50.5, 109], [55, 111.8], [60, 112.8], [65, 111.8], [69.5, 109], [73.5, 105]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.3" fill="#fbf7ef" stroke="#9a8f80" stroke-width=".8"/>`).join('');
    const diamond = o.diamond ? `
      <path d="M60 114 L67 121 L60 132 L53 121Z" fill="#d6f3ff" stroke="#4c93bd" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M53 121 H67 M60 114 L57.5 121 L60 132 L62.5 121Z" fill="none" stroke="#7fbfe0" stroke-width="1"/>
      <path class="sparkle" d="M68 112 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6Z" fill="#fff"/>` : '';
    return `
    <path d="M8 140 C10 114 28 104 60 102 C92 104 110 114 112 140Z" fill="#5b2a6e" ${S()}/>
    <path d="M40 102 Q60 124 80 102Z" fill="${skin}" ${S()}/>
    <path d="M9 132 C6 112 22 100 40 103 C45 111 39 118 30 123 C23 128 15 133 9 132Z" fill="#efe9e1" ${S()}/>
    <path d="M111 132 C114 112 98 100 80 103 C75 111 81 118 90 123 C97 128 105 133 111 132Z" fill="#efe9e1" ${S()}/>
    <path d="M16 118 l3 -2 M24 112 l3 -1 M100 116 l-3 -2 M94 110 l-3 -1" stroke="#b9b1a5" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M51 84 L51 102 C56 106 64 106 69 102 L69 84Z" fill="${skin}" ${S()}/>
    ${pearls}${diamond}
    ${ear(36, skin)}${ear(84, skin)}
    <circle cx="36" cy="71" r="2.6" fill="#fbf7ef" stroke="#9a8f80" stroke-width=".8"/><circle cx="84" cy="71" r="2.6" fill="#fbf7ef" stroke="#9a8f80" stroke-width=".8"/>
    <ellipse cx="60" cy="60" rx="24" ry="28" fill="${skin}" ${S()}/>
    <circle cx="60" cy="19" r="12" fill="#e9e5de" ${S()}/>
    <path d="M34 61 C29 38 42 27 60 27 C78 27 91 38 86 61 C84 49 76 41 60 41 C46 41 38 49 34 61Z" fill="#e9e5de" ${S()}/>
    <path d="M40 46 C45 38 52 35 58 35 M64 35 C72 35 78 40 81 47 M54 16 C58 13 63 13 66 16" stroke="#b8b2a8" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M43 32 L47 25 L52 30 L56 21 L60 29 L64 21 L68 30 L73 25 L77 32" fill="none" stroke="#d4a937" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="60" cy="26" r="2" fill="#c8384a"/>
    <path d="M43 51 Q49 45 55 50" fill="none" stroke="#8b8278" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M65 50 Q71 45 77 51" fill="none" stroke="#8b8278" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="50" cy="60.5" r="2.4" fill="#3b2a3e"/><circle cx="70" cy="60.5" r="2.4" fill="#3b2a3e"/>
    <path d="M45 59 Q50 56 55 59 M65 59 Q70 56 75 59" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M44 65 Q47 67 50 66 M76 65 Q73 67 70 66 M50 74 Q48 77 49 80 M70 74 Q72 77 71 80" stroke="#c99a80" stroke-width="1.1" fill="none"/>
    <path d="M60 58 Q57.5 70 62 71" fill="none" stroke="#c4906c" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M53 78 Q56.5 75.5 60 77 Q63.5 75.5 67 78 Q60 82.5 53 78Z" fill="#b8323f" stroke="#7a1f28" stroke-width="1"/>
    ${blush('#e8889a')}`;
  };

  CHARS.schaffner = () => {
    const skin = '#eab894';
    return `
    <path d="M8 140 C10 114 28 102 60 100 C92 102 110 114 112 140Z" fill="#2c3e63" ${S()}/>
    <path d="M47 101 L60 120 L73 101Z" fill="#f5f1e6" ${S(1.8)}/>
    <path d="M57.5 106 L62.5 106 L63.5 122 L60 126 L56.5 122Z" fill="#9b2b2b" ${S(1.4)}/>
    <path d="M47 101 L38 113 L50 120 L58 127Z" fill="#22314f" ${S()}/>
    <path d="M73 101 L82 113 L70 120 L62 127Z" fill="#22314f" ${S()}/>
    <circle cx="48" cy="130" r="3" fill="#d4a937" ${S(1)}/><circle cx="72" cy="130" r="3" fill="#d4a937" ${S(1)}/>
    <path d="M18 122 L32 120 M88 120 L102 122" stroke="#d4a937" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M50 84 L50 101 C55 105 65 105 70 101 L70 84Z" fill="${skin}" ${S()}/>
    ${ear(33.5, skin)}${ear(86.5, skin)}
    <ellipse cx="60" cy="62" rx="26.5" ry="27" fill="${skin}" ${S()}/>
    <path d="M34 56 L34 70 L38 70 L38 54Z M86 56 L86 70 L82 70 L82 54Z" fill="#a3a3a3"/>
    <path d="M31 47 C31 28 89 28 89 47Z" fill="#2c3e63" ${S()}/>
    <rect x="31" y="42" width="58" height="8" fill="#1d2a44" ${S(1.8)}/>
    <path d="M29 50 Q60 57 91 50 L89 55 Q60 63 31 55Z" fill="#151515" ${S(1.8)}/>
    <circle cx="60" cy="38" r="5" fill="#d4a937" ${S(1.2)}/>
    <path d="M53 37 Q50 34 47 36 M67 37 Q70 34 73 36" stroke="#d4a937" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="60" cy="38" r="2" fill="none" stroke="#8a6a1e" stroke-width="1"/>
    <path d="M44 60 Q50 57.5 56 60 M64 60 Q70 57.5 76 60" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    <circle cx="50" cy="62" r="2.2" fill="#2a2a2a"/><circle cx="70" cy="62" r="2.2" fill="#2a2a2a"/>
    <path d="M45 66 Q50 68.5 55 66 M65 66 Q70 68.5 75 66" fill="none" stroke="#c48c6e" stroke-width="1.3"/>
    <path d="M43 56 L55 55 M65 55 L77 56" stroke="#8d8d8d" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="60" cy="69" r="5.2" fill="#e39a80" ${S(1.6)}/>
    <path d="M42 77 C47 70 55 71 60 74.5 C65 71 73 70 78 77 C71 79.5 65 78 60 76.5 C55 78 49 79.5 42 77Z" fill="#a8a8a8" ${S(1.6)}/>
    <path d="M55 82 Q60 84 65 82" fill="none" stroke="#7a3a2c" stroke-width="1.8" stroke-linecap="round"/>
    ${blush('#e8846c')}`;
  };

  CHARS.juwelier = () => {
    const skin = '#f0caa6';
    return `
    <path d="M10 140 C12 114 30 103 60 101 C90 103 108 114 110 140Z" fill="#22201f" ${S()}/>
    <path d="M42 102 L60 140 L78 102Z" fill="#7d2233" ${S()}/>
    <path d="M50 102 L60 124 L70 102Z" fill="#f5f1e6" ${S(1.6)}/>
    <path d="M51 104 L60 108 L51 112Z M69 104 L60 108 L69 112Z" fill="#111" ${S(1.2)}/>
    <circle cx="60" cy="128" r="1.8" fill="#d4a937"/><circle cx="60" cy="135" r="1.8" fill="#d4a937"/>
    <path d="M70 126 Q78 128 84 124" stroke="#d4a937" stroke-width="1.4" fill="none"/>
    <path d="M52 84 L52 102 C56 105 64 105 68 102 L68 84Z" fill="${skin}" ${S()}/>
    ${ear(37.5, skin)}${ear(82.5, skin)}
    <ellipse cx="60" cy="60" rx="22.5" ry="29" fill="${skin}" ${S()}/>
    <path d="M37 57 C33 34 47 27 62 27 C78 27 87 37 83 57 C81 45 73 38 63 38 C54 38 45 42 37 57Z" fill="#1d1b1e" ${S()}/>
    <path d="M37 57 C36 51 37 47 39 44 L40 55Z M83 57 C84 51 83 47 81 44 L80 55Z" fill="#9a9a9a"/>
    <path d="M52 30 C56 33 58 36 59 39" stroke="#55525a" stroke-width="1.4" fill="none"/>
    <path d="M43 52 Q49 48.5 55 51.5" fill="none" stroke="#1d1b1e" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M65 50 Q71 46 77 50" fill="none" stroke="#1d1b1e" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="50" cy="59.5" r="2.3" fill="#2a2a2a"/><circle cx="50.8" cy="58.8" r=".8" fill="#fff"/>
    <circle cx="70.5" cy="59.5" r="8" fill="#2c2c2c" ${S(1.6)}/>
    <circle cx="70.5" cy="59.5" r="5.3" fill="#a9d1e0"/>
    <circle cx="70.5" cy="59.5" r="3" fill="#2a2a2a"/><circle cx="71.5" cy="58.5" r="1.1" fill="#fff"/>
    <path d="M60 58 L56 70 L61 71" fill="none" stroke="#c4906c" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M51 75.5 Q55.5 73.5 60 74.5 Q64.5 73.5 69 75.5" fill="none" stroke="#1d1b1e" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M53 81 q3.5 -1.6 7 0 q3.5 1.6 7 0" fill="none" stroke="#8c3c30" stroke-width="1.8" stroke-linecap="round"/>`;
  };

  CHARS.koch = () => {
    const skin = '#eeb48f';
    return `
    <path d="M7 140 C9 113 28 102 60 100 C92 102 111 113 113 140Z" fill="#f7f4ec" ${S()}/>
    <path d="M60 104 L60 140" stroke="#d8d2c4" stroke-width="2"/>
    <g fill="#d8d2c4" stroke="${INK}" stroke-width="1"><circle cx="48" cy="118" r="2.6"/><circle cx="48" cy="131" r="2.6"/><circle cx="72" cy="118" r="2.6"/><circle cx="72" cy="131" r="2.6"/></g>
    <path d="M48 99 C53 106 67 106 72 99 L70 104 C65 110 55 110 50 104Z" fill="#c63a2e" ${S(1.6)}/>
    <path d="M57 106 L52 116 L58 114 L60 108Z M63 106 L68 116 L62 114 L60 108Z" fill="#c63a2e" ${S(1.4)}/>
    <path d="M51 86 L51 100 C56 103 64 103 69 100 L69 86Z" fill="${skin}" ${S()}/>
    ${ear(32.5, skin)}${ear(87.5, skin)}
    <ellipse cx="60" cy="64" rx="27.5" ry="26" fill="${skin}" ${S()}/>
    <path d="M37 47 L39 31 C28 27 29 9 43 10 C45 1 58 -1 62 6 C68 -1 81 1 81 10 C94 10 93 28 82 31 L84 47Z" fill="#fff" ${S()}/>
    <rect x="36" y="41" width="49" height="9" rx="2" fill="#f2efe6" ${S(1.8)}/>
    <path d="M52 14 C54 22 54 30 53 38 M68 14 C67 22 67 30 68 38" stroke="#d8d2c4" stroke-width="1.6" fill="none"/>
    <path d="M42 55 L55 58 M78 55 L65 58" stroke="#1d1b1e" stroke-width="3.4" stroke-linecap="round"/>
    <circle cx="50" cy="63" r="3" fill="#2a2a2a"/><circle cx="70" cy="63" r="3" fill="#2a2a2a"/>
    <circle cx="51" cy="62" r="1" fill="#fff"/><circle cx="71" cy="62" r="1" fill="#fff"/>
    <ellipse cx="60" cy="71" rx="6.5" ry="5.5" fill="#e59878" ${S(1.6)}/>
    <path d="M60 77 C54 72 46 73 44 78 C42 82 37 81 37 76 M60 77 C66 72 74 73 76 78 C78 82 83 81 83 76" fill="none" stroke="#1d1b1e" stroke-width="3.6" stroke-linecap="round"/>
    <ellipse cx="60" cy="83.5" rx="4.5" ry="2.6" fill="#7a2a24" ${S(1.2)}/>
    <circle cx="42" cy="73" r="6" fill="#e8846c" fill-opacity=".5"/><circle cx="78" cy="73" r="6" fill="#e8846c" fill-opacity=".5"/>`;
  };

  CHARS.kellnerin = () => {
    const skin = '#f3cdb0';
    return `
    <path d="M10 140 C12 114 30 102 60 100 C90 102 108 114 110 140Z" fill="#2a2426" ${S()}/>
    <path d="M40 116 L40 140 L80 140 L80 116 Q60 120 40 116Z" fill="#fbf8f0" ${S(1.8)}/>
    <path d="M42 116 L46 101 M78 116 L74 101" stroke="#fbf8f0" stroke-width="4"/>
    <path d="M44 100 C50 106 56 107 60 104 C56 112 46 112 44 100Z M76 100 C70 106 64 107 60 104 C64 112 74 112 76 100Z" fill="#fbf8f0" ${S(1.5)}/>
    <path d="M52 84 L52 102 C56 105 64 105 68 102 L68 84Z" fill="${skin}" ${S()}/>
    <path d="M35 64 C31 40 44 29 60 29 C76 29 89 40 85 64 C84 74 82 80 80 82 L40 82 C38 80 36 74 35 64Z" fill="#a24e2a" ${S()}/>
    <circle cx="60" cy="25" r="10.5" fill="#a24e2a" ${S()}/>
    <path d="M54 22 C57 19 63 19 66 22" stroke="#c46b40" stroke-width="1.6" fill="none"/>
    ${ear(37, skin)}${ear(83, skin)}
    <ellipse cx="60" cy="60" rx="23" ry="27" fill="${skin}" ${S()}/>
    <path d="M37 57 C38 40 48 33 60 33 C71 33 81 38 83 55 C78 46 71 42 62 44 C56 49 46 49 37 57Z" fill="#a24e2a" ${S()}/>
    <path d="M45 41 C50 37 56 36 60 36 M66 37 C72 38 77 42 80 47" stroke="#c46b40" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M40 38 Q60 28 80 38" fill="none" stroke="#fbf8f0" stroke-width="3.2" stroke-linecap="round"/>
    <rect x="81" y="43" width="3" height="19" rx="1" fill="#f2c531" ${S(1)} transform="rotate(18 82.5 52.5)"/>
    <path d="M44 53 Q49 50.5 54 52.5 M66 52.5 Q71 50.5 76 53" fill="none" stroke="#7a3a1e" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M46 60 Q50 57 54 60 M66 60 Q70 57 74 60" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M60 61 Q57.5 68.5 61 69.5" fill="none" stroke="#c4906c" stroke-width="1.7" stroke-linecap="round"/>
    <g fill="#c98a64"><circle cx="46" cy="66" r=".9"/><circle cx="49" cy="68" r=".9"/><circle cx="44" cy="69" r=".9"/><circle cx="74" cy="66" r=".9"/><circle cx="71" cy="68" r=".9"/><circle cx="76" cy="69" r=".9"/></g>
    <path d="M51 75.5 Q60 84 69 75.5" fill="none" stroke="#9c3a2c" stroke-width="2.3" stroke-linecap="round"/>
    ${blush()}`;
  };

  CHARS.fremder = () => {
    const skin = '#e3bc9c';
    return `
    <path d="M8 140 C10 113 28 101 60 99 C92 101 110 113 112 140Z" fill="#5c5f66" ${S()}/>
    <path d="M60 104 L60 140" stroke="#44474d" stroke-width="2"/>
    <circle cx="66" cy="120" r="2.4" fill="#2b2b33"/><circle cx="66" cy="132" r="2.4" fill="#2b2b33"/>
    <path d="M52 84 L52 100 L68 100 L68 84Z" fill="${skin}" ${S()}/>
    ${ear(37, skin)}${ear(83, skin)}
    <ellipse cx="60" cy="61" rx="23" ry="27" fill="${skin}" ${S()}/>
    <path d="M36 52 H84 V65 Q60 72 36 65Z" fill="#1c1a20" fill-opacity=".72"/>
    <circle class="eyeglow" cx="51" cy="60" r="1.3" fill="#fff6c8"/><circle class="eyeglow" cx="69" cy="60" r="1.3" fill="#fff6c8"/>
    <path d="M60 64 Q57.5 72 61 73" fill="none" stroke="#b9805c" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M54 80 H66" stroke="#6e3a2c" stroke-width="2" stroke-linecap="round"/>
    <path d="M33 106 L36 74 L50 90 L60 96 L70 90 L84 74 L87 106 Q60 112 33 106Z" fill="#4d5057" ${S()}/>
    <path d="M37 80 L48 92 M83 80 L72 92" stroke="#3b3e44" stroke-width="1.6"/>
    <path d="M37 47 C36 23 84 23 83 47Z" fill="#2b2b33" ${S()}/>
    <path d="M37 40 Q60 44 83 40 L83 47 Q60 51 37 47Z" fill="#6b1f2a" ${S(1.4)}/>
    <ellipse cx="60" cy="48" rx="42" ry="8.5" fill="#2b2b33" ${S()}/>
    <path d="M24 47 Q60 54 96 47" stroke="#45454f" stroke-width="1.4" fill="none"/>`;
  };

  /* ---------- Gemalte Bilder (aus data/bilder.js), sonst SVG-Zeichnung ---------- */
  const BILD = 'assets/bilder/spiel/';
  const bilder = () => (AE.DATA && AE.DATA.bilder) || { raeume: {}, figuren: {} };
  const VARIANTE = { hand: '-hand', grin: '-grinsen' };
  /* Name der Bilddatei für eine Figur (mit Pose-Variante, falls vorhanden) oder null */
  A.figImg = function (id, o) {
    o = o || {};
    const f = bilder().figuren;
    if (o.diamond && f[id + '-diamant']) return id + '-diamant';
    if (o.pose && VARIANTE[o.pose] && f[id + VARIANTE[o.pose]]) return id + VARIANTE[o.pose];
    return f[id] ? id : null;
  };
  /* Gemaltes Objekt (Münze, Notizbuch, Lok …) als Pfad oder null */
  A.obj = (name) => ((bilder().objekte || {})[name] ? BILD + 'objekte/' + name + '.png' : null);
  /* Für das CSS: auf <html> eine Klasse obj-<name> je vorhandenem Objekt (Rahmen, Reiter, Leiste) */
  /* Gemalte Oberflächen-Teile (Holz, Pause-Menü, Rätsel-Rahmen, Knöpfe, Hinweis-Karten, Plakette, Pfeil-Schild, Ausrufezeichen) */
  const UI_JPG = { 'holz-hintergrund': 1, 'raetsel-hintergrund': 1, 'pause-menue': 1 };
  A.ui = (name) => ((bilder().oberflaeche || {})[name] ? BILD + 'oberflaeche/' + name + (UI_JPG[name] ? '.jpg' : '.png') : null);
  document.addEventListener('DOMContentLoaded', () => {
    Object.keys(bilder().objekte || {}).forEach((n) => document.documentElement.classList.add('obj-' + n));
    Object.keys(bilder().oberflaeche || {}).forEach((n) => document.documentElement.classList.add('ui-' + n));
  });
  A.roomImg = (name) => (bilder().raeume[name] ? { src: BILD + 'raeume/' + name + '.jpg', w: bilder().raeume[name].w, h: bilder().raeume[name].h } : null);
  const imgTag = (src, x, y, w, h, extra) => `<image href="${src}" xlink:href="${src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet" ${extra || ''}/>`;
  A.imgTag = imgTag;
  /* Verläufe für Lok-Dampf (#<p>Puff) und Lampenschein (#<p>Glow); p = eindeutiges Kürzel pro SVG */
  A.steamDefs = (p) => `<radialGradient id="${p}Puff"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".5" stop-color="#eef1f6" stop-opacity=".65"/><stop offset=".8" stop-color="#dfe4ec" stop-opacity=".25"/><stop offset="1" stop-color="#d8dee8" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="${p}Glow"><stop offset="0" stop-color="#fff6cc" stop-opacity=".95"/><stop offset=".18" stop-color="#ffe08a" stop-opacity=".6"/><stop offset="1" stop-color="#ffc861" stop-opacity="0"/></radialGradient>`;

  /* Brustbild als <g> im Feld 120 × 140. o: { pose: 'hand' | 'grin', sil: true, diamond: true, cls } */
  A.bust = function (id, o) {
    o = o || {};
    const img = A.figImg(id, o);
    const cls = ['char', id, o.pose ? 'pose-' + o.pose : '', o.sil ? 'sil' : '', o.cls || '', img ? 'img' : ''].join(' ');
    if (img) return `<g class="${cls}">${imgTag(BILD + 'figuren/' + img + '-oben.png', 0, 0, 120, 140, o.sil ? 'filter="url(#silF)"' : '')}</g>`;
    return `<g class="${cls}">${CHARS[id](o)}</g>`;
  };
  A.place = function (id, x, y, s, o) {
    return `<g transform="translate(${x} ${y}) scale(${s || 1})">${A.bust(id, o)}</g>`;
  };
  /* Ganze, stehende Figur: x = Mitte, y = Scheitel, h = Höhe bis zu den Füssen (Raum-Koordinaten).
     Ohne gemaltes Bild: SVG-Brustbild in passender Grösse, unten ausgeblendet. */
  A.standing = function (id, x, y, h, o) {
    o = o || {};
    const img = A.figImg(id, o);
    if (img) {
      // Breite = echtes Seitenverhältnis des Bilds (aus data/bilder.js), damit der Rahmen genau um die Figur liegt
      const f = bilder().figuren[img];
      const r = f && f.w ? Math.min(0.5, f.w / f.h) : 0.5;
      return `<g class="char ${id} img">${imgTag(BILD + 'figuren/' + img + '.png', x - h * r / 2, y, h * r, h, o.sil ? 'filter="url(#silF)"' : '')}</g>`;
    }
    const s = h / 290;
    return `<g mask="url(#mFade)">${A.place(id, x - 60 * s, y, s, o)}</g>`;
  };
  /* Kopf-Ausschnitt fürs Sprechblasen-Porträt */
  A.portrait = function (id, o) {
    const img = A.figImg(id, o);
    if (img) return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><g class="char ${id} img">${imgTag(BILD + 'figuren/' + img + '-kopf.png', 0, 0, 100, 100)}</g></svg>`;
    return `<svg viewBox="10 10 100 100" xmlns="http://www.w3.org/2000/svg">${A.bust(id, o)}</svg>`;
  };
  A.full = function (id, o) {
    return `<svg viewBox="0 0 120 140" xmlns="http://www.w3.org/2000/svg">${A.bust(id, o)}</svg>`;
  };
  A.duo = function () {
    return `<svg viewBox="0 0 120 100" xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(-6 8) scale(.68)">${A.bust('melanie')}</g>
      <g transform="translate(44 8) scale(.68)">${A.bust('michael')}</g></svg>`;
  };

  /* ================= ICONS ================= */
  A.icon = {
    coin: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#e9b93c" stroke="${INK}" stroke-width="2"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#a7791c" stroke-width="1.5"/><path d="M10 9 L12 7.5 V16.5" stroke="#a7791c" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
    star: `<svg viewBox="0 0 24 24"><path d="M12 2 L14.9 8.6 L22 9.3 L16.6 14 L18.2 21 L12 17.3 L5.8 21 L7.4 14 L2 9.3 L9.1 8.6Z" fill="#f1c84a" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
    book: `<svg viewBox="0 0 28 28"><rect x="5" y="3" width="18" height="22" rx="2" fill="#b4372f" stroke="${INK}" stroke-width="2"/><rect x="8" y="3" width="15" height="22" fill="#f6ead0" stroke="${INK}" stroke-width="1.6"/><path d="M11 9 H20 M11 13 H20 M11 17 H17" stroke="#7a8db0" stroke-width="1.6"/><path d="M5 7 H8 M5 12 H8 M5 17 H8 M5 22 H8" stroke="${INK}" stroke-width="1.4"/></svg>`,
    soundOn: `<svg viewBox="0 0 28 28"><path d="M4 11 H9 L15 6 V22 L9 17 H4Z" fill="#c99a3b" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M18.5 10 Q21 14 18.5 18 M21.5 7.5 Q26 14 21.5 20.5" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
    soundOff: `<svg viewBox="0 0 28 28"><path d="M4 11 H9 L15 6 V22 L9 17 H4Z" fill="#9b8f80" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M18 10 L25 18 M25 10 L18 18" stroke="#b4372f" stroke-width="2.6" stroke-linecap="round"/></svg>`,
    menu: `<svg viewBox="0 0 28 28"><path d="M5 8 H23 M5 14 H23 M5 20 H23" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></svg>`,
    lock: `<svg viewBox="0 0 16 16"><rect x="3" y="7" width="10" height="8" rx="1.5" fill="#c99a3b" stroke="#1a120c" stroke-width="1.4"/><path d="M5 7 V5 a3 3 0 0 1 6 0 V7" fill="none" stroke="#1a120c" stroke-width="1.6"/></svg>`,
    close: `<svg viewBox="0 0 28 28"><path d="M7 7 L21 21 M21 7 L7 21" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/></svg>`,
    bulb: `<svg viewBox="0 0 24 24"><path d="M12 3 a6 6 0 0 0 -3.5 10.9 V17 H15.5 V13.9 A6 6 0 0 0 12 3Z" fill="#ffe27a" stroke="${INK}" stroke-width="1.8"/><path d="M9 19.5 H15 M10 22 H14" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    glasses: `<svg viewBox="0 0 24 24"><rect x="2" y="8" width="8.5" height="7" rx="3" fill="#e6f6fb" stroke="${INK}" stroke-width="1.6"/><rect x="13.5" y="8" width="8.5" height="7" rx="3" fill="#e6f6fb" stroke="${INK}" stroke-width="1.6"/><path d="M10.5 11 Q12 9.5 13.5 11" stroke="${INK}" stroke-width="1.6" fill="none"/></svg>`
  };

  /* Gemalte Münze / gemaltes Notizbuch statt der gezeichneten Symbole, sobald die Bilder da sind */
  const svgIcon = { coin: A.icon.coin, book: A.icon.book };
  const imgIcon = (src, vb) => `<svg viewBox="0 0 ${vb} ${vb}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${imgTag(src, 0, 0, vb, vb)}</svg>`;
  Object.defineProperty(A.icon, 'coin', { get: () => (A.obj('muenze') ? imgIcon(A.obj('muenze'), 24) : svgIcon.coin) });
  Object.defineProperty(A.icon, 'book', { get: () => (A.obj('notizbuch') ? imgIcon(A.obj('notizbuch'), 28) : svgIcon.book) });

  /* Wagen-Symbole für den Zugplan (46 × 22) */
  const wheels = `<circle cx="10" cy="19" r="2.6" fill="#222"/><circle cx="36" cy="19" r="2.6" fill="#222"/>`;
  A.wagonIcon = {
    lok: `<svg viewBox="0 0 46 22"><rect x="4" y="8" width="26" height="9" rx="4" fill="#2b2b2b" stroke="#111" stroke-width="1"/><rect x="28" y="3" width="14" height="14" rx="1" fill="#7a2232" stroke="#111" stroke-width="1"/><rect x="31" y="6" width="7" height="5" fill="#ffe08a"/><rect x="9" y="2" width="5" height="7" fill="#2b2b2b"/><circle cx="10" cy="18" r="3.4" fill="#b4372f" stroke="#111"/><circle cx="20" cy="18" r="3.4" fill="#b4372f" stroke="#111"/><circle cx="35" cy="19" r="2.6" fill="#222"/></svg>`,
    gepaeck: `<svg viewBox="0 0 46 22"><rect x="3" y="4" width="40" height="13" rx="2" fill="#6b3e22" stroke="#111"/><rect x="17" y="6" width="12" height="11" fill="#4a2a16" stroke="#111" stroke-width=".8"/><path d="M23 6 V17" stroke="#111" stroke-width=".8"/>${wheels}</svg>`,
    kueche: `<svg viewBox="0 0 46 22"><rect x="3" y="5" width="40" height="12" rx="2" fill="#1f3a6b" stroke="#111"/><rect x="31" y="1" width="4" height="5" fill="#555"/><rect x="8" y="8" width="7" height="5" fill="#ffe08a"/><rect x="19" y="8" width="7" height="5" fill="#ffe08a"/><path d="M3 15 H43" stroke="#c99a3b"/>${wheels}</svg>`,
    speise: `<svg viewBox="0 0 46 22"><rect x="3" y="4" width="40" height="13" rx="2" fill="#1f3a6b" stroke="#111"/><rect x="7" y="7" width="9" height="6" rx="1" fill="#ffe08a"/><rect x="19" y="7" width="9" height="6" rx="1" fill="#ffe08a"/><rect x="31" y="7" width="9" height="6" rx="1" fill="#ffe08a"/><path d="M3 15 H43" stroke="#c99a3b"/>${wheels}</svg>`,
    schlaf: `<svg viewBox="0 0 46 22"><rect x="3" y="4" width="40" height="13" rx="2" fill="#1f3a6b" stroke="#111"/><rect x="7" y="7" width="6" height="5" rx="1" fill="#ffe08a"/><rect x="16" y="7" width="6" height="5" rx="1" fill="#ffe08a"/><rect x="25" y="7" width="6" height="5" rx="1" fill="#ffe08a"/><rect x="34" y="7" width="6" height="5" rx="1" fill="#ffe08a"/><path d="M3 15 H43" stroke="#c99a3b"/>${wheels}</svg>`,
    aussicht: `<svg viewBox="0 0 46 22"><path d="M3 17 V9 Q3 3 12 3 H40 Q43 3 43 9 V17Z" fill="#1f3a6b" stroke="#111"/><path d="M6 10 Q7 5 13 5 H39 Q41 5 41 10Z" fill="#9fd0e8" stroke="#111" stroke-width=".8"/><path d="M3 15 H43" stroke="#c99a3b"/>${wheels}</svg>`
  };

  /* ================= SZENEN-BAUSTEINE ================= */

  /* Fenster mit Nachtlandschaft, fahrendem Wald und Schneefall */
  A.windowView = function (x, y, w, h, uid) {
    const r = A.rng(uid.length * 977 + w);
    let peaks = `M${x} ${y + h * 0.78}`;
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const px = x + (w / n) * i;
      peaks += ` L${px - w / n / 2} ${y + h * (0.42 + r() * 0.22)} L${px} ${y + h * (0.62 + r() * 0.12)}`;
    }
    peaks += ` L${x + w} ${y + h} L${x} ${y + h}Z`;
    let caps = '';
    for (let i = 0; i < n; i++) {
      const cx = x + (w / n) * (i + 0.5), cy = y + h * (0.46 + r() * 0.1);
      caps += `<path d="M${cx - 12} ${cy + 10} L${cx} ${cy - 6} L${cx + 12} ${cy + 10} L${cx + 5} ${cy + 6} L${cx} ${cy + 11} L${cx - 5} ${cy + 6}Z" fill="#dfe8f5" fill-opacity=".85"/>`;
    }
    let trees = '';
    for (let k = 0; k < 2; k++) {
      for (let tx = 0; tx < w; tx += 26) {
        const th = 26 + ((tx * 7) % 17), bx = x + tx + k * w, by = y + h;
        trees += `<path d="M${bx} ${by} L${bx + 9} ${by - th} L${bx + 18} ${by}Z" fill="#162238"/>`;
      }
    }
    let snow = '';
    const flakes = [];
    for (let i = 0; i < Math.round(w * h / 1400); i++) flakes.push([x + r() * w, r() * h, 1 + r() * 1.8]);
    for (let k = 0; k < 2; k++) flakes.forEach(([fx, fy, fr]) => { snow += `<circle cx="${fx.toFixed(1)}" cy="${(y - h + fy + k * h).toFixed(1)}" r="${fr.toFixed(1)}" fill="#fff" fill-opacity=".85"/>`; });
    return `<g>
      <clipPath id="wc-${uid}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/></clipPath>
      <g clip-path="url(#wc-${uid})">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#gNight)"/>
        <circle cx="${x + w * 0.78}" cy="${y + h * 0.22}" r="26" fill="#fff6d0" fill-opacity=".14"/>
        <circle cx="${x + w * 0.78}" cy="${y + h * 0.22}" r="13" fill="#f6efd0"/>
        <path d="${peaks}" fill="#3b4d7a"/>${caps}
        <g class="trees" style="--move:-${w}px;animation-duration:${(w / 70).toFixed(1)}s">${trees}</g>
        <g class="snow" style="--fall:${h}px;animation-duration:6s">${snow}</g>
      </g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="none" stroke="#c99a3b" stroke-width="8"/>
      <rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="13" fill="none" stroke="${INK}" stroke-width="2.4"/>
      <path d="M${x + 12} ${y + 14} L${x + 40} ${y + 10}" stroke="#fff" stroke-opacity=".25" stroke-width="5" stroke-linecap="round"/>
    </g>`;
  };

  /* Wanduhr mit Zeigern */
  A.clock = function (cx, cy, r, hh, mm) {
    let ticks = '';
    for (let i = 0; i < 12; i++) {
      const a = (i * 30) * Math.PI / 180;
      const r1 = r * (i % 3 === 0 ? 0.68 : 0.78), r2 = r * 0.88;
      ticks += `<line x1="${(cx + Math.sin(a) * r1).toFixed(1)}" y1="${(cy - Math.cos(a) * r1).toFixed(1)}" x2="${(cx + Math.sin(a) * r2).toFixed(1)}" y2="${(cy - Math.cos(a) * r2).toFixed(1)}" stroke="${INK}" stroke-width="${i % 3 === 0 ? 3 : 1.6}" stroke-linecap="round"/>`;
    }
    const ha = ((hh % 12) + mm / 60) * 30 * Math.PI / 180, ma = mm * 6 * Math.PI / 180;
    return `<g>
      <circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="#c99a3b" ${S(2.4)}/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#f8efd6" ${S(1.6)}/>
      ${ticks}
      <line x1="${cx}" y1="${cy}" x2="${(cx + Math.sin(ha) * r * 0.5).toFixed(1)}" y2="${(cy - Math.cos(ha) * r * 0.5).toFixed(1)}" stroke="${INK}" stroke-width="${Math.max(3, r / 7)}" stroke-linecap="round"/>
      <line x1="${cx}" y1="${cy}" x2="${(cx + Math.sin(ma) * r * 0.78).toFixed(1)}" y2="${(cy - Math.cos(ma) * r * 0.78).toFixed(1)}" stroke="${INK}" stroke-width="${Math.max(2, r / 11)}" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="${Math.max(2.5, r / 12)}" fill="#b4372f" ${S(1)}/>
    </g>`;
  };

  A.coinShape = (x, y, r) => {
    const m = A.obj('muenze');
    if (!m) return coinSvg(x, y, r);
    r = r || 9;
    return `<g transform="translate(${x} ${y})">${imgTag(m, -r * 1.3, -r * 1.3, r * 2.6, r * 2.6)}<path class="glint" d="M${r * 0.5} ${-r * 0.9} l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" fill="#fff"/></g>`;
  };
  const coinSvg = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r || 9}" fill="#e9b93c" ${S(2)}/><circle r="${(r || 9) * 0.62}" fill="none" stroke="#a7791c" stroke-width="1.4"/><path class="glint" d="M${(r || 9) * 0.4} ${-(r || 9) * 0.9} l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" fill="#fff"/></g>`;

  const DEFS = `<defs>
    <linearGradient id="gNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1533"/><stop offset="1" stop-color="#2d4274"/></linearGradient>
    <linearGradient id="gWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93603a"/><stop offset="1" stop-color="#6b3e22"/></linearGradient>
    <linearGradient id="gGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#356650"/><stop offset="1" stop-color="#28503e"/></linearGradient>
    <linearGradient id="gSteel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9aa3ab"/><stop offset="1" stop-color="#5e666e"/></linearGradient>
    <linearGradient id="gMirror" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d4e8ee"/><stop offset="1" stop-color="#7fa2b0"/></linearGradient>
    <radialGradient id="gGlow"><stop offset="0" stop-color="#ffe7a0" stop-opacity=".75"/><stop offset="1" stop-color="#ffe7a0" stop-opacity="0"/></radialGradient>
    <pattern id="pCarpet" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#7c1f24"/><path d="M20 4 L36 20 L20 36 L4 20Z" fill="none" stroke="#9b3a2f" stroke-width="3"/><circle cx="20" cy="20" r="3" fill="#c99a3b"/><circle cx="0" cy="0" r="2" fill="#c99a3b"/><circle cx="40" cy="40" r="2" fill="#c99a3b"/></pattern>
    <pattern id="pCarpet2" width="36" height="36" patternUnits="userSpaceOnUse"><rect width="36" height="36" fill="#5e1c2a"/><circle cx="18" cy="18" r="6" fill="none" stroke="#7d2a3a" stroke-width="3"/><circle cx="18" cy="18" r="1.8" fill="#c99a3b"/></pattern>
    <pattern id="pStripes" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#2f5a45"/><rect x="0" width="6" height="24" fill="#2a5040"/><circle cx="15" cy="12" r="1.6" fill="#c99a3b" fill-opacity=".5"/></pattern>
    <filter id="silF"><feColorMatrix type="matrix" values="0 0 0 0 .06  0 0 0 0 .04  0 0 0 0 .03  0 0 0 1 0"/></filter>
    <linearGradient id="gFade" x1="0" y1="0" x2="0" y2="1"><stop offset=".62" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
    <mask id="mFade" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#gFade)"/></mask>
  </defs>`;
  A.DEFS = DEFS;

  /* Nur die Zeiger einer Uhr (für die gemalte Wanduhr) */
  A.clockHands = function (cx, cy, r, hh, mm) {
    const ha = ((hh % 12) + mm / 60) * 30 * Math.PI / 180, ma = mm * 6 * Math.PI / 180;
    const hand = (a, len, w, c) => `<line x1="${(cx - Math.sin(a) * r * 0.12).toFixed(1)}" y1="${(cy + Math.cos(a) * r * 0.12).toFixed(1)}" x2="${(cx + Math.sin(a) * r * len).toFixed(1)}" y2="${(cy - Math.cos(a) * r * len).toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    return `<g>
      ${hand(ha, 0.52, r * 0.13 + 2, '#000')}${hand(ma, 0.8, r * 0.09 + 2, '#000')}
      ${hand(ha, 0.52, r * 0.13, '#2a1a10')}${hand(ma, 0.8, r * 0.09, '#2a1a10')}
      <circle cx="${cx}" cy="${cy}" r="${r * 0.09}" fill="#c99a3b" stroke="#2a1a10" stroke-width="2"/></g>`;
  };
  /* Wegweiser-Schild (Pfeil nach rechts), 112 × 42. Mit Bild: gemaltes Pfeil-Schild, Text mittig im Pergament.
     Die äussere Gruppe .clamp hält das Schild im sichtbaren Teil der Szene (siehe scenes.js). */
  A.signImg = (x, y, s, text, left) => {
    const src = A.ui('pfeil-schild');
    const tx = left ? 64 : 48;
    const img = left ? `<g transform="translate(112 0) scale(-1 1)">${imgTag(src, 0, 0, 112, 42, 'preserveAspectRatio="none"')}</g>` : imgTag(src, 0, 0, 112, 42, 'preserveAspectRatio="none"');
    return `<g class="clamp sign"><g transform="translate(${x} ${y}) scale(${s})" style="pointer-events:none">${img}
      <text x="${tx}" y="21.5" text-anchor="middle" dominant-baseline="central" font-family="Georgia, serif" font-weight="bold" font-size="13" fill="#3a2410">${text}</text></g></g>`;
  };
  A.signRight = (x, y, s, text) => (A.ui('pfeil-schild') ? A.signImg(x, y, s, text, false) : `<g class="clamp sign"><g transform="translate(${x} ${y}) scale(${s})" style="pointer-events:none">
      <path d="M112 22 L92 2 H0 V42 H92Z" fill="#f6ead0" ${S(2.4)}/>
      <text x="47" y="27" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-weight="bold" font-size="14" fill="${INK}">${text}</text></g></g>`);

  const lamp = (x, y) => `<g><circle cx="${x}" cy="${y + 8}" r="42" fill="url(#gGlow)"/><path d="M${x - 4} ${y - 14} H${x + 4} V${y - 2} H${x - 4}Z" fill="#c99a3b" ${S(1.6)}/><path d="M${x - 13} ${y + 12} Q${x} ${y - 6} ${x + 13} ${y + 12}Z" fill="#fff0c2" ${S(1.8)}/><path d="M${x - 15} ${y + 12} H${x + 15}" stroke="#c99a3b" stroke-width="3" stroke-linecap="round"/></g>`;

  const bottle = (x, y, h, c) => `<path d="M${x - 6} ${y} V${y - h + 14} Q${x - 6} ${y - h + 8} ${x - 2.5} ${y - h + 5} V${y - h} H${x + 2.5} V${y - h + 5} Q${x + 6} ${y - h + 8} ${x + 6} ${y - h + 14} V${y}Z" fill="${c}" ${S(1.6)}/><rect x="${x - 4.5}" y="${y - h * 0.5}" width="9" height="${h * 0.22}" fill="#f3e6c4" stroke="${INK}" stroke-width="1"/>`;

  /* ---------- Szene: Speisewagen (600 × 660) ---------- */
  A.sceneSpeisewagen = function () {
    let shelf1 = '', shelf2 = '';
    const cols = ['#2f6b3a', '#7a3a1e', '#cfe6e8', '#5b2a6e', '#b4862a', '#2f6b3a', '#8e2b3d'];
    for (let i = 0; i < 7; i++) shelf1 += bottle(412 + i * 26, 152, 40 + (i * 13) % 18, cols[i]);
    for (let i = 0; i < 6; i++) shelf2 += bottle(420 + i * 27, 227, 34 + (i * 11) % 14, cols[(i + 3) % 7]);
    return `${DEFS}
    <rect width="600" height="660" fill="url(#gWall)"/>
    <rect width="600" height="72" fill="#efdfb6"/>
    <path d="M0 0 H600 V30 Q300 8 0 30Z" fill="#f7ecd0"/>
    <path d="M0 72 H600" stroke="#c99a3b" stroke-width="6"/><path d="M0 75 H600" stroke="${INK}" stroke-width="2"/>
    <path d="M150 0 V72 M300 0 V72 M450 0 V72" stroke="#d8c493" stroke-width="3"/>
    <rect x="0" y="330" width="600" height="150" fill="#5a321b"/>
    <path d="M0 330 H600" stroke="#c99a3b" stroke-width="4"/>
    <g fill="none" stroke="#7a4a2a" stroke-width="3"><rect x="14" y="346" width="120" height="110" rx="6"/><rect x="150" y="346" width="120" height="110" rx="6"/></g>
    ${A.windowView(30, 112, 220, 186, 'sw1')}
    <path d="M14 100 C30 160 22 250 40 318 L16 318 Z" fill="#8f2430" ${S()}/>
    <path d="M266 100 C250 160 258 250 240 318 L264 318 Z" fill="#8f2430" ${S()}/>
    <path d="M10 96 H270" stroke="#c99a3b" stroke-width="7" stroke-linecap="round"/>
    <rect x="22" y="300" width="236" height="11" rx="2" fill="#4a2a16" ${S(1.8)}/>
    <rect x="280" y="122" width="90" height="348" fill="#5a3420" ${S(2.4)}/>
    <rect x="294" y="138" width="62" height="96" rx="6" fill="#22345c" ${S(2)}/>
    <path d="M302 150 L320 146" stroke="#fff" stroke-opacity=".3" stroke-width="5" stroke-linecap="round"/>
    <rect x="294" y="252" width="62" height="90" rx="4" fill="none" stroke="#7a4a2a" stroke-width="3"/>
    <rect x="294" y="356" width="62" height="96" rx="4" fill="none" stroke="#7a4a2a" stroke-width="3"/>
    <circle cx="359" cy="300" r="5" fill="#d4a937" ${S(1.4)}/>
    ${A.clock(325, 90, 26, 11, 57)}
    ${lamp(268, 160)}${lamp(386, 160)}
    <rect x="392" y="150" width="204" height="9" fill="#4a2a16" ${S(1.8)}/>
    <rect x="392" y="225" width="204" height="9" fill="#4a2a16" ${S(1.8)}/>
    ${shelf1}${shelf2}
    ${A.place('kellnerin', 438, 238, 1.05)}
    <rect x="388" y="378" width="212" height="17" fill="#3b2314" ${S(2)}/>
    <rect x="394" y="395" width="206" height="135" fill="#6b3e22" ${S(2)}/>
    <g fill="none" stroke="#8b5a33" stroke-width="3"><rect x="406" y="408" width="84" height="104" rx="5"/><rect x="502" y="408" width="84" height="104" rx="5"/></g>
    <path d="M394 518 H600" stroke="#c99a3b" stroke-width="5"/>
    <g transform="translate(556 368)">
      <circle r="9" fill="none" stroke="#c99a3b" stroke-width="3.2"/>
      <path d="M-4 6 L-9 22 M0 8 L0 25 M5 6 L11 20" stroke="#8a8f96" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M-4 6 L-9 22 M0 8 L0 25 M5 6 L11 20" stroke="#d4a937" stroke-width="1.2" stroke-linecap="round"/>
    </g>
    ${A.place('graefin', 92, 244, 1.18)}
    <path d="M206 362 L210 398 M200 362 Q206 372 212 362" stroke="${INK}" stroke-width="1.6" fill="#fff6d6" fill-opacity=".7"/>
    <path d="M249 312 L249 350" stroke="#1f4a2a" stroke-width="10" stroke-linecap="round"/>
    <path d="M249 310 L249 320" stroke="#d4a937" stroke-width="11"/>
    <path d="M232 350 L268 350 L262 398 L238 398Z" fill="url(#gSteel)" ${S(2)}/>
    <g fill="#e6f4fa" stroke="#9cc0d0" stroke-width="1"><rect x="236" y="342" width="11" height="10" rx="2"/><rect x="252" y="344" width="11" height="10" rx="2"/></g>
    <rect x="36" y="397" width="268" height="12" rx="3" fill="#fbf6ea" ${S(2)}/>
    <path d="M38 409 H302 V470 Q285 480 270 470 Q252 480 236 470 Q218 480 202 470 Q186 480 170 470 Q152 480 136 470 Q118 480 102 470 Q86 480 70 470 Q54 480 38 470Z" fill="#f4eedf" ${S(2)}/>
    ${A.place('schaffner', 266, 228, 1.0)}
    <path d="M286 364 H348 V404 H286Z" fill="#2c3e63" ${S(2)}/>
    <path d="M290 404 H316 V468 H290Z M320 404 H346 V468 H320Z" fill="#1d2a44" ${S(2)}/>
    <path d="M284 468 H318 V478 H284Z M318 468 H352 V478 H318Z" fill="#151515" ${S(1.6)}/>
    <rect x="0" y="478" width="600" height="182" fill="url(#pCarpet)"/>
    <path d="M0 478 H600" stroke="${INK}" stroke-width="3"/>
    <rect x="0" y="478" width="600" height="20" fill="#000" fill-opacity=".25"/>
    <rect x="20" y="588" width="264" height="56" fill="#160c06"/>
    <rect x="30" y="588" width="14" height="60" fill="#4a2a16" ${S(1.6)}/><rect x="258" y="588" width="14" height="60" fill="#4a2a16" ${S(1.6)}/>
    <circle cx="190" cy="626" r="2.2" fill="#ffe7a0" class="glint-static"/>
    <rect x="14" y="526" width="276" height="42" rx="14" fill="#9b2f35" ${S(2.4)}/>
    <g fill="#6e1c22"><circle cx="70" cy="546" r="3"/><circle cx="130" cy="546" r="3"/><circle cx="190" cy="546" r="3"/><circle cx="250" cy="546" r="3"/></g>
    <rect x="22" y="566" width="260" height="24" rx="4" fill="#6b3e22" ${S(2)}/>
    <path d="M30 578 H274" stroke="#8b5a33" stroke-width="2"/>`;
  };

  /* ---------- Szene: Abteil der Gräfin (600 × 660) ---------- */
  A.sceneAbteil4 = function () {
    return `${DEFS}
    <rect width="600" height="660" fill="url(#pStripes)"/>
    <rect width="600" height="44" fill="#6b3e22"/>
    <path d="M0 44 H600" stroke="#c99a3b" stroke-width="5"/>
    <rect x="0" y="330" width="600" height="230" fill="#5a3420"/>
    <path d="M0 330 H600" stroke="#c99a3b" stroke-width="5"/>
    <g fill="none" stroke="#7a4a2a" stroke-width="3"><rect x="226" y="346" width="70" height="130" rx="6"/></g>
    <ellipse cx="96" cy="172" rx="60" ry="78" fill="#c99a3b" ${S(2.4)}/>
    <ellipse cx="96" cy="172" rx="50" ry="68" fill="url(#gMirror)" ${S(1.6)}/>
    <g transform="translate(118 196) scale(-.32 .32)" opacity=".75">
      <rect x="0" y="0" width="130" height="180" fill="#6f7880" stroke="${INK}" stroke-width="5"/>
      <rect x="15" y="15" width="100" height="110" fill="#2a2e33"/>
      <g fill="#ddd"><circle cx="45" cy="150" r="5"/><circle cx="65" cy="150" r="5"/><circle cx="85" cy="150" r="5"/></g>
    </g>
    <path d="M62 128 L82 112 M68 150 L100 124" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/>
    ${A.windowView(176, 92, 236, 196, 'ab1')}
    <path d="M160 82 C176 140 168 230 186 300 L160 300Z" fill="#c99a3b" ${S(2)}/>
    <path d="M428 82 C412 140 420 230 402 300 L428 300Z" fill="#c99a3b" ${S(2)}/>
    <path d="M156 80 H432" stroke="#6b3e22" stroke-width="8" stroke-linecap="round"/>
    ${lamp(520, 66)}
    <rect x="440" y="190" width="132" height="180" rx="6" fill="url(#gSteel)" ${S(2.4)}/>
    <g fill="#4e555c"><circle cx="450" cy="200" r="2.6"/><circle cx="562" cy="200" r="2.6"/><circle cx="450" cy="360" r="2.6"/><circle cx="562" cy="360" r="2.6"/></g>
    <rect x="456" y="206" width="100" height="114" rx="4" fill="#25292e" ${S(2)}/>
    <ellipse cx="506" cy="300" rx="38" ry="12" fill="#8e1f2c" ${S(1.8)}/>
    <ellipse cx="506" cy="297" rx="12" ry="4" fill="#6e1522"/>
    <rect x="482" y="330" width="48" height="34" rx="3" fill="#3b4148" ${S(1.6)}/>
    <g fill="#d8dde2">${[0, 1, 2].map((c) => [0, 1, 2].map((rr) => `<rect x="${487 + c * 14}" y="${334 + rr * 9}" width="10" height="6" rx="1"/>`).join('')).join('')}</g>
    <path d="M572 192 L600 178 L600 384 L572 368Z" fill="#8a939b" ${S(2.2)}/>
    <circle cx="590" cy="280" r="7" fill="#c9ced3" ${S(1.6)}/>
    <rect x="0" y="378" width="218" height="74" rx="10" fill="#2e6b4f" ${S(2.4)}/>
    <path d="M10 398 H208 M10 420 H208" stroke="#255a42" stroke-width="2"/>
    <rect x="18" y="350" width="96" height="40" rx="18" fill="#fbf8f0" ${S(2.2)}/>
    <path d="M40 362 Q66 372 92 362" stroke="#d8d2c4" stroke-width="2" fill="none"/>
    <rect x="0" y="452" width="218" height="34" fill="#5a3420" ${S(2)}/>
    <rect x="10" y="486" width="16" height="74" fill="#4a2a16"/><rect x="190" y="486" width="16" height="74" fill="#4a2a16"/>
    <path d="M140 380 L208 380 L208 452 L172 452 Q150 420 140 380Z" fill="#7a2a3a" ${S(2)}/>
    <ellipse cx="350" cy="440" rx="54" ry="12" fill="#6b3e22" ${S(2.2)}/>
    <rect x="345" y="452" width="10" height="90" fill="#4a2a16" ${S(1.6)}/>
    <ellipse cx="350" cy="546" rx="34" ry="8" fill="#4a2a16" ${S(1.6)}/>
    <ellipse cx="334" cy="432" rx="18" ry="4.5" fill="#fbf8f0" ${S(1.4)}/>
    <path d="M323 418 H345 L342 431 Q334 435 326 431Z" fill="#fbf8f0" ${S(1.6)}/>
    <path d="M345 421 Q352 423 345 428" fill="none" stroke="${INK}" stroke-width="1.6"/>
    <path d="M328 412 Q330 406 328 400 M336 412 Q338 405 336 398" stroke="#fff" stroke-opacity=".6" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="M362 432 C360 414 384 410 386 432Z" fill="#fbf8f0" ${S(1.6)}/>
    <path d="M386 422 Q394 418 396 410" fill="none" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="374" cy="410" r="3" fill="#c99a3b"/>
    <rect x="504" y="386" width="96" height="216" fill="#7a5532" ${S(2.4)}/>
    <rect x="512" y="394" width="88" height="208" fill="#9b7448"/>
    ${A.place('juwelier', 484, 404, 1.0)}
    <path d="M504 544 H590 V602 H504Z" fill="#22201f" ${S(2)}/>
    <path d="M500 380 H600" stroke="#4a2a16" stroke-width="8"/>
    <path d="M240 504 L294 504 L286 572 L248 572Z" fill="#b8864a" ${S(2.2)}/>
    <path d="M244 520 H290 M246 538 H288 M247 556 H287" stroke="#8a5e2c" stroke-width="2"/>
    <circle cx="258" cy="500" r="9" fill="#fbf8f0" ${S(1.6)}/><circle cx="276" cy="498" r="8" fill="#f3ecd8" ${S(1.6)}/>
    <rect x="0" y="560" width="600" height="100" fill="url(#pCarpet2)"/>
    <path d="M0 560 H600" stroke="${INK}" stroke-width="3"/>
    <g transform="translate(10 596)">
      <path d="M0 22 L20 2 H112 V42 H20Z" fill="#f6ead0" ${S(2.4)}/>
      <text x="64" y="27" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-weight="bold" font-size="14" fill="${INK}">Speisewagen</text>
    </g>`;
  };

  /* Decke für hohe Bildschirme (Hochformat): wird oberhalb von y=0 gezeichnet */
  const chandelier = (x) => `<g>
    <path d="M${x} -400 V-120" stroke="#8a6a1e" stroke-width="3"/>
    <circle cx="${x}" cy="-60" r="70" fill="url(#gGlow)"/>
    <path d="M${x - 46} -88 Q${x} -60 ${x + 46} -88" fill="none" stroke="#c99a3b" stroke-width="5"/>
    <path d="M${x} -120 V-70" stroke="#c99a3b" stroke-width="6"/>
    ${[-46, -16, 16, 46].map((d) => `<path d="M${x + d - 8} -86 Q${x + d} -102 ${x + d + 8} -86Z" fill="#fff0c2" ${S(1.6)}/>`).join('')}
    <circle cx="${x}" cy="-66" r="7" fill="#c99a3b" ${S(1.6)}/></g>`;
  A.ceilingSpeisewagen = () => `
    <path d="M150 -900 V0 M300 -900 V0 M450 -900 V0" stroke="#d8c493" stroke-width="3"/>
    <path d="M-200 -160 H800" stroke="#d8c493" stroke-width="3"/>
    ${chandelier(150)}${chandelier(450)}
    <rect x="-200" y="-14" width="1000" height="14" fill="#e3cf9f"/>`;
  A.ceilingAbteil = () => `
    <path d="M-200 -30 H800" stroke="#4a2a16" stroke-width="4"/>
    <path d="M0 -900 V0 M200 -900 V0 M400 -900 V0" stroke="#5a3420" stroke-width="5"/>
    <rect x="20" y="-150" width="560" height="10" rx="4" fill="#c99a3b" ${S(2)}/>
    <path d="M40 -140 L40 -110 M300 -140 V-110 M560 -140 V-110" stroke="#c99a3b" stroke-width="5"/>
    <path d="M30 -110 H570" stroke="#c99a3b" stroke-width="4"/>
    <path d="M40 -120 Q60 -132 80 -120 Q100 -132 120 -120 Q140 -132 160 -120 Q180 -132 200 -120 Q220 -132 240 -120 Q260 -132 280 -120 Q300 -132 320 -120 Q340 -132 360 -120 Q380 -132 400 -120 Q420 -132 440 -120 Q460 -132 480 -120 Q500 -132 520 -120 Q540 -132 560 -120" fill="none" stroke="#a88a3a" stroke-width="2"/>
    <rect x="70" y="-232" width="190" height="82" rx="8" fill="#7a2232" ${S(2.4)}/>
    <path d="M70 -200 H260" stroke="#c99a3b" stroke-width="4"/><rect x="146" y="-246" width="40" height="16" rx="5" fill="none" ${S(3)}/>
    <ellipse cx="400" cy="-152" rx="70" ry="10" fill="#4e3d6e" ${S(2)}/>
    <path d="M330 -152 V-212 Q400 -226 470 -212 V-152" fill="#5b4a80" ${S(2.2)}/>
    <ellipse cx="400" cy="-212" rx="70" ry="12" fill="#6d5c94" ${S(2)}/>
    <path d="M336 -180 Q400 -190 464 -180" stroke="#f1d27a" stroke-width="4" fill="none"/>`;

  /* ================= RÄTSEL-GRAFIKEN ================= */

  /* R02: Tresor vorher/nachher (300 × 220) */
  A.safeCompare = function (after) {
    const pic = `<g transform="${after ? 'rotate(10 55 52)' : ''}">
      <rect x="30" y="30" width="50" height="44" fill="#c99a3b" ${S(1.8)}/>
      <rect x="35" y="35" width="40" height="34" fill="#9fc7de"/>
      <path d="M35 69 L48 48 L56 58 L63 46 L75 69Z" fill="#5a6f96"/>
      <path d="M45 53 L48 48 L51 53Z M60 51 L63 46 L66 51Z" fill="#fff"/>
    </g>`;
    const vase = after
      ? `<g transform="rotate(-82 262 150)"><path d="M253 150 Q248 132 256 122 H268 Q276 132 271 150Z" fill="#3b6fb0" ${S(1.6)}/></g>
         <path d="M240 147 L230 140 M244 146 L236 133 M238 150 L226 152" stroke="#3f7a4f" stroke-width="2"/>
         <circle cx="229" cy="139" r="4" fill="#d23b2b"/><circle cx="235" cy="132" r="4" fill="#f2c531"/><circle cx="225" cy="152" r="4" fill="#d23b2b"/>`
      : `<path d="M253 150 Q248 132 256 122 H268 Q276 132 271 150Z" fill="#3b6fb0" ${S(1.6)}/>
         <path d="M258 122 L252 100 M262 122 L263 94 M266 122 L274 102" stroke="#3f7a4f" stroke-width="2"/>
         <circle cx="252" cy="99" r="5" fill="#d23b2b" ${S(1)}/><circle cx="263" cy="92" r="5" fill="#f2c531" ${S(1)}/><circle cx="275" cy="100" r="5" fill="#d23b2b" ${S(1)}/>`;
    return `<svg viewBox="0 0 300 220" xmlns="http://www.w3.org/2000/svg">${DEFS}
      <rect width="300" height="220" fill="url(#pStripes)"/>
      <rect y="180" width="300" height="40" fill="url(#pCarpet2)"/><path d="M0 180 H300" stroke="${INK}" stroke-width="2"/>
      ${pic}
      <rect x="26" y="130" width="60" height="6" fill="#6b3e22" ${S(1.4)}/>
      ${after ? `<path d="M47 117 H63 L61 129 Q55 132 49 129Z" fill="#fbf8f0" ${S(1.4)}/><path d="M63 120 Q68 122 63 126" fill="none" stroke="${INK}" stroke-width="1.4"/>` : ''}
      <rect x="105" y="50" width="100" height="120" rx="4" fill="url(#gSteel)" ${S(2)}/>
      <rect x="117" y="62" width="76" height="78" rx="3" fill="#25292e" ${S(1.6)}/>
      <ellipse cx="155" cy="126" rx="27" ry="8" fill="#8e1f2c" ${S(1.4)}/>
      ${after ? '' : `<path d="M155 100 L164 109 L155 122 L146 109Z" fill="#d6f3ff" stroke="#4c93bd" stroke-width="1.6" stroke-linejoin="round"/><path d="M146 109 H164" stroke="#7fbfe0" stroke-width="1"/><path d="M168 98 l1.4 3.5 3.5 1.4 -3.5 1.4 -1.4 3.5 -1.4 -3.5 -3.5 -1.4 3.5 -1.4Z" fill="#fff"/>`}
      <g fill="#d8dde2"><rect x="137" y="148" width="8" height="5" rx="1"/><rect x="151" y="148" width="8" height="5" rx="1"/><rect x="165" y="148" width="8" height="5" rx="1"/><rect x="137" y="157" width="8" height="5" rx="1"/><rect x="151" y="157" width="8" height="5" rx="1"/><rect x="165" y="157" width="8" height="5" rx="1"/></g>
      <path d="M205 52 L228 44 L228 176 L205 168Z" fill="#8a939b" ${S(1.8)}/>
      <rect x="236" y="150" width="60" height="6" fill="#6b3e22" ${S(1.4)}/>
      ${vase}
      ${after ? `<path d="M168 204 C166 196 172 192 178 194 L182 188 L186 190 L184 196 L190 192 L193 195 L188 200 L194 200 L194 204 L186 206 C182 210 172 210 168 204Z" fill="#5b2a6e" ${S(1.4)}/>` : ''}
    </svg>`;
  };

  /* R04: Unter der Sitzbank (500 × 420) */
  A.underBench = function () {
    const r = A.rng(4242);
    let dust = '';
    for (let i = 0; i < 26; i++) {
      const x = 20 + r() * 460, y = 60 + r() * 340;
      dust += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(6 + r() * 12).toFixed(1)}" ry="${(3 + r() * 6).toFixed(1)}" fill="#8b7f72" fill-opacity="${(0.25 + r() * 0.3).toFixed(2)}"/>`;
    }
    let crumbs = '';
    for (let i = 0; i < 40; i++) crumbs += `<circle cx="${(10 + r() * 480).toFixed(0)}" cy="${(40 + r() * 370).toFixed(0)}" r="${(1 + r() * 2).toFixed(1)}" fill="#c9a77a" fill-opacity=".6"/>`;
    return `<svg viewBox="0 0 500 420" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="gTorch" cx="50%" cy="55%" r="65%"><stop offset="0" stop-color="#7a5a3a"/><stop offset=".7" stop-color="#3a2416"/><stop offset="1" stop-color="#1a0f08"/></radialGradient>
        <pattern id="pBoard" width="500" height="42" patternUnits="userSpaceOnUse"><path d="M0 41 H500" stroke="#000" stroke-opacity=".25" stroke-width="2"/></pattern>
      </defs>
      <rect width="500" height="420" fill="url(#gTorch)"/>
      <rect width="500" height="420" fill="url(#pBoard)"/>
      <rect width="500" height="38" fill="#2a160b"/><path d="M0 38 H500" stroke="#000" stroke-width="3"/>
      <rect x="22" y="0" width="26" height="420" fill="#4a2a16" stroke="#1a0f08" stroke-width="2"/>
      <rect x="452" y="0" width="26" height="420" fill="#4a2a16" stroke="#1a0f08" stroke-width="2"/>
      <rect x="238" y="0" width="22" height="200" fill="#3b2314" stroke="#1a0f08" stroke-width="2"/>
      <ellipse cx="249" cy="202" rx="26" ry="7" fill="#2a160b"/>
      ${dust}${crumbs}
      <path d="M60 280 C90 270 110 300 150 290 C190 280 200 310 230 300" fill="none" stroke="#b8a68a" stroke-width="2" stroke-opacity=".7"/>
      <g transform="translate(262 372)"><circle r="9" fill="#c63a2e" stroke="#1a0f08" stroke-width="1.5"/><circle r="5" fill="none" stroke="#8a2a20" stroke-width="1.4"/></g>
      <g transform="translate(64 118) rotate(30)"><ellipse rx="9" ry="5" fill="#c9a06a" stroke="#1a0f08" stroke-width="1.2"/><path d="M-2 -5 Q0 0 -2 5" stroke="#8a6a3a" fill="none"/></g>
      <rect x="300" y="250" width="30" height="20" rx="2" fill="#e8e0cc" fill-opacity=".7" transform="rotate(-14 315 260)"/>
      <!-- gesuchte Gegenstände -->
      ${A.coinShape(90, 330, 9)}
      <g transform="translate(210 250) rotate(22)"><rect x="-12" y="-7" width="24" height="14" rx="3" fill="#c8935a" stroke="#1a0f08" stroke-width="1.5"/><ellipse cx="12" cy="0" rx="3" ry="7" fill="#a8733a" stroke="#1a0f08" stroke-width="1.2"/><g fill="#8a5e2c"><circle cx="-5" cy="-2" r="1"/><circle cx="2" cy="3" r="1"/><circle cx="-1" cy="-3" r="1"/></g></g>
      <g transform="translate(330 340) rotate(-35)"><path d="M-15 -2 H13 Q16 0 13 2 H-15 M-15 -2 H11 L7 -5 L3 -2 L-1 -5 L-5 -2" fill="none" stroke="#111" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>
      <g transform="translate(420 220) rotate(-18)"><rect x="-16" y="-1.8" width="30" height="3.6" rx="1" fill="#e6c88a" stroke="#1a0f08" stroke-width=".8"/><ellipse cx="15" cy="0" rx="4" ry="3.2" fill="#c63a2e" stroke="#1a0f08" stroke-width="1"/></g>
      <g transform="translate(140 170)"><ellipse rx="13" ry="8.5" fill="none" stroke="#1a0f08" stroke-width="7"/><ellipse rx="13" ry="8.5" fill="none" stroke="#c9ced3" stroke-width="4.5"/></g>
      <g transform="translate(380 110)"><circle r="9.5" fill="#d4a937" stroke="#1a0f08" stroke-width="1.6"/><circle r="5" fill="none" stroke="#8a6a1e" stroke-width="1.3"/><path d="M-8 -3 Q-12 -6 -14 -2 M8 -3 Q12 -6 14 -2" stroke="#8a6a1e" stroke-width="1.4" fill="none"/><circle cx="-1.5" cy="0" r="1" fill="#1a0f08"/><circle cx="1.5" cy="0" r="1" fill="#1a0f08"/></g>
    </svg>`;
  };

  /* R05: Schlüssel und Türen */
  A.key = function (long, brass) {
    const len = long ? 58 : 34;
    const c = brass ? '#d4a937' : '#6c7178', d = brass ? '#8a6a1e' : '#3c4046';
    return `<svg viewBox="0 0 100 50" xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(${long ? 4 : 16} 0)">
        <circle cx="16" cy="25" r="12" fill="${c}" stroke="${d}" stroke-width="2.4"/><circle cx="16" cy="25" r="5" fill="#fffaf0" stroke="${d}" stroke-width="1.6"/>
        <rect x="27" y="22" width="${len}" height="6" rx="2" fill="${c}" stroke="${d}" stroke-width="1.8"/>
        <path d="M${27 + len - 14} 28 V36 H${27 + len - 9} V31 H${27 + len - 5} V38 H${27 + len} V28" fill="${c}" stroke="${d}" stroke-width="1.6" stroke-linejoin="round"/>
      </g></svg>`;
  };
  A.doorIcon = function (kind) {
    const icons = {
      kueche: `<path d="M18 22 H42 V34 Q42 38 38 38 H22 Q18 38 18 34Z" fill="#9aa3ab" ${S(1.6)}/><path d="M14 22 H46" ${S(2)}/><path d="M26 18 Q28 12 26 8 M34 18 Q36 12 34 8" stroke="#fff" stroke-width="1.8" fill="none"/>`,
      schlaf: `<rect x="12" y="24" width="36" height="10" rx="2" fill="#2e6b4f" ${S(1.6)}/><rect x="14" y="18" width="12" height="7" rx="3" fill="#fff" ${S(1.4)}/><path d="M12 34 V38 M48 34 V38" ${S(2)}/><path d="M38 10 a5 5 0 1 0 5 7 a4 4 0 0 1 -5 -7Z" fill="#f1d27a"/>`,
      gepaeck: `<rect x="16" y="16" width="28" height="20" rx="3" fill="#8b5a33" ${S(1.6)}/><path d="M25 16 V12 H35 V16" fill="none" ${S(1.8)}/><path d="M16 26 H44" stroke="#c99a3b" stroke-width="2"/>`,
      aussicht: `<rect x="12" y="10" width="36" height="26" rx="4" fill="#9fd0e8" ${S(1.6)}/><path d="M12 32 L24 18 L32 26 L38 20 L48 32" fill="#5a6f96" stroke="none"/><path d="M21.5 21 L24 18 L26.5 21Z" fill="#fff"/>`
    };
    return `<svg viewBox="0 0 60 44" xmlns="http://www.w3.org/2000/svg">${icons[kind]}</svg>`;
  };
  A.compartmentDoor = function (n) {
    return `<svg viewBox="0 0 60 44" xmlns="http://www.w3.org/2000/svg"><rect x="16" y="2" width="28" height="40" rx="3" fill="#5a3420" ${S(1.6)}/><circle cx="30" cy="16" r="9" fill="#f6ead0" stroke="#c99a3b" stroke-width="2"/><text x="30" y="20.5" text-anchor="middle" font-family="Georgia" font-weight="bold" font-size="13" fill="${INK}">${n}</text><circle cx="40" cy="30" r="2" fill="#d4a937"/></svg>`;
  };
})();
