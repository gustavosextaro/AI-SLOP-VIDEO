/* Corpo mole por simulação (XPBD, material neo-hookeano que conserva volume).
   A forma visível é envolvida por uma grade de cubinhos; cada cubinho vira cinco tetraedros elásticos.
   Os pontos da superfície andam presos à grade e são eles que tocam nos apoios e nas bolas.
   Nada aqui sorteia: a mesma entrada dá sempre a mesma saída. */

/* ---- distância até cada apoio: devolve d e deixa a direção para fora em N ---- */
const N = [0, 0, 0];
const poe = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; N[0] = x / l; N[1] = y / l; N[2] = z / l; return l; };
const DIST = {
  chao: (o, x, y, z) => { N[0] = 0; N[1] = 1; N[2] = 0; return y; },
  bola: (o, x, y, z) => poe(x, y, z) - o.r,
  /* cilindro em pé, com o tampo em y = 0 e a borda arredondada */
  cilindro: (o, x, y, z) => {
    const q = o.canto, R = Math.hypot(x, z) || 1e-9, h = o.h / 2, a = R - (o.r - q), b = Math.abs(y + h) - (h - q), s = y + h < 0 ? -1 : 1;
    if (a <= 0 && b <= 0) { if (a > b) { N[0] = x / R; N[1] = 0; N[2] = z / R; return a - q; } N[0] = 0; N[1] = s; N[2] = 0; return b - q; }
    const A = Math.max(a, 0), B = Math.max(b, 0), l = Math.hypot(A, B);
    N[0] = ((x / R) * A) / l; N[1] = (s * B) / l; N[2] = ((z / R) * A) / l;
    return l - q;
  },
  /* disco com furo no meio: r por fora, furo por dentro, tampo em y = 0 */
  vazado: (o, x, y, z) => {
    const q = o.canto, R = Math.hypot(x, z) || 1e-9, m = (o.r + o.furo) / 2, L = (o.r - o.furo) / 2, h = o.h / 2, sr = R < m ? -1 : 1, sy = y + h < 0 ? -1 : 1, a = Math.abs(R - m) - (L - q), b = Math.abs(y + h) - (h - q);
    if (a <= 0 && b <= 0) { if (a > b) { N[0] = (sr * x) / R; N[1] = 0; N[2] = (sr * z) / R; return a - q; } N[0] = 0; N[1] = sy; N[2] = 0; return b - q; }
    const A = Math.max(a, 0), B = Math.max(b, 0), l = Math.hypot(A, B);
    N[0] = (((sr * x) / R) * A) / l; N[1] = (sy * B) / l; N[2] = (((sr * z) / R) * A) / l;
    return l - q;
  },
  /* caixa centrada, de lados w, h, d */
  caixa: (o, x, y, z) => {
    const q = o.canto, a = Math.abs(x) - o.w / 2 + q, b = Math.abs(y) - o.h / 2 + q, c = Math.abs(z) - o.d / 2 + q, m = Math.max(a, b, c);
    if (m <= 0) { N[0] = m === a ? Math.sign(x) : 0; N[1] = m === b && m !== a ? Math.sign(y) : 0; N[2] = m === c && m !== a && m !== b ? Math.sign(z) : 0; return m - q; }
    return poe(Math.max(a, 0) * Math.sign(x), Math.max(b, 0) * Math.sign(y), Math.max(c, 0) * Math.sign(z)) - q;
  },
  /* barra redonda de a até b */
  barra: (o, x, y, z) => {
    const [ax, ay, az] = o.a, bx = o.b[0] - ax, by = o.b[1] - ay, bz = o.b[2] - az, u = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by + (z - az) * bz) / (bx * bx + by * by + bz * bz)));
    return poe(x - ax - bx * u, y - ay - by * u, z - az - bz * u) - o.r;
  },
  /* anel deitado: R até o meio do tubo, r do tubo */
  anel: (o, x, y, z) => { const q = Math.hypot(x, z) || 1e-9; return poe(x - (x / q) * o.R, y, z - (z / q) * o.R) - o.r; },
};

/* dentro da malha? conta quantas faces um raio cruza */
function criarDentro(partes) {
  const T = [];
  for (const g of partes) for (const f of g.f) T.push(f.map(i => g.v[i]));
  return (x, y, z) => {
    x += 1.13e-4; z += 0.71e-4;
    let n = 0;
    for (const [a, b, c] of T) {
      const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(d) < 1e-14) continue;
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
      if (u >= 0 && v >= 0 && u + v <= 1 && u * a[1] + v * b[1] + (1 - u - v) * c[1] > y) n++;
    }
    return n % 2 === 1;
  };
}

