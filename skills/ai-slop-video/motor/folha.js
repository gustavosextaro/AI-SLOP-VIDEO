/* Folha do personagem (model sheet): a mesma ficha em pose de herói, silhueta, giro, tamanhos, gestos e caras. */
const { createCanvas } = require('@napi-rs/canvas');
const { criarTela2d } = require('./tela2d');
const { criarPersonagem2d } = require('./personagem2d');
const { criar3dLiso } = require('./liso');
const { criarPersonagem3d } = require('./personagem3d');
const { gesto } = require('./atuacao');
const { matriz, mul, ap } = require('./tresd');
const { numeros } = require('./volume2d');

const W = 2160, H = 2920;
const GESTOS = ['fala', 'aponta', 'mostra', 'tchau', 'comemora', 'da-de-ombros', 'cintura', 'pensa', 'encolhe', 'mao-na-cara'],
  CARAS = ['sorriso', 'riso', 'feliz', 'espanto', 'medo', 'duvida', 'deboche', 'bravo', 'triste', 'choro'],
  PAR = { fala: 'sorriso', aponta: 'deboche', mostra: 'sorriso', tchau: 'feliz', comemora: 'feliz', 'da-de-ombros': 'duvida', cintura: 'deboche', pensa: 'duvida', encolhe: 'medo', 'mao-na-cara': 'pasmo' };

/* As duas câmeras têm a mesma cara:
   medir(pose) → { x0, x1, y0, y1 } do que foi desenhado de fato, nas medidas da ficha, com y para cima e o chão em 0
   inteiro(pose, w, h, quadro) → canvas transparente; quadro = { x, y, vao }: centro e altura vista
   rosto(pose, w, h) → só o rosto */
