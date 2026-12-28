# Infográfico animado

Ilustração vetorial chapada e saturada. Cada frase vira **uma** imagem que age no instante em que é dita: um objeto com rosto, um número gigante, um recipiente que enche, uma comparação que cresce.

## Quando usar
Ideia abstrata que fica clara com objeto e quantidade: ciência, dinheiro, consumo, produto, processo, dado curioso, "quanto custa", "quanto dura". Funciona para conteúdo e para anúncio.

Evite em emoção íntima, depoimento, notícia com pessoas reais e prova física de produto (mostre o produto). Para mergulhar num mecanismo passo a passo, `pixel-explicativo` rende mais. Para opinião com notas, `ranking-em-faixas`.

## Estrutura
Sugestão: 20 a 60 s, com 5 a 12 telas. Uma ideia por tela; roteiro maior, mais telas.

| Bloco | Tempo | O que acontece |
|---|---|---|
| Gancho | 0 a 3 s | veja abaixo |
| Tamanho do problema | 3 a 8 s | o número vira objetos contáveis ("7 galões") |
| Comparação ou causa | 20 a 40% | dois valores na mesma régua, ou o mecanismo em ação |
| Virada | 60 a 75% | a cor do fundo muda por completo e algo quebra a tendência |
| Resultado | 75 a 90% | o número muda na tela, com o objeto reagindo |
| Fecho | últimos 2 a 3 s | a conclusão em uma imagem alegre ou irônica |

**Os 3 primeiros segundos:** cena ilustrada completa, já em movimento no quadro zero, com um personagem-objeto e uma acusação, pergunta ou número. O número gigante entra na palavra que o diz, no máximo aos 2,5 s. Nada de logotipo, saudação ou título parado.

## Ritmo
- **Falas aceitas:** `narrado` (padrão), `pouca-fala` e `sem-fala`.
- 2,8 a 3,4 palavras por segundo. Algo entra, enche, cai ou reage a cada 0,8 a 2,5 s. Troca de cena a cada 1,5 a 4 s, quase sempre com troca de cor do fundo.
- Entrada `varredura` entre assuntos; `corte` entre telas do mesmo assunto; `clarao` só em estouro.
- O objeto aparece de 0,1 a 0,3 s antes da palavra e termina o movimento em cima dela.
- `pouca-fala`: gancho e fecho falados, o meio com título e número. `sem-fala`: cada tela precisa de título; segure de 2 a 3 s.

## Visual
**Traços obrigatórios** (se faltar um, descaracteriza):
1. Fundo em degradê saturado, com uma cor diferente por assunto.
2. Formas chapadas com volume em três tons, feitas com `k.solido`. Sem contorno preto, sem foto, sem textura.
3. Um objeto-herói grande por tela, que faz alguma coisa. De preferência um deles com rosto.
4. Tarja inclinada com texto pesado, de até uns 18 caracteres.
5. Número enorme sincronizado com a fala.

Câmera sempre com um avanço leve (`k.camera`). Chão ou prateleira para o que tem peso. Paleta: fundo de um tema de `k.TEMAS`, objeto em cor que contraste, amarelo para o que importa. O primeiro quadro merece um cenário de verdade (cômodo, rua, mesa); os outros vivem bem só com `k.fundo`.

## Áudio
Voz animada e segura, com leve ironia; frases curtas. Trilha `curiosa` ou `alegre`; `tensa` se o tema for perda ou risco. Efeitos: `impacto` no número, `pop` ou `bolhas` no que surge ou enche, `queda` no que despenca, `acerto` no fecho. Um por acontecimento.

## Como adaptar um roteiro qualquer
1. Marque em cada frase **o substantivo que dá para desenhar** e **o verbo que dá para animar**. "O gasto despenca": recipiente + nível caindo.
2. Frase sem objeto? Troque por medida concreta (galões, dias, campos de futebol), com a conta feita e a fonte anotada.
3. Escolha o personagem: o objeto que causa ou sofre o problema ganha `k.rosto` e braços.
4. Dê uma cor de fundo a cada bloco: problema, comparação, virada, resultado.
5. Ligue cada ação a um marco. Se duas ideias caem na mesma frase, são duas telas.
6. Quantidade desenhada = quantidade dita. Conte os objetos. Comparações usam a mesma escala, a partir de zero.
7. Números com fonte em `fontes.md`; o que for estimativa leva `aviso` com a origem.

## Erros que descaracterizam
- Virar apresentação de slides: lista de tópicos, cartões brancos, texto repetindo a fala inteira.
- Ícones genéricos parados, ou decoração que não tem relação com a frase.
- Fundo branco, bege ou da mesma cor do começo ao fim.
- Objeto chapado de um tom só, ou flutuando sem sombra nem chão.
- Duas ideias na mesma tela; número pequeno; título longo.
- Repetir o chuveiro, a gota e os galões do exemplo em outro tema.

## Peças do kit
Assinaturas e exemplos em [kit.md](kit.md).
- **Objeto do tema:** `k.solido` com uma forma sua ou de `k.FORMA`; detalhes em `dentro`.
- **Vida:** `k.rosto`, `k.membro`, `k.pessoa`.
- **Quantidade:** `k.numero`, `k.recipiente`, `k.grade`, `k.barras`, `k.curva`, `k.rosca`, `k.moeda`.
- **Tempo:** `k.relogio`, `k.calendario`.
- **Explicar:** `k.lente`, `k.seta`, `k.faixa`, rótulos.
- **Clima:** `k.fundo`, `k.palco`, `k.camera`, `k.gotas`, `k.explosao`, `k.confete`.
