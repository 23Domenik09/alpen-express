/* Alpen-Express – Kapitel 3 „Hinter den Kulissen“
   Inhalt (Dialoge, Rätsel, Hinweise) getrennt vom Code. */

AE.DATA.chapters[3] = {
  nr: 3,
  title: 'Hinter den Kulissen',
  puzzles: ['R12', 'R13', 'R14', 'R15', 'R16', 'R17'],
  startScene: 'kueche',
  wagons: {
    speise: { scene: 'speisewagen', open: () => true },
    schlaf: { scene: 'gang', open: () => true },
    kueche: { scene: 'kueche', open: () => true },
    gepaeck: { scene: 'gepaeck', open: () => true }
  },
  lockedText: 'Die Lokomotive? Da lässt uns der Lokführer noch nicht hin.',
  intro: [
    ['koch', 'Sacré bleu! Wer lässt hier Detektive in meine Küche? Ich habe zehn Gäste und kein Fondue!'],
    ['michael', 'Wir sind ganz leise. Und wir essen auch nichts. Fast nichts.'],
    ['melanie', 'Hinter der Küche liegt der Gepäckwagen, wo der Schaffner angeblich nur kurz war. Beides sehen wir uns an.']
  ],
  objective: function () {
    const list = [];
    if (!AE.solved('R12')) list.push('Hilf dem Koch in der Küche mit seinem Rezept.');
    else if (!AE.solved('R13')) list.push('Durchsuche das Gewürzregal in der Küche.');
    if (!AE.solved('R14')) list.push('Im Gepäckwagen ist der Weg zur Schlafecke verstellt.');
    if (!AE.solved('R15')) list.push('Prüfe den Sicherungskasten im Gepäckwagen.');
    if (!AE.solved('R16')) list.push('Wem gehört der graue Koffer im Gepäcknetz?');
    if (!AE.solved('R17')) list.push('Ein Kaffeesack im Gepäckwagen ist schwerer als die anderen.');
    return list.length ? list : ['Kapitel 3 ist gelöst!'];
  },
  outro: [
    ['melanie', 'Der Schaffner hat geschlafen, der Koch schmuggelt Trüffel, der Fremde fotografiert die Gräfin … und die Notlampe wurde absichtlich lahmgelegt.'],
    ['michael', 'Jemand wusste also schon vorher, dass es dunkel wird. Aber woher?'],
    ['melanie', 'Das erfahren wir dort, wo man die Strecke am besten kennt: vorne auf der Lokomotive.']
  ]
};

