// Cenário: o kokugikan (arena de sumô) em pixel art, gerado no canvas.
import { hex, shade, mix, rng, makeCanvas } from './pixel.js';

export const BG_W = 480, BG_H = 270;
export const RING = { cx: 240, cy: 209, rx: 165, ry: 6, top: 203, edge: 215 };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function rect(ctx, x, y, w, h, c) { ctx.fillStyle = typeof c === 'string' ? c : `rgb(${c[0]},${c[1]},${c[2]})`; ctx.fillRect(x | 0, y | 0, w | 0, h | 0); }

// Gradiente vertical com pontilhado (dither) ordenado.
function ditherGradient(ctx, x, y, w, h, c1, c2, steps = 6) {
  const a = hex(c1), b = hex(c2);
  const img = ctx.getImageData(x, y, w, h), d = img.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const t = j / (h - 1) * steps;
    const lo = Math.floor(t), frac = t - lo;
    const th = BAYER[(j % 4) * 4 + (i % 4)] / 16;
    const k = Math.min(steps, lo + (frac > th ? 1 : 0)) / steps;
    const c = mix(a, b, k), o = (j * w + i) * 4;
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  }
  ctx.putImageData(img, x, y);
}

function drawCrowd(ctx, R, cheer = null) {
  // fileiras do fundo para a frente (as de cima ficam mais escuras)
  const rows = [
    { y: 74, sp: 5, h: 1, dim: 0.35 }, { y: 84, sp: 5, h: 1, dim: 0.4 }, { y: 94, sp: 6, h: 1, dim: 0.45 },
    { y: 106, sp: 6, h: 2, dim: 0.55 }, { y: 120, sp: 7, h: 2, dim: 0.62 }, { y: 136, sp: 7, h: 2, dim: 0.7 },
    { y: 153, sp: 8, h: 3, dim: 0.78 }, { y: 171, sp: 8, h: 3, dim: 0.85 }, { y: 189, sp: 9, h: 3, dim: 0.9 },
  ];
  const clothes = ['#7a2e2e', '#2e4a7a', '#3c6b45', '#7a6a2e', '#5a2e7a', '#c8c0b0', '#2a2a2a', '#8a4a2a', '#4a6a8a', '#a03a5a'];
  const hair = ['#141018', '#1e1a20', '#3a3238', '#6a6470', '#2a1e18'];
  const skins = ['#e0b090', '#d09a78', '#f0c8a8', '#c08a68'];
  rows.forEach((r0, ri) => {
    const r = { ...r0, dim: r0.dim * 0.72 };
    const sz = 2 + r.h; // tamanho da cabeça
    // grade das caixas masu (madeira)
    if (!cheer) {
      rect(ctx, 0, r.y + sz + 2, BG_W, 1, shade(hex('#5a3a22'), r.dim));
      for (let x = (ri * 7) % 30; x < BG_W; x += 30) rect(ctx, x, r.y - 2, 1, sz + 5, shade(hex('#4a2e1a'), r.dim * 0.9));
    }
    for (let x = 2 + (ri % 2) * 3; x < BG_W - 2; x += r.sp) {
      if (R() < 0.08) continue;
      const jx = x + Math.floor(R() * 2), jy = r.y + Math.floor(R() * 2);
      const body = shade(hex(clothes[Math.floor(R() * clothes.length)]), r.dim);
      const skin = shade(hex(skins[Math.floor(R() * skins.length)]), r.dim);
      const hc = shade(hex(hair[Math.floor(R() * hair.length)]), r.dim);
      const roll = R();
      if (cheer) {
        // só os braços levantados (sobreposição animada)
        if (roll < cheer) {
          rect(ctx, jx - 1, jy - sz - 1, 1, sz + 1, skin);
          rect(ctx, jx + sz, jy - sz - 1, 1, sz + 1, skin);
          if (R() < 0.3) rect(ctx, jx - 2, jy - sz - 3, sz + 4, 2, shade(hex(clothes[Math.floor(R() * clothes.length)]), r.dim * 1.2));
        }
        continue;
      }
      rect(ctx, jx - 1, jy + sz, sz + 2, sz + 1, body);
      rect(ctx, jx, jy, sz, sz, skin);
      rect(ctx, jx, jy, sz, Math.max(1, sz >> 1), hc);
    }
  });
}

