/* O MAPA de uma história em blocos (mapa.md): o que é decidido antes do texto, e a conta que confere o texto contra ele.
   Uma história engraçada que engana de verdade depende de ordem: virada e última frase primeiro, pistas depois, e só então a primeira frase. */
const fs = require('fs'), path = require('path'), { pal, chave, frases, onde, partes, tabela } = require('./texto');
const genero = require('./genero'), ritmo = require('./ritmo'), ritmoDe = pasta => { try { return ritmo.doProjeto(JSON.parse(fs.readFileSync(path.join(pasta, 'projeto.json'), 'utf8'))); } catch { return ritmo.RITMO.blocos; } };
const CAMPOS = [
  ['Regra', 15, 'O que só quem narra faz, com o limite dela. Até 15 palavras: uma criança precisa conseguir repetir. Dá para mostrar num quadro só?'],
  ['Virada', 60, 'Decida primeiro. Como a PRÓPRIA regra resolve tudo, usada de um jeito que ninguém tentou. Sem poder novo, sorte, sonho ou alguém que chega e salva.'],
  ['Frase da virada', 6, 'O trecho do roteiro em que a ficha cai, copiado igual. Pode ser curto ("Menos ela.") ou ter várias frases. O script confere o lugar dela e se ela usa só coisas que já apareceram.'],
  ['Última frase', 8, 'Escreva em segundo lugar. Muda o sentido de algo que a pessoa ouviu no começo, ou pede que ela faça alguma coisa com a regra.'],
  ['Pistas', 60, 'Pelo menos duas, uma por linha. Cada uma passa com OUTRA função: piada, carinho, reclamação. Quem rever tem de achar todas.'],
  ['Palavras das pistas', 3, 'As palavras exatas do roteiro, separadas por vírgula. Surgem na primeira metade e voltam da virada em diante.'],
  ['Mania do amigo', 40, 'O hábito bobo de quem acompanha, que parece só piada e no fim resolve alguma coisa.'],
  ['Palavra da mania', 3, 'A palavra do roteiro que mostra a mania. Aparece antes da metade e de novo da virada em diante.'],
  ['Vilão com a mesma regra', 60, 'Quem é, e como usa a MESMA regra contra o narrador. Se o poder dele é outro, a virada vira sorte.'],
  ['Frase do vilão', 12, 'A frase do roteiro em que se vê o vilão usando a regra.'],
  ['Prazo', 30, 'O que acaba, e quando. Tem de dar para ver diminuindo na tela.'],
  ['Palavra do prazo', 3, 'A palavra do prazo no roteiro. Aparece pelo menos duas vezes.'],
  ['Escada', 80, 'Três ou mais usos da regra, um por linha, cada um pior ou mais absurdo que o anterior. A piada melhor fica no pior momento.'],
  ['Apuro', 12, 'A frase do roteiro que põe quem narra em apuros. Precisa estar entre as três primeiras.'],
  ['Primeira frase', 12, 'Escreva por último. Curta, estranha, já no meio do problema. Sem "oi", nome ou apresentação.'],
  ['Silêncios', 20, 'Onde a voz para, e o que se vê nessa hora. Ponha [pausa 1.2] no roteiro nesses pontos: são os da piada e do susto.'],
  ['Elenco', 80, 'De 3 a 5 pessoas, uma por linha: corpo, cabelo ou chapéu, roupa e cor só dela, e o que ela quer.'],
];
const BATIDAS = [['regra em apuros', 0], ['por que essa regra é um problema', 6], ['a escada: usos que pioram', 14], ['o amigo e a mania', 26], ['o vilão usa a mesma regra', 38], ['tentativa que dá errado', 50], ['pior momento, com a piada', 60], ['virada', 70], ['o que mudou', 84], ['última frase', 94]];
const PERGUNTAS = [
  ['A regra cabe em uma frase, e uma criança repete', 'a frase da regra'],
  ['Sem som, dá para entender quem é forte e quem está em apuros', 'a frase cuja imagem mostra isso sozinha'],
  ['Quem narra está em apuros até a terceira frase', 'a frase do apuro'],
  ['A virada sai da própria regra, sem informação nova', 'a frase da virada'],
  ['Quem rever acha pelo menos duas pistas', 'a pista mais escondida'],
  ['A mania do amigo resolve alguma coisa', 'onde a mania resolve'],
  ['O vilão usa a mesma regra de quem narra', 'onde o vilão usa a regra'],
  ['A melhor piada está no pior momento', 'a piada'],
  ['A última frase muda o sentido de algo do começo', 'a última frase'],
  ['Regra, lugar, enredo, nomes e virada são diferentes dos últimos vídeos desta pessoa e de qualquer história conhecida', 'o trecho mais só desta história'],
];
/* TERROR: a mesma máquina (regra, virada, pistas, última frase), com outro motor. O medo vem de sinais que crescem; a ameaça pode chegar tarde,
   e mania, piada e vilão que fala são opcionais. Campo com mínimo 0 pode ficar vazio */
