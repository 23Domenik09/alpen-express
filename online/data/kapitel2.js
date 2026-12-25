/* Alpen-Express – Kapitel 2 „Schlaflos im Schlafwagen“
   Inhalt (Dialoge, Rätsel, Hinweise) getrennt vom Code. */

/* Kapitel beenden, wenn alle Rätsel gelöst sind (für Kapitel mit freier Reihenfolge) */
AE.DATA.finishIfDone = async function (G, n) {
  const ch = AE.DATA.chapters[n];
  if (AE.state.chapterDone[n] || !ch.puzzles.every((id) => AE.solved(id))) return;
  if (ch.outro) await G.say(ch.outro);
  await G.chapterEnd(n);
};

/* ================= KAPITEL ================= */
AE.DATA.chapters[2] = {
  nr: 2,
  title: 'Schlaflos im Schlafwagen',
  puzzles: ['R06', 'R07', 'R08', 'R09', 'R10', 'R11'],
  startScene: 'gang',
  wagons: {
    speise: { scene: 'speisewagen', open: () => true },
    schlaf: { scene: 'gang', open: () => true }
  },
  lockedText: 'Dieser Wagen ist noch verschlossen. Erst nehmen wir uns den Schlafwagen vor.',
  intro: [
    ['melanie', 'Der Schlafwagen. Vier Abteile, ein Gang, und irgendwo eine Spur.'],
    ['michael', 'Der Schaffner hat hier um elf Uhr Lavendelpulver auf den Teppich gestreut. Riecht wie bei meiner Grossmutter im Kleiderschrank.'],
    ['melanie', 'Lavendelpulver … Das ist besser als jeder Fingerabdruck. Schauen wir uns zuerst den Teppich an.'],
    ['michael', 'Tipp: Die Türen rechts führen in die Abteile 1 bis 4. Abteil 1 ist das vorderste.']
  ],
  objective: function () {
    const list = [];
    if (!AE.solved('R07')) list.push('Untersuche den Teppich im Gang.');
    if (!AE.solved('R06')) list.push('Besuche den Juwelier in Abteil 3.');
    if (!AE.solved('R08')) list.push('Sieh dich in Abteil 1 beim Fremden um.');
    if (!AE.solved('R10')) list.push('In Abteil 4 liegt die Handtasche der Gräfin.');
    if (!AE.solved('R11')) list.push('Im Papierkorb in Abteil 4 steckt ein zerrissener Brief.');
    if (list.length) return list;
    if (!AE.solved('R09')) return ['Stell den Schaffner im Gang zur Rede.'];
    return ['Kapitel 2 ist gelöst!'];
  },
  outro: [],

  /* Ergänzungen in Szenen aus Kapitel 1 */
  scenes: {
    speisewagen: {
      hotspots: [
        { id: 'tuer', tap: async (G) => G.goto('gang') },
        { id: 'schaffner', hide: () => AE.state.chapter < 4 }
      ],
      chars: [{ id: 'schaffner', hide: true }]
    },
    abteil4: {
      overlay: () => AE.solved('R10') ? '' : AE.Art.handbag(470, 690, 1.7),
      svgOverlay: () => AE.solved('R10') ? '' : AE.Art.handbag(150, 420, 0.8),
      chars: [{ id: 'juwelier', hide: true }],
      hotspots: [
        { id: 'juwelier', hide: () => true },
        { id: 'zurueck', tap: async (G) => G.goto('gang') },
        {
          id: 'tasche', img: [470, 680, 175, 120], x: 150, y: 410, w: 90, h: 70,
          hide: () => AE.solved('R10'),
          mark: () => !AE.solved('R10'),
          tap: async (G) => {
            await G.say([
              ['melanie', 'Die Handtasche der Gräfin. Sie hat sie in der Eile liegen lassen.'],
              ['michael', 'Darin liegt ein Dokument … in Streifen geschnitten. Wer schneidet denn Papier in Quadrate?'],
              ['melanie', 'Jemand, der etwas loswerden wollte und dann keine Zeit mehr hatte. Setzen wir es zusammen.']
            ]);
            G.puzzle('R10');
          }
        },
        {
          id: 'korb',
          mark: () => !AE.solved('R11'),
          tap: async (G) => {
            if (G.once('korb_coin')) G.coin('c_ab_korb_bonus', 268, 500);
            if (AE.solved('R11')) {
              await G.say([['melanie', 'Der Papierkorb ist jetzt leer. Den Brief haben wir.']]);
              return;
            }
            await G.say([
              ['michael', 'Zerrissenes Papier mit Goldrand. Sogar der Abfall der Gräfin ist vornehm.'],
              ['melanie', 'Sechs Schnipsel. Einige liegen verdreht. Versuchen wir es.']
            ]);
            G.puzzle('R11');
          }
        }
      ]
    }
  }
};

