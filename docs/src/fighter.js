// O rikishi controlável: estados, golpes e física simples de empurrão.
import { MOVES } from './data.js';
import { GROUND, RING_L, RING_R, PLAT_L, PLAT_R, FLOOR, SPRITE_SCALE } from './config.js';
import { FOOT_X, FOOT_Y, FW, FH } from './art-rikishi.js';
import { sfx } from './audio.js';

const NEUTRAL = ['idle', 'walk', 'guard'];

export class Fighter {
  constructor(scene, ch, side, x) {
    this.scene = scene; this.ch = ch; this.side = side;
    this.x = x; this.y = GROUND; this.vx = 0; this.vy = 0;
    this.facing = side === 0 ? 1 : -1;
    const b = ch.body;
    this.halfW = 40 * b.w * b.s;
    this.power = 0.7 + 0.15 * ch.power;
    this.mass = 0.7 + 0.15 * ch.weight;
    this.spd = 1.5 + 0.38 * ch.speed;
    this.tech = ch.tech;
    this.balance = 100; this.kiai = 0;
    this.dirHist = [];
    this.state = 'idle'; this.t = 0;
    this.move = null; this.moveId = null; this.mt = 0;
    this.lost = false; this.lastHit = null; this.lastHitFrame = -999;
    this.mashPow = 0; this.throwCD = 0; this.chain = 0; this.altHand = false;
    this.pose = 'idle0'; this.rot = 0; this.depthOffset = 0;

    this.shadow = scene.add.ellipse(x, GROUND + 2, this.halfW * 2.4, 16, 0x000000, 0.35).setDepth(8);
    this.sprite = scene.add.sprite(x, GROUND, 'rk_' + ch.id, 'idle0')
      .setOrigin(FOOT_X / FW, FOOT_Y / FH).setScale(SPRITE_SCALE).setDepth(10);
  }

  get oppDist() { return Math.abs(this.opp.x - this.x) - this.halfW - this.opp.halfW; }
  setState(s) { this.state = s; this.t = 0; }
  isNeutral() { return NEUTRAL.includes(this.state); }
  isGuarding() { return this.state === 'guard' || this.state === 'block'; }
  inDanger() { // perto da própria borda, de costas para ela
    return this.facing > 0 ? this.x - RING_L < 70 : RING_R - this.x < 70;
  }
  noCollide() { return this.state === 'dodge' || this.state === 'off' || this.state === 'thrown'; }

  startMove(id) {
    const mv = MOVES[id];
    if (id === 'super') {
      if (this.kiai < 100) return false;
      this.kiai = 0;
      this.scene.superFlash(this);
    }
    this.setState('move'); this.move = mv; this.moveId = id; this.mt = 0; this.hasHit = false;
    if (mv.special) this.scene.callout(this, mv.name.toUpperCase() + '!');
    if (id !== 'tsuppari') this.chain = 0;
    return true;
  }

  // Aplica a intenção do jogador/IA. Chamado só durante a luta.
  think(it) {
    if (this.lost) return;
    if (this.state === 'move' && it.act === 'tsuppari' && this.moveId === 'tsuppari' && this.mt > this.move.startup + 1 && this.chain < 7) {
      // encadeia tsuppari
      this.chain++; this.altHand = !this.altHand;
      this.setState('move'); this.mt = 2; this.hasHit = false;
      return;
    }
    if (this.state === 'move' && it.act === 'super' && this.kiai >= 100 && this.mt > this.move.startup) { this.startMove('super'); return; }
    if (!this.isNeutral()) return;
    if (it.act === 'henka') { this.setState('dodge'); sfx('whoosh'); this.scene.onHenka(this); return; }
    if (it.act === 'dash') { this.setState('dash'); sfx('whoosh'); return; }
    if (it.act && MOVES[it.act]) { if (it.act === 'tsuppari') { this.chain = 0; this.altHand = !this.altHand; } if (this.startMove(it.act)) return; }
    if (it.dir === 'f') { if (this.state !== 'walk') this.setState('walk'); this.vx = this.facing * this.spd; }
    else if (it.dir === 'b') { if (this.state !== 'guard') this.setState('guard'); this.vx = -this.facing * this.spd * 0.55; this.guardLow = false; }
    else if (it.dir === 'd') { if (this.state !== 'guard') this.setState('guard'); this.vx = 0; this.guardLow = true; }
    else { if (this.state !== 'idle') this.setState('idle'); this.vx = 0; }
  }

