// Arena 16-bit: tutto a rettangoli con contorno nero e due toni
const INK = 0x10060f;
function box(g, x, y, w, h, c, shade) {
  g.fillStyle(INK).fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle(c).fillRect(x, y, w, h);
  if (shade !== undefined) g.fillStyle(shade).fillRect(x + Math.ceil(w * 0.65), y, Math.floor(w * 0.35), h);
}
function line(g, a, b, w, c) {
  g.lineStyle(w + 2, INK).lineBetween(a.x, a.y, b.x, b.y);
  g.lineStyle(w, c).lineBetween(a.x, a.y, b.x, b.y);
}

const Art = {
  arena(s) {
    const g = s.add.graphics(), rnd = new Phaser.Math.RandomDataGenerator(['lido']);
    [0x140a2e, 0x2b1145, 0x55194f, 0x8c2650, 0xc8484a].forEach((c, i) => g.fillStyle(c).fillRect(0, i * 8, 640, 8));
    const shirts = [[0xd93a3a, 0x8f1f2c], [0xffc93c, 0xc4871b], [0x2fa89a, 0x1b6a66], [0x4a5fc4, 0x2c3a80], [0xf2e8d8, 0xb6a896]];
    for (let row = 0; row < 4; row++) {
      const y = 36 + row * 14;
      g.fillStyle(0x1d0d22).fillRect(0, y, 640, 14);
      g.fillStyle(0x452444).fillRect(0, y + 11, 640, 3);
      for (let x = 5 + (row % 2) * 6; x < 640; x += 12) {
        if (x % 160 < 14 || rnd.frac() < 0.08) continue;   // scalinate
        const [c, d] = rnd.pick(shirts), up = rnd.frac() < 0.2 ? 2 : 0;
        box(g, x, y + 7 - up, 8, 6, c, d);
        box(g, x + 1, y + 1 - up, 6, 5, rnd.pick([0xeeb089, 0xb8744f, 0x80513c]));
        g.fillStyle(rnd.pick([INK, 0x6b3d1f, 0xd9a441])).fillRect(x + 1, y + 1 - up, 6, 2);
        if (up) { g.fillStyle(c).fillRect(x - 2, y + 1, 2, 6).fillRect(x + 8, y + 1, 2, 6); }
      }
    }
    g.fillStyle(0xd9ae82).fillRect(0, 93, 640, 267);
    for (let y = 93; y < 360; y += 10) for (let x = (y % 20); x < 640; x += 20) g.fillStyle(0xc4956b).fillRect(x, y, 10, 10);
    g.fillStyle(INK).fillRect(0, 92, 640, 2);
    for (const x of [96, 448]) {
      box(g, x, 88, 96, 11, 0x7a1f33, 0x5a1426);
      s.add.text(x + 48, 94, 'WATER POLO FLASH', { fontFamily: 'monospace', fontSize: '9px', color: '#ffc93c' }).setOrigin(0.5);
    }
    // Coni 2 m (rossi) e 5 m (gialli)
    for (const [off, c] of [[46, 0xe0413f], [120, 0xffc93c]]) for (const x of [30 + off, 570 - off]) {
      for (const v of [-0.04, 1.07]) {
        const p = project(x / 600, v);
        g.fillStyle(INK).fillTriangle(p.x - 6, p.y + 1, p.x, p.y - 12, p.x + 6, p.y + 1);
        g.fillStyle(c).fillTriangle(p.x - 4, p.y, p.x, p.y - 9, p.x + 4, p.y);
      }
    }
    // Blocchi di partenza ai lati
    for (const u of [-0.055, 1.055]) for (const v of [0.12, 0.3, 0.7, 0.88]) {
      const p = project(u, v);
      box(g, p.x - 7, p.y - 7, 14, 9, 0x8c9bb0, 0x5d6b80);
      box(g, p.x - 8, p.y - 10, 16, 3, 0xf2e8d8);
    }
    this.water(s);
    this.ropes(s);
    this.goal(s, 0.05, -1);
    this.goal(s, 0.95, 1);
  },
  water(s) {
    const g = s.add.graphics().setDepth(10);
    const quad = (u0, u1, v0, v1, c, a = 1) => g.fillStyle(c, a)
      .fillPoints([project(u0, v0), project(u1, v0), project(u1, v1), project(u0, v1)], true);
    quad(-0.022, 1.022, -0.045, 1.05, INK);
    quad(-0.018, 1.018, -0.035, 1.038, 0xf2e8d8);
    [0x052c63, 0x06367a, 0x074190, 0x084da3, 0x095ab3, 0x0a68c0].forEach((c, i) => quad(0, 1, i / 6, (i + 1) / 6, c));
    for (let v = 0.12; v < 1; v += 0.19) quad(0.04, 0.96, v, v + 0.025, 0x021a40, 0.55);
    quad(0.498, 0.502, 0, 1, 0xf2e8d8, 0.7);
  },
  ropes(s) {
    const bead = (u, v, c) => {
      const p = project(u, v), g = s.add.graphics().setDepth(p.ground);
      box(g, Math.round(p.x) - 2, Math.round(p.y) - 2, 4, 3, c);
    };
    const col = u => Math.min(u, 1 - u) < 0.12 ? 0xe0413f : Math.min(u, 1 - u) < 0.25 ? 0xffc93c : 0xf2e8d8;
    for (let i = 0; i <= 64; i++) { bead(i / 64, 0, col(i / 64)); bead(i / 64, 1, col(i / 64)); }
    for (let i = 1; i < 22; i++) { bead(0, i / 22, 0xe0413f); bead(1, i / 22, 0xe0413f); }
  },
  goal(s, u, dir) {
    const { v0, v1, height: h, depth } = GOAL;
    const back = s.add.graphics().setDepth(project(u, v0).y), front = s.add.graphics().setDepth(project(u, v1).y);
    const P = (v, z, t = 0) => project(u + dir * depth * t, v, z);
    back.lineStyle(1, 0xf2e8d8, 0.55);
    for (let i = 0; i <= 8; i++) { const v = v0 + (v1 - v0) * i / 8, a = P(v, h), b = P(v, 0, 1); back.lineBetween(a.x, a.y, b.x, b.y); }
    for (let i = 1; i <= 4; i++) { const a = P(v0, h * (1 - i / 4), i / 4), b = P(v1, h * (1 - i / 4), i / 4); back.lineBetween(a.x, a.y, b.x, b.y); }
    for (const [g, v] of [[back, v0], [front, v1]]) {
      line(g, P(v, 0), P(v, h), 3, 0xf2e8d8);
      for (let z = 4; z < h; z += 12) { const a = P(v, z), b = P(v, z + 6); g.lineStyle(3, 0xe0413f).lineBetween(a.x, a.y, b.x, b.y); }
    }
    line(front, P(v0, h), P(v1, h), 3, 0xf2e8d8);
  },
  // Arbitro: due fotogrammi di camminata
  referee(g, step) {
    g.clear();
    box(g, -3, -28, 6, 6, 0xeeb089, 0xb8744f);
    g.fillStyle(0x2a1208).fillRect(-3, -28, 6, 2);
    box(g, -5, -21, 10, 10, 0xf2e8d8, 0xb6a896);
    box(g, -4, -10, 8, 4, 0x2a2a55);
    box(g, -4 - step, -5, 3, 6, 0xeeb089);
    box(g, 1 + step, -5, 3, 6, 0xb8744f);
  },
};
