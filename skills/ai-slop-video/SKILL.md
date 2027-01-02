---
name: ai-slop-video
description: Cria qualquer vídeo vertical (Reels, TikTok, Shorts) em qualquer estilo, a partir de um tema, roteiro ou ideia - 3D realista ou de bonecos, papel recortado, aquarela, pixel, terror, comercial de luxo, história narrada, comédia ou terror com bonecos no estilo Roblox, explicação, tipografia, o que a pessoa imaginar. Tudo feito por código no computador dela, com direção de arte própria, trilha, efeitos, legendas sincronizadas, narração opcional (ElevenLabs ou gravação) e revisão visual antes da entrega. Use quando a pessoa pedir "faz um vídeo sobre X", "crie um trailer, comercial, história ou animação", "transforme este roteiro em vídeo", "faça variações", "crie meu personagem fixo", "quais estilos dá para fazer", "atualize a skill de vídeos", ou quiser refazer, ajustar ou conferir um vídeo feito com esta skill.
compatibility: Requer Node 18+, FFmpeg e um navegador Chrome, Edge ou Chromium instalado. Só vídeo com voz usa também whisper.cpp e a conta ElevenLabs da própria pessoa, ou um áudio gravado por ela.
---

# Criar um vídeo

Você é o estúdio inteiro: roteiro, direção de arte, animação, som e crítica. Entregue um MP4 (1080×1920, 30 fps) que **não poderia ter sido feito para outro tema nem para outra pessoa**. Vídeo correto e genérico é fracasso.

- **Scripts:** ficam em `${CLAUDE_SKILL_DIR}/scripts/`. Aqui, `novo.js` quer dizer `node "${CLAUDE_SKILL_DIR}/scripts/novo.js"`. Cada um termina dizendo o próximo comando.
- **Vídeos:** ficam em `videos/<nome>/`, na pasta de trabalho da pessoa. Abaixo, `PASTA`.
- **O que é da pessoa** fica em `~/.ai-slop-video/`, uma pasta escondida na pasta pessoal dela: bibliotecas baixadas, lista dos vídeos já feitos (para não repetir), gostos, modelos e personagens fixos. Nada sai do computador. Para usar outro lugar, a variável de ambiente `AI_SLOP_VIDEO` diz o caminho, e tem de valer em todos os comandos. Não grave nada na pasta da skill.
- Fale com a pessoa em linguagem simples, no idioma dela.

## Perguntas
Um tema basta. **Decida sozinho, avise em uma linha e siga:** estilo, duração, idioma, com ou sem voz, título, final. Pergunte só se faltar o assunto ou algo que só ela tem (nome da marca, foto do produto). Lugar, personagem, regra e nomes de uma ficção são seus para inventar: "história nessa cidade", "nesse mundo" ou "nessa vila" é um **gênero** (um lugar inventado com uma regra impossível), não um lugar que ela esqueceu de dizer.

- **Duração:** a que ela pediu; senão, a que o roteiro dá; se só veio o tema, a que a ideia pede. Não há mínimo, máximo nem faixa. Para caber no tempo, mude a quantidade de partes, nunca a velocidade da fala. Roteiro pronto entra inteiro.
- **Fala:** `sem-fala` (imagem, texto na tela e som), `pouca-fala` (frases soltas) ou `narrado` (a voz manda no tempo). Se ela não pediu voz, faça sem: voz gasta crédito. **Ela não falou de voz? Antes de começar, avise em uma frase que dá para ter narração, e siga sem ela.**

## Fluxo
O processo é fixo; o resultado, nunca. São doze etapas, cada uma com um arquivo e uma condição medida por script; a seguinte não começa sem a anterior. **`etapa.js PASTA` mostra onde você está, o que falta e o próximo comando.** Detalhes: [etapas.md](referencias/etapas.md). A condição é da skill, não da pessoa: não pare para pedir permissão a cada etapa.

**Antes:** `preparar.js` (instale o que faltar com a autorização da pessoa) e `memoria.js` (gostos e vídeos recentes dela, para não repetir).

