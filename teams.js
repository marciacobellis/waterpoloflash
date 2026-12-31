// Club inventati e schermata di scelta squadre.
const CLUBS = [
  { name: 'Polpi', cap: '#8a3fd1', ink: '#ffffff' },
  { name: 'Tritoni', cap: '#128a52', ink: '#ffffff' },
  { name: 'Granchi', cap: '#ff8a1f', ink: '#1b1030' },
  { name: 'Gabbiani', cap: '#ffffff', ink: '#10194a' },
  { name: 'Orche', cap: '#16161c', ink: '#ffffff' },
  { name: 'Coralli', cap: '#ff6fae', ink: '#1b1030' },
];
const Teams = {
  pick: { home: 3, away: 0 },   // indici in CLUBS
  club(team) { return CLUBS[this.pick[team]]; },

  draw() {
    for (const team of ['home', 'away']) {
      $('pick-' + team).replaceChildren(...CLUBS.map((c, i) => {
        const b = document.createElement('button');
        b.innerHTML = `<i style="background:${c.cap}"></i>${c.name}`;
        b.setAttribute('aria-pressed', this.pick[team] === i);
        b.disabled = this.pick[team === 'home' ? 'away' : 'home'] === i;  // niente doppioni
        b.onclick = () => { this.pick[team] = i; this.draw(); };
        return b;
      }));
    }
    this.names();
  },
  names() {
    for (const team of ['home', 'away']) $('name-' + team).textContent = this.club(team).name;
  },
  show(open) {
    game.menu = open;
    $('menu').hidden = !open;
  },
};
Teams.draw();
Teams.show(true);
$('play').onclick = e => { e.target.blur(); Teams.show(false); game.score = { home: 0, away: 0 }; Match.reset(); game.kickoff('home'); };
$('teams').onclick = e => { e.target.blur(); if (game.mode === 'cpu') Teams.show(true); };
