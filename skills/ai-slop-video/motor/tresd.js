/* 3D em software com cara de console dos anos 90: polígonos chapados, texturas pequenas, vértices que "grudam"
   na grade, sombra dura, névoa e dithering. Sem GPU e sem navegador: o resultado é idêntico em qualquer máquina.
   Desenha dentro de uma superfície de pixels (motor/pixel.js), então texto e efeitos 2D funcionam por cima.
   Eixos: x direita, y cima, z na direção da câmera. */
const { clamp, hash, h2 } = require('./util'),
  { K, BAY } = {
    K: require('./pixel').K,
    BAY: [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5),
  };
const rgb = h => {
  const c = K(h);
  return [c & 255, (c >> 8) & 255, (c >> 16) & 255];
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  nrm = a => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };

/* ---------- geometrias: {v:[[x,y,z]], f:[[a,b,c]], uv:[[u,v]] por vértice} ---------- */
function geo(v, f, uv) {
  return { v, f, uv: uv || v.map(p => [p[0] * 0.5 + 0.5 + p[2] * 0.3, p[1] * 0.5 + 0.5]) };
}
const quads = q =>
  q.flatMap(([a, b, c, d]) => [
    [a, b, c],
    [a, c, d],
  ]);
/* torno: gira o perfil [[raio,y],...] (de baixo para cima) em volta do eixo y. ini/arco permitem cortes. */
function torno(perfil, seg = 8, { ini = 0, arco = Math.PI * 2 } = {}) {
  const v = [],
    uv = [],
    f = [],
    n = perfil.length;
  for (let i = 0; i <= seg; i++) {
    const a = ini + (arco * i) / seg;
    perfil.forEach(([r, y], j) => {
      v.push([Math.sin(a) * r, y, Math.cos(a) * r]);
      uv.push([(i / seg) * 2, j / (n - 1)]);
    });
  }
  for (let i = 0; i < seg; i++)
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j,
        b = a + n;
      if (perfil[j][0] > 1e-6) f.push([a, b, b + 1]);
      if (perfil[j + 1][0] > 1e-6) f.push([a, b + 1, a + 1]);
    }
  return geo(v, f, uv);
}
const G = {
  caixa: () => {
    const v = [],
      uv = [],
      f = [];
    for (const [n, u, w] of [
      [
        [0, 0, 1],
        [1, 0, 0],
        [0, 1, 0],
      ],
      [
        [0, 0, -1],
        [-1, 0, 0],
        [0, 1, 0],
      ],
      [
        [1, 0, 0],
        [0, 0, -1],
        [0, 1, 0],
      ],
      [
        [-1, 0, 0],
        [0, 0, 1],
        [0, 1, 0],
      ],
      [
        [0, 1, 0],
        [1, 0, 0],
        [0, 0, -1],
      ],
      [
        [0, -1, 0],
        [1, 0, 0],
        [0, 0, 1],
      ],
    ]) {
      const k = v.length;
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        v.push([0, 1, 2].map(i => (n[i] + u[i] * a + w[i] * b) / 2));
        uv.push([(a + 1) / 2, (b + 1) / 2]);
      }
      f.push([k, k + 1, k + 2], [k, k + 2, k + 3]);
    }
    return geo(v, f, uv);
  },
  esfera: (seg = 8, an = 5) =>
    torno(
      [...Array(an + 1)].map((_, i) => {
        const a = -Math.PI / 2 + (Math.PI * i) / an;
        return [i === 0 || i === an ? 0 : Math.cos(a), Math.sin(a)];
      }),
      seg,
    ),
  ico: () => {
    const t = 1.618,
      L = Math.hypot(1, t),
      v = [
        [-1, t, 0],
        [1, t, 0],
        [-1, -t, 0],
        [1, -t, 0],
        [0, -1, t],
        [0, 1, t],
        [0, -1, -t],
        [0, 1, -t],
        [t, 0, -1],
        [t, 0, 1],
        [-t, 0, -1],
        [-t, 0, 1],
      ].map(p => p.map(x => x / L));
    return geo(v, [
      [0, 11, 5],
      [0, 5, 1],
      [0, 1, 7],
      [0, 7, 10],
      [0, 10, 11],
      [1, 5, 9],
      [5, 11, 4],
      [11, 10, 2],
      [10, 7, 6],
      [7, 1, 8],
      [3, 9, 4],
      [3, 4, 2],
      [3, 2, 6],
      [3, 6, 8],
      [3, 8, 9],
      [4, 9, 5],
      [2, 4, 11],
      [6, 2, 10],
      [8, 6, 7],
      [9, 8, 1],
    ]);
  },
  cilindro: (rt = 1, rb = 1, h = 1, seg = 8, aberto = false) =>
    torno([...(aberto ? [] : [[0, -h / 2]]), [rb, -h / 2], [rt, h / 2], ...(aberto ? [] : [[0, h / 2]])], seg),
  cone: (r = 1, h = 1, seg = 5) =>
    torno(
      [
        [0, -h / 2],
        [r, -h / 2],
        [0, h / 2],
      ],
      seg,
    ),
  anel: (R = 1, r = 0.2, seg = 12, lado = 4) => {
    const p = [];
    for (let i = 0; i <= lado; i++) {
      const a = (-Math.PI * 2 * i) / lado;
      p.push([R + Math.cos(a) * r, -Math.sin(a) * r]);
    }
    return torno(p, seg);
  },
  plano: (n = 1) => {
    const v = [],
      uv = [],
      f = [];
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        v.push([i / n - 0.5, 0, j / n - 0.5]);
        uv.push([i, j]);
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i;
        f.push([a, a + n + 1, a + n + 2], [a, a + n + 2, a + 1]);
      }
    return geo(v, f, uv);
  },
  /* chapa: polígono 2D [[x,y],...] em sentido anti-horário, com espessura */
  chapa: (p, e = 0.1) => {
    const n = p.length,
      v = [],
      f = [],
      tri = orelhas(p);
    for (const z of [e / 2, -e / 2]) for (const q of p) v.push([q[0], q[1], z]);
    tri.forEach(([a, b, c]) => f.push([a, b, c], [n + c, n + b, n + a]));
    if (e)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        f.push([i, n + i, n + j], [i, n + j, j]);
      }
    return geo(v, f);
  },
  torno,
};
function orelhas(p) {
  const id = p.map((_, i) => i),
    o = [];
  const ar = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let g = 0;
  while (id.length > 3 && g++ < 999) {
    let ok = false;
    for (let i = 0; i < id.length; i++) {
      const A = id[(i + id.length - 1) % id.length],
        B = id[i],
        C = id[(i + 1) % id.length],
        a = p[A],
        b = p[B],
        c = p[C];
      if (ar(a, b, c) <= 1e-9) continue;
      if (
        id.some(q => q !== A && q !== B && q !== C && ar(a, b, p[q]) >= 0 && ar(b, c, p[q]) >= 0 && ar(c, a, p[q]) >= 0)
      )
        continue;
      o.push([A, B, C]);
      id.splice(i, 1);
      ok = true;
      break;
    }
    if (!ok) break;
  }
  o.push([id[0], id[1], id[2]]);
  return o;
}
/* deforma cada vértice (determinístico) para pedras, pipocas, troncos... */
const amassar = (g, k = 0.2, semente = 1) => ({
  ...g,
  v: g.v.map(p => {
    const s = Math.round((p[0] * 7 + p[1] * 131 + p[2] * 977) * 100) / 100,
      a = 1 + (hash(s + semente) - 0.5) * 2 * k;
    return p.map(x => x * a);
  }),
});
const juntar = (...l) => {
  const v = [],
    f = [],
    uv = [];
  for (const [g, t] of l) {
    const k = v.length;
    v.push(...g.v.map(t || (x => x)));
    uv.push(...g.uv);
    f.push(...g.f.map(q => q.map(i => i + k)));
  }
  return geo(v, f, uv);
};

