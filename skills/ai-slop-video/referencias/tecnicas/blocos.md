# História em blocos: a imagem

Bonecos de bloco, cenário com material de verdade e luz de cinema. O motor faz luz, sombra macia, borrão, grão, corte pelo texto, legenda e enquadramento. Você decide o que acontece.

## Qual boneco
Quem decide é o pedido, em `novo.js`, e fica em `"visual"` de `projeto.json`. Não se troca em `cena.js`.

| | `roblox` (o padrão) | `articulado` |
|---|---|---|
| Sai quando | dizem Roblox, usam o comando, ou pedem bonecos de bloco sem outro detalhe | dizem "articulado" |
| Corpo | cabeça pequena e lisa; tronco, braço e perna em blocos inteiros, sem dedo nem gomo | cabeça grande; cotovelo, joelho e dedos que dobram |
| Roupa | impressa no corpo | em volume |
| Rosto | chapado e simples, um só para todos | olhos, traço e sardas da ficha |
| Tamanho | todos 1,73 m. Criança ou gigante: `e: 0.7` em `K.ator` | `corpo` na ficha |

**No estilo Roblox isto é travado, e a cena que tenta mudar para com a razão:** proporção, rosto, mão, roupa impressa e receita de luz. Ou seja: nada de `corpo` ou `olhos` na ficha, de `muda` em `K.lugar`, de `K.grade` além de `{ claro }`, nem de peça grudada no braço, na perna ou no rosto. Quer outra luz? Troque a hora do lugar ou acenda uma `K.lampada`. O resto é seu: história, elenco, cabelo, chapéu, estampa, cores, cenário, pose e câmera. `K.camera({ desfoque: 1 })` borra o fundo, só neste estilo (0 a 2).

**O que faz um quadro Roblox bonito:** rosto grande e perto da câmera; fundo com três camadas e a hora do dia visível; um objeto enorme da história; material de verdade no cenário (madeira, tijolo, grama) contra o boneco liso. Mão sem dedo não aponta com o dedo nem pinça: o objeto fica colado na ponta do braço, e a ação é do braço inteiro.

## Ordem
1. **Elenco** em `cena.js`. Três a cinco pessoas que se distinguem em miniatura: cabelo ou chapéu, roupa, estampa e cor. Duas parecidas demais o motor recusa.
2. **Estudos**: cinco quadros prontos, em `estudos: { nome: (K, c) => {...} }`, com lugares, horas e emoções diferentes. `video.js PASTA --estilo "nome1:50%,nome2:50%,..."`. Só depois vem `planos.md`.
3. **Planos**: `etapa.js PASTA --planos` cria a tabela com um corte a cada meia frase. Uma função por linha: `p7` desenha a linha 7.
4. **`vigia.js`** acusa o que está vazio, cortado, parado ou repetido. Corrija até passar.
5. **`musica.js --criar`**: música por clima. **`regua.js`**: compare com a referência e dê as notas.
6. `video.js --rapido`, crítica, `video.js`. O render sai em pedaços: pode interromper, ele retoma.

## A ficha do boneco
<!-- ficha: gerada por motor/ficha.js. Não edite aqui -->
```js
const elenco = {
  rui: {
    pele: '#c98f63',
    cabelo: { tipo: 'cacheado', cor: '#2c1a12' },
    roupa: { tipo: 'colete', cor: '#8c3f35', cor2: '#efe6d4' },
    calca: { tipo: 'longa', cor: '#3a4a44' },
    sapato: '#2b2320',
    chapeu: { tipo: 'boina', cor: '#3a4a44' },
    bigode: true,
    acessorios: [{ tipo: 'gravata', cor: '#d9a531' }, 'cinto'],
  },
};
```
Só `pele` e `roupa.cor` são obrigatórias. Toda cor é `#rrggbb`. Nome errado para na hora, com a lista do que existe.

| Campo, nos dois estilos | Valores |
|---|---|
| `cabelo: { tipo, cor }` | careca curto espetado cacheado black longo rabo coque tigela moicano trancas topete calvo |
| `roupa: { tipo, cor, cor2, estampa }` | camiseta listrada camisa casaco vestido avental macacao terno colete sueter tunica. `cor2` é a camisa de baixo, a gola ou a listra. `estampa`: bolinha xadrez listra raio estrela coracao numero |
| `calca: { tipo, cor }` | longa curta saia |
| `chapeu: { tipo, cor, cor2 }` | bone cartola palha capacete coroa gorro cozinheiro boina faixa quepe. O cabelo se ajeita sozinho embaixo de qualquer um |
| `barba` · `bigode` · `oculos` | barba: cheia rala no Roblox, cheia cavanhaque longa no articulado. Os outros: `true` ou uma cor |
| `acessorios` | lista de nomes ou `{ tipo, cor }`: cachecol mochila capa gravata laco brinco bolsa medalha suspensorio luvas cinto |
| `sobrancelha` · `pele` · `sapato` | cores |
| `cilios` | `true` |
| `quem` · `semente` | uma frase sobre a pessoa · um número que muda o desalinho do cabelo |

