# Kit do ranking em faixas

O que só este formato tem. Formas, texto e máscaras: [desenho-2d.md](../../referencias/desenho-2d.md). Tempo e matemática: [desenho-comum.md](../../referencias/desenho-comum.md).

Quadro de 1080 × 1920, medidas em pixels do vídeo. Tudo tem contorno preto e o traço **ferve**: redesenha-se 8 vezes por segundo. Por isso use as formas daqui (`k.forma`, `k.bola`, `k.caixa`, `k.risco`), não `k.ret` e `k.circ`, para tudo que tenha contorno.

- **Constantes:** `k.CX`, `k.zona`, `k.COR` = `tinta papel noite capivara capivaraEscura pele vermelho laranja amarelo verde azul rosa ceu`, `k.FAIXAS` = lista de `{ letra, cor }` (S, A, B, C, D, F), `k.TAB` = posição da tabela (`x`, `y`, `w`, `linha`, `letra`).
- **Título** (nome do item): `{ texto, sub, cor, de, ate }`, letra gorda colorida. **Rótulo:** `{ texto, x, y, alvo, cor, de, ate }`, com seta à mão. **Aviso:** `aviso: 'escala'` ou `{ texto, y, de, ate }`; serve para citar a fonte. Não passe `y` com a tabela na tela: se ele cair sobre uma faixa, o formato o devolve para 1276.
- **Alturas:** tabela de 224 a 956; juíza entre 960 e 1270, com `y: 1464, esc: 0.82`; bancada de 1270 para baixo; aviso em 1276; legenda de 1310 a 1500, sobre a bancada lisa.

## Tabela e veredito

### `k.tabela(c, itens = [], o = {})`
A tabela com tudo que já foi julgado no instante `c.t`. `itens` é uma lista única para o vídeo inteiro: `{ faixa, em, desenho, cor }`, em que `em` é a referência de tempo da batida, `desenho` é uma função que cabe em 200 × 200 com centro em 0,0 e `cor` é o fundo do cartão. O cartão voa, bate e a linha acende sozinha. Opções: `x`, `y`, `esc` (desloca e aumenta a tabela).
```js
k.tabela(c, [{ faixa: 'A', em: 'inicio', cor: '#fff1a8', desenho: () => k.estrela(0, 0, 80) }]);
```

### `k.carimbo(letra, x, y, u, o = {})`
Selo da nota que cai com força. `u` são os **segundos** desde a batida: `c.desde('f1')`. Opções: `esc`, `rot`.
```js
k.carimbo('S', 540, 860, 1);
```

### `k.cartao(x, y, tam, desenho, o = {})`
O quadradinho do item fora da tabela. Opções: `cor`, `rot`, `esc`.
```js
k.cartao(540, 800, 300, () => k.estrela(0, 0, 80), { cor: '#cfe9ff' });
```

### `k.casa(faixa, ordem)` → [x, y]
Centro do lugar de um cartão na tabela; `ordem` 0 é o primeiro da linha. Cabem 6 por faixa.
```js
const [x, y] = k.casa('B', 0);
```

### `k.escrita(s, x, y, o = {})` → largura
Letra gorda com contorno e sombra, centrada em `x, y`. Opções: `tam` (120), `max` (900), `cor`, `rot`, `esc`.
```js
k.escrita('SENHAS', 540, 600, { tam: 220, cor: k.COR.amarelo, rot: -0.05 });
```

## Elenco

### `k.apresentadora(o = {})`
A capivara juíza, mascote própria do formato: 640 de altura com `esc` 1; `x, y` é o chão entre os pés. Ela julga, não participa da piada. Opções: `t` (respira e balança), `maoE`, `maoD` (pontos em relação ao chão; ombros em y -300), `gestoE`, `gestoD` (`aponta`, `punho`), `dobraE`, `dobraD`, `boca`, `olhos` (opções de `k.olhos`), `cabeca` (giro), `vira: true` (olha para a esquerda), `chapeu` (função, com 0,0 no meio da cabeça e topo em y -130), `roupa`, `estampa` (função que pinta a camisa), `apito: false`, `busto: true` (sem pernas), `rot`.
```js
k.apresentadora({ x: 540, y: 1500, t: c.t, maoD: [200, -480], gestoD: 'aponta', boca: 'riso', olhos: { palpebra: 0.2 } });
```

### `k.bancada(o = {})`
O balcão da juíza. Chame **depois** de `k.apresentadora` e antes do carimbo: ele esconde o corpo dela e dá um fundo liso à legenda. Opções: `cor`, `y` (tampo, 1270).
```js
k.apresentadora({ x: 400, y: 1464, esc: 0.82, t: c.t });
k.bancada({ cor: '#2f6fb0' });
```