/* textura(cor, variação, desenho?) — 64×64, sempre "nearest" */
function textura(cor, varia = 12, desenho, semente = 3) {
  const c = rgb(cor),
    d = new Float32Array(64 * 64 * 3);
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const n = (h2((x >> 2) + semente * 31, y >> 1) - 0.5 + (h2(x + semente * 7, y) - 0.5) * 0.8) * varia * 2,
        e = desenho ? desenho(x, y) : null,
        q = e ? rgb(e) : c;
      for (let k = 0; k < 3; k++) d[(y * 64 + x) * 3 + k] = clamp(q[k] + n, 0, 255);
    }
  return d;
}
/* desenho pronto para textura(): células arredondadas (tecido, espuma, pedra, escamas) que repetem sem emenda */
const celulas = (borda, n = 5, larg = 1.3, s = 1) => {
  const p = 64 / n;
  return (x, y) => {
    let a = 1e9,
      b = 1e9;
    const gx = Math.floor(x / p),
      gy = Math.floor(y / p);
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const u = (((gx + i) % n) + n) % n,
          v = (((gy + j) % n) + n) % n,
          d = Math.hypot(x - (gx + i + 0.2 + 0.6 * h2(u + s, v)) * p, y - (gy + j + 0.2 + 0.6 * h2(u, v + s + 50)) * p);
        if (d < a) {
          b = a;
          a = d;
        } else if (d < b) b = d;
      }
    return (b - a) / 2 < larg ? borda : null;
  };
};
/* material: {cor, mapa, rep:[u,v], brilho:0..1 (luz própria), duplo, semNevoa, alfa:0..1 (retícula)} */
const mat = (cor, o = {}) => ({ cor: rgb(cor), rep: [1, 1], brilho: 0, alfa: 1, ...o });

