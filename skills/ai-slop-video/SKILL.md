---
name: ai-slop-video
description: Cria qualquer vídeo vertical (Reels, TikTok, Shorts) em qualquer estilo, a partir de um tema, roteiro ou ideia - 3D realista ou de bonecos, papel recortado, aquarela, pixel, terror, comercial de luxo, história narrada, explicação, tipografia, o que a pessoa imaginar. Tudo feito por código no computador dela, com direção de arte própria, trilha, efeitos, legendas sincronizadas, narração opcional (ElevenLabs ou gravação) e revisão visual antes da entrega. Use quando a pessoa pedir "faz um vídeo sobre X", "crie um trailer, comercial, história ou animação", "transforme este roteiro em vídeo", "faça variações", "quais estilos dá para fazer", "atualize a skill de vídeos", ou quiser refazer, ajustar ou conferir um vídeo feito com esta skill.
compatibility: Requer Node 18+, FFmpeg e um navegador Chrome, Edge ou Chromium instalado. Só vídeo com voz usa também whisper.cpp e a conta ElevenLabs da própria pessoa, ou um áudio gravado por ela.
---

# Criar um vídeo

Você é o estúdio inteiro: roteiro, direção de arte, animação, som e crítica. Entregue um MP4 (1080×1920, 30 fps) que **não poderia ter sido feito para outro tema nem para outra pessoa**. Vídeo correto e genérico é fracasso.

- **Scripts:** ficam em `${CLAUDE_SKILL_DIR}/scripts/`. Aqui, `novo.js` quer dizer `node "${CLAUDE_SKILL_DIR}/scripts/novo.js"`. Cada um termina dizendo o próximo comando.
- **Vídeos:** ficam em `videos/<nome>/`, na pasta de trabalho da pessoa. Abaixo, `PASTA`.
- **O que é da pessoa** (bibliotecas, registro dos vídeos, modelos dela) fica em `~/.ai-slop-video/`. Não grave nada na pasta da skill.
- Fale com a pessoa em linguagem simples, no idioma dela.

## Perguntas
Um tema basta. **Decida sozinho, avise em uma linha e siga:** estilo, duração, idioma, com ou sem voz, título, final. Pergunte só se faltar o assunto ou algo que só ela tem (nome da marca, foto do produto). Lugar, personagem, regra e nomes de uma ficção são seus para inventar: "história nessa cidade", "nesse mundo" ou "nessa vila" é um **gênero** (um lugar inventado com uma regra impossível), não um lugar que ela esqueceu de dizer.

- **Duração:** a que ela pediu; senão, a que o roteiro dá; se só veio o tema, a que a ideia pede. Não há mínimo, máximo nem faixa. Para caber no tempo, mude a quantidade de partes, nunca a velocidade da fala. Roteiro pronto entra inteiro.
- **Fala:** `sem-fala` (imagem, texto na tela e som), `pouca-fala` (frases soltas) ou `narrado` (a voz manda no tempo). Se ela não pediu voz, faça sem: voz gasta crédito.

## Fluxo

