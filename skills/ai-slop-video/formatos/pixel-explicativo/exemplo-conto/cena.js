/* Conto curto sem fala: o guarda-chuva furado.
   Três acertos → um erro → exclusão → o defeito resolve o que ninguém resolvia → volta ao começo. */
module.exports = k => {
  const { S, clamp, lerp, lin, ramp, ease, back, hash, h2, K, KP, rect, ell, elo, pl, poly, px, forma, TINTA, NT } = k;
  const X = [42, 100, 158, 216], CHAO = 322;
  const CORES = [
    ['#7e1f45', '#c23a63', '#ee5d80', '#ff8fa3', '#ffc9cf'],
    ['#8a4a10', '#d1801f', '#f7ae35', '#ffd06a', '#ffeeb5'],
    ['#0f5450', '#1f8a78', '#38bd98', '#7ee0b4', '#c9f7dc'],
    ['#3f2a7a', '#6a4bbd', '#9271e6', '#b9a0fa', '#e2d6ff'],
  ];

  /* ---------- personagens ---------- */
  const FUROS = [[-0.62, -0.28, 0.085], [-0.3, -0.72, 0.075], [0.36, -0.7, 0.09], [0.66, -0.3, 0.075]];
  /* cúpula com gomos, ponta, cabo e rosto. e: tamanho (1 = 27 pixels de meia largura) */
  function guarda(x, y, cor, humor, t, o = {}) {
    const { e = 1, amassa = 0, inclina = 0, furos = false, olha = 0, cabo = 44, abre = 1 } = o, W = 27 * e * (1 + amassa * 0.6) * abre, H = 25 * e * (1 - amassa) * (1 + (1 - abre) * 0.9), c = Math.cos(inclina), s = Math.sin(inclina), P = CORES[cor], R = (a, b) => [x + a * c - b * s, y + a * s + b * c];
    const g = Math.max(1, Math.round(1.6 * e)), L = cabo * e;
    const curva = [R(0, 0), R(0, L * 0.8), ...[0, 1, 2, 3, 4, 5].map(i => R(4 * e - Math.cos((i / 5) * Math.PI) * 4 * e, L * 0.8 + Math.sin((i / 5) * Math.PI) * 5 * e))];
    pl(curva, TINTA, g + 2); pl(curva, '#b8743c', g); pl([R(-0.4, 2), R(-0.4, L * 0.7)], '#e8b070', 1);
    pl([R(0, -H + 1), R(0, -H - 5 * e)], TINTA, g + 2); pl([R(0, -H + 1), R(0, -H - 4 * e)], '#ffeeb5', g);
    forma(x - W - H * 0.4 - 3, y - H - 6 * e, x + W + H * 0.4 + 3, y + 9 * e, (a, b) => {
      const dx = a + 0.5 - x, dy = b + 0.5 - y, u = (dx * c + dy * s) / W, v = (-dx * s + dy * c) / H;
      if (Math.abs(u) > 1) return null;
      const barra = 0.04 + 0.17 * Math.abs(Math.sin((u + 1) * Math.PI * 2)) - 0.1;
      if (v > -barra + 0.06 || v < -Math.sqrt(1 - u * u)) return null;
      if (furos) for (const [p, q, r] of FUROS) if (Math.hypot((u - p) * W, (v - q) * H * 0.95) < r * 27 * e * 1.25) return null;
      /* gomos: a nervura escurece, o meio de cada um clareia */
      const m = u / Math.max(0.15, Math.sqrt(Math.max(0.02, 1 - v * v))), n = ((m + 1) * 2) % 1, ner = Math.abs(n - 0.5) * 2;
      return clamp(0.62 - u * 0.28 - v * 0.24 - ner ** 5 * 0.3 - (v > -0.2 ? 0.16 : 0) + (Math.hypot(u + 0.45, v + 0.68) < 0.14 ? 0.5 : 0), 0, 0.99);
    }, P, { contorno: TINTA, larg: e > 1.5 ? 2 : 1 });
    const [fx, fy] = R(0, -H * 0.42);
    k.rosto(fx, fy, humor, t, { e: Math.max(1, e * 0.95), olha, face: P[1] });
  }
  /* pintinho: seco = 1, encharcado = 0 */
  function pinto(x, y, humor, t, o = {}) {
    const { seco = 1, amassa = 0, vira = 1, e = 1 } = o, r = 10 * e, R = r * (0.82 + 0.18 * seco), W = R * (1 + amassa), H = R * (1 - amassa), P = seco > 0.5 ? ['#a8650f', '#e09a1c', '#ffc93c', '#ffe272', '#fff6c2'] : ['#8a6a2a', '#bf9440', '#dcb95c', '#efd68a', '#f8eec0'];
    for (const q of [-1, 1]) { const a = x + q * 3 * e; pl([[a, y - 3 * e], [a, y - 1]], '#e0691c', Math.max(1, e)); rect(a - 1.5 * e, y - 1, 4 * e, Math.max(1, e), '#e0691c'); }
    /* penacho */
    for (const q of [-1, 0, 1]) pl([[x, y - 3 * e - H * 1.9], [x + q * 3 * e, y - 3 * e - H * 2 - (3 - Math.abs(q)) * e * (seco > 0.5 ? 1 : -0.4)]], TINTA, Math.max(1, e));
    k.blob(x, y - 3 * e - H, R, a => 1 + (seco > 0.5 ? 0.03 : 0.07) * Math.sin(a * (seco > 0.5 ? 9 : 5)), [TINTA, ...P], { sx: W / R, sy: H / R, ol: 1 });
    ell(x - vira * W * 0.72, y - 2 * e - H, 3 * e, 4.4 * e, P[1]);
    const by = y - 3 * e - H * 1.02;
    k.rosto(x + vira * 2, by - 2, humor, t, { e, larg: humor === 'espanto' ? 5.6 : 4, face: '#ff9a7a' });
    poly([[x + vira * 2 - 2.5 * e, by + 0.4 * e], [x + vira * 2 + 2.5 * e, by + 0.4 * e], [x + vira * 2, by + 4 * e]], '#e0691c');
  }
  /* nuvem com cara: lóbulos com contorno único */
  function nuvem(x, y, e, humor, t, brava = 0) {
    const L = [[-26, 3, 12], [-13, -6, 15], [4, -10, 17], [19, -3, 14], [30, 5, 10], [0, 5, 16], [-14, 7, 12], [16, 7, 12]].map(([a, b, r], i) => [x + a * e, y + (b + 0.8 * Math.sin(t * 2 + i)) * e, r * e]);
    const P = brava ? ['#4d5f86', '#6f84ab', '#93a9ca', '#b9cbe2'] : ['#7d97bd', '#a3bcda', '#cfe0f0', '#ffffff'];
    for (const [a, b, r] of L) ell(a, b, r + 2, r + 2, TINTA);
    for (const [a, b, r] of L) ell(a, b, r, r, P[0]);
    for (const [a, b, r] of L) ell(a - 0.5 * e, b - 2 * e, r * 0.95, r * 0.9, P[1]);
    for (const [a, b, r] of L) ell(a - 1.5 * e, b - 4 * e, r * 0.84, r * 0.74, P[2]);
    for (const [a, b, r] of L.slice(1, 4)) ell(a - 3 * e, b - 7 * e, r * 0.5, r * 0.36, P[3]);
    k.rosto(x + 2 * e, y, humor, t, { e: e * 1.15, larg: 8, face: '#f7a3b8' });
  }
  /* girassol no vaso. vida: 0 murcho, 1 em pé e aberto */
  function flor(x, y, vida, humor, t, e = 1, treme = 0) {
    const v = clamp(vida, 0, 1.15), sx = x + (Math.sin(t * 40) * 2 * treme) * e, topo = [sx + lerp(30, 0, v) * e + Math.sin(t * 2) * e * v, y - lerp(36, 82, v) * e], meio = [x + lerp(8, -2, v) * e, y - lerp(48, 52, v) * e];
    const haste = k.smooth([[x, y - 18 * e], [x + 2 * e, y - 34 * e], meio, topo]);
    pl(haste, TINTA, 4 * e); pl(haste, v > 0.5 ? '#3f9a4a' : '#8a9a4a', 2 * e);
    for (const q of [-1, 1]) ell(x + q * 9 * e, y - (30 + 5 * v) * e, 8 * e, 3.4 * e, TINTA, q * lerp(0.9, -0.5, v)), ell(x + q * 9 * e, y - (30 + 5 * v) * e, 8 * e - 1, 3.4 * e - 1, v > 0.5 ? '#57b85a' : '#9aa552', q * lerp(0.9, -0.5, v));
    const R = lerp(15, 21, v) * e, n = 14, abre = lerp(0.72, 1, v);
    for (const [d, c] of [[1.5, TINTA], [0, null]]) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + 0.1 * Math.sin(t * 2), r = R * abre; ell(topo[0] + Math.cos(a) * r * 0.78, topo[1] + Math.sin(a) * r * 0.78, r * 0.42 + d, r * 0.2 + d, c || (v > 0.5 ? (i % 2 ? '#ffc62e' : '#ffdf6b') : i % 2 ? '#c9a24a' : '#dbbb6a'), a); }
    k.blob(topo[0], topo[1], R * 0.68, null, [TINTA, ...(v > 0.5 ? ['#7a3f1c', '#a65b28', '#c97b3a', '#e09a55'] : ['#6a5138', '#86694a', '#a08460', '#b59a74'])], { ol: 1 });
    k.rosto(topo[0], topo[1] - e, humor, t, { e: e * 0.9, larg: 4.5, face: '#ff8a6a' });
    /* vaso */
    forma(x - 20 * e, y - 21 * e, x + 20 * e, y + 1, (a, b) => { const q = (y - b) / (20 * e), w = (b < y - 14 * e ? 17 : lerp(11, 14.5, q)) * e, u = (a + 0.5 - x) / w; return Math.abs(u) > 1 || q > 1 ? null : clamp(0.72 - u * 0.36 - (q < 0.72 && q > 0.62 ? 0.4 : 0), 0, 0.99); }, ['#7a2f1c', '#b0482a', '#d9683c', '#f08a55', '#ffb583'], { contorno: TINTA, larg: e > 1.5 ? 2 : 1 });
  }

  /* ---------- cenários ---------- */
  const casas = (y, w, n, s, pal) => { for (let i = 0; i < n; i++) { const a = (i / n) * w + hash(i + s) * 8, l = w / n + 6, h = 44 + hash(i + s + 9) * 58, c = pal[i % pal.length]; rect(a - 1, y - h - 1, l + 2, h + 1, '#5a5a92'); rect(a, y - h, l, h, c[0]); rect(a, y - h, 3, h, c[2]); poly([[a - 4, y - h], [a + l / 2, y - h - 20], [a + l + 4, y - h]], '#5a5a92'); poly([[a - 1, y - h - 1], [a + l / 2, y - h - 17], [a + l + 1, y - h - 1]], c[1]); for (let q = 0; q < 2; q++) for (let j = 0; j < Math.floor(h / 26); j++) { const jx = a + 8 + q * (l / 2 - 2), jy = y - h + 10 + j * 24; rect(jx - 1, jy - 1, 11, 14, '#5a5a92'); rect(jx, jy, 9, 12, hash(i * 7 + q + j * 3 + s) > 0.55 ? '#ffe9a0' : '#8fb4d8'); rect(jx, jy + 5, 9, 1, '#5a5a92'); } } };
  const ceu = (w, h) => { const c = KP(['#7f97cc', '#93abd8', '#a9c0e2', '#c1d4ea', '#d8e5f0', '#ece9ee']); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = y / 46 + (k.bay(x, y) - 0.5) * 0.34; px(x, y, c[clamp(Math.floor(q), 0, 5)]); } };
  const cerca = (y, w) => { rect(0, y + 10, w, 5, TINTA); rect(0, y + 11, w, 3, '#f0d3c0'); for (let x = 2; x < w; x += 15) { poly([[x - 1, y + 46], [x - 1, y + 2], [x + 5, y - 5], [x + 12, y + 2], [x + 12, y + 46]], TINTA); poly([[x, y + 46], [x, y + 3], [x + 5.5, y - 3], [x + 11, y + 3], [x + 11, y + 46]], '#fff1e4'); rect(x + 8, y + 4, 3, 42, '#f0d3c0'); } };
  const VERDE = ['#57a865', '#62b26a', '#6cbb6e', '#79c575'];
  const flores = (n, y0, y1, w, s) => { for (let i = 0; i < n; i++) { const x = hash(i + s) * w, y = lerp(y0, y1, hash(i + s + 40)), c = ['#ff8fb0', '#ffe272', '#ffffff', '#b9a0fa'][i % 4]; rect(x, y + 2, 1, 4, '#2f6f48'); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) px(x + a, y + b, K(c)); px(x, y, K('#f29a2e')); } };
  /* folhas grandes na frente: fecham o quadro embaixo */
  const moita = (y, s) => { for (let i = 0; i < 7; i++) k.folhagem(i * 46 - 4, y + hash(i + s) * 14, 36, 30, 300, ['#256050', '#2f7a58', '#459760', '#72bd6a', '#a8e07e'], i * 43 + s, 2); };
  const RUA = k.tela(270, 480, () => {
    ceu(270, 480);
    casas(272, 270, 5, 3, [['#f2b8b0', '#d9707c', '#ffd5c8'], ['#f5d9a0', '#c98a5a', '#fff0c9'], ['#b8d8cc', '#5f9f9a', '#d9f0e2'], ['#cfbdea', '#8a72c0', '#e8dcfa']]);
    for (let i = 0; i < 9; i++) k.folhagem(i * 34 + 4, 270 - hash(i) * 6, 24, 18, 170, ['#2f6f5a', '#3f8a5a', '#5aa866', '#86cc7a', '#b4e58e'], i * 31 + 5);
    cerca(262, 270);
    k.grama(298, 270, 480, VERDE);
    /* calçada onde todos ficam */
    for (let y = 306; y < 346; y++) for (let x = 0; x < 270; x++) { const r = Math.floor((y - 306) / 13), u = (x + (r % 2) * 17) % 34, v = (y - 306) % 13; px(x, y, K(y < 308 || y > 343 ? '#8a6f86' : u < 1 || v < 1 ? '#c9a9ac' : h2(Math.floor((x + (r % 2) * 17) / 34), r) > 0.6 ? '#f3dccf' : '#ead0c6')); }
    flores(40, 372, 440, 270, 7);
    for (const [x, y, r] of [[48, 408, 30], [206, 436, 38]]) { ell(x, y, r + 2, r * 0.32 + 2, '#2f6f5a'); ell(x, y, r, r * 0.32, '#7fb4e0'); ell(x - r * 0.3, y - 2, r * 0.4, r * 0.08, '#d3efff'); }
    moita(470, 5);
  });
  const JARDIM = k.tela(270, 480, () => {
    ceu(270, 480);
    for (let i = 0; i < 8; i++) k.folhagem(i * 40 - 4, 262 - hash(i + 3) * 30, 40, 44, 420, ['#3f7f78', '#4f988a', '#68b096', '#8ac8a4', '#b2e0b4'], i * 57 + 2, 1);
    for (let i = 0; i < 6; i++) k.folhagem(i * 54, 300, 38, 26, 340, ['#256050', '#2f7a58', '#459760', '#72bd6a', '#a8e07e'], i * 91 + 6, 1);
    k.grama(314, 270, 480, VERDE);
    flores(44, 374, 446, 270, 90);
    ell(135, 356, 74, 15, '#6a4a3a'); ell(135, 354, 72, 13, '#93684a'); ell(128, 351, 50, 6, '#ab7d58');
    moita(474, 60);
  });

  /* ---------- cenas ---------- */
  const NV = ['um', 'dois', 'tres', 'falha'];
  const topoGuarda = (gx, gy, e) => x => { const u = (x - gx) / (27 * e); return Math.abs(u) < 1 ? gy - 25 * e * Math.sqrt(1 - u * u) : null; };
  /* fila na calçada. st(i) diz humor, selo e pose de cada um */
  function rua(c, t, st, nx, chove, hn = 'feliz') {
    k.mundo(RUA, { x: 135, y: 240, sx: 135, sy: 240 });
    const G = X.map((x, i) => ({ x, y: 268, humor: 'feliz', selo: null, u: 9, ...st(i) }));
    /* gota que entra pelos furos do quarto */
    const y = x => { for (let i = 0; i < 4; i++) { const h = topoGuarda(G[i].x, G[i].y, 1)(x); if (h === null || G[i].fora) continue; if (i === 3 && FUROS.some(f => Math.abs((x - G[i].x) / 27 - f[0]) < 0.12)) return CHAO + 4; return h; } return CHAO + 6; };
    G.forEach((g, i) => { if (g.pinto) pinto(g.pinto.x, CHAO + 9 + (g.pinto.y || 0), g.pinto.humor, t, { e: 1.3, ...g.pinto }); });
    if (chove > 0) k.chuva(nx - 26, nx + 26, 172, y, t, { forca: 0.75 * chove });
    G.forEach((g, i) => { guarda(g.x, g.y + (g.dy || 0), i, g.humor, t, { furos: i === 3, ...g }); });
    X.forEach((x, i) => { rect(x - 1, 356, 3, 14, TINTA); k.selo(x, 358, G[i].selo, G[i].u, 9); });
    nuvem(nx, 146 + 2 * Math.sin(t * 2.4), 1, hn, t);
  }
  const ini = (c, i) => c.em(NV[i]);
  return {
    tempo: { duracao: 18, partes: [['um', 1.35], ['dois', 1.2], ['tres', 1.2], ['falha', 1.9], ['sai', 1.6], ['forte', 1.5], ['seca', 2.1], ['furado', 3.5], ['festa', 1.7], ['volta', 1.95]] },
    capa: { em: 'furado:78%', linhas: ['O GUARDA-CHUVA', 'FURADO'] },
    efeitos: [
      { som: 'agua', em: 'inicio', dur: 5.4, g: 0.5 },
      ...[0, 1, 2].map(i => ({ som: 'pop', em: NV[i] + ':58%', f: k.nota(i * 2, 520), g: 1.6 })),
      { som: 'bolhas', em: 'falha:22%', dur: 0.7 },
      { som: 'erro', em: 'falha:50%' },
      { som: 'queda', em: 'sai:8%', dur: 0.6 },
      ...[30, 52, 74].map(p => ({ som: 'mola', em: `sai:${p}%`, g: 0.6 })),
      { som: 'agua', em: 'forte', dur: 1.7, g: 1.1 },
      { som: 'impacto', em: 'forte:12%', g: 0.5 },
      { som: 'mola', em: 'seca:8%' }, { som: 'erro', em: 'seca:66%', g: 0.8 },
      { som: 'mola', em: 'furado:6%', g: 0.7 }, { som: 'mola', em: 'furado:16%', g: 0.7 },
      { som: 'agua', em: 'furado:24%', dur: 2, g: 0.35 },
      { som: 'subida', em: 'furado:34%', dur: 1, g: 0.6 },
      { som: 'acerto', em: 'furado:66%' },
      ...[0, 1, 2, 3].map(i => ({ som: 'sino', em: `festa+${(0.1 + i * 0.16).toFixed(2)}`, f: k.nota(i * 2, 523), g: 0.8 })),
      { som: 'whoosh', em: 'volta', dur: 0.4, g: 0.7 },
    ],
    cenas: [
      {
        id: 'rua',
        ate: 'forte',
        desenhar(c) {
          const t = c.t, T = k.passo(t, 15), vez = NV.reduce((a, n, i) => (t >= c.em(n) ? i : a), 0), u0 = c.em('falha:50%'), sai = k.lin(t, c.em('sai:20%'), c.em('sai:92%'));
          /* a nuvem anda de um para outro e para em cima de cada um */
          let nx = X[0]; for (let i = 1; i < 4; i++) nx = lerp(nx, X[i], ease(lin(t, ini(c, i) - 0.1, ini(c, i) + 0.35)));
          nx += 90 * ease(lin(t, c.em('sai'), c.em('sai:60%')));
          const chove = 1 - ramp(t, c.em('falha:86%'), c.em('sai'));
          rua(c, T, i => {
            const passou = i < 3 ? c.em(NV[i] + ':58%') : u0, certo = t >= passou, alegre = i < 3 && certo && t < passou + 0.9, susto = i < 3 && t > u0 - 0.1 && t < c.em('sai:40%'), pulo = alegre ? -5 * Math.abs(Math.sin((t - passou) * 9)) * (1 - lin(t, passou, passou + 0.8)) : 0;
            const px0 = X[i] - 13;
            if (i < 3) return { selo: certo ? true : null, u: t - passou, humor: susto ? 'espanto' : alegre ? 'rindo' : 'feliz', olha: susto ? 1 : clamp((nx - X[i]) / 60, -1, 1), dy: pulo, pinto: { x: px0, y: pulo * 1.4, humor: susto ? 'espanto' : certo ? 'rindo' : 'feliz' } };
            /* o quarto: vaza, o pintinho se encharca, foge para baixo do vizinho; ele vai embora */
            const molha = lin(t, c.em('falha:22%'), c.em('falha:50%')), foge = lin(t, c.em('falha:72%'), c.em('sai:18%')), h = k.saltos(foge, px0, X[2] + 15, 3, 9), s = k.saltos(sai, X[3], 330, 4, 16), bravo = t > u0;
            return { selo: t >= u0 ? false : null, u: t - u0, x: s.x, dy: s.y, amassa: s.amassa, humor: t > u0 ? 'triste' : molha > 0 ? 'espanto' : 'feliz', inclina: sai > 0 ? 0.12 : 0, fora: sai > 0, abre: 1 - 0.2 * ramp(t, c.em('sai'), c.em('sai:20%')), pinto: { x: foge > 0 ? h.x : px0 + (molha > 0 && foge <= 0 ? Math.round(Math.sin(T * 60)) : 0), y: h.y, amassa: h.amassa, seco: 1 - molha, vira: foge > 0 ? -1 : 1, humor: molha > 0.3 ? (foge > 0 ? 'apertado' : bravo ? 'bravo' : 'espanto') : 'feliz' } };
          }, nx, chove, t > u0 ? 'espanto' : 'feliz');
          if (sai > 0) k.simbolos(t - c.em('sai:20%'), k.saltos(sai, X[3], 330, 4, 16).x - 12, 262, 'gota', { n: 4, cor: '#6fc3f7', larg: 20, alt: -30, dur: 0.9 });
        },
      },
      {
        id: 'jardim',
        de: 'forte',
        ate: 'volta',
        entrada: 'corte',
        desenhar(c) {
          const t = c.t, T = k.passo(t, 15), E = 2;
          k.mundo(JARDIM, { x: 135, y: 240, sx: 135, sy: 240 });
          const tenta = lin(t, c.em('seca'), c.em('seca:22%')), larga = lin(t, c.em('seca:78%'), c.em('furado')), chega = lin(t, c.em('furado'), c.em('furado:22%')), vida = back(lin(t, c.em('furado:36%'), c.em('furado:64%'))) * 1, festa = t >= c.em('furado:64%'), para = ramp(t, c.em('festa'), c.em('festa:30%'));
          /* quem está cobrindo a flor agora */
          const g1 = tenta > 0 && larga < 1, a = k.saltos(tenta, -70, 135, 2, 26), b = k.saltos(larga, 135, -80, 2, 22), d = k.saltos(chega, 350, 135, 3, 24), gx = g1 ? (larga > 0 ? b.x : a.x) : d.x, gp = g1 ? (larga > 0 ? b : a) : d, cobre = g1 || chega > 0, GY = 196;
          const topo = topoGuarda(gx, GY + gp.y, E), dentro = x => !g1 && FUROS.some(f => Math.abs((x - gx) / 54 - f[0]) < 0.075);
          const batida = x => { if (Math.abs(x - 135 - 20) < 34 && !(cobre && topo(x) !== null)) return 296; return 356; };
          const seco = g1 && tenta >= 1 && larga <= 0, sofre = !cobre || (tenta < 1 && g1) || (larga > 0 && g1) || (chega < 1 && !g1);
          const f = 1 - para;
          if (f > 0.02) k.chuva(42, 232, 128, x => { const h = cobre ? topo(x) : null; return h === null || dentro(x) ? batida(x) : h; }, t, { forca: f, v: 420 });
          /* por baixo dos furos sai chuvinha fina */
          if (!g1 && chega >= 1 && f > 0.02) k.chuva(gx - 44, gx + 44, GY + 2, 352, t, { forca: 0.28 * f, cor: '#8fd0f7', luz: '#e6fbff', v: 210, s: 9 });
          if (cobre) guarda(gx, GY + gp.y + (festa ? -5 * Math.abs(Math.sin((t - c.em('furado:64%')) * 6)) : 0), g1 ? 0 : 3, g1 ? (larga > 0 ? 'triste' : t > c.em('seca:55%') ? 'espanto' : 'feliz') : vida > 0.5 ? 'rindo' : chega < 1 ? 'triste' : 'espanto', T, { e: E, amassa: gp.amassa, furos: !g1, cabo: 30 });
          flor(135, 362, vida, vida > 0.6 ? 'rindo' : sofre ? 'apertado' : seco ? 'triste' : vida > 0.05 ? 'feliz' : 'espanto', T, 1.5, sofre && t < c.em('furado:22%') ? 1 : 0);
          nuvem(137, 104 + 2 * Math.sin(T * 2.4), 1.9, vida > 0.5 ? 'rindo' : 'bravo', T, vida > 0.5 ? 0 : 1);
          const erro = c.em('seca:62%'), ok = c.em('furado:66%');
          if (t >= erro && t < c.em('seca:92%')) k.selo(222, 262, false, t - erro, 15);
          if (t >= ok) k.selo(222, 262, true, t - ok, 15);
          k.simbolos(t - ok, 135, 236, 'coracao', { n: 9, larg: 190, alt: 120, dur: 1.9 });
          k.estilhacos(t - ok, 135, 236, 40, ['#ffd35a', '#ff8fa3', '#7ee0b4', '#e2d6ff'], { v: 130, dur: 1.1 });
        },
      },
      {
        id: 'volta',
        de: 'volta',
        entrada: 'varredura',
        desenhar(c) {
          /* todos de volta, agora com a flor; a nuvem retorna ao primeiro lugar e o vídeo emenda */
          const t = c.t, T = k.passo(t, 15), nx = lerp(-70, X[0], ease(lin(t, c.em('volta'), c.em('volta:88%')))), festa = 1 - ramp(t, c.em('volta:50%'), c.em('volta:75%'));
          rua(c, T, i => { const q = -5 * festa * Math.abs(Math.sin(c.tl * 8 + i)); return { selo: t < c.em('volta:80%') ? true : null, humor: festa > 0.3 ? 'rindo' : 'feliz', olha: -1, dy: q, pinto: i < 3 ? { x: X[i] - 13, y: q * 1.3, humor: festa > 0.3 ? 'rindo' : 'feliz' } : null }; }, nx, ramp(t, c.em('volta:70%'), c.em('volta:95%')));
          pinto(X[2] + 15, CHAO + 9 - 6 * festa * Math.abs(Math.sin(c.tl * 8 + 1)), 'rindo', T, { e: 1.3, vira: -1 });
          flor(X[3] - 11, CHAO + 8, 1, 'rindo', T, 0.62);
        },
      },
    ],
  };
};
