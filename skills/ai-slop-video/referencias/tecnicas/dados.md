# Dados que se sentem

Número vira história quando tem corpo: peso, altura, quantidade que se conta. Gráfico de barras só se a barra for alguma coisa.

- Escolha a unidade física do tema (gota, tijolo, pessoa, grão) e mostre a quantidade certa. 1 objeto = quanto? Diga na tela.
- Compare com algo que a pessoa conhece. Um número por plano; o outro só entra quando o primeiro foi entendido.
- Escala honesta: eixo do zero, área proporcional ao valor (raio cresce com a raiz), volume pela raiz cúbica.
- O número anda junto com a imagem e trava no valor exato, com 0,5 s de leitura. Casas decimais fixas para não tremer (`font-variant-numeric: tabular-nums`).
- Todo dado tem fonte em fontes.md. Sem fonte, não entra.

```js
// receita: quantidade que cai e enche
async (raiz, palco) => {
  const CANNON = await import('cannon-es'), N = 240, FIM = 3.2;
  const T = await palco.tres(raiz, { lente: 26, foto: { saturacao: 1.12, oclusao: { forca: 1, raio: .35 }, foco: { alvo: [0, 1.2, 0], abertura: .7, maximo: 16 }, vinheta: .25 } });
  T.cena.background = new THREE.Color('#f3e4c9'); T.estudio({ fundo: ['#fff6e6', '#f3dfc0', '#c9a988'], luzes: [{ pos: [-5, 5, 4], tam: [2, 6], forca: 5 }], forca: 1 }); T.luz({ pos: [-4, 8, 5], forca: 2.8, area: 4, suave: 7 });
  const chao = T.malha(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#ecd6b2', roughness: .9 })); chao.rotation.x = -Math.PI / 2;
  const vidro = T.malha(new THREE.LatheGeometry([[0, .02], [.92, .02], [1, .1], [1, 2.9], [1.05, 2.98], [1, 3.02], [.95, 2.95], [.95, .14], [.88, .08], [0, .08]].map(p => new THREE.Vector2(...p)), 64), new THREE.MeshPhysicalMaterial({ color: '#9fc4c0', roughness: .12, transparent: true, opacity: .13, envMapIntensity: .35, depthWrite: false })); vidro.castShadow = false; vidro.renderOrder = 3;
  const w = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.8, 0) }); w.allowSleep = true; w.defaultContactMaterial.friction = .25; w.defaultContactMaterial.restitution = .18; w.solver.iterations = 8;
  w.addBody(Object.assign(new CANNON.Body({ mass: 0, shape: new CANNON.Plane() }), {})); w.bodies[0].quaternion.setFromEuler(-Math.PI / 2, 0, 0); w.bodies[0].position.y = .08;
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(.22, 3, .1)) }); b.position.set(Math.sin(a) * 1.04, 3, Math.cos(a) * 1.04); b.quaternion.setFromEuler(0, a, 0); w.addBody(b); }
  const r = palco.acaso(5), B = [...Array(N)].map((_, i) => { const b = new CANNON.Body({ mass: 1, shape: new CANNON.Sphere(.125), sleepSpeedLimit: .3 }); b.position.set((r() - .5) * .9, 200 + i, (r() - .5) * .9); b.em = .15 + (i / N) ** .75 * (FIM - .5); return b; });
  // física calculada antes: o render lê a posição do instante, em qualquer ordem
  const ler = palco.simular({ duracao: 4, porSegundo: 120, inicio: { t: 0 }, passo: (e, dt) => { e.t += dt; for (const b of B) if (!b.on && e.t >= b.em) { b.on = 1; b.position.y = 4.4 + r() * .5; b.velocity.set(0, -2, 0); w.addBody(b); } w.step(dt); }, foto: () => { const f = new Float32Array(N * 7); B.forEach((b, i) => f.set([b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w], i * 7)); return f; } });
  const grao = T.fundir([[new THREE.SphereGeometry(.125, 18, 14), '#fff'], [new THREE.TorusGeometry(.1, .012, 6, 24), '#6b3a1e', [0, .02, .05]]]), G = T.repetir(grao, new THREE.MeshPhysicalMaterial({ roughness: .4, clearcoat: .3 }), B.map((_, i) => ({ cor: ['#d9572f', '#e98a35', '#c43b2e', '#f0b24a'][i % 4] }))), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), um = new THREE.Vector3(1, 1, 1);
  const h = palco.html(raiz, `<div style="position:absolute;left:90px;top:300px;color:#3a1d14;font:800 250px/.85 Archivo;letter-spacing:-.05em;font-variant-numeric:tabular-nums" id="n">0</div><div style="position:absolute;left:100px;top:545px;color:#3a1d14;font:600 46px/1.15 Archivo">grãos em um copo.<br><span style="color:#b03a22">1 bolinha = 1 grão</span></div>`), num = h.querySelector('#n');
  return c => {
    const f = ler(c.tl); let dentro = 0; for (let i = 0; i < N; i++) { v.set(f[i * 7], f[i * 7 + 1], f[i * 7 + 2]); q.set(f[i * 7 + 3], f[i * 7 + 4], f[i * 7 + 5], f[i * 7 + 6]).normalize(); if (v.y < 3) dentro++; G.setMatrixAt(i, m.compose(v, q, um)); } G.instanceMatrix.needsUpdate = true;
    num.textContent = dentro; T.olhar([Math.sin(c.tl * .16 - .3) * 10.6, 2.8, Math.cos(c.tl * .16 - .3) * 11], [0, 2.3, 0]); T.render(c);
  };
}
```