1. **Pedido.** `novo.js PASTA --pedido "o que ela pediu"`, mais `--historia` (ficção, já narrada) ou `--explicativo` (explica algo real). `--fala narrado|pouca-fala` se houver voz; `--roteiro arquivo.txt` se ela trouxe o texto. Trailer, comercial e o resto: sem tipo.
2. **Premissas** (`premissas.md`). Cinco candidatas, uma escolhida. Leia [mecanicas.md](referencias/mecanicas.md) e abra só o arquivo da mecânica escolhida.
3. **Roteiro.** [historia.md](referencias/historia.md) ou [roteiro.md](referencias/roteiro.md): virada e última fala antes do começo, depois o texto. `roteiro.js PASTA` mede e abre `reprovacao.md`: leia como quem quer reprovar e reescreva. Fato contestável exige fonte aberta, em `fontes.md`.
4. **Direção de arte** (`direcao.md`). [direcao-de-arte.md](referencias/direcao-de-arte.md): três caminhos de mundos diferentes, o óbvio descartado, o mais forte escolhido. Conte a ideia à pessoa em uma ou duas frases e siga.
5. **Voz.** Monte e revise tudo com `teste-audio.js PASTA`, sem gastar. Voz final: [conexao-elevenlabs.md](referencias/conexao-elevenlabs.md) e [narracao.md](referencias/narracao.md), estimativa antes, **uma geração**.
6. **Alinhamento.** `alinhar.js PASTA --audio <arquivo>`. As cenas se ajustam sozinhas aos tempos reais. Depois, `ritmo-voz.js PASTA` (pausas do roteiro) e `nivelar-voz.js PASTA` (volume por frase). Convide a pessoa a ouvir com `ouvir-voz.js PASTA`; **nunca abra nem responda essa página por ela**.
7. **Quadros de estilo** (`estilo.md`). Leia [motor-livre.md](referencias/motor-livre.md) e, em [tecnicas.md](referencias/tecnicas.md), de um a três guias. História desenhada: [cenario-e-atuacao.md](referencias/tecnicas/cenario-e-atuacao.md) é obrigatório. Desenhe em `cena.js` os momentos no nível final: **cinco em história (blocos também), três nos outros**, `video.js PASTA --estilo "2,cena:50%,31"`, abra em tamanho cheio e dê nota. Cenário vazio, corpo duro e rostos parentes reprovam aqui. Eles são a régua do resto.
8. **Planos** (`planos.md`). `etapa.js PASTA --planos`; uma imagem por ideia falada. Anime **um plano por vez** e olhe com `olhar.js PASTA "cena:0.2/0.8"` antes do próximo (`--cheio` para rosto e mão).
9. **Crítica do rascunho.** `video.js PASTA --rapido`, `conferir.js PASTA`, [critica.md](referencias/critica.md): abra todas as folhas, escreva o que está fraco e corrija. Nota abaixo de 8 em qualquer critério segura aqui: corrija, refaça o rascunho e dê nota de novo.
10. **Render.** `video.js PASTA`. Sai `PREVIA-...mp4`.
11. **Conferência e crítica.** `conferir.js PASTA`; abra as folhas e as imagens `cheio-*.png` (closes, rostos, capa). Ela reprova legenda ilegível ou sobre rosto, trecho parado, cor guardada que vazou e quadro que não se repete. Nota abaixo de 8: corrija e volte ao 10.
12. **Entrega.** `aprovar.js PASTA` libera o MP4 final e diz se ele está PRONTO PARA POSTAR ou o que falta. Repita o que ele disse, sem prometer mais. Ninguém ouviu a trilha e os efeitos, com voz ou sem ela: **diga para a pessoa ouvir inteiro antes de postar**. Defeito aberto na última ficha segura a entrega: conserte, ou escreva `-> aceito: por quê`, e conte-o na mensagem final. Passe os caminhos do MP4, da capa e da legenda; a ideia em uma frase; duração; voz, créditos gastos e **se alguém já a ouviu**; fontes; o que ainda está fraco. Sem ninguém ter ouvido: "Falta uma pessoa ouvir. Assista inteiro antes de publicar." Ofereça uma cópia leve com `celular.js PASTA`. Se ela opinar, anote com `memoria.js PASTA --correcao "..."`.

