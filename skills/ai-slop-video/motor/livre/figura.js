/* FIGURA: gente desenhada sobre chapas.js. Esqueleto, rosto que vira e atua, mãos com dedos de verdade quando chegam perto.
   Nenhum personagem pronto: cada um nasce de uma FICHA. O que a ficha não diz é sorteado pela semente, então dois
   figurantes nunca saem iguais, e o mesmo figurante sai igual em todo quadro.

     const { ficha, pessoa, cabeca, mao, maoPerto, passo, atua } = X.figura;
     const ela = ficha({ sem: 4, idade: 'adulta', pele: '#8d5a3c', cabelo: { tipo: 'cacheado', cor: '#2a1a14' }, roupa: { tipo: 'casaco', cor: 'acento' } });
     pessoa(ela, 540, 1500, { ...passo(c.tl * 1.2), cara: { sorriso: 0.5 } }, 1.4);
     vive(ela, 540, 1500, [[0, 'espera'], [0.8, 'escuta', { lado: -1 }], [2, 'susto']], c.tl, { esc: 1.4 });   // atua no tempo (atuacao.js)

   PELE LISA É O PADRÃO, em qualquer idade e em qualquer acabamento: o volume é uma sombra chapada do lado oposto à luz.
   Risco no rosto só com hachuraNoRosto na ficha (0 a 1). Barba, bigode e rugas também só aparecem se a ficha pedir. */
