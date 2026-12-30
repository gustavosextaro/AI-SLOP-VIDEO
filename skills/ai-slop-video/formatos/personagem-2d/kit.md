# Kit do Personagem 2D

O que só este formato tem. Ficha, gestos e caras: [personagem.md](../../referencias/personagem.md). Formas e texto: [desenho-2d.md](../../referencias/desenho-2d.md). Tempo e matemática: [desenho-comum.md](../../referencias/desenho-comum.md).

Quadro de 1080 × 1920. Constantes: `k.COR` = `{ tinta, papel, forte, apoio }`, `k.CX` (centro) e `k.zona`.

| Faixa do quadro | Altura, em pixels |
|---|---|
| Título | 210 a 440 |
| Desenho: personagem, objeto, rótulos | 440 a 1250, com os pés em 1240 (`C.chao`) |
| Legenda | 1290 a 1490 |

**Título:** `{ texto, sub, cor, de, ate }`, em caixa normal. `\n` quebra em duas linhas e `*palavra*` ganha uma faixa da cor `cor`: `'Por que a *cebola*\nfaz chorar?'`. **Rótulo:** `{ texto, x, y, alvo, cor, de, ate }`. **Aviso:** `aviso: 'escala'` ou `{ texto }`.

```js preparo
const FICHA = {
  nome: 'Broto', tipo: '2d', altura: 420, largura: 420, estilo: { adesivo: 9 },
  partes: [
    { id: 'perna', espelha: true, em: [44, -80], papel: 'pe', chao: [52, 0], cor: '#3f9e6a', membro: { alcance: 90, larg: [18, 15], pe: { bola: [10, -8, 26, 14] } } },
    { id: 'cabeca', em: [0, -230], bola: [150, 160], cor: '#63c98a' },
    { id: 'braco', espelha: true, pai: 'cabeca', em: [130, 40], cor: '#3f9e6a', membro: { alcance: 120, larg: [20, 16], mao: { tipo: 'bola', r: 20 } } },
  ],
  rosto: { olhos: { x: 52, y: -20, r: [32, 38], iris: '#2f5d3a' }, boca: { y: 50, larg: 32 } },
};
const C = k.cenario('ceu'), H = k.personagem(FICHA);
```

## Palco

### `k.cenario(nome, { chao = 1240, vinheta = 0.36, ...o } = {})` → C
Cenário em camadas que andam com a câmera. Crie fora de `desenhar`. `chao` é a altura, em pixels, em que os pés pisam; `vinheta`, o escuro das bordas.

| `nome` | Combina com | Opções |
|---|---|---|
| `'ceu'` | ar livre, campo | `hora` (`'dia'`, `'tarde'`, `'noite'`), `cor` da grama. Tem um sol (ou lua) no alto à direita, perto de `[894, 309]`: `sol: false` tira, `sol: [x, y]` muda de lugar |
| `'cidade'` | trabalho, dinheiro, trânsito | `hora` (padrão `'noite'`) |
| `'espaco'` | universo, ideia gigante | `cor` do planeta |
| `'mar'` | fundo do mar, pressão | |
| `'floresta'` | bicho, planta, lenda | `cor` das folhas |
| `'cozinha'` | comida, química de casa | `cor` da parede, `cor2` do armário |
| `'quarto'` | sono, casa, estudo | `cor` da parede, `cor2` do piso, `hora` na janela |
| `'corpo'` | dentro do corpo | `cor` |
| `'estudio'` | um objeto só, comparação | `cor` |

**Outro lugar:** passe `{ camadas, vivo, perto }` no lugar do nome. `camadas` = `[[profundidade, (g, L, A) => { ... }], ...]`, de trás para a frente, com 0 parado no fundo e 1 no chão. Cada uma é desenhada uma vez num Canvas 2D de `L` × `A` = 1360 × 2200, com 140 px de sobra em cada lado: o chão fica em `chao + 140`. `vivo(g, t)` desenha o que se mexe, por cima delas, em 1080 × 1920; `perto(g, w, h)`, folhas ou bordas desfocadas na frente de tudo.
```js
const favo = k.cenario({ camadas: [[0, (g, L, A) => { g.fillStyle = '#7a3f10'; g.fillRect(0, 0, L, A); }], [1, (g, L, A) => { g.fillStyle = '#e8a63a'; g.fillRect(0, 1380, L, A); }]] }, { chao: 1240 });
favo.fundo(c.t);
```

### `C.fundo(t, cam)`
Pinta o cenário. Primeira linha de `desenhar`. `cam` = `[x, y]` de -1 a 1 move a câmera; sem ele, ela respira sozinha.
```js
C.fundo(c.t, [0.4, 0]);
```

### `C.frente(t, cam)`
Bordas escuras, textura e o que fica na frente da câmera. Última linha de `desenhar`. `C.chao` guarda a altura do chão.
```js
C.frente(c.t);
```

### `k.camera({ x = 540, y = 960, zoom = 1, gira = 0, treme = 0, t = 0 } = {}, fn)`
Tudo que `fn` desenhar é visto de perto (`zoom`), inclinado (`gira`) ou tremendo (`treme` de 0 a 1, com `t: c.t`), com `x, y` no centro do quadro.
```js
k.camera({ x: 600, y: 1000, zoom: 1.2 }, () => { C.fundo(c.t); H.desenhar(k.gesto('fala', c.t), { x: 600 }, c.t); });
```

