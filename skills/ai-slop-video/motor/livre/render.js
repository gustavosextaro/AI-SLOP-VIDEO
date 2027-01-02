/* video.js para projetos do motor livre: --info, --folha, --quadros e o render completo. */
const fs = require('fs'),
  path = require('path'),
  os = require('os'),
  { spawn } = require('child_process'),
  { once } = require('events'),
  { createCanvas, loadImage } = require('@napi-rs/canvas'),
  { montarLivre } = require('./livre'),
  { conferirDirecao, faltas } = require('./direcao'),
  { mixarPronta, doSom } = require('../som'),
  { srt } = require('../legendas'),
  { cmd, proximo, opt, has } = require('../../scripts/comum'),
  entrega = require('../entrega'),
  etapas = require('../etapas'),
  planos = require('../planos'),
  padroes = require('../padroes');

/* mais páginas nem sempre rendem mais: em 3D pesado elas disputam a placa de vídeo. Mede com quadros de verdade e fica com o melhor */
const teto = gpu => Math.max(1, Math.min(/swiftshader|llvmpipe|software/i.test(gpu || '') ? 2 : 4, Math.floor(os.cpus().length / 2), Math.floor(os.totalmem() / 2e9)));
async function melhorJ(V, mais) {
  const max = teto(V.gpu), ts = [...Array(8)].map((_, i) => ((i + 0.5) / 8) * V.D);
  let bom = 1, tempo = Infinity;
  for (let j = 1; j <= max; j++) {
    await mais(j);
    const ps = V.paginas.slice(0, j);
    await Promise.all(ps.map(p => p.quadro(ts[0])));
    let n = 0;
    const t0 = Date.now(), L = j > 1 ? [...ts, ...ts.map(t => t + 0.034)] : ts;
    await Promise.all(ps.map(async p => { while (n < L.length) await p.quadro(Math.min(V.D - 0.05, L[n++])); }));
    const q = (Date.now() - t0) / L.length;
    if (q > tempo * 0.88) break;
    (bom = j), (tempo = q);
  }
  for (const p of V.paginas.splice(bom)) await p.fechar();
  return bom;
}

async function folha(V, ts, cols, w, arq) {
  const h = Math.round((w * 16) / 9),
    c = createCanvas(cols * w, Math.ceil(ts.length / cols) * h),
    g = c.getContext('2d');
  let n = 0;
  await Promise.all(V.paginas.map(async p => {
    while (n < ts.length) {
      const i = n++, x = (i % cols) * w, y = ((i / cols) | 0) * h;
      g.drawImage(await loadImage(await p.quadro(ts[i])), x, y, w, h);
      g.fillStyle = '#000b';
      g.fillRect(x, y, 52, 17);
      g.fillStyle = '#fff';
      g.font = '12px sans-serif';
      g.fillText(ts[i].toFixed(2) + 's', x + 4, y + 13);
    }
  }));
  fs.writeFileSync(arq, c.toBuffer('image/png'));
  console.log(arq);
}

/* o mesmo instante precisa dar o mesmo quadro, venha o render de onde vier */
async function repetivel(V) {
  const p = V.paginas[0], ruins = [];
  for (const f of [0.31, 0.72]) {
    const t = Math.round(V.D * f * 30) / 30, a = await p.quadro(t);
    await p.quadro(V.D * (f > 0.5 ? 0.05 : 0.93));
    if (Buffer.compare(a, await p.quadro(t))) {
      // diferença de um ou outro ponto é da placa de vídeo; o que importa é mudança visível
      const [x, y] = await Promise.all([a, await p.quadro(t)].map(async b => {
        const c = createCanvas(108, 192), g = c.getContext('2d');
        g.drawImage(await loadImage(b), 0, 0, 108, 192);
        return g.getImageData(0, 0, 108, 192).data;
      }));
      let pior = 0;
      for (let i = 0; i < x.length; i++) pior = Math.max(pior, Math.abs(x[i] - y[i]));
      if (pior > 14) ruins.push(t.toFixed(2));
    }
  }
  // guardadas com o render: o mesmo projeto, na mesma máquina, dá as mesmas marcas
  if (!ruins.length) {
    const m = [];
    for (const f of [0.13, 0.31, 0.72]) m.push(padroes.sha(await p.quadro(Math.round(V.D * f * 30) / 30)).slice(0, 16));
    return m;
  }
  throw Error(`o quadro de ${ruins.join(' s e ')} s muda conforme o que foi desenhado antes. No motor livre tudo sai de c.t: troque valores acumulados (x += ...) por contas com c.t, ou use palco.simular`);
}

