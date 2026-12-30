# Transformações: a imagem que muda em vez de cortar

Uma coisa vira outra diante de quem assiste. Prende porque o olho quer ver onde aquilo vai parar. Vale para uma passagem ou para o vídeo inteiro, em qualquer visual.

- **Transformar tem de dizer algo:** a forma nova responde, contradiz ou é consequência da anterior. Só bonito cansa na segunda vez.
- **Algo fica igual** (cor, lugar, tamanho ou movimento). É o que prova que é a mesma coisa.
- **Pare para ser lida:** cada forma fica quieta de 0,5 a 1 s. O meio do caminho dura menos que as paradas.
- **Mostre o caminho todo.** Fusão de opacidade entre dois desenhos não é transformação.
- **Olhe o quadro do meio** (`cena:50%`) em tamanho cheio. É nele que a forma se cruza, fura ou vira borrão.

## Uma forma só que vira todas
Cada figura é uma lista de pontos. `mesmos` refaz todas com a mesma quantidade e o mesmo começo, para o contorno não se torcer. Detalhe de dentro (olho, nervura) entra só na parada.
```js
// receita: uma forma só que vira todas
async (raiz, palco) => {
  const g = palco.tela(raiz), N = 240, TAU = Math.PI * 2, { lerp, clamp, suave } = palco;
  const curva = P => { const r = []; P.forEach((b, i) => { const a = P.at(i - 1), c = P[(i + 1) % P.length], d = P[(i + 2) % P.length]; for (let k = 0; k < 24; k++) { const t = k / 24, f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); r.push([f(0), f(1)]); } }); return r; };
  const mesmos = P => { // N pontos à mesma distância, começando no mais alto e sempre no mesmo sentido
    let area = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; area += p[0] * q[1] - q[0] * p[1]; }); if (area < 0) P = [...P].reverse();
    const k = P.reduce((m, p, i) => (p[1] < P[m][1] ? i : m), 0), L = [...P.slice(k), ...P.slice(0, k), P[k]], S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    let j = 0; return [...Array(N)].map((_, i) => { const s = S.at(-1) * i / N; while (S[j + 1] < s) j++; const u = (s - S[j]) / (S[j + 1] - S[j] || 1); return [lerp(L[j][0], L[j + 1][0], u), lerp(L[j][1], L[j + 1][1], u)]; });
  };
  const F = [ // pontos em volta de 0,0 · cor · detalhe de dentro
    { p: curva([[0, -330], [90, -160], [205, 60], [150, 250], [0, 320], [-150, 250], [-205, 60], [-90, -160]]), cor: '#2f7f9e', d: () => { g.beginPath(); g.arc(-10, 90, 130, 2, 3.2); g.stroke(); } },
    { p: curva([[0, -390], [130, -210], [190, 20], [120, 230], [14, 330], [14, 430], [-14, 430], [-14, 330], [-120, 230], [-190, 20], [-130, -210]]), cor: '#4f8f4a', d: () => { g.beginPath(); g.moveTo(0, -270); g.lineTo(0, 330); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { g.moveTo(0, -100 + i * 100); g.lineTo(s * 95, -165 + i * 100); } g.stroke(); } },
    { p: curva([[-400, -10], [-250, -130], [-30, -165], [170, -90], [270, -25], [400, -170], [375, 0], [400, 170], [270, 25], [170, 95], [-30, 160], [-250, 110]]), cor: '#d9683c', d: () => { g.beginPath(); g.arc(-265, -30, 20, 0, TAU); g.fill(); g.beginPath(); g.arc(-300, 0, 155, -0.75, 0.75); g.stroke(); } },
    { p: curva([[-300, -60], [-395, -5], [-290, 25], [-170, 130], [60, 165], [210, 90], [420, 75], [280, 5], [205, -30], [250, -330], [60, -190], [-40, -60], [-150, -110], [-230, -125]]), cor: '#e0a63a', d: () => { g.beginPath(); g.arc(-245, -60, 17, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-20, -20); g.quadraticCurveTo(110, 60, 200, -30); g.stroke(); } },
  ].map(f => ({ ...f, p: mesmos(f.p) }));
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  return c => {
    const e = c.p * F.length, i = Math.min(F.length - 1, Math.floor(e)), u = i < F.length - 1 ? suave(clamp((e - i - 0.55) / 0.45)) : 0, A = F[i], B = F[Math.min(i + 1, F.length - 1)], m = Math.sin(u * Math.PI);
    g.limpar(); g.fillStyle = '#f4ead7'; g.fillRect(0, 0, 1080, 1920);
    g.save(); g.translate(540, 900 + Math.sin(c.t * 2) * 12); g.rotate(m * 0.35); g.scale(1 - m * 0.18, 1 + m * 0.1);
    g.beginPath(); A.p.forEach((p, k) => { const q = B.p[k]; g.lineTo(lerp(p[0], q[0], u), lerp(p[1], q[1], u)); }); g.closePath();
    const a = rgb(A.cor), b = rgb(B.cor); g.fillStyle = `rgb(${a.map((v, k) => Math.round(lerp(v, b[k], u)))})`; g.fill(); g.lineWidth = 16; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#20302f'; g.stroke();
    const par = 1 - clamp(m * 6); if (par > 0) { g.globalAlpha = par; g.lineWidth = 10; g.fillStyle = '#20302f'; (u < 0.5 ? A : B).d(); }
    g.restore(); g.fillStyle = '#20302f22'; g.beginPath(); g.ellipse(540, 1430, 260 - m * 70, 22, 0, 0, TAU); g.fill();
  };
}
```

