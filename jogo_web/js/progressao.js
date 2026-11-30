/* PROGRESSÃO: experiência, nível, pontos de habilidade, habilidades, fabricação (craft), livros e o diário de pistas.
   Habilidades raras só se aprendem com um professor na comunidade ou depois de ler o livro certo.
   Não há receita de arma de fogo, munição nem explosivo: isso depende de um NPC especialista (regra do usuário).
   Números provisórios. O desenho por trás está em jogo/PROGRESSAO-E-CRAFT.md. Carregado depois de lenha.js. */
const Progressao = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof Inventario !== 'object' || !Inventario) return null;
  const $ = id => document.getElementById(id);
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));

  /* quanta experiência cada coisa dá */
  const XP = {caca:20, tarefa:60, historia:100, arvore:15, fabricar:8, zumbi:6, recruta:80, comunidade:120, livro:25, pista:30, forte:150, territorio:60};
  /* do nível n para o n+1 */
  const paraSubir = n => 100 + 40 * (n - 1);

  const PROFISSOES = {
    medico:{nome:'Médico'}, engenheiro:{nome:'Engenheiro'}, mecanico:{nome:'Mecânico'}, radio:{nome:'Operador de rádio'},
    agricultor:{nome:'Agricultor'}, professor:{nome:'Professor'}, armeiro:{nome:'Armeiro'},
  };
  /* efeito: o que a habilidade muda de verdade no jogo de hoje */
  const HABILIDADES = {
    costas1:{ramo:'Força', nome:'Costas fortes I', custo:1, desc:'Aguenta 5 kg a mais antes de o peso atrapalhar.', efeito:{carga:5}},
    costas2:{ramo:'Força', nome:'Costas fortes II', custo:2, pede:'costas1', nivel:4, desc:'Mais 5 kg.', efeito:{carga:5}},
    bolsos:{ramo:'Força', nome:'Bolsos bem arrumados', custo:1, desc:'Uma fileira a mais na grade da blusa e na da calça.', efeito:{bolsos:1}},
    tora1:{ramo:'Força', nome:'Jeito de carregar', custo:1, desc:'Carregar tora cansa e gasta 25% menos.', efeito:{forca:.25}},
    tora2:{ramo:'Força', nome:'Ombro calejado', custo:2, pede:'tora1', nivel:5, desc:'Mais 20% de economia e anda 15% mais rápido com a tora.', efeito:{forca:.2, passoCarga:.15}},
    resistencia:{ramo:'Sobrevivência', nome:'Fôlego para o dia todo', custo:1, desc:'Fome, sede e sono caem 20% mais devagar.', efeito:{resistencia:.2}},
    estomago:{ramo:'Sobrevivência', nome:'Estômago de ferro', custo:1, desc:'35% menos chance de adoecer com comida ruim.', efeito:{estomago:.35}},
    folego:{ramo:'Sobrevivência', nome:'Fôlego de rua', custo:1, desc:'O fôlego volta 15% mais rápido.', efeito:{folego:.15}},
    socorro:{ramo:'Sobrevivência', nome:'Primeiros socorros', custo:1, desc:'Bandagem e kit recuperam 40% mais. Libera o chá de ervas.', efeito:{curativo:.4}},
    coleta:{ramo:'Sobrevivência', nome:'Olho de catador', custo:1, desc:'Acha mais coisa vasculhando e colhendo.', efeito:{coleta:.12}},
    caca:{ramo:'Sobrevivência', nome:'Caçador', custo:1, desc:'Ao carnear, uma carne e uma gordura a mais.', efeito:{caca:1}},
    lenhador1:{ramo:'Madeira', nome:'Lenhador I', custo:1, desc:'25% menos machadadas para derrubar.', efeito:{lenhador:.25}},
    lenhador2:{ramo:'Madeira', nome:'Lenhador II', custo:2, pede:'lenhador1', nivel:4, desc:'Mais 20% de economia nas machadadas.', efeito:{lenhador:.2}},
    marcenaria:{ramo:'Madeira', nome:'Marcenaria', custo:1, desc:'Cada tora rende 2 tábuas a mais.', efeito:{tabuas:2}},
    marcenaria2:{ramo:'Madeira', nome:'Marcenaria fina', custo:2, pede:'marcenaria', nivel:5, desc:'Mais 2 tábuas por tora.', efeito:{tabuas:2}},
    costura:{ramo:'Ofícios', nome:'Costura', custo:1, desc:'Libera: bandagem melhor, corda, mochila, bolsa de perna, cinto, luvas e botas.'},
    ferramentas:{ramo:'Ofícios', nome:'Ferramentas de mão', custo:2, desc:'Libera: taco com pregos, lança, estilingue, colete improvisado e joelheiras.'},
    remendo:{ramo:'Ofícios', nome:'Remendar', custo:1, pede:'ferramentas', desc:'Libera consertar a arma que está na mão.'},
    armadilheiro:{ramo:'Ofícios', nome:'Armadilheiro', custo:2, desc:'Libera: tábua com pregos e fio com latas.'},
    energia:{ramo:'Tecnologia', nome:'Energia improvisada', custo:3, pede:'ferramentas', nivel:3, desc:'Libera o gerador e a lâmpada. O combustível sai da gordura, na fogueira.'},
    automacao:{ramo:'Tecnologia', nome:'Automação de segurança', custo:3, pede:'energia', nivel:5, desc:'Libera o alarme com sensor.'},
    drones:{ramo:'Tecnologia', nome:'Montagem de drones', custo:2, pede:'ferramentas', nivel:3, desc:'Libera montar os mini drones FPV de sucata, o protegido e o de corrida.'},
    drones2:{ramo:'Tecnologia', nome:'Drones de longo alcance', custo:3, pede:'drones', nivel:6, desc:'Libera o mini FPV de longo alcance e o drone FPV grande.'},
    /* o carisma pesa em todas as conversas (carisma.js) */
    labia1:{ramo:'Conversa', nome:'Boa conversa', custo:1, desc:'+1 de carisma.', efeito:{carisma:1}},
    labia2:{ramo:'Conversa', nome:'Jeito com as pessoas', custo:2, pede:'labia1', nivel:3, desc:'Mais 2 de carisma.', efeito:{carisma:2}},
    calma:{ramo:'Conversa', nome:'Sangue frio', custo:2, pede:'labia1', desc:'Quem conversa com você aguenta uma resposta ruim a mais antes de perder a paciência.', efeito:{calma:1}},
    leitura:{ramo:'Conversa', nome:'Ler as pessoas', custo:1, desc:'Mostra o jeito de falar que funciona e o que vai mal com cada pessoa.', efeito:{leitura:1}},
    medicina:{ramo:'Raras', nome:'Medicina de campo', custo:3, rara:'medico', desc:'Libera o kit de socorro. Curativos +40% e o remédio cura 30% mais rápido.', efeito:{curativo:.4, medicina:.3}},
    engenharia:{ramo:'Raras', nome:'Engenharia de abrigo', custo:3, rara:'engenheiro', desc:'Tapar e consertar janelas e portas gasta 1 tábua a menos.', efeito:{obra:1}},
    mecanica:{ramo:'Raras', nome:'Mecânica', custo:3, rara:'mecanico', desc:'Suas armas de mão se gastam 40% mais devagar.', efeito:{durabilidade:.4}},
    eletronica:{ramo:'Raras', nome:'Eletrônica de sobrevivência', custo:3, rara:'radio', desc:'Libera o rádio e a isca de barulho. Os chamados dizem de que facção são.', efeito:{radio:1}},
    plantio:{ramo:'Raras', nome:'Plantio', custo:3, rara:'agricultor', desc:'A horta da comunidade rende o dobro.', efeito:{horta:1}},
  };
  /* receitas: custo com os itens da mochila ('tabua' = tábuas). Só objetos de jogo, sem instrução real */
  const armaFeita = id => () => Inventario.receber({tipo:'arma', arma:id});
  const dar = (tipo, n = 1, mais = {}) => () => Inventario.receber({tipo, n, ...mais});
  const armadilha = id => () => { const a = Cena.armadilhas(); if (a) a.estoque[id]++; };
  const peca = (slot, mais) => () => Inventario.receber(Pecas.nova(slot, mais));
  const RECEITAS = {
    machadinha:{nome:'Machadinha de pedra', custo:{galho:1, pedra:2, pano:2}, desc:'A primeira ferramenta: corta árvore e carneia.', faz:armaFeita('machadinha')},
    /* a base de toras (oficina.js): o próprio lugar cobra o material, no chão e na mochila */
    parede:{nome:'Parede de toras', custo:{}, desc:'Duas toras no chão, perto de você. A parede fica na sua frente; encoste outra na ponta.', motivo:() => typeof Oficina === 'object' && Oficina ? Oficina.motivoDaParede() : 'indisponível', faz:() => { abrir(false); return typeof Oficina === 'object' && !!Oficina && Oficina.erguerParede(); }},
    bancada:{nome:'Bancada de trabalho', custo:{}, desc:'Duas toras no chão. Nela se fazem a picareta e o cavalete de serra.', motivo:() => !criativo() && typeof Oficina === 'object' && Oficina && Oficina.torasQueTenho() < Oficina.N.bancada.toras ? 'precisa de ' + Oficina.N.bancada.toras + ' toras no chão, perto (há ' + Oficina.torasQueTenho() + ')' : null, faz:() => { abrir(false); return typeof Oficina === 'object' && !!Oficina && Oficina.montarBancada(); }},
    fornalha:{nome:'Fornalha de pedra', custo:{}, desc:'12 pedras. Funde minério de ferro e de cobre.', motivo:() => !criativo() && typeof Oficina === 'object' && Oficina && Inventario.contar('pedra') < Oficina.N.fornalha.pedras ? 'precisa de ' + Oficina.N.fornalha.pedras + ' pedras (você tem ' + Inventario.contar('pedra') + ')' : null, faz:() => { abrir(false); return typeof Oficina === 'object' && !!Oficina && Oficina.montarFornalha(); }},
    tabuas:{nome:'Lascar tábuas de uma tora', custo:{}, machado:true, tora:true, desc:'A tora precisa estar perto de você, e a machadinha, com você.',
      faz:() => { const j = NPCCena.ferramentas().api.jog, t = Lenha.perto(j.x, j.z, 1.8)[0]; if (!t) return false; Lenha.consumir(t); Cena.madeira(Math.round(t.comp * 2) + bonus('tabuas')); return true; }},
    fogueira:{nome:'Fogueira', custo:{galho:4, pedra:4}, desc:'Monte pelo inventário. Assa carne, ferve água e faz carvão e combustível.', faz:dar('fogueira')},
    atadura:{nome:'Bandagem improvisada', custo:{pano:3}, faz:dar('bandagem')},
    ferro:{nome:'Sucata de latas', custo:{lata_vazia:3}, faz:dar('sucata')},
    cha:{nome:'Chá de ervas (remédio lento)', pede:'socorro', custo:{ervas:3, garrafa_vazia:1}, faz:dar('cha')},
    atadura2:{nome:'Bandagem bem feita (2)', pede:'costura', custo:{pano:3, linha:1}, faz:dar('bandagem', 2)},
    rolo:{nome:'Rolo de corda de pano', pede:'costura', custo:{pano:5}, faz:dar('corda')},
    bornal:{nome:'Mochila improvisada', pede:'costura', custo:{pano:6, couro:1, linha:2, corda:1}, faz:peca('mochila', {dados:{estilo:'improvisada', cor:'#7A6A4E', camo:false}})},
    bolsaPerna:{nome:'Bolsa de perna', pede:'costura', custo:{couro:1, pano:2, linha:1}, faz:peca('coxa', {dados:{cor:'#6B4A33'}})},
    cinto:{nome:'Cinto com bolsos', pede:'costura', custo:{couro:2, linha:1}, faz:peca('cinto', {dados:{cor:'#6B4A33'}})},
    luvas:{nome:'Luvas de couro', pede:'costura', custo:{couro:1, linha:1}, faz:peca('luvas', {dados:{estilo:'simples', cor:'#6B4A33'}})},
    botas:{nome:'Botas de couro', pede:'costura', custo:{couro:3, borracha:1, linha:2}, faz:peca('calcado', {cor:'#6B4A33', bota:true})},
    taco:{nome:'Taco com pregos', pede:'ferramentas', custo:{tabua:1, pregos:3, fita:1}, faz:armaFeita('taco_pregos')},
    lanca:{nome:'Lança de cabo de vassoura', pede:'ferramentas', custo:{galho:2, sucata:1, fita:2}, faz:armaFeita('lanca')},
    estilingue:{nome:'Estilingue', pede:'ferramentas', custo:{galho:1, borracha:1, couro:1}, faz:armaFeita('estilingue')},
    colete:{nome:'Colete improvisado', pede:'ferramentas', custo:{sucata:3, couro:2, fita:2}, faz:peca('colete', {dados:{estilo:'improvisado', cor:'#5D636B', camo:false}})},
    joelheiras:{nome:'Joelheiras', pede:'ferramentas', custo:{plastico:2, borracha:1, fita:1}, faz:peca('joelhos', {dados:{cor:'#39413A'}})},
    conserto:{nome:'Consertar a arma da mão', pede:'remendo', custo:{fita:1, pedra:1}, desc:'Zera o desgaste da arma de mão que você está segurando.',
      faz:() => { const m = NPCCena.ferramentas().mundo(), id = $('arma').value; if (!m.desgaste[id]){ NPCCena.ferramentas().api.aviso('Essa arma não está gasta', 1.6); return false; } delete m.desgaste[id]; return true; }},
    tabuaPregos:{nome:'Tábua com pregos (armadilha)', pede:'armadilheiro', custo:{tabua:1, pregos:2}, faz:armadilha('tabua')},
    fio:{nome:'Fio com latas (armadilha)', pede:'armadilheiro', custo:{corda:1, lata_vazia:3}, faz:armadilha('fio')},
    gerador:{nome:'Gerador improvisado', pede:'energia', custo:{peca:1, sucata:6, eletronico:2, corda:1}, faz:dar('gerador')},
    lampada:{nome:'Lâmpada com poste', pede:'energia', custo:{sucata:2, eletronico:1, plastico:1, pilha:1}, faz:dar('lampada')},
    alarme:{nome:'Alarme com sensor', pede:'automacao', custo:{eletronico:3, pilha:2, plastico:2, sucata:1}, faz:dar('alarme')},
    /* os drones saem com o controle. O que cada um faz está em drone-fpv.js (MODELOS) */
    droneSucata:{nome:'Mini FPV de sucata', pede:'drones', custo:{eletronico:1, pilha:1, lata_vazia:1, galho:2, fita:1}, desc:'O mais barato: voa pouco e perde o sinal perto.', faz:dar('drone_sucata')},
    droneWhoop:{nome:'Mini FPV protegido', pede:'drones', custo:{eletronico:2, pilha:1, plastico:3, fita:1}, desc:'O menorzinho: lento, difícil de acertar e aguenta batida.', faz:dar('drone_whoop')},
    droneCorrida:{nome:'Mini FPV de corrida', pede:'drones', custo:{eletronico:3, pilha:2, plastico:2, sucata:2, fita:1}, desc:'O mais rápido, mas a bateria é curta e ele é frágil.', faz:dar('drone_corrida')},
    droneLongo:{nome:'Mini FPV de longo alcance', pede:'drones2', custo:{eletronico:4, pilha:4, plastico:3, sucata:3, borracha:1}, desc:'Voa quase o dobro do tempo e vai mais longe.', faz:dar('drone_longo')},
    droneGrande:{nome:'Drone FPV com controle', pede:'drones2', custo:{eletronico:6, pilha:3, plastico:4, sucata:5, borracha:2, corda:1}, desc:'O grande: o mais resistente.', faz:dar('drone')},
    kit:{nome:'Kit de socorro', pede:'medicina', custo:{bandagem:3, remedio:1, pano:2}, faz:dar('kit')},
    radio:{nome:'Rádio de mão', pede:'eletronica', custo:{eletronico:3, pilha:1, plastico:2}, faz:dar('radio')},
    embaralhador:{nome:'Embaralhador de sinal', pede:'eletronica', custo:{radio:1, eletronico:4, pilha:2, plastico:2, fita:1}, desc:'Engana só as torretas da facção cujo chip você leva (tecla Y). Sem o chip, elas percebem e atiram.', faz:dar('embaralhador')},
    isca:{nome:'Isca de barulho (celular velho)', pede:'eletronica', custo:{radio:1, pilha:1, fita:1}, faz:armadilha('isca')},
  };
  const NOME_DO_CUSTO = t => t === 'tabua' ? 'tábua' : (Itens.CAT[t]?.nome || t).toLowerCase();

  /* ---------------------------------------------------------------- o que fica guardado no navegador */
  const VAZIO = () => ({xp:0, nivel:1, pontos:1, sabe:[], liberadas:[], pistas:[], linhas:{}});
  const CHAVE = typeof Modo === 'object' ? Modo.chave('wo-progresso') : 'wo-progresso';
  const criativo = () => typeof Modo === 'object' && Modo.criativo;
  let P = VAZIO();
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE));
    if (g){
      const n = (v, a, b, p) => Number.isFinite(v) ? preso(Math.floor(v), a, b) : p;
      P.xp = n(g.xp, 0, 1e7, 0); P.nivel = n(g.nivel, 1, 99, 1); P.pontos = n(g.pontos, 0, 99, 1);
      P.sabe = (Array.isArray(g.sabe) ? g.sabe : []).filter(k => HABILIDADES[k]);
      P.liberadas = (Array.isArray(g.liberadas) ? g.liberadas : []).filter(k => HABILIDADES[k]);
      P.pistas = (Array.isArray(g.pistas) ? g.pistas : []).filter(p => p && typeof p.texto === 'string').slice(0, 200);
      if (g.linhas && typeof g.linhas === 'object') for (const [k, v] of Object.entries(g.linhas)) if (/^[a-z]{1,20}$/.test(k) && Number.isFinite(v)) P.linhas[k] = preso(v | 0, 0, 20);
    }
  } catch (e){}
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(P)); } catch (e){} };
  const aviso = (t, d = 2) => NPCCena.ferramentas().api.aviso(t, d);

  const sabe = k => P.sabe.includes(k);
  const bonus = chave => P.sabe.reduce((s, k) => s + (HABILIDADES[k].efeito?.[chave] || 0), 0);
  const professor = prof => typeof Comunidade === 'object' && !!Comunidade?.temProfissao(prof);
  /* o professor da comunidade (de profissão "professor") deixa as habilidades comuns 1 ponto mais baratas */
  const custoDe = k => { if (criativo()) return 0; const h = HABILIDADES[k]; return Math.max(1, h.custo - (!h.rara && h.custo > 1 && professor('professor') ? 1 : 0)); };
  function travaDe(k){
    if (criativo()) return null;
    const h = HABILIDADES[k];
    if (h.rara && !P.liberadas.includes(k) && !professor(h.rara)) return 'rara: precisa de um(a) ' + PROFISSOES[h.rara].nome.toLowerCase() + ' na comunidade, ou do livro';
    if (h.pede && !sabe(h.pede)) return 'antes: ' + HABILIDADES[h.pede].nome;
    if (h.nivel && P.nivel < h.nivel) return 'a partir do nível ' + h.nivel;
    if (P.pontos < custoDe(k)) return 'faltam pontos';
    return null;
  }
  function aprender(k){
    if (sabe(k) || travaDe(k)) return false;
    P.pontos -= custoDe(k); P.sabe.push(k); salvar(); aviso('Você aprendeu: ' + HABILIDADES[k].nome, 2.4); return true;
  }
  function ganhar(oque, vezes = 1){
    const v = (XP[oque] || 0) * vezes; if (!v) return;
    P.xp += v;
    let subiu = 0;
    while (P.nivel < 99 && P.xp >= paraSubir(P.nivel)){ P.xp -= paraSubir(P.nivel); P.nivel++; P.pontos += P.nivel % 5 === 0 ? 2 : 1; subiu++; }
    salvar(); mostrarNivel();
    if (subiu) aviso('Nível ' + P.nivel + '! Você tem ' + P.pontos + (P.pontos > 1 ? ' pontos' : ' ponto') + ' de habilidade (K)', 3.4);
  }
  /* livro: libera uma habilidade rara para ser aprendida. true = o livro foi lido e se vai */
  function lerLivro(item){
    const k = item.ensina, h = HABILIDADES[k]; if (!h){ aviso('As páginas estão ilegíveis', 1.6); return false; }
    if (sabe(k) || P.liberadas.includes(k)){ aviso('Você já sabe o que há neste livro', 1.8); return false; }
    P.liberadas.push(k); salvar(); ganhar('livro'); aviso('Livro lido: agora dá para aprender “' + h.nome + '” (' + h.custo + ' pontos, tecla K)', 3.6); return true;
  }
  function anotar(texto, fac){
    if (P.pistas.some(p => p.texto === texto)) return;
    P.pistas.push({texto, fac:fac || null}); salvar(); ganhar('pista'); aviso('Anotado no diário (K): uma pista nova', 3);
  }
  const linha = fac => P.linhas[fac] || 0;
  function avancarLinha(fac, passo){ if (passo > linha(fac)){ P.linhas[fac] = passo; salvar(); } }

  /* ---------------------------------------------------------------- fabricar */
  function motivoDaReceita(id){
    const r = RECEITAS[id];
    if (r.motivo){ const m = r.motivo(); if (m) return m; }
    if (criativo()) return r.tora && !semTora() ? null : r.tora ? 'não há tora perto de você' : null;
    if (r.pede && !sabe(r.pede)) return 'precisa da habilidade ' + HABILIDADES[r.pede].nome;
    for (const [t, q] of Object.entries(r.custo)) if (Inventario.contar(t) < q) return 'falta ' + NOME_DO_CUSTO(t);
    if (r.machado && !(['machadinha', 'machado_placa'].includes($('arma').value) || Inventario.itens().some(i => i.tipo === 'arma' && ['machadinha', 'machado_placa'].includes(i.arma)))) return 'precisa de uma machadinha';
    if (r.tora){ const j = NPCCena.ferramentas().api.jog; if (typeof Lenha !== 'object' || !Lenha?.perto(j.x, j.z, 1.8).length) return 'não há tora perto de você'; }
    return null;
  }
  const semTora = () => { const j = NPCCena.ferramentas().api.jog; return typeof Lenha !== 'object' || !Lenha?.perto(j.x, j.z, 1.8).length; };
  function fabricar(id){
    const r = RECEITAS[id], f = NPCCena.ferramentas(), m = f.mundo();
    if (motivoDaReceita(id)) return false;
    if (m.zumbis.some(z => Combate.vivo(z) && Math.hypot(z.x - f.api.jog.x, z.z - f.api.jog.z) < 6)){ aviso('Não dá para fabricar com zumbi por perto', 1.8); return false; }
    /* o gasto vem antes: o que sair da receita já pode usar o lugar que sobrou */
    const gasto = criativo() ? [] : Object.entries(r.custo);
    for (const [t, q] of gasto) Inventario.gastar(t, q);
    if (r.faz() === false){ for (const [t, q] of gasto) t === 'tabua' ? Cena.madeira(q) : Inventario.receber({tipo:t, n:q}); return false; }
    f.api.tocar('material', [f.api.jog.x, 1, f.api.jog.z], 'taco_pregos');
    ganhar('fabricar'); aviso('Feito: ' + r.nome, 1.8); return true;
  }

  /* ---------------------------------------------------------------- a tela */
  let janela = null, aba = 'habilidades', aberta = false;
  const el = (tag, texto, classe) => { const x = document.createElement(tag); if (texto) x.textContent = texto; if (classe) x.className = classe; return x; };
  const botao = (texto, faz, desligado) => { const b = el('button', texto); b.type = 'button'; b.disabled = !!desligado; b.addEventListener('click', () => { b.blur(); faz(); desenhar(); }); return b; };
  const ABAS = [['habilidades', 'Habilidades'], ['fabricar', 'Fabricar'], ['comunidade', 'Comunidade'], ['diario', 'Diário']];
  function abrir(sim, qual){
    if (qual) aba = qual;
    aberta = sim; janela.hidden = !sim; document.body.classList.toggle('progressoAberto', sim);
    const f = NPCCena.ferramentas();
    if (sim){ f.api.parar(); Estande.soltarMouse?.(); desenhar(); }
    else if (typeof Partida === 'object' && Partida.cheia() && !f.mundo().jog.morto) Partida.travar();
  }
  function cartao(titulo, linhas, acao){
    const d = el('div', '', 'cartao'), t = el('div'); t.append(el('b', titulo));
    for (const [texto, classe] of linhas) if (texto) t.append(el('span', texto, classe));
    d.append(t); if (acao) d.append(acao); return d;
  }
  function conteudo(){
    if (aba === 'habilidades'){
      const lista = [el('p', 'Pontos livres: ' + P.pontos + '. Experiência vem de tarefas, zumbis, árvores, fabricação, pistas e recrutas.', 'nota')];
      if (typeof Carisma === 'object' && Carisma){
        const c = Carisma.nivel(null);
        lista.push(cartao('Carisma ' + c + ' de 10 (' + Carisma.NOME_FAIXA[Carisma.faixaDe(c)] + ')', [[Carisma.parcelas(null).map(([r, v]) => r + ' ' + (v > 0 ? '+' : '') + v).join(' · ')], ['Sobe com as habilidades de Conversa, com a prática (a cada ' + Carisma.N.praticaPorPonto + ' conversas que dão certo, +1, até +' + Carisma.N.praticaMax + ') e com o brasão de quem você fala. Arma na mão, fome, sede, sono e doença atrapalham.']]));
      }
      let ramo = '';
      for (const [k, h] of Object.entries(HABILIDADES)){
        if (h.ramo !== ramo){ ramo = h.ramo; lista.push(el('h4', ramo === 'Raras' ? 'Raras (professor na comunidade ou livro)' : ramo)); }
        const trava = travaDe(k), c = cartao(h.nome + (sabe(k) ? ' ✓' : ''), [[h.desc], [sabe(k) ? '' : trava ? 'Travada — ' + trava : 'Custa ' + custoDe(k) + (custoDe(k) > 1 ? ' pontos' : ' ponto'), trava ? 'trava' : 'custo']], sabe(k) ? null : botao('Aprender', () => aprender(k), !!trava));
        if (sabe(k)) c.classList.add('sabida');
        lista.push(c);
      }
      return lista;
    }
    if (aba === 'fabricar'){
      const lista = [el('p', 'Arma de fogo, munição e explosivo não se fabricam: dependem de um especialista.', 'nota')];
      const ordem = Object.entries(RECEITAS).map(([id, r]) => ({id, r, motivo:motivoDaReceita(id)})).sort((a, b) => !!a.motivo - !!b.motivo);
      for (const {id, r, motivo} of ordem){
        const custo = Object.entries(r.custo).map(([t, q]) => q + ' ' + NOME_DO_CUSTO(t) + ' (tem ' + Inventario.contar(t) + ')').join(' · ') || (r.tora ? 'uma tora por perto' : '');
        const faltando = Object.keys(r.custo).filter(t => t !== 'tabua' && Inventario.contar(t) < r.custo[t] && Itens.CAT[t]?.onde);
        const onde = faltando.map(t => Itens.CAT[t].nome + ': ' + Itens.CAT[t].onde).join(' · ');
        lista.push(cartao(r.nome, [[criativo() ? 'De graça no criativo' : custo], [r.desc], [motivo ? 'Falta: ' + motivo : '', 'trava'], [motivo && onde ? 'Onde achar — ' + onde : '']], botao('Fabricar', () => fabricar(id), !!motivo)));
      }
      lista.push(el('h4', 'Matérias-primas'));
      for (const [t, d] of Object.entries(Itens.CAT).filter(([, d]) => d.material)) lista.push(cartao(d.icone + ' ' + d.nome + ' · você tem ' + Inventario.contar(t), [[d.onde]]));
      return lista;
    }
    if (aba === 'comunidade') return typeof Comunidade === 'object' && Comunidade ? Comunidade.tela({el, botao, cartao}) : [el('p', 'A comunidade não está disponível.', 'nota')];
    const lista = [el('p', 'O que você descobriu. As pistas sobre o que as facções escondem aparecem nas missões de história.', 'nota')];
    const nomes = Object.entries(P.linhas).filter(([, v]) => v > 0).map(([fac, v]) => NPCs.nomeDaFaccao(fac) + ': capítulo ' + v);
    if (nomes.length) lista.push(el('p', 'Histórias em andamento: ' + nomes.join(' · ')));
    for (const p of [...P.pistas].reverse()) lista.push(cartao(p.fac ? NPCs.nomeDaFaccao(p.fac) : 'Pista', [[p.texto]]));
    if (!P.pistas.length) lista.push(el('p', 'Nenhuma pista ainda.'));
    return lista;
  }
  function desenhar(){
    if (!aberta) return;
    const topo = janela.querySelector('.topo');
    topo.querySelector('b').textContent = 'Nível ' + P.nivel + ' · ' + P.xp + ' de ' + paraSubir(P.nivel) + ' de experiência';
    topo.querySelector('i span').style.width = Math.min(100, P.xp / paraSubir(P.nivel) * 100) + '%';
    janela.querySelector('.abas').replaceChildren(...ABAS.map(([id, nome]) => { const b = botao(nome, () => { aba = id; }); if (id === aba) b.classList.add('ativa'); return b; }));
    const corpo = janela.querySelector('.miolo'), rolagem = corpo.dataset.aba === aba ? corpo.scrollTop : 0;
    corpo.replaceChildren(...conteudo()); corpo.dataset.aba = aba; corpo.scrollTop = rolagem;
  }
  function mostrarNivel(){ const b = $('abrirProgresso'); if (b) b.textContent = '⭐ Nível ' + P.nivel + (P.pontos ? ' · ' + P.pontos + ' pt' : '') + ' (K)'; }
  function montarTela(){
    const tela = document.querySelector('.tela');
    janela = el('div'); janela.id = 'progresso'; janela.hidden = true;
    janela.innerHTML = '<div class="topo"><b></b><button type="button" class="fechar" aria-label="Fechar">✕</button><i><span></span></i></div><div class="abas"></div><div class="miolo"></div>';
    janela.querySelector('.fechar').addEventListener('click', () => abrir(false));
    const bt = el('button'); bt.type = 'button'; bt.id = 'abrirProgresso'; bt.addEventListener('click', () => { bt.blur(); Arena.liberarJogo(); abrir(!aberta); });
    for (const x of [janela, bt]){ for (const t of ['pointerdown', 'mousedown', 'click', 'wheel']) x.addEventListener(t, e => e.stopPropagation()); tela.append(x); }
    mostrarNivel();
  }
  for (const tipo of ['keydown', 'keyup']) addEventListener(tipo, e => {
    if (e.target?.matches?.('input[type=text], input[type=number], textarea') || NPCCena.gancho.eventos?.conversando()) return;
    const k = e.key.toLowerCase(), aperta = tipo === 'keydown' && !e.repeat;
    if (k === 'k' && !e.ctrlKey){ e.stopImmediatePropagation(); if (aperta){ Arena.liberarJogo(); abrir(!aberta); } return; }
    if (aberta){ e.stopImmediatePropagation(); if (aperta && k === 'escape') abrir(false); }
  }, true);

  /* os zumbis que caem contam experiência */
  let abatidosAntes = 0;
  function passo(){
    const m = NPCCena.ferramentas().mundo();
    if (m.abatidos > abatidosAntes) ganhar('zumbi', m.abatidos - abatidosAntes);
    abatidosAntes = m.abatidos;
    if (aberta && (m.jog.agarrado || m.jog.morto)) abrir(false);
  }

  const estilo = document.createElement('style');
  estilo.textContent = `#abrirProgresso{position:absolute;right:12px;bottom:124px;z-index:4;background:rgba(23,23,26,.86);color:#fff;border:1px solid rgba(241,106,50,.8);padding:7px 11px;font:800 12px Inter,system-ui,sans-serif;cursor:pointer}
    body.celular #abrirProgresso{right:auto;left:10px;bottom:auto;top:150px}
    #progresso{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(640px,calc(100% - 16px));height:min(620px,calc(100% - 16px));display:flex;flex-direction:column;z-index:10;background:rgba(17,17,20,.97);color:#f5f5ef;border-top:4px solid var(--laranja);font:13px Inter,system-ui,sans-serif}
    #progresso .topo{display:grid;grid-template-columns:1fr auto;gap:4px 8px;align-items:center;padding:9px 12px 4px}#progresso .topo i{grid-column:1/-1;display:block;height:7px;background:rgba(255,255,255,.14)}#progresso .topo i span{display:block;height:100%;background:var(--laranja)}
    #progresso .abas{display:flex;gap:4px;padding:6px 12px;flex-wrap:wrap}#progresso .miolo{overflow:auto;padding:0 12px 12px;flex:1}
    #progresso button{background:#2a2a30;color:#fff;border:1px solid rgba(255,255,255,.25);padding:6px 10px;font:700 12px Inter,system-ui,sans-serif;cursor:pointer}#progresso button:hover:not(:disabled){background:var(--laranja);color:#17171a}#progresso button:disabled{opacity:.38;cursor:default}#progresso button.ativa{background:var(--laranja);color:#17171a}
    #progresso h4{margin:10px 0 4px;color:var(--laranja)}#progresso .nota{color:#b9b9be;margin:4px 0 8px}
    #progresso .cartao{display:flex;gap:10px;align-items:center;border-top:1px solid rgba(255,255,255,.12);padding:7px 0}#progresso .cartao div{flex:1}#progresso .cartao b{display:block}#progresso .cartao span{display:block;font-size:12px;color:#cfcfd3;line-height:1.35}#progresso .cartao span.trava{color:#e8a25a}#progresso .cartao span.custo{color:#7fd69b}#progresso .cartao.sabida b{color:#7fd69b}
    body.conversando #abrirProgresso,body.mochilaAberta #abrirProgresso{display:none}#progresso[hidden]{display:none}`;
  document.head.append(estilo);
  montarTela();
  NPCCena.gancho.telas.push(() => aberta);
  NPCCena.gancho.extras.push({passo, zerar(){ abatidosAntes = 0; if (aberta) abrir(false); }});

  return {XP, HABILIDADES, RECEITAS, PROFISSOES, bonus, sabe, aprender, ganhar, lerLivro, anotar, linha, avancarLinha, fabricar, motivoDaReceita, abrir, desenhar,
    estado:() => P, apagar(){ P = VAZIO(); salvar(); mostrarNivel(); desenhar(); }};
})();
