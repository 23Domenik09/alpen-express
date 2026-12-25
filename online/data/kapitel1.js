/* Alpen-Express – Kapitel 1 „Licht aus im Tunnel“
   Inhalt (Dialoge, Rätsel, Hinweise) getrennt vom Code.
   Dialogzeilen: [Figur, Text] oder [Figur, Text, Pose]. */

AE.DATA.chapters = AE.DATA.chapters || {};
AE.DATA.scenes = AE.DATA.scenes || {};
AE.DATA.puzzles = AE.DATA.puzzles || {};
AE.DATA.clues = AE.DATA.clues || {};
AE.DATA.questions = AE.DATA.questions || [];
AE.DATA.facts = AE.DATA.facts || [];

/* ================= KAPITEL ================= */
AE.DATA.chapters[1] = {
  nr: 1,
  title: 'Licht aus im Tunnel',
  puzzles: ['R01', 'R02', 'R03', 'R04', 'R05'],
  startScene: 'speisewagen',
  wagons: {
    speise: { scene: 'speisewagen', open: () => true },
    schlaf: { scene: 'abteil4', open: () => AE.solved('R01'), locked: 'Erst mal die Uhr im Speisewagen ansehen, dann gehen wir zum Tatort.' }
  },
  lockedText: 'Dieser Wagen ist noch verschlossen. Da kommen wir später hin.',
  tutorial: [
    ['michael', 'So, Melanie. Licht wieder an, Diamant weg, alle durcheinander. Typischer Freitagabend.'],
    ['melanie', 'Der Zug hält erst am Ziel, Michael. Also ist der Dieb noch hier an Bord. Fangen wir an.'],
    ['michael', 'Kurze Einführung für dich: Oben siehst du den Zugplan. Tipp auf einen Wagen, um hinzugehen. Graue Wagen mit Schloss sind noch zu.'],
    ['michael', 'In der Szene kannst du Personen und Dinge antippen. Ein rotes Ausrufezeichen heisst: Da gibt es etwas Neues.'],
    ['michael', 'Und halt die Augen offen: Irgendwo glänzt immer eine Münze. Mit Münzen kaufst du Hinweise, wenn ein Rätsel klemmt.'],
    ['michael', 'Alles Wichtige landet im Notizbuch, oben beim roten Buch: Hinweise, Verdächtige und offene Fragen.'],
    ['melanie', 'Schau dir zuerst die Wanduhr über der Tür an. Sie ist stehengeblieben, als der Strom ausfiel.']
  ],
  objective: function () {
    if (!AE.solved('R01')) return ['Sieh dir die stehengebliebene Wanduhr über der Tür an.'];
    const list = [];
    if (!AE.solved('R02')) list.push('Untersuche den Tresor im Abteil der Gräfin (Schlafwagen).');
    if (!AE.solved('R03')) list.push('Frag den Schaffner nach seiner Passagierliste.');
    if (!AE.solved('R04')) list.push('Unter der Sitzbank im Speisewagen glitzert etwas.');
    if (list.length) return list;
    if (!AE.solved('R05')) return ['Wem gehört der Schlüsselbund auf der Bar?'];
    return ['Kapitel 1 ist gelöst!'];
  }
};

