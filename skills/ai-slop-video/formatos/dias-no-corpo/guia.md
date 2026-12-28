# Dias no corpo

A câmera entra no corpo e fica lá: garganta, sangue, órgão. Uma caixa branca marca o tempo o vídeo inteiro ("20 minutos", "dia 7") e cada marca traz uma mudança. A pessoa fica para saber o que acontece na próxima.

## Quando usar
Quando há uma linha do tempo **com fonte** do que o corpo faz depois de uma ação: parar de fumar, dormir pouco, beber água, tomar café, começar a caminhar, ficar em jejum para um exame, tomar sol. Também serve para a viagem de algo por dentro (a mordida, o ar, um sinal nervoso).

Evite para vender suplemento, dieta ou tratamento, para prometer cura, para doença grave de alguém e quando a única fonte é quem vende. Se não há marcas de tempo, use `infografico-animado`.

## Regras de saúde
Valem mais que o estilo.
1. Cada marca de tempo e cada efeito vem de órgão de saúde (OMS, Ministério da Saúde, INCA, CDC, NHS) ou de revisão científica, com link em `fontes.md`. Sem fonte, a marca sai.
2. Sem "cura", "elimina", "desintoxica", "limpa" nem "garante". Diga o que a fonte diz: "cai", "melhora", "o risco é cerca de metade".
3. Fale do que acontece em geral, não do que vai acontecer com quem assiste. Se depende da pessoa, diga.
4. O nome da fonte aparece no `aviso`, com "informação geral". Um desenho é esquema, não exame.
5. Não desenhe milagre: órgão preto que fica rosa em segundos, placa que some, gordura derretendo. Mostre o que a fonte permite.
6. Assunto que pede médico (remédio, gravidez, dor, jejum longo): mande procurar um, na fala.

## Estrutura
Sugestão: 20 a 60 s, com 3 a 6 marcas de tempo. Roteiro maior leva mais marcas.

| Bloco | Tempo | O que acontece |
|---|---|---|
| Entrada | 0 a 2 s | corte da cabeça: algo entra pela boca enquanto a voz diz "se você…" |
| Mergulho | 2 a 4 s | túnel vivo, câmera descendo |
| Marcas | 2,5 a 6 s cada | caixa salta → onde fica (corpo de vidro) → órgão enorme → o que mudou |
| De perto | dentro de uma marca | lente com a célula ou a molécula |
| Volta | 3 a 5 s | a pessoa inteira em ação, comparação simples e fonte |

**Os 3 primeiros segundos:** o quadro zero já mostra o corpo em corte com algo entrando e a caixa "MINUTO 0". A fala começa com "Se você" mais a ação. Antes dos 3 s a câmera está dentro.

## Ritmo
- **Falas aceitas:** só `narrado` (padrão). Sem voz, as marcas viram afirmação de saúde sem explicação nem ressalva.
- 2,8 a 3,7 palavras por segundo. Imagem nova a cada 1,2 a 2,5 s.
- A caixa do tempo troca **junto** com o corte, no começo da frase que diz a data.
- A viagem é contínua: de fora para dentro, de um vizinho para o outro. Corte seco, sempre com movimento para a frente.

## Visual
**Traços obrigatórios** (se faltar um, descaracteriza):
1. Marcador de tempo em toda cena, no mesmo lugar.
2. Interior orgânico: parede molhada, dobras, brilho, nada chapado.
3. Trajeto que começa fora do corpo e segue por dentro.
4. Um órgão ou célula por vez, enorme, com algo se mexendo.
5. Pelo menos um corte anatômico (perfil, vaso ou corpo de vidro) para a pessoa se localizar.

Vermelhos e rosas nas cenas de dentro; azul escuro de estúdio nas de fora, para descansar. Amarelo na palavra da legenda, verde só para melhora. Nada de sangue derramado, ferida ou susto.

## Áudio
Voz próxima, firme, curiosa; sem tom de terror. Trilha `tensa` baixa, ou `curiosa` em tema leve. Efeitos: `agua` ou `chiado` na entrada, `whoosh` no mergulho, `impacto` na troca do tempo, `tremor` curto como batida do coração, `estalo` na molécula, `acerto` na última melhora.

## Como adaptar um roteiro qualquer
1. Ache a linha do tempo numa fonte de saúde e copie as marcas **como estão**. Escolha de 3 a 6, a primeira bem curta.
2. Escreva: "Se você [ação], [promessa curta]. Em [tempo], [órgão] [verbo]." Uma mudança por frase.
3. Para cada marca escolha o lugar: tubo (`k.tunel`), sangue (`k.sangue`), órgão (`k.coracao`, `k.pulmoes`, `k.orgao`), célula (`k.lente`), corpo inteiro (`k.figura`).
4. Defina o que atravessa o vídeo: a fumaça, a gota, a cápsula, o ar. Ela aparece na entrada e de novo no destino.
5. Preencha a lista `TEMPO` com as palavras das datas e chame `k.tempo` no fim de todas as cenas.
6. Órgão que não está no kit: desenhe o contorno num caminho SVG e passe em `k.volume`.
7. Feche com a pessoa em ação ou uma comparação de duas barras, e a fonte no aviso.
8. Releia o roteiro com as regras de saúde ao lado.

## Erros que descaracterizam
- Cena sem o marcador, ou marcador que muda fora da fala.
- Ícone chapado de coração sobre fundo de cor.
- Imagens soltas, sem caminho entre elas.
- Afirmação sem fonte, promessa de cura, produto no meio.
- Mesma imagem por mais de 2,5 s: aproxime, troque o corte ou volte ao corpo.
- Órgão parado: tudo respira, pulsa ou corre.
- Texto comprido explicando o que o desenho deveria mostrar.
- Repetir o cigarro do exemplo em outro tema.

## Peças do kit
Assinaturas e exemplos em [kit.md](kit.md).
- **Tempo:** `k.tempo`.
- **Lugares por dentro:** `k.tunel`, `k.tecido`, `k.vaso`, `k.estudio`.
- **Pessoa:** `k.perfil` com `k.caminho` e `k.fluxo`, `k.corpo`, `k.figura`.
- **Órgãos:** `k.coracao`, `k.pulmoes`, `k.orgao`; o que faltar, com `k.volume` e `k.tubo`.
- **Sangue e moléculas:** `k.sangue`, `k.hemacia`, `k.molecula`, `k.esfera`.
- **Apoio:** `k.lente`, `k.camera`, `k.medidor`, `k.seta`.
