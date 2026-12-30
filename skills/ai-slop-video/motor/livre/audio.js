/* Som do motor livre: tudo sintetizado, em estéreo, com sala. Nenhum áudio de terceiros.
   A cena escreve trilha: async a => { a.piano('inicio', { notas: 'Am7', dur: 4 }) ... } ou usa um clima pronto pelo nome. */
const SR = 48000,
  SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 },
  TIPO = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], sus2: [0, 2, 7], sus4: [0, 5, 7], dim: [0, 3, 6], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], add9: [0, 4, 7, 14], 5: [0, 7, 12] };
export async function compor(palco, V) {
  const { D, em, def, efeitos, words } = V,
    ctx = new OfflineAudioContext(2, Math.ceil(D * SR), SR),
    rnd = palco.acaso(77),
    G = v => {
      const n = ctx.createGain();
      n.gain.value = v;
      return n;
    },
    liga = (no, alvo) => (no.connect(alvo), no),
    mestre = ctx.createDynamicsCompressor(),
    fim = G(1),
    musica = G(1),
    fx = G(1);
  mestre.threshold.value = -14; mestre.ratio.value = 3; mestre.attack.value = 0.008; mestre.release.value = 0.2;
  mestre.connect(fim).connect(ctx.destination);
  fim.gain.setValueAtTime(1, 0);
  fim.gain.setValueAtTime(1, Math.max(0, D - 0.5));
  fim.gain.linearRampToValueAtTime(0, D);
  /* a música abaixa quando há voz */
  let fala = null;
  const grupos = [];
  for (const w of words) w.start - (fala ? fala.b : -9) < 0.6 ? (fala.b = w.end) : grupos.push((fala = { a: w.start, b: w.end }));
  for (const { a, b } of grupos) for (const [n, v] of [[musica, 0.55], [fx, 0.8]]) {
    n.gain.setTargetAtTime(v, Math.max(0, a - 0.12), 0.07);
    n.gain.setTargetAtTime(1, b + 0.15, 0.3);
  }
  const sala = (dur, cai, corte) => {
    const n = Math.ceil(dur * SR), b = ctx.createBuffer(2, n, SR);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let l = 0;
      for (let i = 0; i < n; i++) (l += ((rnd() * 2 - 1) - l) * (corte + (1 - corte) * Math.exp(-i / SR * 5))), (d[i] = l * Math.exp((-i / SR) * cai) * Math.min(1, i / 300));
    }
    const k = ctx.createConvolver();
    k.buffer = b;
    return k;
  };
  const eco = sala(3.4, 1.9, 0.22), perto = sala(0.7, 8, 0.5);
  eco.connect(G(0.9)).connect(mestre);
  perto.connect(G(0.7)).connect(mestre);
  musica.connect(mestre);
  fx.connect(mestre);
  const ruidoB = ctx.createBuffer(2, SR * 6, SR);
  for (let c = 0; c < 2; c++) { const d = ruidoB.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }

  const T = r => em(r),
    hz = m => (typeof m === 'string' ? hz(midi(m)) : 440 * 2 ** ((m - 69) / 12)),
    midi = s => {
      const m = String(s).match(/^([A-G])(#|b)?(-?\d)$/);
      if (!m) throw Error(`nota "${s}" inválida: use como C4, F#3 ou Bb2`);
      return 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] ? -1 : 0);
    },
    acorde = (s, oit = 4) => {
      const m = String(s).match(/^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/);
      if (!m || !TIPO[m[2]]) throw Error(`acorde "${s}" inválido. Tipos: ${Object.keys(TIPO).join(' ')}`);
      const r = midi(m[1] + oit), l = TIPO[m[2]].map(i => r + i);
      return m[3] ? [midi(m[3] + (oit - 1)), ...l] : l;
    },
    /* 'Am7' vira acorde; 'C4' vira nota; lista mistura */
    notas = (n, oit) => (Array.isArray(n) ? n.flatMap(x => notas(x, oit)) : typeof n === 'number' ? [n] : /^[A-G][#b]?-?\d$/.test(n) && !/^[A-G][#b]?[67]$/.test(n) ? [midi(n)] : acorde(n, oit));
  /* canal de saída de cada som: volume, lado, sala */
  const canal = (o, barra, ecoPadrao) => {
    const g = G(o.g === undefined ? 1 : o.g), p = ctx.createStereoPanner(), e = G(o.eco === undefined ? ecoPadrao : o.eco);
    p.pan.value = o.pan || 0;
    g.connect(p).connect(barra);
    p.connect(e).connect(o.seco ? perto : eco);
    return g;
  };
  const osc = (tipo, f, t, dur, alvo, det = 0) => {
    const x = ctx.createOscillator();
    x.type = tipo;
    x.frequency.setValueAtTime(f, t);
    x.detune.value = det;
    x.connect(alvo);
    x.start(t);
    x.stop(t + dur);
    return x;
  };
  const filtro = (tipo, f, q = 0.7) => {
    const n = ctx.createBiquadFilter();
    n.type = tipo;
    n.frequency.value = f;
    n.Q.value = q;
    return n;
  };
  const env = (t, a, pico, d, s, dur, r) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(pico, t + a);
    if (d) g.gain.setTargetAtTime(s, t + a, d);
    g.gain.setTargetAtTime(0, t + dur, r / 4);
    return g;
  };
  const bate = (t, pico, dur, a = 0.002) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(pico, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    return g;
  };
  const chia = (t, dur, alvo, taxa = 1) => {
    const n = ctx.createBufferSource();
    n.buffer = ruidoB;
    n.loop = true;
    n.playbackRate.value = taxa;
    n.connect(alvo);
    n.start(t, rnd() * 5);
    n.stop(t + dur);
    return n;
  };
  const quando = r => Math.max(0, T(r));
  const a = {
    ctx, D, em, SR, hz, midi, acorde, notas, eco, perto, mestre, musica, efeitos: fx, palavras: words, acaso: rnd,
    /* ---- instrumentos ---- */
    pad(r, o) {
      const t = quando(r), dur = o.dur || 4, at = o.ataque === undefined ? 0.9 : o.ataque, L = notas(o.notas, o.oitava || 3), f = filtro('lowpass', 300, 0.6), e = env(t, at, 0.09 / Math.sqrt(L.length), 0, 0, dur, o.solta || 1.6);
      f.frequency.setValueAtTime(280, t);
      f.frequency.linearRampToValueAtTime(o.brilho || 1400, t + dur * 0.6);
      f.frequency.linearRampToValueAtTime(400, t + dur + 1);
      f.connect(e).connect(canal(o, musica, 0.5));
      for (const n of L) for (const d of [-9, 0, 8]) osc(d ? 'sawtooth' : 'triangle', hz(n), t, dur + 3, f, d);
    },
    cordas(r, o) {
      const t = quando(r), dur = o.dur || 3, L = notas(o.notas, o.oitava || 4), f = filtro('lowpass', o.brilho || 2600, 0.5), e = env(t, o.ataque === undefined ? 0.35 : o.ataque, 0.075 / Math.sqrt(L.length), 0, 0, dur, 0.9), lfo = ctx.createOscillator(), lg = G(5);
      lfo.frequency.value = 5.2; lfo.connect(lg); lfo.start(t); lfo.stop(t + dur + 2);
      const corpo = filtro('peaking', 500, 1); corpo.gain.value = 5;
      f.connect(corpo).connect(e).connect(canal(o, musica, 0.45));
      for (const n of L) for (const d of [-7, 4, 11]) lg.connect(osc('sawtooth', hz(n), t + rnd() * 0.02, dur + 2, f, d).detune);
    },
    coro(r, o) {
      const t = quando(r), dur = o.dur || 4, L = notas(o.notas, o.oitava || 4), e = env(t, o.ataque || 1.1, 0.25 / Math.sqrt(L.length), 0, 0, dur, 2), c = canal(o, musica, 0.8), ent = G(0.3);
      for (const [f, q, g] of o.vogal === 'u' ? [[325, 9, 1], [700, 10, 0.4], [2530, 12, 0.08]] : [[800, 8, 1], [1150, 9, 0.6], [2900, 12, 0.2]]) { const b = filtro('bandpass', f, q); ent.connect(b).connect(G(g)).connect(e); }
      e.connect(c);
      for (const n of L) for (const d of [-14, -4, 6, 13]) osc('sawtooth', hz(n), t + rnd() * 0.05, dur + 3, ent, d);
    },
    piano(r, o) {
      const L = notas(o.notas || o.nota, o.oitava || 4), c = canal(o, musica, 0.35);
      L.forEach((n, i) => {
        const t = quando(r) + i * (o.arpejo || 0.008), f = hz(n), dur = (o.dur || 2.4) * (n < 60 ? 1.4 : 1), lp = filtro('lowpass', Math.min(9000, f * (o.brilho || 7)), 0.3);
        lp.frequency.setValueAtTime(Math.min(12000, f * (o.brilho || 7)), t);
        lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.6), t + dur);
        lp.connect(c);
        [1, 0.5, 0.28, 0.16, 0.1, 0.05].forEach((g, k) => osc('sine', f * (k + 1) * (1 + 0.0004 * k * k), t, dur * 1.2, liga(bate(t, 0.17 * g, dur / (1 + k * 0.55), 0.003), lp)));
        chia(t, 0.03, liga(bate(t, 0.03, 0.025), lp));
      });
    },
    sino(r, o = {}) {
      for (const n of notas(o.notas || o.nota || 'C6', 5)) {
        const t = quando(r), f = hz(n), dur = o.dur || 2.6, c = canal(o, musica, 0.6);
        [[1, 1], [2.756, 0.5], [5.404, 0.22], [8.933, 0.1]].forEach(([m, g]) => f * m < 16000 && osc('sine', f * m, t, dur + 0.1, liga(bate(t, 0.12 * g, dur / Math.sqrt(m)), c)));
      }
    },
    dedilhado(r, o) {
      notas(o.notas || o.nota, o.oitava || 4).forEach((n, i) => {
        const t = quando(r) + i * (o.arpejo || 0.02), f = hz(n), dur = o.dur || 2, N = Math.round(SR / f), b = ctx.createBuffer(1, Math.ceil(dur * SR), SR), d = b.getChannelData(0), k = o.abafa || 0.996;
        let l = 0;
        const s = Float32Array.from({ length: N }, () => (l += (rnd() * 2 - 1 - l) * (o.brilho || 0.55)));
        for (let j = 0; j < d.length; j++) { const p = j % N, q = (p + 1) % N; d[j] = s[p]; s[p] = (s[p] * 0.5 + s[q] * 0.5) * k; }
        const x = ctx.createBufferSource(); x.buffer = b; x.connect(G(0.42)).connect(canal(o, musica, 0.3)); x.start(t);
      });
    },
    metais(r, o) {
      const t = quando(r), dur = o.dur || 1.2, L = notas(o.notas, o.oitava || 3), f = filtro('lowpass', 300, 1.2), e = env(t, 0.06, 0.13 / Math.sqrt(L.length), 0.3, 0.09 / Math.sqrt(L.length), dur, 0.5);
      f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(o.brilho || 3000, t + 0.12); f.frequency.setTargetAtTime(900, t + 0.2, 0.4);
      f.connect(e).connect(canal(o, musica, 0.4));
      for (const n of L) for (const d of [-6, 6]) osc('sawtooth', hz(n), t, dur + 1, f, d);
    },
    baixo(r, o) {
      const t = quando(r), f = hz(notas(o.nota, 2)[0]), dur = o.dur || 0.5, lp = filtro('lowpass', o.brilho || 500, 2), e = env(t, 0.008, 0.32, 0.12, 0.2, dur, 0.12);
      lp.connect(e).connect(canal(o, musica, 0.03));
      osc('sawtooth', f, t, dur + 0.3, lp); osc('sine', f, t, dur + 0.3, e);
    },
    grave(r, o = {}) {
      const t = quando(r), dur = o.dur || D, f = hz(o.nota || 'A1'), e = env(t, o.ataque || 1.5, 0.2, 0, 0, dur, 2), lp = filtro('lowpass', o.brilho || 160, 3), lfo = ctx.createOscillator(), lg = G(60);
      lfo.frequency.value = 0.13; lfo.connect(lg).connect(lp.frequency); lfo.start(t); lfo.stop(t + dur + 3);
      lp.connect(e).connect(canal(o, musica, 0.25));
      for (const d of [-11, 0, 9]) osc('sawtooth', f, t, dur + 3, lp, d);
      osc('sine', f, t, dur + 3, e);
    },
    /* ---- percussão ---- */
    bumbo(r, o = {}) { const t = quando(r), e = bate(t, 0.75, o.dur || 0.32); const x = osc('sine', 130, t, 0.6, e); x.frequency.exponentialRampToValueAtTime(o.f || 46, t + 0.09); e.connect(canal(o, musica, 0.03)); chia(t, 0.02, liga(bate(t, 0.12, 0.012), e)); },
    caixa(r, o = {}) { const t = quando(r), c = canal(o, musica, 0.12), h = filtro('highpass', 1400); h.connect(bate(t, 0.28, o.dur || 0.16)).connect(c); chia(t, 0.4, h); osc('triangle', 190, t, 0.2, liga(bate(t, 0.25, 0.09), c)); },
    palma(r, o = {}) { const t = quando(r), c = canal(o, musica, 0.25), b = filtro('bandpass', 1500, 1.4); b.connect(c); for (const d of [0, 0.012, 0.025]) chia(t + d, 0.3, liga(bate(t + d, 0.3, d === 0.025 ? 0.14 : 0.012), b)); },
    chimbal(r, o = {}) { const t = quando(r), h = filtro('highpass', 7500); h.connect(bate(t, 0.12, o.dur || 0.045)).connect(canal(o, musica, 0.04)); chia(t, 0.6, h); },
    tambor(r, o = {}) { const t = quando(r), c = canal(o, musica, 0.4), e = bate(t, 0.8, o.dur || 0.9); const x = osc('sine', (o.f || 70) * 1.9, t, 1.6, e); x.frequency.exponentialRampToValueAtTime(o.f || 70, t + 0.07); e.connect(c); const l = filtro('lowpass', 900); l.connect(bate(t, 0.35, 0.09)).connect(c); chia(t, 0.2, l); },
    chocalho(r, o = {}) { const t = quando(r), b = filtro('bandpass', 6200, 1.2); b.connect(bate(t, 0.13, 0.07, 0.015)).connect(canal(o, musica, 0.05)); chia(t, 0.2, b); },
    /* passos: 'x..x..x.' toca fn(tempo, i, forca) em cada x (X = forte), repetindo de "de" até "ate" */
    ritmo({ bpm = 120, de = 'inicio', ate = 'fim', passos, por = 4 }, fn) {
      const p = 60 / bpm / por, t0 = T(de), t1 = T(ate);
      for (let i = 0; t0 + i * p < t1 - 0.02; i++) { const s = passos[i % passos.length]; if (s === 'x' || s === 'X') fn(t0 + i * p, i, s === 'X' ? 1 : 0.65); }
    },
    /* sequência de acordes: fn(tempo, acorde, i) a cada "compassos" */
    progressao({ bpm = 90, de = 'inicio', ate = 'fim', acordes, tempos = 4 }, fn) {
      const p = (60 / bpm) * tempos, t0 = T(de), t1 = T(ate);
      for (let i = 0; t0 + i * p < t1 - 0.05; i++) fn(t0 + i * p, acordes[i % acordes.length], i, p);
    },
    /* ---- ambiente ---- */
    vento(r, o = {}) { const t = quando(r), dur = o.dur || D - t, b = filtro('bandpass', o.f || 420, 1.6), e = env(t, 1, 0.5, 0, 0, dur, 1.5); for (let k = 0; k < dur; k += 1.3) b.frequency.linearRampToValueAtTime((o.f || 420) * (0.6 + rnd() * 1.3), t + k + 1.3); b.connect(e).connect(canal(o, fx, 0.3)); chia(t, dur + 2, b); },
    chuva(r, o = {}) { const t = quando(r), dur = o.dur || D - t, h = filtro('highpass', 900), l = filtro('lowpass', 7500), e = env(t, o.ataque || 1.2, 0.16, 0, 0, dur, 1.5); h.connect(l).connect(e).connect(canal(o, fx, 0.12)); chia(t, dur + 2, h); const c = canal(o, fx, 0.2); for (let k = 0; k < dur * 26; k++) { const q = t + rnd() * dur; osc('sine', 1800 + rnd() * 3200, q, 0.03, liga(bate(q, 0.012 + rnd() * 0.02, 0.018), c)); } },
    trovao(r, o = {}) { const t = quando(r), dur = o.dur || 3.5, l = filtro('lowpass', 1800, 0.4), c = canal(o, fx, 0.7), e = ctx.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + 0.02); for (let k = 0.15; k < dur; k += 0.17) e.gain.linearRampToValueAtTime((0.25 + rnd() * 0.75) * Math.exp(-k * 1.1), t + k); e.gain.linearRampToValueAtTime(0, t + dur); l.frequency.setValueAtTime(3500, t); l.frequency.exponentialRampToValueAtTime(90, t + dur * 0.8); l.connect(e).connect(c); chia(t, dur, l, 0.6); osc('sine', 44, t, dur, liga(bate(t, 0.6, dur * 0.7, 0.05), c)); },
    fogo(r, o = {}) { const t = quando(r), dur = o.dur || D - t, l = filtro('lowpass', 420), e = env(t, 0.6, 0.35, 0, 0, dur, 0.8), c = canal(o, fx, 0.12); l.connect(e).connect(c); chia(t, dur + 1, l); const h = filtro('highpass', 1500); h.connect(c); for (let k = 0; k < dur * 11; k++) { const q = t + rnd() * dur; chia(q, 0.03, liga(bate(q, 0.1 + rnd() * 0.35, 0.004 + rnd() * 0.02), h)); } },
    mar(r, o = {}) { const t = quando(r), dur = o.dur || D - t, l = filtro('lowpass', 900), e = ctx.createGain(); e.gain.setValueAtTime(0.02, t); for (let k = 0; k < dur; k += 5) { e.gain.linearRampToValueAtTime(0.42, t + Math.min(dur, k + 2)); e.gain.linearRampToValueAtTime(0.07, t + Math.min(dur, k + 5)); } l.connect(e).connect(canal(o, fx, 0.3)); chia(t, dur, l); },
    multidao(r, o = {}) { const t = quando(r), dur = o.dur || 4, c = canal(o, fx, 0.5), e = env(t, o.ataque || 0.5, 0.5, 0, 0, dur, 1.6); e.connect(c); for (const [f, q, g] of [[520, 2, 0.9], [980, 3, 0.7], [1900, 2, 0.35], [3000, 2, 0.15]]) { const b = filtro('bandpass', f, q); for (let k = 0; k < dur; k += 0.4) b.frequency.linearRampToValueAtTime(f * (0.85 + rnd() * 0.35), t + k + 0.4); b.connect(G(g)).connect(e); chia(t, dur + 2, b); } },
    estatica(r, o = {}) { const t = quando(r), dur = o.dur || 0.6, h = filtro('bandpass', 3200, 0.6), g = ctx.createGain(), c = canal(o, fx, 0.05); for (let k = 0; k < dur; k += 0.03) g.gain.setValueAtTime(rnd() > 0.35 ? 0.1 + rnd() * 0.25 : 0.01, t + k); g.gain.setValueAtTime(0, t + dur); h.connect(g).connect(c); chia(t, dur, h); },
    coracao(r, o = {}) { const t = quando(r), c = canal(o, fx, 0.12); for (const [d, g] of [[0, 1], [0.24, 0.65]]) { const x = osc('sine', 74, t + d, 0.4, liga(bate(t + d, 0.85 * g, 0.2, 0.012), c)); x.frequency.exponentialRampToValueAtTime(38, t + d + 0.16); } },
    zumbido(r, o = {}) { const t = quando(r), dur = o.dur || 2, e = env(t, 0.2, 0.09, 0, 0, dur, 0.2), l = filtro('lowpass', 1200); l.connect(e).connect(canal(o, fx, 0.05)); osc('sawtooth', o.f || 60, t, dur + 1, l); osc('square', (o.f || 60) * 2.01, t, dur + 1, l); },
    /* ---- efeitos ---- */
    whoosh(r, o = {}) { const d = o.dur || 0.55, t = Math.max(0, T(r) - d * 0.55), b = filtro('bandpass', 300, 0.9), g = ctx.createGain(), p = ctx.createStereoPanner(), l = o.lado || (rnd() > 0.5 ? 1 : -1); b.frequency.setValueAtTime(o.grave ? 120 : 260, t); b.frequency.exponentialRampToValueAtTime(o.grave ? 900 : 3200, t + d * 0.55); b.frequency.exponentialRampToValueAtTime(200, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + d * 0.55); g.gain.linearRampToValueAtTime(0, t + d); p.pan.setValueAtTime(-0.7 * l, t); p.pan.linearRampToValueAtTime(0.7 * l, t + d); b.connect(g).connect(p).connect(canal(o, fx, 0.15)); chia(t, d, b); },
    impacto(r, o = {}) { const t = quando(r), c = canal(o, fx, 0.55), x = osc('sine', 150, t, 2.2, liga(bate(t, 1, o.dur || 1.4, 0.004), c)); x.frequency.exponentialRampToValueAtTime(o.f || 34, t + 0.25); const l = filtro('lowpass', 2400); l.frequency.exponentialRampToValueAtTime(120, t + 0.4); l.connect(bate(t, 0.6, 0.35)).connect(c); chia(t, 0.6, l); },
    subida(r, o = {}) { const t = quando(r), d = o.dur || 1.5, c = canal(o, fx, 0.3), b = filtro('bandpass', 300, 1.2), g = ctx.createGain(); b.frequency.setValueAtTime(250, t); b.frequency.exponentialRampToValueAtTime(5500, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + d * 0.97); g.gain.linearRampToValueAtTime(0, t + d); b.connect(g).connect(c); chia(t, d, b); const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.08, t + d * 0.97); g2.gain.linearRampToValueAtTime(0, t + d); g2.connect(c); const x = osc('sawtooth', 110, t, d, g2); x.frequency.exponentialRampToValueAtTime(o.f || 880, t + d); },
    pop(r, o = {}) { const t = quando(r), x = osc('sine', o.f || 420, t, 0.15, liga(bate(t, 0.35, 0.08), canal(o, fx, 0.08))); x.frequency.exponentialRampToValueAtTime((o.f || 420) * 2, t + 0.06); },
    tique(r, o = {}) { const t = quando(r), b = filtro('bandpass', o.f || 2600, 6); b.connect(bate(t, 0.9, 0.03, 0.001)).connect(canal(o, fx, 0.1)); chia(t, 0.06, b); },
    estalo(r, o = {}) { const t = quando(r), c = canal(o, fx, 0.2), b = filtro('highpass', 900); b.connect(c); for (let i = 0; i < 5; i++) { const q = t + i * i * 0.006; chia(q, 0.05, liga(bate(q, 0.5 / (i + 1), 0.018, 0.001), b)); } },
    papel(r, o = {}) { const t = quando(r), d = o.dur || 0.35, b = filtro('bandpass', 3600, 0.7), g = ctx.createGain(); for (let k = 0; k < d; k += 0.012) g.gain.setValueAtTime(rnd() ** 3 * 0.5 * Math.sin((Math.PI * k) / d), t + k); g.gain.setValueAtTime(0, t + d); b.connect(g).connect(canal(o, fx, 0.08)); chia(t, d, b); },
    brilho(r, o = {}) { for (let i = 0; i < (o.n || 9); i++) a.sino(quando(r) + i * 0.055 + rnd() * 0.03, { nota: midi('C6') + [0, 4, 7, 11, 14, 16, 19, 23, 24][i % 9] + (o.tom || 0), dur: 1.3, g: 0.22 * (o.g || 1), pan: rnd() * 1.4 - 0.7 }); },
    vidro(r, o = {}) { const t = quando(r), c = canal(o, fx, 0.4); for (let i = 0; i < 14; i++) { const q = t + (i ? rnd() * 0.35 : 0); osc('sine', 2200 + rnd() * 6000, q, 0.7, liga(bate(q, 0.09, 0.1 + rnd() * 0.4, 0.001), c)); } chia(t, 0.1, liga(bate(t, 0.4, 0.05), c)); },
    chute(r, o = {}) { const t = quando(r), c = canal(o, fx, 0.15), x = osc('sine', 210, t, 0.3, liga(bate(t, 0.9, 0.13), c)); x.frequency.exponentialRampToValueAtTime(70, t + 0.08); const b = filtro('bandpass', 1100, 1); b.connect(bate(t, 0.7, 0.035, 0.001)).connect(c); chia(t, 0.1, b); },
    apito(r, o = {}) { const t = quando(r), d = o.dur || 0.7, e = env(t, 0.02, 0.12, 0, 0, d, 0.08), l = ctx.createOscillator(), lg = G(160); l.frequency.value = 34; l.connect(lg); l.start(t); l.stop(t + d + 0.3); e.connect(canal(o, fx, 0.35)); for (const f of [2350, 2820]) lg.connect(osc('sine', f, t, d + 0.3, e).frequency); },
    passo(r, o = {}) { const t = quando(r), l = filtro('lowpass', 700); l.connect(bate(t, 0.7, 0.07)).connect(canal(o, fx, 0.25)); chia(t, 0.15, l); },
    porta(r, o = {}) { const t = quando(r), d = o.dur || 1.6, b = filtro('bandpass', 700, 9), e = env(t, 0.1, 0.16, 0, 0, d, 0.2), x = osc('sawtooth', 60, t, d + 0.4, b); for (let k = 0; k < d; k += 0.09) x.frequency.linearRampToValueAtTime(35 + rnd() * 60 + k * 25, t + k + 0.09); b.connect(e).connect(canal(o, fx, 0.5)); },
    telefone(r, o = {}) { const t = quando(r); for (let i = 0; i < (o.vezes || 1) * 2; i++) for (const f of [1318, 1760]) osc('square', f, t + i * 0.18, 0.14, liga(env(t + i * 0.18, 0.005, 0.035, 0, 0, 0.12, 0.03), canal(o, fx, 0.1))); },
    bolhas(r, o = {}) { const t = quando(r), d = o.dur || 1; for (let i = 0; i < d * 11; i++) a.pop(t + rnd() * d, { ...o, g: (o.g || 1) * 0.35, f: 380 + rnd() * 900, pan: rnd() - 0.5 }); },
    agua(r, o = {}) { const t = quando(r), d = o.dur || 1.2, b = filtro('bandpass', 1100, 0.7), e = env(t, 0.1, 0.35, 0, 0, d, 0.4); b.connect(e).connect(canal(o, fx, 0.2)); chia(t, d + 1, b); a.bolhas(t, { dur: d, g: 0.7 }); },
    escrita(r, o = {}) { const t = quando(r), d = o.dur || 0.6; for (let i = 0; i < d * 9; i++) a.papel(t + i / 9, { ...o, dur: 0.08 + rnd() * 0.04 }); },
    erro(r, o = {}) { const t = quando(r); for (const [d, f] of [[0, 196], [0.16, 147]]) osc('square', f, t + d, 0.24, liga(bate(t + d, 0.14, 0.2), canal(o, fx, 0.1))); },
    acerto(r, o = {}) { a.sino(r, { nota: 'E5', dur: 0.6, g: 0.8, ...o }); a.sino(quando(r) + 0.1, { nota: 'B5', dur: 1.1, ...o }); },
    alerta(r, o = {}) { for (const d of [0, 0.22]) osc('triangle', 880, quando(r) + d, 0.16, liga(env(quando(r) + d, 0.01, 0.2, 0, 0, 0.12, 0.03), canal(o, fx, 0.2))); },
  };
  a.explosao = (r, o = {}) => { a.impacto(r, o); a.trovao(r, { dur: 1.8, g: 0.7 * (o.g || 1) }); };
  a.tremor = (r, o = {}) => a.trovao(r, { dur: 1.2, g: 0.5, ...o });
  a.queda = (r, o = {}) => { const t = quando(r), d = o.dur || 0.6, x = osc('sine', 900, t, d + 0.1, liga(env(t, 0.02, 0.18, 0, 0, d, 0.1), canal(o, fx, 0.15))); x.frequency.exponentialRampToValueAtTime(140, t + d); };
  a.mola = (r, o = {}) => { const t = quando(r), x = osc('triangle', 220, t, 0.5, liga(bate(t, 0.3, 0.4), canal(o, fx, 0.1))); for (let k = 0; k < 9; k++) x.frequency.linearRampToValueAtTime(k % 2 ? 260 : 520 - k * 25, t + 0.04 * (k + 1)); };
  a.chiado = (r, o = {}) => a.chuva(r, { dur: 1, ataque: 0.1, ...o });

  /* ---- climas prontos: ponto de partida, não assinatura ---- */
  const fimM = D - 1.4,
    CLIMAS = {
      luxo() { a.grave('inicio', { nota: 'D1', g: 0.5 }); a.progressao({ bpm: 66, acordes: ['Dmaj9', 'Bm9', 'Gmaj9', 'A'], ate: fimM }, (t, ac, i, p) => { a.pad(t, { notas: ac, dur: p, brilho: 1100, g: 0.9 }); acorde(ac, 5).forEach((n, j) => a.piano(t + j * p / 5, { nota: n, g: 0.45, eco: 0.7, dur: 3 })); if (i % 2) a.cordas(t, { notas: ac, dur: p, g: 0.5 }); }); a.piano(fimM, { notas: 'Dmaj9', oitava: 4, g: 0.7, eco: 0.9, arpejo: 0.09, dur: 4 }); },
      terror() { a.grave('inicio', { nota: 'C1', g: 1, brilho: 130 }); a.vento('inicio', { g: 0.5, f: 260 }); for (let t = 1; t < fimM; t += 3.7) a.cordas(t, { notas: [61 + Math.floor(rnd() * 5), 62 + Math.floor(rnd() * 7)], dur: 2.6, ataque: 1.8, g: 0.6, brilho: 3600 }); for (let t = 0.5; t < fimM; t += Math.max(0.55, 1.5 - t / D)) a.coracao(t, { g: 0.7 }); },
      epica() { a.progressao({ bpm: 92, acordes: ['Dm', 'Bb', 'F', 'C'], ate: fimM }, (t, ac, i, p) => { a.cordas(t, { notas: ac, dur: p, oitava: 3, g: 0.9 }); if (i > 1) a.metais(t, { notas: ac, dur: p * 0.6, g: 0.7 }); if (i > 2) a.coro(t, { notas: ac, dur: p, g: 0.5 }); }); a.ritmo({ bpm: 92, passos: 'X..x..x.X.x.x.xx', ate: fimM }, (t, i, f) => a.tambor(t, { g: f * Math.min(1, 0.4 + t / D), pan: (i % 3 - 1) * 0.3 })); a.impacto(fimM); a.metais(fimM, { notas: 'Dm', dur: 1.2 }); },
      documental() { a.progressao({ bpm: 84, acordes: ['Cadd9', 'Am7', 'Fmaj7', 'G'], ate: fimM }, (t, ac, i, p) => { a.pad(t, { notas: ac, dur: p, g: 0.7 }); const L = acorde(ac, 4); for (let k = 0; k < 8; k++) a.dedilhado(t + k * p / 8, { nota: L[(k * 2) % L.length] + (k > 4 ? 12 : 0), g: 0.5, dur: 1.4, pan: k % 2 ? 0.3 : -0.3 }); }); a.dedilhado(fimM, { notas: 'Cadd9', arpejo: 0.06, dur: 3 }); },
      alegre() { a.progressao({ bpm: 118, acordes: ['C', 'Am', 'F', 'G'], ate: fimM }, (t, ac, i, p) => { const L = acorde(ac, 4); for (let k = 0; k < 8; k++) if (k % 2 || !k) a.dedilhado(t + k * p / 8, { notas: k % 2 ? L : [L[0]], g: 0.35, dur: 0.6, abafa: 0.985 }); a.baixo(t, { nota: L[0] - 24, dur: p * 0.35, g: 0.8 }); a.baixo(t + p / 2, { nota: L[2] - 24, dur: p * 0.3, g: 0.7 }); }); a.ritmo({ bpm: 118, passos: 'x...x...', ate: fimM }, (t, i) => (i % 8 ? a.palma(t, { g: 0.5 }) : a.bumbo(t, { g: 0.7 }))); a.dedilhado(fimM, { notas: 'C', dur: 2 }); },
      samba() { const L = ['Am7', 'D7', 'Gmaj7', 'E7']; a.progressao({ bpm: 104, acordes: L, tempos: 2, ate: fimM }, (t, ac, i, p) => { const n = acorde(ac, 4); [0, 3, 6, 10, 12].forEach(k => a.dedilhado(t + k * p / 16 * 2 % p, { notas: n, g: 0.3, dur: 0.5, arpejo: 0.004, abafa: 0.984 })); a.tambor(t + p / 2, { f: 62, dur: 0.5, g: 0.8, eco: 0.06 }); a.tambor(t, { f: 82, dur: 0.2, g: 0.35, eco: 0.05 }); }); a.ritmo({ bpm: 104, passos: 'XxxXxxXx', ate: fimM }, (t, i, f) => a.chocalho(t, { g: f })); a.ritmo({ bpm: 104, passos: 'x.x.xx.x.x.xx.x.', ate: fimM }, (t, i) => a.tique(t, { f: i % 3 ? 1700 : 2300, g: 0.5 })); a.dedilhado(fimM, { notas: 'Am7', dur: 2.4 }); },
      eletronica() { a.ritmo({ bpm: 122, passos: 'x...', ate: fimM }, t => a.bumbo(t, { g: 0.9 })); a.ritmo({ bpm: 122, passos: '..x.', ate: fimM }, t => a.chimbal(t, { dur: 0.09 })); a.progressao({ bpm: 122, acordes: ['Am7', 'Fmaj7', 'C', 'G'], ate: fimM }, (t, ac, i, p) => { const n = acorde(ac, 3); a.pad(t, { notas: ac, dur: p, brilho: 900 + 2200 * t / D, ataque: 0.1, solta: 0.3, g: 0.8 }); for (let k = 0; k < 8; k++) a.baixo(t + k * p / 8, { nota: n[0] - 12 + (k % 3 === 2 ? 12 : 0), dur: p / 11, brilho: 700, g: 0.7 }); if (i > 1) for (let k = 0; k < 16; k++) a.sino(t + k * p / 16, { nota: n[(k * 3) % n.length] + 24, dur: 0.3, g: 0.18, pan: Math.sin(k) * 0.6 }); }); },
      calma() { a.progressao({ bpm: 62, acordes: ['Fmaj9', 'Cmaj7', 'Dm9', 'Bbmaj7'], ate: fimM }, (t, ac, i, p) => { a.pad(t, { notas: ac, dur: p, brilho: 900 }); acorde(ac, 5).forEach((n, j) => rnd() > 0.25 && a.piano(t + (j * p) / 5 + 0.1, { nota: n, g: 0.4, eco: 0.6 })); }); a.piano(fimM, { notas: 'Fmaj9', arpejo: 0.08, g: 0.6, dur: 3 }); },
      tensa() { a.grave('inicio', { nota: 'E1', g: 0.8 }); a.ritmo({ bpm: 108, passos: 'xxxxxxxx', por: 4, ate: fimM }, (t, i) => a.cordas(t, { notas: [40 + (i % 16 > 11 ? 1 : 0), 52], dur: 0.07, ataque: 0.01, g: 0.55 + 0.5 * t / D, eco: 0.12 })); a.ritmo({ bpm: 108, passos: 'x.......', ate: fimM }, t => a.tambor(t, { g: 0.6 })); a.ritmo({ bpm: 108, passos: '....x...', ate: fimM }, t => a.tique(t, { g: 0.7 })); a.impacto(fimM); },
      nenhuma() {},
    };
  for (const e of efeitos) {
    if (typeof a[e.som] !== 'function' || /^(em|hz|midi|acorde|notas|ritmo|progressao|acaso|eco)$/.test(e.som)) throw Error(`efeito "${e.som}" não existe. Disponíveis: whoosh impacto subida pop tique estalo papel brilho vidro chute apito passo porta telefone bolhas agua escrita erro acerto alerta explosao tremor queda mola trovao vento chuva fogo mar multidao estatica coracao zumbido sino bumbo caixa palma tambor`);
    a[e.som](e.t, e);
  }
  if (typeof def.trilha === 'function') await def.trilha(a);
  else if (def.trilha) {
    if (!CLIMAS[def.trilha]) throw Error(`trilha "${def.trilha}" não existe. Climas: ${Object.keys(CLIMAS).join(', ')}. Ou escreva a sua: trilha: a => { ... }`);
    CLIMAS[def.trilha]();
  }
  return ctx.startRendering();
}
