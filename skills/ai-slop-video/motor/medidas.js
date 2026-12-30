/* Medidas contra vídeo genérico, tiradas do MP4 pronto. Não dizem se é bonito: apontam onde olhar com desconfiança.
   chapado   parte do quadro sem nenhum detalhe (céu liso, fundo de uma cor só)
   movimento quanto a imagem muda de um instante ao outro
   detalhe   parte do quadro com desenho miúdo (textura, objeto, letra); cena rica passa de metade
   parada    maior trecho com praticamente a mesma composição */
const { spawnSync } = require('child_process'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const W = 54, H = 96, FPS = 5, CX = 9, CY = 16, LADO = 6;
const mediana = a => [...a].sort((x, y) => x - y)[a.length >> 1] || 0;
/* abre o MP4 uma vez e tira dele todas as versões pequenas que as medidas usam. fechar() apaga os temporários */
function abrirVideo(mp4, quais = Object.keys(LEITURAS)) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'medir-')), f = k => path.join(d, k),
    r = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-threads', String(Math.max(2, Math.floor(os.cpus().length / 2))), '-i', mp4, '-filter_complex',
      `[0:v]split=${quais.length}${quais.map(k => `[${k}0]`).join('')};` + quais.map(k => { const [fps, w, h] = LEITURAS[k]; return `[${k}0]fps=${fps},scale=${w}:${h}:flags=area[${k}]`; }).join(';'),
      ...quais.flatMap(k => ['-map', `[${k}]`, '-f', 'rawvideo', '-pix_fmt', LEITURAS[k][3], f(k)])], { encoding: 'utf8' });
  const fechar = () => fs.rmSync(d, { recursive: true, force: true });
  if (r.error || r.status) { fechar(); throw Error('não consegui ler o vídeo para medir: ' + (r.error ? r.error.code : r.stderr)); }
  const o = { fechar };
  for (const k of quais) {
    const [fps, w, h, fmt] = LEITURAS[k], T = w * h * (fmt === 'gray' ? 1 : 3), n = Math.floor(fs.statSync(f(k)).size / T), a = fs.openSync(f(k), 'r');
    o[k] = { fps, w, h, n, quadro(i) { const b = Buffer.allocUnsafe(T); fs.readSync(a, b, 0, T, i * T); return b; } };
    const antes = o.fechar;
    o.fechar = () => { fs.closeSync(a); antes(); };
  }
  return o;
}
const LEITURAS = { geral: [FPS, W, H, 'rgb24'], miudo: [1, 180, 320, 'gray'], parado: [10, W, H, 'rgb24'], plano: [4, 108, 192, 'gray'], cor: [4, 270, 480, 'rgb24'], fundo: [1, 135, 240, 'rgb24'] };

