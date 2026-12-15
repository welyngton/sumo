// A luta: rituais, tachiai, golpes, agarrão, kimarite e placar.
import { W, H, GROUND, RING_L, RING_R, CENTER, FONT, FONT_JP, FLOOR } from '../config.js';
import { ROSTER, RANKS, KIMARITE, MOVES, charById } from '../data.js';
import { Fighter } from '../fighter.js';
import { AI } from '../ai.js';
import { PadReader, padToIntent, createTouchPad } from '../input.js';
import { sfx, cheer, say, initAudio, toggleMute } from '../audio.js';
import { GW, GH } from '../art-rikishi.js';

const NOINT = { dir: null, act: null, mash: false, throwU: false, throwS: false, brk: false, any: false };

export class FightScene extends Phaser.Scene {
  constructor() { super('Fight'); }

  init(data) {
    this.cfg = Object.assign({ mode: 'arcade', p1: 'takanoyama', p2: 'kairyu', level: 0.4, stage: 0 }, data);
  }

  create() {
    const cfg = this.cfg;
    this.frame = 0; this.acc = 0; this.hitstop = 0; this.slow = 0;
    this.add.image(0, 0, 'arena').setOrigin(0).setScale(2).setDepth(0);
    this.cheerImgs = [0, 1].map(i => this.add.image(0, 0, 'cheer' + i).setOrigin(0).setScale(2).setDepth(1).setVisible(false));
    this.excite = 0;
    this.gyoji = this.add.sprite(CENTER, GROUND - 26, 'gyoji', 'idle').setOrigin(22 / GW, 64 / GH).setScale(2.3).setDepth(5);
    this.gyojiX = CENTER;

    this.f1 = new Fighter(this, charById(cfg.p1), 0, CENTER - 80);
    this.f2 = new Fighter(this, charById(cfg.p2), 1, CENTER + 80);
    this.f1.opp = this.f2; this.f2.opp = this.f1;
    this.fighters = [this.f1, this.f2];

    const touch = createTouchPad(this);
    this.pads = [new PadReader(this, cfg.mode === 'versus' ? 'p1' : 'p1solo', touch), cfg.mode === 'versus' ? new PadReader(this, 'p2') : null];
    this.ai = [null, cfg.mode === 'versus' ? null : new AI(this.f2, cfg.mode === 'training' ? 0.15 : cfg.level)];
    this.dummy = cfg.mode === 'training';

    // efeitos
    this.pSpark = this.add.particles(0, 0, 'fx_spark', { speed: { min: 120, max: 380 }, lifespan: 320, scale: { start: 2.4, end: 0 }, emitting: false }).setDepth(30);
    this.pDust = this.add.particles(0, 0, 'fx_dust', { speed: { min: 30, max: 140 }, angle: { min: 180, max: 360 }, lifespan: 600, scale: { start: 2.5, end: 0.5 }, alpha: { start: 0.8, end: 0 }, emitting: false }).setDepth(11);
    this.pSalt = this.add.particles(0, 0, 'fx_salt', { speed: { min: 140, max: 320 }, lifespan: 900, gravityY: 500, scale: 2, emitting: false }).setDepth(31);
    this.pSweat = this.add.particles(0, 0, 'fx_sweat', { speed: { min: 80, max: 220 }, angle: { min: 200, max: 340 }, gravityY: 600, lifespan: 600, scale: 2, emitting: false }).setDepth(31);
    this.pZab = this.add.particles(0, 0, 'fx_zabuton', { speedX: { min: -260, max: 260 }, speedY: { min: -520, max: -260 }, gravityY: 600, rotate: { min: 0, max: 360 }, lifespan: 2200, scale: 3, emitting: false }).setDepth(40);
    this.flashRect = this.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0).setDepth(25);

    this.wins = [0, 0]; this.bout = 1; this.mattas = [0, 0];
    this.buildHud();
    this.bubble = this.add.text(0, 0, '', { fontFamily: FONT_JP, fontSize: '22px', color: '#1a1020', backgroundColor: '#f4efe4', padding: { x: 8, y: 4 } }).setOrigin(0.5, 1).setDepth(60).setVisible(false);

