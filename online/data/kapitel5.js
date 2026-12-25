/* Alpen-Express – Kapitel 5 „Die Wahrheit im Aussichtswagen“
   Inhalt (Dialoge, Rätsel, Hinweise) getrennt vom Code. Finale und Auflösung: js/finale.js + data/finale-daten.js */

AE.DATA.chapters[5] = {
  nr: 5,
  title: 'Die Wahrheit im Aussichtswagen',
  puzzles: ['R24', 'R25', 'R26', 'R27', 'R28', 'R29', 'R30'],
  startScene: 'aussicht',
  wagons: {
    lok: { scene: 'lok', open: () => true },
    gepaeck: { scene: 'gepaeck', open: () => true },
    kueche: { scene: 'kueche', open: () => true },
    speise: { scene: 'speisewagen', open: () => true },
    schlaf: { scene: 'gang', open: () => true },
    aussicht: { scene: 'aussicht', open: () => true }
  },
  lockedText: '',
  intro: [
    ['melanie', 'Der Aussichtswagen. Hier sass Herr Falk, als das Licht ausging.'],
    ['michael', 'Und jetzt sitzen alle hier. Lotte hat die Bar hierher verlegt, die Gräfin ihren Champagner. Gemütlich, für einen Tatort.'],
    ['melanie', 'Wir sind nah dran, Michael. Ein paar Fragen sind noch offen: der Code, das Versteck, und wer wirklich wo war.']
  ],
  objective: function () {
    if (AE.state.caseSolved) return ['Der Fall ist gelöst! Im Hauptmenü warten Extras.'];
    const list = [];
    if (!AE.solved('R24')) list.push('Der Spiegel in Abteil 4 hängt genau gegenüber vom Tresor.');
    if (!AE.solved('R25')) list.push('Auf dem Tisch links im Aussichtswagen liegt ein Notizblock.');
    if (!AE.solved('R26')) list.push('Sieh dir die Tabletts an der Bar im Speisewagen an.');
    if (!AE.solved('R27')) list.push('Michael hat Stoffproben gesammelt (Tisch rechts im Aussichtswagen).');
    if (!AE.solved('R28')) list.push('Im Champagnerkühler auf der Bar im Aussichtswagen liegt ein seltsamer Eiswürfel.');
    if (!AE.solved('R29')) list.push('Zwischen den Kissen im Aussichtswagen glänzt etwas.');
    if (list.length) return list;
    if (!AE.solved('R30')) return ['Bitte Herrn Falk, alle Verdächtigen zu versammeln.'];
    return ['Finale: Wer hat das Gletscherherz gestohlen? Sprich mit Herrn Falk.'];
  },
  outro: [],

  scenes: {
    speisewagen: {
      chars: [{ id: 'kellnerin', hide: true }],
      hotspots: [
        { id: 'lotte', hide: () => true },
        {
          id: 'graefin',
          tap: async (G) => {
            if (AE.solved('R28')) await G.say([['graefin', 'Mein Gletscherherz ist wieder da! Jetzt will ich nur noch wissen, wer mir das angetan hat.']]);
            else await G.say([
              ['graefin', 'Finden Sie mein Gletscherherz! Mein Champagner steht schon im Aussichtswagen, aber mir ist nicht nach Feiern.'],
              ['michael', 'Dann schauen wir uns dort einmal um.']
            ]);
          }
        },
        {
          id: 'kuehler',
          tap: async (G) => G.say([['michael', 'Hier steht nur noch ein Ersatzkühler. Der Champagner der Gräfin ist jetzt im Aussichtswagen.']])
        },
        {
          id: 'schluessel',
          mark: () => !AE.solved('R26'),
          tap: async (G) => {
            if (AE.solved('R26')) { await G.say([['melanie', 'Das Tablett D stand so weit über der Kante, dass es beim Ruck von selbst fiel.']]); return; }
            await G.say([
              ['melanie', 'Hier an der Bar ist während des Stromausfalls das Tablett gefallen. Der Koch hat es gehört.'],
              ['michael', 'Lotte hat die Tabletts genau so wieder hingestellt, wie sie standen. Vier Stück, alle 40 Zentimeter breit.'],
              ['melanie', 'Und der Lokführer sagt: Am Anfang des Firnlochs gibt es einen kräftigen Ruck. Dann rutscht alles 6 Zentimeter nach vorn.']
            ]);
            G.puzzle('R26');
          }
        }
      ]
    },
    abteil4: {
      hotspots: [
        {
          id: 'spiegel',
          mark: () => !AE.solved('R24'),
          tap: async (G) => {
            if (AE.solved('R24')) { await G.say([['melanie', 'Wer an der Tür stand, sah den Code im Spiegel. Ganz einfach, wenn man links und rechts tauscht.']]); return; }
            await G.say([
              ['melanie', 'Der Spiegel hängt genau gegenüber vom Tresor. Wer an der Tür steht, sieht das Tastenfeld darin.'],
              ['graefin', '(von der Tür) Ich tippe den Code immer schnell, mit dem Rücken zur Tür. Niemand kann ihn sehen!'],
              ['michael', 'Mit dem Rücken zur Tür … und dem Gesicht zum Spiegel.'],
              ['melanie', 'Michael hat sich hingestellt, wo man beim Teebringen steht, und die Gräfin hat den Code nochmal getippt. Im Spiegel leuchteten vier Tasten auf.']
            ]);
            G.puzzle('R24');
          }
        }
      ]
    }
  }
};

