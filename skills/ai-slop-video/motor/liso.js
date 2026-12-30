/* 3D liso em software: superfícies suaves, luz de estúdio, sombra macia, metal, vidro simples e bordas sem serrilhado.
   Não usa placa de vídeo nem navegador, então dá o mesmo resultado em qualquer computador.
   Como funciona: cada quadro é varrido com 2×2 amostras por pixel guardando só "qual triângulo aparece aqui";
   depois a luz é calculada uma vez por pixel (e uma vez por amostra apenas nas bordas).
   Desenha uma camada transparente por cima da tela 2D: o que vier antes fica atrás, o que vier depois fica na frente.
   Eixos: x direita, y cima, z na direção da câmera. Unidades livres (use 1 = 1 metro). */
const { createCanvas } = require('@napi-rs/canvas');
const { clamp, hash } = require('./util');
const { G: G0, No, geo, torno, amassar, juntar, matriz, mul, ap, sub, cross, dot, nrm, rgb } = require('./tresd');
const { campo, malhar } = require('./organico');

/* ---------- geometrias lisas (além das do 3D de poucos polígonos) ---------- */
const G = {
  ...G0,
  esfera: (seg = 40, an = 24) => G0.esfera(seg, an),
  cilindro: (rt = 1, rb = 1, h = 1, seg = 40, aberto = false) => G0.cilindro(rt, rb, h, seg, aberto),
  cone: (r = 1, h = 1, seg = 40) => G0.cone(r, h, seg),
  anel: (R = 1, r = 0.2, seg = 56, lado = 18) => G0.anel(R, r, seg, lado),
  /* cápsula em pé, centrada na origem; h é a altura total, com as pontas */
  capsula: (r = 0.5, h = 2, seg = 28, an = 8) => {
    const m = Math.max(0, h / 2 - r),
      p = [];
    for (let i = 0; i <= an; i++) {
      const a = -Math.PI / 2 + ((Math.PI / 2) * i) / an;
      p.push([i ? Math.cos(a) * r : 0, -m + Math.sin(a) * r]);
    }
    for (let i = 0; i <= an; i++) {
      const a = ((Math.PI / 2) * i) / an;
      p.push([i < an ? Math.cos(a) * r : 0, m + Math.sin(a) * r]);
    }
    return torno(p, seg);
  },
  /* caixa de lados w, h, d com cantos arredondados de raio r */
  caixaRedonda: (w = 1, h = 1, d = 1, r = 0.08, n = 4) => {
    const N = n * 2 + 2,
      v = [],
      uv = [],
      f = [],
      lado = i => (i <= n ? [-1, i / n] : [1, 1 - (i - n - 1) / n]),
      eixo = (i, L) => {
        const [s, q] = lado(i);
        return [(s * L) / 2 - s * r, s * (1 - q)];
      };
    for (const [a, b, c, s] of [
      [0, 1, 2, 1],
      [0, 1, 2, -1],
      [2, 1, 0, 1],
      [2, 1, 0, -1],
      [0, 2, 1, 1],
      [0, 2, 1, -1],
    ]) {
      const L = [w, h, d],
        k = v.length;
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const [ca, na] = eixo(i, L[a]),
            [cb, nb] = eixo(j, L[b]),
            p = [0, 0, 0],
            q = [0, 0, 0];
          p[a] = ca;
          p[b] = cb;
          p[c] = (s * L[c]) / 2 - s * r;
          q[a] = na;
          q[b] = nb;
          q[c] = s;
          const l = Math.hypot(...q) || 1;
          v.push(p.map((x, m) => x + (q[m] / l) * r));
          uv.push([i / (N - 1), j / (N - 1)]);
        }
      const par = (a === 0 && b === 1) || (a === 2 && b === 0) ? 1 : -1;
      for (let j = 0; j + 1 < N; j++)
        for (let i = 0; i + 1 < N; i++) {
          const A = k + j * N + i,
            B = A + 1,
            C = A + N + 1,
            E = A + N;
          s * par > 0 ? f.push([A, B, C], [A, C, E]) : f.push([A, C, B], [A, E, C]);
        }
    }
    return geo(v, f, uv);
  },
  /* tubo de raio r (número ou função de 0..1) seguindo os pontos 3D dados */
  tubo: (pts, r = 0.1, seg = 14) => {
    const v = [],
      uv = [],
      f = [],
      n = pts.length;
    let u = null;
    pts.forEach((p, i) => {
      const t = nrm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]));
      u = nrm(u ? sub(u, t.map(x => x * dot(u, t))) : cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
      const w = cross(t, u),
        R = typeof r === 'function' ? r(i / (n - 1)) : r;
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2;
        v.push(p.map((x, m) => x + (u[m] * Math.cos(a) + w[m] * Math.sin(a)) * R));
        uv.push([j / seg, i / (n - 1)]);
      }
    });
    for (let i = 0; i + 1 < n; i++)
      for (let j = 0; j < seg; j++) {
        const a = i * (seg + 1) + j,
          b = a + 1,
          c = a + seg + 1;
        f.push([a, b, c + 1], [a, c + 1, c]);
      }
    for (const [c, k, s] of [
      [pts[0], 0, -1],
      [pts[n - 1], (n - 1) * (seg + 1), 1],
    ]) {
      const m = v.push([...c]) - 1;
      uv.push([0.5, 0.5]);
      for (let j = 0; j < seg; j++) f.push(s > 0 ? [m, k + j, k + j + 1] : [m, k + j + 1, k + j]);
    }
    return geo(v, f, uv);
  },
  /* peças que se fundem numa pele só. Veja motor/organico.js */
  organico: (partes, { passo = 0.05, une = 0.08 } = {}) => malhar(campo(partes, { une, cor3 }), passo),
};