### `k.contato(x, y, larg, forca = 0.35)`
Sombra no chão, embaixo de um objeto.
```js
k.contato(540, 1240, 300);
```

## Personagem

### `k.personagem(ficha)` → H
Cria o personagem da ficha, uma vez, fora de `desenhar`. A ficha está explicada em [personagem.md](../../referencias/personagem.md). `H.altura`, `H.ficha` e `H.partes` também servem.
```js
const P = k.personagem(FICHA);
P.desenhar(k.gesto('comemora', 1, 'feliz'), { x: 540, y: 1240 }, 1);
```

### `H.atua(c, L, onde = {})` → H
A atuação inteira da cena: `L` = `[[quando, gesto, cara, muda], ...]`. Cada troca antecipa, passa do ponto e assenta; antena, orelha e rabo seguem atrasados; a boca acompanha a fala.
`onde` = `{ x, y, esc, gira, espelho, sombra }`, com `x, y` no chão entre os pés, ou uma função de `t` que devolve isso, para andar, pular ou voar. `gira` tomba o personagem em volta dos pés, em radianos. `muda` aceita `alvo: [x, y]`, em pixels do quadro mesmo com ele tombado: a mão vai até lá e o olho acompanha.
```js
H.atua(c, [['inicio', 'fala', 'sorriso'], ['inicio+0.5', 'aponta', 'espanto', { alvo: [800, 900] }]], { x: 340, y: 1240 });
```
Dentro de `k.grupo`, o `alvo` passa a ser lido nas coordenadas do grupo. Para tombar o personagem, use `gira` em `onde`, ou `inclina` na pose, e não um grupo girado em volta de `H.atua`.

### `H.desenhar(P0, onde = {}, t = 0, A = { giro: 0, vx: 0, vy: 0 })` → H
Uma pose só, sem transição. `P0` vem de `k.gesto`; `A` é a velocidade do corpo, para o balanço das peças soltas.
```js
H.desenhar(k.gesto('pensa', 0.5, 'duvida'), { x: 540, y: 1240, esc: 0.8 }, 0.5);
```

### `H.mao(i)` → [x, y]
Onde está a mão `0` (esquerda da tela) ou `1`, no quadro, depois de desenhar. Desenhe ali o objeto que ele segura.
```js
const m = H.mao(1);
```

### `H.ponto(n)` → [x, y]
Onde está o `'rosto'` ou a `'boca'`, depois de desenhar. Serve para balão, lágrima ou câmera.
```js
const r = H.ponto('rosto');
```

### `H.gesto(nome, t = 0, rosto = 'neutra', muda = {})` → pose
O mesmo que `k.gesto`.
```js
const pose = H.gesto('solto');
```

### `k.gesto(nome, t = 0, rosto = 'neutra', muda = {})` → pose
Pose viva, com respiração e piscada em `t` segundos. A lista de gestos e caras está em [personagem.md](../../referencias/personagem.md).
```js
H.desenhar(k.gesto('mao-na-cara', 2, 'pasmo', { lado: -1 }), { x: 540, y: 1240 }, 2);
```

## Objetos

### `k.volume(d, cor, o = {})`
Forma com luz de cima à esquerda, sombra própria e brilho. `d` é um caminho SVG, ou `{ pontos: [[x, y], ...] }`, `{ bola: [x, y, rx, ry] }`, `{ caixa: [x, y, w, h, raio] }`, `{ linha: [...], larg }`. Opções: `borda` (cor) e `larg` dela, `brilho`, `claro` e `escuro` (0 a 1), e as de `k.grupo` (`x`, `y`, `rot`, `esc`, `alfa`).
```js
k.volume({ pontos: [[540, 700], [660, 820], [620, 960], [460, 960], [420, 820]] }, '#e8402f', { borda: '#ffffff', larg: 10 });
```

### `k.adesivo(fn, o = {})`
O que `fn(g)` desenhar, no Canvas 2D que ela recebe, ganha um contorno único em volta de tudo e sombra. `o` = `{ larg, cor, sombra, caixa }`; passe `caixa: [x0, y0, x1, y1]` em volta do desenho, senão fica lento.
```js
k.adesivo(g => { g.fillStyle = '#ffb02e'; g.fillRect(440, 800, 120, 160); g.fillRect(520, 860, 140, 60); }, { larg: 10, caixa: [430, 790, 670, 970] });
```

### `k.tom(cor, k)` → cor
Clareia (`k` até 1) ou escurece (até -1) sem sujar de cinza.
```js
const sombra = k.tom('#ffc62e', -0.3);
```

### `k.funde(a, b, u)` → cor
Mistura de duas cores: `u` 0 é `a`, 1 é `b`.
```js
const meio = k.funde('#ffc62e', '#e8402f', 0.5);
```

## Efeitos

### `k.estalo(x, y, u, { cor = COR.forte, r = 150, n = 10 } = {})`
Riscos que se abrem num impacto. `u` de 0 a 1 é o andamento, por exemplo `c.lin('corte', 0.35)`.
```js
k.estalo(540, 900, 0.4);
```

### `k.brilho(x, y, r, { cor = '#ffffff', borda = '#ffd76a', gira = 0 } = {})`
Estrela de quatro pontas, de raio `r`.
```js
k.brilho(540, 900, 60);
```

### `k.gota(x, y, r, { cor = '#5cc8ff', gira = 0 } = {})`
Gota com volume, de raio `r`.
```js
k.gota(540, 900, 40);
```
