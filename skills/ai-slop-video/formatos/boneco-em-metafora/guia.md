# Boneco em metáfora

Uma ideia abstrata vira uma situação física que se entende sem som e sem ler. Bonecos lisos, sem rosto, vivem essa situação num palco escuro. O corpo conta tudo; a frase só chega no fim, para dar nome ao que já se viu.

## Quando usar
Hábito, disciplina, dinheiro, trabalho, estudo, relação, medo, comparação, escolha entre dois caminhos: qualquer ideia que caiba em **"duas pessoas querem a mesma coisa e agem diferente"** ou **"uma pessoa e um peso"**.

Não use para fato, número ou processo técnico (use infográfico ou pixel explicativo), para passo a passo, nem quando a ideia precisa de mais de uma frase para fazer sentido: isso indica que a metáfora está errada, não que falta texto.

## Os três primeiros segundos
- Quadro 1 já tem os três elementos: o boneco, o que ele quer (a única cor da cena) e o que o separa disso.
- Antes de 1 s alguém faz um gesto grande: salta, empurra, puxa. Boneco parado na abertura perde o vídeo.
- Nada de título explicando. No máximo duas palavras por lado ("UM SALTO", "UM DEGRAU") ou uma pergunta curta.

## Estrutura
| Bloco | Parte do vídeo | O que acontece |
|---|---|---|
| Desejo | 0 a 12% | quem, o que quer e o obstáculo, no mesmo quadro |
| Repetição | 12 a 60% | a mesma ação 3 a 7 vezes, com uma coisa mudando; passagens cada vez mais curtas |
| Virada | 60 a 80% | a consequência aparece; a câmera se aproxima; a luz cresce |
| Frase | 80 a 100% | uma linha de até 8 palavras e um último gesto que abre outra leitura |

O último gesto é a parte que se comenta: no exemplo, quem falhou se levanta e pisa no primeiro degrau. Duração sugerida: 15 a 30 s.

## Ritmo
Padrão `sem-fala`: a frase final aparece escrita. Aceita `pouca-fala`, com uma ou duas frases ditas no fecho. Não há modo narrado: voz contínua explica a metáfora e mata a descoberta.

Um gesto legível a cada 1 a 2,5 s, com antecipação e pausa. Plano contínuo; a passagem de tempo é a luz que apaga e acende (`k.apagar`), não um corte de lugar.

## Visual
- Manequim liso de corpo contínuo, sem rosto, sem roupa, com uma faixa no pescoço se precisar ser reconhecido. Claro para quem o público acompanha, cinza-azulado para os outros.
- Palco quase preto, um facho de cima, poeira na luz. **Uma cor só**, e ela pertence ao que se deseja.
- Corpo inteiro visível em quase todo o vídeo. A câmera fecha uma vez, na virada.
- Um objeto por ideia, sólido e simples: tábua, bloco, corda, porta, balança.
- Texto miúdo e espaçado no alto; a frase embaixo.

**Traços obrigatórios:** corpo que pesa (joelho dobra, tronco inclina, passo não escorrega); mãos que tocam mesmo no objeto; uma cor de destaque; metáfora compreensível no mudo; frase só no fim.

## Áudio
Trilha lenta e grave, com sino. `chave` a cada troca de luz, `passo` nos pés que importam, `impacto` baixo no objeto que encaixa, `sino` que sobe uma nota a cada repetição que dá certo, `calor` na virada. Voz, se houver, baixa e próxima, sem animação.

## Erros que descaracterizam
- Boneco de braço caído enquanto o texto conta a história.
- Rosto, boca ou olhos: a emoção tem de estar nas costas, na cabeça e nas mãos.
- Mão flutuando perto do objeto. Prenda com `{ mundo: [x, y, z] }`.
- Pé que desliza. Use `k.pegadas` com `k.andar`.
- Duas ou mais cores vivas: some o objetivo.
- Metáfora gasta sem reviravolta (escada do sucesso e pronto). O último gesto tem de acrescentar algo.
- Frase no começo: entrega o que a imagem ia dizer.
- Dois bonecos na mesma linha de visão: um esconde o outro. Separe em x ou suba a câmera.

## Como adaptar um roteiro qualquer
1. Reduza o roteiro a uma frase de até 8 palavras. Ela é a fala final.
2. Escreva quem quer o quê. O desejo vira o objeto luminoso.
3. Escolha o verbo físico que é a ideia: empilhar, puxar, carregar, soltar, dividir, esperar, atravessar.
4. Decida o que se repete e o que muda a cada repetição. Conte com `k.contagem` se for tempo.
5. Escolha uma pose para cada momento e teste no mudo com `--folha`: alguém entende sem a frase?
6. Invente o último gesto: o que o outro faz depois?

| Roteiro | Verbo | Cena | Último gesto |
|---|---|---|---|
| "Juros da dívida crescem" | carregar | a cada mês o boneco leva mais uma pedra nas costas | ele para e entrega a primeira pedra de volta |
| "Ninguém faz nada sozinho" | empurrar | um bloco que só anda com dois | o bloco vira banco e os dois sentam |
| "Todo mundo segue todo mundo" | andar | multidão numa direção, um para | outro olha para trás |
| "Perdoar é soltar" | puxar | corda esticada entre dois | um abre as mãos e os dois ficam de pé |

## Peças do kit
Assinaturas e exemplos em [kit.md](kit.md).
- **Mundo:** `k.palco`, com `D.quadro` para pintar.
- **Gente:** `k.boneco` para protagonistas, `k.multidao` para grupos.
- **Corpo:** `k.pose` (14 prontas), `k.misturar`, `k.sequencia`, `k.pular`, `k.pegadas` com `k.andar`.
- **Luz:** `k.halo`, `k.facho`, `k.poeira`, `k.apagar`.
- **Texto:** `k.contagem`, `k.lado`.