/* ================= SZENEN ================= */
AE.DATA.scenes.speisewagen = {
  wagon: 'speise',
  title: 'Speisewagen',
  art: () => AE.Art.sceneSpeisewagen(),
  ext: { top: '#efdfb6', bottom: 'url(#pCarpet)', art: () => AE.Art.ceilingSpeisewagen() },
  /* Gemaltes Bild (1536 × 1024): Tippflächen [x, y, Breite, Höhe] in Zeichenreihenfolge (spätere liegen oben),
     Münzen [x, y], Figuren: Mitte x, Oberkante y, Grösse s, unten abgeschnitten bei clip oder ausgeblendet (fade) */
  bild: {
    name: 'speisewagen',
    focusX: 820,
    overlay: () => AE.Art.clockHands(833, 213, 44, 11, 57),
    chars: [
      { id: 'schaffner', x: 1075, y: 318, s: 1.6, clip: 540 },
      { id: 'kellnerin', x: 1432, y: 345, s: 1.65, clip: 562 },
      { id: 'graefin', x: 690, y: 450, s: 1.9, clip: 712 }
    ],
    coins: { c_sw_sill: [398, 548], c_sw_bar: [1075, 905], c_sw_shelf: [1262, 288] },
    spots: {
      bank: [0, 800, 560, 224],
      fenster: [140, 185, 280, 250],
      tuer: [752, 285, 180, 460],
      uhr: [770, 150, 126, 126],
      graefin: [578, 452, 224, 262],
      kuehler: [455, 560, 128, 180],
      schaffner: [982, 320, 186, 220],
      lotte: [1336, 352, 196, 210],
      schluessel: [1290, 570, 170, 90]
    }
  },
  coins: [
    { id: 'c_sw_sill', x: 238, y: 295 },
    { id: 'c_sw_bar', x: 432, y: 548 },
    { id: 'c_sw_shelf', x: 584, y: 214 }
  ],
  hotspots: [
    {
      id: 'uhr', x: 288, y: 56, w: 74, h: 70,
      mark: () => !AE.solved('R01'),
      tap: async (G) => {
        if (AE.solved('R01')) {
          await G.say([['melanie', 'Die Uhr zeigt immer noch 23:57. Das Licht ging also um 23:47 aus.']]);
          return;
        }
        await G.say([
          ['kellnerin', 'Die Uhr ist stehengeblieben, als der Strom weg war. Aber Vorsicht: Die geht seit Wochen 10 Minuten vor.'],
          ['michael', 'Ein Rätsel! Mein erstes heute. Na ja … mein erstes überhaupt heute.']
        ]);
        if (G.once('tip_hints')) {
          await G.say([
            ['michael', 'Kleiner Tipp: Unten im Rätsel gibt es drei Hinweis-Knöpfe. Der erste ist von mir, die anderen zwei sind Melanies „Brillenblick“.'],
            ['michael', 'Hinweise kosten normalerweise eine Münze. Bei diesem ersten Rätsel ist mein Hinweis gratis. Und ein Fehlversuch kostet nur ein paar Punkte.']
          ]);
        }
        G.puzzle('R01');
      }
    },
    {
      id: 'graefin', x: 100, y: 236, w: 132, h: 160,
      mark: () => AE.solved('R01') && !AE.flag('talk_graefin1'),
      tap: async (G) => {
        if (!AE.solved('R01')) {
          await G.say([
            ['graefin', 'Mein Gletscherherz! Das wertvollste Juwel der Schweiz! Und Sie stehen da und starren in die Luft?'],
            ['melanie', 'Wir fangen bei der Uhr an, Frau Gräfin. Die Zeit ist unser erster Zeuge.']
          ]);
        } else if (!AE.flag('talk_graefin1')) {
          await G.say([
            ['graefin', 'Ich sass hier, an meinem Tisch, als es dunkel wurde. Lotte hatte mir eben Champagner eingeschenkt.'],
            ['graefin', 'Und kaum war das Licht wieder an, schenkte sie gleich nach. Wenigstens auf das Personal ist Verlass.'],
            ['melanie', 'Und der Diamant?'],
            ['graefin', 'Nach dem Essen habe ich ihn in den Tresor in meinem Abteil gelegt. Nummer 4. Den Code kenne nur ich!'],
            ['michael', 'Sagt sie. Das sagen alle.']
          ]);
          G.setFlag('talk_graefin1');
        } else if (AE.solved('R02') && !AE.flag('talk_graefin2')) {
          await G.say([
            ['graefin', 'Kein Aufbruch? Das heisst, jemand kennt meinen Code? Unmöglich! Ich habe ihn niemandem verraten!'],
            ['melanie', 'Manchmal verrät man etwas, ohne es zu merken.']
          ]);
          G.setFlag('talk_graefin2');
        } else {
          await G.say([
            ['graefin', 'Finden Sie mein Gletscherherz! Sonst lasse ich diesen Zug anhalten!'],
            ['michael', 'Der Zug hält erst am Ziel, Frau Gräfin. Hat der Lokführer ganz klar gesagt. Zweimal.']
          ]);
        }
      }
    },
    {
      id: 'lotte', x: 446, y: 236, w: 120, h: 140,
      mark: () => AE.solved('R01') && !AE.flag('talk_lotte1'),
      tap: async (G) => {
        if (!AE.solved('R01')) {
          await G.say([['kellnerin', 'Schauen Sie sich mal die Uhr über der Tür an. Die ist genau beim Stromausfall stehengeblieben.']]);
        } else if (!AE.flag('talk_lotte1')) {
          await G.say([
            ['kellnerin', 'Ich stand die ganze Zeit hier hinter der Bar. Plötzlich war es stockdunkel …'],
            ['kellnerin', '… und dann ist mir auch noch ein Tablett mit sechs Gläsern heruntergefallen. Gaston in der Küche hat geflucht wie ein Bergführer.'],
            ['michael', 'Sechs Gläser? Autsch.'],
            ['kellnerin', 'Das zieht man mir bestimmt vom Lohn ab. Und dabei spare ich doch für mein eigenes kleines Café.']
          ]);
          G.setFlag('talk_lotte1');
        } else {
          await G.say([['kellnerin', 'Möchten Sie etwas Warmes trinken? Geht aufs Haus. Heute Nacht kann das jeder brauchen.']]);
        }
      }
    },
    {
      id: 'schaffner', x: 272, y: 222, w: 110, h: 250,
      mark: () => AE.solved('R01') && !AE.solved('R03'),
      tap: async (G) => {
        if (!AE.flag('talk_schaffner1')) {
          await G.say([
            ['schaffner', 'Wäfler, Zugschaffner, seit 22 Jahren auf dieser Strecke. So etwas ist mir noch nie passiert!'],
            ['melanie', 'Wo waren Sie während des Stromausfalls, Herr Wäfler?'],
            ['schaffner', 'Auf meinem Posten. Im Schlafwagen-Gang. Wie immer!'],
            ['michael', '(leise) Für einen, der auf dem Posten war, sieht er ziemlich verschlafen aus.']
          ]);
          G.setFlag('talk_schaffner1');
          if (!AE.solved('R01')) return;
        }
        if (!AE.solved('R01')) {
          await G.say([['schaffner', 'Fragen Sie, was Sie wollen. Aber schauen Sie zuerst auf die Uhr, da steht die Tatzeit!']]);
        } else if (!AE.solved('R03')) {
          await G.say([
            ['melanie', 'Wer wohnt eigentlich wo im Schlafwagen?'],
            ['schaffner', 'Das steht auf meiner Passagierliste. Hier. Sie hat leider … etwas Kaffee abbekommen.'],
            ['michael', 'Etwas? Die Liste ist ein Kaffee mit etwas Papier drin.']
          ]);
          G.puzzle('R03');
        } else if (AE.solved('R04') && !AE.flag('talk_schaffner_knopf')) {
          await G.say([
            ['melanie', 'Herr Wäfler, fehlt Ihnen zufällig ein Knopf?'],
            ['schaffner', 'Ein Knopf? Ich … äh … der hält schon seit Wochen nicht richtig. Hat nichts zu bedeuten!'],
            ['michael', 'Sagt der Mann mit dem Loch in der Uniform.']
          ]);
          G.setFlag('talk_schaffner_knopf');
        } else {
          await G.say([['schaffner', 'Ich muss meine Runde machen. Das heisst … ich sollte. Eigentlich.']]);
        }
      }
    },
    {
      id: 'bank', x: 14, y: 520, w: 280, h: 130,
      mark: () => AE.solved('R01') && !AE.solved('R04'),
      tap: async (G) => {
        if (!AE.solved('R01')) {
          await G.say([['michael', 'Da unten glitzert etwas. Aber zuerst die Uhr, sagt Melanie.']]);
        } else if (!AE.solved('R04')) {
          await G.say([
            ['michael', 'Da unten glitzert etwas. Ich krieche mal drunter.'],
            ['michael', 'Wenn ich stecken bleibe: Sag meiner Mutter, ich war tapfer.']
          ]);
          G.puzzle('R04');
        } else {
          await G.say([['michael', 'Unter der Bank ist jetzt alles sauber. Na ja, sauberer. Da war ein Stück Käse von 1987.']]);
        }
      }
    },
    {
      id: 'schluessel', x: 528, y: 344, w: 64, h: 64,
      mark: () => AE.solved('R02') && AE.solved('R03') && AE.solved('R04') && !AE.solved('R05'),
      tap: async (G) => {
        if (AE.solved('R05')) {
          await G.say([['melanie', 'Der Generalschlüssel lag während der Tatzeit offen auf der Bar. Das merken wir uns.']]);
        } else if (!(AE.solved('R02') && AE.solved('R03') && AE.solved('R04'))) {
          await G.say([
            ['melanie', 'Ein Schlüsselbund auf der Bar. Interessant.'],
            ['michael', 'Sollen wir den einstecken?'],
            ['melanie', 'Später. Erst sammeln wir mehr Hinweise.']
          ]);
        } else {
          await G.say([
            ['schaffner', 'Mein Schlüsselbund! Ach, da liegt er ja. Die Etiketten sind abgefallen, und jetzt weiss ich nicht mehr, welcher wohin gehört.'],
            ['michael', 'Lassen Sie mich mal. Schlüssel sind mein Fachgebiet. Gleich nach Snacks.']
          ]);
          G.puzzle('R05');
        }
      }
    },
    {
      id: 'tuer', x: 284, y: 130, w: 82, h: 90,
      tap: async (G) => {
        if (AE.solved('R01')) G.goto('abteil4');
        else await G.say([['melanie', 'Dahinter liegt der Schlafwagen. Aber zuerst brauchen wir die genaue Tatzeit. Schau dir die Uhr an.']]);
      }
    },
    {
      id: 'fenster', x: 40, y: 116, w: 60, h: 120,
      tap: async (G) => {
        await G.say([['melanie', 'Draussen nur Schnee und Felsen. Und der Zug hält erst am Ziel. Der Dieb kann also nicht weg.']]);
      }
    },
    {
      id: 'kuehler', x: 228, y: 306, w: 48, h: 96,
      tap: async (G) => {
        await G.say([
          ['michael', 'Champagner im Eiskübel. Die Gräfin weiss, wie man reist.'],
          ['melanie', 'Das Eis ist schon halb geschmolzen. Die Nacht wird lang.']
        ]);
      }
    }
  ]
};

