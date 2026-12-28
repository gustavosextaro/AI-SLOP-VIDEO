/* Estilo do formato: diorama 3D de poucos polígonos + tipografia arredondada com legenda palavra a palavra. */
const path = require('path');
module.exports = motor => {
  const { clamp, lerp, lin, ramp, ease, back, hash } = motor,
    S = motor.criarPixel(270, 480),
    { K, rect, pl, texto, tw, bay, mixc } = S,
    Z = motor.zonaEm(4),
    CX = Math.round((Z.x0 + Z.x1) / 2);
  const TINTA = '#2c2238',
    CREME = '#fff4dc',
    TURQ = '#2cc7b8',
    AMAR = '#ffd166';
  for (const [n, t] of [
    ['s', 17],
    ['b', 28],
    ['m', 13],
  ])
    S.FONT[n] = motor.fonteBitmap(path.join(motor.FONTES, 'LilitaOne-Regular.ttf'), t, {
      suave: true,
      extra: motor.extra,
    });
  function pilula(x0, y0, x1, y1, c, a = 1) {
    c = K(c);
    x0 = Math.round(x0);
    x1 = Math.round(x1);
    y0 = Math.round(y0);
    y1 = Math.round(y1);
    for (let y = y0; y < y1; y++) {
      const d = Math.min(y - y0, y1 - 1 - y),
        r = d === 0 ? 3 : d === 1 ? 2 : d === 2 ? 1 : 0;
      for (let x = Math.max(0, x0 + r); x < Math.min(270, x1 - r); x++) {
        const i = y * 270 + x;
        S.buf[i] = a < 1 ? mixc(S.buf[i], c, a) : c;
      }
    }
  }
  /* ---- camada editorial ---- */
  function titulo(o, t) {
    const k = back(lin(t, o.a, o.a + 0.28)),
      q = ramp(t, o.b - 0.15, o.b),
      y = Math.round(Z.y0 + 26 - (1 - k) * 90 - q * 110);
    let f = 'b';
    if (tw(o.texto, 'b') > Z.x1 - Z.x0 - 6) f = 's';
    const w = tw(o.texto, f);
    texto(o.texto, CX, y, { f, al: 'c', cor: o.cor || CREME, borda: TINTA, esp: 3 });
    let y1 = y + 6,
      m = w;
    if (o.sub) {
      const s = tw(o.sub, 'm');
      m = Math.max(m, s + 14);
      pilula(CX - s / 2 - 7, y + 8, CX + s / 2 + 8, y + 26, TURQ);
      texto(o.sub, CX, y + 21, { f: 'm', al: 'c', cor: TINTA, esp: 0 });
      y1 = y + 26;
    }
    if (t > o.a + 0.28 && !q) motor.registrar('título', CX - m / 2 - 3, y - 22, CX + m / 2 + 3, y1, o.texto);
  }
  function rotulo(o, t) {
    const w = tw(o.texto, 'm'),
      k = back(lin(t, o.a, o.a + 0.2)),
      x = clamp(o.x, Z.x0 + 2, Z.x1 - w - 16),
      y = o.y,
      c = o.cor || AMAR,
      h = Math.round(9 * k),
      bx = [x, y - 13, x + w + 14, y + 6];
    if (o.alvo) {
      const [tx, ty] = o.alvo,
        sx = clamp(tx, bx[0] + 6, bx[2] - 6),
        sy = ty < y - 4 ? bx[1] : bx[3],
        e = [lerp(tx, sx, k), lerp(ty, sy, k)];
      pl([[tx, ty], e], TINTA, 4);
      pl([[tx, ty], e], c, 1.6);
      S.ell(tx, ty, 4, 4, TINTA);
      S.ell(tx, ty, 2.6, 2.6, c);
    }
    pilula(bx[0], y - 4 - h, bx[2], y - 3 + h, TINTA);
    if (k > 0.8) texto(o.texto, x + 7, y + 1, { f: 'm', cor: c, esp: 0 });
    motor.registrar('rótulo', ...bx, o.texto);
  }
  /* aviso discreto ("ESQUEMA FORA DE ESCALA"), abaixo do lugar do título e do subtítulo */
  function aviso(o, t) {
    const y = o.y === undefined ? Z.y0 + 56 : o.y,
      w = tw(o.texto, 'm') / 2 + 8;
    if (t < o.a + 0.08) return;
    pilula(CX - w, y, CX + w, y + 17, TINTA, 0.8);
    texto(o.texto, CX, y + 13, { f: 'm', al: 'c', cor: AMAR, esp: 0 });
    motor.registrar('aviso', CX - w, y, CX + w, y + 17, o.texto);
  }
  function legenda(c, t) {
    const n = c.lines.length,
      wd = Math.max(...c.lines.map(l => tw(l))) / 2,
      y1 = Z.y1 - 1,
      y0 = y1 - n * 22 - 4;
    motor.registrar('legenda', CX - wd - 5, y0, CX + wd + 5, y1, c.lines.join(' '));
    const todas = c.palavras.flat(),
      at = todas.reduce((m, p, i) => (t >= p.start - 0.04 ? i : m), 0);
    let q = 0;
    c.palavras.forEach((l, i) => {
      const y = y0 + 19 + i * 22,
        esp = S.FONT.s.g[' '].w + 3;
      let x = Math.round(CX - (l.reduce((a, p) => a + tw(p.texto) + esp, 0) - esp) / 2);
      for (const p of l) {
        const w = tw(p.texto),
          on = q++ === at;
        if (on) {
          pilula(x - 6, y - 17, x + w + 7, y + 7, TINTA);
          pilula(x - 4, y - 15, x + w + 5, y + 5, TURQ);
        }
        texto(p.texto, x, y, on ? { cor: TINTA, esp: 0 } : { cor: p.quente ? AMAR : CREME, borda: TINTA, esp: 2 });
        x += w + esp;
      }
    });
  }
  function capa(linhas) {
    let y = Z.y0 + 24;
    linhas.forEach((s, i) => {
      const forte = i === linhas.length - 1;
      let k = forte ? 2 : 1;
      if (tw(s, 'b') * k > 244) k = 1;
      if (forte && k === 2) y += 22;
      texto(s, 135, y, { f: 'b', k, al: 'c', cor: forte ? AMAR : CREME, borda: TINTA, esp: 4 });
      y += 32;
    });
  }

  /* ---- palco: um mundo 3D com céu, luz e névoa próprios ---- */
  function palco(o = {}) {
    const D = motor.criar3d(S),
      ceu = (o.ceu || ['#3b6fa8', '#7fc4c4', '#fbe0a8', '#f7b27a']).map(K);
    if (o.nevoa) {
      D.nevoa.cor = D.rgb(o.nevoa[0]);
      D.nevoa.de = o.nevoa[1];
      D.nevoa.ate = o.nevoa[2];
    }
    if (o.sol) D.luz.dir = (l => o.sol.map(v => v / l))(Math.hypot(...o.sol));
    D.cam.sy = 226;
    D.horizonte = 250;
    D.mascotes = [];
    D.desenhar = () => {
      const n = ceu.length - 1;
      for (let y = 0; y < 480; y++)
        for (let x = 0; x < 270; x++) {
          const v = clamp(y / D.horizonte + (bay(x, y) - 0.5) * 0.05, 0, 0.999) * n,
            i = Math.floor(v);
          S.buf[y * 270 + x] = mixc(ceu[i], ceu[i + 1], Math.round((v - i) * 10) / 10);
        }
      D.render();
      /* a conferência avisa quando o mascote fica cortado pela borda do quadro */
      for (const m of D.mascotes) {
        if (!m.visivel) continue;
        const q = [1e9, 1e9, -1e9, -1e9],
          anda = no => {
            if (!no.visivel) return;
            if (no.geo && no._w)
              for (const p of no._w) {
                const [x, y] = D.projetar(p);
                q[0] = Math.min(q[0], x);
                q[1] = Math.min(q[1], y);
                q[2] = Math.max(q[2], x);
                q[3] = Math.max(q[3], y);
              }
            no.filhos.forEach(anda);
          };
        anda(m);
        motor.registrar('personagem', ...q, 'mascote');
      }
    };
    /* câmera por quadros-chave: [[ref, px,py,pz, ax,ay,az, fov], ...] */
    D.camera = (c, k) => {
      const v = c.kf(k);
      D.cam.pos = v.slice(0, 3);
      D.cam.alvo = v.slice(3, 6);
      if (v[6]) D.cam.fov = v[6];
    };
    return D;
  }
  /* cenário de apoio: ilha redonda, colinas, árvores, nuvens, tufos. o.livre = raio sem objetos no centro */
  function ilha(D, o = {}) {
    const { G, mat, textura, amassar } = D,
      tg = textura(o.grama || '#7fae5c', 14),
      tt = textura(o.terra || '#a8764c', 16),
      W = D.cena,
      r = o.raio || 5.2;
    W.malha(G.cilindro(r, r * 0.86, 0.8, 14), mat('#ffffff', { mapa: tt, rep: [5, 1] }), [0, -0.46, 0]);
    W.malha(G.cilindro(r, r, 0.1, 14), mat('#ffffff', { mapa: tg, rep: [4, 4] }), [0, -0.05, 0]);
    W.malha(
      G.plano(8),
      mat(o.agua || '#5fb3b8', { mapa: textura('#ffffff', 10), rep: [3, 3] }),
      [0, -0.8, 0],
      [90, 1, 90],
      [0, 0, 0],
      { sombra: false },
    );
    const mc = mat(o.colina || '#6d9a86');
    for (let i = 0; i < 11; i++)
      W.malha(
        amassar(G.cone(1, 1, 6), 0.12, i),
        mc,
        [-15 + i * 3, 0.2, -15 - hash(i) * 4],
        [2.2 + hash(i + 3) * 1.4, 2 + hash(i + 6) * 3, 2],
        [0, i, 0],
        { sombra: false },
      );
    const mf = mat('#ffffff', { mapa: textura(o.folha || '#4d8f58', 22) }),
      mt = mat('#8a5a3c');
    for (const [x, z, s] of o.arvores || [
      [-3.3, -1.9, 1.15],
      [3.5, -2.3, 1.3],
      [-2.2, -3.4, 0.95],
      [2.1, -3.8, 1],
    ]) {
      const g = W.grupo({ pos: [x, 0, z], esc: s });
      g.malha(G.cilindro(0.13, 0.2, 1.1, 6), mt, [0, 0.5, 0]);
      for (let j = 0; j < 3; j++)
        g.malha(
          amassar(G.ico(), 0.14, j + x),
          mf,
          [(j - 1) * 0.42, 1.5 + (j === 1) * 0.5, (j % 2) * 0.2],
          0.72 - j * 0.05,
          [0, j, 0],
        );
    }
    const nu = mat('#fff6e6', { brilho: 0.5, semNevoa: true });
    D.nuvens = [];
    for (let i = 0; i < 6; i++) {
      const g = W.grupo({ pos: [-9 + i * 3.6, 6.2 + hash(i) * 2.6, -13 - hash(i + 4) * 4] });
      for (let j = 0; j < 3; j++)
        g.malha(G.ico(), nu, [j * 0.9, hash(i + j) * 0.25, 0], [0.9, 0.34, 0.4], [0, 0, 0], { sombra: false });
      D.nuvens.push(g);
    }
    const sol = W.malha(
      G.cilindro(1.5, 1.5, 0.02, 18),
      mat(o.solCor || '#fff0b8', { brilho: 1, semNevoa: true }),
      o.solPos || [-3.1, 5.2, -17],
      1,
      [Math.PI / 2, 0, 0],
      { sombra: false },
    );
    const tu = [mat('#5f9a4e'), mat('#8cc263')],
      li = o.livre || 2.3;
    for (let i = 0; i < 46; i++) {
      const a = hash(i + 20) * 6.283,
        d = Math.sqrt(hash(i + 90)) * (r - 0.3),
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      if (Math.hypot(x, z * 0.8) < li && z < 3) continue;
      for (let j = 0; j < 3; j++)
        W.malha(
          G.cone(0.05, 0.32 + hash(i + j) * 0.2, 3),
          tu[(i + j) % 2],
          [x + j * 0.09, 0.15, z],
          1,
          [0, j, (j - 1) * 0.3],
          { sombra: false },
        );
    }
    const fl = ['#ff7a7a', '#fff2c4', '#c39bf0'].map(c => mat(c, { brilho: 0.35 }));
    for (let i = 0; i < 16; i++) {
      const a = hash(i + 220) * 6.283,
        d = 2.4 + hash(i + 190) * (r - 2.8);
      W.malha(G.ico(), fl[i % 3], [Math.cos(a) * d, 0.2, Math.sin(a) * d], 0.075, [0, 0, 0], { sombra: false });
    }
    const pe = mat('#ffffff', { mapa: textura('#8d8794', 18) });
    for (let i = 0; i < 12; i++) {
      const a = i * 0.55;
      W.malha(
        amassar(G.ico(), 0.25, i),
        pe,
        [Math.cos(a) * (r - 0.5), 0.02, Math.sin(a) * (r - 0.6)],
        [0.16 + hash(i) * 0.22, 0.14, 0.2],
      );
    }
    D.sol = sol;
    return D;
  }
  /* ---- mascote: monte o bicho do seu tema por opções ----
     cor, barriga, focinho:'bico'|'caixa'|'curto', focinhoCor, orelhas:'redondas'|'pontudas'|'longas'|'nenhuma', crista:cor,
     bracos:'braco'|'asa', rabo:'penas'|'longo'|'curto'|'nenhum', chapeu:'cozinheiro'|'explorador'|'nenhum', lenco:cor, oculos:true, pe:cor */
  function mascote(D, o = {}) {
    const { G, mat, textura } = D,
      b = D.cena.grupo({ pos: o.pos || [0, 0, 0], esc: o.esc || 1 }),
      pe = mat('#ffffff', { mapa: textura(o.cor || '#a87749', 13, null, 5) }),
      ba = mat(o.barriga || '#f1d3a2'),
      fo = mat(o.focinhoCor || '#d1a377'),
      es = mat('#2b2030'),
      br = mat('#ffffff', { brilho: 0.55 }),
      pt = mat(o.pe || '#4a3340'),
      le = o.lenco && mat(o.lenco, { duplo: true });
    b.malha(G.esfera(8, 5), pe, [0, 0.95, 0], [0.56, 0.72, 0.46]);
    b.malha(G.esfera(8, 4), ba, [0, 0.88, 0.13], [0.42, 0.55, 0.39]);
    const cab = b.grupo({ pos: [0, 1.78, 0.04] });
    cab.malha(G.esfera(8, 5), pe, [0, 0, 0], [0.52, 0.47, 0.44]);
    let boca;
    if (o.focinho === 'bico') {
      cab.malha(G.cone(0.2, 0.42, 4), fo, [0, -0.06, 0.52], [1.15, 1, 0.7], [Math.PI / 2, 0, 0]);
      boca = cab.malha(
        G.cone(0.15, 0.3, 4),
        mat('#d9772c'),
        [0, -0.17, 0.45],
        [1.1, 1, 0.45],
        [Math.PI / 2 + 0.1, 0, 0],
      );
      if (o.crista) cab.malha(G.ico(), mat(o.crista), [0, -0.36, 0.42], [0.09, 0.14, 0.06]);
    } else {
      const c = o.focinho === 'curto';
      cab.malha(G.caixa(), fo, [0, -0.12, c ? 0.4 : 0.42], c ? [0.42, 0.26, 0.24] : [0.82, 0.4, 0.46]);
      boca = cab.malha(G.caixa(), pe, [0, c ? -0.29 : -0.33, c ? 0.38 : 0.4], c ? [0.3, 0.08, 0.2] : [0.66, 0.1, 0.36]);
      cab.malha(G.caixa(), es, [0, c ? -0.03 : 0.03, c ? 0.53 : 0.65], [0.13, 0.08, 0.03]);
    }
    if (o.crista)
      for (let i = 0; i < 3; i++)
        cab.malha(
          G.ico(),
          mat(o.crista),
          [0, 0.47 - (i !== 1) * 0.05, 0.2 - i * 0.18],
          [0.075, 0.16 + (i === 1) * 0.05, 0.12],
        );
    if (o.orelhas && o.orelhas !== 'nenhuma')
      for (const s of [-1, 1]) {
        if (o.orelhas === 'redondas') {
          cab.malha(G.esfera(6, 3), pe, [s * 0.38, 0.38, -0.04], [0.16, 0.17, 0.09]);
          cab.malha(G.esfera(6, 3), ba, [s * 0.38, 0.37, 0.02], [0.09, 0.1, 0.06]);
        } else if (o.orelhas === 'pontudas') {
          cab.malha(G.cone(0.2, 0.44, 4), pe, [s * 0.32, 0.5, 0], 1, [0, 0.7, -s * 0.18]);
          cab.malha(G.cone(0.11, 0.28, 4), ba, [s * 0.32, 0.47, 0.09], 1, [0, 0.7, -s * 0.18]);
        } else {
          cab.malha(G.esfera(6, 4), pe, [s * 0.2, 0.74, -0.02], [0.12, 0.42, 0.09], [0, 0, -s * 0.16]);
          cab.malha(G.esfera(6, 4), ba, [s * 0.2, 0.74, 0.05], [0.06, 0.32, 0.05], [0, 0, -s * 0.16]);
        }
      }
    const olhos = [],
      sob = [];
    for (const s of [-1, 1]) {
      const g = cab.grupo({ pos: [s * 0.22, 0.11, 0.4], rot: [0, s * 0.32, 0] });
      g.malha(G.caixa(), br, [0, 0, 0], [0.17, 0.22, 0.05]);
      const p = g.malha(G.caixa(), es, [0, -0.01, 0.03], [0.1, 0.15, 0.04]);
      g.malha(G.caixa(), br, [-0.02, 0.035, 0.055], [0.035, 0.04, 0.01]);
      olhos.push([g, p]);
      sob.push(cab.malha(G.caixa(), es, [s * 0.23, 0.29, 0.42], [0.2, 0.045, 0.05]));
    }
    if (o.oculos)
      for (const s of [-1, 1])
        cab.malha(G.anel(0.15, 0.035, 8, 3), mat('#3a3148'), [s * 0.22, 0.11, 0.47], [1, 1, 1], [Math.PI / 2, 0, 0]);
    const bracos = [];
    for (const s of [-1, 1]) {
      const g = b.grupo({ pos: [s * 0.5, 1.3, 0.02] }),
        m = g.grupo();
      if (o.bracos === 'asa') {
        m.malha(G.esfera(6, 4), pe, [s * 0.04, -0.34, 0], [0.13, 0.4, 0.26]);
        for (let j = 0; j < 3; j++)
          m.malha(
            G.cone(0.09, 0.3, 4),
            pe,
            [s * 0.05, -0.72 + j * 0.03, -0.12 + j * 0.11],
            [0.8, 1, 1],
            [Math.PI, 0, 0],
          );
      } else {
        m.malha(G.cilindro(0.13, 0.11, 0.46, 6), pe, [0, -0.22, 0]);
        const a = m.grupo({ pos: [0, -0.44, 0], rot: [-0.35, 0, 0] });
        a.malha(G.cilindro(0.11, 0.12, 0.36, 6), pe, [0, -0.15, 0]);
        a.malha(G.ico(), fo, [0, -0.36, 0], 0.13);
      }
      bracos.push([g, s]);
    }
    for (const s of [-1, 1]) {
      b.malha(
        G.cilindro(o.bracos === 'asa' ? 0.06 : 0.17, o.bracos === 'asa' ? 0.06 : 0.15, 0.4, 6),
        o.bracos === 'asa' ? pt : pe,
        [s * 0.25, 0.24, 0],
      );
      b.malha(G.caixa(), pt, [s * 0.25, 0.06, 0.12], [0.27, 0.12, 0.44]);
    }
    if (le) {
      b.malha(G.cilindro(0.4, 0.46, 0.16, 8, true), le, [0, 1.42, 0.04]);
      b.malha(
        G.chapa(
          [
            [-0.32, 0],
            [0, -0.46],
            [0.32, 0],
          ],
          0.03,
        ),
        le,
        [0, 1.4, 0.47],
        1,
        [-0.12, 0, 0],
      );
    }
    const rabo = b.grupo({ pos: [0, 0.8, -0.42] });
    if (o.rabo === 'penas')
      for (let i = 0; i < 4; i++)
        rabo.malha(G.cone(0.14, 0.6, 4), pe, [(i - 1.5) * 0.15, 0.25, -0.1], [1, 1, 0.5], [-0.6, 0, -(i - 1.5) * 0.28]);
    else if (o.rabo === 'longo')
      for (let i = 0; i < 4; i++)
        rabo.malha(G.ico(), i === 3 ? ba : pe, [0, i * i * 0.06, -0.12 - i * 0.18], 0.17 - i * 0.015);
    else if (o.rabo === 'curto') rabo.malha(G.ico(), ba, [0, 0, -0.04], 0.15);
    if (o.chapeu === 'cozinheiro') {
      const h = mat('#fffaf0', { brilho: 0.2 });
      cab.malha(G.cilindro(0.33, 0.3, 0.24, 8), h, [0, 0.5, -0.05]);
      for (let i = 0; i < 5; i++)
        cab.malha(G.ico(), h, [Math.cos(i * 1.257) * 0.2, 0.74, Math.sin(i * 1.257) * 0.2 - 0.05], 0.23);
    } else if (o.chapeu === 'explorador') {
      const h = mat('#b98a52');
      cab.malha(G.cilindro(0.68, 0.7, 0.05, 10), h, [0, 0.36, -0.02]);
      cab.malha(G.cilindro(0.3, 0.38, 0.3, 8), h, [0, 0.52, -0.04]);
      cab.malha(G.cilindro(0.385, 0.39, 0.08, 8, true), mat('#5a3a30'), [0, 0.42, -0.04]);
    }
    /* gestos: [braço esq (z,x), braço dir (z,x), inclinação da cabeça (x,y,z), sobrancelha, abertura do olho] */
    const GESTOS = {
      parado: [0.18, 0, 0.18, 0, 0, 0, 0, 0, 1],
      acenar: [0.2, 0, 2.6, 0, -0.05, 0, 0.1, 0.08, 1.05],
      apontar: [0.35, 0.2, 1.55, -0.35, 0, 0.4, 0, 0.05, 1],
      explicar: [0.75, -0.6, 0.85, -0.7, 0.03, 0.2, 0.05, 0.05, 1],
      mostrar: [1.35, -0.2, 1.35, -0.2, -0.08, 0.1, 0, 0.08, 1.1],
      pensar: [0.25, 0, 0.5, -2.1, -0.1, 0.25, 0.14, -0.12, 0.8],
      susto: [2.5, 0, 2.5, 0, -0.2, 0.1, 0, 0.2, 1.35],
      comemorar: [2.8, 0.1, 2.8, 0.1, -0.18, 0, 0, 0.1, 1.1],
      preocupado: [0.6, -1.2, 0.6, -1.2, 0.08, 0.35, 0.08, -0.2, 0.9],
    };
    const bocaY = boca.pos[1];
    /* posar(c, [['inicio','acenar'],['agua','apontar'],...], {olhar:[yaw,pitch]}) — a boca mexe quando há voz */
    b.posar = (c, lista, q = {}) => {
      const t = c.t;
      let v = GESTOS[lista[0][1]].slice(),
        nome = lista[0][1],
        des = 9;
      for (const [r, g] of lista) {
        if (!GESTOS[g]) throw Error(`gesto "${g}" não existe: ${Object.keys(GESTOS).join(', ')}`);
        const a = c.em(r);
        if (t >= a) {
          const u = back(lin(t, a, a + 0.28));
          v = v.map((x, i) => lerp(x, GESTOS[g][i], u));
          nome = g;
          des = t - a;
        }
      }
      const w = Math.sin(t * 3.2),
        viva =
          nome === 'acenar'
            ? Math.sin(t * 11) * 0.3
            : nome === 'comemorar'
              ? Math.sin(t * 12) * 0.25
              : nome === 'susto'
                ? Math.sin(t * 34) * 0.08
                : Math.sin(t * 2.6) * 0.06;
      bracos.forEach(([g, s], i) => {
        g.rot = [v[i * 2 + 1] + w * 0.03, 0, s * (v[i * 2] + (i || nome !== 'acenar' ? viva : 0))];
      });
      const fala = c.falando ? Math.max(0, Math.sin(t * 25)) : 0;
      cab.rot = [
        v[4] + w * 0.025 + fala * 0.03 + (q.olhar ? q.olhar[1] : 0),
        v[5] + (q.olhar ? q.olhar[0] : 0),
        v[6] + Math.sin(t * 1.7) * 0.03,
      ];
      boca.pos[1] = bocaY - fala * 0.07 - (nome === 'susto' ? 0.06 : 0);
      const pisca = t % 3.1 > 2.98 ? 0.15 : 1;
      olhos.forEach(([g]) => (g.esc = [1, v[8] * pisca, 1]));
      sob.forEach((n, i) => {
        n.pos[1] = 0.29 + Math.abs(v[7]) * 0.5;
        n.rot[2] = (i ? -1 : 1) * v[7] * 1.4;
      });
      rabo.rot = [0, Math.sin(t * 5) * 0.16, 0];
      const pulo =
          nome === 'comemorar'
            ? Math.abs(Math.sin(t * 7)) * 0.22
            : nome === 'susto'
              ? Math.max(0, Math.sin(des * 9)) * 0.35 * Math.exp(-des * 3)
              : 0,
        e = 1 + Math.sin(t * 5) * 0.012 - (pulo < 0.03 && nome === 'comemorar' ? 0.05 : 0);
      b.escM = b.escM || b.esc.slice();
      b.esc = [b.escM[0] * (2 - e), b.escM[1] * e, b.escM[2] * (2 - e)];
      b.y0 = b.y0 === undefined ? b.pos[1] : b.y0;
      b.pos[1] = b.y0 + pulo;
    };
    if (D.mascotes) D.mascotes.push(b);
    b.cabeca = cab;
    b.gestos = Object.keys(GESTOS);
    return b;
  }
  /* tronco/pedestal para expor o objeto do tema */
  function pedestal(D, pos, r = 0.95, h = 0.5) {
    const { G, mat, textura } = D,
      g = D.cena.grupo({ pos });
    g.malha(
      G.cilindro(r, r * 1.12, h, 10),
      mat('#ffffff', {
        mapa: textura('#8a5a3c', 18, (x, y) => ((x + ((y * 0.1) | 0)) % 9 < 2 ? '#6b4230' : null)),
        rep: [2, 1],
      }),
      [0, h / 2, 0],
    );
    g.malha(G.cilindro(r * 0.93, r * 0.93, 0.04, 10), mat('#e3b679'), [0, h, 0]);
    g.malha(G.cilindro(r * 0.6, r * 0.6, 0.02, 10), mat('#cf9c5e'), [0, h + 0.02, 0]);
    return g;
  }
  const kit = { ...S, S, ...motor.util, TINTA, CREME, TURQ, AMAR, CX, zona: Z, pilula, palco, ilha, mascote, pedestal };
  return {
    superficie: S,
    kit,
    titulo,
    rotulo,
    aviso,
    legenda,
    capa,
    medir: s => tw(s) + s.split(' ').length * 3,
    larguraLegenda: 214,
    entrada: 'corte',
    corTransicao: AMAR,
    trilha: 'alegre',
  };
};
