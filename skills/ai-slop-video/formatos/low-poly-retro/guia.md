# Low-poly retrô

Diorama 3D com cara de console dos anos 90: um mascote de poucos polígonos apresenta e **reage** ao assunto.

## Quando usar
Curiosidades, humor leve, séries com personagem fixo, histórias curtas, temas para todas as idades. Funciona quando o assunto cabe em um objeto que possa ser aumentado, aberto ou transformado ao lado do mascote. Evite em tema grave (luto, doença séria, violência) e em detalhes microscópicos com muitas etapas: prefira o pixel explicativo.

## Estrutura
Sugestão: 20 a 60 s.

1. **Abertura (0 a 3 s):** mascote e objeto exagerado já em cena; o objeto surge, cai ou se abre no primeiro segundo.
2. **Demonstração:** o mascote aponta, o objeto se abre e a câmera chega perto.
3. **Complicação:** a situação sai do controle e o mascote percebe.
4. **Clímax físico:** estouro, queda, crescimento, transformação.
5. **Fecho:** resultado em volta dos dois, com uma frase-síntese e pose final.

## Ritmo
2,9 a 3,2 palavras por segundo. Gesto novo a cada frase; mudança de câmera a cada 1,5 a 3 s. Um único cenário durante todo o vídeo; corte seco entre ângulos.

## Visual
- 270×480 ampliado 4×, polígonos chapados, textura de 64×64, vértices presos à grade, sombra dura, névoa e dithering.
- Mascote original com até umas 500 faces, silhueta clara, um acessório e uma cor de assinatura. Ele fica de um lado; o objeto, do outro.
- Objeto-tema grande, sobre pedestal. Mostre o interior abrindo, girando ou removendo a frente.
- Céu em faixas, sol grande, ilha com vegetação. Mude hora do dia, bioma e adereços conforme o tema.
- Título centralizado, curto, com subtítulo em pílula. Legenda com a palavra do momento destacada.

## Áudio
Voz simpática e brincalhona, com surpresa de verdade no clímax. Trilha `alegre` ou `aventura`. Efeitos de desenho animado: mola, pop, queda, estouro.

## Erros que descaracterizam
- Mascote parado ou que não reage ao que acontece.
- 3D liso e realista, reflexo, textura em alta resolução.
- Imitar personagem conhecido de jogo ou filme.
- Mascote cortado pela borda. Só dois planos: conjunto (câmera a 9,8 ou mais, mascote inteiro) e detalhe (perto de 5, mascote todo fora). O kit mostra como.
- Vapor, fumaça ou faísca na frente de setas e marcas.
- Usar a galinha, a fogueira e a pipoca em outro tema.

## Peças do kit
Assinaturas, unidades e exemplos em [kit.md](kit.md). Qual usar:
- **Mundo:** `k.palco`, `k.ilha`, `k.pedestal` e `D.camera`.
- **Personagem:** `k.mascote` com opções para o tema, e `bicho.posar` para os gestos.
- **Objeto do tema:** geometrias de `D.G`, `D.textura`, `D.celulas`, `D.amassar`, `D.juntar`.
- **Efeitos por cima:** peças 2D de pixel, depois de `D.desenhar()`.

Medidas: chão em y = 0, mascote com cerca de 2,3 de altura, área útil de x = -1,8 a 1,8 no plano de conjunto.