AE.DATA.scenes.abteil4 = {
  wagon: 'schlaf',
  title: 'Schlafwagen · Abteil 4',
  art: () => AE.Art.sceneAbteil4(),
  ext: { top: '#6b3e22', bottom: 'url(#pCarpet2)', art: () => AE.Art.ceilingAbteil() },
  bild: {
    name: 'abteil4',
    focusX: 950,
    overlay: () => AE.Art.signRight(1352, 790, 1.6, AE.state.chapter >= 2 ? 'Gang' : 'Speisewagen'),
    chars: [
      { id: 'juwelier', x: 1450, y: 280, h: 660 }
    ],
    coins: { c_ab_pillow: [330, 700], c_ab_lamp: [738, 66], c_ab_korb_bonus: [1108, 835] },
    spots: {
      bett: [0, 560, 700, 464],
      fenster: [455, 205, 370, 320],
      spiegel: [105, 110, 155, 350],
      tresor: [955, 310, 315, 270],
      tee: [705, 550, 180, 120],
      korb: [1050, 815, 120, 160],
      juwelier: [1330, 300, 206, 380],
      zurueck: [1340, 690, 196, 334]
    }
  },
  coins: [
    { id: 'c_ab_pillow', x: 120, y: 386 },
    { id: 'c_ab_lamp', x: 520, y: 44 }
  ],
  onEnter: async (G) => {
    if (G.once('visit_abteil4')) {
      await G.say([
        ['melanie', 'Das Abteil der Gräfin. Hier ist es passiert.'],
        ['michael', 'Schick. Mein Abteil hat einen Haken für die Jacke. Einen.']
      ]);
    }
  },
  hotspots: [
    {
      id: 'tresor', x: 440, y: 186, w: 160, h: 186,
      mark: () => !AE.solved('R02'),
      tap: async (G) => {
        if (AE.solved('R02')) {
          await G.say([['melanie', 'Keine Kratzer, keine Spuren. Wer das war, kannte den Code.']]);
          return;
        }
        await G.say([
          ['melanie', 'Im Prospekt des Zuges gibt es ein Foto genau von diesem Abteil.'],
          ['michael', 'Dann vergleichen wir mal. Was ist jetzt anders als auf dem Foto?']
        ]);
        G.puzzle('R02');
      }
    },
    {
      id: 'spiegel', x: 36, y: 94, w: 120, h: 156,
      tap: async (G) => {
        await G.say([
          ['melanie', 'Ein Spiegel, genau gegenüber vom Tresor. Ein seltsamer Platz dafür.'],
          ['michael', 'Vielleicht schaut die Gräfin sich gern beim Reichsein zu.']
        ]);
      }
    },
    {
      id: 'tee', x: 300, y: 396, w: 104, h: 50,
      tap: async (G) => {
        await G.say([
          ['melanie', 'Eine Teetasse, noch lauwarm. Die Gräfin lässt sich jeden Abend Tee bringen.'],
          ['michael', 'Mit Goldrand. Sogar die Tasse ist reicher als ich.']
        ]);
      }
    },
    {
      id: 'fenster', x: 186, y: 100, w: 216, h: 180,
      tap: async (G) => {
        await G.say([
          ['michael', 'Schnee, Berge, Dunkelheit. Hübsch. Und keine Chance, hier rauszuklettern.'],
          ['melanie', 'Das Fenster ist von innen verriegelt. Der Dieb kam und ging durch die Tür.']
        ]);
      }
    },
    {
      id: 'korb', x: 232, y: 486, w: 70, h: 92,
      tap: async (G) => {
        if (G.once('korb_coin') && G.coin('c_ab_korb_bonus', 268, 500)) {
          await G.say([['michael', 'Eine Münze im Papierkorb! Reiche Leute werfen sogar Geld weg.']]);
        } else {
          await G.say([['melanie', 'Zerknülltes Papier. Das sehen wir uns später genauer an.']]);
        }
      }
    },
    {
      id: 'bett', x: 0, y: 396, w: 210, h: 60,
      tap: async (G) => {
        await G.say([['michael', 'Das Bett ist unberührt. Die Gräfin war ja die ganze Zeit im Speisewagen.']]);
      }
    },
    {
      id: 'juwelier', x: 490, y: 400, w: 110, h: 200,
      mark: () => !AE.flag('talk_juwelier1'),
      tap: async (G) => {
        if (!AE.flag('talk_juwelier1')) {
          await G.say([
            ['juwelier', 'Sandoz, Juwelier aus Genf. Ein Drama, ein Drama! Das Gletscherherz – ich hätte es so gern einmal unter meiner Lupe gehabt.'],
            ['melanie', 'Wo waren Sie, als das Licht ausging, Herr Sandoz?'],
            ['juwelier', 'In meinem Abteil. Allein. Ich habe geschlafen. Na ja … fast.'],
            ['michael', 'Fast geschlafen ist wie fast gestohlen.'],
            ['juwelier', 'Wie bitte?!']
          ]);
          G.setFlag('talk_juwelier1');
        } else if (AE.solved('R03')) {
          await G.say([['juwelier', 'Ja, ich wohne direkt nebenan. Na und? Das ist doch kein Verbrechen! … Oder?']]);
        } else {
          await G.say([['juwelier', 'Wenn Sie mich brauchen: Ich habe nichts zu verbergen. Gar nichts. Wirklich.']]);
        }
      }
    },
    {
      id: 'zurueck', x: 0, y: 576, w: 120, h: 84,
      tap: async (G) => G.goto('speisewagen')
    }
  ]
};

