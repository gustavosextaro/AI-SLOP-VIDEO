/* Pudim de 0% a 100% mole numa mesa com furo: a mesma bola de aço, a mesma queda. Em que ponto ela passa para o outro lado?
   A abertura pergunta, a última rodada responde: a bola cai no chão, à vista, e só então entra o texto. */
module.exports = k => {
  const D = k.estudio({ suporte: 'vazado' }),
    T = k.teste(D, { niveis: [0, { valor: 25, dura: 3.4 }, { valor: 50, dura: 2.9 }, { valor: 75, dura: 2.9 }, { valor: 100, dura: 5 }], rotulo: 'PUDIM MOLE' });
  return {
    tempo: { duracao: 17.5, partes: T.partes },
    simulacoes: T.simulacoes,
    falas: { pergunta: { em: 'n0+0.3', ate: 'n0:fim' }, resposta: { em: 'n4+2.6', ate: 'fim-0.1' } },
    capa: { em: 'n3:45%', linhas: ['A BOLA', 'ATRAVESSA?'] },
    efeitos: [...T.efeitos, { som: 'aco', eventos: 'n4.quique', min: 0.12, g: e => Math.min(0.5, e.forca / 10) }, { som: 'acerto', em: 'n4+2.65', g: 0.6 }],
    cenas: [
      {
        id: 'teste',
        desenhar(c) {
          T.desenhar(c);
          if (!c.capa) T.rotulo(c);
        },
      },
    ],
  };
};