/* ---------- nós ---------- */
class No {
  constructor(o = {}) {
    this.pos = o.pos || [0, 0, 0];
    this.rot = o.rot || [0, 0, 0];
    const e = o.esc === undefined ? 1 : o.esc;
    this.esc = Array.isArray(e) ? e : [e, e, e];
    this.filhos = [];
    this.visivel = true;
    this.geo = o.geo;
    this.mat = o.mat;
    this.sombra = o.sombra !== false;
  }
  add(...n) {
    this.filhos.push(...n);
    return n[0];
  }
  grupo(o) {
    return this.add(new No(o));
  }
  malha(geo, mat, pos = [0, 0, 0], esc = 1, rot = [0, 0, 0], o = {}) {
    return this.add(new No({ geo, mat, pos, esc, rot, ...o }));
  }
  escala(x, y = x, z = x) {
    this.esc = [x, y, z];
    return this;
  }
}
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
function matriz(n) {
  const [a, b, c] = n.rot,
    ca = Math.cos(a),
    sa = Math.sin(a),
    cb = Math.cos(b),
    sb = Math.sin(b),
    cc = Math.cos(c),
    sc = Math.sin(c),
    [x, y, z] = n.esc;
  /* Ry·Rx·Rz */ return [
    (cb * cc + sb * sa * sc) * x,
    (-cb * sc + sb * sa * cc) * y,
    sb * ca * z,
    n.pos[0],
    ca * sc * x,
    ca * cc * y,
    -sa * z,
    n.pos[1],
    (-sb * cc + cb * sa * sc) * x,
    (sb * sc + cb * sa * cc) * y,
    cb * ca * z,
    n.pos[2],
  ];
}
const mul = (A, B) => {
  const o = Array(12);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++)
      o[r * 4 + c] = A[r * 4] * B[c] + A[r * 4 + 1] * B[4 + c] + A[r * 4 + 2] * B[8 + c] + (c === 3 ? A[r * 4 + 3] : 0);
  return o;
};
const ap = (M, p) => [
  M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[3],
  M[4] * p[0] + M[5] * p[1] + M[6] * p[2] + M[7],
  M[8] * p[0] + M[9] * p[1] + M[10] * p[2] + M[11],
];

