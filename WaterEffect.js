import { LAYER, POOL, VIEW, project } from './config.js';

const TILE = 64;

// Caustiche: una texture ripetibile generata al volo, due strati che scorrono.
export default class WaterEffect {
  constructor(scene) {
    this.makeTexture(scene);
    const shape = scene.make.graphics({ add: false });
    shape.fillPoints([project(0, 0), project(1, 0), project(1, 1), project(0, 1)], true);
    const mask = shape.createGeometryMask();

    const h = POOL.nearY - POOL.farY;
    this.layers = [0.28, 0.16].map((alpha, i) => scene.add
      .tileSprite(0, POOL.farY, VIEW.width, h, 'caustics')
      .setOrigin(0)
      .setTileScale(i ? 1.7 : 1, i ? 0.9 : 0.55)   // schiacciate per la prospettiva
      .setAlpha(alpha)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(LAYER.caustics)
      .setMask(mask));
  }

  makeTexture(scene) {
    if (scene.textures.exists('caustics')) return;
    const tex = scene.textures.createCanvas('caustics', TILE, TILE);
    const ctx = tex.getContext();
    const T = Math.PI * 2 / TILE;
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const n = Math.abs(
          Math.sin(2 * T * x + 1.4 * Math.sin(T * y)) +
          Math.sin(3 * T * y + 1.4 * Math.sin(2 * T * x)) +
          Math.sin(2 * T * (x + y)));
        if (n < 0.45) {
          ctx.fillStyle = n < 0.18 ? '#c8fbff' : '#4fc4dd';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    tex.refresh();
  }

  update(time) {
    const [a, b] = this.layers;
    a.tilePositionX = time * 0.006;
    a.tilePositionY = Math.sin(time * 0.0006) * 6;
    b.tilePositionX = -time * 0.004;
    b.tilePositionY = time * 0.002;
  }
}