/* ================= SZENEN ================= */
/* Schlafwagen-Gang (gemaltes Bild vorhanden) */
AE.DATA.scenes.gang = {
  wagon: 'schlaf',
  title: 'Schlafwagen · Gang',
  svgChars: true,
  art: () => AE.Art.room({
    props: [
      ['window', [140, 80, 280, 560]],
      ['door', [1190, 110, 190, 420], { label: '1' }], ['door', [1062, 150, 120, 600], { label: '2' }],
      ['door', [960, 190, 95, 480], { label: '3' }], ['door', [896, 230, 62, 350], { label: '4' }],
      ['door', [775, 265, 75, 170]], ['table', [1180, 620, 356, 380]]
    ],
    floor: '#7c1f24',
    extra: () => AE.Art.signLeft(6, 590, 1, 'Speisewagen')
  }),
  ext: { top: '#efdfb6', bottom: '#7c1f24' },
  bild: {
    name: 'schlafwagen-gang',
    focusX: 900,
    overlay: () => AE.Art.signLeft(24, 900, 1.6, 'Speisewagen'),
    chars: [
      { id: 'schaffner', x: 640, y: 330, h: 600, show: () => AE.state.chapter === 2 }
    ],
    coins: { c_g_tablett: [1235, 700], c_g_teppich: [700, 980], c_g_lampe: [578, 205] },
    spots: {
      teppich: [470, 600, 700, 424],
      fenster: [120, 60, 310, 640],
      ende: [775, 265, 75, 170],
      tuer4: [896, 230, 62, 350],
      tuer3: [960, 190, 95, 480],
      tuer2: [1062, 150, 120, 600],
      tuer1: [1190, 110, 190, 420],
      wagen: [1180, 510, 356, 500],
      schaffner: [530, 330, 220, 600],
      zurueck: [0, 870, 330, 154]
    }
  },
  coins: [],
  onEnter: async (G) => {
    if (G.once('visit_gang')) {
      await G.say([['michael', 'Der Gang ist ganz schön lang. Und der Teppich ist voller Spuren.']]);
    }
  },
  hotspots: [
    {
      id: 'teppich',
      mark: () => !AE.solved('R07'),
      tap: async (G) => {
        if (AE.solved('R07')) {
          await G.say([['melanie', 'Die Strumpfspur führt vom Speisewagen-Ende bis zu Abteil 4 und wieder zurück.']]);
          return;
        }
        await G.say([
          ['schaffner', 'Ich habe um 23:00 Uhr frisches Lavendelpulver gestreut. Das saugt man erst am Morgen weg.'],
          ['melanie', 'Dann sieht man hier jeden Schritt seit elf Uhr. Michael, deine Turnschuhe kenne ich ja schon.'],
          ['michael', 'Grösse 45, bestes Profil im ganzen Zug.']
        ]);
        G.puzzle('R07');
      }
    },
    {
      id: 'fenster',
      tap: async (G) => {
        await G.say([['michael', 'Vollmond über dem Schnee. Schön. Wäre da nicht ein Dieb an Bord, würde ich glatt ein Gedicht schreiben.']]);
      }
    },
    {
      id: 'ende',
      tap: async (G) => {
        if (AE.state.chapter >= 5) { G.goto('aussicht'); return; }
        await G.say([
          ['melanie', 'Dahinter liegt der Aussichtswagen.'],
          ['schaffner', 'Die Tür ist abgeschlossen. Und während des Stromausfalls war sie das auch, das garantiere ich!'],
          ['michael', 'Sagt der Mann, der seinen Schlüsselbund auf der Bar vergisst.']
        ]);
      }
    },
    { id: 'tuer1', tap: async (G) => G.goto('abteil1') },
    {
      id: 'tuer2',
      tap: async (G) => {
        if (G.once('tuer2_coin')) {
          await G.say([
            ['michael', 'Unser Abteil! Moment … ich hab da noch was.'],
            ['michael', 'Eine Münze aus meiner Snack-Kasse. Für den Notfall.']
          ]);
          AE.addCoins(1);
          AE.Audio.sfx('coin');
          AE.toast('+1 Münze', 1000);
        } else {
          await G.say([['melanie', 'Unser Abteil. Schlafen können wir später.']]);
        }
      }
    },
    { id: 'tuer3', tap: async (G) => G.goto('abteil3') },
    { id: 'tuer4', tap: async (G) => G.goto('abteil4') },
    {
      id: 'wagen',
      tap: async (G) => {
        await G.say([
          ['michael', 'Der Teewagen. Silberkanne, Tassen mit Goldrand. Damit bringt das Personal abends den Tee in die Abteile.'],
          ['melanie', 'Die Tasse im Abteil der Gräfin hat denselben Goldrand.']
        ]);
      }
    },
    {
      id: 'schaffner',
      mark: () => ['R06', 'R07', 'R08', 'R10', 'R11'].every((id) => AE.solved(id)) && !AE.solved('R09'),
      hide: () => AE.state.chapter !== 2,
      tap: async (G) => {
        if (AE.solved('R09')) {
          await G.say([['schaffner', 'Ja, ja, ich war im Gepäckwagen. Aber gestohlen habe ich nichts! Ich habe … nur kurz die Augen zugemacht.']]);
          return;
        }
        if (!['R06', 'R07', 'R08', 'R10', 'R11'].every((id) => AE.solved(id))) {
          await G.say([
            ['schaffner', 'Ich stand hier, die ganze Zeit. Auf meinem Posten. Wie immer.'],
            ['melanie', 'Das hören wir uns später noch genauer an, Herr Wäfler.']
          ]);
          return;
        }
        await G.say([
          ['melanie', 'Wir haben alle drei gefragt. Und genau einer von ihnen sagt nicht die Wahrheit.'],
          ['juwelier', 'Der Schaffner lügt! Ich habe ihn im Gang nicht gesehen, und ich hatte die Tür einen Spalt offen!'],
          ['schaffner', 'Unsinn! Ich war die ganze Zeit auf meinem Posten im Gang!'],
          ['fremder', '(schreibt auf einen Zettel) „Der Juwelier sagt die Wahrheit.“'],
          ['michael', 'Drei Aussagen, ein Lügner. Das ist wie Kartenspielen mit meinem Onkel.']
        ]);
        G.puzzle('R09');
      }
    },
    { id: 'zurueck', tap: async (G) => G.goto('speisewagen') }
  ]
};

