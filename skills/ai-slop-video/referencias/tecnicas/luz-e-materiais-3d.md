# Luz e materiais 3D

O que separa um 3D caro de um 3D de amador, nesta ordem: luz, material, detalhe, lente. O modelo vem por último.

- **Uma luz manda.** Escolha de onde vem, faça sombra e deixe o outro lado mais escuro. Preenchimento entre 1/4 e 1/8 da principal. Contraluz só para recortar.
- **Reflexo precisa de algo para refletir.** Metal, vidro e verniz são espelhos: sem `T.estudio` ou `T.ceu` saem pretos ou cinza. Janelas compridas de luz dão o brilho que corre na borda.
- **Nada é liso por inteiro.** Rugosidade varia: dedo, risco, poeira, umidade. Use `T.material(tipo, {...})`, que já traz relevo e rugosidade variando.
- **Quina nunca é viva.** `T.caixa` tem canto arredondado; a luz pega nele e o objeto ganha escala.
- **Escala do detalhe conta o tamanho.** Tijolo grande em prédio vira brinquedo. Repita a textura até a medida ficar crível.
- **Cor:** objeto real raramente passa de 80% de saturação. Deixe a cor forte para uma coisa por plano.
- **Foco raso** faz miniatura; foco longo faz mundo. Escolha de propósito.
- Imagem lavada: menos preenchimento, mais contraste, exposição menor. Imagem escura: suba a luz principal antes da exposição.

Pele e cera: `sheen` leve e luz quente por trás. Vidro: `transmission: 1, thickness: .5, ior: 1.45` com algo colorido atrás (é caro: um ou dois objetos). Seda e pétala: `sheen: 1`. Tinta de carro: `clearcoat: 1` e rugosidade .4.

```js
// receita: natureza-morta com sol de janela
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 26, foto: { contraste: 1.1, saturacao: 1.06, temperatura: .05, vinheta: .4, oclusao: { forca: 1.3, raio: .4 }, foco: { alvo: [0, .6, .2], abertura: .8, maximo: 16 }, raios: { pos: [-5, 4.5, -1], forca: .18, cor: '#ffdca8' } } });
  T.cena.background = new THREE.Color('#20312f'); T.estudio({ fundo: ['#6f8884', '#2c3d3b', '#17100c'], luzes: [{ pos: [-5, 4, 2], tam: [2, 4], forca: 6, cor: '#ffe2b8' }], forca: 2.2 });
  const sol = T.luz({ cor: '#ffd9a0', pos: [-6, 5.4, 4.2], forca: 6.5, area: 4, suave: 4 });
  // recorte da janela: a sombra desenha o lugar que não aparece
  const jan = new THREE.Shape([[-3, -3], [3, -3], [3, 3], [-3, 3]].map(p => new THREE.Vector2(...p))); for (const x of [-.95, .05]) for (const y of [-1, 0]) { jan.holes.push(new THREE.Path([[x, y], [x, y + .9], [x + .88, y + .9], [x + .88, y]].map(p => new THREE.Vector2(...p)))); }
  const recorte = new THREE.Mesh(new THREE.ShapeGeometry(jan), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false })); recorte.castShadow = true; recorte.position.set(-3.1, 3.25, 2.2); recorte.lookAt(-6, 5.4, 4.2); T.cena.add(recorte);
  const par = T.malha(new THREE.PlaneGeometry(12, 9), T.material('reboco', { cor: '#5f8a80', repete: 3, relevo: 1.6 })); par.position.set(0, 3, -1.7);
  const mesa = T.malha(T.uvMundo(T.caixa(7, .24, 3, .04), .5), T.material('madeira', { cor: '#8a5a38', relevo: 1.3 })); mesa.position.y = -.12;
  const jarro = T.malha(new THREE.LatheGeometry(new THREE.SplineCurve([[0, 0], [.26, 0], [.34, .06], [.44, .32], [.42, .58], [.24, .84], [.17, 1.02], [.2, 1.2], [.23, 1.22], [.2, 1.18], [.14, 1.02], [0, .9]].map(p => new THREE.Vector2(...p))).getPoints(70), 72), T.material('reboco', { cor: '#d9cdb8', repete: 2, relevo: .5, rugoso: .55 })); jarro.position.set(-.34, 0, -.25);
  const laranja = (x, z, e, cor) => { const m = T.malha(new THREE.SphereGeometry(.21 * e, 48, 32), new THREE.MeshPhysicalMaterial({ color: cor, roughness: .42, clearcoat: .35, clearcoatRoughness: .4, bumpMap: poro, bumpScale: 1.2 })); m.position.set(x, .2 * e, z); m.scale.y = .95; const c = T.malha(new THREE.CylinderGeometry(.014, .022, .05, 8), new THREE.MeshStandardMaterial({ color: '#4a5a24', roughness: .9 }), m); c.position.y = .215 * e; return m; };
  const poro = T.textura(256, 256, (x, w, h) => { const r = palco.acaso(2); x.fillStyle = '#aaa'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(40,40,40,.5)'; x.beginPath(); x.arc(r() * w, r() * h, 1 + r() * 1.6, 0, 7); x.fill(); } }, { cor: false, repete: [3, 2] });
  laranja(.33, .16, 1, '#e8761a'); laranja(.72, -.14, 1.08, '#e2661a'); const solta = laranja(.02, .5, .92, '#ee8a24');
  const cobre = T.malha(new THREE.LatheGeometry([[0, .01], [.3, .01], [.4, .1], [.44, .24], [.42, .24], [.37, .11], [.28, .03], [0, .03]].map(p => new THREE.Vector2(...p)), 64), T.material('metal', { cor: '#c9713c', rugoso: .32 })); cobre.position.set(-.78, 0, .32);
  const po = T.repetir(new THREE.SphereGeometry(.0028, 5, 4), new THREE.MeshBasicMaterial({ color: '#ffe6b8' }), [...Array(90)].map((_, i) => ({ x: palco.fbm(i, 1) * 3, y: 1.2 + palco.fbm(i, 5) * 2, z: palco.fbm(i, 9) * 1.5 })));
  return c => {
    const u = palco.suave(palco.clamp((c.tl - .4) / 2.2)); solta.position.x = -.02 + u * .22; solta.rotation.z = -u * 1.1; sol.position.x = -6 + c.p * .5; po.position.set(c.tl * .03, c.tl * -.02, 0);
    T.olhar([.5 - c.p * .7, 1.3, 7.4 - c.p * .7], [0, .82, 0]); T.render(c);
  };
}
```
