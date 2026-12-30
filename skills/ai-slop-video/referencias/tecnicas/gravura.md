# Gravura e desenho impresso

Xilogravura, linóleo, água-forte, carimbo, cartaz antigo. O que convence não é o traço preto: é **parecer impresso**. Três chapas separadas e um papel:
- **Cor:** tinta chapada, poucas cores, uns 5 px fora de registro em relação ao preto.
- **Preto:** contorno que engrossa do lado da sombra e afina na luz, e riscos que nascem na borda escura e afinam para dentro.
- **Falha:** a tinta não pega em todo lugar. Uma textura fixa, igual em todos os quadros, fura as duas chapas.
- **Papel:** fibra e tom, multiplicados por cima de tudo.

Regras que evitam erro comum:
- Cada forma **apaga o preto que estava atrás dela** antes de se desenhar. A ordem de desenho vira profundidade.
- A linha respira em 6 a 8 trocas por segundo, com 2 ou 3 versões, nunca a cada quadro.
- **Rosto liso.** Risco em queixo, maxilar ou volta da boca lê como barba. Em criança e mulher, use sombra chapada um tom abaixo da pele, só do lado oposto à luz. Risco fica para cabelo, roupa e chão. Isso só aparece em tamanho cheio, nunca na folha.
- Objeto que vira de lado espelha a letra que carrega: desvire o texto.
- Reserve uma cor inteira para a virada da história. Ela só vale se ninguém a viu antes.
- Profundidade: mato, nucas ou onda em primeiro plano, quase pretos, resolvem o terço de baixo do vertical.
- Granulado em tudo deixa o arquivo pesado. Mantenha a falha e o papel parados.

