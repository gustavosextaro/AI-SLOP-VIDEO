# Kit do infográfico animado

O que só este formato tem. Formas, texto e máscaras: [desenho-2d.md](../../referencias/desenho-2d.md). Tempo e matemática: [desenho-comum.md](../../referencias/desenho-comum.md). Mapas: [mapas.md](../../referencias/mapas.md).

Quadro de 1080 × 1920, medidas em pixels do vídeo. `u` é sempre um progresso de 0 a 1 (use `c.ate`, `c.lin` ou `c.pulo`). `t` é `c.t`: passe-o para a peça respirar, piscar e ondular.

- **Constantes:** `k.CX` (centro), `k.zona`, `k.COR` = `tinta papel amarelo laranja coral rosa roxo azul ciano menta verde creme`, `k.TEMAS` = `noite mar sol uva menta alerta creme`.
- **`k.FORMA`:** silhuetas prontas com cerca de 200 de altura, centradas em 0,0: `gota coracao nuvem raio chama folha escudo lampada garrafa galao casa pote`. Servem em `k.solido` e `k.recipiente`.
- **Forma própria:** onde se pede `forma`, vale um texto de caminho SVG ou uma função `P => P.roundRect(...)`.
- **Título:** `{ texto, sub, cor, tinta, de, ate }`, tarja inclinada. **Rótulo:** `{ texto, x, y, alvo, cor, de, ate }`. **Aviso:** `aviso: 'escala'` ou `{ texto, y, de, ate }`; fica logo acima da legenda (y 1284), serve também para citar a fonte.
- **Área livre para o desenho:** y de 400 a 1250. Legenda entre 1330 e 1500.

## Volume e cor

### `k.solido(forma, cor, o = {})`
A peça mais importante: forma chapada com sombra à direita e luz à esquerda, o acabamento do formato. Opções: `x`, `y`, `esc`, `rot`, `alfa`, `vol` (largura da sombra, padrão 26; 0 tira o volume), `escuro` e `claro` (cores com transparência), `borda` e `larg` (contorno por fora), `dentro` (função que pinta detalhes presos dentro da forma, por baixo da sombra).
```js
k.solido(k.FORMA.casa, k.COR.coral, { x: 540, y: 800, esc: 2, dentro: () => k.S.ret(-30, 20, 60, 90, { cor: '#ffe9a8' }) });
```

### `k.mistura(a, b, u)` → cor
Mistura duas cores `#rrggbb`.
```js
const cor = k.mistura('#ff0000', '#0000ff', 0.5);
```

### `k.escura(cor, q = 0.25)` → cor
Tom de sombra da mesma cor; `q` maior escurece mais.
```js
const sombra = k.escura(k.COR.azul);
```

### `k.clara(cor, q = 0.35)` → cor
Tom de luz da mesma cor.
```js
const luz = k.clara(k.COR.azul);
```

## Cenário

### `k.fundo(t, tema = 'noite', o = {})`
Degradê saturado com luz, bolinhas subindo e bordas mais escuras. `tema` é um nome de `k.TEMAS` ou `{ cores: [alto, meio, baixo], luz, som }`. Opções: `raios` (feixes girando), `chao` (y do chão curvo), `y` (altura da luz, padrão 880), `luz: false`, `pontos: false`.
```js
k.fundo(c.t, 'mar', { raios: true, chao: 1180 });
```

### `k.palco(y, cor, alto = cor)`
Só o chão curvo, com um degrau. `alto` clareia o tampo.
```js
k.palco(1100, '#06525e', '#12c4a4');
```

### `k.raios(x, y, r, cor, giro = 0, n = 14)`
`n` feixes saindo do ponto, com alcance `r`; `giro` em radianos.
```js
k.raios(540, 860, 900, '#ffffff33', c.t * 0.2);
```

### `k.camera(x, y, zoom, fn, rot = 0)`
Tudo que `fn` desenhar é visto com `x, y` no centro da tela e aumentado por `zoom`. Use para nunca deixar o quadro parado.
```js
k.camera(540, 860, 1.2, () => k.solido(k.FORMA.gota, k.COR.azul, { x: 540, y: 860 }));
```

