/* Ponto de partida: funciona com qualquer roteiro e nos três modos de fala. Reescreva as cenas para o tema.
   "tempo" manda no vídeo em pouca-fala e sem-fala: os números das partes são pesos, não segundos.
   No modo narrado as partes só servem de rascunho: troque-as por marcos ligados às palavras. */
module.exports = (k, motor) => {
  const { S, COR, CX } = k;

  /* fundo comum: bolinhas que passeiam devagar */
  const fundo = c => {
    S.fundo(COR.fundo);
    for (let i = 0; i < 14; i++) {
      const y = k.hash(i + 20) * 1920 + Math.sin(c.t * 0.8 + i) * 40;
      S.circ(k.hash(i) * 1080, y, 30 + k.hash(i + 40) * 60, { cor: '#e8dfcd' });
    }
  };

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
          const r = 260 * k.back(k.lin(c.tl, 0, 0.5)) + 12 * Math.sin(c.t * 3);
          S.circ(CX, 860, r, { cor: S.degradeRadial(CX - 80, 760, 380, ['#ff9a7a', COR.forte]), sombra: true });
        },
      },
      {
        id: 'meio',
        de: 'meio',
        titulo: { texto: 'COMO FUNCIONA' },
        aviso: 'escala', // escreve ESQUEMA FORA DE ESCALA abaixo do título
        rotulos: [
          {
            texto: 'PARTE',
            de: 'meio:30%',
            ate: 'meio:80%',
            x: 700,
            y: 1180,
            alvo: c => [CX + 240 * Math.cos(c.t), 860 + 240 * Math.sin(c.t)],
          },
        ],
        efeitos: [{ som: 'whoosh', em: 'meio' }],
        desenhar(c) {
          fundo(c);
          S.anel(CX, 860, 240, c.ate('meio', 'meio:70%'), { cor: COR.apoio, fundo: '#00000014', larg: 34 });
          S.circ(CX + 240 * Math.cos(c.t), 860 + 240 * Math.sin(c.t), 56, { cor: COR.forte, sombra: true });
        },
      },
      {
        id: 'fecho',
        de: 'fecho',
        titulo: { texto: 'RESUMO' },
        efeitos: [{ som: 'acerto', em: 'fecho+0.2' }],
        desenhar(c) {
          fundo(c);
          const u = c.pulo('fecho', 0.5);
          S.grupo({ x: CX, y: 860 + 8 * Math.sin(c.t * 2), esc: Math.max(0.01, u) }, () =>
            k.cartao(-300, -115, 600, String(Math.round(100 * c.ate('fecho', 'fecho:60%'))) + '%', 'exemplo de número'),
          );
        },
      },
    ],
  };
};
