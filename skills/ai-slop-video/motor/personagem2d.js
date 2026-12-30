/* Personagem 2D a partir de uma ficha: qualquer bicho, objeto, comida, criatura ou gente.
   A ficha diz as peças; aqui elas ganham volume, contorno de adesivo, junta, rosto e peso.
   Medidas em pixels com esc 1. A origem é o ponto do chão entre os pés, x para a direita e y para BAIXO: o corpo tem y negativo.
   Referência: referencias/personagem.md */
const { Path2D } = require('@napi-rs/canvas');
const { clamp, lerp } = require('./util');
const V = require('./volume2d');
const { boca: bocaDe, roteiro, gesto, SOLTO } = require('./atuacao');

const vira = (a, r) => [a[0] * Math.cos(r) - a[1] * Math.sin(r), a[0] * Math.sin(r) + a[1] * Math.cos(r)];
const TINTA = '#221a33';

/* mãos de quatro formas, para a direita, com o pulso em 0,0 e raio 1. Quem as usa aumenta */
const LUVAS = {
  aberta: 'M-0.62 -0.5 C-0.2 -0.85 0.2 -0.8 0.34 -0.66 L0.3 -1.16 C0.3 -1.5 0.74 -1.5 0.78 -1.14 L0.8 -0.66 L1.24 -0.96 C1.56 -1.12 1.8 -0.76 1.52 -0.54 L1.12 -0.24 L1.62 -0.14 C1.94 -0.04 1.86 0.38 1.52 0.34 L1.04 0.28 L1.3 0.56 C1.46 0.86 1.1 1.08 0.88 0.86 C0.5 0.62 0.3 0.86 -0.1 0.8 C-0.44 0.74 -0.62 0.5 -0.62 0.4 Z',
  solta: 'M-0.6 -0.5 C-0.1 -0.9 0.7 -0.86 1.02 -0.44 C1.3 -0.06 1.24 0.5 0.86 0.76 C0.56 0.96 0.3 0.8 0.3 0.62 C-0.1 0.78 -0.6 0.66 -0.6 0.4 Z',
  punho: 'M-0.6 -0.5 C-0.2 -0.96 0.86 -1 1.12 -0.5 C1.36 0 1.24 0.7 0.78 0.86 C0.3 1 -0.6 0.86 -0.6 0.4 Z',
  aponta: 'M-0.6 -0.5 C-0.2 -0.92 0.5 -0.9 0.78 -0.62 L1.9 -0.62 C2.3 -0.6 2.3 -0.08 1.9 -0.08 L1.06 -0.06 C1.26 0.4 1 0.86 0.6 0.86 C0.2 0.94 -0.6 0.8 -0.6 0.4 Z',
  joia: 'M-0.6 -0.4 C-0.3 -0.6 -0.12 -0.74 0.0 -1.02 L0.12 -1.66 C0.3 -2.02 0.8 -1.86 0.72 -1.44 L0.6 -0.72 C1 -0.7 1.24 -0.5 1.22 0 C1.2 0.6 0.9 0.9 0.5 0.9 C0.1 0.94 -0.6 0.86 -0.6 0.4 Z',
};

