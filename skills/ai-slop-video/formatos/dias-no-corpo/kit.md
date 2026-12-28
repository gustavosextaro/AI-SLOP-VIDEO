# Kit do dias no corpo

O que só este formato tem. Formas, texto e máscaras: [desenho-2d.md](../../referencias/desenho-2d.md). Tempo e matemática: [desenho-comum.md](../../referencias/desenho-comum.md).

Quadro de 1080 × 1920. Tudo tem volume: sombra embaixo, brilho molhado em cima. Carne e tubos são calculados ponto a ponto, por isso `k.tunel` e `k.tecido` cobrem a tela inteira e vêm primeiro.

- **Constantes:** `k.CX`, `k.zona`, `k.COR` = `tinta papel carne rosa fundo arteria veia osso gordura ar amarelo verde laranja noite`.
- **Título:** `{ texto, cor, de, ate }`, uma linha curta logo abaixo do tempo (y 432). **Rótulo:** `{ texto, x, y, alvo, cor, de, ate }`. **Aviso:** `aviso: 'escala'` ou `{ texto, y, de, ate }`; é onde vai a fonte.
- **Alturas:** tempo em 300, título em 432, desenho de 480 a 1250, aviso em 1264, legenda até 1500.
- **Regra:** `k.tempo` é a última chamada de **toda** cena, sempre com a mesma lista.

## Tempo

### `k.tempo(c, etapas, o = {})`
A caixa branca com o tempo de agora. `etapas` = lista `[referência, texto]` única para o vídeo; ela troca sozinha com um salto, e o risco vermelho mostra quanto falta. Opções: `x`, `y`.
```js
k.tempo(c, [['inicio', 'DIA 1'], ['fim', 'DIA 30']]);
```

## Lugares por dentro

### `k.tunel(t, o = {})`
Voo por dentro de um tubo vivo: garganta, artéria, intestino. Passe `c.t`. Opções: `cor` (parede), `fim` (cor do fundo), `vel` (0.8), `aneis` (0.5 liso, 1.5 muito anelado), `raio` (420), `x`, `y` (para onde o tubo segue; mexa devagar para fazer curva), `cartilagem` (0 a 1: anéis claros em C, para a traqueia), `sujo` (0 a 1) com `corSujo` (placas grudadas), `luz` (cor da claridade no fundo), `foco` (borrão em pixels), `escuro` (0 a 1).
```js
k.tunel(c.t, { cor: '#e8a08c', aneis: 1.4, vel: 1, sujo: 0.3, luz: '#ffd9a880' });
```

### `k.tecido(t, o = {})`
Parede vista de frente, bom fundo para órgão ou lente. Opções: `cor`, `tipo` (`dobras`, `bolhas` para células coladas, `liso`), `escala`, `vel`, `foco`, `escuro`.
```js
k.tecido(c.t, { cor: '#e0a25e', tipo: 'bolhas', escala: 0.8 });
```

### `k.vaso(t, o = {})`
Vaso aberto ao meio, de lado a lado da tela, com a parede em camadas e o sangue correndo. Opções: `y`, `abertura` (0 estreito a 1 largo), `vel`.
```js
k.vaso(c.t, { y: 840, abertura: 0.8, vel: 0.4 });
```

### `k.estudio(cor = COR.noite, o = {})`
Fundo liso com luz no meio, para descansar o olho. Opções: `x`, `y`, `claro` (0 a 1).
```js
k.estudio('#0b2a3d', { claro: 0.34 });
```

## Pessoa

### `k.perfil(o = {})`
Cabeça e pescoço em corte, de lado: boca, língua, traqueia, esôfago, cérebro, coluna. Desenho de 1200 × 2500; use dentro de `k.camera` (boca em 300, 806; peito em 580, 1800). Opção: `pele`.
```js
k.camera(560, 900, 1.05, () => k.perfil({ pele: '#8a5a3c' }));
```

### `k.caminho(via, u)` → [x, y, ângulo]
Ponto do trajeto dentro do perfil. `via`: `'ar'` (traqueia) ou `'gole'` (esôfago); `u` de 0 (fora da boca) a 1. Use para a cápsula, a gota ou a mordida.
```js
const [x, y, ang] = k.caminho('gole', 0.4);
```

### `k.fluxo(t, via = 'ar', o = {})`
Fumaça, vapor ou líquido seguindo o trajeto. Opções: `cor`, `n`, `r`, `vel`, `alfa`, `de` e `ate` (0 a 1: trecho ocupado; suba `de` para acabar).
```js
k.camera(560, 900, 1.05, () => k.fluxo(c.t, 'gole', { cor: '#7fd0ff', n: 80 }));
```

### `k.corpo(t, o = {})`
Corpo de vidro de frente, com esqueleto e órgãos; diz **onde** fica antes de mergulhar. 0,0 é o meio do peito. Opções: `orgaos` (lista), `aceso` (um nome ou lista; o resto apaga), `bpm`, `fluxo` (ar, se o pulmão estiver aceso), `x`, `y`, `esc`, `rot`, `alfa`. Nomes: `cerebro`, `pulmoes`, `coracao`, `figado`, `estomago`, `rins`, `intestino`.
```js
k.corpo(c.t, { y: 860, orgaos: ['cerebro', 'coracao', 'rins'], aceso: 'rins' });
```