/* grade em volta das partes. res = cubinhos no lado maior */
function grade(partes, res) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const g of partes) for (const p of g.v) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
  const h = (Math.max(...hi.map((v, k) => v - lo[k])) * 1.001) / res, n = hi.map((v, k) => Math.max(1, Math.ceil((v - lo[k]) / h - 1e-6))), o = n.map((c, k) => (lo[k] + hi[k]) / 2 - (c * h) / 2);
  const cel = (i, j, k) => i + n[0] * (j + n[1] * k), usa = new Uint8Array(n[0] * n[1] * n[2]), dentro = criarDentro(partes), onde = p => p.map((v, k) => Math.max(0, Math.min(n[k] - 1, Math.floor((v - o[k]) / h))));
  for (const g of partes) for (const p of g.v) usa[cel(...onde(p))] = 1;
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) if (!usa[cel(i, j, k)] && dentro(o[0] + (i + 0.5) * h, o[1] + (j + 0.5) * h, o[2] + (k + 0.5) * h)) usa[cel(i, j, k)] = 1;
  const id = new Map(), X = [], ponto = (i, j, k) => { const c = i + (n[0] + 1) * (j + (n[1] + 1) * k); if (!id.has(c)) { id.set(c, X.length / 3); X.push(o[0] + i * h, o[1] + j * h, o[2] + k * h); } return id.get(c); };
  const tets = [], cantos = new Map();
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
    if (!usa[cel(i, j, k)]) continue;
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map(q => ponto(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2)));
    cantos.set(cel(i, j, k), c);
    for (const t of (i + j + k) % 2 ? [[1, 0, 5, 3], [2, 0, 3, 6], [4, 0, 6, 5], [7, 3, 5, 6], [0, 3, 6, 5]] : [[0, 1, 2, 4], [3, 1, 7, 2], [5, 1, 4, 7], [6, 2, 7, 4], [1, 2, 4, 7]]) tets.push(t.map(q => c[q]));
  }
  /* cada ponto visível: oito cantos e oito pesos */
  const prende = p => { const q = onde(p), c = cantos.get(cel(...q)), [a, b, d] = p.map((v, k) => (v - o[k]) / h - q[k]); return [c, [0, 1, 2, 3, 4, 5, 6, 7].map(m => (m & 1 ? a : 1 - a) * ((m >> 1) & 1 ? b : 1 - b) * (m >> 2 ? d : 1 - d))]; };
  return { X: Float64Array.from(X), tets, h, prende };
}

/* prepara um corpo: grade, amarração da superfície e pontos de contato espalhados */
function preparar(partes, res) {
  const g = grade(partes, res), total = partes.reduce((a, p) => a + p.v.length, 0), I = new Int32Array(total * 8), W = new Float32Array(total * 8), contato = [], visto = new Set();
  let n = 0;
  for (const p of partes) for (const v of p.v) {
    const [c, w] = g.prende(v), ch = v.map(x => Math.round(x / (g.h * 0.42))).join();
    I.set(c, n * 8); W.set(w, n * 8);
    if (!visto.has(ch)) { visto.add(ch); contato.push(n); }
    n++;
  }
  return { X: g.X, tets: g.tets, h: g.h, I, W, contato, pontos: g.X.length / 3 };
}
/* posição dos pontos visíveis a partir da grade */
function vestir(corpo, x, ini, v) {
  const { I, W } = corpo;
  for (let i = 0; i < v.length; i++) {
    const k = (ini + i) * 8, p = v[i];
    let a = 0, b = 0, c = 0;
    for (let q = 0; q < 8; q++) { const j = I[k + q] * 3, w = W[k + q]; a += x[j] * w; b += x[j + 1] * w; c += x[j + 2] * w; }
    p[0] = a; p[1] = b; p[2] = c;
  }
}

/* o cache do motor não olha este arquivo: a semente carrega a versão dele, e mudar a física refaz a conta */
const VERSAO = parseInt(require('crypto').createHash('sha1').update(require('fs').readFileSync(__filename)).digest('hex').slice(0, 7), 16);
/* rigidez de cisalhamento para cada nível de 0 a 1 */
const CURVA = [3000, 500, 70, 6, 0.12]; // 0, 25, 50, 75 e 100%: borracha dura, gelatina firme, pudim, creme, calda
const rigidez = m => { const q = Math.max(0, Math.min(3.9999, m * 4)), i = Math.floor(q); return CURVA[i] * Math.pow(CURVA[i + 1] / CURVA[i], q - i); };

