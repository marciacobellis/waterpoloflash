// Game loop, input, regole, collisioni e rendering.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);
const keys = { home: {}, away: {} };   // tasti premuti, per squadra

const game = {
  ball: new Ball(),
  players: [],
  controlled: {},
  mode: 'cpu',           // 'cpu' | 'host' | 'guest'
  myTeam: 'home',
  possession: 'home',
  shotClock: CONFIG.possessionTime,
  score: { home: 0, away: 0 },
  charge: {},            // per squadra: { value, source }
  pause: 0,
  nextKickoff: null,
  message: '',
  messageT: 0,
  time: 0,

  init() {
    for (const team of ['home', 'away']) {
      this.players.push(new Goalkeeper(team), ...[2, 3, 4].map(n => new Player(team, n)));
    }
    this.kickoff('home');
  },

  // x della porta attaccata dalla squadra
  goalX(team) { return team === 'home' ? CONFIG.pool.x + CONFIG.pool.w : CONFIG.pool.x; },

  team(name) { return this.players.filter(p => p.team === name); },

  humans() { return this.mode === 'cpu' ? ['home'] : ['home', 'away']; },

  isHuman(p) { return this.humans().includes(p.team) && this.controlled[p.team] === p; },

  say(text) { this.message = text; this.messageT = 1.5; },

  kickoff(team) {
    const cx = CONFIG.pool.x + CONFIG.pool.w / 2;
    for (const p of this.players) {
      if (p.isKeeper) p.reset(p.homeX, MID_Y);
      else p.reset(cx - p.dir * (p.number === 3 ? 90 : 160), MID_Y + (p.number - 3) * 140);
    }
    const starter = this.team(team).find(p => p.number === 3);
    starter.x = cx - starter.dir * 25;
    this.ball.reset();
    this.charge = {};
    for (const t of ['home', 'away']) this.controlled[t] = this.team(t).find(p => p.number === 3);
    this.give(starter);
    this.shotClock = CONFIG.possessionTime;
  },

  give(p) {
    this.ball.owner = p;
    p.holdT = 0;
    p.aiCharge = null;
    if (p.team !== this.possession) this.shotClock = CONFIG.possessionTime;
    this.possession = p.team;
    if (this.humans().includes(p.team)) this.controlled[p.team] = p;
    this.ball.update(0);
  },

  pass(from, to) {
    // Anticipa leggermente il movimento del compagno
    const t = dist(from, to) / CONFIG.ball.passSpeed;
    this.ball.throw(to.x + to.vx * t * 0.7, to.y + to.vy * t * 0.7, CONFIG.ball.passSpeed * (1 + t * 0.5));
    this.controlled[from.team] = to;
    this.charge[from.team] = null;
  },

  // Spazio / click: passa oppure cambia difensore
  action(team) {
    const me = this.controlled[team];
    if (this.pause > 0) return;
    const others = this.team(team).filter(q => q !== me && !q.isKeeper);
    if (this.ball.owner === me) {
      // Compagno migliore: allineato con la direzione di nuoto e vicino
      const cost = q => {
        const d = dist(me, q) || 1;
        const cos = ((q.x - me.x) * me.fx + (q.y - me.y) * me.fy) / d;
        return d + (1 - cos) * 400;
      };
      this.pass(me, others.sort((a, b) => cost(a) - cost(b))[0]);
    } else {
      this.controlled[team] = AI.nearest(others, this.ball);
    }
  },

  startCharge(team, source) {
    if (!this.charge[team] && this.pause <= 0 && this.ball.owner === this.controlled[team])
      this.charge[team] = { value: 0, source };
  },

  releaseCharge(team, source) {
    const c = this.charge[team];
    if (!c || c.source !== source) return;
    if (this.ball.owner === this.controlled[team]) this.shoot(this.controlled[team], c.value);
    this.charge[team] = null;
  },

  drive(team, dt) {
    const me = this.controlled[team], k = keys[team];
    const dx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    const dy = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0);
    const c = this.charge[team];
    if (c) {
      if (this.ball.owner !== me) this.charge[team] = null;
      else c.value = Math.min(1, c.value + CONFIG.shot.chargeSpeed * dt);
    }
    const factor = this.charge[team] ? CONFIG.player.chargeFactor : this.ball.owner === me ? CONFIG.player.carrierFactor : 1;
    me.move(dx, dy, k.ShiftLeft || k.ShiftRight, dt, factor);
  },

  shoot(p, value) {
    const S = CONFIG.shot, half = CONFIG.goal.halfWidth;
    const keeper = this.team(p.team === 'home' ? 'away' : 'home').find(q => q.isKeeper);
    const side = keeper.y > MID_Y ? -1 : 1;   // angolo lontano dal portiere
    const rand = () => Math.random() - 0.5;
    let y, speed, label;
    if (value < S.greenMin) {                 // debole e centrale
      speed = S.weakSpeed * (0.6 + 0.4 * value / S.greenMin);
      y = MID_Y + rand() * 50;
      label = 'Tiro debole';
    } else if (value <= S.greenMax) {         // perfetto, all'angolo
      speed = S.powerSpeed;
      y = MID_Y + side * (half - 17) + rand() * 6;
      label = 'Tiro perfetto!';
    } else {                                  // fuori controllo: palo o fuori
      speed = S.lateSpeed;
      y = MID_Y + (rand() < 0 ? -1 : 1) * (half - 4 + Math.random() * 45);
      label = 'Troppo tardi';
    }
    this.ball.throw(this.goalX(p.team), y, speed);
    p.aiCharge = null;
    if (this.humans().includes(p.team)) this.say(label);
  },

  update(dt) {
    this.time += dt;
    this.messageT -= dt;
    if (this.pause > 0) {
      this.pause -= dt;
      if (this.pause <= 0) this.kickoff(this.nextKickoff);
      return;
    }
    Match.tick(dt);
    if (this.menu) return;
    this.humans().forEach(t => this.drive(t, dt));

    AI.update(this, dt);
    this.players.forEach(p => p.update(dt));
    this.separate();

    // Sottopassi: evitano che la palla veloce attraversi pali e giocatori
    for (let i = 0; i < 4; i++) {
      const event = this.ball.update(dt / 4);
      if (event) return this.handleExit(event);
      this.tryCatch();
    }
    this.trySteal(dt);

    this.shotClock -= dt;
    if (this.shotClock <= 0) {
      const foes = this.team(this.possession === 'home' ? 'away' : 'home').filter(p => !p.isKeeper);
      this.charge = {};
      this.give(AI.nearest(foes, this.ball));
      this.say('30 secondi scaduti');
    }
  },

  separate() {
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i], b = this.players[j];
        const d = dist(a, b), min = a.radius + b.radius;
        if (d > 0 && d < min) {
          const push = (min - d) / 2 / d, x = (b.x - a.x) * push, y = (b.y - a.y) * push;
          a.x -= x; a.y -= y; b.x += x; b.y += y;
        }
      }
    }
  },

  tryCatch() {
    const b = this.ball;
    if (b.owner) return;
    const fast = Math.hypot(b.vx, b.vy) > 500;
    for (const p of this.players) {
      // I tiri veloci sono difficili da bloccare per i giocatori di movimento
      const reach = p.isKeeper ? p.radius + b.radius : fast ? 11 : CONFIG.ball.catchRadius;
      if (p.cooldown <= 0 && dist(p, b) < reach) return this.give(p);
    }
  },

  trySteal(dt) {
    const o = this.ball.owner;
    if (!o || o.isKeeper) return;
    for (const p of this.players) {
      if (p.team !== o.team && p.cooldown <= 0 && dist(p, this.ball) < p.radius + 10
          && Math.random() < CONFIG.ai.stealRate * dt) {
        o.cooldown = 0.8;
        this.charge = {};
        this.give(p);
        return this.say('Palla rubata');
      }
    }
  },

  handleExit({ type, side }) {
    const defending = side === 'left' ? 'home' : 'away';
    this.charge = {};
    if (type === 'goal') {
      this.score[defending === 'home' ? 'away' : 'home']++;
      this.nextKickoff = defending;
      this.pause = CONFIG.goalPause;
      this.say('GOL!');
    } else {
      const keeper = this.team(defending).find(p => p.isKeeper);
      keeper.reset(keeper.homeX, MID_Y);
      this.give(keeper);
      this.say('Fuori: rimessa del portiere');
    }
  },

  // ---------- Rendering ----------
  circle(x, y, r, fill, stroke, width = 2) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  },

  rect(x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); },

  drawPool() {
    const p = CONFIG.pool, G = CONFIG.goal;
    this.rect(0, 0, canvas.width, canvas.height, '#4a0f1c');
    this.rect(p.x, p.y, p.w, p.h, '#0e8fb8');
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 3;
    for (let y = p.y + 25; y < p.y + p.h; y += 40) {
      ctx.beginPath();
      for (let x = p.x; x <= p.x + p.w; x += 16) ctx.lineTo(x, y + Math.sin(x / 35 + this.time * 2 + y) * 4);
      ctx.stroke();
    }
    this.drawWater();
    // Linee di riferimento: metà campo, 2 m (rosso), 5 m (giallo)
    this.rect(p.x + p.w / 2 - 1, p.y, 2, p.h, 'rgba(255,255,255,0.6)');
    for (const [off, color] of [[70, '#ff4d4d'], [175, '#ffd23f']]) {
      for (const x of [p.x + off, p.x + p.w - off]) {
        this.rect(x - 1, p.y, 2, p.h, color + '66');
        this.rect(x - 4, p.y - 12, 8, 12, color);
        this.rect(x - 4, p.y + p.h, 8, 12, color);
      }
    }
    // Pubblico e corsie galleggianti
    for (let x = 8; x < canvas.width; x += 18) {
      for (const y of [12, 28, canvas.height - 22, canvas.height - 8]) {
        this.circle(x + (y % 3) * 4, y, 6, ['#ffc93c', '#c22f3a', '#fff3dc', '#7a2036'][(x * 7 + y) % 4]);
      }
    }
    for (let x = p.x; x <= p.x + p.w; x += 16) {
      const edge = x - p.x, color = edge < 70 || edge > p.w - 70 ? '#e8333f' : (edge / 16 | 0) % 2 ? '#fff3dc' : '#ffc93c';
      this.circle(x, p.y - 4, 4, color);
      this.circle(x, p.y + p.h + 4, 4, color);
    }
    // Porte con rete
    for (const [gx, dir] of [[p.x, -1], [p.x + p.w, 1]]) {
      const top = MID_Y - G.halfWidth, h = G.halfWidth * 2, x0 = dir < 0 ? gx - G.depth : gx;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= h; i += 14) ctx.strokeRect(x0, top, G.depth, i);
      for (let i = 0; i <= G.depth; i += 11) ctx.strokeRect(x0, top, i, h);
      this.circle(gx, top, G.postRadius, '#fff');
      this.circle(gx, top + h, G.postRadius, '#fff');
    }
  },

  drawPlayer(p) {
    for (const w of p.ripples) this.circle(w.x, w.y, 8 + w.age * 30, null, `rgba(220,250,255,${0.45 * (1 - w.age / 0.7)})`);
    if (p === this.controlled[this.myTeam]) {
      this.circle(p.x, p.y, p.radius + 8, null, '#ffd23f', 3);
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + p.radius + 8);
      ctx.lineTo(p.x - 8, p.y + p.radius + 19);
      ctx.lineTo(p.x + 8, p.y + p.radius + 19);
      ctx.fill();
    }
    const club = Teams.club(p.team);
    const cap = p.isKeeper ? '#e8333f' : club.cap;
    const rim = club.cap;
    this.circle(p.x + p.fx * 13, p.y + p.fy * 13, 5, '#f2b48a');            // mano
    this.circle(p.x, p.y, p.radius, cap, rim, 3);
    this.circle(p.x - p.fy * 12, p.y + p.fx * 12, 4, rim, '#10194a', 1);    // paraorecchie
    this.circle(p.x + p.fy * 12, p.y - p.fx * 12, 4, rim, '#10194a', 1);
    ctx.fillStyle = p.isKeeper ? '#fff' : club.ink;
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.cap ?? p.number, p.x, p.y + 1);
  },

  drawBars() {
    const p = this.controlled[this.myTeam], S = CONFIG.shot, charge = this.charge[this.myTeam];
    const sw = 36 * p.stamina / CONFIG.stamina.max;
    this.rect(p.x - 19, p.y - p.radius - 14, 38, 7, '#10194a');
    this.rect(p.x - 18, p.y - p.radius - 13, sw, 5, p.stamina > 25 ? '#5dff7a' : '#ff4d4d');
    if (!charge) return;
    const w = 80, x = clamp(p.x - w / 2, 4, canvas.width - w - 4), y = p.y - p.radius - 30;
    this.rect(x - 2, y - 2, w + 4, 14, '#10194a');
    this.rect(x, y, w, 10, '#c22f3a');
    this.rect(x + w * S.greenMin, y, w * (S.greenMax - S.greenMin), 10, '#3ee65a');
    this.rect(x + w * charge.value - 2, y - 5, 4, 20, '#fff');
  },

  render() {
    this.drawPool();
    this.hand = null;
    [...this.players].sort((a, b) => a.y - b.y).forEach(p => this.drawPlayer(p));
    const b = this.ball;
    this.circle(this.hand?.x ?? b.x, this.hand?.y ?? b.y, b.radius, '#ffd23f', '#7a4b00');
    this.drawBars();
    if (this.messageT > 0) {
      ctx.font = '22px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#10194a';
      ctx.fillText(this.message, 503, 93);
      ctx.fillStyle = '#ffd23f';
      ctx.fillText(this.message, 500, 90);
    }
    Match.hud();
    $('score-home').textContent = this.score.home;
    $('score-away').textContent = this.score.away;
    $('clock').textContent = Math.max(0, Math.ceil(this.shotClock));
    $('clock').classList.toggle('low', this.shotClock <= 5);
    $('possession').textContent = this.possession === 'home' ? Teams.club('home').name + ' ▶' : '◀ ' + Teams.club('away').name;
  },
};

