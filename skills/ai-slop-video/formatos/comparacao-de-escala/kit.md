# Kit de comparação de escala

O que só este formato tem. Formas e texto: [desenho-2d.md](../../referencias/desenho-2d.md). Tempo e matemática: [desenho-comum.md](../../referencias/desenho-comum.md).

Quadro de 1080 × 1920. Constantes: `k.CORES` = `{ tinta, papel, forte, apoio, sub }`, `k.CX` (centro), `k.zona`, `k.BASE` (y da linha de base) e `k.ALTURA` (pixels que o item em foco ocupa).

**Folha do item.** Todo desenho de item é feito numa folha com a base em (0, 0) e o topo em y = -1000, qualquer que seja o tamanho real. `x` é livre, com 0 no centro. O passeio põe cada folha no tamanho certo. A função recebe `(ctx, { t, alto, foco })`: `t` em segundos, `alto` em pixels na tela.

```js preparo
const naFolha = (fn, x = 540, alto = 700) => k.grupo({ x, y: k.BASE, esc: alto / 1000 }, () => fn(k.ctx, { t: 1 }));
```

## O passeio

### `k.escalada(o)` → passeio
Monta câmera, cenário, pilha e textos a partir da lista. Os itens vão do menor para o maior; valor fora de ordem para o vídeo com aviso.

- `itens`: `{ id, nome, valor, texto, sub, desenhar, peso, ceu, chao, nuvens, estrelas, dx, ocupa }`. `valor` na mesma unidade para todos; `texto` troca o número escrito ("100 km"); `sub` diz o que foi medido; `peso` é a duração relativa; `ceu` e `chao` = `[cor de cima, cor de baixo]`; `nuvens` e `estrelas` de 0 a 1; `ocupa` é a altura na tela (1 = `k.ALTURA`, o padrão; `'cabe'` ajusta pela largura); `dx` desloca em pixels para a direita.
- `unidade`: `{ valor, nome, desenhar, larg, cor }`, a coisa que se empilha como régua. `nome` faz plural com "s"; para outro plural, `['pessoa', 'pessoas']`. `larg` é largura ÷ altura. `casa` é o número de casas decimais da contagem abaixo de 10; sem ela, aparece uma casa só quando arredondar mudaria a conta em mais de 5% (1,35 vira "= 1,4 galinha"; 9,17 continua "= 9 capivaras"). `casa: 0` força o inteiro. Com unidade, o primeiro item é ela mesma e não precisa de `desenhar`.
- `un` (padrão `'m'`), `volta` (nome da parte em que a câmera mergulha de volta ao começo), `depois` (partes após os itens), `viaja` (fração de cada parte gasta em movimento, 0.5), `regua` (`false` tira as marcas; `{ formato }` troca o texto delas), `fundo` (função `(c, e)` para pintar algo no céu), `ancora`, `meio`, `inicio` (x em pixels do primeiro item, do item em foco e da abertura).

**Item mais largo que alto** (bicho deitado, carro, navio, ponte): use `ocupa: 'cabe'`. O desenho é medido e aparece inteiro, da pilha até a borda direita, sem precisar de `dx`. À mão: `ocupa` = 1,07 ÷ (largura ÷ altura do desenho). Para um bicho 2 vezes mais largo que alto, perto de 0.5; 2,5 vezes, 0.43; 3 vezes, 0.36. Depois, `dx` entre -90 e 40 para centralizar.

**Nome e medida** trocam sozinhos quando o corpo do item novo toma um quarto da tela, na ida e na volta.

Devolve `partes` (para `tempo.partes`), `desenhar(c)` (pinta tudo e devolve o estado), `ficha(c, { conta })` (nome, medida e contagem; `conta: false` esconde a contagem quando há legenda), `estado(c)` = `{ p, esc, ox, n, foco, x(m), y(m) }` e `fator(i)` (quantas vezes o primeiro item).
```js
const E = k.escalada({
  itens: [
    { id: 'a', nome: 'PESSOA', valor: 1.7, desenhar: k.pessoa() },
    { id: 'b', nome: 'PRÉDIO', valor: 30, desenhar: k.predio() },
  ],
});
const partes = E.partes;
```

## Itens prontos
Todos devolvem a função `desenhar`. Para algo com forma própria, desenhe com `k.peca`.

### `k.pessoa(o = {})` → desenhar
Opções de cor: `pele`, `roupa`, `calca`, `cabelo`.
```js
naFolha(k.pessoa({ roupa: '#3aa66b' }));
```

