/* Alpen-Express – Figuren und Zugplan (Inhalt, kein Code) */
AE.DATA.chars = {
  melanie:   { name: 'Melanie', side: 'right' },
  michael:   { name: 'Michael', side: 'right' },
  graefin:   { name: 'Gräfin von Tschudenberg', side: 'left' },
  schaffner: { name: 'Schaffner Wäfler', side: 'left' },
  juwelier:  { name: 'Juwelier Sandoz', side: 'left' },
  koch:      { name: 'Koch Moret', side: 'left' },
  kellnerin: { name: 'Kellnerin Lotte', side: 'left' },
  fremder:   { get name() { return AE.state && AE.solved('R20') && AE.state.chapter >= 5 ? 'Henri Falk' : 'Der Fremde'; }, side: 'left' },
  erzaehler: { name: 'Erzähler', side: 'none' }
};

/* Reihenfolge der Steckbriefe im Notizbuch */
AE.DATA.suspects = [
  { id: 'graefin',   title: 'Gräfin Adelheid von Tschudenberg', role: 'Besitzerin des „Gletscherherzens“' },
  { id: 'schaffner', title: 'Ernst Wäfler',     role: 'Zugschaffner' },
  { id: 'juwelier',  title: 'Viktor Sandoz',    role: 'Juwelier aus Genf' },
  { id: 'koch',      title: 'Gaston Moret',     role: 'Koch' },
  { id: 'kellnerin', title: 'Lotte Imhof',      role: 'Kellnerin' },
  { id: 'fremder',
    title: () => (AE.solved('R20') ? 'Henri Falk' : '???'),
    role: () => (AE.solved('R20') ? 'Detektiv der Firnhorn-Versicherung' : 'Geheimnisvoller Fremder') }
];

/* Wagen von vorne nach hinten */
AE.DATA.train = [
  { id: 'lok',      name: 'Lokomotive',     short: 'Lok' },
  { id: 'gepaeck',  name: 'Gepäckwagen',    short: 'Gepäck' },
  { id: 'kueche',   name: 'Küche',          short: 'Küche' },
  { id: 'speise',   name: 'Speisewagen',    short: 'Speise' },
  { id: 'schlaf',   name: 'Schlafwagen',    short: 'Schlaf' },
  { id: 'aussicht', name: 'Aussichtswagen', short: 'Aussicht' }
];