export function buildArena() {
  const { canvas, ctx } = makeCanvas(BG_W, BG_H);
  const R = rng(7);
  // Salão escuro
  ditherGradient(ctx, 0, 0, BG_W, 120, '#0b0812', '#2a1a22', 7);
  ditherGradient(ctx, 0, 120, BG_W, 100, '#2a1a22', '#3a2420', 5);
  // vigas e luzes do teto
  for (let x = 12; x < BG_W; x += 40) { rect(ctx, x, 0, 2, 50, '#1a121c'); }
  for (let x = 30; x < BG_W; x += 60) { rect(ctx, x, 3, 4, 2, '#fff2c0'); rect(ctx, x - 1, 5, 6, 1, '#8a7a50'); }
  // Bandeiras nobori nas laterais
  const flags = [['#c83a3a', '#f2e6c8'], ['#2a5aa8', '#f2e6c8'], ['#e8c040', '#3a1a10'], ['#2a8a5a', '#f2e6c8']];
  flags.forEach(([bg, fg], i) => {
    for (const side of [0, 1]) {
      const x = side ? BG_W - 22 - i * 16 : 8 + i * 16, y = 36 + (i % 2) * 6;
      rect(ctx, x - 1, y - 2, 12, 2, '#6a4a2a');
      rect(ctx, x, y, 10, 32, shade(hex(bg), 0.65));
      rect(ctx, x, y, 10, 1, shade(hex(bg), 0.85));
      for (let k = 0; k < 4; k++) rect(ctx, x + 3 + (k % 2), y + 4 + k * 7, 4 - (k % 2), 4, shade(hex(fg), 0.7));
    }
  });
  // Plateia
  drawCrowd(ctx, R);
  // Telhado suspenso tsuriyane
  const roofY = 8;
  ctx.fillStyle = '#2b2a26';
  ctx.beginPath(); ctx.moveTo(56, roofY + 18); ctx.lineTo(96, roofY); ctx.lineTo(384, roofY); ctx.lineTo(424, roofY + 18); ctx.closePath(); ctx.fill();
  rect(ctx, 96, roofY, 288, 2, '#4a463c');
  rect(ctx, 56, roofY + 18, 368, 3, '#16140f');
  // detalhes do telhado
  for (let x = 100; x < 384; x += 6) rect(ctx, x, roofY + 3, 1, 14, '#22211d');
  rect(ctx, 225, roofY - 6, 30, 6, '#3a372e'); rect(ctx, 228, roofY - 8, 24, 2, '#c8a040');
  // Cortina roxa mizuhiki-maku
  rect(ctx, 60, roofY + 21, 360, 9, '#4a2a6a');
  for (let x = 60; x < 420; x += 30) { rect(ctx, x, roofY + 21, 30, 1, '#6a4a8a'); rect(ctx, x + 12, roofY + 23, 6, 5, '#d8d0e0'); rect(ctx, x + 14, roofY + 24, 2, 3, '#4a2a6a'); }
  for (let x = 60; x < 420; x += 10) rect(ctx, x, roofY + 30, 6, 2, '#3a1a5a');
  // Borlas (fusa) nas quatro cores
  const tassel = (x, c, sz) => {
    const col = hex(c);
    rect(ctx, x, roofY + 21, 1, 10 + sz, shade(col, 0.7));
    rect(ctx, x - 2, roofY + 30 + sz, 5, 3, shade(col, 1.1));
    for (let k = 0; k < 4 + sz; k++) rect(ctx, x - 3, roofY + 33 + sz + k * 3, 7, 3, k % 2 ? col : shade(col, 0.8));
    rect(ctx, x - 3, roofY + 45 + sz * 4, 7, 2, shade(col, 0.6));
  };
  tassel(92, '#5a5a5a', 0); tassel(388, '#e8e4dc', 0); // fundo: preta e branca
  tassel(62, '#2e7a5a', 2); tassel(418, '#c83030', 2); // frente: verde e vermelha
  // Dohyō (plataforma de argila)
  ctx.fillStyle = '#8a5a3a';
  ctx.beginPath(); ctx.moveTo(30, 215); ctx.lineTo(450, 215); ctx.lineTo(472, 246); ctx.lineTo(8, 246); ctx.closePath(); ctx.fill();
  // textura da lateral
  for (let y = 216; y < 246; y++) {
    const t = (y - 216) / 30, x0 = 30 - 22 * t, x1 = 450 + 22 * t;
    for (let x = Math.ceil(x0); x < x1; x++) {
      const n = R();
      if (n < 0.08) rect(ctx, x, y, 1, 1, '#6e4630');
      else if (n > 0.96) rect(ctx, x, y, 1, 1, '#a8744e');
    }
    if (y % 6 === 0) rect(ctx, x0, y, x1 - x0, 1, '#7a4e32');
  }
  rect(ctx, 30, 215, 420, 2, '#b08058');
  // degraus na frente
  for (let k = 0; k < 3; k++) rect(ctx, 228 - k * 2, 222 + k * 8, 24 + k * 4, 3, '#a87a52');
  // topo arenoso
  ditherGradient(ctx, 30, 198, 420, 17, '#b8a078', '#d8c49a', 4);
  for (let i = 0; i < 400; i++) { const x = 32 + R() * 416, y = 199 + R() * 15; rect(ctx, x, y, 1, 1, R() < 0.5 ? '#e6d6b0' : '#c0a87e'); }
  // borda do topo
  rect(ctx, 30, 198, 420, 1, '#9a8460');
  // Tawara: o círculo de fardos de palha em perspectiva
  const { cx, cy, rx, ry } = RING;
  for (let a = 0; a < Math.PI * 2; a += 0.012) {
    const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    const front = Math.sin(a) > 0;
    const seg = Math.floor(a / 0.19) % 2;
    const c = front ? (seg ? '#d6c07a' : '#bfa560') : (seg ? '#a8925a' : '#94804e');
    rect(ctx, x, y - (front ? 2 : 1), 2, front ? 3 : 2, c);
  }
  // fardos laterais (tokudawara) bem visíveis nas bordas
  for (const ex of [cx - rx, cx + rx]) { rect(ctx, ex - 2, cy - 4, 5, 7, '#cdb56e'); rect(ctx, ex - 2, cy + 2, 5, 1, '#8a7444'); rect(ctx, ex - 1, cy - 4, 3, 1, '#e8d898'); }
  // shikiri-sen (linhas brancas)
  for (const lx of [cx - 20, cx + 20]) { rect(ctx, lx, cy - 4, 1, 8, '#f4f0e6'); rect(ctx, lx + 1, cy - 3, 1, 7, '#dcd6c8'); }
  // balde de água (chikara-mizu) e cesto de sal nos cantos
  rect(ctx, 36, 191, 8, 8, '#6a4022'); rect(ctx, 36, 191, 8, 1, '#8a5a32'); rect(ctx, 37, 192, 6, 1, '#3a6a9a');
  rect(ctx, 436, 192, 9, 7, '#c8b48a'); rect(ctx, 436, 191, 9, 2, '#f4f0ea');
  // Chão e juízes (shimpan)
  ditherGradient(ctx, 0, 246, BG_W, 24, '#2a1a14', '#140c0a', 3);
  const shimpan = (x) => {
    rect(ctx, x - 6, 234, 13, 12, '#141218'); rect(ctx, x - 7, 240, 15, 6, '#0e0c10');
    rect(ctx, x - 3, 228, 7, 7, '#c89a78'); rect(ctx, x - 3, 228, 7, 3, '#2a2a30');
    rect(ctx, x - 1, 236, 3, 5, '#e8e4dc');
  };
  shimpan(16); shimpan(464);
  // silhuetas da primeira fila
  for (let x = 0; x < BG_W; x += 11) { const h = 6 + Math.floor(R() * 4); rect(ctx, x, 270 - h, 9, h, '#07050a'); rect(ctx, x + 2, 270 - h - 4, 5, 5, '#07050a'); }
  // Iluminação: escurece as bordas com pontilhado
  const img = ctx.getImageData(0, 0, BG_W, BG_H), d = img.data;
  for (let y = 0; y < BG_H; y++) for (let x = 0; x < BG_W; x++) {
    const dx = (x - 240) / 260, dy = (y - 170) / 170;
    const dist = Math.sqrt(dx * dx + dy * dy);
    let f = 1;
    const th = BAYER[(y % 4) * 4 + (x % 4)] / 16;
    if (dist > 0.75) f = 0.82 + (dist - 0.75 > th * 0.4 ? -0.12 : 0);
    if (dist < 0.5 && y > 150 && y < 216) f = 1.08 + (0.5 - dist > th * 0.5 ? 0.06 : 0);
    const o = (y * BG_W + x) * 4;
    d[o] = Math.min(255, d[o] * f); d[o + 1] = Math.min(255, d[o + 1] * f); d[o + 2] = Math.min(255, d[o + 2] * f);
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// Duas camadas de torcida animada (braços levantados).
export function buildCheer() {
  const frames = [];
  for (let i = 0; i < 2; i++) {
    const { canvas, ctx } = makeCanvas(BG_W, BG_H);
    drawCrowd(ctx, rng(100 + i * 31), 0.45);
    frames.push(canvas);
  }
  return frames;
}

// Pequenas texturas de efeitos.
export function buildFx() {
  const out = {};
  {
    const { canvas, ctx } = makeCanvas(11, 11);
    const c = ['#fffbe0', '#ffe066', '#ff9a2a'];
    rect(ctx, 5, 0, 1, 11, c[1]); rect(ctx, 0, 5, 11, 1, c[1]);
    rect(ctx, 4, 2, 3, 7, c[0]); rect(ctx, 2, 4, 7, 3, c[0]);
    rect(ctx, 2, 2, 1, 1, c[2]); rect(ctx, 8, 2, 1, 1, c[2]); rect(ctx, 2, 8, 1, 1, c[2]); rect(ctx, 8, 8, 1, 1, c[2]);
    out.spark = canvas;
  }
  {
    const { canvas, ctx } = makeCanvas(8, 8);
    rect(ctx, 2, 0, 4, 8, '#d8c49a'); rect(ctx, 0, 2, 8, 4, '#d8c49a'); rect(ctx, 1, 1, 6, 6, '#e8d8b4'); rect(ctx, 2, 2, 2, 2, '#f6ecd4');
    out.dust = canvas;
  }
  {
    const { canvas, ctx } = makeCanvas(2, 2);
    rect(ctx, 0, 0, 2, 2, '#ffffff');
    out.salt = canvas;
  }
  {
    const { canvas, ctx } = makeCanvas(3, 4);
    rect(ctx, 1, 0, 1, 1, '#cfeaff'); rect(ctx, 0, 1, 3, 2, '#9fd0ff'); rect(ctx, 1, 3, 1, 1, '#6fa8e0');
    out.sweat = canvas;
  }
  {
    const { canvas, ctx } = makeCanvas(10, 6);
    rect(ctx, 0, 1, 10, 4, '#7a3a8a'); rect(ctx, 1, 0, 8, 6, '#7a3a8a'); rect(ctx, 1, 1, 8, 1, '#a060b0'); rect(ctx, 4, 2, 2, 2, '#e8c040');
    out.zabuton = canvas;
  }
  {
    const { canvas, ctx } = makeCanvas(4, 4);
    rect(ctx, 0, 0, 4, 4, '#ffd34a'); rect(ctx, 1, 1, 2, 2, '#fff2b0');
    out.confetti = canvas;
  }
  {
    // envelope de kenshō
    const { canvas, ctx } = makeCanvas(6, 9);
    rect(ctx, 0, 0, 6, 9, '#f4f0e6'); rect(ctx, 0, 0, 6, 1, '#c83a3a'); rect(ctx, 2, 3, 2, 4, '#3a2a2a');
    out.kensho = canvas;
  }
  {
    // Taça do imperador
    const { canvas, ctx } = makeCanvas(32, 40);
    const g = ['#7a5a12', '#c8a032', '#f2d36b', '#fff2b0'];
    rect(ctx, 4, 2, 24, 4, g[1]); rect(ctx, 6, 6, 20, 12, g[1]); rect(ctx, 8, 18, 16, 3, g[0]); rect(ctx, 13, 21, 6, 8, g[1]);
    rect(ctx, 9, 29, 14, 3, g[1]); rect(ctx, 6, 32, 20, 6, '#3a2418'); rect(ctx, 6, 32, 20, 1, '#6a4a2a');
    rect(ctx, 0, 6, 6, 2, g[1]); rect(ctx, 0, 6, 2, 8, g[1]); rect(ctx, 26, 6, 6, 2, g[1]); rect(ctx, 30, 6, 2, 8, g[1]);
    rect(ctx, 8, 7, 3, 9, g[2]); rect(ctx, 9, 8, 1, 6, g[3]); rect(ctx, 5, 2, 22, 1, g[3]);
    out.cup = canvas;
  }
  return out;
}
