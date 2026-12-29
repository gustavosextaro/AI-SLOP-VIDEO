# Papel recortado

Papel é camada, sombra e fibra. O erro comum é desenhar formas chapadas e chamar de papel.

- Cada folha tem espessura: sombra curta e nítida colada nela, mais uma longa e difusa conforme a altura. Quanto mais perto da câmera, mais longe a sombra cai.
- Borda cortada à mão: a linha treme um pouco e mostra um fio branco do miolo.
- Movimento de mesa: a 12 quadros por segundo (`t = Math.floor(c.tl * 12) / 12`), com pequenas trocas de posição. Peças entram deslizando, dobrando, girando num alfinete; nunca surgem do nada com fade.
- Luz de um lado só, e a mesa ou o fundo também são papel.
- Alternativa em 3D: `T.malha(new THREE.ExtrudeGeometry(forma, { depth: .02, bevelEnabled: false }), T.material('papel', { cor }))` com `T.luz` rasante dá sombra real e deixa a câmera atravessar as camadas.

```js
// receita: teatro de papel em camadas
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 30, foto: { vinheta: .4, saturacao: 1.15, oclusao: { forca: .9, raio: .35 }, foco: { alvo: [0, 0, .5], abertura: .55, maximo: 20 } } });
  T.estudio({ fundo: ['#8d95a8', '#77788a', '#4a4450'], forca: .75 }); T.luz({ pos: [-4, 6, 7], cor: '#ffe9c8', forca: 3.6, area: 6, suave: 5 });
  const mats = {}, papel = cor => (mats[cor] = mats[cor] || [T.material('papel', { cor, repete: .5 }), new THREE.MeshStandardMaterial({ color: new THREE.Color(cor).lerp(new THREE.Color('#fff'), .65), roughness: 1 })]);
  /* pontos → folha cortada à mão, com miolo claro na borda */
  const folha = (pts, cor, z, pai = T.cena, treme = .012) => { const r = palco.acaso(pts.length + z * 50), s = new THREE.Shape(); new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), true, 'catmullrom', .5).getPoints(pts.length * 7).forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](p.x + (r() - .5) * treme, p.y + (r() - .5) * treme)); const m = T.malha(new THREE.ExtrudeGeometry(s, { depth: .022, bevelEnabled: false }), papel(cor), pai); m.position.z = z; return m; };
  const onda = (y, a, f, fase, n = 16) => [...[...Array(n)].map((_, i) => { const x = -4 + i * 8 / (n - 1); return [x, y + Math.sin(x * f + fase) * a + Math.sin(x * f * 2.3 + fase) * a * .3]; }), [4.4, -5], [-4.4, -5]];
  folha([[-5, -5], [5, -5], [5, 6], [-5, 6]], '#f4c77e', -2.2, T.cena, 0);
  const sol = new THREE.Group(); T.cena.add(sol); sol.position.set(.9, 1.7, -1.9);
  for (let k = 0; k < 3; k++) folha([...Array(40)].map((_, i) => { const a = i / 40 * 6.283, q = (1.5 - k * .38) * (k ? 1 : 1 + (i % 2) * .16); return [Math.cos(a) * q, Math.sin(a) * q]; }), ['#ef8f4c', '#f6b65a', '#fbe3a4'][k], k * .12, sol);
  const L = [['#3f8f97', .1, .35, .9, 0], ['#2f7480', -.7, .4, .8, 1.4], ['#235766', -1.5, .42, 1, 2.6], ['#183f50', -2.35, .38, .85, 4]].map(([cor, y, a, f, fase], i) => folha(onda(y, a, f, fase), cor, -1.35 + i * .62));
  const peixe = new THREE.Group(); T.cena.add(peixe);
  const cp = [[-1, .02], [-.6, .42], [.1, .56], [.75, .34], [1.05, 0], [.75, -.34], [.1, -.5], [-.6, -.36]];
  folha(cp, '#e4573d', .02, peixe); const rabo = new THREE.Group(); rabo.position.set(-.92, 0, 0); peixe.add(rabo); folha([[.1, 0], [-.55, .5], [-.4, 0], [-.55, -.5]], '#c33f35', -.05, rabo); const nad = new THREE.Group(); nad.position.set(.1, -.1, .1); peixe.add(nad); folha([[0, .1], [-.5, -.12], [-.38, -.42], [.08, -.12]], '#f08a54', 0, nad);
  for (let i = 0; i < 9; i++) folha([...Array(9)].map((_, k) => [Math.cos(k * .7) * .1, Math.sin(k * .7) * .12]), i % 2 ? '#f08a54' : '#f3a968', .06 + (i % 3) * .02, peixe, .004).position.set(-.55 + (i % 5) * .22, .16 - Math.floor(i / 5) * .26, .07);
  folha([...Array(10)].map((_, k) => [Math.cos(k * .63) * .13, Math.sin(k * .63) * .13]), '#fdf4e0', .1, peixe).position.set(.62, .1, .1); folha([...Array(8)].map((_, k) => [Math.cos(k * .8) * .06, Math.sin(k * .8) * .06]), '#20242c', .14, peixe).position.set(.65, .1, .15);
  const gotas = [...Array(16)].map((_, i) => { const m = folha([[0, .12], [.07, -.02], [0, -.09], [-.07, -.02]], i % 3 ? '#a9d8d6' : '#fdf4e0', .7); return { m, a: 1 + i * .35, v: 1.6 + (i % 4) * .3 }; });
  return c => {
    const t = Math.floor(c.tl * 12) / 12, r = palco.acaso(Math.round(t * 12) + 1), g = () => (r() - .5) * .012; // tremor de quem mexe com a mão
    L.forEach((m, i) => m.position.set(Math.sin(t * 1.1 + i * 1.7) * .22 + g(), Math.sin(t * 1.6 + i) * .07 + g(), m.position.z));
    sol.rotation.z = t * .12;
    const u = palco.clamp((t - .4) / 2.4), x = -2.2 + u * 4.4, y = -1.6 + Math.sin(u * Math.PI) * 3.1; // salto em arco
    peixe.position.set(x + g(), y + g(), .28); peixe.rotation.z = Math.cos(u * Math.PI) * .95; peixe.scale.setScalar(1.12); rabo.rotation.y = Math.sin(t * 14) * .7; nad.rotation.z = Math.sin(t * 9) * .35;
    gotas.forEach((q, i) => { const k = Math.max(0, t - .55 - (i % 8) * .03), l = i % 2 ? 1 : -1; q.m.visible = k > 0 && k < 1.3; q.m.position.set(-1.35 + l * q.a * k * .55, -.9 + q.v * k * 2 - 3.6 * k * k, .75); q.m.rotation.z = -l * k * 2; });
    T.olhar([Math.sin(c.tl * .5) * .5, .15, 10.6 - c.p * 1.2], [0, .1, 0]);
    T.render(c);
  };
}
```
