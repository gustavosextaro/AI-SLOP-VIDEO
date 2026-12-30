/* Atuação: caras, gestos e tempo de personagem. Vale para qualquer corpo, em 2D ou 3D, porque nada aqui usa medida:
   a mão é dita em braços de distância do ombro, ou presa a um lugar do rosto; quem não tem mão atua com o resto.
   Uma pose é um objeto simples. Quem desenha (personagem2d.js, personagem3d.js) traduz a pose para o corpo dele. */
const { clamp, lerp, ease, lin, hash } = require('./util');

/* abre, largo, sorri, torto: boca. fecha, olho (pálpebra de baixo), susto: olhos. sobe [esq, dir], bravo, pena: sobrancelhas.
   animo (-1 a 1) mexe orelha, antena, rabo e o que mais tiver "animo" na ficha. cora e choro: bochecha e lágrima */
const CARAS = {
  neutra: {},
  sorriso: { sorri: 0.8, largo: 0.3, olho: 0.3, sobe: [0.2, 0.2], animo: 0.4 },
  feliz: { sorri: 1, largo: 0.4, abre: 0.5, olho: 0.45, sobe: [0.5, 0.5], animo: 0.9 },
  riso: { sorri: 1, largo: 0.5, abre: 0.75, riso: 1, sobe: [0.7, 0.7], animo: 1 },
  espanto: { abre: 0.85, largo: -0.5, susto: 1, sobe: [1.1, 1.1], animo: 0.7 },
  medo: { abre: 0.3, largo: 0.5, sorri: -0.7, susto: 0.8, pena: 0.9, sobe: [0.7, 0.7], animo: -0.8 },
  duvida: { sorri: -0.25, torto: 0.5, sobe: [0.95, -0.35], largo: -0.15 },
  deboche: { sorri: 0.55, torto: 0.75, fecha: 0.36, sobe: [0.85, -0.15], olho: 0.15, animo: 0.2 },
  nojo: { sorri: -0.75, torto: -0.4, abre: 0.12, olho: 0.7, bravo: 0.5, largo: 0.2, animo: -0.4 },
  bravo: { sorri: -0.6, bravo: 1, largo: 0.15, olho: 0.2, animo: 0.3 },
  triste: { sorri: -0.75, pena: 1, fecha: 0.22, largo: -0.15, sobe: [0.2, 0.2], animo: -1 },
  choro: { abre: 0.6, largo: 0.4, sorri: -0.9, pena: 1, sobe: [0.3, 0.3], choro: 1, animo: -0.9 },
  encanto: { sorri: 0.9, abre: 0.25, susto: 0.5, sobe: [0.8, 0.8], cora: 1, animo: 1 },
  pasmo: { largo: -0.4, sobe: [0.2, 0.2], sorri: -0.1, fecha: 0.32, animo: -0.3 },
};
const cara = n => {
  if (typeof n !== 'string') return n || {};
  if (!CARAS[n]) throw Error(`cara "${n}" não existe: use ${Object.keys(CARAS).join(', ')}`);
  return CARAS[n];
};

/* maos: [esquerda da tela, direita da tela]. Cada uma é [para fora, para cima, para a frente] em braços a partir do ombro,
   { em: 'queixo' | 'rosto' | 'boca' | 'cabeca' | 'peito', v: [x, y] } ou { alvo: [x, y] } na cena. y cresce para cima */
