/* BLOCOS, a direção. palco.blocos({ elenco, lugares, planos, ... }) devolve o vídeo inteiro: cortes pela fala, câmera que se
   enquadra sozinha em quem importa, legenda que foge de rosto e de texto, e as medidas que a vigia cobra.
   Guia: referencias/tecnicas/blocos.md */
import { THREE, V, sorteio, limita, mix, suave, chega, parte, passa, entre, GRAU, Lote, caixa, cilindro, bola } from './base.js';
import * as mat from './materiais.js';
import * as luz from './luz.js';
import * as bon from './boneco.js';
import * as pos from './poses.js';
import * as ros from './rosto.js';
import { PECAS, LUGARES, CORES, texto, lugar } from './cenario.js';
import { tocar } from './trilha.js';
import { SAEM } from './olho.js';
import { criarQuebra, desmonta, criarEnxame, efeitos } from './efeitos.js';
/* o desenho do boneco, da luz e dos materiais: "articulado" (este diretório) ou "roblox" (../roblox). Quem escolhe é projeto.json, nunca a cena */
const ARTICULADO = { nome: 'articulado', materiais: mat.materiais, criarLuz: luz.criarLuz, HORAS: luz.HORAS, criarBoneco: bon.criarBoneco, furos: bon.furos, pose: pos.pose, POSES: pos.POSES, EXPRESSOES: ros.EXPRESSOES };
export const COLAS = ['testa', 'peito', 'costas', 'cabeca'];
export const PLANOS = { detalhe: 0, close: 1, medio: 2, aberto: 3, geral: 4 };
export async function blocos(palco, def) {
  const visual = palco.dados.projeto?.visual || 'articulado', rbx = visual === 'roblox'; if (!['articulado', 'roblox'].includes(visual)) throw Error(`projeto.json: visual "${visual}" não existe. Há: roblox, articulado`);
  if (def.visual || def.estilo) throw Error('o estilo dos bonecos não se escolhe em cena.js: ele é "visual" em projeto.json (novo.js --estilo-blocos)');
  const { materiais, criarLuz, HORAS, criarBoneco, furos, pose, POSES, EXPRESSOES, medir } = rbx ? (await import('../roblox/index.js')).default : ARTICULADO;
  const { W, H } = palco, { cortar } = await palco.comum('cortes'), { leitor } = await palco.comum('boca'), { limparPalavras } = await palco.comum('tempo'), { problemas, parecidos } = await palco.comum('ficha');
  const fixos = palco.dados.elenco || {}, fichas = { ...def.elenco };
  for (const [id, f] of Object.entries(fixos)) { if (fichas[id]) throw Error(`"${id}" é personagem fixo e aprovado: não pode ser redefinido em cena.js. Tire-o de "elenco"`); fichas[id] = f; }
  const ruins = Object.entries(fichas).flatMap(([id, f]) => problemas(f, id, visual)); if (ruins.length) throw Error('elenco:\n  - ' + ruins.join('\n  - '));
  const iguais = parecidos(fichas); if (iguais.length) throw Error('elenco:\n  - ' + iguais.join('\n  - '));
  await palco.fonte('800 92px Archivo'); await palco.fonte('900 120px Archivo'); for (const f of def.fontes || []) await palco.fonte(f);
  /* tempo */
  const cauda = def.cauda ?? 1.4, narrado = palco.corrido, words = narrado ? limparPalavras(palco.dados.al) : [], D = narrado ? Math.ceil((words.at(-1).end + cauda) * 30) / 30 : def.duracao, L = narrado ? (palco.dados.planos || []).length ? cortar(words, palco.dados.planos, D) : [] : Object.entries(def.tempos || {}).map(([id, [a, b]]) => ({ id, a, b, dura: b - a, fala: '' })), bocaDe = leitor(words);
  if (!(D > 0)) throw Error('vídeo de blocos sem texto: escreva roteiro.txt (os tempos saem dele, com ou sem voz) ou diga duracao e tempos: { p1: [0, 2] }');
  const estudo = !L.length && def.estudos && Object.keys(def.estudos).length; if (estudo) { const N = Object.keys(def.estudos), d = D / N.length; def.planos = def.estudos; N.forEach((id, i) => L.push({ id, n: id, a: i * d, b: (i + 1) * d, dura: d, fala: '' })); }
  if (!L.length) throw Error('sem planos: preencha planos.md (etapa.js PASTA --planos). Antes disso, desenhe cinco quadros de estilo em "estudos"');
  const falta = L.filter(l => typeof def.planos?.[l.id] !== 'function').map(l => l.id), sobra = Object.keys(def.planos || {}).filter(k => !L.some(l => l.id === k));
  if (sobra.length) throw Error(`cena.js desenha ${sobra.join(', ')}, que não está em planos.md`);
  /* legendaY fora da zona segura seria reprovada só no fim, na conferência: recusa já */
  const MEIA = 74, zs = palco.zona, letra = Math.ceil((def.legendaTam || 92) * 0.42), alto0 = zs.y0 + letra, alto1 = zs.y1 - letra;
  for (const [id, y] of Object.entries(def.legendaY || {})) { if (!estudo && !L.some(l => l.id === id)) throw Error(`legendaY: "${id}" não é um plano deste vídeo`); if (!(y >= alto0 && y <= alto1)) throw Error(`legendaY: { ${id}: ${y} } fica fora da zona segura. Use um número de ${alto0} a ${alto1} (o meio da legenda, em pontos de 0 a 1920)`); }
  /* palco */
  const esc = palco.escala, S = criarLuz(palco, { w: Math.round(W * esc), h: Math.round(H * esc), mapa: esc < 0.6 ? 1024 : 2048 }), M = materiais(), { cena, cam } = S;
  const atores = new Map(), coisas = new Map(), lugaresFeitos = new Map(), vistos = [], depois = [];
  let c = null, P = null, foco = null, textos = [], tela = null;
  // guardado por plano: dois planos podem usar o mesmo nome com medidas diferentes, e o quadro não depende da ordem do render
  const usa = (id, faz) => { const k = `${P?.id}|${id}`; let o = coisas.get(k); if (!o) { o = faz(); coisas.set(k, o); const g = o.m || o.grupo || o; g.name = id; cena.add(g); o.__g = g; } o.__g.visible = true; return o; };
  const v3 = p => (p instanceof THREE.Vector3 ? p.clone() : Array.isArray(p) ? V(...p) : K.ponto(p));
  const E = efeitos(M, usa);
  /* poste, árvore ou casa de um lugar PRONTO que cairia entre a câmera e o assunto some durante aquele plano, como parede móvel de estúdio */
  const ocultas = new Map();
  function abre(g, pecas) { const k = pecas ? [...pecas].join() : ''; if (g.userData.abertas === k || (!k && !g.userData.abertas)) return; g.userData.abertas = k; for (const m of g.children) { if (!m.userData.reg) continue; const a = m.geometry.attributes.position; m.userData.inteira = m.userData.inteira || a.array.slice(); a.array.set(m.userData.inteira); if (pecas) for (const r of m.userData.reg) if (pecas.has(r.peca)) for (let i = r.de; i < r.de + r.n; i++) a.setXYZ(i, 0, -50, 0); a.needsUpdate = true; } }
  /* gente de fundo não nasce dentro de barraca, mesa, poste, árvore nem de outra pessoa. Decidido uma vez por plano, no primeiro instante dele */
  function espalha(X, [[x0, z0], [x1, z1]], semente, e, evita) {
    const R = sorteio(semente * 7 + 3), cheio = evita.map(([x, z, r = 0.6]) => [x - r, z - r, x + r, z + r]), cx = new THREE.Box3(), raio = 0.33 * e, postos = vistos.map(b => b.grupo.getWorldPosition(V()));
    cena.updateMatrixWorld(); cena.traverseVisible(m => { if (!m.userData.reg || m.userData.tipo === 'chao' || m.userData.tipo === 'gente') return; for (let x = m; x; x = x.parent) if (x === X || x.userData.tipo === 'gente') return; for (const g of m.userData.reg) { cx.min.fromArray(g.box, 0); cx.max.fromArray(g.box, 3); cx.applyMatrix4(m.matrixWorld); if (cx.max.y > 0.16 && cx.min.y < 1.5 * e && cx.max.x > x0 - 2 && cx.min.x < x1 + 2 && cx.max.z > z0 - 2 && cx.min.z < z1 + 2) cheio.push([cx.min.x, cx.min.z, cx.max.x, cx.max.z]); } });
    const cabe = (x, z) => !cheio.some(c => x > c[0] - raio && x < c[2] + raio && z > c[1] - raio && z < c[3] + raio) && !postos.some(p => Math.hypot(p.x - x, p.z - z) < 0.62 * e);
    for (const q of X.userData.L) { const p = q.userData.p; let ok = cabe(p[0], p[2]); for (let i = 0; i < 80 && !ok; i++) { const perto = i < 30 ? 0.25 + i * 0.05 : 9, x = limita(p[0] + R.entre(-perto, perto), Math.min(x0, x1), Math.max(x0, x1)), z = limita(p[2] + R.entre(-perto, perto), Math.min(z0, z1), Math.max(z0, z1)); if (cabe(x, z)) { p[0] = x; p[2] = z; ok = true; } } q.userData.sobra = !ok; if (ok) postos.push(V(p[0], 0, p[2])); }
  }
  const noCaminho = () => (foco ? S.olho.frente({ gente: foco.ids.map(id => atores.get(id)).filter(Boolean), ponto: foco.ids.length ? null : V(...foco.ponto), alto: foco.alt, plano: foco.plano }) : []);
  const K = {
    THREE, V, M, palco, sorteio, limita, mix, suave, chega, parte, passa, entre, PECAS, LUGARES, CORES, Lote, caixa, cilindro, bola, POSES, EXPRESSOES, HORAS, texto, ...E,
    get t() { return c.t; }, get tl() { return c.tl; }, get p() { return c.p; }, get dura() { return c.dura; },
    /* lugar que já existe na lista "lugares" ou de LUGARES, com hora do dia */
    lugar(nome, hora, muda) { const H = HORAS[hora || def.hora || 'dia'], noite = !!(H && H.noite === 1) || (hora || def.hora) === 'escuro', ch = nome + (noite ? '|noite' : ''); M.nuvem.color.set(noite ? '#5b78b4' : H?.noite ? '#8d9db3' : '#dfe7f0'); M.nuvem.emissiveIntensity = noite ? 0.05 : H?.noite ? 0.12 : 0.16; let g = lugaresFeitos.get(ch); if (!g) { const f = def.lugares?.[nome] || (LUGARES[nome] && (L => LUGARES[nome](L, { noite }))); if (!f) throw Error(`lugar "${nome}" não existe. Há: ${[...Object.keys(def.lugares || {}), ...Object.keys(LUGARES)].join(', ')}`); g = lugar(M, (L, g) => f(L, g, K, noite)); g.userData.nome = nome; lugaresFeitos.set(ch, g); cena.add(g); } for (const x of lugaresFeitos.values()) x.visible = x === g; K.onde = nome; K.ondeCh = ch; abre(g, P && ocultas.get(P.id)); S.hora(hora || def.hora || 'dia', muda); return g; },
    lampada: (p, o) => S.lampada(v3(p), o),
    /* objeto de cena: K.coisa('chave', L => {...peças...}, [x,y,z], [rx,ry,rz], escala) */
    coisa(id, faz, p = [0, 0, 0], r = [0, 0, 0], e = 1) { const o = usa('coisa-' + id, () => { const g = new THREE.Group(); g.userData.tipo = 'cenario'; const L = new Lote(M), x = faz(L, g); L.fecha(g); if (x && x.isObject3D && x !== g && !x.parent) g.add(x); if (!g.children.length) throw Error(`K.coisa('${id}') ficou vazia no plano ${P?.id}: cada plano monta as próprias peças. Para repetir um objeto, faça uma função e chame nos dois planos`); return g; }); if (o.parent !== cena) cena.add(o); o.position.copy(v3(p)); o.rotation.set(...r, 'YXZ'); Array.isArray(e) ? o.scale.set(...e) : o.scale.setScalar(Math.max(e, 1e-4)); o.updateMatrixWorld(true); return o; },
    quebra(id, medidas, estado = {}, p = [0, 0, 0], r = [0, 0, 0], e = 1) { const q = usa('quebra-' + id, () => criarQuebra(M, medidas)); q.grupo.position.copy(v3(p)); q.grupo.rotation.set(...r, 'YXZ'); q.grupo.scale.setScalar(e); q.estado(estado); return q; },
    /* p lugar · ry giro em graus (0 olha para +z) · pose · cara · olha: ponto, 'id' ou 'camera' · fala: move a boca com a narração
       maoE/maoD: leva a mão a um ponto · com: ajusta a pose · e: tamanho · segura: { D: objeto } */
    ator(id, o = {}) {
      if (!fichas[id]) throw Error(`"${id}" não está no elenco. Há: ${Object.keys(fichas).join(', ')}`);
      const b = atores.get(id) || (() => { const b = criarBoneco(M, { nome: id, ...fichas[id] }); atores.set(id, b); cena.add(b.grupo); b.fase = id.length * 1.7 + id.charCodeAt(0); return b; })();
      const t = c.t, fx = !!fixos[id], e = o.e ?? 1; if (rbx && typeof e !== 'number') throw Error(`"${id}": no estilo Roblox o boneco só cresce inteiro. "e" é um número`); if (fx && (e < 0.5 || e > 1.6)) throw Error(`"${id}" é fixo: o tamanho vai de 0.5 a 1.6`);
      b.grupo.visible = true; b.vulto = false; b.face.visible = b.P.E.qd.visible = b.P.D.qd.visible = true; b.partes.forEach((p, i) => { p[1].position.copy(b.casa[i]); p[1].scale.setScalar(1); }); b.quadril.rotation.set(0, 0, 0); b.grupo.position.copy(v3(o.p || [0, 0, 0])); b.grupo.rotation.set((o.rx || 0) * GRAU, (o.ry || 0) * GRAU, (o.rz || 0) * GRAU, 'YXZ'); b.grupo.scale.setScalar(e * (b.base || 1));
      const q = pose(o.pose || 'parado', t + b.fase, o.ritmo); if (o.com) for (const k in o.com) q[k] = o.com[k]; b.pose(q); b.grupo.updateMatrixWorld(true);
      if (o.maoE) b.maoEm('E', v3(o.maoE)); if (o.maoD) b.maoEm('D', v3(o.maoD)); b.grupo.updateMatrixWorld(true);
      for (const n of ['E', 'D']) if (o.segura?.[n]) { const g = o.segura[n].grupo || o.segura[n]; b.B[n].mao.add(g); g.position.set(...(o.segura.pos || [0, -0.02, 0.1])); g.rotation.set(...(o.segura.rot || [0, 0, 0])); g.updateMatrixWorld(true); }
      const z = (t + b.fase) % 3.4, pisca = o.pisca === 0 ? 0 : z < 0.16 ? Math.sin((z / 0.16) * Math.PI) : 0; const fala = o.fala ? bocaDe(t) : null, rosto = olhar => b.cara(o.cara || 'neutro', { olhaX: olhar[0], olhaY: olhar[1], pisca, t, boca: fala });
      // quem olha para a câmera ou para alguém só vira depois que o plano inteiro está montado: a ordem das linhas não importa
      if (o.olha) { b.olha = true; depois.push(() => { const alvo = o.olha === 'camera' ? cam.position : v3(o.olha); rosto(b.olhaPara(alvo, o.forca ?? 1)); b.grupo.updateMatrixWorld(true); }); } else rosto([o.px || 0, o.py || 0]);
      b.id = id; vistos.push(b); return b;
    },
    /* VULTO: uma silhueta sem rosto, com dois olhos que brilham. Mesma ficha e mesmas poses de K.ator. olhos: 0 (apagados) a 1 */
    vulto(id, { olhos = 1, corOlhos = '#d4ddca', ...o } = {}) {
      const b = K.ator(id, { cara: 'neutro', pisca: 0, ...o }); b.vulto = true; b.face.visible = false; if (/saia/.test(b.ficha.calca?.tipo) || /tunica|vestido/.test(b.ficha.roupa.tipo)) for (const n of ['E', 'D']) b.P[n].qd.visible = false; /* de túnica ele não tem pés: flutua */ const [, ch, cd] = b.C.cab;
      const g = usa(`olhos-${id}-${corOlhos}`, () => { const g = new THREE.Group(), L = new Lote(M); g.userData.tipo = 'gente'; for (const l of [-1, 1]) L.por(bola(0.046, 2), 'acesa', corOlhos, [l * 0.12, 0, 0], [0, 0, 0], [0.85, 1.2, 0.35]); L.fecha(g, { tipo: 'gente', sombra: false }); return g; });
      b.cabeca.add(g); g.position.set(0, ch * 0.56, cd / 2 + 0.005); g.scale.set(1, Math.max(1e-3, olhos), 1); g.visible = olhos > 0.02; g.updateMatrixWorld(true); return b;
    },
    desmonta: (b, s, o) => desmonta(typeof b === 'string' ? atores.get(b) : b, s, o),
    /* gruda um objeto no corpo: K.cola(K.coisa(...), 'lia:testa'). Lugares: testa, peito, costas, cabeca (em cima). Anda junto com a pessoa */
    cola(o, onde, { p = [0, 0, 0], r = [0, 0, 0], e = 1 } = {}) { const [id, n = 'peito'] = onde.split(':'), b = vistos.find(b => b.id === id); if (!b) throw Error(`cola: ponha "${id}" em cena antes`); const [, ta, td] = b.C.tronco, [, ch, cd] = b.C.cab, Q = { testa: [b.cabeca, [0, ch * 0.8, cd / 2 + 0.1], 0], cabeca: [b.cabeca, [0, ch + 0.06, 0], 0], peito: [b.tronco, [0, ta * 0.56, td / 2 + (/macacao|avental|colete|casaco|terno/.test(fichas[id].roupa?.tipo) ? 0.1 : 0.035)], 0], costas: [b.tronco, [0, ta * 0.56, -td / 2 - 0.035], Math.PI] }[n]; if (!Q) throw Error(`cola: "${n}" não existe. Há: ${COLAS.join(', ')}`); Q[0].add(o); o.position.set(...Q[1].map((v, i) => v + p[i])); o.rotation.set(r[0], r[1] + Q[2], r[2], 'YXZ'); o.scale.setScalar(Math.max(e, 1e-4)); o.updateMatrixWorld(true); return o; },
    /* feixe de luz: farol, holofote, lanterna. De um ponto até outro, abrindo */
    feixe(id, de, ate, { abre = 1.2, cor = '#ffe9a8', g = 0.35 } = {}) { const a = v3(de), b = v3(ate), d = a.distanceTo(b), f = usa('fx-' + id, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 1, 1, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { cor: { value: new THREE.Color() }, g: { value: 0 } }, vertexShader: 'varying float y; varying vec3 n; varying vec3 o; void main(){ y = uv.y; vec4 q = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; o = -q.xyz; gl_Position = projectionMatrix * q; }', fragmentShader: 'varying float y; varying vec3 n; varying vec3 o; uniform vec3 cor; uniform float g; void main(){ float b = abs(dot(normalize(n), normalize(o))); gl_FragColor = vec4(cor, g * y * y * smoothstep(0., .7, b)); }' })); m.userData.semSombra = true; m.castShadow = false; return { m }; }); f.m.material.uniforms.cor.value.set(cor); f.m.material.uniforms.g.value = g; f.m.position.copy(a).lerp(b, 0.5); f.m.quaternion.setFromUnitVectors(V(0, 1, 0), a.clone().sub(b).normalize()); f.m.scale.set(abre, d, abre); f.m.updateMatrixWorld(true); return f.m; },
    /* corda, coleira, fio: liga dois pontos */
    corda(id, de, ate, { raio = 0.018, mat = 'tecido', cor = '#5a3620' } = {}) { const a = v3(de), b = v3(ate), o = K.coisa('corda-' + id, L => { L.por(cilindro(raio, raio, 1, 8), mat, cor, [0, 0, 0]); }); o.position.copy(a).lerp(b, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); o.scale.set(1, a.distanceTo(b), 1); o.updateMatrixWorld(true); return o; },
    /* 'lia' · 'lia:maoD' · 'lia:peito' */
    ponto(s) { const [id, n = 'rosto'] = String(s).split(':'), b = vistos.find(b => b.id === id); if (!b) throw Error(`ponto "${s}": ponha "${id}" em cena antes`); return b.ponto(n); },
    /* gente de fundo, assada numa malha só por pessoa: barata, e cada uma com roupa, cabelo e cara dela */
    multidao(id, { n = 14, evita = [], area = [[-3, -6], [3, -2]], semente = 1, olha = [0, 1, 0], pula = 0, cara = 'neutro', poses = ['parado', 'bracos-cruzados', 'aponta', 'cintura', 'pensa'], e = 1 } = {}) {
      const X = usa(`mult-${id}-${cara}-${poses.join()}`, () => { const g = new THREE.Group(), R = sorteio(semente), rs = []; g.userData.tipo = 'cenario'; for (let i = 0; i < n; i++) { const b = criarBoneco(M, figurante(semente * 100 + i), { fundo: true }); b.grupo.visible = true; b.pose(pose(R.um(poses), i * 1.3)); b.cara(Array.isArray(cara) ? cara[i % cara.length] : cara, {}); b.grupo.updateMatrixWorld(true); const q = assa(b.grupo); q.userData.p = [mix(area[0][0], area[1][0], limita((i + 0.5) / n + R.entre(-0.03, 0.03))), 0, R.entre(area[0][1], area[1][1])]; q.userData.r = R(); rs.push(q); g.add(q); } g.userData.L = rs; return g; });
      if (!X.userData.livre) depois.push(() => { if (!X.userData.livre) { X.userData.livre = true; espalha(X, area, semente, e, evita); poe(); } });
      const poe = () => {
      for (const q of X.userData.L) { const o = v3(olha), r = q.userData.r, pu = pula ? Math.abs(Math.sin(c.t * (6 + r * 3) + r * 6)) * pula : 0; q.position.set(q.userData.p[0], pu, q.userData.p[2]); q.rotation.set(0, Math.atan2(o.x - q.position.x, o.z - q.position.z) + Math.sin(c.t * 1.3 + r * 9) * 0.06, Math.sin(c.t * 2 + r * 7) * 0.018); q.scale.setScalar(e * (0.92 + r * 0.14)); q.visible = !q.userData.sobra; } }; poe(); return X;
    },
    /* A CÂMERA. alvo: 'id', lista de ids, ponto ou 'id:maoD'. plano: detalhe, close, medio, aberto, geral. Ela acha a distância.
       gira: graus em volta do alvo (0 = de frente para +z; use "frente: 'id'" para contar a partir do rosto dele) · alto: graus acima do olho (negativo olha de baixo: poder)
       avanca: quanto entra até o fim (0.06 padrão) · anda: metros de lado · treme: 0..1 · lado: -1..1 tira o assunto do meio · folga: multiplica o quadro */
    camera({ alvo, plano = 'medio', gira = 0, frente = null, alto = 4, avanca = 0.07, anda = 0, treme = 0, lado = 0, folga = 1, lente = plano === 'close' || plano === 'detalhe' ? 28 : 33, sobe = 0, curva = suave, giraMais = 0, tomba = 0, tira = true, dentro = null, desfoque = 0 } = {}) {
      if (!(plano in PLANOS)) throw Error(`plano "${plano}" não existe. Há: ${Object.keys(PLANOS).join(', ')}`);
      const ids = (Array.isArray(alvo) && typeof alvo[0] === 'string' ? alvo : typeof alvo === 'string' ? [alvo] : []), gente = ids.filter(s => !s.includes(':')).map(s => { const b = atores.get(s); if (!b || !b.grupo.visible) throw Error(`câmera: "${s}" não está em cena neste plano`); return b; }), u = curva(c.p), entra = 1 + avanca * (0.5 - u); let centro, alt, larg = 0, pontoAlvo = null;
      const gy = ((frente ? (atores.get(frente) || (() => { throw Error(`câmera: frente "${frente}" não está em cena`); })()).grupo.rotation.y / GRAU : 0) + gira + giraMais * (u - 0.5)) * GRAU, dir = V(Math.sin(gy) * Math.cos(alto * GRAU), Math.sin(alto * GRAU), Math.cos(gy) * Math.cos(alto * GRAU)), dx = V(Math.cos(gy), 0, -Math.sin(gy));
      if (gente.length) { const e = Math.max(...gente.map(b => b.grupo.scale.y)), cx = new THREE.Box3(); for (const b of gente) { const topo = b.ponto('topo'), pe = plano === 'aberto' || plano === 'geral' ? b.ponto('pes') : plano === 'medio' ? b.tronco.getWorldPosition(V()).add(V(0, 0.02, 0)) : b.cabeca.getWorldPosition(V()).add(V(0, -0.1 * e, 0)); for (const q of [topo, pe]) for (const l of [-1, 1]) cx.expandByPoint(q.clone().addScaledVector(dx, l * (plano === 'close' ? 0.36 : 0.44) * b.grupo.scale.y)); } centro = cx.getCenter(V()); const cantos = [cx.min, cx.max].flatMap(a => [cx.min, cx.max].map(b => V(a.x, 0, b.z).dot(dx))); larg = Math.max(...cantos) - Math.min(...cantos); alt = cx.max.y - cx.min.y; }
      else { centro = v3(alvo); pontoAlvo = centro.toArray(); alt = plano === 'detalhe' ? 0.34 : { close: 0.6, medio: 1.2, aberto: 2.2, geral: 5 }[plano]; larg = 0; }
      const parteDoQuadro = { detalhe: 0.5, close: 0.44, medio: 0.56, aberto: 0.62, geral: 0.36 }[plano], altura = Math.max(alt / parteDoQuadro, (larg / (gente.length > 1 ? 0.84 : 0.94)) * (H / W)) * folga * entra, dist = altura / 2 / Math.tan((lente * GRAU) / 2), m = palco.mao(c.t, 0.0035 * altura * (1 + treme * 2), 1, P.i * 3.1), tr = treme * altura * 0.02;
      // onde o assunto pousa no quadro: pés perto de 79% no aberto, topo da cabeça perto de 14% no médio. Chão vazio embaixo é o erro mais comum
      if (gente.length) { const base = centro.y - alt / 2, topo = centro.y + alt / 2; centro.y = plano === 'aberto' ? Math.max(base + 0.29 * altura, topo - 0.42 * altura) : plano === 'medio' ? topo - 0.36 * altura : plano === 'geral' ? base + 0.22 * altura : centro.y - 0.055 * altura; } else centro.y -= altura * 0.03; centro.y += sobe; centro.addScaledVector(dx, -lado * altura * 0.14 + anda * (u - 0.5)); /* cômodo fechado: a câmera anda até a parede, no máximo, e abre a lente para o quadro continuar o mesmo */
      const caixa = dentro === false ? null : dentro || lugaresFeitos.get(K.ondeCh)?.userData.dentro; let dist2 = dist;
      if (caixa) { const [a, b] = caixa.map(q => (Array.isArray(q) ? q : q.toArray())), C0 = centro.toArray(), D0 = dir.toArray(); for (let i = 0; i < 3; i++) { if (C0[i] < a[i] || C0[i] > b[i]) throw Error(`câmera: o alvo está fora do cômodo (${'xyz'[i]} = ${C0[i].toFixed(2)}, e o cômodo vai de ${a[i]} a ${b[i]}). Traga o alvo para dentro, ou use dentro: false`); if (Math.abs(D0[i]) > 1e-4) dist2 = Math.min(dist2, ((D0[i] > 0 ? b[i] : a[i]) - C0[i]) / D0[i]); } dist2 = Math.max(0.35, dist2 - 0.04); if (dist2 >= dist) dist2 = dist; }
      const abriu = dist2 < dist ? Math.min(74, (2 * Math.atan(altura / 2 / dist2)) / GRAU) : lente;
      cam.fov = abriu; cam.position.copy(centro).addScaledVector(dir, dist2).add(V(m.x + Math.sin(c.t * 71) * tr, m.y + Math.sin(c.t * 83 + 1) * tr, m.z)); cam.position.y = Math.max(0.12, cam.position.y); cam.up.set(Math.sin((tomba * GRAU)), Math.cos(tomba * GRAU), 0); cam.lookAt(centro); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      S.sombra(centro, limita(dist * 1.15, 3.2, 26)); if (desfoque && !rbx) throw Error('K.camera: "desfoque" é do estilo Roblox'); S.desfoca?.(desfoque * 0.02 * altura); foco = { ids: gente.map(b => b.id), plano, gira: +(gy / GRAU).toFixed(1), alto, altura, alvo: typeof alvo === 'string' ? alvo : ids.join('+') || 'ponto', centro: centro.toArray(), ponto: pontoAlvo, alt, tira, ...(dist2 < dist ? { lente: +abriu.toFixed(1), aperto: +(dist2 / dist).toFixed(2) } : {}) }; return K;
    },
    /* ONDA DE COR: o mundo muda de cor a partir de um ponto. Exemplo inteiro em referencias/tecnicas/blocos.md */
    onda({ de = [0, 1, 0], s = Infinity, vel = 9, raio = s === Infinity ? Infinity : Math.max(0, s) * vel, cor = null, gira = 0, satura = 1, forca = 0.85, exceto = [], borda = 0.7, brilho = 0.5, aro = null } = {}) {
      if (!cor && !gira && satura === 1) throw Error('K.onda: diga cor ("#3b7dff"), gira (graus) ou satura (0 = cinza)'); if (!(raio > 0)) return K; const o = { de: v3(de), raio, cor, gira, satura, forca, borda, brilho, aro };
      // as exceções são resolvidas depois que o plano inteiro está montado: a ordem das linhas não importa
      depois.push(() => { o.exceto = [].concat(exceto).map(x => { if (x && (x.isObject3D || x.grupo || x.m)) return x.grupo || x.m || x; const b = vistos.find(b => b.id === x); if (b) return b.grupo; const c = coisas.get(`${P.id}|coisa-${x}`); if (c) return c.__g; throw Error(`K.onda: "${x}" não está em cena neste plano. Em "exceto" use o nome de um ator, a chave de uma K.coisa ou o objeto`); }); S.onda.poe(o); }); return K;
    },
    /* clarão de impacto: 0..1. fade: escurece */
    clarao(u) { c.grade.claro = limita(u); }, grade(o) { if (rbx && Object.keys(o).some(k => k !== 'claro')) throw Error('a luz e o acabamento do estilo Roblox são fixos: K.grade só aceita { claro }. Mude a hora do lugar ou acenda uma K.lampada'); Object.assign(c.grade, o); },
  };
  const figurante = s => { const R = sorteio(s), um = R.um; return { pele: um(['#e6b088', '#d69a70', '#b97a50', '#8a5636', '#6a4029', '#edbd98']), corpo: um(['normal', 'normal', 'magro', 'baixo', 'alto', 'largo', 'idoso', 'crianca']), cabelo: { tipo: um(['curto', 'cacheado', 'longo', 'rabo', 'coque', 'topete', 'black', 'tigela', 'calvo', 'espetado']), cor: um(['#2a1a12', '#5b3620', '#8a5a2c', '#c98f3e', '#8d8a86', '#a03f24']) }, roupa: { tipo: um(['camiseta', 'listrada', 'camisa', 'casaco', 'vestido', 'sueter', 'colete']), cor: um(['#c9483d', '#3d78b8', '#e0a63a', '#4c9566', '#8d5ba5', '#e07f9b', '#4aa3a5', '#efe6d4']) }, calca: { cor: um(['#31466b', '#4b3a30', '#6b6f78', '#2c4d45']) }, chapeu: R() < 0.3 ? { tipo: um(['bone', 'palha', 'gorro', 'boina']), cor: um(['#c9483d', '#3d78b8', '#e6cf96', '#4c9566']) } : undefined, oculos: R() < 0.2 || undefined, barba: R() < 0.14 ? 'cheia' : undefined, semente: s }; };
  function assa(g) { const o = new THREE.Group(), por = new Map(); g.updateMatrixWorld(true); g.traverse(m => { if (!m.isMesh) return; const k = m.material; if (!por.has(k)) por.set(k, []); const x = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); x.applyMatrix4(m.matrixWorld); por.get(k).push(x); }); for (const [mat, L] of por) { const m = new THREE.Mesh(L.length > 1 ? junta(L) : L[0], mat); m.castShadow = !mat.userData.semSombra; m.receiveShadow = true; o.add(m); } return o; }
  /* monta o quadro do instante t, sem fotografar. É o mesmo caminho para a foto, para a medida e para o lugar da legenda */
  function monta(t, l) {
    const tl = t - l.a; c = { t, tl, p: limita(tl / l.dura), dura: l.dura, fala: l.fala, grade: {}, u: (a, b) => entre(tl, a, b) }; P = l; foco = null; vistos.length = depois.length = 0; S.onda.limpa();
    for (const b of atores.values()) b.grupo.visible = false; for (const o of coisas.values()) o.__g.visible = false; for (const x of lugaresFeitos.values()) x.visible = false; K.onde = K.ondeCh = null;
    const f = def.planos[l.id]; if (!f) { K.lugar(Object.keys(def.lugares || LUGARES)[0]); cam.position.set(0, 1.4, 7); cam.lookAt(0, 1.2, 0); return; }
    f(K, c); if (!K.onde) throw Error(`plano ${l.id}: diga o lugar com K.lugar(nome, hora)`); if (!foco) throw Error(`plano ${l.id}: falta K.camera({ alvo, plano })`);
    for (const f of depois) f();
    if (rbx) for (const b of vistos) { const m = b.mexeram(); if (m) throw Error(`plano ${l.id}: a cena mudou ${m} de "${b.id}". No estilo Roblox, corpo, rosto, mão e roupa impressa são fixos: mude a ficha (cabelo, cores, estampa, chapéu), a pose ou o lugar`); }
  }
  const caixaNaTela = pts => { const q = [1e9, 1e9, -1e9, -1e9]; for (const p of pts) { const v = p.project(cam); if (v.z > 1) return null; const x = ((v.x + 1) / 2) * W, y = ((1 - v.y) / 2) * H; q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x); q[3] = Math.max(q[3], y); } return q; };
  /* pele quase preta é de monstro: não se cobra rosto claro dele */
  const escuroDemais = h => { const c = new THREE.Color(h).convertLinearToSRGB(); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b < 0.14; };
  /* rostos e textos visíveis: caixas na tela, antes de cortar na borda */
  function zonas() {
    const o = [];
    for (const b of vistos) { const [cw, ch, cd] = b.C.cab, e = V(0, 0, 1).transformDirection(b.cabeca.matrixWorld), p = b.ponto('rosto'), v = cam.position.clone().sub(p).normalize(); if (e.dot(v) < 0.15) { if (foco?.ids.includes(b.id)) o.push({ id: b.id, tipo: 'costas' }); continue; } const k = []; for (const x of [-1, 1]) for (const y of [0.05, 0.92]) k.push(b.cabeca.localToWorld(V((x * cw) / 2, y * ch, cd / 2))); const q = caixaNaTela(k); if (q) o.push({ id: b.id, tipo: 'rosto', q, emo: b.emo, foco: !!foco?.ids.includes(b.id), ...(b.vulto || escuroDemais(b.ficha.pele) ? { vulto: true } : { pupilas: b.pupilas3 ? b.pupilas3().map(([p, k]) => { const v = p.project(cam); return v.z < 1 ? [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H, k * (q[2] - q[0])] : null; }).filter(Boolean) : b.rosto.pupilas().map(p => { const v = b.face.localToWorld(V(p[0] * b.face.geometry.parameters.width / 2, -p[1] * b.face.geometry.parameters.width / 2, 0.002)).project(cam); return v.z < 1 ? [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H, (p[2] * (q[2] - q[0])) / 2] : null; }).filter(Boolean) }) }); }
    cena.traverseVisible(m => { if (!m.isMesh || m.userData.tipo !== 'texto' || !m.userData.texto) return; const n = V(0, 0, 1).transformDirection(m.matrixWorld), p = m.getWorldPosition(V()); if (n.dot(cam.position.clone().sub(p)) < 0) return; const { width: w, height: h } = m.geometry.parameters, q = caixaNaTela([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => m.localToWorld(V((x * w) / 2, (y * h) / 2, 0)))); if (q && q[2] > 0 && q[0] < W && q[3] > 0 && q[1] < H && q[3] - q[1] > 26) o.push({ id: m.userData.texto, tipo: 'texto', q }); });
    return o;
  }
  /* a legenda fica embaixo, e sai dali se houver rosto ou texto. Uma altura por plano: ela não pula no meio da frase */
  const ALTURAS = [1400, 1330, 1250, 1460, 1160, 400, 330, 500].filter(y => y >= alto0 && y <= alto1), alturaLeg = new Map();
  function legendaDe(l) { if (alturaLeg.has(l.id)) return alturaLeg.get(l.id); { const antes = [c, P, foco]; descobre(l); [c, P, foco] = antes; } if (def.legendaY?.[l.id]) { alturaLeg.set(l.id, def.legendaY[l.id]); return def.legendaY[l.id]; } const guarda = [c, P, foco]; const Z = [0.06, 0.35, 0.65, 0.94].flatMap(u => { monta(l.a + l.dura * u, l); cena.updateMatrixWorld(); return zonas().filter(z => z.q); }); let melhor = ALTURAS[0], m = Infinity; for (const y of ALTURAS) { let s = 0; for (const { q } of Z) s += Math.max(0, Math.min(q[3], y + MEIA) - Math.max(q[1], y - MEIA)) * Math.max(0, Math.min(q[2], 960) - Math.max(q[0], 120)); if (s < m - 1) { m = s; melhor = y; } if (!s) break; } [c, P, foco] = guarda; alturaLeg.set(l.id, melhor); return melhor; }
  function descobre(l) { const tira = new Set(); for (let vez = 0; vez < 3; vez++) { let mais = 0; for (const u of [0.06, 0.5, 0.94]) { monta(l.a + l.dura * u, l); cena.updateMatrixWorld(); if (def.lugares?.[K.onde] || !foco || !foco.tira) return; for (const f of noCaminho()) if (f.doLugar && f.peca !== undefined && SAEM.test(f.tipo) && !tira.has(f.peca)) { tira.add(f.peca); mais++; } } if (!mais) break; ocultas.set(l.id, tira); } }
  const achaPlano = t => { let i = L.findIndex(l => t < l.b); if (i < 0) i = L.length - 1; return { ...L[i], i }; };
  const FOTOS = esc < 0.6 ? 5 : (def.fotos || 12);
  /* O borrão de movimento soma 4 instantes. Se a pose troca de uma vez entre eles, a soma vira duas cabeças fantasmas: aí o quadro é de um instante só */
  const jeito = (x, l) => { monta(limita(x, l.a, l.b - 1e-4), l); cena.updateMatrixWorld(); return new Map(vistos.map(b => [b.id, { q: b.cabeca.getWorldQuaternion(new THREE.Quaternion()), p: ['rosto', 'maoE', 'maoD'].map(n => b.ponto(n).clone()), boca: b.boca }])); };
  /* boca que troca de desenho (risco fechado, boca aberta) no meio do borrão sairia meio transparente. Só com voz: as histórias sem voz seguem iguais */
  const comVoz = palco.dados.modo === 'narrado', trocaBoca = (a, b) => (a[0] < 0.05) !== (b[0] < 0.05) || Math.abs(a[0] - b[0]) > 0.15 || Math.abs(a[1] - b[1]) > 0.2;
  const salto = (t, l) => { const a = jeito(t - 0.0056, l), b = jeito(t + 0.0056, l); if (a.size !== b.size) return true; for (const [id, x] of a) { const y = b.get(id); if (!y || x.q.angleTo(y.q) > 0.2 || x.p.some((p, i) => p.distanceTo(y.p[i]) > 0.25)) return true; if (comVoz && trocaBoca(x.boca, y.boca)) return true; } return false; };
  palco.saltoBlocos = t => salto(t, achaPlano(t));
  const quadro = async raiz => {
    tela = palco.tela(raiz, { w: Math.round(W * esc), h: Math.round(H * esc), opaca: true }); tela.canvas.style.cssText = 'position:absolute;inset:0;width:1080px;height:1920px';
    return async ({ t, capa }) => {
      const l = achaPlano(t); legendaDe(l); 
      await S.fotografar(tela, { t, fotos: FOTOS, tempos: capa || salto(t, l) ? 1 : 4, monta: x => { monta(limita(x, l.a, l.b - 1e-4), l); cena.updateMatrixWorld(); }, lerGrade: () => c.grade });
      monta(t, l); cena.updateMatrixWorld(); textos = [];
      const Z = zonas(); for (const z of Z) if (z.q) palco.ocupa(z.tipo === 'rosto' ? `rosto de ${z.id}` : `texto "${z.id}"`, z.q, z.tipo === 'rosto' ? 'rosto' : 'objeto');
      palco.anota('blocos', { plano: l.id, n: l.n, dura: l.dura, lugar: K.onde, hora: S.nomeHora, foco, legendaY: alturaLeg.get(l.id), zonas: Z.map(z => ({ id: z.id, tipo: z.tipo, emo: z.emo, foco: z.foco, ...(z.vulto ? { vulto: true } : {}), ...(z.pupilas ? { pupilas: z.pupilas.map(p => p.map(v => +v.toFixed(1))) } : {}), q: z.q && z.q.map(Math.round) })) });
    };
  };
  /* CAPA quando ninguém escolheu: um rosto inteiro dentro do quadro, grande, sem nada na frente, com emoção e antes da virada. Devolve { em, plano } ou null */
  palco.acharCapa = () => {
    const FORTE = { susto: 1, grita: 1, ideia: 0.9, medo: 0.9, maldade: 0.9, feliz: 0.8, raiva: 0.7, desconfia: 0.7, orgulho: 0.7, nojo: 0.7, sorriso: 0.6, choro: 0.6, triste: 0.4, alivio: 0.4, serio: 0.3, neutro: 0 }; let bom = null;
    for (const l of L) for (const u of [0.35, 0.6, 0.85]) {
      const t = l.a + l.dura * u; if (t > D * 0.72 && bom) break; monta(t, { ...l, i: L.indexOf(l) }); cena.updateMatrixWorld();
      const { rostos } = visao(), gente = rostos.filter(r => !r.costas && !(r.corte >= 1)), Z = new Map(zonas().filter(z => z.tipo === 'rosto').map(z => [z.id, z.q])), dentro = r => { const q = Z.get(r.id); return q && q[0] > 50 && q[2] < W - 50 && q[1] > 170 && q[3] < H - 200; };
      const foco1 = gente.filter(r => r.foco), R = foco1.length ? foco1 : gente; if (!R.length || R.some(r => r.corte > 0 || r.tapado > 0.05 || !dentro(r) || (r.mao && Math.max(r.mao.olhos, r.mao.boca) > 0.05))) continue;
      const alto = Math.max(...R.map(r => r.alto)), nota = Math.max(...R.map(r => FORTE[vistos.find(b => b.id === r.id)?.emo] ?? 0.3)) + Math.min(1, alto / 420) * 0.9 - Math.max(0, alto - 900) / 500 + (R.length > 1 ? 0.25 : 0) - gente.filter(r => !R.includes(r) && r.corte > 0).length * 0.4;
      if (!bom || nota > bom.nota + 1e-6) bom = { em: +t.toFixed(3), plano: l.id, nota };
    }
    return bom;
  };
  /* medida pesada, só quando a vigia pede */
  palco.medirBlocos = () => ({ ...S.medir(), visao: visao() });
  /* o que a câmera vê de cada rosto e de cada palavra: quanto está tapado, por quem, e quanto saiu pela borda */
  const raio = new THREE.Raycaster();
  function visao() {
    const M3 = []; cena.traverseVisible(m => { if (m.isMesh && !m.isInstancedMesh && m.userData.tipo !== 'texto' && !m.material.userData?.semSombra && !m.material.transparent) M3.push(m); });
    const dono = m => { for (let x = m; x; x = x.parent) { const b = vistos.find(b => b.grupo === x); if (b) return `corpo de ${b.id}`; if (x.name) return x.name.replace(/^(coisa|quebra)-/, ''); } return 'cenário'; };
    const tapado = (pts, folga, menos) => { const quem = {}; let n = 0; for (const p of pts) { const d = p.clone().sub(cam.position), l = d.length(); raio.set(cam.position, d.normalize()); raio.near = 0.02; raio.far = l - folga; const h = raio.intersectObjects(M3, false).find(h => !menos.includes(h.object)); if (h) { n++; const k = dono(h.object); quem[k] = (quem[k] || 0) + 1; } } return { tapado: n / pts.length, por: Object.entries(quem).sort((a, b) => b[1] - a[1])[0]?.[0] }; };
    const corte = q => { const a = (q[2] - q[0]) * (q[3] - q[1]), d = Math.max(0, Math.min(q[2], W) - Math.max(q[0], 0)) * Math.max(0, Math.min(q[3], H) - Math.max(q[1], 0)); return 1 - d / Math.max(1, a); };
    const rostos = vistos.filter(b => !b.vulto).map(b => { const [cw, ch, cd] = b.C.cab, e = V(0, 0, 1).transformDirection(b.cabeca.matrixWorld), v = cam.position.clone().sub(b.ponto('rosto')).normalize(), foco1 = !!foco?.ids.includes(b.id), at = (x, y) => b.cabeca.localToWorld(V(x * cw, y * ch, cd / 2 + 0.012)), q = caixaNaTela([[-0.5, 0.05], [0.5, 0.05], [0.5, 0.92], [-0.5, 0.92]].map(a => at(...a))); if (!q) return null; if (e.dot(v) < 0.22) return { id: b.id, foco: foco1, costas: true, alto: q[3] - q[1], corte: corte(q) }; return { id: b.id, foco: foco1, alto: q[3] - q[1], corte: corte(q), ...tapado([[-0.2, 0.55], [0.2, 0.55], [-0.27, 0.5], [0.27, 0.5], [-0.14, 0.24], [0, 0.22], [0.14, 0.24], [0, 0.45]].map(a => at(...a)), 0.03, []) }; }).filter(Boolean);
    const textos3 = []; cena.traverseVisible(m => { if (!m.isMesh || m.userData.tipo !== 'texto' || !m.userData.texto || m.material.opacity < 0.5) return; const n = V(0, 0, 1).transformDirection(m.matrixWorld), p = m.getWorldPosition(V()); if (n.dot(cam.position.clone().sub(p)) < 0) return; const { width: w, height: h } = m.geometry.parameters, at = (x, y) => m.localToWorld(V(x * w, y * h, 0.01)), q = caixaNaTela([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(a => at(...a))); if (!q || q[3] - q[1] < 26 || corte(q) > 0.97) return; textos3.push({ id: m.userData.texto, corte: corte(q), ...tapado([-0.36, -0.18, 0, 0.18, 0.36].flatMap(x => [-0.12, 0.12].map(y => at(x, y))), 0.03, []) }); });
    const perto = foco && ['close', 'medio', 'aberto'].includes(foco.plano) ? vistos.filter(b => foco.ids.includes(b.id)) : [];
    for (const b of perto) { const r = rostos.find(r => r.id === b.id); if (r && !r.costas) r.mao = S.olho.rosto(b); }
    return { rostos, textos: textos3, frente: noCaminho().map(({ nome, quanto, onde }) => ({ nome, quanto, onde })), atravessa: S.olho.atravessa(vistos, dono), tirou: [...(ocultas.get(P.id) || [])].map(k => { let nome = 'peça'; for (const g of lugaresFeitos.values()) if (g.visible) for (const m of g.children) for (const r of m.userData.reg || []) if (r.peca === k) nome = r.nome; return nome; }) };
  }
  palco.medirBonecos = () => (medir ? [...atores.values()].map(b => ({ id: b.id, ...medir(b) })) : []);
  palco.furosDoChapeu = f => furos(M, f);
  palco.textosDaTela = () => textos;
  const leg = def.legenda === false ? false : { porVez: 3, css: `font:800 ${def.legendaTam || 92}px/1.1 Archivo`, ...def.legenda, y: t => alturaLeg.get(achaPlano(t).id) || 1400, quadro(fora, q, t) {
    // desenhada no próprio quadro: texto em HTML às vezes pisca por um quadro
    fora.style.display = 'none'; const la = achaPlano(t); if (q.start < la.a - 0.15 && q.end < la.a + 0.2) return; // frase do plano anterior não sobra em cima do corte
    const y = alturaLeg.get(la.id) || 1400, s = q.lines[0], tam = def.legendaTam || 92, g = tela, u = limita((t - q.start) / 0.09), e = 0.9 + 0.1 * chega(u); g.save(); g.setTransform(esc, 0, 0, esc, 0, 0); g.translate(W / 2, y); g.scale(e, e); g.font = `800 ${tam}px Archivo`; const larg = g.measureText(s).width, k = Math.min(1, 900 / larg); g.scale(k, k); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 17; g.strokeStyle = '#0c0d10'; g.strokeText(s, 0, 4); g.fillStyle = '#fff'; g.fillText(s, 0, 0); g.restore(); textos.push({ x0: W / 2 - (larg * k) / 2, x1: W / 2 + (larg * k) / 2, y0: y - tam * k * 0.42, y1: y + tam * k * 0.42, texto: s, px: tam * k, tipo: 'legenda' }); } };
  /* capa em 'p23:80%': vira segundo. Nos quadros de estilo esse plano ainda não existe, e a capa fica para depois */
  const capaDe = () => { const m = String(def.capa?.em ?? '').match(/^([a-z][\w-]*)(?::([\d.]+)%)?$/i), l = m && L.find(l => l.id === m[1]); if (!m) return def.capa; if (l) return { ...def.capa, em: l.a + (l.b - l.a) * (m[2] === undefined ? 0.5 : m[2] / 100) }; if (estudo) return undefined; throw Error(`capa: o plano "${m[1]}" não existe`); };
  return { cauda, legenda: leg, trilha: def.trilha ?? (palco.dados.trilha ? a => tocar(a, palco, L, palco.dados.trilha, [...String(palco.dados.projeto?.nome || 'x')].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) >>> 0) : undefined), fotosPorQuadro: FOTOS, fontesPlano: Object.fromEntries(Object.entries(def.planos).map(([k, f]) => [k, String(f)])), efeitos: def.efeitos, capa: capaDe(), tempo: narrado ? undefined : { duracao: D, partes: { video: 1 } }, falas: def.falas, fundo: quadro, blocos: true, planosBlocos: L, semDesenho: falta, cenas: L.map(l => ({ id: l.id, de: l.a, cena: async () => () => {} })) };
}
function junta(L) { const n = L.reduce((s, g) => s + g.attributes.position.count, 0), o = new THREE.BufferGeometry(); for (const [k, t] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = new Float32Array(n * t); let i = 0; for (const g of L) { const q = g.attributes[k]; if (q) a.set(q.array, i); else a.fill(1, i, i + g.attributes.position.count * t); i += g.attributes.position.count * t; } o.setAttribute(k, new THREE.BufferAttribute(a, t)); } return o; }
