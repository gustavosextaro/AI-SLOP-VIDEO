# Kit do teste de zero a cem

O que só este formato tem. Geometrias, materiais e luz: [desenho-3d-liso.md](../../referencias/desenho-3d-liso.md). Simulação e eventos: [simulacao.md](../../referencias/simulacao.md). Formas e texto por cima: [desenho-2d.md](../../referencias/desenho-2d.md).

Quadro de 1080 × 1920. No mundo, o objeto testado tem perto de 1,4 de largura e o tampo do suporte fica em y = 0. Constantes: `k.COR`, `k.NIVEL` (cinco tons `{ cor, calda, viva }`, do 0% ao 100%), `k.CX`, `k.zona`.
**Sons próprios:** `aco`, `pedra`, `ploft` (`f` = tom em Hz).

```js preparo
const D = k.estudio(), b = k.corpo(D, { detalhe: 5 });
```

## O teste inteiro

### `k.teste(D, o)` → T
Cria um corpo e uma simulação por nível. Monte o cenário e os obstáculos antes de chamar.

- `niveis`: lista de números ou `{ valor, mole, cor, calda, dura, rug, metal }`. `mole` vai de 0 (rígido) a 1 (escorre) e, se faltar, é `valor / 100`. Qualquer campo de `k.simulacao` também pode mudar por nível.
- `forma` (nome ou partes, padrão `'pudim'`), `detalhe` (cubinhos no lado maior, padrão 11; mais que 14 fica lento), `dura` (segundos por rodada), `rotulo` (nome do parâmetro), `texto` (função do nível → número escrito), `bolas`, `fisica` (opções de `k.simulacao` iguais em todos os níveis), `camera` (função `(c, i, u)`; use só para enquadrar, nunca para mudar entre rodadas).

Devolve `partes`, `simulacoes` e `efeitos` para a cena, `desenhar(c)`, `rotulo(c)`, `qual(c)` (rodada atual) e `niveis`. As partes e simulações se chamam `n0`, `n1`...; os eventos são `n0.pouso`, `n0.bola` (a bola encosta em algo) e `n0.quique` (a bola bate num apoio).
```js
const T = k.teste(D, { niveis: [0, 100], forma: 'cubo', detalhe: 5, rotulo: 'CUBO MOLE' });
const partes = T.partes;
```

## Cenário

### `k.estudio(o = {})` → D
Luz de estúdio, piso sem horizonte e suporte. Opções: `suporte` = `'prato'`, `'vazado'` (tampo com furo no meio e pernas, para ver o que atravessa), `'coluna'`, `'mesa'` ou `null`; `cor` e `detalhe` do suporte (`detalhe: null` tira o friso); `raio` do prato; `furo` (raio do furo, 0.48); `fundo` (cor `#rrggbb`); `piso` (altura do chão). `D.quadro()` pinta tudo; `D.apoios` guarda o que o corpo sente; `D.piso` devolve a altura do chão em uso (útil para pousar um objeto nele).
```js
const M = k.estudio({ suporte: 'coluna', cor: '#e9dfd2' });
M.quadro();
```

### `D.quadro()`
Pinta o fundo e a cena. Chame depois de mover os objetos.
```js
D.cam.pos = [0, 4, 7];
D.quadro();
```

### `k.obstaculo(D, tipo, o = {})` → apoio
Objeto visível que também bloqueia o corpo e as bolas. Tipos e medidas: `'bola'` (`r`), `'cilindro'` (`r`, `h`; `pos` é o centro do tampo), `'caixa'` (`w`, `h`, `d`), `'barra'` (`a`, `b`, `r`) e `'anel'` (`R`, `r`). Opções: `pos`, `cor`, `metal`, `rug`, `atrito`, `quica`. `move`, uma função de segundos da rodada → `[x, y, z]`, faz prensa, porta ou martelo.
```js
k.obstaculo(D, 'caixa', { w: 2, h: 0.3, d: 2, pos: [0, 2.4, 0], move: t => [0, -Math.min(1.5, t * 0.6), 0] });
D.quadro();
```

## Objeto

### `k.forma(D, nome)` → partes
Prontas: `'pudim'`, `'cubo'`, `'bola'`, `'capsula'`, `'rosquinha'`, `'estrela'`. Devolve `[{ geo, papel }]`, apoiadas em y = 0; `papel: 'calda'` recebe a segunda cor. Para forma própria, passe uma lista igual em `forma`; juntas, as partes precisam formar um volume fechado.
```js
const P = k.forma(D, 'estrela');
```

### `k.refinar(g, max = 0.09)` → geometria
Divide faces grandes até nenhuma aresta passar de `max`. Necessário em caixa, chapa e outras formas planas, senão elas não têm onde amassar.
```js
const tijolo = k.refinar(D.G.caixaRedonda(1.4, 0.6, 0.8, 0.08));
```

### `k.corpo(D, o = {})` → b
Malha que acompanha a simulação. Opções: `forma`, `cor`, `calda`, `rug`, `metal`, `detalhe`. Devolve `grade` (para `k.simulacao`), `nos`, `mostrar(v)` e `por(x)`, que veste a malha com o estado `c.sim.nome.x`.
```js
const E = k.corpo(D, { forma: 'rosquinha', cor: '#ff8fb0', detalhe: 5 });
E.mostrar(true);
D.quadro();
```

### `k.simulacao(corpo, o)` → definição
Para `simulacoes` na cena; `corpo` é o `grade` de `k.corpo`. O estado traz `x` (pontos do corpo) e `b` (centros das bolas, em sequência). Opções:

- `mole` (0 a 1) ou `rigidez` (valor direto: 500 gelatina firme, 70 pudim, 6 creme, 0.1 calda), `grosso` (0 a 0.2: quanto a massa freia por dentro), `densidade`.
- `pos`, `vira`, `vel` de partida e `em` (segundo em que se solta).
- `bolas`: `{ pos, r, massa, em, vel }`. O pudim pronto tem massa perto de 1,2.
- `apoios` (use `D.apoios`), `gravidade` (13), `atrito` (0.5), `atritoBola` (0.2), `quica` (0.25), `passos` (contas por quadro, 20; suba se a carga for muito pesada).

Dois corpos moles não se sentem, e o corpo não se corta: ele estica.
```js
const def = k.simulacao(b.grade, { mole: 0.5, apoios: D.apoios });
```

### `k.esfera(D, o = {})` → nó
Bola lisa de aço: `r`, `cor`, `metal`, `rug`. `reflete(cor, forca)`, no nó, tinge a metade de baixo com a cor do que está perto.
```js
const aco = k.esfera(D, { r: 0.4 });
aco.pos = [0, 1.6, 0];
D.quadro();
```

## Texto

### `k.nivel(valor, o = {})`
Rótulo do parâmetro. Opções: `nome`, `cor`, `y`, `u` (segundos desde a troca, para o salto), `passo` e `total` (pílulas).
```js
k.nivel('50%', { nome: 'MOLE', passo: 2, total: 5 });
```
