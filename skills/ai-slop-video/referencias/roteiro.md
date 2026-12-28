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
- Até 60 s de vídeo. Em português, 2,9 a 3,2 palavras por segundo: até cerca de 175 palavras. Meça com `scripts/roteiro.js`.
- Passou? Enxugue a frase, não a informação: tire repetição, "já", "então", "é importante lembrar que". Se ainda assim faltar espaço, mostre o que sairia e pergunte: cortar, dividir em dois vídeos ou aumentar `"limite"` em `projeto.json`.

## Estrutura que segura a atenção
1. **Gancho (0 a 3 s):** algo concreto e visível que contradiz a expectativa ou abre uma pergunta. Sem "olá" nem "neste vídeo".
2. **Desenvolvimento:** uma ideia por frase, na ordem em que as coisas acontecem. Cada frase precisa sugerir uma imagem; se não sugere, reescreva.
3. **Virada:** o detalhe surpreendente perto de dois terços do vídeo.
4. **Fecho:** síntese curta que conversa com o gancho. Chamada para ação só se a pessoa pedir.

## Texto para ouvir
- Frases curtas, voz ativa, até cerca de 20 palavras. Um termo técnico por frase, explicado na hora.
- Números, siglas e unidades por extenso, como devem ser falados: "cento e oitenta graus". Na tela, a cena pode mostrar "180 °C".
- `roteiro.txt` guarda o texto falado final. Direções entre colchetes são ignoradas na legenda.
- Roteiro da pessoa: preserve fatos, tom e nome próprio. Mostre um resumo do que mudou.

## Fatos
Saúde, finanças, direito, segurança, nutrição, ciência e notícias exigem fonte verificada **antes** da narração.
- Prefira órgão oficial, artigo científico ou instituição de referência. Abra a página; resumo de busca não basta para afirmação central.
- Grave em `PASTA/fontes.md`, na tabela já criada: afirmação, link, data da consulta.
- Anote também **como a coisa é por dentro** (forma, ordem, direção, quantidade): a cena vai desenhar isso.
- Mantenha as ressalvas ("pode", "em geral", "depende de"). Não prometa cura, ganho nem resultado.
- Sem fonte, tire a afirmação ou diga à pessoa que não confirmou. Em saúde, inclua quando procurar atendimento, se fizer sentido.
- Simplificou a imagem? Use `aviso: 'escala'` na cena: escreve "ESQUEMA FORA DE ESCALA" na tela.
