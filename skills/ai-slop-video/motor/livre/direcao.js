/* Direção de arte: sem ela preenchida o motor livre não renderiza nada. */
const fs = require('fs'),
  path = require('path');
const CAMPOS = [
  // título, mínimo de letras, dica
  ['Pedido', 15, 'O que a pessoa pediu, nas palavras dela. Ela citou estilo, público ou uso? Vale o dela.'],
  ['Caminho 1', 90, 'Ideia visual, estilo e técnica, e por que prenderia alguém.'],
  ['Caminho 2', 90, 'Outro mundo: outra técnica, outra luz, outro ponto de vista.'],
  ['Caminho 3', 90, 'O mais arriscado dos três.'],
  ['Óbvio descartado', 40, 'O que qualquer um faria com este tema. É proibido fazer isto.'],
  ['Combinação', 150, 'O que prende, separado do visual. Preencha cada linha abaixo; as mecânicas estão em referencias/mecanicas.md.'],
  ['Ideia visual', 50, 'O caminho escolhido em UMA frase que dá para ver de olhos fechados. E por que venceu.'],
  ['Estilo e técnica', 60, 'Do que o vídeo é feito e com que ferramentas (Three.js, shader, SVG, Canvas, HTML/CSS). Quais guias de tecnicas/ vai usar.'],
  ['Paleta', 40, 'De 3 a 7 cores em #rrggbb, com a função e a proporção de cada uma.'],
  ['Luz', 40, 'De onde vem, qual a cor, o que fica no escuro.'],
  ['Materiais e textura', 40, 'Do que as coisas são feitas e o que se nota de perto.'],
  ['Tipografia', 30, 'Família instalada, peso e como o texto entra e sai. Ou por que não há texto.'],
  ['Câmera', 40, 'Lente, movimento e os tipos de plano.'],
  ['Ritmo', 40, 'Onde acelera, onde respira, duração dos planos.'],
  ['Som', 40, 'Instrumentos, clima, ambiente e os 3 sons que marcam a história.'],
  ['Começo', 40, 'O que aparece nos primeiros 2 segundos que impede de passar adiante.'],
  ['Final', 40, 'A última imagem e o que ela fecha.'],
  ['O que torna este diferente', 40, 'Diferente dos vídeos recentes desta pessoa e do que uma IA faria sem pensar.'],
  ['Planos', 200, 'Tabela: trecho · plano (aberto, médio, close, detalhe) · o que acontece · câmera · som. Uma linha por plano.'],
];
const EIXOS = ['gancho', 'ponto de vista', 'estrutura', 'tom', 'câmera', 'ritmo', 'final', 'som'];
const modelo = (pedido = '') => `# Direção de arte

Preencha tudo antes de escrever cena.js. Como pensar cada parte: referencias/direcao-de-arte.md.

${CAMPOS.filter(([t]) => t !== 'Planos').map(([t, , d]) => `## ${t}\n<!-- ${d} -->\n${t === 'Pedido' && pedido ? pedido + '\n' : t === 'Combinação' ? ['mecânica', ...EIXOS].map(k => `- ${k}: `).join('\n') + '\n' : ''}`).join('\n')}`;
function lerDirecao(pasta) {
  const f = path.join(pasta, 'direcao.md');
  if (!fs.existsSync(f)) return null;
  const o = {};
  for (const p of fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '').split(/^## +/m).slice(1)) {
    const i = p.indexOf('\n');
    o[p.slice(0, i < 0 ? undefined : i).trim().toLowerCase()] = i < 0 ? '' : p.slice(i).trim();
  }
  return o;
}
const cores = s => [...new Set((String(s || '').match(/#[0-9a-f]{6}\b/gi) || []).map(c => c.toLowerCase()))];
function faltas(pasta) {
  const d = lerDirecao(pasta);
  if (!d) return ['falta direcao.md'];
  const o = [];
  const proprio = require('../etapas').usa(pasta);
  for (const [t, min] of CAMPOS) {
    if (t === 'Planos' && proprio) continue; // moram em planos.md
    const v = d[t.toLowerCase()];
    if (v === undefined) o.push(`falta a parte "## ${t}"`);
    else if (v.length < min) o.push(`"${t}" ${v ? 'está curto demais: seja específico' : 'está vazio'}`);
  }
  if (cores(d.paleta).length < 2 && d.paleta) o.push('"Paleta" precisa das cores em #rrggbb');
  const n = (d.planos || '').split('\n').filter(l => /^\|/.test(l) && !/^\|[\s|:-]+$/.test(l)).length - 1;
  if (d.planos && n < 3) o.push('"Planos" precisa da tabela, com uma linha por plano');
  const c = combinacao(pasta);
  if (c.eixos) {
    const vazios = ['mecânica', ...EIXOS].filter(k => !(k === 'mecânica' ? c.mecanica : c.eixos[k]));
    if (vazios.length) o.push(`"Combinação": falta preencher ${vazios.join(', ')}`);
    // série de propósito escreve "série: nome" no ponto; fora isso, a mesma combinação não se repete
    const igual = /^- série:/im.test(d['combinação']) ? null : require('../memoria').recentes(5, path.resolve(pasta)).find(v => v.eixos && ['gancho', 'estrutura', 'final'].every(k => simples(v.eixos[k]) === simples(c.eixos[k])));
    if (igual) o.push(`"Combinação" tem o mesmo gancho, a mesma estrutura e o mesmo final de "${igual.titulo}" (${igual.data}). Mude, ou acrescente a linha "- série: nome" se é uma série`);
  }
  return o;
}
const simples = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function conferirDirecao(pasta) {
  const f = faltas(pasta);
  if (f.length) throw Error(`a direção de arte vem antes do código. Em ${path.resolve(pasta, 'direcao.md')}:\n  - ${f.join('\n  - ')}`);
}
/* a mecânica e os oito eixos do vídeo, lidos de "## Combinação" */
function combinacao(pasta) {
  const t = (lerDirecao(pasta) || {})['combinação'];
  if (!t) return {};
  const v = k => {
    const l = t.split('\n').find(l => l.toLowerCase().startsWith('- ' + k + ':')) || '';
    return l.slice(l.indexOf(':') + 1).trim().slice(0, 120);
  };
  return { mecanica: v('mecânica'), eixos: Object.fromEntries(EIXOS.map(k => [k, v(k)])) };
}
module.exports = { modelo, lerDirecao, conferirDirecao, faltas, cores, combinacao, EIXOS };
