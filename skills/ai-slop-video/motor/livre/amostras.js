/* AMOSTRAS: trilha escrita ponto a ponto em listas de números, em vez de milhares de nós do WebAudio.
   Rápida (minutos de música em segundos), sempre igual, e separada em pistas que se abaixam sozinhas durante a fala.

     trilha: a => palco.amostras(a, A => {
       A.grade({ bpm: 96, ate: 'virada' }, (t, i) => { if (i % 4 === 0) A.tambor(t); if (i % 4 === 2) A.madeira(t, { nota: 'G4' }); });
       A.palheta('virada', { notas: 'Am', dur: 2 });
       A.chuva('virada', { dur: 6, g: 0.6 });
     })

   Pistas prontas: musica, efeitos, ambiente. "abaixa" diz quantos dB cada uma cai enquanto alguém fala:
     palco.amostras(a, { abaixa: { musica: 9, efeitos: 6, ambiente: 8 } }, A => {...})
   A.pista('coro', { abaixa: 12, g: 0.8 }) cria outra; todo som aceita { pista: 'coro' }.
   Instantes como no resto da cena: segundos, marcos, partes, somas. Sorteios saem de semente fixa.
   O "a" de sempre (piano, cordas, vento...) continua valendo ao lado. */
const TAU = Math.PI * 2, SR = 48000;
const mulberry = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* quanto a cama vale em cada amostra: cai "dB" enquanto há fala, entra rápido e volta devagar */
export function curvaDaFala(palavras, N, dB, { ataque = 0.1, volta = 0.32, junta = 0.4 } = {}) {
  const G = new Float32Array(N).fill(1), F = [], piso = 10 ** (-dB / 20);
  for (const p of palavras) { const u = F[F.length - 1]; if (u && p.start - u[1] < junta) u[1] = Math.max(u[1], p.end); else F.push([p.start, p.end]); }
  for (const [i, f] of F) for (let s = Math.max(0, Math.floor((i - ataque) * SR)), b = Math.min(N, (f + volta) * SR); s < b; s++) { const q = s / SR; G[s] = Math.min(G[s], 1 - (1 - piso) * Math.min(1, (q - i + ataque) / ataque, (f + volta - q) / volta)); }
  return G;
}

