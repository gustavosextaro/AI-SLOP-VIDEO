---
name: ai-slop-video
description: Cria vídeos verticais (Reels, TikTok, Shorts) a partir de um roteiro ou tema, em 10 modelos prontos - Pixel explicativo, Low-poly retrô, Infográfico animado, Ranking em faixas, Mapa que muda, Dias no corpo, Bolinhas com contador, Boneco em metáfora, Comparação de escala e Teste de zero a cem. Faz vídeos narrados, com pouca fala ou sem fala. Cuida de roteiro, narração na ElevenLabs, legendas sincronizadas palavra a palavra, cenas animadas por código, trilha, render em MP4 e conferência. Use quando a pessoa pedir "crie um vídeo no formato X sobre Y", "transforme este roteiro em vídeo", "faça um Reels/Short/TikTok", "quais formatos de vídeo existem", "atualize a skill de vídeos", ou quiser refazer, ajustar ou conferir um vídeo feito com esta skill.
compatibility: Requer Node 18+ e FFmpeg. Só vídeo com voz usa também whisper.cpp e a conta ElevenLabs da própria pessoa, ou um áudio gravado por ela.
---

# Criar vídeo vertical

Entregue um MP4 (1080×1920, 30 fps) com legendas e cenas animadas **feitas para o tema da pessoa**. Um tema ou um roteiro basta para começar.

- **Scripts:** ficam em `${CLAUDE_SKILL_DIR}/scripts/`. Aqui aparecem só pelo nome: `novo.js` quer dizer `node "${CLAUDE_SKILL_DIR}/scripts/novo.js"`. Cada um termina dizendo o próximo comando, com o caminho completo.
- **Vídeos:** ficam em `videos/<nome>/`, na pasta de trabalho da pessoa, nunca dentro da skill. Abaixo, `PASTA`.
- **O que é da pessoa** (biblioteca de desenho, modelo de transcrição e formatos dela) fica em `~/.ai-slop-video/`. A pasta da skill é trocada inteira ao atualizar: não grave nem edite nada nela.
- Fale com a pessoa em linguagem simples, no idioma dela.

## Modelos

A pessoa pode usar o nome de qualquer coluna; `--formato` aceita os dois.

| Nome | Formato | Para | Voz | Duração sugerida |
|---|---|---|---|---|
| Pixel explicativo | `pixel-explicativo` | como algo funciona por dentro; sem fala, vira conto curto | sim, ou sem fala | 20 a 60 s; conto, 14 a 20 s |
| Low-poly retrô | `low-poly-retro` | curiosidade com mascote 3D | sim | 20 a 60 s |
| Infográfico animado | `infografico-animado` | dados, dinheiro, ciência, produto | sim, pouca ou sem fala | 20 a 60 s |
| Ranking em faixas | `ranking-em-faixas` | lista com notas de S a F | sim, ou pouca fala | 25 a 60 s |
| Mapa que muda | `mapa-que-muda` | história e geografia por datas | sim, ou sem fala | 15 a 50 s |
| Dias no corpo | `dias-no-corpo` | o que muda no corpo com o tempo | sim | 20 a 60 s |
| Bolinhas com contador | `bolinhas-com-contador` | número que cresce até estourar | não, ou pouca fala | 15 a 30 s |
| Boneco em metáfora | `boneco-em-metafora` | ideia ou hábito contado com o corpo | não, ou pouca fala | 15 a 30 s |
| Comparação de escala | `comparacao-de-escala` | do pequeno ao gigantesco | não, ou pouca fala | 18 a 30 s |
| Teste de zero a cem | `teste-zero-a-cem` | mesma experiência de 0% a 100% | não, ou pouca fala | 15 a 26 s |

## Duração

Não há duração máxima. A faixa da tabela é só uma sugestão para quando você escreve o roteiro.

- **Roteiro pronto da pessoa:** ele manda, mesmo com dois, cinco ou mais minutos. Não enxugue, corte, divida nem pergunte por causa do tamanho. Só informe a duração prevista, os créditos de voz e que o render demora mais.
- **Duração pedida pela pessoa:** vale a dela.
- **Só o tema:** escreva dentro da faixa.

## Perguntas

Pergunte só o que impede o trabalho, tudo de uma vez: **tema ou roteiro** e **formato**, se não vieram no pedido. Se só faltar o formato, sugira um com o motivo.

**Decida sozinho e avise em uma linha, sem perguntar**, também quando a pessoa pedir só um plano:

- **Duração:** pela regra acima.
- **Idioma:** o do pedido. **Zona:** `organico`; `anuncio` se for peça paga. **Modo de fala:** o padrão do formato.
- **Conteúdo:** itens, ordem, unidade de comparação, cores, título e frase final. Escolha, diga o que escolheu e siga; a pessoa muda se quiser.

Antes de propor um plano ou roteiro, leia o `guia.md` do formato.

## Modos de fala

