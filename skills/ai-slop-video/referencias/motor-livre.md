# Motor livre

`cena.js` roda num navegador de verdade (Chrome, Edge ou Chromium do computador), sem janela. Tudo que uma página faz vale: Three.js, shaders, Canvas, SVG, HTML, CSS. Quadro de 1080×1920.

**Regra única: o quadro depende só de `c.t`.** Os quadros são gerados fora de ordem e em paralelo. Nada de guardar estado entre quadros, `setTimeout` ou `requestAnimationFrame`. Animação CSS, SVG e `Math.random` já obedecem ao tempo. Se um passo depende do anterior (física, trilha), calcule antes com `palco.simular`. Nada vem da internet. Tudo o que você precisa está aqui e nos guias de [tecnicas](tecnicas.md): não é preciso abrir `motor/`.

## Esqueleto
```js
import * as THREE from 'three';
export default async palco => ({
  tempo: { partes: { calma: 9, queda: 10, volta: 5 } }, // sem-fala e pouca-fala: DURAÇÃO de cada parte; o nome vira o instante em que ela começa
  marcos: { gol: 'na trave', fim2: { frase: 'nunca mais', vez: 2 } }, // narrado: palavras do roteiro viram instantes
  falas: { abertura: 'inicio+0.4' },                 // frases de roteiro.txt, quando entram
  destaques: ['trave'],                              // palavras que a legenda realça
  legenda: { y: 1420, porVez: 1, css: 'font:900 92px Anton;text-transform:uppercase' }, // ou false
  trilha: a => { ... }, efeitos: [{ som: 'chute', em: 'queda' }],
  estilo: '.titulo{font:800 120px "Bricolage Grotesque"}',
  borrao: 1,                                         // 4 a 8 = borrão de movimento (multiplica o tempo de render)
  capa: { em: 'queda+1' },
  cenas: [
    { id: 'rua', cena: rua },
    { id: 'close', de: 'queda', depois: 0.5, cena: close }, // depois: continua viva por baixo/por cima na troca
  ],
});
async function rua(raiz, palco) {
  // monte UMA vez: geometria, texturas, elementos
  return c => { /* desenhe o instante c.t */ };
}
```
Instante: segundos, `'inicio'`, `'fim'`, nome de parte ou marco, com `+0.5` ou `-0.5`. Cenas trocam por corte seco. Para transição, `depois: 0.6` mantém a cena que sai e `c.sai` vai de 0 a 1; `porCima: true` a deixa na frente. `fundo` e `frente` são uma cena cada (`frente: async (raiz, palco) => c => {...}`) que dura o vídeo todo: grão, moldura, título.

## `c`: o instante
| | |
|---|---|
| `c.t` `c.tl` `c.p` `c.dura` `c.sai` `c.D` | tempo do vídeo · tempo dentro da cena · 0 a 1 dentro da cena · duração dela · saída · duração total |
| `c.lin(r, d)` `c.ramp(r, d)` `c.pulo(r, d)` `c.mola(r, d)` | 0→1 a partir de `r`, em `d` s: reta, suave, com passada, com mola |
| `c.ate(a, b, curva)` `c.entre(a, b, f)` | 0→1 de a até b · 1 só entre a e b |
| `c.batida(r, q)` `c.desde(r)` | 1 que some depois de `r` (susto, tremor) · segundos desde `r` |
| `c.kf([[t, v], ...])` | quadros-chave, com números ou listas |
| `c.falando` `c.fala` | há voz neste instante · forma da boca, `{ abre, largo, forca }` (`forca`: 0 em silêncio, 1 no meio da sílaba), com voz ou só com a frase na tela |

**`r` é tempo do vídeo, não da cena.** Dentro da cena use `c.tl` ou os nomes de partes.

**Legenda:** o estilo da letra é livre, mas ela é medida no quadro de 1080×1920: pelo menos 60 px, peso 700 e contraste 4,5 com o que está colado nela. Sobre imagem clara, use contorno (`-webkit-text-stroke:12px #111;paint-order:stroke fill`) ou fundo. `y` aceita função, `y: t => ...`, para sair de cima de rosto e mão.

