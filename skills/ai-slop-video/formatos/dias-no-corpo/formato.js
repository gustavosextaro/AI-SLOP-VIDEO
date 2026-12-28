/* Dias no corpo: carne molhada, sangue e órgãos em corte, feitos por conta (sem foto e sem 3D), com o marcador de tempo
   sempre na tela. Peças explicadas em kit.md. Nenhum tema de saúde mora aqui. */
const { createCanvas, Path2D } = require('@napi-rs/canvas');
module.exports = motor => {
  const S = motor.criarTela2d(),
    { ctx, W, H } = S,
    { clamp, lerp, ease, back, lin, ramp, hash } = motor,
    Z = motor.zonaEm(1),
    CX = (Z.x0 + Z.x1) / 2,
    TAU = Math.PI * 2;
  const COR = { tinta: '#1a0a10', papel: '#ffffff', carne: '#d8505a', rosa: '#f29a98', fundo: '#4a0f1c', arteria: '#d3232f', veia: '#3f66b8', osso: '#f3e3c3', gordura: '#f2c56a', ar: '#7fe6ff', amarelo: '#ffe03a', verde: '#3ddc84', laranja: '#ff9a3c', noite: '#0d1a2b' };

  /* ---------- cor ---------- */
  const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)),
    hex = a => '#' + a.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join(''),
    mistura = (a, b, u) => hex(rgb(a).map((v, i) => lerp(v, rgb(b)[i], clamp(u)))),
    escura = (a, u) => mistura(a, '#200410', u),
    clara = (a, u) => mistura(a, '#fff4ee', u);

  /* ---------- carne calculada ponto a ponto ---------- */
  const TAB = Float32Array.from({ length: 65536 }, (_, i) => hash(i * 1.37 + 0.11));
  function ruido(x, y, per = 0) {
    const xi = Math.floor(x), yi = Math.floor(y),
      p = x - xi, q = y - yi,
      u = p * p * (3 - 2 * p), v = q * q * (3 - 2 * q),
      a = per ? ((xi % per) + per) % per : xi & 255,
      b = per ? (a + 1) % per : (xi + 1) & 255,
      r = (yi & 255) << 8, s = ((yi + 1) & 255) << 8,
      A = TAB[r | a], B = TAB[r | b], C = TAB[s | a], D = TAB[s | b];
    return A + (B - A) * u + (C - A + (A - B - C + D) * u) * v;
  }
  const LW = 360, LH = 640,
    baixa = createCanvas(LW, LH), bg = baixa.getContext('2d'),
    im = bg.createImageData(LW, LH), PX = im.data;
  for (let i = 3; i < PX.length; i += 4) PX[i] = 255;
  const mostra = o => {
    bg.putImageData(im, 0, 0);
    ctx.save();
    ctx.imageSmoothingQuality = 'high';
    if (o.foco) ctx.filter = `blur(${o.foco}px)`;
    const m = o.foco ? o.foco * 2 : 0;
    ctx.drawImage(baixa, -m, -m, W + 2 * m, H + 2 * m);
    ctx.restore();
    if (o.escuro) {
      ctx.fillStyle = `rgba(24,3,12,${o.escuro})`;
      ctx.fillRect(0, 0, W, H);
    }
  };
  /* voar por dentro de um tubo vivo: garganta, artéria, intestino */
  function tunel(t, o = {}) {
    const cor = rgb(o.cor || COR.carne), fim = rgb(o.fim || COR.fundo), sujo = rgb(o.corSujo || '#5a4742'),
      x = o.x === undefined ? CX : o.x, y = o.y === undefined ? 800 : o.y,
      vel = o.vel === undefined ? 0.8 : o.vel, aneis = o.aneis || 1, raio = o.raio || 420,
      suj = clamp(o.sujo || 0), d = t * vel, cart = clamp(o.cartilagem || 0), clar = rgb('#f6d9c4');
    let e = 0;
    for (let j = 0; j < LH; j++)
      for (let i = 0; i < LW; i++, e += 4) {
        const px = i * 3, py = j * 3;
        let dx = px - x, dy = py - y;
        const k = Math.min(1, Math.hypot(dx, dy) / 1000);
        dx = px - lerp(x, 540, k);
        dy = py - lerp(y, 960, k);
        const r = Math.hypot(dx, dy) + 1,
          ang = (Math.atan2(dy, dx) / TAU + 0.5) * 8,
          n1 = ruido(ang, (raio / r) * 1.4 + d * 1.4, 8),
          z = raio / (r * (1 + (0.12 - 0.09 * cart) * (n1 - 0.5))),
          v = z + d,
          n2 = ruido(ang, v * 1.6 + 40, 8),
          n3 = ruido(ang * 4, v * 9, 32),
          n5 = ruido(ang * 11, v * 22, 88),
          ph = v * aneis * TAU * 1.5 + (n2 - 0.5) * lerp(2.4, 0.5, cart),
          h = Math.cos(ph), dh = Math.sin(ph),
          f = 1 - Math.exp(-Math.max(0, z - 0.35) * lerp(0.62, 0.3, cart));
        let l = 0.66 + 0.25 * dh + 0.16 * h + (n3 - 0.5) * 0.3 + (n5 - 0.5) * 0.1,
          g = dh * 0.75 + (n3 - 0.5) * 1.5 + (n5 - 0.5) * 1.1 - 0.72;
        g = g > 0 ? Math.min(1, g * g * 5) : 0;
        let R = cor[0] * l, G = cor[1] * l * (0.72 + 0.28 * l), B = cor[2] * l * (0.75 + 0.25 * l);
        if (cart) {
          // anel em C: faixa clara e saltada, aberta embaixo, onde a parede é só músculo
          const at = Math.abs(ang - 6), aberto = clamp((at - 0.75) * 3.2), q0 = clamp((h + 0.12) * 2.6), an = q0 * q0 * (3 - 2 * q0) * aberto * cart,
            som = 0.5 + 0.5 * clamp((dh + 1.15) * 0.9), sulco = 1 - 0.3 * cart * aberto * clamp(-h * 1.3 - 0.1);
          R = lerp(R, clar[0] * som, an * 0.78) * sulco;
          G = lerp(G, clar[1] * som, an * 0.78) * sulco;
          B = lerp(B, clar[2] * som, an * 0.78) * sulco;
          g = g * (1 - cart * 0.65) + cart * aberto * 0.5 * clamp((dh - 0.72) * 3.5) * clamp(n3 * 2.4 - 0.7);
        }
        if (suj) {
          const m = clamp((ruido(ang * 1.5, v * 2.1 + 9, 12) * 0.7 + n3 * 0.3 - (1 - suj)) * 7);
          R = lerp(R, sujo[0] * (0.5 + l * 0.9), m);
          G = lerp(G, sujo[1] * (0.5 + l * 0.9), m);
          B = lerp(B, sujo[2] * (0.5 + l * 0.9), m);
        }
        const w = 1 - f, b = g * 165 * w * Math.min(1, z * 1.15);
        PX[e] = lerp(R, fim[0], f) + b;
        PX[e + 1] = lerp(G, fim[1], f) + b * 0.92;
        PX[e + 2] = lerp(B, fim[2], f) + b * 0.9;
      }
    mostra(o);
    // luz que vem do fundo e beirada escura
    const q = ctx.createRadialGradient(x, y, 20, 540, 960, 1150);
    q.addColorStop(0, o.luz || '#ffd9a800');
    q.addColorStop(0.25, '#00000000');
    q.addColorStop(0.62, '#00000000');
    q.addColorStop(1, '#14020ad0');
    ctx.fillStyle = q;
    ctx.fillRect(0, 0, W, H);
  }
  /* parede viva vista de frente: fundo de quase tudo */
  function tecido(t, o = {}) {
    const cor = rgb(o.cor || COR.carne), esc = o.escala || 1, tipo = o.tipo || 'dobras',
      d = t * (o.vel === undefined ? 0.06 : o.vel), linha = new Float32Array(LW);
    let e = 0;
    for (let j = 0; j < LH; j++) {
      let ant = 0;
      for (let i = 0; i < LW; i++, e += 4) {
        const x = (i / 60) * esc, y = (j / 60) * esc + d,
          wx = ruido(x * 0.8 + 7, y * 0.8 + d) - 0.5, wy = ruido(x * 0.8 + 31, y * 0.8) - 0.5;
        let h;
        if (tipo === 'bolhas') {
          // células coladas: distância ao centro mais próximo
          const cx = x * 1.3 + wx * 0.5, cy = y * 1.3 + wy * 0.5, xi = Math.floor(cx), yi = Math.floor(cy);
          let m = 9;
          for (let a = -1; a < 2; a++)
            for (let b = -1; b < 2; b++) {
              const s = ((yi + b) & 255) << 8 | ((xi + a) & 255), qx = xi + a + 0.2 + TAB[s] * 0.6 - cx, qy = yi + b + 0.2 + TAB[(s + 911) & 65535] * 0.6 - cy, k = qx * qx + qy * qy;
              if (k < m) m = k;
            }
          h = Math.sqrt(Math.max(0, 0.62 - m)) * 1.5;
        } else {
          const n = ruido(x * 0.7 + wx * 2.4, y * 1.15 + wy * 2.4);
          h = Math.sqrt(1 - Math.abs(2 * n - 1)) * (tipo === 'liso' ? 0.5 : 1.25);
        }
        const f = ruido(x * 7, y * 7), g2 = h + f * 0.1,
          nx = (g2 - ant) * 7, ny = (g2 - linha[i]) * 7;
        ant = linha[i] = g2;
        if (!i || !j) { PX[e] = cor[0] * 0.6; PX[e + 1] = cor[1] * 0.6; PX[e + 2] = cor[2] * 0.6; if (j || i) { /* borda some no recorte */ } }
        const q = 1 / Math.hypot(nx, ny, 1), dif = Math.max(0, (nx * 0.5 + ny * 0.62 + 0.6) * q),
          sp = Math.max(0, (nx * 0.3 + ny * 0.42 + 0.86) * q) ** 40,
          l = 0.26 + 0.62 * dif + 0.22 * h, b = sp * 120;
        PX[e] = cor[0] * l + b;
        PX[e + 1] = cor[1] * l * (0.62 + 0.38 * l) + b * 0.9;
        PX[e + 2] = cor[2] * l * (0.66 + 0.34 * l) + b * 0.9;
      }
    }
    for (let j = 0; j < LH; j++) for (let k = 0; k < 3; k++) PX[j * LW * 4 + k] = PX[j * LW * 4 + 4 + k];
    for (let i = 0; i < LW * 4; i++) PX[i] = PX[i + LW * 4];
    mostra(o);
    const q = ctx.createRadialGradient(540, 860, 300, 540, 900, 1150);
    q.addColorStop(0, '#00000000');
    q.addColorStop(1, '#12020ad8');
    ctx.fillStyle = q;
    ctx.fillRect(0, 0, W, H);
  }
  /* fundo liso de estúdio, para respirar entre as carnes */
  function estudio(cor = COR.noite, o = {}) {
    const g = ctx.createRadialGradient(o.x || CX, o.y || 760, 60, 540, 900, 1250);
    g.addColorStop(0, mistura(cor, '#ffffff', o.claro === undefined ? 0.28 : o.claro));
    g.addColorStop(1, cor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  /* ---------- volume: qualquer forma vira órgão molhado ---------- */
  const GRAO = S.tela(512, 512, g => {
    const d = g.createImageData(512, 512);
    for (let j = 0, e = 0; j < 512; j++)
      for (let i = 0; i < 512; i++, e += 4) {
        const v = ruido(i / 34, j / 34) * 0.6 + ruido(i / 9, j / 9) * 0.4;
        d.data[e] = d.data[e + 1] = d.data[e + 2] = v > 0.5 ? 255 : 0;
        d.data[e + 3] = Math.abs(v - 0.5) * 110;
      }
    g.putImageData(d, 0, 0);
  });
  function volumeEm(g, d, o = {}) {
    const P = typeof d === 'string' ? new Path2D(d) : d,
      cor = o.cor || COR.carne, e = o.esp || 40;
    g.save();
    g.lineJoin = g.lineCap = 'round';
    if (o.sombra !== false) {
      g.save();
      g.shadowColor = '#12000890';
      g.shadowBlur = e * 0.9;
      g.shadowOffsetY = e * 0.4;
      g.fillStyle = cor;
      g.fill(P);
      g.restore();
    } else {
      g.fillStyle = cor;
      g.fill(P);
    }
    g.clip(P);
    g.save();
    g.globalAlpha = o.textura === undefined ? 0.5 : o.textura;
    for (let y = -1024; y < 2048; y += 512) for (let x = -1024; x < 2048; x += 512) g.drawImage(GRAO, x, y);
    g.restore();
    if (o.dentro) o.dentro(g);
    g.filter = `blur(${e * 0.42}px)`;
    g.save();
    g.translate(-e * 0.22, -e * 0.34);
    g.strokeStyle = escura(cor, 0.72) + 'd8';
    g.lineWidth = e * 1.15;
    g.stroke(P);
    g.restore();
    g.filter = `blur(${e * 0.16}px)`;
    g.save();
    g.translate(e * 0.52, e * 0.62);
    g.strokeStyle = clara(cor, 0.8) + (o.brilho === 0 ? '00' : 'b0');
    g.lineWidth = e * 0.2;
    g.stroke(P);
    g.restore();
    g.filter = 'none';
    g.strokeStyle = escura(cor, 0.62);
    g.lineWidth = Math.max(3, e * 0.1);
    g.stroke(P);
    g.restore();
  }
  const volume = (d, o = {}) => S.grupo({ x: o.x || 0, y: o.y || 0, esc: o.esc, rot: o.rot, alfa: o.alfa }, () => volumeEm(ctx, d, o));
  /* tubo: vaso, brônquio, esôfago. P = pontos */
  function tuboEm(g, P, larg, cor, o = {}) {
    const q = motor.util.smooth(P, 14),
      risca = (c, w, dx = 0, dy = 0) => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        q.forEach((p, i) => (i ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy)));
        g.stroke();
      };
    g.save();
    g.lineJoin = 'round';
    g.lineCap = o.reto ? 'butt' : 'round';
    risca(escura(cor, 0.7), larg + Math.max(4, larg * 0.1));
    risca(escura(cor, 0.35), larg);
    risca(cor, larg * 0.72, -larg * 0.07, -larg * 0.05);
    risca(clara(cor, 0.28), larg * 0.36, -larg * 0.13, -larg * 0.08);
    if (larg > 14) risca(clara(cor, 0.8), larg * 0.09, -larg * 0.22, -larg * 0.12);
    if (o.aneis) {
      let s = 0;
      for (let i = 1; i < q.length; i++) {
        s += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
        if (s < o.aneis) continue;
        s = 0;
        const a = Math.atan2(q[i][1] - q[i - 1][1], q[i][0] - q[i - 1][0]) + Math.PI / 2, c = Math.cos(a) * larg * 0.46, n = Math.sin(a) * larg * 0.46;
        g.strokeStyle = escura(cor, 0.45) + 'aa';
        g.lineWidth = o.aneis * 0.3;
        g.beginPath();
        g.moveTo(q[i][0] - c, q[i][1] - n);
        g.lineTo(q[i][0] + c, q[i][1] + n);
        g.stroke();
      }
    }
    g.restore();
  }
  const tubo = (P, larg = 40, cor = COR.arteria, o = {}) => tuboEm(ctx, P, larg, cor, o);

  /* ---------- figurinhas guardadas: cada órgão é desenhado uma vez ---------- */
  const guarda = {};
  const folha = (nome, w, h, fn) => guarda[nome] || (guarda[nome] = S.tela(w, h, g => { g.translate(w / 2, h / 2); fn(g); }));
  const cola = (f, o = {}) => S.grupo({ x: o.x === undefined ? CX : o.x, y: o.y === undefined ? 800 : o.y, esc: o.esc, rot: o.rot, alfa: o.alfa }, () => {
    if (o.aceso) {
      ctx.shadowColor = o.corAceso || '#ffb070';
      ctx.shadowBlur = 90 * o.aceso;
    }
    ctx.drawImage(f, -f.width / 2, -f.height / 2);
  });
  const ramos = (g, x, y, a, comp, larg, n, cor, sem, abre = 0.55) => {
    if (!n) return;
    const P = [[x, y]];
    for (let i = 1; i < 4; i++) P.push([x + Math.cos(a) * comp * (i / 3) + (hash(sem + i) - 0.5) * comp * 0.24, y + Math.sin(a) * comp * (i / 3) + (hash(sem + i * 3) - 0.5) * comp * 0.24]);
    tuboEm(g, P, larg, cor);
    const [u, v] = P[3];
    ramos(g, u, v, a - abre * (0.6 + hash(sem + 7) * 0.7), comp * 0.74, larg * 0.62, n - 1, cor, sem * 1.7 + 3, abre);
    ramos(g, u, v, a + abre * (0.6 + hash(sem + 9) * 0.7), comp * 0.74, larg * 0.62, n - 1, cor, sem * 1.3 + 8, abre);
  };
  const CORACAO = 'M-60 -150 C-10 -205 120 -195 190 -120 C262 -40 250 80 205 170 C170 245 130 290 92 318 C70 330 40 320 5 292 C-90 220 -190 130 -215 20 C-232 -70 -170 -150 -60 -150Z';
  const desCoracao = g => {
    tuboEm(g, [[-165, 60], [-172, -120], [-168, -330]], 84, COR.veia);
    tuboEm(g, [[-150, 120], [-190, 210], [-196, 300]], 70, COR.veia);
    tuboEm(g, [[210, -70], [290, -100], [350, -96]], 46, COR.veia);
    tuboEm(g, [[-10, -120], [-34, -250], [40, -322], [130, -290], [160, -200], [162, -90]], 104, COR.arteria);
    for (const [x, y, a] of [[-6, -302, -20], [44, -326, 4], [96, -314, 24]]) tuboEm(g, [[x, y + 20], [x + a * 0.4, y - 40], [x + a, y - 110]], 38, COR.arteria);
    tuboEm(g, [[10, -80], [56, -190], [170, -206], [320, -218]], 84, '#6a7fc4');
    volumeEm(g, 'M-200 -60 C-250 -140 -170 -210 -80 -180 C-30 -160 -40 -80 -90 -40 C-140 0 -180 -10 -200 -60Z', { cor: '#b83440', esp: 40 });
    volumeEm(g, CORACAO, {
      cor: '#cf3a42', esp: 78,
      dentro(q) {
        q.filter = 'blur(5px)';
        q.fillStyle = COR.gordura + 'c8';
        for (const [x, y, a, b, r] of [[-70, -120, 90, 24, 0.3], [70, -110, 80, 22, -0.1], [40, -30, 24, 90, -0.35], [90, 90, 16, 80, -0.2]]) { q.beginPath(); q.ellipse(x, y, a, b, r, 0, 7); q.fill(); }
        q.filter = 'none';
      },
    });
    g.save();
    g.clip(new Path2D(CORACAO));
    ramos(g, 20, -110, 1.35, 150, 20, 5, COR.arteria, 3, 0.5);
    ramos(g, 60, -100, 1.15, 130, 13, 4, COR.veia, 21, 0.62);
    ramos(g, -110, -80, 1.7, 110, 14, 4, COR.arteria, 11, 0.55);
    g.restore();
    volumeEm(g, 'M60 -140 C110 -190 190 -170 205 -110 C180 -80 130 -96 100 -84 C70 -80 40 -110 60 -140Z', { cor: '#b83440', esp: 30 });
  };
  function coracao(t, o = {}) {
    const f = folha('coracao', 860, 980, desCoracao), bpm = o.bpm || 70,
      p = o.fase === undefined ? (t * bpm) / 60 % 1 : o.fase % 1,
      b = Math.exp(-p * 9) + 0.6 * Math.exp(-(((p - 0.28) * 11) ** 2));
    const e = o.esc === undefined ? 1 : o.esc;
    cola(f, { ...o, esc: [e * (1 + 0.06 * b), e * (1 + 0.035 * b)], rot: (o.rot || 0) + 0.018 * b });
    return b;
  }
  const PUL = 'M70 -330 C140 -350 230 -210 285 -40 C330 100 340 230 300 300 C260 345 170 290 110 262 C70 240 66 150 72 70 C78 -10 40 -90 46 -200 C48 -270 50 -320 70 -330Z',
    PUE = 'M-70 -330 C-140 -350 -230 -210 -285 -40 C-330 100 -340 230 -300 300 C-260 345 -170 290 -110 262 C-60 236 -60 190 -92 130 C-120 70 -60 20 -52 -60 C-44 -140 -48 -320 -70 -330Z';
  const desPulmoes = g => {
    const lobo = q => {
      q.strokeStyle = '#8c2434a0';
      q.lineWidth = 7;
      q.beginPath();
      q.moveTo(60, 60); q.bezierCurveTo(150, 10, 230, 20, 320, 120);
      q.moveTo(-60, 40); q.bezierCurveTo(-150, 0, -240, 40, -320, 150);
      q.stroke();
      q.fillStyle = '#ffe4dc40';
      for (let i = 0; i < 900; i++) { q.beginPath(); q.arc((hash(i) - 0.5) * 700, (hash(i + 0.4) - 0.5) * 720, 4 + hash(i * 2) * 7, 0, 7); q.fill(); }
    };
    for (const d of [PUL, PUE]) volumeEm(g, d, { cor: '#ee8f8c', esp: 74, dentro: lobo });
    g.save();
    const dois = new Path2D(PUL);
    dois.addPath(new Path2D(PUE));
    g.clip(dois);
    g.globalAlpha = 0.86;
    ramos(g, 30, -130, 0.75, 120, 30, 6, '#fbd9c8', 4, 0.48);
    ramos(g, -30, -130, Math.PI - 0.75, 120, 30, 6, '#fbd9c8', 9, 0.48);
    g.restore();
    tuboEm(g, [[0, -470], [0, -330], [0, -190]], 66, '#f6e2cf', { aneis: 26, reto: true });
    tuboEm(g, [[0, -200], [26, -160], [66, -112]], 46, '#f6e2cf', { aneis: 22 });
    tuboEm(g, [[0, -200], [-26, -160], [-66, -112]], 46, '#f6e2cf', { aneis: 22 });
  };
  /* ar: 0 vazio a 1 cheio; sem isso, respira sozinho */
  function pulmoes(t, o = {}) {
    const a = o.ar === undefined ? 0.5 - 0.5 * Math.cos(t * 2.1) : clamp(o.ar), e = o.esc === undefined ? 1 : o.esc,
      x = o.x === undefined ? CX : o.x, y = o.y === undefined ? 820 : o.y;
    cola(folha('pulmoes', 860, 980, desPulmoes), { ...o, x, y, esc: [e * (0.94 + 0.1 * a), e * (0.96 + 0.06 * a)] });
    if (o.fluxo) {
      // bolinhas de ar que descem pela traqueia e se espalham
      const cheio = o.fluxo;
      for (let i = 0; i < 46 * cheio; i++) {
        const u = (hash(i) + t * 0.55) % 1, l = i % 2 ? 1 : -1, s = clamp((u - 0.35) / 0.65);
        S.circ(x + e * l * (1 - (1 - s) ** 2) * (95 + 140 * hash(i + 2)) + (1 - s) * (hash(i + 3) - 0.5) * 30 * e, y + e * (-470 + Math.min(u / 0.35, 1) * 310 + s * (60 + 330 * hash(i + 6))), e * (6 + 6 * hash(i + 8)) * Math.sin(u * Math.PI) ** 0.5, { cor: (o.corAr || COR.ar) + 'dd' });
      }
    }
  }
  const FIGADO = 'M-210 -60 C-190 -130 -60 -130 60 -110 C150 -96 230 -90 235 -60 C230 -20 120 10 60 50 C0 100 -80 150 -150 130 C-220 100 -225 0 -210 -60Z',
    ESTOMAGO = 'M20 -170 C40 -190 66 -180 66 -150 C64 -110 110 -130 146 -80 C190 0 150 110 60 140 C-20 165 -80 130 -130 120 C-160 110 -150 70 -120 72 C-70 80 -20 70 6 20 C30 -40 0 -120 20 -170Z',
    RIM = 'M20 -110 C80 -110 100 -40 92 20 C84 90 40 120 0 112 C-40 100 -30 60 -14 34 C0 10 -10 -14 -24 -34 C-46 -70 -20 -110 20 -110Z';
  const ORGAO = {
    figado: g => volumeEm(g, FIGADO, { cor: '#9c3a35', esp: 60 }),
    estomago: g => { tuboEm(g, [[44, -150], [40, -210], [30, -270]], 40, '#e08a80'); volumeEm(g, ESTOMAGO, { cor: '#e58f84', esp: 54 }); },
    rins: g => { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); tuboEm(g, [[110, 10], [70, 40], [56, 240]], 16, '#e8c07a'); g.translate(150, 0); volumeEm(g, RIM, { cor: '#b5403f', esp: 44 }); g.restore(); } },
    intestino: g => {
      const P = [];
      for (let i = 0; i < 9; i++) P.push(...(i % 2 ? [[125, -120 + i * 34], [-125, -120 + i * 34]] : [[-125, -120 + i * 34], [125, -120 + i * 34]]));
      tuboEm(g, P, 42, '#f0a596');
      tuboEm(g, [[-190, 190], [-205, 20], [-190, -170], [0, -186], [190, -170], [205, 20], [180, 180], [40, 226], [10, 290]], 62, '#d9776f', { aneis: 40 });
    },
    cerebro: g => volumeEm(g, 'M-190 40 C-220 -60 -150 -160 -30 -165 C100 -175 200 -100 200 10 C200 80 130 110 60 104 C20 140 -60 140 -90 106 C-140 110 -180 90 -190 40Z', {
      cor: '#eba5a0', esp: 54,
      dentro(q) {
        q.strokeStyle = '#a3485aa8';
        q.lineWidth = 10;
        for (let i = 0; i < 15; i++) {
          q.beginPath();
          let x = -190 + hash(i) * 340, y = -150 + hash(i + 4) * 250, a = hash(i + 9) * 7;
          q.moveTo(x, y);
          for (let k = 0; k < 12; k++) { a += (hash(i * 13 + k) - 0.5) * 2.6; x += Math.cos(a) * 19; y += Math.sin(a) * 19; q.lineTo(x, y); }
          q.stroke();
        }
      },
    }),
  };
  function orgao(nome, o = {}) {
    if (!ORGAO[nome]) throw Error(`k.orgao: "${nome}" não existe. Use ${Object.keys(ORGAO).join(', ')}, ou k.coracao e k.pulmoes`);
    cola(folha(nome, 640, 700, ORGAO[nome]), o);
  }

  /* ---------- corpo de vidro, de frente ---------- */
  /* metade direita da silhueta, de cima para baixo; o outro lado é o espelho */
  const LADO = [[52, -642], [106, -604], [128, -540], [122, -470], [102, -408], [74, -358], [66, -306], [86, -266], [170, -238], [258, -214], [318, -164], [344, -84], [350, 10], [346, 96], [358, 180], [380, 272], [394, 366], [398, 440], [416, 498], [414, 560], [394, 612], [368, 624], [350, 590], [346, 520], [344, 446], [326, 352], [302, 256], [286, 164], [274, 84], [262, 22], [250, 60], [240, 140], [222, 236], [206, 316], [204, 372], [222, 446], [250, 530], [266, 620], [268, 760]],
    TORSO = 'M' + motor.util.smooth([...LADO, ...LADO.map(([x, y]) => [-x, y]).reverse(), LADO[0]], 8).map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z';
  const vidro = (g, d, cor = '#a9e4ff') => {
    const P = typeof d === 'string' ? new Path2D(d) : d;
    g.save();
    g.fillStyle = cor + '26';
    g.fill(P);
    g.clip(P);
    g.strokeStyle = cor;
    g.filter = 'blur(16px)';
    g.lineWidth = 40;
    g.globalAlpha = 0.75;
    g.stroke(P);
    g.filter = 'none';
    g.globalAlpha = 0.9;
    g.lineWidth = 6;
    g.strokeStyle = '#effbff';
    g.stroke(P);
    g.restore();
  };
  const ossos = g => {
    const O = '#d8ecf2';
    g.globalAlpha = 0.6;
    for (let i = 0; i < 17; i++) { g.fillStyle = O; g.beginPath(); g.roundRect(-20, -330 + i * 56, 40, 40, 12); g.fill(); }
    g.lineCap = 'round';
    g.strokeStyle = O;
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
      const y = -190 + i * 52, w = 112 + Math.sin(((i + 1) / 9) * Math.PI) * 88;
      g.lineWidth = 15;
      g.beginPath(); g.moveTo(s * 22, y); g.bezierCurveTo(s * w * 0.9, y - 34, s * w * 1.12, y + 40, s * w * 0.98, y + 80); g.bezierCurveTo(s * w * 0.8, y + 124, s * 80, y + 90, s * 34, y + 70); g.stroke();
    }
    const osso = (P, w) => { g.lineWidth = w; g.beginPath(); motor.util.smooth(P, 8).forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); },
      junta = (x, y, r) => { g.fillStyle = O; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    for (const s of [-1, 1]) {
      osso([[s * 20, -216], [s * 130, -222], [s * 288, -178]], 20); // clavícula
      junta(s * 302, -136, 28);
      osso([[s * 306, -130], [s * 310, 0], [s * 316, 112]], 26); // braço
      junta(s * 318, 122, 21);
      osso([[s * 310, 132], [s * 340, 260], [s * 364, 400]], 13); // antebraço: dois ossos
      osso([[s * 328, 130], [s * 362, 260], [s * 380, 398]], 13);
      for (let i = 0; i < 4; i++) osso([[s * (366 + i * 6), 430], [s * (362 + i * 13), 500], [s * (366 + i * 10), 584 - Math.abs(i - 1.5) * 12]], 8); // mão
      osso([[s * 20, 560], [s * 110, 470], [s * 190, 470], [s * 206, 540], [s * 150, 610], [s * 60, 640]], 24); // bacia
    }
    g.globalAlpha = 1;
  };
  const LUGAR = { cerebro: [0, -535, 0.5], pulmoes: [0, 0, 0.6], figado: [-60, 262, 0.68], estomago: [74, 280, 0.62], rins: [0, 350, 0.8], intestino: [0, 500, 0.72], coracao: [22, 20, 0.36] };
  // a parte de baixo some aos poucos, sem corte reto
  const some = g => { const q = g.createLinearGradient(0, 590, 0, 735); q.addColorStop(0, '#00000000'); q.addColorStop(1, '#000000'); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.fillStyle = q; g.fillRect(-500, 590, 1000, 200); };
  /* organ os: lista do que aparece; aceso: o que brilha. 0,0 = meio do peito */
  function corpo(t, o = {}) {
    const lista = o.orgaos || ['pulmoes', 'figado', 'estomago', 'intestino', 'coracao'], aceso = [].concat(o.aceso || []);
    S.grupo({ x: o.x === undefined ? CX : o.x, y: o.y === undefined ? 780 : o.y, esc: o.esc, rot: o.rot, alfa: o.alfa }, () => {
      ctx.drawImage(folha('ossos', 1000, 1480, g => { ossos(g); some(g); }), -500, -740);
      for (const n of Object.keys(LUGAR)) {
        if (!lista.includes(n)) continue;
        const [x, y, e] = LUGAR[n], on = aceso.includes(n), p = { x, y, esc: e, alfa: !aceso.length || on ? 1 : 0.3, aceso: on ? 0.6 + 0.4 * Math.sin(t * 6) : 0 };
        n === 'coracao' ? coracao(t, { bpm: o.bpm, ...p }) : n === 'pulmoes' ? pulmoes(t, { ...p, fluxo: on ? o.fluxo : 0 }) : orgao(n, p);
      }
      ctx.drawImage(folha('vidro', 1000, 1480, g => { vidro(g, TORSO); some(g); }), -500, -740);
    });
  }
  /* pessoa inteira de vidro, de lado, com esqueleto: serve para andar, subir, correr, sentar. 0,0 = quadril */
  function figura(t, o = {}) {
    const cor = o.cor || '#a9e4ff',
      dobra = (a, b, l1, l2, s) => {
        const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - 1) || 1, g = Math.atan2(dy, dx), A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * s;
        return [[a[0] + Math.cos(g + A) * l1, a[1] + Math.sin(g + A) * l1], [a[0] + Math.cos(g) * d, a[1] + Math.sin(g) * d]];
      },
      pau = (a, b, w) => {
        // músculo: mais cheio perto de cima, fino na ponta
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L,
          lado = [[-0.14, 0.2], [-0.06, 0.44], [0.14, 0.56], [0.36, 0.58], [0.62, 0.46], [0.88, 0.36], [1.03, 0.33], [1.1, 0.16]],
          pt = ([u, m], s) => [a[0] + dx * u + nx * w * m * s, a[1] + dy * u + ny * w * m * s],
          P = [...lado.map(q => pt(q, 1)), ...lado.map(q => pt(q, -1)).reverse()];
        vidro(ctx, 'M' + motor.util.smooth([...P, P[0]], 5).map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z', cor);
        ctx.lineCap = 'round';
        ctx.strokeStyle = COR.osso; ctx.lineWidth = w * 0.26; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
        for (const p of [a, b]) S.circ(p[0], p[1], w * 0.23, { cor: COR.osso, borda: '#bfa97c', larg: 3 });
      },
      perna = (pe, alfa) => S.grupo({ alfa }, () => {
        const [j, p] = dobra([0, 0], pe, 200, 200, -1);
        pau([0, 0], j, 92); pau(j, p, 70);
        S.linha([[p[0] - 14, p[1] + 14], [p[0] + 70, p[1] + 20]], { cor: COR.osso, larg: 22 });
        S.linha([[p[0] - 18, p[1] + 16], [p[0] + 78, p[1] + 22]], { cor: cor + '40', larg: 48 });
      }),
      braco = (mao, alfa) => S.grupo({ alfa }, () => {
        const [j, p] = dobra([6, -330], mao, 150, 150, 1);
        pau([6, -330], j, 62); pau(j, p, 50);
        S.circ(p[0], p[1], 24, { cor: COR.osso });
      });
    S.grupo({ x: o.x === undefined ? CX : o.x, y: o.y === undefined ? 1000 : o.y, esc: o.vira ? [-(o.esc || 1), o.esc || 1] : o.esc, rot: o.rot }, () => {
      braco(o.maoF || [130, -130], 0.6);
      perna(o.peF || [-90, 370], 0.6);
      // tronco
      for (let i = 0; i < 9; i++) S.ret(-46 + 14 * Math.sin(i / 2.4), -360 + i * 40, 34, 28, { r: 9, cor: COR.osso, borda: '#bfa97c', larg: 3 });
      S.circ(-4, 0, 56, { ry: 44, cor: '#e9d6ae', borda: '#bfa97c', larg: 4 });
      if (o.orgaos !== false) {
        pulmoes(t, { x: 12, y: -230, esc: 0.27, fluxo: 0 });
        coracao(t, { x: 40, y: -222, esc: 0.2, bpm: o.bpm, aceso: 1, corAceso: o.corAceso || '#ff6a5a' });
      }
      ctx.strokeStyle = COR.osso; ctx.lineWidth = 11; ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-34, -338 + i * 32); ctx.bezierCurveTo(30, -372 + i * 32, 118, -340 + i * 32, 84 - i * 3, -290 + i * 30); ctx.stroke(); }
      vidro(ctx, 'M-30 -398 C22 -408 70 -382 94 -328 C116 -270 106 -206 82 -148 C62 -100 60 -66 72 -24 C80 24 66 66 28 82 C-24 96 -88 80 -104 24 C-114 -22 -82 -58 -66 -104 C-54 -150 -70 -206 -84 -268 C-94 -330 -78 -388 -30 -398Z', cor);
      // cabeça
      S.grupo({ x: 24, y: -462, esc: 0.86, rot: o.cabeca || 0 }, () => {
        S.linha([[-34, 128], [-26, 70]], { cor: COR.osso, larg: 28 });
        volumeEm(ctx, 'M-74 -6 C-84 -70 -30 -104 24 -96 C74 -88 92 -44 84 -6 C80 14 92 26 88 40 C84 54 74 54 70 66 C68 92 40 96 16 84 C4 76 0 56 -20 48 C-56 44 -70 26 -74 -6Z', { cor: COR.osso, esp: 26, sombra: false });
        S.circ(52, 2, 19, { ry: 21, cor: '#3a2a26' });
        S.area([[78, 26], [90, 40], [76, 42]], { cor: '#3a2a26' }); // nariz
        S.linha([[-20, 40], [24, 34], [52, 32]], { cor: '#a8906a', larg: 6 }); // maçã do rosto
        volumeEm(ctx, 'M-22 50 C-10 60 0 78 18 80 L74 80 C82 96 72 112 44 112 C8 112 -22 92 -30 62Z', { cor: '#ead8b4', esp: 14, sombra: false, textura: 0 });
        for (let i = 0; i < 5; i++) S.ret(26 + i * 10, 60, 9, 24, { r: 3, cor: '#fffaf0', borda: '#a8906a', larg: 2 });
        vidro(ctx, 'M-96 -8 C-108 -92 -36 -132 30 -124 C96 -114 118 -58 110 -10 C110 8 134 30 128 42 C120 52 110 52 108 66 C106 112 70 124 20 112 C14 140 24 160 30 176 L-60 176 C-50 130 -60 90 -80 58 C-90 40 -94 20 -96 -8Z', cor);
      });
      perna(o.peP || [110, 360], 1);
      braco(o.maoP || [-120, -120], 1);
    });
  }

  /* ---------- perfil em corte: boca, garganta, traqueia ---------- */
  const PERFIL = 'M640 230 C470 215 350 300 335 450 C330 500 322 520 318 545 C300 600 262 650 246 690 C240 715 262 728 296 730 C290 750 266 760 264 782 C264 798 285 804 306 806 C282 815 270 832 278 854 C284 870 300 872 300 886 C285 905 285 950 312 985 C350 1020 430 1024 494 1036 C520 1100 510 1180 470 1260 C430 1330 300 1370 180 1420 L-40 1500 L-40 2500 L1160 2500 L1160 1470 C1000 1390 900 1340 884 1230 C870 1130 900 1040 935 940 C990 800 1000 620 960 480 C920 330 800 240 640 230Z',
    VIA = [[120, 812], [300, 806], [470, 800], [590, 830], [622, 940], [596, 1080], [584, 1250], [580, 1500], [580, 2400]],
    GOLE = [[120, 812], [300, 806], [470, 800], [600, 830], [650, 960], [676, 1100], [690, 1300], [696, 1600], [700, 2400]];
  const desPerfil = pele => g => {
    g.translate(-600, -1250);
    volumeEm(g, PERFIL, {
      cor: '#a83a44', esp: 60, sombra: false,
      dentro(q) {
        const fibra = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) { q.strokeStyle = i % 2 ? '#e0747440' : '#5a122050'; q.lineWidth = 9; q.beginPath(); q.moveTo(x0 + i * 22, y0); q.quadraticCurveTo((x0 + x1) / 2 + i * 30, (y0 + y1) / 2, x1 + i * 24, y1); q.stroke(); } };
        fibra(700, 760, 760, 2500, 22);
        fibra(330, 1300, 60, 2500, 12);
        q.strokeStyle = pele; q.lineWidth = 78; q.stroke(new Path2D(PERFIL));
        q.strokeStyle = COR.gordura; q.lineWidth = 92; q.globalCompositeOperation = 'destination-over'; q.globalCompositeOperation = 'source-over';
      },
    });
    // crânio e cérebro
    volumeEm(g, 'M640 275 C500 262 392 340 382 452 C378 520 400 560 440 590 C520 640 640 640 730 660 C800 672 900 650 928 570 C940 420 830 290 640 275Z', { cor: COR.osso, esp: 34, sombra: false });
    g.save(); g.translate(655, 462); g.scale(1.26, 1.02); ORGAO.cerebro(g); g.restore();
    volumeEm(g, 'M800 600 C850 590 890 620 876 664 C850 700 790 690 772 660 C764 630 776 606 800 600Z', { cor: '#d98b88', esp: 26 });
    // coluna
    for (let i = 0; i < 20; i++) { const y = 700 + i * 92, x = 800 + 26 * Math.sin(i / 3.2); volumeEm(g, `M${x - 48} ${y} h100 q14 4 12 30 q-2 34 -14 36 h-96 q-14 -6 -14 -34 q0 -28 12 -32Z`, { cor: COR.osso, esp: 22, textura: 0.2 }); volumeEm(g, `M${x + 74} ${y + 14} L${x + 150} ${y + 44} L${x + 140} ${y + 66} L${x + 72} ${y + 50}Z`, { cor: '#e2cda2', esp: 14, textura: 0 }); }
    // nariz por dentro, boca, garganta
    volumeEm(g, 'M282 716 C300 640 350 590 420 610 C520 640 590 660 640 700 C650 730 640 760 600 748 C500 728 380 740 282 716Z', { cor: '#7c1f30', esp: 26, sombra: false });
    for (const [y, w] of [[646, 150], [676, 190], [704, 210]]) tuboEm(g, [[372, y], [450, y + 6], [372 + w, y + 22]], 18, '#e58a8c');
    tuboEm(g, VIA.slice(2), 106, '#e9b7a6', { aneis: 34 });
    tuboEm(g, GOLE.slice(3), 66, '#c9545c');
    const escuro = (P, w) => { g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#3b0814'; g.lineWidth = w; g.beginPath(); motor.util.smooth(P, 14).forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); g.restore(); };
    escuro(GOLE.slice(3), 26);
    escuro(VIA.slice(3), 64);
    volumeEm(g, 'M296 804 C380 770 520 760 610 790 C660 830 660 900 640 960 C600 950 590 900 560 880 C470 850 380 850 296 812Z', { cor: '#5b1020', esp: 24, sombra: false });
    volumeEm(g, 'M352 880 C352 836 420 812 500 822 C580 834 610 880 606 950 C600 1000 540 1000 480 985 C410 970 352 940 352 880Z', { cor: '#ea8088', esp: 46 });
    volumeEm(g, 'M322 762 h26 q8 20 -4 40 q-10 8 -18 0 q-10 -20 -4 -40Z', { cor: '#fff8ea', esp: 12, textura: 0 });
    volumeEm(g, 'M322 862 h26 q8 -20 -4 -38 q-10 -8 -18 0 q-10 20 -4 38Z', { cor: '#fff8ea', esp: 12, textura: 0 });
    volumeEm(g, 'M322 870 C360 884 372 930 420 966 C400 996 340 990 322 960 C306 930 306 890 322 870Z', { cor: COR.osso, esp: 22 });
  };
  /* camera: { x, y, zoom } em medidas do desenho (rosto à esquerda; boca em 300, 806; peito em 580, 1800) */
  function perfil(o = {}) {
    const p = o.pele || '#d9a07c', f = folha('perfil' + p, 1200, 2500, desPerfil(p));
    ctx.drawImage(f, 0, 0);
  }
  /* algo que entra pela boca: via 'ar' (traqueia) ou 'gole' (esôfago) */
  function caminho(via, u) {
    const P = guarda['c' + via] || (guarda['c' + via] = motor.util.smooth(via === 'ar' ? VIA : GOLE, 20)), i = clamp(u) * (P.length - 1), a = P[Math.floor(i)], b = P[Math.min(P.length - 1, Math.floor(i) + 1)], k = i % 1;
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), Math.atan2(b[1] - a[1], b[0] - a[0])];
  }
  const FUMO = S.tela(200, 200, g => { const q = g.createRadialGradient(100, 100, 4, 100, 100, 98); q.addColorStop(0, '#ffffffc0'); q.addColorStop(0.5, '#ffffff50'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, 200, 200); });
  const tingida = cor => guarda['f' + cor] || (guarda['f' + cor] = S.tela(200, 200, g => { g.drawImage(FUMO, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = cor; g.fillRect(0, 0, 200, 200); }));
  function fluxo(t, via = 'ar', o = {}) {
    const n = o.n || 60, f = tingida(o.cor || '#cfd3d6'), ate = o.ate === undefined ? 1 : o.ate, de = o.de || 0;
    for (let i = 0; i < n; i++) {
      const u = (hash(i * 1.3) + t * (o.vel || 0.35)) % 1;
      if (u > ate || u < de) continue;
      const [x, y] = caminho(via, u), r = (o.r || 46) * (0.6 + 0.7 * hash(i + 4)), a = hash(i + 9) * 7 + t * 2;
      S.grupo({ alfa: (o.alfa || 0.75) * Math.min(1, u * 9, (ate - u) * 14 + 0.05) }, () => ctx.drawImage(f, x + Math.cos(a) * 15 - r, y + Math.sin(a) * 15 - r, r * 2, r * 2));
    }
  }

  /* ---------- sangue e moléculas ---------- */
  const hema = (cor, k) => folha('h' + cor + k, 260, 260, g => {
    const e = [1, 0.8, 0.58, 0.36][k];
    g.scale(1, e);
    let q = g.createRadialGradient(-30, -40, 10, 0, 0, 116);
    [[0, clara(cor, 0.12)], [0.62, cor], [0.86, escura(cor, 0.25)], [1, escura(cor, 0.6)]].forEach(s => q.addColorStop(...s));
    g.fillStyle = q; g.beginPath(); g.arc(0, 0, 114, 0, 7); g.fill();
    q = g.createRadialGradient(12, 16, 6, 0, 0, 70);
    [[0, escura(cor, 0.22)], [0.6, escura(cor, 0.42)], [1, cor + '00']].forEach(s => q.addColorStop(...s));
    g.fillStyle = q; g.beginPath(); g.arc(0, 0, 70, 0, 7); g.fill();
    g.filter = 'blur(5px)'; g.lineCap = 'round';
    g.strokeStyle = '#ffd9d0d0'; g.lineWidth = 11; g.beginPath(); g.arc(0, 0, 92, 3.5, 4.9); g.stroke();
    g.strokeStyle = '#ff9a9080'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 54, 0.4, 1.9); g.stroke();
  });
  function hemacia(x, y, r, o = {}) {
    if (r <= 1) return;
    const f = hema(o.cor || '#d3222e', Math.round(clamp(o.inclina || 0) * 3));
    S.grupo({ x, y, rot: o.rot, alfa: o.alfa }, () => { if (o.foco) ctx.filter = `blur(${o.foco}px)`; ctx.drawImage(f, -r * 1.14, -r * 1.14, r * 2.28, r * 2.28); });
  }
  /* rio de células que vem do fundo para a câmera */
  function sangue(t, o = {}) {
    const n = o.n || 34, x = o.x === undefined ? CX : o.x, y = o.y === undefined ? 800 : o.y;
    const L = [];
    for (let i = 0; i < n; i++) L.push([(hash(i * 2.3) + t * (o.vel || 0.3)) % 1, i]);
    L.sort((a, b) => a[0] - b[0]);
    for (const [u, i] of L) {
      const p = 0.09 / (1.06 - u), a = hash(i + 3) * TAU + t * 0.25, d = 230 + 520 * hash(i + 7), k = Math.min(1, Math.hypot(d * p) / 900), r = (o.r || 105) * p * (0.8 + 0.4 * hash(i)),
        px = lerp(x, 540, k) + Math.cos(a) * d * p * 1.35, py = lerp(y, 960, k) + Math.sin(a) * d * p * 1.5;
      const op = { rot: hash(i + 1) * 7 + t * (hash(i + 5) - 0.5) * 2, inclina: 0.5 + 0.5 * Math.sin(t * 1.4 + i * 2), alfa: Math.min(1, u * 5, (1 - u) * 9), cor: o.cor };
      hemacia(px, py, r, op);
      if (o.carona && r > 8) S.grupo({ alfa: op.alfa }, () => o.carona(px, py, r, i));
    }
  }
  function esfera(x, y, r, cor = COR.ar, o = {}) {
    if (r <= 0) return;
    S.circ(x, y, r, { cor: S.degradeRadial(x - r * 0.34, y - r * 0.4, r * 1.45, [clara(cor, 0.75), [0.3, cor], [1, escura(cor, 0.62)]]), sombra: o.sombra ? { cor: '#00000060', borrao: r * 0.5, y: r * 0.2 } : null });
    S.circ(x - r * 0.36, y - r * 0.42, r * 0.17, { cor: '#ffffffd0' });
  }
  const MOL = { O2: [['#38c6f4', -0.62, 0, 1], ['#38c6f4', 0.62, 0, 1]], CO: [['#5a5f68', -0.6, 0, 1], ['#ffb02e', 0.6, 0, 0.92]], CO2: [['#ff7a4a', -1.2, 0, 0.9], ['#ff7a4a', 1.2, 0, 0.9], ['#5a5f68', 0, 0, 1]], H2O: [['#f4f8ff', -0.85, 0.6, 0.62], ['#f4f8ff', 0.85, 0.6, 0.62], ['#3d8bff', 0, 0, 1]] };
  function molecula(tipo, x, y, r, o = {}) {
    const L = Array.isArray(tipo) ? tipo : MOL[tipo];
    if (!L) throw Error(`k.molecula: "${tipo}" não existe. Use ${Object.keys(MOL).join(', ')} ou uma lista [cor, x, y, raio]`);
    S.grupo({ x, y, rot: o.rot, alfa: o.alfa }, () => L.forEach(([c, a, b, e]) => esfera(a * r, b * r, r * e, c, { sombra: true })));
  }
  /* vaso aberto ao meio, na horizontal: parede em camadas e sangue correndo. abertura 0 a 1 = calibre */
  function vaso(t, o = {}) {
    const y = o.y === undefined ? 800 : o.y, a = clamp(o.abertura === undefined ? 0.7 : o.abertura), h = 90 + 210 * a, vel = o.vel === undefined ? 0.35 : o.vel,
      onda = (x, s) => Math.sin(x / 170 + s) * 12 + Math.sin(x / 61 + s * 2 + t) * 5,
      faixa = (d0, d1, cor, esp) => { for (const s of [-1, 1]) { let d = ''; for (let x = -60; x <= 1140; x += 30) d += `${d ? 'L' : 'M'}${x} ${y + s * (h + d0) + onda(x, s)} `; for (let x = 1140; x >= -60; x -= 30) d += `L${x} ${y + s * (h + d1) + onda(x, s)} `; volumeEm(ctx, d + 'Z', { cor, esp }); } };
    S.ret(0, y - h - 30, W, h * 2 + 60, { cor: S.degrade(0, y - h, 0, y + h, ['#5a0a18', '#a81c2c', '#c42a36', '#a81c2c', '#5a0a18']) });
    const n = Math.round(16 + 26 * a);
    for (let i = 0; i < n; i++) {
      const u = (hash(i * 1.9) + t * vel * (0.7 + 0.5 * hash(i + 2))) % 1, v = (hash(i + 6) - 0.5) * 2;
      hemacia(-120 + u * 1320, y + v * (h - 52), 46 + 16 * hash(i + 3), { rot: t * (hash(i) - 0.5) * 3 + i, inclina: 0.5 + 0.5 * Math.sin(t * 2 + i) });
    }
    faixa(-14, 26, '#f0a09a', 22);
    faixa(24, 92, '#c4444c', 36);
    faixa(90, 130, COR.gordura, 26);
  }

  /* ---------- apoio ---------- */
  function lente(x, y, r, fn, o = {}) {
    if (r <= 4) return;
    const cor = o.cor || COR.amarelo;
    if (o.alvo) { S.linha([[x, y], o.alvo], { cor: '#00000070', larg: 18 }); S.linha([[x, y], o.alvo], { cor, larg: 9 }); S.circ(o.alvo[0], o.alvo[1], 20, { cor: '#ffffff', borda: cor, larg: 9 }); }
    S.circ(x, y, r + 8, { cor, sombra: { cor: '#000000a0', borrao: 50, y: 18 } });
    S.mascara(P => P.arc(x, y, r - 6, 0, 7), () => { S.grupo({ x, y, esc: r / 300 }, fn); S.circ(x, y, r - 4, { borda: '#00000050', larg: 22 }); });
    S.linha(Array.from({ length: 12 }, (_, i) => [x + Math.cos(3.6 + i * 0.09) * (r - 34), y + Math.sin(3.6 + i * 0.09) * (r - 34)]), { cor: '#ffffffb0', larg: 12 });
  }
  const camera = (x, y, zoom, fn, o = {}) => S.grupo({ x: o.px === undefined ? CX : o.px, y: o.py === undefined ? 800 : o.py, esc: zoom, rot: o.rot }, () => { ctx.translate(-x, -y); fn(); });
  const seta = (x, y, dir, o = {}) => S.grupo({ x, y, esc: [o.esc || 1, (o.esc || 1) * dir] }, () => S.area([[-34, 60], [-34, -10], [-74, -10], [0, -90], [74, -10], [34, -10], [34, 60]], { cor: o.cor || COR.verde, borda: '#ffffff', larg: 9, sombra: true }));
  /* barra de comparação: v de 0 a 1 */
  function medidor(x, y, w, v, s, o = {}) {
    S.ret(x, y, w, 62, { r: 31, cor: '#000000a0', borda: '#ffffff', larg: 5 });
    if (v > 0.005) S.ret(x + 7, y + 7, Math.max(48, (w - 14) * clamp(v)), 48, { r: 24, cor: o.cor || COR.arteria });
    if (s) S.texto(s, x + 6, y - 20, { tam: o.tam || 44, fonte: 'titulo', cor: '#ffffff', contorno: COR.tinta, larg: 11 });
  }
  /* o tempo: caixa branca que nunca sai da tela. etapas = [[ref, texto], ...] */
  function tempo(c, etapas, o = {}) {
    let i = 0;
    while (i < etapas.length - 1 && c.t >= c.em(etapas[i + 1][0])) i++;
    const d = c.t - c.em(etapas[i][0]), u = i || d > 0.3 ? back(lin(d, 0, 0.24)) : 1, s = etapas[i][1], y = o.y || 300, tam = 104,
      n = Math.min(tam, (tam * 760) / (S.medir(s, tam, 'titulo') * 0.86)), w = S.medir(s, n, 'titulo') * 0.86 + 70;
    S.grupo({ x: o.x || CX, y, esc: 0.72 + 0.28 * u, rot: -0.03 * (1 - u) * 4 }, () => {
      S.ret(-w / 2, -72, w, 144, { r: 22, cor: '#ffffff', sombra: { cor: '#00000080', borrao: 34, y: 12 } });
      S.ret(-w / 2 + 26, 54, (w - 52) * ((i + 1) / etapas.length), 9, { r: 5, cor: COR.arteria });
      S.grupo({ esc: [0.86, 1] }, () => S.texto(s, 0, n * 0.33, { tam: n, fonte: 'titulo', al: 'c', cor: '#0d0a0c' }));
    });
  }

  /* ---------- camada editorial ---------- */
  const base = motor.editorial2d(S, { cor: { tinta: '#150509', papel: '#ffffff', forte: COR.amarelo, apoio: COR.amarelo }, fonte: { texto: 'titulo' }, legenda: 'contorno', titulo: 'limpo', tam: { legenda: 58, rotulo: 40 } });
  function titulo(o, t) {
    const u = back(lin(t, o.a, o.a + 0.22)) * (1 - ramp(t, o.b - 0.1, o.b)), y = o.y || 432, n = Math.min(60, (60 * 820) / S.medir(o.texto, 60, 'titulo')), w = S.medir(o.texto, n, 'titulo');
    if (u <= 0.02) return;
    S.grupo({ x: CX, y, esc: u }, () => S.texto(o.texto, 0, n * 0.36, { tam: n, fonte: 'titulo', al: 'c', cor: o.cor || COR.amarelo, contorno: '#150509', larg: 15 }));
    if (u > 0.95) motor.registrar('título', CX - w / 2, y - n * 0.45, CX + w / 2, y + n * 0.45, o.texto);
  }
  const aviso = (o, t) => base.aviso({ ...o, y: o.y === undefined ? 1264 : o.y }, t);
  function capa(linhas) {
    let y = 1130;
    ctx.fillStyle = S.degrade(0, 900, 0, 1920, ['#12020a00', '#12020af0']);
    ctx.fillRect(0, 900, W, 1020);
    linhas.forEach((s, i) => {
      const f = i === linhas.length - 1, tam = f ? 190 : 92, n = Math.min(tam, (tam * 860) / S.medir(s, tam, 'titulo'));
      y += n * 0.86;
      S.texto(s, CX, y, { tam: n, fonte: 'titulo', al: 'c', cor: f ? COR.amarelo : '#ffffff', contorno: '#150509', larg: n * 0.16 });
      y += 26;
    });
  }
  const kit = { ...S, S, ...motor.util, COR, CX, zona: Z, tunel, tecido, estudio, volume, tubo, coracao, pulmoes, orgao, corpo, figura, perfil, caminho, fluxo, hemacia, sangue, esfera, molecula, vaso, lente, camera, seta, medidor, tempo };
  return { ...base, titulo, aviso, capa, kit, entrada: 'corte', trilha: 'tensa' };
};
