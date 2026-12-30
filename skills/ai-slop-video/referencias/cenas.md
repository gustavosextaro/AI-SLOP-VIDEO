# Escrever as cenas (`cena.js`)

`cena.js` é uma função que recebe o kit do formato e devolve a descrição do vídeo:

```js
module.exports = (k, motor) => {
  // aqui fora: o que é desenhado ou calculado uma vez só (cenário, objetos 3D, mapas)
  return {
    marcos: { agua: 'água', casca2: 'casca#2', fimFrase: 'espuma:fim' },
    destaques: ['água', 'casca'],                 // coloridas na legenda
    capa: { em: 'agua', linhas: ['POR QUE A PIPOCA', 'ESTOURA?'] },
    trilha: 'curiosa',                            // opcional; o formato tem a sua
    cenas: [
      {
        id: 'corte',
        de: 'agua-0.1',
        entra: 'varredura',
        titulos: [
          { texto: 'POR DENTRO' },
          { texto: 'VAI ROMPER', de: 'casca2' },  // o anterior sai sozinho
        ],
        aviso: 'escala',
        rotulos: [{ texto: 'ÁGUA', de: 'agua', ate: 'agua+1.5', x: 190, y: 322, alvo: [150, 220] }],
        efeitos: [{ som: 'pop', em: 'agua' }],
        desenhar(c, k) {
          // desenha o quadro do instante c.t
        },
      },
    ],
  };
};
```

## Onde está cada função de desenho

| Preciso de | Leia |
|---|---|
| peças do formato (cenário, mascote, medidor) | `kit.md` do formato |
| tempo (`c.`), matemática, fotos, clipes | [desenho-comum.md](desenho-comum.md) |
| pixel art 270 × 480 | [desenho-pixel.md](desenho-pixel.md) |
| 3D de poucos polígonos | [desenho-3d.md](desenho-3d.md) |
| formas, texto e máscaras em 1080 × 1920 | [desenho-2d.md](desenho-2d.md) |
| 3D de superfícies lisas | [desenho-3d-liso.md](desenho-3d-liso.md) |
| personagem: ficha, gestos e caras | [personagem.md](personagem.md) |
| mapas | [mapas.md](mapas.md) |
| bolinhas, física, contador | [simulacao.md](simulacao.md) |

O `kit.md` diz quais delas valem no formato. Essas páginas são conferidas contra o código: não é preciso abrir `motor/` nem `formato.js`.

## Tempo no modo `narrado`: marcos
Marco = nome para uma palavra ou frase falada. `'casca#2'` é a segunda vez; `:fim` usa o final da palavra. A comparação ignora acento, caixa e pontuação, mas exige a palavra inteira. Marco inexistente para tudo e sugere parecidas. A imagem já se adianta 80 ms à palavra. Se a voz mudar, tudo se reposiciona sozinho.

Onde se pede tempo (`de`, `ate`, `em`): `'agua'`, `'agua+0.4'`, `'agua-0.2'`, `'inicio'`, `'fim'`. Porcentagem (`'40%'`) só em rascunho.

## Tempo nos modos `pouca-fala` e `sem-fala`: partes
A cena manda. Os números das partes são **pesos**, não segundos: mude `duracao` e tudo se reposiciona.

```js
tempo: { duracao: 24, partes: { abertura: 1, nivel0: 2, nivel50: 2, fecho: 1.5 } },
falas: { pergunta: 'abertura+0.3', conclusao: 'fecho+0.2' },
```

- `'nivel50'` é o começo da parte, `'nivel50:fim'` o final e `'nivel50:40%'` um ponto dentro dela. Aceitam `+0.3` e `-0.3`. Partes de mesmo nome não podem se repetir; para uma lista gerada por código, use `[['nivel0', 2], ...]`.
- `falas` diz quando entra cada linha de `roteiro.txt` (`pergunta: texto`). Em `pouca-fala` ela é dita e legendada. Em `sem-fala` ela só aparece na tela, pelo tempo de leitura; para fixar o final, `{ em: 'abertura', ate: 'nivel0' }`.
- Uma fala também pode esperar por um evento de simulação: `conclusao: 'bolas.estouro+0.5'`.
- Fala que não cabe, ou que bate na seguinte, para o vídeo com uma mensagem.
- `marcos` também funciona em cima das falas.

