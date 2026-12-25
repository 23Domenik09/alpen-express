/* Alpen-Express – Extras: Freischaltungen, Galerie, Minispiele und Bonusrätsel (Inhalt, kein Code) */
AE.DATA.extras = {
  /* Ab dieser Punktzahl wird das Extra frei (der Hauptfall braucht keine Punkte) */
  unlocks: [
    { id: 'galerie', points: 150, title: 'Figuren-Galerie', text: 'Alle Figuren mit ihren Steckbriefen.' },
    { id: 'koffer', points: 300, title: 'Koffer stapeln', text: 'Minispiel: Pack das Gepäcknetz ganz voll.' },
    { id: 'B1', points: 450, title: 'Bonusrätsel 1', text: 'Die Begegnung am Albula.' },
    { id: 'weichen', points: 600, title: 'Weichen stellen', text: 'Minispiel: Bring den Zug ans richtige Ziel.' },
    { id: 'B2', points: 750, title: 'Bonusrätsel 2', text: 'Michaels Westentaschen.' },
    { id: 'kueche', points: 900, title: 'Gerichte zusammen\u00ADstellen', text: 'Minispiel: Jeder Gast bekommt das passende Essen.' },
    { id: 'B3', points: 1000, title: 'Bonusrätsel 3', text: 'Das Reiseplakat.' }
  ],

  /* Galerie: Melanie und Michael (die Verdächtigen kommen aus dem Notizbuch) */
  heroes: [
    { id: 'melanie', title: 'Detektivin Melanie', role: 'Detektivin', facts: [
      'Kurze, blond-graue Haare, randlose Brille, beiger Trenchcoat.',
      'Trägt immer eine Lupe an einer Kette.',
      'Bemerkt Details, die alle anderen übersehen. Ihre Tipps heissen „Brillenblick“.',
      'Hebt die Hand, wenn ein Rätsel gelöst ist.'
    ] },
    { id: 'michael', title: 'Detektiv Michael', role: 'Detektiv', facts: [
      'Dreitagebart, Brille mit blauen Bügeln, weinroter Kapuzenpullover.',
      'Seine Weste hat 14 Taschen: Werkzeug, Notizblock und vor allem Snacks.',
      'Öffnet Schlösser, kriecht unter Sitzbänke und befragt das Personal.',
      'Hat für jede Lage einen lockeren Spruch.'
    ] }
  ],

  /* Koffer stapeln: Raster (b × h) und Gepäckstücke [Breite, Höhe, Farbe]. Jedes Level geht genau auf. */
  koffer: [
    { w: 4, h: 3, intro: 'Vier Koffer, ein Gepäcknetz. Das schaffst du mit links.',
      pieces: [[2, 2, '#8a4a2a'], [1, 2, '#2f5d8a'], [2, 2, '#6a7a3a'], [1, 2, '#b4372f']] },
    { w: 5, h: 4, intro: 'Die Gräfin reist nie mit wenig Gepäck.',
      pieces: [[2, 3, '#8a4a2a'], [2, 2, '#2f5d8a'], [1, 3, '#6a7a3a'], [2, 1, '#b4372f'], [3, 1, '#c99a3b'], [1, 2, '#5a3a6a']] },
    { w: 6, h: 4, intro: 'Ganz schön eng. Und wem gehört eigentlich die Hutschachtel?',
      pieces: [[3, 2, '#8a4a2a'], [1, 4, '#2f5d8a'], [2, 2, '#6a7a3a'], [3, 1, '#b4372f'], [1, 3, '#c99a3b'], [3, 1, '#5a3a6a'], [1, 1, '#d77a9a']] }
  ],

  /* Weichen stellen: Gleisplan mit Weichen (sw), Stationen (end) und Halten (stop).
     Der Zug fährt von "start" los. Ziel erreichen, gesperrte Gleise meiden, Pflichthalte anfahren. */
  weichen: [
    { intro: 'Der Express soll nach Pontresina. Tippe auf die Weichen, dann auf „Abfahrt“.',
      target: 'C', must: [], blocked: [],
      nodes: {
        start: { x: 30, y: 180, next: 's1' },
        s1: { x: 140, y: 180, sw: ['s2', 's3'] },
        s2: { x: 280, y: 100, sw: ['A', 'B'] },
        s3: { x: 280, y: 260, sw: ['C', 'D'] },
        A: { x: 520, y: 50, end: 'Davos' },
        B: { x: 520, y: 140, end: 'Klosters' },
        C: { x: 520, y: 220, end: 'Pontresina' },
        D: { x: 520, y: 310, end: 'Tirano' }
      } },
    { intro: 'Erst die Post abholen, dann nach Bergün. Achtung: Ein Gleis ist verschüttet!',
      target: 'C', must: ['post'], blocked: [['s2', 's3']],
      nodes: {
        start: { x: 30, y: 200, next: 's1' },
        s1: { x: 110, y: 200, sw: ['s2', 'post'] },
        s2: { x: 220, y: 110, sw: ['A', 's3'] },
        post: { x: 220, y: 290, stop: 'Post', next: 's3' },
        s3: { x: 340, y: 200, sw: ['B', 's4'] },
        s4: { x: 440, y: 280, sw: ['D', 'C'] },
        A: { x: 540, y: 50, end: 'Chur' },
        B: { x: 540, y: 140, end: 'Filisur' },
        D: { x: 540, y: 230, end: 'Preda' },
        C: { x: 540, y: 330, end: 'Bergün' }
      } },
    { intro: 'Nach St. Moritz, mit Halt bei der Post. Und um die Lawine herum!',
      target: 'Z', must: ['post'], blocked: [['s4', 's7']],
      nodes: {
        start: { x: 20, y: 190, next: 's1' },
        s1: { x: 90, y: 190, sw: ['s3', 's2'] },
        s2: { x: 180, y: 100, sw: ['s4', 'post'] },
        s3: { x: 180, y: 280, sw: ['s5', 's4'] },
        post: { x: 280, y: 40, stop: 'Post', next: 's6' },
        s4: { x: 290, y: 190, sw: ['s7', 's6'] },
        s5: { x: 290, y: 320, sw: ['X', 's7'] },
        s6: { x: 400, y: 90, sw: ['A', 's7'] },
        s7: { x: 420, y: 240, sw: ['B', 'Z'] },
        A: { x: 540, y: 40, end: 'Samedan' },
        B: { x: 540, y: 160, end: 'Celerina' },
        Z: { x: 540, y: 270, end: 'St. Moritz' },
        X: { x: 540, y: 340, end: 'Abstellgleis' }
      } }
  ],

  /* Gerichte zusammenstellen: jedem Gast genau ein Gericht. ok = Gerichte, die zum Wunsch passen. Jedes Level hat genau eine Lösung. */
  kueche: [
    { intro: 'Drei Gäste, drei Teller. Gaston schaut dir über die Schulter.',
      dishes: { ris: 'Trüffelrisotto', for: 'Forelle blau', roe: 'Rösti mit Bratwurst' },
      guests: [
        { who: 'graefin', wish: 'Bitte nur etwas mit Trüffel.', ok: ['ris'] },
        { who: 'juwelier', wish: 'Fisch? Niemals.', ok: ['ris', 'roe'] },
        { who: 'michael', wish: 'Ich nehme, was übrig bleibt.', ok: ['ris', 'for', 'roe'] }
      ] },
    { intro: 'Vier Bestellungen auf einmal. Lies die Wünsche genau!',
      dishes: { fon: 'Käsefondue', sup: 'Bündner Gerstensuppe', sal: 'Nüsslisalat mit Ei', ges: 'Zürcher Geschnetzeltes' },
      guests: [
        { who: 'schaffner', wish: 'Etwas Warmes, aber bitte ohne Käse.', ok: ['sup', 'ges'] },
        { who: 'kellnerin', wish: 'Vegetarisch, bitte.', ok: ['fon', 'sal'] },
        { who: 'fremder', wish: '… Kalt.', ok: ['sal'] },
        { who: 'juwelier', wish: 'Fleisch. Aber keine Suppe, die tropft auf die Krawatte.', ok: ['ges'] }
      ] },
    { intro: 'Der grosse Abschiedsabend. Fünf Gäste, fünf Gerichte.',
      dishes: { cap: 'Capuns', pol: 'Polenta mit Pilzen', fo2: 'Forelle blau', mer: 'Meringue mit Doppelrahm', nus: 'Engadiner Nusstorte' },
      guests: [
        { who: 'graefin', wish: 'Etwas Süsses. Aber keine Nüsse, davon bekomme ich Flecken.', ok: ['mer'] },
        { who: 'juwelier', wish: 'Nichts Kaltes und kein Fleisch.', ok: ['pol', 'fo2'] },
        { who: 'melanie', wish: 'Ich hätte gern Fisch.', ok: ['fo2'] },
        { who: 'michael', wish: 'Hauptsache süss!', ok: ['mer', 'nus'] },
        { who: 'koch', wish: 'Ich esse, was übrig bleibt. Wie immer.', ok: ['cap', 'pol', 'fo2', 'mer', 'nus'] }
      ] }
  ]
};

