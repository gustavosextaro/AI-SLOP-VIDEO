/* Lá fora: a Jurema sai da colmeia, acha a flor e guarda o ângulo entre ela e o Sol. */
module.exports = (k, p) => {
  const R = require('./rumo.js')(k, p);
  /* flores do campo: nem rosa nem amarelas, para não competir com a flor e o Sol. [x, y, tamanho, cor] */
  const MATO = [[88, 742, 0.3, 0], [214, 716, 0.26, 1], [352, 700, 0.24, 2], [702, 694, 0.24, 1], [806, 806, 0.36, 2], [1012, 792, 0.36, 0], [448, 806, 0.34, 0],
    [66, 868, 0.46, 2], [760, 978, 0.54, 0], [978, 946, 0.54, 1], [850, 1098, 0.72, 2], [1006, 1176, 0.82, 0], [58, 1182, 0.8, 1], [700, 1206, 0.66, 1]];
  const PETALA = [['#ffffff', '#b9a6f0'], ['#b79bff', '#ffffff'], ['#8fd0ff', '#ffffff']];
  const TUFOS = [[150, 776, 0.4], [600, 716, 0.3], [990, 742, 0.34], [420, 902, 0.55], [690, 884, 0.5], [900, 1010, 0.7], [380, 1226, 0.9], [936, 1218, 1], [120, 1226, 1], [640, 1090, 0.65],
    [230, 1560, 1.3], [840, 1610, 1.4], [540, 1760, 1.6], [90, 1740, 1.6], [1010, 1800, 1.7]];
  const vento = (t, x) => 0.1 * Math.sin(t * 2.2 + x * 0.008) + 0.04 * Math.sin(t * 5.1 + x * 0.02);
  const tufo = (x, y, e, t) => k.grupo({ x, y, esc: e }, () => [-26, -12, 0, 13, 27].forEach((dx, i) => {
    const h = 44 + 22 * k.hash(x + i), v = dx * 0.7 + 90 * vento(t, x + dx);
    k.area([[dx * 0.5 - 6, 0], [dx * 0.6 + v * 0.4 - 3, -h * 0.6], [dx * 0.6 + v, -h], [dx * 0.6 + v * 0.4 + 5, -h * 0.55], [dx * 0.5 + 6, 0]], { cor: i % 2 ? '#2f8452' : '#3f9d62' });
  }));
  const florzinha = (x, y, e, n, t) => k.grupo({ x, y, esc: e, rot: vento(t, x) }, () => {
    k.linha([[0, 0], [5, -34], [0, -70]], { suave: true, cor: '#2f7f4f', larg: 9 });
    for (let i = 0; i < 6; i++) k.grupo({ x: 0, y: -74, rot: (i * Math.PI) / 3 }, () => k.circ(0, -19, 13, { ry: 17, cor: PETALA[n][0] }));
    k.circ(0, -74, 12, { cor: PETALA[n][1] });
  });
  const nuvem = (x, y, e, alfa) => k.grupo({ x, y, esc: e, alfa }, () => {
    k.area([[-150, 34], [-138, -8], [-92, -26], [-60, -72], [4, -88], [58, -58], [104, -44], [150, -6], [146, 34], [0, 42]], { suave: true, cor: k.degrade(0, -90, 0, 44, ['#ffffff', '#dff1fb']) });
  });
  const moita = (x, y, e) => k.grupo({ x, y, esc: e }, () => k.area([[-90, 14], [-84, -26], [-46, -48], [-8, -72], [40, -50], [82, -30], [92, 14]], { suave: true, cor: k.degrade(0, -70, 0, 16, ['#6fbf83', '#7fcf8c']) }));

  /* voo: sai da boca da colmeia, dá uma voltinha e paira. s = segundos na cena */
  const ROTA = k.smooth([[540, 1192], [462, 1174], [388, 1132], [330, 1070], [250, 1000]], 10);
  const lugar = s => {
    const u = k.ease(k.clamp((s - 0.05) / 0.6)), f = u * (ROTA.length - 1), i = Math.min(ROTA.length - 2, Math.floor(f)), q = k.ramp(s, 0.5, 0.9);
    return { x: k.lerp(ROTA[i][0], ROTA[i + 1][0], f - i) + q * 7 * Math.sin(s * 2.1), y: k.lerp(ROTA[i][1], ROTA[i + 1][1], f - i) + q * 10 * Math.sin(s * 5.2), u,
      ang: -0.42 * Math.sin(Math.PI * u) + q * 0.06 * Math.sin(s * 5.2 + 1.2), esc: k.lerp(0.18, 0.62, k.ease(u)) };
  };
  const borrao = (o, t) => k.grupo({ x: o.x, y: o.y, rot: o.ang, esc: o.esc }, () => [-1, 1].forEach(l => [-0.12, 0.14, 0.4, 0.66].forEach((a, i) => {
    const bate = 0.1 * Math.sin(t * 2 * Math.PI * 11 + i * 1.7);
    k.grupo({ x: l * 56, y: 100, rot: l * (a + bate), alfa: 0.34 }, () => k.grupo({ rot: l * 0.72 }, () => k.circ(0, -108, 44, { ry: 106, cor: '#ffffff' })));
  })));

  return {
    titulo: { texto: 'Rumo do *Sol*', cor: p.COR.rosa }, aviso: 'escala', entra: 'varredura',
    efeitos: [{ som: 'whoosh', em: 'fora', g: 0.75 }, { som: 'acerto', em: 'fora+0.4', g: 0.75 }, { som: 'tique', em: 'fora+1.9', g: 0.75 }],
    desenhar(c) {
      const s = c.desde('fora'), uSol = c.ramp('fora+1.2', 0.5), uFlor = c.ramp('fora+0.4', 0.7), uArco = c.ramp('fora+1.9', 0.5), J = lugar(s);
      const guarda = c.batida('fora+2.4', 4) * (s >= 2.4 ? 1 : 0), firma = c.entre('fora+3.2', 'fora+3.8', 0.25);
      k.camera({ y: 939 + 21 * c.ramp('fora', 2.9), zoom: 1.05 - 0.05 * c.ramp('fora', 2.9) }, () => {
        p.campo(c.t);
        nuvem(150 + 9 * s, 590, 0.62, 0.9); nuvem(930 - 7 * s, 560, 0.5, 0.85); nuvem(742 + 6 * s, 618, 0.3, 0.7);
        moita(70, 704, 0.8); moita(168, 690, 0.55); moita(1030, 700, 0.75);
        /* ondulações do terreno, para o campo ter fundo */
        k.area([[-60, 880], [200, 838], [520, 868], [820, 924], [1140, 880], [1140, 1980], [-60, 1980]], { suave: true, cor: '#4fae6c30' });
        k.area([[-60, 1040], [260, 1086], [620, 1052], [900, 1066], [1140, 1120], [1140, 1980], [-60, 1980]], { suave: true, cor: '#2f8f5838' });
        TUFOS.forEach(q => tufo(...q, c.t)); MATO.forEach(q => florzinha(...q, c.t));

        /* Sol que respira e, quando a reta chega nele, dá um pulinho */
        p.sol(540, 520, 74 * (1 + 0.012 * Math.sin(c.t * 3) + 0.1 * Math.sin(Math.PI * c.lin('fora+1.55', 0.3))), c.t);
        R.fatia(uArco, 0.6 + 0.28 * guarda);
        R.halo([p.P, R.FIM_SOL], '#ffffff', 0.8 * firma + guarda); R.halo([p.P, R.FIM_FLOR], '#ffffff', 0.8 * firma + guarda);
        p.retaSol(uSol); p.retaFlor(uFlor); p.arco(uArco);
        [[uSol, R.FIM_SOL], [uFlor, R.FIM_FLOR]].forEach(([u, F]) => u > 0 && u < 0.98 && k.circ(k.lerp(p.P[0], F[0], u), k.lerp(p.P[1], F[1], u), 17, { cor: '#ffffff' }));
        if (uArco > 0 && uArco < 0.98) k.circ(...R.noArco(p.ANG * uArco), 15, { cor: '#ffffff' });

        const e = c.pulo('fora+0.3');
        if (e > 0.01) p.flor(900, 712, 0.9 * e, vento(c.t, 900) * 1.4 + 0.5 * (1 - c.ramp('fora+0.3', 0.4)));
        k.estalo(900, 712, c.lin('fora+0.36', 0.4), { cor: '#ffffff', r: 130, n: 10 });
        k.contato(540, 1238, 260, 0.3); p.colmeia(540, 1240, 0.9);

        /* pontinhos do voo, da colmeia até ela */
        const n = Math.floor((ROTA.length - 1) * J.u) - 7;
        k.grupo({ alfa: 1 - 0.75 * c.ramp('fora+1.4', 1) }, () => { for (let i = 9; i <= n; i += 3) k.circ(ROTA[i][0], ROTA[i][1], 6, { cor: '#ffffff' }); });
        if (J.u > 0.02) {
          borrao(J, c.t);
          p.jurema(c, [['fora', 'aponta', 'feliz', { alvo: [860, 760] }], ['fora+1.2', 'mostra', 'deboche', { olhar: [0.6, -0.5] }],
            ['fora+2.5', 'pensa', 'deboche', { olhar: [0.7, -0.3] }], ['fora+3.2', 'joia', 'sorriso']], J);
        }
      });
      p.ceu.frente(c.t);
    },
  };
};
