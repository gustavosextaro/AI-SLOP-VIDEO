#!/usr/bin/env node
/* Gera o vídeo de um projeto.
   node video.js PASTA --info                       marcos, cenas e legendas com tempos
   node video.js PASTA --folha [n]                  folhas de quadros rápidas, sem MP4: 30 quadros, ou 1 a cada 2 s em
                                                    vídeo longo (folha.png, folha-2.png...)
   node video.js PASTA --quadros "1.2,agua+0.3"     instantes escolhidos, ampliados (aceita marcos)
   node video.js PASTA --estilo "1.2,cena:50%,9"    quadros de estilo em tamanho cheio, para aprovar antes de animar o resto
   node video.js PASTA --capa                      só a capa, sem refazer o vídeo (motor livre)
   node video.js PASTA [--jobs N] [--rapido]        render completo: PREVIA-nome.mp4, SRT, capa e folha. Só aprovar.js tira o PREVIA
   --rapido: 540×960, para rascunho. --jobs 1 em máquinas fracas.
   Instantes aceitam marcos, partes ("nivel50:40%") e eventos de simulação ("bolas.colisao"). */
const fs = require('fs'),
  path = require('path'),
  os = require('os'),
  { spawn } = require('child_process'),
  { once } = require('events');
const { av, has, opt, ajuda, falhou, exigeDependencias, cmd, proximo } = require('./comum');
const run = (c, a) =>
  new Promise((ok, no) =>
    spawn(c, a, { stdio: ['ignore', 'inherit', 'inherit'] })
      .on('error', e => no(e.code === 'ENOENT' ? Error(`não encontrei o programa ${c}. Rode: ${cmd('preparar.js')}`) : e))
      .on('close', x => (x ? no(Error(`${path.basename(c)} saiu com código ${x}`)) : ok())),
  );
