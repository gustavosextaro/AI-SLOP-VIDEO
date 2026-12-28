#!/usr/bin/env node
/* Conferência obrigatória antes de entregar. node conferir.js PASTA
   Mede o MP4 pronto, compara legenda e roteiro, procura trechos parados, textos fora da zona segura ou em cima de
   outros (inclusive o texto que a própria cena escreveu) e personagem cortado. Depois gera folhas de quadros tiradas
   do MP4 em saida/conferencia/ para o Claude OLHAR: exatidão e beleza nenhum programa confere. */
const fs = require('fs'),
  path = require('path'),
  { av, ajuda, sh, morre, falhou, exigeDependencias, cmd, proximo } = require('./comum');
if (!av[0]) ajuda(__filename);
exigeDependencias();
const { normalizar } = require('../motor/util'),
  { montar } = require('../motor/nucleo'),
  { varrer } = require('../motor/textos'),
  { medir } = require('../motor/som');

(async () => {
  const V = await montar(av[0]),
    S = path.join(V.pasta, 'saida'),
    mp4 = path.join(S, `${V.teste ? 'TESTE-' : ''}${V.projeto.nome}.mp4`),
    dir = path.join(S, 'conferencia');
  if (!fs.existsSync(mp4)) morre(`não achei ${mp4}. Rode antes: ${cmd('video.js', V.pasta)}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const R = [],
    /* ok: true, false ou null (aviso: precisa de olho humano, não reprova) */
    add = (nome, ok, det) => {
      R.push({ nome, ok, det });
      console.log(`${ok === true ? 'ok    ' : ok === null ? 'aviso ' : 'FALHOU'} ${nome}: ${det}`);
    };

  /* ---- arquivo ---- */
  const j = JSON.parse(sh('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', mp4]).stdout),
    v = j.streams.find(s => s.codec_type === 'video') || {},
    a = j.streams.find(s => s.codec_type === 'audio') || {},
    d = +j.format.duration;
  add(
    'formato',
    v.width === 1080 &&
      v.height === 1920 &&
      v.codec_name === 'h264' &&
      v.pix_fmt === 'yuv420p' &&
      v.r_frame_rate === '30/1' &&
      a.codec_name === 'aac',
    `${v.width}×${v.height} ${v.codec_name} ${v.pix_fmt} ${v.r_frame_rate}, áudio ${a.codec_name}`,
  );
  const dec = sh('ffmpeg', ['-v', 'error', '-nostdin', '-i', mp4, '-f', 'null', '-']).stderr.trim();
  add('decodificação', !dec, dec ? dec.slice(0, 200) : 'arquivo inteiro sem erros');
  add(
    'duração',
    Math.abs(d - V.D) < 0.08 && d >= V.fimVoz,
    `${d.toFixed(2)} s (previsto ${V.D.toFixed(2)}${V.fimVoz ? `, fala até ${V.fimVoz.toFixed(2)}` : ''})`,
  );
  const m = await medir(mp4),
    mudo = !isFinite(m.lufs) || m.lufs < -60;
  if (mudo && V.modo === 'sem-fala')
    add('volume', null, 'vídeo sem nenhum som. Se não foi de propósito, ponha trilha ou efeitos');
  else
    add(
      'volume',
      Math.abs(m.lufs + 16) <= 1 && m.pico <= -1,
      `${m.lufs} LUFS (alvo -16 ±1), pico real ${m.pico} dBTP (máx. -1)`,
    );

  /* ---- texto e fala ---- */
  const palavras = s =>
    s
      .replace(/\[[^\]]*\]/g, ' ')
      .split(/\s+/)
      .map(normalizar)
      .filter(Boolean);
  if (!V.cues.length) add('legendas = roteiro', null, 'sem frases: o SRT descreve os títulos da tela');
  else {
    const srt = fs
        .readFileSync(path.join(S, 'legendas.srt'), 'utf8')
        .split('\n')
        .filter(l => l && !/^\d+$/.test(l) && !l.includes('-->'))
        .join(' '),
      x = palavras(srt),
      // com a cena no comando, a ordem é a do vídeo, não a do arquivo
      y = V.modo === 'narrado' ? palavras(V.roteiro) : V.cues.flatMap(c => palavras(c.lines.join(' '))),
      total = palavras(V.roteiro).length,
      dif = x.findIndex((w, i) => w !== y[i]),
      ok = x.length === y.length && x.length === total && dif < 0;
    add(
      'legendas = roteiro',
      ok,
      ok
        ? `${x.length} palavras iguais`
        : `diferença na palavra ${dif < 0 ? Math.min(x.length, total) + 1 : dif + 1}: "${x[dif]}" × "${y[dif]}"`,
    );
  }
  if (V.modo === 'sem-fala') add('fala = roteiro', true, 'vídeo sem fala: nada a comparar');
  else if (V.teste) add('fala = roteiro', null, 'TESTE SEM VOZ: nada a comparar; não é entrega');
  else {
    const f = path.join(V.pasta, 'audio/fidelidade.json'),
      q = fs.existsSync(f) && JSON.parse(fs.readFileSync(f));
    if (!q) add('fala = roteiro', false, 'sem fidelidade.json: rode scripts/alinhar.js');
    else
      add(
        'fala = roteiro',
        !q.revisar || !!q.aceito,
        q.aceito
          ? `revisado: ${q.aceito}`
          : q.revisar
            ? 'divergências por revisar em audio/fidelidade.json'
            : `${q.palavras} palavras, ${q.divergencias.length} divergência(s) leve(s)`,
      );
  }

  /* ---- imagem ---- */
  const fz = sh('ffmpeg', [
      '-hide_banner',
      '-nostdin',
      '-i',
      mp4,
      '-vf',
      'freezedetect=n=-66dB:d=1,blackdetect=d=0.3:pix_th=0.05',
      '-an',
      '-f',
      'null',
      '-',
    ]).stderr,
    par = [...fz.matchAll(/freeze_start: ([\d.]+)/g)].map(x => +x[1]),
    pre = [...fz.matchAll(/black_start:([\d.]+)/g)].map(x => +x[1]);
  add(
    'trechos parados',
    !par.length && !pre.length,
    par.length || pre.length
      ? `parado em ${par.join(', ') || '-'} s; preto em ${pre.join(', ') || '-'} s`
      : 'nenhum trecho parado (≥1 s) ou preto',
  );
  const T = await varrer(V),
    lst = M => [...M].map(([k, t]) => `${k} em ${t.toFixed(1)} s`).join('; ');
  add(
    'zona segura',
    !T.fora.size,
    T.fora.size ? lst(T.fora) : 'todos os textos dentro da zona, inclusive os escritos pela cena',
  );
  add('textos sobrepostos', !T.sobre.size, T.sobre.size ? lst(T.sobre) : 'nenhum');
  if (T.decorativos)
    add(
      'textos decorativos',
      null,
      `até ${T.decorativos} por quadro fora da conta (k.decorativo): veja se nenhum precisa ser lido`,
    );
  if (T.cortado.length)
    add(
      'personagem cortado',
      null,
      `pela borda em ${T.cortado.map(([x, y]) => `${x.toFixed(1)}–${y.toFixed(1)} s`).join(', ')}. Abra a câmera ou tire o personagem do plano`,
    );
  const fontes = path.join(V.pasta, 'fontes.md'),
    revisao = fs.existsSync(fontes) && fs.readFileSync(fontes, 'utf8').split(/^## Exatid.*$/m)[1],
    linhas = revisao ? revisao.split('\n').filter(l => /^\|/.test(l) && !/^\|[\s|:-]+$/.test(l)).length - 1 : 0;
  add(
    'exatidão da imagem',
    linhas > 0 ? true : null,
    linhas > 0
      ? `${linhas} cena(s) revisada(s) em fontes.md`
      : 'ainda não revisada. Compare o que cada desenho afirma com a fonte e anote em fontes.md (referencias/conferencia.md)',
  );

  /* ---- quadros para olhar ---- */
  sh('ffmpeg', [
    '-v',
    'error',
    '-nostdin',
    '-y',
    '-i',
    mp4,
    '-vf',
    'fps=1,scale=300:-2,tile=4x3:padding=6',
    path.join(dir, 'quadros-%02d.png'),
  ]);
  const arq = fs
      .readdirSync(dir)
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true })) // vídeo longo passa de 99 folhas
      .map(f => path.join(dir, f)),
    ok = R.every(r => r.ok !== false);
  fs.writeFileSync(
    path.join(dir, 'conferencia.json'),
    JSON.stringify(
      {
        aprovado_automatico: ok,
        teste: V.teste,
        fala: V.modo,
        itens: R,
        quadros: arq.map(f => path.basename(f)),
        aviso: 'Medições automáticas. O áudio não foi ouvido por ninguém; os quadros precisam ser olhados.',
      },
      null,
      1,
    ),
  );
  console.log(
    `\n${ok ? 'Medições aprovadas.' : 'HÁ FALHAS: corrija e renderize de novo.'} Agora OLHE os quadros (1 por segundo, tirados do MP4):\n  ${arq.join('\n  ')}`,
  );
  if (!ok) proximo('corrija cena.js e rode:', cmd('video.js', V.pasta));
  else if (V.teste)
    proximo(
      'olhe os quadros. Isto é um TESTE: para entregar, siga referencias/narracao.md e rode',
      cmd('alinhar.js', V.pasta, '--audio', 'ARQUIVO'),
    );
  else proximo(`olhe os quadros, preencha a exatidão em ${fontes} e entregue ${mp4}`);
  process.exitCode = ok ? 0 : 1;
})().catch(falhou);
