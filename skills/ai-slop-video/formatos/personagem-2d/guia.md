# Personagem 2D

Desenho com volume, contorno branco de adesivo e cenário em camadas. O personagem da pessoa apresenta, se mete no assunto e sofre as consequências. O mecanismo aparece grande, com objetos que também têm vida.

## Quando usar
"Por que X faz Y?", "como X acontece?", comida, natureza, corpo, química do dia a dia, mascote de marca, série com o mesmo personagem.

Evite em dado com muitos números (`infografico-animado`), em lista com notas (`ranking-em-faixas`) e em tema de luto ou crime. Quer textura e luz de cinema? `personagem-3d`.

## Estrutura
Em geral, 5 a 7 frases curtas.

| Bloco | Exemplo de tempo | O que acontece |
|---|---|---|
| Gancho | 0 a 3 s | o efeito já acontecendo com o personagem, a pergunta no título, o objeto enorme em cena |
| Entrada | 3 a 7 s | a câmera entra no objeto, ou o cenário muda: agora se vê por dentro |
| Causa | 7 a 16 s | uma coisa provoca a outra, à vista. Cada peça tem nome, cor e jeito |
| Virada | meio do vídeo | a crença que cai, em título curto |
| Volta | 4 a 6 s | o mesmo lugar do começo, com o que mudou |
| Fecho | 3 s | pergunta que dá vontade de responder; a última imagem emenda na primeira |

**Os 3 primeiros segundos:** personagem reagindo forte, objeto grande e pergunta. Nada de "oi".

## Ritmo
- **Falas aceitas:** `narrado` (padrão), `pouca-fala` e `sem-fala`. Em `sem-fala`, ligue `balbucio`.
- Uma ideia por frase, até umas 9 palavras, ligadas por "então", "por isso" ou "mas", nunca por "e depois".
- Alguma coisa muda na tela a cada frase; o personagem troca de pose a cada 1 a 1,5 s, na lista de `H.atua`.
- `k.camera` sempre andando devagar; aproxime de verdade só na palavra que importa. `treme` por no máximo 0,3 s.

## Visual
**Traços obrigatórios** (se faltar um, descaracteriza):
1. O personagem é o da ficha aprovada, criado por [personagem.md](../../referencias/personagem.md). Não existe personagem padrão.
2. Volume em tudo: `k.volume` com `borda` branca nos objetos principais. Forma chapada só em detalhe pequeno.
3. Um objeto-herói grande, com espessura, textura e marca de uso, entre o título e a legenda.
4. Cenário em camadas de `k.cenario`, com `frente` por último, e sombra de contato (`k.contato`) em tudo que apoia.
5. As peças do mecanismo com cor e forma próprias. Se ajudar, com cara: use uma ficha pequena, com `estilo: { adesivo: 7 }`.

**Cor:** a do personagem não se repete no fundo. Um cenário por ideia: dois ou três no vídeo, não um por frase.

| Faixa do quadro | Altura, em pixels |
|---|---|
| Título | 210 a 440 |
| Desenho | 440 a 1250 |
| Legenda | 1290 a 1490 |

Enquadramento: personagem de um lado, com 400 a 560 px de altura, objeto do outro; pés em `C.chao` (1240), acima da legenda. Em plano fechado, o rosto ocupa metade da largura.

## Áudio
Voz clara e curiosa. Trilha alegre, 100 a 120 bpm. Efeito em contato: `estalo` no corte, `pop` no que nasce, `bolhas`, `agua`, `acerto` na resposta.

## Erros que descaracterizam
- Personagem parado no canto, sorrindo, enquanto tudo acontece longe dele.
- Ícone no lugar do mecanismo: se a frase diz que rompe, algo rompe.
- Texto explicando o que o desenho não mostra.
- Mesma cara por mais de 2 s.
- Peça nova sem apresentação: na primeira vez, um rótulo com o nome.
- Repetir a abelha ou a colmeia do exemplo num vídeo que pediu outra coisa.

## Como adaptar um roteiro qualquer
1. Crie o personagem e aprove a folha dele antes de tudo.
2. Para cada frase, escreva: o que se vê acontecer, o que o personagem sente, onde a câmera está.
3. Desenhe o objeto-herói com uma função própria, de 8 a 20 formas, e mude o estado dele por parâmetro (inteiro, cortado, molhado).
4. Escolha os cenários e a cor deles.
5. Prenda tudo a marcos ou partes.
6. O desenho afirma: número de peças, tamanho relativo e ordem têm de bater com a fonte. Simplificou? `aviso: 'escala'` ou "ESQUEMA".

## Peças do kit
Assinaturas e exemplos em [kit.md](kit.md).
- **Palco:** `k.cenario`, `k.camera`, `k.contato`.
- **Personagem:** `k.personagem`, `H.atua`, `H.desenhar`, `H.mao`, `H.ponto`, `k.gesto`.
- **Objetos:** `k.volume`, `k.adesivo`, `k.tom`, `k.funde`.
- **Efeitos:** `k.estalo`, `k.brilho`, `k.gota`.
