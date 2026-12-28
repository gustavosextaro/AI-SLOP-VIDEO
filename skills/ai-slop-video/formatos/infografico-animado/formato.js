/* Infográfico animado: vetor chapado de cor saturada, volume em três tons, objetos com rosto e números enormes.
   Peças explicadas em kit.md. Nada aqui conhece o assunto do vídeo. */
const { Path2D } = require('@napi-rs/canvas');

/* cores: '#rrggbb' → [r, g, b] e volta */
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const hex = v => '#' + v.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');

module.exports = motor => {
  const S = motor.criarTela2d(),
    { ctx } = S,
    { clamp, lerp, ease, back, lin, ramp, hash } = motor,
    Z = motor.zonaEm(1),
    CX = (Z.x0 + Z.x1) / 2,
    TAU = Math.PI * 2;
  const COR = {
    tinta: '#21104a', papel: '#ffffff', amarelo: '#ffe11f', laranja: '#ff8a1f', coral: '#ff4f5e', rosa: '#ff5fb0',
    roxo: '#6d3df5', azul: '#1f8bff', ciano: '#19d3f3', menta: '#1fe0b0', verde: '#36c95f', creme: '#fff0cf',
  };
  /* cada tema é um degradê de três cores (alto, meio, baixo), a cor da luz de fundo e a das sombras */
  const TEMAS = {
    noite: { cores: ['#1b0b52', '#3a1fa8', '#6d3df5'], luz: '#8f6bff', som: '#120640' },
    mar: { cores: ['#0b3fd6', '#0a8cf0', '#12dcf2'], luz: '#7af0ff', som: '#062a8c' },
    sol: { cores: ['#ff6a1f', '#ffa51f', '#ffd84a'], luz: '#fff09a', som: '#b83a10' },
    uva: { cores: ['#5a12b8', '#a62be0', '#ff62c8'], luz: '#ff9fe6', som: '#3a0a86' },
    menta: { cores: ['#0a7f8f', '#12c4a4', '#a2f27e'], luz: '#e2ffb0', som: '#06525e' },
    alerta: { cores: ['#7a0c4a', '#e0264f', '#ff8a3c'], luz: '#ffb978', som: '#4f0636' },
    creme: { cores: ['#ffe3b0', '#fff0d2', '#ffd3a6'], luz: '#ffffff', som: '#c98a5a' },
  };
  /* silhuetas prontas, centradas em 0,0 e com cerca de 200 de altura */
  const FORMA = {
    gota: 'M0 -112 C22 -70 74 -18 74 36 C74 80 41 108 0 108 C-41 108 -74 80 -74 36 C-74 -18 -22 -70 0 -112Z',
    coracao: 'M0 96 C-40 62 -108 20 -108 -34 C-108 -72 -80 -96 -50 -96 C-26 -96 -8 -82 0 -62 C8 -82 26 -96 50 -96 C80 -96 108 -72 108 -34 C108 20 40 62 0 96Z',
    nuvem: 'M-92 62 C-134 62 -142 4 -98 -6 C-104 -56 -40 -78 -14 -42 C10 -86 84 -66 76 -14 C126 -16 132 62 84 62Z',
    raio: 'M24 -110 L-62 16 L-8 16 L-26 110 L64 -26 L8 -26Z',
    chama: 'M4 -112 C20 -66 80 -38 76 34 C74 80 42 106 0 106 C-44 106 -76 78 -76 34 C-76 4 -56 -16 -46 -42 C-38 -26 -30 -18 -22 -14 C-22 -54 -14 -86 4 -112Z',
    folha: 'M-84 84 C-110 -20 -30 -104 96 -96 C104 24 30 108 -66 72 Z',
    escudo: 'M0 -108 C30 -88 60 -80 92 -80 C96 8 66 74 0 108 C-66 74 -96 8 -92 -80 C-60 -80 -30 -88 0 -108Z',
    lampada: 'M-34 58 C-34 24 -78 8 -78 -40 C-78 -84 -44 -112 0 -112 C44 -112 78 -84 78 -40 C78 8 34 24 34 58Z',
    garrafa: 'M-22 -112 L22 -112 L22 -70 C22 -46 54 -40 54 -4 L54 88 C54 102 46 110 32 110 L-32 110 C-46 110 -54 102 -54 88 L-54 -4 C-54 -40 -22 -46 -22 -70Z',
    galao: 'M-30 -116 L30 -116 L30 -90 C62 -84 82 -70 82 -46 L82 -22 C82 -14 74 -12 74 -4 C74 4 82 6 82 14 L82 90 C82 104 74 112 60 112 L-60 112 C-74 112 -82 104 -82 90 L-82 14 C-82 6 -74 4 -74 -4 C-74 -12 -82 -14 -82 -22 L-82 -46 C-82 -70 -62 -84 -30 -90Z',
    casa: 'M0 -108 L112 -12 L84 -12 L84 100 L-84 100 L-84 -12 L-112 -12Z',
    pote: 'M-58 -84 L58 -84 C84 -70 90 -50 90 -20 L90 70 C90 94 76 108 54 108 L-54 108 C-76 108 -90 94 -90 70 L-90 -20 C-90 -50 -84 -70 -58 -84Z',
  };

  /* ---------- cor e forma ---------- */
  const mistura = (a, b, u) => hex(rgb(a).map((v, i) => lerp(v, rgb(b)[i], clamp(u))));
  const escura = (cor, q = 0.25) => mistura(cor, '#2a0a63', q);
  const clara = (cor, q = 0.35) => mistura(cor, '#fff8dc', q);
  const vira = f => {
    if (f instanceof Path2D) return f;
    if (typeof f === 'string') return new Path2D(f);
    const P = new Path2D();
    f(P);
    return P;
  };
  function solido(forma, cor, o = {}) {
    const P = vira(forma),
      v = o.vol === undefined ? 26 : o.vol;
    S.grupo({ x: o.x || 0, y: o.y || 0, esc: o.esc, rot: o.rot, alfa: o.alfa }, () => {
      if (o.borda) {
        ctx.lineJoin = 'round';
        ctx.strokeStyle = o.borda;
        ctx.lineWidth = (o.larg || 12) * 2;
        ctx.stroke(P);
      }
      ctx.fillStyle = cor;
      ctx.fill(P);
      ctx.save();
      ctx.clip(P);
      if (o.dentro) o.dentro();
      if (v) {
        const lua = (dx, dy, c) => {
          const Q = new Path2D();
          Q.rect(-3000, -3000, 6000, 6000);
          Q.addPath(P);
          ctx.save();
          ctx.translate(dx, dy);
          ctx.fillStyle = c;
          ctx.fill(Q, 'evenodd');
          ctx.restore();
        };
        lua(-v, -v * 0.55, o.escuro || '#3a0a7a3a');
        lua(v * 0.5, v * 0.34, o.claro || '#ffffff52');
      }
      ctx.restore();
    });
  }

  /* ---------- fundo ---------- */
  const guardados = {};
  function fundo(t, tema = 'noite', o = {}) {
    const T = typeof tema === 'string' ? TEMAS[tema] : tema;
    if (!T) throw Error(`tema "${tema}" não existe: ${Object.keys(TEMAS).join(', ')}`);
    const ch = T.cores.join();
    if (!guardados[ch])
      guardados[ch] = S.tela(1080, 1920, g => {
        const d = g.createLinearGradient(0, 0, 0, 1920);
        T.cores.forEach((c, i) => d.addColorStop([0, 0.42, 0.9][i], c));
        g.fillStyle = d;
        g.fillRect(0, 0, 1080, 1920);
        // bordas mais escuras seguram o olho no meio
        const v = g.createLinearGradient(0, 0, 0, 1920);
        [[0, 'aa'], [0.2, '00'], [0.74, '00'], [1, '99']].forEach(([p, a]) => v.addColorStop(p, T.som + a));
        g.fillStyle = v;
        g.fillRect(0, 0, 1080, 1920);
      });
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(guardados[ch], 0, 0);
    ctx.restore();
    const y = o.y === undefined ? 880 : o.y;
    if (o.raios) raios(CX, y, 1500, T.luz + '2e', t * 0.12);
    if (o.luz !== false)
      S.circ(CX, y, 760, { cor: S.degradeRadial(CX, y, 760, [T.luz + 'aa', T.luz + '44', T.luz + '00']) });
    if (o.chao) palco(o.chao, T.som, T.cores[1]);
    if (o.pontos !== false)
      for (let i = 0; i < 26; i++) {
        const w = hash(i + 3),
          yy = ((((hash(i * 7) * 2000 - t * (14 + w * 40)) % 2000) + 2000) % 2000) - 40;
        S.circ(hash(i * 3 + 1) * 1080 + Math.sin(t * 0.7 + i) * 18, yy, 5 + w * 12, { cor: T.luz + (w > 0.6 ? '77' : '3c') });
      }
  }
  /* chão curvo com degrau, para o objeto ter onde pisar */
  function palco(y, cor, alto = cor) {
    S.circ(CX, y + 330, 1150, { ry: 380, cor: mistura(cor, alto, 0.35) });
    S.circ(CX, y + 372, 1150, { ry: 380, cor: S.degrade(0, y, 0, y + 560, [mistura(cor, alto, 0.72), mistura(cor, alto, 0.15)]) });
    S.ret(-20, y + 480, 1120, 1500, { cor: mistura(cor, alto, 0.25) });
  }
  function raios(x, y, r, cor, giro = 0, n = 14) {
    for (let i = 0; i < n; i++) {
      const a = giro + (i * TAU) / n,
        b = Math.PI / n / 2;
      S.area([[x, y], [x + Math.cos(a - b) * r, y + Math.sin(a - b) * r], [x + Math.cos(a + b) * r, y + Math.sin(a + b) * r]], { cor });
    }
  }
  function camera(x, y, zoom, fn, rot = 0) {
    S.grupo({ x: CX, y: 860, esc: zoom, rot }, () => {
      ctx.translate(-x, -y);
      fn();
    });
  }
  const sombra = (x, y, rx, cor = '#21104a44') => S.circ(x, y, rx, { ry: rx * 0.16, cor });

  /* ---------- texto ---------- */
  /* letra inclinada, escrita no centro de x, y */
  function letra(s, x, y, o = {}) {
    S.grupo({ x, y, rot: o.rot, esc: o.esc }, () => {
      ctx.transform(1, 0, -0.16, 1, 0, 0);
      S.texto(s, 0, (o.tam || 80) * 0.36, { fonte: 'titulo', al: 'c', ...o, rot: 0 });
    });
  }
  function faixa(s, x, y, o = {}) {
    const max = o.max || 860,
      n = Math.min(o.tam || 84, ((o.tam || 84) * max) / S.medir(s, o.tam || 84, 'titulo')),
      w = S.medir(s, n, 'titulo'),
      h = n * 1.42,
      m = o.larga ? 800 : w / 2 + n * 0.5,
      cor = o.cor || COR.amarelo,
      rot = o.rot === undefined ? -0.055 : o.rot,
      u = o.u === undefined ? 1 : o.u;
    if (u <= 0.01) return w;
    S.grupo({ x, y, rot, esc: [Math.max(0.01, u), 1] }, () => {
      const q = h * 0.1,
        P = d => [[-m + q, -h / 2 + d], [m + q, -h / 2 + d], [m - q, h / 2 + d], [-m - q, h / 2 + d]];
      S.area(P(n * 0.17), { cor: '#21104a66' });
      S.area(P(n * 0.09), { cor: escura(cor, 0.32) });
      S.area(P(0), { cor });
      ctx.transform(1, 0, -0.16, 1, 0, 0);
      S.texto(s, 0, n * 0.36, { tam: n, fonte: 'titulo', al: 'c', cor: o.tinta || COR.tinta });
    });
    return w;
  }
  function numero(v, x, y, o = {}) {
    const s = typeof v === 'number' ? v.toLocaleString('pt-BR', { maximumFractionDigits: o.casas || 0, minimumFractionDigits: o.casas || 0 }) : v,
      n = Math.min(o.tam || 300, ((o.tam || 300) * (o.max || 840)) / S.medir(s, o.tam || 300, 'titulo')),
      cor = o.cor || COR.papel,
      fundoN = o.fundo || COR.tinta;
    S.grupo({ x, y, rot: o.rot === undefined ? -0.05 : o.rot, esc: o.esc }, () => {
      ctx.transform(1, 0, -0.12, 1, 0, 0);
      const p = n * 0.36,
        passos = Math.round(n * 0.09);
      for (let i = passos; i > 0; i -= 2) S.texto(s, i * 0.5, p + i, { tam: n, fonte: 'titulo', al: 'c', cor: fundoN, contorno: fundoN, larg: n * 0.1 });
      S.texto(s, 0, p, { tam: n, fonte: 'titulo', al: 'c', cor, contorno: fundoN, larg: n * 0.1 });
      if (o.un) faixaUn(o.un, 0, n * 0.62, n * 0.27, o.corUn);
    });
  }
  function faixaUn(s, x, y, tam, cor = COR.amarelo) {
    const w = Math.max(S.medir(s, tam, 'titulo') / 2 + tam * 0.5, 40);
    S.area([[x - w + 8, y - tam * 0.7], [x + w + 8, y - tam * 0.7], [x + w - 8, y + tam * 0.7], [x - w - 8, y + tam * 0.7]], { cor });
    S.texto(s, x, y + tam * 0.36, { tam, fonte: 'titulo', al: 'c', cor: COR.tinta });
  }

  /* ---------- rosto e corpo ---------- */
  function boca(tipo, e, cor) {
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = ctx.fillStyle = cor;
    ctx.lineWidth = 9 * e;
    ctx.beginPath();
    if (tipo === 'sorriso') ctx.arc(0, -8 * e, 26 * e, 0.35, Math.PI - 0.35), ctx.stroke();
    else if (tipo === 'triste') ctx.arc(0, 34 * e, 26 * e, Math.PI + 0.4, -0.4), ctx.stroke();
    else if (tipo === 'serio') ctx.moveTo(-20 * e, 8 * e), ctx.lineTo(20 * e, 6 * e), ctx.stroke();
    else if (tipo === 'riso' || tipo === 'grito' || tipo === 'o') {
      const P = new Path2D();
      if (tipo === 'riso') P.moveTo(-36 * e, -6 * e), P.quadraticCurveTo(0, -2 * e, 36 * e, -6 * e), P.quadraticCurveTo(28 * e, 40 * e, 0, 40 * e), P.quadraticCurveTo(-28 * e, 40 * e, -36 * e, -6 * e);
      else P.ellipse(0, 14 * e, (tipo === 'o' ? 13 : 25) * e, (tipo === 'o' ? 17 : 32) * e, 0, 0, TAU);
      ctx.fill(P);
      ctx.clip(P);
      if (tipo !== 'o') S.circ(0, (tipo === 'riso' ? 42 : 46) * e, 24 * e, { ry: 18 * e, cor: '#ff5a6e' });
      if (tipo === 'riso') S.ret(-40 * e, -12 * e, 80 * e, 16 * e, { cor: '#ffffff' });
    } else throw Error(`boca "${tipo}" não existe: sorriso, riso, serio, triste, o, grito`);
    ctx.restore();
  }
  function rosto(x, y, e, o = {}) {
    const t = o.t || 0,
      pisca = (t * 0.37 + (o.fase || 0)) % 1,
      fecha = pisca > 0.955 ? 1 : 0,
      [ox, oy] = o.olhar || [0, 0],
      cor = o.cor || COR.tinta,
      pal = clamp(o.palpebra || 0),
      d = 46 * e;
    S.grupo({ x, y, rot: o.rot }, () => {
      if (o.bochecha !== false) for (const s of [-1, 1]) S.circ(s * d * 1.75, 44 * e, 22 * e, { ry: 14 * e, cor: o.bochecha || '#ff4f7a66' });
      for (const s of [-1, 1]) {
        if (o.olho === 'ponto') {
          if (fecha) S.linha([[s * d - 12 * e, 0], [s * d + 12 * e, 0]], { cor, larg: 7 * e });
          else {
            S.circ(s * d + ox * 6 * e, oy * 6 * e, 12 * e, { ry: 16 * e, cor });
            S.circ(s * d + ox * 6 * e - 4 * e, oy * 6 * e - 6 * e, 4 * e, { cor: '#ffffff' });
          }
        } else if (fecha) S.linha([[s * d - 34 * e, 6 * e], [s * d, 16 * e], [s * d + 34 * e, 6 * e]], { cor, larg: 9 * e, suave: true });
        else {
          S.circ(s * d, 0, 40 * e, { ry: 48 * e, cor: '#ffffff' });
          S.mascara(P => P.ellipse(s * d, 0, 40 * e, 48 * e, 0, 0, TAU), () => {
            S.circ(s * d + ox * 17 * e - s * 5 * e, oy * 22 * e, 23 * e, { ry: 28 * e, cor });
            S.circ(s * d + ox * 17 * e - s * 5 * e - 8 * e, oy * 22 * e - 11 * e, 8 * e, { cor: '#ffffff' });
            S.circ(s * d - 8 * e, 16 * e, 46 * e, { ry: 44 * e, borda: '#21104a1c', larg: 14 * e });
            if (pal) S.ret(s * d - 50 * e, -60 * e, 100 * e, 12 * e + 96 * e * pal, { cor: o.pele || '#ff8a5f' });
          });
        }
        if (o.sobrancelha !== undefined) {
          const b = o.sobrancelha, // -1 bravo, 1 preocupado
            alto = (o.olho === 'ponto' ? -36 : -68) * e;
          S.linha([[s * (d - 28 * e), alto - b * 12 * e], [s * (d + 26 * e), alto + b * 12 * e]], { cor: o.pelo || cor, larg: 13 * e });
        }
      }
      S.grupo({ x: 0, y: (o.olho === 'ponto' ? 40 : 70) * e }, () => boca(o.boca || 'sorriso', e, cor));
    });
  }
  /* braço ou perna que dobra: de a até b, com o comprimento pedido */
  function membro(a, b, o = {}) {
    const L = o.comp || 200,
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      d = Math.hypot(dx, dy) || 1,
      f = Math.sqrt(Math.max(0, (L / 2) ** 2 - (Math.min(d, L) / 2) ** 2)) * (o.dobra === undefined ? 1 : o.dobra),
      m = [(a[0] + b[0]) / 2 - (dy / d) * f, (a[1] + b[1]) / 2 + (dx / d) * f],
      q = [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2],
      larg = o.larg || 40,
      cor = o.cor || COR.tinta;
    const risca = (c, w, ox, oy, ate = 1) => {
      ctx.save();
      ctx.lineCap = o.reto ? 'butt' : 'round';
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      for (let i = 0; i <= 18; i++) {
        const u = (i / 18) * ate,
          p = [0, 1].map(j => (1 - u) ** 2 * a[j] + 2 * u * (1 - u) * q[j] + u * u * b[j]);
        i ? ctx.lineTo(p[0] + ox, p[1] + oy) : ctx.moveTo(p[0] + ox, p[1] + oy);
      }
      ctx.stroke();
      ctx.restore();
    };
    risca(cor, larg, 0, 0);
    risca(escura(cor, 0.18), larg * 0.34, larg * 0.24, larg * 0.16);
    if (o.manga) {
      risca(o.manga, larg * 1.3, 0, 0, o.ateManga || 0.45);
      risca(escura(o.manga, 0.2), larg * 0.36, larg * 0.36, larg * 0.2, o.ateManga || 0.45);
    }
    if (o.mao) {
      S.circ(b[0], b[1], larg * 0.72, { cor: o.mao });
      const g = Math.atan2(b[1] - q[1], b[0] - q[0]);
      S.linha([[b[0] + Math.cos(g - 1.3) * larg * 0.45, b[1] + Math.sin(g - 1.3) * larg * 0.45], [b[0] + Math.cos(g - 0.75) * larg * 1.08, b[1] + Math.sin(g - 0.75) * larg * 1.08]], { cor: o.mao, larg: larg * 0.46 });
      S.circ(b[0] + larg * 0.14, b[1] + larg * 0.12, larg * 0.36, { cor: escura(o.mao, 0.1) });
    }
  }
  const CABELO = {
    curto: 'M-84 -14 C-104 -96 -40 -128 14 -118 C76 -122 100 -66 84 -8 C78 -40 60 -56 34 -62 C-4 -50 -50 -52 -66 -48 C-76 -40 -80 -28 -84 -14Z',
    longo: 'M-88 118 C-124 60 -112 -124 4 -122 C116 -122 122 62 88 118 C74 118 70 40 74 -10 C62 -34 40 -58 20 -66 C-12 -40 -50 -34 -70 -20 C-70 40 -74 118 -88 118Z',
    coque: 'M-84 -8 C-98 -84 -52 -112 -28 -114 C-46 -160 46 -160 28 -114 C64 -108 98 -78 84 -8 C70 -46 40 -62 0 -64 C-40 -62 -70 -46 -84 -8Z',
    cacheado: 'M-86 20 C-120 10 -118 -36 -98 -46 C-112 -86 -72 -112 -50 -104 C-36 -138 20 -138 34 -110 C70 -120 108 -88 94 -50 C120 -34 114 12 86 20 C84 -10 72 -40 40 -52 C10 -44 -40 -44 -64 -40 C-78 -20 -82 0 -86 20Z',
    careca: '',
  };
  function pessoa(o = {}) {
    const p = { pele: '#e8935a', cabelo: '#2b1650', estilo: 'curto', roupa: COR.roxo, calca: '#2a2f8f', sapato: COR.coral, ...o },
      t = p.t || 0,
      resp = Math.sin(t * 2.4) * 4,
      dE = p.maoE || [-128, -300],
      dD = p.maoD || [128, -300],
      nuca = -520 + resp;
    S.grupo({ x: p.x || CX, y: p.y || 1300, esc: p.esc || 1, rot: p.rot }, () => {
      if (!p.busto) {
        for (const s of [-1, 1]) {
          const pe = (s < 0 ? p.peE : p.peD) || [s * 52, -16];
          membro([s * 36, -285], [pe[0], pe[1] - 18], { comp: 262, larg: 70, cor: p.calca, dobra: s < 0 ? 0.55 : -0.55 });
          solido(P => P.roundRect(-38, -26, 88, 46, [24, 30, 12, 12]), p.sapato, { x: pe[0] - (s < 0 ? 12 : 0), y: pe[1], esc: [s < 0 ? -1 : 1, 1], vol: 10 });
        }
      }
      const atras = p.bracoAtras;
      // o cotovelo sempre aponta para fora do corpo
      const cotovelo = (s, m) => (Math.sign(m[1] - nuca - 40) || 1) * -s;
      const braco = s => membro([s * 82, nuca + 40], s < 0 ? dE : dD, { comp: 262, larg: 42, cor: p.pele, manga: p.roupa, ateManga: p.manga || 0.42, mao: p.pele, dobra: cotovelo(s, s < 0 ? dE : dD) * ((s < 0 ? p.dobraE : p.dobraD) || 1) });
      if (p.estilo === 'longo') solido('M-96 -50 C-116 40 -112 120 -92 150 L92 150 C112 120 116 40 96 -50Z', escura(p.cabelo, 0.1), { y: -640 + resp, vol: 0 });
      if (atras) braco(-1), braco(1);
      membro([0, nuca - 40], [0, nuca + 26], { comp: 1, larg: 54, cor: escura(p.pele, 0.16) });
      solido('M-64 -250 C-108 -246 -122 -222 -118 -180 L-88 0 C-86 16 -76 22 -60 22 L60 22 C76 22 86 16 88 0 L118 -180 C122 -222 108 -246 64 -250 C40 -226 -40 -226 -64 -250Z', p.roupa, { y: -270 + resp * 0.5, vol: 24, dentro: p.estampa });
      if (!atras) braco(-1), braco(1);
      S.grupo({ x: 0, y: nuca - 124, rot: (p.cabeca || 0) + Math.sin(t * 1.7) * 0.02 }, () => {
        for (const s of [-1, 1]) S.circ(s * 82, 10, 19, { ry: 24, cor: s > 0 ? escura(p.pele, 0.14) : p.pele });
        solido('M-80 -30 C-80 -104 80 -104 80 -30 L78 26 C74 76 40 96 0 96 C-40 96 -74 76 -78 26Z', p.pele, { vol: 18 });
        const [ox, oy] = p.olhar || [0, 0];
        rosto(ox * 10, 8 + oy * 8, 0.92, { olho: 'ponto', olhar: p.olhar, boca: p.boca, t, fase: p.fase, sobrancelha: p.sobrancelha === undefined ? 0 : p.sobrancelha, pelo: p.cabelo, bochecha: '#ff4f5e55' });
        S.linha([[ox * 14 - 3, 20 + oy * 8], [ox * 14 + 8, 34 + oy * 8], [ox * 14 - 3, 37 + oy * 8]], { cor: escura(p.pele, 0.3), larg: 7 });
        if (CABELO[p.estilo] === undefined) throw Error(`estilo "${p.estilo}" não existe: ${Object.keys(CABELO).join(', ')}`);
        if (CABELO[p.estilo]) solido(CABELO[p.estilo], p.cabelo, { vol: 16, claro: '#ffffff30' });
        if (p.chapeu) p.chapeu();
      });
    });
  }

  /* ---------- líquido, gráfico, tempo ---------- */
  function recipiente(forma, v, o = {}) {
    const P = vira(forma),
      [y0, y1] = o.faixa || [-112, 112],
      cor = o.cor || COR.ciano,
      t = o.t || 0,
      y = lerp(y1, y0, clamp(v)),
      onda = (x, f, a) => y + Math.sin(x * 0.035 + t * f) * a * (v > 0.01 && v < 0.995 ? 1 : 0);
    S.grupo({ x: o.x || 0, y: o.y || 0, esc: o.esc, rot: o.rot }, () => {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = o.borda || '#ffffff';
      ctx.lineWidth = (o.larg || 7) * 2;
      ctx.stroke(P);
      ctx.fillStyle = o.vidro || '#0c2f8c';
      ctx.fill(P);
      ctx.save();
      ctx.clip(P);
      for (const [f, a, c, dy] of [[3, 6, escura(cor, 0.25), -9], [-4, 5, cor, 0]]) {
        const L = [[-260, y1 + 40]];
        for (let x = -260; x <= 260; x += 13) L.push([x, onda(x, f, a) + dy]);
        L.push([260, y1 + 40]);
        if (v > 0.005) S.area(L, { cor: c });
      }
      if (v > 0.08)
        for (let i = 0; i < 6; i++) {
          const u = (t * (0.3 + hash(i) * 0.4) + hash(i + 9)) % 1;
          S.circ((hash(i + 4) - 0.5) * 120, lerp(y1, y + 14, u), 3 + hash(i + 2) * 5, { cor: '#ffffff66' });
        }
      const Q = new Path2D();
      Q.rect(-3000, -3000, 6000, 6000);
      Q.addPath(P);
      ctx.translate(-20, -8);
      ctx.fillStyle = '#21104a3a';
      ctx.fill(Q, 'evenodd');
      ctx.translate(34, 15);
      ctx.fillStyle = '#ffffff55';
      ctx.fill(Q, 'evenodd');
      ctx.restore();
    });
  }
  function barras(x, y, w, h, dados, u = 1, o = {}) {
    const n = dados.length,
      max = o.max || Math.max(...dados.map(d => d.v)),
      passo = w / n,
      lb = Math.min(passo * 0.66, 210);
    S.ret(x - 20, y, w + 40, 16, { r: 8, cor: o.base || '#ffffff' });
    dados.forEach((d, i) => {
      const q = back(clamp(u * (1 + (n - 1) * 0.25) - i * 0.25)),
        al = Math.max(0, (h * d.v * q) / max),
        bx = x + passo * (i + 0.5) - lb / 2,
        cor = d.cor || [COR.ciano, COR.amarelo, COR.coral, COR.menta, COR.rosa][i % 5];
      if (al < 2) return;
      solido(P => P.roundRect(0, 0, lb, al + 1, [Math.min(26, al / 2), Math.min(26, al / 2), 0, 0]), cor, { x: bx, y: y - al, vol: 20, dentro: d.dentro && (() => d.dentro(lb, al)) });
      if (q > 0.5) letra(d.texto === undefined ? Math.round(d.v * clamp(q)).toLocaleString('pt-BR') : d.texto, bx + lb / 2, y - al - 52, { tam: o.tam || 76, cor: o.cor || '#ffffff', max: passo * 0.96 });
      if (d.nome) S.texto(d.nome, bx + lb / 2, y + 66, { tam: o.tamNome || 42, al: 'c', cor: o.cor || '#ffffff', max: passo - 12 });
    });
  }
  function curva(x, y, w, h, pontos, u = 1, o = {}) {
    const max = Math.max(...pontos),
      min = o.min === undefined ? Math.min(0, ...pontos) : o.min,
      cor = o.cor || COR.amarelo,
      P = pontos.map((v, i) => [x + (w * i) / (pontos.length - 1), y - (h * (v - min)) / (max - min || 1)]),
      q = motor.smooth(P, 10),
      n = Math.max(2, Math.ceil(q.length * clamp(u)));
    for (let i = 0; i <= 4; i++) S.linha([[x, y - (h * i) / 4], [x + w, y - (h * i) / 4]], { cor: '#ffffff30', larg: 4 });
    if (u <= 0.01) return P[0];
    const L = q.slice(0, n);
    S.area([[x, y], ...L, [L.at(-1)[0], y]], { cor: S.degrade(0, y - h, 0, y, [cor + 'aa', cor + '00']) });
    S.linha(L.map(p => [p[0] + 4, p[1] + 12]), { cor: '#21104a55', larg: 18 });
    const f = S.linha(L, { cor, larg: 18 });
    S.circ(f[0], f[1], 24, { cor: '#ffffff', borda: cor, larg: 12 });
    return f;
  }
  function rosca(x, y, r, fatias, u = 1, o = {}) {
    const soma = fatias.reduce((s, f) => s + f.v, 0),
      larg = o.larg || r * 0.42;
    S.circ(x + 6, y + 18, r + larg / 2, { cor: '#21104a44' });
    let a = -Math.PI / 2;
    const fim = a + TAU * clamp(u);
    ctx.save();
    ctx.lineWidth = larg;
    fatias.forEach((f, i) => {
      const b = Math.min(fim, a + (TAU * f.v) / soma);
      if (b > a) {
        const cor = f.cor || [COR.amarelo, COR.ciano, COR.coral, COR.menta][i % 4];
        ctx.strokeStyle = cor;
        ctx.beginPath();
        ctx.arc(x, y, r, a, b + 0.004);
        ctx.stroke();
        ctx.strokeStyle = escura(cor, 0.22);
        ctx.save();
        ctx.lineWidth = larg * 0.26;
        ctx.beginPath();
        ctx.arc(x, y, r - larg * 0.37, a, b + 0.004);
        ctx.stroke();
        ctx.restore();
      }
      a += (TAU * f.v) / soma;
    });
    ctx.restore();
  }
  function grade(n, x, y, w, colunas, passo, fn) {
    for (let i = 0; i < n; i++) fn(x + (w * ((i % colunas) + 0.5)) / colunas, y + Math.floor(i / colunas) * passo, i);
  }
  function relogio(x, y, r, v, o = {}) {
    const cor = o.cor || COR.coral;
    S.circ(x + r * 0.05, y + r * 0.12, r * 1.02, { cor: '#21104a55' });
    if (o.botao !== false) {
      solido(P => P.roundRect(-r * 0.13, -r * 1.34, r * 0.26, r * 0.4, 12), COR.amarelo, { x, y, vol: 10 });
      solido(P => P.roundRect(-r * 0.24, -r * 1.42, r * 0.48, r * 0.17, 14), COR.laranja, { x, y, vol: 10 });
    }
    solido(P => P.arc(0, 0, r, 0, TAU), cor, { x, y, vol: r * 0.12 });
    S.circ(x, y, r * 0.82, { cor: '#fffaf0' });
    if (v > 0.001) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, r * 0.74, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(v));
      ctx.closePath();
      ctx.fillStyle = o.fatia || COR.ciano;
      ctx.fill();
      ctx.restore();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12,
        g = i % 3 ? 0.71 : 0.64;
      S.linha([[x + Math.cos(a) * r * g, y + Math.sin(a) * r * g], [x + Math.cos(a) * r * 0.76, y + Math.sin(a) * r * 0.76]], { cor: COR.tinta, larg: r * (i % 3 ? 0.025 : 0.05) });
    }
    const a = -Math.PI / 2 + TAU * v;
    S.linha([[x - Math.cos(a) * r * 0.14, y - Math.sin(a) * r * 0.14], [x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62]], { cor: COR.tinta, larg: r * 0.075 });
    S.circ(x, y, r * 0.09, { cor });
  }
  function lente(x, y, r, u, fn, o = {}) {
    const e = back(clamp(u));
    if (u <= 0.02) return;
    if (o.alvo) {
      const a = Math.atan2(o.alvo[1] - y, o.alvo[0] - x),
        q = 0.22;
      S.area([[x + Math.cos(a - q) * r * e, y + Math.sin(a - q) * r * e], o.alvo, [x + Math.cos(a + q) * r * e, y + Math.sin(a + q) * r * e]], { cor: o.cor || COR.amarelo });
    }
    S.circ(x + 8, y + 22, r * e + 16, { cor: '#21104a55' });
    S.circ(x, y, r * e + 16, { cor: o.cor || COR.amarelo });
    S.mascara(P => P.arc(x, y, r * e, 0, TAU), () => {
      S.circ(x, y, r * e + 2, { cor: o.fundo || COR.tinta });
      S.grupo({ x, y, esc: e }, fn);
      S.circ(x + 12, y + 14, r * e + 6, { borda: '#21104a40', larg: 26 });
      S.circ(x - r * 0.5 * e, y - r * 0.62 * e, r * 0.2 * e, { ry: r * 0.08 * e, rot: -0.65, cor: '#ffffff88' });
    });
  }
  function moeda(x, y, r, o = {}) {
    const g = Math.cos(o.giro || 0),
      l = Math.max(0.08, Math.abs(g)),
      cor = o.cor || '#ffc21f';
    S.grupo({ x, y }, () => {
      S.circ(r * 0.16 * (1 - l) + 4, r * 0.1, r * l + r * 0.05, { ry: r, cor: escura(cor, 0.4) });
      S.circ(0, 0, r * l, { ry: r, cor });
      S.circ(0, 0, r * 0.78 * l, { ry: r * 0.78, cor: clara(cor, 0.3), borda: escura(cor, 0.2), larg: r * 0.07 });
      S.decorativo(() => S.grupo({ esc: [l, 1] }, () => S.texto(o.texto || '$', 0, r * 0.4, { tam: r * (1.1 - 0.16 * (o.texto || '$').length), fonte: 'titulo', al: 'c', cor: escura(cor, 0.4) })));
    });
  }
  function calendario(x, y, w, alto, grande, o = {}) {
    S.grupo({ x, y, rot: o.rot === undefined ? 0.06 : o.rot, esc: o.esc }, () => {
      S.ret(-w / 2 + 6, -w / 2 + 16, w, w, { r: w * 0.12, cor: '#21104a55' });
      solido(P => P.roundRect(-w / 2, -w / 2, w, w, w * 0.12), '#ffffff', { vol: w * 0.06, dentro: () => S.ret(-w / 2, -w / 2, w, w * 0.31, { cor: o.cor || COR.coral }) });
      for (const s of [-1, 1]) S.ret(s * w * 0.24 - w * 0.035, -w * 0.58, w * 0.07, w * 0.18, { r: 9, cor: COR.tinta });
      S.texto(alto, 0, -w * 0.29, { tam: w * 0.16, fonte: 'titulo', al: 'c', cor: '#ffffff', max: w * 0.84 });
      S.texto(grande, 0, w * 0.36, { tam: w * 0.52, fonte: 'titulo', al: 'c', cor: COR.tinta, max: w * 0.84 });
    });
  }

  /* ---------- ação ---------- */
  function seta(P, u = 1, o = {}) {
    const larg = o.larg || 34,
      cor = o.cor || COR.amarelo;
    if (u <= 0.02) return;
    S.linha(P.map(p => [p[0] + 4, p[1] + 14]), { cor: '#21104a55', larg, suave: true, ate: u, ponta: true });
    S.linha(P, { cor, larg, suave: true, ate: u, ponta: true });
  }
  function explosao(x, y, r, u, cores = [COR.laranja, COR.amarelo, '#fff6b0', '#ffffff']) {
    if (u <= 0 || u >= 1) return;
    const some = 1 - ramp(u, 0.6, 1);
    cores.forEach((cor, j) => {
      const k = r * (1 - j * 0.23) * ease(Math.min(1, u * 3.2 - j * 0.2 > 0 ? u * 3.2 - j * 0.2 : 0)) * some;
      for (let i = 0; i < 11; i++) {
        const a = (i * TAU) / 11 + j,
          q = k * (0.5 + 0.16 * hash(i + j * 9));
        S.circ(x + Math.cos(a) * q, y + Math.sin(a) * q, k * (0.4 + 0.18 * hash(i * 3 + j)), { cor });
      }
    });
    for (let i = 0; i < 16; i++) {
      const a = (i * TAU) / 16 + hash(i) * 0.3,
        d = r * (0.9 + 1.1 * ease(u)) * (0.85 + hash(i + 5) * 0.4),
        c = r * 0.2 * (1 - u);
      S.linha([[x + Math.cos(a) * d, y + Math.sin(a) * d], [x + Math.cos(a) * (d + c), y + Math.sin(a) * (d + c)]], { cor: cores[i % 2], larg: Math.max(2, r * 0.05 * (1 - u)) });
    }
  }
  function confete(x, y, u, n = 40, raio = 620) {
    if (u <= 0 || u >= 1) return;
    const C = [COR.amarelo, COR.coral, COR.ciano, COR.menta, COR.rosa, '#ffffff'];
    for (let i = 0; i < n; i++) {
      const a = hash(i) * TAU,
        d = raio * (0.3 + 0.7 * hash(i + 50)) * (1 - (1 - u) ** 3),
        w = 14 + hash(i + 9) * 20;
      S.grupo({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d + 520 * u * u, rot: hash(i + 7) * 6 + u * 9, esc: [1, Math.cos(u * 20 + i)], alfa: (1 - u) * 3 }, () =>
        i % 3 ? S.ret(-w / 2, -w / 3, w, w * 0.66, { r: 4, cor: C[i % 6] }) : S.circ(0, 0, w * 0.4, { cor: C[i % 6] }),
      );
    }
  }
  function gotas(x0, y0, x1, y1, t, o = {}) {
    const n = o.n || 40,
      cor = o.cor || '#d6f8ff',
      q = o.forca === undefined ? 1 : o.forca;
    for (let i = 0; i < n * q; i++) {
      const u = (t * (o.vel || 1.6) * (0.85 + hash(i) * 0.3) + hash(i + 31)) % 1,
        a = hash(i + 77),
        x = lerp(lerp(x0[0], x0[1], a), lerp(x1[0], x1[1], a), u),
        y = lerp(y0, y1, u),
        c = o.comp || 54;
      S.linha([[x, y], [x + ((lerp(x1[0], x1[1], a) - lerp(x0[0], x0[1], a)) / (y1 - y0)) * c, Math.min(y1, y + c)]], { cor, larg: o.larg || 9 });
      if (u > 0.9 && o.respingo !== false) S.circ(x + (hash(i + 3) - 0.5) * 60, y1 - (u - 0.9) * 260 * hash(i), 7, { cor });
    }
  }

  /* ---------- camada editorial ---------- */
  const base = motor.editorial2d(S, { cor: { ...COR, forte: COR.amarelo, apoio: COR.ciano }, legenda: 'contorno', titulo: 'limpo', tam: { legenda: 58, rotulo: 46 } }),
    TL = 58;
  function titulo(o, t) {
    const u = back(lin(t, o.a, o.a + 0.26)) * (1 - ramp(t, o.b - 0.12, o.b)),
      v = back(lin(t, o.a + 0.1, o.a + 0.36)) * (1 - ramp(t, o.b - 0.12, o.b)),
      y = o.sub ? 268 : 292;
    if (o.sub) {
      faixa(o.sub, CX, y + 118, { tam: 50, max: 800, cor: COR.tinta, tinta: '#ffffff', u: v });
    }
    const w = faixa(o.texto, CX, y, { tam: 92, max: 800, cor: o.cor || COR.amarelo, tinta: o.tinta, u });
    if (u > 0.95) motor.registrar('título', CX - w / 2, y - 60, CX + w / 2, y + (o.sub ? 150 : 60), o.texto);
  }
  function rotulo(o, t) {
    const u = back(lin(t, o.a, o.a + 0.22)) * (1 - ramp(t, o.b - 0.1, o.b)),
      n = 46,
      w = S.medir(o.texto, n, 'titulo') + n,
      x = clamp(o.x, Z.x0 + 14, Z.x1 - w - 14) + w / 2,
      y = o.y - n * 0.35,
      cor = o.cor || COR.coral;
    if (o.alvo) {
      const [ax, ay] = o.alvo,
        by = ay < y ? y - 28 : y + 28;
      S.linha([[ax, ay], [clamp(ax, x - w / 2 + 30, x + w / 2 - 30), by]], { cor: '#ffffff', larg: 9, ate: clamp(u) });
      S.circ(ax, ay, 17 * clamp(u), { cor, borda: '#ffffff', larg: 7 });
    }
    faixa(o.texto, x, y, { tam: n, cor, tinta: o.cor ? COR.tinta : '#ffffff', u, rot: -0.045 });
    if (u > 0.95) motor.registrar('rótulo', x - w / 2, y - 32, x + w / 2, y + 32, o.texto);
  }
  function aviso(o, t) {
    const a = Math.min(ramp(t, o.a, o.a + 0.25), 1 - ramp(t, o.b - 0.15, o.b)),
      n = 28,
      w = S.medir(o.texto, n) / 2 + 40,
      y = o.y === undefined ? Z.y1 - 216 : o.y;
    S.grupo({ x: CX, y, alfa: a }, () => {
      S.area([[-w, 0], [-w + 26, -26], [w - 26, -26], [w, 0], [w - 26, 26], [-w + 26, 26]], { cor: '#21104ae6' });
      S.texto(o.texto, 0, 10, { tam: n, al: 'c', cor: '#ffffff' });
    });
    motor.registrar('aviso', CX - w, y - 26, CX + w, y + 26, o.texto);
  }
  function capa(linhas) {
    const n = linhas.length;
    ctx.fillStyle = S.degrade(0, 0, 0, 800, ['#21104aaa', '#21104a00']);
    ctx.fillRect(0, 0, 1080, 800);
    let y = 320;
    linhas.forEach((s, i) => {
      const f = i === n - 1,
        tam = f ? 230 : 96;
      const real = Math.min(tam, (tam * 860) / S.medir(s, tam, 'titulo'));
      if (i) y += real * 0.72 + 20;
      faixa(s, CX, y, { tam, max: 860, cor: f ? COR.amarelo : COR.tinta, tinta: f ? COR.tinta : '#ffffff', rot: -0.06, larga: f });
      y += real * 0.72;
    });
  }
  const kit = {
    ...S, S, ...motor.util, COR, TEMAS, FORMA, CX, zona: Z, mistura, escura, clara, solido, fundo, palco, raios, camera, sombra, letra, faixa, numero, rosto,
    membro, pessoa, recipiente, barras, curva, rosca, grade, relogio, lente, moeda, calendario, seta, explosao, confete, gotas,
  };
  return { ...base, titulo, rotulo, aviso, capa, kit, medir: s => S.medir(s, TL, 'texto'), larguraLegenda: 800, entrada: 'varredura', trilha: 'curiosa' };
};
