// Tutte le costanti di bilanciamento. Unità: pixel e secondi.
const CONFIG = {
  pool: { x: 60, y: 50, w: 880, h: 500 },
  goal: { halfWidth: 70, depth: 34, postRadius: 5 },

  player: {
    radius: 15,
    swimSpeed: 115,      // velocità di nuoto
    sprintSpeed: 185,    // velocità di scatto
    accel: 6,            // reattività: basso = più "scivoloso"
    carrierFactor: 0.85, // rallentamento con la palla
    chargeFactor: 0.35,  // rallentamento mentre carica il tiro
  },
  stamina: { max: 100, drain: 38, regen: 14, minToSprint: 8 },

  keeper: { radius: 16, speed: 95, reaction: 5 }, // reaction alto = più reattivo

  ball: { radius: 8, friction: 1.1, bounce: 0.6, passSpeed: 430, catchRadius: 23 },

  shot: {
    chargeSpeed: 0.95,   // riempimento barra (1 = piena in 1s)
    greenMin: 0.62,
    greenMax: 0.82,
    powerSpeed: 740,     // tiro perfetto
    weakSpeed: 330,      // tiro anticipato
    lateSpeed: 560,      // tiro in ritardo
  },

  ai: {
    speedFactor: 0.82,   // avversari e compagni rispetto al giocatore
    shootRange: 300,
    passPressure: 50,    // distanza del marcatore che induce al passaggio
    stealRate: 0.9,      // probabilità al secondo di rubare palla a contatto
  },

  possessionTime: 30,
  goalPause: 1.6,
};
