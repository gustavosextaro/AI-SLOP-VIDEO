/* CHAPAS: motor de ilustração 2D desenhada por código. Só motor: nenhum estilo, personagem ou paleta mora aqui.

   Cada quadro é desenhado em três chapas, como na impressão de verdade:
     COR     a cor de cada forma
     TRAÇO   contorno, hachura e corte (tinta)
     SOMBRA  tom da cena, em 1/4 do tamanho. Canal vermelho = sombra; canal verde = pele lisa, onde o acabamento não risca
   Um passe final em WebGL2 junta tudo com um ACABAMENTO trocável (acabamentos.js): xilogravura, água-forte, risografia,
   aquarela, azulejo, limpo, ou um seu.

   Toda forma apaga o traço e a sombra que estavam atrás dela: a ordem de desenho é a ordem de profundidade.
   As transformações são feitas na conta, não no canvas: o traço sai com a mesma medida perto ou longe.
   Nada guarda estado entre quadros; todo sorteio sai de hash(semente, i).

     const X = await palco.chapas({ acabamento: 'aquarela', paleta: { papel: '#f4ecdc', ceu: '#a9c7cf', ... } });
     return { fundo: X.fundo, cenas: [{ id: 'rua', cena: async () => c => X.imprime(c.t, () => { ...desenha... }) }] } */
import { ACABAMENTOS, montarShader } from './acabamentos.js';

const W = 1080, H = 1920, TAU = Math.PI * 2, PI = Math.PI, { sin, cos, abs, hypot, max, min, floor, ceil, sqrt } = Math;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), lerp = (a, b, u) => a + (b - a) * u;

/* sorteio travado: a mesma dupla de números dá sempre o mesmo valor, em qualquer máquina e em qualquer ordem */
export const hash = (a, b = 0) => {
  let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35);
  h ^= h >>> 13;
  h = Math.imul(h, 0x27d4eb2f);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
};
/* ruído de uma dimensão: ru de 0 a 1, rs de -1 a 1 */
export const ru = (s, x) => { const i = floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(s, i) * (1 - u) + hash(s, i + 1) * u; };
export const rs = (s, x) => ru(s, x) * 2 - 1;

const NEUTRA = { papel: '#f1ebdf', branco: '#fbf8f0', claro: '#e3d8c4', meio: '#b9a88c', escuro: '#5b5348', acento: '#c65a3a', longe: '#cfc6b5' };
const CAM = { x: 0, y: -260, z: 0, f: 1250, hy: 860, r: 0 };