    this.keys = this.input.keyboard.addKeys('ESC,ENTER,Q,M,P');
    this.paused = false;
    this.input.keyboard.on('keydown', () => initAudio());
    this.input.on('pointerdown', () => initAudio());
    if (this.dummy) this.buildTrainingPanel();
    this.startBout(true);
  }

  // ---------------- HUD ----------------
  buildHud() {
    const st = (size, color = '#fff') => ({ fontFamily: FONT, fontSize: size + 'px', color, stroke: '#000', strokeThickness: 4 });
    this.hud = this.add.graphics().setDepth(100);
    this.disp = [100, 100];
    this.fighters.forEach((f, i) => {
      const left = i === 0;
      this.add.image(left ? 8 : W - 8, 8, 'face_' + f.ch.id).setOrigin(left ? 0 : 1, 0).setScale(2).setFlipX(!left).setDepth(101);
      const rank = RANKS[f.ch.rank];
      this.add.text(left ? 78 : W - 78, 50, f.ch.shikona, st(14)).setOrigin(left ? 0 : 1, 0).setDepth(101);
      this.add.text(left ? 78 : W - 78, 70, `${rank.name} ${f.ch.kanji}`, { ...st(14, '#ffd86a'), fontFamily: FONT_JP, fontSize: '16px' }).setOrigin(left ? 0 : 1, 0).setDepth(101);
      this.add.text(left ? 78 : W - 78, 6, left ? '東 HIGASHI' : 'NISHI 西', { ...st(12, '#c8c0ff'), fontFamily: FONT_JP, fontSize: '15px' }).setOrigin(left ? 0 : 1, 0).setDepth(101);
      this.add.text(left ? 40 : W - 40, 494, 'KIAI', st(10, '#9fd0ff')).setOrigin(left ? 0 : 1, 0).setDepth(101);
    });
    this.timerText = this.add.text(CENTER, 30, '60', st(26, '#fff')).setOrigin(0.5).setDepth(102);
    this.boutText = this.add.text(CENTER, 96, '', { ...st(12, '#ffd86a'), fontFamily: FONT_JP, fontSize: '16px' }).setOrigin(0.5).setDepth(102);
  }

  drawHud() {
    const g = this.hud; g.clear();
    const bw = 340, bh = 18, y = 30;
    this.fighters.forEach((f, i) => {
      const left = i === 0;
      const x0 = left ? 78 : W - 78 - bw;
      this.disp[i] += (f.balance - this.disp[i]) * 0.08;
      g.fillStyle(0x000000, 1).fillRect(x0 - 3, y - 3, bw + 6, bh + 6);
      g.fillStyle(0x5a1010, 1).fillRect(x0, y, bw, bh);
      const dw = bw * Math.max(0, this.disp[i]) / 100, fw = bw * Math.max(0, f.balance) / 100;
      g.fillStyle(0xe04040, 1).fillRect(left ? x0 : x0 + bw - dw, y, dw, bh);
      const low = f.balance < 30 && this.frame % 16 < 8;
      g.fillStyle(low ? 0xff8a2a : 0xffd23a, 1).fillRect(left ? x0 : x0 + bw - fw, y, fw, bh);
      g.fillStyle(0xfff4b0, 1).fillRect(left ? x0 : x0 + bw - fw, y, fw, 4);
      // vitórias: estrelas brancas (shiroboshi)
      for (let k = 0; k < 2; k++) {
        const cx = left ? CENTER - 60 - k * 22 : CENTER + 60 + k * 22;
        g.fillStyle(0x000000, 1).fillCircle(cx, 70, 9);
        g.fillStyle(k < this.wins[i] ? 0xffffff : 0x333333, 1).fillCircle(cx, 70, 7);
      }
      // KIAI
      const kx = left ? 40 : W - 40 - 260, ky = 512;
      g.fillStyle(0x000000, 1).fillRect(kx - 2, ky - 2, 264, 16);
      g.fillStyle(0x10203a, 1).fillRect(kx, ky, 260, 12);
      const kw = 260 * f.kiai / 100;
      const full = f.kiai >= 100;
      g.fillStyle(full ? (this.frame % 10 < 5 ? 0xffffff : 0x6fd0ff) : 0x3a8ae0, 1).fillRect(left ? kx : kx + 260 - kw, ky, kw, 12);
    });
    g.fillStyle(0x000000, 0.7).fillRoundedRect(CENTER - 40, 8, 80, 46, 6);
    g.lineStyle(2, 0xffd86a, 1).strokeRoundedRect(CENTER - 40, 8, 80, 46, 6);
    const secs = this.dummy ? '∞' : String(Math.max(0, Math.ceil(this.timeLeft / 60)));
    if (this.timerText.text !== secs) this.timerText.setText(secs);
  }

  buildTrainingPanel() {
    const txt = [
      'DOJO (TREINO)',
      'J Tsuppari  K Oshi  L Agarrar',
      '↓↘→+J Tsukidashi',
      '→↓↘+K Kachiage',
      '↓↙←+J Hatakikomi',
      'W Henka  →→ Investida',
      'Agarrado: →+L Yorikiri',
      '  ←+L Uwatenage  ↓+L Shitatenage',
      'U Kiai (barra cheia)',
      'ESC: menu',
    ].join('\n');
    this.add.text(12, 96, txt, { fontFamily: FONT_JP, fontSize: '14px', color: '#fff', backgroundColor: '#00000099', padding: { x: 8, y: 6 }, lineSpacing: 2 }).setDepth(100);
  }

  // ---------------- Textos ----------------
  announce(main, sub = '', color = '#ffffff', dur = 1400, size = 52) {
    const t1 = this.add.text(CENTER, 210, main, { fontFamily: FONT, fontSize: size + 'px', color, stroke: '#000', strokeThickness: 8 }).setOrigin(0.5).setDepth(80).setScale(2.2).setAlpha(0);
    const t2 = sub ? this.add.text(CENTER, 210 + size * 0.5 + 26, sub, { fontFamily: FONT_JP, fontSize: '26px', color: '#ffe9b0', stroke: '#000', strokeThickness: 6, align: 'center' }).setOrigin(0.5, 0).setDepth(80).setAlpha(0) : null;
    this.tweens.add({ targets: t1, scale: 1, alpha: 1, duration: 180, ease: 'Back.out' });
    if (t2) this.tweens.add({ targets: t2, alpha: 1, duration: 300, delay: 150 });
    this.time.delayedCall(dur, () => { this.tweens.add({ targets: [t1, t2].filter(Boolean), alpha: 0, duration: 250, onComplete: () => { t1.destroy(); t2 && t2.destroy(); } }); });
    return [t1, t2];
  }

  callout(f, text, color = '#ffe066') {
    const t = this.add.text(f.x, f.chestY() - 90, text, { fontFamily: FONT, fontSize: '16px', color, stroke: '#000', strokeThickness: 5 }).setOrigin(0.5).setDepth(70);
    this.tweens.add({ targets: t, y: t.y - 40, alpha: 0, duration: 900, delay: 300, onComplete: () => t.destroy() });
  }

  gyojiSays(text, kana, dur = 900) {
    this.bubble.setText(text).setVisible(true);
    this.bubbleT = dur / 16.6;
    if (kana) say(kana);
  }

  // ---------------- Fluxo de cada luta ----------------
  startBout(first = false) {
    const [a, b] = this.fighters;
    a.x = CENTER - 80; b.x = CENTER + 80;
    for (const f of this.fighters) {
      f.y = GROUND; f.vx = 0; f.vy = 0; f.facing = f.side === 0 ? 1 : -1; f.lost = false; f.landed = false;
      f.balance = 100; f.lastHit = null; f.move = null; f.mashPow = 0; f.depthOffset = 0; f.dirHist.length = 0;
      f.setState('cut'); f.pose = 'idle0';
    }
    this.mattas = [0, 0];
    this.clinch = null; this.result = null; this.clashDone = false;
    this.timeLeft = 60 * 60;
    this.phase = first ? 'intro' : 'ritual'; this.pt = 0;
    this.launched = [false, false];
    this.boutText.setText(this.dummy ? '稽古 KEIKO' : `第${this.bout}番  BOUT ${this.bout}`);
    if (first) {
      const [n1, n2] = [a.ch, b.ch];
      this.time.delayedCall(100, () => sfx('hyoshigi'));
      this.time.delayedCall(380, () => sfx('hyoshigi'));
      this.announce('HIGASHI', `東  ${RANKS[n1.rank].name} ${n1.shikona}`, '#c8c0ff', 1000, 40);
      this.time.delayedCall(1300, () => this.announce('NISHI', `西  ${RANKS[n2.rank].name} ${n2.shikona}`, '#c8c0ff', 1000, 40));
    }
  }

  stepPhase() {
    this.pt++;
    const [a, b] = this.fighters;
    const anyKey = this.humanAny();
    switch (this.phase) {
      case 'intro':
        if (this.pt > 150 || (anyKey && this.pt > 20)) { this.phase = 'ritual'; this.pt = 0; }
        break;
      case 'ritual': {
        // shiko (duas pisadas) e shio (sal)
        const t = this.pt;
        for (const f of this.fighters) {
          f.state = 'cut';
          if (t < 26) f.pose = 'shiko0';
          else if (t < 44) f.pose = 'shiko1';
          else if (t < 70) f.pose = 'shiko0';
          else if (t < 88) f.pose = 'shiko1';
          else if (t < 118) f.pose = t > 96 ? 'salt' : 'idle0';
          else f.pose = 'idle0';
        }
        if (t === 26 || t === 70) { sfx('stomp'); this.cameras.main.shake(120, 0.004); for (const f of this.fighters) this.pDust.explode(6, f.x + f.facing * 30, GROUND); }
        if (t === 98) { sfx('salt'); for (const f of this.fighters) { this.pSalt.setParticleSpeed(f.facing * 220, -300); this.pSalt.explode(26, f.x + f.facing * 40, GROUND - 190); } this.gyojiSays('塩 Shio!'); }
        if (t > 130 || (anyKey && t > 10 && t < 120)) { this.pSalt.setParticleSpeed(0, 0); this.enterShikiri(); }
        break;
      }
      case 'shikiri': {
        if (this.pt === this.signalAt) {
          this.gyoji.setFrame('up');
          this.gyojiSays('はっけよい！ Hakkeyoi!', 'はっけよい', 1100);
          sfx('taiko');
          this.phase = 'fight'; this.pt = 0; this.signalFrame = this.frame;
          this.aiLaunch = this.ai.map(ai => ai ? { at: ai.tachiaiDelay(), henka: ai.wantsHenka() } : null);
          return;
        }
        // largada falsa?
        for (const f of this.fighters) {
          const human = !this.ai[f.side];
          const it = human ? padToIntent(this.pads[f.side].read(), f, this.frame) : NOINT;
          if (this.pt > 20 && human && (it.any || it.dir === 'f')) { this.matta(f); return; }
        }
        // a IA às vezes também queima a largada
        if (this.ai[1] && this.pt === this.cpuMattaAt) { this.matta(b); return; }
        break;
      }
      case 'matta':
        if (this.pt > 70) this.enterShikiri();
        break;
    }
  }

  humanAny() {
    // usado só para pular cenas
    const k = this.input.keyboard;
    return this.pads[0].held('a') || this.pads[0].held('b') || this.keys.ENTER.isDown;
  }

  enterShikiri() {
    this.phase = 'shikiri'; this.pt = 0;
    const [a, b] = this.fighters;
    a.x = CENTER - 70 - a.halfW * 0.5; b.x = CENTER + 70 + b.halfW * 0.5;
    for (const f of this.fighters) { f.setState('shikiri'); f.vx = 0; f.facing = f.side === 0 ? 1 : -1; f.dirHist.length = 0; }
    this.launched = [false, false];
    this.signalAt = 70 + Math.floor(Math.random() * 60);
    this.cpuMattaAt = this.ai[1] && Math.random() < 0.08 ? 30 + Math.floor(Math.random() * 30) : -1;
    this.gyoji.setFrame('idle');
    this.gyojiSays('構えて Kamaete…', null, 700);
  }

  matta(f) {
    this.mattas[f.side]++;
    this.phase = 'matta'; this.pt = 0;
    this.announce('MATTA!', '待った — largada falsa', '#ff8a6a', 900, 44);
    this.gyojiSays('待った！', 'まった');
    sfx('hyoshigi');
    if (this.mattas[f.side] >= 2) { f.balance = 75; this.callout(f, 'PENALIDADE', '#ff6a6a'); }
    for (const g of this.fighters) { g.setState('cut'); g.pose = 'idle0'; }
  }

  launch(f, henka) {
    this.launched[f.side] = true;
    const react = this.frame - this.signalFrame;
    f.launchFrame = this.frame;
    if (henka) { f.setState('dodge'); this.onHenka(f, true); }
    else { f.setState('charge'); sfx('whoosh'); this.pDust.explode(5, f.x - f.facing * 20, GROUND); }
    if (!this.ai[f.side] && react < 14 && !henka) this.callout(f, 'TACHIAI PERFEITO!', '#7fff9a');
  }

  onHenka(f, atTachiai = false) {
    if (atTachiai || (this.signalFrame && this.frame - this.signalFrame < 50)) {
      this.time.delayedCall(250, () => { sfx('boo'); this.callout(f, 'BUUU! (henka)', '#ff9a9a'); });
    }
  }

  // ---------------- Laço principal ----------------
  update(time, delta) {
    if (Phaser.Input.Keyboard.JustDown(this.keys.M)) toggleMute();
    if (Phaser.Input.Keyboard.JustDown(this.keys.ESC) || Phaser.Input.Keyboard.JustDown(this.keys.P)) this.togglePause();
    if (this.paused) {
      if (Phaser.Input.Keyboard.JustDown(this.keys.Q)) { this.scene.start('Title'); }
      if (Phaser.Input.Keyboard.JustDown(this.keys.ENTER)) this.togglePause();
      return;
    }
    this.acc += Math.min(delta, 100);
    const step = 1000 / 60;
    while (this.acc >= step) { this.acc -= step; this.tick(); }
    this.renderAll();
  }

  togglePause() {
    this.paused = !this.paused;
    if (this.paused) {
      this.pauseObjs = [
        this.add.rectangle(0, 0, W, H, 0x000000, 0.6).setOrigin(0).setDepth(300),
        this.add.text(CENTER, 220, 'PAUSA', { fontFamily: FONT, fontSize: '40px', color: '#fff' }).setOrigin(0.5).setDepth(301),
        this.add.text(CENTER, 290, 'ENTER / ESC: continuar     Q: menu principal', { fontFamily: FONT_JP, fontSize: '20px', color: '#ffd86a' }).setOrigin(0.5).setDepth(301),
      ];
    } else { this.pauseObjs.forEach(o => o.destroy()); }
  }

  tick() {
    this.frame++;
    if (this.bubbleT > 0 && --this.bubbleT <= 0) this.bubble.setVisible(false);
    this.excite *= 0.985;
    if (this.hitstop > 0) { this.hitstop--; return; }
    if (this.slow > 0) { this.slow--; if (this.slow % 2) return; }

    if (this.phase !== 'fight' && this.phase !== 'finish') { this.stepPhase(); this.fighters.forEach(f => f.state === 'cut' || f.update()); return; }
    if (this.phase === 'finish') { this.stepFinish(); }

    // intenções
    const intents = this.fighters.map(f => {
      if (this.phase !== 'fight' || f.lost) return NOINT;
      if (this.ai[f.side]) {
        if (this.dummy) return this.dummyIntent(f);
        return this.ai[f.side].think(this.frame);
      }
      return padToIntent(this.pads[f.side].read(), f, this.frame);
    });

    // tachiai: quem ainda está agachado espera o sinal
    if (this.phase === 'fight') {
      this.fighters.forEach((f, i) => {
        if (f.state !== 'shikiri') return;
        const sinceSig = this.frame - this.signalFrame;
        if (this.ai[i]) {
          const L = this.aiLaunch[i];
          if (sinceSig >= L.at) this.launch(f, L.henka);
        } else {
          const it = intents[i];
          if (it.act === 'henka') this.launch(f, true);
          else if (it.any || it.dir === 'f' || sinceSig > 180) this.launch(f, false);
        }
      });
      if (!this.dummy) this.timeLeft--;
    }

    // ações
    this.fighters.forEach((f, i) => { if (f.state !== 'clinch' && f.state !== 'shikiri') f.think(intents[i]); });
    // virar de frente para o adversário
    for (const f of this.fighters) {
      if (f.isNeutral() && !f.lost) { const s = Math.sign(f.opp.x - f.x); if (s && s !== f.facing) { f.facing = s; } }
    }
    for (const f of this.fighters) f.update();
    if (this.clinch) this.stepClinch(intents);
    this.collide();
    this.checkOut();

    if (this.phase === 'fight' && this.timeLeft <= 0 && !this.result) this.timeUp();
    // gyōji grita "Nokotta!" quando alguém está na borda
    if (this.phase === 'fight' && this.frame % 150 === 0 && (this.clinch || this.fighters.some(f => f.inDanger()))) {
      this.gyojiSays('のこった！ Nokotta!', 'のこった', 800); this.excite = Math.min(1, this.excite + 0.5); cheer(0.5, 1);
    }
  }

  dummyIntent(f) {
    // boneco de treino: fica parado e às vezes defende
    const it = { ...NOINT };
    if (f.opp.state === 'move' && f.oppDist < 50 && Math.random() < 0.3) it.dir = 'd';
    if (f.state === 'clinch') it.dir = 'd';
    return it;
  }

  collide() {
    const [a, b] = this.fighters;
    if (this.clinch) return;
    const s = Math.sign(b.x - a.x) || 1;
    const d = Math.abs(b.x - a.x);
    const minD = a.halfW + b.halfW - 14;
    // henka: investida passa direto por quem esquivou
    for (const [f, o] of [[a, b], [b, a]]) {
      if (o.state === 'dodge' && ['charge', 'dash'].includes(f.state) && d < minD + 10 && !f.henkaed) {
        f.henkaed = true; f.setState('stumble'); f.stun = 36; f.vx = f.facing * 5;
        this.callout(o, 'HENKA!', '#9affff');
      }
    }
    if (a.noCollide() || b.noCollide() || a.lost && a.state === 'fall' || b.lost && b.state === 'fall') return;
    if (d >= minD) return;
    const overlap = minD - d;
    // choque do tachiai
    if (!this.clashDone && (a.state === 'charge' || b.state === 'charge')) { this.clashDone = true; this.tachiaiClash(a, b); }
    const eff = (f, dir) => {
      let e = f.mass;
      if (f.vx * dir > 0.2) e *= 1.6;
      if (f.isGuarding()) e *= f.guardLow ? 1.5 : 1.3;
      if (f.state === 'move' && f.move && f.move.armor) e *= 2;
      if (f.state === 'shikiri') e *= 1.2;
      return e;
    };
    const ea = eff(a, s), eb = eff(b, -s);
    const shareA = eb / (ea + eb);
    a.x -= s * overlap * shareA; b.x += s * overlap * (1 - shareA);
  }

  tachiaiClash(a, b) {
    const mom = (f) => {
      let m = f.power * f.mass * (f.state === 'charge' ? 1 : 0.55);
      if (f.state === 'charge' && f.launchFrame) m *= 1 + Math.max(0, 0.45 - (f.launchFrame - this.signalFrame) * 0.02);
      if (f.state === 'shikiri') m *= 0.5;
      return m;
    };
    const ma = mom(a), mb = mom(b);
    const [win, lose] = ma >= mb ? [a, b] : [b, a];
    const ratio = Math.min(2.2, Math.max(ma, mb) / Math.max(0.1, Math.min(ma, mb)));
    sfx('thudBig'); this.cameras.main.shake(160, 0.008); this.hitstop = 8;
    const cx = (a.x + b.x) / 2;
    this.pSpark.explode(14, cx, GROUND - 130);
    this.pSweat.explode(10, cx, GROUND - 160);
    this.pDust.explode(10, cx, GROUND);
    cheer(0.8, 1.6); this.excite = 1;
    lose.setState('hit'); lose.stun = 10 + Math.round(ratio * 6);
    lose.vx = win.facing * (3 + ratio * 2.5);
    lose.balance -= 6 + ratio * 6;
    lose.lastHit = { move: 'tachiai', frame: this.frame, behind: false }; lose.lastHitFrame = this.frame;
    win.kiai += 12; lose.kiai += 4;
    win.setState('idle'); win.vx = 0;
    if (ratio > 1.25) this.callout(win, 'TACHIAI!', '#ffe066');
  }

  // ---------------- Golpes ----------------
  tryHit(att, def, mv) {
    const dx = (def.x - att.x) * att.facing;
    const reach = Math.abs(def.x - att.x) - att.halfW - def.halfW;
    if (dx < -10 || reach > mv.range) return;
    if (def.noCollide()) {
      if (def.state === 'dodge' && mv.lunge && !att.henkaed) {
        att.henkaed = true; att.hasHit = true; att.setState('stumble'); att.stun = 34; att.vx = att.facing * 4;
        this.callout(def, 'HENKA!', '#9affff');
      }
      return;
    }
    att.hasHit = true;
    if (def.lost || ['fall', 'off', 'thrown'].includes(def.state)) return;
    if (mv.grab) {
      if (def.state === 'clinch') return;
      if (def.state === 'move' && def.move && def.move.antiGrab && def.mt <= def.move.startup + def.move.active) return;
      this.startClinch(att, def);
      return;
    }
    this.applyHit(att, def, mv);
  }

  applyHit(att, def, mv) {
    const id = att.moveId;
    const behind = def.facing === att.facing;
    const guarding = def.isGuarding() && !behind;
    let dmg = mv.dmg * (0.6 + 0.4 * att.power);
    let push = mv.push * att.power / def.mass;
    if (mv.slapDown) {
      const advancing = ['walk', 'dash', 'charge', 'stumble'].includes(def.state) || (def.state === 'move' && def.mt <= def.move.startup + def.move.active);
      if (advancing) {
        sfx('slapBig'); this.hitstop = 10; this.pSpark.explode(10, def.x, def.chestY() - 20);
        if (def.balance - dmg < 45 || def.state === 'stumble') { this.knockdown(def, att, 'hatakikomi', 'f'); return; }
        def.balance -= dmg; def.setState('stumble'); def.stun = 30; def.vx = def.facing * 2.5; def.move = null;
        def.lastHit = { move: id, frame: this.frame, behind: false }; def.lastHitFrame = this.frame;
        att.kiai += mv.kiai; this.callout(def, 'DESEQUILIBRADO!', '#ffb36a');
        return;
      }
      dmg = 5; push = 2;
    }
    if (def.state === 'shikiri') { dmg *= 1.3; push *= 1.3; }
    const stumbling = def.state === 'stumble';
    const armored = def.state === 'move' && def.move && def.move.armor;
    if (guarding) {
      dmg *= 0.35; push *= 0.45;
      if (def.guardLow) push *= 0.7;
      if (def.inDanger()) push *= 0.7; // tokudawara: firma nos fardos da borda
      def.setState('block'); def.stun = mv.blockstun;
    } else if (!armored) {
      def.setState('hit'); def.stun = mv.hitstun; def.move = null; def.moveId = null;
    }
    push *= 1 + (1 - Math.max(0, def.balance) / 100) * 0.9;
    def.vx = att.facing * push;
    def.balance -= dmg;
    att.kiai += mv.kiai || 0; def.kiai += (mv.kiai || 0) * 0.4;
    def.lastHit = { move: id, frame: this.frame, behind }; def.lastHitFrame = this.frame;
    // efeitos
    const cx = def.x - att.facing * def.halfW * 0.6, cy = def.chestY() + (Math.random() * 30 - 15);
    this.pSpark.explode(guarding ? 3 : (mv.dmg >= 10 ? 10 : 6), cx, cy);
    if (!guarding && mv.dmg >= 10) this.pSweat.explode(6, def.x, def.chestY() - 40);
    sfx(guarding ? 'thud' : mv.sfx);
    this.hitstop = mv.multi ? 2 : guarding ? 3 : mv.dmg >= 12 ? 8 : 4;
    if (mv.dmg >= 12 && !guarding) this.cameras.main.shake(120, 0.006);
    this.excite = Math.min(1, this.excite + 0.2);
    if (def.balance <= 0) {
      if (stumbling && !guarding) { this.knockdown(def, att, 'tsukiotoshi', 'f'); return; }
      if (!guarding && mv.kd) { this.knockdown(def, att, behind ? 'okuridashi' : mv.kd, behind ? 'f' : 'b'); return; }
      if (guarding) { def.balance = 12; def.setState('hit'); def.stun = 40; this.callout(def, 'GUARDA QUEBRADA!', '#ff6a6a'); }
      else def.balance = 0;
    } else if (stumbling && !guarding && def.balance < 50) { this.knockdown(def, att, 'tsukiotoshi', 'f'); }
  }

  knockdown(def, att, kimarite, dir) {
    if (this.clinch) this.clinch = null;
    def.setState('fall'); def.fallDir = dir; def.vx = att.facing * 2.5; def.move = null;
    this.declareLoss(def, kimarite);
  }

  onLand(f) {
    sfx('fall'); this.cameras.main.shake(220, 0.012);
    this.pDust.explode(16, f.x, f.y);
  }

  // ---------------- Agarrão (yotsu) ----------------
  startClinch(att, def) {
    this.clinch = { a: att, b: def, t: 0 };
    att.facing = Math.sign(def.x - att.x) || att.facing; def.facing = -att.facing;
    for (const f of [att, def]) { f.setState('clinch'); f.move = null; f.moveId = null; f.vx = 0; f.mashPow = 0; f.clinchPush = false; }
    def.x = att.x + att.facing * (att.halfW + def.halfW + 12);
    sfx('cloth'); this.callout(att, 'MAWASHI!', '#9fd0ff');
    att.kiai += 6;
    this.excite = Math.min(1, this.excite + 0.3);
  }

  stepClinch(intents) {
    const c = this.clinch; c.t++;
    const { a, b } = c;
    for (const [F, O] of [[a, b], [b, a]]) {
      const it = intents[F.side];
      F.mashPow = F.mashPow * 0.93 + (it.mash ? 0.3 : 0);
      F.clinchDir = it.dir;
      if (it.act === 'super' && F.kiai >= 100) {
        this.clinch = null; O.setState('hit'); O.stun = 14; F.setState('idle'); F.startMove('super'); return;
      }
      if (it.brk && c.t > 20) { this.breakClinch(F, O); return; }
      if ((it.throwU || it.throwS) && F.throwCD === 0 && c.t > 12) {
        if (this.attemptThrow(F, O, it.throwU ? 'uwatenage' : 'shitatenage')) return;
      }
    }
    const force = (F) => F.power * (0.5 + F.mashPow) * (F.clinchDir === 'f' ? 1 : 0.35) * (0.5 + Math.max(0, F.balance) / 200);
    const resist = (F) => {
      const dig = F.clinchDir === 'd' || F.clinchDir === 'b';
      return F.mass * (dig ? 1.25 : 1) * (dig && F.inDanger() ? 1.3 : 1);
    };
    const net = force(a) / resist(b) - force(b) / resist(a);
    const v = Math.max(-2.6, Math.min(2.6, net * 1.6));
    const gap = a.halfW + b.halfW + 12;
    a.x += a.facing * v; b.x = a.x + a.facing * gap;
    a.clinchPush = v > 0.3; b.clinchPush = v < -0.3;
    if (Math.abs(v) > 0.3) {
      const [pusher, pushed] = v > 0 ? [a, b] : [b, a];
      pushed.balance -= 0.1 * Math.abs(v); pusher.kiai += 0.05;
      pushed.lastHit = { move: 'clinch', frame: this.frame, behind: false }; pushed.lastHitFrame = this.frame;
      if (pushed.balance <= 0 && Math.abs(v) > 0.8) { this.knockdown(pushed, pusher, 'yoritaoshi', 'b'); return; }
      if (this.frame % 20 === 0) this.pDust.explode(2, pushed.x - pushed.facing * 20, GROUND);
    }
    a.balance -= 0.01; b.balance -= 0.01;
  }

  breakClinch(F, O) {
    this.clinch = null;
    O.setState('hit'); O.stun = 16; O.vx = F.facing * 6 * F.power / O.mass; O.balance -= 6;
    O.lastHit = { move: 'oshi', frame: this.frame, behind: false }; O.lastHitFrame = this.frame;
    F.setState('idle'); F.vx = -F.facing * 1.5;
    sfx('thud'); this.pSpark.explode(5, (F.x + O.x) / 2, F.chestY());
  }

  attemptThrow(F, O, type) {
    let p = 0.1 + (1 - Math.max(0, O.balance) / 100) * 0.75 + (F.tech - 3) * 0.07 + (F.mashPow - O.mashPow) * 0.25;
    if (type === 'shitatenage') p += (F.tech - 3) * 0.03;
    p = Math.max(0.05, Math.min(0.92, p));
    F.throwCD = 50;
    if (Math.random() < p) { this.doThrow(F, O, type); return true; }
    F.balance -= 10; O.kiai += 6; sfx('cloth');
    this.callout(F, 'NAGE FALHOU', '#ff9a6a');
    return false;
  }

  doThrow(F, O, type) {
    this.clinch = null;
    F.setState('throwing');
    O.setState('thrown');
    O.throwT = { x0: O.x, x1: F.x - F.facing * (F.halfW + O.halfW + 50) };
    sfx('whoosh'); this.hitstop = 6;
    this.callout(F, KIMARITE[type].name.toUpperCase() + '!', '#ffe066');
    this.declareLoss(O, type);
  }

  // ---------------- Fim da luta ----------------
  checkOut() {
    if (this.phase !== 'fight' && !(this.phase === 'finish' && this.pt < 6)) return;
    for (const f of this.fighters) {
      if (f.lost || f.state === 'thrown' || !f.outOfRing()) continue;
      const h = f.lastHit, recent = h && this.frame - h.frame < 70;
      let k;
      if (!recent) {
        const forward = f.vx * f.facing > 0.3 || ['stumble', 'dash', 'charge', 'walk'].includes(f.state) || (f.state === 'move' && f.move && f.move.lunge);
        k = forward ? 'isamiashi' : 'fumidashi';
      } else if (h.behind) k = 'okuridashi';
      else if (h.move === 'clinch') k = 'yorikiri';
      else if (['tsuppari', 'tsukidashi', 'super'].includes(h.move)) k = 'tsukidashi';
      else k = 'oshidashi';
      if (this.clinch) { this.clinch.a.setState('idle'); this.clinch.b.setState('idle'); this.clinch = null; }
      if (f.state !== 'off' && f.state !== 'fall') {
        f.setState('hit'); f.stun = 60;
        const outDir = f.x < RING_L ? -1 : 1;
        f.vx = outDir * Math.max(3, Math.abs(f.vx));
      }
      this.declareLoss(f, k);
    }
  }

  declareLoss(f, kimarite) {
    if (this.result) {
      if (f !== this.result.loser && this.frame - this.result.frame <= 5 && !this.result.monoii) {
        this.result.monoii = true;
      }
      return;
    }
    f.lost = true;
    this.result = { loser: f, winner: f.opp, kimarite, frame: this.frame };
    this.phase = 'finish'; this.pt = 0;
    this.hitstop = 14; this.slow = 50;
    this.flashRect.setFillStyle(0xffffff, 0.7);
    this.tweens.add({ targets: this.flashRect, fillAlpha: 0, duration: 300 });
    this.cameras.main.shake(200, 0.01);
    cheer(1, 3); this.excite = 1;
  }

  timeUp() {
    this.phase = 'between'; this.pt = 0;
    this.announce('MIZU-IRI', '水入り — tempo esgotado: torinaoshi (nova luta)', '#9fd0ff', 1600, 44);
    this.time.delayedCall(2000, () => this.startBout(false));
  }

  stepFinish() {
    this.pt++;
    const r = this.result;
    if (this.pt === 6 && r.monoii) {
      this.phase = 'between';
      this.gyojiSays('物言い！', 'ものいい');
      this.announce('MONO-II!', '物言い — os juízes contestam...', '#ffb36a', 1500, 44);
      this.time.delayedCall(1900, () => this.announce('TORINAOSHI', '取り直し — luta repetida!', '#9fd0ff', 1400, 40));
      this.time.delayedCall(3600, () => { this.resetCam(); this.startBout(false); });
      return;
    }
    if (this.pt === 8) {
      this.gyojiSays('勝負あり！', 'しょうぶあり');
      this.announce('SHŌBU ARI!', '勝負あり', '#ffffff', 1100, 54);
    }
    if (this.pt === 70) {
      const k = KIMARITE[r.kimarite];
      this.gyoji.setFrame('point');
      this.gyoji.setFlipX(r.winner.x < this.gyoji.x);
      this.resetCam();
      this.announce(k.name.toUpperCase(), `${k.kanji}\n${k.desc}`, '#ffe066', 2300, 46);
      say(k.kana, 1);
      sfx('taiko');
      const yokozunaFell = r.loser.ch.rank === 'yokozuna';
      if (yokozunaFell) {
        this.time.delayedCall(500, () => { for (let i = 0; i < 6; i++) this.time.delayedCall(i * 120, () => this.pZab.explode(5, 100 + Math.random() * 760, 300)); });
        if (r.winner.ch.rank === 'maegashira') this.time.delayedCall(1200, () => this.callout(r.winner, '★ KINBOSHI! ★', '#ffd700'));
      }
    }
    if (this.pt === 110) { r.winner.setState('cut'); r.winner.pose = 'win'; r.winner.vx = 0; }
    if (this.pt === 230) {
      this.wins[r.winner.side]++;
      this.phase = 'between';
      if (this.dummy) { this.time.delayedCall(200, () => { this.resetCam(); this.bout++; this.startBout(false); }); return; }
      if (this.wins[r.winner.side] >= 2) { this.time.delayedCall(400, () => this.endMatch(r.winner.side)); }
      else { this.bout++; this.time.delayedCall(300, () => this.startBout(false)); }
    }
  }

  resetCam() { /* câmera fixa */ }

  superFlash(f) {
    this.hitstop = 34;
    sfx('kiai');
    this.flashRect.setFillStyle(0x000010, 0.65);
    this.tweens.add({ targets: this.flashRect, fillAlpha: 0, duration: 650, delay: 400 });
    const face = this.add.image(f.side === 0 ? -100 : W + 100, 250, 'face_' + f.ch.id).setScale(7).setDepth(26).setFlipX(f.side === 1);
    this.tweens.add({ targets: face, x: f.side === 0 ? 220 : W - 220, duration: 220, ease: 'Cubic.out', yoyo: true, hold: 300, onComplete: () => face.destroy() });
    const t = this.add.text(f.x, f.chestY() - 140, '気合 KIAI!', { fontFamily: FONT_JP, fontSize: '40px', color: '#9fe8ff', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5).setDepth(27);
    this.tweens.add({ targets: t, scale: 1.4, alpha: 0, duration: 800, delay: 300, onComplete: () => t.destroy() });
    f.sprite.setDepth(28);
  }

  endMatch(side) {
    const cfg = this.cfg;
    this.resetCam();
    const data = { ...cfg, winnerSide: side, p1: cfg.p1, p2: cfg.p2 };
    if (cfg.mode === 'arcade' && side === 0) {
      const record = (cfg.record || []).concat([{ opp: cfg.p2, win: true }]);
      const next = (cfg.stage || 0) + 1;
      if (next >= cfg.ladder.length) this.scene.start('Result', { ...data, record, outcome: 'yusho' });
      else this.scene.start('Vs', { ...data, record, stage: next, p2: cfg.ladder[next] });
    } else if (cfg.mode === 'arcade') {
      this.scene.start('Result', { ...data, outcome: 'lose' });
    } else {
      this.scene.start('Result', { ...data, outcome: 'versus' });
    }
  }

  renderAll() {
    for (const f of this.fighters) f.render();
    // gyōji acompanha a luta pelo lado com mais espaço
    const mid = (this.f1.x + this.f2.x) / 2;
    const target = Math.max(200, Math.min(760, mid + (mid < CENTER ? 170 : -170)));
    this.gyojiX += (target - this.gyojiX) * 0.04;
    this.gyoji.x = Math.round(this.gyojiX);
    if (!this.result) this.gyoji.setFlipX(mid < this.gyoji.x);
    if (this.bubble.visible) this.bubble.setPosition(this.gyoji.x, this.gyoji.y - 160);
    // torcida
    const ex = this.excite > 0.25;
    const fr = Math.floor(this.frame / 7) % 2;
    this.cheerImgs[0].setVisible(ex && fr === 0); this.cheerImgs[1].setVisible(ex && fr === 1);
    this.drawHud();
  }
}
