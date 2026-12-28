/* Teste de zero a cem: a mesma cena, a mesma câmera e um só parâmetro que muda a cada rodada.
   Corpo mole calculado de verdade (fisica.js), bola de aço com peso, objetos lisos com luz de estúdio e um rótulo grande.
   Medidas do mundo: o objeto testado tem perto de 1,3 de largura; o tampo do suporte fica em y = 0. */
const F = require('./fisica');
const COR = { tinta: '#1d1b22', papel: '#ffffff', forte: '#ffb21a', apoio: '#2f6fed', fundo: '#c3cfd2', aco: '#c9ced6' };
/* uma cor por nível, na ordem: pedra, pistache, uva, morango, caramelo */
const NIVEL = [
  { cor: '#8f959e', calda: '#4b505a', viva: '#6d737d' },
  { cor: '#9fce6a', calda: '#3f7a2c', viva: '#58a53a' },
  { cor: '#a98be6', calda: '#4d2f9c', viva: '#7a4fd6' },
  { cor: '#ff94ad', calda: '#c2274e', viva: '#ee4a74' },
  { cor: '#ffd57a', calda: '#a8460c', viva: '#f39a1c' },
];

module.exports = motor => {
  const S = motor.criarTela2d(),
    { clamp, lerp, lin, ramp, back } = motor,
    Z = motor.zonaEm(1),
    CX = (Z.x0 + Z.x1) / 2,
    base = motor.editorial2d(S, {
      avisoY: Z.y0 + 340, // abaixo do valor e das pílulas das rodadas
      cor: COR, titulo: 'limpo', legenda: 'contorno', tam: { legenda: 58 } });

  /* cor de luz que, depois da curva de filme do 3D, aparece como esta cor da tela */
  const naTela = c => [1, 3, 5].map(i => { const y = Math.pow(parseInt(c.slice(i, i + 2), 16) / 255, 2.2); let a = 0, b = 8; for (let k = 0; k < 40; k++) { const x = (a + b) / 2; (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14) < y ? (a = x) : (b = x); } return a; });
  /* ================= cenário ================= */
  /* D com luz de estúdio, chão que some no fundo e um suporte: 'prato' (de bolo), 'vazado' (furo no meio, dá para ver o que cai), 'coluna', 'mesa' ou null */
  function estudio(o = {}) {
    const { suporte = 'prato', cor = '#f4f1ec', detalhe = '#2f6fa8', fundo = COR.fundo, piso = o.suporte === 'vazado' ? -2.1 : -1.7, furo = 0.48 } = o, D = motor.criar3dLiso(S), { G, mat } = D;
    D.ambiente('estudio');
    D.luz.sol.forca = 2.1; D.luz.sol.dir = [-0.55, 0.78, 0.5]; D.luz.raio = 3.6; D.luz.centro = [0, 0.1, 0]; D.luz.ao = 0.9;
    D.apoios = [];
    D.piso = piso;
    const some = naTela(fundo);
    const chao = mat(fundo, { rug: 0.85 });
    D.nevoa.cor = some; D.nevoa.de = 9.5; D.nevoa.ate = 15; // o piso some na cor exata do fundo: sem linha de horizonte
    D.cena.malha(G.plano(), chao, [0, piso, -6], [60, 1, 40]);
    D.apoios.push(colisor('chao', {}, [0, piso, 0]));
    if (suporte === 'prato') {
      const R = o.raio || 1.36, h = -piso;
      D.cena.malha(G.torno([[0, -h], [0.86, -h], [0.9, -h + 0.03], [0.86, -h + 0.08], [0.5, -h + 0.16], [0.24, -h + 0.34], [0.17, -h * 0.55], [0.22, -h * 0.34], [0.5, -0.24], [R * 0.7, -0.17], [R - 0.05, -0.15], [R, -0.1], [R, -0.05], [R - 0.05, 0], [0, 0]], 72), mat(cor, { rug: 0.16, quina: 60 }), [0, 0, 0]);
      if (detalhe) D.cena.malha(G.anel(R, 0.035, 90, 12), mat(detalhe, { rug: 0.2 }), [0, -0.075, 0]);
      D.apoios.push(colisor('cilindro', { r: R + 0.02, h: 0.17, canto: 0.05 }));
    } else if (suporte === 'vazado') {
      const R = o.raio || 1.36, q = 0.05, h = 0.17, P = [];
      for (const [x, y, a0] of [[furo + q, -h + q, Math.PI], [R - q, -h + q, -Math.PI / 2], [R - q, -q, 0], [furo + q, -q, Math.PI / 2]]) for (let i = 0; i <= 5; i++) { const a = a0 + (i / 5) * (Math.PI / 2); P.push([x + q * Math.cos(a), y + q * Math.sin(a)]); }
      P.push(P[0]);
      D.cena.malha(G.torno(P, 84), mat(cor, { rug: 0.2, quina: 60 }));
      if (detalhe) { D.cena.malha(G.anel(R, 0.035, 90, 12), mat(detalhe, { rug: 0.2 }), [0, -0.085, 0]); D.cena.malha(G.anel(furo, 0.02, 72, 10), mat(detalhe, { rug: 0.2 }), [0, -0.02, 0]); }
      D.apoios.push(colisor('vazado', { r: R + 0.02, furo, h, canto: q }));
      for (const a of [0.62, Math.PI - 0.62, Math.PI + 0.75, -0.75]) { const A = [Math.cos(a) * R * 0.84, -h + 0.02, Math.sin(a) * R * 0.84], B = [Math.cos(a) * R * 0.98, piso, Math.sin(a) * R * 0.98]; D.cena.malha(G.tubo([A, B], u => lerp(0.075, 0.05, u), 20), mat(cor, { rug: 0.25 })); D.apoios.push(colisor('barra', { a: A, b: B, r: 0.06 })); }
    } else if (suporte === 'coluna' || suporte === 'mesa') {
      const pedra = mat(cor, { rug: 0.4, desenho: (x, y, z) => 0.86 + 0.2 * D.ruido(x * 5, y * 5, z * 5) - (D.ruido(x * 40, y * 40, z * 40) > 0.8 ? 0.16 : 0) });
      if (suporte === 'coluna') { D.cena.malha(G.torno([[0, piso], [1.5, piso], [1.5, -0.06], [1.44, 0], [0, 0]], 72), pedra); D.apoios.push(colisor('cilindro', { r: 1.5, h: -piso, canto: 0.06 })); if (detalhe) D.cena.malha(G.anel(1.5, 0.03, 90, 12), mat(detalhe, { rug: 0.25 }), [0, -0.1, 0]); }
      else { D.cena.malha(G.caixaRedonda(4.4, -piso, 3.2, 0.06), pedra, [0, piso / 2, 0]); D.apoios.push(colisor('caixa', { w: 4.4, h: -piso, d: 3.2, canto: 0.06 }, [0, piso / 2, 0])); }
    }
    Object.assign(D.cam, { pos: [0, 3.1, 8.4], alvo: [0, 0.2, 0], fov: 28, sx: CX / 1080, sy: 0.57 });
    if (suporte === 'vazado') Object.assign(D.cam, { pos: [0, 2.3, 9.2], alvo: [0, -0.35, 0], fov: 31, sy: 0.592 }); // mostra também o chão, onde a resposta cai
    D.quadro = () => { S.fundo(fundo); D.desenhar(); };
    return D;
  }
  const colisor = (tipo, o, pos = [0, 0, 0], move = null) => ({ canto: 0.04, ...o, tipo, pos, lugar: move ? t => move(Math.max(0, t)).map((v, k) => v + pos[k]) : () => pos });
  /* objeto fixo ou móvel que o corpo sente: 'bola', 'cilindro', 'caixa', 'barra' ou 'anel' */
  function obstaculo(D, tipo, o = {}) {
    const { pos = [0, 0, 0], cor = COR.aco, metal = 1, rug = 0.22, move = null } = o, G = D.G, P = { r: 0.3, h: 0.3, w: 1, d: 1, R: 0.6, a: [-1, 0, 0], b: [1, 0, 0], ...o };
    if (tipo === 'anel' && o.r === undefined) P.r = 0.12;
    if (tipo === 'barra' && o.r === undefined) P.r = 0.08;
    const g = { bola: () => G.esfera(), cilindro: () => G.torno([[0, -P.h], [P.r - 0.04, -P.h], [P.r, -P.h + 0.04], [P.r, -0.04], [P.r - 0.04, 0], [0, 0]], 64), caixa: () => G.caixaRedonda(P.w, P.h, P.d, 0.04), barra: () => G.tubo([P.a, ...[1, 2, 3].map(i => P.a.map((v, k) => lerp(v, P.b[k], i / 4))), P.b], P.r, 24), anel: () => G.anel(P.R, P.r) }[tipo];
    if (!g) throw Error(`obstáculo "${tipo}" não existe: use bola, cilindro, caixa, barra ou anel`);
    const no = D.cena.malha(g(), D.mat(cor, { metal, rug }), pos, tipo === 'bola' ? P.r : 1), a = colisor(tipo, P, pos, move);
    a.atrito = o.atrito; a.quica = o.quica; a.no = no;
    D.apoios.push(a);
    return a;
  }

  /* ================= formas ================= */
  /* divide as faces grandes até nenhuma aresta passar de "max": sem isso uma face plana não tem como amassar */
  function refinar(g, max = 0.09) {
    let v = g.v.map(p => [...p]), f = g.f.map(t => [...t]);
    for (let volta = 0; volta < 8; volta++) {
      const meio = new Map(), n = [], longe = (a, b) => Math.hypot(v[a][0] - v[b][0], v[a][1] - v[b][1], v[a][2] - v[b][2]) > max, m = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (!meio.has(k)) meio.set(k, v.push(v[a].map((x, i) => (x + v[b][i]) / 2)) - 1); return meio.get(k); };
      let mudou = false;
      for (const [a, b, c] of f) {
        const q = [longe(a, b), longe(b, c), longe(c, a)], s = q.filter(Boolean).length;
        if (!s) { n.push([a, b, c]); continue; }
        mudou = true;
        if (s === 3) { const x = m(a, b), y = m(b, c), z = m(c, a); n.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]); continue; }
        const [A, B, C] = s === 1 ? (q[0] ? [a, b, c] : q[1] ? [b, c, a] : [c, a, b]) : !q[0] ? [c, a, b] : !q[1] ? [a, b, c] : [b, c, a];
        const x = m(A, B);
        if (s === 1) n.push([A, x, C], [x, B, C]);
        else { const z = m(C, A); n.push([A, x, z], [x, B, C], [x, C, z]); }
      }
      f = n;
      if (!mudou) break;
    }
    return { v, f, uv: v.map(() => [0, 0]) };
  }
  /* contorno fechado (raio, altura) girado em volta de y; onda(a) muda o raio em cada ângulo */
  function giro(ponto, nu, na, corte) {
    const partes = [[0, 1], [1, 0]].map(() => ({ v: [], f: [] }));
    [0, 1].forEach(q => { const P = partes[q]; for (let j = 0; j < na; j++) { const a = (j / na) * Math.PI * 2, [c0, c1] = corte(a), de = q ? c0 : c1 - 1, ate = q ? c1 : c0; for (let i = 0; i <= nu[q]; i++) { const [r, y] = ponto((((de + ((ate - de) * i) / nu[q]) % 1) + 1) % 1, a); P.v.push([Math.cos(a) * r, y, -Math.sin(a) * r]); } } const w = nu[q] + 1; for (let j = 0; j < na; j++) for (let i = 0; i < nu[q]; i++) { const A = j * w + i, B = ((j + 1) % na) * w + i; P.f.push([A, B, B + 1], [A, B + 1, A + 1]); } P.uv = P.v.map(() => [0, 0]); });
    return partes;
  }
  /* forma pronta → [{ geo, papel }]; papel 'massa' ou 'calda' diz que cor cada parte recebe */
  const FORMAS = {
    /* pudim de furo, com gomos na lateral e calda que escorre */
    pudim: () => {
      const r0 = 0.73, r1 = 0.57, h = 0.84, f0 = 0.27, f1 = 0.2, q = 0.13, L = [];
      const arco = (cx, cy, a0, a1) => { for (let i = 0; i <= 8; i++) { const a = lerp(a0, a1, i / 8); L.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); } };
      L.push([(r0 + f1) / 2, 0]); L.push([r0 - 0.04, 0], [r0, 0.04]); arco(r1 - 0.03, h - q, 0.12, Math.PI / 2); arco(f0 + q, h - q, Math.PI / 2, Math.PI - 0.1); L.push([f1, 0.03], [f1 + 0.03, 0]);
      const C = [0]; for (let i = 1; i <= L.length; i++) C.push(C[i - 1] + Math.hypot(L[i % L.length][0] - L[i - 1][0], L[i % L.length][1] - L[i - 1][1]));
      const T = C[L.length], em = u => { const s = u * T; let i = 0; while (i < L.length - 1 && C[i + 1] < s) i++; const w = (s - C[i]) / (C[i + 1] - C[i]), a = L[i], b = L[(i + 1) % L.length]; return [lerp(a[0], b[0], w), lerp(a[1], b[1], w)]; };
      const ponto = (u, a) => { const [r, y] = em(u), fora = clamp((r - 0.42) / 0.12); return [r * (1 + 0.035 * fora * Math.cos(a * 12) * clamp((h - y) / 0.1 + 0.3)), y]; };
      const ini = (C[1] + 0.06) / T; // início da parede de fora
      return giro(ponto, [26, 34], 72, a => [ini + 0.155 + 0.034 * Math.sin(a * 5 + 1) + 0.022 * Math.sin(a * 9 + 2), 0.8 + 0.01 * Math.sin(a * 6)]).map((geo, i) => ({ geo, papel: i ? 'calda' : 'massa' }));
    },
    cubo: G => [{ geo: refinar(G.caixaRedonda(1.05, 1.05, 1.05, 0.13), 0.085), papel: 'massa' }],
    bola: G => [{ geo: refinar(G.esfera(48, 30), 0.12), papel: 'massa' }].map(p => ({ ...p, geo: { ...p.geo, v: p.geo.v.map(q => q.map(x => x * 0.62)) } })),
    capsula: G => [{ geo: refinar(G.capsula(0.36, 1.5, 36, 9), 0.085), papel: 'massa' }],
    rosquinha: G => [{ geo: G.anel(0.52, 0.25, 64, 26), papel: 'massa' }],
    estrela: () => [{ geo: (() => { const g = giro((u, a) => { const b = u * Math.PI * 2, q = Math.cos(((a * 5) % (Math.PI * 2)) - 0) * 0.5 + 0.5, R = lerp(0.42, 0.86, Math.pow(q, 1.25)), c = Math.cos(b), s = Math.sin(b), p = v => Math.sign(v) * Math.pow(Math.abs(v), 0.55); return [Math.max(0.0005, (R * (1 + p(c))) / 2), 0.24 * p(s)]; }, [48, 1], 90, () => [0.9999, 1]); return g[0]; })(), papel: 'massa' }],
  };
  function forma(nome) {
    if (!FORMAS[nome]) throw Error(`forma "${nome}" não existe: use ${Object.keys(FORMAS).join(', ')}, ou passe [{ geo, papel }]`);
    const P = FORMAS[nome](geometrias), y = Math.min(...P.flatMap(p => p.geo.v.map(v => v[1])));
    P.forEach(p => p.geo.v.forEach(v => (v[1] -= y))); // apoiada em y = 0
    return P;
  }
  let geometrias = null;

  /* ================= corpo mole e bola ================= */
  /* corpo(D, o): a malha visível. Várias rodadas usam a mesma grade, então crie um molde e reaproveite */
  const moldes = new Map();
  function molde(D, f, detalhe) {
    geometrias = geometrias || D.G;
    const ch = typeof f === 'string' ? f + detalhe : f;
    if (!moldes.has(ch)) { const partes = typeof f === 'string' ? forma(f) : f; moldes.set(ch, { partes, grade: F.preparar(partes.map(p => p.geo), detalhe) }); }
    return moldes.get(ch);
  }
  function corpo(D, o = {}) {
    const { forma: f = 'pudim', cor = NIVEL[4].cor, calda = NIVEL[4].calda, rug = 0.3, metal = 0, detalhe = 11 } = o, M = molde(D, f, detalhe), nos = [];
    let ini = 0;
    for (const p of M.partes) {
      const geo = { v: p.geo.v.map(v => [...v]), f: p.geo.f, uv: p.geo.uv || p.geo.v.map(() => [0, 0]), vivo: true }, c = p.papel === 'calda';
      const no = D.cena.malha(geo, D.mat(c ? calda : p.cor || cor, { rug: c ? Math.min(rug, 0.1) : rug, metal, quina: 70 }));
      nos.push([no, ini]); ini += geo.v.length;
    }
    return {
      grade: M.grade, nos: nos.map(n => n[0]),
      mostrar(v) { nos.forEach(n => (n[0].visivel = !!v)); },
      /* estado da simulação → malha */
      por(x) { nos.forEach(([no, i]) => F.vestir(M.grade, x, i, no.geo.v)); },
    };
  }
  /* bola lisa. no.reflete(cor, forca) pinta a metade de baixo com a cor do que está perto, como um reflexo */
  function esfera(D, o = {}) {
    let cor = [1, 1, 1], forca = 0;
    const no = D.cena.malha(D.G.esfera(56, 36), D.mat(o.cor || COR.aco, { metal: o.metal === undefined ? 1 : o.metal, rug: o.rug === undefined ? 0.12 : o.rug, desenho: (x, y) => { const k = forca * ramp(-y, 0.12, 0.34); return [0, 1, 2].map(i => 1 + (cor[i] - 1) * k); } }), [0, 9, 0], o.r || 0.3);
    no.reflete = (c, f) => { cor = D.cor3(c).map(v => v * 1.5); forca = clamp(f); };
    return no;
  }

  /* ================= o teste inteiro ================= */
  function teste(D, o) {
    const { niveis, rotulo: nome = 'MOLE', texto = n => n.valor + '%', dura = 3.3, forma: f = 'pudim', detalhe = 11, bolas = [{ pos: [0, 5.2, 0], r: 0.34, massa: 1, em: 0.3 }], fisica = {}, camera = null } = o;
    const L = niveis.map((n, i) => {
      const q = typeof n === 'number' ? { valor: n } : n, tom = NIVEL[niveis.length === 1 ? 4 : Math.round((i / (niveis.length - 1)) * 4)], N = { ...tom, id: 'n' + i, mole: clamp(q.valor / 100), ...q };
      return { ...N, corpo: corpo(D, { forma: f, detalhe, cor: molde(D, f, detalhe).partes.some(p => p.papel === 'calda') ? N.cor : q.cor || N.viva, calda: N.calda, rug: N.rug === undefined ? 0.3 : N.rug, metal: N.metal || 0 }) };
    });
    const nos = bolas.map(b => esfera(D, b)), sims = {};
    L.forEach(n => (sims[n.id] = { ...F.simulacao(n.corpo.grade, { pos: [0, 1.25, 0], vel: [0, -3, 0], bolas, apoios: D.apoios, ...fisica, ...n, mole: n.mole }), de: n.id, ate: n.id + ':fim' }));
    const qual = c => { let i = 0; while (i < L.length - 1 && c.t >= c.em(L[i + 1].id)) i++; return i; };
    return {
      niveis: L, simulacoes: sims,
      partes: L.map(n => [n.id, n.dura || dura]),
      efeitos: L.flatMap(n => { const m = n.mole; return [{ som: m <= 0 ? 'pedra' : 'ploft', eventos: n.id + '.pouso', min: 0.3, g: e => clamp(e.forca / 5, 0.12, 1), f: 150 - 70 * m }, ...(bolas.length ? [{ som: m <= 0 ? 'aco' : 'ploft', eventos: n.id + '.bola', min: 0.14, g: e => clamp(e.forca / 7, 0.1, 1.1), f: 120 - 60 * m }] : [])]; }),
      qual,
      desenhar(c) {
        const i = qual(c), n = L[i], s = c.sim[n.id], u = c.t - c.em(n.id);
        L.forEach((q, j) => q.corpo.mostrar(j === i));
        n.corpo.por(s.x);
        let topo = -9;
        for (let q = 1; q < s.x.length; q += 3) topo = Math.max(topo, s.x[q]);
        nos.forEach((no, j) => { no.pos = [s.b[j * 3], s.b[j * 3 + 1], s.b[j * 3 + 2]]; no.reflete(n.corpo.nos.length > 1 ? n.calda : n.cor, no.pos[1] < -0.3 ? 0 : 0.85 * (1 - (no.pos[1] - bolas[j].r - topo) / 1.1)); });
        D.apoios.forEach(a => { if (a.no) a.no.pos = a.lugar(u); });
        if (camera) camera(c, i, u);
        D.quadro();
        return { i, u, nivel: n };
      },
      rotulo(c, q = {}) { const i = qual(c), u = c.t - c.em(L[i].id); nivel(texto(L[i], i), { nome, u, cor: L[i].cor, passo: i, total: L.length, ...q }); },
    };
  }

  /* ================= texto ================= */
  /* rótulo do parâmetro: nome miúdo, valor enorme e uma pílula por rodada */
  function nivel(valor, o = {}) {
    const { nome = '', y = Z.y0 + 60, u = 9, cor = COR.forte, passo = 0, total = 0 } = o, k = back(lin(u, 0, 0.3)), n = 210;
    if (nome) S.texto(nome, CX, y, { tam: 58, fonte: 'titulo', al: 'c', cor: COR.papel, contorno: COR.tinta, larg: 13 });
    S.grupo({ x: CX, y: y + 122, esc: 0.72 + 0.28 * k }, () => S.texto(valor, 0, 78, { tam: Math.min(n, (n * 860) / S.medir(valor, n, 'titulo')), fonte: 'titulo', al: 'c', cor, contorno: COR.tinta, larg: 26 }));
    const w = 74, g = 16, x0 = CX - (total * w + (total - 1) * g) / 2;
    for (let i = 0; i < total; i++) S.ret(x0 + i * (w + g), y + 246, w, 16, { r: 8, cor: i < passo || (i === passo && u > 0.1) ? cor : '#ffffffaa', borda: COR.tinta, larg: 5 });
  }
  function capa(linhas) {
    linhas.forEach((s, i) => { const forte = i === linhas.length - 1, n = Math.min(forte ? 210 : 104, (Z.x1 - Z.x0 - 20) / S.medir(s, 1, 'titulo')); S.texto(s, CX, Z.y0 + 96 + i * 190, { tam: n, fonte: 'titulo', al: 'c', cor: forte ? COR.forte : COR.papel, contorno: COR.tinta, larg: 26 }); });
  }

  /* ================= sons ================= */
  const sons = {
    /* aço batendo em coisa dura */
    aco: ({ tom, ruido }, t, o) => { ruido(t, 0.02, 0.28, 0.8, 0.5, p => (1 - p) ** 3); for (const [m, g, d] of [[1, 0.1, 0.5], [2.76, 0.06, 0.4], [5.4, 0.035, 0.26], [8.9, 0.02, 0.16]]) tom(t, 620 * m, 618 * m, d, g, 0, p => (1 - p) ** 3); },
    pedra: ({ tom, ruido }, t) => { ruido(t, 0.06, 0.28, 0.35, 0.1, p => (1 - p) ** 3); tom(t, 170, 90, 0.14, 0.24, 0, p => (1 - p) ** 2); },
    /* massa mole: batida grave que afunda, com um estalo molhado */
    ploft: ({ tom, ruido }, t, o) => { const f = o.f || 110; tom(t, f * 1.9, f * 0.6, 0.2, 0.3, 0, p => Math.min(1, p * 14) * (1 - p) ** 2); ruido(t, 0.07, 0.24, 0.22, 0.05, p => (1 - p) ** 2); tom(t + 0.05, f * 2.4, f * 4.2, 0.07, 0.12, 0, p => Math.sin(Math.PI * p)); },
  };
  const kit = { ...S, S, ...motor.util, COR, NIVEL, CX, zona: Z, estudio, obstaculo, refinar, forma: (D, nome) => { geometrias = D.G; return forma(nome); }, corpo, esfera, simulacao: F.simulacao, teste, nivel };
  return { ...base, capa, kit, sons, entrada: 'corte', trilha: { bpm: 92, prog: [[48, [0, 4, 7, 11]], [45, [0, 3, 7, 10]], [41, [0, 4, 7, 11]], [43, [0, 5, 7, 12]]], timbre: 'marimba', bumbo: 0, chocalho: 0.6, baixo: 0.5 } };
};
