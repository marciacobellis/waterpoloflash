const VIEW = { width: 640, height: 360 };
const POOL = { farY: 114, nearY: 318, farHalf: 252, nearHalf: 302 };
// Unità di gioco: x = 0..W (lunghezza), y = 0..H (profondità), z = altezza sull'acqua
const WORLD = { W: 600, H: 260, G: 260, goalX: [30, 570], mouth: [96, 164], barZ: 34 };
const GOAL = { v0: WORLD.mouth[0] / WORLD.H, v1: WORLD.mouth[1] / WORLD.H, height: 38, depth: 0.045 };
const SHOT = { charge: 0.95, green0: 0.6, green1: 0.8, power: 390, weak: 210, pass: 260 };

function project(u, v, z = 0) {
  const half = POOL.farHalf + (POOL.nearHalf - POOL.farHalf) * v;
  const ground = POOL.farY + (POOL.nearY - POOL.farY) * v;
  const scale = half / POOL.nearHalf;
  return { x: VIEW.width / 2 + (u - 0.5) * 2 * half, y: ground - z * scale, ground, scale };
}
const toScreen = (o, z = 0) => project(o.x / WORLD.W, o.y / WORLD.H, z);