/* ================= SZENEN ================= */
AE.DATA.scenes.kueche = {
  wagon: 'kueche',
  title: 'Küche',
  svgChars: true,
  art: () => AE.Art.room({
    wall: '#7a4824', floor: '#3a2a20',
    props: [
      ['window', [600, 260, 290, 220]], ['shelf', [1300, 0, 236, 560]], ['door', [1040, 200, 250, 610]],
      ['table', [460, 610, 620, 300]], ['suitcase', [1240, 760, 190, 220], { color: '#d8c8a0' }], ['shelf', [0, 440, 520, 580]]
    ],
    extra: () => AE.Art.signLeft(6, 600, 1, 'Gepäckwagen') + AE.Art.signRight(470, 600, 1, 'Speisewagen')
  }),
  ext: { top: '#efdfb6', bottom: '#3a2a20' },
  bild: {
    name: 'kueche',
    focusX: 820,
    overlay: () => AE.Art.signLeft(24, 900, 1.6, 'Gepäckwagen') + AE.Art.signRight(1352, 900, 1.6, 'Speisewagen'),
    chars: [{ id: 'koch', x: 905, y: 335, s: 2.0, clip: 640 }],
    coins: { c_k_topf: [960, 160], c_k_mehl: [1150, 950], c_k_fenster: [640, 455] },
    spots: {
      herd: [0, 440, 520, 440],
      fenster: [600, 250, 300, 240],
      kuehlkammer: [1040, 200, 250, 600],
      regal: [1300, 0, 236, 560],
      mehl: [1240, 760, 190, 220],
      tisch: [460, 620, 620, 290],
      koch: [790, 340, 230, 280],
      gepaeck: [0, 880, 330, 144],
      speise: [1340, 880, 196, 144]
    }
  },
  coins: [],
  hotspots: [
    {
      id: 'koch',
      mark: () => !AE.solved('R12') || (AE.solved('R13') && !AE.flag('talk_koch_heft')),
      tap: async (G) => {
        if (!AE.solved('R12')) {
          await G.say([
            ['koch', 'Moret, Gaston Moret. Ich koche seit zwanzig Jahren in diesem Zug, und noch nie war die Küche so voll Polizei!'],
            ['melanie', 'Detektive, Herr Moret. Wo waren Sie während des Stromausfalls?'],
            ['koch', 'Am Herd, wo sonst? Und jetzt helfen Sie mir lieber: Ich habe ein Rezept für 4 Personen, aber 10 Gäste wollen Fondue!']
          ]);
          G.puzzle('R12');
        } else if (AE.solved('R13') && !AE.flag('talk_koch_heft')) {
          await G.say([
            ['melanie', 'Herr Moret, wem gehört dieses Notizheft? Es lag hinter dem Mehl.'],
            ['koch', 'Das? Das ist Lottes Heft. Sie schreibt ständig hinein, wenn sie glaubt, keiner schaut hin.'],
            ['kellnerin', '(kommt herein) Oh! Mein Heft! Bitte, lesen Sie das nicht vor … Das ist ein Krimi. Mein erster. Ich schreibe über die Fahrgäste, weil sie so interessant sind.'],
            ['michael', 'Ein Krimi im Zug, in dem ein Diamant verschwindet? Sehr originell.'],
            ['kellnerin', 'Nein, bei mir verschwindet eine Torte! … Aber jetzt, wo Sie es sagen …']
          ]);
          G.setFlag('talk_koch_heft');
        } else if (AE.solved('R17')) {
          await G.say([['koch', 'Ja, ja, die Trüffel sind meine. Ich habe Schulden, d\'accord. Aber Trüffel schmuggeln ist kein Diamantenraub!']]);
        } else {
          await G.say([['koch', 'Im Dunkeln hörte ich in der Bar ein Tablett scheppern. Lotte, die Arme. Ich habe vor Schreck fast die Suppe versalzen.']]);
        }
      }
    },
    {
      id: 'regal',
      mark: () => AE.solved('R12') && !AE.solved('R13'),
      tap: async (G) => {
        if (!AE.solved('R12')) { await G.say([['koch', 'Finger weg von meinen Gewürzen! Erst das Fondue!']]); return; }
        if (AE.solved('R13')) { await G.say([['michael', 'Das Gewürzregal ist jetzt ordentlicher als je zuvor. Gern geschehen.']]); return; }
        await G.say([
          ['koch', 'Merci! Und jetzt finde ich meine Muskatnuss nicht! In diesem Regal versteckt sich alles vor mir.'],
          ['michael', 'Ich such mit. Ein Regal ist wie eine Weste: Je mehr Fächer, desto mehr verschwindet.']
        ]);
        G.puzzle('R13');
      }
    },
    {
      id: 'herd',
      tap: async (G) => G.say([
        ['michael', 'Der Topf blubbert, die Flammen sind blau. Hier stand der Koch also während des Stromausfalls.'],
        ['melanie', 'Und vom Herd bis zur Bar sind es nur ein paar Schritte. Er konnte das Scheppern gut hören.']
      ])
    },
    {
      id: 'kuehlkammer',
      tap: async (G) => {
        if (AE.solved('R17')) await G.say([['melanie', 'In der Kühlkammer liegt noch mehr Kaffee. Und es riecht verdächtig nach Trüffel.']]);
        else await G.say([['koch', 'Die Kühlkammer bleibt zu! Da drin ist … Käse. Nur Käse!'], ['michael', 'Er sagt „nur Käse“ wie andere „ich habe nichts zu verbergen“.']]);
      }
    },
    { id: 'mehl', tap: async (G) => G.say([['michael', 'Ein Mehlsack. Und Mehl auf dem Boden. Wer hier läuft, hinterlässt weisse Spuren.']]) },
    { id: 'tisch', tap: async (G) => G.say([['michael', 'Frische Karotten, Tomaten, Kräuter. Ob ich eine Karotte … Nein. Konzentration.']]) },
    { id: 'fenster', tap: async (G) => G.say([['melanie', 'Draussen schneit es stärker. Bis zum Ziel sind es noch zwei Stunden.']]) },
    { id: 'gepaeck', tap: async (G) => G.goto('gepaeck') },
    { id: 'speise', tap: async (G) => G.goto('speisewagen') }
  ]
};

