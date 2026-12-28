/* Ponto de partida: quatro alturas em metros. Funciona nos dois modos de fala.
   Troque os itens (do menor para o maior, mesma unidade, com fonte), a unidade da pilha e as cores.
   As partes do tempo nascem da lista: cada "id" vira uma parte. */
module.exports = (k, motor) => {
  const E = k.escalada({
    volta: 'volta',
    unidade: { valor: 1.7, nome: 'pessoa', desenhar: k.pessoa(), larg: 0.45, cor: '#ff7a3d' },
    itens: [
      { id: 'um', nome: 'UMA PESSOA', valor: 1.7, sub: 'exemplo', peso: 1.8 },
      { id: 'dois', nome: 'UM PRÉDIO', valor: 30, sub: 'exemplo', desenhar: k.predio({ larg: 0.5, andares: 10, cor: '#d9835f' }), ceu: ['#ff9d4d', '#ffe6ae'], chao: ['#8d93a8', '#565b75'] },
      { id: 'tres', nome: 'UMA TORRE', valor: 300, sub: 'exemplo', desenhar: k.predio({ larg: 0.2, topo: 'antena', andares: 40 }), ceu: ['#5a4fcf', '#ffb199'], chao: ['#dcb877', '#9c7644'] },
      { id: 'quatro', nome: 'UMA MONTANHA', valor: 3000, sub: 'exemplo', desenhar: k.montanha({ neve: 0.4 }), ceu: ['#1b3f9c', '#9fd0ff'], peso: 3 },
    ],
    depois: [['volta', 1.4]],
  });
  return {
    tempo: { duracao: 16, partes: E.partes },
    falas: { pergunta: 'um+0.1', conclusao: 'quatro:45%' },
    capa: { em: 'dois:80%', linhas: ['TÍTULO CURTO', 'TEMA'] },
    efeitos: ['dois', 'tres', 'quatro'].flatMap((n, i) => [{ som: 'whoosh', em: n + '+0.35', dur: 0.8 }, { som: 'pop', em: n + ':45%', f: k.nota(i, 330) }]),
    cenas: [
      {
        id: 'passeio',
        desenhar(c) {
          const e = E.desenhar(c);
          if (c.capa) return;
          // a contagem usa o lugar da legenda: some quando há frase na tela
          E.ficha(c, { conta: c.t > c.em('dois:45%') && c.t < c.em('quatro:40%') });
          const u = k.lin(c.t, c.em('quatro:45%'), c.em('quatro:45%') + 0.5);
          if (u > 0 && c.t < c.em('volta')) k.aqui(e.ox, k.BASE - 6, 'VOCÊ\nESTÁ AQUI', u);
        },
      },
    ],
  };
};
