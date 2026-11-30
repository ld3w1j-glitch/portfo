/* RENDIÇÃO E PEDIDO DE AJUDA (pedido do usuário): um NPC muito mal e sozinho, ao te encontrar, se rende e pede
   ajuda. Ele precisa te convencer. Se você aceitar, a ajuda depende do problema:
   - ferimento: arrumar remédio, bandagem ou kit;  - fome: comida;  - sede: alguma coisa de beber;
   - cansaço: levar até um lugar onde possa descansar (ele te segue).
   Às vezes é isca (menos que nas tarefas): perguntando, com carisma, dá para arrancar a verdade antes.
   Todos os números são PROVISÓRIOS. Falas em rendicao-falas.js. Usa a caixa de conversa de eventos.js.
   Carregado depois de sobrevivencia.js. */
const Rendicao = (() => {
  if (typeof Sobrevivencia !== 'object' || !Sobrevivencia || typeof Eventos !== 'object' || !Eventos?.ui) return null;
  const F = RENDICAO_FALAS, UI = Eventos.ui, SOB = Sobrevivencia;
  const S = () => NPCCena.estado();
  const f = () => NPCCena.ferramentas();
  const eu = () => f().api.jog;
  const um = l => l[Math.floor(Math.random() * l.length)];
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const K = () => typeof Carisma === 'object' && Carisma ? Carisma : null;
  const inv = () => typeof Inventario === 'object' && Inventario ? Inventario : null;
  const nomeDoItem = t => (typeof Itens === 'object' && Itens.CAT[t]?.nome || t).toLowerCase();

  const N = {
    muitoMal:{vida:35, fome:12, sede:12, sono:10},
    ve:14, sozinho:12, inimigo:8, zumbi:5,       /* só se rende quando te vê, sem os dele por perto e sem briga em cima */
    conversa:2.4, passo:1.5, seguir:1.7, longe:18, espera:420, descanso:14, perto:2.6, deNovo:300,
    isca:.35,                                     /* a chance de ser isca = a chance de traição da facção vezes isto */
  };
  const SERVE = {ferimento:['bandagem', 'remedio', 'kit'], fome:['lata', 'pao', 'fruta', 'sardinha', 'biscoito', 'queijo', 'pao_queijo', 'banana', 'laranja', 'rapadura', 'carne_assada'], sede:['agua', 'refri', 'leite', 'cafe']};
  const PRECISA = {ferimento:'remédio, bandagem ou kit', fome:'comida', sede:'água ou outra bebida', sono:'um lugar para descansar'};
  const NOME = {ferimento:'ferido', fome:'com fome', sede:'com sede', sono:'exausto'};
  /* o que cada um pode oferecer em troca */
  const OFERTA = {mandu:{tipo:'agua', n:1}, tropeiros:{tipo:'cafe', n:2}, asfalto:{tipo:'sucata', n:3}, serra:{tipo:'pregos', n:3}, safra:{tipo:'sementes', n:2}, viralatas:{tipo:'fita', n:2}, mantiqueira:{tipo:'bandagem', n:2}};
  const SEGUNDA = {tipo:'pilha', n:2};

  /* o que está pior nele agora, e que ele não resolve sozinho: [problema, quanto] */
  function problemas(n){
    const l = [], nec = n.nec;
    if (n.vida <= N.muitoMal.vida && !(n.bolsa?.remedio > 0)) l.push(['ferimento', N.muitoMal.vida - n.vida + 6]);
    if (nec){
      if (nec.sede <= N.muitoMal.sede && !(n.bolsa.agua > 0)) l.push(['sede', N.muitoMal.sede - nec.sede + 5]);
      if (nec.fome <= N.muitoMal.fome && !(n.bolsa.comida > 0)) l.push(['fome', N.muitoMal.fome - nec.fome + 3]);
      if (nec.sono <= N.muitoMal.sono) l.push(['sono', N.muitoMal.sono - nec.sono + 1]);
    }
    return l.sort((a, b) => b[1] - a[1]).map(p => p[0]);
  }

  /* ---------------------------------------------------------------- quando ele decide se render */
  const PODE = ['rotina', 'folga', 'curioso', 'voltando', 'investigando', 'procurando', 'avancando', 'combate', 'abrigado', 'avisando', 'fugindo', 'desconfiado', 'estranhando'];
  let atual = null, relogio = 0, faixa = null, textoDaFaixa = '';
  const zumbiPerto = (q, raio) => f().mundo().zumbis.some(z => Combate.vivo(z) && dist(z, q) < raio);
  function serve(n){
    const j = eu(), m = f().mundo();
    if (!NPCs.vivo(n) || !PODE.includes(n.estado) || n.civil || n.evento || n.forte || n.daComunidade || n.traidor || n.briga || n.bicho || n.emPapo || n.resgate || n.rendido) return false;
    if (n.pediuAte > S().tempo || !problemas(n).length || dist(n, j) > N.ve || m.jog.morto || m.fantasma) return false;
    if (NPCCena.ateOnde(n, 1.5, {x:j.x, z:j.z}, 1.4) < 1) return false;
    if (S().lista.some(o => o !== n && NPCs.vivo(o) && o.estado !== 'caido' && o.fac === n.fac && o.vida > 40 && dist(o, n) < N.sozinho)) return false;
    if (S().lista.some(o => o !== n && NPCs.vivo(o) && o.estado !== 'caido' && NPCs.inimigos(S(), n, o) && dist(o, n) < N.inimigo)) return false;
    return !zumbiPerto(n, N.zumbi);
  }
  function chanceDeIsca(fac){
    const modo = typeof Eventos.CFG === 'object' ? Eventos.CFG.traicao : 'chance';
    if (modo === 'nunca') return 0; if (modo === 'sempre') return 1;
    const x = typeof EVENTOS_FALAS === 'object' ? EVENTOS_FALAS.faccoes[fac] : null, c = K()?.nivel(fac) ?? 5;
    return preso((x?.chanceDeTraicao ?? .2) * N.isca * preso(1 - (c - 5) * .06, .7, 1.3), 0, .5);
  }
  function render(n){
    const problema = problemas(n)[0]; if (!problema || atual) return false;
    SOB.parar(n, false);
    const oferta = {...(OFERTA[n.fac] || OFERTA.mandu)};
    atual = {n, problema, fase:'vindo', t:0, isca:Math.random() < chanceDeIsca(n.fac), confessou:false, ouvidos:new Set(), oferta:[oferta], dica:false, recusas:0, ajudando:false, destino:null, prazo:N.espera, dormiu:0, resolvidos:[]};
    Object.assign(n, {estado:'entregue', tempo:0, rendido:true, relacao:'amiga', alvo:null, ultimo:null, vaga:null, vai:null, olha:eu(), gesto:{nome:'rendido', desde:S().tempo, dono:'rendicao'}, reacaoE:null, contraZumbi:null, agachado:false});
    n.percep.clear();
    n.balao = {texto:um(F.chegando[problema]), t:3.2};
    NPCCena.gancho.posar?.(1);
    f().api.aviso('🏳 ' + (NPCs.nomeDaFaccao(n.fac)) + ': um deles se rendeu (' + NOME[problema] + ')', 3.2);
    SOB.contar(NPCs.nomeDaFaccao(n.fac) + ': um se rendeu a você, ' + NOME[problema]);
    return true;
  }
  const gesto = nome => { atual.n.gesto = nome ? {nome, desde:S().tempo, dono:'rendicao'} : null; };
  const sentado = () => gesto(atual.problema === 'ferimento' ? 'luto_joelho' : 'sentado');
  function soltarEle(estado, relacao){
    const n = atual.n;
    n.rendido = false; n.vai = null; n.olha = null; if (n.gesto?.dono === 'rendicao') n.gesto = null;
    if (NPCs.vivo(n) && n.estado === 'entregue'){
      n.estado = estado; n.tempo = 0; if (!n.posto) n.posto = {x:n.x, z:n.z, rumo:n.rumo};
    }
    if (relacao !== undefined) n.relacao = relacao;
    n.percep.delete('eu'); n.pediuAte = S().tempo + N.deNovo;
    atual = null;
  }
  function encerrar(como){
    if (!atual) return;
    if (UI.atual()?.com === atual.n) UI.fechar();
    if (como === 'atacado'){ const n = atual.n; if (NPCs.vivo(n)) n.balao = {texto:F.atacado, t:2.4}; soltarEle(n.estado, null); }
    else if (como === 'foi') soltarEle('voltando', 'desconfiada');
    else soltarEle('voltando', atual.n.relacao);
  }

  /* ---------------------------------------------------------------- a conversa */
  const textoDaOferta = () => atual.oferta.map(o => o.n + '× ' + nomeDoItem(o.tipo)).join(' e ');
  const tenho = () => (SERVE[atual.problema] || []).filter(t => (inv()?.contar(t) || 0) > 0);
  function faixaDaConversa(){
    const n = atual.n, q = ['porque', 'armadilha', 'ganho', 'houve'].filter(k => atual.ouvidos.has(k)).length;
    const car = K() ? 'Carisma ' + K().nivel(n.fac) + ' de 10 · ' : '';
    return {texto:car + 'Problema: ' + NOME[atual.problema] + ' (precisa de ' + PRECISA[atual.problema] + ') · vida ' + Math.round(n.vida) + (n.nec ? ' · ' + SOB.resumoDe(n) : '') + ' · argumentos ouvidos ' + q + ' de 4', degrau:atual.problema === 'ferimento' ? 2 : 1, dica:''};
  }
  function falar(texto, jogador = 'escuta'){ UI.jogador(jogador); UI.dizer(texto, 'pede'); UI.mostrar(); }
  function perguntar(id){
    const n = atual.n, x = atual;
    x.ouvidos.add(id);
    if (id === 'houve') return falar(um(F.oqueHouve[x.problema]));
    if (id === 'porque') return falar(F.porque[n.fac] || F.porque.mandu);
    if (id === 'ganho'){ x.dica = true; return falar(F.ganho + textoDaOferta() + '.' + F.contaDica); }
    /* a pergunta da armadilha: quem é isca mente; com carisma, ele entrega o jogo ou você percebe */
    if (!x.isca) return falar(um(F.juro), 'nega');
    const k = K();
    if (k){
      const r = k.tentar(n, 'verdade', 'direto');
      if (r.ok){ x.isca = false; x.confessou = true; return falar(F.confessa, 'nega'); }
      if (k.percebe(n.fac)) f().api.aviso(F.percebe, 3.4);
    }
    falar(um(F.mentira), 'nega');
  }
  /* os botões, conforme a hora */
  function montar(botao, no){
    const x = atual; if (!x) return;
    if (x.ajudando){
      /* voltou com o que prometeu */
      const lista = tenho();
      for (const t of lista.slice(0, 4)) botao('Dar ' + nomeDoItem(t) + ' (você tem ' + inv().contar(t) + ')', () => entregar(t), 'ajuda');
      botao(lista.length ? 'Ainda não.' : 'Ainda estou procurando.', () => UI.fechar());
      botao('Desistir de ajudar.', () => { UI.fechar(); x.n.balao = {texto:um(F.adeus), t:3}; encerrar('foi'); });
      return;
    }
    if (no === 'ajuda'){
      if (x.problema === 'sono') botao('Vem comigo. Vou te levar para um lugar onde dê para descansar.', () => levar(), 'ajuda');
      else {
        for (const t of tenho().slice(0, 4)) botao('Toma agora: ' + nomeDoItem(t) + ' (você tem ' + inv().contar(t) + ')', () => entregar(t), 'ajuda');
        botao('Não tenho aqui. Vou arrumar ' + PRECISA[x.problema] + ' e volto.', () => buscar(), 'ajuda');
      }
      botao('↩ Voltar', () => UI.irPara('papo'));
      return;
    }
    if (!x.ouvidos.has('houve')) botao('O que aconteceu com você?', () => perguntar('houve'));
    if (!x.ouvidos.has('porque')) botao('Por que eu ajudaria alguém de ' + NPCs.nomeDaFaccao(x.n.fac) + '?', () => perguntar('porque'));
    /* sem porcentagem aqui: mostrá-la só quando é isca entregaria a resposta */
    if (!x.ouvidos.has('armadilha')) botao('Como eu sei que isso não é uma armadilha?', () => perguntar('armadilha'));
    if (!x.ouvidos.has('ganho')) botao('E o que eu ganho com isso?', () => perguntar('ganho'));
    botao('Tá. Eu te ajudo.', () => { UI.irPara('ajuda'); }, 'ajuda');
    botao(x.recusas ? 'Não. Já decidi.' : 'Não vou te ajudar.', () => recusar(), 'perigo');
    botao('Espera aí. (fechar e pensar)', () => UI.fechar());
  }
  /* na primeira recusa ele ainda tenta te convencer */
  function recusar(){
    const x = atual;
    if (!x.recusas){
      x.recusas = 1; x.oferta.push({...SEGUNDA}); x.dica = true;
      return falar(um(F.insiste) + nomeDoItem(SEGUNDA.tipo) + ' (' + SEGUNDA.n + '). Fica com ' + textoDaOferta() + ', e o que eu souber daqui.', 'nega');
    }
    const n = x.n, adeus = um(F.adeus);
    UI.fechar(); n.balao = {texto:adeus, t:3.4}; encerrar('foi');
    SOB.contar('Você não ajudou quem se rendeu');
  }
  function buscar(){
    const x = atual; x.ajudando = true; x.fase = 'esperando';
    UI.fechar(); x.n.balao = {texto:F.espera[x.problema], t:4}; sentado();
    f().api.aviso('Arrume ' + PRECISA[x.problema] + ' e volte até ele', 3);
  }
  function entregar(tipo){
    const x = atual, n = x.n;
    if (!inv() || !inv().contar(tipo)) return;
    inv().gastar(tipo, 1);
    if (x.problema === 'ferimento'){ n.vida = Math.max(n.vida, tipo === 'kit' ? 85 : 65); n.sombra.vida = n.vida; n.bracoFerido = false; n.lento = 0; }
    else if (n.nec){ n.nec[x.problema] = 85; n.vida = Math.max(n.vida, 45); n.sombra.vida = n.vida; }
    UI.fechar(); n.balao = {texto:x.problema === 'ferimento' ? 'Isso… agora estanca.' : 'Meu Deus… obrigado.', t:2.6};
    resolveu();
  }
  /* resolvido um problema, ainda pode sobrar outro */
  function resolveu(){
    const x = atual, n = x.n; x.resolvidos.push(x.problema);
    if (x.isca) return trair();
    const outro = problemas(n).find(p => !x.resolvidos.includes(p));
    if (outro){
      x.problema = outro; x.ajudando = true; x.fase = 'esperando'; x.prazo = N.espera; sentado();
      n.balao = {texto:outro === 'sono' ? 'Ainda não aguento andar sozinho… preciso dormir um pouco.' : 'E se tiver ' + PRECISA[outro] + '… ainda preciso.', t:4};
      if (outro === 'sono') x.ajudando = false, x.fase = 'chamando';
      return;
    }
    agradecer();
  }
  function agradecer(){
    const x = atual, n = x.n, fac = n.fac;
    n.balao = {texto:F.obrigado[fac] || F.obrigado.mandu, t:4.5};
    for (const o of x.oferta) inv()?.receber({...o});
    let extra = '';
    if (x.dica && typeof Papo === 'object' && Papo) extra = ' Ele contou: “' + Papo.dicaDaArea(n) + '”';
    const r = Eventos.contarTarefa(fac);
    if (typeof Progressao === 'object') Progressao?.ganhar('tarefa');
    UI.cartao(fac, 'Você ajudou quem se rendeu', 'Recebeu ' + textoDaOferta() + '. Conta como tarefa para eles (' + r.feitas + ').' + extra, true);
    if (n.arma === 'nenhum') n.arma = n.reserva || 'faca_combate';
    SOB.contar('Você ajudou: ' + NPCs.nomeDaFaccao(fac) + ' agora te trata como amigo');
    soltarEle('voltando', 'amiga');
  }
  /* era isca: dois dos dele aparecem e ele vira contra você */
  function trair(){
    const x = atual, n = x.n, fac = n.fac, j = eu();
    n.rendido = false; n.vida = Math.max(n.vida, 55); n.sombra.vida = n.vida; if (n.arma === 'nenhum') n.arma = n.reserva || 'faca_combate';
    const viram = [n];
    for (let i = 0; i < 2; i++) for (let k = 0; k < 40; k++){
      const a = Math.random() * 6.28, r = 7 + Math.random() * 4, p = {x:j.x + Math.sin(a) * r, z:j.z + Math.cos(a) * r};
      if (!NPCCena.livre(p.x, p.z)) continue;
      viram.push(NPCs.novo(S(), {fac, papel:i ? 'olheiro' : 'frente', x:p.x, z:p.z, rumo:Math.atan2(j.x - p.x, j.z - p.z), armas:'perto'})); break;
    }
    NPCCena.gancho.posar?.(1);
    for (const o of viram) NPCs.provocar(S(), o, j, o === n ? 1.6 : 1.9);
    n.balao = {texto:F.isca, t:3};
    UI.cartao(fac, 'Era uma isca!', 'Só este grupo se virou contra você. Defender-se não tira reputação.', false);
    SOB.contar('A rendição era uma isca de ' + NPCs.nomeDaFaccao(fac));
    n.pediuAte = S().tempo + N.deNovo; atual = null;
  }

  /* ---------------------------------------------------------------- levar para descansar */
  const livreDePerigo = q => !zumbiPerto(q, 8) && !S().lista.some(o => NPCs.vivo(o) && o !== atual.n && o.estado !== 'caido' && NPCs.relacaoDe(S(), o) === 'hostil' && dist(o, q) < 10);
  /* a fogueira tem de ser sua: a de um acampamento de facção não serve */
  const fogueiraAcesa = () => typeof Energia === 'object' && Energia ? Energia.postos().filter(p => p.tipo === 'fogueira' && !p.doCampo && Energia.aceso(p)) : [];
  /* o lugar: uma fogueira acesa, a sua comunidade, dentro de uma casa ou, sem nada disso, um canto sossegado */
  function acharDescanso(){
    const j = eu(), n = atual.n;
    const fogo = fogueiraAcesa().sort((a, b) => dist(a, j) - dist(b, j))[0];
    if (fogo && dist(fogo, j) < 80) return {x:fogo.x, z:fogo.z, nome:'a sua fogueira', raio:3.4};
    const com = typeof Comunidade === 'object' && Comunidade?.estado?.();
    if (com?.fundada && com.mapa === (Cena.nomeDoMapa || 'teste') && Math.hypot(com.x - j.x, com.z - j.z) < 90) return {x:com.x, z:com.z, nome:'a sua comunidade', raio:5};
    let melhor = null, nota = -1e9;
    for (let k = 0; k < 160; k++){
      const a = Math.random() * 6.28, r = 12 + Math.random() * 16, q = {x:j.x + Math.sin(a) * r, z:j.z + Math.cos(a) * r};
      if (!NPCCena.livre(q.x, q.z)) continue;
      const casa = !!Cena.casaEm?.(q.x, q.z), gente = S().lista.reduce((s, o) => s + (o !== n && NPCs.vivo(o) && dist(o, q) < 12 ? 1 : 0), 0);
      const v = (casa ? 30 : 0) - gente * 8 - Math.abs(r - 18) * .5 - (zumbiPerto(q, 10) ? 40 : 0);
      if (v > nota){ nota = v; melhor = {...q, nome:casa ? 'um abrigo com teto' : 'um canto sossegado', raio:2.8}; }
    }
    return melhor || {x:j.x, z:j.z, nome:'aqui mesmo', raio:3};
  }
  function levar(){
    const x = atual;
    x.fase = 'seguindo'; x.ajudando = false; x.destino = acharDescanso();
    UI.fechar(); gesto(null); x.n.balao = {texto:F.segue, t:3};
    f().api.aviso('Leve-o até ' + x.destino.nome + ' (siga a seta). Uma fogueira acesa também serve', 3.6);
  }

  /* ---------------------------------------------------------------- um passo */
  function conversar(){
    const x = atual; if (!x || UI.atual()) return false;
    const n = x.n;
    if (n.estado !== 'entregue' || dist(n, eu()) > N.perto + .4 || zumbiPerto(eu(), N.zumbi)) return false;
    n.vai = null; Arena.liberarJogo();
    const inicio = x.ajudando ? F.trouxe : x.ouvidos.size ? 'Pensou? Eu não tenho muito tempo.' : F.abertura[x.problema];
    gesto('luto_joelho');
    return UI.abrirPapo(n, {inicio, emEstado:'entregue', montar, faixa:faixaDaConversa, fim:() => { if (atual?.n === n && NPCs.vivo(n)){ if (atual.fase === 'conversando') atual.fase = 'chamando'; if (atual.fase === 'chamando' || atual.fase === 'esperando') sentado(); } }});
  }
  function dica(){
    const x = atual, n = x.n, j = eu(), alvo = x.fase === 'seguindo' || x.fase === 'descansando' ? x.destino : n, d = dist(alvo, j);
    const lado = Math.atan2(Math.sin(Math.atan2(alvo.x - j.x, alvo.z - j.z) - j.rumo), Math.cos(Math.atan2(alvo.x - j.x, alvo.z - j.z) - j.rumo));
    const seta = Math.abs(lado) < .4 ? '▲' : Math.abs(lado) > 2.6 ? '▼' : lado > 0 ? '◀' : '▶';
    const tecla = typeof Controles === 'object' ? Controles.tecla('usar') : 'E';
    if (x.fase === 'descansando') return '😴 Descansando ' + Math.round(x.dormiu / N.descanso * 100) + '% · fique de olho';
    if (x.fase === 'seguindo') return seta + '  Leve até ' + x.destino.nome + ' · ' + Math.round(d) + ' m' + (dist(n, j) > 5 ? ' (ele está para trás: ' + Math.round(dist(n, j)) + ' m)' : '');
    if (d <= N.perto + .2) return '🏳 ' + tecla + ': ' + (x.ajudando ? 'entregar a ajuda' : 'ouvir quem se rendeu');
    return seta + '  ' + (x.ajudando ? 'Leve ' + PRECISA[x.problema] + ' até quem se rendeu' : 'Alguém se rendeu') + ' · ' + Math.round(d) + ' m';
  }
  function mostrarFaixa(t){
    if (!faixa) return;
    faixa.hidden = !t; if (t && t !== textoDaFaixa){ textoDaFaixa = t; faixa.textContent = t; }
  }
  function passo(dt){
    if (typeof Multijogador === 'object' && Multijogador.estado().eu !== null){ if (atual) encerrar('foi'); return; }
    if (!atual){
      mostrarFaixa('');
      if (!SOB.vale('rendicao') || UI.atual() || (relogio -= dt) > 0) return;
      relogio = .5;
      const n = S().lista.filter(serve).sort((a, b) => dist(a, eu()) - dist(b, eu()))[0];
      if (n) render(n);
      return;
    }
    const x = atual, n = x.n, j = eu(), m = f().mundo();
    if (!S().lista.includes(n)){ atual = null; mostrarFaixa(''); return; }
    if (!NPCs.vivo(n)){ f().api.aviso('Quem tinha se rendido morreu', 2.4); if (UI.atual()?.com === n) UI.fechar(); atual = null; mostrarFaixa(''); return; }
    /* bateram ou atiraram nele (ou alguém o derrubou): a rendição acabou */
    if (n.estado !== 'entregue'){ encerrar('atacado'); mostrarFaixa(''); return; }
    if (m.jog.morto){ encerrar('foi'); mostrarFaixa(''); return; }
    if (UI.atual()?.com === n){ mostrarFaixa(''); return; }
    n.olha = j;
    const d = dist(n, j);
    mostrarFaixa(dica());
    if (x.fase === 'vindo'){
      /* vem andando de mãos para o alto; chegando perto, começa a pedir */
      n.vai = d > N.conversa - .3 ? {x:j.x, z:j.z, vel:N.passo} : null;
      if (d <= N.conversa && !zumbiPerto(j, N.zumbi)){ x.fase = 'chamando'; if (!x.falouSo){ x.falouSo = true; x.fase = 'conversando'; if (!conversar()) x.fase = 'chamando'; } }
      else if ((x.t += dt) > 25 || d > N.ve * 2){ n.balao = {texto:F.naoDeu, t:2.6}; encerrar('foi'); }
      else if (!n.balao && Math.random() < dt * .25) n.balao = {texto:um(F.chegando[x.problema]), t:2.4};
    } else if (x.fase === 'chamando' || x.fase === 'esperando'){
      n.vai = null;
      if ((x.prazo -= dt) <= 0){ n.balao = {texto:F.naoDeu, t:3}; if (x.problema === 'ferimento' && n.vida <= 20){ NPCs.ferir(S(), n, 999, 'tronco', 'sangramento', null); atual = null; } else encerrar('foi'); return; }
      if (x.problema === 'ferimento' && (x.sangra = (x.sangra || 0) + dt) > 12){ x.sangra = 0; if (n.vida > 8){ n.vida -= 1; n.sombra.vida = n.vida; } }
      if (!n.balao && Math.random() < dt * .09) n.balao = {texto:F.espera[x.problema], t:2.6};
    } else if (x.fase === 'seguindo'){
      const fogo = fogueiraAcesa().find(p => dist(p, n) < 3.4);
      const chegou = fogo || dist(j, x.destino) < x.destino.raio && dist(n, x.destino) < x.destino.raio + 1;
      if (d > N.longe){ n.vai = null; if (!n.balao) n.balao = {texto:F.longe, t:2.4}; }
      else n.vai = d > N.seguir ? {x:j.x, z:j.z, vel:N.passo * (d > 6 ? 1.25 : 1)} : null;
      if (d > 60){ n.balao = {texto:F.naoDeu, t:3}; encerrar('foi'); return; }
      if (chegou){
        if (livreDePerigo(n)){ x.fase = 'descansando'; x.dormiu = 0; n.vai = null; gesto('dormir'); n.balao = {texto:F.chegou, t:3.5}; }
        else if (!n.balao) n.balao = {texto:F.perigo, t:2.6};
      }
    } else if (x.fase === 'descansando'){
      n.vai = null;
      if (!livreDePerigo(n)){ x.fase = 'seguindo'; gesto(null); n.balao = {texto:F.perigo, t:2.6}; return; }
      if ((x.dormiu += dt) >= N.descanso){
        if (n.nec) n.nec.sono = 90; n.vida = Math.min(100, n.vida + 25); n.sombra.vida = n.vida; gesto(null);
        resolveu();
      }
    }
  }
  /* a bandeira no lugar do descanso */
  function desenhar(){
    if (!atual || atual.fase !== 'seguindo') return;
    const api = f().api, q = atual.destino;
    api.cubo([q.x, .75, q.z], null, [.07, 1.5, .07], '#4E351E', 0);
    api.cubo([q.x + .22, 1.34, q.z], null, [.36, .24, .03], '#E9E7DD', 0);
    api.cubo([q.x + .22, 1.34, q.z], null, [.1, .1, .045], '#35E06C', 1);
  }

  addEventListener('keydown', e => {
    if (e.repeat || e.key.toLowerCase() !== 'e' || !atual || UI.atual() || e.target?.matches?.('input[type=text], input[type=number], textarea')) return;
    if (document.body.classList.contains('mochilaAberta') || document.body.classList.contains('progressoAberto')) return;
    if (['chamando', 'esperando', 'vindo'].includes(atual.fase) && dist(atual.n, eu()) <= N.perto + .3){ atual.fase = atual.ajudando ? 'esperando' : 'conversando'; if (conversar()) e.stopImmediatePropagation(); else atual.fase = 'chamando'; }
  }, true);
  {
    const tela = document.querySelector('.tela');
    faixa = document.createElement('button'); faixa.type = 'button'; faixa.id = 'faixaDaRendicao'; faixa.hidden = true;
    faixa.addEventListener('click', () => { faixa.blur(); if (atual && ['chamando', 'esperando', 'vindo'].includes(atual.fase)){ atual.fase = atual.ajudando ? 'esperando' : 'conversando'; if (!conversar()) atual.fase = 'chamando'; } });
    for (const t of ['pointerdown', 'mousedown', 'click']) faixa.addEventListener(t, e => e.stopPropagation());
    tela.append(faixa);
    const estilo = document.createElement('style');
    estilo.textContent = `#faixaDaRendicao{position:absolute;left:50%;top:214px;transform:translateX(-50%);z-index:4;max-width:calc(100% - 16px);background:rgba(23,23,26,.9);color:#fff;border:1px solid #f2f2f2;padding:7px 13px;font:800 13px Inter,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
      body.conversando #faixaDaRendicao,body.mochilaAberta #faixaDaRendicao,body.progressoAberto #faixaDaRendicao,body.drone-fpv #faixaDaRendicao,body.menu-aberto #faixaDaRendicao,body.lab-observando #faixaDaRendicao,#faixaDaRendicao[hidden]{display:none}`;
    document.head.append(estilo);
  }
  NPCCena.gancho.extras.push({passo, desenhar, zerar(){ atual = null; relogio = 0; mostrarFaixa(''); }});

  return {N, SERVE, problemas, render, conversar, chanceDeIsca, estado:() => atual};
})();
