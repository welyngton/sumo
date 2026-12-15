// Ferramentas de pixel art procedural.
// Desenhamos cada parte do corpo num "buffer de rótulos" (cada pixel guarda o id da parte),
// depois pintamos com 3 tons (luz, base, sombra) e um contorno escuro — o visual clássico de 16 bits.

export function hex(c) {
  if (Array.isArray(c)) return c;
  if (typeof c === 'number') return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  const s = c.replace('#', '');
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}

export function shade(rgb, f, warm = 0) {
  const [r, g, b] = rgb;
  return [
    clamp255(r * f + warm * 18),
    clamp255(g * f + warm * 6),
    clamp255(b * f - warm * 10),
  ];
}

export function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(clamp255);
}

function clamp255(v) { return Math.max(0, Math.min(255, Math.round(v))); }

export function toCss(rgb, a = 1) { return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`; }

// Material = conjunto de tons para uma parte.
export function material(base, opts = {}) {
  const b = hex(base);
  return {
    base: b,
    light: opts.light ? hex(opts.light) : shade(b, 1.22, 1),
    dark: opts.dark ? hex(opts.dark) : shade(b, 0.72, -0.5),
    deep: opts.deep ? hex(opts.deep) : shade(b, 0.5, -0.5),
  };
}

export class LabelCanvas {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.lab = new Uint8Array(w * h);
    this.tone = new Int8Array(w * h); // ajustes manuais de tom: +1 luz, -1 sombra
  }
  inside(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  set(x, y, l) { if (this.inside(x, y)) this.lab[y * this.w + x] = l; }
  get(x, y) { return this.inside(x, y) ? this.lab[y * this.w + x] : 0; }

  ellipse(cx, cy, rx, ry, l) {
    const x0 = Math.floor(cx - rx - 1), x1 = Math.ceil(cx + rx + 1);
    const y0 = Math.floor(cy - ry - 1), y1 = Math.ceil(cy + ry + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) this.set(x, y, l);
    }
  }
  circle(cx, cy, r, l) { this.ellipse(cx, cy, r, r, l); }

  // Linha grossa com pontas arredondadas e raio variável (membros).
  capsule(x1, y1, x2, y2, r1, r2, l) {
    const x0 = Math.floor(Math.min(x1, x2) - Math.max(r1, r2) - 1), xe = Math.ceil(Math.max(x1, x2) + Math.max(r1, r2) + 1);
    const y0 = Math.floor(Math.min(y1, y2) - Math.max(r1, r2) - 1), ye = Math.ceil(Math.max(y1, y2) + Math.max(r1, r2) + 1);
    const vx = x2 - x1, vy = y2 - y1, len2 = vx * vx + vy * vy || 1;
    for (let y = y0; y <= ye; y++) for (let x = x0; x <= xe; x++) {
      const px = x + 0.5 - x1, py = y + 0.5 - y1;
      let t = (px * vx + py * vy) / len2; t = Math.max(0, Math.min(1, t));
      const dx = px - vx * t, dy = py - vy * t, r = r1 + (r2 - r1) * t;
      if (dx * dx + dy * dy <= r * r) this.set(x, y, l);
    }
  }

  poly(pts, l) {
    let y0 = Infinity, y1 = -Infinity;
    for (const [, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const yy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= yy && by > yy) || (by <= yy && ay > yy)) xs.push(ax + (yy - ay) / (by - ay) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.ceil(xs[i] - 0.5); x <= Math.floor(xs[i + 1] - 0.5); x++) this.set(x, y, l);
    }
  }

  // Muda o rótulo de pixels que satisfazem um teste.
  relabel(fromSet, test, l) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = y * this.w + x;
      if (fromSet.includes(this.lab[i]) && test(x, y)) this.lab[i] = l;
    }
  }

  // Marca um tom manual (luz/sombra) dentro de uma elipse, só para o rótulo dado.
  toneEllipse(cx, cy, rx, ry, l, t) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (!this.inside(x, y) || this.get(x, y) !== l) continue;
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) this.tone[y * this.w + x] = t;
    }
  }

  // Pinta o buffer num ImageData com sombreamento automático e contorno.
  paint(ctx, ox, oy, mats, outline = [24, 14, 20]) {
    const { w, h } = this;
    const img = ctx.getImageData(ox, oy, w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const l = this.get(x, y);
      const i = (y * w + x) * 4;
      if (!l) {
        // contorno externo
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) {
          d[i] = outline[0]; d[i + 1] = outline[1]; d[i + 2] = outline[2]; d[i + 3] = 255;
        }
        continue;
      }
      const m = mats[l];
      if (!m) continue;
      const up = this.get(x, y - 1) !== l, left = this.get(x - 1, y) !== l;
      const right = this.get(x + 1, y) !== l, down = this.get(x, y + 1) !== l;
      const far = this.get(x + 2, y + 2) !== l;
      // contorno interno quando a parte vizinha está na frente
      const front = [this.get(x + 1, y), this.get(x - 1, y), this.get(x, y + 1), this.get(x, y - 1)].some(n => n > l && !mats[n]?.noLine);
      let c = m.base;
      const t = this.tone[y * w + x];
      if (front) c = m.deep;
      else if (down || right) c = m.dark;
      else if (up || left) c = m.light;
      else if (t === 1) c = m.light;
      else if (t === -1) c = m.dark;
      else if (far) c = mix(m.base, m.dark, 0.45);
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    ctx.putImageData(img, ox, oy);
  }
}

// Pixel direto num contexto (para detalhes: olhos, cordões, etc.)
export function px(ctx, x, y, rgb, w = 1, h = 1) {
  ctx.fillStyle = toCss(rgb);
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

// Gerador pseudo-aleatório determinístico (para cenários iguais em toda execução).
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}
