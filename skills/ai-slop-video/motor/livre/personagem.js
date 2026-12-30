/* Personagem de ficha no motor livre: a mesma ficha dos modelos Personagem 2D e Personagem 3D (referencias/personagem.md).
     const H = await palco.personagem(g, 'personagem.js')   g = palco.tela(raiz): desenho, em pixels
     const H = await palco.personagem(T, 'personagem.js')   T = await palco.tres(raiz): 3D, em metros
   A ficha é o arquivo da pasta do vídeo, o mesmo que personagem.js usa para a folha, ou um objeto escrito na cena.
   No quadro: H.atua(c, [[quando, gesto, cara, muda], ...], onde). É o H.atua que põe o rosto nas zonas que a legenda não cobre:
   no 3D, T.olhar vem antes dele. Quem usar H.desenhar direto chama H.zona() depois.
   No 3D, quem calcula a pose é motor/personagem3d.js; aqui os nós dele viram objetos do Three.js. */
const letra = n => (n < 0 ? 0 : n);

async function abre(arq) {
  const r = await fetch('/projeto/' + arq);
  if (!r.ok) throw Error(`palco.personagem: não achei ${arq} na pasta do vídeo`);
  const m = { exports: {} };
  // a ficha roda dentro da página: não há outros arquivos para puxar
  const semRequire = n => { throw Error(`${arq}: a ficha do motor livre não pode usar require("${n}"). Escreva tudo no próprio arquivo`); };
  new Function('module', 'exports', 'require', await r.text())(m, m.exports, semRequire);
  return m.exports;
}
export async function personagem(palco, onde, ficha) {
  if (typeof ficha === 'string') ficha = await abre(ficha);
  if (!ficha || !Array.isArray(ficha.partes)) throw Error('palco.personagem(onde, ficha): a ficha precisa de partes. Veja referencias/personagem.md');
  const em3d = !!(onde && onde.THREE), tipo = ficha.tipo || (em3d ? '3d' : '2d');
  if ((tipo === '3d') !== em3d) throw Error(`a ficha "${ficha.nome || ''}" é ${tipo}: passe ${tipo === '3d' ? 'o T de palco.tres' : 'a tela de palco.tela'}`);
  const H = em3d ? await em3D(palco, onde, ficha) : await em2D(palco, onde, ficha), atua = H.atua;
  /* c.em e c.fala são do contexto dos modelos prontos: aqui saem do c do motor livre */
  H.atua = (c, lista, lugar) => {
    atua(c, lista, lugar);
    H.zona();
    return H;
  };
  return H;
}

async function em2D(palco, g, ficha) {
  if (!g || !g.canvas) throw Error('personagem 2D precisa da tela: const g = palco.tela(raiz)');
  const { criarPersonagem2d } = await palco.comum('personagem2d');
  let caixa = null;
  const H = criarPersonagem2d({ ctx: g, W: palco.W, H: palco.H }, ficha, { registrar: (_, x0, y0, x1, y1) => (caixa = [x0, y0, x1, y1]) }),
    raio = (ficha.altura || 500) * 0.2;
  H.zona = () => {
    const p = H.ponto('rosto');
    if (!p) return;
    const m = g.getTransform(), k = g.canvas.width / palco.W, x = (m.a * p[0] + m.c * p[1] + m.e) / k, y = (m.b * p[0] + m.d * p[1] + m.f) / k,
      r = caixa ? Math.min(raio * 3, ((caixa[3] - caixa[1]) * 0.2) / k) : raio;
    palco.ocupa(`rosto de ${ficha.nome || 'personagem'}`, [x - r, y - r, x + r, y + r], 'rosto');
  };
  return H;
}