/* ================= SZENE: Aussichtswagen ================= */
AE.DATA.scenes.aussicht = {
  wagon: 'aussicht',
  title: 'Aussichtswagen',
  svgChars: true,
  art: () => AE.Art.room({
    wall: '#5a2a1c', floor: '#7c1f24', ceiling: '#1d2440',
    props: [
      ['window', [170, 120, 310, 460]], ['window', [1010, 140, 230, 140]], ['table', [780, 480, 450, 200]],
      ['table', [330, 720, 320, 200]], ['table', [1210, 650, 260, 200]], ['lamp', [880, 20, 80, 70]]
    ],
    extra: () => AE.Art.signLeft(6, 600, 1, 'Schlafwagen')
  }),
  ext: { top: '#1d2440', bottom: '#7c1f24' },
  bild: {
    name: 'aussichtswagen',
    focusX: 900,
    overlay: () => AE.Art.signLeft(24, 900, 1.6, 'Schlafwagen') + (AE.solved('R25') ? '' : AE.Art.notePadSmall(470, 730, 1.3)) + (AE.solved('R27') ? '' : AE.Art.sampleBox(1300, 640, 1.2)),
    chars: [
      { id: 'kellnerin', x: 1010, y: 330, s: 1.3, clip: 495 },
      { id: 'fremder', x: 1270, y: 420, s: 1.6, clip: 625 }
    ],
    coins: { c_au_lampe: [570, 420], c_au_pflanze: [745, 560], c_au_teppich: [880, 920] },
    spots: {
      fenster: [170, 120, 310, 460],
      bar: [780, 480, 450, 200],
      kuehler: [850, 380, 110, 110],
      kellnerin: [930, 330, 160, 160],
      tisch_links: [340, 710, 320, 110],
      kissen: [235, 660, 140, 130],
      fremder: [1180, 420, 190, 200],
      tisch_rechts: [1220, 630, 260, 90],
      schlaf: [0, 870, 330, 154]
    }
  },
  coins: [],
  hotspots: [
    {
      id: 'tisch_links',
      mark: () => !AE.solved('R25'),
      tap: async (G) => {
        if (AE.solved('R25')) { await G.say([['melanie', '„3571 – Firnloch 23:47“. Code und Uhrzeit, fein säuberlich notiert.']]); return; }
        await G.say([
          ['michael', 'Ein Notizblock vom Speisewagen. Das oberste Blatt ist leer.'],
          ['melanie', 'Leer, aber nicht glatt. Da hat jemand auf dem Blatt darüber fest geschrieben. Hast du einen Bleistift?'],
          ['michael', 'Ich habe drei. Und einen Radiergummi in Form einer Lokomotive.']
        ]);
        G.puzzle('R25');
      }
    },
    {
      id: 'tisch_rechts',
      mark: () => !AE.solved('R27'),
      tap: async (G) => {
        if (AE.solved('R27')) { await G.say([['michael', 'Meine Sockenproben. Die Gräfin redet immer noch nicht mit mir.']]); return; }
        await G.say([
          ['michael', 'Tadaa! Während du nachgedacht hast, habe ich alle um eine Probe von ihren Socken oder Strümpfen gebeten.'],
          ['michael', 'Die Gräfin hat mich noch nie so angeschaut. Und ich glaube, Herr Falk notiert sich gerade meinen Namen.'],
          ['melanie', 'Sehr gut, Michael. Jetzt vergleichen wir sie mit dem Lavendelpulver vom Teppich.']
        ]);
        G.puzzle('R27');
      }
    },
    {
      id: 'kuehler',
      mark: () => !AE.solved('R28'),
      tap: async (G) => {
        if (AE.solved('R28')) { await G.say([['graefin', 'Mein Gletscherherz! In meinem eigenen Champagnerkühler! Die ganze Zeit!']]); return; }
        await G.say([
          ['graefin', 'Das ist mein Champagnerkühler aus dem Speisewagen. Lotte hat ihn nach dem Stromausfall frisch mit Eis gefüllt und hierher getragen.'],
          ['michael', 'Moment … da schwimmen Eiswürfel. Aber einer liegt ganz unten am Boden.'],
          ['melanie', 'Eis schwimmt. Normalerweise. Rechnen wir nach.']
        ]);
        G.puzzle('R28');
      }
    },
    {
      id: 'kissen',
      mark: () => !AE.solved('R29'),
      tap: async (G) => {
        if (AE.solved('R29')) { await G.say([['melanie', '„Der Graf hat betrogen.“ Und das Medaillon gehört einer Enkelin aus Brienz.']]); return; }
        await G.say([
          ['michael', 'Zwischen den Kissen steckt ein goldenes Medaillon! Darin ein kleiner Zettel mit Buchstabensalat.'],
          ['melanie', 'Und eine Gravur: „Für meine Enkelin – A. I., Goldschmied, Brienz“. Der Zettel ist verschlüsselt, aber diesmal ändert sich die Verschiebung bei jedem Buchstaben.'],
          ['michael', 'Das ist wie der Zettel aus Abteil 1, nur gemeiner.']
        ]);
        G.puzzle('R29');
      }
    },
    {
      id: 'fremder',
      mark: () => ['R24', 'R25', 'R26', 'R27', 'R28', 'R29'].every((id) => AE.solved(id)) && !AE.state.caseSolved,
      tap: async (G) => {
        if (AE.state.caseSolved) { await G.say([['fremder', 'Die Firnhorn-Versicherung dankt Ihnen. Ich hätte die falsche Person verdächtigt.']]); return; }
        if (!['R24', 'R25', 'R26', 'R27', 'R28', 'R29'].every((id) => AE.solved(id))) {
          await G.say([
            ['fremder', 'Ich beobachte. Das ist mein Beruf.'],
            ['melanie', 'Wenn wir alle Beweise haben, bitten wir Sie, alle hier zu versammeln.']
          ]);
          return;
        }
        if (!AE.solved('R30')) {
          await G.say([
            ['melanie', 'Herr Falk, bitte holen Sie alle hierher. Es wird Zeit für ein paar ehrliche Antworten.'],
            ['fremder', 'Mit Vergnügen.'],
            ['michael', '(flüstert) Jetzt wird es spannend. Ich hab extra Snacks mitgebracht.'],
            ['melanie', 'Jeder erzählt noch einmal seine Version. Hör genau zu: In jeder Runde passt eine Aussage nicht zu unseren Hinweisen.']
          ]);
          G.puzzle('R30');
          return;
        }
        AE.Finale.start(G);
      }
    },
    {
      id: 'kellnerin',
      tap: async (G) => {
        if (AE.state.caseSolved) { await G.say([['kellnerin', '…']]); return; }
        await G.say([['kellnerin', 'Noch etwas Warmes zu trinken? Die Nacht ist bald vorbei.']]);
      }
    },
    { id: 'bar', tap: async (G) => G.say([['michael', 'Die Bar ist hierher umgezogen. Lotte hat alles mitgenommen, sogar die Gläser.']]) },
    { id: 'fenster', tap: async (G) => G.say([['melanie', 'Der Himmel wird schon heller. In einer Stunde sind wir am Ziel.']]) },
    { id: 'schlaf', tap: async (G) => G.goto('gang') }
  ]
};

