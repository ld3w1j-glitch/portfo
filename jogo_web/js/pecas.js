/* AS PEÇAS DE ROUPA E EQUIPAMENTO, uma a uma, como no DayZ: cada uma se veste e se tira sozinha, pesa, ocupa um
   tamanho quando guardada e, se tiver bolsos, tem o próprio espaço em grade (colunas x fileiras).
   Uma peça é um item: {tipo:'peca', slot, ...dados, carga:[o que está dentro dela]}.
   Números provisórios. Carregado antes de itens.js. */
const Pecas = (() => {
  /* a ordem em que aparecem na tela */
  const SLOTS = [
    {id:'cabeca', nome:'Cabeça'}, {id:'rosto', nome:'Rosto'}, {id:'camisa', nome:'Blusa'}, {id:'colete', nome:'Colete'}, {id:'mochila', nome:'Mochila'},
    {id:'cinto', nome:'Cinto'}, {id:'coxa', nome:'Bolsa de perna'}, {id:'calca', nome:'Calça'}, {id:'calcado', nome:'Calçado'},
    {id:'luvas', nome:'Luvas'}, {id:'joelhos', nome:'Joelheiras'}, {id:'cotovelos', nome:'Cotoveleiras'},
  ];
  const NOME_DO_SLOT = Object.fromEntries(SLOTS.map(s => [s.id, s.nome]));

  /* espaço em grade [colunas, fileiras] de cada colete e de cada mochila */
  const GRADE_COLETE = {tatico:[5, 3], assalto:[6, 4], improvisado:[4, 3], pesado:[6, 5], antibomba:[4, 2], caveira:[5, 4], placas:[5, 3], sucata:[3, 3], policial:[5, 3], transito:[3, 2]};
  const GRADE_MOCHILA = {urbana:[6, 5], militar:[8, 6], expedicao:[8, 8], improvisada:[6, 4], cilindro:null, pulverizador:null};
  /* roupas grossas, de trabalho ou militares têm bolsos maiores */
  const REFORCADA = /sobrev|soldado|farda|^pm_|jaqueta|couro|agasalho|moletom|oficina|quimic|traje/;
  const DE_BOTA = /sobrev|soldado|oficina|^pm_|quimic|traje/;
  const semRoupa = e => !e || e === 'intima' || e === 'base';
  function grade(p){
    if (p.slot === 'camisa') return semRoupa(p.estilo) ? null : REFORCADA.test(p.estilo) ? [5, 3] : [4, 2];
    if (p.slot === 'calca') return semRoupa(p.estilo) ? null : /sobrev|soldado|farda|^pm_|oficina|cargo|quimic|traje/.test(p.estilo) ? [5, 4] : [4, 3];
    if (p.slot === 'colete') return GRADE_COLETE[p.dados.estilo] === undefined ? [4, 3] : GRADE_COLETE[p.dados.estilo];
    if (p.slot === 'mochila') return GRADE_MOCHILA[p.dados.estilo] === undefined ? [6, 5] : GRADE_MOCHILA[p.dados.estilo];
    if (p.slot === 'cinto') return [6, 2];
    if (p.slot === 'coxa') return [3, 3];
    if (p.slot === 'calcado') return p.bota ? [2, 1] : null;                 /* o cano da bota guarda uma coisinha */
    return null;
  }
  /* quanto a peça ocupa quando está guardada dentro de outra */
  const TAMANHO = {camisa:[3, 3], calca:[3, 3], calcado:[2, 2], cabeca:[2, 2], rosto:[2, 1], colete:[4, 3], mochila:[4, 4], cinto:[4, 1], coxa:[2, 2], luvas:[2, 1], joelhos:[2, 2], cotovelos:[2, 1]};

  const PESO_COLETE = {tatico:3.5, assalto:2.5, improvisado:2.8, pesado:6, antibomba:9, caveira:5.5, placas:5, sucata:5, policial:3.2, transito:.4};
  const PESO_MOCHILA = {urbana:.9, militar:1.8, expedicao:3, improvisada:1.2, cilindro:6, pulverizador:5};
  const PESO_CABECA = {bone:.2, gorro:.15, selva:.25, tatico:1.5, combate:1.4, obra:.5, especial:1.7, viseira:2, antibomba:3.5, caveira:1.9, capuz_ferro:1.6, fechado:1.5};
  function peso(p){
    if (p.slot === 'colete') return PESO_COLETE[p.dados.estilo] ?? 2.5;
    if (p.slot === 'mochila') return PESO_MOCHILA[p.dados.estilo] ?? 1.5;
    if (p.slot === 'cabeca') return PESO_CABECA[p.dados.estilo] ?? .3;
    if (p.slot === 'camisa') return REFORCADA.test(p.estilo || '') ? 1.3 : .5;
    if (p.slot === 'calca') return REFORCADA.test(p.estilo || '') ? 1.2 : .7;
    return {calcado:p.bota ? 1.5 : .8, rosto:.25, cinto:.6, coxa:.6, luvas:.2, joelhos:.6, cotovelos:.4}[p.slot] ?? .5;
  }

  const tabela = (t, k) => typeof t === 'object' && t && t[k] ? (t[k].nome || t[k]) : null;
  const dono = p => p.fac && typeof NPCs === 'object' ? ' (' + NPCs.nomeDaFaccao(p.fac) + ')' : '';
  function nome(p){
    let n;
    if (p.rotulo) n = p.rotulo;
    else if (p.slot === 'camisa') n = 'Blusa: ' + (tabela(ROUPAS, p.estilo) || p.estilo);
    else if (p.slot === 'calca') n = 'Calça (' + (tabela(ROUPAS, p.estilo) || p.estilo).toLowerCase() + ')';
    else if (p.slot === 'calcado') n = p.bota ? 'Par de botas' : 'Par de calçados';
    else if (p.slot === 'cabeca') n = tabela(CHAPEUS, p.dados.estilo) || 'Chapéu';
    else if (p.slot === 'rosto') n = p.dados.facial?.estilo && p.dados.facial.estilo !== 'nenhum' ? 'Máscara' : 'Lenço de rosto';
    else if (p.slot === 'colete') n = 'Colete: ' + (tabela(COLETES, p.dados.estilo) || p.dados.estilo);
    else if (p.slot === 'mochila') n = 'Mochila: ' + (tabela(MOCHILAS, p.dados.estilo) || p.dados.estilo);
    else n = NOME_DO_SLOT[p.slot] || 'Peça';
    return n + dono(p);
  }
  const nova = (slot, mais = {}) => ({tipo:'peca', slot, n:1, carga:[], ...mais});

  /* ---------------------------------------------------------------- do personagem montado para as peças soltas */
  const copia = o => o ? structuredClone(o) : o;
  const coresDe = (b, estilo) => ({...Object.fromEntries(Object.entries(ROUPAS[estilo]?.cores || {}).map(([k, v]) => [k, v[1]])), ...(b.cores?.[estilo] || {})});
  /* opts.fac = a facção de quem usava (para marcar o que a identifica); opts.chefe = roupa tática */
  function doBoneco(b, opts = {}){
    const pecas = [], emblema = b.emblema && b.emblema.estilo !== 'nenhum' ? b.emblema : null, fac = opts.fac || null;
    if (b.roupa && !semRoupa(b.roupa)){
      const cores = coresDe(b, b.roupa);
      pecas.push(nova('camisa', {estilo:b.roupa, cores, emblema:copia(emblema), fac:emblema ? emblema.estilo : null}));
    }
    const baixo = b.roupaBaixo || b.roupa;
    if (baixo && !semRoupa(baixo)){
      const cores = b.coresBaixo && b.roupaBaixo ? b.coresBaixo : coresDe(b, baixo);
      pecas.push(nova('calca', {estilo:baixo, cores:{...cores}}));
    }
    if (!b.descalco && baixo && !semRoupa(baixo)){
      const cor = b.corCalcado || coresDe(b, baixo).calcado || '#3a2c20';
      pecas.push(nova('calcado', {cor, bota:DE_BOTA.test(baixo)}));
    }
    /* o adereço na cabeça e no rosto de quem não é chefe é na cor da facção: ele identifica */
    const marca = fac && !opts.chefe ? fac : null;
    if (b.chapeu && b.chapeu.estilo !== 'nenhum') pecas.push(nova('cabeca', {dados:copia(b.chapeu), fac:marca}));
    if (b.mascara?.usa || b.facial && b.facial.estilo !== 'nenhum') pecas.push(nova('rosto', {dados:{mascara:copia(b.mascara), facial:copia(b.facial)}, fac:marca}));
    if (b.colete && b.colete.estilo !== 'nenhum') pecas.push(nova('colete', {dados:copia(b.colete), emblema:opts.chefe ? copia(emblema) : null, fac:opts.chefe ? fac : null}));
    if (b.cinto?.usa) pecas.push(nova('cinto', {dados:copia(b.cinto)}));
    if (b.bolsaPerna?.usa) pecas.push(nova('coxa', {dados:copia(b.bolsaPerna)}));
    if (b.luvas && b.luvas.estilo !== 'nenhum') pecas.push(nova('luvas', {dados:copia(b.luvas)}));
    if (b.joelheiras?.usa) pecas.push(nova('joelhos', {dados:copia(b.joelheiras)}));
    if (b.cotoveleiras?.usa) pecas.push(nova('cotovelos', {dados:copia(b.cotoveleiras)}));
    if (b.mochila && b.mochila.estilo !== 'nenhum') pecas.push(nova('mochila', {dados:copia(b.mochila)}));
    return pecas;
  }
  /* a roupa do começo do jogo: camiseta, jeans e tênis, sem mais nada. Rosto, cabelo e barba continuam os do jogador */
  function casual(b){
    const nada = o => ({...(o || {}), estilo:'nenhum'}), sem = o => ({...(o || {}), usa:false});
    return doBoneco({...b, roupa:'casual', roupaBaixo:null, coresBaixo:null, corCalcado:null, descalco:false, emblema:{estilo:'nenhum'}, chapeu:nada(b.chapeu), facial:nada(b.facial),
      mascara:sem(b.mascara), colete:nada(b.colete), mochila:nada(b.mochila), luvas:nada(b.luvas), cinto:sem(b.cinto), bolsaPerna:sem(b.bolsaPerna), joelheiras:sem(b.joelheiras), cotoveleiras:sem(b.cotoveleiras)});
  }
  /* o corpo de quem teve a roupa levada: o que sobrou continua vestido; no lugar do resto fica a roupa de banho */
  const BANHO = {short:'#1F4E6B', detalhe:'#E8E6DF'};
  function corpoDespido(original, eq){
    const r = compor(original, eq), c = structuredClone(original);
    if (r.roupa === 'intima'){ r.roupa = 'base'; r.cores = {base:{...BANHO}}; }
    if (r.roupaBaixo === 'intima'){ r.roupaBaixo = 'base'; r.coresBaixo = {...BANHO}; }
    for (const [k, v] of Object.entries(r)) if (k !== 'cores') c[k] = v;
    c.cores = {...c.cores, ...r.cores};
    return c;
  }
  /* e das peças vestidas de volta para o personagem. original = o personagem do jogador (rosto, cabelo...) */
  function compor(original, eq){
    const o = original, camisa = eq.camisa, calca = eq.calca;
    const topo = camisa ? camisa.estilo : 'intima', baixo = calca ? calca.estilo : 'intima';
    const emblema = camisa?.emblema || eq.colete?.emblema || {estilo:'nenhum'};
    return {
      roupa:topo, cores:camisa ? {[topo]:{...camisa.cores}} : {}, roupaBaixo:baixo, coresBaixo:calca ? {...calca.cores} : {},
      corCalcado:eq.calcado ? eq.calcado.cor : null, descalco:!eq.calcado,
      chapeu:eq.cabeca ? {...eq.cabeca.dados} : {...o.chapeu, estilo:'nenhum'},
      mascara:eq.rosto?.dados.mascara ? {...eq.rosto.dados.mascara} : {...o.mascara, usa:false},
      facial:eq.rosto?.dados.facial ? {...eq.rosto.dados.facial} : {...o.facial, estilo:'nenhum'},
      colete:eq.colete ? {...eq.colete.dados} : {...o.colete, estilo:'nenhum'},
      mochila:eq.mochila ? {...eq.mochila.dados} : {...o.mochila, estilo:'nenhum'},
      cinto:eq.cinto ? {...eq.cinto.dados, usa:true} : {...o.cinto, usa:false},
      bolsaPerna:eq.coxa ? {...eq.coxa.dados, usa:true} : {...o.bolsaPerna, usa:false},
      luvas:eq.luvas ? {...eq.luvas.dados} : {...o.luvas, estilo:'nenhum'},
      joelheiras:eq.joelhos ? {...eq.joelhos.dados, usa:true} : {...o.joelheiras, usa:false},
      cotoveleiras:eq.cotovelos ? {...eq.cotovelos.dados, usa:true} : {...o.cotoveleiras, usa:false},
      emblema:{...emblema},
      ombreiras:{...(o.ombreiras || {}), usa:false}, broquel:{...(o.broquel || {}), usa:false},
    };
  }
  /* com que facção ele parece? A blusa ou o colete com brasão bastam; só o adereço na cabeça e no rosto, os dois juntos */
  function disfarce(eq){
    const pontos = {};
    for (const [slot, vale] of [['camisa', 2], ['colete', 2], ['cabeca', 1], ['rosto', 1]]) if (eq[slot]?.fac) pontos[eq[slot].fac] = (pontos[eq[slot].fac] || 0) + vale;
    const [fac, n] = Object.entries(pontos).sort((a, b) => b[1] - a[1])[0] || [null, 0];
    return n >= 2 ? fac : null;
  }

  /* ---------------------------------------------------------------- o desenho de cada peça no chão: [x, y, z, larg, alt, prof, cor] */
  const escuro = (c, f) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * f))).toString(16).padStart(2, '0')).join('');
  const hexOk = (c, p) => /^#[0-9a-fA-F]{6}$/.test(c || '') ? c : p;
  function forma(p){
    const marca = p.fac && typeof EMBLEMAS === 'object' ? EMBLEMAS[p.fac]?.fundo : null;
    const faixa = marca ? [[.08, .165, .05, .09, .016, .07, marca]] : [];
    if (p.slot === 'camisa' || p.slot === 'calca'){
      const c = hexOk(p.slot === 'camisa' ? p.cores?.camisa : p.cores?.calca || p.cores?.short, '#6a6e58'), l = p.slot === 'camisa' ? .34 : .28;
      return [[0, 0, 0, l, .06, .24, escuro(c, .8)], [.008, .06, -.006, l - .03, .055, .22, c], [-.006, .115, .004, l - .05, .05, .2, escuro(c, 1.12)], [0, 0, 0, .04, .168, .246, '#C2A877'], ...faixa];
    }
    const cor = hexOk(p.cor || p.dados?.cor, '#4b5340'), alto = marca || cor;
    if (p.slot === 'calcado') return [-.08, .08].flatMap(x => [[x, 0, 0, .1, .035, .24, '#1c1a18'], [x, .035, .02, .095, .07, .19, cor], [x, .105, -.035, .095, p.bota ? .11 : .025, .08, escuro(cor, .8)]]);
    if (p.slot === 'cabeca') return [[0, 0, 0, .3, .03, .32, escuro(cor, .7)], [0, .03, 0, .25, .08, .27, alto], [0, .11, 0, .19, .05, .21, alto], [0, .05, .14, .12, .04, .012, escuro(cor, .55)]];
    if (p.slot === 'rosto') return [[0, 0, 0, .18, .05, .1, alto], [0, .05, .01, .09, .025, .06, escuro(cor, .75)], [-.12, .01, 0, .06, .012, .025, '#26262a'], [.12, .01, 0, .06, .012, .025, '#26262a']];
    if (p.slot === 'colete') return [[0, 0, 0, .38, .09, .42, cor], [0, .09, -.06, .3, .03, .2, escuro(cor, .85)], [-.11, .09, .1, .08, .045, .12, escuro(cor, .65)], [0, .09, .1, .08, .045, .12, escuro(cor, .65)], [.11, .09, .1, .08, .045, .12, escuro(cor, .65)], [0, .12, -.06, .09, .012, .09, marca || escuro(cor, 1.25)]];
    if (p.slot === 'mochila') return [[0, 0, 0, .32, .36, .18, cor], [0, .36, 0, .28, .07, .16, escuro(cor, 1.15)], [0, .05, .115, .22, .17, .05, escuro(cor, 1.15)], [-.1, .06, -.105, .05, .32, .03, '#33321F'], [.1, .06, -.105, .05, .32, .03, '#33321F'], [0, .17, .144, .18, .018, .008, '#33321F']];
    if (p.slot === 'cinto') return [[0, 0, -.09, .26, .05, .04, cor], [0, 0, .09, .26, .05, .04, cor], [-.11, 0, 0, .04, .05, .14, cor], [.11, 0, 0, .04, .05, .14, cor], [0, .05, .09, .07, .018, .05, '#9AA0A8'], [-.07, .05, -.09, .07, .045, .05, escuro(cor, .75)]];
    if (p.slot === 'coxa') return [[0, 0, 0, .2, .09, .18, cor], [0, .09, -.01, .21, .025, .17, escuro(cor, .75)], [0, .02, .1, .04, .04, .02, '#9AA0A8'], [.15, 0, 0, .09, .015, .04, '#26262a']];
    if (p.slot === 'luvas') return [-.07, .07].flatMap(x => [[x, 0, 0, .09, .035, .13, cor], [x, 0, .095, .08, .03, .05, escuro(cor, .75)]]);
    return [-.08, .08].flatMap(x => [[x, 0, 0, .12, .04, .15, cor], [x, .04, 0, .08, .035, .1, escuro(cor, .75)]]);
  }

  return {SLOTS, NOME_DO_SLOT, TAMANHO, grade, peso, nome, nova, doBoneco, casual, corpoDespido, compor, disfarce, forma, semRoupa};
})();
