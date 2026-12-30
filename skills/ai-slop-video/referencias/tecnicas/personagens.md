# Personagens que atuam

Gente se apega a quem quer alguma coisa. Antes de animar, escreva em cada plano: o que ele quer, o que sente, o que o corpo faz.

- Ficha do elenco (e nunca mude no meio): silhueta reconhecível em preto, uma cor só dele, um traço (cabelo, chapéu, óculos), um jeito de se mexer.
- Ordem da reação: olhos, depois cabeça, depois corpo, com 2 a 4 quadros entre um e outro. Antes de um gesto grande, um pequeno na direção contrária. Depois dele, sobra e acomoda.
- Expressão muda no corte ou em até 0,2 s, com uma piscada no meio. Olhar é direção: aponte `olhar` e a cabeça para o que importa.
- Ninguém fica parado: respira, troca o peso, mexe a mão. Mas só um atua por vez; os outros reagem.
- `T.boneco` monta, faz pose e rosto (tabela no fim). Para fugir do padrão: `corpo` com o seu perfil `[[raio, altura], ...]`, `formaCabeca`, `material`, `cabelo` e `chapeu` como funções, `extras`. Bicho, objeto, comida ou monstro: escreva uma ficha e use `palco.personagem` ([personagem.md](../personagem.md)).
- Em 2D, veja a corredora de ilustracao.md. O resultado não pode lembrar personagem, jogo ou brinquedo de marca.

```js
// receita: diálogo com reação
async (raiz, palco) => {
  const T = await palco.tres(raiz, { lente: 24, foto: { foco: { alvo: [0, 1, 0], abertura: 1, maximo: 26 }, saturacao: 1.15 } });
  const ceu = T.ceu({ hora: 'tarde', direcao: -40, area: 4, nevoa: [8, 40], nuvens: .5 });
  T.malha(new THREE.CircleGeometry(40, 48), T.material('calcada', { cor: '#c9a27c', repete: 26 })).rotation.x = -Math.PI / 2;
  const muro = T.malha(T.uvMundo(T.caixa(9, 1.5, .4, .05), 1.6), T.material('reboco', { cor: '#d98a5e' })); muro.position.set(0, .75, -1.6);
  const r = palco.acaso(2), folhas = T.fundir([...Array(420)].map((_, i) => [new THREE.SphereGeometry(.05 + r() * .05, 7, 5), ['#4f7f3f', '#6d9a45', '#8ab04c', '#e8587a'][i % 9 === 0 ? 3 : i % 3], [r() * 9 - 4.5, 1.45 + r() * .3 - Math.max(0, r() - .7) * 1.6, -1.42 + r() * .25], null, [1, .55, 1]])); T.malha(folhas, new THREE.MeshStandardMaterial({ roughness: .9 }));
  const oculos = b => { const m = new THREE.MeshStandardMaterial({ color: '#20222c', roughness: .3 }); for (const s of [-1, 1]) { const o = T.malha(new THREE.TorusGeometry(.062, .009, 12, 36), m, b.partes.forma); o.position.set(s * .072, .006, .176); o.rotation.y = s * .32; } T.malha(new THREE.CylinderGeometry(.007, .007, .04), m, b.partes.forma).position.set(0, .014, .19); };
  const ana = T.boneco({ corpo: 'sino', cor: '#e8b32f', cabelo: 'cachos', corCabelo: '#2c1a1a', pele: '#9a5f3c', semente: 4, altura: 1.02 }), beto = T.boneco({ corpo: 'funil', cor: '#2f7d86', cabelo: 'topete', corCabelo: '#c2552d', pele: '#f0c39c', largura: 1.1, altura: 1.2, semente: 9, extras: oculos });
  ana.grupo.position.set(-.36, 0, .1); ana.grupo.rotation.y = .75; beto.grupo.position.set(.36, 0, -.1); beto.grupo.rotation.y = -.7;
  const carta = T.malha(T.caixa(.2, .14, .012, .005), new THREE.MeshStandardMaterial({ color: '#fdf6e4' }), ana.partes.maoD); carta.position.set(0, -.06, .05);
  return c => {
    const t = c.tl, e = (a, d = .25) => palco.ease(palco.clamp((t - a) / d)); ceu.quadro(c.t);
    // ela mostra a carta (0,5) · ele olha a carta (0,9), entende (1,4), recua (1,55) · ela ri do susto (2,3)
    ana.quadro(c.t, { pose: 'neutro', para: { bD: [96 - e(2.3) * 30, 6, 12], tronco: [6 - e(2.3) * 14, 0, 0], cabeca: [-6 - e(2.3) * 12, 0, 0] }, u: palco.mola((t - .45) / .5), rosto: 'esperto', rostoPara: 'feliz', uRosto: e(2.3, .15), olhar: [.35, .25], fala: t > .5 && t < 1.2 ? 1 : 0 });
    beto.quadro(c.t, { pose: 'pensa', para: t < 1.55 ? { ...{ bE: [40, -10, 96], bD: [66, -6, 128] }, tronco: [12, 0, 0], cabeca: [14, 0, 0] } : 'susto', u: t < 1.55 ? e(1) : palco.mola((t - 1.55) / .45), rosto: 'desconfiado', rostoPara: 'susto', uRosto: e(1.4, .1), olhar: [-.4 * e(.85, .12), -.45 * e(.85, .12)] });
    beto.grupo.position.x = .36 + .08 * palco.mola((t - 1.55) / .5); T.foto.foco.alvo = t < 1.4 ? [-.42, .9, .1] : [.5, 1.1, -.1];
    const m = palco.mao(c.t, .02); T.olhar([m.x + .16, 1.02 + m.y, 6.7 - c.p * .4], [.02, .78, 0]); T.render(c);
  };
}
```

