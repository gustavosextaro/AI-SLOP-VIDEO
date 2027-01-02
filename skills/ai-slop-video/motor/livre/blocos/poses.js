/* BLOCOS, poses: o corpo diz o sentimento antes do rosto. Cada uma é uma função do tempo, para ninguém ficar duro.
   Misture: pose: ['parado', 'susto', 0.6]. Ajuste por cima: pose: 'aponta', com: { bD: [100, 10, 0, 0] } */
const S = Math.sin;
const P = {
  parado: t => ({ tronco: [S(t * 2.1) * 0.8, 0, S(t * 1.1)], bE: [S(t * 1.7) * 3, 7, 0, 10], bD: [-S(t * 1.6) * 3, 7, 0, 10] }),
  anda: (t, v = 1) => { const a = t * 8.4 * v, s = S(a), c = Math.cos(a); return { tronco: [4, s * 6, 0], cabeca: [-2, -s * 5, 0], bE: [-s * 42, 7, 0, 22 + 12 * s], bD: [s * 42, 7, 0, 22 - 12 * s], pE: [s * 36, 2, Math.max(0, c) * 46], pD: [-s * 36, 2, Math.max(0, -c) * 46] }; },
  corre: (t, v = 1) => { const a = t * 13.5 * v, s = S(a), c = Math.cos(a); return { tronco: [17, s * 11, 0], cabeca: [-12, -s * 9, 0], bE: [-s * 72, 10, 0, 88], bD: [s * 72, 10, 0, 88], pE: [s * 58 + 8, 2, 18 + Math.max(0, c) * 78], pD: [-s * 58 + 8, 2, 18 + Math.max(0, -c) * 78], voo: Math.abs(c) * 0.09 }; },
  aponta: t => ({ tronco: [6, -13, 0], cabeca: [0, 8, 0], bE: [-16, 16, 0, 22], bD: [92 + S(t * 5) * 1.5, -4, 0, 2], pE: [-12, 5, 4], pD: [15, 4, 6] }),
  'aponta-cima': t => ({ tronco: [-9, 0, 4], cabeca: [-20, 0, 0], bD: [158 + S(t * 4) * 2, 10, 0, 4], bE: [-8, 16, 0, 26], pE: [-6, 6, 0], pD: [6, 5, 0] }),
  segura: t => ({ tronco: [S(t * 2) * 1, 0, 0], bE: [44, -9, 24, 62], bD: [44, -9, 24, 62] }),
  mostra: t => ({ tronco: [-5, 0, 0], cabeca: [-4, 0, 4], bE: [96 + S(t * 3) * 2, 4, 0, 8], bD: [96 + S(t * 3) * 2, 4, 0, 8], pD: [10, 4, 5], pE: [-8, 4, 0] }),
  ergue: t => ({ tronco: [-7, 0, 0], cabeca: [-13, 0, 0], bE: [172 + S(t * 3) * 2, 15, 0, 9], bD: [172 - S(t * 3) * 2, 15, 0, 9], pE: [0, 8, 0], pD: [0, 8, 0] }),
  comemora: t => { const q = Math.abs(S(t * 7)); return { tronco: [-6, S(t * 7) * 7, 0], cabeca: [-10, 0, S(t * 7) * 6], bE: [158 + q * 14, 24, 0, 18], bD: [158 + q * 14, 24, 0, 18], pE: [q * 16, 9, q * 40], pD: [q * 7, 9, q * 30], voo: q * 0.24 }; },
  susto: t => ({ tronco: [-15, 0, S(t * 30) * 0.9], cabeca: [-4, 0, S(t * 31)], bE: [62, 48, 0, 88], bD: [62, 48, 0, 88], pE: [-16, 12, 10], pD: [19, 12, 16] }),
  medo: t => ({ tronco: [15, S(t * 34) * 1.2, 0], cabeca: [-6, 0, S(t * 33) * 1.4], bE: [72, -13, 30, 108], bD: [72, -13, 30, 108], pE: [12, -2, 26], pD: [16, -2, 30] }),
  acena: t => ({ tronco: [0, 0, 5], cabeca: [-3, 0, 7], bD: [150, 30 + S(t * 11) * 17, 0, 24], bE: [0, 9, 0, 14] }),
  pensa: t => ({ tronco: [5, 7, 0], cabeca: [7 + S(t * 2) * 2, 0, 9], bD: [50, -11, 28, 118], bE: [32, -16, 42, 74], pE: [-5, 5, 0], pD: [9, 4, 6] }),
  'bracos-cruzados': () => ({ tronco: [-5, 0, 0], cabeca: [-3, 0, 0], bE: [48, -6, 62, 88], bD: [56, -6, 62, 88], pE: [0, 8, 0], pD: [0, 8, 0] }),
  cintura: t => ({ tronco: [-6, 0, S(t * 1.5)], cabeca: [-4, 0, 0], bE: [-18, 47, 58, 82], bD: [-18, 47, 58, 82], pE: [0, 9, 0], pD: [0, 9, 0] }),
  abraca: t => ({ tronco: [7, 0, S(t * 2) * 2], cabeca: [4, 0, 12], bE: [76, 20, 42, 48], bD: [70, 20, 42, 48] }),
  puxa: t => { const q = S(t * 9); return { tronco: [-25 + q * 4, 0, 0], cabeca: [9, 0, q * 3], bE: [84, -6, 8, 12 + q * 9], bD: [84, -6, 8, 12 + q * 9], pE: [36, 5, 18], pD: [6, 5, 26] }; },
  empurra: t => { const q = S(t * 8); return { tronco: [31, 0, 0], cabeca: [-17, 0, q * 2], bE: [72, -2, 0, 18 + q * 7], bD: [72, -2, 0, 18 - q * 7], pE: [-38, 3, 9], pD: [30 + q * 5, 3, 48] }; },
  senta: t => ({ tronco: [4 + S(t * 2), 0, 0], bE: [34, 4, 10, 42], bD: [34, 4, 10, 42], pE: [88, 5, 84], pD: [88, 5, 84], senta: 0.46 }),
  'senta-chao': t => ({ tronco: [13 + S(t * 2), 0, 0], cabeca: [12, 0, 0], bE: [56, 0, 16, 32], bD: [56, 0, 16, 32], pE: [108, 7, 94], pD: [104, 7, 88], senta: 0.14 }),
  ajoelha: t => ({ tronco: [9 + S(t * 2), 0, 0], bE: [30, 6, 8, 40], bD: [30, 6, 8, 40], pE: [82, 4, 88], pD: [-4, 3, 88] }),
  caido: () => ({ deita: -86, cabeca: [0, 22, 0], bE: [10, 62, 0, 12], bD: [26, 48, 0, 30], pE: [8, 11, 16], pD: [2, 14, 4] }),
  chora: t => ({ tronco: [19 + S(t * 9) * 1.6, 0, 0], cabeca: [21, 0, S(t * 9) * 2], bE: [84, -17, 32, 112], bD: [84, -17, 32, 112], pE: [0, 1, 4], pD: [3, 1, 8] }),
  derrota: t => ({ tronco: [23, 0, S(t * 1.4) * 2], cabeca: [27, 0, 0], bE: [17, 2, 0, 3], bD: [17, 2, 0, 3], pE: [4, 2, 8], pD: [8, 2, 14] }),
  carrega: t => ({ tronco: [-10, 0, S(t * 8) * 2], bE: [62, 2, 12, 44], bD: [62, 2, 12, 44], pE: [0, 7, 6], pD: [0, 7, 6] }),
  espia: t => ({ tronco: [27, 9, -9], cabeca: [-17, 7, S(t * 2) * 5], bE: [34, 9, 12, 64], bD: [46, 6, 20, 84], pE: [22, 4, 42], pD: [14, 4, 44] }),
  entrega: () => ({ tronco: [12, 0, 0], cabeca: [-5, 0, 0], bE: [70, -3, 7, 10], bD: [70, -3, 7, 10], pD: [18, 3, 9], pE: [-12, 3, 4] }),
  golpe: () => ({ tronco: [21, 27, 0], cabeca: [-10, -18, 0], bD: [58, 6, 0, 12], bE: [-36, 22, 0, 54], pE: [32, 6, 24], pD: [-28, 6, 9] }),
  prepara: () => ({ tronco: [-15, -25, 0], cabeca: [5, 18, 0], bD: [172, 18, 0, 78], bE: [44, 16, 0, 42], pE: [22, 7, 14], pD: [-14, 7, 14] }),
  palmas: t => { const q = Math.abs(S(t * 13)); return { tronco: [0, S(t * 6) * 4, 0], cabeca: [-6, 0, S(t * 6) * 5], bE: [62, 9 * q, 24, 62], bD: [62, 9 * q, 24, 62] }; },
  cochicha: () => ({ tronco: [11, 14, 9], cabeca: [0, 14, 10], bD: [92, 8, 32, 112], bE: [10, 9, 0, 22] }),
  voa: t => ({ deita: 64, cabeca: [-44, 0, 0], bE: [168, 8, 0, 4], bD: [168, 8, 0, 4], pE: [-7 + S(t * 9) * 6, 4, 9], pD: [-7 - S(t * 9) * 6, 4, 9], voo: 0.9 }),
  cambaleia: t => ({ tronco: [S(t * 3.1) * 11, 0, S(t * 2.3) * 15], cabeca: [S(t * 2.7) * 11, 0, -S(t * 2.3) * 13], bE: [S(t * 3) * 26, 44, 0, 22], bD: [-S(t * 3) * 26, 44, 0, 22], pE: [S(t * 3) * 17, 9, 14], pD: [-S(t * 3) * 17, 9, 14] }),
  manivela: t => { const a = t * 7; return { tronco: [15 + S(a) * 5, -6, 0], cabeca: [9, 0, 0], bD: [62 + S(a) * 23, 4, 0, 44 + Math.cos(a) * 24], bE: [28, 16, 0, 44], pE: [-12, 6, 6], pD: [16, 5, 14] }; },
  maos_cabeca: t => ({ tronco: [-7, 0, S(t * 5) * 3], cabeca: [-5, 0, S(t * 5) * 5], bE: [136, 34, 52, 122], bD: [136, 34, 52, 122], pE: [0, 7, 0], pD: [0, 7, 0] }),
};
P['mãos-na-cabeça'] = P['maos-na-cabeca'] = P.maos_cabeca; delete P.maos_cabeca;
export const POSES = P;
const vazio = { tronco: [0, 0, 0], cabeca: [0, 0, 0], bE: [0, 6, 0, 6], bD: [0, 6, 0, 6], pE: [0, 2, 0], pD: [0, 2, 0], voo: 0, deita: 0, tomba: 0 };
export function pose(q, t, v) {
  const acha = n => { if (typeof n === 'object' && !Array.isArray(n)) return { ...vazio, ...n }; if (!P[n]) throw Error(`pose "${n}" não existe. Há: ${Object.keys(P).join(', ')}`); return { ...vazio, ...P[n](t, v) }; };
  if (!Array.isArray(q)) return acha(q);
  const a = acha(q[0]), b = acha(q[1]), u = q[2], o = {}, m = (x, y) => x + (y - x) * u;
  for (const k of Object.keys(vazio)) o[k] = Array.isArray(vazio[k]) ? vazio[k].map((z, i) => m(a[k][i] ?? z, b[k][i] ?? z)) : m(a[k], b[k]);
  if (a.senta !== undefined || b.senta !== undefined) { if (a.senta !== undefined && b.senta !== undefined) o.senta = m(a.senta, b.senta); else if ((a.senta !== undefined) === u < 0.5) o.senta = a.senta ?? b.senta; }
  return o;
}
