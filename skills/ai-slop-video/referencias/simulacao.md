# Simulação

Para o que depende do quadro anterior: bolinhas, contador, física, multidão. O motor calcula tudo uma vez, com passo e semente fixos, guarda em `saida/cache/` e todos os processos leem o mesmo resultado. Assim qualquer quadro, em qualquer ordem, sai igual.

```js
simulacoes: {
  bolas: {
    de: 'jogo+0.4', ate: 'fecho',        // referências de tempo; sem elas, o vídeo todo
    semente: 7,                          // outro número, outro sorteio
    inicio: sorte => ({ x: [540], y: [700], vx: [260], vy: [0] }),
    avancar(e, dt, { t, sorte, evento }) {
      e.vy[0] += 1500 * dt;              // muda o próprio estado; dt é sempre igual
      e.x[0] += e.vx[0] * dt;
      e.y[0] += e.vy[0] * dt;
      if (e.y[0] > 1200 && e.vy[0] > 0) {
        evento('colisao', { x: e.x[0], y: e.y[0], forca: e.vy[0] });
        e.y[0] = 1200;
        e.vy[0] *= -0.9;
      }
    },
    foto: e => ({ x: [...e.x], y: [...e.y] }),   // só o que o desenho usa
  },
},
```

| Campo | O que faz |
|---|---|
| `inicio(sorte)` | devolve o estado inicial |
| `avancar(e, dt, { t, sorte, evento })` | anda um passo; `t` conta do início da simulação |
| `foto(e)` | cópia enxuta do estado, guardada 60 vezes por segundo (`fps`). Sem ela, copia tudo |
| `passo` | tamanho do passo em segundos (padrão 1/240). Menor para objetos rápidos |
| `interpola: false` | não mistura duas fotos; use quando o estado troca de valor em vez de andar |

`sorte()` dá um número de 0 a 1, `sorte.entre(a, b)` um número no intervalo e `sorte.inteiro(n)` um inteiro de 0 a n-1. Não use `Math.random()`.

**No desenho:** `c.sim.bolas.x`, `c.eventos('bolas.colisao', 0.3)` e `c.contar('bolas.colisao')`. Depois de `ate`, o estado fica parado no último valor: dê movimento a outra coisa ou deixe a simulação ir até `'fim'`, senão a conferência acusa trecho parado.
**No tempo:** `'bolas.colisao#3'` é o instante do 3º evento e vale em títulos, efeitos, câmera e `falas` (`conclusao: 'bolas.estouro+0.5'`), mas não em `de`/`ate` da própria simulação. `video.js PASTA --info` mostra o primeiro e o último instante de cada evento.
**Evento que não aconteceu:** no desenho e no som, vira lista vazia com um aviso; como referência de tempo, para o vídeo com uma mensagem.
**No som:** um efeito por evento, com espaço mínimo entre eles:

```js
efeitos: [{ som: 'pop', eventos: 'bolas.colisao', min: 0.07, f: (e, i) => k.nota(i % 10), g: e => Math.min(1, e.forca / 900) }]
```

`f` (tom em Hz), `g` (volume, 1 = normal) e `dur` aceitam um valor ou uma função (evento, número dele). `min` é o intervalo mínimo em segundos (padrão 0.05); `de` e `ate` limitam o trecho.

O contador mostrado na tela precisa sair da simulação, nunca de um número escrito à mão. Se o vídeo promete um resultado ("qual vence?"), escolha a semente antes e não esconda que é sorteio.