function medidas({ geral }) {
  const T = W * H * 3, n = geral.n, chapado = [], mov = [], runs = [];
  let ant = null, base = null, ini = 0;
  for (let f = 0; f < n; f++) {
    const q = geral.quadro(f), sig = new Float32Array(CX * CY * 3);
    let lisas = 0;
    for (let cy = 0; cy < CY; cy++) for (let cx = 0; cx < CX; cx++) {
      let v = 0;
      for (let k = 0; k < 3; k++) {
        let s = 0, s2 = 0;
        for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) {
          const p = q[((cy * LADO + y) * W + cx * LADO + x) * 3 + k];
          s += p; s2 += p * p;
        }
        const m = s / 36;
        v += Math.max(0, s2 / 36 - m * m);
        sig[(cy * CX + cx) * 3 + k] = m;
      }
      if (Math.sqrt(v / 3) < 2.2) lisas++;
    }
    chapado.push(lisas / (CX * CY));
    if (ant) {
      let d = 0;
      for (let i = 0; i < T; i += 1) d += Math.abs(q[i] - ant[i]);
      mov.push(d / T);
    }
    ant = q;
    const dist = base && sig.reduce((s, x, i) => s + Math.abs(x - base[i]), 0) / sig.length;
    if (!base || dist > 11) {
      if (base) runs.push([ini, f / FPS]);
      base = sig;
      ini = f / FPS;
    }
  }
  runs.push([ini, n / FPS]);
  const maior = runs.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a)), D = n / FPS;
  return { chapado: +mediana(chapado).toFixed(2), movimento: +mediana(mov).toFixed(2), parada: maior.map(x => +x.toFixed(1)), composicoes: runs.length, porMinuto: +((runs.length / D) * 60).toFixed(1), quietos: +(mov.filter(m => m < 0.35).length / Math.max(1, mov.length)).toFixed(2) };
}
function detalhe({ miudo }) {
  const L = miudo.w, A = miudo.h, o = [];
  for (let k = 0; k < miudo.n; k++) {
    const q = miudo.quadro(k);
    let c = 0, t = 0;
    for (let y = 0; y + 10 <= A; y += 10) for (let x = 0; x + 10 <= L; x += 10, t++) {
      let e = 0;
      for (let j = 1; j < 9; j++) for (let i = 1; i < 9; i++) {
        const p = (y + j) * L + x + i;
        e += Math.abs(4 * q[p] - q[p - 1] - q[p + 1] - q[p - L] - q[p + L]);
      }
      if (e / 64 > 5) c++;
    }
    o.push(c / t);
  }
  return +mediana(o).toFixed(2);
}
/* limites calibrados com vídeos aprovados e com vídeos reprovados por parecerem genéricos. Cada aviso pede uma
   resposta na crítica: ou se corrige, ou se explica por que é de propósito (minimalismo, plano-sequência, silêncio) */
function avisosDe(m, historia) {
  const a = [];
  if (m.detalhe < 0.32) a.push(['pouco detalhe', `só ${Math.round(m.detalhe * 100)}% do quadro tem desenho miúdo (vídeos ricos passam de 50%). Cenário vazio? Falta textura, camada, objeto?`]);
  if (m.chapado >= 0.5) a.push(['quadro chapado', `${Math.round(m.chapado * 100)}% do quadro é cor lisa na maior parte do tempo. Falta fundo, luz ou profundidade?`]);
  if (m.movimento < (historia ? 5 : 1)) a.push(['pouco movimento', `a imagem quase não muda de um instante ao outro (${m.movimento}; ${historia ? 'histórias com gente atuando passam de 8' : 'vídeos vivos passam de 2'}). Câmera parada? Personagem duro${historia ? ' ou pequeno demais no quadro? Quem escuta não reage' : ''}?`]);
  if (m.parada[1] - m.parada[0] > (historia ? 4.5 : 7)) a.push(['mesma composição', `de ${m.parada[0]} a ${m.parada[1]} s o enquadramento é praticamente o mesmo. Falta corte, avanço de câmera ou acontecimento?`]);
  return a;
}

/* ---- trecho parado, mesmo com grão por cima ----
   A média de cada quadradinho, em meio segundo, apaga o grão. Conta quantos quadradinhos mudaram desde o começo do trecho.
   sem quase nada mudando: parado (10 em 5184). Só um pedacinho mudando: quase parado. Pausa declarada pela cena não conta */
