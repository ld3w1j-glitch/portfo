/* COMUNIDADE: fundar um lugar seu, receber recrutas com profissões, trocar com desconto e comprar livros raros.
   Regra do usuário: algumas habilidades só se aprendem com quem foi recrutado (ou por um livro), e na comunidade
   equipamento e matéria-prima saem mais baratos. Fundar pede o brasão no nível 3 de alguma facção.
   Preços e prazos são provisórios. Carregado depois de progressao.js. */
const Comunidade = (() => {
  if (typeof Progressao !== 'object' || !Progressao) return null;
  const $ = id => document.getElementById(id);
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const N = {
    custo:{tabuas:8, toras:2}, nivelDoBrasao:3,
    alcance:9,                              /* para negociar é preciso estar na comunidade */
    venda:.6,                               /* o que você recebe ao entregar um item, sobre o valor dele */
    compra:2,                               /* o preço cheio, sobre o valor */
    horta:150,                              /* segundos de jogo para a horta dar uma colheita */
    livros:2, precoDoLivro:120,
    municao:{estoque:6, preco:45}, pistola:{estoque:1, preco:420},
  };
  /* o que cada profissão faz na comunidade, e o desconto que ela traz */
  const OFICIOS = {
    medico:{faz:'trata ferimentos e doença no posto; ensina Medicina de campo', desconto:{itens:['bandagem', 'remedio', 'kit'], quanto:.35}},
    engenheiro:{faz:'ensina Engenharia de abrigo; consegue matéria-prima', desconto:{itens:['sucata', 'pregos', 'fita', 'corda', 'tabua', 'pano', 'plastico', 'borracha', 'couro', 'eletronico', 'combustivel'], quanto:.35}},
    mecanico:{faz:'ensina Mecânica; arruma ferramentas', desconto:{itens:['peca', 'sucata', 'machadinha', 'pe_de_cabra', 'facao', 'marreta'], quanto:.3}},
    radio:{faz:'ensina Eletrônica de sobrevivência', desconto:{itens:['radio', 'fita', 'eletronico', 'pilha'], quanto:.35}},
    agricultor:{faz:'cuida da horta, que dá comida com o tempo; ensina Plantio', desconto:{itens:['lata', 'pao', 'fruta', 'sementes', 'agua', 'refri', 'cafe', 'queijo', 'pao_queijo', 'banana', 'laranja', 'leite'], quanto:.35}},
    professor:{faz:'deixa as habilidades comuns de custo 2 por 1 ponto a menos', desconto:{itens:['livro'], quanto:.3}},
    armeiro:{faz:'consegue, raramente, munição e uma pistola para vender', desconto:{itens:[], quanto:0}},
  };
  const NOMES = {medico:['Dona Lurdes', 'Doutor Reis', 'Enfermeira Bia'], engenheiro:['Seu Amaro', 'Cida das Obras', 'Nivaldo'], mecanico:['Tonho Graxinha', 'Rose', 'Beto da Oficina'],
    radio:['Antena', 'Dalva', 'Marcinho'], agricultor:['Dona Zefa', 'Seu Quim', 'Luzia'], professor:['Professora Ilda', 'Mestre Sena', 'Dirce'], armeiro:['Velho Ramiro', 'Dona Iara']};
  const VENDE = ['agua', 'refri', 'lata', 'sardinha', 'biscoito', 'pao', 'pao_queijo', 'queijo', 'fruta', 'banana', 'laranja', 'leite', 'cafe', 'rapadura', 'carne', 'bandagem', 'remedio', 'kit',
    'galho', 'pedra', 'pano', 'linha', 'couro', 'sucata', 'plastico', 'borracha', 'corda', 'pregos', 'fita', 'sementes', 'eletronico', 'pilha', 'combustivel', 'peca', 'radio', 'tabua'];
  /* peças de equipamento que a banca vende */
  const VENDE_PECAS = [['mochila', {dados:{estilo:'urbana', cor:'#3E5C86', camo:false}}, 24], ['mochila', {dados:{estilo:'militar', cor:'#4B5340', camo:true}}, 48], ['colete', {dados:{estilo:'tatico', cor:'#4B5340', camo:false}}, 55], ['cinto', {dados:{cor:'#55523A'}}, 12], ['coxa', {dados:{cor:'#55523A'}}, 10], ['calcado', {cor:'#4A3426', bota:true}, 16]];
  const VENDE_ARMAS = [['machadinha', 28], ['facao', 36], ['pe_de_cabra', 30], ['marreta', 40]];
  const VALOR_DA_TABUA = 2;

  const VAZIA = () => ({fundada:false, mapa:null, x:0, z:0, membros:[], espera:[], credito:0, colheita:0, relogio:0, livros:[], municao:N.municao.estoque, pistola:N.pistola.estoque});
  let C = VAZIA();
  try {
    const g = JSON.parse(localStorage.getItem(Modo.chave('wo-comunidade')));
    if (g){
      const n = (v, a, b, p) => Number.isFinite(v) ? preso(v, a, b) : p;
      const gente = l => (Array.isArray(l) ? l : []).filter(m => m && OFICIOS[m.prof] && typeof m.nome === 'string').slice(0, 40);
      Object.assign(C, {fundada:!!g.fundada, mapa:typeof g.mapa === 'string' ? g.mapa : null, x:n(g.x, -2000, 2000, 0), z:n(g.z, -2000, 2000, 0), membros:gente(g.membros), espera:gente(g.espera),
        credito:n(g.credito, 0, 1e6, 0), colheita:n(g.colheita, 0, 30, 0), municao:n(g.municao, 0, 99, N.municao.estoque), pistola:n(g.pistola, 0, 9, N.pistola.estoque),
        livros:(Array.isArray(g.livros) ? g.livros : []).filter(k => Progressao.HABILIDADES[k]?.rara)});
    }
  } catch (e){}
  const salvar = () => { try { localStorage.setItem(Modo.chave('wo-comunidade'), JSON.stringify(C)); } catch (e){} };
  const f = () => NPCCena.ferramentas();
  const aviso = (t, d = 2.2) => f().api.aviso(t, d);
  const mapaDeAgora = () => Cena.nomeDoMapa || 'teste';
  const aqui = () => C.fundada && C.mapa === mapaDeAgora();
  const distancia = () => Math.hypot(C.x - f().api.jog.x, C.z - f().api.jog.z);
  const dentro = () => aqui() && distancia() <= N.alcance;
  const temProfissao = p => C.fundada && C.membros.some(m => m.prof === p);

  /* ---------------------------------------------------------------- fundar e recrutar */
  const brasaoQueBasta = () => typeof Eventos === 'object' && Eventos && NPCs.IDS.some(id => Eventos.nivelDe(id) >= N.nivelDoBrasao);
  function motivoParaNaoFundar(){
    if (!brasaoQueBasta()) return 'precisa do brasão nível ' + N.nivelDoBrasao + ' (Liderança) de alguma facção';
    if (Inventario.contar('tabua') < N.custo.tabuas) return 'precisa de ' + N.custo.tabuas + ' tábuas (você tem ' + Inventario.contar('tabua') + ')';
    const j = f().api.jog, toras = typeof Lenha === 'object' && Lenha ? Lenha.perto(j.x, j.z, 5).length : 0;
    return toras < N.custo.toras ? 'precisa de ' + N.custo.toras + ' toras no chão, perto de você (há ' + toras + ')' : null;
  }
  function lugarDoAcampamento(){
    const j = f().api.jog;
    for (const [d, a] of [[3.2, 0], [3.2, .8], [3.2, -.8], [3.2, 1.7], [3.2, -1.7], [3.2, 3.14], [2.2, 0]]){
      const x = j.x + Math.sin(j.rumo + a) * d, z = j.z + Math.cos(j.rumo + a) * d;
      if ([[0, 0], [1.6, 1.2], [-1.6, 1.2], [1.6, -1.2], [-1.6, -1.2]].every(([dx, dz]) => NPCCena.livre(x + dx, z + dz))) return {x, z};
    }
    return null;
  }
  function fundar(deTeste){
    if (!deTeste && motivoParaNaoFundar()) return false;
    const l = lugarDoAcampamento(); if (!l){ aviso('Não há espaço aqui: ache um lugar mais aberto'); return false; }
    const nova = !C.fundada;
    if (!deTeste){ Inventario.gastar('tabua', N.custo.tabuas); const j = f().api.jog; for (const t of Lenha.perto(j.x, j.z, 5).slice(0, N.custo.toras)) Lenha.consumir(t); }
    Object.assign(C, {fundada:true, mapa:mapaDeAgora(), x:l.x, z:l.z});
    C.membros.push(...C.espera.splice(0));
    if (!C.livros.length) reporLivros();
    salvar();
    if (nova){ Progressao.ganhar('comunidade'); aviso('Sua comunidade foi fundada. Abra K → Comunidade', 3.4); } else aviso('A comunidade mudou para cá', 2.4);
    return true;
  }
  function recrutar(prof, nome){
    if (!OFICIOS[prof]) return;
    const livres = NOMES[prof].filter(n => ![...C.membros, ...C.espera].some(m => m.nome === n));
    const pessoa = {prof, nome:nome || livres[Math.floor(Math.random() * livres.length)] || NOMES[prof][0]};
    (C.fundada ? C.membros : C.espera).push(pessoa); salvar(); Progressao.ganhar('recruta');
    aviso(pessoa.nome + ' (' + Progressao.PROFISSOES[prof].nome.toLowerCase() + ')' + (C.fundada ? ' entrou na sua comunidade' : ': “quando você tiver um lugar seguro, eu vou”'), 3.6);
    return pessoa;
  }

  /* ---------------------------------------------------------------- trocar */
  function reporLivros(){
    const raras = Object.keys(Progressao.HABILIDADES).filter(k => Progressao.HABILIDADES[k].rara && !Progressao.sabe(k) && !Progressao.estado().liberadas.includes(k) && !C.livros.includes(k));
    while (C.livros.length < N.livros && raras.length) C.livros.push(raras.splice(Math.floor(Math.random() * raras.length), 1)[0]);
  }
  function descontoDe(item){
    let melhor = 0, quem = null;
    for (const m of C.membros){ const d = OFICIOS[m.prof].desconto; if (d.itens.includes(item) && d.quanto > melhor){ melhor = d.quanto; quem = m; } }
    return {quanto:melhor, quem};
  }
  const preco = (item, cheio) => Math.max(1, Math.round(cheio * (1 - descontoDe(item).quanto)));
  /* comida em mau estado vale menos; peça só se entrega vazia */
  const valorDe = i => i.carga?.length ? 0 : Itens.valorUm(i) * (i.pct !== undefined ? .3 + .7 * i.pct / 100 : 1);
  function entregar(i){
    if (!dentro()) return;
    const ganho = Math.max(1, Math.round(valorDe(i) * N.venda));
    if (Inventario.remover(i, 1)){ C.credito += ganho; salvar(); }
  }
  function entregarTabua(){ if (!dentro() || !Inventario.contar('tabua')) return; Inventario.gastar('tabua', 1); C.credito += Math.max(1, Math.round(VALOR_DA_TABUA * N.venda)); salvar(); }
  function comprar(item, custa, receber){
    if (!dentro() || C.credito < custa) return false;
    if (item !== 'tabua' && item !== 'peca'){ const motivo = Inventario.porQueNaoCabe(item === 'arma' ? {tipo:'arma', arma:'machadinha'} : {tipo:item}); if (motivo){ aviso(motivo); return false; } }
    C.credito -= custa; receber(); salvar(); return true;
  }

  function passo(dt){
    if (!C.fundada || !C.membros.some(m => m.prof === 'agricultor')) return;
    if ((C.relogio += dt) >= N.horta){ C.relogio = 0; C.colheita = Math.min(12, C.colheita + 1 + Progressao.bonus('horta')); salvar(); if (aqui()) aviso('A horta da comunidade tem colheita', 2); }
  }
  function colher(){
    if (!dentro() || !C.colheita) return;
    const t = Math.random() < .5 ? 'fruta' : 'pao';
    if (Inventario.porQueNaoCabe({tipo:t})){ aviso('Não cabe: libere espaço'); return; }
    Inventario.receber({tipo:t, n:1}); C.colheita--; salvar();
  }
  function tratar(){
    if (!dentro() || !temProfissao('medico')) return;
    const j = f().mundo().jog; j.vida = Math.max(j.vida, Inventario.tetoDaVida()); j.infectado = false;
    /* com quem sabe, o tratamento é bem mais rápido, mas ainda leva um tempo */
    if (Inventario.doente()) Inventario.comecarTratamento(60); else aviso('Seus ferimentos foram cuidados no posto');
  }

  /* ---------------------------------------------------------------- a aba na tela de progressão */
  function tela({el, botao, cartao}){
    const lista = [], nomeProf = m => m.nome + ' · ' + Progressao.PROFISSOES[m.prof].nome;
    const teste = el('div'); teste.style.marginTop = '12px';
    teste.append(el('p', 'Só para testar:', 'nota'),
      botao(C.fundada ? 'Mudar a comunidade para cá' : 'Fundar aqui sem custo', () => fundar(true)), ' ',
      botao('+200 de crédito', () => { C.credito += 200; salvar(); }), ' ',
      botao('Chegar um recruta', () => { const faltam = Object.keys(OFICIOS).filter(p => ![...C.membros, ...C.espera].some(m => m.prof === p)); recrutar(faltam[Math.floor(Math.random() * faltam.length)] || 'professor'); if (C.fundada && !C.livros.length) reporLivros(); }), ' ',
      botao('Apagar a comunidade', () => { C = VAZIA(); salvar(); }));
    if (!C.fundada){
      lista.push(el('p', 'Para fundar: brasão nível ' + N.nivelDoBrasao + ', ' + N.custo.tabuas + ' tábuas e ' + N.custo.toras + ' toras perto de você. O acampamento fica no lugar onde você estiver.', 'nota'));
      const motivo = motivoParaNaoFundar();
      lista.push(cartao('Fundar a comunidade', [[motivo ? 'Falta: ' + motivo : 'Tudo pronto', motivo ? 'trava' : 'custo']], botao('Fundar aqui', () => fundar(false), !!motivo)));
      if (C.espera.length) lista.push(el('h4', 'Esperando um lugar seguro'), ...C.espera.map(m => cartao(nomeProf(m), [[OFICIOS[m.prof].faz]])));
      lista.push(teste); return lista;
    }
    lista.push(el('p', !aqui() ? 'Sua comunidade fica no outro mapa.' : dentro() ? 'Você está na comunidade.' : 'A comunidade está a ' + Math.round(distancia()) + ' m. Volte para negociar.', 'nota'));
    lista.push(el('h4', 'Quem mora aqui (' + C.membros.length + ')'));
    if (!C.membros.length) lista.push(el('p', 'Ninguém ainda. Ajude quem tem uma profissão: aparece nas missões.', 'nota'));
    for (const m of C.membros) lista.push(cartao(nomeProf(m), [[OFICIOS[m.prof].faz]]));
    if (!dentro()){ lista.push(teste); return lista; }
    if (temProfissao('medico')) lista.push(cartao('Posto de saúde', [['Vida cheia e sem doença']], botao('Ser tratado', tratar)));
    if (temProfissao('agricultor')) lista.push(cartao('Horta', [['Colheitas prontas: ' + C.colheita]], botao('Colher 1', colher, !C.colheita)));
    lista.push(el('h4', 'Crédito de troca: ' + C.credito));
    lista.push(el('p', 'Entregue o que sobra para ganhar crédito. Quem mora aqui baixa os preços.', 'nota'));
    for (const i of Inventario.itens().filter(i => valorDe(i) > 0)) lista.push(cartao(Itens.nome(i) + (i.n > 1 ? ' ×' + i.n : ''), [['Vale ' + Math.max(1, Math.round(valorDe(i) * N.venda)) + ' cada']], botao('Entregar 1', () => entregar(i))));
    if (Inventario.contar('tabua')) lista.push(cartao('Tábuas ×' + Inventario.contar('tabua'), [['Vale ' + Math.max(1, Math.round(VALOR_DA_TABUA * N.venda)) + ' cada']], botao('Entregar 1', entregarTabua)));
    lista.push(el('h4', 'Comprar'));
    const oferta = (id, nome, cheio, receber, cabeComo = id) => {
      const p = preco(id, cheio), d = descontoDe(id);
      lista.push(cartao(nome, [[p + ' de crédito' + (p < cheio ? ' (cheio: ' + cheio + ' · desconto de ' + d.quem.nome + ')' : ''), p < cheio ? 'custo' : '']], botao('Comprar', () => comprar(cabeComo, p, receber), C.credito < p)));
    };
    for (const t of VENDE){
      if (t === 'tabua') oferta('tabua', 'Tábua', VALOR_DA_TABUA * N.compra, () => Cena.madeira(1));
      else oferta(t, Itens.CAT[t].nome, Itens.CAT[t].valor * N.compra, () => Inventario.receber({tipo:t, n:1}));
    }
    for (const [id, valor] of VENDE_ARMAS) oferta(id, ARMAS[id].nome, valor, () => Inventario.receber({tipo:'arma', arma:id}), 'arma');
    for (const [slot, mais, valor] of VENDE_PECAS) oferta(slot, Pecas.nome(Pecas.nova(slot, structuredClone(mais))), valor, () => Inventario.receber(Pecas.nova(slot, structuredClone(mais))), 'peca');
    if (temProfissao('armeiro')){
      lista.push(el('h4', 'Do armeiro (pouco e caro)'));
      if (C.municao > 0) oferta('municao', 'Munição de pistola (restam ' + C.municao + ')', N.municao.preco, () => { C.municao--; Inventario.receber({tipo:'municao', n:1}); });
      if (C.pistola > 0) oferta('pistola', ARMAS.pistola.nome + ' (só há esta)', N.pistola.preco, () => { C.pistola--; Inventario.receber({tipo:'arma', arma:'pistola', balas:0}); }, 'arma');
      if (!C.municao && !C.pistola) lista.push(el('p', 'O armeiro não tem mais nada por enquanto.', 'nota'));
    }
    lista.push(el('h4', 'Livros de habilidades raras'));
    if (!C.livros.length) lista.push(el('p', 'Nenhum livro à venda agora.', 'nota'));
    for (const k of C.livros){
      const h = Progressao.HABILIDADES[k];
      oferta('livro', 'Livro: ' + h.nome, N.precoDoLivro, () => { C.livros.splice(C.livros.indexOf(k), 1); Inventario.receber({tipo:'livro', ensina:k, titulo:h.nome}); }, 'livro');
    }
    lista.push(teste); return lista;
  }

  /* ---------------------------------------------------------------- o acampamento em blocos */
  let malha = null;
  function montarMalha(){
    const api = f().api, q = [], b = (x, y, z, w, h, d, cor) => api.bloco(q, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, cor);
    /* fogueira: pedras em volta e lenha no meio */
    for (const [x, z] of [[-.34, -.34], [0, -.4], [.34, -.34], [.4, 0], [.34, .34], [0, .4], [-.34, .34], [-.4, 0]]) b(x, 0, z, .22, .14, .22, '#827E76');
    b(0, 0, 0, .46, .06, .1, '#4C3626'); b(0, .06, 0, .1, .06, .46, '#5E442F'); b(0, .12, 0, .16, .14, .16, '#E8741E'); b(0, .26, 0, .09, .12, .09, '#F5C518');
    /* barraca em degraus */
    for (let i = 0; i < 6; i++) b(-1.75, i * .17, 0, 1.5 - i * .24, .17, 1.9, i % 2 ? '#5C6B3A' : '#6A7A44');
    b(-1.75, 0, .956, .5, .62, .012, '#26261E');
    /* banca de troca */
    b(1.75, .72, 0, 1.2, .08, .6, '#8A6136'); for (const x of [1.2, 2.3]) for (const z of [-.24, .24]) b(x, 0, z, .08, .72, .08, '#5E3F1F');
    b(1.55, .8, 0, .26, .2, .26, '#B0956A'); b(1.95, .8, .06, .2, .12, .2, '#3A6EA5');
    /* mastro com a bandeira da sua comunidade */
    b(0, 0, -1.7, .1, 3.4, .1, '#5E442F'); b(.42, 2.75, -1.7, .74, .55, .05, '#F16A32'); b(.42, 2.9, -1.67, .3, .24, .012, '#F4F1E8'); b(.42, 2.9, -1.73, .3, .24, .012, '#F4F1E8');
    /* esteiras para dormir e um caixote */
    b(-.5, 0, 1.5, .7, .06, 1.1, '#7A6A55'); b(.45, 0, 1.5, .7, .06, 1.1, '#54606E'); b(1.6, 0, 1.2, .5, .4, .5, '#8A6136');
    return api.malha(q);
  }
  function desenhar(){
    if (!aqui()) return;
    const api = f().api; if (distancia() > 90) return;
    if (!malha) malha = montarMalha();
    api.desenha(malha, api.matriz([C.x, 0, C.z]));
  }
  function oferecer(e){
    if (!aqui() || Math.hypot(C.x + 1.75 - e.x, C.z - e.z) > 1.5) return null;
    return {tipo:'extra', pode:true, texto:'E: banca de troca da comunidade', faz:() => Progressao.abrir(true, 'comunidade')};
  }
  NPCCena.gancho.extras.push({passo, desenhar});
  Cena.ofertasExtras.push(oferecer);

  return {N, OFICIOS, tela, fundar, recrutar, temProfissao, dentro, estado:() => C};
})();
