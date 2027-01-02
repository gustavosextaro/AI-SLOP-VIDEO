/* VOZ: ler, medir, aparar silêncios, afinar o alinhamento e dizer em que estado a voz está.
   Nada aqui muda a fala: só o volume de cada frase e o tamanho das pausas. */
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  { spawnSync } = require('child_process'),
  { normalizar } = require('./util');
const SR = 48000, QUADRO = 0.01;
const db = v => 10 * Math.log10(v + 1e-12);
const mediana = a => [...a].sort((x, y) => x - y)[a.length >> 1];

/* qualquer áudio → amostras mono 48 kHz de 16 bits */
function lerVoz(f) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', f, '-ar', SR, '-ac', '1', '-f', 's16le', '-'], { maxBuffer: 1 << 29 });
  if (r.error || r.status) throw Error(`não consegui ler ${f}: ${r.error ? r.error.code : r.stderr}`);
  return new Int16Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.length >> 1) * 2));
}
const gravarVoz = (f, x) => fs.writeFileSync(f, require('./som').wav(Buffer.from(x.buffer, x.byteOffset, x.length * 2)));
/* volume em dBFS a cada 10 ms */
function envelope(x) {
  const n = Math.round(QUADRO * SR), o = new Float32Array(Math.ceil(x.length / n));
  for (let i = 0; i < o.length; i++) { let s = 0, k = 0; for (let j = i * n; j < Math.min(x.length, (i + 1) * n); j++, k++) s += x[j] * x[j]; o[i] = db(s / Math.max(1, k) / 32768 ** 2); }
  return o;
}
/* o que é silêncio NESTA gravação: entre o fundo e a fala. Gravação com ruído tem fundo alto; voz sintética, quase zero */
function limiar(E) {
  const v = [...E].sort((a, b) => a - b), fundo = Math.max(-75, v[Math.floor(v.length * 0.05)]), fala = v[Math.floor(v.length * 0.8)];
  return Math.min(fala - 16, Math.max(fundo + 8, fala - 28));
}
function silencios(E, corte, min = 0.12) {
  const o = [];
  let a = -1;
  for (let i = 0; i <= E.length; i++) {
    const quieto = i < E.length && E[i] < corte;
    if (quieto && a < 0) a = i;
    if (!quieto && a >= 0) { if ((i - a) * QUADRO >= min) o.push([a * QUADRO, i * QUADRO]); a = -1; }
  }
  return o;
}
const nivelEntre = (E, a, b) => { let s = 0, n = 0; for (let i = Math.floor(a / QUADRO); i < Math.min(E.length, Math.ceil(b / QUADRO)); i++, n++) s += 10 ** (E[i] / 10); return n ? db(s / n) : -99; };

/* frases: palavras separadas por menos de "pausa" segundos */
function frases(words, pausa = 0.13) {
  const F = [];
  words.forEach((w, i) => { const u = F.at(-1); if (u && w.start - u.b < pausa) { u.b = Math.max(u.b, w.end); u.ate = i; } else F.push({ a: w.start, b: w.end, de: i, ate: i }); });
  return F;
}
/* aproxima cada frase da mediana. forca 0,6 anda 60% do caminho: a atuação continua, o susto de volume some */
function nivelar(x, words, { forca = 0.6, teto = 5 } = {}) {
  const E = envelope(x), F = frases(words), nv = F.map(f => nivelEntre(E, f.a, f.b)), med = mediana(nv), g = nv.map(v => Math.max(-teto, Math.min(teto, (med - v) * forca))), y = new Float64Array(x.length);
  let k = 0, pico = 1;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    while (k < F.length - 1 && t >= F[k + 1].a - 0.02) k++;
    let d = g[k];
    // entre uma frase e outra o volume muda aos poucos, dentro da pausa
    if (k < F.length - 1 && t > F[k].b + 0.02) { const a = F[k].b + 0.02, b = F[k + 1].a - 0.02; d = b > a ? g[k] + (g[k + 1] - g[k]) * Math.min(1, (t - a) / (b - a)) : g[k + 1]; }
    y[i] = x[i] * 10 ** (d / 20);
    pico = Math.max(pico, Math.abs(y[i]));
  }
  const e = Math.min(1, 32000 / pico), desvio = a => { const m = a.reduce((s, v) => s + v, 0) / a.length; return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length); };
  return { x: Int16Array.from(y, v => Math.round(v * e)), frases: F.map((f, i) => ({ ...f, nivel: nv[i], ganho: g[i] })), antes: desvio(nv), depois: desvio(nv.map((v, i) => v + g[i])) };
}

