// Omini compatti (galleggiamento e nuoto, 2 fotogrammi). k = contorno automatico
// c calottina, h luce calottina, e paraorecchie, s pelle, d ombra, b occhio, w schiuma, a schiuma azzurra
const OMINI = {
  idle0: ['.........cccc.........', '........chhccc........', '........ccccccc.......', '........eesssbs.......', '........eessssd.......',
          '.........ssssd........', '.....sssssdddsssss....', '....ssssssssssssssd...', '...sssdssssdssssdsdd..', '...ssddsssssssssddsd..',
          '..wssawsssddsswwassw..', '.wwwwwwwawwwwwwawwwww.', '..awwawwwwawwwwwwaww..'],
  idle1: ['.........cccc.........', '........chhccc........', '........ccccccc.......', '........eesssbs.......', '........eessssd.......',
          '.........ssssd........', '......ssssdddssss.....', '.....ssssssssssssd....', '....ssdssssdsssdsd....', '..sssddsssssssssddss..',
          '.wwssawsssddsswwassww.', 'wwawwwwwawwwwwwawwwaww', '.wwwawwwwwwawwwwwawww.'],
  swim0: ['......................', '......................', '..............ssd.....', '.............ss.sd....', '............ss...sd...',
          '..........cccc....s...', '.........chhccc.......', '.........eecsbs.......', '....ssssseessssss.....', '.sssssssssssssdd......',
          'wsawwssdddssssawwwsw..', 'wwwwwwwwawwwwwwwwwwww.', '.awwawwwwwwawwwwawwa..'],
  swim1: ['......................', '......................', '......................', '......................', '......................',
          '..........cccc........', '.........chhccc.......', '..ss.....eecsbs.......', '...sssssseesssssss....', '.sssssssssssssddsss...',
          'wwawwssdddssssawwwsss.', 'awwwwwwwwwawwwwwwwwaww', '.wawwwwawwwwwwawwwww..'],
};
function makeOmini(scene) {
  const caps = { casa: ['#8f1d33', '#d0405a'], ospiti: ['#1c3290', '#4d6be0'] };
  for (const [name, art] of Object.entries(OMINI)) for (const [team, [c, h]] of Object.entries(caps)) {
    const col = { c, h, e: c, s: '#eea877', d: '#b06a45', b: '#14060a', w: '#ffffff', a: '#8ee8ff' };
    const tex = scene.textures.createCanvas(name + '_' + team, 24, 15), x = tex.getContext();
    const at = (i, j) => col[art[j]?.[i]];
    for (let j = -1; j < 14; j++) for (let i = -1; i < 23; i++) {
      const color = at(i, j) || ([at(i - 1, j), at(i + 1, j), at(i, j - 1), at(i, j + 1)].some(Boolean) && '#14060a');
      if (color) { x.fillStyle = color; x.fillRect(i + 1, j + 1, 1, 1); }
    }
    tex.refresh();
  }
}
