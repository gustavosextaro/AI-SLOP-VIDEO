# Kit do Personagem 3D

O que só este formato tem. Ficha, gestos e caras: [personagem.md](../../referencias/personagem.md). Formas orgânicas, materiais e luz: [desenho-3d-liso.md](../../referencias/desenho-3d-liso.md). Formas e texto por cima: [desenho-2d.md](../../referencias/desenho-2d.md). Tempo e matemática: [desenho-comum.md](../../referencias/desenho-comum.md).

Quadro de 1080 × 1920. Em metros: um personagem tem perto de 1,3 de altura, os pés ficam em y = 0 e ele olha para +z. A 6 m de distância cabem 1,6 m de largura no quadro. Constantes: `k.COR` = `{ tinta, papel, forte, apoio, sub }`, `k.CX` (centro) e `k.zona`.
**Título:** `{ texto, sub, cor, de, ate }`. **Rótulo:** `{ texto, x, y, alvo, cor, de, ate }`; em `alvo`, use `() => D.projetar([x, y, z])`. **Aviso:** `aviso: 'escala'` ou `{ texto }`.

```js preparo
const D = k.estudio(), bola = D.G.organico([{ bola: [0, 0.4, 0], r: 0.4 }]);
const FICHA = {
  nome: 'Broto', tipo: '3d', altura: 0.9, material: 'pelo',
  partes: [
    { id: 'cabeca', em: [0, 0.4, 0], organico: [{ bola: [0, 0, 0], r: [0.36, 0.38, 0.32], cor: '#63c98a' }] },
    { id: 'orelha', espelha: true, pai: 'cabeca', em: [0.16, 0.34, 0], cor: '#3f9e6a', organico: [{ bola: [0.04, 0.12, 0], r: [0.07, 0.16, 0.05] }], mexe: { mola: 0.6, animo: [-0.5, 0.2] } },
    { id: 'braco', espelha: true, pai: 'cabeca', em: [0.3, -0.08, 0.05], cor: '#63c98a', membro: { alcance: 0.34, r: [0.06, 0.05] } },
  ],
  rosto: { olhos: { x: 0.13, y: 0.08, r: 0.075, iris: '#3f6b3a' }, boca: { y: -0.1, larg: 0.08 } },
};
const H = k.personagem(D, FICHA);
```

## Mundo

### `k.estudio({ fundo = ['#ff9a6b', '#ffd9a8'], chao = '#e8935a', contra = '#bfe3ff', noite = false } = {})` → D
Mundo 3D com luz quente, contraluz e chão que some no fundo. `fundo` é a cor de cima e a de baixo; `chao` pede um tom mais escuro que a de baixo; `contra` é a cor da luz de trás; `noite` troca para luz fria com brilho. Crie um só, fora de `desenhar`.
```js
const M = k.estudio({ fundo: ['#0d5f9c', '#63cfd6'], chao: '#c9b184' });
M.quadro();
```

### `D.lugar({ fundo = D.cores, chao = null, contra = '#bfe3ff', noite = false } = {})` → D
Muda cores e luz do mesmo mundo: um lugar por bloco do vídeo. Chame no começo de `desenhar`.
```js
D.lugar({ fundo: ['#030a18', '#0a2a40'], chao: '#0c2c3c', noite: true });
D.quadro();
```

### `D.quadro()`
Pinta o fundo e a cena 3D. Chame depois de mover tudo. O chão (`D.piso`) começa a sumir 1 m atrás de `D.cam.alvo`.
```js
D.cam.pos = [0, 1.2, 5];
D.quadro();
```

## Personagem

### `k.personagem(D, ficha)` → H
Cria o personagem da ficha, uma vez, fora de `desenhar`. A ficha está explicada em [personagem.md](../../referencias/personagem.md). `H.altura`, `H.ficha`, `H.partes` (nomes das peças) e `H.no` (nó inteiro) também servem.
```js
const P = k.personagem(D, FICHA);
P.desenhar(k.gesto('comemora', 1, 'feliz'), { x: 0.6 }, 1);
D.quadro();
```

### `H.atua(c, L, onde = {})` → H
A atuação inteira da cena: `L` = `[[quando, gesto, cara, muda], ...]`. Cada troca antecipa, passa do ponto e assenta; orelha, rabo e antena seguem atrasados; a boca acompanha a fala.
`onde` = `{ x, y, z, esc, vira }`, ou uma função de `t` que devolve isso, para andar ou cair. `muda` aceita `alvo: [x, y, z]`: a mão vai até lá e o olho acompanha.
```js
H.atua(c, [['inicio', 'fala', 'sorriso'], ['inicio+0.5', 'aponta', 'espanto', { alvo: [0.8, 0.9, 0] }]], { x: -0.3 });
D.quadro();
```

