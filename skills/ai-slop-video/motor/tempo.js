/* Tempo: tudo no vídeo nasce do alinhamento por palavra.
   Marco = nome dado a uma palavra (ou frase) falada. As cenas citam marcos, nunca segundos fixos.
     marcos: { agua:'água', casca2:'casca#2', fimFrase:'espuma:fim' }
       'texto'      começo da 1ª vez em que o texto é dito (pode ter várias palavras)
       'texto#2'    2ª ocorrência          'texto:fim'  final da palavra em vez do começo
   Referência (usada em de/ate/em/ramp): número, 'inicio', 'fim', 'agua', 'agua+0.4', 'agua-0.2+0.5'

   Nos modos pouca-fala e sem-fala quem manda é o roteiro de tempo da cena:
     tempo: { duracao: 24, partes: { abertura: 1, nivel0: 2, nivel50: 2, fecho: 1.5 } }
   Os números das partes são pesos: mude "duracao" e tudo se reposiciona.
     'nivel50' começo da parte · 'nivel50:fim' final · 'nivel50:40%' 40% dentro dela · tudo aceita +0.2 e -0.2 */
const { normalizar } = require('./util');
const ADIANTO = 0.08; // a imagem antecipa a palavra em 80 ms: parece sincronizada, não atrasada

function limparPalavras(json) {
  const lista = Array.isArray(json) ? json : json.words;
  if (!Array.isArray(lista)) throw Error('alinhamento sem a lista "words"');
  let tag = false; // ignora direções como [curioso]
  const w = lista
    .filter(p => {
      if (p.type && p.type !== 'word') return false;
      const s = p.text.trim();
      if (s.startsWith('[')) tag = true;
      const ok = !tag;
      if (s.endsWith(']')) tag = false;
      return ok && /[\p{L}\p{N}]/u.test(s);
    })
    .map(p => ({ text: p.text.trim(), start: +p.start, end: +p.end }));
  if (!w.length) throw Error('alinhamento vazio');
  w.forEach((p, i) => {
    if (!(p.end >= p.start) || (i && p.start < w[i - 1].start - 1e-6))
      throw Error(`alinhamento fora de ordem em "${p.text}" (${p.start} s)`);
  });
  return w;
}

/* texto → palavras faladas, sem direções como [curioso]. Um sinal solto ("quantos %") fica preso à palavra anterior
   por um espaço que não quebra: aparece na legenda e não conta como palavra */
function separar(texto) {
  const o = [];
  for (const w of texto.replace(/\[[^\]]*\]/g, ' ').split(/\s+/))
    if (/[\p{L}\p{N}]/u.test(w)) o.push(w);
    else if (o.length && /[%‰$€£&+=×÷<>°]/.test(w)) o[o.length - 1] += '\u00a0' + w;
  return o;
}

