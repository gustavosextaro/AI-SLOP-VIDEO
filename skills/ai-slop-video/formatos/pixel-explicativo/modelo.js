/* PONTO DE PARTIDA do formato pixel explicativo. Funciona com qualquer roteiro, mas é só um esqueleto:
   reescreva cenário, objeto e corte para o SEU tema. Veja exemplo/cena.js para o nível de acabamento esperado.
   Troque as porcentagens (20%, 70%) por marcos ligados às palavras da narração. */
module.exports = (k, motor) => {
  if (motor.fala !== 'narrado') return conto(k); // modo sem-fala: outro esqueleto, no fim do arquivo
  const { S, clamp, lerp, hash, TEAL, OURO, TINTA, K, NT } = k;
  // cenário externo, desenhado uma vez numa tela maior que o quadro (sobra para a câmera andar)
  const FORA = k.tela(440, 640, () => {
    k.ceu(440, 640);
    k.nuvem(120, 118, 46);
    k.nuvem(300, 92, 58);
    k.nuvem(390, 170, 50);
    k.rect(0, 262, 440, 24, '#1f5a50');
    for (let i = 0; i < 13; i++)
      k.folhagem(
        i * 36,
        262 - hash(i) * 14,
        27,
        26,
        240,
        ['#1f5a50', '#2a6e58', '#3a8560', '#559c66', '#a4cf62'],
        i * 77 + 1,
      );
    k.grama(282, 440, 640);
  });
  // o objeto do tema: troque a conta por outra silhueta (ver k.forma em referencias/desenho-pixel.md)
  const tema = (cx, cy, R, t) =>
    k.forma(
      cx - R,
      cy - R,
      cx + R,
      cy + R,
      (x, y) => {
        const u = (x - cx) / R,
          v = (y - cy) / R,
          q = u * u + v * v;
        return q > 1 ? null : 0.3 - u * 0.35 - v * 0.42 + Math.sqrt(1 - q) * 0.5 + (NT(u * 20, v * 20) - 0.5) * 0.14;
      },
      ['#4a1f4f', '#7a2f66', '#b2487a', '#e0708a', '#f7a48f', '#ffd9b0'],
    );
  return {
    // marcos: { agua: 'água', casca2: 'casca#2', fimDaFrase: 'espuma:fim' },
    marcos: {},
    destaques: [], // palavras que ficam douradas na legenda
    capa: { em: '10%', linhas: ['TÍTULO CURTO', 'DO TEMA'] },
    cenas: [
      {
        id: 'fora',
        titulo: { texto: 'PERGUNTA?', icone: 'pergunta', de: 0.2 },
        efeitos: [
          { som: 'pop', em: 0.2 },
          { som: 'whoosh', em: '24%', dur: 0.8 },
        ],
        desenhar(c) {
          const m = c.ate('12%', '25%') ** 2,
            cam = { x: 220 + 14 * Math.sin(c.t * 0.7), y: 300, z: 1 + 0.02 * c.t + m * 4, sx: 135, sy: 216 };
          k.mundo(FORA, cam);
          tema(135, 216 + 3 * Math.sin(c.t * 2), 52 + 120 * m, c.t);
          k.riscos(k.win(c.t, c.em('16%'), c.em('26%'), 0.4));
        },
      },
      {
        id: 'dentro',
        de: '25%',
        titulo: { texto: 'POR DENTRO', icone: 'lupa' },
        aviso: 'escala', // escreve ESQUEMA FORA DE ESCALA abaixo do título
        rotulos: [{ texto: 'PARTE', de: '35%', ate: '55%', x: 190, y: 322, alvo: [168, 232] }],
        efeitos: [{ som: 'pop', em: '35%' }],
        desenhar(c) {
          // tecido de células pintado pixel a pixel; m.d é a distância até a parede da célula
          const z = 1 + 0.25 * c.p,
            ox = c.t * 5;
          for (let y = 0; y < 480; y++)
            for (let x = 0; x < 270; x++) {
              const m = k.celula((x - 135) / z + 500 + ox, (y - 216) / z + 500, 34, 30, 3),
                l = 0.6 - (m.x * 0.5 + m.y * 0.8) / 34;
              S.buf[y * 270 + x] = K(
                m.d < 1.2
                  ? '#4a1f4f'
                  : m.d < 2.4
                    ? '#8a3a6a'
                    : Math.hypot(m.x, m.y) < 5
                      ? '#5a2a7a'
                      : ['#b2487a', '#cf5f82', '#e88690', '#f7a99a'][Math.floor(clamp(l, 0, 0.99) * 4)],
              );
            }
          for (let i = 0; i < 9; i++) {
            const u = (c.t * 0.3 + hash(i)) % 1;
            k.blob(
              lerp(-20, 290, u),
              110 + hash(i + 9) * 210 + Math.sin(c.t * 2 + i) * 8,
              11,
              a => 1 + 0.08 * Math.sin(a * 3 + c.t * 3 + i),
              ['#0f3f73', '#1c6fb0', '#36a3dc', '#7fd6f6', '#e6fbff'],
            );
          }
        },
      },
      {
        id: 'volta',
        de: '75%',
        titulo: { texto: 'RESUMO', icone: 'certo' },
        efeitos: [{ som: 'sino', em: '78%' }],
        desenhar(c) {
          k.mundo(FORA, { x: 220 + 14 * Math.sin(c.t * 0.7), y: 300, z: 1.15 - 0.1 * c.p, sx: 135, sy: 216 });
          tema(135, 216 + 3 * Math.sin(c.t * 2), 60 * k.back(k.lin(c.tl, 0, 0.4)), c.t);
          k.impacto(c.tl - 0.2, 135, 216, 62, OURO);
        },
      },
    ],
  };
};

