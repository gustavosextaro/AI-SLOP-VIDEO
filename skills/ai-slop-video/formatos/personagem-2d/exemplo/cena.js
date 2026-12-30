/* Exemplo completo do formato: a dança da abelha é um mapa. Leia para aprender a técnica, não para reaproveitar o assunto.
   Estrutura: ela rebola com pressa → as irmãs acham que é festa → fora, o ângulo entre o Sol e a flor → no favo, o mesmo
   ângulo com "para cima" no lugar do Sol → o tempo de rebolado dá a distância → as irmãs sentem com as antenas.
   Cada parte mora num arquivo de cenas/, o desenho repetido em pecas.js e a personagem em personagem.js.
   Fontes: von Frisch, conferência do Nobel, nobelprize.org/uploads/2018/06/frisch-lecture.pdf;
   content.ces.ncsu.edu/honey-bee-dance-language; pmc.ncbi.nlm.nih.gov/articles/PMC6835826 */
module.exports = (k, motor) => {
  const p = require('./pecas.js')(k),
    cena = id => ({ id, de: id, ...require(`./cenas/${id}.js`)(k, p, motor) });
  return {
    tempo: { duracao: 25, partes: { abertura: 3.2, festa: 2.8, fora: 3.8, mapa: 4.4, distancia: 5, antena: 3.2, fecho: 2.6 } },
    falas: { espaco: 'abertura+0.3', festa: 'festa+0.1', flor: 'fora+0.3', rumo: 'mapa+0.3', tempo: 'distancia+0.2', antenas: 'antena+0.1', denovo: 'fecho+0.1' },
    marcos: {},
    balbucio: { tom: 250 },
    trilha: 'alegre',
    destaques: ['pressa', 'Sol', 'cima', 'perto', 'longe', 'endereço'],
    capa: { em: 'abertura+0.75', linhas: ['POR QUE A ABELHA', 'DANÇA?'] },
    cenas: ['abertura', 'festa', 'fora', 'mapa', 'distancia', 'antena', 'fecho'].map(cena),
  };
};
