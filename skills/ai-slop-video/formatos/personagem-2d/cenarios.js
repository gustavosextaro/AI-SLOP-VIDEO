/* Cenários em camadas. Cada camada é desenhada uma vez, maior que o quadro, e anda conforme a profundidade:
   0 é o céu, parado; 1 é o chão, que acompanha a câmera. A camada recebe (g, L, A): Canvas 2D comum, largura e altura.
   Aqui dentro, F é a altura do horizonte e já conta com a sobra em volta do quadro. */
const { createCanvas } = require('@napi-rs/canvas');
const SOBRA = 140, L = 1080 + 2 * SOBRA, A = 1920 + 2 * SOBRA;

module.exports = (motor, g) => {
  const { clamp, hash } = motor,
    V = motor.desenho,
    { tom, funde } = V;
  const degrade = (g, y0, y1, cores) => { const q = g.createLinearGradient(0, y0, 0, y1); cores.forEach((c, i) => q.addColorStop(i / (cores.length - 1), c)); return q; },
    ret = (g, x, y, w, h, r, cor) => { g.fillStyle = cor; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); },
    bola = (g, x, y, r, cor, ry = r) => { g.fillStyle = cor; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); },
    tudo = (g, cor) => { g.fillStyle = cor; g.fillRect(0, 0, L, A); },
    halo = (g, x, y, r, cor, forca) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, cor); q.addColorStop(1, cor + '00'); g.save(); g.globalAlpha *= forca; g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); },
    em = (g, x, y, esc, fn) => { g.save(); g.translate(x, y); g.scale(esc, esc); fn(); g.restore(); },
    morros = (g, y, alto, s, cor, pe, f = 0.004) => {
      g.beginPath(); g.moveTo(0, A);
      for (let x = 0; x <= L + 20; x += 20) g.lineTo(x, y + alto * (Math.sin(x * f + s) + 0.45 * Math.sin(x * f * 2.7 + s * 2.1) + 0.16 * Math.sin(x * f * 7 + s * 5)));
      g.lineTo(L, A); g.fillStyle = degrade(g, y - alto * 1.4, y + 420, [cor, pe]); g.fill();
    },
    nuvem = (g, x, y, e, cor = '#ffffff', sombra = '#d5e4f5') => em(g, x, y, e, () => { for (const [c, dy] of [[sombra, 16], [cor, 0]]) for (const [a, b, r] of [[-120, 10, 62], [-46, -34, 88], [54, -20, 74], [128, 16, 52], [0, 22, 80]]) bola(g, a, b + dy, r, c); }),
    arvore = (g, x, y, e, cor, s) => em(g, x, y, e, () => {
      ret(g, -16, -170, 32, 190, 12, '#5d3f33');
      for (let i = 0; i < 9; i++) { const a = hash(i + s * 9) * 6.28, r = 74 * hash(i + s * 9 + 3); bola(g, Math.cos(a) * r, -250 + Math.sin(a) * r * 0.9, 74 + 30 * hash(i + s * 9 + 5), i < 4 ? tom(cor, -0.24) : i < 7 ? cor : tom(cor, 0.16)); }
    }),
    folhas = (g, x, y, e, cor) => em(g, x, y, e, () => {
      for (let k = -2; k < 3; k++) { g.save(); g.rotate(k * 0.42); V.volume(g, 'M0 20 C-26 -60 -20 -150 0 -220 C20 -150 26 -60 0 20 Z', k % 2 ? tom(cor, -0.14) : cor, { brilho: 0.15 }); g.restore(); }
    }),
    alga = (g, x, y, e, cor, s) => em(g, x, y, e, () => {
      g.lineCap = 'round'; g.lineWidth = 26;
      for (let k = -1; k < 2; k++) { g.strokeStyle = k ? tom(cor, -0.2) : cor; g.beginPath(); g.moveTo(k * 34, 30); g.bezierCurveTo(k * 34 + 60, -130, k * 34 - 70, -240, k * 60 + 20 * hash(s + k), -380 - 60 * hash(s + k + 5)); g.stroke(); }
    }),
    coral = (g, x, y, e, cor, s) => em(g, x, y, e, () => {
      g.lineCap = 'round';
      const ramo = (px, py, a, l, w) => {
        if (w < 7) return;
        const nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l;
        g.strokeStyle = w > 24 ? tom(cor, -0.12) : w > 14 ? cor : tom(cor, 0.2); g.lineWidth = w; g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
        ramo(nx, ny, a - 0.5 - 0.2 * hash(s + w), l * 0.74, w * 0.68); ramo(nx, ny, a + 0.45 + 0.2 * hash(s + w + 1), l * 0.74, w * 0.68);
      };
      ramo(0, 30, -1.57, 74, 34);
    }),
    predios = (g, cor, base, largo, alto, s, luz) => {
      for (let x = 0, i = 0; x < L; i++) {
        const w = largo * (0.7 + 0.8 * hash(i + s)), h = alto * (0.45 + 0.9 * hash(i + s + 50)), y = base - h;
        ret(g, x, y, w - 6, h + 700, 16, cor);
        ret(g, x + w - 40, y + 8, 28, h + 700, 12, tom(cor, -0.2));
        for (let b = y + 28; b < base + 60; b += 46) for (let a = x + 20; a < x + w - 54; a += 40) if (hash(a * 3.7 + b) > 0.42) { g.globalAlpha = luz * (0.5 + 0.5 * hash(a + i)); ret(g, a, b, 20, 26, 5, hash(b + a * 1.3) > 0.3 ? '#ffd98a' : '#8fd0ff'); g.globalAlpha = 1; }
        x += w;
      }
    },
    raios = (g, t, cor, forca, tomba) => {
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = cor;
      for (let i = 0; i < 5; i++) { g.save(); g.globalAlpha = forca * (0.7 + 0.4 * Math.sin(t * 0.7 + i * 2)); g.translate(100 + i * 210, -80); g.rotate(tomba + 0.04 * Math.sin(t * 0.3 + i)); g.beginPath(); g.moveTo(-34, 0); g.lineTo(56, 0); g.lineTo(200, 1750); g.lineTo(-60, 1750); g.fill(); g.restore(); }
      g.restore();
    },
    poeira = (g, t, n, cor, vel) => { g.save(); g.globalAlpha = 0.6; for (let i = 0; i < n; i++) bola(g, hash(i) * 1080 + 30 * Math.sin(t * 0.6 + i), ((hash(i + 40) * 1920 - t * vel * (0.5 + hash(i + 80))) % 1920 + 1920) % 1920, 2 + 5 * hash(i + 120), cor); g.restore(); };
  const CEU = { dia: ['#3fa9f5', '#a8defd', '#fff7d6'], tarde: ['#ff6f61', '#ffb56b', '#ffe9a8'], noite: ['#0e1240', '#3a2f7a', '#7c5ba6'] };

  /* cada cenário devolve { camadas: [[profundidade, desenha]], vivo(g, t), perto } */
  const PRONTOS = {
    /* sol: false tira o sol (ou a lua); sol: [x, y] põe onde quiser, em pixels do quadro */
    ceu: (F, { hora = 'dia', cor = '#58b368', sol }) => {
      const c = CEU[hora], [sx, sy] = Array.isArray(sol) ? sol.map(v => v + SOBRA) : [L * 0.76, F * 0.34];
      return {
        camadas: [
          [0.05, g => { tudo(g, degrade(g, 0, F, c)); if (hora === 'noite') for (let i = 0; i < 90; i++) bola(g, hash(i) * L, hash(i + 90) * F * 0.7, 1 + 3 * hash(i + 180), '#fff4d0'); if (sol !== false) { halo(g, sx, sy, 620, '#fff6c2', 0.8); bola(g, sx, sy, 104, '#fffdf0'); } }],
          [0.18, g => [[240, 0.34, 1], [900, 0.52, 1.2], [420, 0.68, 0.8]].forEach(([x, y, e]) => nuvem(g, x, y * F, e, hora === 'noite' ? '#5a4c92' : '#ffffff', hora === 'noite' ? '#43377a' : funde('#ffffff', c[1], 0.6)))],
          [0.35, g => morros(g, F - 130, 60, 1, funde(cor, c[1], 0.55), funde(cor, c[1], 0.3), 0.0035)],
          [0.55, g => { for (let i = 0; i < 9; i++) arvore(g, 60 + i * 165 + 60 * hash(i), F + 10, 0.55 + 0.2 * hash(i + 4), funde(cor, c[1], 0.15), i); morros(g, F, 24, 3.2, funde(cor, c[1], 0.12), cor, 0.0048); }],
          [1, g => { morros(g, F + 62, 14, 5, tom(cor, 0.14), tom(cor, -0.32), 0.003); g.strokeStyle = tom(cor, -0.16); g.lineWidth = 6; g.lineCap = 'round'; for (let i = 0; i < 90; i++) { const x = hash(i) * L, u = hash(i + 7), y = F + 110 + u * 700; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 * (hash(i + 3) - 0.5), y - 12 - 22 * u); g.stroke(); } }],
        ],
      };
    },
    cidade: (F, { hora = 'noite' }) => {
      const n = hora === 'noite', c = CEU[hora], a = n ? '#3b2f78' : funde('#6fa6d2', c[1], 0.45), b = n ? '#241c58' : '#5a8fbd';
      return {
        camadas: [
          [0.04, g => { tudo(g, degrade(g, 0, F, n ? ['#0b1038', '#33276e', '#c65d8a'] : c)); if (n) for (let i = 0; i < 90; i++) bola(g, hash(i) * L, hash(i + 90) * F * 0.6, 1 + 3 * hash(i + 180), '#ffffff'); halo(g, L * 0.28, F * 0.3, 460, '#f5e6c8', 0.6); bola(g, L * 0.28, F * 0.3, 92, '#fbf1da'); }],
          [0.25, g => predios(g, a, F - 90, 190, 620, 3, n ? 0.35 : 0.25)],
          [0.5, g => predios(g, b, F, 230, 520, 17, 0.7)],
          [1, g => { g.fillStyle = degrade(g, F, A, n ? ['#241d52', '#0a0820'] : ['#8b9bb4', '#55657e']); g.fillRect(0, F, L, A); ret(g, 0, F, L, 26, 0, n ? '#3b3178' : '#c3cede'); for (let i = 0; i < 9; i++) ret(g, 40 + i * 170, F + 250, 96, 14, 7, n ? '#f3c24f' : '#ffffff'); }],
        ],
      };
    },
    espaco: (F, { cor = '#4a55b8' }) => ({
      camadas: [
        [0.03, g => { const q = g.createLinearGradient(0, 0, L, A); [[0, '#080b2b'], [0.5, '#1a1450'], [1, '#07071f']].forEach(x => q.addColorStop(...x)); tudo(g, q); for (const [x, y, r, k, f] of [[0.2, 0.25, 640, '#5b2e9e', 0.6], [0.85, 0.5, 700, '#1c5fa8', 0.5], [0.45, 0.85, 560, '#a03a7e', 0.35]]) halo(g, x * L, y * A, r, k, f); for (let i = 0; i < 260; i++) bola(g, hash(i) * L, hash(i + 300) * A, 0.8 + 2.6 * hash(i + 600) ** 3, hash(i + 900) > 0.8 ? '#ffd9a8' : '#ffffff'); }],
        [0.18, g => { const x = L * 0.8, y = F * 0.36; V.volume(g, V.desenhoDe({ bola: [x, y, 120, 120] }), '#e58b5b', { escuro: 0.6 }); g.strokeStyle = '#ffdca8cc'; g.lineWidth = 18; g.beginPath(); g.ellipse(x, y, 200, 42, -0.35, 0.25, 2.9); g.stroke(); }],
        [1, g => { halo(g, L / 2, F + 1420, 1640, tom(cor, 0.3), 0.5); bola(g, L / 2, F + 1400, 1420, degrade(g, F - 20, F + 640, [tom(cor, 0.35), cor, tom(cor, -0.6)])); for (let i = 0; i < 9; i++) { const x = 90 + i * 150 + 50 * hash(i), y = F + 90 + 320 * hash(i + 5), r = 34 + 40 * hash(i + 9); bola(g, x, y, r, tom(cor, -0.3), r * 0.36); bola(g, x, y + 5, r * 0.88, tom(cor, -0.1), r * 0.28); } }],
      ],
      vivo(g, t) { for (let i = 0; i < 26; i++) bola(g, hash(i + 11) * 1080, hash(i + 60) * 1200, 1 + 3 * (0.5 + 0.5 * Math.sin(t * (1.5 + hash(i) * 2) + i * 2)), '#ffffff'); },
    }),
    mar: F => ({
      camadas: [
        [0.04, g => { tudo(g, degrade(g, 0, A, ['#58d3e8', '#1b8fc2', '#0d4a80', '#07274f'])); halo(g, L / 2, 60, 900, '#d9fbff', 0.75); }],
        [0.22, g => { for (let i = 0; i < 6; i++) alga(g, 90 + i * 260, F - 60, 0.8, '#1f7f92', i); morros(g, F - 90, 70, 2, '#1c6e9e', '#0f4a78', 0.003); }],
        [0.55, g => { for (let i = 0; i < 8; i++) coral(g, 60 + i * 190, F + 10, 0.8 + 0.5 * hash(i + 2), ['#ff7a8a', '#ffb05c', '#b77be0', '#4ed0b0'][i % 4], i); morros(g, F + 20, 26, 5, '#15587f', '#0b3358', 0.0042); }],
        [1, g => morros(g, F + 70, 16, 1, '#e6cf9c', '#8e7850', 0.0035)],
      ],
      vivo(g, t) { raios(g, t, '#c9f6ff', 0.09, 0); g.strokeStyle = '#e6fbff'; g.lineWidth = 3; for (let i = 0; i < 26; i++) { const y = 1920 - ((t * (60 + 80 * hash(i)) + hash(i + 30) * 1920) % 1920), r = 5 + 14 * hash(i + 60), x = hash(i + 90) * 1080 + 22 * Math.sin(t * 2 + i); g.globalAlpha = 0.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); bola(g, x - r * 0.35, y - r * 0.35, r * 0.22, '#ffffff'); } g.globalAlpha = 1; },
      perto: (g, w, h) => { for (let i = 0; i < 4; i++) alga(g, [40, 170, w - 160, w - 30][i], h - 10, 1.7, '#0a3a5c', i); },
    }),
    floresta: (F, { cor = '#2f8f57' }) => {
      const tronco = (g, x, w, c) => { const q = g.createLinearGradient(x - w, 0, x + w, 0); [tom(c, 0.18), c, tom(c, -0.35)].forEach((k, i) => q.addColorStop(i / 2, k)); g.fillStyle = q; g.beginPath(); g.moveTo(x - w, F + 200); g.bezierCurveTo(x - w * 0.5, F - 200, x - w * 0.6, F - 700, x - w * 0.4, -20); g.lineTo(x + w * 0.4, -20); g.bezierCurveTo(x + w * 0.6, F - 700, x + w * 0.5, F - 200, x + w * 1.1, F + 200); g.fill(); };
      return {
        camadas: [
          [0.04, g => { tudo(g, degrade(g, 0, F + 200, ['#cff3b8', '#7ccb8a', '#1d5b45'])); halo(g, L * 0.62, 380, 760, '#fffbd0', 0.9); }],
          [0.22, g => { for (let i = 0; i < 9; i++) tronco(g, 60 + i * 165 + 50 * hash(i), 30 + 14 * hash(i + 2), '#7fb58e'); morros(g, F - 110, 40, 2, '#79bc86', '#4e9a6b'); }],
          [0.5, g => { for (let i = 0; i < 5; i++) tronco(g, 40 + i * 320 + 60 * hash(i + 4), 52, '#4c7f63'); for (let i = 0; i < 12; i++) folhas(g, i * 125 + 40, F, 0.9, '#3c8a5c'); morros(g, F - 6, 22, 4, '#4c9a68', '#2a6e4c', 0.005); }],
          [1, g => { morros(g, F + 60, 14, 1, cor, tom(cor, -0.62), 0.0035); for (let i = 0; i < 9; i++) folhas(g, 30 + i * 170, F + 330 + 200 * hash(i + 3), 0.9, tom(cor, 0.06)); }],
        ],
        vivo(g, t) { raios(g, t, '#fffbd0', 0.1, 0.32); poeira(g, t, 34, '#fff6b0', 16); },
        perto: (g, w, h) => { for (let i = 0; i < 4; i++) folhas(g, [40, 170, w - 160, w - 30][i], h - 10, 1.9, '#0f3d2b'); },
      };
    },
    cozinha: (F, { cor = '#ffd7a8', cor2 = '#3e8e86' }) => ({
      camadas: [
        [0.1, g => { tudo(g, degrade(g, 0, F, [tom(cor, 0.2), tom(cor, -0.06)])); for (let y = F - 460, i = 0; y < F; y += 92, i++) for (let x = -(i % 2) * 46; x < L; x += 92) { ret(g, x + 4, y + 4, 84, 84, 12, tom(cor, 0.34 + 0.14 * hash(x + y))); ret(g, x + 10, y + 9, 40, 10, 5, '#ffffff80'); } halo(g, L * 0.2, F * 0.34, 800, '#fff7d8', 0.7); }],
        [0.25, g => {
          const y = F * 0.24; ret(g, 120, y + 14, 430, 420, 26, '#3c1e0a30'); ret(g, 120, y, 430, 420, 26, '#ffffff'); ret(g, 144, y + 24, 382, 372, 16, '#9fdbf5');
          g.save(); g.beginPath(); g.roundRect(144, y + 24, 382, 372, 16); g.clip(); bola(g, 440, y + 100, 44, '#fff6c2'); nuvem(g, 260, y + 170, 0.7); morros(g, y + 350, 20, 2, '#7cc98b', '#58b368', 0.01); g.restore();
          ret(g, 327, y + 24, 16, 372, 0, '#ffffff'); ret(g, 144, y + 200, 382, 16, 0, '#ffffff');
          const p = y + 230; ret(g, 760, p, 620, 26, 10, '#9c6137'); [['#e8574a', 90], ['#f2b63c', 120], ['#4d9fd6', 80], ['#7dbe6a', 110]].forEach(([k, h], i) => { V.volume(g, V.desenhoDe({ caixa: [800 + i * 116, p - h, 84, h, 18] }), k); ret(g, 806 + i * 116, p - h - 30, 72, 28, 8, '#f4ede2'); });
        }],
        [1, g => { ret(g, 0, F - 14, L, 40, 0, '#28140a2e'); ret(g, -20, F, L + 40, 74, 16, '#f7efe3'); ret(g, 0, F + 58, L, 16, 0, '#0000001a'); g.fillStyle = degrade(g, F + 74, A, [cor2, tom(cor2, -0.4)]); g.fillRect(0, F + 74, L, A); for (let i = 0; i < 4; i++) { ret(g, 30 + i * 345, F + 170, 315, 720, 22, tom(cor2, 0.12)); ret(g, 52 + i * 345, F + 192, 271, 676, 14, cor2); ret(g, 150 + i * 345, F + 218, 76, 16, 8, '#f2c14e'); } }],
      ],
      vivo(g, t) { poeira(g, t, 16, '#fffbe8', 8); },
    }),
    quarto: (F, { cor = '#8fb7e8', cor2 = '#c98d5f', hora = 'dia' }) => ({
      camadas: [
        [0.1, g => { tudo(g, degrade(g, 0, F, [tom(cor, 0.12), tom(cor, -0.05)])); for (let x = 0; x < L; x += 136) ret(g, x, 0, 68, F, 0, '#ffffff14'); halo(g, L * 0.72, F * 0.4, 800, hora === 'noite' ? '#ffd27a' : '#fff7d8', 0.6); ret(g, 0, F - 60, L, 60, 0, '#ffffffd0'); }],
        [0.25, g => {
          const y = F * 0.22, c = CEU[hora]; ret(g, 780, y, 400, 470, 24, '#ffffff'); g.save(); g.beginPath(); g.roundRect(804, y + 24, 352, 422, 14); g.clip(); g.fillStyle = degrade(g, y, y + 446, c); g.fillRect(804, y, 352, 470); bola(g, 1060, y + 120, 44, '#fff6c2'); if (hora !== 'noite') nuvem(g, 920, y + 210, 0.7); g.restore(); ret(g, 972, y + 24, 16, 422, 0, '#ffffff'); ret(g, 804, y + 228, 352, 16, 0, '#ffffff');
          ret(g, 180, y + 90, 230, 290, 14, tom(cor2, -0.1)); ret(g, 200, y + 110, 190, 250, 8, '#fff3da'); bola(g, 295, y + 210, 54, '#ff8a5c');
        }],
        [1, g => { g.fillStyle = degrade(g, F, A, [cor2, tom(cor2, -0.35)]); g.fillRect(0, F, L, A); g.strokeStyle = tom(cor2, -0.2); g.lineWidth = 5; for (let i = 0; i < 9; i++) { const x = L / 2 + (i - 4) * 150; g.beginPath(); g.moveTo(x, F); g.lineTo(L / 2 + (i - 4) * 340, A); g.stroke(); } bola(g, L / 2, F + 210, 560, tom(cor, -0.25), 130); bola(g, L / 2, F + 202, 530, tom(cor, 0.2), 116); }],
      ],
      vivo(g, t) { poeira(g, t, 14, '#fffbe8', 7); },
    }),
    corpo: (F, { cor = '#d9344a' }) => ({
      camadas: [
        [0.05, g => { tudo(g, degrade(g, 0, A, [tom(cor, -0.35), tom(cor, -0.12), tom(cor, -0.6)])); halo(g, L * 0.4, A * 0.4, 900, tom(cor, 0.25), 0.8); }],
        [0.25, g => { g.globalAlpha = 0.5; for (let i = 0; i < 26; i++) bola(g, hash(i) * L, hash(i + 30) * A, 70 + 120 * hash(i + 60), tom(cor, -0.28), 40 + 70 * hash(i + 90)); }],
        [1, g => { for (const s of [0, 1]) { g.beginPath(); g.moveTo(s ? L + 20 : -20, -20); for (let y = -20; y <= A + 20; y += 40) { const x = 170 + 54 * Math.sin(y * 0.006 + s * 2) + 20 * Math.sin(y * 0.02 + s); g.lineTo(s ? L - x : x, y); } g.lineTo(s ? L + 20 : -20, A + 20); const q = g.createLinearGradient(s ? L - 260 : 260, 0, s ? L : 0, 0); [tom(cor, 0.28), cor, tom(cor, -0.45)].forEach((k, i) => q.addColorStop([0, 0.3, 1][i], k)); g.fillStyle = q; g.fill(); } }],
      ],
      vivo(g, t) { for (let i = 0; i < 13; i++) { const y = ((hash(i) * 2220 + t * (90 + 130 * hash(i + 20))) % 2220) - 150, e = 0.35 + 0.7 * hash(i + 40); g.save(); g.globalAlpha = 0.35 + 0.4 * hash(i + 40); g.translate(170 + 740 * hash(i + 60) + 30 * Math.sin(t + i), y); g.rotate(i + t * 0.5); g.scale(e, e * (0.55 + 0.35 * Math.abs(Math.sin(t * 0.8 + i)))); V.volume(g, V.desenhoDe({ bola: [80, 80] }), tom(cor, 0.08), { brilho: 0.3 }); g.globalAlpha *= 0.5; bola(g, 4, 6, 40, tom(cor, -0.35)); g.restore(); } },
    }),
    estudio: (F, { cor = '#6c5ce7' }) => ({
      camadas: [
        [0.02, g => { tudo(g, degrade(g, 0, A, [tom(cor, -0.12), tom(cor, 0.12), tom(cor, 0.2), tom(cor, -0.3)])); halo(g, L / 2, F * 0.62, 860, tom(cor, 0.6), 0.75); }],
        [1, g => { bola(g, L / 2, F + 80, 660, tom(cor, -0.24), 150); bola(g, L / 2, F + 54, 640, tom(cor, 0.3), 140); g.globalAlpha = 0.45; halo(g, L / 2, F + 40, 520, '#ffffff', 0.7); }],
      ],
      vivo(g, t) { g.save(); g.globalAlpha = 0.5; for (let i = 0; i < 9; i++) V.volume(g, V.desenhoDe({ bola: [hash(i) * 1080, 260 + hash(i + 20) * 800 + 26 * Math.sin(t * 0.9 + i * 2), 14 + 34 * hash(i + 40), 14 + 34 * hash(i + 40)] }), tom(cor, 0.3)); g.restore(); },
    }),
  };

  const prontas = new Map(),
    folha = (id, w, h, fn) => { if (!prontas.has(id)) { const c = createCanvas(w, h); fn(c.getContext('2d'), w, h); prontas.set(id, c); } return prontas.get(id); };
  let n = 0;
  /* cenario('mar', { chao }) usa um pronto; cenario({ camadas, vivo, perto }, { chao }) usa o seu */
  function cenario(nome, { chao = 1240, vinheta = 0.36, ...o } = {}) {
    if (typeof nome === 'string' && !PRONTOS[nome]) throw Error(`cenário "${nome}" não existe: use ${Object.keys(PRONTOS).join(', ')}, ou passe { camadas }`);
    const F = chao - 60 + SOBRA,
      C = typeof nome === 'string' ? PRONTOS[nome](F, o) : nome,
      id = ++n;
    let luz = null;
    /* a câmera vai de -1 a 1 em x e y; sem ela, respira sozinha */
    const onde = (t, cam) => (cam || [0.5 * Math.sin(t * 0.5), 0.3 * Math.sin(t * 0.37 + 1)]).map(v => clamp(v, -1, 1));
    return {
      chao,
      horizonte: chao - 60,
      fundo(t, cam) {
        const [x, y] = onde(t, cam);
        C.camadas.forEach(([z, fn], i) => g.drawImage(folha(`${id}.${i}`, L, A, fn), -SOBRA - x * SOBRA * z * 0.9, -SOBRA - y * SOBRA * z * 0.35));
        if (C.vivo) { g.save(); C.vivo(g, t); g.restore(); }
      },
      frente(t, cam) {
        const [x] = onde(t, cam);
        if (C.perto) g.drawImage(folha(id + '.p', L + 200, 700, (q, w, h) => { q.filter = 'blur(14px)'; C.perto(q, w, h); }), -SOBRA - 100 - x * SOBRA * 1.5, 1330);
        if (!luz) { luz = g.createRadialGradient(540, 900, 580, 540, 960, 1380); luz.addColorStop(0, 'rgba(8,6,24,0)'); luz.addColorStop(1, `rgba(8,6,24,${vinheta})`); }
        g.fillStyle = luz;
        g.fillRect(0, 0, 1080, 1920);
        V.grao(g, 0.05);
      },
    };
  }
  return { cenario, CENARIOS: Object.keys(PRONTOS) };
};
