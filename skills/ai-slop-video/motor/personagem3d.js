/* Personagem 3D a partir de uma ficha, com os mesmos gestos e caras do 2D: qualquer bicho, objeto, comida, criatura ou gente.
   As peças são formas orgânicas (motor/organico.js), que se fundem sem emenda.
   Medidas em metros. A origem é o ponto do chão entre os pés, x para a direita, y para CIMA e a frente é +z.
   Referência: referencias/personagem.md */
const { clamp, lerp } = require('./util');
const { boca: bocaDe, roteiro, gesto, SOLTO } = require('./atuacao');

const mais = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  menos = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  vez = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  uni = a => vez(a, 1 / (Math.hypot(...a) || 1)),
  meio = (a, b, u) => a.map((v, i) => lerp(v, b[i], u)),
  /* mesma ordem de giro dos nós: z, x, y */
  gira = ([x, y, z], [a, b, c]) => {
    [x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)];
    [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
    return [x * Math.cos(b) + z * Math.sin(b), y, -x * Math.sin(b) + z * Math.cos(b)];
  };
/* giro que leva -y até a direção u, com torção t em volta dela */
function mira(u, t) {
  const b = vez(u, -1),
    a0 = Math.abs(b[2]) < 0.94 ? [0, 0, 1] : [0, 1, 0],
    z0 = uni(menos(a0, vez(b, ponto(a0, b)))),
    x0 = [b[1] * z0[2] - b[2] * z0[1], b[2] * z0[0] - b[0] * z0[2], b[0] * z0[1] - b[1] * z0[0]],
    z = mais(vez(z0, Math.cos(t)), x0, Math.sin(t)),
    x = [b[1] * z[2] - b[2] * z[1], b[2] * z[0] - b[0] * z[2], b[0] * z[1] - b[1] * z[0]];
  return [Math.asin(clamp(-z[1], -1, 1)), Math.atan2(z[0], z[2]), Math.atan2(x[1], b[1])];
}
const escurece = (D, cor, k) => '#' + D.cor3(cor).map(v => Math.round(255 * Math.pow(v * k, 1 / 2.2)).toString(16).padStart(2, '0')).join('');

