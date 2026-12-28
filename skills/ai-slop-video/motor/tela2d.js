/* Superfície 2D em 1080×1920 com bordas suaves: vetores, texto, máscaras, sombras, fotos e clipes.
   "ctx" é um Canvas 2D comum. As funções abaixo são atalhos para o que mais se usa.
   Referência com exemplos: referencias/desenho-2d.md */
const path = require('path');
const { createCanvas, GlobalFonts, Path2D } = require('@napi-rs/canvas');
const { clamp, smooth } = require('./util');
const FONTES = path.join(__dirname, 'fontes');
const PRONTAS = { titulo: 'Poppins-ExtraBold.ttf', texto: 'Poppins-SemiBold.ttf', redonda: 'LilitaOne-Regular.ttf' };

function criarTela2d(W = 1080, H = 1920) {
  const c = createCanvas(W, H),
    ctx = c.getContext('2d'),
    p = createCanvas(W, H),
    pc = p.getContext('2d'),
    familias = {};
  let decor = 0;
  const S = { tipo: 'tela2d', W, H, escala: 1080 / W, canvas: c, ctx, anotar: null };

  /* ---- ligação com o motor ---- */
  const comeca = () => {
    ctx.reset ? ctx.reset() : ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);
    decor = 0;
  };
  const guardar = () => {
    pc.clearRect(0, 0, W, H);
    pc.drawImage(c, 0, 0);
  };
  function transicao(tipo, u) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    if (tipo === 'varredura') {
      if (u < 1) {
        ctx.beginPath();
        ctx.moveTo(u * W * 1.4, 0);
        ctx.lineTo(W * 1.5, 0);
        ctx.lineTo(W * 1.5, H);
        ctx.lineTo(u * W * 1.4 - 0.4 * W, H);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(p, 0, 0);
      }
    } else if (tipo === 'reticula') {
      ctx.globalAlpha = 1 - u;
      ctx.drawImage(p, 0, 0);
    } else if (tipo === 'clarao') {
      if (u < 0.5) ctx.drawImage(p, 0, 0);
      ctx.globalAlpha = 1 - Math.abs(u * 2 - 1);
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, W, H);
    } else if (tipo === 'iris') {
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(W / 2, H * 0.45, u * u * 1300, 0, 7, true);
      ctx.clip();
      ctx.drawImage(p, 0, 0);
    } else {
      ctx.restore();
      throw Error('transição desconhecida: ' + tipo);
    }
    ctx.restore();
  }
  const bytes = () => {
    const d = ctx.getImageData(0, 0, W, H).data;
    return Buffer.from(d.buffer, d.byteOffset, d.byteLength);
  };
  /* todo texto escrito pela cena é anotado para a conferência, inclusive com ctx.fillText */
  for (const f of ['fillText', 'strokeText']) {
    const original = ctx[f].bind(ctx);
    ctx[f] = (s, x, y, ...r) => {
      if (S.anotar && ctx.globalAlpha > 0.35 && String(s).trim()) {
        const m = ctx.measureText(s),
          T = ctx.getTransform(),
          P = [
            [x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent],
            [x + m.actualBoundingBoxRight, y - m.actualBoundingBoxAscent],
            [x - m.actualBoundingBoxLeft, y + m.actualBoundingBoxDescent],
            [x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent],
          ].map(([a, b]) => [T.a * a + T.c * b + T.e, T.b * a + T.d * b + T.f]),
          X = P.map(q => q[0]),
          Y = P.map(q => q[1]),
          q = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)];
        if (q[2] > 0 && q[3] > 0 && q[0] < W && q[1] < H) S.anotar(...q, String(s), decor > 0);
      }
      return original(s, x, y, ...r);
    };
  }

  /* ---- atalhos de desenho ---- */
  /* fonte(nome, arquivo): registra uma .ttf/.otf. Já existem 'titulo', 'texto' e 'redonda'. */
  const fonte = (nome, arquivo) => {
    const f = 'T_' + path.basename(arquivo).replace(/\W/g, '');
    if (!GlobalFonts.registerFromPath(arquivo, f)) throw Error('não consegui ler a fonte ' + arquivo);
    return (familias[nome] = f);
  };
  for (const [n, a] of Object.entries(PRONTAS)) fonte(n, path.join(FONTES, a));
  const usa = (nome, tam) => {
    if (!familias[nome]) throw Error(`fonte "${nome}" não existe: ${Object.keys(familias).join(', ')}`);
    ctx.font = `${tam}px ${familias[nome]}`;
  };
  const medir = (s, tam = 64, f = 'texto') => {
    usa(f, tam);
    return ctx.measureText(s).width;
  };
  function comSombra(o, fn) {
    if (!o) return fn();
    const q = o === true ? {} : o;
    ctx.save();
    ctx.shadowColor = q.cor || '#00000040';
    ctx.shadowBlur = q.borrao === undefined ? 28 : q.borrao;
    ctx.shadowOffsetX = q.x || 0;
    ctx.shadowOffsetY = q.y === undefined ? 12 : q.y;
    fn();
    ctx.restore();
  }
  /* preenche e contorna um caminho já aberto no ctx, ou um Path2D */
  function pinta(o, P) {
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    if (o.cor)
      comSombra(o.sombra, () => {
        ctx.fillStyle = o.cor;
        P ? ctx.fill(P, o.regra || 'nonzero') : ctx.fill(o.regra || 'nonzero');
      });
    if (o.borda) {
      ctx.strokeStyle = o.borda;
      ctx.lineWidth = o.larg || 6;
      P ? ctx.stroke(P) : ctx.stroke();
    }
    ctx.restore();
  }
  function texto(s, x, y, o = {}) {
    s = String(s);
    const f = o.fonte || 'texto';
    let tam = o.tam || 64;
    const w0 = medir(s, tam, f);
    if (o.max && w0 > o.max) tam *= o.max / w0;
    ctx.save();
    usa(f, tam);
    ctx.textAlign = { c: 'center', r: 'right' }[o.al] || 'left';
    ctx.lineJoin = 'round';
    if (o.contorno) {
      ctx.strokeStyle = o.contorno;
      ctx.lineWidth = o.larg || tam * 0.22;
      ctx.strokeText(s, x, y);
    }
    comSombra(o.sombra, () => {
      ctx.fillStyle = o.cor || '#1d1d28';
      ctx.fillText(s, x, y);
    });
    ctx.restore();
    return Math.min(w0, o.max || w0);
  }
  /* texto em várias linhas dentro de uma largura; devolve a altura usada */
  function bloco(s, x, y, larg, o = {}) {
    const tam = o.tam || 48,
      passo = tam * (o.entre || 1.25),
      L = [''];
    usa(o.fonte || 'texto', tam);
    for (const p of String(s).split(/\s+/)) {
      const t = L.at(-1) ? L.at(-1) + ' ' + p : p;
      if (ctx.measureText(t).width > larg && L.at(-1)) L.push(p);
      else L[L.length - 1] = t;
    }
    L.forEach((l, i) => texto(l, x, y + i * passo, { ...o, max: larg }));
    return L.length * passo;
  }
  function ret(x, y, w, h, o = {}) {
    if (w <= 0 || h <= 0) return;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(o.r || 0, w / 2, h / 2));
    pinta(o);
  }
  function circ(x, y, r, o = {}) {
    if (r <= 0) return;
    ctx.beginPath();
    ctx.ellipse(x, y, r, o.ry || r, o.rot || 0, 0, Math.PI * 2);
    pinta(o);
  }
  const pontos = (P, o) => (o.suave ? smooth(o.fechada ? [...P, P[0]] : P, 12) : P);
  /* linha pelos pontos; ate 0..1 desenha só o começo dela (traço que se forma) */
  function linha(P, o = {}) {
    let q = pontos(P, o);
    if (o.fechada && !o.suave) q = [...q, q[0]];
    const c = [0];
    for (let i = 1; i < q.length; i++) c.push(c[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    const fim = c.at(-1) * clamp(o.ate === undefined ? 1 : o.ate);
    if (fim <= 0) return q[0];
    let i = 1;
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = o.cor || '#1d1d28';
    ctx.lineWidth = o.larg || 8;
    if (o.traco) ctx.setLineDash(o.traco);
    ctx.beginPath();
    ctx.moveTo(...q[0]);
    while (i < q.length - 1 && c[i] < fim) ctx.lineTo(...q[i++]);
    const u = clamp((fim - c[i - 1]) / (c[i] - c[i - 1] || 1)),
      a = q[i - 1],
      b = q[i],
      e = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    ctx.lineTo(...e);
    comSombra(o.sombra, () => ctx.stroke());
    if (o.ponta) {
      const g = Math.atan2(b[1] - a[1], b[0] - a[0]),
        t = (o.larg || 8) * 2.6;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(e[0] + Math.cos(g) * t, e[1] + Math.sin(g) * t);
      ctx.lineTo(e[0] + Math.cos(g + 2.3) * t, e[1] + Math.sin(g + 2.3) * t);
      ctx.lineTo(e[0] + Math.cos(g - 2.3) * t, e[1] + Math.sin(g - 2.3) * t);
      ctx.closePath();
      ctx.fillStyle = o.cor || '#1d1d28';
      ctx.fill();
    }
    ctx.restore();
    return e;
  }
  /* forma fechada pelos pontos */
  function area(P, o = {}) {
    ctx.beginPath();
    pontos(P, { ...o, fechada: true }).forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q)));
    ctx.closePath();
    pinta(o);
  }
  /* anel de progresso: v de 0 a 1, começando no alto */
  function anel(x, y, r, v, o = {}) {
    ctx.save();
    ctx.lineWidth = o.larg || 28;
    ctx.lineCap = 'round';
    if (o.fundo) {
      ctx.strokeStyle = o.fundo;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.stroke();
    }
    if (v > 0) {
      ctx.strokeStyle = o.cor || '#2f6fed';
      ctx.beginPath();
      ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(v));
      ctx.stroke();
    }
    ctx.restore();
  }
  /* desenho em formato de caminho SVG (atributo "d"), com posição, escala e giro */
  function caminho(d, o = {}) {
    grupo({ x: o.x || 0, y: o.y || 0, esc: o.esc, rot: o.rot }, () => pinta(o, new Path2D(d)));
  }
  /* tudo que fn desenhar é movido, aumentado, girado ou fica transparente em conjunto */
  function grupo(o, fn) {
    ctx.save();
    ctx.translate(o.x || 0, o.y || 0);
    if (o.rot) ctx.rotate(o.rot);
    if (o.esc !== undefined) Array.isArray(o.esc) ? ctx.scale(...o.esc) : ctx.scale(o.esc, o.esc);
    if (o.alfa !== undefined) ctx.globalAlpha *= clamp(o.alfa);
    try {
      fn();
    } finally {
      ctx.restore();
    }
  }
  /* mascara(P => P.arc(...), fn): fn só aparece dentro da forma */
  function mascara(forma, fn) {
    const P = new Path2D();
    forma(P);
    ctx.save();
    ctx.clip(P);
    try {
      fn();
    } finally {
      ctx.restore();
    }
  }
  /* brilho: o que fn desenha ganha um halo de luz (neon, coração, faísca) */
  let aux = null,
    prof = 0;
  const folhas = []; // uma por nível: brilho dentro de brilho não apaga o de fora
  function brilho(raio, forca, fn) {
    if (!aux) aux = createCanvas(W, H);
    const g = aux.getContext('2d');
    // desenha fn à parte, para borrar só ela
    const copia = (folhas[prof] = folhas[prof] || createCanvas(W, H)),
      cg = copia.getContext('2d');
    cg.clearRect(0, 0, W, H);
    cg.drawImage(c, 0, 0);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.restore();
    prof++;
    try {
      fn();
    } finally {
      prof--;
    }
    g.clearRect(0, 0, W, H);
    g.drawImage(c, 0, 0);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(copia, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = `blur(${raio}px)`;
    ctx.globalAlpha = clamp(forca);
    ctx.drawImage(aux, 0, 0);
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(aux, 0, 0);
    ctx.restore();
  }
  const paradas = (g, cores) => {
    cores.forEach((k, i) => (Array.isArray(k) ? g.addColorStop(k[0], k[1]) : g.addColorStop(i / (cores.length - 1 || 1), k)));
    return g;
  };
  /* degradês para usar no lugar de uma cor */
  const degrade = (x0, y0, x1, y1, cores) => paradas(ctx.createLinearGradient(x0, y0, x1, y1), cores);
  const degradeRadial = (x, y, r, cores) => paradas(ctx.createRadialGradient(x, y, 0, x, y, r), cores);
  const fundo = cor => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = cor;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  };
  /* tela(w, h, fn): desenha uma vez numa folha à parte e devolve a imagem para reutilizar. fn recebe o ctx dela */
  const tela = (w, h, fn) => {
    const q = createCanvas(w, h);
    fn(q.getContext('2d'));
    return q;
  };
  /* texto que faz parte do cenário (placa, embalagem) e não precisa ser lido: a conferência não o cobra */
  const decorativo = fn => {
    decor++;
    try {
      fn();
    } finally {
      decor--;
    }
  };
  return Object.assign(S, {
    comeca, guardar, transicao, bytes, fonte, medir, texto, bloco, ret, circ, linha, area, anel, caminho, grupo, mascara, brilho, degrade, degradeRadial, fundo, tela, decorativo,
  });
}
module.exports = { criarTela2d };
