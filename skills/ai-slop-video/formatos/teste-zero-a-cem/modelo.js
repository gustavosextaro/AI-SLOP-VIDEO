/* Ponto de partida: um cubo cai num anel. Só a moleza muda de uma rodada para outra.
   Troque a forma, o obstáculo e os níveis. Tudo o que não é o parâmetro testado fica igual em todas as rodadas. */
module.exports = k => {
  const D = k.estudio({ suporte: 'coluna', detalhe: null });
  // o anel fica parado no ar; o cubo só passa por ele se amolecer
  k.obstaculo(D, 'anel', { pos: [0, 0.62, 0], R: 0.74, r: 0.11, cor: '#2b2d36', metal: 0.4 });
  for (const s of [-1, 1]) k.obstaculo(D, 'barra', { a: [s * 0.86, 0, 0], b: [s * 0.86, 0.62, 0], r: 0.05, cor: '#2b2d36', metal: 0.4 });

  const T = k.teste(D, {
    forma: 'cubo',
    rotulo: 'CUBO MOLE',
    niveis: [0, 50, 100],
    dura: 2.8,
    bolas: [],
    fisica: { pos: [0, 1, 0], vira: 0.4, atrito: 0.12 },
  });
  return {
    tempo: { duracao: 11.2, partes: [...T.partes, ['fecho', 2.8]] },
    simulacoes: T.simulacoes,
    falas: { pergunta: { em: 'n0+0.2', ate: 'n0:fim' }, conclusao: 'fecho+0.1' },
    capa: { em: 'n1:60%', linhas: ['PASSA', 'OU NÃO?'] },
    efeitos: T.efeitos,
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
