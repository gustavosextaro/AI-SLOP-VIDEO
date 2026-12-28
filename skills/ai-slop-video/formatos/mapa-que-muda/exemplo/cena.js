/* Exemplo do formato: o mapa do Brasil andando para trás no tempo. Leia para aprender a técnica, não para reaproveitar
   o assunto. Tudo acontece numa cena só: a câmera voa, o ano corre e cada território muda em cima da palavra.
   Funções k.* em kit.md, mapas em referencias/mapas.md; c.* em referencias/desenho-comum.md. */
module.exports = (k, motor) => {
  const { S, COR, CX } = k,
    E = motor.mapa('estados'),
    MUNDO = motor.mapa('mundo-detalhado'),
    BR = E.itens.filter(i => i.grupo === 'BRA').map(i => i.id),
    sem = (...x) => BR.filter(i => !x.includes(i)),
    VIZ = ['ARG', 'BOL', 'PER', 'COL', 'VEN', 'PRY', 'URY', 'CHL', 'ECU', 'GUY', 'SUR'];

  /* ---------- câmeras ---------- */
  const brasil = k.enquadra(E, BR, { caixa: { x0: 40, x1: 1000, y0: 500, y1: 1300 } }),
    longe = { tipo: 'globo', lon: -10, lat: 14, zoom: 400, x: CX, y: 880 },
    centro = k.enquadra(E, ['BR-TO', 'BR-GO', 'BR-MT', 'BR-MS', 'BR-DF'], { caixa: { x0: 90, x1: 950, y0: 480, y1: 1270 } }),
    norte = k.enquadra(E, ['BR-TO', 'BR-GO'], { caixa: { x0: 200, x1: 840, y0: 500, y1: 1240 } }),
    sul = k.enquadra(E, ['BR-MT', 'BR-MS'], { caixa: { x0: 130, x1: 910, y0: 500, y1: 1240 } }),
    planalto = k.enquadra(E, ['BR-GO', 'BR-DF'], { caixa: { x0: 160, x1: 880, y0: 560, y1: 1180 } }),
    oeste = k.enquadra(E, ['BR-AC', 'BR-RO', 'BR-AM'], { caixa: { x0: 70, x1: 1000, y0: 440, y1: 1180 } });

  /* bandeiras desenhadas por código; g já vem recortado no território e b é a caixa dele */
  const brasilBandeira = (g, b) => {
    const cx = b.x + b.w / 2,
      cy = b.y + b.h * 0.47,
      w = b.w * 0.5,
      h = b.h * 0.4;
    g.fillStyle = '#12a150';
    g.fillRect(b.x, b.y, b.w, b.h);
    g.fillStyle = '#ffd91a';
    g.beginPath();
    [[-w, 0], [0, -h], [w, 0], [0, h]].forEach(([x, y], i) => (i ? g.lineTo(cx + x, cy + y) : g.moveTo(cx + x, cy + y)));
    g.fill();
    g.fillStyle = '#1c3f9e';
    g.beginPath();
    g.arc(cx, cy, h * 0.52, 0, 7);
    g.fill();
    g.save();
    g.clip();
    g.strokeStyle = '#ffffff';
    g.lineWidth = h * 0.11;
    g.beginPath();
    g.arc(cx - h * 0.2, cy + h * 0.95, h * 0.98, 0, 7);
    g.stroke();
    g.restore();
  };
  const bolivia = k.bandeira(['#e2362f', '#ffd91a', '#1c9a4b']);

  /* o ano e o território mudam juntos: cada ramp abaixo começa quando o número está chegando (ele corre 0,55 s) */
  const ETAPAS = [['inicio', 2026], ['toc-0.1', 1987], ['setenta-0.1', 1970], ['brasilia-0.35', 1950], ['mil3+0.5', 1900]];

  return {
    marcos: {
      decorou: 'decorou', quarenta: 'quarenta', antes: 'Antes', toc: 'Tocantins', tudo: 'tudo', goias: 'Goiás', em70: 'Em', setenta: 'setenta', ms: 'Sul', mt: 'Grosso#2',
      em50: 'Em#2', cinquenta: 'cinquenta', brasilia: 'Brasília', em1900: 'em#3', mil3: 'mil#3', acre: 'Acre', nem: 'nem#2', brasil: 'Brasil#2', terra: 'terra', bolivia: 'Bolívia',
    },
    destaques: ['quarenta', 'Tocantins', 'Goiás', 'Brasília', 'Acre', 'Bolívia'],
    capa: { em: 'quarenta', linhas: ['O BRASIL ANTES', 'DE 1988'] },
    trilha: 'aventura',
    cenas: [
      {
        id: 'mapa',
        titulos: [
          { texto: 'BRASIL', de: 'decorou-0.3', ate: 'antes-0.15', cor: COR.ouro },
          { texto: 'TOCANTINS ERA GOIÁS', de: 'toc+0.35', ate: 'em70-0.05', cor: COR.laranja },
          { texto: 'UM MATO GROSSO SÓ', de: 'setenta+0.3', ate: 'em50-0.05', cor: COR.lima },
          { texto: 'SEM BRASÍLIA', de: 'brasilia-0.3', ate: 'em1900-0.05', cor: COR.ciano },
          { texto: 'O ACRE ERA DA BOLÍVIA', de: 'terra-0.2', cor: COR.ouro },
        ],
        aviso: [{ texto: 'LIMITES: IBGE, 1872 A 2010', de: 'em1900+0.4', ate: 'terra-0.2' }, { texto: 'CONTORNO DA BOLÍVIA: O DE HOJE', de: 'terra' }],
        efeitos: [
          { som: 'whoosh', em: 0.35, dur: 1.4 }, { som: 'sino', em: 'quarenta' }, { som: 'subida', em: 'toc-0.95', dur: 0.8 }, { som: 'impacto', em: 'toc-0.05' }, { som: 'sino', em: 'goias', f: 520 },
          { som: 'whoosh', em: 'setenta-0.4' }, { som: 'impacto', em: 'setenta-0.05' }, { som: 'whoosh', em: 'cinquenta-0.4' }, { som: 'estalo', em: 'brasilia' },
          { som: 'whoosh', em: 'mil3', dur: 1 }, { som: 'estalo', em: 'mil3+0.45' }, { som: 'impacto', em: 'terra' }, { som: 'sino', em: 'bolivia', f: 620 },
        ],
        desenhar(c) {
          const cam = c.capa
              ? { ...brasil, y: brasil.y + 190 }
              : k.voo(c, [['inicio', longe], ['decorou-0.1', brasil], ['antes', brasil], ['antes+1', centro], ['toc-0.45', centro], ['toc+0.15', norte], ['em70', norte], ['setenta+0.2', sul], ['em50', sul], ['em50+0.7', planalto], ['em1900', planalto], ['em1900+0.65', brasil], ['em1900+1', brasil], ['em1900+1.7', oeste]]),
            v = k.anoEm(c, ETAPAS);
          k.terra(cam, { escuro: 0.16 });
          k.fronteiras(MUNDO, cam, { ids: VIZ, cor: '#ffffff4d', larg: 2.5 });

          /* 2026: o país com a bandeira, depois os estados de hoje */
          const nasce = c.ate(0.9, 'decorou'),
            estados = c.capa ? 0 : c.ramp('antes', 0.7),
            pais = 1 - estados;
          if (nasce > 0 && pais > 0) k.territorio(E, BR, cam, { cor: '#12a150', dentro: brasilBandeira, forca: 0.86, alfa: c.capa ? 1 : nasce * pais, larg: 7, brilho: 0.8 });
          if (estados > 0) {
            const ac = c.ramp('mil3+0.3', 0.3), // o Acre sai do Brasil
              dentroDoBrasil = ac > 0.5 ? sem('BR-AC') : BR;
            k.territorio(E, dentroDoBrasil, cam, { cor: '#1f8f58', forca: 0.42 + 0.2 * c.ramp('em1900', 0.8), alfa: estados, larg: 6 });
            // divisas de hoje, apagadas quando a câmera vai para 1900
            S.grupo({ alfa: estados * (1 - c.ramp('em1900', 0.6)) }, () => k.fronteiras(E, cam, { ids: sem('BR-GO', 'BR-TO', 'BR-DF', 'BR-MT', 'BR-MS'), cor: '#ffffff66', larg: 2.5 }));

            const some = estados * (1 - c.ramp('em1900', 0.6));
            if (some > 0.01) {
              /* Goiás engole Tocantins em cima de "tudo Goiás" */
              const g = c.ramp('toc-0.35', 0.6),
                m = c.ramp('setenta-0.35', 0.6),
                d = c.ramp('brasilia-0.5', 0.3);
              if (g < 1) k.territorio(E, 'BR-TO', cam, { cor: COR.rosa, forca: 0.85, alfa: some, larg: 5, brilho: c.entre('antes+0.9', 'toc') });
              k.territorio(E, 'BR-GO', cam, { cor: COR.laranja, forca: 0.85, alfa: some * (1 - g), larg: 5 });
              if (g > 0) {
                k.territorio(E, ['BR-GO', 'BR-TO'], cam, { cor: COR.laranja, forca: 0.85, alfa: some, larg: g > 0.98 ? 6 : 0, brilho: 0.7 + 1.2 * c.batida('goias', 3), de: [-49, -15.5], u: 0.35 + 0.65 * g });
              }
              /* Mato Grosso do Sul volta para Mato Grosso */
              if (m < 1) k.territorio(E, 'BR-MS', cam, { cor: COR.roxo, forca: 0.85, alfa: some, larg: 5, brilho: c.entre('em70', 'setenta') });
              k.territorio(E, 'BR-MT', cam, { cor: COR.lima, forca: 0.82, alfa: some * (1 - m), larg: 5 });
              if (m > 0) k.territorio(E, ['BR-MT', 'BR-MS'], cam, { cor: COR.lima, forca: 0.82, alfa: some, larg: m > 0.98 ? 6 : 0, brilho: 0.7 + 1.2 * c.batida('mt', 3), de: [-55, -13], u: 0.4 + 0.6 * m });
              /* o quadradinho do Distrito Federal: some em 1950 */
              if (d < 1) {
                k.territorio(E, 'BR-DF', cam, { cor: '#ffffff', forca: 1, alfa: some * (1 - d), larg: 4, borda: COR.ciano, sombra: false, brilho: 1 });
                if (c.t > c.em('em50+0.3')) S.grupo({ alfa: 1 - d }, () => k.pulso(cam, -47.8, -15.8, c.t, { cor: COR.ciano, r: 110 }));
              } else k.territorio(E, ['BR-GO', 'BR-TO', 'BR-DF'], cam, { cor: COR.laranja, forca: 0.85, alfa: some, larg: 6 });

              const L = (s, lon, lat, a, o) => k.nome(s, cam, lon, lat, { alfa: a * some, ...o });
              L('TOCANTINS', -48.3, -10.2, c.ramp('antes+0.7') * (1 - c.ramp('toc-0.35', 0.3)), { tam: 46 });
              L('GOIÁS', -50.6 + 0.9 * g, -16.3 + 3 * g, c.ramp('antes+0.7') * (1 - c.ramp('em50', 0.4)), { tam: 46 + 22 * g });
              L('MATO\nGROSSO', -55.9, -12.9 - 1.6 * m, c.ramp('antes+0.7') * (1 - c.ramp('em50', 0.4)), { tam: 46 + 20 * m });
              L('M. GROSSO\nDO SUL', -54.8, -20.6, c.ramp('antes+0.7') * (1 - m), { tam: 38 });
              L('GOIÁS', -50, -17.2, c.ramp('em50+0.4', 0.4), { tam: 78 });
              L('BRASÍLIA', -47.8, -14.7, c.ramp('em50+0.4', 0.3) * (1 - d), { tam: 44, cor: COR.ciano });
            }
            /* 1900: o Acre fora do Brasil */
            const f = c.ramp('em1900+0.7', 0.5);
            if (f > 0) {
              const t = c.ramp('terra-0.25', 0.6);
              if (ac <= 0.5) k.territorio(E, 'BR-AC', cam, { cor: COR.ouro, forca: 0.9, alfa: f, larg: 6, brilho: 1 });
              else {
                k.territorio(MUNDO, 'BOL', cam, { cor: '#ffd91a', dentro: bolivia, forca: 0.5, alfa: t, larg: 3, borda: '#ffffffa0' });
                k.territorio(E, 'BR-AC', cam, { cor: '#39465c', forca: 0.9, alfa: 1, larg: 6, brilho: 0.6 });
                if (t > 0) k.territorio(E, 'BR-AC', cam, { cor: '#ffd91a', dentro: bolivia, forca: 0.95, alfa: t, larg: 7, brilho: 1, de: [-66.8, -10.9], u: t });
              }
              k.nome('ACRE', cam, -70.4, -8.9, { alfa: c.ramp('acre-0.2', 0.25), tam: 74, dy: c.pulo('acre-0.2', 0.35) * -6 });
              k.nome('BRASIL', cam, -62.5, -4.6, { alfa: f, tam: 82, cor: '#d9ffe8' });
              k.nome('BOLÍVIA', cam, -65, -13.6, { alfa: t, tam: 58 });
            }
          }
          if (!c.capa && c.t > 0.7) k.ano(v, { alfa: c.ramp(0.7, 0.4), esc: 1 + 0.1 * Math.max(...ETAPAS.slice(1).map(([r]) => c.batida(r, 7))) });
        },
      },
    ],
  };
};
