/* Formas orgânicas para o 3D liso: várias peças simples que se fundem numa pele só, sem emenda.
   Cada peça é uma função de distância; a superfície comum a todas vira uma malha com normais exatas.
   É o que dá bochecha, focinho, ombro e barriga: coisas que esfera e cilindro encostados não dão.
   Peças (medidas na unidade da cena):
     { bola: [x, y, z], r }                       r é número ou [rx, ry, rz]
     { de: [x, y, z], ate: [x, y, z], r }         cápsula; r é número ou [raio no começo, raio no fim]
     { caixa: [x, y, z], lados: [w, h, d], r }    caixa de cantos redondos
     { rosca: [x, y, z], R, r }                   anel deitado
   Em qualquer peça: gira [rx, ry, rz], cor, une (maciez da fusão), espelha (repete em -x),
     tira (cava em vez de somar) e pinta (não muda a forma, só a cor de dentro dela; borda = maciez da tinta). */
const { clamp } = require('./util');
const FORMAS = ['bola', 'de', 'caixa', 'rosca'];

/* peça → { d(x, y, z), min, max, ... } */
function preparar(p, une, cor3) {
  const tipo = FORMAS.find(f => p[f]);
  if (!tipo) throw Error(`peça de organico sem forma: use ${FORMAS.join(', ')}`);
  const c = tipo === 'de' ? [0, 0, 0] : p[tipo],
    R = p.gira && rotacao(p.gira);
  let d, meio;
  if (tipo === 'bola') {
    const [a, b, e] = Array.isArray(p.r) ? p.r : [p.r, p.r, p.r];
    meio = [a, b, e];
    d =
      a === b && b === e
        ? (x, y, z) => Math.sqrt(x * x + y * y + z * z) - a
        : (x, y, z) => {
            const u = x / a,
              v = y / b,
              w = z / e,
              k0 = Math.sqrt(u * u + v * v + w * w),
              k1 = Math.sqrt((u / a) ** 2 + (v / b) ** 2 + (w / e) ** 2);
            return k1 < 1e-9 ? -Math.min(a, b, e) : (k0 * (k0 - 1)) / k1;
          };
  } else if (tipo === 'de') {
    const [r0, r1] = Array.isArray(p.r) ? p.r : [p.r, p.r],
      A = p.de,
      bx = p.ate[0] - A[0],
      by = p.ate[1] - A[1],
      bz = p.ate[2] - A[2],
      l2 = bx * bx + by * by + bz * bz || 1e-9,
      rr = r0 - r1,
      a2 = Math.max(1e-9, l2 - rr * rr),
      il = 1 / l2;
    d = (x, y, z) => {
      const px = x - A[0],
        py = y - A[1],
        pz = z - A[2],
        yy = px * bx + py * by + pz * bz,
        zz = yy - l2,
        qx = px * l2 - bx * yy,
        qy = py * l2 - by * yy,
        qz = pz * l2 - bz * yy,
        x2 = qx * qx + qy * qy + qz * qz,
        y2 = yy * yy * l2,
        z2 = zz * zz * l2,
        k = Math.sign(rr) * rr * rr * x2;
      if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il - r1;
      if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il - r0;
      return (Math.sqrt(x2 * a2 * il) + yy * rr) * il - r0;
    };
    const m = Math.max(r0, r1);
    const o = { d, min: [0, 1, 2].map(i => Math.min(A[i], p.ate[i]) - m), max: [0, 1, 2].map(i => Math.max(A[i], p.ate[i]) + m) };
    return fecha(o);
  } else if (tipo === 'caixa') {
    const r = p.r === undefined ? 0.05 : p.r,
      [hx, hy, hz] = p.lados.map(v => v / 2 - r);
    meio = p.lados.map(v => v / 2);
    d = (x, y, z) => {
      const a = Math.abs(x) - hx,
        b = Math.abs(y) - hy,
        e = Math.abs(z) - hz,
        f = Math.max(a, 0),
        g = Math.max(b, 0),
        h = Math.max(e, 0);
      return Math.sqrt(f * f + g * g + h * h) + Math.min(Math.max(a, b, e), 0) - r;
    };
  } else {
    meio = [p.R + p.r, p.r, p.R + p.r];
    d = (x, y, z) => Math.hypot(Math.sqrt(x * x + z * z) - p.R, y) - p.r;
  }
  const raio = R ? Math.hypot(...meio) : 0,
    local = d;
  d = R
    ? (x, y, z) => {
        x -= c[0];
        y -= c[1];
        z -= c[2];
        return local(R[0] * x + R[3] * y + R[6] * z, R[1] * x + R[4] * y + R[7] * z, R[2] * x + R[5] * y + R[8] * z);
      }
    : (x, y, z) => local(x - c[0], y - c[1], z - c[2]);
  return fecha({ d, min: c.map((v, i) => v - (R ? raio : meio[i])), max: c.map((v, i) => v + (R ? raio : meio[i])) });

  function fecha(o) {
    return { ...o, tira: !!p.tira, pinta: !!p.pinta, borda: p.borda === undefined ? 0.01 : p.borda, k: p.une === undefined ? une : p.une, cor: p.cor === undefined ? null : cor3(p.cor) };
  }
}
/* mesma ordem de giro dos nós: z, depois x, depois y */
function rotacao([a, b, c]) {
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  return [cb * cc + sb * sa * sc, -cb * sc + sb * sa * cc, sb * ca, ca * sc, ca * cc, -sa, -sb * cc + cb * sa * sc, sb * sc + cb * sa * cc, cb * ca];
}
const espelho = p => {
  const q = { ...p, espelha: false };
  for (const f of ['bola', 'de', 'ate', 'caixa', 'rosca']) if (q[f]) q[f] = [-q[f][0], q[f][1], q[f][2]];
  if (q.gira) q.gira = [q.gira[0], -q.gira[1], -q.gira[2]];
  return q;
};