/* ================= RÄTSEL ================= */
const H = (who, text) => ({ who, text });

AE.DATA.puzzles.R01 = {
  nr: 1, chapter: 1, title: 'Die stehengebliebene Uhr', kind: 'Zahlen', place: 'Speisewagen',
  points: 20, min: 10, penalty: 2, freeHints: 1,
  type: 'time4',
  text: '<p>Die Wanduhr ist beim Stromausfall stehengeblieben. Sie zeigt <b>23:57 Uhr</b>.</p><p>Die Kellnerin sagt: „Die Uhr geht <b>10 Minuten vor</b>.“</p><p><b>Um wie viel Uhr ging das Licht aus?</b> Stell die Zeit ein und tippe auf „Prüfen“.</p>',
  cfg: { answer: '2347', clock: [11, 57] },
  hints: [
    H('michael', 'Wenn eine Uhr vorgeht, war es in Wirklichkeit früher, nicht später.'),
    H('melanie', 'Die Uhr zeigt also zu viel an. Du musst etwas abziehen.'),
    H('melanie', 'Rechne: 23:57 minus 10 Minuten.')
  ],
  clue: 'K_ZEIT',
  after: [
    ['melanie', '23:47 Uhr. Damit haben wir die Tatzeit.', 'hand'],
    ['michael', 'Notiert! Und jetzt?'],
    ['melanie', 'Jetzt der Tatort. Der Schlafwagen ist offen: Tipp oben im Zugplan auf „Schlaf“ oder hier auf die Tür.']
  ]
};

