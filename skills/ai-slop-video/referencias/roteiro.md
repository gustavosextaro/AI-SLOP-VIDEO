# Roteiro

**Onde salvar:** crie o projeto antes (`novo.js`). O rascunho e o texto final ficam em `PASTA/roteiro.txt`; as fontes, em `PASTA/fontes.md`.

**O que vai em `roteiro.txt`:**
- `narrado`: o texto corrido, do jeito que será dito.
- `pouca-fala`: uma frase por linha, com nome. A cena diz quando cada uma entra. Mire em até umas 12 palavras por frase.
  ```
  pergunta: O que acontece se a parede for cem por cento macia?
  conclusao: Macio demais não protege.
  ```
- `sem-fala`: igual, para frases que só aparecem na tela. Pode ficar vazio.

## Tamanho no modo narrado
- Não há máximo. Em português são 2,9 a 3,2 palavras por segundo: cerca de 180 palavras por minuto. Meça com `scripts/roteiro.js`.
- **Roteiro pronto da pessoa entra inteiro.** Não enxugue, corte, divida nem pergunte por causa do tamanho. Informe a duração prevista, os créditos de voz e que o render demora mais, e siga.
- **Você está escrevendo:** use a duração que a pessoa pediu. Sem pedido, escreva o que a ideia precisa e avise quanto deu. Para caber num tempo, mude a quantidade de partes, nunca a velocidade da fala.

## Vídeo que explica algo real
`novo.js PASTA --explicativo` cria `premissas.md` e `explicacao.md`. Na ordem:

1. **Ângulos.** Cinco, em `premissas.md`. Ângulo que só resume o assunto cai sempre.
2. **Fatos.** Abra as fontes e anote em `fontes.md` antes de escrever.
3. **Pergunta e resposta em uma frase.** Se a resposta não cabe em uma frase, ainda não foi entendida.
4. **Gancho, virada e fecho**, antes do meio. A virada é um detalhe **verdadeiro** que muda o que a pessoa achava; o fecho conversa com o gancho sem resumir nem dar lição.
5. **Escalada:** de 3 a 7 degraus, cada um por causa do anterior.
6. **Texto**, depois a lista de reprovação (`reprovacao.md`) e pelo menos três frases reescritas.

| Trecho | Batida |
|---|---|
| 0 a 6% | gancho: algo concreto que contradiz o esperado |
| 6 a 14% | a pergunta |
| 14 a 62% | escalada, um degrau por ideia |
| 62 a 88% | virada |
| 88 a 100% | fecho |

São proporções; a duração é de quem pede.

## Trailer, comercial e vídeo sem fala
Não têm espinha obrigatória: use só o que serve. A ideia nasce dos três caminhos da direção e a estrutura vem da mecânica em [mecanicas.md](mecanicas.md). Sempre valem: algo concreto no primeiro segundo, uma ideia por frase, virada perto de dois terços, fim que responde ao começo. Havendo texto, `roteiro.js` abre uma lista de reprovação curta. Chamada para ação só se a pessoa pedir. Ficção narrada: [historia.md](historia.md).

## Texto para ouvir
- Frases curtas, voz ativa, até cerca de 20 palavras. Um termo técnico por frase, explicado na hora.
- Números, siglas e unidades por extenso, como devem ser falados: "cento e oitenta graus". Na tela, a cena pode mostrar "180 °C".
- `roteiro.txt` guarda o texto falado final. Direções entre colchetes são ignoradas na legenda. Silêncio se escreve `[pausa 1.2]`, em segundos, no lugar exato: não vai para a voz, e `ritmo-voz.js` abre a pausa depois.
- Roteiro da pessoa: preserve o texto, os fatos, o tom e os nomes. Mexa só no que a voz leria errado (número, sigla) e mostre o que mudou.

## Fatos
Saúde, finanças, direito, segurança, nutrição, ciência e notícias exigem fonte verificada **antes** da narração.
- Prefira órgão oficial, artigo científico ou instituição de referência. Abra a página; resumo de busca não basta para afirmação central.
- Grave em `PASTA/fontes.md`, na tabela já criada: afirmação, link, data da consulta.
- Anote também **como a coisa é por dentro** (forma, ordem, direção, quantidade): a cena vai desenhar isso.
- Mantenha as ressalvas ("pode", "em geral", "depende de"). Não prometa cura, ganho nem resultado.
- Sem fonte, tire a afirmação ou diga à pessoa que não confirmou. Em saúde, inclua quando procurar atendimento, se fizer sentido.
- Simplificou a imagem? Use `aviso: 'escala'` na cena: escreve "ESQUEMA FORA DE ESCALA" na tela.