/* junta as peças num campo só: { d(x, y, z), cor(x, y, z), min, max } */
function campo(partes, { une = 0.08, cor3 = c => c } = {}) {
  const T = partes.flatMap(p => (p.espelha ? [p, espelho(p)] : [p])).map(p => preparar(p, une, cor3)),
    soma = T.filter(p => !p.tira && !p.pinta),
    tira = T.filter(p => p.tira),
    tinta = T.filter(p => p.pinta),
    n = soma.length;
  if (!n) throw Error('organico precisa de pelo menos uma peça que some');
  const d = (x, y, z) => {
    let v = soma[0].d(x, y, z);
    for (let i = 1; i < n; i++) {
      const q = soma[i],
        w = q.d(x, y, z),
        h = Math.max(q.k - Math.abs(v - w), 0) / (q.k || 1);
      v = Math.min(v, w) - h * h * q.k * 0.25;
    }
    for (const q of tira) {
      const w = -q.d(x, y, z),
        h = Math.max(q.k - Math.abs(v - w), 0) / (q.k || 1);
      v = Math.max(v, w) + h * h * q.k * 0.25;
    }
    return v;
  };
  const O = [1, 1, 1],
    cor = !T.some(p => p.cor)
      ? null
      : (x, y, z) => {
          let s = 0,
            m = 1e9,
            r = 0,
            g = 0,
            b = 0;
          const D = CD;
          for (let i = 0; i < n; i++) if ((D[i] = soma[i].d(x, y, z)) < m) m = D[i];
          for (let i = 0; i < n; i++) {
            const c = soma[i].cor || O,
              w = Math.exp(-(D[i] - m) / Math.max(0.004, soma[i].k * 0.16));
            s += w;
            r += c[0] * w;
            g += c[1] * w;
            b += c[2] * w;
          }
          r /= s;
          g /= s;
          b /= s;
          for (const q of tinta) {
            const u = clamp(0.5 - q.d(x, y, z) / (2 * q.borda));
            if (u <= 0) continue;
            r += (q.cor[0] - r) * u;
            g += (q.cor[1] - g) * u;
            b += (q.cor[2] - b) * u;
          }
          return [r, g, b];
        },
    CD = new Float64Array(n);
  return { d, cor, min: [0, 1, 2].map(i => Math.min(...soma.map(p => p.min[i] - p.k * 0.25))), max: [0, 1, 2].map(i => Math.max(...soma.map(p => p.max[i] + p.k * 0.25))) };
}