/* Abteil 3: Juwelier (noch kein gemaltes Bild: Ersatz-Zeichnung) */
AE.DATA.scenes.abteil3 = {
  wagon: 'schlaf',
  title: 'Schlafwagen · Abteil 3',
  svgChars: true,
  art: () => AE.Art.room({
    props: [
      ['window', [470, 160, 400, 320]], ['bed', [0, 560, 640, 464]], ['table', [700, 540, 270, 200]],
      ['suitcase', [900, 700, 330, 250], { color: '#4b2c19' }], ['door', [1350, 140, 186, 700]]
    ],
    extra: () => AE.Art.signRight(470, 600, 1, 'Gang')
  }),
  ext: { top: '#efdfb6', bottom: '#5e1c2a' },
  bild: {
    name: 'abteil3',
    focusX: 1000,
    overlay: () => AE.Art.signRight(1352, 860, 1.6, 'Gang'),
    chars: [{ id: 'juwelier', x: 1180, y: 280, h: 690 }],
    coins: { c_a3_kissen: [250, 610], c_a3_lampe: [372, 372] },
    spots: {
      bett: [0, 430, 555, 594],
      fenster: [565, 160, 350, 330],
      tisch: [555, 495, 485, 205],
      koffer: [150, 0, 265, 165],
      juwelier: [1065, 280, 230, 690],
      zurueck: [1305, 100, 231, 924]
    }
  },
  coins: [],
  onEnter: async (G) => {
    if (G.once('visit_abteil3')) {
      await G.say([
        ['juwelier', 'Was wollen Sie denn schon wieder? Ich habe nichts zu verbergen!'],
        ['michael', 'Das ist schon das dritte Mal, dass er das sagt.']
      ]);
    }
  },
  hotspots: [
    {
      id: 'koffer',
      mark: () => !AE.solved('R06'),
      tap: async (G) => {
        if (AE.solved('R06')) {
          await G.say([['melanie', 'Die Glaskopie liegt noch im Koffer. Perfekt geschliffen. Wer hat die bestellt?']]);
          return;
        }
        await G.say([
          ['melanie', 'Herr Sandoz, öffnen Sie bitte Ihren Koffer.'],
          ['juwelier', 'Ich … ich habe den Code vergessen! Wirklich! Ich weiss nur noch, dass er drei Stellen hat.'],
          ['juwelier', 'Die Quersumme ist 16, die erste Ziffer ist doppelt so gross wie die letzte, und die mittlere ist um eins grösser als die erste.'],
          ['michael', 'Für einen, der den Code vergessen hat, weiss er ziemlich viel darüber.']
        ]);
        G.puzzle('R06');
      }
    },
    {
      id: 'juwelier',
      tap: async (G) => {
        if (AE.solved('R21')) {
          await G.say([['juwelier', 'Ich habe nur meine Arbeit gemacht. Eine Kopie ist kein Verbrechen, solange niemand sie als echt verkauft!']]);
        } else if (AE.solved('R06')) {
          await G.say([
            ['juwelier', 'Ja, die Kopie ist von mir. Aber ich darf nicht sagen, für wen. Berufsgeheimnis!'],
            ['melanie', 'Dann finden wir es eben selbst heraus.']
          ]);
        } else {
          await G.say([['juwelier', 'Ich war die ganze Zeit hier, allein. Ich habe … gelesen. Im Dunkeln. Ähm.']]);
        }
      }
    },
    {
      id: 'tisch',
      tap: async (G) => {
        await G.say([
          ['melanie', 'Lupen, Pinzetten, ein Messgerät für Edelsteine. Ein Juwelier reist nie ohne Werkzeug.'],
          ['michael', 'Ich reise nie ohne Snacks. Jeder hat seine Prioritäten.']
        ]);
      }
    },
    { id: 'fenster', tap: async (G) => G.say([['michael', 'Die Wand zu Abteil 4 ist dünn. Man hört bestimmt jedes Klicken am Tresor.']]) },
    { id: 'bett', tap: async (G) => G.say([['melanie', 'Das Bett ist zerwühlt. Er hat sich hingelegt, aber geschlafen hat er kaum.']]) },
    { id: 'zurueck', tap: async (G) => G.goto('gang') }
  ]
};

