/* PONTO DE PARTIDA do formato low-poly retrô. Funciona com qualquer roteiro, mas é só um esqueleto:
   crie mascote, objeto e ações para o SEU tema. Veja exemplo/cena.js para o nível de acabamento esperado.
   Troque as porcentagens por marcos ligados às palavras da narração. */
module.exports = k => {
  const D = k.palco({ nevoa: ['#e8c79a', 13, 34] }),
    { G, mat, textura, amassar } = D;
  k.ilha(D);
  const bicho = k.mascote(D, {
    pos: [-0.98, 0, 0.5],
    cor: '#d9793f',
    barriga: '#fff0d8',
    focinho: 'curto',
    focinhoCor: '#fff0d8',
    orelhas: 'pontudas',
    rabo: 'longo',
    lenco: '#2cc7b8',
  });
  k.pedestal(D, [0.85, 0, 0]);
  const tema = D.cena.grupo({ pos: [0.85, 1.45, 0] });
  tema.malha(amassar(G.ico(), 0.08), mat('#ffffff', { mapa: textura('#7a6ad0', 16) }), [0, 0, 0], 0.72);
  const luas = [0, 1, 2].map(i => tema.malha(G.ico(), mat('#ffd166', { brilho: 0.5 }), [0, 0, 0], 0.14));
  function mundo(c) {
    // recalcula tudo a partir de c.t; não guarde estado entre quadros
    // objeto do tema gira e flutua
    tema.rot = [0, c.t * 0.8, 0];
    tema.pos[1] = 1.45 + 0.06 * Math.sin(c.t * 2.4);
    luas.forEach((n, i) => {
      const a = c.t * 2 + i * 2.09;
      n.pos = [Math.cos(a) * 1.05, Math.sin(a * 0.7) * 0.3, Math.sin(a) * 1.05];
    });
    // plano-detalhe: o mascote sai inteiro do quadro e volta depois. Nunca o deixe pela metade na borda
    const fora = c.kf([
      ['24%', 0],
      ['31%', 1],
      ['60%', 1],
      ['68%', 0],
    ])[0];
    bicho.pos[0] = -0.98 - 2.6 * fora;
    bicho.rot = [0, 0.25, 0];
    bicho.posar(c, [
      ['inicio', 'acenar'],
      ['20%', 'apontar'],
      ['50%', 'explicar'],
      ['65%', 'pensar'],
      ['80%', 'comemorar'],
    ]);
    D.camera(c, [
      ['inicio', 0.4, 2.7, 11, 0, 1.75, 0, 40],
      ['25%', 0.3, 2.5, 10.6, 0, 1.75, 0, 40],
      ['32%', 1.1, 2.2, 5.4, 0.85, 1.5, 0, 40],
      ['60%', 0.7, 2.2, 5.1, 0.85, 1.5, 0, 40],
      ['70%', -0.1, 2.4, 10.6, 0, 1.75, 0, 40],
      ['fim', 0, 2.6, 10.8, 0, 1.75, 0, 40],
    ]);
    D.desenhar();
  }
  return {
    marcos: {},
    destaques: [],
    capa: { em: '10%', linhas: ['TÍTULO CURTO', 'DO TEMA'] },
    cenas: [
      {
        id: 'abertura',
        titulo: { texto: 'PERGUNTA?', sub: 'uma linha de apoio', de: 0.2 },
        efeitos: [
          { som: 'pop', em: 0.2 },
          { som: 'whoosh', em: '29%' },
        ],
        desenhar: mundo,
      },
      {
        id: 'detalhe',
        de: '30%',
        titulo: { texto: 'DE PERTO' },
        rotulos: [
          { texto: 'PARTE', de: '38%', ate: '55%', x: 180, y: 306, alvo: () => D.projetar([0.3, -0.2, 0.6], tema) },
        ],
        efeitos: [{ som: 'pop', em: '38%' }],
        desenhar: mundo,
      },
      { id: 'final', de: '66%', titulo: { texto: 'RESUMO' }, efeitos: [{ som: 'acerto', em: '80%' }], desenhar: mundo },
    ],
  };
};
