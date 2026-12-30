/* Desenho 2D com volume: a mesma forma chapada ganha luz de cima, sombra própria e brilho. */
const { createCanvas, Path2D } = require('@napi-rs/canvas');
const { clamp, lerp, hash } = require('./util');

const curta = h => (h.length === 4 ? '#' + [...h.slice(1)].map(q => q + q).join('') : h),
  numeros = h => [1, 3, 5].map(i => parseInt(curta(h).slice(i, i + 2), 16)),
  hexa = a => '#' + a.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
/* tom(cor, k): k de -1 (escuro) a 1 (claro). A sombra guarda a cor em vez de sujar de cinza: amarelo escurece para laranja */
function tom(cor, k) {
  const c = numeros(cor),
    alvo = k > 0 ? [255, 252, 236] : [c[0] * 0.4, c[1] * 0.2, c[2] * 0.42 + 12];
  return hexa(c.map((v, i) => lerp(v, alvo[i], Math.abs(k))));
}
const funde = (a, b, u) => {
  const B = numeros(b);
  return hexa(numeros(a).map((v, i) => lerp(v, B[i], clamp(u))));
};
const pontos = (P, fechada) => {
  // curva suave pelos pontos, em Bézier: poucos pontos já dão uma silhueta limpa
  const n = P.length,
    g = i => (fechada ? P[(i + n) % n] : P[clamp(i, 0, n - 1)]);
  let d = `M${P[0][0]} ${P[0][1]}`;
  for (let i = 0; i < (fechada ? n : n - 1); i++) {
    const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    d += ` C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c[0]} ${c[1]}`;
  }
  return d + (fechada ? ' Z' : '');
};
/* fita que afina: contorno de uma linha com largura variável. larg: número, [começo, fim] ou lista */
function fita(P, larg) {
  const n = P.length,
    W = u => {
      if (typeof larg === 'number') return larg / 2;
      const x = u * (larg.length - 1),
        i = Math.min(larg.length - 2, Math.floor(x));
      return lerp(larg[i], larg[i + 1], x - i) / 2;
    },
    A = [],
    B = [];
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)],
      b = P[Math.min(n - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      w = W(i / (n - 1)),
      nx = (-(b[1] - a[1]) / l) * w,
      ny = ((b[0] - a[0]) / l) * w;
    A.push([P[i][0] + nx, P[i][1] + ny]);
    B.unshift([P[i][0] - nx, P[i][1] - ny]);
  }
  const f = W(1),
    c = W(0),
    fim = `A${f} ${f} 0 0 0 ${B[0][0]} ${B[0][1]}`,
    volta = `A${c} ${c} 0 0 0 ${A[0][0]} ${A[0][1]}`;
  return `${pontos(A)} ${fim} ${pontos(B).replace('M', 'L')} ${volta} Z`;
}
/* listras atravessadas numa fita: n polígonos espalhados pelo comprimento, para recortar pela própria fita */
function listras(P, larg, n) {
  const m = P.length - 1,
    W = (Array.isArray(larg) ? Math.max(...larg) : larg) * 0.8,
    em = u => {
      const i = Math.min(m - 1, Math.floor(u * m)),
        a = P[i],
        b = P[i + 1],
        k = u * m - i,
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), (-(b[1] - a[1]) / l) * W, ((b[0] - a[0]) / l) * W];
    };
  return Array.from({ length: n }, (_, i) => {
    const Q = [0.25, 0.42, 0.58, 0.75].map(k => em((i + k) / n)),
      A = Q.map(q => `${q[0] + q[2]} ${q[1] + q[3]}`),
      B = Q.map(q => `${q[0] - q[2]} ${q[1] - q[3]}`).reverse();
    return `M${[...A, ...B].join(' L')} Z`;
  }).join(' ');
}
const curva = (P, n = 8) => {
  const o = [];
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      o.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  o.push(P.at(-1));
  return o;
};
/* forma escrita de um jeito qualquer → caminho SVG. d, bola [rx, ry] ou [x, y, rx, ry], caixa [x, y, w, h, r], pontos, linha + larg */
function desenhoDe(p) {
  if (p.d) return p.d;
  if (p.bola) {
    const [x, y, a, b] = p.bola.length > 2 ? p.bola : [0, 0, ...p.bola],
      r = b === undefined ? a : b;
    return `M${x - a} ${y} A${a} ${r} 0 1 1 ${x + a} ${y} A${a} ${r} 0 1 1 ${x - a} ${y} Z`;
  }
  if (p.caixa) {
    const [x, y, w, h, q = 20] = p.caixa,
      r = Math.min(q, w / 2, h / 2);
    return `M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`;
  }
  if (p.pontos) return pontos(p.pontos, true);
  if (p.linha) return fita(curva(p.linha), p.larg || 12);
  return null;
}