/* ================= rosto ================= */
/* profundidade em que o ponto [x, y], visto de frente, encosta na forma orgânica */
function encosta(forma, x, y, frente = 3) {
  let z = frente;
  for (let i = 0; i < 60; i++) {
    const d = forma.d(x, y, z);
    if (d < 0.0008) break;
    z -= d * 0.9;
    if (z < -frente) return 0;
  }
  return z;
}
/* olho de vidro com íris, pálpebras e piscada. pos é o centro da bola */
function olho(D, pai, { pos = [0, 0, 0], r = 0.08, iris = '#6b3f22', palpebra = '#e9b48c', branco = '#fbf8f2', tamanho = 0.62, fenda = false, cilio = '#2b1a16' } = {}) {
  const ir = D.cor3(iris),
    br = D.cor3(branco),
    pr = [0.006, 0.005, 0.008],
    no = pai.grupo({ pos }),
    bola = no.malha(D.G.esfera(36, 24), D.mat('#ffffff', {
      rug: 0.3, verniz: 1,
      desenho: (x, y, z) => {
        if (z <= 0) return br;
        const q = Math.hypot(x, y) / tamanho;
        if (q > 1.06) return br;
        if (fenda ? Math.hypot(x / 0.3, y) / tamanho < 0.8 : q < 0.52) return pr;
        const k = q > 0.94 ? 1 - clamp((q - 0.94) / 0.12) : 1,
          c = q > 0.86 ? 0.45 : 0.7 + 0.75 * clamp(0.4 - y / tamanho);
        return [0, 1, 2].map(i => br[i] * (1 - k) + ir[i] * c * k);
      },
    }), [0, 0, 0], r),
    meia = D.G.torno(Array.from({ length: 11 }, (_, i) => [Math.cos((i / 10) * Math.PI / 2), Math.sin((i / 10) * Math.PI / 2)]), 36),
    pele = D.mat(palpebra, { rug: 0.6, pele: 0.6, duplo: true }),
    cima = no.malha(meia, pele, [0, 0, 0], r * 1.07),
    baixo = no.malha(meia, pele, [0, 0, 0], r * 1.055),
    /* risco dos cílios quando o olho fecha: para baixo no sono, para cima no riso */
    risco = [1, -1].map(v => no.malha(D.G.tubo(Array.from({ length: 13 }, (_, i) => {
      const a = lerp(-0.95, 0.95, i / 12), y = v * (0.34 - 0.62 * a * a) - 0.02, x = Math.sin(a) * 0.98;
      return [x, y, Math.sqrt(Math.max(0, 1.1 - x * x - y * y))];
    }), u => 0.03 + 0.055 * Math.sin(Math.PI * u), 8), D.mat(cilio, { rug: 0.6, semSombra: true }), [0, 0, 0], r)),
    o = {
      no, bola,
      /* x, y de -1 a 1; fecha de 0 (aberto) a 1; sorri levanta a pálpebra de baixo; susto arregala */
      olhar(x = 0, y = 0, { fecha = 0, sorri = 0, susto = 0, bravo = 0, riso = 0 } = {}) {
        risco[0].visivel = fecha > 0.9 && riso > 0.5;
        risco[1].visivel = fecha > 0.9 && riso <= 0.5;
        bola.rot = [-y * 0.55, x * 0.6, 0];
        const e = r * (1 + susto * 0.12);
        bola.escala(e);
        cima.escala(e * 1.07);
        baixo.escala(e * 1.055);
        cima.rot = [lerp(-0.72 - susto * 0.5, 1.42, clamp(fecha)), 0, bravo];
        baixo.rot = [Math.PI + lerp(1.05, 0.35, clamp(sorri + fecha * 0.4)), 0, 0];
        return o;
      },
    };
  return o.olhar();
}
/* boca colada na superfície de uma forma orgânica: abre, estica e sorri. centro é [x, y] visto de frente */
function boca(D, pai, forma, { centro = [0, 0], largura = 0.13, frente = 3, labio = '#a3493f', dentes = true } = {}) {
  const NU = 22, NV = 8,
    f = [], q = [],
    no = pai.grupo(),
    DE = D.cor3('#fffaf0'), LI = D.cor3('#e2606a'), FU = D.cor3('#4a0f1a'),
    toca = (x, y) => encosta(forma, x, y, frente);
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) q.push([(i / NU) * 2 - 1, j / NV, 0]);
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1; f.push([a, c, c + 1], [a, c + 1, b]); }
  let H = 1;
  const cor = (u, v) => {
      const alto = v * H, arco = 0.3 * u * u;
      if (dentes && alto < largura * 0.4 * (1 - 0.5 * u * u) && Math.abs(u) < 0.9) return DE;
      return v > 0.62 + arco && H > largura * 0.4 ? LI : FU;
    },
    dentro = no.malha({ v: q, f, q, uv: q, cor, vivo: true }, D.mat('#ffffff', { rug: 0.45, duplo: true, quina: 180 })),
    beira = no.malha(D.G.esfera(4, 3), D.mat(labio, { rug: 0.5, pele: 0.4 })),
    fora = largura * 0.045;
  return {
    no,
    /* abre 0..1, largo -1 (bico) a 1, sorri -1..1, torto -1..1, firme 0..1 (lábio grosso e apertado) */
    falar({ abre = 0, largo = 0, sorri = 0, torto = 0, firme = 0 } = {}) {
      const w = largura * (1 + largo * 0.3) * (1 - abre * 0.12), h = largura * 1.05 * clamp(abre) * (1 - largo * 0.18),
        [cx, cy] = centro,
        curva = u => cy + (u * u - 0.35) * sorri * largura * 0.55 + u * torto * largura * 0.3,
        perfil = u => Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.18 * u * u),
        topo = u => [cx + u * w, curva(u) + perfil(u) * h * 0.32],
        pe = u => [cx + u * w, curva(u) - perfil(u) * h * 0.78];
      H = h * 1.1;
      dentro.visivel = h > largura * 0.07;
      if (dentro.visivel)
        dentro.geo = { ...dentro.geo, v: q.map(([u, v]) => { const a = topo(u), b = pe(u), y = lerp(a[1], b[1], v); return [a[0], y, toca(a[0], y) + fora]; }) };
      const P = [], n = 14, esp = largura * 0.075 * (1 + 0.7 * firme);
      for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, a = topo(u); P.push([a[0], a[1], toca(...a) + fora]); }
      if (dentro.visivel) for (let i = n - 1; i >= 0; i--) { const u = (i / n) * 2 - 1, a = pe(u); P.push([a[0], a[1], toca(...a) + fora]); }
      beira.geo = D.G.tubo(P, dentro.visivel ? esp * 0.8 : u => esp * (0.55 + 0.6 * Math.sin(Math.PI * u)), 8);
    },
  };
}

