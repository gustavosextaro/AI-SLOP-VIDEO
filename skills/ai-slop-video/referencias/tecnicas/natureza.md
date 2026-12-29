# Natureza viva

Natureza é repetição com variação e vento. Nada cresce reto, nada balança junto.

- Vento é uma onda que atravessa o quadro: use `sin(tempo - x * k)`, com rajadas por ruído, nunca o mesmo seno para todos.
- Capim, folha e pétala: uma geometria pequena repetida milhares de vezes (`T.repetir`), balanço no shader (`onBeforeCompile`, abaixo). Custa quase nada.
- Folha deixa a luz passar: some um pouco da cor da folha na sombra (`emissive` baixo) e ponha o sol atrás.
- Crescer: raiz antes do caule, caule antes da folha, folha antes da flor; cada parte começa antes de a anterior acabar.
- Camadas: capim desfocado na frente, assunto, massa de árvores, montanha azulada pela neblina, céu.

```js
// receita: flor que nasce no campo
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 30, longe: 120, foto: { foco: { alvo: [0, .95, 0], abertura: 1.1, maximo: 30 }, brilho: { forca: .3, raio: .8, limiar: 1 }, saturacao: 1.15 } }), r = palco.acaso(4), un = { tv: { value: 0 } };
  const ceu = T.ceu({ hora: 'amanhecer', direcao: 165, area: 5, nevoa: [6, 45], nuvens: .5 }); const chao = T.malha(new THREE.CircleGeometry(90, 40), T.material('terra', { cor: '#4c5a2c', repete: 50 })); chao.rotation.x = -Math.PI / 2;
  const vento = m => { m.onBeforeCompile = s => { s.uniforms.tv = un.tv; s.vertexShader = 'uniform float tv;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 wp=instanceMatrix*vec4(0.,0.,0.,1.);float f=sin(tv*1.7-wp.x*.7+wp.z*.35)*.5+sin(tv*4.3-wp.x*2.1+wp.z)*.16;float k=position.y*position.y;transformed.x+=f*k*.42;transformed.z+=f*k*.14;`); }; return m; };
  const lam = new THREE.PlaneGeometry(.03, 1, 1, 6), lp = lam.attributes.position; for (let i = 0; i < lp.count; i++) { const y = lp.getY(i) + .5; lp.setXYZ(i, lp.getX(i) * (1 - y * .95), y, y * y * .22); } lam.computeVertexNormals();
  const cam = [2.6, 1.05], capim = [...Array(9000)].map(() => { const a = r() * 6.28, d = .25 + r() ** .6 * 17, x = Math.cos(a) * d, z = Math.sin(a) * d; return { x, z, giro: r() * 360, tam: [1, (.28 + r() * .42) * (d < 1 ? .55 : 1), 1], cor: ['#6f9a35', '#8db544', '#4f7a2c', '#b5bf5a'][Math.floor(r() * 4)] }; }).filter(p => !(Math.abs(p.x) < .5 && p.z > 1.2)); T.repetir(lam, vento(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8, emissive: '#3a5510', emissiveIntensity: .35 })), capim);
  const mini = T.fundir([[new THREE.CylinderGeometry(.005, .006, .5, 5), '#5d8a34', [0, .25, 0]], ...[...Array(6)].map((_, i) => [new THREE.SphereGeometry(.034, 8, 6), '#fff', [Math.cos(i * 1.047) * .042, .5, Math.sin(i * 1.047) * .042], null, [1, .4, 1]]), [new THREE.SphereGeometry(.024, 8, 6), '#f2c53d', [0, .512, 0]]]); T.repetir(mini, vento(new THREE.MeshStandardMaterial({ roughness: .8 })), [...Array(420)].map(() => { const a = r() * 6.28, d = 1.1 + r() * 11; return { x: Math.cos(a) * d, z: Math.sin(a) * d - 1, tam: .8 + r() * .8, giro: r() * 360, cor: ['#ffffff', '#f7b8c8', '#c9b6f2'][Math.floor(r() * 3)] }; }).filter(p => !(Math.abs(p.x) < .6 && p.z > .8)));
  const eixo = new THREE.CatmullRomCurve3([[0, 0, 0], [.08, .35, .02], [-.05, .75, 0], [.03, 1.18, .05]].map(p => new THREE.Vector3(...p))), verde = new THREE.MeshPhysicalMaterial({ color: '#5f9438', roughness: .6 }), caule = T.malha(new THREE.TubeGeometry(eixo, 80, .021, 10), verde), total = caule.geometry.index.count;
  const folha = (() => { const g = new THREE.PlaneGeometry(.24, .62, 10, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / .62 + .5, x = p.getX(i) / .12; p.setXYZ(i, x * .12 * Math.sin(Math.PI * y ** .75) + 0, y * .62, Math.abs(x) * .045 * Math.sin(Math.PI * y) - y * y * .2); } g.computeVertexNormals(); return g; })(), mf = new THREE.MeshPhysicalMaterial({ color: '#6ba03c', roughness: .55, side: THREE.DoubleSide, emissive: '#2c4a10', emissiveIntensity: .4 }), folhas = [[.28, 1], [.5, -1], [.68, 1]].map(([u, s]) => { const m = T.malha(folha, mf); m.position.copy(eixo.getPoint(u)); m.rotation.set(0, s > 0 ? 1.3 : -1.5, 0); m.rotateX(.95); m.userData.u = u; return m; });
  const flor = new THREE.Group(); T.cena.add(flor); const pg = (() => { const g = new THREE.PlaneGeometry(.2, .42, 12, 18), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color('#ffd36a'), b = new THREE.Color('#e8483f'); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / .42 + .5, x = p.getX(i) / .1; a.clone().lerp(b, palco.clamp(y * 1.7)).toArray(c, i * 3); p.setXYZ(i, x * .1 * Math.sin(Math.PI * Math.min(1, y * .92 + .06)) ** .6, y * .42, (x * x * .035 + Math.sin(x * 9) * .003) * y - y * y * .05); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; })(), mp = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, roughness: .5, sheen: 1, sheenColor: '#ffb08a', emissive: '#e8483f', emissiveIntensity: .12, vertexColors: true }), pets = [0, 1, 2].flatMap(k => [...Array(9)].map((_, i) => { const g = new THREE.Group(), m = T.malha(pg, mp, g); g.rotation.y = (i / 9) * 6.2832 + k * .35; g.userData = { m, k }; m.scale.setScalar(1 - k * .17); flor.add(g); return g; })); const miolo = T.malha(new THREE.SphereGeometry(.085, 24, 16), T.material('terra', { cor: '#8a4a1c', repete: 3, relevo: 2 }), flor); miolo.scale.y = .55;
  return c => {
    ceu.quadro(c.t); un.tv.value = c.t; const t = c.tl, e = (a, d) => palco.sai(palco.clamp((t - a) / d)), g = e(.1, 1.7), abre = e(1.4, 1.5);
    caule.geometry.setDrawRange(0, Math.floor(total * g / 6) * 6); folhas.forEach((m, i) => m.scale.setScalar(Math.max(.001, palco.back(palco.clamp((t - .5 - i * .3) / .7)))));
    const p = eixo.getPoint(g), d = eixo.getTangent(g); flor.position.copy(p); flor.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.lerp(new THREE.Vector3(.1, .55, .8).normalize(), abre * .85).normalize()); flor.scale.setScalar(.25 + g * .35 + abre * .5);
    pets.forEach(x => (x.userData.m.rotation.x = .08 + (1.28 - x.userData.k * .33) * abre + Math.sin(c.t * 2 + x.rotation.y) * .02)); T.foto.foco.alvo = [p.x, Math.max(.25, p.y), p.z];
    const u = palco.suave(c.p); T.olhar([.75 - u * .5, .42 + u * .95, 2.9 + u * .35], [0, .28 + p.y * .62, 0]); T.render(c);
  };
}
```
