# Pixel explicativo

Pixel art detalhado que parte de algo comum, mergulha dentro dele e mostra a causa em movimento.

## Quando usar
Processos invisíveis: corpo, natureza, física, comida, máquinas, tecnologia. Ótimo quando o roteiro responde "o que acontece por dentro?". Evite em opinião, história pessoal ou lista de dicas sem processo: prefira um formato com personagem.

## Estrutura
Sugestão: 20 a 60 s.

1. **Cena externa (0 a 3 s):** o objeto cotidiano em ação, com um acontecimento já no primeiro segundo.
2. **Mergulho:** a câmera entra no objeto, com riscos de velocidade.
3. **Por dentro (60 a 70%):** corte ampliado em que cada frase muda o estado do sistema. Marque as etapas com título e, se couber, a escala de tempo ("HORAS → DIAS").
4. **Clímax:** a virada física do processo (rompe, fecha, estoura, liga).
5. **Volta para fora:** o mesmo objeto, agora entendido, e a síntese em uma frase.

## Ritmo
Padrão `narrado`. Aceita `sem-fala`, que é outro vídeo: veja [Conto curto sem fala](#conto-curto-sem-fala).

2,9 a 3,2 palavras por segundo. Algo muda a cada 1 a 2,5 s: estado, zoom, elemento novo ou cor. Câmera contínua dentro do corte; varredura ou clarão entre lugares.

## Visual
- Grade de 270×480, sem suavização; cada pixel vira 4×4. Nada de fonte lisa, degradê liso ou sombra borrada.
- Volume em **faixas de cor** (5 ou 6 tons), luz vindo de cima à esquerda, contorno escuro de 1 a 2 pixels, retícula nas transições de cor.
- Texturas orgânicas: células, fibras, azulejos, madeira, folhagem. Superfície grande sem textura parece inacabada.
- Cenário externo com três planos (céu ou parede, meio, frente).
- Por dentro, cores codificam papéis (água azul, calor laranja, defesa roxa) e não mudam.
- Título no alto à esquerda, com ícone e placa escura. Rótulos curtos com linha e alvo. Legenda em até 2 linhas, termo importante em dourado.
- `aviso: 'escala'` sempre que o corte puder ser lido como proporção real. Ele fica à esquerda, abaixo do título: deixe o lugar livre.

## Áudio
Voz curiosa e rápida, de quem descobriu algo agora. Trilha `curiosa` (baixo e marimba). Efeitos pequenos e físicos: estalo, bolha, whoosh no mergulho, sino na descoberta.

## Erros que descaracterizam
- Ícones parados flutuando no fundo em vez de um processo acontecendo.
- Formas chapadas de uma cor só; excesso de texto na tela.
- Mesmo enquadramento por mais de 3 s.
- Misturar resoluções: objeto liso sobre fundo de pixels.
- Trocar só as cores do exemplo e manter o mesmo desenho para outro tema.

## Conto curto sem fala
Variante do modo `sem-fala`: uma história de 14 a 20 s, sem voz e sem texto, contada por objetos com carinha. Mantém a grade e o acabamento do formato; troca explicação por emoção. Exemplo completo em `exemplo-conto/`.

**Quando usar:** público geral e infantil, marca simpática, mensagem de aceitação, utilidade inesperada de um produto. Não use para dado, processo técnico ou tema sério com pessoas reais.

| Bloco | Duração | O que acontece |
|---|---|---|
| Três acertos | 1,2 s cada | personagens iguais fazem a mesma coisa e ganham selo verde |
| Um erro | 1,8 s | o quarto tem um defeito visível desde o primeiro quadro; selo vermelho, todos olham |
| Exclusão | 1,5 s | ele vai embora sozinho, sem vilão e sem deboche |
| Outro problema | 1,5 s | corte para um lugar novo, com personagem em apuros, em close |
| Os normais falham | 2 s | um dos três tenta e não resolve: prova que o defeito é necessário |
| O defeito resolve | 3,5 s | a mesma característica que era erro é exatamente a solução |
| Festa e volta | 3 s | todos juntos; o quadro final repete o primeiro e o vídeo emenda |

**Três primeiros segundos:** fila completa no quadro 1, ação já em andamento, o diferente visível no fim da fila.

**Traços obrigatórios:** contorno escuro; paleta doce; rosto em tudo que participa; defeito visível; selo de certo e errado; nenhuma palavra na cena. Movimento em passos (`k.passo`), com `k.saltos` para andar.

**Áudio:** uma nota que sobe a cada acerto, `erro` no quarto, `queda` na saída, sinos na festa. Trilha `curiosa`.

**Como criar o seu:** 1) escolha um objeto e o que ele faz direito; 2) dê ao quarto um defeito que se veja parado; 3) pergunte em que situação esse defeito é a única solução; 4) só então desenhe. Se a resposta do passo 3 exigir legenda, troque o defeito. Exemplos: vela que não apaga, ímã que repele, relógio atrasado, cadeira de balanço numa fila de cadeiras firmes.

**Erros que descaracterizam o conto:** legenda explicando a moral; defeito que some no fim (ele deve ser aceito, não curado); quarto personagem que resolve por sorte; aproximar com zoom de imagem, que mistura tamanhos de pixel: redesenhe o personagem maior com a opção de escala.

O modelo aceita as falas `pergunta` e `conclusao` como legenda. Para o conto puro, deixe `roteiro.txt` vazio e apague `falas`.

## Peças do kit
Assinaturas, unidades e exemplos em [kit.md](kit.md). Qual usar:
- **Objeto do tema e corte:** `k.forma`, com `k.NT` e `k.celula` para textura; `k.blob` para bolhas e massas.
- **Cenário:** `k.tela` e `k.mundo` com `k.ceu`, `k.nuvem`, `k.folhagem`, `k.grama`, `k.azulejos`, `k.madeira`.
- **Ação:** `k.chama`, `k.vapor`, `k.riscos` (mergulho), `k.estilhacos`, `k.impacto`, `k.seta`.
- **Conto sem fala:** `k.rosto`, `k.selo`, `k.simbolos`, `k.saltos`, `k.passo`, `k.chuva`.
- **Informação:** `k.medidor`, `k.barra`, `k.janela`, `k.lente`, ícones e `aviso: 'escala'`.

Rótulos: `x` de 17 a 230 e `y` entre 125 e 326.