const TERROR = {
  CAMPOS: [
    ['Regra', 15, 'O costume do lugar, dito como coisa comum, com o limite dele. Até 15 palavras: uma criança precisa conseguir repetir. O medo nasce quando ele falha.'],
    ['Virada', 60, 'Decida primeiro. O que a pessoa estava entendendo errado desde o começo. Sai da própria regra: sem poder novo, sonho ou alguém que chega e salva. Pode terminar mal.'],
    CAMPOS[2], ['Última frase', 8, 'Escreva em segundo lugar. Muda o sentido de algo do começo, ou deixa o medo com quem assiste. Curta.'],
    ['Pistas', 60, 'Pelo menos duas, uma por linha. Cada uma passa como defeito do lugar, costume ou distração. Quem rever tem de achar todas.'], CAMPOS[5],
    ['Ameaça', 40, 'O que é, e por que esta regra a chama. Diga o que NUNCA se mostra dela. Ela não precisa falar, ter plano nem aparecer inteira.'],
    ['Frase da ameaça', 8, 'A frase do roteiro em que ela é vista ou ouvida. Pode chegar tarde: antes dela, só sinais.'],
    ['O que fecha', 30, 'O que diminui ou chega mais perto a cada plano: luz que apaga, passo, porta, água. Tem de dar para ver na tela.'],
    ['Palavra do que fecha', 3, 'A palavra dele no roteiro. Aparece pelo menos duas vezes.'],
    ['Escada', 60, 'Três ou mais sinais, um por linha, do que tem explicação ao que não tem. Nada precisa quebrar.'],
    ['Apuro', 12, 'A frase do roteiro em que algo já está errado. Entre as três primeiras.'],
    ['Primeira frase', 12, 'Escreva por último. Comum e errada ao mesmo tempo. Sem "oi", nome ou apresentação.'],
    ['Silêncios', 20, 'Onde o som some, e o que se vê nessa hora. Ponha [pausa 1.2] antes do susto, não depois.'],
    ['Elenco', 40, 'De 1 a 4 pessoas, uma por linha: corpo, cabelo ou chapéu, roupa e cor só dela. Mais a ameaça, com a silhueta dela.'],
    ['Mania do amigo', 0, 'Opcional. Um hábito de quem acompanha, que no fim ganha outro sentido. Sem amigo? Deixe vazio.'],
    ['Palavra da mania', 0, 'Opcional: só se preencheu a mania. A palavra do roteiro que mostra o hábito.'],
  ],
  BATIDAS: [['algo está errado', 0], ['a regra, ou o lugar', 8], ['primeiro sinal, com explicação', 18], ['segundo sinal, sem explicação', 32], ['tentativa que falha', 46], ['a ameaça, ou o sinal dela', 60], ['virada', 74], ['o que mudou', 86], ['última frase', 94]],
  PERGUNTAS: [
    PERGUNTAS[0],
    ['Sem som, dá para entender de onde vem o perigo', 'a frase cuja imagem mostra isso sozinha'],
    ['Algo já está errado até a terceira frase', 'a frase do apuro'],
    PERGUNTAS[3], PERGUNTAS[4],
    ['Cada sinal é pior que o anterior, e o primeiro tem explicação', 'o primeiro sinal'],
    ['A ameaça nasce desta regra, e fica alguma coisa dela sem mostrar', 'a frase da ameaça'],
    ['Há um silêncio antes do susto, e o susto muda a situação', 'a frase logo depois do silêncio'],
    ['A última frase muda o sentido de algo do começo ou deixa o medo com quem assiste', 'a última frase'],
    PERGUNTAS[9],
  ],
};
const de = pasta => (genero.daPasta(pasta) === 'terror' ? TERROR : { CAMPOS, BATIDAS, PERGUNTAS });
const ler = pasta => { const f = path.join(pasta, 'mapa.md'); return fs.existsSync(f) ? partes(fs.readFileSync(f, 'utf8')) : null; };
/* onde a virada começa. Conta palavra por palavra, então vale para um pedaço de frase, uma frase curta ou várias. Se o trecho aparece mais
   de uma vez, fica o que cai no lugar de virada. Devolve { u: 0..1, frase: índice da frase em que ela começa } ou null */