### `k.gente(o = {})`
Figurante humano para as piadas, mesmas medidas (ombros em y -350). Opções: `t`, `fase`, `pele`, `cabelo` (cor), `estilo` (`espetado`, `coque`, `longo`, `careca`), `roupa`, `manga` (0 a 1), `estampa`, `calca`, `maoE`, `maoD`, `gestoE`, `gestoD`, `bracoAtras`, `peE`, `peD`, `boca`, `olhos`, `cabeca`, `chapeu` (função; topo da cabeça em y -108), `vira`, `busto`, `rot`, `x`, `y`, `esc`.
```js
k.gente({ x: 540, y: 1500, t: c.t, estilo: 'coque', roupa: k.COR.rosa, maoE: [-170, -500], boca: 'grito', olhos: { tipo: 'arregalado' } });
```

### `k.olhos(x, y, e, o = {})`
Par de olhos para qualquer objeto virar personagem; `e` é a escala. Opções: `tipo` (`normal`, `arregalado`, `feliz`, `x`, `estrela`), `olhar` `[-1 a 1, -1 a 1]`, `palpebra` (0 a 1, tédio) e `pele` (cor dela), `raiva` (0 a 1), `junto` (distância, 40).
```js
k.olhos(540, 800, 2, { olhar: [0.5, 0], palpebra: 0.4 });
```

### `k.boca(x, y, e, tipo = 'reta')`
Tipos: `reta`, `sorriso`, `riso`, `triste`, `torta`, `o`, `aberta`, `grito` e `fala` (mexe sozinha: use com `c.falando`).
```js
k.boca(540, 800, 2, 'riso');
```

### `k.membro(a, b, o = {})`
Braço ou perna de borracha entre dois pontos. Opções: `comp` (220), `larg` (40), `cor`, `dobra` (lado e força, -1 a 1), `manga` (cor), `ateManga`, `mao` (cor ou `false`), `gesto` (`aponta`, `punho`).
```js
k.membro([400, 900], [640, 760], { comp: 320, gesto: 'aponta' });
```

## Traço

### `k.forma(P, o = {})`
Forma fechada pelos pontos `P`, com contorno que ferve. Opções: `cor`, `suave: false` (cantos vivos), `larg` do contorno (9; 0 tira), `borda` (cor dele), `sombra` (`true` ou largura em pixels), `dentro` (pinta detalhes presos na forma), `tremor` (5).
```js
k.forma([[540, 600], [740, 900], [340, 900]], { cor: k.COR.laranja, sombra: true });
```

### `k.bola(x, y, rx, ry = rx, o = {})`
Círculo ou oval no mesmo traço; aceita as opções de `k.forma`.
```js
k.bola(540, 860, 140, 110, { cor: k.COR.verde });
```

### `k.caixa(x, y, w, h, o = {})`
Retângulo a partir do canto superior esquerdo; aceita as opções de `k.forma` e `torto` (pixels de desalinho).
```js
k.caixa(340, 700, 400, 260, { cor: k.COR.azul, torto: 14, sombra: true });
```

### `k.risco(P, o = {})`
Linha solta. Opções: `cor`, `larg`, `ate` (0 a 1), `contorno` (cor em volta), `tremor`.
```js
k.risco([[300, 800], [540, 700], [780, 820]], { larg: 14 });
```

### `k.ferver(t)`
Escolhe o desenho do traço neste instante. `k.cenario` já faz isso: só chame se a cena não usar `k.cenario`.
```js
k.ferver(c.t);
k.bola(540, 860, 100);
```

## Cenário e efeitos

### `k.cenario(t, cor = COR.ceu, o = {})`
Primeira linha de toda cena: fundo liso com degradê leve. Opções: `alto` (cor de cima), `raios`, `bolas: false`, `chao` (cor), `y` (altura do chão), `inclina` (pixels).
```js
k.cenario(c.t, '#ffd29a', { chao: '#6fc27e', y: 1180 });
```

### `k.camera(x, y, zoom, fn, rot = 0)`
O que `fn` desenhar é visto com `x, y` no centro. Aproxime na reação.
```js
k.camera(540, 860, 1.3, () => k.bola(540, 860, 90));
```

### `k.balao(s, x, y, o = {})`
Balão de fala curto. Opções: `alvo` (ponta), `tam`, `u` (0 a 1, abre), `cor` do texto.
```js
k.balao('OI?', 540, 700, { alvo: [640, 900] });
```

### `k.linhasDeImpacto(x, y, r, u, cor = '#ffffff')`
Riscos em volta de uma batida; `u` de 0 a 1.
```js
k.linhasDeImpacto(540, 860, 150, 0.3, k.COR.amarelo);
```

### `k.poeira(x, y, u, r = 160)`
Nuvenzinhas no chão quando algo cai; `u` de 0 a 1.
```js
k.poeira(540, 1100, 0.3);
```

### `k.estrela(x, y, r, cor = COR.amarelo, larg = 7)`
Estrela de cinco pontas; `larg` é o contorno.
```js
k.estrela(540, 860, 120);
```

### `k.chamas(x, y, w, h, t)`
Fogo de cartum com a base em `y`.
```js
k.chamas(540, 1100, 400, 420, c.t);
```
