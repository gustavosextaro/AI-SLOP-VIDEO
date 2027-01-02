/* A RÉGUA: a folha do vídeo novo ao lado da folha de referência, com medidas e nota por critério. Obrigatória antes do render final.
   Referência: a da skill (referencias/blocos-referencia.jpg e .json) ou uma da pessoa (--com IMAGEM ou VÍDEO). */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { partes } = require('./texto'), vigia = require('./vigia'), genero = require('./genero'), estilo = require('./estilo-blocos'), { RAIZ } = require('./formatos');
const ARQ = 'regua.md', MINIMA = 8, CRITERIOS = [
  ['Luz', 'o sol tem lado, a sombra existe, o rosto se lê, e a hora muda com a história'],
  ['Materiais', 'pedra, pano, madeira, metal e pele são diferentes de perto'],
  ['Cenário cheio', 'frente, meio e fundo com objetos que contam onde é; nada de chão ou parede vazia'],
  ['Personagem', 'grande no quadro, silhueta e cor só dele, reconhecível em miniatura'],
  ['Expressão e pose', 'sem legenda dá para saber o que cada um sente'],
  ['A imagem é a frase', 'cada plano mostra exatamente o que a fala diz naquele instante'],
  ['Variedade de câmera', 'tamanho, lado e altura mudam de um plano para o outro'],
  ['Cor', 'viva e com contraste, com uma cor guardada para o que importa'],
  ['Legenda', 'grande, curta, e nunca em cima de rosto ou de texto da cena'],
  ['Efeito e surpresa', 'quebra, brilho, multidão, tombo: há imagens que ninguém espera'],
];
/* no terror, três critérios mudam de alvo: a folha de referência é outra, e escura */
const NO_TERROR = { Luz: 'o escuro manda, e mesmo assim o rosto, o vulto e a ação se leem no celular; toda luz tem de onde vir', Cor: 'poucas cores, frias ou queimadas, com uma só guardada para o que importa', 'Efeito e surpresa': 'um sinal que muda entre um plano e outro, um silêncio, algo que só se percebe na segunda vez; nada precisa quebrar' };
const criterios = pasta => CRITERIOS.map(([k, q]) => [k, (genero.daPasta(pasta) === 'terror' && NO_TERROR[k]) || q]);
/* hash: só para réguas antigas, que traziam um código impresso na imagem */
const hash = s => crypto.createHash('sha256').update('regua:' + String(s).trim().toUpperCase()).digest('hex'), N = 24, COL = 6, L = 180, A = 320;
/* folha de N quadros, 6 por linha */
async function folha(ims) { const { createCanvas } = require('@napi-rs/canvas'), c = createCanvas(COL * L, Math.ceil(ims.length / COL) * A), g = c.getContext('2d'); g.fillStyle = '#17181b'; g.fillRect(0, 0, c.width, c.height); ims.forEach((im, i) => g.drawImage(im, (i % COL) * L + 1, Math.floor(i / COL) * A + 1, L - 2, A - 2)); return c; }
const espalha = F => (F.length <= N ? F : [...Array(N)].map((_, i) => F[Math.floor(((i + 0.5) * F.length) / N)]));
async function doVideo(mp4) { const { loadImage } = require('@napi-rs/canvas'), { sh, dur } = require('../scripts/comum'), os = require('os'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'regua-')); try { const D = dur(mp4), o = []; for (let i = 0; i < N; i++) { const f = path.join(d, i + '.jpg'); sh('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-ss', (((i + 0.5) * D) / N).toFixed(2), '-i', mp4, '-frames:v', '1', '-vf', 'scale=360:-2', f]); o.push(await loadImage(f)); } return o; } finally { fs.rmSync(d, { recursive: true, force: true }); } }
const medeCor = async ims => { const { createCanvas } = require('@napi-rs/canvas'), M = []; for (const im of ims) { const c = createCanvas(108, 192), g = c.getContext('2d'); g.drawImage(im, 0, 0, 108, 192); M.push(vigia.cor(g.getImageData(0, 0, 108, 192).data)); } const q = k => M.reduce((s, m) => s + m[k], 0) / M.length; return { claridade: +q('lum').toFixed(1), saturacao: +q('sat').toFixed(3), contraste: +q('contraste').toFixed(1), detalhe: +q('detalhe').toFixed(2) }; };
const TETO = 1.7; // terror: mais claro que isto, perto da referência escura, já é festa
const LINHAS = [['claridade', 'claridade média (0 a 255)', 0.3], ['saturacao', 'cor viva', 0.25], ['contraste', 'contraste', 0.25], ['detalhe', 'desenho por quadro', 0.3], ['duracaoMedia', 'duração média do plano, em s', 0.5, 1], ['gente', 'quadro ocupado por gente', 0.35], ['chao', 'quadro ocupado por chão', 0.5, 1], ['movimento', 'movimento dentro do plano', 0.4], ['expressoes', 'expressões diferentes', 0.5]];
/* só acusa para o lado ruim: plano mais curto ou menos chão que a referência não é defeito */
const abaixoDe = (n, r) => LINHAS.filter(([k, , tol, inverso]) => n[k] !== undefined && r[k] && (inverso ? n[k] > r[k] * (1 + tol) : n[k] < r[k] * (1 - (r.escura && k === 'claridade' ? 0.5 : tol)) || (r.escura && k === 'claridade' && n[k] > r[k] * TETO))).map(([k, nome]) => ({ k, nome, novo: n[k], ref: r[k] }));
const b0 = (baixo, k, n, r) => k === 'claridade' && n[k] > r[k];
/* cada desenho tem a própria folha: o estilo Roblox nunca é medido pela dos bonecos articulados */
const visualDe = pasta => { try { return estilo.doProjeto(JSON.parse(fs.readFileSync(path.join(pasta, 'projeto.json'), 'utf8'))); } catch { return null; } }, folhaDe = (rbx, medo) => (rbx ? (medo ? 'blocos-roblox-terror' : 'blocos-roblox') : medo ? 'blocos-terror' : 'blocos-referencia');
async function comparar(pasta, com) {
  const { createCanvas, loadImage } = require('@napi-rs/canvas'), v = vigia.ler(pasta); if (!v || v.marca !== vigia.marca(pasta)) throw Error('a régua usa os quadros da vigia, e ela ainda não olhou esta versão');
  const F = espalha(v.F.map(f => path.join(pasta, 'saida/vigia', f.plano + '.jpg')).filter(fs.existsSync)), novos = await Promise.all(F.map(f => loadImage(f))), velho = partes(fs.existsSync(path.join(pasta, ARQ)) ? fs.readFileSync(path.join(pasta, ARQ), 'utf8') : '');
  let ref, medRef, nome; if (com) { nome = path.basename(com); if (/\.(mp4|mov|webm|mkv)$/i.test(com)) { const ims = await doVideo(com); ref = await folha(ims); medRef = await medeCor(ims); } else { ref = await loadImage(com); medRef = {}; } } else { const medo = genero.daPasta(pasta) === 'terror'; const rbx = visualDe(pasta) === 'roblox'; nome = (medo ? 'referência de terror da skill' : 'referência da skill') + (rbx ? ', estilo Roblox' : ''); const b = path.join(RAIZ, 'referencias', folhaDe(rbx, medo)); ref = await loadImage(b + '.jpg'); medRef = JSON.parse(fs.readFileSync(b + '.json', 'utf8')); }
  const nova = await folha(novos), med = { ...v.medida, ...(await medeCor(novos)) }, lr = Math.round((nova.height * ref.width) / ref.height), larg = nova.width + 20 + Math.min(1400, lr), c = createCanvas(larg, nova.height + 44), g = c.getContext('2d');
  g.fillStyle = '#17181b'; g.fillRect(0, 0, c.width, c.height); g.drawImage(nova, 0, 34); g.drawImage(ref, nova.width + 20, 34, Math.min(1400, lr), nova.height); g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.fillText('ESTE VÍDEO', 8, 25); g.fillText(`REFERÊNCIA: ${nome}`, nova.width + 28, 25);
  const d = path.join(pasta, 'saida/regua'), img = path.join(d, 'comparar.png'), baixo = abaixoDe(med, medRef); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(img, c.toBuffer('image/png')); fs.writeFileSync(path.join(d, 'folha.jpg'), nova.toBuffer('image/jpeg', 90)); fs.writeFileSync(path.join(d, 'regua.json'), JSON.stringify({ marca: v.marca, assina: v.assina, nome, medida: med, referencia: medRef, abaixo: baixo }, null, 1));
  const antes = (t, k) => ((velho[t] || '').split('\n').find(l => l.startsWith(`- ${k}:`)) || `- ${k}: `).slice(k.length + 4).trim();
  fs.writeFileSync(path.join(pasta, ARQ), `# Régua

Abra \`saida/regua/comparar.png\` em tamanho cheio: este vídeo à esquerda, a referência à direita. Não é para ficar parecido: é para ficar no mesmo NÍVEL.

## Medidas
| O quê | Este vídeo | Referência | |
|---|---|---|---|
${LINHAS.filter(([k]) => med[k] !== undefined && medRef[k] !== undefined).map(([k, n]) => `| ${n} | ${med[k]} | ${medRef[k]} | ${baixo.some(b => b.k === k) ? (medRef.escura && b0(baixo, k, med, medRef) ? 'CLARO DEMAIS' : 'ABAIXO') : 'ok'} |`).join('\n')}

## Notas
<!-- De 0 a 10, comparando com a referência. Cite o plano (p12) e o que se vê. Abaixo de ${MINIMA}: corrija cena.js, rode a vigia e a régua de novo. -->
${criterios(pasta).map(([k, q]) => `<!-- ${q} -->\n- ${k}: ${antes('Notas', k)}`).join('\n')}

## Onde fica abaixo
<!-- O que a referência ainda faz melhor, com o plano. Sempre há algo. Medida "ABAIXO" precisa ser explicada aqui. -->
${velho['Onde fica abaixo'] || ''}
`);
  return { img, baixo, med, medRef };
}
/* ajuste pequeno não zera a régua: vale enquanto a vigia passou na versão de agora, mudaram poucos planos, e nenhuma medida caiu para ABAIXO */
function mudou(pasta, r) {
  const v = vigia.ler(pasta), a = r.assina, b = v && v.assina; if (!v || v.marca !== vigia.marca(pasta) || !a || !b) return 'a cena mudou depois da régua'; if (vigia.faltas(pasta).length) return 'a cena mudou e a vigia ainda reprova'; if (a.resto !== b.resto) return 'mudou algo que vale para o vídeo todo (elenco, lugar ou função comum)';
  const ids = new Set([...Object.keys(a.planos), ...Object.keys(b.planos)]), n = [...ids].filter(k => a.planos[k] !== b.planos[k]).length, teto = Math.max(2, Math.floor(ids.size * 0.15)); if (n > teto) return `${n} planos mudaram depois da régua (até ${teto} ela continua valendo)`;
  const novas = abaixoDe(v.medida, r.referencia || {}).filter(x => !(r.abaixo || []).some(y => y.k === x.k)); return novas.length ? `com a mudança, ficou abaixo da referência: ${novas.map(x => x.nome).join(', ')}` : null;
}
function faltas(pasta) {
  const f = path.join(pasta, ARQ), j = path.join(pasta, 'saida/regua/regua.json'); if (!fs.existsSync(f) || !fs.existsSync(j)) return ['falta a régua: regua.js'];
  const r = JSON.parse(fs.readFileSync(j, 'utf8')), md = fs.readFileSync(f, 'utf8'), o = partes(md), P = []; if (r.marca !== vigia.marca(pasta)) { const m = mudou(pasta, r); if (m) return [`${m}: rode regua.js e compare de novo`]; }
  if (r.codigo && hash(((md.match(/código da imagem:[ \t]*(\S+)/) || [])[1] || '').replace(/[`*]/g, '')) !== r.codigo) P.push('regua.md: abra saida/regua/comparar.png e copie o código do rodapé');
  for (const [k] of CRITERIOS) { const l = ((o.Notas || '').split('\n').find(l => l.startsWith(`- ${k}:`)) || '').slice(k.length + 3), m = l.match(/^\s*\**(\d+(?:[.,]\d+)?)/); if (!m || l.length < 40 || !/\bp\d+/.test(l)) P.push(`regua.md: falta a nota de "${k}", com o porquê e o plano (p12)`); else if (+m[1].replace(',', '.') < MINIMA) P.push(`regua.md: "${k}" ficou com ${m[1]}, abaixo de ${MINIMA}: corrija e compare de novo`); }
  if ((o['Onde fica abaixo'] || '').length < 60) P.push('regua.md: diga onde o vídeo ainda fica abaixo da referência'); return P;
}
module.exports = { comparar, folhaDe, visualDe, faltas, folha, doVideo, espalha, medeCor, abaixoDe, CRITERIOS, ARQ };
