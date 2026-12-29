# Multidão e escala

O tamanho só existe por comparação. Para algo parecer colossal: gente minúscula no mesmo quadro, câmera baixa, neblina que clareia o que está longe, nuvens na altura do peito, movimento LENTO (o que é grande demora) e um detalhe pequeno conhecido (porta, árvore, passarinho). Para alguém parecer só: a mesma praça cheia, depois vazia.

- Figurante precisa variar roupa, chapéu, altura e tempo. Todos fazendo a mesma coisa ao mesmo tempo só na virada da história.
- Aproxime um figurante da lente, fora de foco: vira moldura e dá profundidade.
- Alterne: olho de formiga (de baixo para cima), voo sobre a cidade, altura dos olhos.
- Custo: 600 figurantes = cerca de 60 ms por quadro numa máquina comum. Barateie com `sombra: false` na multidão distante, `mapa: 1024` na luz, `oclusao: null`, e menos gente atrás da neblina.

```js
// receita: colosso
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 42, longe: 400, foto: { exposicao: 1.05, oclusao: { forca: 0.7, raio: 1.2 } } });
  const ceu = T.ceu({ hora: 'dia', direcao: -55, nuvens: 0.4, area: 30, centro: [0, 8, -22], nevoa: [14, 150], suave: 2 });
  const chao = T.malha(new THREE.CircleGeometry(260, 64), T.material('terra', { cor: '#cfae7e', repete: 90, relevo: 0.6 }));
  chao.rotation.x = -Math.PI / 2;
  // farol-coruja: um colosso feito de peças simples com UM material forte. O relevo vem da textura em escala real
  const pedra = T.material('pedra', { cor: '#b9b2a4', contraste: 0.7, relevo: 1.6 }), corpo = new THREE.Group(), cab = new THREE.Group();
  T.cena.add(corpo); corpo.position.set(3, 0, -40); corpo.add(cab);
  const p = [[1.0, 0], [1.05, .12], [.95, .35], [.78, .62], [.6, .82], [.5, .9]].map(([r, y]) => new THREE.Vector2(r * 6, y * 24));
  T.malha(T.fundir([[new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(30), 40)], [T.caixa(16, 2, 14, .4), null, [0, .6, 0]], ...[-1, 1].map(s => [new THREE.SphereGeometry(5, 24, 16), null, [s * 5.2, 11, 0], [0, 0, s * 14], [.5, 1.6, .9]])], { uv: 7 }), pedra, corpo);
  cab.position.y = 23;
  T.malha(T.fundir([[new THREE.SphereGeometry(5, 40, 28), null, [0, 2.4, 0], null, [1.15, .95, 1]], ...[-1, 1].map(s => [new THREE.ConeGeometry(1.3, 3.4, 10), null, [s * 3.6, 7, 0], [0, 0, -s * 18]]), [new THREE.ConeGeometry(.8, 2.2, 8), null, [0, 1.6, 5.2], [115, 0, 0]]], { uv: 7 }), pedra, cab);
  const olhos = [-1, 1].map(s => { const o = T.malha(new THREE.SphereGeometry(1.35, 28, 20), new THREE.MeshStandardMaterial({ color: '#201408', emissive: '#ffb03a', emissiveIntensity: 1.1 }), cab); o.position.set(s * 2.1, 3.1, 4.1); const p = T.malha(new THREE.SphereGeometry(.62, 20, 14), new THREE.MeshStandardMaterial({ color: '#0c0806', roughness: .2 }), o); p.position.set(0, -.25, 1); return o; });
  const nuvens = [[-9, 21, -34, 15], [15, 26, -52, 20], [13, 15, -30, 9]].map(([x, y, z, tam], i) => { const n = T.nuvem({ tam: tam * .55, semente: i + 3 }); n.position.set(x, y, z); return n; });
  const gente = T.multidao({ n: 520, altura: .9, tochas: 0, lugar: (i, r) => { const a = r() * Math.PI - Math.PI, d = 7 + r() * 17; return { x: (r() - .5) * 30, z: -26 + r() * 29, giro: 180 + (r() - .5) * 50 }; } });
  const perto = T.boneco({ corpo: 'gota', cor: '#d9482b', cabelo: 'cachos', semente: 3 }); perto.grupo.position.set(-.35, 0, 5.1); perto.grupo.rotation.y = 2.9;
  return c => {
    ceu.quadro(c.t);
    nuvens.forEach((n, i) => (n.position.x += 0, n.rotation.y = c.tl * .02 * (i + 1)));
    const u = c.ate(0, c.dura, x => x);
    cab.rotation.set(.1 + .42 * palco.ease(palco.clamp(c.tl / 3)), .25 * Math.sin(c.tl * .5), 0);
    olhos.forEach(o => (o.scale.y = c.tl % 3 < .16 ? .1 : 1));
    gente.quadro(c.tl, (i, t, p) => ({ frente: -8, braco: Math.sin(p.fase * 9) > .75 ? .9 : 0 }));
    perto.quadro(c.tl, { pose: 'olhaCima' });
    const m = palco.mao(c.t, .04);
    T.olhar([m.x + .5 - u * .5, 1.05 + u * .35, 7.6 - u * .5], [1.2, 5.4 + u * 1.5, -14], m.giro * .3);
    T.render(c);
  };
}
```

```js
// receita: procissão à noite
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 34, longe: 160, foto: { brilho: { forca: .55, raio: .7, limiar: 1 }, exposicao: 1.15, foco: { alvo: [0, .8, 0], abertura: .8, maximo: 18 } } });
  const ceu = T.ceu({ hora: 'noite', direcao: 140, nuvens: .35, area: 16, nevoa: [8, 60] });
  T.malha(new THREE.CircleGeometry(120, 48), T.material('calcada', { cor: '#8f8a86', repete: 60 })).rotation.x = -Math.PI / 2;
  const gente = T.multidao({ n: 380, tochas: .3, lugar: (i, r) => ({ x: (i % 11 - 5) * .72 + r() * .3 + Math.sin(i * .02) * 2, z: 3 - Math.floor(i / 11) * 1.05 + r() * .4, giro: r() * 24 - 12 }) });
  const luzes = [[-1.6, 1.3, 1], [1.8, 1.3, -2], [-.6, 1.4, -6], [1, 1.4, -12]].map(p => { const l = new THREE.PointLight('#ff9540', 9, 9, 1.8); l.position.set(...p); T.cena.add(l); return l; });
  return c => {
    ceu.quadro(c.t);
    gente.quadro(c.tl, (i, t, p) => ({ z: p.z + t * .5, y: Math.abs(Math.sin(t * 4 + p.fase)) * .03, inclina: Math.sin(t * 4 + p.fase) * 4 }));
    luzes.forEach((l, i) => (l.intensity = 9 + palco.ruido(c.t * 6, i * 9) * 5));
    T.olhar([.6, 1.9 + c.p * 1.6, 5.4], [0, .75, -4]);
    T.render(c);
  };
}
```
