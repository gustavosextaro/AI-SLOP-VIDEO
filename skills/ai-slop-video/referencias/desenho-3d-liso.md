# 3D liso

Superfícies suaves, luz de estúdio, sombra macia, metal e vidro simples, sem placa de vídeo nem navegador. Desenha uma camada transparente sobre a tela 2D: o que você pintar antes fica atrás; depois, na frente.
Nós (`no.malha`, `no.grupo`, `no.escala`, `no.add`), eixos e regras são os mesmos de [desenho-3d.md](desenho-3d.md).

- `D` vem de `k.estudio()` no esqueleto 3D, ou de `motor.criar3dLiso(k.S)`.
- **Tempo:** perto de 0,6 a 0,9 s por quadro, em vários processos. `video.js --rapido` e `--folha` usam metade da resolução.
- **Câmera:** `D.cam` = `{ pos, alvo, fov, rola, sx, sy, foco }`; `fov` em graus; `sx, sy` de 0 a 1 é onde o alvo cai no quadro. `foco` = `{ de, ate, borrao }` desfoca o fundo: começa a `de` metros da câmera, fica completo em `ate`, com `borrao` em pixels (14). Sem ele, tudo sai nítido.
- **Luz:** `D.luz.sol` = `{ dir, cor, forca, suave }`; `D.luz.ceu` e `D.luz.chao` são as cores que vêm de cima e de baixo; `D.luz.foco` = `{ pos, alvo, angulo, suave }` é o canhão de palco (graus); `D.luz.pontos` = lista de `{ pos, cor, forca, raio }`; `D.luz.paineis` = painéis vistos nos reflexos, `{ dir, larg, alt, cor, forca }`; `D.luz.raio` e `D.luz.centro` dizem que área recebe sombra; `D.luz.ao` escurece encontros (0 a 1); `D.luz.exposicao` clareia tudo; `D.luz.contra` = `{ dir, cor, forca }` é a luz de trás, que desenha o contorno e separa o personagem do fundo; `D.luz.halo` (0 a 1) faz o que é quase branco espalhar luz em volta: bom à noite, evite com fundo claro.
- **Névoa:** `D.nevoa` = `{ cor, de, ate }`. `D.cena` é o nó raiz e `D.triangulos` conta o último quadro.

```js preparo
const D = motor.criar3dLiso(k.S, { escala: 0.25 }), { G, mat } = D;
D.cam.pos = [0, 2, 8];
const no = D.cena.malha(G.esfera(), mat('#e8862e'), [0, 1, 0]);
```

## Mundo

### `D.ambiente(nome = 'estudio')` → [cor de cima, cor de baixo]
Luz, reflexos e névoa prontos: `'estudio'` (claro), `'palco'` (escuro com canhão de luz) ou `'neon'`. Devolve as cores de fundo sugeridas.
```js
k.fundo(k.degrade(0, 0, 0, 1920, D.ambiente('palco')));
D.desenhar();
```

### `D.desenhar()`
Desenha a cena 3D no quadro.
```js
D.desenhar();
```

### `D.render()` → imagem
Calcula a camada 3D sem colocá-la no quadro. Use para mostrá-la menor ou recortada.
```js
k.ctx.drawImage(D.render(), 200, 500, 540, 960);
```

### `D.projetar(p, no)` → [x, y]
Onde o ponto aparece no quadro de 1080 × 1920. Com `no`, `p` é um ponto do próprio objeto, já desenhado.
```js
const [px, py] = D.projetar([0, 1, 0]);
```

### `D.mat(cor, o = {})` → material
Opções: `rug` (0 espelho a 1 fosco, padrão 0.5), `metal` (0 a 1), `brilho` (luz própria, pode passar de 1), `alfa` (abaixo de 1 vira vidro), `duplo` (mostra os dois lados), `quina` (graus a partir dos quais uma aresta fica viva, padrão 40), `semSombra`, `desenho` (função (x, y, z) do objeto → multiplicador de luz ou `[r, g, b]`, para pedra e listras).