const FOLGA_GRAO = 5, REPROVA = 2.5, MEIO = 5;
function trechos({ parado: P }, parte, minimo, tampa) {
  const o = [];
  // média de meio segundo: grão e linha que ferve no lugar somem, o que anda continua andando
  const T = W * H * 3, soma = new Uint16Array(T), fila = [], faixa = tampa && [Math.max(0, Math.floor((tampa[0] / 1920) * H)) * W * 3, Math.min(H, Math.ceil((tampa[1] / 1920) * H)) * W * 3];
  let lido = 0;
  const ler = i => {
    while (lido < Math.min(P.n, i + MEIO)) { const q = P.quadro(lido++); if (faixa) q.fill(0, ...faixa); fila.push(q); for (let k = 0; k < T; k++) soma[k] += q[k]; if (fila.length > MEIO) { const v = fila.shift(); for (let k = 0; k < T; k++) soma[k] -= v[k]; } }
    return Float32Array.from(soma, v => v / fila.length);
  };
  let base = P.n ? ler(0) : null, b = 0;
  for (let i = 1; i <= P.n; i++) {
    const q = i < P.n ? ler(i) : null;
    let c = q ? 0 : 1e9;
    if (q) for (let k = 0; k < q.length; k += 3) if (Math.abs(q[k] - base[k]) > FOLGA_GRAO || Math.abs(q[k + 1] - base[k + 1]) > FOLGA_GRAO || Math.abs(q[k + 2] - base[k + 2]) > FOLGA_GRAO) c++;
    if (c <= parte * W * H) continue;
    if ((i - b) / P.fps >= minimo) o.push([b / P.fps, i / P.fps]);
    base = q;
    b = i;
  }
  return o;
}
const declarada = (D, a, b) => D.some(p => a >= p.de - 0.3 && b <= p.ate + 0.3);
/* tampa: [y0, y1] da legenda. Texto trocando por cima de imagem imóvel não é vida: vira pergunta */
function parados(video, declaradas = [], tampa) {
  const livre = L => L.filter(([a, b]) => !declarada(declaradas, a, b)), T = livre(trechos(video, 0.002, 1.2));
  return { ruins: T.filter(([a, b]) => b - a >= REPROVA), curtos: T.filter(([a, b]) => b - a < REPROVA), quase: livre(trechos(video, 0.005, REPROVA, tampa)).filter(([a, b]) => !T.some(t => t[0] < b && t[1] > a)) };
}

/* ---- cor reservada ----
   A cena promete que uma cor só aparece num certo instante. Mede matiz e saturação em OKLab, então luz e sombra não enganam */
