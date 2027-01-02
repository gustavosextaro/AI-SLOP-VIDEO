/* O DESENHO, MEDIDO: cenário, lugares, poses, rostos, luz e vida, antes de animar tudo (--estilo) e no vídeo pronto (conferir.js).
   Duas fontes: os pontos da imagem e o que a cena anotou (figura.js e cenario.js anotam sozinhos; o resto usa palco.anota).
   REPROVA só em ilustração feita com chapas.js, que é onde os limites foram calibrados. Em 3D e em outras técnicas a mesma medida
   vira pergunta na crítica. Medida não diz se está bonito: diz que está vazio, repetido, duro ou parado.
   De propósito? Uma linha em "Estilo e técnica" ou em qualquer parte de direcao.md:
     - de propósito, fundo: por que este vídeo vive no vazio      (assuntos: fundo, lugar, pose, rosto, luz, parado) */
const { lerDirecao } = require('./livre/direcao');
const L = 135, A = 240, B = 9, NX = L / B, NY = Math.floor(A / B), ASSUNTOS = ['fundo', 'lugar', 'pose', 'rosto', 'luz', 'parado'];
const LISO = 0.27, VAZIO = 0.5, CAMADAS = 4, LUGAR = 0.1, POSE = 0.26, PARENTE = 0.5, CONTRASTE = 14;
const limita = (v, a, b) => Math.max(a, Math.min(b, v)), mediana = a => [...a].sort((x, y) => x - y)[a.length >> 1], arred = v => +v.toFixed(2);

