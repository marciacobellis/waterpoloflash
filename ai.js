// IA: smarcamento, marcatura, portatore di palla e portieri.
const AI = {
  update(game, dt) {
    for (const p of game.players) {
      if (game.isHuman(p)) continue;
      if (game.ball.owner === p) this.carrier(game, p, dt);
      else if (p.isKeeper) this.keeper(game, p, dt);
      else this.fieldPlayer(game, p, dt);
    }
  },

  // Nuota verso un punto, rallentando in arrivo
  goTo(p, x, y, dt, sprint = false) {
    const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy);
    const f = CONFIG.ai.speedFactor * Math.min(1, d / 30);
    p.move(d > 4 ? dx : 0, d > 4 ? dy : 0, sprint, dt, f);
  },

  nearest(list, target) {
    return list.reduce((best, p) => !best || dist(p, target) < dist(best, target) ? p : best, null);
  },

  fieldPlayer(game, p, dt) {
    const { ball } = game;
    const mates = game.players.filter(q => q.team === p.team && !q.isKeeper && !game.isHuman(q));
    const foes = game.players.filter(q => q.team !== p.team && !q.isKeeper);

    // Palla libera: il più vicino la insegue
    if (!ball.owner && this.nearest(mates, ball) === p) return this.goTo(p, ball.x, ball.y, dt, p.stamina > 40);

    if (game.possession === p.team) {
      // Attacco: posizione sulla corsia, allontanandosi dal marcatore
      const lane = [-150, 0, 150][p.number - 2];
      let x = game.goalX(p.team) - p.dir * (p.number === 3 ? 130 : 220);
      let y = MID_Y + lane + Math.sin(game.time * 1.3 + p.number * 2) * 35;
      const foe = this.nearest(foes, p);
      const d = dist(p, foe);
      if (d < 80 && d > 0) { x += (p.x - foe.x) / d * 80; y += (p.y - foe.y) / d * 80; }
      return this.goTo(p, x, y, dt);
    }

    // Difesa: uno pressa il portatore, gli altri marcano (lato porta)
    const carrier = ball.owner;
    if (carrier && !carrier.isKeeper) {
      const presser = this.nearest(mates, carrier);
      if (p === presser) return this.goTo(p, ball.x, ball.y, dt, dist(p, carrier) > 70 && p.stamina > 30);
    }
    const marks = foes.filter(f => f !== carrier).sort((a, b) => a.number - b.number);
    const others = mates.filter(m => !carrier || m !== this.nearest(mates, carrier));
    const man = marks[Math.max(0, others.indexOf(p)) % marks.length];
    const ownGoal = game.goalX(p.team === 'home' ? 'away' : 'home');
    this.goTo(p, man.x + (ownGoal - man.x) * 0.18, man.y + (MID_Y - man.y) * 0.18, dt);
  },

  carrier(game, p, dt) {
    const gx = game.goalX(p.team);
    p.holdT += dt;
    const mates = game.players.filter(q => q.team === p.team && q !== p && !q.isKeeper);
    const foes = game.players.filter(q => q.team !== p.team);
    const freedom = q => dist(q, this.nearest(foes, q));

    if (p.aiCharge !== null) {               // sta caricando il tiro
      p.move(p.dir, 0, false, dt, 0.25);
      p.aiCharge.value += CONFIG.shot.chargeSpeed * dt;
      if (p.aiCharge.value >= p.aiCharge.release) game.shoot(p, p.aiCharge.value);
      return;
    }
    if (!p.isKeeper && Math.abs(gx - p.x) < CONFIG.ai.shootRange && p.holdT > 0.5) {
      p.aiCharge = { value: 0, release: 0.55 + Math.random() * 0.35 };
      return;
    }
    const pressed = freedom(p) < CONFIG.ai.passPressure && p.holdT > 0.7;
    if (pressed || p.holdT > (p.isKeeper ? 1.2 : 4)) {
      const score = q => freedom(q) + (q.x - p.x) * p.dir * 0.4;
      return game.pass(p, mates.sort((a, b) => score(b) - score(a))[0]);
    }
    if (p.isKeeper) return p.move(p.dir, 0, false, dt, 0.3);
    this.goTo(p, gx - p.dir * 180, MID_Y + (p.y - MID_Y) * 0.5, dt);
  },

  // Il portiere segue la palla tra i pali, con un tempo di reazione
  keeper(game, k, dt) {
    const b = game.ball, half = CONFIG.goal.halfWidth;
    let x = k.homeX;
    let y = MID_Y + clamp((b.y - MID_Y) * 0.7, -half + 14, half - 14);
    if (!b.owner && Math.hypot(b.vx, b.vy) < 120 && dist(b, { x: k.homeX, y: MID_Y }) < 120) { x = b.x; y = b.y; }
    const s = CONFIG.keeper.speed;
    const t = Math.min(1, CONFIG.keeper.reaction * dt);
    k.vx += (clamp((x - k.x) * 6, -s, s) - k.vx) * t;
    k.vy += (clamp((y - k.y) * 6, -s, s) - k.vy) * t;
    k.fx = k.dir; k.fy = 0;
  },
};