function lab(r, g, b) {
  const l = v => ((v /= 255), v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), R = l(r), G = l(g), B = l(b),
    x = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459945 * B), y = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), z = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * x + 0.793617785 * y - 0.0040720468 * z, 1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z, 0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z];
}
const hexa = s => { const m = String(s).match(/^#([0-9a-f]{6})$/i); if (!m) throw Error(`cor reservada "${s}": escreva como #rrggbb`); return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)); };
/* R: [{ nome, cor, desde, tolerancia (graus, padrão 20), parte (fração do quadro, padrão 0,0005) }] → as que vazaram, com o primeiro instante e o lugar.
   ausente: a cor declarada nem aparece depois da hora. Aí a medida não provou nada: o tom escrito não é o que está na tela */
function coresVazadas({ cor: P }, R) {
  return R.flatMap(r => {
    const [L, a, b] = lab(...hexa(r.cor)), c = Math.hypot(a, b), co = Math.cos(((r.tolerancia || 20) * Math.PI) / 180);
    if (c < 0.05) throw Error(`cor reservada "${r.nome}" (${r.cor}) é quase cinza: só dá para vigiar cor viva`);
    const serve = new Map(), eh = v => { let q = serve.get(v); if (q === undefined) { const [l, x, y] = lab(((v >> 10) << 3) + 4, (((v >> 5) & 31) << 3) + 4, ((v & 31) << 3) + 4), m = Math.hypot(x, y); serve.set(v, (q = m >= c * 0.5 && l > 0.2 && (x * a + y * b) / (m * c) >= co)); } return q; };
    let seguidos = 0, achou = null, aparece = false;
    for (let i = 0; i < P.n && !aparece; i++) {
      const antes = i / P.fps < r.desde - 0.15;
      const q = P.quadro(i);
      let n = 0, sx = 0, sy = 0;
      for (let k = 0; k < q.length; k += 3) if (eh(((q[k] >> 3) << 10) | ((q[k + 1] >> 3) << 5) | (q[k + 2] >> 3))) { n++; const p = k / 3; sx += p % P.w; sy += (p / P.w) | 0; }
      if (n / (P.w * P.h) < (r.parte || 0.0005)) { seguidos = 0; achou = null; continue; }
      if (!antes) { aparece = true; break; }
      achou = achou || { nome: r.nome, cor: r.cor, desde: r.desde, em: i / P.fps, parte: n / (P.w * P.h), x: Math.round((sx / n / P.w) * 1080), y: Math.round((sy / n / P.h) * 1920) };
      if (++seguidos >= 2) return [achou];
    }
    return aparece ? [] : [{ nome: r.nome, cor: r.cor, desde: r.desde, ausente: true }];
  });
}

/* ---- planos com a mesma composição ----
   Mapa das direções das linhas por região do quadro, sem olhar cor nem assunto: "objeto no centro com raios" três vezes
   é igual mesmo trocando o objeto. Devolve os grupos de cenas parecidas entre si */
const GX = 6, GY = 10, DIR = 8;
function desenhoDoPlano(q, w, h) {
  const s = new Float32Array(w * h), o = new Float32Array(GX * GY * DIR);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { let v = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) v += q[(y + j) * w + x + i]; s[y * w + x] = v / 9; }
  let raio = 0, soma = 0;
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const gx = s[y * w + x + 1] - s[y * w + x - 1], gy = s[(y + 1) * w + x] - s[(y - 1) * w + x], m = Math.hypot(gx, gy);
    if (m < 3) continue;
    let a = Math.atan2(gy, gx);
    if (a < 0) a += Math.PI;
    const f = Math.sqrt(m), dx = x - w / 2, dy = y - h / 2, r = Math.hypot(dx, dy);
    o[(((y / h) * GY) | 0) * GX * DIR + (((x / w) * GX) | 0) * DIR + Math.min(DIR - 1, ((a / Math.PI) * DIR) | 0)] += f;
    if (r > w * 0.28) { raio += f * (1 - ((gx * dx + gy * dy) / (m * r)) ** 2); soma += f; }
  }
  const n = Math.hypot(...o) || 1;
  return { o: o.map(v => v / n), raios: soma ? raio / soma : 0.5 };
}
function planosIguais({ plano: P }, cenas) {
  if (cenas.length < 6) return []; // com poucas cenas não há repetição que canse
  const F = cenas.map(c => ({ ...c, ...desenhoDoPlano(P.quadro(Math.max(0, Math.min(P.n - 1, Math.round(((c.a + c.b) / 2) * P.fps)))), P.w, P.h) })), K = F[0].o.length, med = new Float32Array(K);
  for (const f of F) for (let i = 0; i < K; i++) med[i] += f.o[i] / F.length;
  const igual = (A, B) => { let s = 0, p = 0, q = 0, c = 0; for (let i = 0; i < K; i++) { const x = A.o[i] - med[i], y = B.o[i] - med[i]; s += x * y; p += x * x; q += y * y; c += A.o[i] * B.o[i]; } return c < 0.7 ? 0 : s / (Math.sqrt(p * q) || 1); };
  const S = F.map((a, i) => F.map((b, j) => (i === j ? 1 : igual(a, b)))), usado = new Set(), G = [];
  // junta a partir do par mais parecido; entra no grupo quem se parece, em média, com todos dele
  for (;;) {
    let m = 0.5, g = null;
    for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) if (!usado.has(i) && !usado.has(j) && S[i][j] > m) { m = S[i][j]; g = [i, j]; }
    if (!g) break;
    for (;;) { let k = -1, v = 0.46; for (let i = 0; i < F.length; i++) if (!usado.has(i) && !g.includes(i)) { const q = g.reduce((s, x) => s + S[i][x], 0) / g.length; if (q > v) { v = q; k = i; } } if (k < 0) break; g.push(k); }
    g.forEach(i => usado.add(i));
    g.sort((a, b) => a - b);
    G.push({ cenas: g.map(i => F[i].id), em: g.map(i => +((F[i].a + F[i].b) / 2).toFixed(1)), semelhanca: +m.toFixed(2), raios: g.filter(i => F[i].raios > 0.53).length >= Math.max(2, g.length * 0.6), seguidas: g.some((x, i) => i && x === g[i - 1] + 1) });
  }
  // duas parecidas pedem que sejam vizinhas e muito iguais; três já é molde
  return G.filter(g => g.cenas.length > 2 || (g.seguidas && g.semelhanca > 0.72));
}
module.exports = { abrirVideo, medidas: f => { const v = typeof f === 'string' ? abrirVideo(f, ['geral', 'miudo']) : f; try { return { ...medidas(v), detalhe: detalhe(v) }; } finally { if (v !== f) v.fechar(); } }, avisosDe, parados, coresVazadas, planosIguais };
