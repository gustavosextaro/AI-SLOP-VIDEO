# As doze etapas

Todo vídeo passa pelas mesmas etapas, na mesma ordem. Cada uma deixa um arquivo e tem uma condição que o script mede. **O que é fixo é o processo e o nível mínimo. O resultado é sempre outro.**

`etapa.js PASTA` diz onde o projeto está, o que falta e o próximo comando. Rode quando terminar algo ou se perder.

| # | Etapa | Arquivo | Passa quando |
|---|---|---|---|
| 1 | Pedido | `projeto.json` | as palavras da pessoa estão gravadas |
| 2 | Premissas | `premissas.md` | cinco candidatas em uma frase, uma escolhida, e o porquê das recusas |
| 3 | Roteiro | `historia.md` ou `explicacao.md`, `roteiro.txt`, `reprovacao.md` | a espinha está pronta, as medidas passam e cada item da lista tem trecho e prova |
| 4 | Direção de arte | `direcao.md` | três caminhos, o óbvio descartado, tudo decidido |
| 5 | Voz | `audio/voz.wav`, `audio/origem.json` | áudio de teste, gravação ou voz final com os parâmetros anotados |
| 6 | Alinhamento | `audio/alinhamento.json` | os tempos são do texto atual e a voz está conferida por transcrição e medição |
| 7 | Quadros de estilo | `estilo.md` | cinco imagens prontas em história, três nos outros, desenho medido e comparado, nota 8 ou mais |
| 8 | Planos | `planos.md` | cada ideia falada tem imagem, tamanho, ação e câmera |
| 9 | Crítica do rascunho | `critica/rodada-1.md` | rascunho em meia resolução, visto inteiro e criticado, com nota 8 ou mais em tudo |
| 10 | Render | `saida/PREVIA-*.mp4` | feito com o projeto como está agora |
| 11 | Conferência e crítica | `critica/rodada-N.md` | medidas sem falha, closes e capa abertos em tamanho cheio, notas 8 ou mais |
| 12 | Entrega | `saida/*.mp4` | aprovado, e o arquivo é exatamente o aprovado |

- **Ninguém precisa autorizar cada etapa.** A condição é da skill. Uma linha de pedido basta para ir até o fim; pergunte só sobre gasto de voz ou algo que só a pessoa tem.
- **Não se aplica:** o próprio script marca. Vídeo sem fala pula voz e alinhamento; texto que a pessoa trouxe pronto pula premissas e entra inteiro; modelo pronto pula a direção.
- **Voltou atrás?** Mudar um arquivo aprovado reabre o que depende dele. Refaça a etapa ou, se ela continua certa: `etapa.js PASTA --revi ETAPA "o que conferi e por que continua valendo"`.
- **Olhar é livre.** `olhar.js PASTA "cena:0.2/0.8"` e `video.js PASTA --info` funcionam a qualquer hora; só avisam o que falta. Quem trava são `--folha`, `--rapido` e o render.
- **Preencher por preencher não serve.** O script mede tamanho, posição e citação; a qualidade da resposta é sua. Se um item só passa com uma frase vaga, o texto é que está fraco.

- **Voz conferida não é voz ouvida.** O vídeo pode sair com "falta uma pessoa ouvir" na entrega. Só a página de `ouvir-voz.js`, nas mãos de uma pessoa, muda isso.

## Quadros de estilo
Antes de animar o vídeo, faça **três momentos de verdade (cinco em história, blocos incluídos)**, de cenas diferentes, com luz, textura e personagem no ponto em que iriam ao ar: um aberto, um rosto ou objeto de perto, e o quadro mais importante da virada. `video.js PASTA --estilo "2,praca:50%,31"` grava cada um em tamanho cheio. Eles são a régua: nenhum plano entra abaixo deles. Ficou fraco? É agora que sai barato trocar.

**Em história, cada um dos cinco é de uma cena:** lugares, elenco e poses só se comparam lado a lado. O comando também grava `estilo/comparar.png`, com todos os quadros e os rostos no mesmo tamanho, e mede o desenho. Em ilustração por chapas, fundo liso, poucas camadas, lugar repetido, corpo duro, rosto parente, rosto apagado no fundo e gente congelada **reprovam**, com o segundo e o motivo. Em 3D e em outras técnicas as mesmas medidas viram pergunta. O que não se mede vem como pergunta em "Desenho": responda citando o número do quadro.

**É de propósito?** Escreva em `direcao.md`, uma linha por assunto (`fundo`, `lugar`, `pose`, `rosto`, `luz`, `parado`), com o motivo: `- de propósito, fundo: o vazio é o assunto, a personagem fica menor a cada cena`. Serve para minimalismo escolhido, gêmeos, peça de um cômodo só. Não serve para trabalho que faltou, e a licença de um assunto não vale para outro.

## Planos
`etapa.js PASTA --planos` cria a tabela com uma linha por frase. Uma imagem para cada ideia, com corte na palavra. "Instante" aceita `cena`, `cena:40%`, marco, parte ou segundo; o render confere se existe e se está na ordem. Anime **um plano por vez**, olhe, e só então o próximo.

## O mesmo projeto, o mesmo vídeo
- `padroes.json`, copiado para o projeto, guarda versão, semente dos sorteios, exportação e parâmetros de voz. Mude ali, não no código da skill.
- `saida/usado.json` anota o que foi usado: versão da skill, navegador, placa, fontes e a marca de três quadros. Se o projeto não mudou e a imagem mudou, o render avisa.
- Outra máquina pode desenhar com diferença de um ponto ou outro; o vídeo é o mesmo.

Projetos feitos antes da 2.0 não têm etapas e continuam renderizando como sempre.

## Em história de blocos
As mesmas doze etapas, com mais condições medidas (`novo.js --blocos`):

| Etapa | A mais |
|---|---|
| Roteiro | `mapa.md` no lugar de `historia.md`, as 10 perguntas, e `leitor.md` com alguém que não viu nada |
| Voz e alinhamento | sem narração, não se aplicam: os tempos saem do texto. Com voz, ritmo perto de 3,5 palavras por segundo; `duvidas.js` para a pessoa ouvir só o que soou estranho |
| Planos | uma linha por meia frase, com tempo tirado da voz; todo plano com ação e tamanho de quadro |
| Crítica do rascunho | `vigia.js` sem pendência, `trilha.json` coerente, `regua.js` com nota por critério. Ajuste em até dois planos (ou 15% deles) não zera a régua, se a vigia passar de novo |
| Render | em pedaços retomáveis, e só se refaz o pedaço que mudou: deixe no topo de `cena.js`, uma por `const`, as funções que cada plano usa; personagem fixo aprovado e sem mudança |