/* CONTO CURTO SEM FALA: três acertos → um erro → exclusão → o defeito resolve outro problema → volta ao começo.
   Aqui: três bolas rolam, o quadrado não; depois só ele consegue segurar as bolas na ladeira.
   Troque os personagens, o que é "acertar" e o problema final. As falas são opcionais: apague as linhas de roteiro.txt
   e o campo "falas" para um conto sem nenhum texto. */
function conto(k) {
  const { clamp, lerp, lin, ramp, back, TINTA } = k,
    X = [40, 98, 156, 214],
    CHAO = 300,
    PAL = [
      ['#8f2745', '#d9486a', '#ff7f97', '#ffc2cb'],
      ['#96560f', '#e0922a', '#ffc34f', '#ffeaad'],
      ['#0f5f58', '#27a087', '#5fd0a5', '#c4f5da'],
      ['#43307f', '#7253c4', '#a184ee', '#dccfff'],
    ];
  /* i de 0 a 2: bola. 3: quadrado. y é a base */
  function bicho(i, x, y, humor, t, { r = 19, amassa = 0, olha = 0 } = {}) {
    const w = r * (1 + amassa), h = r * (1 - amassa), cy = y - h;
    if (i < 3) k.blob(x, cy, r, null, [TINTA, ...PAL[i]], { sx: w / r, sy: h / r, ol: 1.5 });
    else
      k.forma(x - w, cy - h, x + w, cy + h, (a, b) => {
        const u = (a + 0.5 - x) / w, v = (b + 0.5 - cy) / h;
        return u ** 8 + v ** 8 > 1 ? null : clamp(0.56 - u * 0.24 - v * 0.32, 0, 0.99);
      }, PAL[3], { contorno: TINTA, larg: 1 });
    k.rosto(x, cy, humor, t, { olha, face: PAL[i][1] });
  }
  const fundo = ladeira =>
    k.tela(270, 480, () => {
      k.ceu(270, 480, ['#8fa9e0', '#a9c0ea', '#c4d6f2', '#dde8f4', '#f3eee6', '#ffe9cf'], 46);
      k.nuvem(60, 120, 34, '#ffffff', '#dbe6f6');
      k.nuvem(210, 90, 42, '#ffffff', '#dbe6f6');
      for (let i = 0; i < 8; i++) k.folhagem(i * 40, 296, 32, 34, 260, ['#3f7f78', '#4f988a', '#68b096', '#8ac8a4', '#b2e0b4'], i * 31 + 3);
      k.grama(CHAO, 270, 480, ['#57a865', '#62b26a', '#6cbb6e', '#79c575']);
      if (ladeira) {
        k.poly([[-2, 206], [272, 326], [272, 354], [-2, 354]], TINTA);
        k.poly([[-2, 209], [270, 328], [270, 352], [-2, 352]], '#c98a5a');
        k.poly([[-2, 209], [270, 328], [270, 334], [-2, 215]], '#f0c38a');
      }
    });
  const PLANO = fundo(false), RAMPA = fundo(true), yRampa = x => 209 + (119 * (x + 2)) / 272;
  const N = ['um', 'dois', 'tres', 'erro'];
  return {
    tempo: { duracao: 15, partes: [['um', 1.2], ['dois', 1.1], ['tres', 1.1], ['erro', 1.8], ['sai', 1.5], ['perigo', 2.2], ['segura', 2.4], ['festa', 3.7]] },
    falas: { pergunta: { em: 'um+0.1', ate: 'tres' }, conclusao: 'festa+0.3' },
    capa: { em: 'festa:35%', linhas: ['O QUADRADO', 'NÃO ROLA'] },
    efeitos: [
      ...[0, 1, 2].map(i => ({ som: 'pop', em: N[i] + ':60%', f: k.nota(i * 2, 520), g: 1.5 })),
      { som: 'impacto', em: 'erro:35%', g: 0.6 },
      { som: 'erro', em: 'erro:45%' },
      { som: 'queda', em: 'sai:10%', dur: 0.6 },
      { som: 'subida', em: 'perigo', dur: 1.6, g: 0.8 },
      { som: 'impacto', em: 'segura:22%' },
      { som: 'acerto', em: 'segura:50%' },
      ...[0, 1, 2, 3].map(i => ({ som: 'sino', em: `festa+${(0.1 + i * 0.16).toFixed(2)}`, f: k.nota(i * 2, 523), g: 0.8 })),
    ],
    cenas: [
      {
        id: 'fila',
        ate: 'perigo',
        desenhar(c) {
          const t = c.t, T = k.passo(t, 15), cam = { x: 135, y: 240, sx: 135, sy: 240 }, errou = c.em('erro:45%');
          k.mundo(PLANO, cam);
          for (let i = 0; i < 4; i++) {
            const a = c.em(N[i]), ok = i < 3 ? c.em(N[i] + ':60%') : errou, feito = t >= ok, q = k.saltos(lin(t, a, ok), X[i], X[i], 1, i < 3 ? 46 : 12);
            let x = q.x, y = q.y, amassa = q.amassa, humor = feito ? (i < 3 ? 'rindo' : 'triste') : 'feliz';
            if (i < 3 && t > errou) humor = 'espanto';
            if (i === 3) { const s = k.saltos(lin(t, c.em('sai:15%'), c.em('sai') + 1.4), X[3], 320, 4, 12); x = s.x; y += s.y; amassa += s.amassa; }
            bicho(i, x, CHAO + 22 + y, humor, T, { amassa, olha: i < 3 && t > errou ? 1 : 0 });
            k.selo(X[i], CHAO + 42, feito ? i < 3 : null, t - ok, 8);
          }
        },
      },
      {
        id: 'ladeira',
        de: 'perigo',
        entrada: 'corte',
        desenhar(c) {
          const t = c.t, T = k.passo(t, 15), chega = lin(t, c.em('segura'), c.em('segura:22%')), parou = t >= c.em('segura:22%'), festa = ramp(t, c.em('segura:50%'), c.em('festa'));
          k.mundo(RAMPA, { x: 135, y: 240, sx: 135, sy: 240 });
          const fimX = 204, rola = lin(t, c.em('perigo'), c.em('segura:22%')) ** 1.6;
          for (let i = 0; i < 3; i++) {
            const alvo = fimX - 38 * (3 - i) + 2, x = lerp(alvo - 120, alvo, rola), pula = festa * 6 * Math.abs(Math.sin(t * 7 + i));
            bicho(i, x, yRampa(x) - pula, parou ? (festa > 0.2 ? 'rindo' : 'espanto') : 'espanto', T, { olha: parou ? 0 : 1 });
          }
          if (chega > 0) bicho(3, fimX, lerp(-20, yRampa(fimX) + 4, chega ** 2), festa > 0.2 ? 'rindo' : parou ? 'apertado' : 'bravo', T, { r: 21, amassa: parou ? 0.25 * Math.exp(-(t - c.em('segura:22%')) * 9) : 0 });
          k.impacto(t - c.em('segura:22%'), fimX, yRampa(fimX) - 16, 24, '#ffd35a');
          if (festa > 0) k.selo(fimX, yRampa(fimX) - 70, true, t - c.em('segura:50%'), 13);
          k.simbolos(t - c.em('segura:55%'), 150, 230, 'coracao', { n: 9, larg: 170, alt: 90, dur: 2.6 });
        },
      },
    ],
  };
}