AE.DATA.puzzles.R02 = {
  nr: 2, chapter: 1, title: 'Spuren am Tresor', kind: 'Suchbild', place: 'Abteil 4',
  points: 20, min: 10, penalty: 2,
  type: 'spotdiff',
  text: '<p>Das erste Bild ist das Foto aus dem Prospekt, das zweite zeigt den Tresor jetzt.</p><p><b>Finde die 5 Unterschiede.</b> Tippe sie in einem der beiden Bilder an.</p>',
  cfg: {
    before: () => AE.Art.safeCompare(false),
    after: () => AE.Art.safeCompare(true),
    w: 300, h: 220,
    diffs: [
      { x: 155, y: 110, r: 26 },
      { x: 55, y: 52, r: 32 },
      { x: 258, y: 126, r: 40 },
      { x: 55, y: 122, r: 20 },
      { x: 180, y: 200, r: 24 }
    ]
  },
  hints: [
    H('michael', 'Schau zuerst aufs Grosse und dann in die Ecken.'),
    H('melanie', 'Ein Unterschied ist im Tresor selbst, die anderen vier sind im Raum rundherum.'),
    H('melanie', 'Achte auf das Bild an der Wand, die Regale links und rechts und den Boden.')
  ],
  clue: 'K_TRESOR',
  after: [
    ['melanie', 'Und das Wichtigste ist das, was fehlt: Kratzer. Keine einzige Aufbruchspur.'],
    ['melanie', 'Der Tresor wurde mit dem richtigen Code geöffnet.', 'hand'],
    ['michael', 'Und die Abteiltür war abgeschlossen, sagt die Gräfin. Der Dieb brauchte also auch einen Schlüssel.']
  ]
};