/* direção para fora da superfície */
function subida(d, x, y, z, e, o) {
  const a = d(x + e, y - e, z - e),
    b = d(x - e, y - e, z + e),
    c = d(x - e, y + e, z - e),
    f = d(x + e, y + e, z + e);
  o[0] = (a - b - c + f) / (4 * e);
  o[1] = (-a - b + c + f) / (4 * e);
  o[2] = (-a + b - c + f) / (4 * e);
  return o;
}

/* campo → malha { v, f, uv, n, cor }. "passo" é o tamanho do quadradinho da grade */
function malhar(C, passo) {
  const { d } = C,
    m = C.min.map(v => v - passo * 1.5),
    N = C.max.map((v, i) => Math.ceil((v + passo * 1.5 - m[i]) / passo) + 1),
    [nx, ny, nz] = N;
  if (nx * ny * nz > 6e6) throw Error(`organico com passo ${passo} fica pesado demais (${nx} × ${ny} × ${nz}): aumente "passo"`);
  const V = new Float32Array(nx * ny * nz).fill(1),
    B = 4,
    folga = passo * B * 1.75;
  // longe da superfície ninguém é calculado: um teste no meio de cada bloco decide
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i < nx; i += B) {
        const c = d(m[0] + (i + 1.5) * passo, m[1] + (j + 1.5) * passo, m[2] + (k + 1.5) * passo),
          longe = Math.abs(c) > folga * 1.6;
        for (let q = k; q < Math.min(nz, k + B); q++)
          for (let p = j; p < Math.min(ny, j + B); p++)
            for (let o = i, a = (q * ny + p) * nx + i; o < Math.min(nx, i + B); o++, a++) V[a] = longe ? c : d(m[0] + o * passo, m[1] + p * passo, m[2] + q * passo);
      }
  const id = new Int32Array(nx * ny * nz).fill(-1),
    v = [],
    n = [],
    f = [],
    g = [0, 0, 0],
    canto = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1],
    LADOS = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k + 1 < nz; k++)
    for (let j = 0; j + 1 < ny; j++)
      for (let i = 0; i + 1 < nx; i++) {
        const a = (k * ny + j) * nx + i;
        let mk = 0;
        for (let q = 0; q < 8; q++) if (V[a + canto[q]] < 0) mk |= 1 << q;
        if (!mk || mk === 255) continue;
        let x = 0,
          y = 0,
          z = 0,
          s = 0;
        for (const [p, q] of LADOS) {
          if (!!(mk & (1 << p)) === !!(mk & (1 << q))) continue;
          const vp = V[a + canto[p]],
            t = vp / (vp - V[a + canto[q]]);
          x += (p & 1) + ((q & 1) - (p & 1)) * t;
          y += ((p >> 1) & 1) + (((q >> 1) & 1) - ((p >> 1) & 1)) * t;
          z += (p >> 2) + ((q >> 2) - (p >> 2)) * t;
          s++;
        }
        x = m[0] + (i + x / s) * passo;
        y = m[1] + (j + y / s) * passo;
        z = m[2] + (k + z / s) * passo;
        // puxa o ponto para cima da superfície de verdade
        for (let q = 0; q < 2; q++) {
          const e = d(x, y, z);
          subida(d, x, y, z, passo * 0.1, g);
          const l = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] || 1,
            h = clamp(e / l, -passo * 0.6, passo * 0.6);
          x -= g[0] * h;
          y -= g[1] * h;
          z -= g[2] * h;
        }
        subida(d, x, y, z, passo * 0.12, g);
        const l = Math.hypot(...g) || 1;
        id[a] = v.push([x, y, z]) - 1;
        n.push([g[0] / l, g[1] / l, g[2] / l]);
      }
  // uma face por aresta da grade que cruza a superfície
  for (const [p, q, r] of [[1, nx, nx * ny], [nx, nx * ny, 1], [nx * ny, 1, nx]])
    for (let a = q + r; a + p < V.length; a++) {
      if (V[a] < 0 === V[a + p] < 0) continue;
      const A = id[a - q - r],
        b = id[a - r],
        c = id[a],
        e = id[a - q];
      if (A < 0 || b < 0 || c < 0 || e < 0) continue;
      V[a] < 0 ? f.push([A, b, c], [A, c, e]) : f.push([A, c, b], [A, e, c]);
    }
  return { v, f, n, uv: v.map(() => [0, 0]), cor: C.cor, d };
}
module.exports = { campo, malhar, rotacao };
