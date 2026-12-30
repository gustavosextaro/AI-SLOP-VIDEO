/* Ponto de partida: o personagem pergunta, mostra uma coisa e reage. Funciona nos três modos de fala.
   A ficha abaixo é só para a cena rodar: troque por require('./personagem.js'), com o personagem que a pessoa aprovou
   (referencias/personagem.md). Cenário e personagem são criados uma vez; desenhar() depende só de c.t. */
const FICHA = {
  nome: 'Rascunho', tipo: '2d', altura: 480, largura: 440, estilo: { adesivo: 10 },
  partes: [
    { id: 'perna', espelha: true, em: [48, -90], papel: 'pe', chao: [58, 0], cor: '#5a52a8', membro: { alcance: 100, larg: [22, 18], pe: { bola: [12, -8, 30, 16] } } },
    { id: 'cabeca', em: [0, -260], bola: [156, 186], cor: '#a59df0', mexe: { respira: 0.012 } },
    { id: 'braco', espelha: true, pai: 'cabeca', em: [136, 50], cor: '#7a72c9', membro: { alcance: 130, larg: [24, 18], mao: { tipo: 'luva', r: 24, cor: '#ffffff' } } },
  ],
  rosto: { z: 30, olhos: { x: 56, y: -30, r: [36, 42], iris: '#3b3560' }, sobrancelha: { larg: 10 }, boca: { y: 48, larg: 36 } },
};

module.exports = (k, motor) => {
  const C = k.cenario('estudio', { cor: '#ff9a5c' }),
    H = k.personagem(FICHA);
  /* o assunto: troque por um objeto do tema, com 8 a 20 formas */
  function caixa(x, y, pulo) {
    k.contato(x, y, 300 * (1 - 0.3 * pulo), 0.35);
    k.grupo({ x, y: y - 150 * pulo, esc: [1 - 0.1 * pulo, 1 + 0.12 * pulo] }, () => {
      k.volume({ caixa: [-130, -230, 260, 230, 26] }, '#3fae9f', { borda: '#ffffff', larg: 10 });
      k.volume({ caixa: [-24, -228, 48, 226, 4] }, '#ffe08a', { brilho: 0.2 });
      for (const s of [-1, 1]) k.volume({ bola: [s * 44, -262, 46, 28] }, '#ffe08a', { borda: '#ffffff', larg: 6 });
    });
  }
  function cena(c, atos, pulo) {
    const u = c.desde(pulo), q = u > 0 && u < 0.5 ? Math.sin((u / 0.5) * Math.PI) : 0;
    k.camera({ zoom: 1.02 + 0.05 * c.p, t: c.t, treme: u > 0 ? Math.max(0, 0.4 - u) : 0 }, () => {
      C.fundo(c.t);
      caixa(770, C.chao, q);
      H.atua(c, atos, { x: 330, y: C.chao });
      k.estalo(770, C.chao - 260, k.clamp(u / 0.4));
    });
    C.frente(c.t);
  }
  return {
    tempo: { duracao: 12, partes: { pergunta: 3, mostra: 3, reage: 3, fecho: 3 } },
    marcos: {},
    falas: motor.fala === 'narrado' ? {} : { pergunta: 'pergunta+0.2', conclusao: 'fecho+0.2' },
    balbucio: { tom: 220 },
    capa: { em: 'mostra:60%', linhas: ['O QUE É', 'ISSO?'] },
    cenas: [
      { id: 'pergunta', de: 'pergunta', titulo: { texto: 'Olha *isso* aqui!' }, efeitos: [{ som: 'pop', em: 'pergunta+0.1' }],
        desenhar: c => cena(c, [['pergunta', 'mostra', 'espanto'], ['pergunta:50%', 'pensa', 'duvida']], 'pergunta:70%') },
      { id: 'mostra', de: 'mostra', efeitos: [{ som: 'mola', em: 'mostra+0.3' }],
        desenhar: c => cena(c, [['mostra', 'fala', 'sorriso'], ['mostra:30%', 'aponta', 'feliz', { alvo: [770, 1100] }]], 'mostra+0.3') },
      { id: 'reage', de: 'reage', efeitos: [{ som: 'impacto', em: 'reage+0.2' }],
        desenhar: c => cena(c, [['reage', 'fala', 'sorriso'], ['reage+0.2', 'para-tras', 'espanto'], ['reage:60%', 'mao-na-cara', 'pasmo']], 'reage+0.2') },
      { id: 'fecho', de: 'fecho', titulo: { texto: 'E *você*?' }, efeitos: [{ som: 'acerto', em: 'fecho+0.2' }],
        desenhar: c => cena(c, [['fecho', 'da-de-ombros', 'duvida'], ['fecho:50%', 'joia', 'deboche']], 'fecho:50%') },
    ],
  };
};
