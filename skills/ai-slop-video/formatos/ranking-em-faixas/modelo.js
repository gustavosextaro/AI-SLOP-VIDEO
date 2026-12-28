/* Ponto de partida: funciona com qualquer roteiro, narrado ou com pouca fala. Troque ITENS, as piadas e os marcos.
   Cada item: { faixa, em (instante em que o cartão bate na tabela), cor, desenho (cabe em 200 × 200, centro 0,0) }.
   No modo narrado, troque as partes por marcos: em: 'f1+0.04', de: 'f1-0.28', onde f1 é a palavra "Faixa" falada. */
module.exports = (k, motor) => {
  const { S, COR, CX } = k;
  const ITENS = [
    { nome: 'ITEM UM', faixa: 'D', em: 'nota1+0.3', cor: '#cfe9ff', desenho: () => k.bola(0, 0, 66, 66, { cor: COR.azul, sombra: true }) },
    { nome: 'ITEM DOIS', faixa: 'S', em: 'nota2+0.3', cor: '#fff1a8', desenho: () => k.estrela(0, 6, 82) },
  ];
  /* a piada de cada item: reescreva inteira, com cenário e figurante próprios */
  const piada = i => ({
    id: 'item' + (i + 1),
    de: 'item' + (i + 1),
    titulo: { texto: ITENS[i].nome, cor: i ? COR.amarelo : COR.azul },
    efeitos: [{ som: 'pop', em: 'item' + (i + 1) }],
    desenhar(c) {
      k.cenario(c.t, i ? '#ffd29a' : '#b7e3ff', { chao: i ? '#6fc27e' : '#c98d5e', y: 1220 });
      k.camera(CX, 860, 1 + 0.08 * c.p, () => {
        S.grupo({ x: 330, y: 900 + 12 * Math.sin(c.t * 6), esc: 1.7 * Math.max(0.01, c.pulo('item' + (i + 1), 0.3)) }, ITENS[i].desenho);
        k.gente({ x: 720, y: 1310, esc: 0.95, t: c.t, maoE: [-190, -430 + 16 * Math.sin(c.t * 8)], gestoE: 'aponta', boca: i ? 'riso' : 'torta', olhos: { olhar: [-1, 0] } });
      });
    },
  });
  const nota = i => ({
    id: 'nota' + (i + 1),
    de: 'nota' + (i + 1),
    efeitos: [{ som: 'impacto', em: ITENS[i].em }],
    desenhar(c) {
      k.cenario(c.t, i ? '#ff9a9a' : '#a8d8ff');
      k.tabela(c, ITENS);
      k.apresentadora({ x: 400, y: 1464, esc: 0.82, t: c.t, maoD: [190, -480], boca: i ? 'riso' : 'torta', olhos: i ? { tipo: 'estrela' } : { palpebra: 0.55 } });
      k.bancada({ cor: i ? '#b8323f' : '#2f6fb0' }); // na frente da juíza e atrás da legenda
      k.carimbo(ITENS[i].faixa, 832, 1112, c.desde(ITENS[i].em) - 0.12, { esc: 0.86 });
    },
  });
  return {
    tempo: { duracao: 15, partes: { abertura: 2.6, item1: 2.6, nota1: 1.8, item2: 2.6, nota2: 3 } },
    marcos: {},
    falas: motor.fala === 'narrado' ? {} : { pergunta: 'abertura+0.2', conclusao: 'nota2+0.6' },
    capa: { em: 'abertura:60%', linhas: ['RANKING DE', 'TEMA'] },
    cenas: [
      {
        id: 'abertura',
        efeitos: [{ som: 'mola', em: 'abertura+0.1' }],
        desenhar(c) {
          k.cenario(c.t, '#ffb3c7', { raios: true });
          S.decorativo(() => k.tabela(c, [])); // o título passa por cima: aqui as letras são cenário
          k.apresentadora({ x: 460, y: 1496, esc: 0.9, t: c.t, maoE: [-190, -430], maoD: [205, -500], gestoE: 'aponta', boca: c.falando ? 'fala' : 'sorriso' });
          k.bancada({ cor: '#c2477a' });
          if (!c.capa) k.escrita('TEMA', CX, 610, { tam: 230, cor: COR.amarelo, rot: -0.05, esc: Math.max(0.01, c.pulo('inicio')) });
        },
      },
      piada(0), nota(0), piada(1), nota(1),
    ],
  };
};
