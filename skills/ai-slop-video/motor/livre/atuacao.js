/* ATUAÇÃO: o corpo que conta o sentimento antes da fala. Poses prontas, a passagem de uma para a outra no tempo, figurante com
   ação própria e elenco em que ninguém é parente de ninguém. Usa as juntas de figura.js; nada aqui é personagem.

     const { pose, vive, figurante, elenco } = X.figura;
     pessoa(ela, 540, 1500, pose(ela, 'pensa', { lado: -1 }), 1.4);                       // um quadro
     vive(ela, 540, 1500, [[0, 'espera'], [1.1, 'escuta', { lado: -1 }], [2.4, 'susto', { f: 1.2 }]], c.tl, { esc: 1.4, fala: c.falando });
     vive(ele, 200, 1500, [[0, 'anda', { x: 700 }], [2, 'aponta']], c.tl);                // anda até x = 700 e só então aponta
     figurante('varre', outro, 300, 900, c.t, 0.8);
     const [a, b, d] = elenco([{ nome: 'Ana', idade: 'idosa' }, { nome: 'Beto', porte: 'forte' }, { nome: 'Caio', idade: 'crianca' }]);

   lado: 1 age e vira para a direita, -1 para a esquerda. f: força, 0,5 contido, 1 normal, 1,4 exagerado.
   Toda passagem tem recuo antes, passa do ponto e assenta, com quadril na frente, mão atrás e cabelo e pano por último. */
