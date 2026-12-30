/* Otto, polvo ranzinza. Silhueta de balão sobre leque; a parte exagerada é a cabeça, e a cor de destaque, o olho amarelo.
   Dois tentáculos são os braços que gesticulam; os outros seis andam ou, com "outra: 1", se juntam para nadar. */
const COR = '#e0573f', CLARO = '#f7b08a', PINTA = '#c23f31';
const tentaculos = Array.from({ length: 6 }, (_, i) => {
  const a = -0.5 + (i / 5) * (Math.PI + 1), x = -Math.cos(a), z = Math.sin(a);
  return {
    id: 'tentaculo' + i, em: [0, 0.3, 0], cor: COR, fase: i * 1.3,
    cauda: {
      pontos: [[x * 0.1, 0.05, z * 0.1], [x * 0.32, -0.15, z * 0.3], [x * 0.54, -0.24, z * 0.48], [x * 0.76, -0.22, z * 0.62]],
      outra: [[x * 0.12, 0.05, z * 0.12], [x * 0.2, -0.22, z * 0.18 - 0.08], [x * 0.2, -0.5, z * 0.16 - 0.2], [x * 0.14, -0.78, z * 0.12 - 0.34]],
      r: [0.085, 0.06, 0.028], onda: [0.1, 0.6],
    },
  };
});
module.exports = {
  nome: 'Otto', frase: 'polvo de três corações e zero paciência', tipo: '3d', altura: 1.25, largura: 1.55, material: 'molhado',
  partes: [
    { id: 'cabeca', em: [0, 0.42, 0], passo: 0.03, une: 0.1, organico: [
      { bola: [0, 0.4, -0.06], r: [0.34, 0.4, 0.33], cor: COR },
      { bola: [0, 0.03, 0.04], r: [0.26, 0.18, 0.24], cor: COR, une: 0.14 },
      { bola: [0.16, 0.16, 0.17], r: 0.11, espelha: true, cor: COR, une: 0.08 },
      { bola: [0, 0, 0.2], r: [0.18, 0.12, 0.14], pinta: true, cor: CLARO, borda: 0.06 },
      ...Array.from({ length: 9 }, (_, i) => ({ bola: [0.28 * Math.sin(i * 2.4), 0.5 + 0.24 * Math.cos(i * 1.7), 0.18 * Math.cos(i * 2.4) + 0.05], r: 0.06, pinta: true, cor: PINTA, borda: 0.02 })),
    ], mexe: { respira: 0.012 } },
    ...tentaculos,
    { id: 'braco', espelha: true, em: [0.2, 0.38, 0.1], cor: COR, membro: { alcance: 0.62, r: [0.08, 0.055, 0.03], mao: { tipo: 'nada' } } },
  ],
  rosto: { olhos: { x: 0.16, y: 0.19, r: 0.085, iris: '#f4b83a' }, sobrancelha: { cor: '#8c2f26' }, boca: { y: 0, larg: 0.075 } },
};
