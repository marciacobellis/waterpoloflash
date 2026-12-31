// Classi delle entità di gioco.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const MID_Y = CONFIG.pool.y + CONFIG.pool.h / 2;

class Player {
  constructor(team, number) {
    this.team = team;            // 'home' attacca a destra, 'away' a sinistra
    this.number = number;
    this.dir = team === 'home' ? 1 : -1;
    this.radius = CONFIG.player.radius;
    this.isKeeper = false;
    this.reset(0, 0);
  }

  reset(x, y) {
    Object.assign(this, { x, y, vx: 0, vy: 0, fx: this.dir, fy: 0,
      stamina: CONFIG.stamina.max, cooldown: 0, ripples: [], rippleT: 0,
      aiCharge: null, holdT: 0 });
  }

  // (dx, dy) = direzione voluta; factor = moltiplicatore di velocità
  move(dx, dy, sprint, dt, factor = 1) {
    const P = CONFIG.player, S = CONFIG.stamina;
    const len = Math.hypot(dx, dy);
    if (len > 0) { dx /= len; dy /= len; this.fx = dx; this.fy = dy; }
    const sprinting = sprint && len > 0 && this.stamina > (this.sprinting ? 0 : S.minToSprint);
    this.sprinting = sprinting;
    this.stamina = clamp(this.stamina + (sprinting ? -S.drain : sprint ? 0 : S.regen) * dt, 0, S.max);
    const speed = (sprinting ? P.sprintSpeed : P.swimSpeed) * factor * (0.75 + (this.energy ?? 100) / 400);
    const k = Math.min(1, P.accel * dt);
    this.vx += (dx * speed - this.vx) * k;
    this.vy += (dy * speed - this.vy) * k;
  }

  update(dt) {
    const p = CONFIG.pool, r = this.radius;
    this.x = clamp(this.x + this.vx * dt, p.x + r, p.x + p.w - r);
    this.y = clamp(this.y + this.vy * dt, p.y + r, p.y + p.h - r);
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.wake(dt);
  }

  wake(dt) {
    // Scia: cerchi che si allargano e svaniscono
    this.rippleT -= dt;
    if (this.rippleT <= 0 && Math.hypot(this.vx, this.vy) > 25) {
      this.ripples.push({ x: this.x, y: this.y, age: 0 });
      this.rippleT = this.sprinting ? 0.07 : 0.16;
    }
    this.ripples.forEach(w => w.age += dt);
    this.ripples = this.ripples.filter(w => w.age < 0.7);
  }
}

class Goalkeeper extends Player {
  constructor(team) {
    super(team, 1);
    this.isKeeper = true;
    this.radius = CONFIG.keeper.radius;
  }
  get homeX() {
    const p = CONFIG.pool;
    return this.dir === 1 ? p.x + 24 : p.x + p.w - 24;
  }
}

class Ball {
  constructor() { this.radius = CONFIG.ball.radius; this.reset(); }

  reset() {
    this.x = CONFIG.pool.x + CONFIG.pool.w / 2;
    this.y = MID_Y;
    this.vx = this.vy = 0;
    this.owner = null;
  }

  throw(tx, ty, speed) {
    const d = Math.hypot(tx - this.x, ty - this.y) || 1;
    this.vx = (tx - this.x) / d * speed;
    this.vy = (ty - this.y) / d * speed;
    if (this.owner) this.owner.cooldown = 0.4;
    this.owner = null;
  }

  // Restituisce {type:'goal'|'out', side:'left'|'right'} oppure null
  update(dt) {
    const p = CONFIG.pool, G = CONFIG.goal, B = CONFIG.ball, r = this.radius;
    if (this.owner) {
      const o = this.owner;
      this.x = clamp(o.x + o.fx * (o.radius + 4), p.x + r, p.x + p.w - r);
      this.y = clamp(o.y + o.fy * (o.radius + 4), p.y + r, p.y + p.h - r);
      this.vx = this.vy = 0;
      return null;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const drag = Math.exp(-B.friction * dt);   // attrito dell'acqua
    this.vx *= drag;
    this.vy *= drag;

    // Bordi laterali
    if (this.y < p.y + r || this.y > p.y + p.h - r) {
      this.y = clamp(this.y, p.y + r, p.y + p.h - r);
      this.vy *= -B.bounce;
    }
    // Pali
    for (const px of [p.x, p.x + p.w]) {
      for (const py of [MID_Y - G.halfWidth, MID_Y + G.halfWidth]) {
        const dx = this.x - px, dy = this.y - py, d = Math.hypot(dx, dy), min = r + G.postRadius;
        if (d > 0 && d < min) {
          const nx = dx / d, ny = dy / d, dot = this.vx * nx + this.vy * ny;
          this.x = px + nx * min;
          this.y = py + ny * min;
          if (dot < 0) {
            this.vx = (this.vx - 2 * dot * nx) * B.bounce;
            this.vy = (this.vy - 2 * dot * ny) * B.bounce;
          }
        }
      }
    }
    // Linee di fondo: conta solo la palla che le supera interamente
    const side = this.x + r < p.x ? 'left' : this.x - r > p.x + p.w ? 'right' : null;
    if (side) return { type: Math.abs(this.y - MID_Y) < G.halfWidth ? 'goal' : 'out', side };
    // Palla ferma a cavallo della linea di fondo: la rimettiamo in gioco
    if (Math.hypot(this.vx, this.vy) < 10) this.x = clamp(this.x, p.x + r, p.x + p.w - r);
    return null;
  }
}
