const { exige, projeto, pasta } = require('./apoio'), fs = require('fs'), path = require('path');
const livre = () => require('../motor/livre/livre'), { pontos } = (() => { try { return require('../motor/livre/repeticao'); } catch { return {}; } })();
const abre = async (d, fn, escala = 0.25) => { const V = await livre().montarLivre(d, { escala }); try { const r = await fn(V, async (t, w = 0) => pontos(await V.paginas[0].quadro(t, { tipo: 'png' }), w, w * 16 / 9)); exige(!V.erros().length, V.erros().join()); return r; } finally { await V.fechar(); } };
const dif = (a, b, dentro = () => true) => { let s = 0, n = 0; for (let y = 0; y < a.height; y += 3) for (let x = y % 2; x < a.width; x += 3) { if (!dentro(x / a.width, y / a.height)) continue; const i = (y * a.width + x) * 4; s += Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]); n += 3; } return s / n; };
/* riscos: quanto a imagem oscila de um ponto ao outro numa caixa [x0, y0, x1, y1] em pixels do vídeo */
const riscos = (a, [x0, y0, x1, y1]) => { const k = a.width / 1080, g = (x, y) => { const i = (y * a.width + x) * 4; return (a.data[i] + a.data[i + 1] + a.data[i + 2]) / 3; }; let s = 0, n = 0; for (let y = Math.round(y0 * k); y < y1 * k; y++) for (let x = Math.round(x0 * k); x < x1 * k; x++) { if (Math.abs(4 * g(x, y) - g(x - 1, y) - g(x + 1, y) - g(x, y - 1) - g(x, y + 1)) > 40) s++; n++; } return s / n; };
const cena = (corpo, resto = '') => `export default async palco => { const X = await palco.chapas({ acabamento: 'limpo', semente: 3, paleta: { ceu: '#cfe0e4', mar: '#4d8f9c', torre: '#efe6d2', noite: '#22303a' } }), F = X.figura; ${corpo} return { tempo: { duracao: cenas.length }, legenda: false, fundo: X.fundo, ${resto} cenas: cenas.map(([id, cena], i) => ({ id, de: i, cena: async () => cena })) }; };`;
const PAISAGEM = `const quadro = () => { X.pinta('ceu', 'torre'); X.forma([[-50, 1100], [400, 800], [800, 950], [1130, 700], [1130, 1980], [-50, 1980]], { cor: 'mar' }); X.forma([[600, 1500], [660, 500], [820, 500], [880, 1500]], { cor: 'torre' }); X.tom(X.ret(740, 500, 140, 1000), .7); };`;

