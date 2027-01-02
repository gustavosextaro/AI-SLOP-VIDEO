/* BLOCOS, o olho: mede a distância de cada ponto do quadro para responder três perguntas que foto pequena esconde.
   1. Há coisa grande entre a câmera e o assunto?   2. Mão ou objeto tapa os olhos ou a boca?   3. Peça atravessa o corpo de alguém?
   O que ele NÃO vê está em NAO_VE: a conferência repete essa lista para quem olha os closes. */
import { THREE, V } from './base.js';
export const NAO_VE = 'dedo ou manga que entra na roupa, saia contra o próprio corpo, braço dentro de objeto, cabelo e chapéu contra objeto, objeto contra objeto, e gente de fundo';
/* o que nunca é mobília: no meio do caminho, só atrapalha */
const ALTAS = /^(poste|arvore|pinheiro|casa|torre|parede|viga|morro|montanha|barco|arbusto|nuvem|bandeirinhas|lampiao)$/;
/* nos lugares prontos, estas saem sozinhas da frente da câmera durante o plano */
export const SAEM = /^(poste|arvore|pinheiro|arbusto|casa|lampiao|bandeirinhas)$/;
const NOME = { arvore: 'árvore', lampiao: 'lampião', relogio: 'relógio', luminaria: 'luminária' };
const LW = 108, LH = 192;
export function criarOlho(r, cena, cam) {
  const alvo = new THREE.WebGLRenderTarget(LW, LH, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), b = new Float32Array(LW * LH * 4);
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec3 q;void main(){vec4 p=modelViewMatrix*vec4(position,1.);q=p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 q;void main(){gl_FragColor=vec4(length(q),0.,0.,1.);}' });
  /* distância do que passa no filtro, em metros, de baixo para cima; Infinity onde não há nada */
  function distancias(passa) {
    const fora = []; cena.traverseVisible(m => { if (m.isMesh && (m.isInstancedMesh || m.material.transparent || m.userData.tipo === 'ceu' || m.userData.tipo === 'texto' || !passa(m))) fora.push(m); }); for (const m of fora) m.layers.disable(0);
    const ceuPintado = cena.background; cena.background = null; const som = r.shadowMap.enabled, neb = cena.fog; r.shadowMap.enabled = false; cena.fog = null; cena.overrideMaterial = mat; r.setRenderTarget(alvo); r.setClearColor(0, 0); r.clear(); r.render(cena, cam); cena.background = ceuPintado; r.readRenderTargetPixels(alvo, 0, 0, LW, LH, b); r.setRenderTarget(null); cena.overrideMaterial = null; cena.fog = neb; r.shadowMap.enabled = som; for (const m of fora) m.layers.enable(0);
    const o = new Float32Array(LW * LH); for (let i = 0; i < o.length; i++) o[i] = b[i * 4 + 3] > 0.5 ? b[i * 4] : Infinity; return o;
  }
  const px = p => { const v = p.clone().project(cam); return [((v.x + 1) / 2) * LW, ((v.y + 1) / 2) * LH, v.z]; }, ponto = (x, y, d) => V(((x + 0.5) / LW) * 2 - 1, ((y + 0.5) / LH) * 2 - 1, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(d).add(cam.position);
  const chao = m => (m.material.userData?.tipo || m.userData.tipo) === 'chao', q = V(), inv = new THREE.Matrix4();
  /* de quem é este ponto do espaço: a menor peça que o contém */
  function dono(p, malhas) {
    let bom = null, vol = Infinity;
    for (const m of malhas) { inv.copy(m.matrixWorld).invert(); q.copy(p).applyMatrix4(inv); for (const g of m.userData.reg || []) { const c = g.box; if (q.x < c[0] - 0.05 || q.y < c[1] - 0.05 || q.z < c[2] - 0.05 || q.x > c[3] + 0.05 || q.y > c[4] + 0.05 || q.z > c[5] + 0.05) continue; const v = (c[3] - c[0] + 0.01) * (c[4] - c[1] + 0.01) * (c[5] - c[2] + 0.01); if (v < vol) { vol = v; bom = { m, g }; } } }
    if (!bom) return null; let raiz = bom.m, coisa = null; for (let x = bom.m; x; x = x.parent) { if (x.name && !coisa) coisa = x.name.replace(/^(coisa|quebra)-/, ''); if (x.parent === cena) raiz = x; }
    return { raiz, peca: bom.g.peca, tipo: bom.g.nome, doLugar: !!raiz.userData.nome, nome: NOME[bom.g.nome] || bom.g.nome || (raiz.userData.nome ? `uma parte de ${bom.m.material.name || 'cenário'} do lugar "${raiz.userData.nome}"` : `"${coisa || 'objeto'}"`) };
  }
  /* 1. gente: bonecos em foco. ponto + alto: câmera apontada para um lugar. Devolve [{ nome, quanto, peca, raiz, doLugar }] */
  function frente({ gente, ponto: P, alto = 1, plano }) {
    const dentro = (m, L) => { for (let x = m; x; x = x.parent) if (L.includes(x)) return true; return false; }, grupos = gente.map(b => b.grupo), ehGente = m => { for (let x = m; x; x = x.parent) if (x.userData.tipo === 'gente') return true; return false; };
    const malhas = []; cena.traverseVisible(m => { if (m.isMesh && m.userData.reg && !chao(m) && !ehGente(m)) malhas.push(m); });
    const C = distancias(m => !chao(m) && !ehGente(m)), N = LW * LH, conta = new Map(), soma = (i, k) => { const d = dono(ponto(i % LW, Math.floor(i / LW), C[i]), malhas), c = d ? d.raiz.id + '|' + (d.peca ?? d.nome) : 'x', o = conta.get(c) || { ...(d || { nome: 'um objeto', tipo: null, doLugar: true }), corpo: 0, faixa: 0, perto: 0, alvo: 0 }; o[k]++; conta.set(c, o); };
    let S = 0, B = 0, T = 0, minimo = Infinity;
    if (grupos.length) {
      const G = distancias(m => dentro(m, grupos)); let x0 = LW, x1 = -1, y0 = LH, y1 = -1; for (let i = 0; i < N; i++) if (G[i] < Infinity) { const x = i % LW, y = Math.floor(i / LW); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); minimo = Math.min(minimo, G[i]); }
      const cintura = plano === 'aberto' || plano === 'geral' ? y0 + (y1 - y0) * 0.38 : y0; // mesa até a cintura é mobília; daí para cima tapa a pessoa
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * LW + x; B++; if (C[i] < minimo - 0.1) soma(i, 'faixa'); if (y < cintura || G[i] === Infinity) continue; S++; if (C[i] < G[i] - 0.06) soma(i, 'corpo'); }
    } else if (P) {
      const d = P.distanceTo(cam.position), [cx, cy, z] = px(P), up = px(P.clone().add(V(0, 1, 0).applyQuaternion(cam.quaternion).multiplyScalar(alto * 0.28))), R = Math.max(5, Math.hypot(up[0] - cx, up[1] - cy)); minimo = d - alto * 0.6;
      if (z < 1) for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(LH, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(LW, cx + R); x++) { if (Math.hypot(x - cx, y - cy) > R) continue; T++; if (C[y * LW + x] < minimo) soma(y * LW + x, 'alvo'); }
    }
    if (minimo < Infinity) for (let i = 0; i < N; i++) if (C[i] < minimo * 0.5) soma(i, 'perto');
    const filmado = P && !grupos.length ? dono(P, malhas) : null, o = []; // a câmera aponta para dentro de um objeto de cena? Ele é o assunto, não o obstáculo
    for (const d of conta.values()) {
      if (filmado && !filmado.doLugar && d.raiz === filmado.raiz) continue;
      const c = d.corpo / Math.max(1, S), f = d.faixa / Math.max(1, B), a = d.alvo / Math.max(1, T), p = d.perto / N, alta = ALTAS.test(d.tipo || ''), solta = !d.tipo && d.doLugar;
      if (c > (alta || solta ? 0.1 : 0.34) || (alta && f > 0.06) || a > (alta ? 0.12 : 0.25) || p > 0.3) o.push({ nome: d.nome, tipo: d.tipo, peca: d.peca, raiz: d.raiz, doLugar: d.doLugar, quanto: +Math.max(c, a, f, p).toFixed(2), onde: a > 0 && a >= c ? 'alvo' : c >= 0.1 || f > 0.06 ? 'corpo' : 'quadro' });
    }
    return o.sort((x, y) => y.quanto - x.quanto);
  }
  /* 2. quanto dos olhos, da boca e do rosto inteiro está atrás de alguma coisa. O próprio cabelo e o próprio chapéu não contam */
  function rosto(b) {
    const [cw, ch, cd] = b.C.cab, at = (x, y) => b.cabeca.localToWorld(V(x * cw, y * ch, cd / 2 + 0.01)), D = distancias(m => { for (let x = m; x; x = x.parent) if (x === b.cabeca) return false; return true; }), n = V(0, 0, 1).transformDirection(b.cabeca.matrixWorld), o = {};
    for (const [k, x0, x1, y0, y1] of [['olhos', -0.34, 0.34, 0.44, 0.64], ['boca', -0.2, 0.2, 0.14, 0.32], ['tudo', -0.44, 0.44, 0.1, 0.72]]) { let t = 0, c = 0; for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const p = at(x0 + ((x1 - x0) * (i + 0.5)) / 9, y0 + ((y1 - y0) * (j + 0.5)) / 7), [x, y] = px(p); if (x < 0 || y < 0 || x >= LW || y >= LH) continue; t++; if (D[Math.floor(y) * LW + Math.floor(x)] < p.distanceTo(cam.position) - 0.035) c++; } o[k] = t ? +(c / t).toFixed(2) : 0; }
    return o;
  }
  /* 3. triângulo por triângulo, na medida de cada parte do corpo, com 5 cm de folga. Devolve [{ id, parte, oque }] */
  const cx = new THREE.Box3(), cx2 = new THREE.Box3(), ta = V(), tb = V(), tc = V(), m4 = new THREE.Matrix4();
  function atravessa(vistos, nome) {
    const o = [], diz = (id, parte, oque) => { if (!o.some(x => x.id === id && x.parte === parte && x.oque === oque)) o.push({ id, parte, oque }); }, malhas = [];
    cena.traverseVisible(m => { if (m.isMesh && !m.isInstancedMesh && !m.material.transparent && !chao(m) && m.userData.reg) malhas.push(m); });
    for (const b of vistos) {
      const [tw, tal, td] = b.C.tronco, [cw, ch, cd] = b.C.cab, pl = b.C.perna, pg = tw * 0.44, partes = [['a cabeça', b.cabeca, [0, ch / 2, 0], [cw, ch, cd]], ['o tronco', b.tronco, [0, tal / 2 + 0.03, 0], [tw, tal - 0.06, td]], ...['E', 'D'].map(n => ['a perna', b.P[n].jo, [0, -pl / 4 + 0.06, 0], [pg, pl / 2 - 0.1, td * 0.9]])];
      for (const [p, no, c, t] of partes) {
        const F = p === 'a perna' ? 0.1 : 0.05; // canela encosta na cadeira, e pode
        cx.min.set(c[0] - t[0] / 2 + F, c[1] - t[1] / 2 + F, c[2] - t[2] / 2 + F); cx.max.set(c[0] + t[0] / 2 - F, c[1] + t[1] / 2 - F, c[2] + t[2] / 2 - F); if (cx.isEmpty()) continue; inv.copy(no.matrixWorld).invert();
        for (const m of malhas) {
          let meu = false; for (let x = m; x; x = x.parent) if (x === b.grupo) meu = true; if (meu) { let pai = m; while (pai && pai !== b.tronco && pai !== b.cabeca && pai !== b.B.E.mao && pai !== b.B.D.mao) pai = pai.parent; if (pai !== b.B.E.mao && pai !== b.B.D.mao) continue; }
          m4.multiplyMatrices(inv, m.matrixWorld); const P = m.geometry.attributes.position; let achou = null;
          for (const g of m.userData.reg) { cx2.min.fromArray(g.box, 0); cx2.max.fromArray(g.box, 3); if (!cx2.applyMatrix4(m4).intersectsBox(cx)) continue; for (let i = g.de; i < g.de + g.n && !achou; i += 3) { const T = { a: ta.fromBufferAttribute(P, i).applyMatrix4(m4), b: tb.fromBufferAttribute(P, i + 1).applyMatrix4(m4), c: tc.fromBufferAttribute(P, i + 2).applyMatrix4(m4) }; if (cx.intersectsTriangle(T)) achou = g; } if (achou) break; }
          if (achou) diz(b.id, p, NOME[achou.nome] || achou.nome || nome(m));
        }
        for (const q of vistos) for (const n of ['E', 'D']) { ta.setFromMatrixPosition(q.B[n].mao.matrixWorld).applyMatrix4(inv); if (p !== 'a perna' && cx.containsPoint(ta)) diz(b.id, p, `mão de ${q.id}`); }
      }
    }
    return o;
  }
  return { frente, rosto, atravessa, distancias };
}
