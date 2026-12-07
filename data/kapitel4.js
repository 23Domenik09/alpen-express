/* Alpen-Express – Kapitel 4 „Unter Dampf“
   Inhalt (Dialoge, Rätsel, Hinweise) getrennt vom Code. */

AE.DATA.chapters[4] = {
  nr: 4,
  title: 'Unter Dampf',
  puzzles: ['R18', 'R19', 'R20', 'R21', 'R22', 'R23'],
  startScene: 'lok',
  wagons: {
    lok: { scene: 'lok', open: () => true },
    speise: { scene: 'speisewagen', open: () => true },
    schlaf: { scene: 'gang', open: () => true },
    kueche: { scene: 'kueche', open: () => true },
    gepaeck: { scene: 'gepaeck', open: () => true }
  },
  lockedText: 'Der Aussichtswagen ist noch verschlossen.',
  intro: [
    ['michael', 'Die Lokomotive! Heiss, laut, und überall Hebel. Ich fass nichts an. Versprochen.'],
    ['melanie', 'Der Lokführer hat uns fünf Minuten gegeben. Er sagt, die Strecke kennt niemand so gut wie seine Maschine.'],
    ['melanie', 'Der Fahrtenschreiber links zeichnet jede Fahrt auf. Fangen wir dort an.']
  ],
  objective: function () {
    const list = [];
    if (!AE.solved('R18')) list.push('Lies den Fahrtenschreiber auf der Lok.');
    if (!AE.solved('R19')) list.push('Hilf beim Manometer auf der Lok.');
    if (!AE.solved('R20')) list.push('Am Telegrafen auf der Lok kommt ein Telegramm an.');
    if (!AE.solved('R22')) list.push('Im Kohlentender der Lok glänzt etwas.');
    if (!AE.solved('R21')) list.push('Vergleiche in Abteil 3 die Kopie mit dem echten Diamanten.');
    if (list.length) return list;
    if (!AE.solved('R23')) return ['Frag den Schaffner im Speisewagen nach den Wegen im Zug.'];
    return ['Kapitel 4 ist gelöst!'];
  },
  outro: [],

  scenes: {
    speisewagen: {
      chars: [{ id: 'schaffner', x: 1075, y: 318, s: 1.6, clip: 540 }],
      hotspots: [
        {
          id: 'schaffner',
          hide: () => false,
          mark: () => ['R18', 'R19', 'R20', 'R21', 'R22'].every((id) => AE.solved(id)) && !AE.solved('R23'),
          tap: async (G) => {
            if (AE.solved('R23')) { await G.say([['schaffner', 'Ich kenne jeden Meter dieses Zuges. Fragen Sie nur.']]); return; }
            if (!['R18', 'R19', 'R20', 'R21', 'R22'].every((id) => AE.solved(id))) {
              await G.say([['schaffner', 'Ich bin wieder hellwach, versprochen. Wenn Sie etwas über die Wege im Zug wissen wollen, fragen Sie mich, wenn Sie so weit sind.']]);
              return;
            }
            await G.say([
              ['melanie', 'Herr Wäfler, wie weit ist es von den einzelnen Plätzen bis zum Abteil 4?'],
              ['schaffner', 'Von der Bar 25 Meter, vom Tisch der Gräfin 28, von der Küche 35, vom Gepäckwagen 60. Und von Abteil 3 nur 3 Meter.'],
              ['michael', 'Im Dunkeln und auf Strümpfen läuft man langsam. Ich schätze einen halben Meter pro Sekunde.'],
              ['melanie', 'Und das Licht war genau drei Minuten aus. Rechnen wir.']
            ]);
            G.puzzle('R23');
          }
        }
      ]
    },
    gang: {
      hotspots: [
        { id: 'schaffner', hide: () => true }
      ]
    },
    abteil3: {
      hotspots: [
        {
          id: 'koffer',
          mark: () => !AE.solved('R21'),
          tap: async (G) => {
            if (AE.solved('R21')) { await G.say([['melanie', 'Die Kopie ist gut, aber nicht gut genug. Die Gräfin hat sie selbst bestellt.']]); return; }
            await G.say([
              ['melanie', 'Herr Sandoz, ich möchte Ihre Kopie mit diesem Foto vergleichen. Es zeigt das echte Gletscherherz unter der Lupe.'],
              ['juwelier', 'Bitte sehr. Sie werden keinen Unterschied finden. Ich bin der Beste in Genf!'],
              ['michael', 'Und der Bescheidenste.']
            ]);
            G.puzzle('R21');
          }
        }
      ]
    }
  }
};

