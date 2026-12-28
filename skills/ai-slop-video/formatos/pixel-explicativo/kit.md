# Kit do pixel explicativo

O que só este formato tem. Formas, texto, câmera e cores: [desenho-pixel.md](../../referencias/desenho-pixel.md). Tempo e matemática: [desenho-comum.md](../../referencias/desenho-comum.md).

Quadro de 270 × 480 pixels. Constantes: `k.TEAL`, `k.OURO`, `k.BRANCO`, `k.TINTA` (cores da identidade), `k.CX` (centro da zona segura) e `k.zona` = `{ x0, y0, x1, y1 }`.

**Título:** `{ texto, sub, icone, cor, de, ate }`. `icone` é um dos nomes de `k.icones`.
**Rótulo:** `{ texto, x, y, alvo, cor, de, ate }`, com `x, y` no canto esquerdo da linha de base.
**Aviso:** `aviso: 'escala'` escreve ESQUEMA FORA DE ESCALA abaixo do título.

```js preparo
const x = 135, y = 200;
```

## Sinais e efeitos

### `k.icone(n, x, y, c = TEAL, s = 1)`
Ícone de 12 × 11 pixels com contorno; `n` é o nome, `c` a cor, `s` o tamanho. Existem: olho, gota, escudo, blocos, ciclo, mais, alerta, certo, fogo, raio, lupa, relogio, pergunta. Crie o do seu tema com `k.icones.nome = ['............', ...]` (11 linhas de 12, `#` pinta).
```js
k.icone('gota', 120, 190, '#36a3dc', 2);
```

### `k.seta(x0, y0, x1, y1, cor = OURO, w = 5)`
Seta cheia do primeiro ao segundo ponto, com contorno; `w` é a espessura.
```js
k.seta(60, 250, 180, 180);
```

### `k.riscos(k, cx = 135, cy = 215, cor = '#fff3da')`
Riscos de velocidade em volta do centro. O primeiro valor é a força, de 0 (nada) a 1.
```js
k.riscos(c.capa ? 1 : 0.8, 135, 216);
```

### `k.impacto(u, x, y, r = 40, cor = '#ff7a6a')`
Raios de batida em volta de um objeto de raio `r`. `u` = segundos desde a batida (some em 0,6 s): passe `c.desde('marco')`.
```js
k.impacto(0.2, 135, 200);
```

### `k.estilhacos(u, x, y, n, cores, { v = 60, g = 90, dur = 0.9, s = 0, tam = 3 })`
`n` pedacinhos que voam e caem. `u` = segundos desde o estouro; `v` velocidade, `g` gravidade (pixels por segundo), `dur` duração, `s` semente, `tam` tamanho máximo.
```js
k.estilhacos(0.3, 135, 200, 40, ['#ffd35a', '#fffaf0'], { v: 90 });
```

### `k.chama(x, y, h, t, s = 0)`
Chama animada com a base em `x, y` e altura `h`. Passe `c.t` em `t`; `s` diferente para cada chama.
```js
k.chama(135, 260, 50, c.t);
```

### `k.vapor(x, y, t, s = 0, h = 60)`
Fumaça que sobe `h` pixels. Passe `c.t` em `t`; `s` varia o desenho.
```js
k.vapor(135, 260, 1.3);
```

## Medidores e janelas

### `k.medidor(x, y, h, v, cor = '#e8323f')`
Termômetro com o topo em `x, y` e altura `h`; `v` de 0 a 1.
```js
k.medidor(200, 130, 120, 0.7);
```

### `k.barra(x, y, w, v, cor = TEAL)`
Barra de jogo com blocos, largura `w`; `v` de 0 a 1.
```js
k.barra(80, 300, 110, 0.6);
```

### `k.janela(x, y, w, h, cor, fn)`
Quadro com moldura da cor dada; `fn` desenha dentro, nas coordenadas do quadro inteiro.
```js
k.janela(70, 140, 130, 100, k.TEAL, () => k.rect(70, 140, 130, 100, '#ff7a6a'));
```

### `k.lente(cx, cy, r, cor, fn)`
Lupa redonda: `fn` desenha o que se vê ampliado dentro dela.
```js
k.lente(135, 200, 50, k.OURO, () => k.rect(80, 150, 110, 100, '#36a3dc'));
```

### `k.celula(x, y, tx, ty = tx, s = 0)` → { d, id, x, y }
Tecido de células para usar pixel a pixel. `tx, ty` = tamanho médio da célula, `s` = semente. Devolve `d` (distância até a parede: menor que 2 é parede), `id` (0 a 1, fixo por célula) e `x, y` (posição em relação ao centro dela).
```js
const m = k.celula(135, 200, 30);
const parede = m.d < 1.5;
```