AE.DATA.scenes.gepaeck = {
  wagon: 'gepaeck',
  title: 'Gepäckwagen',
  svgChars: true,
  art: () => AE.Art.room({
    wall: '#5a3520', floor: '#4a2f1c',
    props: [
      ['shelf', [0, 0, 620, 560]], ['door', [950, 40, 260, 760]], ['table', [330, 560, 450, 250]],
      ['suitcase', [205, 800, 510, 224], { color: '#3e3a34' }], ['suitcase', [0, 560, 260, 464], { color: '#c8a06a' }],
      ['bed', [1220, 490, 316, 480]], ['shelf', [1310, 0, 226, 180]], ['plain', [625, 115, 200, 215]]
    ],
    extra: () => `<rect x="244" y="74" width="78" height="84" rx="4" fill="#3a3a40" stroke="#3a2a20" stroke-width="2.4"/>` + AE.Art.signRight(470, 600, 1, 'Küche')
  }),
  ext: { top: '#5a3520', bottom: '#4a2f1c' },
  bild: {
    name: 'gepaeckwagen',
    focusX: 700,
    overlay: () => AE.Art.signRight(1352, 890, 1.6, 'Küche'),
    chars: [{ id: 'schaffner', x: 1080, y: 290, h: 530, show: () => AE.state.chapter === 3 }],
    coins: { c_gp_milch: [905, 640], c_gp_netz: [1420, 120], c_gp_tasse: [1505, 690] },
    spots: {
      regale: [0, 0, 620, 300],
      saecke: [0, 560, 240, 464],
      waage: [300, 420, 520, 230],
      sicherung: [625, 115, 200, 215],
      tuer: [950, 40, 260, 760],
      netz: [1310, 0, 226, 180],
      bett: [1220, 490, 316, 400],
      truhe: [205, 800, 510, 224],
      schaffner: [975, 290, 210, 530],
      kueche: [1340, 880, 196, 144]
    }
  },
  coins: [],
  onEnter: async (G) => {
    if (G.once('visit_gepaeck')) {
      await G.say([
        ['michael', 'Koffer, Truhen, Kaffeesäcke. Und es riecht nach … Kaffee. Überraschung.'],
        ['schaffner', 'Ähm. Ja. Hier war ich. Kurz.']
      ]);
    }
  },
  hotspots: [
    {
      id: 'truhe',
      mark: () => !AE.solved('R14'),
      tap: async (G) => {
        if (AE.solved('R14')) { await G.say([['michael', 'Die Truhe ist jetzt draussen. Mein Rücken auch.']]); return; }
        await G.say([
          ['melanie', 'Die Schlafecke dort hinten ist hinter Koffern verbarrikadiert. Interessant, dass jemand so viel Ordnung macht.'],
          ['michael', 'Ich schieb das mal frei. Die grosse Truhe muss zur Tür raus, dann kommen wir durch.']
        ]);
        G.puzzle('R14');
      }
    },
    {
      id: 'bett',
      tap: async (G) => {
        if (!AE.solved('R14')) { await G.say([['michael', 'Da hinten steht ein Bett! Aber der Weg ist mit Koffern zugestellt.']]); G.puzzle('R14'); return; }
        await G.say([['melanie', 'Die Decke ist noch warm, und der Wecker steht auf 23:55 Uhr. Herr Wäfler hat den ganzen Stromausfall verschlafen.']]);
      }
    },
    {
      id: 'sicherung',
      mark: () => !AE.solved('R15'),
      tap: async (G) => {
        if (AE.solved('R15')) { await G.say([['melanie', 'Alle Sicherungen sind wieder drin. Nur die Notlampe im Schlafwagen bleibt dunkel: Ihre Birne fehlt.']]); return; }
        await G.say([
          ['schaffner', 'Seltsam … Eigentlich geht im Schlafwagen bei Stromausfall eine Notlampe an. Heute nicht.'],
          ['michael', 'Der Sicherungskasten ist ein einziges Chaos. Jeder Schalter knipst auch seine Nachbarn um.'],
          ['melanie', 'Dann bringen wir Ordnung hinein. Alle neun Lampen müssen leuchten.']
        ]);
        G.puzzle('R15');
      }
    },
    {
      id: 'netz',
      mark: () => !AE.solved('R16'),
      tap: async (G) => {
        if (AE.solved('R16')) { await G.say([['michael', 'Fernglas und Fotos der Gräfin. Der Fremde nimmt seinen Auftrag ernst.']]); return; }
        await G.say([
          ['michael', 'Vier Koffer im Gepäcknetz. Einer ist grau und hat kein Namensschild.'],
          ['schaffner', 'Ich weiss nur noch ein paar Dinge, wie ich sie eingeladen habe. Ich sage sie Ihnen.']
        ]);
        G.puzzle('R16');
      }
    },
    {
      id: 'saecke',
      mark: () => !AE.solved('R17'),
      tap: async (G) => {
        if (AE.solved('R17')) { await G.say([['michael', 'Acht Säcke Kaffee und ein Sack voller Trüffel. Teurer Kaffee.']]); return; }
        await G.say([
          ['melanie', 'Neun Kaffeesäcke, alle gleich gross. Aber einer ist schwerer, das sieht man an der Naht.'],
          ['michael', 'Und da steht eine Balkenwaage. Der Schaffner sagt, sie hält höchstens zwei Wägungen aus, dann klemmt sie.']
        ]);
        G.puzzle('R17');
      }
    },
    { id: 'waage', tap: async (G) => { if (!AE.solved('R17')) G.puzzle('R17'); else await G.say([['michael', 'Die Waage klemmt jetzt. Wie angekündigt.']]); } },
    { id: 'regale', tap: async (G) => G.say([['melanie', 'Koffer aus aller Welt. Auf einem kleben Etiketten aus Genf, Paris und Brienz.']]) },
    {
      id: 'tuer',
      tap: async (G) => {
        if (AE.state.chapter >= 4) G.goto('lok');
        else await G.say([['schaffner', 'Dahinter geht es zur Lokomotive. Da lässt der Lokführer niemanden hin. Fast niemanden.']]);
      }
    },
    {
      id: 'schaffner',
      hide: () => AE.state.chapter !== 3,
      tap: async (G) => {
        if (AE.solved('R14')) await G.say([['schaffner', 'Ja, ich habe geschlafen. Doppelschichten seit Wochen! Bitte sagen Sie es nicht der Direktion.']]);
        else await G.say([['schaffner', 'Ich war nur ganz kurz hier. Um … nach dem Rechten zu sehen.']]);
      }
    },
    { id: 'kueche', tap: async (G) => G.goto('kueche') }
  ]
};