/* pausas pedidas no roteiro: "[pausa 1.2]" entre duas palavras. Devolve { palavras, pausas: Map(índice da palavra anterior → segundos) } */
function lerPausas(texto) {
  const pausas = new Map(), palavras = [];
  for (const p of texto.split(/(\[[^\]]*\])/)) {
    const m = p.match(/^\[\s*pausa\s+(\d+(?:[.,]\d+)?)\s*s?\s*\]$/i);
    if (m) { if (!palavras.length) throw Error('[pausa] no começo do roteiro não tem palavra antes dela'); pausas.set(palavras.length - 1, +m[1].replace(',', '.')); }
    else if (/^\[/.test(p)) { if (/pausa/i.test(p)) throw Error(`não entendi "${p}": escreva [pausa 1.2]`); }
    else for (const w of p.split(/\s+/)) if (/[\p{L}\p{N}]/u.test(w)) palavras.push(w);
  }
  return { palavras, pausas };
}
/* acelera sem mudar o tom. Devolve o som e quanto ele encolheu de verdade, para os tempos andarem junto */
function acelerar(x, vezes) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-f', 's16le', '-ar', SR, '-ac', '1', '-i', 'pipe:0', '-af', `atempo=${vezes}`, '-f', 's16le', '-'], { input: Buffer.from(x.buffer, x.byteOffset, x.length * 2), maxBuffer: 1 << 29 });
  if (r.error || r.status) throw Error(`não consegui acelerar o áudio: ${r.error ? r.error.code : r.stderr}`);
  return { x: new Int16Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.length >> 1) * 2)), t: v => +(v / vezes).toFixed(3) };
}
/* acima: dB somados ao limite de silêncio. Voz sintética deixa cauda e respiro baixinhos que não são fala: com 8 eles contam como pausa.
   ajusta só o miolo dos silêncios. max: silêncio maior que isto, sem pedido no roteiro, cai para "sobra" */
function ritmar(x, words, pausas = new Map(), { max = 0.36, sobra = 0.3, acima = 0 } = {}) {
  words = words.map(w => ({ ...w }));
  const E = envelope(x), S = silencios(E, limiar(E) + acima, 0.08), total = x.length / SR, cortes = [], perdidas = new Set(pausas.keys()), feitas = [];
  for (const [s, e] of S) {
    if (s < 0.05 || e > total - 0.05) continue;
    const m = (s + e) / 2;
    // depois de qual palavra este silêncio vem
    let i = -1;
    for (let k = 0; k < words.length - 1; k++) if (words[k].start < m && words[k + 1].end > m && Math.max(words[k + 1].start, m) - Math.min(words[k].end, m) >= 0) { const d = Math.min(Math.abs(words[k + 1].start - m), Math.abs(words[k].end - m)); if (i < 0 || d < cortes.d) { i = k; cortes.d = d; } }
    // a palavra acaba onde o som acaba: senão ela se estica por cima da pausa que vai ser aberta aqui
    if (i >= 0) { const p = words[i], q = words[i + 1]; if (p.end > s + 0.03 && p.start < s - 0.04) p.end = +(s + 0.03).toFixed(3); if (q.start < e - 0.02 && q.end > e + 0.02 && q.start > s - 0.04) q.start = +(e - 0.02).toFixed(3); }
    const pedido = perdidas.has(i) ? pausas.get(i) : undefined, d = e - s, alvo = pedido ?? (d > max ? sobra : d);
    if (pedido !== undefined) { perdidas.delete(i); feitas.push([i, d, alvo]); }
    if (Math.abs(alvo - d) >= 0.02) cortes.push({ m, muda: alvo - d });
  }
  const partes = [], mapa = [];
  let lido = 0, desl = 0;
  for (const { m, muda } of cortes) {
    const a = muda < 0 ? m + muda / 2 : m, b = muda < 0 ? m - muda / 2 : m;
    partes.push(x.subarray(Math.round(lido * SR), Math.round(a * SR)));
    if (muda > 0) partes.push(new Int16Array(Math.round(muda * SR)));
    desl += muda;
    mapa.push([m, desl]);
    lido = b;
  }
  partes.push(x.subarray(Math.round(lido * SR)));
  const y = new Int16Array(partes.reduce((s, p) => s + p.length, 0));
  partes.reduce((o, p) => (y.set(p, o), o + p.length), 0);
  const novo = t => { let d = 0; for (const [m, v] of mapa) if (t > m) d = v; return +(t + d).toFixed(3); };
  return { x: y, words: words.map(w => ({ ...w, start: novo(w.start), end: novo(w.end) })), novo, feitas, perdidas: [...perdidas], cortes: cortes.length };
}

