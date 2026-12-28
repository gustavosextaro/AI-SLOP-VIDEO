/* 1 bolinha vira 2 a cada batida: em quanto tempo elas lotam o Maracanã?
   A conta é da simulação. O texto do fim lê o resultado em vez de prometer um número escrito à mão. */
module.exports = (k, motor) => {
  const { S, CX, ARENA, CORES } = k,
    LOTACAO = 78838,
    A = ARENA;

  /* gramado visto de cima, bem apagado: a arena é um estádio */
  const campo = B => {
    const w = 236, h = 154, cor = 'rgba(120,255,180,.17)';
    for (let i = -4; i < 4; i++) S.ret(B.x + (i * w) / 4, B.y - h, w / 4, 2 * h, { cor: i % 2 ? 'rgba(60,200,120,.055)' : 'rgba(60,200,120,.10)' });
    S.ret(B.x - w, B.y - h, 2 * w, 2 * h, { borda: cor, larg: 4 });
    S.linha([[B.x, B.y - h], [B.x, B.y + h]], { cor, larg: 4 });
    S.circ(B.x, B.y, 44, { borda: cor, larg: 4 });
    for (const l of [-1, 1]) S.ret(l < 0 ? B.x - w : B.x + w - 76, B.y - 92, 76, 184, { borda: cor, larg: 4 });
  };
  const marcas = [
    [22, 'JÁ DÁ 2 TIMES'],
    [788, '1% DO ESTÁDIO'],
    [39419, 'METADE!'],
  ];

  return {
    tempo: { duracao: 18.8, partes: { jogo: 14.4, estouro: 0.7, fecho: 3.7 } },
    falas: { pergunta: { em: 'jogo+0.2', ate: 'jogo+3' }, conclusao: { em: 'fecho', ate: 'fim-0.2' } },
    capa: { em: 'bolas.meta-0.35', linhas: ['1 VIRA 2.', 'E DEPOIS?'] },
    simulacoes: {
      bolas: k.simular({ regra: 'multiplica', arena: A, meta: LOTACAO, semente: 4, vel: 1000, gravidade: 560, abre: 0.12, marcas: marcas.map(m => m[0]) }),
    },
    efeitos: [
      { som: 'toque', eventos: 'bolas.batida', min: 0.06, f: e => k.nota(Math.round(Math.log2(e.n + 1) * 1.1) + (Math.round(e.x) % 3), 294), g: e => 1.7 - Math.min(1, Math.log10(e.n + 1) / 4) },
      { som: 'sino', eventos: 'bolas.marca', g: 1.4 },
      { som: 'subida', em: 'bolas.meta-1.6', ate: 'bolas.estouro', g: 1.1 },
      { som: 'rompe', em: 'bolas.estouro' },
      { som: 'toque', em: 'fim-0.9', f: 294 },
    ],
    cenas: [
      {
        id: 'jogo',
        titulo: { texto: 'CADA BATIDA NA BORDA:\n*1 BOLINHA VIRA 2*' },
        desenhar(c) {
          const s = c.sim.bolas,
            v = s.conta / LOTACAO,
            meta = c.em('bolas.meta'),
            fim = c.em('bolas.estouro'),
            solto = c.t >= fim,
            treme = solto ? 14 * c.batida('bolas.estouro', 4) : 7 * k.lin(c.t, meta - 1.2, fim),
            nova = c.eventos('bolas.nova', 0.12).length;
          k.ceu({ t: c.t, clarao: c.batida('bolas.estouro', 6) });
          const refaz = k.ramp(c.t, fim + 1.3, fim + 1.9);
          if (!solto || refaz > 0) {
            k.volta(solto ? 1 - k.ramp(c.t, fim + 1.5, fim + 2.3) : v, { A, dist: 34, cor: v >= 1 && !solto ? '#ffffff' : CORES.forte });
            k.arena({ A, t: c.t, treme: solto ? 0 : treme, cheio: solto ? 0 : v, alfa: solto ? refaz : 1, dentro: campo });
          }
          k.bolas(s, { t: c.t, treme: solto ? 0 : treme });
          if (!solto) k.toques(c.eventos('bolas.nova', 0.3).filter(e => e.n < 60), { cor: '#fff3d0' });
          // volta ao começo: uma bolinha só, para o vídeo emendar
          if (solto && refaz > 0) {
            const u = k.back(k.lin(c.t, fim + 1.8, fim + 2.2)), y = A.y - 0.35 * A.ry + 5 * Math.sin(c.t * 5);
            S.grupo({ alfa: 0.25 }, () => S.circ(CX, y, 58 * u, { cor: '#49e0d0' }));
            S.circ(CX, y, 26 * u, { cor: '#49e0d0' });
            S.circ(CX - 7, y - 8, 9 * u, { cor: '#ffffffaa' });
          }
          const deNovo = c.t > c.em('fim-0.8');
          if (!c.capa) k.contador(deNovo ? 1 : s.conta, 'de 78.838 lugares ocupados', { pulso: s.n < 400 ? nova : v * (0.5 + 0.5 * Math.sin(c.t * 40)), cor: v >= 1 && !deNovo ? CORES.forte : '#ffffff' });
          marcas.forEach(([n, texto], i) => {
            const a = c.em('bolas.marca#' + (i + 1)), b = Math.min(a + 1.7, i + 1 < marcas.length ? c.em('bolas.marca#' + (i + 2)) : meta);
            if (c.t >= a && c.t < b) k.marco(texto, k.lin(c.t, a, a + 0.25), { sai: k.lin(c.t, b - 0.12, b) });
          });
          if (c.t >= meta && c.t < fim) k.marco('LOTOU!', k.lin(c.t, meta, meta + 0.2));
        },
      },
    ],
  };
};
