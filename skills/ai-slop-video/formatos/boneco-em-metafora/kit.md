# Kit do boneco em metáfora

O que só este formato tem. Geometrias, materiais e luz dos objetos: [desenho-3d-liso.md](../../referencias/desenho-3d-liso.md). Formas e texto por cima: [desenho-2d.md](../../referencias/desenho-2d.md). Tempo e matemática: [desenho-comum.md](../../referencias/desenho-comum.md).

Quadro de 1080 × 1920. Medidas do mundo em metros: o boneco tem 1,75 e o chão fica em y = 0. Constantes: `k.COR` = `{ fundo, chao, claro, escuro, luz, texto, apagado }`, `k.CX` (centro) e `k.zona`.
**Título:** `{ texto, cor, de, ate }`, com `\n` para duas linhas (a última na cor de destaque). Use pouco.
**Sons próprios:** `chave` (luz do palco; `f`), `calor` (acorde da virada; `dur`).

Ordem em `desenhar`: pose dos bonecos, posição dos objetos, câmera, `D.quadro()`, depois luz e texto.

```js preparo
const D = k.palco(), b = k.boneco(D);
```

## Mundo

### `k.palco(o = {})` → D
Palco escuro com facho de luz. Crie uma vez, fora de `desenhar`. Devolve o mundo 3D da superfície, com `D.quadro`. Opções: `chao` (cor; `null` tira o chão), `fundo` (lista de cores de cima para baixo), `foco` (`{ pos, alvo, angulo }` da luz principal), `sol` (direção), `ceu` (cor da luz que preenche as sombras), `raio` (área com sombra em volta do centro, em metros).
```js
const M = k.palco({ foco: { alvo: [1, 0, 0], angulo: 20 } });
M.quadro();
```

### `D.quadro()`
Pinta o fundo e a cena. Chame depois de mover bonecos, objetos e câmera.
```js
D.cam.pos = [0, 1.6, 7];
D.quadro();
```

## Gente

### `k.boneco(D, o = {})` → b
Manequim de corpo contínuo. Opções: `cor`, `faixa` (cor do lenço no pescoço), `largura` (1 = normal), `escala` (criança 0.65, gigante 1.6), `leve` (menos pontos, para figurantes), `rug`, `brilho`.

O que ele devolve: `b.pose(P)` põe o corpo na pose; `b.mostrar(v)`; `b.mao(0)` e `b.mao(1)`, `b.entreMaos()`, `b.cabeca()`, `b.peito()` dão pontos do mundo para prender objetos, sempre depois de `b.pose`.
```js
const crianca = k.boneco(D, { cor: '#d8896a', faixa: '#ffb04a', escala: 0.65 });
crianca.pose(k.pose('oferece', 1, { pos: [0.9, 0, 0], vira: -1.2 }));
const presente = D.cena.malha(D.G.esfera(), D.mat('#ffb04a', { brilho: 1 }), [0, 0, 0], 0.1);
presente.pos = crianca.entreMaos();
D.quadro();
```

### `k.multidao(D, n, o = {})` → { bonecos, pose }
`n` figurantes leves, com alturas um pouco diferentes. `cor` nas opções. `pose(fn)` recebe `fn(i, n)` e espera a pose de cada um; `null` esconde. Até uns 14 sem pesar.
```js
const M = k.multidao(D, 5);
M.pose(i => k.pose('parado', i, { pos: [i * 0.7 - 1.4, 0, -1], vira: 0.2 * i }));
D.quadro();
```

## Corpo

### Campos de uma pose
| Campo | O que é |
|---|---|
| `pos`, `vira` | onde pisa e para onde olha (0 = câmera, `Math.PI / 2` = direita) |
| `quadril`, `recuo`, `lado` | altura do quadril (0.935 em pé), para trás (negativo), para o lado |
| `inclina`, `curva`, `torce`, `gira` | tronco: tombar à frente, arredondar as costas, dobrar de lado, rodar os ombros |
| `cabeca` | `[baixar, virar, tombar]` em radianos |
| `maos` | esquerda e direita: `[fora, cima, frente]` a partir do ombro, `{ chao: [x, y, z] }` a partir de `pos` ou `{ mundo: [x, y, z] }` num ponto exato |
| `pes` | `[x, y, z, ponta]` a partir de `pos` ou `{ mundo, pitch }` |
| `cotovelo`, `joelho`, `polos` | o quanto abrem para fora; `polos` empurra cada cotovelo |

