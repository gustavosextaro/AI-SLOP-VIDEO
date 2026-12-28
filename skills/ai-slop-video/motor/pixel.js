/* Superfície de pixels: rasterizador próprio, sem antialias. Padrão 270×480 (cada pixel vira 4×4 em 1080×1920).
   Cores: '#rrggbb' ou inteiro ABGR (K converte). S.A < 1 desenha com transparência por retícula (dithering). */
const { clamp, lerp, h2 } = require('./util');
const memo = new Map();
const K = h => {
  if (typeof h === 'number') return h;
  let v = memo.get(h);
  if (v === undefined) {
    const n = parseInt(h.slice(1), 16);
    v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
    memo.set(h, v);
  }
  return v;
};
const KP = a => a.map(K);
/* mulc: multiplica/soma por canal, m = [r,g,b, +r,+g,+b]. Serve para sombra, noite, brilho. */
const mulc = (c, m) => {
  const r = clamp((c & 255) * m[0] + m[3], 0, 255),
    g = clamp(((c >> 8) & 255) * m[1] + m[4], 0, 255),
    b = clamp(((c >> 16) & 255) * m[2] + m[5], 0, 255);
  return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
};
const mixc = (a, b, k) => {
  const f = s => ((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k;
  return (0xff000000 | (f(16) << 16) | (f(8) << 8) | f(0)) >>> 0;
};
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const bay = (x, y) => BAY[(y & 3) * 4 + (x & 3)];

/* textura orgânica 512×512 equalizada (0..1), calculada só quando usada */
let NTX = null;
function textura() {
  const T = new Float32Array(512 * 512),
    vn = (x, y, pw, ph, sd) => {
      const a = Math.floor(x),
        b = Math.floor(y),
        u = x - a,
        v = y - b,
        s = u * u * (3 - 2 * u),
        q = v * v * (3 - 2 * v),
        g = (i, j) => h2((((i % pw) + pw) % pw) + sd, (((j % ph) + ph) % ph) + sd * 3);
      return (g(a, b) * (1 - s) + g(a + 1, b) * s) * (1 - q) + (g(a, b + 1) * (1 - s) + g(a + 1, b + 1) * s) * q;
    };
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      const w = y + 3 * Math.sin(x * 0.0491);
      T[y * 512 + x] = vn(x / 8, w / 4, 64, 128, 7) * 0.62 + vn(x / 4, w / 2, 128, 256, 91) * 0.38;
    }
  const o = [...T.keys()].sort((a, b) => T[a] - T[b]),
    r = new Float32Array(T.length);
  o.forEach((k, i) => (r[k] = i / o.length));
  return r;
}
const NT = (x, y) => (NTX || (NTX = textura()))[((Math.floor(y * 2) & 511) << 9) | (Math.floor(x * 2) & 511)];

function criarPixel(W = 270, H = 480) {
  const S = {
    tipo: 'pixel',
    W,
    H,
    escala: 1080 / W,
    A: 1,
    anotar: null,
    buf: new Uint32Array(W * H),
    BW: W,
    BH: H,
    X0: 0,
    Y0: 0,
    X1: W,
    Y1: H,
  };
  const base = S.buf;
  let ids = null;
  function px(x, y, c) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < S.X0 || y < S.Y0 || x >= S.X1 || y >= S.Y1) return;
    if (S.A < 1 && bay(x, y) >= S.A) return;
    S.buf[y * S.BW + x] = c;
  }
  function rect(x, y, w, h, c) {
    c = K(c);
    x = Math.round(x);
    y = Math.round(y);
    w = Math.round(w);
    h = Math.round(h);
    for (let j = Math.max(S.Y0, y); j < Math.min(S.Y1, y + h); j++)
      for (let i = Math.max(S.X0, x); i < Math.min(S.X1, x + w); i++) px(i, j, c);
  }
  function poly(p, c) {
    c = K(c);
    let a = 1e9,
      b = -1e9;
    for (const q of p) {
      a = Math.min(a, q[1]);
      b = Math.max(b, q[1]);
    }
    a = Math.max(S.Y0, Math.floor(a));
    b = Math.min(S.Y1 - 1, Math.ceil(b));
    for (let y = a; y <= b; y++) {
      const yy = y + 0.5,
        xs = [];
      for (let i = 0; i < p.length; i++) {
        const q = p[i],
          r = p[(i + 1) % p.length];
        if (q[1] <= yy !== r[1] <= yy) xs.push(q[0] + ((yy - q[1]) / (r[1] - q[1])) * (r[0] - q[0]));
      }
      xs.sort((m, n) => m - n);
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.max(S.X0, Math.ceil(xs[i] - 0.5)); x < Math.min(S.X1, xs[i + 1] - 0.5 + 1e-6); x++)
          px(x, y, c);
    }
  }
  function seg(x0, y0, x1, y1, c, w) {
    if (w <= 1.35) {
      x0 = Math.floor(x0);
      y0 = Math.floor(y0);
      x1 = Math.floor(x1);
      y1 = Math.floor(y1);
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      if (n > 1500) return;
      for (let i = 0; i <= n; i++)
        px(n ? Math.round(x0 + ((x1 - x0) * i) / n) : x0, n ? Math.round(y0 + ((y1 - y0) * i) / n) : y0, c);
      return;
    }
    const r = w / 2,
      ax = Math.max(S.X0, Math.floor(Math.min(x0, x1) - r)),
      bx = Math.min(S.X1 - 1, Math.ceil(Math.max(x0, x1) + r)),
      ay = Math.max(S.Y0, Math.floor(Math.min(y0, y1) - r)),
      by = Math.min(S.Y1 - 1, Math.ceil(Math.max(y0, y1) + r)),
      dx = x1 - x0,
      dy = y1 - y0,
      L = dx * dx + dy * dy || 1e-6;
    for (let y = ay; y <= by; y++)
      for (let x = ax; x <= bx; x++) {
        const a = x + 0.5 - x0,
          b = y + 0.5 - y0,
          k = clamp((a * dx + b * dy) / L),
          ex = a - k * dx,
          ey = b - k * dy;
        if (ex * ex + ey * ey <= r * r) px(x, y, c);
      }
  }
  /* linha por vários pontos: pl([[x,y],...], cor, largura, fechada) */
  function pl(p, c, w = 1, fechada) {
    c = K(c);
    for (let i = 0; i + 1 < p.length; i++) seg(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], c, w);
    if (fechada) seg(p.at(-1)[0], p.at(-1)[1], p[0][0], p[0][1], c, w);
  }
  function ell(cx, cy, rx, ry, c, rot = 0) {
    c = K(c);
    const R = Math.max(rx, ry),
      co = Math.cos(rot),
      s = Math.sin(rot);
    for (let y = Math.max(S.Y0, Math.floor(cy - R)); y <= Math.min(S.Y1 - 1, cy + R); y++)
      for (let x = Math.max(S.X0, Math.floor(cx - R)); x <= Math.min(S.X1 - 1, cx + R); x++) {
        const a = x + 0.5 - cx,
          b = y + 0.5 - cy,
          u = (a * co + b * s) / rx,
          v = (-a * s + b * co) / ry;
        if (u * u + v * v <= 1) px(x, y, c);
      }
  }
  /* elipse com contorno */
  function elo(cx, cy, rx, ry, c, o, rot = 0) {
    ell(cx, cy, rx + 1, ry + 1, o, rot);
    ell(cx, cy, rx, ry, c, rot);
  }
  function ring(cx, cy, r, c, w = 1) {
    c = K(c);
    for (let y = Math.floor(cy - r - w); y <= cy + r + w; y++)
      for (let x = Math.floor(cx - r - w); x <= cx + r + w; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d <= r && d > r - w) px(x, y, c);
      }
  }
  /* blob: volume arredondado em faixas de cor. pal = [contorno, sombra ... luz]; forma(ângulo) → multiplicador do raio */
  const RAI = new Float32Array(72);
  function blob(cx, cy, r, forma, pal, o = {}) {
    pal = KP(pal);
    const n = pal.length - 1,
      sx = o.sx || 1,
      sy = o.sy || 1,
      co = Math.cos(o.rot || 0),
      s = Math.sin(o.rot || 0),
      ol = o.ol === undefined ? 1.25 : o.ol;
    let mx = 0;
    for (let i = 0; i < 72; i++) {
      RAI[i] = forma ? forma((i / 72) * Math.PI * 2) : 1;
      mx = Math.max(mx, RAI[i]);
    }
    const R = r * mx * Math.max(sx, sy) + 1;
    for (let y = Math.max(S.Y0, Math.floor(cy - R)); y <= Math.min(S.Y1 - 1, cy + R); y++)
      for (let x = Math.max(S.X0, Math.floor(cx - R)); x <= Math.min(S.X1 - 1, cx + R); x++) {
        const a = x + 0.5 - cx,
          b = y + 0.5 - cy,
          u = (a * co + b * s) / sx,
          v = (-a * s + b * co) / sy,
          d = Math.sqrt(u * u + v * v);
        let an = Math.atan2(v, u);
        if (an < 0) an += 6.28318;
        const rr = r * RAI[Math.floor(an * 11.459) % 72];
        if (d > rr) continue;
        if (d > rr - ol) {
          px(x, y, pal[0]);
          continue;
        }
        const q = d / rr,
          L = 0.52 - ((a * 0.55 + b * 0.8) / r) * 0.62 * q + (1 - q) * 0.12 + (h2(x >> 1, y) - 0.5) * 0.07;
        px(x, y, pal[1 + Math.floor(clamp(L, 0, 0.999) * n)]);
      }
  }
  /* forma: o recurso mais poderoso. f(x,y) → null (fora), número 0..1 (luz, vira faixa da paleta) ou {c:cor}.
     Contorna sozinha com o.contorno (padrão tinta escura, 2 px). Use para peles, frutas, metais, cortes anatômicos. */
  function forma(x0, y0, x1, y1, f, pal, o = {}) {
    if (!ids || ids.length !== S.buf.length) ids = new Uint8Array(S.buf.length);
    pal = pal && KP(pal);
    const n = pal ? pal.length : 0,
      tinta = K(o.contorno || '#24101c'),
      e = o.larg === undefined ? 2 : o.larg;
    x0 = Math.max(S.X0, Math.floor(x0));
    y0 = Math.max(S.Y0, Math.floor(y0));
    x1 = Math.min(S.X1, Math.ceil(x1));
    y1 = Math.min(S.Y1, Math.ceil(y1));
    const w = S.BW;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const r = f(x + 0.5, y + 0.5),
          i = y * w + x;
        if (r === null || r === undefined) continue;
        if (r !== r) throw Error('forma: a função devolveu NaN (confira os parâmetros da peça)');
        ids[i] = 1;
        if (S.A < 1 && bay(x, y) >= S.A) continue;
        S.buf[i] = typeof r === 'number' ? pal[Math.floor(clamp(r, 0, 0.999) * n)] : r.c;
      }
    if (e)
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const i = y * w + x;
          if (ids[i]) continue;
          if (
            (x > x0 && ids[i - 1]) ||
            (x < x1 - 1 && ids[i + 1]) ||
            (y > y0 && ids[i - w]) ||
            (y < y1 - 1 && ids[i + w]) ||
            (e > 1 && ((x > x0 + 1 && ids[i - 2]) || (y > y0 + 1 && ids[i - 2 * w])))
          )
            if (S.A >= 1 || bay(x, y) < S.A) S.buf[i] = tinta;
        }
    for (let y = y0; y < y1; y++) ids.fill(0, y * w + x0, y * w + x1);
  }
  function sprite(rows, x, y, map, sc = 1) {
    x = Math.round(x);
    y = Math.round(y);
    rows.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) {
        const c = map[r[i]];
        if (c) for (let a = 0; a < sc; a++) for (let b = 0; b < sc; b++) px(x + i * sc + a, y + j * sc + b, K(c));
      }
    });
  }
  /* escurece uma placa atrás de texto (cantos chanfrados) */
  function placa(x0, y0, x1, y1, f = 0.36) {
    const m = [f, f, f, 8, 3, 12];
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    for (let y = Math.max(S.Y0, y0); y < Math.min(S.Y1, y1); y++)
      for (let x = Math.max(S.X0, x0); x < Math.min(S.X1, x1); x++) {
        const e = Math.min(x - x0, x1 - 1 - x) + Math.min(y - y0, y1 - 1 - y);
        if (e < 3) continue;
        const i = y * S.BW + x;
        S.buf[i] = mulc(S.buf[i], m);
      }
  }
  const tinge = m => {
    for (let i = 0; i < S.buf.length; i++) S.buf[i] = mulc(S.buf[i], m);
  };
  /* tela(w,h,fn): desenha uma vez num cenário maior que o quadro; use com mundo() para mover a câmera */
  function tela(w, h, fn) {
    const g = [S.buf, S.BW, S.BH, S.X0, S.Y0, S.X1, S.Y1];
    S.buf = new Uint32Array(w * h);
    S.BW = w;
    S.BH = h;
    S.X0 = S.Y0 = 0;
    S.X1 = w;
    S.Y1 = h;
    fn();
    const r = { w, h, d: S.buf };
    [S.buf, S.BW, S.BH, S.X0, S.Y0, S.X1, S.Y1] = g;
    return r;
  }
  /* mundo: mostra a tela com câmera {x,y,z,r}; (x,y) é o ponto da tela que fica no centro visual (sx,sy) */
  function mundo(T, cam) {
    const z = cam.z || 1,
      c = Math.cos(cam.r || 0) / z,
      s = Math.sin(cam.r || 0) / z,
      sx = cam.sx === undefined ? W / 2 : cam.sx,
      sy = cam.sy === undefined ? H * 0.45 : cam.sy;
    for (let y = S.Y0; y < S.Y1; y++)
      for (let x = S.X0; x < S.X1; x++) {
        const a = x + 0.5 - sx,
          b = y + 0.5 - sy;
        let u = Math.floor(a * c + b * s + cam.x),
          v = Math.floor(-a * s + b * c + cam.y);
        u = u < 0 ? 0 : u >= T.w ? T.w - 1 : u;
        v = v < 0 ? 0 : v >= T.h ? T.h - 1 : v;
        const k = T.d[v * T.w + u];
        if (k) S.buf[y * S.BW + x] = k;
      }
  }
  /* ponto do mundo → ponto da tela, com a mesma câmera */
  const ver = (cam, x, y) => {
    const z = cam.z || 1,
      a = (x - cam.x) * z,
      b = (y - cam.y) * z,
      c = Math.cos(cam.r || 0),
      s = Math.sin(cam.r || 0);
    return [
      (cam.sx === undefined ? W / 2 : cam.sx) + a * c - b * s,
      (cam.sy === undefined ? H * 0.45 : cam.sy) + a * s + b * c,
    ];
  };
  function recorte(x0, y0, x1, y1, fn) {
    const g = [S.X0, S.Y0, S.X1, S.Y1];
    S.X0 = Math.max(S.X0, Math.round(x0));
    S.Y0 = Math.max(S.Y0, Math.round(y0));
    S.X1 = Math.min(S.X1, Math.round(x1));
    S.Y1 = Math.min(S.Y1, Math.round(y1));
    if (S.X1 > S.X0 && S.Y1 > S.Y0) fn();
    [S.X0, S.Y0, S.X1, S.Y1] = g;
  }

  /* texto em bitmap: fontes vêm de motor/fonte.js */
  const FONT = {};
  const tw = (s, f = 's') => {
    let w = 0;
    for (const ch of s) w += (FONT[f].g[ch] || FONT[f].g[' ']).w;
    return w - 1;
  };
  function letras(s, x, y, c, f, k = 1) {
    c = K(c);
    const F = FONT[f];
    for (const ch of s) {
      const g = F.g[ch] || F.g[' '];
      for (let i = 0; i < g.r.length; i += 4) {
        const a = g.r[i + 3];
        for (let j = 0; j < g.r[i + 2] * k; j++)
          for (let l = 0; l < k; l++) {
            const X = Math.floor(x + g.r[i] * k + j),
              Y = Math.floor(y + g.r[i + 1] * k + l);
            if (a >= 250) px(X, Y, c);
            else if (X >= S.X0 && Y >= S.Y0 && X < S.X1 && Y < S.Y1) {
              const q = Y * S.BW + X;
              S.buf[q] = mixc(S.buf[q], c, a / 255);
            }
          }
      }
      x += g.w * k;
    }
    return x;
  }
  /* avisa o motor onde a cena escreveu, para a conferência achar texto fora da zona ou coberto.
     Só conta o que vai direto para o quadro: texto dentro de tela() ou de um sprite não é visto. */
  let decor = 0;
  function anota(s, x, y, f, k, R) {
    if (!S.anotar || S.buf !== base || S.A < 0.4 || !String(s).trim()) return;
    let a = 1e9,
      b = -1e9,
      c = 1e9,
      d = -1e9,
      q = 0;
    for (const ch of s) {
      const g = FONT[f].g[ch] || FONT[f].g[' '];
      for (let i = 0; i < g.r.length; i += 4) {
        a = Math.min(a, q + g.r[i]);
        b = Math.max(b, q + g.r[i] + g.r[i + 2]);
        c = Math.min(c, g.r[i + 1]);
        d = Math.max(d, g.r[i + 1] + 1);
      }
      q += g.w;
    }
    const x0 = Math.max(S.X0, x + a * k - R),
      x1 = Math.min(S.X1, x + b * k + R),
      y0 = Math.max(S.Y0, y + c * k - R),
      y1 = Math.min(S.Y1, y + d * k + R);
    if (x1 > x0 && y1 > y0) S.anotar(x0, y0, x1, y1, String(s), decor > 0);
  }
  /* texto que faz parte do cenário (placa, embalagem) e não precisa ser lido: a conferência não o cobra */
  function decorativo(fn) {
    decor++;
    try {
      fn();
    } finally {
      decor--;
    }
  }
  /* glyphs: letras sem contorno; devolve o x final */
  function glyphs(s, x, y, c, f = 's', k = 1) {
    const fim = letras(s, x, y, c, f, k);
    anota(s, x, y, f, k, 0);
    return fim;
  }
  /* alfa(a, fn): o que fn desenhar fica transparente, em retícula */
  function alfa(a, fn) {
    const antes = S.A;
    S.A = a;
    try {
      fn();
    } finally {
      S.A = antes;
    }
  }
  /* texto(s, x, y, {cor, f, borda, al:'l|c|r', esp, k}) — y é a linha de base */
  function texto(s, x, y, o = {}) {
    const f = o.f || 's',
      k = o.k || 1,
      w = tw(s, f) * k,
      R = o.esp === undefined ? 1 : o.esp;
    x = Math.round(x - (o.al === 'c' ? w / 2 : o.al === 'r' ? w : 0));
    y = Math.round(y);
    if (R) {
      const b = K(o.borda || '#160f1e');
      for (let j = -R; j <= R + 1; j++) for (let i = -R; i <= R; i++) if (i || j) letras(s, x + i, y + j, b, f, k);
    }
    letras(s, x, y, o.cor || '#fffaf0', f, k);
    anota(s, x, y, f, k, R);
    return [x, w];
  }

  /* ligação com o motor */
  const anterior = new Uint32Array(W * H);
  const comeca = () => {
    S.buf = base;
    S.BW = W;
    S.BH = H;
    S.X0 = S.Y0 = 0;
    S.X1 = W;
    S.Y1 = H;
    S.A = 1;
    decor = 0;
    S.buf.fill(0xff000000);
  };
  const guardar = () => anterior.set(S.buf);
  /* tipos de passagem entre cenas; u vai de 0 a 1 */
  function transicao(tipo, u, cor = '#5cf2d6') {
    const B = S.buf,
      P = anterior,
      C = K(cor);
    if (tipo === 'varredura') {
      u *= 1.5;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const v = (x / W + (y / H) * 0.35) / 1.35 + h2(x >> 3, y >> 3) * 0.12 + 0.1;
          if (v > u) B[y * W + x] = v < u + 0.045 ? C : P[y * W + x];
        }
    } else if (tipo === 'iris') {
      const R = u * u * 330;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const d = Math.hypot(x - W / 2, y - H * 0.45);
          if (d > R) B[y * W + x] = d < R + 4 ? C : P[y * W + x];
        }
    } else if (tipo === 'clarao') {
      const k = 1 - Math.abs(u * 2 - 1);
      if (u < 0.5) B.set(P);
      const m = [1, 1, 1, 255 * k, 245 * k, 220 * k];
      tinge(m);
    } else if (tipo === 'reticula') {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bay(x >> 1, y >> 1) > u) B[y * W + x] = P[y * W + x];
    } else throw Error('transição desconhecida: ' + tipo);
  }
  const bytes = () => Buffer.from(S.buf.buffer, S.buf.byteOffset, S.buf.byteLength);
  return Object.assign(S, {
    FONT,
    K,
    KP,
    mulc,
    mixc,
    bay,
    NT,
    px,
    rect,
    poly,
    seg,
    pl,
    ell,
    elo,
    ring,
    blob,
    forma,
    sprite,
    placa,
    tinge,
    tela,
    mundo,
    ver,
    recorte,
    tw,
    glyphs,
    texto,
    alfa,
    decorativo,
    comeca,
    guardar,
    transicao,
    bytes,
  });
}
module.exports = { criarPixel, K, KP, mulc, mixc, bay };