## O plano que se dobra e vira lugar
Começa como desenho chapado visto de cima; as paredes giram em dobradiças e a câmera desce junto. A lente vai de longa (chapa tudo) para aberta (dá lugar). Dobre uma parede de cada vez e deixe a última cair com peso.
```js
// receita: planta que se dobra e vira sala
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 8, longe: 300, foto: { saturacao: 1.08, oclusao: { forca: 1, raio: .5 } } }), { lerp, suave, clamp } = palco;
  T.cena.background = new THREE.Color('#1f4e79'); T.estudio({ fundo: ['#ffffff', '#e4edf4', '#8fa9bd'], forca: .75 }); T.luz({ pos: [5, 8, 6], para: [0, 0, 0], forca: 2.6, area: 6 });
  const papel = (w, h, fn) => { const t = new THREE.CanvasTexture(palco.pintar(w * 200, h * 200, g => { g.fillStyle = '#2a5f8f'; g.fillRect(0, 0, w * 200, h * 200); g.strokeStyle = '#ffffff30'; g.lineWidth = 2; for (let i = 0; i < w * 200; i += 50) g.strokeRect(i, -5, 50, h * 200 + 10); for (let i = 0; i < h * 200; i += 50) g.strokeRect(-5, i, w * 200 + 10, 50); g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeRect(5, 5, w * 200 - 10, h * 200 - 10); fn(g); })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: .9, side: THREE.DoubleSide }); };
  const LG = 4, PR = 4, AL = 2.6, chao = T.malha(new THREE.PlaneGeometry(LG, PR), papel(LG, PR, g => { g.strokeRect(260, 330, 300, 170); g.beginPath(); g.arc(640, 610, 60, 0, 7); g.stroke(); })); chao.rotation.x = -Math.PI / 2;
  // cada parede é um grupo com a dobradiça na borda do chão; deitada, ela continua o desenho
  const parede = (larg, x, z, giro, fn) => { const eixo = new THREE.Group(), dob = new THREE.Group(); eixo.position.set(x, 0, z); eixo.rotation.y = giro; const m = T.malha(new THREE.PlaneGeometry(larg, AL), papel(larg, AL, fn), dob); m.position.y = AL / 2; eixo.add(dob); T.cena.add(eixo); return dob; };
  const P = [
    parede(LG, 0, -PR / 2, 0, g => { g.strokeRect(250, 110, 300, 210); g.beginPath(); g.moveTo(400, 110); g.lineTo(400, 320); g.moveTo(250, 215); g.lineTo(550, 215); g.stroke(); }),
    parede(PR, -LG / 2, 0, Math.PI / 2, g => { g.strokeRect(480, 130, 190, 385); g.beginPath(); g.arc(640, 330, 11, 0, 7); g.stroke(); }),
    parede(PR, LG / 2, 0, -Math.PI / 2, g => { for (let i = 0; i < 3; i++) { g.strokeRect(180, 110 + i * 110, 440, 24); for (let k = 0; k < 7; k++) g.strokeRect(200 + k * 56, 50 + i * 110 + (k % 3) * 9, 40, 60 - (k % 3) * 9); } }),
  ];
  // os móveis sobem do risco do chão
  const mad = T.material('madeira', { cor: '#c98b52' }), mesa = new THREE.Group(); T.malha(T.caixa(1.5, .08, .85, .02), mad, mesa).position.y = .8; for (const [a, b] of [[-.65, -.33], [.65, -.33], [-.65, .33], [.65, .33]]) T.malha(T.caixa(.07, .8, .07, .02), mad, mesa).position.set(a, .4, b); mesa.position.set(.05, 0, .08); T.cena.add(mesa);
  const banco = new THREE.Group(); T.malha(new THREE.CylinderGeometry(.3, .3, .07, 40), T.material('massinha', { cor: '#e2543f' }), banco).position.y = .5; T.malha(new THREE.CylinderGeometry(.05, .05, .5, 16), mad, banco).position.y = .25; banco.position.set(1.2, 0, 1.05); T.cena.add(banco);
  const queda = u => (u >= 1 ? 0 : (1 - suave(clamp(u / .8))) + Math.sin(clamp((u - .8) / .2) * Math.PI) * -.04);
  return c => {
    P.forEach((d, i) => { d.rotation.x = -Math.PI / 2 * queda(clamp((c.p - .18 - i * .11) / .24)); });
    for (const [o, a] of [[mesa, .56], [banco, .64]]) { const u = palco.passa(clamp((c.p - a) / .14)); o.visible = u > .001; o.scale.set(1, Math.max(.001, u), 1); }
    const u = suave(clamp((c.p - .15) / .7)), an = lerp(Math.PI / 2 - .001, .42, u), alt = lerp(17.4, 8.6, u), lente = lerp(8, 40, u), dist = alt / 2 / Math.tan(lente * Math.PI / 360), gi = lerp(0, .3, u);
    T.camera.fov = lente; T.olhar([Math.sin(gi) * Math.cos(an) * dist, Math.sin(an) * dist + u, Math.cos(gi) * Math.cos(an) * dist], [0, u * .9, lerp(-.3, 0, u)]); T.render(c);
  };
}
```

