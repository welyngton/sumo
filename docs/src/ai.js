// Inteligência do adversário controlado pelo computador.
// level vai de 0 (fácil) a 1 (yokozuna).
export class AI {
  constructor(f, level = 0.5) {
    this.f = f; this.level = level;
    this.wait = 0; this.plan = null; this.planT = 0;
    const ch = f.ch;
    this.style = ch.id === 'hayate' ? 'tech' : (ch.power >= 5 || ch.id === 'ganseki') ? 'oshi' : 'yotsu';
  }

  tachiaiDelay() { return Math.round(26 - this.level * 18 + Math.random() * 10); }
  wantsHenka() { return this.style === 'tech' ? Math.random() < 0.25 : Math.random() < 0.04; }

  think(frame) {
    const f = this.f, o = f.opp, L = this.level;
    const it = { dir: null, act: null, mash: false, throwU: false, throwS: false, brk: false };
    const d = f.oppDist;

    // ---- no agarrão ----
    if (f.state === 'clinch') {
      it.dir = 'f';
      if (Math.random() < 0.12 + L * 0.35) it.mash = true;
      if (f.inDanger() && Math.random() < 0.05 + L * 0.06) { it.mash = true; Math.random() < 0.5 ? it.throwU = true : it.throwS = true; }
      if (o.balance < 45 && Math.random() < 0.02 + L * 0.05) { it.mash = true; this.style === 'yotsu' || Math.random() < 0.5 ? it.throwU = true : it.throwS = true; }
      if (this.style === 'oshi' && Math.random() < 0.015) it.brk = true;
      if (f.inDanger()) it.dir = Math.random() < 0.6 ? 'd' : 'f';
      return it;
    }

    // tempo de reação
    if (this.wait > 0) { this.wait--; if (this.plan && this.plan.dir) this.applyPlan(it); return it; }
    if (this.plan && this.plan.chain > 0 && f.state === 'move') { this.plan.chain--; it.act = this.plan.act; this.wait = 7; return it; }
    this.wait = Math.round(12 - L * 9 + Math.random() * 6);
    this.plan = null;

    if (!f.isNeutral()) return it;

    const oAttacking = o.state === 'move' && o.mt <= o.move.startup + o.move.active;
    const oCharging = o.state === 'dash' || o.state === 'charge' || (o.state === 'move' && o.move.lunge) || o.state === 'walk';

    // defesa
    if (oAttacking && d < 50 && Math.random() < 0.2 + L * 0.5) {
      if (f.inDanger() && Math.random() < 0.35) { this.plan = { act: Math.random() < 0.5 ? 'hatakikomi' : 'henka' }; }
      else this.plan = { dir: Math.random() < 0.6 ? 'd' : 'b', hold: 14 };
      return this.applyPlan(it);
    }
    // contra-ataques quando o rival avança
    if (oCharging && d < 40 && Math.random() < L * 0.35) {
      this.plan = { act: this.style === 'tech' ? 'hatakikomi' : 'kachiage' };
      return this.applyPlan(it);
    }
    // golpe especial
    if (f.kiai >= 100 && d < 40 && Math.random() < 0.3 + L * 0.4) { this.plan = { act: 'super' }; return this.applyPlan(it); }

    if (d > 46) {
      // aproximar
      if (d > 120 && Math.random() < 0.15 + L * 0.2) this.plan = { act: 'dash' };
      else this.plan = { dir: 'f', hold: 10 };
      return this.applyPlan(it);
    }
    // em alcance: escolhe golpe conforme estilo
    const r = Math.random();
    let act;
    if (this.style === 'oshi') act = r < 0.5 ? 'tsuppari' : r < 0.75 ? 'oshi' : r < 0.88 ? 'tsukidashi' : 'grab';
    else if (this.style === 'yotsu') act = r < 0.45 ? 'grab' : r < 0.7 ? 'tsuppari' : r < 0.85 ? 'oshi' : 'kachiage';
    else act = r < 0.35 ? 'tsuppari' : r < 0.55 ? 'grab' : r < 0.75 ? 'oshi' : r < 0.9 ? 'hatakikomi' : 'tsukidashi';
    if (f.inDanger() && Math.random() < 0.3) act = Math.random() < 0.5 ? 'hatakikomi' : 'oshi';
    if (act === 'grab' && d > 18) { this.plan = { dir: 'f', hold: 6 }; return this.applyPlan(it); }
    this.plan = { act, chain: act === 'tsuppari' ? Math.floor(1 + Math.random() * (2 + L * 4)) : 0 };
    return this.applyPlan(it);
  }

  applyPlan(it) {
    const p = this.plan; if (!p) return it;
    if (p.act) {
      it.act = p.act;
      if (p.chain > 0) this.wait = 7; else this.plan = null;
    }
    if (p.dir) { it.dir = p.dir; if (--p.hold <= 0) this.plan = null; }
    return it;
  }
}