/* imagem inteira para 135x240, por média: grão e retícula somem, desenho fica */
async function reduz(png) {
  const { createCanvas, loadImage } = require('@napi-rs/canvas'), im = await loadImage(png), c = createCanvas(im.width, im.height), g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, im.width, im.height).data, q = new Float32Array(L * A * 3), kx = im.width / L, ky = im.height / A;
  for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
    const x0 = Math.floor(x * kx), x1 = Math.floor((x + 1) * kx), y0 = Math.floor(y * ky), y1 = Math.floor((y + 1) * ky);
    let r = 0, v = 0, b = 0, n = 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const k = (j * im.width + i) * 4; r += d[k]; v += d[k + 1]; b += d[k + 2]; n++; }
    const o = (y * L + x) * 3; q[o] = r / n; q[o + 1] = v / n; q[o + 2] = b / n;
  }
  return q;
}
/* quadradinho a quadradinho: liso é o que não tem desenho nem depois de descontar o degradê */
function blocos(q) {
  const m = [];
  for (let by = 0; by < NY; by++) for (let bx = 0; bx < NX; bx++) {
    let v = 0; const cor = [];
    for (let k = 0; k < 3; k++) {
      let s = 0, sx = 0, sy = 0, s2 = 0, sxx = 0;
      for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) { const p = q[((by * B + y) * L + bx * B + x) * 3 + k], X = x - 4, Y = y - 4; s += p; sx += p * X; sy += p * Y; s2 += p * p; sxx += X * X; }
      const n = B * B; v += Math.max(0, s2 / n - (s / n) ** 2 - (sx * sx + sy * sy) / sxx / n); cor.push(s / n);
    }
    m.push({ liso: Math.sqrt(v / 3) < 3, cor });
  }
  return m;
}
const luz = c => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
const caixa = g => [g.x - g.h * 0.24, g.y - g.h, g.x + g.h * 0.24, g.y];
const unicos = (N, tipo, chave) => [...new Map(N.filter(n => n.tipo === tipo).map(n => [chave(n), n])).values()];
const pessoas = N => unicos(N, 'gente', n => `${n.nome}|${n.sem}|${Math.round(n.x / 40)}`);
/* o que dá para dizer de um quadro. q: imagem reduzida; N: notas da cena; zonas: caixas de rosto */
function quadro({ t, q, N = [], zonas = [], cena }) {
  const b = blocos(q), G = pessoas(N), rostos = zonas.filter(z => z.tipo === 'rosto').map(z => [z.x0, z.y0, z.x1, z.y1]), C = [...G.map(caixa), ...rostos], dentro = (i, F) => { const x = ((i % NX) + 0.5) * 72, y = ((i / NX | 0) + 0.5) * 72; return F.some(c => x > c[0] && x < c[2] && y > c[1] && y < c[3]); };
  const fundo = b.map((v, i) => [v, i]).filter(([, i]) => !dentro(i, C)).map(([v]) => v), sobra = fundo.length / b.length;
  const camadas = unicos(N, 'camada', n => n.nome).map(n => n.nome), pecas = unicos(N, 'peça', n => n.nome).map(n => n.nome), hora = (N.find(n => n.tipo === 'hora') || {}).nome || (N.find(n => n.tipo === 'blocos') || {}).hora;
  /* o fundo encosta na figura com que diferença de claro e escuro? */
  const area = c => (c[2] - c[0]) * (c[3] - c[1]), contraste = rostos.filter(c => area(c) > 9000 && area(c) < 1080 * 1920 * 0.25).sort((x, y) => area(y) - area(x)).slice(0, 1).map(c => {
    const w = c[2] - c[0], h = c[3] - c[1], fora = [c[0] - w * 0.55, c[1] - h * 0.4, c[2] + w * 0.55, c[3] - h * 0.1], m = [];
    let f = 0, n = 0;
    b.forEach((v, i) => { if (dentro(i, [c])) { f += luz(v.cor); n++; } else if (dentro(i, [fora])) m.push(luz(v.cor)); });
    return n && m.length ? Math.abs(f / n - m.reduce((s, v) => s + v, 0) / m.length) : 99;
  });
  const cores = b.map((v, i) => (dentro(i, C) ? null : v.cor));
  return { t, cena, liso: sobra > 0.25 ? fundo.filter(v => v.liso).length / fundo.length : null, camadas, pecas, materiais: unicos(N, 'material', n => n.nome).map(n => n.nome), hora, gente: G, contraste, rostos: zonas.filter(z => z.tipo === 'rosto'), cores, chapas: N.some(n => n.tipo === 'chapas' || n.tipo === 'gente'), aberto: !G.some(g => g.h > 1700) };
}
/* dois lugares: 0 igual, 1 nada a ver. Cor e desenho do fundo, região por região */
function lugares(a, b) {
  let s = 0, n = 0;
  a.cores.forEach((c, i) => { const d = b.cores[i]; if (!c || !d) return; s += Math.min(1, (Math.abs(c[0] - d[0]) + Math.abs(c[1] - d[1]) + Math.abs(c[2] - d[2])) / 3 / 90); n++; });
  const cor = n ? s / n : 1, X = new Set([...a.camadas, ...a.pecas]), Y = new Set([...b.camadas, ...b.pecas]), U = new Set([...X, ...Y]);
  return U.size > 3 ? 0.5 * cor + 0.5 * (1 - [...X].filter(k => Y.has(k)).length / U.size) : cor;
}
const dura = g => { const p = g.pose, m = p.maos, cai = m.every(v => v[1] > 0.72); return Math.abs(p.lean) < 0.06 && Math.abs(p.ombros) < 0.1 && Math.abs(p.quadril) < 0.1 && Math.abs(p.curva) < 0.13 && (Math.hypot(m[0][0] - m[1][0], m[0][1] - m[1][1]) < 0.16 || cai) && p.pes.every(v => Math.abs(v[1]) < 0.07); };
const difPose = (a, b) => { const v = p => [p.v * 0.6, p.lean * 2, p.ombros * 1.5, p.quadril * 1.5, p.curva * 0.8, p.qy * 0.8, ...p.maos.flat(), ...p.pes.flat()], x = v(a.pose), y = v(b.pose); return Math.sqrt(x.reduce((s, q, i) => s + (q - y[i]) ** 2, 0)) / 1.6; };
const mexeu = (a, b) => difPose(a, b) + a.cara.reduce((s, v, i) => s + Math.abs(v - b.cara[i]), 0) + Math.abs(a.x - b.x) / a.h;
const propositos = pasta => Object.values(lerDirecao(pasta) || {}).join('\n').split('\n').map(l => l.match(/^[-*\s]*de propósito,?\s*([a-zçã]+)\s*:\s*(.+)$/i)).filter(m => m && ASSUNTOS.includes(m[1].toLowerCase()) && m[2].trim().length >= 40).map(m => [m[1].toLowerCase(), m[2].trim()]);

