/* planos.md: uma imagem para cada ideia falada. O script escreve as falas; quem dirige preenche o resto. */
const fs = require('fs'),
  path = require('path'),
  { pal, chave, frases, partes, tabela } = require('./texto');
const ARQ = 'planos.md', TAMANHOS = ['aberto', 'médio', 'close', 'detalhe'], ROSTOS = ['criança', 'mulher', 'homem', 'idoso', 'bicho'];
const sem = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function modelo(textos) {
  const L = textos.length ? textos.flatMap(t => frases(t)) : ['', '', '', '', ''];
  return `# Planos

Um plano para cada ideia, com corte na palavra. Frase com duas imagens: divida a linha em duas. Frases curtas de um mesmo gesto podem se juntar. Plano sem fala: deixe "Fala" vazia.

- **Instante:** onde o plano está no vídeo: \`cena\`, \`cena:40%\`, marco, parte ou segundo. O render confere se existe e se está na ordem.
- **Plano:** ${TAMANHOS.join(', ')}. Varie: três iguais seguidos reprovam.
- **Acontece:** um verbo. O que muda do começo ao fim do plano, e o que a imagem conta que a fala não conta.
- **Rosto:** ${ROSTOS.join(', ')} ou "-". Close e rosto de criança ou mulher serão abertos em tamanho cheio na crítica.
  Em história, a emoção de quem protagoniza aparece no rosto em pelo menos 3 planos, um deles close: quando quer, quando perde e quando vira. Reação de quem assiste à cena também conta.

## Planos
| # | Fala | Instante | Plano | Acontece | Câmera | Som | Rosto |
|---|---|---|---|---|---|---|---|
${L.map((f, i) => `| ${i + 1} | ${f.replace(/\|/g, '/')} | | | | | | |`).join('\n')}

## Exceção
<!-- Só se este vídeo pede plano-sequência ou um tamanho só, de propósito: diga por quê. -->

## Sem rosto
<!-- Só em história cujo mundo não tem rosto (elenco de objetos, sombras). Diga o que faz o papel dele nos três planos (quer, perde, vira) e como a emoção é lida sem som. Câmera que esconde o rosto não é motivo: baixe a câmera nesses planos. -->
`;
}
const ler = pasta => {
  const f = path.join(pasta, ARQ);
  if (!fs.existsSync(f)) return null;
  const o = partes(fs.readFileSync(f, 'utf8'));
  return { excecao: o['Exceção'] || '', semRosto: o['Sem rosto'] || '', L: tabela(o.Planos).map(l => ({ n: l[0], fala: l[1] || '', instante: (l[2] || '').replace(/`/g, ''), plano: sem((l[3] || '').split(/[\s,(]/)[0]), acontece: l[4] || '', camera: l[5] || '', som: l[6] || '', rosto: sem(l[7] || '') })) };
};
function faltas(pasta, textos, tipo) {
  const o = ler(pasta), P = [];
  if (!o) return [`falta ${ARQ}`];
  const { L } = o, quais = f => L.filter(f).map(l => l.n).slice(0, 8).join(', '), livre = o.excecao.length >= 40;
  if (L.length < 3 && !livre) P.push('há menos de 3 planos');
  if (textos.length && chave(L.map(l => l.fala).join(' ')) !== chave(textos.join(' '))) P.push('as falas da tabela, em ordem, não formam o roteiro atual: falta, sobra ou mudou alguma');
  const T = TAMANHOS.map(sem);
  let q;
  if ((q = quais(l => !l.instante))) P.push(`sem instante: ${q}`);
  if ((q = quais(l => !T.includes(l.plano)))) P.push(`"Plano" precisa ser ${TAMANHOS.join(', ')}: ${q}`);
  if ((q = quais(l => l.acontece.length < 20))) P.push(`"Acontece" vago ou vazio: ${q}`);
  if ((q = quais(l => l.camera.length < 3))) P.push(`sem câmera: ${q}`);
  if ((q = quais(l => !l.rosto))) P.push(`"Rosto" vazio (use "-" se não há): ${q}`);
  if (tipo === 'historia' && L.length >= 5 && o.semRosto.length < 80) {
    const R = L.filter(l => ROSTOS.map(sem).includes(l.rosto));
    if (R.length < 3 || !R.some(l => l.plano === 'close')) P.push(`a história tem ${R.length} plano(s) com rosto${R.length < 3 ? ', de 3' : ', nenhum em close'}: mostre quem protagoniza quando quer, quando perde e quando vira, ou explique em "Sem rosto" o que faz esse papel`);
  }
  if (new Set(L.map(l => chave(l.acontece))).size < L.length) P.push('há planos com o mesmo "Acontece"');
  if (!livre && L.length >= 5) {
    if (new Set(L.map(l => l.plano)).size < 3) P.push('só há um ou dois tamanhos de plano: use pelo menos 3');
    const tres = L.findIndex((l, i) => i > 1 && l.plano === L[i - 1].plano && l.plano === L[i - 2].plano);
    if (tres > 0) P.push(`três planos seguidos do mesmo tamanho, até o ${L[tres].n}`);
  }
  if (!livre && textos.length && L.some(l => pal(l.fala).length > 16)) P.push(`um plano só para fala longa demais (mais de 16 palavras): divida ${quais(l => pal(l.fala).length > 16)}`);
  return P;
}
/* instantes de verdade, com o vídeo montado: devolve [{ t, ate, plano, rosto, acontece }] */
async function resolver(pasta, instante, D) {
  const o = ler(pasta), P = [], R = [];
  if (!o) return { planos: [], problemas: [] };
  for (const l of o.L) {
    let t = NaN;
    try {
      t = await instante(l.instante);
    } catch {}
    if (!(t >= 0 && t <= D)) { P.push(`plano ${l.n}: o instante "${l.instante}" não existe no vídeo montado`); continue; }
    if (R.length && t < R.at(-1).t - 0.01) P.push(`plano ${l.n}: começa (${t.toFixed(2)} s) antes do plano anterior (${R.at(-1).t.toFixed(2)} s)`);
    R.push({ n: l.n, t: +t.toFixed(3), plano: l.plano, rosto: l.rosto, acontece: l.acontece.slice(0, 90) });
  }
  R.forEach((r, i) => (r.ate = i + 1 < R.length ? R[i + 1].t : +D.toFixed(3)));
  return { planos: R, problemas: P };
}
module.exports = { ARQ, modelo, ler, faltas, resolver, TAMANHOS };
