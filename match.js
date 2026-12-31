// Tempi di gioco, pausa, energia e sostituzioni.
const Match = {
  QUARTERS: 4, LENGTH: 120,          // secondi per tempo (modificabile)
  q: 1, t: 120, over: false,
  field: [], bench: [], chosen: null,

  reset() {
    this.q = 1; this.t = this.LENGTH; this.over = false; this.chosen = null;
    const home = game.team('home').filter(p => !p.isKeeper);
    const names = ['Ferri', 'Lodi', 'Sala', 'Riva', 'Conti', 'Neri'];
    home.forEach((p, i) => Object.assign(p, { cap: i + 2, label: names[i], energy: 100 }));
    game.team('away').forEach(p => p.energy = 100);
    this.bench = [3, 4, 5].map(i => ({ cap: i + 2, label: names[i], energy: 100 }));
    this.field = home;
    this.close();
  },

  tick(dt) {
    for (const p of game.players) p.energy = Math.max(0, p.energy - (p.sprinting ? 1 : 0.3) * dt);
    this.bench.forEach(b => b.energy = Math.min(100, b.energy + 1.5 * dt));
    this.t -= dt;
    if (this.t > 0) return;
    if (this.q < this.QUARTERS) {
      this.q++; this.t = this.LENGTH;
      game.kickoff(this.q % 2 ? 'home' : 'away');
      game.say(this.q + '° tempo');
    } else {
      this.t = 0; this.over = true;
      this.open();
    }
  },

  hud() {
    const s = Math.ceil(this.t);
    $('qtime').textContent = `${this.q}° tempo ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  },

  open() {
    if (game.mode === 'guest' || !$('home').hidden || !$('menu').hidden) return;
    game.menu = true;
    game.charge = {};
    keys.home = {};
    $('pause-menu').hidden = false;
    $('pause-title').textContent = this.over ? 'Fine partita' : 'Time out';
    $('pause-score').textContent = `${Teams.club('home').name} ${game.score.home} - ${game.score.away} ${Teams.club('away').name}`;
    $('resume').textContent = this.over ? 'Rivincita' : 'Riprendi';
    this.draw();
  },

  close() { $('pause-menu').hidden = true; game.menu = !$('menu').hidden; },

  // Cambi: clicca chi esce, poi chi entra (solo contro il computer)
  draw() {
    $('subs').hidden = this.over || game.mode !== 'cpu';
    const card = (p, out) => {
      const b = document.createElement('button');
      b.textContent = `${p.cap} ${p.label}: ${Math.round(p.energy)}%`;
      b.setAttribute('aria-pressed', this.chosen === p);
      b.onclick = () => {
        if (out) this.chosen = p;
        else if (this.chosen) {
          const a = this.chosen, old = { cap: a.cap, label: a.label, energy: a.energy };
          Object.assign(a, { cap: p.cap, label: p.label, energy: p.energy, stamina: CONFIG.stamina.max });
          Object.assign(p, old);
          this.chosen = null;
        }
        this.draw();
      };
      return b;
    };
    $('on-field').replaceChildren(...this.field.map(p => card(p, true)));
    $('on-bench').replaceChildren(...this.bench.map(p => card(p, false)));
  },
};

$('resume').onclick = e => {
  e.target.blur();
  if (Match.over) { game.score = { home: 0, away: 0 }; Match.reset(); game.kickoff('home'); }
  else Match.close();
};
$('pause').onclick = e => { e.target.blur(); Match.open(); };
addEventListener('keydown', e => {
  if (e.code !== 'KeyP' && e.code !== 'Escape') return;
  if (e.target.tagName === 'INPUT') return;
  if ($('pause-menu').hidden) Match.open();
  else if (!Match.over) Match.close();
});
$('pause-menu').addEventListener('keydown', e => { if (!['KeyP', 'Escape'].includes(e.code)) e.stopPropagation(); });
Match.reset();