/* Q: quadros medidos, cada um com .depois (a gente do mesmo quadro 0,3 s adiante). Devolve { reprova, pergunta, medida } */
async function avaliar(Q, { pasta, historia } = {}) {
  const { distancia } = await import('./livre/tracos.mjs'), P = [], quando = q => `${q.t.toFixed(1)} s`, livre = new Map(pasta ? propositos(pasta) : []), diz = (assunto, titulo, texto) => P.push({ assunto, titulo, texto });
  const abertos = Q.filter(q => q.aberto && q.liso !== null), lisos = Q.filter(q => q.liso !== null), med = lisos.length ? mediana(lisos.map(q => q.liso)) : 0, vazios = lisos.filter(q => q.liso > VAZIO);
  if (med > LISO || vazios.length) { const pior = lisos.reduce((a, b) => (b.liso > a.liso ? b : a)); diz('fundo', 'cenário vazio', `${Math.round(med * 100)}% do fundo é cor lisa ou degradê, sem desenho (o limite é ${LISO * 100}%); o pior é ${quando(pior)}, com ${Math.round(pior.liso * 100)}%. Ponha camada na frente, chão com marca, objeto com uso e céu desenhado (X.cenario)`); }
  const rasos = abertos.filter(q => q.camadas.length && q.camadas.length < CAMADAS);
  if (rasos.length > abertos.length / 3) diz('fundo', 'poucas camadas', `em ${rasos.map(quando).join(', ')} há só ${Math.min(...rasos.map(q => q.camadas.length))} camada(s) de cenário (${rasos[0].camadas.join(', ')}); uma cena aberta pede ${CAMADAS}: céu, longe, meio e frente. Desenhou por conta própria? palco.anota('camada', { nome: 'muro' })`);
  const semNota = abertos.filter(q => q.chapas && !q.camadas.length);
  if (semNota.length) P.push({ assunto: 'fundo', titulo: 'camadas não anotadas', texto: `em ${semNota.map(quando).join(', ')} não sei quantas camadas o cenário tem. Conte: céu, longe, meio e frente aparecem separados, com algo passando na frente da câmera?`, so: true });
  const cenas = [...new Map(abertos.map(q => [q.cena, q])).values()];
  if (cenas.length > 2) {
    const pares = cenas.flatMap((a, i) => cenas.slice(i + 1).map(b => [lugares(a, b), a, b])), iguais = pares.filter(p => p[0] < LUGAR), grupo = new Set(iguais.flatMap(p => [p[1], p[2]]));
    if (grupo.size > cenas.length * 0.6) diz('lugar', 'tudo no mesmo lugar', `os fundos de ${[...grupo].map(quando).join(', ')} são quase a mesma imagem. Cada lugar pede horizonte, construção, chão e hora próprios`);
  }
  const G = Q.flatMap(q => q.gente.filter(g => g.h > 420).map(g => ({ ...g, q })));
  const duras = G.filter(dura);
  if (duras.length && duras.length >= G.length / 2) diz('pose', 'corpo duro', `${duras.length} de ${G.length} figura(s) em pé, de frente e simétricas (${[...new Set(duras.map(g => `${g.nome || 'alguém'} em ${quando(g.q)}`))].slice(0, 4).join('; ')}). Peso numa perna, ombro contra quadril e um gesto que diga o sentimento: X.figura.pose`);
  const unicas = [...new Map(G.map(g => [`${g.q.t}|${g.sem}`, g])).values()];
  if (unicas.length > 2) { const d = unicas.flatMap((a, i) => unicas.slice(i + 1).map(b => Math.min(difPose(a, b)))); if (mediana(d) < POSE) diz('pose', 'sempre a mesma pose', `as poses dos quadros quase não mudam entre si (diferença ${arred(mediana(d))}; o mínimo é ${POSE}). Quem não lê a legenda não sabe o que cada um sente`); }
  const elenco = [...new Map(Q.flatMap(q => q.gente.filter(g => g.traco && g.h > 300)).map(g => [g.nome || g.sem, g])).values()], pares = elenco.flatMap((a, i) => elenco.slice(i + 1).map(b => [distancia(a.traco, b.traco), a, b])).filter(p => p[0] < PARENTE);
  if (pares.length) diz('rosto', 'rostos parentes', `${pares.slice(0, 4).map(([d, a, b]) => `${a.nome || 'ficha ' + a.sem} e ${b.nome || 'ficha ' + b.sem} (${arred(d)})`).join('; ')}: menos de ${PARENTE} de diferença. Mude formato do rosto, olho, nariz, idade, cabelo ou corpo, ou deixe X.figura.elenco sortear`);
  const apagados = Q.filter(q => q.contraste.some(c => c < CONTRASTE)), nr = Q.filter(q => q.contraste.length).length;
  if (apagados.length > nr / 2) diz('luz', 'rosto some no fundo', `em ${apagados.map(quando).join(', ')} o rosto e o que está atrás dele têm quase a mesma claridade. Escureça ou clareie o fundo ali, ou ponha um facho atrás`);
  const horas = new Set(Q.map(q => q.hora).filter(Boolean));
  if (historia && cenas.length > 2 && horas.size < 2) P.push({ assunto: 'luz', titulo: 'luz igual do começo ao fim', texto: `os quadros têm ${horas.size ? `a mesma hora (${[...horas][0]})` : 'nenhuma hora anotada'}. A luz muda quando a história muda?`, so: true });
  const parados = Q.flatMap(q => (q.depois || []).length ? q.gente.filter(g => g.h > 160).flatMap(g => { const d = q.depois.filter(x => x.sem === g.sem && x.nome === g.nome).sort((a, b) => Math.abs(a.x - g.x) - Math.abs(b.x - g.x))[0]; return d && mexeu(g, d) < 0.004 ? [`${g.nome || 'figurante'} em ${quando(q)}`] : []; }) : []);
  if (parados.length) diz('parado', 'gente congelada', `${[...new Set(parados)].slice(0, 5).join('; ')} não mexe nada em 0,3 s. Quem não fala escuta, desvia o olho, troca o peso: X.figura.vive e figurante`);
  const vale = Q.some(q => q.chapas), livres = P.filter(p => livre.has(p.assunto));
  return { reprova: vale ? P.filter(p => !p.so && !livre.has(p.assunto)) : [], pergunta: P.filter(p => (p.so || !vale) && !livre.has(p.assunto)), proposito: livres.map(p => ({ ...p, motivo: livre.get(p.assunto) })), medida: { liso: arred(med), camadas: abertos.length ? Math.min(...abertos.map(q => q.camadas.length)) : 0, elenco: elenco.length, horas: horas.size } };
}
/* tira e mede um instante no navegador: a imagem, o que a cena anotou e a gente 0,3 s depois */
async function doInstante(V, p, t, png) {
  const cena = (V.cenas.find(c => t >= c.a && t < c.b) || {}).id, [N, zonas] = await p.avaliar(t => (window.motor.quadro(t), [window.motor.desenho(), window.motor.zonas()]), t), fim = (V.cenas.find(c => c.id === cena) || { b: V.D }).b, t2 = t + 0.3 < fim ? t + 0.3 : t - 0.3;
  const depois = pessoas(await p.avaliar(t => (window.motor.quadro(t), window.motor.desenho()), Math.max(0, t2)));
  return { ...quadro({ t, cena, N, zonas, q: await reduz(png) }), depois };
}
/* o vídeo pronto: rosto parente, gente congelada e corpo duro no tempo todo, e o fundo liso nos pontos do MP4. Tudo vira aviso com resposta na crítica
   A: [{ t, N }] da varredura; fundo: leitura 135x240 do MP4 */