function resolverMarcos(def = {}, words) {
  words = words.filter(w => normalizar(w.text));
  const norm = words.map(w => normalizar(w.text)),
    out = {},
    erros = [];
  for (const [nome, spec0] of Object.entries(def)) {
    if (/[+\-]|^(inicio|fim)$/.test(nome)) {
      erros.push(`"${nome}": nome de marco não pode ter + ou -, nem ser inicio/fim`);
      continue;
    }
    let spec = String(spec0),
      fim = false,
      vez = 1;
    if (/:fim$/.test(spec)) {
      fim = true;
      spec = spec.slice(0, -4);
    }
    const n = spec.match(/#(\d+)$/);
    if (n) {
      vez = +n[1];
      spec = spec.slice(0, -n[0].length);
    }
    const alvo = spec.split(/\s+/).map(normalizar).filter(Boolean);
    let achou = -1,
      k = 0;
    for (let i = 0; alvo.length && i + alvo.length <= norm.length; i++)
      if (alvo.every((a, j) => norm[i + j] === a) && ++k === vez) {
        achou = i;
        break;
      }
    if (achou < 0) {
      const perto = words.filter((w, i) => alvo.some(a => norm[i].slice(0, 4) === a.slice(0, 4))).map(w => w.text);
      erros.push(
        `"${nome}: '${spec0}'" não está na narração${k ? ` (só ${k} ocorrência(s))` : ''}${perto.length ? '. Parecidas: ' + [...new Set(perto)].join(', ') : ''}`,
      );
      continue;
    }
    out[nome] = {
      t: Math.max(0, fim ? words[achou + alvo.length - 1].end : words[achou].start - ADIANTO),
      palavra: spec,
    };
  }
  if (erros.length) throw Error('marcos com problema:\n  - ' + erros.join('\n  - '));
  return out;
}

/* roteiro.txt dos modos com cena no comando: uma fala por linha, "nome: texto" */
function lerFalas(txt) {
  const o = {};
  for (const l of txt.split('\n').map(l => l.trim())) {
    if (!l) continue;
    const m = l.match(/^([\p{L}\p{N}_]+)\s*:\s*(.+)$/u);
    if (!m) throw Error(`roteiro.txt: neste modo cada linha é "nome: texto". Linha com problema: "${l.slice(0, 50)}"`);
    if (o[m[1]]) throw Error(`roteiro.txt: a fala "${m[1]}" aparece duas vezes`);
    o[m[1]] = m[2];
  }
  return o;
}

/* cria o relógio do vídeo. Com "roteiro", a cena manda; sem ele, a duração vem da voz. */
function criarTempo(words, marcosDef, { cauda = 1.2, roteiro = null } = {}) {
  const partes = {};
  let D,
    marcos = {};
  const rapido = roteiro && !roteiro.duracao && words.length; // narrado com partes: rascunho, encaixado na duração da voz
  if (!roteiro || rapido) {
    marcos = resolverMarcos(marcosDef, words);
    D = Math.ceil((words.at(-1).end + cauda) * 30) / 30;
  }
  if (roteiro) {
    const lista = Array.isArray(roteiro.partes) ? roteiro.partes : Object.entries(roteiro.partes || {});
    if (!(roteiro.duracao > 0 || rapido) || !lista.length)
      throw Error('neste modo a cena precisa de tempo: { duracao: 24, partes: { abertura: 1, ... } }');
    if (!rapido) D = Math.ceil(roteiro.duracao * 30 - 1e-6) / 30;
    const soma = lista.reduce((a, [n, p]) => {
      if (!/^[\p{L}_][\p{L}\p{N}_]*$/u.test(n) || /^(inicio|fim)$/.test(n))
        throw Error(`"${n}": nome de parte usa letras, números e _, começa com letra e não pode ser inicio/fim`);
      if (partes[n]) throw Error(`a parte "${n}" aparece duas vezes`);
      if (!(p > 0)) throw Error(`a parte "${n}" precisa de um peso maior que zero`);
      partes[n] = 1;
      return a + p;
    }, 0);
    let t = 0;
    for (const [n, p] of lista) partes[n] = { a: t, b: (t += (p / soma) * D) };
  }
  const outros = []; // quem mais sabe responder por um nome (eventos de simulação)
  function em(ref) {
    if (typeof ref === 'number') return ref;
    const m = String(ref)
      .replace(/\s/g, '')
      .match(/^([^+\-:]+)(?::(fim|[\d.]+%))?((?:[+\-]\d*\.?\d+)*)$/);
    if (!m) throw Error(`referência de tempo inválida: "${ref}"`);
    const [, n, pos, somas] = m,
      P = partes[n];
    let base;
    if (/^[\d.]+%$/.test(n)) base = (D * parseFloat(n)) / 100;
    else if (n === 'inicio') base = 0;
    else if (n === 'fim') base = D;
    else if (P) base = pos === 'fim' ? P.b : pos ? P.a + ((P.b - P.a) * parseFloat(pos)) / 100 : P.a;
    else if (marcos[n]) base = marcos[n].t;
    else for (const f of outros) if (base === undefined) base = f(n);
    if (base === undefined)
      throw Error(`"${n}" não existe. ${roteiro ? 'Partes e marcos' : 'Marcos'}: ${[...Object.keys(partes), ...Object.keys(marcos)].join(', ')}`);
    if (pos && !P) throw Error(`"${ref}": ":${pos}" só vale para partes do roteiro de tempo`);
    return Math.min(D, Math.max(0, (somas.match(/[+\-][\d.]+/g) || []).reduce((s, x) => s + +x, base)));
  }
  return {
    D,
    partes,
    em,
    get marcos() {
      return marcos;
    },
    /* usado depois que as falas curtas ganham lugar no tempo */
    marcar: (def, ws) => (marcos = ws.length ? resolverMarcos(def, ws) : marcos),
    tambem: f => outros.push(f),
    fimVoz: words.length ? words.at(-1).end : 0,
  };
}
module.exports = { separar, limparPalavras, criarTempo, lerFalas, ADIANTO };