/* ================= BONUSRÄTSEL ================= */
(function () {
  const P = AE.DATA.puzzles;
  const H = (who, text) => ({ who, text });
  const base = { chapter: 0, bonus: true, points: 40, min: 20, penalty: 4 };

  // Begegnung: Alpen-Express ab 20:00 mit 60 km/h; um 20:30 sind 30 km gefahren, 60 km fehlen.
  // Beide zusammen 100 km/h → 36 min → Treffpunkt 21:06.
  P.B1 = Object.assign({}, base, {
    nr: 'B1', title: 'Die Begegnung am Albula', kind: 'Mathe', place: 'Bonus',
    type: 'choice',
    text: '<p>Der Alpen-Express fährt um <b>20:00</b> in Chur ab, mit <b>60 km/h</b>. Die Strecke bis St. Moritz ist <b>90 km</b> lang.</p><p>Um <b>20:30</b> fährt in St. Moritz ein Gegenzug los, mit <b>40 km/h</b>, auf derselben Strecke.</p><p><b>Um wie viel Uhr kreuzen sich die beiden Züge?</b></p>',
    cfg: {
      cols: 2,
      options: [
        { id: 'a', label: '20:54', why: 'So wäre es, wenn beide um 20:00 losfahren würden. Der Gegenzug startet aber später.' },
        { id: 'b', label: '21:00', why: 'Rechne nach, wie weit der Express um 20:30 schon gefahren ist.' },
        { id: 'c', label: '21:06' },
        { id: 'd', label: '21:15', why: 'Zu spät. Beide Züge fahren ja aufeinander zu.' }
      ],
      answer: 'c'
    },
    hints: [
      H('michael', 'Zwei Züge, eine Strecke. Hoffentlich gibt es ein Ausweichgleis!'),
      H('melanie', 'Um 20:30 ist der Express schon 30 km weit. Es fehlen noch 60 km.'),
      H('melanie', 'Ab 20:30 kommen sich die Züge jede Stunde 100 km näher. Wie lange brauchen sie für 60 km?')
    ]
  });

  // Snacks: Schokolade s, Nüsse 2s, Kekse s + 3 → 4s + 3 = 23 → s = 5, Nüsse = 10.
  P.B2 = Object.assign({}, base, {
    nr: 'B2', title: 'Michaels Westentaschen', kind: 'Logik', place: 'Bonus',
    type: 'keypad',
    text: '<p>In Michaels Westentaschen stecken <b>23 Snacks</b>: Schokoriegel, Nusspäckchen und Kekse.</p><p>Es sind <b>doppelt so viele Nusspäckchen wie Schokoriegel</b> und <b>3 Kekse mehr als Schokoriegel</b>.</p><p><b>Wie viele Nusspäckchen hat Michael dabei?</b></p>',
    cfg: { answer: '10', max: 2, wrongMsg: 'Michael zählt nach … nein, das stimmt nicht.' },
    hints: [
      H('michael', 'Ich habe nachgezählt. Zweimal. Dann habe ich einen Keks gegessen und musste neu anfangen.'),
      H('melanie', 'Nenne die Zahl der Schokoriegel S. Dann gibt es 2 × S Nüsse und S + 3 Kekse.'),
      H('melanie', 'S + 2S + S + 3 = 23. Also ist 4 × S = 20.')
    ]
  });

  P.B3 = Object.assign({}, base, {
    nr: 'B3', title: 'Das Reiseplakat', kind: 'Schiebepuzzle', place: 'Bonus',
    points: 50, min: 25, penalty: 5,
    type: 'slide',
    text: '<p>Das alte Reiseplakat des Alpen-Express ist in 15 Teile zerfallen. Tippe ein Teil neben der Lücke an, um es zu verschieben.</p><p><b>Setz das Plakat wieder zusammen.</b></p>',
    cfg: { n: 4, seed: 2026, moves: 140, art: () => AE.Art.poster() },
    hints: [
      H('michael', 'Fünfzehn Teile! Beim letzten Mal waren es neun, und das war schon knapp.'),
      H('melanie', 'Löse zuerst die oberste Reihe, dann die zweite. Danach bleibt ein 2-Reihen-Rätsel übrig.'),
      H('melanie', 'Die letzten zwei Reihen löst du Spalte für Spalte von links nach rechts.')
    ]
  });
})();