/* ================= RÄTSEL ================= */
(function () {
  const H = (who, text) => ({ who, text });
  const P = AE.DATA.puzzles;
  const base = { chapter: 3, points: 40, min: 20, penalty: 4, onSolved: async (G) => { await AE.DATA.finishIfDone(G, 3); } };

  P.R12 = Object.assign({}, base, {
    nr: 12, title: 'Das Fondue-Rezept', kind: 'Mathe', place: 'Küche',
    type: 'keypad',
    text: '<p>Fondue für <b>4 Personen</b> braucht <b>600 g Käse</b>.</p><p><b>Wie viel Käse braucht es für 10 Personen?</b> Tipp die Zahl ein.</p>',
    cfg: { answer: '1500', max: 5, suffix: 'g', art: () => AE.Art.recipeCard(), wrongMsg: 'Das reicht nicht für alle. Oder es bleibt zu viel übrig.' },
    hints: [
      H('michael', 'Rechne zuerst aus, wie viel eine Person bekommt.'),
      H('melanie', '600 g geteilt durch 4 Personen.'),
      H('melanie', 'Eine Person bekommt 150 g. Das mal 10.')
    ],
    clue: 'K_KOCH',
    after: [
      ['koch', '1500 Gramm! Magnifique! Sie sind ja besser als mein Lehrling.'],
      ['koch', 'Wissen Sie, als es dunkel wurde, stand ich genau hier am Herd. Und in der Bar hat es fürchterlich gescheppert. Ein ganzes Tablett!'],
      ['melanie', 'Er hat also gehört, wie Lotte in der Bar ein Tablett fallen liess. Das ist ihr Alibi.', 'hand']
    ]
  });

  P.R13 = Object.assign({}, base, {
    nr: 13, title: 'Das Gewürzregal', kind: 'Suchbild', place: 'Küche',
    type: 'hidden',
    text: '<p>Zwischen Töpfen und Gewürzen ist allerlei verschwunden. <b>Finde die 8 Dinge</b> aus der Liste.</p>',
    cfg: {
      art: () => AE.Art.spiceRack(),
      w: 500, h: 420,
      items: [
        { id: 'besen', label: 'Schneebesen', x: 52, y: 92, r: 30 },
        { id: 'knoblauch', label: 'Knoblauch', x: 300, y: 64, r: 28 },
        { id: 'muskat', label: 'Muskatnuss', x: 300, y: 220, r: 24 },
        { id: 'zimt', label: 'Zimtstange', x: 386, y: 118, r: 28 },
        { id: 'pfeffer', label: 'Pfeffermühle', x: 112, y: 270, r: 28 },
        { id: 'zucker', label: 'Zuckerdose', x: 196, y: 314, r: 28 },
        { id: 'lupe', label: 'Lupe (?!)', x: 76, y: 390, r: 28 },
        { id: 'heft', label: 'Notizheft', x: 452, y: 318, r: 28 }
      ]
    },
    hints: [
      H('michael', 'In einer Küche versteckt man Dinge gern dort, wo man selten hinschaut. Ganz oben!'),
      H('melanie', 'Drei Dinge sind fast gleich gefärbt wie die Gewürzgläser daneben.'),
      H('melanie', 'Schau hinter den Mehlsack, und unten links auf den Boden.')
    ],
    clue: 'K_HEFT',
    after: [
      ['michael', 'Die Muskatnuss! Und … eine Lupe? Die gehört doch dem Juwelier!'],
      ['melanie', 'Die hat er wohl beim Abendessen in der Küche vergessen. Viel spannender ist das hier: ein Notizheft hinter dem Mehl.'],
      ['michael', 'Da steht etwas über jeden Fahrgast! „Gräfin: trinkt zu viel Champagner.“ „Juwelier: nervös.“ „Detektivin: zu neugierig.“ Hey!'],
      ['melanie', 'Fragen wir den Koch, wem es gehört.', 'hand']
    ]
  });

  P.R14 = Object.assign({}, base, {
    nr: 14, title: 'Kofferstau', kind: 'Schiebepuzzle', place: 'Gepäckwagen',
    type: 'blocks',
    text: '<p>Koffer lassen sich nur in ihrer Längsrichtung schieben. <b>Bring die goldene Truhe rechts zur Tür hinaus.</b></p>',
    cfg: {
      w: 6, h: 6, exit: { side: 'right', row: 2 },
      pieces: [
        { id: 'T', x: 0, y: 2, len: 2, dir: 'h', target: true },
        { id: 'b', x: 0, y: 4, len: 2, dir: 'v' },
        { id: 'c', x: 3, y: 0, len: 3, dir: 'v' },
        { id: 'd', x: 1, y: 0, len: 2, dir: 'h' },
        { id: 'e', x: 2, y: 3, len: 2, dir: 'v' },
        { id: 'f', x: 4, y: 5, len: 2, dir: 'h' },
        { id: 'g', x: 1, y: 4, len: 2, dir: 'v' },
        { id: 'h', x: 3, y: 4, len: 2, dir: 'h' },
        { id: 'i', x: 5, y: 2, len: 3, dir: 'v' }
      ],
      pieceArt: (p, w, h) => AE.Art.trunkPiece(p, w, h)
    },
    hints: [
      H('michael', 'Die langen Koffer blockieren am meisten. Um die kümmerst du dich zuerst.'),
      H('melanie', 'Der lange senkrechte Koffer in der Mitte muss ganz nach unten. Dafür muss unten Platz sein.'),
      H('melanie', 'Auch der senkrechte Koffer ganz rechts muss ganz nach unten. Der kleine Koffer unter ihm muss dafür nach links.')
    ],
    clue: 'K_SCHLAFPLATZ',
    after: [
      ['michael', 'Geschafft! Und dahinter … ein gemütliches Bett. Mit warmer Decke.'],
      ['melanie', 'Und einem Wecker, gestellt auf 23:55 Uhr. Herr Wäfler, Sie haben den Stromausfall verschlafen.', 'hand'],
      ['schaffner', 'Ich … ja. Ich habe seit drei Wochen keinen freien Tag gehabt. Ich wollte nur zehn Minuten die Augen zumachen.'],
      ['michael', 'Und dabei hat er seinen Knopf verloren. Unter der Bank im Speisewagen, beim Kaffeeholen um halb zwölf.']
    ]
  });

  P.R15 = Object.assign({}, base, {
    nr: 15, title: 'Der Sicherungskasten', kind: 'Logik', place: 'Gepäckwagen',
    type: 'lights',
    text: '<p>Jeder Schalter knipst seine eigene Lampe <b>und die direkten Nachbarn</b> (oben, unten, links, rechts) um.</p><p><b>Mach alle 9 Lampen an.</b></p>',
    cfg: { n: 3, start: [0, 2, 4, 7], art: () => AE.Art.fuseBox() },
    hints: [
      H('michael', 'Fang oben an und arbeite dich Reihe für Reihe nach unten.'),
      H('melanie', 'Brennt in einer Reihe eine Lampe nicht, drück den Schalter direkt darunter. So wird die obere Reihe hell.'),
      H('melanie', 'Bleibt unten etwas dunkel, fang neu an und drück zuerst eine andere Kombination in der obersten Reihe. Probier die Ecken.')
    ],
    clue: 'K_NOTLAMPE',
    after: [
      ['michael', 'Alle Lampen an! Nur … die Notlampe im Schlafwagen meldet immer noch einen Fehler.'],
      ['schaffner', 'Ich schaue nach. … Die Glühbirne ist weg! Jemand hat sie herausgedreht!'],
      ['melanie', 'Damit es im Schlafwagen während des Stromausfalls wirklich stockdunkel war. Der Diebstahl war geplant.', 'hand']
    ]
  });

  P.R16 = Object.assign({}, base, {
    nr: 16, title: 'Vier Koffer im Netz', kind: 'Logik', place: 'Gepäckwagen',
    type: 'table',
    text: '<p>Vier Koffer liegen im Netz (Platz 1 bis 4 von links).</p><ol><li>Der <b>rote</b> Koffer liegt <b>direkt links</b> vom Koffer des Juweliers.</li><li>Der Koch hat den <b>grünen</b> Koffer, er liegt <b>nicht am Rand</b>.</li><li>Der <b>graue</b> Koffer liegt <b>ganz rechts</b>.</li><li>Die Gräfin hat <b>keinen braunen</b> Koffer, und ihr Koffer liegt <b>links</b> vom Koffer des Kochs.</li></ol>',
    cfg: {
      slots: ['Platz 1', 'Platz 2', 'Platz 3', 'Platz 4'],
      cats: [
        { id: 'farbe', label: 'Farbe', values: [{ id: 'rot', label: 'rot' }, { id: 'braun', label: 'braun' }, { id: 'gruen', label: 'grün' }, { id: 'grau', label: 'grau' }] },
        { id: 'besitzer', label: 'Besitzer', values: [{ id: 'graefin', label: 'Gräfin' }, { id: 'juwelier', label: 'Juwelier' }, { id: 'koch', label: 'Koch' }, { id: 'fremder', label: 'Fremder' }] }
      ],
      solution: { farbe: ['rot', 'braun', 'gruen', 'grau'], besitzer: ['graefin', 'juwelier', 'koch', 'fremder'] },
      slotArt: (vals) => AE.Art.netCase(vals),
      wrongMsg: 'Da passt eine der Regeln noch nicht.'
    },
    hints: [
      H('michael', 'Grau ist schon klar: ganz rechts. Jetzt der Koch.'),
      H('melanie', 'Der Koch liegt auf Platz 2 oder 3. Probier beide Möglichkeiten aus.'),
      H('melanie', 'Liegt der Koch auf Platz 2, ist die Gräfin auf Platz 1 und rot. Wo wäre dann der Juwelier?')
    ],
    clue: 'K_FERNGLAS',
    after: [
      ['michael', 'Der graue Koffer gehört dem Fremden. Und er ist nicht abgeschlossen …'],
      ['melanie', 'Ein Fernglas und Fotos. Lauter Fotos der Gräfin: beim Einsteigen, beim Essen, vor ihrem Abteil.', 'hand'],
      ['michael', 'Entweder ist er ein grosser Fan, oder er arbeitet für jemanden.']
    ]
  });

  P.R17 = Object.assign({}, base, {
    nr: 17, title: 'Die Kaffeesack-Waage', kind: 'Logik', place: 'Gepäckwagen',
    type: 'weigh',
    text: '<p>Neun gleich aussehende Kaffeesäcke. <b>Einer ist schwerer.</b> Die Waage hält nur <b>2 Wägungen</b> aus.</p><p>Tippe einen Sack an, um ihn links, rechts oder wieder neben die Waage zu legen. Dann „Wiegen“. Zum Schluss den schweren Sack wählen.</p>',
    cfg: { n: 9, weighings: 2 },
    hints: [
      H('michael', 'Zwei Haufen sind zu wenig. Wie wär\'s mit drei?'),
      H('melanie', 'Teile die Säcke in drei Gruppen zu je 3. Leg zwei Gruppen auf die Waage.'),
      H('melanie', 'Bleibt die Waage im Gleichgewicht, ist der schwere Sack in der Gruppe daneben. Danach wiegst du aus der richtigen Gruppe 1 gegen 1.')
    ],
    clue: 'K_TRUEFFEL',
    after: [
      ['michael', 'Der schwere Sack! Da drin ist kein Kaffee … das sind schwarze Knollen. Kartoffeln?'],
      ['melanie', 'Trüffel. Sehr teure Trüffel, ohne Zollstempel.', 'hand'],
      ['koch', '(aus der Küche) Ah … die … die sind für die Sauce! Und vielleicht ein bisschen für den Verkauf. Ich habe Schulden beim Kartenspiel, voilà!']
    ]
  });
})();

