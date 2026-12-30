# Cenário, corpo e atuação

O que separa ilustração de rascunho: **lugar com camadas, material que se reconhece, corpo que diz o que sente, ninguém parente de ninguém e nada congelado.** Peças prontas para [ilustração em chapas](ilustracao-em-chapas.md), nos seis acabamentos. São vocabulário: o lugar, a pessoa e o acontecimento são seus.

```js
// receita: quintal de oficina no fim da tarde, três pessoas com três intenções
async (raiz, palco) => {
  const X = await palco.chapas({ acabamento: 'xilogravura', semente: 7, paleta: { papel: '#f3ecdf', claro: '#e9dcc2', branco: '#fbf6ea', meio: '#b69f86', escuro: '#3d3a4a', acento: '#3f7d74', longe: '#a9bfc4', telha: '#a4553f', mato: '#6d8a57', madeira: '#8a5f3f' } });
  X.em(raiz);
  const F = X.figura, C = X.cenario;
  const [dona, moco] = F.elenco([
    { nome: 'a dona', idade: 'idosa', porte: 'pera', extras: ['avental'], cabelo: { tipo: 'coque', cor: '#d8d2c6' } },
    { nome: 'o moço', porte: 'comprido', roupa: { tipo: 'macacao', cor: 'acento', corCamisa: 'claro' }, chapeu: { tipo: 'boina', cor: 'escuro' } }]);
  return c => X.imprime(c.t, () => {
    X.camera({ x: 70 * c.tl, y: -280, z: 45 * c.tl, f: 1150, hy: 800 });       // andar de lado separa as camadas
    C.hora('tarde', { lado: 1 });                                             // antes de tudo: cor, sombra e véu
    C.ceu({ nuvens: 'faixa', astro: 'sol' });
    C.longe('colinas', { z: 9000, cor: 'longe' }); C.longe('fabricas', { z: 5200, cor: 'meio' });
    C.chao('terra');
    C.poe([                                                                   // [x, z, desenho, largura da sombra]
      [-400, 1500, () => C.casa({ sem: 4, telhado: 'palha', mat: 'tijolo', extras: ['varal'] }), 200],
      [360, 1350, () => C.arvore({ tipo: 'seca', sem: 3 }), 90],
      [250, 960, () => C.objeto('bicicleta'), 80],
      [40, 1250, () => F.figurante('varre', 31, 0, 0, c.t), 60],
      [-130, 760, () => F.vive(dona, 0, 0, [[0, 'bronca'], [1.6, 'bracosCruzados']], c.tl, { fala: c.falando && F.falar(c.t) }), 80],
      [170, 760, () => F.vive(moco, 0, 0, [[0, 'espera'], [0.7, 'vergonha', { lado: -1 }]], c.tl), 80],
    ]);
    C.frente('folhas', { lado: 1 });                                          // o que passa rente à câmera
  });
}
```

## Lugar
Quatro andares: **céu, longe, meio, frente**. Cada lugar da história tem horizonte, construção, chão e hora próprios: trocar só a cor do céu é o mesmo lugar.

| Peça | Opções |
|---|---|
| `C.hora(nome, { lado })` | amanhecer manha meioDia tarde crepusculo noite tempestade nevoa interior |
| `C.ceu({ nuvens, astro, raios, passaros })` | nuvens: monte faixa fio rolo · astro: sol lua · e `C.chuva()` |
| `C.longe(tipo, { z, cor, alt })` | serra colinas dunas falesia mar floresta telhados cidade fabricas |
| `C.chao(tipo)` | terra grama areia neve lajes pedrinhas tabuas ladrilho agua estrada |
| `C.casa({ sem, telhado, mat, andares, extras })` | telhado: duasAguas palha mansarda cone... · extras: chamine toldo lampiao varal trepadeira lenha estaca |
| `C.arvore({ tipo, h })` · `C.moita` `C.vaso` `C.flor` `C.tufo` | copa pinheiro palmeira seca chorao fina |
| `C.objeto(nome)` | barril caixote cesto balde banco mesa cadeira carroca poste placa vaso lenha poco bicicleta lampiao saco livros cerca muro rocha barco |
| `C.bicho(nome, { faz, v })` | gato galinha cao passaro |
| `C.comodo({ parede, janela, prateleira, quadros, lampada })` | por dentro, com paredes, teto e chão em perspectiva |
| `C.frente(tipo, { lado })` | capim galhos folhas cerca nucas corda batente grade |

