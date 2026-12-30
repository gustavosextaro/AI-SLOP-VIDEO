/* Parte "antena": as irmãs encostam a antena nela, o tremor passa pela antena e o recado chega.
   As antenas daqui são desenhadas à parte, porque a ponta tem de ficar grudada num corpo que rebola. */
module.exports = (k, p) => {
  const semAntena = H => k.personagem({ ...H.ficha, partes: H.ficha.partes.filter(q => q.id !== 'antena' && q.id !== 'bolinha') });
  const IRMAS = p.irmas.map(semAntena), PELO = '#5a3a2e', J = { x: 560, y: 812, esc: 0.88 }, BATE = 2 * Math.PI * 7;
  const bez = (A, B, C, u) => [0, 1].map(i => (1 - u) * (1 - u) * A[i] + 2 * u * (1 - u) * B[i] + u * u * C[i]);
  /* ponto do corpo da Jurema (a, b a partir do meio dela, sem escala) no quadro, já com o rebolado */
  const noCorpo = (t, a, b) => { const w = Math.sin(t * BATE), r = p.ANG + 0.14 * w, u = a * J.esc + 16 * w, v = b * J.esc; return [J.x + u * Math.cos(r) - v * Math.sin(r), J.y + u * Math.sin(r) + v * Math.cos(r)]; };

  const antena = (c, base, meio, ponta, fase) => {
    const L = [], w = Math.sin(c.t * BATE - 1.2 + fase);
    const M = [meio[0] + 9 * w, meio[1] - 9 * w];
    for (let i = 0; i <= 36; i++) { const u = i / 36, q = bez(base, M, ponta, u), o = 6 * Math.sin(u * 9 + c.t * BATE) * Math.sin(Math.PI * u); q[1] += o; L.push(q); }
    k.linha(L, { cor: '#ffffff', larg: 25 }); k.circ(ponta[0], ponta[1], 23, { cor: '#ffffff' });
    k.linha(L, { cor: PELO, larg: 13 }); k.circ(ponta[0], ponta[1], 16, { cor: PELO }); k.circ(base[0], base[1], 9, { cor: PELO });
    k.circ(ponta[0] - 5, ponta[1] - 5, 4.5, { cor: '#ffffff90' });
    /* o tremor viaja da ponta para a cabeça */
    for (let i = 0; i < 2; i++) { const u = 1 - ((c.t * 1.9 + fase + i / 2) % 1), q = L[Math.round(u * 36)]; k.circ(q[0], q[1], 8 * Math.sin(Math.PI * u) + 2, { cor: '#ffe3a6' }); }
  };
  /* marca de toque: dois arcos que se abrem a partir da ponta, para o lado de fora do corpo */
  const toque = (c, [x, y], rumo, fase) => { for (let i = 0; i < 2; i++) {
    const u = (c.t * 2.4 + fase + i / 2) % 1, r = 30 + 48 * u, L = [];
    for (let j = -5; j <= 5; j++) { const a = rumo + j * 0.13; L.push([x + r * Math.cos(a), y + r * Math.sin(a)]); }
    k.grupo({ alfa: Math.min(1, 1.8 * (1 - u)) }, () => k.linha(L, { cor: '#ffffff', larg: 8 * (1 - u) + 3, suave: true }));
  } };
  /* o recado que chegou: colmeia, rumo de 40° e a flor */
  const balao = (c, x, y, r, quando, bolas) => {
    const d = c.desde(quando); if (d < 0) return;
    bolas.forEach(([a, b, q], i) => { const v = k.back(k.clamp((d - i * 0.06) / 0.2)); if (v > 0) k.circ(a, b + 3 * Math.sin(c.t * 6 + i), q * v, { cor: '#ffffff' }); });
    const v = k.back(k.clamp((d - 0.14) / 0.3)); if (v <= 0) return;
    k.grupo({ x, y: y + 6 * Math.sin(c.t * 5), esc: v * (1 + 0.015 * Math.sin(c.t * BATE)) }, () => {
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + 0.2; k.circ(r * 0.62 * Math.cos(a), r * 0.62 * Math.sin(a), r * 0.42, { cor: '#ffffff' }); }
      k.circ(0, 0, r * 0.75, { cor: '#ffffff' });
      const e = r / 100, A = [-34 * e, 46 * e], u = k.ramp(d, 0.35, 0.65), comp = 104 * e, B = [A[0] + comp * p.D[0], A[1] + comp * p.D[1]];
      p.colmeia(A[0], A[1] + 16 * e, 0.27 * e);
      if (u > 0) k.linha([[A[0] + 14 * e * p.D[0], A[1] - 26 * e], B], { ate: u, cor: p.COR.rosa, larg: 8 * e });
      const f = k.back(k.clamp((d - 0.5) / 0.25)); if (f > 0) k.grupo({ x: B[0], y: B[1], esc: f }, () => p.flor(0, 0, 0.5 * e, 0.15 * Math.sin(c.t * 8)));
    });
  };

  return {
    titulo: { texto: 'Sinta o *tremor*', cor: p.COR.rosa },
    entra: 'corte',
    efeitos: [{ som: 'tremor', em: 'antena', dur: 3, g: 0.38 }, { som: 'sino', em: 'antena+1.4', g: 0.75 }, { som: 'acerto', em: 'antena+1.8', g: 0.75 }],
    desenhar(c) {
      const w = Math.sin(c.t * BATE), zoom = 1 + 0.025 * k.ease(c.p);
      k.camera({ y: 960, zoom: 1.35 + 0.08 * k.ease(c.p) }, () => k.grupo({ x: 3 * w }, () => p.favo.fundo(c.t)));
      k.grupo({ x: 540, y: 1240, esc: zoom }, () => k.grupo({ x: -540, y: -1240 }, () => {
        const B = noCorpo(c.t, 0, 190);
        p.ondas(B[0], B[1], c.t, 1); p.ondas(B[0], B[1], c.t + 0.31, 0.6);
        p.jurema(c, [['antena', 'para-tras', 'bravo'], ['antena+0.85', 'cintura', 'bravo'], ['antena+1.6', 'cintura', 'deboche'], ['antena+2.5', 'cintura', 'riso']], { ...J, ang: p.ANG, forca: 1 });
        const lista = [
          { H: IRMAS[0], x: 214, y: 1240, esc: 0.76, lado: 1, em: 'antena+1.4', fase: 0,
            atos: [['antena', 'solto', 'espanto'], ['antena+0.7', 'encolhe', 'duvida', { olhar: [0.7, -0.4] }], ['antena+1.4', 'mostra', 'riso', { lado: -1 }], ['antena+2.3', 'joia', 'feliz', { lado: -1 }]],
            toques: [[-96, 150], [-82, 236]], meio: [[60, -130], [90, 30]], rumo: [Math.PI + 1.1, Math.PI - 0.9] },
          { H: IRMAS[1], x: 852, y: 1240, esc: 0.76, lado: -1, em: 'antena+1.8', fase: 0.4,
            atos: [['antena', 'pensa', 'duvida'], ['antena+0.95', 'da-de-ombros', 'duvida', { olhar: [-0.8, -0.3] }], ['antena+1.8', 'comemora', 'encanto'], ['antena+2.6', 'comemora', 'riso']],
            toques: [[98, 160], [64, 252]], meio: [[-90, -115], [-120, 60]], rumo: [-0.1, 1.5] },
        ];
        for (const q of lista) {
          /* o mesmo compasso dela, um tiquinho atrasado: o tremor veio pela antena */
          const j = Math.sin(c.t * BATE - 1.2), pega = c.batida(q.em, 6) * (c.desde(q.em) >= 0 ? 1 : 0);
          const at = { x: q.x + 6 * j, y: q.y, esc: q.esc };
          k.grupo({ x: q.x, y: q.y, rot: 0.025 * j, esc: [1 + 0.012 * j, 1 - 0.018 * j + 0.05 * pega] }, () => k.grupo({ x: -q.x, y: -q.y }, () => q.H.atua(c, q.atos, at)));
          const R = q.H.ponto('rosto'), base = s => [R[0] + s * 66 * q.esc, R[1] - 128 * q.esc];
          q.toques.forEach((T, i) => {
            const P = noCorpo(c.t, ...T), b = base(i ? q.lado : -q.lado), m = q.meio[i];
            antena(c, b, [b[0] + m[0], b[1] + m[1]], P, q.fase + i * 0.3);
            toque(c, P, q.rumo[i], q.fase + i * 0.3);
          });
          const d = c.desde(q.em);
          if (d >= 0) { const u = k.clamp(d / 0.45), bx = R[0] - q.lado * 118, by = R[1] - 168;
            k.estalo(bx, by, u, { cor: '#ffffff', r: 74, n: 9 });
            const e = k.back(k.clamp(d / 0.2)) * (0.85 + 0.15 * Math.sin(c.t * 12)); k.brilho(bx, by, 34 * e, { borda: '#bfe3f2', gira: 0.3 * Math.sin(c.t * 5) }); }
        }
        balao(c, 172, 640, 108, 'antena+1.5', [[128, 800, 13], [138, 764, 19]]);
        balao(c, 926, 640, 88, 'antena+1.9', [[912, 792, 12], [918, 756, 17]]);
      }));
      p.favo.frente(c.t);
    },
  };
};
