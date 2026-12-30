/* CENÁRIO: lugares com frente, meio e fundo, desenhados sobre chapas.js. São peças de montar, sem lugar pronto: a mesma casa
   vira palafita, sobrado ou estufa conforme parede, telhado, cor e semente. Tudo sai no acabamento e na paleta do vídeo.

     const C = X.cenario;
     return c => X.imprime(c.t, () => {
       X.camera({ x: 60 * c.tl, y: -260, z: 40 * c.tl, f: 1200, hy: 840 });
       C.hora('tarde', { lado: 1 });                       // luz, cor da sombra e comprimento dela: vem ANTES de desenhar
       C.ceu({ nuvens: 'faixa', astro: 'sol' });
       C.longe('colinas', { z: 9000 }); C.longe('telhados', { z: 5200, cor: 'telha' });
       C.chao('lajes');
       C.poe([                                             // [x, z, desenho, largura da sombra]: ordena por distância e projeta a sombra
         [-420, 1500, () => C.casa({ sem: 4, telhado: 'palha', parede: 'pedra' }), 300],
         [  60,  760, () => F.pessoa(ela, 0, 0, F.pose(ela, 'escuta')), 60],
       ]);
       C.frente('galhos', { lado: -1 });                   // o que passa perto da câmera
     });

   Cada peça nasce no chão, em y = 0, e sobe para y negativo; uma pessoa tem uns 290 de altura. sem: sorteio travado. */
