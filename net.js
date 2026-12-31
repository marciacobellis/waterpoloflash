// Multiplayer 1v1 peer-to-peer (PeerJS/WebRTC).
// Chi crea la partita simula tutto; l'ospite invia i tasti e riceve lo stato.
const Net = {
  peer: null, conn: null, timer: 0,
  PREFIX: 'pallanuoto-proto-',

  status(text) { $('status').textContent = text; },
  send(data) { if (this.conn && this.conn.open) this.conn.send(data); },

  open(id) {
    if (typeof Peer === 'undefined') { this.status('Serve la connessione a internet'); return null; }
    if (this.peer) this.peer.destroy();
    this.conn = null;
    this.peer = id ? new Peer(id) : new Peer();
    this.peer.on('error', e => this.status('Errore di rete: ' + e.type));
    return this.peer;
  },

  host() {
    this.leave();
    const code = Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, 'X');
    const peer = this.open(this.PREFIX + code);
    if (!peer) return;
    this.status('Codice: ' + code + ' (in attesa dell’avversario)');
    peer.on('connection', conn => {
      if (this.conn) return conn.close();       // stanza piena
      this.wire(conn, 'host', 'Avversario collegato: giochi con la squadra di sinistra');
    });
  },

  join(code) {
    this.leave();
    const peer = this.open();
    if (!peer) return;
    this.status('Collegamento in corso…');
    peer.on('open', () => this.wire(peer.connect(this.PREFIX + code, { serialization: 'json' }),
      'guest', 'Collegato: hai la squadra di destra, attacchi a sinistra'));
  },

  wire(conn, mode, text) {
    this.conn = conn;
    conn.on('open', () => {
      Teams.show(false);
      game.mode = mode;
      game.myTeam = mode === 'host' ? 'home' : 'away';
      keys.home = {}; keys.away = {};
      game.score = { home: 0, away: 0 }; Match.reset();
      game.pause = 0;
      game.kickoff('home');
      this.status(text);
    });
    conn.on('data', d => {
      if (game.mode === 'host' && GAME_KEYS.includes(d.code)) press('away', d.code, !!d.down);
      if (game.mode === 'guest') this.apply(d);
    });
    conn.on('close', () => { this.leave(); this.status('Avversario scollegato: ora giochi contro il computer'); });
  },

  leave() {
    const wasOnline = game.mode !== 'cpu';
    if (this.peer) this.peer.destroy();
    this.peer = this.conn = null;
    game.mode = 'cpu';
    game.myTeam = 'home';
    keys.home = {}; keys.away = {};
    if (wasOnline) { game.score = { home: 0, away: 0 }; Match.reset(); game.pause = 0; game.kickoff('home'); }
  },

  // Chi ospita invia una fotografia dello stato circa 30 volte al secondo
  broadcast(dt) {
    if (game.mode !== 'host' || (this.timer -= dt) > 0) return;
    this.timer = 1 / 30;
    const r = Math.round;
    this.send({
      p: game.players.map(p => [r(p.x), r(p.y), +p.fx.toFixed(2), +p.fy.toFixed(2), r(p.vx), r(p.vy), r(p.stamina), p.sprinting ? 1 : 0]),
      b: [r(game.ball.x), r(game.ball.y)],
      c: game.players.indexOf(game.controlled.away),
      ch: game.charge.away || null,
      tm: Teams.pick, s: game.score, clock: game.shotClock, mt: [Match.q, Match.t], pos: game.possession, msg: game.message, msgT: game.messageT,
    });
  },

  apply(d) {
    d.p.forEach((v, i) => {
      const p = game.players[i];
      [p.x, p.y, p.fx, p.fy, p.vx, p.vy, p.stamina, p.sprinting] = v;
    });
    [game.ball.x, game.ball.y] = d.b;
    game.controlled.away = game.players[d.c];
    game.charge.away = d.ch;
    Teams.pick = d.tm;
    Teams.names();
    [Match.q, Match.t] = d.mt;
    Object.assign(game, { score: d.s, shotClock: d.clock, possession: d.pos, message: d.msg, messageT: d.msgT });
  },
};

$('host').onclick = e => { e.target.blur(); Net.host(); };
$('join').onclick = e => { e.target.blur(); const c = $('code').value.trim().toUpperCase(); $('code').blur(); if (c) Net.join(c); };
