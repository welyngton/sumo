// Geração procedural dos sprites dos rikishi e do gyōji em pixel art.
import { LabelCanvas, material, hex, shade, mix, px, makeCanvas } from './pixel.js';

export const FW = 96, FH = 84, FOOT_X = 48, FOOT_Y = 80;

// Rótulos em ordem de profundidade (maior = mais na frente).
const L = { BARM: 1, BLEG: 2, TORSO: 3, MAWASHI: 4, FLEG: 5, HEAD: 6, HAIR: 7, FARM: 8 };

const BASE = {
  hip: [0, -24], belly: [2, -30], chest: [1, -41], head: [5, -55],
  bLeg: [[-6, -22], [-10, -11], [-11, -2]],
  fLeg: [[6, -22], [10, -11], [11, -2]],
  bArm: [[-6, -46], [-11, -36], [-9, -27]],
  fArm: [[7, -46], [14, -37], [15, -28]],
  open: false, mouth: 'n', rot: 0, headTilt: 0,
};

const P = (o) => ({ ...BASE, ...o });

export const POSES = {
  idle0: P({}),
  idle1: P({ belly: [2, -29], chest: [1, -40], head: [5, -54], bArm: [[-6, -45], [-11, -35], [-9, -26]], fArm: [[7, -45], [14, -36], [15, -27]] }),
  walk0: P({ belly: [3, -30], chest: [3, -41], head: [7, -55], bLeg: [[-6, -22], [-12, -12], [-15, -2]], fLeg: [[6, -22], [12, -12], [14, -2]] }),
  walk1: P({ belly: [3, -30], chest: [3, -41], head: [7, -55], bLeg: [[-6, -22], [-8, -11], [-6, -2]], fLeg: [[6, -22], [14, -12], [17, -4]] }),
  guard: P({ hip: [-2, -21], belly: [1, -27], chest: [3, -37], head: [8, -50],
    bLeg: [[-7, -19], [-15, -10], [-17, -2]], fLeg: [[5, -19], [13, -11], [13, -2]],
    bArm: [[-2, -42], [6, -36], [14, -38]], fArm: [[8, -42], [16, -35], [22, -38]], open: true }),
  shikiri: P({ hip: [-4, -18], belly: [3, -24], chest: [10, -31], head: [20, -38], headTilt: 0.25,
    bLeg: [[-8, -16], [-15, -9], [-12, -2]], fLeg: [[2, -16], [12, -13], [9, -2]],
    bArm: [[6, -35], [12, -21], [16, -4]], fArm: [[12, -35], [20, -21], [24, -4]] }),
  tsup0: P({ belly: [3, -30], chest: [3, -41], head: [7, -55],
    fArm: [[8, -46], [3, -36], [10, -41]], bArm: [[-4, -46], [4, -38], [14, -42]], fLeg: [[6, -22], [12, -11], [14, -2]] }),
  tsup1: P({ belly: [4, -30], chest: [5, -41], head: [10, -54], mouth: 'o', open: true,
    fArm: [[9, -46], [21, -46], [33, -47]], bArm: [[-4, -45], [-6, -36], [0, -31]],
    fLeg: [[7, -22], [14, -11], [17, -2]], bLeg: [[-5, -22], [-11, -11], [-14, -2]] }),
  tsup2: P({ belly: [4, -30], chest: [5, -41], head: [10, -54], mouth: 'o', open: true,
    bArm: [[-2, -46], [12, -46], [31, -46]], fArm: [[9, -46], [7, -36], [13, -33]],
    fLeg: [[7, -22], [14, -11], [17, -2]], bLeg: [[-5, -22], [-11, -11], [-14, -2]] }),
  oshi0: P({ belly: [0, -30], chest: [-1, -41], head: [3, -55],
    fArm: [[6, -46], [10, -38], [14, -44]], bArm: [[-6, -46], [2, -38], [10, -42]], open: true }),
  oshi1: P({ hip: [2, -24], belly: [6, -30], chest: [10, -40], head: [17, -52], mouth: 'o', open: true,
    fArm: [[13, -45], [23, -43], [33, -43]], bArm: [[5, -45], [17, -40], [29, -39]],
    fLeg: [[8, -22], [15, -11], [19, -2]], bLeg: [[-4, -22], [-13, -10], [-19, -2]] }),
  grab0: P({ hip: [-1, -23], belly: [3, -29], chest: [6, -39], head: [12, -52],
    fArm: [[10, -44], [18, -38], [22, -33]], bArm: [[2, -44], [10, -36], [16, -32]],
    bLeg: [[-6, -21], [-13, -11], [-16, -2]] }),
  grab1: P({ hip: [0, -23], belly: [6, -28], chest: [11, -37], head: [19, -47], headTilt: 0.2,
    fArm: [[14, -41], [24, -36], [30, -28]], bArm: [[6, -41], [16, -34], [25, -26]],
    fLeg: [[6, -21], [14, -11], [16, -2]], bLeg: [[-5, -21], [-13, -10], [-18, -2]] }),
  clinch0: P({ hip: [0, -23], belly: [6, -28], chest: [11, -37], head: [18, -48], headTilt: 0.15,
    fArm: [[14, -41], [24, -38], [30, -30]], bArm: [[6, -41], [18, -33], [27, -27]],
    fLeg: [[6, -21], [13, -11], [14, -2]], bLeg: [[-5, -21], [-12, -10], [-16, -2]] }),
  clinch1: P({ hip: [1, -23], belly: [7, -28], chest: [12, -37], head: [19, -48], headTilt: 0.15, mouth: 'o',
    fArm: [[15, -41], [25, -38], [31, -30]], bArm: [[7, -41], [19, -33], [28, -27]],
    fLeg: [[7, -21], [15, -12], [14, -2]], bLeg: [[-4, -21], [-14, -10], [-24, -2]] }),
  throw0: P({ belly: [0, -30], chest: [-2, -41], head: [1, -55], mouth: 'o',
    fArm: [[6, -46], [-3, -40], [-13, -37]], bArm: [[-5, -46], [-15, -40], [-22, -32]],
    fLeg: [[6, -22], [14, -11], [18, -2]], bLeg: [[-6, -22], [-10, -11], [-10, -2]] }),
  throw1: P({ hip: [-2, -22], belly: [-2, -28], chest: [-5, -39], head: [-6, -53], mouth: 'o',
    fArm: [[2, -44], [-8, -34], [-18, -26]], bArm: [[-8, -44], [-18, -34], [-26, -24]],
    fLeg: [[6, -21], [15, -11], [20, -2]], bLeg: [[-6, -21], [-12, -11], [-14, -2]] }),
  hit: P({ belly: [-1, -30], chest: [-4, -41], head: [-6, -54], mouth: 'o', headTilt: -0.25, open: true,
    fArm: [[3, -46], [11, -52], [17, -58]], bArm: [[-9, -46], [-17, -50], [-21, -57]],
    fLeg: [[6, -22], [12, -12], [13, -2]], bLeg: [[-6, -22], [-12, -11], [-15, -2]] }),
  stumble: P({ hip: [2, -23], belly: [7, -27], chest: [12, -35], head: [20, -44], mouth: 'o', headTilt: 0.3, open: true,
    fArm: [[15, -39], [23, -32], [27, -24]], bArm: [[8, -39], [4, -30], [-2, -35]],
    fLeg: [[7, -21], [16, -12], [22, -2]], bLeg: [[-4, -21], [-10, -10], [-16, -2]] }),
  kachi0: P({ hip: [-1, -22], belly: [4, -28], chest: [8, -38], head: [14, -50],
    fArm: [[12, -42], [16, -32], [22, -34]], bArm: [[4, -42], [2, -32], [8, -30]] }),
  kachi1: P({ hip: [1, -25], belly: [4, -31], chest: [7, -43], head: [9, -57], mouth: 'o', headTilt: -0.1,
    fArm: [[10, -48], [20, -44], [22, -60]], bArm: [[0, -47], [-5, -37], [1, -31]],
    fLeg: [[7, -23], [14, -12], [17, -2]] }),
  hataki0: P({ hip: [-4, -24], belly: [-2, -30], chest: [-2, -41], head: [2, -55], open: true,
    fArm: [[6, -46], [14, -54], [22, -59]], bArm: [[-2, -46], [6, -55], [14, -61]],
    fLeg: [[4, -22], [8, -11], [8, -2]], bLeg: [[-8, -22], [-14, -11], [-18, -2]] }),
  hataki1: P({ hip: [-3, -23], belly: [1, -29], chest: [4, -40], head: [9, -53], mouth: 'o', open: true,
    fArm: [[9, -45], [21, -41], [30, -31]], bArm: [[1, -45], [14, -39], [23, -29]],
    fLeg: [[4, -22], [9, -11], [10, -2]], bLeg: [[-8, -22], [-14, -11], [-18, -2]] }),
  dodge: P({ hip: [-3, -24], belly: [-2, -30], chest: [-4, -41], head: [-3, -55], headTilt: -0.15,
    fArm: [[4, -46], [8, -37], [7, -30]], bArm: [[-9, -46], [-14, -37], [-12, -29]],
    fLeg: [[4, -22], [9, -11], [12, -2]], bLeg: [[-8, -22], [-15, -11], [-20, -2]] }),
  shiko0: P({ hip: [-2, -25], belly: [-1, -31], chest: [-2, -42], head: [1, -56],
    bLeg: [[-6, -23], [-6, -12], [-6, -2]], fLeg: [[6, -24], [18, -34], [26, -40]],
    bArm: [[-6, -46], [-12, -36], [-9, -28]], fArm: [[6, -46], [14, -40], [17, -35]] }),
  shiko1: P({ hip: [0, -17], belly: [1, -24], chest: [1, -35], head: [4, -49], mouth: 'o',
    bLeg: [[-6, -16], [-17, -12], [-18, -2]], fLeg: [[6, -16], [17, -12], [18, -2]],
    bArm: [[-6, -40], [-12, -30], [-15, -15]], fArm: [[7, -40], [14, -30], [16, -15]] }),
  salt: P({ head: [5, -55], headTilt: -0.15, open: true,
    fArm: [[7, -46], [19, -51], [28, -58]] }),
  win: P({ mouth: 'o', headTilt: -0.1,
    fArm: [[8, -46], [18, -55], [20, -67]] }),
};
// Quedas: rotação de outras poses.
POSES.fallB1 = { ...POSES.hit, rot: -0.6, ground: true };
POSES.fallB2 = { ...POSES.hit, rot: -1.15, ground: true };
POSES.downB = { ...POSES.hit, rot: -1.5, ground: true, mouth: 'n' };
POSES.fallF1 = { ...POSES.stumble, rot: 0.5, ground: true };
POSES.fallF2 = { ...POSES.stumble, rot: 1.0, ground: true };
POSES.downF = { ...POSES.stumble, rot: 1.45, ground: true };
POSES.flip = { ...POSES.hit, rot: -2.6, ground: true };

