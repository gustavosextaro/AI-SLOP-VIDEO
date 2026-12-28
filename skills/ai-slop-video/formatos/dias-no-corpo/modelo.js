/* Ponto de partida: funciona com qualquer roteiro narrado. Troque TEMPO (cada marca com fonte em fontes.md), os órgãos e
   os títulos. O caminho é sempre o mesmo: entra pela boca → viaja por dentro → chega ao órgão → volta para a pessoa.
   Troque as partes por marcos: cada marca de tempo cai em cima da palavra falada ("dia sete" → ['sete-0.15', 'DIA 7']). */
module.exports = (k, motor) => {
  const { S, COR, CX } = k;
  const TEMPO = [['inicio', 'MINUTO 0'], ['orgao', 'DIA 1'], ['depois', 'DIA 7']]; // datas de mentira: troque
  const quadro = fn => c => { fn(c); if (!c.capa) k.tempo(c, TEMPO); };

  return {
    tempo: { duracao: 15, partes: { entrada: 2.4, viagem: 2, orgao: 3.4, depois: 3.6 } },
    marcos: {},
    capa: { em: 'orgao:80%', linhas: ['O QUE MUDA EM', '7 DIAS'] },
    cenas: [
      {
        id: 'entrada',
        efeitos: [{ som: 'agua', em: 0.2, dur: 0.9 }],
        desenhar: quadro(c => {
          k.estudio('#0b2230', { x: 300, y: 800 });
          // o que é engolido manda na câmera
          const u = k.lerp(0.02, 0.62, k.ease(c.p)), [x, y, a] = k.caminho('gole', u);
          k.camera(k.lerp(500, 640, c.p), k.lerp(800, 1150, k.ease(c.p)), 1.02 + 0.2 * c.p, () => {
            k.perfil();
            k.esfera(x, y, 30, COR.ar, { sombra: true });
          });
        }),
      },
      {
        id: 'viagem',
        de: 'viagem',
        titulo: { texto: 'DESCENDO', cor: '#ffffff' },
        efeitos: [{ som: 'whoosh', em: 'viagem', dur: 0.8 }],
        desenhar: quadro(c => {
          k.tunel(c.t, { vel: 1.2, x: CX + 80 * Math.sin(c.t * 1.4) });
          k.esfera(CX + 40 * Math.sin(c.t * 2), 830, 60 + 170 * c.p * c.p, COR.ar, { sombra: true });
        }),
      },
      {
        id: 'orgao',
        de: 'orgao',
        titulo: { texto: 'NOME DO ÓRGÃO', de: 'orgao:55%' },
        aviso: 'escala',
        efeitos: [{ som: 'impacto', em: 'orgao' }],
        desenhar: quadro(c => {
          const z = c.capa ? 1 : k.ease(c.ate('orgao:20%', 'orgao:50%'));
          if (z < 1) {
            k.estudio(COR.noite);
            k.camera(CX + 60 * z, 860 + 180 * z, 0.98 + 1.4 * z, () => k.corpo(c.t, { y: 860, aceso: 'estomago' }));
          }
          if (z > 0.6) S.grupo({ alfa: k.ramp(z, 0.6, 0.95) }, () => {
            k.tecido(c.t, { foco: 8, escuro: 0.4 });
            k.orgao('estomago', { y: 850, esc: 1.55 + 0.06 * Math.sin(c.t * 3), aceso: 0.6 });
          });
        }),
      },
      {
        id: 'depois',
        de: 'depois',
        titulo: { texto: 'O QUE MUDOU', de: 'depois+0.2', cor: COR.verde },
        aviso: { texto: 'FONTE: NOME, ANO. INFORMAÇÃO GERAL', de: 'depois+0.2' },
        efeitos: [{ som: 'acerto', em: 'depois+0.4' }],
        desenhar: quadro(c => {
          k.estudio('#17324a', { claro: 0.42 });
          const a = c.tl * 5.4, pe = s => [130 * Math.cos(a + s), 345 - 90 * Math.max(0, Math.sin(a + s))];
          S.ret(0, 1236, 1080, 720, { cor: '#2b4b66' });
          k.figura(c.t, { esc: 0.84, y: 930 + 8 * Math.sin(a * 2), peP: pe(0), peF: pe(Math.PI), maoP: [-110 * Math.cos(a), -90], maoF: [110 * Math.cos(a), -90] });
        }),
      },
    ],
  };
};