AE.DATA.puzzles.R03 = {
  nr: 3, chapter: 1, title: 'Der verschmierte Abteilplan', kind: 'Logik', place: 'Speisewagen',
  points: 20, min: 10, penalty: 2,
  type: 'assign',
  text: '<p>Wer wohnt in welchem Abteil? <b>Abteil 1</b> liegt direkt beim Speisewagen.</p><ol><li>Die Gräfin wollte Ruhe: Ihr Abteil liegt am Wagenende, <b>nicht</b> beim Speisewagen.</li><li>Der Juwelier wohnt <b>direkt neben</b> der Gräfin.</li><li>Michael: „Wir haben eine <b>gerade</b> Nummer!“</li></ol><p>Tippe eine Person an und dann ein Abteil.</p>',
  cfg: {
    slots: [
      { id: 'a1', label: '◂ Speise\u00ADwagen', art: () => AE.Art.compartmentDoor(1) },
      { id: 'a2', label: ' ', art: () => AE.Art.compartmentDoor(2) },
      { id: 'a3', label: ' ', art: () => AE.Art.compartmentDoor(3) },
      { id: 'a4', label: 'Wagen\u00ADende ▸', art: () => AE.Art.compartmentDoor(4) }
    ],
    chips: [
      { id: 'graefin', label: 'Gräfin', art: () => AE.Art.portrait('graefin') },
      { id: 'juwelier', label: 'Juwelier', art: () => AE.Art.portrait('juwelier') },
      { id: 'mm', label: 'Melanie & Michael', art: () => AE.Art.duo() },
      { id: 'fremder', label: 'Fremder', art: () => AE.Art.portrait('fremder') }
    ],
    solution: { a1: 'fremder', a2: 'mm', a3: 'juwelier', a4: 'graefin' }
  },
  hints: [
    H('michael', 'Fang bei der Gräfin an, da ist es am klarsten.'),
    H('melanie', 'Das Wagenende ohne Speisewagen ist Abteil 4. Dort wohnt die Gräfin.'),
    H('melanie', 'Neben Abteil 4 liegt nur Abteil 3. Welche gerade Nummer ist dann noch frei für uns?')
  ],
  clue: 'K_ABTEILE',
  after: [
    ['melanie', 'Der Juwelier wohnt also direkt neben der Gräfin.', 'hand'],
    ['michael', 'Praktisch. Für einen Dieb, meine ich.'],
    ['melanie', 'Und der Fremde wohnt ganz vorne beim Speisewagen. Den haben wir noch gar nicht gesehen.']
  ]
};

AE.DATA.puzzles.R04 = {
  nr: 4, chapter: 1, title: 'Unter der Sitzbank', kind: 'Suchbild', place: 'Speisewagen',
  points: 20, min: 10, penalty: 2,
  type: 'hidden',
  text: '<p>Michael liegt unter der Sitzbank und leuchtet mit der Taschenlampe.</p><p><b>Finde die 6 Gegenstände</b> aus der Liste.</p>',
  cfg: {
    art: () => AE.Art.underBench(),
    w: 500, h: 420,
    items: [
      { id: 'muenze', label: 'Münze', x: 90, y: 330, r: 32, coin: true },
      { id: 'korken', label: 'Korken', x: 210, y: 250, r: 32 },
      { id: 'nadel', label: 'Haarnadel', x: 330, y: 340, r: 32 },
      { id: 'zuendholz', label: 'Zündholz', x: 420, y: 220, r: 32 },
      { id: 'ring', label: 'Serviettenring', x: 140, y: 170, r: 32 },
      { id: 'knopf', label: 'Messingknopf', x: 380, y: 110, r: 32 }
    ]
  },
  hints: [
    H('michael', 'Ganz schön staubig hier unten. Schau auch in die dunklen Ecken neben den Beinen der Bank.'),
    H('melanie', 'Zwei Dinge liegen links, zwei in der Mitte und zwei rechts.'),
    H('melanie', 'Der Messingknopf liegt oben rechts beim Rand der Bank, das Zündholz etwas tiefer rechts.')
  ],
  clue: 'K_KNOPF',
  after: [
    ['michael', 'Geschafft! Und eine Münze hab ich auch gefunden. Die behalte ich als Gefahrenzulage.'],
    ['melanie', 'Ein Messingknopf mit Flügelrad. So einen trägt man an einer Uniform der Bahn.'],
    ['michael', 'Und wer trägt hier eine Uniform?']
  ]
};

