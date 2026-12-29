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

## Estrutura que segura a atenção
A estrutura vem da mecânica escolhida em [mecanicas.md](mecanicas.md); ficção, de [historia.md](historia.md). Em qualquer uma:
1. **Gancho (a primeira frase):** algo concreto e visível que contradiz a expectativa ou abre uma pergunta. Sem "olá" nem "neste vídeo".
2. **Desenvolvimento:** uma ideia por frase, na ordem em que as coisas acontecem. Cada frase precisa sugerir uma imagem; se não sugere, reescreva.
3. **Virada:** o detalhe surpreendente perto de dois terços do vídeo.
4. **Fecho:** síntese curta que conversa com o gancho. Chamada para ação só se a pessoa pedir.

## Texto para ouvir
- Frases curtas, voz ativa, até cerca de 20 palavras. Um termo técnico por frase, explicado na hora.
- Números, siglas e unidades por extenso, como devem ser falados: "cento e oitenta graus". Na tela, a cena pode mostrar "180 °C".
- `roteiro.txt` guarda o texto falado final. Direções entre colchetes são ignoradas na legenda.
- Roteiro da pessoa: preserve o texto, os fatos, o tom e os nomes. Mexa só no que a voz leria errado (número, sigla) e mostre o que mudou.

## Fatos
Saúde, finanças, direito, segurança, nutrição, ciência e notícias exigem fonte verificada **antes** da narração.
- Prefira órgão oficial, artigo científico ou instituição de referência. Abra a página; resumo de busca não basta para afirmação central.
- Grave em `PASTA/fontes.md`, na tabela já criada: afirmação, link, data da consulta.
- Anote também **como a coisa é por dentro** (forma, ordem, direção, quantidade): a cena vai desenhar isso.
- Mantenha as ressalvas ("pode", "em geral", "depende de"). Não prometa cura, ganho nem resultado.
- Sem fonte, tire a afirmação ou diga à pessoa que não confirmou. Em saúde, inclua quando procurar atendimento, se fizer sentido.
- Simplificou a imagem? Use `aviso: 'escala'` na cena: escreve "ESQUEMA FORA DE ESCALA" na tela.
