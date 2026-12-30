/* Parte "distancia": quanto mais ela rebola, mais longe a flor vai parar no cartão.
   Tudo sai de um número só, s = segundos de rebolado: lugar dela, rastro, favos de mel, flor, árvores e abelhinha. */
module.exports = (k, p) => {
  const X0 = 150, KM = 230, INI = [268, 860], PASSO = 88, ESC = 0.61, CARTAO = [66, 1040, 908, 200];
  const CANSADA = { abre: 0.45, torto: 0.3, pena: 0.9, fecha: 0.4, sobe: [0.2, 0.5], animo: -0.6 };
  const TONTA = { abre: 0.35, torto: 0.8, fecha: 0.3, sobe: [0.8, -0.3], pena: 0.4, animo: -0.4 };
  const hex = (x, y, r) => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 6 + (i * Math.PI) / 3; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });

  /* a própria Jurema, pequena e de lado, voando para a direita (vira = -1 na volta) */
  const abelhinha = (x, y, t, vira = 1) => k.grupo({ x, y: y + 5 * Math.sin(t * 11), esc: [vira, 1], rot: 0.08 * Math.sin(t * 9) }, () => {
    const bate = Math.sin(t * 2 * Math.PI * 9);
    k.adesivo(g => {
      const bola = (a, b, r, q, cor, giro = 0) => { g.fillStyle = cor; g.beginPath(); g.ellipse(a, b, r, q, giro, 0, 7); g.fill(); };
      bola(-12, -26 - 4 * bate, 11, 21, '#d6f1ff', -0.5 - 0.4 * bate);
      bola(-10, 0, 27, 18, '#ffc42e');
      g.save(); g.beginPath(); g.ellipse(-10, 0, 27, 18, 0, 0, 7); g.clip(); g.fillStyle = p.COR.cafe; g.fillRect(-28, -20, 9, 40); g.fillRect(-10, -20, 9, 40); g.restore();
      bola(20, -22, 16, 9, '#f0861f'); bola(20, -30, 11, 8, '#f0861f'); bola(20, -4, 19, 18, '#ffc42e'); bola(26, -6, 4, 5.5, '#3b2a22');
    }, { larg: 5, caixa: [-50, -62, 50, 30] });
  });
  const arvore = (x, u, i) => u > 0 && k.grupo({ x, y: 1176, esc: [u * (1.25 - 0.25 * u), u] }, () => {
    k.linha([[0, 0], [0, -26]], { cor: '#7a4a2c', larg: 8 });
    k.volume({ bola: [0, -40, i % 2 ? 19 : 23, i % 2 ? 26 : 21] }, i % 2 ? '#3c9560' : '#4fae6d');
  });
  const nuvem = (x, y, e) => k.grupo({ x, y, esc: e }, () => { k.circ(-24, 0, 15, { cor: '#ffffff' }); k.circ(0, -8, 22, { cor: '#ffffff' }); k.circ(25, 0, 16, { cor: '#ffffff' }); k.ret(-36, 0, 74, 15, { r: 8, cor: '#ffffff' }); });

  const cartao = (c, s, w, volta) => {
    const [x, y, l, a] = CARTAO, fx = Math.max(219, X0 + KM * s), alvo = c.desde('distancia+1.8') < 0 ? 1 : 3, u = k.clamp(s / alvo);
    k.ret(x, y, l, a, { r: 40, cor: '#a8e0f5', sombra: true });
    k.mascara(P => P.roundRect(x, y, l, a, 40), () => {
      k.ret(x, y, l, a, { cor: k.degrade(0, y, 0, 1180, ['#a8e0f5', '#d9f2e0']) });
      /* o fundo escorrega para trás com s: o olho sente a viagem */
      for (let i = 0; i < 6; i++) nuvem(100 + ((i * 210 + 900 - 70 * s - c.tl * 9) % 1260) - 100, 1072 + 16 * (i % 3), 0.62 + 0.14 * (i % 2));
      for (let i = 0; i < 9; i++) k.circ(60 + i * 190 - 130 * s, 1192, 92, { ry: 48 + 14 * (i % 2), cor: i % 2 ? '#a9dcae' : '#96d2a2' });
      k.ret(x, 1170, l, 80, { cor: p.COR.grama });
      k.ret(x, 1170, l, 7, { cor: '#8bd48f' });
      [282, 330, 446, 512, 566, 664, 728, 786].forEach((q, i) => arvore(q, k.back(k.clamp((fx - q - 34) / 46)), i));
      [380, 610, 840].forEach(q => { const v = k.clamp((fx - q + 6) / 24); k.ret(q - 5, 1184 - 8 * v, 10, 40 + 8 * v, { r: 5, cor: '#ffffff' }); });
      k.linha([[X0 + 40, 1204], [fx, 1204]], { cor: p.COR.rosa, larg: 12 });
      if (Math.abs(w) > 0.01) for (let i = 0; i < 9; i++) { const q = X0 + 70 + ((c.t * 420 + i * 90) % 810); if (q < fx - 10) k.circ(q, 1204, 4, { cor: '#ffffff' }); }
      p.colmeia(X0, 1218, 0.56 + 0.012 * w);
      const chegou = c.batida('distancia+1.3', 6) * (c.desde('distancia+1.3') >= 0) + c.batida('distancia+4.8', 6) * (c.desde('distancia+4.8') >= 0);
      p.flor(fx, 1118 - 8 * chegou, 0.72 * (1 + 0.16 * chegou), 0.16 * w + (volta ? -0.35 : 0));
      const bx = X0 + 40 + (fx - X0 - 92) * k.lerp(0.35, 1, u * u);
      if (s > 0.28) abelhinha(bx, 1138, c.t, volta ? -1 : 1);
    });
    k.ret(x, y, l, a, { r: 40, borda: '#ffffff', larg: 10 });
  };

  const contador = (c, s, seg2) => {
    const n = seg2 < 0 ? 1 : k.clamp(1 + Math.floor(seg2 + 1e-6), 1, 3);
    const nasce = n === 1 ? (seg2 < 0 ? 'distancia+0.3' : 'distancia+1.8') : n === 2 ? 'distancia+2.8' : 'distancia+3.8';
    const d = c.desde(nasce), quique = d < 0 ? 0 : 0.34 * Math.exp(-7 * d) * Math.cos(d * 22);
    if (d < 0 && seg2 < 0) return;
    k.estalo(850, 585, k.clamp(d / 0.4), { cor: '#ffffff', r: 165, n: 12 });
    /* três favos: cada segundo de rebolado enche um de mel */
    for (let i = 0; i < 3; i++) {
      const x = 772 + i * 78, y = 790, v = k.clamp(s - i), F = hex(0, 0, 36), cheio = v >= 1;
      k.grupo({ x, y, esc: cheio ? 1 + 0.25 * Math.max(0, 1 - (s - i - 1) * 4) : 1 }, () => {
        k.area(F, { cor: '#082430', borda: '#ffffff', larg: 7 });
        if (v > 0) k.mascara(P => { hex(0, 0, 32).forEach(([a, b], j) => (j ? P.lineTo(a, b) : P.moveTo(a, b))); P.closePath(); }, () => {
          const h = 34 - 70 * v, o = 4 * Math.sin(c.t * 16);
          k.area([[-40, h + o], [-14, h - o], [14, h + o], [40, h - o], [40, 40], [-40, 40]], { cor: p.COR.mel });
          k.ret(-20, -20, 9, 20, { r: 4, cor: '#ffffff70' });
        });
      });
    }
    const e = [1 + quique, 1 - quique * 0.9];
    k.grupo({ x: 850, y: 640, esc: e, rot: 0.05 * quique }, () => k.texto(n + ' s', 0, 0, { tam: 150 + 8 * (n - 1), fonte: 'titulo', al: 'c', cor: '#ffffff', contorno: '#1b1530', larg: 16 }));
    k.grupo({ x: 850, y: 722, esc: [1 + quique * 0.5, 1 - quique * 0.4] }, () => k.texto('≈ ' + n + ' km', 0, 0, { tam: 66, fonte: 'titulo', al: 'c', cor: p.COR.rosa, contorno: '#1b1530', larg: 12 }));
  };

  return {
    titulo: { texto: 'Perto ou *longe*?', cor: p.COR.rosa },
    entra: 'corte',
    efeitos: [
      { som: 'tremor', em: 'distancia+0.3', dur: 1, g: 0.3 }, { som: 'tremor', em: 'distancia+1.8', dur: 3, g: 0.3 },
      { som: 'tique', em: 'distancia+1.3', f: k.nota(3), g: 0.75 }, { som: 'tique', em: 'distancia+2.8', f: k.nota(5), g: 0.75 },
      { som: 'tique', em: 'distancia+3.8', f: k.nota(7), g: 0.75 }, { som: 'tique', em: 'distancia+4.8', f: k.nota(9), g: 0.75 },
    ],
    desenhar(c) {
      const seg2 = c.desde('distancia+1.8'), ida = c.lin('distancia+0.3', 1), volta = c.ramp('distancia+1.35', 0.4);
      const s = seg2 >= 0 ? 3 * c.lin('distancia+1.8', 3) : ida * (1 - volta), voltando = seg2 < 0 && volta > 0.02 && volta < 0.98;
      const danca = Math.min(1, 12 * ida * (1 - ida)) * (volta > 0 ? 0 : 1) + (seg2 >= 0 ? Math.min(1, 8 * seg2, Math.max(0, 8 * (3 - seg2))) : 0);
      const w = Math.sin(c.t * 2 * Math.PI * 7) * danca, cansa = k.ramp(seg2, 0.9, 1.6), tonta = k.win(seg2, 1.7, 2.75, 0.2);
      /* na volta ela recua dando um pulinho para o lado, sem rebolar */
      const pulo = Math.sin(Math.PI * volta) * (seg2 < 0 ? 1 : 0), bob = (1 - danca) * 5 * Math.sin(c.t * 7);
      const x = INI[0] + p.D[0] * PASSO * s - p.N[0] * 34 * pulo, y = INI[1] + p.D[1] * PASSO * s - p.N[1] * 34 * pulo - 26 * pulo + bob;
      k.camera({ zoom: 1 + 0.03 * c.p, treme: seg2 >= 2 && seg2 < 2.3 ? 0.2 : 0, t: c.t }, () => {
        p.favo.fundo(c.t);
        p.ondas(x - 150 * ESC * p.D[0], y - 150 * ESC * p.D[1], c.t, 0.9 * danca);
        p.rastro([INI[0] - 60 * p.D[0], INI[1] - 60 * p.D[1]], PASSO * s);
        cartao(c, s, w, voltando);
        p.jurema(c, [
          ['distancia', 'cintura', 'bravo'], ['distancia+1.22', 'joia', 'sorriso'], ['distancia+1.8', 'cintura', 'bravo'],
          ['distancia+2.75', 'para-tras', CANSADA], ['distancia+3.5', 'solto', TONTA], ['distancia+4.4', 'comemora', 'riso'],
        ], { x, y, ang: p.ANG + 0.07 * tonta * Math.sin(c.t * 9), esc: ESC, forca: danca });
        /* suor: gotas que voam para os dois lados, cada uma com a sua hora */
        if (cansa > 0) for (let i = 0; i < 6; i++) {
          const v = (seg2 * 1.7 + i / 6) % 1, lado = i % 2 ? 1 : -1, r = (12 + 5 * k.hash(i)) * Math.sin(Math.PI * Math.min(1, v * 1.3 + 0.1));
          const a = x + p.D[0] * 70 + lado * p.N[0] * (118 + 70 * v), b = y + p.D[1] * 70 + lado * p.N[1] * (118 + 70 * v) - 60 * v + 130 * v * v + (i - 2.5) * 10;
          if (r > 1) k.grupo({ alfa: cansa * (1 - 0.5 * v) }, () => k.gota(a, b, r, { gira: lado * -0.6 }));
        }
        /* tontura: estrelinhas em volta do coque */
        if (tonta > 0) for (let i = 0; i < 4; i++) {
          const a = c.t * 7 + (i * Math.PI) / 2, u = 118 * Math.cos(a), v = 30 * Math.sin(a);
          k.brilho(x + p.D[0] * 178 + p.N[0] * u + p.D[0] * v, y + p.D[1] * 178 + p.N[1] * u + p.D[1] * v, tonta * (25 + 8 * Math.sin(a)), { borda: '#bfe3f2', gira: a });
        }
        contador(c, s, seg2);
      });
      p.favo.frente(c.t);
    },
  };
};