### `k.predio(o = {})` → desenhar
Opções: `larg` (largura ÷ altura), `andares`, `colunas`, `cor`, `vidro`, `topo` = `'reto'`, `'antena'` ou `'degraus'`.
```js
naFolha(k.predio({ topo: 'degraus', larg: 0.3 }));
```

### `k.montanha(o = {})` → desenhar
Opções: `larg`, `cor`, `sombra`, `neve` e `mata` (0 a 1, quanto cobrem), `corMata`, `nevoa` (0 a 1), `domo` (`true` faz morro redondo) e `semente` (outro recorte).
```js
naFolha(k.montanha({ neve: 0.5, semente: 3 }));
```

### `k.planeta(o = {})` → desenhar
Esfera: `valor` é o diâmetro. Opções: `cor`, `cor2`, `faixas` (quantas), `crateras` (quantas), `anel` (cor), `brilho` (cor em #rrggbbaa, para estrelas), `semente`.
```js
naFolha(k.planeta({ faixas: 7, crateras: 0, anel: '#e8d3a0' }), 540, 500);
```

### `k.barra(o = {})` → desenhar
Coluna para o que não tem forma: dinheiro, tempo, população. Opções: `larg`, `cor`, `marca` (texto curto nela, só enfeite).
```js
naFolha(k.barra({ cor: '#3aa66b', marca: 'R$' }));
```

### `k.peca(d, o = {})`
Uma parte de desenho cartum: caminho SVG `d` com contorno, faixa de sombra e de luz. Opções: `cor`, `borda`, `larg` (contorno), `sombra` e `luz` (`[dx, dy]`, de que lado e com que largura; `null` tira), `forca`, `dentro` (função que pinta textura recortada na forma). Faça o bicho ou objeto com 8 a 15 peças, das de trás para as da frente.
```js
naFolha(() => k.peca('M-300 0V-600Q0 -1100 300 -600V0Z', { cor: '#e8862e', larg: 14 }));
```

## Cenário e textos avulsos
`k.escalada` já usa estas peças. Chame direto só em cena fora do passeio.

### `k.cenario(o)`
Céu, nuvens e estrelas no zoom `esc` (pixels por unidade), com a origem em `ox`. Opções: `ceu`, `nuvens`, `estrelas`, `t`.
```js
k.cenario({ esc: 100, ox: 180, ceu: ['#3f9be8', '#c9ecff'], estrelas: 0.2 });
```

### `k.chao(o)`
Chão abaixo da linha de base, com manchas que encolhem no zoom. Opções: `esc`, `ox`, `cores`.
```js
k.chao({ esc: 100, ox: 180, cores: ['#64b84c', '#2f7a3a'] });
```

### `k.regua(esc, o = {})`
Marcas redondas de altura. Opções: `formato` (função do valor), `cor`, `linhas`, `numeros`.
```js
k.regua(100, { formato: v => k.numero(v) + ' km' });
```

### `k.pilha(n, x, altoUn, un, t = 0)`
`n` unidades `un` empilhadas em `x`, cada uma com `altoUn` pixels. Parte quebrada de `n` é a de cima caindo. Abaixo de 3 pixels por unidade, vira um fio listrado na altura certa.
```js
k.pilha(6.5, 300, 100, { valor: 1.7, desenhar: k.pessoa() });
```

### `k.nuvem(x, y, w, cor)`
Uma nuvem de largura `w`.
```js
k.nuvem(540, 700, 400, '#ffffff');
```

### `k.ficha(nome, valor, sub, o = {})`
Nome, medida e linha de apoio no alto. `u` de 0 a 1 é a entrada; `y` muda o lugar.
```js
k.ficha('GIRAFA', '5,5 m', 'de altura');
```

### `k.contagem(n, nome, o = {})`
"= 63 capivaras", no chão. `nome` como em `unidade`. Opções: `y`, `casa` (como em `unidade`).
```js
k.contagem(63, 'capivara');
```

### `k.aqui(x, y, texto, u = 1, o = {})`
Texto com seta curva até `x, y`; `u` de 0 a 1 é o traço surgindo. Opções: `dx`, `dy` (onde fica o texto), `cor`.
```js
k.aqui(300, 1200, 'VOCÊ\nESTÁ AQUI');
```

### `k.numero(n, casas = 0)` → texto
Número com ponto de milhar e até `casas` decimais.
```js
const texto = k.numero(8848.86, 1);
```

### `k.misturaCor(a, b, u)` → cor
Mistura duas cores #rrggbb pela roda de cores.
```js
k.fundo(k.misturaCor('#3f9be8', '#ff9d4d', 0.5));
```