`C.facho` e `C.brilho` abrem luz onde o olho deve pousar. **Rosto e fundo não podem ter a mesma claridade:** pele escura pede fundo claro atrás, e o contrário. O objeto que só esse lugar teria não está na tabela: desenhe-o, e anote o que fizer à mão com `palco.anota('camada', { nome: 'moinho' })`.

**Material** é golpe, não grão: `X.forma(P, { cor, mat: 'madeira', grao: 60 })`. Tem madeira tronco pedra rocha reboco tijolo telha palha grama terra areia neve agua metal ferrugem tecido la couro folha pelo vidro gelo papel. Outro: `X.materiais.meu = (g, o) => {...}`.

## Gente diferente
`F.elenco([{ nome, idade, ... }])` sorteia o que você não disse, longe de quem já entrou. **Escreva primeiro a silhueta** (`porte`: medio magro forte redondo pera comprido baixo; `idade`; chapéu; cabelo), depois o rosto (`rosto.corte`, `olho.tipo`, `nariz.tipo`). Preencheu o corpo e a silhueta igual ao outro? Mude. `extras`: gola bolso cinto avental cachecol suspensorio remendo xale botoes laco. Roupa: camisa vestido casaco macacao tunica poncho, ou uma função.

`F.OLHOS`, `F.NARIZES`, `F.CABELOS`, `F.CORTES`, `F.PORTES` e `F.POSES` listam tudo.

## Corpo que fala
`F.pose(ficha, nome, { lado, f })` devolve a pose (`f` 0,5 contido a 1,4 exagerado); some o que quiser por cima.
- **Sente:** susto medo raiva bronca derrota choro vergonha orgulho vitoria cansaco duvida carinho pensa
- **Fala e ouve:** fala escuta grita chama segredo silencio aponta mostra acena bracosCruzados espera
- **Faz:** anda corre foge carrega empurra puxa senta ajoelha agacha espia olhaCima danca varre martela le bebe rega limpa

Pose sua: `peso` (-1 a 1, a perna que carrega), `curva`, `lean`, `ombros`, `quadril`, `encolhe` e mão com destino, `maoD: { em: 'queixo', dx: 6 }` (rosto boca queixo orelha olhos testa cabeca peito barriga quadril costas bolso outro coxa joelho frente lado alto baixo). Ela também serve em `vive`: `[1.2, (ficha, f, t) => ({ ... })]`.

**No tempo:** `F.vive(ficha, x, y, [[segundo, pose, opções], ...], c.tl, { esc, fala, olha })` faz a passagem inteira: recua, vai, passa do ponto, assenta, com mão, cabelo e pano atrasados. `{ x: 700 }` numa pose anda até lá, sem escorregar o pé. Quem **não** fala também tem pauta: a reação começa uns 0,2 s depois da palavra.

**Pose parada por mais de 1,5 s é quadro morto.** Dentro do plano, alguém faz uma segunda coisa (olha, recua, larga, aponta) e a câmera anda: de lado para as camadas se separarem, para a frente até o rosto, ou acompanhando quem corre. Alterne plano de 1 s com plano de 3 s; história narrada pede um plano novo a cada 1,5 a 2 s, em média. Objeto do lugar também age: pano no varal, fumaça, água, sombra que cresce.

`F.figurante(ação, ficha ou número, x, y, c.t)` dá vida ao fundo.

## O que reprova
`video.js PASTA --estilo` mede os quadros e barra a etapa: fundo liso, menos de quatro camadas, todos os lugares iguais, corpo reto e simétrico, pose repetida, rostos parentes, rosto que some no fundo, gente congelada. A conferência mede de novo no vídeo inteiro. O número só diz que está vazio; se está bonito, quem diz é você, em `estilo/comparar.png`.