AE.DATA.puzzles.R05 = {
  nr: 5, chapter: 1, title: 'Der Schlüsselbund', kind: 'Logik', place: 'Speisewagen',
  points: 20, min: 10, penalty: 2,
  type: 'assign',
  text: '<p>Vier Schlüssel ohne Etikett. Welcher passt zu welchem Wagen?</p><ol><li>Die <b>Messingschlüssel</b> gehören zu den Wagen für Fahrgäste: Schlafwagen und Aussichtswagen.</li><li>Der Küchenschlüssel ist <b>kurz</b>.</li><li>Der Schlafwagenschlüssel ist <b>länger</b> als der Aussichtswagenschlüssel.</li></ol><p>Tippe einen Schlüssel an und dann eine Tür.</p>',
  cfg: {
    slots: [
      { id: 'kueche', label: 'Küche', art: () => AE.Art.doorIcon('kueche') },
      { id: 'schlaf', label: 'Schlaf­wagen', art: () => AE.Art.doorIcon('schlaf') },
      { id: 'gepaeck', label: 'Gepäck­wagen', art: () => AE.Art.doorIcon('gepaeck') },
      { id: 'aussicht', label: 'Aussichts­wagen', art: () => AE.Art.doorIcon('aussicht') }
    ],
    chips: [
      { id: 'ml', label: 'Messing, lang', art: () => AE.Art.key(true, true) },
      { id: 'mk', label: 'Messing, kurz', art: () => AE.Art.key(false, true) },
      { id: 'el', label: 'Eisen, lang', art: () => AE.Art.key(true, false) },
      { id: 'ek', label: 'Eisen, kurz', art: () => AE.Art.key(false, false) }
    ],
    solution: { schlaf: 'ml', aussicht: 'mk', kueche: 'ek', gepaeck: 'el' }
  },
  hints: [
    H('michael', 'Sortier die Schlüssel zuerst nach Metall: Messing und Eisen.'),
    H('melanie', 'Regel 1 teilt sie in zwei Paare: Die Messingschlüssel gehören zu Schlafwagen und Aussichtswagen, die Eisenschlüssel zu Küche und Gepäckwagen.'),
    H('melanie', 'Bei den Messingschlüsseln entscheidet Regel 3, bei den Eisenschlüsseln Regel 2.')
  ],
  clue: 'K_SCHLUESSEL',
  after: [
    ['schaffner', 'Donnerwetter! Danke.'],
    ['kellnerin', 'Der Bund lag schon lange da. Seit halb zwölf bestimmt. Herr Wäfler hat ihn liegen lassen, als er Kaffee holte.'],
    ['schaffner', 'Ähm. Ja. Um 23:55 habe ich ihn … wieder geholt. Glaube ich.'],
    ['melanie', 'Also lag der Generalschlüssel während der Tatzeit offen auf der Bar. Jeder im Speisewagen hätte ihn nehmen können.', 'hand'],
    ['michael', 'Und dann hätte er ihn heimlich zurückgelegt. Frech!'],
    ['melanie', 'Wir haben die Tatzeit, wissen, wie der Tresor geöffnet wurde, und wie der Dieb ins Abteil kam. Jetzt nehmen wir uns den ganzen Schlafwagen vor.']
  ],
  onSolved: async (G) => { G.chapterEnd(1); }
};

/* ================= HINWEISE FÜRS NOTIZBUCH ================= */
Object.assign(AE.DATA.clues, {
  K_ZEIT: { title: 'Tatzeit: 23:47 Uhr', text: 'Die Wanduhr im Speisewagen blieb beim Stromausfall stehen. Sie geht 10 Minuten vor: Das Licht ging um 23:47 Uhr aus.' },
  K_TRESOR: { title: 'Kein Aufbruch', text: 'Am Tresor gibt es keine Kratzer und keine Aufbruchspuren. Er wurde mit dem richtigen Code geöffnet.' },
  K_ABTEILE: { title: 'Abteilplan', text: '1: der Fremde · 2: Melanie & Michael · 3: Juwelier Sandoz · 4: Gräfin. Der Juwelier wohnt direkt neben der Gräfin.' },
  K_KNOPF: { title: 'Ein Messingknopf', text: 'Unter einer Sitzbank im Speisewagen lag ein abgerissener Messingknopf mit Flügelrad, wie an einer Bahn-Uniform.' },
  K_SCHLUESSEL: { title: 'Der Generalschlüssel', text: 'Der Schlüsselbund des Schaffners lag von 23:30 bis 23:55 Uhr unbeaufsichtigt auf der Bar. Damit hätte jeder die Abteiltür der Gräfin öffnen können.' }
});