## Cenas, títulos, rótulos e avisos
A cena vai de `de` até a próxima; a primeira começa em 0. `entra`: `corte`, `varredura`, `reticula`, `clarao`, `iris`. Use `corte` entre cenas do mesmo cenário e `clarao` em estouros.

- **`titulo`** (um) ou **`titulos`** (vários na mesma cena): `{ texto, sub, cor, de, ate }`. Sem `de`/`ate`, dura a cena; quando outro entra, o anterior sai.
- **`rotulos`**: `{ texto, x, y, alvo, cor, de, ate }`. `alvo` é o ponto apontado, `[x, y]` ou uma função `(c, k) => [x, y]` para algo que se move; `null` esconde. Duram ao menos 0,9 s.
- **`aviso: 'escala'`** escreve ESQUEMA FORA DE ESCALA num lugar que o formato deixa livre de título, contador, tabela e legenda. Outro texto ou intervalo: `{ texto: 'IMAGEM ILUSTRATIVA', de, ate }`. Não precisa dizer onde; se a sua cena ocupar justamente aquele lugar, `y` muda a altura (em pixels da superfície). Use sempre que o desenho puder ser lido como proporção real.
- **Texto escrito pela cena** (número, placa): a conferência enxerga e acusa se sair da zona segura ou cobrir legenda, título, rótulo ou outro texto. Se for só cenário, envolva com `k.decorativo(() => ...)`. Texto dentro de `k.tela`, de sprite ou de textura 3D não é visto: confira no olho.

**Regra de ouro:** o quadro depende só de `c.t`. Nada de `Math.random()`, `Date` ou variável acumulada entre quadros: o render é dividido em processos que começam no meio do vídeo. Para acaso repetível, `k.hash(i)`. Se um passo depende do anterior, use [simulação](simulacao.md).

`desenhar` pode ser `async`, para clipes de vídeo da pessoa.

## Som
Efeitos: `whoosh pop tique sino estalo impacto explosao subida tremor bolhas chiado agua mola queda passo erro acerto alerta escrita silaba`. Opções: `f` (tom em Hz), `dur` ou `ate`, `g` (volume, 1 = normal). Trilhas: `curiosa aventura alegre calma tensa nenhuma`, ou `{ bpm, prog, timbre }`. Tudo é criado por código. Com narração, fica bem abaixo da voz; com pouca fala, um pouco abaixo; sem fala, ocupa o volume todo. Um efeito por acontecimento visível; não encha todos os segundos.

**Personagem que "fala" sem voz gravada:** `balbucio: true` (ou `{ tom: 175, g: 1 }`, em Hz e volume) na descrição do vídeo toca uma sílaba inventada para cada sílaba da frase, com a mesma vogal, no modo `sem-fala`. Voz grave: perto de 130; aguda: 260. Com voz de verdade ele não toca, então pode ficar no arquivo.

## Como chegar a um bom resultado
1. **Planeje antes de programar.** Tabela com frase ou parte, o que se vê, câmera, marco, som. Cada linha muda algo na tela.
2. **Um objeto-herói por cena**, grande, no centro, entre o título e a legenda (em pixels: y de 110 a 325; em 1080 × 1920: 440 a 1300).
3. **Mostre a causa, não um ícone.** Se a fala diz que a pressão sobe, algo empurra, treme e racha.
4. Câmera viva: aproxime no detalhe citado, afaste para o contexto. Nenhum enquadramento igual por mais de 3 s.
   **Vídeo longo mantém esse ritmo até o fim:** crie mais cenas (nos modos sem narração, mais partes), em vez de esticar ou repetir as que já existem.
5. Personagem inteiro ou inteiramente fora: pela metade na borda parece erro.
6. O que explica (seta, número, marca) fica na frente de vapor, fumaça e partículas, em cor que não se confunda.
7. Rótulos: no máximo dois por vez, uma ou duas palavras, com o alvo tocando a coisa certa. Títulos com até uns 18 caracteres.
8. **Olhe e corrija**: `video.js PASTA --folha` para o conjunto (vídeo longo gera várias folhas; olhe todas), `--quadros "agua+0.3,casca"` para o detalhe. Espere duas ou três rodadas. Compare com o exemplo do formato: se o seu parecer mais vazio ou chapado, ainda não acabou.