export async function chapas(palco, o = {}) {
  const base = typeof o.acabamento === 'object' ? o.acabamento : ACABAMENTOS[o.acabamento || 'xilogravura'];
  if (!base) throw Error(`acabamento "${o.acabamento}" não existe. Use ${Object.keys(ACABAMENTOS).join(', ')}, ou passe o seu: { glsl: 'vec3 imprime(vec2 px){ ... }' }`);
  /* marca: com que tinta o material se desenha. 1 = tinta do traço; menos que isso = a cor da própria coisa, puxada para a tinta.
     trama: sombra construída com golpes nos acabamentos que não têm hachura */
  const tracoDe = a => ({ contorno: 1, hachura: 1, volume: 1, falha: 1, ferve: 7.5, marca: 0.5, trama: 0.7, ...a.traco, ...o.traco });
  let TR = tracoDe(base);
  const paleta = { ...NEUTRA, ...(base.papel && { papel: base.papel }), ...o.paleta },
    paleta2 = { ...paleta, ...o.paleta2 },
    TINTA = o.tinta || base.tinta || '#1b1410',
    SEM = 1 + (o.semente ?? ((palco.projeto.padroes || {}).semente || 1) - 1) * 7919,
    LUZ = o.luz || [0.55, 0.83], // para onde a sombra cai
    fonte = o.fonte || 'Anton', pesoFonte = o.pesoFonte || 400;
  await palco.fonte(`${pesoFonte} 80px "${fonte}"`);

  /* S: estado do pincel, refeito a cada quadro. tapa: quem está na frente apaga a sombra de trás (desligue de noite,
     quando a sombra é o ambiente). mundo: 0 ou 1, qual dos dois mundos está sendo desenhado */
  const S = { t: 0, mundo: 0, pal: paleta, tinta: TINTA, tinta0: TINTA, sem: SEM, luz: LUZ, m: [1, 0, 0, 1, 0, 0], fora: null, esc: 1, un: 1, tapa: true, silh: 0, rostos: [], base: 'claro', ton: null, prof: 0 };
  const cor = n => S.pal[n] || n;
  const cache = new Map();
  const rgb = h => {
    if (cache.has(h)) return cache.get(h);
    const v = h[0] === '#' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : (h.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    if (v.length < 3 || v.some(isNaN)) throw Error(`cor "${h}" não existe na paleta. Nomes: ${Object.keys(S.pal).join(', ')}, ou use #rrggbb`);
    cache.set(h, v);
    return v;
  };
  const hex = v => '#' + v.map(x => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('');
  const mistura = (a, b, u) => { const x = rgb(cor(a)), y = rgb(cor(b)); return hex(x.map((v, i) => lerp(v, y[i], u))); };
  const escuro = (h, k = 0.76) => hex(rgb(cor(h)).map((v, i) => v * lerp(k, k * k, i / 2.6))); // escurece puxando para o quente
  const claro = (h, k = 0.35) => mistura(h, S.pal.branco, k);

  /* S.ton: o ar e a hora do dia mudam a cor na hora de pintar. [[cor, força, modo]] com modo 'x' multiplica e 'ar' mistura */
  const tons = new Map();
  const tinge = c => {
    if (!S.ton || !S.ton.length || typeof c !== 'string') return c;
    const k = c + S.tonK;
    if (tons.has(k)) return tons.get(k);
    let v = rgb(c);
    for (const [q, f, m] of S.ton) { const w = rgb(cor(q)); v = v.map((x, i) => lerp(x, m === 'ar' ? w[i] : (x * w[i]) / 255, f)); }
    if (tons.size > 20000) tons.clear();
    const h = hex(v);
    tons.set(k, h);
    return h;
  };
  const comTon = (L, fn) => { const g = [S.ton, S.tonK]; S.ton = [...(S.ton || []), ...L]; S.tonK = JSON.stringify(S.ton); fn(); [S.ton, S.tonK] = g; };

  /* ---- chapas ---- */
  const nova = (w, h, alpha) => { const e = document.createElement('canvas'); e.width = w; e.height = h; return e.getContext('2d', { alpha }); },
    jogo = () => ({ C: nova(W, H, false), K: nova(W, H, true), T: nova(W / 4, H / 4, false) }),
    mundos = [jogo()], M = nova(W / 2, H / 2, false);
  let { C, K, T } = mundos[0];

  /* ---- transformações ---- */
  const p2 = (x, y) => { const m = S.m, a = m[0] * x + m[2] * y + m[4], b = m[1] * x + m[3] * y + m[5]; return S.fora ? S.fora(a, b) : [a, b]; };
  const vezes = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  /* o = { x, y, r giro, s escala, sx, sy, k inclinação, sem semente própria, tinta, pal, luz, un } */
  function com(o, fn) {
    const g = { m: S.m, esc: S.esc, un: S.un, sem: S.sem, tinta: S.tinta, fora: S.fora, pal: S.pal, luz: S.luz },
      r = o.r || 0, s = o.s ?? 1, sx = (o.sx ?? 1) * s, sy = (o.sy ?? 1) * s, k = o.k || 0, cr = cos(r), sr = sin(r);
    S.m = vezes(S.m, [cr * sx, sr * sx, (-sr + cr * k) * sy, (cr + sr * k) * sy, o.x || 0, o.y || 0]);
    S.esc = g.esc * sqrt(abs(sx * sy));
    if (o.un) S.un = o.un; // uma unidade local vale "un" unidades de fora: o traço continua na medida de fora
    if (o.sem !== undefined) S.sem = SEM + 1000 + o.sem * 131;
    if (o.tinta) S.tinta = o.tinta;
    if (o.pal) S.pal = { ...S.pal, ...o.pal };
    if (o.luz) S.luz = o.luz;
    fn();
    const depois = S.sem;
    Object.assign(S, g);
    if (o.sem === undefined) S.sem = depois;
  }
  /* entorta tudo que for desenhado dentro: w(x, y) → [x, y] em coordenadas locais */
  function dobra(w, fn) {
    const g = { m: S.m, fora: S.fora }, m = S.m, f = S.fora;
    S.fora = (x, y) => { const q = w(x, y), a = m[0] * q[0] + m[2] * q[1] + m[4], b = m[1] * q[0] + m[3] * q[1] + m[5]; return f ? f(a, b) : [a, b]; };
    S.m = [1, 0, 0, 1, 0, 0];
    fn();
    Object.assign(S, g);
  }
  /* curva um objeto em pé: a base fica, o topo vai d para o lado; h = altura; amassa 0 a 1 achata */
  const enverga = (d, h, fn, amassa = 0) => dobra((x, y) => { const u = clamp(-y / h, -0.3, 1.4); return [x * (1 + amassa * 0.5) + d * u * u, y * (1 - amassa)]; }, fn);

  /* ---- pontos ---- */
  /* curva que passa pelos pontos, amostrada em pedaços retos. Ponto [x, y, 1] = canto vivo */
  function curva(P, fechada = true, passo = 11) {
    const n = P.length, q = [], e = S.esc, em = i => (fechada ? P[(i + n) % n] : P[clamp(i, 0, n - 1)]);
    for (let i = 0; i < (fechada ? n : n - 1); i++) {
      const a = em(i - 1), b = em(i), d = em(i + 1), f = em(i + 2), l = hypot(d[0] - b[0], d[1] - b[1]) * e, reta = b[2] && d[2],
        t1x = b[2] ? (d[0] - b[0]) * 0.6 : (d[0] - a[0]) / 2, t1y = b[2] ? (d[1] - b[1]) * 0.6 : (d[1] - a[1]) / 2,
        t2x = d[2] ? (d[0] - b[0]) * 0.6 : (f[0] - b[0]) / 2, t2y = d[2] ? (d[1] - b[1]) * 0.6 : (f[1] - b[1]) / 2,
        k = reta ? clamp(ceil(l / 34), 1, 26) : clamp(ceil(l / passo), 2, 26);
      for (let j = 0; j < k; j++) {
        const u = j / k, u2 = u * u, u3 = u2 * u;
        q.push(reta ? [lerp(b[0], d[0], u), lerp(b[1], d[1], u)]
          : [(2 * u3 - 3 * u2 + 1) * b[0] + (u3 - 2 * u2 + u) * t1x + (-2 * u3 + 3 * u2) * d[0] + (u3 - u2) * t2x,
            (2 * u3 - 3 * u2 + 1) * b[1] + (u3 - 2 * u2 + u) * t1y + (-2 * u3 + 3 * u2) * d[1] + (u3 - u2) * t2y]);
      }
    }
    if (!fechada) q.push([P[n - 1][0], P[n - 1][1]]);
    return q;
  }
  const elipse = (x, y, rx, ry = rx, n = 10, r = 0) => [...Array(n)].map((_, i) => { const a = (i / n) * TAU, u = cos(a) * rx, v = sin(a) * ry; return [x + u * cos(r) - v * sin(r), y + u * sin(r) + v * cos(r)]; });
  const ret = (x, y, w, h) => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];
  const retR = (x, y, w, h, r) => [[x + r, y], [x + w - r, y], [x + w, y + r], [x + w, y + h - r], [x + w - r, y + h], [x + r, y + h], [x, y + h - r], [x, y + r]];
  const retas = P => P.map(q => [q[0], q[1], 1]);
  const naTela = P => P.map(q => p2(q[0], q[1]));
  const traca = (g, Q) => { g.beginPath(); for (let i = 0; i < Q.length; i++) i ? g.lineTo(Q[i][0], Q[i][1]) : g.moveTo(Q[i][0], Q[i][1]); g.closePath(); };
  const comTinta = () => { K.globalCompositeOperation = 'source-over'; K.fillStyle = S.tinta; };
  const comCorte = () => { K.globalCompositeOperation = 'destination-out'; K.fillStyle = '#000'; };
  const fervura = () => (TR.ferve ? floor(S.t * TR.ferve) % 3 : 0);
  const naSombra = (Q, estilo, op = 'source-over') => { T.save(); T.setTransform(0.25, 0, 0, 0.25, 0, 0); T.globalCompositeOperation = op; T.fillStyle = estilo; traca(T, Q); T.fill(); T.restore(); };
  const sombreia = (Q, v) => naSombra(Q, `rgb(${Math.round(clamp(v) * 255)},0,0)`, 'lighten');

  /* ---- forma: cor + sombra chapada + hachura na borda escura + contorno vivo ----
     cor nome da paleta ou #hex · grad CanvasGradient · lw contorno (0 = sem) · vol tamanho da sombra chapada · sombra cor dela
     luz direção própria · h hachura (0 = lisa) · limpa: nenhum acabamento risca aqui (rosto) · tinta: true forma toda de tinta
     vazia: só contorno · dentro: função recortada pela forma · pronta: P já está amostrado · passo */
  /* grad: um CanvasGradient, ou ['em cima', 'embaixo'] na altura da forma */
  const degrade = (g, P) => { if (!Array.isArray(g)) return g; const y = P.map(p => p[1]), d = C.createLinearGradient(0, Math.min(...y), 0, Math.max(...y)); g.forEach((c, i) => d.addColorStop(i / Math.max(1, g.length - 1), tinge(cor(c)))); return d; };
  function forma(P, o = {}) {
    const Q = naTela(o.pronta ? P : curva(P, true, o.passo)), n = Q.length;
    if (n < 3) return Q;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, area = 0;
    for (let i = 0; i < n; i++) {
      const q = Q[i], r = Q[(i + 1) % n];
      x0 = min(x0, q[0]); x1 = max(x1, q[0]); y0 = min(y0, q[1]); y1 = max(y1, q[1]);
      area += q[0] * r[1] - r[0] * q[1];
    }
    const sem = (S.sem = (S.sem * 7 + 13) % 99991);
    if (x1 < -80 || x0 > W + 80 || y1 < -80 || y0 > H + 80) return Q;
    if (S.silh) return sombreia(Q, S.silh), Q; // sombraDe: só a sombra do objeto
    const e = S.esc / S.un, md = min(x1 - x0, y1 - y0), sg = area > 0 ? 1 : -1, L = S.luz, N = [];
    for (let i = 0; i < n; i++) { const a = Q[(i + n - 1) % n], b = Q[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1; N.push([(dy / l) * sg, (-dx / l) * sg]); }
    const s = N.map(q => q[0] * L[0] + q[1] * L[1]);
    if (!o.vazia) {
      comCorte(); traca(K, Q); K.fill();
      if (o.limpa) { naSombra(Q, '#0f0'); S.rostos.push(Q); }
      else if (md > 8) { if (S.tapa) naSombra(Q, '#000'); else if (S.rostos.length) naSombra(Q, '#f0f', 'multiply'); }
      if (o.tinta) { comTinta(); traca(K, Q); K.fill(); C.fillStyle = S.tinta; } else C.fillStyle = degrade(o.grad, P) || tinge(cor(o.cor || 'claro'));
      traca(C, Q); C.fill();
    }
    /* sombra chapada: um crescente do lado escuro, na chapa de cor */
    const vol = (o.vol ?? 0.17) * md * TR.volume;
    if (vol > 1.5 && !o.tinta && !o.vazia) {
      C.fillStyle = tinge(o.sombra ? cor(o.sombra) : S.corSombra ? mistura(escuro(o.cor || 'claro', 0.84), S.corSombra, 0.3) : escuro(o.cor || 'claro'));
      C.beginPath();
      for (let i = 0; i < n; i++) i ? C.lineTo(Q[i][0], Q[i][1]) : C.moveTo(Q[i][0], Q[i][1]);
      C.closePath();
      for (let i = n - 1; i >= 0; i--) {
        const d = vol * clamp((o.luz ? N[i][0] * o.luz[0] + N[i][1] * o.luz[1] : s[i]) * 1.3 + 0.12) * (0.9 + 0.2 * TR.falha * ru(sem, i * 0.7)), x = Q[i][0] - N[i][0] * d, y = Q[i][1] - N[i][1] * d;
        i === n - 1 ? C.moveTo(x, y) : C.lineTo(x, y);
      }
      C.closePath();
      C.fill('evenodd');
    }
    if (o.mat || o.dentro) {
      const b = S.base;
      S.base = cor(o.cor || (Array.isArray(o.grad) ? o.grad[0] : 'claro'));
      dentroTela(Q, () => { if (o.mat) X.risca(o.mat, P, o); if (o.dentro) o.dentro(); });
      S.base = b;
    }
    /* hachura: golpes que nascem na borda escura e afinam para dentro */
    const tr = !TR.hachura && TR.trama && !o.tinta, hh = o.limpa ? 0 : (o.h ?? 1) * (TR.hachura || TR.trama * 0.9), HK = tr ? C : K; // sem hachura de tinta, os golpes saem no tom da coisa
    if (hh > 0 && md > 14) {
      const len = min(md * 0.34, 74 * sqrt(e) + 12) * hh, dens = clamp(6.4 + 1.6 * e, 6, 12), lado = o.tinta ? -1 : 1;
      if (tr) C.fillStyle = tinge(mistura(escuro(o.cor || (Array.isArray(o.grad) ? o.grad.at(-1) : 'claro'), 0.7), S.tinta, 0.18));
      else o.tinta ? comCorte() : comTinta();
      HK.beginPath();
      let ac = 0;
      for (let i = 0; i < n; i++) {
        const a = Q[i], b = Q[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]);
        let d = dens - ac;
        while (d < l) {
          const u = d / l, sh = lerp(s[i], s[(i + 1) % n], u) * lado, k = Math.round(i * 31 + d);
          if (sh > 0.18) {
            const nx = lerp(N[i][0], N[(i + 1) % n][0], u), ny = lerp(N[i][1], N[(i + 1) % n][1], u), z = len * clamp((sh - 0.1) * 1.25) * (0.55 + 0.75 * hash(sem, k)),
              dx = -nx * 0.8 - L[0] * lado * 0.45, dy = -ny * 0.8 - L[1] * lado * 0.25, dl = hypot(dx, dy) || 1, w = dens * (o.tinta ? 0.3 : 0.36) * (0.7 + 0.6 * hash(sem + 5, k)), rec = o.tinta ? 5 * sqrt(e) : 0,
              px = a[0] + (b[0] - a[0]) * u - nx * rec, py = a[1] + (b[1] - a[1]) * u - ny * rec, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
            HK.moveTo(px - tx * w, py - ty * w); HK.lineTo(px + tx * w, py + ty * w); HK.lineTo(px + (dx / dl) * z, py + (dy / dl) * z);
          }
          d += dens * (0.85 + 0.3 * hash(sem + 9, k));
        }
        ac = min(dens, l - (d - dens));
      }
      HK.fill();
    }
    /* contorno vivo: mais grosso do lado da sombra, com falhas de mão */
    const lw = (o.lw ?? 5) * TR.contorno * Math.pow(e, 0.8);
    if (lw > 0.2 && !o.tinta) {
      comTinta();
      const fv = fervura(), A = [], B = [], fa = TR.falha;
      for (let i = 0; i < n; i++) {
        const w = max(0.8, lw * (0.5 + 0.275 * (1 - fa) + 0.8 * clamp(s[i] + 0.15) + fa * (0.55 * ru(sem + 3, i * 0.53) + 0.14 * rs(sem + 50 + fv, i * 0.8))));
        A.push([Q[i][0] + N[i][0] * w * 0.62, Q[i][1] + N[i][1] * w * 0.62]); B.push([Q[i][0] - N[i][0] * w * 0.42, Q[i][1] - N[i][1] * w * 0.42]);
      }
      K.beginPath();
      for (let i = 0; i <= n; i++) i ? K.lineTo(A[i % n][0], A[i % n][1]) : K.moveTo(A[0][0], A[0][1]);
      for (let i = n; i >= 0; i--) i === n ? K.moveTo(B[0][0], B[0][1]) : K.lineTo(B[i][0], B[i][1]);
      K.fill('evenodd');
    }
    return Q;
  }
  function dentroTela(Q, fn) { for (const g of [C, K]) { g.save(); traca(g, Q); g.clip(); } fn(); K.restore(); C.restore(); }
  const dentro = (P, fn, pronta) => dentroTela(naTela(pronta ? P : curva(P)), fn);

  /* 'marca' e 'luz': a cor com que a coisa que está sendo pintada se risca. Vira tinta na gravura, tom da própria cor na aquarela */
  const tomDe = m => (m === 'marca' ? (TR.marca >= 1 ? 'tinta' : mistura(S.base, S.tinta, TR.marca)) : m === 'luz' ? claro(S.base, 0.34) : m === 'fundo' ? mistura(S.base, S.tinta, 0.16) : m);
  /* traço solto que afina. w0 → w1 em medida local. modo: 'tinta', 'corte' (abre a tinta; com cor: pinta o fundo) ou um nome de cor
     meio: true engrossa no meio e some nas pontas */
  function risco(P, w0 = 5, w1 = 0, o = {}) {
    const Q = naTela(o.pronta ? P : curva(P, false, o.passo || 10)), n = Q.length, e = S.un * Math.pow(S.esc / S.un, 0.85), sem = (S.sem = (S.sem * 7 + 13) % 99991), A = [], B = [], fv = fervura(), m = tomDe(o.modo || 'tinta');
    if (n < 2) return;
    const g = m === 'tinta' ? sqrt(TR.contorno) : 1;
    for (let i = 0; i < n; i++) {
      const a = Q[max(0, i - 1)], b = Q[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, u = i / (n - 1),
        w = (o.meio ? w0 * Math.pow(sin(PI * clamp(u, 0.02, 0.98)), 0.7) : lerp(w0, w1, u)) * e * g * 0.5 * (1 - 0.18 * TR.falha + TR.falha * (0.36 * ru(sem, i * 0.6) + 0.06 * rs(sem + fv + 70, i)));
      A.push([Q[i][0] + nx * w, Q[i][1] + ny * w]); B.push([Q[i][0] - nx * w, Q[i][1] - ny * w]);
    }
    const R = A.concat(B.reverse());
    if (S.silh) { if (m !== 'corte') sombreia(R, S.silh); return; }
    if (m === 'tinta' || m === 'corte') {
      m === 'tinta' ? comTinta() : comCorte();
      traca(K, R); K.fill();
      if (m === 'corte' && o.cor) { C.fillStyle = tinge(cor(o.cor)); traca(C, R); C.fill(); }
    } else { comCorte(); traca(K, R); K.fill(); C.fillStyle = tinge(cor(m)); traca(C, R); C.fill(); }
  }
  /* muitos golpes curtos de uma vez: [x, y, ângulo, comprimento, largura] em coordenadas locais */
  function golpes(L, modo = 'tinta', corFundo) {
    if (S.silh || !L.length) return;
    modo = tomDe(modo);
    const alvo = modo === 'tinta' ? (comTinta(), K) : modo === 'corte' ? (comCorte(), K) : ((C.fillStyle = tinge(cor(modo))), C);
    const faz = g => {
      g.beginPath();
      for (const [x, y, a, l, w] of L) {
        const dx = cos(a), dy = sin(a), p = p2(x - dy * w * 0.5, y + dx * w * 0.5), q = p2(x + dx * l, y + dy * l), r = p2(x + dy * w * 0.5, y - dx * w * 0.5), m = p2(x + dx * l * 0.3 - dy * w * 0.62, y + dy * l * 0.3 + dx * w * 0.62);
        g.moveTo(p[0], p[1]); g.lineTo(m[0], m[1]); g.lineTo(q[0], q[1]); g.lineTo(r[0], r[1]);
      }
      g.fill();
    };
    faz(alvo);
    if (corFundo) { C.fillStyle = tinge(cor(corFundo)); faz(C); }
  }
  /* pinta só na chapa de cor: luz, rubor, mancha */
  function mancha(P, c, a = 1, op) { if (S.silh) return; const Q = naTela(curva(P)); C.save(); C.globalAlpha = a; if (op) C.globalCompositeOperation = op; C.fillStyle = tinge(cor(tomDe(c))); traca(C, Q); C.fill(); C.restore(); }
  /* tinta a tela inteira */
  function pinta(cor0, cor1, y0 = 0, y1 = H) { const g = C.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, tinge(cor(cor0))); g.addColorStop(1, tinge(cor(cor1 || cor0))); C.fillStyle = g; C.fillRect(0, 0, W, H); }

  /* ---- sombra ---- */
  const tom = (P, v = 0.5, pronta) => { if (!S.silh) sombreia(naTela(pronta ? P : curva(P)), v); };
  /* desenha fn só como sombra: ela sai com a silhueta exata do objeto */
  function sombraDe(v, fn) { const antes = S.silh; S.silh = v; fn(); S.silh = antes; }
  /* depois de tom() por cima de gente: na pele lisa a sombra vira cor chapada em vez de linha */
  function sombraNaPele(P, c = '#b99a80') {
    const R = naTela(curva(P));
    for (const Q of S.rostos) {
      naSombra(Q, '#0f0');
      C.save(); traca(C, R); C.clip(); C.globalCompositeOperation = 'multiply'; C.fillStyle = cor(c); traca(C, Q); C.fill(); C.restore();
    }
  }
  /* tira a sombra onde há luz: lampião, janela */
  function clareia(x, y, r, v = 1) {
    const q = p2(x, y), R = (r * S.esc) / 4, g = T.createRadialGradient(q[0] / 4, q[1] / 4, 0, q[0] / 4, q[1] / 4, R), k = u => `rgb(${Math.round(255 * (1 - u))},255,255)`;
    g.addColorStop(0, k(v)); g.addColorStop(0.5, k(v * 0.75)); g.addColorStop(1, k(0));
    T.save(); T.globalCompositeOperation = 'multiply'; T.fillStyle = g; T.fillRect(0, 0, W / 4, H / 4); T.restore();
  }
  /* sombra na tela inteira, em degradê */
  function tomTela(v0, v1 = v0, ang = PI / 2) { const g = T.createLinearGradient(0, 0, (cos(ang) * W) / 4, (sin(ang) * H) / 4), k = v => `rgb(${Math.round(clamp(v) * 255)},0,0)`; g.addColorStop(0, k(v0)); g.addColorStop(1, k(v1)); T.save(); T.globalCompositeOperation = 'lighten'; T.fillStyle = g; T.fillRect(0, 0, W / 4, H / 4); T.restore(); }

  /* ---- letra ---- cor: letra colorida · bloco: contorno grosso atrás · modo 'corte': aberta na tinta
     Dentro de objeto espelhado (sx: -1) a letra se desvira sozinha */
  function letra(s, x, y, px, { cor: c, modo = 'tinta', r = 0, bloco = 0, alinha = 'center', sx = 1, peso = pesoFonte, familia = fonte, espelha = false } = {}) {
    if (S.silh) return;
    const a = p2(x, y), b = p2(x + 1, y), d = p2(x, y + 1), m = [b[0] - a[0], b[1] - a[1], d[0] - a[0], d[1] - a[1]];
    let cr = cos(r), sr = sin(r);
    if (!espelha && m[0] * m[3] - m[1] * m[2] < 0) { m[0] = -m[0]; m[1] = -m[1]; sr = -sr; if (alinha !== 'center') alinha = alinha === 'left' ? 'right' : 'left'; }
    const M2 = [(m[0] * cr + m[2] * sr) * sx, (m[1] * cr + m[3] * sr) * sx, -m[0] * sr + m[2] * cr, -m[1] * sr + m[3] * cr, a[0], a[1]];
    for (const g of [K, C]) { g.save(); g.font = `${peso} ${px}px "${familia}"`; g.textAlign = alinha; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.setTransform(...M2); }
    if (bloco) { comTinta(); K.strokeStyle = S.tinta; K.lineWidth = bloco * 0.9; for (let i = 0; i <= 4; i++) { const u = (i / 4) * bloco; K.fillText(s, u, u); K.strokeText(s, u, u); } }
    if (c) { comCorte(); K.fillText(s, 0, 0); C.fillStyle = tinge(cor(c)); C.fillText(s, 0, 0); } else { modo === 'tinta' ? comTinta() : comCorte(); K.fillText(s, 0, 0); }
    K.restore(); C.restore();
  }
  const largura = (s, px, peso = pesoFonte, familia = fonte) => { C.save(); C.setTransform(1, 0, 0, 1, 0, 0); C.font = `${peso} ${px}px "${familia}"`; const w = C.measureText(s).width; C.restore(); return w; };

  /* ---- câmera com profundidade: X para a direita, Y para baixo (chão em 0), Z para dentro. f lente, hy linha do horizonte na tela ---- */
  const cam = { ...CAM };
  const camera = o => Object.assign(cam, CAM, o);
  function P3(X, Y, Z) { const s = cam.f / max(30, Z - cam.z); let x = (X - cam.x) * s, y = (Y - cam.y) * s; if (cam.r) { const a = cos(cam.r), b = sin(cam.r), u = x * a - y * b; y = x * b + y * a; x = u; } return [W / 2 + x, cam.hy + y, s]; }
  /* ar entre a câmera e o objeto: de longe a tinta perde força */
  const ar = { de: 1500, ate: 10500, forca: 0.72, ...o.ar };
  const tintaLonge = Z => { const u = clamp((Z - cam.z - ar.de) / (ar.ate - ar.de)) * ar.forca; return u > 0.02 ? mistura(S.tinta0, S.pal.longe, u) : S.tinta0; };
  /* desenha fn plantado no ponto do mundo, já no tamanho certo */
  function em3(X, Y, Z, fn, o = {}) { if (Z - cam.z < 40) return; const [x, y, s] = P3(X, Y, Z); noAr(Z, () => com({ x, y, r: cam.r, s, tinta: tintaLonge(Z), ...o }, fn)); }
  /* a cor também perde força com a distância: é o que separa a figura do fundo sem precisar de contorno mais grosso */
  function noAr(Z, fn) { const p = S.prof, u = clamp((Z - cam.z - ar.de) / (ar.ate - ar.de)) * ar.forca * 0.8; S.prof = Z - cam.z; u > 0.02 ? comTon([[S.corAr || 'longe', u, 'ar']], fn) : fn(); S.prof = p; }
  /* chão, parede, calçada: polígono com cantos no mundo. Ponto [X, Y, Z, 0] = canto macio */
  const pol3 = (P, o = {}) => forma(P.map(q => { const v = P3(q[0], q[1], q[2]); return [v[0], v[1], q[3] ?? 1]; }), o);
  const risco3 = (P, w, w1, o) => { const e = S.esc; S.esc = P3(...P[0])[2]; risco(P.map(q => P3(...q).slice(0, 2)), w, w1, o); S.esc = e; };
  /* o que for desenhado em (u, v) aparece colado na parede que vai do ponto A ao B. fn(largura) */
  function parede(A, B, fn, sem) {
    const dx = B[0] - A[0], dz = B[2] - A[2], l = hypot(dx, dz), g = { esc: S.esc, tinta: S.tinta, sem: S.sem, m: S.m, fora: S.fora };
    S.esc = cam.f / max(80, min(A[2], B[2]) - cam.z + abs(dz) * 0.3);
    S.tinta = tintaLonge((A[2] + B[2]) / 2);
    if (sem !== undefined) S.sem = SEM + sem * 131 + 7;
    S.m = [1, 0, 0, 1, 0, 0];
    S.fora = (u, v) => { const q = P3(A[0] + (dx * u) / l, A[1] + v, A[2] + (dz * u) / l); return [q[0], q[1]]; };
    fn(l);
    Object.assign(S, g);
  }

  /* ---- zonas: diz onde está o que a legenda não pode cobrir. P: pontos locais ou [x, y, largura, altura] ---- */
  function ocupa(nome, P, tipo = 'objeto') {
    const L = typeof P[0] === 'number' ? ret(...P) : P, Q = naTela(L), xs = Q.map(q => q[0]), ys = Q.map(q => q[1]);
    palco.ocupa(nome, [min(...xs), min(...ys), max(...xs), max(...ys)], tipo);
  }

  /* ---- impressão ---- */
  const tela = document.createElement('canvas');
  tela.width = W; tela.height = H;
  const gl = tela.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) throw Error('este navegador está sem WebGL2, que o acabamento usa');
  const programas = new Map(), TEX = ['uC', 'uK', 'uT', 'uC2', 'uK2', 'uT2', 'uM'];
  const tex = TEX.map((_, i) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    return t;
  });
  function programa(ac) {
    if (programas.has(ac)) return programas.get(ac);
    const sh = (tipo, src) => { const x = gl.createShader(tipo); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(`acabamento "${ac.nome || 'seu'}": ${gl.getShaderInfoLog(x)}`); return x; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nout vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p;gl_Position=vec4(p*2.-1.,0.,1.);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, montarShader(ac)));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const lugar = new Map(), q = { p, u: n => { if (!lugar.has(n)) lugar.set(n, gl.getUniformLocation(p, n)); return lugar.get(n); } };
    programas.set(ac, q);
    return q;
  }
  /* o que um plano pode mudar na impressão, a cada quadro: X.quadro.mascara = g => {...}, X.quadro.desliza = [x, y]...
     mascara: pinta de branco, em pixels do vídeo, onde aparece o SEGUNDO mundo · clarao 0 a 1 vira papel
     acabamento: troca só neste quadro · desliza: arrasta a trama da sombra junto com a câmera · periodo: distância entre as linhas · ajuste: botões do acabamento */
  const quadro = {};
  let raizAtual = null;
  function imprime(t, fn, op = {}) {
    if (palco.anota) palco.anota('chapas');
    Object.assign(quadro, { mascara: null, clarao: 0, desliza: [0, 0], periodo: 13, ajuste: {}, acabamento: base, tinta: TINTA, papel: paleta.papel }, op);
    const ac = typeof quadro.acabamento === 'string' ? ACABAMENTOS[quadro.acabamento] : quadro.acabamento;
    if (!ac) throw Error(`acabamento "${quadro.acabamento}" não existe. Use ${Object.keys(ACABAMENTOS).join(', ')}, ou escreva o seu: { nome, papel, tinta, glsl }`);
    TR = tracoDe(ac);
    const passe = i => {
      if (!mundos[i]) mundos[i] = jogo();
      ({ C, K, T } = mundos[i]);
      Object.assign(S, { t, mundo: i, pal: i ? paleta2 : paleta, sem: SEM, m: [1, 0, 0, 1, 0, 0], fora: null, esc: 1, un: 1, luz: LUZ, tinta: quadro.tinta, tinta0: quadro.tinta, tapa: true, silh: 0, rostos: [], base: 'claro', ton: null, tonK: '', prof: 0, corSombra: null, corAr: null, hora: null });
      camera({});
      for (const g of [C, K, T]) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      K.clearRect(0, 0, W, H);
      C.fillStyle = cor('papel'); C.fillRect(0, 0, W, H);
      T.fillStyle = '#000'; T.fillRect(0, 0, W / 4, H / 4);
      fn(i);
    };
    passe(0);
    const { mascara } = quadro;
    if (mascara) {
      passe(1);
      quadro.mascara = mascara;
      M.setTransform(1, 0, 0, 1, 0, 0); M.fillStyle = '#000'; M.fillRect(0, 0, W / 2, H / 2);
      M.setTransform(0.5, 0, 0, 0.5, 0, 0); M.fillStyle = '#fff';
      mascara(M);
      ({ C, K, T } = mundos[0]);
    }
    const { p, u } = programa(ac), sobe = (i, cv, a) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, a); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); };
    gl.useProgram(p);
    for (let i = 0; i < (mascara ? 2 : 1); i++) { sobe(i * 3, mundos[i].C.canvas, false); sobe(i * 3 + 1, mundos[i].K.canvas, true); sobe(i * 3 + 2, mundos[i].T.canvas, false); }
    if (mascara) sobe(6, M.canvas, false);
    TEX.forEach((n, i) => gl.uniform1i(u(n), i));
    gl.viewport(0, 0, W, H);
    const poe = (n, v) => (typeof v === 'string' ? gl.uniform3f(u(n), ...rgb(paleta[v] || v).map(x => x / 255)) : gl.uniform1f(u(n), v));
    poe('tinta', quadro.tinta); poe('papel', quadro.papel);
    gl.uniform2f(u('desliza'), ...quadro.desliza);
    poe('batida', TR.ferve ? floor(t * TR.ferve) % 4 : 0); poe('dois', mascara ? 1 : 0); poe('periodo', quadro.periodo); poe('clarao', quadro.clarao);
    for (const [k, v] of Object.entries({ ...ac.ajuste, ...o.ajuste, ...quadro.ajuste })) if (ac.ajuste && k in ac.ajuste) poe(k, v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  }
  const X = {
    W, H, S, cam, quadro, tela, paleta, acabamento: base.nome || 'próprio',
    /* uma tela só para o vídeo inteiro: ponha em "fundo" e deixe as cenas chamarem X.imprime */
    fundo: async raiz => { raiz.append(tela); return () => {}; },
    em: raiz => (raizAtual !== raiz && (raiz.append(tela), (raizAtual = raiz)), X),
    hash, ru, rs, clamp, lerp, TAU, PI,
    cor, mistura, escuro, claro, p2, com, dobra, enverga, curva, elipse, ret, retR, retas,
    forma, dentro, risco, golpes, mancha, pinta, tom, sombraDe, sombraNaPele, clareia, tomTela, letra, largura,
    camera, P3, em3, noAr, comTon, tinge, pol3, risco3, parede, ocupa, imprime, anota: palco.anota || (() => {}), traco: () => TR,
    chapa: n => ({ cor: C, traco: K, sombra: T }[n]),
  };
  /* do que as coisas são feitas (materiais.js) e onde elas estão (cenario.js) */
  X.risca = (await import('./materiais.js')).materiais(X);
  /* gente e bicho montados sobre estas chapas: X.figura.ficha({...}) em figura.js */
  X.figura = (await import('./figura.js')).figura(X);
  X.cenario = (await import('./cenario.js')).cenario(X);
  return X;
}
