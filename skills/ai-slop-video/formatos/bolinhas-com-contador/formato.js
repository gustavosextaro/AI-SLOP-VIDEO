/* Bolinhas com contador: arena escura, bolinhas de luz e um número que sai da própria simulação.
   Três blocos: física (simular), desenho (arena, bolas, contador...) e camada editorial.
   Nada aqui conhece o assunto do vídeo. */
const { createCanvas } = require('@napi-rs/canvas');
const DIV = 8; // posições guardadas em oitavos de pixel, para caber em 16 bits
const CORES = { fundo: '#07060f', fundo2: '#1a0d1c', luz: '#ffffff', apagado: '#8f8ba8', forte: '#ffd23f', arena: '#ff9d5c', perigo: '#ff4d6d' };
const TIMES = ['#36c5ff', '#ff5d8f', '#ffd23f', '#5ef29a', '#b28cff', '#ff9d5c'];

module.exports = motor => {
  const S = motor.criarTela2d(),
    { clamp, lin, ramp, back, hash } = motor,
    Z = motor.zonaEm(1),
    CX = (Z.x0 + Z.x1) / 2,
    base = motor.editorial2d(S, {
      // entre o contador (com a unidade) e a arena
      avisoY: Math.round(Z.y0 + (Z.y1 - Z.y0) * 0.234 + 68),
      cor: { tinta: CORES.fundo, papel: CORES.luz, forte: CORES.forte, apoio: '#36c5ff' },
      titulo: 'limpo',
      legenda: 'contorno',
      tam: { titulo: 66, sub: 36, legenda: 46, rotulo: 40 },
    });
  /* zona de anúncio é mais baixa: a arena padrão encolhe junto */
  const alto = Z.y1 - Z.y0,
    ARENA = { x: CX, y: Z.y0 + alto * 0.596, rx: Math.min(420, alto * 0.265), ry: Math.min(420, alto * 0.265), forma: 'oval' };

  /* ================= física ================= */
  /* distância à parede e normal para dentro. Oval: aproximação de primeira ordem, exata no círculo */
  function parede(A, x, y, r) {
    if (A.forma === 'caixa') {
      const dx = A.rx - r - Math.abs(x - A.x),
        dy = A.ry - r - Math.abs(y - A.y);
      return dx < dy ? [dx, -Math.sign(x - A.x) || 1, 0] : [dy, 0, -Math.sign(y - A.y) || 1];
    }
    const a = A.rx - r,
      b = A.ry - r,
      u = (x - A.x) / a,
      v = (y - A.y) / b,
      q = Math.hypot(u, v);
    if (q < 0.3) return [Math.min(a, b) * 0.7, 0, 1];
    const gx = u / a / q,
      gy = v / b / q,
      g = Math.hypot(gx, gy);
    return [(1 - q) / g, -gx / g, -gy / g];
  }
  function simular(o) {
    const q = {
      regra: 'multiplica', arena: ARENA, meta: 1000, comeco: 1, vel: 1000, gravidade: 550, vira: 2, chance: 1, espera: 0.3, abre: 0.3,
      raio: [26, 3], times: 2, aneis: 5, brecha: 0.62, giro: 0.8, segura: 0.5, estoura: true, tinta: 14, fps: 30, ...o,
    };
    if (!['multiplica', 'contagia', 'disputa', 'foge'].includes(q.regra)) throw Error(`regra "${q.regra}" não existe: use multiplica, contagia, disputa ou foge`);
    const A = { ...ARENA, ...q.arena },
      MAX = q.regra === 'multiplica' ? q.meta : q.comeco,
      choca = q.regra === 'contagia' || q.regra === 'disputa',
      piso = A.y + A.ry,
      V2 = q.vel * q.vel,
      raioDe = n => (q.regra === 'multiplica' ? Math.max(q.raio[1], q.raio[0] * n ** -0.27) : q.raio[0]),
      passo = q.passo || 1 / 240;
    return {
      de: q.de, ate: q.ate, semente: q.semente, passo, fps: q.fps, interpola: false,
      inicio(sorte) {
        const e = {
          n: 0, conta: 0, batidas: 0, fase: 0, quando: 0, aneis: q.regra === 'foge' ? q.aneis : 0, giro: 0, ultimo: -1, t: 0,
          x: new Float32Array(MAX), y: new Float32Array(MAX), vx: new Float32Array(MAX), vy: new Float32Array(MAX),
          livre: new Float32Array(MAX), cor: new Uint8Array(MAX), time: new Uint8Array(MAX), rastro: [],
        };
        const nasce = (x, y, vx, vy, cor, time) => {
          const i = e.n++;
          e.x[i] = x; e.y[i] = y; e.vx[i] = vx; e.vy[i] = vy; e.cor[i] = cor; e.time[i] = time;
        };
        for (let i = 0; i < q.comeco; i++) {
          // espalha sem encavalar: sorteia até achar lugar
          let x, y, ok;
          for (let k = 0; k < 400 && !ok; k++) {
            if (q.regra === 'multiplica' || q.regra === 'foge') {
              x = A.x + (q.comeco > 1 ? sorte.entre(-0.2, 0.2) * A.rx : 0);
              y = A.y - (q.regra === 'foge' ? 0 : 0.35 * A.ry);
              ok = true;
            } else {
              x = A.x + sorte.entre(-1, 1) * A.rx;
              y = A.y + sorte.entre(-1, 1) * A.ry;
              ok = parede(A, x, y, q.raio[0])[0] > 4;
              for (let j = 0; ok && j < e.n; j++) if (Math.hypot(e.x[j] - x, e.y[j] - y) < 2.1 * q.raio[0]) ok = false;
            }
          }
          if (!ok) throw Error('as bolinhas não cabem na arena: diminua "comeco" ou "raio"');
          const g = sorte() * Math.PI * 2,
            v = q.regra === 'multiplica' ? q.vel * 0.62 : q.vel * sorte.entre(0.7, 1.1),
            time = q.regra === 'disputa' ? i % q.times : q.regra === 'contagia' ? +(i === 0) : 0;
          nasce(x, y, Math.cos(g) * v, Math.sin(g) * v, choca ? time : 130 + i * 11, time);
        }
        e.conta = q.regra === 'multiplica' ? e.n : q.regra === 'contagia' ? 1 : 0;
        if (q.regra === 'disputa') e.conta = Array.from({ length: q.times }, (_, t) => e.time.filter(z => z === t).length);
        return e;
      },
      avancar(e, dt, { t, sorte, evento }) {
        e.t = t;
        const r = raioDe(e.n),
          solto = e.fase === 2,
          G = solto ? 1500 : choca ? 0 : q.gravidade;
        let novas = 0,
          bx = 0, by = 0, bate = 0;
        e.giro += q.giro * dt;
        for (let i = 0, n = e.n; i < n; i++) {
          e.vy[i] += G * dt;
          e.x[i] += e.vx[i] * dt;
          e.y[i] += e.vy[i] * dt;
          if (solto) continue;
          if (q.regra === 'foge') {
            // anéis concêntricos com brecha que gira: passar pela brecha quebra o anel
            const k = e.aneis;
            if (!k) continue;
            const R = raioAnel(A, q.aneis, q.aneis - k),
              dx = e.x[i] - A.x, dy = e.y[i] - A.y, d = Math.hypot(dx, dy);
            if (d < R - r) continue;
            const onde = Math.atan2(dy, dx),
              dif = Math.abs(Math.atan2(Math.sin(onde - centroBrecha(e.giro, q.aneis - k)), Math.cos(onde - centroBrecha(e.giro, q.aneis - k))));
            if (dif < q.brecha / 2) {
              if (d > R) { e.aneis--; e.conta++; e.quando = t; evento('passou', { x: e.x[i], y: e.y[i], n: e.conta, r: R }); if (!e.aneis) { e.fase = 2; evento('meta', { n: e.conta }); evento('estouro', { n: e.conta }); } }
              continue;
            }
            const nx = -dx / d, ny = -dy / d;
            e.x[i] = A.x - nx * (R - r); e.y[i] = A.y - ny * (R - r);
            rebate(e, i, nx, ny, V2 + 2 * q.gravidade * (e.y[i] - A.y), sorte);
            bate++; bx = e.x[i]; by = e.y[i];
            continue;
          }
          const [d, nx, ny] = parede(A, e.x[i], e.y[i], r);
          if (d >= 0) continue;
          e.x[i] += nx * -d; e.y[i] += ny * -d;
          if (e.vx[i] * nx + e.vy[i] * ny >= 0) continue;
          rebate(e, i, nx, ny, choca ? 0 : V2 - 2 * q.gravidade * (piso - e.y[i]), sorte);
          bate++; bx = e.x[i]; by = e.y[i];
          if (q.regra !== 'multiplica' || e.fase || t < e.livre[i] || sorte() > q.chance) continue;
          e.livre[i] = t + q.espera;
          for (let k = 1; k < q.vira && e.n < MAX; k++) {
            const j = e.n++, a = sorte.entre(0.25, 1) * q.abre * (sorte() < 0.5 ? -1 : 1), c = Math.cos(a), s = Math.sin(a);
            e.x[j] = e.x[i]; e.y[j] = e.y[i];
            let vx = e.vx[i] * c - e.vy[i] * s, vy = e.vx[i] * s + e.vy[i] * c;
            const vn = vx * nx + vy * ny;
            if (vn < 60) { vx += nx * (60 - vn); vy += ny * (60 - vn); }
            e.vx[j] = vx; e.vy[j] = vy;
            // cada geração anda um pouco na roda de cores; irmãs ficam próximas
            e.cor[j] = (e.cor[i] + q.tinta + sorte.inteiro(5) - 2) & 255;
            e.livre[j] = t + q.espera * sorte.entre(0.6, 1.6);
            novas++;
          }
        }
        if (choca && !solto) bate += encontros(e, r, q, sorte, evento, t);
        e.batidas += bate;
        // no máximo um evento de batida a cada 25 ms: milhares por segundo não cabem no som nem na memória
        if (bate && t - e.ultimo > 0.025 && !solto) { e.ultimo = t; evento('batida', { x: bx, y: by, n: e.n, quantas: bate }); }
        if (q.regra === 'multiplica' && novas) { e.conta = e.n; if (e.n < 400 || e.n >= MAX) evento('nova', { n: e.n, x: bx, y: by }); }
        const fim = q.regra === 'multiplica' ? e.n >= MAX : q.regra === 'contagia' ? e.conta >= q.comeco : q.regra === 'disputa' ? Math.max(...e.conta) >= q.comeco : false;
        for (const m of q.marcas || []) if (!Array.isArray(e.conta) && e.conta >= m && !(e.vistas || (e.vistas = [])).includes(m)) { e.vistas.push(m); evento('marca', { n: m }); }
        if (!e.fase && fim) { e.fase = 1; e.quando = t; evento('meta', { n: MAX }); }
        if (e.fase === 1 && q.estoura && t - e.quando >= q.segura) {
          e.fase = 2; e.quando = t; evento('estouro', { n: MAX });
          for (let i = 0; i < e.n; i++) {
            const dx = e.x[i] - A.x, dy = e.y[i] - A.y, d = Math.hypot(dx, dy) || 1, v = sorte.entre(500, 2100);
            e.vx[i] = (dx / d) * v + sorte.entre(-220, 220); e.vy[i] = (dy / d) * v + sorte.entre(-220, 220) - 420;
          }
        }
        // rastro das primeiras bolinhas, a cada 1/60 s
        if (e.n <= 60 && Math.round(t / passo) % Math.round(1 / 60 / passo) === 0) {
          const f = new Int16Array(e.n * 2);
          for (let i = 0; i < e.n; i++) { f[2 * i] = guarda(e.x[i]); f[2 * i + 1] = guarda(e.y[i]); }
          e.rastro.push(f);
          if (e.rastro.length > 22) e.rastro.shift();
        } else if (e.n > 60 && e.rastro.length) e.rastro.shift();
      },
      foto(e) {
        const P = new Int16Array(e.n * 2);
        for (let i = 0; i < e.n; i++) { P[2 * i] = guarda(e.x[i]); P[2 * i + 1] = guarda(e.y[i]); }
        return {
          n: e.n, conta: Array.isArray(e.conta) ? [...e.conta] : e.conta, batidas: e.batidas, fase: e.fase, quando: e.quando, tempo: e.t, raio: raioDe(e.n), P,
          cor: e.cor.slice(0, e.n), aneis: e.aneis, totalAneis: q.aneis, giro: e.giro, brecha: q.brecha, meta: MAX, regra: q.regra, arena: A, rastro: e.rastro.slice(), choca,
        };
      },
    };
  }
  const guarda = v => clamp(Math.round(v * DIV), -32000, 32000);
  const raioAnel = (A, n, i) => A.rx * (n === 1 ? 1 : 0.34 + (0.66 * i) / (n - 1));
  const centroBrecha = (giro, i) => giro * (i % 2 ? -1 : 1) * (1 + i * 0.13) + i * 1.9;
  /* reflexão sem perda; v2 corrige o arredondamento e mantém a energia do começo */
  function rebate(e, i, nx, ny, v2, sorte) {
    const vn = e.vx[i] * nx + e.vy[i] * ny;
    e.vx[i] -= 2 * vn * nx; e.vy[i] -= 2 * vn * ny;
    if (v2 > 0) {
      const k = Math.sqrt(v2) / (Math.hypot(e.vx[i], e.vy[i]) || 1);
      e.vx[i] *= k; e.vy[i] *= k;
    }
    // um grão de acaso: sem ele a bolinha repete a mesma volta para sempre
    const a = sorte.entre(-0.05, 0.05), c = Math.cos(a), s = Math.sin(a), vx = e.vx[i];
    e.vx[i] = vx * c - e.vy[i] * s; e.vy[i] = vx * s + e.vy[i] * c;
  }
  /* choque entre bolinhas iguais, com grade para não comparar todas com todas */
  function encontros(e, r, q, sorte, evento, t) {
    const L = 2 * r, G = new Map();
    let n = 0;
    for (let i = 0; i < e.n; i++) {
      const gx = Math.floor(e.x[i] / L), gy = Math.floor(e.y[i] / L);
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (const j of G.get((gx + a) * 4096 + gy + b) || []) {
            let dx = e.x[i] - e.x[j], dy = e.y[i] - e.y[j];
            const d = Math.hypot(dx, dy);
            if (d >= L || !d) continue;
            dx /= d; dy /= d;
            const s = (L - d) / 2, v = (e.vx[i] - e.vx[j]) * dx + (e.vy[i] - e.vy[j]) * dy;
            e.x[i] += dx * s; e.y[i] += dy * s; e.x[j] -= dx * s; e.y[j] -= dy * s;
            if (v >= 0) continue;
            e.vx[i] -= v * dx; e.vy[i] -= v * dy; e.vx[j] += v * dx; e.vy[j] += v * dy;
            n++;
            if (e.time[i] === e.time[j] || sorte() > q.chance) continue;
            const ganha = q.regra === 'contagia' ? 1 : sorte() < 0.5 ? e.time[i] : e.time[j],
              k = e.time[i] === ganha ? j : i;
            if (q.regra === 'disputa') { e.conta[e.time[k]]--; e.conta[ganha]++; } else e.conta++;
            e.time[k] = e.cor[k] = ganha;
            e.livre[k] = t;
            evento('nova', { n: q.regra === 'disputa' ? Math.max(...e.conta) : e.conta, x: e.x[k], y: e.y[k], time: ganha });
          }
      const c = gx * 4096 + gy;
      G.has(c) ? G.get(c).push(i) : G.set(c, [i]);
    }
    return n;
  }

  /* ================= desenho ================= */
  const RODA = Array.from({ length: 256 }, (_, i) => hsl(((i / 256) * 360 + 10) % 360, 0.92, 0.66));
  function hsl(h, s, l) {
    const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
    return [f(0), f(8), f(4)];
  }
  const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  const paleta = (s, cores) => (s.choca ? i => rgb((cores || TIMES)[i % (cores || TIMES).length]) : i => RODA[i]);

  function ceu(o = {}) {
    const { t = 0, cor = CORES.fundo2, clarao = 0 } = o;
    S.fundo(S.degrade(0, 0, 0, 1920, [CORES.fundo, CORES.fundo, cor]));
    // poeira de fundo quase apagada, para o preto não parecer vazio
    for (let i = 0; i < 46; i++) {
      const y = (hash(i + 3) * 1920 + t * (6 + 14 * hash(i + 60))) % 1920;
      S.circ(hash(i + 200) * 1080, 1920 - y, 1.2 + 2 * hash(i + 90), { cor: `rgba(190,180,255,${0.08 + 0.14 * hash(i + 31)})` });
    }
    if (clarao > 0) S.grupo({ alfa: clarao }, () => S.ret(0, 0, 1080, 1920, { cor: S.degradeRadial(ARENA.x, ARENA.y, 1150, ['#fff3d0', '#ff9d5c', '#a02a5a', '#2a0f2c']) }));
  }
  const contorno = (P, A, m) => (A.forma === 'caixa' ? P.roundRect(A.x - A.rx - m, A.y - A.ry - m, 2 * (A.rx + m), 2 * (A.ry + m), 18 + m) : P.ellipse(A.x, A.y, A.rx + m, A.ry + m, 0, 0, 7));
  const traca = (A, m, cor, larg) => {
    const g = S.ctx;
    g.save(); g.beginPath(); contorno(g, A, m); g.strokeStyle = cor; g.lineWidth = larg; g.stroke(); g.restore();
  };
  function arena(o = {}) {
    const { A = ARENA, cor = CORES.arena, cheio = 0, treme = 0, alfa = 1, t = 0, dentro } = o,
      dx = treme * Math.sin(t * 91), dy = treme * Math.cos(t * 77),
      B = { ...A, x: A.x + dx, y: A.y + dy };
    S.grupo({ alfa }, () => {
      const g = S.ctx;
      S.grupo({ x: B.x, y: B.y + B.ry + 250, esc: [1, 0.3], alfa: 0.16 + 0.3 * cheio }, () => S.circ(0, 0, 560, { cor: S.degradeRadial(0, 0, 560, [cor, cor + '00']) }));
      g.save(); g.beginPath(); contorno(g, B, 0);
      g.fillStyle = S.degradeRadial(B.x, B.y, Math.max(B.rx, B.ry), ['#0b0a18', '#0b0a18', '#15112a']); g.fill();
      if (dentro) { g.clip(); dentro(B); }
      g.restore();
      // halo em camadas: mais barato que borrar a tela inteira
      for (const [l, a] of [[70, 0.045], [44, 0.07], [24, 0.13]]) { g.save(); g.globalAlpha *= a * (1 + 1.6 * cheio); traca(B, 6, cor, l); g.restore(); }
      traca(B, 6, cor, 11);
      traca(B, 6, '#fff3e4', 3.5);
    });
  }
  /* arquibancada: fileiras em volta da arena que acendem conforme v vai de 0 a 1 */
  function volta(v, o = {}) {
    const { A = ARENA, cor = CORES.forte, apagada = '#2b2740', larg = 13, dist = 30, partes = 96 } = o, g = S.ctx;
    g.save(); g.lineWidth = larg; g.lineCap = 'butt';
    for (let i = 0; i < partes; i++) {
      const a = -Math.PI / 2 + (i / partes) * Math.PI * 2, on = i / partes < v;
      g.beginPath(); g.ellipse(A.x, A.y, A.rx + dist, A.ry + dist, 0, a, a + ((Math.PI * 2) / partes) * 0.66);
      g.strokeStyle = on ? cor : apagada; g.stroke();
      if (on) { g.save(); g.globalAlpha *= 0.22; g.lineWidth = larg * 2.6; g.stroke(); g.restore(); }
    }
    g.restore();
  }
  /* anéis com brecha da regra "foge" */
  function aneis(s, o = {}) {
    const { cor = CORES.arena } = o, A = s.arena, g = S.ctx;
    for (let i = s.totalAneis - s.aneis; i < s.totalAneis; i++) {
      const R = raioAnel(A, s.totalAneis, i), c = centroBrecha(s.giro, i), h = s.brecha / 2;
      for (const [l, a] of [[34, 0.12], [12, 1]]) {
        g.save(); g.globalAlpha *= a; g.lineCap = 'round'; g.lineWidth = l; g.strokeStyle = Array.isArray(cor) ? cor[i % cor.length] : cor;
        g.beginPath(); g.arc(A.x, A.y, R + 6, c + h, c - h + Math.PI * 2); g.stroke(); g.restore();
      }
    }
  }
  let camada = null, luz = null;
  function bolas(s, o = {}) {
    const { cores, brilho = 1, raio = s.raio, treme = 0, t = 0, dx = 0, dy = 0 } = o, cor = paleta(s, cores), g = S.ctx, n = s.n;
    const ox = dx + treme * Math.sin(t * 91), oy = dy + treme * Math.cos(t * 77);
    g.save(); g.translate(ox, oy);
    // rastro: cada bolinha dos primeiros segundos deixa uma fita de luz
    const R = s.rastro || [];
    R.forEach((f, k) => {
      const u = (k + 1) / (R.length + 1);
      for (let i = 0; i * 2 < f.length; i++) {
        g.globalAlpha = 0.34 * u * u; g.fillStyle = css(cor(s.cor[i]));
        g.beginPath(); g.arc(f[2 * i] / DIV, f[2 * i + 1] / DIV, raio * (0.25 + 0.7 * u), 0, 7); g.fill();
      }
    });
    g.restore();
    if (n <= 700) {
      g.save(); g.translate(ox, oy);
      for (const [m, a] of [[2.5, 0.1], [1.65, 0.22]])
        for (let i = 0; i < n; i++) { g.globalAlpha = a * brilho; g.fillStyle = css(cor(s.cor[i])); g.beginPath(); g.arc(s.P[2 * i] / DIV, s.P[2 * i + 1] / DIV, raio * m, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      for (let i = 0; i < n; i++) {
        const x = s.P[2 * i] / DIV, y = s.P[2 * i + 1] / DIV;
        g.fillStyle = css(cor(s.cor[i])); g.beginPath(); g.arc(x, y, raio, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.62)'; g.beginPath(); g.arc(x - raio * 0.28, y - raio * 0.3, raio * 0.36, 0, 7); g.fill();
      }
      g.restore();
      return;
    }
    // multidão: pinta direto nos pixels, uma vez, e soma um halo borrado em baixa resolução
    if (!camada) { camada = createCanvas(1080, 1920); luz = createCanvas(180, 320); }
    const cg = camada.getContext('2d'), I = cg.createImageData(1080, 1920), D = new Uint32Array(I.data.buffer);
    const lut = Array.from({ length: 256 }, (_, i) => { const c = cor(i); return (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]; });
    const r = Math.max(1.5, raio), q = Math.ceil(r), F = [];
    for (let y = -q; y <= q; y++) for (let x = -q; x <= q; x++) if (x * x + y * y <= r * r) F.push([x, y]);
    for (let i = 0; i < n; i++) {
      const X = Math.round(s.P[2 * i] / DIV + ox), Y = Math.round(s.P[2 * i + 1] / DIV + oy), c = lut[s.cor[i]];
      if (X < q || Y < q || X >= 1080 - q || Y >= 1920 - q) continue;
      for (const f of F) D[(Y + f[1]) * 1080 + X + f[0]] = c;
    }
    cg.putImageData(I, 0, 0);
    const lg = luz.getContext('2d');
    lg.clearRect(0, 0, 180, 320); lg.filter = 'blur(4px)'; lg.drawImage(camada, 0, 0, 180, 320); lg.filter = 'none';
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7 * brilho; g.drawImage(luz, 0, 0, 1080, 1920); g.restore();
    g.drawImage(camada, 0, 0);
  }
  /* anel curto e faíscas onde algo aconteceu */
  function toques(lista, o = {}) {
    const { cor = '#ffffff', tam = 110, vida = 0.3 } = o;
    for (const e of lista.slice(-14)) {
      const u = e.ha / vida;
      if (u >= 1) continue;
      S.grupo({ alfa: (1 - u) ** 1.5 }, () => {
        S.circ(e.x, e.y, 12 + tam * u, { borda: cor, larg: 5 * (1 - u) + 1 });
        for (let i = 0; i < 6; i++) {
          const a = hash(e.t * 97 + i) * 6.28, d = 14 + tam * 0.9 * u * (0.5 + hash(i + e.t));
          S.circ(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 5 * (1 - u), { cor });
        }
      });
    }
  }
  const numero = n => Math.round(n).toLocaleString('pt-BR');
  function contador(valor, unidade, o = {}) {
    const { x = CX, y = Z.y0 + alto * 0.234, tam = 150, cor = CORES.luz, pulso = 0, max = Z.x1 - Z.x0 - 40 } = o,
      s = typeof valor === 'number' ? numero(valor) : valor;
    S.grupo({ x, y, esc: 1 + 0.09 * clamp(pulso) }, () => {
      S.grupo({ alfa: 0.25 }, () => S.decorativo(() => S.texto(s, 0, 0, { tam, fonte: 'titulo', al: 'c', cor, max, sombra: { cor, borrao: 50, y: 0 } })));
      S.texto(s, 0, 0, { tam, fonte: 'titulo', al: 'c', cor, max, contorno: CORES.fundo, larg: 16 });
    });
    if (unidade) S.texto(unidade, x, y + 50, { tam: 38, al: 'c', cor: CORES.apagado, max, contorno: CORES.fundo, larg: 10 });
  }
  /* placar de "disputa": um bloco por time, com barra proporcional */
  function placar(conta, nomes, o = {}) {
    const { cores = TIMES, y = Z.y0 + 105 } = o, tot = conta.reduce((a, b) => a + b, 0), L = Z.x1 - Z.x0 - 40;
    let x = Z.x0 + 20;
    const w = L / conta.length;
    conta.forEach((n, i) => {
      const mx = Z.x0 + 20 + w * (i + 0.5);
      S.texto(nomes[i], mx, y + 40, { tam: 38, al: 'c', cor: cores[i], max: w - 20 });
      S.texto(numero(n), mx, y + 135, { tam: 96, fonte: 'titulo', al: 'c', cor: n ? '#ffffff' : '#5b5674', max: w - 20 });
      const q = (L * n) / tot;
      S.ret(x, y + 166, q, 26, { cor: cores[i] });
      x += q;
    });
  }
  /* etiqueta curta sob a arena: o que o número já significa */
  function marco(texto, u, o = {}) {
    const { y = ARENA.y + ARENA.ry + 110, cor = CORES.forte, sai = 0 } = o;
    if (u <= 0 || sai >= 1) return;
    const w = S.medir(texto, 44) + 70;
    S.grupo({ x: CX, y, esc: Math.max(0.01, back(clamp(u))), alfa: 1 - sai }, () => {
      S.ret(-w / 2, -44, w, 78, { r: 39, cor: '#0c0a18', borda: cor, larg: 5 });
      S.texto(texto, 0, 11, { tam: 44, al: 'c', cor });
    });
  }
  function relogio(seg, o = {}) {
    const { x = CX, y = ARENA.y, tam = 60, cor = CORES.luz } = o;
    S.texto(seg.toFixed(1).replace('.', ',') + ' s', x, y, { tam, fonte: 'titulo', al: 'c', cor, contorno: CORES.fundo });
  }

  /* ================= camada editorial ================= */
  /* a regra do vídeo: até duas linhas, sem placa, com *palavra* na cor forte */
  function titulo(o, t) {
    const linhas = o.texto.split('\n'), tam = 64, sai = ramp(t, o.b - 0.15, o.b), k = o.a < 0.05 ? 1 : ramp(t, o.a, o.a + 0.2);
    let larg = 0;
    S.grupo({ alfa: (1 - sai) * k }, () => linhas.forEach((l, i) => {
      const limpo = l.replace(/\*/g, ''), n = Math.min(tam, (tam * (Z.x1 - Z.x0 - 20)) / S.medir(limpo, tam, 'titulo')), w = S.medir(limpo, n, 'titulo');
      let x = CX - w / 2;
      larg = Math.max(larg, w);
      l.split('*').forEach((p, j) => { if (p) { S.decorativo(() => S.texto(p, x, Z.y0 + 60 + i * 74, { tam: n, fonte: 'titulo', cor: j % 2 ? o.cor || CORES.forte : '#ffffff', contorno: CORES.fundo, larg: 14 })); x += S.medir(p, n, 'titulo'); } });
    }));
    if (!sai && k > 0.9) motor.registrar('título', CX - larg / 2, Z.y0 + 6, CX + larg / 2, Z.y0 + 6 + linhas.length * 74, o.texto.replace(/[*\n]/g, ' '));
  }
  function capa(linhas) {
    let y = Z.y0 + 40;
    linhas.forEach((s, i) => {
      const forte = i === linhas.length - 1, n = Math.min(forte ? 190 : 96, (Z.x1 - Z.x0 - 20) / S.medir(s, 1, 'titulo'));
      y += n * 0.8;
      S.texto(s, CX, y, { tam: n, fonte: 'titulo', al: 'c', cor: forte ? CORES.forte : '#ffffff', contorno: CORES.fundo, larg: 30 });
      y += 34;
    });
  }
  const sons = {
    /* batida curta e afinada; milhares delas viram uma chuva, não um estrondo */
    toque: ({ tom }, t, o) => { const f = o.f || 660; tom(t, f, f, 0.16, 0.06); tom(t, f * 2, f * 2, 0.06, 0.02); },
    /* estouro com cauda: sopro largo que cai, sem o golpe seco que satura o volume */
    rompe: ({ tom, ruido }, t) => {
      ruido(t, 1.3, 0.5, 0.3, 0.03, p => Math.min(1, p * 60) * (1 - p) ** 2);
      tom(t, 150, 48, 0.6, 0.09);
      for (let i = 0; i < 16; i++) { const f = 1568 * 2 ** (-(i % 8) / 6); tom(t + 0.25 + i * 0.11, f, f, 0.3, 0.03 * (1 - i / 18)); }
    },
  };
  const kit = { ...S, S, ...motor.util, CORES, TIMES, CX, zona: Z, ARENA, simular, ceu, arena, volta, aneis, bolas, toques, numero, contador, placar, marco, relogio };
  return { ...base, larguraLegenda: Z.x1 - Z.x0 - 20, titulo, capa, kit, sons, entrada: 'corte', corTransicao: CORES.fundo, trilha: { bpm: 88, prog: [[45, [0, 7, 12, 15]], [41, [0, 7, 12, 16]], [48, [0, 7, 12, 16]], [43, [0, 7, 12, 14]]], timbre: 'sino', bumbo: 0, chocalho: 0, baixo: 0.7 } };
};
