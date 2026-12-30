---
name: guia
description: Mostra o guia de uso da skill de vídeos ai-slop-video - primeiros passos, o que dá para pedir, exemplos, criar um personagem, conectar a voz, atualizar e resolver problemas. Use quando perguntarem como usar, por onde começar, quais estilos existem ou o que dá para fazer com a skill de vídeos.
---

# Guia de uso

1. Leia `GUIA.md`, nesta mesma pasta.
2. Rode a conferência, que não altera nada: `node "${CLAUDE_PLUGIN_ROOT}/skills/ai-slop-video/scripts/preparar.js"`. Se o comando rodar e responder que o Node não existe, é ele que falta.
   - **Se você não puder rodar comandos** (sem terminal, ou sem autorização), diga só que não foi possível conferir o computador e mostre o comando para a pessoa rodar. Não procure programas no disco nem conclua que falta algo ou que o computador não está pronto.
3. Responda no idioma da pessoa, em linguagem simples e curta:
   - Se ela fez uma pergunta específica, responda só a ela, com base no guia.
   - Se não, diga o resultado da conferência (pronto, o que falta e como instalar, ou que não foi possível conferir), explique o caminho em três passos e dê três pedidos prontos para copiar, de estilos bem diferentes entre si e sem voz.
4. Só fale de ElevenLabs e transcrição se a pessoa quiser vídeo com voz.
5. Termine perguntando que vídeo ela quer criar. Não instale, crie nem grave nada antes de ela pedir.