/* ================= SZENE: Lokomotive ================= */
AE.DATA.scenes.lok = {
  wagon: 'lok',
  title: 'Lokomotive',
  svgChars: true,
  art: () => AE.Art.room({
    wall: '#3a2a20', floor: '#2a1d14', ceiling: '#4a3a30',
    props: [
      ['window', [270, 170, 250, 290]], ['shelf', [0, 480, 380, 260]], ['plain', [600, 60, 500, 260]],
      ['shelf', [1215, 280, 321, 320]], ['table', [0, 220, 260, 230]]
    ],
    extra: () => `<rect x="296" y="420" width="94" height="80" rx="40" fill="#e8601a" stroke="#3a2a20" stroke-width="3"/>${[255, 300, 345, 390].map((x) => `<circle cx="${x}" cy="90" r="20" fill="#f3ead6" stroke="#c99a3b" stroke-width="4"/>`).join('')}` + AE.Art.signRight(470, 600, 1, 'Gepäckwagen')
  }),
  ext: { top: '#4a3a30', bottom: '#2a1d14' },
  bild: {
    name: 'lokomotive',
    focusX: 760,
    overlay: () => AE.Art.signRight(1352, 880, 1.6, 'Gepäckwagen'),
    chars: [],
    coins: { c_l_lampe: [205, 180], c_l_sofa: [250, 920], c_l_tuch: [1460, 700] },
    spots: {
      fenster: [270, 170, 250, 290],
      fahrtenschreiber: [0, 220, 260, 240],
      telegraf: [0, 480, 380, 260],
      manometer: [600, 60, 500, 260],
      feuer: [760, 640, 230, 200],
      schaufel: [1180, 470, 170, 380],
      tender: [1215, 280, 321, 320],
      gepaeck: [1340, 870, 196, 154]
    }
  },
  coins: [],
  hotspots: [
    {
      id: 'fahrtenschreiber',
      mark: () => !AE.solved('R18'),
      tap: async (G) => {
        if (AE.solved('R18')) { await G.say([['melanie', 'Von 23:47 bis 23:50 im Dunkeln. Auf jeder einzelnen Fahrt.']]); return; }
        await G.say([
          ['michael', 'Der Fahrtenschreiber. Eine Linie, die rauf und runter geht. Wie mein Blutzucker.'],
          ['melanie', 'Er zeigt die Geschwindigkeit im Tunnel. Und der Lokführer hat uns etwas Wichtiges verraten: Unter 30 km/h lädt der Achsgenerator nicht, dann geht das Licht aus.']
        ]);
        G.puzzle('R18');
      }
    },
    {
      id: 'manometer',
      mark: () => !AE.solved('R19'),
      tap: async (G) => {
        if (AE.solved('R19')) { await G.say([['michael', '42. Die Antwort auf alles. Auch auf Dampfdruck, offenbar.']]); return; }
        await G.say([
          ['michael', 'Der Heizer hat eine Liste mit Druckwerten. Den nächsten Wert braucht er sofort, sonst pfeift der Kessel.'],
          ['melanie', 'Und dafür erzählt er uns, wer die Strecke so gut kennt wie er.']
        ]);
        G.puzzle('R19');
      }
    },
    {
      id: 'telegraf',
      mark: () => !AE.solved('R20'),
      tap: async (G) => {
        if (AE.solved('R20')) { await G.say([['melanie', 'Henri Falk, Versicherungsdetektiv. Der stille Herr hat endlich einen Namen.']]); return; }
        await G.say([
          ['michael', 'Der Telegraf tickt! Kurz, lang, kurz … Da kommt ein Telegramm an.'],
          ['melanie', 'Adressiert an „Abteil 1“. Das ist der Fremde. Schreiben wir mit.']
        ]);
        G.puzzle('R20');
      }
    },
    {
      id: 'tender',
      mark: () => !AE.solved('R22'),
      tap: async (G) => {
        if (AE.solved('R22')) { await G.say([['michael', 'Mehr Kohle als Glühbirnen. Jetzt jedenfalls.']]); return; }
        await G.say([
          ['melanie', 'Da, zwischen der Kohle. Etwas Glänzendes, in ein Tuch gewickelt.'],
          ['michael', 'Ich wusste, ich hätte Handschuhe einpacken sollen. Die Brocken klemmen. Ich muss sie geschickt verschieben, damit es unten rausfällt.']
        ]);
        G.puzzle('R22');
      }
    },
    { id: 'feuer', tap: async (G) => G.say([['michael', 'Wer hier etwas verbrennt, ist es los. Gut, dass der Dieb den Diamanten nicht verbrennen kann.']]) },
    { id: 'schaufel', tap: async (G) => G.say([['melanie', 'Eine Kohlenschaufel. Der Heizer schaufelt jede Viertelstunde nach.']]) },
    { id: 'fenster', tap: async (G) => G.say([['michael', 'Schienen, Schnee, und vorne gleich wieder ein Tunnel. Ich hasse Tunnel inzwischen.']]) },
    { id: 'gepaeck', tap: async (G) => G.goto('gepaeck') }
  ]
};