function criar3d(S) {
  const W = S.W,
    H = S.H,
    Z = new Float32Array(W * H),
    NS = 512,
    SH = new Float32Array(NS * NS),
    cena = new No();
  const cam = { pos: [0, 3, 10], alvo: [0, 1, 0], fov: 44, rola: 0, sx: W / 2, sy: H / 2 },
    luz = {
      ceu: rgb('#fff0d6').map(v => (v / 255) * 0.74),
      chao: rgb('#7d6a92').map(v => (v / 255) * 0.72),
      sol: rgb('#ffe0b0').map(v => (v / 255) * 0.62),
      dir: nrm([-0.5, 0.85, 0.5]),
      pontos: [],
      raio: 7,
      centro: [0, 1, 0],
    },
    nevoa = { cor: rgb('#d69b91'), de: 12, ate: 30 };
  const D3 = {
    cena,
    cam,
    luz,
    nevoa,
    G,
    No,
    mat,
    textura,
    celulas,
    amassar,
    juntar,
    rgb,
    triangulos: 0,
    grade: 1,
    dither: 9,
  };
  let V = null; // base da câmera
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
      k: H / 2 / Math.tan((cam.fov * Math.PI) / 360),
    };
  }
  const proj = p => {
    const d = sub(p, cam.pos),
      z = dot(d, V.f);
    return [cam.sx + (dot(d, V.r) / z) * V.k, cam.sy - (dot(d, V.u) / z) * V.k, z];
  };
  /* posição na tela de um ponto do mundo, ou de um ponto local de um nó já desenhado */
  D3.projetar = (p, no) => {
    base();
    const q = no && no._M ? ap(no._M, p) : p,
      r = proj(q);
    return [r[0], r[1]];
  };
  D3.mundo = (p, no) => ap(no._M || I, p);
  function coleta(n, M, out) {
    if (!n.visivel) return;
    n._M = mul(M, matriz(n));
    if (n.geo && n.mat.alfa > 0) out.push(n);
    for (const c of n.filhos) coleta(c, n._M, out);
  }
  D3.render = () => {
    base();
    Z.fill(1e9);
    SH.fill(-1e9);
    const L = [];
    coleta(cena, I, L);
    D3.triangulos = 0;
    const ld = luz.dir,
      lr = nrm(cross(ld, [0, 1, 0.01])),
      lu = cross(lr, ld),
      ks = NS / 2 / luz.raio,
      sh = p => {
        const d = sub(p, luz.centro);
        return [NS / 2 + dot(d, lr) * ks, NS / 2 - dot(d, lu) * ks, dot(d, ld)];
      };
    for (const n of L) {
      n._w = n.geo.v.map(p => ap(n._M, p));
      n._s = n._w.map(sh);
    }
    for (const n of L)
      if (n.sombra && n.mat.brilho < 0.9)
        for (const [a, b, c] of n.geo.f) {
          // mapa de sombra
          const p = n._s[a],
            q = n._s[b],
            r = n._s[c],
            ar = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
          if (Math.abs(ar) < 1e-6) continue;
          const x0 = Math.max(0, Math.floor(Math.min(p[0], q[0], r[0]))),
            x1 = Math.min(NS - 1, Math.max(p[0], q[0], r[0])),
            y0 = Math.max(0, Math.floor(Math.min(p[1], q[1], r[1]))),
            y1 = Math.min(NS - 1, Math.max(p[1], q[1], r[1]));
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) {
              const X = x + 0.5,
                Y = y + 0.5,
                w0 = ((q[0] - X) * (r[1] - Y) - (q[1] - Y) * (r[0] - X)) / ar,
                w1 = ((r[0] - X) * (p[1] - Y) - (r[1] - Y) * (p[0] - X)) / ar,
                w2 = 1 - w0 - w1;
              if (w0 < 0 || w1 < 0 || w2 < 0) continue;
              const d = w0 * p[2] + w1 * q[2] + w2 * r[2],
                i = y * NS + x;
              if (d > SH[i]) SH[i] = d;
            }
        }
    for (const n of L) tri(n);
  };
  const PERTO = 0.15;
  function tri(n) {
    const m = n.mat,
      w = n._w,
      s = n._s,
      uv = n.geo.uv,
      g = D3.grade,
      cv = w.map(p => {
        const d = sub(p, cam.pos);
        return [dot(d, V.r), dot(d, V.u), dot(d, V.f)];
      }),
      al = Math.round(m.alfa * 16) / 16 - 0.5;
    for (const F of n.geo.f) {
      let N = nrm(cross(sub(w[F[1]], w[F[0]]), sub(w[F[2]], w[F[0]])));
      const c0 = w[F[0]],
        frente = dot(N, sub(cam.pos, c0)) > 0;
      if (!frente) {
        if (!m.duplo) continue;
        N = N.map(x => -x);
      }
      D3.triangulos++;
      let P = F.map(i => ({ c: cv[i], uv: uv[i], s: s[i] }));
      if (P.every(p => p.c[2] < PERTO)) continue;
      if (P.some(p => p.c[2] < PERTO)) {
        const o = [];
        P.forEach((a, i) => {
          const b = P[(i + 1) % P.length],
            ia = a.c[2] >= PERTO,
            ib = b.c[2] >= PERTO;
          if (ia) o.push(a);
          if (ia !== ib) {
            const t = (PERTO - a.c[2]) / (b.c[2] - a.c[2]),
              l = (x, y) => x.map((v, j) => v + (y[j] - v) * t);
            o.push({ c: l(a.c, b.c), uv: l(a.uv, b.uv), s: l(a.s, b.s) });
          }
        });
        P = o;
      }
      const nl = Math.max(0, dot(N, ld())),
        hem = N[1] * 0.5 + 0.5,
        ce = [
          (w[F[0]][0] + w[F[1]][0] + w[F[2]][0]) / 3,
          (w[F[0]][1] + w[F[1]][1] + w[F[2]][1]) / 3,
          (w[F[0]][2] + w[F[1]][2] + w[F[2]][2]) / 3,
        ],
        am = [0, 1, 2].map(i => luz.chao[i] + (luz.ceu[i] - luz.chao[i]) * hem);
      for (const p of luz.pontos)
        if (p.forca > 0) {
          const d = sub(p.pos, ce),
            l = Math.hypot(...d),
            q = Math.max(0, (dot(N, d) / l) * 0.7 + 0.3) * p.forca * Math.max(0, 1 - l / p.raio) ** 2;
          for (let i = 0; i < 3; i++) am[i] += (p.cor[i] / 255) * q;
        }
      const so = luz.sol.map(v => v * nl);
      const pr = P.map(p => {
        const z = p.c[2];
        let x = cam.sx + (p.c[0] / z) * V.k,
          y = cam.sy - (p.c[1] / z) * V.k;
        if (g) {
          x = Math.round(x / g) * g;
          y = Math.round(y / g) * g;
        }
        return {
          x,
          y,
          i: 1 / z,
          u: (p.uv[0] * m.rep[0]) / z,
          v: (p.uv[1] * m.rep[1]) / z,
          s0: p.s[0] / z,
          s1: p.s[1] / z,
          s2: p.s[2] / z,
        };
      });
      for (let k = 1; k + 1 < pr.length; k++) pinta(pr[0], pr[k], pr[k + 1], m, am, so, nl > 0.02, al);
    }
  }
  const ld = () => luz.dir;
  function pinta(p, q, r, m, am, so, sol, al) {
    const ar = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
    if (Math.abs(ar) < 1e-6) return;
    const x0 = Math.max(S.X0, Math.floor(Math.min(p.x, q.x, r.x))),
      x1 = Math.min(S.X1 - 1, Math.max(p.x, q.x, r.x)),
      y0 = Math.max(S.Y0, Math.floor(Math.min(p.y, q.y, r.y))),
      y1 = Math.min(S.Y1 - 1, Math.max(p.y, q.y, r.y)),
      T = m.mapa,
      nv = nevoa,
      b = m.brilho,
      C = m.cor;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const X = x + 0.5,
          Y = y + 0.5,
          w0 = ((q.x - X) * (r.y - Y) - (q.y - Y) * (r.x - X)) / ar,
          w1 = ((r.x - X) * (p.y - Y) - (r.y - Y) * (p.x - X)) / ar,
          w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = 1 / (w0 * p.i + w1 * q.i + w2 * r.i),
          i = y * W + x;
        if (z >= Z[i]) continue;
        const by = BAY[(y & 3) * 4 + (x & 3)];
        if (al < 0.5 && by >= al) continue;
        Z[i] = z;
        let l = sol ? 1 : 0;
        if (sol) {
          const a = Math.floor((w0 * p.s0 + w1 * q.s0 + w2 * r.s0) * z),
            c = Math.floor((w0 * p.s1 + w1 * q.s1 + w2 * r.s1) * z),
            d = (w0 * p.s2 + w1 * q.s2 + w2 * r.s2) * z;
          if (a >= 0 && c >= 0 && a < NS && c < NS && SH[c * NS + a] > d + 0.05) l = 0;
        }
        let R = C[0],
          G_ = C[1],
          B = C[2];
        if (T) {
          const u = Math.floor((w0 * p.u + w1 * q.u + w2 * r.u) * z * 64) & 63,
            v = 63 - (Math.floor((w0 * p.v + w1 * q.v + w2 * r.v) * z * 64) & 63),
            t = (v * 64 + u) * 3;
          R *= T[t] / 255;
          G_ *= T[t + 1] / 255;
          B *= T[t + 2] / 255;
        }
        const f = m.semNevoa ? 0 : clamp((z - nv.de) / (nv.ate - nv.de)),
          n = by * D3.dither,
          e = (c, k) => {
            c *= b + (1 - b) * (am[k] + so[k] * l);
            c += (nv.cor[k] - c) * f + n;
            return c < 0 ? 0 : c > 255 ? 255 : (c >> 2) << 2;
          };
        S.buf[y * S.BW + x] = (0xff000000 | (e(B, 2) << 16) | (e(G_, 1) << 8) | e(R, 0)) >>> 0;
      }
  }
  return D3;
}
module.exports = { criar3d, G, No, geo, torno, orelhas, amassar, juntar, matriz, mul, ap, sub, cross, dot, nrm, rgb };
