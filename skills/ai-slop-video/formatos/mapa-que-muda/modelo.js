/* Ponto de partida: funciona com qualquer roteiro, narrado ou sem fala. Troque LUGAR, ETAPAS (datas com fonte), cores e
   territórios. O vídeo é uma cena só: a câmera voa, o ano corre, o território muda.
   No modo narrado, troque as partes por marcos: o ano e a mudança acontecem em cima da palavra falada. */
module.exports = (k, motor) => {
  const { COR, CX } = k,
    M = motor.mapa('estados'), // 'mundo' e 'mundo-detalhado' para países
    ANTES = ['BR-RS', 'BR-SC', 'BR-PR'], // pedaços que se juntam ou se separam
    CORES = [COR.coral, COR.ouro, COR.ciano],
    ETAPAS = [['inicio', 1900], ['antes', 1950], ['depois', 2000]]; // datas de mentira: troque

  const longe = { tipo: 'globo', lon: -5, lat: 10, zoom: 400, x: CX, y: 880 },
    perto = k.enquadra(M, ANTES),
    aberto = { ...perto, zoom: perto.zoom * 0.62 };

  return {
    tempo: { duracao: 14, partes: { abertura: 3, antes: 3.6, depois: 4.6 } },
    marcos: {},
    falas: motor.fala === 'narrado' ? {} : { pergunta: 'abertura+0.4', conclusao: 'depois+1' },
    capa: { em: 'antes:70%', linhas: ['O LUGAR', 'EM 1950'] },
    cenas: [
      {
        id: 'mapa',
        titulos: [
          { texto: 'LUGAR', de: 'abertura:60%', ate: 'antes-0.1' },
          { texto: 'COMO ERA', de: 'antes+0.3', ate: 'depois-0.1', cor: COR.ciano },
          { texto: 'COMO FICOU', de: 'depois+0.5', cor: COR.verde },
        ],
        efeitos: [{ som: 'whoosh', em: 0.3, dur: 1.4 }, { som: 'estalo', em: 'antes' }, { som: 'impacto', em: 'depois+0.2' }],
        desenhar(c) {
          const cam = k.voo(c, [['inicio', longe], ['abertura:75%', perto], ['depois', perto], ['depois+2.4', aberto]]),
            junta = c.ramp('depois', 0.8);
          k.terra(cam, { escuro: 0.16 });
          k.fronteiras(motor.mapa('mundo-detalhado'), cam);
          // etapa 1: um pedaço de cada vez
          ANTES.forEach((id, i) => k.territorio(M, id, cam, { cor: CORES[i], alfa: c.ramp('abertura:55%', 0.3 + i * 0.25) * (1 - junta), brilho: c.batida('antes', 3) }));
          // etapa 2: viram um só, com a cor nascendo num ponto
          if (junta > 0) k.territorio(M, ANTES, cam, { cor: COR.verde, de: [-51, -27.5], u: 0.3 + 0.7 * junta, larg: junta > 0.98 ? 7 : 0, brilho: 0.9 });
          k.alfinete(cam, -51.2, -25.4, c.ramp('depois+0.9', 0.5));
          k.ano(k.anoEm(c, ETAPAS), { esc: 1 + 0.1 * Math.max(c.batida('antes'), c.batida('depois')) });
        },
      },
    ],
  };
};
