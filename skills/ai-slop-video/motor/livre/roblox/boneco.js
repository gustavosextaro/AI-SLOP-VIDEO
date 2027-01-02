/* ESTILO ROBLOX, o boneco dentro das histórias em blocos: as mesmas poses, expressões e pontos que a cena já usa, num corpo que não dobra.
   Cotovelo e joelho de uma pose viram a direção do membro inteiro. */
import * as THREE from 'three';
import { montar, EMOCOES } from './elenco.js';
import { CARAS, V, G } from './boneco-bloco.js';
import { MEDIDAS, ESCALA } from './medidas.js';
import { POSES as BASE, pose as poseBase } from '../blocos/poses.js';
const S = Math.sin, limita = (v, a, b) => Math.min(b, Math.max(a, v));
/* poses que, sem cotovelo nem joelho, pedem outro gesto. Braço: [frente, abre, gira]; perna: [frente, abre] */
const RETAS = {
  senta: t => ({ tronco: [1 + S(t * 2), 0, 0], bE: [38, 3, 0], bD: [38, 3, 0], pE: [90, 3], pD: [90, 3], senta: 0.69 }), 'senta-chao': t => ({ tronco: [4 + S(t * 2), 0, 0], cabeca: [8, 0, 0], bE: [30, 8, 0], bD: [30, 8, 0], pE: [90, 9], pD: [90, 9], senta: 0.16 }),
  'bracos-cruzados': () => ({ tronco: [-4, 0, 0], cabeca: [-4, 0, 0], bE: [72, -4, 34], bD: [56, -4, 34], pE: [0, 5], pD: [0, 5] }), cintura: t => ({ tronco: [-4, 0, S(t * 1.5)], cabeca: [-4, 0, 0], bE: [-10, 24, 0], bD: [-10, 24, 0], pE: [0, 7], pD: [0, 7] }),
  pensa: t => ({ tronco: [3, 6, 0], cabeca: [6 + S(t * 2) * 2, 0, 8], bD: [122, -2, 24], bE: [14, 2, 0], pE: [-3, 4], pD: [5, 3] }), medo: t => ({ tronco: [9, S(t * 34) * 1.1, 0], cabeca: [-4, 0, S(t * 33) * 1.4], bE: [104, 0, 15], bD: [104, 0, 15], pE: [4, 0], pD: [-4, 0] }),
  susto: t => ({ tronco: [-10, 0, S(t * 30) * 0.9], cabeca: [-4, 0, S(t * 31)], bE: [126, 30, 0], bD: [126, 30, 0], pE: [-9, 8], pD: [10, 8] }), chora: t => ({ tronco: [13 + S(t * 9) * 1.6, 0, 0], cabeca: [16, 0, S(t * 9) * 2], bE: [128, 0, 20], bD: [128, 0, 20] }),
  'maos-na-cabeca': t => ({ tronco: [-5, 0, S(t * 5) * 3], cabeca: [-5, 0, S(t * 5) * 5], bE: [166, -7, 0], bD: [166, -7, 0], pE: [0, 6], pD: [0, 6] }), cochicha: () => ({ tronco: [8, 12, 8], cabeca: [0, 14, 10], bD: [128, 0, 26], bE: [6, 7, 0] }),
  segura: t => ({ tronco: [S(t * 2), 0, 0], bE: [76, 0, 12], bD: [76, 0, 12] }), abraca: t => ({ tronco: [5, 0, S(t * 2) * 2], cabeca: [4, 0, 10], bE: [88, 0, 26], bD: [80, 0, 26] }), carrega: t => ({ tronco: [-7, 0, S(t * 8) * 2], bE: [84, 0, 8], bD: [84, 0, 8], pE: [0, 5], pD: [0, 5] }),
  palmas: t => { const q = Math.abs(S(t * 13)); return { tronco: [0, S(t * 6) * 4, 0], cabeca: [-6, 0, S(t * 6) * 5], bE: [84, 0, 30 - 24 * q], bD: [84, 0, 30 - 24 * q] }; }, mostra: t => ({ tronco: [-4, 0, 0], cabeca: [-4, 0, 4], bE: [84 + S(t * 3) * 2, 3, 0], bD: [84 + S(t * 3) * 2, 3, 0], pD: [6, 3], pE: [-5, 3] }),
  ajoelha: t => ({ tronco: [6 + S(t * 2), 0, 0], bE: [24, 5, 0], bD: [24, 5, 0], pE: [66, 3], pD: [-52, 3] }), espia: t => ({ tronco: [18, 9, -9], cabeca: [-13, 7, S(t * 2) * 5], bE: [40, 6, 0], bD: [70, 4, 6], pE: [14, 3], pD: [-10, 3] }), corre: (t, v = 1) => { const a = t * 13.5 * v, s = S(a), c = Math.cos(a); return { tronco: [13, s * 9, 0], cabeca: [-10, -s * 8, 0], bE: [-s * 78, 8, 0], bD: [s * 78, 8, 0], pE: [s * 56, 2], pD: [-s * 56, 2], voo: Math.abs(c) * 0.09 }; },
  derrota: t => ({ tronco: [15, 0, S(t * 1.4) * 2], cabeca: [25, 0, 0], bE: [16, 1, 0], bD: [16, 1, 0], pE: [2, 2], pD: [4, 2] }),
};
export const POSES = Object.fromEntries(Object.entries(BASE).map(([k, f]) => [k, RETAS[k.normalize('NFD').replace(/[\u0300-\u036f]/g, '')] || f]));
export function pose(q, t, v) { const troca = n => (typeof n === 'string' && POSES[n] && POSES[n] !== BASE[n] ? POSES[n](t, v) : n); return Array.isArray(q) ? poseBase([troca(q[0]), troca(q[1]), q[2]], t, v) : poseBase(troca(q), t, v); }
export const EXPRESSOES = Object.fromEntries(Object.keys(EMOCOES).map(k => [k, CARAS[EMOCOES[k]]]));
/* forma da boca na fala: uma das bocas do rosto chapado. Nulo deixa a da emoção */
const TRISTES = new Set(['triste', 'choro', 'medo', 'serio', 'raiva', 'desconfia', 'nojo', 'susto', 'grita', 'maldade']), ABERTA = { riso: [0.7, 0.64], grito: [0.85, 0.42] };
const bocaDe = (letra, emo) => (!letra || letra === 'X' || letra === 'M' || letra === 'F' ? null : letra === 'O' || letra === 'U' || TRISTES.has(emo) ? 'grito' : 'riso');
const IDENTICA = new THREE.Vector3(1, 1, 1);
export function criarBoneco(mats, f, o = {}) {
  const X = montar(f, o), { T, B: Bm, P: Pm, H, j, tronco, cabeca, corpo, grupo, forma } = X; grupo.userData.tipo = 'gente'; grupo.scale.setScalar(ESCALA); grupo.name = f.nome || '';
  const B = {}, P = {}; for (const n of ['E', 'D']) { const k = j[n], jo = new THREE.Group(); jo.position.y = -Pm.L / 2; k.perna.a.add(jo); B[n] = { om: k.om, cot: k.braco.a, mao: k.mao, l: k.s }; P[n] = { qd: k.qd, jo, l: k.s }; }
  grupo.traverse(m => { if (m.isMesh && m.material.transparent) m.material.userData.semSombra = true; });
  const ossos = [corpo, tronco, cabeca, X.centro, ...['E', 'D'].flatMap(n => [j[n].om, j[n].braco.a, j[n].mao, j[n].qd, j[n].perna.a, j[n].pe])], retrato = [], fechados = [X.centro, ...['E', 'D'].flatMap(n => [j[n].braco.a, j[n].perna.a])]; let pecas = 0; grupo.updateMatrixWorld(true);
  grupo.traverse(m => { if (m.isMesh) retrato.push([m, m.geometry, m.material, m.parent, m.position.clone(), m.quaternion.clone(), m.material.color?.getHex(), m.material.roughness, m.material.map]); });
  const limb = (a, [fr = 0, ab = 0, gi = 0, dobra = 0], s, sentido) => { const th = Math.atan2(0.5 * Math.sin(dobra * G), 0.5 + 0.5 * Math.cos(dobra * G)); a.rotation.set(-fr * G - sentido * th, -s * gi * G, s * ab * G, 'XZY'); return -fr - (sentido * th) / G; };
  const b = {
    ficha: f, nome: f.nome, grupo, quadril: corpo, tronco, cabeca, B, P, base: ESCALA, estilo: 'roblox', motor: X, altura: X.altura, emo: null, boca: [0, 0.4], lentes: X.lentes,
    C: { tronco: [T.l, T.a, T.p], cab: [H.d, H.a, H.d], perna: Pm.L, braco: [Bm.l, Bm.L], curva: 0 },
    face: X.centro.children.find(m => m.isMesh && m.renderOrder === 2), rosto: { pupilas: () => [] },
    pose(q) {
      const t = q.tronco || [0, 0, 0], h = q.cabeca || [0, 0, 0]; tronco.rotation.set(t[0] * G, t[1] * G, t[2] * G, 'YXZ'); b.vira(h[0], h[1], h[2]); let baixo = 0;
      for (const n of ['E', 'D']) { const k = j[n]; limb(k.braco.a, q['b' + n] || [0, 4], k.s, 1); const p = q['p' + n] || [0, 0], x = limb(k.perna.a, [p[0], p[1], 0, p[2] || 0], k.s, -1) * G; baixo = Math.max(baixo, (Pm.L * Math.cos(x) + (Pm.p / 2) * Math.abs(Math.sin(x))) * Math.cos((p[1] || 0) * G)); }
      corpo.position.set(0, (q.senta !== undefined ? q.senta / ESCALA : baixo) + (q.voo || 0) / ESCALA, 0); corpo.rotation.set((q.deita || 0) * G, 0, (q.tomba || 0) * G);
      if (q.deita || q.tomba) { const u = Math.abs(Math.sin(((q.deita || 0) + (q.tomba || 0)) * G)); corpo.position.y = Math.max(T.p / 2, corpo.position.y * (1 - u) + (T.p / 2 + 0.01) * u); }
    },
    /* a cabeça sobe um pouco quando inclina, para o cilindro não entrar no tronco */
    vira(x, y, z) { cabeca.rotation.set(x * G, y * G, z * G, 'YXZ'); cabeca.position.y = T.a + Math.abs(S(x * G)) * H.d * 0.42 + Math.abs(S(z * G)) * H.d * 0.3; },
    maoEm(n, alvo) { X.maoPara(n, alvo); },
    olhaPara(alvo, forca = 1) { tronco.updateWorldMatrix(true, false); const p = tronco.worldToLocal(alvo.clone()).sub(V(0, T.a + H.a / 2, 0)), y = Math.atan2(p.x, p.z) / G, x = -Math.atan2(p.y, Math.hypot(p.x, p.z)) / G, yy = limita(y, -62, 62) * forca * 0.84, xx = limita(x, -34, 34) * forca * 0.8; b.vira(xx, yy, 0); return [limita((y * forca - yy) / 14, -1, 1), limita((x * forca - xx) / 14, -1, 1)]; },
    cara(e, { olhaX = 0, olhaY = 0, pisca = 0, boca = null } = {}) { const nome = Array.isArray(e) ? (e[2] >= 0.5 ? e[1] : e[0]) : e, c = EMOCOES[nome]; if (!c) throw Error(`expressão "${nome}" não existe. Há: ${Object.keys(EMOCOES).join(', ')}`); const bo = bocaDe(boca, nome), E = CARAS[c]; b.emo = nome; b.olhar = [olhaX, olhaY, pisca > 0.5 || !['oval', undefined].includes(E.o)]; X.rosto.desenha(c, { px: olhaX, py: olhaY, pisca: pisca > 0.5 && E.o === 'oval' ? 1 : 0, boca: bo || undefined }); b.boca = ABERTA[bo || E.b] || [0, 0.45]; },
    /* meio de cada olho no mundo, e o raio dele como parte da largura do rosto */
    pupilas3() { if (b.olhar?.[2]) return []; return [-1, 1].map(s => { const x = s * MEDIDAS.rosto.olhoX + (b.olhar?.[0] || 0) * 0.012, y = -MEDIDAS.rosto.olhoY - (b.olhar?.[1] || 0) * 0.012 - 0.01; return [X.centro.localToWorld(V(Math.sin(x / forma.R) * forma.R, y, Math.cos(x / forma.R) * forma.R + 0.003)), 0.03]; }); },
    ponto: n => ({ cabeca: () => cabeca.localToWorld(V(0, H.a / 2, 0)), rosto: () => cabeca.localToWorld(V(0, H.a / 2, H.d / 2)), topo: () => cabeca.localToWorld(V(0, H.a + 0.07, 0)), peito: () => tronco.localToWorld(V(0, T.a * 0.62, T.p / 2)), tronco: () => tronco.localToWorld(V(0, T.a * 0.5, 0)), pes: () => grupo.localToWorld(V(0, 0, 0)), maoE: () => j.E.mao.localToWorld(V()), maoD: () => j.D.mao.localToWorld(V()) })[n](),
    /* a cena mexeu no corpo, no rosto, na mão ou na roupa? Devolve o que mudou, ou null */
    mexeram() { for (const o of ossos) if (o.scale.distanceTo(IDENTICA) > 1e-3) return 'o tamanho de uma parte do corpo'; for (const [m, g, t, pai, p, q, c, r, mapa] of retrato) { if (m.geometry !== g || m.parent !== pai || m.position.distanceTo(p) > 1e-4 || Math.abs(m.quaternion.dot(q)) < 0.99999 || m.scale.distanceTo(IDENTICA) > 1e-3) return 'a forma do corpo, do rosto ou da mão'; if (m.material !== t || t.color?.getHex() !== c || t.roughness !== r || t.map !== mapa) return 'a roupa ou a pele impressa'; } if (fechados.reduce((n, o) => n + o.children.length, 0) !== pecas) return 'a forma do corpo, do rosto ou da mão (peça a mais no braço, na perna ou no rosto)'; const s = grupo.scale; return Math.abs(s.x - s.y) > 1e-3 || Math.abs(s.z - s.y) > 1e-3 ? 'a proporção do boneco (ele só cresce inteiro)' : null; },
  };
  b.partes = [['tronco', tronco, [0, T.a / 2, 0], T.p / 2], ['cabeca', cabeca, [0, H.a / 2, 0], H.a / 2], ['bE', j.E.om, [0, Bm.topo - Bm.L / 2, 0], Bm.p / 2], ['bD', j.D.om, [0, Bm.topo - Bm.L / 2, 0], Bm.p / 2], ['pE', j.E.qd, [0, -Pm.L / 2, 0], Pm.p / 2], ['pD', j.D.qd, [0, -Pm.L / 2, 0], Pm.p / 2]];
  b.casa = b.partes.map(p => p[1].position.clone()); pecas = fechados.reduce((n, o) => n + o.children.length, 0); return b;
}
/* medida do boneco montado, tirada da malha, para o teste e para a comparação com a referência */
export function medir(b) { const cx = (o, n) => { const c = new THREE.Box3(); o.children.filter(m => m.isMesh).slice(0, n).forEach(m => { m.geometry.computeBoundingBox(); c.union(m.geometry.boundingBox); }); return c.getSize(new THREE.Vector3()).toArray().map(v => +v.toFixed(3)); }, X = b.motor, r = { tronco: cx(X.tronco, 1), braco: cx(X.j.E.braco.a, 1), perna: cx(X.j.E.perna.a, 1), cabeca: cx(X.centro, 1), pecasNoBraco: X.j.E.braco.a.children.filter(m => m.isMesh).length, pecasNaMao: X.j.E.mao.children.length, pecasNaPerna: X.j.E.perna.a.children.filter(m => m.isMesh).length, ossosComPele: 0 }; X.grupo.traverse(m => { if (m.isSkinnedMesh) r.ossosComPele++; }); r.altura = +X.altura.toFixed(3); r.cabecaPorTronco = +(r.cabeca[0] / r.tronco[0]).toFixed(2); return r; }
/* chapéu com cabelo furando: o cabelo é achatado por construção; nada a contar */
export const furos = () => 0;
