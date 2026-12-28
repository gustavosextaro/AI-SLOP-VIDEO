# 3D de poucos polígonos

Visual de console dos anos 90, dentro da superfície de pixels. `D` é o mundo 3D: no `low-poly-retro` ele vem de `k.palco()`; em outro formato de pixels, de `motor.criar3d(k.S)`. Para superfícies lisas, use [desenho-3d-liso.md](desenho-3d-liso.md).

- **Eixos:** x para a direita, y para cima, z em direção à câmera. O chão costuma ficar em y = 0.
- **Unidades livres:** o mascote tem cerca de 2,2 de altura. **Ângulos** em radianos, ordem `[x, y, z]`.
- Crie objetos **uma vez**, fora de `desenhar`. Em `desenhar`, mude só `pos`, `rot`, `esc` e `visivel`, sempre a partir de `c.t`.
- **Câmera:** `D.cam` = `{ pos, alvo, fov, rola, sx, sy }`. `fov` em graus; `rola` inclina; `sx, sy` é onde o alvo cai no quadro.
- **Luz:** `D.luz` = `{ dir, sol, ceu, chao, pontos, raio, centro }`. `dir` aponta para o sol; `sol`, `ceu` e `chao` são cores de 0 a 1; `raio` e `centro` dizem que área recebe sombra. Luz local: `D.luz.pontos.push({ pos: [0, 1, 1], cor: [255, 120, 50], forca: 1, raio: 3 })`.
- **Névoa:** `D.nevoa` = `{ cor: [r, g, b], de, ate }`, distâncias da câmera.
- `D.cena` é o nó raiz. `D.triangulos` conta o último quadro (até uns 6 mil é rápido). `D.grade` é o tranco dos vértices (0 desliga) e `D.dither` a força da retícula.

```js preparo
const D = motor.criar3d(k.S), { G, mat } = D;
D.cam.pos = [0, 2, 8]; D.cam.alvo = [0, 1, 0];
const no = D.cena.malha(G.caixa(), mat('#d9793f'), [0, 1, 0]);
```

## Mundo

### `D.render()`
Desenha a cena por cima do que já está no quadro. No `low-poly-retro`, use `D.desenhar()`, que pinta o céu antes.
```js
D.render();
```

### `D.projetar(p, no)` → [x, y]
Onde um ponto aparece no quadro. Sem `no`, `p` é do mundo; com `no`, é um ponto do próprio objeto, já desenhado. Use em `alvo` de rótulo: `alvo: () => D.projetar([0, 0.5, 0], peca)`.
```js
const [px, py] = D.projetar([0, 1, 0]);
```

### `D.mundo(p, no)` → [x, y, z]
Posição no mundo de um ponto do objeto `no`, depois de desenhado.
```js
const ponta = D.mundo([0, 0.5, 0], no);
```

### `D.mat(cor, o = {})` → material
Opções: `mapa` (de `D.textura`), `rep: [u, v]` (repetição do mapa), `brilho` (0 a 1, luz própria), `alfa` (0 a 1, retícula), `duplo` (mostra os dois lados), `semNevoa`. Com `mapa`, use `'#ffffff'` para não tingir.
```js
no.mat = D.mat('#ffd166', { brilho: 0.5 });
D.render();
```

### `D.textura(cor, varia = 12, desenho, semente = 3)` → mapa
Textura de 64 × 64. `varia` é a força do ruído. `desenho` = função (x, y) → cor ou `null`, para listras e manchas.
```js
no.mat = D.mat('#ffffff', { mapa: D.textura('#8a5a3c', 18, (x, y) => (x % 8 < 2 ? '#6b4230' : null)) });
D.render();
```

### `D.celulas(borda, n = 5, larg = 1.3, s = 1)` → desenho para textura
Células arredondadas que repetem sem emenda (tecido, espuma, escamas). `n` por lado, `larg` da borda, `s` = semente.
```js
no.mat = D.mat('#ffffff', { mapa: D.textura('#ffe0b0', 8, D.celulas('#c98a4a', 5)) });
D.render();
```

### `D.amassar(g, k = 0.2, semente = 1)` → geometria
Desloca os vértices de `g` para parecer pedra, pipoca ou tronco. `k` é a força.
```js
no.geo = D.amassar(G.ico(), 0.2);
D.render();
```