/* simulacao(corpo, o) → definição para "simulacoes" */
function simulacao(corpo, o) {
  const { mole = 0.5, pos = [0, 1, 0], vira = 0, vel = [0, 0, 0], bolas = [], apoios = [], gravidade = 13, atrito = 0.5, grosso = 0.02, densidade = 1, passos = 20, em = 0, quica = 0.25 } = o,
    duro = mole <= 0, mu = o.rigidez || rigidez(mole), lam = Math.max(mu * 30, 1500), { tets, I, W, contato } = corpo, n = corpo.pontos, nt = tets.length, h3 = corpo.h ** 3;
  return {
    passo: 1 / (60 * passos), fps: 60, semente: VERSAO,
    inicio() {
      const x = new Float64Array(n * 3), v = new Float64Array(n * 3), m = new Float64Array(n), cv = Math.cos(vira), sv = Math.sin(vira);
      for (let i = 0; i < n; i++) { const a = corpo.X[i * 3], b = corpo.X[i * 3 + 1], c = corpo.X[i * 3 + 2]; x[i * 3] = pos[0] + a * cv + c * sv; x[i * 3 + 1] = pos[1] + b; x[i * 3 + 2] = pos[2] - a * sv + c * cv; for (let k = 0; k < 3; k++) v[i * 3 + k] = vel[k]; }
      const T = new Int32Array(nt * 4), B = new Float64Array(nt * 9), V = new Float64Array(nt);
      tets.forEach((t, i) => {
        T.set(t, i * 4);
        const [a, b, c, d] = t.map(q => [x[q * 3], x[q * 3 + 1], x[q * 3 + 2]]), M = [b, c, d].map(p => p.map((s, k) => s - a[k]));
        const [e, f, g] = M, det = e[0] * (f[1] * g[2] - f[2] * g[1]) - e[1] * (f[0] * g[2] - f[2] * g[0]) + e[2] * (f[0] * g[1] - f[1] * g[0]);
        /* inversa da matriz cujas colunas são e, f, g */
        const inv = [f[1] * g[2] - g[1] * f[2], g[0] * f[2] - f[0] * g[2], f[0] * g[1] - g[0] * f[1], g[1] * e[2] - e[1] * g[2], e[0] * g[2] - g[0] * e[2], g[0] * e[1] - e[0] * g[1], e[1] * f[2] - f[1] * e[2], f[0] * e[2] - e[0] * f[2], e[0] * f[1] - f[0] * e[1]];
        for (let q = 0; q < 9; q++) B[i * 9 + q] = inv[q] / det;
        V[i] = Math.abs(det) / 6;
        for (const q of t) m[q] += (V[i] * densidade) / 4;
      });
      const w = m.map(a => 1 / a), cm = [0, 0, 0]; let M = 0;
      for (let i = 0; i < n; i++) { M += m[i]; for (let k = 0; k < 3; k++) cm[k] += m[i] * x[i * 3 + k]; }
      const r = Float64Array.from(x, (q, i) => q - cm[i % 3] / M);
      return { x, v, p: x.slice(), m, w, T, B, V, M, r, q: [0, 0, 0, 1], bolas: bolas.map(b => ({ x: [...b.pos], p: [...b.pos], v: [...(b.vel || [0, 0, 0])], r: b.r, w: 1 / b.massa, em: b.em || 0, ar: 1 })), ar: 1 };
    },
    avancar(e, dt, { t, evento }) {
      const { x, v, p, m, w, T, B, V } = e, solto = t >= em;
      if (solto) for (let i = 0; i < n * 3; i++) { if (i % 3 === 1) v[i] -= gravidade * dt; p[i] = x[i]; x[i] += v[i] * dt; }
      for (const b of e.bolas) for (let k = 0; k < 3; k++) { b.p[k] = b.x[k]; if (t >= b.em) { if (k === 1) b.v[k] -= gravidade * dt; b.x[k] += b.v[k] * dt; } }

      /* ---- elasticidade ---- */
      if (!duro) {
        const aD = 1 / mu / (dt * dt), aV = 1 / lam / (dt * dt), folga = 1 + mu / lam;
        for (let i = 0; i < nt; i++) {
          const a = T[i * 4] * 3, b = T[i * 4 + 1] * 3, c = T[i * 4 + 2] * 3, d = T[i * 4 + 3] * 3, wa = w[a / 3], wb = w[b / 3], wc = w[c / 3], wd = w[d / 3], k = i * 9, B0 = B[k], B1 = B[k + 1], B2 = B[k + 2], B3 = B[k + 3], B4 = B[k + 4], B5 = B[k + 5], B6 = B[k + 6], B7 = B[k + 7], B8 = B[k + 8];
          for (let q = 0; q < 2; q++) {
            const ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[c] - x[a], vy = x[c + 1] - x[a + 1], vz = x[c + 2] - x[a + 2], tx = x[d] - x[a], ty = x[d + 1] - x[a + 1], tz = x[d + 2] - x[a + 2];
            /* F = [u v t] · B, guardada por colunas f, g, l */
            const f0 = ux * B0 + vx * B3 + tx * B6, f1 = uy * B0 + vy * B3 + ty * B6, f2 = uz * B0 + vz * B3 + tz * B6, g0 = ux * B1 + vx * B4 + tx * B7, g1 = uy * B1 + vy * B4 + ty * B7, g2 = uz * B1 + vz * B4 + tz * B7, l0 = ux * B2 + vx * B5 + tx * B8, l1 = uy * B2 + vy * B5 + ty * B8, l2 = uz * B2 + vz * B5 + tz * B8;
            let P0, P1, P2, Q0, Q1, Q2, R0, R1, R2, C, al;
            if (!q) { C = Math.sqrt(f0 * f0 + f1 * f1 + f2 * f2 + g0 * g0 + g1 * g1 + g2 * g2 + l0 * l0 + l1 * l1 + l2 * l2); const s = 1 / (C || 1); P0 = f0 * s; P1 = f1 * s; P2 = f2 * s; Q0 = g0 * s; Q1 = g1 * s; Q2 = g2 * s; R0 = l0 * s; R1 = l1 * s; R2 = l2 * s; al = aD / V[i]; }
            else { P0 = g1 * l2 - g2 * l1; P1 = g2 * l0 - g0 * l2; P2 = g0 * l1 - g1 * l0; Q0 = l1 * f2 - l2 * f1; Q1 = l2 * f0 - l0 * f2; Q2 = l0 * f1 - l1 * f0; R0 = f1 * g2 - f2 * g1; R1 = f2 * g0 - f0 * g2; R2 = f0 * g1 - f1 * g0; C = f0 * P0 + f1 * P1 + f2 * P2 - folga; al = aV / V[i]; }
            const b0 = P0 * B0 + Q0 * B1 + R0 * B2, b1 = P1 * B0 + Q1 * B1 + R1 * B2, b2 = P2 * B0 + Q2 * B1 + R2 * B2, c0 = P0 * B3 + Q0 * B4 + R0 * B5, c1 = P1 * B3 + Q1 * B4 + R1 * B5, c2 = P2 * B3 + Q2 * B4 + R2 * B5, d0 = P0 * B6 + Q0 * B7 + R0 * B8, d1 = P1 * B6 + Q1 * B7 + R1 * B8, d2 = P2 * B6 + Q2 * B7 + R2 * B8, a0 = -b0 - c0 - d0, a1 = -b1 - c1 - d1, a2 = -b2 - c2 - d2;
            const S = wa * (a0 * a0 + a1 * a1 + a2 * a2) + wb * (b0 * b0 + b1 * b1 + b2 * b2) + wc * (c0 * c0 + c1 * c1 + c2 * c2) + wd * (d0 * d0 + d1 * d1 + d2 * d2), s = -C / (S + al);
            x[a] += a0 * s * wa; x[a + 1] += a1 * s * wa; x[a + 2] += a2 * s * wa; x[b] += b0 * s * wb; x[b + 1] += b1 * s * wb; x[b + 2] += b2 * s * wb; x[c] += c0 * s * wc; x[c + 1] += c1 * s * wc; x[c + 2] += c2 * s * wc; x[d] += d0 * s * wd; x[d + 1] += d1 * s * wd; x[d + 2] += d2 * s * wd;
          }
        }
      }

      /* ---- contato dos pontos da superfície ---- */
      const bate = {};
      const empurra = (k, nx, ny, nz, s, W2, ax, ay, az, f) => {
        /* s: quanto falta para sair; ax..az: quanto o outro lado andou neste passo */
        const S = s / W2; let mx = nx * S, my = ny * S, mz = nz * S;
        let rx = -ax, ry = -ay, rz = -az;
        for (let q = 0; q < 8; q++) { const j = I[k + q] * 3, u = W[k + q]; rx += (x[j] - p[j]) * u; ry += (x[j + 1] - p[j + 1]) * u; rz += (x[j + 2] - p[j + 2]) * u; }
        const d = rx * nx + ry * ny + rz * nz; rx -= nx * d; ry -= ny * d; rz -= nz * d;
        const l = Math.hypot(rx, ry, rz), c = l > 1e-12 ? Math.min(1, (f * s) / l) / W2 : 0;
        mx -= rx * c; my -= ry * c; mz -= rz * c;
        for (let q = 0; q < 8; q++) { const j = I[k + q], u = W[k + q] * w[j]; x[j * 3] += mx * u; x[j * 3 + 1] += my * u; x[j * 3 + 2] += mz * u; }
        return [mx, my, mz];
      };
      if (solto) for (const ci of contato) {
        const k = ci * 8; let W1 = 0, X = 0, Y = 0, Z = 0;
        const le = () => { X = Y = Z = 0; for (let q = 0; q < 8; q++) { const j = I[k + q] * 3, u = W[k + q]; X += x[j] * u; Y += x[j + 1] * u; Z += x[j + 2] * u; } };
        for (let q = 0; q < 8; q++) W1 += W[k + q] ** 2 * w[I[k + q]];
        le();
        for (const a of apoios) {
          const s = a.lugar(t), d = DIST[a.tipo](a, X - s[0], Y - s[1], Z - s[2]);
          if (d >= 0) continue;
          const s0 = a.lugar(t - dt), F = N.slice();
          empurra(k, F[0], F[1], F[2], -d, W1, s[0] - s0[0], s[1] - s0[1], s[2] - s0[2], a.atrito === undefined ? atrito : a.atrito);
          bate.apoio = 1; le();
        }
        for (const b of e.bolas) {
          const dx = X - b.x[0], dy = Y - b.x[1], dz = Z - b.x[2], l2 = dx * dx + dy * dy + dz * dz;
          if (l2 >= b.r * b.r) continue;
          const l = Math.sqrt(l2) || 1e-9, M = empurra(k, dx / l, dy / l, dz / l, b.r - l, W1 + b.w, b.x[0] - b.p[0], b.x[1] - b.p[1], b.x[2] - b.p[2], o.atritoBola === undefined ? 0.2 : o.atritoBola);
          for (let q = 0; q < 3; q++) b.x[q] -= M[q] * b.w;
          b.toca = 1; le();
        }
      }
      /* ---- nível zero: corpo rígido, a grade inteira volta à forma ---- */
      if (duro && solto) {
        const c = [0, 0, 0], A = [0, 0, 0, 0, 0, 0, 0, 0, 0], r = e.r;
        for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k] += m[i] * x[i * 3 + k];
        for (let k = 0; k < 3; k++) c[k] /= e.M;
        for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) A[k * 3 + j] += m[i] * (x[i * 3 + k] - c[k]) * r[i * 3 + j];
        const q = e.q, R = () => { const [a, b, d, s] = q; return [1 - 2 * (b * b + d * d), 2 * (a * b - d * s), 2 * (a * d + b * s), 2 * (a * b + d * s), 1 - 2 * (a * a + d * d), 2 * (b * d - a * s), 2 * (a * d - b * s), 2 * (b * d + a * s), 1 - 2 * (a * a + b * b)]; };
        let Q = R();
        for (let it = 0; it < 6; it++) {
          let ox = 0, oy = 0, oz = 0, dd = 1e-9;
          for (let j = 0; j < 3; j++) { const a = Q[j], b = Q[3 + j], d = Q[6 + j], s = A[j], u = A[3 + j], z = A[6 + j]; ox += b * z - d * u; oy += d * s - a * z; oz += a * u - b * s; dd += a * s + b * u + d * z; }
          const k = 1 / Math.abs(dd), an = Math.hypot(ox, oy, oz) * k; if (an < 1e-10) break;
          const f = Math.sin(an / 2) / (an / k), hx = ox * f, hy = oy * f, hz = oz * f, hw = Math.cos(an / 2), [a, b, d, s] = q;
          q[0] = hw * a + hx * s + hy * d - hz * b; q[1] = hw * b - hx * d + hy * s + hz * a; q[2] = hw * d + hx * b - hy * a + hz * s; q[3] = hw * s - hx * a - hy * b - hz * d;
          const l = Math.hypot(...q); for (let j = 0; j < 4; j++) q[j] /= l; Q = R();
        }
        for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) x[i * 3 + k] = c[k] + Q[k * 3] * r[i * 3] + Q[k * 3 + 1] * r[i * 3 + 1] + Q[k * 3 + 2] * r[i * 3 + 2];
      }
      /* ---- bolas nos apoios e entre si ---- */
      for (const b of e.bolas) {
        if (t < b.em) continue;
        for (const a of apoios) {
          const s = a.lugar(t), d = DIST[a.tipo](a, b.x[0] - s[0], b.x[1] - s[1], b.x[2] - s[2]) - b.r;
          if (d >= 0) continue;
          const F = N.slice(), vn = b.v[0] * F[0] + b.v[1] * F[1] + b.v[2] * F[2];
          for (let k = 0; k < 3; k++) b.x[k] -= F[k] * d;
          if (vn < -1.5) evento('quique', { forca: -vn, x: b.x[0], y: b.x[1], z: b.x[2] });
          if (vn < -0.6) b.volta = [F, -vn * (a.quica === undefined ? quica : a.quica)];
          b.toca = Math.max(b.toca || 0, 2);
        }
        for (const c of e.bolas) if (c !== b && t >= c.em) {
          const d = b.x.map((q, k) => q - c.x[k]), l = Math.hypot(...d) || 1e-9, s = b.r + c.r - l;
          if (s > 0) for (let k = 0; k < 3; k++) { b.x[k] += (d[k] / l) * s * (b.w / (b.w + c.w)); c.x[k] -= (d[k] / l) * s * (c.w / (b.w + c.w)); }
        }
      }

      /* ---- velocidades, com a parte grossa do material ---- */
      const q = 1 / dt;
      let desce = 0;
      if (duro && solto) for (let i = 0; i < n; i++) desce += (m[i] * v[i * 3 + 1]) / e.M;
      if (solto) for (let i = 0; i < n * 3; i++) v[i] = (x[i] - p[i]) * q;
      /* corpo duro no apoio: quica pouco e não ganha energia de ter muitos pontos encostados */
      if (duro && bate.apoio) { let vy = 0; for (let i = 0; i < n; i++) vy += (m[i] * v[i * 3 + 1]) / e.M; const alvo = desce < -1 ? -desce * quica : 0; if (vy > alvo) for (let i = 0; i < n; i++) v[i * 3 + 1] = alvo + (v[i * 3 + 1] - vy) * 0.6; }
      if (!duro && grosso) for (let i = 0; i < nt; i++) { const a = T[i * 4] * 3, b = T[i * 4 + 1] * 3, c = T[i * 4 + 2] * 3, d = T[i * 4 + 3] * 3; for (let k = 0; k < 3; k++) { const s = (v[a + k] + v[b + k] + v[c + k] + v[d + k]) / 4; v[a + k] += (s - v[a + k]) * grosso; v[b + k] += (s - v[b + k]) * grosso; v[c + k] += (s - v[c + k]) * grosso; v[d + k] += (s - v[d + k]) * grosso; } }
      for (const b of e.bolas) {
        if (t < b.em) { b.toca = 0; continue; }
        const antes = [...b.v];
        for (let k = 0; k < 3; k++) b.v[k] = (b.x[k] - b.p[k]) * q;
        if (b.volta) { const [F, s] = b.volta, d = b.v[0] * F[0] + b.v[1] * F[1] + b.v[2] * F[2]; for (let k = 0; k < 3; k++) b.v[k] += F[k] * (s - d); b.volta = null; }
        else if (duro && b.toca === 1 && antes[1] < -0.8 && b.v[1] > antes[1] * 0.6) b.v[1] = -antes[1] * quica;
        if (b.toca) { if (b.ar > 0.12) evento('bola', { forca: Math.hypot(...antes), x: b.x[0], y: b.x[1], z: b.x[2], no: b.toca === 2 ? 'apoio' : 'corpo' }); b.ar = 0; b.toca = 0; } else b.ar += dt;
      }
      if (bate.apoio) { if (e.ar > 0.12) { let s = 0; for (let i = 0; i < n; i++) s += m[i] * Math.abs(v[i * 3 + 1]); evento('pouso', { forca: s / e.M }); } e.ar = 0; } else e.ar += dt;
    },
    foto: e => ({ x: Float32Array.from(e.x), b: Float32Array.from(e.bolas.flatMap(b => b.x)) }),
  };
}
module.exports = { preparar, vestir, simulacao, DIST, N };