/* ================= 3D ================= */
const TEX = 512;
async function em3D(palco, T, ficha) {
  const { THREE } = T,
    [{ criarPersonagem3d }, { G: FORMAS, normaisDe }] = await Promise.all([palco.comum('personagem3d'), palco.comum('liso')]),
    cor3 = c => (Array.isArray(c) ? c : new THREE.Color(c).toArray()),
    raiz = new THREE.Group(),
    nos = [];
  T.cena.add(raiz);

  /* nó com a mesma cara do motor antigo: pos, rot, esc, visivel, geo e mat, copiados para o Three.js depois de cada pose */
  class No {
    constructor(pai, { pos = [0, 0, 0], rot = [0, 0, 0], esc = 1, geo, mat } = {}) {
      Object.assign(this, { pos, rot, geo, mat, esc: Array.isArray(esc) ? esc : [esc, esc, esc], visivel: true });
      this.obj = geo ? new THREE.Mesh(undefined, mat.de(geo)) : new THREE.Group();
      this.obj.rotation.order = 'YXZ';
      if (geo) this.obj.castShadow = this.obj.receiveShadow = !mat.o.semSombra;
      pai.add(this.obj);
      nos.push(this);
    }
    grupo(o) { return new No(this.obj, o); }
    malha(geo, mat, pos, esc, rot) { return new No(this.obj, { geo, mat, pos, esc, rot }); }
    escala(x, y = x, z = x) { this.esc = [x, y, z]; return this; }
    copia() {
      const o = this.obj;
      o.visible = this.visivel;
      o.position.set(...this.pos);
      o.rotation.set(...this.rot);
      o.scale.set(...this.esc.map(v => v || 1e-4));
      if (this.geo && this.geo !== this.feita && this.visivel) {
        this.feita = this.geo;
        const antes = o.geometry;
        o.geometry = geometria(this.geo, antes, this.mat);
        if (antes !== o.geometry && !antes.userData.guardada) antes.dispose();
        // a mão nasce como uma bola provisória e só depois recebe a luva: a cor por ponto precisa valer para a forma de agora
        const porPonto = !!porVertice(this.geo, this.mat.o);
        if (o.material.vertexColors !== porPonto) {
          o.material.vertexColors = porPonto;
          o.material.needsUpdate = true;
        }
        this.mat.pinta(this.geo, o.material);
      }
    }
  }

  /* forma do motor antigo → BufferGeometry, com as mesmas normais. Forma fixa é montada uma vez; tubo e boca mudam a cada quadro e reaproveitam a memória */
  const prontas = new WeakMap();
  function geometria(g, antes, mat) {
    const guarda = prontas.get(g) || new Map();
    if (guarda.has(mat)) return guarda.get(mat);
    const { o } = mat, F = g.f.flat(), n = F.length, muda = !g.n && !g.fixa, forma = muda && `${g.v.length}/${n}`,
      b = muda && antes.userData.forma === forma ? antes : new THREE.BufferGeometry();
    b.userData.forma = forma;
    const por = (nome, k, de) => {
      const A = b.attributes[nome] || new THREE.BufferAttribute(new Float32Array(n * k), k);
      for (let i = 0; i < n; i++) A.array.set(de(F[i], i), i * k);
      A.needsUpdate = true;
      b.setAttribute(nome, A);
    };
    por('position', 3, i => g.v[i]);
    // cor que varia no tubo e na boca vem de g.q, numa textura; o resto usa a volta do torno
    por('uv', 2, i => (g.q ? (g.vivo ? [(g.q[i][0] + 1) / 2, g.q[i][1]] : [g.q[i][0], 0.5]) : g.uv ? g.uv[i] : [0, 0]));
    const N = normaisDe(g, o.quina), rel = o.relevo, e = 0.004;
    por('normal', 3, (i, c) => {
      let v = [N[c * 3], N[c * 3 + 1], N[c * 3 + 2]];
      if (!muda && rel && !rel.fino) { // relevo escrito na ficha: inclina a normal. O grão do pelo e do tecido é menor que a malha e fica de fora
        const [x, y, z] = g.v[i], h = rel(x, y, z);
        v = [v[0] - (rel(x + e, y, z) - h) / e, v[1] - (rel(x, y + e, z) - h) / e, v[2] - (rel(x, y, z + e) - h) / e];
        const l = Math.hypot(...v) || 1;
        v = v.map(a => a / l);
      }
      return v;
    });
    const des = porVertice(g, o);
    if (des) por('color', 3, i => des(...g.v[i]));
    b.computeBoundingSphere();
    b.boundingBox = null;
    if (!muda) {
      b.userData.guardada = true;
      prontas.set(g, guarda.set(mat, b));
    }
    return b;
  }
  const porVertice = (g, o) => (g.n ? o.desenho || g.cor : !g.fixa && !g.q && o.desenho);

  /* material do motor antigo → MeshPhysicalMaterial */
  const mat = (cor, o = {}) => {
    const base = cor3(cor), M = { o };
    const novo = extra => {
      const m = new THREE.MeshPhysicalMaterial({
        roughness: o.rug === undefined ? 0.5 : Math.max(0.08, o.rug), metalness: o.metal || 0, clearcoat: (o.verniz || 0) * 0.8, clearcoatRoughness: 0.18,
        sheen: Math.min(1, (o.veludo || 0) * 0.9 + (o.pele || 0) * 0.25), sheenRoughness: 0.5, side: o.duplo ? THREE.DoubleSide : THREE.FrontSide, ...extra,
      });
      m.color.setRGB(...base);
      const c = base.map(v => Math.min(1, v * 0.7 + 0.3));
      m.sheenColor.setRGB(...c);
      if (o.brilho) m.emissive.setRGB(...base), (m.emissiveIntensity = o.brilho);
      if (o.alfa < 1) m.transparent = true, (m.opacity = o.alfa), (m.depthWrite = false);
      return m;
    };
    M.de = g => novo({ vertexColors: !!porVertice(g, o) });
    /* cor que muda com o lugar em forma sem normal pronta: olho, faixa de tubo e boca viram textura */
    M.pinta = (g, m) => {
      if (g.n) return;
      const fn = g.fixa ? o.desenho && ((u, v) => o.desenho(...g.fixa(u, v))) : g.cor && (g.vivo ? (u, v) => g.cor(u * 2 - 1, v) : u => g.cor(u, 0));
      if (!fn || (m.map && !g.vivo)) return;
      const w = g.fixa ? TEX : g.vivo ? 96 : 256, h = g.fixa ? TEX / 2 : g.vivo ? 64 : 1, t = m.map || new THREE.DataTexture(new Uint8Array(w * h * 4), w, h);
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
        const c = fn((x + 0.5) / w, (y + 0.5) / h);
        for (let k = 0; k < 3; k++) t.image.data[i + k] = Math.round(255 * Math.min(1, letra(c[k])) ** (1 / 2.2));
        t.image.data[i + 3] = 255;
      }
      t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.LinearFilter;
      t.minFilter = g.vivo ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = !g.vivo;
      t.anisotropy = 8;
      t.needsUpdate = true;
      if (!m.map) m.map = t, m.color.setRGB(1, 1, 1), (m.needsUpdate = true);
    };
    return M;
  };

  /* as formas são as do 3D liso. Aqui a esfera diz onde fica cada ponto da textura, e a pele orgânica pede malha mais fina, para a mancha de cor sair limpa */
  const G = {
    ...FORMAS,
    esfera: (seg, an) => {
      const g = FORMAS.esfera(seg, an);
      g.uv = g.uv.map(([u, w]) => [u / 2, w]); // lá a textura dá duas voltas
      g.fixa = (u, w) => { const a = Math.PI * (w - 0.5), b = Math.PI * 2 * u; return [Math.sin(b) * Math.cos(a), Math.sin(a), Math.cos(b) * Math.cos(a)]; };
      return g;
    },
    organico: (partes, { passo = 0.05, une } = {}) => FORMAS.organico(partes, { une, passo: passo * (new Set(partes.map(p => p.cor)).size > 1 || partes.some(p => p.pinta) ? 0.5 : 0.75) }),
  };
  const D = { G, mat, cor3, ruido: (x, y, z) => palco.ruido(x, y, z) * 0.5 + 0.5, cena: { grupo: o => new No(raiz, o) } },
    H = criarPersonagem3d(D, ficha), desenhar = H.desenhar, copia = () => nos.forEach(n => n.copia());
  H.desenhar = (...a) => { desenhar(...a); copia(); return H; };
  H.grupo = raiz;
  copia();
  /* some de verdade: no 3D o personagem fica na cena entre um quadro e outro */
  const mostrar = H.mostrar;
  H.mostrar = v => { mostrar(v); H.no.copia(); return H; };
  const pai = (ficha.rosto && ficha.rosto.pai) || 'cabeca', dono = H.peca(pai) || H.no, nome = `rosto de ${ficha.nome || 'personagem'}`,
    /* personagem de uma peça só (pão de queijo, monstro redondo): os braços saem da peça do rosto, e a caixa dela seria o corpo inteiro */
    umaSo = !H.peca(pai) || ficha.partes.some(p => p.membro && p.pai === pai);
  H.zona = () => {
    if (!H.no.visivel) return;
    const p = umaSo && H.ponto('rosto');
    if (!p) return palco.ocupa3d(T, nome, dono.obj, 'rosto');
    // vale o miolo: um quadrado em volta do rosto, com 40% da altura do personagem, como no 2D
    T.camera.updateMatrixWorld();
    const na = q => { const v = new THREE.Vector3(...q).project(T.camera); return [((v.x + 1) / 2) * palco.W, ((1 - v.y) / 2) * palco.H, v.z]; },
      [x, y, z] = na(p), r = Math.abs(na([p[0], p[1] + H.altura * 0.2 * H.no.esc[0], p[2]])[1] - y);
    if (z < 1) palco.ocupa(nome, [x - r, y - r, x + r, y + r], 'rosto');
  };
  return H;
}
