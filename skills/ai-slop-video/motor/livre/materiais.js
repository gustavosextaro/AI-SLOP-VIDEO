/* MATERIAIS: do que cada coisa é feita, desenhado com golpes. Grão por igual em cima de cor chapada não é material:
   madeira tem veio e nó, pedra tem junta e quina, palha tem feixe, água tem linha que quebra.

     X.forma(P, { cor: 'casca', mat: 'madeira' })           o material entra recortado na forma, por baixo da sombra dela
     X.forma(P, { cor: 'muro', mat: 'pedra', grao: 60 })    grao: tamanho da peça (tábua, bloco, fiada) em medida local
     deita: ângulo do veio, em radianos · gasto: 0 a 1, quanto está usado

   A cor é sempre a da forma. Quem manda na tinta é o acabamento (traco.marca): na gravura o golpe é tinta, na aquarela é a
   própria cor mais densa, no azulejo é o cobalto carregado. Longe da câmera os golpes rareiam sozinhos.
   Um material seu: X.materiais.ferrugem2 = (g, o) => {...}, com as mesmas ajudas que os daqui recebem. */
export function materiais(X) {
  const { S, hash, rs, ru, clamp, lerp, PI, TAU, forma, risco, golpes, mancha, elipse } = X, { sin, cos, abs, floor, ceil, max, min, sqrt } = Math;

  /* g: a caixa da forma e as ajudas. px(n) = n pixels do vídeo em medida local; r(k) sorteio travado */
  const ajudas = (P, o) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of P) { x0 = min(x0, x); y0 = min(y0, y); x1 = max(x1, x); y1 = max(y1, y); }
    const sem = S.sem, esc = S.esc || 1, r = (k, j = 0) => hash(sem + k * 17, j), px = n => n / esc, w = x1 - x0, h = y1 - y0, gasto = o.gasto ?? 0.4;
    /* a peça nunca fica menor que "minimo" pixels na tela: material ao longe vira mancha limpa, não ruído */
    const peca = (padrao, minimo = 16) => max(o.grao || padrao, px(minimo));
    const grade = (dx, dy, fn, teto = 700) => { const f = max(1, sqrt((w / dx) * (h / dy) / teto)); dx *= f; dy *= f; let n = 0; for (let j = 0; j <= h / dy; j++) for (let i = 0; i <= w / dx; i++) fn(x0 + (i + 0.5) * dx, y0 + (j + 0.5) * dy, i, j, n++); };
    return { x0, y0, x1, y1, w, h, sem, r, px, gasto, peca, grade, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };
  const trinca = (g, x, y, a, l, k, w = 5) => { const P = [[x, y, 1]]; for (let i = 0; i < 4; i++) { a += rs(g.sem + k, i) * 1.1; x += cos(a) * l * 0.27; y += sin(a) * l * 0.27; P.push([x, y, 1]); if (i === 1 && l > g.px(40)) risco([[x, y], [x + cos(a + 1) * l * 0.2, y + sin(a + 1) * l * 0.2]], w * 0.6, 0, { modo: 'marca' }); } risco(P, w, 0, { modo: 'marca' }); };

  const M = {
    /* tábuas com veio que desvia do nó */
    madeira(g, o) {
      const t = g.peca(46, 20), em = (o.deita ?? 0) !== 0, n = ceil((em ? g.w : g.h) / t), G = [], L = [], q = (u, v) => (em ? [v, u] : [u, v]), a0 = em ? g.y0 : g.x0, a1 = em ? g.y1 : g.x1, b0 = em ? g.x0 : g.y0;
      for (let i = 0; i <= n; i++) {
        const b = b0 + i * t;
        if (i && !o.inteira) risco([q(a0, b), q(a1, b)], 4.2, 4.2, { modo: 'marca' });
        const no = g.r(i, 1) > 0.45 ? lerp(a0, a1, 0.15 + 0.7 * g.r(i, 2)) : null, c = b + t * 0.5;
        if (no !== null && t > g.px(30)) { risco(elipse(...q(no, c), ...(em ? [t * 0.14, t * 0.22] : [t * 0.22, t * 0.14]), 8).concat([]), 3, 2.4, { modo: 'marca' }); forma(elipse(...q(no, c), t * 0.07, t * 0.07, 6), { cor: S.base, lw: 2.4, vol: 0, h: 0 }); }
        for (let k = 0; k < 3; k++) { const v = b + t * (0.24 + 0.26 * k), s0 = lerp(a0, a1, 0.7 * g.r(i * 5 + k, 3)), l = (a1 - a0) * (0.18 + 0.4 * g.r(i * 5 + k, 4)), P = []; for (let j = 0; j <= 6; j++) { const u = s0 + (l * j) / 6, d = no === null ? 9 : abs(u - no) / t; P.push(q(u, v + (v < c ? -1 : 1) * t * 0.16 * Math.exp(-d * d * 3) + rs(g.sem + i, j + k) * t * 0.03)); } risco(P, 3, 0.4, { modo: 'marca' }); }
        for (let k = 0; k < 2; k++) { const u = lerp(a0, a1, g.r(i * 3 + k, 7)); G.push([...q(u, b + 3), em ? 0.1 : PI / 2 + 0.1, t * 0.22, 3]); L.push([...q(lerp(a0, a1, g.r(i * 3 + k, 9)), b + t * 0.86), em ? PI / 2 : 0, t * (0.6 + g.r(k, 8)), 3.4]); }
      }
      golpes(G, 'marca'); golpes(L, 'luz');
    },
    /* casca: sulcos compridos que se abrem e fecham */
    tronco(g) { const t = g.peca(17, 11); for (let i = 0; i * t < g.w; i++) { const x = g.x0 + i * t; let y = g.y0 - g.h * 0.2 * g.r(i); for (let k = 0; y < g.y1; k++) { const l = t * (3 + 6 * g.r(i, k + 1)), d = rs(g.sem + i, k) * t * 0.5; risco([[x + d, y], [x - d * 0.6, y + l * 0.5], [x + d * 0.4, y + l]], 5.4, 0.6, { modo: 'marca', meio: true }); y += l * (0.8 + 0.5 * g.r(i, k + 40)); } } },
    /* blocos de tamanhos diferentes, com junta funda, quina clara e lasca */
    pedra(g) {
      const t = g.peca(48, 26); let y = g.y0;
      for (let j = 0; y < g.y1; j++) {
        const h = t * (0.62 + 0.5 * g.r(j, 90)); let x = g.x0 - t * g.r(j, 91);
        for (let i = 0; x < g.x1; i++) {
          const w = t * (0.8 + 1.1 * g.r(j * 31 + i, 92)), k = j * 57 + i, m = t * 0.07, e = q => t * 0.1 * rs(g.sem + k, q);
          if (g.r(k, 1) > 0.5) mancha([[x + m, y + m], [x + w - m, y + m], [x + w - m, y + h - m], [x + m, y + h - m]], g.r(k, 2) > 0.5 ? 'fundo' : 'luz', 0.5);
          risco([[x + m + e(1), y + h - m + e(2)], [x + w * 0.5, y + h + e(3) * 0.5], [x + w - m, y + h - m], [x + w + e(4) * 0.4, y + h * 0.5], [x + w - m + e(5), y + m]], 5.2, 2.4, { modo: 'marca' });
          golpes([[x + m * 2, y + m * 2, 0, w * 0.5, 3.6], [x + m * 2, y + m * 2, PI / 2, h * 0.4, 3]], 'luz');
          if (g.r(k, 5) > 0.45) golpes([0, 1, 2].map(q => [x + w * (0.55 + 0.14 * q), y + h - m * 2, -PI / 2 - 0.5, h * (0.16 + 0.12 * g.r(k, q)), 3.6]), 'marca');
          if (g.r(k, 7) > 0.8) trinca(g, x + w * 0.4, y + m, 1.4, h * 0.8, k, 3.2);
          x += w;
        }
        y += h;
      }
    },
    /* rocha viva: planos quebrados e golpes que descem por eles */
    rocha(g) {
      const t = g.peca(90, 40), F = t * 3.4;
      /* primeiro os planos grandes, um claro e um escuro, depois a quina: marca igual por toda parte vira carimbo */
      g.grade(F, F * 0.8, (x, y, i, j, n) => {
        const u = x + rs(g.sem + n, 21) * F * 0.4, v = y + rs(g.sem + n, 22) * F * 0.35, k = F * (0.35 + 0.4 * g.r(n, 23)), b = rs(g.sem + n, 24) * 0.3;
        mancha([[u - k * 0.5, v - k * 0.6, 1], [u + k * (0.2 + b), v - k * 0.35, 1], [u + k * 0.55, v + k * 0.5, 1], [u - k * b, v + k * 0.8, 1], [u - k * 0.25, v + k * 0.2, 1]], n % 3 ? 'fundo' : 'luz', 0.75);
        if (g.r(n, 25) > 0.45) trinca(g, u - k * 0.5, v - k * 0.6, 0.7 + b * 2, k * 1.7, n + 300, 6.4);
      }, 60);
      g.grade(t * 1.25, t, (x, y, i, j, n) => {
        const denso = ru(g.sem + 5, i * 0.31 + j * 0.17) * 0.6 + ru(g.sem + 6, j * 0.37 - i * 0.23) * 0.6; if (denso < 0.5 + 0.2 * g.r(n, 8)) return; // a rocha descansa em trechos lisos
        const e = 0.5 + 1.3 * g.r(n, 6) ** 2, T = t * e, u = x + rs(g.sem + n, 1) * t * 0.6, v = y + rs(g.sem + n, 2) * t * 0.5, a = 1.1 + rs(g.sem + n, 3) * 0.5, l = g.r(n, 7) > 0.5 ? 1 : -1;
        risco([[u - l * T * 0.4, v - T * 0.2, 1], [u, v - T * 0.36 * g.r(n, 4), 1], [u + l * T * 0.2, v + T * 0.18, 1], [u + l * T * 0.12, v + T * 0.6, 1]], 5.4 * (0.7 + 0.3 * e), 0.6, { modo: 'marca' });
        golpes([...Array(2 + floor(g.r(n, 5) * 5))].map((_, k) => [u + l * T * (0.04 + 0.09 * k), v - T * (0.18 - 0.07 * k), a, T * (0.3 + 0.35 * g.r(n, k + 9)), 4.2]), 'marca');
      }, 260);
    },
    /* parede caiada: mancha de umidade, casca caída com tijolo por baixo, trinca e pingo */
    reboco(g, o) {
      const t = g.peca(60, 30), n = clamp(ceil((g.w * g.h) / (t * t * 14)), 1, 5);
      mancha([[g.x0, g.y1], [g.x0, g.y1 - t * 0.7], [lerp(g.x0, g.x1, 0.3), g.y1 - t * (0.5 + g.r(1))], [lerp(g.x0, g.x1, 0.65), g.y1 - t * (0.4 + 0.6 * g.r(2))], [g.x1, g.y1 - t * (0.5 + g.r(3))], [g.x1, g.y1]], 'fundo', 0.8);
      for (let k = 0; k < n; k++) if (g.r(k, 4) < g.gasto + 0.25) {
        const x = lerp(g.x0, g.x1, g.r(k, 5)), y = lerp(g.y0, g.y1, 0.1 + 0.8 * g.r(k, 6)), a = t * (0.35 + 0.5 * g.r(k, 7)), P = elipse(x, y, a, a * 0.66, 9).map(([u, v], i) => [u + rs(g.sem + k, i) * a * 0.24, v + rs(g.sem + k + 9, i) * a * 0.2]);
        forma(P, { cor: o.tijolo || X.mistura(S.base, '#a5563a', 0.55), lw: 2.6, vol: 0.12, h: 0, dentro: () => M.tijolo(ajudas(P, { grao: t * 0.26 }), {}) });
      }
      const G = [], L = [];
      g.grade(t * 0.62, t * 0.5, (x, y, i, j, k) => { if (g.r(k, 11) > 0.6) G.push([x + rs(g.sem + k, 1) * t * 0.3, y, PI / 2 + rs(k, 3) * 0.4, t * (0.12 + 0.24 * g.r(k, 12)), 3.4]); else if (g.r(k, 11) < 0.22) L.push([x, y, 0.1, t * 0.3, 4]); }, 160);
      golpes(G, 'marca'); golpes(L, 'luz');
      if (g.w > g.px(120)) trinca(g, lerp(g.x0, g.x1, 0.2 + 0.6 * g.r(20)), g.y0 + g.h * 0.04, 1.4, min(g.h * 0.7, t * 3), 21, 3.6);
    },
    tijolo(g) {
      const h = g.peca(20, 11), w = h * 2.3;
      for (let j = 0; j * h < g.h; j++) { const y = g.y0 + j * h; risco([[g.x0, y], [g.x1, y + rs(g.sem, j) * h * 0.08]], 3, 3, { modo: 'marca' }); const G = [], L = []; for (let i = -1; i * w < g.w; i++) { const x = g.x0 + (i + (j % 2) * 0.5) * w; G.push([x, y, PI / 2, h, 3]); if (g.r(j * 41 + i, 3) > 0.62) mancha([[x + 2, y + 2], [x + w - 2, y + 2], [x + w - 2, y + h - 2], [x + 2, y + h - 2]], g.r(j * 41 + i, 4) > 0.4 ? 'fundo' : 'luz', 0.8); if (g.r(j * 41 + i, 5) > 0.7) L.push([x + w * 0.1, y + h * 0.24, 0, w * 0.5, 2.6]); } golpes(G, 'marca'); golpes(L, 'luz'); }
    },
    /* telha de barro: fiadas de meia-cana, com sombra embaixo de cada uma */
    telha(g) {
      const w = g.peca(24, 13), h = w * 1.25;
      for (let j = 0; j * h < g.h + h; j++) for (let i = -1; i * w < g.w + w; i++) {
        const x = g.x0 + (i + (j % 2) * 0.5) * w, y = g.y0 + j * h, k = j * 37 + i;
        if (g.r(k, 1) > 0.66) mancha([[x, y - h * 0.1], [x + w, y - h * 0.1], [x + w * 0.9, y + h * 0.4], [x + w * 0.5, y + h * 0.5], [x + w * 0.1, y + h * 0.4]], g.r(k, 2) > 0.5 ? 'fundo' : 'luz', 0.8);
        risco([[x, y], [x + w * 0.12, y + h * 0.34], [x + w * 0.5, y + h * 0.5], [x + w * 0.88, y + h * 0.34], [x + w, y]], 3.6, 3.6, { modo: 'marca' });
        if (w > g.px(20)) golpes([[x + w * 0.7, y + h * 0.36, -PI / 2, h * 0.5, 2.8], [x + w * 0.82, y + h * 0.28, -PI / 2, h * 0.36, 2.4]], 'marca');
      }
    },
    /* palha e sapê: feixes em camadas */
    palha(g) { const t = g.peca(34, 18); for (let j = 0; j * t < g.h + t; j++) { const G = [], L = [], y = g.y0 + j * t; for (let x = g.x0; x < g.x1; x += t * 0.17) { const k = floor((x - g.x0) * 7) + j * 991; G.push([x, y - t * 0.2 * g.r(k, 1), PI / 2 + rs(g.sem + k, 2) * 0.35, t * (0.7 + 0.6 * g.r(k, 3)), 3.2]); if (g.r(k, 4) > 0.6) L.push([x + 3, y, PI / 2 + rs(g.sem + k, 5) * 0.4, t * 0.8, 3.6]); } golpes(L, 'luz'); golpes(G.filter((_, i) => g.r(i + j * 77, 6) > 0.35), 'marca'); } },
    /* capim baixo: tufos virados para lados diferentes, mais juntos onde a luz não chega */
    grama(g) { const t = g.peca(36, 20), G = [], L = []; g.grade(t, t * 0.62, (x, y, i, j, n) => { if (g.r(n, 1) < 0.28) return; const u = x + rs(g.sem + n, 2) * t * 0.5, v = y + rs(g.sem + n, 3) * t * 0.3, a = -PI / 2 + rs(g.sem + n, 4) * 0.3 + sin(S.t * 1.6 + u * 0.02) * 0.06; for (let k = -1; k < 2; k++) (g.r(n, 6) > 0.4 ? G : L).push([u + k * t * 0.09, v, a + k * 0.34, t * (0.34 + 0.25 * g.r(n, k + 8)), 4]); }, 520); golpes(L, 'luz'); golpes(G, 'marca'); },
    /* terra batida: pedrinha, sulco, crosta partida */
    terra(g) {
      const t = g.peca(70, 34), G = [], L = [];
      g.grade(t, t * 0.55, (x, y, i, j, n) => { const u = x + rs(g.sem + n, 1) * t * 0.5, v = y + rs(g.sem + n, 2) * t * 0.25, q = g.r(n, 3); if (q > 0.78) forma(elipse(u, v, t * 0.07, t * 0.045, 6), { cor: S.base, lw: 2.6, vol: 0.3, h: 0 }); else if (q > 0.45) G.push([u, v, rs(n, 4) * 0.12, t * (0.2 + 0.4 * g.r(n, 5)), 4]); else if (q > 0.2) L.push([u, v, 0.02, t * (0.4 + 0.5 * g.r(n, 6)), 6]); if (q > 0.93) trinca(g, u, v, 0.4 + g.r(n, 8), t * 0.9, n, 3.4); }, 300);
      golpes(L, 'luz'); golpes(G, 'marca');
    },
    /* areia: onda do vento e pontinho */
    areia(g) { const t = g.peca(54, 26); for (let j = 0; j * t * 0.6 < g.h; j++) { const y = g.y0 + j * t * 0.6, P = []; for (let i = 0; i <= 14; i++) P.push([lerp(g.x0, g.x1, i / 14), y + sin(i * 1.3 + j * 1.7) * t * 0.12 + rs(g.sem + j, i) * t * 0.08]); const a = floor(6 * g.r(j, 1)); risco(P.slice(a, a + 4 + floor(6 * g.r(j, 2))), 4, 0.6, { modo: j % 2 ? 'marca' : 'luz', meio: true }); } const G = []; g.grade(t * 0.5, t * 0.4, (x, y, i, j, n) => g.r(n, 5) > 0.55 && G.push([x + rs(n, 6) * t * 0.3, y + rs(n, 7) * t * 0.2, 0.3, g.px(3), g.px(3)]), 400); golpes(G, 'marca'); },
    /* neve: quase tudo papel; quem desenha é a sombra das ondulações */
    neve(g) { const t = g.peca(120, 60), L = []; g.grade(t * 1.3, t * 0.6, (x, y, i, j, n) => { if (g.r(n, 1) < 0.35) return; const u = x + rs(g.sem + n, 2) * t * 0.5, l = t * (0.5 + 0.7 * g.r(n, 3)); risco([[u - l, y], [u - l * 0.3, y - t * 0.1], [u + l * 0.4, y + t * 0.02], [u + l, y + t * 0.09]], 7, 0.6, { modo: 'fundo', meio: true }); if (g.r(n, 4) > 0.6) for (let k = 0; k < 4; k++) L.push([u + l * (0.1 + 0.14 * k), y + t * 0.05, PI / 2 - 0.5, t * (0.08 + 0.1 * g.r(n, k + 5)), 3]); }, 140); golpes(L, 'marca'); },
    /* água: linhas que nascem, engrossam e quebram; correm com o tempo */
    agua(g, o) {
      const t = g.peca(44, 22), v = (o.corre ?? 1) * S.t;
      for (let j = 0; j * t * 0.55 < g.h; j++) {
        const u = (j * t * 0.55) / max(1, g.h), y = g.y0 + j * t * 0.55 * (0.6 + 0.6 * u), n = 2 + floor(3 * (1 - u));
        for (let i = 0; i < n; i++) { const l = g.w * (0.1 + 0.2 * g.r(j * 9 + i, 1)) * (0.6 + 0.7 * u), x = g.x0 + (((g.r(j * 9 + i, 2) * 1.3 + v * 0.03 * (1 + u) * (j % 2 ? 1 : -1)) % 1.3) + 1.3) % 1.3 * g.w - g.w * 0.15, b = sin(v * 2 + i + j) * t * 0.05; risco([[x, y + b], [x + l * 0.3, y - t * 0.1 + b], [x + l * 0.6, y + t * 0.05 - b], [x + l, y]], 5.4, 0.4, { modo: g.r(j * 9 + i, 4) > 0.42 ? 'luz' : 'marca', meio: true }); }
      }
    },
    /* metal: faixa de brilho dura, borda escura, rebite */
    metal(g, o) { const v = g.w > g.h; const q = (u, s) => (v ? [lerp(g.x0, g.x1, u), lerp(g.y0, g.y1, s)] : [lerp(g.x0, g.x1, s), lerp(g.y0, g.y1, u)]); mancha([q(0, 0.14), q(1, 0.14), q(1, 0.3), q(0, 0.3)].map(p => [...p, 1]), 'luz', 0.95); mancha([q(0, 0.36), q(1, 0.36), q(1, 0.4), q(0, 0.4)].map(p => [...p, 1]), 'luz', 0.8); mancha([q(0, 0.72), q(1, 0.72), q(1, 1), q(0, 1)].map(p => [...p, 1]), 'fundo', 1); risco([q(0.02, 0.72), q(0.98, 0.72)], 3, 1, { modo: 'marca' }); if (o.rebite) for (let i = 0; i <= o.rebite; i++) forma(elipse(...q(0.04 + (0.92 * i) / o.rebite, 0.1), 4, 4, 6), { cor: S.base, lw: 2, vol: 0.3, h: 0 }); if (g.gasto > 0.5) M.ferrugem(g, o); },
    ferrugem(g) { const t = g.peca(46, 24); g.grade(t * 1.4, t * 1.1, (x, y, i, j, n) => { if (g.r(n, 1) > g.gasto) return; const u = x + rs(g.sem + n, 2) * t * 0.5, a = t * (0.16 + 0.26 * g.r(n, 3)); mancha(elipse(u, y, a, a * 0.8, 7).map(([p, q], k) => [p + rs(g.sem + n, k) * a * 0.4, q]), '#a4532c', 0.75); golpes([0, 1, 2].map(k => [u + (k - 1) * a * 0.5, y + a * 0.5, PI / 2, t * (0.3 + 0.6 * g.r(n, k + 5)), 4]), '#a4532c'); golpes([[u - a, y, 0.4, a, 2.6]], 'marca'); }, 90); },
    /* pano: trama aberta só na sombra; as dobras quem faz é a roupa */
    tecido(g) { const t = g.peca(13, 9), G = []; g.grade(t, t, (x, y, i, j, n) => { if ((x - g.x0) / g.w > 0.5 + 0.35 * g.r(j, 1)) G.push([x, y, (i + j) % 2 ? 0 : PI / 2, t * 0.6, 2.2]); }, 520); golpes(G, 'marca'); },
    la(g) { const t = g.peca(16, 10), G = []; g.grade(t, t * 0.8, (x, y, i, j, n) => { G.push([x, y, -PI / 2 - 0.6, t * 0.62, 3], [x, y, -PI / 2 + 0.6, t * 0.62, 3]); }, 420); golpes(G, 'marca'); },
    couro(g) { const t = g.peca(26, 16); const G = []; g.grade(t, t * 0.8, (x, y, i, j, n) => g.r(n, 1) > 0.5 && G.push([x + rs(n, 2) * t * 0.4, y, g.r(n, 3) * PI, t * 0.4, 2.4]), 220); golpes(G, 'marca'); risco([[g.x0 + g.w * 0.12, g.y0 + g.h * 0.12], [g.cx, g.y0 + g.h * 0.08]], 6, 1, { modo: 'luz' }); },
    /* copa e moita: folhas em tufo, claras do lado da luz e escuras embaixo */
    folha(g) { const t = g.peca(26, 15); g.grade(t * 1.05, t * 0.8, (x, y, i, j, n) => { const u = x + rs(g.sem + n, 1) * t * 0.5, v = y + rs(g.sem + n, 2) * t * 0.4, s = (u - g.cx) / (g.w || 1) * S.luz[0] + (v - g.cy) / (g.h || 1) * S.luz[1] + rs(g.sem + n, 3) * 0.12; if (abs(s) < 0.07) return; const a = 0.5 + rs(g.sem + n, 4) * 0.9, m = s > 0 ? 'marca' : 'luz'; risco([[u - t * 0.3, v], [u, v + t * 0.24], [u + t * 0.32, v - t * 0.05]], 4.2, 0.8, { modo: m, meio: true }); if (s > 0.2) golpes([[u, v + t * 0.2, a, t * 0.3, 4]], 'marca'); }, 260); },
    /* pelo: fios curtos no sentido do corpo */
    pelo(g, o) { const t = g.peca(18, 11), G = [], L = []; g.grade(t, t * 0.8, (x, y, i, j, n) => { if (g.r(n, 1) < 0.35) return; const s = (y - g.cy) / (g.h || 1) + rs(n, 2) * 0.2; (s > 0 ? G : L).push([x + rs(g.sem + n, 3) * t * 0.5, y, (o.deita ?? 0.5) + rs(g.sem + n, 4) * 0.4, t * (0.6 + 0.6 * g.r(n, 5)), 3]); }, 420); golpes(L, 'luz'); golpes(G, 'marca'); },
    vidro(g) { for (const [u, w] of [[0.2, 0.12], [0.38, 0.05], [0.7, 0.08]]) mancha([[g.x0 + g.w * u, g.y1, 1], [g.x0 + g.w * (u + w), g.y1, 1], [g.x0 + g.w * (u + w + 0.3), g.y0, 1], [g.x0 + g.w * (u + 0.3), g.y0, 1]], 'luz', 0.7); },
    gelo(g) { M.vidro(g); for (let i = 0; i < 4; i++) trinca(g, lerp(g.x0, g.x1, g.r(i, 1)), lerp(g.y0, g.y1, g.r(i, 2)), g.r(i, 3) * TAU, min(g.w, g.h) * 0.6, i, 3); },
    papel(g) { risco([[lerp(g.x0, g.x1, 0.34), g.y0], [lerp(g.x0, g.x1, 0.3), g.y1]], 3, 1, { modo: 'fundo' }); risco([[g.x0, g.cy], [g.x1, g.cy + g.h * 0.03]], 3, 1, { modo: 'fundo' }); const G = []; for (let i = 0; i < 5; i++) G.push([g.x1 - g.w * 0.06, lerp(g.y0, g.y1, 0.6 + 0.07 * i), PI - 0.6, g.w * 0.1, 2.6]); golpes(G, 'marca'); },
  };
  X.materiais = M;
  return function risca(nome, P, o = {}) {
    if (!M[nome]) throw Error(`material "${nome}" não existe. Use ${Object.keys(M).join(', ')}, ou crie: X.materiais.meu = (g, o) => {...}`);
    if (S.silh) return;
    const g = ajudas(P, o);
    if (g.w * S.esc < 14 || g.h * S.esc < 14) return;
    X.anota('material', { nome });
    M[nome](g, o);
  };
}
