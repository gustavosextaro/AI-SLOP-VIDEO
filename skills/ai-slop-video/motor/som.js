/* Trilha e efeitos sintetizados por código (nenhum áudio de terceiros), sempre abaixo da voz.
   Efeito em cena: { som:'pop', em:'agua+0.2', f:620, g:1 } — f, dur e g (ganho) são opcionais.
   Trilha: nome de um preset ou objeto {bpm, prog:[[nota grave,[intervalos]]...], timbre, bumbo, chocalho, baixo}. */
const fs = require('fs'),
  path = require('path'),
  { spawn, spawnSync } = require('child_process');
const SR = 48000,
  TAU = Math.PI * 2,
  CAMA_LU = 18,
  ALVO = -16.1;
const TRILHAS = {
  curiosa: {
    bpm: 112,
    prog: [
      [45, [0, 3, 7, 10]],
      [41, [0, 4, 7, 11]],
      [48, [0, 4, 7, 9]],
      [43, [0, 4, 7, 9]],
    ],
    timbre: 'marimba',
  },
  aventura: {
    bpm: 126,
    prog: [
      [48, [0, 4, 7, 12]],
      [43, [0, 4, 7, 11]],
      [45, [0, 3, 7, 10]],
      [41, [0, 4, 7, 9]],
    ],
    timbre: 'flauta',
  },
  alegre: {
    bpm: 120,
    prog: [
      [48, [0, 4, 7, 9]],
      [45, [0, 3, 7, 10]],
      [50, [0, 3, 7, 10]],
      [43, [0, 4, 7, 10]],
    ],
    timbre: 'marimba',
  },
  calma: {
    bpm: 78,
    prog: [
      [48, [0, 4, 7, 11]],
      [45, [0, 3, 7, 10]],
      [41, [0, 4, 7, 11]],
      [43, [0, 5, 7, 12]],
    ],
    timbre: 'sino',
    bumbo: 0,
    chocalho: 0,
  },
  tensa: {
    bpm: 96,
    prog: [
      [45, [0, 3, 7, 8]],
      [44, [0, 4, 7, 11]],
      [45, [0, 3, 7, 10]],
      [40, [0, 4, 7, 10]],
    ],
    timbre: 'grave',
    chocalho: 0.5,
  },
  nenhuma: null,
};
const TIMBRES = {
  marimba: (f, t) =>
    (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * 4 * f * t) * Math.exp(-t * 40)) *
    Math.exp(-t * 13) *
    Math.min(1, t * 500),
  sino: (f, t) =>
    (Math.sin(TAU * f * t) + 0.25 * Math.sin(TAU * 2.76 * f * t) * Math.exp(-t * 9)) *
    Math.exp(-t * 5) *
    Math.min(1, t * 400),
  flauta: (f, t) =>
    (Math.sin(TAU * f * t + 0.25 * Math.sin(TAU * 5.5 * t)) + 0.18 * Math.sin(TAU * 2 * f * t)) *
    Math.exp(-t * 7) *
    Math.min(1, t * 60) *
    1.1,
  grave: (f, t) =>
    (Math.sin(((TAU * f) / 2) * t) + 0.35 * Math.sin(TAU * f * 1.5 * t)) * Math.exp(-t * 8) * Math.min(1, t * 200),
};
/* cada efeito recebe ({ruido, tom}, início em s, opções) */
const SONS = {
  whoosh: ({ ruido }, t, o) => {
    const d = o.dur || 0.5;
    ruido(t - d * 0.45, d, 0.55, 0.02, 0.16);
  },
  pop: ({ tom }, t, o) => tom(t, o.f || 620, (o.f || 620) * 1.5, 0.09, 0.05),
  tique: ({ tom }, t, o) => tom(t, o.f || 1100, (o.f || 1100) * 0.8, 0.05, 0.03),
  sino: ({ tom }, t, o) => {
    const f = o.f || 784;
    tom(t, f, f, 0.55, 0.035);
    tom(t + 0.07, f * 1.5, f * 1.5, 0.6, 0.028);
  },
  estalo: ({ tom, ruido }, t, o) => {
    ruido(t, 0.06, 0.5, 0.6, 0.3, p => (1 - p) ** 3);
    tom(t, o.f || 900, 220, 0.07, 0.09, 0.5);
  },
  impacto: ({ tom, ruido }, t) => {
    tom(t, 180, 60, 0.2, 0.14);
    ruido(t, 0.12, 0.3, 0.3, 0.05, p => (1 - p) ** 2);
  },
  explosao: ({ tom, ruido }, t) => {
    ruido(t, 0.9, 0.9, 0.35, 0.02, p => (1 - p) ** 2.5);
    tom(t, 130, 38, 0.55, 0.22);
    tom(t, 1400, 300, 0.06, 0.1, 0.6);
  },
  subida: ({ tom, ruido }, t, o) => {
    const d = o.dur || 1;
    tom(t, 160, 640, d, 0.035, 0.6, p => p * (1 - p ** 12));
    ruido(t, d, 0.22, 0.03, 0.3, p => p * p * (1 - p ** 12));
  },
  tremor: ({ tom }, t, o) => {
    const d = o.dur || 0.8;
    for (let i = 0; i < d * 14; i++) tom(t + i / 14, 95, 62, 0.08, 0.06);
  },
  bolhas: ({ tom }, t, o) => {
    const d = o.dur || 1;
    for (let i = 0; i < d * 9; i++)
      tom(t + i / 9 + ((i * 7) % 5) * 0.012, 420 + ((i * 137) % 380), 800 + ((i * 137) % 500), 0.05, 0.028);
  },
  chiado: ({ ruido }, t, o) => ruido(t, o.dur || 1, 0.16, 0.5, 0.5, p => Math.min(1, p * 8, (1 - p) * 8)),
  agua: ({ ruido }, t, o) => ruido(t, o.dur || 1, 0.3, 0.22, 0.3, p => Math.min(1, p * 8, (1 - p) * 8)),
  mola: ({ tom }, t) => tom(t, 240, 520, 0.22, 0.08, 0.5),
  queda: ({ tom }, t, o) => tom(t, 700, 180, o.dur || 0.4, 0.05, 0.2),
  passo: ({ tom }, t) => tom(t, 150, 80, 0.07, 0.08),
  erro: ({ tom }, t) => {
    tom(t, 196, 185, 0.16, 0.06, 1);
    tom(t + 0.13, 147, 139, 0.24, 0.06, 1);
  },
  acerto: ({ tom }, t) => {
    tom(t, 523, 523, 0.12, 0.05, 0.3);
    tom(t + 0.1, 784, 784, 0.3, 0.05, 0.3);
  },
  alerta: ({ tom }, t) => {
    tom(t, 587, 587, 0.14, 0.045, 0.8);
    tom(t + 0.2, 587, 587, 0.14, 0.045, 0.8);
  },
  escrita: ({ ruido }, t, o) => {
    const d = o.dur || 0.6;
    for (let i = 0; i < d * 12; i++) ruido(t + i / 12, 0.06, 0.16, 0.5, 0.7);
  },
};
function wav(pcm) {
  const h = Buffer.alloc(44);
  h.write('RIFF');
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24);
  h.writeUInt32LE(SR * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}
