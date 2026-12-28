/* Dois bonecos querem a mesma luz. Um tenta alcançá-la com um salto por dia; o outro põe um degrau por dia.
   A frase só aparece depois que a imagem já contou tudo. */
module.exports = (k, motor) => {
  const { S, COR } = k, DIAS = 7;
  const D = k.palco({ foco: { pos: [-3.2, 8.6, 5], alvo: [0.25, 1.1, 0], angulo: 29 }, raio: 4.2 }), { G, mat } = D;
  D.luz.centro = [0.3, 2, 0];

  /* mundo: parede com encaixes, sete degraus e a luz no alto */
  const PAREDE = -0.62, SOBE = 0.27, ANDA = 0.33, topoDe = i => i * SOBE, xDe = i => 1.98 - i * ANDA, LUZ = [-0.62, 3.84, 0.02];
  D.cena.malha(G.caixaRedonda(12, 14, 0.5, 0.05), mat('#30303b', { rug: 0.75, desenho: (x, y, z) => 0.82 + 0.3 * D.ruido(x * 1.6, y * 1.6, z) + 0.08 * D.ruido(x * 16, y * 16, z * 16) }), [0.25, 6.98, PAREDE - 0.25]);
  const tabua = G.caixaRedonda(ANDA + 0.02, 0.09, 0.95, 0.025);
  const madeira = mat('#cf9a63', { rug: 0.6, desenho: (x, y, z) => 0.8 + 0.3 * D.ruido(x * 30, y * 30, z * 3) });
  const degraus = Array.from({ length: DIAS }, (_, i) => D.cena.malha(tabua, madeira, [xDe(i + 1), topoDe(i + 1) - 0.045, -0.16]));
  const estoque = Array.from({ length: DIAS }, (_, i) => D.cena.malha(tabua, madeira, [2.22, 0.05 + i * 0.095, 0.78 + 0.02 * Math.sin(i * 5)], 1, [0, 0.12 * Math.sin(i * 7), 0]));
  const naMao = D.cena.malha(tabua, madeira);
  const brasa = D.cena.malha(G.esfera(32, 20), mat('#ffd9a0', { brilho: 5, semSombra: true }), LUZ, 0.11);
  const pavio = { pos: LUZ, cor: '#ffa640', forca: 1, raio: 3 };
  D.luz.pontos.push(pavio);

  const salta = k.boneco(D, { cor: '#6d7490' }), sobe = k.boneco(D, { cor: COR.claro, faixa: '#ff9a3c' });

  /* ---- o que salta: cada dia com menos força ---- */
  const XS = -0.72, S0 = [XS, 0, 0.3], virado = 0.75, olha = (t, m = {}) => k.pose('olha-cima', t, { pos: S0, vira: virado, ...m });
  const dormeDia = [
    (u, t) => (u < 0.06 ? olha(t) : k.misturar(k.pular(k.clamp((u - 0.06) / 0.68), { altura: 0.62, pos: S0, vira: virado }), olha(t), k.ramp(u, 0.86, 1))),
    (u, t) => { const R = k.pegadas([XS - 0.85, 0, 0.3], S0, 0.42); return u < 0.42 ? k.andar(R, (u / 0.42) * (R.length - 1), { bracos: 0.4, muda: { inclina: 0.2 } }) : k.pular((u - 0.42) / 0.58, { altura: 0.72, pos: S0, vira: 0.9 }); },
    (u, t) => k.pular((u * 2) % 1, { altura: u < 0.5 ? 0.5 : 0.4, pos: S0, vira: u < 0.5 ? 0.6 : 1.1 }),
    (u, t) => k.pose('cansado', t, { pos: S0, vira: 0.8 }),
    (u, t) => k.pular(k.clamp(u * 1.1), { altura: 0.2, pos: S0, vira: 0.5, bracos: 0.75 }),
    (u, t) => k.sequencia(u, [[0, k.pose('desanima', t, { pos: S0, vira: 0.9 })], [0.75, k.pose('senta', t, { pos: S0, vira: 0.9 })]], 0.5),
  ];
  const sentado = (t, m = {}) => k.pose('senta', t, { pos: S0, vira: 0.95, ...m });

  /* ---- o que constrói: chega com a tábua, encaixa, experimenta ---- */
  const P = i => (i <= 0 ? [xDe(0) + 0.02 - i * 0.36, 0, 0.02] : [xDe(i), topoDe(i), 0.02]); // pegada i: chão antes do 1º degrau
  function constroi(dia, u, t) {
    const de = dia - 3, R = [0, 1, 2].map(q => P(de + q)), chega = 0.46, encaixa = 0.66;
    const leva = k.andar(R, k.clamp(u / chega) * 2, { par: dia % 2, muda: { maos: k.pose('carrega', t).maos, inclina: 0.02 } });
    const alvo = [xDe(dia) , topoDe(dia) - 0.045, -0.16];
    let pose = leva, no = null;
    sobe.pose(leva);
    const m = sobe.entreMaos(), segura = [m[0] - 0.05, m[1] + 0.02, m[2] - 0.02];
    if (u < chega) no = segura;
    else {
      const e = k.ease(k.lin(u, chega, encaixa)), pos = [0, 1, 2].map(q => k.lerp(segura[q], alvo[q], e) + (q === 1 ? 0.12 * Math.sin(Math.PI * e) : 0));
      const solta = k.ramp(u, encaixa + 0.02, encaixa + 0.16);
      const pega = q => ({ mundo: [pos[0] + 0.17, pos[1] + 0.09, pos[2] + (q ? -0.1 : 0.26)] });
      const baixo = dia < 3 ? 1 : 0.86, curvado = { ...leva, quadril: k.lerp(0.9, 0.62, e * baixo), recuo: -0.16 * e, inclina: 0.02 + 0.72 * e * baixo, curva: 0.1 + 0.25 * e, cabeca: [0.1, 0, 0], maos: [pega(1), pega(0)] };
      const pronto = k.pose(dia === DIAS ? 'olha-cima' : 'parado', t, { pos: leva.pos, vira: leva.vira, pes: leva.pes, quadril: 0.9, cabeca: [dia === DIAS ? -0.5 : -0.3, 0, 0] });
      pose = k.misturar(curvado, pronto, solta);
      no = pos;
    }
    sobe.pose(pose);
    return { no: u < encaixa ? no : null, posto: u >= encaixa };
  }

  const nomes = Array.from({ length: DIAS }, (_, i) => 'dia' + (i + 1)), pesos = [2.9, 2.1, 1.8, 1.6, 1.4, 1.5, 1.7];
  return {
    tempo: { duracao: 21, partes: [...nomes.map((n, i) => [n, pesos[i]]), ['alcanca', 3.2], ['fecho', 4.4]] },
    falas: { moral: { em: 'fecho+0.5', ate: 'fim-0.25' } },
    capa: { em: 'dia5:80%', linhas: ['UM DEGRAU', 'POR DIA'] },
    efeitos: [
      ...nomes.flatMap((n, i) => [{ som: 'chave', em: n, g: i ? 0.8 : 0.5 }, { som: 'impacto', em: n + ':66%', g: 0.55 }, { som: 'sino', em: n + ':68%', f: k.nota(i, 262), g: 0.7 }]),
      { som: 'passo', em: 'dia1:66%', g: 1.4 }, { som: 'passo', em: 'dia2:85%', g: 1.4 }, { som: 'passo', em: 'dia3:37%', g: 1.2 }, { som: 'passo', em: 'dia3:87%', g: 1.2 }, { som: 'passo', em: 'dia5:68%', g: 1 },
      { som: 'calor', em: 'alcanca:52%', dur: 3.4, g: 1.5 },
      { som: 'passo', em: 'fecho:46%', g: 1 },
    ],
    cenas: [
      {
        id: 'palco',
        desenhar(c) {
          const t = c.t, i = nomes.findIndex((n, q) => t < c.em(q + 1 < DIAS ? nomes[q + 1] : 'alcanca')), dia = i < 0 ? DIAS + 1 : i + 1;
          let acesa = 1, brasaPos = LUZ, posta = dia - 1, claro = 0;
          naMao.visivel = false;
          if (dia <= DIAS) {
            const u = c.p === undefined ? 0 : k.lin(t, c.em(nomes[i]), c.em(nomes[i] + ':fim'));
            const r = constroi(dia, u, t);
            if (r.no) { naMao.visivel = true; naMao.pos = r.no; }
            if (r.posto) posta = dia;
            salta.pose(dia === DIAS ? sentado(t, { cabeca: [k.lerp(0.42, -0.35, k.ramp(u, 0.45, 0.8)), 0.25 * k.ramp(u, 0.45, 0.8), 0] }) : dormeDia[i](u, t));
          } else {
            /* sobe o último degrau, alcança, traz a luz ao peito */
            const a = k.lin(t, c.em('alcanca'), c.em('fecho')), R = [P(DIAS - 2), P(DIAS - 1), P(DIAS)], chegou = k.andar(R, k.clamp(a / 0.34) * 2, { par: (DIAS + 1) % 2 }), z = { pos: P(DIAS), vira: -Math.PI / 2 };
            const estica = k.pose('alcanca', t, { ...z, maos: [{ mundo: [LUZ[0] + 0.09, LUZ[1] - 0.1, 0.17] }, { mundo: [LUZ[0] + 0.09, LUZ[1] - 0.1, -0.11] }] }), pega = k.ramp(a, 0.36, 0.52), traz = k.ramp(a, 0.64, 0.95);
            const abraca = k.pose('oferece', t, { ...z, vira: -1.0, cabeca: [0.35, 0, 0], maos: [[-0.1, -0.12, 0.3], [-0.1, -0.12, 0.3]] });
            sobe.pose(k.misturar(k.misturar(chegou, estica, pega), abraca, traz));
            const m = sobe.entreMaos();
            brasaPos = traz > 0 ? [0, 1, 2].map(q => k.lerp(LUZ[q], m[q] + (q === 1 ? 0.12 : 0), k.clamp(traz * 4))) : LUZ;
            claro = k.ramp(a, 0.5, 0.75);
            /* o outro se levanta e pisa no primeiro degrau */
            const f = k.lin(t, c.em('fecho'), c.em('fim')), olhaLuz = sentado(t, { cabeca: [-0.4, 0.3, 0] }), em_pe = k.pose('olha-cima', t, { pos: S0, vira: 1.35 }), rota = k.pegadas([XS, 0, 0.62], [1.62, 0, 0.62], 0.4);
            const passos = k.lin(f, 0.16, 0.8) * (rota.length - 1);
            let q = k.misturar(olhaLuz, em_pe, k.ramp(f, 0.0, 0.14));
            if (f > 0.14) q = k.misturar(em_pe, k.andar(rota, passos, { muda: { cabeca: [-0.25, 0, 0] } }), k.ramp(f, 0.14, 0.24));
            // vira-se para a escada e põe o pé no primeiro degrau
            const pisa = k.pose('olha-cima', t, { pos: [1.62, 0, 0.62], vira: Math.PI + 0.55, quadril: 0.9, inclina: 0.1, cabeca: [-0.5, 0, 0], pes: [[-0.09, 0, -0.02, 0], { mundo: [xDe(1) - 0.02, topoDe(1), 0.24] }] });
            salta.pose(k.misturar(q, pisa, k.ramp(f, 0.8, 0.94)));
          }
          degraus.forEach((d, q) => (d.visivel = q < posta));
          estoque.forEach((d, q) => (d.visivel = q < DIAS - dia && true));
          // a luz que ilumina o corpo fica um pouco à frente da brasa, senão estoura o boneco claro
          brasa.pos = brasaPos; pavio.pos = [brasaPos[0] - 0.5 * claro, brasaPos[1] + 0.35 * claro, brasaPos[2] + 1.5 * claro];
          pavio.forca = 1.1 - 0.35 * claro + 0.12 * Math.sin(t * 7) + 0.25 * claro; pavio.raio = 2.6 + 3.4 * claro;
          brasa.esc = [1, 1, 1].map(() => 0.1 * (1 + 0.05 * Math.sin(t * 5) + 0.35 * claro));

          const alto = k.ramp(t, c.em('dia1'), c.em('alcanca')), perto = k.ramp(t, c.em('alcanca:15%'), c.em('alcanca:80%')) * (1 - k.ramp(t, c.em('fecho'), c.em('fecho:55%')));
          Object.assign(D.cam, { pos: [0.4 + 0.25 * Math.sin(t * 0.3), 2.5 + 0.5 * perto, 12.6 - 0.5 * alto - 4.4 * perto], alvo: [0.42 - 0.75 * perto, 2.05 + 0.75 * perto, 0], fov: 37, sy: 0.462 });
          D.quadro();
          k.facho(D, [-0.9, 7.2, 0.4], [0.2, 0, 0.4], 2.1, 0.1);
          k.halo(D, brasaPos, 0.75 + 1.6 * claro, COR.luz, 0.85 + 0.15 * Math.sin(t * 6));
          k.poeira(t, { forca: 0.35 + 0.4 * claro });
          /* a luz do palco apaga entre um dia e outro */
          if (dia <= DIAS && !c.capa) {
            const a = t - c.em(nomes[i]), b = c.em(nomes[i] + ':fim') - t;
            k.apagar(Math.max(i ? 1 - k.lin(a, 0.04, 0.16) : 0, dia < DIAS ? 1 - k.lin(b, 0.02, 0.12) : 0) * 0.94);
            k.contagem('DIA', dia, { pulso: Math.exp(-a * 9) });
            const some = i ? 1 : k.ramp(t, 0.3, 0.8);
            k.lado('UM SALTO', 262, { alfa: some }); k.lado('UM DEGRAU', 770, { alfa: some, cor: COR.luz });
          } else if (!c.capa) k.contagem('DIA', DIAS, { alfa: 1 - k.ramp(t, c.em('alcanca:30%'), c.em('alcanca:50%')) });
        },
      },
    ],
  };
};
