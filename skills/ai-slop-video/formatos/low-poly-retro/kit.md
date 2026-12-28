# Kit do low-poly retrô

O que só este formato tem. Geometrias, materiais e nós: [desenho-3d.md](../../referencias/desenho-3d.md). Texto e efeitos por cima, em 270 × 480: [desenho-pixel.md](../../referencias/desenho-pixel.md). Tempo e matemática: [desenho-comum.md](../../referencias/desenho-comum.md).

Constantes: `k.TINTA`, `k.CREME`, `k.TURQ`, `k.AMAR` (cores da identidade), `k.CX` e `k.zona`. Fontes: `'s'` texto, `'b'` título, `'m'` pequena.

**Título:** `{ texto, sub, cor, de, ate }`. **Rótulo:** `{ texto, x, y, alvo, cor, de, ate }`; em `alvo`, use `() => D.projetar([x, y, z], no)`.
**Aviso:** `aviso: 'escala'` escreve ESQUEMA FORA DE ESCALA abaixo do título.

```js preparo
const D = k.palco({ nevoa: ['#e8c79a', 13, 34] });
D.cam.pos = [0, 2.5, 10]; D.cam.alvo = [0, 1.6, 0];
const bicho = k.mascote(D, { pos: [0, 0, 0] });
```

## Enquadramento

Só há dois planos seguros:

| Plano | Distância da câmera (`fov` 40) | Mascote |
|---|---|---|
| Conjunto | 9,8 a 11,6, alvo x perto de 0 | inteiro no quadro |
| Detalhe | 4,8 a 5,6, alvo no objeto | **todo** fora do quadro |

Entre um e outro o mascote sai cortado. Antes do plano-detalhe, leve-o para fora (`bicho.pos[0]` 2,4 a menos) e traga-o de volta depois; `exemplo/cena.js` faz isso com `fora`. A conferência avisa quando ele passa mais de 0,75 s cortado.
Partículas (vapor, fumaça, faíscas) ficam **atrás** do que explica: setas e marcas com z maior e cor bem diferente.

## Palco

### `k.palco(o = {})` → D
Mundo 3D com céu, luz e névoa. Crie uma vez, fora de `desenhar`. Opções: `ceu` (cores do alto ao horizonte), `nevoa` (`[cor, começa, termina]`, distâncias), `sol` (`[x, y, z]`, direção).
```js
const M = k.palco({ ceu: ['#20305c', '#c86b7a', '#ffc48a'], nevoa: ['#d69b91', 12, 30], sol: [-0.5, 0.8, 0.4] });
M.desenhar();
```

### `D.desenhar()`
Pinta o céu e a cena. Chame depois de mover tudo. `D.horizonte` (padrão 250) é a altura, em pixels, onde o céu termina. `D.mascotes` lista os personagens que a conferência vigia.
```js
D.desenhar();
```

### `D.camera(c, k)`
Câmera por quadros-chave: `[[ref, px, py, pz, ax, ay, az, fov], ...]`, posição, alvo e abertura em graus.
```js
D.camera(c, [['inicio', 0, 2.6, 11, 0, 1.7, 0, 40], ['fim', 0.3, 2.4, 10, 0, 1.7, 0, 40]]);
D.desenhar();
```

### `k.ilha(D, o = {})` → D
Ilha com grama, árvores, colinas, nuvens, flores e sol. Opções: `raio` (5.2), `livre` (raio sem mato no centro, 2.3), `arvores` (`[[x, z, tamanho], ...]`), `solPos`, e as cores `grama`, `terra`, `agua`, `colina`, `folha`, `solCor`. Depois dela, `D.nuvens` e `D.sol` podem ser animados.
```js
k.ilha(D, { grama: '#7fae5c' });
D.desenhar();
```

### `k.pedestal(D, pos, r = 0.95, h = 0.5)` → nó
Tronco para expor o objeto do tema, com raio `r` e altura `h`.
```js
k.pedestal(D, [1.4, 0, 0]);
D.desenhar();
```

## Mascote

### `k.mascote(D, o = {})` → bicho
Monta o personagem do tema. Ele mede cerca de 2,2 de altura e olha para a câmera. Crie um para cada tema: não repita o do exemplo.

| Opção | Valores |
|---|---|
| `pos`, `esc` | posição `[x, y, z]` e tamanho |
| `cor`, `barriga` | pelo e barriga |
| `focinho` | `'caixa'` (padrão), `'curto'`, `'bico'`; cor em `focinhoCor` |
| `orelhas` | `'redondas'`, `'pontudas'`, `'longas'`, `'nenhuma'` |
| `crista` | cor, para aves |
| `bracos` | `'braco'` (padrão) ou `'asa'` |
| `rabo` | `'penas'`, `'longo'`, `'curto'`, `'nenhum'` |
| `chapeu` | `'cozinheiro'`, `'explorador'`, `'nenhum'` |
| `lenco`, `pe` | cor do lenço e dos pés |
| `oculos` | `true` ou `false` |

```js
k.mascote(D, { pos: [1.5, 0, 0], cor: '#d9793f', orelhas: 'pontudas', rabo: 'longo', focinho: 'curto' });
D.desenhar();
```

### `bicho.posar(c, lista, q = {})`
Gestos ao longo do vídeo: `[[ref, gesto], ...]`. Gestos: parado, acenar, apontar, explicar, mostrar, pensar, susto, comemorar, preocupado. O bico ou a boca mexe quando há voz. `q` = `{ olhar: [lado, altura] }` em radianos. Chame uma vez por quadro, antes de `D.desenhar()`.
```js
bicho.posar(c, [['inicio', 'acenar'], ['40%', 'apontar']], { olhar: [0.3, 0] });
D.desenhar();
```

Campos: `bicho.pos`, `bicho.rot` e `bicho.visivel` são seus; `bicho.esc` é controlado por `posar`. `bicho.cabeca` é o nó da cabeça, para pendurar um acessório, e `bicho.gestos` a lista de nomes.

## Texto

### `k.pilula(x0, y0, x1, y1, c, a = 1)`
Faixa de pontas arredondadas entre dois cantos, em pixels; `a` é a opacidade.
```js
k.pilula(80, 200, 190, 224, k.TURQ);
```