/* pinta um caminho com volume. luz -1: a luz vem da direita (peça espelhada) */
function volume(g, d, cor, o = {}) {
  const P = d instanceof Path2D ? d : new Path2D(d),
    [x0, y0, x1, y1] = P.computeTightBounds(),
    w = x1 - x0,
    h = y1 - y0,
    { luz = 1, claro = 0.3, escuro = 0.26, brilho = 0.45, contorno = 0, corContorno = tom(cor, -0.55), recorte = 0.12 } = o;
  g.save();
  g.lineJoin = g.lineCap = 'round';
  if (contorno) {
    g.strokeStyle = corContorno;
    g.lineWidth = contorno * 2;
    g.stroke(P);
  }
  const L = luz > 0 ? [x0, x0 + w * 0.6] : [x1, x1 - w * 0.6],
    q = g.createLinearGradient(L[0], y0, L[1], y1);
  q.addColorStop(0, tom(cor, claro));
  q.addColorStop(0.45, cor);
  q.addColorStop(1, tom(cor, -escuro));
  g.fillStyle = q;
  g.fill(P);
  if (recorte || brilho) {
    g.clip(P);
    if (recorte) {
      // meia-lua de sombra do lado de baixo: é o que separa um adesivo de um botão
      const F = new Path2D(),
        e = Math.min(w, h) * 0.1;
      F.rect(x0 - w, y0 - h, w * 3, h * 3);
      F.addPath(P, { a: 1, b: 0, c: 0, d: 1, e: -e * 0.8 * luz, f: -e });
      g.fillStyle = tom(cor, -0.7);
      g.globalAlpha *= recorte;
      g.fill(F, 'evenodd');
      g.globalAlpha /= recorte;
    }
    if (brilho) {
      g.translate(luz > 0 ? x0 + w * 0.32 : x1 - w * 0.32, y0 + h * 0.2);
      g.rotate(-0.35 * luz);
      g.scale(Math.max(1, w * 0.3), Math.max(1, h * 0.17));
      const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      r.addColorStop(0, `rgba(255,255,255,${brilho})`);
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(-1, -1, 2, 2);
    }
  }
  g.restore();
}
/* sombra no chão: sem ela, tudo flutua */
function contato(g, x, y, larg, forca = 0.35, alt = larg * 0.16) {
  g.save();
  g.translate(x, y);
  g.scale(larg / 2, alt / 2);
  const r = g.createRadialGradient(0, 0, 0.1, 0, 0, 1);
  r.addColorStop(0, `rgba(16,8,34,${forca})`);
  r.addColorStop(1, 'rgba(16,8,34,0)');
  g.fillStyle = r;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
/* contorno de adesivo: fn desenha numa folha à parte; a silhueta engrossada em branco vai por baixo, com sombra.
   caixa: [x0, y0, x1, y1] onde o desenho cabe. Sem ela, usa o quadro inteiro e demora bem mais */
const folhas = [];
function adesivo(g, larg, fn, { cor = '#ffffff', sombra = 0.26, caixa } = {}) {
  const T = g.getTransform(),
    e = larg * Math.hypot(T.a, T.b),
    alfa = g.globalAlpha;
  let [x0, y0, x1, y1] = [0, 0, g.canvas.width, g.canvas.height];
  if (caixa) {
    const P = [[0, 1], [2, 1], [0, 3], [2, 3]].map(([i, j]) => [T.a * caixa[i] + T.c * caixa[j] + T.e, T.b * caixa[i] + T.d * caixa[j] + T.f]),
      m = e + 4;
    x0 = Math.max(x0, Math.floor(Math.min(...P.map(q => q[0])) - m));
    y0 = Math.max(y0, Math.floor(Math.min(...P.map(q => q[1])) - m));
    x1 = Math.min(x1, Math.ceil(Math.max(...P.map(q => q[0])) + m));
    y1 = Math.min(y1, Math.ceil(Math.max(...P.map(q => q[1])) + m));
  }
  const w = x1 - x0,
    h = y1 - y0;
  if (w < 1 || h < 1) return;
  // folhas um pouco maiores que o pedido, para servir a vários personagens sem criar outra
  if (!folhas.length || folhas[0].width < w || folhas[0].height < h) {
    const W = Math.max(w, folhas.length ? folhas[0].width : 0), H = Math.max(h, folhas.length ? folhas[0].height : 0);
    folhas[0] = createCanvas(W, H);
    folhas[1] = createCanvas(W, H);
  }
  const [folha, molde] = folhas,
    A = folha.getContext('2d'),
    B = molde.getContext('2d'),
    copia = (q, x, y) => q.drawImage(folha, 0, 0, w, h, x, y, w, h);
  A.reset();
  A.setTransform(T.a, T.b, T.c, T.d, T.e - x0, T.f - y0);
  fn(A);
  B.reset();
  if (larg) {
    const n = Math.max(12, Math.min(24, Math.round(e * 2.4)));
    for (let i = 0; i < n; i++) copia(B, Math.cos((i / n) * 6.2832) * e, Math.sin((i / n) * 6.2832) * e);
    if (e > 9) for (let i = 0; i < 10; i++) copia(B, Math.cos((i / 10) * 6.2832) * e * 0.5, Math.sin((i / 10) * 6.2832) * e * 0.5);
    B.globalCompositeOperation = 'source-in';
    B.fillStyle = cor;
    B.fillRect(0, 0, w, h);
    B.globalCompositeOperation = 'source-over';
  }
  copia(B, 0, 0);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = alfa;
  if (sombra) {
    g.shadowColor = `rgba(20,10,36,${sombra})`;
    g.shadowBlur = 20;
    g.shadowOffsetY = 12;
  }
  g.drawImage(molde, 0, 0, w, h, x0, y0, w, h);
  g.restore();
}
/* textura de papel por cima do quadro inteiro */
let papel;
function grao(g, forca = 0.06) {
  if (!papel) {
    papel = createCanvas(512, 512);
    const q = papel.getContext('2d'),
      m = q.createImageData(512, 512);
    for (let i = 0; i < 512 * 512; i++) {
      const v = 128 + (hash(i) - 0.5) * 150 + (hash((i >> 2) + 0.5) - 0.5) * 60;
      m.data.set([v, v, v, 255], i * 4);
    }
    q.putImageData(m, 0, 0);
  }
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = forca;
  g.globalCompositeOperation = 'overlay';
  for (let y = 0; y < g.canvas.height; y += 512) for (let x = 0; x < g.canvas.width; x += 512) g.drawImage(papel, x, y);
  g.restore();
}
module.exports = { numeros, tom, funde, volume, contato, adesivo, grao, desenhoDe, fita, listras, curva, pontos };
