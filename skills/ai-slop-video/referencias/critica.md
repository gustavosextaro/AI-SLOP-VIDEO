# Crítica e aprovação

O render sai como `PREVIA-...mp4`. Prévia não é entrega. **"Passou na conferência" mede regras, não beleza, e "não abri o visual" não é entrega.**

1. `conferir.js PASTA` mede o vídeo e cria as folhas em `saida/conferencia/` e a ficha em `critica/rodada-N.md`.
2. **Abra cada folha.** Na ficha, diga qual é o quadro mais forte e o mais fraco de cada uma, com o instante. No render completo saem também as imagens `cheio-*.png`: um quadro de cada close, os rostos de criança, mulher e idoso, e a capa, em 1080×1920. Em cada uma, escreva o que viu e o que achou.
3. Escreva a crítica **por trecho**: o que se vê (não o que você queria fazer), o que está fraco e o que vai mudar.
4. Dê as notas e liste os defeitos. Nota abaixo de 8 segura a etapa, no rascunho também: correção, novo render e outra rodada. A primeira rodada, feita no rascunho, nunca é a última. Na última ficha não sobra defeito aberto: ou se conserta, ou se aceita por escrito, `- 12.4s: a mão encosta na capa -> aceito: dura dois quadros e não tapa nada`. O aceito vai para a mensagem final.
5. `aprovar.js PASTA` confere tudo, cria o MP4 final e diz se está PRONTO PARA POSTAR ou o que ainda falta. Com voz ou sem ela, ele lembra que ninguém ouviu a trilha e os efeitos: repita isso à pessoa. Vale para aquele arquivo exato: mudou o vídeo, volta a ser prévia.

## Como olhar
Compare com o melhor vídeo que você já viu nesse estilo, não com a versão anterior. Em cada folha:
- **Contra a régua:** ponha ao lado dos quadros de `estilo/`. Algum plano ficou abaixo deles?
- **Encha o olho:** tape o terço do meio com a mão. O de cima e o de baixo têm algo que valha ver?
- **Lugares:** ponha dois lado a lado. Fora a cor, o que mudou? Que objeto conta quem vive ali?
- **Corpo:** tape rosto e legenda. A linha das costas, o peso e as mãos dizem o sentimento? Procure braço caído dos dois lados, ombro reto e pose igual à do plano anterior.
- **Quem não fala:** olhe só para essa pessoa durante a fala da outra. E o fundo, alguém vive ali?
- **Material:** cubra a cor. Pano, pedra e madeira ainda se distinguem?
- **De longe** (miniatura): dá para saber o que é? Os quadros parecem um filme ou a mesma imagem repetida?
- **De perto** (`olhar.js PASTA "cena:0.3" --cheio`): borda, encaixe, sombra, objeto cortado, mão atravessando, texto apertado.
- **Rosto em tamanho cheio** (`cheio-*.png`): olhe queixo, olhos, boca, mãos. Rosto de criança e de mulher não leva risco nem hachura no queixo e em volta da boca. Risco ou sombra no queixo que parece barba, olho torto e dente estranho não aparecem na folha.
- **Legenda contra desenho:** a medição só compara texto com texto. Veja se a legenda cobre rosto, mão ou o objeto da frase, e mude a altura naquela cena.
- **Perguntas da conferência:** planos com a mesma composição, trecho quase parado, objeto principal sem zona declarada, cor guardada que não apareceu. Responda cada uma olhando o quadro; "é de propósito" precisa do porquê.
- **Texto dentro de objeto:** placa ou camisa que virou de lado ficou espelhada?
- **Entre quadros** (`movimento.png`): há peso e antecipação, ou as coisas deslizam?
- **Sem som:** quem não ouve entende?
- **Começo e fim** lado a lado: o final responde?

| Nota | Significa |
|---|---|
| 5 | funciona, mas qualquer um faria |
| 7 | bem feito, com um ponto que incomoda |
| 8 | eu mostraria com orgulho |
| 9 | tem uma imagem que fica na cabeça |

## Quando está fraco
| Sintoma | Tente |
|---|---|
| genérico | volte à direção: a ideia é que está fraca. Refaça o plano mais comum, não a cor |
| cenário vazio, corpo duro, elenco parecido | [cenario-e-atuacao](tecnicas/cenario-e-atuacao.md): quatro andares, pose com peso, `elenco` |
| vazio | primeiro plano desfocado, camadas atrás, textura, luz com recorte |
| terço de baixo morto, assunto miúdo | aproxime a câmera, desça o assunto, ponha algo em primeiro plano. "É por causa dos botões do aplicativo" não vale: só o texto respeita a margem |
| chapado | uma luz principal, lado escuro, contraluz, sombra de contato |
| duro | antecipação, curva, atraso entre partes, câmera viva |
| confuso | um assunto por plano, mais contraste nele, menos texto |
| cara de brinquedo sem querer | textura em escala menor, foco mais longo, cor menos saturada |
| cansa | mude o tamanho do plano; corte antes |
| fim fraco | volte à imagem do começo com a consequência |

Avisos automáticos de quadro chapado, parado ou repetido são pistas. Se for minimalismo de propósito, diga na crítica por que funciona.
