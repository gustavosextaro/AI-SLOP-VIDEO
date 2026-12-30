# Criar um formato

Um formato é uma pasta em `~/.ai-slop-video/formatos/`, fora da skill, para não ser apagado quando ela é atualizada. O motor o descobre sozinho: **não edite nada dentro da pasta da skill**. A variável `AI_SLOP_VIDEO` troca `~/.ai-slop-video` por outro lugar.

```
~/.ai-slop-video/formatos/<nome>/
  formato.json       titulo, resumo, bomPara, superficie, falas, ritmo
  formato.js         estilo: tipografia, título, rótulo, aviso, legenda, capa e peças de desenho
  modelo.js          cena.js inicial, que funciona com qualquer roteiro e em todos os modos de fala do formato
  guia.md            quando usar, estrutura, ritmo, visual, áudio, erros, peças do kit
  kit.md             cada peça própria: assinatura, unidades e exemplo curto (conferido contra o código)
  exemplo/           cena.js, roteiro.txt e capa.png no acabamento esperado; projeto.json se a fala não for a padrão
  exemplo-<x>/       opcional: outra variante, validada do mesmo jeito
```

## Passo a passo

1. `novo-formato.js NOME --superficie 2d|3d|pixel --fala MODOS` copia o esqueleto, que já funciona. Para partir de um formato pronto, `novo-formato.js NOME --copiar low-poly-retro`.
2. Escreva `formato.json` e `guia.md` com as informações da lista mais abaixo.
3. Faça `formato.js`: peças reutilizáveis e camada editorial. Nada de assunto do exemplo aqui dentro.
4. Faça `modelo.js` e o exemplo completo.
5. Documente cada peça em `kit.md`.
6. `validar-formato.js NOME` até passar. Depois, um vídeo de teste na pasta de trabalho da pessoa, com `novo.js`, `teste-audio.js`, `video.js` e `conferir.js`, olhando os quadros. Copie a capa para `exemplo/capa.png` (270 × 480).

## Superfícies

| Superfície | Esqueleto | Para | Peças em |
|---|---|---|---|
| `motor.criarTela2d()` | `2d` | infográfico, ranking, escala, mapa, simulação, fotos e clipes | [desenho-2d.md](desenho-2d.md), [mapas.md](mapas.md), [simulacao.md](simulacao.md) |
| tela 2D + `motor.criar3dLiso(S)` | `3d` | boneco, objetos lisos, teste de material | [desenho-3d-liso.md](desenho-3d-liso.md) |
| `motor.criarPixel()` | `pixel` | pixel art | [desenho-pixel.md](desenho-pixel.md) |
| pixel + `motor.criar3d(S)` | `pixel` | 3D retrô de poucos polígonos | [desenho-3d.md](desenho-3d.md) |

O 3D liso é calculado no processador, sem navegador nem placa de vídeo: a mesma cena sai igual em qualquer computador e não há mais nada para instalar. Custa perto de 0,6 a 0,9 s por quadro. Até umas 500 mil faces funciona; malha repetida deve usar a mesma geometria.

Precisa de outra superfície? Devolva um objeto com `{ tipo, W, H, escala, comeca(), guardar(), transicao(tipo, u, cor), bytes() }`, onde `bytes()` é RGBA de W × H na proporção 9:16. Para que a conferência veja o texto da cena, chame `superficie.anotar(x0, y0, x1, y1, texto, decorativo)` quando ela existir.

## Modos de fala
`falas` em `formato.json` é uma lista; o primeiro é o padrão. O mesmo `modelo.js` precisa funcionar em todos:

- `narrado`: o tempo vem da voz. `tempo.partes` só serve de rascunho, esticado sobre a narração.
- `pouca-fala` e `sem-fala`: `tempo: { duracao, partes }` é obrigatório e `falas` posiciona cada linha do roteiro.

`motor.fala` diz o modo atual. Os modelos dos esqueletos usam as falas `pergunta` e `conclusao`, que `novo.js` já escreve no roteiro. Veja [cenas.md](cenas.md).

## O que `formato.js` devolve
`module.exports = motor => ({ ... })` (pode ser `async`):

