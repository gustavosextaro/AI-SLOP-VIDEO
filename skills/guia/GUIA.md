# Guia de uso

Você conta a ideia e recebe o vídeo pronto, em qualquer estilo. Não é preciso saber programar.

## Primeira vez

1. Instale o [Node](https://nodejs.org/), o [FFmpeg](https://ffmpeg.org/download.html) e o [Chrome](https://www.google.com/chrome/) (Edge ou Chromium também servem). Se preferir, pule este passo e deixe o Claude ajudar.
2. Abra uma conversa nova no Claude Code, na pasta em que quer guardar seus vídeos.
3. Peça: *"Confira se meu computador está pronto para criar vídeos."* Se faltar algo, a IA diz o quê e pede sua autorização antes de instalar.

## Seu primeiro vídeo

Escreva o que você quer, do seu jeito:

> Faz um trailer de terror sobre a segunda-feira.

1. **Ideia:** a IA pensa em três caminhos, escolhe um e conta qual foi.
2. **Criação:** ela desenha cada cena, olha os quadros e corrige.
3. **Revisão:** o vídeo sai primeiro como prévia (o nome começa com `PREVIA`). Só vira final depois de uma crítica com notas.

Quer participar? Escreva *"me mostre antes de gravar"* no pedido.

Os arquivos ficam na sua pasta de trabalho, em `videos/nome-do-video/saida`.

## Como pedir um vídeo

Só o tema é obrigatório. O resto a IA decide, e você muda.

| O quê | Exemplo |
|---|---|
| **Tema ou roteiro** | como nasce uma tempestade |
| **Estilo** | papel recortado, 3D com bonequinhos, aquarela, terror, luxo... ou não diga nada |
| **Sensação** | engraçado, emocionante, assustador, calmo |
| **Duração** | a que você quiser |
| **Voz** | sem voz, com a sua gravação ou com a ElevenLabs |

Pedidos prontos:

- *Quero um vídeo de papel recortado mostrando como nasce uma tempestade.*
- *Faz um comercial bem luxuoso do meu perfume, chamado Aurora.*
- *Cria uma história de uma cidade com uma regra maluca, em 3D com bonequinhos, e final surpreendente.*
- *Cria uma comédia com bonecos de bloco sobre alguém cujo espirro muda tudo de cor.*
- *Cria uma história de terror com bonecos de bloco, num elevador que para num andar que não existe.*
- *Cria meu personagem fixo: cabelo cacheado, casaco verde e uma mochila enorme.*
- *Explica por que o gelo flutua, como se fosse uma maquete.*
- *Transforme este roteiro em vídeo: (cole o texto).*
- *Use esta gravação minha como narração: voz.m4a.*
- *Gostei deste vídeo: referencia.mp4. Faz um meu com o mesmo tipo de ritmo.*

**Já tem o roteiro?** Ele entra inteiro, de qualquer tamanho.

**Quer versões diferentes?** Peça *"faça três variações deste vídeo"*, *"quero testar dois começos"* ou *"transforme isto numa série"*.

**Personagem só seu:** descreva como ele é. A IA mostra as fotos, você pede mudanças e aprova. Depois disso ele sai sempre igual em todos os vídeos, e só você pode mudá-lo.

## Dez exemplos prontos

Mostram o que dá para fazer. Você não precisa escolher um deles; se gostar de algum, peça pelo nome.

<table>
<tr><td align="center"><img src="../../imagens/pixel-explicativo.webp" width="240" alt="Exemplo animado do modelo Pixel explicativo"><br>Pixel explicativo</td><td align="center"><img src="../../imagens/low-poly-retro.webp" width="240" alt="Exemplo animado do modelo Low-poly retrô"><br>Low-poly retrô</td></tr>
<tr><td align="center"><img src="../../imagens/infografico-animado.webp" width="240" alt="Exemplo animado do modelo Infográfico animado"><br>Infográfico animado</td><td align="center"><img src="../../imagens/ranking-em-faixas.webp" width="240" alt="Exemplo animado do modelo Ranking em faixas"><br>Ranking em faixas</td></tr>
<tr><td align="center"><img src="../../imagens/mapa-que-muda.webp" width="240" alt="Exemplo animado do modelo Mapa que muda"><br>Mapa que muda</td><td align="center"><img src="../../imagens/dias-no-corpo.webp" width="240" alt="Exemplo animado do modelo Dias no corpo"><br>Dias no corpo</td></tr>
<tr><td align="center"><img src="../../imagens/bolinhas-com-contador.webp" width="240" alt="Exemplo animado do modelo Bolinhas com contador"><br>Bolinhas com contador</td><td align="center"><img src="../../imagens/boneco-em-metafora.webp" width="240" alt="Exemplo animado do modelo Boneco em metáfora"><br>Boneco em metáfora</td></tr>
<tr><td align="center"><img src="../../imagens/comparacao-de-escala.webp" width="240" alt="Exemplo animado do modelo Comparação de escala"><br>Comparação de escala</td><td align="center"><img src="../../imagens/teste-zero-a-cem.webp" width="240" alt="Exemplo animado do modelo Teste de zero a cem"><br>Teste de zero a cem</td></tr>
</table>

| Modelo | Bom para | Precisa de voz? |
|---|---|---|
| [Pixel explicativo](../ai-slop-video/formatos/pixel-explicativo/README.md) | Mostrar como algo funciona por dentro: ciência, corpo, natureza, máquinas, comida. | Sim. Também sai sem fala, como conto curto. |
| [Low-poly retrô](../ai-slop-video/formatos/low-poly-retro/README.md) | Contar curiosidades com um mascote 3D no estilo dos videogames dos anos 90. | Sim. |
| [Infográfico animado](../ai-slop-video/formatos/infografico-animado/README.md) | Explicar dados, dinheiro, ciência ou produto com objetos animados e números grandes. | Sim. Também sai com pouca fala ou sem fala. |
| [Ranking em faixas](../ai-slop-video/formatos/ranking-em-faixas/README.md) | Dar notas de S a F a uma lista, com piada, argumento e veredito de uma capivara juíza. | Sim. Também sai com pouca fala. |
| [Mapa que muda](../ai-slop-video/formatos/mapa-que-muda/README.md) | Mostrar história, geografia, rotas ou expansão mudando no mapa, de uma data para outra. | Sim. Também sai sem fala. |
| [Dias no corpo](../ai-slop-video/formatos/dias-no-corpo/README.md) | Explicar o que muda dentro do corpo em minutos, horas e dias, sempre com fonte. | Sim. |
| [Bolinhas com contador](../ai-slop-video/formatos/bolinhas-com-contador/README.md) | Mostrar um número que cresce até estourar: juros, boato, contágio, probabilidade. | Não. Se quiser, aceita duas frases curtas. |
| [Boneco em metáfora](../ai-slop-video/formatos/boneco-em-metafora/README.md) | Contar uma ideia sobre hábito, trabalho ou dinheiro só com o corpo de um boneco. | Não. Se quiser, aceita uma ou duas frases. |
| [Comparação de escala](../ai-slop-video/formatos/comparacao-de-escala/README.md) | Comparar tamanhos, distâncias ou valores, do pequeno ao gigantesco. | Não. Se quiser, aceita duas frases curtas. |
| [Teste de zero a cem](../ai-slop-video/formatos/teste-zero-a-cem/README.md) | Repetir a mesma experiência de 0% a 100% e ver o resultado mudar. | Não. Se quiser, aceita duas frases curtas. |

Para uma historinha sem fala, peça *"um conto curto em pixel art"*: é uma variante do Pixel explicativo.

Quer um modelo só seu? Peça *"crie um modelo novo de vídeo"* e descreva o estilo, ou *"faça uma cópia do Low-poly retrô para eu mudar"*. Ele fica guardado em `~/.ai-slop-video/formatos`.

## Como conseguir um resultado melhor

- **Uma ideia por vídeo.** "Por que a pipoca estoura" funciona melhor que "tudo sobre milho".
- **Diga a sensação que você quer.** "Assustador e engraçado" ajuda mais que "bonito".
- **Mostre o que é só seu.** Nome, produto, foto, história real: é o que ninguém mais tem.
- **Não gostou do caminho?** Peça *"me dê outra ideia"* antes de pedir ajuste de cor.
- **Comece pela pergunta.** Os primeiros três segundos precisam dar vontade de ver o fim.
- **Responda no final.** Se o vídeo pergunta "quando atravessa?", a última cena mostra quando.
- **Críticas concretas.** Prefira *"o título cobre o personagem aos 8 segundos"* a *"não gostei"*.
- **Conte o que achou.** O Claude anota suas correções no seu computador e usa nos próximos.
- **Mande suas fontes.** Se você já tem o dado certo, cole o link junto.

## Conectar a voz

Só é preciso para vídeos narrados ou com pouca fala. Você pode usar uma gravação sua, ou a ElevenLabs:

1. Crie uma conta em [elevenlabs.io](https://elevenlabs.io/app/sign-up).
2. Peça ao Claude: *"conecte a ElevenLabs"*. Ou, no terminal do computador, uma linha de cada vez:

```
claude plugin marketplace add elevenlabs/plugin
claude plugin install elevenlabs@elevenlabs
claude mcp login plugin:elevenlabs:elevenlabs
```

3. O navegador abre. Entre na sua conta e autorize.
4. De volta ao Claude Code, digite `/reload-plugins` e depois `/mcp`. Deu certo se `elevenlabs` aparecer como conectado.

Nunca é preciso copiar chave nem passar senha ao Claude. Antes de gerar a voz, ele mostra a estimativa de gasto e pede sua escolha de voz.

Vídeo com voz usa também o whisper.cpp, um programa gratuito que acerta a legenda com a fala. O Claude ajuda a instalar na hora.

**Uso comercial:** a conta gratuita da ElevenLabs é só para uso não comercial. Confira os [termos](https://elevenlabs.io/terms-of-use) e os [planos](https://elevenlabs.io/pricing).

## Publicar o vídeo

| Arquivo | Para que serve |
|---|---|
| `nome.mp4` | O vídeo, em 1080×1920, com legenda na imagem |
| `capa.png` | A capa, para escolher na hora de postar |
| `legendas.srt` | A legenda em texto, para quem aceita arquivo separado |

- **Assista e ouça inteiro.** A IA confere por medições e quadros, mas não escuta.
- **Confira os fatos.** As fontes ficam em `fontes.md`, na pasta do vídeo.
- **Vai virar anúncio?** Peça a *"zona anúncio"*: os textos ficam longe dos botões do aplicativo.
- **Mapa que muda:** cite NASA e Natural Earth na descrição.
- **Rótulo de IA:** se a plataforma pedir, informe que há conteúdo gerado por IA.

## Se der problema

| O que acontece | O que fazer |
|---|---|
| A skill não aparece | Abra uma conversa nova depois de instalar |
| `node` ou `ffmpeg` não encontrado | Instale, feche e abra o terminal de novo |
| Falta a biblioteca de desenho | Peça *"instale o que falta para os vídeos"* |
| `elevenlabs` não aparece | Digite `/mcp` e entre na conta; depois `/reload-plugins` |
| Diz que falta o navegador | Instale o Chrome. O vídeo é desenhado nele, sem abrir janela |
| O arquivo se chama `PREVIA-...` | Falta a revisão. Peça *"revise e aprove o vídeo"* |
| Voz ocupada ou sem créditos | Tente mais tarde ou use uma gravação sua |
| Saiu escrito "TESTE SEM VOZ" | Você pediu voz e ela ainda não foi feita. Peça a versão com voz, ou diga "deixa sem narração" |
| Uma palavra aparece como diferente do roteiro | Ouça o trecho indicado. Muitas vezes é erro da transcrição |
| Computador lento ao gravar | É normal. Peça *"renderize com um processo só"* |
| O vídeo estragou depois de um ajuste | Peça para desfazer a última mudança e altere uma coisa por vez |

## Atualizar

Peça ao Claude: *"atualize a skill de vídeos"*. Ou, no terminal do computador:

```
claude plugin marketplace update ai-slop-video
claude plugin update ai-slop-video@ai-slop-video
```

Depois, abra uma conversa nova.

Seus vídeos ficam na sua pasta de trabalho. As bibliotecas, o registro dos seus vídeos e os modelos que você criou ficam em `~/.ai-slop-video`. Nada disso é apagado. Só não edite arquivos dentro da pasta da skill: ela é trocada inteira.
