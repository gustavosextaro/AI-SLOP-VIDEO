/* O que "fora" e "mapa" têm em comum: a fatia do ângulo, o clarão nas retas e pulsos que correm por elas. */
module.exports = (k, p) => {
  const FIM_SOL = [540, 630], FIM_FLOR = [p.P[0] + 560 * p.D[0], p.P[1] + 560 * p.D[1]];
  const noArco = (a, r = 250) => [p.P[0] + r * Math.sin(a), p.P[1] - r * Math.cos(a)];
  const curva = (u, r = 250) => Array.from({ length: 17 }, (_, i) => noArco((p.ANG * u * i) / 16, r));
  return {
    FIM_SOL, FIM_FLOR, noArco,
    /* fatia translúcida entre as retas; desenhe antes delas */
    fatia: (u, alfa) => u > 0 && alfa > 0 && k.grupo({ alfa }, () =>
      k.area([p.P, ...curva(u)], { cor: k.degradeRadial(p.P[0], p.P[1], 250, [[0, '#ffffff66'], [1, '#ffffff']]) })),
    /* halo macio em volta de um traço, sem usar k.brilho */
    halo: (L, cor, f, larg = 14) => f > 0.01 && [60, 47, 35, 24, 14].forEach((q, i) => k.grupo({ alfa: Math.min(1, f) * (0.07 + 0.035 * i) }, () => k.linha(L, { cor, larg: larg + q }))),
    /* clarão branco sobre as duas retas e o arco */
    clarao: f => f > 0.01 && k.grupo({ alfa: f }, () => {
      for (const L of [[p.P, FIM_SOL], [p.P, FIM_FLOR], curva(1)]) { k.grupo({ alfa: 0.35 }, () => k.linha(L, { cor: '#ffffff', larg: 44 })); k.linha(L, { cor: '#ffffff', larg: 18 }); }
    }),
    /* pedaço claro que corre de A a B: u de 0 a 1 */
    corre: (A, B, u, cor = '#ffffff') => { if (u <= 0 || u >= 1) return; const q = v => [k.lerp(A[0], B[0], v), k.lerp(A[1], B[1], v)];
      k.linha([q(k.clamp(u * 1.25 - 0.25)), q(k.clamp(u * 1.25))], { cor, larg: 22 }); },
  };
};
