# Teste de zero a cem

A mesma experiência, repetida de 4 a 6 vezes, com um único parâmetro que sobe até o absurdo. A pessoa vê o 0%, imagina o 25% e fica para conferir o 100%.

## Quando usar
Física, material, comida, textura, produto, qualidade: qualquer tema que caiba em **"quanto mais X, mais Y"** e que dê para ver com um objeto só. Também serve como metáfora de graduação ("0% a 100% de paciência" com um cubo que aguenta peso).

Não use em história, notícia, lista de itens diferentes entre si ou tema sem variável contínua. Se cada rodada precisa de explicação, o parâmetro está errado.

## Os três primeiros segundos
- Quadro 1: o objeto já está caindo e o rótulo já diz "0%". Sem abertura, sem logotipo.
- A pergunta aparece embaixo em até 5 palavras: "Quando a bola atravessa?".
- O 0% é duro e seco, com som de batida. Ele é a régua dos outros.

## Estrutura
| Bloco | Duração | O que acontece |
|---|---|---|
| 0% | 3 a 4 s | o caso normal e previsível, com a pergunta |
| 25%, 50%, 75% | 3 a 4 s cada | mesma ação, resultado visivelmente diferente em cada um |
| 100% | 4,5 a 5 s | o mais estranho, e a **resposta** à pergunta da abertura: primeiro na imagem, depois em até 4 palavras |

**A pergunta de abertura precisa ser respondida no final.** O último nível mostra um resultado que não deixa dúvida (a bola aparece do outro lado, a peça quebra, a torre cai) e o texto confirma logo depois: "Quando a bola atravessa?" → "Só a 100%!". Se a imagem termina no meio do caminho, mude a carga, o suporte ou a pergunta; texto não conserta desfecho ambíguo.

Sem despedida: do 100% volta direto ao 0%. Total sugerido: 15 a 26 s. **Cada nível precisa de um verbo próprio.** No exemplo: rebate, cospe, prende, quase deixa, atravessa. Dois níveis com o mesmo resultado: tire um ou mude a carga.

## Ritmo
Padrão `sem-fala`. Aceita `pouca-fala`: a pergunta no 0% e uma frase curta no fim, com voz baixa e só nos intervalos. Não há modo narrado: explicar mata a previsão.

Dentro da rodada: o objeto pousa (0,3 s), balança, a carga chega (1,1 s), o resultado aparece. Corte até 0,8 s depois que tudo parou: rodada parada é a única hora em que a pessoa passa o dedo. O corte entre rodadas é seco e o rótulo troca com um salto pequeno.

## Visual
- Estúdio claro e liso, um suporte, um objeto. Nada ao fundo.
- Câmera **parada e idêntica** em todas as rodadas.
- Uma cor viva por nível, no objeto e no número. O resto é neutro; a carga é de aço.
- Número enorme no alto, nome do parâmetro em cima dele e uma pílula por rodada embaixo.

**Traços obrigatórios:** câmera fixa; um só parâmetro; valor sempre visível; movimento que sai da simulação; última rodada mais estranha que as outras.

## Áudio
O som é metade do vídeo. Cada batida vem da simulação: `pedra` e `aco` no objeto duro, `ploft` nos moles, mais grave conforme amolece. Trilha própria, leve e quase sem grave: o grave é das batidas. Sem locução animada, sem efeito cômico.

## Erros que descaracterizam
- Mudar câmera, tamanho, carga ou altura da queda entre rodadas: deixa de ser teste.
- Mola desenhada à mão no lugar da simulação: o olho percebe na hora.
- Porcentagem de algo que não se vê.
- Terminar sem responder à pergunta, ou responder só por escrito.
- Níveis parecidos entre si.
- Texto explicando o que acabou de acontecer.
- Dizer que o resultado vale para o material real. É uma simulação: "50% mole" é escala do vídeo, não medida de laboratório.

## Como adaptar um roteiro qualquer
1. Ache o "quanto mais". Ele vira o rótulo, em até duas palavras.
2. Escolha um objeto com relação óbvia com o tema e uma carga que revele a diferença: bola, anel, barras, prensa.
3. Formule a pergunta que só o último nível responde e escreva a resposta antes de desenhar. Pergunte-se: no mudo, com o texto tapado, dá para saber a resposta?
4. Monte com 3 níveis e detalhe baixo, olhe os quadros e ajuste **a carga** até cada nível ter o seu verbo.
5. Só então complete os níveis, as cores e a duração do último.

| Roteiro | Rótulo | Objeto | Carga |
|---|---|---|---|
| "O ponto certo da gelatina" | GELATINA MOLE | `'pudim'` | bola de aço |
| "Tênis macio cansa menos?" | SOLA MACIA | `'cubo'` baixo | bola pesada que quica |
| "O slime que passa por tudo" | SLIME | `'bola'` | grade de `'barra'` |
| "Quanto peso aguenta" | PESO | mesma moleza | `massa` da bola muda por nível |
| "Paciência na segunda-feira" | PACIÊNCIA GASTA | `'estrela'` | prensa: `'caixa'` com `move` |

Para testar outra coisa que não a moleza, fixe `mole` em cada nível e mude só o campo do teste: `{ valor: 50, mole: 0.4, bolas: [{ pos: [0, 5, 0], r: 0.3, massa: 4 }] }`.

## Peças do kit
Assinaturas e exemplos em [kit.md](kit.md).
- **Vídeo inteiro:** `k.teste` cria rodadas, simulações, sons e rótulo.
- **Cenário:** `k.estudio` (prato, mesa com furo, coluna ou mesa) e `k.obstaculo` (bola, cilindro, caixa, barra, anel; fixos ou móveis).
- **Objeto:** `k.forma` (seis prontas), `k.refinar` para amolecer qualquer geometria, `k.corpo` e `k.simulacao` para montar à mão.
- **Avulsas:** `k.esfera`, `k.nivel`.