### `D.juntar(...l)` → geometria
Une várias geometrias em uma. Cada item é `[geometria, função que move cada ponto]`.
```js
no.geo = D.juntar([G.caixa()], [G.ico(), p => [p[0], p[1] + 1, p[2]]]);
D.render();
```

### `D.rgb(h)` → [r, g, b]
Cor em números de 0 a 255, para a névoa e os pontos de luz.
```js
D.nevoa.cor = D.rgb('#d69b91');
D.render();
```

## Nós: `no.`

`D.cena`, um grupo ou uma malha. Campos: `no.pos`, `no.rot`, `no.esc` (listas de três), `no.visivel`, `no.mat`, `no.geo`, `no.sombra`, `no.filhos`.

### `no.malha(geo, mat, pos = [0, 0, 0], esc = 1, rot = [0, 0, 0], o = {})` → nó
Cria um objeto. `esc` é um número ou `[x, y, z]`. `o` = `{ sombra: false }` para não projetar sombra.
```js
D.cena.malha(G.ico(), mat('#7a6ad0'), [1, 1, 0], 0.5);
D.render();
```

### `no.grupo(o)` → nó
Nó vazio que leva os filhos junto. `o` = `{ pos, rot, esc }`.
```js
const g = D.cena.grupo({ pos: [-1, 1, 0], rot: [0, 0.4, 0] });
g.malha(G.caixa(), mat('#2cc7b8'), [0, 0, 0], 0.6);
D.render();
```

### `no.add(...n)` → primeiro nó
Pendura nós já criados.
```js
D.cena.add(new D.No({ geo: G.ico(), mat: mat('#ffffff'), pos: [1, 1, 0] }));
D.render();
```

### `no.escala(x, y = x, z = x)` → o próprio nó
Muda o tamanho; um número só vale para os três eixos.
```js
no.escala(1.4, 0.7);
D.render();
```

`D.No` é a classe de nó, usada só com `no.add`.

## Geometrias: `D.G.`

Todas nascem centradas na origem. `seg` é o número de lados: menos lados, mais facetado.

### `D.G.caixa()` → geometria
Cubo de lado 1.
```js
no.geo = D.G.caixa();
D.render();
```

### `D.G.ico()` → geometria
Bola facetada de raio 1, com 20 faces. A mais barata.
```js
no.geo = D.G.ico();
D.render();
```

### `D.G.esfera(seg = 8, an = 5)` → geometria
Raio 1; `an` é o número de faixas de altura.
```js
no.geo = D.G.esfera(8, 5);
D.render();
```

### `D.G.cilindro(rt = 1, rb = 1, h = 1, seg = 8, aberto = false)` → geometria
`rt` raio do topo, `rb` da base, `h` altura. `aberto` tira as tampas; combine com `duplo` no material.
```js
no.geo = D.G.cilindro(0.5, 0.7, 1.2);
D.render();
```

### `D.G.cone(r = 1, h = 1, seg = 5)` → geometria
Ponta para cima.
```js
no.geo = D.G.cone(0.6, 1.4);
D.render();
```

### `D.G.anel(R = 1, r = 0.2, seg = 12, lado = 4)` → geometria
Rosca deitada; `R` raio do anel, `r` da espessura.
```js
no.geo = D.G.anel(0.8, 0.2);
D.render();
```

### `D.G.plano(n = 1)` → geometria
Chão de lado 1, em `n` × `n` quadrados. Aumente com `esc`.
```js
D.cena.malha(D.G.plano(4), mat('#6d9a86'), [0, 0, 0], [6, 1, 6]);
D.render();
```

### `D.G.chapa(p, e = 0.1)` → geometria
Recorte plano pelo contorno `p` = `[[x, y], ...]` em sentido **anti-horário**, com espessura `e`. Serve para seta, folha e placa.
```js
no.geo = D.G.chapa([[-0.6, -0.5], [0.6, -0.5], [0, 0.8]], 0.2);
D.render();
```

### `D.G.torno(perfil, seg = 8, { ini = 0, arco = Math.PI * 2 })` → geometria
Gira o `perfil` = `[[raio, altura], ...]`, **de baixo para cima**, em volta do eixo y: vaso, garrafa, grão. `ini` e `arco` deixam uma fatia aberta para mostrar o interior.
```js
no.geo = D.G.torno([[0, -0.8], [0.6, -0.4], [0.8, 0.3], [0, 0.8]], 12);
D.render();
```
