// Telas de menu: carregamento, título, seleção, VS, resultado, glossário e controles.
import { W, H, CENTER, FONT, FONT_JP, GROUND } from '../config.js';
import { ROSTER, RANKS, GLOSSARY, GLOSSARY_CATS, charById } from '../data.js';
import { buildRikishiSheet, buildPortrait, buildGyojiSheet, FRAME_NAMES, FW, FH, FOOT_X, FOOT_Y, GW } from '../art-rikishi.js';
import { buildArena, buildCheer, buildFx } from '../art-arena.js';
import { sfx, initAudio, toggleMute, cheer } from '../audio.js';
import { CONTROLS_TEXT } from '../input.js';

const st = (size, color = '#fff', extra = {}) => ({ fontFamily: FONT, fontSize: size + 'px', color, stroke: '#000', strokeThickness: Math.max(3, size / 5), ...extra });
const jp = (size, color = '#fff', extra = {}) => ({ fontFamily: FONT_JP, fontSize: size + 'px', color, stroke: '#000', strokeThickness: 4, ...extra });

function addCanvasSheet(scene, key, canvas, fw, fh, names) {
  const tex = scene.textures.addCanvas(key, canvas);
  names.forEach((n, i) => tex.add(n, 0, i * fw, 0, fw, fh));
}

function dimArena(scene, alpha = 0.55) {
  scene.add.image(0, 0, 'arena').setOrigin(0).setScale(2);
  scene.add.rectangle(0, 0, W, H, 0x07040a, alpha).setOrigin(0);
}

// Teclas comuns dos menus
function menuKeys(scene, handlers) {
  scene.input.keyboard.on('keydown', (e) => {
    initAudio();
    const k = e.key;
    if (k === 'm' || k === 'M') { toggleMute(); return; }
    if (['ArrowUp', 'w', 'W'].includes(k)) handlers.up && handlers.up();
    else if (['ArrowDown', 's', 'S'].includes(k)) handlers.down && handlers.down();
    else if (['ArrowLeft', 'a', 'A'].includes(k)) handlers.left && handlers.left();
    else if (['ArrowRight', 'd', 'D'].includes(k)) handlers.right && handlers.right();
    else if (['Enter', ' ', 'j', 'J', 'z', 'Z'].includes(k)) handlers.ok && handlers.ok();
    else if (['Escape', 'Backspace', 'k', 'K', 'x', 'X'].includes(k)) handlers.back && handlers.back();
  });
}

// ---------------- Boot: gera todas as texturas ----------------
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    const t = this.add.text(CENTER, H / 2, 'Preparando o dohyō…', { fontFamily: 'monospace', fontSize: '20px', color: '#fff' }).setOrigin(0.5);
    const fontsReady = (document.fonts && document.fonts.load)
      ? Promise.race([
        Promise.all([document.fonts.load('16px "Press Start 2P"'), document.fonts.load('16px "DotGothic16"', '相撲'), document.fonts.load('16px "DotGothic16"', 'abc')]),
        new Promise(r => setTimeout(r, 2500)),
      ]) : Promise.resolve();
    // gera as texturas no próximo quadro para a mensagem aparecer
    this.time.delayedCall(30, () => {
      for (const ch of ROSTER) {
        const sheet = buildRikishiSheet(ch.body);
        addCanvasSheet(this, 'rk_' + ch.id, sheet, FW, FH, FRAME_NAMES);
        this.textures.addCanvas('face_' + ch.id, buildPortrait(sheet, ch.body));
      }
      const g = buildGyojiSheet();
      addCanvasSheet(this, 'gyoji', g.canvas, GW, g.canvas.height, g.poses);
      this.textures.addCanvas('arena', buildArena());
      buildCheer().forEach((c, i) => this.textures.addCanvas('cheer' + i, c));
      const fx = buildFx();
      for (const k in fx) this.textures.addCanvas('fx_' + k, fx[k]);
      fontsReady.then(() => { t.destroy(); this.scene.start('Title'); });
    });
  }
}

