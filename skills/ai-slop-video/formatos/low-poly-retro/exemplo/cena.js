/* Leia para aprender a técnica, não para reaproveitar o assunto. Funções explicadas em kit.md e referencias/desenho-3d.md.
   Exemplo completo do formato: uma galinha cozinheira mostra por que a pipoca estoura.
   Um único diorama para o vídeo inteiro; o que muda é câmera, objeto aberto/fechado e atuação do mascote. */
module.exports = k => {
  const { clamp, lerp, lin, ramp, ease, back, hash, TURQ, AMAR } = k,
    D = k.palco({
      ceu: ['#2f6f9f', '#62b3bd', '#c9e3b8', '#ffd99a', '#f9b87c'],
      nevoa: ['#e8c79a', 13, 34],
      sol: [-0.45, 0.85, 0.6],
    }),
    { G, mat, textura, celulas, amassar, juntar } = D,
    W = D.cena;
  k.ilha(D, { livre: 2.4 });
  const ave = k.mascote(D, {
    pos: [-0.98, 0, 0.5],
    cor: '#fff3dc',
    barriga: '#ffe2ae',
    focinho: 'bico',
    focinhoCor: '#f59a35',
    crista: '#e2483d',
    orelhas: 'nenhuma',
    bracos: 'asa',
    rabo: 'penas',
    chapeu: 'cozinheiro',
    lenco: '#2cc7b8',
    pe: '#f59a35',
  });

  /* ---------- grão gigante em corte sobre um fogareiro ---------- */
  // perfil: [raio, altura] de baixo para cima. O mesmo contorno gera o grão inteiro, as metades e o corte
  const PG = [0.72, 0, 0.05],
    perfil = [
      [0, -1],
      [0.24, -0.97],
      [0.3, -0.8],
      [0.44, -0.5],
      [0.66, -0.1],
      [0.8, 0.22],
      [0.8, 0.52],
      [0.62, 0.8],
      [0.32, 0.95],
      [0, 1],
    ];
  k.pedestal(D, PG, 0.92, 0.34);
  const F = W.grupo({ pos: PG });
  const ferro = mat('#4b4658'),
    grelha = F.grupo();
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.78;
    grelha.malha(G.cilindro(0.05, 0.05, 0.62, 5), ferro, [Math.cos(a) * 0.55, 0.62, Math.sin(a) * 0.55]);
  }
  grelha.malha(G.anel(0.55, 0.05, 10, 4), ferro, [0, 0.93, 0]);
  for (const r of [0, 1.571]) grelha.malha(G.caixa(), ferro, [0, 0.93, 0], [1.1, 0.05, 0.06], [0, r, 0]);
  const fogos = [];
  for (let i = 0; i < 7; i++)
    fogos.push(
      F.malha(
        G.cone(0.17, 0.5, 5),
        mat(['#ff6a2a', '#ffb02e', '#ffe98a'][i % 3], { brilho: 1 }),
        [Math.cos(i * 2.4) * 0.3 * (i > 0), 0.6, Math.sin(i * 2.4) * 0.3 * (i > 0)],
        1,
        [0, i, 0],
        { sombra: false },
      ),
    );
  const g = F.grupo({ pos: [0, 1.96, 0] }),
    am = mat('#ffffff', { mapa: textura('#f3a52a', 16) }),
    ponta = mat('#f6dfae'),
    metade = (ini, m, e = 1) =>
      G.torno(
        perfil.map(([r, y]) => [r * e, y * e]),
        7,
        { ini, arco: Math.PI },
      ),
    tras = g.malha(metade(Math.PI / 2, 0), { ...am, duplo: true }),
    frente = g.malha(metade(-Math.PI / 2, 0), { ...am, duplo: true });
  /* silh: contorno plano do grão (perfil espelhado), em tamanho e; vira as camadas do corte */
  const silh = e => {
      const d = perfil.slice(1, -1).map(([r, y]) => [r * e, y * e]);
      return [
        [0, -e],
        ...d,
        [0, e],
        ...d
          .slice()
          .reverse()
          .map(([r, y]) => [-r, y]),
      ];
    },
    cor = g.grupo({ pos: [0, 0, 0.01] }),
    miolo = mat('#ffffff', { mapa: textura('#ffe9bd', 5, celulas('#dba963', 6, 1.2)), rep: [1.15, 1.15], brilho: 0.3 });
  cor.malha(G.chapa(silh(1), 0.02), mat('#b8620f'), [0, 0, 0]);
  cor.malha(G.chapa(silh(0.9), 0.02), miolo, [0, 0, 0.03]);
  cor.malha(
    G.chapa(
      [...Array(10)].map((_, i) => [Math.cos(i * 0.628) * 0.27, -0.56 + Math.sin(i * 0.628) * 0.32]),
      0.02,
    ),
    mat('#ffffff', { mapa: textura('#d8c24e', 6, celulas('#a3892c', 9, 0.9, 4)), rep: [1.6, 1.6], brilho: 0.2 }),
    [0, 0, 0.06],
  );
  const PT = [...Array(13)].map((_, i) => {
      const a = i * 2.4 + 0.4,
        d = Math.sqrt((i + 0.5) / 13) * 0.56;
      return [Math.cos(a) * d, 0.27 + Math.sin(a) * d * 0.85];
    }),
    agua = PT.map(([x, y]) => cor.malha(G.ico(), mat('#35a9ee', { brilho: 0.35 }), [x, y, 0.13], 0.1, [0, x * 5, 0])),
    vap = [...Array(20)].map((_, i) =>
      cor.malha(G.ico(), mat(i % 3 ? '#ffffff' : '#d9f1f7', { brilho: 0.6 }), [0, 0, 0.2], 0.1, [i, i, 0], {
        sombra: false,
      }),
    );
  // as setas ficam à frente do vapor (z 0.5) e têm cor que não aparece no miolo
  const setas = [...Array(6)].map((_, i) => {
    const a = i * 1.047 + 0.52,
      s = cor.grupo({ pos: [0, 0.25, 0.5], rot: [0, 0, a - Math.PI / 2] }),
      m = mat(i % 2 ? '#ff3b3b' : '#a3125f', { brilho: 0.8 });
    s.malha(G.caixa(), m, [0, 0.32, 0], [0.075, 0.2, 0.05]);
    s.malha(G.cone(0.12, 0.18, 4), m, [0, 0.5, 0], [1, 1, 0.5]);
    return s;
  });
  const luzFogo = { pos: [1, 0.9, 1.2], cor: [255, 120, 50], forca: 0, raio: 3.4 };
  D.luz.pontos.push(luzFogo);

  /* ---------- termômetro 3D ---------- */
  const T = W.grupo({ pos: [1.72, 0.1, 0.5] }),
    vidro = mat('#eaf6fb', { brilho: 0.3 }),
    merc = mat('#ff4a3d', { brilho: 0.7 });
  T.malha(G.caixa(), mat('#4b4658'), [0, 1.15, -0.06], [0.36, 2.5, 0.06]);
  T.malha(G.caixa(), vidro, [0, 1.3, 0], [0.18, 1.9, 0.06]);
  T.malha(G.ico(), merc, [0, 0.22, 0.05], 0.19);
  const col = T.malha(G.caixa(), merc, [0, 0.4, 0.05], [0.09, 0.2, 0.05]);
  for (let i = 0; i < 7; i++) T.malha(G.caixa(), mat('#4b4658'), [0.06, 0.6 + i * 0.22, 0.05], [0.07, 0.025, 0.03]);

  /* ---------- pipoca: esferas facetadas unidas ---------- */
  // 13 bolas espalhadas por igual em volta do centro (ângulo de 2.4 rad) e unidas numa malha só
  const lob = n => {
      const l = [];
      for (let i = 0; i < 13; i++) {
        const y = 1 - (2 * (i + 0.5)) / 13,
          r = Math.sqrt(1 - y * y),
          a = i * 2.4 + n,
          q = 0.66,
          s = 0.4 + hash(i + n * 9) * 0.14;
        l.push([
          amassar(G.esfera(7, 4), 0.05, i + n),
          p => [p[0] * s + Math.cos(a) * r * q, p[1] * s + y * q * 0.9, p[2] * s + Math.sin(a) * r * q],
        ]);
      }
      return juntar(...l);
    },
    brancas = [1, 2, 3].map(lob),
    esp = mat('#ffffff', { mapa: textura('#fff6e0', 7), brilho: 0.12 }),
    mAm = mat('#e8901e');
  const pip = (pai, n, pos, e) => {
    const q = pai.grupo({ pos, esc: e });
    q.malha(brancas[n % 3], esp);
    if (e > 0.3)
      for (let i = 0; i < 4; i++)
        q.malha(
          amassar(G.ico(), 0.2, i),
          mAm,
          [Math.cos(i * 1.6) * 0.26, Math.sin(i * 1.6) * 0.22, 0.93],
          [0.17, 0.1, 0.1],
          [0, 0, i * 1.6],
        );
    return q;
  };
  const grande = pip(W, 0, [PG[0], 1.98, PG[2]], 1),
    chuva = [...Array(26)].map((_, i) => pip(W, i, [0, 0, 0], 0.13 + hash(i) * 0.08)),
    monte = [...Array(34)].map((_, i) => {
      const a = i * 2.4,
        d = Math.sqrt(i / 34) * 2.1;
      return pip(
        W,
        i,
        [Math.cos(a) * d + 0.25, 0.14 + Math.max(0, 0.5 - d * 0.22), Math.sin(a) * d * 0.7 + 1],
        0.2 + hash(i + 8) * 0.1,
      );
    });
  const cascas = [...Array(9)].map((_, i) =>
    W.malha(
      amassar(
        G.chapa(
          [
            [-0.2, -0.1],
            [0.18, -0.12],
            [0.24, 0.08],
            [-0.1, 0.16],
          ],
          0.04,
        ),
        0.1,
        i,
      ),
      mat(i % 2 ? '#f3a52a' : '#c96d14', { duplo: true }),
      [0, 0, 0],
    ),
  );
  const inteiro = W.grupo({ pos: [-9, 0, 0] });
  inteiro.malha(G.torno(perfil, 10), am);
  inteiro.malha(G.cilindro(0.27, 0.2, 0.16, 8), ponta, [0, -0.95, 0]);
  g.malha(G.cilindro(0.27, 0.2, 0.14, 8), ponta, [0, -0.96, 0]);

  function mundo(c) {
    // estado do mundo inteiro a partir do tempo: nada depende do quadro anterior
    // abre: a frente do grão sai · ferve: água vira vapor · pr: pressão · foi: já estourou · u: segundos desde o estouro
    const t = c.t,
      abre = c.ramp('dentro+0.35', 0.55),
      ferve = c.ate('fogo+0.1', 'presa'),
      pr = c.ate('pressao', 'graus'),
      boom = c.em('explode'),
      u = t - boom,
      foi = u >= 0,
      fim = c.ramp('cada-0.1', 0.5);
    frente.pos = [abre * 1.1, abre * 0.15, abre * 1.6];
    frente.rot = [0, abre * 1.2, 0];
    frente.visivel = abre < 0.97;
    cor.visivel = abre > 0.1;
    g.visivel = !foi;
    const tr = pr * (0.012 + 0.02 * c.ramp('casca2', 0.3));
    g.pos = [Math.sin(t * 61) * tr, 1.96 + Math.cos(t * 53) * tr, 0];
    g.rot = [0, Math.sin(t * 1.3) * 0.14 * (1 - pr) - 0.1, Math.sin(t * 47) * tr];
    g.escala(1 + pr * 0.07 * (1 + 0.3 * Math.sin(t * 20)));
    const nasce = c.capa ? 1 : back(lin(t, 0.25, 0.7));
    if (t < 1) {
      g.escala(Math.max(0.01, nasce));
    }
    agua.forEach((n, i) => {
      const v = clamp(ferve * 1.8 - (i % 5) * 0.16),
        a = back(clamp(c.lin('agua-0.05', 0.5) * 1.8 - i * 0.06)),
        s = 0.115 * a * (1 - v);
      n.visivel = s > 0.012;
      n.escala(s, s * 1.25, s * 0.7);
      n.pos[1] = PT[i][1] + Math.sin(t * 3 + i) * 0.015;
    });
    vap.forEach((n, i) => {
      const v = clamp(ferve * 2 - hash(i)),
        q = t * (1.4 + pr * 2.6) + i * 1.9,
        a = Math.sin(q * 0.7 + i * 2) * 3.1,
        d = 0.16 + 0.42 * (0.5 + 0.5 * Math.sin(q));
      n.visivel = v > 0.05;
      n.pos = [Math.cos(a) * d, 0.27 + Math.sin(a) * d, 0.16 + (i % 4) * 0.03];
      n.escala(v * (0.06 + hash(i + 4) * 0.05) * (1 - 0.3 * c.ramp('pressao', 0.5)));
    });
    setas.forEach((s, i) => {
      const v = c.ramp('pressao', 0.5) * (0.85 + 0.2 * Math.sin(t * 10 + i));
      s.visivel = v > 0.05;
      s.escala(v, v * (1 + pr * 0.25), v);
    });
    const fg = c.ramp('fogo-0.15', 0.4) * (1 - c.ramp('esfria', 0.4));
    fogos.forEach((n, i) => {
      n.visivel = fg > 0.03;
      const h = fg * (0.8 + pr * 0.6) * (1 + 0.3 * Math.sin(t * 14 + i * 2));
      n.escala(fg, h, fg);
      n.pos[1] = 0.36 + 0.25 * h;
      n.rot[1] = t * 3 + i;
    });
    luzFogo.forca = fg * (0.9 + pr * 0.5 + 0.15 * Math.sin(t * 17));
    grelha.visivel = fim < 0.5;
    const te = back(c.lin('pressao', 0.4)) * (1 - c.ramp('explode', 0.3));
    T.visivel = te > 0.02;
    T.escala(Math.max(0.01, te));
    const h = 0.25 + 1.5 * c.ate('pressao+0.2', 'graus');
    col.escala(0.09, h, 0.05);
    col.pos[1] = 0.3 + h / 2;
    // estouro
    const gr = foi ? back(lin(u, 0, 0.38)) : 0;
    grande.visivel = foi && fim < 1;
    grande.escala(Math.max(0.01, gr * 1.0) * (1 - fim * 0.35));
    grande.pos = [PG[0], 1.98 + Math.sin(clamp(u / 0.75) * 3.14) * 0.55, PG[2]];
    grande.rot = [0, 0.35 * Math.sin(u * 1.4), 0.2 * back(lin(u, 0, 0.7))];
    if (fim > 0) {
      const f = ease(fim);
      grande.visivel = true;
      grande.pos = [lerp(PG[0], 0.85, f), lerp(1.98, 2.05, f) + 0.06 * Math.sin(t * 3), lerp(PG[2], 0.3, f)];
      grande.rot = [0, 0.35 * Math.sin(t * 1.4), 0];
      grande.escala(0.72 + 0.14 * c.batida('avesso', 4));
    }
    cascas.forEach((n, i) => {
      const a = i * 0.698,
        v = 2.4 + hash(i) * 2.2;
      n.visivel = foi && u < 1.6;
      n.pos = [
        PG[0] + Math.cos(a) * v * u,
        2 + Math.sin(a) * v * u + 1.4 * u - 4.4 * u * u,
        0.3 + u * (1.4 + hash(i + 3) * 2),
      ];
      n.rot = [u * 8 + i, u * 6, i];
    });
    chuva.forEach((n, i) => {
      const at = t - boom - hash(i + 3) * 1.2;
      n.visivel = at > 0;
      if (at > 0) {
        const q = (at * 0.62 + hash(i)) % 1,
          a = hash(i + 30) * 6.283,
          r = 0.5 + hash(i + 60) * 2.2;
        n.pos = [PG[0] * 0.4 + Math.cos(a) * r, 5.2 - 5.4 * q * q, -0.9 - Math.abs(Math.sin(a)) * r * 0.8];
        n.rot = [t * 3 + i, t * 2, i];
      }
    });
    monte.forEach((n, i) => {
      const m = back(clamp(c.lin('esfria', 1.6) * 2.2 - i * 0.035));
      n.visivel = m > 0.02 && !(Math.hypot(n.pos[0] + 0.98, n.pos[2] - 0.5) < 0.45);
      n.escala(Math.max(0.01, m) * (0.2 + hash(i + 8) * 0.1));
      n.rot = [i, i * 2, i * 3];
    });
    inteiro.visivel = fim > 0 && c.ramp('virado', 0.35) < 1;
    if (inteiro.visivel) {
      const v = c.ramp('virado', 0.35);
      inteiro.pos = [0.85, 2.05 + 0.06 * Math.sin(t * 3), 0.3];
      inteiro.rot = [0, t * 2 + v * 6, 0];
      inteiro.escala(0.78 * back(lin(fim, 0, 1)) * (1 - v));
      grande.visivel = v > 0.15;
      if (v < 1) grande.escala(Math.max(0.01, 0.72 * back(lin(v, 0.15, 1))));
    }
    D.nuvens.forEach((n, i) => {
      n.pos[0] = -9 + i * 3.6 + Math.sin(t * 0.12 + i) * 0.5;
    });
    ave.rot = [
      0,
      c.kf([
        ['inicio', 0.1],
        ['dentro', 0.1],
        ['agua', 0.42],
        ['pressao', 0.42],
        ['casca2', 0.1],
        ['explode', -0.25],
        ['cada', 0.15],
      ])[0],
      0,
    ];
    /* nos closes o galo sai inteiro do quadro: metade de um mascote na borda parece erro */
    const fora = c.kf([
      ['inicio', 0],
      ['grao+0.1', 0],
      ['agua-0.8', 1],
      ['fogo-0.1', 1],
      ['fogo+0.4', 0],
      ['presa', 0],
      ['casca-0.2', 1],
      ['pressao', 1],
      ['pressao+0.7', 0],
    ])[0];
    ave.pos[0] = -0.98 - 2.4 * (c.capa ? 0 : fora) + 0.12 * fim;
    ave.posar(c, [
      ['inicio', c.capa ? 'mostrar' : 'acenar'],
      ['grao', 'apontar'],
      ['agua', 'explicar'],
      ['fogo', 'apontar'],
      ['presa', 'pensar'],
      ['pressao', 'apontar'],
      ['graus-0.3', 'preocupado'],
      ['explode', 'susto'],
      ['esfria', 'mostrar'],
      ['cada', 'explicar'],
      ['avesso', 'comemorar'],
    ]);
    // [marco, posição x y z, para onde olha x y z, abertura]. Perto de 10 = plano de conjunto; perto de 5 = detalhe
    D.camera(c, [
      ['inicio', 0.4, 2.7, 11.6, -0.02, 1.75, 0, 40],
      ['dentro+0.1', 0.25, 2.6, 10.6, -0.02, 1.8, 0, 40],
      ['agua-0.1', 0.9, 2.4, 5.6, 0.75, 1.9, 0, 40],
      ['fogo-0.1', 0.9, 2.4, 5.3, 0.75, 1.9, 0, 40],
      ['fogo+0.4', -0.2, 1.9, 9.8, -0.12, 1.65, 0, 40],
      ['presa', 0.1, 2.2, 9.5, -0.1, 1.75, 0, 40],
      ['casca+0.2', 1.4, 2.7, 5, 0.8, 1.95, 0, 40],
      ['pressao-0.1', 1.4, 2.7, 4.9, 0.8, 1.95, 0, 40],
      ['pressao+0.5', 0.1, 2.4, 10.8, 0.1, 1.7, 0, 40],
      ['graus', 0.2, 2.3, 10.6, 0.08, 1.75, 0, 40],
      ['aguenta', 0.2, 2.2, 10.7, 0.06, 1.75, 0, 40],
      ['explode', 0.1, 2.3, 10.5, 0, 1.8, 0, 40],
      ['explode+0.3', 0, 2.5, 11.4, 0, 1.95, 0, 40],
      ['espuma', 0, 2.4, 10.4, -0.08, 1.85, 0, 40],
      ['cada+0.4', 0, 2.5, 10.4, 0, 1.75, 0, 40],
      ['fim', -0.3, 2.7, 9.8, -0.05, 1.8, 0, 40],
    ]);
    const q = foi ? Math.exp(-u * 4) : c.ate('casca2', 'explode') * 0.22;
    D.cam.pos[0] += Math.sin(t * 95) * 0.16 * q;
    D.cam.pos[1] += Math.sin(t * 77) * 0.12 * q;
    if (c.capa) {
      D.cam.pos = [0.3, 2.3, 10.4];
      D.cam.alvo = [-0.05, 2.3, 0];
    }
    D.desenhar();
    if (foi && u < 0.5) {
      const e = u / 0.5,
        [x, y] = D.projetar([PG[0], 2, 0.4]);
      k.S.A = 1 - e;
      for (let i = 0; i < 18; i++) {
        const a = i * 0.349,
          r = 40 + e * 150;
        k.poly(
          [
            [x + Math.cos(a) * r, y + Math.sin(a) * r],
            [x + Math.cos(a - 0.06) * 340, y + Math.sin(a - 0.06) * 340],
            [x + Math.cos(a + 0.06) * 340, y + Math.sin(a + 0.06) * 340],
          ],
          i % 2 ? '#fff3a0' : '#ff9a3c',
        );
      }
      k.S.A = 1;
    }
  }
  /* alvo de rótulo preso a um ponto do objeto: acompanha a câmera e o giro */
  const em3d = (p, no) => () => D.projetar(p, no);
  return {
    marcos: {
      dentro: 'dentro',
      grao: 'grão',
      agua: 'água',
      fogo: 'fogo',
      vapor: 'vapor',
      presa: 'presa',
      casca: 'casca',
      pressao: 'pressão',
      graus: 'graus',
      casca2: 'casca#2',
      aguenta: 'não aguenta',
      amido: 'amido',
      explode: 'explode',
      esfria: 'esfria',
      espuma: 'espuma',
      cada: 'cada#2',
      virado: 'virado',
      avesso: 'avesso',
    },
    destaques: ['água', 'vapor', 'casca', 'pressão', 'amido', 'espuma', 'avesso'],
    capa: { em: 'agua+0.4', linhas: ['O SEGREDO DA', 'PIPOCA'] },
    cenas: [
      {
        id: 'abertura',
        titulo: { texto: 'GRÃO GIGANTE!', sub: 'o que tem dentro?', de: 0.15, ate: 'agua-0.4' },
        efeitos: [
          { som: 'pop', em: 0.3 },
          { som: 'mola', em: 0.35 },
          { som: 'whoosh', em: 'dentro+0.6' },
          { som: 'whoosh', em: 'agua-0.3', dur: 0.8 },
        ],
        desenhar: mundo,
      },
      {
        id: 'agua',
        de: 'agua-0.1',
        entra: 'corte',
        titulo: { texto: 'ÁGUA PRESA', ate: 'pressao-0.1' },
        aviso: 'escala', // o corte do grão é um esquema
        rotulos: [
          {
            texto: 'ÁGUA',
            de: 'agua',
            ate: 'fogo',
            x: 190,
            y: 310,
            alvo: em3d([0, 0, 0.1], agua[PT.reduce((m, p, i) => (p[0] - p[1] > PT[m][0] - PT[m][1] ? i : m), 0)]),
          },
          { texto: 'VAPOR', de: 'vapor', ate: 'presa', x: 190, y: 310, alvo: em3d([0.35, 0.2, 0.2], cor) },
          { texto: 'CASCA', de: 'casca', ate: 'pressao-0.1', x: 176, y: 314, alvo: em3d([0.62, -0.1, 0.05], cor) },
        ],
        efeitos: [
          { som: 'pop', em: 'agua' },
          { som: 'chiado', em: 'fogo', dur: 3 },
          { som: 'bolhas', em: 'fogo+0.2', dur: 1.4 },
          { som: 'tique', em: 'casca' },
        ],
        desenhar: mundo,
      },
      {
        id: 'pressao',
        de: 'pressao-0.1',
        entra: 'corte',
        titulos: [
          { texto: 'PRESSÃO SUBINDO', ate: 'graus-0.2' },
          { texto: '180 °C!', cor: '#ff9a7a', sub: 'vai estourar', de: 'graus-0.1' },
        ],
        efeitos: [
          { som: 'pop', em: 'pressao' },
          { som: 'tremor', em: 'pressao+0.3', dur: 3 },
          { som: 'subida', em: 'pressao', ate: 'aguenta' },
          { som: 'estalo', em: 'casca2' },
          { som: 'estalo', em: 'aguenta' },
        ],
        desenhar: mundo,
      },
      {
        id: 'estouro',
        de: 'explode',
        entra: 'clarao',
        titulo: { texto: 'POP!', sub: 'amido vira espuma', cor: AMAR, de: 'explode+0.25' },
        rotulos: [
          { texto: 'AMIDO', de: 'esfria', ate: 'cada', x: 176, y: 312, alvo: em3d([0.55, -0.35, 0.6], grande) },
        ],
        efeitos: [
          { som: 'explosao', em: 'explode' },
          { som: 'mola', em: 'explode+0.1' },
          { som: 'pop', em: 'explode+0.5' },
          { som: 'pop', em: 'explode+0.7', f: 800 },
          { som: 'pop', em: 'explode+1', f: 520 },
          { som: 'whoosh', em: 'espuma' },
        ],
        desenhar: mundo,
      },
      {
        id: 'final',
        de: 'cada-0.1',
        entra: 'corte',
        titulo: { texto: 'DO AVESSO!', sub: 'casca dentro, amido fora', de: 'cada' },
        efeitos: [
          { som: 'pop', em: 'cada' },
          { som: 'whoosh', em: 'virado' },
          { som: 'acerto', em: 'avesso' },
        ],
        desenhar: mundo,
      },
    ],
  };
};