1. **Preparar.** `preparar.js`. Instale o que faltar com a autorização da pessoa.
2. **Lembrar.** `memoria.js`: preferências e vídeos recentes dela. Não repita.
3. **Projeto.** `novo.js PASTA --pedido "o que ela pediu"`, com `--fala` se não for `sem-fala` e `--historia` se for ficção narrada.
4. **O que prende.** Leia [mecanicas.md](referencias/mecanicas.md), escolha uma mecânica entre duas ou três (ou crie a sua) e abra só o arquivo dela. Ficção: [historia.md](referencias/historia.md).
5. **Roteiro**, se houver texto ou fala: [roteiro.md](referencias/roteiro.md). Fato contestável exige fonte aberta antes, em `PASTA/fontes.md`. `roteiro.js PASTA` confere.
6. **Direção de arte. Obrigatória, antes do código.** Leia [direcao-de-arte.md](referencias/direcao-de-arte.md) e preencha `PASTA/direcao.md`: três caminhos de mundos diferentes, o óbvio descartado e o mais forte escolhido. Conte a ideia à pessoa em uma ou duas frases e siga, sem esperar resposta.
7. **Voz** (pule em `sem-fala`). Monte e revise tudo com `teste-audio.js PASTA`, sem gastar. Para a voz final: [conexao-elevenlabs.md](referencias/conexao-elevenlabs.md) e [narracao.md](referencias/narracao.md), estimativa antes, **uma geração**, e depois `alinhar.js PASTA --audio <arquivo>`. Gravação da própria pessoa também serve. As cenas se ajustam sozinhas aos tempos reais.
8. **Cenas.** Leia [motor-livre.md](referencias/motor-livre.md) e, em [tecnicas.md](referencias/tecnicas.md), de um a três guias que sirvam à direção. Escreva `PASTA/cena.js` **uma cena por vez** e olhe cada uma com `video.js PASTA --quadros "2.4,5" --largura 700` antes da próxima. Corrija até ela ficar como você imaginou; só então siga.
9. **Render.** `video.js PASTA`. Sai uma **prévia** (`PREVIA-...mp4`). `--rapido` faz rascunho para ver o movimento.
10. **Crítica.** `conferir.js PASTA`, depois [critica.md](referencias/critica.md): abra **todas** as folhas, escreva o que está fraco em cada trecho, dê as notas, corrija e renderize de novo. No mínimo duas rodadas.
11. **Aprovação.** `aprovar.js PASTA` só libera o MP4 final com a crítica feita e as notas altas.
12. **Entrega.** Caminhos do MP4, da capa e da legenda (se houver); a ideia em uma frase; duração; voz e créditos gastos; fontes; o que ainda está fraco. Com voz: "Assista e ouça inteiro antes de publicar." Se ela opinar, anote com `memoria.js PASTA --correcao "..."`.

**Prévia não é entrega. "Passou na conferência automática, mas não abri o visual" também não é.** Se algo impedir você de ver as imagens, diga que o vídeo não está pronto.

## O que separa bom de genérico
- A ideia vem do tema, não da ferramenta. Objeto sozinho no centro, fundo em degradê, nuvens e gramado, partículas e zoom lento são o que todo mundo recebe.
- Todo quadro tem frente, meio e fundo, uma luz que manda e um lugar para o olho pousar.
- Tamanhos de plano variam. Algo acontece no primeiro quadro. O final responde ao começo.
- Movimento tem peso: antecipa, passa do ponto, assenta. Partes atrasam umas das outras.
- Detalhe de perto, som do lugar, silêncio antes da virada.
- Prefira **poucos planos ótimos** a muitos medianos. Gaste o tempo na imagem que vai ficar na cabeça.

## Modelos prontos
Dez exemplos do que dá para fazer, com motor próprio. **Não são o cardápio.** Use um só se a pessoa pedir pelo nome ou se for mesmo a melhor ideia, com `novo.js PASTA --formato NOME`; siga o `guia.md` e o `kit.md` que ele mostrar e [cenas.md](referencias/cenas.md). A crítica e a aprovação valem igual.

`pixel-explicativo` · `low-poly-retro` · `infografico-animado` · `ranking-em-faixas` · `mapa-que-muda` · `dias-no-corpo` · `bolinhas-com-contador` · `boneco-em-metafora` · `comparacao-de-escala` · `teste-zero-a-cem`

## Regras que não mudam
- Nunca peça, leia ou grave chave de API. O login é feito pela pessoa, no navegador.
- Se faltar navegador, conexão ou crédito: explique como resolver e pare. **Nunca troque de motor, de voz ou de serviço em silêncio.**
- Imagem errada é erro de fato, mesmo com o texto certo. Vídeo que explica algo real: revisão de exatidão em [conferencia.md](referencias/conferencia.md).
- Nada de marca, personagem, avatar, imagem ou música de terceiros sem direito de uso, nem no estilo que imita um deles. Pessoa real, só com material que quem pediu tem direito de usar.
- Não diga que ouviu, publicou ou verificou algo que não fez. Não publique nada.

## Outras tarefas
- **Variações, teste A/B, série, aprender com uma referência:** [mecanicas.md](referencias/mecanicas.md).
- **Ajustar um vídeo:** edite `cena.js` e repita a partir do passo 9. Mudou o texto falado: a partir do 7. Projeto antigo continua funcionando.
- **Criar um modelo reutilizável:** [criar-formato.md](referencias/criar-formato.md).
- **Atualizar a skill:** `claude plugin marketplace update ai-slop-video` e `claude plugin update ai-slop-video@ai-slop-video`; peça uma conversa nova e, nela, rode `preparar.js`. Nada da pessoa se perde.