// ---------------- Título ----------------
export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    dimArena(this, 0.45);
    const a = this.add.sprite(CENTER - 150, GROUND, 'rk_takanoyama', 'shikiri').setOrigin(FOOT_X / FW, FOOT_Y / FH).setScale(3.4);
    const b = this.add.sprite(CENTER + 150, GROUND, 'rk_tenrai', 'shikiri').setOrigin(FOOT_X / FW, FOOT_Y / FH).setScale(3.4).setFlipX(true);
    this.tweens.add({ targets: [a, b], y: GROUND - 3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.add.text(CENTER, 70, '相撲', jp(96, '#ffffff', { stroke: '#7a1010', strokeThickness: 12 })).setOrigin(0.5);
    const title = this.add.text(CENTER, 160, 'SUMO KIAI', st(56, '#ffd23a', { stroke: '#3a0a0a', strokeThickness: 10 })).setOrigin(0.5);
    this.tweens.add({ targets: title, scale: 1.04, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.add.text(CENTER, 205, 'O CAMINHO DO DOHYŌ', jp(22, '#ffe9b0')).setOrigin(0.5);

    this.items = [
      { label: 'BASHO — 1 JOGADOR', go: () => this.scene.start('Select', { mode: 'arcade' }) },
      { label: 'VERSUS — 2 JOGADORES', go: () => this.scene.start('Select', { mode: 'versus' }) },
      { label: 'DOJO — TREINO', go: () => this.scene.start('Select', { mode: 'training' }) },
      { label: 'GLOSSÁRIO DO SUMÔ', go: () => this.scene.start('Glossary') },
      { label: 'COMO JOGAR', go: () => this.scene.start('HowTo') },
    ];
    this.sel = 0;
    this.texts = this.items.map((it, i) => {
      const t = this.add.text(CENTER, 300 + i * 40, it.label, jp(26, '#ffffff')).setOrigin(0.5).setInteractive({ useHandCursor: true });
      t.on('pointerover', () => { this.sel = i; this.refresh(); });
      t.on('pointerdown', () => { initAudio(); sfx('confirm'); it.go(); });
      return t;
    });
    this.add.text(CENTER, H - 22, 'Setas/WASD + ENTER   •   M: som liga/desliga', jp(16, '#bbb')).setOrigin(0.5);
    this.refresh();
    menuKeys(this, {
      up: () => { this.sel = (this.sel + this.items.length - 1) % this.items.length; sfx('select'); this.refresh(); },
      down: () => { this.sel = (this.sel + 1) % this.items.length; sfx('select'); this.refresh(); },
      ok: () => { sfx('confirm'); this.items[this.sel].go(); },
    });
  }
  refresh() {
    this.texts.forEach((t, i) => {
      t.setColor(i === this.sel ? '#ffd23a' : '#ffffff');
      t.setText((i === this.sel ? '▶ ' : '  ') + this.items[i].label + (i === this.sel ? ' ◀' : '  '));
    });
  }
}

// ---------------- Seleção de rikishi ----------------
export class SelectScene extends Phaser.Scene {
  constructor() { super('Select'); }
  init(data) { this.mode = data.mode; }
  create() {
    dimArena(this, 0.7);
    this.statLabels = null;
    this.add.text(CENTER, 34, 'ESCOLHA SEU RIKISHI', st(24, '#ffd23a')).setOrigin(0.5);
    const modeName = { arcade: 'BASHO: vença 5 lutas e conquiste o yūshō', versus: 'VERSUS: jogador 1 (WASD+JKL) × jogador 2 (setas+,./)', training: 'DOJO: treine os golpes contra um boneco' }[this.mode];
    this.add.text(CENTER, 64, modeName, jp(18, '#ffe9b0')).setOrigin(0.5);
    this.cur = [0, 1];
    this.done = [false, this.mode !== 'versus'];
    this.cells = ROSTER.map((ch, i) => {
      const x = CENTER - 92 + (i % 3) * 92, y = 124 + Math.floor(i / 3) * 88;
      this.add.rectangle(x, y, 80, 80, 0x1a1020).setStrokeStyle(2, 0x5a4a6a);
      const img = this.add.image(x, y, 'face_' + ch.id).setScale(2.5).setInteractive({ useHandCursor: true });
      img.on('pointerdown', () => { initAudio(); const p = this.done[0] ? 1 : 0; this.cur[p] = i; this.confirm(p); });
      img.on('pointerover', () => { const p = this.done[0] ? 1 : 0; if (!this.done[p]) { this.cur[p] = i; this.refresh(); } });
      return { x, y };
    });
    this.frames = [this.add.rectangle(0, 0, 84, 84).setStrokeStyle(4, 0xff4040), this.add.rectangle(0, 0, 90, 90).setStrokeStyle(4, 0x4080ff)];
    this.frames[1].setVisible(this.mode === 'versus');
    // prévias grandes
    this.previews = [0, 1].map(p => {
      const x = p === 0 ? 150 : W - 150;
      const spr = this.add.sprite(x, 400, 'rk_takanoyama', 'idle0').setOrigin(FOOT_X / FW, FOOT_Y / FH).setScale(3.2).setFlipX(p === 1);
      const name = this.add.text(x, 410, '', st(16)).setOrigin(0.5, 0);
      const kanji = this.add.text(x, 434, '', jp(20, '#ffd86a')).setOrigin(0.5, 0);
      return { spr, name, kanji };
    });
    if (this.mode !== 'versus') { this.previews[1].spr.setVisible(false); this.previews[1].name.setVisible(false); this.previews[1].kanji.setVisible(false); }
    this.info = this.add.text(CENTER, 260, '', jp(17, '#ffffff', { align: 'center', lineSpacing: 4, wordWrap: { width: 420 } })).setOrigin(0.5, 0);
    this.statsG = this.add.graphics();
    this.add.text(CENTER, H - 20, 'Setas: escolher   ENTER: confirmar   ESC: voltar', jp(15, '#bbb')).setOrigin(0.5);
    this.refresh();
    this.time.addEvent({ delay: 450, loop: true, callback: () => this.previews.forEach(p => p.spr.setFrame(p.spr.frame.name === 'idle0' ? 'idle1' : 'idle0')) });

    const active = () => (this.done[0] ? 1 : 0);
    const mv = (dx, dy) => { const p = active(); let c = this.cur[p]; c = (c + dx + 6) % 6; if (dy) c = (c + 3) % 6; this.cur[p] = c; sfx('select'); this.refresh(); };
    menuKeys(this, {
      left: () => mv(-1, 0), right: () => mv(1, 0), up: () => mv(0, 1), down: () => mv(0, 1),
      ok: () => this.confirm(active()),
      back: () => { if (this.done[0] && this.mode === 'versus') { this.done[0] = false; this.refresh(); } else this.scene.start('Title'); },
    });
  }
  confirm(p) {
    if (this.done[p]) return;
    sfx('confirm');
    this.done[p] = true;
    const sp = this.previews[p].spr;
    sp.setFrame('win');
    this.refresh();
    if (this.done[0] && this.done[1]) this.time.delayedCall(500, () => this.go());
  }
  go() {
    const p1 = ROSTER[this.cur[0]].id;
    if (this.mode === 'versus') return this.scene.start('Vs', { mode: 'versus', p1, p2: ROSTER[this.cur[1]].id });
    if (this.mode === 'training') {
      const p2 = ROSTER[(this.cur[0] + 1) % ROSTER.length].id;
      return this.scene.start('Fight', { mode: 'training', p1, p2 });
    }
    // Banzuke do basho: os outros 5, do posto mais baixo ao mais alto
    const ladder = ROSTER.filter(c => c.id !== p1).sort((a, b) => RANKS[a.rank].order - RANKS[b.rank].order).map(c => c.id);
    this.scene.start('Vs', { mode: 'arcade', p1, p2: ladder[0], ladder, stage: 0, record: [] });
  }
  refresh() {
    [0, 1].forEach(p => {
      const c = this.cells[this.cur[p]];
      this.frames[p].setPosition(c.x, c.y);
      const ch = ROSTER[this.cur[p]];
      const pv = this.previews[p];
      if (!this.done[p]) pv.spr.setTexture('rk_' + ch.id, 'idle0');
      pv.name.setText(ch.shikona); pv.kanji.setText(`${RANKS[ch.rank].name} ${ch.kanji}`);
    });
    const p = this.done[0] && this.mode === 'versus' ? 1 : 0;
    const ch = ROSTER[this.cur[p]];
    this.info.setText(`${ch.heya}  •  Técnica favorita: ${ch.signature}\nEstilo: ${ch.style}\n${ch.bio}`);
    const g = this.statsG; g.clear();
    const stats = [['FORÇA', ch.power], ['PESO', ch.weight], ['VELOC.', ch.speed], ['TÉCNICA', ch.tech]];
    if (!this.statLabels) this.statLabels = stats.map((s, i) => this.add.text(CENTER - 150, 410 + i * 22, '', jp(15, '#ccc')).setOrigin(0, 0.5));
    stats.forEach(([n, v], i) => {
      this.statLabels[i].setText(n);
      for (let k = 0; k < 5; k++) { g.fillStyle(k < v ? 0xffd23a : 0x3a3040, 1).fillRect(CENTER - 50 + k * 40, 404 + i * 22, 36, 12); }
    });
  }
}

// ---------------- VS / Banzuke ----------------
export class VsScene extends Phaser.Scene {
  constructor() { super('Vs'); }
  init(data) { this.data_ = data; }
  create() {
    const d = this.data_;
    dimArena(this, 0.75);
    const a = charById(d.p1), b = charById(d.p2);
    const s1 = this.add.sprite(-200, 430, 'rk_' + a.id, 'shiko0').setOrigin(FOOT_X / FW, FOOT_Y / FH).setScale(4.2);
    const s2 = this.add.sprite(W + 200, 430, 'rk_' + b.id, 'shiko0').setOrigin(FOOT_X / FW, FOOT_Y / FH).setScale(4.2).setFlipX(true);
    this.tweens.add({ targets: s1, x: 200, duration: 400, ease: 'Cubic.out' });
    this.tweens.add({ targets: s2, x: W - 200, duration: 400, ease: 'Cubic.out' });
    this.time.delayedCall(700, () => { s1.setFrame('shiko1'); s2.setFrame('shiko1'); sfx('stomp'); this.cameras.main.shake(150, 0.01); });
    this.add.text(200, 450, a.shikona, st(20)).setOrigin(0.5);
    this.add.text(200, 478, `${RANKS[a.rank].name} ${a.kanji}`, jp(20, '#ffd86a')).setOrigin(0.5);
    this.add.text(W - 200, 450, b.shikona, st(20)).setOrigin(0.5);
    this.add.text(W - 200, 478, `${RANKS[b.rank].name} ${b.kanji}`, jp(20, '#ffd86a')).setOrigin(0.5);
    const vs = this.add.text(CENTER, 250, 'VS', st(80, '#ff4040', { stroke: '#fff', strokeThickness: 8 })).setOrigin(0.5).setScale(3).setAlpha(0);
    this.tweens.add({ targets: vs, scale: 1, alpha: 1, duration: 300, delay: 300, ease: 'Back.out' });
    sfx('hyoshigi'); this.time.delayedCall(250, () => sfx('hyoshigi'));
    if (d.mode === 'arcade') {
      this.add.text(CENTER, 40, `BASHO — LUTA ${d.stage + 1} DE ${d.ladder.length}`, st(20, '#ffd23a')).setOrigin(0.5);
      d.ladder.forEach((id, i) => {
        const c = charById(id);
        const y = 90 + i * 26;
        const rec = d.record[i];
        const mark = rec ? '○' : i === d.stage ? '▶' : '·';
        this.add.text(CENTER, y, `${mark} ${RANKS[c.rank].name} ${c.shikona}`, jp(18, i === d.stage ? '#ffffff' : rec ? '#8fd08f' : '#888')).setOrigin(0.5);
      });
    }
    this.add.text(CENTER, H - 24, 'ENTER para começar', jp(16, '#bbb')).setOrigin(0.5);
    const level = d.mode === 'arcade' ? Math.min(0.95, 0.25 + d.stage * 0.17) : 0.5;
    let gone = false;
    const go = () => { if (gone) return; gone = true; this.scene.start('Fight', { ...d, level }); };
    this.time.delayedCall(3200, go);
    menuKeys(this, { ok: go, back: go });
    this.input.on('pointerdown', go);
  }
}

// ---------------- Resultado ----------------
export class ResultScene extends Phaser.Scene {
  constructor() { super('Result'); }
  init(data) { this.d = data; }
  create() {
    const d = this.d;
    dimArena(this, 0.7);
    const fx = this.add.particles(0, 0, 'fx_confetti', { x: { min: 0, max: W }, y: -10, speedY: { min: 80, max: 200 }, speedX: { min: -40, max: 40 }, rotate: { min: 0, max: 360 }, lifespan: 4000, scale: 2, frequency: 60, emitting: false });
    if (d.outcome === 'yusho') {
      const ch = charById(d.p1);
      fx.start(); cheer(1, 4); sfx('taiko');
      this.add.text(CENTER, 60, '優勝', jp(80, '#ffd23a', { stroke: '#5a1010', strokeThickness: 10 })).setOrigin(0.5);
      this.add.text(CENTER, 130, 'YŪSHŌ!', st(40, '#ffffff')).setOrigin(0.5);
      this.add.text(CENTER, 175, `${ch.shikona} vence o basho com ${d.record.length} vitórias e nenhuma derrota!`, jp(20, '#ffe9b0')).setOrigin(0.5);
      this.add.text(CENTER, 205, 'ZENSHŌ YŪSHŌ — 全勝優勝 · Kachi-koshi garantido · Taça do Imperador', jp(16, '#c8c0ff')).setOrigin(0.5);
      this.add.image(CENTER + 170, 440, 'fx_cup').setOrigin(0.5, 1).setScale(5);
      this.add.sprite(CENTER - 150, 500, 'rk_' + ch.id, 'win').setOrigin(FOOT_X / FW, FOOT_Y / FH).setScale(3.2);
      this.add.text(CENTER + 170, 470, `Kenshō-kin recebidos: ${d.record.length * 3} envelopes`, jp(18, '#ffffff')).setOrigin(0.5);
      this.add.text(CENTER, H - 24, 'ENTER: menu principal', jp(16, '#bbb')).setOrigin(0.5);
      menuKeys(this, { ok: () => this.scene.start('Title'), back: () => this.scene.start('Title') });
      this.input.on('pointerdown', () => this.scene.start('Title'));
      return;
    }
    if (d.outcome === 'versus') {
      const w = charById(d.winnerSide === 0 ? d.p1 : d.p2);
      fx.start(); cheer(1, 3);
      this.add.text(CENTER, 90, `JOGADOR ${d.winnerSide + 1} VENCE!`, st(32, '#ffd23a')).setOrigin(0.5);
      this.add.text(CENTER, 140, `${RANKS[w.rank].name} ${w.shikona} ${w.kanji}`, jp(26, '#ffffff')).setOrigin(0.5);
      this.add.sprite(CENTER, 430, 'rk_' + w.id, 'win').setOrigin(FOOT_X / FW, FOOT_Y / FH).setScale(3.6);
      this.add.text(CENTER, H - 24, 'ENTER: revanche   ESC: menu', jp(16, '#bbb')).setOrigin(0.5);
      menuKeys(this, { ok: () => this.scene.start('Vs', { mode: 'versus', p1: d.p1, p2: d.p2 }), back: () => this.scene.start('Title') });
      this.input.on('pointerdown', () => this.scene.start('Vs', { mode: 'versus', p1: d.p1, p2: d.p2 }));
      return;
    }
    // derrota no basho: continuar?
    const ch = charById(d.p1);
    this.add.text(CENTER, 90, 'MAKE-KOSHI…', st(36, '#ff6a6a')).setOrigin(0.5);
    this.add.text(CENTER, 135, '負け越し — o basho não acabou bem', jp(20, '#ffe9b0')).setOrigin(0.5);
    this.add.sprite(CENTER, 400, 'rk_' + ch.id, 'downB').setOrigin(FOOT_X / FW, FOOT_Y / FH).setScale(3.6);
    this.count = 9;
    const ct = this.add.text(CENTER, 210, 'CONTINUAR? 9', st(30, '#ffffff')).setOrigin(0.5);
    this.add.text(CENTER, H - 24, 'ENTER: continuar   ESC: desistir', jp(16, '#bbb')).setOrigin(0.5);
    const ev = this.time.addEvent({ delay: 1000, loop: true, callback: () => { this.count--; ct.setText('CONTINUAR? ' + this.count); sfx('select'); if (this.count <= 0) { ev.remove(); this.scene.start('Title'); } } });
    this.input.on('pointerdown', () => { ev.remove(); this.scene.start('Vs', { ...d, mode: 'arcade' }); });
    menuKeys(this, {
      ok: () => { ev.remove(); this.scene.start('Vs', { ...d, mode: 'arcade' }); },
      back: () => { ev.remove(); this.scene.start('Title'); },
    });
  }
}

// ---------------- Glossário ----------------
export class GlossaryScene extends Phaser.Scene {
  constructor() { super('Glossary'); }
  create() {
    dimArena(this, 0.82);
    this.add.text(CENTER, 30, '用語集  GLOSSÁRIO DO SUMÔ', jp(28, '#ffd23a')).setOrigin(0.5);
    this.cat = 0; this.sel = 0; this.scroll = 0;
    this.tabs = GLOSSARY_CATS.map((c, i) => this.add.text(CENTER - 250 + i * 250, 70, c.name, st(14)).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.cat = i; this.sel = 0; this.refresh(); }));
    this.list = [];
    for (let i = 0; i < 12; i++) this.list.push(this.add.text(40, 110 + i * 32, '', jp(20, '#fff')).setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.sel = this.scroll + i; this.refresh(); }));
    this.add.rectangle(420, 104, 510, 390, 0x000000, 0.45).setOrigin(0).setStrokeStyle(2, 0x8a6a3a);
    this.dTerm = this.add.text(440, 118, '', jp(30, '#ffd23a'));
    this.dKanji = this.add.text(440, 160, '', jp(34, '#ffffff'));
    this.dDesc = this.add.text(440, 214, '', jp(20, '#ffffff', { wordWrap: { width: 470 }, lineSpacing: 6 }));
    this.dHow = this.add.text(440, 400, '', jp(18, '#9fe8ff', { wordWrap: { width: 470 } }));
    this.add.text(CENTER, H - 20, '←→ categoria   ↑↓ termo   ESC: voltar', jp(15, '#bbb')).setOrigin(0.5);
    this.add.text(20, 20, '◀ VOLTAR', jp(18, '#ffd23a')).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.scene.start('Title'));
    this.refresh();
    menuKeys(this, {
      left: () => { this.cat = (this.cat + 2) % 3; this.sel = 0; sfx('select'); this.refresh(); },
      right: () => { this.cat = (this.cat + 1) % 3; this.sel = 0; sfx('select'); this.refresh(); },
      up: () => { this.sel = Math.max(0, this.sel - 1); sfx('select'); this.refresh(); },
      down: () => { this.sel = Math.min(this.items().length - 1, this.sel + 1); sfx('select'); this.refresh(); },
      back: () => this.scene.start('Title'), ok: () => {},
    });
    this.input.on('wheel', (p, o, dx, dy) => { this.sel = Phaser.Math.Clamp(this.sel + Math.sign(dy), 0, this.items().length - 1); this.refresh(); });
  }
  items() { return GLOSSARY.filter(g => g.cat === GLOSSARY_CATS[this.cat].id); }
  refresh() {
    const items = this.items();
    this.tabs.forEach((t, i) => t.setColor(i === this.cat ? '#ffd23a' : '#777'));
    if (this.sel < this.scroll) this.scroll = this.sel;
    if (this.sel >= this.scroll + 12) this.scroll = this.sel - 11;
    this.list.forEach((t, i) => {
      const it = items[this.scroll + i];
      t.setText(it ? (this.scroll + i === this.sel ? '▶ ' : '  ') + it.term : '');
      t.setColor(this.scroll + i === this.sel ? '#ffd23a' : '#ffffff');
    });
    const it = items[this.sel];
    this.dTerm.setText(it.term); this.dKanji.setText(it.kanji); this.dDesc.setText(it.desc);
    this.dHow.setText(it.how ? 'No jogo: ' + it.how : '');
  }
}