```js
// receita: gravura em três chapas
async (raiz, palco) => {
  const g = palco.tela(raiz, { opaca: true }), { W, H, clamp, ease } = palco, L = [-.6, -.8]; // L: de onde vem a luz
  const folha = () => { const e = document.createElement('canvas'); e.width = W; e.height = H; return e.getContext('2d'); }, cor = folha(), tin = folha();
  const P = { papel: '#efe0bf', ceu: '#e2a33d', sol: '#d1452b', mar: '#2f6f73', fundo: '#1d4a55', bicho: '#e8c98c', barco: '#c9502f', pano: '#f4e6c4', preto: '#1b1310' };
  const falha = palco.pintar(W, H, (q, w, h) => { const r = palco.acaso(5); for (let i = 0; i < 9000; i++) { q.globalAlpha = .25 + r() * .6; const l = 3 + r() * 26; q.fillRect(r() * w, r() * h, l, .8 + r() * 1.5); } for (let i = 0; i < 5000; i++) { q.globalAlpha = r(); q.beginPath(); q.arc(r() * w, r() * h, .6 + r() * 1.7, 0, 7); q.fill(); } });
  const papel = palco.pintar(W, H, (q, w, h) => { const r = palco.acaso(9); q.fillStyle = '#fff'; q.fillRect(0, 0, w, h); for (let i = 0; i < 16000; i++) { q.globalAlpha = .05 + r() * .09; q.strokeStyle = r() > .5 ? '#8a6a3a' : '#fff'; const x = r() * w, y = r() * h, a = r() * 7; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22); q.stroke(); } });
  const curva = (p, fechada = true, k = 9) => { const n = p.length, o = []; for (let i = 0; i < (fechada ? n : n - 1); i++) { const q = j => fechada ? p[(i + j + n) % n] : p[clamp(i + j, 0, n - 1)], [a, b, c, d] = [q(-1), q(0), q(1), q(2)]; for (let j = 0; j < k; j++) { const u = j / k; o.push([0, 1].map(e => .5 * (2 * b[e] + (c[e] - a[e]) * u + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u * u + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * u ** 3))); } } return o; };
  let vez = 0, sem = 0; const ac = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  const caminho = (q, p) => { q.beginPath(); p.forEach((v, i) => q[i ? 'lineTo' : 'moveTo'](v[0], v[1])); q.closePath(); };
  // forma(pontos, cor, { lw: contorno, h: comprimento do risco, liso: sem risco, com sombra chapada })
  const forma = (pts, c, { lw = 7, h = 60, liso = 0, passo = 11, sombra } = {}) => {
    const p = curva(pts), n = p.length, s = ++sem; let ar = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; }
    const sg = ar > 0 ? 1 : -1, N = p.map((_, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l * sg, -x / l * sg]; }), esc = N.map(v => -(v[0] * L[0] + v[1] * L[1]));
    tin.globalCompositeOperation = 'destination-out'; caminho(tin, p); tin.fill(); tin.globalCompositeOperation = 'source-over';
    cor.fillStyle = c; caminho(cor, p); cor.fill();
    if (liso) { cor.save(); caminho(cor, p); cor.clip(); cor.fillStyle = sombra || '#0002'; cor.beginPath(); p.forEach((v, i) => cor[i ? 'lineTo' : 'moveTo'](v[0] + L[0] * liso, v[1] + L[1] * liso)); cor.closePath(); cor.rect(-W, -H, W * 3, H * 3); cor.fill('evenodd'); cor.restore(); }
    tin.fillStyle = P.preto; tin.beginPath(); let d = 0;
    if (!liso) for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; d < l; d += passo * (.8 + ac(i + d, s) * .4)) { const e = esc[i]; if (e < .12) continue; const u = d / l, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, z = h * e * (.45 + ac(i, s + d) * .8), tx = (b[0] - a[0]) / l * passo * .34, ty = (b[1] - a[1]) / l * passo * .34; tin.moveTo(x - tx, y - ty); tin.lineTo(x + tx, y + ty); tin.lineTo(x - N[i][0] * z * .8 + L[0] * z * .4, y - N[i][1] * z * .8 + L[1] * z * .4); tin.closePath(); } d -= l; }
    tin.fill();
    const gr = p.map((_, i) => lw * (.35 + .8 * clamp(esc[i] + .2) + .3 * ac(i >> 2, s + vez))); // só o contorno troca de versão
    tin.beginPath(); p.forEach((v, i) => tin[i ? 'lineTo' : 'moveTo'](v[0] + N[i][0] * gr[i], v[1] + N[i][1] * gr[i])); tin.closePath(); p.forEach((v, i) => tin[i ? 'lineTo' : 'moveTo'](v[0] - N[i][0] * gr[i] * .35, v[1] - N[i][1] * gr[i] * .35)); tin.closePath(); tin.fill('evenodd');
  };
  const risco = (pts, lw) => { const p = curva(pts, false), n = p.length; tin.fillStyle = P.preto; tin.beginPath(); for (const q of [1, -1]) for (let k = 0; k < n; k++) { const i = q > 0 ? k : n - 1 - k, a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = lw * Math.sin(Math.PI * (i + .3) / n) * q; tin[k || q < 0 ? 'lineTo' : 'moveTo'](p[i][0] - (b[1] - a[1]) / l * w, p[i][1] + (b[0] - a[0]) / l * w); } tin.fill(); };
  const onda = (y, amp, f, v, t) => { const o = [[W + 200, H + 200], [-200, H + 200]]; for (let x = -200; x <= W + 200; x += 70) o.push([x, y + Math.sin(x * f + t * v) * amp - Math.abs(Math.sin(x * f * .5 + t * v * .5)) * amp * .9]); return o; };
  return c => {
    const t = c.tl, sobe = ease(clamp(t / 3.4)); vez = Math.floor(t * 7) % 3; sem = 0;
    cor.fillStyle = P.ceu; cor.fillRect(0, 0, W, H); tin.clearRect(0, 0, W, H);
    // sol com raios entalhados
    tin.fillStyle = P.preto; tin.beginPath(); for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283 + t * .02, r0 = 250 + (i % 2) * 40, r1 = 1500, w = .012 + (i % 3) * .006; tin.moveTo(700 + Math.cos(a) * r0, 470 + Math.sin(a) * r0); tin.lineTo(700 + Math.cos(a - w) * r1, 470 + Math.sin(a - w) * r1); tin.lineTo(700 + Math.cos(a + w) * r1, 470 + Math.sin(a + w) * r1); } tin.fill();
    forma([...Array(12)].map((_, i) => [700 + Math.cos(i * .5236) * 205, 470 + Math.sin(i * .5236) * 205]), P.sol, { h: 110 });
    const mar = 900; forma(onda(mar, 20, .011, 1.1, t), P.mar, { h: 30, lw: 8 });
    // o barco pequeno: é ele que dá o tamanho do bicho
    const bx = 400 + Math.sin(t * .5) * 24, by = mar - 14 + Math.sin(t * 1.3) * 12, r = Math.sin(t * 1.3 + .6) * .07, B = p => p.map(([x, y]) => [bx + x * Math.cos(r) - y * Math.sin(r), by + x * Math.sin(r) + y * Math.cos(r)]);
    forma(B([[8, -34], [2, -250], [16, -252], [20, -34]]), P.barco, { lw: 4, h: 8 }); forma(B([[24, -246], [92, -170], [128 + Math.sin(t * 2) * 9, -76], [70, -60], [24, -64]]), P.pano, { h: 44, lw: 5 });
    forma(B([[-52, -34], [-58, -84], [-38, -104], [-20, -82], [-22, -34]]), P.sol, { h: 24, lw: 4 }); forma(B([[-60, -118], [-40, -142], [-18, -120], [-24, -98], [-50, -96]]), P.bicho, { liso: 8, lw: 4 });
    forma(B([[-150, -46], [-60, -30], [60, -30], [156, -52], [112, 28], [0, 44], [-108, 28]]), P.barco, { h: 46, lw: 6 });
    forma(onda(mar + 62, 24, .0085, -1.3, t), P.mar, { h: 44, lw: 8 });
    // goivadas no mar: curtas e juntas longe, largas e soltas perto
    for (let k = 0; k < 13; k++) { const u = k / 12, y = mar + 110 + u ** 1.5 * 800, l = 60 + u * 150; for (let x = -((k * 137 + t * (12 + u * 40)) % (l * 2.1)); x < W + 100; x += l * 2.1) { const j = Math.sin(x * .004 + t + k) * 12 * (1 + u); risco([[x, y + j], [x + l * .35, y + j - 9 - u * 14], [x + l * .7, y + j - 3], [x + l, y + j + 5 + u * 8]], 4 + u * 8); } }
    // o bicho sobe
    const X = 540, Y = 1920 - sobe * 470, ab = 1 + Math.sin(t * 1.6) * .02, M = p => p.map(([x, y]) => [X + x * ab, Y + y]);
    forma(M([[-480, 40], [-330, -190], [-20, -262], [300, -196], [470, 20], [420, 330], [160, 520], [-200, 520], [-440, 330]]), P.bicho, { h: 190, lw: 13, passo: 15 });
    for (let k = 0; k < 9; k++) risco(M([[-390 + k * 14, 232 + k * 30], [-150, 292 + k * 30], [160, 288 + k * 30], [390 - k * 16, 214 + k * 30]]), 6);
    risco(M([[-430, 170], [-200, 252], [40, 268], [260, 238], [440, 140]]), 17);
    for (const l of [-1, 1]) { const pisca = clamp(Math.abs(((t + .6) % 2.7) - .12) * 9, .08, 1); forma(M([...Array(10)].map((_, i) => [l * 262 + Math.cos(i * .6283) * 76, 10 + Math.sin(i * .6283) * 70 * pisca])), P.pano, { h: 20, lw: 9 }); if (pisca > .4) { forma(M([...Array(8)].map((_, i) => [l * 252 - 10 + Math.cos(i * .7854) * 34, -14 + Math.sin(i * .7854) * 38])), P.preto, { liso: 1, lw: 3 }); } risco(M([[l * 350, -76], [l * 262, -112], [l * 170, -74]]), 11); }
    forma(onda(1700 - sobe * 40, 40, .0062, 1.7, t), P.fundo, { h: 90, lw: 12, passo: 14 });
    // impressão: papel, cor fora de registro, preto, falha
    for (const q of [cor, tin]) { q.globalCompositeOperation = 'destination-out'; q.globalAlpha = q === cor ? .55 : .9; q.drawImage(falha, q === cor ? 11 : 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; }
    g.globalCompositeOperation = 'source-over'; g.fillStyle = P.papel; g.fillRect(0, 0, W, H); g.drawImage(cor.canvas, 0, -5, W + 9, H + 10); g.drawImage(tin.canvas, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(papel, 0, 0); g.globalCompositeOperation = 'source-over';
  };
}
```