| Só no Roblox | |
|---|---|
| `rugas` | `true`: pessoa idosa |

| Só no articulado (no Roblox, corpo e rosto são um só, e o motor recusa) | |
|---|---|
| `corpo` | normal crianca forte magro baixo alto idoso largo |
| `olhos` · `traco` | cores. `traco` é o contorno do rosto |
| `olhosTam` · `olhosLonge` · `sobrancelhaGrossa` | números: 0.7 a 1.3 · 0.7 a 1.3 · 0.4 a 2.5. O normal é 1 |
| `sardas` | `true` |
<!-- /ficha -->

## Um plano
```js
p7: (K, c) => {
  K.lugar('oficina', 'dentro');                       // lugar e hora
  const b = K.ator('bia', { p: [0, 0, 0], ry: 20, pose: 'puxa', cara: ['serio', 'susto', c.u(0.5, 0.7)], olha: 'teo:rosto' });
  K.ator('teo', { p: [1.1, 0, -0.4], ry: -30, pose: 'medo', cara: 'medo', olha: 'bia' });
  K.coisa('alavanca', L => { L.por(K.caixa(0.12, 1, 0.12, 0.03), 'metal', '#c9ccd2', [0, 0.5, 0]); }, [0.3, 0, 0.5], [0, 0, K.suave(c.u(0.2, 0.9)) * 1.2]);
  K.camera({ alvo: ['bia', 'teo'], plano: 'medio', gira: 25, alto: -4 });
}
```
- `c.tl` segundos desde o corte · `c.dura` duração · `c.p` de 0 a 1 · `c.u(a, b)` de 0 a 1 entre os segundos a e b. **Tudo sai do tempo**: nada de somar a cada quadro nem de sorteio sem semente.
- Metros: um adulto tem 1,75. Chão em y = 0. Boneco com `ry: 0` olha para +z, que é onde a câmera fica com `gira: 0`.

## Com voz ou sem voz
- **Sem narração** (o padrão): o roteiro é texto corrido e vira a legenda. Os tempos de cada palavra, os cortes e a duração são calculados por ele; `[pausa 1.2]` vale igual. Sai com trilha e efeitos, sem selo nenhum, e é entrega normal. Como ninguém conta a história, **a imagem e o som têm de contar**: um efeito por ação, música que muda com o clima.
- **Com narração:** `--fala narrado`. Enquanto a voz não existe, `teste-audio.js` põe tons no lugar dela, e a tela leva o selo TESTE SEM VOZ: isso não se publica.
- **Mudou de ideia:** troque `"fala"` em `projeto.json` (`"sem-fala"` ou `"narrado"`) e rode `etapa.js`. Roteiro, planos e cena continuam; só os tempos mudam.

