/* Alpen-Express – Dialoge: Comic-Sprechblasen mit Figurenporträt */
(function () {
  const D = AE.Dialog = {};
  let queue = [], resolveFn = null, typing = null, full = '', active = false, current = Promise.resolve();

  D.isActive = () => active;

  /* lines: [[who, text, pose?], …] → Promise, wenn alle Zeilen durch sind */
  D.play = function (lines) {
    // Spricht gerade noch jemand, zuerst ausreden lassen (sonst ginge der erste Dialog verloren und das Spiel bliebe stehen)
    if (active) return current.then(() => D.play(lines));
    current = new Promise((resolve) => {
      if (!lines || !lines.length) { resolve(); return; }
      queue = lines.map((l) => Array.isArray(l) ? { who: l[0], text: l[1], pose: l[2] } : l);
      resolveFn = resolve;
      active = true;
      AE.$('#dialog-block').hidden = false;
      next();
    });
    return current;
  };

  function next() {
    const box = AE.$('#dialog');
    if (!queue.length) {
      box.hidden = true;
      AE.$('#dialog-block').hidden = true;
      active = false;
      const r = resolveFn; resolveFn = null;
      r && r();
      return;
    }
    const line = queue.shift();
    const ch = AE.DATA.chars[line.who] || { name: line.who, side: 'left' };
    box.className = ch.side === 'right' ? 'right' : (ch.side === 'none' ? 'narrator' : '');
    const por = box.querySelector('.dlg-portrait');
    if (ch.side === 'none') { por.className = 'dlg-portrait none'; por.innerHTML = ''; }
    else {
      por.className = 'dlg-portrait';
      por.innerHTML = line.pose === 'hand' ? AE.Art.full(line.who, { pose: 'hand' }) : AE.Art.portrait(line.who, { pose: line.pose });
    }
    box.querySelector('.dlg-name').textContent = typeof ch.name === 'function' ? ch.name() : ch.name;
    box.hidden = false;
    // Animation neu starten
    box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
    typeText(line.text);
  }

  function typeText(text) {
    const el = AE.$('#dialog .dlg-text');
    const nextMark = AE.$('#dialog .dlg-next');
    full = text;
    let i = 0;
    el.textContent = '';
    nextMark.style.visibility = 'hidden';
    clearInterval(typing);
    typing = setInterval(() => {
      i += 2;
      el.textContent = full.slice(0, i);
      if (i % 6 === 0) AE.Audio.sfx('blip');
      if (i >= full.length) finishTyping();
    }, 28);
  }
  function finishTyping() {
    clearInterval(typing);
    typing = null;
    AE.$('#dialog .dlg-text').textContent = full;
    AE.$('#dialog .dlg-next').style.visibility = 'visible';
  }

  function advance(e) {
    if (!active) return;
    e && e.preventDefault();
    if (typing) { finishTyping(); return; }
    AE.Audio.sfx('tap');
    next();
  }

  document.addEventListener('DOMContentLoaded', () => {
    AE.$('#dialog-block').addEventListener('click', advance);
    AE.$('#dialog').addEventListener('click', advance);
  });
})();
