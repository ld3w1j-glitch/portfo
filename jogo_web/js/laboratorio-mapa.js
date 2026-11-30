/* LABORATÓRIO DE SISTEMAS: o mapa (tiro.html?cena&mapa=laboratorio). Um pátio pequeno, de 44 x 44 m, montado para
   ver os sistemas do jogo agindo uns sobre os outros. O menu fica em laboratorio.js.
   Ao norte (+z), o posto das torretas (planta em torretas-planta.js). No meio, coberturas e a faixa das armadilhas.
   Nos dois lados, a entrada das facções. Ao sul, a dos zumbis. Num canto, uma casa com portas, janelas e tábuas,
   e no outro o canto da energia. Carregado depois de mapa-bairro.js e antes de torretas-planta.js e cena.js. */
const LabMapa = (() => {
  const ativo = typeof location === 'object' && /(\?|&)mapa=laboratorio\b/.test(location.search);
  /* os lugares que o menu usa. +x aparece à esquerda de quem olha para o norte */
  const PONTOS = {
    inicio:{x:13.5, z:-16, rumo:-.7},
    ladoA:{x:11, z:1.5, nome:'lado azul'}, ladoB:{x:-11, z:1.5, nome:'lado laranja'},
    zumbis:{x:0, z:-17}, posto:{x:0, z:13}, meio:{x:0, z:.5}, energia:{x:12, z:-8},
    faixa:{x:0, z:-5}, aposFaixa:{x:0, z:-1}, frenteDoPosto:{x:0, z:7.5}, casa:{x:-13, z:-10},
  };
  function chao(q, bloco){
    const placa = (p, larg, comp, cor, y) => bloco(q, p.x - larg / 2, p.x + larg / 2, .001, y, p.z - comp / 2, p.z + comp / 2, cor);
    /* a borda de cada marca é uma moldura (quatro tiras), para nada ficar no mesmo plano */
    const marca = (p, larg, comp, cor, y = .013) => {
      for (const s of [-1, 1]){ bloco(q, p.x - larg / 2, p.x + larg / 2, .001, y, p.z + s * comp / 2 - .09, p.z + s * comp / 2 + .09, cor); bloco(q, p.x + s * larg / 2 - .09, p.x + s * larg / 2 + .09, .001, y + .001, p.z - comp / 2 + .091, p.z + comp / 2 - .091, cor); }
    };
    marca(PONTOS.ladoA, 6, 7, '#3D74F0'); marca(PONTOS.ladoB, 6, 7, '#F16A32'); marca(PONTOS.zumbis, 12, 4.4, '#C4352C');
    marca(PONTOS.energia, 5.6, 5.6, '#E8C23A'); marca(PONTOS.faixa, 11, 3.2, '#8A5AC8');
    for (let i = 0; i < 18; i++) placa({x:-8.5 + i, z:6.9}, .55, .16, i % 2 ? '#17171A' : '#E8B81E', .0125);
  }
  /* o que segura corpo, tiro e visão. caixa e erguerCasa vêm de cena.js */
  function montar({caixa, erguerCasa, plantarArvore, decorado, abrigo}){
    /* as coberturas do meio: umas baixas (dá para se abaixar atrás), outras altas (escondem de pé) */
    caixa(-3.9, -2.8, 1, .6, 1.7, 'madeira'); caixa(2.9, 4, .7, 2.6, 3.7, 'madeira'); caixa(3.1, 3.8, 1.3, 2.75, 3.45, 'madeira');
    caixa(-1.4, 1.4, 2.1, 4.6, 5.05, 'tijolo', {agarra:false});
    caixa(-7.6, -5.2, 1.05, 3.1, 3.5, 'muro'); caixa(5.4, 7.8, 1.05, -.9, -.5, 'muro');
    caixa(-.25, .25, 2, -2.4, -.2, 'concreto', {agarra:false});
    caixa(6.8, 7.25, 2.1, -12.5, -9.4, 'metal', {agarra:false}); caixa(-8.2, -5.8, .9, -13.4, -12.9, 'muro');
    if (erguerCasa){
      erguerCasa(PONTOS.casa.x, PONTOS.casa.z, 0);
      if (abrigo){ for (const [x, z, r] of [[-8.6, -8.2, .5], [-9.4, -14.6, -.4]]) abrigo.pilha(x, z, r); abrigo.zerar(); }
    }
    for (const [especie, x, z] of [['arvore@0', 18.5, 9], ['ipe_amarelo@1', -18.5, 9.5], ['mangueira@2', 18, -19], ['arvore@1', -18.5, -19]]) plantarArvore(especie, x, z, x + z);
    for (let i = 0; i < 56; i++){
      const lado = i % 4, t = -20.5 + (i * 7.31) % 41, beira = 20.7 + (i % 3) * .35;
      const [x, z] = lado === 0 ? [beira, t] : lado === 1 ? [-beira, t] : lado === 2 ? [t, beira] : [t, -beira];
      decorado.push({id:(i % 6 === 1 ? 'flores' : i % 5 === 2 ? 'arbusto' : 'capim') + '@' + i % 3, x, z, rot:i * 1.7, cor:0});
    }
    for (const [x, z] of [[-17, -2], [17, -2]]) decorado.push({id:'poste', x, z, rot:0, cor:0});
  }
  return {ativo, PONTOS, chao, montar};
})();
