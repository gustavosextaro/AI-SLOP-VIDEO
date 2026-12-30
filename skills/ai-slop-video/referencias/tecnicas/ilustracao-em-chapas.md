# Ilustração em chapas

Desenho 2D com cara de feito à mão, gente que atua e profundidade de verdade, tudo por código. O motor não tem estilo: ele desenha em três chapas (cor, traço, sombra) e um **acabamento** imprime o resultado. Vale tanto quanto o 3D; escolha pelo que a história pede.

Assunto, elenco, paleta e composição são seus. Nada aqui é molde.

## Começar
`paleta` dá nome às cores; `acento`, `claro`, `meio`, `escuro` e `longe` são os que figurantes sorteados usam. Uma tela só serve ao vídeo inteiro.
```js
// receita: rua em perspectiva, com alguém andando
async (raiz, palco) => {
  const X = await palco.chapas({ acabamento: 'aquarela', semente: 7, paleta: { papel: '#f3ecdf', ceu: '#b9d3d8', luz: '#f2d9ae', chao: '#cdb48f', parede: '#c98468', telha: '#7d4a41', acento: '#3f7d74' } });
  X.em(raiz);
  const F = X.figura, gente = F.ficha({ sem: 12, idade: 'adulta', nome: 'a medidora', roupa: { tipo: 'vestido', cor: 'acento' } });
  return c => X.imprime(c.t, () => {
    X.camera({ x: 40 * c.tl, y: -240, z: 60 * c.tl, f: 1150, hy: 820 });
    X.pinta('ceu', 'luz', 0, 900);
    X.pol3([[-6000, 0, 200], [6000, 0, 200], [6000, 0, 9000], [-6000, 0, 9000]], { cor: 'chao', lw: 0, h: 0, vol: 0 });
    for (let i = 4; i >= 0; i--) X.parede([-420, 0, 1200 + i * 520], [-420, 0, 720 + i * 520], w => {
      X.forma(X.ret(0, -430, w, 430), { cor: 'parede', h: 0.4 });
      X.forma(X.ret(-14, -480, w + 28, 60), { cor: 'telha' });
    }, 30 + i);
    const [x, y, s] = X.P3(80, 0, 640);
    X.tom(X.elipse(x + 50 * s, y, 100 * s, 22 * s), 0.6);
    X.em3(80, 0, 640, () => F.pessoa(gente, 0, 0, { ...F.passo(c.tl * 1.2), cara: { sorriso: 0.5 } }));
  });
}
```
Com várias cenas, crie o `X` uma vez no alto de `cena.js`, devolva `fundo: X.fundo` e chame `X.imprime` em cada cena.

- **`X.forma(pontos, o)`** faz contorno irregular, volume e sombra própria de uma vez. `cor`, `lw` contorno, `h` hachura 0 a 1, `vol` volume, `grad: ['cor de cima', 'cor de baixo']` degradê, `limpa: 1` sem risco dentro, `dentro: () => {...}` desenha recortado nela. Quem vem depois tapa quem veio antes, inclusive a sombra.
- **Pontos:** `X.elipse`, `X.ret`, `X.curva`, `X.retas`. Terceiro número 1 num ponto (`[x, y, 1]`) faz canto vivo.
- **Traço solto:** `X.risco`, `X.golpes`, `X.mancha`. **Letra:** `X.letra`; ela se desvira sozinha em objeto espelhado.
- **Profundidade:** `X.camera({ x, y, z, f, hy })`, `X.P3`, `X.em3(x, y, z, fn)`, `X.pol3`, `X.parede(A, B, w => ...)`. Chão e esquina em perspectiva tiram a cara de recorte.
- **Sombra:** `X.tom(pontos, força)`; `X.sombraDe(força, fn)` projeta a silhueta de qualquer desenho; `X.tomTela` escurece tudo e `X.clareia(x, y, raio)` abre a luz. De noite use `X.S.tapa = false`, porque a sombra é o ambiente. Rosto desenhado antes da sombra da cena precisa de `X.sombraNaPele`.
- **Dois mundos no mesmo quadro:** `paleta2` e `X.quadro.mascara = g => g.fillRect(...)`, que pinta onde o segundo aparece. A função do quadro roda de novo com `1`: `X.imprime(c.t, mundo => ...)`.
- **Efeito que atravessa um corte** é a mesma função dos dois lados, com o mesmo `c.t`.

## Acabamento
Troca de linguagem inteira, não de filtro. `limpo` (chapado), `xilogravura` (tinta gravada), `agua-forte` (trama fina), `risografia` (retícula e tinta fora do registro), `aquarela` (mancha e borda molhada), `azulejo` (uma cor sobre esmalte). Teste dois ou três no mesmo quadro antes de decidir.

Para um só seu: `acabamento: { nome, papel, tinta, traco: { contorno, hachura, ferve }, glsl: 'vec3 imprime(vec2 px){...}' }`. As funções disponíveis estão no alto de `motor/livre/acabamentos.js`. Regra fixa: não risque onde `lisoEm(px)` vale 1.

## Cenário e atuação
Lugar com camadas, materiais, elenco sem parentes, poses e a passagem entre elas já existem como peças: leia [cenario-e-atuacao.md](cenario-e-atuacao.md) **antes** de desenhar o primeiro quadro de uma história. Chão liso com céu em degradê e gente de braços caídos são reprovados nos quadros de estilo.

