# História narrada

Para ficção: "nessa cidade..." (gênero de lugar inventado com uma regra maluca; invente a cidade, não pergunte qual é), conto, fábula, suspense, comédia. Serve para qualquer estilo visual. `novo.js PASTA --historia` cria `premissas.md` e `historia.md`; `roteiro.js` mede.

## Ordem de trabalho
Não pule nem inverta. Os campos de `historia.md` seguem esta ordem.

1. **Premissas** (`premissas.md`). Cinco, cada uma em uma frase: lugar + regra impossível + consequência que dá para **ver**. Escolha a que cria mais imagens e mais problemas sozinha. Recuse a que só funciona explicada.
2. **Defeito.** Quem protagoniza tem um defeito que a regra castiga. Esse mesmo defeito vai resolver a história.
3. **Virada, antes do começo.** Como a **própria regra** resolve o problema. Sem sorte, sonho, poder novo nem alguém que chega e salva.
4. **Última fala.** Escreva o golpe final antes do meio. Ele retoma a regra ou a primeira frase com outra pessoa ou outro sentido.
5. **Pistas.** Liste o que a virada e o final precisam e plante tudo na primeira metade com **outra função**: piada, carinho, mania. Apague a pista e reconte: se o final ainda funciona, ela é enfeite.
6. **Texto.** Só agora, corrido, para ser falado.
7. **Reprove e reescreva** (`reprovacao.md`). `roteiro.js` mede o que dá e abre a lista; cada item pede um trecho do texto e a prova. Reescreva pelo menos três frases. As versões ficam em `roteiro/`.
8. **Planos.** Depois da direção de arte, uma imagem para cada ideia falada.

## Batidas
Proporções, não segundos: a duração é de quem pede. O script mede onde cada uma começa; fora do lugar por mais de 10 pontos, acerte ou explique.

| Trecho | O que acontece |
|---|---|
| 0 a 4% | a regra inteira em uma frase, já acontecendo |
| 4 a 14% | três exemplos que pioram; o último é absurdo |
| 14 a 22% | protagonista e o defeito, em números e coisas |
| 22 a 34% | a pista disfarçada, o problema maior, o prazo e quem se perde |
| 34 a 42% | as saídas óbvias falham, depressa, por causa da regra |
| 42 a 58% | uma ideia, sem explicar ao público; ida a um lugar que contrasta |
| 58 a 68% | dá errado; parece perdido; silêncio |
| 68 a 82% | a virada pela regra, com a maior imagem do vídeo |
| 82 a 91% | a frase que volta com outro sentido, e o gesto que mostra a mudança |
| 91 a 100% | vida nova e o segundo golpe |

Exemplo pequeno, só para ver as peças (não reaproveite):
- *Regra:* nesta rua, nenhuma porta abre para quem bate por si mesmo.
- *Defeito:* Nina não pede nada a ninguém. *Prazo:* a nevasca chega às oito.
- *Exemplos:* o carteiro entra em todas; o ladrão, em nenhuma; o dono do prédio dorme três noites na calçada.
- *Pista disfarçada:* todo dia ela deixa pão para o cachorro da rua, que lambe a fechadura. Parece só ternura.
- *Virada:* quase congelada, ela desiste de si e bate para o cachorro entrar. A porta abre.
- *Sem a pista:* não há por quem bater. O final morre. Passou.
- *Última fala:* "Nesta rua, nenhuma porta abre para quem bate por si. É por isso que ninguém mora sozinho."

## Escrita
- Frase curta, uma ação por frase. No ponto da piada ou do susto, uma a três palavras.
- Coisa concreta e número exato: "quarenta e uma cadeiras", não "muitas cadeiras"; "a dentista dormia de sapato", não "as pessoas sofriam".
- A graça vem do fato contado a sério. Quem narra não avisa que é engraçado e não explica moral nem sentimento.
- Português falado, palavra de casa. Nome curto para quem importa; o resto é ofício ou apelido.
- A voz não descreve o que a imagem já mostra. Em cada bloco, deixe uma piada só para a imagem.
- Uma frase volta pelo menos uma vez, com outro sentido na última.
- **Silêncio se escreve:** diga em `historia.md` onde a voz para e o que se vê.
- Dá para adivinhar o fim na metade? Troque a virada; não a esconda melhor.

## Na tela
- **Mostre, não ilustre.** A regra acontece no primeiro quadro. A narração diz uma coisa e a imagem soma outra.
- **Elenco que ninguém espera.** Padeiro, prefeito, carteiro e avó sábia são os primeiros que aparecem na cabeça de todo mundo, e por isso cansam. Escolha ofícios e idades que nasçam da regra (a afinadora de sinos, o menino que aluga guarda-chuva, a juíza de corrida de pombo) e nomes que você ainda não usou com esta pessoa.
- **Elenco com ficha.** Silhueta, uma cor só de cada um, cabelo ou chapéu, jeito de andar. Uma função cria cada personagem e todas as cenas usam essa função: igual do começo ao fim.
- **Atuação.** Cada plano tem uma emoção lida sem som: olhar primeiro, depois cabeça, depois corpo. Quem escuta também reage.
- **Poucos lugares, muito bem feitos,** vistos de vários ângulos e horas. Detalhe que conta quem mora ali: louça de um só, bota pequena na porta.
- **Alterne escala.** O lugar do alto, duas pessoas, rosto, objeto. O objeto da pista ganha um detalhe quando parece piada e outro quando salva.
- **Multidão** nas viradas públicas; vazio para a solidão. **Cor e hora do dia** acompanham o sentimento.
- **Nada parado.** Avanço lento de câmera, poeira, gente ao fundo. Em narração corrida, o plano raramente passa de uns 4 s.
- **Legenda** curta, longe dos rostos: `legenda: { porVez: 1 }` para uma palavra por vez.
- **Uma cor guardada.** Escolha uma e não a use até a virada. Confira nas folhas que ela não vazou antes.
- **Elenco de objetos** (bichos, móveis, vizinhos em fila) com ordem, passo e som fixos vira personagem sem precisar de rosto.
- O último plano volta ao lugar do primeiro, e algo nele mudou. A composição que volta é **a mesma função com outro clima**, não uma cópia.

O estilo é escolha da direção de arte: história não é sinônimo de 3D. Se for 3D com bonecos: [personagens](tecnicas/personagens.md), [multidão e escala](tecnicas/multidao-e-escala.md), [cidade e casas](tecnicas/cidade-e-casas.md), [câmera](tecnicas/camera.md). Personagens sempre originais: nada de avatar de jogo, desenho ou marca.

Monte tudo com `teste-audio.js`, sem gastar. **A voz final gasta créditos da pessoa:** mostre o roteiro e a estimativa antes.
