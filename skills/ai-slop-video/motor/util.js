/* Funções matemáticas pequenas usadas por todo o motor. */
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = x => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
const lin = (t, a, b) => clamp((t - a) / (b - a || 1e-9));
const ramp = (t, a, b) => ease(lin(t, a, b));
const win = (t, a, b, f = 0.3) => Math.min(ramp(t, a, a + f), 1 - ramp(t, b - f, b));
/* back: chega, passa um pouco do ponto e volta (bom para objetos que "pulam" na tela) */
const back = x => {
  x = clamp(x);
  const c = 1.9;
  return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
};
/* ruído determinístico: mesma entrada, mesma saída. NUNCA use Math.random() em cena. */
const hash = n => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const h2 = (x, y) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/* kf: quadros-chave [[t, a, b, ...], ...] com suavização; devolve [a, b, ...] */
function kf(t, k) {
  if (t <= k[0][0]) return k[0].slice(1);
  for (let i = 0; i + 1 < k.length; i++)
    if (t < k[i + 1][0]) {
      const u = ease((t - k[i][0]) / (k[i + 1][0] - k[i][0]));
      return k[i].slice(1).map((v, j) => lerp(v, k[i + 1][j + 1], u));
    }
  return k.at(-1).slice(1);
}
/* smooth: curva suave (Catmull-Rom) passando pelos pontos */
function smooth(p, n = 6) {
  const o = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[Math.max(0, i - 1)],
      b = p[i],
      c = p[i + 1],
      d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n,
        t2 = t * t,
        t3 = t2 * t,
        f = j =>
          0.5 *
          (2 * b[j] +
            (c[j] - a[j]) * t +
            (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 +
            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
      o.push([f(0), f(1)]);
    }
  }
  o.push(p.at(-1));
  return o;
}
/* nota: número inteiro → frequência em Hz numa escala que nunca desafina (pentatônica). Para efeitos em sequência. */
const nota = (n, base = 262) => {
  const e = [0, 2, 4, 7, 9],
    q = Math.round(n);
  return base * 2 ** (Math.floor(q / 5) + e[((q % 5) + 5) % 5] / 12);
};
const normalizar = s =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
module.exports = { clamp, lerp, ease, lin, ramp, win, back, hash, h2, kf, smooth, nota, normalizar };