async function doVideo(A, video, cenas, pasta) {
  if (!A.some(a => a.N.length)) return [];
  const P = video.fundo, Q = [], cena = t => (cenas.find(c => t >= c.a && t < c.b) || {}).id;
  for (let i = 0; i < P.n; i++) { const t = (i + 0.5) / P.fps, a = A.reduce((m, x) => (Math.abs(x.t - t) < Math.abs(m.t - t) ? x : m)); Q.push(quadro({ t, cena: cena(t), q: P.quadro(i), N: a.N, zonas: a.zonas })); }
  const r = await avaliar(Q, { pasta, historia: true }), o = [...r.reprova, ...r.pergunta.filter(p => p.titulo !== 'camadas não anotadas')].map(p => [p.titulo, p.texto]);
  if (r.proposito.length) o.push(['de propósito na direção', r.proposito.map(p => `${p.titulo}: ${p.texto.slice(0, 120)}... motivo escrito: ${p.motivo.slice(0, 120)}`).join(' | ')]);
  const ini = new Map(), duro = new Map(), livre = new Map(propositos(pasta));
  A.forEach((a, i) => { const G = new Map(pessoas(a.N).filter(g => g.h > 160).map(g => [`${g.nome}|${g.sem}`, g])); for (const [k, g] of G) { const v = ini.get(k); if (v && v.i === i - 1 && v.cena === cena(a.t) && mexeu(v.g, g) < 0.004) { v.i = i; if (a.t - v.t >= 1.2) duro.set(k, [v.t, a.t]); } else ini.set(k, { g, i, t: a.t, cena: cena(a.t) }); } });
  if (duro.size && !livre.has('parado')) o.push(['gente congelada', [...duro].slice(0, 5).map(([k, [a, b]]) => `${k.split('|')[0] || 'figurante ' + k.split('|')[1]} de ${a.toFixed(1)} a ${b.toFixed(1)} s`).join('; ') + ' sem mexer nada. Quem escuta reage: X.figura.vive e figurante']);
  return o;
}
module.exports = { avaliar, doVideo, quadro, doInstante, reduz, lugares, dura, difPose, pessoas, propositos, LISO, ASSUNTOS };
