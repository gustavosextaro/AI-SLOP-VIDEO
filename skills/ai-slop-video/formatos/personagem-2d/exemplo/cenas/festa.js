/* 2. As irmãs fazem a festa; no "Eu estou trabalhando!" tudo para no ar (irmãs e confete), segura, e despenca. */
module.exports = (k, p, motor) => {
  const T = require('./_turma.js')(k, p), PARA = 1.3, CAI = 1.66;
  /* confete: lugar em que congela, giro e cor. Dali a conta anda para trás (subida) e para a frente (queda) */
  const F = [[92, 700], [205, 830], [262, 610], [330, 745], [170, 560], [420, 560], [668, 545], [760, 660], [838, 800], [905, 600], [990, 730], [820, 510], [300, 900], [772, 905]]
    .map(([x, y], i) => ({ x, y, e: x < 540, r: 14 + 7 * k.hash(i + 5), g: 3 + 6 * k.hash(i), cor: [p.COR.mel, '#fff1cf', '#8fdcec', p.COR.mel][i % 4], nasce: 0.12 + 0.6 * k.hash(i + 11) }));
  const chuva = t => F.forEach((f, i) => {
    if (t < f.nasce) return;
    /* solta da mão da irmã: em PARA está em (x, y); a gravidade fecha a conta da subida */
    const u = Math.min(t, PARA) - f.nasce, D = PARA - f.nasce, x0 = f.e ? 165 : 915, y0 = 1010, G = 1500;
    const vy = (f.y - y0 - 0.5 * G * D * D) / D;
    let x = x0 + (f.x - x0) * (1 - Math.pow(1 - u / D, 1.6)) + 14 * Math.sin(u * 9 + i) * k.lin(u, 0, 0.3) * (1 - u / D), y = y0 + vy * u + 0.5 * G * u * u, a = i + f.g * u;
    const q = t - CAI - 0.012 * (i % 5), chao = 1232 - f.r * 0.4, tq = Math.sqrt((2 * (chao - f.y)) / 5200);
    if (q > 0) { y = f.y + 2600 * q * q; a += 5 * q; if (q > tq) { const v = (q - tq) / 0.22; y = chao - (v < 1 ? 130 * v * (1 - v) : 0) * (0.6 + 0.6 * k.hash(i)); x += 26 * k.clamp(v) * (k.hash(i + 70) - 0.5) * 2; a = i + f.g * D + 5 * tq + 2 * k.clamp(v); } }
    const parado = t > PARA && q < 0;
    k.grupo({ x: x + (parado ? 1.5 * Math.sin(t * 60 + i) : 0), y, rot: a, esc: [1, q > tq ? 0.5 : 0.45 + 0.55 * Math.abs(Math.cos(a * 1.7))] }, () => T.hex(f.r + 4, '#ffffff') || T.hex(f.r, f.cor));
  });
  return {
    entra: 'corte',
    efeitos: [{ som: 'subida', em: 'festa', dur: 1.1, g: 0.38 }, { som: 'queda', em: 'festa+1.3', g: 0.75 }, { som: 'impacto', em: 'festa+1.92', g: 0.26 }],
    desenhar(c) {
      const t = c.desde('festa'), b = t - PARA, s = 0.045 * Math.sin(T.PI2 * t / 0.8);
      const [a0, am0, dy0] = c.kf([['festa', p.ANG, 0, 0], ['festa+0.08', p.ANG + 0.1, 0.1, 6], ['festa+0.24', -0.1, -0.1, -34], ['festa+0.36', 0.03, 0.17, 0], ['festa+0.5', 0, -0.04, 0], ['festa+0.62', 0, 0, 0],
        ['festa+1.08', 0, 0, 0], ['festa+1.26', 0, 0.2, 0], ['festa+1.36', 0, -0.15, -26], ['festa+1.5', 0, 0.06, 0], ['festa+1.64', 0, 0, 0],
        ['festa+1.98', 0, 0, 0], ['festa+2.12', -0.13, 0.13, 0], ['festa+2.28', 0.2, -0.09, -34], ['festa+2.42', 0.13, 0.02, -24], ['festa+2.8', 0.15, 0, -30]]);
      const raiva = b > 0 ? k.lin(t, 1.4, 1.5) * (1 - k.lin(t, 1.85, 2)) : 0;
      const J = { ang: a0 + s * k.win(t, 0.6, 1.1, 0.12), am: am0 + 0.05 * T.mola(t - 0.72, 4, 7), dy: dy0 + 6 * Math.sin(T.PI2 * 1.6 * (t - 2.4)) * k.ramp(t, 2.4, 2.6), dx: 4 * raiva * Math.sin(T.PI2 * 13 * t) };
      const [zoom] = c.kf([['festa', 1], ['festa+' + PARA, 1.03]]);
      k.camera({ x: 540, y: 960, zoom: b < 0 ? zoom : 1 + 0.11 * (1 - k.ease(k.clamp(b / 0.4))), treme: Math.max(b >= 0 ? 0.3 * Math.exp(-10 * b) : 0, t > 1.95 ? 0.22 * Math.exp(-11 * (t - 1.95)) : 0), t: c.t }, () => {
        p.favo.fundo(c.t);
        /* riscos do grito, atrás dela */
        if (b >= 0 && b < 0.5) k.estalo(540, 850, b / 0.5, { cor: '#ffffff', r: 420, n: 18 });
        if (t > 0.3 && t < 0.62) for (const l of [-1, 1]) T.bufa(540 + l * 60, 1216, l, (t - 0.3) / 0.32);
        T.jurema(c, [['festa-1', 'cintura', 'bravo'], ['festa', 'cintura', 'espanto'], ['festa+0.7', 'mao-na-cara', 'bravo'], ['festa+1.3', 'da-de-ombros', 'bravo'], ['festa+2.1', 'aponta', 'deboche', { alvo: [1070, 905] }]], J);
        for (const l of [-1, 1]) T.bufa(540 + l * 235, 775, l, (t - 1.5) / 0.6);
        /* irmãs: o relógio delas para no alto do pulo e volta a correr na queda */
        const rel = t < PARA ? t : t < CAI ? PARA : PARA + (t - CAI);
        const danca = 1 - k.lin(t, CAI, CAI + 0.1), baque = t > CAI + 0.17 ? 1 : 0;
        const medo = k.lin(t, 1.95, 2.05);
        chuva(t); /* atrás das irmãs, para não riscar os rostos */
        T.irma(c, 0, [['festa-1', 'solto', 'feliz'], ['festa', 'comemora', 'riso'], ['festa+1.33', 'comemora', 'espanto'], ['festa+1.7', 'encolhe', 'medo']],
          { saltos: [[0.06, 0.26, 60], [0.46, 0.26, 44], [0.82, 0.26, 60], [1.13, 0.34, 120]], tempo: rel, dx: s => 46 * k.win(s, 1.13, 1.47, 0.12), rot: danca * 0.19 * Math.sin(T.PI2 * rel / 0.76), treme: medo * 0.8, am: 0.05 * baque });
        T.irma(c, 1, [['festa-1', 'comemora', 'riso'], ['festa', 'comemora', 'feliz'], ['festa+1.36', 'comemora', 'espanto'], ['festa+1.76', 'encolhe', 'medo']],
          { saltos: [[0.2, 0.26, 44], [0.58, 0.26, 60], [0.92, 0.2, 30], [1.16, 0.32, 104]], tempo: rel, dx: s => -40 * k.win(s, 1.16, 1.48, 0.12), rot: danca * -0.19 * Math.sin(T.PI2 * (rel + 0.12) / 0.76), treme: medo * 0.8, am: 0.05 * baque });
      });
      p.favo.frente(c.t);
    },
  };
};