const ff = a =>
  new Promise((ok, no) => {
    const p = spawn('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...a]);
    let s = '';
    p.stderr.on('data', d => (s += d));
    p.on('error', no);
    p.on('close', c => (c ? no(Error(s.slice(-1500))) : ok(s)));
  });
const lufs = s => +s.match(/I:\s+(-?[\d.]+|-inf) LUFS(?![\s\S]*I:\s)/)[1],
  pico = s => +s.match(/True peak:[\s\S]*?Peak:\s+(-?[\d.]+|-inf)/)[1];
const medir = async (f, pre = '') => {
  const s = await ff(['-i', f, '-af', pre + 'ebur128=peak=true', '-f', 'null', '-']);
  return { lufs: lufs(s), pico: pico(s) };
};

/* amostras de um arquivo de áudio qualquer, em mono 48 kHz */
function ler(f) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', f, '-ar', SR, '-ac', '1', '-f', 's16le', '-'], { maxBuffer: 1 << 28 });
  if (r.error || r.status) throw Error(`não consegui ler ${f}: ${r.error ? r.error.code : r.stderr}`);
  return r.stdout;
}

/* fala: 'narrado' → trilha bem abaixo da voz; 'pouca-fala' → trilha sobe quando ninguém fala; 'sem-fala' → só trilha e efeitos.
   vozes: [{arquivo, t}], cada uma entrando no instante t */