import { atuacao } from './atuacao.js';
export function figura(X) {
  const { S, TAU, PI, clamp, lerp, hash, ru, rs, forma, risco, golpes, mancha, elipse, com, escuro, claro, mistura, ocupa } = X, { sin, cos, abs, hypot, sqrt, max, min, atan2, floor } = Math;
  const suave = u => ((u = clamp(u)), u * u * (3 - 2 * u));

  /* ---- vida ---- */
  /* 0 aberto, 1 fechado. Cada semente pisca no seu tempo, às vezes duas vezes seguidas */
  const piscar = (sem, t = S.t) => {
    const q = 2.6 + hash(sem, 3) * 1.8, k = floor(t / q), a = k * q + 0.4 + hash(sem, k + 9) * (q - 1), um = u => (u > 0 && u < 1 ? sin(u * PI) : 0);
    return clamp(max(um((t - a) / 0.19), hash(sem, k + 77) > 0.75 ? um((t - a - 0.26) / 0.17) : 0) * 1.25);
  };
  /* abertura da boca de quem fala. F.falar(c) segue cada sílaba, da voz ou da frase na tela; F.falar(c.t) mexe sem texto: use com c.falando */
  const falar = (t, sem = 1) => t && t.fala ? t.fala.abre : clamp(0.18 + 0.9 * ru(sem, t * 8.5) * (0.55 + 0.45 * sin(t * 23 + sem)), 0.05, 1);

  /* ---- membros ---- */
  /* onde fica o cotovelo ou o joelho entre a e b */
  function junta(a, b, l1, l2, lado) {
    const dx = b[0] - a[0], dy = b[1] - a[1], D = hypot(dx, dy) || 1, d = min(D, l1 + l2 - 0.5) || 1, u = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = sqrt(max(0, l1 * l1 - u * u)), ex = dx / D, ey = dy / D;
    return [a[0] + ex * u - ey * h * lado, a[1] + ey * u + ex * h * lado];
  }
  const normal = (p, q) => { const x = q[0] - p[0], y = q[1] - p[1], l = hypot(x, y) || 1; return [-y / l, x / l]; }, anda = (p, n, k) => [p[0] + n[0] * k, p[1] + n[1] * k];
  /* w = [largura no ombro, na junta, na ponta] · manga: 0 a 1 até o cotovelo, 1 a 2 até o punho */
  function membro(a, b, l1, l2, lado, w, cor, o = {}) {
    const D = hypot(b[0] - a[0], b[1] - a[1]);
    if (D > l1 + l2) { const k = (l1 + l2) / D; b = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
    const j = junta(a, b, l1, l2, lado), n1 = normal(a, j), n2 = normal(j, b), nj = [(n1[0] + n2[0]) / 2, (n1[1] + n2[1]) / 2];
    forma([anda(a, n1, w[0]), anda(j, nj, w[1]), anda(b, n2, w[2]), anda(b, n2, -w[2]), anda(j, nj, -w[1]), anda(a, n1, -w[0])], { cor, lw: o.lw || 4.6, h: o.h ?? 0.6, vol: 0.3, limpa: o.limpa });
    if (o.manga) {
      const u = o.manga, ate = u <= 1, f = ate ? [lerp(a[0], j[0], u), lerp(a[1], j[1], u)] : [lerp(j[0], b[0], u - 1), lerp(j[1], b[1], u - 1)], nf = ate ? n1 : n2, wf = (ate ? lerp(w[0], w[1], u) : lerp(w[1], w[2], u - 1)) * 1.28, c = q => [...q, 1];
      forma([anda(a, n1, w[0] * 1.06), ...(ate ? [] : [anda(j, nj, w[1] * 1.2)]), c(anda(f, nf, wf)), c(anda(f, nf, -wf)), ...(ate ? [] : [anda(j, nj, -w[1] * 1.2)]), anda(a, n1, -w[0] * 1.06)], { cor: o.corManga, lw: o.lw || 4.6, vol: 0.2 });
    }
    return { j, b, ang: atan2(b[1] - j[1], b[0] - j[0]) };
  }

  /* ---- mãos ----
     De longe, uma silhueta. Quando a mão passa de uns 60 px na tela, a mesma pose vira a mão desenhada dedo a dedo:
     close de mão com desenho mais pobre que o do rosto é o que mais denuncia o improviso.
     poses: solta punho aponta aberta pinca segura concha */
  const SIMPLES = {
    punho: [[[-4, -9], [8, -11], [18, -7], [20, 3], [14, 11], [0, 11], [-5, 6]], [[[17, -4], [9, -2]], [[18, 3], [10, 4]]]],
    aponta: [[[-4, -8], [10, -11], [38, -9], [40, -3], [18, -1], [18, 8], [4, 11], [-5, 6]], [[[16, 2], [8, 3]]]],
    aberta: [[[-4, -8], [8, -15], [15, -25], [20, -22], [15, -10], [33, -12], [35, -7], [19, -2], [35, 2], [33, 7], [17, 6], [28, 13], [24, 17], [8, 12], [-4, 8]], []],
    solta: [[[-4, -8], [8, -10], [12, -17], [17, -14], [15, -6], [26, -3], [27, 5], [18, 10], [2, 10], [-5, 6]], [[[25, 1], [15, 1]]]],
  };
  Object.assign(SIMPLES, { segura: SIMPLES.punho, pinca: SIMPLES.solta, concha: SIMPLES.solta });
  function mao(p, ang, pose = 'solta', cor, s = 1, lado = 1, o = {}) {
    if (!SIMPLES[pose]) throw Error(`pose de mão "${pose}" não existe: ${Object.keys(SIMPLES).join(', ')}`);
    if (!o.simples && s * S.esc * 34 > 62) return maoPerto(p, ang, pose, { cor, tam: s * 21, lado, antebraco: 0, lw: 1.9, ...o });
    com({ x: p[0], y: p[1], r: ang, s, sy: lado }, () => { const [P, R] = SIMPLES[pose]; forma(P, { cor, lw: 3, vol: 0.2, h: 0, limpa: 1, passo: 6 }); forma(elipse(-3, 0, 7, 6.4, 8), { cor, lw: 0, vol: 0, h: 0 }); for (const r of R) risco(r, 2.4, 0.6); });
  }
  /* dedo: caminho de juntas, com largura que afina, unha e dobras */
  function dedo(J, w0, w1, o) {
    const n = J.length, E = [], D = [];
    for (let i = 0; i < n; i++) {
      const a = J[max(0, i - 1)], b = J[min(n - 1, i + 1)], k = normal(a, b), u = i / (n - 1), w = lerp(w0, w1, u) * (i > 0 && i < n - 1 ? 1.05 : 1);
      E.push(anda(J[i], k, w)); D.push(anda(J[i], k, -w));
    }
    const a = J[n - 2], b = J[n - 1], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, ex = (b[0] - a[0]) / l, ey = (b[1] - a[1]) / l, k = [-ey, ex], ponta = [b[0] + ex * w1 * 0.95, b[1] + ey * w1 * 0.95],
      canto = q => [b[0] + ex * w1 * 0.62 + k[0] * w1 * 0.72 * q, b[1] + ey * w1 * 0.62 + k[1] * w1 * 0.72 * q];
    forma([...E, canto(1), ponta, canto(-1), ...D.reverse()], { ...o.pele, passo: 5, vol: 0.3 });
    if (o.unha) {
      const c = [b[0] + ex * w1 * 0.12 + k[0] * w1 * o.unha * 0.12, b[1] + ey * w1 * 0.12 + k[1] * w1 * o.unha * 0.12], q = (u, v) => [c[0] + ex * u * w1 + k[0] * v * w1, c[1] + ey * u * w1 + k[1] * v * w1];
      forma([q(-0.42, -0.46), q(0.3, -0.52), q(0.62, 0), q(0.3, 0.52), q(-0.42, 0.46), q(-0.55, 0)], { cor: o.corUnha, lw: 0.39 * (o.pele.lw || 4.4), vol: 0, h: 0, limpa: 1, passo: 4 });
      if (o.brilho) risco([q(-0.22, -0.2), q(0.2, -0.22)], w1 * 0.1, w1 * 0.04, { modo: claro(o.corUnha, 0.5) });
    }
    for (const i of o.dobras || []) { const p = J[i], q = normal(J[i - 1], J[min(n - 1, i + 1)]), w = lerp(w0, w1, i / (n - 1)) * 0.55; risco([anda(p, q, w), [p[0] + ex * w * 0.18, p[1] + ey * w * 0.18], anda(p, q, -w)], w * 0.16, 0, { meio: 1, modo: o.vinco }); if (o.dorso) risco([anda([p[0] - ex * w * 0.45, p[1] - ey * w * 0.45], q, w * 0.7), anda([p[0] - ex * w * 0.4, p[1] - ey * w * 0.4], q, -w * 0.7)], w * 0.12, 0, { meio: 1, modo: o.vinco }); }
  }
  const caminho = (x, y, a, L, dobra) => { const J = [[x, y]]; let an = a; for (let i = 0; i < L.length; i++) { an += dobra[i] || 0; x += cos(an) * L[i]; y += sin(an) * L[i]; J.push([x, y]); } return J; };
  /* p: punho · ang: para onde a mão aponta · tam: comprimento da palma na medida local · lado: -1 espelha (polegar embaixo)
     dorso: true mostra as costas da mão (unhas), false a palma · dedos: { i: [abre, dobra] } muda um dedo · objeto: fn desenhada
     entre a palma e os dedos ("segura", "pinca"), com a origem no ponto de pega e 1 unidade = 1 palma · velho 0 a 1 · punhoCor manga */
  function maoPerto(p, ang, pose = 'solta', o = {}) {
    const tam = o.tam || 100, cor = o.cor || '#b57a55', dorso = o.dorso ?? (pose !== 'concha'), vinco = o.vinco || mistura(cor, S.tinta, 0.5), velho = o.velho || 0, abre = o.abre ?? 1,
      pele = { cor, sombra: escuro(cor, 0.84), lw: o.lw || 4.4, h: o.hachura || 0, limpa: !o.hachura }, cobre = { ...pele, lw: 0, vol: 0 },
      base = { pele, vinco, dorso, corUnha: o.corUnha || mistura(claro(cor, 0.34), '#d98a7c', 0.18), brilho: S.esc * tam > 190 };
    // indicador, médio, anelar, mínimo: base, comprimento, largura
    const D = [[0.93, -0.31, 0.74, 0.118], [0.99, -0.085, 0.84, 0.122], [0.95, 0.14, 0.77, 0.115], [0.85, 0.345, 0.58, 0.098]], F = [0.44, 0.31, 0.25],
      extra = i => (o.dedos && o.dedos[i]) || [0, 0], vivo = i => rs(o.sem || 5, S.t * 0.9 + i * 7) * 0.018;
    const esticado = (i, a, d, curto = 1) => { const [x, y, l, w] = D[i], [ea, ed] = extra(i); dedo(caminho(x, y, a * abre + ea + vivo(i), F.map(f => f * l * curto), [0, d + ed, (d + ed) * 1.1]), w, w * 0.8, { ...base, unha: dorso ? (i < 2 ? -1 : 1) : 0, dobras: [1, 2] }); };
    const cobreBase = (i, a = 0) => { const [x, y, , w] = D[i]; forma([[x - 0.16, y - w * 0.84], [x + 0.1 * cos(a), y - w * 0.78 + 0.1 * sin(a)], [x + 0.1 * cos(a), y + w * 0.78 + 0.1 * sin(a)], [x - 0.16, y + w * 0.84]], { ...cobre, passo: 5 }); };
    /* dedo dobrado, visto de fora: nó, falange e a ponta que volta para a palma */
    const dobrado = (i, x = 0) => { const y = D[i][1] * 0.98, w = D[i][3] * 1.12, f = 0.98 - abs(i - 1) * 0.035 - (i === 3 ? 0.05 : 0) + x; forma([[f - 0.44, y - w * 0.9], [f - 0.06, y - w], [f + 0.09, y - w * 0.55], [f + 0.1, y + w * 0.5], [f - 0.05, y + w], [f - 0.44, y + w * 0.9], [f - 0.53, y]], { ...pele, passo: 5, vol: 0.24 }); risco([[f - 0.12, y - w * 0.62], [f - 0.09, y], [f - 0.12, y + w * 0.62]], 0.022, 0, { meio: 1, modo: vinco }); };
    const palma = P => forma(P || [[-0.12, -0.27], [0.2, -0.36], [0.55, -0.43], [0.9, -0.42], [1.04, -0.12], [1.0, 0.2], [0.88, 0.42], [0.5, 0.44], [0.15, 0.34], [-0.12, 0.26]], { ...pele, vol: 0.15 });
    const polegar = (x, y, a, l, d, unha = 1) => { dedo(caminho(x, y, a, [l * 0.42, l * 0.34, l * 0.24], [0, d, d]), 0.16, 0.112, { ...base, unha: dorso ? unha : 0, dobras: [2] }); };
    const tendoes = () => { if (dorso) for (let i = 0; i < 4; i++) { const [x, y] = D[i]; risco([[x - 0.02, y], [lerp(x, 0.3, 0.55), lerp(y, 0.02, 0.5)]], 0.02 + velho * 0.02, 0, { modo: vinco }); golpes([[x - 0.08, y - 0.05, 1.3, 0.1, 0.02], [x - 0.02, y - 0.045, 1.4, 0.09, 0.02]], vinco); } else { risco([[0.86, -0.36], [0.62, -0.1], [0.24, 0.02]], 0.028, 0.006, { modo: vinco }); risco([[0.84, 0.36], [0.72, 0.06], [0.78, -0.22]], 0.026, 0.006, { modo: vinco }); risco([[0.42, -0.34], [0.36, -0.04], [0.12, 0.16]], 0.03, 0.006, { modo: vinco }); } };
    /* sozinha no quadro, a mão vem com o antebraço, que sai pela borda; pulso cortado parece luva */
    const ante = o.antebraco ?? 2.6;
    com({ x: p[0], y: p[1], r: ang, s: tam, sy: o.lado || 1, un: tam }, () => {
      const objeto = (x, y) => o.objeto && com({ x, y }, o.objeto);
      if (o.punhoCor) forma([[-0.5, -0.36, 1], [-0.12, -0.33, 1], [-0.1, 0.33, 1], [-0.5, 0.36, 1]], { cor: o.punhoCor, lw: 5 });
      else if (!ante) { // presa a um braço: cobre a emenda e continua as duas bordas, sem tampa no pulso
        forma([[-0.42, -0.2], [0.05, -0.23], [0.05, 0.23], [-0.42, 0.2]], { ...cobre, passo: 5 });
        for (const q of [-1, 1]) risco([[-0.26, q * 0.225], [0.02, q * 0.255]], 0.045, 0.045);
      } else forma([[-ante, -0.23 - ante * 0.05, 1], [-0.05, -0.25], [-0.05, 0.25], [-ante, 0.23 + ante * 0.05, 1]], pele);
      if (pose === 'punho' || pose === 'segura') {
        palma([[-0.12, -0.27], [0.2, -0.38], [0.6, -0.45], [0.92, -0.4], [0.98, 0], [0.86, 0.42], [0.45, 0.45], [0.1, 0.33], [-0.12, 0.26]]);
        if (pose === 'segura') objeto(0.72, 0);
        for (const i of [3, 2, 1, 0]) dobrado(i);
        polegar(0.22, -0.36, 0.02, pose === 'segura' ? 0.86 : 0.8, pose === 'segura' ? 0.42 : 0.5, -1);
        forma([[0.02, -0.33], [0.3, -0.44], [0.4, -0.3], [0.2, -0.16]], { ...cobre, passo: 5 });
      } else if (pose === 'aponta') {
        palma([[-0.12, -0.27], [0.2, -0.38], [0.6, -0.45], [0.92, -0.42], [0.96, 0], [0.84, 0.42], [0.45, 0.45], [0.1, 0.33], [-0.12, 0.26]]);
        for (const i of [3, 2, 1]) dobrado(i, -0.05);
        esticado(0, -0.05, 0.04, 1.08); cobreBase(0);
        polegar(0.24, -0.34, 0.12, 0.78, 0.42, -1);
        forma([[0.04, -0.33], [0.32, -0.42], [0.4, -0.26], [0.2, -0.14]], { ...cobre, passo: 5 });
      } else if (pose === 'pinca') {
        /* o indicador faz um arco por cima e desce até a ponta do polegar; os outros três abrem atrás, em leque */
        const [ax, ay] = o.alvo || [1.5, -0.3], [x, y, , w] = D[0];
        for (const i of [3, 2, 1]) esticado(i, [0, -0.34, -0.12, 0.1][i], 0.13 + i * 0.05, 0.92);
        palma(); for (const i of [1, 2, 3]) cobreBase(i, 0);
        objeto(ax, ay);
        const b0 = [0.3, -0.3];
        dedo([b0, [lerp(b0[0], ax, 0.42), lerp(b0[1], ay, 0.42) + 0.1], [lerp(b0[0], ax, 0.72), lerp(b0[1], ay, 0.72) + 0.17], [ax - 0.1, ay + 0.12]], 0.16, 0.108, { ...base, unha: 0, dobras: [2] });
        dedo([[x - 0.05, y - 0.02], [lerp(x, ax, 0.42), ay - 0.36], [lerp(x, ax, 0.86), ay - 0.36], [ax - 0.02, ay - 0.12]], w * 1.05, w * 0.82, { ...base, unha: dorso ? -1 : 0, dobras: [1, 2] });
        forma([[x - 0.2, y - w * 0.9], [x + 0.04, y - w * 1.05], [x + 0.1, y + w * 0.4], [x - 0.12, y + w * 0.9]], { ...cobre, passo: 5 });
        forma([[0.08, -0.26], [0.26, -0.4], [0.46, -0.36], [0.5, -0.16], [0.24, -0.06]], { ...cobre, passo: 5 });
      } else if (pose === 'concha') {
        /* de perfil, oferecendo ou recebendo: dedos juntos que sobem; o que está na mão entra por "objeto" */
        for (const i of [3, 2, 1]) { const [, , l, w] = D[i]; dedo(caminho(0.78, 0.12 - i * 0.045, -0.12 - i * 0.035, F.map(f => f * l * 1.08), [0, -0.3, -0.34]), w, w * 0.8, { ...base, unha: 0, dobras: [] }); }
        objeto(0.72, -0.16);
        forma([[-0.12, -0.2], [0.22, -0.1], [0.56, 0.0], [0.86, 0.0], [0.94, 0.14], [0.8, 0.27], [0.4, 0.34], [0.1, 0.32], [-0.12, 0.26]], { ...pele, vol: 0.2 });
        { const [, , l, w] = D[0]; dedo(caminho(0.8, 0.13, -0.08, F.map(f => f * l * 1.12), [0, -0.3, -0.34]), w, w * 0.8, { ...base, unha: 0, dobras: [1, 2] }); forma([[0.6, 0.03], [0.92, 0.0], [0.93, 0.22], [0.6, 0.24]], { ...cobre, passo: 5 }); }
        polegar(0.24, 0.0, -0.42, 0.74, 0.26, 0); forma([[0.06, -0.12], [0.3, -0.12], [0.38, 0.06], [0.2, 0.2], [0.04, 0.14]], { ...cobre, passo: 5 });
      } else {
        const solta = pose === 'solta', A = solta ? [-0.1, 0.0, 0.08, 0.18] : [-0.24, -0.06, 0.1, 0.3], B = solta ? [0.16, 0.2, 0.24, 0.26] : [0.02, 0.01, -0.01, -0.03];
        polegar(0.26, -0.33, (solta ? -0.55 : -0.92) * abre, 0.86, solta ? 0.28 : 0.16, 1);
        for (const i of [3, 2, 1, 0]) esticado(i, A[i], B[i], solta ? 0.96 : 1);
        palma(); for (const i of [0, 1, 2, 3]) cobreBase(i, A[i] * abre);
        forma([[0.06, -0.27], [0.24, -0.42], [0.44, -0.44], [0.56, -0.34], [0.3, -0.12]], { ...cobre, passo: 5 });
        tendoes();
      }
      if (!o.punhoCor) forma([[-0.3, -0.215], [0.02, -0.225], [0.1, 0], [0.02, 0.225], [-0.3, 0.215]], { ...cobre, passo: 5 });
      if (velho) golpes([...Array(floor(10 * velho))].map((_, i) => [0.15 + 0.6 * hash(i, 71), -0.25 + 0.5 * hash(i, 72), 1.2 + rs(i, 3) * 0.3, 0.09, 0.016]), vinco);
      if (S.esc * tam > 90 && o.zona !== false) ocupa(o.zona || 'mão', [-0.1, -0.6, 1.8, 1.1], 'mao');
    });
  }
  /* sapato bota descalco sandalia: ponta para a direita, sola em y = 0 */
  function pe(p, ang, tipo = 'sapato', cor = 'escuro', s = 1, lado = 1, pele = '#9a6a4a') {
    com({ x: p[0], y: p[1], r: ang, s, sx: lado }, () => {
      if (tipo === 'bota') forma([[-15, -58], [14, -60], [15, -24], [36, -14], [40, 0], [34, 5, 1], [-16, 5, 1], [-17, -20]], { cor, lw: 4.6 });
      else if (tipo === 'descalco') { forma([[-13, -14], [4, -16], [22, -10], [33, -5], [32, 3], [-12, 4]], { cor: pele, lw: 3.6, h: 0.3 }); golpes([[26, -8, 0.4, 7, 2.4], [22, -9, 0.4, 7, 2.4]]); }
      else if (tipo === 'sandalia') { forma([[-20, 1], [-17, -3], [36, -3], [41, 2], [35, 8], [-16, 8]], { cor, lw: 3.4, h: 0 }); forma([[-15, -2], [-14, -15], [2, -17], [18, -13], [30, -8], [35, -2], [30, 0]], { cor: pele, lw: 3.4, h: 0.2 }); risco([[20, -1], [10, -15], [-2, -2]], 7, 5, { modo: cor }); }
      else { forma([[-15, -18], [4, -20], [22, -12], [38, -6], [40, 3, 1], [-15, 4, 1], [-17, -4]], { cor, lw: 4.2, h: 0.7 }); risco([[-14, 0], [38, 0]], 3, 2, { modo: 'corte' }); }
    });
  }

  /* ---- cabeça: uma meia-esfera. yaw vira para o lado, pitch para cima e para baixo; medidas em raios da cabeça ---- */
  function esfera(q) {
    const a = q.yaw || 0, b = q.pitch || 0, ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
    const f = (x, y, z) => { if (z === undefined) z = sqrt(max(0.04, 1 - x * x - y * y * 0.8)) * 0.94; const x1 = x * ca + z * sa, z1 = -x * sa + z * ca; return [x1, y * cb + z1 * sb, z1 * cb - y * sb]; };
    f.fx = x => clamp(cos(a + Math.asin(clamp(x, -0.98, 0.98)) * 0.95), 0.18, 1);
    f.a = a; f.b = b;
    return f;
  }
  /* yaw pitch roll · olho: [x, y] para onde olha · abre (abreE, abreD) · sobr altura da sobrancelha (sobrE, sobrD) · bravo -1 pena a 1 raiva
     sorriso -1 a 1 · boca 0 a 1 aberta · larg · torto · feliz 0 a 1 olho que ri · pisca 0 a 1 manda na piscada · estica */
  const NEUTRO = { yaw: 0, pitch: 0, roll: 0, olho: [0, 0], abre: 0.82, sobr: 0, bravo: 0, sorriso: 0.15, boca: 0, larg: 0.34, torto: 0, feliz: 0 };
  /* mistura duas caras: atua(a, b, u). A troca é rápida (até 0,2 s), com os olhos na frente da cabeça */
  const atua = (a, b, u) => { const o = {}; a = { ...NEUTRO, ...a }; b = { ...NEUTRO, ...b }; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, (b[k] || [0, 0])[i], u)) : typeof a[k] === 'number' ? lerp(a[k], b[k] ?? a[k], u) : u < 0.5 ? a[k] : b[k]; return o; };

  /* jeito do olho: alto (altura), inclina (canto de fora sobe ou cai), pesa (pálpebra que desce), funda. "ponto" e "risco" são outro desenho */
  const OLHOS = { redondo: {}, amendoa: { alto: 0.74, inclina: -0.34, afina: 1.7 }, caido: { alto: 0.84, inclina: 0.4, pesa: 0.16 }, pesado: { alto: 0.92, pesa: 0.36, dobra: 1 }, miudo: { alto: 0.92, escala: 0.68 }, largo: { alto: 0.66, escala: 1.2, afina: 1.3 }, ponto: { so: 1 }, risco: { so: 1 } };
  function olhoSimples(h, F, q, lado) {
    const E = F.olho, o = h(lado * E.x, E.y), pis = clamp((q.pisca ?? piscar(F.sem)) + (q.feliz || 0)), r = E.tam * 0.42, g = q.olho || [0, 0], fx = h.fx(lado * E.x), ab = clamp((q['abre' + (lado < 0 ? 'E' : 'D')] ?? q.abre) / 0.82, 0.2, 1.4);
    if (o[2] < 0.02) return;
    const cx = o[0] + g[0] * r * 0.8 * fx, cy = o[1] + g[1] * r * 0.7;
    if (pis > 0.5 || E.tipo === 'risco') { const c = (q.feliz || 0) > 0.3 ? -1 : E.tipo === 'risco' ? -0.5 : 0.7; risco([[cx - r * 1.5 * fx, cy - c * r * 0.3], [cx, cy + c * r * 0.7], [cx + r * 1.5 * fx, cy - c * r * 0.3]], E.tam * 0.26, E.tam * 0.2); return; }
    forma(elipse(cx, cy, r * fx, r * 1.3 * ab, 10), { tinta: true, h: 0 });
    forma(elipse(cx - r * 0.3, cy - r * 0.5, r * 0.3, r * 0.34, 7), { cor: 'branco', lw: 0, vol: 0, limpa: 1 });
    risco([[o[0] - r * 1.5 * fx, o[1] - r * 1.7 * ab], [o[0], o[1] - r * 2.1 * ab], [o[0] + r * 1.5 * fx, o[1] - r * 1.7 * ab]], E.tam * 0.1, 0.004, { modo: escuro(F.pele, 0.62), meio: 1 });
  }
  function olho(h, F, q, lado) {
    if (OLHOS[F.olho.tipo || 'redondo'].so) return olhoSimples(h, F, q, lado);
    const E = F.olho, o = h(lado * E.x, E.y), fx = h.fx(lado * E.x);
    if (o[2] < 0.02) return;
    const rx = E.tam * fx, ry = E.tam * E.alto, inc = (E.inclina || 0) * ry * lado, afina = E.afina || 1, pesa = 1 - (E.pesa || 0) * 0.62, pis = q.pisca ?? piscar(F.sem), ab = clamp((q['abre' + (lado < 0 ? 'E' : 'D')] ?? q.abre) * (1 - pis), 0, 1.15), fel = q.feliz || 0, [cx, cy] = o, arco = x => Math.pow(max(0, 1 - x * x), 0.5 * afina),
      top = x => -ry * (2 * ab * pesa - 1) * arco(x) + inc * x, bot = x => ry * (1 - 1.7 * fel) * arco(x) + inc * x, xs = [-1, -0.8, -0.45, 0, 0.45, 0.8, 1], aberto = ab - fel * 0.8 > 0.13;
    forma(elipse(cx, cy - ry * 0.04, rx * 1.16, ry * 1.12, 10), { cor: E.palpebra || escuro(F.pele, 0.88), lw: 0, vol: 0, limpa: 1 });
    if (aberto) {
      const P = xs.map(x => [cx + x * rx, cy + top(x)]).concat(xs.slice(1, -1).reverse().map(x => [cx + x * rx, cy + max(bot(x), top(x) + 0.01)])), g = q.olho || [0, 0],
        ix = cx + clamp(g[0], -1.1, 1.1) * rx * 0.5 + sin(h.a) * rx * 0.12, iy = cy + clamp(g[1], -1.1, 1.1) * ry * 0.42, ir = E.tam * E.iris * (q.iris || 1);
      forma(P, { cor: 'branco', lw: 1.9, vol: 0, limpa: 1, dentro: () => {
        const perto = S.esc * E.tam > 30;
        forma(elipse(ix, iy, ir * lerp(1, fx, 0.8), ir, 12), perto ? { cor: E.cor, lw: 3, vol: 0, limpa: 1 } : { tinta: true, h: 0 });
        if (perto) { golpes([...Array(18)].map((_, i) => { const a = (i / 18) * TAU + 0.2; return [ix + cos(a) * ir * 0.94, iy + sin(a) * ir * 0.94, a + PI, ir * (0.28 + 0.2 * hash(i, 4)), ir * 0.12]; }), escuro(E.cor, 0.6)); forma(elipse(ix, iy, ir * 0.54 * lerp(1, fx, 0.8), ir * 0.54, 10), { tinta: true, h: 0 }); }
        const b1 = ir * 0.32;
        forma(elipse(ix - ir * 0.34, iy - ir * 0.4, b1, b1 * 1.1, 7), { cor: 'branco', lw: 0, vol: 0, limpa: 1 });
        forma(elipse(ix + ir * 0.36, iy + ir * 0.36, b1 * 0.42, b1 * 0.42, 6), { cor: 'branco', lw: 0, vol: 0, limpa: 1 });
        mancha([[cx - rx, cy + top(-1) - 0.02], [cx, cy + top(0) - 0.02], [cx + rx, cy + top(1) - 0.02], [cx + rx * 0.9, cy + top(0.9) + ry * 0.28], [cx, cy + top(0) + ry * 0.3], [cx - rx * 0.9, cy + top(-0.9) + ry * 0.28]], '#6b5a56', 0.28);
        if (q.agua) forma(elipse(cx, cy + ry * 0.92, rx * 0.8, ry * 0.32 * q.agua, 8), { cor: q.corAgua || 'branco', lw: 1.5, vol: 0, limpa: 1 });
      } });
    }
    const up = xs.map(x => [cx + x * rx * 1.08, cy + (aberto ? top(x) : lerp(top(x), -ry * 0.45 * arco(x), clamp(fel * 1.6)))]);
    risco(lado < 0 ? up.slice().reverse() : up, E.tam * 0.16 * E.lapis, E.tam * 0.3 * E.lapis);
    if (E.cilios) golpes([0.55, 0.85, 1.05].map((x, i) => [cx + lado * x * rx, cy + top(min(x, 0.98)), lado > 0 ? -0.75 + i * 0.28 : PI + 0.75 - i * 0.28, E.tam * 0.42, E.tam * 0.16]));
    if (E.olheira) risco([[cx - rx * 0.9, cy + ry * 1.05], [cx, cy + ry * 1.4], [cx + rx * 0.9, cy + ry * 1.05]], E.tam * 0.14, 0, { meio: 1, modo: escuro(F.pele, 0.72) });
    if (ab > 0.3) risco([[cx - rx * 0.86, cy - ry * 1.14 - inc * 0.86], [cx, cy - ry * 1.32], [cx + rx * 0.86, cy - ry * 1.14 + inc * 0.86]], E.tam * (E.dobra ? 0.2 : 0.1), 0, { meio: 1, modo: escuro(F.pele, 0.62) });
    if (E.pesa > 0.2 && aberto) forma([[cx - rx * 1.05, cy + top(-1)], [cx - rx * 0.5, cy + top(-0.5)], [cx, cy + top(0)], [cx + rx * 0.5, cy + top(0.5)], [cx + rx * 1.05, cy + top(1)], [cx + rx * 0.6, cy - ry * 1.02], [cx, cy - ry * 1.16], [cx - rx * 0.6, cy - ry * 1.02]], { cor: E.palpebra || escuro(F.pele, 0.8), lw: 1.6, vol: 0, limpa: 1 });
  }
  function sobrancelha(h, F, q, lado) {
    const E = F.olho, B = F.sobrancelha, br = q.bravo || 0, y = E.y - E.tam * E.alto * 1.45 - B.alta - 0.11 * (q.sobr || 0) - ((lado < 0 ? q.sobrE : q.sobrD) || 0) * 0.13,
      P = [[E.x - E.tam * 1.05, y + br * 0.13 + (br < 0 ? br * 0.1 : 0)], [E.x - E.tam * 0.1, y - 0.05 + br * 0.02], [E.x + E.tam * 1.15, y + 0.02 - br * 0.07 - (br < 0 ? br * 0.08 : 0)]].map(([x, yy]) => h(lado * x, yy, 0.93));
    if (P[1][2] > 0.02) risco(P, B.grossa, 0.02, { modo: B.cor || 'tinta' });
  }
  function boca(h, F, q) {
    const w = (q.larg ?? 0.34) * F.boca.larg, k = q.sorriso || 0, b = clamp(q.boca || 0), y = F.boca.y, tt = (q.torto || 0) * 0.09, xs = [-1, -0.55, 0, 0.55, 1],
      cu = xs.map(x => h(x * w, y - k * 0.13 * x * x - b * 0.04 + tt * x, 0.86)), cd = xs.map(x => h(x * w * 0.98, y - k * 0.13 * x * x + (1 - x * x) * (b * 0.5 + k * 0.05) + tt * x, 0.86));
    if (b > 0.06) {
      forma(cu.map((v, i) => [v[0], v[1], i === 0 || i === 4 ? 1 : 0]).concat(cd.slice(1, -1).reverse()), { cor: '#3a140f', lw: 3.4, vol: 0, limpa: 1, dentro: () => {
        const m = cu[2], B = cd[2], hh = B[1] - m[1];
        if (!q.semDente) forma([[m[0] - w * 1.1, m[1] - 0.2], [m[0] + w * 1.1, m[1] - 0.2], [cu[4][0], cu[4][1] + 0.04], [m[0], m[1] + min(0.13, hh * 0.4)], [cu[0][0], cu[0][1] + 0.04]], { cor: 'branco', lw: 2, vol: 0, limpa: 1 });
        if (b > 0.22) forma(elipse(B[0], B[1] + 0.02, w * 0.62, hh * 0.42, 8), { cor: '#c25d52', lw: 2, vol: 0.2, limpa: 1 });
      } });
    } else {
      if (F.boca.tipo === 'cheia') forma([[cu[0][0], cu[0][1]], [cu[1][0], cu[1][1] - 0.05], [cu[2][0], cu[2][1] - 0.03], [cu[3][0], cu[3][1] - 0.05], [cu[4][0], cu[4][1]], [cd[3][0], cd[3][1] + 0.09], [cd[2][0], cd[2][1] + 0.12], [cd[1][0], cd[1][1] + 0.09]], { cor: mistura(F.pele, '#a63a3a', 0.34), lw: 1.6, vol: 0.12, limpa: 1 });
      risco(cu.map((v, i) => [v[0], (v[1] + cd[i][1]) / 2]), F.boca.tipo === 'fina' ? 0.036 : 0.055, F.boca.tipo === 'fina' ? 0.03 : 0.045);
      for (const l of [0, 4]) if (F.boca.canto) risco([[cu[l][0], cu[l][1] - 0.04], [cu[l][0] + (l ? 0.03 : -0.03), cu[l][1] + 0.05]], 0.03, 0.006, { modo: escuro(F.pele, 0.6) });
    }
    if (F.boca.labio && F.boca.tipo !== 'cheia' && b <= 0.06) risco([h(-w * 0.45, y + 0.12, 0.86), h(0, y + 0.15, 0.86), h(w * 0.45, y + 0.12, 0.86)], 0.05, 0, { meio: 1, modo: F.boca.labio === true ? escuro(F.pele, 0.78) : F.boca.labio });
  }
  /* contorno que acompanha a virada da cabeça */
  const rosto = (h, P) => P.map(([x, y, k]) => { const s = sin(h.a), u = clamp((y + 0.5) / 1.4); return [x * (1 - 0.06 * abs(s)) + s * 0.13 * u, y + sin(h.b) * 0.14 * (y > 0 ? 1 : 0.4), k]; });
  const espelha = P => P.concat(P.slice().reverse().filter(q => abs(q[0]) > 0.001).map(q => [-q[0], q[1], q[2]]));
  /* a pele do rosto. S.tapa desligado = cena noturna: o tom já é o ambiente, então a pele escurece junto */
  function pele(F, P, o = {}) {
    const H = F.hachuraNoRosto, c = S.tapa ? F.pele : escuro(F.pele, 0.86);
    return H ? forma(P, { cor: c, lw: 5.2, vol: 0.13, h: H, ...o }) : forma(P, { cor: c, sombra: escuro(c, 0.85), luz: [1, 0.12], lw: 4.6, vol: 0.15, ...o, limpa: 1, h: 0 });
  }
  function orelha(F, h, lado) {
    if (h.a * lado > 0.55) return;
    const o = h(lado * F.rosto.larg, 0.06, -0.02);
    forma(elipse(o[0], o[1], 0.17 * (F.orelha || 1) * clamp(1 - h.a * lado * 0.6, 0.4, 1.25), 0.23 * (F.orelha || 1), 8), { cor: S.tapa ? F.pele : escuro(F.pele, 0.86), lw: 4, limpa: 1 });
    risco([[o[0] + lado * 0.05, o[1] - 0.09], [o[0] - lado * 0.03, o[1]], [o[0] + lado * 0.03, o[1] + 0.08]], 0.035, 0.01, { modo: escuro(F.pele, 0.6) });
  }
  const cabelos = (F, P, o = {}) => forma(P, { cor: F.cabelo.cor, lw: 4.4, h: 1, ...o });
  const fios = (F, L) => { const c = F.cabelo.luz || claro(F.cabelo.cor, 0.22); for (const P of L) risco(P, 0.035, 0.008, { modo: c }); };
  /* atrás do rosto */
  function cabeloAtras(F, h) {
    const t = F.cabelo.tipo, L = F.rosto.larg, s = sin(h.a), v = F.cabelo.vol;
    if (t === 'coque') cabelos(F, elipse(-s * 0.4, -1.2, 0.36 * v, 0.32 * v, 9));
    /* cacho é feito de rolos que se encavalam: um contorno só, ondulado, vira boné */
    if (t === 'cacheado') { const n = 15; for (let i = 0; i < n; i++) { const a = PI * 0.9 + (i / (n - 1)) * PI * 1.2, k = v * (1 + 0.09 * hash(F.sem, i)), r = 0.3 + 0.07 * hash(F.sem + 3, i); cabelos(F, elipse(cos(a) * 1.06 * k - s * 0.1, -0.3 + sin(a) * 0.86 * k, r, r * 0.94, 9), { vol: 0.16 }); } cabelos(F, elipse(-s * 0.1, -0.36, 1.06 * v, 0.9 * v, 12), { lw: 0, vol: 0, h: 0 }); }
    const solto = y => (ARR * (y + 0.5) ** 2) * 0.34 + sin(S.t * 1.7 + F.sem + y) * 0.03; // ponta do cabelo chega depois da cabeça
    if (t === 'afro') { const n = 26; cabelos(F, [...Array(n)].map((_, i) => { const a = (i / n) * TAU, k = v * (1.02 + 0.07 * (i % 2) + 0.05 * hash(F.sem, i)); return [cos(a) * 1.42 * k - s * 0.1 + ARR * 0.08, -0.46 + sin(a) * 1.2 * k]; }), { vol: 0.16 }); golpes([...Array(26)].map((_, i) => { const a = hash(F.sem, i + 5) * TAU, d = 0.9 + 0.36 * hash(F.sem, i + 40); return [cos(a) * d * v * 1.05, -0.46 + sin(a) * d * v * 0.92, a + 1.4, 0.16, 0.05]; }), F.cabelo.luz || claro(F.cabelo.cor, 0.22)); }
    if (t === 'ondulado') { const k = 7, P = [[-1.02 * L, -0.2], [-0.62, -1.13], [0.62, -1.13], [1.02 * L, -0.2]]; for (let i = 0; i <= k; i++) { const y = -0.1 + (1.7 * i) / k; P.push([L * (1.14 + (i % 2 ? 0.16 : -0.02)) + solto(y), y]); } for (let i = k; i >= 0; i--) { const y = -0.1 + (1.7 * i) / k; P.push([-L * (1.14 + (i % 2 ? 0.16 : -0.02)) + solto(y), y]); } cabelos(F, P); for (const l of [-1, 1]) for (const d of [0.78, 0.96]) risco([0, 1, 2, 3, 4, 5].map(i => { const y = 0.1 + 0.28 * i; return [l * L * (d + (i % 2 ? 0.1 : 0)) + solto(y), y]; }), 0.04, 0.012, { modo: F.cabelo.luz || claro(F.cabelo.cor, 0.22) }); }
    if (t === 'rabo') { const X0 = -s * 0.7 + (abs(s) < 0.2 ? 0.75 : 0), y0 = -0.86, d = X0 >= 0 ? 1 : -1; cabelos(F, [[X0 - d * 0.1, y0 - 0.12], [X0 + d * 0.42, y0 - 0.2], [X0 + d * 0.74 + solto(0) * 1.6, y0 + 0.4], [X0 + d * 0.62 + solto(0.6) * 1.9, y0 + 1.2], [X0 + d * 0.44 + solto(1) * 1.9, y0 + 1.6, 1], [X0 + d * 0.36 + solto(0.4) * 1.5, y0 + 0.8], [X0 + d * 0.2, y0 + 0.24]]); forma(elipse(X0 + d * 0.06, y0 + 0.02, 0.14, 0.17, 8), { cor: F.cabelo.fita || 'acento', lw: 3 }); }
    if (t === 'trancas') for (const l of [-1, 1]) for (let i = 0; i < 6; i++) { const y = 0.34 + i * 0.25; cabelos(F, elipse(l * L * (1.02 + 0.02 * i) + solto(y), y, 0.19 - i * 0.012, 0.17, 8), { lw: 3.4 }); if (i === 5) forma(elipse(l * L * 1.13 + solto(y), y + 0.17, 0.1, 0.09, 7), { cor: F.cabelo.fita || 'acento', lw: 3 }); }
    if (/liso|coque|longo|chanel/.test(t)) { const b = { liso: 0.62, coque: 0.35, longo: 1.75, chanel: 0.8 }[t], ab = t === 'longo' ? 1.18 : t === 'coque' ? 0.9 : 1.1, m = solto(b); cabelos(F, [[-1.04 * L, 0.3], [-1.07 * L, -0.5], [-0.6, -1.13], [0.6, -1.13], [1.07 * L, -0.5], [1.04 * L, 0.3], [ab * L + m, b], [ab * 0.5 + m, b + 0.08], [-ab * 0.5 + m, b + 0.08], [-ab * L + m, b]]); }
  }
  /* na frente da testa */
  function cabeloFrente(F, h) {
    const t = F.cabelo.tipo, L = F.rosto.larg, f = (x, y) => h(x, y, sqrt(max(0, 1.02 - x * x - y * y * 0.86))).slice(0, 2);
    if (t === 'nenhum') return;
    if (t === 'calvo') { for (const l of [-1, 1]) if (h.a * l < 0.7) cabelos(F, elipse(h(l * 0.98 * L, -0.12, 0)[0], -0.16, 0.17, 0.34, 8)); return; }
    if (t === 'raspado') { cabelos(F, [f(0, -0.56), f(-0.5, -0.5), f(-0.84, -0.22), [-1.0 * L, 0.02], [-1.0 * L, -0.45], [-0.6, -0.98], [0, -1.08], [0.6, -0.98], [1.0 * L, -0.45], [1.0 * L, 0.02], f(0.84, -0.22), f(0.5, -0.5)], { vol: 0.1 }); return; }
    if (t === 'cacheado') {
      const rolo = (x, y, r, k) => { cabelos(F, elipse(x, y, r, r * 0.92, 9), { lw: 3.2, vol: 0.2, h: 0.4 }); const c = F.cabelo.luz || claro(F.cabelo.cor, 0.24), g = hash(F.sem + 9, k) * 1.4 - 2.6; risco([0, 0.7, 1.4, 2.1].map((u, i) => [x + cos(g + u) * r * (0.62 - i * 0.05), y + sin(g + u) * r * (0.58 - i * 0.05)]), 0.03, 0.01, { modo: c }); };
      cabelos(F, [f(0, -0.62), f(-0.5, -0.5), f(-0.8, -0.24), [-1.02 * L, 0], [-1.05 * L, -0.5], [-0.62, -1.06], [0, -1.16], [0.62, -1.06], [1.05 * L, -0.5], [1.02 * L, 0], f(0.8, -0.24), f(0.5, -0.5)], { lw: 0, vol: 0 });
      for (let i = 0; i < 6; i++) rolo(-0.78 + i * 0.31, -0.98 + 0.3 * ((i - 2.5) / 2.5) ** 2 + 0.05 * hash(F.sem, i + 40), 0.24, i);
      for (let i = 0; i < 7; i++) { const u = (i - 3) / 3, q = f(u * 0.84, -0.66 + 0.36 * u * u); rolo(q[0], q[1] - 0.06 + 0.06 * hash(F.sem, i + 60), 0.2 + 0.04 * hash(F.sem, i + 70), i + 10); }
      return;
    }
    if (t === 'tigela' || t === 'franja') {
      const y = t === 'tigela' ? -0.3 : -0.2, dente = t === 'franja' ? 0.07 : 0.015, P = [[-1.06 * L, t === 'tigela' ? 0.12 : 0.3], [-1.08 * L, -0.5], [-0.66, -1.06], [0, -1.18], [0.66, -1.06], [1.08 * L, -0.5], [1.06 * L, t === 'tigela' ? 0.12 : 0.3], [0.9 * L, y + 0.06, 1]];
      for (let i = 0; i <= 8; i++) { const q = f(0.76 - 0.19 * i, y); P.push([q[0], q[1] + (i % 2 ? dente : -dente), 1]); }
      cabelos(F, [...P, [-0.9 * L, y + 0.06, 1]]); fios(F, [...Array(8)].map((_, i) => { const x = -0.7 + 0.2 * i, q = f(x, y - 0.05); return [[q[0], q[1]], [q[0] * 0.8, q[1] - 0.3], [q[0] * 0.4, -0.98]]; })); return;
    }
    if (t === 'topete' || t === 'espetado') {
      const P = [f(-0.78, -0.22), [-1.02 * L, 0.02], [-1.04 * L, -0.45]], e = t === 'espetado', n = e ? 6 : 1;
      if (e) for (let i = 0; i < n; i++) { const a = PI + 0.5 + (i / (n - 1)) * (PI - 1), k = 1.44 + 0.2 * hash(F.sem, i); P.push([cos(a - 0.17) * 0.98 * L, -0.12 + sin(a - 0.17) * 0.98], [cos(a) * k + ARR * 0.15, -0.12 + sin(a) * k, 1]); }
      else P.push([-0.78, -0.98], [-0.5, -1.4], [0.1, -1.56 + 0.02 * sin(S.t * 3)], [0.66 + ARR * 0.1, -1.4], [0.74, -1.12]);
      cabelos(F, [...P, [1.04 * L, -0.45], [1.02 * L, 0.02], f(0.78, -0.22), f(0.4, -0.52), f(-0.1, -0.56), f(-0.5, -0.46)]); fios(F, [-0.4, -0.1, 0.2, 0.45].map(x => [f(x, -0.6), [x * 1.1, -0.9], [x + 0.14, -1.24]])); return;
    }
    /* três nascentes de cabelo e a altura do topo mudam a silhueta; o crânio nunca é chato */
    const r = F.cabelo.risca, top = -1.17 - 0.24 * hash(F.sem, 31) * F.cabelo.vol, nas = F.cabelo.nascente ?? floor(hash(F.sem, 32) * 3), d = r < 0 ? -1 : 1;
    const B = nas === 1 ? [f(d * 0.72, -0.44), f(d * 0.3, -0.52), f(-d * 0.24, -0.36), f(-d * 0.62, -0.12), f(-d * 0.86, 0.02)] : nas === 2 ? [f(-0.8, -0.3), f(-0.56, -0.56), f(0, -0.68), f(0.56, -0.56), f(0.8, -0.3)] : [f(-0.74, -0.24), f(r - 0.4, -0.46), f(r, -0.6), f(r + 0.4, -0.44), f(0.74, -0.2)];
    if (nas === 1 && d > 0) B.reverse();
    const domo = [[-1.0 * L, 0.04], [-1.06 * L, -0.45], [-0.84 * L, -0.92], [-0.45 * L, (top - 1.08) / 2 - 0.03], [r * 0.2, top], [0.45 * L, (top - 1.08) / 2 - 0.03], [0.84 * L, -0.92], [1.06 * L, -0.45], [1.0 * L, 0.04]];
    cabelos(F, [...domo, ...B.slice().reverse()], { lw: 0 });
    /* contorno só onde o cabelo encontra o rosto: linha em volta de tudo vira touca */
    risco([domo[0], ...B, domo[8]], 0.05, 0.05);
    risco(domo, 0.06, 0.08);
    fios(F, [...Array(7)].map((_, i) => { const l = i % 2 ? 1 : -1, u = i / 6, a = f(clamp(r + l * (0.12 + 0.55 * u), -0.8, 0.8), -0.58 + 0.26 * u * u); return [[a[0], a[1] - 0.03], [lerp(a[0], l * 0.5, 0.5), a[1] - 0.24], [lerp(a[0], l * 0.62, 0.7), -0.92 + 0.12 * u]]; }));
  }
  /* até onde o nariz desce na tela; com a cabeça baixa ele cai sobre a boca, e aí quem desce é a boca */
  const PE_NARIZ = { botao: 0.09, largo: 0.14, arrebitado: 0.07, comprido: 0.18, adunco: 0.18, triangulo: 0.09, reto: 0.12 };
  const baseNariz = (F, h) => { const N = F.nariz, w = 0.11 * N.larg; return h(0, 0.12 + 0.16 * N.comp, 1.12 + 0.14 * N.salta)[1] + (N.tipo === 'batata' ? w * 1.7 + 0.02 : N.tipo === 'redondo' ? max(w * 1.25, 0.1) + 0.02 : PE_NARIZ[N.tipo]); };
  const topoBoca = (F, h, q) => { const cheia = F.boca.tipo === 'cheia' && clamp(q.boca || 0) <= 0.06; return h(0, F.boca.y - clamp(q.boca || 0) * 0.04, 0.86)[1] - (cheia ? 0.06 : 0.03); };
  const desceBoca = (F, h, q) => F.bigode ? 0 : clamp(baseNariz(F, h) + 0.035 - topoBoca(F, h, q), 0, 0.26);
  function nariz(F, h) {
    const N = F.nariz, w = 0.11 * N.larg, c = mistura(F.pele, '#c4552f', 0.16), l = escuro(F.pele, 0.55), n = h(0, 0.12 + 0.16 * N.comp, 1.12 + 0.14 * N.salta);
    if (N.tipo === 'botao') { risco([[n[0] - w, n[1] - 0.03], [n[0] - w * 0.7, n[1] + 0.05], [n[0], n[1] + 0.07], [n[0] + w * 0.7, n[1] + 0.05], [n[0] + w, n[1] - 0.03]], 0.045, 0.045, { modo: l }); return; }
    const narina = () => { for (const s of [-1, 1]) if (h.a * s > -0.5) forma(elipse(n[0] + s * w * 0.6, n[1] + 0.045, w * 0.24, 0.022, 6), { cor: l, lw: 0, vol: 0, limpa: 1 }); }, asa = s => risco([[n[0] + s * w * 1.0, n[1] - 0.07], [n[0] + s * w * 1.42, n[1]], [n[0] + s * w * 1.05, n[1] + 0.07]], 0.04, 0.012, { modo: l });
    const virado = sin(h.a) >= 0 ? 1 : -1, alto = h(0, F.olho.y - 0.04, 1);
    if (N.tipo === 'largo') { forma([[n[0] - w * 0.6, n[1] - 0.12], [n[0] + w * 0.6, n[1] - 0.12], [n[0] + w * 1.7, n[1] - 0.01], [n[0] + w * 1.2, n[1] + 0.09], [n[0], n[1] + 0.11], [n[0] - w * 1.2, n[1] + 0.09], [n[0] - w * 1.7, n[1] - 0.01]], { cor: c, lw: 0, vol: 0.2, limpa: 1 }); asa(-1.15); asa(1.15); risco([[n[0] - w * 0.6, n[1] + 0.09], [n[0], n[1] + 0.12], [n[0] + w * 0.6, n[1] + 0.09]], 0.04, 0.03, { modo: l }); narina(); return; }
    if (N.tipo === 'arrebitado') { forma([[n[0] - w * 0.4, n[1] - 0.14], [n[0] + w * 0.4, n[1] - 0.14], [n[0] + w * 1.1, n[1] - 0.05], [n[0] + w * 0.7, n[1] + 0.05], [n[0] - w * 0.7, n[1] + 0.05], [n[0] - w * 1.1, n[1] - 0.05]], { cor: c, lw: 0, vol: 0.2, limpa: 1 }); risco([[n[0] - w * 1.05, n[1] - 0.04], [n[0] - w * 0.5, n[1] + 0.05], [n[0], n[1] + 0.02], [n[0] + w * 0.5, n[1] + 0.05], [n[0] + w * 1.05, n[1] - 0.04]], 0.038, 0.038, { modo: l }); narina(); return; }
    if (N.tipo === 'comprido' || N.tipo === 'adunco') { const g = N.tipo === 'adunco' ? 1 : 0, k = virado, m = [lerp(alto[0], n[0], 0.45) + k * w * (g ? 0.95 : 0.2), lerp(alto[1], n[1], 0.45)], p = [n[0] + k * w * (g ? 0.5 : 0.3), n[1] + 0.1]; forma([[alto[0] - w * 0.34, alto[1]], [alto[0] + w * 0.34, alto[1]], [m[0] + w * 0.42, m[1]], [p[0] + w * 0.95, p[1] - 0.05], [p[0] + w * 0.3, p[1] + 0.07], [p[0] - w * 0.5, p[1] + 0.03], [p[0] - w * 1.15, p[1] - 0.04], [m[0] - w * 0.6, m[1]]], { cor: c, lw: 0, vol: 0.26, limpa: 1 }); risco([[alto[0] + k * w * 0.4, alto[1]], [m[0] + k * w * 0.4, m[1]], [p[0] + k * w * 0.95, p[1] - 0.05], [p[0] + k * w * 0.1, p[1] + 0.07], [p[0] - k * w * 0.7, p[1] + 0.02], [p[0] - k * w * 1.1, p[1] - 0.05]], 0.042, 0.03, { modo: l }); return; }
    if (N.tipo === 'batata') { forma(elipse(n[0], n[1] - 0.01, w * 2.1, w * 1.7, 11), { cor: mistura(c, '#c4552f', 0.12), lw: 3, vol: 0.24, limpa: 1 }); mancha(elipse(n[0] - w * 0.7, n[1] - w * 0.7, w * 0.5, w * 0.36, 7), claro(c, 0.4), 0.8); asa(-1.5); return; }
    if (N.tipo === 'triangulo') { forma([[n[0], n[1] - 0.2, 1], [n[0] + w * 1.3, n[1] + 0.07, 1], [n[0] - w * 1.3, n[1] + 0.07, 1]], { cor: c, lw: 2.6, vol: 0.3, limpa: 1 }); return; }
    const a = h(0, -0.05, 1), r = N.tipo === 'redondo';
    forma(r ? elipse(n[0], n[1], w * 1.5, w * 1.25, 9) : [[a[0] - w * 0.6, a[1]], [a[0] + w * 0.6, a[1]], [n[0] + w * 1.25, n[1] - 0.04], [n[0] + w * 0.8, n[1] + 0.09], [n[0] - w * 0.8, n[1] + 0.09], [n[0] - w * 1.25, n[1] - 0.03]], { cor: c, lw: r ? 3 : 0, vol: 0.24, limpa: 1 });
    risco([[n[0] - w * 1.2, n[1] - 0.02], [n[0] - w * 0.8, n[1] + 0.08], [n[0], n[1] + 0.1], [n[0] + w * 0.8, n[1] + 0.08], [n[0] + w * 1.2, n[1] - 0.02]], 0.045, 0.045, { modo: l });
  }
  const CORTE = { redondo: [[0, -1], [0.56, -0.88], [0.92, -0.36], [0.96, 0.2], [0.78, 0.66], [0.42, 0.95], [0, 1.02]], comprido: [[0, -1], [0.54, -0.9], [0.84, -0.42], [0.86, 0.2], [0.72, 0.74], [0.42, 1.12], [0, 1.22]], quadrado: [[0, -0.98], [0.62, -0.9], [0.92, -0.4], [0.94, 0.3], [0.86, 0.76], [0.5, 1.04], [0, 1.08]], coracao: [[0, -1], [0.62, -0.9], [0.96, -0.4], [0.93, 0.12], [0.66, 0.62], [0.28, 0.98], [0, 1.06]], pera: [[0, -1.04], [0.5, -0.92], [0.86, -0.42], [0.98, 0.16], [1.06, 0.58], [0.76, 0.98], [0, 1.1]],
    oval: [[0, -1.02], [0.48, -0.9], [0.78, -0.42], [0.8, 0.16], [0.64, 0.7], [0.34, 1.04], [0, 1.12]], queixo: [[0, -0.98], [0.56, -0.88], [0.86, -0.4], [0.84, 0.2], [0.8, 0.72], [0.62, 1.12], [0.3, 1.3], [0, 1.3]], triangulo: [[0, -0.98], [0.68, -0.9], [1.02, -0.42], [0.92, 0.08], [0.6, 0.72], [0.3, 1.02], [0, 1.1]], largo: [[0, -0.86], [0.7, -0.78], [1.08, -0.3], [1.14, 0.22], [0.98, 0.64], [0.56, 0.86], [0, 0.92]], gota: [[0, -1.12], [0.34, -0.98], [0.62, -0.5], [0.86, 0.06], [0.98, 0.5], [0.72, 0.94], [0, 1.06]] };
  /* chapéus: palha boina coco gorro capuz cartola lenco viseira. cor, fita */
  function chapeu(F, h, atras) {
    const C = F.chapeu, t = C.tipo, c = C.cor || 'acento', fi = C.fita || 'escuro', L = F.rosto.larg, s = sin(h.a) * 0.12, b = sin(h.b) * 0.12, q = { cor: c, lw: 4.6, h: 0.9, vol: 0.2 };
    if (atras) { if (t === 'capuz') forma([[-1.3 * L, 0.9], [-1.4 * L, -0.3], [-0.9, -1.24], [0, -1.5], [0.9, -1.24], [1.4 * L, -0.3], [1.3 * L, 0.9], [0.6, 1.24], [-0.6, 1.24]], q); if (t === 'palha' || t === 'coco') forma(elipse(s, -0.66 + b, (t === 'palha' ? 1.85 : 1.35) * L, 0.3, 16), { ...q, cor: escuro(c, 0.7) }); return; }
    const aba = (w, y, a) => forma([[-w * L + s, y + 0.1], [-w * 0.6 + s, y - 0.09], [0 + s, y - 0.13], [w * 0.6 + s, y - 0.09], [w * L + s, y + 0.1], [w * 0.55 + s, y + a], [s, y + a * 1.3], [-w * 0.55 + s, y + a]], q);
    if (t === 'palha') { forma([[-0.86, -0.56], [-0.8, -1.12], [-0.4, -1.4], [0.4, -1.4], [0.8, -1.12], [0.86, -0.56]].map(p => [p[0] * L + s, p[1] + b]), { ...q, dentro: () => { const m = escuro(c, 0.7); for (let i = 0; i < 4; i++) { const y = -1.24 + i * 0.16 + b, w = [0.62, 0.78, 0.84, 0.88][i] * L; risco([[-w + s, y - 0.05], [s, y + 0.05], [w + s, y - 0.05]], 0.028, 0.028, { modo: m }); for (let k = -3; k <= 3; k++) { const u = (k + (i % 2) * 0.5) / 3.6, x = u * w + s; risco([[x, y + 0.02 - 0.08 * u * u], [x + 0.06, y + 0.14 - 0.08 * u * u]], 0.024, 0.01, { modo: m }); } } } }); risco([[-0.88 * L + s, -0.7 + b], [s, -0.62 + b], [0.88 * L + s, -0.7 + b]], 0.17, 0.17, { modo: fi }); aba(1.85, -0.56 + b, 0.13); }
    else if (t === 'coco') { forma([[-0.9, -0.5], [-0.86, -1.06], [-0.4, -1.44], [0.4, -1.44], [0.86, -1.06], [0.9, -0.5]].map(p => [p[0] * L + s, p[1] + b]), q); risco([[-0.9 * L + s, -0.62 + b], [s, -0.54 + b], [0.9 * L + s, -0.62 + b]], 0.15, 0.15, { modo: fi }); aba(1.32, -0.5 + b, 0.1); }
    else if (t === 'cartola') { forma([[-0.78, -0.52, 1], [-0.84, -1.82, 1], [0, -1.9], [0.84, -1.82, 1], [0.78, -0.52, 1]].map(p => [p[0] * L + s, p[1] + b, p[2]]), q); risco([[-0.8 * L + s, -0.68 + b], [s, -0.6 + b], [0.8 * L + s, -0.68 + b]], 0.2, 0.2, { modo: fi }); aba(1.3, -0.5 + b, 0.1); }
    else if (t === 'boina') { forma([[-1.0 * L, -0.42], [-1.24 * L, -0.9], [-0.6, -1.3], [0.4, -1.32], [1.3 * L, -1.02], [1.34 * L, -0.7], [0.9 * L, -0.46], [0, -0.58]].map(p => [p[0] + s, p[1] + b]), q); forma(elipse(0.1 + s, -1.33 + b, 0.08, 0.07, 7), q); }
    else if (t === 'gorro') { forma([[-1.03 * L, -0.4], [-1.0 * L, -0.96], [-0.5, -1.5], [ARR * 0.2, -1.66], [0.5, -1.5], [1.0 * L, -0.96], [1.03 * L, -0.4]].map(p => [p[0] + s, p[1] + b]), { ...q, mat: 'la', grao: 0.2 }); forma([[-1.08 * L, -0.28], [-1.08 * L, -0.58], [0, -0.72], [1.08 * L, -0.58], [1.08 * L, -0.28], [0, -0.42]].map(p => [p[0] + s, p[1] + b]), { ...q, cor: fi }); }
    else if (t === 'viseira') { forma([[-1.0 * L, -0.46], [-0.96 * L, -1.0], [-0.4, -1.3], [0.4, -1.3], [0.96 * L, -1.0], [1.0 * L, -0.46], [0, -0.6]].map(p => [p[0] + s, p[1] + b]), q); const d = sin(h.a) >= 0 ? 1 : -1; forma([[d * 0.1, -0.62], [d * 0.96 * L, -0.6], [d * 1.75, -0.38], [d * 1.6, -0.28], [d * 0.8, -0.4], [-d * 0.5, -0.46]].map(p => [p[0] + s, p[1] + b]), { ...q, cor: fi }); }
    else if (t === 'lenco') { forma([[-1.06 * L, 0.3], [-1.12 * L, -0.5], [-0.6, -1.18], [0.6, -1.18], [1.12 * L, -0.5], [1.06 * L, 0.3], h(0.72, -0.34).slice(0, 2), h(0, -0.62).slice(0, 2), h(-0.72, -0.34).slice(0, 2)], q); const d = h.a > 0 ? -1 : 1; forma([[d * 0.9, 0.1], [d * 1.5 + ARR * 0.3, 0.3 + 0.04 * sin(S.t * 2)], [d * 1.36 + ARR * 0.3, 0.66], [d * 0.96, 0.34]], q); }
    else if (t === 'capuz') { forma([[-1.24 * L, 0.6], [-1.24 * L, -0.4], [-0.7, -1.16], [0.7, -1.16], [1.24 * L, -0.4], [1.24 * L, 0.6], [0.92 * L, 0.7], h(0.86, -0.3).slice(0, 2), h(0.4, -0.66).slice(0, 2), h(-0.4, -0.66).slice(0, 2), h(-0.86, -0.3).slice(0, 2), [-0.92 * L, 0.7]], q); }
    else throw Error(`chapéu "${t}" não existe: palha, boina, coco, gorro, capuz, cartola, lenco, viseira`);
  }
  let ARR = 0; // quanto as pontas soltas estão atrasadas neste desenho
  function pintaRosto(h, q, F) {
    const E = F.olho;
    /* no corpo inteiro a nuca vem antes do tronco: cabelo comprido desenhado por cima do peito vira barba */
    if (q.so !== 'frente') { if (F.chapeu) chapeu(F, h, true); if (F.atras) F.atras(h, q, F); cabeloAtras(F, h); }
    if (q.so === 'atras') return;
    for (const l of [-1, 1]) orelha(F, h, l);
    pele(F, rosto(h, espelha(CORTE[F.rosto.corte].map(([x, y]) => [x * F.rosto.larg, y * F.rosto.alto]))));
    for (const l of [-1, 1]) { const o = h(l * 0.58, 0.36); if (o[2] > 0.1) mancha(elipse(o[0], o[1], 0.2 * h.fx(l * 0.6), 0.13, 8), F.rubor, 0.34 + 0.4 * (q.cora || 0)); }
    /* ruga e marca saem num tom da própria pele, nunca em tinta preta */
    if (F.rugas) { const c = escuro(F.pele, 0.68), w = 0.02 + 0.02 * F.rugas; for (const l of [-1, 1]) { risco([h(l * 0.2, 0.32), h(l * 0.38, 0.46), h(l * 0.43, 0.64)], w * 1.3, 0.006, { modo: c }); for (const d of [-0.06, 0.02, 0.1]) risco([h(l * (E.x + E.tam * 1.25), E.y + d), h(l * (E.x + E.tam * 1.7), E.y + d * 1.7)], w, 0.004, { modo: c }); } risco([h(-0.3, -0.5), h(0, -0.47), h(0.3, -0.5)], w, 0, { meio: 1, modo: c }); }
    for (const l of h.a > 0 ? [1, -1] : [-1, 1]) olho(h, F, q, l);
    for (const l of [-1, 1]) sobrancelha(h, F, q, l);
    if (F.sardas) golpes([...Array(14)].map((_, i) => { const l = i % 2 ? 1 : -1, o = h(l * (0.28 + 0.34 * hash(i, 1)), 0.18 + 0.22 * hash(i, 2)); return [o[0], o[1], 0.4, 0.035, 0.035]; }), escuro(F.pele, 0.62));
    if (F.barba) { const b = F.barba, n = 13; cabelos({ ...F, cabelo: { ...F.cabelo, cor: b.cor || F.cabelo.cor } }, rosto(h, [[-0.86, 0.1], [-0.5, 0.42], [0, 0.36], [0.5, 0.42], [0.86, 0.1], ...[...Array(n)].map((_, i) => { const u = i / (n - 1), y = 0.62 + (b.tam || 0.5) * Math.pow(sin(u * PI), 0.6); return [lerp(0.86, -0.86, u) * (1 - 0.25 * sin(u * PI)), y + (i % 2 ? 0.05 : -0.03)]; })])); }
    nariz(F, h);
    if (F.bigode) for (const l of h.a > 0 ? [1, -1] : [-1, 1]) { const g = F.bigode.tam || 1, m = h(0, 0.44, 1.02), e = h(l * 0.5 * g, 0.5, 0.86); cabelos(F, [[m[0], m[1] - 0.06], [lerp(m[0], e[0], 0.6), m[1] - 0.07], [e[0], e[1], 1], [lerp(m[0], e[0], 0.5), m[1] + 0.12 * g], [m[0], m[1] + 0.06]]); }
    const db = desceBoca(F, h, q); boca(db ? Object.assign((...a) => { const p = h(...a); p[1] += db; return p; }, h) : h, F, q);
    cabeloFrente(F, h);
    if (F.oculos) { const c = F.oculos.cor || 'tinta', p = []; for (const l of [-1, 1]) { const o = h(l * E.x, E.y); if (o[2] < 0.05) continue; p.push(o); forma(elipse(o[0], o[1], max(E.tam * 1.5, 0.24) * h.fx(l * E.x), max(E.tam * 1.55, 0.25), 12), { vazia: true, lw: 4.4, h: 0 }); } if (p.length === 2) risco([[p[0][0] + 0.2 * h.fx(E.x), p[0][1] - 0.04], h(0, E.y - 0.1, 1.05), [p[1][0] - 0.2 * h.fx(E.x), p[1][1] - 0.04]], 0.05, 0.05, c === 'tinta' ? {} : { modo: c }); }
    if (F.chapeu) chapeu(F, h);
    if (F.brinco) for (const l of [-1, 1]) if (h.a * l < 0.5) { const o = h(l * F.rosto.larg, 0.3, 0); forma(elipse(o[0] + l * 0.06 + ARR * 0.1, o[1] + 0.12, 0.07, 0.1, 8), { cor: F.brinco === true ? 'acento' : F.brinco, lw: 2.6 }); }
    if (F.frente) F.frente(h, q, F); // chapéu, brinco, tiara: desenhe com h(x, y, z)
  }
  function cabeca(F, x, y, q = {}, esc = 1) {
    q = { ...NEUTRO, ...F.cara, ...q };
    ARR = clamp(q.arrasto || 0, -1.6, 1.6);
    com({ x, y, r: q.roll || 0, s: esc, sem: F.sem * 3 + 1 }, () => com({ y: -F.R * 0.92, s: F.R, un: F.R, sx: 1 - (q.estica || 0) * 0.5, sy: 1 + (q.estica || 0) }, () => {
      (F.pinta || pintaRosto)(esfera(q), q, F);
      if (q.so !== 'atras' && S.esc > 42 && F.zona !== false && !S.silh) ocupa(F.nome ? `rosto de ${F.nome}` : 'rosto', [-0.95 * F.rosto.larg, -0.95, 1.9 * F.rosto.larg, 2], 'rosto'); // rosto miúdo de multidão não conta
    }));
  }

  /* ---- ficha ---- */
  const PELES = ['#f0c9a4', '#e2ab80', '#c98a5e', '#a9693f', '#85502f', '#5f3823'], CABELOS = ['#1f1714', '#38241a', '#5b3a22', '#8d5a2c', '#b9853f', '#a63f22', '#8f8a86', '#d8d2c6'];
  const TIPOS = ['liso', 'cacheado', 'coque', 'curto', 'longo', 'chanel', 'afro', 'ondulado', 'rabo', 'trancas', 'tigela', 'franja', 'topete', 'espetado', 'raspado', 'calvo'];
  /* porte: o corpo como silhueta. Larguras em pontos, com o tronco de 118: ombro, cintura, quadril, barriga, pescoço, perna, tronco */
  const PORTES = { medio: [42, 33, 34, 0, 10, 1, 1], magro: [35, 25, 27, -2, 16, 1.08, 1.04], forte: [56, 40, 34, 2, 6, 0.96, 1.08], redondo: [42, 50, 46, 12, 5, 0.86, 1], pera: [34, 34, 50, 3, 10, 0.96, 1], comprido: [36, 27, 29, 0, 20, 1.2, 1.12], baixo: [42, 38, 38, 4, 6, 0.74, 0.92] };
  const NARIZES = ['botao', 'reto', 'redondo', 'largo', 'arrebitado', 'comprido', 'adunco', 'batata', 'triangulo'];
  const IDADES = { crianca: { R: 58, altura: 0.62, olho: 0.215, rugas: 0 }, jovem: { R: 54, altura: 0.94, olho: 0.18, rugas: 0 }, adulta: { R: 52, altura: 1, olho: 0.155, rugas: 0 }, idosa: { R: 53, altura: 0.9, olho: 0.14, rugas: 0.8 } };
  function ficha(f = {}) {
    const sem = f.sem ?? 1, r = k => hash(sem * 17 + 5, k), um = (L, k) => L[floor(r(k) * L.length)], i = IDADES[f.idade || 'adulta'];
    if (!i) throw Error(`idade "${f.idade}" não existe: ${Object.keys(IDADES).join(', ')}`);
    const a = i.altura * (f.altura || 0.93 + 0.14 * r(1)), g = f.corpo ?? r(2), pele = f.pele || um(PELES, 3), cr = f.idade === 'crianca', nPorte = f.porte || (cr ? 'medio' : f.corpo !== undefined ? (g > 0.75 ? 'redondo' : g < 0.2 ? 'magro' : 'medio') : um(Object.keys(PORTES), 40)), po = PORTES[nPorte], eo = OLHOS[(f.olho && f.olho.tipo) || (f.olho ? 'redondo' : um(['redondo', 'redondo', 'amendoa', 'caido', 'pesado', 'miudo', 'largo', 'ponto'], 41))], corCab = (f.cabelo && f.cabelo.cor) || (f.idade === 'idosa' ? um(CABELOS.slice(6), 4) : um(CABELOS.slice(0, 6), 4));
    const F = {
      sem, R: i.R * (0.95 + 0.12 * r(5)), porte: nPorte, perna: 150 * a * po[5], tronco: 118 * a * po[6], ombro: po[0] * (cr ? 0.72 : 1) + g * 5, cintura: po[1] * (cr ? 0.8 : 1) + g * 5, quadril: po[2] * (cr ? 0.78 : 1) + g * 5, barriga: po[3], pescoco: cr ? 4 : po[4], quad: 17 + g * 5 + max(0, po[2] - 34) * 0.4, orelha: 0.8 + 0.6 * r(42), extras: [], cara: {}, manga: r(6) > 0.5 ? 0.7 : 1.7, rugas: i.rugas, hachuraNoRosto: 0, rubor: mistura(pele, '#c94b33', 0.55), sapato: 'sapato', corSapato: 'escuro', calca: um(['meio', 'escuro', mistura('escuro', 'meio', 0.5)], 47), calcaTipo: um(['reta', 'reta', 'larga', 'curta'], 46),
      braco: [62 * a * po[6], 58 * a * po[6]], bracoW: [11 + g * 5 + (nPorte === 'forte' ? 5 : nPorte === 'magro' ? -1.5 : 1), 9.5 + g * 4, 7.5 + g * 1.5], pernaW: [14 + g * 5, 11.5 + g * 3, 9 + g * 2],
      ...f, corpo: g, pele,
      rosto: { corte: um(Object.keys(CORTE), 7), larg: 0.86 + 0.26 * r(8), alto: 0.9 + 0.22 * r(9), ...f.rosto },
      olho: { x: 0.27 + 0.14 * r(10), y: -0.08 + 0.13 * r(11), alto: (1 + 0.2 * r(13)) * (eo.alto || 1), inclina: eo.inclina || 0, pesa: eo.pesa || 0, afina: eo.afina || 1, dobra: eo.dobra, tipo: 'redondo', iris: 0.64, cor: um(['#5a3a22', '#7a4f2a', '#3f5a4a', '#4a6276', '#2f211a'], 14), cilios: 0, lapis: 0.8 + 0.5 * r(43), ...(f.olho ? {} : { tipo: Object.keys(OLHOS).find(k => OLHOS[k] === eo) }), ...f.olho, tam: ((f.olho && f.olho.tam) || i.olho * (0.8 + 0.42 * r(12))) * (eo.escala || 1) },
      sobrancelha: { grossa: 0.045 + 0.1 * r(15), alta: 0.01 + 0.07 * r(16), cor: escuro(corCab, 0.8), ...f.sobrancelha },
      nariz: { tipo: cr ? 'botao' : um(NARIZES, 17), larg: 0.8 + 0.6 * r(18), comp: 0.6 + 0.8 * r(19), salta: r(20), ...f.nariz },
      boca: { y: 0.52 + 0.1 * r(21), larg: 0.7 + 0.6 * r(22), labio: true, tipo: um(['media', 'fina', 'cheia'], 44), canto: r(45) > 0.7, ...f.boca },
      cabelo: { tipo: um(cr ? TIPOS.slice(0, 14) : f.idade === 'idosa' ? ['coque', 'curto', 'ondulado', 'calvo', 'chanel', 'afro'] : TIPOS, 23), vol: 0.88 + 0.28 * r(24), risca: -0.35 + 0.7 * r(25), ...f.cabelo, cor: corCab },
      roupa: typeof f.roupa === 'function' ? f.roupa : { tipo: um(['camisa', 'vestido', 'casaco', 'macacao', 'tunica', 'poncho'], 26), cor: um(['acento', 'claro', 'meio', 'longe', mistura('acento', 'escuro', 0.4), mistura('claro', 'acento', 0.4)], 27), enfeite: um(['listra', 'bolinha', 'barra', 'xadrez', '', ''], 28), corEnfeite: 'branco', ...f.roupa },
    };
    if (!CORTE[F.rosto.corte]) throw Error(`corte de rosto "${F.rosto.corte}" não existe: ${Object.keys(CORTE).join(', ')}`);
    if (!TIPOS.includes(F.cabelo.tipo) && F.cabelo.tipo !== 'nenhum') throw Error(`cabelo "${F.cabelo.tipo}" não existe: ${TIPOS.join(', ')}, nenhum. Para o seu, use atras e frente na ficha`);
    if (F.olho.tipo && !OLHOS[F.olho.tipo]) throw Error(`olho "${F.olho.tipo}" não existe: ${Object.keys(OLHOS).join(', ')}`);
    if (!NARIZES.includes(F.nariz.tipo)) throw Error(`nariz "${F.nariz.tipo}" não existe: ${NARIZES.join(', ')}`);
    F.traco = f.traco || tracoDaFicha(F);
    F.coxa = f.coxa || [(F.perna - 16) / 2 + 2, (F.perna - 16) / 2 + 2];
    return F;
  }
  /* o que faz um rosto ser aquele, em números: a conferência compara o elenco por aqui */
  const luzDe = c => { const v = X.cor(c); return [1, 3, 5].reduce((s, i) => s + parseInt(v.slice(i, i + 2), 16), 0) / 3; };
  const tracoDaFicha = F => ({ corte: F.rosto.corte, olho: F.olho.tipo || 'redondo', nariz: F.nariz.tipo, cabelo: F.chapeu ? 'chapéu ' + F.chapeu.tipo : F.cabelo.tipo, porte: F.porte, extra: [F.barba && 'barba', F.bigode && 'bigode', F.oculos && 'óculos', F.rugas > 0.3 && 'rugas'].filter(Boolean).join('+'), prop: +(F.rosto.alto / F.rosto.larg).toFixed(3), ox: +F.olho.x.toFixed(3), oy: +F.olho.y.toFixed(3), otam: +F.olho.tam.toFixed(3), nl: +F.nariz.larg.toFixed(2), boca: +F.boca.larg.toFixed(2), sobr: +F.sobrancelha.grossa.toFixed(3), altura: Math.round(F.perna + F.tronco), ccor: Math.round(luzDe(F.cabelo.cor)) });

  /* ---- roupa ---- tipo: camisa vestido casaco macacao tunica poncho · extras na ficha: gola bolso cinto avental cachecol
     suspensorio remendo xale botoes laco. Para qualquer outra, roupa: (p, G, F) => {...}. G.tr altura do tronco, G.a quanto virou,
     origem no quadril; o que for desenhado aqui já entorta com a coluna. A dobra nasce onde o pano puxa: axila, cintura do lado
     que carrega o peso, joelho e cotovelo. */
  function veste(p, G, F, parte) {
    if (typeof F.roupa === 'function') return F.roupa(p, G, F);
    const R = F.roupa, a = G.a, w = F.ombro * (1 - a * 0.26), c = F.cintura * (1 - a * 0.1), q = F.quadril * (1 - a * 0.08), T = G.tr, dir = p.v < 0 ? -1 : 1, bf = F.barriga * (a > 0.3 ? 1.1 : 1), nx = F.R * 0.27, pp = p.peso || 0, t = R.tipo, arr = p.arrasto || 0, f = (p.saia || 0) + arr * 0.8, ex = [...(F.extras || []), ...(R.extras || [])], tem = n => ex.includes(n);
    const e = side => c + (a > 0.3 ? (side === dir ? bf : -bf * 0.2) : bf * 0.7), linha = (P, w0 = 4.4, w1 = 0.5, modo = 'marca') => risco(P, w0, w1, { modo, meio: w1 < 1 });
    if (parte === 'poncho') {
      const y = -T * 0.1;
      forma([[-nx, -T - 4], [0, -T + 7], [nx, -T - 4], [w * 0.9, -T + 8], [w * 1.36, -T * 0.55], [w * 1.62 + arr * 16, y, 1], [w * 0.8 + arr * 22, y + 26], [arr * 26, y + 40, 1], [-w * 0.8 + arr * 22, y + 26], [-w * 1.62 + arr * 16, y, 1], [-w * 1.36, -T * 0.55], [-w * 0.9, -T + 8]], { cor: R.cor, lw: 5, vol: 0.16, h: 1, mat: R.mat, dentro: () => { for (const k of [0, 14]) risco([[-w * 1.7 + arr * 16, y - 20 + k], [arr * 26, y + 20 + k], [w * 1.7 + arr * 16, y - 20 + k]], 6, 6, { modo: R.corEnfeite }); for (const l of [-1, 1]) for (const k of [0.3, 0.7]) linha([[l * w * k, -T + 22], [l * w * (k + 0.24), -T * 0.5], [l * w * (k + 0.4) + arr * 14, y]], 5); } });
      golpes([...Array(12)].map((_, i) => { const u = i / 11, x = lerp(-w * 1.6, w * 1.6, u); return [x + arr * 18, y + 40 * (1 - abs(2 * u - 1)) - 2, PI / 2 - arr * 0.3, 15, 4]; }), R.corEnfeite);
      return;
    }
    const base = t === 'poncho' ? { cor: 'claro' } : t === 'macacao' ? { cor: R.corCamisa || 'claro' } : R, saia = /vestido|tunica|casaco/.test(t),
      yb = { camisa: 11, macacao: 8, poncho: 10, vestido: F.perna * (R.compr || 0.46), casaco: F.perna * (R.compr || 0.32), tunica: F.perna * (R.compr || 0.62) }[t] ?? 11, ab = max({ vestido: 24, casaco: 11, tunica: 13 }[t] || 3, saia && t !== 'casaco' ? (G.abre || 0) * min(1, yb / F.perna + 0.12) - q + F.pernaW[1] : 0), sx = saia ? f * 24 : 0, n = t === 'vestido' ? 6 : t === 'casaco' ? 2 : 3, barra = [];
    /* barra em ondas: pano que cai não termina em régua */
    if (saia) for (let i = 0; i <= n * 2; i++) { const u = 1 - i / n; barra.push([u * (q + ab) + sx * (1 + 0.16 * sin(i * 2 + S.t * 3) * min(1, abs(f) * 2)), yb + (i % 2 ? 6 : -2) + 5 * u * pp, i % 2 ? 0 : 1]); } else barra.push([q + ab, yb, 1], [0, yb + 5], [-q - ab, yb, 1]);
    forma([[-nx, -T - 4, 1], [0, -T + 8], [nx, -T - 4, 1], [w * 0.74, -T + 4], [w, -T + 19], [w * 0.96, -T + 46], [e(1), -T * 0.42], [lerp(e(1), q, 0.5) + (bf > 4 ? 3 : 0), -T * 0.2], [q + 1, -9], ...barra, [-q - 1, -9], [-e(-1), -T * 0.4], [-w * 0.96, -T + 46], [-w, -T + 19], [-w * 0.74, -T + 4]], { cor: base.cor, lw: 5, vol: 0.17, h: 0.8, mat: base.mat, grao: base.grao, dentro: () => {
      const ce = R.corEnfeite, alto = T + yb;
      if (t !== 'macacao' && t !== 'poncho') {
        if (R.enfeite === 'listra') for (let i = 0; i < alto / 18; i++) risco([[-110, -T + 14 + i * 18], [0, -T + 20 + i * 18], [110, -T + 14 + i * 18]], 5, 5, { modo: ce });
        if (R.enfeite === 'xadrez') { for (let i = 0; i < alto / 24; i++) risco([[-110, -T + 14 + i * 24], [0, -T + 19 + i * 24], [110, -T + 14 + i * 24]], 8, 8, { modo: mistura(R.cor, ce, 0.45) }); for (let i = -4; i < 5; i++) risco([[i * 24, -T], [i * 24 + sx * 0.6, yb + 10]], 8, 8, { modo: mistura(R.cor, ce, 0.45) }); }
        if (R.enfeite === 'bolinha') for (let i = 0; i < 11 * Math.ceil(alto / 19); i++) forma(elipse(-96 + 19 * (i % 11) + (floor(i / 11) % 2) * 9.5 + 5 * (hash(i, F.sem) - 0.5), -T + 14 + 19 * floor(i / 11) + 5 * (hash(i, F.sem + 2) - 0.5), 3.4, 3.4, 6), { cor: ce, lw: 0, h: 0, vol: 0 });
        if (R.enfeite === 'barra') { risco([[-110 + sx, yb - 15], [sx, yb - 10], [110 + sx, yb - 15]], 6, 6, { modo: ce }); risco([[-110 + sx, yb - 26], [sx, yb - 21], [110 + sx, yb - 26]], 2.6, 2.6, { modo: ce }); }
      }
      /* dobras: da axila para o meio, amontoadas na cintura do lado do peso, compridas do outro */
      for (const l of [-1, 1]) { linha([[l * w * 0.94, -T + 44], [l * w * 0.62, -T + 56], [l * w * 0.36, -T + 60]], 5); linha([[l * w * 0.9, -T + 52], [l * c * 0.66, -T * 0.46]], 4); }
      const lp = pp >= 0 ? 1 : -1; for (let i = 0; i < 3; i++) linha([[lp * (c + 4), -T * 0.4 + i * 11], [lp * c * 0.62, -T * 0.34 + i * 11], [lp * c * (0.3 - i * 0.05), -T * 0.36 + i * 12]], 4.6); linha([[-lp * w * 0.5, -T * 0.7], [-lp * c * 0.7, -T * 0.34], [-lp * q * 0.9, -6]], 4.4);
      if (saia) for (let i = 0; i < n; i++) { const u = 1 - (2 * i + 1) / n; linha([[u * c * 0.8, 6], [u * (q + ab * 0.5) + sx * 0.5, yb * 0.55], [u * (q + ab) + sx, yb + 4]], 5.4, 5.4 * 0.6); if (i % 2) mancha([[u * c * 0.8, 10], [u * (q + ab) + sx - 7, yb + 8], [u * (q + ab) + sx + 8, yb + 8]], 'fundo', 0.8); }
      if (tem('remendo')) { const x = -lp * c * 0.4; forma([[x - 13, -T * 0.32, 1], [x + 13, -T * 0.35, 1], [x + 14, -T * 0.35 + 25, 1], [x - 11, -T * 0.32 + 26, 1]], { cor: mistura(base.cor, 'acento', 0.5), lw: 2.8, h: 0.5 }); golpes([[x - 15, -T * 0.3, 0.2, 8, 3], [x + 10, -T * 0.3, 0.1, 8, 3], [x - 4, -T * 0.34 - 3, 1.5, 8, 3], [x + 2, -T * 0.32 + 21, 1.5, 8, 3]], 'marca'); }
    } });
    const vx = p.v * 12;
    if (t === 'macacao') { const bw = c * 0.74; forma([[-bw * 0.8 + vx * 0.4, -T * 0.66, 1], [bw * 0.8 + vx * 0.4, -T * 0.66, 1], [e(1) + 1, -T * 0.32], [q + 4, 12, 1], [-q - 4, 12, 1], [-e(-1) - 1, -T * 0.32]], { cor: R.cor, lw: 4.6, vol: 0.16, h: 0.8, dentro: () => { forma([[-13 + vx * 0.5, -T * 0.52, 1], [13 + vx * 0.5, -T * 0.52, 1], [12 + vx * 0.5, -T * 0.34, 1], [-12 + vx * 0.5, -T * 0.34, 1]], { cor: escuro(R.cor, 0.88), lw: 3 }); linha([[-q, -4], [-q * 0.3, 6]], 4); linha([[q, -6], [q * 0.4, 5]], 4); } }); for (const l of [-1, 1]) { risco([[l * bw * 0.68 + vx * 0.4, -T * 0.64], [l * w * 0.46, -T + 3]], 10, 9, { modo: R.cor }); forma(elipse(l * bw * 0.66 + vx * 0.4, -T * 0.62, 4, 4, 7), { cor: R.corEnfeite, lw: 2.4, h: 0, vol: 0 }); } }
    if (t === 'casaco') { risco([[vx * 0.8, -T + 12], [vx, -30], [vx * 1.1 + sx, yb + 3]], 4.4, 4.4); for (const l of [-1, 1]) forma([[l * nx * 0.9 + vx * 0.3, -T - 5, 1], [l * w * 0.5 + vx * 0.4, -T + 26, 1], [vx * 0.7 + l * 2, -T * 0.58, 1], [vx * 0.5 + l * nx * 0.3, -T + 6]], { cor: mistura(R.cor, 'escuro', 0.16), lw: 4, vol: 0.12 }); for (let i = 0; i < 3; i++) forma(elipse(vx + 9, -T * 0.5 + i * 25, 4.4, 4.4, 7), { cor: R.corEnfeite, lw: 2.6, h: 0, vol: 0 }); for (const l of [-1, 1]) risco([[l * q * 0.86, 4], [l * q * 0.34, 8]], 4, 4); }
    if (t === 'camisa') { risco([[vx * 0.8, -T + 11], [vx, 11]], 2.8, 2.8); if (tem('botoes')) for (let i = 0; i < 4; i++) forma(elipse(vx * 0.9 + 6, -T + 26 + i * 21, 2.8, 2.8, 6), { cor: R.corEnfeite, lw: 2, h: 0, vol: 0 }); }
    if (tem('gola') || t === 'camisa' || t === 'macacao') for (const l of [-1, 1]) forma([[l * nx * 1.05, -T - 8, 1], [l * nx * 1.7 + vx * 0.3, -T + 13, 1], [vx * 0.6 + l * 3, -T + 16, 1], [vx * 0.4, -T + 5]], { cor: tem('gola') ? R.corEnfeite : claro(base.cor, 0.14), lw: 3.6, vol: 0.12, h: 0.4 });
    if (tem('cinto') || t === 'tunica') { risco([[-e(-1) - 3, -16], [0, -10], [e(1) + 3, -16]], 11, 11, { modo: R.corCinto || 'escuro' }); forma([[vx - 8, -20, 1], [vx + 8, -20, 1], [vx + 8, -4, 1], [vx - 8, -4, 1]], { cor: '#d8b45a', lw: 3, h: 0, vol: 0.2 }); if (t === 'tunica') risco([[vx - 6, -8], [vx - 14 + arr * 14, 14], [vx - 10 + arr * 24, 40]], 8, 4, { modo: R.corCinto || 'escuro' }); }
    if (tem('suspensorio')) for (const l of [-1, 1]) risco([[l * w * 0.5, -T + 3], [l * c * 0.5 + vx * 0.5, -T * 0.4], [l * c * 0.56 + vx * 0.4, 2]], 8, 8, { modo: R.corExtra || 'escuro' });
    if (tem('bolso')) forma([[vx - w * 0.66, -T * 0.66, 1], [vx - w * 0.2, -T * 0.68, 1], [vx - w * 0.22, -T * 0.46, 1], [vx - w * 0.62, -T * 0.45, 1]], { cor: escuro(base.cor, 0.9), lw: 3.2 });
    if (tem('avental')) { const yy = F.perna * 0.34; forma([[-c * 0.6 + vx * 0.4, -T * 0.7, 1], [c * 0.6 + vx * 0.4, -T * 0.7, 1], [c * 0.8, -20], [q + 7 + f * 14, yy, 1], [f * 16, yy + 8], [-q - 7 + f * 14, yy, 1], [-c * 0.8, -20]], { cor: R.corExtra || 'branco', lw: 4.4, vol: 0.12, h: 0.7, dentro: () => { for (const u of [-0.5, 0, 0.45]) linha([[u * c, -12], [u * (q + 7) + f * 9, yy]], 4.4); linha([[-c * 0.7, -22], [c * 0.7, -22]], 5, 5); mancha([[-10, yy * 0.5], [12, yy * 0.4], [16, yy * 0.7], [-4, yy * 0.8]], 'fundo', 0.7); } }); for (const l of [-1, 1]) risco([[l * c * 0.56 + vx * 0.4, -T * 0.69], [l * nx * 1.1, -T - 2]], 5, 5, { modo: R.corExtra || 'branco' }); }
    if (tem('xale')) { forma([[-nx, -T - 6], [0, -T + 6], [nx, -T - 6], [w * 1.02, -T + 12], [w * 1.12, -T * 0.6], [w * 0.4, -T * 0.52], [vx, -T * 0.34 + arr * 4, 1], [-w * 0.4, -T * 0.52], [-w * 1.12, -T * 0.6], [-w * 1.02, -T + 12]], { cor: R.corExtra || 'acento', lw: 4.6, vol: 0.18, h: 1, dentro: () => { for (const l of [-1, 1]) linha([[l * w * 0.9, -T + 18], [vx + l * 6, -T * 0.42]], 5); } }); golpes([...Array(11)].map((_, i) => { const u = i / 5 - 1; return [u * w * 1.08, lerp(-T * 0.36, -T * 0.58, abs(u)), PI / 2 - arr * 0.4, 13, 3.6]; }), R.corExtra || 'acento'); }
  }
  /* o que cobre o pescoço vem depois da cabeça assentar */
  function agasalho(p, G, F) {
    const ex = [...(F.extras || []), ...((F.roupa && F.roupa.extras) || [])], T = G.tr, arr = p.arrasto || 0, c = (F.roupa && F.roupa.corExtra) || 'acento', n = F.R * 0.46;
    if (ex.includes('cachecol')) { const l = p.v < 0 ? 1 : -1, v = sin(S.t * 2.3 + F.sem) * 3; forma([[l * n * 0.5, -T + 2], [l * n * 1.1, -T + 6], [l * n * 1.24 + arr * 40 + v, -T * 0.5 - abs(arr) * 16], [l * n * 1.1 + arr * 56 + v, -T * 0.34 - abs(arr) * 30, 1], [l * n * 0.5 + arr * 52 + v, -T * 0.33 - abs(arr) * 26, 1], [l * n * 0.4 + arr * 26, -T * 0.6]], { cor: c, lw: 4.2, vol: 0.18, h: 0.8, mat: 'la' }); forma([[-n * 1.1, -T - 8], [0, -T - 1], [n * 1.1, -T - 8], [n * 1.24, -T + 7], [0, -T + 17], [-n * 1.24, -T + 7]], { cor: c, lw: 4.4, vol: 0.24, h: 0.8, mat: 'la' }); }
    if (ex.includes('laco')) { const x = p.v * 7; for (const l of [-1, 1]) forma([[x, -T + 11], [x + l * 21, -T + 1], [x + l * 20, -T + 23]], { cor: c, lw: 3.4, vol: 0.2, h: 0.4 }); forma(elipse(x, -T + 12, 5, 5.6, 7), { cor: escuro(c, 0.84), lw: 2.8, h: 0 }); }
  }

  /* ---- esqueleto ---- onde fica cada junta, sem desenhar. É o que dá peso: quem se apoia numa perna sobe aquele lado do quadril,
     desce o ombro do mesmo lado e entorta a coluna */
  function esqueleto(F, p) {
    p = { v: 0, ...p };
    const a = abs(p.v), ca = max(0.35, cos(p.v * 1.15)), peso = clamp(p.peso ?? (p.peE || p.peD || p.voa ? 0 : hash(F.sem, 73) > 0.5 ? 0.55 : -0.55), -1, 1), sola = F.sapato === 'bota' ? 40 : 14, ln = p.lean || 0, tr = (F.tronco + sin(S.t * 2.1 + F.sem) * 1.3) * (p.peito || 1), hip = p.exato ? [p.qx, -F.perna + p.qy] : [(p.qx || 0) + peso * F.quad * 0.55, -F.perna + (p.qy || 0) + abs(peso) * 3],
      tq = p.quadril ?? -peso * 0.13, to = p.ombros ?? -tq * 1.15, cur = p.curva ?? -peso * 6, volta = -peso * F.quad * 0.5, enc = p.encolhe || 0, dir = p.v < 0 ? -1 : 1, pd = a > 0.25 ? dir : 0;
    /* pé: quem não diz onde pisa apoia uma perna e solta a outra */
    const pes = [-1, 1].map(l => { const q = l < 0 ? p.peE : p.peD; if (q) return q; const livre = peso * l < -0.05, k = abs(peso); return [l * F.quad * lerp(1, 0.45, a) * (livre ? 1 + 0.75 * k : 1) + (livre ? 0 : peso * F.quad * 0.3), 0, livre ? l * 0.02 : 0]; });
    if (!p.voa) for (const l of [-1, 1]) { const q = pes[(l + 1) / 2], dx = q[0] - (hip[0] + l * F.quad * 0.72 * ca), dy = q[1] - sola - hip[1] - 4, m = F.coxa[0] + F.coxa[1] - 1; if (abs(dx) < m) hip[1] += max(0, dy - sqrt(m * m - dx * dx)); }
    const W = (x, y) => { const u = -y / tr, k = suave(u), g = lerp(tq, to, k); return [cur * sin(PI * clamp(u)) + volta * clamp(u, -0.2, 1.2) + x * cos(g), y + x * sin(g)]; },
      rot = (u, v) => [hip[0] + u * cos(ln) - v * sin(ln), hip[1] + u * sin(ln) + v * cos(ln)], de = (x, y) => rot(...W(x, y)),
      om = l => { const q = de(l * (F.ombro - F.bracoW[0] * 0.55) * ca, -tr + 13 - enc * 13); return q; }, cb = de(0, -tr - (F.pescoco || 8) * (1 - enc * 0.9)), cab = [cb[0] + (p.cabX || 0) + p.v * 5, cb[1] + 4 + (p.cabY || 0)], cc = [cab[0], cab[1] - F.R * 0.92], cm = F.braco[0] + F.braco[1], R = F.R;
    /* onde a mão vai: { em: 'queixo', dx, dy }. dx é para fora do corpo */
    const ALVO = { rosto: l => [cc[0] + l * R * 0.8, cc[1] + R * 0.34], boca: l => [cc[0] + l * R * 0.42 + p.v * R * 0.4, cc[1] + R * 0.66], queixo: l => [cc[0] + l * R * 0.2 + p.v * R * 0.3, cc[1] + R * 1.04], orelha: l => [cc[0] + l * R * 1.04, cc[1] + R * 0.12], olhos: l => [cc[0] + l * R * 0.45 + p.v * R * 0.4, cc[1]], testa: l => [cc[0] + l * R * 0.6 + p.v * R * 0.3, cc[1] - R * 0.5], cabeca: l => [cc[0] + l * R * 0.7, cc[1] - R * 0.84],
      peito: l => de(l * F.ombro * 0.18 + p.v * 14, -tr * 0.6), barriga: l => de(l * F.cintura * 0.3 + p.v * 14, -tr * 0.32), quadril: l => de(l * (F.quadril + 6), -12), costas: l => de(-l * 6, -16), bolso: l => de(l * F.quadril * 0.92, 10), outro: l => de(-l * F.ombro * 0.86, -tr * 0.54), coxa: l => de(l * F.quadril * 0.9 + p.v * 20, 34),
      frente: l => { const o = om(l); return [o[0] + (pd || l) * cm * 0.9, o[1] + cm * 0.12]; }, lado: l => { const o = om(l); return [o[0] + l * cm * 0.92, o[1] + cm * 0.16]; }, alto: l => { const o = om(l); return [o[0] + l * cm * 0.36, o[1] - cm * 0.9]; }, baixo: l => { const o = om(l); return [o[0] + l * cm * 0.12, o[1] + cm * 0.97]; }, joelho: l => { const q = pes[(l + 1) / 2]; return [(hip[0] + q[0]) / 2 + (pd || l) * 16, (hip[1] + q[1]) / 2 - 8]; } };
    const mao = l => { const q = p[l < 0 ? 'maoE' : 'maoD'], o = om(l); if (Array.isArray(q)) return q; if (q && q.em) { if (!ALVO[q.em]) throw Error(`a mão não sabe ir em "${q.em}": ${Object.keys(ALVO).join(', ')}`); const v = ALVO[q.em](l); return [v[0] + l * (q.dx || 0), v[1] + (q.dy || 0)]; } const an = q ? q.a : 0.12, e = (q && q.e) || 0.94; return [o[0] + l * sin(an) * cm * e, o[1] + cos(an) * cm * e]; };
    const maos = [mao(-1), mao(1)];
    return { a, ca, dir, pd, peso, sola, ln, tr, hip, tq, to, cur, pes, W, rot, de, om, cb, cab, cc, cm, maos, dobras: [-1, 1].map(l => { // o cotovelo cai e abre para fora: para cima e para dentro só se a pose mandar
        const d = p[l < 0 ? 'dobraE' : 'dobraD'], o = om(l), m = maos[(l + 1) / 2]; if (d !== undefined) return d; if (pd && m[1] > o[1] + cm * 0.5) return pd;
        const v = s => { const j = junta(o, m, F.braco[0], F.braco[1], s); return j[1] + 0.7 * l * j[0]; }; return v(1) > v(-1) ? 1 : -1; }), joelhos: [-1, 1].map(l => p[l < 0 ? 'joelhoE' : 'joelhoD'] ?? (pd ? -pd : -l * (0.16 + 0.5 * clamp((p.qy || 0) / 40)))), enc };
  }

  /* ---- corpo inteiro: a origem é o chão, entre os pés ----
     p = { v: -1 a 1 para onde vira, qx, qy quadril, lean, peso -1 a 1 (perna que carrega), curva, quadril, ombros (inclinação),
           encolhe, peE: [x, y, giro], peD, maoE: [x, y], { a: ângulo, e: 0 a 1 esticado } ou { em: 'queixo', dx, dy }, maoD,
           mE, mD pose da mão, dobraE, dobraD lado do cotovelo, cara: {...}, saia, arrasto, voa, segura: { l: 1 ou -1, fn(ponto, ângulo), antes } }
     Sem mão nem pé ditos, a pessoa cai num repouso assimétrico, que é o dela. Poses prontas: F.pose; no tempo: F.vive */
  function pessoa(F, x, y, p = {}, esc = 1, antes) {
    if (!p.maoE && !p.maoD && !p.peE && !p.peD && p.peso === undefined) p = { ...pose(F, 'espera'), ...p, cara: { ...p.cara }, repouso: 1 }; // mão em repouso não é assunto: a legenda pode passar
    p = { v: 0, ...p };
    com({ x, y, s: esc, sem: F.sem }, () => {
      const K = esqueleto(F, p), { a, ca, dir, pd, hip, tr, ln, sola, W, rot, de, cb, cab } = K, G = { a, tr, hip, ca, abre: max(...K.pes.map(v => abs(v[0] - hip[0] * 0.5))) }, longe = p.v >= 0 ? 1 : -1, tipo = F.roupa.tipo, saia = tipo === 'vestido' || tipo === 'tunica', cc = tipo === 'macacao' ? F.roupa.cor : F.calca, tc = F.calcaTipo || 'reta';
      const perna = l => {
        const q = K.pes[(l + 1) / 2], nua = saia || !cc, gp = q[2] || 0, b = [q[0] - (pd || l * 0.2) + sin(gp) * sola, q[1] - 5 - cos(gp) * (sola - 5)] /* o tornozelo gira com o pé */, w = nua ? F.pernaW : [F.pernaW[0] * 1.16, F.pernaW[1] * (tc === 'larga' ? 1.5 : 1.16), F.pernaW[2] * (tc === 'larga' ? 1.9 : 1.2)], curta = !nua && tc === 'curta',
          r = membro(de(l * F.quad * 0.72 * ca, 4), b, F.coxa[0], F.coxa[1], K.joelhos[(l + 1) / 2], curta ? F.pernaW : w, nua || curta ? F.pele : cc, { h: 1, limpa: nua || curta, manga: curta && 0.96, corManga: cc });
        if (!nua && !curta) { const [jx, jy] = r.j, m = escuro(cc, 0.62), k = w[1]; risco([[jx - k, jy - 5], [jx, jy + 1], [jx + k * 0.5, jy - 3]], 4, 0.6, { modo: m, meio: true }); risco([[jx + k, jy + 5], [jx + k * 0.2, jy + 9]], 3.6, 0.6, { modo: m }); const n = normal(r.j, r.b); risco([anda([r.b[0], r.b[1] - 9], n, w[2]), anda([r.b[0], r.b[1] - 6], n, -w[2])], 3.4, 3.4, { modo: m }); }
        pe([q[0], q[1] - 5], q[2] || 0, F.sapato, F.corSapato, F.peS || 1, pd || (l < 0 ? -0.62 : 0.62), F.pele);
      };
      const braco = l => {
        const L = l < 0 ? 'E' : 'D', o = K.om(l), m = K.maos[(l + 1) / 2], cor = F.corManga || (tipo === 'macacao' ? F.roupa.corCamisa || 'claro' : tipo === 'poncho' ? 'claro' : F.roupa.cor) || 'acento', dobra = K.dobras[(l + 1) / 2],
          r = membro(o, m, F.braco[0], F.braco[1], dobra, F.bracoW, F.pele, { limpa: 1, manga: F.manga, corManga: cor }), sg = p.segura && p.segura.l === l && p.segura;
        /* a manga nasce do ombro: sem esta emenda ela parece uma caixa encostada no corpo */
        if (F.manga && typeof F.roupa !== 'function' && tipo !== 'poncho' && m[1] > o[1] + K.cm * 0.25) { const w = F.bracoW[0]; forma(elipse(o[0] - l * w * 0.72, o[1] + w * 0.9, w * 0.95, w * 1.5, 10), { cor, lw: 0, vol: 0, h: 0 }); }
        if (F.manga > 1) { const [jx, jy] = r.j, k = F.bracoW[1], mm = escuro(cor, 0.6), n = normal(o, r.j), d = dobra; risco([anda([jx, jy], n, -k * d), [jx, jy + 2], anda([jx, jy], n, k * 0.3 * d)], 4, 0.6, { modo: mm, meio: true }); risco([anda([lerp(o[0], jx, 0.82), lerp(o[1], jy, 0.82)], n, -k * d), anda([lerp(o[0], jx, 0.9), lerp(o[1], jy, 0.9)], n, k * 0.2 * d)], 3.6, 0.6, { modo: mm }); }
        if (sg && sg.antes) sg.fn(r.b, r.ang);
        mao(r.b, p['ang' + L] ?? r.ang, p['m' + L] || 'solta', F.pele, F.maoS || 1, l, { velho: F.rugas, ...(p.repouso && { zona: false }) });
        if (sg && !sg.antes) sg.fn(r.b, r.ang);
      };
      const pano = parte => com({ x: hip[0], y: hip[1], r: ln }, () => X.dobra(W, () => (parte === 'agasalho' ? agasalho(p, G, F) : veste(p, G, F, parte))));
      perna(longe); perna(-longe);
      const bracos = [longe, -longe], atras = l => (l < 0 ? p.atrasE : p.atrasD) ?? (a > 0.3 && l === longe), sobre = l => (l < 0 ? p.sobreE : p.sobreD);
      for (const l of bracos) if (atras(l)) braco(l);
      const cabe = so => cabeca(F, cab[0], cab[1], { yaw: p.v * 0.75, arrasto: p.arrasto, ...p.cara, roll: ((p.cara && p.cara.roll) || 0) + ln * 0.5 - (p.ombros ?? K.to) * 0.35, so });
      cabe('atras');
      const pc = de(0, -tr + 6), pw = F.R * (F.porte === 'forte' ? 0.32 : F.porte === 'magro' || F.porte === 'comprido' ? 0.2 : 0.24);
      forma([[pc[0] - pw * 1.3, pc[1] + 4], [cab[0] - pw, cab[1] - F.R * 0.3], [cab[0] + pw, cab[1] - F.R * 0.3], [pc[0] + pw * 1.3, pc[1] + 4]], { cor: escuro(F.pele, 0.82), lw: 4, limpa: 1 });
      pano();
      if (antes) antes(rot, G);
      for (const l of bracos) if (!atras(l) && !sobre(l)) braco(l);
      if (tipo === 'poncho') pano('poncho');
      if ([...(F.extras || []), ...(F.roupa.extras || [])].some(n => n === 'cachecol' || n === 'laco')) pano('agasalho');
      cabe('frente');
      for (const l of bracos) if (!atras(l) && sobre(l)) braco(l); // mão que passa na frente do rosto
      if (!S.silh) {
        const q = X.p2(0, 0), h = (F.perna + F.tronco + F.R * 2) * S.esc, n = v => +v.toFixed(3), m = [-1, 1].map(l => { const o = K.om(l), z = K.maos[(l + 1) / 2]; return [n(((z[0] - o[0]) * l) / K.cm), n((z[1] - o[1]) / K.cm)]; }), c = p.cara || {};
        if (q[0] > -300 && q[0] < 1380 && h > 60) X.anota('gente', { nome: F.nome || '', sem: F.sem, h: Math.round(h), x: Math.round(q[0]), y: Math.round(q[1]), v: n(p.v), pose: { v: n(p.v), lean: n(ln), ombros: n(K.to), quadril: n(K.tq), curva: n(K.cur / 40), qy: n((p.qy || 0) / F.perna), qx: n((p.qx || 0) / F.perna), maos: m, pes: K.pes.map(z => [n(z[0] / F.perna), n(z[1] / F.perna)]) }, cara: [n(c.yaw || 0), n(c.pitch || 0), n(c.roll || 0), n(c.boca || 0)], traco: F.traco });
      }
      // principal: 'pes' (dança, chute, passo que conta a história) ou 'corpo': a legenda não pode cobrir
      if (p.principal && !S.silh) { const xs = K.pes.map(v => v[0]), ys = K.pes.map(v => v[1]), corpo = p.principal === 'corpo'; ocupa(`${corpo ? 'corpo' : 'pés'}${F.nome ? ` de ${F.nome}` : ''}`, [[min(...xs, corpo ? -F.ombro : 1e9) - 26, corpo ? cb[1] - F.R : min(...ys) - 46], [max(...xs, corpo ? F.ombro : -1e9) + 26, max(...ys) + 4]]); }
    });
  }
  /* passada de lado: f em ciclos. Some com { ...passo(f), cara } */
  function passo(f, v = 1, o = {}) {
    const A = o.passo || 40, B = o.alto || 16, dir = v < 0 ? -1 : 1, w = sin(f * TAU), bb = o.braco ?? 0.5,
      um = u => { u = ((u % 1) + 1) % 1; if (u < 0.56) { const k = u / 0.56; return [dir * lerp(A, -A, k), 0, k > 0.8 ? dir * (k - 0.8) * 2.2 : 0]; } const k = (u - 0.56) / 0.44, e = suave(k); return [dir * lerp(-A, A, e), -B * sin(k * PI), dir * lerp(0.5, -0.32, e)]; };
    return { v, peE: um(f), peD: um(f + 0.5), qy: -abs(cos(f * TAU)) * (o.pulo || 5) + 2, lean: (o.lean ?? 0.05) * dir, maoE: { a: 0.1 + dir * w * bb, e: 0.92 }, maoD: { a: 0.1 + dir * w * bb, e: 0.92 }, dobraE: dir, dobraD: dir, saia: -dir * 0.12 + w * 0.13 };
  }
  /* passada de frente para a câmera */
  function passoFrente(f, o = {}) {
    const B = o.alto || 16, u = sin(f * TAU), a = max(0, u), b = max(0, -u), q = o.quad || 18;
    return { v: o.v || 0, peE: [-q, -a * B, 0], peD: [q, -b * B, 0], qy: -abs(cos(f * TAU)) * 4 + 1, qx: u * 3, lean: u * 0.025, maoE: { a: 0.14 + u * 0.12, e: 0.93 - 0.06 * a }, maoD: { a: 0.14 - u * 0.12, e: 0.93 - 0.06 * b }, saia: u * 0.12 };
  }
  const interno = { ficha, pessoa, esqueleto, atua, passo, passoFrente, suave, NEUTRO, segura: SIMPLES };
  const atos = atuacao(X, interno), { pose } = atos;
  return { esqueleto, desceBoca, baseNariz, topoBoca, ...atos, OLHOS, NARIZES, CABELOS: TIPOS, CORTES: Object.keys(CORTE), PORTES: Object.keys(PORTES), ficha, pessoa, cabeca, pintaRosto, mao, maoPerto, pe, membro, junta, esfera, rosto, espelha, pele, olho, sobrancelha, boca, nariz, orelha, atua, piscar, falar, passo, passoFrente };
}