## O objeto que abre e volta
Todas as peças andam no mesmo eixo, da ordem em que se montam. Uma metade da casca sai de lado, a outra fica como sombra do inteiro. Mostre fechado antes, para a pessoa saber o que abriu, e feche no fim. O funcionamento (aqui, a luz) atravessa as peças abertas.
```js
// receita: vista explodida que volta ao inteiro
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 24, longe: 80, foto: { contraste: 1.06, vinheta: .25, brilho: { forca: .5, raio: .6, limiar: 1 }, oclusao: { forca: .8, raio: .3 } } }), { suave, clamp, lerp } = palco;
  T.cena.background = new THREE.Color('#e9dfcf'); T.estudio({ fundo: ['#ffffff', '#e8dccb', '#a8937c'], luzes: [{ pos: [-5, 4, 4], tam: [3, 4], forca: 5 }, { pos: [5, 1, 3], tam: [2, 3], forca: 3, cor: '#ffd9b0' }], forca: .9 }); T.luz({ pos: [-4, 7, 6], para: [0, 0, 0], forca: 2, area: 5 });
  const M = (cor, metal = 0, rug = .45) => new THREE.MeshStandardMaterial({ color: cor, metalness: metal, roughness: rug, side: THREE.DoubleSide }), aco = M('#c9ced3', 1, .25), latao = M('#d8a441', 1, .3), verm = M('#c8412f', 0, .4), preto = M('#26282b', 0, .6);
  const G = new THREE.Group(); T.cena.add(G); const pecas = [], peca = (y, abre, fn) => { const g = new THREE.Group(); fn(g); G.add(g); pecas.push({ g, y, abre }); return g; }, cil = (a, b, h, m, g, y = 0, o = false, de = 0, ang = Math.PI * 2) => { const k = T.malha(new THREE.CylinderGeometry(a, b, h, 64, 1, o, de, ang), m, g); k.position.y = y; return k; };
  const casca = lado => g => { cil(.5, .5, 2.6, verm, g, 0, true, lado * Math.PI, Math.PI); cil(.46, .46, 2.6, M('#7c2519', 0, .7), g, 0, true, lado * Math.PI, Math.PI); for (let i = 0; i < 6; i++) cil(.515, .515, .05, preto, g, -.9 + i * .16, true, lado * Math.PI, Math.PI); };
  const frente = peca(0, 0, casca(0)), tras = peca(0, 0, casca(1));
  peca(-1.42, -1.75, g => { cil(.5, .44, .24, preto, g); cil(.3, .3, .05, latao, g, .14); });
  peca(-1.12, -1.15, g => { const p = [...Array(160)].map((_, i) => new THREE.Vector3(Math.cos(i * .24) * lerp(.28, .15, i / 160), i * .0025 - .2, Math.sin(i * .24) * lerp(.28, .15, i / 160))); T.malha(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 400, .022, 8), aco, g); });
  for (const [y, a, cor] of [[-.42, -.55, '#2d5f8a'], [.5, .25, '#2d5f8a']]) peca(y, a, g => { cil(.36, .36, .8, M(cor, .1, .35), g); cil(.362, .362, .2, latao, g, .3); cil(.36, .36, .02, aco, g, -.41); cil(.12, .12, .07, aco, g, .43); });
  const lamp = M('#fff3cf', 0, .2); lamp.emissive = new THREE.Color('#ffcf6a'); peca(1.2, .95, g => { cil(.13, .13, .22, latao, g, -.08); T.malha(new THREE.SphereGeometry(.13, 32, 24), lamp, g).position.y = .12; });
  peca(1.5, 1.2, g => { T.malha(new THREE.LatheGeometry([...Array(24)].map((_, i) => new THREE.Vector2(.14 + .5 * Math.sqrt(i / 23), -.22 + .5 * i / 23)), 64), aco, g); });
  peca(1.66, 2.0, g => { cil(.7, .5, .5, verm, g, -.27, true); cil(.66, .46, .5, M('#7c2519', 0, .7), g, -.27, true); const r = T.malha(new THREE.TorusGeometry(.69, .07, 20, 80), preto, g); r.rotation.x = Math.PI / 2; const v = cil(.66, .66, .03, new THREE.MeshStandardMaterial({ color: '#dff1f5', roughness: .3, transparent: true, opacity: .28 }), g); v.castShadow = false; });
  return c => {
    const abre = i => suave(clamp((c.p - .14 - i * .012) / .26)) - suave(clamp((c.p - .7 - (8 - i) * .01) / .2));
    pecas.forEach((p, i) => { p.g.position.y = p.y + p.abre * abre(i) * .82; });
    const a = abre(0); frente.position.set(1.05 * a, 0, .3 * a); frente.rotation.y = .5 * a; tras.position.set(-1.05 * a, 0, -.3 * a); tras.rotation.y = -.5 * a;
    const acende = clamp((c.p - .48) / .05) * (c.p > .48 ? 1 : 0); lamp.emissiveIntensity = acende * 7;
    G.rotation.set(.12, -.5 + c.p * 1.6, -.16); T.olhar([0, .7, lerp(11.5, 17.5, a)], [0, .15, 0]); T.render(c);
  };
}
```

