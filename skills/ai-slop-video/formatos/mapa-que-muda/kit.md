# Kit do mapa que muda

O que só este formato tem. Formas, texto e máscaras: [desenho-2d.md](../../referencias/desenho-2d.md). Tempo e matemática: [desenho-comum.md](../../referencias/desenho-comum.md). Códigos dos lugares, GeoJSON e contornos históricos: [mapas.md](../../referencias/mapas.md).

Quadro de 1080 × 1920. A Terra é uma foto de satélite da NASA projetada na mesma conta de `motor.mapa`: tudo que se pinta por cima encaixa no relevo.

- **Constantes:** `k.CX`, `k.zona`, `k.COR` = `tinta papel ouro verde ciano coral laranja rosa roxo lima`.
- **Título** (topônimo sob o ano): `{ texto, sub, cor, de, ate }`. **Rótulo:** `{ texto, x, y, alvo, cor, de, ate }`; no `alvo`, use `c => k.ponto(cam, lon, lat)`. **Aviso:** `{ texto, y, de, ate }`; cite a fonte dos limites.
- **Alturas:** ano em 300, título em 412, território de 460 a 1250, aviso em 1264, legenda de 1320 a 1500.
- **Ordem de desenho:** `terra` → `fronteiras` → `territorio` → `nome`, `pulso`, `alfinete`, `rota` → `ano`.
- **Câmera:** `{ tipo: 'globo', lon, lat, zoom, x, y }`; `zoom` é o raio do planeta em pixels (400 mostra o globo inteiro). Sempre `globo`, nunca `plano`.
- **Limite da foto:** acima de `zoom` 9000 (um estado pequeno enchendo a tela) o relevo fica borrado. Para cidade ou bairro, use outro formato.

Preparo usado nos exemplos abaixo:
```js preparo
const M = motor.mapa('mundo');
const cam = k.enquadra(M, ['BRA']);
```

## Terra e câmera

### `k.terra(cam, o = {})`
O planeta, as estrelas e o ar em volta. Vem primeiro em todo quadro. Opções: `escuro` (0 a 1, apaga a foto para as cores saltarem; 0.16 é bom).
```js
k.terra({ tipo: 'globo', lon: -40, lat: 0, zoom: 420, x: k.CX, y: 880 }, { escuro: 0.16 });
```

### `k.enquadra(M, ids, o = {})` → câmera
Câmera que encaixa os lugares na área livre. Opções: `margem`, `caixa` (muda `x0`, `x1`, `y0`, `y1`).
```js
const c1 = k.enquadra(M, ['ARG', 'CHL'], { caixa: { y0: 520 } });
```

### `k.voo(c, quadros)` → câmera
A câmera do instante. `quadros` = lista `[referência de tempo, câmera]`; repita a mesma câmera em dois tempos para ficar parada. Ela sempre respira um pouco.
```js
const longe = { tipo: 'globo', lon: 0, lat: 10, zoom: 400, x: k.CX, y: 880 };
const agora = k.voo(c, [['inicio', longe], ['fim', cam]]);
```

### `k.entre(a, b, u)` → câmera
Ponto do caminho entre duas câmeras, para um voo feito à mão.
```js
const meio = k.entre({ ...cam, zoom: 400 }, cam, 0.5);
```

### `k.ponto(cam, lon, lat)` → [x, y, frente]
Onde um lugar cai na tela. `frente` negativo quer dizer do outro lado do planeta.
```js
const [x, y] = k.ponto(cam, -46.6, -23.5);
```

## Território

### `k.territorio(M, ids, cam, o = {})`
Pinta um ou vários lugares como **uma peça só**, sem emenda entre eles: é assim que dois estados viram um. Opções: `cor`, `forca` (0.72, quanto cobre a foto), `alfa`, `borda` (cor; `null` tira), `larg`, `brilho` (0 a 1), `sombra: false`, `dentro` (função `(g, caixa)` que desenha recortado no território: veja `k.bandeira`), `de` `[lon, lat]` com `u` (0 a 1: a cor se espalha a partir do ponto). Enquanto `u` cresce, use `larg: 0`.
```js
k.territorio(M, ['BRA', 'URY'], cam, { cor: k.COR.laranja, brilho: 0.8, de: [-55, -15], u: 0.7, larg: 0 });
```