async function mixar({ efeitos, trilha, sons = {}, words, D, vozes = [], fala = 'narrado', pasta, saida }) {
  const N = Math.ceil(D * SR),
    fx = new Float32Array(N),
    mu = new Float32Array(N);
  let sd = 44;
  const rnd = () => {
    sd = (Math.imul(sd, 1664525) + 1013904223) | 0;
    return (sd >>> 0) / 2147483648 - 1;
  };
  const add = (b, at, d, g, f) => {
    const a = Math.round(at * SR),
      n = Math.round(d * SR);
    for (let i = 0; i < n; i++) {
      const k = a + i,
        v = f(i / SR, i / n);
      if (k >= 0 && k < N) b[k] += g * v;
    }
  };
  const caixa = G => ({
    ruido: (at, d, g, c0, c1, env = p => Math.sin(Math.PI * p) ** 2) => {
      let l = 0,
        h = 0;
      add(fx, at, d, g * G, (t, p) => {
        const c = c0 + (c1 - c0) * p,
          x = rnd();
        l += c * (x - l);
        h += c * 0.25 * (l - h);
        return (l - h) * env(p);
      });
    },
    tom: (at, f0, f1, d, g, w = 0, env = p => Math.exp(-p * 4.5)) => {
      let ph = 0;
      add(fx, at, d, g * G, (t, p) => {
        ph += (TAU * (f0 + (f1 - f0) * p)) / SR;
        return (Math.sin(ph) + (w * Math.sin(ph * 3)) / 3) * env(p) * Math.min(1, t * 300);
      });
    },
  });
  const todos = { ...SONS, ...sons };
  for (const e of efeitos) {
    if (!todos[e.som]) throw Error(`efeito "${e.som}" não existe. Disponíveis: ${Object.keys(todos).join(', ')}`);
    todos[e.som](caixa(e.g === undefined ? 1 : e.g), e.t, e);
  }
  if (typeof trilha === 'string' && !(trilha in TRILHAS))
    throw Error(`trilha "${trilha}" não existe. Disponíveis: ${Object.keys(TRILHAS).join(', ')}`);
  const T = typeof trilha === 'string' ? TRILHAS[trilha] : trilha;
  if (T) {
    const bt = 60 / T.bpm,
      hz = m => 440 * 2 ** ((m - 69) / 12),
      nB = Math.floor((D - 0.9) / bt),
      tim = TIMBRES[T.timbre] || TIMBRES.marimba,
      bu = T.bumbo === undefined ? 1 : T.bumbo,
      ch = T.chocalho === undefined ? 1 : T.chocalho,
      ba = T.baixo === undefined ? 1 : T.baixo;
    for (let q = 0; q < nB * 2; q++) {
      const at = (q * bt) / 2,
        bar = Math.floor(q / 8),
        [r, ac] = T.prog[bar % T.prog.length],
        e = q % 8;
      if ([0, 3, 6].includes(e)) {
        const f = hz(r);
        add(
          mu,
          at,
          0.34,
          0.16 * ba,
          (t, p) =>
            (Math.sin(TAU * f * t) + 0.25 * Math.sin(TAU * 2 * f * t)) * Math.exp(-p * 3) * Math.min(1, t * 200),
        );
      }
      if ([0, 2, 3, 5, 7].includes(e) || (bar % 2 && e === 6)) {
        const f = hz(r + 24 + ac[(q * 3 + bar) % ac.length]);
        add(mu, at, 0.5, 0.07, t => tim(f, t));
      }
      if (e % 4 === 0 && bu)
        add(
          mu,
          at,
          0.13,
          0.2 * bu,
          (t, p) => Math.sin(TAU * (48 * t + 2.2 * (1 - Math.exp(-t * 38)))) * Math.exp(-p * 4),
        );
      let l = 0;
      if (e % 2 && ch)
        add(mu, at, 0.05, 0.035 * ch, (t, p) => {
          const x = rnd(),
            y = x - l;
          l = x;
          return y * (1 - p) ** 2;
        });
    }
    for (const m of T.prog[0][1])
      add(
        mu,
        Math.min(nB * bt, D - 1),
        1,
        0.04,
        t => Math.sin(TAU * hz(T.prog[0][0] + 12 + m) * t) * Math.exp(-t * 4) * Math.min(1, t * 300),
      );
  }
  // a trilha abaixa quando há voz
  const baixo = fala === 'pouca-fala' ? 0.16 : 0.5;
  const pcm = Buffer.alloc(N * 2);
  let g = 1,
    k = 0,
    tot = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    while (k < words.length && words[k].end + 0.12 < t) k++;
    const v = k < words.length && t > words[k].start - 0.06;
    g += ((v ? 0.5 : 1) - g) * (v ? 0.0009 : 0.00012);
    const f = Math.min(1, i / 2400, (N - i) / (SR * 0.6)),
      x = (mu[i] * 0.85 * g + fx[i] * 0.85 * (0.55 + 0.45 * g)) * f;
    tot += x * x;
    pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x)) * 32767), i * 2);
  }
  const cama = path.join(pasta, 'cama.wav');
  fs.writeFileSync(cama, wav(pcm));
  const LIM =
    'aresample=192000,alimiter=limit=0.78:level=false:attack=3:release=60,aresample=48000,pan=stereo|c0=c0|c1=c0';
  // todas as falas num arquivo só, cada uma no seu instante
  const voz = path.join(pasta, 'voz.wav');
  if (vozes.length) {
    const b = Buffer.alloc(N * 2);
    for (const { arquivo, t } of vozes) ler(arquivo).copy(b, Math.max(0, Math.round(t * SR)) * 2);
    fs.writeFileSync(voz, wav(b));
  }
  let gv = 6;
  if (vozes.length) {
    for (let i = 0; i < 3; i++) gv += ALVO - (await medir(voz, `highpass=f=75,volume=${gv}dB,${LIM},`)).lufs;
    if (!isFinite(gv)) throw Error('a voz está muda: não dá para calibrar o volume');
  }
  const abaixo = { narrado: CAMA_LU, 'pouca-fala': 4, 'sem-fala': 0 }[fala];
  let gc = -90;
  if (tot > 1e-6) {
    if (vozes.length) gc = ALVO - abaixo - (await medir(cama, 'pan=stereo|c0=c0|c1=c0,')).lufs;
    else {
      gc = 0;
      for (let i = 0; i < 3; i++) gc += ALVO - (await medir(cama, `volume=${gc}dB,${LIM},`)).lufs;
    }
    if (!isFinite(gc)) gc = -90;
  }
  const junta = async geral =>
    ff([
      ...(vozes.length ? ['-i', voz] : []),
      '-i',
      cama,
      '-filter_complex',
      (vozes.length
        ? `[0]aresample=48000,highpass=f=75,volume=${gv}dB,apad[v];[1]volume=${gc}dB[c];[v][c]amix=inputs=2:normalize=0:duration=longest,`
        : `[0]volume=${gc}dB,`) + `volume=${geral}dB,${LIM},atrim=0:${D}[o]`,
      '-map',
      '[o]',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      saida,
    ]);
  await junta(0);
  let m = await medir(saida);
  // com trilha perto da voz a soma passa do alvo: um ajuste final acerta
  if (isFinite(m.lufs) && Math.abs(m.lufs - ALVO) > 0.4) {
    await junta(ALVO - m.lufs);
    m = await medir(saida);
  }
  console.log(
    `Áudio: ${m.lufs} LUFS, pico real ${m.pico} dBTP, ` +
      (tot <= 1e-6 && !vozes.length ? 'SEM SOM: a cena não tem trilha nem efeitos' : vozes.length ? `trilha e efeitos ${abaixo} LU abaixo da voz` : 'só trilha e efeitos'),
  );
  return m;
}
/* A regra de volume, num lugar só: quem mistura (trilha.js e render) e quem confere leem daqui. História em blocos tem picos mais baixos */
const LIMITES = { normal: { alvo: -16, folga: 1, teto: 0.78, pico: -1 }, blocos: { alvo: -16, folga: 1, teto: 0.58, pico: -4 } };
const limites = V => (V && V.blocos ? LIMITES.blocos : LIMITES.normal);
/* o que a mistura precisa saber do projeto montado. Igual para os dois scripts, para um não prometer o que o outro não cumpre */
const doSom = V => ({ blocos: !!V.blocos, words: V.modo === 'narrado' ? V.words : [], efeitos: V.blocos ? require('./trilha').instantes(require('./trilha').ler(V.pasta), V.planosBlocos || []) : [] });
const noVolume = (m, L) => Math.abs(m.lufs - L.alvo) <= L.folga && m.pico <= L.pico;
/* motor livre: a trilha já vem pronta e em estéreo (Buffer WAV) do navegador; aqui só se junta a voz e acerta o volume.
   blocos: a história é em blocos? · words e efeitos ([{ som, t, em }]): para avisar quando o som de fundo cobre uma palavra */
