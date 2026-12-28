/* Ponto de partida: funciona com qualquer roteiro e nos três modos de fala. Reescreva as cenas para o tema:
   uma ideia por tela, e o objeto da frase FAZENDO alguma coisa no instante em que é dito.
   No modo narrado, troque as partes ('meio:30%') por marcos ligados às palavras. */
module.exports = (k, motor) => {
  const { S, COR, FORMA, CX } = k;
  return {
    tempo: { duracao: 15, partes: { abertura: 1.1, comparacao: 1.3, processo: 1.2, fecho: 1.2 } },
    marcos: {},
    falas: motor.fala === 'narrado' ? {} : { pergunta: 'abertura+0.2', conclusao: 'fecho+0.3' },
    capa: { em: 'abertura:70%', linhas: ['O TEMA EM', 'UM NÚMERO'] },
    cenas: [
      {
        id: 'abertura', // gancho: objeto com vida + número enorme
        efeitos: [{ som: 'impacto', em: 'abertura+0.2' }, { som: 'subida', em: 'abertura+0.3', dur: 1 }],
        desenhar(c) {
          k.fundo(c.t, 'mar', { raios: true, chao: 1180 });
          k.sombra(330, 1210, 190);
          S.grupo({ x: 330, y: 990 - 26 * Math.abs(Math.sin(c.t * 4)) }, () => {
            for (const s of [-1, 1]) k.membro([s * 120, 20], [s * 215, -100 + 24 * Math.sin(c.t * 8 + s)], { comp: 230, larg: 34, cor: '#c9380f', mao: '#ffffff', dobra: s });
            k.solido(FORMA.chama, COR.laranja, { esc: 1.9, vol: 20 });
            k.rosto(0, 30, 0.95, { t: c.t, boca: 'riso', sobrancelha: -0.5 });
          });
          if (c.t > c.em('abertura+0.2') && !c.capa) k.numero(Math.round(100 * c.ate('abertura+0.2', 'abertura:55%')), 740, 760, { tam: 300, max: 440, esc: c.pulo('abertura+0.2'), un: 'UNIDADE' });
        },
      },
      {
        id: 'comparacao',
        de: 'comparacao',
        titulo: { texto: 'UM CONTRA O OUTRO' },
        aviso: { texto: 'NÚMEROS DE EXEMPLO', de: 'comparacao:40%' },
        efeitos: [{ som: 'pop', em: 'comparacao+0.2' }, { som: 'pop', em: 'comparacao+0.6', f: 780 }],
        desenhar(c) {
          k.fundo(c.t, 'uva', { chao: 1120 });
          k.barras(190, 1130, 660, 560, [{ nome: 'antes', v: 30 }, { nome: 'hoje', v: 80 }], c.lin('comparacao+0.2', 1));
        },
      },
      {
        id: 'processo',
        de: 'processo',
        titulo: { texto: 'O QUE ACONTECE', cor: COR.menta },
        aviso: 'escala',
        efeitos: [{ som: 'bolhas', em: 'processo+0.2', dur: 1 }],
        desenhar(c) {
          k.fundo(c.t, 'noite', { raios: true, chao: 1150 });
          k.sombra(CX, 1190, 230);
          k.recipiente(FORMA.garrafa, c.ate('processo', 'processo:80%'), { x: CX, y: 860, esc: 2.9, t: c.t, faixa: [-60, 110], larg: 4 });
          k.seta([[180, 620], [300, 500], [440, 540]], c.ramp('processo+0.2'));
        },
      },
      {
        id: 'fecho',
        de: 'fecho',
        titulo: { texto: 'FICA A IDEIA' },
        efeitos: [{ som: 'acerto', em: 'fecho+0.2' }],
        desenhar(c) {
          k.fundo(c.t, 'sol', { raios: true, chao: 1190 });
          k.sombra(CX, 1230, 170);
          k.pessoa({ x: CX, y: 1230, esc: 1.02, t: c.t, maoE: [-170, -640 + 26 * Math.sin(c.t * 9)], maoD: [170, -640 - 26 * Math.sin(c.t * 9)], boca: 'riso', roupa: COR.azul });
          k.confete(CX, 640, c.lin('fecho+0.1', 2.2));
        },
      },
    ],
  };
};
