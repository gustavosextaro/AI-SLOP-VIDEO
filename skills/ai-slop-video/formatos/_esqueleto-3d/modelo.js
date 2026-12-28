/* Ponto de partida: três rodadas iguais em que só um parâmetro muda. Funciona nos três modos de fala.
   Os objetos 3D são criados uma vez; desenhar() só muda posição, giro e forma a partir de c.t. */
module.exports = (k, motor) => {
  const D = k.estudio(),
    { G, mat } = D,
    NIVEIS = [0, 50, 100];

  const bola = G.esfera(40, 26),
    peca = D.cena.malha(bola, mat('#ffb21a', { metal: 1, rug: 0.2 }), [0, 1, 0], 0.55);
  D.cena.malha(G.anel(0.95, 0.09), mat('#24262c', { rug: 0.35 }), [0, 0.09, 0]);

  /* a bola cai, amassa conforme o nível (0 a 1) e volta */
  function rodada(c, inicio, nivel) {
    const u = c.desde(inicio),
      queda = Math.min(1, (u / 0.55) ** 2),
      amassa = nivel * 0.55 * Math.exp(-3 * Math.max(0, u - 0.55)) * Math.cos(Math.max(0, u - 0.55) * 16) * (u > 0.55),
      sy = 1 - amassa,
      sx = 1 / Math.sqrt(Math.max(0.2, sy));
    peca.pos = [0, k.lerp(1.8, 0.55 * sy, queda), 0];
    peca.escala(0.55 * sx, 0.55 * sy, 0.55 * sx);
    peca.rot = [0, c.t * 0.6, 0];
    D.cam.pos = [Math.sin(c.t * 0.7) * 0.9, 2.4, 7.6];
    D.quadro();
  }
  return {
    tempo: { duracao: 12, partes: [...NIVEIS.map(n => ['nivel' + n, 2]), ['fecho', 1.6]] },
    marcos: {},
    falas: motor.fala === 'narrado' ? {} : { pergunta: 'nivel0+0.2', conclusao: 'fecho+0.2' },
    capa: { em: 'nivel50:35%', linhas: ['QUANTO MAIS', 'MACIO?'] },
    cenas: [
      ...NIVEIS.map((n, i) => ({
        id: 'nivel' + n,
        de: 'nivel' + n,
        titulo: { texto: `${n}% MACIO` },
        efeitos: [{ som: i ? 'mola' : 'impacto', em: `nivel${n}+0.55`, g: 1.2 }],
        desenhar: c => rodada(c, 'nivel' + n, n / 100),
      })),
      {
        id: 'fecho',
        de: 'fecho',
        titulo: { texto: 'E AGORA?' },
        efeitos: [{ som: 'acerto', em: 'fecho+0.2' }],
        desenhar: c => rodada(c, 'fecho', 1),
      },
    ],
  };
};