function camera2d(ficha, t) {
  const LADO = 800;
  let P0 = null;
  const nova = (w, h) => { const S = criarTela2d(w, h); return [S, criarPersonagem2d(S, ficha)]; };
  return {
    medir(P) {
      P0 = P0 || nova(LADO, LADO);
      const [S, q] = P0,
        braco = Math.max(0, ...ficha.partes.map(p => (p.membro ? p.membro.alcance * 1.3 + Math.abs((p.em || [0])[0]) * 2 : 0))),
        esc = LADO / (2.3 * Math.max(q.altura, (ficha.largura || 0) * 0.7, braco));
      S.comeca();
      q.desenhar(P, { x: LADO / 2, y: LADO * 0.75, esc, sombra: false }, t);
      // só o que é opaco conta: a sombra em volta fica de fora
      const d = S.canvas.getContext('2d').getImageData(0, 0, LADO, LADO).data, m = [LADO, 0, LADO, 0];
      for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) if (d[(y * LADO + x) * 4 + 3] > 140) { m[0] = Math.min(m[0], x); m[1] = Math.max(m[1], x); m[2] = Math.min(m[2], y); m[3] = Math.max(m[3], y); }
      return { x0: (m[0] - LADO / 2) / esc, x1: (m[1] + 1 - LADO / 2) / esc, y0: (LADO * 0.75 - m[3] - 1) / esc, y1: (LADO * 0.75 - m[2]) / esc };
    },
    inteiro(P, w, h, { x, y, vao }) {
      const [S, q] = nova(w, h), esc = h / vao;
      q.desenhar(P, { x: w / 2 - x * esc, y: h / 2 + y * esc, esc }, t);
      return S.canvas;
    },
    rosto(P, w, h) {
      const [S, q] = nova(w, h), Q = { ...P, pula: 0 };
      q.desenhar(Q, { x: 0, y: 0, esc: 1 }, t);
      const [x, y] = q.ponto('rosto'), esc = h / (q.altura * (ficha.perto || 0.62));
      S.comeca();
      q.desenhar(Q, { x: w / 2 - x * esc, y: h / 2 - y * esc, esc, sombra: false }, t);
      return S.canvas;
    },
  };
}
function camera3d(ficha, t) {
  let P0 = null;
  const FOV = 28, T = Math.tan((FOV * Math.PI) / 360);
  const nova = (w, h) => { const S = criarTela2d(w, h), D = criar3dLiso(S, { escala: 1 }); return [S, D, criarPersonagem3d(D, ficha)]; };
  const foto = ([S, D, q], P, c, vao) => {
    const alt = q.altura, d = vao / 2 / T;
    Object.assign(D.luz.sol, { dir: [-0.48, 0.74, 0.52], forca: 1.45, cor: [1, 0.95, 0.88], suave: 0.06 });
    D.luz.contra = { dir: [0.55, 0.45, -1], cor: '#dfeaff', forca: 1.4 };
    D.luz.exposicao = 0.86;
    D.luz.raio = Math.max(alt, ficha.largura || 0) * 1.4;
    D.luz.centro = [0, alt / 2, 0];
    Object.assign(D.cam, { pos: [c[0], c[1] + d * 0.06, c[2] + d], alvo: c, fov: FOV, sx: 0.5, sy: 0.5 });
    D.desenhar();
    return S.canvas;
  };
  return {
    medir(P) {
      P0 = P0 || nova(16, 16);
      const q = P0[2], m = { x0: 9, x1: -9, y0: 9, y1: -9 };
      q.desenhar(P, {}, t);
      const anda = (n, M) => {
        if (!n.visivel) return;
        const A = mul(M, matriz(n));
        if (n.geo && n.mat.alfa > 0.3) for (const v of n.geo.v) { const [x, y] = ap(A, v); m.x0 = Math.min(m.x0, x); m.x1 = Math.max(m.x1, x); m.y0 = Math.min(m.y0, y); m.y1 = Math.max(m.y1, y); }
        n.filhos.forEach(f => anda(f, A));
      };
      anda(q.no, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
      return m;
    },
    inteiro(P, w, h, { x, y, vao }) {
      const L = nova(w, h);
      L[2].desenhar(P, {}, t);
      return foto(L, P, [x, y, 0], vao * 1.04); // folga: o que vem para a frente parece maior
    },
    rosto(P, w, h) {
      const L = nova(w, h);
      L[2].desenhar(P, {}, t);
      return foto(L, P, L[2].ponto('rosto'), L[2].altura * (ficha.perto || 0.62));
    },
  };
}
/* as cores da ficha que mais aparecem no desenho pronto */
function paleta(ficha, imagem) {
  const cores = [];
  JSON.stringify(ficha, (k, v) => {
    if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) && v.toLowerCase() !== '#ffffff' && !cores.includes(v.toLowerCase())) cores.push(v.toLowerCase());
    return typeof v === 'function' ? undefined : v;
  });
  const { width: w, height: h } = imagem, d = imagem.getContext('2d').getImageData(0, 0, w, h).data,
    // o tom pesa mais que o claro e escuro, porque a luz muda o segundo
    jeito = ([r, g, b]) => { const s = r + g + b + 30; return [(r / s) * 3, (g / s) * 3, (b / s) * 3, s / 900]; },
    J = cores.map(c => jeito(numeros(c))), conta = cores.map(() => 0);
  for (let i = 0; i < d.length; i += 4 * 7) {
    if (d[i + 3] < 200 || Math.min(d[i], d[i + 1], d[i + 2]) > 244) continue;
    const q = jeito([d[i], d[i + 1], d[i + 2]]);
    let k = 0, m = 9;
    J.forEach((c, n) => { const x = Math.hypot(...c.map((v, a) => v - q[a])); if (x < m) { m = x; k = n; } });
    conta[k]++;
  }
  const soma = conta.reduce((a, v) => a + v, 0),
    ordem = cores.map((c, i) => i).filter(i => conta[i] > soma * 0.001).sort((a, b) => conta[b] - conta[a]),
    vai = ordem.slice(0, 5), resto = ordem.slice(5),
    vivo = i => { const c = numeros(cores[i]); return 0.3 + (Math.max(...c) - Math.min(...c)) / 255; },
    longe = i => vivo(i) * Math.min(...vai.map(j => Math.hypot(...J[i].map((v, a) => v - J[j][a]))));
  // a sexta é o acento: pouca área, mas a mais viva e diferente das outras
  if (resto.length) vai.push(resto.sort((a, b) => longe(b) - longe(a))[0]);
  return { total: cores.length, usadas: vai.map(i => cores[i]) };
}
function folha(ficha) {
  const T = criarTela2d(W, H),
    g = T.ctx,
    cam = (ficha.tipo === '3d' ? camera3d : camera2d)(ficha, 1.1),
    avisos = [],
    sub = (s, x, y, tam = 26, cor = '#6d6680') => T.texto(s, x, y, { tam, cor, al: 'c' }),
    caixa = (x, y, w, h, cor = '#ffffff') => T.ret(x, y, w, h, { r: 28, cor }),
    b = ficha.base || {},
    neutro = gesto(b.gesto || 'solto', 1.1, b.cara || 'sorriso', { pisca: 0, ...b.muda }),
    /* altura vista que faz a pose caber em w × h, com respiro */
    vaoDe = (m, w, h) => Math.max((m.y1 - m.y0) / 0.9, ((m.x1 - m.x0) / 0.9) * (h / w)),
    cabe = (P, w, h, m = cam.medir(P)) => cam.inteiro(P, w, h, { x: (m.x0 + m.x1) / 2, y: (m.y0 + m.y1) / 2, vao: vaoDe(m, w, h) });
  T.fundo('#ece8f1');
  T.texto(ficha.nome || 'personagem', 60, 104, { tam: 72, fonte: 'titulo', cor: '#241d38', max: 1100 });
  if (ficha.frase) T.texto(ficha.frase, 60, 156, { tam: 32, cor: '#6d6680', max: 1100 });
  /* herói */
  caixa(40, 190, 900, 1010, '#ffffff');
  const heroi = cabe(neutro, 900, 1010);
  g.drawImage(heroi, 40, 190);
  /* a medida escrita na ficha manda no tamanho da mão ao rosto, no pulo e no aviso de corte: precisa bater com o desenho */
  const real = cam.medir(gesto('solto', 1.1, 'sorriso', { pisca: 0 })), casas = ficha.tipo === '3d' ? 2 : 0;
  for (const [nome, v, min, max] of [['altura', real.y1 - (ficha.voa ? real.y0 : Math.max(0, real.y0)), 0.82, 1.3], ['largura', real.x1 - real.x0, 0.75, 1.3]]) {
    const dito = ficha[nome] || (nome === 'altura' ? (ficha.tipo === '3d' ? 1.6 : 600) : 0);
    if (dito && (v / dito < min || v / dito > max)) avisos.push(`${nome}: a ficha diz ${dito}, mas o desenho tem ${v.toFixed(casas)}${nome === 'altura' ? ' (antena fina não conta; chifre e cabelo alto contam)' : ' com os braços soltos'}`);
  }
  /* silhueta: se não dá para saber quem é só pela sombra, o desenho não está pronto */
  const sil = cabe(ficha.base ? neutro : gesto('aponta', 1.1, 'sorriso'), 560, 540), q = createCanvas(560, 540), qc = q.getContext('2d');
  qc.drawImage(sil, 0, 0);
  // a sombra do chão e a do adesivo não fazem parte da forma
  const px = qc.getImageData(0, 0, 560, 540);
  for (let i = 0; i < px.data.length; i += 4) px.data.set([36, 29, 56, Math.max(0, Math.min(255, (px.data[i + 3] - 140) * 2.4))], i);
  qc.putImageData(px, 0, 0);
  caixa(970, 190, 560, 600);
  g.drawImage(q, 970, 190);
  sub('silhueta', 1250, 770);
  /* giro */
  const lados = [-1, 1].map(v => cam.medir({ ...neutro, vira: v })), vaoLado = Math.max(...lados.map(m => vaoDe(m, 270, 540)));
  [-1, 1].forEach((v, i) => {
    const m = lados[i];
    caixa(1560 + i * 290, 190, 270, 600);
    g.drawImage(cam.inteiro({ ...neutro, vira: v }, 270, 540, { x: (m.x0 + m.x1) / 2, y: (m.y0 + m.y1) / 2, vao: vaoLado }), 1560 + i * 290, 190);
    sub(v < 0 ? 'vira: -1' : 'vira: 1', 1695 + i * 290, 770);
  });
  /* tamanho de celular e fundos: precisa ler pequeno e saltar do claro, do escuro e da cor */
  const pequeno = cabe(neutro, 480, 480);
  ['#ffffff', '#2a2440', '#7fd0a0', '#ff9a5c'].forEach((c, i) => {
    const x = 970 + i * 290;
    caixa(x, 820, 270, 250, c);
    g.drawImage(pequeno, x + 8, 845, 200, 200);
    g.drawImage(pequeno, x + 200, 990, 62, 62);
  });
  /* paleta */
  const { total, usadas } = paleta(ficha, heroi);
  usadas.forEach((c, i) => T.circ(1010 + i * 80, 1136, 32, { cor: c, borda: '#ffffff', larg: 6 }));
  if (total > 9) avisos.push(`${total} cores na ficha. Três principais e um acento prendem mais o olho; junte as parecidas`);
  /* gestos: todos na mesma escala, para comparar, e com lugar para o braço inteiro */
  const poses = GESTOS.map(n => gesto(n, n === 'comemora' ? 0.8 : 1.1, PAR[n], { pisca: 0 })),
    med = poses.map(cam.medir),
    [gw, gh] = [398, 300],
    chao = Math.min(...med.map(m => m.y0)), topo = Math.max(...med.map(m => m.y1)),
    vao = Math.max(...med.map(m => vaoDe({ ...m, y0: chao, y1: topo }, gw, gh)));
  GESTOS.forEach((n, i) => {
    const x = 40 + (i % 5) * 418, y = 1230 + Math.floor(i / 5) * 350, m = med[i];
    caixa(x, y, gw, 335);
    g.drawImage(cam.inteiro(poses[i], gw * 1.5, gh * 1.5, { x: (m.x0 + m.x1) / 2, y: (chao + topo) / 2, vao }), x, y, gw, gh);
    sub(n, x + gw / 2, y + 322, 24);
  });
  /* caras */
  CARAS.forEach((n, i) => {
    const x = 40 + (i % 5) * 418, y = 1935 + Math.floor(i / 5) * 480;
    caixa(x, y, 398, 460);
    g.save();
    g.beginPath();
    g.roundRect(x, y, 398, 460, 28);
    g.clip();
    g.drawImage(cam.rosto(gesto('solto', 1.1, n, { pisca: 0 }), 398, 460), x, y);
    g.restore();
    T.ret(x + 14, y + 14, T.medir(n, 24) + 32, 42, { r: 21, cor: '#241d38cc' });
    T.texto(n, x + 30, y + 43, { tam: 24, cor: '#ffffff' });
  });
  return { imagem: T.canvas, avisos };
}
module.exports = { folha };
