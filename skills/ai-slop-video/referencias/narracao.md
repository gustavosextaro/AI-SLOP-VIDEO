# Narração

Só para `narrado` e `pouca-fala`. Rode `preparar.js --voz` antes: ele confere a transcrição, que os vídeos sem fala não usam. Para montar as cenas antes de gastar, `teste-audio.js PASTA` substitui esta página inteira.

**Palavras que aparecem aqui**

| Termo | Em uma linha |
|---|---|
| crédito | a moeda da ElevenLabs; cada texto falado gasta alguns |
| modelo | a versão da inteligência que fala; muda o som e o preço |
| `stability` (estabilidade) | baixa: voz mais expressiva e variável; alta: mais uniforme |
| `style` (estilo) | quanto exagera o jeito da voz; muito alto soa forçado |
| `speed` (velocidade) | 1 é o normal; 1,1 fala 10% mais rápido. Nem todo modelo aceita: veja Ritmo |
| transcrição | o computador ouve o áudio e escreve o que entendeu, para comparar com o roteiro |
| alinhamento | saber em que instante cada palavra é dita; é o que move legenda e cena |
| `--atempo` | acelera o áudio pronto sem mudar o tom; 1.04 = 4% |
| `--silencio` | maior pausa permitida, em segundos |
| LUFS | medida de volume percebido; a skill ajusta sozinha para -16 |

