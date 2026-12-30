/* 1. Quem é: Jurema, operária que se acha a dona da colmeia e está sempre atrasada para dar ordem.
   2. Forma principal: redonda e larga embaixo (firme, teimosa); o coque sobe em cúpula e dá altura de quem manda.
   3. Parte exagerada: o coque em forma de colmeia, quase do tamanho da cabeça.
   4. Cores: amarelo-mel 60%, vinho-café 30%, creme 10%; acento rosa na flor da faixa, perto do rosto.
      O coque é o mesmo mel, mais queimado, como colmeia de palha.
   5. Como se mexe: elétrica, passos curtos; coque e antenas chegam atrasados. */
const MEL = '#ffc42e', PALHA = '#f0861f', CAFE = '#6e2536', CREME = '#fff1cf', ROSA = '#ff4f86';
module.exports = {
  nome: 'Jurema', frase: 'operária que se acha a dona da colmeia', tipo: '2d',
  altura: 620, largura: 500, voa: false,
  estilo: { adesivo: 10 },
  partes: [
    { id: 'asa', espelha: true, em: [60, -196], cor: '#d6f1ff', alfa: 0.94,
      pontos: [[0, 0], [64, -96], [138, -156], [190, -146], [196, -88], [140, -24], [44, 18]], mexe: { bate: [0.16, 7] } },
    { id: 'perna', espelha: true, em: [36, -62], papel: 'pe', chao: [46, 0], cor: CAFE,
      membro: { alcance: 66, larg: [21, 18], pe: { bola: [9, -11, 31, 19] } } },
    { id: 'corpo', em: [0, -130], cor: MEL,
      pontos: [[0, -92], [64, -66], [100, 0], [80, 62], [0, 102], [-80, 62], [-100, 0], [-64, -66]],
      dentro: [{ caixa: [-120, -4, 240, 28, 10], cor: CAFE }, { caixa: [-120, 48, 240, 26, 10], cor: CAFE }], mexe: { respira: 0.015 } },
    { id: 'cabeca', pai: 'corpo', em: [0, -98], cor: MEL,
      pontos: [[0, -222], [92, -204], [150, -138], [178, -60], [154, 6], [92, 44], [0, 52], [-92, 44], [-154, 6], [-178, -60], [-150, -138], [-92, -204]], },
    { id: 'gola', pai: 'corpo', em: [0, -43], cor: CREME, brilho: 0.15,
      d: 'M-74 -20 C-40 -34 40 -34 74 -20 C98 -12 94 12 72 10 C68 30 42 32 34 20 C24 38 -24 38 -34 20 C-42 32 -68 30 -72 10 C-94 12 -98 -12 -74 -20 Z' },
    { id: 'antena', espelha: true, pai: 'cabeca', em: [120, -186], cor: CAFE, linha: [[0, 0], [46, -34], [62, -108]], larg: [15, 11], mexe: { mola: 0.8, animo: [0.5, -0.1] } },
    { id: 'bolinha', espelha: true, pai: 'antena', em: [63, -112], cor: CAFE, bola: [20, 20] },
    { id: 'coque', pai: 'cabeca', em: [0, -184], cor: PALHA,
      d: 'M-122 10 C-146 0 -146 -44 -122 -50 C-138 -60 -132 -98 -108 -102 C-120 -112 -108 -148 -82 -150 C-84 -196 84 -196 82 -150 C108 -148 120 -112 108 -102 C132 -98 138 -60 122 -50 C146 -44 146 0 122 10 C60 -10 -60 -10 -122 10 Z',
      dentro: [
        { linha: [[-126, -50], [-60, -39], [0, -36], [60, -39], [126, -50]], larg: 8, cor: '#c05f0c' },
        { linha: [[-110, -102], [-55, -92], [0, -90], [55, -92], [110, -102]], larg: 8, cor: '#c05f0c' },
        { linha: [[-84, -150], [-40, -142], [0, -140], [40, -142], [84, -150]], larg: 8, cor: '#c05f0c' },
        { d: 'M-25 -38 L-25 -66 C-25 -98 25 -98 25 -66 L25 -38 Z', cor: CAFE },
      ], mexe: { mola: 0.3 } },
    { id: 'faixa', pai: 'cabeca', em: [0, -190], cor: CREME,
      d: 'M-130 18 C-74 -18 74 -18 130 18 L136 42 C74 6 -74 6 -136 42 Z' },
    { id: 'flor', pai: 'cabeca', em: [124, -188], cor: ROSA, esc: 1.25,
      d: 'M-9 -13 C-27 -44 27 -44 9 -13 C34 -40 51 12 15 5 C48 20 4 52 0 16 C-4 52 -48 20 -15 5 C-51 12 -34 -40 -9 -13 Z',
      dentro: [{ bola: [0, 0, 13, 13], cor: MEL }], mexe: { mola: 0.15 } },
    { id: 'braco', espelha: true, pai: 'corpo', em: [76, -40], cor: CAFE,
      membro: { alcance: 152, larg: [23, 19], mao: { tipo: 'luva', r: 29, cor: CREME } } },
  ],
  rosto: { pai: 'cabeca', em: [0, -70], z: 30,
    olhos: { x: 62, y: -14, r: [42, 50], iris: '#7a3b12' }, palpebra: MEL,
    sobrancelha: { larg: 15, cor: CAFE, y: -72 }, bochecha: { cor: ROSA }, boca: { y: 57, larg: 42 } },
};
