/* O polvo de três corações, contado por ele. A piada é a corrente de causa: ele tem três, um para quando nada, então ele anda.
   Fatos: Smithsonian Magazine, "Ten Curious Facts About Octopuses". */
module.exports = (k, motor) => {
  const D = k.estudio({ fundo: ['#0d5f9c', '#63cfd6'], chao: '#c9b184', contra: '#d8ffff' }), { G, mat } = D, { sin } = Math,
    H = k.personagem(D, require('./personagem.js'));
  const molhado = o => mat('#ffffff', { rug: 0.45, verniz: 0.6, pele: 0.6, relevo: (x, y, z) => 0.008 * D.ruido(x * 22, y * 22, z * 22), ...o });

  const CORACAO = G.organico([{ bola: [0.09, 0.07, 0], r: [0.115, 0.115, 0.08], espelha: true, une: 0.03 }, { de: [0, 0, 0], ate: [0, -0.16, 0], r: [0.11, 0.02], une: 0.08 }], { passo: 0.022 }),
    vermelho = mat('#ff3b5f', { rug: 0.25, verniz: 1, pele: 0.5 }), azul = mat('#2f7bff', { rug: 0.2, verniz: 1, pele: 0.4 }), cinza = mat('#8b93a6', { rug: 0.7 }),
    coracoes = [0, 1, 2].map(() => D.cena.malha(CORACAO, vermelho)),
    gotas = Array.from({ length: 9 }, () => D.cena.malha(G.organico([{ bola: [0, 0, 0], r: 0.05 }, { de: [0, 0.02, 0], ate: [0, 0.1, 0], r: [0.04, 0.006], une: 0.03 }], { passo: 0.016 }), azul)),
    bolhas = Array.from({ length: 18 }, () => D.cena.malha(G.esfera(18, 12), mat('#dffcff', { alfa: 0.16, rug: 0.06, semSombra: true })));
  // corais ao fundo, desfocados pela câmera
  for (const [x, z, e, cor] of [[-1.2, -1.6, 1, '#ff7f9a'], [1.25, -1.9, 1.3, '#ffb04f'], [0.1, -2.7, 1.2, '#a67be8']])
    D.cena.malha(G.organico(Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * 2, h = 0.7 + 0.5 * k.hash(i + x * 3); return { de: [a * 0.12, 0, 0], ate: [a * 0.55, h, 0.3 * (k.hash(i) - 0.5)], r: [0.09, 0.08], cor }; }), { passo: 0.05, une: 0.06 }), molhado({ verniz: 0.2 }), [x, 0, z], e);

  function desenhar(c) {
    const t = c.t, nadando = q => k.win(q, c.em('para-0.2'), c.em('anda+0.3'), 0.4), n = nadando(t), bate = Math.max(0, sin(t * 7)) ** 3, passo = c.ramp('anda', 0.3);
    H.atua(c, [
      ['inicio', 'comemora', 'feliz', { pula: 0.25 }], ['tres+0.55', 'mostra', 'encanto', { alvo: [0.8, 1.25, 0.2] }], ['azul-0.1', 'fala', 'deboche'], ['azul+0.8', 'para-tras', 'espanto', { olhar: [0.2, 0.9] }],
      ['para', 'solto', 'feliz', { outra: 1 }], ['para+1.1', 'solto', 'medo', { outra: 1, olhar: [0, 0.9] }], ['para+2.1', 'mao-na-cara', 'pasmo', { outra: 1 }],
      ['anda', 'solto', 'deboche'], ['anda+1.4', 'da-de-ombros', 'deboche'], ['anda+2.6', 'cintura', 'sorriso'],
    ], q => ({ x: 0.2 * sin(Math.max(0, q - c.em('anda')) * 1.7) * k.ramp(q, c.em('anda'), c.em('anda') + 0.3), y: nadando(q) * (0.62 + 0.05 * sin(q * 6)) + 0.03 * Math.abs(sin(q * 8)) * k.ramp(q, c.em('anda'), c.em('anda') + 0.3), vira: 0.3 * nadando(q) * sin(q * 2) }));
    // três corações batendo; na terceira frase, o do meio para
    coracoes.forEach((q, i) => {
      const a = c.pulo(`tres+${(0.5 + i * 0.28).toFixed(2)}`, 0.35), parou = i === 1 && t > c.em('para+0.8') && t < c.em('anda'), e = Math.max(0.01, a) * (1 + (parou ? 0 : 0.16 * bate));
      q.visivel = a > 0;
      q.pos = [(i - 1) * 0.46, 1.5 + (i === 1 ? 0.14 : 0) + 0.34 * n - (parou ? 0.05 : 0), 0.2];
      q.escala(e * 1.05);
      q.rot = [0, 0.25 * sin(t * 1.5 + i), parou ? 0.35 : 0];
      q.mat = parou ? cinza : t > c.em('azul+0.7') ? azul : vermelho;
    });
    gotas.forEach((g, i) => { const u = c.desde('azul+0.7') - i * 0.16, w = ((u % 0.95) + 0.95) % 0.95; g.visivel = u > 0 && t < c.em('para+0.1'); g.pos = [((i % 3) - 1) * 0.46, 1.34 - 1.4 * w * w, i % 3 === 1 ? -0.5 : 0.25]; });
    bolhas.forEach((b, i) => { const per = 2.6 + 1.6 * k.hash(i), w = ((t + 9 * k.hash(i + 7)) % per) / per; b.pos = [(k.hash(i + 20) - 0.5) * 3 + 0.06 * sin(t * 3 + i), w * 3, -1.1 - k.hash(i + 3)]; b.escala(0.02 + 0.045 * k.hash(i + 11)); });
    const corte = t < c.em('tres+0.4') ? 0 : t < c.em('azul') ? 1 : t < c.em('para') ? 2 : t < c.em('anda') ? 3 : 4, longe = [5, 7.2, 7, 8.4, 6.9][corte] - 0.35 * c.p;
    Object.assign(D.cam, { pos: [[0, 0.3, -0.3, 0.2, 0][corte], 1.15, longe], alvo: [0, [0.72, 0.92, 0.92, 1.08, 0.9][corte], 0], sy: [0.43, 0.48, 0.48, 0.5, 0.48][corte], foco: { de: longe + 1, ate: longe + 2.5, borrao: 9 } });
    D.quadro();
  }
  return {
    tempo: { duracao: 13.2, partes: [['tres', 3], ['azul', 3.2], ['para', 3.3], ['anda', 3.7]] },
    falas: { tres: 'tres+0.1', azul: 'azul+0.05', para: 'para+0.05', anda: 'anda+0.05' },
    marcos: {}, balbucio: { tom: 170 },
    destaques: ['três', 'azul', 'nado', 'para', 'andar'],
    capa: { em: 'tres+1.7', linhas: ['EU TENHO', '3 CORAÇÕES'] },
    trilha: { bpm: 114, prog: [[45, [0, 3, 7, 10]], [41, [0, 4, 7, 9]], [48, [0, 4, 7, 9]], [43, [0, 4, 7, 10]]], timbre: 'marimba' },
    cenas: [{
      id: 'polvo', desenhar,
      titulos: [{ texto: '3 CORAÇÕES', de: 'tres+0.5', ate: 'tres:fim' }, { texto: 'SANGUE AZUL', de: 'azul+0.7', ate: 'azul:fim' }, { texto: 'UM PAROU', de: 'para+0.8', ate: 'para:fim' }],
      efeitos: [...[0.5, 0.78, 1.06].map((d, i) => ({ som: 'pop', em: `tres+${d}`, f: 520 + i * 140, g: 1.5 })), { som: 'agua', em: 'azul+0.7', dur: 1.2, g: 0.8 }, { som: 'bolhas', em: 'para+0.2', dur: 0.9, g: 1.2 }, { som: 'queda', em: 'para+0.8' }, { som: 'passo', em: 'anda+0.4' }, { som: 'passo', em: 'anda+0.8' }, { som: 'passo', em: 'anda+1.2' }, { som: 'acerto', em: 'anda+1.45' }],
    }],
  };
};