Para o que é vivo ou macio, todas de 0 a 1: `pele` (a luz atravessa e avermelha a borda da sombra), `veludo` (contorno claro de pelo, tecido e pelúcia), `verniz` (película brilhante por cima da cor: olho, plástico, bicho molhado). `relevo` é uma função (x, y, z) → altura em unidades da cena, vista só na luz: trama, ruga, fio de cabelo. Use valores perto de 0.005; forte demais, cintila de longe.

| Superfície | Opções |
|---|---|
| pele | `rug: 0.55, pele: 0.9, verniz: 0.12` |
| pelo curto | `rug: 0.85, veludo: 1, pele: 0.25`, `relevo` com `D.ruido` |
| tecido | `rug: 0.9, veludo: 0.7` |
| bicho molhado | `rug: 0.4, verniz: 0.8, pele: 0.5` |
| olho | `rug: 0.3, verniz: 1` |
```js
no.mat = D.mat('#ffb21a', { metal: 1, rug: 0.2 });
D.desenhar();
```

### `D.ruido(x, y, z)` → 0 a 1
Ruído suave para usar em `desenho`. Multiplique as coordenadas para um grão mais fino.
```js
no.mat = D.mat('#d9d4ca', { desenho: (x, y, z) => 0.8 + 0.4 * D.ruido(x * 7, y * 7, z * 7) });
D.desenhar();
```

### `D.deformar(g, fn)` → geometria
Mesma malha com cada ponto movido por `fn([x, y, z])`. Pode mudar a cada quadro (`no.geo = D.deformar(base, ...)`): a luz acompanha. Serve para corpo mole, gelatina e tecido.
```js
no.geo = D.deformar(G.esfera(), p => [p[0] * 1.2, p[1] * 0.7, p[2] * 1.2]);
D.desenhar();
```

### `D.amassar(g, k = 0.2, semente = 1)` → geometria
Desloca os vértices de `g` com força `k`.
```js
no.geo = D.amassar(G.esfera(), 0.05);
D.desenhar();
```

### `D.juntar(...l)` → geometria
Une geometrias: cada item é `[geometria, função que move cada ponto]`.
```js
no.geo = D.juntar([G.esfera()], [G.capsula(0.3, 2), p => [p[0] + 1, p[1], p[2]]]);
D.desenhar();
```

### `D.cor3(c)` → [r, g, b]
Cor convertida para a conta de luz, para devolver em `desenho`.
```js
const azul = D.cor3('#2f6fed');
no.mat = D.mat('#ffffff', { desenho: (x, y) => (y > 0 ? azul : [1, 1, 1]) });
D.desenhar();
```

`D.No` é a classe de nó. Veja `no.add` em [desenho-3d.md](desenho-3d.md).

## Geometrias: `D.G.`

Todas centradas na origem. As curvas já vêm com lados suficientes para parecer lisas.

### `D.G.esfera(seg = 40, an = 24)` → geometria
Raio 1. Diminua `seg` e `an` quando houver muitas.
```js
no.geo = D.G.esfera();
D.desenhar();
```

### `D.G.organico(partes, { passo = 0.05, une = 0.08 })` → geometria
Peças simples que se fundem numa pele só, sem emenda. É a base de rosto, bicho, mão, roupa e planta: use no lugar de esferas e cilindros encostados. Personagem que fala e gesticula não se monta à mão: escreva uma ficha, por [personagem.md](personagem.md).

