# Mapa que muda

O planeta aparece no espaço, a câmera mergulha num lugar e o território se transforma enquanto um ano enorme corre no alto. A pessoa fica porque quer ver o próximo mapa.

## Quando usar
Tudo que muda no espaço com o tempo: divisão de estados, impérios, rios e desmatamento, rotas, migração, línguas, expansão de uma empresa ou de um produto, antes e depois de uma obra. Também compara lugares: "onde cabe esse país?".

Evite quando o assunto não tem lugar (use `infografico-animado`), quando cabe numa rua ou bairro (a foto não chega lá) e quando não há fonte para os limites. Em disputa atual de território, diga quem afirma o quê ou não faça.

## Estrutura
Sugestão: 15 a 50 s, com 3 a 7 datas. Roteiro maior leva mais datas.

| Bloco | Tempo | O que acontece |
|---|---|---|
| Mergulho | 0 a 2 s | globo girando → lugar aceso, com o ano de partida |
| Virada | 2 a 4 s | frase que desmente o mapa que a pessoa conhece |
| Datas | 3 a 5 s cada | câmera ajusta → ano corre e território muda juntos → nome novo |
| Última data | 4 a 6 s | a mudança mais estranha; fica parada para reler |

**Os 3 primeiros segundos:** o globo já se move no quadro zero e o território acende antes dos 2 s. A primeira frase faz uma promessa contra a memória ("o mapa que você decorou não tem nem quarenta anos"). Sem "você sabia", sem título de documentário.

**Para trás ou para a frente:** andar para trás surpreende mais, porque parte do que a pessoa conhece. Para a frente serve a crescimento (império, empresa). Escolha um sentido e não volte.

## Ritmo
- **Falas aceitas:** `narrado` (padrão) e `sem-fala` (ano, nomes e música contam tudo; use datas mais longas, de 2 a 3 s). `pouca-fala` não: a frase solta concorre com o ano.
- 2,4 a 3,0 palavras por segundo. Algo muda a cada 1,5 a 3 s.
- Uma mudança por vez. O território muda **em cima** da palavra que nomeia o lugar, e o ano corre junto: número e mapa nunca se contradizem na tela.
- Um plano contínuo. A câmera voa entre enquadramentos; corte só para trocar de continente.

## Visual
**Traços obrigatórios** (se faltar um, descaracteriza):
1. Terra de satélite, escurecida, com relevo visível em volta do território.
2. Ano enorme, inclinado, sempre no mesmo lugar, que corre de uma data para outra.
3. Território como placa acesa, com borda branca e cor cheia; o resto apagado.
4. Mergulho a partir do globo na abertura.
5. A mudança acontece na tela: junta, separa, troca de cor. Nunca um mapa pronto trocado por outro.

Uma cor por lugar, a mesma do começo ao fim: quando Tocantins vira Goiás, ele ganha a cor de Goiás. Até quatro cores fortes juntas. Bandeira só quando o país é o assunto; a de hoje não vale para uma data antiga em que era outra.

## Áudio
Voz grave e calma, de quem conta um segredo. Trilha `aventura` ou `tensa`, baixa. Efeitos: `whoosh` no voo e na corrida do ano, `impacto` quando dois territórios se juntam, `estalo` quando um some, `sino` na virada. Sem fala: uma batida por data.

## Exatidão
- Os mapas prontos (`motor.mapa`) têm **só as fronteiras de hoje**. Juntar pedaços atuais reproduz o passado apenas quando a divisão antiga era a soma deles: confira num mapa histórico oficial antes de desenhar.
- Se a linha antiga for outra, traga um GeoJSON com autor, ano e licença (`motor.geojson` e `k.transforma`). Nunca desenhe fronteira de memória.
- Pinte o vizinho de hoje num ano antigo só com aviso na tela ("contorno de hoje"), ou deixe-o apagado.
- Diga o que ficou de fora em `fontes.md`: territórios federais, regiões em disputa, ilhas.

## Como adaptar um roteiro qualquer
1. Tire do texto as datas e, para cada uma, **um** lugar que muda. Mais de sete datas: escolha as que mais surpreendem.
2. Ache a fonte de cada limite antes de escrever a cena. Sem fonte, a data sai.
3. Escreva cada data como "quando → o que era": "Em mil novecentos e setenta, X ainda era Y".
4. Monte `ETAPAS` com as palavras das datas e uma câmera (`k.enquadra`) por bloco; ligue tudo com `k.voo`.
5. Para cada mudança, decida: junta (`k.territorio` com vários códigos, `de` e `u`), separa (o contrário), escorrega (`k.transforma`), troca de dono (cor nova que se espalha) ou caminho (`k.rota`).
6. Tema de negócio: pontos viram `k.alfinete`, mercados viram território, entregas viram rota. O ano pode virar outro número que corre.
7. Confira sem som: dá para saber onde é, quando é e o que mudou?

## Erros que descaracterizam
- Mapa plano de livro escolar, de fundo claro e sem relevo.
- Ano pequeno, que troca de lugar ou pula sem correr.
- Tudo colorido ao mesmo tempo: ninguém sabe onde olhar.
- Ano novo com território antigo ainda na tela, ou o contrário. Até a mudança, deixe o número na data anterior.
- Fronteira inventada ou de hoje passada como antiga.
- Câmera parada por mais de 4 s, ou que gira sem motivo.
- Rótulo cobrindo o pedaço que está mudando.
- Repetir os estados do exemplo em outro tema.

## Peças do kit
Assinaturas e exemplos em [kit.md](kit.md).
- **Planeta e câmera:** `k.terra`, `k.enquadra`, `k.voo`, `k.entre`, `k.ponto`.
- **Território que muda:** `k.territorio` (junta, separa, espalha a cor), `k.transforma`, `k.fronteiras`, `k.bandeira`.
- **Lugares e caminhos:** `k.nome`, `k.pulso`, `k.alfinete`, `k.rota`.
- **Tempo:** `k.anoEm`, `k.ano`, `k.linhaDoTempo`.
