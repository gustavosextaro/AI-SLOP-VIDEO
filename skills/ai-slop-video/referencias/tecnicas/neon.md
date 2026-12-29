# Neon e noite na cidade

Neon convence pelo que ele ilumina, não pelo tubo: parede, chão molhado e fumaça pegam a cor. Tubo com miolo quase branco, cor só no halo. Duas cores no máximo, vindas de lados opostos.

- Ligue o letreiro com falha: duas piscadas curtas, uma pausa, e fica. Som de `zumbido` e `tique` junto.
- Tubo: `TubeGeometry` ao longo de uma curva, com 2 presilhas e o fio aparecendo. Apagado, ele ainda é vidro cinza.
- Chão molhado: material com `roughness` .15 a .4 variando por ruído, e o letreiro repetido de cabeça para baixo, borrado.

```js
// receita: beco com letreiro
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 32, longe: 60, foto: { exposicao: 1.2, brilho: { forca: .5, raio: .75, limiar: .9 }, aberracao: .5, vinheta: .5, grao: .06, contraste: 1.1 } });
  T.estudio({ fundo: ['#10182c', '#0a0d18', '#050509'], luzes: [{ pos: [-6, 4, 3], tam: [2, 6], cor: '#ff2f7d', forca: 5 }, { pos: [6, 3, 2], tam: [2, 6], cor: '#19d3ff', forca: 4 }], forca: .55 });
  T.cena.fog = new THREE.Fog('#160f26', 5, 26);
  const par = T.malha(T.uvMundo(new THREE.BoxGeometry(12, 9, .4), 2.2), T.material('tijolo', { cor: '#7d5a58', relevo: 1.5 })); par.position.set(0, 4.5, -2.2);
  for (const s of [-1, 1]) { const l = T.malha(T.uvMundo(new THREE.BoxGeometry(.4, 9, 16), 2.2), T.material('reboco', { cor: '#4c4a5c' })); l.position.set(s * 2.9, 4.5, 4); }
  // canos, caixas, fio, porta: o que faz o beco existir
  T.malha(T.fundir([[T.caixa(1.15, 2.2, .14), '#3d2b2a', [1.35, 1.1, -1.95]], [T.caixa(1.35, .12, .5), '#26222c', [1.35, 2.35, -1.8]], ...[0, 1, 2].map(i => [T.caixa(.62 - i * .06, .42, .5), ['#6a4a34', '#574032', '#7a5a3c'][i], [-1.75 + i * .1, .21 + i * .43, -1.4], [0, i * 11, 0]]), [new THREE.CylinderGeometry(.07, .07, 8, 14), '#53505e', [-2.45, 4, -1.85]], [new THREE.CylinderGeometry(.045, .045, 8, 12), '#474452', [-2.2, 4, -1.88]], ...[1, 3, 5].map(y => [T.caixa(.42, .08, .2), '#3a3844', [-2.34, y, -1.88]])], { uv: 1 }), T.material('metal', { metal: .3, contraste: 1 }));
  const chao = T.malha(new THREE.PlaneGeometry(12, 20, 1, 1), new THREE.MeshPhysicalMaterial({ color: '#15151d', roughness: .28, metalness: .2, transparent: true, opacity: .82, normalMap: T.material('calcada', { repete: 3 }).normalMap, normalScale: new THREE.Vector2(.5, .5) })); chao.rotation.x = -Math.PI / 2; chao.position.z = 5;
  const curva = (pts, fecha) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p, 0)), fecha, 'catmullrom', .4), 120, .035, 12, fecha);
  const lua = curva([[.3, 1], [-.35, .85], [-.75, .3], [-.72, -.35], [-.3, -.85], [.35, -.95], [-.02, -.5], [-.18, .05], [-.02, .6]], true), raio = curva([[.55, .65], [.2, .02], [.55, .06], [.28, -.62]], false);
  const sinais = [[lua, '#ff2f7d'], [raio, '#19d3ff']].map(([geo, cor]) => { const m = new THREE.MeshStandardMaterial({ color: '#8a8a94', roughness: .2, emissive: cor }), a = T.malha(geo, m), b = T.malha(geo, m); a.castShadow = b.castShadow = false; for (const x of [a, b]) x.scale.setScalar(1.15); a.position.set(-.15, 3.1, -1.78); b.position.set(-.15, -3.1, -1.78); b.scale.y *= -1; const l = new THREE.PointLight(cor, 0, 14, 1.5); l.position.set(cor === '#ff2f7d' ? -.9 : .8, 3, -.7); T.cena.add(l); return { m, l, cor: new THREE.Color(cor) }; });
  const liga = (t, i) => { t -= i * .55; return t < .25 ? 0 : t < .32 ? .9 : t < .45 ? .05 : t < .5 ? .7 : t < .85 ? 0 : .92 + palco.ruido(t * 22, i) * .1; };
  const chuva = new THREE.InstancedMesh(new THREE.BoxGeometry(.004, .3, .004), new THREE.MeshBasicMaterial({ color: '#8fa8d8', transparent: true, opacity: .32 }), 420), r = palco.acaso(4), G = [...Array(420)].map(() => [r() * 5.4 - 2.7, r() * 7, r() * 5 - 1.6]), m4 = new THREE.Matrix4(); T.cena.add(chuva); chuva.frustumCulled = false;
  return c => {
    sinais.forEach((s, i) => { const k = liga(c.tl, i); s.m.emissive.copy(s.cor).lerp(new THREE.Color('#fff'), .22 * k); s.m.emissiveIntensity = k * 1.9; s.l.intensity = k * 4.5; });
    G.forEach((p, i) => chuva.setMatrixAt(i, m4.makeTranslation(p[0], ((p[1] - c.t * 8) % 7 + 7) % 7, p[2]))); chuva.instanceMatrix.needsUpdate = true;
    const m = palco.mao(c.t, .05);
    T.olhar([.5 - c.p * .5 + m.x, 1.25 + m.y, 6.6 - c.p * 1.1], [-.05, 2.05, -1.8], m.giro * .2);
    T.render(c);
  };
}
```
