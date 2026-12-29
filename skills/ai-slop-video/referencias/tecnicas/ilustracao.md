# Ilustração animada em 2D

Vetor liso é o visual padrão de máquina. O que dá mão de artista: textura dentro da forma, sombra desenhada por regra (não degradê genérico), linha que engrossa e some, poucas cores com um acento, e formas com exagero.

- Trabalhe em `palco.tela` (Canvas). Pinte texturas uma vez com `palco.pintar` e use como `createPattern` ou carimbo.
- Regra de três valores: claro, médio, escuro. Desfoque os olhos olhando a folha: se não dá para ler a silhueta, os valores estão perto demais.
- Granulado só na sombra: `g.globalCompositeOperation = 'multiply'` com pontilhado recortado pela forma.
- Personagem em 2D: monte por partes com pivô (ombro, cotovelo, quadril), desenhe de trás para a frente, e atrase cabelo, orelha e roupa alguns quadros em relação ao corpo.
- Variações: hachura de gravura, contorno trêmulo de caderno (2 ou 3 versões da linha trocando a 8 por segundo), risografia (2 tintas em `multiply` com 4 px fora de registro), guache (borda irregular, sem contorno).

```js
// receita: ilustração com granulado e atuação
async (raiz, palco) => {
  const g = palco.tela(raiz, { opaca: true }), { W, H, clamp, ease, lerp } = palco;
  const C = { ceu: '#f3d9b1', longe: '#e3a57e', meio: '#c2694f', perto: '#5b2f3f', noite: '#2c1c33', luz: '#fff1cf', acento: '#1f7a78' };
  const grao = palco.pintar(512, 512, (q, w, h) => { const r = palco.acaso(8); q.fillStyle = '#000'; for (let i = 0; i < 26000; i++) { q.globalAlpha = .15 + r() * .5; q.fillRect(r() * w, r() * h, 1.6, 1.6); } });
  const pg = g.createPattern(grao, 'repeat');
  const forma = (pts, cor, sombra) => { // sombra: função que desenha a região escura; o granulado fica só nela
    g.save(); g.beginPath(); pts(g); g.fillStyle = cor; g.fill(); if (sombra) { g.clip(); g.globalCompositeOperation = 'multiply'; g.beginPath(); sombra(g); g.save(); g.clip(); g.fillStyle = '#7a4a6433'; g.fillRect(-2000, -2000, 5000, 5000); g.fillStyle = pg; g.globalAlpha = .55; g.fillRect(-2000, -2000, 5000, 5000); g.restore(); } g.restore(); };
  const morro = (y, a, f, s) => q => { q.moveTo(-50, H + 50); for (let x = -50; x <= W + 50; x += 20) q.lineTo(x, y + palco.ruido(x * f, s) * a); q.lineTo(W + 50, H + 50); };
  const membro = (x, y, a1, l1, a2, l2, w1, w2, cor) => { const x1 = x + Math.sin(a1) * l1, y1 = y + Math.cos(a1) * l1, x2 = x1 + Math.sin(a2) * l2, y2 = y1 + Math.cos(a2) * l2; g.strokeStyle = cor; g.lineCap = g.lineJoin = 'round'; g.lineWidth = w1; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke(); g.lineWidth = w2; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); return [x2, y2, a2]; };
  return c => {
    g.limpar(); g.fillStyle = C.ceu; g.fillRect(0, 0, W, H);
    const t = c.tl, v = t * 260;
    forma(q => q.arc(720, 560, 230, 0, 7), C.luz);
    for (let i = 0; i < 4; i++) forma(q => { const x = ((i * 390 - v * .05) % 1500 + 1500) % 1500 - 200, y = 380 + i * 95; q.ellipse(x, y, 170, 26, 0, 0, 7); q.ellipse(x + 90, y - 22, 90, 24, 0, 0, 7); }, '#fbe9cc');
    g.save(); g.translate(-(v * .12) % 700, 0); for (let k = 0; k < 3; k++) { g.save(); g.translate(k * 700, 0); forma(q => { q.moveTo(-20, H); q.lineTo(-20, 1060); q.lineTo(0, 1060); q.lineTo(190, 760); q.lineTo(330, 960); q.lineTo(470, 820); q.lineTo(700, 1060); q.lineTo(700, H); }, C.longe, q => { q.moveTo(190, 760); q.lineTo(330, 960); q.lineTo(330, H); q.lineTo(230, H); q.moveTo(470, 820); q.lineTo(700, 1060); q.lineTo(700, H); q.lineTo(520, H); }); g.restore(); } g.restore();
    g.save(); g.translate(0, 0); forma(q => { q.moveTo(-50, H + 50); for (let x = -50; x <= W + 50; x += 20) q.lineTo(x, 1180 + palco.ruido((x + v * .4) * .0028, 3) * 190); q.lineTo(W + 50, H + 50); }, C.meio, q => q.rect(-50, 1330, W + 100, 900)); g.restore();
    for (let i = 0; i < 6; i++) { const x = ((i * 260 - v * .7) % 1560 + 1560) % 1560 - 240, h = 300 + (i * 97 % 140); forma(q => { q.moveTo(x - 9, 1560); q.lineTo(x + 9, 1560); q.lineTo(x + 4, 1560 - h); q.lineTo(x - 4, 1560 - h); q.ellipse(x, 1560 - h, 62, 150, 0, 0, 7); }, C.perto, q => q.ellipse(x + 38, 1560 - h, 50, 150, 0, 0, 7)); }
    forma(q => { q.moveTo(-50, H + 50); for (let x = -50; x <= W + 50; x += 20) q.lineTo(x, 1530 + palco.ruido((x + v) * .003, 9) * 40); q.lineTo(W + 50, H + 50); }, C.noite);
    // corredora: contato, passagem, impulso; o cachecol chega atrasado
    const f = t * 2.1 * Math.PI * 2, X = 480, Y = 1220 + Math.abs(Math.cos(f)) * -46, inc = .3, s = Math.sin(f), pele = '#8a4b35', ca = '#33233f';
    const perna = (k, cor) => { const a = Math.sin(f + k) * 1.05 + .1, j = a - .25 - Math.max(0, Math.cos(f + k)) * 1.5, p = membro(X - 30, Y + 60, a, 160, j, 165, 62, 46, cor); g.save(); g.translate(p[0], p[1]); g.rotate(-p[2]); g.fillStyle = C.acento; g.beginPath(); g.ellipse(26, 4, 48, 22, 0, 0, 7); g.fill(); g.restore(); };
    const braco = (k, cor) => { const a = Math.sin(f + k) * 1.1 + .15; const m = membro(X + 34, Y - 140, a, 112, a + 1.5, 105, 44, 34, cor); g.fillStyle = pele; g.beginPath(); g.arc(m[0], m[1], 23, 0, 7); g.fill(); };
    perna(0, '#241830'); braco(Math.PI, '#a8433a');
    g.save(); g.translate(X, Y); g.rotate(inc * .6); forma(q => { q.moveTo(-74, 90); q.quadraticCurveTo(-92, -60, -30, -190); q.quadraticCurveTo(30, -220, 74, -170); q.quadraticCurveTo(86, -20, 56, 96); q.closePath(); }, '#d9573f', q => q.rect(-120, -240, 92, 400)); g.restore();
    const cx = X + 78, cy = Y - 292 + Math.sin(f * 2 - .6) * 8;
    g.strokeStyle = C.acento; g.lineWidth = 44; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 9; i++) { const q = i / 8; g[i ? 'lineTo' : 'moveTo'](X + 40 - q * 300, Y - 190 + Math.sin(f * 1 - q * 4) * 44 * q - q * 40); } g.stroke();
    forma(q => q.ellipse(cx, cy, 92, 104, .12, 0, 7), pele, q => q.ellipse(cx - 70, cy + 36, 80, 120, 0, 0, 7));
    g.fillStyle = ca; g.beginPath(); g.ellipse(cx - 26, cy - 40, 96, 84, -.3, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx - 90, cy - 40); for (let i = 0; i < 6; i++) g.quadraticCurveTo(cx - 150 - i * 26, cy - 60 + Math.sin(f - i * .7) * 26, cx - 170 - i * 22, cy - 10 + Math.sin(f - i * .8) * 38 + i * 6); g.lineTo(cx - 60, cy + 46); g.fill();
    forma(q => q.ellipse(cx + 18, cy + 20, 70, 74, .1, 0, 7), pele);
    g.fillStyle = C.noite; g.beginPath(); g.ellipse(cx + 44, cy + 2, 9, 14, 0, 0, 7); g.fill(); g.strokeStyle = C.noite; g.lineWidth = 7; g.beginPath(); g.moveTo(cx + 24, cy - 26); g.lineTo(cx + 60, cy - 32); g.stroke(); g.beginPath(); g.arc(cx + 48, cy + 34, 20, .1, 1.7); g.stroke();
    perna(Math.PI, ca); braco(0, '#d9573f');
    g.globalAlpha = .5; g.fillStyle = C.longe; for (let i = 0; i < 7; i++) { const u = (t * 2.1 + i * .143) % 1; g.globalAlpha = .5 * (1 - u); g.beginPath(); g.arc(X - 60 - u * 260 - i * 9, 1548 - u * 60, 12 + u * 40, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = .1; g.fillStyle = pg; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  };
}
```
