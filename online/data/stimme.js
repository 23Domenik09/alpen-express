/* Alpen-Express – Erzählerstimme im Intro.
   texte:    die Sätze des Erzählers (auch Untertitel).
   aufnahme: eigene Aufnahme als EINE Datei. Pro Satz eine Liste von Abschnitten
             [von, bis, Pause danach] in Sekunden. Fehlt die Aufnahme, spricht die Computerstimme. */
window.AE = window.AE || {};
AE.DATA = AE.DATA || {};
AE.DATA.stimme = {
  texte: [
    'Die Alpen, kurz vor Mitternacht. Der Alpen-Express ist auf seiner berühmtesten Fahrt – mit dem wertvollsten Diamanten der Schweiz an Bord.',
    'Doch im langen Firntunnel geht plötzlich das Licht aus …',
    '… und als es wieder hell wird, ist der Diamant verschwunden. Der Dieb ist noch an Bord.',
    'Zum Glück reisen Detektivin Melanie und Detektiv Michael mit. Hilf ihnen, Rätsel zu lösen, Hinweise zu sammeln und den Dieb zu entlarven!'
  ],
  aufnahme: {
    datei: 'assets/sounds/erzaehler/erzaehler.mp3',
    teile: [
      // „Die Alpen, kurz vor Mitternacht.“ | „Der Alpen-Express … Fahrt –“ | „mit dem … an Bord.“
      [[0.00, 2.00, 0.55], [2.32, 5.16, 0.3], [5.46, 8.15]],
      // „Doch im langen Firntunnel geht plötzlich das Licht aus …“
      [[8.50, 11.41]],
      // „… und als es wieder hell wird, ist der Diamant verschwunden.“ | „Der Dieb ist noch an Bord.“
      [[11.41, 14.50, 0.6], [14.66, 16.03]],
      // „Zum Glück reisen Detektivin Melanie und Detektiv Michael mit.“ | „Hilf ihnen, … zu entlarven!“
      [[16.24, 20.02, 0.45], [20.30, 24.86]]
    ]
  }
};
