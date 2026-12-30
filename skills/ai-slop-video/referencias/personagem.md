# Criar um personagem

Qualquer um: bicho, comida, objeto, criatura, robô, gente. Não existe personagem padrão nem elenco pronto. A pessoa descreve, você escreve uma **ficha** e o motor dá volume, junta, rosto, gestos e peso. A mesma lista de gestos vale para uma abelha, um tomate sem braço e um polvo.

**Ordem:** decisões → ficha → folha → sim da pessoa → cena.

## 1. Decidir antes de desenhar
O que a pessoa não disse, decida você e conte na hora de mostrar a folha. Escreva cinco linhas no alto da ficha:

1. **Quem é, em uma frase com contradição.** "Abelha apressada que nunca chega na hora" dá atuação; "abelha feliz" não dá.
2. **Forma principal.** Redondo parece gentil; quadrado, teimoso e firme; triangular, rápido ou perigoso. Uma manda, outra contrasta.
3. **A parte exagerada.** Uma só: cabeça enorme, perna fina, olho gigante, orelha que arrasta. É por ela que se lembra dele.
4. **Três cores e um acento.** Perto de 60% da principal, 30% da segunda, 10% do acento, que vai no rosto ou perto dele. A principal contrasta com o cenário.
5. **Como se mexe.** Pesado, elétrico, molenga, duro. Isso escolhe os gestos e o balanço.

**Regras de quem desenha personagem:** silhueta reconhecível em preto; formas grande, média e pequena, nunca tudo do mesmo tamanho; o menor número de detalhes que ainda deixa óbvio quem ele é; espaço vazio entre braço e corpo.

## 2. Imagem de referência
**Pergunte antes, numa linha:** quem desenhou, ou quem aparece nela? A resposta decide qual regra abaixo vale.

Depois abra a imagem e anote: forma principal, proporção cabeça e corpo, cores, a marca que o torna reconhecível, postura e humor. Depois **crie outro** com essas ideias; não refaça a imagem.

- **Desenho da própria pessoa:** pode seguir de perto.
- **Mascote da marca da própria pessoa:** pode, seguindo de perto.
- **Personagem conhecido ou mascote de outra marca:** diga em uma linha que não dá para usar e faça um original com a mesma energia. Mudar a cor não basta: troque silhueta, espécie ou objeto e os traços de assinatura. Não o cite no vídeo.
- **Foto de gente:** só vira personagem estilizado, e só se a pessoa disser que é ela mesma ou que quem está na foto deixou. Sem isso, faça alguém original. A foto não entra no vídeo nem na ficha, e o personagem não diz o que a pessoa real não disse.

## 3. 2D ou 3D
| | 2D | 3D |
|---|---|---|
| Parece | desenho com volume e contorno de adesivo | boneco de animação, com luz de cinema |
| Melhor para | explicar mecanismo, muitos objetos e cenários, listras e estampas | bicho, criatura, comida, textura, humor de corpo inteiro |
| Medida | pixels, y para **baixo**, personagem perto de 500 a 650 | metros, y para **cima**, perto de 1 a 1,5, frente em +z |
| Render | perto de 0,5 s por quadro | de 2 a 4 s por quadro, em cada processo |

## 4. A ficha
Um arquivo `personagem.js` na pasta do vídeo. A origem é o ponto do chão entre os pés. No 2D, a ordem da lista decide o desenho: o que vem primeiro fica atrás. No 3D, o `pai` vem antes de quem está preso nele.

