/* Cena de teste das cores: três tons de pele no fim da tarde, e a onda de cor com uma pessoa de fora. */
const tres = (K, hora) => { K.lugar('chapado', hora); ['clara', 'media', 'escura'].forEach((id, i) => K.ator(id, { p: [(i - 1) * 1.1, 0, 0], cara: 'neutro', pisca: 0 })); K.camera({ alvo: ['clara', 'media', 'escura'], plano: 'medio', alto: 2, avanca: 0 }); };
const pessoa = (pele, cabelo, corpo) => ({ pele, corpo, cabelo: { tipo: 'careca' }, roupa: { tipo: 'camiseta', cor: cabelo } });
export default palco => palco.blocos({
  legenda: false,
  elenco: { clara: pessoa('#edbd98', '#3d78b8', 'magro'), media: pessoa('#b97a50', '#e0a63a', 'normal'), escura: pessoa('#6a4029', '#8d2fa5', 'largo') },
  lugares: { chapado: (L, g, K) => { L.por(K.caixa(40, 0.1, 40, 0), 'chao-laje', '#d8c8ae', [0, -0.05, 0]); L.por(K.caixa(30, 12, 0.2, 0), 'reboco', '#c9483d', [0, 6, -4]); } },
  estudos: {
    dia: K => tres(K, 'dia'), tarde: K => tres(K, 'tarde'),
    onda: K => { K.onda({ de: [0, 1, 0], cor: '#2f6bff', exceto: 'media' }); tres(K, 'dia'); },
    comeco: K => { tres(K, 'dia'); K.onda({ de: [0, 1, 0], s: 0, cor: '#2f6bff' }); },
  },
  planos: {},
});
