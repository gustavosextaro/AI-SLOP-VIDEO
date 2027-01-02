# Terror e suspense

Medo é o que falta ver. Mostre pouco, tarde, e no canto. O susto barato gasta o vídeo; a espera constrói.

- Escuro com forma: 80% do quadro abaixo de 15% de brilho, mas com uma leitura clara (porta, silhueta, olho). Preto total não assusta, só esconde.
- Uma fonte de luz com motivo (corredor, tela, vela, geladeira aberta), tremendo por ruído, nunca por seno.
- Câmera devagar demais para a frente, 1 a 2 graus torta, e um corte seco no meio do movimento.
- Regra de três: normal, quase normal, errado. O detalhe errado aparece no fundo antes de o texto falar dele.
- Som: tire a música meio segundo antes. `coracao`, `porta`, `estatica`, `passo` longe, `grave`. Silêncio também é efeito.
- Humor de terror (tema banal com linguagem de filme): leve o gênero a sério. A piada é a seriedade.
- Texto: letra fina, espaçada, que falha ou fica tempo demais. Fonte de Halloween só em paródia.

Com bonecos de bloco, a receita de luz, corredor e vulto está em [blocos.md](blocos.md#escuro-que-se-lê).

```js
// receita: corredor que respira
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 48, longe: 60, foto: { exposicao: 1.25, contraste: 1.12, saturacao: .72, temperatura: -.12, vinheta: .7, grao: .11, aberracao: .7, altas: [1, 1.02, .96], baixas: [.004, .012, .016], brilho: { forca: .4, raio: .8, limiar: .8 }, raios: { pos: [0, 1.3, -13], forca: .9, alcance: .8, limiar: .5, cor: '#c8dcc8' } } });
  T.estudio({ fundo: ['#0b1012', '#070a0b', '#020303'], forca: .5 }); T.cena.fog = new THREE.FogExp2('#0b1210', .085);
  const papelPar = palco.pintar(512, 512, (g, w, h) => { g.fillStyle = '#7d7a5c'; g.fillRect(0, 0, w, h); for (let x = 0; x < 8; x++) { g.fillStyle = x % 2 ? '#736f52' : '#858263'; g.fillRect(x * 64, 0, 64, h); for (let y = 0; y < 8; y++) { g.fillStyle = '#5c5a42'; g.beginPath(); g.ellipse(x * 64 + 32, y * 64 + (x % 2) * 32, 10, 18, 0, 0, 7); g.fill(); g.fillRect(x * 64 + 31, y * 64 + (x % 2) * 32, 2, 40); } } const r = palco.acaso(2); for (let i = 0; i < 40; i++) { const q = g.createRadialGradient(r() * w, h, 0, r() * w, h - r() * 120, 60 + r() * 140); q.addColorStop(0, '#1c1a1055'); q.addColorStop(1, '#1c1a1000'); g.fillStyle = q; g.fillRect(0, 0, w, h); } });
  const mp = new THREE.MeshStandardMaterial({ map: T.textura(papelPar, { repete: [1, 1] }), roughness: .85, normalMap: T.material('reboco', {}).normalMap, normalScale: new THREE.Vector2(.5, .5) }), md = T.material('madeira', { cor: '#4a3626' });
  const caixas = [[], []]; for (const s of [-1, 1]) { caixas[0].push([new THREE.BoxGeometry(.1, 2.8, 26), null, [s * 1.05, 1.4, -8]]); caixas[1].push([T.caixa(.06, .7, 26, .02), null, [s * .99, .35, -8]], [T.caixa(.1, .07, 26, .02), null, [s * .98, .72, -8]]); for (let i = 0; i < 6; i++) caixas[1].push([T.caixa(.07, 2.1, .95, .02), '#6b5140', [s * .985, 1.05, 1 - i * 3 - (s > 0 ? 1.4 : 0)]], [T.caixa(.1, 2.25, .1, .02), '#2c2018', [s * .98, 1.12, 1.52 - i * 3 - (s > 0 ? 1.4 : 0)]], [T.caixa(.1, 2.25, .1, .02), '#2c2018', [s * .98, 1.12, .48 - i * 3 - (s > 0 ? 1.4 : 0)]], [new THREE.SphereGeometry(.035, 12, 9), '#c8a860', [s * .92, 1, 1.35 - i * 3 - (s > 0 ? 1.4 : 0)]]); }
  const corredor = new THREE.Group(); T.cena.add(corredor); T.malha(T.fundir(caixas[0], { uv: 1.1 }), mp, corredor); T.malha(T.fundir(caixas[1], { uv: 1.4 }), md, corredor);
  const chao = T.malha(T.uvMundo(new THREE.BoxGeometry(2.2, .1, 26), 1.3), T.material('madeira', { cor: '#3a2a20', rugoso: .55 }), corredor); chao.position.set(0, -.05, -8); const teto = T.malha(new THREE.BoxGeometry(2.2, .1, 26), T.material('reboco', { cor: '#55543f' }), corredor); teto.position.set(0, 2.85, -8);
  const tapete = T.malha(T.uvMundo(new THREE.BoxGeometry(.85, .02, 24), .6), T.material('tecido', { cor: '#5a1f1e' }), corredor); tapete.position.set(0, .01, -8);
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#b8d4b4').multiplyScalar(1.5) })); fundo.position.set(0, 1.4, -20); T.cena.add(fundo);
  const luzF = new THREE.SpotLight('#cfe6c8', 60, 30, .5, .7, 1.1); luzF.position.set(0, 1.9, -19.5); luzF.target.position.set(0, .5, 0); luzF.castShadow = true; luzF.shadow.mapSize.set(1024, 1024); luzF.shadow.bias = -.002; T.cena.add(luzF, luzF.target);
  const lamp = [-1, -7].map(z => { const m = T.malha(new THREE.SphereGeometry(.12, 20, 14), new THREE.MeshStandardMaterial({ color: '#eee', emissive: '#ffd9a0' })); m.position.set(0, 2.62, z); m.castShadow = false; const l = new THREE.PointLight('#ffd09a', 1, 7, 1.6); l.position.set(0, 2.35, z); T.cena.add(l); return { m, l }; });
  const vulto = T.boneco({ altura: 1.95, corpo: 'palito', cor: '#050505', calca: '#050505', pele: '#050505', sapato: '#050505', cabelo: null, pernas: 1.5, braco: 1.75, cabeca: .72, orelhas: false }); vulto.grupo.scale.set(1.05, 1.95, 1); vulto.grupo.position.set(.12, 0, -12); vulto.partes.forma.children.forEach(x => x.material.map && (x.visible = false));
  return c => {
    const t = c.tl, q = i => Math.max(0, (palco.ruido(t * 7, i * 7) > .22 ? .15 : 1) * (.85 + palco.ruido(t * 21, i) * .3)), apaga = t > 1.9 && t < 2.35 ? 0 : 1; // no escuro, algo chega mais perto
    lamp.forEach((l, i) => { const k = q(i) * apaga * (i ? 1 : .8); l.l.intensity = k * 4; l.m.material.emissiveIntensity = k * 3; });
    vulto.grupo.position.z = t < 1.2 ? -40 : t < 2.35 ? -12 : -5.2; vulto.quadro(t, { pose: 'neutro', para: { tronco: [4, 0, 0], cabeca: [0, 38, 0] }, u: t > 2.35 ? 1 : 0, vivo: 0 });
    corredor.scale.x = 1 + Math.sin(t * 1.4) * .035; T.foto.grao = .1 + (apaga ? 0 : .06);
    const m = palco.mao(c.t, .03, .8); T.olhar([m.x, 1.32 + m.y, 2.6 - t * .32], [m.x * .5, 1.18, -8], .022 + m.giro); T.render(c);
  };
}
```