## A técnica muda junto com a história
A mesma cena, no mesmo instante, em dois acabamentos. Uma mancha irregular cresce a partir de quem causou a mudança e passa a mostrar o segundo. Troque quando o mundo muda para o personagem, uma ou duas vezes no vídeo; toda hora vira demonstração de filtro.
```js
// receita: o acabamento muda em volta de quem mudou
async (raiz, palco) => {
  const { clamp, suave } = palco, paleta = { papel: '#f1e7d3', ceu: '#a9cbd0', luz: '#f6dfae', chao: '#7c9a5b', longe: '#86a7a3', casca: '#6d4a35', copa: '#cf7b3c', acento: '#b3403a', claro: '#f7ecd6', meio: '#c79a62', escuro: '#33272a' };
  const camada = async acabamento => { const el = palco.el(raiz, 'div', { style: 'position:absolute;inset:0' }), X = await palco.chapas({ acabamento, semente: 5, paleta }); X.em(el); return { el, X, eu: X.figura.ficha({ sem: 31, idade: 'adulta', roupa: { tipo: 'vestido', cor: 'acento' } }) }; };
  const A = await camada('agua-forte'), B = await camada('aquarela');
  const desenha = ({ X, eu }, c) => X.imprime(c.t, () => {
    const F = X.figura, bal = Math.sin(c.t * 2.2);
    X.pinta('ceu', 'luz', 0, 1180); X.forma(X.curva([[-80, 1060], [220, 930], [560, 1010], [880, 900], [1180, 1010], [1180, 1400], [-80, 1400]]), { cor: 'longe', h: .3 });
    X.forma(X.curva([[-80, 1280], [300, 1225], [760, 1250], [1180, 1210], [1180, 2000], [-80, 2000]]), { cor: 'chao', h: .35 });
    X.tom(X.elipse(850, 1400, 300, 34), .5);
    X.forma(X.curva([[650, 1420], [780, 1330], [810, 1040], [700, 820], [740, 790], [850, 930], [900, 700], [960, 700], [930, 960], [1060, 850], [1090, 890], [960, 1080], [950, 1320], [1090, 1420], [960, 1395], [860, 1425], [760, 1395]]), { cor: 'casca', h: .6 });
    for (const [x, y, a, n] of [[1010, 660, 210, 9], [660, 700, 190, 8], [850, 500, 270, 11], [760, 790, 130, 7]]) X.forma(X.curva([...Array(n * 2)].map((_, i) => { const w = i / n * Math.PI, k = i % 2 ? .84 : 1.04; return [x + bal * 7 + Math.cos(w) * a * k, y + Math.sin(w) * a * .66 * k]; })), { cor: 'copa', h: .4 });
    for (let i = 0; i < 9; i++) { const q = (c.t * .22 + i * .37) % 1; X.forma(X.elipse(560 + i * 57 + Math.sin(c.t * 2 + i) * 30, 820 + q * 620, 15, 8), { cor: 'copa', lw: 3, h: 0 }); }
    X.tom(X.elipse(400, 1560, 220, 34), .6); F.pessoa(eu, 380, 1560, { cara: { olho: [.6, -.5], sorriso: c.p > .4 ? .9 : -.1 } }, 1.9);
    X.forma(X.curva([[40, 2000], [120, 1760], [180, 2000]]), { cor: 'chao' }); X.forma(X.curva([[890, 2000], [980, 1720], [1050, 2000]]), { cor: 'chao' });
  });
  return c => {
    const u = suave(clamp((c.p - .3) / .5)), R = u * 1950, borda = [...Array(90)].map((_, i) => { const a = i / 90 * Math.PI * 2, r = R * (1 + .16 * palco.ruido(Math.cos(a) * 2, Math.sin(a) * 2, c.t * .4) + .05 * palco.ruido(Math.cos(a) * 9, Math.sin(a) * 9, 3)); return `${((380 + Math.cos(a) * r) / 10.8).toFixed(2)}% ${((1200 + Math.sin(a) * r) / 19.2).toFixed(2)}%`; });
    if (u < 1) desenha(A, c); if (u > 0) desenha(B, c);
    B.el.style.clipPath = `polygon(${borda.join(',')})`; B.el.style.visibility = u > 0 ? 'visible' : 'hidden';
  };
}
```