```js sem-teste
module.exports = {
  nome: 'Pingo', frase: 'gota que tem medo de água', tipo: '2d',
  altura: 520,                 // do chão ao alto da cabeça, sem antena
  largura: 420,                // com os braços soltos
  voa: false,                  // true: paira, e os pés ficam soltos
  estilo: { adesivo: 10 },     // borda branca. Também contorno (linha escura), corContorno, sombra, volume: false (chapado)
  partes: [
    { id: 'perna', espelha: true, em: [46, -70], papel: 'pe', chao: [56, 0], cor: '#2b6fb8',
      membro: { alcance: 80, larg: [20, 16], pe: { bola: [10, -8, 28, 16] } } },
    { id: 'cabeca', em: [0, -230], cor: '#49b6f0',
      pontos: [[0, -290], [70, -140], [160, 10], [120, 130], [0, 170], [-120, 130], [-160, 10], [-70, -140]],
      dentro: [{ bola: [-80, 40, 26, 60], cor: '#8fd8ff' }], mexe: { respira: 0.012 } },
    { id: 'braco', espelha: true, pai: 'cabeca', em: [140, 40], cor: '#2b6fb8',
      membro: { alcance: 130, larg: [22, 18], mao: { tipo: 'luva', r: 24, cor: '#ffffff' } } },
  ],
  rosto: { pai: 'cabeca', em: [0, 30], z: 28,
    olhos: { x: 54, y: -20, r: [34, 40], iris: '#22427a' }, sobrancelha: { larg: 10 }, boca: { y: 50, larg: 34 } },
};
```

Em 3D, a mesma ideia, em metros:

```js sem-teste
const VERDE = '#4fae6a', ESCURO = '#24593a', BARRO = '#c8643c', CREME = '#f4e3c4', ROSA = '#ff5f8f';
module.exports = {
  nome: 'Zeca', frase: 'cacto que só queria um abraço', tipo: '3d',
  altura: 1.35, largura: 0.8, material: 'casca',
  partes: [
    { id: 'perna', espelha: true, em: [0.13, 0.34, 0], papel: 'pe', chao: [0.15, 0.02], cor: CREME,
      membro: { alcance: 0.3, r: [0.045, 0.04], faixas: { cor: BARRO, n: 3 },
        pe: { cor: ESCURO, organico: [{ bola: [0.01, 0.045, 0.05], r: [0.08, 0.05, 0.12] }] } } },
    { id: 'vaso', em: [0, 0.4, 0], cor: BARRO, une: 0.03,
      // material próprio: a cor sai da altura no vaso, e o relevo faz os sulcos
      material: { rug: 0.85, relevo: (x, y, z) => 0.003 * Math.sin(y * 90),
        desenho: (x, y, z) => (Math.abs(y - 0.02) < 0.022 ? [0.9, 0.75, 0.5] : [0.55, 0.13, 0.05]) },
      organico: [{ de: [0, -0.06, 0], ate: [0, 0.06, 0], r: [0.19, 0.24] }, { rosca: [0, 0.16, 0], R: 0.23, r: 0.045 }] },
    { id: 'cabeca', em: [0, 0.56, 0], cor: VERDE, organico: [{ de: [0, 0, 0], ate: [0, 0.4, 0], r: [0.2, 0.27] }] },
    { id: 'flor', pai: 'cabeca', em: [0.1, 0.66, 0.04], gira: [0.3, 0, -0.35], cor: ROSA, material: 'tecido', une: 0.02, passo: 0.012,
      mexe: { mola: 0.6, animo: [-0.5, 0.1] },
      organico: [0, 1, 2, 3, 4].map(i => ({ bola: [0.075 * Math.cos(i * 1.257), 0.02, 0.075 * Math.sin(i * 1.257)], r: [0.055, 0.03, 0.055] }))
        .concat({ bola: [0, 0.035, 0], r: 0.04, cor: CREME }) },
    { id: 'braco', espelha: true, pai: 'cabeca', em: [0.22, 0.12, 0.05], cor: VERDE,
      membro: { alcance: 0.38, r: [0.062, 0.05], mao: { tipo: 'luva', esc: 1.1 } } },
  ],
  rosto: { pai: 'cabeca', em: [0, 0.3],
    olhos: { x: 0.105, y: 0.06, r: 0.085, iris: '#7a4a1e' },
    sobrancelha: { larg: 0.2, cor: ESCURO, gira: 0.15 }, boca: { y: -0.1, larg: 0.085 } },
};
```

