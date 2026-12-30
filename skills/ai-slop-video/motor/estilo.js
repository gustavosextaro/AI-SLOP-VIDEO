/* Quadros de estilo: três imagens prontas, em tamanho cheio, antes de animar o resto. */
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  { partes } = require('./texto');
const ARQ = 'estilo.md', QUER = ['Paleta e luz', 'Material e detalhe', 'Quadro cheio', 'Rostos e mãos', 'Só este vídeo teria'];
const hash = s => crypto.createHash('sha256').update('estilo:' + s.trim().toUpperCase()).digest('hex');
const sorteia = () => [...crypto.randomBytes(4)].map(b => 'ACDEFHJKLMNPRTUVWXY347'[b % 22]).join('');
/* quadros: [{ t, png }] em 1080x1920 */
async function gravar(pasta, quadros) {
  const { createCanvas, loadImage } = require('@napi-rs/canvas'), d = path.join(pasta, 'estilo'), cod = {}, saidas = [];
  fs.mkdirSync(d, { recursive: true });
  for (const f of fs.readdirSync(d)) if (/^quadro-\d+\.png$/.test(f)) fs.rmSync(path.join(d, f));
  const velho = path.join(pasta, ARQ);
  if (fs.existsSync(velho)) {
    let i = 1;
    while (fs.existsSync(path.join(d, `anterior-${i}.md`))) i++;
    fs.renameSync(velho, path.join(d, `anterior-${i}.md`));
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

## Notas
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
  for (const k of QUER) {
    const l = (o.Notas || '').split('\n').find(l => l.startsWith(`- ${k}:`)) || '', r = l.slice(k.length + 3), m = r.match(/^\s*\**(\d+(?:[.,]\d+)?)/);
    if (!m || r.length < 30) P.push(`falta a nota de "${k}", com o porquê`);
    else if (+m[1].replace(',', '.') < minima) P.push(`"${k}" ficou abaixo de ${minima}: corrija e rode --estilo de novo`);
  }
  return P;
}
module.exports = { ARQ, gravar, faltas };