## Conto sem fala

### `k.rosto(x, y, humor = 'feliz', t = 0, o = {})`
Olhos, boca e bochechas centrados em `x, y`, para dar vida a qualquer objeto. `humor`: `'feliz'`, `'rindo'`, `'triste'`, `'espanto'`, `'bravo'`, `'apertado'`, `'dorme'`. Passe `c.t` em `t` para piscar. Opções: `e` (tamanho de cada ponto; 2 para close), `larg` (distância dos olhos ao centro), `olha` (-1 esquerda a 1 direita), `cor`, `face` (cor da bochecha; `null` tira).
```js
k.rosto(135, 200, 'espanto', 1, { e: 2, olha: 1 });
```

### `k.selo(x, y, ok = null, u = 9, r = 8)`
Marca redonda: `true` certo, `false` errado, `null` esperando. `u` = segundos desde a troca, para o salto; `r` é o raio.
```js
k.selo(135, 200, true, 0.2, 14);
```

### `k.simbolos(u, x, y, tipo = 'coracao', o = {})`
Símbolos que sobem balançando a partir de `x, y`: `'coracao'`, `'estrela'`, `'nota'` ou `'gota'`. `u` = segundos desde o início. Opções: `n`, `cor`, `larg` (espalha), `alt` (sobe; negativo desce), `dur`, `e` (tamanho), `s` (semente).
```js
k.simbolos(0.8, 135, 220, 'nota', { cor: '#5cf2d6' });
```

### `k.saltos(u, de, ate, n = 3, alt = 14)` → { x, y, amassa }
Caminho em `n` pulinhos, com `u` de 0 a 1. `y` negativo sobe; `amassa` positivo achata, negativo estica.
```js
const p = k.saltos(0.4, 40, 200);
```

### `k.passo(t, q = 12)` → segundos
Tempo em degraus: `q` poses por segundo, como desenho quadro a quadro. Use no corpo dos personagens, não na câmera.
```js
const T = k.passo(1.37);
```

### `k.chuva(x0, x1, y0, ate, t, o = {})`
Chuva entre duas colunas, caindo de `y0`. `ate` é a altura em que bate: número ou função `x → y`, para bater num telhado ou guarda-chuva. Opções: `forca` (0 a 1), `v` (velocidade), `cor`, `luz`, `s` (semente), `respingo`.
```js
k.chuva(60, 210, 120, 300, 1.2, { forca: 0.9 });
```

## Cenários

Desenhe dentro de `k.tela`, uma vez só.

### `k.ceu(w, h, cores = ['#2c93a5', '#3aa3ae', '#52b5b6', '#74c7bd', '#9cd8c5', '#c5e8cf', '#e6f2d4'], faixa = 39)`
Céu em faixas onduladas, do alto para o horizonte; `faixa` é a altura de cada cor.
```js
k.ceu(270, 480);
```

### `k.nuvem(cx, cy, w, luz = '#f7fbef', som = '#d9f0e2')`
Nuvem de meia largura `w`; `luz` e `som` são as cores clara e de sombra.
```js
k.nuvem(135, 120, 50);
```

### `k.folhagem(cx, cy, rx, ry, n, pal, s = 1, tam = 1)`
Copa de árvore ou arbusto com `n` folhas dentro da elipse; `pal` do escuro ao claro, `s` semente, `tam` tamanho da folha.
```js
k.folhagem(135, 200, 40, 30, 300, ['#1f5a50', '#2a6e58', '#559c66', '#a4cf62']);
```

### `k.grama(y0, w, h, pal = ['#2d6b3c', '#3b8143', '#50994a', '#6db255'])`
Gramado da altura `y0` até `h`, com largura `w`.
```js
k.grama(300, 270, 480);
```

### `k.azulejos(x0, y0, x1, y1, o = {})`
Parede de azulejos entre dois cantos. Opções: `w`, `h` (tamanho da peça) e `pal` (6 cores: rejunte, luz, sombra, comum, comum 2, detalhe).
```js
k.azulejos(0, 0, 270, 300, { w: 34, h: 26 });
```

### `k.madeira(x0, y0, x1, y1, o = {})`
Mesa ou piso de tábuas. Opções: `tabua` (altura de cada uma) e `pal` (5 cores do escuro ao claro).
```js
k.madeira(0, 300, 270, 480);
```
