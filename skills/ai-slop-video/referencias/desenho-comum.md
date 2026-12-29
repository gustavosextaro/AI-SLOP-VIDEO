# Referência comum: tempo, matemática e motor

Vale em qualquer superfície. Dentro de `desenhar(c, k)`, `c` é o contexto do quadro e `k` é o kit do formato.
A mesma chamada com o mesmo `c.t` precisa dar sempre a mesma imagem: não use `Math.random()`, `Date` nem variável que acumula de um quadro para outro.

Todos os tempos são em **segundos**. Onde está escrito `ref`, vale qualquer referência de tempo:

| Forma | Significa |
|---|---|
| `3.2` | segundo 3,2 do vídeo |
| `'inicio'`, `'fim'`, `'40%'` | começo, fim e 40% do vídeo |
| `'agua'`, `'agua+0.4'` | marco de `marcos`, com ou sem ajuste em segundos. Vale somar vários: `'agua-0.1+0.5'` |
| `'nivel50'`, `'nivel50:fim'`, `'nivel50:40%'` | começo, final e 40% de uma parte de `tempo.partes` |
| `'bolas.colisao'`, `'bolas.colisao#3'` | 1º e 3º evento desse tipo na simulação `bolas` |

```js preparo
const x = 200, y = 200;
```

## Contexto do quadro: `c`

Valores prontos: `c.t` (segundo do vídeo), `c.tl` (segundos desde o início da cena), `c.p` (0 a 1 ao longo da cena), `c.D` (duração do vídeo), `c.capa` (verdadeiro ao gerar a capa), `c.falando` (há voz agora), `c.legenda` (há legenda na tela agora, com ou sem voz), `c.fala` (forma da boca para a sílaba de agora: `{ abre, largo }`; `abre` de 0 a 1 e `largo` de -1, bico de "u", a 1, "i"; funciona com voz e com a frase escrita do modo `sem-fala`), `c.cena` (a cena atual), `c.sim.NOME` (estado da simulação neste instante).

### `c.em(ref)` → segundos
Transforma uma referência em segundos.
```js
const quando = c.em('40%');
```

### `c.ramp(ref, d = 0.5)` → 0 a 1
Sobe de 0 a 1 em `d` segundos a partir de `ref`, com começo e fim suaves. É a mais usada para algo aparecer.
```js
const aparece = c.ramp('20%', 0.4);
```

### `c.lin(ref, d = 0.5)` → 0 a 1
Igual a `c.ramp`, em velocidade constante.
```js
const anda = c.lin('20%', 1);
```

### `c.pulo(ref, d = 0.4)` → 0 a 1, passando um pouco de 1
Chega, passa do ponto e volta. Bom para escala de um objeto que surge.
```js
const escala = c.pulo('20%');
```

### `c.ate(r0, r1)` → 0 a 1
Vai de 0 a 1 entre duas referências, suave nas pontas.
```js
const enche = c.ate('20%', '60%');
```

### `c.entre(r0, r1, f = 0.3)` → 0 a 1 a 0
Vale 1 entre as duas referências e some fora delas; `f` é a duração da entrada e da saída.
```js
const visivel = c.entre('20%', '60%');
```

### `c.batida(ref, q = 5)` → 1 caindo a 0
Vale 1 no instante `ref` e cai depressa; `q` maior cai mais rápido. Bom para tremor e clarão.
```js
const treme = 4 * c.batida('50%') * Math.sin(c.t * 80);
```

### `c.desde(ref)` → segundos
Tempo que passou desde `ref`; negativo antes dela.
```js
const u = c.desde('50%');
```

### `c.kf(k)` → lista de números
Quadros-chave `[[ref, a, b, ...], ...]`: devolve `[a, b, ...]` no instante atual, com suavização entre um e outro.
```js
const [px, zoom] = c.kf([['inicio', 0, 1], ['50%', 80, 1.4], ['fim', 0, 1]]);
```

### `c.eventos(ref, janela = 1)` → lista
Eventos de uma simulação nos últimos `janela` segundos. Cada um traz os dados que você registrou, `t` e `ha` (há quantos segundos aconteceu). Veja [simulacao.md](simulacao.md).
```js sem-teste
for (const e of c.eventos('bolas.colisao', 0.3)) anel(e.x, e.y, 20 + e.ha * 200);
```

