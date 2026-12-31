class MainScene extends Phaser.Scene {
  constructor() { super('main'); }

  create() {
    this.rng = new Phaser.Math.RandomDataGenerator(['lido']);
    this.drawArena();
    this.drawPool();
    this.water = new WaterEffect(this);
    this.drawRopes();
    this.drawGoal(0.05, -1);
    this.drawGoal(0.95, 1);
    for (const key in IMG) this.textures.addImage(key, IMG[key]);
    this.makeSwimmers();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT,SHIFT,SPACE,E');
    this.add.text(640, 690, 'WASD/frecce: nuota · Shift: scatto · Spazio: palla in mano · E: difesa', {
      fontFamily: 'sans-serif', fontSize: '18px', color: '#4a1020' }).setOrigin(0.5).setDepth(LAYER.front);
  }

  // Lido al tramonto: cielo sfumato, colline, tribuna coperta, pubblico
  drawArena() {
    const g = this.add.graphics();
    g.fillGradientStyle(0x2c1650, 0x2c1650, 0xffa46b, 0xffa46b).fillRect(0, 0, 1280, 120);
    g.fillStyle(0xffd99a).fillCircle(1050, 74, 34);
    for (let x = -60; x < 1340; x += 150) g.fillStyle(0x4b2452).fillEllipse(x, 118, 230, 74);
    for (let row = 0; row < 4; row++) {
      const y = 96 + row * 22;
      g.fillStyle(row % 2 ? 0x6e3f5c : 0x5c3450).fillRect(0, y, 1280, 24);
      for (let x = 10 + row * 7; x < 1280; x += 19) {
        if (this.rng.frac() < 0.12) continue;
        g.fillStyle(this.rng.pick([0xffc93c, 0x2fb5a8, 0xfff6e6, 0xe0413f, 0x6677dd])).fillRoundedRect(x - 7, y + 10, 14, 15, 5);
        g.fillStyle(this.rng.pick([0xf2bd96, 0xc47f5c, 0x8a5a44])).fillCircle(x, y + 6, 5.5);
        g.fillStyle(this.rng.pick([0x2a1208, 0x6b3d1f, 0xd9a441])).fillEllipse(x, y + 2.5, 11, 6);
      }
    }
    g.fillGradientStyle(0xf0d2ab, 0xf0d2ab, 0xd2a47c, 0xd2a47c).fillRect(0, 186, 1280, 534);
    g.lineStyle(1, 0x9a6d50, 0.3);
    for (let x = 0; x <= 1280; x += 46) g.lineBetween(x, 186, 640 + (x - 640) * 1.25, 720);
    for (const x of [250, 1030]) {
      g.fillStyle(0x7a1f33).fillRoundedRect(x - 150, 178, 300, 30, 8);
      this.add.text(x, 193, 'WATER POLO FLASH', { fontFamily: 'sans-serif', fontSize: '18px',
        fontStyle: 'bold', color: '#ffc93c' }).setOrigin(0.5);
    }
  }

  drawPool() {
    const g = this.add.graphics().setDepth(LAYER.floor);
    const quad = (u0, u1, v0, v1, c, a = 1) => g.fillStyle(c, a)
      .fillPoints([project(u0, v0), project(u1, v0), project(u1, v1), project(u0, v1)], true);
    quad(-0.025, 1.025, -0.05, 1.055, 0x9a6d50);
    quad(-0.018, 1.018, -0.035, 1.038, 0xfff6e6);
    const tint = Phaser.Display.Color;
    for (let i = 0; i < 80; i++) {
      const c = tint.Interpolate.ColorWithColor(tint.ValueToColor(0x08517f), tint.ValueToColor(0x1ea9cc), 79, i);
      quad(0, 1, i / 80, (i + 1) / 80 + 0.002, tint.GetColor(c.r, c.g, c.b));
    }
    for (let v = 0.12; v < 1; v += 0.19) quad(0.04, 0.96, v, v + 0.022, 0x042a4a, 0.35);
    quad(0.499, 0.501, 0, 1, 0xffffff, 0.6);
  }

  drawRopes() {
    const color = u => Math.min(u, 1 - u) < 0.08 ? 0xe0413f : Math.min(u, 1 - u) < 0.2 ? 0xffc93c : 0xffffff;
    const bead = (u, v, c) => {
      const p = project(u, v), g = this.add.graphics().setDepth(p.y);
      g.fillStyle(0x042a4a, 0.3).fillEllipse(p.x, p.y + 4, 13, 6);
      g.fillStyle(c).fillEllipse(p.x, p.y, 13 * p.scale, 9 * p.scale);
      g.fillStyle(0xffffff, 0.7).fillCircle(p.x - 2, p.y - 2, 1.6);
    };
    for (let i = 0; i <= 80; i++) { bead(i / 80, 0, color(i / 80)); bead(i / 80, 1, color(i / 80)); }
    for (let i = 1; i < 28; i++) { bead(0, i / 28, 0xe0413f); bead(1, i / 28, 0xe0413f); }
  }

  drawGoal(u, dir) {
    const { v0, v1, height: h, depth: d } = GOAL;
    const back = this.add.graphics().setDepth(project(u, v0).y);
    const front = this.add.graphics().setDepth(project(u, v1).y);
    const P = (v, z, t = 0) => project(u + dir * d * t, v, z);
    const line = (g, a, b, w, c = 0xffffff, al = 1) => g.lineStyle(w, c, al).lineBetween(a.x, a.y, b.x, b.y);
    for (let i = 0; i <= 12; i++) {
      const v = v0 + (v1 - v0) * i / 12;
      line(back, P(v, h), P(v, 0, 1), 1, 0xffffff, 0.6);
    }
    for (let i = 1; i <= 7; i++) line(back, P(v0, h * (1 - i / 7), i / 7), P(v1, h * (1 - i / 7), i / 7), 1, 0xffffff, 0.6);
    for (const [g, v] of [[back, v0], [front, v1]]) {
      line(g, P(v, 0), P(v, h), 7);
      line(g, P(v, h), P(v, 0, 1), 3);
      for (let z = 6; z < h; z += 20) line(g, P(v, z), P(v, z + 10), 7, 0xe0413f);
    }
    line(front, P(v0, h), P(v1, h), 7);
  }

  makeSwimmers() {
    const spots = [[0.09, 0.5], [0.3, 0.22], [0.36, 0.5], [0.3, 0.78], [0.43, 0.35], [0.44, 0.68], [0.22, 0.5]];
    this.swimmers = [0, 1].flatMap(t => spots.map(([u, v], i) => ({
      u: t ? 1 - u : u, v: t ? v + 0.03 : v, u0: t ? 1 - u : u, face: t ? -1 : 1, moving: false,
      team: t ? 'ospiti' : 'casa', keeper: i === 0, phase: i + t * 2,
      g: this.add.graphics(), img: this.add.image(0, 0, 'portiere_casa'),
      num: this.add.text(0, 0, String(i + 1), { fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold',
        color: '#ffe27a' }).setOrigin(0.5) })));
    this.me = this.swimmers[2];
  }

  // Sprite: nuoto, palla, portiere, difesa
  drawSwimmer(s, t) {
    const p = project(s.u, s.v), me = s === this.me, k = this.keys;
    let pose = s.keeper ? 'portiere' : s.moving ? 'nuoto' : 'portiere';
    if (me && k.SPACE.isDown) pose = 'palla';
    if (me && k.E.isDown) pose = 'difesa';
    const d = SPRITE[pose], bob = Math.sin(t * (s.moving ? 0.012 : 0.004) + s.phase) * 2.5;
    s.g.clear().setPosition(p.x, p.y).setDepth(p.y - 1);
    s.g.fillStyle(0x042a4a, 0.3).fillEllipse(0, 4, 74 * p.scale, 18 * p.scale);
    if (me) s.g.lineStyle(3, 0xffc93c).strokeEllipse(0, 2, 112 * p.scale, 34 * p.scale);
    s.img.setTexture(pose + '_' + s.team).setOrigin(s.face < 0 ? 1 - d.ox : d.ox, d.oy)
      .setFlipX(s.face < 0).setScale(p.scale).setPosition(p.x, p.y + bob).setDepth(p.y);
    s.num.setPosition(p.x + d.nx * s.face * p.scale, p.y + bob + d.ny * p.scale).setScale(p.scale).setDepth(p.y + 0.1);
  }

  update(time, delta) {
    this.water.update(time);
    const k = this.keys, m = this.me, dt = Math.min(delta, 33) / 1000;
    const dx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    const dy = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    const speed = (k.SHIFT.isDown ? 1.7 : 1) * dt / (Math.hypot(dx, dy) || 1);
    m.u = Phaser.Math.Clamp(m.u + dx * speed * 0.14, 0.03, 0.97);
    m.v = Phaser.Math.Clamp(m.v + dy * speed * 0.28, 0.04, 0.96);
    m.moving = !!(dx || dy);
    if (dx) m.face = dx;
    this.swimmers.forEach((s, i) => {
      if (s !== m && i % 7) {          // gli altri si muovono piano; i portieri restano
        const next = s.u0 + Math.sin(time * 0.0005 + i) * 0.04;
        s.face = next > s.u ? 1 : -1;
        s.u = next;
        s.moving = Math.abs(Math.cos(time * 0.0005 + i)) > 0.5;
      }
      this.drawSwimmer(s, time);
    });
  }
}