/* ================= RÄTSEL ================= */
(function () {
  const H = (who, text) => ({ who, text });
  const P = AE.DATA.puzzles;
  const base = { chapter: 5, points: 60, min: 30, penalty: 6 };

  /* Buchstabenverschiebung mit Schlüsselwort (zum Erzeugen des Geheimtextes, nachprüfbar) */
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function vigenere(plain, key) {
    let k = 0;
    return plain.split(' ').map((w) => w.split('').map((ch) => ABC[(ABC.indexOf(ch) + ABC.indexOf(key[k++ % key.length])) % 26]));
  }
  const VPLAIN = 'DER GRAF HAT BETROGEN';
  const VWORDS = vigenere(VPLAIN, 'FIRNLOCH');

  P.R24 = Object.assign({}, base, {
    nr: 24, title: 'Der Spiegel', kind: 'Logik', place: 'Abteil 4',
    type: 'keypad',
    text: '<p>Im Spiegel leuchteten nacheinander diese Tasten auf: <b>oben links, Mitte, unten rechts, oben rechts</b>.</p><p>Das echte Tastenfeld sieht so aus:<br><b>1 2 3 / 4 5 6 / 7 8 9 / 0</b></p><p><b>Wie lautet der echte Code?</b></p>',
    cfg: { answer: '3571', max: 4, art: () => AE.Art.mirrorKeypad(), wrongMsg: 'Der Tresor bleibt stumm.' },
    hints: [
      H('michael', 'Wenn ich in den Spiegel winke, winkt der mit der anderen Hand.'),
      H('melanie', 'Oben und unten bleiben gleich, nur links und rechts tauschen. Die Mitte bleibt die Mitte.'),
      H('melanie', 'Im Spiegel oben links ist in Wirklichkeit oben rechts, also die 3.')
    ],
    clue: 'K_SPIEGEL',
    after: [
      ['graefin', '3571! Das … das ist mein Code! Woher wissen Sie das?'],
      ['melanie', 'Aus Ihrem Spiegel, Frau Gräfin. Wer stand denn heute Abend an der Tür, als Sie den Tresor geöffnet haben?', 'hand'],
      ['graefin', 'Nur das Personal. Herr Wäfler hat das Bett gemacht. Und Lotte hat mir den Abendtee gebracht, wie jeden Abend.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 5); }
  });

  P.R25 = Object.assign({}, base, {
    nr: 25, title: 'Das leere Blatt', kind: 'Bilderrätsel', place: 'Aussichtswagen',
    type: 'rub',
    text: '<p>Ein scheinbar leeres Blatt vom Notizblock. <b>Reib mit dem Finger wie mit einem Bleistift darüber</b>, bis die Schrift erscheint.</p>',
    cfg: { paper: () => AE.Art.notePaper(), text: (c) => AE.Art.noteText(c), samples: AE.Art.noteSamples() },
    hints: [
      H('michael', 'Das hab ich als Kind mit Münzen gemacht!'),
      H('melanie', 'Reib ganz sanft über die Mitte des Blattes. Dort war der Druck am stärksten.'),
      H('melanie', 'Die Schrift steht schräg. Folge der Linie von links unten nach rechts oben, zwei Zeilen.')
    ],
    clue: 'K_DURCHDRUCK',
    after: [
      ['michael', '„3571 – Firnloch 23:47“. Der Tresorcode und die Zeit des Stromausfalls!'],
      ['melanie', 'Jemand hat sich das notiert, bevor es passiert ist. Und zwar auf einem Bestellblock des Speisewagens.', 'hand'],
      ['michael', 'Wer schreibt denn auf Bestellblöcke?'],
      ['melanie', 'Genau das ist die Frage.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 5); }
  });

  P.R26 = Object.assign({}, base, {
    nr: 26, title: 'Das Tablett, das von allein fiel', kind: 'Mathe', place: 'Speisewagen',
    type: 'choice',
    text: '<p>Vier Tabletts, je <b>40 cm</b> breit, stehen mit <b>6, 9, 12 und 16 cm</b> Überhang an der Barkante. Beim Ruck um 23:47 rutscht alles <b>6 cm</b> nach vorn.</p><p>Ein Tablett fällt, sobald <b>mehr als die Hälfte</b> übersteht. <b>Welches fällt?</b></p>',
    cfg: {
      art: () => AE.Art.trays(),
      cols: 2,
      options: [
        { id: 'a', label: 'Tablett A (6 cm)', why: 'Danach stehen 12 cm über. Das hält.' },
        { id: 'b', label: 'Tablett B (9 cm)', why: 'Danach stehen 15 cm über. Das hält.' },
        { id: 'c', label: 'Tablett C (12 cm)', why: 'Danach stehen 18 cm über. Knapp, aber es hält.' },
        { id: 'd', label: 'Tablett D (16 cm)' }
      ],
      answer: 'd'
    },
    hints: [
      H('michael', 'Mehr als die Hälfte von 40 … das schaff ich noch.'),
      H('melanie', 'Zähl zu jedem Überhang 6 cm dazu.'),
      H('melanie', 'Fallen tut nur, was danach über 20 cm übersteht.')
    ],
    clue: 'K_TABLETT',
    after: [
      ['melanie', 'Tablett D. 16 plus 6 sind 22 Zentimeter, mehr als die Hälfte. Es fiel ganz von allein, beim Ruck am Anfang des Firnlochs.', 'hand'],
      ['michael', 'Also hat der Koch gar nicht gehört, dass jemand an der Bar war. Er hat nur ein Tablett gehört, das von selbst fiel!'],
      ['melanie', 'Jemand hat es absichtlich so hingestellt. Ein Alibi, das sich selbst scheppert.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 5); }
  });

  const samples = [
    ['hex', '#5a8ac8', true], ['round', '#8a5ac8', true], ['hex', '#c85a8a', true],
    ['hex', '#8a5ac8', true], ['tri', '#8a5ac8', true], ['hex', '#6aa84a', true]
  ];
  P.R27 = Object.assign({}, base, {
    nr: 27, title: 'Michaels Socken-Kontrolle', kind: 'Bilderrätsel', place: 'Aussichtswagen',
    type: 'choice',
    text: '<p>Oben die Probe vom <b>Teppich im Gang</b>. Darunter sechs Stoffproben unter Melanies Lupe.</p><p><b>Welche Probe enthält dieselben Lavendelkristalle?</b> Achte auf Form und Farbe.</p>',
    cfg: {
      art: () => `<div class="ref-sample"><span>Teppich im Gang</span>${AE.Art.crystal('hex', '#8a5ac8', true)}</div>`,
      cols: 3,
      options: samples.map(([s, c, r], i) => ({ id: 'p' + (i + 1), label: 'Probe ' + (i + 1), art: () => AE.Art.crystal(s, c, r), why: i === 1 || i === 4 ? 'Die Farbe stimmt, aber die Form der Kristalle nicht.' : 'Die Farbe der Kristalle ist eine andere.' })),
      answer: 'p4'
    },
    hints: [
      H('michael', 'Ich habe alle um ihre Socken gebeten. Die Gräfin hat mich noch nie so angeschaut.'),
      H('melanie', 'Die Kristalle vom Teppich sind violett, sechseckig und haben einen hellen Rand.'),
      H('melanie', 'Drei Proben fallen wegen der Farbe weg, zwei wegen der Form.')
    ],
    clue: 'K_STRUMPF',
    after: [
      ['melanie', 'Probe 4. Genau dieselben Kristalle wie auf dem Teppich im Gang.', 'hand'],
      ['michael', 'Probe 4 … von wem war die noch? Ich hatte eine Liste … Ah, hier, auf meinem Handrücken!'],
      ['michael', 'Ich habe der Reihe nach gefragt: Gräfin, Koch, Juwelier, Kellnerin, Schaffner, Herr Falk.'],
      ['melanie', 'Dann wissen wir jetzt, wessen Strümpfe im Lavendel waren.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 5); }
  });

  P.R28 = Object.assign({}, base, {
    nr: 28, title: 'Der Eiswürfel, der nicht schwimmt', kind: 'Mathe', place: 'Aussichtswagen',
    type: 'choice',
    text: '<p>Eis schwimmt, weil es leichter ist als Wasser: <b>weniger als 1 g pro cm³</b>. Michael hat die Würfel gewogen und gemessen.</p><p><b>Welcher Würfel liegt am Boden?</b></p>',
    cfg: {
      art: () => AE.Art.iceCubes(),
      cols: 2,
      options: [
        { id: 'a', label: 'A: 18 g / 20 cm³', why: '18 ÷ 20 = 0,9 g/cm³. Der schwimmt.' },
        { id: 'b', label: 'B: 23 g / 20 cm³' },
        { id: 'c', label: 'C: 27 g / 30 cm³', why: '27 ÷ 30 = 0,9 g/cm³. Der schwimmt.' },
        { id: 'd', label: 'D: 9 g / 10 cm³', why: '9 ÷ 10 = 0,9 g/cm³. Der schwimmt.' }
      ],
      answer: 'b'
    },
    hints: [
      H('michael', 'Ein Eiswürfel, der untergeht? Das ist kein Eiswürfel, das ist ein Stein!'),
      H('melanie', 'Teile jeweils das Gewicht durch das Volumen.'),
      H('melanie', 'Nur einer kommt über 1 g pro cm³.')
    ],
    clue: 'K_EIS',
    after: [
      ['michael', 'Würfel B: 1,15 Gramm pro Kubikzentimeter. Ich hau ihn mal vorsichtig auf … '],
      ['michael', '… DA IST ER! Das Gletscherherz! Eingefroren in einem Eiswürfel!'],
      ['graefin', 'Mein Diamant! In meinem eigenen Kühler! Ich habe die ganze Zeit danebengesessen!'],
      ['melanie', 'Ein perfektes Versteck. Niemand sucht einen Diamanten im Champagner der Bestohlenen. Und wer den Kühler trägt, trägt die Beute.', 'hand']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 5); }
  });

  P.R29 = Object.assign({}, base, {
    nr: 29, title: 'Das Medaillon', kind: 'Logik', place: 'Aussichtswagen',
    type: 'decode',
    text: '<p>Jeder Buchstabe ist um einen anderen Wert verschoben. Der Wert steckt in einem <b>Schlüsselwort</b> (A = 0, B = 1, C = 2 …), das sich immer wiederholt. Das Schlüsselwort hast du in einem früheren Hinweis gelesen.</p><p>Verschieb jeden Buchstaben um den Wert seines Schlüsselbuchstabens <b>zurück</b>.</p>',
    cfg: {
      words: VWORDS,
      plain: VPLAIN,
      propagate: false,
      table: `${AE.Art.medallion()}<div class="abc-strip">${ABC.split('').map((c, i) => `<span><b>${c}</b>${i}</span>`).join('')}</div>`
    },
    hints: [
      H('michael', 'Das ist wie der Zettel aus Abteil 1, nur gemeiner: Hier hat jeder Buchstabe seinen eigenen Wert.'),
      H('melanie', 'Das Schlüsselwort ist ein Ort auf der Strecke, den nur Eingeweihte kennen. Es hat 8 Buchstaben.'),
      H('melanie', 'Das Schlüsselwort lautet FIRNLOCH. Der erste Buchstabe wird um F = 5 zurückgeschoben, der zweite um I = 8, und so weiter.')
    ],
    clue: 'K_MOTIV',
    after: [
      ['michael', '„Der Graf hat betrogen“?'],
      ['graefin', '… Mein verstorbener Mann. Er hat das Gletscherherz vor vielen Jahren von einem Goldschmied in Brienz bekommen. Billig. Sehr billig. Man sagt, der Mann ging danach bankrott.'],
      ['melanie', 'Ein Goldschmied mit den Initialen A. I. Und das Medaillon ist für seine Enkelin.', 'hand'],
      ['melanie', 'Dann gehörte das Gletscherherz früher einer anderen Familie. Und jemand aus dieser Familie wollte es zurückholen.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 5); }
  });

  P.R30 = Object.assign({}, base, {
    nr: 30, title: 'Das Kreuzverhör', kind: 'Logik', place: 'Aussichtswagen',
    type: 'crossexam',
    text: '<p>Alle erzählen noch einmal ihre Version. <b>Tippe auf die Aussage, die einem Hinweis widerspricht</b>, und dann auf den passenden Hinweis. Drei Runden.</p>',
    cfg: {
      rounds: [
        {
          who: 'graefin',
          statements: [
            { text: 'Ich sass die ganze Zeit an meinem Tisch im Speisewagen und habe mich nicht gerührt.' },
            { text: 'Niemand ausser mir kann meinen Tresorcode kennen. Ich tippe ihn immer mit dem Rücken zur Tür.', lie: true },
            { text: 'Lotte hat mir vor und gleich nach dem Stromausfall Champagner eingeschenkt.' }
          ],
          clues: ['K_SPIEGEL', 'K_DURCHDRUCK']
        },
        {
          who: 'koch',
          statements: [
            { text: 'Ich stand am Herd und habe die Suppe gerührt, die ganze Zeit.' },
            { text: 'Das Tablett ist gefallen, weil Lotte im Dunkeln dagegen gestossen ist. Sie war also an der Bar, das ist sicher.', lie: true },
            { text: 'Die Trüffel waren für die Sauce. Und ein ganz kleines bisschen für den Verkauf.' }
          ],
          clues: ['K_TABLETT']
        },
        {
          who: 'kellnerin',
          statements: [
            { text: 'Ich habe der Gräfin vorher und nachher Champagner eingeschenkt. Das hat sie selbst gesagt.' },
            { text: 'Im Dunkeln habe ich genau gesehen, wie die Gräfin aufgestanden und hinausgegangen ist.', lie: true },
            { text: 'Mein Krimi handelt von einer verschwundenen Torte, nicht von einem Diamanten.' }
          ],
          clues: ['K_FIRNLOCH', 'K_NOTLAMPE', 'K_ZEIT']
        }
      ]
    },
    hints: [
      H('michael', 'Hör genau hin. Irgendwer erzählt zu viel.'),
      H('melanie', 'Vergleiche jede Aussage mit dem, was wir über den Code, das Tablett und die Dunkelheit wissen.'),
      H('melanie', 'Achte darauf, wer etwas weiss, das man im Dunkeln gar nicht sehen konnte.')
    ],
    clue: 'K_WIDERSPRUCH',
    after: [
      ['melanie', 'Im Dunkeln konnte niemand sehen, wer aufsteht. Es war stockdunkel, im ganzen Zug.', 'hand'],
      ['melanie', 'Damit haben wir alles, was wir brauchen. Herr Falk, Frau Gräfin, meine Damen und Herren …'],
      ['michael', '(flüstert) Jetzt kommt der beste Teil.']
    ],
    onSolved: async (G) => { AE.Finale.start(G); }
  });
})();

/* ================= HINWEISE ================= */
Object.assign(AE.DATA.clues, {
  K_SPIEGEL: { title: 'Der Code im Spiegel', text: 'Der Tresorcode 3571 war im Spiegel gegenüber vom Tresor zu sehen. An der Tür standen heute Abend nur der Schaffner (Bett machen) und die Kellnerin (Abendtee).' },
  K_DURCHDRUCK: { title: 'Der Durchdruck', text: 'Auf einem Bestellblock des Speisewagens erschien der Durchdruck „3571 – Firnloch 23:47“. Jemand notierte Code und Zeit, bevor es passierte.' },
  K_TABLETT: { title: 'Das Tablett fiel von selbst', text: 'Das Tablett mit 16 cm Überhang fiel beim Ruck um 23:47 von selbst. Jemand hat es absichtlich so hingestellt. Das Scheppern beweist nicht, dass jemand an der Bar war.' },
  K_STRUMPF: { title: 'Lavendel in Probe 4', text: 'Probe 4 enthält dieselben Lavendelkristalle wie die Strumpfspur im Gang. Michael nahm die Proben der Reihe nach: Gräfin, Koch, Juwelier, Kellnerin, Schaffner, Herr Falk.' },
  K_EIS: { title: 'Der sinkende Eiswürfel', text: 'Das Gletscherherz war in einem Eiswürfel im Champagnerkühler der Gräfin eingefroren. Die Kellnerin hat den Kühler gefüllt und in den Aussichtswagen getragen.' },
  K_MOTIV: { title: 'Das Medaillon', text: '„DER GRAF HAT BETROGEN“. Das Gletscherherz gehörte früher einem Goldschmied „A. I.“ aus Brienz. Das Medaillon ist für seine Enkelin.' },
  K_WIDERSPRUCH: { title: 'Ein Widerspruch', text: 'Im Kreuzverhör behauptete jemand, im Dunkeln etwas gesehen zu haben. Doch es war im ganzen Zug stockdunkel.' }
});

/* ================= OFFENE FRAGEN ================= */
AE.DATA.questions.push(
  { id: 'Q16', text: 'Wo ist das Gletscherherz?', show: () => AE.state.chapter >= 5, done: () => AE.solved('R28'), answer: 'Eingefroren in einem Eiswürfel im Champagnerkühler.' },
  { id: 'Q17', text: 'Warum wurde das Gletscherherz gestohlen?', show: () => AE.state.chapter >= 5, done: () => AE.solved('R29'), answer: 'Der Graf hat einst einen Goldschmied aus Brienz betrogen.' }
);
AE.DATA.questions.find((q) => q.id === 'Q5').done = () => AE.solved('R24');
AE.DATA.questions.find((q) => q.id === 'Q5').answer = 'Durch den Spiegel gegenüber vom Tresor.';
AE.DATA.questions.find((q) => q.id === 'Q7').done = () => !!AE.state.caseSolved;
AE.DATA.questions.find((q) => q.id === 'Q7').answer = 'Gelöst! Siehe Auflösung.';

/* ================= STECKBRIEF-EINTRÄGE ================= */
AE.DATA.facts.push(
  { who: 'graefin', text: 'Ihr Code war im Spiegel zu sehen. Ihr verstorbener Mann soll einen Goldschmied aus Brienz betrogen haben.', show: () => AE.solved('R29') },
  { who: 'schaffner', text: 'Stand beim Bettenmachen an der Tür von Abteil 4.', show: () => AE.solved('R24') },
  { who: 'kellnerin', text: 'Brachte der Gräfin den Abendtee und stand dabei an der Tür von Abteil 4.', show: () => AE.solved('R24') },
  { who: 'kellnerin', text: 'Hat den Champagnerkühler der Gräfin gefüllt und in den Aussichtswagen getragen.', show: () => AE.solved('R28') }
);
