# Isométrico e miniatura

Um mundinho inteiro num bloco. Funciona para mostrar sistema (cidade, fábrica, casa por dentro, percurso) porque tudo cabe sem perspectiva mentindo o tamanho.

- Câmera quase sem perspectiva: lente de 8 a 12 graus e distância grande. Mantém foco raso e oclusão, que uma câmera ortográfica perde.
- Base cortada como fatia de bolo: grama, terra e rocha aparecendo na lateral.
- O mundo precisa trabalhar: três ciclos de duração diferente (carro, guindaste, água, gente). Repetição igual denuncia.
- Monte ao vivo: peças caem do alto com atraso por distância e um quique curto.

```js
// receita: ilha que se monta
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 10, longe: 160, foto: { oclusao: { forca: 1, raio: .6 }, saturacao: 1.12, foco: { alvo: [0, .5, 0], abertura: 1.1, maximo: 16 }, vinheta: .2 } });
  T.cena.background = new THREE.Color('#f2b48c'); T.estudio({ fundo: ['#ffe9d2', '#f7cba8', '#c98a72'], forca: 1 }); T.luz({ pos: [-6, 9, 4], cor: '#fff0d8', forca: 3.4, area: 6, suave: 5 });
  const K = T.caixa, r = palco.acaso(7), pecas = [], por = (P, uv, mat, pos, atraso, giro = 0) => { const g = new THREE.Group(); T.malha(T.fundir(P, { uv }), mat, g); g.rotation.y = giro; g.userData = { pos, atraso }; T.cena.add(g); pecas.push(g); return g; };
  const base = T.material('rocha', { contraste: .3 }), liso = new THREE.MeshPhysicalMaterial({ roughness: .75 });
  por([[K(5, .22, 5, .1), '#7fae4c', [0, -.11, 0]], [K(4.9, .5, 4.9, .1), '#9c6a45', [0, -.45, 0]], [K(4.6, .7, 4.6, .3), '#7a5a4c', [0, -1, 0]], ...[...Array(14)].map((_, i) => [new THREE.IcosahedronGeometry(.5 + r() * .4, 1), '#6b4f45', [(r() - .5) * 3.4, -1.45 - r() * .5, (r() - .5) * 3.4]])], 1.8, base, [0, 0, 0], 0);
  por([[K(1.1, .06, 5, .02), '#6f717c', [.9, .02, 0]], ...[...Array(7)].map((_, i) => [K(.07, .02, .38, .005), '#f4ecd8', [.9, .055, -2.2 + i * .72]]), [K(.14, .1, 5, .02), '#d9cbb0', [.28, .04, 0]], [K(.14, .1, 5, .02), '#d9cbb0', [1.52, .04, 0]]], 0, liso, [0, 0, 0], .25);
  const loja = (x, z, cor, toldo, h, at, giro) => por([[K(1.25, h, 1.2, .05), cor, [0, h / 2, 0]], [K(1.38, .14, 1.32, .04), '#f3e6cf', [0, h + .05, 0]], [K(.4, .28, .4, .04), '#8b93a0', [.25, h + .25, -.2]], ...[...Array(6)].map((_, i) => [K(.21, .05, .5, .02), i % 2 ? toldo : '#fff6e6', [-.53 + i * .212, .78, .78], [24, 0, 0]]), [K(.46, .5, .05, .02), '#9fd6e8', [-.28, .4, .6]], [K(.3, .62, .05, .02), '#6b4030', [.32, .33, .6]], ...[...Array(Math.max(0, Math.floor((h - 1) / .55)))].flatMap((_, f) => [-.33, .1, .45].map(q => [K(.2, .3, .05, .02), '#ffe09a', [q, 1.25 + f * .55, .6]]))], 0, liso, [x, 0, z], at, giro);
  loja(-1.35, -1.4, '#e8705a', '#d3463f', 2.3, .5, Math.PI / 2 * 0); loja(-1.55, .35, '#f0c45c', '#2f7f86', 1.3, .62, 0); loja(2.05, -1.2, '#5f9fae', '#e79a3c', 1.8, .74, -Math.PI / 2);
  const arv = (x, z, s, at) => por([[new THREE.CylinderGeometry(.05, .08, .5, 8), '#7a5236', [0, .25, 0]], ...[0, 1, 2, 3].map(i => [new THREE.IcosahedronGeometry(.26 + (i % 2) * .07, 3), ['#5d9446', '#75ad4d'][i % 2], [Math.cos(i * 1.6) * .15, .62 + i * .13, Math.sin(i * 1.6) * .15]])], 0, liso, [x, 0, z], at).scale.setScalar(s);
  [[-2.1, 1.75, 1.1], [-1.2, 1.95, .8], [2.1, .5, 1], [2.05, 1.8, 1.25], [-2.15, -2.2, .8]].forEach(([x, z, s], i) => arv(x, z, s, .9 + i * .07));
  const carro = (cor, z) => { const g = new THREE.Group(); T.malha(T.fundir([[K(.42, .2, .82, .07), cor, [0, .2, 0]], [K(.36, .2, .42, .07), '#dff2f6', [0, .36, -.04]], [K(.34, .05, .38, .02), cor, [0, .47, -.04]], ...[-1, 1].flatMap(s => [-1, 1].map(q => [new THREE.CylinderGeometry(.09, .09, .07, 18), '#26262e', [s * .2, .1, q * .25], [0, 0, 90]]))]), liso, g); T.cena.add(g); g.userData.z = z; return g; }; const carros = [carro('#d8433c', 0), carro('#f4f0e4', 2.6)];
  const gente = T.multidao({ n: 14, altura: .42, lugar: (i, q) => ({ x: i % 2 ? .1 : 1.72, z: q() * 4.4 - 2.2, giro: q() > .5 ? 0 : 180 }) });
  return c => {
    pecas.forEach(g => { const { pos, atraso } = g.userData, u = (c.tl - atraso) / .6, y = u <= 0 ? 9 : (1 - palco.curvas.quica(palco.clamp(u))) * 5; g.visible = u > 0 || !atraso; g.position.set(pos[0], pos[1] + (atraso ? y : 0), pos[2]); });
    const v = palco.clamp((c.tl - 1.4) / .4); carros.forEach((g, i) => { g.visible = v > 0; const q = ((c.t * 1.1 * (i ? 1 : 1.25) + g.userData.z) % 5 + 5) % 5 - 2.5; g.position.set(i ? 1.2 : .6, .04 + Math.abs(palco.ruido(c.t * 9, i)) * .015, i ? -q : q); g.rotation.y = i ? Math.PI : 0; g.scale.setScalar(palco.clamp((2.5 - Math.abs(q)) * 5)); });
    gente.grupo.visible = v > 0; gente.quadro(c.tl, (i, t, p) => ({ z: ((p.z + (p.giro ? -1 : 1) * t * .22 + 7.4) % 4.8) - 2.4, y: Math.abs(Math.sin(t * 6 + p.fase)) * .04 }));
    const a = -.72 + c.p * .28; T.olhar([Math.sin(a) * 52, 37, Math.cos(a) * 52], [0, .2, 0]); T.render(c);
  };
}
```
