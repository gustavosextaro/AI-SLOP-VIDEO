# Mapas

Contornos leves em domínio público (Natural Earth), prontos para a tela 2D. Fora dela, use `M.poligonos` e desenhe os pontos como quiser.

- **Mapas:** `motor.mapa('mundo')` (177 países, leve), `'mundo-detalhado'` (para aproximar) e `'estados'` (Brasil, Estados Unidos, Canadá e mais 6 países). De bairro, cidade ou época antiga: `motor.geojson` com um arquivo de licença livre.
- **Códigos:** países têm três letras (`BRA`, `FRA`); estados, a sigla ISO (`BR-SP`). `M.ids` lista todos.
- **Item:** `M.itens` traz `{ id, nome, en, grupo, centro: [lon, lat], poligonos }`. Em `estados`, `grupo` é o país.
- **Câmera:** `{ tipo: 'globo' | 'plano', lon, lat, zoom, x, y, giro }`. `lon, lat` é o ponto do mundo no centro, `x, y` é onde ele cai no quadro e `zoom` é o raio do globo em pixels. Para mergulhar, interpole os campos; em `zoom` use `a * (b / a) ** u`.
- **Exatidão:** as fronteiras são as atuais e de fato. Território em disputa e mapa histórico pedem outra fonte, citada em `fontes.md`. O mapa plano (Mercator) aumenta o que está longe do equador: não o use para comparar tamanhos.

```js preparo
const M = motor.mapa('mundo');
const cam = { tipo: 'globo', lon: -50, lat: -10, zoom: 400, x: 540, y: 860 };
```

### `M.desenhar(ctx, cam, { ids = M.ids, cor = '#d9cfb8', borda = '#ffffff', larg = 2 })`
Pinta os itens. `cor` e `borda` aceitam uma cor ou uma função (item) → cor; `null` não pinta. `larg` é a espessura da fronteira.
```js
M.desenhar(k.ctx, cam, { cor: i => (i.id === 'BRA' ? '#58b368' : '#e8dcc0'), borda: '#8c7f66' });
```

### `M.grade(ctx, cam, { passo = 15, cor = '#ffffff33', larg = 1.5 })`
Linhas de latitude e longitude a cada `passo` graus.
```js
M.grade(k.ctx, cam, { cor: '#2f6fed' });
```

### `M.enquadrar(ids, caixa, { tipo = 'globo', margem = 0.06 })` → câmera
Câmera em que os itens cabem na `caixa` = `{ x0, y0, x1, y1 }`. `ids` é um código ou uma lista.
```js
const perto = M.enquadrar('BRA', { x0: 120, y0: 450, x1: 960, y1: 1200 });
M.desenhar(k.ctx, perto);
```

### `M.projetar(cam, lon, lat)` → [x, y, z]
Onde um lugar cai no quadro. `z` negativo quer dizer atrás do globo.
```js
const [px, py, z] = M.projetar(cam, -46.6, -23.5);
if (z > 0) k.circ(px, py, 12, { cor: '#ff5a3c' });
```

### `M.contorno(id)` → lista de [lon, lat]
O maior pedaço do item, sem ilhas. Passe por `M.projetar` e use em `motor.morfar`.
```js
const br = M.contorno('BRA').map(p => M.projetar(cam, ...p).slice(0, 2));
k.area(br, { cor: '#58b368' });
```

### `M.poligonos(id, cam)` → polígonos em pixels
Lista de polígonos; cada um é `[contorno, furo, furo...]` em pontos do quadro. Vazia se o item está atrás do globo.
```js
for (const p of M.poligonos('BRA', cam)) k.area(p[0], { cor: '#58b368' });
```

### `M.item(id)` → item
Um item pelo código, com nome e centro.
```js
const { nome, centro } = M.item('BRA');
```
