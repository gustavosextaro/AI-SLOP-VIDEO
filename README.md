# AI-SLOP-VIDEO

**Qualquer vídeo, em qualquer estilo.** Uma skill para o Claude Code que cria vídeos verticais para Reels, TikTok e Shorts. Você conta a ideia, com as suas palavras, e ela faz o trabalho de um estúdio: pensa a história, escolhe o visual, anima, faz a trilha e revisa antes de entregar.

Criada por [@gustavosextaro](https://github.com/gustavosextaro).

Cada vídeo abaixo saiu de uma frase só, sem mais nenhuma instrução:

<table>
<tr><td align="center"><img src="imagens/pedido-bola.webp" width="300" alt="Trecho do vídeo feito com o pedido: Faz um vídeo sobre bola de futebol"><br>“Faz um vídeo sobre bola de futebol”</td><td align="center"><img src="imagens/pedido-terror.webp" width="300" alt="Trecho do vídeo feito com o pedido: Faz um trailer de terror sobre a segunda-feira"><br>“Faz um trailer de terror sobre a segunda-feira”</td></tr>
<tr><td align="center"><img src="imagens/pedido-tempestade.webp" width="300" alt="Trecho do vídeo feito com o pedido: Quero um vídeo de papel recortado mostrando como nasce uma tempestade"><br>“Quero um vídeo de papel recortado mostrando como nasce uma tempestade”</td><td align="center"><img src="imagens/pedido-perfume.webp" width="300" alt="Trecho do vídeo feito com o pedido: Faz um comercial de um perfume chamado Aurora, bem luxuoso"><br>“Faz um comercial de um perfume chamado Aurora, bem luxuoso”</td></tr>
</table>

Ninguém escolheu modelo de uma lista. Peça duas vezes o mesmo tema e saem dois vídeos diferentes.

## O que dá para pedir

O que você imaginar. Alguns pedidos para começar:

> Faz um vídeo em gravura antiga contando a lenda do lugar onde eu nasci.

> Explica como o café chega na xícara, tudo em massinha.

> Faz um comercial da minha padaria que pareça filme.

> Cria uma história de uma cidade com uma regra maluca, em 3D com bonequinhos, e final surpreendente.

> Cria uma comédia com bonecos de bloco, no estilo dos jogos de blocos, sobre alguém cujo espirro muda tudo de cor.

> Cria uma história de terror com bonecos de bloco, num elevador que para num andar que não existe.

> A mesma história, mas com uma voz contando.

> Cria meu personagem fixo, para usar em todos os vídeos.

> Transforma este roteiro em vídeo: (cole o texto).

> Faz três versões diferentes deste vídeo.

3D com luz de cinema, bonecos, massinha, papel, aquarela, gravura em madeira, azulejo, ilustração com gente desenhada, neon, planta técnica, pixel, letras que se mexem, multidões, cidades, mar, fogo, espaço: tudo é desenhado por código, no seu computador. Não disse o estilo? O Claude pensa em três caminhos diferentes e escolhe o mais forte para o seu tema.

A duração é a que você quiser.

### Histórias com bonecos de bloco: comédia e terror

<table>
<tr><td align="center"><img src="imagens/blocos-o-onze.webp" width="300" alt="Trecho de O Onze, terror num elevador com bonecos de bloco"><br><b>O Onze</b>: terror num elevador</td><td align="center"><img src="imagens/blocos-o-espirro.webp" width="300" alt="Trecho de O Espirro, comédia com bonecos de bloco"><br><b>O Espirro</b>: comédia de um espirro que muda tudo de cor</td></tr>
</table>

Os dois saíram sem narração, com a história na legenda. "O Onze" foi feito do começo ao fim por um Claude que nunca tinha visto a skill, só com o guia.

## Instalar

**Pelo jeito mais fácil:** abra o Claude Code e mande esta mensagem:

> Instale a skill de vídeos deste repositório e veja se falta algo no meu computador: https://github.com/gustavosextaro/AI-SLOP-VIDEO

**Ou com os comandos.** No Claude Code, digite uma linha de cada vez:

```
/plugin marketplace add gustavosextaro/AI-SLOP-VIDEO
/plugin install ai-slop-video@ai-slop-video
```

Os dois jeitos fazem a mesma coisa. Depois, abra uma conversa nova e digite:

```
/ai-slop-video:guia
```

O guia confere se o seu computador está pronto e mostra por onde começar. Você também pode ler aqui: **[Guia de uso](skills/guia/GUIA.md)**.

É preciso ter o [Claude Code](https://code.claude.com/docs), o [Node](https://nodejs.org/) 18 ou mais novo, o [FFmpeg](https://ffmpeg.org/download.html) e o navegador Chrome, Edge ou Chromium. O Claude confere e ajuda a instalar o que faltar.

<details>
<summary>Para o Claude: como instalar a partir do link</summary>

Rode `claude plugin marketplace add gustavosextaro/AI-SLOP-VIDEO` e `claude plugin install ai-slop-video@ai-slop-video`. Peça para a pessoa abrir uma conversa nova e digitar `/ai-slop-video:guia`. Não copie a pasta para outro lugar: assim a atualização continua funcionando.

</details>

## Usar

Peça em português, do seu jeito. Só o tema é obrigatório; estilo, duração, voz e final o Claude decide, e você muda o que quiser.

1. Ele conta a ideia do vídeo em uma ou duas frases.
2. Desenha, olha quadro a quadro, critica e corrige. O vídeo só é liberado depois dessa revisão.
3. Você recebe o MP4 (1080×1920) e a capa, com a legenda em arquivo separado quando há texto falado.

Um vídeo caprichado leva tempo: conte com dezenas de minutos entre criar e gravar. Mais exemplos no [guia de uso](skills/guia/GUIA.md).

## Exemplos prontos

Estes 10 modelos vêm junto. São **exemplos do que dá para fazer**, não uma lista para escolher. Se gostar de um, peça pelo nome.

<table>
<tr><td align="center"><img src="imagens/pixel-explicativo.webp" width="300" alt="Exemplo animado do modelo Pixel explicativo"><br>Pixel explicativo</td><td align="center"><img src="imagens/low-poly-retro.webp" width="300" alt="Exemplo animado do modelo Low-poly retrô"><br>Low-poly retrô</td></tr>
<tr><td align="center"><img src="imagens/infografico-animado.webp" width="300" alt="Exemplo animado do modelo Infográfico animado"><br>Infográfico animado</td><td align="center"><img src="imagens/ranking-em-faixas.webp" width="300" alt="Exemplo animado do modelo Ranking em faixas"><br>Ranking em faixas</td></tr>
<tr><td align="center"><img src="imagens/mapa-que-muda.webp" width="300" alt="Exemplo animado do modelo Mapa que muda"><br>Mapa que muda</td><td align="center"><img src="imagens/dias-no-corpo.webp" width="300" alt="Exemplo animado do modelo Dias no corpo"><br>Dias no corpo</td></tr>
<tr><td align="center"><img src="imagens/bolinhas-com-contador.webp" width="300" alt="Exemplo animado do modelo Bolinhas com contador"><br>Bolinhas com contador</td><td align="center"><img src="imagens/boneco-em-metafora.webp" width="300" alt="Exemplo animado do modelo Boneco em metáfora"><br>Boneco em metáfora</td></tr>
<tr><td align="center"><img src="imagens/comparacao-de-escala.webp" width="300" alt="Exemplo animado do modelo Comparação de escala"><br>Comparação de escala</td><td align="center"><img src="imagens/teste-zero-a-cem.webp" width="300" alt="Exemplo animado do modelo Teste de zero a cem"><br>Teste de zero a cem</td></tr>
</table>

| Modelo | Para que serve | Usa voz? | Exemplo de pedido |
|---|---|---|---|
| **Pixel explicativo** | Mostrar como algo funciona por dentro: ciência, corpo, natureza, máquinas, comida. | Sim. Também sai sem fala, como conto curto. | *"Crie um vídeo no modelo Pixel explicativo sobre como nasce um raio."* |
| **Low-poly retrô** | Contar curiosidades com um mascote 3D no estilo dos videogames dos anos 90. | Sim. | *"Crie um vídeo no modelo Low-poly retrô com uma coruja explicando por que bocejamos."* |
| **Infográfico animado** | Explicar dados, dinheiro, ciência ou produto com objetos animados e números grandes. | Sim. Também sai com pouca fala ou sem fala. | *"Crie um vídeo no modelo Infográfico animado sobre quanto custa deixar aparelhos na tomada."* |
| **Ranking em faixas** | Dar notas de S a F a uma lista, com piada, argumento e veredito de uma capivara juíza. | Sim. Também sai com pouca fala. | *"Crie um vídeo no modelo Ranking em faixas com desculpas para faltar à academia."* |
| **Mapa que muda** | Mostrar história, geografia, rotas ou expansão mudando no mapa, de uma data para outra. | Sim. Também sai sem fala. | *"Crie um vídeo no modelo Mapa que muda sobre a entrada dos países na União Europeia."* |
| **Dias no corpo** | Explicar o que muda dentro do corpo em minutos, horas e dias, sempre com fonte. | Sim. | *"Crie um vídeo no modelo Dias no corpo sobre dormir pouco por uma semana."* |
| **Bolinhas com contador** | Mostrar um número que cresce até estourar: juros, boato, contágio, probabilidade. | Não. Se quiser, aceita duas frases curtas. | *"Crie um vídeo no modelo Bolinhas com contador sobre um boato que se espalha pela cidade."* |
| **Boneco em metáfora** | Contar uma ideia sobre hábito, trabalho ou dinheiro só com o corpo de um boneco. | Não. Se quiser, aceita uma ou duas frases. | *"Crie um vídeo no modelo Boneco em metáfora sobre guardar dinheiro aos poucos."* |
| **Comparação de escala** | Comparar tamanhos, distâncias ou valores, do pequeno ao gigantesco. | Não. Se quiser, aceita duas frases curtas. | *"Crie um vídeo no modelo Comparação de escala com dinossauros, começando por uma galinha."* |
| **Teste de zero a cem** | Repetir a mesma experiência de 0% a 100% e ver o resultado mudar. | Não. Se quiser, aceita duas frases curtas. | *"Crie um vídeo no modelo Teste de zero a cem com uma almofada cada vez mais macia."* |

No **Pixel explicativo** também dá para pedir *"um conto curto em pixel art, sem fala"*: uma historinha contada só com imagem e música.

## Voz

**Voz é opcional.** Se você não pedir, o vídeo conta a ideia com imagem, texto na tela, trilha e efeitos, e sai pronto para postar. As histórias com bonecos de bloco também: a história vira legenda, no ritmo de quem lê.

Para vídeos narrados, há duas opções:

- **Sua própria gravação.** Mande o arquivo de áudio.
- **ElevenLabs.** Peça *"conecte a ElevenLabs"*. Você entra na sua conta pelo navegador; nunca precisa copiar chave nem passar senha. Passo a passo no [guia](skills/guia/GUIA.md#conectar-a-voz).

## Atualizar

Peça ao Claude: *"atualize a skill de vídeos"*. Ou, no terminal:

```
claude plugin marketplace update ai-slop-video
claude plugin update ai-slop-video@ai-slop-video
```

Depois, abra uma conversa nova. Nada seu se perde: os vídeos ficam na sua pasta de trabalho, e os modelos que você criar, as bibliotecas e o registro dos seus vídeos ficam em `~/.ai-slop-video`, uma pasta escondida na sua pasta pessoal, fora da skill. Ela só existe no seu computador. O que mudou em cada versão está em [NOVIDADES.md](NOVIDADES.md).

## Quanto custa

- **A skill, o Node e o FFmpeg** são gratuitos. O vídeo é montado no seu computador.
- **Claude Code** usa o limite do seu plano. Criar as cenas é a parte que mais consome.
- **ElevenLabs** só entra em vídeo com voz. Cada minuto de narração tem de 1.000 a 1.300 caracteres, e o gasto depende da voz e do modelo. O Claude mostra a estimativa antes e só gera de novo se você autorizar.

**Plano gratuito da ElevenLabs não serve para uso comercial.** Isso inclui anúncio, cliente e canal monetizado. Veja os [termos](https://elevenlabs.io/terms-of-use) e os [planos](https://elevenlabs.io/pricing) antes de publicar.

## Problemas comuns

| O que acontece | O que fazer |
|---|---|
| A skill não aparece | Abra uma conversa nova depois de instalar |
| Diz que falta Node ou FFmpeg | Instale, feche e abra o terminal |
| O vídeo saiu com "TESTE SEM VOZ" | Você pediu voz, e ela ainda não foi feita. Peça a versão com voz, ou diga *"deixa sem narração"*: ele sai sem o aviso |
| Diz que falta o navegador | Instale o [Chrome](https://www.google.com/chrome/). O vídeo é desenhado nele, sem abrir janela |
| O vídeo saiu com nome "PREVIA" | Ainda não passou pela revisão. Peça *"revise e aprove o vídeo"* |
| Ficou parecido com outro vídeo seu | Diga *"quero outro caminho"*. O Claude guarda o que já fez para não repetir |
| O computador fica lento ao gravar | Peça *"renderize com um processo só"* |

Mais soluções no [guia](skills/guia/GUIA.md#se-der-problema).

## O que vem junto

| Skill | Para que serve |
|---|---|
| `guia` | Mostra os primeiros passos, exemplos de pedidos e soluções de problemas. |
| `ai-slop-video` | Cria os vídeos. Os exemplos ficam em [formatos](skills/ai-slop-video/formatos/README.md), cada um com foto e explicação. |

## Bom saber

- **O que ainda não foi testado:** Windows e Linux (só Mac), e histórias com bonecos de bloco narradas por uma voz de verdade. Elas foram testadas com legenda e com um som de teste no lugar da voz.
- **Os sons não foram ouvidos por uma pessoa.** A trilha e os efeitos são feitos por código e conferidos por medição. O Claude não escuta: ouça o vídeo inteiro antes de postar. Ele lembra disso na entrega e, se houver voz, pode abrir uma página para você ouvir e aprovar.
- O vídeo final é pesado, para não perder qualidade. Peça *"faz uma cópia leve para o celular"* para mandar por mensagem.
- Saúde, dinheiro, direito e ciência pedem fonte. A skill cobra isso, e a responsabilidade final é de quem publica.

## Uso

Use à vontade para criar seus vídeos, inclusive comerciais. Só não revenda nem redistribua a skill.

Fontes, mapas e bibliotecas de terceiros têm licenças próprias, listadas em [CREDITOS.md](CREDITOS.md). Projeto independente, sem vínculo com Anthropic ou ElevenLabs.