**Campos da ficha inteira:**
- **`altura`** vai do chão ao alto da silhueta, em pé. Chifre, chapéu e cabelo alto contam; antena fina não. **`largura`** é com os braços soltos. As duas mandam no tamanho dos gestos no rosto, no pulo e no aviso de corte: se a folha avisar que não batem, copie o valor medido.
- **`base: { gesto, cara, muda }`** é a pose de descanso dele, se não for braço solto e sorriso: `base: { gesto: 'cintura', cara: 'deboche' }`. Vale na folha, para o herói, a silhueta, o giro e os tamanhos. Na cena, quem manda é a lista de `H.atua`.
- **`semente`** (número) muda o ritmo das piscadas, para dois personagens não piscarem juntos. **`perto`** (padrão 0.62) é quanto do corpo entra no quadro das caras, na folha.

Campo que não existe não dá erro: a folha avisa e sugere o certo.

### Campos de uma peça
| Campo | O que faz |
|---|---|
| `id`, `pai`, `em` | nome; peça em que está presa; ponto da junta, medido a partir da junta do pai |
| `espelha: true` | cria o par do outro lado. Escreva o lado direito (x positivo) |
| `cor`, `gira`, `esc` | cor `#rrggbb`, giro em radianos (no 3D, `[x, y, z]`) e escala |
| `mexe` | vida própria, abaixo |
| `membro` | braço ou perna que alcança um ponto. O primeiro braço de cada lado faz os gestos. `papel: 'pe'` faz perna; `chao: [x, 0]` é onde ela pisa |
| `cauda` | rabo, tentáculo, cobra, cabelo solto: `pontos` do começo à ponta, `onda: [força, vezes por segundo]`, `animo`, e `outra` (mesma quantidade de pontos) para uma segunda posição, ligada na cena com `outra: 1` |

**`mexe`:** `bate: [ângulo, vezes por segundo]` (asa), `balanca: [ângulo, vezes por segundo]` (devagar), `mola: 0.6` (segue o corpo com atraso: orelha, antena, topete, chapéu), `animo: [triste, feliz]` (ângulo conforme a cara), `susto: 0.5` (levanta no espanto), `bravo: 0.4` (gira na raiva: sobrancelha sua, orelha), `respira: 0.012`, `gira: 1` (voltas por segundo), `boca` (mandíbula: quanto anda e gira com a boca toda aberta; no 2D, `[x, y, giro]` em pixels, com y para baixo, e radianos; no 3D, `[y, giro]` em metros, com y para cima, e radianos para a frente). Os ângulos são em radianos. No 3D, `eixo: 'x' | 'y' | 'z'` escolhe em volta de quê (padrão `'z'`).

**Forma no 2D**, uma por peça: `pontos` (silhueta suave por 6 a 12 pontos; a mais fácil), `d` (caminho SVG), `bola: [rx, ry]` ou `[x, y, rx, ry]`, `caixa: [x, y, w, h, raio]`, `linha: [[x, y], ...]` com `larg: [começo, fim]`. Mais: `dentro` (listras, manchas e barriga, recortadas pela peça; `z` faz a mancha andar quando ele vira), `z` (profundidade: 20 a 40 para o que fica na frente, negativo para trás), `alfa`, `brilho` (0 a 1), `volume: false`, `frente: true` (por cima do rosto), `atras: true` (braço atrás do corpo).

**Atrás do pai, no 2D:** escreva a peça antes do pai na lista. O `pai` pode vir depois: um rabo preso no corpo fica atrás dele assim.

**Forma no 3D:** `organico: [...]`, a lista de [desenho-3d-liso.md](desenho-3d-liso.md) (`bola`, `de/ate`, `caixa`, `rosca`, `pinta`, `tira`), com `passo` e `une`; ou `geo: D => D.G.anel(...)`. `material`: `'pele'`, `'pelo'`, `'penas'`, `'tecido'`, `'molhado'`, `'plastico'`, `'casca'`, `'massa'`, `'metal'`, `'asa'`, `'fosco'`. Um `material` na ficha vale para todas as peças.

