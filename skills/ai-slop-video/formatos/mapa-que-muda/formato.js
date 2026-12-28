/* Mapa que muda: a Terra vista do espaço (imagem da NASA projetada quadro a quadro), território aceso por cima e o ano
   enorme no alto. Peças explicadas em kit.md. Nenhum lugar ou data específica mora aqui. */
const path = require('path');
const { loadImage, createCanvas } = require('@napi-rs/canvas');
module.exports = async motor => {
  const S = motor.criarTela2d(),
    { ctx, W, H } = S,
    { clamp, lerp, ease, back, lin, ramp, hash } = motor,
    Z = motor.zonaEm(1),
    CX = (Z.x0 + Z.x1) / 2,
    RAD = Math.PI / 180,
    TAU = Math.PI * 2;
  const COR = { tinta: '#050b18', papel: '#ffffff', ouro: '#ffd23f', verde: '#2fd07a', ciano: '#37d6ff', coral: '#ff5a4d', laranja: '#ff9a3c', rosa: '#ff6fb5', roxo: '#a678ff', lima: '#c4ea4a' };

  /* ---------- a Terra ---------- */
  const foto = await loadImage(path.join(__dirname, 'dados/terra.jpg')),
    TW = foto.width,
    TH = foto.height,
    tc = createCanvas(TW, TH),
    tg = tc.getContext('2d');
  tg.drawImage(foto, 0, 0);
  const TX = new Uint32Array(tg.getImageData(0, 0, TW, TH).data.buffer);
  // cor da foto → cor do formato: mar mais azul e escuro, terra um pouco mais contrastada
  const curva = [0, 1, 2].map(c => Uint8Array.from({ length: 256 }, (_, v) => 255 * clamp([0.86, 0.9, 1.06][c] * (v / 255) ** [1.12, 1.08, 0.98][c])));
  const folha = createCanvas(W, H),
    fg = folha.getContext('2d'),
    img = fg.createImageData(W, H),
    PX = new Uint32Array(img.data.buffer);
  const ESTRELAS = S.tela(W, H, g => {
    g.fillStyle = '#02050d';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = `rgba(255,255,255,${0.15 + hash(i) * 0.75})`;
      g.beginPath();
      g.arc(hash(i + 0.5) * W, hash(i * 1.7 + 9) * H, 0.6 + hash(i * 3) ** 6 * 3, 0, 7);
      g.fill();
    }
  });
  const GRAO = S.tela(W, H, g => {
    const d = g.createImageData(W, H),
      b = new Uint32Array(d.data.buffer);
    for (let i = 0; i < b.length; i++) {
      const v = (Math.imul(i ^ (i >>> 7), 2654435761) >>> 24) & 255;
      b[i] = ((v >> 3) << 24) | (v > 127 ? 0xffffff : 0);
    }
    g.putImageData(d, 0, 0);
  });
  /* pinta a esfera inteira. Conta a posição a cada 12 pixels e interpola: perto da borda e da linha de data, pixel a pixel */
  function terra(cam, o = {}) {
    const { zoom = 400, x = 540, y = 860 } = cam,
      f0 = cam.lat * RAD,
      sf = Math.sin(f0),
      cf = Math.cos(f0),
      P = 12,
      nx = W / P + 1,
      ny = H / P + 1,
      U = new Float32Array(nx * ny),
      V = new Float32Array(nx * ny);
    const lugar = (px, py) => {
      const u = (px - x) / zoom,
        v = (y - py) / zoom,
        r = u * u + v * v;
      if (r > 1) return null;
      const w = Math.sqrt(1 - r),
        lat = Math.asin(clamp(v * cf + w * sf, -1, 1)),
        lon = cam.lon * RAD + Math.atan2(u, w * cf - v * sf);
      return [((((lon / TAU + 0.5) % 1) + 1) % 1) * TW, (0.5 - lat / Math.PI) * TH];
    };
    const amostra = (a, b) => {
      a -= 0.5;
      b = clamp(b - 0.5, 0, TH - 1.01);
      let i = Math.floor(a);
      const j = b | 0,
        p = a - i,
        q = b - j;
      if (i < 0) i += TW;
      const i2 = i + 1 >= TW ? 0 : i + 1,
        A = TX[j * TW + i],
        B = TX[j * TW + i2],
        C = TX[(j + 1) * TW + i],
        D = TX[(j + 1) * TW + i2],
        k1 = (1 - p) * (1 - q),
        k2 = p * (1 - q),
        k3 = (1 - p) * q,
        k4 = p * q;
      return (
        0xff000000 |
        (curva[2][(((A >> 16) & 255) * k1 + ((B >> 16) & 255) * k2 + ((C >> 16) & 255) * k3 + ((D >> 16) & 255) * k4) | 0] << 16) |
        (curva[1][(((A >> 8) & 255) * k1 + ((B >> 8) & 255) * k2 + ((C >> 8) & 255) * k3 + ((D >> 8) & 255) * k4) | 0] << 8) |
        curva[0][((A & 255) * k1 + (B & 255) * k2 + (C & 255) * k3 + (D & 255) * k4) | 0]
      );
    };
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const q = lugar(i * P, j * P);
        U[j * nx + i] = q ? q[0] : -1;
        V[j * nx + i] = q ? q[1] : -1;
      }
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const k = j * nx + i,
          a = U[k],
          b = U[k + 1],
          c = U[k + nx],
          d = U[k + nx + 1],
          fora = (a < 0) + (b < 0) + (c < 0) + (d < 0),
          x0 = i * P,
          y0 = j * P;
        if (!fora && Math.max(a, b, c, d) - Math.min(a, b, c, d) < 160) {
          for (let m = 0; m < P; m++) {
            const q = m / P,
              u0 = a + (c - a) * q,
              u1 = b + (d - b) * q,
              v0 = V[k] + (V[k + nx] - V[k]) * q,
              v1 = V[k + 1] + (V[k + nx + 1] - V[k + 1]) * q;
            let e = (y0 + m) * W + x0;
            for (let n = 0; n < P; n++) PX[e++] = amostra(u0 + ((u1 - u0) * n) / P, v0 + ((v1 - v0) * n) / P);
          }
        } else
          for (let m = 0; m < P; m++)
            for (let n = 0; n < P; n++) {
              const q = lugar(x0 + n, y0 + m);
              PX[(y0 + m) * W + x0 + n] = q ? amostra(q[0], q[1]) : 0;
            }
      }
    fg.putImageData(img, 0, 0);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(ESTRELAS, 0, 0);
    const borda = zoom < 1500;
    if (borda) {
      // ar em volta do planeta
      const g = ctx.createRadialGradient(x, y, zoom * 0.98, x, y, zoom * 1.14);
      g.addColorStop(0, '#58b8ffcc');
      g.addColorStop(0.35, '#2f7dff55');
      g.addColorStop(1, '#2f7dff00');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.drawImage(folha, 0, 0);
    if (borda) {
      const g = ctx.createRadialGradient(x - zoom * 0.25, y - zoom * 0.3, zoom * 0.5, x, y, zoom);
      g.addColorStop(0, '#02071400');
      g.addColorStop(0.82, '#02071466');
      g.addColorStop(0.97, '#7cc8ff40');
      g.addColorStop(1, '#9fdcff90');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, zoom, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 0.5;
    ctx.drawImage(GRAO, 0, 0);
    ctx.globalAlpha = 1;
    if (o.escuro) {
      ctx.fillStyle = `rgba(3,9,24,${o.escuro})`;
      ctx.fillRect(0, 0, W, H);
    }
    // o alto e a base escurecem, para ano e legenda
    const g = ctx.createLinearGradient(0, 0, 0, H);
    [[0, 'b0'], [0.2, '70'], [0.32, '00'], [0.66, '00'], [0.8, '88'], [1, 'd0']].forEach(([p, a]) => g.addColorStop(p, '#030918' + a));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  /* ---------- câmera ---------- */
  const enquadra = (M, ids, o = {}) => M.enquadrar(ids, { x0: 90, y0: 460, x1: 950, y1: 1270, ...o.caixa }, { tipo: 'globo', margem: o.margem === undefined ? 0.02 : o.margem });
  function entre(a, b, u) {
    let d = b.lon - a.lon;
    d -= Math.round(d / 360) * 360;
    return { tipo: 'globo', lon: a.lon + d * u, lat: lerp(a.lat, b.lat, u), zoom: a.zoom * (b.zoom / a.zoom) ** u, x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) };
  }
  /* quadros = [[ref, câmera], ...]; entre dois instantes a câmera voa */
  function voo(c, quadros) {
    const t = c.t,
      Q = quadros.map(([r, cam]) => [c.em(r), cam]);
    let i = 0;
    while (i < Q.length - 1 && t >= Q[i + 1][0]) i++;
    const a = Q[i],
      b = Q[i + 1],
      cam = b ? entre(a[1], b[1], ease(lin(t, a[0], b[0]))) : a[1];
    // respira: nunca fica imóvel
    return { ...cam, zoom: cam.zoom * (1 + 0.012 * Math.sin(t * 0.9)), lon: cam.lon + (Math.sin(t * 0.55) * 260) / cam.zoom };
  }

  /* ---------- território ---------- */
  const camada = () => {
    const c = createCanvas(W, H);
    return [c, c.getContext('2d')];
  };
  const [ca, ga] = camada(),
    [cb, gb] = camada();
  // só a sombra de uma folha, calculada em 1/4 do tamanho (quatro vezes mais leve por lado)
  const cq = createCanvas(W / 4, H / 4),
    gq = cq.getContext('2d');
  function halo(g, folhaDe, cor, raio, dy = 0) {
    gq.clearRect(0, 0, W / 4, H / 4);
    gq.shadowColor = cor;
    gq.shadowBlur = raio / 4;
    gq.shadowOffsetX = W;
    gq.shadowOffsetY = dy / 4;
    gq.drawImage(folhaDe, -W, 0, W / 4, H / 4);
    g.drawImage(cq, 0, 0, W, H);
  }
  const limpa = g => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, W, H);
    g.lineJoin = 'round';
  };
  /* lista de polígonos na tela, a partir de códigos do mapa ou de contornos em graus */
  function formas(M, ids, cam) {
    return [].concat(ids).flatMap(id => M.poligonos(id, cam));
  }
  const traca = (g, L) => {
    g.beginPath();
    for (const p of L)
      for (const r of p) {
        r.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
        g.closePath();
      }
  };
  const caixaDe = L => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of L) for (const q of p[0]) x0 = Math.min(x0, q[0]), x1 = Math.max(x1, q[0]), y0 = Math.min(y0, q[1]), y1 = Math.max(y1, q[1]);
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  function pintar(L, cam, o = {}) {
    if (!L.length) return;
    const alfa = o.alfa === undefined ? 1 : clamp(o.alfa),
      cor = o.cor === undefined ? COR.verde : o.cor,
      larg = o.larg === undefined ? 6 : o.larg;
    if (alfa <= 0.003) return;
    // miolo: tudo numa folha só, para não aparecer emenda entre os pedaços
    if (cor || o.dentro) {
      limpa(ga);
      traca(ga, L);
      ga.fillStyle = ga.strokeStyle = cor || '#ffffff';
      ga.lineWidth = 3;
      ga.fill('evenodd');
      ga.stroke();
      if (o.dentro) {
        ga.globalCompositeOperation = 'source-atop';
        o.dentro(ga, caixaDe(L));
      }
      // relevo: as bordas do miolo escurecem e o alto ganha luz, como uma placa pousada no chão
      ga.globalCompositeOperation = 'source-atop';
      const cx = caixaDe(L),
        luz = ga.createLinearGradient(cx.x, cx.y, cx.x + cx.w * 0.4, cx.y + cx.h);
      luz.addColorStop(0, '#ffffff38');
      luz.addColorStop(0.5, '#ffffff00');
      luz.addColorStop(1, '#00000048');
      ga.fillStyle = luz;
      ga.fillRect(0, 0, W, H);
      // sombra que entra pela borda: o avesso do miolo, borrado para dentro (por isso pedaços juntos não mostram emenda)
      limpa(gb);
      gb.fillStyle = '#000';
      gb.fillRect(0, 0, W, H);
      gb.globalCompositeOperation = 'destination-out';
      gb.drawImage(ca, 0, 0);
      halo(ga, cb, '#00081ae0', 46);
      if (o.de && o.u !== undefined && o.u < 1) {
        // a cor se espalha a partir de um ponto do mapa
        const [px, py] = motor.mapa('mundo').projetar(cam, ...o.de),
          b = caixaDe(L),
          R = Math.max(...[[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].map(q => Math.hypot(q[0] - px, q[1] - py))) * 1.08 * clamp(o.u);
        ga.globalCompositeOperation = 'destination-in';
        ga.beginPath();
        for (let i = 0; i <= 60; i++) {
          const a = (i * TAU) / 60,
            r = R * (1 + 0.07 * Math.sin(a * 5 + 1) + 0.04 * Math.sin(a * 11));
          ga.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r);
        }
        ga.fillStyle = '#fff';
        ga.fill();
      }
      ctx.save();
      ctx.globalAlpha *= alfa * (o.forca === undefined ? 0.72 : o.forca);
      if (o.sombra !== false) halo(ctx, ca, '#000000b0', 26, 12);
      ctx.drawImage(ca, 0, 0);
      ctx.restore();
    }
    // contorno só por fora: traço grosso menos o miolo
    if (o.borda !== null && larg) {
      limpa(gb);
      traca(gb, L);
      gb.strokeStyle = o.borda || '#ffffff';
      gb.lineWidth = larg * 2;
      gb.stroke();
      gb.globalCompositeOperation = 'destination-out';
      gb.fill('evenodd');
      gb.lineWidth = 1.6;
      gb.stroke();
      ctx.save();
      ctx.globalAlpha *= alfa;
      if (o.brilho) halo(ctx, cb, o.borda || '#ffffff', 34 * o.brilho);
      ctx.drawImage(cb, 0, 0);
      ctx.restore();
    }
  }
  const territorio = (M, ids, cam, o = {}) => pintar(formas(M, ids, cam), cam, o);
  /* contorno em graus que vira outro: para fronteira histórica de um GeoJSON */
  function transforma(A, B, u, cam, o = {}) {
    const P = motor.morfar(A, B, u).map(p => motor.mapa('mundo').projetar(cam, ...p));
    if (P.some(p => p[2] < 0)) return;
    pintar([[P.map(p => [p[0], p[1]])]], cam, o);
  }
  function fronteiras(M, cam, o = {}) {
    M.desenhar(ctx, cam, { ids: o.ids || M.ids, cor: null, borda: o.cor || '#ffffff55', larg: o.larg || 2 });
  }
  /* desenhos para "dentro": g já está recortado no território */
  const bandeira = (cores, o = {}) => (g, b) => {
    const pesos = o.pesos || cores.map(() => 1),
      soma = pesos.reduce((x, y) => x + y, 0);
    let p = 0;
    cores.forEach((cor, i) => {
      g.fillStyle = cor;
      const q = pesos[i] / soma;
      o.vertical ? g.fillRect(b.x + b.w * p, b.y, b.w * q + 1, b.h) : g.fillRect(b.x, b.y + b.h * p, b.w, b.h * q + 1);
      p += q;
    });
    if (o.sobre) o.sobre(g, b);
  };

  /* ---------- lugares ---------- */
  const ponto = (cam, lon, lat) => motor.mapa('mundo').projetar(cam, lon, lat);
  function nome(s, cam, lon, lat, o = {}) {
    const [x, y, z] = ponto(cam, lon, lat),
      a = o.alfa === undefined ? 1 : clamp(o.alfa),
      tam = o.tam || 44;
    if (z < 0 || a <= 0.02) return;
    S.grupo({ x: x + (o.dx || 0), y: y + (o.dy || 0), alfa: a, esc: o.esc }, () =>
      s.split('\n').forEach((l, i, L) => S.texto(l, 0, tam * (0.35 + 1.05 * (i - (L.length - 1) / 2)), { tam, fonte: 'titulo', al: 'c', cor: o.cor || '#ffffff', contorno: o.contorno || '#050b18cc', larg: tam * 0.2, max: o.max })),
    );
  }
  function pulso(cam, lon, lat, t, o = {}) {
    const [x, y, z] = ponto(cam, lon, lat),
      r = o.r || 60,
      cor = o.cor || COR.ouro;
    if (z < 0) return;
    for (let i = 0; i < 2; i++) {
      const u = (t * 0.8 + i * 0.5) % 1;
      S.grupo({ alfa: 1 - u }, () => S.circ(x, y, 10 + r * u, { borda: cor, larg: 6 }));
    }
    S.circ(x, y, 13, { cor: '#ffffff', borda: cor, larg: 8 });
  }
  function alfinete(cam, lon, lat, u, o = {}) {
    const [x, y, z] = ponto(cam, lon, lat),
      e = back(clamp(u)) * (o.esc || 1),
      cor = o.cor || COR.coral;
    if (z < 0 || u <= 0.01) return;
    S.circ(x, y, 22 * e, { ry: 8 * e, cor: '#00000080' });
    S.caminho('M0 0 C-14 -34 -46 -54 -46 -92 A46 46 0 1 1 46 -92 C46 -54 14 -34 0 0Z', { x, y: y - 60 * (1 - clamp(u)), esc: e, cor, borda: '#ffffff', larg: 7 });
    S.circ(x, y - 92 * e - 60 * (1 - clamp(u)), 17 * e, { cor: '#ffffff' });
    if (o.texto) S.grupo({ x, y: y - 176 * e, alfa: clamp(u * 2 - 1) }, () => S.texto(o.texto, 0, 0, { tam: 46, fonte: 'titulo', al: 'c', cor: '#ffffff', contorno: COR.tinta, larg: 12 }));
  }
  /* arco pelo caminho mais curto do globo, levantado do chão */
  function rota(cam, A, B, u, o = {}) {
    const v = ([lo, la]) => [Math.cos(la * RAD) * Math.cos(lo * RAD), Math.cos(la * RAD) * Math.sin(lo * RAD), Math.sin(la * RAD)],
      a = v(A),
      b = v(B),
      w = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)) || 1e-6,
      P = [],
      n = 60;
    for (let i = 0; i <= n; i++) {
      const s = i / n,
        p = [0, 1, 2].map(k => (Math.sin((1 - s) * w) * a[k] + Math.sin(s * w) * b[k]) / Math.sin(w)),
        [x, y, z] = ponto(cam, Math.atan2(p[1], p[0]) / RAD, Math.asin(clamp(p[2], -1, 1)) / RAD),
        h = 1 + Math.sin(s * Math.PI) * (o.altura === undefined ? 0.12 : o.altura) * w;
      if (z > 0) P.push([(x - (cam.x || 540)) * h + (cam.x || 540), (y - (cam.y || 860)) * h + (cam.y || 860)]);
    }
    if (P.length < 2 || u <= 0.01) return null;
    S.linha(P, { cor: '#00000070', larg: 16, ate: u });
    const f = S.linha(P, { cor: o.cor || COR.ouro, larg: 9, ate: u, traco: o.traco });
    S.circ(f[0], f[1], 16, { cor: '#ffffff', borda: o.cor || COR.ouro, larg: 8 });
    return f;
  }

  /* ---------- tempo ---------- */
  /* etapas = [[ref, ano], ...]: o número corre no último trecho antes de cada data */
  function anoEm(c, etapas, corre = 0.55) {
    let v = etapas[0][1];
    for (const [r, a] of etapas.slice(1)) {
      const u = ease(lin(c.t, c.em(r) - corre, c.em(r)));
      if (u <= 0) break;
      v = lerp(v, a, u);
    }
    return Math.round(v);
  }
  function letreiro(s, x, y, tam, cor, o = {}) {
    S.grupo({ x, y, esc: o.esc, alfa: o.alfa }, () => {
      ctx.transform(1, 0, -0.14, 1, 0, 0);
      S.texto(s, 7, tam * 0.36 + 9, { tam, fonte: 'titulo', al: 'c', cor: '#000000a0', max: o.max });
      S.texto(s, 0, tam * 0.36, { tam, fonte: 'titulo', al: 'c', cor, contorno: '#050b18d0', larg: tam * 0.1, max: o.max });
    });
  }
  function ano(v, o = {}) {
    letreiro(v < 0 ? `${Math.abs(v).toLocaleString('pt-BR')} a.C.` : String(v), o.x || CX, o.y || 300, o.tam || 176, o.cor || '#ffffff', { esc: o.esc, alfa: o.alfa, max: 860 });
  }
  function linhaDoTempo(anos, v, o = {}) {
    const x0 = o.x0 || 150,
      x1 = o.x1 || 890,
      y = o.y || 440,
      a = anos[0],
      b = anos.at(-1),
      px = q => lerp(x0, x1, clamp((q - a) / (b - a)));
    S.ret(x0 - 12, y - 6, x1 - x0 + 24, 12, { r: 6, cor: '#ffffff40' });
    S.ret(Math.min(px(v), x0), y - 6, Math.abs(px(v) - x0), 12, { r: 6, cor: o.cor || COR.ouro });
    for (const q of anos) S.circ(px(q), y, 11, { cor: (q - a) / (b - a) <= (v - a) / (b - a) + 0.002 ? o.cor || COR.ouro : '#8b97ab', borda: COR.tinta, larg: 5 });
    S.circ(px(v), y, 20, { cor: '#ffffff', borda: o.cor || COR.ouro, larg: 9 });
  }

  /* ---------- camada editorial ---------- */
  const base = motor.editorial2d(S, { cor: { tinta: '#050b18', papel: '#ffffff', forte: COR.ouro, apoio: COR.ciano }, legenda: 'contorno', titulo: 'limpo', tam: { legenda: 58, rotulo: 44 } });
  /* título: topônimo colorido logo abaixo do ano */
  function titulo(o, t) {
    const u = back(lin(t, o.a, o.a + 0.28)) * (1 - ramp(t, o.b - 0.12, o.b)),
      y = o.y || 412,
      n = Math.min(o.tam || 74, ((o.tam || 74) * 840) / S.medir(o.texto, o.tam || 74, 'titulo')),
      w = S.medir(o.texto, n, 'titulo');
    if (u <= 0.02) return;
    letreiro(o.texto, CX, y, n, o.cor || COR.ouro, { esc: u });
    if (o.sub) letreiro(o.sub, CX, y + 66, 42, '#ffffff', { esc: u, max: 820 });
    if (u > 0.95) motor.registrar('título', CX - w / 2, y - n * 0.4, CX + w / 2, y + (o.sub ? 90 : n * 0.42), o.texto);
  }
  function rotulo(o, t) {
    const u = clamp(back(lin(t, o.a, o.a + 0.22)) * (1 - ramp(t, o.b - 0.1, o.b)), 0, 2),
      n = 44,
      w = S.medir(o.texto, n, 'titulo') + 48,
      x = clamp(o.x, Z.x0 + 6, Z.x1 - w - 6),
      y = o.y - n * 0.35,
      cor = o.cor || COR.ouro;
    if (o.alvo) {
      const [ax, ay] = o.alvo;
      S.linha([[clamp(ax, x + 24, x + w - 24), y + (ay > y ? 34 : -34)], [ax, ay]], { cor: '#050b18', larg: 14, ate: u });
      S.linha([[clamp(ax, x + 24, x + w - 24), y + (ay > y ? 34 : -34)], [ax, ay]], { cor: '#ffffff', larg: 7, ate: u });
      S.circ(ax, ay, 14 * Math.min(1, u), { cor, borda: '#ffffff', larg: 6 });
    }
    S.grupo({ x: x + w / 2, y, esc: Math.max(0.01, u) }, () => {
      S.ret(-w / 2, -36, w, 72, { r: 14, cor, sombra: true });
      S.texto(o.texto, 0, n * 0.36, { tam: n, fonte: 'titulo', al: 'c', cor: COR.tinta });
    });
    if (u > 0.95) motor.registrar('rótulo', x, y - 36, x + w, y + 36, o.texto);
  }
  const aviso = (o, t) => base.aviso({ ...o, y: o.y === undefined ? 1264 : o.y }, t);
  function capa(linhas) {
    ctx.fillStyle = S.degrade(0, 0, 0, 900, ['#030918e0', '#03091800']);
    ctx.fillRect(0, 0, W, 900);
    let y = 320;
    linhas.forEach((s, i) => {
      const f = i === linhas.length - 1,
        tam = f ? 300 : 96,
        n = Math.min(tam, (tam * 850) / S.medir(s, tam, 'titulo'));
      if (i) y += n * 0.62 + 24;
      letreiro(s, CX, y, n, f ? COR.ouro : '#ffffff');
      y += n * 0.6;
    });
  }
  const kit = {
    ...S, S, ...motor.util, COR, CX, zona: Z, terra, enquadra, entre, voo, territorio, transforma, fronteiras, bandeira, ponto, nome, pulso, alfinete, rota,
    anoEm, ano, linhaDoTempo,
  };
  return { ...base, titulo, rotulo, aviso, capa, kit, entrada: 'corte', trilha: 'aventura' };
};
