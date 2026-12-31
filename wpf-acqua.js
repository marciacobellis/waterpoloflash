// Caustiche ciano a pixel netti, due strati che scorrono
class WaterEffect {
  constructor(scene) {
    const tex = scene.textures.createCanvas('caustics', 64, 64), ctx = tex.getContext();
    const T = Math.PI * 2 / 64;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const n = Math.abs(Math.sin(2 * T * x + 1.6 * Math.sin(T * y)) +
        Math.sin(3 * T * y + 1.6 * Math.sin(2 * T * x)) + Math.sin(2 * T * (x + y)));
      if (n < 0.24) { ctx.fillStyle = n < 0.09 ? '#7ffcff' : '#16b7d8'; ctx.fillRect(x, y, 1, 1); }
    }
    tex.refresh();
    const shape = scene.make.graphics({ add: false });
    shape.fillPoints([project(0, 0), project(1, 0), project(1, 1), project(0, 1)], true);
    const mask = shape.createGeometryMask();
    this.layers = [0.4, 0.2].map((a, i) => scene.add.tileSprite(0, POOL.farY, VIEW.width, POOL.nearY - POOL.farY, 'caustics')
      .setOrigin(0).setTileScale(i ? 1.5 : 1, i ? 0.8 : 0.55).setAlpha(a)
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(20).setMask(mask));
  }
  update(t) {
    this.layers[0].tilePositionX = t * 0.006;
    this.layers[1].tilePositionX = -t * 0.004;
    this.layers[1].tilePositionY = t * 0.002;
  }
}