## Gente
`F.ficha({ sem, idade, pele, cabelo, rosto, olho, nariz, boca, roupa, corpo })`. O que faltar é sorteado pela semente `sem`, sempre igual. Escreva a ficha inteira de quem importa; deixe o sorteio para figurante. `roupa`, `atras` e `frente` aceitam função, para uniforme, chapéu ou o que você inventar.

- **Rosto é liso.** Volume é sombra chapada do lado oposto à luz. Hachura em queixo e maxilar lê como barba por fazer, em qualquer idade. Só com `hachuraNoRosto` na ficha, e só se o pedido quiser isso. Barba, bigode e rugas também só entram se pedidos.
- **Close de rosto** é a pessoa inteira em escala grande, com os pés fora do quadro: `F.pessoa(ficha, 540, 2640, {...}, 5.4)`. Só a cabeça (`F.cabeca`) fica sem pescoço.
- **Atuação:** `cara: { olho: [x, y], sorriso, boca, sobr, pisca, roll }`; `F.atua` passa de uma emoção a outra; `F.falar(c)` abre a boca a cada sílaba, da voz ou da frase na tela.
- **Mãos:** `F.mao` vira sozinha a mão desenhada dedo a dedo quando passa de 60 px. Em close, use `F.maoPerto(p, ang, pose, { objeto })`, com `solta punho aponta aberta pinca segura concha`. Ela já traz o antebraço, que deve sair pela borda do quadro (`antebraco` muda o comprimento). Mão mais pobre que o rosto denuncia improviso.
- Objeto também atua: ordem, passo, peso e som próprios valem mais que pôr olhos nele.

## Zonas: o que a legenda não pode cobrir
Rosto e mão grandes entram sozinhos. Declare o resto do que precisa ser visto: `X.ocupa('chave', X.ret(...))` dentro da chapa, `palco.ocupa(nome, [x0, y0, x1, y1])` em qualquer cena, `palco.ocupa3d(T, nome, malha)` em 3D, `data-ocupa="nome"` em SVG e HTML. Dança, chute ou passo que conta a história: `principal: 'pes'` em `F.pessoa`. A conferência reprova legenda em cima. Conserte pelo enquadramento ou com `legenda: { y: t => ... }`.

## Direção que segura um filme
- **Um plano por ideia falada,** com corte na palavra. Escreva a tabela de planos com ângulo, distância e lugar do assunto. Duas linhas iguais seguidas é defeito: objeto no centro com raios serve uma vez. A conferência compara os planos e pergunta.
- **Cor guardada:** tire uma cor do vídeo até a hora dela. `reservas: [{ nome: 'dourado', cor: '#e0a020', desde: 'virada' }]` faz a conferência provar que ela não vazou. `tolerancia` em graus, se houver cor vizinha.
- **Composição que volta** é a mesma função com outro clima, para a pessoa reconhecer o lugar e ver o que mudou.
- **Terço de baixo vazio** no 9:16 se resolve com primeiro plano: mato, nuca, mesa, corrimão.
- **Silêncio e pausa** de propósito: `parada: 'porque...'` na cena. Sem isso, trecho parado reprova, mesmo com grão por cima.

## Trilha em amostras
`trilha: a => palco.amostras(a, A => {...})` escreve o som ponto a ponto: minutos de música em segundos, sempre iguais. Pistas `musica`, `efeitos` e `ambiente` baixam sozinhas durante a fala (9, 6 e 8 dB; mude com `{ abaixa: { musica: 12 } }`).
```js
trilha: a => palco.amostras(a, A => {
  A.ritmo('X..x..x.', { bpm: 96 }, (t, f) => A.tambor(t, { g: f }));
  A.melodia([[0, 'D4', 3], [4, 'F4', 3], [8, 'A4', 6]], { bpm: 96, volta: 16 }, (t, nota, dur) => A.corda(t, { nota, dur }));
  A.vento(0, { dur: a.D, g: 0.5 });
  A.corda('virada', { nota: 'D5', dur: 4 });
})
```
Tem `tambor pele chocalho metal sino madeira palheta corda sopro baixo`, `chuva vento fogo agua` e `passo gota tique pop papel estalo rangido sopra baque`. `A.poe(t, dur, { pista }, s => onda)` faz qualquer outro. `trilha.js PASTA` gera só o som, com cada pista separada e medida.

## Ferramentas
| Para | Comando |
|---|---|
| ver planos por nome, instante ou intervalo | `olhar.js PASTA "rua:0.2/0.9, 12.3, 10-12:0.25, capa" --cheio` (`--zonas` mostra as caixas) |
| provar que uma correção só mexeu no que devia | `cp -r PASTA PASTA-antes`, corrija, `comparar.js PASTA-antes PASTA` |
| provar que os quadros não dependem da ordem | `repetir.js PASTA` |
| corrigir só a imagem sem recodificar o som | `video.js PASTA`, depois `manter-audio.js PASTA` |
| cópia leve para mandar | `celular.js PASTA --mb 30` |

Abra em tamanho cheio (`--cheio`) um quadro de cada close e a capa, olhando só rostos e mãos. Miniatura esconde risco no queixo.