## Antes de gerar
1. Rode `scripts/roteiro.js` e resolva os alertas (números, siglas, frases longas).
2. **Diga o gasto estimado e o saldo**, se a ferramenta mostrar. Como ordem de grandeza, cerca de 1 crédito por caractere; vozes da biblioteca podem ter multiplicador e modelos podem cobrar diferente. Vale o número que a ferramenta informar.
3. Se o uso for comercial, avise sobre o plano ([direitos de uso](conexao-elevenlabs.md#direitos-de-uso)).
4. Faça **uma** geração. Qualquer nova tentativa, mesmo por erro, precisa do sim da pessoa. Se a ferramenta gerar várias opções por padrão, peça só uma.

Se a pessoa já autorizou voz e gasto no pedido, não pergunte de novo: informe e gere.

## Voz
- Nativa do idioma **e da região** do roteiro. Para o Brasil, filtre por português do Brasil; voz estrangeira multilíngue costuma trazer sotaque.
- Combine com o guia do formato (energia, idade, tom). Ofereça 2 ou 3 nomes com uma linha de descrição, ou escolha uma e avise.
- Parta dos parâmetros de `padroes.json` (`voz`). Registre o que usou em `audio/origem.json`; sem isso a etapa não passa, porque ninguém consegue refazer igual. Não grave dado da conta.
  ```json
  { "servico": "ElevenLabs", "voz": "NOME (ID)", "modelo": "eleven_v4", "configuracoes": { "stability": 0.45 }, "creditos": 1200 }
  ```
  Gravação da pessoa: `{ "servico": "gravação" }`.

## Direção
Alvo: conversa animada, não locução de comercial. Cerca de 2,9 a 3,2 palavras por segundo em português; velocidade dita junto da emoção. **História em blocos é mais ágil** (veja Ritmo), com pausa só na piada e no susto.
- Modelos que aceitam direção entre colchetes (v3 e v4): uma no começo e uma a cada virada, em inglês. Ex.: `[curious] [speaking quickly]`, `[surprised]`, `[warmly]`. Eles não aceitam a marca `<break>`; use pontuação.
- Modelos sem colchetes: `stability` perto de 0,3 a 0,5 e um pouco de `style`.
- Peça MP3 ou WAV de boa qualidade e salve o original em `audio/`.
- Guia oficial: https://elevenlabs.io/docs/best-practices/prompting

## Ritmo
Conferido na documentação oficial em 02/01/2027:

| Modelo | `speed` (0,7 a 1,2) | O que dá o ritmo | Cobrado em blocos |
|---|---|---|---|
| `eleven_multilingual_v2`, `eleven_flash_v2_5`, `eleven_flash_v2` | aceita | `speed` de 1,1 a 1,2; extremos pioram a voz | 3,3 a 3,8 palavras/s |
| `eleven_v4`, `eleven_v4_turbo`, `eleven_v3` | **não aceita** (no v4, só `stability` e `similarity`) | o texto e a edição, nesta ordem | 3,0 a 3,8 palavras/s |

Com v4 ou v3, sem gastar outra geração:
1. **Antes de gerar:** ritmo na direção do começo, por extenso, como no exemplo oficial do v4: `[Quick, light, playful pace]`. Frases curtas e vírgula no lugar de ponto onde não há respiro.
2. **Depois:** `alinhar.js` mede o ritmo, e `ritmo-voz.js` aperta as pausas e, se faltar, acelera a fala sozinho, até 6%, sem mudar o tom. Medido numa voz real: 2,7 virou 3,0.
3. Ainda lenta? Corte palavras do roteiro. Gerar de novo gasta créditos e pede o sim da pessoa.

Fontes: [velocidade por modelo](https://elevenlabs.io/docs/eleven-agents/customization/voice/speed-control) · [Eleven v4](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/eleven-v4) · [pausas e ritmo](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices).

## Texto muito longo
Cada modelo tem um máximo de caracteres por pedido, contando as direções entre colchetes. Em 28/12/2026 a [página oficial](https://elevenlabs.io/docs/overview/models#character-limits) informava:

| Modelo | Máximo por pedido | Áudio, aproximado |
|---|---|---|
| `eleven_v4` | 100.000 | 100 min |
| `eleven_flash_v2_5` | 40.000 | 40 min |
| `eleven_flash_v2` | 30.000 | 30 min |
| `eleven_multilingual_v2` | 10.000 | 10 min |
| `eleven_v3` | 5.000 | 5 min |

Confira a página: os números mudam, e a ferramenta conectada pode aceitar menos. Coube? Faça um pedido só. Não coube:
1. **Avise antes** em quantas partes vai gerar e o gasto somado. A autorização vale para o conjunto; refazer uma parte precisa de outro sim.
2. Divida entre parágrafos, nunca no meio de uma frase, com folga de uns 10% abaixo do máximo. `roteiro.txt` continua inteiro.
3. Use em todas a **mesma voz, o mesmo modelo e as mesmas configurações**, e repita a direção de tom no começo de cada uma. Se a ferramenta tiver `previous_text` e `next_text`, mande neles o trecho vizinho, que ajuda a emendar o tom. No `eleven_v3` essa emenda não está disponível.
4. Salve em ordem: `audio/parte-1.mp3`, `audio/parte-2.mp3`...
5. `alinhar.js PASTA --audio PASTA/audio/parte-1.mp3 PASTA/audio/parte-2.mp3` junta na ordem dada e confere tudo contra o roteiro. Se for apertar silêncios, passe `editar-voz.js` em cada parte antes. Peça para a pessoa ouvir as emendas.

## Depois de gerar
1. `alinhar.js PASTA --audio PASTA/audio/original.mp3`. O whisper.cpp transcreve sem ver o roteiro, então serve de conferência independente. A medição é local e não gasta crédito.
2. `ritmo-voz.js PASTA` aperta as pausas que sobram, abre as que o roteiro pede (`[pausa 1.2]`, que não vai para a voz) e, em blocos, acelera até 6% se a voz ficou lenta. Os tempos das palavras andam junto. Depois, `nivelar-voz.js PASTA` aproxima o volume das frases sem achatar. Os dois guardam o original em `audio/antes/`. Avisou que não achou o silêncio? A voz emendou as frases: tire a pausa do roteiro ou peça a frase de novo.
3. Divergências marcadas como `REVISAR`: diga o instante e o trecho. "Mantenha" ouvido como "mantém" costuma ser erro da transcrição, mas só quem ouve confirma. Com o sim da pessoa: `--aceitar "motivo"`.
4. Tempo errado que o programa não acertou? Corrija `start` e `end` em `audio/alinhamento.json`. Rodar `alinhar.js` de novo com o mesmo áudio **mantém** a correção. Com áudio ou texto diferente, ele para, diz quais palavras foram corrigidas e não altera nada; `--descartar-correcoes` segue sem elas e guarda uma cópia.
5. Convide a pessoa a ouvir: `ouvir-voz.js PASTA` abre uma página para ela. Sem isso a entrega sai com o aviso "falta uma pessoa ouvir" ([conferencia.md](conferencia.md#estado-da-voz)).

### Tempos que vieram junto com o áudio
A ElevenLabs pode devolver o instante de cada letra, nas rotas que terminam em `with-timestamps`. É mais exato que a transcrição. Salve a resposta como `PASTA/audio/tempos.json`, sem mudar nada. O formato dela:
```json
{ "alignment": {
    "characters": ["O", "i", "!"],
    "character_start_times_seconds": [0.0, 0.12, 0.21],
    "character_end_times_seconds": [0.12, 0.21, 0.30] } }
```
Outra ferramenta dá por palavra? Também serve: `{ "words": [{ "text": "Oi!", "start": 0.0, "end": 0.3 }] }`. Direções como `[excited]` são ignoradas.

Caminho completo, do áudio original ao vídeo:
```
alinhar.js PASTA --audio PASTA/audio/original.mp3 --palavras PASTA/audio/tempos.json
ritmo-voz.js PASTA
nivelar-voz.js PASTA
```
Os tempos valem para o áudio **original**. Não corte antes: `ritmo-voz.js` corta e leva os tempos junto. Precisa cortar com `editar-voz.js`? Passe `--palavras` para ele, e use no `alinhar.js` o `.tempos.json` que sai ao lado do áudio:
```
editar-voz.js original.mp3 PASTA/audio/editada.wav --palavras tempos.json
alinhar.js PASTA --audio PASTA/audio/editada.wav --palavras PASTA/audio/editada.tempos.json
```
Tempo pronto diz quando, não prova o que foi dito: com o whisper instalado, `alinhar.js` transcreve e confere do mesmo jeito.

Não descreva timbre, emoção ou sotaque como se tivesse ouvido. Você só tem medidas e transcrição.

## No modo `pouca-fala`
Junte as frases, na ordem do arquivo, num único pedido, com uma pausa clara entre elas (ponto final e linha nova), sem os nomes. Uma geração só, e a voz sai igual em todas. Depois, `alinhar.js PASTA --audio arquivo` acha e separa cada frase. Se vier um áudio por frase: `alinhar.js PASTA --fala pergunta --audio pergunta.mp3`, uma vez para cada.

## Áudio da pessoa
Aceite MP3, WAV, M4A, OGG ou FLAC. O texto de `roteiro.txt` tem de ser o que ela falou; se ela improvisou, ajuste o roteiro, não a fala. Voz clonada de outra pessoa exige autorização dela.
