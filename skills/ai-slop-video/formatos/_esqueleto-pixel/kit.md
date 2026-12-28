# Kit do esqueleto de pixels

O que só este formato tem. Formas, texto e câmera: [desenho-pixel.md](../../referencias/desenho-pixel.md). 3D de poucos polígonos: [desenho-3d.md](../../referencias/desenho-3d.md). Tempo e matemática: [desenho-comum.md](../../referencias/desenho-comum.md).

Quadro de 270 × 480. Constantes: `k.COR` = `{ ceu, chao, tinta, papel, forte, apoio }`, `k.CX` (centro) e `k.zona`.
**Título:** `{ texto, sub, cor, de, ate }`. **Rótulo:** `{ texto, x, y, alvo, cor, de, ate }`. **Aviso:** `aviso: 'escala'`.

### `k.caixa(x0, y0, x1, y1, borda = COR.papel)`
Faixa escura com borda de 1 pixel, igual à do título.
```js
k.caixa(80, 180, 190, 210);
```

### `k.moeda(x, y, r, t)`
Disco de raio `r` que gira em torno do próprio eixo. Passe `c.t` em `t`.
```js
k.moeda(135, 200, 30, 0.2);
```