Curvas: `palco.suave entra sai forte expo quica passa mola` recebem 0→1. Ajuda: `clamp lerp`, `acaso(semente)` devolve um sorteador fixo, `ruido(x,y,z)` e `fbm` de -1 a 1, `mao(c.t, forca)` devolve tremor de câmera `{x,y,z,giro}`.

## 2D
- `const g = palco.tela(raiz)`: Canvas 2D em pixels do vídeo; comece o quadro com `g.limpar()`.
- `palco.svg(raiz, '<path .../>')`, `palco.html(raiz, '<div>...')`, `palco.el(raiz, 'div', { style })`. Traço que se desenha: `pathLength="1"`, `stroke-dasharray="1"`, `strokeDashoffset = 1 - u`.
- `palco.letras(elemento, 'letra'|'palavra')` devolve os `<span>` para animar um a um.
- `await palco.fonte('800 90px "Fraunces"')` antes de escrever em canvas. As 21 famílias instaladas estão em [tipografia](tecnicas/tipografia.md).
- `await palco.imagem('foto.png')`; `const v = await palco.clipe('meu.mp4')`, depois `await v(t)`. Arquivos da pessoa, dentro da pasta do projeto.
- `palco.pintar(w, h, g => ...)`, `palco.porPixel(w, h, (u, v) => [r, g, b])` e `palco.relevo(w, h, altura)` fazem texturas por código.

Texto que é só cenário (placa, jornal): `data-decorativo` no elemento, para a conferência não cobrar leitura.

## Shader
```js
const s = await palco.shader(raiz, { transparente: false, dados: { forca: 0 }, frag: `
  vec4 cor(vec2 uv, vec2 p){ return vec4(vec3(fbm(vec3(p * 3., t))), 1.); }` });
return c => s.render(c, { forca: c.p });
```
`uv` 0 a 1; `p` centrado, y de -1 a 1; `t` tempo. Prontos: `ruido(vec3) fbm(vec3) hash(vec2) celulas(vec2)`. Todo número com ponto.

## 3D
```js
const T = await palco.tres(raiz, { lente: 30, longe: 100, foto: { ... } });
T.ceu({ hora: 'tarde' });  // ou T.estudio({ luzes: [...] }) + T.luz({ pos, forca })
const m = T.malha(geometria, T.material('madeira', { cor: '#8a5a38' }));
return c => { T.olhar([x, y, z], [alvo], giro); T.render(c); };
```
`lente` é o ângulo **vertical**. Em pé, a largura visível é 0,56 da altura: para algo de 2 de largura com `lente: 30`, fique a uns 8 de distância. Lente 18 a 25 achata (retrato, produto); 45 a 60 exagera (colosso, susto).

`T.foto` (muda a cada quadro): `exposicao, curva 'aces'|'agx'|'neutra'|'nenhuma', contraste, saturacao, temperatura, baixas, medias, altas, vinheta, grao, aberracao, nitidez, brilho {forca, raio, limiar}, foco {alvo ou distancia, abertura, maximo}, oclusao {forca, raio}, raios {pos, forca, cor}`.

| Peça | Uso |
|---|---|
| `T.estudio({ fundo: [alto, meio, baixo], luzes: [{ pos, tam, forca, cor }], forca })` | luz de estúdio que aparece nos reflexos |
| `T.luz({ pos, para, cor, forca, area, suave, cone })` | sol ou refletor com sombra; `area` pequena = sombra nítida |
| `T.ceu({ hora, direcao, nuvens, nevoa: [de, ate], area, centro })` | céu, sol, neblina e reflexo juntos; chame `ceu.quadro(c.t)`. Horas: `amanhecer dia tarde crepusculo noite nublado tempestade`; `ceu.aplicar(T.hora('tarde', 'noite', u))` faz o dia passar |
| `T.material(tipo, { cor, relevo, repete, rugoso, contraste })` | `pedra rocha reboco madeira telha tijolo calcada tecido areia grama terra metal massinha papel gelo` |
| `T.caixa(l, a, p, raio)` · `T.fundir([[geo, cor, pos, giro, escala], ...], { uv })` | caixa de canto macio · muitas peças em uma malha só (barato) |
| `T.uvMundo(geo, escala)` | textura no tamanho real |
| `T.repetir(geo, mat, [{ x, y, z, giro, tam, cor }])` | milhares de cópias de uma vez |
| `T.nuvem({ tam, semente, cor })` | nuvem volumosa |
| `T.boneco({...})` · `T.multidao({...})` | personagem articulado; centenas de pessoas. Veja [personagens](tecnicas/personagens.md) e [multidão](tecnicas/multidao-e-escala.md) |
| `await palco.personagem(T, 'personagem.js')` | qualquer personagem, de uma ficha: bicho, objeto, comida, criatura. Em 2D, passe a tela no lugar de `T`. Veja [personagem](personagem.md) |
| `palco.texto3d('OI', { fonte, tam, fundo })` | letra com volume. Veja [tipografia](tecnicas/tipografia.md) |

