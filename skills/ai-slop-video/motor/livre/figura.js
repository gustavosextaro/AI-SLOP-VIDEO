/* FIGURA: gente desenhada sobre chapas.js. Esqueleto, rosto que vira e atua, mãos com dedos de verdade quando chegam perto.
   Nenhum personagem pronto: cada um nasce de uma FICHA. O que a ficha não diz é sorteado pela semente, então dois
   figurantes nunca saem iguais, e o mesmo figurante sai igual em todo quadro.

     const { ficha, pessoa, cabeca, mao, maoPerto, passo, atua } = X.figura;
     const ela = ficha({ sem: 4, idade: 'adulta', pele: '#8d5a3c', cabelo: { tipo: 'cacheado', cor: '#2a1a14' }, roupa: { tipo: 'casaco', cor: 'acento' } });
     pessoa(ela, 540, 1500, { ...passo(c.tl * 1.2), cara: { sorriso: 0.5 } }, 1.4);

   PELE LISA É O PADRÃO, em qualquer idade e em qualquer acabamento: o volume é uma sombra chapada do lado oposto à luz.
   Risco no rosto só com hachuraNoRosto na ficha (0 a 1). Barba, bigode e rugas também só aparecem se a ficha pedir. */
export function figura(X) {
  const { S, TAU, PI, clamp, lerp, hash, ru, rs, forma, risco, golpes, mancha, elipse, com, escuro, claro, mistura, ocupa } = X, { sin, cos, abs, hypot, sqrt, max, min, atan2, floor } = Math;
  const suave = u => ((u = clamp(u)), u * u * (3 - 2 * u));

  /* ---- vida ---- */
  /* 0 aberto, 1 fechado. Cada semente pisca no seu tempo, às vezes duas vezes seguidas */
  const piscar = (sem, t = S.t) => {
    const q = 2.6 + hash(sem, 3) * 1.8, k = floor(t / q), a = k * q + 0.4 + hash(sem, k + 9) * (q - 1), um = u => (u > 0 && u < 1 ? sin(u * PI) : 0);
    return clamp(max(um((t - a) / 0.19), hash(sem, k + 77) > 0.75 ? um((t - a - 0.26) / 0.17) : 0) * 1.25);
  };
  /* abertura da boca de quem fala: use com c.falando */
  const falar = (t, sem = 1) => clamp(0.18 + 0.9 * ru(sem, t * 8.5) * (0.55 + 0.45 * sin(t * 23 + sem)), 0.05, 1);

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

  function olho(h, F, q, lado) {
    const E = F.olho, o = h(lado * E.x, E.y), fx = h.fx(lado * E.x);
    if (o[2] < 0.02) return;
    const rx = E.tam * fx, ry = E.tam * E.alto, pis = q.pisca ?? piscar(F.sem), ab = clamp((q['abre' + (lado < 0 ? 'E' : 'D')] ?? q.abre) * (1 - pis), 0, 1.15), fel = q.feliz || 0, [cx, cy] = o, arco = x => sqrt(max(0, 1 - x * x)),
      top = x => -ry * (2 * ab - 1) * arco(x), bot = x => ry * (1 - 1.7 * fel) * arco(x), xs = [-1, -0.8, -0.45, 0, 0.45, 0.8, 1], aberto = ab - fel * 0.8 > 0.13;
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
    if (ab > 0.3) risco([[cx - rx * 0.86, cy - ry * 1.14], [cx, cy - ry * 1.32], [cx + rx * 0.86, cy - ry * 1.14]], E.tam * 0.1, 0, { meio: 1, modo: escuro(F.pele, 0.62) });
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
    } else risco(cu.map((v, i) => [v[0], (v[1] + cd[i][1]) / 2]), 0.055, 0.045);
    if (F.boca.labio && b <= 0.06) risco([h(-w * 0.45, y + 0.12, 0.86), h(0, y + 0.15, 0.86), h(w * 0.45, y + 0.12, 0.86)], 0.05, 0, { meio: 1, modo: F.boca.labio === true ? escuro(F.pele, 0.78) : F.boca.labio });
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
    forma(elipse(o[0], o[1], 0.17 * clamp(1 - h.a * lado * 0.6, 0.4, 1.25), 0.23, 8), { cor: S.tapa ? F.pele : escuro(F.pele, 0.86), lw: 4, limpa: 1 });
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
    if (/liso|coque|longo|chanel/.test(t)) { const b = { liso: 0.62, coque: 0.35, longo: 1.75, chanel: 0.8 }[t], ab = t === 'longo' ? 1.18 : t === 'coque' ? 0.9 : 1.1, m = sin(S.t * 1.7 + F.sem) * 0.03; cabelos(F, [[-1.04 * L, 0.3], [-1.07 * L, -0.5], [-0.6, -1.13], [0.6, -1.13], [1.07 * L, -0.5], [1.04 * L, 0.3], [ab * L + m, b], [ab * 0.5 + m, b + 0.08], [-ab * 0.5 + m, b + 0.08], [-ab * L + m, b]]); }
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
    const r = F.cabelo.risca; // de que lado o cabelo se divide
    cabelos(F, [f(r, -0.6), f(r - 0.4, -0.46), f(-0.74, -0.24), [-1.0 * L, 0.04], [-1.04 * L, -0.45], [-0.62, -1.02], [0, -1.12], [0.62, -1.02], [1.04 * L, -0.45], [1.0 * L, 0.04], f(0.74, -0.2), f(r + 0.4, -0.44)], { lw: 0 });
    /* contorno só onde o cabelo encontra o rosto: linha em volta de tudo vira touca */
    risco([[-1.0 * L, 0.04], f(-0.74, -0.24), f(r - 0.4, -0.46), f(r, -0.6), f(r + 0.4, -0.44), f(0.74, -0.2), [1.0 * L, 0.04]], 0.05, 0.05);
    if (/curto|nenhum/.test(t)) risco([[-1.0 * L, 0.04], [-1.05 * L, -0.45], [-0.63, -1.03], [0, -1.13], [0.63, -1.03], [1.05 * L, -0.45], [1.0 * L, 0.04]], 0.07, 0.09);
    fios(F, [...Array(7)].map((_, i) => { const l = i % 2 ? 1 : -1, u = i / 6, a = f(clamp(r + l * (0.12 + 0.55 * u), -0.8, 0.8), -0.58 + 0.26 * u * u); return [[a[0], a[1] - 0.03], [lerp(a[0], l * 0.5, 0.5), a[1] - 0.24], [lerp(a[0], l * 0.62, 0.7), -0.92 + 0.12 * u]]; }));
  }
  function nariz(F, h) {
    const N = F.nariz, w = 0.11 * N.larg, c = mistura(F.pele, '#c4552f', 0.16), l = escuro(F.pele, 0.55), n = h(0, 0.12 + 0.16 * N.comp, 1.12 + 0.14 * N.salta);
    if (N.tipo === 'botao') { risco([[n[0] - w, n[1] - 0.03], [n[0] - w * 0.7, n[1] + 0.05], [n[0], n[1] + 0.07], [n[0] + w * 0.7, n[1] + 0.05], [n[0] + w, n[1] - 0.03]], 0.045, 0.045, { modo: l }); return; }
    const a = h(0, -0.05, 1), r = N.tipo === 'redondo';
    forma(r ? elipse(n[0], n[1], w * 1.5, w * 1.25, 9) : [[a[0] - w * 0.6, a[1]], [a[0] + w * 0.6, a[1]], [n[0] + w * 1.25, n[1] - 0.04], [n[0] + w * 0.8, n[1] + 0.09], [n[0] - w * 0.8, n[1] + 0.09], [n[0] - w * 1.25, n[1] - 0.03]], { cor: c, lw: r ? 3 : 0, vol: 0.24, limpa: 1 });
    risco([[n[0] - w * 1.2, n[1] - 0.02], [n[0] - w * 0.8, n[1] + 0.08], [n[0], n[1] + 0.1], [n[0] + w * 0.8, n[1] + 0.08], [n[0] + w * 1.2, n[1] - 0.02]], 0.045, 0.045, { modo: l });
  }
  const CORTE = { redondo: [[0, -1], [0.56, -0.88], [0.92, -0.36], [0.96, 0.2], [0.78, 0.66], [0.42, 0.95], [0, 1.02]], comprido: [[0, -1], [0.54, -0.9], [0.84, -0.42], [0.86, 0.2], [0.72, 0.74], [0.42, 1.12], [0, 1.22]], quadrado: [[0, -0.98], [0.62, -0.9], [0.92, -0.4], [0.94, 0.3], [0.86, 0.76], [0.5, 1.04], [0, 1.08]], coracao: [[0, -1], [0.62, -0.9], [0.96, -0.4], [0.93, 0.12], [0.66, 0.62], [0.28, 0.98], [0, 1.06]], pera: [[0, -1.04], [0.5, -0.92], [0.86, -0.42], [0.98, 0.16], [1.06, 0.58], [0.76, 0.98], [0, 1.1]] };
  function pintaRosto(h, q, F) {
    const E = F.olho;
    if (F.atras) F.atras(h, q, F);
    cabeloAtras(F, h);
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
    boca(h, F, q);
    cabeloFrente(F, h);
    if (F.oculos) { const c = F.oculos.cor || 'tinta', p = []; for (const l of [-1, 1]) { const o = h(l * E.x, E.y); if (o[2] < 0.05) continue; p.push(o); forma(elipse(o[0], o[1], max(E.tam * 1.5, 0.24) * h.fx(l * E.x), max(E.tam * 1.55, 0.25), 12), { vazia: true, lw: 4.4, h: 0 }); } if (p.length === 2) risco([[p[0][0] + 0.2 * h.fx(E.x), p[0][1] - 0.04], h(0, E.y - 0.1, 1.05), [p[1][0] - 0.2 * h.fx(E.x), p[1][1] - 0.04]], 0.05, 0.05, c === 'tinta' ? {} : { modo: c }); }
    if (F.frente) F.frente(h, q, F); // chapéu, brinco, tiara: desenhe com h(x, y, z)
  }
  function cabeca(F, x, y, q = {}, esc = 1) {
    q = { ...NEUTRO, ...F.cara, ...q };
    com({ x, y, r: q.roll || 0, s: esc, sem: F.sem * 3 + 1 }, () => com({ y: -F.R * 0.92, s: F.R, un: F.R, sx: 1 - (q.estica || 0) * 0.5, sy: 1 + (q.estica || 0) }, () => {
      (F.pinta || pintaRosto)(esfera(q), q, F);
      if (S.esc > 42 && F.zona !== false && !S.silh) ocupa(F.nome ? `rosto de ${F.nome}` : 'rosto', [-0.95 * F.rosto.larg, -0.95, 1.9 * F.rosto.larg, 2], 'rosto'); // rosto miúdo de multidão não conta
    }));
  }

  /* ---- ficha ---- */
  const PELES = ['#f0c9a4', '#e2ab80', '#c98a5e', '#a9693f', '#85502f', '#5f3823'], CABELOS = ['#1f1714', '#38241a', '#5b3a22', '#8d5a2c', '#b9853f', '#a63f22', '#8f8a86', '#d8d2c6'];
  const TIPOS = ['liso', 'cacheado', 'coque', 'curto', 'longo', 'chanel', 'raspado', 'calvo'];
  const IDADES = { crianca: { R: 58, altura: 0.62, olho: 0.215, rugas: 0 }, jovem: { R: 54, altura: 0.94, olho: 0.18, rugas: 0 }, adulta: { R: 52, altura: 1, olho: 0.155, rugas: 0 }, idosa: { R: 53, altura: 0.9, olho: 0.14, rugas: 0.8 } };
  function ficha(f = {}) {
    const sem = f.sem ?? 1, r = k => hash(sem * 17 + 5, k), um = (L, k) => L[floor(r(k) * L.length)], i = IDADES[f.idade || 'adulta'];
    if (!i) throw Error(`idade "${f.idade}" não existe: ${Object.keys(IDADES).join(', ')}`);
    const a = i.altura * (f.altura || 0.93 + 0.14 * r(1)), g = f.corpo ?? r(2), pele = f.pele || um(PELES, 3), cr = f.idade === 'crianca', corCab = (f.cabelo && f.cabelo.cor) || (f.idade === 'idosa' ? um(CABELOS.slice(6), 4) : um(CABELOS.slice(0, 6), 4));
    const F = {
      sem, R: i.R * (0.95 + 0.12 * r(5)), perna: 150 * a, tronco: 118 * a, ombro: (cr ? 27 : 33) + g * 14, quad: 17 + g * 5, cara: {}, manga: r(6) > 0.5 ? 0.7 : 1.7, rugas: i.rugas, hachuraNoRosto: 0, rubor: mistura(pele, '#c94b33', 0.55), sapato: 'sapato', corSapato: 'escuro', calca: 'meio',
      braco: [62 * a, 58 * a], bracoW: [11 + g * 6, 9.5 + g * 4, 7.5 + g * 1.5], pernaW: [14 + g * 5, 11.5 + g * 3, 9 + g * 2],
      ...f, corpo: g, pele,
      rosto: { corte: um(Object.keys(CORTE), 7), larg: 0.92 + 0.14 * r(8), alto: 0.96 + 0.08 * r(9), ...f.rosto },
      olho: { x: 0.31 + 0.06 * r(10), y: -0.03 + 0.05 * r(11), tam: i.olho * (0.9 + 0.25 * r(12)), alto: 1 + 0.2 * r(13), iris: 0.64, cor: um(['#5a3a22', '#7a4f2a', '#3f5a4a', '#4a6276', '#2f211a'], 14), cilios: 0, lapis: 1, ...f.olho },
      sobrancelha: { grossa: 0.07 + 0.05 * r(15), alta: 0.03 + 0.03 * r(16), cor: escuro(corCab, 0.8), ...f.sobrancelha },
      nariz: { tipo: cr ? 'botao' : um(['botao', 'reto', 'redondo'], 17), larg: 0.85 + 0.5 * r(18), comp: 0.7 + 0.6 * r(19), salta: r(20), ...f.nariz },
      boca: { y: 0.54 + 0.05 * r(21), larg: 0.85 + 0.3 * r(22), labio: true, ...f.boca },
      cabelo: { tipo: um(cr ? TIPOS.slice(0, 6) : TIPOS, 23), vol: 0.92 + 0.2 * r(24), risca: -0.35 + 0.7 * r(25), ...f.cabelo, cor: corCab },
      roupa: typeof f.roupa === 'function' ? f.roupa : { tipo: um(['camisa', 'vestido', 'casaco'], 26), cor: um(['acento', 'claro', 'meio', 'longe'], 27), enfeite: um(['listra', 'bolinha', 'barra', ''], 28), corEnfeite: 'branco', ...f.roupa },
    };
    if (!CORTE[F.rosto.corte]) throw Error(`corte de rosto "${F.rosto.corte}" não existe: ${Object.keys(CORTE).join(', ')}`);
    if (!TIPOS.includes(F.cabelo.tipo) && F.cabelo.tipo !== 'nenhum') throw Error(`cabelo "${F.cabelo.tipo}" não existe: ${TIPOS.join(', ')}, nenhum. Para o seu, use atras e frente na ficha`);
    F.coxa = f.coxa || [(F.perna - 16) / 2 + 2, (F.perna - 16) / 2 + 2];
    return F;
  }
  /* roupa padrão: camisa (com calça), vestido, casaco. Para qualquer outra, passe roupa: (p, G, F) => {...} na ficha.
     G.tr altura do tronco, G.a quanto virou, origem no quadril */
  function veste(p, G, F) {
    if (typeof F.roupa === 'function') return F.roupa(p, G, F);
    const R = F.roupa, w = F.ombro * 0.95 * (1 - G.a * 0.15), b = F.corpo * 14, f = p.saia || 0, T = G.tr, y1 = { camisa: 12, vestido: F.perna * 0.42, casaco: F.perna * 0.3 }[R.tipo] ?? 12, ab = R.tipo === 'vestido' ? 18 : R.tipo === 'casaco' ? 8 : -1 + b * 0.6, sx = R.tipo === 'camisa' ? 0 : f * 20;
    forma([[-w * 0.6, -T, 1], [0, -T + 9], [w * 0.6, -T, 1], [w + 5, -T + 18], [w - 1 + b, -26], [w + ab + sx, y1, 1], [sx, y1 + 6], [-w - ab + sx, y1, 1], [-w + 1 - b, -26], [-w - 5, -T + 18]], { cor: R.cor, lw: 5, vol: 0.2, dentro: () => {
      const c = R.corEnfeite, alto = T + y1;
      if (R.enfeite === 'listra') for (let i = 0; i < alto / 18; i++) risco([[-90, -T + 16 + i * 18], [0, -T + 21 + i * 18], [90, -T + 16 + i * 18]], 5, 5, { modo: c });
      if (R.enfeite === 'bolinha') for (let i = 0; i < 8 * Math.ceil(alto / 19); i++) forma(elipse(-66 + 19 * (i % 8) + (floor(i / 8) % 2) * 9.5 + 5 * (hash(i, F.sem) - 0.5), -T + 14 + 19 * floor(i / 8) + 5 * (hash(i, F.sem + 2) - 0.5), 3.4, 3.4, 6), { cor: c, lw: 0, h: 0, vol: 0 });
      if (R.enfeite === 'barra') risco([[-90, y1 - 14], [0, y1 - 8], [90, y1 - 14]], 6, 6, { modo: c });
    } });
    if (R.tipo === 'casaco') { const x = p.v * 12; risco([[x, -T + 9], [x * 1.2, -30], [x + sx, y1 + 4]], 4, 4); for (let i = 0; i < 4; i++) forma(elipse(x + 9, -T + 28 + i * 28, 4.2, 4.2, 6), { cor: R.corEnfeite, lw: 2.4, h: 0, vol: 0 }); }
    if (R.tipo === 'camisa') risco([[p.v * 9, -T + 10], [p.v * 11, 10]], 2.6, 2.6);
  }

  /* ---- corpo inteiro: a origem é o chão, entre os pés ----
     p = { v: -1 a 1 para onde vira, qx, qy quadril, lean, peE: [x, y, giro], peD, maoE: [x, y] ou { a: ângulo, e: 0 a 1 esticado }, maoD,
           mE, mD pose da mão, dobraE, dobraD lado do cotovelo, cara: {...}, saia, voa, segura: { l: 1 ou -1, fn(ponto, ângulo), antes } } */
  function pessoa(F, x, y, p = {}, esc = 1, antes) {
    p = { v: 0, ...p };
    com({ x, y, s: esc, sem: F.sem }, () => {
      const a = abs(p.v), ca = max(0.35, cos(p.v * 1.15)), dir = p.v < 0 ? -1 : 1, hip = [p.qx || 0, -F.perna + (p.qy || 0)], ln = p.lean || 0, tr = F.tronco + sin(S.t * 2.1 + F.sem) * 1.3, sola = F.sapato === 'bota' ? 40 : 14,
        rot = (u, v) => [hip[0] + u * cos(ln) - v * sin(ln), hip[1] + u * sin(ln) + v * cos(ln)];
      for (const l of [-1, 1]) { const q = l < 0 ? p.peE : p.peD; if (!q || p.voa) continue; const dx = q[0] - (hip[0] + l * F.quad * 0.72 * ca), dy = q[1] - sola - hip[1] - 4, m = F.coxa[0] + F.coxa[1] - 1; if (abs(dx) < m) hip[1] += max(0, dy - sqrt(m * m - dx * dx)); }
      const G = { a, tr, hip, ca }, longe = p.v >= 0 ? 1 : -1, pd = a > 0.25 ? dir : 0, saia = F.roupa.tipo === 'vestido';
      const perna = l => {
        const q = (l < 0 ? p.peE : p.peD) || [l * F.quad * lerp(1, 0.45, a), 0, 0];
        membro([hip[0] + l * F.quad * 0.72 * ca, hip[1] + 4], [q[0] - (pd || l * 0.2), q[1] - sola], F.coxa[0], F.coxa[1], pd ? -pd : l * -0.6, F.pernaW, saia || !F.calca ? F.pele : F.calca, { h: 1, limpa: saia || !F.calca });
        pe([q[0], q[1] - 5], q[2] || 0, F.sapato, F.corSapato, F.peS || 1, pd || (l < 0 ? -0.55 : 0.55), F.pele);
      };
      const braco = l => {
        const L = l < 0 ? 'E' : 'D', om = rot(l * F.ombro * ca, -tr + 12), q = p['mao' + L], cm = F.braco[0] + F.braco[1], an = q ? q.a : 0.12, e = (q && q.e) || 0.94,
          m = Array.isArray(q) ? q : [om[0] + l * sin(an) * cm * e, om[1] + cos(an) * cm * e],
          r = membro(om, m, F.braco[0], F.braco[1], p['dobra' + L] ?? l, F.bracoW, F.pele, { limpa: 1, manga: F.manga, corManga: F.corManga || F.roupa.cor || 'acento' }), sg = p.segura && p.segura.l === l && p.segura;
        /* a manga nasce do ombro: sem esta emenda ela parece uma caixa encostada no corpo */
        if (F.manga && typeof F.roupa !== 'function' && !q?.solta) { const w = F.bracoW[0]; forma(elipse(om[0] - l * w * 0.78, om[1] + w * 1.05, w * 0.95, w * 1.5, 10), { cor: F.corManga || F.roupa.cor || 'acento', lw: 0, vol: 0, h: 0 }); }
        if (sg && sg.antes) sg.fn(r.b, r.ang);
        mao(r.b, p['ang' + L] ?? r.ang, p['m' + L] || 'solta', F.pele, F.maoS || 1, l, { velho: F.rugas });
        if (sg && !sg.antes) sg.fn(r.b, r.ang);
      };
      perna(longe); perna(-longe);
      const bracos = [longe, -longe], atras = l => (l < 0 ? p.atrasE : p.atrasD) ?? (a > 0.3 && l === longe), sobre = l => (l < 0 ? p.sobreE : p.sobreD);
      for (const l of bracos) if (atras(l)) braco(l);
      const pc = rot(0, -tr + 6), cb = rot(0, -tr - (F.pescoco || 8));
      forma([[pc[0] - F.R * 0.24, pc[1] + 4], [cb[0] - F.R * 0.22, cb[1] - F.R * 0.3], [cb[0] + F.R * 0.22, cb[1] - F.R * 0.3], [pc[0] + F.R * 0.24, pc[1] + 4]], { cor: escuro(F.pele, 0.82), lw: 4, limpa: 1 });
      com({ x: hip[0], y: hip[1], r: ln }, () => veste(p, G, F));
      if (antes) antes(rot, G);
      const cabe = () => cabeca(F, cb[0] + (p.cabX || 0) + p.v * 5, cb[1] + 4 + (p.cabY || 0), { yaw: p.v * 0.75, ...p.cara, roll: ((p.cara && p.cara.roll) || 0) + ln * 0.5 });
      for (const l of bracos) if (!atras(l) && !sobre(l)) braco(l);
      cabe();
      for (const l of bracos) if (!atras(l) && sobre(l)) braco(l); // mão que passa na frente do rosto
      // principal: 'pes' (dança, chute, passo que conta a história) ou 'corpo': a legenda não pode cobrir
      if (p.principal && !S.silh) { const q = [p.peE || [-F.quad, 0], p.peD || [F.quad, 0]], xs = q.map(v => v[0]), ys = q.map(v => v[1]), corpo = p.principal === 'corpo'; ocupa(`${corpo ? 'corpo' : 'pés'}${F.nome ? ` de ${F.nome}` : ''}`, [[min(...xs, corpo ? -F.ombro : 1e9) - 26, corpo ? cb[1] - F.R : min(...ys) - 46], [max(...xs, corpo ? F.ombro : -1e9) + 26, max(...ys) + 4]]); }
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
  return { ficha, pessoa, cabeca, pintaRosto, mao, maoPerto, pe, membro, junta, esfera, rosto, espelha, pele, olho, sobrancelha, boca, nariz, orelha, atua, piscar, falar, passo, passoFrente };
}
