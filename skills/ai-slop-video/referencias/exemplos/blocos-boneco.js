// História em blocos. Guia: referencias/tecnicas/blocos.md (lá está a lista de tudo que a ficha do boneco aceita)
// 1. elenco: uma ficha por pessoa, cada uma com silhueta e cor só dela (personagem fixo entra sozinho, pelo projeto.json).
// 2. estudos: cinco quadros prontos de verdade, para aprovar o nível antes de planejar (video.js PASTA --estilo "rui:50%").
// 3. planos: depois de planos.md, uma função por linha da tabela. p7 desenha a linha 7. O corte sai sozinho do texto.
const elenco = {
  rui: { /* exemplo: troque pelos seus, três a cinco pessoas que se distinguem em miniatura */
    corpo: 'magro',
    pele: '#c98f63',
    cabelo: { tipo: 'cacheado', cor: '#2c1a12' },
    roupa: { tipo: 'colete', cor: '#8c3f35', cor2: '#efe6d4' },
    calca: { tipo: 'longa', cor: '#3a4a44' },
    sapato: '#2b2320',
    chapeu: { tipo: 'boina', cor: '#3a4a44' },
    bigode: true,
    olhos: '#3a2416',
    acessorios: [{ tipo: 'gravata', cor: '#d9a531' }, 'cinto'],
  },
};
export default palco => palco.blocos({
  elenco,
  lugares: {}, // seus: nome: (L, g, K) => {...peças...}. Prontos: rua, praca, campo, sala, oficina, telhado, cais
  estudos: {
    rui: (K, c) => { // um quadro de exemplo: lugar, pessoa, objeto, câmera
      K.lugar('oficina', 'dentro');
      const copo = K.coisa('copo', L => { L.por(K.cilindro(0.07, 0.055, 0.16), 'plastico', '#d8453a', [0, 0.06, 0]); });
      K.ator('rui', { p: [0, 0, 0.4], ry: 14, pose: ['parado', 'mostra', K.chega(c.u(0.2, 0.7))], cara: ['neutro', 'ideia', c.u(0.3, 0.6)], olha: 'camera', segura: { D: copo } });
      K.camera({ alvo: 'rui', plano: 'medio', gira: 18 });
    },
  },
  planos: {},
});