/* encosta cada palavra nos silêncios medidos. A transcrição estica a palavra vizinha por cima da pausa, ou pula a pausa */
function afinar(words, E) {
  const w = words.map(p => ({ ...p })), corte = limiar(E), S = silencios(E, corte, 0.14);
  for (const [s, e] of S) {
    // a fronteira mais provável é a mais próxima do silêncio, com preferência por pontuação
    let b = -1, bd = 0.6;
    for (let i = 1; i < w.length; i++) { const x = w[i].start, d = (x < s ? s - x : x > e ? x - e : 0) + (/[.,:;?!…]["”»)]?$/.test(w[i - 1].text) ? 0 : 0.25); if (d < bd) { bd = d; b = i; } }
    if (b < 0) continue;
    const p = w[b - 1], q = w[b];
    if (p.start >= s - 0.04 || q.end <= e + 0.02) continue; // a palavra cabe toda no silêncio: não é ajuste, é erro, e palavrasSuspeitas acusa
    p.end = Math.min(p.end, s + 0.03);
    q.start = e - 0.02;
  }
  // palavra espremida no meio da fala: a transcrição deu o tempo dela à vizinha. Devolve só o mínimo, tirado de quem tem sobra
  const letras = p => Math.max(1, normalizar(p.text).length), sobra = p => p.end - p.start - letras(p) * 0.045;
  for (let i = 0; i < w.length; i++) {
    const p = w[i], falta = letras(p) * 0.04 - (p.end - p.start), a = w[i - 1], b = w[i + 1];
    if (letras(p) < 3 || falta <= 0) continue;
    const da = a && p.start - a.end < 0.03 ? Math.max(0, sobra(a)) : 0, db = b && b.start - p.end < 0.03 ? Math.max(0, sobra(b)) : 0, tira = Math.min(falta, da + db);
    if (tira <= 0) continue;
    if (da) { p.start -= (tira * da) / (da + db); a.end = Math.min(a.end, p.start); }
    if (db) { p.end += (tira * db) / (da + db); b.start = Math.max(b.start, p.end); }
  }
  for (let i = 1; i < w.length; i++) { if (w[i].start < w[i - 1].start + 0.02) w[i].start = w[i - 1].start + 0.02; if (w[i - 1].end > w[i].start) w[i - 1].end = Math.max(w[i - 1].start + 0.02, w[i].start); if (w[i].end < w[i].start + 0.02) w[i].end = w[i].start + 0.02; }
  for (const p of w) { p.start = +p.start.toFixed(3); p.end = +p.end.toFixed(3); }
  return w;
}
/* o fim da palavra não passa por cima do silêncio medido, e a seguinte não começa dentro dele. Vale também para tempos que vieram prontos */
function aparar(words, E, min = 0.14) {
  const w = words.map(p => ({ ...p }));
  for (const [s, e] of silencios(E, limiar(E), min)) for (let i = 0; i < w.length; i++) {
    const p = w[i], q = w[i + 1], antes = s - p.start, depois = p.end - e;
    if (antes < 0.04 || p.end <= s + 0.03) continue;
    // som depois do silêncio, dentro da mesma palavra: só é da vizinha se a pausa é longa e a palavra já coube inteira antes dela
    if (depois > 0.06 && !(q && e - s >= 0.3 && antes >= normalizar(p.text).length * 0.045 && depois < antes)) continue;
    p.end = +(s + 0.03).toFixed(3);
    if (q && q.end > e + 0.02 && (q.start < e - 0.02 || depois > 0.06)) q.start = +(e - 0.02).toFixed(3);
  }
  // começo de frase que caiu inteiro dentro da pausa ("O", "Em"): a fala dele está logo depois do silêncio, junto da palavra seguinte
  for (const [s, e] of silencios(E, limiar(E), min)) {
    const i = w.findIndex(p => p.start >= s - 0.04 && p.end <= e + 0.04 && p.end > s + 0.04); if (i < 1 || !/[.,:;?!…]["”»)]?$/.test(w[i - 1].text)) continue;
    let j = i; while (j < w.length && w[j].end <= e + 0.04) j++;
    const q = w[j], ini = e - 0.02; if (!q || q.end - ini < 0.12) continue;
    const pede = w.slice(i, j).map(p => Math.max(0.05, normalizar(p.text).length * 0.045)), soma = pede.reduce((a, b) => a + b, 0), k = Math.min(1, ((q.end - ini) * 0.5) / soma); let t = ini;
    for (let n = i; n < j; n++) { w[n].start = +t.toFixed(3); t += pede[n - i] * k; w[n].end = +t.toFixed(3); }
    q.start = +Math.max(q.start, t).toFixed(3);
  }
  return w;
}
/* tempos que vieram com o áudio, em qualquer formato aceito: { words: [{ text, start, end }] } ou o alinhamento por letra da ElevenLabs
   ({ alignment: { characters, character_start_times_seconds, character_end_times_seconds } }). Direções entre colchetes somem */
function lerTempos(j) {
  const a = j.alignment || j, { limparPalavras } = require('./tempo');
  if (!a.characters) return limparPalavras(j);
  const s = a.character_start_times_seconds, e = a.character_end_times_seconds, w = [];
  let k = null;
  a.characters.forEach((c, i) => { if (/\s/.test(c)) k = null; else { if (!k) w.push((k = { text: '', start: s[i], end: e[i] })); k.text += c; k.end = e[i]; } });
  return limparPalavras(w);
}
/* ---- tempos corrigidos à mão ----
   fidelidade.json guarda os tempos que o programa escreveu por último. O que está diferente em alinhamento.json foi uma pessoa que mudou */
const lista = J => (J.falas ? Object.fromEntries(Object.entries(J.falas).map(([k, q]) => [k, q.words])) : { voz: J.words || J });
const automatico = J => Object.fromEntries(Object.entries(lista(J)).map(([k, W]) => [k, W.map(w => [w.text, w.start, w.end])]));
/* [{ fala, i, texto, auto: [a, b], start, end }]; null quando não dá para saber (projeto de antes disto) */
function correcoes(pasta) {
  const A = path.join(pasta, 'audio/alinhamento.json'), F = path.join(pasta, 'audio/fidelidade.json');
  if (!fs.existsSync(A) || !fs.existsSync(F)) return [];
  const J = JSON.parse(fs.readFileSync(A, 'utf8')), T = JSON.parse(fs.readFileSync(F, 'utf8')).automatico;
  if (J.teste) return [];
  if (!T) return null;
  return Object.entries(lista(J)).flatMap(([fala, W]) => W.map((w, i) => ({ fala, i, texto: w.text, auto: ((T[fala] || [])[i] || []).slice(1), start: w.start, end: w.end, velho: ((T[fala] || [])[i] || [])[0] })).filter(c => c.velho !== c.texto || Math.abs(c.auto[0] - c.start) > 0.0015 || Math.abs(c.auto[1] - c.end) > 0.0015).map(({ velho, ...c }) => c));
}
/* palavra que caiu no silêncio, ou com duração que nenhuma boca consegue. Limites de fala real em português */
function palavrasSuspeitas(words, E) {
  const S = [...silencios(E, limiar(E), 0.14), [E.length * QUADRO, Infinity]], o = []; // depois do fim do áudio também não há voz
  words.forEach((w, i) => {
    const l = normalizar(w.text).length, d = w.end - w.start, motivos = [];
    // o "p" e o "t" calam a voz por um instante: só conta silêncio de verdade cobrindo a maior parte da palavra
    if (S.reduce((s, [a, b]) => s + Math.max(0, Math.min(b, w.end) - Math.max(a, w.start)), 0) > d * 0.7) motivos.push('caiu no silêncio');
    if (l > 3 && d < l * 0.022) motivos.push(`curta demais (${Math.round(d * 1000)} ms para ${l} letras)`);
    if (l && d > 0.9 + l * 0.16) motivos.push(`longa demais (${d.toFixed(1)} s para ${l} letras)`);
    if (motivos.length) o.push({ i, palavra: w.text, em: w.start, motivo: motivos.join(' e ') });
  });
  return o;
}

/* ---- estado da voz ----
   nao-conferida  ninguém comparou o áudio com o roteiro, ou o áudio mudou depois da conferência
   conferida      transcrita sem ver o roteiro, igual a ele, e medida. FALTA UMA PESSOA OUVIR. Pode entregar, com o aviso à vista
   ouvida         uma pessoa ouviu inteira, na página de ouvir-voz.js. Nenhum outro caminho chega aqui */
const TEXTO = {
  'nao-conferida': 'voz não conferida',
  conferida: 'voz conferida por transcrição e medição. FALTA UMA PESSOA OUVIR',
  ouvida: 'voz ouvida e aprovada por uma pessoa',
};
const audios = pasta => {
  const f = path.join(pasta, 'audio/alinhamento.json'), J = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
  if (!J) return [];
  return (J.falas ? Object.values(J.falas) : [{ arquivo: 'voz.wav', words: J.words || J }]).map(q => ({ arquivo: path.join(pasta, 'audio', q.arquivo), words: q.words })).filter(q => fs.existsSync(q.arquivo));
};
/* impressão digital do que se ouve: som, e não o cabeçalho do arquivo */
const digital = pasta => { const h = crypto.createHash('sha256'), L = audios(pasta); for (const q of L) h.update(fs.readFileSync(q.arquivo)); return L.length ? h.digest('hex') : null; };
/* as mesmas medidas que alinhar.js faz, refeitas sobre os arquivos de agora */
function suspeitasDe(pasta) {
  return audios(pasta).flatMap(q => palavrasSuspeitas(q.words.filter(w => !w.type || w.type === 'word'), envelope(lerVoz(q.arquivo))).map(s => ({ ...s, arquivo: path.basename(q.arquivo) })));
}
function estadoDaVoz(pasta) {
  const f = path.join(pasta, 'audio/fidelidade.json'), diz = (estado, porque, mais) => ({ estado, texto: TEXTO[estado] + (porque ? ` (${porque})` : ''), falta: estado === 'ouvida' ? null : estado === 'conferida' ? 'uma pessoa ouvir a voz' : 'conferir a voz', ...mais });
  if (!fs.existsSync(f)) return diz('nao-conferida', 'sem fidelidade.json');
  const q = JSON.parse(fs.readFileSync(f, 'utf8')), agora = digital(pasta), antigo = !q.sha256;
  if (!antigo && q.sha256 !== agora) return diz('nao-conferida', 'o áudio mudou depois da conferência');
  if (q.ouvida && q.ouvida.sha256 === agora && q.ouvida.pagina) return diz('ouvida', q.ouvida.em.slice(0, 10), { antigo });
  if (q.problema && q.problema.sha256 === agora) return diz('nao-conferida', `a pessoa apontou um problema: ${q.problema.nota}`);
  if (q.revisar && !q.aceito) return diz('nao-conferida', 'há divergências por revisar', { antigo });
  if ((q.suspeitas || []).length && !q.aceito) return diz('nao-conferida', `${q.suspeitas.length} palavra(s) com tempo suspeito`, { antigo });
  if (/fornecidos$/.test(q.fonte || '')) return diz('nao-conferida', 'os tempos vieram prontos: ninguém transcreveu este áudio', { antigo });
  return diz('conferida', q.aceito ? `ressalvas aceitas: ${q.aceito}` : '', { antigo });
}
/* depois de um ajuste que só mexe em volume e pausa: o texto conferido continua valendo, os tempos são medidos de novo,
   e quem tinha ouvido precisa ouvir a versão nova */
function carimbarAjuste(pasta, ajuste, mais = {}) {
  const f = path.join(pasta, 'audio/fidelidade.json');
  if (!fs.existsSync(f)) return;
  const q = JSON.parse(fs.readFileSync(f, 'utf8'));
  Object.assign(q, { versao: 2, sha256: digital(pasta), suspeitas: suspeitasDe(pasta), ajustes: [...(q.ajustes || []), ajuste], ...mais });
  delete q.ouvida;
  delete q.problema;
  fs.writeFileSync(f, JSON.stringify(q, null, 1));
}
module.exports = { carimbarAjuste, SR, lerVoz, gravarVoz, envelope, limiar, silencios, frases, nivelar, lerPausas, acelerar, ritmar, afinar, aparar, lerTempos, automatico, correcoes, palavrasSuspeitas, estadoDaVoz, digital, audios, suspeitasDe, nivelEntre };
