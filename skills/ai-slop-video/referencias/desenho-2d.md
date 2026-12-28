# Desenho vetorial 2D

Superfície de 1080 × 1920 com bordas suaves, para infográfico, ranking, escala, mapa e simulação.

- **Origem** no canto superior esquerdo, y para baixo, tudo em pixels do vídeo.
- **Zona segura (orgânico):** x de 56 a 984, y de 210 a 1500. `k.zona` traz os valores do projeto e `k.CX` o centro.
- **Cores:** qualquer cor de CSS (`'#ff5a3c'`, `'#00000040'` com transparência) ou um degradê.
- **Ângulos** em radianos, no sentido do relógio.
- `k.ctx` é um Canvas 2D comum, para o que não houver atalho. Texto escrito com `k.ctx.fillText` também entra na conferência.
- Opções de quase toda forma: `cor` (preenche), `borda` (cor do contorno), `larg` (espessura), `sombra` (`true` ou `{ cor, borrao, x, y }`). Sem `cor` nem `borda`, nada aparece.
- `k.canvas` é o quadro inteiro, caso precise dele como imagem.

```js preparo
const x = 200, y = 700;
```

## Formas

### `k.fundo(cor)`
Pinta o quadro inteiro. Costuma ser a primeira linha de `desenhar`.
```js
k.fundo('#f4efe4');
```

### `k.ret(x, y, w, h, o = {})`
Retângulo a partir do canto superior esquerdo; `r` arredonda os cantos.
```js
k.ret(200, 700, 680, 220, { r: 32, cor: '#ffffff', sombra: true });
```

### `k.circ(x, y, r, o = {})`
Círculo pelo centro. `ry` faz elipse e `rot` gira.
```js
k.circ(540, 860, 120, { cor: '#ff5a3c', borda: '#ffffff', larg: 10 });
```

### `k.linha(P, o = {})` → [x, y] do fim do traço
Linha pelos pontos `P` = `[[x, y], ...]`. Opções: `cor`, `larg`, `suave` (curva pelos pontos), `fechada`, `ate` (0 a 1, quanto do traço já apareceu), `traco` (tracejado, `[cheio, vazio]`), `ponta` (seta no fim), `sombra`.
```js
const fim = k.linha([[200, 900], [480, 700], [860, 780]], { suave: true, ate: 0.7, larg: 14, cor: '#2f6fed', ponta: true });
```

### `k.area(P, o = {})`
Forma cheia fechada pelos pontos; `suave` arredonda tudo.
```js
k.area([[540, 600], [760, 900], [320, 900]], { cor: '#ffd166', suave: true });
```

### `k.anel(x, y, r, v, o = {})`
Anel de progresso que começa no alto; `v` de 0 a 1. Opções: `cor`, `fundo` (cor do trilho), `larg`.
```js
k.anel(540, 860, 200, 0.65, { cor: '#2f6fed', fundo: '#00000018', larg: 34 });
```

### `k.caminho(d, o = {})`
Desenho no formato de caminho SVG (o atributo `d`), com `x`, `y`, `esc`, `rot` e `regra` (`'evenodd'` abre furos). Só use desenho seu ou de licença livre.
```js
k.caminho('M0 30 C-60 -30 -30 -75 0 -40 C30 -75 60 -30 0 30Z', { x: 540, y: 860, esc: 3, cor: '#ff2d3f' });
```

## Texto

### `k.texto(s, x, y, o = {})` → largura
`y` é a linha de base. Opções: `tam` (altura, padrão 64), `fonte` (`'texto'`, `'titulo'`, `'redonda'`), `cor`, `al` (`'l'`, `'c'`, `'r'`), `contorno` (cor), `larg` (espessura do contorno), `max` (encolhe para caber nessa largura), `sombra`.
```js
k.texto('8.849 m', 540, 860, { tam: 120, fonte: 'titulo', al: 'c', max: 800 });
```

### `k.bloco(s, x, y, larg, o = {})` → altura usada
Texto que quebra em linhas dentro de `larg`. Aceita as opções de `k.texto`, mais `entre` (distância entre linhas, 1.25). Aqui `tam` é 48 por padrão e `fonte` funciona igual.
```js
k.bloco('Um texto um pouco mais comprido que a largura pedida', 200, 700, 500, { tam: 44 });
```

### `k.medir(s, tam = 64, f = 'texto')` → largura
Mede sem desenhar.
```js
const larg = k.medir('8.849 m', 120, 'titulo');
```

### `k.fonte(nome, arquivo)`
Registra uma .ttf ou .otf com o apelido `nome`. Faça em `formato.js`, com a fonte dentro da pasta do formato e licença livre.
```js sem-teste
k.fonte('manchete', motor.pastaFormato + '/fontes/MinhaFonte.ttf');
```

### `k.decorativo(fn)`
Texto de cenário (placa, embalagem) que não precisa ser lido: a conferência não o cobra.
```js
k.decorativo(() => k.texto('PADARIA', 60, 100, { tam: 40 }));
```

## Agrupar, recortar e iluminar

### `k.grupo(o, fn)`
Move, aumenta, gira ou apaga em conjunto tudo que `fn` desenhar. Opções: `x`, `y`, `rot`, `esc` (número ou `[x, y]`), `alfa` (0 a 1). Dentro, a origem passa a ser `x, y`.
```js
k.grupo({ x: 540, y: 860, rot: 0.2, esc: 1.3, alfa: 0.8 }, () => k.ret(-80, -80, 160, 160, { cor: '#2f6fed' }));
```

### `k.mascara(forma, fn)`
`fn` só aparece dentro da forma. `forma` recebe um caminho `P` para você riscar: `P.arc(...)`, `P.roundRect(...)`, `P.moveTo(...)`.
```js
k.mascara(P => P.arc(540, 860, 160, 0, 7), () => k.ret(300, 860, 480, 300, { cor: '#36a3dc' }));
```

### `k.brilho(raio, forca, fn)`
O que `fn` desenhar ganha um halo de luz de `raio` pixels e `forca` de 0 a 1. É a peça mais lenta: use uma vez por quadro, com tudo que brilha dentro.
```js
k.brilho(30, 0.8, () => k.circ(540, 860, 80, { cor: '#58e0c8' }));
```

### `k.degrade(x0, y0, x1, y1, cores)` → cor
Degradê do primeiro ao segundo ponto. `cores` = lista de cores, ou de `[posição de 0 a 1, cor]`.
```js
k.fundo(k.degrade(0, 0, 0, 1920, ['#fdf6e8', '#f3dcc0']));
```

### `k.degradeRadial(x, y, r, cores)` → cor
Degradê do centro para fora.
```js
k.circ(540, 860, 200, { cor: k.degradeRadial(480, 800, 260, ['#ffffff', '#ff5a3c']) });
```

### `k.tela(w, h, fn)` → imagem
Desenha uma vez numa folha à parte; `fn` recebe o ctx dela. Faça fora de `desenhar` e mostre com `k.ctx.drawImage`. Texto escrito aqui dentro não é visto pela conferência.
```js
const selo = k.tela(200, 200, g => { g.fillStyle = '#ff5a3c'; g.fillRect(0, 0, 200, 200); });
k.ctx.drawImage(selo, 440, 760);
```

Só o motor usa: `comeca`, `guardar`, `transicao`, `bytes`.
