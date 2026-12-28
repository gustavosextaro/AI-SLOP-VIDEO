/* Ponto de partida: 1 vira 2 até chegar à meta. Funciona nos dois modos de fala.
   Para outro tema troque: a regra (título), a meta, a unidade e o desenho do chão da arena.
   Depois de mudar vel, gravidade, meta ou semente, veja com "video.js PASTA --info" quando a meta chega
   e ajuste tempo.partes para o fecho começar logo depois do estouro. */
module.exports = (k, motor) => {
  const META = 2000;
  return {
    tempo: { duracao: 16, partes: { jogo: 11.5, fecho: 4.5 } },
    falas: { pergunta: 'jogo+0.2', conclusao: 'fecho+0.2' },
    capa: { em: 'bolas.meta-0.3', linhas: ['1 VIRA 2.', 'E DEPOIS?'] },
    simulacoes: {
      bolas: k.simular({ regra: 'multiplica', meta: META, semente: 4, vel: 1000, gravidade: 560, abre: 0.12 }),
    },
    efeitos: [
      { som: 'toque', eventos: 'bolas.batida', min: 0.06, f: e => k.nota(Math.round(Math.log2(e.n + 1)), 294) },
      { som: 'subida', em: 'bolas.meta-1.2', ate: 'bolas.estouro' },
      { som: 'rompe', em: 'bolas.estouro' },
    ],
    cenas: [
      {
        id: 'jogo',
        titulo: { texto: 'CADA BATIDA NA BORDA:\n*1 BOLINHA VIRA 2*' },
        desenhar(c) {
          const s = c.sim.bolas,
            v = s.conta / META,
            solto = s.fase === 2, // 0 jogando, 1 meta atingida, 2 estourou
            volta = k.ramp(c.t, c.em('bolas.estouro+1.2'), c.em('bolas.estouro+1.8')),
            treme = solto ? 0 : 7 * k.lin(c.t, c.em('bolas.meta-1'), c.em('bolas.estouro'));
          k.ceu({ t: c.t, clarao: c.batida('bolas.estouro', 6) });
          if (!solto || volta) {
            k.volta(solto ? 1 - volta : v);
            k.arena({ t: c.t, treme, cheio: solto ? 0 : v, alfa: solto ? volta : 1 });
          }
          k.bolas(s, { t: c.t, treme });
          k.toques(c.eventos('bolas.nova', 0.3).filter(e => e.n < 60));
          // volta ao começo com uma bolinha viva: o final não fica parado e emenda com o início
          if (solto && volta) k.circ(540, k.ARENA.y - 0.35 * k.ARENA.ry + 14 * Math.sin(c.t * 4), 26 * volta, { cor: '#49e0d0' });
          if (!c.capa) k.contador(s.conta, 'bolinhas', { pulso: v < 0.2 ? c.eventos('bolas.nova', 0.1).length : 0, cor: v >= 1 ? k.CORES.forte : '#ffffff' });
        },
      },
    ],
  };
};
