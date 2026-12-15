// Leitura de controles: teclado (1 ou 2 jogadores) e controle virtual por toque.
const P1 = { left: ['A'], right: ['D'], up: ['W'], down: ['S'], a: ['J'], b: ['K'], c: ['L'], s: ['U'] };
const P1_ALT = { left: ['LEFT'], right: ['RIGHT'], up: ['UP'], down: ['DOWN'], a: ['Z'], b: ['X'], c: ['C'], s: ['V'] };
const P2 = {
  left: ['LEFT'], right: ['RIGHT'], up: ['UP'], down: ['DOWN'],
  a: ['NUMPAD_ONE', 'COMMA'], b: ['NUMPAD_TWO', 'PERIOD'], c: ['NUMPAD_THREE', 'FORWARD_SLASH'], s: ['NUMPAD_ZERO', 'SEMICOLON'],
};

export const CONTROLS_TEXT = {
  p1: 'Mover: A / D   Esquiva (henka): W   Agachar/firmar: S\nTsuppari: J   Oshi: K   Agarrar mawashi: L   Kiai: U',
  p1alt: '(1 jogador também aceita setas + Z X C V)',
  p2: 'Jogador 2: setas  +  , . /  e ;   (ou Numpad 1 2 3 e 0)',
};

const BTN = ['a', 'b', 'c', 's'];
const DIR = ['left', 'right', 'up', 'down'];

export class PadReader {
  constructor(scene, which, touch = null) {
    const KC = Phaser.Input.Keyboard.KeyCodes;
    const maps = which === 'p1solo' ? [P1, P1_ALT] : which === 'p1' ? [P1] : [P2];
    this.keys = {};
    for (const k of [...DIR, ...BTN]) {
      this.keys[k] = [];
      for (const m of maps) for (const name of m[k]) this.keys[k].push(scene.input.keyboard.addKey(KC[name], true, false));
    }
    this.touch = touch;
    this.prev = {};
  }
  held(k) {
    return this.keys[k].some(key => key.isDown) || (this.touch ? !!this.touch[k] : false);
  }
  read() {
    const st = {};
    for (const k of DIR) st[k] = this.held(k);
    for (const k of BTN) {
      const h = this.held(k);
      st[k + 'H'] = h;
      st[k] = h && !this.prev[k];
      this.prev[k] = h;
    }
    st.upP = st.up && !this.prev.up; this.prev.up = st.up;
    st.rightP = st.right && !this.prev.right; this.prev.right = st.right;
    st.leftP = st.left && !this.prev.left; this.prev.left = st.left;
    return st;
  }
}

// Converte o estado dos botões em intenção do lutador, com detecção de comandos
// estilo luta de arcade (meia-lua, Z, etc.).
export function padToIntent(st, f, frame) {
  const fwd = f.facing > 0 ? st.right : st.left;
  const back = f.facing > 0 ? st.left : st.right;
  const fwdP = f.facing > 0 ? st.rightP : st.leftP;
  let num = 5;
  if (st.down) num = fwd ? 3 : back ? 1 : 2;
  else if (st.up) num = 8;
  else if (fwd) num = 6;
  else if (back) num = 4;
  const h = f.dirHist;
  if (!h.length || h[h.length - 1].d !== num) { h.push({ d: num, t: frame }); if (h.length > 24) h.shift(); }

  const it = { dir: st.down ? 'd' : fwd ? 'f' : back ? 'b' : null, act: null, mash: false, throwU: false, throwS: false, brk: false, any: false };
  const motion = (seq, win = 22) => {
    let i = seq.length - 1;
    for (let k = h.length - 1; k >= 0 && i >= 0; k--) {
      if (frame - h[k].t > win) break;
      if (h[k].d === seq[i]) i--;
    }
    return i < 0;
  };
  if (st.s || (st.a && st.b)) it.act = 'super';
  else if (st.a) it.act = motion([2, 3, 6]) ? 'tsukidashi' : motion([2, 1, 4]) ? 'hatakikomi' : 'tsuppari';
  else if (st.b) it.act = motion([6, 2, 3]) ? 'kachiage' : 'oshi';
  else if (st.c) it.act = 'grab';
  else if (st.upP) it.act = 'henka';
  else if (fwdP) {
    // toque duplo para a frente = investida
    if (f.lastFwdTap && frame - f.lastFwdTap < 14) { it.act = 'dash'; f.lastFwdTap = 0; } else f.lastFwdTap = frame;
  }
  // Dentro do agarrão
  if (st.c) { it.mash = true; if (back) it.throwU = true; else if (st.down) it.throwS = true; }
  if (st.b) it.brk = true;
  it.any = !!(st.a || st.b || st.c || st.s || fwdP);
  return it;
}

// Controle virtual para telas de toque.
export function createTouchPad(scene) {
  const state = {};
  if (!scene.sys.game.device.input.touch) return null;
  scene.input.addPointer(4);
  const mk = (x, y, r, label, key) => {
    const c = scene.add.circle(x, y, r, 0xffffff, 0.12).setStrokeStyle(2, 0xffffff, 0.35).setScrollFactor(0).setDepth(200).setInteractive();
    scene.add.text(x, y, label, { fontFamily: '"Press Start 2P"', fontSize: r > 40 ? '16px' : '12px', color: '#ffffffaa' }).setOrigin(0.5).setDepth(201);
    const on = () => { state[key] = true; c.setFillStyle(0xffffff, 0.3); };
    const off = () => { state[key] = false; c.setFillStyle(0xffffff, 0.12); };
    c.on('pointerdown', on); c.on('pointerup', off); c.on('pointerout', off);
  };
  mk(90, 440, 34, '◀', 'left'); mk(230, 440, 34, '▶', 'right'); mk(160, 380, 30, '▲', 'up'); mk(160, 500, 30, '▼', 'down');
  mk(760, 470, 38, 'J', 'a'); mk(850, 420, 38, 'K', 'b'); mk(900, 500, 34, 'L', 'c'); mk(810, 360, 30, 'U', 's');
  return state;
}
