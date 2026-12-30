/* No favo: as mesmas retas, nos mesmos pixels. A Jurema percorre a rosa rebolando: a direção da dança é a direção da flor. */
module.exports = (k, p) => {
  const R = require('./rumo.js')(k, p), ESC = 0.56, COMP = 330;
  /* o meio do corpo começa adiante do ponto de partida, para o bumbum sair dele e os pés ficarem acima da legenda */
  const INI = [p.P[0] + p.D[0] * 104, p.P[1] + p.D[1] * 104], ESPERA = { x: 250, y: 1000 };
  const T0 = 0.82; // começo do rebolado: até aqui ninguém cobre as retas
  const fase = s => { if (s < T0) return { n: 0, v: 0 }; if (s < 1.6) return { n: 0, v: (0.6 * (s - T0)) / (1.6 - T0) }; const u = (s - 0.4) / 2; return { n: Math.min(1, Math.floor(u)), v: u >= 2 ? 0.9999 : u % 1 }; };
  const lado = n => (n % 2 ? -1 : 1);
  /* a volta de baixo não pode pisar na legenda: sobe o corpo só o que for preciso, conforme a inclinação */
  const oito = (v, l) => { const o = p.oito(v, l, COMP, INI); o.y = Math.min(o.y, 1238 - 174 * Math.abs(Math.cos(o.ang)) - 45 * Math.abs(Math.sin(o.ang))); return o; };
  const lugar = s => {
    const f = fase(s), o = oito(f.v, lado(f.n));
    if (s >= T0) return { ...o, esc: ESC, ...f };
    const q = k.ramp(s, 0.5, T0), pulo = Math.sin(Math.PI * q);
    return { x: k.lerp(ESPERA.x, o.x, q), y: k.lerp(ESPERA.y, o.y, q) - 40 * pulo, ang: p.ANG * q, esc: k.lerp(0.62, ESC, q), forca: 0, ...f };
  };
  /* caminho das voltas, pontilhado: é ele que fecha o oito */
  const VOLTA = [0, 1].map(n => Array.from({ length: 41 }, (_, i) => { const o = oito(0.6 + (0.3999 * i) / 40, lado(n)); return [o.x, o.y]; }));
  const volta = (n, u, alfa) => u > 0 && k.grupo({ alfa }, () => k.linha(VOLTA[n], { ate: u, cor: p.COR.mel, larg: 9, traco: [2, 22], suave: true }));
  const florFantasma = (x, y, t, forca) => k.grupo({ x, y, esc: 1 + 0.22 * forca, rot: 0.06 * Math.sin(t * 2) }, () => {
    k.grupo({ alfa: 0.16 + 0.75 * forca }, () => k.circ(0, 0, 44, { cor: p.COR.rosa }));
    for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5 - Math.PI / 2, L = []; for (let j = -5; j <= 5; j++) { const b = a + j * 0.36; L.push([Math.cos(a) * 34 + Math.cos(b) * 25, Math.sin(a) * 34 + Math.sin(b) * 25]); } k.linha(L, { suave: true, cor: p.COR.rosa, larg: 8, traco: [13, 11] }); }
    k.circ(0, 0, 11, { cor: p.COR.rosa });
  });
  const cam = c => { const q = c.ramp('mapa+0.6', 3.2), z = 1 + 0.06 * q; return { x: 540 + 40 * q, y: 960 + 14 * q, zoom: z }; };
  const naTela = (c, x, y) => { const m = cam(c); return [540 + (x - m.x) * m.zoom, 960 + (y - m.y) * m.zoom]; };

  return {
    titulo: { texto: 'É um *mapa*!', cor: p.COR.rosa }, entra: 'corte',
    rotulos: [{ texto: 'PARA CIMA', x: 130, y: 600, alvo: c => naTela(c, 478, 556), cor: '#a86f00', de: 'mapa+1.7', ate: 'mapa+3.6' }],
    efeitos: [{ som: 'estalo', em: 'mapa', g: 0.75 }, { som: 'tremor', em: 'mapa+0.8', dur: 0.8, g: 0.38 }, { som: 'tremor', em: 'mapa+2.4', dur: 1.2, g: 0.38 }],
    desenhar(c) {
      const s = c.desde('mapa'), J = lugar(s), reb = J.forca && s >= T0 ? 1 : 0, corrido = s < T0 ? 0 : k.clamp(J.v / 0.6) * COMP;
      const cor = 1 - k.clamp(s / 0.45), flash = cor * cor;
      /* a cada reta dançada, a flor do fim da linha acende */
      const chega = Math.max(s >= 1.55 ? c.batida('mapa+1.55', 3) : 0, s >= 3.55 ? c.batida('mapa+3.55', 3) : 0), cima = s >= 1.95 ? c.batida('mapa+1.95', 2.4) : 0;
      k.camera(cam(c), () => {
        p.favo.fundo(c.t);
        /* sombra atrás do desenho, para as retas mandarem no favo */
        k.circ(660, 860, 520, { cor: k.degradeRadial(660, 860, 520, ['#061a24b0', '#061a2400']) });
        R.fatia(1, 0.2 + 0.5 * flash + 0.12 * reb);
        R.halo([p.P, R.FIM_SOL], p.COR.sol, 0.35 + 0.9 * cima); R.halo([p.P, R.FIM_FLOR], p.COR.rosa, 0.4 + 0.6 * reb);
        k.grupo({ x: 540, y: 520, esc: 1 + 0.16 * cima }, () => p.solFantasma(0, 0, 74, c.t));
        p.retaSol(); p.retaFlor(); p.arco();
        florFantasma(900, 712, c.t, chega);
        R.corre(p.P, R.FIM_SOL, c.lin('mapa+1.7', 0.4));

        /* clique da emenda: o desenho de fora fica um instante impresso em branco */
        R.clarao(flash);
        if (flash > 0.01) k.grupo({ alfa: 0.8 * flash }, () => { k.circ(540, 520, 74, { cor: '#ffffff' }); for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5 - Math.PI / 2; k.circ(900 + 34 * Math.cos(a), 712 + 34 * Math.sin(a), 27, { cor: '#ffffff' }); } k.circ(900, 712, 26, { cor: '#ffffff' }); });
        k.estalo(p.P[0], p.P[1], k.clamp(0.12 + s / 0.45), { cor: '#ffffff', r: 190, n: 12 });

        /* o oito: rastro aceso da reta e pontilhado das voltas */
        volta(0, J.n ? 1 : k.ease(k.clamp((J.v - 0.6) / 0.4)), J.n ? 0.6 : 0.95);
        volta(1, J.n ? k.ease(k.clamp((J.v - 0.6) / 0.4)) : 0, 0.95);
        if (J.n) k.grupo({ alfa: 0.45 }, () => p.rastro(p.P, COMP + 52));
        if (corrido > 0) { const z = corrido + 52, L = [p.P, [p.P[0] + p.D[0] * z, p.P[1] + p.D[1] * z]]; R.halo(L, p.COR.mel, 1, 40); k.linha(L, { cor: p.COR.melEscuro, larg: 48 }); p.rastro(p.P, z, '#ffc873'); }

        /* irmãs que chegam pelos cantos e seguem a dança com os olhos */
        [[0, 172, 0.9, -1, 0.4], [1, 346, 1.15, -1, 0.34], [1, 962, 1.0, 1, 0.38]].forEach(([i, x, de, l, esc], n) => {
          const q = c.ramp('mapa+' + de, 0.45); if (q <= 0) return;
          const X = x + l * (1 - q) * (l < 0 ? x + 110 : 250), Y = 1236 - 26 * Math.abs(Math.sin(q * Math.PI * 2)) * (1 - q * 0.4), dx = J.x - X, dy = J.y - (Y - 300 * esc), d = Math.hypot(dx, dy) || 1, olhar = [dx / d, dy / d];
          p.irmas[i].atua(c, [['mapa', 'solto', n === 1 ? 'espanto' : 'duvida', { olhar }], ['mapa+' + (2.1 + n * 0.15), n === 1 ? 'encolhe' : 'pensa', n === 1 ? 'espanto' : 'duvida', { olhar }], ['mapa+' + (3.3 + n * 0.18), n === 1 ? 'comemora' : 'mostra', 'encanto', { olhar }]],
            { x: X + (reb && q >= 1 ? 2.5 * Math.sin(c.t * 2 * Math.PI * 7 + n) : 0), y: Y, esc });
        });

        p.jurema(c, [['mapa', 'joia', 'sorriso'], ['mapa+0.4', 'cintura', 'bravo'], ['mapa+2.2', 'segura', 'deboche'], ['mapa+3.4', 'cintura', 'deboche']], J);

        /* arquinhos de vaivém dos dois lados do bumbum */
        if (reb) { const w = Math.sin(c.t * 2 * Math.PI * 7), bx = J.x - p.D[0] * 92, by = J.y - p.D[1] * 92;
          [-1, 1].forEach(l => [0, 1].forEach(i => k.grupo({ x: bx, y: by, rot: p.ANG, alfa: k.clamp(0.55 + 0.45 * l * w) * (i ? 0.7 : 1) }, () => {
            const r = 92 + 30 * i, a = 0.42 - 0.06 * i; k.linha([-1, -0.5, 0, 0.5, 1].map(q => [l * r * Math.cos(q * a), r * Math.sin(q * a) + 8]), { suave: true, cor: '#fff1cf', larg: 9 - 2 * i }); }))); }
      });
      p.favo.frente(c.t);
    },
  };
};