/* ================= OFFENE FRAGEN ================= */
AE.DATA.questions.push(
  { id: 'Q1', text: 'Um wie viel Uhr ging das Licht aus?', show: () => true, done: () => AE.solved('R01'), answer: 'Um 23:47 Uhr.' },
  { id: 'Q2', text: 'Wie wurde der Tresor geöffnet?', show: () => AE.solved('R01'), done: () => AE.solved('R02'), answer: 'Mit dem richtigen Code, ohne Gewalt.' },
  { id: 'Q3', text: 'Wer wohnt wo im Schlafwagen?', show: () => AE.solved('R01'), done: () => AE.solved('R03'), answer: '1 Fremder, 2 Melanie & Michael, 3 Juwelier, 4 Gräfin.' },
  { id: 'Q4', text: 'Wie kam der Dieb durch die verschlossene Abteiltür?', show: () => AE.solved('R02'), done: () => AE.solved('R05'), answer: 'Der Generalschlüssel lag offen auf der Bar.' },
  { id: 'Q5', text: 'Woher kannte der Dieb den Tresorcode?', show: () => AE.solved('R02'), done: () => false },
  { id: 'Q6', text: 'Wem gehört der Messingknopf?', show: () => AE.solved('R04'), done: () => false },
  { id: 'Q7', text: 'Wer hat das Gletscherherz gestohlen?', show: () => true, done: () => false }
);

/* ================= STECKBRIEF-EINTRÄGE ================= */
AE.DATA.facts.push(
  { who: 'graefin', text: 'Stolz, theatralisch, liebt Champagner.', show: () => true },
  { who: 'graefin', text: 'Alibi: sass während des Stromausfalls an ihrem Tisch im Speisewagen. Die Kellnerin schenkte ihr kurz vorher und gleich nachher Champagner ein.', show: () => AE.flag('talk_graefin1') },
  { who: 'graefin', text: 'Behauptet: Den Tresorcode kennt nur sie.', show: () => AE.flag('talk_graefin1') },

  { who: 'schaffner', text: 'Seit 22 Jahren auf dieser Strecke. Hat den Generalschlüssel für alle Wagen.', show: () => true },
  { who: 'schaffner', text: 'Alibi: „Auf meinem Posten im Schlafwagen-Gang.“ Wirkt allerdings ziemlich verschlafen.', show: () => AE.flag('talk_schaffner1') },
  { who: 'schaffner', text: 'Unter einer Bank lag ein Messingknopf wie an seiner Uniform. Er wird nervös, wenn man danach fragt.', show: () => AE.solved('R04') },
  { who: 'schaffner', text: 'Liess seinen Schlüsselbund von 23:30 bis 23:55 Uhr auf der Bar liegen.', show: () => AE.solved('R05') },

  { who: 'juwelier', text: 'Eitel, nervös, immer mit Lupe im Auge.', show: () => true },
  { who: 'juwelier', text: 'Alibi: allein in seinem Abteil, hat „fast“ geschlafen. Wollte das Gletscherherz unbedingt einmal sehen.', show: () => AE.flag('talk_juwelier1') },
  { who: 'juwelier', text: 'Wohnt in Abteil 3, direkt neben der Gräfin.', show: () => AE.solved('R03') },

  { who: 'koch', text: 'Temperamentvoll, flucht gern auf Französisch. Noch nicht befragt.', show: () => true },
  { who: 'koch', text: 'Hat laut der Kellnerin während des Stromausfalls in der Küche lautstark geflucht.', show: () => AE.flag('talk_lotte1') },

  { who: 'kellnerin', text: 'Freundlich, aufmerksam, hilfsbereit.', show: () => true },
  { who: 'kellnerin', text: 'Alibi: stand hinter der Bar. Im Dunkeln fiel ihr ein Tablett mit sechs Gläsern herunter.', show: () => AE.flag('talk_lotte1') },
  { who: 'kellnerin', text: 'Spart für ein eigenes kleines Café.', show: () => AE.flag('talk_lotte1') },

  { who: 'fremder', text: 'Hut, Mantel, spricht kaum. Wurde seit dem Stromausfall nicht gesehen.', show: () => true },
  { who: 'fremder', text: 'Wohnt in Abteil 1, direkt beim Speisewagen.', show: () => AE.solved('R03') }
);