const SOLTO = {
  vira: 0, inclina: 0, curva: 0, estica: 1, agacha: 0, pula: 0, anda: 0, outra: 0, cabeca: [0, 0, 0],
  maos: [[0.3, -0.86, 0.12], [0.3, -0.86, 0.12]], mao: ['solta', 'solta'], palma: [1.2, 1.2],
  olhar: [0, 0], pisca: 0, rosto: {}, fala: null,
};
const S = Math.sin;
const GESTOS = {
  solto: t => ({ inclina: 0.015 * S(t * 1.7) }),
  fala: t => ({ maos: [[0.5, -0.42 + 0.12 * S(t * 5.1), 0.6], [0.5, -0.42 + 0.12 * S(t * 5.1 + 1.7), 0.6]], mao: ['aberta', 'aberta'], palma: [2.6, 2.6], inclina: 0.03 * S(t * 2.3) }),
  aponta: t => ({ maos: [[0.3, -0.82, 0.12], [0.94 + 0.03 * S(t * 9), 0.2, 0.3]], mao: ['solta', 'aponta'], palma: [1.2, 0], inclina: 0.05, vira: 0.5 }),
  mostra: t => ({ maos: [[0.3, -0.82, 0.12], [0.92, 0.04 + 0.04 * S(t * 3), 0.25]], mao: ['solta', 'aberta'], palma: [1.2, 2.6], inclina: 0.06, vira: 0.35 }),
  tchau: t => ({ maos: [[0.3, -0.82, 0.12], [0.66 + 0.12 * S(t * 11), 0.72, 0.15]], mao: ['solta', 'aberta'], palma: [1.2, 0.1], inclina: -0.04 }),
  'da-de-ombros': () => ({ maos: [[0.86, -0.22, 0.25], [0.86, -0.22, 0.25]], mao: ['aberta', 'aberta'], palma: [2.8, 2.8], estica: 1.02, cabeca: [0, 0, 0.12] }),
  'mao-na-cara': () => ({ maos: [[0.3, -0.82, 0.12], { em: 'rosto', v: [0.1, 0] }], mao: ['solta', 'aberta'], palma: [1.2, 0.2], cabeca: [0.25, 0, -0.08], curva: 0.1 }),
  pensa: t => ({ maos: [[-0.1, -0.5, 0.4], { em: 'queixo', v: [0.15, 0.03 * S(t * 4)] }], mao: ['solta', 'punho'], palma: [1.2, 0.6], cabeca: [0.04, 0.15, 0.1], olhar: [0.4, 0.7] }),
  joia: t => ({ maos: [[0.3, -0.82, 0.12], [0.6, 0.0 + 0.03 * S(t * 6), 0.6]], mao: ['solta', 'joia'], palma: [1.2, -1.5], inclina: -0.03 }),
  comemora: t => ({ maos: [[0.6, 0.76 + 0.06 * S(t * 12), 0.1], [0.6, 0.76 + 0.06 * S(t * 12 + 1), 0.1]], mao: ['punho', 'punho'], palma: [0, 0], estica: 1.03, pula: Math.abs(S(t * 6)) * 0.5 }),
  'para-tras': () => ({ maos: [[0.62, 0.02, 0.62], [0.62, 0.02, 0.62]], mao: ['aberta', 'aberta'], palma: [0.2, 0.2], curva: -0.2, inclina: -0.12, cabeca: [0.08, 0, 0] }),
  encolhe: t => ({ maos: [{ em: 'boca', v: [-0.35 + 0.015 * S(t * 38), -0.25] }, { em: 'boca', v: [0.35 + 0.015 * S(t * 38), -0.25] }], mao: ['punho', 'punho'], estica: 0.93, agacha: 0.4, inclina: 0.012 * S(t * 38) }),
  cintura: () => ({ maos: [[0.12, -0.5, 0.1], [0.12, -0.5, 0.1]], mao: ['punho', 'punho'], estica: 1.02, cabeca: [-0.06, 0, 0] }),
  segura: t => ({ maos: [[-0.05, -0.3 + 0.02 * S(t * 3), 0.7], [-0.05, -0.3 + 0.02 * S(t * 3), 0.7]], mao: ['aberta', 'aberta'], palma: [2.6, 2.6], inclina: -0.02 }),
};

/* piscadas em intervalos irregulares, às vezes duplas */
function piscada(t, semente = 0) {
  let v = 0;
  const j = Math.floor(t / 2.6);
  for (const i of [j - 1, j]) {
    const a = i * 2.6 + 0.3 + 1.9 * hash(i + 31 + semente * 17);
    for (const b of hash(i + 5 + semente) > 0.7 ? [a, a + 0.27] : [a]) {
      const u = (t - b) / 0.17;
      if (u > 0 && u < 1) v = Math.max(v, S(Math.PI * u) ** 0.6);
    }
  }
  return v;
}
/* troca os lados da pose: quem apontava para a direita aponta para a esquerda */
const espelhar = P => ({
  ...P,
  vira: -P.vira,
  inclina: -P.inclina,
  cabeca: [P.cabeca[0], -P.cabeca[1], -P.cabeca[2]],
  olhar: [-P.olhar[0], P.olhar[1]],
  maos: [P.maos[1], P.maos[0]].map(m => (m.em ? { ...m, v: [-m.v[0], m.v[1]] } : m)),
  mao: [P.mao[1], P.mao[0]],
  palma: [P.palma[1], P.palma[0]],
});
/* gesto + cara + ajustes → pose pronta, com respiração e piscada.
   muda aceita qualquer campo da pose, lado: -1 (faz para a esquerda) e forca (0 a 1,5: exagero do gesto) */
