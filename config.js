export const VIEW = { width: 640, height: 360 };

// Vasca in coordinate logiche: u = lunghezza (0..1), v = profondità (0 lontano, 1 vicino)
export const POOL = {
  farY: 112, nearY: 318,        // bordo lontano e vicino sullo schermo
  farHalf: 250, nearHalf: 300,  // mezza larghezza: crea la prospettiva
};

export const GOAL = { v0: 0.37, v1: 0.63, height: 30, depth: 0.04 };

// Profondità di disegno. Gli oggetti "in acqua" usano depth = y (100..330)
export const LAYER = { backdrop: 0, floor: 10, caustics: 20, shadows: 30, foam: 2000, front: 3000 };

export const COLORS = {
  water: 0x1596b8, waterDeep: 0x0b5f8a, deck: 0xe8c9a0, deckShade: 0xb98d6b,
  burgundy: 0x7a1f33, gold: 0xffc93c, white: 0xfff6e6, red: 0xe0413f,
};

// Da coordinate di vasca a coordinate schermo; z = altezza sull'acqua in pixel.
// Servirà anche a giocatori e palla.
export function project(u, v, z = 0) {
  const half = POOL.farHalf + (POOL.nearHalf - POOL.farHalf) * v;
  const ground = POOL.farY + (POOL.nearY - POOL.farY) * v;
  const scale = half / POOL.nearHalf;
  return { x: VIEW.width / 2 + (u - 0.5) * 2 * half, y: ground - z * scale, ground, scale };
}
