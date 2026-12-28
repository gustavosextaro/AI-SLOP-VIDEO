/* Ponto de partida: funciona com qualquer roteiro e nos três modos de fala. Reescreva as cenas para o tema.
   "tempo" manda no vídeo em pouca-fala e sem-fala: os números das partes são pesos, não segundos.
   No modo narrado as partes só servem de rascunho: troque-as por marcos ligados às palavras. */
module.exports = (k, motor) => {
  const { COR, CX } = k;

  /* cenário maior que o quadro, desenhado uma vez só; a câmera passeia por ele */
  const FORA = k.tela(400, 560, () => {
    k.rect(0, 0, 400, 560, COR.ceu);
    for (let i = 0; i < 90; i++) k.px(k.hash(i) * 400, k.hash(i + 200) * 330, k.K(i % 3 ? '#8f82c9' : COR.papel));
    for (let i = 0; i < 8; i++) k.ell(i * 58, 350, 50, 40 + k.hash(i) * 60, '#3a2d66');
    k.rect(0, 340, 400, 220, COR.chao);
    for (let i = 0; i < 60; i++) k.rect(k.hash(i + 9) * 400, 350 + k.hash(i + 70) * 200, 7, 2, '#5e4a8e');
  });
  const fundo = c => k.mundo(FORA, { x: 200 + 20 * Math.sin(c.t * 0.5), y: 300, sy: 240 });

  return {
    tempo: { duracao: 14, partes: { abertura: 1, meio: 1.6, fecho: 1.2 } },
    marcos: {},
    falas: motor.fala === 'narrado' ? {} : { pergunta: 'abertura+0.3', conclusao: 'fecho+0.3' },
    capa: { em: 'abertura:50%', linhas: ['TÍTULO CURTO', 'TEMA'] },
    cenas: [
      {
        id: 'abertura',
        titulo: { texto: 'PERGUNTA?' },
        efeitos: [{ som: 'pop', em: 'abertura+0.1' }],
        desenhar(c) {
          fundo(c);
          k.moeda(CX, 215 - 60 * (1 - k.back(k.lin(c.tl, 0, 0.5))) + 5 * Math.sin(c.t * 3), 46, c.t);
        },
      },
      {
        id: 'meio',
        de: 'meio',
        titulo: { texto: 'COMO FUNCIONA' },
        aviso: 'escala', // escreve ESQUEMA FORA DE ESCALA abaixo do título
        rotulos: [{ texto: 'PARTE', de: 'meio:30%', ate: 'meio:80%', x: 175, y: 306, alvo: [CX, 245] }],
        efeitos: [{ som: 'whoosh', em: 'meio' }],
        desenhar(c) {
          fundo(c);
          // blob: volume com contorno; a função recebe o ângulo e devolve quanto o raio muda ali
          k.blob(CX, 225, 56, a => 1 + 0.07 * Math.sin(a * 5 + c.t * 4), [
            COR.tinta,
            '#1c6f77',
            '#2fa79f',
            COR.apoio,
            '#d5fff4',
          ]);
        },
      },
      {
        id: 'fecho',
        de: 'fecho',
        titulo: { texto: 'RESUMO' },
        efeitos: [{ som: 'acerto', em: 'fecho+0.2' }],
        desenhar(c) {
          fundo(c);
          for (let i = 0; i < 5; i++) {
            const u = k.back(k.lin(c.tl, i * 0.12, i * 0.12 + 0.4));
            k.moeda(CX - 80 + i * 40, 330 - 110 * u + 4 * Math.sin(c.t * 3 + i), 17, c.t + i * 0.3);
          }
        },
      },
    ],
  };
};
