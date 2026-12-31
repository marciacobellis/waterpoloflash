// Giocatori in pixel art. Ogni carattere è un pixel:
// k contorno, c calottina, e paraorecchie, s pelle, d ombra, b occhio, w schiuma.
const SPRITES = {
  swimA: [
    '.......kkkk.....',
    '......kcccck..ss',
    '......kccccck.ss',
    '......kceksbkss.',
    '.......ksssssss.',
    '...ddsssssddss..',
    '.wwsssssssssww..',
    'wwwwwwwwwwwwwwww',
    '..ww..wwww..ww..'],
  swimB: [
    '.......kkkk.....',
    '......kcccck....',
    '......kccccck...',
    '.ss...kceksbk...',
    '..sss..kssssk...',
    '....ssssssddsss.',
    '..wwsssssssssssw',
    'wwwwwwwwwwwwwwww',
    '.ww..wwww..wwww.'],
  idle: [
    '......kkkk......',
    '.....kcccck.....',
    '....kcccccck....',
    '....kceksbsk....',
    '.....kssssk.....',
    '..ssssddddssss..',
    '.ss.ssssssss.ss.',
    'wwwwwwwwwwwwwwww',
    '..www..ww..www..'],
  shoot: [
    'ss..............',
    'ss....kkkk......',
    '.ss..kcccck.....',
    '.ss.kcccccck....',
    '..sskceksbsk....',
    '...ss.kssssk....',
    '....sssddddssss.',
    '.....sssssssssss',
    '.wwwwssssssswww.',
    'wwwwwwwwwwwwwwww'],
};
const PIXEL = 3;

game.drawPlayer = function (p) {
  for (const w of p.ripples) this.circle(w.x, w.y + 8, 6 + w.age * 26, null, `rgba(225,250,255,${0.4 * (1 - w.age / 0.7)})`);
  if (p === this.controlled[this.myTeam]) {
    ctx.strokeStyle = '#ffc93c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 9, 28, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const charging = (this.controlled[p.team] === p && this.charge[p.team]) || p.aiCharge;
  const moving = Math.hypot(p.vx, p.vy) > 35;
  const frame = Math.floor(this.time * (p.sprinting ? 9 : 5) + p.number) % 2;
  const art = SPRITES[charging ? 'shoot' : moving ? (frame ? 'swimA' : 'swimB') : 'idle'];
  const flip = Math.abs(p.fx) > 0.2 ? Math.sign(p.fx) : p.dir;
  const club = Teams.club(p.team);
  const color = { k: '#14060a', c: p.isKeeper ? '#e8333f' : club.cap, e: '#ffc93c',
    s: '#eeb089', d: '#c47f5c', b: '#14060a', w: 'rgba(235,252,255,0.85)' };
  const x = Math.round(p.x), y = Math.round(p.y + (moving ? 0 : Math.sin(this.time * 4 + p.number) * 1.5));
  art.forEach((row, r) => [...row].forEach((ch, c) => {
    if (color[ch]) this.rect(x + flip * (c - 8) * PIXEL - (flip < 0 ? PIXEL : 0), y + (r - 6) * PIXEL, PIXEL, PIXEL, color[ch]);
  }));
  if (charging && this.ball.owner === p) this.hand = { x: x - flip * 21, y: y - 22 };
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText(p.cap ?? p.number, x, y + 20);
};

// Riflessi animati sull'acqua
game.drawWater = function () {
  const p = CONFIG.pool;
  for (let i = 0; i < 170; i++) {
    const x = p.x + (i * 137 + this.time * 9) % (p.w - 18), y = p.y + 6 + (i * 89) % (p.h - 12);
    this.rect(x, y + Math.sin(this.time * 2 + i) * 3, 6 + (i % 3) * 5, 2, i % 4 ? 'rgba(170,235,255,0.28)' : 'rgba(5,50,110,0.3)');
  }
};