module.exports = {
  'acabamentos: os seis, e um escrito pela cena, saem bem diferentes entre si': async () => {
    const d = projeto('acabamentos', { cena: cena(`${PAISAGEM} const L = ['limpo', 'xilogravura', 'agua-forte', 'risografia', 'aquarela', 'azulejo', { nome: 'negativo', papel: '#101418', tinta: '#e8f0f0', glsl: 'vec3 imprime(vec2 px){ return 1. - corEm(px); }' }]; const cenas = L.map((a, i) => ['a' + i, c => X.imprime(c.t, quadro, { acabamento: a })]);`) });
    return abre(d, async (V, q) => {
      const Q = []; for (let i = 0; i < 7; i++) Q.push(await q(i + 0.5));
      const miudo = Q.map(a => riscos(a, [0, 0, 1079, 1919])); // cor parecida com trama bem diferente também conta
      let m = 1e9, qual; for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) { const v = dif(Q[i], Q[j]) + 60 * Math.abs(miudo[i] - miudo[j]); if (v < m) { m = v; qual = `${i} e ${j}`; } }
      exige(m > 12, `os acabamentos ${qual} quase não diferem (${m.toFixed(1)})`);
      return `menor diferença entre dois: ${m.toFixed(0)}`;
    }, 0.5);
  },
  'acabamento que não existe é recusado com a lista': async () => { let e; try { await abre(projeto('sem-acabamento', { cena: cena(`const cenas = [['a', c => X.imprime(c.t, () => X.pinta('ceu'), { acabamento: 'nanquim' })]];`) }), (V, q) => q(0.5)); } catch (x) { e = x; } exige(e && /xilogravura/.test(e.message), e ? e.message : 'aceitou'); },
  'rosto liso é o padrão nos acabamentos de gravura; hachura só pedida na ficha': async () => {
    const d = projeto('rosto', { cena: cena(`const a = { sem: 4, idade: 'adulta', pele: '#c98f68', cabelo: { tipo: 'curto' } }, liso = F.ficha(a), risca = F.ficha({ ...a, hachuraNoRosto: 1 }); const cenas = [['xilogravura', liso], ['xilogravura', risca], ['agua-forte', liso], ['agua-forte', risca]].map(([n, f], i) => ['r' + i, c => X.imprime(c.t, () => { X.pinta('ceu'); F.cabeca(f, 540, 1300, { yaw: .2 }, 5); }, { acabamento: n })]);`) });
    return abre(d, async (V, q) => {
      const r = [];
      for (let i = 0; i < 4; i++) { const im = await q(i + 0.5), z = (await V.paginas[0].avaliar(() => window.motor.zonas())).find(z => z.tipo === 'rosto'); exige(z, 'o rosto em close não declarou a zona dele'); const w = z.x1 - z.x0, h = z.y1 - z.y0; r.push(riscos(im, [z.x0 + w * 0.68, z.y0 + h * 0.58, z.x0 + w * 0.86, z.y0 + h * 0.7])); }
      const diz = r.map(v => v.toFixed(3)).join(' ');
      exige(r[0] < 0.06 && r[2] < 0.06, 'há risco na bochecha lisa: ' + diz);
      exige(r[1] > r[0] * 5 && r[3] > r[2] * 5, 'a hachura pedida não apareceu: ' + diz);
      return 'bochecha lisa/hachurada: ' + diz;
    }, 0.5);
  },
  'dois mundos no mesmo quadro: cada lado mostra o seu': async () => {
    const d = projeto('mundos', { cena: cena(`${PAISAGEM} const outro = () => { X.pinta('#22303a', '#4d8f9c'); }, corta = g => g.fillRect(540, 0, 540, 1920); const cenas = [['um', c => X.imprime(c.t, quadro)], ['dois', c => X.imprime(c.t, outro)], ['juntos', c => X.imprime(c.t, i => { X.quadro.mascara = corta; i ? outro() : quadro(); })]];`) });
    await abre(d, async (V, q) => { const [a, b, c] = [await q(0.5), await q(1.5), await q(2.5)]; exige(dif(a, c, x => x < 0.44) < 4 && dif(b, c, x => x > 0.56) < 4, `lado trocado: ${dif(a, c, x => x < 0.44)} ${dif(b, c, x => x > 0.56)}`); exige(dif(a, c, x => x > 0.56) > 20, 'o segundo mundo não apareceu'); });
  },
  'mão em close é desenhada dedo a dedo, com traço fino, e não a silhueta ampliada': async () => {
    const d = projeto('maos', { cena: cena(`const cenas = ['aberta', 'punho', 'segura', 'pinca', 'concha', 'aponta', 'solta'].flatMap(p => [1, 0].map(s => [p + s, c => X.imprime(c.t, () => { X.pinta('ceu'); F.mao([400, 960], 0, p, '#c98f68', 12, 1, { simples: !!s }); })]));`) });
    await abre(d, async (V, q) => { for (let i = 0; i < 7; i++) { const [s, p] = [await q(i * 2 + 0.5), await q(i * 2 + 1.5)].map(a => { let tinta = 1; for (let k = 0; k < a.data.length; k += 4) if (a.data[k] < 70) tinta++; return riscos(a, [200, 500, 1000, 1400]) / (tinta / a.width / a.height); }); exige(p > s * 1.8, `pose ${V.cenas[i * 2].id}: simples ${s.toFixed(1)}, perto ${p.toFixed(1)}`); } });
  },
  'zona em 3D acompanha o objeto': async () => {
    const d = projeto('zona3d', { cena: `export default async palco => ({ tempo: { duracao: 2 }, legenda: false, cenas: [{ id: 'a', cena: async raiz => { const T = await palco.tres(raiz), { THREE } = T, m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ff0000' })); T.cena.add(m); T.camera.position.set(0, 0, 8); T.camera.lookAt(0, 0, 0); return c => { m.position.set(-1 + c.tl, 1, 0); palco.ocupa3d(T, 'cubo', m); T.render(); }; } }] });` });
    await abre(d, async (V, q) => { for (const t of [0.3, 1.6]) { const a = await q(t), [z] = await V.paginas[0].avaliar(() => window.motor.zonas()); let sx = 0, sy = 0, n = 0; for (let i = 0; i < a.data.length; i += 4) if (a.data[i] > 120 && a.data[i + 1] < 80) { sx += (i / 4) % a.width; sy += (i / 4 / a.width) | 0; n++; } exige(n && z, 'sem cubo ou sem zona'); const k = 1080 / a.width, x = (sx / n) * k, y = (sy / n) * k; exige(Math.abs((z.x0 + z.x1) / 2 - x) < 25 && Math.abs((z.y0 + z.y1) / 2 - y) < 25, `zona ${JSON.stringify(z)} e cubo em ${x.toFixed()}, ${y.toFixed()}`); } });
  },
  'personagem de ficha: em 2D e em 3D, desenha no navegador, a pose muda, o rosto vira zona e mostrar(false) esconde': async () => {
    const md = fs.readFileSync(path.join(__dirname, '../referencias/personagem.md'), 'utf8'), F = [...md.matchAll(/```js sem-teste\n((?:const[^\n]*\n)?module\.exports = \{[\s\S]*?\n\};)\n```/g)].map(m => m[1]);
    exige(F.length === 2, `${F.length} fichas no guia`);
    const lista = `[[0, 'cintura', 'sorriso'], [1, 'comemora', 'espanto']]`, d = projeto('personagem', { roteiro: 'oi: Olá, bom dia!', cena: `export default async palco => ({ tempo: { duracao: 4 }, falas: { oi: 0.1 }, cenas: [
      { id: 'd', cena: async raiz => { const g = palco.tela(raiz), H = await palco.personagem(g, 'pingo.js'); return c => { g.limpar(); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1080, 1920); H.atua(c, ${lista}, { x: 540, y: 1200 }); }; } },
      { id: 't', de: 2, cena: async raiz => { const T = await palco.tres(raiz, { lente: 27, fundo: '#ffffff' }), H = await palco.personagem(T, 'zeca.js'); T.estudio({ luzes: [{ pos: [-3, 4, 4], tam: [3, 3] }] }); T.luz({ pos: [-3, 5, 4] }); return c => { T.olhar([0, 1, 5], [0, 0.7, 0]); if (c.t > 3.85) H.mostrar(false); else H.atua(c, [[2, 'cintura', 'sorriso'], [3, 'comemora', 'espanto']], {}); T.render(c); }; } }] });` });
    fs.writeFileSync(path.join(d, 'pingo.js'), F[0]); fs.writeFileSync(path.join(d, 'zeca.js'), F[1]);
    return abre(d, async (V, q) => {
      const r = [];
      for (const t of [0.8, 2.8]) {
        const a = await q(t), z = (await V.paginas[0].avaliar(() => window.motor.zonas())).find(z => z.tipo === 'rosto'), b = await q(t + 0.9), m = dif(a, b);
        exige(z && z.x1 - z.x0 > 80, `sem zona de rosto em ${t} s`);
        exige(m > 1, `a pose não mudou depois de ${t} s (${m.toFixed(2)})`);
        r.push(m.toFixed(1));
      }
      const com = await q(3.7), some = await q(3.9), saiu = dif(com, some, (x, y) => x > 0.3 && x < 0.7 && y > 0.3 && y < 0.75), zs = await V.paginas[0].avaliar(() => window.motor.zonas());
      exige(saiu > 20 && !zs.length, `mostrar(false) não escondeu: o meio do quadro mudou ${saiu.toFixed(1)}, ${zs.length} zona(s)`);
      return 'mudança entre poses, 2D e 3D: ' + r.join(' e ');
    });
  },
  'boca: abre em cada sílaba, fecha no m, b e p, e fica fechada em silêncio': async () => {
    const { silabas, boca } = require('../motor/boca'), de = (...P) => { let t = 1; return silabas(P.map(text => ({ text, start: t, end: (t += 0.6) }))); },
      vogais = (...P) => de(...P).map(x => x.vogal).join(''),
      /* a menor abertura num quadro de 30 fps, a até um quadro do começo de cada sílaba que fecha */
      fechada = (...P) => { const S = de(...P); return Math.max(...S.filter(x => x.fecha).map(x => Math.min(...[-1, 0, 1].map(k => boca(S, Math.round(x.a * 30 + k) / 30).abre)))); };
    const S = de('pato', 'mudo.'), a = boca(S, 1.15).abre, z = boca(S, 3);
    exige(vogais('pato', 'mudo.') === 'aouo' && vogais('quando', 'água') === 'aoaa', 'vogais erradas: ' + vogais('pato', 'mudo.') + ' ' + vogais('quando', 'água'));
    exige(a > 0.8 && z.abre === 0 && z.forca === 0, `aberta ${a.toFixed(2)}, em silêncio ${z.abre}`);
    for (const p of [['pato', 'mudo.'], ['mamãe'], ['Brasil'], ['problema']]) exige(fechada(...p) < 0.15, `"${p.join(' ')}" não fecha: ${fechada(...p).toFixed(2)}`);
    for (const p of ['1986', 'TV', '50%']) exige(de(p).length, `"${p}" ficou sem sílaba`);
    return `aberta ${a.toFixed(2)}, no segundo m de "mamãe" ${fechada('mamãe').toFixed(2)}`;
  },
  'a receita do guia desenha sem erro': async () => {
    const md = fs.readFileSync(path.join(__dirname, '../referencias/tecnicas/ilustracao-em-chapas.md'), 'utf8'), fn = md.match(/\/\/ receita:.*\n([\s\S]*?)\n```/)[1], tr = md.match(/^trilha: a =>[\s\S]*?^}\)/m)[0];
    const d = projeto('receita', { cena: `export default async palco => ({ tempo: { duracao: 3, marcos: {}, partes: undefined }, legenda: false, ${tr.replace("'virada'", '1')}, cenas: [{ id: 'a', cena: ${fn} }] });`.replace(', marcos: {}, partes: undefined', '') });
    await abre(d, async (V, q) => { exige(riscos(await q(1.5), [0, 0, 1079, 1919]) > 0.01, 'quadro vazio'); exige(await V.som(), 'trilha muda'); });
  },
  'a receita de cenário e atuação desenha, anota as camadas e não é reprovada': async () => {
    const fn = fs.readFileSync(path.join(__dirname, '../referencias/tecnicas/cenario-e-atuacao.md'), 'utf8').match(/\/\/ receita:.*\n([\s\S]*?)\n```/)[1], D = require('../motor/desenho'), d = projeto('receita-cenario', { cena: `export default async palco => ({ tempo: { duracao: 3 }, legenda: false, cenas: [{ id: 'a', cena: ${fn} }] });` });
    await abre(d, async V => { const p = V.paginas[0], r = await D.avaliar([await D.doInstante(V, p, 1.2, await p.quadro(1.2, { tipo: 'png' }))], { pasta: d }); exige(!r.reprova.length && r.medida.camadas >= 4, JSON.stringify(r)); });
  },
  'as receitas de transformação desenham e mudam do começo ao meio': async () => {
    const md = fs.readFileSync(path.join(__dirname, '../referencias/tecnicas/transformacoes.md'), 'utf8'), R = [...md.matchAll(/\/\/ receita: (.*)\n([\s\S]*?)\n```/g)], { mudou } = require('../motor/livre/repeticao');
    exige(R.length === 5, `${R.length} receitas`);
    const d = projeto('transforma', { cena: `import * as THREE from 'three';\nexport default async () => ({ tempo: { duracao: ${R.length * 4} }, legenda: false, cenas: [${R.map((r, i) => `{ id: 'r${i}', de: ${i * 4}, cena: ${r[2]} }`).join(',\n')}] });` });
    await abre(d, async (V, q) => { for (let i = 0; i < R.length; i++) { const a = await q(i * 4 + 0.2), b = await q(i * 4 + 2.2), m = mudou(a, b, 24); exige(m.parte > 0.05, `"${R[i][1]}" quase não muda (${m.parte.toFixed(3)})`); } });
  },
  'trilha: a cama baixa na fala, e as pistas saem iguais duas vezes': async () => {
    const { roda, ok } = require('./apoio'), d = projeto('trilha', { fala: 'narrado', roteiro: 'O barco sai cedo do porto. [pausa 1.6] A luz gira devagar no alto. [pausa 1.4] Ninguém dorme.', cena: `export default async palco => ({ legenda: false, trilha: a => palco.amostras(a, A => { A.palheta(0, { notas: 'Am', dur: a.D, incha: 1 }); A.chuva(0, { dur: a.D }); A.sino(1); A.gota(2); }), cenas: [{ id: 'a', cena: async () => () => {} }] });` });
    ok(roda('teste-audio.js', d));
    const ler = () => Object.fromEntries(fs.readdirSync(path.join(d, 'saida/trilha')).filter(f => /^pista/.test(f)).map(f => [f, fs.readFileSync(path.join(d, 'saida/trilha', f), 'base64')])), r = ok(roda('trilha.js', d)), a = ler();
    ok(roda('trilha.js', d));
    const b = ler(), m = r.saida.match(/\(([\d.]+) dB de respiro/);
    exige(Object.keys(a).length === 3 && Object.keys(a).every(k => a[k] === b[k]), 'as pistas mudaram de uma vez para a outra');
    exige(m && +m[1] > 4, r.saida);
    return m[1] + ' dB mais baixa na fala';
  },
};