## `T.boneco`: tudo o que ele aceita
```js
const ela = T.boneco({ altura: 1, corpo: 'gota', cor: '#d94f30', calca: '#3b3f58', pele: '#a8683f', sapato: '#2b2622', manga: '#fff', mangaCurta: true,
  cabelo: 'cachos', corCabelo: '#2a1d18', chapeu: 'palha', corChapeu: '#caa45a', cabeca: 1, largura: 1, pernas: 1, braco: 1, // proporções: mude para fugir do padrão
  rosto: { olho: 'bola', tam: 1.2, afasta: 1, alto: 0, corOlho: '#3a2a20', nariz: '#c98', sobrancelha: '#222' }, semente: 1 });
ela.grupo.position.set(0, 0, 0); ela.virar(x, z);  // vira para um ponto do chão
ela.quadro(c.t, { pose: 'neutro', para: 'susto', u: 0.6, rosto: 'feliz', rostoPara: 'medo', uRosto: 0.6, olhar: [0.5, 0.2], anda: 1, corre: 0, fala: c.fala, vivo: 1 });
```
- **corpo:** `feijao gota sino funil palito`, ou `[[raio, altura], ...]` de 0 a 1.
- **cabelo:** `curto topete cachos longo coque rabo trancas tigela`. **chapeu:** `palha gorro cartola bone coroa cone lenco`.
- **pose:** `neutro acena aponta comemora encolhe susto pensa triste bravo segura ergue empurra senta ajoelha cai olhaCima deita`; ou a sua, em graus: `{ bE: [frente, lado, cotovelo], bD, pE: [frente, lado, joelho], pD, tronco: [frente, lado, giro], cabeca: [frente, lado, giro], y }` (E/D = esquerda/direita; `y` em alturas do boneco).
- **rosto:** `neutro feliz triste choro medo susto bravo desconfiado esperto determinado dormindo`; ou números: `{ abre, pupila, sob, bravo, boca, fala, larga, cora, lagrima, dentes, torta }`.
- **olho:** `bola ponto oval`. `material: (cor, parte) => ...` troca o acabamento (massinha, madeira, metal).
- **peças para prender coisas:** `ela.partes` tem `grupo quadril tronco cabeca` e, de cada lado (E, D), `ombro cotovelo mao perna joelho`; ponha chapéu, bolsa ou objeto na mão com `.add(malha)`.

**Os valores padrão fazem sempre o mesmo boneco.** Em cada vídeo, decida um elenco com proporção própria (cabeça enorme e pernas de palito? corpo de sino sem pescoço? gigante de cabeça minúscula?), troque `material`, olho e roupa com `extras`, e veja se a silhueta em preto seria reconhecida. Vídeos seguidos com o mesmo tipo de boneco parecem o mesmo vídeo.

**Mãos.** A mão do boneco é uma bola de propósito, e funciona de médio para longe. Se a história pede um close em que a mão segura, aponta ou entrega, modele aquela mão para o plano: palma achatada, quatro dedos em cápsula e polegar, presos em `partes.maoE` ou `partes.maoD`. Corda, fio ou vara que sai da mão não pode cruzar o rosto de quem segura: passe por trás do ombro ou mude o lado da câmera.