/* ================= materiais por nome ================= */
/* grão do material: ruído com a altura e a frequência em cada eixo. É menor que a malha: no motor livre fica de fora (fino), e o material aparece no brilho e na cor */
const grao = (D, a, x, y, z) => Object.assign((u, v, w) => a * D.ruido(u * x, v * y, w * z), { fino: true });
const MATERIAIS = D => ({
  pele: { rug: 0.55, pele: 0.9, verniz: 0.12 },
  pelo: { rug: 0.85, veludo: 1, pele: 0.25, relevo: grao(D, 0.006, 34, 22, 34) },
  penas: { rug: 0.8, veludo: 0.8, pele: 0.3 },
  tecido: { rug: 0.9, veludo: 0.7, relevo: grao(D, 0.02, 9, 6, 9) },
  molhado: { rug: 0.42, verniz: 0.8, pele: 0.5 },
  plastico: { rug: 0.35, verniz: 0.5 },
  casca: { rug: 0.5, verniz: 0.35, relevo: grao(D, 0.004, 14, 14, 14) },
  massa: { rug: 0.9, pele: 0.5, relevo: grao(D, 0.012, 16, 16, 16) },
  metal: { rug: 0.25, metal: 1 },
  asa: { rug: 0.2, alfa: 0.45, verniz: 0.6, duplo: true, semSombra: true },
  fosco: { rug: 0.95 },
});
/* mãos: apontam para -y, com a palma para -z, raio perto de 0,06 */
function luvas(D, cor) {
  const DEDO = 0.021,
    palma = { bola: [0, -0.05, 0], r: [0.054, 0.062, 0.032], cor },
    dedos = L => L.map(([x, l, dobra = 0]) => ({ de: [x, -0.082, 0], ate: [x * 1.25, -0.082 - l * Math.cos(dobra), -l * Math.sin(dobra)], r: [DEDO, DEDO * 0.86], cor, une: 0.016 })),
    fechada = [{ bola: [0, -0.058, -0.008], r: [0.056, 0.058, 0.047], cor }, ...dedos([[-0.036, 0.022, 1.6], [-0.012, 0.025, 1.6], [0.012, 0.025, 1.6], [0.036, 0.022, 1.6]])],
    F = {
      aberta: [palma, ...dedos([[-0.04, 0.05], [-0.014, 0.065], [0.014, 0.065], [0.04, 0.052]]), { de: [0.035, -0.035, 0], ate: [0.088, -0.068, -0.012], r: [0.024, 0.019], cor, une: 0.03 }],
      solta: [palma, ...dedos([[-0.038, 0.045, 0.7], [-0.013, 0.055, 0.7], [0.013, 0.055, 0.7], [0.038, 0.045, 0.7]]), { de: [0.035, -0.035, 0], ate: [0.062, -0.088, -0.03], r: [0.024, 0.019], cor, une: 0.03 }],
      aponta: [palma, { de: [0.026, -0.085, 0], ate: [0.03, -0.178, 0], r: [0.022, 0.018], cor, une: 0.016 }, ...dedos([[-0.038, 0.03, 1.5], [-0.012, 0.034, 1.5]]), { bola: [-0.012, -0.078, -0.036], r: [0.045, 0.034, 0.028], cor }, { de: [0.035, -0.04, -0.01], ate: [0.03, -0.075, -0.045], r: [0.023, 0.019], cor, une: 0.02 }],
      punho: [...fechada, { de: [0.04, -0.04, -0.03], ate: [0.0, -0.062, -0.062], r: [0.022, 0.019], cor, une: 0.02 }],
      joia: [...fechada, { de: [0.045, -0.05, 0], ate: [0.125, -0.052, 0.012], r: [0.024, 0.021], cor, une: 0.03 }],
    },
    vira = (p, s) => { const q = { ...p }; for (const f of ['bola', 'de', 'ate']) if (q[f]) q[f] = [q[f][0] * s, q[f][1], q[f][2]]; return q; };
  return Object.fromEntries(Object.entries(F).map(([n, P]) => [n, [-1, 1].map(s => D.G.organico(P.map(p => vira(p, -s)), { passo: 0.0125, une: 0.03 }))]));
}
/* lista de peças orgânicas → a mesma lista do outro lado */
const doOutroLado = L => L.map(x => {
  const y = { ...x };
  for (const f of ['bola', 'de', 'ate', 'caixa', 'rosca']) if (y[f]) y[f] = [-y[f][0], y[f][1], y[f][2]];
  if (y.gira) y.gira = [y.gira[0], -y.gira[1], -y.gira[2]];
  return y;
});
const curva3 = (P, n = 6) => {
  const o = [];
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); }
  }
  o.push(P.at(-1));
  return o;
};
const raioDe = (r, u) => {
  if (typeof r === 'number') return r;
  const x = u * (r.length - 1), i = Math.min(r.length - 2, Math.floor(x));
  return lerp(r[i], r[i + 1], x - i);
};

