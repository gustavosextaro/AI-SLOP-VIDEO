# Produto e luxo

Luxo é contenção: um objeto, uma luz que passeia, muito espaço, nada de brilho de estoque. O material é a estrela.

- A luz conta a história: comece com só a borda do objeto (contorno), deslize uma caixa de luz (`T.estudio` com luz comprida e estreita) e revele por reflexo. Metal e vidro mostram o ambiente: desenhe o ambiente.
- Lente longa (18 a 28), câmera quase no chão, foco raso com `foco.alvo` mudando de um detalhe para outro.
- Macro primeiro: gota, chanfro, tecido, gravação. O objeto inteiro só depois de criar vontade.
- Vidro: `MeshPhysicalMaterial` com `transmission: 1, thickness, ior 1.5, attenuationColor, attenuationDistance`. Custa cerca de 13 ms por quadro. Vidro precisa de borda escura: ponha faixas pretas no ambiente.
- Metal: `metalness: 1`, `roughness` .08 a .3, e cor vinda da liga (ouro #d9a441, ouro rosa #d58f72, prata #d4d6da).
- Transforme a palavra-chave do nome do produto em fenômeno (luz, vento, sal, seda), não em legenda.
- Texto: uma palavra, serifada fina, muito espaço entre letras, entrada de 1 a 2 s. Preço, selo e "compre já" matam o clima.

```js
// receita: anel com luz que passeia
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 22, foto: { exposicao: 1.05, curva: 'agx', contraste: 1.2, saturacao: 1.15, vinheta: .55, brilho: { forca: .28, raio: .8, limiar: 1.2 }, foco: { alvo: [0, 1.62, .1], abertura: 1.5, maximo: 30 }, oclusao: { forca: .7, raio: .4 } } });
  const S = u => T.estudio({ fundo: ['#07070a', '#0d0a0c', '#030304'], luzes: [{ pos: [-7 + u * 14, 5, 3], tam: [1.1, 9], cor: '#ffe6cc', forca: 11 }, { pos: [5 - u * 3, 1, -6], tam: [5, 1], cor: '#ff8f6b', forca: 5 }, { pos: [-6, 2, -5], tam: [1, 7], cor: '#7f9cff', forca: 3 }, { pos: [0, 9, 0], tam: [3, 3], cor: '#fff', forca: 2.5 }] });
  T.cena.background = T.textura(palco.pintar(64, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#140507'); q.addColorStop(.55, '#4a0f1c'); q.addColorStop(.75, '#7a1c2a'); q.addColorStop(1, '#1a0508'); g.fillStyle = q; g.fillRect(0, 0, w, h); }));
  const pano = new THREE.PlaneGeometry(14, 14, 260, 260), pp = pano.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), d = Math.hypot(x, y), f = 1 - Math.exp(-d * d * .8); pp.setZ(i, (Math.sin(x * 1.5 + palco.fbm(x * .35, y * .35) * 7) * .2 + palco.fbm(x * .5 + 9, y * .3, 0, 3) * .7) * f + .02); } pano.computeVertexNormals();
  const cetim = T.malha(pano, new THREE.MeshPhysicalMaterial({ color: '#6b1022', roughness: .38, sheen: 1, sheenColor: '#ff7a86', sheenRoughness: .35, anisotropy: .6 })); cetim.rotation.x = -Math.PI / 2;
  const ouro = new THREE.MeshPhysicalMaterial({ color: '#dba24a', metalness: 1, roughness: .13, clearcoat: .4 }), anel = new THREE.Group(); T.cena.add(anel);
  const perfil = [...Array(41)].map((_, i) => { const a = i / 40 * 6.2832; return new THREE.Vector2(.92 + Math.cos(a) * .085 * (Math.cos(a) > 0 ? 1 : .55), Math.sin(a) * .14); }), aro = T.malha(new THREE.LatheGeometry(perfil, 160), ouro, anel); aro.rotation.x = Math.PI / 2;
  const topo = new THREE.Group(); topo.position.y = 1.02; anel.add(topo); for (let i = 0; i < 6; i++) { const a = i * 1.0472, g = T.malha(new THREE.CapsuleGeometry(.03, .34, 6, 12), ouro, topo); g.position.set(Math.cos(a) * .27, .1, Math.sin(a) * .27); g.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * .35); }
  const facetas = (() => { const n = 16, P = [], a = i => (i / n) * 6.2832, v = (r, y, i) => [Math.cos(a(i)) * r, y, Math.sin(a(i)) * r], tri = (...q) => P.push(...q.flat()); for (let i = 0; i < n; i++) { const m0 = v(.36, .06, i), m1 = v(.36, .06, i + 1), t0 = v(.21, .19, i + .5), t1 = v(.21, .19, i + 1.5), b = [0, -.3, 0], k0 = v(.2, -.1, i + .5), k1 = v(.2, -.1, i - .5); tri(m1, m0, t0); tri(m1, t0, t1); tri(t1, t0, [0, .2, 0]); tri(m0, m1, k0); tri(k1, m0, k0); tri(k1, k0, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.computeVertexNormals(); return g; })();
  const pedra = T.malha(facetas, new THREE.MeshPhysicalMaterial({ color: '#ff2f52', metalness: .82, roughness: .04, iridescence: .6, emissive: '#5a0414', emissiveIntensity: .6, envMapIntensity: 2.6, flatShading: true, side: THREE.DoubleSide }), topo); pedra.position.y = .28;
  anel.position.set(0, .9, 0); anel.rotation.set(-.12, .5, .1); T.luz({ pos: [-3, 5, 2], cor: '#ffe2c4', forca: 2.2, area: 4, suave: 8 });
  const mini = [...Array(26)].map((_, i) => { const r = palco.acaso(i + 1); return { p: [r() * 6 - 3, r() * 4, r() * 4 - 3], v: r() }; }), pó = new THREE.InstancedMesh(new THREE.SphereGeometry(.009, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a8').multiplyScalar(2) }), 26), m4 = new THREE.Matrix4(); T.cena.add(pó);
  let ult = -1;
  return c => {
    const u = palco.ease(c.p), q = Math.round(u * 60) / 60; if (q !== ult) S((ult = q));
    mini.forEach((m, i) => pó.setMatrixAt(i, m4.makeTranslation(m.p[0] + palco.ruido(c.t * .3, i) * .5, (m.p[1] + c.t * .06) % 4, m.p[2]))); pó.instanceMatrix.needsUpdate = true;
    anel.rotation.y = .5 + c.tl * .16; const m = palco.ease(palco.clamp(c.tl / 3.6));
    T.olhar([1.3 - m * .9, 2.25 - m * .15, 4.2 + m * 4.2], [0, 1.95 - m * .55, 0]); T.render(c);
  };
}
```