export const FRAME_NAMES = Object.keys(POSES);

function rotPt([x, y], c, a) {
  const dx = x - c[0], dy = y - c[1], cs = Math.cos(a), sn = Math.sin(a);
  return [c[0] + dx * cs - dy * sn, c[1] + dx * sn + dy * cs];
}

// Aplica rotação e "encosta no chão" se necessário.
function preparePose(pose) {
  if (!pose.rot) return pose;
  const pivot = pose.hip;
  const R = (p) => rotPt(p, pivot, pose.rot);
  const out = { ...pose };
  for (const k of ['hip', 'belly', 'chest', 'head']) out[k] = R(pose[k]);
  for (const k of ['bLeg', 'fLeg', 'bArm', 'fArm']) out[k] = pose[k].map(R);
  if (pose.ground) {
    let maxY = -Infinity, minX = Infinity, maxX = -Infinity;
    const pts = [out.belly, out.chest, out.head, ...out.bLeg, ...out.fLeg, ...out.bArm, ...out.fArm];
    for (const [x, y] of pts) { maxY = Math.max(maxY, y); minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
    // barriga é grande: usa o raio dela também
    maxY = Math.max(maxY, out.belly[1] + 12, out.head[1] + 6);
    const dy = -maxY - 1, dx = -(minX + maxX) / 2;
    const T = ([x, y]) => [x + dx, y + dy];
    for (const k of ['hip', 'belly', 'chest', 'head']) out[k] = T(out[k]);
    for (const k of ['bLeg', 'fLeg', 'bArm', 'fArm']) out[k] = out[k].map(T);
  }
  return out;
}

function buildMats(body) {
  const skin = hex(body.skin);
  const skinBack = shade(skin, 0.86, -0.3);
  const mw = hex(body.mawashi);
  return {
    [L.BARM]: material(skinBack), [L.BLEG]: material(skinBack),
    [L.TORSO]: material(skin), [L.MAWASHI]: material(mw, { light: body.yokozuna ? '#f2d36b' : undefined }),
    [L.FLEG]: material(skin), [L.HEAD]: material(skin),
    [L.HAIR]: material('#1d1a24', { light: '#3c3a52', dark: '#121018', deep: '#08070c' }),
    [L.FARM]: material(skin),
  };
}

// Desenha uma pose de um personagem dentro de um quadro (ox, oy) do contexto.
export function drawRikishi(ctx, ox, oy, body, poseIn) {
  const pose = preparePose(poseIn);
  const s = body.s, w = body.w;
  const lc = new LabelCanvas(FW, FH);
  const X = (x) => FOOT_X + x * s, Y = (y) => FOOT_Y + y * s;
  const pt = (p) => [X(p[0]), Y(p[1])];
  const lw = s * (0.55 + 0.45 * w); // espessura dos membros
  const tw = s * w; // largura do tronco

  // eixo do corpo (do quadril ao peito)
  const hipS = pt(pose.hip), chestS = pt(pose.chest), bellyS = pt(pose.belly);
  const headS = pt([pose.head[0] + 1, pose.head[1] - 2]);
  let ux = chestS[0] - hipS[0], uy = chestS[1] - hipS[1];
  const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul; // aponta para cima ao longo do corpo
  const vx = -uy, vy = ux; // perpendicular, aponta para "frente" (direita)
  const ang = Math.atan2(ux, -uy); // inclinação do tronco

  const limb = (lab, seg, r) => {
    const isArm = lab === L.BARM || lab === L.FARM;
    const [a, b, c] = seg.map((p, i) => pt(isArm && i === 0 ? [p[0] - 1, p[1] + 3] : p));
    lab === L.BARM || lab === L.FARM
      ? (lc.capsule(a[0], a[1], b[0], b[1], r[0] * lw, r[1] * lw, lab), lc.capsule(b[0], b[1], c[0], c[1], r[1] * lw, r[2] * lw, lab))
      : (lc.capsule(a[0], a[1], b[0], b[1], r[0] * lw, r[1] * lw, lab), lc.capsule(b[0], b[1], c[0], c[1], r[1] * lw, r[2] * lw, lab));
    return c;
  };

  // Braço de trás
  const bh = limb(L.BARM, pose.bArm, [5.6, 4.6, 3.8]);
  lc.circle(bh[0], bh[1], (pose.open ? 3.9 : 3.5) * lw, L.BARM);
  // Perna de trás
  const bf = limb(L.BLEG, pose.bLeg, [7.6, 5.4, 4.2]);
  lc.ellipse(bf[0] + 2 * s * Math.cos(pose.rot || 0), bf[1], 5.6 * s, 2.6 * s, L.BLEG);
  // Tronco: barriga + peito + pescoço
  lc.ellipse(bellyS[0], bellyS[1], 16 * tw, 14 * s * (0.9 + 0.1 * w), L.TORSO);
  lc.ellipse(chestS[0], chestS[1], 13.5 * tw, 10.5 * s, L.TORSO);
  lc.capsule(chestS[0], chestS[1] - 4 * s, headS[0] - 1, headS[1] + 2, 7 * lw, 6 * lw, L.TORSO);
  // Perna da frente
  const ff = limb(L.FLEG, pose.fLeg, [7.8, 5.6, 4.3]);
  lc.ellipse(ff[0] + 2 * s * Math.cos(pose.rot || 0), ff[1], 5.8 * s, 2.6 * s, L.FLEG);
  // Mawashi: faixa ao redor do quadril (inclui o topo das coxas)
  const along = (x, y) => (x + 0.5 - hipS[0]) * ux + (y + 0.5 - hipS[1]) * uy;
  const across = (x, y) => (x + 0.5 - hipS[0]) * vx + (y + 0.5 - hipS[1]) * vy;
  lc.relabel([L.TORSO], (x, y) => { const d = along(x, y); return d > -4.5 * s && d < 4 * s; }, L.MAWASHI);
  lc.relabel([L.BLEG, L.FLEG], (x, y) => { const d = along(x, y); return d > -7.5 * s && d < 4 * s && across(x, y) > -14 * s; }, L.MAWASHI);
  // Cabeça
  const hr = 7.8 * s;
  lc.circle(headS[0], headS[1], hr, L.HEAD);
  // Cabelo (em coordenadas locais da cabeça, que gira com o corpo)
  const hang = ang * 0.5 + (pose.rot || 0) * 0.5 + (pose.headTilt || 0);
  const hcos = Math.cos(hang), hsin = Math.sin(hang);
  const toLocal = (x, y) => { const dx = x + 0.5 - headS[0], dy = y + 0.5 - headS[1]; return [dx * hcos + dy * hsin, -dx * hsin + dy * hcos]; };
  const toWorld = (lx, ly) => [headS[0] + lx * hcos - ly * hsin, headS[1] + lx * hsin + ly * hcos];
  lc.relabel([L.HEAD], (x, y) => { const [lx, ly] = toLocal(x, y); return (ly < -0.42 * hr && lx < 0.5 * hr) || (lx < -0.5 * hr && ly < 0.5 * hr) || (ly < -0.1 * hr && lx < -0.15 * hr); }, L.HAIR);
  if (body.hair === 'oicho') {
    const [kx, ky] = toWorld(-0.05 * hr, -hr - 1.2 * s);
    // leque de ginkgo
    const fan = [[-0.85 * hr, -hr - 1.5 * s], [0.75 * hr, -hr - 2.8 * s], [0.55 * hr, -hr + 0.2 * s], [-0.6 * hr, -hr + 0.6 * s]].map(([a, b]) => toWorld(a, b));
    lc.poly(fan, L.HAIR);
    lc.circle(kx, ky + 1, 1.6 * s, L.HAIR);
  } else {
    const a = toWorld(-0.45 * hr, -hr + 0.5), b = toWorld(0.35 * hr, -hr - 2.4 * s);
    lc.capsule(a[0], a[1], b[0], b[1], 1.8 * s, 1.5 * s, L.HAIR);
  }
  // Braço da frente
  const fh = limb(L.FARM, pose.fArm, [5.8, 4.8, 4]);
  lc.circle(fh[0], fh[1], (pose.open ? 4.1 : 3.7) * lw, L.FARM);

  // Tons manuais: brilho na barriga e no peito, sombra sob o peito
  lc.toneEllipse(bellyS[0] + 3 * tw, bellyS[1] - 2 * s, 7 * tw, 6 * s, L.TORSO, 1);
  lc.toneEllipse(chestS[0] + 2 * tw, chestS[1] - 3 * s, 6 * tw, 4 * s, L.TORSO, 1);
  lc.toneEllipse(headS[0] + 1.5, headS[1] - 2, 3.5 * s, 3 * s, L.HEAD, 1);

  const mats = buildMats(body);
  lc.paint(ctx, ox, oy, mats);

  // ---- Detalhes desenhados por cima ----
  const O = (p) => [ox + p[0], oy + p[1]];
  const skin = hex(body.skin);
  const dark = [40, 22, 24];
  // linha do peito
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const x = chestS[0] + (2 + t * 9) * tw, y = chestS[1] + (7.5 - t * 1.8) * s;
    const xi = Math.round(x), yi = Math.round(y);
    const l = lc.get(xi, yi);
    if (l === L.TORSO) px(ctx, ox + xi, oy + yi, shade(skin, 0.68, -0.5));
  }
  // umbigo
  { const xi = Math.round(bellyS[0] + 9 * tw), yi = Math.round(bellyS[1] + 3 * s); if (lc.get(xi, yi) === L.TORSO) px(ctx, ox + xi, oy + yi, shade(skin, 0.55, -0.5)); }
  // sagari (cordões na frente do mawashi)
  const mwd = shade(hex(body.mawashi), body.yokozuna ? 0.9 : 0.6);
  for (let k = 0; k < 4; k++) {
    const bx = hipS[0] + vx * (5 + k * 2.6) * s - ux * 5 * s, by = hipS[1] + vy * (5 + k * 2.6) * s - uy * 5 * s;
    for (let j = 0; j < Math.round(7 * s); j++) {
      const x = Math.round(bx), y = Math.round(by + j);
      if (lc.get(x, y)) px(ctx, ox + x, oy + y, k % 2 ? mwd : shade(mwd, 0.8));
    }
  }
  // listra brilhante do mawashi
  if (body.yokozuna) {
    for (let t = -12; t <= 14; t++) {
      const x = Math.round(hipS[0] + vx * t * s), y = Math.round(hipS[1] + vy * t * s);
      if (lc.get(x, y) === L.MAWASHI) px(ctx, ox + x, oy + y, [250, 230, 150]);
    }
  }
  // Rosto
  const W = (lx, ly) => O(toWorld(lx, ly)).map(Math.round);
  const eye = W(0.42 * hr, -0.05 * hr);
  px(ctx, eye[0], eye[1], dark, 1, 2);
  const brow = W(0.25 * hr, -0.38 * hr);
  px(ctx, brow[0], brow[1], [30, 24, 34], Math.max(2, Math.round(3 * s)), 1);
  const cheek = W(0.6 * hr, 0.32 * hr);
  px(ctx, cheek[0], cheek[1], mix(skin, [220, 90, 90], 0.45));
  const mouth = W(0.72 * hr, 0.52 * hr);
  if (pose.mouth === 'o') px(ctx, mouth[0] - 1, mouth[1], [110, 30, 34], 2, 2);
  else px(ctx, mouth[0] - 1, mouth[1], shade(skin, 0.55), 2, 1);
  const ear = W(-0.12 * hr, 0.05 * hr);
  px(ctx, ear[0], ear[1], shade(skin, 0.75), 2, 2);
  px(ctx, ear[0], ear[1], shade(skin, 1.1), 1, 1);
}

