/* ITENS: o catálogo (nome, peso, tamanho na grade, valor, uso, onde se acha), o desenho em blocos de cada um
   e os objetos no chão do mundo. Cada item pode ficar no chão, ser pego com E e voltar para o chão quando é largado.
   Comida tem um estado em % (pct): quanto menor, menos enche e maior o risco de adoecer.
   As peças de roupa ficam em pecas.js. Números provisórios. Carregado depois de eventos.js e antes de inventario.js. */
const Itens = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof Pecas !== 'object') return null;
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));

  /* t = [colunas, fileiras] na grade · junta = quantos no mesmo quadrado · valor = quanto vale numa troca
     comida: tem estado em % · estraga = quanto o estado cai por minuto de jogo · risco = quanto adoece quando está ruim */
  const comida = (nome, icone, peso, t, valor, usa, estraga = 0, risco = 1, onde = 'pelo chão, em corpos e na comunidade') => ({nome, icone, peso, t, junta:1, valor, usa, comida:true, estraga, risco, onde});
  const material = (nome, icone, peso, t, junta, valor, onde) => ({nome, icone, peso, t, junta, valor, material:true, onde});
  const missao = (nome, icone, peso, t) => ({nome, icone, peso, t, junta:1, valor:0, missao:true});
  const CAT = {
    montao:{nome:'Monte de tábuas (+3)', icone:'🪵', peso:0, t:[1, 1], junta:1, valor:0},
    /* ---- bebidas */
    agua:comida('Garrafa d’água', '💧', .7, [1, 2], 4, {sede:40}, 0, 1),
    refri:comida('Lata de refrigerante', '🥤', .35, [1, 2], 2, {sede:18, sono:4}, 0, .3),
    suco:comida('Suco de caixinha', '🧃', .3, [1, 2], 2, {sede:22, fome:4}, .15, .7),
    leite:comida('Caixa de leite', '🥛', 1, [1, 2], 3, {sede:20, fome:10}, .9, 1.4),
    cafe:comida('Café na garrafa', '☕', .6, [1, 2], 3, {sono:18, sede:6}, .1, .5),
    energetico:comida('Energético', '⚡', .3, [1, 2], 3, {sono:26, sede:8}, 0, .3),
    /* ---- enlatados e secos: quase não estragam */
    lata:comida('Feijoada em lata', '🥫', .45, [2, 2], 5, {fome:38}, .02, .8),
    sardinha:comida('Lata de sardinha', '🐟', .2, [2, 1], 4, {fome:22, sede:-4}, .02, 1),
    milho:comida('Milho em lata', '🌽', .3, [1, 2], 3, {fome:20, sede:8}, .02, .7),
    biscoito:comida('Pacote de biscoito', '🍪', .2, [2, 1], 2, {fome:16, sede:-6}, .15, .5),
    rapadura:comida('Rapadura', '🟫', .25, [2, 1], 3, {fome:20, sono:8, sede:-8}, .04, .4),
    doce:comida('Pote de doce de leite', '🍯', .45, [2, 2], 4, {fome:18, sono:6, sede:-4}, .15, .8),
    chocolate:comida('Barra de chocolate', '🍫', .1, [1, 1], 3, {fome:12, sono:12}, .1, .5),
    /* ---- frescos: estragam */
    pao:comida('Pão', '🍞', .3, [2, 1], 2, {fome:18, sede:-3}, .8, 1),
    pao_queijo:comida('Pão de queijo', '🧀', .15, [1, 1], 2, {fome:16}, 1.1, 1),
    queijo:comida('Queijo curado', '🧀', .5, [2, 2], 5, {fome:28, sede:-5}, .4, .9),
    ovo:comida('Ovo cozido', '🥚', .06, [1, 1], 2, {fome:12}, 1, 1.5),
    fruta:comida('Maçã', '🍎', .2, [1, 1], 2, {fome:12, sede:8}, 1, .8),
    banana:comida('Banana', '🍌', .15, [1, 1], 2, {fome:15, sede:4}, 1.4, .8, 'nas bananeiras e pelo chão'),
    manga:comida('Manga', '🥭', .35, [1, 1], 2, {fome:16, sede:14}, 1.2, .9, 'nas mangueiras'),
    laranja:comida('Laranja', '🍊', .25, [1, 1], 2, {fome:10, sede:18}, .7, .7),
    goiaba:comida('Goiaba', '🍈', .2, [1, 1], 2, {fome:13, sede:10}, 1.2, .9, 'nos arbustos e pelo chão'),
    carne:comida('Carne seca', '🥓', .35, [2, 1], 6, {fome:30, sede:-12}, .15, 1.1),
    linguica:comida('Linguiça defumada', '🌭', .35, [2, 1], 5, {fome:32, sede:-10}, .5, 1.4),
    carne_crua:comida('Carne crua', '🥩', .8, [2, 2], 3, {fome:16, sede:-6}, 1.8, 3.2, 'caçando animais; asse na fogueira'),
    carne_assada:comida('Carne assada', '🍖', .6, [2, 2], 7, {fome:45, sede:-6}, .7, .8, 'assando carne crua na fogueira'),
    /* ---- remédios e curativos */
    bandagem:{nome:'Bandagem', icone:'🩹', peso:.1, t:[1, 1], junta:5, valor:4, usa:{vida:22}, onde:'fabricada de pano, ou em corpos'},
    kit:{nome:'Kit de socorro', icone:'⛑', peso:.7, t:[3, 2], junta:1, valor:18, usa:{vida:55}},
    remedio:{nome:'Remédio', icone:'💊', peso:.1, t:[1, 1], junta:5, valor:14, tratamento:240, onde:'raro pelo chão e em corpos; na comunidade'},
    cha:{nome:'Chá de ervas', icone:'🍵', peso:.5, t:[1, 2], junta:1, valor:8, tratamento:420, onde:'fabricado com ervas e uma garrafa vazia'},
    municao:{nome:'Munição de pistola', icone:'•', peso:.02, t:[1, 1], junta:30, valor:15},
    /* ---- matérias-primas */
    galho:material('Galho', '🌿', .4, [1, 3], 5, 1, 'nos arbustos (E) e em árvore derrubada'),
    pedra:material('Pedra', '🪨', .6, [1, 1], 5, 1, 'pelo chão e nos montes de entulho'),
    pano:material('Pano', '🧵', .15, [2, 1], 8, 1, 'rasgando roupas, em sacos, caixas e corpos'),
    linha:material('Linha', '🧶', .05, [1, 1], 10, 1, 'desfiando pano ou no capim alto'),
    couro:material('Couro', '🟤', .6, [2, 2], 5, 4, 'caçando animais; desmontando botas e cintos'),
    sucata:material('Sucata', '⚙', .8, [2, 2], 4, 3, 'latões, entulho, carros e latas vazias'),
    plastico:material('Plástico', '♳', .2, [2, 1], 8, 1, 'sacos e latões de lixo, carros'),
    borracha:material('Borracha', '⬛', .4, [2, 1], 5, 2, 'carros (com pé de cabra, machadinha ou marreta)'),
    corda:material('Rolo de corda', '➰', .6, [2, 2], 2, 5, 'fabricada de pano, ou achada'),
    pregos:material('Punhado de pregos', '📌', .2, [1, 1], 10, 2, 'caixas e entulho'),
    fita:material('Rolo de fita', '⭕', .1, [1, 1], 5, 2, 'latões de lixo, corpos e pelo chão'),
    sementes:material('Saquinho de sementes', '🌱', .05, [1, 1], 10, 3, 'pelo chão e em caixas'),
    ervas:material('Ervas', '🍃', .05, [1, 1], 10, 2, 'nos canteiros de flores do mato (E)'),
    eletronico:material('Peças eletrônicas', '🔌', .15, [1, 1], 8, 4, 'desmontando rádios; em carros'),
    pilha:material('Pilhas', '🔋', .15, [1, 1], 8, 3, 'latões de lixo, corpos e rádios'),
    lata_vazia:material('Lata vazia', '🗑', .06, [1, 1], 6, 1, 'depois de comer ou beber; no lixo'),
    garrafa_vazia:material('Garrafa vazia', '🍾', .1, [1, 2], 3, 1, 'depois de beber; no lixo'),
    gordura:material('Gordura', '🧈', .5, [2, 1], 5, 2, 'caçando animais'),
    carvao:material('Carvão', '◼', .3, [1, 1], 10, 2, 'queimando galhos na fogueira'),
    graveto:material('Graveto', '🥢', .1, [1, 2], 12, 1, 'cortando tábua no cavalete de serra'),
    minerio_ferro:material('Minério de ferro', '🟤', 1.1, [1, 1], 5, 4, 'nas pedras com veio laranja, com a picareta'),
    minerio_cobre:material('Minério de cobre', '🟠', 1, [1, 1], 5, 4, 'nas pedras com veio azulado, com a picareta'),
    barra_ferro:material('Barra de ferro', '▬', 1.4, [2, 1], 5, 12, 'na fornalha, com minério e combustível'),
    barra_cobre:material('Barra de cobre', '▬', 1.3, [2, 1], 5, 12, 'na fornalha, com minério e combustível'),
    combustivel:material('Combustível', '⛽', .9, [2, 2], 3, 10, 'rendendo gordura na fogueira'),
    peca:material('Peça de motor', '🔩', 3, [3, 3], 1, 16, 'em carros ou em missões'),
    /* ---- coisas que se montam no chão */
    fogueira:{nome:'Fogueira (para montar)', icone:'🔥', peso:2.5, t:[3, 3], junta:1, valor:5, monta:'fogueira'},
    gerador:{nome:'Gerador improvisado', icone:'🔧', peso:12, t:[5, 4], junta:1, valor:80, monta:'gerador'},
    lampada:{nome:'Lâmpada com poste', icone:'💡', peso:1.5, t:[2, 3], junta:1, valor:14, monta:'lampada'},
    alarme:{nome:'Alarme com sensor', icone:'🚨', peso:1.2, t:[2, 2], junta:1, valor:30, monta:'alarme'},
    /* ---- as torretas: o embaralhador de sinal e o chip de cada facção (o que cada um faz está em torretas.js) */
    embaralhador:{nome:'Embaralhador de sinal', icone:'📡', peso:.6, t:[2, 2], junta:1, valor:45, embaralha:true, onde:'fabricado, com a habilidade de eletrônica'},
    ...Object.fromEntries(Object.entries({mandu:['da Guarda do Mandu', '#D8C79A'], tropeiros:['dos Tropeiros', '#E0A84B'], asfalto:['dos Donos do Asfalto', '#F2C230'], serra:['da Irmandade da Serra', '#E9EDE4'], safra:['da Safra Negra', '#B5652D'], viralatas:['dos Vira-Latas', '#F16A32'], mantiqueira:['da Força Mantiqueira', '#D9C27A']})
      .map(([fac, [de, cor]]) => ['chip_' + fac, {nome:'Chip ' + de, icone:'💾', peso:.02, t:[1, 1], junta:1, valor:25, chip:fac, cor, onde:'no corpo de quem manda nessa facção; às vezes no de um soldado'}])),
    /* ---- outros */
    radio:{nome:'Rádio de mão', icone:'📻', peso:.8, t:[1, 3], junta:1, valor:20},
    /* qual é vem no próprio item: {slot, mod}, as peças de armas-mods.js */
    acessorio:{nome:'Acessório de arma', icone:'🔭', peso:.35, t:[2, 1], junta:1, valor:60, acessorio:true, onde:'bem raro: nos cofres das casas de armas'},
    drone:{nome:'Drone FPV com controle', icone:'🚁', peso:1.4, t:[3, 3], junta:1, valor:90, drone:true, onde:'muito raro: na casa de armas'},
    drone_longo:{nome:'Mini FPV de longo alcance', icone:'🚁', peso:.9, t:[3, 2], junta:1, valor:70, drone:true},
    drone_corrida:{nome:'Mini FPV de corrida', icone:'🚁', peso:.6, t:[2, 2], junta:1, valor:55, drone:true},
    drone_whoop:{nome:'Mini FPV protegido', icone:'🚁', peso:.5, t:[2, 2], junta:1, valor:45, drone:true},
    drone_sucata:{nome:'Mini FPV de sucata', icone:'🚁', peso:.6, t:[2, 2], junta:1, valor:22, drone:true},
    drone_nano:{nome:'Nano drone de palma', icone:'🚁', peso:.1, t:[1, 1], junta:1, valor:25, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_dutos:{nome:'Mini FPV com dutos', icone:'🚁', peso:.6, t:[2, 2], junta:1, valor:55, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_armacao:{nome:'Mini FPV de armação nua', icone:'🚁', peso:.5, t:[2, 2], junta:1, valor:50, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_tres:{nome:'Drone de três hélices', icone:'🚁', peso:.8, t:[3, 3], junta:1, valor:55, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_seis:{nome:'Drone de seis hélices', icone:'🚁', peso:1.8, t:[3, 3], junta:1, valor:95, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_oito:{nome:'Drone de oito hélices', icone:'🚁', peso:2.4, t:[4, 3], junta:1, valor:120, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_bolso:{nome:'Drone dobrável de bolso', icone:'🚁', peso:.35, t:[2, 2], junta:1, valor:85, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_filmagem:{nome:'Drone de filmagem', icone:'🚁', peso:1.5, t:[3, 3], junta:1, valor:110, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_termico:{nome:'Drone com câmera térmica', icone:'🚁', peso:1.4, t:[3, 3], junta:1, valor:140, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_noturno:{nome:'Drone noturno', icone:'🚁', peso:.8, t:[3, 2], junta:1, valor:90, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_holofote:{nome:'Drone com holofote', icone:'🚁', peso:1.6, t:[3, 3], junta:1, valor:85, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_resgate:{nome:'Drone de resgate', icone:'🚁', peso:2.2, t:[4, 3], junta:1, valor:105, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_mapeador:{nome:'Drone mapeador', icone:'🚁', peso:1.9, t:[4, 3], junta:1, valor:150, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_militar:{nome:'Drone de reconhecimento militar', icone:'🚁', peso:1.7, t:[3, 3], junta:1, valor:180, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_vigilancia:{nome:'Drone de vigilância', icone:'🚁', peso:1.6, t:[3, 3], junta:1, valor:100, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_gaiola:{nome:'Drone em gaiola redonda', icone:'🚁', peso:.7, t:[3, 3], junta:1, valor:70, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_brinquedo:{nome:'Drone de brinquedo', icone:'🚁', peso:.3, t:[2, 2], junta:1, valor:15, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_vassoura:{nome:'Drone de cabo de vassoura', icone:'🚁', peso:1.1, t:[3, 3], junta:1, valor:20, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_cano:{nome:'Drone de cano plástico', icone:'🚁', peso:1.3, t:[4, 3], junta:1, valor:30, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    drone_asa:{nome:'Drone com asas', icone:'🚁', peso:1.2, t:[4, 2], junta:1, valor:160, drone:true, onde:'por enquanto só no Criativo e na lista de teste'},
    galao:{nome:'Galão d’água cheio', icone:'🛢', peso:5, t:[3, 4], junta:1, valor:10},
    caixa:missao('Caixa lacrada', '📦', 2, [3, 3]), carta:missao('Carta', '✉', .02, [1, 1]), caderno:missao('Caderno de contas', '📓', .3, [2, 2]),
    mapa:missao('Mapa riscado', '🗺', .05, [1, 2]), gravador:missao('Gravador com fita', '📼', .4, [2, 2]),
    livro:{nome:'Livro', icone:'📕', peso:.5, t:[2, 2], junta:1, valor:40},
    arma:{nome:'Arma', icone:'🔨', peso:1.5, t:[2, 5], junta:1, valor:8},
    peca_de_roupa:{nome:'Roupa', icone:'👕', peso:.8, t:[3, 3], junta:1, valor:5},
  };
  const ICONE_DA_PECA = {camisa:'👕', calca:'👖', calcado:'🥾', cabeca:'🪖', rosto:'😷', colete:'🦺', mochila:'🎒', cinto:'🧷', coxa:'👝', luvas:'🧤', joelhos:'🛡', cotovelos:'🛡'};
  const VALOR_DA_PECA = {mochila:14, colete:18, camisa:5, calca:5, calcado:6, cabeca:6, rosto:2, cinto:5, coxa:4, luvas:3, joelhos:3, cotovelos:3};
  const def = i => i.tipo === 'peca' ? {...CAT.peca_de_roupa, icone:ICONE_DA_PECA[i.slot] || '👕', valor:VALOR_DA_PECA[i.slot] || 4} : CAT[i.tipo] || {nome:i.tipo, icone:'?', peso:.5, t:[1, 1], junta:1, valor:0};
  const icone = i => i.tipo === 'arma' ? (/machad/.test(i.arma) ? '🪓' : /faca|canivete|facao/.test(i.arma) ? '🔪' : ARMAS[i.arma]?.tipo === 'militar' || ARMAS[i.arma]?.tipo === 'gambiarra' ? '🔫' : '🏏') : def(i).icone;

  /* peso e tamanho das armas; as que não estão aqui usam o do tipo */
  const PESO_ARMA = {picareta:2.6, faca_combate:.4, faca_amarrada:.4, facao:.9, machadinha:1.3, machado_placa:2.6, taco_pregos:1.4, pe_de_cabra:2.2, marreta:4.5, lanca:1.3, forcado:2.2, arco:.9, besta:2.4, estilingue:.2, pistola:1.1};
  const TAMANHO_ARMA = {picareta:[2, 5], faca_combate:[1, 3], faca_amarrada:[1, 3], facao:[1, 5], machadinha:[2, 4], machado_placa:[2, 5], taco_pregos:[1, 6], pe_de_cabra:[1, 5], marreta:[2, 6], lanca:[1, 8], forcado:[2, 8], estilingue:[2, 2], pistola:[3, 2]};
  function pesoDaArma(id){
    if (PESO_ARMA[id] !== undefined) return PESO_ARMA[id];
    if (typeof ARMAS_NOVAS === 'object' && ARMAS_NOVAS[id]) return ARMAS_NOVAS[id].peso;
    const A = typeof ARMAS === 'object' && ARMAS[id];
    return !A ? 1.5 : A.longa === true ? 3.6 : A.tipo === 'militar' || A.tipo === 'gambiarra' ? 2 : 1.5;
  }
  function tamanho(i){
    if (i.tipo === 'peca') return Pecas.TAMANHO[i.slot] || [2, 2];
    if (i.tipo === 'arma'){ const A = ARMAS[i.arma]; return TAMANHO_ARMA[i.arma] || (typeof ARMAS_NOVAS === 'object' && ARMAS_NOVAS[i.arma]?.mochila) || (A?.longa === true || A?.vertical ? [2, 8] : A?.tipo === 'militar' || A?.tipo === 'gambiarra' ? [3, 2] : [2, 5]); }
    return def(i).t;
  }
  const junta = i => i.tipo === 'arma' || i.tipo === 'peca' || i.tipo === 'livro' ? 1 : def(i).junta;
  const nome = i => i.tipo === 'arma' ? (ARMAS[i.arma]?.nome || i.arma) + (i.balas !== undefined ? ' (' + i.balas + ' balas)' : '')
    : i.tipo === 'peca' ? Pecas.nome(i) : i.tipo === 'livro' ? 'Livro: ' + (i.titulo || 'sem capa') : i.tipo === 'acessorio' && typeof MODS_ARMA === 'object' && MODS_ARMA?.[i.slot]?.[i.mod] ? MODS_ARMA[i.slot][i.mod].nome : i.rotulo || def(i).nome;
  const pesoUm = i => i.tipo === 'arma' ? pesoDaArma(i.arma) : i.tipo === 'peca' ? Pecas.peso(i) : i.peso ?? def(i).peso;
  /* o peso conta o que está dentro */
  const peso = i => pesoUm(i) * (i.n || 1) + (i.carga || []).reduce((s, x) => s + peso(x), 0);
  const valorUm = i => def(i).valor || 0;
  /* o estado da comida: o nome da faixa e a cor */
  const estadoDe = pct => pct >= 75 ? ['boa', '#35c768'] : pct >= 50 ? ['passando', '#b9d23c'] : pct >= 25 ? ['ruim', '#e8a21e'] : ['estragada', '#e0453a'];
  /* o estado com que uma comida aparece pelo mundo: o enlatado quase sempre bom, o fresco de todo jeito */
  function pctAchado(tipo){
    const d = CAT[tipo]; if (!d?.comida) return undefined;
    const pior = d.estraga >= .7 ? 8 : d.estraga >= .1 ? 30 : 55;
    return Math.round(pior + Math.pow(Math.random(), .8) * (100 - pior));
  }
  /* um item novo, pronto para uso */
  const novo = (tipo, mais = {}) => ({tipo, n:1, ...(CAT[tipo]?.comida ? {pct:100} : {}), ...mais});

  /* ---------------------------------------------------------------- o desenho: caixas [x, y, z, largura, altura, fundo, cor]
     x e z são o meio da caixa e y é a base. Nada redondo e nada com faces no mesmo lugar. */
  const garrafa = (cor, rotulo = '#E9E7DD') => [[0, 0, 0, .09, .17, .09, cor], [0, .17, 0, .06, .03, .06, cor], [0, .2, 0, .04, .045, .04, '#E8E6E0'], [0, .06, 0, .096, .05, .096, rotulo]];
  const lata = (cor, faixa) => [[0, 0, 0, .09, .008, .09, '#B9BCC0'], [0, .008, 0, .082, .114, .082, cor], [0, .045, 0, .088, .04, .088, faixa], [0, .122, 0, .09, .008, .09, '#B9BCC0'], [.012, .13, 0, .03, .006, .016, '#8E9297']];
  const lataBaixa = (cor, faixa) => [[0, 0, 0, .18, .008, .12, '#B9BCC0'], [0, .008, 0, .17, .036, .11, cor], [0, .016, 0, .176, .018, .116, faixa], [0, .044, 0, .18, .008, .12, '#B9BCC0'], [.04, .052, 0, .05, .006, .02, '#8E9297']];
  const caixinha = (cor, faixa) => [[0, 0, 0, .08, .18, .07, cor], [0, .05, 0, .086, .07, .076, faixa], [0, .18, 0, .082, .02, .03, cor], [.02, .2, 0, .012, .04, .012, '#E9E7DD']];
  const fruta = (cor, topo) => [[0, 0, 0, .09, .08, .09, cor], [0, .08, 0, .06, .02, .06, topo], [0, .1, 0, .012, .03, .012, '#4E351E'], [.025, .112, 0, .03, .008, .018, '#4B7A3A']];
  const pedaco = (c1, c2) => [[0, 0, 0, .2, .05, .13, c1], [-.02, .05, .01, .15, .04, .1, c2], [.05, .09, -.01, .05, .012, .05, c1]];
  const FORMAS = {
    montao:[[0, 0, -.12, 1.2, .05, .16, '#8a6136'], [.04, 0, .12, 1.15, .05, .16, '#ad8150'], [-.03, .05, -.02, 1.18, .05, .16, '#ad8150'], [0, .1, .06, 1.1, .05, .15, '#8a6136'], [.3, .15, .06, .1, .012, .17, '#E8B81E']],
    refri:lata('#B8352C', '#E9E7DD'), energetico:lata('#26262A', '#C8E02A'), milho:lata('#C9A23A', '#4B7A3A'), lata:lata('#7E838A', '#C98A2E'), lata_vazia:[[0, 0, 0, .13, .085, .085, '#8E9297'], [.068, .008, 0, .006, .069, .069, '#3a3d42'], [-.02, .085, 0, .05, .006, .05, '#6C7078']],
    sardinha:lataBaixa('#2E5C99', '#E9E7DD'), agua:garrafa('#5C8CC0'), garrafa_vazia:garrafa('#A9C4C9', '#8FA8AD'), cafe:[[0, 0, 0, .1, .2, .1, '#4A2E1C'], [0, .2, 0, .07, .035, .07, '#26262A'], [.07, .06, 0, .02, .09, .03, '#26262A']], cha:garrafa('#6A7A3A', '#D9D2B8'),
    suco:caixinha('#E8741E', '#F1F1EC'), leite:caixinha('#F1F1EC', '#2E7BC4'),
    biscoito:[[0, 0, 0, .2, .05, .08, '#C9302C'], [.105, .006, 0, .012, .038, .076, '#E9E4D4'], [-.02, .05, 0, .09, .006, .05, '#F5C518']], rapadura:pedaco('#7A4A1E', '#8E5A28'), chocolate:[[0, 0, 0, .13, .025, .07, '#4A2A16'], [-.02, .025, 0, .08, .006, .074, '#8E2F28']],
    doce:[[0, 0, 0, .11, .11, .11, '#B8763A'], [0, .11, 0, .118, .028, .118, '#E9E4D4'], [0, .03, .058, .07, .05, .004, '#F0EBD8']],
    pao:[[0, 0, 0, .2, .06, .11, '#B07A3C'], [0, .06, 0, .17, .035, .09, '#C99452'], [-.04, .095, 0, .02, .006, .07, '#E2C07E'], [.04, .095, 0, .02, .006, .07, '#E2C07E']], pao_queijo:[[0, 0, 0, .08, .05, .08, '#D9AC58'], [0, .05, 0, .055, .02, .055, '#E8C478']],
    queijo:[[0, 0, 0, .18, .07, .14, '#E2C25A'], [0, .07, 0, .17, .012, .13, '#EFD67E'], [.092, .02, .02, .006, .02, .03, '#B89A3A']], ovo:[[0, 0, 0, .07, .05, .055, '#EDE6D4'], [0, .05, 0, .045, .018, .04, '#F5F0E2']],
    fruta:fruta('#B0362C', '#C0462E'), laranja:fruta('#E8741E', '#F08A32'), goiaba:fruta('#8CA43A', '#A4BC4A'), manga:fruta('#D9902A', '#B8452C'),
    banana:[[0, 0, 0, .16, .035, .035, '#E8C428'], [-.095, .018, 0, .035, .035, .032, '#D9B41E'], [.095, .018, 0, .035, .035, .032, '#D9B41E'], [-.118, .045, 0, .014, .02, .016, '#4E351E']],
    carne:pedaco('#6E2F22', '#8A4030'), linguica:[[0, 0, -.025, .22, .045, .045, '#7A3020'], [0, 0, .03, .2, .045, .045, '#8E3A26'], [-.12, .008, -.025, .016, .028, .028, '#C2A877']],
    carne_crua:pedaco('#A8262A', '#C94A46'), carne_assada:pedaco('#5A2E16', '#7E4420'),
    bandagem:[[0, 0, 0, .1, .05, .08, '#E9E4D4'], [0, .05, 0, .075, .012, .06, '#D8D0BA'], [.052, .014, 0, .008, .022, .05, '#B8352C']],
    remedio:[[0, 0, 0, .06, .09, .06, '#8A5A24'], [0, .09, 0, .05, .02, .05, '#E9E7DD'], [0, .02, .031, .04, .04, .004, '#E9E7DD']],
    kit:[[0, 0, 0, .26, .13, .18, '#B8352C'], [0, .13, 0, .15, .008, .05, '#F0EEE6'], [0, .138, 0, .05, .006, .13, '#F0EEE6'], [0, .144, 0, .12, .025, .025, '#26262A']],
    municao:[[0, 0, 0, .11, .06, .075, '#6B5A2E'], [-.025, .06, 0, .018, .028, .018, '#C9A23A'], [.005, .06, 0, .018, .028, .018, '#C9A23A'], [.035, .06, 0, .018, .028, .018, '#C9A23A']],
    galho:[[0, 0, 0, .05, .045, .52, '#5E442F'], [.045, .006, .1, .1, .032, .035, '#4C3626'], [-.04, .006, -.12, .09, .03, .03, '#4C3626'], [.09, .014, .13, .04, .008, .07, '#4B7A3A']],
    pedra:[[0, 0, 0, .13, .06, .11, '#827E76'], [-.015, .06, .01, .08, .035, .07, '#96928A'], [.085, 0, .045, .05, .035, .05, '#6E6A63']],
    sucata:[[0, 0, 0, .24, .035, .16, '#6C7078'], [-.05, .035, .02, .1, .05, .08, '#8A4A24'], [.07, .035, -.03, .05, .09, .05, '#4D5661'], [.02, .035, .05, .14, .018, .025, '#9AA0A8']],
    pano:[[0, 0, 0, .22, .035, .17, '#C9C2AE'], [.01, .035, -.01, .19, .03, .14, '#B7AF98'], [-.01, .065, .01, .15, .022, .11, '#D6D0BE']],
    linha:[[0, 0, 0, .07, .016, .07, '#8A6136'], [0, .016, 0, .045, .05, .045, '#D9D2B8'], [0, .066, 0, .07, .016, .07, '#8A6136']],
    couro:[[0, 0, 0, .24, .022, .19, '#8A5A32'], [.02, .022, -.01, .19, .018, .14, '#9E6C40'], [-.13, 0, .06, .04, .018, .05, '#7A4E2A'], [.13, 0, -.06, .04, .018, .05, '#7A4E2A']],
    plastico:[[0, 0, 0, .19, .03, .14, '#6AA8B4'], [-.03, .03, .01, .1, .04, .09, '#8AC0CA'], [.05, .03, -.03, .06, .022, .06, '#E9E7DD']],
    borracha:[[0, 0, 0, .24, .06, .06, '#1c1c1e'], [.09, 0, .07, .06, .06, .08, '#26262a'], [-.09, 0, .07, .06, .06, .08, '#26262a']],
    corda:[[0, 0, 0, .24, .04, .06, '#C2A877'], [0, 0, .14, .24, .04, .06, '#C2A877'], [-.09, 0, .07, .06, .04, .08, '#B0956A'], [.09, 0, .07, .06, .04, .08, '#B0956A'], [0, .04, .07, .06, .02, .2, '#8F7850']],
    pregos:[[0, 0, 0, .13, .05, .09, '#5E442F'], [-.03, .05, -.01, .012, .06, .012, '#B9BCC0'], [.01, .05, .02, .012, .05, .012, '#9AA0A8'], [.035, .05, -.02, .012, .045, .012, '#B9BCC0']],
    fita:[[0, 0, -.045, .12, .035, .03, '#9AA0A8'], [0, 0, .045, .12, .035, .03, '#9AA0A8'], [-.045, 0, 0, .03, .035, .06, '#8E9297'], [.045, 0, 0, .03, .035, .06, '#8E9297']],
    sementes:[[0, 0, 0, .11, .11, .07, '#B79F74'], [0, .11, 0, .075, .035, .05, '#9C855E'], [0, .03, .037, .05, .05, .004, '#4B7A3A']],
    ervas:[[0, 0, 0, .12, .025, .1, '#3F7A2E'], [-.02, .025, .01, .08, .025, .06, '#5C9A3C'], [.04, .025, -.025, .04, .03, .04, '#66A044'], [-.01, .05, .01, .03, .012, .03, '#E8E06A']],
    eletronico:[[0, 0, 0, .14, .012, .1, '#2F6E4F'], [-.03, .012, 0, .045, .022, .045, '#17171A'], [.035, .012, -.02, .022, .035, .022, '#365CE6'], [.035, .012, .025, .03, .014, .018, '#C9A23A']],
    pilha:[-.035, .035].flatMap(x => [[x, 0, 0, .045, .045, .11, '#26262A'], [x, .006, .062, .022, .022, .014, '#C9A23A']]),
    gordura:[[0, 0, 0, .18, .06, .12, '#E9DDB4'], [.02, .06, -.01, .12, .035, .08, '#F3EACB'], [-.05, .06, .03, .04, .018, .04, '#D8C894']],
    graveto:[[0, 0, 0, .026, .024, .3, '#A87C4A'], [.045, .002, .03, .024, .022, .27, '#8A6136'], [-.04, .003, -.02, .022, .022, .29, '#B58A55'], [0, .026, .01, .022, .02, .24, '#A87C4A'], [.005, 0, 0, .13, .052, .028, '#4C3626']],
    minerio_ferro:[[0, 0, 0, .13, .085, .11, '#6E6A63'], [.02, .06, .01, .07, .05, .06, '#B0632E'], [-.05, .02, .045, .05, .04, .04, '#8A4A24'], [.07, .012, -.03, .035, .04, .05, '#C9793A']],
    minerio_cobre:[[0, 0, 0, .13, .085, .11, '#6E6A63'], [.02, .06, .01, .07, .05, .06, '#3E8C86'], [-.05, .02, .045, .05, .04, .04, '#B9733F'], [.07, .012, -.03, .035, .04, .05, '#4FA79C']],
    barra_ferro:[[0, 0, 0, .22, .045, .09, '#7C828B'], [0, .045, 0, .19, .028, .07, '#9AA0A8'], [-.04, .074, -.005, .07, .006, .035, '#C4C9D0']],
    barra_cobre:[[0, 0, 0, .22, .045, .09, '#9E5E32'], [0, .045, 0, .19, .028, .07, '#B9733F'], [-.04, .074, -.005, .07, .006, .035, '#E0A070']],
    carvao:[[0, 0, 0, .08, .055, .07, '#1a1816'], [.07, 0, .035, .06, .04, .06, '#26231f'], [-.06, 0, .04, .055, .045, .05, '#201d1a']],
    combustivel:[[0, 0, 0, .2, .24, .1, '#B8352C'], [-.05, .24, 0, .07, .035, .05, '#8E2820'], [.055, .24, 0, .035, .06, .035, '#26262A'], [0, .08, .054, .12, .08, .006, '#F5C518']],
    fogueira:[[-.12, 0, -.12, .1, .07, .1, '#827E76'], [.12, 0, -.12, .1, .07, .1, '#827E76'], [-.12, 0, .12, .1, .07, .1, '#827E76'], [.12, 0, .12, .1, .07, .1, '#827E76'], [0, 0, 0, .36, .06, .07, '#4C3626'], [0, .06, 0, .07, .06, .36, '#5E442F']],
    gerador:[[0, 0, 0, .55, .06, .36, '#26262A'], [-.1, .06, 0, .3, .26, .3, '#C9302C'], [.16, .06, 0, .18, .18, .26, '#6C7078'], [-.1, .32, 0, .2, .07, .2, '#8E9297'], [.2, .24, .05, .05, .2, .05, '#17171A']],
    lampada:[[0, 0, 0, .16, .04, .16, '#4D5661'], [0, .04, 0, .045, .5, .045, '#6C7078'], [0, .54, 0, .14, .11, .14, '#F5E7A0'], [0, .65, 0, .18, .03, .18, '#26262A']],
    alarme:[[0, 0, 0, .22, .12, .16, '#3a3d42'], [0, .12, 0, .1, .06, .1, '#E0453A'], [0, .03, .083, .1, .05, .006, '#17171A'], [.08, .12, -.04, .012, .18, .012, '#9AA0A8']],
    drone:[[0, .02, 0, .13, .05, .17, '#20262D'], [0, .07, .01, .08, .018, .09, '#365CE6'], [0, .025, .095, .05, .04, .02, '#101216'],
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => [[a * .09, .035, b * .1, .07, .022, .05, '#3A3D45'], [a * .14, .035, b * .15, .05, .045, .05, '#101216'], [a * .14, .081, b * .15, .15, .008, .026, '#9AA0A8']]),
      [.25, 0, 0, .15, .045, .1, '#2B3038'], [.25, .046, .02, .07, .008, .04, '#28B8F2']],
    radio:[[0, 0, 0, .09, .18, .05, '#2F3A2A'], [.025, .18, 0, .012, .09, .012, '#17171A'], [0, .02, .027, .065, .065, .004, '#17171A'], [-.015, .115, .027, .04, .035, .004, '#8FD06A']],
    peca:[[0, 0, 0, .3, .12, .22, '#4D5661'], [-.08, .12, 0, .09, .08, .09, '#6C7078'], [.08, .12, 0, .09, .08, .09, '#6C7078'], [0, .04, .13, .12, .06, .04, '#8A4A24']],
    galao:[[0, 0, 0, .28, .38, .16, '#3A6EA5'], [-.07, .38, 0, .09, .04, .09, '#2F5A88'], [.06, .38, 0, .1, .05, .04, '#2F5A88']],
    caixa:[[0, 0, 0, .34, .22, .26, '#8A6136'], [0, .22, 0, .35, .012, .06, '#4B3A22'], [0, 0, 0, .06, .221, .264, '#4B3A22'], [.09, .1, .134, .08, .05, .004, '#E9E4D4']],
    carta:[[0, 0, 0, .18, .008, .12, '#EDE6CF'], [0, .008, 0, .04, .005, .035, '#B8352C']],
    caderno:[[0, 0, 0, .17, .014, .23, '#5E3A22'], [.004, .014, 0, .155, .022, .215, '#E7E0C8'], [0, .036, 0, .17, .014, .23, '#6E4628'], [.045, .05, 0, .025, .005, .232, '#26262A']],
    mapa:[[0, 0, 0, .26, .006, .19, '#DCCB9C'], [-.03, .006, .01, .12, .003, .012, '#B8352C'], [.05, .006, -.03, .012, .003, .08, '#3A6EA5']],
    gravador:[[0, 0, 0, .2, .06, .13, '#26262A'], [-.045, .06, 0, .05, .008, .05, '#9AA0A8'], [.045, .06, 0, .05, .008, .05, '#9AA0A8'], [0, .06, .048, .12, .006, .016, '#B8352C']],
    acessorio:[[0, 0, 0, .22, .012, .1, '#4C3626'], [-.045, .012, 0, .07, .028, .05, '#26282D'], [-.045, .04, 0, .045, .035, .042, '#17181A'], [.05, .012, 0, .09, .035, .036, '#3A3D45'], [.1, .016, 0, .012, .028, .03, '#2B3A42']],
    livro:[[0, 0, 0, .18, .016, .24, '#8E2F28'], [.005, .016, 0, .165, .04, .225, '#E7E0C8'], [0, .056, 0, .18, .016, .24, '#A23A31'], [0, .072, -.04, .11, .005, .05, '#E8B81E']],
  };
  /* os mini drones no chão: o corpo, quatro braços com hélice e o controle ao lado */
  const miniDrone = (corpo, helice) => [[0, .012, 0, .05, .03, .075, corpo], [0, .043, -.005, .035, .018, .045, '#3A3D45'], [0, .018, .044, .026, .02, .012, '#67D5FF'],
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => [[a * .048, .018, b * .028, .044, .012, .016, '#1E2228'], [a * .082, .016, b * .034, .022, .032, .022, '#101216'], [a * .082, .049, b * .034, .06, .006, .014, helice]]),
    [.21, 0, 0, .12, .035, .08, '#2B3038'], [.21, .036, .015, .055, .008, .032, '#28B8F2']];
  Object.assign(FORMAS, {drone_longo:miniDrone('#3C424C', '#E8ECF0'), drone_corrida:miniDrone('#26282E', '#F16A32'), drone_whoop:miniDrone('#365CE6', '#E8ECF0'), drone_sucata:miniDrone('#949A9E', '#E63A2C')});
  /* os outros drones no chão: o mesmo desenho em outro tamanho e cor, com o que cada um tem de diferente. k = tamanho */
  const droneNoChao = (corpo, helice, k = 1, mais = []) => [...miniDrone(corpo, helice).slice(0, -2).map(([x, y, z, w, h, d, cor]) => [x * k, y * k, z * k, w * k, h * k, d * k, cor]),
    ...mais, [.12 + .09 * k, 0, 0, .12, .035, .08, '#2B3038'], [.12 + .09 * k, .036, .015, .055, .008, .032, '#28B8F2']];
  const aros = (k, cor) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => [[-1, 1].map(s => [a * .082 * k, .04 * k, (b * .034 + s * .034) * k, .072 * k, .014 * k, .006 * k, cor]), [-1, 1].map(s => [(a * .082 + s * .034) * k, .04 * k, b * .034 * k, .006 * k, .014 * k, .062 * k, cor])].flat());
  Object.assign(FORMAS, {
    drone_nano:droneNoChao('#E8ECF0', '#9ADB3C', .55), drone_dutos:droneNoChao('#353D46', '#67D5FF', 1.05, aros(1.05, '#F16A32')), drone_armacao:droneNoChao('#16191E', '#8052C4', 1.1),
    drone_tres:droneNoChao('#16191E', '#52E49E', 1.4), drone_seis:droneNoChao('#E8ECF0', '#F2C230', 1.5, [[0, .022, .12, .03, .012, .06, '#232A31'], [0, .022, -.12, .03, .012, .06, '#232A31']]),
    drone_oito:droneNoChao('#232A31', '#FF402D', 1.7, [[0, .09, 0, .09, .03, .1, '#353D46']]), drone_bolso:droneNoChao('#6E767F', '#232A31', 1.15), drone_filmagem:droneNoChao('#E8ECF0', '#353D46', 1.55, [[0, 0, .085, .03, .03, .03, '#232A31']]),
    drone_termico:droneNoChao('#F16A32', '#191E24', 1.45, [[-.014, 0, .082, .026, .026, .026, '#28B8F2'], [.016, 0, .082, .026, .026, .026, '#E0457A']]), drone_noturno:droneNoChao('#121614', '#20261F', 1.25, aros(1.25, '#2A9A66')),
    drone_holofote:droneNoChao('#191E24', '#F2C230', 1.45, [[0, 0, .09, .07, .06, .05, '#353D46'], [0, .008, .117, .05, .044, .008, '#FFF3C4']]), drone_resgate:droneNoChao('#FF402D', '#E8ECF0', 1.65, [[0, .075, 0, .075, .006, .022, '#E8ECF0'], [0, .076, 0, .022, .006, .075, '#E8ECF0']]),
    drone_mapeador:droneNoChao('#B8C0C8', '#4FB0F0', 1.55, [[0, .07, 0, .06, .04, .06, '#191E24']]), drone_militar:droneNoChao('#4E573C', '#20261F', 1.45), drone_vigilancia:droneNoChao('#1E3258', '#E8ECF0', 1.45, [[-.018, .075, 0, .03, .018, .02, '#FF402D'], [.018, .075, 0, .03, .018, .02, '#4FB0F0']]),
    drone_gaiola:droneNoChao('#353D46', '#F16A32', .8, [[0, .2, 0, .2, .008, .012, '#F16A32'], [0, .1, .105, .2, .012, .008, '#5F6B77'], [0, .1, -.105, .2, .012, .008, '#5F6B77'], [-.105, .004, 0, .008, .2, .012, '#5F6B77'], [.105, .004, 0, .008, .2, .012, '#5F6B77']]),
    drone_brinquedo:droneNoChao('#E8628E', '#9ADB3C', 1, aros(1, '#4FB0F0')), drone_vassoura:droneNoChao('#A9784A', '#8A5E37', 1.5), drone_cano:droneNoChao('#E4E2D8', '#353D46', 1.6),
    drone_asa:droneNoChao('#E6EAEE', '#F16A32', 1.2, [[0, .03, -.005, .42, .012, .05, '#D8DDE2'], [-.2, .03, -.005, .04, .016, .05, '#F16A32'], [.2, .03, -.005, .04, .016, .05, '#F16A32']]),
  });
  FORMAS.embaralhador = [[0, 0, 0, .12, .074, .07, '#3E4A2E'], [-.042, .074, -.018, .008, .09, .008, '#17171A'], [-.017, .074, -.018, .008, .12, .008, '#17171A'], [.008, .074, -.018, .008, .066, .008, '#17171A'], [-.018, .028, .037, .055, .032, .004, '#6AE89A']];
  for (const [id, I] of Object.entries(CAT)) if (I.chip) FORMAS[id] = [[0, 0, 0, .06, .012, .045, '#17462A'], [0, .012, 0, .03, .008, .026, I.cor], [0, 0, -.029, .05, .008, .01, '#D9B24A']];
  const formaDe = i => i.tipo === 'peca' ? Pecas.forma(i) : FORMAS[i.tipo] || FORMAS.caixa;

  /* ---------------------------------------------------------------- objetos no chão */
  const f = () => NPCCena.ferramentas();
  let chao = [], proximo = 1, semeado = false, apodrece = 0;
  const malhas = new Map();
  /* perto = vale o desenho em voxel fino, para quem tem (comida-voxel.js, remedios-, materiais- e objetos-voxel.js) */
  function malhaDe(i, perto){
    const api = f().api;
    if (perto && typeof ComidaVoxel === 'object' && ComidaVoxel.tem(i.tipo)){
      const fina = 'fino|' + i.tipo;
      /* montar um modelo leva alguns centésimos de segundo: um por quadro; enquanto isso vale o simples */
      if (!malhas.has(fina) && porMontar > 0){ porMontar--; malhas.set(fina, api.malha(ComidaVoxel.quads(i.tipo))); }
      if (malhas.has(fina)) return malhas.get(fina);
    }
    const forma = i.tipo === 'arma' ? null : formaDe(i), chave = i.tipo === 'arma' ? 'arma|' + i.arma : i.tipo === 'peca' ? 'peca|' + JSON.stringify(forma) : i.tipo;
    if (!malhas.has(chave)){
      const q = [];
      if (i.tipo === 'arma' && ARMAS[i.arma]){
        /* a arma deitada: a mesma forma que vai na mão, ao longo de Z */
        const k = ESCALA; let baixo = 1e9; const caixas = [];
        ARMAS[i.arma].desenhar((u0, u1, v0, v1, w0, w1, mat) => { caixas.push([u0, u1, v0, v1, w0, w1, mat]); baixo = Math.min(baixo, v0, v1); });
        for (const [u0, u1, v0, v1, w0, w1, mat] of caixas) api.bloco(q, Math.min(w0, w1) * k, Math.max(w0, w1) * k, (Math.min(v0, v1) - baixo) * k, (Math.max(v0, v1) - baixo) * k, Math.min(u0, u1) * k, Math.max(u0, u1) * k, ARMA_CORES[mat] || mat);
      } else for (const [x, y, z, w, h, d, cor] of forma || FORMAS.caixa) api.bloco(q, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, cor);
      malhas.set(chave, api.malha(q));
    }
    return malhas.get(chave);
  }
  const alturaDoChao = (x, z) => typeof Parkour === 'object' ? Parkour.chaoEm(Cena.CAIXAS, x, z, .35) : 0;
  function largar(item, x, z, mais = {}){
    const o = {n:1, ...item, uid:proximo++, x, z, y:mais.y ?? alturaDoChao(x, z), rot:mais.rot ?? Math.random() * 6.28, aoPegar:mais.aoPegar || null, destaque:!!mais.destaque};
    delete o.gx; delete o.gy; delete o.gr;
    chao.push(o); return o;
  }
  /* solta na frente do jogador, num ponto livre */
  function largarNaFrente(item){
    const j = f().api.jog;
    for (const [d, a] of [[.7, 0], [.7, .6], [.7, -.6], [.5, 1.4], [.5, -1.4], [.35, 3.14]]){
      const x = j.x + Math.sin(j.rumo + a) * (d + Math.random() * .12), z = j.z + Math.cos(j.rumo + a) * (d + Math.random() * .12);
      if (NPCCena.livre(x, z)) return largar(item, x, z);
    }
    return largar(item, j.x, j.z);
  }
  const tirar = o => { const k = chao.indexOf(o); if (k >= 0) chao.splice(k, 1); };
  function perto(x, z, alcance = 1.15){
    let melhor = null, menor = alcance;
    for (const o of chao){ const d = Math.hypot(o.x - x, o.z - z); if (d < menor){ menor = d; melhor = o; } }
    return melhor;
  }
  /* tudo o que está ao alcance das mãos, para a coluna "Perto" do inventário */
  const emVolta = (x, z, raio = 1.9) => chao.filter(o => !o.aoPegar && Math.hypot(o.x - x, o.z - z) < raio).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
  /* o item sem as marcas de quem está no chão */
  const solto = o => { const {uid, x, z, y, rot, aoPegar, destaque, ...item} = o; return item; };
  function pegar(o){
    if (!chao.includes(o) || typeof Inventario !== 'object' || !Inventario) return false;
    /* item de missão: não ocupa lugar nem pesa, quem cuida é o evento */
    if (o.aoPegar){ tirar(o); o.aoPegar(o); f().api.tocar('material', [o.x, .3, o.z], 'nenhum'); return true; }
    const item = solto(o), motivo = Inventario.porQueNaoCabe(item);
    if (motivo){ f().api.aviso(motivo, 1.8); return false; }
    const texto = nome(item), quilos = peso(item), sobrou = Inventario.guardar(item);
    if (sobrou) o.n = sobrou; else tirar(o);
    f().api.tocar('material', [o.x, .3, o.z], 'nenhum'); f().api.aviso('Pegou: ' + texto + ' (' + quilos.toFixed(1).replace('.', ',') + ' kg)', 1.4);
    return true;
  }
  function oferta(e, jogo){
    if (NPCCena.gancho.lenha?.carregando()) return null;
    const o = perto(e.x + Math.sin(jogo.rumo) * .45, e.z + Math.cos(jogo.rumo) * .45) || perto(e.x, e.z, .8);
    if (!o || Math.abs(o.y - (e.y || 0)) > .8) return null;
    return {tipo:'extra', pode:true, texto:'E: pegar ' + nome(o) + (o.n > 1 ? ' ×' + o.n : '') + (o.pct !== undefined ? ' · ' + Math.round(o.pct) + '%' : '') + (o.aoPegar ? '' : ' · ' + peso(o).toFixed(1).replace('.', ',') + ' kg'), faz:() => pegar(o)};
  }

  /* ---------------------------------------------------------------- o que há pelo chão quando a partida começa */
  const SORTEIOS = {
    sobrevivencia:[['galho', 14], ['pedra', 15], ['pano', 12], ['sucata', 9], ['lata_vazia', 5], ['garrafa_vazia', 3], ['plastico', 4], ['fita', 4], ['pregos', 5], ['linha', 3], ['corda', 2], ['pilha', 2], ['sementes', 2],
      ['refri', 6], ['agua', 6], ['lata', 4], ['sardinha', 3], ['milho', 3], ['biscoito', 5], ['rapadura', 2], ['chocolate', 2], ['pao', 4], ['fruta', 5], ['banana', 3], ['laranja', 3], ['goiaba', 2], ['suco', 2], ['leite', 2], ['queijo', 1], ['carne', 2], ['linguica', 1], ['doce', 1], ['cafe', 2], ['energetico', 1], ['bandagem', 3], ['remedio', 1.6]],
  };
  SORTEIOS.criativo = SORTEIOS.sobrevivencia;
  const modo = () => typeof Modo === 'object' ? Modo.atual : 'sobrevivencia';
  function sorteado(){
    const lista = SORTEIOS[modo()]; let a = Math.random() * lista.reduce((s, p) => s + p[1], 0);
    for (const [t, p] of lista) if ((a -= p) <= 0) return t;
    return 'pedra';
  }
  const aoAcaso = () => { const t = sorteado(), pct = pctAchado(t); return {tipo:t, ...(pct !== undefined ? {pct} : {})}; };
  function livrePerto(cx, cz, raio){
    for (let k = 0; k < 40; k++){ const a = Math.random() * 6.28, r = raio * (.35 + Math.random() * .65), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (NPCCena.livre(x, z)) return [x, z]; }
    return [cx, cz];
  }
  function lugarAoAcaso(longeDe, distancia = 3){
    for (let k = 0; k < 60; k++){ const x = (Math.random() * 2 - 1) * (Cena.MEIO - 2), z = (Math.random() * 2 - 1) * (Cena.MEIO - 2); if (NPCCena.livre(x, z) && Math.hypot(x - longeDe.x, z - longeDe.z) >= distancia) return [x, z]; }
    return null;
  }
  /* roupas e equipamentos largados pelo mundo: quem sobrevive precisa achar onde guardar as coisas */
  const ACHADOS = () => [
    Pecas.nova('mochila', {dados:{estilo:'improvisada', cor:'#7A6A4E', camo:false}}), Pecas.nova('mochila', {dados:{estilo:'urbana', cor:'#3E5C86', camo:false}}), Pecas.nova('mochila', {dados:{estilo:'militar', cor:'#4B5340', camo:true}}),
    Pecas.nova('colete', {dados:{estilo:'improvisado', cor:'#5D636B', camo:false}}), Pecas.nova('colete', {dados:{estilo:'transito', cor:'#C8E02A', camo:false}}),
    Pecas.nova('cinto', {dados:{cor:'#55523A'}}), Pecas.nova('coxa', {dados:{cor:'#55523A'}}),
    Pecas.nova('camisa', {estilo:'moletom', cores:{camisa:'#6E4A63', calca:'#2B2D33', calcado:'#F1F1EC', detalhe:'#F1F1EC'}}), Pecas.nova('camisa', {estilo:'sobrevivente', cores:{camisa:'#59503F', calca:'#3B4149', calcado:'#4A3426', detalhe:'#C9C0AC'}}),
    Pecas.nova('calca', {estilo:'sobrevivente', cores:{camisa:'#59503F', calca:'#3B4149', calcado:'#4A3426', detalhe:'#C9C0AC'}}),
    Pecas.nova('calcado', {cor:'#4A3426', bota:true}), Pecas.nova('luvas', {dados:{estilo:'simples', cor:'#39413A'}}),
    Pecas.nova('cabeca', {dados:{estilo:'gorro', cor:'#5F6B45', camo:false}}), Pecas.nova('cabeca', {dados:{estilo:'obra', cor:'#E8B81E', camo:false}}),
  ];
  function semear(){
    if (Cena.nomeDoMapa === 'laboratorio') return;                       /* o laboratório começa limpo */
    const j = f().api.jog;
    const junto = (item, dx, dz) => { const s = Math.sin(j.rumo), c = Math.cos(j.rumo), x = j.x + s * dz - c * dx, z = j.z + c * dz + s * dx; largar(item, ...(NPCCena.livre(x, z) ? [x, z] : livrePerto(j.x, j.z, 2.5)), {rot:.6}); };
    if (modo() === 'criativo'){
      junto({tipo:'arma', arma:'machadinha'}, 1.1, 1.6);
      junto(Pecas.nova('mochila', {dados:{estilo:'militar', cor:'#4B5340', camo:true}}), -1.2, 1.5);
      junto(Pecas.nova('colete', {dados:{estilo:'tatico', cor:'#4B5340', camo:false}}), -2, 1.7);
    } else {
      /* o primeiro passo fica por perto: material para a primeira ferramenta e um pouco de água */
      junto({tipo:'pedra', n:2}, .8, 1.8); junto({tipo:'galho'}, -.7, 2.1); junto({tipo:'pano', n:2}, 1.7, 2.6); junto({tipo:'agua', pct:82}, -1.6, 3);
    }
    for (const peca of ACHADOS()){ const l = lugarAoAcaso(j, 7); if (l) largar(peca, ...l); }
    if (Cena.nomeDoMapa === 'bairro') for (let k = 0; k < 16; k++){
      const l = k < 3 ? livrePerto(j.x, j.z, 8) : lugarAoAcaso(j, 4);
      if (l && NPCCena.livre(...l)) largar({tipo:'montao'}, ...l, {aoPegar:() => { Cena.madeira(3); f().api.aviso('Pegou 3 tábuas (agora são ' + Cena.madeira(0) + ')', 1.4); }});
    }
    const quantos = Math.round(preso(Cena.MEIO * Cena.MEIO / 12, 55, 190));
    for (let k = 0; k < quantos; k++){ const l = lugarAoAcaso(j); if (l) largar(aoAcaso(), ...l); }
  }

  let porMontar = 1;
  const PERTO = 7;                          /* até quantos metros aparece o desenho detalhado: de longe ele não faria diferença e pesaria */
  const MAXIMO_FINOS = 40;                  /* e no máximo quantos de uma vez */
  function desenhar(){
    const api = f().api, j = api.jog;
    porMontar = 1;
    const longe = o => Math.hypot(o.x - j.x, o.z - j.z);
    /* num amontoado, só os mais próximos usam o detalhado */
    const finos = new Set(chao.map(o => [longe(o), o]).filter(p => p[0] < PERTO).sort((a, b) => a[0] - b[0]).slice(0, MAXIMO_FINOS).map(p => p[1]));
    for (const o of chao){
      if (longe(o) > 34) continue;
      api.desenha(malhaDe(o, finos.has(o)), api.matriz([o.x, o.y + .002, o.z], api.qy(o.rot)));
      if (o.destaque){ const sobe = .55 + Math.sin(performance.now() / 260) * .07; api.cubo([o.x, o.y + sobe, o.z], null, [.07, .12, .07], '#F5C518', 1); }
    }
  }
  /* a comida largada no chão também estraga (de dez em dez segundos) */
  function envelhecer(lista, minutos){ for (const i of lista){ const d = CAT[i.tipo]; if (d?.estraga && i.pct !== undefined) i.pct = Math.max(1, i.pct - d.estraga * minutos); if (i.carga) envelhecer(i.carga, minutos * .8); } }
  const extra = {
    passo(dt){ if (!semeado){ semeado = true; semear(); } if ((apodrece += dt) >= 10){ envelhecer(chao, apodrece / 60); apodrece = 0; } },
    desenhar,
    zerar(){ chao = []; semeado = false; apodrece = 0; },
  };
  NPCCena.gancho.extras.push(extra);
  Cena.ofertasExtras.push(oferta);

  return {CAT, FORMAS, nome, icone, def, peso, pesoUm, pesoDaArma, tamanho, junta, valorUm, estadoDe, pctAchado, novo, aoAcaso, formaDe, malhaDe, largar, largarNaFrente, tirar, perto, emVolta, solto, pegar, envelhecer, lista:() => chao};
})();
