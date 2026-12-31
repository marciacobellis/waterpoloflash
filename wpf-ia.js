// Movimento fluido, tattica di squadra, portatore di palla e portieri
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const nearest = (list, o) => list.reduce((b, p) => !b || dist(p, o) < dist(b, o) ? p : b, null);
const attackX = team => WORLD.goalX[team === 'casa' ? 1 : 0];
const ownX = team => WORLD.goalX[team === 'casa' ? 0 : 1];
// distanza dalla porta, y. L'ultimo è il centroboa ai 2 metri
const FORMA = [[105, 34], [150, 72], [172, 130], [150, 188], [105, 226], [46, 130]];

const IA = {
  // Accelerazione e frenata morbide: (vx, vy) è la velocità voluta
  steer(p, vx, vy, dt) {
    const k = 1 - Math.exp(-6 * dt);
    p.vx += (vx - p.vx) * k;
    p.vy += (vy - p.vy) * k;
    if (!vx && !vy && Math.hypot(p.vx, p.vy) < 5) p.vx = p.vy = 0;
    p.x = Phaser.Math.Clamp(p.x + p.vx * dt, 12, 588);
    p.y = Phaser.Math.Clamp(p.y + p.vy * dt, 8, 252);
    const v = Math.hypot(p.vx, p.vy);
    p.moving = p.moving ? v > 7 : v > 15;          // isteresi: niente sfarfallio
    if (Math.abs(p.vx) > 9) p.face = Math.sign(p.vx);
  },
  goTo(p, x, y, max, dt) {
    const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy);
    // zona morta: arriva a 6 px e si ferma; riparte solo oltre 12
    p.arrived = d < (p.arrived ? 12 : 6);
    const v = p.arrived ? 0 : Math.min(max, d * 2.5) / d;
    this.steer(p, dx * v || 0, dy * v || 0, dt);
  },

  field(s, p, dt) {
    const ball = s.ball, o = ball.owner, foes = s.team(p.team === 'casa' ? 'ospiti' : 'casa');
    const mates = s.team(p.team).filter(q => q !== s.me);
    if (!o && nearest(mates, ball) === p) return this.goTo(p, ball.x, ball.y, 62, dt);
    if (s.possession === p.team) {
      if ((p.think -= dt) <= 0) {                  // ogni tanto cambia smarcamento
        p.think = 1.5 + Math.random() * 2;
        p.off = { x: (Math.random() - 0.5) * 44, y: (Math.random() - 0.5) * 44 };
      }
      const [d, y] = FORMA[p.i - 1], gx = attackX(p.team), k = p.i === 6 ? 0.25 : 1;
      return this.goTo(p, gx + (gx > 300 ? -1 : 1) * (d + p.off.x * k), y + p.off.y * k, 52, dt);
    }
    if (o && !o.keeper && nearest(mates, o) === p) return this.goTo(p, o.x, o.y, 60, dt);
    const man = foes[p.i - 1], gx = ownX(p.team);  // marca tra l'uomo e la propria porta
    this.goTo(p, man.x + (gx - man.x) * 0.14, man.y + (130 - man.y) * 0.14, 50, dt);
  },

  carrier(s, p, dt) {
    p.hold += dt;
    const foes = s.players.filter(q => q.team !== p.team);
    const free = q => dist(q, nearest(foes, q));
    const gx = attackX(p.team), dir = gx > 300 ? 1 : -1, far = Math.abs(gx - p.x);
    if (!p.keeper && ((p.hold > 0.9 && far < 175 && Math.random() < dt * (far < 80 ? 2 : 0.8)) || (s.shotClock < 3 && p.hold > 0.3))) {
      return s.shoot(p, Math.random() < 0.55 ? 0.7 : Math.random(), Math.random() < 0.5 ? -1 : 1);
    }
    if (p.hold > (p.keeper ? 1.1 : 2.8) || (p.hold > 0.8 && free(p) < 26)) {
      const score = q => Math.min(70, free(q)) + (q.x - p.x) * dir * 0.3 - dist(p, q) * 0.1;
      const to = s.team(p.team).filter(q => q !== p).sort((a, b) => score(b) - score(a))[0];
      return s.passTo(p, to);
    }
    if (p.keeper) return this.steer(p, 0, 0, dt);
    this.goTo(p, gx - dir * 110, p.y + (130 - p.y) * 0.3, 40, dt);
  },

  keeper(s, p, dt) {
    const b = s.ball, gx = ownX(p.team), dir = gx < 300 ? 1 : -1, [a, z] = WORLD.mouth;
    p.dive -= dt;
    // Tiro verso lo specchio: prevede il punto d'arrivo e si tuffa
    if (!b.owner && b.shot && b.vx * dir < -60 && p.dive <= -0.6) {
      const t = (gx - b.x) / b.vx, y = b.y + b.vy * t;
      if (t > 0 && t < 0.7 && y > a - 4 && y < z + 4) { p.dive = 0.55; p.diveY = y; }
    }
    const y = p.dive > 0 ? p.diveY : Phaser.Math.Clamp(b.y, a + 12, z - 12);
    this.goTo(p, gx + dir * 9, y, p.dive > 0 ? 80 : 34, dt);
    p.face = dir;
  },
};