/* normais suaves: média das faces vizinhas, respeitando quinas mais fechadas que "quina" graus */
const TOPO = new WeakMap();
function normais(g, quina = 40) {
  const F = g.f,
    V = g.v,
    fn = F.map(([a, b, c]) => cross(sub(V[b], V[a]), sub(V[c], V[a]))),
    un = fn.map(nrm),
    lim = Math.cos((quina * Math.PI) / 180);
  // faces em volta de cada vértice: só depende da malha, então é guardado entre um quadro e outro
  let viz = TOPO.get(F);
  if (!viz) {
    const por = new Map(),
      ch = V.map(p => p.map(x => Math.round(x * 1e4)).join());
    F.forEach((t, i) => t.forEach(k => (por.has(ch[k]) ? por.get(ch[k]).push(i) : por.set(ch[k], [i]))));
    TOPO.set(F, (viz = ch.map(c => por.get(c))));
  }
  const N = new Float32Array(F.length * 9);
  F.forEach((t, i) =>
    t.forEach((k, j) => {
      let x = 0,
        y = 0,
        z = 0;
      for (const q of viz[k])
        if (dot(un[q], un[i]) > lim) {
          x += fn[q][0];
          y += fn[q][1];
          z += fn[q][2];
        }
      const l = Math.hypot(x, y, z) || 1;
      N.set([x / l, y / l, z / l], i * 9 + j * 3);
    }),
  );
  return N;
}
const CACHE = new WeakMap();
const normaisDe = (g, q) => {
  if (g.n) {
    let n = CACHE.get(g);
    if (!n) CACHE.set(g, (n = Float32Array.from(g.f.flatMap(t => t.flatMap(k => g.n[k])))));
    return n;
  }
  if (g.vivo) return normais(g, q);
  let n = CACHE.get(g);
  if (!n) CACHE.set(g, (n = normais(g, q)));
  return n;
};

/* giro pseudoaleatório por pixel (tabela 64×64), para espalhar as amostras de sombra */
const GC = new Float32Array(4096),
  GS = new Float32Array(4096);
for (let i = 0; i < 4096; i++) {
  GC[i] = Math.cos(hash(i) * 6.283);
  GS[i] = Math.sin(hash(i) * 6.283);
}
const lin1 = v => Math.pow(v / 255, 2.2),
  cor3 = c => (Array.isArray(c) ? c : rgb(c).map(lin1));
/* material: cor, rug 0 (espelho) a 1 (fosco), metal 0..1, brilho (luz própria), alfa (vidro), duplo, desenho(x,y,z)
   pele (luz que atravessa a borda da sombra), veludo (pelugem clara no contorno), verniz (película brilhante por cima),
   relevo(x,y,z) (altura em unidades da cena, só na luz) */
const mat = (cor, o = {}) => ({
  rug: 0.5,
  metal: 0,
  brilho: 0,
  alfa: 1,
  pele: 0,
  veludo: 0,
  verniz: 0,
  ...o,
  cor: cor3(cor),
});
/* ruído 3D suave, para pedra, mármore e granito em mat({desenho}) */
const ruido = (x, y, z) => {
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z),
    s = v => v * v * (3 - 2 * v),
    u = s(x - X),
    v = s(y - Y),
    w = s(z - Z),
    h = (i, j, k) => {
      let q = Math.imul(X + i, 374761393) + Math.imul(Y + j, 668265263) + Math.imul(Z + k, 1440662683);
      q = Math.imul(q ^ (q >>> 13), 1274126177);
      return ((q ^ (q >>> 16)) >>> 0) / 4294967296;
    },
    l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v),
    l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v),
    w,
  );
};

const GAMA = new Uint8Array(4097);
for (let i = 0; i <= 4096; i++) {
  // curva de filme (ACES aproximada) + gama de tela
  const x = (i / 4096) * 8,
    y = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
  GAMA[i] = Math.round(255 * Math.pow(y, 1 / 2.2));
}
const tela = v => GAMA[v <= 0 ? 0 : v >= 8 ? 4096 : (v * 512) | 0];