/* Abteil 1: der Fremde (noch kein gemaltes Bild: Ersatz-Zeichnung) */
AE.DATA.scenes.abteil1 = {
  wagon: 'schlaf',
  title: 'Schlafwagen · Abteil 1',
  svgChars: true,
  art: () => AE.Art.room({
    wall: '#4a3a30',
    props: [
      ['window', [470, 160, 400, 320]], ['bed', [0, 560, 640, 464]], ['coat', [960, 220, 170, 360]],
      ['paper', [740, 860, 170, 120]], ['door', [1350, 140, 186, 700]]
    ],
    extra: () => AE.Art.signRight(470, 600, 1, 'Gang')
  }),
  ext: { top: '#efdfb6', bottom: '#5e1c2a' },
  bild: {
    name: 'abteil1',
    focusX: 1080,
    // Schild zum Gang und (bis R08 gelöst ist) der zerknüllte Zettel am Koffer unter dem Bett
    overlay: () => (AE.solved('R08') ? '' : `<g transform="translate(700 895) rotate(-8)">
        <path d="M-58 -26 L-14 -36 L28 -29 L60 -22 L51 8 L57 28 L6 36 L-41 30 L-60 11Z" fill="#efe4c8" stroke="#5a4630" stroke-width="3"/>
        <path d="M-14 -36 L-6 2 L-41 30 M28 -29 L6 36" fill="none" stroke="#c9b892" stroke-width="2"/>
        <path d="M-42 -12 H30 M-44 2 H38 M-38 16 H22" stroke="#4d5a86" stroke-width="3" stroke-dasharray="9 5"/></g>`) + AE.Art.signRight(1352, 860, 1.6, 'Gang'),
    chars: [{ id: 'fremder', x: 1440, y: 240, h: 730, show: () => AE.state.chapter < 5 }],
    coins: { c_a1_hut: [1238, 210], c_a1_bett: [470, 790] },
    spots: {
      bett: [0, 340, 620, 684],
      fenster: [580, 125, 345, 360],
      mantel: [1005, 70, 280, 830],
      zettel: [615, 845, 175, 105],
      fremder: [1310, 240, 226, 590],
      zurueck: [1330, 840, 206, 184]
    }
  },
  coins: [],
  onEnter: async (G) => {
    if (G.once('visit_abteil1')) {
      await G.say([
        ['fremder', '…'],
        ['michael', 'Guten Abend! … Sehr gesprächig, der Herr.'],
        ['melanie', 'Er sagt nichts, aber er beobachtet alles. Achte auf das, was er liegen lässt.']
      ]);
    }
  },
  hotspots: [
    {
      id: 'zettel',
      mark: () => !AE.solved('R08'),
      hide: () => AE.solved('R08'),
      tap: async (G) => {
        await G.say([
          ['michael', 'Da klemmt ein Zettel am Koffer unter dem Bett. Lauter Buchstabensalat.'],
          ['fremder', '(greift nach dem Zettel, zu spät)'],
          ['melanie', 'Eine Geheimschrift. Und in der Ecke steht klein: A=D.']
        ]);
        G.puzzle('R08');
      }
    },
    {
      id: 'fremder',
      hide: () => AE.state.chapter >= 5,
      tap: async (G) => {
        if (AE.solved('R20')) await G.say([['fremder', '(nickt Ihnen kurz zu und tippt an seinen Hut)']]);
        else if (AE.solved('R08')) {
          await G.say([
            ['melanie', 'Sie beobachten die Gräfin. In wessen Auftrag?'],
            ['fremder', '(schreibt) „Kein Kommentar.“'],
            ['michael', 'Wenigstens schreibt er schön.']
          ]);
        } else await G.say([['fremder', '(schaut aus dem Fenster und schweigt)']]);
      }
    },
    {
      id: 'mantel',
      tap: async (G) => {
        await G.say([
          ['michael', 'Ein Mantel mit vielen Innentaschen. Fast so viele wie meine Weste.'],
          ['melanie', 'Ein Notizblock, ein Bleistift und ein Fahrplan mit Anmerkungen. Er reist nicht zum Vergnügen.']
        ]);
      }
    },
    { id: 'fenster', tap: async (G) => G.say([['melanie', 'Von hier aus sieht man auf den Gang, wenn die Tür offen ist. Ein guter Platz für einen Beobachter.']]) },
    { id: 'bett', tap: async (G) => G.say([['michael', 'Das Bett ist nicht einmal aufgedeckt. Schläft der überhaupt?']]) },
    { id: 'zurueck', tap: async (G) => G.goto('gang') }
  ]
};