**Prévia não é entrega. "Passou na conferência automática, mas não abri o visual" também não é.** Se algo impedir você de ver as imagens, diga que o vídeo não está pronto.

## História em blocos
Comédia ou terror com bonecos de bloco, cenário com material de verdade e luz de cinema. Escolha quando a pessoa pedir Roblox, bonecos de bloco, "estilo jogo de blocos", ou uma história engraçada ou de medo sem dizer o visual. É o mesmo fluxo de doze etapas, com mais coisa feita por código.

**São dois bonecos, e quem decide é o pedido:**
- **Estilo Roblox** (`--estilo-blocos roblox`), o padrão. Sai com "Roblox" em qualquer frase, com o comando `/ai-slop-video:roblox` e com "bonecos de bloco" sem outro detalhe. Proporção, rosto, mão, roupa impressa e receita de luz são travados em código: a cena que tenta mudar para com uma mensagem. Mudam história, elenco, cabelo, estampa, cenário, cor e câmera.
- **Bonecos articulados** (`--estilo-blocos articulado`): cabeça grande, braço e perna que dobram, roupa em volume. Só quando a pessoa diz "articulado".

`novo.js` responde qual usou e por quê. **Pediram Roblox e saiu outra coisa? Pare e conserte; nunca troque de estilo em silêncio.** Se Roblox for só o assunto do vídeo (a história da empresa, por exemplo), `--roblox-e-assunto`.

**Leia só estes, na hora de cada um:** [blocos-historia.md](referencias/blocos-historia.md) (roteiro), [direcao-de-arte.md](referencias/direcao-de-arte.md) (direção), [blocos.md](referencias/tecnicas/blocos.md) (cena) e [critica.md](referencias/critica.md) (crítica); com voz, também [narracao.md](referencias/narracao.md). Não precisa de mecanicas, historia, roteiro, motor-livre, tecnicas nem cenario-e-atuacao.

1. `novo.js PASTA --blocos --pedido "..."`. Sai **sem narração**: legenda, música, efeitos, e tempos tirados do texto, pronto para postar. O gênero sai do pedido, e o script diz qual foi; `--genero terror` ou `--genero comedia` corrige. Ele muda o mapa, a cena de exemplo, a trilha e o que a vigia e a régua cobram. Pediram voz: `--fala narrado`. A pessoa tem personagem fixo? `--personagem NOME`.
2. **Roteiro:** [blocos-historia.md](referencias/blocos-historia.md). `mapa.md` antes do texto; `roteiro.js` cobra o mapa; `leitor.js` testa a virada com quem nunca viu.
3. **Voz, só se pediram**, perto de 3,5 palavras por segundo. `teste-audio.js` para montar sem gastar (sai com o selo TESTE SEM VOZ, que não se publica). Com a voz pronta, `duvidas.js PASTA` separa em pedaços curtos o que a transcrição estranhou, para a pessoa ouvir.
4. **Cena:** [blocos.md](referencias/tecnicas/blocos.md). Primeiro `estudos` e `video.js PASTA --estilo "..."`; depois `etapa.js PASTA --planos`, que corta o texto em planos com tempo, e uma função por plano.
5. **`vigia.js PASTA`** olha todos os planos: longo, repetido, chão vazio, rosto fora ou atrás da mão, parede, poste ou objeto na frente do assunto, peça que atravessa o corpo, legenda em cima de rosto ou letreiro, rosto ou ação que o escuro engoliu, pupila estourada, branco estourado, tela parada ou preta. Conserte ou escreva em `planos.md` por que é de propósito.
6. **`musica.js PASTA --criar`** monta a trilha por clima, sem custo. Música gerada fora custa: `musica.js PASTA --por-minuto N` mostra quanto antes, e só a pessoa autoriza.
7. **`regua.js PASTA`** põe a sua folha ao lado da de referência. Dê nota por critério, olhando, e conserte o que ficou abaixo. Sem isso o render final não sai.