## K
| | |
|---|---|
| `K.lugar(nome, hora, muda)` | rua, praca, campo, sala, oficina, telhado, cais, horizonte (só o fundo, para compor), ou um seu em `lugares`. Horas: manha, dia, tarde, noite, tempestade, dentro, dentro-noite, `escuro` (nenhuma luz além das suas lâmpadas) |
| `K.vulto(id, { olhos, corOlhos, ... })` | como `K.ator`, mas sem rosto: só a silhueta, com dois olhos acesos (`olhos` de 0 a 1). Veja Escuro que se lê |
| `K.ator(id, {...})` | p, ry, pose, `cara`, `olha` ('camera', outro id, ponto), `maoE`/`maoD` levam a mão a um ponto, `segura: { D: objeto }`, `com` ajusta a pose, `e` tamanho, `ritmo`, `fala: true` mexe a boca com a narração |
| poses | parado anda corre aponta aponta-cima segura mostra ergue comemora susto medo acena pensa bracos-cruzados cintura abraca puxa empurra senta senta-chao ajoelha caido chora derrota carrega espia entrega golpe prepara palmas cochicha voa cambaleia manivela maos-na-cabeca. Mistura: `['prepara', 'golpe', K.chega(c.u(.3, .5))]` |
| caras | neutro feliz sorriso orgulho triste choro susto medo raiva serio desconfia maldade ideia alivio nojo fecha grita (olho apertado e boca aberta: espirro, grito, esforço). Mistura: `['feliz', 'susto', u]` |
| `K.coisa(chave, L => {...}, p, r, escala)` | objeto de cena. `L.por(geometria, material, cor, posição, giro, escala)`; geometrias `K.caixa(l, a, f, canto, suave)`, `K.cilindro(r1, r2, a)`, `K.bola(r)`; peças prontas `K.PECAS.banca(L, {...})` |
| materiais | liso reboco tijolo pedra laje azulejo telha madeira tecido grama terra asfalto folha papelao agua plastico fosco metal ouro vidro janela (vidro de casa) acesa (brilha), e `chao-...` para piso |
| `K.quebra(chave, { w, h, d, n, mat, cor }, { racha, s, volta, brilho }, p, r)` | objeto que racha, estoura em cacos e volta. `s`: segundos depois do estouro |
| `K.desmonta(id, s, { volta })` | o boneco solta cabeça, braços e pernas, e junta de novo |
| `K.multidao(chave, { n, area, olha, cara, pula, evita })` | gente de fundo, cada um diferente. Ninguém nasce dentro de barraca, mesa, poste, `K.coisa` ou outra pessoa; não coube, fica de fora. `evita: [[x, z, raio]]` guarda um vão livre |
| `K.poeira · faiscas · confete · chuva · fluxo` | `(chave, ponto, segundos, {...})`. Não aumente o tamanho: poeira grande vira bola |
| `K.lampada(ponto, { cor, forca, alcance })` | até 4 por plano. De noite, sempre uma perto do rosto |
| `K.texto('ABERTO', { w, h, cor, fundo, moldura, contorno })` | placa. Letra solta sobre tijolo, folhagem ou noite precisa de `contorno` claro. Devolve um objeto: `L => K.texto(...)` em `K.coisa` |
| `K.cola(objeto, 'bia:testa')` | gruda no corpo e anda junto: testa, peito, costas, cabeca |
| `K.feixe(chave, de, ate, { abre, cor, g })` | feixe de luz que se vê no ar: farol, holofote, lanterna |
| `K.corda(chave, de, ate)` | liga dois pontos: corda, coleira, fio |
| `K.clarao(u)` | branco de impacto. Até 0,6 e por menos de 0,2 s |
| `K.onda({...})` | o mundo muda de cor a partir de um ponto, com exceções. Veja abaixo |
| `K.grade({...})` | o acabamento do quadro inteiro. Veja abaixo |

## Escuro que se lê
Terror aqui não é tela preta. No celular, no sol, preto com preto é nada. A vigia e a régua comparam com uma folha escura, mas reprovam rosto e ação que não dão para ler.

1. **Comece do zero:** `K.lugar('comodo', 'escuro')`. Não há sol nem luz do céu: só as suas lâmpadas.
2. **Duas luzes, cada uma com um trabalho.** Uma quente, perto de quem importa (abajur, vela, tela), a 1,2 a 2 m do rosto e de lado: `K.lampada([-1.2, 1.75, 0.5], { cor: '#ffbe78', forca: 5, alcance: 6 })`. Uma fria, **atrás** do perigo: `{ cor: '#cfe6dc', forca: 7, alcance: 5 }`. Luz encostada no rosto estoura a pupila, e a vigia acusa `pupila`.
3. **Silhueta é fundo aceso.** O vulto não precisa de luz nele: precisa de uma parede CLARA e acesa atrás. Lâmpada entre ele e a parede, parede de `reboco` claro, nada no meio. Se ele some, clareie a parede, não o vulto.
4. **Vulto:** `K.vulto('sombra', { p, pose: 'parado', olhos: K.chega(c.u(0.5, 0.7)) })`. Os olhos acendem depois que a pessoa já olhou para a forma. Use `corpo: 'alto'`, `tunica` e cores quase pretas. Parado assusta mais do que correndo; um passo por plano basta.
5. **Olhos sozinhos** no escuro funcionam por um plano. Para quem assiste saber onde estão, deixe uma borda acesa por perto: batente, corrimão, quadro.
6. **Corredor:** lâmpada no fundo (desenha o vulto), uma no meio (pisca) e uma quente perto da câmera (mostra o chão). Pisca sem sorteio: `Math.sin(c.tl * 23) * Math.sin(c.tl * 7.3) > -0.1 ? 1 : 0.15`.
7. **Rosto:** metade na sombra, metade acesa, e os dois olhos visíveis.
8. **A luz conta a história:** mude de um plano para outro. Tudo igual de escuro cansa, e a vigia avisa.
9. **Movimento:** a câmera chega devagar (`avanca: 0.1`) e algo pequeno se mexe: a maçaneta, a cortina, a luz. Plano todo parado reprova no terror também.

