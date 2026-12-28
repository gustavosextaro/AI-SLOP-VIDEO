/* Exemplo do formato: o que muda no corpo depois do último cigarro (dados da OMS em fontes.md). Leia para aprender a
   técnica, não para reaproveitar o assunto. Funções k.* em kit.md; c.* em referencias/desenho-comum.md. */
module.exports = (k, motor) => {
  const { S, COR, CX } = k;
  /* o marcador é um só, chamado no fim de toda cena: o tempo nunca sai da tela */
  const TEMPO = [['inicio', 'MINUTO 0'], ['em20-0.12', '20 MINUTOS'], ['em12-0.12', '12 HORAS'], ['entre-0.1', '2 A 12 SEMANAS'], ['eem-0.1', '1 ANO']];
  const quadro = fn => c => { fn(c); if (!c.capa) k.tempo(c, TEMPO); };

  const cigarro = (x, y, rot, brasa, t) => S.grupo({ x, y, rot }, () => {
    S.ret(-300, -21, 300, 42, { r: 6, cor: S.degrade(0, -21, 0, 21, ['#ffffff', '#f4f0ea', '#b9b0a8']) });
    S.ret(-92, -21, 92, 42, { r: 6, cor: S.degrade(0, -21, 0, 21, ['#ffc27a', '#e89a48', '#9a5a22']) });
    S.ret(-330, -20, 36, 40, { r: 12, cor: '#6b6460' });
    if (brasa > 0) S.grupo({ alfa: brasa }, () => { S.circ(-306, 0, 60 + 8 * Math.sin(t * 9), { cor: S.degradeRadial(-306, 0, 66, ['#ffcf5a', [0.3, '#ff6a1acc'], [1, '#ff6a1a00']]) }); });
  });

  return {
    marcos: {
      apagar: 'apagar', agora: 'agora', corpo: 'corpo', minutos: 'minutos', em20: 'Em#2', vinte: 'vinte', coracao: 'coração', bate: 'bate', em12: 'Em#3', doze: 'doze', monoxido: 'monóxido', sangue: 'sangue', volta: 'volta',
      entre: 'Entre', duas: 'duas', circula: 'circula', pulmao: 'pulmão', funciona: 'funciona', eem: 'E#3', ano: 'ano', risco: 'risco', coracao2: 'coração#2', metade: 'metade', quem: 'quem',
    },
    destaques: ['minutos', 'devagar', 'normal', 'melhor', 'mais', 'metade'],
    capa: { em: 'bate', linhas: ['20 MINUTOS SEM', 'CIGARRO'] },
    trilha: 'tensa',
    cenas: [
      {
        id: 'boca',
        efeitos: [{ som: 'chiado', em: 'apagar', dur: 0.6 }],
        desenhar: quadro(c => {
          const fora = c.ate('apagar', 'agora+0.25'), u = c.ate(0, 'corpo');
          k.estudio('#0b2230', { x: 300, y: 800, claro: 0.32 });
          k.camera(k.lerp(500, 560, u), k.lerp(800, 1000, k.ease(u)), 1.02 + 0.12 * u, () => {
            k.perfil();
            k.fluxo(c.t, 'ar', { cor: '#c9ccd0', n: 90, r: 50, vel: 0.3, ate: 0.95, de: 0.9 * fora });
            cigarro(292 - 240 * fora, 806 + 60 * fora ** 2, 0.05 - 0.3 * fora, 1 - c.ramp('apagar', 0.5), c.t);
          });
        }),
      },
      {
        id: 'traqueia',
        de: 'corpo-0.12',
        titulo: { texto: 'DENTRO DA TRAQUEIA', de: 'corpo', cor: '#ffffff' },
        efeitos: [{ som: 'whoosh', em: 'corpo-0.12', dur: 0.8 }],
        desenhar: quadro(c => {
          k.tunel(c.t, { cor: '#ee7a78', fim: '#3a0a14', vel: 0.75, aneis: 1.25, x: CX + 50 * Math.sin(c.t * 1.3), y: 840 + 30 * Math.cos(c.t), sujo: 0.24, cartilagem: 1 });
          // o resto da fumaça passa pela câmera
          for (let i = 0; i < 16; i++) {
            const u = (k.hash(i) + c.t * 0.55) % 1, p = 0.1 / (1.06 - u), a = k.hash(i + 4) * 7;
            S.grupo({ alfa: 0.34 * Math.sin(u * Math.PI) * (1 - 0.5 * c.p) }, () => S.circ(CX + Math.cos(a) * 420 * p * 1.6, 840 + Math.sin(a) * 420 * p * 1.8, 240 * p + 20, { cor: S.degradeRadial(CX + Math.cos(a) * 420 * p * 1.6, 840 + Math.sin(a) * 420 * p * 1.8, 240 * p + 20, ['#d8dadd', '#d8dadd00']) }));
          }
        }),
      },
      {
        id: 'vinte',
        de: 'em20-0.12',
        titulo: { texto: 'CORAÇÃO MAIS CALMO', de: 'bate-0.1', cor: COR.verde },
        aviso: 'escala',
        efeitos: [{ som: 'impacto', em: 'vinte-0.1' }, { som: 'tremor', em: 'coracao', dur: 0.4 }, { som: 'tremor', em: 'bate+0.5', dur: 0.4 }],
        desenhar: quadro(c => {
          const z = c.capa ? 1 : k.ease(c.ate('vinte+0.25', 'coracao+0.1')), // do corpo inteiro para o coração
            calma = c.capa ? 1 : c.ate('coracao', 'fim'),
            fase = c.t * 2.1 - 0.5 * calma * (c.t - c.em('coracao')) * 0.9;
          if (z < 1) {
            k.estudio('#0b1c33', { claro: 0.3 });
            k.camera(CX + 8 * z, 760, 0.98 + 2.4 * z * z, () => k.corpo(c.t, { y: 860, aceso: 'coracao', orgaos: ['pulmoes', 'figado', 'estomago', 'intestino', 'coracao'], bpm: 118 }), { py: 800 });
          }
          if (z > 0.55) S.grupo({ alfa: c.capa ? 1 : k.ramp(z, 0.6, 0.95) }, () => {
            k.tecido(c.t, { cor: '#b83a48', foco: 9, escuro: 0.42 });
            const b = k.coracao(c.t, { x: CX - 14, y: 868, esc: 0.88 + 0.04 * c.p, fase: c.capa ? 0 : fase, aceso: 0.7 });
            // batida em linha: picos cada vez mais separados
            const P = [];
            for (let i = 0; i <= 120; i++) {
              const q = ((fase - (1 - i / 120) * 2.6) % 1 + 1) % 1;
              P.push([110 + i * 6.85, 1236 - 62 * Math.exp(-(((q - 0.1) * 26) ** 2)) + 26 * Math.exp(-(((q - 0.18) * 26) ** 2)) - 14 * Math.exp(-(((q - 0.4) * 12) ** 2))]);
            }
            if (!c.capa) { S.linha(P, { cor: '#150509', larg: 18 }); S.linha(P, { cor: COR.verde, larg: 8 }); S.circ(P.at(-1)[0], P.at(-1)[1], 14 + 6 * b, { cor: '#ffffff' }); }
          });
        }),
      },
      {
        id: 'doze',
        de: 'em12-0.12',
        titulo: { texto: 'MONÓXIDO SAINDO', de: 'monoxido-0.1' },
        rotulos: [{ texto: 'MONÓXIDO', de: 'monoxido+0.2', ate: 'sangue+0.3', x: 90, y: 1190, alvo: [CX - 128, 1000], cor: '#5a5f68' }, { texto: 'OXIGÊNIO', de: 'volta', x: 600, y: 1190, alvo: [CX + 110, 965], cor: '#1d8fc0' }],
        efeitos: [{ som: 'whoosh', em: 'em12-0.12' }, { som: 'pop', em: 'monoxido' }, { som: 'estalo', em: 'sangue' }, { som: 'acerto', em: 'volta+0.2' }],
        desenhar: quadro(c => {
          const sai = c.ate('sangue-0.2', 'volta+0.3');
          k.tunel(c.t, { cor: '#c63a44', fim: '#5c0f1a', vel: 0.9, aneis: 0.7, x: CX + 60 * Math.sin(c.t), y: 760, foco: 5 * c.ramp('monoxido-0.2', 0.3) });
          k.sangue(c.t, { n: 44, vel: 0.34, x: CX, y: 780, carona: (x, y, r, i) => { if (i % 2 && k.hash(i + 2) > sai) k.molecula('CO', x + r * 0.5, y - r * 0.4, r * 0.24, { rot: i }); } });
          const L = c.pulo('monoxido-0.15', 0.35);
          k.lente(CX, 860, 316 * L, () => {
            k.tecido(c.t, { cor: '#8a1c2a' });

            S.circ(0, 0, 420, { cor: S.degradeRadial(0, 0, 420, ['#7c1624', '#3a0812']) });
            k.hemacia(0, 20 + 6 * Math.sin(c.t * 3), 236, { rot: 0.15 * Math.sin(c.t) });
            for (let i = 0; i < 4; i++) {
              const a = [2.6, 0.5, 4.1, 5.4][i], s = k.ease(k.clamp(sai * 1.7 - i * 0.2)), d = 150 + 330 * s;
              if (s < 1) k.molecula('CO', Math.cos(a) * d, 10 + Math.sin(a) * d * 0.9, 36, { rot: a + c.t * s * 4, alfa: 1 - s * 0.4 });
              const o = k.ease(k.clamp(sai * 1.7 - 0.45 - i * 0.2));
              if (o > 0) k.molecula('O2', Math.cos(a + 0.35) * (470 - 325 * o), 10 + Math.sin(a + 0.35) * (470 - 325 * o) * 0.9, 34, { rot: a });
            }
          });
        }),
      },
      {
        id: 'circula',
        de: 'entre-0.1',
        titulo: { texto: 'SANGUE CIRCULA MELHOR', de: 'circula-0.3', cor: COR.verde },
        aviso: { texto: 'DESENHO ESQUEMÁTICO', de: 'duas' },
        efeitos: [{ som: 'whoosh', em: 'entre-0.1' }, { som: 'agua', em: 'circula', dur: 0.7 }],
        desenhar: quadro(c => {
          const m = k.ease(c.ate('circula-0.4', 'circula+0.4'));
          k.tecido(c.t, { cor: '#c44a55', tipo: 'bolhas', foco: 4, escuro: 0.25 });
          k.camera(CX, 880, 0.98 + 0.08 * c.p, () => k.vaso(c.t, { y: 880, abertura: 0.42 + 0.4 * m, vel: 0.28 + 0.12 * m }), { py: 880, rot: -0.1 });
        }),
      },
      {
        id: 'pulmao',
        de: 'pulmao-0.15',
        titulo: { texto: 'MAIS AR NO PULMÃO', de: 'pulmao', cor: COR.ar },
        efeitos: [{ som: 'chiado', em: 'pulmao', dur: 0.9 }],
        desenhar: quadro(c => {
          k.estudio('#0b2a3d', { claro: 0.34 });
          k.camera(CX, 900, 0.98 + 0.08 * c.p, () => k.pulmoes(c.t, { y: 950, ar: 0.5 - 0.5 * Math.cos(c.tl * 3.4), fluxo: 1.4 }), { py: 900 });
        }),
      },
      {
        id: 'ano',
        de: 'eem-0.1',
        efeitos: [{ som: 'whoosh', em: 'eem-0.1' }, { som: 'passo', em: 'ano' }, { som: 'passo', em: 'ano+0.35' }],
        desenhar: quadro(c => {
          k.estudio('#17324a', { claro: 0.42 });
          const a = c.tl * 5.2, passo = s => [Math.cos(a + s) * 130 + 20, 330 - Math.max(0, Math.sin(a + s)) * 120 - Math.cos(a + s) * 40];
          // escada que desce enquanto a pessoa sobe
          const d = (c.tl * 250) % 180;
          for (let i = -2; i < 9; i++) { const x = i * 180 - d, y = 1552 - (i * 180 - d) * 0.5 - (d ? 0 : 0); S.ret(x, y - 90, 190, 1200, { cor: i % 2 ? '#2b4b66' : '#2b4b66' }); S.ret(x, y - 90, 196, 20, { cor: '#7fb2d0' }); }
          k.figura(c.t, { x: 470, y: 950 + 10 * Math.sin(a * 2), esc: 1, rot: 0.08, bpm: 90, peP: passo(0), peF: passo(Math.PI), maoP: [60 + 120 * Math.cos(a + Math.PI), -120], maoF: [60 + 120 * Math.cos(a), -130] });
        }),
      },
      {
        id: 'metade',
        de: 'risco-0.12',
        titulos: [
          { texto: 'RISCO DE DOENÇA DO CORAÇÃO', de: 'risco', ate: 'coracao2-0.1', cor: '#ffffff' },
          { texto: 'QUEM PAROU DE FUMAR', de: 'coracao2+0.2', ate: 'metade-0.35', cor: COR.verde },
          { texto: 'CERCA DE METADE DO RISCO', de: 'metade', cor: COR.verde },
        ],
        aviso: { texto: 'FONTE: OMS, 2020. INFORMAÇÃO GERAL', de: 'risco' },
        efeitos: [{ som: 'whoosh', em: 'risco-0.12' }, { som: 'whoosh', em: 'coracao2-0.1' }, { som: 'tremor', em: 'coracao2+0.4', dur: 0.4 }, { som: 'impacto', em: 'metade' }],
        desenhar: quadro(c => {
          // barras → perto do coração de quem parou → de volta às barras, agora com a diferença
          const z = k.ease(c.ate('coracao2-0.1', 'coracao2+0.35')) * (1 - k.ease(c.ate('metade-0.45', 'metade'))),
            m = k.ease(c.ate('metade-0.05', 'metade+0.5')), fora = 1 - k.clamp(z * 4);
          k.tecido(c.t, { cor: '#a83344', foco: 9, escuro: 0.5 - 0.15 * z });
          S.grupo({ alfa: fora }, () => k.coracao(c.t, { x: 300 - 500 * z, y: 750, esc: 0.5, bpm: 104 }));
          k.coracao(c.t, { x: k.lerp(740, CX - 14, z), y: k.lerp(750, 868, z), esc: k.lerp(0.5, 0.86, z), bpm: 66, aceso: Math.max(z, m), corAceso: COR.verde });
          if (fora > 0) S.grupo({ alfa: fora }, () => {
            k.medidor(110, 1040, 820, c.ate('risco', 'risco+0.5'), 'QUEM FUMA', { cor: '#e0303c' });
            k.medidor(110, 1174, 820, 0.5 * m, 'QUEM PAROU HÁ 1 ANO', { cor: COR.verde });
          });
          if (m > 0) k.seta(740, 1205 + 4 * Math.sin(c.t * 6), -1, { esc: 0.01 + 0.36 * k.clamp(m) });
        }),
      },
    ],
  };
};