/* ================= HINWEISE ================= */
Object.assign(AE.DATA.clues, {
  K_KOCH: { title: 'Das Scheppern in der Bar', text: 'Der Koch stand während des Stromausfalls am Herd. Er hörte in der Bar ein Tablett scheppern. Das gibt der Kellnerin ein Alibi.' },
  K_HEFT: { title: 'Lottes Notizheft', text: 'Hinter dem Mehl lag ein Heft mit Notizen über alle Fahrgäste. Es gehört der Kellnerin: Sie schreibt heimlich einen Krimi.' },
  K_SCHLAFPLATZ: { title: 'Der Schaffner schlief', text: 'Im Gepäckwagen ist der Schlafplatz des Schaffners, die Decke noch warm, der Wecker auf 23:55 gestellt. Er hat den Stromausfall verschlafen.' },
  K_NOTLAMPE: { title: 'Die Notlampe', text: 'Die Notlampe im Schlafwagen ging nicht an: Ihre Glühbirne wurde herausgedreht. Der Diebstahl war geplant!' },
  K_FERNGLAS: { title: 'Der graue Koffer', text: 'Im grauen Koffer des Fremden: ein Fernglas und viele Fotos der Gräfin.' },
  K_TRUEFFEL: { title: 'Geschmuggelte Trüffel', text: 'Im schweren Kaffeesack stecken geschmuggelte Trüffel. Der Koch hat Spielschulden und braucht dringend Geld.' }
});

