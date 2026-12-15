import { W, H } from './config.js';
import { BootScene, TitleScene, SelectScene, VsScene, ResultScene, GlossaryScene, HowToScene } from './scenes/menus.js';
import { FightScene } from './scenes/fight.js';

// As fontes pixel não têm vogais com mácron (ō, ū): usamos o circunflexo, como no português "sumô".
const MAC = { 'ō': 'ô', 'ū': 'û', 'Ō': 'Ô', 'Ū': 'Û', 'ā': 'â', 'Ā': 'Â' };
const setText = Phaser.GameObjects.Text.prototype.setText;
Phaser.GameObjects.Text.prototype.setText = function (v) {
  if (typeof v === 'string') v = v.replace(/[ōūŌŪāĀ]/g, c => MAC[c]);
  return setText.call(this, v);
};

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: '#07040a',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { gamepad: false },
  scene: [BootScene, TitleScene, SelectScene, VsScene, FightScene, ResultScene, GlossaryScene, HowToScene],
});
window.__game = game;
import('./ai.js').then(m => { window.__AI = m.AI; });
