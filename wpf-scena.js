class MainScene extends Phaser.Scene {
  constructor() { super('main'); }

  create() {
    for (const key in IMG) this.textures.addImage(key, IMG[key]);
    makeOmini(this);
    Art.arena(this);
    this.water = new WaterEffect(this);
    this.players = [0, 1].flatMap(t => [0, 1, 2, 3, 4, 5, 6].map(i => ({
      i, team: t ? 'ospiti' : 'casa', keeper: i === 0, phase: i + t * 2, off: { x: 0, y: 0 },
      img: this.add.image(0, 0, 'idle0_casa'),
      num: this.add.text(0, 0, String(i + 1), { fontFamily: 'monospace', fontSize: '8px', fontStyle: 'bold',
        color: '#ffffff', stroke: '#10060f', strokeThickness: 2 }).setOrigin(0.5),
    })));
    this.ball = new Ball(this);
    this.under = this.add.graphics().setDepth(31);
    this.foam = this.add.graphics().setDepth(2000);
    this.bar = this.add.graphics().setDepth(2100);
    this.drops = [];
    this.refs = [this.add.graphics().setDepth(1), this.add.graphics().setDepth(3000)];
    this.hud = new Hud(this);
    this.add.text(320, 352, 'WASD nuota · Shift scatto · Spazio passa/cambia · tieni Invio o click: tiro/muro', {
      fontFamily: 'monospace', fontSize: '9px', color: '#10060f' }).setOrigin(0.5).setDepth(3000);
    const kb = this.input.keyboard;
    this.keys = kb.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT,SHIFT');
    kb.addCapture('SPACE,ENTER,UP,DOWN,LEFT,RIGHT');
    kb.on('keydown-SPACE', e => { if (!e.repeat) this.passOrSwitch(); });
    kb.on('keydown-ENTER', e => { if (!e.repeat) this.press(); });
    kb.on('keyup-ENTER', () => this.release());
    this.input.on('pointerdown', () => this.press());
    this.input.on('pointerup', () => this.release());
    this.game.events.on('blur', () => this.charge = null);
    this.newMatch();
  }

  team(name) { return this.players.filter(p => p.team === name && !p.keeper); }

  newMatch() {
    this.score = { casa: 0, ospiti: 0 };
    this.quarter = 1;
    this.time2 = QUARTER;
    this.over = false;
    this.pause = 0;
    this.tweens.killTweensOf(this.hud.msg);
    this.hud.msg.setAlpha(0);
    this.kickoff('casa');
  }

  kickoff(team) {
    for (const p of this.players) {
      const gx = ownX(p.team), dir = gx < 300 ? 1 : -1;
      Object.assign(p, { x: gx + dir * (p.keeper ? 9 : p.i === 3 ? 262 : 190), y: p.keeper ? 130 : 22 + (p.i - 1) * 43,
        vx: 0, vy: 0, face: dir, moving: false, cool: 0, hold: 0, jump: 0, dive: -1, think: 0, stamina: 100 });
    }
    this.ball.reset();
    this.charge = null;
    this.me = this.players[3];
    this.possession = team;
    this.give(this.players.find(p => p.team === team && p.i === 3));
    this.shotClock = 30;
    this.hud.whistle();
  }

  give(p) {
    Object.assign(this.ball, { owner: p, shot: false, hot: 0, last: p.team });
    p.hold = 0;
    if (this.possession !== p.team) this.shotClock = 30;
    this.possession = p.team;
    if (p.team === 'casa' && !p.keeper) this.me = p;
  }

  restart(p, x, y, text) {
    Object.assign(p, { x, y, vx: 0, vy: 0, cool: 0 });
    this.charge = null;
    this.give(p);
    this.hud.say(text);
    this.hud.whistle();
  }

  passTo(from, to) {
    if (from === this.me) this.charge = null;
    from.charging = false;
    const T = Math.max(0.3, dist(from, to) / SHOT.pass);
    this.ball.launch(to.x + to.vx * T * 0.6, to.y + to.vy * T * 0.6, 6, T);
  }

  passOrSwitch() {
    if (this.over || this.pause > 0) return;
    const m = this.me, mates = this.team('casa').filter(p => p !== m);
    if (this.ball.owner !== m) { this.me = nearest(mates, this.ball); this.charge = null; return; }
    const foes = this.team('ospiti');
    const score = p => {
      const d = dist(p, m) || 1;
      return Math.min(70, dist(p, nearest(foes, p))) + 90 * (p.x - m.x) * m.face / d - d * 0.12;
    };
    const to = mates.sort((a, b) => score(b) - score(a))[0];
    this.passTo(m, to);
    this.me = to;
  }

  press() {
    if (this.over) return this.newMatch();
    if (this.pause > 0) return;
    if (this.ball.owner === this.me) this.charge = 0;
    else if (this.me.jump <= 0) { this.me.jump = 0.6; this.splash(this.me, 16); }
  }

  release() {
    const c = this.charge, k = this.keys;
    this.charge = null;
    if (c === null || this.ball.owner !== this.me) return;
    this.shoot(this.me, c, k.W.isDown || k.UP.isDown ? -1 : k.S.isDown || k.DOWN.isDown ? 1 : Math.random() < 0.5 ? -1 : 1);
  }

  // c = carica della barra, aim = -1 alto, 1 basso
  shoot(p, c, aim) {
    const b = this.ball, [a, z] = WORLD.mouth, gx = attackX(p.team) + (p.team === 'casa' ? 6 : -6);
    const d = Math.hypot(gx - b.x, 130 - b.y);
    p.charging = false;
    if (c > SHOT.green1) b.launch(gx, 130 + aim * 14, 8, Math.max(0.9, d / 220));
    else if (c >= SHOT.green0) { b.launch(gx, aim < 0 ? a + 9 : z - 9, 12, d / SHOT.power); b.hot = 1; }
    else b.launch(gx, 130 + (Math.random() - 0.5) * 90, 0, d / (SHOT.weak * (0.6 + c)));
    b.shot = true;
    this.shotClock = 30;
    this.splash(p, 20);
  }

  splash(o, n) {
    for (let i = 0; i < n; i++) this.drops.push({ x: o.x + (Math.random() - 0.5) * 24, y: o.y + (Math.random() - 0.5) * 10,
      z: 1, vx: (Math.random() - 0.5) * 50, vz: 30 + Math.random() * 60, size: 1 + (i % 3 === 0) });
  }

  update(time, delta) {
    const dt = Math.min(delta, 33) / 1000;
    this.water.update(time);
    if (!this.over) this.play(dt);
    this.draw(time, dt);
    this.hud.update();
  }

  play(dt) {
    const k = this.keys, ball = this.ball;
    for (const p of this.players) { p.cool -= dt; p.jump -= dt; }
    if (this.pause > 0) {
      for (const p of this.players) IA.steer(p, 0, 0, dt);
      ball.update(dt);
      if ((this.pause -= dt) <= 0) this.kickoff(this.concede);
      return;
    }
    const dx = (k.D.isDown || k.RIGHT.isDown) - (k.A.isDown || k.LEFT.isDown);
    const dy = (k.S.isDown || k.DOWN.isDown) - (k.W.isDown || k.UP.isDown);
    for (const p of this.players) {
      p.charging = p === this.me && this.charge !== null;
      if (p === this.me) {
        const sprint = k.SHIFT.isDown && (dx || dy) && p.stamina > 1;
        const v = (sprint ? 105 : 64) * (p.charging ? 0.3 : 1) / (Math.hypot(dx, dy) || 1);
        IA.steer(p, dx * v, dy * v, dt);
        p.stamina = Phaser.Math.Clamp(p.stamina + (sprint ? -35 : 14) * dt, 0, 100);
        if (sprint && Math.random() < 0.6) this.splash(p, 2);
      } else if (ball.owner === p) IA.carrier(this, p, dt);
      else if (p.keeper) IA.keeper(this, p, dt);
      else IA.field(this, p, dt);
      if (p.moving && Math.random() < 0.1) this.splash(p, 1);
    }
    if (this.charge !== null) this.charge = ball.owner === this.me ? Math.min(1, this.charge + SHOT.charge * dt) : null;

    for (let i = 0; i < 3; i++) {      // sottopassi: la palla veloce non salta pali e mani
      const event = ball.update(dt / 3);
      if (event === 'casa' || event === 'ospiti') return this.goal(event);
      if (event) return this.outOfPlay(event);
      if (!ball.owner) this.catchBall();
    }
    this.separate(dt);
    const o = ball.owner;
    if (o && !o.keeper) {                              // palla rubata a contatto
      const thief = this.players.find(p => p.team !== o.team && !p.keeper && p.cool <= 0 && dist(p, o) < 14);
      if (thief && Math.random() < dt * (thief === this.me ? 3 : 0.7)) { o.cool = 1; this.charge = null; this.give(thief); }
    }
    if ((this.shotClock -= dt) <= 0) {
      const att = this.possession === 'casa' ? 'ospiti' : 'casa', p = nearest(this.team(att), ball);
      this.restart(p, p.x, p.y, '30 SECONDI');
    }
    if ((this.time2 -= dt) <= 0) this.endQuarter();
  }

  // Spinta leggera tra corpi vicini: niente mucchi e niente scatti
  separate(dt) {
    this.players.forEach((a, i) => this.players.slice(i + 1).forEach(b => {
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      if (d >= 24) return;
      const f = (24 - d) * 1.6 * dt / d;
      a.x -= dx * f; a.y -= dy * f * 1.4; b.x += dx * f; b.y += dy * f * 1.4;
    }));
  }

  catchBall() {
    const b = this.ball;
    for (const p of this.players) {
      const reach = p.keeper ? (p.dive > 0 ? 17 : 12) : b.shot ? 7 : 12;
      if (p.cool > 0 || dist(p, b) > reach || b.z > (p.keeper ? WORLD.barZ : p.jump > 0 ? 46 : 20)) continue;
      this.splash(p, 18);
      if (b.shot && (p.keeper ? Math.random() < 0.3 : p.jump > 0)) {      // respinta
        Object.assign(b, { vx: b.vx * -0.35, vy: (Math.random() - 0.5) * 120, vz: 60, shot: false, hot: 0, last: p.team });
        p.cool = 0.5;
      } else {
        if (p.keeper && b.shot) this.hud.say('PARATA!');
        this.give(p);
      }
      return;
    }
  }

  goal(team) {
    this.score[team]++;
    this.concede = team === 'casa' ? 'ospiti' : 'casa';
    this.pause = 2.6;
    this.charge = null;
    this.hud.say('GOL!', true);
    this.hud.whistle();
    this.cameras.main.shake(350, 0.012);
    this.splash(this.ball, 60);
    this.players.forEach(p => { if (p.team === team) p.jump = 1.8; });
    this.ball.vx = this.ball.vy = 0;
  }

  // Palla oltre il fondo: angolo se l'ha toccata per ultima la difesa, altrimenti rimessa
  outOfPlay(side) {
    const right = side === 'fuori-dx', def = right ? 'ospiti' : 'casa';
    if (this.ball.last === def) {
      const p = nearest(this.team(right ? 'casa' : 'ospiti'), this.ball);
      this.restart(p, right ? 524 : 76, this.ball.y < 130 ? 20 : 240, 'ANGOLO');
    } else this.restart(this.players.find(p => p.keeper && p.team === def), right ? 561 : 39, 130, 'RIMESSA');
  }

  endQuarter() {
    if (this.quarter < 4) {
      this.quarter++;
      this.time2 = QUARTER;
      this.kickoff(this.quarter % 2 ? 'casa' : 'ospiti');
      this.hud.say(this.quarter + '° TEMPO');
      return;
    }
    const { casa, ospiti } = this.score;
    this.time2 = 0;
    this.over = true;
    this.hud.whistle();
    this.hud.say('');
    this.tweens.killTweensOf(this.hud.msg);
    this.hud.msg.setText(`${casa > ospiti ? 'VITTORIA!' : casa < ospiti ? 'SCONFITTA' : 'PAREGGIO'}\nInvio per rigiocare`)
      .setAlign('center').setAlpha(1).setScale(0.8);
  }

  draw(time, dt) {
    this.under.clear();
    this.foam.clear();
    for (const p of this.players) {
      const s = toScreen(p), has = this.ball.owner === p, diving = p.dive > 0;
      const pose = p.jump > 0 || diving ? 'difesa' : has ? 'palla' : p.keeper ? 'portiere' : null;
      const bob = p.moving ? 0 : Math.round(Math.sin(time * 0.004 + p.phase));
      const x = Math.round(s.x), y = Math.round(s.y) + bob;
      this.under.fillStyle(INK, 0.35).fillEllipse(x, y + 4, 40 * s.scale, 9);
      if (p.moving) for (let i = 1; i < 6; i++) this.under.fillStyle(0xbdf6ff, 0.35 - i * 0.055)
        .fillEllipse(x - p.vx * i * 0.09, s.y + 4 - p.vy * i * 0.05, 22 - i * 2, 6);
      if (p === this.me) this.under.lineStyle(3, INK).strokeEllipse(x, y + 2, 54, 18).lineStyle(1, 0xffc93c).strokeEllipse(x, y + 2, 54, 18);
      p.img.setFlipX(p.face < 0).setPosition(x, y).setDepth(s.y).setAngle(diving ? (p.diveY > p.y ? 30 : -30) * p.face : 0);
      if (pose) {
        const d = SPRITE[pose];
        p.img.setTexture(pose + '_' + p.team).setOrigin(p.face < 0 ? 1 - d.ox : d.ox, d.oy).setScale(1);
        p.num.setPosition(x + d.nx * p.face, y + d.ny).setDepth(s.y + 0.1);
      } else {
        const frame = Math.floor(time / (p.moving ? 170 : 420) + p.phase) % 2;
        p.img.setTexture((p.moving ? 'swim' : 'idle') + frame + '_' + p.team).setOrigin(0.5, 0.8).setScale(2);
        p.num.setPosition(x, y - (p.moving ? 9 : 20)).setDepth(s.y + 0.1);
      }
      for (let i = 0; i < 6; i++) {
        const j = Math.floor(time / 160 + i * 7 + p.phase);
        this.foam.fillStyle(i % 3 ? 0xffffff : 0x9df4ff).fillRect(x - 11 + i * 4 + (j % 2), y + 2 + (j * 5 % 3), 1 + (j % 3 === 0) * 2, 1);
      }
    }
    this.drops = this.drops.filter(q => {
      q.x += q.vx * dt; q.vz -= WORLD.G * dt; q.z += q.vz * dt;
      const s = toScreen(q, q.z);
      this.foam.fillStyle(0xeaffff).fillRect(s.x, s.y, q.size, q.size);
      return q.z > 0;
    });
    this.ball.draw();

    const g = this.bar.clear(), m = this.me, s = toScreen(m);
    g.fillStyle(INK).fillRect(s.x - 16, s.y + 16, 32, 4);
    g.fillStyle(m.stamina > 25 ? 0x5dff7a : 0xff4d4d).fillRect(s.x - 15, s.y + 17, 30 * m.stamina / 100, 2);
    if (this.charge !== null) {
      const arc = (from, to, w, c) => {
        g.lineStyle(w, c).beginPath();
        for (let i = 0; i <= 20; i++) {
          const a = Math.PI * (1 - (from + (to - from) * i / 20));
          g[i ? 'lineTo' : 'moveTo'](s.x + Math.cos(a) * 34, s.y + 3 + Math.sin(a) * 13);
        }
        g.strokePath();
      };
      arc(0, 1, 7, INK);
      arc(0, SHOT.green0, 4, 0xd93a3a);
      arc(SHOT.green0, SHOT.green1, 4, 0x3ee65a);
      arc(SHOT.green1, 1, 4, 0xffc93c);
      const a = Math.PI * (1 - this.charge);
      box(g, s.x + Math.cos(a) * 34 - 2, s.y + 3 + Math.sin(a) * 13 - 3, 4, 6, 0xffffff);
    }
    this.refs.forEach((r, i) => {
      const tx = Phaser.Math.Clamp(toScreen(this.ball).x + (i ? 40 : -40), 90, 550), d = tx - r.x;
      const walking = Math.abs(d) > (r.walk ? 4 : 20);
      r.walk = walking;
      if (walking) r.x += Phaser.Math.Clamp(d, -45 * dt, 45 * dt);
      r.y = i ? 346 : 108;
      Art.referee(r, walking ? Math.floor(time / 160) % 2 : 0);
    });
  }
}