- **Peças que somam:** `{ bola: [x, y, z], r }` (`r` é um número ou `[rx, ry, rz]`), `{ de: [x, y, z], ate: [x, y, z], r }` (`r` é um número ou `[raio no começo, raio no fim]`), `{ caixa: [x, y, z], lados: [w, h, d], r }` e `{ rosca: [x, y, z], R, r }`.
- **Em qualquer peça:** `gira: [rx, ry, rz]`, `cor`, `une` (maciez da emenda só dela) e `espelha: true` (repete em -x: orelha, olho, perna).
- **`tira: true`** cava: boca, narina, a frente do cabelo. **`pinta: true`** não muda a forma, só a cor do que está dentro dela, com `borda` para a maciez da tinta: barriga clara, bochecha.
- `passo` é o detalhe da malha: perto de 1/20 do tamanho do objeto. Menor fica mais fino e mais lento. Crie fora de `desenhar()`; peça pequena, como um braço, pode nascer de novo a cada quadro.
- Com `cor` nas peças, o material fica `'#ffffff'`: ele multiplica. A geometria devolvida tem `d(x, y, z)`, a distância até a superfície.
```js
no.geo = D.G.organico([
  { bola: [0, 0, 0], r: [0.9, 0.7, 1], cor: '#a9805c' },
  { bola: [0.5, 0.7, 0.2], r: 0.25, espelha: true, cor: '#7d5a40' },
  { bola: [0, -0.3, 0.5], r: 0.6, pinta: true, cor: '#e2c39c', borda: 0.08 },
  { bola: [0, 0, 1], r: 0.3, tira: true },
]);
D.desenhar();
```

### `D.G.capsula(r = 0.5, h = 2, seg = 28, an = 8)` → geometria
Cilindro de pontas redondas, em pé. `h` é a altura total. É a peça de braços, pernas e tronco.
```js
no.geo = D.G.capsula(0.3, 1.6);
D.desenhar();
```

### `D.G.caixaRedonda(w = 1, h = 1, d = 1, r = 0.08, n = 4)` → geometria
Caixa de lados `w`, `h`, `d` com cantos de raio `r`; `n` é a suavidade do canto.
```js
no.geo = D.G.caixaRedonda(2, 1, 1, 0.15);
D.desenhar();
```

### `D.G.tubo(pts, r = 0.1, seg = 14)` → geometria
Tubo pelos pontos 3D `pts`; `r` é um número ou uma função de 0 a 1 ao longo dele. Serve para cabo, veia e sorriso.
```js
no.geo = D.G.tubo([[-1, 0, 0], [0, 1, 0], [1, 0, 0]], u => 0.1 + 0.1 * u);
D.desenhar();
```

### `D.G.cilindro(rt = 1, rb = 1, h = 1, seg = 40, aberto = false)` → geometria
Raio do topo, raio da base e altura. `aberto` tira as tampas.
```js
no.geo = D.G.cilindro(0.6, 0.8, 1.4);
D.desenhar();
```

### `D.G.cone(r = 1, h = 1, seg = 40)` → geometria
Ponta para cima.
```js
no.geo = D.G.cone(0.7, 1.5);
D.desenhar();
```

### `D.G.anel(R = 1, r = 0.2, seg = 56, lado = 18)` → geometria
Rosca deitada; `R` raio do anel, `r` da espessura.
```js
no.geo = D.G.anel(0.9, 0.2);
D.desenhar();
```

### `D.G.torno(perfil, seg = 8, { ini = 0, arco = Math.PI * 2 })` → geometria
Gira o `perfil` = `[[raio, altura], ...]`, de baixo para cima. Passe `seg` perto de 40 para ficar liso. `ini` e `arco` abrem uma fatia.
```js
no.geo = D.G.torno([[0, -0.8], [0.6, -0.4], [0.8, 0.3], [0, 0.8]], 40);
D.desenhar();
```

### `D.G.caixa()` → geometria
Cubo de lado 1 com quinas vivas.
```js
no.geo = D.G.caixa();
D.desenhar();
```

### `D.G.ico()` → geometria
Bola facetada de 20 faces, para objeto distante ou muito numeroso.
```js
no.geo = D.G.ico();
D.desenhar();
```

### `D.G.plano(n = 1)` → geometria
Chão de lado 1; aumente com `esc`.
```js
D.cena.malha(D.G.plano(), mat('#888888'), [0, 0, 0], [8, 1, 8]);
D.desenhar();
```

### `D.G.chapa(p, e = 0.1)` → geometria
Recorte plano pelo contorno `p`, em sentido anti-horário, com espessura `e`.
```js
no.geo = D.G.chapa([[-0.8, -0.6], [0.8, -0.6], [0, 0.9]], 0.2);
D.desenhar();
```