function criarPersonagem2d(S, ficha, { registrar } = {}) {
  const g0 = S.ctx,
    est = { adesivo: 9, contorno: 0, sombra: 0.26, volume: 1, ...ficha.estilo },
    ids = {},
    lista = [];
  /* peças com espelha viram duas; a original fica do lado em que foi escrita */
  for (const p of ficha.partes) {
    if (!p.id) throw Error('cada peça de partes precisa de um id');
    const lados = p.espelha ? [-1, 1] : [1];
    for (const s of lados) {
      const q = { ...p, lado: s, dobra: p.espelha, chave: p.espelha ? `${p.id}${s < 0 ? '-' : '+'}` : p.id };
      if (p.desenha === undefined && !p.membro && !p.cauda) {
        const d = V.desenhoDe(p);
        q.P = d ? new Path2D(d) : null;
      }
      q.dentro = (p.dentro || []).map(x => ({ ...x, P: new Path2D(V.desenhoDe(x)) }));
      ids[q.chave] = q;
      if (p.espelha && s > 0) ids[p.id] = q;
      lista.push(q);
    }
  }
  const paiDe = p => {
    if (!p.pai || p.pai === 'raiz') return null;
    const q = ids[p.pai + (p.dobra && ids[p.pai + '-'] ? (p.lado < 0 ? '-' : '+') : '')] || ids[p.pai];
    if (!q) throw Error(`a peça "${p.id}" tem pai "${p.pai}", que não está em partes. Há: ${ficha.partes.map(x => x.id).join(', ')}`);
    return q;
  };
  for (const p of lista) p.dono = paiDe(p);
  const R = ficha.rosto,
    donoRosto = R && ids[R.pai || 'cabeca'];
  if (R && !donoRosto) throw Error(`rosto.pai "${R.pai || 'cabeca'}" não está em partes`);
  const bracos = lista.filter(p => p.membro && p.papel !== 'pe'),
    pes = lista.filter(p => p.membro && p.papel === 'pe'),
    maoDe = i => bracos.filter(p => (p.dobra ? p.lado : Math.sign(p.em[0]) || 1) === (i ? 1 : -1))[0],
    altura = ficha.altura || 600,
    yOlho = (() => {
      let y = R ? (R.em ? R.em[1] : 0) + (R.olhos ? R.olhos.y || 0 : 0) : 0;
      for (let p = donoRosto; p; p = p.dono) y += p.em ? p.em[1] : 0;
      return R ? y : -altura * 0.7;
    })();

  /* ---- posição de cada junta para uma pose ---- */
  function monta(P, t, A) {
    const M = new Map(),
      r = P.rosto,
      animo = r.animo || 0,
      B = bocaDe(P),
      voa = ficha.voa ? 1 : 0,
      paira = voa * altura * 0.018 * Math.sin(t * 2.6),
      raiz = { x: 0, y: -P.pula * altura * 0.16 - voa * altura * 0.03 + paira, r: P.inclina, ex: 1 / Math.sqrt(P.estica), ey: P.estica * (1 - 0.1 * P.agacha) };
    const junta = p => {
      if (M.has(p)) return M.get(p);
      const D = p.dono ? junta(p.dono) : raiz,
        s = p.dobra ? p.lado : 1,
        m = p.mexe || {},
        em = p.em || [0, 0],
        z = (p.z || 0) + (p.dono ? 0 : 0);
      let x = em[0] * s + P.vira * z,
        y = em[1],
        rot = (p.gira || 0) * s,
        ex = p.esc || 1,
        ey = p.esc || 1;
      if (p.id === (donoRosto && donoRosto.id) && p.dono) {
        rot += P.cabeca[2];
        y += P.cabeca[0] * altura * 0.06;
      }
      if (m.bate) rot += s * m.bate[0] * Math.sin(t * m.bate[1] * 6.2832 + (m.bate[2] || 0));
      if (m.balanca) rot += s * m.balanca[0] * Math.sin(t * m.balanca[1] * 6.2832 + (m.balanca[2] || 0) + (s < 0 ? 0.6 : 0));
      if (m.mola) rot -= A.giro * m.mola * 6 + A.vx * m.mola * 0.0016;
      if (m.mola) y -= A.vy * m.mola * 0.02;
      if (m.animo) rot += s * lerp(m.animo[0], m.animo[1], (animo + 1) / 2);
      if (m.susto) rot += s * m.susto * (r.susto || 0);
      if (m.bravo) rot += s * m.bravo * (r.bravo || 0);
      if (m.respira) { const k = 1 + m.respira * Math.sin(t * 2.4); ex *= k; ey *= k; }
      if (m.boca) { x += m.boca[0] * B.abre * s; y += m.boca[1] * B.abre; rot += (m.boca[2] || 0) * B.abre * s; }
      if (m.gira) rot += t * m.gira * 6.2832;
      const [ax, ay] = vira([x * D.ex, y * D.ey], D.r),
        q = { x: D.x + ax, y: D.y + ay, r: D.r + rot, ex: D.ex * ex, ey: D.ey * ey, s };
      M.set(p, q);
      return q;
    };
    lista.forEach(junta);
    return { raiz, junta: p => M.get(p), B, voa };
  }
  const noMundo = (J, [x, y]) => {
    const [a, b] = vira([x * J.ex, y * J.ey], J.r);
    return [J.x + a, J.y + b];
  };
  /* ponto do quadro → o mesmo ponto com o personagem em pé e sem espelho */
  const noCorpo = (O, q) => {
    const [x, y] = vira([q[0] - O.x, q[1] - O.y], -(O.gira || 0));
    return [O.x + x * (O.espelho ? -1 : 1), O.y + y];
  };
  /* ponto do rosto a que a mão pode ir */
  function lugar(K, nome) {
    const J = K.junta(donoRosto || lista[0]),
      o = (R && R.em) || [0, 0],
      bo = (R && R.boca) || {},
      b = [o[0], o[1] + (bo.y === undefined ? 50 : bo.y)],
      e = (R && R.olhos) || {},
      raio = altura * 0.1;
    const L = { boca: b, queixo: [b[0], b[1] + raio * 0.55], rosto: [o[0], o[1] + (e.y || 0)], cabeca: [o[0], o[1] - raio * 2], peito: [o[0], b[1] + raio * 2.2] };
    if (!L[nome]) throw Error(`lugar "${nome}" não existe: use ${Object.keys(L).join(', ')}`);
    return noMundo(J, L[nome]);
  }
  function maoEm(K, P, i, p, onde) {
    const J = K.junta(p),
      s = i ? 1 : -1,
      a = p.membro.alcance,
      ler = h => {
        if (h.entre) { const [q, w, u] = h.entre, x = ler(q), y = ler(w); return [lerp(x[0], y[0], u), lerp(x[1], y[1], u)]; }
        if (h.alvo) {
          const v = noCorpo(onde, h.alvo), q = [(v[0] - onde.x) / onde.esc, (v[1] - onde.y) / onde.esc],
            d = [q[0] - J.x, q[1] - J.y], l = Math.hypot(...d) || 1,
            k = h.estica ? Math.max(a * 0.92, Math.min(l, a * 1.05)) : Math.min(l, a * 1.3);
          return [J.x + (d[0] / l) * k, J.y + (d[1] / l) * k];
        }
        if (h.em) { const q = lugar(K, h.em); return [q[0] + h.v[0] * altura * 0.12, q[1] - h.v[1] * altura * 0.12]; }
        return [J.x + s * h[0] * a, J.y - h[1] * a];
      };
    return ler(P.maos[i]);
  }

  /* ---- desenho ---- */
  const luzDe = p => (p.dobra && p.lado < 0 ? -1 : 1);
  function pintar(g, P, cor, p, luz) {
    const o = { luz, contorno: p.contorno === undefined ? est.contorno : p.contorno, corContorno: p.corContorno || est.corContorno, brilho: p.brilho === undefined ? 0.4 : p.brilho };
    if (est.volume && p.volume !== false) return V.volume(g, P, cor, o);
    if (o.contorno) { g.strokeStyle = o.corContorno || V.tom(cor, -0.55); g.lineWidth = o.contorno * 2; g.lineJoin = 'round'; g.stroke(P); }
    g.fillStyle = cor;
    g.fill(P);
  }
  function reluz(g, P, cor) {
    const [x0, y0, x1, y1] = P.computeTightBounds(), q = g.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.6, y1);
    q.addColorStop(0, 'rgba(255,255,255,0.22)'); q.addColorStop(0.45, 'rgba(255,255,255,0)'); q.addColorStop(1, V.tom(cor, -0.75) + '40');
    g.fillStyle = q;
    g.fill(P);
  }
  /* braço, perna ou rabo: a fita e as faixas que a atravessam */
  function pintarFita(g, Q, larg, p, o, luz, faixas) {
    const F = new Path2D(V.fita(Q, larg));
    pintar(g, F, p.cor, o, luz);
    if (!faixas) return;
    g.save();
    g.clip(F);
    g.fillStyle = faixas.cor || '#ffffff';
    g.fill(new Path2D(V.listras(Q, larg, faixas.n || 4)));
    g.restore();
    if (est.volume && p.volume !== false) reluz(g, F, p.cor || '#cccccc');
  }
  function peca(g, p, K, t, P) {
    const J = K.junta(p);
    g.save();
    if (p.alfa !== undefined) g.globalAlpha *= p.alfa;
    g.translate(J.x, J.y);
    g.rotate(J.r);
    g.scale(J.ex * J.s, J.ey);
    if (p.desenha) p.desenha(g, { t, pose: P, volume: (d, cor, o) => V.volume(g, d, cor, o), desenhoDe: V.desenhoDe, animo: P.rosto.animo || 0 });
    else if (p.P) {
      pintar(g, p.P, p.cor || '#cccccc', p, luzDe(p));
      if (p.dentro.length) {
        g.save();
        g.clip(p.P);
        for (const x of p.dentro) {
          g.save();
          if (x.alfa !== undefined) g.globalAlpha *= x.alfa;
          g.translate(P.vira * (x.z || 0) * J.s, 0);
          g.fillStyle = x.cor;
          g.fill(x.P);
          g.restore();
        }
        g.restore();
        if (est.volume && p.volume !== false && !p.semLuz) {
          // a luz volta por cima das listras e manchas, para elas fazerem parte do corpo
          reluz(g, p.P, p.cor || '#cccccc');
        }
      }
    }
    g.restore();
  }
  function cauda(g, p, K, t, A, P) {
    const J = K.junta(p),
      c = p.cauda,
      base = V.curva(c.outra && P.outra ? c.pontos.map((q, i) => [lerp(q[0], c.outra[i][0], P.outra), lerp(q[1], c.outra[i][1], P.outra)]) : c.pontos, 6),
      n = base.length - 1,
      [amp, hz] = c.onda || [0.12, 0.6],
      Q = [];
    let x = base[0][0], y = base[0][1];
    const an = c.animo ? lerp(c.animo[0], c.animo[1], ((P.rosto.animo || 0) + 1) / 2) : 0;
    Q.push([x, y]);
    for (let i = 1; i <= n; i++) {
      const u = i / n, dx = base[i][0] - base[i - 1][0], dy = base[i][1] - base[i - 1][1],
        a = u * (amp * 3 * Math.sin(t * hz * 6.2832 - u * 3.2 + (p.fase || 0) + (J.s < 0 ? 1.1 : 0)) + an - (A.giro * 8 + A.vx * 0.002) * J.s),
        [mx, my] = vira([dx, dy], a);
      x += mx; y += my;
      Q.push([x, y]);
    }
    g.save();
    g.translate(J.x, J.y);
    g.rotate(J.r);
    g.scale(J.ex * J.s, J.ey);
    pintarFita(g, Q, c.larg || [40, 10], p, p, luzDe(p), c.faixas);
    if (c.ponta) {
      const [a, b] = [Q.at(-2), Q.at(-1)];
      g.translate(...b);
      g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
      pintar(g, new Path2D(V.desenhoDe(c.ponta)), c.ponta.cor || p.cor, p, luzDe(p));
    }
    g.restore();
  }
  /* braço, perna ou tentáculo que chega num ponto: curva só, sem cotovelo quebrado */
  function membro(g, p, K, alvo, forma, P, soMao) {
    const J = K.junta(p),
      m = p.membro,
      a = [J.x, J.y],
      dx = alvo[0] - a[0], dy = alvo[1] - a[1],
      l = Math.hypot(dx, dy) || 1,
      fora = p.papel === 'pe' ? Math.sign(p.em[0] * J.s || J.s) * (p.joelho === undefined ? 1 : p.joelho) : (p.dobra ? p.lado : Math.sign(p.em[0]) || 1),
      sobra = Math.sqrt(Math.max(0, (m.alcance * 0.5) ** 2 - (l * 0.5) ** 2)) * 0.9 + m.alcance * 0.03,
      n = [-dy / l, dx / l],
      sinal = p.papel === 'pe' ? Math.sign(n[0] * fora) || 1 : Math.sign(n[0] * fora * 0.8 + n[1]) || 1,
      c = [a[0] + dx * 0.5 + n[0] * sinal * sobra, a[1] + dy * 0.5 + n[1] * sinal * sobra],
      Q = Array.from({ length: 13 }, (_, i) => { const u = i / 12, v = 1 - u; return [v * v * a[0] + 2 * v * u * (c[0] * 2 - (a[0] + alvo[0]) / 2) + u * u * alvo[0], v * v * a[1] + 2 * v * u * (c[1] * 2 - (a[1] + alvo[1]) / 2) + u * u * alvo[1]]; }),
      larg = m.larg || 34;
    if (!soMao) {
      pintarFita(g, Q, larg, p, { ...p, brilho: 0.12 }, 1, m.faixas);
      if (m.manga) pintar(g, new Path2D(V.fita(Q.slice(0, Math.max(3, Math.round(13 * (m.manga.ate || 0.4)))), (Array.isArray(larg) ? larg[0] : larg) * 1.35)), m.manga.cor, { ...p, brilho: 0.12 }, 1);
    }
    const rumo = Math.atan2(alvo[1] - Q[10][1], alvo[0] - Q[10][0]);
    if (p.papel === 'pe') {
      if (!m.pe) return;
      g.save();
      g.translate(...alvo);
      g.rotate(K.voa || P.pula > 0.02 ? 0.25 * fora : 0);
      g.scale(m.pe.reto ? 1 : fora, 1);
      pintar(g, new Path2D(V.desenhoDe(m.pe)), m.pe.cor || p.cor, p, m.pe.reto ? 1 : fora);
      g.restore();
      return;
    }
    const h = m.mao || {};
    if (h.tipo === 'nada') return;
    const r = h.r || (Array.isArray(larg) ? larg.at(-1) : larg) * 0.85;
    g.save();
    g.translate(...alvo);
    if (h.tipo === 'bola' || V.desenhoDe(h)) {
      g.rotate(rumo);
      const d = h.tipo === 'bola' ? V.desenhoDe({ bola: [r * 0.3, 0, r, r * 0.95] }) : V.desenhoDe(h);
      pintar(g, new Path2D(d), h.cor || p.cor, p, 1);
      if (h.tipo === 'bola' && forma === 'aponta') pintar(g, new Path2D(V.desenhoDe({ linha: [[r * 0.6, 0], [r * 2.3, 0]], larg: r * 0.8 })), h.cor || p.cor, { ...p, brilho: 0 }, 1);
    } else {
      // luva: dedos no rumo do braço; o polegar fica para cima
      g.rotate(forma === 'joia' ? (fora < 0 ? Math.PI : 0) : rumo);
      const cima = forma === 'joia' ? fora : Math.cos(rumo) >= 0 ? 1 : -1;
      g.scale(r, r * cima);
      const d = new Path2D(LUVAS[forma] || LUVAS.solta), q = V.tom(h.cor || p.cor, -0.4);
      if (est.contorno) { g.strokeStyle = est.corContorno || q; g.lineWidth = (est.contorno * 2) / r; g.lineJoin = 'round'; g.stroke(d); }
      const s = g.createLinearGradient(0, -1, 0.4, 1);
      s.addColorStop(0, V.tom(h.cor || p.cor, 0.22)); s.addColorStop(0.5, h.cor || p.cor); s.addColorStop(1, V.tom(h.cor || p.cor, -0.2));
      g.fillStyle = s;
      g.fill(d);
      if (forma === 'punho' || forma === 'joia') { g.strokeStyle = q; g.globalAlpha *= 0.55; g.lineCap = 'round'; g.lineWidth = 0.1; for (const y of [-0.12, 0.28]) { g.beginPath(); g.moveTo(0.62, y); g.lineTo(1.08, y + 0.02); g.stroke(); } }
    }
    g.restore();
  }

  function rosto(g, K, P, t) {
    const J = K.junta(donoRosto),
      r = P.rosto,
      z = R.z === undefined ? 26 : R.z,
      vx = P.vira * z + P.cabeca[1] * z,
      vy = P.cabeca[0] * z * 1.2,
      tinta = R.tinta || TINTA,
      pele = R.palpebra || donoRosto.cor || '#ffd9b8',
      e = R.olhos || {},
      traco = (d, cor, w) => { g.strokeStyle = cor; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
    g.save();
    g.translate(J.x, J.y);
    g.rotate(J.r);
    g.scale(J.ex * J.s, J.ey);
    if (R.em) g.translate(...R.em);
    g.translate(vx, vy);
    /* bochechas */
    if (R.bochecha !== false) {
      const b = { x: (e.x || 40) * 1.55, y: (e.y || 0) + 40, r: 15, cor: '#ff8f7a', ...R.bochecha };
      g.save();
      g.globalAlpha *= clamp(0.4 + 0.5 * (r.cora || 0));
      g.fillStyle = b.cor;
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * b.x + P.vira * z * 0.25, b.y, b.r * (1 + 0.25 * (r.cora || 0)), b.r * 0.62, 0, 0, 7); g.fill(); }
      g.restore();
    }
    /* olhos: um par em x, ou qualquer quantidade em lista */
    const L = e.lista || (e.x === undefined ? [] : [{ x: -e.x }, { x: e.x }]),
      [ox, oy] = P.olhar;
    if (R.boca !== false && !(R.boca && R.boca.porCima)) boca(g, K.B, traco, tinta, P);
    if (R.nariz) { const n = R.nariz, d = new Path2D(V.desenhoDe(n)); g.save(); g.translate(P.vira * z * 0.5, 0); pintar(g, d, n.cor || tinta, { brilho: 0.7, contorno: 0 }, 1); g.restore(); }
    if (R.boca && R.boca.porCima) boca(g, K.B, traco, tinta, P);
    L.forEach((q, i) => {
      const s = q.x < 0 ? -1 : 1,
        rx0 = (q.r || e.r || [27, 31])[0] || q.r || e.r, ry0 = (q.r || e.r || [27, 31])[1] || rx0,
        lado = Math.abs(q.x) < rx0 * 0.3 ? 0 : s, // 0: olho no meio, onde inclinar não diz nada
        su = r.susto || 0,
        rx = rx0 * (1 + 0.14 * su) * (1 - Math.abs(P.vira) * (lado * P.vira > 0 ? 0.18 : 0)), ry = ry0 * (1 + 0.18 * su),
        X = q.x + P.vira * z * 0.18, Y = q.y === undefined ? e.y || 0 : q.y,
        fecha = clamp(Math.max(r.fecha || 0, P.pisca)),
        baixo = clamp(r.olho || 0),
        sb = r.sobe || [0, 0], sob = lado ? sb[s < 0 ? 0 : 1] : (sb[0] + sb[1]) / 2, bravo = r.bravo || 0, pena = r.pena || 0;
      if ((r.riso || 0) > 0.5) traco(`M${X - rx * 0.9} ${Y + ry * 0.3} Q${X} ${Y - ry * 0.85} ${X + rx * 0.9} ${Y + ry * 0.3}`, e.cor || tinta, Math.max(6, rx * 0.26));
      else if (e.tipo === 'ponto') {
        g.fillStyle = e.cor || tinta;
        if (fecha > 0.55 || ((r.sorri || 0) > 0.9 && baixo > 0.4)) traco(fecha > 0.55 ? `M${X - rx} ${Y} Q${X} ${Y + ry * 0.5} ${X + rx} ${Y}` : `M${X - rx * 1.1} ${Y + ry * 0.3} Q${X} ${Y - ry * 0.9} ${X + rx * 1.1} ${Y + ry * 0.3}`, e.cor || tinta, rx * 0.42);
        else {
          const px = X + ox * rx * 0.4, py = Y - oy * ry * 0.3;
          g.beginPath(); g.ellipse(px, py, rx, ry * (1 - fecha * 1.5), 0, 0, 7); g.fill();
          g.fillStyle = '#ffffff';
          g.beginPath(); g.ellipse(px + rx * 0.32, py - ry * 0.36, rx * 0.34, ry * 0.3, 0, 0, 7); g.fill();
          g.beginPath(); g.ellipse(px - rx * 0.3, py + ry * 0.4, rx * 0.16, ry * 0.15, 0, 0, 7); g.fill();
        }
      } else {
        g.save();
        g.beginPath(); g.ellipse(X, Y, rx, ry, 0, 0, 7);
        if (e.contorno) { g.strokeStyle = e.corContorno || tinta; g.lineWidth = e.contorno * 2; g.stroke(); }
        g.clip();
        g.fillStyle = e.branco || '#ffffff'; g.fillRect(X - rx * 2, Y - ry * 2, rx * 4, ry * 4);
        g.fillStyle = 'rgba(60,40,110,0.13)'; g.beginPath(); g.ellipse(X, Y - ry * 0.95, rx * 1.3, ry * 0.7, 0, 0, 7); g.fill();
        const pr = Math.min(rx, ry) * (e.pupila || 0.62) * (1 - 0.18 * su), px = X + ox * (rx - pr * 0.75) , py = Y - oy * (ry - pr * 0.8);
        if (e.iris) {
          const q = g.createLinearGradient(0, py - pr * 1.25, 0, py + pr * 1.25);
          q.addColorStop(0, V.tom(e.iris, -0.35)); q.addColorStop(1, V.tom(e.iris, 0.3));
          g.fillStyle = q; g.beginPath(); g.ellipse(px, py, pr * 1.3, pr * 1.38, 0, 0, 7); g.fill();
        }
        g.fillStyle = tinta; g.beginPath(); e.fenda ? g.ellipse(px, py, pr * 0.34, pr * 1.2, 0, 0, 7) : g.ellipse(px, py, pr * (e.iris ? 0.8 : 1), pr * (e.iris ? 0.85 : 1.07), 0, 0, 7); g.fill();
        g.fillStyle = '#ffffff';
        g.beginPath(); g.ellipse(px + pr * 0.36, py - pr * 0.42, pr * 0.36, pr * 0.36, 0, 0, 7); g.fill();
        g.beginPath(); g.ellipse(px - pr * 0.36, py + pr * 0.42, pr * 0.17, pr * 0.17, 0, 0, 7); g.fill();
        // pálpebras: a de cima desce com sono e raiva; a de baixo sobe com o sorriso
        const hp = lerp(-ry * 1.25, ry * 1.3, fecha), bx = lerp(ry * 1.3, ry * 0.42, baixo) - fecha * ry * 0.2;
        g.save(); g.translate(X, Y); g.rotate(lado * (pena * 0.24 - bravo * 0.34));
        g.fillStyle = pele; const d = bravo * ry * (lado ? 0.42 : 0.72) + pena * ry * 0.14, fechou = fecha > 0.8;
        g.fillRect(-rx * 2, -ry * 3, rx * 4, ry * 3 + hp + d);
        if ((fecha > 0.04 || bravo > 0.2) && !fechou) { g.fillStyle = tinta; g.fillRect(-rx * 2, hp + d - ry * 0.05, rx * 4, ry * 0.17); }
        g.restore();
        if (baixo > 0.05 || fecha > 0.6) { g.fillStyle = pele; g.beginPath(); g.ellipse(X, Y + bx + ry * 1.1, rx * 1.5, ry * 1.1, 0, 0, 7); g.fill(); }
        g.restore();
        /* olho fechado: a linha dos cílios, senão o olho some da cara */
        const risco = x => { const u = clamp((x / (rx * 0.92) + 1) / 2); return ry * (0.12 + 1.24 * u * (1 - u)); };
        if (fechou) traco(`M${X - rx * 0.92} ${Y + ry * 0.12} Q${X} ${Y + ry * 0.74} ${X + rx * 0.92} ${Y + ry * 0.12}`, e.cor || tinta, Math.max(5, rx * 0.17));
        /* cílios presos na beira da pálpebra, onde ela estiver */
        if (e.cilios) for (const s2 of lado ? [lado] : [-1, 1]) for (const a of [-1.15, -0.73, -0.31]) {
          const cx = Math.cos(a) * s2 * rx * 0.96, th = lado * (pena * 0.24 - bravo * 0.34), borda = ry * 0.96 * Math.sin(-a),
            cy = fechou ? risco(cx) : clamp((hp + d + cx * Math.sin(th)) / Math.cos(th), -borda, borda);
          traco(`M${X + cx} ${Y + cy} l${Math.cos(a) * s2 * rx * 0.4} ${ry * lerp(Math.sin(a) * 0.4, 0.26, fecha)}`, tinta, rx * 0.13);
        }
      }
      if (R.sobrancelha !== false) {
        const b = { cor: tinta, larg: 8, tam: rx0 * 0.68, y: -ry0 - 14, gira: 0, ...R.sobrancelha };
        g.save();
        g.translate(X, Y + b.y - sob * ry0 * 0.42 - su * ry0 * 0.16 + bravo * ry0 * 0.34);
        if (lado) {
          g.rotate(lado * (b.gira + pena * 0.46 - bravo * 0.42));
          traco(`M${-b.tam} ${b.tam * 0.24} Q0 ${-b.tam * (0.42 - bravo * 0.5)} ${b.tam} ${b.tam * 0.24}`, b.cor, b.larg);
        } else {
          // um olho só: uma sobrancelha simétrica. O meio desce na raiva e sobe na pena
          g.rotate((sb[0] - sb[1]) * 0.12);
          const w = b.tam * 1.25, m = w * (0.5 + b.gira + pena * 0.5 - bravo * 0.95);
          traco(`M${-w} ${m * 0.4} Q0 ${-m} ${w} ${m * 0.4}`, b.cor, b.larg);
        }
        g.restore();
      }
      /* lágrimas: filete e gotas em arco */
      const ch = r.choro || 0;
      if (ch > 0.03) {
        const k = rx0 / 27, gota = 'M0 -34 C10 -14 23 0 23 14 A23 23 0 0 1 -23 14 C-23 0 -10 -14 0 -34 Z';
        for (const [w, cor] of [[24, '#ffffff'], [15, '#49bdf0']]) traco(`M${X} ${Y + ry * 0.8} q${s * 13 * k} ${26 * k} ${s * 7 * k} ${62 * ch * k}`, cor, w * ch * k);
        for (let n = 0; n < 4; n++) {
          const f = (t * 1.35 + n / 4 + (s > 0 ? 0.12 : 0)) % 1;
          g.save();
          const v = lado || (n % 2 ? -1 : 1);
          g.translate(X + v * (16 + 165 * f) * k, Y + ry * 0.6 + (-230 * f + 470 * f * f) * k);
          g.rotate(Math.atan2(165 * v, 230 - 940 * f));
          const z2 = k * ch * Math.sin(Math.min(1, f * 0.9 + 0.06) * 3.1);
          g.scale(z2, z2);
          g.lineJoin = 'round'; g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.stroke(new Path2D(gota)); g.fillStyle = '#49bdf0'; g.fill(new Path2D(gota));
          g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(-7, 14, 5, 5, 0, 0, 7); g.fill();
          g.restore();
        }
      }
    });
    g.restore();
  }
  function boca(g, B, traco, tinta, P) {
    const m = { y: 54, larg: 30, traco: 7, cor: tinta, dentro: '#5a1730', lingua: '#ff7f77', dentes: true, ...R.boca },
      w = m.larg * (1 + 0.36 * B.largo) * (1 - 0.06 * B.abre), h = m.larg * 1.25 * B.abre, so = B.sorri, X = P.vira * 5 + (m.x || 0), y = m.y,
      canto = -so * m.larg * 0.3, t = B.torto * m.larg * 0.26,
      E = [X - w, y + canto * 0.5 + t], D = [X + w, y + canto * 0.5 - t];
    if (h < 4) return traco(`M${E[0]} ${E[1]} Q${X} ${y - canto * 1.5} ${D[0]} ${D[1]}`, m.cor, m.traco);
    const meio = so < 0 ? so * m.larg * 1.05 : m.larg * 0.1,
      d = `M${E[0]} ${E[1]} Q${X} ${y + canto * 0.5 + meio} ${D[0]} ${D[1]} C${X + w * 1.02} ${y + h * 1.25} ${X - w * 1.02} ${y + h * 1.25} ${E[0]} ${E[1]} Z`, Q = new Path2D(d);
    g.fillStyle = m.dentro;
    g.fill(Q);
    g.save();
    g.clip(Q);
    if (m.lingua) { g.fillStyle = m.lingua; g.beginPath(); g.ellipse(X, y + h * 1.0, w * 0.72, h * 0.46, 0, 0, 7); g.fill(); }
    if (m.dentes && B.abre > 0.3 && so > -0.3) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(X, y + canto * 0.5 + meio * 0.4, w * 0.86, m.larg * 0.27, 0, 0, 7); g.fill(); }
    g.restore();
    traco(d, m.dentro, m.traco * 0.75);
  }

  /* ---- o que a cena usa ---- */
  const alcance = Math.max((ficha.largura || altura * 0.8) * 0.75, ...lista.filter(p => p.membro).map(p => Math.abs((p.em || [0])[0]) * 1.6 + p.membro.alcance * 1.15)) + 60;
  let ultimo = null;
  const H = {
    ficha, altura, partes: lista.map(p => p.chave),
    /* desenha uma pose pronta. onde: { x, y (chão), esc, gira (em volta dos pés), espelho } */
    desenhar(P0, onde = {}, t = 0, A = { giro: 0, vx: 0, vy: 0 }) {
      const P = { ...SOLTO, ...P0 },
        O = { x: 540, y: 1240, esc: 1, gira: 0, sombra: true, ...onde },
        K = monta(P, t, A),
        maos = [0, 1].map(i => { const p = maoDe(i); return p ? maoEm(K, P, i, p, O) : null; });
      if (O.sombra) V.contato(g0, O.x, O.y, altura * 0.62 * O.esc * (1 - 0.35 * clamp(P.pula)), 0.34 * (ficha.voa ? 0.7 : 1) * (1 - 0.5 * clamp(P.pula)));
      g0.save();
      g0.translate(O.x, O.y);
      g0.rotate(O.gira);
      g0.scale(O.esc, O.esc);
      const arte = g => {
        let feito = !R;
        const pe = p => {
          const J = K.junta(p), i = pes.indexOf(p), c = p.chao || [p.em[0], 0], s = p.dobra ? p.lado : 1, a = P.anda;
          if (K.voa || P.pula > 0.02) { const b = 0.16 * Math.sin(t * 2.6 - 0.9 + i); return [J.x + s * (c[0] - (p.em[0] || 0)) + p.membro.alcance * b * 0.5 - A.vx * 0.05, J.y + p.membro.alcance * 0.86]; }
          const f = a * 6.2832 + (i * 6.2832) / Math.max(2, pes.length) * (pes.length > 2 ? 1.5 : 1);
          return [c[0] * s + (a ? Math.cos(f) * p.membro.alcance * 0.42 : 0), Math.min(0, c[1] || 0) - (a ? Math.max(0, Math.sin(f)) * p.membro.alcance * 0.3 : 0)];
        };
        for (const p of lista) {
          if (p.membro) {
            if (p.papel === 'pe') { membro(g, p, K, pe(p), null, P); continue; }
            const i = bracos.includes(p) && maoDe(0) === p ? 0 : maoDe(1) === p ? 1 : -1;
            if (i >= 0) { if (p.atras) membro(g, p, K, maos[i], P.mao[i], P); continue; }
            // braços a mais acompanham os principais, com atraso
            const lado = p.dobra ? p.lado : Math.sign(p.em[0]) || 1, J = K.junta(p), a = p.membro.alcance, q = p.repouso || [0.55, -0.5];
            membro(g, p, K, [J.x + lado * a * (q[0] + 0.08 * Math.sin(t * 2.1 + lista.indexOf(p))), J.y - a * (q[1] + 0.1 * Math.sin(t * 2.7 + lista.indexOf(p) * 1.3) + 0.25 * (P.rosto.animo || 0))], 'solta', P);
            continue;
          }
          if (p.cauda) { cauda(g, p, K, t, A, P); continue; }
          if (!feito && p.frente && ficha.partes.indexOf(ficha.partes.find(x => x.id === p.id)) > ficha.partes.findIndex(x => x.id === donoRosto.id)) { rosto(g, K, P, t); feito = true; }
          peca(g, p, K, t, P);
        }
        if (!feito) rosto(g, K, P, t);
        [0, 1].forEach(i => { const p = maoDe(i); if (p && !p.atras) { if (O.segura && O.segura.mao === i && O.segura.atras) O.segura.desenha(g, maos[i]); membro(g, p, K, maos[i], P.mao[i], P); } });
      };
      if (O.espelho) g0.scale(-1, 1);
      const m = alcance + Math.abs(P.inclina) * altura;
      V.adesivo(g0, est.adesivo, arte, { cor: est.corAdesivo, sombra: est.sombra, caixa: [-m, -altura * (1.3 + 0.16 * Math.max(0, P.pula)) - 40, m, altura * 0.16 + 30] });
      g0.restore();
      const k = O.espelho ? -1 : 1, noQuadro = q => { if (!q) return q; const [x, y] = vira([q[0] * O.esc * k, q[1] * O.esc], O.gira); return [O.x + x, O.y + y]; };
      const meia = (ficha.largura || altura * 0.6) / 2;
      if (registrar && O.registrar !== false) {
        const alto = altura + P.pula * altura * 0.16, T = g0.getTransform(), C = [[-meia, 0], [meia, 0], [-meia, -alto], [meia, -alto]].map(noQuadro).map(([x, y]) => [T.a * x + T.c * y + T.e, T.b * x + T.d * y + T.f]), X = C.map(q => q[0]), Y = C.map(q => q[1]);
        registrar('personagem', Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y), ficha.nome || '');
      }
      ultimo = { maos: maos.map(noQuadro), rosto: noQuadro(lugar(K, 'rosto')), boca: noQuadro(lugar(K, 'boca')) };
      return H;
    },
    /* atua(c, [[quando, gesto, cara, muda], ...], onde): a cena inteira do personagem. onde é um objeto ou uma função de t */
    atua(c, L, onde = {}) {
      const em = t => {
          const o = { x: 540, y: 1240, esc: 1, ...(typeof onde === 'function' ? onde(t) : onde) };
          return { ...o, olho: o.y + yOlho * o.esc, cima: -1, local: q => noCorpo(o, q) };
        },
        pose = roteiro(c, L, em, ficha.semente || 0),
        t = c.t, h = 0.09,
        P = pose(t), Q = pose(t - h),
        a = em(t), b = em(t - h),
        A = { giro: P.inclina - Q.inclina + (P.cabeca[2] - Q.cabeca[2]) * 0.7, vx: (a.x - b.x) / h / a.esc, vy: (a.y - b.y) / h / a.esc - ((P.pula - Q.pula) * altura * 0.16) / h };
      if (a.espelho) A.vx *= -1;
      return H.desenhar({ ...P, fala: a.fala === undefined ? c.fala : a.fala, anda: a.anda || P.anda }, a, t, A);
    },
    /* onde estão, no quadro, depois de desenhar: para prender objeto, balão ou efeito */
    mao: i => (ultimo ? ultimo.maos[i] : null),
    ponto: n => (ultimo ? ultimo[n] : null),
    gesto,
  };
  return H;
}
module.exports = { criarPersonagem2d };
