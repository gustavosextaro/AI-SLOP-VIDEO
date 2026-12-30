/* Ponto de partida: o personagem pergunta, mostra uma coisa e reage. Funciona nos três modos de fala.
   A ficha abaixo é só para a cena rodar: troque por require('./personagem.js'), com o personagem que a pessoa aprovou
   (referencias/personagem.md). Tudo é criado uma vez; desenhar() só move, a partir de c.t. */
const FICHA = {
  nome: 'Rascunho', tipo: '3d', altura: 1.2, largura: 1, material: 'fosco',
  partes: [
    { id: 'perna', espelha: true, em: [0.1, 0.32, 0], papel: 'pe', chao: [0.12, 0.02], cor: '#7a72c9', membro: { alcance: 0.3, r: [0.07, 0.06], pe: { cor: '#5a52a8' } } },
    { id: 'cabeca', em: [0, 0.68, 0], organico: [{ bola: [0, 0, 0], r: [0.36, 0.42, 0.32], cor: '#a59df0' }] },
    { id: 'braco', espelha: true, pai: 'cabeca', em: [0.31, -0.12, 0.04], cor: '#a59df0', membro: { alcance: 0.38, r: [0.06, 0.05] } },
  ],
  rosto: { olhos: { x: 0.13, y: 0.1, r: 0.08, iris: '#3b3560' }, sobrancelha: { cor: '#5a52a8' }, boca: { y: -0.1, larg: 0.08 } },
};

module.exports = (k, motor) => {
  const D = k.estudio({ fundo: ['#ff9a6b', '#ffdcae'], chao: '#ec9a63' }),
    H = k.personagem(D, FICHA);

  /* o assunto: troque por um objeto do tema, feito com poucas peças que se fundem */
  const caixa = D.cena.grupo({ pos: [0.44, 0, 0.25] });
  caixa.malha(D.G.organico([
    { caixa: [0, 0.24, 0], lados: [0.46, 0.42, 0.42], r: 0.06, cor: '#4fb6a8' },
    { caixa: [0, 0.24, 0], lados: [0.1, 0.6, 0.6], r: 0.01, pinta: true, cor: '#ffe08a', borda: 0.01 },
    { bola: [0.07, 0.5, 0], r: [0.09, 0.055, 0.05], espelha: true, une: 0.02, cor: '#ffe08a' },
  ], { passo: 0.02, une: 0.02 }), D.mat('#ffffff', { rug: 0.6 }));

  function cena(c, atos, pulo) {
    const u = c.desde(pulo), q = u > 0 && u < 0.5 ? Math.sin((u / 0.5) * Math.PI) : 0, longe = 6.4 - 0.4 * c.p;
    caixa.pos = [0.44, 0.3 * q, 0.25];
    caixa.escala(1 - 0.12 * q, 1 + 0.18 * q, 1 - 0.12 * q);
    H.atua(c, atos, { x: -0.36 });
    Object.assign(D.cam, { pos: [0.1, 1, longe], alvo: [0, 0.62, 0], sy: 0.55, foco: { de: longe + 1, ate: longe + 2.5 } });
    D.quadro();
  }
  return {
    tempo: { duracao: 12, partes: { pergunta: 3, mostra: 3, reage: 3, fecho: 3 } },
    marcos: {},
    falas: motor.fala === 'narrado' ? {} : { pergunta: 'pergunta+0.2', conclusao: 'fecho+0.2' },
    balbucio: { tom: 210 },
    capa: { em: 'mostra:60%', linhas: ['O QUE É', 'ISSO?'] },
    cenas: [
      { id: 'pergunta', de: 'pergunta', titulo: { texto: 'OLHA ISSO' }, efeitos: [{ som: 'pop', em: 'pergunta+0.1' }],
        desenhar: c => cena(c, [['pergunta', 'mostra', 'espanto'], ['pergunta:50%', 'pensa', 'duvida']], 'pergunta:70%') },
      { id: 'mostra', de: 'mostra', efeitos: [{ som: 'mola', em: 'mostra+0.3' }],
        desenhar: c => cena(c, [['mostra', 'fala', 'sorriso'], ['mostra:30%', 'aponta', 'feliz', { alvo: [0.44, 0.5, 0.25] }]], 'mostra+0.3') },
      { id: 'reage', de: 'reage', efeitos: [{ som: 'impacto', em: 'reage+0.2' }],
        desenhar: c => cena(c, [['reage', 'fala', 'sorriso'], ['reage+0.2', 'para-tras', 'espanto'], ['reage:60%', 'mao-na-cara', 'pasmo']], 'reage+0.2') },
      { id: 'fecho', de: 'fecho', titulo: { texto: 'E VOCÊ?' }, efeitos: [{ som: 'acerto', em: 'fecho+0.2' }],
        desenhar: c => cena(c, [['fecho', 'da-de-ombros', 'duvida'], ['fecho:50%', 'joia', 'deboche']], 'fecho:50%') },
    ],
  };
};