### `k.sombra(x, y, rx, cor = '#21104a44')`
Sombra oval no chão, de meia largura `rx`. Todo objeto que pisa precisa de uma.
```js
k.sombra(540, 1200, 200);
```

## Texto

### `k.faixa(s, x, y, o = {})` → largura
Tarja inclinada com texto pesado, centrada em `x, y`. Opções: `tam` (84), `max` (largura máxima), `cor` da tarja, `tinta` do texto, `rot`, `u` (abre na horizontal), `larga` (atravessa o quadro).
```js
k.faixa('15 MIN', 540, 900, { tam: 70, cor: k.COR.menta });
```

### `k.numero(v, x, y, o = {})`
Número gigante com espessura. `v` é número (ganha ponto de milhar) ou texto. Opções: `tam` (300), `max` (largura, 840), `casas` decimais, `cor`, `fundo` (cor da espessura), `un` (unidade numa tarja embaixo), `corUn`, `esc`, `rot`.
```js
k.numero(1250, 540, 800, { un: 'LITROS', cor: k.COR.amarelo });
```

### `k.letra(s, x, y, o = {})`
Texto inclinado centrado, sem tarja. Aceita as opções de `k.texto` (`tam`, `cor`, `contorno`, `larg`, `max`), mais `rot` e `esc`.
```js
k.letra('110 L', 540, 800, { tam: 90, cor: '#ffffff', contorno: k.COR.tinta });
```

## Vida

### `k.rosto(x, y, e, o = {})`
Olhos e boca para pôr em qualquer objeto; `e` é a escala (1 = 170 de largura). Opções: `t` e `fase` (pisca sozinho), `olhar` `[-1 a 1, -1 a 1]`, `boca` (`sorriso`, `riso`, `serio`, `triste`, `o`, `grito`), `sobrancelha` (-1 bravo, 1 preocupado; sem ela não há sobrancelha), `pelo` (cor dela), `palpebra` (0 a 1, sono) e `pele` (cor da pálpebra), `olho: 'ponto'` (olho pequeno), `bochecha` (cor ou `false`), `cor`, `rot`.
```js
k.solido(k.FORMA.lampada, k.COR.amarelo, { x: 540, y: 800, esc: 2 });
k.rosto(540, 740, 0.9, { t: c.t, boca: 'riso', olhar: [0.4, 0] });
```

### `k.membro(a, b, o = {})`
Braço ou perna que dobra entre os pontos `a` e `b`. Opções: `comp` (comprimento, 200), `larg` (40), `cor`, `dobra` (lado e força da curva, de -1 a 1), `manga` (cor) e `ateManga` (0 a 1), `mao` (cor; sem ela não há mão), `reto` (ponta reta).
```js
k.membro([500, 800], [720, 640], { comp: 300, cor: k.COR.roxo, mao: '#ffffff', dobra: -1 });
```

### `k.pessoa(o = {})`
Pessoa inteira de 760 de altura com `esc` 1; `x, y` é o chão entre os pés. Opções: `t`, `fase`, `pele`, `cabelo` (cor), `estilo` (`curto`, `longo`, `coque`, `cacheado`, `careca`), `roupa`, `manga` (0 a 1), `estampa` (função que pinta a blusa), `calca`, `sapato`, `maoE`, `maoD`, `peE`, `peD` (pontos em relação ao chão; ombros perto de y -480), `dobraE`, `dobraD`, `bracoAtras`, `cabeca` (giro), `olhar`, `boca`, `sobrancelha`, `chapeu` (função desenhada na cabeça, no lugar do cabelo se `estilo` for `careca`), `busto: true` (sem pernas), `rot`.
```js
k.pessoa({ x: 540, y: 1250, t: c.t, estilo: 'coque', maoD: [170, -620], boca: 'riso' });
```

## Dados

