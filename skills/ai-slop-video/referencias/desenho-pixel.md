# Desenho na superfície de pixels

Usada por `pixel-explicativo`, `low-poly-retro` e pelo esqueleto de pixels. As peças próprias de cada formato (ícones, cenários, mascote) estão no `kit.md` dele.

- **Quadro:** 270 × 480 pixels, origem no canto superior esquerdo, y cresce para baixo. Cada pixel vira 4 × 4 no vídeo.
- **Zona segura (orgânico):** x de 14 a 246, y de 53 a 375. `k.zona` traz os valores do projeto e `k.CX` o centro.
- **Cores:** `'#rrggbb'`. Só `k.px`, `k.mulc` e `k.mixc` recebem o número convertido por `k.K`.
- **Paleta (`pal`):** lista de cores da mais escura para a mais clara.
- **Ângulos** em radianos, no sentido do relógio. **Espessuras** em pixels.
- `k.S.buf` é a memória do quadro, uma cor (`k.K`) por pixel na posição `y * 270 + x`, para efeitos ponto a ponto.
- `k.S.A` é a opacidade atual (0 a 1), feita em retícula. Prefira `k.alfa`, que devolve o valor antigo sozinho.
- `k.FONT` guarda as fontes. `'s'` é a de texto e `'b'` a grande; os formatos podem ter outras.

```js preparo
const x = 135, y = 200;
```

## Formas simples

### `k.px(x, y, c)`
Pinta um pixel. `c` já convertida por `k.K`.
```js
k.px(135, 200, k.K('#ffd35a'));
```

### `k.rect(x, y, w, h, c)`
Retângulo cheio a partir do canto superior esquerdo, com largura `w` e altura `h`.
```js
k.rect(40, 100, 60, 12, '#5cf2d6');
```

### `k.poly(p, c)`
Polígono cheio pelos pontos `p` = `[[x, y], ...]`.
```js
k.poly([[135, 100], [180, 180], [90, 180]], '#ffd35a');
```

### `k.pl(p, c, w = 1, fechada)`
Linha pelos pontos `p`, com espessura `w`. `fechada` = verdadeiro liga o último ponto ao primeiro. Para curva, passe `k.smooth(p)`.
```js
k.pl(k.smooth([[40, 200], [100, 150], [200, 210]]), '#fffaf0', 3);
```

### `k.seg(x0, y0, x1, y1, c, w)`
Um traço reto só. `c` já convertida por `k.K`. Para uso comum prefira `k.pl`.
```js
k.seg(20, 20, 90, 60, k.K('#fffaf0'), 2);
```

### `k.ell(cx, cy, rx, ry, c, rot = 0)`
Elipse cheia com centro `cx, cy` e raios `rx, ry`; `rot` gira.
```js
k.ell(135, 200, 40, 24, '#36a3dc', 0.3);
```

### `k.elo(cx, cy, rx, ry, c, o, rot = 0)`
Elipse com contorno de 1 pixel na cor `o`.
```js
k.elo(135, 200, 40, 24, '#36a3dc', '#160f1e');
```

### `k.ring(cx, cy, r, c, w = 1)`
Anel de raio externo `r` e espessura `w`.
```js
k.ring(135, 200, 30, '#ffd35a', 3);
```

### `k.sprite(rows, x, y, map, sc = 1)`
Desenho feito de letras: cada texto de `rows` é uma linha e `map` diz a cor de cada letra; letra sem cor fica transparente. `sc` é o tamanho de cada ponto.
```js
k.sprite(['.##.', '#oo#', '.##.'], 120, 190, { '#': '#160f1e', o: '#ffd35a' }, 4);
```

## Volume e matéria

### `k.blob(cx, cy, r, forma, pal, o = {})`
Volume arredondado com luz vinda do alto à esquerda. `forma` = função (ângulo) → multiplicador do raio, ou `null` para círculo. `pal[0]` é o contorno; o resto vai da sombra à luz. Opções: `sx`, `sy` (achata), `rot`, `ol` (espessura do contorno).
```js
k.blob(135, 200, 40, a => 1 + 0.08 * Math.sin(a * 5), ['#0f3f73', '#1c6fb0', '#36a3dc', '#7fd6f6'], { sy: 0.8 });
```

### `k.forma(x0, y0, x1, y1, f, pal, o = {})`
A peça mais poderosa: percorre a caixa e chama `f(x, y)` em cada pixel. A função devolve `null` (fora do objeto), um número de 0 (escuro) a 1 (claro), que escolhe a cor em `pal`, ou `{ c: k.K('#...') }` para uma cor exata. O contorno sai sozinho: `contorno` é a cor e `larg` a espessura (0, 1 ou 2). Serve para pele, fruta, metal e corte anatômico.
```js
k.forma(85, 150, 185, 250, (x, y) => {
  const u = (x - 135) / 50, v = (y - 200) / 50, d = u * u + v * v;
  return d > 1 ? null : 0.6 - u * 0.3 - v * 0.4;
}, ['#7a2f66', '#b2487a', '#e0708a', '#ffd9b0'], { contorno: '#24101c', larg: 2 });
```

