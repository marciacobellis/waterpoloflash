// Palla con fisica a tre assi
class Ball {
  constructor(scene) {
    this.s = scene;
    this.g = scene.add.graphics();
    this.shadow = scene.add.graphics().setDepth(30);
    this.trail = [];
    this.reset();
  }
  reset() { Object.assign(this, { x: 300, y: 130, z: 0, vx: 0, vy: 0, vz: 0, owner: null, hot: 0, shot: false, last: null, trail: [], shot: null, last: 'casa' }); }
  // Lancio verso (tx, ty, tz) con tempo di volo T
  launch(tx, ty, tz, T) {
    if (this.owner) this.owner.cool = 0.5;
    this.owner = null;
    this.shot = null;
    this.vx = (tx - this.x) / T;
    this.vy = (ty - this.y) / T;
    this.vz = (tz - this.z) / T + WORLD.G * T / 2;
  }
  update(dt) {
    this.hot -= dt;
    if (this.owner) {
      const o = this.owner;
      Object.assign(this, { x: o.x + o.face * 10, y: o.y + 1, z: o.charging ? 26 : 6 });
      return null;
    }
    const oldX = this.x;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vz -= WORLD.G * dt;
    this.z += this.vz * dt;
    if (this.z <= 0) {                       // acqua: rimbalzo smorzato e attrito
      this.z = 0;
      if (this.vz < -45) { this.vz *= -0.4; this.vx *= 0.75; this.vy *= 0.75; this.s.splash(this, 14); }
      else this.vz = 0;
      const drag = Math.exp(-1.6 * dt);
      this.vx *= drag; this.vy *= drag;
    }
    for (const gx of WORLD.goalX) {
      if ((oldX - gx) * (this.x - gx) > 0 || oldX === gx) continue;
      const inward = gx < 300 ? this.vx < 0 : this.vx > 0;
      const [a, b] = WORLD.mouth;
      const post = Math.abs(this.y - a) < 5 || Math.abs(this.y - b) < 5;
      const bar = this.y > a && this.y < b && Math.abs(this.z - WORLD.barZ) < 4;
      if (post && this.z < WORLD.barZ + 4 || bar) { this.vx *= -0.55; this.x = oldX; }
      else if (inward && this.y > a && this.y < b && this.z < WORLD.barZ) return gx < 300 ? 'ospiti' : 'casa';
    }
    const inMouth = this.y > WORLD.mouth[0] && this.y < WORLD.mouth[1];
    if (!inMouth && (this.x < 14 || this.x > 586)) return this.x < 300 ? 'fuori-sx' : 'fuori-dx';
    if (this.x < 4 || this.x > 596) { this.x = Phaser.Math.Clamp(this.x, 4, 596); this.vx *= -0.5; }
    if (this.y < 4 || this.y > 256) { this.y = Phaser.Math.Clamp(this.y, 4, 256); this.vy *= -0.5; }
    return null;
  }
  draw() {
    const p = toScreen(this, this.z), q = toScreen(this);
    this.shadow.clear().fillStyle(INK, 0.45).fillEllipse(q.x, q.y + 3, 10, 4);
    this.trail = this.hot > 0 ? [...this.trail.slice(-7), p] : this.trail.slice(1);
    const g = this.g.clear().setDepth(q.y + 1);
    this.trail.forEach((t, i) => g.fillStyle(0xfff27a, (i + 1) / 12).fillRect(t.x - 3, t.y - 3, 6, 6));
    if (this.owner) return;              // in mano: la palla è già nello sprite
    const x = Math.round(p.x), y = Math.round(p.y);
    g.fillStyle(INK).fillRect(x - 3, y - 5, 6, 10).fillRect(x - 5, y - 3, 10, 6);
    g.fillStyle(0xffc93c).fillRect(x - 3, y - 4, 6, 8).fillRect(x - 4, y - 3, 8, 6);
    g.fillStyle(0xd93a3a).fillRect(x - 4, y, 8, 2);
    g.fillStyle(0xfff6c0).fillRect(x - 2, y - 3, 2, 2);
  }
}
