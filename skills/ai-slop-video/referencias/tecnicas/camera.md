# Câmera de cinema

Cada plano faz UMA coisa: apresenta, mostra emoção, mostra objeto, dá escala. Se dois planos seguidos têm o mesmo tamanho e ângulo, um sobra.

- **Tamanhos:** aberto (lugar), médio (relação), close (sentimento), detalhe (objeto que carrega a trama). Pule pelo menos um tamanho a cada corte.
- **Lente em 9:16:** `lente` é o ângulo vertical. Largura visível = altura visível × 0,56. Abertas (45 a 60) para lugar apertado e exagero; longas (18 a 28) para rosto e produto.
- **Quase todo plano anda:** avanço de 5% a 12% com começo e fim suaves. Parado só para dar peso.
- **Movimentos com sentido:** avançar = perceber; recuar = solidão ou revelação; subir = liberdade ou insignificância; de baixo = poder; de cima = destino; na mão = nervoso (`palco.mao`).
- **Movimentos que carregam o plano inteiro:** ponto de vista de quem vive a cena (mãos entrando pela borda, respiração no enquadramento); mergulho por escalas, sem corte (cidade → janela → xícara → bolha); recuo para fora da moldura, que revela onde a imagem estava; câmera parada com o mundo correndo atrás de uma janela; subida vertical que mostra a altura, a que mais aproveita o 9:16.
- **Cortes:** corte no meio do movimento; corte por forma (a lua vira prato); corte por luz; varrida (`borrao: 4` e giro rápido). Fade só para passagem de tempo.
- **Foco que troca:** mude `T.foto.foco.alvo` do primeiro plano para o fundo na hora em que a atenção muda.
- **Continuidade:** quem olha para a direita continua olhando para a direita no plano seguinte; o objeto fica na mesma mão.
- **Um cenário, muitos planos:** crie o palco 3D uma vez e troque câmera, hora e poses por instante. É mais rápido de render e mais coerente que montar tudo de novo:

```js
// receita: quatro planos num só cenário
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 30, longe: 200, foto: { foco: { alvo: [0, 1, 0], abertura: 1 }, saturacao: 1.12 } });
  const ceu = T.ceu({ hora: 'amanhecer', direcao: 155, area: 8, nevoa: [10, 70], nuvens: .6 }), r = palco.acaso(9);
  const g = new THREE.PlaneGeometry(120, 120, 120, 120), p = g.attributes.position, alt = (x, z) => palco.fbm(x * .05, z * .05, 2) * 7 * palco.clamp((Math.hypot(x, z) - 3) / 14); for (let i = 0; i < p.count; i++) p.setZ(i, alt(p.getX(i), -p.getY(i))); g.computeVertexNormals(); const chao = T.malha(g, T.material('grama', { cor: '#8b9a4e', repete: 40 })); chao.rotation.x = -Math.PI / 2;
  const tufo = T.fundir([...Array(7)].map((_, i) => [new THREE.ConeGeometry(.014, .3 + (i % 3) * .09, 3), ['#7f9440', '#a9b257', '#c9bd6b'][i % 3], [(i - 3) * .035, .16, (i % 2) * .04], [i * 5 - 10, 0, (i - 3) * 9]])); T.repetir(tufo, new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), [...Array(2600)].map(() => { const a = r() * 6.28, d = .7 + r() * r() * 22, x = Math.cos(a) * d, z = Math.sin(a) * d; return { x, z, y: alt(x, z), giro: r() * 360, tam: .7 + r() * .9 }; }));
  const ela = T.boneco({ corpo: 'gota', cor: '#c23a4b', cabelo: 'rabo', corCabelo: '#2a1a16', chapeu: 'lenco', corChapeu: '#efe0b8', semente: 3 }), pipa = new THREE.Group(); T.cena.add(pipa);
  const losango = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, .7, 0, -.5, 0, .06, 0, -.8, 0, 0, .7, 0, 0, -.8, 0, .5, 0, .06]), 3)); losango.computeVertexNormals(); T.malha(losango, new THREE.MeshStandardMaterial({ color: '#f0b033', side: THREE.DoubleSide, roughness: .7 }), pipa); const lacos = [...Array(7)].map((_, i) => { const m = T.malha(T.caixa(.2, .07, .01, .004), new THREE.MeshStandardMaterial({ color: i % 2 ? '#c23a4b' : '#2f7d86' }), pipa); return m; });
  const linha = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#fff6e0' })); T.cena.add(linha);
  const PL = [ // posição e alvo no começo e no fim de cada plano, lente e foco
    { a: [5, .6, 12], b: [3.6, 1, 10.5], A: [0, 2.4, 0], B: [0, 2.6, 0], l: 40, f: [0, .8, 0] }, // aberto: o lugar
    { a: [.75, .5, 2.5], b: [.6, .62, 2.1], A: [0, .72, 0], B: [0, .78, 0], l: 26, f: [0, .8, .15] }, // close: o que ela sente
    { a: [.3, .2, 1.6], b: [.2, .35, 1.4], A: [.6, 3.2, -2], B: [.7, 3.5, -2], l: 50, f: [1.2, 4.2, -3] }, // de baixo: o que ela vê
    { a: [1.6, 6.2, .4], b: [2.2, 9.5, 1.6], A: [0, .4, -.3], B: [0, .2, 0], l: 34, f: [0, .6, 0] }, // de cima: ela no mundo
  ];
  return c => {
    ceu.quadro(c.t); const n = PL.length, k = Math.min(n - 1, Math.floor(c.p * n)), u = palco.suave(c.p * n - k), P = PL[k], v = i => palco.ruido(c.t * .9, i);
    pipa.position.set(1.2 + v(1) * .9, 4.3 + v(2) * .7, -3); pipa.rotation.set(-.5 + v(3) * .4, .2 + v(4) * .6, -.25 + v(5) * .6); lacos.forEach((m, i) => { m.position.set(Math.sin(c.t * 5 - i * .8) * .07 * (i + 1), -.95 - i * .2, 0); m.rotation.z = Math.sin(c.t * 5 - i) * .7; });
    ela.quadro(c.t, { pose: { bE: [120, 14, 30], bD: [104, 6, 56], tronco: [-8, 0, 0], cabeca: [-26, 0, 0] }, rosto: k === 1 ? 'feliz' : 'neutro', olhar: [.3, .7] }); ela.grupo.rotation.y = 2.8 - (k === 1 ? 2.2 : 0);
    const m = ela.partes.maoD.getWorldPosition(new THREE.Vector3()), q = pipa.position; linha.geometry.dispose(); linha.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(m, new THREE.Vector3((m.x + q.x) / 2, (m.y + q.y) / 2 - .6, (m.z + q.z) / 2), q), 30, .006, 4);
    T.camera.fov = P.l; T.foto.foco.alvo = P.f; const L = (a, b) => a.map((x, i) => palco.lerp(x, b[i], u)); T.olhar(L(P.a, P.b), L(P.A, P.B)); T.render(c);
  };
}
```