/* "cena" ou "cena:40%" além de segundos, marcos e partes */
const instante = async (V, s) => {
  if (!isNaN(s)) return +s;
  const m = s.match(/^([^:]+?)(?::([\d.]+)%)?$/), c = m && V.cenas.find(c => c.id === m[1]);
  return c && !V.partes[m[1]] && !V.marcos[m[1]] ? c.a + ((c.b - c.a) * (m[2] === undefined ? 50 : +m[2])) / 100 : V.em(s);
};
module.exports = async function render(pasta) {
  // medir tempos e olhar um quadro são parte do trabalho: aí a direção incompleta só avisa
  if (has('--info') || has('--quadros') || has('--capa')) {
    const f = faltas(pasta);
    { const a = require('../estilo-blocos').aviso(JSON.parse(fs.readFileSync(path.join(pasta, 'projeto.json'), 'utf8'))); if (a) console.log('Aviso: ' + a); }
    if (f.length) console.log(`Aviso: a direção de arte ainda está incompleta (${f.join('; ')}). A folha e o render não saem sem ela.`);
  } else {
    const bl = require('../../scripts/comum').projeto(pasta).estilo === 'blocos';
    etapas.exigir(pasta, has('--estilo') ? 'estilo' : has('--rapido') || has('--folha') ? 'critica' : 'render');
    conferirDirecao(pasta);
    if (bl && !has('--estilo') && !has('--folha')) require('../blocos').exigir(pasta, has('--rapido'));
  }
  const rapido = has('--rapido'), mini = has('--folha');
  const V = await montarLivre(pasta, { escala: rapido || mini ? 0.5 : 1, paginas: 1 }),
    saida = path.join(V.pasta, 'saida'), O = f => path.join(saida, f),
    { D } = V;
  try {
    fs.mkdirSync(saida, { recursive: true });
    const mais = async n => {
      while (V.paginas.length < n) V.paginas.push(...(await Promise.all([...Array(Math.min(2, n - V.paginas.length))].map(V.nova))));
    };
    const avisa = async () => {
      const f = await V.fontesFaltando();
      for (const e of [...V.erros(), ...(f.length ? [`fonte não instalada: ${f.join(', ')}. O texto saiu com a fonte padrão do navegador; troque em cena.js`] : [])]) console.log('Aviso: ' + e);
    };
    console.log(`Motor livre (${V.modo}): ${V.modo === 'sem-fala' ? '' : `voz até ${V.fimVoz.toFixed(2)} s, `}vídeo ${D.toFixed(2)} s, ${V.cenas.length} cena(s), ${V.cues.length} legenda(s)${V.borrao > 1 ? `, borrão de movimento ${V.borrao}` : ''}${V.teste ? ' [TESTE SEM VOZ]' : ''}`);
    if (/swiftshader|llvmpipe|software/i.test(V.gpu || '') || !V.gpu) console.log('Aviso: este computador está sem placa de vídeo para o navegador; o 3D funciona, mas demora bem mais.');
    if (has('--info')) {
      const s2 = x => x.toFixed(2).padStart(7);
      for (const [k, p] of Object.entries(V.partes)) console.log(s2(p.a), '→', p.b.toFixed(2), 'parte', k);
      for (const [k, m] of Object.entries(V.marcos).sort((a, b) => a[1].t - b[1].t)) console.log(s2(m.t), 'marco', k, `(${m.palavra})`);
      for (const c of V.cenas) console.log(s2(c.a), '→', c.b.toFixed(2), 'cena', c.id);
      for (const c of V.cues) console.log(s2(c.start), 'legenda', c.lines.join(' / '));
      await avisa();
      return proximo('desenhe em cena.js e veja o conjunto com:', cmd('video.js', V.pasta, '--folha'));
    }
    if (has('--quadros')) {
      const ts = [];
      for (const s of opt('--quadros', '1').split(',')) ts.push(await instante(V, s.trim()));
      await folha(V, ts, Math.min(ts.length, +opt('--colunas', 3)), +opt('--largura', 540), O('quadros.png'));
      await avisa();
      return proximo('olhe a imagem, corrija cena.js e veja de novo; quando o conjunto estiver forte, renderize:', cmd('video.js', V.pasta));
    }
    /* só a capa: o vídeo, a prévia e a aprovação ficam como estão */
    if (has('--capa')) {
      const { capa } = entrega.nomes(V);
      fs.writeFileSync(capa, await V.paginas[0].quadro(await V.acharCapa(), { capa: true, tipo: 'png' }));
      await avisa();
      if (V.capaDe) console.log('Capa: ' + V.capaDe);
      return proximo('abra a capa em tamanho cheio. O vídeo não foi refeito:', capa);
    }
    if (has('--estilo')) {
      const ts = [];
      for (const s of opt('--estilo', '').split(',').filter(Boolean)) ts.push(await instante(V, s.trim()));
      if (new Set(ts.map(t => t.toFixed(1))).size < 3) throw Error('escolha pelo menos 3 momentos bem diferentes, por exemplo: --estilo "1.2,praca:50%,30"');
      if (V.projeto.tipo === 'historia' && V.cenas.length > 4 && new Set(ts.map(t => (V.cenas.find(c => t >= c.a && t < c.b) || {}).id)).size < 5) throw Error('história pede pelo menos 5 quadros, cada um de uma cena: lugares, poses e rostos diferentes só se comparam assim');
      const q = [];
      for (const t of ts) { const png = await V.paginas[0].quadro(t, { tipo: 'png' }); q.push({ t, png, m: await require('../desenho').doInstante(V, V.paginas[0], t, png) }); }
      const r = await require('../desenho').avaliar(q.map(x => x.m), { pasta: V.pasta, historia: V.projeto.tipo === 'historia' });
      console.log((await require('../estilo').gravar(V.pasta, q, r)).join('\n'));
      for (const p of r.reprova) console.log(`REPROVADO, ${p.titulo}: ${p.texto}.`);
      for (const p of r.proposito) console.log(`De propósito, ${p.titulo}: ${p.motivo}`);
      if (r.reprova.length) return proximo('o desenho ainda não está no nível: corrija cena.js e tire os quadros de novo, antes de animar o resto. É de propósito? Escreva o motivo em direcao.md, como diz referencias/etapas.md.', cmd('video.js', V.pasta, '--estilo', opt('--estilo', '')));
      await avisa();
      return proximo(`abra cada imagem em tamanho cheio e preencha ${path.join(V.pasta, 'estilo.md')}. Depois:`, cmd('etapa.js', V.pasta));
    }
    const resolvidos = await planos.resolver(V.pasta, s => instante(V, s), D);
    if (resolvidos.problemas.length) {
      const m = `planos.md não bate com cena.js:\n  - ${resolvidos.problemas.slice(0, 15).join('\n  - ')}`;
      if (mini) console.log('Aviso: ' + m);
      else throw Error(m);
    }
    const POR = 30, n = Math.max(1, Math.round(+opt('--folha', 0)) || Math.max(POR, Math.ceil(D / 2))),
      nome = i => O(i ? `folha-${i + 1}.png` : 'folha.png'),
      ts = [...Array(n)].map((_, i) => ((i + 0.5) * D) / n),
      folhas = async () => {
        for (const f of fs.readdirSync(saida)) if (/^folha(-\d+)?\.png$/.test(f)) fs.rmSync(O(f));
        for (let i = 0; i * POR < n; i++) await folha(V, ts.slice(i * POR, (i + 1) * POR), 6, 270, nome(i));
      };
    if (mini) {
      await mais(Math.min(2, teto(V.gpu)));
      await folhas();
      await avisa();
      return proximo('olhe todas as folhas e compare com direcao.md. Para ampliar um instante:', cmd('video.js', V.pasta, '--quadros', '1.2,3'), 'quando estiver forte, renderize:', cmd('video.js', V.pasta));
    }

    /* ---- render completo ---- */
    const t0 = Date.now(), Nq = Math.round(D * 30), B = rapido ? 1 : V.borrao, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'video-'));
    try {
      const marcas = rapido ? null : await repetivel(V), E = V.padroes.video;
      if (V.cues.length) fs.writeFileSync(O('legendas.srt'), srt(V.cues));
      else fs.rmSync(O('legendas.srt'), { force: true });
      const { previa, capa } = entrega.nomes(V);
      fs.writeFileSync(capa, await V.paginas[0].quadro(await V.acharCapa(), { capa: true, tipo: 'png' }));
      if (V.capaDe) console.log('Capa: ' + V.capaDe);
      const cama = await V.som(), mix = path.join(tmp, 'mix.m4a'), mudo = path.join(tmp, 'v.mp4');
      const som = mixarPronta({ cama, vozes: V.vozes, D, fala: V.modo, pasta: tmp, saida: mix, ...doSom(V) });
      som.catch(() => {});
      if (V.blocos) {
        // pedaços retomáveis, um navegador por vez: cabe em computador de 8 GB
        await avisa();
        fs.writeFileSync(path.join(V.pasta, 'saida/som.json'), JSON.stringify(await som));
        await require('./partes').emPartes(V, { montar: () => montarLivre(pasta, { escala: rapido ? 0.5 : 1 }), rapido, E, saida: mudo });
      } else {
      const J = has('--jobs') ? Math.max(1, +opt('--jobs', 1)) : await melhorJ(V, mais);
      await mais(J);
      console.log(`Renderizando ${Nq} quadros${B > 1 ? ` × ${B} de borrão` : ''} em ${J} página(s) do navegador...`);
      const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(30 * B), '-i', 'pipe:0', '-vf',
        `${B > 1 ? `tmix=frames=${B},select='eq(mod(n\\,${B})\\,${B - 1})',setpts=N/30/TB,` : ''}scale=${rapido ? '540:960' : '1080:1920'}:flags=lanczos:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p`,
        '-r', '30', '-c:v', 'libx264', '-preset', rapido ? 'ultrafast' : E.preset, '-crf', String(E.crf), '-aq-mode', '3', '-maxrate', E.maxrate, '-bufsize', E.bufsize, '-threads', String(Math.max(2, Math.floor(os.cpus().length / 2))), '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', mudo], { stdio: ['pipe', 'inherit', 'inherit'] });
      const fim = once(ff, 'close'), total = Nq * B, prontos = new Map();
      let prox = 0, escrito = 0, erro = null, ult = Date.now();
      ff.on('error', e => (erro = e));
      ff.stdin.on('error', () => (erro = erro || Error('o ffmpeg parou antes da hora')));
      const escreve = async () => {
        while (prontos.has(escrito)) {
          const b = prontos.get(escrito);
          prontos.delete(escrito++);
          if (!ff.stdin.write(b)) await Promise.race([once(ff.stdin, 'drain'), fim]);
        }
        if (Date.now() - ult > 20000) {
          ult = Date.now();
          console.log(`  ${Math.round((100 * escrito) / total)}%`);
        }
      };
      let vez = Promise.resolve();
      await Promise.all(V.paginas.slice(0, J).map(async p => {
        while (prox < total && !erro) {
          if (prox - escrito > J * 6) {
            await new Promise(r => setTimeout(r, 5));
            continue;
          }
          const i = prox++;
          // borrão: fotos espalhadas por meio quadro, como o obturador de uma câmera de cinema
          const b = await p.quadro(Math.floor(i / B) / 30 + ((i % B) / B) * (0.5 / 30)).catch(e => ((erro = erro || e), null));
          if (!b) return;
          prontos.set(i, b);
          await (vez = vez.then(escreve));
        }
      }));
      ff.stdin.end();
      const [cod] = await fim;
      if (erro) throw erro;
      if (cod) throw Error(`ffmpeg saiu com código ${cod}`);
      const m = await som;
      if (m.cobertas) fs.writeFileSync(O('som.json'), JSON.stringify(m));
      await avisa();
      }
      entrega.guardarAnterior(V);
      const { sh } = require('../../scripts/comum');
      sh('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', mudo, '-i', mix, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-t', D.toFixed(4), '-movflags', '+faststart', previa]);
      console.log(`Pronto em ${((Date.now() - t0) / 1000).toFixed(0)} s: ${previa}`);
      entrega.marcarPrevia(V, previa, rapido, { planos: resolvidos.planos });
      if (!rapido) {
        const f = O('usado.json'), u = padroes.usado(V.pasta, { navegador: V.navegador, gpu: V.gpu, quadros: marcas });
        try {
          const a = JSON.parse(fs.readFileSync(f, 'utf8'));
          if (a.fonte === u.fonte && String(a.quadros) !== String(u.quadros)) console.log(`Aviso: o projeto é o mesmo do render anterior, mas a imagem saiu diferente. Mudou: ${['skill', 'navegador', 'gpu', 'node'].filter(k => a[k] !== u[k]).map(k => `${k} (${a[k]} → ${u[k]})`).join(', ') || 'nada conhecido'}.`);
        } catch {}
        fs.writeFileSync(f, JSON.stringify(u, null, 1) + '\n');
      }
      require('../memoria').anotar(V, 'prévia');
      proximo(rapido ? 'isto é um RASCUNHO em meia resolução, bom para a primeira crítica:' : 'isto é uma PRÉVIA. Confira, olhe as folhas e escreva a crítica:', cmd('conferir.js', V.pasta));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  } finally {
    await V.fechar();
  }
};
