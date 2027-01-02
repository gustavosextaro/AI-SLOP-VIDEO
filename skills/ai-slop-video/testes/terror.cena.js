/* Cena de teste do escuro: "r" tem de ser acusado, "b" tem de passar. Mais os pares de cabelo e chapéu, medidos por raios no teste */
const quarto = (L, g, K) => { g.userData.dentro = [[-2, 0.1, -2], [2, 2.6, 2]]; L.por(K.caixa(4.2, 0.1, 4.2, 0.01), 'chao-madeira', '#6b4c38', [0, -0.05, 0]); L.por(K.caixa(4.2, 0.1, 4.2, 0.01), 'reboco', '#3f4a48', [0, 2.75, 0]); for (const [x, z, a, b] of [[0, -2.1, 4.2, 0.1], [0, 2.1, 4.2, 0.1], [-2.1, 0, 0.1, 4.2], [2.1, 0, 0.1, 4.2]]) L.por(K.caixa(a, 2.7, b, 0.01), 'reboco', '#93a39a', [x, 1.35, z]); };
const MORTA = { forca: 0, luzCeu: 0, forcaRebate: 0, rosto: 0 };
const nina = (K, o) => K.ator('nina', { p: [0, 0, -0.9], pisca: 0, cara: 'susto', pose: 'acena', ...o });
export default palco => palco.blocos({
  legenda: false,
  elenco: { nina: { pele: '#d69a70', roupa: { tipo: 'sueter', cor: '#c9762e' } }, sombra: { corpo: 'alto', pele: '#0e1214', cabelo: { tipo: 'careca' }, roupa: { tipo: 'tunica', cor: '#0e1214' } } },
  lugares: { quarto },
  estudos: {
    r_rosto: (K, c) => { K.lugar('quarto', 'escuro', MORTA); K.lampada([-1.5, 1.9, -1.9], { cor: '#cfe6dc', forca: 0.8, alcance: 3 }); nina(K); K.camera({ alvo: 'nina', plano: 'medio', avanca: 0.3 }); },
    r_vulto: (K, c) => { K.lugar('quarto', 'escuro', MORTA); K.vulto('sombra', { p: [0, 0, -1.2], olhos: 0 }); K.camera({ alvo: 'sombra', plano: 'aberto', avanca: 0.3 }); },
    r_pupila: (K, c) => { K.lugar('quarto', 'escuro'); nina(K); K.lampada([0.5, 1.5, 0], { cor: '#fff4e0', forca: 12, alcance: 6 }); K.camera({ alvo: 'nina', plano: 'close', avanca: 0.3 }); },
    b_rosto: (K, c) => { K.lugar('quarto', 'escuro'); K.lampada([-1.3, 1.8, 0.6], { cor: '#ffbe78', forca: 5, alcance: 6 }); nina(K); K.camera({ alvo: 'nina', plano: 'medio', gira: 20, avanca: 0.3 }); },
    b_vulto: (K, c) => { K.lugar('quarto', 'escuro', MORTA); K.lampada([0, 1.9, -1.7], { cor: '#cfe6dc', forca: 3, alcance: 4 }); K.vulto('sombra', { p: [0, 0, -0.9] }); K.camera({ alvo: 'sombra', plano: 'aberto', avanca: 0.3 }); },
  },
  planos: {},
});