| Campo | Papel |
|---|---|
| `superficie` | uma das superfícies acima |
| `kit` | tudo que a cena pode usar: `{ ...S, S, ...motor.util, suasPecas }` |
| `titulo(o, t)`, `rotulo(o, t)`, `aviso(o, t)` | desenham a camada editorial; `o.a` e `o.b` são início e fim em segundos |
| `legenda(cue, t)` | `cue.palavras` = linhas de `{ texto, start, end, quente }` |
| `capa(linhas, opcoes)` | título da capa sobre o quadro escolhido |
| `medir(texto)`, `larguraLegenda` | na unidade da superfície; o motor quebra as linhas |
| `entrada`, `corTransicao`, `trilha`, `sons` | padrões; `sons` acrescenta efeitos próprios |
| `preparar()` | opcional, assíncrono: carregar imagens e fontes |

Na tela 2D, `motor.editorial2d(S, opcoes)` entrega toda a camada editorial pronta; troque cores, fontes e estilo, ou só a peça que quiser. `motor.registrar(tipo, x0, y0, x1, y1, texto)` é **obrigatório** em título, rótulo, aviso e legenda feitos à mão, e em `'personagem'` quando houver mascote: é assim que a conferência acha texto fora da zona e personagem cortado. `motor.criarPersonagem2d` já se registra sozinho; `motor.criarPersonagem3d`, não. Todas as funções de `motor` estão em [desenho-comum.md](desenho-comum.md).

**Formato com personagem da pessoa:** não desenhe um boneco fixo. Ponha no kit uma peça que recebe a ficha dela e chama `motor.criarPersonagem2d(S, ficha)` ou `motor.criarPersonagem3d(D, ficha)`, como fazem `personagem-2d` e `personagem-3d`. Em `modelo.js`, use uma ficha simples só para a cena rodar. A ficha está em [personagem.md](personagem.md).

## `kit.md`
Um título ``### `k.peca(a, b = 1)` `` por função, com o que faz, a unidade de cada parâmetro, as opções entre crases e um exemplo em bloco `js`.

- `→` no título diz que ela devolve algo; sem a seta, o exemplo precisa mudar a imagem.
- Um bloco `js preparo` no alto cria o que os exemplos usam (`D`, `no`, `bicho`, `H`, `M`). `js sem-teste` não é executado.
- Constantes também são citadas: `k.COR`.

`validar-formato.js` compara nomes, parâmetros, valores padrão e opções com o código e executa cada exemplo. Mudou a peça, mudou o `kit.md`.

## Informações necessárias para um formato novo
1. Nome neutro, sem marca, e uma frase que o descreva.
2. Quando usar e quando não usar.
3. Estrutura em blocos em proporção do vídeo (nunca segundos impostos), e o tipo de gancho.
4. Ritmo e modo de fala: palavras por segundo ou frases por vídeo, tempo entre mudanças, cortes ou plano contínuo.
5. Visual: cenário, personagem, câmera, paleta, tipografia, texto na tela, textura. De 3 a 5 traços que, se faltarem, descaracterizam.
6. Áudio: tom da voz, trilha, efeitos e o que os dispara.
7. Referências observadas (links e o que se aprende em cada uma) e o que não pode ser copiado.
8. Recursos externos: fotos, clipes, dados, imagem por IA? Quem fornece e com que licença.
9. Tema do exemplo.

## Regras
- Estilo inspira, obra não se copia: nada de personagem, logotipo, música ou cenário de terceiros. Crédito de inspiração fica fora do vídeo.
- Fonte, dado ou ícone só com licença livre, dentro de `formatos/<nome>/`, com o arquivo da licença ao lado e origem anotada em `formatos/<nome>/CREDITOS.md`.
- O exemplo usa tema diferente dos outros formatos, passa em `conferir.js` e tem a revisão de exatidão feita.

## Para quem mantém a skill
Formatos que acompanham a skill são criados com `--na-skill` e ganham um `README.md` curto. Depois, junte os créditos ao `CREDITOS.md` geral e rode `validar-formato.js --lista` (refaz a tabela de `formatos/README.md`) e `validar-formato.js --todos`.