/* ================= RÄTSEL ================= */
(function () {
  const H = (who, text) => ({ who, text });
  const P = AE.DATA.puzzles;
  const base = { chapter: 4, points: 50, min: 25, penalty: 5 };
  const MORSE = AE.Art.MORSE;
  const morseWords = (plain) => plain.split(' ').map((w) => w.split('').map((c) => MORSE[c]));

  P.R18 = Object.assign({}, base, {
    nr: 18, title: 'Der Fahrtenschreiber', kind: 'Mathe', place: 'Lokomotive',
    type: 'time4',
    text: `<p>Der Zug fährt um <b>23:44</b> mit <b>60 km/h</b> in den Tunnel. Nach <b>3 km</b> beginnt die Steilstrecke „Firnloch“: <b>1 km</b> lang, nur <b>20 km/h</b>. Unter 30 km/h geht das Licht aus.</p><p><b>Wann geht das Licht wieder an?</b></p>${AE.Art.tachoStrip()}`,
    cfg: { answer: '2350', clock: [11, 44] },
    hints: [
      H('michael', '60 km/h heisst: 1 km pro Minute. Praktisch!'),
      H('melanie', 'Rechne zuerst aus, wann die Steilstrecke beginnt. Das sollte dir bekannt vorkommen.'),
      H('melanie', 'Das Firnloch beginnt um 23:47. Bei 20 km/h braucht man für 1 km genau 3 Minuten.')
    ],
    clue: 'K_FIRNLOCH',
    after: [
      ['melanie', '23:47 bis 23:50. Genau die Zeit des Stromausfalls.', 'hand'],
      ['michael', 'Und das passiert auf jeder Fahrt? Jedes Mal an derselben Stelle?'],
      ['melanie', 'Jedes Mal. Wer das wusste, konnte den Diebstahl auf die Sekunde planen.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 4); }
  });

  P.R19 = Object.assign({}, base, {
    nr: 19, title: 'Das Manometer', kind: 'Zahlen', place: 'Lokomotive',
    type: 'keypad',
    text: '<p>Der Heizer braucht den nächsten Druckwert:</p><p style="font-size:1.4em;text-align:center"><b>2 – 6 – 12 – 20 – 30 – ?</b></p>',
    cfg: { answer: '42', max: 3, art: () => AE.Art.gauges(), wrongMsg: 'Der Kessel pfeift empört.' },
    hints: [
      H('michael', 'Schau mal, wie gross die Sprünge sind.'),
      H('melanie', 'Die Abstände zwischen den Zahlen wachsen gleichmässig.'),
      H('melanie', '+4, +6, +8, +10 … und dann?')
    ],
    clue: 'K_STRECKE',
    after: [
      ['michael', 'Der Heizer sagt: Vom Firnloch weiss kaum jemand. Die Fahrgäste merken nur, dass kurz das Licht flackert.'],
      ['melanie', 'Aber wer die Strecke oft fährt, kennt es genau: der Schaffner, der Koch, die Kellnerin … und die Gräfin, die jedes Jahr mitfährt.', 'hand']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 4); }
  });

  P.R20 = Object.assign({}, base, {
    nr: 20, title: 'Das Telegramm', kind: 'Logik', place: 'Lokomotive',
    type: 'decode',
    text: '<p>Ein Telegramm im Morsecode. Lies jedes Zeichen in der Tabelle nach. <b>Gleiche Zeichen</b> bekommen automatisch denselben Buchstaben.</p>',
    cfg: {
      words: morseWords('FALK STOP VERDACHT GRAEFIN BESTAETIGEN STOP FIRNHORN'),
      plain: 'FALK STOP VERDACHT GRAEFIN BESTAETIGEN STOP FIRNHORN',
      propagate: true,
      tokClass: 'morse',
      table: AE.Art.morseTable()
    },
    hints: [
      H('michael', 'Kurz, lang … wie mein Schlaf diese Nacht.'),
      H('melanie', 'Jedes Kästchen ist ein Buchstabe. Ein Punkt ist kurz, ein Strich lang. Fang mit den kurzen Zeichen an.'),
      H('melanie', 'Das erste Wort ist ein Name mit 4 Buchstaben. Das zweite Wort steht in Telegrammen für einen Punkt.')
    ],
    clue: 'K_FALK',
    after: [
      ['michael', '„Falk, Stop, Verdacht Gräfin bestätigen, Stop, Firnhorn.“ Firnhorn? Wie die Versicherung!'],
      ['fremder', '(steht plötzlich hinter Ihnen) … Also gut. Sie haben es herausgefunden.'],
      ['fremder', 'Henri Falk, Detektiv der Firnhorn-Versicherung. Die Gräfin hat ihren Diamanten vor drei Wochen höher versichert. Wir dachten, sie will einen Diebstahl vortäuschen.'],
      ['michael', 'Er kann ja reden!'],
      ['fremder', 'Während des Stromausfalls sass ich im Aussichtswagen, direkt an der Tür zum Schlafwagen. Sie blieb zu, ich hätte es gehört. Der Dieb kam also vom anderen Ende: vom Speisewagen her.'],
      ['melanie', 'Das passt zur Strumpfspur im Lavendelpulver.', 'hand']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 4); }
  });

  P.R21 = Object.assign({}, base, {
    nr: 21, title: 'Echt oder falsch?', kind: 'Bilderrätsel', place: 'Abteil 3',
    type: 'spotdiff',
    text: '<p>Unter Melanies Lupe: links ein Foto des echten Gletscherherzens, rechts die Kopie aus dem Koffer. <b>Finde die 6 Unterschiede.</b></p>',
    cfg: {
      labels: ['Echtes Gletscherherz (Foto)', 'Kopie aus dem Koffer'],
      before: () => AE.Art.diamond(false),
      after: () => AE.Art.diamond(true),
      w: 300, h: 220,
      diffs: [
        { x: 150, y: 158, r: 18 },
        { x: 128, y: 98, r: 16 },
        { x: 174, y: 100, r: 18 },
        { x: 215, y: 63, r: 18 },
        { x: 150, y: 204, r: 22 },
        { x: 204, y: 148, r: 16 }
      ]
    },
    hints: [
      H('michael', 'Für mich sehen die gleich aus. Darum hab ich ja dich.'),
      H('melanie', 'Zwei Unterschiede sind in der Mitte des Steins, einer ganz unten.'),
      H('melanie', 'Das echte Gletscherherz hat einen winzigen Einschluss, der wie eine Schneeflocke aussieht.')
    ],
    clue: 'K_KOPIE_GRAEFIN',
    after: [
      ['melanie', 'Sechs Unterschiede, Herr Sandoz. Und ganz unten: Ihre eigene Signatur statt der des alten Goldschmieds.'],
      ['juwelier', '… Ich gebe auf. Die Gräfin hat die Kopie bei mir bestellt. Sie wollte den echten Stein heimlich verkaufen und die Kopie behalten, damit niemand merkt, dass sie pleite ist.'],
      ['michael', 'Und dann wird ihr der echte Stein gestohlen, bevor sie ihn verkaufen kann. Das nenn ich Pech.'],
      ['melanie', 'Pech, oder jemand wusste genau, wann der Stein im Tresor liegt.', 'hand']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 4); }
  });

  P.R22 = Object.assign({}, base, {
    nr: 22, title: 'Im Kohlentender', kind: 'Schiebepuzzle', place: 'Lokomotive',
    type: 'blocks',
    text: '<p>Die Kohlebrocken lassen sich nur in ihrer Längsrichtung schieben. <b>Schieb das eingewickelte Ding unten hinaus.</b></p>',
    cfg: {
      w: 6, h: 6, exit: { side: 'bottom', col: 2 },
      pieces: [
        { id: 'T', x: 2, y: 0, len: 2, dir: 'v', target: true },
        { id: 'b', x: 0, y: 1, len: 2, dir: 'h' },
        { id: 'c', x: 5, y: 1, len: 2, dir: 'v' },
        { id: 'd', x: 0, y: 4, len: 2, dir: 'h' },
        { id: 'e', x: 1, y: 2, len: 3, dir: 'h' },
        { id: 'f', x: 4, y: 1, len: 3, dir: 'v' },
        { id: 'g', x: 4, y: 5, len: 2, dir: 'h' },
        { id: 'h', x: 3, y: 0, len: 2, dir: 'h' },
        { id: 'i', x: 1, y: 3, len: 2, dir: 'h' },
        { id: 'j', x: 0, y: 2, len: 2, dir: 'v' }
      ],
      board: (w, h) => `<rect x="-8" y="-8" width="${w + 16}" height="${h + 16}" rx="10" fill="#1a1a1e"/>`,
      pieceArt: (p, w, h) => AE.Art.coalPiece(p, w, h)
    },
    hints: [
      H('michael', 'Ich wusste, ich hätte Handschuhe einpacken sollen.'),
      H('melanie', 'Der lange waagrechte Brocken in der Mitte muss ganz nach rechts.'),
      H('melanie', 'Dafür müssen zuerst die zwei senkrechten Brocken rechts aus dem Weg. Der lange davon muss nach unten.')
    ],
    clue: 'K_BIRNE',
    after: [
      ['michael', 'Plumps! Ein Tuch … und darin eine Glühbirne!'],
      ['melanie', 'Die Birne der Notlampe aus dem Schlafwagen. Hier sollte sie niemand finden.', 'hand'],
      ['michael', 'Der Heizer sagt, heute Abend waren nur zwei Leute auf der Lok: Um 22:30 hat Lotte Kaffee gebracht, und um 23:00 kam der Schaffner auf seinem Kontrollgang vorbei.'],
      ['melanie', 'Beide kurz vor dem Tunnel. Interessant.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 4); }
  });

  P.R23 = Object.assign({}, base, {
    nr: 23, title: 'Drei Minuten im Dunkeln', kind: 'Mathe', place: 'Speisewagen',
    type: 'multi',
    text: '<p>Im Dunkeln schafft man <b>0,5 m pro Sekunde</b>. Den Tresor öffnen dauert <b>60 s</b>. Hin und zurück muss alles in <b>180 s</b> passen.</p><p>Wege bis zum Abteil 4: Bar 25 m · Tisch der Gräfin 28 m · Küche 35 m · Gepäckwagen 60 m · Abteil 3: 3 m.</p><p><b>Von wo aus konnte man es schaffen?</b></p>',
    cfg: {
      options: [
        { id: 'bar', label: 'Bar (25 m)' },
        { id: 'tisch', label: 'Tisch der Gräfin (28 m)' },
        { id: 'kueche', label: 'Küche (35 m)' },
        { id: 'gepaeck', label: 'Gepäckwagen (60 m)' },
        { id: 'abteil3', label: 'Abteil 3 (3 m)' }
      ],
      answer: ['bar', 'tisch', 'abteil3'],
      wrongMsg: 'Rechne für jeden Ort nach: hin und zurück, plus die Zeit am Tresor.'
    },
    hints: [
      H('michael', 'Hin UND zurück, vergiss das nicht!'),
      H('melanie', 'Weg mal 2, geteilt durch 0,5, plus 60 Sekunden. Was über 180 liegt, fällt weg.'),
      H('melanie', 'Rechne die Küche: 2 × 35 = 70 m, das sind 140 s, plus 60 s = 200 s. Zu lang.')
    ],
    clue: 'K_WEG',
    after: [
      ['melanie', 'Bar 160 Sekunden, Tisch der Gräfin 172, Abteil 3 nur 72. Küche und Gepäckwagen fallen weg.', 'hand'],
      ['michael', 'Also: jemand aus dem Speisewagen, oder der Juwelier von nebenan.'],
      ['fremder', '(tippt an seinen Hut) Die Tür zum Aussichtswagen ist jetzt offen. Dort finden Sie, was die Nacht übrig gelassen hat.'],
      ['melanie', 'Dann ist es Zeit für den letzten Wagen.']
    ],
    onSolved: async (G) => { await AE.DATA.finishIfDone(G, 4); }
  });
})();

/* ================= HINWEISE ================= */
Object.assign(AE.DATA.clues, {
  K_FIRNLOCH: { title: 'Das Firnloch', text: 'Das Licht geht auf JEDER Fahrt an derselben Stelle aus, von 23:47 bis 23:50 (Steilstrecke „Firnloch“). Wer das wusste, konnte den Diebstahl planen.' },
  K_STRECKE: { title: 'Wer kennt das Firnloch?', text: 'Vom Firnloch wissen nur Leute, die die Strecke oft fahren: der Schaffner, der Koch, die Kellnerin und die Gräfin, die jedes Jahr mitfährt.' },
  K_FALK: { title: 'Henri Falk', text: 'Der Fremde ist Henri Falk, Detektiv der Firnhorn-Versicherung. Er sass im Aussichtswagen: Die Tür zum Schlafwagen blieb zu. Der Täter kam vom Speisewagen-Ende.' },
  K_KOPIE_GRAEFIN: { title: 'Die Kopie der Gräfin', text: 'Die Glaskopie hat die Gräfin selbst bestellt. Sie wollte den echten Diamanten heimlich verkaufen. Auf dem echten Stein steht die Signatur „A.I. Brienz“.' },
  K_BIRNE: { title: 'Die Birne im Kohlentender', text: 'Die Glühbirne der Notlampe lag im Kohlentender der Lok. Besuch auf der Lok gab es nur um 22:30 (Lotte mit Kaffee) und um 23:00 (Schaffner auf Kontrollgang).' },
  K_WEG: { title: 'Drei Minuten im Dunkeln', text: 'Nur wer im Speisewagen (Bar, Tisch der Gräfin) oder in Abteil 3 war, schaffte den Weg zum Tresor und zurück rechtzeitig.' }
});

/* ================= OFFENE FRAGEN ================= */
AE.DATA.questions.push(
  { id: 'Q14', text: 'Wer war um 22:30 und um 23:00 auf der Lok?', show: () => AE.solved('R22'), done: () => AE.solved('R22'), answer: 'Lotte (Kaffee) und der Schaffner (Kontrollgang).' },
  { id: 'Q15', text: 'Von wo aus konnte man den Diebstahl in drei Minuten schaffen?', show: () => AE.solved('R18'), done: () => AE.solved('R23'), answer: 'Von der Bar, vom Tisch der Gräfin oder aus Abteil 3.' }
);

/* ================= STECKBRIEF-EINTRÄGE ================= */
AE.DATA.facts.push(
  { who: 'fremder', text: 'Ist Henri Falk, Detektiv der Firnhorn-Versicherung. Verdächtigt die Gräfin, einen Diebstahl vorzutäuschen.', show: () => AE.solved('R20') },
  { who: 'fremder', text: 'Sass während des Stromausfalls im Aussichtswagen an der Tür zum Schlafwagen. Die Tür blieb zu.', show: () => AE.solved('R20') },
  { who: 'graefin', text: 'Hat die Glaskopie selbst bestellt, um den echten Stein heimlich zu verkaufen.', show: () => AE.solved('R21') },
  { who: 'graefin', text: 'Kennt das Firnloch: Sie fährt die Strecke jedes Jahr.', show: () => AE.solved('R19') },
  { who: 'juwelier', text: 'Hat die Kopie im Auftrag der Gräfin gemacht.', show: () => AE.solved('R21') },
  { who: 'kellnerin', text: 'Brachte um 22:30 Kaffee auf die Lok. Kennt das Firnloch.', show: () => AE.solved('R22') },
  { who: 'schaffner', text: 'War um 23:00 auf Kontrollgang auf der Lok. Kennt das Firnloch.', show: () => AE.solved('R22') },
  { who: 'koch', text: 'Kennt das Firnloch. Aus der Küche wäre der Weg zum Tresor aber zu weit gewesen.', show: () => AE.solved('R23') }
);
