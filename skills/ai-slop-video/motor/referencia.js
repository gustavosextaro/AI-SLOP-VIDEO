/* Compara a referência escrita (referencias/*.md e formatos/NOME/kit.md) com o código de verdade.
   Regras do texto:
     ### `k.nome(a, b = 1)` → o que devolve      título de cada função; sem "→", o exemplo precisa mudar a imagem
     ```js                                        exemplo curto, executado de verdade
     ```js sem-teste                              exemplo que depende de arquivo da pessoa
     ```js preparo                                código comum a todos os exemplos do arquivo
     Só o motor usa: `a`, `b`.                    funções que a cena não chama
   Acusa função sem explicação, explicação de função que não existe, parâmetro diferente e opção esquecida. */
const fs = require('fs');

function ler(arquivo) {
  const txt = fs.readFileSync(arquivo, 'utf8'),
    itens = [];
  const preparo = [...txt.matchAll(/^```js preparo\n([\s\S]*?)^```/gm)].map(m => m[1]).join('\n'),
    motor = new Set(
      [...txt.matchAll(/^Só o motor usa: (.+)$/gm)].flatMap(m => [...m[1].matchAll(/`([^`]+)`/g)].map(x => x[1])),
    );
  for (const p of txt.split(/^### /m).slice(1)) {
    const corpo = p.split(/^## /m)[0],
      m = corpo.match(/^`([\w.]+)\(([\s\S]*?)\)`(.*)\n/);
    if (!m) continue;
    const i = m[1].lastIndexOf('.');
    itens.push({
      nome: m[1],
      dono: m[1].slice(0, i),
      chave: m[1].slice(i + 1),
      params: m[2],
      devolve: m[3].includes('→'),
      texto: corpo.slice(m[0].length),
      exemplos: [...corpo.matchAll(/^```js *([\w-]*)\n([\s\S]*?)^```/gm)].map(x => ({ testa: !x[1], codigo: x[2] })),
    });
  }
  return {
    arquivo,
    txt,
    itens,
    preparo,
    motor,
    // `D.luz.sol` também cita D.luz
    citados: new Set(
      [...txt.matchAll(/`([^`\n]+)`/g)].flatMap(m =>
        (m[1].match(/[\w.]+/g) || []).flatMap(x => x.split('.').map((_, i, p) => p.slice(0, i + 1).join('.'))),
      ),
    ),
  };
}

/* separa "a, b = [1, 2], { c = 1 }" nos itens de fora */
function separa(s) {
  const o = [''];
  let n = 0,
    asp = '';
  for (const ch of s) {
    if (asp) asp = ch === asp ? '' : asp;
    else if (/['"`]/.test(ch)) asp = ch;
    else if (/[[({]/.test(ch)) n++;
    else if (/[\])}]/.test(ch)) n--;
    if (ch === ',' && !n && !asp) o.push('');
    else o[o.length - 1] += ch;
  }
  return o.map(x => x.trim()).filter(Boolean);
}
/* lista de parâmetros como está no código; null se a função não é legível */
function parametros(fn) {
  const s = fn.toString();
  if (/\[native code\]/.test(s)) return null;
  const solto = s.match(/^(?:async\s+)?([\w$]+)\s*=>/);
  if (solto) return [solto[1]];
  const i = s.indexOf('(');
  let n = 0,
    f = i;
  for (; f < s.length; f++) {
    if (s[f] === '(') n++;
    if (s[f] === ')' && !--n) break;
  }
  return separa(s.slice(i + 1, f).replace(/\/\*[\s\S]*?\*\//g, ''));
}
const enxuto = s =>
  s
    .replace(/\s+/g, '')
    .replace(/["`]/g, "'")
    .replace(/,([}\])])/g, '$1');
/* o "= {}" no fim de { a = 1 } = {} é detalhe de código: a referência pode omitir */
const igual = (a, b) => {
  const x = enxuto(a).replace(/}={}$/, '}'),
    y = enxuto(b).replace(/}={}$/, '}');
  return x === y || (/^\w+=\{\}$/.test(x) && x.split('=')[0] === y);
};
function assinatura(item, fn) {
  const real = parametros(fn);
  if (!real) return null;
  const doc = separa(item.params);
  return real.length === doc.length && real.every((p, i) => igual(p, doc[i]))
    ? null
    : `no código é (${real.join(', ')})`;
}
/* opções lidas de um objeto (o.cor, o.tam) precisam ser citadas no texto ou na tabela da peça */
function opcoes(item, fn, D) {
  const ult = (parametros(fn) || []).at(-1);
  if (!ult || !/^\w+( = \{\})?$/.test(ult)) return [];
  const n = ult.split(' ')[0];
  if (!/= \{\}$/.test(ult) && n !== 'cam') return [];
  const usadas = new Set([...fn.toString().matchAll(new RegExp(`\\b${n}\\.(\\w+)`, 'g'))].map(m => m[1]));
  const cita = new Set([...item.texto.matchAll(/`([^`\n]+)`/g)].flatMap(m => m[1].match(/\w+/g) || []));
  return [...usadas].filter(o => !cita.has(o) && !item.params.includes(o));
}

/* confere um arquivo. donos: { k: objeto, D: objeto, 'D.G': objeto, ... }; cobrar: { k: [chaves que precisam de texto] }
   rodar(codigo) → verdadeiro se a imagem mudou */
async function conferir(R, donos, cobrar, rodar) {
  const er = [];
  for (const i of R.itens) {
    const dono = donos[i.dono];
    if (!dono) {
      er.push(`${i.nome}: não sei de onde vem "${i.dono}"`);
      continue;
    }
    const fn = dono[i.chave];
    if (typeof fn !== 'function') {
      er.push(`${i.nome}: não existe mais no código`);
      continue;
    }
    const a = assinatura(i, fn);
    if (a) er.push(`${i.nome}: parâmetros diferentes; ${a}`);
    const o = opcoes(i, fn);
    if (o.length) er.push(`${i.nome}: opção sem explicação: ${o.join(', ')}`);
    if (!i.exemplos.length) er.push(`${i.nome}: falta um exemplo`);
    if (i.texto.replace(/```[\s\S]*?```/g, '').trim().length < 15) er.push(`${i.nome}: falta dizer o que faz`);
    for (const e of i.exemplos.filter(e => e.testa))
      try {
        const mudou = await rodar(`${R.preparo}\n{\n${e.codigo}\n}`);
        if (!mudou && !i.devolve) er.push(`${i.nome}: o exemplo não desenha nada`);
      } catch (x) {
        er.push(`${i.nome}: o exemplo falha: ${x.message}`);
      }
  }
  const tem = new Set(R.itens.map(i => i.nome));
  for (const [d, chaves] of Object.entries(cobrar))
    for (const c of chaves) {
      const v = donos[d][c],
        nome = `${d}.${c}`;
      if (R.motor.has(c)) continue;
      if (typeof v === 'function' ? !tem.has(nome) && !R.citados.has(nome) : !R.citados.has(nome))
        er.push(`${nome}: existe no código e não está em ${R.arquivo.split('/').slice(-2).join('/')}`);
    }
  for (const c of R.motor)
    if (!Object.values(donos).some(d => d && c in d)) er.push(`"Só o motor usa" cita ${c}, que não existe`);
  return er;
}
module.exports = { ler, conferir, separa, parametros };
