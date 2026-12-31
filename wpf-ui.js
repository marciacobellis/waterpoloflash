// Tabellone, scritte, fischio
const QUARTER = 120;                 // secondi per tempo
const NAMES = { casa: 'FLASH', ospiti: 'ORCHE' };
class Hud {
  constructor(s) {
    this.s = s;
    const g = s.add.graphics().setDepth(3200);
    box(g, 192, 4, 256, 26, 0x1b0b14);
    box(g, 196, 8, 8, 18, 0x8f1d33);
    box(g, 436, 8, 8, 18, 0x1c3290);
    box(g, 290, 31, 60, 14, 0x1b0b14);
    const t = (x, y, size, color) => s.add.text(x, y, '', { fontFamily: 'monospace', fontSize: size + 'px',
      fontStyle: 'bold', color }).setOrigin(0.5).setDepth(3201);
    this.left = t(244, 17, 14, '#fff6e6');
    this.right = t(396, 17, 14, '#fff6e6');
    this.clock = t(320, 17, 14, '#ffc93c');
    this.shot = t(320, 38, 12, '#ff5a4d');
    this.msg = t(320, 140, 32, '#ffc93c').setStroke('#10060f', 6).setShadow(3, 3, '#7a1f33', 0, true, true);
  }
  update() {
    const s = this.s, c = Math.ceil(s.time2);
    this.left.setText(`${NAMES.casa}  ${s.score.casa}`);
    this.right.setText(`${s.score.ospiti}  ${NAMES.ospiti}`);
    this.clock.setText(`${s.quarter}° ${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}`);
    this.shot.setText(Math.ceil(Math.max(0, s.shotClock)));
  }
  say(text, big) {
    this.msg.setText(text).setScale(big ? 0.3 : 0.6).setAlpha(1);
    this.s.tweens.killTweensOf(this.msg);
    this.s.tweens.add({ targets: this.msg, scale: big ? 1.4 : 0.7, duration: 300, ease: 'Back.easeOut' });
    this.s.tweens.add({ targets: this.msg, alpha: 0, delay: big ? 1900 : 1100, duration: 300 });
  }
  whistle() {
    try {
      const a = this.s.sound.context, o = a.createOscillator(), g = a.createGain();
      o.type = 'square'; o.frequency.value = 2100; g.gain.value = 0.04;
      o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + 0.22);
    } catch (e) { /* audio non disponibile */ }
  }
}