### `k.pose(nome, t = 0, muda = {})` → pose
Poses prontas, com respiração a partir de `t`: `parado`, `olha-cima`, `pensa`, `comemora`, `cansado`, `desanima`, `senta`, `ajoelha`, `empurra`, `carrega`, `aponta`, `oferece`, `alcanca`, `abraca`. `muda` troca campos.
```js
b.pose(k.pose('comemora', 2, { vira: 0.4 }));
D.quadro();
```

### `k.misturar(A, B, u)` → pose
Meio do caminho entre duas poses. Mãos e pés presos ao mundo também se misturam.
```js
b.pose(k.misturar(k.pose('parado'), k.pose('ajoelha'), 0.6));
D.quadro();
```

### `k.sequencia(t, lista, d = 0.45)` → pose
Lista `[instante, pose]`. A troca leva `d` segundos e termina no instante. É o jeito mais simples de encenar.
```js
b.pose(k.sequencia(2.8, [[0, k.pose('parado')], [3, k.pose('desanima')], [5, k.pose('senta')]]));
D.quadro();
```

### `k.pular(u, o = {})` → pose
Salto inteiro com `u` de 0 a 1: agacha, sobe, cai, amortece. Opções: `altura`, `pos`, `para` (onde cai), `vira`, `bracos` (1 = estica tudo).
```js
b.pose(k.pular(0.5, { altura: 0.6, vira: 0.5 }));
D.quadro();
```

### `k.pegadas(de, ate, passo = 0.36)` → pontos
Onde cada pé pisa, em linha reta. Para escada, escreva a lista à mão, um ponto por degrau.
```js
const rota = k.pegadas([-1.5, 0, 0], [1.5, 0, 0]);
```

### `k.andar(rota, u, o = {})` → pose
Caminhada sobre pegadas; `u` é quantos passos já deu. O pé de apoio fica preso e o corpo sobe degraus. Opções: `bracos` (balanço), `vira`, `par` (1 começa com o outro pé), `muda` (campos por cima, para andar carregando).
```js
b.pose(k.andar(k.pegadas([-1.5, 0, 0], [1.5, 0, 0]), 3.5, { muda: { maos: k.pose('carrega').maos } }));
D.quadro();
```

## Luz

### `k.halo(D, p, raio, cor = COR.luz, forca = 1)`
Clarão em volta de um ponto do mundo. Para iluminar os corpos também, acrescente uma luz em `D.luz.pontos`, um pouco à frente do objeto.
```js
k.halo(D, [0.6, 1.4, 0], 0.8);
```

### `k.facho(D, de, ate, raio = 1, forca = 0.16, cor = '#ffe9c8')`
Cone de luz no ar, de um ponto alto até um círculo no chão.
```js
k.facho(D, [0, 6, 0], [0, 0, 0], 1.2, 0.4);
```

### `k.poeira(t, o = {})`
Pontos de poeira na luz. Opções: `n`, `cor`, `forca`, `sobe`.
```js
k.poeira(1, { forca: 0.9 });
```

### `k.apagar(v, cor = '#05060a')`
Escurece a imagem inteira; 1 apaga. É a passagem de tempo: apague em 0,1 s, troque a cena, acenda.
```js
k.apagar(0.6);
```

## Texto

### `k.contagem(rotulo, n, o = {})`
Rótulo miúdo e número no alto. Opções: `x`, `y`, `alfa`, `pulso` (0 a 1, cresce na troca).
```js
k.contagem('MÊS', 4);
```

### `k.lado(texto, x, o = {})`
Nome curto no chão, sob cada boneco. Opções: `y`, `cor`, `alfa`.
```js
k.lado('SOZINHO', 300);
```
