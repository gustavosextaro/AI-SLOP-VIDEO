# Conferência antes de entregar

O passo a passo de crítica e aprovação está em [critica.md](critica.md). Aqui: o que é medido e a revisão de exatidão.

`conferir.js PASTA` mede o MP4 pronto. Qualquer `FALHOU` impede a entrega.

| Item | Regra | Se falhar |
|---|---|---|
| formato | 1080×1920, H.264, yuv420p, 30 fps, AAC | renderize sem `--rapido` |
| decodificação | nenhum erro no arquivo inteiro | renderize de novo; veja espaço em disco |
| duração | igual à prevista, qualquer que seja, sem cortar a fala | renderize de novo |
| volume | -16 LUFS ±1, pico real até -1 dBTP | confira se a voz original não está distorcida |
| legenda no celular | letra de 60 px ou mais, peso 700, contraste 4,5 com o que a cerca | aumente; contorno ou fundo |
| legendas = roteiro | mesmas palavras, mesma ordem | realinhe |
| fala = roteiro | sem divergência grave pendente | a pessoa ouve e decide |
| tempo das palavras | nenhuma palavra sobre o silêncio, nem curta ou longa demais para uma boca | rode `alinhar.js` de novo ou corrija o tempo em `alinhamento.json` |
| estado da voz | conferida (aviso) ou ouvida; não conferida reprova | veja abaixo |
| trechos parados | nada parado por 1 s ou mais, nem 2,5 s com só o grão mexendo, nem tela preta | dê vida à câmera, ao personagem ou ao fundo; pausa de propósito se declara (`parada`) |
| legenda sobre rosto ou objeto | nenhuma zona declarada coberta por 0,4 s ou mais | mude o enquadramento ou `legenda.y`; sem zona declarada, vira pergunta na crítica |
| cor reservada | a cor de `reservas` não aparece antes da hora | o aviso dá o instante e o lugar. Copie o tom de um quadro pronto: cor que nunca aparece vira aviso |
| quadros repetíveis | refeitos fora de ordem, saem iguais | tire valor acumulado; tudo sai de `c.t` |
| zona segura, sobreposição | nenhum texto fora ou em cima de outro, inclusive os que a cena escreve com `k.texto` | mova `x`/`y`, encurte ou, se for só cenário, use `k.decorativo` |
| tempo de leitura | aviso quando título, rótulo ou aviso some antes de 0,5 s mais 0,3 s por palavra. Só nos modelos prontos: no motor livre, confira no olho | encurte o texto, ou deixe-o entrar antes ou sair depois |
| personagem cortado | aviso quando passa mais de 0,75 s pela metade na borda | abra a câmera ou tire-o inteiro do quadro. Personagem em 3D liso não é medido: confira no olho |
| exatidão da imagem | aviso até a tabela de `fontes.md` ser preenchida | faça a revisão abaixo |

Também viram pergunta na crítica: planos com a mesma composição, trecho quase parado e zonas não declaradas.

## Estado da voz
1. **não conferida**: ninguém comparou o áudio com o roteiro, ou ele mudou depois. Não entrega.
2. **conferida por transcrição e medição**: falta uma pessoa ouvir. Pode entregar, e **diga isso na entrega**.
3. **ouvida por uma pessoa**: só pela página de `ouvir-voz.js PASTA`, com o áudio tocado até o fim. Você nunca abre nem responde essa página no lugar dela. `--aceitar` registra ressalva e não muda para este estado.

Mexeu no áudio, o estado volta. Nivelar e ajustar pausas mantém o 2 e desfaz o 3.

## Olhar os quadros
Abra todas as folhas de `saida/conferencia/` (1 quadro por segundo, tirados do MP4) e a capa. Verifique um a um:
- o que aparece é o que está sendo dito naquele segundo;
- o objeto principal é reconhecível sem a legenda;
- rótulo aponta para a coisa certa; nada importante coberto por título ou legenda;
- nada cortado, preto, vazado, flutuando ou atravessando outro objeto;
- textos com acento correto; mãos, olhos e partes do corpo no lugar;
- o personagem é igual ao da folha aprovada e reage ao que está sendo dito ([personagem.md](personagem.md));
- nenhum elemento sobrou do exemplo do formato;

Na dúvida, amplie: `--quadros "12.4,casca+0.2"`. Corrija, renderize e confira outra vez.

## Revisão de exatidão
O desenho também afirma coisas, e nenhum script percebe quando ele mente. Para cada cena que explica algo real, escreva em `fontes.md`, na tabela "Exatidão da imagem", o que a imagem diz **sem ler o texto** e compare com a fonte. Olhe um quadro ampliado e pergunte:

- **Forma e partes:** quantas são, onde ficam, o que está ligado a quê?
- **Direção e ordem:** o que aponta, entra, sai ou vem antes?
- **Quantidade e proporção:** números, tamanhos e velocidades conferem? Se não, há `aviso: 'escala'`?
- **Causa:** o que se move é mesmo o que provoca o efeito?
- **O que falta:** alguma simplificação faz a pessoa concluir algo falso?

**Caso real: moléculas do gelo.** A narração estava certa, mas o desenho mostrava hidrogênio encostado em hidrogênio. No gelo, cada molécula de água tem um oxigênio e dois hidrogênios, e **o hidrogênio aponta para o oxigênio da vizinha**. Entre dois oxigênios vizinhos há um só hidrogênio, preso a um deles. O conjunto forma anéis de seis moléculas com um vazio no meio, e é esse vazio que faz o gelo ocupar mais espaço. Para conferir: siga cada hidrogênio e veja onde ele termina. Se encontrar outro hidrogênio, ou dois entre o mesmo par, o desenho está errado.

Não achou na fonte como a coisa é? Procure outra ou desenhe algo menos específico. Não invente o detalhe.

## O que dizer
Diga o que foi medido e o que não foi. A conferência não ouve o áudio: pronúncia, emoção e sotaque ficam para a pessoa. Margens dos aplicativos mudam: sugira ver a prévia no Instagram, TikTok ou YouTube antes de publicar, e usar `"zona": "anuncio"` em peças pagas.