**Teste:** abra a folha da vigia e afaste o celular. Dá para dizer o que há em cada quadro em um segundo? Exemplo que roda, com as três receitas: [blocos-comodo.js](../exemplos/blocos-comodo.js). É com ele que o `cena.js` de um terror novo já nasce.

## Cômodo fechado
Quatro paredes, teto, porta que abre e câmera que fica do lado de dentro. Copie de [blocos-comodo.js](../exemplos/blocos-comodo.js), que tem também um corredor.
- **Medidas** (metros): boneco 1,75; cômodo 4,4 × 5,2 com 2,7 de altura; porta 0,95 × 2,05; mesa 0,75; corredor 2,4 de largura. Menor que 3,5 de fundo, a câmera não cabe para um corpo inteiro.
- **Parede:** caixa de 0,12 de espessura, com rodapé e friso para a luz ter onde pegar. A parede da porta são três pedaços em volta do vão. O **teto** é obrigatório: sem ele o sol entra.
- **Câmera:** no lugar, `g.userData.dentro = [[xMin, yMin, zMin], [xMax, yMax, zMax]]`, a 0,1 das paredes. A câmera para nesse limite e abre a lente para manter o enquadramento. Um alvo fora dali para na hora; `K.camera({ dentro: [[...], [...]] })` troca o limite só naquele plano (olhar pela porta aberta), e `dentro: false` desliga. Se a vigia avisar que a lente abriu demais, afaste a pessoa da parede de onde a câmera olha.
- **Porta:** a origem da peça é a dobradiça, na beira do vão. Girar em y abre: `K.coisa('porta', L => folha(L, K), [x, 0, z], [0, Math.PI + abre * 1.75, 0])`, com `abre` de 0 a 1.
- **Do outro lado do vão** ponha um pedaço de chão e uma parede clara. Vão que dá para o nada é um buraco preto.

## Mudar a cor do mundo
`K.onda` pinta a foto pronta, pela distância de cada coisa até o ponto de origem: chão, parede, roupa, placa, gente e céu de uma vez.
```js
p9: (K, c) => {
  K.lugar('praca', 'dia');
  K.ator('bia', { pose: 'aponta', cara: 'susto' });
  K.coisa('lata', lata, [0.5, 0, 0.4]);
  K.camera({ alvo: 'bia', plano: 'aberto' });
  K.onda({ de: 'bia:maoD', s: c.tl - 0.3, vel: 9, cor: '#2f7bff', exceto: ['bia', 'lata'] });
}
```
- `de`: ponto ou `'id:parte'`. `s`: segundos desde a partida (negativo: ainda não começou). `vel`: metros por segundo. **Nos planos seguintes, deixe `s` de fora**: o mundo inteiro já está mudado.
- A mudança: `cor` (tinge, e `forca` de 0 a 1 diz quanto), `satura: 0` (cinza) ou `gira: 120` (cada cor vira outra, em graus: o telhado vermelho fica verde).
- `exceto`: ator, chave de `K.coisa` ou objeto que fica como era. `borda` e `brilho` são o anel; `aro`, a cor dele.
- **Já estava azul e agora fica rosa?** Duas ondas: `K.onda({ cor: azul })` e depois `K.onda({ de, s, cor: rosa })`. Até três por plano, na ordem. Voltar ao normal: a onda "já feita" com `raio` menor a cada instante.
- Ponha a mudança numa função do topo (`const azul = K => K.onda({ cor: '#2f7bff', exceto: ['bia'] })`) e chame em todo plano depois da virada. Assim ninguém esquece.

