# Bolinhas com contador

Uma regra em uma linha, uma arena escura com bolinhas de luz e um número que sobe. A pessoa entende em dois segundos e fica para ver onde vai parar.

## Quando usar
Crescimento (juros, boato, bactéria, vendas), contágio, probabilidade, disputa entre opções, corrida contra o tempo. O tema precisa caber em **uma regra mecânica**: "cada X vira Y", "quem encosta muda", "só sai pela brecha".

Não use em passo a passo, assunto com nuance, história com personagem ou dado que exige explicação. Em saúde e finanças, deixe claro que é uma simulação: ela mostra a forma do crescimento, não prevê um caso real.

## Os três primeiros segundos
- Quadro 1: regra já escrita, contador em 1 e a primeira bolinha **em movimento**. Nada de tela de título ou contagem regressiva.
- Até 1 s: a primeira batida cumpre a regra diante dos olhos (1 vira 2).
- Até 3 s: a pergunta aparece embaixo ("Em quantos segundos lota o Maracanã?").

## Estrutura
| Bloco | Parte do vídeo | O que acontece |
|---|---|---|
| Regra | 0 a 15% | poucas bolinhas, grandes, com rastro; dá para contar |
| Subida | 15 a 60% | dezenas, depois centenas; etiquetas traduzem o número |
| Disparada | 60 a 78% | a nuvem toma a arena; a borda treme no último segundo |
| Clímax | 1 s | meta, meio segundo de pressão, estouro |
| Volta | fim | arena vazia, contador em 1, uma bolinha: emenda com o começo. A frase final conta a descoberta |

Duração sugerida: 15 a 30 s. Se em 5 s o número ainda não passou de 20, aumente `vel` ou `vira`.

## Ritmo
Padrão `sem-fala`: pergunta e conclusão só na tela. Aceita `pouca-fala`, com as mesmas duas frases ditas. Não há modo narrado: voz contínua compete com o contador. Plano único, câmera parada, nenhum corte. Quem muda é a quantidade. Uma etiqueta a cada 3 a 5 s, no máximo quatro.

## Visual
- Fundo quase preto, parede da arena fina e acesa, cores vivas só nas bolinhas.
- De cima para baixo: regra em duas linhas, contador enorme, arena, etiqueta ou legenda. Nada mais.
- As bolinhas começam grandes e encolhem conforme se multiplicam.
- O chão da arena pode trazer um desenho do tema, bem apagado (campo, mapa, prato).

**Traços obrigatórios:** regra visível do começo ao fim; simulação de verdade; contador lido dela; um só plano; clímax com estouro, escape ou vencedor.

## Áudio
O som nasce das batidas: `toque` com nota que sobe junto com o número, `sino` nas etiquetas, `subida` antes da meta e `rompe` no estouro. A trilha do formato é um baixo com sinos, lento e quase escondido: a chuva de batidas é a música. Prefira batidas mais fortes no começo e mais fracas na multidão, senão o vídeo abre mudo. Voz, se houver, curta e curiosa.

## Erros que descaracterizam
- Número escrito à mão ou resultado combinado. Escolher a semente é normal; fingir é que não.
- Duas regras ao mesmo tempo, ou regra que precisa ser explicada.
- Demorar a crescer, ou acabar sem clímax.
- Fundo claro, arena decorada, ícones em volta.
- Etiqueta sobre a legenda, ou texto por cima das bolinhas durante o jogo.
- Prometer na frase final algo que a simulação não mostrou: confira com `video.js PASTA --info` e com os eventos.

## Como adaptar um roteiro qualquer
1. Ache o verbo que se repete no roteiro: dobrar, contar, pegar, trocar, escapar, perder. Ele escolhe a `regra`.
2. Defina o que é **uma bolinha** (uma pessoa, um real, um pedido). Isso vira a unidade do contador.
3. Escolha uma meta que a pessoa consiga imaginar e que tenha fonte (lotação, população, preço).
4. Escreva a regra em até 2 linhas de 22 letras, a pergunta e a conclusão em até 38 letras cada.
5. Rode com 4 ou 5 sementes e fique com a que chega ao clímax entre 55% e 80% do vídeo.
6. Só então escreva a conclusão, a partir do que aconteceu.

| Roteiro | Regra | Bolinha | Meta |
|---|---|---|---|
| "O boato se espalha rápido" | `contagia` | uma pessoa | a turma inteira |
| "Café ou chá?" | `disputa` | um voto | todos de uma cor |
| "Abrir empresa tem 6 etapas" | `foge` | você | a última porta |
| "Dívida que dobra" | `multiplica` | R$ 1 | o preço de um carro |

Falas de `pergunta` e `conclusao` são posicionadas por partes; a conclusão também pode seguir um evento da simulação, com algo como `'bolas.estouro+0.5'`.

## Peças do kit
Assinaturas e exemplos em [kit.md](kit.md).
- **Física:** `k.simular`, com quatro regras prontas.
- **Cena:** `k.ceu`, `k.arena`, `k.aneis`, `k.bolas`, `k.toques`.
- **Número:** `k.contador`, `k.placar`, `k.volta`, `k.marco`, `k.relogio`.
