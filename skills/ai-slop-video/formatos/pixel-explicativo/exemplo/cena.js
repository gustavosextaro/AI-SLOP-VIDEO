/* Exemplo completo do formato: por que a pipoca estoura. Leia para aprender a técnica, não para reaproveitar o assunto.
   Funções k.* explicadas em kit.md e referencias/desenho-pixel.md; c.* em referencias/desenho-comum.md.
   Estrutura: cena externa que intriga → mergulho no corte → pressão → estouro → volta para fora com a síntese. */
module.exports = k => {
  const {
    clamp,
    lerp,
    lin,
    ramp,
    ease,
    hash,
    h2,
    S,
    TEAL,
    TINTA,
    OURO,
    rect,
    ell,
    elo,
    poly,
    pl,
    ring,
    forma,
    blob,
    K,
    KP,
    mixc,
    bay,
    NT,
  } = k;
  // ícone próprio do tema: 11 linhas de 12 caracteres, # pinta
  k.icones.grao = [
    '....####....',
    '..########..',
    '.####..####.',
    '.###....###.',
    '.##########.',
    '.##########.',
    '..########..',
    '..########..',
    '...######...',
    '....####....',
    '.....##.....',
  ];

  /* ---------- o grão: contorno polar, usado por fora e no corte ---------- */
  // RT[grau] = distância do centro até a casca naquela direção. Assim a mesma silhueta serve em qualquer tamanho e giro
  const RT = new Float32Array(361);
  {
    const w = v =>
      v < -0.1
        ? 0.86 * Math.sqrt(Math.max(0, 1 - ((v + 0.1) / 0.82) ** 2))
        : lerp(0.86, 0.3, ease((v + 0.1) / 1.15) ** 1.15) *
          (v > 0.93 ? Math.sqrt(Math.max(0, 1 - ((v - 0.93) / 0.07) ** 2)) : 1);
    for (let i = 0; i <= 360; i++) {
      const a = (i * Math.PI) / 180;
      let r = 1.2;
      while (r > 0.05 && Math.abs(Math.cos(a) * r) > w(Math.sin(a) * r)) r -= 0.004;
      RT[i] = r;
    }
  }
  const raio = a => {
    a = (((a * 57.29578) % 360) + 360) % 360;
    const i = Math.floor(a);
    return lerp(RT[i], RT[i + 1], a - i);
  };
  const AMB = ['#7a3206', '#b0560c', '#dc8616', '#f7b42c', '#ffd452', '#fff0a4'];
  function grao(cx, cy, R, rot = 0, sx = 1) {
    const c = Math.cos(rot),
      s = Math.sin(rot);
    forma(
      cx - R * 1.1,
      cy - R * 1.1,
      cx + R * 1.1,
      cy + R * 1.1,
      (x, y) => {
        // u, v: posição dentro do grão, já desfazendo o giro; q: 0 no centro, 1 na casca
        const a = x - cx,
          b = y - cy,
          u = (a * c + b * s) / R / sx,
          v = (-a * s + b * c) / R,
          q = Math.hypot(u, v) / raio(Math.atan2(v, u));
        if (q > 1) return null;
        if (v > 0.8 - 0.08 * Math.cos(u * 6)) return { c: K(a < 0 ? '#ffeec2' : '#d9b277') };
        // z finge a altura de uma bola: a luz vem do alto à esquerda, e NT põe um pouco de grão
        const z = Math.sqrt(1 - q * q),
          L = -(a / R) * 0.42 - (b / R) * 0.5 + z * 0.62 + 0.02 + (NT(u * 24, v * 24) - 0.5) * 0.12;
        const bx = a / R + 0.3,
          by = b / R + 0.42;
        return bx * bx * 2.2 + by * by * 5 < 0.05 ? 0.99 : L;
      },
      AMB,
      { larg: R < 12 ? 1 : 2 },
    );
  }

  /* ---------- a pipoca: lóbulos de espuma com resto de casca no meio ---------- */
  const ESP = ['#c99a58', '#e2bd82', '#f3dcae', '#fdf1d2', '#fffbee', '#ffffff'];
  function pipoca(cx, cy, R, g = 1, rot = 0, sd = 1, amb = 1) {
    // lóbulos [x, y, raio] em unidades da pipoca; g (0 a 1) faz cada um crescer com um pequeno atraso
    const L = [[0, 0.05, 0.5]];
    for (let i = 0; i < 7; i++) {
      const a = i * 0.8976 + hash(sd + i) * 0.5 + rot,
        d = 0.5 + hash(sd + i + 20) * 0.16;
      L.push([Math.cos(a) * d, Math.sin(a) * d * 0.92, 0.36 + hash(sd + i + 40) * 0.16]);
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + hash(sd + i + 60) + rot;
      L.push([Math.cos(a) * 0.3, Math.sin(a) * 0.26 - 0.06, 0.3 + hash(sd + i + 70) * 0.1]);
    }
    const q = L.map(([x, y, r], i) => {
      const h = clamp(g * 1.7 - (i % 5) * 0.13);
      return [cx + x * R * h, cy + y * R * h, r * R * h, i];
    }).filter(l => l[2] > 0.8);
    // primeiro todos os contornos, depois todos os volumes: os lóbulos se fundem numa forma só
    for (const [x, y, r] of q) ell(x, y, r * 1.08 + (R > 14 ? 2 : 1), r * 1.05 + (R > 14 ? 2 : 1), TINTA);
    for (const [x, y, r, i] of q)
      blob(x, y, r, a => 1 + 0.07 * Math.sin(a * 3 + i * 2 + sd) + 0.04 * Math.sin(a * 7 + i), ESP, {
        ol: R > 30 ? 1.6 : R > 14 ? 1 : 0,
      });
    if (R > 14)
      for (const [x, y, r, i] of q) {
        if (r > 7)
          for (let j = 0; j < 5; j++) {
            const a = hash(i * 9 + j) * 6.28,
              d = r * 0.6 * hash(i * 5 + j + 3);
            ell(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.2 + r * 0.035, 0.8 + r * 0.03, '#ecd3a0');
          }
      }
    if (amb)
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + sd + rot,
          d = R * 0.16 * g,
          r = R * 0.13 * Math.min(1, g * 1.4);
        if (r > 1)
          elo(
            cx + Math.cos(a) * d,
            cy + Math.sin(a) * d * 0.8 + R * 0.04,
            r * 1.25,
            r * 0.7,
            i % 2 ? '#eb9d25' : '#c96d14',
            '#6d2a08',
            a,
          );
      }
  }

  /* ---------- cenário: cozinha em tela maior que o quadro ---------- */
  const COZ = k.tela(440, 700, () => {
    k.azulejos(0, 0, 440, 420);
    for (let y = 0; y < 420; y++)
      for (let x = 0; x < 440; x++) {
        const d = Math.hypot(x - 90, y - 120) / 330;
        if (d > 0.62 + bay(x, y) * 0.3) S.buf[y * 440 + x] = k.mulc(S.buf[y * 440 + x], [0.86, 0.84, 0.9, 0, 0, 4]);
      }
    // janela com jardim
    rect(66, 92, 116, 128, '#4a2a22');
    rect(69, 95, 110, 122, '#d9a662');
    rect(69, 95, 110, 4, '#f3cd8c');
    rect(77, 103, 94, 106, '#4a2a22');
    S.recorte(79, 105, 169, 207, () => {
      for (let y = 105; y < 207; y++)
        for (let x = 79; x < 169; x++)
          k.px(
            x,
            y,
            KP(['#3aa3ae', '#52b5b6', '#74c7bd', '#9cd8c5', '#c5e8cf'])[
              Math.min(4, Math.max(0, Math.floor((y - 105 + (h2(x >> 2, y >> 1) - 0.5) * 7) / 18)))
            ],
          );
      k.nuvem(112, 130, 26);
      k.nuvem(156, 148, 18);
      for (let i = 0; i < 4; i++)
        k.folhagem(84 + i * 28, 200, 22, 20, 170, ['#1f5a50', '#2a6e58', '#3a8560', '#559c66', '#a4cf62'], i * 77 + 4);
    });
    rect(121, 104, 5, 104, '#c18a4c');
    rect(78, 153, 92, 5, '#c18a4c');
    rect(60, 216, 128, 9, '#4a2a22');
    rect(61, 217, 126, 5, '#d9a662');
    poly(
      [
        [104, 198],
        [132, 198],
        [128, 217],
        [108, 217],
      ],
      '#4a1f1c',
    );
    poly(
      [
        [106, 200],
        [130, 200],
        [126, 215],
        [110, 215],
      ],
      '#cf6a45',
    );
    k.folhagem(118, 188, 18, 15, 170, ['#16443c', '#2f7548', '#4a934c', '#8ccb58'], 70);
    // prateleira com potes de milho, sal e temperos
    rect(222, 176, 160, 12, '#4a2a22');
    rect(223, 177, 158, 8, '#a8703f');
    rect(223, 177, 158, 3, '#d9a662');
    for (const x of [238, 360])
      poly(
        [
          [x, 188],
          [x + 8, 188],
          [x, 204],
        ],
        '#4a2a22',
      );
    for (const [x, w, h, c, l, tp] of [
      [232, 30, 46, '#eb9d25', '#fbc648', '#c94a58'],
      [270, 24, 36, '#f6f2e6', '#ffffff', '#2e8f9c'],
      [302, 28, 42, '#a5482c', '#d9774a', '#c94a58'],
      [338, 34, 52, '#eb9d25', '#ffe08a', '#2e8f9c'],
    ]) {
      const y = 176 - h;
      rect(x - 1, y - 1, w + 2, h + 1, TINTA);
      rect(x, y, w, h, '#cfeae6');
      for (let j = 0; j < h - 10; j++)
        for (let i = 2; i < w - 2; i++) {
          const n = h2((x + i) >> 1, (y + j) >> 1);
          k.px(x + i, y + 9 + j, K(n > 0.72 ? l : n > 0.2 ? c : '#8a4a1a'));
        }
      rect(x + 3, y + 6, 2, h - 10, '#ffffff');
      rect(x - 2, y - 8, w + 4, 9, TINTA);
      rect(x - 1, y - 7, w + 2, 7, tp);
      rect(x - 1, y - 7, w + 2, 2, '#ffd9c9');
    }
    // utensílios pendurados
    rect(214, 226, 180, 5, '#22303f');
    rect(214, 226, 180, 2, '#9fb6c2');
    for (const [x, t] of [
      [232, 0],
      [262, 1],
      [366, 2],
      [338, 0],
    ]) {
      rect(x - 1, 230, 4, 40, '#22303f');
      rect(x, 230, 2, 40, '#c9d6dc');
      if (t === 0) {
        elo(x + 1, 281, 10, 13, '#9fb6c2', '#22303f');
        ell(x - 1, 278, 5, 8, '#dcebf0');
      } else if (t === 1) {
        rect(x - 8, 268, 19, 26, '#22303f');
        rect(x - 6, 270, 15, 22, '#9fb6c2');
        for (let i = 0; i < 3; i++) rect(x - 4 + i * 5, 272, 2, 17, '#22303f');
      } else {
        elo(x + 1, 284, 12, 14, '#c94a58', '#22303f');
        ell(x - 2, 280, 5, 6, '#f08a8a');
      }
    }
    // fogão
    rect(0, 410, 440, 290, '#1b2530');
    for (let y = 414; y < 500; y++)
      for (let x = 0; x < 440; x++) {
        const n = NT(x * 0.7, y * 2),
          f = (y - 414) / 86;
        k.px(
          x,
          y,
          KP(['#51606e', '#64757f', '#7e909a', '#9aabb2'])[
            Math.min(3, Math.floor(clamp(n * 0.5 + f * 0.6, 0, 0.99) * 4))
          ],
        );
      }
    rect(0, 410, 440, 5, '#dcebf0');
    for (let y = 500; y < 700; y++)
      for (let x = 0; x < 440; x++)
        k.px(
          x,
          y,
          K(y < 503 ? '#dcebf0' : y > 560 && y < 566 ? '#1b2530' : NT(x * 0.3, y) > 0.55 ? '#c24a3c' : '#b8402f'),
        );
    for (let i = 0; i < 5; i++) {
      const x = 60 + i * 80;
      elo(x, 532, 15, 15, '#2a3440', TINTA);
      ell(x - 1, 530, 12, 12, '#56646f');
      ell(x - 3, 527, 7, 6, '#8b9ca6');
      rect(x - 1, 519, 3, 11, '#fff0d8');
    }
    rect(90, 586, 260, 14, TINTA);
    rect(92, 588, 256, 9, '#9fb6c2');
    rect(92, 588, 256, 3, '#f4fbff');
  });
  const PX = 220,
    PY = 338; // centro da boca da panela no cenário
  /* fundo da panela visto de perto (cena do corte) */
  const FUNDO = k.tela(360, 620, () => {
    const C = KP(['#2a1622', '#43202a', '#652c2e', '#8f3c2c', '#bd5528', '#e27a2a']);
    for (let y = 0; y < 620; y++)
      for (let x = 0; x < 360; x++) {
        const f = (y - 60) / 560 + (NT(x * 0.5, y * 0.5) - 0.5) * 0.22 + Math.sin(x * 0.03 + y * 0.01) * 0.04;
        k.px(x, y, C[Math.min(5, Math.max(0, Math.floor((f + (bay(x, y) - 0.5) * 0.06) * 6)))]);
      }
    for (let i = 0; i < 26; i++) {
      const a = hash(i + 3) * 360,
        b = 40 + hash(i + 33) * 540;
      if (Math.hypot((a - 180) / 1.05, b - 290) < 128) continue;
      grao(a, b, 17 + hash(i) * 9, hash(i + 80) * 6.28);
    }
  });

  function panela(cam, t, fogo) {
    // P converte um ponto do cenário para o quadro; tudo que tem tamanho é multiplicado pelo zoom z
    const z = cam.z,
      P = (x, y) => k.ver(cam, x, y),
      [cx, cy] = P(PX, PY),
      tr = Math.sin(t * 47) * 0.8 * fogo;
    for (let i = 0; i < 9; i++) {
      const [x, y] = P(PX - 80 + i * 20, PY + 104);
      k.chama(x, y, (36 + (i % 3) * 9) * z * fogo, t, i);
    }
    const [gx, gy] = P(PX - 104, PY + 100);
    rect(gx, gy, 208 * z, 7 * z, TINTA);
    rect(gx, gy + 1, 208 * z, 2 * z, '#56646f');
    const RX = 98 * z,
      RY = 27 * z,
      HH = 66 * z,
      X = cx + tr; // cabo, corpo esmaltado, boca
    {
      const a = P(PX + 92, PY + 14),
        b = P(PX + 200, PY - 6);
      pl([a, b], TINTA, 17 * z);
      pl([a, b], '#7a4a2c', 13 * z);
      pl(
        [
          [a[0], a[1] - 3 * z],
          [b[0], b[1] - 3 * z],
        ],
        '#c98b56',
        4 * z,
      );
    }
    forma(
      X - RX - 3,
      cy - 3,
      X + RX + 3,
      cy + HH + RY,
      (x, y) => {
        const u = (x - X) / RX,
          v = y - cy,
          w = 1 - 0.1 * clamp(v / HH) ** 2;
        if (Math.abs(u) > w || v < 0) return null;
        const b = HH + Math.sqrt(1 - (u / w) ** 2) * RY * 0.5;
        if (v > b) return null;
        const n = u / w;
        if (v > 8 * z && v < 12 * z) return { c: K('#ffe9c4') };
        if (Math.abs(n + 0.62) < 0.05 && v > 16 * z && v < HH * 0.8) return 0.98;
        return 0.62 - n * 0.42 - (v / HH) * 0.22 + (h2(x >> 1, y >> 1) - 0.5) * 0.06;
      },
      ['#1d2a62', '#2a3f8f', '#3b5cbd', '#5580dd', '#86adf2', '#d5e6ff'],
    );
    ell(X, cy, RX + 4 * z, RY + 4 * z, TINTA);
    ell(X, cy, RX + 2 * z, RY + 2 * z, '#d5e6ff');
    ell(X, cy + 1.5 * z, RX - 2 * z, RY - 1.5 * z, '#22304a');
    ell(X, cy + 6 * z, RX - 8 * z, RY - 5 * z, '#3a4a66');
    ell(X, cy + 9 * z, RX - 14 * z, RY - 8 * z, '#c98a2c');
    ell(X - 8 * z, cy + 7 * z, RX - 34 * z, RY - 13 * z, '#e3ab44');
    // grãos sorteados uma vez por hash e desenhados do fundo para a frente
    const G = [];
    for (let i = 0; i < 40; i++) {
      const a = hash(i + 5) * 6.283,
        q = Math.sqrt(hash(i + 55));
      G.push([Math.cos(a) * q * 76, Math.sin(a) * q * 14 + 7, i]);
    }
    G.sort((a, b) => a[1] - b[1]);
    for (const [x, y, i] of G) {
      const h = Math.max(0, Math.sin(t * (7 + hash(i) * 5) + i * 2)) * (2 + hash(i + 9) * 9) * fogo;
      grao(X + x * z, cy + (y - h) * z, 7.4 * z, hash(i + 80) * 6.28 + Math.sin(t * 9 + i) * 0.25 * fogo, 0.95);
    }
  }

  /* ---------- o corte do grão ---------- */
  const CX = 135,
    CY = 217,
    R0 = 104,
    AG = [...Array(17)].map((_, i) => {
      const a = i * 2.4 + 0.5,
        d = Math.sqrt((i + 0.6) / 17) * 0.72;
      return [Math.cos(a) * d * 0.86, Math.sin(a) * d * 0.66 - 0.2, 0.7 + hash(i + 4) * 0.6];
    });
  const GOTA = AG.reduce((m, g) => (g[0] * 0.8 + g[1] > m[0] * 0.8 + m[1] ? g : m));
  /* câmera do corte: mergulha na água, recua, vai até a casca e volta para mostrar a pressão */
  const camCorte = c =>
    c.kf([
      ['agua-0.1', 135, 217, 104],
      ['agua+0.5', 112, 236, 176],
      ['fogo-0.1', 112, 238, 186],
      ['vapor-0.2', CX, CY, 104],
      ['presa-0.1', CX, CY, 108],
      ['casca-0.05', 226, 214, 196],
      ['pressao-0.25', 230, 212, 206],
      ['pressao+0.45', 146, CY, 98],
      ['graus', 146, CY, 101],
      ['aguenta+0.3', 146, CY, 106],
      ['explode', 141, CY, 112],
    ]);
  function corte(c, cx, cy, R, q) {
    // q: {calor, vapor, pressao, racha}, cada um de 0 a 1: a cena só diz o estado, esta função desenha
    const inch = 1 + 0.035 * q.pressao * (1 + 0.5 * Math.sin(c.t * 22)),
      tremor = q.pressao * 1.3,
      X = cx + Math.sin(c.t * 51) * tremor,
      Y = cy + Math.cos(c.t * 43) * tremor * 0.7,
      RR = R * inch,
      cel = KP(['#a96f3a', '#d9a662', '#f1cf8e', '#fbe5b4', '#fff5d8']),
      ger = KP(['#7d6a22', '#b39a36', '#dcc75e', '#f3e695']),
      cas = KP(['#7a2f08', '#a84f0c', '#d98218', '#f6b437', '#ffe07a']);
    forma(X - R * 1.15, Y - R * 1.15, X + R * 1.15, Y + R * 1.15, (x, y) => {
      const a = x - X,
        b = y - Y,
        u = a / RR,
        v = b / RR,
        an = Math.atan2(v, u),
        q0 = Math.hypot(u, v) / raio(an);
      if (q0 > 1) return null;
      // de fora para dentro: casca, filete escuro, gérmen e amido
      if (q0 > 0.925) {
        const l =
          0.5 -
          Math.cos(an) * 0.22 -
          Math.sin(an) * 0.34 +
          (q0 > 0.975 ? -0.25 : q0 > 0.95 ? 0.16 : 0) +
          (NT(an * 40, q0 * 30) - 0.5) * 0.2;
        return { c: cas[Math.floor(clamp(l, 0, 0.99) * 5)] };
      }
      if (q0 > 0.9) return { c: K('#5a2208') };
      const e = ((u - 0.02) / 0.3) ** 2 + ((v - 0.6) / 0.33) ** 2;
      if (e < 1) {
        if (e > 0.86) return { c: K('#6b5518') };
        const m = k.celula(a + 200, b + 200, 8, 9, 5);
        return { c: m.d < 0.7 ? ger[0] : ger[Math.floor(clamp(0.75 - e * 0.35 - (m.x + m.y) * 0.05, 0, 0.99) * 4)] };
      }
      const T = R / 104,
        m = k.celula(a / T + 300, b / T + 300, 17, 15, 2),
        lz =
          0.62 -
          (m.x * 0.55 + m.y * 0.8) * 0.035 -
          q0 * 0.16 +
          (m.id - 0.5) * 0.16 +
          (h2((a / T) >> 1, (b / T) >> 1) - 0.5) * 0.1;
      let co = m.d < 0.85 ? cel[0] : cel[Math.floor(clamp(lz, 0, 0.99) * 4) + 1];
      if (q.calor > 0) co = k.mulc(co, [1, 1 - 0.16 * q.calor, 1 - 0.42 * q.calor, 6 * q.calor, 0, 0]);
      return { c: co };
    });
    // água nas frestas → vapor empurrando
    const pt = ([u, v], j = 0) => [X + u * RR, Y + v * RR + j];
    AG.forEach((g, i) => {
      const [x, y] = pt(g, Math.sin(c.t * 2.2 + i) * 1.2),
        v = clamp(q.vapor * 1.9 - (i % 6) * 0.15),
        r = ((7.2 * g[2] * R) / 104) * (q.agua === undefined ? 1 : clamp(q.agua * 1.8 - (i % 7) * 0.12));
      if (v < 1 && r > 0.8) {
        const rr = r * (1 - v * 0.85);
        if (rr > 1) {
          blob(
            x,
            y,
            rr,
            a => 1 + 0.16 * Math.max(0, -Math.sin(a)) ** 4,
            ['#0f3f73', '#1c6fb0', '#36a3dc', '#7fd6f6', '#e6fbff'],
            {},
          );
          ell(x - rr * 0.3, y - rr * 0.4, rr * 0.22, rr * 0.2, '#ffffff');
        }
      }
    });
    if (q.vapor > 0)
      for (let i = 0; i < 46; i++) {
        const g = AG[i % 17],
          s = c.t * (1.2 + q.pressao * 2.2) + i * 1.7,
          a = Math.atan2(Math.sin(s * 0.9 + i) + g[1], Math.cos(s * 1.1 + i * 2) + g[0]),
          d = (0.2 + 0.62 * (0.5 + 0.5 * Math.sin(s * 1.3 + i * 0.7))) * raio(a),
          v0 = Math.sin(a) * d,
          [x, y] = pt([Math.cos(a) * d, v0 > 0.2 ? 0.2 - (v0 - 0.2) * 0.8 : v0]),
          r = (((3.4 + hash(i) * 4.6) * R) / 104) * clamp(q.vapor * 2 - hash(i + 9));
        if (r > 1) {
          S.A = 0.9;
          elo(x, y, r, r * 0.9, i % 3 ? '#e4f6fb' : '#ffffff', '#7fb4c9');
          S.A = 1;
        }
      }
    if (q.pressao > 0.1)
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + 0.39,
          r = raio(a),
          p = 0.5 + 0.5 * Math.sin(c.t * 9 - (i % 2)),
          d0 = (0.5 + p * 0.06) * r,
          d1 = d0 + 0.3 * r * q.pressao;
        k.seta(
          X + Math.cos(a) * d0 * RR,
          Y + Math.sin(a) * d0 * RR,
          X + Math.cos(a) * d1 * RR,
          Y + Math.sin(a) * d1 * RR,
          i % 2 ? OURO : '#ff8a3c',
          5,
        );
      }
    if (q.racha > 0)
      for (const [a0, s] of [
        [-2.2, 1],
        [-0.75, 2],
        [0.35, 3],
        [2.75, 4],
        [-1.45, 5],
      ]) {
        const lado = (e, m) =>
          [...Array(7)].map((_, j) => {
            const f = 1.03 - (j / 6) * 0.42 * q.racha,
              a = a0 + (hash(s * 9 + j) - 0.5) * 0.13 * (j > 0) + e * m * (1 - j / 6) * q.racha;
            return [X + Math.cos(a) * raio(a) * RR * f, Y + Math.sin(a) * raio(a) * RR * f];
          });
        for (const [m, co] of [
          [0.15, TINTA],
          [0.105, '#ff6a1f'],
          [0.05, '#fff3a0'],
        ])
          poly([...lado(-1, m), ...lado(1, m).reverse()], co);
      }
  }

  /* câmera da cena externa: devagar no começo, mergulho acelerado (m * m) até a palavra "água" */
  const camPan = c => {
    const m = ramp(c.t, 1.1, c.em('agua') + 0.05),
      d = m * m;
    return {
      x: lerp(222, PX, m),
      y: lerp(326, PY + 4, m),
      z: lerp(0.98, 5.6, d) + 0.03 * Math.sin(c.t * 0.9),
      r: -0.12 * d,
      sx: 135,
      sy: lerp(216, 217, m),
    };
  };
  return {
    // nome do marco: palavra falada. '#2' é a segunda vez que ela aparece
    marcos: {
      grao: 'grão',
      existe: 'existe',
      agua: 'água',
      fogo: 'fogo',
      vapor: 'vapor',
      presa: 'presa',
      casca: 'casca',
      pressao: 'pressão',
      perto: 'perto',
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
    capa: { em: 0.75, linhas: ['POR QUE A PIPOCA', 'ESTOURA?'] },
    cenas: [
      {
        id: 'panela',
        titulo: { texto: 'POR QUE ESTOURA?', icone: 'pergunta', de: 0.15, ate: 'agua-0.35' },
        efeitos: [
          { som: 'chiado', em: 0, dur: 2.6 },
          { som: 'pop', em: 0.2 },
          { som: 'whoosh', em: 'agua-0.1', dur: 0.9 },
        ],
        desenhar(c) {
          const cam = c.capa ? { x: 222, y: 280, z: 1, sx: 135, sy: 216 } : camPan(c);
          k.mundo(COZ, cam);
          panela(cam, c.t, 1);
          if (cam.z < 2)
            for (const i of [0, 1, 2]) {
              const [x, y] = k.ver(cam, PX - 50 + i * 50, PY - 22);
              k.vapor(x, y, c.t, i, 70);
            }
          // grão herói salta da panela para a câmera
          const u = c.capa ? 0.45 : ramp(c.t, 0.5, 1.5),
            [hx, hy] = k.ver(cam, PX, PY + 2),
            m = c.capa ? 0 : ramp(c.t, 1.1, c.em('agua'));
          if (c.capa) {
            pipoca(135, 212, 46, 1, 0.2, 3);
            pipoca(66, 236, 22, 1, 1, 7);
            pipoca(205, 232, 25, 1, 2, 9);
            grao(100, 262, 9, 0.5);
            grao(178, 268, 9, 2);
          } else {
            const y = lerp(hy - 60 * u - 6 * Math.sin(c.t * 5) * u, CY, m),
              r = lerp(8 + 15 * u, R0, m * m);
            if (m < 1) grao(lerp(hx, CX, m), y, r, lerp(0.5 + Math.sin(c.t * 4) * 0.3, 0, m));
            k.riscos(k.win(c.t, c.em('agua') - 0.9, c.em('agua') + 0.3, 0.4));
          }
        },
      },
      {
        id: 'corte',
        de: 'agua-0.08',
        entra: 'reticula',
        aviso: { ate: 'pressao-0.1' }, // ESQUEMA FORA DE ESCALA; sai antes de o termômetro ocupar o lugar
        titulos: [
          { texto: 'POR DENTRO DO GRÃO', icone: 'lupa', ate: 'pressao-0.1' },
          { texto: 'PANELA DE PRESSÃO', icone: 'fogo', cor: OURO, de: 'pressao-0.1' },
        ],
        rotulos: [
          {
            texto: 'ÁGUA',
            de: 'agua',
            ate: 'fogo',
            x: 196,
            y: 326,
            alvo: c => {
              const [x, y, r] = camCorte(c);
              return [x + GOTA[0] * r, y + GOTA[1] * r];
            },
          },
          {
            texto: 'AMIDO',
            de: 'agua+0.35',
            ate: 'fogo',
            x: 18,
            y: 326,
            alvo: c => {
              const [x, y, r] = camCorte(c);
              return [x - 0.3 * r, y + 0.1 * r];
            },
          },
          { texto: 'VAPOR', de: 'vapor', ate: 'presa', x: 196, y: 326, alvo: () => [CX + 26, CY + 8] },
          {
            texto: 'CASCA',
            de: 'casca',
            ate: 'pressao-0.1',
            x: 18,
            y: 326,
            alvo: c => {
              const [x, y, r] = camCorte(c),
                a = 2.75;
              return [x + Math.cos(a) * raio(a) * r * 0.96, y + Math.sin(a) * raio(a) * r * 0.96];
            },
          },
        ],
        efeitos: [
          { som: 'bolhas', em: 'fogo', dur: 1.5 },
          { som: 'pop', em: 'agua' },
          { som: 'pop', em: 'vapor', f: 760 },
          { som: 'tique', em: 'casca' },
          { som: 'tremor', em: 'pressao', dur: 3 },
          { som: 'subida', em: 'pressao', ate: 'aguenta' },
          { som: 'estalo', em: 'casca2' },
          { som: 'estalo', em: 'aguenta' },
        ],
        desenhar(c) {
          const p = c.ate('pressao', 'graus'),
            z = camCorte(c)[2] / 104,
            cam = {
              x: 180 - (camCorte(c)[0] - CX) * 0.5,
              y: 290 + 4 * Math.sin(c.t * 0.7),
              z: 1.05 + 0.1 * p + (z - 1) * 0.35,
              sx: 135,
              sy: 217,
            };
          k.mundo(FUNDO, cam);
          if (c.t > c.em('fogo') - 0.3) {
            const f = c.ramp('fogo-0.3', 0.5);
            for (let i = 0; i < 10; i++) k.chama(8 + i * 29, 484, (52 + (i % 3) * 16 + p * 22) * f, c.t, i);
          }
          for (let i = 0; i < 12; i++) {
            const u = (c.t * 0.5 + i / 12) % 1;
            ring(20 + hash(i + 3) * 235, 470 - u * 420, 2 + hash(i) * 4, '#ffb45a', 1);
          }
          const [ox, oy, OR] = camCorte(c);
          corte(c, ox, oy, OR, {
            agua: c.ramp('agua', 0.45),
            calor: c.ate('fogo', 'graus'),
            vapor: c.ate('fogo+0.3', 'presa'),
            pressao: c.ate('pressao', 'graus'),
            racha: Math.max(0.45 * c.ramp('casca2', 0.3), c.ramp('aguenta', 0.35)),
          });
          const ca = c.ramp('casca', 0.25) * (1 - c.ramp('pressao', 0.3));
          if (ca > 0) {
            S.A = ca * (0.55 + 0.45 * Math.sin(c.t * 10));
            const q = [];
            for (let i = 0; i < 60; i++) {
              const a = i * 0.10472,
                r = raio(a) * OR * 1.04;
              q.push([ox + Math.cos(a) * r, oy + Math.sin(a) * r]);
            }
            pl(q, OURO, 3, true);
            S.A = 1;
          }
          if (c.t > c.em('perto')) {
            const e = Math.round(lerp(-30, 28, c.pulo('perto', 0.3)));
            k.medidor(e, 134, 150, 0.25 + 0.75 * c.ate('perto', 'graus'));
            if (c.t > c.em('graus') - 0.5) {
              const s = Math.round(lerp(120, 180, c.ate('graus-0.5', 'graus')));
              k.texto(s + '°C', 17, 122, { f: 'b', esp: 2, cor: s >= 180 ? '#ff8a6a' : k.BRANCO });
            }
          }
        },
      },
      {
        id: 'estouro',
        de: 'explode',
        entra: 'clarao',
        titulo: { texto: 'VIROU ESPUMA', icone: 'raio', cor: OURO, de: 'explode+0.35' },
        rotulos: [
          { texto: 'AMIDO', de: 'explode+0.5', ate: 'esfria-0.15', x: 196, y: 326, alvo: () => [172, 238] },
          { texto: 'BOLHAS', de: 'espuma-0.3', ate: 'cada', x: 200, y: 326, alvo: () => [192, 262] },
        ],
        efeitos: [
          { som: 'explosao', em: 'explode' },
          { som: 'mola', em: 'explode+0.15' },
          { som: 'whoosh', em: 'esfria' },
          { som: 'bolhas', em: 'esfria+0.3', dur: 1 },
        ],
        desenhar(c) {
          const u = c.tl,
            b = Math.exp(-u * 4),
            f = c.ramp('esfria', 0.6),
            cam = {
              x: 180 + Math.sin(u * 60) * 5 * b,
              y: 270 + Math.cos(u * 51) * 6 * b,
              z: 1.1 + 0.25 * b,
              sx: 135,
              sy: 217,
            };
          k.mundo(FUNDO, cam);
          if (f > 0) k.tinge([1 - 0.45 * f, 1 - 0.25 * f, 1 + 0.1 * f, 4 * f, 22 * f, 48 * f]);
          if (u < 0.7) {
            const q = u / 0.7;
            S.A = 1 - q;
            for (let i = 0; i < 20; i++) {
              const a = i * 0.314 + 0.1,
                r0 = 60 + q * 190;
              poly(
                [
                  [135 + Math.cos(a) * r0, 215 + Math.sin(a) * r0],
                  [135 + Math.cos(a - 0.07) * 330, 215 + Math.sin(a - 0.07) * 330],
                  [135 + Math.cos(a + 0.07) * 330, 215 + Math.sin(a + 0.07) * 330],
                ],
                i % 2 ? '#fff3a0' : '#ff9a3c',
              );
            }
            S.A = 1;
          }
          k.riscos(k.win(u, 0, 0.8, 0.2) * 1.2);
          const g = k.back(lin(u, 0, 0.42)),
            py = 214 - Math.sin(clamp(u / 0.8) * 3.14) * 22,
            px0 = lerp(135, 104, f);
          pipoca(px0, py, 96 - 22 * f, clamp(g, 0, 1.15), 0.25 * k.back(lin(u, 0, 0.8)) + 0.04 * Math.sin(c.t * 2), 3);
          for (let i = 0; i < 9; i++) {
            const a = i * 0.7 + 0.3,
              v = 150 + hash(i) * 120,
              x = 135 + Math.cos(a) * v * u,
              y = 215 + Math.sin(a) * v * u - 90 * u + 190 * u * u;
            if (u < 1.6) {
              const r = a + u * 9,
                w = 13 + hash(i + 5) * 9,
                P = (p, q) => [x + p * Math.cos(r) - q * Math.sin(r), y + p * Math.sin(r) + q * Math.cos(r)],
                o = [P(-w, 2), P(-w * 0.4, -6), P(w * 0.5, -7), P(w, 1), P(w * 0.3, 1), P(-w * 0.3, 3)];
              poly(o, '#d98218');
              pl([o[1], o[2]], '#ffe07a', 2);
              pl(o, TINTA, 1.6, true);
            }
          }
          k.estilhacos(u, 135, 215, 60, ['#fff8e6', '#fbc648', '#ffffff', '#e2bd82'], {
            v: 230,
            g: 260,
            dur: 1.4,
            tam: 5,
          });
          if (f > 0.1)
            k.lente(192, 250, 56 * k.back(lin(c.t, c.em('esfria') + 0.1, c.em('esfria') + 0.5)), TEAL, () => {
              const pa = lerp(8, 2.6, c.ate('esfria+0.2', 'espuma+0.3')),
                T = KP(['#8a5a2c', '#ab7842', '#c99a5c', '#e0bb7e']);
              for (let y = S.Y0; y < S.Y1; y++)
                for (let x = S.X0; x < S.X1; x++) {
                  const m = k.celula(x + 400 + c.t * 3, y + 400, 27, 25, 11),
                    e = m.d + (NT(x * 0.4, y * 0.4) - 0.5) * 1.4;
                  k.px(
                    x,
                    y,
                    e < pa
                      ? K(e < pa * 0.45 ? '#ffffff' : e < pa * 0.8 ? '#fff6dc' : '#f3dcae')
                      : e < pa + 1.2
                        ? T[0]
                        : T[
                            Math.floor(
                              clamp(0.38 + (m.x * 0.5 + m.y * 0.8) / 26 + (bay(x, y) - 0.5) * 0.12, 0, 0.99) * 4,
                            )
                          ],
                  );
                }
            });
          if (f > 0)
            for (let i = 0; i < 26; i++) {
              const x = hash(i) * 300 + Math.sin(c.t + i) * 12,
                y = (hash(i + 40) * 480 + c.t * 26) % 480;
              S.A = f * 0.8;
              rect(x, y, 2, 2, '#d5f3ff');
              S.A = 1;
            }
        },
      },
      {
        id: 'avesso',
        de: 'cada-0.05',
        titulo: { texto: 'GRÃO DO AVESSO', icone: 'ciclo', de: 'cada+0.1', ate: 'fim' },
        rotulos: [
          { texto: 'CASCA DENTRO', de: 'virado', ate: 'fim', x: 20, y: 322, cor: OURO, alvo: () => [134, 208] },
          { texto: 'AMIDO FORA', de: 'avesso', ate: 'fim', x: 166, y: 322, cor: TEAL, alvo: () => [192, 226] },
        ],
        efeitos: [
          { som: 'pop', em: 'cada+0.1' },
          { som: 'whoosh', em: 'virado' },
          { som: 'sino', em: 'avesso' },
          { som: 'pop', em: 'avesso+0.5', f: 500 },
          { som: 'pop', em: 'avesso+0.8', f: 700 },
        ],
        desenhar(c) {
          const cam = { x: 222, y: 280 + 4 * Math.sin(c.t * 0.8), z: 1.04 + 0.05 * c.p, sx: 135, sy: 216 };
          k.mundo(COZ, cam);
          // balde listrado cheio, embaixo do quadro
          for (let i = 0; i < 22; i++) {
            const x = 26 + ((i * 41) % 218),
              y = 404 - Math.abs(Math.sin(i * 1.7)) * 26 - (1 - Math.abs(x - 135) / 130) * 16;
            pipoca(x, y, 19, 1, i, i * 7 + 2, i % 3 === 0);
          }
          poly(
            [
              [4, 404],
              [266, 404],
              [246, 486],
              [24, 486],
            ],
            TINTA,
          );
          for (let i = 0; i < 9; i++) {
            const a = 7 + i * 28.6,
              b = 26 + i * 24.4;
            poly(
              [
                [a, 407],
                [a + 28.6, 407],
                [b + 24.4, 486],
                [b, 486],
              ],
              i % 2 ? '#fff6e4' : '#d93a42',
            );
            poly(
              [
                [a, 407],
                [a + 6, 407],
                [b + 5, 486],
                [b, 486],
              ],
              i % 2 ? '#ffffff' : '#f06a66',
            );
          }
          rect(2, 400, 266, 8, TINTA);
          rect(4, 402, 262, 4, '#ffd9c9');
          for (let i = 0; i < 9; i++) {
            const u = (c.t * 0.75 + hash(i + 2)) % 1,
              x = 18 + hash(i + 12) * 236;
            pipoca(x, -20 + u * u * 420, 11, 1, c.t * 3 + i, i * 5 + 1, 0);
          }
          // grão gira e se abre em pipoca
          const g = c.ramp('virado', 0.5),
            y = 212 + 4 * Math.sin(c.t * 2.4),
            h = 1 - g;
          S.A = 0.55;
          ell(135, 214, 88, 88, '#fff3c4');
          S.A = 1;
          for (let i = 0; i < 16; i++) {
            const a = i * 0.3927 + c.t * 0.4,
              r = 92 + ((c.t * 26 + (i % 2) * 9) % 18);
            pl(
              [
                [135 + Math.cos(a) * r, 214 + Math.sin(a) * r],
                [135 + Math.cos(a) * (r + 12), 214 + Math.sin(a) * (r + 12)],
              ],
              i % 2 ? '#ffffff' : OURO,
              2,
            );
          }
          if (h > 0.02) grao(135, y, 74 * k.back(lin(c.tl, 0, 0.35)), c.tl * 0.5, Math.max(0.05, h));
          if (g > 0.3) pipoca(135, y, 78, k.back((g - 0.3) / 0.7), 0.3 * Math.sin(c.t * 1.3), 3);
          k.impacto(c.desde('virado+0.35'), 135, y, 70, OURO);
        },
      },
    ],
  };
};
