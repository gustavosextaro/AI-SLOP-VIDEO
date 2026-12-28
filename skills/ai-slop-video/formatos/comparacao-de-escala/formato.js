/* Comparação de escala: itens de um mundo só, na mesma linha de base e na mesma unidade. A câmera se afasta em
   escala logarítmica, ancorada no primeiro item, e tudo que aparece fica na proporção certa.
   Cada item é desenhado numa folha própria: base em (0, 0), topo em y = -1000, x livre. */
const { Path2D } = require('@napi-rs/canvas');
const CORES = { tinta: '#191428', papel: '#ffffff', forte: '#ffd23f', apoio: '#ff7a3d', sub: '#e9e4ff' };

module.exports = motor => {
  const S = motor.criarTela2d(),
    g = S.ctx,
    { clamp, lerp, lin, ramp, back, ease, hash } = motor,
    Z = motor.zonaEm(1),
    CX = (Z.x0 + Z.x1) / 2,
    BASE = Z.y1 - 205,
    ALTURA = BASE - Z.y0 - 395,
    base = motor.editorial2d(S, {
      avisoY: Z.y0 + 278, // entre a linha de apoio da ficha e o topo do item em foco
      cor: { tinta: CORES.tinta, papel: CORES.papel, forte: CORES.forte, apoio: CORES.apoio },
      fonte: { titulo: 'redonda', texto: 'texto' }, titulo: 'limpo', legenda: 'contorno',
      tam: { titulo: 92, sub: 38, legenda: 54, rotulo: 40 },
    });

  /* ================= traço cartum com volume ================= */
  /* peca(d, o): caminho SVG com cor, sombra de um lado, luz do outro, textura recortada e contorno */
  function peca(d, o = {}) {
    const { cor = '#cccccc', borda = CORES.tinta, larg = 11, sombra = [-26, -30], luz = [22, 26], forca = 1, dentro } = o;
    const P = new Path2D(d);
    g.save();
    g.lineJoin = g.lineCap = 'round';
    g.fillStyle = cor;
    g.fill(P);
    g.save();
    g.clip(P);
    if (dentro) dentro(g);
    // o que sobra entre a forma e ela mesma deslocada vira faixa de sombra ou de luz
    const faixa = ([dx, dy], c) => {
      g.save(); g.translate(dx, dy); g.fillStyle = c;
      g.fill(new Path2D('M-9000 -9000H9000V9000H-9000Z ' + d), 'evenodd'); g.restore();
    };
    if (sombra) { faixa(sombra, `rgba(20,8,50,${0.2 * forca})`); faixa(sombra.map(v => v * 0.45), `rgba(20,8,50,${0.13 * forca})`); }
    if (luz) faixa(luz, `rgba(255,250,225,${0.28 * forca})`);
    g.restore();
    if (borda && larg) { g.strokeStyle = borda; g.lineWidth = larg; g.stroke(P); }
    g.restore();
  }
  const pol = P => 'M' + P.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';

  /* ================= itens prontos: cada um devolve a função "desenhar" do item ================= */
  function montanha(o = {}) {
    const { larg = 0.95, cor = '#8d8aa8', sombra = '#5d5a80', neve = 0, mata = 0, corMata = '#2f7d4f', semente = 1, domo = false, nevoa = 0 } = o,
      L = larg * 1000, r = i => hash(semente * 31 + i) - 0.5;
    /* encosta com quebras; domo arredonda o alto, como um morro de granito */
    const lado = (s, k) => {
      const P = [];
      for (let i = 0; i <= 14; i++) {
        const u = i / 14, h = domo ? Math.sqrt(1 - (1 - u) ** 2.6) : u ** 0.86, w = domo ? 1 - (1 - u) ** 1.5 * 0.995 : u;
        const largo = domo ? (u < 0.98 ? 0.5 * Math.min(1, 0.16 + 0.84 * u ** 0.62) * (u ? 1 : 0) : 0.5) : 0.5 * u ** 1.12;
        P.push([s * L * largo + (u > 0.05 && u < 0.97 ? r(k + i) * L * (domo ? 0.02 : 0.055) : 0), -1000 + 1000 * (domo ? u ** 1.7 : h) + (u > 0.05 && u < 0.97 ? r(k + i + 50) * (domo ? 10 : 34) : 0)]);
        void w;
      }
      return P;
    };
    const E = lado(-1, 0), D = lado(1, 100), corpo = pol([...E.slice().reverse(), ...D.slice(1)]);
    // crista que desce do cume e separa luz de sombra
    const crista = [[0, -1000]];
    for (let i = 1; i <= 9; i++) crista.push([(i % 2 ? 0.05 : -0.03) * L * (0.4 + i / 9) + r(200 + i) * L * 0.05 + i * L * 0.008, -1000 + (i / 9) * 1010]);
    const facetas = [];
    for (let i = 0; i < 9; i++) {
      const s = i % 2 ? 1 : -1, u = 0.2 + 0.085 * i, B = (s < 0 ? E : D)[Math.min(13, Math.round(u * 14))], x = B[0] * (0.35 + 0.5 * hash(semente + i)), h = 160 + 170 * hash(semente + i * 7);
      facetas.push([s, [[x, B[1] - 10], [x + s * 46 + r(i) * 30, B[1] + h * 0.5], [x + s * 26, B[1] + h], [x - s * 14, B[1] + h * 0.55]]]);
    }
    const serra = (y, amp, n, k) => Array.from({ length: n + 1 }, (_, i) => [-L * 0.75 + (i / n) * L * 1.5, y + (i % 2 ? amp : -amp * 0.4) * (0.6 + hash(semente + k + i))]);
    return (g2, info = {}) => {
      peca(corpo, {
        cor, sombra: null, luz: null,
        dentro() {
          g.fillStyle = sombra; g.fill(new Path2D(pol([...crista, [L, 20], [L, -1000]])));
          for (const [s, P] of facetas) { g.fillStyle = s < 0 ? 'rgba(20,8,50,.13)' : 'rgba(255,255,255,.10)'; g.fill(new Path2D(pol(P))); }
          if (neve) {
            const y = -1000 * (1 - neve), Q = [...serra(y, 74, 22, 300), [L, -1100], [-L, -1100]];
            g.fillStyle = '#f7f9ff'; g.fill(new Path2D(pol(Q)));
            g.save(); g.clip(new Path2D(pol([...crista, [L, 20], [L, -1000]]))); g.fillStyle = '#b9c3ea'; g.fill(new Path2D(pol(Q))); g.restore();
          }
          if (mata) for (let i = 0; i < 150; i++) {
            const y = -(hash(semente + i * 3) ** 1.4) * 1000 * mata, x = (hash(semente + i * 5 + 1) - 0.5) * L * 1.15, q = 26 + 26 * hash(i);
            g.fillStyle = hash(i + 9) > 0.5 ? corMata : 'rgba(10,50,40,.55)'; g.beginPath(); g.ellipse(x, y, q * 1.3, q, 0, 0, 7); g.fill();
            g.fillStyle = 'rgba(190,255,170,.16)'; g.beginPath(); g.ellipse(x - q * 0.3, y - q * 0.35, q * 0.7, q * 0.5, 0, 0, 7); g.fill();
          }
          const G = g.createLinearGradient(0, -1000, 0, 0); G.addColorStop(0.35, 'rgba(255,255,255,0)'); G.addColorStop(1, 'rgba(30,20,70,.22)'); g.fillStyle = G; g.fillRect(-L, -1000, 2 * L, 1010);
        },
      });
      if (nevoa) for (let i = 0; i < 7; i++) {
        const y = -300 - i * 74, x = (r(400 + i) * 0.9 + 0.03 * Math.sin((info.t || 0) * 0.7 + i)) * L, w = L * (0.2 + 0.12 * hash(i + 4));
        g.fillStyle = `rgba(240,246,255,${nevoa * (0.35 + 0.4 * hash(i))})`; g.beginPath(); g.ellipse(x, y, w, 26 + 12 * hash(i), 0, 0, 7); g.fill();
      }
    };
  }
  function predio(o = {}) {
    const { larg = 0.3, andares = 22, colunas = 5, cor = '#7f9fc6', vidro = '#cfe8ff', topo = 'reto' } = o, w = larg * 1000;
    // degraus: [meia largura, altura do topo] de baixo para cima
    const T = topo === 'degraus' ? [[1, 230], [0.84, 370], [0.7, 500], [0.55, 615], [0.4, 710], [0.25, 790]] : topo === 'antena' ? [[1, 760], [0.55, 840]] : [[1, 1000]];
    return () => {
      if (topo !== 'reto') peca(`M${-w * 0.05} ${-T.at(-1)[1] + 6}L-3 -1000L3 -1000L${w * 0.05} ${-T.at(-1)[1] + 6}Z`, { cor: '#dfe8f6', larg: 7, luz: null, sombra: null });
      let y0 = 0;
      const corpo = [];
      T.forEach(([m, y], i) => { const d = topo === 'degraus' ? (i % 2 ? 0.08 : -0.08) * w * (1 - m) : 0; corpo.push([m, y0, y, d]); y0 = y; });
      for (const [m, a, b, d] of corpo.reverse()) {
        const q = (m * w) / 2;
        peca(`M${d - q} ${-a + 1}V${-b + 14}Q${d - q} ${-b} ${d - q + 14} ${-b}H${d + q - 14}Q${d + q} ${-b} ${d + q} ${-b + 14}V${-a + 1}Z`, {
          cor, larg: 8, luz: [16, 0], sombra: [-w * 0.13 * m, 0],
          dentro() {
            const dy = 1000 / andares, dx = w / colunas;
            for (let i = 0; i * dy < b; i++) for (let j = -colunas; j < colunas; j++) {
              if ((i + 1) * dy < a) continue;
              const x = d + (j + 0.5) * dx - dx * 0.36 + (colunas % 2 ? 0 : 0), acesa = hash(i * 13 + j * 7 + colunas) > 0.8;
              g.fillStyle = acesa ? '#ffe9a8' : vidro; g.globalAlpha = acesa ? 0.95 : 0.55; g.fillRect(x, -(i + 0.78) * dy, dx * 0.72, dy * 0.52);
            }
            g.globalAlpha = 1;
          },
        });
      }
    };
  }
  function planeta(o = {}) {
    const { cor = '#e08a4f', cor2 = '#a9552f', faixas = 0, crateras = 6, anel = null, brilho = null, semente = 1 } = o, R = 500;
    return (g2, info = {}) => {
      g.save(); g.translate(0, -R);
      if (brilho) { const G = g.createRadialGradient(0, 0, R * 0.8, 0, 0, R * 1.5); G.addColorStop(0, brilho); G.addColorStop(1, brilho.slice(0, 7) + '00'); g.fillStyle = G; g.beginPath(); g.arc(0, 0, R * 1.5, 0, 7); g.fill(); }
      const meioAnel = s => { if (!anel) return; for (const [k, l, a] of [[1.55, 90, 1], [1.8, 60, 0.7], [1.34, 40, 0.6]]) { g.save(); g.globalAlpha *= a; g.strokeStyle = anel; g.lineWidth = l * 0.45; g.beginPath(); g.ellipse(0, 0, R * k, R * k * 0.24, -0.2, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI : Math.PI * 2); g.stroke(); g.restore(); } };
      meioAnel(-1);
      peca('M-500 0A500 500 0 1 1 500 0A500 500 0 1 1 -500 0Z', {
        cor, sombra: [-120, -120], luz: [40, 44],
        dentro() {
          for (let i = 0; i < faixas; i++) { g.fillStyle = cor2; g.globalAlpha = 0.35 + 0.4 * hash(semente + i); const y = -R + ((i + 0.5) / faixas) * 2 * R; g.beginPath(); g.moveTo(-R, y); for (let x = -R; x <= R; x += 50) g.lineTo(x, y + 14 * Math.sin(x / 90 + i * 2 + (info.t || 0) * 0.6)); for (let x = R; x >= -R; x -= 50) g.lineTo(x, y + (R / faixas) * (0.5 + hash(i + semente)) + 12 * Math.sin(x / 70 + i)); g.fill(); }
          g.globalAlpha = 1;
          for (let i = 0; i < crateras; i++) { const a = hash(semente + i) * 6.28, d = R * 0.85 * Math.sqrt(hash(semente + i + 40)), q = 24 + 74 * hash(semente + i + 80); g.fillStyle = cor2; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, q, q * 0.85, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(Math.cos(a) * d + 7, Math.sin(a) * d + 8, q * 0.8, q * 0.66, 0, 0, 7); g.fill(); }
        },
      });
      meioAnel(1);
      g.restore();
    };
  }
  function pessoa(o = {}) {
    const { pele = '#b87446', roupa = '#ff7a3d', calca = '#3d4a78', cabelo = '#2a1c22' } = o;
    return () => {
      for (const s of [-1, 1]) { peca(`M${s * 12} -470L${s * 118} -470L${s * 104} -40H${s * 30}Z`, { cor: calca, larg: 9 }); peca(`M${s * 20} -46H${s * 112}Q${s * 150} -40 ${s * 146} 0H${s * 20}Z`, { cor: '#f4f0ff', larg: 9 }); }
      for (const s of [-1, 1]) { peca(`M${s * 128} -790Q${s * 196} -770 ${s * 204} -640L${s * 206} -470H${s * 150}L${s * 132} -640Z`, { cor: roupa, larg: 9 }); peca(`M${s * 150} -474H${s * 208}Q${s * 214} -404 ${s * 178} -402Q${s * 146} -406 ${s * 150} -474Z`, { cor: pele, larg: 9 }); }
      peca('M-120 -800Q0 -838 120 -800Q150 -780 146 -700L132 -440H-132L-146 -700Q-150 -780 -120 -800Z', { cor: roupa, larg: 9 });
      peca('M-40 -850H40V-790Q0 -760 -40 -790Z', { cor: pele, larg: 9 });
      peca('M-88 -905Q-88 -996 0 -996Q88 -996 88 -905Q88 -812 0 -812Q-88 -812 -88 -905Z', { cor: pele, larg: 9 });
      peca('M-94 -896Q-112 -1000 0 -1000Q112 -1000 94 -896Q70 -950 20 -952Q-50 -950 -94 -896Z', { cor: cabelo, larg: 8 });
      g.fillStyle = CORES.tinta; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 32, -892, 9, 12, 0, 0, 7); g.fill(); }
      g.strokeStyle = CORES.tinta; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(0, -872, 24, 0.5, 2.64); g.stroke();
    };
  }
  /* barra: para dinheiro, tempo, população: qualquer medida sem forma própria */
  function barra(o = {}) {
    const { larg = 0.34, cor = '#ff7a3d', marca = null } = o, w = larg * 500;
    return () => {
      peca(`M${-w} 0V-960Q${-w} -1000 ${-w + 40} -1000H${w - 40}Q${w} -1000 ${w} -960V0Z`, {
        cor, sombra: [-w * 0.35, 0], luz: [22, 26],
        dentro() { g.fillStyle = 'rgba(255,255,255,.13)'; for (let y = -940; y < 0; y += 120) g.fillRect(-w, y, 2 * w, 46); },
      });
      if (marca) S.decorativo(() => S.texto(marca, 0, -820, { tam: Math.min(150, w * 0.9), fonte: 'redonda', al: 'c', cor: '#ffffff', contorno: CORES.tinta, larg: 18, max: 1.7 * w }));
    };
  }

  /* ================= cenário que acompanha o zoom ================= */
  const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const hsl = c => {
    const [r, v, b] = rgb(c).map(x => x / 255), M = Math.max(r, v, b), m = Math.min(r, v, b), l = (M + m) / 2, d = M - m;
    return [d ? 60 * (M === r ? ((v - b) / d + 6) % 6 : M === v ? (b - r) / d + 2 : (r - v) / d + 4) : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
  };
  /* mistura pela roda de cores: azul que vira laranja passa por violeta, não por cinza */
  function misturaCor(a, b, u) {
    if (u <= 0) return a;
    if (u >= 1) return b;
    const A = hsl(a), B = hsl(b), h = (A[1] < 0.02 ? B[0] : B[1] < 0.02 ? A[0] : A[0] + (((B[0] - A[0] + 540) % 360) - 180) * u + 360) % 360, giro = Math.abs(((B[0] - A[0] + 540) % 360) - 180) / 180, s = lerp(A[1], B[1], u) * (1 - 0.62 * giro * Math.sin(Math.PI * u)), l = lerp(A[2], B[2], u);
    const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
    return '#' + f(0) + f(8) + f(4);
  }
  /* detalhe repetido em potências de 4: some ao ficar miúdo e é trocado pelo nível maior. É o que faz o zoom ser sentido */
  function niveis(esc, min, max, fn) {
    const j0 = Math.ceil(Math.log(min / esc) / Math.log(4)), j1 = Math.floor(Math.log(max / esc) / Math.log(4));
    for (let j = j1; j >= j0; j--) { const L = 4 ** j, px = L * esc, a = clamp((px - min) / (min * 0.9)) * clamp((max - px) / (max * 0.45)); if (a > 0.02) fn(L, px, a, j); }
  }
  function nuvem(x, y, w, cor) {
    g.fillStyle = cor;
    g.beginPath();
    for (const [dx, dy, r] of [[-0.34, 0, 0.15], [-0.14, -0.1, 0.21], [0.12, -0.07, 0.18], [0.33, 0.01, 0.13]]) { g.moveTo(x + dx * w + r * w, y + dy * w); g.arc(x + dx * w, y + dy * w, r * w, 0, 7); }
    g.roundRect(x - 0.47 * w, y - 0.02 * w, 0.93 * w, 0.16 * w, 0.08 * w);
    g.fill();
  }
  function cenario(o) {
    const { esc, ox, t = 0, ceu, chao, nuvens = 1, estrelas = 0 } = o;
    S.fundo(S.degrade(0, 0, 0, BASE, ceu));
    if (estrelas > 0) for (let i = 0; i < 170; i++) {
      const b = 0.45 + 0.55 * Math.sin(t * 2 + i * 1.7) ** 2;
      S.circ(hash(i) * 1080, hash(i + 500) * BASE * 0.98, 1.3 + 2.6 * hash(i + 900) ** 3, { cor: `rgba(255,255,255,${(estrelas * b * (0.35 + 0.65 * hash(i + 77))).toFixed(3)})` });
    }
    if (nuvens > 0) niveis(esc, 260, 5200, (L, px, a, j) => {
      const i0 = Math.floor(-ox / px) - 1, i1 = Math.ceil((1080 - ox) / px) + 1;
      for (let i = i0; i <= i1; i++) for (let q = 0; q < 2; q++) {
        const h = hash(i * 17 + j * 101 + q * 7), x = ox + (i + h * 0.7) * px + t * 9, y = BASE - (0.55 + 0.75 * q + 0.5 * hash(i * 3 + j * 11 + q)) * px * 0.9;
        if (y < -px || x < -px || x > 1080 + px) continue;
        const w = px * (0.42 + 0.3 * hash(i + j + q * 5));
        if (w > 1300) continue;
        nuvem(x, y + w * 0.045, w, `rgba(120,130,200,${0.16 * a * nuvens})`);
        nuvem(x, y, w, `rgba(255,255,255,${0.62 * a * nuvens})`);
      }
    });
  }
  function chao(o) {
    const { esc, ox, cores } = o, H = 1920 - BASE;
    S.ret(0, BASE, 1080, H, { cor: S.degrade(0, BASE, 0, 1920, [cores[0], cores[1]]) });
    g.save(); g.beginPath(); g.rect(0, BASE, 1080, H); g.clip();
    niveis(esc, 46, 1500, (L, px, a, j) => {
      const i0 = Math.floor(-ox / px) - 1, i1 = Math.ceil((1080 - ox) / px) + 1, n = Math.ceil(H / (px * 0.42)) + 1;
      for (let q = 0; q < n; q++) for (let i = i0; i <= i1; i++) {
        const h = hash(i * 13 + q * 29 + j * 57), x = ox + (i + h) * px, y = BASE + (q + 0.25 + 0.5 * hash(i + q * 3 + j)) * px * 0.42;
        g.fillStyle = h > 0.5 ? `rgba(255,255,230,${0.1 * a})` : `rgba(10,10,50,${0.13 * a})`;
        g.beginPath(); g.ellipse(x, y, px * (0.12 + 0.16 * h), px * (0.03 + 0.04 * h), 0, 0, 7); g.fill();
      }
    });
    g.restore();
    S.ret(0, BASE - 2, 1080, 20, { cor: misturaCor(cores[0], '#ffffff', 0.28) });
    S.ret(0, BASE - 6, 1080, 7, { cor: CORES.tinta });
  }

  const numero = (n, casas = 0) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: 0 });
  /* linhas de altura: de 3 a 6 marcas redondas, na mesma unidade dos itens */
  function regua(esc, o = {}) {
    const { formato = v => numero(v, 2) + ' m', cor = '#ffffff', linhas = true, numeros = true } = o, alto = (BASE - Z.y0 - 330) / esc;
    let passo = 10 ** Math.floor(Math.log10(alto / 3));
    if (alto / passo > 12) passo *= 5; else if (alto / passo > 5) passo *= 2;
    S.decorativo(() => { for (let v = passo; v < alto; v += passo) {
      const y = BASE - v * esc;
      if (linhas) S.grupo({ alfa: 0.3 }, () => S.linha([[0, y], [1080, y]], { cor, larg: 3, traco: [4, 18] }));
      if (!numeros) continue;
      S.linha([[Z.x1 + 26, y], [1080, y]], { cor: CORES.tinta, larg: 12 });
      S.linha([[Z.x1 + 26, y], [1080, y]], { cor, larg: 5 });
      S.texto(formato(v), Z.x1 + 14, y + 11, { tam: 32, al: 'r', cor, contorno: CORES.tinta, larg: 8 });
    } });
  }
  /* coluna de unidades empilhadas a partir da linha de base; n pode ser quebrado: a de cima está caindo */
  function pilha(n, x, altoUn, un, t = 0) {
    if (altoUn >= 3.2) {
      const total = Math.floor(n + 1e-6), resto = n - total;
      const uma = (j, dy, alfa) => S.grupo({ x: x + (j ? Math.sin(j * 0.9 + t * 2) * altoUn * 0.05 : 0), y: BASE - j * altoUn - dy, esc: altoUn / 1000, alfa }, () => un.desenhar(g, { t, topo: j === total - 1, i: j }));
      for (let j = 0; j < Math.min(total, 400); j++) uma(j, 0, 1);
      if (resto > 0.02 && total) uma(total, (1 - resto) ** 2 * altoUn * 1.6, clamp(resto * 3));
      return;
    }
    // de longe a pilha vira um fio listrado, na altura certa e mais grosso que o real para poder ser visto
    const w = Math.max(7, altoUn * (un.larg || 1)), h = Math.min(n * altoUn, BASE + 50);
    S.ret(x - w / 2 - 3, BASE - h - 3, w + 6, h + 3, { r: 5, cor: CORES.tinta });
    S.ret(x - w / 2, BASE - h, w, h, { r: 3, cor: un.cor || CORES.forte });
    for (let y = BASE - 10; y > BASE - h; y -= 12) S.ret(x - w / 2, y, w, 3, { cor: '#00000040' });
  }

  /* mede um desenho na folha de 1000 de altura: [esquerda, direita, onde começa o corpo]. Corpo é a coluna preenchida
     em pelo menos um quarto da altura: cabo, cauda e chifre não contam. Pinta uma vez, fora do vídeo */
  const LARGO = 740, MEIO_LARGO = 670;
  function medirFolha(desenhar) {
    const esc = 0.18, w = S.canvas.width, h = S.canvas.height, topo = Math.floor(((1200 - 1000 * esc) * h) / 1920), linhas = Math.ceil((1000 * esc * h) / 1920);
    let d;
    g.save(); g.clearRect(0, 0, w, h);
    try {
      S.grupo({ x: 540, y: 1200, esc }, () => desenhar(g, { t: 0, alto: 1000 * esc, foco: true }));
      d = g.getImageData(0, topo, w, linhas).data;
    } catch { d = null; } // desenho que só funciona dentro do vídeo: fica sem medida
    g.clearRect(0, 0, w, h); g.restore();
    if (!d) return null;
    const naFolha = x => ((x * 1080) / w - 540) / esc;
    let a = w, b = -1, corpo = null;
    for (let x = 0; x < w; x++) {
      let n = 0;
      for (let y = 0; y < linhas; y++) if (d[(y * w + x) * 4 + 3] > 60) n++;
      if (n) { a = Math.min(a, x); b = x; }
      if (corpo === null && n > linhas / 4) corpo = naFolha(x);
    }
    return b < a ? null : [naFolha(a), naFolha(b + 1), corpo];
  }

  /* ================= o passeio completo ================= */
  function escalada(o) {
    const I = o.itens, un = o.unidade || null, viaja = o.viaja || 0.5, ANC = o.ancora === undefined ? 180 : o.ancora, MEIO = o.meio === undefined ? 640 : o.meio, volta = o.volta;
    if (!I || I.length < 2) throw Error('escalada precisa de pelo menos 2 itens');
    I.forEach((x, i) => {
      for (const q of ['id', 'nome', 'valor']) if (x[q] === undefined) throw Error(`item ${i + 1} sem "${q}"`);
      if (i && !(x.valor > I[i - 1].valor)) throw Error(`"${x.nome}" precisa ser maior que "${I[i - 1].nome}": os itens vão do menor para o maior`);
    });
    /* ocupa: 'cabe' mede o desenho e escolhe o tamanho e o lugar para ele caber deitado, da pilha até a borda direita */
    const corpos = I.map((x, i) => (i && x.desenhar ? medirFolha(x.desenhar) : null)), medidas = I.map((x, i) => (x.ocupa === 'cabe' ? corpos[i] : null)),
      OC = I.map((x, i) => (medidas[i] ? Math.min(1, LARGO / (((medidas[i][1] - medidas[i][0]) / 1000) * ALTURA)) : (x.ocupa !== 'cabe' && x.ocupa) || (i ? 1 : 0.62))),
      DX = I.map((x, i) => x.dx || (medidas[i] ? MEIO_LARGO - MEIO - (((medidas[i][0] + medidas[i][1]) / 2000) * OC[i] * ALTURA) : 0));
    const LE = I.map((x, i) => Math.log((ALTURA * OC[i]) / x.valor)), escDe = i => Math.exp(LE[i]),
      X = I.map((x, i) => (i ? (MEIO + DX[i] - ANC) / escDe(i) : 0));
    /* item largo num salto pequeno já estaria em cena antes da viagem: ele entra deslizando pela direita */
    const entrada = (i, u) => (medidas[i] ? Math.max(0, 1090 - (ANC + X[i] * escDe(i - 1) + (medidas[i][0] / 1000) * I[i].valor * escDe(i - 1))) * (1 - ease(clamp((u - 0.02) / 0.6))) : 0);
    /* ponto da viagem em que o item seguinte passa a mandar no quadro: o corpo dele já tomou um
       quarto da tela. Sem corpo para medir (uma linha, um desenho fino), vale o centro. Nunca depois de 40% */
    const TROCA = I.slice(1).map((x, j) => {
      const i = j + 1, chegou = u => {
        const esc = Math.exp(lerp(LE[j], LE[i], u)), meio = ANC + X[i] * esc + entrada(i, u);
        return corpos[i] && corpos[i][2] !== null ? meio + (corpos[i][2] / 1000) * x.valor * esc < 810 : meio < 1000;
      };
      let u = 0.06;
      while (u < 0.4 && !chegou(u)) u += 0.01;
      return Math.min(u, 0.4);
    });
    /* casa decimal só quando arredondar mudaria a conta: 1,35 vira "1,4", mas 9,17 continua "9" */
    const CASA = I.map(x => (un ? (un.casa === undefined ? casaDe(x.valor / un.valor) : un.casa) : 0));
    const partes = [...I.map((x, i) => [x.id, x.peso || (i ? 1 : 1.2)]), ...(o.depois || [])];
    /* posição na lista, com fração: 2.4 é 40% do caminho entre o 3º e o 4º item */
    function posicao(c) {
      // já no primeiro item a câmera se mexe um pouco
      let p = 0.045 * lin(c.t, 0, c.em(I[1].id));
      for (let i = 1; i < I.length; i++) {
        const u = lin(c.t, c.em(I[i].id), c.em(I[i].id + ':fim'));
        if (u <= 0) break;
        p = i - 1 + (u < viaja ? (i === 1 ? 0.045 : 0) + (i === 1 ? 0.905 : 0.95) * ease(u / viaja) : 0.95 + (0.05 * (u - viaja)) / (1 - viaja));
      }
      if (volta) p *= 1 - ease(lin(c.t, c.em(volta), c.em(volta + ':fim') - 0.12));
      return p;
    }
    const estado = c => {
      const p = posicao(c), i = Math.min(I.length - 2, Math.floor(p)), u = p - i, esc = Math.exp(lerp(LE[i], LE[i + 1], u)), foco = u > TROCA[i] ? i + 1 : i,
        ox = lerp(X.length && o.inicio !== undefined ? o.inicio : CX, ANC, ease(clamp(p * 1.15))), n = un ? Math.exp(lerp(Math.log(I[i].valor / un.valor), Math.log(I[i + 1].valor / un.valor), clamp((u - 0.06) / 0.86))) : 0;
      return { p, i, u, esc, ox, foco, n, x: m => ox + m * esc, y: m => BASE - m * esc };
    };
    function desenhar(c) {
      const e = estado(c), A = I[e.i], B = I[e.i + 1], cor = (k, q, pad) => misturaCor((A[k] || pad)[q], (B[k] || pad)[q], e.u), v = (k, pad) => lerp(A[k] === undefined ? pad : A[k], B[k] === undefined ? pad : B[k], e.u);
      const CEU = ['#3f9be8', '#c9ecff'], CHAO = ['#64b84c', '#2f7a3a'];
      cenario({ esc: e.esc, ox: e.ox, t: c.t, ceu: [cor('ceu', 0, CEU), cor('ceu', 1, CEU)], nuvens: v('nuvens', 1), estrelas: v('estrelas', 0) });
      if (o.fundo) o.fundo(c, e);
      if (o.regua !== false) regua(e.esc, { ...o.regua, numeros: false });
      // do maior para o menor: o que é pequeno fica na frente
      for (let i = Math.min(I.length - 1, Math.ceil(e.p)); i >= (un ? 1 : 0); i--) {
        const alto = I[i].valor * e.esc;
        if (alto < 3 || !I[i].desenhar || e.p < i - 1 + 0.02) continue;
        S.grupo({ x: e.x(X[i]) + (i > e.i ? entrada(i, e.u) : 0), y: BASE, esc: alto / 1000 }, () => I[i].desenhar(g, { t: c.t, c, alto, foco: e.foco === i }));
      }
      chao({ esc: e.esc, ox: e.ox, cores: [cor('chao', 0, CHAO), cor('chao', 1, CHAO)] });
      if (o.regua !== false) regua(e.esc, { ...o.regua, linhas: false });
      // com a câmera parada a pilha fica com unidades inteiras; a que cai só existe durante a viagem
      if (un) pilha(Math.max(1, e.u > 0.06 && e.u < 0.9 ? e.n : Math.floor(e.n + 1e-6)), e.ox, un.valor * e.esc, un, c.t);
      return e;
    }
    /* nome e medida do item em foco; entra com um salto quando a câmera chega */
    function mostrarFicha(c, { conta = true } = {}) {
      const e = estado(c), x = I[e.foco], q = e.foco ? e.p - (e.foco - 1) - TROCA[e.foco - 1] : 1, k = back(clamp(q / 0.3));
      ficha(x.nome, x.texto || numero(x.valor, 2) + ' ' + (o.un || 'm'), x.sub, { u: e.foco || c.t > 0.5 ? (volta && c.t > c.em(volta) ? 1 : k) : 1 });
      if (un && conta && e.p > 0.5) contagem(Math.max(1, e.n), un.nome, { casa: CASA[e.foco] });
    }
    return { itens: I, partes, estado, desenhar, ficha: mostrarFicha, base: BASE, fator: i => I[i].valor / I[0].valor };
  }

  /* ================= textos da cena ================= */
  const letreiro = (s, x, y, tam, cor, max, grosso = 0.2) => S.texto(s, x, y, { tam, fonte: 'redonda', al: 'c', cor, contorno: CORES.tinta, larg: tam * grosso, max });
  function ficha(nome, valor, sub, o = {}) {
    const { u = 1, y = Z.y0 } = o, L = Z.x1 - Z.x0 - 40;
    if (u <= 0.02) return;
    S.grupo({ x: CX, y: y + 150, esc: 0.8 + 0.2 * u, alfa: clamp(u * 1.6) }, () => {
      letreiro(nome, 0, -68, 84, '#ffffff', L);
      letreiro(valor, 0, 46, 122, CORES.forte, L);
      if (sub) S.texto(sub, 0, 104, { tam: 36, al: 'c', cor: CORES.sub, contorno: CORES.tinta, larg: 9, max: L });
    });
  }
  const casaDe = n => (n < 9.95 && Math.abs(Math.round(n) - n) / n > 0.05 ? 1 : 0);
  /* "= 63 capivaras": quanto o item vale na unidade da pilha */
  function contagem(n, nome, o = {}) {
    const { y = BASE + 112, casa = casaDe(n) } = o, um = casa ? n < 1.95 : Math.abs(n - 1) < 0.5, [s1, s2] = Array.isArray(nome) ? nome : [nome, nome + 's'], a = '= ' + numero(n < 10 && casa ? n : Math.round(n), casa) + ' ', b = um ? s1 : s2, w = S.medir(a, 66, 'redonda'), z = S.medir(b, 66, 'redonda'), k = Math.min(1, (Z.x1 - Z.x0 - 30) / (w + z));
    S.grupo({ x: CX - ((w + z) * k) / 2, y, esc: k }, () => {
      S.texto(a, 0, 0, { tam: 66, fonte: 'redonda', cor: CORES.forte, contorno: CORES.tinta, larg: 14 });
      S.texto(b, w, 0, { tam: 66, fonte: 'redonda', cor: '#ffffff', contorno: CORES.tinta, larg: 14 });
    });
  }
  /* seta que mostra o começo: "a capivara está aqui" */
  function aqui(x, y, texto, u = 1, o = {}) {
    const { dx = 250, dy = -210, cor = CORES.forte } = o;
    if (u <= 0) return;
    const bx = x + dx, by = y + dy;
    S.linha([[bx - 30, by + 26], [x + dx * 0.35, y + dy * 0.45], [x + 26, y - 26]], { suave: true, ate: u, cor: CORES.tinta, larg: 22 });
    S.linha([[bx - 30, by + 26], [x + dx * 0.35, y + dy * 0.45], [x + 26, y - 26]], { suave: true, ate: u, cor, larg: 11, ponta: u > 0.95 });
    S.grupo({ x: bx + 60, y: by, esc: Math.max(0.01, back(clamp(u * 1.4))) }, () => texto.split('\n').forEach((l, i, T) => letreiro(l, 0, (i - T.length + 1) * 62, 58, '#ffffff', 560)));
  }

  /* capa: tudo em branco com contorno; a última linha em amarelo */
  function capa(linhas) {
    let y = Z.y0 + 20;
    linhas.forEach((s, i) => {
      const n = Math.min(i === linhas.length - 1 ? 190 : 110, (Z.x1 - Z.x0 - 30) / S.medir(s, 1, 'redonda'));
      y += n * 0.85;
      letreiro(s, CX, y, n, i === linhas.length - 1 ? CORES.forte : '#ffffff', Z.x1 - Z.x0, 0.24);
      y += 30;
    });
  }

  const kit = { ...S, S, ...motor.util, CORES, CX, BASE, ALTURA, zona: Z, peca, montanha, predio, planeta, pessoa, barra, nuvem, cenario, chao, regua, pilha, escalada, ficha, contagem, aqui, numero, misturaCor };
  return { ...base, capa, kit, larguraLegenda: Z.x1 - Z.x0 - 40, entrada: 'corte', trilha: 'aventura' };
};
