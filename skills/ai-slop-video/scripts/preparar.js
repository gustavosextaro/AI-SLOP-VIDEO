#!/usr/bin/env node
/* Confere o que falta para usar a skill, em dois grupos: o obrigatório e o que só faz falta com voz real.
   Não instala nada sem os sinalizadores abaixo.
   node preparar.js                       confere; termina bem se o obrigatório estiver pronto
   node preparar.js --voz                 antes de narrar: exige também o grupo da voz
   node preparar.js --instalar            instala as bibliotecas de desenho e as fontes na pasta pessoal (~/.ai-slop-video, cerca de 75 MB)
   node preparar.js --baixar-modelo small baixa o modelo de transcrição (base 142 MB, small 466 MB) */
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  { spawnSync } = require('child_process'),
  { RAIZ, PESSOAL, LIB, has, opt, existe, MODELOS, whisper, morre, falhou, cmd, proximo, copiar } = require('./comum');
const so = { darwin: 'mac', win32: 'win' }[process.platform] || 'linux';
const COMO = {
  node: {
    mac: 'brew install node   (ou o instalador de https://nodejs.org)',
    win: 'winget install OpenJS.NodeJS.LTS',
    linux: 'use o pacote da sua distribuição ou https://nodejs.org (versão 18 ou mais nova)',
  },
  ffmpeg: {
    mac: 'brew install ffmpeg   (sem Homebrew? instale antes em https://brew.sh)',
    win: 'winget install Gyan.FFmpeg   (depois feche e abra o terminal)',
    linux: 'sudo apt install ffmpeg   (Debian/Ubuntu) ou sudo dnf install ffmpeg',
  },
  whisper: {
    mac: 'brew install whisper.cpp',
    win: `baixe whisper-bin-x64.zip da versão mais recente que tenha arquivos em https://github.com/ggml-org/whisper.cpp/releases e extraia para ${path.join(MODELOS, 'whisper')} (whisper-cli.exe e as .dll juntos)`,
    linux: `baixe whisper-bin-ubuntu-x64.tar.gz em https://github.com/ggml-org/whisper.cpp/releases e extraia para ${path.join(MODELOS, 'whisper')}, ou compile: cmake -B build && cmake --build build -j --config Release. Se ficar em outro lugar, defina WHISPER_CLI com o caminho do executável`,
  },
};
// somas publicadas pelo Hugging Face para os arquivos do whisper.cpp
const SHA = {
  small: '1be3a9b2063867b937e64e2ec7483364a79917e157fa98c5d94b5c1fffea987b',
  base: '60ed5bc3dd14eea856493d334349b405782ddcaf0028d4b5df4088345fba2efe',
};
(async () => {
  if (has('--instalar')) {
    console.log('Instalando as bibliotecas de desenho (Three.js, canvas, física) e 21 famílias de fontes, todas de licença livre...');
    /* fora da pasta da skill, para continuar valendo depois de atualizar */
    fs.mkdirSync(PESSOAL, { recursive: true });
    for (const f of ['package.json', 'package-lock.json']) copiar(path.join(RAIZ, f), path.join(PESSOAL, f));
    const r = spawnSync('npm', ['ci', '--no-audit', '--no-fund'], {
      cwd: PESSOAL,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    if (r.error || r.status) morre('a instalação falhou. Confira a internet e se o comando npm existe (vem com o Node)');
  }
  if (has('--baixar-modelo')) {
    const m = opt('--baixar-modelo', 'small');
    if (!SHA[m]) morre('modelos aceitos: base, small');
    const alvo = path.join(MODELOS, `ggml-${m}.bin`);
    if (!fs.existsSync(alvo)) {
      fs.mkdirSync(MODELOS, { recursive: true });
      console.log(`Baixando ggml-${m}.bin para ${MODELOS}...`);
      const r = await fetch(`https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-${m}.bin`);
      if (!r.ok) morre(`download falhou (HTTP ${r.status})`);
      const h = crypto.createHash('sha256'),
        w = fs.createWriteStream(alvo + '.parcial');
      for await (const b of r.body) {
        h.update(b);
        if (!w.write(b)) await new Promise(k => w.once('drain', k));
      }
      await new Promise(k => w.end(k));
      if (h.digest('hex') !== SHA[m]) {
        fs.rmSync(alvo + '.parcial');
        morre('arquivo baixado não confere com a soma esperada; tente de novo');
      }
      fs.renameSync(alvo + '.parcial', alvo);
    }
  }
  const falta = { obrigatorio: [], voz: [] };
  let grupo = 'obrigatorio';
  const ok = (n, v) => console.log(`  ok     ${n}${v ? ' — ' + v : ''}`),
    nao = (n, c) => {
      falta[grupo].push(n);
      console.log(`  ${grupo === 'voz' && !has('--voz') ? 'depois' : 'FALTA '} ${n}\n         ${c}`);
    };

  console.log('Obrigatório para qualquer vídeo:');
  +process.versions.node.split('.')[0] >= 18 ? ok('Node', process.version) : nao('Node 18+', COMO.node[so]);
  const f = existe('ffmpeg', ['-version']),
    p = existe('ffprobe', ['-version']),
    enc = f && existe('ffmpeg', ['-hide_banner', '-encoders']).stdout;
  if (!f || !p) nao('FFmpeg', COMO.ffmpeg[so]);
  else if (/libx264/.test(enc)) ok('FFmpeg', f.stdout.split(' ').slice(2, 3)[0]);
  else nao('FFmpeg com libx264', COMO.ffmpeg[so]);
  const nav = require('../motor/livre/navegador'), exe = nav.achar();
  exe ? ok('navegador que desenha os vídeos', exe) : nao('Chrome, Edge ou Chromium, que desenha os vídeos', nav.comoInstalar());
  let dep = true;
  try {
    require(LIB);
    dep = fs.existsSync(path.join(PESSOAL, 'node_modules', 'three'));
  } catch {
    dep = false;
  }
  /* uma versão nova da skill pode pedir uma biblioteca mais nova que a já instalada */
  const pede = f => JSON.stringify((fs.existsSync(f) && JSON.parse(fs.readFileSync(f, 'utf8')).dependencies) || null),
    velha = dep && fs.existsSync(path.join(PESSOAL, 'package.json')) && pede(path.join(PESSOAL, 'package.json')) !== pede(path.join(RAIZ, 'package.json'));
  dep && !velha ? ok('bibliotecas de desenho e fontes', path.join(PESSOAL, 'node_modules')) : nao(velha ? 'versão nova das bibliotecas de desenho' : 'bibliotecas de desenho e fontes', cmd('preparar.js', '--instalar'));

  grupo = 'voz';
  console.log('\nSó com voz real (vídeo sem fala e teste sem voz não usam):');
  const w = whisper();
  w ? ok('whisper.cpp', w) : nao('whisper.cpp, que descobre o instante de cada palavra', COMO.whisper[so]);
  const ms = fs.existsSync(MODELOS) ? fs.readdirSync(MODELOS).filter(x => /^ggml-.*\.bin$/.test(x)) : [];
  if (ms.length) ok('modelo de transcrição', ms.join(', '));
  else nao('modelo de transcrição', `${cmd('preparar.js', '--baixar-modelo', 'small')}   (466 MB; "base" tem 142 MB e erra mais)`);
  console.log('  info   a conexão com a ElevenLabs é conferida pelo Claude: referencias/conexao-elevenlabs.md');

  console.log(`\nPasta pessoal (não muda ao atualizar a skill): ${PESSOAL}`);
  if (dep) console.log(`Nos modelos prontos, o render vai usar ${require('../motor/nucleo').trabalhos()} processo(s) nesta máquina.`);
  if (falta.obrigatorio.length || (has('--voz') && falta.voz.length)) {
    console.log(`\nFalta: ${[...falta.obrigatorio, ...(has('--voz') ? falta.voz : [])].join('; ')}. Instale e rode de novo.`);
    process.exitCode = 1;
    return;
  }
  console.log(falta.voz.length ? '\nPronto para criar e testar sem voz. O grupo da voz pode ficar para a hora de narrar.' : '\nTudo pronto.');
  proximo('crie o projeto:', cmd('novo.js', 'videos/NOME', '--pedido', 'o que a pessoa pediu'));
})().catch(falhou);
