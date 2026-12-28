# Kit do esqueleto 3D liso

O que só este formato tem. Geometrias, materiais e luz: [desenho-3d-liso.md](../../referencias/desenho-3d-liso.md). Formas e texto por cima: [desenho-2d.md](../../referencias/desenho-2d.md). Tempo e matemática: [desenho-comum.md](../../referencias/desenho-comum.md).

Quadro de 1080 × 1920. Constantes: `k.COR` = `{ tinta, papel, forte, apoio }`, `k.CX` (centro) e `k.zona`.
**Título:** `{ texto, sub, cor, de, ate }`. **Rótulo:** `{ texto, x, y, alvo, cor, de, ate }`; em `alvo`, use `() => D.projetar([x, y, z], no)`. **Aviso:** `aviso: 'escala'`.

```js preparo
const D = k.estudio();
```

### `k.estudio({ clima = 'estudio', mesa = '#d9d4ca' })` → D
Mundo 3D com luz, fundo e bancada de pedra com o tampo em y = 0. `clima`: `'estudio'`, `'palco'` ou `'neon'`. `mesa: null` tira a bancada. Crie uma vez, fora de `desenhar`.
```js
const M = k.estudio({ clima: 'palco', mesa: '#8d8578' });
M.quadro();
```

### `D.quadro()`
Pinta o fundo do clima e a cena 3D. Chame depois de mover os objetos.
```js
D.cena.malha(D.G.esfera(), D.mat('#e8862e'), [0, 0.6, 0], 0.6);
D.quadro();
```
