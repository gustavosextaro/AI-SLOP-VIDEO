# Conectar a ElevenLabs

A narração usa a conta da própria pessoa pelo plugin oficial. Não existe chave para copiar: o login acontece no navegador. Guia oficial (confira se algo mudou): https://github.com/elevenlabs/plugin/blob/main/INSTALL.md

## Já está conectado?

Veja se há ferramentas do servidor `elevenlabs` nesta sessão, ou peça para a pessoa digitar `/mcp` no Claude Code: é a lista de serviços ligados a ele. Os nomes das ferramentas mudam com o tempo: use as que aparecerem para listar vozes, gerar fala (*text to speech*), consultar o andamento e ver o saldo.

## Conectar (uma vez)

**1. Ter uma conta.** Crie em https://elevenlabs.io/app/sign-up (há plano gratuito, só para uso não comercial).

**2. Abrir o terminal**, a janela em que se digitam comandos. No Mac: Command + Espaço, escreva "Terminal" e tecle Enter. No Windows: menu Iniciar, escreva "PowerShell". Cole uma linha por vez e tecle Enter:

```sh
claude plugin marketplace add elevenlabs/plugin
claude plugin install elevenlabs@elevenlabs
claude mcp login plugin:elevenlabs:elevenlabs
```

A primeira linha diz onde está o plugin, a segunda instala e a terceira abre o navegador.

**3. Entrar na conta** no navegador e autorizar. A página avisa que já pode voltar.

**4. Recarregar:** no Claude Code, digite `/reload-plugins` ou abra uma sessão nova.

**Deu certo quando** `/mcp` mostra `elevenlabs` como conectado (*connected*) e o Claude consegue listar vozes e ver o saldo, o que não gasta crédito. Se aparecer que falta autenticar (*needs authentication*), escolha essa linha e entre na conta de novo. Os textos exatos podem mudar com a versão.

De dentro do Claude Code também funciona: `/plugin marketplace add elevenlabs/plugin`, `/plugin install elevenlabs@elevenlabs` e `/mcp` para entrar.

A pessoa faz o login. Não peça senha, código ou chave, e não grave credencial em arquivo nenhum.

## Quando não dá certo

| Situação | O que fazer |
|---|---|
| Sem conexão | Mostre os passos acima e pare, ou ofereça usar um áudio da pessoa |
| Sem ferramentas depois do login | `/reload-plugins` ou sessão nova; confira em `/mcp` |
| Créditos insuficientes | Diga quanto falta e o saldo. Ofereça roteiro menor, esperar a renovação ou áudio próprio |
| "Busy", fila ou limite | Diga que o serviço está ocupado e se houve cobrança segundo a mensagem. **Não tente de novo na mesma hora**; a pessoa decide quando |
| Erro sem explicação | Copie a mensagem. Confira se a geração foi cobrada ou concluída antes de repetir |
| Voz escolhida indisponível | Pergunte antes de usar outra |

Enquanto espera, adiante as cenas com `scripts/teste-audio.js`.

## Direitos de uso

Confira antes de publicar, porque depende do plano:

- Termos: https://elevenlabs.io/terms-of-use (para o Espaço Econômico Europeu: https://elevenlabs.io/terms-of-use-eu). Na versão de 09/10/2026, seção 1(c), quem usa de graça "may only use the Services for non-commercial purposes"; planos pagos podem usar comercialmente.
- Planos: https://elevenlabs.io/pricing. A licença comercial aparece a partir do primeiro plano pago.
- Atribuição (dar crédito à ElevenLabs): veja https://help.elevenlabs.io/hc/en-us/articles/13313564601361. Não foi possível confirmar essa regra ao escrever a skill; peça para a pessoa conferir.

Se o vídeo for para marca, cliente, anúncio ou monetização e a conta for gratuita, avise **antes** de gerar.