import { distancia } from './tracos.mjs';
export function atuacao(X, I) {
  const { S, TAU, PI, clamp, lerp, hash, ru, rs, forma, risco, elipse, com, escuro } = X, { sin, cos, abs, min, max, floor, exp } = Math;
  const pal = (a, b) => (S.pal[a] ? a : b); // cor que a paleta pode não ter
  const vai = (t, h, k = 0) => sin((t * h + k) * TAU);

  /* ---- objetos de mão ---- (ponto da mão, ângulo do antebraço), no espaço da pessoa */
  const cabo = (p, r, a, b, cor = pal('madeira', 'meio'), w = 7) => com({ x: p[0], y: p[1], r }, () => forma([[-w / 2, a, 1], [w / 2, a, 1], [w / 2, b, 1], [-w / 2, b, 1]], { cor, lw: 3.4, vol: 0.2 }));
  const OBJ = {
    vassoura: (p, r = 0) => { cabo(p, r, -70, 92); com({ x: p[0], y: p[1], r }, () => forma([[-10, 88, 1], [10, 88, 1], [30, 138, 1], [0, 144], [-30, 138, 1]], { cor: '#c9a24e', lw: 4, mat: 'palha' })); },
    martelo: (p, r = 0) => { cabo(p, r, -44, 12, undefined, 8); com({ x: p[0], y: p[1], r }, () => forma([[-20, -58, 1], [18, -58, 1], [22, -42, 1], [-20, -42, 1]], { cor: 'meio', lw: 4, mat: 'metal' })); },
    caixa: (p, r = 0, w = 62) => com({ x: p[0], y: p[1], r }, () => forma([[-w, -62, 1], [w, -62, 1], [w, 14, 1], [-w, 14, 1]], { cor: pal('madeira', 'meio'), lw: 5, mat: 'madeira', vol: 0.2 })),
    livro: (p, r = 0) => com({ x: p[0], y: p[1], r }, () => { forma([[-46, -34, 1], [0, -26, 1], [46, -34, 1], [46, 24, 1], [0, 32, 1], [-46, 24, 1]], { cor: 'acento', lw: 4.4, vol: 0.2 }); risco([[0, -26], [0, 32]], 4, 4); }),
    caneca: (p, r = 0) => com({ x: p[0], y: p[1], r }, () => { risco([[15, -12], [27, -8], [25, 8], [14, 8]], 5, 5, { modo: 'claro' }); forma([[-16, -20, 1], [16, -20, 1], [14, 16, 1], [-14, 16, 1]], { cor: 'claro', lw: 4, vol: 0.24 }); }),
    regador: (p, r = 0) => com({ x: p[0], y: p[1], r }, () => { forma([[-28, 6, 1], [20, 6, 1], [24, 56, 1], [-30, 56, 1]], { cor: 'longe', lw: 4.6, mat: 'metal', vol: 0.24 }); forma([[20, 40, 1], [62, 4, 1], [70, 10, 1], [24, 54, 1]], { cor: 'longe', lw: 4 }); risco([[-24, 8], [-4, -8], [18, 8]], 6, 6); }),
    agua: (p, t) => { for (let i = 0; i < 9; i++) { const u = (t * 1.7 + i / 9) % 1; risco([[p[0] + u * 26 + i * 2, p[1] + u * u * 120], [p[0] + u * 28 + i * 2, p[1] + u * u * 120 + 13]], 3.4, 1, { modo: 'longe' }); } },
    pano: (p, r = 0) => com({ x: p[0], y: p[1], r }, () => forma([[-20, -4], [18, -8], [26, 40], [8, 34], [-6, 48], [-24, 38]], { cor: 'branco', lw: 4, vol: 0.2 })),
  };

  /* ---- poses ---- todas para o lado direito; o espelho faz o outro. h força, T segundos desde que a pose começou */
  const chao = (F, a, b, ga = 0, gb = 0) => ({ peE: [a * F.quad, 0, ga], peD: [b * F.quad, 0, gb] });
  const REPOUSO = [
    () => ({ maoE: { a: 0.16, e: 0.96 }, maoD: { em: 'quadril', dx: 4, dy: -4 }, mD: 'punho', cara: { roll: 0.05 } }),
    () => ({ maoE: { em: 'bolso' }, maoD: { a: 0.2, e: 0.93 }, mE: 'punho', cara: { yaw: 0.25 } }),
    () => ({ maoE: { em: 'barriga', dx: -8 }, maoD: { em: 'barriga', dx: -12, dy: 10 }, cara: { yaw: -0.2, pitch: 0.08 } }),
    () => ({ maoE: { a: 0.1, e: 0.97 }, maoD: { em: 'outro', dx: 4, dy: 26 }, cara: { roll: -0.06, yaw: -0.2 } }),
    () => ({ maoE: { a: 0.3, e: 0.86 }, maoD: { a: 0.08, e: 0.98 }, v: 0.3, cara: { yaw: 0.2 } }),
    () => ({ maoE: { em: 'costas' }, maoD: { em: 'costas' }, atrasE: true, atrasD: true, v: 0.18, cara: { pitch: -0.06 } }),
  ];
  const POSES = {
    espera: (F, h, T) => ({ peso: 0.8 * cos(floor(T / 3.6) * PI) * h, ...REPOUSO[floor(hash(F.sem, 71) * REPOUSO.length)](), curva: undefined }),
    escuta: (F, h, T) => ({ v: -0.16, lean: 0.17 * h, peso: 0.9, curva: 9 * h, cabX: 12 * h, maoD: { em: 'orelha', dx: 14, dy: 6 }, mD: 'concha', maoE: { a: 0.34, e: 0.9 }, cara: { yaw: -0.32, roll: 0.2 * h, olho: [0.75, -0.1], abre: 0.95, sobr: 0.4, sorriso: 0, larg: 0.24 } }),
    pensa: (F, h, T) => ({ peso: -0.9, curva: 7, maoD: { em: 'queixo', dx: 6, dy: 8 }, mD: 'punho', maoE: { em: 'outro', dx: -6, dy: 44 }, sobreD: true, cara: { yaw: -0.2, roll: -0.1 * h, pitch: -0.08, olho: [-0.5, -0.6 + 0.15 * vai(T, 0.3)], sobr: 0.25, torto: 0.4, sorriso: 0, larg: 0.24 } }),
    duvida: (F, h) => ({ peso: 0.4, encolhe: 0.9 * h, maoE: { a: 0.75, e: 0.72 }, maoD: { a: 0.75, e: 0.72 }, mE: 'aberta', mD: 'aberta', dobraE: -1, dobraD: 1, cara: { roll: 0.2 * h, sobr: 0.7, abre: 0.9, sorriso: -0.25, torto: 0.5 } }),
    grita: (F, h, T) => ({ v: 0.45, lean: 0.12 * h + 0.02 * vai(T, 5), curva: -12 * h, ...chao(F, -2, 1.7, 0, 0.05), peito: 1.05, maoD: { em: 'boca', dx: 26, dy: -4 }, maoE: { em: 'boca', dx: 26, dy: 4 }, mE: 'concha', mD: 'concha', sobreD: true, sobreE: true, cara: { yaw: 0.35, pitch: -0.16, boca: 0.95, larg: 0.42, abre: 0.6, bravo: 0.2, sobr: 0.2, sorriso: 0 } }),
    chama: (F, h, T) => ({ v: 0.35, lean: 0.1 * h, peso: 0.8, maoD: { em: 'alto', dx: 26 + 18 * vai(T, 1.6), dy: 26 }, mD: 'aberta', maoE: { em: 'boca', dx: 22 }, mE: 'concha', sobreE: true, cara: { yaw: 0.3, boca: 0.7, sobr: 0.4, sorriso: 0.3 } }),
    acena: (F, h, T) => ({ peso: -0.7, curva: 6, maoD: { em: 'alto', dx: 22 + 22 * vai(T, 1.5) * h, dy: 40 }, mD: 'aberta', maoE: { a: 0.22, e: 0.94 }, cara: { roll: 0.08, sorriso: 0.8, feliz: 0.2, sobr: 0.4 } }),
    aponta: (F, h) => ({ v: 0.55, lean: 0.12 * h, ...chao(F, -1.7, 1.9), curva: -6, maoD: { em: 'frente', dy: -14 }, mD: 'aponta', maoE: { em: 'quadril', dx: 4 }, mE: 'punho', cara: { yaw: 0.45, sobr: 0.3, abre: 0.95, sorriso: 0, boca: 0.2 } }),
    mostra: (F, h) => ({ v: 0.15, peso: -0.8, curva: 6, maoD: { a: 1.25, e: 0.88 }, mD: 'aberta', maoE: { em: 'peito', dx: 6 }, cara: { yaw: 0.35, sorriso: 0.5, sobr: 0.4 } }),
    susto: (F, h, T) => ({ v: 0.2, lean: -0.2 * h, curva: -16 * h, encolhe: 0.9, ...chao(F, -2.2, 0.9, 0, -0.35 * h), maoE: { a: 1.15, e: 0.66 }, maoD: { a: 1.25, e: 0.62 }, mE: 'aberta', mD: 'aberta', dobraE: -1, dobraD: 1, qy: 12, cara: { yaw: 0.35, pitch: -0.08, abre: 1.25, sobr: 1, boca: 0.75, larg: 0.26, sorriso: -0.1, olho: [0.5 + 0.06 * vai(T, 9), 0] } }),
    medo: (F, h, T) => ({ v: -0.2, lean: 0.06, curva: 14 * h, encolhe: 1, qy: 20 * h, peE: [-F.quad * 0.7, 0, 0.1], peD: [F.quad * 0.9, 0, -0.1], joelhoE: 1, joelhoD: -1, qx: 1.6 * vai(T, 8), maoE: { em: 'queixo', dx: 14, dy: 18 }, maoD: { em: 'queixo', dx: 14, dy: 22 }, mE: 'punho', mD: 'punho', cara: { yaw: 0.4, pitch: 0.12, roll: -0.08, olho: [0.8, -0.1], abre: 1.15, sobr: 0.9, sorriso: -0.5, boca: 0.15, larg: 0.4 } }),
    derrota: (F, h) => ({ v: 0.2, lean: 0.16 * h, curva: 20 * h, encolhe: 0.5, peso: 0.7, qy: 9, cabX: 12, cabY: 12, maoE: { a: -0.12, e: 0.99 }, maoD: { a: -0.02, e: 0.99 }, cara: { pitch: 0.42 * h, roll: 0.14, olho: [0, 0.7], abre: 0.45, sobr: 0.7, sorriso: -0.6 } }),
    raiva: (F, h, T) => ({ v: 0.35, lean: 0.2 * h, curva: -8, encolhe: 0.4, ...chao(F, -2.2, 2), qy: 8, maoE: { a: 0.45, e: 0.86 }, maoD: { a: -0.1 + 0.05 * vai(T, 7), e: 0.84 }, mE: 'punho', mD: 'punho', cara: { yaw: 0.35, pitch: 0.12, bravo: 1, sobr: -0.6, abre: 0.7, sorriso: -0.7, boca: 0.25, larg: 0.42 } }),
    bronca: (F, h, T) => ({ v: 0.45, lean: 0.16 * h, peso: 0.7, maoD: { em: 'frente', dx: -26, dy: -46 + 13 * vai(T, 2.2) }, mD: 'aponta', maoE: { em: 'quadril', dx: 6 }, mE: 'punho', cara: { yaw: 0.35, bravo: 0.85, sobr: -0.4, sorriso: -0.4, boca: 0.4 } }),
    orgulho: (F, h) => ({ lean: -0.05, curva: -11 * h, peito: 1.06, ...chao(F, -1.6, 1.6), maoE: { em: 'quadril', dx: 6 }, maoD: { em: 'quadril', dx: 6 }, mE: 'punho', mD: 'punho', cara: { yaw: 0.3, pitch: -0.2 * h, abre: 0.6, sorriso: 0.6, sobr: 0.3 } }),
    bracosCruzados: (F, h) => ({ peso: -0.95, curva: 5, maoE: { em: 'outro', dx: 2, dy: 6 }, maoD: { em: 'outro', dx: 4, dy: 26 }, mE: 'solta', mD: 'punho', cara: { yaw: -0.25, roll: 0.09, abre: 0.6, sobr: -0.1, sorriso: -0.25, torto: 0.5 } }),
    vitoria: (F, h, T) => ({ lean: -0.06, curva: -10, qy: -8 * abs(vai(T, 1.1)), ...chao(F, -2, 2, -0.1, 0.1), maoE: { em: 'alto', dx: 26, dy: 8 }, maoD: { em: 'alto', dx: 34, dy: 0 }, mE: 'punho', mD: 'aberta', cara: { pitch: -0.2, roll: 0.08, sorriso: 1, boca: 0.7, larg: 0.5, feliz: 0.5, sobr: 0.7 } }),
    cansaco: (F, h, T) => ({ v: 0.5, lean: 0.46 * h, curva: 14, qy: 16, ...chao(F, -1.6, 1.4), encolhe: 0.4 + 0.3 * vai(T, 0.7), maoE: { em: 'joelho' }, maoD: { em: 'joelho' }, cara: { yaw: 0.2, pitch: 0.18, abre: 0.4, boca: 0.4 + 0.2 * vai(T, 0.7), sorriso: -0.2, sobr: 0.4 } }),
    vergonha: (F, h) => ({ v: -0.25, lean: 0.04, curva: 12 * h, encolhe: 0.7, peE: [-F.quad * 0.7, 0, 0.18], peD: [F.quad * 0.9, 0, -0.2], joelhoD: -1, maoD: { em: 'outro', dx: 0, dy: 14 }, maoE: { a: 0.02, e: 0.98 }, cara: { yaw: -0.4, pitch: 0.24, olho: [0.6, 0.4], abre: 0.6, sobr: 0.6, sorriso: -0.1, larg: 0.22 } }),
    choro: (F, h, T) => ({ v: 0.12, lean: 0.1, curva: 16 * h, encolhe: 0.8 + 0.15 * vai(T, 2.4), peso: 0.5, maoE: { em: 'olhos', dx: 2, dy: 12 }, maoD: { em: 'olhos', dx: 2, dy: 12 }, sobreE: true, sobreD: true, cara: { pitch: 0.3, roll: 0.06, abre: 0.1, sobr: 0.8, sorriso: -0.8, boca: 0.3 } }),
    carinho: (F, h) => ({ v: 0.4, lean: 0.12 * h, peso: 0.8, maoE: { em: 'peito' }, maoD: { em: 'frente', dx: -20, dy: -6 }, mD: 'aberta', cara: { yaw: 0.3, roll: 0.16, sorriso: 0.6, abre: 0.6, sobr: 0.4 } }),
    segredo: (F, h, T) => ({ v: 0.5, lean: 0.24 * h, peso: 0.9, curva: 10, maoD: { em: 'boca', dx: 20, dy: -2 }, mD: 'aberta', maoE: { a: 0.3, e: 0.88 }, sobreD: true, cara: { yaw: 0.3, olho: [0.7, 0], abre: 0.7, sobr: 0.3, boca: 0.25 + 0.15 * vai(T, 3), larg: 0.24, sorriso: 0.1 } }),
    silencio: (F, h) => ({ v: 0.2, lean: 0.1, peso: 0.7, encolhe: 0.4, maoD: { em: 'boca', dx: -18, dy: 8 }, mD: 'aponta', angD: -PI / 2, maoE: { a: 0.7, e: 0.7 }, mE: 'aberta', sobreD: true, cara: { yaw: 0.1, abre: 1, sobr: 0.4, larg: 0.18, boca: 0.08, sorriso: 0 } }),
    espia: (F, h, T) => ({ v: 0.6, lean: 0.36 * h, qy: 24, curva: 8, ...chao(F, -1.7, 1.7), cabX: 12, maoD: { em: 'testa', dx: 14, dy: -2 }, maoE: { em: 'coxa' }, sobreD: true, cara: { yaw: 0.2 + 0.2 * vai(T, 0.25), abre: 1.05, sobr: 0.5, larg: 0.22, sorriso: 0, olho: [0.6, 0] } }),
    olhaCima: (F, h) => ({ lean: -0.09 * h, curva: -10, peso: 0.7, maoD: { em: 'testa', dx: 16, dy: -8 }, maoE: { a: 0.35, e: 0.9 }, sobreD: true, cara: { pitch: -0.4 * h, yaw: 0.2, olho: [0.2, -0.7], abre: 1, sobr: 0.6, boca: 0.2, larg: 0.24 } }),
    carrega: (F, h, T) => ({ v: 0.4, lean: -0.12 * h, curva: -10, qy: 10, ...chao(F, -1.6, 1.3), maoE: { em: 'barriga', dx: 14, dy: 12 }, maoD: { em: 'barriga', dx: 28, dy: 12 }, mE: 'segura', mD: 'segura', objeto: { l: -1, antes: 1, fn: p => OBJ.caixa([p[0] + 40, p[1] + 4], 0.03 * vai(T, 0.8), 44) }, cara: { yaw: 0.2, pitch: 0.05, bravo: 0.3, abre: 0.6, sorriso: -0.3, larg: 0.4 } }),
    empurra: (F, h, T) => ({ v: 0.95, lean: 0.42 * h + 0.03 * vai(T, 1.2), qx: -20, qy: 26, peE: [-F.perna * 0.62, 0, 0.35], peD: [F.quad * 1.1, 0, 0], maoE: { em: 'frente', dx: 8, dy: -4 }, maoD: { em: 'frente', dx: -4, dy: 16 }, mE: 'aberta', mD: 'aberta', cara: { pitch: 0.12, bravo: 0.7, abre: 0.4, sorriso: -0.5, boca: 0.3, larg: 0.44 } }),
    puxa: (F, h, T) => ({ v: 0.95, lean: -0.36 * h - 0.03 * vai(T, 1.2), qx: -26, qy: 24, peE: [-F.quad * 0.6, 0, 0], peD: [F.perna * 0.5, 0, -0.3], maoE: { em: 'frente', dx: 8 }, maoD: { em: 'frente', dx: -6, dy: 10 }, mE: 'punho', mD: 'punho', cara: { bravo: 0.6, abre: 0.35, sorriso: -0.5, boca: 0.35, larg: 0.46 } }),
    corre: (F, h, T) => { const f = T * 1.9, w = sin(f * TAU), p = I.passo(f, 0.95, { passo: 74, alto: 52, pulo: 20, lean: 0.24 * h }); return { ...p, maoE: { a: w * 1.1, e: 0.7 }, maoD: { a: w * 1.1, e: 0.7 }, mE: 'punho', mD: 'punho', cara: { abre: 1, boca: 0.4, sobr: 0.3, pitch: -0.05 } }; },
    foge: (F, h, T) => ({ ...POSES.corre(F, h, T), maoE: { em: 'alto', dx: 10, dy: 40 + 14 * vai(T, 3) }, maoD: { em: 'alto', dx: 30, dy: 50 + 14 * vai(T, 3, 0.4) }, mE: 'aberta', mD: 'aberta', cara: { yaw: -0.5, abre: 1.2, boca: 0.8, sobr: 1, larg: 0.4, olho: [-0.7, 0] } }),
    senta: (F, h, T) => ({ v: 0.55, lean: 0.06, curva: 9, qy: F.perna - F.coxa[0] - 14, peE: [F.coxa[0] * 0.62, 0, 0], peD: [F.coxa[0] * 1.02, 0, 0], maoE: { em: 'coxa', dx: -14, dy: -12 }, maoD: { em: 'coxa', dx: 8, dy: -10 }, cara: { yaw: 0.1, roll: 0.05 } }),
    ajoelha: (F, h) => ({ v: 0.6, lean: 0.14 * h, qy: F.perna - F.coxa[0] - 18, peE: [-F.coxa[0] * 0.75, 0, 0.7], peD: [F.coxa[0] * 0.8, 0, 0], maoE: { em: 'frente', dx: -40, dy: 40 }, maoD: { em: 'joelho' }, mE: 'aberta', cara: { pitch: 0.16, sobr: 0.4, abre: 0.8 } }),
    agacha: (F, h) => ({ v: 0.5, lean: 0.34 * h, curva: 12, qy: F.perna * 0.56, ...chao(F, -1.5, 1.8), maoE: { em: 'joelho', dx: 4 }, maoD: { a: 0.6, e: 0.95 }, cara: { pitch: 0.12, sobr: 0.3, abre: 0.95 } }),
    danca: (F, h, T) => { const w = vai(T, 1), k = vai(T, 2); return { peso: 0.9 * w, qx: 14 * w * h, curva: -16 * w * h, qy: 7 * k, ...{ peE: [-F.quad * 1.5, w > 0 ? -22 * w : 0, -0.1], peD: [F.quad * 1.5, w < 0 ? 22 * w : 0, 0.1] }, maoE: { a: 1.5 + 0.7 * w, e: 0.8 }, maoD: { a: 1.5 - 0.7 * w, e: 0.8 }, mE: 'aberta', mD: 'aberta', dobraE: -1, dobraD: 1, saia: w * 0.8, cara: { roll: -0.14 * w, sorriso: 0.9, feliz: 0.35, sobr: 0.4 } }; },
    fala: (F, h, T) => { const g = ru(F.sem, T * 1.3), k = ru(F.sem + 7, T * 1.1); return { peso: 0.8, lean: 0.03 + 0.05 * g * h, maoD: { a: 0.75 + 0.5 * g, e: 0.7 + 0.12 * k }, mD: g > 0.45 ? 'aberta' : 'solta', maoE: { a: 0.3 + 0.3 * k, e: 0.82 }, dobraD: 1, cara: { roll: 0.1 * (g - 0.5), yaw: 0.2 * (k - 0.5), sobr: 0.5 * g } }; },
    anda: (F, h, T, u) => I.passo(u, 0.9, { lean: 0.05 * h }),
    varre: (F, h, T) => { const w = vai(T, 0.7), x = 34 + 34 * w; return { v: 0.45, lean: 0.2 + 0.05 * w, qx: 5 * w, ...chao(F, -1.7, 1.5), maoD: { em: 'barriga', dx: x * 0.7, dy: 8 }, maoE: { em: 'peito', dx: -x * 0.7 - 10, dy: 4 }, mE: 'segura', mD: 'segura', objeto: { l: 1, antes: 1, fn: p => OBJ.vassoura(p, -0.32 * w - 0.1) }, cara: { pitch: 0.22, yaw: 0.2 * w, olho: [0, 0.5] } }; },
    martela: (F, h, T) => { const u = (T * 1.25) % 1, b = u < 0.62 ? I.suave(u / 0.62) : 1 - I.suave((u - 0.62) / 0.16); return { v: 0.6, lean: 0.2 - 0.12 * b, curva: 8, ...chao(F, -1.5, 1.6), maoD: { em: 'frente', dx: -34 - 24 * b, dy: 10 - 96 * b }, maoE: { em: 'frente', dx: -20, dy: 36 }, mD: 'segura', mE: 'segura', objeto: { l: 1, antes: 1, fn: p => OBJ.martelo(p, 1.15 - 1.5 * b) }, cara: { pitch: 0.2, bravo: 0.3, abre: 0.6 } }; },
    le: (F, h, T) => ({ v: 0.2, peso: 0.8, curva: 10, maoE: { em: 'peito', dx: 10, dy: 26 }, maoD: { em: 'peito', dx: 10, dy: 26 }, mE: 'segura', mD: 'segura', objeto: { l: 1, fn: p => OBJ.livro([p[0] - 20, p[1] - 6], 0.03 * vai(T, 0.3)) }, cara: { pitch: 0.26, olho: [0.5 * (((T * 0.5) % 1) * 2 - 1), 0.6], abre: 0.6 } }),
    bebe: (F, h, T) => { const b = I.suave(clamp(1.6 * vai(T, 0.16) + 0.2)); return { peso: -0.8, maoD: { em: b > 0.98 ? 'boca' : 'boca', dx: 20 + 14 * (1 - b), dy: 10 + 70 * (1 - b) }, mD: 'segura', maoE: { em: 'quadril' }, mE: 'punho', sobreD: true, objeto: { l: 1, fn: p => OBJ.caneca([p[0] - 4, p[1] - 10], -0.6 * b) }, cara: { pitch: -0.16 * b, abre: 0.8 - 0.5 * b, sorriso: 0.3 } }; },
    rega: (F, h, T) => ({ v: 0.55, lean: 0.14 + 0.03 * vai(T, 0.4), peso: 0.7, maoD: { em: 'frente', dx: -20 + 12 * vai(T, 0.4), dy: 34 }, maoE: { em: 'costas' }, atrasE: true, mD: 'segura', objeto: { l: 1, fn: p => { OBJ.regador([p[0], p[1]], 0.36); OBJ.agua([p[0] + 60, p[1] + 34], T); } }, cara: { pitch: 0.2, sorriso: 0.4, olho: [0.3, 0.5] } }),
    limpa: (F, h, T) => ({ v: 0.3, peso: 0.8, lean: 0.07, maoD: { em: 'frente', dx: -34 + 24 * vai(T, 0.8), dy: -22 + 22 * vai(T, 0.8, 0.25) }, mD: 'segura', maoE: { em: 'quadril' }, objeto: { l: 1, fn: p => OBJ.pano(p, 0.2 * vai(T, 0.8)) }, cara: { yaw: 0.3, abre: 0.7 } }),
  };
  const troca = { peE: 'peD', peD: 'peE', maoE: 'maoD', maoD: 'maoE', mE: 'mD', mD: 'mE', dobraE: 'dobraD', dobraD: 'dobraE', joelhoE: 'joelhoD', joelhoD: 'joelhoE', sobreE: 'sobreD', sobreD: 'sobreE', atrasE: 'atrasD', atrasD: 'atrasE', angE: 'angD', angD: 'angE' }, NEGA = new Set(['v', 'qx', 'lean', 'peso', 'curva', 'quadril', 'ombros', 'cabX', 'saia', 'dobraE', 'dobraD', 'joelhoE', 'joelhoD']);
  function espelha(p) {
    const o = {};
    for (const [k, v] of Object.entries(p)) {
      const d = troca[k] || k;
      o[d] = v === undefined ? v : NEGA.has(k) ? -v : k === 'peE' || k === 'peD' ? [-v[0], v[1], -(v[2] || 0)] : k === 'angE' || k === 'angD' ? PI - v : k === 'cara' ? { ...v, ...(v.yaw && { yaw: -v.yaw }), ...(v.roll && { roll: -v.roll }), ...(v.torto && { torto: -v.torto }), ...(v.olho && { olho: [-v.olho[0], v.olho[1]] }) } : k === 'objeto' ? { ...v, l: -v.l, fn: q => com({ sx: -1 }, () => v.fn([-q[0], q[1]])) } : v;
    }
    return o;
  }
  /* t: segundos dentro da pose, para as que se mexem. u: ciclos de passada, só em "anda" */
  function pose(F, nome, o = {}) {
    const f = typeof nome === 'function' ? nome : POSES[nome];
    if (!f) throw Error(`pose "${nome}" não existe: ${Object.keys(POSES).join(', ')}`);
    let p = f(F, o.f ?? 1, o.t ?? S.t, o.u ?? S.t);
    if ((o.lado ?? (nome === 'espera' && hash(F.sem, 72) > 0.5 ? -1 : 1)) < 0) p = espelha(p);
    if (p.objeto) { p.segura = { ...p.objeto }; delete p.objeto; }
    const { lado, f: _, t, u, x, d, cara, ...resto } = o;
    return { ...p, ...resto, cara: { ...p.cara, ...cara } };
  }

  /* ---- no tempo ---- cada pose vira um punhado de números; a soma das passagens dá qualquer instante sem guardar estado */
  /* recuo pequeno, chegada rápida, passa do ponto e assenta */
  const chega = u => { if (u <= 0) return 0; if (u < 0.22) return -0.09 * sin((u / 0.22) * PI) * sin((u / 0.22) * PI); const k = (u - 0.22) / 0.78; return 1 - exp(-4.6 * k) * (cos(5.4 * k) + 0.3 * sin(5.4 * k)); };
  const calmo = u => I.suave(u);
  const ATRASO = { cara: -0.05, quadril: 0, tronco: 0.05, cabeca: 0.03, E: 0.12, D: 0.08 };
  function numeros(F, p) {
    const K = I.esqueleto(F, p), c = { ...I.NEUTRO, ...p.cara }, n = { v: p.v || 0, qx: K.hip[0], qy: K.hip[1] + F.perna, lean: p.lean || 0, tq: K.tq, to: K.to, cur: K.cur, volta: K.peso, enc: p.encolhe || 0, peito: p.peito || 1, cabX: p.cabX || 0, cabY: p.cabY || 0, saia: p.saia || 0, mEx: K.maos[0][0], mEy: K.maos[0][1], mDx: K.maos[1][0], mDy: K.maos[1][1], pEx: K.pes[0][0], pEy: K.pes[0][1], pEr: K.pes[0][2] || 0, pDx: K.pes[1][0], pDy: K.pes[1][1], pDr: K.pes[1][2] || 0, dE: K.dobras[0], dD: K.dobras[1], jE: K.joelhos[0], jD: K.joelhos[1] };
    for (const [k, v] of Object.entries(c)) if (typeof v === 'number') n['c_' + k] = v; else if (Array.isArray(v)) { n.c_ox = v[0]; n.c_oy = v[1]; }
    return n;
  }
  const parte = k => (k.startsWith('c_') ? (/c_(yaw|pitch|roll)/.test(k) ? 'cabeca' : 'cara') : /^(mE|dE)/.test(k) ? 'E' : /^(mD|dD)/.test(k) ? 'D' : /^(to|cur|enc|peito|cab)/.test(k) ? 'tronco' : 'quadril');
  const RETO = /^(p[ED]|c_|v$|d[ED]|j[ED]|volta)/; // o que não pode passar do ponto: pé no chão, abertura de olho, giro
  const alvo = (F, m, t, prox) => { const [t0, nome, o = {}] = m, T = max(0, t - t0); return pose(F, nome, { ...o, t: T + hash(F.sem, 5) * 0, u: m.u !== undefined ? m.u : T, x: undefined }); };
  function lugar(F, x, pauta, t, esc) {
    let at = x, falta = 0;
    pauta.forEach((m, i) => { m.u = undefined; const o = m[2] || {}; if (o.x === undefined) return; const ate = pauta[i + 1] ? pauta[i + 1][0] : m[0] + (o.d || 2), k = clamp((t - m[0]) / max(0.05, ate - m[0])), e = lerp(k, I.suave(k), 0.35), dx = o.x - at; m.u = (dx * e) / (143 * esc) * Math.sign(dx || 1); if (!o.lado) m[2] = { ...o, lado: dx < 0 ? -1 : 1 }; at += dx * e; });
    return at;
  }
  function estado(F, x, pauta, t, esc) {
    pauta = pauta.map(m => [...m]);
    const at = lugar(F, x, pauta, t, esc), n = numeros(F, alvo(F, pauta[0], t)); let ant = { ...n }, ult = 0, mexe = 0;
    for (let i = 1; i < pauta.length; i++) {
      const m = pauta[i], d = (m[2] && m[2].d && m[2].x === undefined && m[2].d) || 0.5;
      if (t < m[0] - 0.06) break;
      const b = numeros(F, alvo(F, m, t));
      for (const k of new Set([...Object.keys(ant), ...Object.keys(b)])) { const A = ant[k] ?? 0, B = b[k] ?? 0, pe = k[0] === 'p' && /^p[ED]/.test(k), u = pe ? ((t - m[0]) / d) * 2 - (k[1] === 'E' ? 0 : 0.8) : (t - m[0] - ATRASO[parte(k)]) / d; n[k] = (n[k] ?? 0) + (B - A) * (RETO.test(k) ? calmo(u / (k.startsWith('c_') ? 0.42 : 0.8)) : chega(u)); }
      for (const l of ['E', 'D']) { const w = abs((b[`p${l}x`] ?? 0) - (ant[`p${l}x`] ?? 0)), u = clamp(((t - m[0]) / (d * 0.8)) * 2 - (l === 'E' ? 0 : 1)); if (w > 7 && u < 1) n[`p${l}y`] -= sin(u * PI) * min(26, 8 + w * 0.25); }
      ant = b; if (t > m[0] + d * 0.34) ult = i;
      mexe = max(mexe, 1 - clamp((t - m[0]) / 1.4));
    }
    return { n, ult, at, pauta, mexe };
  }
  /* o: esc, fala (abertura da boca, 0 a 1), olha: [x, y] de -1 a 1, cara: {...} por cima, p: {...} por cima, vida: 0 desliga o respiro e as olhadas */
  function vive(F, x, y, pauta, t = S.t, o = {}) {
    if (!Array.isArray(pauta) || !Array.isArray(pauta[0])) throw Error("vive(ficha, x, y, [[0, 'espera'], [1.2, 'susto', { lado: -1 }]], tempo, { esc })");
    const esc = o.esc || 1, { n, ult, at, pauta: P } = estado(F, x, pauta, t, esc), antes = estado(F, x, pauta, t - 0.14, esc), base = alvo(F, P[ult], t), vida = o.vida ?? 1, s = F.sem, fala = o.fala === true ? 0.5 : o.fala || 0;
    /* respiro, troca de olhar e mão que nunca congela */
    const w = (k, h) => (ru(s * 7 + k, t * h) - 0.5) * 2 * vida, olhar = floor(t * 0.55 + hash(s, 8)), ox = hash(s * 3, olhar) > 0.62 ? (hash(s * 5, olhar) - 0.5) * 1.1 * vida : 0;
    const cara = {}; for (const [k, v] of Object.entries(n)) if (k.startsWith('c_') && !/c_o[xy]$/.test(k)) cara[k.slice(2)] = v;
    cara.olho = o.olha || [clamp((n.c_ox || 0) + ox, -1, 1), n.c_oy || 0]; cara.roll += 0.05 * w(1, 0.5) + 0.05 * fala * w(2, 2.4); cara.yaw += 0.09 * w(3, 0.4); cara.pitch += 0.05 * fala * w(4, 3) + 0.02 * w(5, 0.6);
    if (o.fala) { cara.boca = max(0, fala); cara.sobr += 0.3 * fala * max(0, w(6, 1.6)); }
    const cab = q => q.n.qx + q.n.cur * 0.6 + q.n.lean * F.tronco + q.at / esc, arr = clamp((cab(antes) - cab({ n, at })) / 30 + 0.12 * vai(t, 0.45, hash(s, 9)) * vida, -1.4, 1.4), g = 5 + 10 * fala, bal = w(14, 0.42); // quem segura a pose ainda troca o peso
    const p = { ...base, v: n.v, qx: n.qx + 5 * bal, qy: n.qy, lean: n.lean + 0.022 * w(7, 0.5) - 0.02 * bal + 0.03 * fala * w(15, 1.8), quadril: n.tq, ombros: n.to + 0.01 * w(8, 0.45), curva: n.cur + 3 * w(9, 0.4) - 3 * bal, peso: n.volta, encolhe: max(0, n.enc), peito: n.peito, cabX: n.cabX, cabY: n.cabY, saia: n.saia + arr * 0.5, arrasto: arr, exato: true,
      maoE: [n.mEx + g * w(10, 0.7), n.mEy + g * w(11, 0.8)], maoD: [n.mDx + g * w(12, 0.75), n.mDy + g * w(13, 0.7)], peE: [n.pEx, min(0, n.pEy), n.pEr], peD: [n.pDx, min(0, n.pDy), n.pDr], dobraE: n.dE, dobraD: n.dD, joelhoE: n.jE, joelhoD: n.jD, ...o.p, cara: { ...cara, ...o.cara } };
    I.pessoa(F, at, y, p, esc, o.antes);
    return { x: at, p };
  }

  /* ---- quem está ao fundo também vive ---- */
  const ACOES = ['varre', 'martela', 'le', 'bebe', 'rega', 'limpa', 'fala', 'danca', 'carrega', 'acena', 'senta', 'espera', 'escuta', 'olhaCima'];
  function figurante(acao, F, x, y, t = S.t, esc = 1, o = {}) {
    if (typeof F === 'number') F = I.ficha({ sem: F });
    acao = acao || ACOES[floor(hash(F.sem, 90) * 6)];
    const q = 3.2 + 2 * hash(F.sem, 91), T = t + 20 * hash(F.sem, 92), k = floor(T / q), par = acao === 'espera' || acao === 'escuta' ? ['espera', 'olhaCima', 'fala', 'pensa', 'bracosCruzados'] : [acao], a = i => [i * q, par[floor(hash(F.sem * 3, i) * par.length)], { lado: o.lado || (par.length > 1 && hash(F.sem * 5, i) > 0.5 ? -1 : 1), t: undefined }];
    if (par.length === 1) return vive(F, x, y, [[0, acao, { lado: o.lado || 1, ...o.pose }]], T, { esc, ...o });
    return vive(F, x, y, [a(k - 1), a(k)], T, { esc, ...o });
  }

  /* ---- elenco ---- cada um recebe a semente que o deixa mais longe de quem já entrou; o que você disser na ficha fica como está */
  function elenco(lista, o = {}) {
    if (typeof lista === 'number') lista = [...Array(lista)].map(() => ({}));
    const feitos = [];
    lista.forEach((f, i) => {
      if (f.sem !== undefined) return feitos.push(I.ficha(f));
      let melhor, nota = -1;
      for (let k = 0; k < 40; k++) { const c = I.ficha({ ...f, sem: (o.sem || 1) * 101 + i * 53 + k * 7 }), d = feitos.length ? min(...feitos.map(z => distancia(z.traco, c.traco))) : 1; if (d > nota) { nota = d; melhor = c; } if (!feitos.length) break; }
      feitos.push(melhor);
    });
    return feitos;
  }
  /* pares que o público confundiria */
  const parecidos = (L, lim = 0.45) => L.flatMap((a, i) => L.slice(i + 1).map((b, j) => [a.nome || i, b.nome || i + 1 + j, +distancia(a.traco, b.traco).toFixed(2)])).filter(q => q[2] < lim);
  return { pose, vive, elenco, figurante, parecidos, POSES: Object.keys(POSES), ACOES, objetoDeMao: OBJ };
}
