# Comparação de escala

Do pequeno e familiar ao gigantesco num só afastamento de câmera. Tudo está no mesmo chão, na mesma unidade e na proporção certa; o que ficou para trás vira régua.

## Quando usar
Alturas, tamanhos, distâncias, diâmetros, velocidades, dinheiro, tempo, população: qualquer lista de 5 a 9 itens com **uma medida comum e fonte**. Funciona melhor quando o maior tem pelo menos 100 vezes o menor.

Não use quando os itens não compartilham medida, quando a diferença é pequena (menos de 3 vezes entre o primeiro e o último: prefira gráfico) ou quando a graça está na explicação e não no tamanho.

## Os três primeiros segundos
- Quadro 1: o item menor já grande na tela, com nome e medida. Sem abertura nem lista do que vem.
- Pergunta embaixo que promete o extremo: "Quantas capivaras até o espaço?".
- Antes de 3 s a câmera arranca e o segundo item entra pela direita, enorme.

## Estrutura
| Bloco | Parte do vídeo | O que acontece |
|---|---|---|
| Unidade | 0 a 10% | item familiar, simpático, que vira régua |
| Subida | 10 a 75% | um item a cada 2 a 2,5 s: viagem, chegada, nome, contagem |
| Extremo | 75 a 92% | o maior salto; o começo some; "A CAPIVARA ESTÁ AQUI" muda a perspectiva; frase final |
| Mergulho | 1,5 s | a câmera volta tudo de uma vez e termina onde começou: emenda |

Ordene de modo que os saltos cresçam ou se alternem (9×, 7×, 10×, 2×, 3×, 11×). Um salto de 2× depois de um grande dá fôlego. Duração sugerida: 18 a 30 s.

## Ritmo
Padrão `sem-fala`. Aceita `pouca-fala`, com a pergunta e a frase final ditas. Não há modo narrado: locução contínua obriga a parar em cada item e mata o embalo. Nenhum corte: o motor é a câmera, que nunca fica totalmente parada.

## Visual
- Cartum de contorno escuro, volume em duas faixas (sombra e luz) e cor cheia. Cada item com 8 peças ou mais, reconhecível sem o nome.
- Linha de base única. Item em foco à direita do centro, pilha à esquerda, anteriores encolhendo entre os dois.
- Cada item traz outra cor de céu e chão. Nuvens e manchas do chão encolhem junto: é o que faz sentir o zoom.
- No alto, nome branco e medida amarela, enormes. No chão, a contagem na unidade da pilha. Marcas redondas na borda direita.

**Traços obrigatórios:** proporção correta; mesma unidade; item anterior sempre visível na chegada; nome e medida gigantes; câmera contínua; volta de perspectiva no final.

## Áudio
Trilha `aventura`. `whoosh` a cada viagem, `pop` que sobe uma nota a cada chegada, `sino` no extremo, `queda` e `impacto` no mergulho. Voz, se houver, animada e curta.

## Erros que descaracterizam
- Número sem fonte ou medida trocada: altura de um com largura de outro, altitude com altura sem avisar. O `sub` existe para dizer o que foi medido.
- Desenho com topo ou base fora da folha: a proporção deixa de ser verdadeira.
- Zoom sem referência: o item anterior sumiu antes de o novo parar.
- Um item por tela, com corte: vira apresentação de slides.
- Desenho genérico (retângulo com nome). Se o item tem forma, desenhe a forma.
- Item muito comprido saindo do quadro (bicho deitado, navio, trem). Use `ocupa: 'cabe'` no item.
- Largura inventada em objeto muito largo (vulcão baixo, continente): troque o item ou use `aviso: { texto: 'LARGURA FORA DE ESCALA' }` na cena. Ele cai entre a linha de apoio e o item, sem cobrir a medida.

## Como adaptar um roteiro qualquer
1. Ache a medida que aparece no roteiro. Se houver várias, fique com uma só.
2. Escolha a unidade da pilha: algo pequeno, conhecido e engraçado de empilhar. Dinheiro pode usar uma moeda; tempo, um dia.
3. Liste de 5 a 9 itens do menor ao maior e anote a fonte de cada um em `fontes.md` antes de desenhar.
4. Divida o maior pela unidade: esse é o número da frase final. Confira a conta.
5. Escreva `sub` para cada item dizendo o que foi medido.
6. Desenhe os itens na folha de 1000. Use os prontos onde couber e capriche nos dois ou três que são a cara do tema.

| Roteiro | Unidade | Itens | Desenho |
|---|---|---|---|
| "Os planetas são enormes" | Lua | Terra, Netuno, Saturno, Júpiter, Sol | `k.planeta` |
| "Quanto custa X" | nota de R$ 100 | salário, carro, casa, jogador | `k.barra` e peças próprias |
| "Quanto tempo vive" | 1 ano | cachorro, pessoa, tartaruga, árvore | peças próprias |

Para dinheiro e tempo use `un: 'anos'` ou `texto` em cada item, e `regua: { formato }`.

## Peças do kit
Assinaturas e exemplos em [kit.md](kit.md).
- **Vídeo inteiro:** `k.escalada` cuida de câmera, proporção, cenário, pilha e textos.
- **Itens:** `k.peca` para desenhar; `k.pessoa`, `k.predio`, `k.montanha`, `k.planeta`, `k.barra` prontos.
- **Virada final:** `k.aqui`.
- **Avulsas:** `k.cenario`, `k.chao`, `k.regua`, `k.pilha`, `k.ficha`, `k.contagem`.