async function mixarPronta({ cama, vozes = [], D, fala = 'narrado', pasta, saida, blocos = false, words = [], efeitos = [] }) {
  const R = limites({ blocos }), lim = teto => `aresample=192000,alimiter=limit=${teto}:level=false:attack=3:release=60,aresample=48000`, LIM = lim(R.teto),
    N = Math.ceil(D * SR), c = path.join(pasta, 'cama.wav'), v = path.join(pasta, 'voz.wav');
  fs.writeFileSync(c, cama || wav(Buffer.alloc(N * 2)));
  let gv = 6, gc = 0;
  if (vozes.length) {
    const b = Buffer.alloc(N * 2);
    for (const { arquivo, t } of vozes) ler(arquivo).copy(b, Math.max(0, Math.round(t * SR)) * 2);
    fs.writeFileSync(v, wav(b));
    for (let i = 0; i < 3; i++) gv += ALVO - (await medir(v, `highpass=f=75,volume=${gv}dB,${LIM},`)).lufs;
    if (!isFinite(gv)) throw Error('a voz está muda: não dá para calibrar o volume');
  }
  const abaixo = { narrado: 14, 'pouca-fala': 4, 'sem-fala': 0 }[fala];
  if (cama) {
    if (vozes.length) gc = ALVO - abaixo - (await medir(c)).lufs;
    else for (let i = 0; i < 4; i++) gc += ALVO - (await medir(c, `volume=${gc}dB,${LIM},`)).lufs;
    if (!isFinite(gc)) gc = 0;
  }
  const junta = (geral, teto) => ff([...(vozes.length ? ['-i', v] : []), '-i', c, '-filter_complex',
    (vozes.length ? `[0]aresample=48000,highpass=f=75,volume=${gv}dB,pan=stereo|c0=c0|c1=c0,apad[v];[1]volume=${gc}dB,aformat=channel_layouts=stereo[c];[v][c]amix=inputs=2:normalize=0:duration=longest,` : `[0]volume=${gc}dB,aformat=channel_layouts=stereo,`) + `volume=${geral}dB,${lim(teto)},atrim=0:${D}[o]`,
    '-map', '[o]', '-c:a', 'aac', '-b:a', '256k', saida]);
  /* soma voz e cama, mede o arquivo pronto e corrige até cair no alvo. O limitador devolve menos do que se pede, então um ajuste só não basta */
  let geral = 0, teto = R.teto, m, voltas = 0;
  for (; ; voltas++) {
    await junta(geral, teto);
    m = await medir(saida);
    if (!isFinite(m.lufs) || m.lufs <= -60 || voltas >= 9) break;
    const falta = ALVO - m.lufs, passou = m.pico - R.pico;
    if (passou > 0) teto *= 10 ** (-(passou + 0.2) / 20); // o AAC devolve pico maior que o do limitador
    if (Math.abs(falta) <= 0.4 && passou <= 0) break;
    if (Math.abs(falta) > 0.4) geral += falta;
  }
  const cobertas = cama && vozes.length && words.length ? require('./mascara').cobertas({ voz: v, cama: c, gv, gc, words, efeitos }) : [];
  console.log(`Áudio: ${m.lufs} LUFS, pico real ${m.pico} dBTP, ` + (!cama && !vozes.length ? 'SEM SOM: a cena não tem trilha nem efeitos' : vozes.length ? `trilha e efeitos ${abaixo} LU abaixo da voz` : 'só trilha e efeitos'));
  for (const x of cobertas) console.log('Aviso: ' + x.texto);
  return { ...m, cama: cama && vozes.length ? +(ALVO - abaixo).toFixed(1) : null, ...(words.length ? { cobertas } : {}) };
}
module.exports = { mixar, mixarPronta, medir, wav, ff, SONS, TRILHAS, LIMITES, limites, noVolume, doSom };