/* ================= OFFENE FRAGEN ================= */
AE.DATA.questions.push(
  { id: 'Q12', text: 'Wer hat die Glühbirne der Notlampe herausgedreht, und wo ist sie?', show: () => AE.solved('R15'), done: () => AE.solved('R22'), answer: 'Die Birne lag im Kohlentender der Lok.' },
  { id: 'Q13', text: 'Woher wusste der Dieb, dass es im Tunnel dunkel wird?', show: () => AE.solved('R15'), done: () => AE.solved('R18'), answer: 'Das Licht geht im Firnloch auf jeder Fahrt aus.' }
);

/* ================= STECKBRIEF-EINTRÄGE ================= */
AE.DATA.facts.push(
  { who: 'koch', text: 'Alibi: stand am Herd. Hörte während des Stromausfalls in der Bar ein Tablett scheppern.', show: () => AE.solved('R12') },
  { who: 'koch', text: 'Schmuggelt Trüffel in Kaffeesäcken. Hat Spielschulden.', show: () => AE.solved('R17') },
  { who: 'kellnerin', text: 'Schreibt heimlich einen Krimi und macht sich Notizen über alle Fahrgäste.', show: () => AE.flag('talk_koch_heft') },
  { who: 'kellnerin', text: 'Der Koch hörte in der Bar ihr Tablett scheppern. Das stützt ihr Alibi.', show: () => AE.solved('R12') },
  { who: 'schaffner', text: 'Hat den Stromausfall im Gepäckwagen verschlafen (Wecker auf 23:55).', show: () => AE.solved('R14') },
  { who: 'fremder', text: 'Im grauen Koffer: Fernglas und Fotos der Gräfin.', show: () => AE.solved('R16') }
);
