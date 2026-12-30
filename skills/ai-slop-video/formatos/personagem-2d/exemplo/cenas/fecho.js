/* 7. Cobra a resposta, ninguém sabe, tapa na testa, e recomeça. O último quadro é o primeiro da abertura. */
module.exports = (k, p, motor) => {
  const T = require('./_turma.js')(k, p);
  return {
    titulo: { texto: 'Por que a *abelha*\ndança?', cor: p.COR.rosa, de: 'fecho+0.5' }, entra: 'corte',
    efeitos: [{ som: 'erro', em: 'fecho+0.9', g: 0.75 }, { som: 'mola', em: 'fecho+1.32', g: 0.26 }, { som: 'tremor', em: 'fecho+1.5', dur: 1.1, g: 0.75 }],
    desenhar(c) {
      const t = c.desde('fecho'), forca = c.ramp('fecho+1.5', 0.3), tapa = t - 0.94;
      /* cobra uma irmã, cobra a outra, tapa, bufa, toma impulso para trás e tomba para os 40° */
      const [ang, am, dx, dy] = c.kf([['fecho', 0, 0.14, 0, 0], ['fecho+0.12', -0.02, -0.07, 0, -10], ['fecho+0.28', -0.15, 0.02, -26, 0], ['fecho+0.46', -0.13, 0, -24, 0], ['fecho+0.62', 0.15, 0.02, 26, 0], ['fecho+0.78', 0.12, 0, 22, 0],
        ['fecho+0.94', -0.04, 0.14, 0, 0], ['fecho+1.06', 0.01, 0.04, 0, 0], ['fecho+1.18', 0, -0.05, 0, -6], ['fecho+1.38', -0.22, 0.17, -20, 0], ['fecho+1.56', p.ANG + 0.13, -0.11, 14, -26], ['fecho+1.72', p.ANG - 0.04, 0.05, 0, 0], ['fecho+1.9', p.ANG, 0, 0, 0]]);
      k.camera({ x: 540, y: 960, zoom: 1.05 - 0.05 * k.ease(k.clamp(c.p * 1.03)), treme: Math.max(0.15 * forca, tapa >= 0 ? 0.22 * Math.exp(-11 * tapa) : 0), t: c.t - c.D }, () => {
        p.favo.fundo(c.t - c.D);
        if (tapa >= 0 && tapa < 0.34) k.estalo(540, 830, tapa / 0.34, { cor: '#ffffff', r: 400, n: 16 });
        const q = T.quadril(dx, dy, ang);
        p.ondas(...q, c.t, forca);
        T.riscos(c.t, q, forca, ang);
        T.migalhas(c.t, q, c.em('fecho+1.55'));
        T.jurema(c, [['fecho-1', 'solto', 'duvida'], ['fecho', 'cintura', 'duvida'], ['fecho+0.8', 'mao-na-cara', 'pasmo'], ['fecho+1.5', 'cintura', 'bravo']], { dx, dy, ang, am, forca });
        for (const l of [-1, 1]) T.bufa(540 + l * 235, 780, l, (t - 1.08) / 0.5);
        /* irmãs: cada uma responde quando é cobrada; as duas pulam no tapa e na primeira onda */
        T.irma(c, 0, [['fecho-1', 'solto', 'duvida'], ['fecho+0.05', 'da-de-ombros', 'duvida'], ['fecho+1.7', 'encolhe', 'espanto']],
          { saltos: [[0.34, 0.22, 26], [0.99, 0.22, 40], [1.74, 0.26, 56]], rot: 0.12 * T.mola(t - 0.3, 1.6, 2.6) * (1 - k.lin(t, 1.7, 2)), dx: s => -20 * k.win(s, 1.74, 2.3, 0.2), treme: forca });
        T.irma(c, 1, [['fecho-1', 'solto', 'feliz'], ['fecho', 'pensa', 'duvida'], ['fecho+1.7', 'fala', 'duvida']],
          { saltos: [[0.66, 0.22, 26], [1.03, 0.22, 40], [1.82, 0.26, 56]], rot: -0.12 * T.mola(t - 0.62, 1.6, 2.6) * (1 - k.lin(t, 1.7, 2)), dx: s => 20 * k.win(s, 1.82, 2.38, 0.2), treme: forca });
      });
      p.favo.frente(c.t - c.D);
    },
  };
};
