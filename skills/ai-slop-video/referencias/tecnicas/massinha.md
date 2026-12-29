# Massinha (stop motion)

A graça está no erro da mão: digital marcada, forma que muda um pouco a cada foto, luz de estúdio pequeno.

- Anime a 12 fotos por segundo: `t = Math.floor(c.tl * 12) / 12`. A câmera pode ser contínua ou também em 12.
- A cada 2 fotos, troque o deslocamento da textura e deforme o corpo em 1% (`treme` abaixo). É o que o olho lê como "remodelado".
- `T.material('massinha', { cor })` com `clearcoat: .15` e cores saturadas, mas nunca puras. Mistura malfeita: uma bolinha de outra cor amassada na forma.
- Escala de mesa: foco raso, luz grande e próxima, sombra macia, chão de papel cartão curvo.
- Transformação é o truque nobre: amassa, vira bola, vira outra coisa.

```js
// receita: bichinho de massinha
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 28, foto: { exposicao: 1.05, saturacao: 1.12, foco: { alvo: [0, .9, 0], abertura: 1, maximo: 24 }, oclusao: { forca: 1, raio: .45 }, vinheta: .35 } });
  T.estudio({ fundo: ['#c9c4d8', '#a59bb0', '#6d5c66'], luzes: [{ pos: [-4, 5, 4], tam: [5, 5], forca: 4 }], forca: .75 }); T.luz({ pos: [-3, 6, 4], cor: '#fff0dc', forca: 2.8, area: 4, suave: 9 });
  const fundo = new THREE.Shape(); fundo.moveTo(-6, -.1); fundo.lineTo(4, -.1); fundo.quadraticCurveTo(7, -.1, 7, 3); fundo.lineTo(7, 9); fundo.lineTo(7.1, 9); fundo.lineTo(7.1, 3); fundo.quadraticCurveTo(7.1, -.2, 4, -.2); fundo.lineTo(-6, -.2);
  const cartao = T.malha(T.uvMundo(new THREE.ExtrudeGeometry(fundo, { depth: 14, bevelEnabled: false, curveSegments: 30 }), 3), T.material('papel', { cor: '#5fa8a4' })); cartao.rotation.y = Math.PI / 2; cartao.position.x = -7;
  const mats = [], massa = cor => { const m = T.material('massinha', { cor, repete: 1.3, clearcoat: .18, clearcoatRoughness: .5, relevo: 1.1 }); mats.push(m); return m; };
  const amassa = (geo, f, s) => { const p = geo.attributes.position, n = geo.attributes.normal; for (let i = 0; i < p.count; i++) { const k = palco.fbm(p.getX(i) * 2.2 + s, p.getY(i) * 2.2, p.getZ(i) * 2.2, 3) * f; p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k); } geo.computeVertexNormals(); return geo; };
  const bola = (r, mat, pai, pos, esc = [1, 1, 1], s = 1) => { const m = T.malha(amassa(new THREE.SphereGeometry(r, 48, 36), r * .12, s), mat, pai); m.position.set(...pos); m.scale.set(...esc); return m; };
  const bicho = new THREE.Group(); T.cena.add(bicho); const am = massa('#f0a23a'), mr = massa('#a5522f'), cr = massa('#f6e6c4'), pr = massa('#2b2430');
  bola(.62, am, bicho, [0, .72, 0], [1, 1.05, .9]); bola(.4, cr, bicho, [0, .62, .28], [1, 1.1, .75], 4);
  const cab = new THREE.Group(); cab.position.set(0, 1.45, .06); bicho.add(cab); bola(.56, am, cab, [0, 0, 0], [1.12, .95, .95], 2); bola(.27, cr, cab, [0, -.16, .42], [1.25, .85, .7], 5); bola(.09, pr, cab, [0, -.04, .65], [1.3, .9, .8], 3);
  const orelha = [-1, 1].map(s => { const o = new THREE.Group(); o.position.set(s * .38, .42, 0); cab.add(o); bola(.2, am, o, [0, .08, 0], [1, 1.35, .5], s + 7); bola(.11, mr, o, [0, .09, .09], [1, 1.3, .4], s + 9); return o; });
  const olho = [-1, 1].map(s => { const o = bola(.12, massa('#fffaf0'), cab, [s * .22, .13, .47], [1, 1.1, .5], s + 11); bola(.062, pr, o, [0, 0, .1], [1, 1, .7], 12); return o; });
  const braco = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(s * .52, .98, .05); bicho.add(b); bola(.17, am, b, [s * .1, -.2, .05], [.85, 1.7, .85], s + 13); return b; }); for (const s of [-1, 1]) bola(.2, mr, bicho, [s * .3, .12, .16], [1, .65, 1.35], s + 15);
  for (let i = 0; i < 4; i++) { const l = T.malha(amassa(new THREE.TorusGeometry(.5 - Math.abs(i - 1.2) * .06, .05, 14, 40), .02, i), mr, bicho); l.position.set(0, .5 + i * .2, -.06); l.rotation.x = Math.PI / 2 + .2; l.scale.set(1.12, .98, .9); }
  const flor = new THREE.Group(); T.cena.add(flor); flor.position.set(1.05, 0, .55); T.malha(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [.06, .35, 0], [-.03, .7, 0], [.02, .98, .05]].map(p => new THREE.Vector3(...p))), 30, .05, 10), massa('#4f8a3c'), flor); const miolo = new THREE.Group(); miolo.position.set(.02, 1.02, .05); flor.add(miolo); bola(.12, massa('#f3cf4a'), miolo, [0, 0, .05], [1, 1, .7]); const pet = massa('#d8436e'); for (let i = 0; i < 7; i++) bola(.13, pet, miolo, [Math.cos(i * .9) * .2, Math.sin(i * .9) * .2, 0], [1, 1, .5], i + 20);
  return c => {
    const q = Math.floor(c.tl * 12), t = q / 12, r = palco.acaso((q >> 1) + 3); // pose nova a cada foto, massa remexida a cada duas
    mats.forEach(m => [m.map, m.normalMap, m.roughnessMap].forEach(x => x.offset.set(Math.floor(r() * 6) * .031, Math.floor(r() * 6) * .031)));
    const cresce = palco.mola((t - .3) / .9), pisca = t % 1.6 < .17, chega = palco.ease(palco.clamp((t - 1) / .7)), feliz = palco.ease(palco.clamp((t - 2) / .4));
    flor.scale.set(1, Math.max(.02, cresce), 1); miolo.rotation.z = t * .4;
    bicho.scale.set(1 + (r() - .5) * .016, 1 + (r() - .5) * .02 + Math.sin(t * 5) * .015, 1); bicho.position.x = -.45 + chega * .2; bicho.rotation.z = -.1 * chega; bicho.position.y = Math.abs(Math.sin(t * 9)) * .16 * feliz;
    cab.rotation.set(.12 * chega, .5 * chega, -.2 * chega + Math.sin(t * 9) * .08 * feliz); orelha.forEach((o, i) => (o.rotation.z = (i ? -1 : 1) * (.15 + .25 * Math.sin(t * 6)) )); olho.forEach(o => (o.scale.y = pisca ? .12 : 1.1 + feliz * .15));
    braco.forEach((b, i) => (b.rotation.z = (i ? 1 : -1) * (.25 + feliz * 2.2 + Math.sin(t * 12) * .2 * feliz)));
    T.olhar([.5 - c.p * .5, 1.6, 8.6 - c.p * .9], [.18, 1.02, 0]); T.render(c);
  };
}
```