## Personagem 2D dentro de cenário 3D
O desenho é uma textura com transparência num plano de pé no chão. O que faz acreditar: pés na mesma altura do chão, sombra com a silhueta (`alphaTest`), luz da mesma direção, foco igual ao do cenário e algo do cenário passando na frente. Anime o desenho a 12 quadros por segundo; o cenário segue a 30. Gire o plano só no eixo vertical, para ficar de frente para a câmera.
```js
// receita: desenho que atua num cenário 3D
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 30, longe: 120, foto: { saturacao: 1.1, oclusao: { forca: .9, raio: .5 }, foco: { alvo: [0, 1, 0], abertura: .8 } } }), { clamp, suave, lerp } = palco;
  const ceu = T.ceu({ hora: 'dia', direcao: 35, area: 9, nevoa: [14, 60], nuvens: .4 }), r = palco.acaso(4);
  const agua = T.malha(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: '#4f8f8c', roughness: .18, metalness: .1 })); agua.rotation.x = -Math.PI / 2; agua.position.y = -.22;
  const tab = T.material('madeira', { cor: '#a9764a' }); for (let i = 0; i < 26; i++) { const t = T.malha(T.caixa(2.6, .1, .42, .02), tab); t.position.set((r() - .5) * .08, -.05, 4.5 - i * .46); t.rotation.y = (r() - .5) * .03; }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const p = T.malha(new THREE.CylinderGeometry(.1, .12, 1.5, 20), T.material('madeira', { cor: '#7d5434' })); p.position.set(s * 1.36, .1, 3.6 - i * 2.5); }
  T.repetir(new THREE.ConeGeometry(.022, 1.6, 4), new THREE.MeshStandardMaterial({ color: '#7a8f45', roughness: 1 }), [...Array(420)].map(() => { const s = r() < .5 ? -1 : 1; return { x: s * (2.3 + r() * 5), y: .4, z: 3.5 - r() * 18, giro: [r() * .3 - .15, 0, r() * .3 - .15], tam: .6 + r() * .7 }; }));
  const cv = document.createElement('canvas'); cv.width = 900; cv.height = 1200; const g = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tx, alphaTest: .5, roughness: 1, side: THREE.DoubleSide }), ave = T.malha(new THREE.PlaneGeometry(1.8, 2.4).translate(0, 1.2, 0), mat); ave.castShadow = true;
  const garca = (q, passo, bica, anda) => { // desenho simples de uma garça: pés na borda de baixo da textura
    const tinta = '#22303a', L = (P, w, cor = tinta) => { g.strokeStyle = cor; g.lineWidth = w; g.beginPath(); P.forEach(p => g.lineTo(...p)); g.stroke(); }; g.clearRect(0, 0, 900, 1200); g.lineCap = g.lineJoin = 'round';
    for (const s of [0, Math.PI]) { const a = Math.sin(passo + s), l = anda ? Math.max(0, Math.cos(passo + s)) * 70 : 0; L([[430, 700], [430 + a * 70 + l * .6, 930 - l], [430 + a * 120, 1180 - l], [500 + a * 120, 1188 - l]], 20); }
    const y = Math.sin(passo * 2) * 10, cx = 640 + bica * 110, cy = 250 + bica * 470 + y; g.lineWidth = 60; g.strokeStyle = tinta; const pes = () => { g.beginPath(); g.moveTo(560, 600 + y); g.bezierCurveTo(720, 480 + bica * 60, 500 + bica * 260, 380 + bica * 40, cx, cy); g.stroke(); }; pes(); g.lineWidth = 36; g.strokeStyle = '#f5f1e6'; pes();
    g.fillStyle = '#f5f1e6'; g.strokeStyle = tinta; g.lineWidth = 13; g.beginPath(); g.moveTo(600, 590 + y); g.bezierCurveTo(540, 470 + y, 330, 520 + y, 150, 730 + y); g.bezierCurveTo(330, 790 + y, 560, 770 + y, 600, 590 + y); g.fill(); g.stroke(); g.fillStyle = '#8fa6b5'; g.beginPath(); g.moveTo(520, 600 + y); g.bezierCurveTo(400, 560 + y, 270, 640 + y, 120, 760 + y); g.bezierCurveTo(330, 760 + y, 470, 730 + y, 520, 600 + y); g.fill(); g.stroke();
    g.save(); g.translate(cx, cy); g.rotate(bica * .9); g.fillStyle = '#e8a53a'; g.beginPath(); g.moveTo(30, -22); g.lineTo(215, 12); g.lineTo(30, 24); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#f5f1e6'; g.beginPath(); g.ellipse(0, 0, 62, 46, 0, 0, 7); g.fill(); g.stroke(); L([[-30, -30], [-150, -52]], 16); g.fillStyle = tinta; g.beginPath(); if (q % 40 < 2) g.rect(8, -10, 26, 5); else g.arc(20, -8, 10, 0, 7); g.fill(); g.restore(); tx.needsUpdate = true;
  };
  return c => {
    ceu.quadro(c.t); const q = Math.floor(c.tl * 12 + 1e-4), t12 = q / 12, anda = clamp(t12 / (c.dura * .62)), para = anda >= 1, x = lerp(-.7, .02, anda), z = lerp(-4.2, .6, anda), bica = para ? Math.sin(clamp((t12 - c.dura * .68) / (c.dura * .26)) * Math.PI) : 0;
    garca(q, para ? .35 : t12 * 6.5, bica, !para); ave.position.set(x, .01, z); const cam = [lerp(1.7, 1.2, suave(c.p)), 1.15, lerp(7.2, 6.4, suave(c.p))]; ave.rotation.y = Math.atan2(cam[0] - x, cam[2] - z);
    T.foto.foco.alvo = [x, 1, z]; T.olhar(cam, [x * .5, 1.05, z * .4]); T.render(c);
  };
}
```
