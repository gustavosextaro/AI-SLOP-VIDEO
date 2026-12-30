# História narrada

Para ficção: "nessa cidade..." (gênero de lugar inventado com uma regra maluca; invente a cidade, não pergunte qual é), conto, fábula, suspense, comédia. Serve para qualquer estilo visual. `novo.js PASTA --historia` cria `historia.md`; `roteiro.js` confere.

## Escreva de trás para a frente
1. **Última frase e virada primeiro.** Se você não sabe o fim, não tem história, tem situação.
2. **Regra do mundo** em até 15 palavras, que dê para desenhar num quadro. Uma regra só, com consequência física: algo cai, cresce, some, fecha, pesa.
3. **Pista** na primeira metade, com **outra função**: piada, carinho, mania, defeito do cenário. Quem assiste tem de vê-la sem desconfiar.
4. **Prova da pista:** apague-a e reconte o final. Se ainda funciona, a pista é enfeite. Reescreva.
5. **Prazo e alguém para perder.** Hora marcada e um nome. "O mundo vai acabar" não dói; "a avó sai no barco das seis" dói.

## Estrutura
Proporções, não segundos. Estique ou corte partes para caber no tempo pedido; nunca apresse a voz.

| Trecho | O que acontece |
|---|---|
| 0 a 5% | lugar e regra, já funcionando na tela |
| 5 a 25% | escada de exemplos concretos: útil, incômodo, absurdo |
| 25 a 40% | quem conta está na contramão da regra; prazo e perda; a pista passa disfarçada |
| 40 a 65% | a saída óbvia falha, por um motivo da própria regra; piora |
| 65 a 80% | o mais perto do desastre; alguém com autoridade manda fazer o errado; escolha com custo |
| 80 a 92% | a pista resolve **pela regra**; o mundo muda de forma visível |
| 92 a 100% | alívio e a última frase, que repete a primeira com outro sentido |

Exemplo pequeno, para ver as peças (não reaproveite):
- *Regra:* nesta rua, nenhuma porta abre para quem bate por si mesmo.
- *Escada:* o carteiro entra em todas; o ladrão, em nenhuma; o dono do prédio dorme três noites na calçada.
- *Protagonista:* Nina mora sozinha e não conhece ninguém. *Prazo:* a nevasca chega às oito.
- *Pista disfarçada:* todo dia ela deixa pão para o cachorro da rua, que lambe a fechadura. Parece só ternura.
- *Tentativa:* pede ao vizinho que bata por ela; ele só bate se ela bater pela dele antes, e os dois mentem: nada abre.
- *Virada:* quase congelada, ela desiste de si e bate para o cachorro entrar. A porta abre.
- *Sem a pista:* não há por quem bater. O final morre. Passou.
- *Última frase:* "Nesta rua, nenhuma porta abre para quem bate por si. É por isso que ninguém mora sozinho."

## Rejeite antes de animar
- a regra não cabe em uma frase, ou são duas regras;
- a virada vem de sorte, poder novo, sonho ou alguém que chega e salva;
- a pista não apareceu, ou apareceu e gritou;
- a moral é dita em voz alta;
- o exemplo é abstrato ("as pessoas sofriam") em vez de coisa ("a dentista dormia de sapato");
- dá para adivinhar o fim na metade: troque a virada, não a esconda melhor.

**Voz:** primeira pessoa, presente, frases curtas, nomes e objetos. Humor seco no detalhe. Uma pausa antes da virada.

## Na tela
- **Mostre, não ilustre.** A regra acontece no primeiro quadro. A narração diz uma coisa e a imagem soma outra.
- **Elenco que ninguém espera.** Padeiro, prefeito, carteiro e avó sábia são os primeiros que aparecem na cabeça de todo mundo, e por isso cansam. Escolha ofícios e idades que nasçam da regra (a afinadora de sinos, o menino que aluga guarda-chuva, a juíza de corrida de pombo) e nomes que você ainda não usou com esta pessoa.
- **Elenco com ficha.** Silhueta, uma cor só de cada um, cabelo ou chapéu, jeito de andar. Uma função cria cada personagem e todas as cenas usam essa função: igual do começo ao fim.
- **Atuação.** Cada plano tem uma emoção lida sem som: olhar primeiro, depois cabeça, depois corpo. Quem escuta também reage.
- **Poucos lugares, muito bem feitos,** vistos de vários ângulos e horas. Detalhe que conta quem mora ali: louça de um só, bota pequena na porta.
- **Alterne escala.** Cidade do alto, duas pessoas, rosto, objeto. O objeto da pista ganha um detalhe quando parece piada e outro quando salva.
- **Multidão** nas viradas públicas; vazio para a solidão. **Cor e hora do dia** acompanham o sentimento.
- **Nada parado.** Avanço lento de câmera, poeira, gente ao fundo. Em narração corrida, o plano raramente passa de uns 4 s.
- **Legenda** curta, longe dos rostos: `legenda: { porVez: 1 }` para uma palavra por vez.
- O último plano volta ao lugar do primeiro, e algo nele mudou.

O estilo é escolha da direção de arte: história não é sinônimo de 3D. Se for 3D com bonecos: [personagens](tecnicas/personagens.md), [multidão e escala](tecnicas/multidao-e-escala.md), [cidade e casas](tecnicas/cidade-e-casas.md), [câmera](tecnicas/camera.md). Personagens sempre originais: nada de avatar de jogo, desenho ou marca.

Monte tudo com `teste-audio.js`, sem gastar. **A voz final gasta créditos da pessoa:** mostre o roteiro e a estimativa antes.