### `k.NT(x, y)` → 0 a 1
Textura orgânica pronta. Some um pouco dela à luz de `k.forma` para dar grão. Coordenadas maiores deixam o grão mais fino.
```js
const grao = (k.NT(x, y) - 0.5) * 0.14;
```

### `k.bay(x, y)` → 0 a 1
Padrão de retícula do pixel. Compare com um valor para misturar duas cores sem criar uma terceira.
```js
const cor = 0.4 > k.bay(x, y) ? '#ffd35a' : '#ff9a3c';
```

## Texto

### `k.texto(s, x, y, o = {})` → [x inicial, largura]
Texto com contorno; `y` é a linha de base. Opções: `cor`, `f` (fonte, padrão `'s'`), `al` (`'l'`, `'c'` ou `'r'`), `borda` (cor do contorno), `esp` (espessura, 0 tira), `k` (multiplica o tamanho por um número inteiro).
```js
k.texto('100 °C', 135, 200, { f: 'b', al: 'c', cor: '#ffd35a' });
```

### `k.glyphs(s, x, y, c, f = 's', k = 1)` → x final
Só as letras, sem contorno, na cor `c`, fonte `f` e tamanho `k`.
```js
k.glyphs('oi', 40, 100, '#fffaf0');
```

### `k.tw(s, f = 's')` → largura em pixels
Mede um texto antes de escrever.
```js
const larg = k.tw('100 °C', 'b');
```

### `k.placa(x0, y0, x1, y1, f = 0.36)`
Escurece uma área com cantos cortados, para o texto por cima ficar legível. `f` menor escurece mais.
```js
k.rect(0, 0, 270, 480, '#ffffff');
k.placa(80, 180, 190, 210);
```

### `k.decorativo(fn)`
O texto que `fn` escrever faz parte do cenário (placa, embalagem) e não precisa ser lido: a conferência não cobra zona segura nem sobreposição dele. O relatório avisa quantos existem.
```js
k.decorativo(() => k.texto('PADARIA', 20, 40));
```

## Câmera e camadas

### `k.tela(w, h, fn)` → tela
Desenha uma vez numa folha do tamanho que você quiser. Faça fora de `desenhar`; um cenário maior que o quadro deixa a câmera andar. Texto escrito aqui dentro não é visto pela conferência.
```js
const FORA = k.tela(440, 640, () => k.rect(0, 0, 440, 640, '#3aa3ae'));
```

### `k.mundo(T, cam)`
Mostra uma tela com câmera `{ x, y, z, r, sx, sy }`: o ponto `x, y` da tela aparece em `sx, sy` do quadro (padrão: centro, 45% da altura), com zoom `z` e giro `r`.
```js
const FORA = k.tela(440, 640, () => k.rect(100, 100, 240, 400, '#3aa3ae'));
k.mundo(FORA, { x: 220, y: 300, z: 1.2 });
```

### `k.ver(cam, x, y)` → [x, y]
Onde um ponto da tela aparece no quadro com aquela câmera. Use em `alvo` de rótulo.
```js
const alvo = k.ver({ x: 220, y: 300, z: 1.2 }, 240, 310);
```

### `k.recorte(x0, y0, x1, y1, fn)`
O que `fn` desenhar só aparece dentro do retângulo.
```js
k.recorte(100, 100, 170, 200, () => k.ell(135, 150, 60, 60, '#ff7a6a'));
```

### `k.alfa(a, fn)`
O que `fn` desenhar fica com opacidade `a` (0 a 1), em retícula, e o valor antigo volta sozinho.
```js
k.alfa(0.5, () => k.rect(90, 150, 90, 90, '#ffffff'));
```

### `k.tinge(m)`
Muda a luz do quadro inteiro. `m` = `[r, g, b, +r, +g, +b]`: multiplica e depois soma, por canal. Noite: `[0.5, 0.55, 0.8, 0, 0, 10]`.
```js
k.rect(0, 0, 270, 480, '#ffffff');
k.tinge([0.5, 0.55, 0.8, 0, 0, 10]);
```

## Cores

### `k.K(h)` → número
Converte `'#rrggbb'` para o formato da memória do quadro.
```js
const n = k.K('#ffd35a');
```

### `k.KP(a)` → lista de números
Converte uma paleta inteira.
```js
const pal = k.KP(['#2d6b3c', '#6db255']);
```

### `k.mulc(c, m)` → número
Aplica a um pixel a mesma conta de `k.tinge`.
```js
const sombra = k.mulc(k.K('#ffd35a'), [0.6, 0.6, 0.7, 0, 0, 0]);
```

### `k.mixc(a, b, k)` → número
Mistura duas cores convertidas; `k` 0 dá `a`, 1 dá `b`.
```js
const meio = k.mixc(k.K('#ffffff'), k.K('#000000'), 0.5);
```

Só o motor usa: `comeca`, `guardar`, `transicao`, `bytes`.
