# Kit de bolinhas com contador

O que só este formato tem. Formas e texto: [desenho-2d.md](../../referencias/desenho-2d.md). Tempo e matemática: [desenho-comum.md](../../referencias/desenho-comum.md). Eventos, semente e sons por batida: [simulacao.md](../../referencias/simulacao.md).

Quadro de 1080 × 1920. Constantes: `k.CORES` = `{ fundo, fundo2, luz, apagado, forte, arena, perigo }`, `k.TIMES` (6 cores de time), `k.CX` (centro), `k.zona` e `k.ARENA` = `{ x, y, rx, ry, forma }`, a arena padrão (menor na zona de anúncio).
**Título:** é a regra do vídeo. `{ texto, cor, de, ate }`; `\n` quebra a linha (no máximo 2) e `*palavra*` sai na cor forte. **Aviso e rótulo:** iguais aos dos outros formatos.
**Efeitos próprios:** `toque`, batida curta e afinada, com `f` em Hz; `rompe`, estouro com cauda de sinos caindo.

```js preparo
const def = k.simular({ regra: 'multiplica', meta: 40, semente: 2 });
const s = { n: 3, conta: 3, raio: 24, choca: false, fase: 0, P: [4000, 7000, 4600, 7600, 3600, 8000], cor: [130, 170, 210], rastro: [], aneis: 2, totalAneis: 3, giro: 1, brecha: 0.6, arena: k.ARENA };
```

## Física

### `k.simular(o)` → simulação
Devolve a definição pronta para `simulacoes: { bolas: k.simular({...}) }`. Nada é roteirizado: o número da tela é a contagem real. Mudou a `semente`, mudou a história.

`regra` escolhe o que acontece:

| `regra` | O que acontece | `conta` | Boa para |
|---|---|---|---|
| `'multiplica'` | cada batida na borda vira `vira` bolinhas, até `meta` | total de bolinhas | juros, boato, bactéria, vendas |
| `'contagia'` | `comeco` bolinhas, uma marcada; quem encosta fica marcado com `chance` | marcadas | contágio, notícia, hábito |
| `'disputa'` | `times` cores; no choque um sorteio decide quem muda de cor | lista, uma por time | times, marcas, opções |
| `'foge'` | uma bolinha, `aneis` com `brecha` (radianos) girando a `giro` (rad/s) | anéis vencidos | etapas, obstáculos, prazo |

Outras opções: `de`, `ate`, `semente`; `arena` (troca partes de `k.ARENA`; `forma` é `'oval'` ou `'caixa'`); `vel` (pixels/s) e `gravidade` (pixels/s²); `raio` = `[no começo, mínimo]`; `abre` (radianos entre as irmãs: 0.1 faz nuvens em onda, 0.5 espalha logo); `espera` (segundos até poder dividir de novo); `tinta` (quanto a cor muda por geração); `marcas` (lista de números que geram evento); `estoura` e `segura` (segundos entre a meta e o estouro).

Eventos: `batida` `{ x, y, n, quantas }`, `nova` `{ x, y, n }` (na regra `'multiplica'`, só até 400 bolinhas), `marca` `{ n }`, `passou` (regra `'foge'`), `meta` e `estouro`. O estado no desenho (`c.sim.bolas`) tem `n`, `conta`, `batidas`, `fase` (0 jogando, 1 meta, 2 estourou), `tempo`, `raio`, `arena`, `aneis`.

- Em `'multiplica'` não há choque entre bolinhas, só com a borda. Testado até 78.838.
- Para a nuvem alcançar o alto da arena: `vel * vel` maior que `4 * gravidade * ry`.
- Em `'contagia'`, com muita gente na arena, use `chance` perto de 0.06; com 1 acaba em um segundo. Nela e em `'disputa'` não há gravidade.
```js
const outra = k.simular({ regra: 'disputa', times: 3, comeco: 60, raio: [17], vel: 480, semente: 3 });
```

## Desenho

### `k.ceu(o = {})`
Fundo quase preto com poeira. `t` move a poeira, `cor` é o tom de baixo e `clarao` (0 a 1) acende tudo no estouro.
```js
k.ceu({ t: c.t, clarao: 0.4 });
```

### `k.arena(o = {})`
Parede de luz. Opções: `A` (arena), `cor`, `cheio` (0 a 1, mais luz), `treme` (pixels) com `t`, `alfa` e `dentro` (função que desenha o chão da arena, recortado nela; recebe a arena com o tremor).
```js
k.arena({ cheio: 0.5, dentro: A => k.circ(A.x, A.y, 120, { borda: '#ffffff30', larg: 4 }) });
```

### `k.volta(v, o = {})`
Fileira de traços em volta da arena que acende de 0 a 1: progresso até a meta. Opções: `A`, `cor`, `apagada`, `larg`, `dist` (pixels da parede), `partes`.
```js
k.volta(0.35);
```

### `k.aneis(s, o = {})`
Anéis com brecha da regra `'foge'`, a partir do estado `s`. `cor` é uma cor ou uma lista.
```js
k.aneis(s, { cor: k.TIMES });
```

### `k.bolas(s, o = {})`
Todas as bolinhas do estado `s`, com rastro enquanto são até 60 e halo sempre. Opções: `cores` (lista por time; na regra `'contagia'`, `[não marcada, marcada]`), `brilho`, `raio`, `treme` com `t`, `dx`, `dy` (deslocam tudo).
```js
k.bolas(s, { brilho: 1.2 });
```

### `k.toques(lista, o = {})`
Anel e faíscas nos eventos recentes, no máximo 14. Passe `c.eventos('bolas.nova', 0.3)`. Opções: `cor`, `tam` (pixels), `vida` (segundos).
```js
k.toques([{ x: 540, y: 900, t: 1, ha: 0.1 }], { cor: '#ffd23f' });
```

### `k.contador(valor, unidade, o = {})`
O número grande acima da arena, com ponto de milhar, e a unidade embaixo. Opções: `x`, `y`, `tam`, `cor`, `pulso` (0 a 1), `max`.
```js
k.contador(12345, 'pessoas já sabem', { pulso: 0.5 });
```

### `k.numero(n)` → texto
Número com ponto de milhar.
```js
const texto = k.numero(12345);
```

### `k.placar(conta, nomes, o = {})`
Um número por time e barra proporcional, para a regra `'disputa'`. Fica no lugar do título e do contador. Opções: `cores`, `y`.
```js
k.placar([40, 25, 25], ['CAFÉ', 'CHÁ', 'SUCO']);
```

### `k.marco(texto, u, o = {})`
Etiqueta sob a arena que traduz o número ("1% DO ESTÁDIO"). `u` de 0 a 1 é a entrada. Opções: `y`, `cor`, `sai` (0 a 1). Ocupa o lugar da legenda: não use os dois juntos.
```js
k.marco('JÁ DÁ 2 TIMES', 1);
```

### `k.relogio(seg, o = {})`
Cronômetro com uma casa decimal. Opções: `x`, `y`, `tam`, `cor`.
```js
k.relogio(12.4, { y: 1450 });
```