| Modo | Quem manda no tempo | Precisa de voz? |
|---|---|---|
| `narrado` | as palavras da narração | sim, do começo ao fim |
| `pouca-fala` | a cena; a voz entra em frases curtas | só essas frases |
| `sem-fala` | a cena; há texto na tela, trilha e efeitos | não |

Cada formato aceita um ou mais; `novo.js --formatos` mostra quais.

## Fluxo

1. **Requisitos.** `preparar.js`. Instale o que faltar com a autorização da pessoa. Os itens "só com voz real" podem esperar o passo 5.
2. **Formato.** `novo.js --formatos` lista os disponíveis, inclusive os que a pessoa criou (não precisa instalar nada).
3. **Projeto.** `novo.js PASTA --formato <formato>`, com `--fala` se não for o padrão. Ele cria a pasta com `roteiro.txt`, `fontes.md` e `cena.js` e mostra quais guias ler: `guia.md` (estilo) e `kit.md` (peças) do formato.
4. **Roteiro.** Leia [roteiro.md](referencias/roteiro.md). Escreva o rascunho direto em `PASTA/roteiro.txt` e as fontes em `PASTA/fontes.md`. Adapte sem mudar fatos nem cortar informação. Saúde, finanças, direito, segurança ou ciência exigem fontes verificadas antes. Se só veio o tema, mostre o roteiro antes de gerar voz. `roteiro.js PASTA` mede duração e gasto.
5. **Voz** (pule em `sem-fala`: não peça conta, conexão nem transcrição). `preparar.js --voz` confere transcrição. Siga [conexao-elevenlabs.md](referencias/conexao-elevenlabs.md) e [narracao.md](referencias/narracao.md): estimativa de gasto antes, **uma geração**, e pergunte antes de qualquer outra. Áudio da própria pessoa também serve.
6. **Alinhamento** (pule em `sem-fala`). `alinhar.js PASTA --audio <arquivo>`. Saída 2 significa que a fala pode divergir do roteiro: mostre os trechos e peça para a pessoa ouvir.
7. **Cenas.** Leia [cenas.md](referencias/cenas.md) e o `exemplo/cena.js` do formato. Reescreva `PASTA/cena.js` para este tema. As funções de desenho estão no `kit.md` e nas referências que ele indica: não é preciso abrir `motor/` nem `formato.js`. Veja e corrija com `video.js PASTA --info`, `--folha` e `--quadros` antes de renderizar.
   - **Prévia.** Com a folha boa, mostre-a à pessoa (o caminho do arquivo e o que acontece em cada parte) e **espere o "pode gravar"**. Se ela pediu para fazer direto ou até o fim, ou se não há ninguém acompanhando, siga para o render e diga isso na entrega.
8. **Render.** `video.js PASTA`. Em máquina fraca, `--jobs 1`; para rascunho, `--rapido`.
9. **Conferência obrigatória.** `conferir.js PASTA`; abra **todas** as folhas em `saida/conferencia/` e faça a revisão de exatidão de [conferencia.md](referencias/conferencia.md). Corrija e repita até passar.
10. **Entrega.** Informe os caminhos de MP4, capa e SRT; duração; voz e créditos gastos; fontes; pontos fracos; e, se houver voz: "Conferi por medição e transcrição; não ouvi o áudio. Ouça antes de publicar."

**Montar antes da voz:** `teste-audio.js PASTA` substitui os passos 5 e 6. Ele põe tons no lugar da voz e inventa os tempos, sem ElevenLabs, sem transcrição e sem gasto. O vídeo sai marcado como TESTE e não é entrega: depois, volte ao passo 5, e as cenas se ajustam sozinhas aos tempos reais.

## Regras que não mudam

- Nunca peça, leia ou grave chave de API. O login é feito pela pessoa, no navegador.
- Se faltar conexão ou crédito, ou o serviço estiver ocupado: explique e pare, ou siga com áudio que a pessoa fornecer. **Nunca troque de voz ou de serviço em silêncio.**
- As cenas nascem do tema. O exemplo ensina a técnica e o acabamento; não reaproveite o assunto, os objetos nem a sequência dele.
- O desenho não pode contradizer a fonte. Imagem errada é erro de fato, mesmo com o texto certo.
- Todo tempo vem de marcos (palavras) ou de partes do roteiro de tempo. Não espalhe segundos fixos em `cena.js`.
- Não use marcas, personagens, imagens ou músicas de terceiros sem direito de uso.
- Não diga que ouviu, publicou ou verificou algo que não fez. Não publique nada.

## Outras tarefas

- Criar um formato, ou mudar um pronto (`novo-formato.js NOME --copiar FORMATO` faz uma cópia da pessoa): [criar-formato.md](referencias/criar-formato.md).
- **Atualizar a skill:** rode `claude plugin marketplace update ai-slop-video` e `claude plugin update ai-slop-video@ai-slop-video`, peça para abrir uma conversa nova e, nela, rode `preparar.js`. Vídeos, formatos da pessoa e biblioteca continuam no lugar.
- Ajustar um vídeo pronto: edite `cena.js` e repita os passos 8 a 10. Se mudar o texto falado, refaça a partir do 5.
