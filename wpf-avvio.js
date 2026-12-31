// Carica gli sprite (incorporati in wpf-sprite.js) e poi avvia il gioco
const IMG = {};
Promise.all(Object.entries(SPRITE).flatMap(([pose, d]) => ['casa', 'ospiti'].map(team => {
  const img = IMG[pose + '_' + team] = new Image();
  img.src = d[team];
  return img.decode();
}))).then(() => {
window.WPF = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: VIEW.width,
  height: VIEW.height,
  pixelArt: true,
  roundPixels: true,

  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [MainScene],
});
});