Também há `cannon-es` para física de verdade: `await import('cannon-es')`, dentro de `palco.simular`. Exemplo em [dados](tecnicas/dados.md).

Monte um **cenário bom uma vez** e use em vários planos: uma função devolve `T` e os objetos, e a cena muda a câmera por trecho (`c.tl < 3 ? ... : ...`). Cenas separadas com o mesmo mundo pesado gastam tempo e memória.

## Som
Tudo sintetizado. `trilha: 'calma'` usa um clima pronto (`luxo terror epica documental alegre samba eletronica calma tensa nenhuma`): bom para rascunho. No vídeo final, escreva a sua:
```js
trilha: a => {
  a.vento('inicio', { g: .4 });
  a.progressao({ bpm: 72, acordes: ['Am9', 'Fmaj7', 'C', 'G'], ate: 'queda' }, (t, ac, i, dur) => a.cordas(t, { notas: ac, dur, g: .7 }));
  a.ritmo({ bpm: 110, de: 'queda', passos: 'X..x..x.' }, (t, i, f) => a.tambor(t, { g: f }));
},
```
- Instrumentos: `pad cordas coro piano sino dedilhado metais baixo grave bumbo caixa palma chimbal tambor chocalho`.
- Ambiente (`dur`): `vento chuva trovao fogo mar multidao estatica coracao zumbido`.
- Efeitos: `whoosh impacto subida pop tique estalo papel brilho vidro chute apito passo porta telefone bolhas agua escrita erro acerto alerta`.
- Opções comuns: `g` volume, `pan` -1 a 1, `eco` 0 a 1, `dur`, `nota`, `notas`, `oitava`, `f`. Em `efeitos`: `{ som, em, ate, ...opções }`.

A música abaixa sozinha quando há voz.

Trilha longa ou com muitos sons: `palco.amostras` é mais rápida e separa pistas ([ilustracao-em-chapas](tecnicas/ilustracao-em-chapas.md#trilha-em-amostras)). `trilha.js PASTA` gera só o som.

## O que a cena promete
A conferência cobra no vídeo pronto. Vale em 2D e em 3D:
- `palco.ocupa(nome, [x0, y0, x1, y1], 'rosto' | 'mao' | 'objeto')` em cada quadro, `palco.ocupa3d(T, nome, malha)` ou `data-ocupa="nome"`: a legenda não pode cobrir.
- `reservas: [{ nome, cor, desde }]`: a cor não aparece antes do instante `desde`.
- `parada: 'porque...'` na cena, ou `paradas: [{ de, ate, porque }]`: silêncio visual de propósito.

## Ver enquanto faz
`olhar.js PASTA "praca:0.2/0.8, 12.3, 10-12:0.25"` (o mais rápido), `video.js PASTA --info` (tempos), `--folha` (visão geral), `--quadros "3.2,queda+0.4,praca:40%" --largura 700` (de perto; aceita segundo, marco, parte e id de cena). Olhe **cada cena de perto antes de escrever a próxima**. Erro de código aparece com o nome da cena.

## Se demorar
O motor mede sua máquina e escolhe quantas páginas abrir. O que pesa, em ordem: `borrao`, vidro com `transmission`, `foco` com `maximo` alto, sombra em muitos objetos, shader com muitos passos. `--rapido` faz rascunho em tamanho menor. Multidão: `sombra: false` no fundo e menos gente longe da câmera. Muitas peças soltas: `T.fundir` ou `T.repetir`.
