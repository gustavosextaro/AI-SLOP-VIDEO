# Personagem 3D

O personagem da pessoa, redondo e expressivo, apresenta o assunto ao lado do que está falando, ou é o próprio assunto. Ele reage a cada frase: aponta, desconfia, leva susto, põe a mão na cara. A graça e a atenção vêm do rosto dele, então o rosto nunca fica parado.

## Quando usar
Curiosidade, humor, bichos, mascote, listas absurdas, "você sabia" sem dizer "você sabia", série com o mesmo personagem.

Evite em dado com muitos números (`infografico-animado`), em mecanismo por dentro (`pixel-explicativo`) e em tema de luto, doença ou crime: careta em assunto sério afasta. Quer desenho em vez de 3D? `personagem-2d`. Cara de videogame antigo? `low-poly-retro`.

## Estrutura
Sugestão: 20 a 45 s. Funciona melhor com 3 a 5 blocos curtos de forma igual do que com um texto corrido.

| Bloco | Exemplo de tempo | O que acontece |
|---|---|---|
| Gancho | 0 a 2 s | personagem e assunto já em cena, algo caindo ou batendo, e a frase mais estranha do vídeo |
| Blocos | 5 a 9 s cada | afirmação, prova que se vê, reação. Cada bloco muda de lugar e de cor |
| Virada | no último bloco | o mais estranho de todos, com a luz ou o tamanho mudando |
| Fecho | 3 a 4 s | a consequência cai em cima do personagem; a última imagem emenda na primeira |

**Os 3 primeiros segundos:** rosto grande, olho aberto e um acontecimento no primeiro quadro. Nada de "oi" nem de título sozinho.

## Ritmo
- **Falas aceitas:** `narrado` (padrão), `pouca-fala` e `sem-fala`. Em `sem-fala`, ligue `balbucio` para ele "falar" sem voz gravada.
- Uma ideia por frase, até umas 9 palavras. Afirmação, pausa, reação: a pausa é a piada.
- Troca de gesto ou de cara a cada 0,8 a 1,5 s, numa lista de `H.atua`. Corte de câmera a cada 1,5 a 3 s, dentro do mesmo cenário.
- O gesto chega um pouco antes da palavra; a reação vem depois dela.

## Visual
**Traços obrigatórios** (se faltar um, descaracteriza):
1. O personagem é o da ficha aprovada, criado por [personagem.md](../../referencias/personagem.md). Não existe personagem padrão.
2. Tudo redondo e do mesmo mundo: bicho, objeto e cenário nascem de `D.G.organico`. Caixa reta só se ela for a piada.
3. Rosto vivo o tempo todo: olhar que aponta para o assunto, piscada, sobrancelha e boca com a fala.
4. Cenário de duas cores fortes, diferente a cada bloco, com chão que some no fundo e 2 ou 3 formas desfocadas atrás. A cor do fundo contrasta com a do personagem.
5. Contraluz e sombra de contato: ninguém flutua.

Enquadramento: personagem de um lado, assunto do outro e um pouco à frente, os dois entre o título e a legenda. Em plano com título, afaste a câmera ou desça o alvo (`sy` perto de 0.55) para a cabeça não encostar no texto.

## Áudio
Voz próxima, de quem conta fofoca, sem tom de locutor. Trilha com pulso (110 a 120 bpm) e efeito seco no que cai, brota ou gruda: `impacto`, `pop`, `mola`, `bolhas`. Um segundo mais quieto antes da frase forte.

## Erros que descaracterizam
- Personagem de braço caído, olhando para a câmera enquanto a coisa acontece ao lado.
- A mesma cara por mais de 2 s, ou sorriso em toda frase.
- Esferas e cilindros encostados, com emenda aparecendo: use uma peça orgânica só.
- Rosto coberto por mão, título ou objeto na hora da reação.
- Repetir o polvo do exemplo num vídeo que pediu outra coisa.
- Piada que é sobre um grupo de pessoas. O absurdo fica no fato.

## Como adaptar um roteiro qualquer
1. Crie o personagem e aprove a folha dele antes de tudo.
2. Para cada frase, escreva três colunas: o que ele diz, **o que aparece**, como ele reage.
3. Dê um lugar e duas cores a cada bloco (`D.lugar`).
4. Modele cada objeto uma vez, com 6 a 12 peças. Comece pela silhueta: tem que ser reconhecido na folha, sem ler.
5. Prenda gestos e caras a marcos ou partes, na lista de `H.atua`.
6. Bicho é fato: número de patas, onde fica a boca, tamanho de um perto do outro. Anote em `fontes.md`; o que vale só para algumas espécies leva `aviso`.

## Peças do kit
Assinaturas e exemplos em [kit.md](kit.md).
- **Mundo:** `k.estudio`, `D.lugar`, `D.quadro`.
- **Personagem:** `k.personagem`, `H.atua`, `H.desenhar`, `H.mao`, `H.ponto`, `H.peca`, `H.mostrar`, `k.gesto`.
- **Rosto em figurante:** `k.olho`, `k.boca`, `k.encosta`.
