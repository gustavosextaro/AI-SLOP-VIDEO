---
name: roblox
description: Cria um vídeo de história com bonecos no estilo Roblox, sempre com o mesmo visual. Use quando a pessoa digitar o comando roblox ou pedir um vídeo no estilo Roblox, tipo Roblox ou com bonecos do Roblox.
argument-hint: [a história, com as suas palavras]
---

# Vídeo no estilo Roblox

A história pedida: $ARGUMENTS

1. **Veio vazio?** Pergunte só isto e espere: "Qual é a história?" Não pergunte mais nada, e não crie nada antes da resposta.
2. Leia `${CLAUDE_PLUGIN_ROOT}/skills/ai-slop-video/SKILL.md` e siga o fluxo dela inteiro, do começo à entrega. Nela, onde está `${CLAUDE_SKILL_DIR}`, use `${CLAUDE_PLUGIN_ROOT}/skills/ai-slop-video`. O visual já está decidido: siga a parte "História em blocos".
3. Comece o projeto com o estilo travado, e o pedido com as palavras da pessoa:
   `node "${CLAUDE_PLUGIN_ROOT}/skills/ai-slop-video/scripts/novo.js" videos/NOME --blocos --estilo-blocos roblox --pedido "..."`
   Some `--fala narrado` só se ela pediu voz, e `--personagem NOME` se ela pediu o personagem fixo dela.
4. O script responde "Bonecos: estilo Roblox". Se responder outra coisa, pare e conserte antes de desenhar. **Nunca troque de estilo em silêncio.**

Ela escolhe história, elenco, cabelo, estampa, cenário, cores e câmera. Proporção, rosto, mão e luz são sempre os mesmos.

"Roblox" aqui é só o nome do estilo de boneco. Não copie personagem, logotipo, item, rosto nem jogo que exista lá: tudo é inventado e desenhado por nós.