// ---------- Input ----------
const SHOOT_KEYS = ['Enter', 'NumpadEnter', 'KeyK'];
const GAME_KEYS = [...SHOOT_KEYS, 'Space', 'ShiftLeft', 'ShiftRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

// Applica un tasto a una squadra (usato sia in locale sia dai messaggi di rete)
function press(team, code, down) {
  if (!!keys[team][code] === down) return;
  keys[team][code] = down;
  if (down && code === 'Space') game.action(team);
  if (SHOOT_KEYS.includes(code)) down ? game.startCharge(team, code) : game.releaseCharge(team, code);
}

// Il giocatore locale: l'ospite spedisce i tasti, chi ospita li applica subito
function local(code, down) {
  if (game.mode === 'guest') Net.send({ code, down });
  else press(game.myTeam, code, down);
}

addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || !GAME_KEYS.includes(e.code)) return;
  e.preventDefault();
  if (!e.repeat) local(e.code, true);
});
addEventListener('keyup', e => { if (GAME_KEYS.includes(e.code)) local(e.code, false); });
const MOUSE = { 0: 'Space', 2: 'KeyK' };
canvas.addEventListener('mousedown', e => { if (MOUSE[e.button]) local(MOUSE[e.button], true); });
addEventListener('mouseup', e => { if (MOUSE[e.button]) local(MOUSE[e.button], false); });
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => { game.charge[game.myTeam] = null; GAME_KEYS.forEach(c => local(c, false)); });

// ---------- Loop ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
  last = now;
  if (game.mode === 'guest') {          // l'ospite disegna soltanto
    game.time += dt;
    game.players.forEach(p => p.wake(dt));
  } else if (!game.menu) {
    game.update(dt);
    Net.broadcast(dt);
  }
  game.render();
  requestAnimationFrame(loop);
}
game.init();
requestAnimationFrame(loop);