**Material seu:** no lugar do nome, um objeto como o de `D.mat`: `rug`, `verniz`, `veludo`, `pele`, `metal`, mais `desenho: (x, y, z) => [r, g, b]`, que dá a cor de cada ponto, e `relevo: (x, y, z) => altura`, em metros, só na luz (0,002 a 0,01). `x, y, z` são medidos a partir da junta da peça, e as cores vão de 0 a 1 em luz linear, mais escuras do que parecem: laranja de barro é `[0.55, 0.13, 0.05]`. O vaso do Zeca, acima, é um exemplo. Em `membro` e `cauda`, use `faixas`, que dobram junto com a peça.

**`membro`:** `alcance` (comprimento esticado), espessura do começo ao fim (`larg` no 2D, `r` no 3D), `manga: { cor, ate }`, e `mao`: `{ tipo: 'luva' }` com dedos, `{ tipo: 'bola' }`, `{ tipo: 'nada' }` (tentáculo, asa), ou uma forma sua (casco, garra, pinça). `r` e `cor` mudam a mão no 2D; `esc` e `cor`, no 3D. `pe` é a forma do pé. Só em braço extra: `repouso: [para fora, para cima]`.

**`faixas: { cor, n }`**, em `membro` e em `cauda`: `n` listras atravessadas, do começo à ponta (meia listrada, rabo de tigre).

**Mão e pé seus:** com `espelha`, escreva o lado direito (x positivo) e o motor vira o outro.
| | Origem | Eixos |
|---|---|---|
| Mão no 2D | pulso | dedos para +x, em pixels |
| Mão no 3D, `mao: { organico: [...] }` | pulso | dedos para -y, palma para -z, polegar para -x, em metros |
| Pé no 2D | chão, no meio do pé | bico para +x, chão em y = 0 |
| Pé no 3D, `pe: { organico: [...] }` | chão, embaixo do tornozelo | bico para +z, chão em y = 0 |

### Rosto
`pai` é a peça em que ele fica (padrão `cabeca`), `em` o deslocamento e `z` o quanto anda quando ele vira (2D).

No 3D, `em: [x, y]`, `x`, `y`, `r` e `larg` são em metros, a partir da junta da peça `pai`, vistos de frente. A profundidade não se escreve: o motor pousa olho, boca e sobrancelha na superfície.

- **`olhos`:** `x` (distância do centro), `y`, `r`, `iris` (cor), `branco`, `fenda: true` (gato, cobra). Tamanho da íris: `tamanho` no 3D (parte do olho, padrão 0.62), `pupila` no 2D (0.62). Só no 2D: `tipo: 'ponto'` (olho de botão), `cilios: true`. Um olho só, três ou oito: `lista: [{ x: 0, y: -20 }, ...]`. Só no 3D: `fundo` (0 a 1, quanto o olho entra na pele, padrão 0.5).
- **`boca`:** `y`, `larg`, `cor`, `dentes`, `x`. **Bico ou focinho:** faça uma peça e mexa com `mexe: { boca: [...] }`; use `boca: false` se o bico fizer o papel dela.
- **`sobrancelha`:** `cor`, `gira`, `larg`, `y`, ou `false`. Ela carrega metade da expressão: só tire se a cara tiver outra coisa que suba e desça. `gira` é o jeito dela parada, em radianos: 0.2 levanta a ponta de dentro (preocupado), -0.2 abaixa (sério). Um olho só, no meio, ganha uma sobrancelha única e simétrica. Se fizer a sua com peças, dê a elas `mexe: { bravo: ..., animo: [...] }`.

  | | 2D | 3D |
  |---|---|---|
  | `larg` (grossura) | pixels, padrão 8 | parte do raio do olho, padrão 0.2 |
  | `y` (altura a partir do centro do olho) | pixels, negativo para cima | raios do olho, padrão 1.42 |