### `c.contar(ref)` → número
Quantos eventos desse tipo já aconteceram; 0 se nenhum aconteceu.
```js sem-teste
const total = c.contar('bolas.colisao');
```

## Matemática: `k.` ou `motor.`

### `k.clamp(x, a = 0, b = 1)` → número
Prende `x` entre `a` e `b`.
```js
const v = k.clamp(1.7);
```

### `k.lerp(a, b, t)` → número
Mistura: `t` 0 dá `a`, 1 dá `b`.
```js
const meio = k.lerp(100, 300, 0.5);
```

### `k.ease(x)` → 0 a 1
Suaviza as pontas de um valor que já vai de 0 a 1.
```js
const s = k.ease(c.p);
```

### `k.lin(t, a, b)` → 0 a 1
Progresso de `t` entre os números `a` e `b`, preso nas pontas. Aqui `a` e `b` são segundos, não referências.
```js
const u = k.lin(c.tl, 0, 0.5);
```

### `k.ramp(t, a, b)` → 0 a 1
`k.lin` com pontas suaves.
```js
const u = k.ramp(c.tl, 0, 0.5);
```

### `k.win(t, a, b, f = 0.3)` → 0 a 1 a 0
Janela entre os segundos `a` e `b`, com entrada e saída de `f` segundos.
```js
const v = k.win(c.tl, 0.2, 2);
```

### `k.back(x)` → 0 a 1, passando um pouco de 1
Transforma um progresso de 0 a 1 em chegada com balanço.
```js
const e = k.back(k.lin(c.tl, 0, 0.4));
```

### `k.hash(n)` → 0 a 1
Sorteio fixo: o mesmo `n` dá sempre o mesmo valor. Use no lugar de `Math.random()`.
```js
const lugares = [0, 1, 2].map(i => k.hash(i) * 1080);
```

### `k.h2(x, y)` → 0 a 1
Sorteio fixo para uma posição de grade; `x` e `y` são arredondados para inteiros.
```js
const claro = k.h2(12, 40) > 0.5;
```

### `k.kf(t, k)` → lista de números
Como `c.kf`, com segundos no lugar de referências.
```js
const [a] = k.kf(c.tl, [[0, 0], [1, 100]]);
```

### `k.smooth(p, n = 6)` → lista de pontos
Curva suave que passa por todos os pontos `p`; `n` é quantos pontos novos entram em cada trecho.
```js
const curva = k.smooth([[0, 0], [100, 50], [200, 0]]);
```

### `k.nota(n, base = 262)` → Hz
Nota de número `n` numa escala que não desafina (`base` em Hz é a nota 0). Use em `f` de efeitos seguidos.
```js
const f = k.nota(3);
```

### `k.normalizar(s)` → texto
Tira acentos, pontuação e maiúsculas, para comparar palavras.
```js
const igual = k.normalizar('Água!') === 'agua';
```

## Motor: `motor.`

`cena.js` recebe `(k, motor)`; `formato.js` recebe `(motor)`. `motor` também tem todas as funções de matemática acima (inclusive agrupadas em `motor.util`).
Valores prontos: `motor.fala` (`'narrado'`, `'pouca-fala'` ou `'sem-fala'`), `motor.projeto` (o projeto.json), `motor.pasta` (pasta do vídeo), `motor.pastaFormato`, `motor.FONTES` (pasta das fontes da skill), `motor.zona` e `motor.extra` (caracteres usados no roteiro, para fontes de pixel).

### `motor.imagem(f)` → promessa de imagem
Abre PNG, JPG ou WebP da pasta do vídeo. Carregue fora de `desenhar`: `module.exports = async (k, motor) => { const foto = await motor.imagem('foto.jpg'); ... }`. Na tela 2D, use com `k.ctx.drawImage`.
```js sem-teste
const foto = await motor.imagem('foto.jpg');
```

### `motor.clipe(f, { largura = 1080, fps = 30 })` → promessa de função
Abre um vídeo da pessoa. Devolve uma função assíncrona: segundo do clipe → imagem. `clipe.duracao` é a duração em segundos; `largura` em pixels.
```js sem-teste
const clipe = await motor.clipe('gravacao.mp4');
// dentro de um desenhar assíncrono:
k.ctx.drawImage(await clipe(c.tl), 0, 0, 1080, 1920);
```

