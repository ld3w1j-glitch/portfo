/* Equipamento pesado e com caveira: traje antibomba, coletes e capacetes. Só aparência (blocos).
   A caveira é um desenho do jogo, sem copiar símbolo de polícia, exército ou unidade real.
   Carregado logo depois de faccoes.js. */
(() => {
  Object.assign(CHAPEUS, {antibomba:'Capacete antibomba', caveira:'Capacete com caveira', capuz_ferro:'Máscara de solda', fechado:'Capacete fechado de moto'});
  CAPACETES.push('antibomba', 'caveira', 'fechado');
  Object.assign(COLETES, {antibomba:'Traje antibomba', caveira:'Colete com caveira', placas:'Porta-placas reforçado', sucata:'Armadura de sucata'});
  Object.assign(ESPESSURA, {antibomba:[2.4, 2.1], caveira:[1.7, 1.45], placas:[1.9, 1.7], sucata:[1.6, 1.3]});
  ROSTOS_EQ.caveira = 'Máscara de caveira';
  EMBLEMAS.caveira = {nome:'Caveira', fundo:'#141416', simbolo:'#E8E2D0', px:['001111100','011111110','111111111','100111001','100111001','111101111','011111110','001010100','001010100']};
  NOMES_EMBLEMA.caveira = 'Caveira';

  /* a caveira em blocos, na frente de uma peça: cada quadradinho do desenho vira um bloco que salta para fora */
  function caveira(cx, peca, meio, frente, base, px){
    EMBLEMAS.caveira.px.forEach((linha, l) => {
      for (let i = 0; i < 9; ){
        const v = linha[i]; let f = i; while (f < 9 && linha[f] === v) f++;
        /* os vazios de dentro (olhos, nariz, entre os dentes) ficam escuros e um pouco afundados */
        const dentro = v === '0' && l >= 3 && l !== 6 && i > 0 && f < 9;
        if (v === '1' || dentro) cx(peca, meio + (i - 4.5) * px, meio + (f - 4.5) * px, frente - (dentro ? .12 : .24), frente, base + (8 - l) * px, base + (9 - l) * px, dentro ? 'preto' : 'branco_roupa');
        i = f;
      }
    });
  }

  /* ------------------------------------------------ capacetes */
  function domo(cx, camo){
    const C = 'cabeca';
    camada(cx, C, -.2, 14.2, -1.25, 14.1, 14.1, 15.6, 'chapeu_sombra', camo, 1.2);
    camada(cx, C, .1, 13.9, -1.1, 13.9, 15.6, 18.9, 'chapeu', camo, 1.1);
    camada(cx, C, 1, 13, -.6, 13.3, 18.9, 20.5, 'chapeu', camo, 1.4);
    camada(cx, C, 2.4, 11.6, .6, 12.1, 20.5, 21.5, 'chapeu', camo, 1.3);
    for (const [a, b] of [[-.45, .4], [13.6, 14.45]]){ cx(C, a, b, 3, 12.6, 7.6, 14.1, 'chapeu_sombra', camo); cx(C, a - .12, b + .12, 5.4, 8.2, 9.4, 12.2, 'preto'); }
    cx(C, 1, 13, 13.3, 14.2, 8, 14.1, 'chapeu_sombra', camo);
  }
  function capacete(c, cx){
    const C = 'cabeca', h = c.chapeu.estilo, camo = c.chapeu.camo;
    if (h === 'caveira'){
      domo(cx, camo); caveira(cx, C, 7, -1.25, 14.9, .52);
      for (const x of [1.2, 12.1]) cx(C, x, x + .7, -1.45, -1.25, 14.5, 18.6, 'preto');
      correiaQueixo(cx);
    } else if (h === 'antibomba'){
      /* grande e redondo em degraus, com a viseira grossa na frente */
      camada(cx, C, -1.5, 15.5, -1.7, 15.6, 13.9, 16.6, 'chapeu_sombra', camo, 1.8);
      camada(cx, C, -1.2, 15.2, -1.5, 15.3, 16.6, 19.8, 'chapeu', camo, 1.8);
      camada(cx, C, .2, 13.8, -.8, 14.2, 19.8, 22, 'chapeu', camo, 2);
      camada(cx, C, 2.4, 11.6, 1, 12.2, 22, 23.2, 'chapeu', camo, 1.6);
      for (const [a, b] of [[-1.5, -.1], [14.1, 15.5]]) cx(C, a, b, 1.5, 15.2, 2.4, 13.9, 'chapeu', camo);
      cx(C, -.1, 14.1, 13.6, 15.4, 2.4, 13.9, 'chapeu_sombra', camo);
      /* a viseira: moldura grossa, quina de vidro e reflexos (o rosto continua visível) */
      cx(C, -.4, 14.4, -3, -1.6, 13.4, 14.8, 'preto'); cx(C, -.4, 14.4, -3, -1.6, 1.4, 3, 'preto');
      for (const [a, b] of [[-.4, 1.1], [12.9, 14.4]]) cx(C, a, b, -3, -1.6, 3, 13.4, 'preto');
      for (const z of [2.2, 14]) for (const x of [.1, 12.9]) cx(C, x, x + 1, -3.25, -3, z - .3, z + .3, 'metal');
      for (const [a, z0, z1] of [[2.4, 9.8, 12.8], [3.2, 11.2, 12.8], [10.9, 3.8, 5.8]]) cx(C, a, a + .3, -2.75, -2.65, z0, z1, 'brilho');
      cx(C, 5.4, 8.6, -1.9, -1.5, 17.4, 18.9, 'metal_escuro'); cx(C, 6.6, 7.4, -2.05, -1.9, 17.9, 18.5, 'luz');
    } else if (h === 'fechado'){
      domo(cx, camo);
      camada(cx, C, .2, 13.8, -1.2, 3.2, .4, 7.6, 'chapeu', camo, .9); cx(C, 2.4, 11.6, -1.45, -1.15, 2.2, 3, 'preto'); cx(C, 2.4, 11.6, -1.45, -1.15, 4, 4.8, 'preto');
      for (const [a, b] of [[-.3, 1], [13, 14.3]]) cx(C, a, b, -1, 4, 7.6, 14.1, 'chapeu_sombra', camo);
      cx(C, .6, 13.4, -1.5, -1.15, 13.2, 14.3, 'visor'); cx(C, 1.6, 4.2, -1.58, -1.5, 13.6, 13.9, 'brilho');
    } else if (h === 'capuz_ferro'){
      cx(C, .1, 13.9, -2, -1.1, 1.6, 17.4, 'metal_escuro'); cx(C, .1, 1.1, -1.1, 3, 5, 16.8, 'metal_escuro'); cx(C, 12.9, 13.9, -1.1, 3, 5, 16.8, 'metal_escuro');
      cx(C, 3.4, 10.6, -2.35, -2, 9.4, 11.6, 'preto'); cx(C, 4, 10, -2.45, -2.35, 9.9, 11.1, 'lente_ambar');
      for (const [x, z] of [[1, 3], [12.3, 3], [1, 15.6], [12.3, 15.6]]) cx(C, x, x + .7, -2.25, -2, z, z + .7, 'metal');
      cx(C, 5.6, 8.4, -2.2, -2, 4.2, 5, 'preto');
      for (const [a, b] of [[-.2, .1], [13.9, 14.2]]) cx(C, a, b, -1.5, 12.8, 14.4, 15.4, 'preto');
    }
  }
  function mascaraCaveira(c, cx){
    const C = 'cabeca';
    /* meia máscara de osso: do nariz ao queixo, com os dentes marcados */
    cx(C, 1.5, 12.5, -.95, -.2, 6.2, 9.2, 'branco_roupa'); cx(C, 2.4, 11.6, -.95, -.2, 2.4, 6.2, 'branco_roupa'); cx(C, 3.6, 10.4, -.9, -.2, 1.2, 2.4, 'branco_roupa');
    cx(C, 6.2, 7.8, -1.1, -.95, 7.4, 8.8, 'preto'); cx(C, 2.8, 11.2, -1.1, -.95, 4.4, 4.9, 'preto');
    for (let x = 3.4; x < 11; x += 1.3) cx(C, x, x + .35, -1.1, -.95, 3.2, 6, 'preto');
    for (const [a, b] of [[.7, 1.5], [12.5, 13.3]]) cx(C, a, b, -.5, 12.8, 6.6, 7.6, 'preto');
  }

  /* ------------------------------------------------ coletes */
  /* uma capa grossa em volta de um braço ou de uma perna */
  function capa(cx, P, folga, de, ate, mat, camo, frente = 0){
    const [w, d, h] = ESTRUTURA[P].tam;
    cx(P, -folga, w + folga, -folga - frente, d + folga, h * de, h * ate, mat, camo);
    for (const u of [de + .08, ate - .16]) cx(P, -folga - .18, w + folga + .18, -folga - frente - .18, d + folga + .18, h * u, h * u + .55, 'colete_escuro');
  }
  function trajeAntibomba(c, cx){
    const camo = c.colete.camo, T = 'torax';
    cx(T, .9, 13.1, -2.1, 1.2, -.4, 8.6, 'colete', camo); cx(T, 1.8, 12.2, -2, .4, 8.6, 10.2, 'colete', camo);
    cx(T, .9, 13.1, 6.8, 9.8, -.4, 9.2, 'colete', camo); cx(T, .7, 1.8, 1.2, 6.8, -.2, 8, 'colete_sombra', camo); cx(T, 12.2, 13.3, 1.2, 6.8, -.2, 8, 'colete_sombra', camo);
    cx(T, 2.2, 11.8, -2.7, -2.1, .6, 7.2, 'colete_sombra', camo); cx(T, 3, 11, -3.1, -2.7, 1.6, 6, 'colete', camo);            /* a placa do peito */
    for (const [x, z] of [[3.4, 2], [10, 2], [3.4, 5], [10, 5]]) cx(T, x, x + .6, -3.3, -3.1, z, z + .6, 'metal');
    cx(T, 5.4, 8.6, -3.3, -3.1, 3.2, 4.2, 'palha');                                                                           /* faixa de aviso */
    /* a gola alta, que sobe até o capacete */
    cx(T, 2.4, 11.6, -1.9, -.7, 10.2, 12.4, 'colete', camo); for (const [a, b] of [[.9, 2.6], [11.4, 13.1]]) cx(T, a, b, -1.4, 9, 9, 13.6, 'colete_sombra', camo);
    cx(T, 2, 12, 7.8, 9.8, 9.2, 15.4, 'colete', camo);
    /* ombros, braços, saia, coxas e canelas acolchoados */
    for (const P of ['braco_d', 'braco_e']) capa(cx, P, .85, .12, 1.06, 'colete', camo);
    for (const P of ['antebraco_d', 'antebraco_e']) capa(cx, P, .6, .18, .92, 'colete_sombra', camo);
    cx('quadril', 2.6, 9.4, -1.7, -.2, -2.6, 4.4, 'colete', camo); cx('quadril', 3.4, 8.6, -2.1, -1.7, -1.6, 2.8, 'colete_sombra', camo);
    for (const P of ['coxa_d', 'coxa_e']) capa(cx, P, .6, .06, .86, 'colete', camo, .55);
    for (const P of ['canela_d', 'canela_e']) capa(cx, P, .55, .08, .9, 'colete_sombra', camo, .75);
  }
  function portaPlacas(c, cx, comCaveira){
    const camo = c.colete.camo, T = 'torax';
    cx(T, 1.7, 12.3, -1.5, 1.1, .1, 8.2, 'colete', camo); cx(T, 2.6, 11.4, -1.45, .1, 8.2, 9.8, 'colete', camo);
    cx(T, 1.7, 12.3, 6.9, 9.5, .1, 8.2, 'colete', camo); cx(T, 2.6, 11.4, 7.9, 9.45, 8.2, 10.4, 'colete', camo);
    for (const x of [2.4, 9.5]){ cx(T, x, x + 2.1, -1.3, 9.1, 10.4, 11.4, 'colete_sombra', camo); cx(T, x + .35, x + 1.75, -1.6, -1.3, 9.2, 10.2, 'preto'); }
    for (const [x0, x1] of [[.8, 1.75], [12.25, 13.2]]){ cx(T, x0, x1, .1, 7.9, .3, 5.2, 'colete_sombra', camo); for (const z of [1.1, 2.7, 4.3]) cx(T, x0 < 5 ? x0 - .16 : x1, x0 < 5 ? x0 : x1 + .16, .3, 7.7, z, z + .45, 'colete_escuro'); }
    if (comCaveira){
      caveira(cx, T, 7, -1.62, 3.5, .6); cx(T, 3.6, 10.4, -1.62, -1.5, 3.3, 9.1, 'colete_escuro');
      for (const x of [2.1, 5.45, 8.8]){ cx(T, x, x + 3.1, -2.6, -1.5, .2, 3.1, 'colete_sombra', camo); cx(T, x + .35, x + 2.75, -2.75, -2.6, 2.2, 2.8, 'colete_escuro'); }
    } else {
      cx(T, 3, 11, -2.2, -1.5, 3.6, 8.2, 'colete_sombra', camo); cx(T, 3.8, 10.2, -2.45, -2.2, 4.4, 7.4, 'metal_escuro');
      for (const [x, z] of [[3.3, 3.9], [10.1, 3.9], [3.3, 7.3], [10.1, 7.3]]) cx(T, x, x + .55, -2.4, -2.2, z, z + .55, 'metal');
      for (const x of [2.05, 5.4, 8.75]){ cx(T, x, x + 3.2, -2.7, -1.5, .1, 3.2, 'colete', camo); cx(T, x + .4, x + 2.8, -2.85, -2.7, 2.3, 2.9, 'preto'); }
      for (const P of ['braco_d', 'braco_e']) capa(cx, P, .35, .7, 1.04, 'colete_sombra', camo);
    }
  }
  function sucata(c, cx){
    const T = 'torax';
    cx(T, 2, 12, -1.3, .3, 1, 8.6, 'couro'); cx(T, 2, 12, 7.7, 9, 1, 9, 'couro');
    cx(T, 2.4, 7.2, -2, -1.3, 4.4, 8.4, 'metal'); cx(T, 7.5, 11.6, -1.85, -1.3, 3.2, 7.8, 'metal_escuro'); cx(T, 3, 10.6, -1.75, -1.3, 1.2, 3.6, 'colete');
    for (const [x, z] of [[2.8, 4.8], [6.2, 7.6], [7.9, 3.6], [10.8, 7], [3.4, 1.6], [9.8, 2.8]]) cx(T, x, x + .55, -2.2, -1.75, z, z + .55, 'preto');
    for (const z of [2.6, 6.2]) anel(cx, T, 1.6, 12.4, -1.5, 9.2, z, z + .7, 'palha_escuro', false, .3);          /* cordas amarrando */
    /* ombreiras de pneu num lado, chapa no outro */
    const [w, d, h] = ESTRUTURA.braco_e.tam;
    for (let k = 0; k < 3; k++) cx('braco_e', -.6 - k * .12, w + .9 - k * .25, -.6, d + .6, h - 1 - k * 1.1, h - .2 - k * 1.1, 'preto');
    cx('braco_d', -.9, w + .4, -.5, d + .5, h - 2.4, h + .4, 'metal_escuro'); cx('braco_d', -1.1, -.9, .4, d - .4, h - 1.8, h - .3, 'metal');
    for (const P of ['canela_d', 'canela_e']){ const [lw, , lh] = ESTRUTURA[P].tam; cx(P, -.3, lw + .3, -.9, .2, lh * .15, lh * .8, 'metal_escuro'); for (const u of [.25, .65]) cx(P, -.45, lw + .45, -1, 2.5, lh * u, lh * u + .45, 'couro'); }
  }

  /* encaixa no equipar() que já existe */
  const anterior = equipar;
  equipar = function(c, cx){
    anterior(c, cx);
    capacete(c, cx);
    if (c.facial?.estilo === 'caveira') mascaraCaveira(c, cx);
    const v = c.colete.estilo;
    if (v === 'antibomba') trajeAntibomba(c, cx);
    else if (v === 'caveira' || v === 'placas') portaPlacas(c, cx, v === 'caveira');
    else if (v === 'sucata') sucata(c, cx);
  };

  /* ------------------------------------------------ conjuntos prontos para o criador */
  GRUPOS_KITS.pesados = 'Pesados e caveira';
  const base = (cor, mais = {}) => ({cinto:usa(cor), luvas:luva('taticas', '#1C1D1F'), joelheiras:usa(), cotoveleiras:usa(), ombreiras:{usa:false}, facial:rosto_eq('nenhum'), emblema:marca('nenhum'), mochila:veste('nenhum', cor), ...mais});
  const SEM_JOELHO = {joelheiras:{usa:false}, cotoveleiras:{usa:false}, cinto:{usa:false}};
  const traje = (id, nome, farda, cor, camo = false) => conjunto(id, 'pesados', nome, 'soldado', farda, base(cor, {...SEM_JOELHO, colete:veste('antibomba', cor, camo), chapeu:na_cabeca('antibomba', cor, {camo}), luvas:luva('taticas', '#25261F')}));
  traje('bomba_verde', 'Traje antibomba verde', tecido('#4A5436', '#414A30', '#25261F', '#2E3322'), '#5A6640');
  traje('bomba_preto', 'Traje antibomba preto', tecido('#222428', '#1D1F23', '#101113', '#15161A'), '#2A2D33');
  traje('bomba_areia', 'Traje antibomba areia', tecido('#A8916A', '#9C865F', '#5E4C33', '#6E5C40'), '#B49C72', true);
  conjunto('cv_assalto', 'pesados', 'Caveira: assalto', 'soldado', tecido('#17181B', '#141518', '#0C0C0E', '#101113'), base('#1C1E22', {colete:veste('caveira', '#1F2125'), chapeu:na_cabeca('caveira', '#17191D'), facial:rosto_eq('balaclava'), emblema:marca('caveira'), bolsaPerna:usa()}));
  conjunto('cv_noite', 'pesados', 'Caveira: máscara de osso', 'sobrevivente', tecido('#2A2D33', '#1D1F23', '#101113', '#8A8578'), base('#24262B', {colete:veste('caveira', '#24262B'), chapeu:na_cabeca('gorro', '#141518'), facial:rosto_eq('caveira'), emblema:marca('caveira'), mochila:veste('urbana', '#1D1F23')}));
  conjunto('cv_mata', 'pesados', 'Caveira: camuflado', 'soldado', tecido('#4A5636', '#414C30', '#2E2418', '#242A1C'), base('#3F4A2E', {colete:veste('caveira', '#46562F', true), chapeu:na_cabeca('caveira', '#46562F', {camo:true}), facial:rosto_eq('caveira'), emblema:marca('caveira'), mochila:veste('militar', '#46562F', true)}));
  conjunto('pes_placas', 'pesados', 'Blindado: porta-placas', 'soldado', tecido('#5C636B', '#4E555D', '#26282C', '#2F3338'), base('#3A4046', {colete:veste('placas', '#454B52'), chapeu:na_cabeca('fechado', '#2C3036'), bolsaPerna:usa()}));
  conjunto('pes_deserto', 'pesados', 'Blindado: areia', 'soldado', tecido('#B49C72', '#A89068', '#7C6444', '#574832'), base('#8E7A58', {colete:veste('placas', '#9C8660', true), chapeu:na_cabeca('caveira', '#AA9468', {camo:true}), mascara:usa('#C9AC7C')}));
  conjunto('pes_sucata', 'pesados', 'Armadura de sucata', 'oficina', tecido('#7A6A52', '#4A4036', '#2E2418', '#8A5A30'), base('#4A3A28', {...SEM_JOELHO, colete:veste('sucata', '#6E4A2C'), chapeu:na_cabeca('capuz_ferro', '#4B4F55')}));
  conjunto('pes_motoqueiro', 'pesados', 'Sucata: capacete de moto', 'couro', tecido('#26201C', '#2B2D33', '#1A1210', '#8A3B34'), base('#2A1C16', {colete:veste('sucata', '#3A2416'), chapeu:na_cabeca('fechado', '#8A2A22'), facial:rosto_eq('nenhum')}));
})();