(async () => {
  if (!av[0] || av[0].startsWith('--')) ajuda(__filename);
  exigeDependencias();
  if (require('../motor/livre/livre').ehLivre(av[0])) return require('../motor/livre/render')(av[0]);
  // o 3D liso é o único que demora: rascunho e folha usam metade da resolução
  if (has('--rapido') || has('--folha')) process.env.VIDEO_RAPIDO = '1';
  if (!has('--seg')) require('../motor/fila').entrar('video.js');
  const { montar, trabalhos } = require('../motor/nucleo'),
    { createCanvas } = require('@napi-rs/canvas'),
    V = await montar(av[0]),
    { D, sup } = V,
    N = Math.round(D * 30),
    saida = path.join(V.pasta, 'saida'),
    O = f => path.join(saida, f),
    pre = V.teste ? 'TESTE-' : '';
  fs.mkdirSync(saida, { recursive: true });
  const quadro = async (t, o) => {
    await V.frame(t, o);
    const c = createCanvas(sup.W, sup.H),
      g = c.getContext('2d'),
      i = g.createImageData(sup.W, sup.H);
    i.data.set(sup.bytes());
    g.putImageData(i, 0, 0);
    return c;
  };
  const folha = async (ts, cols, w, arq) => {
    const h = (w * 16) / 9,
      c = createCanvas(cols * w, Math.ceil(ts.length / cols) * h),
      g = c.getContext('2d');
    g.imageSmoothingEnabled = sup.tipo !== 'pixel';
    for (const [i, t] of ts.entries()) {
      g.drawImage(await quadro(t), (i % cols) * w, ((i / cols) | 0) * h, w, h);
      g.fillStyle = '#000a';
      g.fillRect((i % cols) * w, ((i / cols) | 0) * h, 44, 15);
      g.fillStyle = '#fff';
      g.font = '12px sans-serif';
      g.fillText(t.toFixed(2) + 's', (i % cols) * w + 3, ((i / cols) | 0) * h + 12);
    }
    fs.writeFileSync(arq, c.toBuffer('image/png'));
    console.log(arq);
  };
  if (!has('--seg') && !has('--info') && !has('--quadros') && !has('--folha')) require('../motor/etapas').exigir(V.pasta, 'render');
  if (has('--seg')) {
    try {
      os.setPriority(10);
    } catch {}
    const i = av.indexOf('--seg'),
      [a, b] = [+av[i + 1], +av[i + 2]],
      px = sup.tipo === 'pixel',
      esc = has('--rapido') ? '540:960' : '1080:1920';
    const v = spawn(
      'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'warning',
        '-y',
        '-f',
        'rawvideo',
        '-pixel_format',
        'rgba',
        '-video_size',
        `${sup.W}x${sup.H}`,
        '-framerate',
        '30',
        '-i',
        'pipe:0',
        '-vf',
        `scale=${esc}:flags=${px ? 'neighbor' : 'lanczos'}:out_color_matrix=bt709:out_range=tv`,
        '-c:v',
        'libx264',
        '-preset',
        has('--rapido') ? 'ultrafast' : 'fast',
        '-crf',
        px ? '17' : '18',
        '-threads',
        '2',
        '-pix_fmt',
        'yuv420p',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        av[i + 3],
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    );
    for (let f = a; f < b; f++) {
      await V.frame(f / 30);
      if (!v.stdin.write(Buffer.from(sup.bytes()))) await once(v.stdin, 'drain');
    }
    v.stdin.end();
    const [c] = await once(v, 'close');
    process.exitCode = c;
    return;
  }
  console.log(
    `${V.info.titulo} (${V.modo}): ${V.modo === 'sem-fala' ? '' : `voz até ${V.fimVoz.toFixed(2)} s, `}vídeo ${D.toFixed(2)} s, ${V.cenas.length} cenas, ${V.cues.length} legendas${V.teste ? ' [TESTE SEM VOZ]' : ''}`,
  );
  const avisa = () => {
    for (const a of V.avisos) console.log('Aviso: ' + a);
  };
  if (has('--info')) {
    avisa();
    const s2 = x => x.toFixed(2).padStart(7);
    if (Object.keys(V.tempo.partes).length) {
      console.log('Partes do tempo:');
      for (const [k, p] of Object.entries(V.tempo.partes)) console.log(s2(p.a), '→', p.b.toFixed(2), k);
    }
    for (const [n, m] of Object.entries(V.sims)) {
      console.log(`Simulação ${n}: ${s2(m.a).trim()} → ${m.b.toFixed(2)}`);
      for (const [k, L] of Object.entries(m.por)) console.log(`          ${n}.${k}: ${L.length} evento(s), ${L.length > 1 ? `de ${L[0].t.toFixed(2)} a ${L.at(-1).t.toFixed(2)}` : `em ${L[0].t.toFixed(2)}`} s`);
    }
    if (Object.keys(V.tempo.marcos).length) console.log('Marcos:');
    for (const [k, m] of Object.entries(V.tempo.marcos).sort((a, b) => a[1].t - b[1].t))
      console.log(m.t.toFixed(2).padStart(7), k, `(${m.palavra})`);
    console.log('Cenas:');
    for (const c of V.cenas) console.log(c.a.toFixed(2).padStart(7), '→', c.b.toFixed(2), c.id || '');
    console.log('Legendas:');
    for (const c of V.cues) console.log(c.start.toFixed(2).padStart(7), c.lines.join(' / '));
    proximo('desenhe as cenas em cena.js e veja o conjunto com:', cmd('video.js', V.pasta, '--folha'));
    return;
  }
  if (has('--quadros')) {
    const ts = opt('--quadros', '1')
      .split(',')
      .map(s => (isNaN(s) ? V.tempo.em(s.trim()) : +s));
    await folha(ts, Math.min(ts.length, +opt('--colunas', 3)), +opt('--largura', 540), O('quadros.png'));
    avisa();
    proximo('olhe a imagem, corrija cena.js e, quando estiver bom, renderize:', cmd('video.js', V.pasta));
    return;
  }
  /* 30 quadros por folha. Vídeo longo ganha mais folhas, para nenhuma cena ficar de fora */
  const POR = 30,
    n = Math.max(1, Math.round(+opt('--folha', 0)) || Math.max(POR, Math.ceil(D / 2))),
    nome = i => O(i ? `folha-${i + 1}.png` : 'folha.png'),
    meio = [...Array(n)].map((_, i) => ((i + 0.5) * D) / n);
  for (const f of fs.readdirSync(saida)) if (/^folha(-\d+)?\.png$/.test(f)) fs.rmSync(O(f));
  if (has('--folha')) {
    for (let i = 0; i * POR < n; i++) await folha(meio.slice(i * POR, (i + 1) * POR), 6, 270, nome(i));
    avisa();
    proximo(n > POR ? 'olhe todas as folhas. Para ampliar um instante:' : 'olhe a imagem. Para ampliar um instante:', cmd('video.js', V.pasta, '--quadros', '1.2,3'), 'quando estiver bom, renderize:', cmd('video.js', V.pasta));
    return;
  }
  fs.writeFileSync(O('legendas.srt'), require('../motor/legendas').srt(V.srt));
  if (V.def.capa) {
    const c = await quadro(V.tempo.em(V.def.capa.em === undefined ? 1 : V.def.capa.em), { capa: true }),
      g = createCanvas(1080, 1920),
      x = g.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(c, 0, 0, 1080, 1920);
    fs.writeFileSync(O(pre + 'capa.png'), g.toBuffer('image/png'));
  }
  const t0 = Date.now(),
    J = Math.max(1, +opt('--jobs', trabalhos())),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'video-')),
    seg = [...Array(J)].map((_, j) => path.join(tmp, j + '.mp4')),
    mix = path.join(tmp, 'mix.m4a'),
    entrega = require('../motor/entrega'),
    mp4 = entrega.nomes(V).previa;
  try {
    console.log(`Renderizando ${N} quadros em ${J} processo(s)...`);
    await Promise.all([
      require('../motor/som').mixar({
        efeitos: V.efeitos,
        trilha: V.trilha,
        sons: V.sons,
        words: V.words,
        D,
        vozes: V.vozes,
        fala: V.modo,
        pasta: tmp,
        saida: mix,
      }),
      ...seg.map((f, j) =>
        run(process.execPath, [
          __filename,
          V.pasta,
          ...(has('--rapido') ? ['--rapido'] : []),
          '--seg',
          Math.round((N * j) / J),
          Math.round((N * (j + 1)) / J),
          f,
        ]),
      ),
    ]);
    fs.writeFileSync(path.join(tmp, 'l.txt'), seg.map((_, j) => `file '${j}.mp4'`).join('\n'));
    await run('ffmpeg', [
      '-hide_banner',
      '-loglevel',
      'warning',
      '-nostdin',
      '-y',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      path.join(tmp, 'l.txt'),
      '-i',
      mix,
      '-map',
      '0:v',
      '-map',
      '1:a',
      '-c',
      'copy',
      '-t',
      D.toFixed(4),
      '-movflags',
      '+faststart',
      mp4,
    ]);
    await run('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', mp4, '-vf', `fps=${(n / D).toFixed(5)},scale=270:-2,tile=6x5`, '-frames:v', String(Math.ceil(n / POR)), path.join(tmp, 'folha%d.png')]);
    for (let i = 0; i * POR < n; i++) if (fs.existsSync(path.join(tmp, `folha${i + 1}.png`))) fs.copyFileSync(path.join(tmp, `folha${i + 1}.png`), nome(i));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  entrega.guardarAnterior(V);
  entrega.marcarPrevia(V, mp4, has('--rapido'));
  console.log(`Pronto em ${((Date.now() - t0) / 1000).toFixed(0)} s: ${mp4}`);
  proximo('isto é uma PRÉVIA. Confira, olhe as folhas e escreva a crítica:', cmd('conferir.js', V.pasta));
})().catch(falhou);