### `k.figura(t, o = {})`
Pessoa inteira de vidro, de lado, com ossos: anda, sobe, corre, senta. 0,0 é o quadril; altura de 950. Opções: `maoP`, `maoF`, `peP`, `peF` (pontos em relação ao quadril; P perto, F ao fundo; pé no chão em y 360), `vira`, `cabeca` (giro), `bpm`, `corAceso`, `orgaos: false`, `cor`, `x`, `y`, `esc`, `rot`.
```js
k.figura(c.t, { y: 1000, peP: [120, 350], peF: [-110, 340], maoP: [90, -160] });
```

## Órgãos

### `k.coracao(t, o = {})` → força da batida (0 a 1)
Bate sozinho. Opções: `bpm` (70), `fase` (número que cresce, para mudar o ritmo sem salto), `x`, `y`, `esc`, `rot`, `alfa`, `aceso` (0 a 1), `corAceso`. Mede 700 × 900.
```js
const b = k.coracao(c.t, { y: 860, esc: 0.9, bpm: 60, aceso: 0.7 });
```

### `k.pulmoes(t, o = {})`
Pulmões com traqueia e brônquios. Opções: `ar` (0 vazio a 1 cheio; sem ela, respira sozinho), `fluxo` (0 a 2, bolinhas de ar descendo), `corAr`, `x`, `y`, `esc`, `alfa`, `aceso`, `corAceso`.
```js
k.pulmoes(c.t, { y: 900, fluxo: 1 });
```

### `k.orgao(nome, o = {})`
Um dos outros: `figado`, `estomago`, `rins`, `intestino`, `cerebro`. Cabem em 500 × 500. Opções: `x`, `y`, `esc`, `rot`, `alfa`, `aceso`, `corAceso`.
```js
k.orgao('cerebro', { y: 800, esc: 1.5, aceso: 0.8 });
```

### `k.volume(d, o = {})`
Transforma **qualquer** caminho SVG em carne com volume: é assim que se faz o órgão, a glândula ou a comida que falta. Opções: `cor`, `esp` (grossura da sombra, 40), `textura` (0 a 1), `brilho: 0` (fosco), `sombra: false`, `dentro` (função `g =>` que pinta recortado na forma), `x`, `y`, `esc`, `rot`, `alfa`.
```js
k.volume('M-90 0 C-90 -120 90 -120 90 0 C90 120 -90 120 -90 0Z', { x: 540, y: 800, cor: '#e0a25e', esp: 50 });
```

### `k.tubo(P, larg = 40, cor = COR.arteria, o = {})`
Vaso, nervo ou brônquio pelos pontos `P`. Opções: `aneis` (distância entre anéis), `reto` (ponta cortada).
```js
k.tubo([[200, 600], [500, 700], [840, 560]], 60, k.COR.veia);
```

## Sangue e moléculas

### `k.sangue(t, o = {})`
Células vindo do fundo; use sobre `k.tunel` com o mesmo `x`, `y`. Opções: `n`, `vel`, `r`, `cor`, `carona` (função `(x, y, r, i)` que desenha algo grudado na célula).
```js
k.sangue(c.t, { n: 40, carona: (x, y, r, i) => i % 3 || k.molecula('O2', x, y, r * 0.2) });
```

### `k.hemacia(x, y, r, o = {})`
Uma célula do sangue. Opções: `inclina` (0 de frente a 1 de lado), `rot`, `cor`, `alfa`, `foco`.
```js
k.hemacia(540, 800, 200, { inclina: 0.4 });
```

### `k.molecula(tipo, x, y, r, o = {})`
`'O2'`, `'CO'`, `'CO2'`, `'H2O'` ou uma lista `[[cor, x, y, raio], ...]` em múltiplos de `r`. Opções: `rot`, `alfa`.
```js
k.molecula('H2O', 540, 800, 60, { rot: c.t });
```

### `k.esfera(x, y, r, cor = COR.ar, o = {})`
Bola brilhante: gota, cápsula, grão, bactéria redonda. Opção: `sombra: true`.
```js
k.esfera(540, 800, 80, k.COR.amarelo, { sombra: true });
```

## Apoio

### `k.lente(x, y, r, fn, o = {})`
Círculo de aumento. `fn` desenha com centro em 0,0 e raio 300. Opções: `cor` (do aro), `alvo` `[x, y]` (liga o aro ao ponto ampliado).
```js
k.lente(540, 820, 300, () => k.hemacia(0, 0, 220), { alvo: [300, 1200] });
```

### `k.camera(x, y, zoom, fn, o = {})`
Leva o ponto `x, y` do desenho para o centro da área livre e amplia. Opções: `px`, `py` (onde ele cai na tela), `rot`.
```js
k.camera(300, 806, 2, () => k.perfil());
```

### `k.medidor(x, y, w, v, s, o = {})`
Barra de comparação; `v` de 0 a 1, `s` é o nome acima. Opções: `cor`, `tam`.
```js
k.medidor(110, 1100, 820, 0.5, 'DEPOIS', { cor: k.COR.verde });
```

### `k.seta(x, y, dir, o = {})`
Seta grande: `dir` 1 para cima, -1 para baixo. Opções: `cor`, `esc`.
```js
k.seta(860, 800, -1, { cor: k.COR.verde });
```
