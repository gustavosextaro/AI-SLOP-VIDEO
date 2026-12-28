# Ranking em faixas

Uma juíza de cara entediada coloca cada item numa tabela de S a F. Cada item ganha uma piada desenhada, um argumento e um veredito. A graça está em discordar.

## Quando usar
Listas de coisas comparáveis em que todo mundo tem opinião: ferramentas, hábitos, comidas, profissões, desculpas, erros, produtos. Serve para vender quando o produto entra como **um** dos itens, com motivo honesto.

Evite em tema sensível (doença, tragédia, corpo, religião, pessoas reais), em opções que não se comparam e em assunto de uma resposta só. Se a pessoa quer entender um processo, use `infografico-animado` ou `pixel-explicativo`.

## Estrutura
De 25 a 60 s, com 4 a 8 itens. Passe disso, até 75 s, só se a pessoa pedir; então aumente `limite` em `projeto.json`.

| Bloco | Tempo | O que acontece |
|---|---|---|
| Tema | 0 a 2 s | nome do tema gigante, tabela vazia, juíza em cena |
| Item | 3 a 8 s cada | nome colorido → piada → argumento → "Faixa X!" |
| Veredito | 0,8 a 1,5 s cada | corte para a tabela: cartão bate, linha acende, carimbo, reação |
| Último item | 5 a 9 s | o melhor ou o mais polêmico; tabela cheia, reação maior |

**Os 3 primeiros segundos:** a frase "Ranking de [tema]" já no quadro zero, com a tabela visível, algo se mexendo e o primeiro item antes dos 2 s. Sem apresentação, sem explicar as faixas.

**Ordem:** comece por um item fácil e ruim, alterne altos e baixos ou suba até o S. Nunca duas notas iguais seguidas sem motivo.

## Ritmo
- **Falas aceitas:** `narrado` (padrão) e `pouca-fala` (a juíza só diz o tema e a sentença final; piadas e notas ficam no desenho). `sem-fala` não: sem argumento falado, o ranking perde a graça.
- 3,2 a 3,9 palavras por segundo. Mudança visual a cada 0,8 a 1,8 s.
- Só `corte` seco. A piada muda ou se resolve em cima da palavra-chave.
- O corte para a tabela vem 0,3 s antes da palavra "Faixa"; o cartão bate junto com ela.

## Visual
**Traços obrigatórios** (se faltar um, descaracteriza):
1. Tabela de S a F com letras coloridas, que **guarda** todos os itens já julgados.
2. Cartum de contorno preto com traço que ferve, cor lisa e fundo simples, diferente por item.
3. Apresentadora própria em todos os vereditos, com uma reação diferente em cada um.
4. Uma cena de piada por item, com personagem ou objeto em ação.
5. Nome do item em letra gorda colorida.

**Legenda limpa:** na abertura e em todo veredito a juíza fica atrás da `k.bancada`, e a legenda cai sobre o balcão liso. Nas piadas, deixe corpos e textos acima de 1300. A fonte (`aviso`) vai no balcão, nunca sobre a tabela.

A juíza é uma capivara de camisa listrada e apito. Se a pessoa tiver mascote próprio, desenhe-o com as mesmas peças e troque em todas as cenas. Olhos meio fechados são a cara padrão dela; guarde `estrela` e `riso` para a nota S.

## Áudio
Voz seca e rápida, de quem já decidiu; a piada é dita a sério. Trilha `alegre`, baixa. Efeitos: `whoosh` no corte para a tabela, `impacto` no cartão, `pop` no nome do item, um som próprio na piada (`estalo`, `mola`, `erro`), `acerto` só na nota máxima.

## Como adaptar um roteiro qualquer
1. Tire do texto os itens comparáveis e **um critério** único (segurança, preço, sabor). Diga ou mostre o critério.
2. Para cada item escreva: nome, um exagero visual que qualquer um reconheça e **um motivo** verdadeiro. Corte o resto.
3. Feche cada item com "Faixa X!". Essa palavra vira o marco (`f1: 'Faixa'`, `f2: 'Faixa#2'`).
4. Pergunte "o que aparece se eu tirar o som?". A piada precisa ser entendida sem a legenda.
5. Desenhe o objeto do item uma vez, numa função: ele serve na piada e no cartão da tabela.
6. Nota é opinião; o motivo não. Anote a fonte do motivo em `fontes.md`. Em saúde, dinheiro e segurança, ponha a fonte no `aviso`.
7. Com 7 ou 8 itens, dê aos do meio só 3 s.

## Erros que descaracterizam
- Mover ícone para a faixa sem piada nem motivo.
- Legenda ou fonte em cima da juíza ou de uma faixa da tabela.
- Tabela que some, zera ou muda de ordem.
- Mostrar a nota antes do argumento.
- Usar personagem, marca ou imagem de terceiros nos cartões.
- Traço limpo de ícone, sem contorno; texto explicando a piada.
- Zombar de grupo de pessoas: a piada é sobre o item.
- Repetir as cenas de senha do exemplo em outro tema.

## Peças do kit
Assinaturas e exemplos em [kit.md](kit.md).
- **Julgar:** `k.tabela` (com a lista única de itens), `k.carimbo`, `k.cartao`.
- **Elenco:** `k.apresentadora` com `k.bancada`, `k.gente`, e `k.olhos` + `k.boca` + `k.membro` em qualquer objeto.
- **Desenhar o tema:** `k.forma`, `k.bola`, `k.caixa`, `k.risco`.
- **Cena:** `k.cenario`, `k.camera`, `k.balao`, `k.chamas`.
- **Batida:** `k.linhasDeImpacto`, `k.poeira`, `k.estrela`, `k.escrita`.