- **`bochecha`** (2D): `{ x, y, r, cor }`, em pixels a partir do centro do rosto, ou `false`. **`nariz`** (2D): uma forma com `cor`.
- **`palpebra`:** cor da pele em volta do olho. Sem ela, vale a `cor` da peça do rosto, que no 3D também dá o tom do lábio: se a cabeça for pintada por `organico`, escreva a `cor` dela mesmo assim.

### Corpos que não são gente
- **Duas pernas, bicho em pé:** corpo menor que a cabeça, focinho claro, rabo em `cauda`, orelha com `mola` e `animo`.
- **Quatro patas:** quatro peças `papel: 'pe'`, duas com `chao` à frente; sem braço, ou com a pata da frente como `membro`.
- **Ave:** asa é `membro` com `mao: { tipo: 'nada' }` e espessura larga; bico em peça.
- **Peixe, cobra, minhoca:** corpo em `cauda` ou numa peça só, `voa: true` para o peixe. Sem mão, ele atua com corpo, olho e boca.
- **Objeto ou comida com cara:** a própria forma é a `cabeca`. O detalhe do objeto (cabo, tampa, folha) vira "cabelo", com `mola`.
- **Gente:** cabelo é peça própria, atrás e na frente da cabeça; roupa é a cor do corpo e a `manga`. Escolha com a pessoa pele, cabelo e roupa; não presuma.

## 5. Gestos e caras
Valem em qualquer corpo. Quem não tem braço faz o resto do gesto.

**Gestos:** `'solto'`, `'fala'`, `'aponta'`, `'mostra'`, `'tchau'`, `'da-de-ombros'`, `'mao-na-cara'`, `'pensa'`, `'joia'`, `'comemora'`, `'para-tras'`, `'encolhe'`, `'cintura'`, `'segura'`.
**Caras:** `'neutra'`, `'sorriso'`, `'feliz'`, `'riso'`, `'espanto'`, `'medo'`, `'duvida'`, `'deboche'`, `'nojo'`, `'bravo'`, `'triste'`, `'choro'`, `'encanto'`, `'pasmo'`; ou um objeto seu com `sorri`, `abre`, `largo`, `torto`, `sobe: [esquerda, direita]`, `bravo`, `pena`, `susto`, `fecha`, `olho`, `cora`, `choro`, `animo`.

Na cena, uma lista só:
```js sem-teste
H.atua(c, [
  ['inicio', 'fala', 'sorriso'],
  ['faca-0.1', 'aponta', 'espanto', { alvo: [760, 900] }],   // pixels do quadro: a mão vai até lá e o olho acompanha
  ['faca+0.9', 'para-tras', 'medo', { lado: -1 }],            // para o outro lado
], { x: 300, y: 1240, esc: 0.9 });                            // ou t => ({ x: ..., y: ... }) para andar, pular, cair
```
**Tombar o personagem inteiro:** no 2D, `gira` em `onde` (radianos, em volta dos pés); o `alvo` continua em pixels do quadro. Não ponha `H.atua` dentro de um `k.grupo` girado: ali o `alvo` é lido nas coordenadas do grupo e a mão erra. Para só pender o corpo, use `inclina` na pose.

`muda` aceita `alvo`, `lado`, `forca` (0 a 1,5), `olhar: [x, y]`, `vira`, `inclina`, `pula` (0 a 1), `agacha`, `anda` (passos), `outra`.

**Atuar, não só mexer:** a pose chega antes da palavra e a reação vem depois; uma ideia por pose; a mão que importa fica fora da silhueta do corpo; troque a cada 0,8 a 1,5 s; e deixe a forma principal mandar no jeito.

## 6. A folha
`personagem.js PASTA/personagem.js` grava uma imagem com pose de herói, silhueta, giro, tamanho de celular, paleta, gestos e caras. Abra e confira:

- [ ] Pela silhueta preta dá para dizer o que é, sem ler o nome.
- [ ] Em miniatura, os olhos ainda aparecem.
- [ ] Salta do fundo claro, do escuro e do colorido.
- [ ] Feliz, triste, bravo e com medo se distinguem sem a etiqueta.
- [ ] A mão chega no rosto e aponta para fora sem sair do lugar nem atravessar o corpo.
- [ ] Nada solto: toda peça encosta em outra. Nada cortado.
- [ ] Nenhum aviso de campo ignorado ou de medida que não bate.
- [ ] Tem a parte exagerada e não lembra nenhum personagem conhecido.

Corrija até passar. **Mostre a folha à pessoa e espere o sim antes de fazer a cena.** Se ela pediu para fazer direto, siga e diga o que escolheu.

## 7. Guardar e reusar
`personagem.js PASTA/personagem.js --guardar mel` põe a ficha na coleção da pessoa, fora da skill. O nome só leva letras minúsculas sem acento, números e hífen: `maria-mel`. `personagem.js --lista` mostra os guardados; `personagem.js --usar mel PASTA` copia um para outro vídeo.

## No motor livre
A mesma ficha serve em qualquer vídeo, com qualquer estilo em volta. Grave-a em `PASTA/personagem.js` e, na cena:

```js sem-teste
async function rua(raiz, palco) {                       // 2D: ficha com tipo '2d'
  const g = palco.tela(raiz), H = await palco.personagem(g, 'personagem.js');
  return c => { g.limpar(); H.atua(c, [['rua', 'tchau', 'feliz'], ['susto-0.1', 'para-tras', 'espanto']], { x: 540, y: 1240 }); };
}
async function praia(raiz, palco) {                     // 3D: ficha com tipo '3d'
  const T = await palco.tres(raiz, { lente: 27, fundo: '#f2d9a0' }), H = await palco.personagem(T, 'personagem.js');
  T.estudio({ luzes: [{ pos: [-3, 4, 4], tam: [3, 3], forca: 6 }] });
  T.luz({ pos: [-3, 5, 4], forca: 2.4 });
  return c => { T.olhar([0, 1.2, 6], [0, 0.8, 0]); H.atua(c, [['praia', 'fala', 'sorriso']], { x: 0, y: 0 }); T.render(c); };
}
```
- `H.atua`, gestos, caras e `alvo` são os mesmos. No 3D, `alvo` é em metros: `[x, y, z]`.
- A boca acompanha a voz ou a frase da tela sozinha. Com dois personagens em cena, cale quem só escuta: `fala: null` em `onde`.
- O rosto entra nas zonas que a legenda não pode cobrir: não precisa de `palco.ocupa`. Quem marca a zona é `H.atua`; no 3D, chame `T.olhar` antes dele, porque a zona é medida pela câmera do quadro. Personagem de uma peça só (pão de queijo, monstro redondo) ganha um quadrado em volta do rosto, com 40% da altura dele.
- Para tirar o personagem 3D de um trecho, `H.mostrar(false)`; ele volta no próximo `H.atua`. No 2D, basta não chamar `H.atua`.
- No 3D, `H.grupo` é o grupo do Three.js: serve para `T.foto.foco.alvo` e para prender o personagem em outro objeto.
- A ficha roda dentro da página: escreva tudo no próprio arquivo, sem `require`.
- **Limites do motor livre:** o grão fino de `pelo`, `tecido`, `casca` e `massa` só sai nos modelos prontos; aqui o material aparece na cor e no brilho. E `balbucio` (sílaba inventada no som) também é só dos modelos prontos: aqui a boca mexe em silêncio.
- Gente com roupa, cabelo e dezenas de poses de corpo inteiro: `T.boneco` e [ilustração em chapas](tecnicas/ilustracao-em-chapas.md) já fazem melhor. Use a ficha para bicho, objeto, comida, criatura e mascote.

## Nos modelos prontos
`personagem-2d` e `personagem-3d` já trazem tudo no kit. Num formato 2D qualquer, `motor.criarPersonagem2d(k.S, ficha)`; num que use o 3D liso, `motor.criarPersonagem3d(D, ficha)`. Pixel e low-poly têm bonecos próprios.