/* ================= RÄTSEL ================= */
(function () {
  const H = (who, text) => ({ who, text });
  const P = AE.DATA.puzzles;
  const base = { chapter: 2, points: 30, min: 15, penalty: 3 };

  P.R06 = Object.assign({}, base, {
    nr: 6, title: 'Der Koffer des Juweliers', kind: 'Zahlen', place: 'Abteil 3',
    type: 'code',
    text: '<p>Der Code des Koffers hat <b>3 Ziffern</b>.</p><ul><li>Die Quersumme ist <b>16</b>.</li><li>Die erste Ziffer ist <b>doppelt so gross</b> wie die letzte.</li><li>Die mittlere Ziffer ist <b>um 1 grösser</b> als die erste.</li></ul><p>Stell den Code ein und tippe auf „Prüfen“.</p>',
    cfg: { answer: '673', art: () => AE.Art.jewelCase(), wrongMsg: 'Der Koffer bleibt zu.' },
    hints: [
      H('michael', 'Probier für die letzte Ziffer einfach 1, 2, 3 … und rechne die anderen aus.'),
      H('melanie', 'Ist die letzte Ziffer x, dann ist die erste 2x und die mittlere 2x + 1.'),
      H('melanie', 'Zusammen ergibt das 5x + 1 = 16. Also ist x = 3.')
    ],
    clue: 'K_KOPIE',
    after: [
      ['michael', 'Klick! Und darin … das Gletscherherz!'],
      ['juwelier', 'Nein, nein, nein! Das ist Glas! Eine Kopie! Eine sehr gute Kopie, aber nur eine Kopie!'],
      ['melanie', 'Eine perfekte Glaskopie des gestohlenen Diamanten. Wer bestellt so etwas, und wozu?', 'hand']
    ]
  });

  P.R07 = Object.assign({}, base, {
    nr: 7, title: 'Spuren im Lavendelpulver', kind: 'Suchbild', place: 'Schlafwagen-Gang',
    type: 'choice',
    text: '<p>Seit 23:00 Uhr liegt Lavendelpulver auf dem Teppich. Fünf verschiedene Spuren führen durch den Gang.</p><p><b>Welche Spur stammt nicht von einem Schuh?</b></p>',
    cfg: {
      cols: 3,
      options: [
        { id: 'sneaker', label: 'Spur A', art: () => AE.Art.track.sneaker(), why: 'Grosse Profilsohle: Das sind Michaels Turnschuhe.' },
        { id: 'heel', label: 'Spur B', art: () => AE.Art.track.heel(), why: 'Kleiner Absatz: ein Damenschuh.' },
        { id: 'men', label: 'Spur C', art: () => AE.Art.track.men(), why: 'Sohle und Absatz: ein Herrenschuh.' },
        { id: 'sock', label: 'Spur D', art: () => AE.Art.track.sock() },
        { id: 'boot', label: 'Spur E', art: () => AE.Art.track.boot(), why: 'Grobes Zickzack-Profil: ein Arbeitsstiefel.' }
      ],
      answer: 'sock'
    },
    hints: [
      H('michael', 'Die grossen Profilsohlen sind meine, die kannst du streichen.'),
      H('melanie', 'Eine Spur hat keine Sohle und kein Profil.'),
      H('melanie', 'Sieh dir die Zehen an. Bei welcher Spur kann man sie erkennen?')
    ],
    clue: 'K_SOCKEN',
    after: [
      ['melanie', 'Keine Sohle, kein Absatz, aber Zehen. Jemand ist auf Socken oder Strümpfen gegangen.', 'hand'],
      ['michael', 'Die Spur kommt vom Speisewagen-Ende, geht bis zu Abteil 4 … und wieder zurück!'],
      ['melanie', 'Leise wie eine Katze. Und das Lavendelpulver steckt jetzt im Stoff. Das merken wir uns.']
    ]
  });

  P.R08 = Object.assign({}, base, {
    nr: 8, title: 'Der Zettel des Fremden', kind: 'Logik', place: 'Abteil 1',
    type: 'decode',
    text: '<p>Auf dem Zettel steht eine Geheimschrift. In der Ecke steht klein: <b>A=D</b>.</p><p>Tippe ein Feld an und wähle unten den richtigen Buchstaben. Gleiche Zeichen bekommen automatisch denselben Buchstaben.</p>',
    cfg: {
      words: [['J', 'U', 'D', 'H', 'I', 'L', 'Q'], ['E', 'H', 'R', 'E', 'D', 'F', 'K', 'W', 'H', 'Q']],
      plain: 'GRAEFIN BEOBACHTEN',
      propagate: true,
      given: { D: 'A' },
      table: AE.Art.strangerNote()
    },
    hints: [
      H('michael', 'A=D … Das ist irgendwie verschoben, oder?'),
      H('melanie', 'Jeder Buchstabe ist um gleich viele Stellen im Alphabet verschoben.'),
      H('melanie', 'Geh bei jedem Buchstaben 3 Stellen zurück: J wird zu G, U wird zu R …')
    ],
    clue: 'K_FREMDER',
    after: [
      ['michael', '„Gräfin beobachten“? Unheimlich.'],
      ['melanie', 'Der Fremde beobachtet die Gräfin. Und das klingt wie ein Auftrag.', 'hand'],
      ['fremder', '(zieht den Hut tiefer ins Gesicht)']
    ]
  });

  P.R09 = Object.assign({}, base, {
    nr: 9, title: 'Wer lügt?', kind: 'Logik', place: 'Schlafwagen-Gang',
    type: 'choice',
    text: '<p><b>Genau einer</b> der drei lügt.</p><ul><li>Juwelier: „Der Schaffner lügt.“</li><li>Schaffner: „Ich war die ganze Zeit auf meinem Posten im Gang.“</li><li>Fremder (schreibt): „Der Juwelier sagt die Wahrheit.“</li></ul><p><b>Wer lügt?</b></p>',
    cfg: {
      cols: 3,
      options: [
        { id: 'juwelier', label: 'Juwelier', art: () => AE.Art.portrait('juwelier'), why: 'Dann würde auch der Fremde lügen. Das wären zwei Lügner.' },
        { id: 'schaffner', label: 'Schaffner', art: () => AE.Art.portrait('schaffner') },
        { id: 'fremder', label: 'Fremder', art: () => AE.Art.portrait('fremder'), why: 'Dann würde auch der Juwelier lügen. Das wären zwei Lügner.' }
      ],
      answer: 'schaffner'
    },
    hints: [
      H('michael', 'Nimm einfach an, einer lügt, und schau, ob es aufgeht.'),
      H('melanie', 'Der Fremde und der Juwelier sagen entweder beide die Wahrheit oder lügen beide.'),
      H('melanie', 'Zwei Lügner sind verboten. Also sagen die beiden die Wahrheit.')
    ],
    clue: 'K_SCHAFFNER',
    after: [
      ['melanie', 'Herr Wäfler, Sie waren nicht auf Ihrem Posten.', 'hand'],
      ['schaffner', '…'],
      ['schaffner', 'Also gut. Ich war im Gepäckwagen. Nur kurz! Ich fahre seit Wochen Doppelschichten.'],
      ['michael', 'Im Gepäckwagen? Was macht man denn da um Mitternacht?'],
      ['schaffner', 'Das … sehen Sie am besten selbst. Die Küche und der Gepäckwagen sind ab jetzt offen.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 2); }
  });

  P.R10 = Object.assign({}, base, {
    nr: 10, title: 'Die Versicherungs\u00ADpolice', kind: 'Schiebepuzzle', place: 'Abteil 4',
    type: 'slide',
    text: '<p>Ein zerschnittenes Dokument aus der Handtasche. Tippe ein Teil neben der Lücke an, um es zu verschieben.</p><p><b>Setz das Dokument wieder zusammen.</b></p>',
    cfg: { n: 3, seed: 1910, moves: 60, art: () => AE.Art.policyDoc() },
    hints: [
      H('michael', 'Mach zuerst die obere Reihe fertig und rühr sie dann nicht mehr an.'),
      H('melanie', 'Danach die linke Spalte. Der Rest geht fast von allein.'),
      H('melanie', 'Das Teil mit dem roten Stempel gehört unten rechts hin.')
    ],
    clue: 'K_POLICE',
    after: [
      ['michael', 'Fünf Millionen Franken! Dafür könnte ich mir … alles kaufen. Zweimal.'],
      ['melanie', 'Und die Summe wurde erst vor drei Wochen erhöht. Ein seltsamer Zufall.', 'hand']
    ]
  });

  P.R11 = Object.assign({}, base, {
    nr: 11, title: 'Der zerrissene Brief', kind: 'Puzzle', place: 'Abteil 4',
    type: 'tiles',
    text: '<p>Sechs Schnipsel aus dem Papierkorb. <b>Leg den Brief wieder richtig zusammen.</b></p>',
    cfg: { cols: 3, rows: 2, art: () => AE.Art.bankLetter(), start: [[4, 2], [2, 0], [5, 1], [0, 0], [3, 2], [1, 0]] },
    hints: [
      H('michael', 'Die Teile mit geradem Rand gehören aussen hin.'),
      H('melanie', 'Der Briefkopf mit dem Bankwappen kommt nach oben links.'),
      H('melanie', 'Achte darauf, dass die Zeilen durchlaufen. Zwei Teile stehen auf dem Kopf, eines liegt quer.')
    ],
    clue: 'K_MAHNUNG',
    after: [
      ['michael', '„Letzte Mahnung“. 3,2 Millionen Schulden! Die Gräfin ist ja pleite!'],
      ['melanie', 'Pleite, ein hoch versicherter Diamant und eine Glaskopie. Das passt erstaunlich gut zusammen.', 'hand'],
      ['michael', 'Moment … glaubst du, sie hat sich selbst bestohlen?'],
      ['melanie', 'Ich glaube noch gar nichts. Ich sammle.']
    ]
  });
})();

/* ================= HINWEISE ================= */
Object.assign(AE.DATA.clues, {
  K_KOPIE: { title: 'Eine Glaskopie', text: 'Im Koffer des Juweliers liegt eine perfekte Glaskopie des Gletscherherzens. Für wen hat er sie gemacht?' },
  K_SOCKEN: { title: 'Spur auf Strümpfen', text: 'Jemand schlich auf Socken oder Strümpfen zum Tresor, vom Speisewagen-Ende her bis zu Abteil 4 und zurück. Im Stoff muss noch Lavendelpulver stecken.' },
  K_FREMDER: { title: 'Der Fremde beobachtet', text: 'Der Zettel des Fremden heisst entschlüsselt „GRÄFIN BEOBACHTEN“. Er beobachtet die Gräfin, offenbar im Auftrag.' },
  K_SCHAFFNER: { title: 'Der Schaffner log', text: 'Der Schaffner war während des Stromausfalls NICHT auf seinem Posten im Gang. Er gibt zu, im Gepäckwagen gewesen zu sein.' },
  K_POLICE: { title: 'Die Versicherung', text: 'Das Gletscherherz ist bei der Firnhorn-Versicherung für 5 Millionen Franken versichert. Die Summe wurde vor 3 Wochen erhöht.' },
  K_MAHNUNG: { title: 'Letzte Mahnung', text: 'Die Bank verlangt von der Gräfin 3,2 Millionen Franken. Sie hat grosse Schulden.' }
});

/* ================= OFFENE FRAGEN ================= */
AE.DATA.questions.push(
  { id: 'Q8', text: 'Wer ging auf Strümpfen zum Tresor?', show: () => AE.solved('R07'), done: () => AE.solved('R27') },
  { id: 'Q9', text: 'Für wen hat der Juwelier die Glaskopie gemacht?', show: () => AE.solved('R06'), done: () => AE.solved('R21'), answer: 'Für die Gräfin selbst.' },
  { id: 'Q10', text: 'Für wen arbeitet der Fremde?', show: () => AE.solved('R08'), done: () => AE.solved('R20'), answer: 'Für die Firnhorn-Versicherung.' },
  { id: 'Q11', text: 'Was hat der Schaffner im Gepäckwagen gemacht?', show: () => AE.solved('R09'), done: () => AE.solved('R14'), answer: 'Er hat geschlafen und den Stromausfall verpasst.' }
);
AE.DATA.questions.find((q) => q.id === 'Q6').done = () => AE.solved('R09');
AE.DATA.questions.find((q) => q.id === 'Q6').answer = 'Wohl dem Schaffner. Er war nicht auf seinem Posten.';

/* ================= STECKBRIEF-EINTRÄGE ================= */
AE.DATA.facts.push(
  { who: 'juwelier', text: 'Im Koffer liegt eine perfekte Glaskopie des Gletscherherzens. Für wen, verrät er nicht.', show: () => AE.solved('R06') },
  { who: 'fremder', text: 'Beobachtet die Gräfin, offenbar im Auftrag („GRÄFIN BEOBACHTEN“).', show: () => AE.solved('R08') },
  { who: 'schaffner', text: 'Hat gelogen: Er war während des Stromausfalls im Gepäckwagen, nicht im Gang.', show: () => AE.solved('R09') },
  { who: 'graefin', text: 'Der Diamant ist für 5 Millionen versichert. Die Summe wurde vor 3 Wochen erhöht.', show: () => AE.solved('R10') },
  { who: 'graefin', text: 'Hat 3,2 Millionen Franken Schulden bei der Bank („Letzte Mahnung“).', show: () => AE.solved('R11') }
);