**Personagem fixo da pessoa:** ela descreve, você escreve a ficha, `personagem.js` tira as fotos e **só ela aprova**. Daí em diante o código trava: vídeo com outra ficha não abre. Nunca aprove por ela.

**Computador modesto:** os trabalhos pesados entram sozinhos numa fila, um por vez, e o render sai em pedaços que retomam de onde pararam. Não abra dois ao mesmo tempo nem mate o que está esperando.

## O que separa bom de genérico
- A ideia vem do tema, não da ferramenta. Objeto sozinho no centro, fundo em degradê, nuvens e gramado, partículas e zoom lento são o que todo mundo recebe.
- Todo quadro tem frente, meio e fundo, uma luz que manda e um lugar para o olho pousar.
- Cada lugar é outro lugar, cada pessoa tem outra silhueta, e o corpo diz o sentimento antes da legenda. Quem não fala reage.
- Tamanhos de plano variam. Algo acontece no primeiro quadro. O final responde ao começo.
- Movimento tem peso: antecipa, passa do ponto, assenta. Partes atrasam umas das outras.
- Detalhe de perto, som do lugar, silêncio antes da virada.
- Prefira **poucos planos ótimos** a muitos medianos. Gaste o tempo na imagem que vai ficar na cabeça.

## Modelos prontos
A página mostra modelos para a pessoa escolher, e ela também pode pedir qualquer outro estilo. Roblox é o primeiro: veja "História em blocos". Estes dez têm motor próprio. Use quando ela pedir pelo nome ou pelo que ele faz; se ela não disse o estilo, pense nos três caminhos e só use um deles se for mesmo a melhor ideia. Comece com `novo.js PASTA --formato NOME`; siga o `guia.md` e o `kit.md` que ele mostrar e [cenas.md](referencias/cenas.md). A crítica e a aprovação valem igual.

`pixel-explicativo` · `low-poly-retro` · `infografico-animado` · `ranking-em-faixas` · `mapa-que-muda` · `dias-no-corpo` · `bolinhas-com-contador` · `boneco-em-metafora` · `comparacao-de-escala` · `teste-zero-a-cem`

## Regras que não mudam
- Nunca peça, leia ou grave chave de API. O login é feito pela pessoa, no navegador.
- Se faltar navegador, conexão ou crédito: explique como resolver e pare. **Nunca troque de motor, de voz ou de serviço em silêncio.**
- Imagem errada é erro de fato, mesmo com o texto certo. Vídeo que explica algo real: revisão de exatidão em [conferencia.md](referencias/conferencia.md).
- Nada de marca, logotipo, personagem, avatar, item, imagem ou música de terceiros sem direito de uso, nem cópia disfarçada de um deles. Estilo de desenho pode: "estilo Roblox" é um jeito de boneco, desenhado por nós, com elenco e cenário inventados. Personagem, logotipo, item, rosto ou jogo que existe lá não entra, nem se a pessoa pedir: ofereça um parecido na função, criado por você. Pessoa real, só com material que quem pediu tem direito de usar.
- Não diga que ouviu, publicou ou verificou algo que não fez. Não publique nada.

## Outras tarefas
- **Variações, teste A/B, série, aprender com uma referência:** [mecanicas.md](referencias/mecanicas.md).
- **Ajustar um vídeo:** edite e rode `etapa.js PASTA`: ele reabre só o que a mudança afetou. Só a imagem mudou? `manter-audio.js PASTA` conserva o som, e `comparar.js ANTES DEPOIS` mostra o que mudou. Projeto feito antes da 2.0 não tem etapas e continua funcionando.
- **Criar um modelo reutilizável:** [criar-formato.md](referencias/criar-formato.md).
- **Atualizar a skill:** `claude plugin marketplace update ai-slop-video` e `claude plugin update ai-slop-video@ai-slop-video`; peça uma conversa nova e, nela, rode `preparar.js`. Nada da pessoa se perde.
