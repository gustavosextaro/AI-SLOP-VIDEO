/* Ranking em faixas: cartum de contorno preto que "ferve" (o traço treme 8 vezes por segundo), tabela de S a F que
   lembra sozinha o que já foi julgado e uma apresentadora própria, a capivara juíza. Peças explicadas em kit.md. */
const { Path2D } = require('@napi-rs/canvas');
module.exports = motor => {
  const S = motor.criarTela2d(),
    { ctx } = S,
    { clamp, lerp, ease, back, lin, ramp, hash, smooth } = motor,
    Z = motor.zonaEm(1),
    CX = (Z.x0 + Z.x1) / 2,
    TAU = Math.PI * 2;
  const COR = {
    tinta: '#17131c', papel: '#fffdf5', noite: '#24212b', capivara: '#b9783f', capivaraEscura: '#7d4a26', pele: '#ffd9b8',
    vermelho: '#ff5a5f', laranja: '#ffa14a', amarelo: '#ffe45c', verde: '#5be07a', azul: '#5ab4ff', rosa: '#f07cf0', ceu: '#a9d8ff',
  };
  const FAIXAS = [
    { letra: 'S', cor: COR.vermelho }, { letra: 'A', cor: COR.laranja }, { letra: 'B', cor: COR.amarelo },
    { letra: 'C', cor: COR.verde }, { letra: 'D', cor: COR.azul }, { letra: 'F', cor: COR.rosa },
  ];
  const faixaDe = l => FAIXAS.find(f => f.letra === l) || (() => { throw Error(`faixa "${l}" não existe: ${FAIXAS.map(f => f.letra).join(', ')}`); })();

  /* ---------- traço que ferve ---------- */
  let ferv = 0;
  const ferver = t => { ferv = Math.floor(t * 8) % 5; };
  const treme = (P, a) => P.map((p, i) => [p[0] + (hash(i * 3.7 + ferv * 11.3 + P.length) - 0.5) * a, p[1] + (hash(i * 5.1 + ferv * 7.9 + P.length + 40) - 0.5) * a]);
  function forma(P, o = {}) {
    const a = o.tremor === undefined ? 5 : o.tremor,
      larg = o.larg === undefined ? 9 : o.larg,
      q = treme(P, a),
      L = o.suave === false ? q : smooth([...q, q[0]], 8),
      C = new Path2D();
    L.forEach((p, i) => (i ? C.lineTo(...p) : C.moveTo(...p)));
    C.closePath();
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    if (o.cor) {
      ctx.fillStyle = o.cor;
      ctx.fill(C);
    }
    if (o.dentro || o.sombra) {
      ctx.save();
      ctx.clip(C);
      if (o.dentro) o.dentro();
      if (o.sombra) {
        const v = o.sombra === true ? 18 : o.sombra,
          R = new Path2D();
        R.rect(-3000, -3000, 6000, 6000);
        R.addPath(C);
        ctx.translate(-v, -v * 0.7);
        ctx.fillStyle = '#17131c26';
        ctx.fill(R, 'evenodd');
      }
      ctx.restore();
    }
    if (larg) {
      ctx.strokeStyle = o.borda || COR.tinta;
      ctx.lineWidth = larg;
      ctx.stroke(C);
    }
    ctx.restore();
  }
  const bola = (x, y, rx, ry = rx, o = {}) =>
    forma([...Array(9)].map((_, i) => [x + Math.cos((i * TAU) / 9 + 0.3) * rx, y + Math.sin((i * TAU) / 9 + 0.3) * ry]), { tremor: Math.min(5, rx * 0.09), ...o });
  const caixa = (x, y, w, h, o = {}) => {
    const g = o.torto || 0;
    forma([[x + g, y], [x + w / 2, y - g / 2], [x + w - g, y + g / 2], [x + w, y + h / 2], [x + w + g / 2, y + h], [x + w / 2, y + h + g / 3], [x, y + h - g / 2], [x + g / 3, y + h / 2]], { suave: false, ...o });
  };
  function risco(P, o = {}) {
    const L = treme(P, o.tremor === undefined ? 4 : o.tremor);
    if (o.contorno) S.linha(L, { suave: true, larg: (o.larg || 9) + 16, cor: o.contorno, ate: o.ate });
    S.linha(L, { suave: true, larg: 9, cor: COR.tinta, ...o });
  }

  /* ---------- rosto, braço, elenco ---------- */
  function olhos(x, y, e, o = {}) {
    const tipo = o.tipo || 'normal',
      [ox, oy] = o.olhar || [0, 0],
      d = (o.junto || 40) * e,
      R = (tipo === 'arregalado' ? 38 : 30) * e,
      pal = tipo === 'arregalado' ? 0 : o.palpebra === undefined ? 0 : o.palpebra;
    for (const s of [-1, 1]) {
      const px = x + s * d;
      if (tipo === 'x') {
        risco([[px - 18 * e, y - 18 * e], [px + 18 * e, y + 18 * e]], { larg: 9 * e });
        risco([[px + 18 * e, y - 18 * e], [px - 18 * e, y + 18 * e]], { larg: 9 * e });
      } else if (tipo === 'feliz') risco([[px - 22 * e, y + 8 * e], [px, y - 14 * e], [px + 22 * e, y + 8 * e]], { larg: 9 * e });
      else {
        bola(px, y, R, R * 1.12, { cor: '#ffffff', larg: 7 * e, tremor: 2 });
        if (tipo === 'estrela') estrela(px, y, R * 0.8, COR.amarelo, 5 * e);
        else {
          const p = tipo === 'arregalado' ? 9 : 13;
          S.circ(px + ox * 13 * e, y + oy * 14 * e, p * e, { cor: COR.tinta });
          S.circ(px + ox * 13 * e - 4 * e, y + oy * 14 * e - 5 * e, 4 * e, { cor: '#ffffff' });
        }
        if (pal > 0) {
          const h = y - R * 1.12 + R * 2.24 * pal;
          S.mascara(P => P.ellipse(px, y, R, R * 1.12, 0, 0, TAU), () => S.ret(px - R, y - R * 1.3, R * 2, h - y + R * 1.3, { cor: o.pele || COR.pele }));
          risco([[px - R * 1.06, h], [px + R * 1.06, h]], { larg: 8 * e, tremor: 2 });
        }
      }
      if (o.raiva) risco([[px - s * 30 * e, y - (40 - 22 * o.raiva) * e], [px + s * 28 * e, y - (40 + 18 * o.raiva) * e]], { larg: 12 * e });
    }
  }
  function boca(x, y, e, tipo = 'reta') {
    if (tipo === 'fala') tipo = ['aberta', 'reta', 'grito', 'aberta', 'o'][ferv];
    if (tipo === 'reta') risco([[x - 26 * e, y], [x + 26 * e, y - 3 * e]], { larg: 8 * e });
    else if (tipo === 'sorriso') risco([[x - 34 * e, y - 8 * e], [x, y + 14 * e], [x + 34 * e, y - 10 * e]], { larg: 8 * e });
    else if (tipo === 'triste') risco([[x - 28 * e, y + 12 * e], [x, y - 8 * e], [x + 28 * e, y + 12 * e]], { larg: 8 * e });
    else if (tipo === 'torta') risco([[x - 28 * e, y + 6 * e], [x - 6 * e, y - 6 * e], [x + 10 * e, y + 6 * e], [x + 30 * e, y - 4 * e]], { larg: 8 * e });
    else if (tipo === 'riso') forma([[x - 40 * e, y - 12 * e], [x, y - 8 * e], [x + 40 * e, y - 14 * e], [x + 26 * e, y + 24 * e], [x, y + 34 * e], [x - 26 * e, y + 24 * e]], { cor: '#7a1830', larg: 7 * e, tremor: 2, dentro: () => { S.ret(x - 50 * e, y - 24 * e, 100 * e, 22 * e, { cor: '#ffffff' }); S.circ(x, y + 34 * e, 20 * e, { cor: COR.vermelho }); } });
    else if (tipo === 'o' || tipo === 'aberta' || tipo === 'grito') {
      const [a, b] = { o: [11, 13], aberta: [22, 15], grito: [30, 40] }[tipo];
      bola(x, y + b * 0.4 * e, a * e, b * e, { cor: '#7a1830', larg: 7 * e, tremor: 2, dentro: () => tipo !== 'o' && S.circ(x, y + b * 1.35 * e, a * 0.8 * e, { cor: COR.vermelho }) });
    } else throw Error(`boca "${tipo}" não existe: reta, sorriso, riso, triste, torta, o, aberta, grito, fala`);
  }
  /* braço ou perna de borracha, com contorno e mão de luva */
  function membro(a, b, o = {}) {
    const L = o.comp || 220,
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      d = Math.hypot(dx, dy) || 1,
      f = Math.sqrt(Math.max(0, L * L - Math.min(d, L) ** 2)) * 0.62 * (o.dobra === undefined ? 1 : o.dobra),
      m = [(a[0] + b[0]) / 2 - (dy / d) * f, (a[1] + b[1]) / 2 + (dx / d) * f],
      P = smooth(treme([a, m, b], 4), 9),
      larg = o.larg || 40,
      cor = o.cor || COR.pele;
    S.linha(P, { larg: larg + 17, cor: COR.tinta });
    S.linha(P, { larg, cor });
    if (o.manga) {
      const n = Math.max(2, Math.round(P.length * (o.ateManga || 0.45)));
      S.linha(P.slice(0, n), { larg: larg * 1.2 + 17, cor: COR.tinta });
      S.linha(P.slice(0, n), { larg: larg * 1.2, cor: o.manga });
    }
    if (o.mao !== false) {
      const g = Math.atan2(b[1] - m[1], b[0] - m[0]),
        r = larg * 0.68,
        c = o.mao || cor,
        em = (q, w) => [b[0] + Math.cos(g + q) * r * w, b[1] + Math.sin(g + q) * r * w],
        D = o.gesto === 'aponta' ? [[0, 2.5]] : o.gesto === 'punho' ? [] : [[-0.75, 1.6], [0, 1.75], [0.7, 1.6]];
      for (const [q, w] of D) S.linha([b, em(q, w)], { larg: larg * 0.42 + 15, cor: COR.tinta });
      bola(b[0], b[1], r, r, { cor: c, larg: 8, tremor: 2 });
      for (const [q, w] of D) S.linha([b, em(q, w)], { larg: larg * 0.42, cor: c });
    }
  }
  const cotovelo = (s, m, y) => (Math.sign(m[1] - y) || 1) * -s;
  function camisaListrada() {
    for (let i = -5; i < 6; i++) S.linha([[i * 52, -380], [i * 60, 0]], { cor: '#2b2733', larg: 22 });
  }
  /* a apresentadora: x, y = chão entre os pés; 640 de altura com esc 1 */
  function apresentadora(o = {}) {
    const t = o.t || 0,
      v = o.vira ? -1 : 1,
      pulo = Math.sin(t * 5) * 5,
      mE = o.maoE || [-150, -170],
      mD = o.maoD || [170, -190],
      e = o.esc || 1,
      x = o.x || CX,
      y = o.y || 1500;
    motor.registrar('personagem', x - 170 * e, y - 620 * e, x + 180 * e, y + (o.busto ? -200 * e : 10), 'capivara juíza');
    S.grupo({ x, y, esc: [e * v, e], rot: o.rot }, () => {
      if (!o.busto)
        for (const s of [-1, 1]) {
          membro([s * 55, -90], [s * 62, -22], { comp: 90, larg: 50, cor: COR.capivara, mao: false, dobra: 0 });
          forma([[s * 62 - 42, 8], [s * 62 - 40, -24], [s * 62, -38], [s * 62 + 52, -20], [s * 62 + 58, 8]], { cor: '#3a3542', suave: false });
        }
      membro([-92, -300 + pulo], mE, { comp: 250, cor: COR.capivara, manga: '#fffdf5', dobra: cotovelo(-1, mE, -300) * (o.dobraE || 1), gesto: o.gestoE });
      forma([[-88, -335], [0, -352], [88, -335], [122, -230], [138, -110], [104, -56], [0, -46], [-104, -56], [-138, -110], [-122, -230]].map(([a, b]) => [a, b + pulo * 0.6]), { cor: o.roupa || '#fffdf5', sombra: 26, dentro: o.estampa || camisaListrada });
      membro([92, -300 + pulo], mD, { comp: 250, cor: COR.capivara, manga: '#fffdf5', dobra: cotovelo(1, mD, -300) * (o.dobraD || 1), gesto: o.gestoD });
      // apito
      if (o.apito !== false) {
        risco([[-60, -330 + pulo], [-20, -250 + pulo], [30, -330 + pulo]], { larg: 7, cor: COR.vermelho });
        bola(-18, -236 + pulo, 24, 20, { cor: COR.amarelo, larg: 7 });
        caixa(-8, -254 + pulo, 40, 16, { cor: COR.amarelo, larg: 7, tremor: 2 });
      }
      S.grupo({ x: 0, y: -420 + pulo * 1.4, rot: (o.cabeca || 0) + Math.sin(t * 2.3) * 0.025 }, () => {
        bola(-74, -108, 30, 32, { cor: COR.capivaraEscura });
        forma([[-112, -30], [-104, -96], [-48, -132], [34, -130], [104, -112], [158, -74], [170, -8], [150, 56], [92, 84], [0, 88], [-78, 74], [-114, 24]], { cor: COR.capivara, sombra: 24, dentro: () => { for (let i = 0; i < 9; i++) S.linha([[-90 + (i * 47) % 190, 40 - (i * 31) % 90], [-78 + (i * 47) % 190, 46 - (i * 31) % 90]], { cor: '#8f5729', larg: 6 }); } });
        bola(26, -124, 27, 29, { cor: COR.capivara });
        S.circ(28, -120, 13, { cor: COR.capivaraEscura });
        forma([[112, -96], [156, -78], [172, -30], [150, -8], [116, -22], [102, -62]], { cor: '#3b2519', larg: 8, tremor: 3 });
        S.circ(148, -56, 7, { ry: 11, cor: COR.tinta });
        S.circ(126, -50, 6, { ry: 10, cor: COR.tinta });
        S.circ(128, -78, 10, { ry: 5, cor: '#ffffff66' });
        olhos(8, -50, 0.94, { palpebra: 0.42, pele: '#cf8d50', junto: 38, ...o.olhos });
        boca(94, 38, 0.95, o.boca || 'reta');
        if (o.chapeu) o.chapeu();
      });
    });
  }
  const CABELO = {
    espetado: [[-86, -8], [-104, -62], [-70, -70], [-78, -112], [-36, -96], [-18, -136], [14, -100], [52, -128], [56, -86], [96, -84], [84, -10], [58, -48], [0, -60], [-56, -46]],
    coque: [[-86, -4], [-92, -66], [-52, -100], [-40, -146], [0, -164], [40, -146], [52, -100], [92, -66], [86, -4], [60, -52], [0, -68], [-60, -52]],
    longo: [[-92, 90], [-108, 0], [-92, -84], [0, -122], [92, -84], [108, 0], [92, 90], [70, 30], [60, -46], [0, -62], [-60, -46], [-70, 30]],
    careca: null,
  };
  /* figurante das piadas; mesmas medidas da apresentadora */
  function gente(o = {}) {
    const t = o.t || 0,
      pulo = Math.sin(t * 6 + (o.fase || 0)) * 4,
      pele = o.pele || COR.pele,
      roupa = o.roupa || COR.azul,
      calca = o.calca || '#4a5a78',
      mE = o.maoE || [-140, -160],
      mD = o.maoD || [140, -160],
      e = o.esc || 1,
      x = o.x || CX,
      y = o.y || 1500;
    motor.registrar('personagem', x - 120 * e, y - 620 * e, x + 120 * e, y + (o.busto ? -200 * e : 10), 'figurante');
    S.grupo({ x, y, esc: [e * (o.vira ? -1 : 1), e], rot: o.rot }, () => {
      if (!o.busto)
        for (const s of [-1, 1]) {
          const pe = (s < 0 ? o.peE : o.peD) || [s * 52, -14];
          membro([s * 38, -200], [pe[0], pe[1] - 10], { comp: 200, larg: 52, cor: calca, mao: false, dobra: -s * 0.8 });
          forma([[pe[0] - 34, pe[1] + 22], [pe[0] - 34, pe[1] - 14], [pe[0] + 4, pe[1] - 26], [pe[0] + s * 50, pe[1] - 8], [pe[0] + s * 52, pe[1] + 22]], { cor: '#3a3542', suave: false });
        }
      const braco = s => membro([s * 76, -350 + pulo], s < 0 ? mE : mD, { comp: 235, larg: 36, cor: pele, manga: roupa, ateManga: o.manga, dobra: cotovelo(s, s < 0 ? mE : mD, -350), gesto: s < 0 ? o.gestoE : o.gestoD });
      if (o.bracoAtras) braco(-1), braco(1);
      caixa(-26, -420 + pulo, 52, 60, { cor: pele });
      forma([[-70, -380], [0, -372], [70, -380], [98, -330], [92, -230], [88, -170], [0, -160], [-88, -170], [-92, -230], [-98, -330]].map(([a, b]) => [a, b + pulo * 0.6]), { cor: roupa, sombra: 22, dentro: o.estampa });
      if (!o.bracoAtras) braco(-1), braco(1);
      S.grupo({ x: 0, y: -490 + pulo * 1.3, rot: (o.cabeca || 0) + Math.sin(t * 2) * 0.03 }, () => {
        if (o.estilo === 'longo') forma([[-100, 110], [-110, -20], [0, -110], [110, -20], [100, 110]], { cor: o.cabelo || '#8a5a34' });
        for (const s of [-1, 1]) bola(s * 84, 6, 18, 22, { cor: pele });
        forma([[-84, -20], [-66, -86], [0, -108], [66, -86], [84, -20], [76, 48], [40, 88], [0, 94], [-40, 88], [-76, 48]], { cor: pele, sombra: 18 });
        olhos(0, -14, 0.86, { pele, ...o.olhos });
        risco([[2, 14], [12, 28], [0, 31]], { larg: 7 });
        boca(0, 56, 0.85, o.boca || 'reta');
        const H = CABELO[o.estilo || 'espetado'];
        if (H === undefined) throw Error(`estilo "${o.estilo}" não existe: ${Object.keys(CABELO).join(', ')}`);
        if (H) forma(H, { cor: o.cabelo || '#8a5a34', sombra: 14, suave: o.estilo !== undefined && o.estilo !== 'espetado' });
        if (o.chapeu) o.chapeu();
      });
    });
  }

  /* ---------- cenário ---------- */
  function cenario(t, cor = COR.ceu, o = {}) {
    ferver(t);
    S.fundo(S.degrade(0, 0, 0, 1500, [o.alto || '#ffffff', cor]));
    if (o.raios)
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12 + t * 0.25;
        S.area([[CX, 820], [CX + Math.cos(a) * 1700, 820 + Math.sin(a) * 1700], [CX + Math.cos(a + 0.26) * 1700, 820 + Math.sin(a + 0.26) * 1700]], { cor: '#ffffff70' });
      }
    if (o.bolas !== false)
      for (let i = 0; i < 40; i++) S.circ(((i % 5) + (Math.floor(i / 5) % 2) / 2) * 240 + ((t * 26) % 240) - 120, Math.floor(i / 5) * 240 + ((t * 26) % 240) - 120, 26, { cor: '#ffffff3c' });
    if (o.chao) {
      const y = o.y || 1180,
        q = o.inclina || 0;
      forma([[-60, y + q], [540, y], [1140, y - q], [1140, 2000], [540, 2010], [-60, 2000]], { cor: o.chao, suave: false });
      for (let i = 0; i < 7; i++) risco([[60 + i * 160 + hash(i) * 50, y + 60 + hash(i + 3) * 560], [120 + i * 160 + hash(i) * 50, y + 58 + hash(i + 3) * 560]], { cor: '#17131c2e', larg: 8 });
    }
  }

  /* ---------- tabela ---------- */
  const TAB = { x: Z.x0, y: Z.y0 + 14, w: Z.x1 - Z.x0, linha: 122, letra: 142 };
  function cartao(x, y, tam, desenho, o = {}) {
    S.grupo({ x, y, rot: o.rot, esc: o.esc }, () => {
      forma([[-tam / 2, -tam / 2], [0, -tam / 2], [tam / 2, -tam / 2], [tam / 2, 0], [tam / 2, tam / 2], [0, tam / 2], [-tam / 2, tam / 2], [-tam / 2, 0]], { cor: o.cor || COR.papel, suave: false, tremor: 3, larg: Math.max(5, tam * 0.05), dentro: () => S.decorativo(() => S.grupo({ esc: tam / 200 }, desenho)) });
    });
  }
  const casa = (faixa, ordem) => [TAB.x + TAB.letra + 72 + ordem * 118, TAB.y + TAB.linha * (FAIXAS.indexOf(faixaDe(faixa)) + 0.5)];
  /* bancada da juíza: fica na frente dela e deixa uma área lisa, onde a legenda cai limpa */
  function bancada(o = {}) {
    const y = o.y || 1270, cor = o.cor || '#6a4a9c';
    forma([[-60, y + 24], [540, y + 20], [1140, y + 24], [1140, 2000], [540, 2010], [-60, 2000]], { cor, suave: false });
    S.ret(-10, y + 40, 1100, 16, { cor: '#17131c30' });
    for (const x of [40, 1000]) risco([[x, y + 90], [x, 1900]], { cor: '#17131c2e', larg: 10 });
    forma([[-60, y - 16], [540, y - 20], [1140, y - 16], [1140, y + 30], [540, y + 34], [-60, y + 30]], { cor: '#ffffff', suave: false });
    S.ret(-10, y - 12, 1100, 38, { cor: cor + '66' });
  }
  let tabelaEm = null; // onde a tabela foi desenhada neste quadro
  /* itens = [{ faixa, desenho, cor, em }]: só aparece quem já foi julgado em c.t */
  function tabela(c, itens = [], o = {}) {
    const n = FAIXAS.length;
    tabelaEm = [c.t, TAB.y + (o.y || 0), TAB.y + TAB.linha * n * (o.esc || 1) + (o.y || 0)];
    S.grupo({ x: o.x || 0, y: o.y || 0, esc: o.esc }, () => {
      S.ret(TAB.x + 10, TAB.y + 16, TAB.w, TAB.linha * n, { cor: '#17131c44', r: 8 });
      caixa(TAB.x, TAB.y, TAB.w, TAB.linha * n, { cor: COR.noite, tremor: 3 });
      FAIXAS.forEach((f, i) => {
        const y = TAB.y + i * TAB.linha,
          acesa = Math.max(0, ...itens.filter(q => q.faixa === f.letra && c.t >= c.em(q.em)).map(q => c.batida(q.em, 2.4)));
        if (acesa > 0.02) S.ret(TAB.x + TAB.letra, y, TAB.w - TAB.letra, TAB.linha, { cor: f.cor + Math.round(acesa * 150).toString(16).padStart(2, '0') });
        caixa(TAB.x, y, TAB.letra, TAB.linha, { cor: f.cor, tremor: 3 });
        S.grupo({ x: TAB.x + TAB.letra / 2, y: y + TAB.linha / 2, rot: (hash(i + ferv * 9) - 0.5) * 0.05, esc: 1 + acesa * 0.35 }, () => escrita(f.letra, 0, 0, { tam: 92 }));
        if (i) risco([[TAB.x + TAB.letra, y], [TAB.x + TAB.w, y]], { larg: 8, tremor: 2 });
      });
      const ja = {};
      for (const q of itens) {
        const k = (ja[q.faixa] = (ja[q.faixa] === undefined ? -1 : ja[q.faixa]) + 1),
          u = c.desde(q.em);
        if (u < 0) continue;
        const [x, y] = casa(q.faixa, k),
          p = clamp(u / 0.16);
        cartao(lerp(x + 60, x, p), lerp(y + 420, y, ease(p)), 108, q.desenho, { cor: q.cor, esc: lerp(2.6, 1, p) * (1 + 0.22 * Math.exp(-Math.max(0, u - 0.16) * 9) * Math.cos((u - 0.16) * 30)), rot: (1 - p) * 0.5 + (hash(k + q.faixa.charCodeAt(0)) - 0.5) * 0.12 });
        if (u > 0.14) poeira(x, y + 40, clamp((u - 0.14) / 0.45), 120);
      }
    });
  }
  /* letra desenhada: miolo colorido e contorno preto, balança com o traço */
  function escrita(s, x, y, o = {}) {
    const tam = Math.min(o.tam || 120, ((o.tam || 120) * (o.max || 900)) / S.medir(s, o.tam || 120, 'redonda'));
    S.grupo({ x, y, rot: (o.rot || 0) + (hash(ferv + s.length) - 0.5) * 0.014, esc: o.esc }, () => {
      S.texto(s, tam * 0.045, tam * 0.36 + tam * 0.07, { tam, fonte: 'redonda', al: 'c', cor: COR.tinta, contorno: COR.tinta, larg: tam * 0.2 });
      S.texto(s, 0, tam * 0.36, { tam, fonte: 'redonda', al: 'c', cor: o.cor || '#ffffff', contorno: COR.tinta, larg: tam * 0.2 });
    });
    return Math.min(S.medir(s, tam, 'redonda'), o.max || 900);
  }
  function carimbo(letra, x, y, u, o = {}) {
    if (u <= 0) return;
    const f = faixaDe(letra),
      p = clamp(u / 0.18),
      e = lerp(3, 1, ease(p)) * (1 + 0.12 * Math.exp(-Math.max(0, u - 0.18) * 8) * Math.cos((u - 0.18) * 34));
    if (u > 0.15) linhasDeImpacto(x, y, 190 * (o.esc || 1), clamp((u - 0.15) / 0.5), f.cor);
    S.grupo({ x, y, esc: e * (o.esc || 1), rot: o.rot === undefined ? -0.14 : o.rot, alfa: p * 2 }, () => {
      forma([...Array(24)].map((_, i) => { const a = (i * TAU) / 24, r = i % 2 ? 168 : 138; return [Math.cos(a) * r, Math.sin(a) * r]; }), { cor: f.cor, suave: false, larg: 12, sombra: 16 });
      // enquanto cai, a letra é só efeito: a conferência só a lê depois de assentar
      const marca = () => escrita(letra, 0, 0, { tam: 230 });
      u < 0.4 ? S.decorativo(marca) : marca();
    });
  }

  /* ---------- efeitos de cartum ---------- */
  function linhasDeImpacto(x, y, r, u, cor = '#ffffff') {
    if (u <= 0 || u >= 1) return;
    for (let i = 0; i < 14; i++) {
      const a = (i * TAU) / 14 + 0.2,
        d = r * (1 + u * 0.9),
        c = r * 0.5 * (1 - u) * (0.6 + hash(i) * 0.8);
      S.linha([[x + Math.cos(a) * d, y + Math.sin(a) * d], [x + Math.cos(a) * (d + c), y + Math.sin(a) * (d + c)]], { cor: COR.tinta, larg: 24 * (1 - u) + 6 });
      S.linha([[x + Math.cos(a) * d, y + Math.sin(a) * d], [x + Math.cos(a) * (d + c), y + Math.sin(a) * (d + c)]], { cor, larg: 14 * (1 - u) + 2 });
    }
  }
  function poeira(x, y, u, r = 160) {
    if (u <= 0 || u >= 1) return;
    for (let i = 0; i < 7; i++) {
      const s = i / 6 - 0.5;
      bola(x + s * r * 2.2 * (0.4 + u), y - Math.abs(Math.cos(s * 3)) * r * 0.36 * u, r * (0.12 + 0.2 * hash(i * 3 + 1)) * (1 - u) + 2, undefined, { cor: '#ffffff', larg: 6 * (1 - u) + 1, tremor: 2 });
    }
  }
  function estrela(x, y, r, cor = COR.amarelo, larg = 7) {
    forma([...Array(10)].map((_, i) => { const a = -Math.PI / 2 + (i * TAU) / 10, q = i % 2 ? r * 0.46 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), { cor, suave: false, larg, tremor: 2 });
  }
  function balao(s, x, y, o = {}) {
    const tam = o.tam || 62,
      w = S.medir(s, tam, 'redonda') / 2 + 44,
      h = tam * 0.9,
      [ax, ay] = o.alvo || [x, y + 160],
      u = o.u === undefined ? 1 : o.u;
    if (u <= 0.02) return;
    S.grupo({ x: ax, y: ay, esc: u }, () => {
      const X = x - ax,
        Y = y - ay,
        lado = ay > y ? 1 : -1;
      forma([[X - 26, Y + lado * h * 0.7], [X + 34, Y + lado * h * 0.7], [0, 0]], { cor: '#ffffff', suave: false });
      forma([[X - w, Y], [X - w * 0.86, Y - h * 0.78], [X, Y - h], [X + w * 0.86, Y - h * 0.8], [X + w, Y], [X + w * 0.86, Y + h * 0.8], [X, Y + h], [X - w * 0.86, Y + h * 0.78]], { cor: '#ffffff' });
      S.area([[X - 20, Y + lado * h * 0.6], [X + 28, Y + lado * h * 0.6], [X + 14, Y + lado * (h + 6)], [X - 4, Y + lado * (h + 6)]], { cor: '#ffffff' });
      S.texto(s, X, Y + tam * 0.35, { tam, fonte: 'redonda', al: 'c', cor: o.cor || COR.tinta });
    });
  }
  function chamas(x, y, w, h, t) {
    const L = (k, cor, larg) => {
      const n = 7,
        P = [[x - (w / 2) * k, y]];
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1) - 0.5,
          alto = h * k * (1 - u * u * 2.2) * (0.78 + 0.22 * Math.sin(t * 13 + i * 2.1));
        P.push([x + u * w * k, y - alto], [x + (u + 0.5 / n) * w * k, y - alto * 0.5]);
      }
      P.push([x + (w / 2) * k, y]);
      forma(P, { cor, larg, suave: false });
    };
    L(1, '#ff6a2b', 9);
    L(0.7, '#ffb52e', 0);
    L(0.4, '#fff3a0', 0);
  }
  function camera(x, y, zoom, fn, rot = 0) {
    S.grupo({ x: CX, y: 860, esc: zoom, rot }, () => {
      ctx.translate(-x, -y);
      fn();
    });
  }

  /* ---------- camada editorial ---------- */
  const base = motor.editorial2d(S, { cor: { tinta: COR.tinta, papel: '#ffffff', forte: COR.vermelho, apoio: COR.azul } }),
    TL = 78;
  function titulo(o, t) {
    ferver(t);
    const u = back(lin(t, o.a, o.a + 0.2)) * (1 - ramp(t, o.b - 0.08, o.b));
    if (u <= 0.02) return;
    const y = o.sub ? 290 : 300,
      w = escrita(o.texto, CX, y, { tam: 132, max: 850, cor: o.cor || COR.amarelo, esc: u, rot: -0.02 });
    if (o.sub) escrita(o.sub, CX, y + 104, { tam: 62, max: 800, cor: '#ffffff', esc: u });
    if (u > 0.95) motor.registrar('título', CX - w / 2, y - 64, CX + w / 2, y + (o.sub ? 140 : 66), o.texto);
  }
  function rotulo(o, t) {
    ferver(t);
    const u = back(lin(t, o.a, o.a + 0.2)),
      n = 58,
      w = S.medir(o.texto, n, 'redonda') + 24,
      x = clamp(o.x, Z.x0 + 10, Z.x1 - w - 10) + w / 2,
      y = o.y - n * 0.35;
    if (o.alvo) {
      const [ax, ay] = o.alvo,
        by = y + (ay > y ? 40 : -40);
      S.linha(smooth([[x, by], [(x + ax) / 2 + 30, (by + ay) / 2], [ax, ay]], 8), { cor: '#ffffff', larg: 22, ate: u, ponta: true });
      S.linha(smooth([[x, by], [(x + ax) / 2 + 30, (by + ay) / 2], [ax, ay]], 8), { cor: COR.tinta, larg: 10, ate: u, ponta: true });
    }
    escrita(o.texto, x, y, { tam: n, cor: o.cor || '#ffffff', esc: Math.max(0.01, u) });
    motor.registrar('rótulo', x - w / 2, y - 36, x + w / 2, y + 36, o.texto);
  }
  function aviso(o, t) {
    const a = Math.min(ramp(t, o.a, o.a + 0.2), 1 - ramp(t, o.b - 0.12, o.b)),
      n = 28,
      w = S.medir(o.texto, n) / 2 + 24,
      lugar = Math.max(Z.y1 - 224, TAB.y + TAB.linha * FAIXAS.length + 21), // entre a tabela e a legenda
      pedido = o.y === undefined ? lugar : o.y,
      // com a tabela na tela, a fonte nunca cobre uma faixa: volta para o lugar dela, acima da legenda
      cobre = tabelaEm && Math.abs(tabelaEm[0] - t) < 0.001 && pedido + 25 > tabelaEm[1] && pedido - 25 < tabelaEm[2],
      y = cobre ? lugar : pedido;
    S.grupo({ alfa: a }, () => {
      S.ret(CX - w, y - 25, w * 2, 50, { r: 10, cor: '#17131cd9' });
      S.texto(o.texto, CX, y + 10, { tam: n, al: 'c', cor: '#ffffff' });
    });
    motor.registrar('aviso', CX - w, y - 25, CX + w, y + 25, o.texto);
  }
  const medir = s => S.medir(s, TL, 'redonda');
  function legenda(q, t) {
    const L = TL * 1.16,
      y0 = Z.y1 - q.lines.length * L - 10,
      pop = 1 + 0.12 * Math.exp(-(t - q.start) * 18);
    let larg = 0;
    q.palavras.forEach((l, i) => {
      const w = medir(l.map(p => p.texto).join(' '));
      larg = Math.max(larg, w);
      S.grupo({ x: CX, y: y0 + L * (i + 0.5), esc: pop }, () => {
        let x = -w / 2;
        for (const p of l) {
          const c = p.quente ? COR.amarelo : '#ffffff';
          S.texto(p.texto, x, TL * 0.35, { tam: TL, fonte: 'redonda', cor: c, contorno: COR.tinta, larg: 20 });
          x += medir(p.texto + ' ');
        }
      });
    });
    motor.registrar('legenda', CX - larg / 2, y0, CX + larg / 2, Z.y1, q.lines.join(' '));
  }
  function capa(linhas) {
    ferver(0);
    let y = 320;
    linhas.forEach((s, i) => {
      const f = i === linhas.length - 1,
        tam = f ? 210 : 116,
        n = Math.min(tam, (tam * 880) / S.medir(s, tam, 'redonda'));
      if (i) y += n * 0.6 + 16;
      escrita(s, CX, y, { tam, max: 880, cor: f ? COR.amarelo : '#ffffff', rot: f ? -0.03 : 0.02 });
      y += n * 0.6;
    });
  }
  const kit = {
    ...S, S, ...motor.util, COR, FAIXAS, TAB, CX, zona: Z, ferver, forma, bola, caixa, risco, olhos, boca, membro, apresentadora, bancada, gente, cenario,
    cartao, casa, tabela, escrita, carimbo, linhasDeImpacto, poeira, estrela, balao, chamas, camera,
  };
  return { ...base, titulo, rotulo, aviso, legenda, capa, kit, medir, larguraLegenda: 640, entrada: 'corte', trilha: 'alegre' };
};
