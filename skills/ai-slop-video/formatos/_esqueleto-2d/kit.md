# Kit do esqueleto 2D

O que só este formato tem. Formas e texto: [desenho-2d.md](../../referencias/desenho-2d.md). Tempo e matemática: [desenho-comum.md](../../referencias/desenho-comum.md). Mapas: [mapas.md](../../referencias/mapas.md). Bolinhas e contadores: [simulacao.md](../../referencias/simulacao.md).

Quadro de 1080 × 1920. Constantes: `k.COR` = `{ fundo, tinta, papel, forte, apoio }`, `k.CX` (centro) e `k.zona`.
**Título:** `{ texto, sub, cor, de, ate }`. **Rótulo:** `{ texto, x, y, alvo, cor, de, ate }`. **Aviso:** `aviso: 'escala'`.

### `k.cartao(x, y, w, numero, texto, cor = COR.forte)`
Cartão branco de largura `w` e altura 230, com número grande e legenda pequena.
```js
k.cartao(240, 700, 600, '70%', 'do corpo é água');
```
