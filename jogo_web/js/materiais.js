/* COMO CONSEGUIR AS MATÉRIAS-PRIMAS: vasculhar sacos, latões, caixas e entulho; colher no mato e nas árvores de fruta;
   tirar peças de carros (no bairro); e desmontar roupas, rádios e armas improvisadas.
   Cada lugar só rende uma vez por partida. Arma de fogo não se desmonta. Números provisórios.
   Carregado depois de inventario.js e antes de lenha.js. */
const Materiais = (() => {
  if (typeof Inventario !== 'object' || !Inventario || !Cena.colhiveis) return null;
  const f = () => NPCCena.ferramentas();
  const aviso = (t, d = 2) => f().api.aviso(t, d);
  const bonus = c => typeof Progressao === 'object' && Progressao ? Progressao.bonus(c) : 0;

  /* cada linha: [item, chance de vir, no mínimo, no máximo] */
  const ACHADOS = {
    saco:[['plastico', .75, 1, 2], ['pano', .55, 1, 2], ['lata_vazia', .5, 1, 2], ['garrafa_vazia', .3, 1, 1], ['pao', .2, 1, 1], ['fruta', .15, 1, 1], ['linha', .15, 1, 1]],
    lata:[['plastico', .6, 1, 2], ['lata_vazia', .5, 1, 2], ['sucata', .5, 1, 1], ['garrafa_vazia', .3, 1, 1], ['pilha', .25, 1, 1], ['fita', .25, 1, 1], ['remedio', .04, 1, 1]],
    caixa:[['pregos', .65, 1, 3], ['fita', .35, 1, 1], ['pano', .4, 1, 2], ['corda', .2, 1, 1], ['sementes', .25, 1, 2], ['biscoito', .18, 1, 1], ['sardinha', .1, 1, 1]],
    entulho:[['pedra', .9, 1, 3], ['sucata', .4, 1, 2], ['pregos', .3, 1, 2], ['plastico', .15, 1, 1]],
    arbusto:[['galho', 1, 1, 2], ['goiaba', .25, 1, 2]],
    flores:[['ervas', 1, 1, 3]],
    capim:[['linha', .7, 1, 2], ['galho', .15, 1, 1]],
    mangueira:[['manga', 1, 1, 3]],
    bananeira:[['banana', 1, 2, 3]],
    carro:[['sucata', .9, 1, 2], ['borracha', .85, 1, 2], ['plastico', .7, 1, 2], ['eletronico', .5, 1, 2], ['pilha', .35, 1, 2], ['peca', .14, 1, 1]],
  };
  const NOMES = {saco:'o saco de lixo', lata:'o latão', caixa:'a caixa', entulho:'o entulho', arbusto:'o arbusto', flores:'o canteiro', capim:'o mato', mangueira:'a mangueira', bananeira:'a bananeira', carro:'o carro'};
  const VERBO = {saco:'vasculhar', lata:'vasculhar', caixa:'vasculhar', entulho:'revirar', arbusto:'pegar galhos n', flores:'colher ervas n', capim:'puxar linha d', mangueira:'colher manga n', bananeira:'colher banana n', carro:'tirar peças d'};
  const FERRAMENTA_DE_CARRO = ['pe_de_cabra', 'machadinha', 'machado_placa', 'marreta'];
  const LAMINAS = ['faca_combate', 'faca_amarrada', 'facao', 'machadinha'];
  const tenho = lista => lista.includes(document.getElementById('arma').value) || Inventario.itens().some(i => i.tipo === 'arma' && lista.includes(i.arma));
  let vistos = new Set();

  function sortear(tipo){
    const saiu = [];
    for (const [item, chance, min, max] of ACHADOS[tipo]){
      if (Math.random() > chance + bonus('coleta')) continue;
      saiu.push({tipo:item, n:min + Math.floor(Math.random() * (max - min + 1))});
    }
    if (!saiu.length) saiu.push({tipo:ACHADOS[tipo][0][0], n:1});
    return saiu;
  }
  function colher(tipo, onde, chaves){
    const m = f().mundo();
    if (m.zumbis.some(z => Combate.vivo(z) && Math.hypot(z.x - f().api.jog.x, z.z - f().api.jog.z) < 3)){ aviso('Não dá com zumbi em cima'); return; }
    if (tipo === 'carro' && !tenho(FERRAMENTA_DE_CARRO)){ aviso('Para tirar peças do carro: pé de cabra, machadinha ou marreta', 2.4); return; }
    for (const k of chaves) vistos.add(k);
    const achados = sortear(tipo);
    for (const a of achados){
      const pct = Itens.pctAchado(a.tipo);
      /* comida vem uma a uma, cada qual no seu estado */
      if (pct !== undefined) for (let k = 0; k < a.n; k++) Inventario.receber({tipo:a.tipo, n:1, pct:tipo === 'saco' || tipo === 'lata' ? Math.max(5, pct - 45) : Math.min(100, pct + 20)});
      else Inventario.receber(a);
    }
    f().api.tocar('material', [onde.x, .4, onde.z], tipo === 'carro' ? 'frigideira' : 'nenhum');
    if (tipo === 'carro') Combate.barulho(m, onde, 16); else if (['lata', 'caixa', 'entulho'].includes(tipo)) Combate.barulho(m, onde, 6);
    aviso('Achou: ' + achados.map(a => a.n + '× ' + Itens.def(a).nome.toLowerCase()).join(', '), 2.6);
  }
  const letreiro = tipo => {
    const v = VERBO[tipo];
    return 'E: ' + (v.endsWith(' n') ? v.slice(0, -2) + ' n' + NOMES[tipo] : v.endsWith(' d') ? v.slice(0, -2) + ' d' + NOMES[tipo] : v + ' ' + NOMES[tipo]);
  };
  function oferta(e, jogo){
    if (NPCCena.gancho.lenha?.carregando()) return null;
    const px = e.x + Math.sin(jogo.rumo) * .4, pz = e.z + Math.cos(jogo.rumo) * .4;
    /* os objetos soltos da física */
    for (const o of Cena.quintal()?.objetos || []){
      if (!ACHADOS[o.tipo] || vistos.has(o) || Math.hypot(o.x - px, o.z - pz) > .85) continue;
      /* o entulho é um monte de pedacinhos: revirar um canto vale para o monte */
      const juntos = o.tipo === 'entulho' ? Cena.quintal().objetos.filter(x => x.tipo === 'entulho' && Math.hypot(x.x - o.x, x.z - o.z) < 1.6) : [o];
      return {tipo:'extra', pode:true, texto:letreiro(o.tipo), faz:() => colher(o.tipo, o, juntos)};
    }
    for (const p of Cena.colhiveis()){
      if (!ACHADOS[p.tipo] || vistos.has(p.chave)) continue;
      const alcance = p.tipo === 'carro' ? 2.9 : p.tipo === 'mangueira' || p.tipo === 'bananeira' ? 1.35 : .95;
      if (Math.abs(p.x - px) > alcance || Math.abs(p.z - pz) > alcance || Math.hypot(p.x - px, p.z - pz) > alcance) continue;
      return {tipo:'extra', pode:p.tipo !== 'carro' || tenho(FERRAMENTA_DE_CARRO), texto:letreiro(p.tipo), faz:() => colher(p.tipo, p, [p.chave])};
    }
    return null;
  }

  /* ---------------------------------------------------------------- desmontar */
  const CAPACETES_DUROS = ['tatico', 'combate', 'obra', 'especial', 'viseira', 'antibomba', 'caveira', 'fechado', 'capuz_ferro'];
  const par = (...l) => l.map(([tipo, n]) => ({tipo, n}));
  function rende(i){
    if (i.tipo === 'peca'){
      if (i.slot === 'camisa') return /couro/.test(i.estilo) ? par(['couro', 2], ['linha', 1]) : par(['pano', Pecas.peso(i) > 1 ? 4 : 3], ['linha', 1]);
      if (i.slot === 'calca') return par(['pano', 3], ['linha', 1]);
      if (i.slot === 'calcado') return i.bota ? par(['couro', 2], ['borracha', 1]) : par(['pano', 1], ['borracha', 1]);
      if (i.slot === 'cabeca') return CAPACETES_DUROS.includes(i.dados.estilo) ? par(['plastico', 2], ['sucata', 1]) : par(['pano', 1]);
      if (i.slot === 'rosto') return par(['pano', 1]);
      if (i.slot === 'colete') return ['improvisado', 'sucata'].includes(i.dados.estilo) ? par(['sucata', 2], ['couro', 1]) : i.dados.estilo === 'transito' ? par(['pano', 2]) : par(['pano', 2], ['plastico', 1], ['linha', 1]);
      if (i.slot === 'mochila') return par(['pano', 4], ['corda', 1], ['linha', 1]);
      if (i.slot === 'cinto') return par(['couro', 2]);
      if (i.slot === 'coxa') return par(['couro', 1], ['pano', 1]);
      if (i.slot === 'luvas') return par(['couro', 1]);
      return par(['plastico', 2]);
    }
    if (i.tipo === 'radio') return par(['eletronico', 2], ['pilha', 1], ['plastico', 1]);
    if (i.tipo === 'pano') return par(['linha', 2]);
    if (i.tipo === 'arma') return {taco_pregos:par(['galho', 1], ['pregos', 2]), machadinha:par(['galho', 1], ['sucata', 1]), lanca:par(['galho', 1], ['sucata', 1]), pe_de_cabra:par(['sucata', 3]), marreta:par(['sucata', 3], ['galho', 1]), facao:par(['sucata', 2])}[i.arma] || null;
    return null;
  }
  const podeDesmontar = i => !i.carga?.length && !!rende(i);
  function desmontar(i){
    const lista = rende(i); if (!lista || i.carga?.length) return false;
    if (!Inventario.remover(i, 1)) return false;
    /* com uma lâmina, aproveita mais */
    const extra = i.tipo === 'peca' && tenho(LAMINAS) ? 1 : 0;
    lista.forEach((a, k) => Inventario.receber({tipo:a.tipo, n:a.n + (k ? 0 : extra)}));
    f().api.tocar('material', [f().api.jog.x, 1, f().api.jog.z], 'nenhum');
    aviso('Você desmontou e aproveitou: ' + lista.map((a, k) => (a.n + (k ? 0 : extra)) + '× ' + Itens.def(a).nome.toLowerCase()).join(', '), 2.6);
    Inventario.redesenhar();
    return true;
  }

  NPCCena.gancho.extras.push({zerar(){ vistos = new Set(); }});
  Cena.ofertasExtras.push(oferta);
  return {ACHADOS, podeDesmontar, desmontar, rende, colher};
})();