### `k.recipiente(forma, v, o = {})`
Qualquer silhueta que enche: `v` de 0 a 1. Opções: `x`, `y`, `esc`, `rot`, `t`, `cor` do líquido, `vidro`, `borda`, `larg`, `faixa` `[y do cheio, y do vazio]` dentro da forma.
```js
k.recipiente(k.FORMA.garrafa, 0.6, { x: 540, y: 860, esc: 2.5, t: c.t, faixa: [-60, 110] });
```

### `k.barras(x, y, w, h, dados, u = 1, o = {})`
Colunas que crescem uma a uma a partir da base `y`. `dados` = lista de `{ v, nome, texto, cor, dentro }`. Opções: `max` (valor da altura cheia), `tam` e `tamNome` do texto, `cor` do texto, `base`. A base é sempre zero.
```js
k.barras(150, 1200, 740, 600, [{ nome: '2010', v: 30 }, { nome: '2020', v: 75 }], 1);
```

### `k.curva(x, y, w, h, pontos, u = 1, o = {})` → [x, y] da ponta
Linha de evolução que se desenha; `x, y` é o canto de baixo à esquerda e `pontos` são os valores. Opções: `cor`, `min` (piso do eixo).
```js
const p = k.curva(150, 1200, 760, 500, [2, 5, 4, 9], 0.8);
```

### `k.rosca(x, y, r, fatias, u = 1, o = {})`
Gráfico de rosca. `fatias` = `{ v, cor }`; `larg` muda a espessura.
```js
k.rosca(540, 860, 240, [{ v: 70 }, { v: 30 }]);
```

### `k.grade(n, x, y, w, colunas, passo, fn)`
Chama `fn(x, y, i)` para `n` objetos em linhas de `colunas`, distantes `passo` na vertical. Para "1 em cada 10".
```js
k.grade(10, 120, 700, 840, 5, 200, (x, y, i) => k.solido(k.FORMA.casa, i ? k.COR.azul : k.COR.coral, { x, y, esc: 0.6 }));
```

### `k.relogio(x, y, r, v, o = {})`
Cronômetro; `v` é a fração da volta. Opções: `cor`, `fatia` (cor do trecho passado), `botao: false`.
```js
k.relogio(540, 860, 260, 0.25);
```

### `k.calendario(x, y, w, alto, grande, o = {})`
Folha de calendário de largura `w`, com texto no topo e número grande. Opções: `cor`, `rot`, `esc`.
```js
k.calendario(540, 860, 360, 'MARÇO', '15');
```

### `k.moeda(x, y, r, o = {})`
Moeda genérica. Opções: `giro` (radianos), `texto` (`'$'`), `cor`.
```js
k.moeda(540, 860, 150, { giro: c.t, texto: 'R$' });
```

## Ação

### `k.lente(x, y, r, u, fn, o = {})`
Círculo de ampliação que abre; `fn` desenha com 0,0 no centro dele. Opções: `alvo` (ponto ampliado), `cor` do aro, `fundo`.
```js
k.lente(620, 760, 230, 1, () => k.solido(k.FORMA.raio, k.COR.amarelo, {}), { alvo: [300, 1100] });
```

### `k.seta(P, u = 1, o = {})`
Seta grossa e curva pelos pontos `P`, que se desenha. Opções: `cor`, `larg`.
```js
k.seta([[200, 900], [500, 700], [800, 900]], 1);
```

### `k.explosao(x, y, r, u, cores = [COR.laranja, COR.amarelo, '#fff6b0', '#ffffff'])`
Estouro em bolas que abre e some conforme `u` anda.
```js
k.explosao(540, 860, 320, 0.4);
```

### `k.confete(x, y, u, n = 40, raio = 620)`
Papel picado que voa e cai. Use uma vez, no fecho.
```js
k.confete(540, 700, 0.3);
```

### `k.gotas(x0, y0, x1, y1, t, o = {})`
Chuva entre duas linhas: `x0` = `[esquerda, direita]` no alto (`y0`), `x1` o mesmo embaixo (`y1`). Opções: `n`, `cor`, `forca` (0 a 1), `vel`, `comp`, `larg`, `respingo: false`. Serve para água, moedas finas, luz, dados.
```js
k.gotas([400, 680], 500, [300, 780], 1200, c.t, { n: 50 });
```