function acharVirada(texto, trecho) {
  const T = pal(texto), q = pal(trecho), L = []; if (!q.length) return null;
  for (let i = 0; i + q.length <= T.length; i++) if (q.every((w, k) => T[i + k] === w)) L.push(i);
  if (!L.length) return null; const u = i => i / T.length, longe = i => (u(i) >= 0.55 && u(i) <= 0.88 ? 0 : 1) + Math.abs(u(i) - 0.72), i = L.sort((a, b) => longe(a) - longe(b))[0];
  let n = 0, frase = 0; for (const [k, f] of frases(texto).entries()) { if (n <= i) frase = k; n += pal(f).length; } return { u: u(i), frase };
}
/* mesma raiz: "troca" e "trocou" contam como a mesma coisa */
const raiz = w0 => { const v = w0.replace(/(ou|ei|ar|ava|avam|aram|ando|ado|ados|ada|adas)$/, ''), w = v.length >= 4 ? v : w0; return w.replace(/(mente|[aeiou]s|s|[aeiou])$/, '').slice(0, 5); }, pesa = w => w.length >= 4 && !/^(para|pela|pelo|como|mais|quando|onde|aquel|aquil|dess|dest|essa|esse|esta|este|isso|isto|tinha|estav|estou|foram|sobre|entao|ainda|todos?|todas?|minh|cada|menos|porque|depois|antes|agora|nunca|sempre|nada|tudo|mesm|seri|ser[ai]|tambem|outr|quem|qual|eles?|elas?|voce|fazer|disse|era[m]?)/.test(w);
const pausas = bruto => [...String(bruto).matchAll(/\[pausa\s+([\d.,]+)\]/gi)].reduce((s, m) => s + Math.min(6, +m[1].replace(',', '.') || 0), 0);
/* [estado, nome, detalhe] como em reprovacao.medir */
function medir(pasta, texto, bruto = texto) {
  const o = ler(pasta), R = [], medo = genero.daPasta(pasta) === 'terror'; if (!o || !pal(texto).length) return R;
  const F = frases(texto), n = pal(texto).length, s = k => String(o[k] || '').replace(/["“”]/g, '').trim(), pct = v => Math.round(v * 100) + '%', lista = k => s(k).split(/[,;\n]/).map(x => x.replace(/^[-*\d. ]+|[.]+$/g, '').trim()).filter(Boolean), /* uma palavra só vale pela raiz: "empilha" volta como "empilhou" */ todas = p => { const q = pal(p); if (q.length === 1 && q[0].length > 3) return pal(texto).map((w, i) => (raiz(w) === raiz(q[0]) ? i / n : -1)).filter(x => x >= 0); const L = []; for (let d = 0; ; ) { const a = onde(texto, p, d); if (a < 0) return L; L.push(a); d = a + 1.01 / n; } };
  const v = (acharVirada(texto, s('Frase da virada')) || { u: -1 }).u, V = v < 0 ? 0.68 : v, p1 = F[0] || '';
  R.push([chave(p1) === chave(s('Primeira frase')) && pal(p1).length <= 14, 'primeira frase curta e estranha', chave(p1) !== chave(s('Primeira frase')) ? 'o roteiro não começa com a "Primeira frase" do mapa' : `${pal(p1).length} palavras (até 14)`]);
  const ap = onde(texto, s('Apuro')), ate = pal(F.slice(0, 3).join(' ')).length / n; R.push([ap >= 0 && ap < ate, 'apuro até a terceira frase', ap < 0 ? 'a frase de "Apuro" não está no roteiro' : ap < ate ? 'sim' : `só em ${pct(ap)}: quem assiste já foi embora`]);
  const teto = medo ? 0.93 : 0.88; R.push([v >= 0.55 && v <= teto, 'lugar da virada', v < 0 ? 'a "Frase da virada" não está no roteiro' : `${pct(v)} (entre 55% e ${pct(teto)})`]);
  if (v > 0) { const antes = new Set(pal(texto).slice(0, Math.round(v * n)).filter(pesa).map(raiz)), q = [...new Set(pal(s('Frase da virada')).filter(pesa))], novas = q.filter(w => !antes.has(raiz(w))); R.push([!q.length || novas.length / q.length <= 0.34 ? true : novas.length / q.length <= 0.67 || q.length < 3 ? null : false, 'virada sem informação nova', novas.length ? `palavras que só aparecem nela: ${novas.join(', ')}. Cada coisa da virada precisa ter passado antes` : 'tudo nela já tinha aparecido']); }
  const P = lista('Palavras das pistas'); R.push([P.length >= 2, 'duas pistas ou mais', `${P.length}`]);
  for (const p of P) { const L = todas(p), a = L[0] ?? -1, b = L.at(-1) ?? -1; R.push([a >= 0 && a < 0.5 && b >= V - 0.03, `pista "${p}"`, a < 0 ? 'não está no roteiro' : a >= 0.5 ? `só aparece em ${pct(a)}: plante na primeira metade` : b < V - 0.03 ? `some depois de ${pct(b)}, antes da virada (${pct(V)})` : `surge em ${pct(a)}, volta em ${pct(b)}`]); }
  const m = lista('Palavra da mania')[0] || '', M = m ? todas(m) : []; if (!medo || m) R.push([M.length > 1 && M[0] < 0.5 && M.at(-1) >= V - 0.05, `mania do amigo "${m}"`, !M.length ? 'não está no roteiro' : M[0] >= 0.5 ? `só aparece em ${pct(M[0])}` : M.at(-1) < V - 0.05 ? 'não volta da virada em diante: então é só enfeite' : `${M.length} vezes, a última em ${pct(M.at(-1))}`]);
  if (medo) { const am = onde(texto, s('Frase da ameaça')); R.push([am < 0 ? false : am < 0.15 ? null : true, 'a ameaça', am < 0 ? 'a "Frase da ameaça" não está no roteiro' : am < 0.15 ? `já aparece em ${pct(am)}: dois sinais antes dela dão mais medo` : `em ${pct(am)}: pode chegar tarde`]); }
  else { const vi = onde(texto, s('Frase do vilão')); R.push([vi >= 0, 'vilão usa a mesma regra', vi < 0 ? 'a "Frase do vilão" não está no roteiro' : `em ${pct(vi)}`]); }
  const z = lista(medo ? 'Palavra do que fecha' : 'Palavra do prazo')[0] || '', Z = z ? todas(z) : []; R.push([Z.length > 1 && Z[0] < (medo ? 0.6 : 0.5), `${medo ? 'o que fecha' : 'prazo'} "${z}"`, Z.length < 2 ? `aparece ${Z.length} vez(es), e precisa de 2: uma para avisar, outra para apertar` : `${Z.length} vezes, a primeira em ${pct(Z[0])}`]);
  const ult = F.at(-1) || '', ini = new Set(pal(texto).slice(0, Math.round(n * 0.35)).filter(pesa).map(raiz)), liga = pal(F.slice(-2).join(' ')).filter(pesa).filter(w => ini.has(raiz(w))); R.push([liga.length > 0, 'o fim conversa com o começo', liga.length ? `retoma: ${[...new Set(liga)].join(', ')}` : `"${ult}" não retoma nada do primeiro terço`]);
  const media = n / F.length; if (n >= 60) R.push([media <= 10, 'frases de fala ágil', `média de ${media.toFixed(1)} palavras (até 10)`]);
  const e = s('Escada').split('\n').filter(l => pal(l).length > 2).length; R.push([e >= 3, medo ? 'três sinais que crescem' : 'escada com três degraus', `${e}`]);
  const pa = [...String(bruto).matchAll(/\[pausa\s+([\d.,]+)\]/gi)]; if (n >= 60) R.push([pa.length > 0 && pa.length <= Math.max(3, n / 45), medo ? 'pausas só antes do susto' : 'pausas só na piada e no susto', pa.length ? `${pa.length}, somando ${pausas(bruto).toFixed(1)} s` : `nenhuma: ponha [pausa 1.2] ${medo ? 'antes do susto' : 'antes da melhor piada ou no susto'}`]);
  R.push([true, 'duração prevista', `${ritmo.duracao(bruto, ritmoDe(pasta)).toFixed(1).replace('.', ',')} s, pausas e final incluídos`]);
  return R;
}
/* ---- o leitor de fora: alguém que não viu nada lê só até antes da virada e aposta no final ---- */
const COL = ['Rodada', 'Texto', 'Quem leu', 'Regra, nas palavras de quem leu', 'Aposta do final, antes de ler o resto', 'Acertou a virada?', 'Onde se perdeu ou se cansou'];
const modeloLeitor = () => `# Leitor de fora

Quem escreveu não consegue saber se a virada engana. Entregue \`leitor/parte-1.md\` a alguém que não viu nada desta história: uma pessoa, ou outra sessão de IA sem o contexto. Ela responde às perguntas do arquivo, e só depois recebe \`leitor/parte-2.md\`.
Acertou a virada? Troque as pistas ou a virada, rode leitor.js de novo e use OUTRO leitor: o mesmo já sabe.

## Leituras
| ${COL.join(' | ')} |
|${COL.map(() => '---').join('|')}|

## Sem leitor
<!-- Só se não há ninguém nem outra sessão para ler. Diga por quê; a entrega avisa a pessoa de que a virada não foi testada. -->
`;
function preparar(pasta, texto, id) {
  const o = ler(pasta) || {}, F = frases(texto), alvo = acharVirada(texto, o['Frase da virada']); if (!alvo) throw Error('a "Frase da virada" do mapa não está no roteiro com essas palavras, nessa ordem'); const i = alvo.frase; if (i < 2) throw Error(`a virada está na frase ${i + 1}: não sobra história para o leitor apostar`);
  const d = path.join(pasta, 'leitor'), f = path.join(pasta, 'leitor.md'); fs.mkdirSync(d, { recursive: true }); if (!fs.existsSync(f)) fs.writeFileSync(f, modeloLeitor());
  fs.writeFileSync(path.join(d, 'parte-1.md'), `Você nunca viu esta história. Leia uma vez, como quem ouve um vídeo curto, e responda sem reler.\n\n---\n${F.slice(0, i).join(' ')}\n---\n\n1. Qual é a regra deste mundo? Uma frase.\n2. Como você acha que termina? Dê a sua melhor aposta e diga qual frase fez você pensar nisso.\n3. Em que ponto você se perdeu ou se cansou?\n`);
  fs.writeFileSync(path.join(d, 'parte-2.md'), `Agora o resto.\n\n---\n${F.slice(i).join(' ')}\n---\n\n1. A sua aposta estava certa? Responda "sim", "quase" ou "não".\n2. O final é justo: as pistas estavam lá? Quais?\n3. O que você não entendeu?\n`);
  return { id, antes: i, depois: F.length - i, arq: f, d };
}
function faltasLeitor(pasta, id) {
  const f = path.join(pasta, 'leitor.md'); if (!fs.existsSync(f)) return ['falta o leitor de fora: rode leitor.js'];
  const o = partes(fs.readFileSync(f, 'utf8')); if ((o['Sem leitor'] || '').length >= 60) return [];
  const L = tabela(o.Leituras), l = L.filter(x => (x[1] || '').replace(/`/g, '') === id).at(-1); if (!l) return [L.length ? 'o texto mudou depois da última leitura: rode leitor.js e use um leitor novo' : 'leitor.md ainda não tem nenhuma leitura']; const P = [];
  if ((l[2] || '').length < 3) P.push('leitor.md: diga quem leu'); if (L.some(x => x !== l && chave(x[2]) === chave(l[2]))) P.push(`leitor.md: "${l[2]}" já tinha lido uma versão anterior. Use outro leitor`);
  if (pal(l[3]).length < 3) P.push('leitor.md: falta a regra nas palavras de quem leu'); if (pal(l[4]).length < 6) P.push('leitor.md: falta a aposta do final'); if (!/^n[ãa]o/i.test(l[5] || '')) P.push(`o leitor ${/^quase/i.test(l[5] || '') ? 'quase acertou' : 'acertou'} a virada: esconda melhor as pistas ou mude a virada, e teste com outro leitor`);
  return P;
}
const semLeitor = pasta => { const f = path.join(pasta, 'leitor.md'); return fs.existsSync(f) && (partes(fs.readFileSync(f, 'utf8'))['Sem leitor'] || '').length >= 60; };
/* palavras por segundo sem contar as pausas pedidas no roteiro */
const porSegundo = (words, pausas = new Map()) => words.length / Math.max(0.5, words.at(-1).end - words[0].start - [...pausas.values()].reduce((s, v) => s + v, 0));
function velocidade(words, pausas = new Map(), F = { min: 3.3, max: 3.8, speed: true }) {
  const v = porSegundo(words, pausas), n = x => x.toFixed(1).replace('.', ',');
  return `Ritmo da voz: ${v.toFixed(2)} palavras por segundo fora das pausas pedidas (o bom é ${n(F.min)} a ${n(F.max)}${F.speed ? '' : `; ${F.modelo ? `o modelo ${F.modelo} não aceita "speed"` : 'esta voz não tem ajuste de velocidade'}, então o mínimo é menor`}).${v < F.min - 0.005 ? ` LENTA: rode ritmo-voz.js, que aperta as pausas e acelera até 6%. ${F.speed ? 'Se não bastar, a saída é gerar de novo com speed entre 1,1 e 1,2 (gasta créditos: pergunte antes)' : 'Se não bastar, corte palavras do roteiro ou gere de novo com a direção de ritmo no começo do texto (gasta créditos: pergunte antes)'}.` : v > F.max ? ' RÁPIDA DEMAIS: ninguém acompanha a piada.' : ''}`;
}
/* a cena nasce rodando: um boneco de exemplo (comédia) ou o cômodo fechado inteiro (terror) */
const cena = (g = 'comedia', visual = 'articulado') => { const t = fs.readFileSync(path.join(__dirname, `../referencias/exemplos/blocos-${g === 'terror' ? 'comodo' : 'boneco'}.js`), 'utf8'); return visual === 'roblox' ? t.replace(/^ +corpo: '\w+',\n/gm, '').replace(/^ +olhos: '#\w+',\n/gm, '').replace(/corpo: '\w+', /g, '') : t; };
module.exports = { acharVirada, velocidade, porSegundo, cena, CAMPOS, BATIDAS, PERGUNTAS, TERROR, de, medir, ler, pausas, preparar, faltasLeitor, semLeitor };
