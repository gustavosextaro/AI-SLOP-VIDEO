# Cidade, casas e interiores

Um lugar convence quando conta quem mora ali. Para cada cenário, escolha 5 detalhes que são da história (varal, placa torta, tijolo faltando, gato na janela, rachadura) e repita o lugar em horas e ângulos diferentes em vez de criar vinte lugares rasos.

- Quina arredondada (`T.caixa`), textura em escala real (`uv` em `T.fundir`) e nenhuma casa idêntica: mude altura, giro de 2 a 6 graus, cor do reboco e telhado.
- Janela acesa é uma peça emissiva separada: de dia fica escura, à noite vira o desenho da cidade.
- Troque o vocabulário pelo da história: palafita, iglu, sobrado com azulejo, prédio torto, casa de cogumelo. O código abaixo é a estrutura, não o estilo.
- Custo: `T.repetir` desenha 200 casas pelo preço de 5. Interior custa mais que rua por causa das luzes: no máximo 2 com sombra.

```js
// comum
/* uma casa: paredes e telhado têm materiais diferentes, por isso saem em geometrias separadas */
function casa(T, { l = 2, f = 2.2, andares = 2, parede = '#efe0c2', viga = '#5a3a26', telha = '#b8502f', porta = '#7a3a28', semente = 1, enxaimel = true }, r) {
  const h = andares * 1.15, P = [], V = [], J = [], Te = [], cx = (w, hh, d, cor, pos, giro) => [T.caixa(w, hh, d, .03), cor, pos, giro];
  P.push(cx(l, h, f, parede, [0, h / 2, 0]), cx(l * 1.06, .22, f * 1.06, '#8d8579', [0, .11, 0]));
  const tri = new THREE.Shape([[-l / 2, 0], [l / 2, 0], [0, l * .62]].map(p => new THREE.Vector2(...p)));
  P.push([new THREE.ExtrudeGeometry(tri, { depth: f - .06, bevelEnabled: false }), parede, [0, h, -f / 2 + .03]]);
  if (enxaimel) for (const z of [f / 2 + .015, -f / 2 - .015]) {
    for (let a = 0; a <= andares; a++) V.push(cx(l + .06, .1, .06, viga, [0, .22 + a * (h - .2) / andares, z]));
    for (const x of [-l / 2, -l / 6, l / 6, l / 2]) V.push(cx(.1, h, .06, viga, [x, h / 2, z]));
    for (let a = 0; a < andares; a++) V.push(cx(.08, 1.15, .05, viga, [(a % 2 ? 1 : -1) * l / 3, .65 + a * 1.1, z], [0, 0, (a % 2 ? 1 : -1) * 28]));
  }
  const ag = Math.atan(.62 * 2) * 180 / Math.PI, comp = Math.hypot(l / 2, l * .62) + .28;
  for (const s of [-1, 1]) Te.push([T.caixa(comp, .13, f + .44, .04), telha, [s * (l / 4 + .07), h + l * .31 + .03, 0], [0, 0, -s * ag]]);
  Te.push([T.caixa(.2, .16, f + .5, .06), telha, [0, h + l * .62 + .1, 0]]);
  P.push(cx(.3, .9, .3, '#8a6a5c', [l * .27, h + l * .5, -f * .2]));
  for (let a = 0; a < andares; a++) for (const x of [-l / 3, l / 3]) {
    if (!a && x > 0) { V.push(cx(.5, .95, .08, porta, [x, .5, f / 2 + .02]), cx(.64, .08, .14, viga, [x, 1.02, f / 2 + .03])); continue; }
    const y = .78 + a * 1.12;
    J.push([new THREE.PlaneGeometry(.4, .5), null, [x, y, f / 2 + .035]], [new THREE.PlaneGeometry(.4, .5), null, [-x, y, -f / 2 - .035], [0, 180, 0]]);
    V.push(cx(.5, .06, .1, viga, [x, y - .28, f / 2 + .04]), cx(.5, .06, .08, viga, [x, y + .28, f / 2 + .04]), cx(.04, .5, .05, viga, [x, y, f / 2 + .05]), cx(.4, .03, .05, viga, [x, y, f / 2 + .05]));
    if (r() > .45) { V.push(cx(.46, .13, .16, '#6b4630', [x, y - .33, f / 2 + .13])); for (let k = 0; k < 6; k++) V.push([new THREE.SphereGeometry(.05, 6, 5), ['#e0483e', '#f2b134', '#e87aa4'][k % 3], [x - .18 + k * .072, y - .24, f / 2 + .14 + (k % 2) * .03]]); }
  }
  return { parede: T.fundir(P, { uv: 2.4 }), viga: T.fundir(V, { uv: 1.2 }), telha: T.fundir(Te, { uv: 1.6 }), janela: T.fundir(J) };
}
/* bairro inteiro: 5 modelos repetidos com giro, tamanho e cor diferentes. lugares = [{ x, z, giro }] */
function bairro(T, palco, lugares, { noite = 0 } = {}) {
  const r = palco.acaso(11), mats = { parede: T.material('reboco', {}), viga: T.material('madeira', { repete: 1 }), telha: T.material('telha', {}), janela: new THREE.MeshStandardMaterial({ color: '#2a3442', roughness: .15, emissive: '#ffb45a', emissiveIntensity: noite * 2.4 }) };
  const cores = [['#efe0c2', '#b8502f'], ['#e6c9a8', '#8e3f2c'], ['#d8dfd6', '#a3482e'], ['#f0d6b0', '#c4683a'], ['#e9e4da', '#5b6f86']], grupos = cores.map(() => []);
  lugares.forEach((p, i) => grupos[i % 5].push({ tam: [1, .85 + r() * .4, 1], giro: 0, ...p }));
  cores.forEach(([parede, telha], i) => { if (!grupos[i].length) return; const g = casa(T, { l: 1.8 + (i % 3) * .35, andares: 1 + (i + 1) % 3, parede, telha, semente: i, enxaimel: i !== 2 }, r); for (const k of Object.keys(g)) T.repetir(g[k], mats[k], grupos[i]); });
  return mats;
}
```

