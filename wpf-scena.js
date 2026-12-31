class MainScene extends Phaser.Scene {
  constructor() { super('main'); }

  create() {
    for (const key in IMG) this.textures.addImage(key, IMG[key]);
    Art.arena(this);
    this.water = new WaterEffect(this);
    const spots = [[34, 130], [175, 55], [215, 130], [175, 205], [260, 90], [262, 175], [130, 130]];
    this.players = [0, 1].flatMap(t => spots.map(([x, y], i) => ({
      x: t ? 600 - x : x, y: y + t * 8, home: { x: t ? 600 - x : x, y: y + t * 8 },
      team: t ? 'ospiti' : 'casa', face: t ? -1 : 1, keeper: i === 0, phase: i + t * 2,
      cool: 0, hold: 0, jump: 0, stamina: 100, moving: false,
      img: this.add.image(0, 0, 'portiere_casa'),
      num: this.add.text(0, 0, String(i + 1), { fontFamily: 'monospace', fontSize: '8px', color: '#ffe27a' }).setOrigin(0.5),
    })));
    this.me = this.players[2];
    this.ball = new Ball(this);
    this.ball.owner = this.me;
    this.under = this.add.graphics().setDepth(31);
    this.foam = this.add.graphics().setDepth(2000);
    this.bar = this.add.graphics().setDepth(2100);
    this.drops = [];
    this.refs = [this.add.graphics().setDepth(1), this.add.graphics().setDepth(3000)];
    this.msg = this.add.text(320, 130, '', { fontFamily: 'monospace', fontSize: '28px', color: '#ffc93c',
      stroke: '#10060f', strokeThickness: 5 }).setOrigin(0.5).setDepth(3100);
    this.add.text(320, 352, 'WASD nuota · Shift scatto · Spazio passa/cambia · tieni Invio o click: tiro/muro', {
      fontFamily: 'monospace', fontSize: '9px', color: '#10060f' }).setOrigin(0.5).setDepth(3000);
    this.score = { casa: 0, ospiti: 0 };
    this.charge = null;
    this.pause = 0;
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT,SHIFT');
    const kb = this.input.keyboard;
    kb.addCapture('SPACE,ENTER,UP,DOWN,LEFT,RIGHT');
    kb.on('keydown-SPACE', e => { if (!e.repeat) this.passOrSwitch(); });
    kb.on('keydown-ENTER', e => { if (!e.repeat) this.press(); });
    kb.on('keyup-ENTER', () => this.release());
    this.input.on('pointerdown', () => this.press());
    this.input.on('pointerup', () => this.release());
    this.game.events.on('blur', () => this.charge = null);
  }

  nearest(list, o) {
    return list.reduce((b, p) => !b || Math.hypot(p.x - o.x, p.y - o.y) < Math.hypot(b.x - o.x, b.y - o.y) ? p : b, null);
  }

  passTo(from, to) {
    const d = Math.hypot(to.x - from.x, to.y - from.y);
    this.charge = null;
    from.charging = false;
    this.ball.launch(to.x, to.y, 6, Math.max(0.3, d / SHOT.pass));
  }

  passOrSwitch() {
    const m = this.me, mates = this.players.filter(p => p.team === 'casa' && p !== m && !p.keeper);
    if (this.ball.owner !== m) { this.me = this.nearest(mates, this.ball); this.charge = null; return; }
    const foes = this.players.filter(p => p.team === 'ospiti');
    const score = p => {
      const f = this.nearest(foes, p), d = Math.hypot(p.x - m.x, p.y - m.y) || 1;
      return Math.min(80, Math.hypot(f.x - p.x, f.y - p.y)) + 90 * (p.x - m.x) * m.face / d - d * 0.15;
    };
    const to = mates.sort((a, b) => score(b) - score(a))[0];
    this.passTo(m, to);
    this.me = to;
  }

  press() {
    if (this.pause > 0) return;
    if (this.ball.owner === this.me) this.charge = 0;
    else if (this.me.jump <= 0) { this.me.jump = 0.6; this.splash(this.me, 16); }
  }

  release() {
    const m = this.me, c = this.charge;
    this.charge = null;
    if (c === null || this.ball.owner !== m) return;
    const k = this.keys, [a, b] = WORLD.mouth;
    const aim = k.W.isDown || k.UP.isDown ? -1 : k.S.isDown || k.DOWN.isDown ? 1 : Math.random() < 0.5 ? -1 : 1;
    const gx = WORLD.goalX[1] + 6, d = Math.hypot(gx - this.ball.x, 130 - this.ball.y);
    m.charging = false;
    if (c > SHOT.green1) this.ball.launch(gx, 130 + aim * 14, 8, Math.max(0.9, d / 220));   // palombella
    else if (c >= SHOT.green0) {                                                          // tiro potente
      this.ball.launch(gx, aim < 0 ? a + 9 : b - 9, 12, d / SHOT.power);
      this.ball.hot = 1;
    } else this.ball.launch(gx, 130 + (Math.random() - 0.5) * 50, 0, d / (SHOT.weak * (0.6 + c)));
    this.splash(m, 24);
  }

  splash(o, n) {
    for (let i = 0; i < n; i++) this.drops.push({ x: o.x + (Math.random() - 0.5) * 24, y: o.y + (Math.random() - 0.5) * 10,
      z: 1, vx: (Math.random() - 0.5) * 50, vz: 30 + Math.random() * 60, size: 1 + (i % 3 === 0) });
  }

  update(time, delta) {
    const dt = Math.min(delta, 33) / 1000, k = this.keys, m = this.me, ball = this.ball;
    this.water.update(time);
    if (this.pause > 0 && (this.pause -= dt) <= 0) {
      this.players.forEach(p => Object.assign(p, p.home, { hold: 0 }));
      ball.reset();
      ball.owner = this.concede === 'casa' ? this.me = this.players[2] : this.players[9];
      ball.owner.x = 300;
      this.msg.setText('');
    }
    const dx = (k.D.isDown || k.RIGHT.isDown) - (k.A.isDown || k.LEFT.isDown);
    const dy = (k.S.isDown || k.DOWN.isDown) - (k.W.isDown || k.UP.isDown);
    const sprint = k.SHIFT.isDown && (dx || dy) && m.stamina > 1;
    for (const p of this.players) {
      p.cool -= dt; p.jump -= dt; p.charging = p === m && this.charge !== null;
      if (p === m) {
        const v = (sprint ? 105 : 62) * (p.charging ? 0.3 : 1) * dt / (Math.hypot(dx, dy) || 1);
        p.x = Phaser.Math.Clamp(p.x + dx * v, 12, 588);
        p.y = Phaser.Math.Clamp(p.y + dy * v, 8, 252);
        p.moving = !!(dx || dy);
        if (dx) p.face = dx;
        p.stamina = Phaser.Math.Clamp(p.stamina + (sprint ? -35 : 14) * dt, 0, 100);
        if (sprint && Math.random() < 0.6) this.splash(p, 2);
      } else if (!p.keeper) {            // movimento provvisorio: l'IA arriva nello Step 2
        const tx = p.home.x + Math.sin(time * 0.0006 + p.phase) * 22, ty = p.home.y + Math.cos(time * 0.0005 + p.phase) * 10;
        const d = Math.hypot(tx - p.x, ty - p.y), v = Math.min(1, 40 * dt / (d || 1));
        p.moving = d > 4 && ball.owner !== p;
        if (p.moving) { p.face = tx > p.x ? 1 : -1; p.x += (tx - p.x) * v; p.y += (ty - p.y) * v; }
      }
    }
    if (this.charge !== null) this.charge = ball.owner === m ? Math.min(1, this.charge + SHOT.charge * dt) : null;

    const goal = ball.update(dt);
    if (goal && this.pause <= 0) {
      this.score[goal]++;
      this.concede = goal === 'casa' ? 'ospiti' : 'casa';
      this.pause = 2;
      this.msg.setText(`GOL!  ${this.score.casa} - ${this.score.ospiti}`);
      this.splash(ball, 60);
      ball.vx = ball.vy = 0;
    }
    if (!ball.owner && this.pause <= 0) {          // presa, parata e muro
      for (const p of this.players) {
        const reach = p.keeper ? 13 : 11;
        if (p.cool > 0 || Math.hypot(p.x - ball.x, p.y - ball.y) > reach || ball.z > (p.jump > 0 ? 46 : 20)) continue;
        if (p.jump > 0 && ball.hot > 0) { ball.vx *= -0.3; ball.vy *= 0.5; ball.hot = 0; p.cool = 0.4; }
        else { ball.owner = p; p.hold = 0; if (p.team === 'casa') this.me = p; }
        this.splash(p, 18);
        break;
      }
    }
    const o = ball.owner;
    if (o && o.team === 'ospiti') {
      if (m.cool <= 0 && !o.keeper && Math.hypot(m.x - o.x, m.y - o.y) < 12) { o.cool = 1; ball.owner = m; }
      else if ((o.hold += dt) > 1.6) this.passTo(o, Phaser.Math.RND.pick(this.players.filter(p => p.team === 'ospiti' && p !== o && !p.keeper)));
    }
    this.draw(time, dt);
  }

  draw(time, dt) {
    this.under.clear();
    this.foam.clear();
    for (const p of this.players) {
      const s = toScreen(p), me = p === this.me;
      const pose = p.jump > 0 ? 'difesa' : this.ball.owner === p ? 'palla' : p.moving ? 'nuoto' : 'portiere';
      const d = SPRITE[pose], bob = Math.round(Math.sin(time * (p.moving ? 0.012 : 0.004) + p.phase));
      const x = Math.round(s.x), y = Math.round(s.y) + bob;
      this.under.fillStyle(INK, 0.35).fillEllipse(x, y + 4, 40 * s.scale, 9);
      if (me) this.under.lineStyle(3, INK).strokeEllipse(x, y + 2, 54, 18).lineStyle(1, 0xffc93c).strokeEllipse(x, y + 2, 54, 18);
      p.img.setTexture(pose + '_' + p.team).setOrigin(p.face < 0 ? 1 - d.ox : d.ox, d.oy).setFlipX(p.face < 0).setPosition(x, y).setDepth(s.y);
      p.num.setPosition(x + d.nx * p.face, y + d.ny).setDepth(s.y + 0.1);
      for (let i = 0; i < 9; i++) {      // schiuma frastagliata
        const j = Math.floor(time / 120 + i * 7 + p.phase);
        this.foam.fillStyle(i % 3 ? 0xffffff : 0x9df4ff).fillRect(x - 17 + i * 4 + (j % 3), y + 1 + (j * 5 % 4), 1 + (j % 3 === 0) * 2, 1);
      }
    }
    this.drops = this.drops.filter(q => {
      q.x += q.vx * dt; q.vz -= WORLD.G * dt; q.z += q.vz * dt;
      const s = toScreen(q, q.z);
      this.foam.fillStyle(0xeaffff).fillRect(s.x, s.y, q.size, q.size);
      return q.z > 0;
    });
    this.ball.draw();

    // Barra curva del tiro intorno all'anello + stamina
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
    // Arbitri che seguono l'azione
    this.refs.forEach((r, i) => {
      const tx = Phaser.Math.Clamp(toScreen(this.ball).x + (i ? 40 : -40), 90, 550), d = tx - r.x;
      r.x = r.x ? r.x + Phaser.Math.Clamp(d, -45 * dt, 45 * dt) : tx;
      r.y = i ? 346 : 108;
      Art.referee(r, Math.abs(d) > 2 ? Math.floor(time / 160) % 2 : 0);
    });
  }
}
