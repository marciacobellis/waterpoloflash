const VIEW = { width: 1280, height: 720 };
// u = lunghezza vasca (0..1), v = profondità (0 lontano, 1 vicino)
const POOL = { farY: 232, nearY: 640, farHalf: 505, nearHalf: 605 };
const GOAL = { v0: 0.37, v1: 0.63, height: 78, depth: 0.04 };
const LAYER = { backdrop: 0, floor: 10, caustics: 20, shadows: 30, foam: 2000, front: 3000 };

function project(u, v, z = 0) {
  const half = POOL.farHalf + (POOL.nearHalf - POOL.farHalf) * v;
  const ground = POOL.farY + (POOL.nearY - POOL.farY) * v;
  const scale = half / POOL.nearHalf;
  return { x: VIEW.width / 2 + (u - 0.5) * 2 * half, y: ground - z * scale, ground, scale };
}
