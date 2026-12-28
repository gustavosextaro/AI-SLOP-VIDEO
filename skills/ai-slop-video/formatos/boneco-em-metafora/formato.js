/* Boneco em metáfora: manequim sem rosto, de corpo contínuo, com articulação calculada (mãos e pés vão aonde a cena
   manda), poses prontas que se misturam, andar sem escorregar e palco escuro com uma cor de destaque.
   Medidas em metros: o boneco tem perto de 1,75. Frente do boneco = +z; "vira" gira em volta de y. */
const COR = { fundo: '#0b0d15', chao: '#2a2a33', claro: '#ece7de', escuro: '#5d6479', luz: '#ffb04a', texto: '#f3efe6', apagado: '#8b90a6' };

module.exports = motor => {
  const S = motor.criarTela2d(),
    { clamp, lerp, lin, ramp, ease, back, hash } = motor,
    Z = motor.zonaEm(1),
    CX = (Z.x0 + Z.x1) / 2,
    base = motor.editorial2d(S, {
      avisoY: Z.y0 + 200, // abaixo do título de duas linhas e da contagem de dias
      cor: { tinta: COR.fundo, papel: COR.texto, forte: COR.luz, apoio: COR.luz }, titulo: 'limpo', legenda: 'contorno',
      tam: { titulo: 64, sub: 34, legenda: 52, rotulo: 38 },
    });

  /* ---------- contas de vetor ---------- */
  const mais = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    menos = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    vez = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    tam = a => Math.hypot(a[0], a[1], a[2]),
    uni = a => { const l = tam(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    entre = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)],
    gira = (v, eixo, a) => { const c = Math.cos(a), s = Math.sin(a), x = cruz(eixo, v), d = ponto(eixo, v) * (1 - c); return [0, 1, 2].map(i => v[i] * c + x[i] * s + eixo[i] * d); };

  /* ================= esqueleto ================= */
  const COXA = 0.42, CANELA = 0.42, BRACO = 0.29, ANTE = 0.27, COLUNA = 0.52, OMBRO = 0.185, BACIA = 0.085;
  const PARADO = {
    pos: [0, 0, 0], vira: 0, quadril: 0.935, recuo: 0, lado: 0, inclina: 0.03, curva: 0.04, torce: 0, gira: 0, cabeca: [0, 0, 0],
    maos: [[0.07, -0.53, 0.05], [0.07, -0.53, 0.05]], pes: [[-0.1, 0, 0, 0], [0.1, 0, 0, 0]], cotovelo: 0.35, joelho: 0.12, polos: [[0, 0, 0], [0, 0, 0]],
  };
  /* ponto da junta do meio (cotovelo, joelho) para a ponta chegar ao alvo */
  function dobra(A, T, a, b, polo) {
    let d = menos(T, A), l = tam(d);
    const max = (a + b) * 0.998;
    if (l > max) { T = mais(A, vez(d, max / l)); d = menos(T, A); l = max; }
    const f = vez(d, 1 / (l || 1)), x = (a * a - b * b + l * l) / (2 * l || 1), h = Math.sqrt(Math.max(0, a * a - x * x)), p = uni(menos(polo, vez(f, ponto(polo, f))));
    return [mais(mais(A, f, x), p, h), T];
  }
  function esqueleto(P) {
    const Q = { ...PARADO, ...P }, cv = Math.cos(Q.vira), sv = Math.sin(Q.vira),
      dir = v => [v[0] * cv + v[2] * sv, v[1], -v[0] * sv + v[2] * cv],
      chao = p => mais(Q.pos, dir(p)),
      LADO = dir([1, 0, 0]), FRENTE = dir([0, 0, 1]);
    const quadril = chao([Q.lado, Q.quadril, Q.recuo]);
    // coluna: a inclinação cresce da bacia ao pescoço
    const cima = u => { const a = Q.inclina + Q.curva * u * 1.4; let v = [0, Math.cos(a), Math.sin(a)]; v = dir(v); return gira(v, FRENTE, -Q.torce * (0.4 + 0.6 * u)); };
    const N = 14, coluna = [quadril], eixo = [cima(0)];
    for (let i = 1; i <= N; i++) { const v = cima(i / N); coluna.push(mais(coluna[i - 1], v, (COLUNA * 1.2) / N)); eixo.push(v); }
    const naColuna = u => { const q = clamp(u / 1.2) * N, i = Math.min(N - 1, Math.floor(q)); return entre(coluna[i], coluna[i + 1], q - i); };
    const T = cima(0.8), ladoP = uni(gira(menos(LADO, vez(T, ponto(LADO, T))), T, Q.gira)), frenteP = cruz(ladoP, T), meioO = naColuna(0.8);
    const ombro = [-1, 1].map(s => mais(meioO, ladoP, s * OMBRO));
    // alvo de mão: [fora, cima, frente] a partir do ombro; { mundo } ou { chao } para um ponto exato
    const alvoMao = (m, i) => m.mix ? entre(alvoMao(m.mix[0], i), alvoMao(m.mix[1], i), m.mix[2]) : m.mundo ? m.mundo : m.chao ? chao(m.chao) : mais(mais(mais(ombro[i], ladoP, (i ? 1 : -1) * m[0]), T, m[1]), frenteP, m[2]);
    const alvoPe = m => { if (m.mix) { const a = alvoPe(m.mix[0]), b = alvoPe(m.mix[1]); return [entre(a[0], b[0], m.mix[2]), lerp(a[1], b[1], m.mix[2])]; } return m.mundo ? [m.mundo, m.pitch || 0] : [chao(m), m[3] || 0]; };
    const bracos = [0, 1].map(i => {
      const s = i ? 1 : -1, q = Q.polos[i], polo = mais(mais(vez(frenteP, -1 + q[2]), T, -0.55 + q[1]), ladoP, s * (Q.cotovelo * 2 + q[0])), [e, p] = dobra(ombro[i], alvoMao(Q.maos[i], i), BRACO, ANTE, polo);
      return [ombro[i], e, p];
    });
    const pes = Q.pes.map(alvoPe);
    const pernas = [0, 1].map(i => {
      const s = i ? 1 : -1, a = mais(mais(quadril, LADO, s * BACIA), [0, -0.02, 0]), [q, w] = pes[i], calc = mais(q, mais([0, 0.075 * Math.cos(w) + 0.02, 0], FRENTE, 0)), polo = mais(mais(FRENTE, LADO, s * Q.joelho), [0, 0.05, 0]), [j, t] = dobra(a, calc, COXA, CANELA, polo);
      return [a, j, t, w];
    });
    const [ci, cg, cr] = Q.cabeca, Tn = cima(1.05);
    let Fc = gira(gira(uni(menos(frenteP, vez(Tn, ponto(frenteP, Tn)))), Tn, cg), ladoP, 0), Lc = uni(cruz(Tn, Fc)), Uc = Tn;
    Fc = gira(Fc, Lc, ci); Uc = gira(Uc, Lc, ci); Lc = gira(Lc, Fc, cr); Uc = gira(Uc, Fc, cr);
    const pescoco = naColuna(1.12), cabeca = mais(pescoco, Uc, 0.185);
    return { Q, quadril, coluna, eixo, LADO, FRENTE, ladoP, frenteP, T, bracos, pernas, cabeca, Uc, Fc, Lc, pescoco, meioO };
  }

  /* ================= malha: tubos e ovos com número fixo de pontos ================= */
  /* perfil do tronco: altura na coluna, meia largura, meia profundidade */
  const TRONCO = [[-0.17, 0.02, 0.02], [-0.155, 0.085, 0.07], [-0.1, 0.13, 0.098], [0, 0.146, 0.108], [0.14, 0.137, 0.1], [0.28, 0.13, 0.094], [0.45, 0.144, 0.103], [0.62, 0.162, 0.112], [0.76, 0.166, 0.108], [0.87, 0.148, 0.094], [0.95, 0.105, 0.076], [1.02, 0.064, 0.06], [1.12, 0.053, 0.054], [1.2, 0.05, 0.052]];
  const RAIO_B = [0, 0.045, 0.062, 0.063, 0.057, 0.052, 0.049, 0.047, 0.049, 0.047, 0.043, 0.038, 0.034, 0.03, 0],
    RAIO_P = [0, 0.07, 0.092, 0.095, 0.088, 0.08, 0.073, 0.068, 0.068, 0.068, 0.062, 0.055, 0.049, 0.044, 0];
  function faces(aneis, seg, ini, f) { for (let i = 0; i + 1 < aneis; i++) for (let j = 0; j < seg; j++) { const a = ini + i * seg + j, b = ini + i * seg + ((j + 1) % seg), c = a + seg, d = b + seg; f.push([a, b, d], [a, d, c]); } }
  function corpo(D, o) {
    const leve = !!o.leve, SEG = leve ? 10 : 20, OV = leve ? [8, 12] : [16, 26], f = [], partes = [];
    let nv = 0;
    const tubo = n => { partes.push(['t', n, nv]); faces(n, SEG, nv, f); nv += n * SEG; }, ovo = () => { partes.push(['o', 0, nv]); faces(OV[0] + 1, OV[1], nv, f); nv += (OV[0] + 1) * OV[1]; };
    tubo(TRONCO.length); ovo(); // cabeça
    for (let i = 0; i < 2; i++) { tubo(RAIO_B.length); ovo(); ovo(); } // braço, mão, polegar
    for (let i = 0; i < 2; i++) { tubo(RAIO_P.length); ovo(); } // perna, pé
    const v = Array.from({ length: nv }, () => [0, 0, 0]), geo = { v, f, uv: v.map(() => [0, 0]), vivo: true };
    /* anel em volta do centro c, com eixos u e w já no tamanho */
    const poeAnel = (k, c, u, w) => { for (let j = 0; j < SEG; j++) { const a = (-j / SEG) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), p = v[k + j]; for (let m = 0; m < 3; m++) p[m] = c[m] + u[m] * x + w[m] * y; } };
    const poeOvo = (k, c, X, Y, Zz) => { if (ponto(cruz(X, Y), Zz) < 0) X = vez(X, -1); for (let i = 0; i <= OV[0]; i++) { const t = -Math.PI / 2 + (Math.PI * i) / OV[0], r = Math.cos(t), y = Math.sin(t); for (let j = 0; j < OV[1]; j++) { const a = (-j / OV[1]) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, p = v[k + i * OV[1] + j]; for (let m = 0; m < 3; m++) p[m] = c[m] + X[m] * x + Y[m] * y + Zz[m] * z; } } };
    /* membro: duas retas com a dobra arredondada */
    function membro(k, [a, b, c], R, lado, n) {
      const P = [], u1 = uni(menos(b, a)), u2 = uni(menos(c, b)), L1 = tam(menos(b, a)), L2 = tam(menos(c, b)), q = 0.075;
      const em = s => { // s em metros desde o ombro
        if (s < L1 - q) return mais(a, u1, s);
        if (s > L1 + q) return mais(b, u2, s - L1);
        const t = (s - (L1 - q)) / (2 * q), A = mais(b, u1, -q), B = mais(b, u2, q);
        return entre(entre(A, b, t), entre(b, B, t), t);
      };
      const M = L1 + L2, r0 = R[2] * 0.8;
      const S0 = [-r0, -r0 * 0.6, 0, ...Array.from({ length: n - 6 }, (_, i) => ((i + 1) / (n - 5)) * M), M, M + 0.012, M + 0.02];
      for (let i = 0; i < n; i++) P.push(em(S0[i]));
      let u = lado;
      for (let i = 0; i < n; i++) {
        const t = uni(menos(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]));
        u = uni(menos(u, vez(t, ponto(u, t))));
        poeAnel(k + i * SEG, P[i], vez(u, R[i]), vez(cruz(u, t), R[i]));
      }
      return u2;
    }
    return {
      geo,
      atualiza(E) {
        const esc = o.largura || 1;
        let i = 0;
        const prox = () => partes[i++][2];
        let k = prox();
        TRONCO.forEach(([h, rx, rz], q) => {
          const y = h * COLUNA, n = clamp(h / 1.2) * 14, a = Math.min(13, Math.floor(n)), c = h < 0 ? mais(E.quadril, E.eixo[0], y) : entre(E.coluna[a], E.coluna[a + 1], n - a), T = E.eixo[Math.round(n)];
          const g = E.Q.gira * clamp(h), L = uni(gira(menos(E.LADO, vez(T, ponto(E.LADO, T))), T, g)), F = cruz(L, T);
          poeAnel(k + q * SEG, c, vez(L, rx * esc), vez(F, rz * esc));
        });
        k = prox(); poeOvo(k, E.cabeca, vez(E.Lc, 0.15), vez(E.Uc, 0.188), vez(E.Fc, 0.162));
        E.bracos.forEach((b, s) => {
          const d = membro(prox(), b, RAIO_B, E.frenteP, RAIO_B.length), sinal = s ? 1 : -1;
          let n = uni(menos(E.ladoP, vez(d, ponto(E.ladoP, d))));
          const w = cruz(d, n), palma = mais(b[2], d, 0.062);
          poeOvo(prox(), palma, vez(n, 0.026), vez(d, 0.074), vez(w, 0.043));
          const pd = uni(mais(mais(d, w, w[1] >= 0 ? 0.75 : -0.75), n, -sinal * 0.3));
          poeOvo(prox(), mais(mais(b[2], d, 0.03), pd, 0.045), vez(cruz(pd, n), 0.015), vez(pd, 0.04), vez(n, 0.016));
        });
        E.pernas.forEach(p => {
          membro(prox(), p, RAIO_P, E.LADO, RAIO_P.length);
          const w = p[3], F = mais(vez(E.FRENTE, Math.cos(w)), [0, -Math.sin(w), 0]), U = mais(vez(E.FRENTE, Math.sin(w)), [0, Math.cos(w), 0]);
          poeOvo(prox(), mais(mais(p[2], F, 0.052), U, -0.042), vez(E.LADO, 0.052), vez(U, 0.048), vez(F, 0.128));
        });
      },
    };
  }
  /* boneco(D, o) → b. b.pose(P) põe o corpo na pose; mãos e cabeça podem ser lidas depois */
  function boneco(D, o = {}) {
    const m = corpo(D, o), mat = D.mat(o.cor || COR.claro, { rug: o.rug === undefined ? 0.46 : o.rug, brilho: o.brilho || 0 }), no = D.cena.malha(m.geo, mat);
    let faixa = null;
    if (o.faixa) faixa = D.cena.malha({ v: Array.from({ length: 9 * 20 }, () => [0, 0, 0]), f: (() => { const f = []; faces(9, 20, 0, f); return f; })(), uv: Array.from({ length: 180 }, () => [0, 0]), vivo: true }, D.mat(o.faixa, { rug: 0.6, quina: 120 }));
    const b = {
      no, mat, altura: 1.75, E: null,
      pose(P) {
        const E = (b.E = esqueleto(P)), e = o.escala || 1;
        m.atualiza(E);
        // escala em volta do ponto do chão, para criança ou gigante
        no.esc = [e, e, e]; no.pos = vez(E.Q.pos, 1 - e);
        if (faixa) {
          faixa.esc = no.esc; faixa.pos = no.pos;
          const c = mais(E.pescoco, E.T, -0.035), U = E.T, L = E.ladoP, F = E.frenteP;
          for (let i = 0; i < 9; i++) { const a = -((i - 4) / 4) * Math.PI; for (let j = 0; j < 20; j++) { const q = (j / 20) * Math.PI * 2, r = 0.074 + 0.03 * Math.cos(a), h = 0.036 * Math.sin(a), p = faixa.geo.v[i * 20 + j]; for (let k = 0; k < 3; k++) p[k] = c[k] + L[k] * Math.cos(q) * r * 1.12 + F[k] * Math.sin(q) * r + U[k] * h; } }
        }
        return b;
      },
      mostrar(v) { no.visivel = !!v; if (faixa) faixa.visivel = !!v; return b; },
      mao: i => mais(mais(b.E.bracos[i][2], uni(menos(b.E.bracos[i][2], b.E.bracos[i][1])), 0.07), [0, 0, 0]),
      entreMaos: () => entre(b.mao(0), b.mao(1), 0.5),
      cabeca: () => b.E.cabeca,
      peito: () => mais(b.E.meioO, b.E.frenteP, 0.1),
    };
    return b.pose({});
  }

  /* ================= poses ================= */
  const mexe = (t, q = 0.006) => q * Math.sin(t * 2.1);
  const POSES = {
    parado: t => ({ quadril: 0.935 + mexe(t, 0.004), curva: 0.04 + mexe(t, 0.02) }),
    'olha-cima': t => ({ quadril: 0.935, inclina: -0.05, curva: -0.1 + mexe(t, 0.02), cabeca: [-0.62, 0, 0], maos: [[0.09, -0.52, 0.03], [0.09, -0.52, 0.03]] }),
    pensa: t => ({ quadril: 0.925, lado: 0.03, torce: -0.05, inclina: 0.02, curva: 0.1, cabeca: [0.16, 0.12, 0.12 + mexe(t, 0.03)], maos: [[-0.19, -0.22, 0.2], [-0.12, 0.03 + mexe(t, 0.008), 0.2]], cotovelo: 0.3, polos: [[1, -0.6, 1.1], [0.3, -1, 1.3]] }),
    comemora: t => ({ quadril: 0.93 + 0.02 * Math.abs(Math.sin(t * 6)), inclina: -0.08, curva: -0.1, cabeca: [-0.35, 0, 0], maos: [[0.2, 0.47 + mexe(t * 3, 0.03), 0.02], [0.2, 0.47 - mexe(t * 3, 0.03), 0.02]], pes: [[-0.17, 0, 0, 0], [0.17, 0, 0, 0]], cotovelo: 0.6 }),
    cansado: t => ({ quadril: 0.78, recuo: -0.15, inclina: 0.86, curva: 0.38 + 0.07 * Math.sin(t * 6), cabeca: [0.1, 0, 0], maos: [{ chao: [-0.16, 0.5, 0.17] }, { chao: [0.16, 0.5, 0.17] }], pes: [[-0.17, 0, 0, 0], [0.17, 0, 0, 0]], cotovelo: 0.9 }),
    desanima: t => ({ quadril: 0.915, inclina: 0.1, curva: 0.42 + mexe(t, 0.02), cabeca: [0.6, 0, 0], maos: [[0.0, -0.53, 0.13], [0.0, -0.53, 0.13]] }),
    senta: t => ({ quadril: 0.115, recuo: -0.2, inclina: 0.12, curva: 0.62 + mexe(t, 0.03), cabeca: [0.42, 0, 0], maos: [{ chao: [-0.03, 0.4, 0.33] }, { chao: [0.05, 0.36, 0.35] }], pes: [[-0.12, 0, 0.3, 0], [0.12, 0, 0.32, 0]], cotovelo: 0.8 }),
    ajoelha: t => ({ quadril: 0.47, inclina: 0.08, curva: 0.28 + mexe(t, 0.02), cabeca: [0.3, 0, 0], pes: [[-0.1, 0.07, -0.42, 1.25], [0.1, 0.07, -0.42, 1.25]], maos: [[-0.04, -0.45, 0.22], [-0.04, -0.45, 0.22]] }),
    empurra: t => ({ quadril: 0.72, recuo: -0.1, inclina: 0.62, curva: 0.08 + mexe(t * 4, 0.02), cabeca: [0.15, 0, 0], maos: [[-0.03, 0.12, 0.5], [-0.03, 0.12, 0.5]], pes: [[-0.09, 0, 0.18, 0], [0.09, 0, -0.52, 0.55]], cotovelo: 0.7 }),
    carrega: t => ({ quadril: 0.915, inclina: -0.07, curva: -0.02, maos: [[-0.03, -0.27, 0.33], [-0.03, -0.27, 0.33]], cotovelo: 0.5 + mexe(t, 0.02) }),
    aponta: t => ({ inclina: 0.02, gira: 0.2, maos: [[0.07, -0.53, 0.05], [0.02, 0.06 + mexe(t, 0.01), 0.55]] }),
    oferece: t => ({ quadril: 0.92, inclina: 0.12, curva: 0.06, cabeca: [0.12, 0, 0], maos: [[-0.1, -0.14, 0.4 + mexe(t, 0.01)], [-0.1, -0.14, 0.4 + mexe(t, 0.01)]] }),
    alcanca: t => ({ quadril: 0.985, inclina: 0.0, curva: -0.08, cabeca: [-0.55, 0, 0], maos: [[-0.09, 0.53 + mexe(t * 2, 0.01), 0.12], [-0.09, 0.53 + mexe(t * 2, 0.01), 0.12]], pes: [[-0.1, 0.045, 0, 0.5], [0.1, 0.045, 0, 0.5]] }),
    abraca: t => ({ quadril: 0.92, curva: 0.2 + mexe(t, 0.02), cabeca: [0.35, 0.1, 0], maos: [[-0.2, -0.1, 0.2], [-0.2, -0.19, 0.2]], cotovelo: 0.5, polos: [[1, -0.3, 1.2], [1, -0.3, 1.2]] }),
  };
  function pose(nome, t = 0, muda = {}) {
    if (!POSES[nome]) throw Error(`pose "${nome}" não existe: use ${Object.keys(POSES).join(', ')}`);
    return { ...PARADO, ...POSES[nome](t), ...muda };
  }
  /* mistura duas poses; mãos e pés presos a um ponto do mundo também se misturam */
  function misturar(A, B, u) {
    if (u <= 0) return A;
    if (u >= 1) return B;
    A = { ...PARADO, ...A }; B = { ...PARADO, ...B };
    const R = {}, num = (a, b) => (typeof a === 'number' ? lerp(a, b, u) : Array.isArray(a) && Array.isArray(b) && typeof a[0] === 'number' && !a.mix ? a.map((v, i) => lerp(v, b[i] || 0, u)) : { mix: [a, b, u] });
    for (const k in A) R[k] = k === 'maos' || k === 'pes' || k === 'polos' ? [0, 1].map(i => num(A[k][i], B[k][i])) : k === 'vira' ? A.vira + (((B.vira - A.vira + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * u : num(A[k], B[k]);
    return R;
  }
  /* sequência de poses: [[instante, pose], ...], com troca suave de "d" segundos antes de cada instante */
  function sequencia(t, lista, d = 0.45) {
    let P = lista[0][1];
    for (let i = 1; i < lista.length; i++) { const u = ease(lin(t, lista[i][0] - d, lista[i][0])); if (u <= 0) break; P = misturar(P, lista[i][1], u); }
    return P;
  }
  /* salto inteiro: agacha, sobe, cai e amortece. u de 0 a 1 */
  function pular(u, o = {}) {
    const { altura = 0.5, pos = [0, 0, 0], para = pos, vira = 0, bracos = 1 } = o, B = { ...PARADO, vira }, a0 = 0.3, a1 = 0.74;
    const agacha = { ...B, quadril: 0.56, recuo: -0.1, inclina: 0.62, curva: 0.2, cabeca: [-0.55, 0, 0], maos: [[0.1, -0.36, -0.34], [0.1, -0.36, -0.34]], cotovelo: 0.2 },
      cima = { ...B, quadril: 0.95, inclina: -0.04, curva: -0.12, cabeca: [-0.6, 0, 0], maos: [[0.0, 0.54 * bracos - 0.1 * (1 - bracos), 0.1], [-0.06, 0.55 * bracos - 0.1 * (1 - bracos), 0.12]], pes: [[-0.09, 0.03, -0.12, 0.8], [0.09, 0.0, 0.02, 0.9]] },
      queda = { ...B, quadril: 0.62, recuo: -0.08, inclina: 0.55, curva: 0.3, cabeca: [0.1, 0, 0], maos: [[0.26, -0.3, 0.2], [0.26, -0.3, 0.2]] };
    // no meio da troca os braços abrem para os lados, para a mão nunca passar na frente do rosto
    const abre = (P, u) => ({ ...P, maos: P.maos.map(m => mais(m, [0.34, 0, 0.12], Math.sin(Math.PI * clamp(u)))) });
    let P, y = 0, x = 0;
    if (u < a0) P = misturar(B, agacha, ease(clamp(u / (a0 * 0.78))));
    else if (u < a1) { const q = (u - a0) / (a1 - a0); y = altura * 4 * q * (1 - q); x = q; const s = ease(clamp((q - 0.7) / 0.3)) * 0.55; P = abre(misturar(misturar(agacha, cima, clamp(q / 0.22)), queda, s), q < 0.5 ? q / 0.22 : s); }
    else { const q = (u - a1) / (1 - a1); x = 1; P = q < 0.3 ? abre(misturar(misturar(cima, queda, 0.55), queda, q / 0.3), 0.55 + 0.45 * (q / 0.3)) : misturar(queda, B, ease((q - 0.3) / 0.7)); }
    return { ...P, pos: mais(entre(pos, para, x), [0, y, 0]) };
  }
  /* rota de pegadas em linha reta: cada item é onde um pé pisa, alternando esquerdo e direito */
  function pegadas(de, ate, passo = 0.36) {
    const d = menos(ate, de), n = Math.max(1, Math.round(tam(d) / passo));
    return Array.from({ length: n + 1 }, (_, i) => mais(de, d, i / n));
  }
  /* andar sobre pegadas: u = quantos passos já deu (0 a pegadas - 1). O pé de apoio não escorrega */
  function andar(rota, u, o = {}) {
    const n = rota.length - 1, q = clamp(u, 0, n), j = Math.min(n - 1, Math.floor(q)), f = q - j, em = i => rota[clamp(i, 0, n)];
    const d = menos(em(j + 1), em(j - (j ? 1 : 0))), vira = o.vira === undefined ? Math.atan2(d[0], d[2]) : o.vira, lado = [Math.cos(vira), 0, -Math.sin(vira)], par = o.par || 0;
    const pisa = i => mais(em(i), lado, ((i + par) % 2 ? 1 : -1) * 0.085), e = ease(f), sobe = Math.max(0, em(j + 1)[1] - em(j)[1]), a = pisa(j - 1), b = pisa(j + 1);
    const ar = j === 0 ? mais(pisa(0), lado, ((1 + par) % 2 ? 1 : -1) * 0.17) : a, pe = mais(entre(ar, b, e), [0, Math.sin(Math.PI * f) * (0.09 + sobe * 0.75) + 0, 0]);
    const parado = q >= n ? 1 : 0, livre = { mundo: parado ? b : pe, pitch: parado ? 0 : 0.55 * Math.sin(Math.PI * clamp(f * 1.6)) * (1 - f) - 0.25 * Math.sin(Math.PI * clamp((f - 0.5) * 2)) }, apoio = { mundo: pisa(j), pitch: 0 };
    const c0 = j ? entre(em(j - 1), em(j), 0.62) : em(0), c1 = entre(em(j), em(j + 1), 0.62), centro = entre(c0, c1, f), y = lerp(Math.min(em(j)[1], em(Math.max(0, j - 1))[1] + 0.12), Math.min(em(j + 1)[1], em(j)[1] + 0.12), ease(f)), esq = (j + 1 + par) % 2 === 0;
    const bal = Math.sin(Math.PI * (f - 0.5)) * (esq ? 1 : -1) * (parado ? 0 : 1), am = o.bracos === undefined ? 0.26 : o.bracos;
    const P = { ...PARADO, pos: [centro[0], y, centro[2]], vira, quadril: 0.89 + 0.026 * Math.sin(Math.PI * f) * (1 - parado), inclina: 0.07 + sobe * 0.3, curva: 0.05, gira: bal * 0.12, pes: esq ? [livre, apoio] : [apoio, livre], maos: [[0.07, -0.5 + 0.05 * Math.abs(bal), 0.05 - bal * am], [0.07, -0.5 + 0.05 * Math.abs(bal), 0.05 + bal * am]] };
    return { ...P, ...(o.muda || {}) };
  }

  /* ================= palco ================= */
  function palco(o = {}) {
    const D = motor.criar3dLiso(S), { chao = COR.chao, fundo = ['#0c0e17', '#090a11', '#07080d'], foco = {}, raio = 4.4 } = o;
    D.ambiente('palco');
    D.luz.ceu = o.ceu || '#272e44';
    D.luz.chao = '#12141d';
    Object.assign(D.luz.sol, { dir: uni(o.sol || [-0.5, 1, 0.62]), forca: 1.55, cor: [1, 0.92, 0.82], suave: 0.05 });
    D.luz.foco = { pos: [-2.6, 7.2, 4.2], alvo: [0, 0.8, 0], angulo: 26, suave: 0.6, ...foco };
    D.luz.raio = raio; D.luz.centro = [0, 1.6, 0];
    D.luz.paineis.forEach((p, i) => (p.forca *= i === 3 || i === 1 ? 2.4 : 0.8));
    D.nevoa.cor = '#07080d'; D.nevoa.de = 11; D.nevoa.ate = 19;
    if (chao) D.cena.malha(D.G.cilindro(16, 16, 0.1, 72), D.mat(chao, { rug: 0.5, desenho: (x, y, z) => 0.86 + 0.22 * D.ruido(x * 2.2, 0, z * 2.2) + 0.08 * D.ruido(x * 21, 0, z * 21) }), [0, -0.05, 0]);
    Object.assign(D.cam, { pos: [0, 2.1, 12], alvo: [0, 1.7, 0], fov: 36, sx: CX / 1080, sy: 0.5 });
    D.quadro = () => { S.fundo(S.degrade(0, 0, 0, 1920, fundo)); D.desenhar(); };
    return D;
  }
  const aditivo = fn => { const g = S.ctx; g.save(); g.globalCompositeOperation = 'lighter'; fn(g); g.restore(); };
  /* clarão macio em volta de um ponto do mundo */
  function halo(D, p, raio, cor = COR.luz, forca = 1) {
    if (forca <= 0) return;
    const [x, y] = D.projetar(p), [, y2] = D.projetar(mais(p, [0, raio, 0])), r = Math.max(2, Math.abs(y2 - y));
    aditivo(g => { g.globalAlpha = clamp(forca); g.fillStyle = S.degradeRadial(x, y, r, [[0, cor + 'dd'], [0.12, cor + '88'], [0.4, cor + '2a'], [1, cor + '00']]); g.fillRect(x - r, y - r, 2 * r, 2 * r); });
  }
  /* cone de luz visível no ar, de um ponto até um círculo no chão */
  function facho(D, de, ate, raio = 1, forca = 0.16, cor = '#ffe9c8') {
    const A = D.projetar(de), e = D.projetar(mais(ate, [-raio, 0, 0])), d = D.projetar(mais(ate, [raio, 0, 0])), m = D.projetar(ate);
    aditivo(g => {
      for (const [k, a] of [[1, 0.45], [0.72, 0.6]]) {
        const G = g.createLinearGradient(A[0], A[1], m[0], m[1]); G.addColorStop(0, cor); G.addColorStop(1, cor + '00');
        g.globalAlpha = clamp(forca * a); g.fillStyle = G; g.filter = 'blur(14px)'; g.beginPath(); g.moveTo(A[0] - 14, A[1]); g.lineTo(A[0] + 14, A[1]); g.lineTo(m[0] + (d[0] - m[0]) * k, d[1]); g.lineTo(m[0] + (e[0] - m[0]) * k, e[1]); g.fill();
      }
      g.filter = 'none';
    });
  }
  /* poeira parada no ar, que só aparece na luz */
  function poeira(t, o = {}) {
    const { n = 60, cor = '#ffe2b8', forca = 0.5, sobe = 10 } = o;
    aditivo(g => { for (let i = 0; i < n; i++) { const y = (((hash(i + 7) * 1920 - t * sobe * (0.5 + hash(i))) % 1920) + 1920) % 1920, x = hash(i + 90) * 1080 + 26 * Math.sin(t * 0.5 + i), a = forca * (0.25 + 0.75 * Math.sin(t * 0.9 + i * 2.3) ** 2) * (1 - Math.abs(x - 540) / 900); g.globalAlpha = clamp(a * 0.6); g.fillStyle = cor; g.beginPath(); g.arc(x, y, 1.4 + 2.4 * hash(i + 40), 0, 7); g.fill(); } });
  }
  /* escuro por cima de tudo: 1 apaga. É a passagem de tempo do formato */
  function apagar(v, cor = '#05060a') { if (v > 0) S.grupo({ alfa: v }, () => S.fundo(cor)); }
  /* multidão: n bonecos leves em arco, cada um na pose que a função devolver */
  function multidao(D, n, o = {}) {
    const B = Array.from({ length: n }, (_, i) => boneco(D, { cor: o.cor || COR.escuro, leve: true, escala: 0.94 + 0.12 * hash(i + 5) }));
    return { bonecos: B, pose(fn) { B.forEach((b, i) => { const P = fn(i, n); b.mostrar(!!P); if (P) b.pose(P); }); } };
  }

  /* ================= texto ================= */
  const espacado = (s, x, y, n, cor, alfa = 1, fonte = 'texto', esp = 0.12) => {
    const L = [...s], w = L.reduce((a, c) => a + S.medir(c, n, fonte) + n * esp, -n * esp);
    let q = x - w / 2;
    S.grupo({ alfa }, () => S.decorativo(() => L.forEach(c => { S.texto(c, q, y, { tam: n, fonte, cor }); q += S.medir(c, n, fonte) + n * esp; })));
    return w;
  };
  /* título espaçado, em até duas linhas. Pouco texto: ele só entra quando a imagem já disse */
  function titulo(o, t) {
    const L = o.texto.split('\n'), k = ramp(t, o.a, o.a + 0.5), s = ramp(t, o.b - 0.3, o.b), a = k * (1 - s);
    let m = 0;
    L.forEach((l, i) => {
      let n = 62;
      const w0 = [...l].reduce((q, c) => q + S.medir(c, n, 'titulo') + n * 0.06, 0);
      n = Math.min(n, (n * (Z.x1 - Z.x0 - 10)) / w0);
      m = Math.max(m, espacado(l, CX, Z.y0 + 74 + i * 86, n, i === L.length - 1 && L.length > 1 ? o.cor || COR.luz : COR.texto, a, 'titulo', 0.06));
    });
    if (k > 0.9 && !s) motor.registrar('título', CX - m / 2, Z.y0 + 14, CX + m / 2, Z.y0 + 14 + L.length * 86, o.texto.replace('\n', ' '));
  }
  /* contagem pequena no alto: DIA 3 */
  function contagem(rotulo, n, o = {}) {
    const { x = CX, y = Z.y0 + 60, alfa = 1, pulso = 0 } = o;
    if (alfa <= 0) return;
    S.grupo({ alfa }, () => {
      espacado(rotulo, x, y, 34, COR.apagado, 1, 'texto', 0.3);
      S.texto(n, x, y + 112, { tam: 116 * (1 + 0.08 * pulso), fonte: 'titulo', al: 'c', cor: COR.texto });
    });
  }
  /* nome curto de cada lado, no chão */
  function lado(texto, x, o = {}) {
    const { y = Z.y1 - 70, cor = COR.apagado, alfa = 1 } = o;
    if (alfa <= 0) return;
    const w = espacado(texto, x, y, 34, cor, alfa, 'texto', 0.16);
    if (alfa > 0.9) motor.registrar('cena', x - w / 2, y - 30, x + w / 2, y + 8, texto);
  }
  /* na capa o texto fica embaixo: o alto é da luz */
  function capa(linhas) {
    linhas.forEach((s, i) => {
      const forte = i === linhas.length - 1, n = Math.min(forte ? 150 : 90, (Z.x1 - Z.x0 - 20) / S.medir(s, 1, 'titulo'));
      S.texto(s, CX, Z.y1 - 110 + (i - linhas.length + 2) * 140, { tam: n, fonte: 'titulo', al: 'c', cor: forte ? COR.luz : COR.texto, contorno: COR.fundo, larg: 26 });
    });
  }
  const sons = {
    /* chave de luz do palco: liga ou desliga */
    chave: ({ tom, ruido }, t, o) => { ruido(t, 0.03, 0.5, 0.7, 0.4, p => (1 - p) ** 3); tom(t, o.f || 130, 60, 0.16, 0.12); },
    /* acorde quente e lento para a virada */
    calor: ({ tom }, t, o) => { const d = o.dur || 2.4; for (const [f, g] of [[130.8, 0.05], [196, 0.045], [261.6, 0.04], [329.6, 0.035], [523.2, 0.02]]) tom(t, f, f, d, g, 0, p => Math.min(1, p * 9) * (1 - p) ** 1.5); },
  };
  const kit = { ...S, S, ...motor.util, COR, CX, zona: Z, palco, boneco, multidao, pose, misturar, sequencia, pular, pegadas, andar, halo, facho, poeira, apagar, contagem, lado };
  return { ...base, titulo, capa, kit, sons, entrada: 'corte', trilha: { bpm: 72, prog: [[45, [0, 7, 12, 15]], [41, [0, 7, 12, 16]], [48, [0, 7, 11, 16]], [43, [0, 7, 14, 17]]], timbre: 'sino', bumbo: 0, chocalho: 0, baixo: 0.9 } };
};