```js
// receita: rua e cidade do alto
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 38, longe: 260, foto: { oclusao: { forca: .9, raio: .8 } } });
  const ceu = T.ceu({ hora: 'dia', direcao: 60, area: 24, centro: [0, 0, -12], nevoa: [30, 130], suave: 2, nuvens: .45 });
  T.malha(new THREE.CircleGeometry(200, 48), T.material('grama', { cor: '#86a04f', repete: 80 })).rotation.x = -Math.PI / 2;
  const rua = T.malha(new THREE.PlaneGeometry(3.4, 90), T.material('calcada', { cor: '#b5aa9a', repete: [2, 50] })); rua.rotation.x = -Math.PI / 2; rua.position.y = .015;
  const L = [];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 15; i++) for (const s of [-1, 1]) L.push({ x: s * (2.9 + f * 4.6), z: 4 - i * 3 + f * .4, giro: -s * 90 + ((i * 37 + f * 11) % 9 - 4) });
  const mats = bairro(T, palco, L), r = palco.acaso(5);
  const copa = T.fundir([[new THREE.CylinderGeometry(.09, .13, .9, 8), '#6b4a30', [0, .45, 0]], ...[...Array(9)].map((_, i) => [new THREE.IcosahedronGeometry(.42 + r() * .2, 2), ['#4f7f35', '#6b9a3e', '#5b8c38'][i % 3], [(r() - .5) * .8, 1.15 + r() * .7, (r() - .5) * .8]])]);
  T.repetir(copa, new THREE.MeshStandardMaterial({ roughness: 1 }), [...Array(60)].map((_, i) => ({ x: (i % 2 ? 1 : -1) * (5.2 + Math.floor(r() * 5) * 4.6), z: 4 - r() * 44, tam: .8 + r() * .7, giro: r() * 360 })));
  const gente = T.multidao({ n: 90, altura: .85, lugar: (i, r) => ({ x: (r() - .5) * 2.8, z: 3 - r() * 36, giro: r() * 360 }) });
  return c => {
    ceu.quadro(c.t); gente.quadro(c.tl, (i, t, p) => ({ z: p.z + Math.cos(p.giro * Math.PI / 180) * t * .3, x: p.x + Math.sin(p.giro * Math.PI / 180) * t * .1, y: Math.abs(Math.sin(t * 5 + p.fase)) * .03 }));
    const u = palco.ease(palco.clamp(c.tl / 3.4)); // sobe da rua para o telhado: uma ideia por plano
    T.olhar([.4 + u * 5, 1.1 + u * 15, 7 + u * 5], [0, 1.6 - u * 1.4, -4 - u * 6]);
    T.render(c);
  };
}
```