function gesto(nome, t = 0, rosto = 'neutra', muda = {}) {
  if (!GESTOS[nome]) throw Error(`gesto "${nome}" não existe: use ${Object.keys(GESTOS).join(', ')}`);
  const { lado = 1, forca = 1, semente = 0, ...resto } = muda;
  let G = { ...SOLTO, ...GESTOS[nome](t) };
  if (forca !== 1) for (const n of ['vira', 'inclina', 'curva', 'pula']) G[n] *= forca;
  if (lado < 0) G = espelhar(G);
  const c = cara(rosto);
  return { ...G, estica: G.estica * (1 + 0.008 * S(t * 2.4 + semente)), pisca: piscada(t, semente), rosto: c, ...resto };
}
/* mistura duas poses: 0 = A, 1 = B. Abaixo de 0 recua (antecipação) e acima de 1 passa do ponto. A forma da mão troca no meio do caminho */
function misturar(A, B, u) {
  if (u === 0) return A;
  const k = clamp(u),
    R = { ...B },
    m = (a, b) => (typeof a === 'number' ? lerp(a, b, u) : a.map((v, i) => m(v, b[i])));
  for (const n of ['vira', 'inclina', 'curva', 'estica', 'agacha', 'pula', 'anda', 'outra', 'cabeca', 'olhar', 'pisca']) R[n] = m(A[n], B[n]);
  R.maos = [0, 1].map(i => (Array.isArray(A.maos[i]) && Array.isArray(B.maos[i]) ? m(A.maos[i], B.maos[i]) : u >= 1 ? B.maos[i] : { entre: [A.maos[i], B.maos[i], u] }));
  R.mao = k < 0.5 ? A.mao : B.mao;
  R.palma = m(A.palma, B.palma);
  R.rosto = {};
  for (const c of new Set([...Object.keys(A.rosto), ...Object.keys(B.rosto)])) {
    const z = c === 'sobe' ? [0, 0] : 0,
      a = A.rosto[c] === undefined ? z : A.rosto[c],
      b = B.rosto[c] === undefined ? z : B.rosto[c];
    R.rosto[c] = Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], k)) : lerp(a, b, k);
  }
  return R;
}
/* quanto da pose nova já entrou, d segundos depois do instante marcado: recua um pouco, vai, passa do ponto e assenta */
function chegada(d) {
  if (d <= -0.1) return 0;
  if (d < 0) return -0.1 * S(((d + 0.1) / 0.1) * Math.PI * 0.5);
  const e = Math.exp(-8 * d);
  return 1 - 1.1 * e * (Math.cos(12.5 * d) + 0.64 * S(12.5 * d));
}
/* sequência de poses: [[instante, pose], ...]. O corpo amassa na troca, para o movimento ter peso */
function sequencia(t, lista) {
  let P = lista[0][1];
  for (let i = 1; i < lista.length; i++) {
    const d = t - lista[i][0],
      u = chegada(d);
    if (d <= -0.1) break;
    P = misturar(P, lista[i][1], u);
    if (d < 0.22) P = { ...P, estica: P.estica * (1 - 0.07 * S((clamp((d + 0.1) / 0.32)) * Math.PI)) };
  }
  return P;
}
/* junta a sílaba de agora com a boca da cara: { abre, largo, sorri, torto } de 0 a 1 ou de -1 a 1 */
function boca(P) {
  const r = P.rosto,
    a = P.fala ? P.fala.abre : 0,
    v = Math.min(1, a * 3);
  return {
    abre: clamp(Math.max((r.abre || 0) * (1 - 0.75 * v), a)),
    largo: clamp((r.largo || 0) * (1 - 0.4 * v) + (P.fala ? P.fala.largo * 0.6 * v : 0), -1, 1),
    sorri: r.sorri || 0,
    torto: r.torto || 0,
  };
}
/* lista escrita na cena → função pose(t). Itens: [quando, gesto, cara, muda]; "quando" é marco, parte ou segundos.
   alvo: [x, y] em muda faz a mão certa ir até lá e o olho acompanhar */
function roteiro(c, lista, onde, semente = 0) {
  if (!Array.isArray(lista) || !lista.length) throw Error('atua(c, lista, onde): a lista precisa de pelo menos um item [quando, gesto, cara]');
  const L = lista.map(([q, g, r, m]) => [typeof q === 'number' ? q : c.em(q), g, r, m || {}]).sort((a, b) => a[0] - b[0]);
  return t => {
    const eu = onde(t);
    return sequencia(t, L.map(([a, g, r, m]) => {
      const { alvo, ...o } = m;
      if (!alvo) return [a, gesto(g, t, r, { semente, ...o })];
      // quem está girado ou espelhado vê o alvo pelo lado dele
      const [ax, ay] = eu.local ? eu.local(alvo) : alvo,
        lado = o.lado || (ax < eu.x ? -1 : 1),
        P = gesto(g, t, r, { semente, ...o, lado }),
        i = lado < 0 ? 0 : 1,
        dx = ax - eu.x,
        dy = (ay - eu.olho) * eu.cima,
        l = Math.hypot(dx, dy) || 1;
      return [a, { ...P, maos: P.maos.map((v, j) => (j === i ? { alvo, estica: g === 'aponta' || g === 'mostra' } : v)), olhar: o.olhar || [dx / l, dy / l] }];
    }));
  };
}
module.exports = { CARAS, GESTOS, SOLTO, cara, gesto, espelhar, misturar, sequencia, piscada, boca, roteiro, ease, lin };
