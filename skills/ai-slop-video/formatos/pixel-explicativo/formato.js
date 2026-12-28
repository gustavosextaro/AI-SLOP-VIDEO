/* Estilo do formato: tipografia, títulos, rótulos, legendas e o kit de desenho que as cenas usam. */
const path = require('path');
module.exports = motor => {
  const { clamp, lerp, lin, ramp, ease, back, hash, h2, kf } = motor,
    S = motor.criarPixel(270, 480),
    { K, KP, px, rect, poly, pl, ell, elo, ring, blob, forma, sprite, placa, texto, tw, NT, bay, mulc, mixc } = S,
    Z = motor.zonaEm(4);
  const TEAL = '#5cf2d6',
    BRANCO = '#fffaf0',
    TINTA = '#160f1e',
    OURO = '#ffd35a',
    CX = Math.round((Z.x0 + Z.x1) / 2) + 2;
  S.FONT.s = motor.fonteBitmap(path.join(motor.FONTES, 'Jersey10-Regular.ttf'), 18.2, { extra: motor.extra });
  S.FONT.b = motor.fonteBitmap(path.join(motor.FONTES, 'Jersey15-Regular.ttf'), 27);
  /* ícones 12×11; acrescente os do seu tema com k.icones.nome = [...linhas] */
  const icones = {
    olho: [
      '............',
      '...######...',
      '..##....##..',
      '.##..##..##.',
      '##..####..##',
      '##..####..##',
      '.##..##..##.',
      '..##....##..',
      '...######...',
      '............',
      '............',
    ],
    gota: [
      '.....##.....',
      '.....##.....',
      '....####....',
      '...######...',
      '...######...',
      '..########..',
      '..##.#####..',
      '..##.#####..',
      '..###..###..',
      '...######...',
      '....####....',
    ],
    escudo: [
      '.....##.....',
      '..########..',
      '.##########.',
      '.####..####.',
      '.####..####.',
      '.##......##.',
      '.####..####.',
      '..###..###..',
      '..########..',
      '...######...',
      '.....##.....',
    ],
    blocos: [
      '.#####.####.',
      '.#####.####.',
      '............',
      '.##.#####.#.',
      '.##.#####.#.',
      '............',
      '.#####.####.',
      '.#####.####.',
      '............',
      '.##.#####.#.',
      '.##.#####.#.',
    ],
    ciclo: [
      '...######...',
      '..##....##.#',
      '.##......###',
      '.#......####',
      '............',
      '#...........',
      '............',
      '####......#.',
      '###......##.',
      '#.##....##..',
      '...######...',
    ],
    mais: [
      '....####....',
      '....####....',
      '....####....',
      '.##########.',
      '.####..####.',
      '.###....###.',
      '.####..####.',
      '.##########.',
      '....####....',
      '....####....',
      '....####....',
    ],
    alerta: [
      '.....##.....',
      '....####....',
      '....#..#....',
      '...##..##...',
      '...##..##...',
      '..###..###..',
      '..###..###..',
      '.##########.',
      '.####..####.',
      '############',
      '############',
    ],
    certo: [
      '..........##',
      '.........###',
      '........###.',
      '.......###..',
      '##....###...',
      '###..###....',
      '.######.....',
      '..####......',
      '...##.......',
      '............',
      '............',
    ],
    fogo: [
      '.....#......',
      '.....##.....',
      '....####....',
      '.#..#####...',
      '.##.######..',
      '.##########.',
      '.####.#####.',
      '.###...####.',
      '.###...###..',
      '..###.###...',
      '....####....',
    ],
    raio: [
      '......####..',
      '.....####...',
      '....####....',
      '...####.....',
      '..########..',
      '.....####...',
      '....####....',
      '...###......',
      '..###.......',
      '.##.........',
      '.#..........',
    ],
    lupa: [
      '..#####.....',
      '.##...##....',
      '##.....##...',
      '##.....##...',
      '##.....##...',
      '.##...##....',
      '..######....',
      '......###...',
      '.......###..',
      '........###.',
      '.........##.',
    ],
    relogio: [
      '...######...',
      '..##....##..',
      '.##..##..##.',
      '##...##...##',
      '##...##...##',
      '##...####.##',
      '##........##',
      '.##......##.',
      '..##....##..',
      '...######...',
      '............',
    ],
    pergunta: [
      '...######...',
      '..########..',
      '..##...###..',
      '.......###..',
      '.....####...',
      '.....###....',
      '.....##.....',
      '............',
      '.....##.....',
      '.....##.....',
      '............',
    ],
  };
  function icone(n, x, y, c = TEAL, s = 1) {
    const r = icones[n];
    if (!r) throw Error(`ícone "${n}" não existe: ${Object.keys(icones).join(', ')}`);
    for (let j = -1; j <= 2; j++) for (let i = -1; i <= 1; i++) sprite(r, x + i, y + j, { '#': TINTA }, s);
    sprite(r, x, y, { '#': c }, s);
  }

  /* ---- camada editorial (chamada pelo motor) ---- */
  function titulo(o, t) {
    const y = Z.y0 + 2,
      k = back(lin(t, o.a, o.a + 0.24)),
      q = ramp(t, o.b - 0.15, o.b),
      lt = Math.max(tw(o.texto, 'b'), o.sub ? tw(o.sub) : 0),
      cabe = lt + 43 <= Z.x1 - Z.x0,
      ic = o.icone ? (cabe ? 31 : 17) : 0,
      w = ic + lt,
      x = Math.round(lerp(-190, Z.x0 + 6, k) - q * 230),
      x1 = x + w + 6,
      y1 = y + (o.sub ? 45 : 29);
    placa(x - 6, y, x1, y1);
    if (o.icone) icone(o.icone, x, y + (cabe ? 4 : 9), o.cor || TEAL, cabe ? 2 : 1);
    texto(o.texto, x + ic, y + 21, { f: 'b', esp: 2 });
    if (o.sub)
      texto(o.sub.slice(0, Math.ceil(lin(t, o.a + 0.1, o.a + 0.32) * o.sub.length)), x + ic, y + 38, {
        cor: o.cor || TEAL,
      });
    if (t > o.a + 0.24 && !q) motor.registrar('título', x - 6, y, x1, y1, o.texto);
  }
  /* rótulo com linha até o alvo. x,y = canto da linha de base do texto (em pixels 270×480) */
  function rotulo(o, t) {
    const s = o.texto,
      c = o.cor || BRANCO,
      k = lin(t, o.a, o.a + 0.15),
      w = tw(s),
      x = clamp(o.x, Z.x0 + 3, Z.x1 - w - 4),
      y = o.y,
      bx = [x - 3, y - 13, x + w + 3, y + 5];
    if (o.alvo) {
      const [tx, ty] = o.alvo,
        sx = clamp(tx, bx[0] + 3, bx[2] - 3),
        sy = clamp(ty, bx[1], bx[3]),
        d = Math.hypot(tx - sx, ty - sy) || 1,
        R = 4,
        ex = tx - ((tx - sx) / d) * R,
        ey = ty - ((ty - sy) / d) * R;
      if (d > R + 2) {
        const m = [lerp(ex, sx, k), lerp(ey, sy, k)];
        pl([[ex, ey], m], TINTA, 3);
        pl([[ex, ey], m], c, 1);
      }
      ring(tx, ty, R + 1, TINTA, 3);
      ring(tx, ty, R, c, 1.3);
    }
    const n = Math.floor(lin(t, o.a + 0.05, o.a + 0.2) * s.length);
    if (n > 0) texto(s.slice(0, n), x, y, { cor: c });
    motor.registrar('rótulo', ...bx, s);
  }
  /* aviso discreto ("ESQUEMA FORA DE ESCALA"), sempre abaixo do lugar do título, alinhado com ele */
  function aviso(o, t) {
    const y = o.y === undefined ? Z.y0 + 49 : o.y,
      w = tw(o.texto),
      n = Math.ceil(lin(t, o.a, o.a + 0.3) * o.texto.length);
    placa(Z.x0, y, Z.x0 + w + 13, y + 17, 0.3);
    texto(o.texto.slice(0, n), Z.x0 + 6, y + 13, { cor: o.cor || OURO });
    motor.registrar('aviso', Z.x0, y, Z.x0 + w + 13, y + 17, o.texto);
  }
  function legenda(c) {
    const n = c.lines.length,
      wd = Math.max(...c.lines.map(l => tw(l))) >> 1,
      y1 = Z.y1 - 1,
      y0 = y1 - (n === 1 ? 24 : 42);
    placa(CX - wd - 8, y0, CX + wd + 9, y1, 0.4);
    motor.registrar('legenda', CX - wd - 8, y0, CX + wd + 9, y1, c.lines.join(' '));
    c.palavras.forEach((l, i) => {
      const y = y0 + 16 + i * 19,
        tot = tw(l.map(p => p.texto).join(' '));
      for (const passo of [0, 1]) {
        let x = Math.round(CX - tot / 2);
        for (const p of l) {
          if (passo) S.glyphs(p.texto, x, y, p.quente ? OURO : BRANCO, 's');
          else texto(p.texto, x, y, { cor: TINTA, esp: 2, borda: TINTA });
          x += tw(p.texto) + 1 + S.FONT.s.g[' '].w;
        }
      }
    });
  }
  /* capa: até 3 linhas; a última é a palavra forte, maior e colorida */
  function capa(linhas) {
    let y = Z.y0 + 22;
    linhas.forEach((s, i) => {
      const forte = i === linhas.length - 1;
      let k = forte ? 2 : 1;
      if (tw(s, 'b') * k > 238) k = 1;
      if (forte) y += k === 2 ? 26 : 6;
      const w = tw(s, 'b') * k,
        x = 135 - w / 2;
      for (let a = -3; a <= 3; a++) for (let b = -3; b <= 5; b++) S.glyphs(s, x + a, y + b, TINTA, 'b', k);
      S.glyphs(s, x, y, forte ? TEAL : BRANCO, 'b', k);
      y += 27;
    });
  }

  /* ---- peças prontas para cenas ---- */
  const riscos = (k, cx = 135, cy = 215, cor = '#fff3da') => {
    if (k > 0)
      for (let i = 0; i < 46; i++) {
        const a = hash(i + 3) * 6.283,
          r = 90 + hash(i + 31) * 70 + k * 50,
          l = (16 + hash(i + 61) * 60) * k;
        pl(
          [
            [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.35],
            [cx + Math.cos(a) * (r + l), cy + Math.sin(a) * (r + l) * 1.35],
          ],
          i % 3 ? cor : OURO,
          i % 4 ? 1 : 2,
        );
      }
  };
  /* estilhaços: u = segundos desde o estouro */
  const estilhacos = (u, x, y, n, cores, { v = 60, g = 90, dur = 0.9, s = 0, tam = 3 } = {}) => {
    if (u < 0 || u > dur) return;
    for (let i = 0; i < n; i++) {
      const a = hash(i + s) * 6.283,
        q = v * (0.35 + hash(i + s + 50));
      if (hash(i + 9) < (u / dur) * 0.9) continue;
      rect(
        x + Math.cos(a) * q * u,
        y + Math.sin(a) * q * u - v * 0.4 * u + g * u * u * 0.5,
        1 + (i % tam),
        1 + (i % 2),
        cores[i % cores.length],
      );
    }
  };
  const impacto = (u, x, y, r = 40, cor = '#ff7a6a') => {
    if (u < 0 || u > 0.6) return;
    const q = u / 0.6;
    S.A = 1 - q;
    for (let i = 0; i < 14; i++) {
      const a = i * 0.449,
        d = r + q * 34;
      pl(
        [
          [x + Math.cos(a) * d, y + Math.sin(a) * d],
          [x + Math.cos(a) * (d + 12), y + Math.sin(a) * (d + 12)],
        ],
        i % 2 ? cor : '#fff3da',
        2,
      );
    }
    S.A = 1;
  };
  const chama = (x, y, h, t, s = 0) => {
    const f = (k, c) => {
      const p = [],
        w = h * 0.3 * k,
        H = h * k * (1 + 0.14 * Math.sin(t * 13 + s * 2.1) + 0.08 * Math.sin(t * 23 + s));
      for (let i = 0; i <= 12; i++) {
        const q = i / 12;
        p.push([
          x - w * Math.sin(q * 3.14) * (1 - q * 0.35) * 1.15 + Math.sin(t * 9 + q * 4 + s) * q * q * w * 0.55,
          y - q * H,
        ]);
      }
      for (let i = 12; i >= 0; i--) {
        const q = i / 12;
        p.push([
          x + w * Math.sin(q * 3.14) * (1 - q * 0.35) * 1.15 + Math.sin(t * 9 + q * 4 + s) * q * q * w * 0.55,
          y - q * H,
        ]);
      }
      poly(p, c);
    };
    f(1.12, '#a5281c');
    f(1, '#f2622a');
    f(0.72, '#ffb02e');
    f(0.42, '#fff0a0');
  };
  const vapor = (x, y, t, s = 0, h = 60) => {
    for (let i = 0; i < 6; i++) {
      const u = (t * 0.45 + i / 6 + s * 0.37) % 1,
        r = 3 + u * 8;
      S.A = 0.75 * (1 - u) * Math.min(1, u * 6);
      ell(x + Math.sin(u * 6 + s + t) * 7 * u, y - u * h, r, r * 0.85, i % 2 ? '#f4fbff' : '#cfe6ee');
    }
    S.A = 1;
  };
  const seta = (x0, y0, x1, y1, cor = OURO, w = 5) => {
    const a = Math.atan2(y1 - y0, x1 - x0),
      c = Math.cos(a),
      s = Math.sin(a),
      L = Math.hypot(x1 - x0, y1 - y0),
      P = (u, v) => [x0 + u * c - v * s, y0 + u * s + v * c],
      h = w * 1.5;
    for (const [d, q] of [
      [2, TINTA],
      [0, cor],
    ]) {
      poly([P(-d, -w / 2 - d), P(L - h, -w / 2 - d), P(L - h, w / 2 + d), P(-d, w / 2 + d)], q);
      poly([P(L - h - d * 0.7, -w - d * 1.4), P(L + d * 1.6, 0), P(L - h - d * 0.7, w + d * 1.4)], q);
    }
  };
  /* termômetro/medidor vertical: v 0..1 */
  const medidor = (x, y, h, v, cor = '#e8323f') => {
    rect(x - 8, y - 2, 16, h - 2, TINTA);
    ell(x, y + h + 2, 15, 15, TINTA);
    rect(x - 6, y, 12, h - 4, '#f7fbff');
    ell(x, y + h + 2, 13, 13, '#f7fbff');
    const q = Math.floor(clamp(v) * (h - 14));
    rect(x - 3, y + h - 8 - q, 6, q + 8, cor);
    ell(x, y + h + 2, 9, 9, cor);
    ell(x - 3, y + h - 1, 3, 3, '#ffd5cf');
    for (let i = 0; i * 10 < h - 18; i++) rect(x + 3, y + 8 + i * 10, 4, 1, TINTA);
  };
  const barra = (x, y, w, v, cor = TEAL) => {
    rect(x, y, w, 9, TINTA);
    const n = Math.floor((w - 4) / 6);
    for (let q = 0; q < Math.floor(clamp(v) * n); q++) rect(x + 2 + q * 6, y + 2, 5, 5, cor);
  };
  /* janela com moldura mostrando outro desenho ("por dentro", comparações) */
  const janela = (x, y, w, h, cor, fn) => {
    rect(x - 4, y - 4, w + 8, h + 8, TINTA);
    rect(x - 2, y - 2, w + 4, h + 4, cor);
    S.recorte(x, y, x + w, y + h, fn);
  };
  const lente = (cx, cy, r, cor, fn) => {
    if (r < 3) return;
    const g = S.buf.slice();
    S.recorte(cx - r, cy - r, cx + r + 1, cy + r + 1, fn);
    for (let y = Math.max(0, Math.floor(cy - r - 1)); y <= Math.min(479, cy + r + 1); y++)
      for (let x = Math.max(0, Math.floor(cx - r - 1)); x <= Math.min(269, cx + r + 1); x++)
        if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > r - 0.5) S.buf[y * 270 + x] = g[y * 270 + x];
    ring(cx, cy, r + 3, TINTA, 5);
    ring(cx, cy, r + 1.5, cor, 2.4);
  };
  /* tecido de células: devolve {d: distância à borda, id, n: posição 0..1 dentro da célula} */
  const celula = (x, y, tx, ty = tx, s = 0) => {
    const gx = Math.floor(x / tx),
      gy = Math.floor(y / ty);
    let a = 1e9,
      b = 1e9,
      id = 0,
      ax = 0,
      ay = 0;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const u = gx + i,
          v = gy + j,
          cx = (u + 0.2 + 0.6 * h2(u + s, v)) * tx,
          cy = (v + 0.2 + 0.6 * h2(u, v + s + 99)) * ty,
          d = Math.hypot(x - cx, ((y - cy) * tx) / ty);
        if (d < a) {
          b = a;
          a = d;
          id = h2(u + 7 + s, v + 3);
          ax = x - cx;
          ay = y - cy;
        } else if (d < b) b = d;
      }
    return { d: (b - a) / 2, id, x: ax, y: ay };
  };
  /* cenários */
  const ceu = (
    w,
    h,
    cores = ['#2c93a5', '#3aa3ae', '#52b5b6', '#74c7bd', '#9cd8c5', '#c5e8cf', '#e6f2d4'],
    faixa = 39,
  ) => {
    const c = KP(cores);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        px(
          x,
          y,
          c[
            Math.min(
              c.length - 1,
              Math.max(0, Math.floor((y + (h2(x >> 2, y >> 1) - 0.5) * 7 + Math.sin(x * 0.03) * 4) / faixa)),
            )
          ],
        );
  };
  const nuvem = (cx, cy, w, luz = '#f7fbef', som = '#d9f0e2') => {
    for (let i = 0; i < 9; i++) {
      const f = i / 8 - 0.5;
      ell(cx + f * w * 1.7, cy - (0.25 - f * f) * w * 0.55, w * 0.24, w * 0.17, i % 3 ? som : luz);
    }
    rect(cx - w * 0.95, cy + w * 0.08, w * 1.9, 3, som);
  };
  const folhagem = (cx, cy, rx, ry, n, pal, s = 1, tam = 1) => {
    pal = KP(pal);
    for (let i = 0; i < n; i++) {
      const f = i / n,
        a = hash(s + i * 1.3) * 6.283,
        q = Math.sqrt(hash(s + i * 2.7)),
        x = cx + Math.cos(a) * rx * q,
        y = cy + Math.sin(a) * ry * q;
      let l = 0.55 - (Math.cos(a) * 0.35 + Math.sin(a) * 0.8) * q * 0.55 + (hash(s + i * 3.1) - 0.5) * 0.35;
      l = Math.min(l, f * 1.6);
      const k = Math.floor(clamp(l, 0, 0.999) * pal.length),
        z = (2 + Math.floor(hash(s + i) * 2)) * tam,
        d = hash(s + i * 5) > 0.5 ? 1 : -1;
      for (let j = 0; j < z + 1; j++)
        for (let m = 0; m <= Math.min(j, z - j) + 1; m++) px(x + d * j, y + m - j * 0.5, pal[k]);
      if (k > 2) px(x, y, pal[Math.min(k + 1, pal.length - 1)]);
    }
  };
  const grama = (y0, w, h, pal = ['#2d6b3c', '#3b8143', '#50994a', '#6db255']) => {
    const g = KP(pal);
    for (let y = y0; y < h; y++)
      for (let x = 0; x < w; x++)
        px(x, y, g[Math.min(3, Math.floor((h2(x >> 2, y >> 1) * 0.5 + h2(x >> 3, y >> 2) * 0.5) * 4))]);
    for (let i = 0; i < w; i++) {
      const x = hash(i + 900) * w,
        y = y0 + hash(i + 1200) * (h - y0);
      pl(
        [
          [x, y],
          [x + hash(i + 4) * 4 - 2, y - 3 - hash(i) * 5],
        ],
        ['#79bd5a', '#2a6239', '#a4d668'][i % 3],
        1,
      );
    }
  };
  const azulejos = (x0, y0, x1, y1, o = {}) => {
    const w = o.w || 34,
      h = o.h || 26,
      C = KP(o.pal || ['#6fa3a6', '#e4f5ec', '#93c4c0', '#c2e4db', '#b4dbd3', '#f2c98f']);
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const r = Math.floor(y / h),
          q = x + ((r & 1) * w) / 2,
          u = q % w,
          v = y % h,
          n = h2(Math.floor(q / w), r);
        px(
          x,
          y,
          u < 1 || v < 1
            ? C[0]
            : u < 3 || v < 3
              ? C[1]
              : u > w - 3 || v > h - 3
                ? C[2]
                : n > 0.88
                  ? C[5]
                  : n > 0.5
                    ? C[3]
                    : C[4],
        );
      }
  };
  const madeira = (x0, y0, x1, y1, o = {}) => {
    const w = KP(o.pal || ['#3f2219', '#8a5635', '#a56b41', '#bd8350', '#d29b63']),
      t = o.tabua || 58;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const r = Math.floor((y - y0) / t),
          v = (y - y0) % t,
          q = r * 131,
          n = NT((x >> 1) / 2 + q, y + q),
          k = Math.sin((v + 6 * Math.sin(x * 0.012 + r * 2)) * 0.42 + r) * 0.5 + 0.5;
        px(
          x,
          y,
          v < 2
            ? w[0]
            : (x + q * 3) % 236 < 2
              ? w[0]
              : v < 4
                ? w[4]
                : w[1 + Math.floor(clamp(n * 0.55 + k * 0.42, 0, 0.99) * 3.2)],
        );
      }
  };

  /* ---- conto sem fala: rosto, selo, símbolos, pulo e chuva ---- */
  /* tempo em passos: o movimento anda q vezes por segundo, como desenho quadro a quadro */
  const passo = (t, q = 12) => Math.floor(t * q + 1e-6) / q;
  const HUMOR = ['feliz', 'rindo', 'triste', 'espanto', 'bravo', 'apertado', 'dorme'];
  /* rosto de olhos, boca e bochecha para pôr em qualquer objeto; e = tamanho em pixels de cada ponto */
  const rosto = (x, y, humor = 'feliz', t = 0, o = {}) => {
    if (!HUMOR.includes(humor)) throw Error(`humor "${humor}" não existe: use ${HUMOR.join(', ')}`);
    const { e = 1, cor = TINTA, face = '#ff8fa3', olha = 0, larg = 6 } = o,
      p = (a, b, w, h, c = cor) => rect(Math.round(x + a * e), Math.round(y + b * e), Math.max(1, Math.round(w * e)), Math.max(1, Math.round(h * e)), c),
      pisca = (t + x * 0.013) % 3.1 < 0.12 && !['rindo', 'apertado', 'espanto'].includes(humor),
      dx = clamp(olha, -1, 1);
    if (face) for (const q of [-1, 1]) p(q * (larg + 2.5) - 1.5, 2, 3, 2, face);
    for (const q of [-1, 1]) {
      const c = q * larg - 1 + dx;
      if (humor === 'rindo') { p(c - 1, 0, 1, 1); p(c, -1, 2, 1); p(c + 2, 0, 1, 1); }
      else if (humor === 'apertado') for (let i = -1; i <= 1; i++) p(c + 0.5 - q * (Math.abs(i) - 1), i, 1, 1);
      else if (humor === 'dorme' || pisca) p(c - 0.5, 0, 3, 1);
      else if (humor === 'espanto') { p(c - 1, -3, 4, 6); p(c - 2, -2, 6, 4); p(c - 1, -2, 4, 4, '#ffffff'); p(c + dx * 0.8, -1, 2, 2); }
      else { p(c, -1.5, 2, 3); p(c, -1.5, 1, 1, '#ffffff'); }
      if (humor === 'triste') { p(q > 0 ? c : c + 0, -4, 1.5, 1); p(q > 0 ? c + 1.5 : c - 1.5, -3, 1.5, 1); }
      if (humor === 'bravo') { p(q > 0 ? c - 1 : c + 1.5, -3, 1.5, 1); p(q > 0 ? c + 0.5 : c, -4, 1.5, 1); }
    }
    if (humor === 'rindo') { p(-2, 2, 4, 1); p(-1.5, 3, 3, 2); p(-1, 4, 2, 1, '#ff6b7d'); }
    else if (humor === 'espanto') { p(-1, 3, 2, 3); }
    else if (humor === 'triste' || humor === 'apertado') { p(-1, 3, 2, 1); p(-2, 4, 1, 1); p(1, 4, 1, 1); }
    else if (humor === 'bravo') p(-1.5, 3.5, 3, 1);
    else { p(-2, 2.5, 1, 1); p(-1, 3.5, 2, 1); p(1, 2.5, 1, 1); }
  };
  /* selo de certo (true), errado (false) ou espera (null); u = segundos desde a troca */
  const selo = (x, y, ok = null, u = 9, r = 8) => {
    const k = ok === null ? 1 : 0.6 + 0.4 * back(lin(u, 0, 0.25)), R = Math.round(r * k), c = ok === null ? '#8a86a8' : ok ? '#38b26d' : '#ef4b5e';
    ell(x, y + 1, R + 2, R + 2, TINTA);
    ell(x, y, R, R, c);
    if (ok === null) return ell(x, y, R * 0.35, R * 0.35, '#c9c6dd');
    ring(x, y, R, mixc(K(c), K('#ffffff'), 0.45), 1);
    const w = Math.max(1, Math.round(R / 4)), q = R * 0.45;
    if (ok) pl([[x - q, y], [x - q * 0.2, y + q * 0.75], [x + q, y - q * 0.7]], '#ffffff', w + 0.6);
    else for (const m of [-1, 1]) pl([[x - q * m, y - q], [x + q * m, y + q]], '#ffffff', w + 0.6);
  };
  const SIMBOLOS = {
    coracao: ['.oo.oo.', 'ohhoooo', 'ohooooo', '.ooooo.', '..ooo..', '...o...'],
    estrela: ['...o...', '..oho..', 'ooooooo', '.ooooo.', '.oo.oo.', '.o...o.'],
    nota: ['...ooo.', '...o.oo', '...o...', '.ooo...', 'ohoo...', '.oo....'],
    gota: ['...o...', '..ooo..', '..oho..', '.ooooo.', '.ooooo.', '..ooo..'],
  };
  /* símbolos que sobem balançando; u = segundos desde o início */
  const simbolos = (u, x, y, tipo = 'coracao', o = {}) => {
    const { n = 5, cor = '#ff5d7e', larg = 60, alt = 70, dur = 1.6, e = 1, s = 0 } = o, r = SIMBOLOS[tipo];
    if (!r) throw Error(`símbolo "${tipo}" não existe: use ${Object.keys(SIMBOLOS).join(', ')}`);
    for (let i = 0; i < n; i++) {
      const v = u - (i / n) * dur * 0.6;
      if (v < 0 || v > dur) continue;
      const q = v / dur, X = Math.round(x + (hash(i + s) - 0.5) * larg + Math.sin(v * 5 + i * 2) * 4), Y = Math.round(y - q * alt * (0.7 + 0.5 * hash(i + s + 30)));
      if (q > 0.82 && Math.floor(v * 16) % 2) continue;
      for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) sprite(r, X + a, Y + b, { o: TINTA, h: TINTA }, e);
      sprite(r, X, Y, { o: cor, h: '#ffffff' }, e);
    }
  };
  /* caminho em pulinhos: u de 0 a 1 → { x, y, amassa }; y negativo é para cima, amassa > 0 achata */
  const saltos = (u, de, ate, n = 3, alt = 14) => {
    const q = clamp(u) * n, i = Math.min(n - 1, Math.floor(q)), f = q - i, ar = clamp((f - 0.18) / 0.68), x = lerp(de, ate, (i + ar) / n);
    if (u <= 0 || u >= 1) return { x, y: 0, amassa: 0 };
    return { x, y: -alt * 4 * ar * (1 - ar), amassa: f < 0.18 ? 0.22 * Math.sin((f / 0.18) * Math.PI) : f > 0.86 ? 0.25 * Math.sin(((f - 0.86) / 0.14) * Math.PI) : -0.12 * Math.sin(ar * Math.PI) };
  };
  /* chuva entre x0 e x1. ate = altura em que cada gota bate: número ou função (x) → y */
  const chuva = (x0, x1, y0, ate, t, o = {}) => {
    const { forca = 0.6, cor = '#4f9fe0', luz = '#c9ecff', v = 330, s = 0, respingo = true } = o, n = Math.round((x1 - x0) * (0.25 + 0.85 * forca));
    for (let i = 0; i < n; i++) {
      const x = Math.round(lerp(x0, x1, hash(i * 1.7 + s))), y1 = typeof ate === 'function' ? ate(x) : ate, L = Math.round(3 + 7 * forca), H = y1 - y0, T = 0.62, f = (t * (v / 330) + hash(i * 3.1 + s + 5)) % T, y = y0 + f * 540;
      if (H <= 0) continue;
      if (y < y1) { const h = Math.min(L, y1 - y); rect(x, y, forca > 0.7 ? 2 : 1, h, cor); rect(x, y, 1, Math.max(1, h - 2), luz); }
      else if (respingo && y < y1 + 60) { const q = (y - y1) / 60, d = 1 + q * 5; for (const m of [-1, 1]) px(x + m * d, y1 - 1 - 5 * q * (1 - q) * 3, K(luz)); }
    }
  };
  const kit = {
    ...S,
    S,
    ...motor.util,
    TEAL,
    BRANCO,
    TINTA,
    OURO,
    CX,
    zona: Z,
    icones,
    icone,
    riscos,
    estilhacos,
    impacto,
    chama,
    vapor,
    seta,
    medidor,
    barra,
    janela,
    lente,
    celula,
    ceu,
    nuvem,
    folhagem,
    grama,
    azulejos,
    madeira,
    passo,
    rosto,
    selo,
    simbolos,
    saltos,
    chuva,
  };
  return {
    superficie: S,
    kit,
    titulo,
    rotulo,
    aviso,
    legenda,
    capa,
    medir: s => tw(s),
    larguraLegenda: 204,
    entrada: 'varredura',
    corTransicao: TEAL,
    trilha: 'curiosa',
  };
};