export function buildRikishiSheet(body) {
  const n = FRAME_NAMES.length;
  const { canvas, ctx } = makeCanvas(FW * n, FH);
  FRAME_NAMES.forEach((name, i) => drawRikishi(ctx, i * FW, 0, body, POSES[name]));
  return canvas;
}

// Retrato (rosto) a partir da pose parada.
export function buildPortrait(sheetCanvas, body, size = 30) {
  const { canvas, ctx } = makeCanvas(size, size);
  const hx = FOOT_X + (POSES.idle0.head[0] + 1) * body.s, hy = FOOT_Y + (POSES.idle0.head[1] - 2) * body.s;
  const sx = Math.round(hx - size / 2 + 1), sy = Math.round(hy - size / 2 + 2);
  ctx.drawImage(sheetCanvas, sx, sy, size, size, 0, 0, size, size);
  return canvas;
}

// ---------------- Gyōji (árbitro) ----------------
export const GW = 48, GH = 66;
const G = { BSLEEVE: 1, HAKAMA: 2, ROBE: 3, HEAD: 4, HAT: 5, FSLEEVE: 6, FAN: 7, FARM: 8 };

function drawGyoji(ctx, ox, oy, pose) {
  const lc = new LabelCanvas(GW, GH);
  const fx = 22, fy = 64;
  const X = (x) => fx + x, Y = (y) => fy + y;
  // manga de trás
  lc.poly([[X(-5), Y(-40)], [X(-12), Y(-37)], [X(-12), Y(-24)], [X(-4), Y(-27)]], G.BSLEEVE);
  // hakama (calça larga)
  lc.poly([[X(-7), Y(-27)], [X(7), Y(-27)], [X(11), Y(0)], [X(-11), Y(0)]], G.HAKAMA);
  // corpo
  lc.poly([[X(-7), Y(-43)], [X(7), Y(-43)], [X(8), Y(-25)], [X(-8), Y(-25)]], G.ROBE);
  // cabeça e chapéu eboshi
  lc.circle(X(1.5), Y(-48), 5.3, G.HEAD);
  lc.poly([[X(-4), Y(-51)], [X(5), Y(-52)], [X(3), Y(-63)], [X(-3), Y(-61)]], G.HAT);
  // manga e braço da frente conforme a pose
  let fan;
  if (pose === 'up') {
    lc.poly([[X(3), Y(-42)], [X(9), Y(-46)], [X(13), Y(-56)], [X(7), Y(-56)], [X(2), Y(-36)]], G.FSLEEVE);
    fan = [X(11), Y(-60)];
  } else if (pose === 'point') {
    lc.poly([[X(2), Y(-42)], [X(15), Y(-42)], [X(16), Y(-35)], [X(4), Y(-32)]], G.FSLEEVE);
    fan = [X(20), Y(-41)];
  } else {
    lc.poly([[X(2), Y(-41)], [X(10), Y(-38)], [X(10), Y(-26)], [X(2), Y(-28)]], G.FSLEEVE);
    fan = [X(12), Y(-35)];
  }
  lc.ellipse(fan[0], fan[1], 4.3, 5, G.FAN);
  const mats = {
    [G.BSLEEVE]: material('#4a2f73'), [G.HAKAMA]: material('#3e2a66'), [G.ROBE]: material('#6a45a0'),
    [G.HEAD]: material('#e6b48e'), [G.HAT]: material('#1b1b22', { light: '#3a3a48' }), [G.FSLEEVE]: material('#6a45a0'),
    [G.FAN]: material('#2a1c14', { light: '#d8b04a', dark: '#140c08' }),
  };
  lc.paint(ctx, ox, oy, mats);
  // detalhes dourados (padrões no quimono) e pompons kikutoji
  const gold = [232, 196, 96];
  [[-4, -38], [3, -33], [-2, -30], [5, -40], [-8, -16], [6, -12], [0, -6], [-5, -8]].forEach(([x, y]) => px(ctx, ox + X(x), oy + Y(y), gold));
  [[-6, -42], [6, -42]].forEach(([x, y]) => px(ctx, ox + X(x), oy + Y(y), [210, 60, 60], 2, 2));
  // olho
  px(ctx, ox + X(4), oy + Y(-49), [40, 22, 24], 1, 2);
  // emblema no leque
  px(ctx, ox + Math.round(fan[0]) - 1, oy + Math.round(fan[1]) - 1, [240, 210, 110], 2, 2);
}

export function buildGyojiSheet() {
  const poses = ['idle', 'up', 'point'];
  const { canvas, ctx } = makeCanvas(GW * poses.length, GH);
  poses.forEach((p, i) => drawGyoji(ctx, i * GW, 0, p));
  return { canvas, poses };
}