**Só no articulado. `muda`, em `K.lugar(nome, hora, { ... })`**, troca a LUZ do plano, não a cor das coisas: `ceu: [alto, meio, horizonte]`, `sol: [x, y, z]` (de onde vem), `cor` e `forca` do sol, `luzCeu` (claridade da sombra), `rebate` e `forcaRebate` (luz que volta do chão), `nevoa: [cor, começo, fim]` em metros, `expo` (exposição), `rosto` (luz de rosto), `pele` (0 a 1: quanto a pele resiste à cor da luz; 0,85 de dia), `noite: 1` (estrelas e lua).
**Só no articulado. `K.grade({ ... })`** mexe no quadro pronto: `exposicao` (1), `saturacao` (1,16; 0 é preto e branco), `contraste` (1,06), `vinheta` (0,2), `tinta: [r, g, b]` (1, 1, 1), `brilho` (0,24) e `limiar` (1,35) do clarão das luzes. Vale para tudo, sem exceção: para poupar alguém, use `K.onda`.

## Câmera
`K.camera({ alvo, plano, gira, alto, frente, lado, avanca, giraMais, treme, tomba, folga, sobe })`. Ela acha a distância e pousa os pés na parte de baixo do quadro.
- **plano**: `detalhe` (objeto, mão), `close` (rosto), `medio` (cintura), `aberto` (corpo inteiro), `geral` (lugar). `alvo`: id, lista de ids, ponto `[x, y, z]` ou `'bia:maoD'`.
- **Nada na frente.** Nos lugares prontos, poste, árvore ou casa que cairia entre a câmera e o assunto some só naquele plano, e a vigia conta. Quer manter? `tira: false`. Nos seus lugares nada some: a vigia acusa, e você gira a câmera ou muda a peça.
- **gira** em graus em volta do alvo. `frente: 'bia'` conta a partir do rosto dela: 0 é de frente, 90 de perfil.
- **alto** negativo olha de baixo: poder. Alto positivo (25 a 50): fraqueza, ou o tamanho do estrago.
- Mude tamanho E lado a cada corte. De um plano para o seguinte, 25 graus ou mais.

## Altura da legenda
Ela acha sozinha uma altura livre de rosto. Cobriu algo que importa? No topo de `palco.blocos({ ... })`, ao lado de `elenco`: `legendaY: { p7: 620, p12: 1400 }`. O número é o meio da legenda, de 0 (alto) a 1920. Vale a zona segura, cerca de **250 a 1460**: fora dela o aplicativo cobre, e o motor recusa na hora, dizendo os limites.

## Capa
Não escolheu? O programa procura um plano antes da virada com o rosto inteiro dentro do quadro, grande, com emoção e sem nada na frente, e diz qual foi. Para escolher, no topo de `palco.blocos({ ... })`: `capa: { em: 'p3:45%' }` (o plano, e em que ponto dele). Sai sem legenda.
- **Só a capa mudou:** `video.js PASTA --capa` refaz a imagem em segundos. O vídeo, a prévia e a aprovação ficam como estão.
- **Só o som mudou** (`trilha.json`, `musica/`): `video.js PASTA` de novo. Os pedaços de imagem prontos são reaproveitados, e só o som é refeito.

## Som
`musica.js --criar` já sugere os climas do gênero. Comédia: curiosa alegre misteriosa tensa correria vilao triste aventura heroica calma. Terror: `tensao` (grave e corda que sobe), `silencio` (quase nada, só o lugar respirando), `susto` (pancada, e as cordas morrem), `revelacao` (coro baixo, tema lento), com `misteriosa` e `tensa`. Ponha `silencio` logo antes de `susto`.

**Com voz, o efeito não entra em cima da palavra.** Ele toca antes, na pausa, ou depois. `trilha.js PASTA` mostra em segundos qual efeito cobre qual palavra; `conferir.js` transcreve o vídeo pronto e acusa a palavra que sumiu.

Efeitos, em `"efeitos"` de `trilha.json`: `{ "em": "p7:40%", "som": "porta" }`. Os sons: <!-- efeitos -->acerto agua alerta apito bolhas brilho bumbo caixa chiado chimbal chocalho chute chuva coracao erro escrita estalo estatica explosao fogo grave impacto mar mola multidao palma papel passo pop porta queda sino subida tambor telefone tique tremor trovao vento vidro whoosh zumbido<!-- /efeitos -->. Outro nome é recusado na hora, com esta lista.