export async function amostras(palco, a, opcoes, escrever) {
  if (typeof opcoes === 'function') [opcoes, escrever] = [{}, opcoes];
  const o = opcoes || {}, { ctx, D, midi, notas } = a, N = Math.ceil(D * SR), t0 = r => Math.max(0, a.em(r)), hz = n => a.hz(n),
    rnd = mulberry(Math.round((o.semente ?? (palco.projeto.padroes || {}).semente ?? 1) * 7919) | 0), pistas = new Map(), ABAIXA = { musica: 9, efeitos: 6, ambiente: 8, ...o.abaixa };
  const estereo = () => [new Float32Array(N), new Float32Array(N)];
  const pista = (nome, q = {}) => { if (!pistas.has(nome)) pistas.set(nome, { som: estereo(), eco: estereo(), g: 1, abaixa: ABAIXA[nome] ?? 8 }); return Object.assign(pistas.get(nome), q); };
  const ruido = (() => { const r = new Float32Array(SR * 2); for (let i = 0; i < r.length; i++) r[i] = rnd() * 2 - 1; return r; })(), R = i => ruido[i % ruido.length];

  /* a base de tudo: fn(s, i) devolve a onda, s em segundos. o: { pista, g, pan -1 a 1, eco 0 a 1 } */
  function poe(r, d, o, fn) {
    const P = pista(o.pista || 'efeitos'), i0 = Math.round(t0(r) * SR), n = Math.min(Math.ceil(d * SR), N - i0), ang = ((o.pan || 0) + 1) * Math.PI / 4, g = o.g ?? 1, gl = Math.cos(ang) * 1.414 * g, gr = Math.sin(ang) * 1.414 * g, e = o.eco || 0, [L, Di] = P.som, [EL, ER] = P.eco;
    for (let i = 0; i < n; i++) { const v = fn(i / SR, i); L[i0 + i] += v * gl; Di[i0 + i] += v * gr; if (e) { EL[i0 + i] += v * gl * e; ER[i0 + i] += v * gr * e; } }
  }
  const op = (o, pistaPadrao, g, eco = 0.05) => ({ pista: pistaPadrao, eco, ...o, g: (o.g ?? 1) * g });
  const serra = (ph, dt) => { ph -= Math.floor(ph); let v = 2 * ph - 1; if (ph < dt) { const x = ph / dt; v -= x + x - x * x - 1; } else if (ph > 1 - dt) { const x = (ph - 1) / dt; v -= x * x + x + x + 1; } return v; };
  const faixa = (f, q) => { let b = 0, l = 0; const k = 2 * Math.sin(Math.PI * Math.min(0.24, f / SR)); return x => { const h = x - l - b / q; b += k * h; l += k * b; return b; }; };
  const nota = (o, padrao) => (o.f ? o.f : hz(o.nota ?? padrao));

  const A = {
    SR, D, poe, pista, hz, em: a.em, acaso: rnd, ruido: R, faixa, serra,
    /* passos: i conta desde "de". por = divisões de cada batida. fn(t, i) */
    grade({ bpm = 100, por = 4, de = 0, ate = D, balanco = 0 }, fn) { const p = 60 / bpm / por, a0 = t0(de), b = t0(ate); for (let i = 0; a0 + i * p < b - 0.02; i++) fn(a0 + i * p + (i % 2 ? balanco * p : 0), i); },
    /* desenho rítmico em texto: X forte, x fraco, . silêncio. A.ritmo('X..x..x.', { bpm }, (t, forca) => A.tambor(t, { g: forca })) */
    ritmo(desenho, o, fn) { A.grade(o, (t, i) => { const c = desenho[i % desenho.length]; if (c !== '.') fn(t, c === 'X' ? 1 : 0.6, i); }); },
    /* melodia: [[início em passos, nota, duração em passos], ...] */
    melodia(L, { bpm = 100, por = 4, de = 0, ate = D, volta = 0 }, fn) { const p = 60 / bpm / por, a0 = t0(de), b = t0(ate); for (let v = 0; v === 0 || (volta && a0 + v * volta * p < b); v++) for (const [k, n, d] of L) { const t = a0 + (v * volta + k) * p; if (t < b - 0.03) fn(t, n, Math.min(d * p * 0.92, b - t)); } },

    /* ---- percussão ---- */
    tambor(r, o = {}) { let ph = 0; const f = o.f || 56; poe(r, 0.45, op(o, 'musica', 0.62), (s, i) => { ph += (TAU * f * (1 + 1.35 * Math.exp(-s * 34))) / SR; return (Math.sin(ph) + 0.22 * Math.sin(ph * 2)) * Math.exp(-9.5 * s) * Math.min(1, s * 700) + (i < 200 ? R(i + 900) * 0.12 * (1 - i / 200) : 0); }); },
    pele(r, o = {}) { let l = 0; const f = o.f || 330; poe(r, 0.12, op(o, 'musica', 0.24), (s, i) => { const x = R(i + 3000); l += 0.35 * (x - l); return (x - l) * 0.8 * Math.exp(-55 * s) + Math.sin(TAU * f * s) * 0.5 * Math.exp(-60 * s); }); },
    chocalho(r, o = {}) { let l = 0; poe(r, 0.09, op(o, 'musica', 0.16), (s, i) => { const x = R(i + 9000); l += 0.5 * (x - l); return (x - l) * Math.min(1, s * 70) * Math.exp(-42 * s); }); },
    /* barra de metal: panela, triângulo, sino pequeno. dur longa = soa */
    metal(r, o = {}) { const f = nota(o, 'A5'), d = o.dur || 0.25, ps = [[1, 1], [2.32, 0.7], [3.87, 0.45], [5.93, 0.3], [8.1, 0.14]].filter(q => f * q[0] < 15000).map(([m, g], i) => [TAU * f * m, g * 0.5, 4.6 / (d / (1 + i * 0.35))]); poe(r, d * 1.6, op(o, 'efeitos', 0.3), (s, i) => { let v = i < 90 ? R(i + 500) * 0.25 * (1 - i / 90) : 0; for (const [w, g, k] of ps) v += Math.sin(w * s) * g * Math.exp(-k * s); return v * Math.min(1, s * 900); }); },
    sino(r, o = {}) { const f = nota(o, 'A4'), d = o.dur || 2; const ps = [[0.5, 0.7, 1.2], [1, 1, 1], [1.19, 0.6, 0.85], [1.5, 0.45, 0.7], [2, 0.5, 0.6], [2.74, 0.25, 0.4], [4.1, 0.14, 0.25]].filter(q => f * q[0] < 15000); poe(r, d * 1.3, op(o, 'efeitos', 0.2, 0.3), s => { let v = 0; for (const [m, g, k] of ps) v += Math.sin(TAU * f * m * s) * g * Math.exp((-4.6 * s) / (d * k)); return v * Math.min(1, s * 600); }); },
    madeira(r, o = {}) { const f = nota(o, 'E4'); poe(r, 0.17, op(o, 'efeitos', 0.42), (s, i) => { const ph = TAU * f * (s - 0.35 * s * s); return (Math.sin(ph) * 0.7 * Math.exp(-46 * s) + Math.sin(ph * 2.7) * 0.28 * Math.exp(-75 * s) + Math.sin(ph * 4.9) * 0.1 * Math.exp(-110 * s) + (i < 60 ? R(i) * 0.3 * (1 - i / 60) : 0)) * Math.min(1, s * 1200); }); },

    /* ---- notas: nota, notas ('Am7', ['C4', 'E4'], 62), oitava, dur ---- */
    /* palhetas com fole: sanfona, gaita, harmônio. brilho em Hz; incha 0 a 1,2 = volume no fim da nota */
    palheta(r, o = {}) {
      const L = notas(o.notas ?? o.nota ?? 'C4', o.oitava ?? 4), d = o.dur || 0.6, at = o.ataque || 0.025, inc = o.incha || 0.82, fc = 1 - Math.exp((-TAU * (o.brilho || 3000)) / SR), V = L.flatMap(m => { const f = hz(m); return [f * 0.9952, f * 1.0046, f, f * 2].map((q, j) => ({ dt: q / SR, ph: (m * 0.37 + j * 0.29) % 1, g: [0.42, 0.42, 0.34, 0.16][j] })); });
      let l1 = 0, l2 = 0;
      poe(r, d + 0.14, op(o, 'musica', 0.11 / Math.sqrt(L.length), 0.16), s => { let v = 0; for (const q of V) { q.ph += q.dt; v += serra(q.ph, q.dt) * q.g; } l1 += fc * (v - l1); l2 += fc * (l1 - l2); const e = s < at ? s / at : s < d ? 1 + (inc - 1) * Math.min(1, (s - at) / Math.max(0.01, d * 0.7)) : inc * Math.exp(-(s - d) * 32); return (l2 * 0.8 + l1 * 0.3) * e * (1 + 0.06 * Math.sin(TAU * 5.4 * s)); });
    },
    /* corda dedilhada: violão, harpa, cravo. abafa 0,98 (seco) a 0,999 (soa) */
    corda(r, o = {}) { const L = notas(o.notas ?? o.nota ?? 'E4', o.oitava ?? 4); L.forEach((m, k) => { const n = Math.max(2, Math.round(SR / hz(m))), b = new Float32Array(n), d = o.dur || 1.4, ab = o.abafa || 0.995; let l = 0; for (let i = 0; i < n; i++) b[i] = l += 0.6 * (R(i * 3 + m * 91) - l); let p = 0; poe(t0(r) + k * (o.arpejo || 0), d, op(o, 'musica', 0.34 / Math.sqrt(L.length), 0.12), s => { const q = (p + 1) % n, v = b[p]; b[p] = ab * 0.5 * (b[p] + b[q]); p = q; return v * Math.min(1, (d - s) * 30); }); }); },
    /* sopro: flauta, assobio */
    sopro(r, o = {}) { const f = nota(o, 'A5'), d = o.dur || 0.5; let l = 0; poe(r, d + 0.1, op(o, 'musica', 0.16, 0.2), (s, i) => { l += 0.12 * (R(i + 700) - l); const e = Math.min(1, s / 0.05) * (s < d ? 1 : Math.exp(-(s - d) * 40)), vib = 1 + 0.004 * Math.sin(TAU * 5.2 * s) * Math.min(1, s * 3); return (Math.sin(TAU * f * s * vib) + 0.22 * Math.sin(TAU * f * 2 * s) + 0.06 * Math.sin(TAU * f * 3 * s) + l * 0.35) * e; }); },
    baixo(r, o = {}) { const f = nota(o, 'D2'), d = o.dur || 0.3; let l = 0, ph = 0; poe(r, d + 0.08, op(o, 'musica', 0.34, 0.02), s => { ph += f / SR; l += 0.07 * (serra(ph, f / SR) - l); return (l * 1.2 + Math.sin(TAU * f * s) * 0.7) * Math.min(1, s * 150) * (s < d ? Math.exp(-3 * s) : Math.exp(-3 * d - (s - d) * 60)); }); },

    /* ---- ambiente ---- */
    chuva(r, o = {}) {
      const d = o.dur || 3, at = o.ataque || 0.5, g = o.g ?? 1, ini = t0(r), q = rnd;
      for (const p of [-0.6, 0.6]) { let l = 0, h = 0; poe(ini, d, { pista: 'ambiente', ...o, g: 0.2 * g, pan: p, eco: 0 }, (s, i) => { const x = R(i + (p > 0 ? 17011 : 0) + Math.floor(i / SR) * 7919); l += 0.62 * (x - l); h += 0.1 * (l - h); return (l - h) * Math.min(1, s / at) * Math.min(1, (d - s) / 0.25); }); }
      for (let k = 0; k < d * 34; k++) { const t = ini + q() * (d - 0.05), f = 900 + q() * 3600; poe(t, 0.03, { pista: 'ambiente', ...o, g: (0.03 + 0.05 * q()) * g * Math.min(1, (t - ini) / at), pan: q() * 1.6 - 0.8, eco: 0.1 }, s => Math.sin(TAU * f * s * (1 + 6 * s)) * Math.exp(-150 * s)); }
    },
    vento(r, o = {}) { const d = o.dur || 3, F = faixa(o.f || 420, 1.6); poe(r, d, op(o, 'ambiente', 0.5), (s, i) => F(R(i + 41000)) * (0.55 + 0.45 * Math.sin(TAU * 0.23 * s + 1) * Math.sin(TAU * 0.41 * s)) * Math.min(1, s / 0.6) * Math.min(1, (d - s) / 0.6)); },
    fogo(r, o = {}) { const d = o.dur || 2, g = o.g ?? 1; let l = 0; poe(r, d, op(o, 'ambiente', 1.1), (s, i) => { l += 0.05 * (R(i + 3) - l); return l * Math.min(1, s / 0.1) * Math.min(1, (d - s) / 0.15); }); for (let k = 0; k < d * 11; k++) A.tique(t0(r) + rnd() * (d - 0.05), { pista: 'ambiente', ...o, f: 2200 + rnd() * 3500, g: g * (0.3 + rnd() * 0.7), pan: rnd() - 0.5 }); },
    agua(r, o = {}) { const d = o.dur || 1.2, F = faixa(1100, 0.8); poe(r, d + 0.3, op(o, 'efeitos', 0.3, 0.15), (s, i) => F(R(i + 33000)) * Math.min(1, s / 0.05) * (s < d ? 1 : Math.exp(-(s - d) * 14))); for (let i = 0; i < d * 11; i++) A.pop(t0(r) + rnd() * d, { ...o, g: (o.g ?? 1) * 0.28, f: 380 + rnd() * 900, pan: rnd() - 0.5 }); },

    /* ---- efeitos ---- */
    passo(r, o = {}) { let l = 0; poe(r, 0.12, op(o, 'efeitos', 0.8, 0.1), (s, i) => { l += 0.09 * (R(i + 11000) - l); return l * 2.4 * Math.exp(-38 * s); }); },
    gota(r, o = {}) { poe(r, 0.14, op(o, 'efeitos', 0.5, 0.4), s => Math.sin(TAU * ((o.f || 420) * s + 5200 * s * s)) * Math.exp(-30 * s) * Math.min(1, s * 600)); },
    tique(r, o = {}) { const F = faixa(o.f || 2600, 5); poe(r, 0.05, op(o, 'efeitos', 0.9, 0.08), (s, i) => F(R(i + 4000)) * Math.exp(-120 * s)); },
    pop(r, o = {}) { const f = o.f || 420; poe(r, 0.13, op(o, 'efeitos', 0.34, 0.08), s => Math.sin(TAU * (f * s + f * 6 * s * s)) * Math.exp(-34 * s) * Math.min(1, s * 500)); },
    papel(r, o = {}) { const d = o.dur || 0.35, F = faixa(3600, 1.2); poe(r, d, op(o, 'efeitos', 0.4, 0.08), (s, i) => F(R(i + 21000)) * R(Math.floor(s / 0.012) * 311 + 77) ** 2 * Math.sin((Math.PI * s) / d)); },
    estalo(r, o = {}) { for (let k = 0; k < 5; k++) { let l = 0; poe(t0(r) + k * k * 0.006, 0.05, op(o, 'efeitos', 0.5 / (k + 1), 0.2), (s, i) => { const x = R(i + k * 5003); l += 0.12 * (x - l); return (x - l) * Math.exp(-190 * s); }); } },
    rangido(r, o = {}) { const d = o.dur || 0.5, f = o.f || 90, F = faixa(760, 7); let ph = 0; poe(r, d, op(o, 'efeitos', 0.3, 0.15), s => { ph += (f * (0.8 + 0.5 * s / d + 0.25 * Math.sin(TAU * 7 * s))) / SR; return F(serra(ph, f / SR)) * Math.min(1, s / (d * 0.6)) * Math.min(1, (d - s) * 14); }); },
    /* passagem de ar: chicote de câmera, porta, bandeira. grave: true para algo grande */
    sopra(r, o = {}) { const d = o.dur || 0.5, c = o.grave ? 260 : 900; let l = 0, h = 0; poe(r, d, op(o, 'efeitos', 0.55, 0.1), (s, i) => { const u = s / d, k = Math.min(0.5, (TAU * c * (0.5 + 2.2 * Math.sin(Math.PI * u))) / SR), x = R(i + 52000); l += k * (x - l); h += k * 0.25 * (l - h); return (l - h) * Math.sin(Math.PI * u) ** 2 * 2; }); },
    baque(r, o = {}) { let ph = 0, l = 0; poe(r, o.dur || 0.6, op(o, 'efeitos', 0.8, 0.2), (s, i) => { ph += (TAU * (38 + 110 * Math.exp(-s * 22))) / SR; l += 0.08 * (R(i + 60000) - l); return Math.sin(ph) * Math.exp(-7 * s) + l * 1.6 * Math.exp(-26 * s); }); },
  };
  await escrever(A);

  /* cada pista se abaixa na fala, na medida dela, e só então vai para a mesa */
  const curvas = new Map(), palavras = a.palavras || [];
  for (const [, p] of pistas) {
    if (!curvas.has(p.abaixa)) curvas.set(p.abaixa, palavras.length && p.abaixa ? curvaDaFala(palavras, N, p.abaixa) : null);
    const G = curvas.get(p.abaixa);
    for (const x of [...p.som, ...p.eco]) for (let s = 0; s < N; s++) x[s] *= p.g * (G ? G[s] : 1);
    for (const [P, alvo] of [[p.som, a.mestre], [p.eco, a.perto]]) { const b = ctx.createBuffer(2, N, SR); P.forEach((x, k) => b.copyToChannel(x, k)); const f = ctx.createBufferSource(); f.buffer = b; f.connect(alvo); f.start(0); }
  }
  /* para trilha.js salvar e medir pista por pista */
  window.motor.pistas = async () => {
    const o = [];
    for (const [nome, p] of pistas) {
      const v = new DataView(new ArrayBuffer(N * 4));
      for (let s = 0; s < N; s++) for (let k = 0; k < 2; k++) v.setInt16(s * 4 + k * 2, Math.max(-1, Math.min(1, p.som[k][s] * 0.6)) * 32767, true);
      await fetch(`/recebe/pista-${encodeURIComponent(nome)}.pcm`, { method: 'POST', body: v.buffer });
      o.push(nome);
    }
    return o;
  };
}
