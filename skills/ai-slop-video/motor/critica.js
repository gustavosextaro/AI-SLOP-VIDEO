/* Folhas para olhar e a crítica escrita que libera a entrega. O que prova que alguém olhou é o que está escrito sobre cada imagem. */
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  { spawnSync } = require('child_process');
const NOTAS = [
  ['Originalidade', 'outra pessoa pedindo o mesmo tema receberia algo parecido?'],
  ['Acabamento', 'luz, textura, bordas, encaixes, nada com cara de rascunho'],
  ['Composição', 'o olho sabe onde pousar; frente, meio e fundo; nada torto ou cortado sem querer'],
  ['Movimento', 'peso, antecipação, câmera com intenção; nada deslizando duro'],
  ['Clareza', 'dá para entender sem som e no celular'],
  ['Começo', 'os 2 primeiros segundos impedem de passar adiante'],
  ['Final', 'fecha a ideia e deixa uma imagem'],
];
const MINIMA = require('./padroes').BASE.critica.notaMinima;
/* só para rodadas antigas, de quando cada folha trazia um código impresso */
const hash = s => crypto.createHash('sha256').update('folha:' + s.trim().toUpperCase()).digest('hex');

async function folhas(mp4, D, cenas, dir) {
  const { createCanvas, loadImage } = require('@napi-rs/canvas'),
    tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'video-folha-')),
    codigos = {}, saidas = [];
  const tirar = async (t, larg) => {
    const f = path.join(tmp, t.toFixed(3) + '.jpg');
    const r = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-ss', Math.max(0, Math.min(D - 0.06, t)).toFixed(3), '-i', mp4, '-frames:v', '1', '-vf', `scale=${larg}:-2`, '-q:v', '2', f], { encoding: 'utf8' });
    if (r.status || !fs.existsSync(f)) throw Error('não consegui tirar o quadro de ' + t.toFixed(2) + ' s: ' + r.stderr);
    return loadImage(f);
  };
  const monta = async (nome, ts, cols, larg, titulo) => {
    const alt = Math.round((larg * 16) / 9), lin = Math.ceil(ts.length / cols), P = 6, R = 40,
      c = createCanvas(cols * (larg + P) + P, lin * (alt + P) + P + R), g = c.getContext('2d');
    g.fillStyle = '#17181b';
    g.fillRect(0, 0, c.width, c.height);
    for (const [i, t] of ts.entries()) {
      const x = P + (i % cols) * (larg + P), y = P + ((i / cols) | 0) * (alt + P);
      g.drawImage(await tirar(t, larg), x, y, larg, alt);
      g.fillStyle = '#000c';
      g.fillRect(x, y, 62, 22);
      g.fillStyle = '#fff';
      g.font = 'bold 15px sans-serif';
      g.fillText(t.toFixed(1) + ' s', x + 6, y + 16);
    }
    g.fillStyle = '#ffd84a';
    g.font = 'bold 20px sans-serif';
    g.fillText(titulo, 12, c.height - 13);
    fs.writeFileSync(path.join(dir, nome), c.toBuffer('image/png'));
    codigos[nome] = '';
    saidas.push(path.join(dir, nome));
  };
  try {
    const passo = Math.max(0.5, Math.min(1.5, D / 48)), ts = [];
    for (let t = 0.1; t < D - 0.05; t += passo) ts.push(t);
    ts.push(D - 0.08);
    const n = Math.ceil(ts.length / 12);
    for (let i = 0; i < n; i++) await monta(`folha-${String(i + 1).padStart(2, '0')}.png`, ts.slice(i * 12, i * 12 + 12), 4, 300, `folha ${i + 1} de ${n}`);
    // movimento: quadros colados no tempo, em quatro pontos do vídeo
    const pontos = [0.2, ...[0.35, 0.65].map(p => { const c = cenas.find(c => D * p < c.b) || { a: D * p, b: D }; return (c.a + c.b) / 2; }), D - 1.2].map(t => Math.max(0, Math.min(D - 0.9, t)));
    /* em tamanho cheio: capa, um quadro de cada close e cada rosto de criança ou mulher. Miniatura esconde defeito de rosto */
    const pasta = path.resolve(dir, '../..'), est = (() => { try { return JSON.parse(fs.readFileSync(path.join(pasta, 'saida/estado.json'), 'utf8')); } catch { return {}; } })();
    if (est.planos && est.planos.length && est.estado !== 'rascunho') {
      const cheio = async (nome, im, titulo) => {
        const c = createCanvas(1080, 1964), g = c.getContext('2d');
        g.fillStyle = '#17181b'; g.fillRect(0, 0, 1080, 1964); g.drawImage(im, 0, 0, 1080, 1920);
        g.fillStyle = '#ffd84a'; g.font = 'bold 24px sans-serif'; g.fillText(titulo, 14, 1951);
        fs.writeFileSync(path.join(dir, nome), c.toBuffer('image/png'));
        codigos[nome] = '';
        saidas.push(path.join(dir, nome));
      };
      const capa = ['capa.png', 'TESTE-capa.png'].map(f => path.join(pasta, 'saida', f)).filter(f => fs.existsSync(f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
      if (capa) await cheio('cheio-capa.png', await loadImage(capa), 'capa');
      const L = est.planos.filter(p => /^(close|detalhe)$/.test(p.plano) || /crianca|mulher|idos/.test(p.rosto));
      for (const [i, p] of L.entries()) await cheio(`cheio-${String(i + 1).padStart(2, '0')}.png`, await tirar((p.t + p.ate) / 2, 1080), `plano ${p.n}, ${((p.t + p.ate) / 2).toFixed(1)} s, ${p.plano}${p.rosto && p.rosto !== '-' ? ', rosto: ' + p.rosto : ''}`);
    }
    await monta('movimento.png', pontos.flatMap(t => [...Array(7)].map((_, i) => t + i * 0.12)), 7, 210, 'movimento: 0,12 s entre um quadro e outro');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return { codigos, saidas };
}

const dirC = pasta => path.join(pasta, 'critica');
function rodadas(pasta) {
  const d = dirC(pasta);
  return (fs.existsSync(d) ? fs.readdirSync(d) : []).filter(f => /^rodada-\d+\.md$/.test(f)).map(f => +f.match(/\d+/)[0]).sort((a, b) => a - b).map(n => ({ n, arq: path.join(d, `rodada-${n}.md`) }));
}
const shaDe = arq => (fs.readFileSync(arq, 'utf8').match(/^Vídeo: `([0-9a-f]{64})`/m) || [])[1];
/* ficha que ninguém preencheu não conta: a próxima versão usa o mesmo número e continua cobrando os defeitos da última crítica de verdade */
const emBranco = arq => { const md = ler(arq); return !/^- .{15,}/m.test(parte(md, 'Defeitos')) && !/^- [^:\n]+:[ \t]*\S/m.test(parte(md, 'Folhas abertas')) && !/^- .*:[ \t]*\**\d/m.test(parte(md, 'Notas')) && !/resposta:[ \t]*\S/.test(md); };
/* uma rodada por versão do vídeo: o mesmo arquivo continua na mesma crítica */
function abrirRodada(pasta, sha, codigos, avisos) {
  const R = rodadas(pasta); let ult = R.at(-1);
  if (ult && shaDe(ult.arq) === sha) return ult;
  while (ult && emBranco(ult.arq)) { fs.rmSync(ult.arq); R.pop(); ult = R.at(-1); }
  const n = (ult ? ult.n : 0) + 1, arq = path.join(dirC(pasta), `rodada-${n}.md`),
    antes = ult ? parte(ler(ult.arq), 'Defeitos') : '';
  fs.mkdirSync(dirC(pasta), { recursive: true });
  fs.writeFileSync(arq, `# Crítica, rodada ${n}
Vídeo: \`${sha}\`

Seja o crítico mais duro que você conhece, não o autor. Só vale o que você VIU nas folhas.

## Folhas abertas
<!-- Abra cada imagem. Uma linha por folha: o quadro mais forte e o mais fraco dela, com o instante e o que se vê. Cortar e colar a mesma frase não vale. -->
${Object.keys(codigos).filter(f => !/^cheio-/.test(f)).map(f => `- ${f}: `).join('\n')}

${Object.keys(codigos).some(f => /^cheio-/.test(f)) ? `## Tamanho cheio
<!-- Uma linha por imagem "cheio": o que viu e o que achou. Rosto: risco ou sombra no queixo que parece barba, olho torto, dente estranho, mão atravessando. Está limpo? Diga o que olhou. -->
${Object.keys(codigos).filter(f => /^cheio-/.test(f)).map(f => `- ${f}: `).join('\n')}

` : ''}## Trecho a trecho
<!-- Uma linha por trecho, do começo ao fim. O que se vê, o que funciona e o que está fraco, com objetos e cores pelo nome. -->
| De | Até | O que vejo | O que está fraco |
|---|---|---|---|

## Defeitos
<!-- ${n === 1 ? 'Pelo menos 3: sempre existem.' : 'O que ainda está fraco. Se não sobrou nada, diga por quê.'} Uma linha: - instante: defeito -> como corrigir. Vai ficar assim? Escreva - instante: defeito -> aceito: por quê. Defeito sem "aceito" segura a aprovação, e o aceito vai na mensagem da entrega. -->

${antes ? `## O que mudou desde a rodada ${ult.n}
<!-- Para cada defeito da rodada anterior: o que fiz e como ficou nos quadros novos. -->
${antes.split('\n').filter(l => /^- /.test(l)).map(l => l + '\n  - resposta: ').join('\n')}

` : ''}${avisos.length ? `## Avisos automáticos
<!-- Corrigiu? Ou é de propósito? Explique cada um. -->
${avisos.map(([k, d]) => `- ${k} (${d})\n  - resposta: `).join('\n')}

` : ''}## Se cem pessoas pedissem este tema
<!-- Quantas receberiam algo parecido? O que aqui ninguém mais teria? -->

## Notas
<!-- De 0 a 10, com o porquê e um instante. Abaixo de ${MINIMA} em qualquer uma: corrigir e fazer outra rodada. 10 é obra-prima; a primeira versão costuma valer 5 a 7. -->
${NOTAS.map(([k, d]) => `- ${k} (${d}): `).join('\n')}
`);
  return { n, arq };
}
const ler = arq => fs.readFileSync(arq, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const parte = (md, t) => ((md.split(new RegExp(`^## ${t}.*$`, 'm'))[1] || '').split(/^## /m)[0] || '').trim();
/* devolve a lista do que ainda impede a aprovação */
/* defeitos da última ficha: os que alguém aceitou por escrito, e os que continuam abertos */
function defeitos(md) { const L = parte(md, 'Defeitos').split('\n').filter(l => /^- .{15,}/.test(l) && !/^- (nenhum|nada)/i.test(l)).map(l => l.slice(2).trim()), A = l => l.match(/^(.*?)(?:->|→)?\s*aceito:\s*(.{15,})$/i); return { abertos: L.filter(l => !A(l)), aceitos: L.map(A).filter(Boolean).map(m => ({ defeito: m[1].replace(/(->|→)\s*$/, '').trim(), porque: m[2].trim() })) }; }
function revisar({ pasta, sha, codigos, avisos, D, livre }) {
  const R = rodadas(pasta), ult = R.at(-1), P = [];
  if (!ult || shaDe(ult.arq) !== sha) return { ult, notas: {}, problemas: ['falta a crítica desta versão do vídeo: rode conferir.js'] };
  const md = ler(ult.arq), ab = parte(md, 'Folhas abertas');
  for (const [f, h] of Object.entries(codigos)) {
    const l = ab.split('\n').find(l => l.includes(f + ':')) || '', c = l.slice(l.indexOf(f) + f.length + 1).replace(/[`*]/g, '').trim();
    if (h ? hash(c) === h : /^cheio-/.test(f) || (c.length >= 30 && /\d/.test(c))) continue;
    P.push(`"Folhas abertas": diga o que viu em ${f}, com o instante do quadro mais forte e do mais fraco`);
  }
  const vistas = [...ab.split('\n'), ...parte(md, 'Tamanho cheio').split('\n')].map(l => l.replace(/^- [^:]*:/, '').trim()).filter(l => l.length > 24); if (new Set(vistas).size < vistas.length) P.push('a mesma frase foi usada para duas imagens: escreva o que há em cada uma');
  const tc = parte(md, 'Tamanho cheio'), semVer = Object.keys(codigos).filter(f => /^cheio-/.test(f) && !new RegExp('^- ' + f.replace('.', '\\.') + ':[ \\t]*\\S.{24,}', 'm').test(tc));
  if (semVer.length) P.push(`"Tamanho cheio": escreva o que viu em ${semVer.slice(0, 6).join(', ')}${semVer.length > 6 ? ` e mais ${semVer.length - 6}` : ''}`);
  const num = s => +String(s).replace(',', '.').replace(/[^\d.]/g, ''),
    L = parte(md, 'Trecho a trecho').split('\n').filter(l => /^\|/.test(l) && !/^\|[\s|:-]+$/.test(l)).slice(1).map(l => l.split('|').slice(1, -1).map(x => x.trim())),
    min = Math.max(3, Math.min(12, Math.round(D / 6)));
  if (L.length < min) P.push(`"Trecho a trecho" tem ${L.length} linha(s); este vídeo pede pelo menos ${min}`);
  if (L.some(l => (l[2] || '').length < 35 || (l[3] || '').length < 12)) P.push('"Trecho a trecho": há linha vaga. Diga o que se vê, com nomes de objetos e cores, e o que está fraco');
  if (new Set(L.map(l => l[2])).size < L.length) P.push('"Trecho a trecho": há linhas repetidas');
  if (L.length && (num(L[0][0]) > 0.5 || num(L.at(-1)[1]) < D - 1)) P.push('"Trecho a trecho" não vai do primeiro ao último segundo');
  const def = parte(md, 'Defeitos').split('\n').filter(l => /^- .{15,}/.test(l));
  if (ult.n === 1 && def.length < 3) P.push('a primeira rodada precisa listar pelo menos 3 defeitos, com instante e correção');
  const dd = defeitos(md); if (dd.abertos.length) P.push(`defeito aberto na rodada ${ult.n}: ${dd.abertos.slice(0, 3).map(l => `"${l.length > 90 ? l.slice(0, 87) + '...' : l}"`).join('; ')}${dd.abertos.length > 3 ? ` e mais ${dd.abertos.length - 3}` : ''}. Corrija e renderize, ou troque a correção por "aceito: por quê"`);
  for (const t of ['O que mudou desde', 'Avisos automáticos']) {
    const q = parte(md, t), pede = (q.match(/resposta:/g) || []).length, ok = (q.match(/resposta:[ \t]*\S.{14,}/g) || []).length;
    if (ok < pede) P.push(`"${t}...": faltam ${pede - ok} resposta(s)`);
  }
  if (avisos.length && !parte(md, 'Avisos automáticos')) P.push('faltam as respostas aos avisos automáticos');
  if (parte(md, 'Se cem pessoas').length < 60) P.push('"Se cem pessoas pedissem este tema" está sem resposta');
  const notas = {}, tn = parte(md, 'Notas');
  for (const [k] of NOTAS) {
    const l = tn.split('\n').find(l => l.startsWith('- ' + k)) || '', r = l.replace(/^- [^(:]*(\([^)]*\))?:/, ''), m = r.match(/^\s*\**(\d+(?:[.,]\d+)?)/);
    if (!m) P.push(`falta a nota de ${k}`);
    else {
      notas[k] = num(m[1]);
      if (notas[k] > 10) P.push(`nota de ${k} acima de 10`);
      if (r.length < 40) P.push(`a nota de ${k} precisa do porquê e de um instante`);
    }
  }
  const baixas = Object.entries(notas).filter(([, v]) => v < MINIMA).map(([k, v]) => `${k} ${v}`);
  if (baixas.length) P.push(`nota abaixo de ${MINIMA}: ${baixas.join(', ')}. Corrija a cena, renderize e faça outra rodada`);
  else if (livre && ult.n < 2 && Object.keys(notas).length === NOTAS.length) P.push('primeira versão não é final: corrija os defeitos que você listou, renderize e critique de novo');
  return { ult, notas, problemas: P, aceitos: dd.aceitos };
}
module.exports = { folhas, abrirRodada, revisar, defeitos, rodadas, NOTAS, MINIMA };
