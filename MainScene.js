import { VIEW, POOL, GOAL, LAYER, COLORS, project } from './config.js';
import WaterEffect from './WaterEffect.js';

export default class MainScene extends Phaser.Scene {
  constructor() { super('main'); }

  create() {
    this.rng = new Phaser.Math.RandomDataGenerator(['lido']);
    this.drawBackdrop();
    this.drawFloor();
    this.water = new WaterEffect(this);
    this.drawLaneRopes();
    this.drawGoal(0, -1);
    this.drawGoal(1, 1);
    this.drawFront();
  }

  update(time) { this.water.update(time); }

  // Cielo al tramonto, gradinate, pubblico e solarium
  drawBackdrop() {
    const g = this.add.graphics().setDepth(LAYER.backdrop);
    [0x3b1c4a, 0x7a2b55, 0xc4485a, 0xf2865a, 0xffc06a].forEach((c, i) =>
      g.fillStyle(c).fillRect(0, i * 9, VIEW.width, 9));
    g.fillStyle(COLORS.deckShade).fillRect(0, 36, VIEW.width, VIEW.height - 36);
    for (let row = 0; row < 4; row++) {
      const y = 40 + row * 12;
      g.fillStyle(row % 2 ? 0x8d6275 : 0x7a5268).fillRect(0, y, VIEW.width, 12);
      for (let x = 6 + row * 3; x < VIEW.width; x += 11) {
        if (this.rng.frac() < 0.18) continue;
        g.fillStyle(this.rng.pick([0xffc93c, 0x2fb5a8, 0xfff6e6, 0xe0413f, 0x5566cc])).fillRect(x, y + 4, 6, 6);
        g.fillStyle(this.rng.pick([0xeeb089, 0xc47f5c, 0x8a5a44])).fillRect(x + 1, y, 4, 4);
      }
    }
    g.fillStyle(COLORS.deck).fillRect(0, 88, VIEW.width, VIEW.height - 88);
    g.lineStyle(1, COLORS.deckShade, 0.5);
    for (let x = 0; x < VIEW.width; x += 24) g.lineBetween(x, 88, x, VIEW.height);
    this.add.text(VIEW.width / 2, 90, ' WATER POLO FLASH ', {
      fontFamily: 'monospace', fontSize: '12px', color: '#ffc93c', backgroundColor: '#7a1f33',
    }).setOrigin(0.5).setDepth(LAYER.backdrop + 1);
    this.drawReferee(project(0.5, 0).x, 108, LAYER.backdrop + 2);
  }

  // Fondo vasca: acqua a fasce, corsie scure e linea di metà campo
  drawFloor() {
    const g = this.add.graphics().setDepth(LAYER.floor);
    const quad = (u0, u1, v0, v1, color, alpha = 1) => g.fillStyle(color, alpha)
      .fillPoints([project(u0, v0), project(u1, v0), project(u1, v1), project(u0, v1)], true);
    quad(-0.02, 1.02, -0.04, 1.04, COLORS.white);
    for (let i = 0; i < 10; i++) {
      const color = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.ValueToColor(COLORS.waterDeep),
        Phaser.Display.Color.ValueToColor(COLORS.water), 9, i);
      quad(0, 1, i / 10, (i + 1) / 10, Phaser.Display.Color.GetColor(color.r, color.g, color.b));
    }
    for (let v = 0.14; v < 1; v += 0.18) quad(0.04, 0.96, v, v + 0.025, 0x06324f, 0.45);
    quad(0.498, 0.502, 0, 1, COLORS.white, 0.55);
  }

  // Galleggianti: ogni pallina ha depth = y, così i giocatori passano davanti o dietro
  drawLaneRopes() {
    const color = u => {
      const d = Math.min(u, 1 - u);
      return d < 0.08 ? COLORS.red : d < 0.2 ? COLORS.gold : COLORS.white;
    };
    const bead = (u, v, c) => {
      const p = project(u, v);
      this.add.ellipse(p.x, p.y, 6 * p.scale, 4 * p.scale, c).setStrokeStyle(1, 0x3a1020).setDepth(p.y);
    };
    for (let i = 0; i <= 70; i++) { bead(i / 70, 0, color(i / 70)); bead(i / 70, 1, color(i / 70)); }
    for (let i = 1; i < 24; i++) {
      const v = i / 24;
      if (v > GOAL.v0 - 0.02 && v < GOAL.v1 + 0.02) continue;   // spazio per le porte
      bead(0, v, COLORS.red);
      bead(1, v, COLORS.red);
    }
  }

  // Porta in due grafiche: rete e palo lontano dietro, palo vicino davanti
  drawGoal(u, dir) {
    const { v0, v1, height, depth } = GOAL;
    const back = this.add.graphics().setDepth(project(u, v0).y);
    const front = this.add.graphics().setDepth(project(u, v1).y);
    const P = (v, z, d = 0) => project(u + dir * depth * d, v, z);
    const line = (g, a, b, w = 1, c = COLORS.white, alpha = 1) =>
      g.lineStyle(w, c, alpha).lineBetween(a.x, a.y, b.x, b.y);

    for (let i = 0; i <= 6; i++) {
      const v = v0 + (v1 - v0) * i / 6;
      line(back, P(v, height), P(v, 0, 1), 1, COLORS.white, 0.5);
    }
    for (let i = 1; i <= 3; i++) {
      const t = i / 3;
      line(back, P(v0, height * (1 - t), t), P(v1, height * (1 - t), t), 1, COLORS.white, 0.5);
    }
    for (const [g, v] of [[back, v0], [front, v1]]) {
      line(g, P(v, 0), P(v, height), 3);
      line(g, P(v, height), P(v, 0, 1), 1);
      for (let z = 3; z < height; z += 9) line(g, P(v, z), P(v, z + 4), 3, COLORS.red);
    }
    line(front, P(v0, height), P(v1, height), 3);
  }

  // Primo piano: arbitro e ombrelloni sul bordo vicino
  drawFront() {
    this.drawReferee(project(0.72, 1).x, 350, LAYER.front);
    const g = this.add.graphics().setDepth(LAYER.front);
    for (const x of [44, 596]) {
      g.fillStyle(0x3a1020).fillRect(x - 1, 340, 3, 20);
      g.fillStyle(COLORS.burgundy).fillTriangle(x - 30, 346, x, 328, x + 30, 346);
      g.fillStyle(COLORS.gold).fillTriangle(x - 10, 346, x, 328, x + 10, 346);
    }
  }

  drawReferee(x, y, depth) {
    const g = this.add.graphics().setDepth(depth);
    const r = (dx, dy, w, h, c) => g.fillStyle(c).fillRect(x + dx, y + dy, w, h);
    r(-3, -28, 6, 3, 0x3a1020);
    r(-3, -25, 6, 5, 0xc47f5c);
    r(-6, -20, 12, 10, COLORS.white);
    r(-5, -10, 10, 4, 0x2a2a44);
    r(-4, -6, 3, 6, 0xc47f5c);
    r(1, -6, 3, 6, 0xc47f5c);
    r(6, -19, 7, 3, 0xc47f5c);
  }
}