```js
// receita: quarto à noite
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 40, foto: { exposicao: 1.25, brilho: { forca: .35, raio: .6, limiar: 1 }, foco: { alvo: [.1, 1.1, .3], abertura: .7, maximo: 16 }, vinheta: .45 } });
  T.estudio({ fundo: ['#2c3a5c', '#28304a', '#1c1a22'], forca: .9 });
  const mad = T.material('madeira', { cor: '#8a5a38' }), pec = [], cx = (w, h, d, cor, pos, giro) => pec.push([T.caixa(w, h, d, .03), cor, pos, giro]);
  const piso = T.malha(T.uvMundo(new THREE.BoxGeometry(6, .1, 6), 1.6), T.material('madeira', { cor: '#7b4f33' })); piso.position.y = -.05;
  const par = T.material('reboco', { cor: '#c9b8a0' }), buraco = new THREE.Shape([[-3, 0], [3, 0], [3, 3], [-3, 3]].map(p => new THREE.Vector2(...p))); buraco.holes.push(new THREE.Path([[-.9, 1.05], [.5, 1.05], [.5, 2.2], [-.9, 2.2]].map(p => new THREE.Vector2(...p))));
  T.malha(T.uvMundo(new THREE.ExtrudeGeometry(buraco, { depth: .18, bevelEnabled: false }), 2), par).position.set(0, 0, -1.6);
  for (const s of [-1, 1]) T.malha(T.uvMundo(new THREE.BoxGeometry(.1, 3, 6), 2), par).position.set(s * 1.9, 1.5, .5);
  for (const x of [-.95, -.2, .55]) cx(.07, 1.25, .1, '#e9dfcf', [x, 1.62, -1.45]); for (const y of [1.02, 1.62, 2.23]) cx(1.57, .07, .12, '#e9dfcf', [-.2, y, -1.45]);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) cx(.1, 1.5, .1, i % 2 ? '#a83a36' : '#8e2c2c', [-.2 + s * (.86 + i * .075), 1.6, -1.32 + (i % 2) * .05]);
  cx(1.35, .34, 2.1, '#6e4630', [.95, .22, .1]); cx(1.28, .2, 2, '#f0eadf', [.95, .46, .1]); cx(1.34, .16, 1.35, '#3e6a8c', [.95, .56, .45]); cx(.9, .2, .42, '#fff', [.95, .64, -.62], [12, 0, 0]);
  cx(.8, .06, .5, '#8a5a38', [-1.35, .74, -1.05]); for (const [x, z] of [[-1.7, -1.25], [-1, -1.25], [-1.7, -.85], [-1, -.85]]) cx(.06, .72, .06, '#6e4630', [x, .36, z]);
  for (let i = 0; i < 9; i++) cx(.055, .24 + (i * 7 % 5) * .022, .17, ['#c2452d', '#2f6f73', '#e0a530', '#5b4a86', '#d8d0c0'][i % 5], [-1.66 + i * .062, .9, -1.1], [0, 0, i === 8 ? -12 : 0]);
  T.malha(T.fundir(pec, { uv: 1 }), T.material('madeira', { contraste: .25, relevo: .5 }));
  const tap = T.malha(T.uvMundo(new THREE.CylinderGeometry(1, 1, .03, 48), .7), T.material('tecido', { cor: '#c7793a' })); tap.position.set(-.5, .02, .7);
  const cupula = T.malha(new THREE.CylinderGeometry(.11, .17, .2, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb050', emissiveIntensity: 2.6, side: THREE.DoubleSide })); cupula.position.set(-1.12, 1.03, -.98); cupula.castShadow = false;
  const abajur = new THREE.PointLight('#ffa85a', 5.5, 7, 1.6); abajur.position.set(-1.05, 1.12, -.8); abajur.castShadow = true; abajur.shadow.mapSize.set(1024, 1024); abajur.shadow.bias = -.004; abajur.shadow.radius = 6; T.cena.add(abajur);
  T.luz({ pos: [-3, 4, -6], para: [.2, 0, .5], cor: '#88aaff', forca: 4.5, area: 4 });
  const ceu = await palco.tela(document.createElement('div'), { w: 512, h: 512 }), g = ceu; const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0a1638'); gr.addColorStop(1, '#31508a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); const r = palco.acaso(3); g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = .3 + r() * .7; g.beginPath(); g.arc(r() * 512, r() * 400, r() * 2, 0, 7); g.fill(); } g.globalAlpha = 1; g.fillStyle = '#fdf3d0'; g.beginPath(); g.arc(262, 262, 34, 0, 7); g.fill();
  const fora = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshBasicMaterial({ map: T.textura(g.canvas) })); fora.position.set(-.2, 2, -4); T.cena.add(fora);
  const b = T.boneco({ corpo: 'gota', cor: '#e8b23a', cabelo: 'coque', corCabelo: '#4a2c1e', altura: 1.05, semente: 6 }); b.grupo.position.set(.12, .56, .3); b.grupo.rotation.y = -.62;
  const po = [...Array(40)].map((_, i) => ({ x: r() * 3 - 1.5, y: r() * 2.2, z: r() * 2 - 1, f: r() * 9 })), pos = new THREE.InstancedMesh(new THREE.SphereGeometry(.006, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffdfae' }), 40), m4 = new THREE.Matrix4(); T.cena.add(pos);
  return c => {
    b.quadro(c.tl, { pose: 'senta', para: { ...{ bE: [30, 6, 30], bD: [30, 6, 30], pE: [86, 6, 86], pD: [86, 6, 86], y: -.2 }, cabeca: [-8, 0, -30] }, u: c.ate(1, 1.8), rosto: 'triste', rostoPara: 'susto', uRosto: c.ate(1.4, 1.7), olhar: [-.5 * c.ate(1, 1.5), .4] });
    po.forEach((p, i) => pos.setMatrixAt(i, m4.makeTranslation(p.x + Math.sin(c.t * .3 + p.f) * .1, (p.y + c.t * .03) % 2.2, p.z))); pos.instanceMatrix.needsUpdate = true;
    abajur.intensity = 5.5 * (1 + palco.ruido(c.t * 3) * .1);
    T.olhar([-1.05 + c.p * .3, 1.35, 4.5 - c.p * .5], [-.12, 1.12, -.2]);
    T.render(c);
  };
}
```
