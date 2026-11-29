/* ITENS: o catálogo (nome, peso, valor, uso), o desenho em blocos de cada um e os objetos no chão do mundo.
   Cada item pode ficar no chão, ser pego com E e voltar para o chão quando é largado.
   Os números são provisórios. Carregado depois de eventos.js e antes de inventario.js. */
const Itens = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena) return null;
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));

  /* peso em kg · junta = quantos cabem no mesmo lugar · valor = quanto vale numa troca na comunidade */
  const CAT = {
    montao:{nome:'Monte de tábuas (+3)', icone:'🪵', peso:0, junta:1, valor:0},
    refri:{nome:'Lata de refrigerante', icone:'🥤', peso:.35, junta:6, valor:2, usa:{sede:18, sono:4}},
    agua:{nome:'Garrafa d’água', icone:'💧', peso:1, junta:4, valor:4, usa:{sede:40}},
    lata:{nome:'Comida em lata', icone:'🥫', peso:.45, junta:6, valor:4, usa:{fome:35}},
    pao:{nome:'Pão velho', icone:'🍞', peso:.3, junta:6, valor:2, usa:{fome:18}},
    fruta:{nome:'Fruta', icone:'🍎', peso:.2, junta:6, valor:2, usa:{fome:12, sede:8}},
    cafe:{nome:'Café na garrafa', icone:'☕', peso:.6, junta:4, valor:3, usa:{sono:18, sede:6}},
    bandagem:{nome:'Bandagem', icone:'🩹', peso:.1, junta:5, valor:4, usa:{vida:22}},
    remedio:{nome:'Remédio', icone:'💊', peso:.1, junta:5, valor:14, usa:{vida:10}, cura:'doenca'},
    kit:{nome:'Kit de socorro', icone:'⛑', peso:.7, junta:2, valor:18, usa:{vida:55}},
    municao:{nome:'Munição de pistola', icone:'•', peso:.02, junta:30, valor:15},
    sucata:{nome:'Sucata', icone:'⚙', peso:.8, junta:5, valor:3},
    pano:{nome:'Pano', icone:'🧵', peso:.15, junta:10, valor:1},
    corda:{nome:'Rolo de corda', icone:'➰', peso:.6, junta:3, valor:5},
    pregos:{nome:'Punhado de pregos', icone:'📌', peso:.2, junta:10, valor:2},
    fita:{nome:'Rolo de fita', icone:'⭕', peso:.1, junta:5, valor:2},
    sementes:{nome:'Saquinho de sementes', icone:'🌱', peso:.05, junta:20, valor:3},
    radio:{nome:'Rádio de mão', icone:'📻', peso:.8, junta:1, valor:20},
    peca:{nome:'Peça de motor', icone:'🔩', peso:3, junta:1, valor:16},
    galao:{nome:'Galão d’água cheio', icone:'🛢', peso:5, junta:1, valor:10},
    caixa:{nome:'Caixa lacrada', icone:'📦', peso:2, junta:1, valor:0, missao:true},
    carta:{nome:'Carta', icone:'✉', peso:.02, junta:1, valor:0, missao:true},
    caderno:{nome:'Caderno de contas', icone:'📓', peso:.3, junta:1, valor:0, missao:true},
    mapa:{nome:'Mapa riscado', icone:'🗺', peso:.05, junta:1, valor:0, missao:true},
    gravador:{nome:'Gravador com fita', icone:'📼', peso:.4, junta:1, valor:0, missao:true},
    livro:{nome:'Livro', icone:'📕', peso:.5, junta:1, valor:40},
    mochila:{nome:'Mochila', icone:'🎒', peso:.8, junta:1, valor:12},
    roupa:{nome:'Pacote de roupa', icone:'👕', peso:1.5, junta:1, valor:5},
    arma:{nome:'Arma', icone:'🔨', peso:1.5, junta:1, valor:8},
  };
  /* peso das armas; as que não estão aqui usam o do tipo */
  const PESO_ARMA = {faca_combate:.4, faca:.35, canivete:.15, facao:.9, machadinha:1.3, machado_placa:2.6, taco_pregos:1.4, pe_de_cabra:2.2, marreta:4.5, lanca:1.3, forcado:2.2, arco:.9, besta:2.4, estilingue:.2, pistola:1.1};
  function pesoDaArma(id){
    if (PESO_ARMA[id] !== undefined) return PESO_ARMA[id];
    const A = typeof ARMAS === 'object' && ARMAS[id];
    return !A ? 1.5 : A.longa === true ? 3.6 : A.tipo === 'militar' || A.tipo === 'gambiarra' ? 2 : 1.5;
  }
  const nome = i => i.tipo === 'arma' ? (ARMAS[i.arma]?.nome || i.arma) + (i.balas !== undefined ? ' (' + i.balas + ' balas)' : '')
    : i.tipo === 'roupa' ? 'Pacote de roupa: ' + NPCs.nomeDaFaccao(i.fac) + (i.chefe ? ' (de chefe)' : '')
    : i.tipo === 'livro' ? 'Livro: ' + (i.titulo || 'sem capa') : i.rotulo || CAT[i.tipo]?.nome || i.tipo;
  const pesoUm = i => i.tipo === 'arma' ? pesoDaArma(i.arma) : i.peso ?? CAT[i.tipo]?.peso ?? .5;
  const peso = i => pesoUm(i) * (i.n || 1);

  /* ---------------------------------------------------------------- o desenho: caixas [x, y, z, largura, altura, fundo, cor]
     x e z são o meio da caixa e y é a base. Nada redondo e nada com faces no mesmo lugar. */
  const garrafa = cor => [[0, 0, 0, .09, .17, .09, cor], [0, .17, 0, .06, .03, .06, cor], [0, .2, 0, .04, .045, .04, '#E8E6E0'], [0, .06, 0, .096, .05, .096, '#E9E7DD']];
  const lata = (cor, faixa) => [[0, 0, 0, .09, .008, .09, '#B9BCC0'], [0, .008, 0, .082, .114, .082, cor], [0, .045, 0, .088, .04, .088, faixa], [0, .122, 0, .09, .008, .09, '#B9BCC0'], [.012, .13, 0, .03, .006, .016, '#8E9297']];
  const FORMAS = {
    montao:[[0, 0, -.12, 1.2, .05, .16, '#8a6136'], [.04, 0, .12, 1.15, .05, .16, '#ad8150'], [-.03, .05, -.02, 1.18, .05, .16, '#ad8150'], [0, .1, .06, 1.1, .05, .15, '#8a6136'], [.3, .15, .06, .1, .012, .17, '#E8B81E']],
    refri:lata('#B8352C', '#E9E7DD'),
    lata:lata('#7E838A', '#C98A2E'),
    agua:garrafa('#5C8CC0'),
    cafe:[[0, 0, 0, .1, .2, .1, '#4A2E1C'], [0, .2, 0, .07, .035, .07, '#26262A'], [.07, .06, 0, .02, .09, .03, '#26262A']],
    pao:[[0, 0, 0, .2, .06, .11, '#B07A3C'], [0, .06, 0, .17, .035, .09, '#C99452'], [-.04, .095, 0, .02, .006, .07, '#E2C07E'], [.04, .095, 0, .02, .006, .07, '#E2C07E']],
    fruta:[[0, 0, 0, .09, .08, .09, '#B0362C'], [0, .08, 0, .06, .02, .06, '#C0462E'], [0, .1, 0, .012, .03, .012, '#4E351E'], [.025, .112, 0, .03, .008, .018, '#4B7A3A']],
    bandagem:[[0, 0, 0, .1, .05, .08, '#E9E4D4'], [0, .05, 0, .075, .012, .06, '#D8D0BA'], [.052, .014, 0, .008, .022, .05, '#B8352C']],
    remedio:[[0, 0, 0, .06, .09, .06, '#8A5A24'], [0, .09, 0, .05, .02, .05, '#E9E7DD'], [0, .02, .031, .04, .04, .004, '#E9E7DD']],
    kit:[[0, 0, 0, .26, .13, .18, '#B8352C'], [0, .13, 0, .15, .008, .05, '#F0EEE6'], [0, .138, 0, .05, .006, .13, '#F0EEE6'], [0, .144, 0, .12, .025, .025, '#26262A']],
    municao:[[0, 0, 0, .11, .06, .075, '#6B5A2E'], [-.025, .06, 0, .018, .028, .018, '#C9A23A'], [.005, .06, 0, .018, .028, .018, '#C9A23A'], [.035, .06, 0, .018, .028, .018, '#C9A23A']],
    sucata:[[0, 0, 0, .24, .035, .16, '#6C7078'], [-.05, .035, .02, .1, .05, .08, '#8A4A24'], [.07, .035, -.03, .05, .09, .05, '#4D5661'], [.02, .035, .05, .14, .018, .025, '#9AA0A8']],
    pano:[[0, 0, 0, .22, .035, .17, '#C9C2AE'], [.01, .035, -.01, .19, .03, .14, '#B7AF98'], [-.01, .065, .01, .15, .022, .11, '#D6D0BE']],
    corda:[[0, 0, 0, .24, .04, .06, '#C2A877'], [0, 0, .14, .24, .04, .06, '#C2A877'], [-.09, 0, .07, .06, .04, .08, '#B0956A'], [.09, 0, .07, .06, .04, .08, '#B0956A'], [0, .04, .07, .06, .02, .2, '#8F7850']],
    pregos:[[0, 0, 0, .13, .05, .09, '#5E442F'], [-.03, .05, -.01, .012, .06, .012, '#B9BCC0'], [.01, .05, .02, .012, .05, .012, '#9AA0A8'], [.035, .05, -.02, .012, .045, .012, '#B9BCC0']],
    fita:[[0, 0, -.045, .12, .035, .03, '#9AA0A8'], [0, 0, .045, .12, .035, .03, '#9AA0A8'], [-.045, 0, 0, .03, .035, .06, '#8E9297'], [.045, 0, 0, .03, .035, .06, '#8E9297']],
    sementes:[[0, 0, 0, .11, .11, .07, '#B79F74'], [0, .11, 0, .075, .035, .05, '#9C855E'], [0, .03, .037, .05, .05, .004, '#4B7A3A']],
    radio:[[0, 0, 0, .09, .18, .05, '#2F3A2A'], [.025, .18, 0, .012, .09, .012, '#17171A'], [0, .02, .027, .065, .065, .004, '#17171A'], [-.015, .115, .027, .04, .035, .004, '#8FD06A']],
    peca:[[0, 0, 0, .3, .12, .22, '#4D5661'], [-.08, .12, 0, .09, .08, .09, '#6C7078'], [.08, .12, 0, .09, .08, .09, '#6C7078'], [0, .04, .13, .12, .06, .04, '#8A4A24']],
    galao:[[0, 0, 0, .28, .38, .16, '#3A6EA5'], [-.07, .38, 0, .09, .04, .09, '#2F5A88'], [.06, .38, 0, .1, .05, .04, '#2F5A88']],
    caixa:[[0, 0, 0, .34, .22, .26, '#8A6136'], [0, .22, 0, .35, .012, .06, '#4B3A22'], [0, 0, 0, .06, .221, .264, '#4B3A22'], [.09, .1, .134, .08, .05, .004, '#E9E4D4']],
    carta:[[0, 0, 0, .18, .008, .12, '#EDE6CF'], [0, .008, 0, .04, .005, .035, '#B8352C']],
    caderno:[[0, 0, 0, .17, .014, .23, '#5E3A22'], [.004, .014, 0, .155, .022, .215, '#E7E0C8'], [0, .036, 0, .17, .014, .23, '#6E4628'], [.045, .05, 0, .025, .005, .232, '#26262A']],
    mapa:[[0, 0, 0, .26, .006, .19, '#DCCB9C'], [-.03, .006, .01, .12, .003, .012, '#B8352C'], [.05, .006, -.03, .012, .003, .08, '#3A6EA5']],
    gravador:[[0, 0, 0, .2, .06, .13, '#26262A'], [-.045, .06, 0, .05, .008, .05, '#9AA0A8'], [.045, .06, 0, .05, .008, .05, '#9AA0A8'], [0, .06, .048, .12, .006, .016, '#B8352C']],
    livro:[[0, 0, 0, .18, .016, .24, '#8E2F28'], [.005, .016, 0, .165, .04, .225, '#E7E0C8'], [0, .056, 0, .18, .016, .24, '#A23A31'], [0, .072, -.04, .11, .005, .05, '#E8B81E']],
    mochila:[[0, 0, 0, .32, .36, .18, '#5C5A3A'], [0, .36, 0, .28, .07, .16, '#6F6A4C'], [0, .05, .115, .22, .17, .05, '#6F6A4C'], [-.1, .06, -.105, .05, .32, .03, '#33321F'], [.1, .06, -.105, .05, .32, .03, '#33321F'], [0, .17, .144, .18, .018, .008, '#33321F']],
  };
  /* a roupa vira um pacotinho dobrado, amarrado, com uma faixa na cor da facção */
  function pacoteDeRoupa(fac){
    const cor = (typeof EMBLEMAS === 'object' && EMBLEMAS[fac]?.fundo) || '#7a6a55';
    return [[0, 0, 0, .32, .06, .24, '#6A6E58'], [.008, .06, -.006, .29, .055, .22, '#54606E'], [-.006, .115, .004, .27, .05, .2, '#7A7466'], [0, 0, 0, .045, .168, .246, '#C2A877'], [0, .165, 0, .33, .012, .035, '#C2A877'], [.095, .165, .06, .09, .016, .07, cor]];
  }
  const formaDe = i => i.tipo === 'roupa' ? pacoteDeRoupa(i.fac) : FORMAS[i.tipo] || FORMAS.caixa;

  /* ---------------------------------------------------------------- objetos no chão */
  const f = () => NPCCena.ferramentas();
  let chao = [], proximo = 1, semeado = false;
  const malhas = new Map();
  function malhaDe(i){
    const api = f().api, chave = i.tipo + '|' + (i.tipo === 'arma' ? i.arma : i.fac || '');
    if (!malhas.has(chave)){
      const q = [];
      if (i.tipo === 'arma' && ARMAS[i.arma]){
        /* a arma deitada: a mesma forma que vai na mão, ao longo de Z */
        const k = ESCALA; let baixo = 1e9; const caixas = [];
        ARMAS[i.arma].desenhar((u0, u1, v0, v1, w0, w1, mat) => { caixas.push([u0, u1, v0, v1, w0, w1, mat]); baixo = Math.min(baixo, v0, v1); });
        for (const [u0, u1, v0, v1, w0, w1, mat] of caixas) api.bloco(q, Math.min(w0, w1) * k, Math.max(w0, w1) * k, (Math.min(v0, v1) - baixo) * k, (Math.max(v0, v1) - baixo) * k, Math.min(u0, u1) * k, Math.max(u0, u1) * k, ARMA_CORES[mat] || mat);
      } else for (const [x, y, z, w, h, d, cor] of formaDe(i)) api.bloco(q, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, cor);
      malhas.set(chave, api.malha(q));
    }
    return malhas.get(chave);
  }
  const alturaDoChao = (x, z) => typeof Parkour === 'object' ? Parkour.chaoEm(Cena.CAIXAS, x, z, .35) : 0;
  function largar(item, x, z, mais = {}){
    const o = {n:1, ...item, uid:proximo++, x, z, y:mais.y ?? alturaDoChao(x, z), rot:mais.rot ?? Math.random() * 6.28, aoPegar:mais.aoPegar || null, destaque:!!mais.destaque};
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
  function pegar(o){
    if (!chao.includes(o) || typeof Inventario !== 'object' || !Inventario) return false;
    /* item de missão: não ocupa lugar nem pesa, quem cuida é o evento */
    if (o.aoPegar){ tirar(o); o.aoPegar(o); f().api.tocar('material', [o.x, .3, o.z], 'nenhum'); return true; }
    const {uid, x, z, y, rot, aoPegar, destaque, ...item} = o;
    const motivo = Inventario.porQueNaoCabe(item);
    if (motivo){ f().api.aviso(motivo, 1.8); return false; }
    const sobrou = Inventario.guardar(item);
    if (sobrou) o.n = sobrou; else tirar(o);
    f().api.tocar('material', [o.x, .3, o.z], 'nenhum'); f().api.aviso('Pegou: ' + nome(item) + ' (' + peso(item).toFixed(1).replace('.', ',') + ' kg)', 1.4);
    return true;
  }
  function oferta(e, jogo){
    const o = perto(e.x + Math.sin(jogo.rumo) * .45, e.z + Math.cos(jogo.rumo) * .45) || perto(e.x, e.z, .8);
    if (!o || Math.abs(o.y - (e.y || 0)) > .8) return null;
    return {tipo:'extra', pode:true, texto:'E: pegar ' + nome(o) + (o.n > 1 ? ' ×' + o.n : '') + (o.aoPegar ? '' : ' · ' + peso(o).toFixed(1).replace('.', ',') + ' kg'), faz:() => pegar(o)};
  }

  /* o que há pelo chão quando a partida começa: perto do começo ficam a mochila e a machadinha */
  const SORTEIO = [['refri', 18], ['agua', 7], ['lata', 9], ['pao', 6], ['fruta', 7], ['cafe', 3], ['bandagem', 5], ['sucata', 14], ['pano', 12], ['corda', 4], ['pregos', 7], ['fita', 5], ['sementes', 3], ['remedio', 2]];
  const SOMA = SORTEIO.reduce((s, p) => s + p[1], 0);
  const sorteado = () => { let a = Math.random() * SOMA; for (const [t, p] of SORTEIO) if ((a -= p) <= 0) return t; return 'refri'; };
  function livrePerto(cx, cz, raio){
    for (let k = 0; k < 40; k++){ const a = Math.random() * 6.28, r = raio * (.35 + Math.random() * .65), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (NPCCena.livre(x, z)) return [x, z]; }
    return [cx, cz];
  }
  function semear(){
    const j = f().api.jog;
    const junto = (item, dx, dz) => { const s = Math.sin(j.rumo), c = Math.cos(j.rumo), x = j.x + s * dz - c * dx, z = j.z + c * dz + s * dx; largar(item, ...(NPCCena.livre(x, z) ? [x, z] : livrePerto(j.x, j.z, 2.5)), {rot:.6}); };
    junto({tipo:'arma', arma:'machadinha'}, 1.1, 1.6);
    if (!(typeof Inventario === 'object' && Inventario?.temMochila())) junto({tipo:'mochila'}, -1.2, 1.5);
    junto({tipo:'refri'}, .3, 2.2);
    if (Cena.nomeDoMapa === 'bairro') for (let k = 0; k < 16; k++){
      const [x, z] = k < 3 ? livrePerto(j.x, j.z, 8) : [(Math.random() * 2 - 1) * (Cena.MEIO - 3), (Math.random() * 2 - 1) * (Cena.MEIO - 3)];
      if (NPCCena.livre(x, z)) largar({tipo:'montao'}, x, z, {aoPegar:() => { Cena.madeira(3); f().api.aviso('Pegou 3 tábuas (agora são ' + Cena.madeira(0) + ')', 1.4); }});
    }
    const quantos = Math.round(preso(Cena.MEIO * Cena.MEIO / 20, 30, 150));
    for (let k = 0; k < quantos; k++){
      const x = (Math.random() * 2 - 1) * (Cena.MEIO - 2), z = (Math.random() * 2 - 1) * (Cena.MEIO - 2);
      if (!NPCCena.livre(x, z) || Math.hypot(x - j.x, z - j.z) < 3) continue;
      largar({tipo:sorteado()}, x, z);
    }
  }

  function desenhar(){
    const api = f().api, j = api.jog;
    for (const o of chao){
      const d = Math.hypot(o.x - j.x, o.z - j.z); if (d > 34) continue;
      api.desenha(malhaDe(o), api.matriz([o.x, o.y + .002, o.z], api.qy(o.rot)));
      if (o.destaque){ const sobe = .55 + Math.sin(performance.now() / 260) * .07; api.cubo([o.x, o.y + sobe, o.z], null, [.07, .12, .07], '#F5C518', 1); }
    }
  }
  const extra = {
    passo(){ if (!semeado){ semeado = true; semear(); } },
    desenhar,
    zerar(){ chao = []; semeado = false; },
  };
  NPCCena.gancho.extras.push(extra);
  Cena.ofertasExtras.push(oferta);

  return {CAT, FORMAS, nome, peso, pesoUm, pesoDaArma, formaDe, malhaDe, largar, largarNaFrente, tirar, perto, pegar, lista:() => chao};
})();