function criar3dLiso(S, { escala = 1, amostras = 2 } = {}) {
  const W = Math.round(S.W * escala),
    H = Math.round(S.H * escala),
    A = amostras,
    BW = W * A,
    BH = H * A,
    ZB = new Float32Array(BW * BH),
    IB = new Int32Array(BW * BH),
    NS = 1536,
    SH = new Float32Array(NS * NS),
    AW = W >> 1,
    AH = H >> 1,
    AO = new Float32Array(AW * AH),
    AT = new Float32Array(AW * AH),
    cv = createCanvas(W, H),
    cx = cv.getContext('2d'),
    img = cx.createImageData(W, H),
    px = img.data,
    cena = new No();
  const cam = { pos: [0, 1.6, 7], alvo: [0, 1, 0], fov: 34, rola: 0, sx: 0.5, sy: 0.46 },
    luz = {
      ceu: cor3('#cfd8e6').map(v => v * 0.55),
      chao: cor3('#8a8078').map(v => v * 0.4),
      sol: { dir: nrm([-0.5, 0.9, 0.55]), cor: [1, 0.95, 0.88], forca: 2.2, suave: 0.05 },
      foco: null,
      pontos: [],
      /* estúdio que aparece nos reflexos: painéis de luz em volta da cena */
      paineis: [
        { dir: [-0.8, 0.7, 0.5], larg: 0.42, alt: 0.8, cor: '#ffffff', forca: 3.2 },
        { dir: [0.95, 0.2, 0.3], larg: 0.14, alt: 1.2, cor: '#fff6ea', forca: 2.6 },
        { dir: [0.1, 1, -0.1], larg: 0.7, alt: 0.35, cor: '#ffffff', forca: 1.6 },
        { dir: [-0.9, 0.05, -0.5], larg: 0.1, alt: 1, cor: '#e8f0ff', forca: 1.8 },
        { dir: [0.35, 0.3, 1], larg: 0.12, alt: 0.3, cor: '#ffffff', forca: 1.4 },
      ],
      raio: 5,
      centro: [0, 1, 0],
      ao: 0.8,
      exposicao: 1,
      contra: null, // { dir, cor, forca }: luz por trás, que desenha o contorno
      halo: 0, // o que é muito claro espalha luz em volta
    },
    nevoa = { cor: [0, 0, 0], de: 1e6, ate: 2e6 };
  let L2, LX, LI, H2, HX; // telas de apoio do foco e do clarão
  let P = new Float32Array(0), // por vértice: tela x,y, 1/z
    L = new Float32Array(0), // posição no mundo
    Q = new Float32Array(0), // posição local
    NM = new Float32Array(0), // normal no mundo
    TM = new Int32Array(0), // material de cada triângulo
    TO = new Int32Array(0), // objeto de cada triângulo
    nt = 0,
    mats = [],
    nosQ = [],
    V = null;
  const garante = n => {
    if (TM.length >= n) return;
    const m = Math.max(n, TM.length * 2, 4096),
      c = (a, k) => {
        const b = new a.constructor(m * k);
        b.set(a);
        return b;
      };
    P = c(P, 9);
    L = c(L, 9);
    Q = c(Q, 9);
    NM = c(NM, 9);
    TM = c(TM, 1);
    TO = c(TO, 1);
  };
  function base() {
    const f = nrm(sub(cam.alvo, cam.pos)),
      r0 = nrm(cross(f, [0, 1, 0])),
      u0 = cross(r0, f),
      c = Math.cos(cam.rola),
      s = Math.sin(cam.rola);
    V = {
      f,
      r: r0.map((x, i) => x * c + u0[i] * s),
      u: u0.map((x, i) => x * c - r0[i] * s),
      k: BH / 2 / Math.tan((cam.fov * Math.PI) / 360),
      x: BW * cam.sx,
      y: BH * cam.sy,
    };
  }
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
    PERTO = 0.05;
  /* ponto do mundo (ou local de um nó já desenhado) → posição na tela 1080×1920 */
  const projetar = (p, no) => {
    base();
    const d = sub(no && no._M ? ap(no._M, p) : p, cam.pos),
      z = dot(d, V.f),
      e = S.W / BW;
    return [(V.x + (dot(d, V.r) / z) * V.k) * e, (V.y - (dot(d, V.u) / z) * V.k) * e];
  };
  function coleta(n, M, out) {
    if (!n.visivel) return;
    n._M = mul(M, matriz(n));
    if (n.geo) out.push(n);
    for (const c of n.filhos) coleta(c, n._M, out);
  }
  function triangulos(nos) {
    nt = 0;
    mats = [];
    nosQ = nos;
    const [cx0, cy0, cz0] = cam.pos,
      { r, u, f, k, x: ox, y: oy } = V;
    nos.forEach((no, io) => {
      const g = no.geo,
        M = no._M,
        NL = normaisDe(g, no.mat.quina),
        // normal: inversa transposta da parte 3×3
        a = M[0],
        b = M[1],
        c = M[2],
        d = M[4],
        e = M[5],
        ff = M[6],
        gg = M[8],
        h = M[9],
        ii = M[10],
        n0 = e * ii - ff * h,
        n1 = ff * gg - d * ii,
        n2 = d * h - e * gg,
        n3 = c * h - b * ii,
        n4 = a * ii - c * gg,
        n5 = b * gg - a * h,
        n6 = b * ff - c * e,
        n7 = c * d - a * ff,
        n8 = a * e - b * d,
        sg = a * n0 + b * n1 + c * n2 < 0 ? -1 : 1,
        im = mats.push(no.mat) - 1,
        nv = g.v.length,
        w = new Float32Array(nv * 6);
      for (let i = 0; i < nv; i++) {
        const [x, y, z] = g.v[i],
          X = a * x + b * y + c * z + M[3],
          Y = d * x + e * y + ff * z + M[7],
          Z = gg * x + h * y + ii * z + M[11],
          dx = X - cx0,
          dy = Y - cy0,
          dz = Z - cz0;
        w[i * 6] = X;
        w[i * 6 + 1] = Y;
        w[i * 6 + 2] = Z;
        w[i * 6 + 3] = dx * r[0] + dy * r[1] + dz * r[2];
        w[i * 6 + 4] = dx * u[0] + dy * u[1] + dz * u[2];
        w[i * 6 + 5] = dx * f[0] + dy * f[1] + dz * f[2];
      }
      garante(nt + g.f.length * 2);
      const poe = (T, t, j, vx, vy, vz, wx, wy, wz, lx, ly, lz, nx, ny, nz) => {
        const q = T * 9 + j * 3,
          iz = 1 / vz;
        P[q] = ox + vx * iz * k;
        P[q + 1] = oy - vy * iz * k;
        P[q + 2] = iz;
        L[q] = wx;
        L[q + 1] = wy;
        L[q + 2] = wz;
        Q[q] = lx;
        Q[q + 1] = ly;
        Q[q + 2] = lz;
        NM[q] = nx;
        NM[q + 1] = ny;
        NM[q + 2] = nz;
      };
      for (let t = 0; t < g.f.length; t++) {
        const F = g.f[t];
        let atras = 0;
        for (let j = 0; j < 3; j++) if (w[F[j] * 6 + 5] < PERTO) atras++;
        if (atras === 3) continue;
        const vs = [0, 1, 2].map(j => {
          const i = F[j] * 6,
            l = (g.q || g.v)[F[j]],
            x = NL[t * 9 + j * 3],
            y = NL[t * 9 + j * 3 + 1],
            z = NL[t * 9 + j * 3 + 2];
          return [
            w[i + 3], w[i + 4], w[i + 5], w[i], w[i + 1], w[i + 2], l[0], l[1], l[2],
            (n0 * x + n1 * y + n2 * z) * sg, (n3 * x + n4 * y + n5 * z) * sg, (n6 * x + n7 * y + n8 * z) * sg,
          ];
        });
        let po = vs;
        if (atras) {
          po = [];
          vs.forEach((p, i) => {
            const q = vs[(i + 1) % 3],
              A0 = p[2] >= PERTO,
              B0 = q[2] >= PERTO;
            if (A0) po.push(p);
            if (A0 !== B0) {
              const m = (PERTO - p[2]) / (q[2] - p[2]);
              po.push(p.map((v, j) => v + (q[j] - v) * m));
            }
          });
        }
        for (let j = 1; j + 1 < po.length; j++) {
          poe(nt, t, 0, ...po[0]);
          poe(nt, t, 1, ...po[j]);
          poe(nt, t, 2, ...po[j + 1]);
          TM[nt] = im;
          TO[nt] = io;
          nt++;
        }
      }
    });
  }
  /* sombra: visão da cena a partir da luz principal */
  let SL = null;
  function sombras() {
    SH.fill(-1e9);
    const ld = luz.sol.dir,
      lr = nrm(cross(ld, Math.abs(ld[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0.01])),
      lu = cross(lr, ld),
      ks = NS / 2 / luz.raio,
      c = luz.centro;
    SL = { ld, lr, lu, ks, o: [NS / 2 - dot(c, lr) * ks, NS / 2 + dot(c, lu) * ks, -dot(c, ld)] };
    const s = new Float64Array(9);
    for (let t = 0; t < nt; t++) {
      const m = mats[TM[t]];
      if (m.semSombra || m.alfa < 0.5) continue;
      for (let j = 0; j < 3; j++) {
        const q = t * 9 + j * 3,
          x = L[q],
          y = L[q + 1],
          z = L[q + 2];
        s[j * 3] = SL.o[0] + (x * lr[0] + y * lr[1] + z * lr[2]) * ks;
        s[j * 3 + 1] = SL.o[1] - (x * lu[0] + y * lu[1] + z * lu[2]) * ks;
        s[j * 3 + 2] = SL.o[2] + x * ld[0] + y * ld[1] + z * ld[2];
      }
      const ar = (s[3] - s[0]) * (s[7] - s[1]) - (s[4] - s[1]) * (s[6] - s[0]);
      if (Math.abs(ar) < 1e-7) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(s[0], s[3], s[6]) - 0.5)),
        x1 = Math.min(NS - 1, Math.floor(Math.max(s[0], s[3], s[6]) - 0.5)),
        y0 = Math.max(0, Math.ceil(Math.min(s[1], s[4], s[7]) - 0.5)),
        y1 = Math.min(NS - 1, Math.floor(Math.max(s[1], s[4], s[7]) - 0.5)),
        dx0 = (s[4] - s[7]) / ar, // derivadas das coordenadas baricêntricas
        dx1 = (s[7] - s[1]) / ar;
      for (let y = y0; y <= y1; y++) {
        const X = x0 + 0.5,
          Y = y + 0.5;
        let w0 = ((s[3] - X) * (s[7] - Y) - (s[4] - Y) * (s[6] - X)) / ar,
          w1 = ((s[6] - X) * (s[1] - Y) - (s[7] - Y) * (s[0] - X)) / ar;
        for (let x = x0, i = y * NS + x0; x <= x1; x++, i++, w0 += dx0, w1 += dx1) {
          const w2 = 1 - w0 - w1;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const d = w0 * s[2] + w1 * s[5] + w2 * s[8];
          if (d > SH[i]) SH[i] = d;
        }
      }
    }
  }
  function varre(vidro) {
    ZB.fill(0);
    IB.fill(-1);
    for (let t = 0; t < nt; t++) {
      const m = mats[TM[t]];
      if (m.alfa < 1 !== vidro) continue;
      const q = t * 9,
        ax = P[q],
        ay = P[q + 1],
        az = P[q + 2],
        bx = P[q + 3],
        by = P[q + 4],
        bz = P[q + 5],
        gx = P[q + 6],
        gy = P[q + 7],
        gz = P[q + 8],
        ar = (bx - ax) * (gy - ay) - (by - ay) * (gx - ax);
      if (ar >= -1e-9 && !m.duplo) continue; // de costas
      if (Math.abs(ar) < 1e-9) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, gx) - 0.5)),
        x1 = Math.min(BW - 1, Math.floor(Math.max(ax, bx, gx) - 0.5)),
        y0 = Math.max(0, Math.ceil(Math.min(ay, by, gy) - 0.5)),
        y1 = Math.min(BH - 1, Math.floor(Math.max(ay, by, gy) - 0.5));
      if (x0 > x1 || y0 > y1) continue;
      const d0 = (by - gy) / ar,
        d1 = (gy - ay) / ar,
        d2 = -d0 - d1;
      for (let y = y0; y <= y1; y++) {
        const X = x0 + 0.5,
          Y = y + 0.5,
          w0 = ((bx - X) * (gy - Y) - (by - Y) * (gx - X)) / ar,
          w1 = ((gx - X) * (ay - Y) - (gy - Y) * (ax - X)) / ar,
          w2 = 1 - w0 - w1;
        // trecho da linha que fica dentro do triângulo
        let a = 0,
          b = x1 - x0;
        if (d0 > 1e-12) a = Math.max(a, Math.ceil(-w0 / d0 - 1e-6));
        else if (d0 < -1e-12) b = Math.min(b, Math.floor(-w0 / d0 + 1e-6));
        else if (w0 < 0) continue;
        if (d1 > 1e-12) a = Math.max(a, Math.ceil(-w1 / d1 - 1e-6));
        else if (d1 < -1e-12) b = Math.min(b, Math.floor(-w1 / d1 + 1e-6));
        else if (w1 < 0) continue;
        if (d2 > 1e-12) a = Math.max(a, Math.ceil(-w2 / d2 - 1e-6));
        else if (d2 < -1e-12) b = Math.min(b, Math.floor(-w2 / d2 + 1e-6));
        else if (w2 < 0) continue;
        if (a > b) continue;
        const dz = d0 * az + d1 * bz + d2 * gz;
        let z = w0 * az + w1 * bz + w2 * gz + dz * a;
        for (let i = y * BW + x0 + a, e = y * BW + x0 + b; i <= e; i++, z += dz)
          if (z > ZB[i]) {
            ZB[i] = z;
            IB[i] = t;
          }
      }
    }
  }
  /* sombra de contato: quanto cada ponto está "encostado" em outro */
  const DIR = [...Array(10)].map((_, i) => {
    const a = i * 2.4,
      r = Math.sqrt((i + 0.6) / 10);
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  const DX = Float32Array.from(DIR, d => d[0]),
    DY = Float32Array.from(DIR, d => d[1]);
  function contato() {
    if (!luz.ao) return AO.fill(1);
    const st = A * 2,
      R = V.k * 0.32;
    for (let y = 0; y < AH; y++)
      for (let x = 0; x < AW; x++) {
        const i = y * st * BW + x * st,
          z = ZB[i];
        let o = 0;
        if (z > 0) {
          const zz = 1 / z,
            rr = R * z,
            zx = ZB[i + 1] > 0 ? ZB[i + 1] - z : 0,
            zy = ZB[i + BW] > 0 ? ZB[i + BW] - z : 0,
            g = ((y & 63) << 6) | (x & 63),
            co = GC[g] * rr,
            si = GS[g] * rr;
          for (let k = 0; k < 10; k++) {
            const u = Math.round(DX[k] * co - DY[k] * si),
              v = Math.round(DX[k] * si + DY[k] * co),
              X = x * st + u,
              Y = y * st + v;
            if (X < 0 || Y < 0 || X >= BW || Y >= BH) continue;
            const q = ZB[Y * BW + X];
            if (q <= 0) continue;
            const esperado = z + zx * u + zy * v; // plano tangente
            if (esperado <= 0) continue;
            const d = 1 / esperado - 1 / q;
            if (d > 0.012 * zz * 0.3 && d < 0.6) o += 1 - d / 0.6;
          }
        }
        AT[y * AW + x] = 1 - (luz.ao * o) / 10;
      }
    // suaviza para tirar o granulado (linhas, depois colunas), sem atravessar bordas de profundidade
    for (const [de, para, dx, dy] of [
      [AT, AO, 1, 0],
      [AO, AT, 0, 1],
    ])
      for (let y = 0; y < AH; y++)
        for (let x = 0, i = y * AW; x < AW; x++, i++) {
          const z = ZB[y * st * BW + x * st],
            tol = z * 0.05;
          if (z <= 0) {
            para[i] = 1;
            continue;
          }
          let s = 0,
            n = 0;
          for (let k = -2; k <= 2; k++) {
            const X = x + k * dx,
              Y = y + k * dy;
            if (X < 0 || Y < 0 || X >= AW || Y >= AH) continue;
            const q = ZB[Y * st * BW + X * st] - z;
            if (q > tol || q < -tol) continue;
            s += de[Y * AW + X];
            n++;
          }
          para[i] = n ? s / n : 1;
        }
    AO.set(AT);
  }
  /* estúdio pré-calculado em 5 níveis, do espelho ao fosco; refeito só quando a luz muda */
  const NIV = [0, 0.15, 0.35, 0.6, 1],
    LADO = [512, 256, 128, 64, 32];
  let EST = [],
    chave = '';
  function estudio() {
    const nova = JSON.stringify([luz.ceu, luz.chao, luz.paineis]);
    if (nova === chave) return;
    chave = nova;
    luz.paineis.forEach(p => {
      p._d = nrm(p.dir);
      p._cor = cor3(p.cor);
      p._u = nrm(cross(Math.abs(p._d[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0], p._d));
      p._v = cross(p._d, p._u);
    });
    const ce = luz.ceu,
      ch = luz.chao;
    EST = NIV.map((rug, n) => {
      const T = LADO[n],
        m = new Float32Array(T * T * 3),
        ab = 0.03 + rug * 0.95;
      for (let j = 0; j < T; j++)
        for (let i = 0; i < T; i++) {
          // octaedro aberto num quadrado
          let x = ((i + 0.5) / T) * 2 - 1,
            z = ((j + 0.5) / T) * 2 - 1;
          const y = 1 - Math.abs(x) - Math.abs(z);
          if (y < 0) {
            const a = x;
            x = (1 - Math.abs(z)) * (x < 0 ? -1 : 1);
            z = (1 - Math.abs(a)) * (z < 0 ? -1 : 1);
          }
          const l = Math.hypot(x, y, z),
            dx = x / l,
            dy = y / l,
            dz = z / l,
            h = clamp(dy * (0.6 + (1 - rug) * 3) + 0.5),
            faixa = 1 - (1 - rug) * 0.55 * Math.exp(-(((dy + 0.04) / 0.16) ** 2)); // horizonte escuro dá leitura de metal
          for (let k = 0; k < 3; k++) {
            let v = (ch[k] + (ce[k] - ch[k]) * h) * faixa * (dy > 0 ? 0.65 + 0.5 * dy : 0.75 - 0.35 * dy);
            for (const p of luz.paineis) {
              const d = dx * p._d[0] + dy * p._d[1] + dz * p._d[2];
              if (d <= 0.05) continue;
              const u = Math.abs(dx * p._u[0] + dy * p._u[1] + dz * p._u[2]) / d,
                w = Math.abs(dx * p._v[0] + dy * p._v[1] + dz * p._v[2]) / d;
              v +=
                (clamp((p.larg + ab - u) / (2 * ab)) * clamp((p.alt + ab - w) / (2 * ab)) * p.forca * p._cor[k]) /
                (1 + rug * 4);
            }
            m[(j * T + i) * 3 + k] = v;
          }
        }
      return m;
    });
  }
  let er = 0,
    eg = 0,
    eb = 0;
  function brilhoDe(hx, hy, hz, nx, ny, nz, br, f, col) {
    const nh = (nx * hx + ny * hy + nz * hz) / (Math.sqrt(hx * hx + hy * hy + hz * hz) || 1);
    if (nh <= 0) return;
    const e = Math.pow(nh, br) * f;
    er += e * col[0];
    eg += e * col[1];
    eb += e * col[2];
  }
  const RF = new Float64Array(3);
  function reflexo(x, y, z, rug) {
    const l = Math.abs(x) + Math.abs(y) + Math.abs(z);
    x /= l;
    z /= l;
    if (y < 0) {
      const a = x;
      x = (1 - Math.abs(z)) * (x < 0 ? -1 : 1);
      z = (1 - Math.abs(a)) * (z < 0 ? -1 : 1);
    }
    let n = 0;
    while (n < 3 && rug > NIV[n + 1]) n++;
    const t = clamp((rug - NIV[n]) / (NIV[n + 1] - NIV[n]));
    RF[0] = RF[1] = RF[2] = 0;
    for (let q = 0; q < 2; q++) {
      const pe = q ? t : 1 - t;
      if (pe < 0.01) continue;
      const T = LADO[n + q],
        m = EST[n + q],
        u = clamp((x * 0.5 + 0.5) * T - 0.5, 0, T - 1.001),
        v = clamp((z * 0.5 + 0.5) * T - 0.5, 0, T - 1.001),
        i = u | 0,
        j = v | 0,
        a = u - i,
        b = v - j,
        o = (j * T + i) * 3,
        w0 = (1 - a) * (1 - b) * pe,
        w1 = a * (1 - b) * pe,
        w2 = (1 - a) * b * pe,
        w3 = a * b * pe,
        e = T * 3;
      RF[0] += m[o] * w0 + m[o + 3] * w1 + m[o + e] * w2 + m[o + e + 3] * w3;
      RF[1] += m[o + 1] * w0 + m[o + 4] * w1 + m[o + e + 1] * w2 + m[o + e + 4] * w3;
      RF[2] += m[o + 2] * w0 + m[o + 5] * w1 + m[o + e + 2] * w2 + m[o + e + 5] * w3;
    }
  }
  const O = new Float64Array(4);
  let PN = null;
  /* cor de uma amostra (bx, by) do triângulo t; resultado em O */
  function luzNo(t, bx, by, ao) {
    const q = t * 9,
      m = mats[TM[t]],
      X = bx + 0.5,
      Y = by + 0.5,
      ax = P[q],
      ay = P[q + 1],
      cx1 = P[q + 3],
      cy1 = P[q + 4],
      gx = P[q + 6],
      gy = P[q + 7],
      ar = (cx1 - ax) * (gy - ay) - (cy1 - ay) * (gx - ax);
    let a = (((cx1 - X) * (gy - Y) - (cy1 - Y) * (gx - X)) / ar) * P[q + 2],
      b = (((gx - X) * (ay - Y) - (gy - Y) * (ax - X)) / ar) * P[q + 5],
      c = (1 - ((cx1 - X) * (gy - Y) - (cy1 - Y) * (gx - X)) / ar - ((gx - X) * (ay - Y) - (gy - Y) * (ax - X)) / ar) * P[q + 8];
    const s = 1 / (a + b + c);
    a *= s;
    b *= s;
    c *= s;
    const wx = a * L[q] + b * L[q + 3] + c * L[q + 6],
      wy = a * L[q + 1] + b * L[q + 4] + c * L[q + 7],
      wz = a * L[q + 2] + b * L[q + 5] + c * L[q + 8];
    let nx = a * NM[q] + b * NM[q + 3] + c * NM[q + 6],
      ny = a * NM[q + 1] + b * NM[q + 4] + c * NM[q + 7],
      nz = a * NM[q + 2] + b * NM[q + 5] + c * NM[q + 8],
      l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    let vx = cam.pos[0] - wx,
      vy = cam.pos[1] - wy,
      vz = cam.pos[2] - wz;
    const dist = Math.sqrt(vx * vx + vy * vy + vz * vz);
    vx /= dist;
    vy /= dist;
    vz /= dist;
    if (ar > 0) l = -l; // verso de uma superfície dupla
    nx *= l;
    ny *= l;
    nz *= l;
    let nv = nx * vx + ny * vy + nz * vz;
    if (nv < 0.02) nv = 0.02;
    let cr = m.cor[0],
      cg = m.cor[1],
      cb = m.cor[2],
      rug = m.rug;
    if (m.desenho) {
      const e = m.desenho(
        a * Q[q] + b * Q[q + 3] + c * Q[q + 6],
        a * Q[q + 1] + b * Q[q + 4] + c * Q[q + 7],
        a * Q[q + 2] + b * Q[q + 5] + c * Q[q + 8],
      );
      if (typeof e === 'number') {
        cr *= e;
        cg *= e;
        cb *= e;
      } else if (e) {
        cr = e[0];
        cg = e[1];
        cb = e[2];
      }
    } else if (nosQ[TO[t]].geo.cor) {
      const e = nosQ[TO[t]].geo.cor(
        a * Q[q] + b * Q[q + 3] + c * Q[q + 6],
        a * Q[q + 1] + b * Q[q + 4] + c * Q[q + 7],
        a * Q[q + 2] + b * Q[q + 5] + c * Q[q + 8],
      );
      cr *= e[0];
      cg *= e[1];
      cb *= e[2];
    }
    if (m.relevo) {
      // inclina a normal conforme a altura em volta do ponto
      const x = a * Q[q] + b * Q[q + 3] + c * Q[q + 6],
        y = a * Q[q + 1] + b * Q[q + 4] + c * Q[q + 7],
        z = a * Q[q + 2] + b * Q[q + 5] + c * Q[q + 8],
        E = 0.002,
        h0 = m.relevo(x, y, z),
        gx = (m.relevo(x + E, y, z) - h0) / E,
        gy = (m.relevo(x, y + E, z) - h0) / E,
        gz = (m.relevo(x, y, z + E) - h0) / E,
        M = nosQ[TO[t]]._M,
        e2 = M[0] * M[0] + M[4] * M[4] + M[8] * M[8] || 1,
        ux = (M[0] * gx + M[1] * gy + M[2] * gz) / Math.sqrt(e2),
        uy = (M[4] * gx + M[5] * gy + M[6] * gz) / Math.sqrt(e2),
        uz = (M[8] * gx + M[9] * gy + M[10] * gz) / Math.sqrt(e2),
        un = ux * nx + uy * ny + uz * nz;
      nx -= ux - un * nx;
      ny -= uy - un * ny;
      nz -= uz - un * nz;
      l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= l;
      ny *= l;
      nz *= l;
      nv = Math.max(0.02, nx * vx + ny * vy + nz * vz);
    }
    // luz principal e sombra
    const sol = luz.sol,
      ld = sol.dir;
    let nl = nx * ld[0] + ny * ld[1] + nz * ld[2],
      som = 0;
    if (nl > 0 && sol.forca > 0) {
      som = sol.forca;
      if (luz.foco) {
        const F = luz.foco,
          fx = wx - F.pos[0],
          fy = wy - F.pos[1],
          fz = wz - F.pos[2],
          fd = Math.sqrt(fx * fx + fy * fy + fz * fz) || 1,
          ca = (fx * F._d[0] + fy * F._d[1] + fz * F._d[2]) / fd,
          e = clamp((ca - F._c1) / (F._c0 - F._c1));
        som *= e * e * (3 - 2 * e);
      }
      if (som > 0.002) {
        const { lr, lu, ks, o } = SL,
          px0 = wx + nx * 0.012,
          py0 = wy + ny * 0.012,
          pz0 = wz + nz * 0.012,
          sx = o[0] + (px0 * lr[0] + py0 * lr[1] + pz0 * lr[2]) * ks,
          sy = o[1] - (px0 * lu[0] + py0 * lu[1] + pz0 * lu[2]) * ks,
          sd = o[2] + px0 * ld[0] + py0 * ld[1] + pz0 * ld[2] + 0.012;
        if (sx > 24 && sy > 24 && sx < NS - 24 && sy < NS - 24) {
          // distância até o que faz sombra → largura da penumbra
          let bl = 0,
            bn = 0;
          for (let k = 0; k < 10; k += 1) {
            const d = SH[((sy + DY[k] * 16) | 0) * NS + ((sx + DX[k] * 16) | 0)];
            if (d > sd) {
              bl += d - sd;
              bn++;
            }
          }
          if (bn) {
            const r = Math.min(22, 1.2 + (bl / bn) * sol.suave * ks),
              g = ((by & 63) << 6) | (bx & 63),
              co = GC[g] * r,
              si = GS[g] * r;
            let livre = 0;
            for (let k = 0; k < 10; k++) {
              const u = sx + DX[k] * co - DY[k] * si,
                v = sy + DX[k] * si + DY[k] * co;
              if (SH[(v | 0) * NS + (u | 0)] <= sd + r * 0.0022) livre++;
            }
            som *= livre / 10;
          }
        }
      }
    }
    // pele: perto da linha da sombra a luz atravessa e sai avermelhada
    let pr = 0,
      pg = 0,
      pb = 0;
    if (m.pele && sol.forca > 0) {
      const e = Math.exp(-((nl / 0.38) ** 2)) * 0.34 * m.pele * (nl > 0 ? som : sol.forca);
      pr = e * sol.cor[0];
      pg = e * 0.3 * sol.cor[1];
      pb = e * 0.17 * sol.cor[2];
    }
    if (nl < 0) nl = 0;
    const met = m.metal,
      h = ny * 0.5 + 0.5,
      ch = luz.chao,
      ce = luz.ceu,
      k0 = nl * som;
    let ir = (ch[0] + (ce[0] - ch[0]) * h) * ao + k0 * sol.cor[0] + pr,
      ig = (ch[1] + (ce[1] - ch[1]) * h) * ao + k0 * sol.cor[1] + pg,
      ib = (ch[2] + (ce[2] - ch[2]) * h) * ao + k0 * sol.cor[2] + pb;
    const br = 2 + 220 * (1 - rug) ** 3,
      pot = (0.25 + (1 - rug) * 2.2) * (1 - rug * 0.7);
    er = eg = eb = 0;
    const especular = (lx, ly, lz, f, col) => brilhoDe(lx + vx, ly + vy, lz + vz, nx, ny, nz, br, pot * f, col);
    if (k0 > 0) especular(ld[0], ld[1], ld[2], k0, sol.cor);
    for (let i = 0; i < PN.length; i++) {
      const p = PN[i];
      let dx = p.pos[0] - wx,
        dy = p.pos[1] - wy,
        dz = p.pos[2] - wz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > p.raio * p.raio) continue;
      const d = Math.sqrt(d2) || 1e-6;
      dx /= d;
      dy /= d;
      dz /= d;
      const at = (1 - d / p.raio) ** 2 * p.forca,
        n = Math.max(0, (nx * dx + ny * dy + nz * dz) * 0.8 + 0.2) * at;
      ir += n * p._c[0];
      ig += n * p._c[1];
      ib += n * p._c[2];
      if (n > 0) especular(dx, dy, dz, n, p._c);
    }
    const beira = 1 - nv;
    if (luz.contra) {
      const K = luz.contra,
        n = Math.max(0, nx * K.dir[0] + ny * K.dir[1] + nz * K.dir[2]) * beira * beira * K.forca * (0.35 + 0.65 * ao);
      ir += n * K._c[0];
      ig += n * K._c[1];
      ib += n * K._c[2];
      er += n * K._c[0] * 0.8;
      eg += n * K._c[1] * 0.8;
      eb += n * K._c[2] * 0.8;
    }
    if (m.veludo) {
      const n = 1 + m.veludo * 2.2 * beira * beira * beira;
      ir *= n;
      ig *= n;
      ib *= n;
    }
    // reflexo do estúdio: céu, chão e painéis de luz
    reflexo(2 * nv * nx - vx, 2 * nv * ny - vy, 2 * nv * nz - vz, rug);
    const rr = RF[0],
      rg = RF[1],
      rb = RF[2];
    const fz5 = (1 - nv) ** 5 * (1 - rug * 0.75),
      ro = ao * (0.4 + 0.6 * ao),
      fr = 0.04 + (cr - 0.04) * met,
      fg = 0.04 + (cg - 0.04) * met,
      fb = 0.04 + (cb - 0.04) * met,
      kd = 1 - met,
      F = 1 - fz5;
    let v0 = 0,
      v1 = 0,
      v2 = 0;
    if (m.verniz) {
      reflexo(2 * nv * nx - vx, 2 * nv * ny - vy, 2 * nv * nz - vz, 0.04);
      const e = m.verniz * (0.045 + 0.955 * beira ** 5) * ro;
      v0 = RF[0] * e;
      v1 = RF[1] * e;
      v2 = RF[2] * e;
      if (k0 > 0) {
        const [r0, g0, b0] = [er, eg, eb];
        er = eg = eb = 0;
        brilhoDe(ld[0] + vx, ld[1] + vy, ld[2] + vz, nx, ny, nz, 700, 1.6 * m.verniz * k0, sol.cor);
        v0 += er;
        v1 += eg;
        v2 += eb;
        er = r0;
        eg = g0;
        eb = b0;
      }
    }
    const lumi = m.brilho,
      Rr = cr * (ir * kd * 0.92 + lumi) + (rr * ro + er) * (fr * F + fz5) + v0,
      Rg = cg * (ig * kd * 0.92 + lumi) + (rg * ro + eg) * (fg * F + fz5) + v1,
      Rb = cb * (ib * kd * 0.92 + lumi) + (rb * ro + eb) * (fb * F + fz5) + v2,
      nf = clamp((dist - nevoa.de) / (nevoa.ate - nevoa.de)),
      ex = luz.exposicao * (1 - nf);
    O[0] = tela(Rr * ex + nevoa._c[0] * nf);
    O[1] = tela(Rg * ex + nevoa._c[1] * nf);
    O[2] = tela(Rb * ex + nevoa._c[2] * nf);
    O[3] = m.alfa < 1 ? clamp(m.alfa + (1 - m.alfa) * fz5 * 1.5 + (er + (rr > 1 ? (rr - 1) * 0.12 : 0)) * 0.5) : 1;
  }
  function pinta(vidro) {
    const A2 = A * A,
      off = [];
    for (let j = 0; j < A; j++) for (let i = 0; i < A; i++) off.push([i, j, j * BW + i]);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const b = y * A * BW + x * A,
          i = (y * W + x) * 4,
          t0 = IB[b];
        let borda = false,
          algum = t0 >= 0;
        if (A === 2 && t0 === IB[b + 1] && t0 === IB[b + BW] && t0 === IB[b + BW + 1]) {
          if (t0 < 0) continue;
        } else for (let k = 1; k < A2; k++) {
          const t = IB[b + off[k][2]];
          if (t >= 0) algum = true;
          if (t !== t0 && (t < 0 || t0 < 0 || TO[t] !== TO[t0] || mudou(t, t0))) borda = true;
        }
        if (!algum) continue;
        const ao = vidro ? 1 : AO[Math.min(AH - 1, y >> 1) * AW + Math.min(AW - 1, x >> 1)];
        let r = 0,
          g = 0,
          bl = 0,
          al = 0;
        if (!borda) {
          luzNo(t0, x * A + (A - 1) / 2, y * A + (A - 1) / 2, ao);
          r = O[0];
          g = O[1];
          bl = O[2];
          al = O[3];
        } else {
          for (const [ox, oy, o] of off) {
            const t = IB[b + o];
            if (t < 0) continue;
            luzNo(t, x * A + ox, y * A + oy, ao);
            r += O[0] * O[3];
            g += O[1] * O[3];
            bl += O[2] * O[3];
            al += O[3];
          }
          if (!al) continue;
          r /= al;
          g /= al;
          bl /= al;
          al /= A2;
        }
        if (vidro) {
          const a0 = px[i + 3] / 255,
            at = al + a0 * (1 - al);
          if (at <= 0) continue;
          px[i] = (r * al + px[i] * a0 * (1 - al)) / at;
          px[i + 1] = (g * al + px[i + 1] * a0 * (1 - al)) / at;
          px[i + 2] = (bl * al + px[i + 2] * a0 * (1 - al)) / at;
          px[i + 3] = at * 255;
        } else {
          px[i] = r;
          px[i + 1] = g;
          px[i + 2] = bl;
          px[i + 3] = al * 255;
        }
      }
  }
  /* dois triângulos do mesmo objeto com quina entre eles também contam como borda */
  const mudou = (a, b) => {
    a *= 9;
    b *= 9;
    return NM[a] * NM[b] + NM[a + 1] * NM[b + 1] + NM[a + 2] * NM[b + 2] < 0.8;
  };
  function render() {
    base();
    px.fill(0);
    nevoa._c = cor3(nevoa.cor);
    luz.sol.dir = nrm(luz.sol.dir);
    if (typeof luz.sol.cor === 'string') luz.sol.cor = cor3(luz.sol.cor);
    for (const k of ['ceu', 'chao']) luz[k] = cor3(luz[k]);
    if (luz.foco) {
      const F = luz.foco;
      F._d = nrm(sub(F.alvo, F.pos));
      F._c0 = Math.cos((F.angulo * (1 - (F.suave === undefined ? 0.35 : F.suave)) * Math.PI) / 180);
      F._c1 = Math.cos((F.angulo * Math.PI) / 180);
    }
    if (luz.contra) {
      luz.contra.dir = nrm(luz.contra.dir);
      luz.contra._c = cor3(luz.contra.cor || '#ffffff');
    }
    PN = luz.pontos.filter(p => p.forca > 0);
    PN.forEach(p => (p._c = cor3(p.cor)));
    estudio();
    const nos = [];
    coleta(cena, I, nos);
    triangulos(nos);
    sombras();
    varre(false);
    contato();
    pinta(false);
    if (mats.some(m => m.alfa < 1)) {
      const Z0 = ZB.slice();
      varre(true);
      for (let i = 0; i < ZB.length; i++) if (ZB[i] < Z0[i]) IB[i] = -1;
      pinta(true);
    }
    lente();
    return cv;
  }
  /* o que a câmera faz com a luz: fundo fora de foco (cam.foco) e clarão em volta do que brilha (luz.halo) */
  function lente() {
    const F = cam.foco;
    if (F) {
      // o que está longe vai para uma camada separada, é borrado e volta por baixo do que está em foco
      if (!L2) {
        L2 = createCanvas(W, H);
        LX = L2.getContext('2d');
        LI = LX.createImageData(W, H);
      }
      const q = LI.data;
      q.set(px);
      for (let y = 0, i = 0; y < H; y++)
        for (let x = 0; x < W; x++, i++) {
          if (!px[i * 4 + 3]) continue;
          const z = ZB[(y * BW + x) * A],
            u = z > 0 ? clamp((1 / z - F.de) / (F.ate - F.de)) : 0;
          if (u < 0.02) q[i * 4 + 3] = 0;
          px[i * 4 + 3] *= 1 - u;
        }
      LX.putImageData(LI, 0, 0);
      cx.putImageData(img, 0, 0);
      cx.save();
      cx.globalCompositeOperation = 'destination-over';
      cx.filter = `blur(${((F.borrao === undefined ? 14 : F.borrao) * W) / 1080}px)`;
      cx.drawImage(L2, 0, 0);
      cx.filter = 'none';
      cx.drawImage(L2, 0, 0); // fecha a beirada que o borrão deixa transparente
      cx.restore();
    } else cx.putImageData(img, 0, 0);
    if (luz.halo > 0) {
      const w = W >> 3,
        h = H >> 3;
      if (!H2) {
        H2 = createCanvas(w, h);
        HX = H2.getContext('2d', { willReadFrequently: true });
      }
      HX.clearRect(0, 0, w, h);
      HX.drawImage(cv, 0, 0, w, h);
      const m = HX.getImageData(0, 0, w, h),
        d = m.data;
      for (let i = 0; i < d.length; i += 4) d[i + 3] *= clamp((Math.max(d[i], d[i + 1], d[i + 2]) - 232) / 23);
      HX.putImageData(m, 0, 0);
      cx.save();
      cx.globalCompositeOperation = 'lighter';
      for (const [b, f] of [[0.012, 0.5], [0.04, 0.5]]) {
        cx.globalAlpha = clamp(luz.halo * f);
        cx.filter = `blur(${b * W}px)`;
        cx.drawImage(H2, 0, 0, W, H);
      }
      cx.restore();
    }
  }
  /* climas prontos: ajustam luz, reflexos e névoa e devolvem a cor de fundo sugerida */
  const CLIMAS = {
    estudio: { fundo: ['#e6dfd3', '#c9bfae'], ceu: '#dfe4ec', chao: '#a89f92', sol: 1.7, dir: [-0.5, 0.9, 0.55], painel: 1, ao: 0.8 },
    palco: { fundo: ['#0d0f16', '#050609'], ceu: '#2a3040', chao: '#101218', sol: 1.6, dir: [-0.35, 1, 0.35], painel: 0.35, ao: 0.9 },
    neon: { fundo: ['#141033', '#070512'], ceu: '#4a3fb0', chao: '#1a1038', sol: 0.6, dir: [0.4, 0.9, 0.4], painel: 0.8, ao: 0.7 },
  };
  const paineis0 = luz.paineis.map(p => p.forca);
  function ambiente(nome = 'estudio') {
    const q = CLIMAS[nome];
    if (!q) throw Error(`ambiente "${nome}" não existe: ${Object.keys(CLIMAS).join(', ')}`);
    luz.ceu = q.ceu;
    luz.chao = q.chao;
    luz.sol = { ...luz.sol, dir: q.dir, forca: q.sol };
    luz.paineis.forEach((p, i) => (p.forca = (paineis0[i] || 1) * q.painel));
    luz.ao = q.ao;
    luz.contra = null;
    luz.halo = 0;
    luz.foco = nome === 'palco' ? { pos: [-1.5, 6, 2.5], alvo: [0, 0.6, 0], angulo: 22, suave: 0.5 } : null;
    nevoa.cor = q.fundo[1];
    nevoa.de = nome === 'estudio' ? 1e6 : 8;
    nevoa.ate = nome === 'estudio' ? 2e6 : 18;
    return q.fundo;
  }
  /* deformar(geo, p => [x, y, z]): mesma malha com os vértices mudados, para corpo mole; as normais acompanham */
  const deformar = (g, fn) => ({ ...g, v: g.v.map(p => fn(p)), n: undefined, q: g.cor && (g.q || g.v), vivo: true });
  return {
    cena, cam, luz, nevoa, ambiente, deformar, G, No, mat, ruido, amassar, juntar, cor3, projetar, render,
    /* desenha a cena na tela 2D */
    desenhar: () => {
      S.ctx.save();
      S.ctx.setTransform(1, 0, 0, 1, 0, 0);
      S.ctx.drawImage(render(), 0, 0, S.W, S.H);
      S.ctx.restore();
    },
    get triangulos() {
      return nt;
    },
  };
}
module.exports = { criar3dLiso, G, normaisDe };