### `k.transforma(A, B, u, cam, o = {})`
Fronteira que escorrega de um contorno para outro. `A` e `B` são listas `[lon, lat]` de um GeoJSON **com fonte** ou de `M.contorno(id)`. Aceita as opções de `k.territorio`.
```js
k.transforma(M.contorno('PRY'), M.contorno('BOL'), 0.4, cam, { cor: k.COR.coral });
```

### `k.fronteiras(M, cam, o = {})`
Linhas finas dos vizinhos, sem pintar. Opções: `ids`, `cor`, `larg`. Lembre que são as linhas de **hoje**.
```js
k.fronteiras(M, cam, { cor: '#ffffff80', larg: 3 });
```

### `k.bandeira(cores, o = {})` → função para `dentro`
Faixas de cor recortadas no território. Opções: `vertical: true`, `pesos` (largura de cada faixa), `sobre` (função `(g, b)` para um símbolo; `b` tem `x`, `y`, `w`, `h`).
```js
k.territorio(M, 'COL', cam, { dentro: k.bandeira(['#ffd91a', '#1c3f9e', '#e2362f'], { pesos: [2, 1, 1] }) });
```

## Lugares e caminhos

### `k.nome(s, cam, lon, lat, o = {})`
Nome preso ao chão. `\n` quebra a linha. Opções: `tam` (44), `cor`, `contorno`, `alfa`, `esc`, `dx`, `dy`, `max`.
```js
k.nome('MATO\nGROSSO', cam, -55.9, -12.9, { tam: 50 });
```

### `k.pulso(cam, lon, lat, t, o = {})`
Ponto com ondas, para chamar o olho. Passe `c.t`. Opções: `cor`, `r`.
```js
k.pulso(cam, -47.8, -15.8, c.t, { cor: k.COR.ciano, r: 90 });
```

### `k.alfinete(cam, lon, lat, u, o = {})`
Alfinete que cai do alto; `u` de 0 a 1. Opções: `texto`, `cor`, `esc`.
```js
k.alfinete(cam, -60, -3, 1, { texto: 'MANAUS' });
```

### `k.rota(cam, A, B, u, o = {})` → [x, y] da ponta
Arco pelo caminho mais curto do globo, de `[lon, lat]` a `[lon, lat]`. Serve para viagem, migração, comércio. Opções: `cor`, `altura` (0.12; 0 encosta no chão), `traco`.
```js
k.rota(cam, [-60, -3], [-43, -22], 0.8, { cor: k.COR.coral, altura: 0.3 });
```

## Tempo

### `k.anoEm(c, etapas, corre = 0.55)` → ano
O número do instante. `etapas` = lista `[referência, ano]`; ele corre nos `corre` segundos antes de cada referência e para em cima dela.
```js
const v = k.anoEm(c, [['inicio', 2000], ['fim', 1900]], 1);
```

### `k.ano(v, o = {})`
O número enorme inclinado, marca do formato. Negativo vira a.C. Opções: `x`, `y`, `tam`, `cor`, `esc` (dê um tranco com `c.batida`), `alfa`.
```js
k.ano(1950, { esc: 1 + 0.1 * c.batida('inicio') });
```

### `k.linhaDoTempo(anos, v, o = {})`
Régua com as datas e o ponto que anda até `v`, na ordem dada. Útil sem fala. Opções: `x0`, `x1`, `y`, `cor`. Fica na altura do título: use um ou outro.
```js
k.linhaDoTempo([2026, 1970, 1900], 1950, { cor: k.COR.ciano });
```
