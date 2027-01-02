/* Cena de teste da vigia: o mesmo plano com e sem defeito. "r" é o que tem de ser acusado, "b" o que tem de passar. */
const campo = mais => (L, g, K) => { L.por(K.caixa(40, 0.1, 40, 0), 'grama', '#79a64f', [0, -0.05, 0]); mais(L, K); };
const nino = (K, o = {}) => K.ator('nino', { p: [0, 0, 0], cara: 'feliz', pisca: 0, ...o });
export default palco => palco.blocos({
  legenda: false,
  elenco: { nino: { pele: '#b97a50', corpo: 'normal', cabelo: { tipo: 'curto', cor: '#2c1a12' }, roupa: { tipo: 'casaco', cor: '#2f9c8a' } } },
  lugares: {
    limpo: campo(() => {}),
    muro: campo((L, K) => L.por(K.caixa(3, 1.9, 0.2, 0.02), 'pedra', '#9a8f80', [0.9, 0.95, 2])),
    vareta: campo((L, K) => K.PECAS.poste(L, {})),
    galpao: campo((L, K) => L.por(K.caixa(6, 0.2, 5, 0.02), 'madeira', '#7a5230', [0, 2.3, 1])),
    atras: campo((L, K) => { L.por(K.caixa(6, 3, 0.2, 0.02), 'pedra', '#9a8f80', [0, 1.5, -2]); L.por(K.caixa(1.4, 0.7, 0.6, 0.02), 'madeira', '#7a5230', [0, 0.35, 0.8]); }),
  },
  estudos: {
    r_parede: K => { K.lugar('muro', 'dia'); nino(K); K.camera({ alvo: 'nino', plano: 'aberto' }); },
    r_ponto: K => { K.lugar('muro', 'dia'); nino(K); K.camera({ alvo: [0.5, 1, 0], plano: 'medio' }); },
    r_poste: K => { K.lugar('vareta', 'dia'); nino(K, { p: [0, 0, -1.2] }); K.camera({ alvo: 'nino', plano: 'aberto' }); },
    r_telhado: K => { K.lugar('galpao', 'dia'); nino(K); K.camera({ alvo: 'nino', plano: 'aberto', alto: 62 }); },
    r_mao: K => { K.lugar('limpo', 'dia'); const b = nino(K); nino(K, { maoE: b.ponto('rosto').add(K.V(0.1, 0.06, 0.1)), maoD: b.ponto('rosto').add(K.V(-0.1, 0.06, 0.1)) }); K.camera({ alvo: 'nino', plano: 'close' }); },
    r_corpo: K => { K.lugar('limpo', 'dia'); nino(K); K.coisa('tabua', L => L.por(K.caixa(2, 0.1, 0.1, 0.01), 'madeira', '#7a5230', [0, 0, 0]), [0.6, 1.1, 0]); K.camera({ alvo: 'nino', plano: 'medio' }); },
    b_atras: K => { K.lugar('atras', 'dia'); nino(K); K.camera({ alvo: 'nino', plano: 'aberto' }); },
    b_ponto: K => { K.lugar('atras', 'dia'); nino(K); K.camera({ alvo: [0, 1.2, 0], plano: 'medio' }); },
    b_close: K => { K.lugar('limpo', 'dia'); nino(K, { pose: 'cintura' }); K.camera({ alvo: 'nino', plano: 'close' }); },
    b_segura: K => { K.lugar('limpo', 'dia'); const o = K.coisa('pacote', L => L.por(K.caixa(0.3, 0.2, 0.2, 0.01), 'madeira', '#7a5230', [0, 0, 0])); nino(K, { pose: 'segura', segura: { D: o } }); K.camera({ alvo: 'nino', plano: 'medio' }); },
    b_objeto: K => { K.lugar('limpo', 'dia'); K.coisa('bicho', L => L.por(K.caixa(1, 1, 1, 0.1), 'fosco', '#5a3524', [0, 0.9, 0])); K.camera({ alvo: [0, 0.9, 0.2], plano: 'close' }); },
    b_praca: K => { K.lugar('praca', 'dia'); nino(K); K.camera({ alvo: 'nino', plano: 'aberto' }); },
    b_senta: K => { K.lugar('limpo', 'dia'); K.coisa('banco', L => L.por(K.caixa(0.5, 0.46, 0.5, 0.01), 'madeira', '#7a5230', [0, 0.23, 0])); nino(K, { pose: 'senta' }); K.camera({ alvo: 'nino', plano: 'aberto', gira: 35 }); },
  },
  planos: {},
});