export function cenario(X) {
  const { S, cam, W, H, TAU, PI, hash, ru, rs, clamp, lerp, forma, risco, golpes, mancha, elipse, ret, com, escuro, claro, mistura, P3, em3, pol3, noAr, comTon, tom, anota } = X, { sin, cos, abs, floor, ceil, max, min, atan2, hypot } = Math;
  const tem = n => n in S.pal, pal = (n, d) => (tem(n) ? n : d), R = P => P.map(q => [q[0], q[1], 1]), um = (L, v) => L[floor(clamp(v, 0, 0.9999) * L.length)];
  const nao = (o, n, onde) => { if (!(n in o)) throw Error(`${onde} "${n}" não existe. Use ${Object.keys(o).join(', ')}`); return o[n]; };

  /* ---- hora do dia: luz [x, y] para onde a sombra cai · sombra: comprimento no chão · ton: véu sobre tudo · corSombra ---- */
  const HORAS = {
    amanhecer: { luz: [0.95, 0.3], comp: 1.5, forca: 0.42, ton: [['#ffc9b0', 0.34, 'x']], corSombra: '#4a5a8c', ceu: ['#8fa9c9', '#ffd2ae'] },
    manha: { luz: [0.7, 0.7], comp: 0.75, forca: 0.5, ton: [['#fff3d6', 0.4, 'x']], corSombra: '#4a6284', ceu: ['#86bcd6', '#e9f1e4'] },
    meioDia: { luz: [0.12, 0.99], comp: 0.12, forca: 0.68, ton: [], corSombra: '#54505a', ceu: ['#6fb2d8', '#cfe6e8'] },
    tarde: { luz: [0.93, 0.36], comp: 1.35, forca: 0.55, ton: [['#ffcf8a', 0.42, 'x']], corSombra: '#5a3f66', ceu: ['#d88f62', '#ffdc9a'] },
    crepusculo: { luz: [0.9, 0.42], comp: 0.9, forca: 0.4, ton: [['#b98bb4', 0.55, 'x']], corSombra: '#2c2c5a', ceu: ['#3c3f78', '#ef9a86'] },
    noite: { luz: [0.6, 0.78], comp: 0.6, forca: 0.35, ton: [['#5670a8', 0.72, 'x']], corSombra: '#10183a', ceu: ['#141c3c', '#3f5686'] },
    tempestade: { luz: [0.3, 0.95], comp: 0.15, forca: 0.3, ton: [['#8d9aa6', 0.6, 'x']], corSombra: '#2a3440', ceu: ['#46525e', '#9aa7a8'] },
    nevoa: { luz: [0.4, 0.9], comp: 0.1, forca: 0.2, ton: [['#dfe3e0', 0.35, 'ar']], corSombra: '#6a7480', ceu: ['#c9d1d0', '#e6e8e2'] },
    interior: { luz: [0.75, 0.62], comp: 0.4, forca: 0.55, ton: [['#ffe2b8', 0.3, 'x']], corSombra: '#4a3340', ceu: ['#6a4a40', '#8a6450'] },
  };
  let HR = HORAS.manha, LADO = 1;
  /* lado: 1 a luz vem da esquerda e a sombra cai para a direita; -1 o contrário. Mude a hora entre os lugares */
  function hora(nome, o = {}) {
    HR = { ...nao(HORAS, nome, 'hora'), ...o, nome }; LADO = o.lado || 1;
    S.luz = [HR.luz[0] * LADO, HR.luz[1]]; S.corSombra = HR.corSombra; S.corAr = o.ar || mistura(HR.ceu[1], 'longe', 0.4); S.hora = nome;
    S.ton = [...(HR.ton || [])]; S.tonK = JSON.stringify(S.ton);
    anota('hora', { nome, lado: LADO });
    return HR;
  }
  const semTon = fn => { const g = [S.ton, S.tonK]; S.ton = null; S.tonK = ''; fn(); [S.ton, S.tonK] = g; };
  const camada = (nome, z) => anota('camada', { nome, z: Math.round(z) });

  /* ---- céu ---- cima, baixo: cores (padrão: as da hora) · nuvens: monte faixa fio rolo · astro: sol lua · x, y, r dele */
  function ceu(o = {}) {
    const c0 = o.cima || HR.ceu[0], c1 = o.baixo || HR.ceu[1], y1 = o.y1 ?? cam.hy + 60, sem = o.sem ?? 5, noite = HR.nome === 'noite' || HR.nome === 'crepusculo';
    camada('céu', 20000);
    semTon(() => {
      X.pinta(c0, c1, 0, y1);
      const b = S.base; S.base = X.cor(c0);
      /* faixas de cor com borda de mão, em vez de degradê liso */
      for (let i = 0; i < 6; i++) { const y = y1 * (0.1 + 0.16 * i), P = [[-40, y]]; for (let k = 0; k <= 8; k++) P.push([k * 140 - 20, y + 26 * rs(sem + i, k + S.t * 0.05)]); mancha([...P, [1120, y + 90], [540, y + 60 + 40 * hash(sem, i)], [-40, y + 90]], mistura(c0, c1, (i + 1) / 6), 0.55); }
      if (o.traco !== 0) { const G = []; for (let i = 0; i < 34; i++) { const y = y1 * hash(sem + 3, i), l = 90 + 260 * hash(sem + 4, i); G.push([((hash(sem + 5, i) * 1500 + S.t * 8 * (1 + hash(i, 6))) % 1500) - 240, y, 0.02, l, 4 + 5 * hash(sem, i + 8)]); } golpes(G, mistura(c0, c1, 0.75)); }
      if (noite && o.estrelas !== 0) for (let i = 0; i < 60; i++) { const x = W * hash(sem + 9, i), y = y1 * 0.8 * hash(sem + 10, i), r = 2.4 + 4 * hash(sem, i + 11) * (0.75 + 0.25 * sin(S.t * 3 + i)); golpes([[x - r * 1.6, y, 0, r * 3.2, r * 0.7], [x, y - r * 1.6, PI / 2, r * 3.2, r * 0.7]], '#f4ecc8'); }
      const ast = o.astro === undefined ? null : o.astro;
      if (ast) {
        const x = o.x ?? (LADO > 0 ? 250 : 830), y = o.y ?? { meioDia: 230, noite: 330 }[HR.nome] ?? cam.hy - 330, r = o.r || 92, cl = ast === 'lua' ? '#f3ecd2' : o.corAstro || '#ffe39a';
        mancha(elipse(x, y, r * 2.5, r * 2.5, 14), cl, 0.16); mancha(elipse(x, y, r * 1.7, r * 1.7, 14), cl, 0.24);
        if (o.raios) golpes([...Array(o.raios)].map((_, i) => { const a = (i / o.raios) * TAU + S.t * 0.03, d = r * (1.35 + 0.3 * (i % 2)); return [x + cos(a) * d, y + sin(a) * d, a, r * (0.5 + 0.7 * hash(sem, i)), 11]; }), cl);
        forma(elipse(x, y, r, r, 18), { cor: cl, lw: 4.6, vol: ast === 'lua' ? 0.24 : 0.12, h: 0.5, dentro: ast === 'lua' ? () => { for (let i = 0; i < 6; i++) { const a = r * (0.1 + 0.14 * hash(sem, i + 60)); forma(elipse(x + r * rs(i, 61) * 0.6, y + r * rs(i, 62) * 0.6, a, a * 0.8, 8), { cor: escuro(cl, 0.92), lw: 2.4, vol: 0.2, h: 0 }); } } : undefined });
      }
      if (o.nuvens) nuvens(o.nuvens, { ...o, y1, sem });
      if (o.passaros) for (let i = 0; i < o.passaros; i++) { const x = ((hash(sem, i + 80) * 1300 + S.t * 46) % 1300) - 100, y = y1 * (0.25 + 0.4 * hash(sem, i + 81)) + 14 * sin(S.t + i), a = 13 * sin(S.t * 7 + i * 2), s = 0.7 + 0.8 * hash(sem, i + 82); risco([[x - 26 * s, y - a * s], [x - 8 * s, y - 6 * s], [x, y], [x + 8 * s, y - 6 * s], [x + 26 * s, y - a * s]], 6 * s, 5 * s); }
      S.base = b;
    });
    if (o.chuva) chuva(o.chuva);
  }
  /* cada tipo de nuvem é um desenho: monte (empilhada), faixa (longa, chata), fio (riscos altos), rolo (pesada, de tempestade) */
  function nuvens(tipo, o = {}) {
    const n = o.quantas ?? { monte: 3, faixa: 5, fio: 7, rolo: 4 }[tipo], sem = o.sem ?? 5, y1 = o.y1 || cam.hy, c = o.corNuvem || mistura(HR.ceu[1], '#ffffff', tipo === 'rolo' ? 0.1 : 0.6);
    if (!n) throw Error(`nuvens "${tipo}" não existe. Use monte, faixa, fio, rolo`);
    camada('nuvens', 15000);
    for (let i = 0; i < n; i++) {
      const s = 0.7 + 0.7 * hash(sem + 20, i), x = ((((hash(sem + 21, i) + i / n) * 1500 + S.t * 9 * s - cam.x * 0.02) % 1500) + 1500) % 1500 - 210, y = y1 * (0.12 + 0.62 * ((i * 0.618 + hash(sem, 22)) % 1));
      com({ x, y, s, sem: sem * 10 + i }, () => {
        if (tipo === 'fio') { for (let k = 0; k < 4; k++) risco([[-160 + k * 30, k * 16], [-20, -14 + k * 15], [150 - k * 24, 8 + k * 13]], 9, 1, { modo: c, meio: true }); return; }
        if (tipo === 'faixa') { forma([[-230, 4], [-150, -20], [-60, -14], [20, -34], [120, -18], [240, -6], [170, 14], [40, 12], [-90, 20]], { cor: c, lw: 3, vol: 0.34, h: 0.4 }); return; }
        const m = tipo === 'rolo' ? 9 : 7, P = [];
        for (let k = 0; k < m; k++) { const u = k / (m - 1), hh = (tipo === 'rolo' ? 90 : 130) * sin(u * PI) ** 0.7 * (0.7 + 0.5 * hash(sem + i, k)); for (let q = 0; q < 4; q++) { const a = PI + ((q + 0.4) / 3.8) * PI, r = 44 + 22 * hash(sem + i, k + 9); P.push([-190 + 380 * u + cos(a) * r, -hh * 0.6 + sin(a) * r, q ? 0 : 1]); } }
        forma([...P, [230, 26], [90, 40], [-80, 34], [-220, 24]], { cor: c, lw: 4, vol: 0.22, h: 1, dentro: () => { for (let k = 0; k < 6; k++) { const u = hash(sem + i, k + 40), a = 26 + 22 * hash(sem + i, k + 41); risco([0.2, 0.9, 1.6, 2.3].map(q => [-150 + 300 * u + cos(q + 2.9) * a, -50 * hash(k, 42) + sin(q + 2.9) * a]), 5, 0.6, { modo: 'marca' }); } } });
      });
    }
  }
  function chuva(f = 1, o = {}) { const a = o.a ?? 1.36, c = o.cor || mistura(HR.ceu[1], '#ffffff', 0.5); for (const [n, v, l, w, k] of [[60, 1500, 60, 3, 0], [44, 2200, 110, 5, 1], [18, 3000, 190, 8, 2]]) golpes([...Array(floor(n * f))].map((_, i) => { const y = ((hash(i, k) * 2300 + S.t * v) % 2300) - 240; return [hash(i, k + 9) * 1500 - 260 + (y * cos(a)) / sin(a), y, a, l, w]; }), k ? c : 'marca'); }

  /* ---- horizonte ---- cada tipo é outra silhueta; duas ou três camadas com z diferente dão distância */
  const LONGE = {
    serra: { n: 9, y: (u, s) => 0.35 + 0.65 * abs(rs(s, u * 5.1)) + 0.12 * rs(s + 3, u * 21), canto: 1, mat: 'rocha' },
    colinas: { n: 11, y: (u, s) => 0.4 + 0.3 * sin(u * 7 + s) + 0.3 * ru(s, u * 4), mat: 'folha' },
    dunas: { n: 13, y: (u, s) => 0.3 + 0.55 * abs(sin(u * 8 + s)) ** 1.6, mat: 'areia' },
    falesia: { n: 12, y: (u, s) => 0.72 + 0.22 * floor(3 * ru(s, u * 5)) / 2, canto: 1, mat: 'rocha' },
  };
  function longe(tipo, o = {}) {
    const z = o.z || 9000, sem = o.sem ?? 3, e = cam.f / max(200, z - cam.z), dx = -(cam.x * e) % 5000, y0 = cam.hy + (0 - cam.y) * e, alt = o.alt || 260, cor = o.cor || 'longe';
    camada(tipo, z);
    const u = clamp((z - 1500) / 9000), veu = [[S.corAr || 'longe', 0.12 + 0.5 * u, 'ar']], tinta = mistura(S.tinta0, S.corAr || 'longe', 0.12 + 0.5 * u);
    comTon(veu, () => com({ tinta, sem: sem + 700 }, () => {
      if (LONGE[tipo]) {
        const L = LONGE[tipo], n = L.n * 2, P = [[-300, y0 + 500, 1]];
        for (let i = 0; i <= n; i++) P.push([-300 + (1680 * i) / n, y0 - alt * L.y((i + floor(-dx / 84)) / n + sem * 0.7, sem), L.canto || 0]);
        com({ x: ((dx % 84) + 84) % 84 - 42 }, () => forma([...P, [1400, y0 + 500, 1]], { cor, lw: 3.4, vol: 0.05, h: 0.6, mat: o.mat ?? L.mat, grao: o.grao }));
      } else if (tipo === 'mar') {
        forma([[-60, y0 - alt * 0.3, 1], [1140, y0 - alt * 0.3, 1], [1140, y0 + 700, 1], [-60, y0 + 700, 1]], { cor, lw: 2.6, vol: 0, h: 0, mat: 'agua' });
      } else if (tipo === 'floresta') {
        for (let i = -1; i < 17; i++) { const k = i - floor(dx / 80), a = alt * (0.55 + 0.6 * hash(sem, k)), x = i * 80 + ((dx % 80) + 80) % 80 + 20 * rs(sem, k); com({ x, y: y0 + 24, sem: k }, () => (hash(sem + 1, k) > (o.pinheiro ?? 0.5) ? copa(a * 0.42, -a * 0.72, cor, k, 0.8) : pinheiro(a, cor, k))); }
        forma([[-60, y0 - 10], [540, y0 + 6], [1140, y0 - 10], [1140, y0 + 500, 1], [-60, y0 + 500, 1]], { cor: escuro(cor, 0.86), lw: 0, vol: 0, h: 0 });
      } else if (/telhados|cidade|fabricas/.test(tipo)) {
        const passo = tipo === 'cidade' ? 96 : 118;
        for (let fila = 1; fila >= 0; fila--) for (let i = -1; i < 13; i++) {
          const k = i - floor(dx / passo) + fila * 50, w = passo * (0.8 + 0.5 * hash(sem, k)), hh = alt * (tipo === 'cidade' ? 0.35 + 0.75 * hash(sem + 2, k) : 0.24 + 0.3 * hash(sem + 2, k)) * (fila ? 1.35 : 0.8), x = i * passo + ((dx % passo) + passo) % passo + fila * 40, c = um([cor, mistura(cor, 'claro', 0.35), mistura(cor, 'escuro', 0.25), mistura(cor, 'meio', 0.5)], hash(sem + 3, k));
          com({ x, y: y0 + 6, sem: k }, () => {
            if (tipo === 'cidade') { forma(ret(-w / 2, -hh, w, hh + 300), { cor: c, lw: 3, vol: 0.12, h: 0.3 }); if (hash(sem, k + 5) > 0.6) forma(ret(-w * 0.2, -hh - 26, w * 0.3, 28), { cor: escuro(c, 0.85), lw: 2.6 }); }
            else { forma(ret(-w / 2, -hh, w, hh + 300), { cor: c, lw: 3, vol: 0.1, h: 0.3 }); const t = hash(sem + 6, k), rf = [[-w * 0.6, -hh, 1], ...(t > 0.6 ? [[0, -hh - w * 0.5, 1]] : t > 0.25 ? [[-w * 0.3, -hh - w * 0.34, 1], [w * 0.3, -hh - w * 0.34, 1]] : [[-w * 0.6, -hh - w * 0.4, 1]]), [w * 0.6, -hh, 1]]; forma(rf, { cor: escuro(c, 0.72), lw: 3, vol: 0.14, mat: 'telha', grao: 20 }); if (tipo === 'fabricas' ? hash(sem, k + 7) > 0.35 : hash(sem, k + 7) > 0.7) { const q = tipo === 'fabricas' ? alt * 0.8 : 34; forma([[w * 0.12, -hh - 8, 1], [w * 0.15, -hh - w * 0.3 - q, 1], [w * 0.29, -hh - w * 0.3 - q, 1], [w * 0.32, -hh - 8, 1]], { cor: escuro(c, 0.8), lw: 2.8, mat: q > 60 ? 'tijolo' : undefined, grao: 14 }); if (o.fumaca !== 0) com({ x: w * 0.22, y: -hh - w * 0.3 - q }, () => fumaca({ h: 130, s: 0.5, sem: k })); } }
            for (let a = 0; a < floor(hh / 34); a++) for (let b = 0; b < 2; b++) if (hash(k * 7 + a, b) > 0.35) golpes([[-w * 0.22 + b * w * 0.4, -hh + 16 + a * 34, PI / 2, 17, 11]], noite() && hash(k + a, b + 4) > 0.45 ? '#ffd98a' : 'marca');
          });
        }
      } else throw Error(`horizonte "${tipo}" não existe. Use ${[...Object.keys(LONGE), 'mar', 'floresta', 'telhados', 'cidade', 'fabricas'].join(', ')}`);
    }));
  }
  const noite = () => /noite|crepusculo|tempestade/.test(HR.nome || '');

  /* ---- chão em perspectiva ---- a marca anda com a câmera, então o passeio tem profundidade de verdade
     terra grama areia neve lajes pedrinhas tabuas ladrilho agua estrada · cor, corLonge, junta (tamanho da peça) */
  function chao(tipo, o = {}) {
    const CH = { terra: 1, grama: 1, areia: 1, neve: 1, lajes: 1, pedrinhas: 1, tabuas: 1, ladrilho: 1, agua: 1, estrada: 1 }; nao(CH, tipo, 'chão');
    const cor = X.cor(o.cor || pal('chao', 'claro')), y = o.y || 0, zF = o.ate || 9000, sem = o.sem ?? 11, a = P3(0, y, zF)[1] - (o.sobe || 0), z0 = cam.z + 70;
    camada('chão ' + tipo, 700); anota('material', { nome: 'chão ' + tipo });
    const Lg = o.corLonge ? X.cor(o.corLonge) : mistura(cor, S.corAr || 'longe', 0.45);
    forma([[-60, a, 1], [1140, a, 1], [1140, H + 60, 1], [-60, H + 60, 1]], { cor, grad: [Lg, cor, cor], lw: 0, vol: 0, h: 0 });
    const b = S.base; S.base = cor;
    const cel = (dx, dz, n, fn) => { const k0 = floor(z0 / dz); for (let k = k0 + n; k >= k0; k--) { const Z = (k + 0.5) * dz, e = cam.f / max(40, Z - cam.z), m = ceil(620 / (dx * e)), i0 = Math.round(cam.x / dx); if (Z > zF) continue; if (dx * e < 7) continue; for (let i = i0 - m; i <= i0 + m; i++) fn((i + 0.5) * dx, Z, e, (((i * 73856093) ^ (k * 19349663)) + sem) | 0, i, k); } };
    const pt = (Xw, Z) => P3(Xw, y, max(z0, Z)), linha = (A, B, w, modo = 'marca') => { const p = pt(...A), q = pt(...B); if (max(p[1], q[1]) < a) return; risco([[p[0], p[1], 1], [q[0], q[1], 1]], clamp(w * p[2], 1, 9), clamp(w * q[2], 0.8, 9), { modo }); };
    /* no chão, todo golpe é achatado: a largura vale, a altura encolhe com a câmera baixa */
    const ach = clamp(-(cam.y - y) / 700, 0.2, 0.6), G = [], L = [];
    if (tipo === 'grama') cel(74, 80, 30, (Xw, Z, e, s) => { const p = pt(Xw + 60 * rs(s, 1), Z + 50 * rs(s, 2)), v = sin(S.t * 1.7 + Xw * 0.01) * 0.12; if (hash(s, 3) < 0.25) return; const h = 30 * e * (0.6 + 0.9 * hash(s, 4)); for (let k = -1; k < 2; k++) (hash(s, 5) > 0.45 ? G : L).push([p[0] + k * 8 * e, p[1], -PI / 2 + k * 0.32 + v, h * (k ? 0.75 : 1), max(1.6, 5.4 * e)]); if (o.flores && hash(s, 6) > 1 - 0.16 * o.flores) flor(p[0], p[1] - h, 6 * e, um(o.coresFlor || ['acento', 'branco'], hash(s, 7))); });
    else if (tipo === 'terra' || tipo === 'estrada') {
      if (tipo === 'estrada') { const w = o.largura || 230; pol3([[-w, y, z0], [w, y, z0], [w, y, zF], [-w, y, zF]], { cor: o.corEstrada || escuro(cor, 0.88), lw: 0, h: 0, vol: 0 }); for (const l of [-1, 1]) for (let k = floor(z0 / 130); k < z0 / 130 + 22; k++) linha([l * (w + 14 * rs(sem + l, k)), k * 130], [l * (w + 14 * rs(sem + l, k + 1)), (k + 1) * 130], 7); for (const l of [-0.42, 0.42]) for (let k = floor(z0 / 90); k < z0 / 90 + 20; k++) if (hash(sem + 5, k) > 0.25) linha([l * w + 8 * rs(k, 3), k * 90], [l * w + 8 * rs(k + 1, 3), k * 90 + 70], 9, 'fundo'); }
      cel(150, 130, 24, (Xw, Z, e, s) => { const p = pt(Xw + 110 * rs(s, 1), Z + 90 * rs(s, 2)), q = hash(s, 3); if (q > 0.8) com({ x: p[0], y: p[1], s: e, sem: s & 4095 }, () => pedrinha(9 + 14 * hash(s, 4))); else if (q > 0.5) G.push([p[0], p[1], 0.04 * rs(s, 5), 60 * e * (0.5 + hash(s, 6)), 6 * e]); else if (q > 0.22) L.push([p[0], p[1], 0.02, 120 * e * (0.4 + hash(s, 7)), 9 * e]); else if (o.mato !== 0 && e > 0.3) com({ x: p[0], y: p[1], s: e, sem: s & 4095 }, () => tufo(26 + 26 * hash(s, 8))); });
    } else if (tipo === 'areia' || tipo === 'neve') cel(210, 90, 30, (Xw, Z, e, s) => { const p = pt(Xw + 80 * rs(s, 1), Z + 40 * rs(s, 2)), l = 150 * e * (0.5 + 0.8 * hash(s, 3)); if (hash(s, 4) < 0.3 || l < 12) return; risco([[p[0] - l * 0.5, p[1]], [p[0] - l * 0.1, p[1] - l * 0.09], [p[0] + l * 0.3, p[1] - l * 0.03], [p[0] + l * 0.5, p[1] + l * 0.05]], 7 * min(1.3, e) + 1, 0.6, { modo: tipo === 'neve' ? 'fundo' : hash(s, 5) > 0.5 ? 'marca' : 'luz', meio: true }); if (hash(s, 6) > 0.7) for (let k = 0; k < 4; k++) G.push([p[0] + l * (0.1 + 0.1 * k), p[1], PI / 2 - 0.5, 12 * e, 3 * e + 0.6]); });
    else if (tipo === 'agua') cel(260, 80, 34, (Xw, Z, e, s) => { const v = S.t * (o.corre ?? 1), p = pt(Xw + 100 * rs(s, 1) + 40 * sin(v * 0.6 + s), Z), l = 200 * e * (0.4 + hash(s, 2)), b = 8 * e * sin(v * 2 + (s % 9)); if (hash(s, 3) < 0.25 || l < 14) return; risco([[p[0] - l / 2, p[1] + b], [p[0] - l * 0.1, p[1] - 8 * e + b], [p[0] + l * 0.2, p[1] + 5 * e], [p[0] + l / 2, p[1] + b]], 9 * min(1.4, e) + 1, 0.6, { modo: hash(s, 4) > 0.42 ? 'luz' : 'marca', meio: true }); });
    else {
      const T = { lajes: [150, 150], pedrinhas: [58, 58], tabuas: [92, 520], ladrilho: [110, 110] }[tipo], dx = (o.junta || T[0]), dz = (o.junta || T[0]) * (T[1] / T[0]);
      cel(dx, dz, tipo === 'pedrinhas' ? 26 : 16, (Xw, Z, e, s, i, k) => {
        const d = tipo === 'ladrilho' ? 0 : tipo === 'tabuas' ? (i % 2) * dz * 0.5 : (k % 2) * dx * 0.5, x0 = Xw - dx / 2 + d * (tipo === 'tabuas' ? 0 : 1), zz = Z - dz / 2 + (tipo === 'tabuas' ? d : 0), j = tipo === 'ladrilho' ? 0 : dx * 0.07, q = n => j * rs(s, n);
        const C4 = [[x0 + q(1), zz + q(2)], [x0 + dx + q(3), zz + q(4)], [x0 + dx + q(5), zz + dz + q(6)], [x0 + q(7), zz + dz + q(8)]].map(p => pt(...p));
        if (C4[0][1] < a - 2) return;
        const v = hash(s, 9), alt = tipo === 'ladrilho' ? (abs(i + k) % 2 ? o.cor2 || escuro(cor, 0.8) : null) : v > 0.7 ? 'fundo' : v < 0.2 ? 'luz' : null;
        if (alt) mancha(C4.map(p => [p[0], p[1], 1]), alt, tipo === 'ladrilho' ? 1 : 0.75);
        const lw = clamp((tipo === 'tabuas' ? 5 : 6) * e, 0.9, 7);
        risco([[...C4[3].slice(0, 2), 1], [...C4[0].slice(0, 2), 1], [...C4[1].slice(0, 2), 1]], lw, lw, { modo: 'marca' });
        if (e > 0.5 && tipo !== 'ladrilho') { if (tipo === 'tabuas') for (let n = 0; n < 2; n++) { const A = pt(x0 + dx * (0.25 + 0.4 * n), zz + dz * 0.1 * hash(s, 10 + n)), B = pt(x0 + dx * (0.28 + 0.4 * n), zz + dz * (0.5 + 0.4 * hash(s, 12 + n))); risco([A.slice(0, 2), B.slice(0, 2)], 3 * e, 0.8, { modo: 'marca' }); } else { G.push([C4[1][0] - dx * 0.3 * e, C4[1][1] - 5 * e, 0.05, dx * 0.24 * e, 4 * e]); if (v > 0.45 && v < 0.62) L.push([C4[3][0] + 10 * e, C4[3][1] + 7 * e, 0, dx * 0.5 * e, 4 * e]); if (tipo === 'lajes' && hash(s, 14) > 0.72 && o.mato !== 0) com({ x: C4[0][0], y: C4[0][1], s: e, sem: s & 4095 }, () => tufo(24)); } }
      });
    }
    /* perto da câmera a peça fica enorme: entra o miúdo (gravilha, lasca, tufo), para o terço de baixo não virar cor lisa */
    if (tipo !== 'agua') cel(46, 34, floor(620 / 34), (Xw, Z, e, s) => {
      if (e < 0.95) return;
      const p = pt(Xw + 40 * rs(s, 21), Z + 28 * rs(s, 22)), q = hash(s, 23), mole = /grama|terra|estrada|lajes|pedrinhas/.test(tipo);
      if (p[1] > H + 60 || p[0] < -60 || p[0] > W + 60) return;
      if (tipo === 'grama') { if (q > 0.35) for (let k = -2; k < 3; k++) (q > 0.68 ? G : L).push([p[0] + k * 5 * e, p[1], -PI / 2 + k * 0.24 + 0.1 * rs(s, k + 30), 26 * e * (0.5 + 0.7 * hash(s, k + 35)), 4.4 * e]); return; }
      if (q > 0.86 && mole) com({ x: p[0], y: p[1], s: e, sem: s & 4095 }, () => (hash(s, 24) > 0.45 ? pedrinha(4 + 6 * hash(s, 25)) : tufo(16 + 14 * hash(s, 26))));
      else if (q > 0.62) G.push([p[0], p[1], (tipo === 'tabuas' ? -PI / 2 : 0.1) + 0.25 * rs(s, 27), 20 * e * (0.4 + hash(s, 28)), 3 * e]);
      else if (q > 0.45) L.push([p[0], p[1], tipo === 'tabuas' ? -PI / 2 : 0.05, 34 * e * (0.4 + hash(s, 29)), 4 * e]);
      else if (q < 0.05 && /lajes|ladrilho|terra/.test(tipo)) { let x = p[0], y0 = p[1], a0 = hash(s, 30) * 3; const P = [[x, y0, 1]]; for (let k = 0; k < 4; k++) { a0 += rs(s, 31 + k); x += cos(a0) * 26 * e; y0 += sin(a0) * 12 * e; P.push([x, y0, 1]); } risco(P, 3.4 * e, 0.6, { modo: 'marca' }); }
    });
    golpes(L, 'luz'); golpes(G, 'marca');
    S.base = b;
  }

  /* ---- sombra e montagem ---- */
  /* a silhueta de fn deitada no chão, para o lado da luz e do tamanho da hora */
  function sombra(X0, Z, larg = 60, fn, forca) {
    if (Z - cam.z < 60) return;
    const [x, y, s] = P3(X0, 0, Z), f = forca ?? HR.forca, c = HR.comp * LADO;
    tom(elipse(x + larg * 0.25 * s * c, y + 2 * s, larg * 1.05 * s, larg * 0.24 * s, 12), min(0.9, f * 1.2));
    if (fn && HR.comp > 0.2) com({ x, y: y - 2 * s, s, k: -c / 0.24, sy: -0.24 }, () => X.sombraDe(f * 0.85, fn));
  }
  /* itens: [x, z, fn, largura da sombra (0 = sem), { chapada: 1 }]. O que está mais longe sai primeiro */
  function poe(itens) {
    const L = itens.filter(Boolean).filter(i => i[1] - cam.z > 60).sort((a, b) => b[1] - a[1]);
    for (const [x, z, fn, l = 60, o = {}] of L) if (l) sombra(x, z, l, o.chapada ? null : fn, o.forca);
    for (const [x, z, fn] of L) { camada('peça', z); em3(x, 0, z, fn); }
  }
  /* luz que entra: facho de janela ou de lampião. x, y no quadro */
  function facho(P, c = '#ffe6ae', f = 0.3) { mancha(P.map(q => [q[0], q[1], 1]), c, f, 'soft-light'); mancha(P.map(q => [q[0], q[1], 1]), c, f * 0.45); }
  function brilho(x, y, r, c = '#ffd98a', f = 0.5) { if (S.silh) return; for (let i = 4; i > 0; i--) mancha(elipse(x, y, (r * i) / 4, (r * i) / 4, 14), c, f / 4); }

  /* ---- plantas ---- */
  const tufo = (h = 30) => { if (S.silh) return; const v = sin(S.t * 1.8 + S.sem) * 0.1; golpes([...Array(6)].map((_, i) => [(i - 2.5) * h * 0.13, 0, -PI / 2 + (i - 2.5) * 0.2 + v, h * (0.6 + 0.6 * hash(S.sem, i)), max(2.4, h * 0.13)]), pal('mato', 'marca')); golpes([[-h * 0.1, 0, -PI / 2 - 0.2 + v, h * 0.9, 3], [h * 0.2, 0, -PI / 2 + 0.3 + v, h * 0.7, 3]], 'marca'); };
  const pedrinha = r => forma([[-r, 0], [-r * 0.8, -r * 0.6], [-r * 0.1, -r * 0.86], [r * 0.7, -r * 0.6], [r, 0], [0, r * 0.16]], { cor: mistura('meio', S.base, 0.4), lw: 3, vol: 0.32, h: 0.6 });
  const flor = (x, y, r, c = 'acento') => { for (let i = 0; i < 5; i++) mancha(elipse(x + cos(i * 1.257) * r * 0.8, y + sin(i * 1.257) * r * 0.8, r * 0.62, r * 0.62, 6), c); mancha(elipse(x, y, r * 0.5, r * 0.5, 6), '#f2c14a'); };
  function copa(r, y, cor, sem, hh = 0.86) { const n = 11; forma([...Array(n * 3)].map((_, i) => { const a = (i / (n * 3)) * TAU, k = 1 + 0.13 * sin(i * 2.094) + 0.16 * rs(sem, i * 0.31) + 0.012 * sin(S.t * 1.6 + i); return [cos(a) * r * k, y + sin(a) * r * hh * k]; }), { cor, lw: 4.6, vol: 0.24, h: 1, mat: 'folha', grao: max(20, r * 0.2) }); }
  function pinheiro(h, cor, sem) { forma(ret(-h * 0.03, -h * 0.2, h * 0.06, h * 0.2), { cor: 'escuro', lw: 3 }); for (let i = 0; i < 4; i++) { const y = -h * (0.14 + 0.2 * i), w = h * (0.3 - 0.056 * i), v = sin(S.t * 1.4 + i + sem) * h * 0.006; forma([[-w, y], [-w * 0.62, y - h * 0.06, 1], [-w * 0.3, y - h * 0.2], [v, y - h * 0.32, 1], [w * 0.3, y - h * 0.2], [w * 0.62, y - h * 0.06, 1], [w, y], [w * 0.4, y + h * 0.03, 1], [0, y - h * 0.005], [-w * 0.45, y + h * 0.03, 1]], { cor, lw: 3.6, vol: 0.2, h: 1 }); if (h * S.esc > 90) golpes([...Array(7)].map((_, k) => [lerp(-w * 0.6, w * 0.7, k / 6), y - h * 0.05 - (k % 2) * h * 0.05, PI / 2 + (k - 3) * 0.12, h * 0.07, 4]), 'marca'); } }
  /* tipo: copa pinheiro palmeira seca chorao fina · h altura · cor da folha · corTronco */
  function arvore(o = {}) {
    const tipo = o.tipo || 'copa', h = o.h || 420, sem = o.sem ?? 1, cor = o.cor || pal('mato', 'acento'), ct = o.corTronco || pal('madeira', 'escuro'), v = sin(S.t * 1.1 + sem) * h * 0.012;
    nao({ copa: 1, pinheiro: 1, palmeira: 1, seca: 1, chorao: 1, fina: 1 }, tipo, 'árvore');
    if (tipo === 'pinheiro') return pinheiro(h, cor, sem);
    const inc = rs(sem, 1) * h * 0.09, w = h * (tipo === 'palmeira' ? 0.035 : tipo === 'fina' ? 0.03 : 0.06), alto = tipo === 'palmeira' ? h * 0.92 : h * 0.62;
    const galho = (x, y, a, l, g, n) => { const m = [x + cos(a) * l * 0.55 + rs(sem + n, 3) * l * 0.1, y + sin(a) * l * 0.55], e = [x + cos(a + 0.12 * rs(sem, n)) * l + v * 0.6, y + sin(a) * l], nx = -sin(a), ny = cos(a); forma([[x + nx * g, y + ny * g], [m[0] + nx * g * 0.7, m[1] + ny * g * 0.7], [e[0] + nx * g * 0.3, e[1] + ny * g * 0.3], [e[0] - nx * g * 0.3, e[1] - ny * g * 0.3], [m[0] - nx * g * 0.7, m[1] - ny * g * 0.7], [x - nx * g, y - ny * g]], { cor: ct, lw: 4.2, vol: 0.24, h: 1 }); if (n < (tipo === 'seca' ? 3 : 1)) for (const l2 of [-1, 1]) galho(e[0], e[1], a + l2 * (0.45 + 0.25 * hash(sem + n, l2 + 7)), l * 0.66, g * 0.52, n + 1); };
    if (tipo !== 'palmeira') galho(inc * 0.9, -alto * 0.8, -PI / 2 - 0.55, h * 0.3, w * 0.55, 0), galho(inc, -alto * 0.84, -PI / 2 + 0.5, h * 0.3, w * 0.55, 0);
    forma([[-w * 2, 6], [-w * 1.1, -h * 0.05], [-w * 0.8 + inc * 0.5, -alto * 0.5], [-w * 0.6 + inc, -alto], [w * 0.6 + inc, -alto], [w * 0.9 + inc * 0.5, -alto * 0.5], [w * 1.2, -h * 0.05], [w * 2.3, 6], [w * 0.4, -h * 0.01]], { cor: ct, lw: 5, vol: 0.28, h: 1, mat: 'tronco', grao: w * 0.45 });
    if (tipo === 'copa' || tipo === 'fina') { const r = h * (tipo === 'fina' ? 0.16 : 0.27); com({ x: inc + v }, () => { if (tipo === 'fina') { copa(r, -h * 0.72, cor, sem, 1.9); return; } copa(r * 0.8, -h * 0.62, escuro(cor, 0.84), sem + 1); com({ x: -r * 0.72 }, () => copa(r * 0.74, -h * 0.7, cor, sem + 2)); com({ x: r * 0.7 }, () => copa(r * 0.7, -h * 0.74, cor, sem + 3)); copa(r * 0.86, -h * 0.86, claro(cor, 0.08), sem + 4); if (o.fruta) for (let i = 0; i < 9; i++) forma(elipse(r * 1.3 * rs(sem, i + 30), -h * 0.76 + r * 0.7 * rs(sem, i + 40), h * 0.022, h * 0.022, 8), { cor: o.fruta, lw: 2.8, vol: 0.3, h: 0 }); }); }
    if (tipo === 'palmeira') for (let i = 0; i < 8; i++) { const a = -PI / 2 + (i - 3.5) * 0.56, l = h * 0.4, x = inc + v, y = -alto, q = (u, c) => [x + cos(a) * l * u, y + sin(a) * l * u * 0.8 + l * 0.62 * u * u + c]; forma([q(0, 0), q(0.3, -l * 0.07), q(0.65, -l * 0.07), q(1, 0), q(0.7, l * 0.07), q(0.3, l * 0.06)], { cor: i % 2 ? cor : escuro(cor, 0.86), lw: 3.8, vol: 0.2, h: 0.6 }); golpes([0.25, 0.4, 0.55, 0.7, 0.85].map(u => [...q(u, 0), PI / 2 + cos(a) * 0.5, l * 0.13, 3.6]), 'marca'); }
    if (tipo === 'chorao') { copa(h * 0.26, -h * 0.74, escuro(cor, 0.86), sem, 0.7); com({ x: h * 0.05 }, () => copa(h * 0.2, -h * 0.82, cor, sem + 2, 0.7)); for (let i = 0; i < 17; i++) { const x = inc + (i - 8) * h * 0.043, y = -h * (0.86 - 0.0032 * (i - 8) ** 2), l = h * (0.42 + 0.22 * hash(sem, i)), b = v * 2 + sin(S.t * 1.3 + i) * h * 0.012; risco([[x, y], [x + (i - 8) * h * 0.008, y + l * 0.5], [x + (i - 8) * h * 0.01 + b, y + l]], h * 0.03, 2, { modo: i % 3 ? cor : escuro(cor, 0.8) }); risco([[x, y], [x + (i - 8) * h * 0.008, y + l * 0.5], [x + (i - 8) * h * 0.01 + b, y + l]], 3, 1, { modo: 'marca' }); } }
  }
  /* moita: r largura · flor cor das flores */
  const moita = (o = {}) => { const r = o.r || 90, c = o.cor || pal('mato', 'acento'), s = o.sem ?? 1; com({ x: -r * 0.55 }, () => copa(r * 0.55, -r * 0.34, escuro(c, 0.86), s)); com({ x: r * 0.5 }, () => copa(r * 0.5, -r * 0.3, escuro(c, 0.9), s + 1)); copa(r * 0.66, -r * 0.46, c, s + 2); if (o.flor) for (let i = 0; i < 8; i++) flor(r * 0.9 * rs(s, i + 5), -r * (0.15 + 0.7 * hash(s, i + 15)), r * 0.06, o.flor); };
  const vaso = (o = {}) => { const s = o.sem ?? 1, h = o.h || 60; for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.3 + sin(S.t * 1.5 + i) * 0.04, l = h * (0.9 + 0.5 * hash(s, i)), x = sin(a) * l, y = -h - cos(a) * l; forma([[0, -h], [x * 0.4 - 7, lerp(-h, y, 0.55)], [x, y, 1], [x * 0.6 + 7, lerp(-h, y, 0.5)]], { cor: o.folha || pal('mato', 'acento'), lw: 3, vol: 0.2 }); } if (o.flor) flor(0, -h * 2.3, h * 0.16, o.flor); forma([[-h * 0.5, -h, 1], [h * 0.5, -h, 1], [h * 0.36, 0, 1], [-h * 0.36, 0, 1]], { cor: o.cor || pal('telha', 'acento'), lw: 4, vol: 0.26, h: 1 }); forma(ret(-h * 0.56, -h * 1.1, h * 1.12, h * 0.2), { cor: o.cor || pal('telha', 'acento'), lw: 4 }); };
  function fumaca(o = {}) { if (S.silh) return; const h = o.h || 220, c = o.cor || mistura('claro', S.corAr || 'longe', 0.4), n = 4; for (let i = 0; i < n; i++) { const u = (S.t * 0.16 + i / n + (o.sem || 0) * 0.13) % 1, r = (12 + 46 * u) * (o.s || 1) * (u > 0.75 ? (1 - u) * 4 : 1); if (r > 3) com({ x: sin(u * 5 + i) * 22 + h * 0.3 * u * u * LADO, y: -u * h }, () => { forma(elipse(0, 0, r, r * 0.84, 10).map(([x, y], k) => [x * (1 + 0.12 * (k % 2)), y]), { cor: c, lw: 3 * (1 - u * 0.6), vol: 0.2, h: 0.5 }); }); } }

  /* ---- construção ---- fachada com lado: a face virada para a sombra dá volume
     w, h, andares · parede e telhado (tipo) · mat: pedra tijolo reboco madeira palha metal · lado: quanto da lateral aparece
     porta: tabuas arco dupla vao nenhuma · janela: folhas arco redonda fresta vidro · extras: chamine placa varal lampiao vaso
     trepadeira escada toldo sacada lenha antena estaca remendo · quem: fn desenhada na janela · acesa */
  const TELHADO = { duasAguas: 1, quatroAguas: 1, meiaAgua: 1, palha: 1, mansarda: 1, cone: 1, cupula: 1, laje: 1, dente: 1 };
  function janela(x, y, w, h, o = {}) {
    const t = o.tipo || 'folhas', c = o.cor || pal('madeira', 'escuro'), mo = o.moldura || 'claro', ac = o.acesa ?? noite(), fundo = ac ? '#ffcf7a' : o.fundo || mistura('escuro', S.corSombra || '#223', 0.35);
    const boca = t === 'redonda' ? elipse(x + w / 2, y + h / 2, w * 0.5, w * 0.5, 12) : t === 'arco' ? [[x, y + h, 1], [x, y + w * 0.4], [x + w * 0.2, y + w * 0.08], [x + w / 2, y - w * 0.04], [x + w * 0.8, y + w * 0.08], [x + w, y + w * 0.4], [x + w, y + h, 1]] : t === 'fresta' ? ret(x + w * 0.3, y, w * 0.4, h) : ret(x, y, w, h), cx = x + w / 2, cy = y + h / 2;
    if (o.moldura !== 0) forma(boca.map(p => [cx + (p[0] - cx) * 1.24, cy + (p[1] - cy) * 1.16, p[2]]), { cor: mo, lw: 4, vol: 0.1, h: 0.5 });
    forma(boca, { cor: fundo, lw: 3.6, vol: 0, h: 0, dentro: () => { if (o.quem) o.quem(cx, y + h); else if (!ac) golpes([[x + w * 0.2, y + h * 0.7, -1, h * 0.5, 5], [x + w * 0.36, y + h * 0.78, -1, h * 0.36, 4]], claro(fundo, 0.3)); if (o.cortina !== 0 && hash(o.sem || 1, 3) > 0.45) for (const l of [0, 1]) forma([[x + w * l, y, 1], [x + w * (l ? 0.62 : 0.38), y, 1], [x + w * (l ? 0.72 : 0.28) + sin(S.t + l) * 2, y + h * 0.5], [x + w * (l ? 0.8 : 0.2), y + h, 1], [x + w * l, y + h, 1]], { cor: o.corCortina || 'claro', lw: 2.6, vol: 0.1, h: 0.4 }); } });
    if (/vidro|arco|redonda/.test(t) || o.cruz) { risco([[cx, y], [cx, y + h]], 4.4, 4.4, { modo: mo }); risco([[x, cy], [x + w, cy]], 4.4, 4.4, { modo: mo }); }
    if (t === 'folhas') for (const l of [-1, 1]) { const a = l < 0 ? x : x + w, b = a + l * w * 0.5; forma([[a, y, 1], [b, y - h * 0.05, 1], [b, y + h * 1.05, 1], [a, y + h, 1]], { cor: c, lw: 3.6, vol: 0.14, h: 0.6 }); for (let i = 1; i < 6; i++) risco([[a + l * w * 0.07, y + (h * i) / 6], [b - l * w * 0.07, y + (h * i) / 6]], 3, 2.6, { modo: escuro(c, 0.55) }); }
    if (t !== 'redonda' && t !== 'fresta') forma([[x - w * 0.2, y + h, 1], [x + w * 1.2, y + h, 1], [x + w * 1.14, y + h + 9, 1], [x - w * 0.14, y + h + 9, 1]], { cor: mo, lw: 3.4 });
    if (o.floreira) { forma([[x - w * 0.06, y + h - 4, 1], [x + w * 1.06, y + h - 4, 1], [x + w, y + h + 16, 1], [x, y + h + 16, 1]], { cor: pal('telha', 'acento'), lw: 3.4 }); for (let i = 0; i < 6; i++) { const u = x + (w * (i + 0.5)) / 6; golpes([[u, y + h - 2, -PI / 2 + rs(i, 4) * 0.5, 15, 5]], pal('mato', 'marca')); flor(u + 3 * rs(i, 5), y + h - 15 - 6 * hash(i, 6), 4.6, o.floreira === true ? 'acento' : o.floreira); } }
  }
  function porta(x, w, h, o = {}) {
    const t = o.tipo || 'tabuas', c = o.cor || pal('madeira', 'escuro'), P = t === 'arco' ? [[x, 0, 1], [x, -h * 0.72], [x + w * 0.16, -h * 0.92], [x + w / 2, -h], [x + w * 0.84, -h * 0.92], [x + w, -h * 0.72], [x + w, 0, 1]] : ret(x, -h, w, h);
    if (t === 'nenhuma') return;
    forma(P.map(p => [x + w / 2 + (p[0] - x - w / 2) * 1.2, p[1] * (p[1] < 0 ? 1.07 : 1), p[2]]), { cor: o.moldura || 'claro', lw: 4, vol: 0.06, mat: o.moldura ? undefined : 'pedra', grao: 26 });
    forma(P, { cor: t === 'vao' ? mistura('escuro', '#101018', 0.4) : c, lw: 4.2, vol: t === 'vao' ? 0 : 0.1, h: t === 'vao' ? 0 : 0.6, mat: t === 'vao' ? undefined : 'madeira', deita: 1, grao: w * (t === 'dupla' ? 0.25 : 0.33), dentro: o.dentro });
    if (t === 'vao') return;
    if (t === 'dupla') risco([[x + w / 2, 0], [x + w / 2, -h]], 5, 5);
    if (t === 'tabuas') for (const y of [0.22, 0.76]) forma(ret(x + 3, -h * y - 5, w - 6, 10), { cor: escuro(c, 0.8), lw: 2.6, vol: 0 });
    forma(elipse(x + w * (t === 'dupla' ? 0.58 : 0.82), -h * 0.47, 4.6, 4.6, 7), { cor: '#d8b45a', lw: 2.4, vol: 0.3, h: 0 });
  }
  function casa(o = {}) {
    const sem = o.sem ?? 1, r = k => hash(sem * 23 + 5, k), an = o.andares || (r(1) > 0.72 ? 2 : 1), w = o.w || 230 + 130 * r(2), hA = o.hA || 200 + 40 * r(3), h = o.h || hA * an, tel = o.telhado || um(Object.keys(TELHADO).slice(0, 5), r(4)), mat = o.mat || o.parede || um(['reboco', 'pedra', 'madeira', 'tijolo'], r(5)), cor = o.cor || um([pal('parede', 'claro'), 'claro', 'meio', mistura('acento', 'claro', 0.55)], r(6)), ct = o.corTelhado || pal('telha', 'acento'), ld = o.lado ?? 0.32 + 0.2 * r(7), l = o.vira || LADO, d = w * ld, sobe = d * 0.16;
    nao(TELHADO, tel, 'telhado');
    const ex = o.extras || ['chamine', 'vaso', 'lampiao', 'trepadeira', 'lenha', 'toldo', 'escada', 'remendo'].filter((_, i) => r(20 + i) > 0.62), tem = n => ex.includes(n), base = tem('estaca') ? -90 : 0;
    com({ sem: sem + 300, sx: 1 }, () => {
      if (tem('estaca')) { for (const x of [-w * 0.44, -w * 0.1, w * 0.24, w * 0.46]) forma([[x - 9, -96, 1], [x + 9, -96, 1], [x + 7, 8, 1], [x - 8, 8, 1]], { cor: pal('madeira', 'escuro'), lw: 4, vol: 0.3, mat: 'tronco', grao: 8 }); risco([[-w * 0.44, -70], [-w * 0.1, -12]], 8, 8, { modo: pal('madeira', 'escuro') }); }
      com({ y: base }, () => {
        const x0 = -w / 2, x1 = w / 2, corL = escuro(cor, 0.74), topo = { duasAguas: 0.42, palha: 0.52, quatroAguas: 0.34, mansarda: 0.4, meiaAgua: 0.24, cone: 0.8, cupula: 0.46, laje: 0.05, dente: 0.24 }[tel] * w, B = l > 0 ? x1 : x0;
        /* lateral, na sombra */
        forma([[B, 0, 1], [B + l * d, -sobe, 1], [B + l * d, -h - sobe * 0.4, 1], [B, -h, 1]], { cor: corL, lw: 5, vol: 0, h: 0.8, mat, grao: o.grao, gasto: o.gasto, dentro: () => { if (d > 60) janela(B + l * d * 0.5 - 16, -h * 0.62, 32, 48, { tipo: 'vidro', sem: sem + 9, moldura: escuro('claro', 0.8), cortina: 0 }); } });
        if (tel === 'duasAguas') forma([[B, -h, 1], [B + l * d, -h - sobe * 0.4, 1], [B + l * d - l * w * 0.5, -h - topo - sobe * 0.4, 1], [0, -h - topo, 1]], { cor: escuro(ct, 0.8), lw: 5, vol: 0, mat: 'telha' });
        const F = ret(x0, -h, w, h);
        forma(tel === 'duasAguas' ? [[x0, 0, 1], [x0, -h, 1], [0, -h - topo, 1], [x1, -h, 1], [x1, 0, 1]] : tel === 'dente' ? [[x0, 0, 1], [x0, -h - topo * 0.4, 1], ...[...Array(5)].flatMap((_, i) => [[lerp(x0, x1, i / 5), -h - topo, 1], [lerp(x0, x1, i / 5 + 0.13), -h - topo, 1], [lerp(x0, x1, i / 5 + 0.13), -h - topo * 0.4, 1], [lerp(x0, x1, (i + 1) / 5), -h - topo * 0.4, 1]]), [x1, 0, 1]] : F, { cor, lw: 5.4, vol: 0.05, h: 0.7, mat, grao: o.grao, gasto: o.gasto, dentro: () => {
          /* pé de parede sujo e sombra do beiral: é o que assenta a casa no chão */
          mancha([[x0, 0, 1], [x0, -h * 0.07], [0, -h * 0.05 - 8 * r(40)], [x1, -h * 0.09], [x1, 0, 1]], 'fundo', 1); if (tel !== 'dente') mancha([[x0, -h, 1], [x1, -h, 1], [x1, -h + 20, 1], [x0, -h + 28, 1]], escuro(cor, 0.66), 0.8);
        } });
        if (tel === 'duasAguas' && w > 150) janela(-17, -h - topo * 0.52, 34, 34, { tipo: 'redonda', sem });
        /* vãos: cada andar com ritmo próprio */
        const pw = min(78, w * 0.27), ph = min(hA * 0.74, 168), px = r(8) > 0.5 ? x0 + w * 0.12 : x1 - w * 0.12 - pw, tj = o.janela || um(['folhas', 'vidro', 'arco', 'folhas'], r(9)), fl = o.floreira ?? (r(12) > 0.6 && 'acento');
        porta(px, pw, ph, { tipo: o.porta || um(['tabuas', 'arco', 'dupla'], r(10)), cor: o.corPorta || um([pal('madeira', 'escuro'), 'acento', 'escuro'], r(11)), dentro: o.dentroPorta });
        for (let a = 0; a < an; a++) { const y = -hA * a - hA * 0.72, n = a ? (w > 250 ? 3 : 2) : 1, jw = min(54, w * 0.17), jh = min(70, hA * 0.34); for (let i = 0; i < n; i++) { const x = a ? lerp(x0 + w * 0.16, x1 - w * 0.16 - jw, n > 1 ? i / (n - 1) : 0.5) : px < 0 ? x1 - w * 0.22 - jw : x0 + w * 0.2; janela(x, y, jw, jh, { tipo: tj, sem: sem + a * 5 + i, floreira: i === (a ? 1 : 0) && fl, quem: o.quem && a === an - 1 && i === 0 ? o.quem : undefined, acesa: o.acesa, cor: o.corPorta }); } if (a) forma(ret(x0 - 5, -hA * a - 7, w + 10, 13), { cor: mistura(cor, 'escuro', 0.3), lw: 3.6 }); }
        if (tem('remendo')) com({ x: lerp(x0, x1, 0.4), y: -h * 0.82, r: 0.08 }, () => { forma(ret(-24, -14, 48, 28), { cor: pal('madeira', 'escuro'), lw: 3, mat: 'madeira', grao: 14 }); });
        /* telhado, com beiral que passa da parede */
        const b = 24, T = { palha: [[x0 - b - 8, -h + 26], [x0 - b, -h - 6], [x0 + w * 0.2, -h - topo * 0.76], [0, -h - topo], [x1 - w * 0.2, -h - topo * 0.76], [x1 + b, -h - 6], [x1 + b + 8, -h + 26], [x1 * 0.5, -h + 14], [0, -h + 22], [x0 * 0.5, -h + 13]], quatroAguas: [[x0 - b, -h + 6, 1], [x0 + w * 0.24, -h - topo, 1], [x1 - w * 0.24, -h - topo, 1], [x1 + b, -h + 6, 1]], mansarda: [[x0 - b * 0.6, -h + 6, 1], [x0 + 4, -h - topo * 0.72, 1], [x0 + w * 0.2, -h - topo, 1], [x1 - w * 0.2, -h - topo, 1], [x1 - 4, -h - topo * 0.72, 1], [x1 + b * 0.6, -h + 6, 1]], meiaAgua: [[x0 - b, -h + 10 - (l > 0 ? 0 : topo), 1], [x1 + b, -h + 10 - (l > 0 ? topo : 0), 1], [x1 + b, -h - 12 - (l > 0 ? topo : 0), 1], [x0 - b, -h - 12 - (l > 0 ? 0 : topo), 1]], cone: [[x0 - b, -h + 8], [0, -h + 22], [x1 + b, -h + 8], [x1 * 0.4, -h - topo * 0.62], [0, -h - topo, 1], [x0 * 0.4, -h - topo * 0.62]], cupula: [[x0, -h, 1], [x0 * 0.96, -h - topo * 0.5], [x0 * 0.5, -h - topo * 0.92], [0, -h - topo], [x1 * 0.5, -h - topo * 0.92], [x1 * 0.96, -h - topo * 0.5], [x1, -h, 1]], laje: [[x0 - 10, -h + 4, 1], [x1 + 10, -h + 4, 1], [x1 + 10, -h - 16, 1], [x0 - 10, -h - 16, 1]] }[tel];
        const matT = o.matTelhado || (tel === 'palha' ? 'palha' : tel === 'laje' ? undefined : tel === 'cupula' ? 'metal' : 'telha');
        if (T && /quatro|mansarda|palha/.test(tel)) forma([[B + l * b * 0.6, -h + 4, 1], [B + l * (d + b), -h - sobe * 0.5 + 6, 1], [B + l * d - l * w * 0.16, -h - topo * 0.9 - sobe * 0.4, 1], [B - l * w * 0.24, -h - topo, 1]], { cor: escuro(ct, 0.76), lw: 5, vol: 0, mat: matT });
        if (tem('chamine')) { const x = l * -w * 0.22, y = -h - topo * 0.6; forma(ret(x - 17, y - 74, 34, 86), { cor: mistura('meio', ct, 0.4), lw: 4.4, vol: 0.24, mat: 'tijolo', grao: 12 }); forma(ret(x - 22, y - 80, 44, 13), { cor: 'claro', lw: 3.6 }); com({ x, y: y - 82 }, () => fumaca({ sem })); }
        if (T) forma(T, { cor: ct, lw: 5.6, vol: 0.12, h: 0.9, mat: matT });
        else if (tel === 'duasAguas') { for (const q of [-1, 1]) forma([[0, -h - topo - 20, 1], [q * (w / 2 + b), -h + 10, 1], [q * (w / 2 + b), -h - 10, 1], [0, -h - topo - 42, 1]].slice(0, 4), { cor: q * l > 0 ? escuro(ct, 0.9) : claro(ct, 0.08), lw: 4.6, vol: 0.2 }); }
        if (tel === 'meiaAgua') golpes([...Array(9)].map((_, i) => { const u = (i + 0.5) / 9; return [lerp(x0, x1, u), -h - 10 - topo * (l > 0 ? u : 1 - u), PI / 2, 20, 4]; }), 'marca');
        /* o que conta quem mora ali */
        if (tem('antena')) { risco([[w * 0.2, -h - topo * 0.6], [w * 0.2, -h - topo - 90]], 5, 4); for (let i = 0; i < 3; i++) risco([[w * 0.2 - 26 + i * 6, -h - topo - 84 + i * 16], [w * 0.2 + 26 - i * 6, -h - topo - 84 + i * 16]], 4, 4); }
        if (tem('trepadeira')) { const X0 = px < 0 ? x1 - 14 : x0 + 14, s = px < 0 ? -1 : 1; for (let i = 0; i < 26; i++) { const u = i / 26, x = X0 + s * (18 * hash(sem, i) + 26 * u * hash(i, 9)), y = -h * 0.96 * u; com({ x, y, r: rs(sem, i) * 2 }, () => forma([[-9, 0], [0, -8], [11, 0, 1], [0, 8]], { cor: i % 3 ? pal('mato', 'acento') : escuro(pal('mato', 'acento'), 0.8), lw: 2.6, vol: 0.2, h: 0 })); } }
        if (tem('toldo')) { const c = o.corToldo || 'acento'; for (let i = 0; i < 5; i++) { const a = px - 16 + ((pw + 32) * i) / 5, b2 = px - 16 + ((pw + 32) * (i + 1)) / 5, e = 10; forma([[lerp(a, px + pw / 2, 0.14), -ph - 34, 1], [lerp(b2, px + pw / 2, 0.14), -ph - 34, 1], [b2 + e * (i - 1.5) * 0.4, -ph + 6, 1], [(a + b2) / 2, -ph + 15], [a + e * (i - 2.5) * 0.4, -ph + 6, 1]], { cor: i % 2 ? 'branco' : c, lw: 3.4, vol: 0.1 }); } }
        if (tem('lampiao')) { const x = px < 0 ? px + pw + 20 : px - 20; com({ x, y: -ph * 0.98 }, () => { risco([[0, -16], [0, 0]], 5, 5); if (noite()) brilho(0, 14, 90); forma([[-9, 0, 1], [9, 0, 1], [12, 26, 1], [-12, 26, 1]], { cor: noite() ? '#ffe08a' : 'claro', lw: 3.4, vol: 0.1, h: 0 }); }); }
        if (tem('placa')) com({ x: px < 0 ? x1 - w * 0.2 : x0 + w * 0.2, y: -hA * 0.96 }, () => com({ r: sin(S.t * 1.4) * 0.05 }, () => { risco([[-26, -4], [-26, 10]], 4, 4); risco([[26, -4], [26, 10]], 4, 4); forma(ret(-44, 8, 88, 42), { cor: pal('madeira', 'meio'), lw: 4, mat: 'madeira', grao: 21 }); if (o.placa) X.letra(o.placa, 0, 30, min(30, 130 / o.placa.length), { cor: 'branco' }); }));
        if (tem('sacada') && an > 1) { forma(ret(-w * 0.36, -hA - 4, w * 0.72, 14), { cor: 'claro', lw: 4 }); for (let i = 0; i <= 9; i++) risco([[-w * 0.34 + (w * 0.68 * i) / 9, -hA], [-w * 0.34 + (w * 0.68 * i) / 9, -hA - 46]], 4.6, 4.6); risco([[-w * 0.36, -hA - 48], [w * 0.36, -hA - 48]], 7, 7); }
        if (tem('varal')) com({ x: B + l * d, y: -h * 0.7 }, () => varal({ l: 190 * l, sem }));
      });
      if (tem('escada') || tem('estaca')) for (let i = 0; i < (tem('estaca') ? 5 : 2); i++) forma(ret(-w * 0.32 - 6 - i * 4, base + i * 19 - (tem('estaca') ? 0 : 0) - (tem('estaca') ? 0 : 19) + (tem('estaca') ? 0 : 0), w * 0.36 + i * 8, 19), { cor: 'meio', lw: 4, vol: 0.1, h: 0.5 });
      if (tem('vaso')) com({ x: w * 0.42, y: 6 }, () => vaso({ sem, h: 44 }));
      if (tem('lenha')) com({ x: -w * 0.44, y: 4 }, () => objetos.lenha({ s: 0.7 }));
    });
  }
  const varal = (o = {}) => { const l = o.l || 260, n = o.n || 4, s = o.sem ?? 1, q = u => [l * u, 34 * 4 * u * (1 - u)]; risco([...Array(9)].map((_, i) => q(i / 8)), 3.6, 3.6); for (let i = 0; i < n; i++) { const u = (i + 0.7) / (n + 0.4), [x, y] = q(u), v = sin(S.t * 2.2 + i) * 9, w = 26 + 12 * hash(s, i), h = 50 + 34 * hash(s, i + 9), c = um(['acento', 'branco', 'claro', 'meio'], hash(s, i + 19)); forma(hash(s, i + 4) > 0.5 ? [[x - w, y, 1], [x + w, y, 1], [x + w + 14, y + 26, 1], [x + w * 0.7, y + 30, 1], [x + w * 0.8 + v, y + h], [x - w * 0.8 + v, y + h + 3], [x - w * 0.7, y + 30, 1], [x - w - 14, y + 26, 1]] : [[x - w * 0.8, y, 1], [x + w * 0.8, y, 1], [x + w * 0.8 + v, y + h, 1], [x + v, y + h + 5], [x - w * 0.8 + v, y + h, 1]], { cor: c, lw: 3.6, vol: 0.14, h: 0.7 }); risco([[x - w * 0.2, y + 6], [x - w * 0.1 + v * 0.6, y + h * 0.8]], 3, 0.6, { modo: escuro(c, 0.7) }); golpes([[x - w * 0.6, y - 7, PI / 2, 14, 5], [x + w * 0.6, y - 7, PI / 2, 14, 5]], pal('madeira', 'escuro')); } };

  /* ---- objetos ---- X.cenario.objeto('barril', { s: 1, cor, sem }) */
  const md = () => pal('madeira', 'meio'), objetos = {
    barril: o => { forma([[-40, 0, 1], [-52, -50], [-40, -104, 1], [40, -104, 1], [52, -50], [40, 0, 1]], { cor: o.cor || md(), lw: 5, vol: 0.24, h: 1, mat: 'madeira', deita: 1, grao: 18 }); for (const y of [-18, -84]) risco([[-46, y], [0, y + 9], [46, y]], 10, 10, { modo: 'escuro' }); forma(elipse(0, -104, 40, 9, 12), { cor: claro(o.cor || md(), 0.12), lw: 4, vol: 0.1 }); },
    caixote: o => { const c = o.cor || md(); forma(ret(-50, -72, 100, 72), { cor: c, lw: 5, vol: 0.06, mat: 'madeira', grao: 24 }); for (const x of [-50, 36]) forma(ret(x, -74, 14, 76), { cor: claro(c, 0.12), lw: 4 }); if (o.cheio) for (let i = 0; i < 9; i++) forma(elipse(-38 + (i % 5) * 19 + (i > 4 ? 9 : 0), -80 - (i > 4 ? 15 : 0), 13, 12, 8), { cor: o.cheio === true ? 'acento' : o.cheio, lw: 3.4, vol: 0.26, h: 0.6 }); },
    cesto: o => { if (o.cheio) for (let i = 0; i < 7; i++) forma(elipse(-32 + i * 11, -62 - 12 * sin(i * 0.5), 14, 13, 8), { cor: o.cheio === true ? 'acento' : o.cheio, lw: 3.2, vol: 0.26 }); forma([[-50, -58, 1], [50, -58, 1], [38, 0], [-38, 0]], { cor: o.cor || '#c79a5c', lw: 4.6, vol: 0.2, h: 1 }); for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) golpes([[-44 + i * 12 + (j % 2) * 6, -50 + j * 13, 0.3, 11, 5]], 'marca'); risco([[-48, -58], [-30, -104], [30, -104], [48, -58]], 9, 9, { modo: o.cor || '#c79a5c' }); },
    balde: o => { forma([[-30, -52, 1], [30, -52, 1], [22, 0], [-22, 0]], { cor: o.cor || '#9aa6ac', lw: 4.4, vol: 0.2, mat: 'metal' }); forma(elipse(0, -52, 30, 8, 12), { cor: 'escuro', lw: 3.6, vol: 0 }); risco([[-30, -52], [-22, -86], [22, -86], [30, -52]], 4.6, 4.6); },
    banco: o => { const c = o.cor || md(); for (const x of [-72, 60]) forma([[x, -50, 1], [x + 14, -50, 1], [x + 18, 0, 1], [x - 4, 0, 1]], { cor: escuro(c, 0.8), lw: 4.4, vol: 0.2 }); forma([[-94, -66, 1], [94, -66, 1], [90, -48, 1], [-90, -48, 1]], { cor: c, lw: 5, vol: 0.2, mat: 'madeira', grao: 9 }); },
    mesa: o => { const c = o.cor || md(), w = o.w || 130; for (const x of [-w * 0.8, w * 0.72]) forma([[x, -110, 1], [x + 16, -110, 1], [x + 12, 0, 1], [x + 3, 0, 1]], { cor: escuro(c, 0.8), lw: 4.6, vol: 0.24 }); forma([[-w, -124, 1], [w, -124, 1], [w * 0.98, -104, 1], [-w * 0.98, -104, 1]], { cor: c, lw: 5, vol: 0.2, mat: 'madeira', grao: 11 }); },
    cadeira: o => { const c = o.cor || md(); for (const x of [-30, 24]) forma([[x, -140, 1], [x + 9, -140, 1], [x + 10, 0, 1], [x, 0, 1]], { cor: c, lw: 4, vol: 0.2 }); for (const y of [-134, -106]) forma(ret(-30, y, 62, 13), { cor: c, lw: 3.6 }); forma([[-34, -72, 1], [34, -72, 1], [46, -56, 1], [-44, -56, 1]], { cor: claro(c, 0.1), lw: 4.4, vol: 0.14 }); for (const x of [-40, 34]) forma([[x, -56, 1], [x + 9, -56, 1], [x + 8, 10, 1], [x + 1, 10, 1]], { cor: c, lw: 4, vol: 0.2 }); },
    carroca: o => { const c = o.cor || md(); forma([[-150, -112, 1], [120, -112, 1], [104, -52, 1], [-132, -52, 1]], { cor: c, lw: 5, vol: 0.1, mat: 'madeira', grao: 20 }); if (o.cheio) for (let i = 0; i < 8; i++) forma(elipse(-120 + i * 31, -124 - 14 * (i % 2), 26, 22, 9), { cor: o.cheio === true ? pal('mato', 'acento') : o.cheio, lw: 4, vol: 0.24 }); risco([[110, -70], [250, -40]], 11, 9, { modo: escuro(c, 0.8) }); for (const x of [-76, 56]) com({ x, y: -44, r: o.roda || 0 }, () => { forma(elipse(0, 0, 45, 45, 16), { vazia: true, lw: 13, h: 0 }); for (let i = 0; i < 8; i++) risco([[0, 0], [cos(i * 0.785) * 42, sin(i * 0.785) * 42]], 6, 5, { modo: escuro(c, 0.7) }); forma(elipse(0, 0, 11, 11, 8), { cor: c, lw: 4 }); }); },
    poste: o => { const h = o.h || 420; forma([[-9, 0, 1], [-6, -h, 1], [6, -h, 1], [9, 0, 1]], { cor: o.cor || 'escuro', lw: 4.4, vol: 0.3 }); if (o.luz !== 0) { risco([[0, -h + 10], [30, -h - 14], [56, -h]], 7, 6); if (noite()) { brilho(56, -h + 26, 170); } forma([[38, -h, 1], [74, -h, 1], [66, -h + 34, 1], [46, -h + 34, 1]], { cor: noite() ? '#ffe08a' : 'claro', lw: 4, vol: 0.1, h: 0 }); } if (o.fio) risco([...Array(8)].map((_, i) => [(o.fio * i) / 7, -h + 20 + 60 * 4 * (i / 7) * (1 - i / 7)]), 4, 4); },
    placa: o => { forma([[-7, 0, 1], [-6, -150, 1], [6, -150, 1], [7, 0, 1]], { cor: md(), lw: 4, vol: 0.24 }); com({ y: -140, r: o.r ?? -0.05 }, () => { forma([[-76, -30, 1], [62, -30, 1], [92, 0, 1], [62, 30, 1], [-76, 30, 1]], { cor: o.cor || claro(md(), 0.2), lw: 4.6, mat: 'madeira', grao: 30 }); if (o.texto) X.letra(o.texto, 0, 2, min(40, 200 / o.texto.length), {}); }); },
    vaso: o => vaso(o), lenha: o => { for (const [i, x, y] of [[0, -48, -18], [1, -10, -18], [2, 28, -18], [3, 66, -18], [4, -28, -50], [5, 10, -50], [6, 48, -50], [7, -8, -82], [8, 30, -82]]) { forma(elipse(x, y, 20, 19, 10), { cor: o.cor || claro(md(), 0.25), lw: 4.4, vol: 0.16 }); for (const r of [12, 6]) risco(elipse(x + 2, y, r, r * 0.94, 8), 2.4, 1, { modo: escuro(md(), 0.7) }); } },
    poco: o => { for (const x of [-64, 54]) forma(ret(x, -230, 12, 170), { cor: md(), lw: 4.4, vol: 0.24 }); forma([[-98, -218, 1], [0, -278, 1], [98, -218, 1]], { cor: pal('telha', 'acento'), lw: 5, mat: 'telha', grao: 17 }); risco([[0, -222], [0, -120]], 4, 4); com({ y: -72, s: 0.7 }, () => objetos.balde({})); forma([[-82, -80, 1], [82, -80, 1], [76, 0], [-76, 0]], { cor: o.cor || 'meio', lw: 5, vol: 0.16, mat: 'pedra', grao: 26 }); },
    bicicleta: o => { const c = o.cor || 'acento', ro = o.roda || 0; for (const x of [-72, 72]) com({ x, y: -46, r: ro }, () => { forma(elipse(0, 0, 45, 45, 18), { vazia: true, lw: 9, h: 0 }); for (let i = 0; i < 6; i++) risco([[cos(i * 1.047) * 43, sin(i * 1.047) * 43], [0, 0]], 2.4, 2.4); }); for (const L of [[[-72, -46], [-34, -112], [40, -112], [-6, -46], [-72, -46]], [[-34, -112], [-6, -46]], [[72, -46], [40, -118], [34, -138]]]) risco(L.map(p => [...p, 1]), 9, 9, { modo: c }); risco([[14, -140], [36, -138], [54, -128]], 7, 7); forma([[-56, -128], [-20, -128], [-16, -118], [-50, -118]], { cor: 'escuro', lw: 4 }); },
    lampiao: o => { if (o.aceso ?? noite()) brilho(0, -40, 150); risco([[-16, -72], [0, -98], [16, -72]], 4, 4); forma([[-18, -72, 1], [18, -72, 1], [22, -14, 1], [-22, -14, 1]], { cor: (o.aceso ?? noite()) ? '#ffdf8a' : 'claro', lw: 4.4, vol: 0.08, h: 0 }); forma(ret(-26, -14, 52, 14), { cor: 'escuro', lw: 4 }); },
    saco: o => { forma([[-38, 0], [-46, -44], [-22, -80], [-26, -98, 1], [24, -98, 1], [20, -80], [46, -42], [38, 0]], { cor: o.cor || '#cdb68c', lw: 5, vol: 0.24, h: 1, mat: 'tecido' }); risco([[-22, -80], [0, -74], [20, -80]], 6, 6); for (const x of [-10, 6]) risco([[x, -72], [x * 1.8, -40]], 4, 0.6, { modo: 'escuro' }); },
    livros: o => { let y = 0; for (let i = 0; i < (o.n || 5); i++) { const w = 46 + 18 * hash(o.sem || 1, i), h = 13 + 8 * hash(o.sem || 1, i + 9), x = 8 * rs(o.sem || 1, i), c = um(['acento', 'escuro', 'meio', 'claro'], hash(o.sem || 1, i + 4)); forma(ret(x - w, y - h, w * 2, h), { cor: c, lw: 4, vol: 0.14 }); golpes([[x - w * 0.6, y - h * 0.5, 0, w * 0.6, 3]], claro(c, 0.4)); y -= h; } },
    cerca: o => { const n = o.n || 7, c = o.cor || md(); for (const y of [-78, -40]) forma([[-n * 21, y, 1], [n * 21, y + 6 * rs(3, y), 1], [n * 21, y + 14, 1], [-n * 21, y + 13, 1]], { cor: escuro(c, 0.86), lw: 4, vol: 0.2 }); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 42, h = 104 + 14 * hash(i, o.sem || 1), k = 5 * rs(i, 7); forma([[x - 12, 0, 1], [x - 12 + k, -h, 1], [x + k, -h - 14, 1], [x + 12 + k, -h, 1], [x + 12, 0, 1]], { cor: c, lw: 4.2, vol: 0.2, h: 0.6 }); golpes([[x - 3, -h * 0.8, PI / 2, h * 0.4, 3]], 'marca'); } },
    muro: o => forma(ret(-(o.w || 260) / 2, -(o.h || 110), o.w || 260, o.h || 110), { cor: o.cor || 'meio', lw: 5, vol: 0.06, mat: o.mat || 'pedra', grao: o.grao || 38 }),
    rocha: o => { const s = o.sem || 1; forma([[-80, 4], [-86, -34 - 20 * hash(s, 1), 1], [-46, -78 - 20 * hash(s, 2), 1], [8, -96 - 22 * hash(s, 3), 1], [58, -66, 1], [88, -22, 1], [80, 4]], { cor: o.cor || 'meio', lw: 5.4, vol: 0.26, h: 1, mat: 'rocha', grao: 56 }); },
    barco: o => { const c = o.cor || 'acento'; com({ r: sin(S.t * 1.3) * 0.03 }, () => { risco([[-6, -50], [-2, -250]], 10, 7, { modo: md() }); if (o.vela !== 0) forma([[4, -240, 1], [104 + 8 * sin(S.t), -120], [96, -70, 1], [6, -66, 1]], { cor: 'branco', lw: 4.4, vol: 0.16, mat: 'tecido' }); forma([[-150, -56, 1], [150, -62, 1], [104, 2], [-104, 2]], { cor: c, lw: 5.4, vol: 0.18, mat: 'madeira', grao: 17 }); risco([[-150, -56], [150, -62]], 10, 10, { modo: 'claro' }); }); },
  };
  const objeto = (n, o = {}) => com({ s: o.s || 1, r: o.gira || 0, sem: (o.sem ?? 1) + 900 }, () => nao(objetos, n, 'objeto')(o));

  /* ---- bichos ---- faz: anda, para, dorme, cisca · v: 1 direita, -1 esquerda · cor */
  const bichos = {
    gato: o => { const c = o.cor || 'escuro', d = o.faz === 'dorme', r = sin(S.t * 1.6) * 14, a = o.faz === 'anda' ? S.t * 7 : 0; if (d) { forma([[-46, 0], [-52, -22], [-20, -42], [24, -38], [48, -16], [44, 0]], { cor: c, lw: 4.4, vol: 0.2, mat: 'pelo' }); } else { risco([[-34, -46], [-62, -58], [-70, -88 + r * 0.3], [-56 + r, -108]], 12, 7, { modo: c }); for (const [x, f] of [[-30, 0], [-20, PI], [24, PI], [34, 0]]) forma([[x - 6, -34, 1], [x + 6, -34, 1], [x + 5 + sin(a + f) * 10, 0], [x - 6 + sin(a + f) * 10, 0]], { cor: c, lw: 3.8 }); forma([[-42, -30], [-38, -54], [4, -56], [40, -52], [44, -30], [0, -24]], { cor: c, lw: 4.4, vol: 0.2, mat: 'pelo' }); } com({ x: d ? 38 : 48, y: d ? -26 : -64, r: d ? 0.4 : sin(S.t * 0.9) * 0.1 }, () => { forma([[-20, -6], [-20, -34, 1], [-8, -21], [8, -21], [20, -34, 1], [20, -6], [10, 14], [-10, 14]], { cor: c, lw: 4.2, vol: 0.2 }); if (d) for (const q of [-9, 9]) risco([[q - 5, -4], [q, -1], [q + 5, -4]], 3, 2, { modo: 'branco' }); else for (const q of [-8, 8]) { forma(elipse(q, -5, 5, 6, 8), { cor: '#d8d066', lw: 2.4, vol: 0, h: 0 }); forma(elipse(q, -5, 1.8, 4.6, 6), { tinta: true, h: 0 }); } for (const q of [-1, 1]) golpes([[q * 8, 4, q > 0 ? 0.1 : PI - 0.1, 17, 2], [q * 8, 7, q > 0 ? 0.3 : PI - 0.3, 15, 2]], 'branco'); }); },
    galinha: o => { const c = o.cor || 'branco', k = clamp(sin(S.t * 4 + (o.sem || 0)) * 2) * (o.faz === 'cisca' ? 1 : 0.15); for (const x of [-6, 8]) risco([[x, -28], [x + 2, -2], [x + 11, 0]], 4.4, 3, { modo: '#d8923a' }); forma([[-44, -62, 1], [-30, -40], [-8, -24], [20, -28], [30, -52], [14, -62], [-14, -56], [-34, -78, 1]], { cor: c, lw: 4.2, vol: 0.22, h: 1 }); risco([[-18, -48], [0, -38], [14, -48]], 4, 1, { modo: escuro(c, 0.7) }); com({ x: 24, y: -54, r: k * 1.5 }, () => { forma([[-9, 6], [-7, -26], [4, -36], [14, -26], [12, 4]], { cor: c, lw: 4 }); forma([[13, -28, 1], [27, -22, 1], [13, -17, 1]], { cor: '#e2a13c', lw: 3 }); forma([[-5, -32], [-7, -45], [0, -39], [4, -49], [8, -38], [14, -42], [11, -30]], { cor: '#c8402f', lw: 3 }); forma(elipse(6, -26, 2.6, 2.6, 6), { tinta: true, h: 0 }); }); },
    cao: o => { const c = o.cor || pal('madeira', 'meio'), an = o.faz === 'anda', a = S.t * 9, rb = sin(S.t * 12) * 0.35; com({ x: -56, y: -84, r: rb }, () => forma([[4, 6], [-16, -14], [-24, -44], [-10, -34], [8, -8]], { cor: c, lw: 4 })); for (const [x, f] of [[-46, 0], [-34, PI], [34, PI], [46, 0]]) { const u = an ? sin(a + f) * 15 : 0; forma([[x - 8, -52, 1], [x + 8, -52, 1], [x + 7 + u, 0], [x - 9 + u, 0]], { cor: c, lw: 4.2, vol: 0.24 }); } forma([[-58, -56], [-54, -92], [-8, -90], [42, -98], [58, -70], [44, -46], [-10, -50]], { cor: c, lw: 5, vol: 0.2, h: 1, mat: 'pelo' }); com({ x: 58, y: -108, r: sin(S.t * 1.7) * 0.08 }, () => { forma([[-24, -18], [2, -32], [24, -20], [50, -8], [54, 8], [26, 14], [-4, 20], [-24, 8]], { cor: c, lw: 4.8, vol: 0.18 }); forma([[-18, -26], [-36, -8], [-32, 22], [-16, 16], [-8, -16]], { cor: escuro(c, 0.72), lw: 4 }); forma(elipse(51, -5, 7, 6, 8), { tinta: true, h: 0 }); forma(elipse(12, -9, 3.6, 4.4, 7), { tinta: true, h: 0 }); risco([[48, 8], [30, 9], [20, 6]], 3.4, 1.4); }); },
    passaro: o => { const c = o.cor || 'acento', k = clamp(sin(S.t * 3 + (o.sem || 0) * 2) * 3 - 2); for (const x of [-3, 5]) risco([[x, -12], [x + 1, 0]], 3, 3); com({ y: -14, r: k * 0.5 }, () => { forma([[-32, -2, 1], [-14, -12], [2, -26], [16, -20], [17, -4], [2, 5], [-12, 3]], { cor: c, lw: 3.6, vol: 0.22 }); forma([[-20, -4, 1], [-6, -14], [6, -8], [-4, 0]], { cor: escuro(c, 0.74), lw: 2.8 }); forma([[16, -16, 1], [27, -12, 1], [16, -9, 1]], { cor: '#e2a13c', lw: 2.4 }); forma(elipse(10, -15, 2.2, 2.2, 6), { tinta: true, h: 0 }); }); },
  };
  const bicho = (n, o = {}) => com({ s: o.s || 1, sx: o.v || 1, sem: (o.sem ?? 1) + 950 }, () => nao(bichos, n, 'bicho')(o));

  /* ---- por dentro ---- fundo no z, paredes laterais e teto em perspectiva · parede, chao: material · janela: { x, w, h, fora: fn }
     itens de parede: { prateleira, quadros, relogio, panelas, ferramentas, cortina, lampada, viga } */
  function comodo(o = {}) {
    const z = o.z || 1150, lw = o.largura || 640, alt = o.alto || 640, cor = o.cor || pal('parede', 'claro'), sem = o.sem ?? 2, m = o.parede || 'reboco';
    camada('fundo do cômodo', z);
    chao(o.chao || 'tabuas', { cor: o.corChao || pal('madeira', 'meio'), ate: z, sem, junta: o.junta });
    const perto = cam.z + 80;
    for (const l of [-1, 1]) X.parede([l * lw, 0, l < 0 ? perto : z], [l * lw, 0, l < 0 ? z : perto], w => { forma(ret(0, -alt, w, alt), { cor: escuro(cor, l === LADO ? 0.94 : 0.76), lw: 5, vol: 0, h: 0, mat: m, grao: o.grao }); forma(ret(0, -26, w, 26), { cor: escuro(cor, 0.6), lw: 4, vol: 0, h: 0 }); }, sem + l);
    pol3([[-lw, -alt, perto], [lw, -alt, perto], [lw, -alt, z], [-lw, -alt, z]], { cor: escuro(cor, 0.62), lw: 5, vol: 0, h: 0 });
    X.parede([-lw, 0, z], [lw, 0, z], w => {
      forma(ret(0, -alt, w, alt), { cor, lw: 5, vol: 0, h: 0, mat: m, grao: o.grao });
      if (o.barra !== 0) { forma(ret(0, -170, w, 170), { cor: o.corBarra || mistura(cor, 'escuro', 0.28), lw: 4, vol: 0, h: 0, mat: 'madeira', deita: 1, grao: 62 }); forma(ret(0, -180, w, 16), { cor: mistura(cor, 'escuro', 0.4), lw: 4 }); }
      const J = o.janela; if (J) { const jw = J.w || 300, jh = J.h || 270, x = w / 2 + (J.x || 0) - jw / 2, y = -(J.y || 230) - jh; forma(ret(x - 18, y - 18, jw + 36, jh + 36), { cor: pal('madeira', 'escuro'), lw: 5, mat: 'madeira', grao: 18 }); forma(ret(x, y, jw, jh), { cor: J.cor || HR.ceu[1], lw: 5, vol: 0, h: 0, dentro: () => J.fora && J.fora(x + jw / 2, y + jh, jw, jh) }); risco([[x + jw / 2, y], [x + jw / 2, y + jh]], 11, 11, { modo: pal('madeira', 'escuro') }); risco([[x, y + jh * 0.45], [x + jw, y + jh * 0.45]], 9, 9, { modo: pal('madeira', 'escuro') }); if (J.cortina) for (const l of [0, 1]) { const a = x + jw * l + (l ? 34 : -34), b = x + jw * (l ? 0.76 : 0.24), v = sin(S.t * 1.2 + l) * 7; forma([[a, y - 26, 1], [b, y - 26, 1], [b + v, y + jh * 0.5], [(a + b) / 2 + v, y + jh + 34, 1], [a, y + jh + 40, 1]], { cor: J.cortina, lw: 4.4, vol: 0.12, h: 1 }); for (let i = 1; i < 4; i++) risco([[lerp(a, b, i / 4), y - 22], [lerp(a, b + v, i / 4.6), y + jh * 0.9]], 5, 1, { modo: escuro(J.cortina, 0.7) }); } }
      if (o.prateleira) for (const [k, q] of [].concat(o.prateleira).entries()) { const x = w / 2 + (q.x ?? 300), y = -(q.y ?? 380), l = q.l || 240; for (let i = 0; i < l / 34 - 1; i++) { const a = x - l / 2 + 22 + i * 34, r = hash(sem + k * 9, i), h = 34 + 34 * hash(sem + k, i + 7), c = um(['acento', 'claro', 'meio', 'escuro', pal('telha', 'acento')], hash(sem + k, i + 17)); r > 0.66 ? forma([[a - 11, y, 1], [a - 12, y - h * 0.55], [a - 5, y - h * 0.76], [a - 5, y - h, 1], [a + 5, y - h, 1], [a + 5, y - h * 0.76], [a + 12, y - h * 0.55], [a + 11, y, 1]], { cor: c, lw: 3.4, vol: 0.24 }) : r > 0.33 ? forma(ret(a - 9, y - h, 17, h), { cor: c, lw: 3.4, vol: 0.14 }) : (forma([[a - 15, y - 26, 1], [a + 15, y - 26, 1], [a + 10, y, 1], [a - 10, y, 1]], { cor: c, lw: 3.4, vol: 0.24 }), risco([[a + 14, y - 22], [a + 23, y - 15], [a + 12, y - 8]], 4, 4)); } forma(ret(x - l / 2, y, l, 15), { cor: pal('madeira', 'meio'), lw: 4.4, vol: 0.2, mat: 'madeira', grao: 9 }); for (const a of [-0.4, 0.4]) risco([[x + l * a, y + 14], [x + l * a, y + 40], [x + l * a - 14, y + 14]], 5, 5); }
      if (o.quadros) for (let i = 0; i < o.quadros; i++) { const x = w * (0.12 + (0.76 * (i + 0.5)) / o.quadros) + 26 * rs(sem, i), y = -430 - 80 * hash(sem, i + 5), a = 34 + 22 * hash(sem, i + 9); com({ x, y, r: 0.05 * rs(sem, i + 3) }, () => { forma(ret(-a, -a * 1.2, a * 2, a * 2.4), { cor: pal('madeira', 'escuro'), lw: 4.4 }); forma(ret(-a + 9, -a * 1.2 + 9, a * 2 - 18, a * 2.4 - 18), { cor: 'claro', lw: 3, h: 0, dentro: () => { forma([[-a, a * 1.3, 1], [-a, a * 0.3], [-a * 0.2, -a * 0.2], [a * 0.3, a * 0.4], [a, a * 0.1], [a, a * 1.3, 1]], { cor: um(['acento', 'meio', pal('mato', 'meio')], hash(sem, i + 30)), lw: 3 }); } }); }); }
      if (o.ferramentas) for (let i = 0; i < o.ferramentas; i++) { const x = w / 2 + (o.fx ?? -330) + i * 44, y = -480; com({ x, y, r: sin(S.t * 0.8 + i) * 0.03 }, () => { risco([[0, -8], [0, 0]], 5, 5); risco([[0, 0], [0, 88]], 9, 9, { modo: pal('madeira', 'meio') }); forma(i % 3 === 0 ? [[-24, 84, 1], [22, 84, 1], [26, 106, 1], [-24, 106, 1]] : i % 3 === 1 ? [[-9, 84, 1], [9, 84, 1], [14, 130], [0, 146, 1], [-14, 130]] : elipse(0, 104, 19, 21, 9), { cor: '#8f9aa0', lw: 4, vol: 0.24, h: 0.6 }); }); }
      if (o.dentro) o.dentro(w);
    }, sem);
    if (o.viga !== 0) for (const zz of [z * 0.55, z * 0.8]) if (zz - cam.z > 200) pol3([[-lw, -alt + 34, zz], [lw, -alt + 34, zz], [lw, -alt, zz], [-lw, -alt, zz]], { cor: pal('madeira', 'escuro'), lw: 5, vol: 0.16, mat: 'madeira', grao: 30 });
    if (o.lampada) em3(o.lampada === true ? 0 : o.lampada, -alt, z * 0.72, () => com({ r: sin(S.t * 1.1) * 0.03 }, () => { risco([[0, 0], [0, 130]], 5, 5); brilho(0, 190, 260, '#ffe2a0', 0.4); forma([[-14, 124, 1], [14, 124, 1], [58, 176, 1], [-58, 176, 1]], { cor: 'acento', lw: 5, vol: 0.2, h: 0.8 }); forma(elipse(0, 180, 20, 14, 9), { cor: '#fff0c0', lw: 3.4, vol: 0, h: 0 }); }));
  }

  /* ---- o que passa perto da câmera ---- em silhueta escura, meio fora do quadro. Dá o terceiro plano sem brigar com o assunto
     capim galhos folhas cerca nucas corda batente grade · lado: -1 esquerda, 1 direita, 0 os dois · y base no quadro */
  function frente(tipo, o = {}) {
    const lado = o.lado ?? -1, sem = o.sem ?? 8, dx = -(cam.x - (o.x0 || 0)) * (o.anda ?? 0.9), y = o.y ?? 1960, c = o.cor || mistura('escuro', S.corSombra || 'escuro', 0.45), v = sin(S.t * 1.2) * 10, L = lado ? [lado] : [-1, 1];
    camada('frente ' + tipo, 120);
    const q = { cor: c, lw: 5, vol: 0.12, h: 0.6 };
    const T = {
      capim: () => { for (let i = 0; i < 44; i++) { const x = ((((i * 31 + dx) % 1364) + 1364) % 1364) - 140, h = (o.h || 260) * (0.4 + 0.7 * hash(sem, i)) * (lado ? (lado < 0 ? clamp(1.25 - x / 900, 0.25, 1) : clamp(x / 900, 0.25, 1)) : 0.3 + abs(x / 540 - 1) * 0.75), k = v * (0.6 + hash(sem, i + 3)) + 60 * rs(sem, i + 5); forma([[x - 13, y], [x - 6 + k * 0.3, y - h * 0.55], [x + k, y - h, 1], [x + 7 + k * 0.3, y - h * 0.5], [x + 13, y]], { ...q, cor: hash(sem, i + 9) > 0.55 ? c : mistura(c, pal('mato', 'meio'), 0.35), lw: 3.4 }); } },
      galhos: () => { for (const l of L) { const X0 = l < 0 ? -50 : 1130, g = o.topo ?? 110; for (let k = 0; k < 3; k++) { const a = [X0 + dx * 0.3, g + k * 130], b = [X0 - l * (600 - k * 150) + dx * 0.3, g + 40 + k * 70 + v], m = [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.35) + 34], em = u => { const w = 1 - u; return [w * w * a[0] + 2 * u * w * m[0] + u * u * b[0], w * w * a[1] + 2 * u * w * m[1] + u * u * b[1]]; }; risco([0, 0.2, 0.4, 0.6, 0.8, 1].map(em), 34 - k * 7, 5, { modo: c }); for (let i = 0; i < 13; i++) { const u = 0.12 + 0.88 * hash(sem + k, i), [x, yy] = em(u), t = 0.7 + 0.7 * hash(sem + k, i + 20), a0 = (l < 0 ? 0 : PI) + (i % 2 ? 1 : -1) * (0.5 + 0.7 * hash(sem + k, i + 40)) + v * 0.012; com({ x, y: yy, r: a0, s: t, sem: i + k * 20 }, () => { risco([[0, 0], [20, 0]], 6, 4, { modo: c }); forma([[16, 0, 1], [36, -18], [66, -14], [96, 0, 1], [64, 15], [34, 17]], { ...q, cor: i % 3 ? c : mistura(c, pal('mato', 'meio'), 0.45), lw: 3.6 }); risco([[22, 0], [84, 0]], 3.4, 1, { modo: claro(c, 0.2) }); }); } } } },
      folhas: () => { for (const l of L) for (let i = 0; i < 6; i++) { const X0 = (l < 0 ? -60 : 1140) + dx * 0.4, a = (l < 0 ? -0.2 : PI + 0.2) + l * (i - 2) * 0.34 - (l < 0 ? 0.35 : -0.35), r = 430 + 90 * hash(sem, i); com({ x: X0, y: y - 60 - i * 34, r: a + v * 0.003 * (i + 1), sem: i }, () => { forma([[0, -16], [r * 0.3, -70], [r * 0.72, -52], [r, 0, 1], [r * 0.7, 48], [r * 0.3, 60], [0, 16]], { ...q, cor: mistura(c, pal('mato', 'meio'), 0.12 * i) }); risco([[0, 0], [r * 0.92, 0]], 9, 2, { modo: claro(c, 0.18) }); for (let k = 1; k < 6; k++) for (const s of [-1, 1]) risco([[(r * k) / 7, 0], [(r * (k + 0.9)) / 7, s * 40]], 5, 1, { modo: claro(c, 0.14) }); }); } },
      cerca: () => { for (let i = -1; i < 8; i++) { const x = i * 170 + (((dx % 170) + 170) % 170); forma([[x - 26, y, 1], [x - 24, y - 330 - 30 * hash(sem, i), 1], [x, y - 374, 1], [x + 25, y - 330, 1], [x + 26, y, 1]], { ...q, mat: 'madeira', deita: 1, grao: 26 }); } for (const yy of [-250, -110]) forma([[-60, y + yy, 1], [1140, y + yy + 8, 1], [1140, y + yy + 42, 1], [-60, y + yy + 36, 1]], q); },
      nucas: () => { const n = o.n || 4; for (let i = 0; i < n; i++) { const x = (1080 * (i + 0.5)) / n + 40 * rs(sem, i) + dx * 0.5, r = 88 + 22 * hash(sem, i + 3), yy = y - 96 + 30 * rs(sem, i + 5) + 5 * sin(S.t * 2 + i * 1.7), cc = um([c, mistura(c, 'escuro', 0.4), mistura(c, 'acento', 0.18), mistura(c, 'meio', 0.3)], hash(sem, i + 7)), t = floor(hash(sem, i + 9) * 4); com({ x, y: yy, sem: i, r: 0.05 * sin(S.t * 1.3 + i) }, () => { forma([[-r * 1.7, 260, 1], [-r * 1.55, 60], [-r * 0.5, r * 0.62], [r * 0.5, r * 0.62], [r * 1.55, 60], [r * 1.7, 260, 1]], { ...q, cor: cc }); if (t === 1) forma(elipse(0, -r * 1.02, r * 0.42, r * 0.38, 10), { ...q, cor: c }); for (const s of [-1, 1]) forma(elipse(s * r * 0.92, 0, r * 0.18, r * 0.25, 8), { ...q, cor: mistura(c, '#a9693f', 0.5) }); forma(elipse(0, -r * 0.1, r * 0.92, r, 14), q); golpes([...Array(9)].map((_, k) => [(-0.6 + 0.15 * k) * r, -r * 0.5, PI / 2 + (k - 4) * -0.08, r * 0.9, 5]), claro(c, 0.16)); if (t === 2) { forma([[-r * 1.5, -r * 0.3], [0, -r * 0.12], [r * 1.5, -r * 0.3], [r * 0.9, -r * 0.56], [-r * 0.9, -r * 0.56]], { ...q, cor: mistura(c, 'meio', 0.4) }); forma([[-r * 0.8, -r * 0.5, 1], [-r * 0.66, -r * 1.22], [r * 0.66, -r * 1.22], [r * 0.8, -r * 0.5, 1]], { ...q, cor: mistura(c, 'meio', 0.4) }); } }); } },
      corda: () => { const P = u => [lerp(-60, 1140, u), (o.y ?? 260) + 150 * 4 * u * (1 - u) + v]; risco([...Array(11)].map((_, i) => P(i / 10)), 20, 20, { modo: c }); for (let i = 1; i < 7; i++) { const p = P(i / 7), w = 60; if (o.pano !== 0) forma([[p[0] - w, p[1], 1], [p[0] + w, p[1] + 6, 1], [p[0] + w * 0.9 + v, p[1] + 150 + 60 * hash(sem, i), 1], [p[0] + v, p[1] + 165 + 60 * hash(sem, i)], [p[0] - w * 0.9 + v, p[1] + 150 + 60 * hash(sem, i), 1]], { ...q, cor: um([c, mistura(c, 'acento', 0.3), mistura(c, 'claro', 0.2)], hash(sem, i + 2)) }); } },
      batente: () => { const w = o.w || 150; for (const l of [-1, 1]) { const a = l < 0 ? -60 : 1140, b = l < 0 ? w : 1080 - w; forma([[a, -60, 1], [b, -60, 1], [b, 1980, 1], [a, 1980, 1]], { ...q, mat: o.mat || 'madeira', deita: 1, grao: 60 }); } forma(ret(-60, -60, 1200, 60 + (o.alto || 130)), { ...q, mat: o.mat || 'madeira', grao: 60 }); },
      grade: () => { for (let i = -1; i < 7; i++) { const x = i * 190 + (((dx % 190) + 190) % 190); forma([[x - 13, -60, 1], [x + 13, -60, 1], [x + 13, 1980, 1], [x - 13, 1980, 1]], q); } forma(ret(-60, 1130, 1200, 30), q); },
    };
    nao(T, tipo, 'primeiro plano')();
  }

  return { HORAS, hora, ceu, nuvens, chuva, longe, chao, sombra, poe, facho, brilho, arvore, moita, vaso, flor, tufo, copa, pinheiro, fumaca, casa, janela, porta, varal, objeto, objetos, bicho, bichos, comodo, frente, camada };
}