// ---------------- Como jogar ----------------
export class HowToScene extends Phaser.Scene {
  constructor() { super('HowTo'); }
  create() {
    dimArena(this, 0.85);
    this.add.text(CENTER, 30, 'COMO JOGAR', st(26, '#ffd23a')).setOrigin(0.5);
    const txt = [
      'OBJETIVO: tire o rival do círculo (tawara) ou faça-o tocar o chão. Vence quem ganhar 2 lutas.',
      'A barra amarela é o EQUILÍBRIO: quanto menor, mais longe você voa e mais fácil é ser derrubado.',
      '',
      CONTROLS_TEXT.p1, CONTROLS_TEXT.p1alt, CONTROLS_TEXT.p2,
      '',
      'TACHIAI: espere o gyōji gritar "Hakkeyoi!" e aperte → ou um golpe. Antes disso é MATTA!',
      'DEFESA: segure ← (recua firmando) ou ↓ (finca os pés). Na borda, a defesa fica mais forte.',
      'ESPECIAIS:  ↓↘→+J Tsukidashi   →↓↘+K Kachiage (vence agarrão)   ↓↙←+J Hatakikomi',
      'AGARRÃO (L): segure → e aperte L várias vezes = Yorikiri.  ←+L Uwatenage.  ↓+L Shitatenage.  K solta.',
      'Golpes enchem a barra KIAI. Cheia, aperte U para o ARASHI TSUPPARI.',
      'HENKA (W) esquiva da investida do rival — funciona, mas a plateia vaia!',
      '',
      'ESC: pausa.  M: som.  Em celular aparecem botões na tela.',
    ].join('\n');
    this.add.text(40, 70, txt, jp(17, '#ffffff', { wordWrap: { width: 880 }, lineSpacing: 6 }));
    this.add.text(CENTER, H - 20, 'ESC / ENTER: voltar', jp(15, '#bbb')).setOrigin(0.5);
    menuKeys(this, { back: () => this.scene.start('Title'), ok: () => this.scene.start('Title') });
    this.input.on('pointerdown', () => this.scene.start('Title'));
  }
}
