#!/usr/bin/env node
/* Conferência obrigatória da prévia. node conferir.js PASTA
   Mede o MP4, compara legenda e roteiro, procura trecho parado, texto fora da zona segura ou em cima de outro,
   personagem cortado e sinais de vídeo genérico. Depois tira folhas de quadros do próprio MP4, em saida/conferencia/,
   e abre critica/rodada-N.md. Quem aprova é a crítica escrita de quem OLHOU as folhas (aprovar.js), não este programa. */
const fs = require('fs'),
  path = require('path'),
  { av, ajuda, sh, morre, falhou, exigeDependencias, cmd, proximo } = require('./comum');
if (!av[0]) ajuda(__filename);
exigeDependencias();
const { normalizar } = require('../motor/util'),
  { montar } = require('../motor/nucleo'),
  { varrer, revisar } = require('../motor/textos'),
  { ehLivre, montarLivre } = require('../motor/livre/livre'),
  { medidas, avisosDe } = require('../motor/medidas'),
  critica = require('../motor/critica'),
  entrega = require('../motor/entrega'),
  { medir } = require('../motor/som');

(async () => {
  const livre = ehLivre(av[0]),
    V = livre ? await montarLivre(av[0], { escala: 0.25, paginas: 2 }) : await montar(av[0]),
    S = path.join(V.pasta, 'saida'),
    mp4 = entrega.atual(V),
    dir = path.join(S, 'conferencia'),
    est = entrega.estado(V),
    rascunho = est.estado === 'rascunho';
  if (!mp4) morre(`não achei o vídeo deste projeto. Rode antes: ${cmd('video.js', V.pasta)}`);
  if (est.estado === 'aprovado' && est.sha256 === entrega.sha(mp4)) console.log('Este arquivo já está aprovado. A conferência abaixo não muda isso.');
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
    v.width === (rascunho ? 540 : 1080) &&
      v.height === (rascunho ? 960 : 1920) &&
      v.codec_name === 'h264' &&
      v.pix_fmt === 'yuv420p' &&
      v.r_frame_rate === '30/1' &&
      a.codec_name === 'aac',
    `${rascunho ? 'RASCUNHO ' : ''}${v.width}×${v.height} ${v.codec_name} ${v.pix_fmt} ${v.r_frame_rate}, áudio ${a.codec_name}`,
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
  /* no motor livre o navegador diz onde está cada letra. Texto entrando ou saindo não conta: só o que fica 0,4 s */
  const varrerLivre = async () => {
    const fora = new Map(), sobre = new Map(), ts = [], achados = [];
    for (let t = 0.05; t < V.D; t += 0.2) ts.push(t);
    let n = 0;
    await Promise.all(V.paginas.map(async p => {
      while (n < ts.length) {
        const i = n++;
        await p.avaliar(t => window.motor.quadro(t), ts[i]);
        achados[i] = revisar(await p.avaliar(() => window.motor.textos()), V.zona);
      }
    }));
    for (const [k, M] of [['fora', fora], ['sobre', sobre]])
      achados.forEach((a, i) => a[k].forEach(x => !M.has(x) && achados[i + 1] && achados[i + 2] && achados[i + 1][k].includes(x) && achados[i + 2][k].includes(x) && M.set(x, ts[i])));
    return { fora, sobre, cortado: [], decorativos: 0 };
  };
  const T = livre ? await varrerLivre() : await varrer(V),
    lst = M => [...M].map(([k, t]) => `${k} em ${t.toFixed(1)} s`).join('; ');
  add(
    'zona segura',
    !T.fora.size,
    T.fora.size ? lst(T.fora) : 'todos os textos dentro da zona, inclusive os escritos pela cena',
  );
  add('textos sobrepostos', !T.sobre.size, T.sobre.size ? lst(T.sobre) : 'nenhum');
  if (livre && V.cues.length) {
    const g = V.padroes.legenda, m = await require('../motor/livre/legivel').legendas(V, g);
    // projeto de antes das etapas só recebe o aviso
    if (isFinite(m.tam)) add('legenda no celular', !m.problemas.length || (require('../motor/etapas').usa(V.pasta) ? false : null), m.problemas.length ? `${m.problemas.slice(0, 6).join('; ')}. Mínimo: ${g.tamanho} px, peso ${g.peso}, contraste ${g.contraste}. Aumente a letra ou ponha contorno ou fundo` : `letra de ${Math.round(m.tam)} px, peso ${m.peso}, menor contraste ${m.menor.toFixed(1)}`);
  }
  if (livre) {
    const f = await V.fontesFaltando(), e = V.erros();
    add('fontes', !f.length, f.length ? `não instaladas: ${f.join(', ')}` : 'todas instaladas');
    add('erros na página', !e.length, e.length ? e.join(' | ').slice(0, 400) : 'nenhum');
  }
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

  /* ---- vídeo genérico? ---- */
  const med = medidas(mp4), avisos = avisosDe(med);
  add('sinais de vídeo genérico', avisos.length ? null : true, avisos.length ? avisos.map(([k, d]) => `${k}: ${d}`).join('; ') : `detalhe ${med.detalhe}, movimento ${med.movimento}, ${med.composicoes} composições`);

  /* ---- folhas para olhar e crítica ---- */
  const sha = entrega.sha(mp4), dados = path.join(dir, 'conferencia.json'),
    velha = fs.existsSync(dados) ? JSON.parse(fs.readFileSync(dados, 'utf8')) : {},
    mesma = velha.sha256 === sha && velha.codigos && Object.keys(velha.codigos).every(f => fs.existsSync(path.join(dir, f)));
  let codigos = velha.codigos, arq;
  if (mesma) arq = Object.keys(codigos).map(f => path.join(dir, f));
  else {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    ({ codigos, saidas: arq } = await critica.folhas(mp4, V.D, V.cenas, dir));
  }
  const ok = R.every(r => r.ok !== false), rod = critica.abrirRodada(V.pasta, sha, codigos, avisos);
  fs.writeFileSync(dados, JSON.stringify({ medicoes_ok: ok, sha256: sha, rascunho, livre, teste: V.teste, fala: V.modo, duracao: V.D, itens: R, medidas: med, avisos, codigos, aviso: 'Medições automáticas. O áudio não foi ouvido por ninguém. Medição boa não é aprovação.' }, null, 1));
  if (livre) await V.fechar();
  console.log(`\n${ok ? 'Medições sem falhas, mas isto ainda NÃO é entrega.' : 'HÁ FALHAS: corrija e renderize de novo.'} Ninguém olhou o vídeo ainda. Abra TODAS estas imagens:\n  ${arq.join('\n  ')}`);
  if (!ok) proximo('olhe as folhas, corrija cena.js e rode:', cmd('video.js', V.pasta));
  else proximo(`escreva a crítica em ${rod.arq} (como criticar: referencias/critica.md) e depois:`, cmd('aprovar.js', V.pasta));
  process.exitCode = ok ? 0 : 1;
})().catch(falhou);