### `motor.mapa(nome = 'mundo')` → mapa
Mapa pronto. Veja [mapas.md](mapas.md).
```js
const M = motor.mapa('mundo');
```

### `motor.geojson(f, o)` → mapa
Mapa a partir de um GeoJSON da pasta do vídeo. `o` = `{ id, nome }`, as propriedades que guardam o código e o nome.
```js sem-teste
const M = motor.geojson('bairros.geojson', { id: 'codigo', nome: 'bairro' });
```

### `motor.morfar(A, B, u, n = 240)` → lista de pontos
Contorno fechado `A` vira `B` conforme `u` vai de 0 a 1; `n` é quantos pontos usar no meio do caminho.
```js
const P = motor.morfar([[0, 0], [100, 0], [100, 100]], [[0, 0], [200, 0], [200, 90], [0, 90]], 0.5);
```

### `motor.zonaEm(e)` → { x0, y0, x1, y1 }
Zona segura do projeto em pixels da superfície; `e` é a escala dela (1 na tela 2D, 4 em 270×480).
```js
const Z = motor.zonaEm(1);
```

### `motor.registrar(tipo, x0, y0, x1, y1, texto = '')`
Avisa a conferência de uma caixa desenhada, em pixels da superfície. `tipo`: `'título'`, `'rótulo'`, `'legenda'`, `'aviso'`, `'cena'`, `'decorativo'` ou `'personagem'`. Personagem cortado pela borda por mais de 0,75 s gera aviso. O texto da cena já é registrado sozinho.
```js sem-teste
motor.registrar('personagem', 100, 700, 420, 1300, 'corredora');
```

### `motor.criarPixel(W = 270, H = 480)` → superfície
Superfície de pixels: [desenho-pixel.md](desenho-pixel.md). Só para `formato.js`, uma por formato.
```js
const S = motor.criarPixel(270, 480);
```

### `motor.criarTela2d(W = 1080, H = 1920)` → superfície
Superfície vetorial: [desenho-2d.md](desenho-2d.md). Só para `formato.js`.
```js
const S = motor.criarTela2d();
```

### `motor.criar3d(S)` → D
3D de poucos polígonos dentro de uma superfície de pixels: [desenho-3d.md](desenho-3d.md).
```js
const D = motor.criar3d(motor.criarPixel());
```

### `motor.criar3dLiso(S, o = {})` → D
3D de superfícies lisas sobre a tela 2D: [desenho-3d-liso.md](desenho-3d-liso.md). `o` = `{ escala, amostras }`: resolução relativa (1 = total) e amostras por lado do pixel (2 = bordas suaves).
```js
const D = motor.criar3dLiso(motor.criarTela2d(), { escala: 0.5 });
```

### `motor.editorial2d(S, o)` → peças
Título, rótulo, aviso, legenda e capa prontos para a tela 2D. `o` = `{ cor: { tinta, papel, forte, apoio, sub }, fonte: { titulo, texto }, titulo: 'placa' | 'limpo', legenda: 'placa' | 'contorno' | 'nenhuma', tam: { titulo, sub, legenda, rotulo }, avisoY }`. `avisoY` é a altura do aviso: aponte para um lugar que o formato deixe livre (padrão: logo abaixo do título e do subtítulo). Use em `formato.js`: `return { ...base, kit }`.
```js
const base = motor.editorial2d(motor.criarTela2d(), { titulo: 'limpo', legenda: 'contorno' });
```

### `motor.fonteBitmap(arquivo, tamanho, { suave = false, limiar = 120, extra = '' })` → fonte de pixels
Transforma uma .ttf em letras de pixel. `suave` deixa meia-tinta nas bordas; `limiar` (0 a 255) engrossa ou afina a letra dura; `extra` são caracteres além do alfabeto português. Guarde em `S.FONT.nome`.
```js
const S = motor.criarPixel();
S.FONT.s = motor.fonteBitmap(motor.FONTES + '/Jersey10-Regular.ttf', 18.2, { extra: motor.extra });
```
