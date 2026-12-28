---
name: guia
description: Mostra o guia de uso da skill de vídeos ai-slop-video - primeiros passos, os 10 modelos, como pedir um vídeo, conectar a voz, atualizar e resolver problemas. Use quando perguntarem como usar, por onde começar, quais modelos existem ou o que dá para fazer com a skill de vídeos.
---

# Guia de uso

1. Leia `GUIA.md`, nesta mesma pasta.
2. Rode a conferência, que não altera nada: `node "${CLAUDE_PLUGIN_ROOT}/skills/ai-slop-video/scripts/preparar.js"`. Se o Node não for encontrado, é ele que falta.
3. Responda no idioma da pessoa, em linguagem simples e curta:
   - Se ela fez uma pergunta específica, responda só a ela, com base no guia.
   - Se não, diga se o computador está pronto (ou o que falta e como instalar), explique o caminho em três passos e dê três pedidos prontos para copiar, pelo menos um deles de um modelo sem voz.
4. Só fale de ElevenLabs e transcrição se a pessoa quiser vídeo com voz.
5. Termine perguntando que vídeo ela quer criar. Não instale, crie nem grave nada antes de ela pedir.
