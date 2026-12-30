/* Quadros de estilo: três imagens prontas, em tamanho cheio, antes de animar o resto. */
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  { partes } = require('./texto');
const ARQ = 'estilo.md', QUER = ['Paleta e luz', 'Material e detalhe', 'Quadro cheio', 'Rostos e mãos', 'Só este vídeo teria'];
/* o que número nenhum diz, e quem olha responde com o quadro na mão */
const PERGUNTAS = [
  'Cubra as pessoas com a mão: cada lugar ainda diz onde é, que hora é e quem vive ali? Qual objeto conta isso?',
  'Tire a legenda e o rosto: dá para saber o que cada um sente só pela linha do corpo? Qual pose está mais fraca?',
  'Pedra, pano, madeira, pele e folha têm marcas diferentes, ou é a mesma textura por cima de tudo?',
  'Onde está a luz, de que lado cai a sombra, e o olho pousa primeiro em quem importa?',
];
const hash = s => crypto.createHash('sha256').update('estilo:' + s.trim().toUpperCase()).digest('hex');
const sorteia = () => [...crypto.randomBytes(4)].map(b => 'ACDEFHJKLMNPRTUVWXY347'[b % 22]).join('');
/* quadros: [{ t, png }] em 1080x1920 */
async function gravar(pasta, quadros, r) {
  const { createCanvas, loadImage } = require('@napi-rs/canvas'), d = path.join(pasta, 'estilo'), cod = {}, saidas = [];
  fs.mkdirSync(d, { recursive: true });
  for (const f of fs.readdirSync(d)) if (/^(quadro-\d+|comparar)\.png$|^desenho\.json$/.test(f)) fs.rmSync(path.join(d, f));
  const velho = path.join(pasta, ARQ);
  if (fs.existsSync(velho)) {
    let i = 1;
    while (fs.existsSync(path.join(d, `anterior-${i}.md`))) i++;
    fs.renameSync(velho, path.join(d, `anterior-${i}.md`));
  }
  if (r) {
    /* todos lado a lado e, embaixo, só os rostos no mesmo tamanho: é aqui que se vê lugar repetido e rosto parente */
    const W = 300, H = 533, ims = await Promise.all(quadros.map(q => loadImage(q.png))), F = quadros.flatMap((q, i) => (q.m.rostos || []).map(z => ({ i, z, nome: z.nome.replace(/^rosto( de)? ?/, '') || 'sem nome' }))).sort((a, b) => b.z.x1 - b.z.x0 - a.z.x1 + a.z.x0).filter((f, i, L) => L.findIndex(g => g.nome === f.nome && (f.nome !== 'sem nome' || g === f)) === i).slice(0, 12), n = Math.max(3, quadros.length), por = Math.floor((n * W) / 220), c = createCanvas(n * W, H + 30 + Math.ceil(F.length / por) * 250 + 34), g = c.getContext('2d'), k = sorteia();
    g.fillStyle = '#17181b'; g.fillRect(0, 0, c.width, c.height); g.font = 'bold 16px sans-serif';
    ims.forEach((im, i) => { g.drawImage(im, i * W + 2, 0, W - 4, H); g.fillStyle = '#fff'; const m = quadros[i].m; g.fillText(`${i + 1}: ${m.liso === null ? 'close' : `liso ${Math.round(m.liso * 100)}%`}, ${m.camadas.length} camada(s)`, i * W + 8, H + 21); });
    F.forEach((f, j) => { const z = f.z, l = Math.max(z.x1 - z.x0, z.y1 - z.y0) * 1.15, x = (j % por) * 220, y = H + 30 + Math.floor(j / por) * 250; g.drawImage(ims[f.i], (z.x0 + z.x1 - l) / 2, (z.y0 + z.y1 - l) / 2, l, l, x + 2, y, 216, 216); g.fillStyle = '#fff'; g.fillText(`${f.nome} (${f.i + 1})`, x + 8, y + 236); });
    g.fillStyle = '#ffd84a'; g.font = 'bold 20px sans-serif'; g.fillText(`comparar   código: ${k}`, 12, c.height - 10);
    fs.writeFileSync(path.join(d, 'comparar.png'), c.toBuffer('image/png'));
    fs.writeFileSync(path.join(d, 'desenho.json'), JSON.stringify({ codigo: hash(k), ...r }, null, 1));
    saidas.push(path.join(d, 'comparar.png'));
  }
  for (const [i, { t, png }] of quadros.entries()) {
    const im = await loadImage(png), c = createCanvas(1080, 1964), g = c.getContext('2d'), k = sorteia(), nome = `quadro-${i + 1}.png`;
    g.fillStyle = '#17181b'; g.fillRect(0, 0, 1080, 1964); g.drawImage(im, 0, 0, 1080, 1920);
    g.fillStyle = '#ffd84a'; g.font = 'bold 26px sans-serif'; g.fillText(`quadro ${i + 1}, ${t.toFixed(2)} s   código: ${k}`, 16, 1951);
    fs.writeFileSync(path.join(d, nome), c.toBuffer('image/png'));
    cod[nome] = { t: +t.toFixed(2), h: hash(k) };
    saidas.push(path.join(d, nome));
  }
  fs.writeFileSync(path.join(d, 'codigos.json'), JSON.stringify(cod, null, 1));
  fs.writeFileSync(velho, `# Quadros de estilo

Estes quadros são a régua do vídeo inteiro: tudo o que vier depois tem de ficar no nível deles. Abra cada um em tamanho cheio e compare com direcao.md.

## Vistos
<!-- Código que está no rodapé da imagem, e o que você vê de verdade, com objetos e cores. -->
${Object.entries(cod).map(([f, { t }]) => `- ${f} (${t} s), código: \n  - vejo: `).join('\n')}

${r ? `## Desenho
<!-- Abra comparar.png: todos os quadros lado a lado e os rostos no mesmo tamanho. Responda citando o número do quadro e o que se vê nele. Resposta fraca? Mude cena.js e rode --estilo de novo. -->
- código de comparar.png: 
${[...PERGUNTAS, ...r.pergunta.map(p => `${p.titulo}: ${p.texto}`)].map(p => `- ${p}\n  - resposta: `).join('\n')}

` : ''}## Notas
<!-- De 0 a 10, com o porquê. Abaixo de 8: mude cena.js e rode --estilo de novo. Sem rosto no vídeo? Dê a nota pelo assunto principal. -->
${QUER.map(k => `- ${k}: `).join('\n')}
`);
  return saidas;
}
function faltas(pasta, minima = 8) {
  const f = path.join(pasta, ARQ), c = path.join(pasta, 'estilo', 'codigos.json'), P = [];
  if (!fs.existsSync(f) || !fs.existsSync(c)) return ['faltam os quadros de estilo'];
  const o = partes(fs.readFileSync(f, 'utf8')), C = JSON.parse(fs.readFileSync(c, 'utf8')), v = (o.Vistos || '').split(/\n(?=- )/);
  for (const [n, { h }] of Object.entries(C)) {
    const b = v.find(b => b.includes(n)) || '', cod = ((b.match(/código:[ \t]*(\S+)/) || [])[1] || '').replace(/[`*]/g, '');
    if (!cod || hash(cod) !== h) P.push(`${n}: abra a imagem e copie o código do rodapé`);
    if (((b.match(/vejo:[ \t]*(.*)/) || [])[1] || '').length < 60) P.push(`${n}: descreva o que se vê`);
  }
  const j = path.join(pasta, 'estilo', 'desenho.json');
  if (fs.existsSync(j)) {
    const D = JSON.parse(fs.readFileSync(j, 'utf8')), S = o.Desenho || '', livre = new Set(require('./desenho').propositos(pasta).map(p => p[0]));
    for (const p of D.reprova) if (!livre.has(p.assunto)) P.push(`${p.titulo}: ${p.texto}. Corrija cena.js e rode --estilo de novo`);
    if (hash(((S.match(/código de comparar\.png:[ \t]*(\S+)/) || [])[1] || '').replace(/[`*]/g, '')) !== D.codigo) P.push('abra estilo/comparar.png e copie o código do rodapé em "Desenho"');
    const R = S.match(/resposta:.*/g) || [], boas = R.filter(l => l.length > 50 && /\d/.test(l)).length, pede = PERGUNTAS.length + D.pergunta.length;
    if (boas < pede) P.push(`"Desenho": ${pede - boas} pergunta(s) sem resposta que cite o número do quadro e o que se vê nele`);
  }
  for (const k of QUER) {
    const l = (o.Notas || '').split('\n').find(l => l.startsWith(`- ${k}:`)) || '', r = l.slice(k.length + 3), m = r.match(/^\s*\**(\d+(?:[.,]\d+)?)/);
    if (!m || r.length < 30) P.push(`falta a nota de "${k}", com o porquê`);
    else if (+m[1].replace(',', '.') < minima) P.push(`"${k}" ficou abaixo de ${minima}: corrija e rode --estilo de novo`);
  }
  return P;
}
module.exports = { ARQ, gravar, faltas };