## O que separa o bom do fraco
- **A imagem é a frase.** "Ele levou a ponte" mostra a ponte saindo do lugar, não alguém falando da ponte.
- **Ação em todo plano.** 1,4 s em média. O verbo começa nos primeiros 0,2 s e o corte vem logo que ele termina.
- **Gente grande.** Médio e close na maioria. Aberto para a ação de corpo inteiro; geral só para apresentar lugar ou estrago.
- **Frente, meio e fundo.** Algo perto da câmera, desfocado pelo enquadramento, dá tamanho: um ombro, uma caixa, a borda da mesa.
- **Uma cor guardada** para o poder (ou o perigo) da história, que não aparece em mais nada. Ponha em `fluxo`, `brilho` e `lampada`.
- **Rosto em contraste com o momento.** O vilão sorri quando o narrador treme. Troque a cara no meio do plano.
- **Figurante reage.** `K.multidao` com `olha` no que acontece e `cara` da situação.
- **Lugar próprio.** Os prontos são ponto de partida: troque cores, acrescente três objetos que só existem nesta história, ou escreva o seu.

## Personagem fixo
A pessoa tem um boneco que aparece em todo vídeo? `personagem.js novo NOME --quem "..."`, `fotos`, mostre a folha a ela, `aprovar NOME "o que ela disse"`. No vídeo: `novo.js ... --personagem NOME`. A ficha fica fora do projeto, e mudar a aparência para o render até ela aprovar de novo.

## Boca sincronizada
`K.ator('bia', { fala: true })` abre a boca pelas palavras da narração naquele instante. Use em quem está falando na cena, em plano médio ou close. Em narração em primeira pessoa, só nos diálogos.

## Acertos que se aprendem tarde
- **Abraço e conversa:** vire cada um só 30 a 40° para o outro (`ry: 35` e `ry: -35`), nunca 80°: de perfil, o cabelo de um tapa o rosto do outro. No abraço, leve as mãos com `maoE` e `maoD` às costas e à cintura do outro.
- **A mão segura o cabo, não a base:** a origem do objeto fica no centro da mão (no Roblox, na ponta do braço). Com o cabo a 0.2 da origem, use `pos: [0, -0.2 × escala, 0]`; do contrário os dedos atravessam a peça.
- **Troca de pose no meio do plano** pode ser seca (`c.tl < 0.75 ? ... : ...`): o motor tira esse quadro de um instante só, sem cabeça fantasma.
- **Chapéu e cabelo alto** ocupam mais do que o corpo: perto de parede, anel ou telhado, afaste a pessoa uns 0.5 m e olhe em tamanho cheio se nada atravessa.
- **Objeto na mão:** com o braço para a frente, a base do objeto aponta para a frente: bom para bater na parede ou no peito. Para bater de cima para baixo, `segura: { D: obj, pos: [0, -0.06, -0.2], rot: [Math.PI / 2, 0, 0] }` (o `-0.2` é a altura do cabo, para a mão pegar nele, e não na base).
- **Pele:** a luz clareia e escurece, mas não tinge: no fim da tarde ela continua na cor da ficha. De noite ela aceita um pouco do azul.
- **Pele clara:** fique entre `#e0a47c` e `#edbd98`. Mais clara que isso lava no sol.
- **Chão:** tijolo, terra e telha dão cor à metade de baixo do quadro; laje clara deixa tudo pálido.
- **Metal e ouro** refletem a lâmpada como uma bola branca: ponha a lâmpada a 2,5 m ou mais, e de lado.
- **Objeto na frente do corpo** (mesa, caixa) até a cintura, no máximo.
- **Mire em gente, não em ponto:** `alvo: 'bia'` ou `['bia', 'leo']` enquadra o rosto sozinho. Ponto é para objeto e lugar.
- **Mão e objeto sobem só até o peito** em close e médio; acima disso tapam o rosto. A vigia diz quem está na frente, e acusa `mao` quando os olhos somem. Objeto que fura cabeça, tronco ou canela é `atravessa`. Ela não vê dedo dentro da roupa, cabelo contra objeto, objeto contra objeto nem gente de fundo: isso é nos closes em tamanho cheio.
- **Quem olha para baixo perde o rosto:** ponha o objeto na altura do peito, ou a câmera baixa.
- **Cada plano monta as próprias peças.** O render vai em partes e fora de ordem: um objeto que aparece em dois planos é uma função no topo (`const muro = K => K.coisa('muro', ...)`), chamada nos dois.
- **Hora triste pede rosto:** dois personagens que se olham ficam de perfil. Vire os corpos uns 25° para a câmera e use `px` para mandar só os olhos ao outro.
- **Objeto que volta no fim** mostra o lado que o identifica: o piano mostra as teclas, a porta mostra a maçaneta.
- **A mão toca o que a frase diz.** No golpe, ponha `maoD` na superfície do objeto, não perto dela, e suba pelo lado da cabeça.