### `H.desenhar(P0, onde = {}, t = 0, A = { giro: 0, vx: 0, vy: 0 })` → H
Uma pose só, sem transição. `P0` vem de `k.gesto`; `A` é a velocidade do corpo, para o balanço das peças soltas.
```js
H.desenhar(k.gesto('pensa', 0.5, 'duvida'), { x: 0.2, vira: 0.3 }, 0.5);
D.quadro();
```

### `H.mao(i)` → [x, y, z]
Onde está a mão `0` (esquerda da tela) ou `1`, depois de desenhar. Serve para prender um objeto.
```js
const m = H.mao(1);
```

### `H.ponto(n)` → [x, y, z]
Onde está o `'rosto'` ou a `'boca'`, depois de desenhar. Serve para aproximar a câmera.
```js
D.cam.alvo = H.ponto('rosto');
D.cam.pos = [0, 0.8, 3];
D.quadro();
```

### `H.peca(id)` → nó
Uma peça da ficha, para pendurar algo nela: `H.peca('cabeca').malha(...)`.
```js
H.peca('cabeca').malha(bola, D.mat('#ff5a3c'), [0, 0.4, 0], 0.3);
D.quadro();
```

### `H.forma(id)` → forma
A forma orgânica de uma peça, para `k.encosta` e `k.boca`.
```js
const f = H.forma('cabeca');
```

### `H.mostrar(v)` → H
Mostra ou esconde.
```js
H.mostrar(false);
```

### `H.gesto(nome, t = 0, rosto = 'neutra', muda = {})` → pose
O mesmo que `k.gesto`.
```js
const pose = H.gesto('solto');
```

### `k.gesto(nome, t = 0, rosto = 'neutra', muda = {})` → pose
Pose viva, com respiração e piscada em `t` segundos. A lista de gestos e caras está em [personagem.md](../../referencias/personagem.md).
```js
H.desenhar(k.gesto('mao-na-cara', 2, 'pasmo', { lado: -1 }), {}, 2);
D.quadro();
```

## Rosto em qualquer coisa

### `k.olho(D, pai, { pos = [0, 0, 0], r = 0.08, iris = '#6b3f22', palpebra = '#e9b48c', branco = '#fbf8f2', tamanho = 0.62, fenda = false, cilio = '#2b1a16' } = {})` → o
Olho de vidro com pálpebras, preso ao nó `pai`, para dar cara a um figurante sem ficha. `pos` é o centro da bola, um pouco para dentro da pele; `palpebra`, a cor da pele em volta; `tamanho`, quanto a íris ocupa; `fenda`, pupila de gato; `cilio`, o risco do olho fechado. Mova com `o.olhar(x, y, { fecha, sorri, susto, bravo, riso })`: `x, y` de -1 a 1 e o resto de 0 a 1.
```js
const g = D.cena.grupo({ pos: [0.9, 0, 0.6] });
g.malha(bola, D.mat('#7cc46a', { veludo: 0.8 }));
for (const s of [-1, 1]) k.olho(D, g, { pos: [s * 0.15, 0.52, 0.32], palpebra: '#5ea352' }).olhar(0.5, 0);
D.quadro();
```

### `k.boca(D, pai, forma, { centro = [0, 0], largura = 0.13, frente = 3, labio = '#a3493f', dentes = true } = {})` → b
Boca colada numa forma de `D.G.organico`. `centro` é `[x, y]` visto de frente; `frente`, um z fora da forma, de onde ela procura a superfície. Mova com `b.falar({ abre, largo, sorri, torto, firme })`, ou `b.falar(c.fala)`.
```js
const q = D.cena.grupo({ pos: [0.9, 0, 0.6] });
q.malha(bola, D.mat('#7cc46a'));
k.boca(D, q, bola, { centro: [0, 0.3] }).falar({ abre: 0.6, sorri: 0.5 });
D.quadro();
```

### `k.encosta(forma, x, y, frente = 3)` → z
Profundidade em que o ponto encosta na forma, visto de frente. Para colar estampa, broche ou pinta.
```js
const z = k.encosta(bola, 0, 0.4);
```