/* ================= personagem ================= */
function criarPersonagem3d(D, ficha) {
  const altura = ficha.altura || 1.6,
    MT = MATERIAIS(D),
    raiz = D.cena.grupo(),
    base = raiz.grupo(),
    ids = {}, lista = [],
    corDe = p => p.cor || (p.organico && (p.organico.find(x => x.cor && !x.tira && !x.pinta) || {}).cor) || '#cccccc',
    material = p => {
      const m = p.material || ficha.material || 'pele';
      if (typeof m === 'string' && !MT[m]) throw Error(`material "${m}" não existe: use ${Object.keys(MT).join(', ')}`);
      return typeof m === 'object' ? m : MT[m];
    };
  /* mão e pé têm cor própria: do material em objeto da perna ou do braço, fica tudo menos o desenho */
  const deCor = m => { const { desenho, ...x } = material({ material: m }); return x; };
  for (const p of ficha.partes) {
    if (!p.id) throw Error('cada peça de partes precisa de um id');
    for (const s of p.espelha ? [-1, 1] : [1]) {
      const q = { ...p, lado: s, dobra: !!p.espelha, em: [(p.em || [0, 0, 0])[0] * (p.espelha ? s : 1), ...(p.em || [0, 0, 0]).slice(1)] };
      const pai = p.pai && p.pai !== 'raiz' ? ids[p.pai + (s < 0 ? '-' : '+')] || ids[p.pai] : null;
      if (p.pai && p.pai !== 'raiz' && !pai) throw Error(`a peça "${p.id}" tem pai "${p.pai}", que precisa vir antes dela em partes`);
      q.dono = pai;
      q.no = (pai ? pai.no : base).grupo({ pos: q.em });
      q.no.pai = pai ? pai.no : base;
      if (p.organico) {
        const V = p.espelha && s < 0 ? doOutroLado(p.organico) : p.organico;
        q.forma = D.G.organico(V.map(x => (x.tira || x.cor ? x : { ...x, cor: corDe(p) })), { passo: p.passo || altura * 0.022, une: p.une === undefined ? altura * 0.05 : p.une });
        q.no.malha(q.forma, D.mat('#ffffff', material(p)));
      } else if (p.geo) q.no.malha(p.geo(D, s), D.mat(corDe(p), material(p)));
      if (p.membro || p.cauda) {
        const x = p.membro || p.cauda;
        /* faixas: a cor vem da posição ao longo do tubo, então dobra junto com ele */
        const fx = x.faixas, m0 = { ...material(p), quina: 180 };
        if (fx) {
          const a = D.cor3(corDe(p)), b = D.cor3(fx.cor || '#ffffff'), n = fx.n || 4;
          q.faixa = u => (Math.abs(((u * n) % 1) - 0.5) < 0.25 ? b : a);
          delete m0.desenho;
          delete m0.relevo;
        }
        q.tubo = raiz.malha(D.G.esfera(4, 3), D.mat(fx ? '#ffffff' : corDe(p), m0));
        if (x.manga) q.manga = raiz.malha(D.G.esfera(4, 3), D.mat(x.manga.cor, { ...MT[x.manga.material || 'tecido'], quina: 180 }));
        const m = p.membro && p.membro.mao;
        if (p.membro && p.papel !== 'pe' && !(m && m.tipo === 'nada')) {
          const cor = (m && m.cor) || corDe(p);
          q.mao = raiz.malha(D.G.esfera(4, 3), D.mat('#ffffff', deCor((m && m.material) || p.material)));
          if (m && m.organico) q.maoFixa = D.G.organico((p.espelha && s < 0 ? doOutroLado(m.organico) : m.organico).map(y => (y.cor || y.tira ? y : { ...y, cor })), { passo: m.passo || altura * 0.01, une: m.une === undefined ? 0.02 : m.une });
          else if (m && m.tipo === 'bola') q.maoFixa = D.G.organico([{ bola: [0, -(m.r || 0.06) * 0.6, 0], r: m.r || 0.06, cor }], { passo: (m.r || 0.06) / 5 });
          else q.luvas = luvas(D, cor);
        }
        if (p.papel === 'pe' && p.membro.pe) {
          const pe = p.membro.pe, cor = pe.cor || corDe(p), L = pe.organico && p.espelha && s < 0 ? doOutroLado(pe.organico) : pe.organico;
          q.pe = raiz.malha(D.G.organico((L || [{ bola: [0, 0.05, 0.05], r: [0.07, 0.05, 0.1] }, { caixa: [0, -0.2, 0], lados: [2, 0.4, 2], r: 0.001, tira: true, une: 0.004 }]).map(y => (y.cor || y.tira ? y : { ...y, cor })), { passo: pe.passo || altura * 0.013, une: pe.une === undefined ? 0.03 : pe.une }), D.mat('#ffffff', deCor(pe.material || p.material)));
        }
      }
      ids[p.id + (p.espelha ? (s < 0 ? '-' : '+') : '')] = q;
      if (s > 0) ids[p.id] = q;
      lista.push(q);
    }
  }
  const R = ficha.rosto,
    dono = R && ids[R.pai || 'cabeca'];
  if (R && (!dono || !dono.forma)) throw Error(`rosto.pai "${R.pai || 'cabeca'}" precisa ser uma peça "organico" de partes`);
  const braco = i => lista.filter(p => p.membro && p.papel !== 'pe' && (p.dobra ? p.lado : Math.sign(p.em[0]) || 1) === (i ? 1 : -1))[0],
    pes = lista.filter(p => p.membro && p.papel === 'pe'),
    /* ponto do nó → ponto da raiz do personagem */
    noCorpo = (no, q) => { for (let n = no; n && n !== raiz; n = n.pai) q = mais(n.pos, gira([q[0] * n.esc[0], q[1] * n.esc[1], q[2] * n.esc[2]], n.rot)); return q; };

  /* rosto */
  const em = (R && R.em) || [0, 0], olhos = [], sobr = [], gotas = [];
  let fala = null;
  const e = (R && R.olhos) || {}, bo = R && R.boca;
  if (R) {
    const pele = R.palpebra || corDe(dono), L = e.lista || (e.x === undefined ? [] : [{ x: -e.x }, { x: e.x }]);
    L.forEach(q => {
      const x = em[0] + q.x, y = em[1] + (q.y === undefined ? e.y || 0 : q.y), r = q.r || e.r || altura * 0.05,
        z = q.z !== undefined ? q.z : e.z !== undefined ? e.z : encosta(dono.forma, x, y) - r * (e.fundo === undefined ? 0.5 : e.fundo);
      olhos.push(Object.assign(olho(D, dono.no, { pos: [x, y, z], r, iris: e.iris, palpebra: pele, branco: e.branco, tamanho: e.tamanho, fenda: e.fenda, cilio: escurece(D, pele, 0.12) }), { x, y, z, r, s: Math.abs(q.x) < r * 0.3 ? 0 : q.x < 0 ? -1 : 1 })); // s 0: olho no meio, onde inclinar não diz nada
    });
    if (R.sobrancelha !== false) {
      const b = { cor: '#3a2620', larg: 0.2, y: 1.42, gira: 0, ...R.sobrancelha }, m = D.mat(b.cor, { rug: 0.6, veludo: 0.5, quina: 180, semSombra: true });
      olhos.forEach(q => {
        /* até onde a testa vai em cada coluna: a sobrancelha não sobe além disso, para não sair da cabeça */
        const l = q.r * (q.s ? 0.8 : 0.95), p = q.r * 0.12,
          teto = Array.from({ length: 9 }, (_, i) => {
            const x = q.x + ((i / 8) * 2 - 1) * l;
            let y = q.y + q.r * 0.9, z = encosta(dono.forma, x, y);
            for (let k = 0; k < 30 && z; k++) { const w = encosta(dono.forma, x, y + p); if (!w || z - w > p * 2.6) break; y += p; z = w; }
            return y;
          });
        sobr.push({ q, b, l, teto, n: dono.no.malha(D.G.esfera(4, 3), m) });
      });
    }
    if (bo !== false) fala = boca(D, dono.no, dono.forma, { centro: [em[0] + ((bo && bo.x) || 0), em[1] + ((bo && bo.y) || 0)], largura: (bo && bo.larg) || altura * 0.055, labio: (bo && bo.cor) || escurece(D, pele, 0.45), dentes: !bo || bo.dentes !== false });
  }
  const yOlho = olhos.length ? noCorpo(dono.no, [0, olhos[0].y, 0])[1] : altura * 0.75;
  const lugar = nome => {
    const q = dono || lista[0], h = altura * 0.05,
      by = em[1] + ((bo && bo.y) || 0), ey = em[1] + (e.y || 0),
      L = { boca: by, queixo: by - h * 1.2, rosto: ey, cabeca: ey + h * 3, peito: by - h * 4 };
    if (L[nome] === undefined) throw Error(`lugar "${nome}" não existe: use ${Object.keys(L).join(', ')}`);
    return [em[0], L[nome], (q.forma ? encosta(q.forma, em[0], nome === 'cabeca' || nome === 'peito' ? ey : L[nome]) : 0)];
  };
  let ultimo = null;
  /* tubo com as pontas redondas. faixa(u) dá a cor ao longo do comprimento */
  const tubo = (P, r, n = 16, faixa) => {
    const m = P.length - 1, rf = typeof r === 'function' ? r : u => raioDe(r, u), Q = [], R = [],
      ponta = (a, b, raio, volta) => { const d = uni(menos(a, b)), L = [0.35, 0.68, 0.9, 1].map(k => [mais(a, d, raio * k), raio * Math.sqrt(Math.max(0.0004, 1 - k * k))]); if (volta) L.reverse(); L.forEach(([q, w]) => (Q.push(q), R.push(w))); };
    ponta(P[0], P[1], rf(0), true);
    P.forEach((q, i) => (Q.push(q), R.push(rf(i / m))));
    ponta(P[m], P[m - 1], rf(1));
    const g = D.G.tubo(Q, u => R[Math.round(u * (R.length - 1))], n);
    if (faixa) {
      const C = [0];
      for (let i = 1; i < Q.length; i++) C.push(C[i - 1] + Math.hypot(...menos(Q[i], Q[i - 1])));
      g.q = g.v.map((_, i) => [C[i < Q.length * (n + 1) ? Math.floor(i / (n + 1)) : i === Q.length * (n + 1) ? 0 : Q.length - 1] / C.at(-1), 0, 0]);
      g.cor = faixa;
    }
    return g;
  };
  /* sobrancelha: um arco que acompanha a testa e o olho. Uma só, no meio, é simétrica: o centro desce na raiva e sobe na pena */
  const sobrancelha = ({ q, b, n, l, teto }, r) => {
    const S2 = r.sobe || [0, 0], bravo = r.bravo || 0, pena = r.pena || 0,
      sob = q.s ? S2[q.s < 0 ? 0 : 1] : (S2[0] + S2[1]) / 2,
      ang = q.s ? q.s * (bravo * 0.55 - pena * 0.45 - b.gira) : (S2[1] - S2[0]) * 0.12,
      arco = q.s ? 0.36 * (1 - 0.75 * bravo) : 0.34 + b.gira * 0.8 + pena * 0.4 - bravo * 0.72,
      N = 8, P = [], alt = u => l * (arco * lerp(1 - u * u, 1 - Math.abs(u), q.s ? 0 : bravo * 0.6) - arco * 0.5 - (q.s ? 0.05 * u : 0)),
      livre = Math.min(...teto.map((v, i) => v - alt(((i / N) * 2 - 1) * (q.s || 1)))) - q.r * b.larg,
      y0 = Math.min(q.y + q.r * (b.y + sob * (q.s ? 0.5 : 0.35) - bravo * 0.32 + (r.susto || 0) * 0.12), Math.max(livre, q.y + q.r));
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * 2 - 1, x = u * l * (q.s || 1), y = alt(u);
      P.push([q.x + x * Math.cos(ang) - y * Math.sin(ang), y0 + x * Math.sin(ang) + y * Math.cos(ang), 0]);
    }
    const esp = q.r * b.larg, bola = q.r * 1.1 * (1 + (r.susto || 0) * 0.12),
      Z = P.map(([x, y]) => { const f = bola * bola - (x - q.x) ** 2 - (y - q.y) ** 2; return Math.max(encosta(dono.forma, x, y), f > 0 ? q.z + Math.sqrt(f) : -9); });
    let z = Z.map(v => Math.max(v, Math.max(...Z) - l * 0.9));
    for (let k = 0; k < 3; k++) z = z.map((v, i) => Math.max((z[Math.max(0, i - 1)] + v * 2 + z[Math.min(N, i + 1)]) / 4, Z[i]));
    n.geo = tubo(curva3(P.map((p, i) => [p[0], p[1], z[i] + esp * 0.3]), 3), q.s ? u => esp * lerp(1.05, 0.6, u * u) : u => esp * lerp(1.1, 0.6, (2 * u - 1) ** 2), 12);
  };

  const H = {
    ficha, altura, no: raiz, partes: lista.map(p => p.id), peca: id => ids[id] && ids[id].no, forma: id => ids[id] && ids[id].forma,
    mostrar(v) { raiz.visivel = !!v; return H; },
    /* põe o personagem na pose. onde: { x, y, z, esc, vira }. O desenho sai no D.quadro() ou D.desenhar() da cena */
    desenhar(P0, onde = {}, t = 0, A = { giro: 0, vx: 0, vy: 0 }) {
      const P = { ...SOLTO, ...P0 }, O = { x: 0, y: 0, z: 0, esc: 1, vira: 0, ...onde }, r = P.rosto, B = bocaDe(P), animo = r.animo || 0, voa = ficha.voa ? 1 : 0;
      raiz.visivel = true;
      raiz.pos = [O.x, O.y, O.z];
      raiz.rot = [0, O.vira + P.vira * 0.75, 0];
      raiz.escala(O.esc);
      base.pos = [0, P.pula * altura * 0.16 + voa * altura * (0.05 + 0.018 * Math.sin(t * 2.6)), 0];
      base.rot = [P.curva, 0, -P.inclina];
      const ey = P.estica * (1 - 0.1 * P.agacha);
      base.escala(1 / Math.sqrt(ey), ey, 1 / Math.sqrt(ey));
      for (const p of lista) {
        const m = p.mexe || {}, s = p.dobra ? p.lado : 1, g = p.gira || [0, 0, 0], eixo = { x: 0, y: 1, z: 2 }[m.eixo || 'z'], G = [g[0], g[1] * s, g[2] * s], Q = [...p.em];
        const mexe = v => (G[eixo] += (eixo === 0 ? 1 : s) * v);
        let k = 1;
        if (m.bate) mexe(m.bate[0] * Math.sin(t * m.bate[1] * 6.2832 + (m.bate[2] || 0)));
        if (m.balanca) mexe(m.balanca[0] * Math.sin(t * m.balanca[1] * 6.2832 + (m.balanca[2] || 0) + (s < 0 ? 0.6 : 0)));
        if (m.animo) mexe(lerp(m.animo[0], m.animo[1], (animo + 1) / 2));
        if (m.susto) mexe(m.susto * (r.susto || 0));
        if (m.bravo) mexe(m.bravo * (r.bravo || 0));
        if (m.mola) { G[2] += A.giro * m.mola * 6 + A.vx * m.mola * 0.4; G[0] += A.vy * m.mola * 0.15; }
        if (m.gira) G[1] += t * m.gira * 6.2832;
        if (m.respira) k *= 1 + m.respira * Math.sin(t * 2.4);
        if (m.boca) { Q[1] += (m.boca[0] || 0) * B.abre; G[0] += (m.boca[1] || 0) * B.abre; }
        if (p === dono) { const h = p.dono ? 1 : 0.5; G[0] += P.cabeca[0] * h; G[1] += P.cabeca[1] * h; G[2] -= P.cabeca[2] * h; }
        p.no.pos = Q;
        p.no.rot = G;
        p.no.escala((p.esc || 1) * k);
      }
      /* pés no chão, enquanto o corpo se mexe */
      pes.forEach((p, i) => {
        const J = noCorpo((p.dono ? p.dono.no : base), p.em), c = p.chao ? [p.chao[0] * (p.dobra ? p.lado : 1), 0, p.chao[1] || 0] : [J[0], 0, J[2]], a = P.anda, m = p.membro;
        let alvo;
        if (voa || P.pula > 0.02) alvo = [J[0] + (c[0] - J[0]) * 0.6, Math.max(0, J[1] - m.alcance * 0.9), J[2] - 0.12 * m.alcance + 0.1 * m.alcance * Math.sin(t * 2.6 + i)];
        else { const f = a * 6.2832 + (i * 6.2832) / Math.max(2, pes.length) * (pes.length > 2 ? 1.5 : 1); alvo = [c[0], a ? Math.max(0, Math.sin(f)) * m.alcance * 0.28 : 0, c[2] + (a ? Math.cos(f) * m.alcance * 0.4 : 0)]; }
        const fim = mais(alvo, [0, (m.tornozelo === undefined ? 0.06 : m.tornozelo), 0]), d = Math.hypot(...menos(fim, J)), sobra = Math.sqrt(Math.max(0, (m.alcance / 2) ** 2 - (d / 2) ** 2)),
          joelho = mais(meio(J, fim, 0.5), p.joelho || [0, 0, 1], sobra);
        p.tubo.geo = tubo(curva3([J, joelho, fim], 6), m.r || 0.05, 16, p.faixa);
        if (p.pe) { p.pe.pos = alvo; p.pe.rot = [voa || P.pula > 0.02 ? 0.5 : a ? -0.4 * Math.max(0, Math.sin(a * 6.2832 + i * Math.PI)) : 0, (p.dobra ? p.lado : 0) * (p.abre === undefined ? 0.28 : p.abre), 0]; }
      });
      /* mãos */
      const maos = [null, null], c0 = Math.cos(raiz.rot[1]), s0 = Math.sin(raiz.rot[1]);
      const local = q => { const d = [(q[0] - O.x) / O.esc, (q[1] - O.y) / O.esc, ((q[2] || 0) - O.z) / O.esc]; return [d[0] * c0 - d[2] * s0, d[1], d[0] * s0 + d[2] * c0]; };
      for (const p of lista) {
        if (p.cauda) {
          const c = p.cauda, pts = c.outra && P.outra ? c.pontos.map((q, i) => meio([q[0], q[1], q[2] || 0], [c.outra[i][0], c.outra[i][1], c.outra[i][2] || 0], P.outra)) : c.pontos, b = curva3(pts.map(q => [q[0] * (p.dobra ? p.lado : 1), q[1], q[2] || 0]), 5), [amp, hz] = c.onda || [0.12, 0.6], an = c.animo ? lerp(c.animo[0], c.animo[1], (animo + 1) / 2) : 0, Q = [b[0]], n = b.length - 1;
          for (let i = 1; i <= n; i++) {
            const u = i / n, f = u * amp * 3 * Math.sin(t * hz * 6.2832 - u * 3.2 + (p.fase || 0) + (p.lado < 0 ? 1.1 : 0));
            Q.push(mais(Q[i - 1], gira(menos(b[i], b[i - 1]), [f * (c.cima || 0) + an * u, f, 0])));
          }
          p.tubo.geo = tubo(Q.map(q => noCorpo(p.no, q)), c.r || [0.05, 0.015], 16, p.faixa);
          continue;
        }
        if (!p.membro || p.papel === 'pe') continue;
        const s = p.dobra ? p.lado : Math.sign(p.em[0]) || 1, i = s > 0 ? 1 : 0, chefe = braco(i) === p, J = noCorpo(p.dono ? p.dono.no : base, p.em), a = p.membro.alcance;
        const ler = h => {
          if (h.entre) return meio(ler(h.entre[0]), ler(h.entre[1]), h.entre[2]);
          if (h.alvo) { const d = menos(local(h.alvo), J), l = Math.hypot(...d) || 1; return mais(J, d, (h.estica ? Math.max(a * 0.92, Math.min(l, a)) : Math.min(l, a)) / l); }
          if (h.em) { const q = lugar(h.em); return noCorpo((dono || lista[0]).no, [q[0] + h.v[0] * altura * 0.12, q[1] + h.v[1] * altura * 0.12, q[2] + altura * 0.045]); }
          return mais(J, [s * h[0] * a, h[1] * a, (h[2] || 0) * a]);
        };
        const rep = p.repouso || [0.6, -0.45, 0.3], solto = [rep[0], rep[1] + 0.1 * Math.sin(t * 2.7 + lista.indexOf(p) * 1.3) + 0.2 * animo, rep[2] || 0];
        let alvo = ler(chefe ? P.maos[i] : solto);
        const d0 = menos(alvo, J), l0 = Math.hypot(...d0) || 1e-3;
        if (l0 > a) alvo = mais(J, d0, a / l0);
        const d = menos(alvo, J), l = Math.hypot(...d) || 1e-3, f = vez(d, 1 / l), sobra = Math.sqrt(Math.max(0, (a / 2) ** 2 - (l / 2) ** 2)), fora = [s * 0.6, -0.8, -0.5], polo = uni(menos(fora, vez(f, ponto(fora, f)))), cot = mais(meio(J, alvo, 0.5), polo, sobra),
          Q = curva3([J, cot, alvo], 7);
        p.tubo.geo = tubo(Q, p.membro.r || [0.05, 0.04], 16, p.faixa);
        if (p.manga) { const w = p.membro.manga, q = Q.slice(0, Math.max(3, Math.round(Q.length * (w.ate || 0.35)))); p.manga.geo = tubo(q, u => raioDe(p.membro.r || [0.05, 0.04], u * (w.ate || 0.35)) * (w.folga || 1.35)); }
        if (p.mao) {
          p.mao.geo = p.maoFixa || (p.luvas[chefe ? P.mao[i] : 'solta'] || p.luvas.solta)[i];
          p.mao.pos = alvo;
          p.mao.escala(((p.membro.mao && p.membro.mao.esc) || 1) * (p.maoFixa ? 1 : altura / 1.35));
          p.mao.rot = mira(uni(menos(alvo, Q.at(-3))), s * (chefe ? P.palma[i] : 1.2));
        }
        if (chefe) maos[i] = alvo;
      }
      /* rosto */
      if (R) {
        const [ox, oy] = P.olhar, bravo = r.bravo || 0, fecha = Math.max(r.fecha || 0, P.pisca, (r.riso || 0) > 0.5 ? 1 : 0);
        /* raiva: a pálpebra inclina para o nariz; num olho só, no meio, ela desce reta */
        olhos.forEach(q => q.olhar(ox, oy, { fecha: Math.max(fecha, bravo * (q.s ? 0.2 : 0.32)), riso: r.riso || 0, sorri: r.riso ? 0 : r.olho || 0, susto: r.susto || 0, bravo: q.s * (bravo * 0.45 - (r.pena || 0) * 0.2) }));
        sobr.forEach(q => sobrancelha(q, r));
        if (fala) fala.falar({ ...B, sorri: B.sorri * (1 - 0.35 * bravo), largo: clamp(B.largo + 0.2 * bravo, -1, 1), firme: bravo });
        if (r.choro > 0.03 && !gotas.length && olhos.length) {
          const m = D.mat('#6fd0ff', { rug: 0.1, verniz: 1, pele: 0.3, semSombra: true }), f = D.G.organico([{ bola: [0, 0, 0], r: 1 }, { de: [0, 0.4, 0], ate: [0, 2, 0], r: [0.8, 0.12], une: 0.6 }], { passo: 0.25 });
          for (const q of olhos) for (let i = 0; i < 5; i++) gotas.push({ n: dono.no.malha(f, m), q, i, s: q.s || (i % 2 ? -1 : 1) });
        }
        gotas.forEach(({ n, q, i, s }) => {
          const u = (t * 1.3 + i / 5 + (s > 0 ? 0.1 : 0)) % 1;
          n.visivel = r.choro > 0.03;
          n.pos = [q.x + s * q.r * (0.5 + 2.6 * u), q.y + q.r * (-0.6 + 2.4 * u - 6 * u * u), q.z + q.r * (1 + 1.2 * u)];
          n.rot = [0, 0, -s * (0.9 - 2.4 * u)];
          n.escala(q.r * 0.2 * (r.choro || 0) * Math.sin(Math.min(1, u + 0.08) * Math.PI));
        });
      }
      const mundo = q => { if (!q) return null; const v = vez(q, O.esc); return mais([O.x, O.y, O.z], [v[0] * c0 + v[2] * s0, v[1], -v[0] * s0 + v[2] * c0]); };
      ultimo = { maos: maos.map(mundo), rosto: mundo(noCorpo((dono || lista[0]).no, lugar('rosto'))), boca: mundo(noCorpo((dono || lista[0]).no, lugar('boca'))) };
      return H;
    },
    /* atua(c, [[quando, gesto, cara, muda], ...], onde): a cena inteira do personagem. onde é um objeto ou uma função de t */
    atua(c, L, onde = {}) {
      const pos = t => { const o = { x: 0, y: 0, z: 0, esc: 1, ...(typeof onde === 'function' ? onde(t) : onde) }; // quem está virado vê o alvo pelo lado dele: é isso que escolhe a mão e a direção do olhar
          const v = o.vira || 0, local = q => [o.x + (q[0] - o.x) * Math.cos(v) - ((q[2] || 0) - o.z) * Math.sin(v), q[1]];
          return { ...o, olho: o.y + yOlho * o.esc, cima: 1, local }; },
        pose = roteiro(c, L, pos, ficha.semente || 0), t = c.t, h = 0.09, P = pose(t), Q = pose(t - h), a = pos(t), b = pos(t - h),
        A = { giro: P.inclina - Q.inclina + (P.cabeca[2] - Q.cabeca[2]) * 0.7, vx: (a.x - b.x) / h, vy: (a.y - b.y) / h + ((P.pula - Q.pula) * altura * 0.16) / h };
      return H.desenhar({ ...P, fala: a.fala === undefined ? c.fala : a.fala, anda: a.anda || P.anda }, a, t, A);
    },
    mao: i => (ultimo ? ultimo.maos[i] : null),
    ponto: n => (ultimo ? ultimo[n] : null),
    gesto,
  };
  return H.desenhar(gesto('solto'));
}
module.exports = { criarPersonagem3d, encosta, olho, boca, MATERIAIS };
