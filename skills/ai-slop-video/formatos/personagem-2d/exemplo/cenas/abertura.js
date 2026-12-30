/* 1. Jurema já rebolando. No "espaço!" ela dá um esbarrão na irmã da esquerda; a da direita entende que é festa. */
module.exports = (k, p, motor) => {
  const T = require('./_turma.js')(k, p), BATE = 1.0;
  return {
    titulo: { texto: 'Por que a *abelha*\ndança?', cor: p.COR.rosa }, entra: 'corte',
    efeitos: [{ som: 'tremor', em: 'abertura', dur: 2.6, g: 0.38 }, { som: 'impacto', em: 'abertura+' + BATE, g: 0.38 }, { som: 'mola', em: 'abertura+1.12', g: 0.3 }, { som: 'pop', em: 'abertura+1.5', g: 0.75 }],
    desenhar(c) {
      const t = c.desde('abertura'), b = t - BATE;
      /* esbarrão: recolhe para cima à direita, dispara para baixo à esquerda, volta balançando */
      const [g] = c.kf([['abertura+0.62', 0], ['abertura+0.86', -0.42], ['abertura+' + BATE, 1], ['abertura+1.09', 0.9], ['abertura+1.38', -0.12], ['abertura+1.6', 0]]);
      const dx = -92 * g, dy = 62 * g, ang = p.ANG + 0.1 * g + 0.05 * Math.sin(T.PI2 * t / 1.6) * k.ramp(t, 1.5, 2) * (1 - k.ramp(t, 2.8, 3.2));
      const am = -0.1 * Math.max(0, g) + 0.16 * Math.max(0, -g) + 0.12 * T.mola(t - 2.5, 3, 7);
      k.camera({ x: 540, y: 960, zoom: 1 + 0.06 * c.p, treme: Math.max(0.15 * (1 - k.lin(t, 0.2, 0.35)), b >= 0 ? 0.35 * Math.exp(-9 * b) : 0), t: c.t }, () => {
        p.favo.fundo(c.t);
        if (b >= 0 && b < 0.34) k.estalo(250, 1070, b / 0.34, { cor: '#ffffff', r: 330, n: 16 });
        const q = T.quadril(dx, dy, ang);
        p.ondas(...q, c.t, 1);
        T.riscos(c.t, q, 1, ang);
        T.migalhas(c.t, q);
        T.jurema(c, [['inicio', 'cintura', 'bravo'], ['abertura+1.4', 'para-tras', 'deboche'], ['abertura+2.5', 'cintura', 'bravo']], { dx, dy, ang, am, forca: 1 });
        /* irmã 0: leva o tranco, espreme na borda, volta como mola */
        const e = b >= 0 ? Math.exp(-5.5 * b) : 0;
        T.irma(c, 0, [['inicio', 'encolhe', 'espanto'], ['abertura+0.98', 'para-tras', 'pasmo', { lado: -1 }], ['abertura+1.6', 'da-de-ombros', 'duvida'], ['abertura+2.65', 'solto', 'feliz']],
          { saltos: [[0.42, 0.24, 26], [1.02, 0.3, 70], [2.05, 0.22, 20], [2.72, 0.26, 34]], dx: s => (s < 1 ? 0 : -34 * Math.exp(-5 * (s - 1)) * Math.cos(T.PI2 * 1.7 * (s - 1)) * k.lin(s, 1, 1.05)),
            rot: b >= 0 ? -0.42 * T.mola(b, 1.7, 3.6) : 0, am: -0.24 * e * Math.cos(T.PI2 * 3 * Math.max(0, b)), treme: 1 });
        /* irmã 1: recua, depois imita o rebolado no compasso dela */
        const f = k.ramp(t, 1.55, 1.8);
        T.irma(c, 1, [['inicio', 'fala', 'duvida'], ['abertura+1.05', 'encolhe', 'espanto'], ['abertura+1.5', 'comemora', 'riso']],
          { saltos: [[0.6, 0.24, 26], [1.1, 0.24, 34], [1.62, 0.26, 46], [2.02, 0.26, 26], [2.42, 0.26, 38], [2.82, 0.26, 24]], dx: s => 12 * k.lin(s, 1.5, 1.7) * (1 - k.lin(s, 3, 3.2)), rot: 0.14 * f * Math.sin(T.PI2 * (t - 1.55) / 0.8), treme: 1 - f });
      });
      p.favo.frente(c.t);
    },
  };
};
