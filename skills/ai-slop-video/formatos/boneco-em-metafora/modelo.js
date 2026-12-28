/* Ponto de partida: o peso que não anda sozinho. Um boneco empurra, cansa; outro chega e o bloco anda até a luz.
   Troque o bloco pela coisa do seu tema e os gestos pela sua história. Bonecos e objetos são criados uma vez;
   desenhar() só escolhe pose e posição a partir do tempo. */
module.exports = (k, motor) => {
  const D = k.palco(), { G, mat } = D, X0 = -0.2, X1 = 0.85, Z = 0.2;
  const bloco = D.cena.malha(G.caixaRedonda(0.95, 0.95, 1.15, 0.06), mat('#6b6f84', { rug: 0.55 }));
  const alvo = [X1, 0.02, Z];
  D.cena.malha(G.anel(0.78, 0.02), mat(k.COR.luz, { brilho: 2.2, semSombra: true }), alvo);
  const um = k.boneco(D, { cor: k.COR.claro, faixa: '#ff9a3c' }), dois = k.boneco(D, { cor: '#6d7490' });

  /* mãos no bloco e pés que andam: a pose de esforco entra por cima do passo */
  const esforco = (x, z, u, t) => {
    const P = k.pose('empurra', t), rota = Array.from({ length: 9 }, (_, i) => [x - 1.0 + i * 0.22, 0, z]);
    return k.andar(rota, u, { muda: { vira: Math.PI / 2, quadril: 0.76, inclina: 0.55, cabeca: P.cabeca, maos: [{ mundo: [0, 0, 0] }, { mundo: [0, 0, 0] }], cotovelo: 0.7 } });
  };
  const naFace = (P, bx, z) => ({ ...P, maos: [{ mundo: [bx - 0.52, 0.82, z + 0.16] }, { mundo: [bx - 0.52, 0.82, z - 0.16] }] });

  return {
    tempo: { duracao: 13, partes: [['tenta', 3], ['cansa', 2.2], ['chega', 2.4], ['juntos', 3], ['fecho', 2.4]] },
    falas: { pergunta: 'tenta+0.3', conclusao: 'fecho+0.2' },
    capa: { em: 'juntos:45%', linhas: ['NINGUÉM', 'EMPURRA SÓ'] },
    efeitos: [
      { som: 'impacto', em: 'tenta+0.4', g: 0.7 },
      { som: 'passo', em: 'chega:25%' },
      { som: 'passo', em: 'chega:55%' },
      { som: 'calor', em: 'juntos:70%', dur: 3 },
      { som: 'sino', em: 'fecho+0.1', f: 523 },
    ],
    cenas: [
      {
        id: 'palco',
        desenhar(c) {
          const t = c.t, treme = 0.012 * Math.sin(t * 31) * k.ramp(t, 0.2, 0.6) * (1 - k.ramp(t, c.em('tenta:80%'), c.em('cansa'))),
            anda = k.ease(k.lin(t, c.em('juntos'), c.em('juntos:92%'))), bx = k.lerp(X0, X1, anda) + treme, passos = anda * ((X1 - X0) / 0.22);
          bloco.pos = [bx, 0.475, Z];
          const empurra = z => naFace(esforco(X0, z, passos, t), bx, z), feliz = (x, z) => k.pose('comemora', t, { pos: [x, 0, z], vira: 0.35 });
          /* o primeiro: tenta, cansa, volta a empurrar, comemora */
          const zA = Z + 0.3, zB = Z - 0.36, xF = X1 - 1.15;
          let A = k.sequencia(t, [[0, empurra(zA)], [c.em('cansa+0.5'), k.pose('cansado', t, { pos: [X0 - 1.05, 0, zA], vira: 0.9 })], [c.em('juntos'), empurra(zA)], [c.em('fecho+0.5'), feliz(xF - 0.1, zA + 0.25)]], 0.5);
          um.pose(A);
          /* o segundo: entra andando e põe as mãos ao lado */
          const rota = k.pegadas([X0 - 3.4, 0, zB - 0.4], [X0 - 1.05, 0, zB], 0.4), chegou = k.lin(t, c.em('cansa:60%'), c.em('chega:75%'));
          dois.mostrar(chegou > 0).pose(k.sequencia(t, [[0, k.andar(rota, chegou * (rota.length - 1))], [c.em('juntos'), empurra(zB)], [c.em('fecho+0.6'), feliz(xF - 0.95, zB)]], 0.5));

          const brilho = k.ramp(t, c.em('juntos:70%'), c.em('fecho'));
          Object.assign(D.cam, { pos: [-1.6 + 0.2 * Math.sin(t * 0.3), 2.9, 10.4 - 0.7 * brilho], alvo: [-0.12, 1.05, 0], fov: 36, sy: 0.5 });
          D.quadro();
          k.facho(D, [X1 + 0.3, 6.5, Z], alvo, 0.95, 0.12 + 0.3 * brilho, '#ffd08a');
          k.halo(D, [X1, 0.5, Z], 1.1 + brilho, k.COR.luz, 0.2 + 0.6 * brilho);
          k.poeira(t);
        },
      },
    ],
  };
};