  update() {
    this.t++;
    if (this.throwCD > 0) this.throwCD--;
    const sc = this.scene;
    switch (this.state) {
      case 'idle': this.pose = (Math.floor(sc.frame / 28) % 2) ? 'idle1' : 'idle0'; break;
      case 'walk': this.pose = (Math.floor(this.t / 9) % 2) ? 'walk1' : 'walk0'; break;
      case 'guard': this.pose = 'guard'; break;
      case 'block': this.pose = 'guard'; this.vx *= 0.8; if (this.t >= this.stun) this.setState('idle'); break;
      case 'hit': this.pose = 'hit'; this.vx *= 0.86; if (this.t >= this.stun) this.setState('idle'); break;
      case 'dash': {
        this.pose = 'oshi1'; this.vx = this.facing * (this.spd * 2.4) * (1 - this.t / 22);
        if (this.t >= 18) this.setState('idle');
        break;
      }
      case 'dodge': {
        this.pose = 'dodge'; this.vx = -this.facing * 1.2;
        this.depthOffset = -Math.sin(Math.min(1, this.t / 26) * Math.PI) * 26;
        if (this.t >= 26) { this.depthOffset = 0; this.setState('idle'); }
        break;
      }
      case 'stumble': {
        this.pose = 'stumble'; this.vx *= 0.94;
        if (this.t >= this.stun) this.setState('idle');
        break;
      }
      case 'move': this.updateMove(); break;
      case 'charge': {
        this.pose = 'oshi1';
        this.vx = this.facing * (4 + this.spd) * Math.max(0.2, 1 - this.t / 26);
        if (this.t > 26) this.setState('idle');
        break;
      }
      case 'shikiri': this.pose = 'shikiri'; this.vx = 0; break;
      case 'clinch': this.pose = this.clinchPush ? ((Math.floor(sc.frame / 10) % 2) ? 'clinch1' : 'clinch0') : 'clinch0'; break;
      case 'throwing': this.pose = this.t < 14 ? 'throw0' : 'throw1'; if (this.t > 50) this.setState('idle'); break;
      case 'fall': {
        const fwd = this.fallDir === 'f';
        this.pose = this.t < 6 ? (fwd ? 'stumble' : 'hit') : this.t < 12 ? (fwd ? 'fallF1' : 'fallB1') : this.t < 18 ? (fwd ? 'fallF2' : 'fallB2') : (fwd ? 'downF' : 'downB');
        this.vx *= 0.9;
        if (this.t === 18) sc.onLand(this);
        break;
      }
      case 'thrown': this.updateThrown(); break;
      case 'off': {
        // caindo da plataforma
        this.pose = this.t < 10 ? 'hit' : 'fallB1';
        this.vy += 0.6; this.y += this.vy; this.vx *= 0.97;
        if (this.y >= FLOOR) { this.y = FLOOR; this.vy = 0; this.pose = 'downB'; if (!this.landed) { this.landed = true; sc.onLand(this); } this.vx = 0; }
        break;
      }
      case 'cut': break; // pose controlada pela cena (rituais, vitória)
    }
    // física horizontal
    if (!['clinch', 'thrown'].includes(this.state)) this.x += this.vx;
    // cair da plataforma
    if (this.state !== 'off' && this.state !== 'thrown' && (this.x < PLAT_L || this.x > PLAT_R)) {
      this.setState('off'); this.vy = -3;
    }
    // equilíbrio volta aos poucos
    if (sc.frame - this.lastHitFrame > 50 && this.isNeutral()) this.balance = Math.min(100, this.balance + 0.12);
    if (this.kiai > 100) this.kiai = 100;
  }

  updateMove() {
    const mv = this.move; this.mt++;
    const { startup, active, recovery } = mv;
    const total = startup + active + recovery;
    const inActive = this.mt > startup && this.mt <= startup + active;
    if (this.mt <= startup) {
      this.pose = mv.frames[0];
      if (mv.retreat) this.vx = -this.facing * mv.retreat * 1.4;
      else this.vx *= 0.6;
    } else if (inActive) {
      let f = mv.frames[1];
      if (this.moveId === 'tsuppari' && this.altHand) f = 'tsup2';
      if (this.moveId === 'super') f = (Math.floor(this.mt / 3) % 2) ? 'tsup1' : 'tsup2';
      this.pose = f;
      if (mv.lunge) this.vx = this.facing * mv.lunge * (0.6 + this.spd / 5);
      else if (mv.retreat) this.vx = 0;
      if (mv.multi && (this.mt - startup) % mv.multi === 1) { this.hasHit = false; if (this.oppDist < 60) sfx('slap'); }
      if (!this.hasHit) this.scene.tryHit(this, this.opp, mv);
    } else {
      this.pose = mv.frames[0] === 'tsup0' ? 'tsup0' : mv.frames[0];
      this.vx *= 0.7;
    }
    if (this.mt >= total) { this.setState('idle'); this.move = null; this.moveId = null; }
  }

  updateThrown() {
    const T = this.throwT;
    const k = Math.min(1, this.t / 26);
    this.x = T.x0 + (T.x1 - T.x0) * k;
    this.y = GROUND - Math.sin(k * Math.PI) * 70;
    this.pose = k < 0.3 ? 'hit' : k < 0.75 ? 'flip' : 'downB';
    if (this.t === 26) this.scene.onLand(this);
    if (this.t > 26) this.y = GROUND;
  }

  render() {
    const sc = this.scene;
    const shake = this.state === 'hit' && this.t < 6 ? (this.t % 2 ? 2 : -2) : 0;
    this.sprite.setPosition(Math.round(this.x + shake), Math.round(this.y + this.depthOffset));
    this.sprite.setFrame(this.pose);
    this.sprite.setFlipX(this.facing < 0);
    this.sprite.setAlpha(this.state === 'dodge' ? 0.7 : 1);
    const onPlat = this.y <= GROUND + 1;
    this.shadow.setPosition(this.x, (onPlat ? GROUND : FLOOR) + 3 + this.depthOffset * 0.3);
    this.shadow.setVisible(this.state !== 'off' || this.y >= FLOOR - 2);
    this.shadow.setScale(this.pose.startsWith('down') ? 1.4 : 1, 1);
    // atacante fica na frente
    this.sprite.setDepth(this.state === 'move' || this.state === 'throwing' ? 12 : this.state === 'dodge' ? 9 : 10);
    if (this.kiai >= 100 && sc.frame % 20 < 10 && !this.lost) this.sprite.setTint(0xfff0b0); else this.sprite.clearTint();
  }

  // Posições usadas para efeitos (peito)
  chestY() { return GROUND - 120 * this.ch.body.s; }
  outOfRing() { return this.x < RING_L || this.x > RING_R; }
}
