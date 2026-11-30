/* Eventos da exploração, conversas, missões, brasões e traição. Como o usuário descreveu:
   - o evento acontece de tempo em tempo (o tempo é configurável); quem se afasta o perde, e só depois de passar o tempo de novo aparece outro;
   - um faccionado chama: ferido, sem arma cercado por zumbis, com um pacote para entregar ou precisando de madeira;
   - o brasão só vem depois de várias tarefas feitas para a mesma facção;
   - há traição: umas facções traem mais, principalmente quem ajuda sem concordar com a causa;
   - executar só custa reputação se alguém do grupo estiver perto.
   Textos em eventos-falas.js. Números provisórios. Carregado depois de npc-cena.js. */
const Eventos = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena) return null;
  const $ = id => document.getElementById(id);
  const F = EVENTOS_FALAS;
  const car = () => typeof Carisma === 'object' && Carisma ? Carisma : null;
  const CF = typeof CARISMA_FALAS === 'object' ? CARISMA_FALAS : null;
  /* o que cada facção dá a mais quando se consegue melhorar a paga (provisório) */
  const PAGA_A_MAIS = {mandu:{tipo:'agua', n:1}, tropeiros:{tipo:'lata', n:1}, asfalto:{tipo:'sucata', n:2}, serra:{tipo:'pregos', n:2}, safra:{tipo:'fruta', n:2}, viralatas:{tipo:'fita', n:1}, mantiqueira:{tipo:'bandagem', n:1}};
  const TONS_DO = {confianca:['amistoso', 'direto', 'esperto'], verdade:['amistoso', 'direto', 'duro'], mais:['amistoso', 'esperto', 'duro'], destino:['amistoso', 'direto', 'esperto']};
  const N = {longeMin:12, longeMax:22, conversa:2.0, testemunha:18, zumbis:3, madeira:3, prazoMadeira:300, prazoToras:480, golpeTraicao:18};
  const CFG = {intervalo:90, sumir:30, tarefas:3, traicao:'chance', tipo:'acaso', auto:true};
  const LIMITE = {intervalo:[10, 1800], sumir:[26, 60], tarefas:[2, 10]};
  try { const g = JSON.parse(localStorage.getItem('wo-eventos-cfg')); if (g) for (const k of Object.keys(CFG)) if (typeof g[k] === typeof CFG[k]) CFG[k] = g[k]; } catch (e){}
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const salvarCfg = () => { try { localStorage.setItem('wo-eventos-cfg', JSON.stringify(CFG)); } catch (e){} };
  const sorteia = l => l[Math.floor(Math.random() * l.length)];
  const velha = (id, obj, titulo, q) => { const m = F.missoes[id]; return {id, fac:null, obj, titulo, q, c:m.chamados, ab:m.abertura, oq:m.aconteceu, gan:m.ganho, ac:m.aceitar, ped:m.pedido, dest:m.destino}; };
  const TODAS = [velha('ferido', 'ferido', 'Ferido pedindo ajuda'), velha('socorro', 'zumbis', 'Sem munição, cercado', N.zumbis), velha('entrega', 'entrega', 'Entregar um pacote'), velha('madeira', 'tabuas', 'Precisa de tábuas', N.madeira),
    ...(typeof SITUACOES === 'object' ? SITUACOES : [])];
  const porId = Object.fromEntries(TODAS.map(m => [m.id, m]));
  const TRAZER = ['tabuas', 'itens', 'toras'];
  const prog = () => typeof Progressao === 'object' && Progressao ? Progressao : null;
  const comu = () => typeof Comunidade === 'object' && Comunidade ? Comunidade : null;
  const lenha = () => typeof Lenha === 'object' && Lenha ? Lenha : null;
  const inv = () => typeof Inventario === 'object' && Inventario ? Inventario : null;
  const nomeDoItemDe = t => (typeof Itens === 'object' && Itens?.CAT[t]?.nome || t).toLowerCase();
  /* o que pode acontecer agora: capítulo só depois do anterior; recruta só de quem ainda falta */
  function disponivel(M){
    if (M.cap && (!prog() || M.cap !== prog().linha(M.fac) + 1)) return false;
    if (M.recruta){
      const C = comu()?.estado(); if (!C || [...C.membros, ...C.espera].some(p => p.prof === M.recruta)) return false;
      if (M.nivelMinimo && (prog()?.estado().nivel || 1) < M.nivelMinimo) return false;
    }
    if (M.obj === 'toras' && !lenha()) return false;
    if ((M.obj === 'itens' || M.obj === 'buscar') && !inv()) return false;
    return true;
  }
  const recentes = [];
  function escolherSituacao(facPreferida){
    let pool = TODAS.filter(M => disponivel(M) && !recentes.includes(M.id));
    if (!pool.length){ recentes.length = 0; pool = TODAS.filter(disponivel); }
    const peso = M => (M.cap ? 3 : M.recruta ? .8 : M.fac ? 1 : 1.1) * (facPreferida && M.fac === facPreferida ? 3 : facPreferida && M.fac ? .5 : 1);
    let a = Math.random() * pool.reduce((s, M) => s + peso(M), 0);
    return pool.find(M => (a -= peso(M)) <= 0) || pool[0];
  }

  /* ---------------------------------------------------------------- reputação e brasões */
  let tarefas = {};                                         /* facção -> quantas tarefas feitas */
  const CHAVE_DOS_BRASOES = typeof Modo === 'object' ? Modo.chave('wo-brasoes') : 'wo-brasoes';
  try { const g = JSON.parse(localStorage.getItem(CHAVE_DOS_BRASOES)); if (g) for (const id of NPCs.IDS) if (Number.isFinite(g[id]) && g[id] > 0) tarefas[id] = Math.min(99, g[id]); } catch (e){}
  const guardar = () => { try { localStorage.setItem(CHAVE_DOS_BRASOES, JSON.stringify(tarefas)); } catch (e){} };
  const degraus = () => [CFG.tarefas, CFG.tarefas * 2, CFG.tarefas * 4];
  const nivelDe = fac => degraus().filter(p => (tarefas[fac] || 0) >= p).length;
  const NIVEIS = [{nome:'sem brasão', ganha:'a facção ainda não confia em você'}, {nome:'Conhecido', ganha:'a tropa e as patrulhas reconhecem o brasão e não atacam'},
    {nome:'Aliado', ganha:'poderá chamar um grupo para ajudar num confronto, por tempo limitado (ainda não feito)'},
    {nome:'Liderança', ganha:'poderá criar uma comunidade e recrutar pessoas com profissões (ainda não feito)'}];
  const S = () => NPCCena.estado();
  /* com brasão, a facção é amiga; já ajudada mas sem brasão, desconfiada. Quem virou hostil continua hostil até um favor ou o brasão */
  function aplicarBrasoes(){ for (const fac of Object.keys(tarefas)) S().relacao[fac] = nivelDe(fac) ? 'amiga' : S().relacao[fac] === 'hostil' ? 'hostil' : 'desconfiada'; NPCCena.atualizarPainel(); }
  function contarTarefa(fac){
    const antes = nivelDe(fac); tarefas[fac] = (tarefas[fac] || 0) + 1; guardar();
    if (S().relacao[fac] === 'hostil') S().relacao[fac] = 'desconfiada';
    aplicarBrasoes(); mostrarBrasoes();
    return {antes, depois:nivelDe(fac), feitas:tarefas[fac]};
  }
  function perderTudo(fac){ delete tarefas[fac]; guardar(); S().relacao[fac] = 'hostil'; mostrarBrasoes(); NPCCena.atualizarPainel(); }
  function premiar(fac){
    const r = contarTarefa(fac), faltam = degraus()[r.depois] - r.feitas;
    if (r.depois > r.antes) cartao(fac, r.depois === 1 ? 'Brasão recebido!' : 'Brasão subiu para o nível ' + r.depois, NIVEIS[r.depois].nome + ': ' + NIVEIS[r.depois].ganha + '.', true);
    else cartao(fac, 'Tarefa cumprida (' + r.feitas + ')', (r.depois ? 'Próximo nível' : 'O brasão') + ': ' + (faltam > 0 ? 'falta' + (faltam > 1 ? 'm ' : ' ') + faltam + ' tarefa' + (faltam > 1 ? 's' : '') + '.' : 'nível máximo.'), r.depois > 0);
    return r;
  }
  function emblema(fac, tam = 4){
    const c = document.createElement('canvas'); c.width = c.height = 11 * tam; const g = c.getContext('2d'), e = EMBLEMAS[fac];
    g.fillStyle = e?.fundo || '#333'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = e?.simbolo || '#ddd'; e?.px.forEach((linha, y) => [...linha].forEach((v, x) => { if (v === '1') g.fillRect((x + 1) * tam, (y + 1) * tam, tam, tam); }));
    return c;
  }
  function mostrarBrasoes(){
    const onde = $('listaBrasoes'); if (!onde) return;
    onde.replaceChildren(...Object.keys(tarefas).map(fac => {
      const d = document.createElement('div'); d.className = 'brasao'; const t = document.createElement('p'), n = nivelDe(fac), prox = degraus()[n];
      const a = document.createElement('b'), s = document.createElement('span');
      a.textContent = NPCs.nomeDaFaccao(fac) + ' · ' + (n ? 'brasão nível ' + n + ' (' + NIVEIS[n].nome + ')' : 'sem brasão ainda');
      s.textContent = tarefas[fac] + (prox ? ' de ' + prox + ' tarefas para o próximo' : ' tarefas') + ' · ' + NIVEIS[n].ganha;
      t.append(a, document.createElement('br'), s);
      const e = emblema(fac, 3); if (!n) e.style.opacity = .35; d.append(e, t); return d;
    }));
    if (!Object.keys(tarefas).length){ const p = document.createElement('p'); p.className = 'nota'; p.textContent = 'Nenhuma tarefa feita ainda.'; onde.append(p); }
  }

  /* ---------------------------------------------------------------- criar e encerrar um evento */
  let ev = null, relogio = CFG.intervalo, conversa = null, ultimoResultado = null;
  const f = () => NPCCena.ferramentas();
  const eu = () => f().api.jog;
  const longeDe = o => Math.hypot(o.x - eu().x, o.z - eu().z);
  function pontoLivre(cx, cz, rMin, rMax, mais = () => true){
    for (let k = 0; k < 220; k++){ const a = Math.random() * 6.28, r = rMin + Math.random() * (rMax - rMin), c = {x:cx + Math.sin(a) * r, z:cz + Math.cos(a) * r}; if (NPCCena.livre(c.x, c.z) && mais(c)) return c; }
    return null;
  }
  function faccionado(fac, papel, q, estado){
    const n = NPCs.novo(S(), {fac, papel, x:q.x, z:q.z, rumo:Math.atan2(eu().x - q.x, eu().z - q.z), armas:'perto'});
    n.estado = estado; n.evento = true; return n;
  }
  function criarEvento(id, fac){
    if (ev) encerrar('trocado');
    const q = pontoLivre(eu().x, eu().z, N.longeMin, N.longeMax); if (!q) return null;
    const daqui = Cena.territorioEm?.(q.x, q.z) || null;
    const M = porId[id] || (CFG.tipo !== 'acaso' ? porId[CFG.tipo] : null) || escolherSituacao(fac || daqui);
    fac = M.fac || fac || (daqui && Math.random() < .75 ? daqui : sorteia(NPCs.IDS));
    recentes.push(M.id); if (recentes.length > 14) recentes.shift();
    /* quanto mais fundo na história, mais alto na hierarquia é quem chama */
    const papel = M.cap >= 3 ? 'chefe' : M.cap === 2 || M.recruta ? 'frente' : sorteia(['olheiro', 'olheiro', 'frente', 'frente', 'chefe']);
    const n = faccionado(fac, papel, q, M.obj === 'ferido' ? 'ferido' : 'cliente');
    if (M.obj === 'ferido'){ n.vida = 24; n.reacaoE = 'pede'; }
    else { n.reacaoE = 'chama'; if (M.obj === 'zumbis') n.arma = 'nenhum'; }
    /* quem é recrutável não tem lado: sem brasão no peito e sem brigar com você */
    if (M.recruta){ n.civil = true; n.relacao = 'amiga'; }
    if (!M.recruta && !nivelDe(fac) && S().relacao[fac] === 'hostil' && !tarefas[fac]) S().relacao[fac] = 'desconfiada';
    const quem = $('evtCompanhia')?.value || 'acaso', patrulha = !M.recruta && (quem === 'patrulha' || quem === 'acaso' && Math.random() < .25);
    const grupo = [n];
    if (patrulha) for (let i = 0; i < 2; i++){
      const p = pontoLivre(q.x, q.z, 9, 14, c => longeDe(c) > 11);
      if (p){ const o = NPCs.novo(S(), {fac, papel:i ? 'olheiro' : 'chefe', x:p.x, z:p.z, rumo:Math.atan2(p.x - q.x, p.z - q.z), armas:'perto'}); o.evento = true; o.relacao = 'amiga'; grupo.push(o); }     /* deixam você chegar */
    }
    ev = {tipo:M.obj, M, fac, n, grupo, fase:'chamando', grito:0, destino:null, zumbis:[], rivais:[], marcos:[], objeto:null, onda:0, espera:0, quantos:M.q || 1, postura:'neutro', trai:false, perguntou:new Set(), tentou:new Set(), incomodo:0, confianca:0, extra:false, decidido:false, avisado:false, prazo:0};
    NPCCena.atualizarPainel(); NPCCena.gancho.posar(1);
    if (prog()?.sabe('eletronica')) f().api.aviso('No rádio: chamado de ' + (M.recruta ? 'alguém sem lado' : NPCs.nomeDaFaccao(fac)) + ' a ' + Math.round(longeDe(n)) + ' m', 3.4);
    return ev;
  }
  /* quem do evento ainda está só parado esperando vai embora; quem virou gente comum fica */
  function tirarParados(){
    if (!ev) return;
    for (const o of [...ev.grupo, ev.destino].filter(Boolean)){
      const k = S().lista.indexOf(o); if (k >= 0 && (o.estado === 'ferido' || o.estado === 'cliente')) S().lista.splice(k, 1);
    }
  }
  /* o relógio só volta a contar quando o evento acaba: daí passa o tempo inteiro de novo */
  function encerrar(resultado, manterGente){
    if (!ev) return;
    if (!manterGente) tirarParados();
    if (ev.objeto && typeof Itens === 'object') Itens?.tirar(ev.objeto);
    /* rivais que não estão atrás de ninguém e ficaram longe vão embora */
    for (const o of ev.rivais){ const k = S().lista.indexOf(o); if (k >= 0 && NPCs.vivo(o) && !NPCs.emAlerta(o) && longeDe(o) > 14) S().lista.splice(k, 1); }
    ev = null; ultimoResultado = resultado; relogio = CFG.intervalo; aviso(null);
  }
  function falhar(motivo){
    const m = F.falhou[motivo]; if (m) f().api.aviso(m, 2.4);
    if (conversa) fecharConversa();
    encerrar('falhou:' + motivo);
  }
  const testemunhas = n => S().lista.filter(o => o !== n && o.fac === n.fac && NPCs.vivo(o) && o.estado !== 'ferido' && o.estado !== 'cliente' && Math.hypot(o.x - n.x, o.z - n.z) < N.testemunha);
  const zumbiEmCima = () => f().mundo().zumbis.some(z => Combate.vivo(z) && longeDe(z) < 4);
  const texto = (t, q = ev) => t.replaceAll('{n}', q.quantos);
  const quemFala = n => { if (n.civil) return ev?.M.quem || 'Sobrevivente'; const x = F.faccoes[n.fac]; return NPCs.nomeDaFaccao(n.fac) + ' · ' + x.postos[n.papel] + (n.estado === 'ferido' ? ' (ferido)' : ''); };

  /* ---------------------------------------------------------------- traição */
  function chanceDeTraicao(){
    if (CFG.traicao === 'nunca' || ev.M?.recruta) return 0;
    if (CFG.traicao === 'sempre') return 1;
    const mult = ev.postura === 'discordo' ? 2.1 : ev.postura === 'concordo' ? .45 : 1;
    /* quem fala bem é traído menos; quem irritou, mais */
    const c = car()?.nivel(ev.fac) ?? 5, pelaFala = preso(1 - (c - 5) * .05, .75, 1.25);
    return preso(F.faccoes[ev.fac].chanceDeTraicao * mult * pelaFala + ev.incomodo + (ev.n?.humor?.irrit || 0) * .06 - (ev.confianca || 0), 0, .9);
  }
  function trair(quem, deSurpresa){
    const x = F.faccoes[ev.fac], api = f().api, m = f().mundo();
    const viram = [quem];
    if (x.emboscada) for (let i = 0; i < 1 + (Math.random() < .5 ? 1 : 0); i++){
      const p = pontoLivre(eu().x, eu().z, 7, 11);
      if (p){ const o = NPCs.novo(S(), {fac:ev.fac, papel:i ? 'olheiro' : 'frente', x:p.x, z:p.z, rumo:Math.atan2(eu().x - p.x, eu().z - p.z), armas:'perto'}); viram.push(o); }
    }
    for (const o of viram){
      /* só este grupo se vira contra você: a facção inteira não muda */
      Object.assign(o, {relacao:'hostil', traidor:true, estado:'combate', tempo:0, alvo:'eu', ultimo:{x:eu().x, z:eu().z, t:S().tempo}, reacaoE:null, descanso:deSurpresa ? .4 : 1.4, evento:false});
      if (o.arma === 'nenhum') o.arma = 'faca_combate';
      o.vida = Math.max(o.vida, o === quem ? 60 : 100); o.sombra.vida = o.vida;
    }
    quem.balao = {texto:'Traição!', t:1.6};
    NPCCena.gancho.posar(1);
    if (deSurpresa && !m.jog.morto){ m.eventos.length = 0; Combate.ferir(m, N.golpeTraicao, quem, {x:eu().x, z:eu().z, rumo:eu().rumo}, 'golpe'); f().tratarEventos(m.eventos); }
    cartao(ev.fac, 'Você foi traído!', x.trai + (deSurpresa ? '' : ' (você estava atento: não te pegaram de surpresa)') + ' Defender-se não tira reputação.', false);
    encerrar(deSurpresa ? 'traido' : 'traidoAtento', true);
  }

  /* ---------------------------------------------------------------- conversa */
  function ladoDaCamera(p, n){
    const mx = (p.x + n.x) / 2, mz = (p.z + n.z) / 2, dx = n.x - p.x, dz = n.z - p.z, k = Math.hypot(dx, dz) || 1;
    const nota = s => NPCCena.ateOnde({x:mx, z:mz}, 1.2, {x:mx - dz / k * 2.7 * s, z:mz + dx / k * 2.7 * s}, 1.7);
    return nota(1) >= nota(-1) ? 1 : -1;
  }
  function abrirConversa(com, no, papo = null){
    const api = f().api, jog = eu();
    let dx = jog.x - com.x, dz = jog.z - com.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    const p = {x:com.x + dx * 1.3, z:com.z + dz * 1.3}; if (!NPCCena.livre(p.x, p.z)){ p.x = jog.x; p.z = jog.z; }
    Arena.irPara(p.x, p.z, Math.atan2(com.x - p.x, com.z - p.z)); jog.olha = com.estado === 'ferido' ? -.45 : -.1; com.rumo = Math.atan2(p.x - com.x, p.z - com.z); com.balao = null;
    api.parar(); document.exitPointerLock?.(); Estande.esconderArma(true);
    conversa = {com, no, jogador:'escuta', t:0, cena:null, lado:ladoDaCamera(p, com), papo, dito:papo?.inicio};
    aviso(null); mostrarNo();
  }
  function fecharConversa(){
    const papo = conversa?.papo, com = conversa?.com;
    if (com?.gesto?.dono === 'conversa') com.gesto = null;
    conversa = null; falar(null); Estande.esconderArma(false); eu().olha = -.06;
    if (typeof Partida === 'object' && Partida.cheia() && !f().mundo().jog.morto) Partida.travar();
    papo?.fim();
  }
  /* uma conversa fora dos eventos (papo.js): mesma caixa, mesma câmera, os botões vêm de lá */
  function abrirPapo(com, papo){ if (conversa) return false; abrirConversa(com, 'papo', papo); return true; }
  /* um passo para trás: quem conversava fica a esta distância, e dá tempo de ir embora */
  function recuar(com, d = 3.6){
    const jog = eu(), a = Math.atan2(jog.x - com.x, jog.z - com.z);
    for (const r of [d, d * .8, d * .6]) for (const g of [0, .6, -.6, 1.2, -1.2]){
      const p = {x:com.x + Math.sin(a + g) * r, z:com.z + Math.cos(a + g) * r};
      if (NPCCena.livre(p.x, p.z)){ Arena.irPara(p.x, p.z, Math.atan2(com.x - p.x, com.z - p.z)); return; }
    }
  }
  const dizer = (t, reacao = 'fala') => { conversa.com.reacaoE = reacao; conversa.dito = t; };

  /* as perguntas: cada uma pode ser feita uma vez, e a resposta depende da patente e da situação */
  function perguntas(){
    const x = F.faccoes[ev.fac], M = ev.M, p = F.patente[ev.n.papel], q = ev.perguntou;
    if (M.recruta) return [['aconteceu', 'O que aconteceu aqui?', () => texto(M.oq)], ['quem', 'Quem é você?', () => 'Gente sem lado. Já fui de lugar nenhum e de vários.'], ['ganho', 'E o que eu ganho ajudando?', () => texto(M.gan)]].filter(([id]) => !q.has(id));
    const lista = [
      ['aconteceu', 'O que aconteceu aqui?', () => texto(M.oq)],
      ['quem', 'Quem é você?', () => `${x.oi} Sou ${x.postos[ev.n.papel]}. “${x.lema}”`],
      ['causa', 'O que vocês defendem?', () => typeof p.causa === 'function' ? p.causa(x) : p.causa],
      ['lider', 'Quem manda em vocês?', () => typeof p.lider === 'function' ? p.lider(x) : p.lider],
    ];
    if (q.has('causa')) lista.push(['errado', 'E o lado ruim disso? Eu já ouvi histórias.', () => { if (x.chanceDeTraicao >= .2) ev.incomodo += .05; return ev.n.papel === 'olheiro' ? 'Ouvi umas coisas… mas se eu falar, quem some sou eu.' : x.errado; }]);
    lista.push(['ganho', 'E o que eu ganho ajudando?', () => texto(M.gan) + ' Brasão, só depois de você provar mais de uma vez que é de confiança.']);
    return lista.filter(([id]) => !q.has(id));
  }
  /* ---- carisma na conversa ---- */
  const nivelAqui = n => car()?.nivel(n.civil ? null : n.fac) ?? 5;
  const doCarisma = (frases, n, reserva) => car() && frases ? car().dito(frases, nivelAqui(n)) : reserva;
  const assuntoLivre = id => !ev.tentou.has(id) && (id === 'confianca' || id === 'verdade' && !ev.M.recruta && ev.perguntou.has('aconteceu') || id === 'mais' && !ev.M.recruta && ev.perguntou.has('ganho'));
  const irPara = no => { conversa.no = no; mostrarNo(); };
  /* a resposta caiu mal: mostra no corpo; sem paciência, a conversa acaba. Devolve true quando acabou */
  function caiuMal(n, degrau){
    const K = car(); if (n.estado === 'cliente') K.gesto(n, K.GESTO_DO_DEGRAU[degrau]);
    if (degrau < 3) return false;
    rompeu(n, K.desfecho(n)); return true;
  }
  function rompeu(quem, como){
    const K = car(), fac = ev.fac, grupo = ev.grupo;
    fecharConversa();
    for (const o of grupo) if (o !== quem && o.relacao === 'amiga' && !o.civil) o.relacao = null;
    if (como === 'ataca'){
      quem.vida = Math.max(quem.vida, quem.estado === 'ferido' ? 45 : 90); quem.sombra.vida = quem.vida;
      K.brigar(quem); soltarGente();
      cartao(fac, 'A conversa virou briga', 'Só quem está ali partiu para cima. Dá para fugir, e eles se acalmam; se você matar alguém, a facção vira hostil.', false);
      encerrar('brigou', true);
    } else {
      soltarGente(); K.expulsar(quem); recuar(quem, 4);
      cartao(fac, 'Você foi dispensado', quem.civil ? 'A pessoa desistiu de pedir ajuda.' : 'A tarefa se perdeu. Se insistir em ficar por perto, a paciência acaba de vez.', false);
      encerrar('expulso', true);
    }
  }
  function perguntar(id, resposta){
    const n = conversa.com, K = car();
    ev.perguntou.add(id); conversa.jogador = id === 'errado' ? 'nega' : 'escuta'; conversa.t = 0;
    let antes = '';
    if (K?.tropecou(n)){
      const d = K.irritar(n); if (caiuMal(n, d)) return;
      f().api.aviso(CF.tropeco, 2); antes = K.falaDe(n, d === 2 ? 'limite' : 'ruim') + ' ';
    } else if (K && nivelAqui(n) >= 8 && Math.random() < .35) antes = K.falaDe(n, 'gosta') + ' ';
    dizer(antes + resposta()); mostrarNo();
  }
  function tentarAssunto(id, tom){
    const n = conversa.com, K = car(), A = CF.assuntos[id];
    ev.tentou.add(id); conversa.t = 0; conversa.jogador = tom === 'duro' ? 'nega' : 'escuta'; conversa.no = 'conversa';
    const r = K.tentar(n, id, tom);
    if (!r.ok){
      if (id === 'verdade') ev.incomodo += .05;
      const d = K.irritar(n, {tom}); if (caiuMal(n, d)) return;
      dizer(K.falaDe(n, d === 2 ? 'limite' : 'ruim') + ' ' + A.nao); mostrarNo(); return;
    }
    if (id === 'confianca'){ ev.confianca = .15; K.acalmar(n, 1); dizer(A.deu); }
    else if (id === 'mais'){ ev.extra = true; dizer(A.deu); }
    else {
      /* arrancou a verdade: a decisão sobre trair é tomada agora, e ele conta */
      ev.decidido = true; ev.trai = Math.random() < chanceDeTraicao();
      if (!ev.trai) dizer(A.nada);
      else if (r.carisma >= 8 && CFG.traicao !== 'sempre'){ ev.trai = false; dizer(A.desiste); }
      else { ev.avisado = true; dizer(A.conta); }
    }
    mostrarNo();
  }
  function pedirDesculpa(){
    const n = conversa.com, K = car(), A = CF.assuntos.desculpa;
    conversa.t = 0; conversa.jogador = 'acena'; n.desculpou = true;
    if (K.tentar(n, 'desculpa', 'amistoso').ok){ K.acalmar(n, 1); K.gesto(n, null); dizer(A.deu); }
    else {
      let d = K.degrau(n);
      if (nivelAqui(n) <= 2){ d = K.irritar(n); if (caiuMal(n, d)) return; }
      dizer(A.nao);
    }
    mostrarNo();
  }
  function convencerDestino(tom){
    const n = conversa.com, K = car(), A = CF.assuntos.destino;
    conversa.t = 0;
    if (K.tentar(n, 'destino', tom).ok){ conversa.no = 'entregar'; conversa.jogador = 'acena'; dizer(A.deu + ' ' + falaDeEntrega(), 'entrega'); mostrarNo(); return; }
    const d = K.irritar(n, {tom}); if (caiuMal(n, d)) return;
    conversa.jogador = 'nega'; dizer(K.falaDe(n, d === 2 ? 'limite' : 'ruim') + ' ' + A.nao); mostrarNo();
  }

  function mostrarNo(){
    const no = conversa.no, com = conversa.com, K = car();
    const botoes = [];
    const botao = (rotulo, faz, tipo, chance) => botoes.push({rotulo, faz:() => { if (conversa && !conversa.cena) faz(); }, tipo, chance});
    const mostrar = () => falar(quemFala(com), conversa.dito, botoes.map((b, i) => ({...b, rotulo:(i + 1) + '. ' + b.rotulo})));
    if (conversa.papo){ conversa.papo.montar(botao, no); return mostrar(); }
    const x = F.faccoes[ev.fac], M = ev.M, c = nivelAqui(com);
    const chanceDe = (assunto, tom) => K ? K.chance(assunto, tom, K.ctxDe(com)) : undefined;
    const desculpa = () => { if (K && K.degrau(com) > 0 && !com.desculpou) botao('🙏 ' + doCarisma(CF.assuntos.desculpa.abre, com, 'Desculpa.'), pedirDesculpa, 'ajuda', chanceDe('desculpa', 'amistoso')); };
    if (no === 'conversa'){
      /* duas perguntas de cada vez (as outras vão aparecendo), para caber nas teclas 1 a 9 */
      for (const [id, rotulo, resposta] of perguntas().slice(0, 2)) botao(doCarisma(CF?.perguntas[id], com, rotulo), () => perguntar(id, resposta));
      if (K && ['confianca', 'verdade', 'mais'].some(assuntoLivre)) botao('🗣 Convencer ou insistir…', () => irPara('assuntos'));
      const faz = texto(M.ac);
      const aceite = (postura, reserva) => (K ? K.dito(CF.aceitar[postura], c) : reserva).replace('{faz}', faz);
      if (ev.perguntou.has('causa')){
        botao(aceite('concordo', `Faz sentido o que vocês defendem. Vou ${faz}.`), () => aceitar('concordo'), 'ajuda');
        botao(aceite('discordo', `Não concordo com vocês. Mas vou ${faz}.`), () => aceitar('discordo'), 'ajuda', M.recruta ? undefined : chanceDe('discordo', 'direto'));
      }
      botao(aceite('neutro', `Vou ${faz}. A conversa fica pra depois.`), () => aceitar('neutro'), 'ajuda');
      if (ev.tipo === 'ferido') botao('Executar.', () => { conversa.no = 'confirmar'; conversa.jogador = 'aponta'; conversa.t = 0; K?.gesto(com, null); dizer(ev.perguntou.has('causa') ? 'Não… eu te contei no que eu acredito. Vai me matar por isso?' : 'Não… espera… não faz isso!', 'medo'); mostrarNo(); }, 'perigo');
      desculpa();
      botao(doCarisma(CF?.sair, com, 'Agora não. (ir embora)'), () => cenaDe('sair'));
    } else if (no === 'assuntos'){
      for (const id of ['confianca', 'verdade', 'mais']) if (assuntoLivre(id)) botao(doCarisma(CF.assuntos[id].abre, com), () => { conversa.assunto = id; irPara('tom'); });
      desculpa();
      botao('↩ Voltar', () => irPara('conversa'));
    } else if (no === 'tom'){
      const id = conversa.assunto, A = CF.assuntos[id];
      for (const tom of TONS_DO[id]) botao(K.TONS[tom] + ': “' + doCarisma(A[tom], com) + '”', () => tentarAssunto(id, tom), tom === 'duro' ? 'perigo' : undefined, chanceDe(id, tom));
      botao('↩ Voltar', () => irPara('assuntos'));
    } else if (no === 'confirmar'){
      botao('Executar.', () => cenaDe('executar'), 'perigo');
      botao('Baixar a arma e voltar a conversar.', () => { conversa.no = 'conversa'; conversa.jogador = 'escuta'; dizer('…Obrigado. Escuta, eu ainda preciso de ajuda.', 'pede'); mostrarNo(); });
    } else if (no === 'entregar'){
      if (M.escolha) for (const op of M.escolha) botao(op.t, () => resolver(false, op), 'ajuda');
      else botao('Chegar perto e aceitar o que ele oferece.', () => resolver(false), 'ajuda');
      botao('Manter distância, com a mão na arma.', () => resolver(true, M.escolha?.[0]));
    } else if (no === 'destino'){
      if (K){
        for (const tom of TONS_DO.destino) botao(K.TONS[tom] + ': “' + doCarisma(CF.assuntos.destino[tom], com) + '”', () => convencerDestino(tom), 'ajuda', chanceDe('destino', tom));
        desculpa();
        botao('Recuar e tentar daqui a pouco.', () => { fecharConversa(); ev.adiar = 7; recuar(com, 3.2); });
      } else botao('Da parte de quem mandou. Está fechado.', () => { conversa.no = 'entregar'; conversa.jogador = 'acena'; dizer(falaDeEntrega(), 'entrega'); mostrarNo(); });
    } else if (no === 'cobrar'){
      botao('Ainda estou nisso.', () => fecharConversa());
      if (TRAZER.includes(ev.tipo) && quantoTenho() >= ev.quantos) botoes.unshift({rotulo:'Está aqui: ' + oQuePedem() + '.', tipo:'ajuda', faz:() => { if (!conversa || quantoTenho() < ev.quantos) return; consumirPedido(); conversa.no = 'entregar'; conversa.jogador = 'recebe'; dizer(falaDeEntrega(), 'entrega'); mostrarNo(); }});
      botao('Desistir da tarefa.', () => { fecharConversa(); falhar('distancia'); f().api.aviso('Você desistiu da tarefa', 1.8); });
    }
    mostrar();
  }
  /* o que ele diz na hora de agradecer: se vai trair, deixa escapar um sinal */
  const falaDeEntrega = () => { const x = F.faccoes[ev.fac]; return (ev.trai ? x.dica + ' ' : '') + (ev.M.fim || (ev.M.recruta ? 'Obrigado de verdade.' : x.obrigado)) + ' Chega mais perto.'; };
  /* o que se pede para trazer: tábuas, itens da mochila ou toras largadas perto de quem pediu */
  const quantoTenho = () => ev.tipo === 'tabuas' ? Cena.madeira(0) : ev.tipo === 'itens' ? inv().contar(ev.M.item) : lenha().perto(ev.n.x, ev.n.z, 4.5).length;
  const oQuePedem = () => ev.quantos + (ev.tipo === 'tabuas' ? ' tábuas' : ev.tipo === 'itens' ? ' de ' + nomeDoItemDe(ev.M.item) : ev.quantos > 1 ? ' toras' : ' tora');
  function consumirPedido(){
    if (ev.tipo === 'tabuas') Cena.madeira(-ev.quantos);
    else if (ev.tipo === 'itens') inv().gastar(ev.M.item, ev.quantos);
    else for (const t of lenha().perto(ev.n.x, ev.n.z, 4.5).slice(0, ev.quantos)) lenha().consumir(t);
  }
  function comecarConversa(){
    if (conversa || !ev) return;
    const alvo = ev.fase === 'destino' ? ev.destino : ev.n; if (!alvo) return;
    const M = ev.M;
    if (ev.fase === 'chamando'){ ev.fase = 'conversando'; abrirConversa(alvo, 'conversa'); dizer(texto(M.ab), alvo.estado === 'ferido' ? 'pede' : 'fala'); mostrarNo(); }
    else if (ev.fase === 'conversando'){ abrirConversa(alvo, 'conversa'); dizer(car()?.degrau(alvo) > 0 ? 'Ah, é você. Vai ajudar ou veio falar besteira?' : 'Voltou. E aí, vai me ajudar?', alvo.estado === 'ferido' ? 'pede' : 'fala'); mostrarNo(); }
    else if (ev.fase === 'destino'){ abrirConversa(alvo, 'destino'); dizer(texto(M.dest || 'Veio da parte de quem? Deixa eu ver.')); mostrarNo(); }
    else if (ev.fase === 'voltar'){ abrirConversa(alvo, 'entregar'); alvo.estado = 'cliente'; dizer(falaDeEntrega(), 'entrega'); mostrarNo(); }
    else if (ev.fase === 'trazer'){ abrirConversa(alvo, 'cobrar'); dizer(quantoTenho() >= ev.quantos ? 'Trouxe?' : 'Preciso de ' + oQuePedem() + '. ' + (ev.tipo === 'toras' ? 'Aqui perto de mim tem ' + quantoTenho() + '.' : 'Você tem ' + quantoTenho() + '.')); mostrarNo(); }
  }
  function aceitar(postura){
    /* discordar na cara é arriscado: com carisma baixo soa como ofensa */
    const K = car(), n = conversa.com; let comoCaiu = null;
    if (postura === 'discordo' && K && !ev.M.recruta){
      if (K.tentar(n, 'discordo', 'direto').ok) comoCaiu = CF.discordou.respeita;
      else { if (caiuMal(n, K.irritar(n, {tom:'direto'}))) return; comoCaiu = CF.discordou.ofende; }
    }
    ev.postura = postura; if (!ev.decidido) ev.trai = Math.random() < chanceDeTraicao();
    const x = F.faccoes[ev.fac], M = ev.M;
    const reacao = M.recruta ? 'Obrigado.' : postura === 'concordo' ? x.concorda : postura === 'discordo' ? (comoCaiu || x.discorda) : 'Beleza. Menos conversa.';
    conversa.jogador = postura === 'discordo' ? 'nega' : 'acena'; conversa.t = 0;
    dizer(reacao + ' ' + texto(M.ped));
    cenaDe(ev.tipo === 'ferido' ? 'tratar' : 'comecar');
  }
  function cenaDe(tipo){
    conversa.cena = {tipo, t:0, feito:false};
    if (tipo === 'tratar' || tipo === 'comecar') falar(quemFala(conversa.com), conversa.dito, []);
    else if (tipo === 'executar'){ conversa.jogador = 'executa'; conversa.com.reacaoE = 'medo'; falar(null); }
    else { conversa.jogador = 'nega'; conversa.com.reacaoE = conversa.com.estado === 'ferido' ? 'abandonado' : null; falar(quemFala(conversa.com), conversa.com.estado === 'ferido' ? 'Vai me deixar aqui?…' : 'Tá. Se mudar de ideia, estou por aqui.', []); }
  }
  /* o fim da tarefa: recompensa ou traição */
  function resolver(atento, op){
    const quem = conversa.com, traiu = ev.trai, M = ev.M, fac = ev.fac;
    fecharConversa();
    if (traiu){ trair(quem, !atento && !ev.avisado); return; }      /* quem arrancou a verdade já estava esperando */
    quem.balao = {texto:op?.fala || (atento ? 'Desconfiado, hein? Justo.' : 'Valeu.'), t:op?.fala ? 4 : 2.4};
    if (M.recruta) comu()?.recrutar(M.recruta);
    else if (op?.perde){
      /* a escolha custou confiança */
      tarefas[fac] = Math.max(0, (tarefas[fac] || 0) - 1); guardar(); S().relacao[fac] = 'desconfiada'; mostrarBrasoes(); NPCCena.atualizarPainel();
      cartao(fac, 'Eles não gostaram', 'Sua reputação caiu.', false);
    } else if (op?.guarda) cartao(fac, 'Você guardou o que descobriu', 'Não contou como tarefa para eles.', false);
    else premiar(fac);
    if (M.cap){ prog()?.avancarLinha(fac, M.cap); prog()?.ganhar('historia'); } else if (!M.recruta) prog()?.ganhar('tarefa');
    if (M.pista) prog()?.anotar(M.pista, fac);
    if (op?.pista) prog()?.anotar(op.pista, fac);
    if (M.premio && !op?.perde) for (const p of M.premio) inv()?.receber({...p});
    for (const o of [ev.n, ev.destino].filter(Boolean)) if (NPCs.vivo(o)) o.relacao = op?.perde ? null : 'amiga';
    soltarGente();
    const aMais = ev.extra && !op?.perde && !M.recruta ? PAGA_A_MAIS[fac] : null;
    if (aMais) inv()?.receber({...aMais});
    if (aMais) setTimeout(() => f().api.aviso('Paga a mais, como combinado: ' + aMais.n + '× ' + nomeDoItemDe(aMais.tipo), 3), 3700);
    if (M.cap) f().api.aviso('História ' + NPCs.nomeDaFaccao(fac) + ' · capítulo ' + M.cap + ' concluído: ' + M.titulo, 3.6);
    else if (M.premio && !op?.perde) f().api.aviso('Você ganhou: ' + M.premio.map(p => p.n + '× ' + nomeDoItemDe(p.tipo)).join(', '), 3);
    encerrar('cumpriu', true);
  }
  /* quem estava esperando volta a ser um NPC comum no lugar em que está */
  function soltarGente(){
    for (const o of [ev.n, ev.destino].filter(Boolean)) if (o.estado === 'cliente' || o.estado === 'ferido'){
      o.vida = Math.max(o.vida, 70); o.sombra.vida = o.vida; if (o.arma === 'nenhum') o.arma = 'faca_combate';
      Object.assign(o, {estado:'rotina', tempo:0, reacaoE:null, exposto:false, evento:false, posto:{x:o.x, z:o.z, rumo:o.rumo}, quer:{x:o.x, z:o.z}, espera:4});
      o.percep.clear();
    }
  }
  function passoDaCena(dt){
    const c = conversa.cena, n = conversa.com, api = f().api; c.t += dt;
    if (c.tipo === 'tratar'){
      if (c.t > 2.2 && c.t < 4.8){ conversa.jogador = 'trata'; n.reacaoE = 'pede'; }
      if (c.t > 4.8){ conversa.cena = null; conversa.no = 'entregar'; conversa.jogador = 'recebe'; ev.fase = 'voltar'; n.vida = 60; dizer(falaDeEntrega(), 'entrega'); mostrarNo(); }
    } else if (c.tipo === 'comecar'){
      if (c.t > 3.0){ fecharConversa(); iniciarTarefa(); }
    } else if (c.tipo === 'executar'){
      if (c.t > .75 && !c.feito){
        c.feito = true;
        const alto = n.cabeca || [n.x, .9, n.z];
        Efeitos.sangue(alto, [Math.sin(eu().rumo), .25, Math.cos(eu().rumo)], 1.2); api.tocar('carne', alto, {arma:api.estado().id, forte:true});
        n.impulso = {dir:[Math.sin(eu().rumo), .1, Math.cos(eu().rumo)], forca:2.2}; n.vida = 0; n.estado = 'morto'; n.tempo = 0; n.sombra.morto = true; n.balao = null; n.reacaoE = null;
      }
      if (c.t > 2.3){
        const viram = testemunhas(n);
        if (viram.length){
          perderTudo(n.fac);
          for (const o of viram) Object.assign(o, {relacao:null, evento:false, alvo:'eu', ultimo:{x:eu().x, z:eu().z, t:S().tempo}, estado:'combate', tempo:0, balao:{texto:'Eu vi o que você fez!', t:2.4}});
          cartao(n.fac, 'Eles viram', 'Você perdeu toda a reputação: a facção agora é hostil.', false);
        } else cartao(n.fac, 'Ninguém do grupo viu', 'Sua reputação não mudou.', false);
        fecharConversa(); encerrar(viram.length ? 'executouVisto' : 'executou');
      }
    } else if (c.t > 2){
      /* foi embora sem responder: dá para voltar enquanto estiver por perto */
      conversa.com.reacaoE = conversa.com.estado === 'ferido' ? 'pede' : 'chama'; fecharConversa(); ev.adiar = 7;
    }
  }
  function iniciarTarefa(){
    const n = ev.n, m = f().mundo(), api = f().api;
    if (ev.tipo === 'zumbis'){
      ev.fase = 'lutar'; n.reacaoE = 'escondido'; n.exposto = true; n.vida = 80; n.sombra.vida = 80;
      for (let i = 0; i < ev.quantos; i++){
        const p = pontoLivre(n.x, n.z, 7, 11, c => longeDe(c) > 4) || pontoLivre(n.x, n.z, 5, 13); if (!p) continue;
        const z = Combate.novoZumbi(i === 2 ? 'arrastado' : 'comum', p.x, p.z, Math.atan2(n.x - p.x, n.z - p.z)); Combate.muda(z, 'alerta', .8 + i * .5); m.zumbis.push(z); ev.zumbis.push(z);
      }
      ev.quantos = ev.zumbis.length;
      api.aviso('Acabe com os zumbis antes que peguem quem pediu ajuda', 2.8);
    } else if (ev.tipo === 'entrega'){
      n.reacaoE = null;
      const p = pontoLivre(n.x, n.z, 14, 22, c => longeDe(c) > 10) || pontoLivre(eu().x, eu().z, 12, 20);
      if (!p){ api.aviso('Não achei um destino: a entrega foi cancelada', 2); return falhar('distancia'); }
      ev.destino = faccionado(ev.fac, 'frente', p, 'cliente'); ev.destino.reacaoE = null; ev.fase = 'destino'; n.reacaoE = null; NPCCena.gancho.posar(1);
      api.aviso('Pacote com você. Siga a seta', 2.4);
    } else if (TRAZER.includes(ev.tipo)){
      ev.fase = 'trazer'; ev.prazo = ev.tipo === 'toras' ? N.prazoToras : N.prazoMadeira; n.reacaoE = null;
      api.aviso('Traga ' + oQuePedem() + (ev.tipo === 'toras' ? ' (derrube árvore com a machadinha e largue perto de quem pediu)' : ev.tipo === 'tabuas' ? ' (pilhas com fita amarela, ou lasque de uma tora)' : ''), 3.4);
    } else if (ev.tipo === 'buscar'){
      const p = pontoLivre(n.x, n.z, 12, 22, c => longeDe(c) > 8) || pontoLivre(eu().x, eu().z, 10, 20);
      if (!p){ api.aviso('Não achei onde esconder: tarefa cancelada', 2); return falhar('distancia'); }
      const meu = ev;
      ev.objeto = Itens.largar({tipo:ev.M.acha}, p.x, p.z, {destaque:true, aoPegar:() => {
        if (ev !== meu) return;
        ev.objeto = null; ev.fase = 'voltar'; n.reacaoE = 'chama'; api.aviso('Pegou ' + nomeDoItemDe(ev.M.acha) + '. Volte a quem pediu', 2.6);
      }});
      zumbisPerto(p, ev.M.guardas || 0, 2.5, 6, false);
      ev.fase = 'buscar'; n.reacaoE = null; api.aviso('Siga a seta até o que ficou para trás', 2.6);
    } else if (ev.tipo === 'marcos'){
      for (let k = 0; k < ev.quantos; k++){
        const p = pontoLivre(n.x, n.z, 9, 24, c => ev.marcos.every(m_ => Math.hypot(m_.x - c.x, m_.z - c.z) > 7)) || pontoLivre(n.x, n.z, 6, 26);
        if (p) ev.marcos.push({x:p.x, z:p.z, t:0, feito:false});
      }
      if (!ev.marcos.length) return falhar('distancia');
      ev.quantos = ev.marcos.length; ev.fase = 'marcos'; n.reacaoE = null; api.aviso('Vá até cada ponto com bandeira e fique um instante', 3);
    } else if (ev.tipo === 'defender'){
      ev.fase = 'defender'; ev.onda = 0; ev.espera = 2.5; ev.zumbis = []; n.reacaoE = 'escondido'; n.exposto = true; n.vida = 100; n.sombra.vida = 100;
      api.aviso('Fique perto: eles vêm em ' + (ev.M.ondas || 2) + ' levas', 3);
    } else if (ev.tipo === 'confronto'){
      const p = pontoLivre(n.x, n.z, 11, 19, c => longeDe(c) > 9) || pontoLivre(eu().x, eu().z, 11, 20);
      if (!p) return falhar('distancia');
      for (let k = 0; k < ev.quantos; k++){
        const q = pontoLivre(p.x, p.z, .6, 3.5) || p;
        const o = NPCs.novo(S(), {fac:ev.M.rivais || 'asfalto', papel:k ? 'olheiro' : 'frente', x:q.x, z:q.z, rumo:Math.atan2(n.x - q.x, n.z - q.z), armas:'perto'});
        o.relacao = 'hostil'; ev.rivais.push(o);
      }
      ev.quantos = ev.rivais.length; ev.fase = 'confronto'; n.reacaoE = 'escondido'; NPCCena.gancho.posar(1);
      api.aviso('Rivais: ' + NPCs.nomeDaFaccao(ev.M.rivais || 'asfalto') + '. Siga a seta', 3);
    }
  }
  function zumbisPerto(onde, quantos, rMin, rMax, vemParaCa){
    const m = f().mundo(), novos = [];
    for (let i = 0; i < quantos; i++){
      const p = pontoLivre(onde.x, onde.z, rMin, rMax, c => longeDe(c) > 4) || pontoLivre(onde.x, onde.z, rMin, rMax + 3); if (!p) continue;
      const z = Combate.novoZumbi(i % 3 === 2 ? 'arrastado' : 'comum', p.x, p.z, Math.atan2(onde.x - p.x, onde.z - p.z));
      if (vemParaCa) Combate.muda(z, 'alerta', .8 + i * .5);
      m.zumbis.push(z); novos.push(z);
    }
    ev.zumbis.push(...novos);
    return novos.length;
  }
  const zumbisDePe = () => ev.zumbis.filter(z => Combate.vivo(z) && f().mundo().zumbis.includes(z)).length;
  const rivaisDePe = () => ev.rivais.filter(o => NPCs.vivo(o) && o.estado !== 'caido');      /* ferido no chão está fora da briga (se for socorrido, volta) */
  /* para onde a seta aponta agora */
  function alvoAtual(){
    if (ev.fase === 'destino') return ev.destino;
    if (ev.fase === 'buscar' && ev.objeto) return ev.objeto;
    if (ev.fase === 'marcos') return ev.marcos.filter(m_ => !m_.feito).sort((a, b) => longeDe(a) - longeDe(b))[0] || ev.n;
    if (ev.fase === 'confronto') return rivaisDePe().sort((a, b) => longeDe(a) - longeDe(b))[0] || ev.n;
    return ev.n;
  }
  function voltar(fala){ ev.fase = 'voltar'; ev.n.exposto = false; ev.n.reacaoE = 'chama'; ev.n.balao = {texto:fala, t:3}; }

  /* ---------------------------------------------------------------- a cada quadro */
  let saudou = new WeakSet(), mostrado = -1;
  function relogioNaTela(){
    const el = $('evtRelogio'); if (!el) return;
    const s = Math.ceil(Math.max(0, relogio)), chave = ev ? -2 : !CFG.auto ? -3 : s; if (chave === mostrado) return; mostrado = chave;
    el.textContent = ev ? 'Há um evento acontecendo agora.' : !CFG.auto ? 'Eventos programados desligados.' : 'Próximo evento em ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function passo(dt){
    const m = f().mundo(), jog = eu();
    if (typeof Multijogador === 'object' && Multijogador.estado().eu !== null){ if (conversa) fecharConversa(); if (ev) encerrar('multiplayer'); return; }
    relogioNaTela();
    if (conversa){
      conversa.t += dt;
      const g = conversa.com.gesto; if (g?.dono === 'conversa' && S().tempo - g.desde > 3) conversa.com.gesto = null;
      /* fora dos eventos: se quem conversava largou a conversa para se defender, ou caiu, ela acaba */
      const largou = conversa.papo && (!NPCs.vivo(conversa.com) || conversa.com.estado !== (conversa.papo.emEstado || 'cliente'));
      if (zumbiEmCima() || m.jog.morto || largou){ f().api.aviso('A conversa foi interrompida', 1.6); fecharConversa(); if (ev) ev.adiar = 4; return; }
      if (conversa.cena) passoDaCena(dt);
      return;
    }
    for (const n of S().lista) if (NPCs.vivo(n) && !n.traidor && !n.briga && !n.rancor && !n.evento && nivelDe(n.fac) && NPCCena.gancho.vida?.disfarce() !== n.fac && S().relacao[n.fac] === 'amiga' && !saudou.has(n) && longeDe(n) < 7 && NPCCena.ateOnde(n, 1.5, {x:jog.x, z:jog.z}, 1.4) >= 1){
      saudou.add(n); n.balao = {texto:'Esse brasão… é dos nossos.', t:2.6};
    }
    if (!ev){
      /* o tempo programado: conta enquanto se explora */
      if (CFG.auto && Cena.nomeDoMapa !== 'laboratorio' && !m.jog.morto && (relogio -= dt) <= 0){
        if (S().lista.some(NPCs.emAlerta)) relogio = 5;                      /* no meio de uma briga, espera */
        else if (!criarEvento()) relogio = 8;
      }
      return;
    }
    const n = ev.n; ev.adiar = Math.max(0, (ev.adiar || 0) - dt);
    if (m.jog.morto) return falhar('distancia');
    if (!NPCs.vivo(n)) return falhar('morreu');
    if (n.estado !== 'ferido' && n.estado !== 'cliente' && !n.voltaAoEvento) return falhar('agressao');
    if (ev.destino && (!NPCs.vivo(ev.destino) || ev.destino.estado !== 'cliente' && !ev.destino.voltaAoEvento)) return falhar('agressao');
    if (ev.fase === 'chamando' && (ev.grito -= dt) <= 0){
      const ve = n.estado === 'ferido' || longeDe(n) < 20 && NPCCena.ateOnde(n, 1.5, {x:jog.x, z:jog.z}, 1.4) >= 1;
      ev.grito = 5 + Math.random() * 4; if (ve) n.balao = {texto:sorteia(ev.M.c), t:2.8};
    }
    if (ev.fase === 'lutar' && !zumbisDePe()) voltar('Acabou? Vem cá!');
    if (ev.fase === 'marcos'){
      for (const marco of ev.marcos){
        if (marco.feito || longeDe(marco) > 1.7 || zumbiEmCima()) continue;
        if ((marco.t += dt) < 1.5) continue;
        marco.feito = true; const feitos = ev.marcos.filter(x_ => x_.feito).length;
        f().api.aviso('Conferido: ' + (ev.M.marco || 'o ponto') + ' (' + feitos + ' de ' + ev.quantos + ')', 2);
        if (feitos === ev.quantos) voltar('Voltou! E então?');
      }
    }
    if (ev.fase === 'defender' && !zumbisDePe()){
      const total = ev.M.ondas || 2;
      if (ev.onda >= total) voltar('Passou! Vem cá!');
      else if ((ev.espera -= dt) <= 0){
        ev.onda++; ev.espera = 3.5;
        zumbisPerto(n, ev.quantos, 8, 13, true);
        f().api.aviso('Leva ' + ev.onda + ' de ' + total + '!', 2);
      }
    }
    if (ev.fase === 'confronto' && !rivaisDePe().length) voltar('Resolvido? Chega aqui.');
    const alvo = alvoAtual(), d = longeDe(alvo);
    /* afastou-se: o evento some, e o relógio recomeça do zero */
    const perto = Math.min(longeDe(n), d, ev.destino ? longeDe(ev.destino) : 99);
    if (ev.fase !== 'trazer' && perto > CFG.sumir){ f().api.aviso('Você se afastou: o evento acabou', 2.2); return falhar('distancia'); }
    if (ev.fase === 'trazer' && (ev.prazo -= dt) <= 0) return falhar('tempo');
    const lado = Math.atan2(Math.sin(Math.atan2(alvo.x - jog.x, alvo.z - jog.z) - jog.rumo), Math.cos(Math.atan2(alvo.x - jog.x, alvo.z - jog.z) - jog.rumo));
    const seta = Math.abs(lado) < .4 ? '▲' : Math.abs(lado) > 2.6 ? '▼' : lado > 0 ? '◀' : '▶';
    const aoLado = FALAM.includes(ev.fase) && d < N.conversa + .2;
    const dica = {chamando:n.estado === 'ferido' ? 'Alguém pede ajuda por perto' : 'Alguém está te chamando', conversando:'Ele ainda espera uma resposta',
      lutar:'Zumbis: faltam ' + zumbisDePe(), voltar:'Volte para falar', destino:'Entregue o pacote',
      trazer:ev.fase === 'trazer' ? 'Leve ' + oQuePedem() + ' (' + Math.min(quantoTenho(), ev.quantos) + '/' + ev.quantos + ')' : '',
      buscar:'Ache ' + nomeDoItemDe(ev.M.acha || 'caixa'), marcos:'Pontos: ' + ev.marcos.filter(x_ => x_.feito).length + ' de ' + ev.quantos,
      defender:'Defenda · leva ' + ev.onda + ' de ' + (ev.M.ondas || 2) + ' · zumbis ' + zumbisDePe(), confronto:'Rivais de pé: ' + rivaisDePe().length}[ev.fase];
    aviso({seta, texto:aoLado ? (typeof Controles === 'object' ? Controles.tecla('usar') : 'E') + ': falar' : dica + ' · ' + Math.round(d) + ' m', perto:aoLado});
    /* chegando perto, a conversa começa sozinha (quando é para trazer algo, só apertando a tecla de usar) */
    if (aoLado && d < N.conversa && !ev.adiar && !alvo.voltaAoEvento && ev.fase !== 'trazer' && !zumbiEmCima() && !m.jog.agarrado && !lenha()?.carregando()) comecarConversa();
  }
  const FALAM = ['chamando', 'conversando', 'voltar', 'destino', 'trazer'];
  const aoAlcance = () => ev && !conversa && FALAM.includes(ev.fase) && !(ev.fase === 'destino' ? ev.destino : ev.n).voltaAoEvento && !lenha()?.carregando() && longeDe(ev.fase === 'destino' ? ev.destino : ev.n) < N.conversa + .2;
  /* as bandeiras dos pontos a conferir */
  function desenharMarcos(){
    if (!ev || ev.fase !== 'marcos') return;
    const api = f().api, perto_ = alvoAtual();
    for (const marco of ev.marcos){
      if (marco.feito) continue;
      api.cubo([marco.x, .7, marco.z], null, [.07, 1.4, .07], '#4E351E', 0);
      api.cubo([marco.x + .2, 1.26, marco.z], null, [.32, .22, .03], marco === perto_ ? '#F5C518' : '#C9A23A', marco === perto_ ? 1 : 0);
      if (marco.t > 0) api.cubo([marco.x, 1.55, marco.z], null, [.5 * Math.min(1, marco.t / 1.5), .05, .05], '#35E06C', 1);
    }
  }

  /* ---------------------------------------------------------------- a animação do sobrevivente e a câmera */
  const eixo = (n, t) => { const r = [0, 0, 0, Math.cos(t / 2)]; r[n] = Math.sin(t / 2); return r; };
  const mul = (p, o) => [p[3]*o[0] + p[0]*o[3] + p[1]*o[2] - p[2]*o[1], p[3]*o[1] - p[0]*o[2] + p[1]*o[3] + p[2]*o[0],
                         p[3]*o[2] + p[0]*o[1] - p[1]*o[0] + p[2]*o[3], p[3]*o[3] - p[0]*o[0] - p[1]*o[1] - p[2]*o[2]];
  const giro = g => mul(eixo(1, g[1] || 0), mul(eixo(0, g[0] || 0), eixo(2, g[2] || 0)));
  const partes = o => Object.fromEntries(Object.entries(o).map(([n, g]) => [n, giro(g)]));
  let misturada = null;
  function poseDoJogador(rot, dt){
    if (!conversa){ misturada = null; return null; }
    const t = conversa.t, gesto = conversa.jogador;
    const base = {...rot, ...partes({torax:[.1], cabeca:[conversa.com.estado === 'ferido' ? .34 : .05], braco_d:[-.05, 0, -.08], antebraco_d:[-.15], braco_e:[-.05, 0, .08], antebraco_e:[-.15], coxa_d:[0, 0, -.05], canela_d:[.04], coxa_e:[0, 0, .05], canela_e:[.04]})};
    const baixa = conversa.com.estado === 'ferido' ? .3 : 0;
    let alvo = base;
    if (gesto === 'escuta') alvo = {...base, ...partes({cabeca:[baixa + Math.sin(t * 1.4) * .03, .04, .12], braco_e:[-.5, 0, .1], antebraco_e:[-1.5]})};
    if (gesto === 'acena') alvo = {...base, ...partes({cabeca:[baixa + .02 + Math.max(0, Math.sin(t * 7)) * .26 * (t < 1.4 ? 1 : 0)], braco_e:[-.9, 0, .05], antebraco_e:[-.55]})};
    if (gesto === 'nega') alvo = {...base, ...partes({torax:[.03, 0], cabeca:[baixa, Math.sin(t * 9) * .4 * (t < 1.3 ? 1 : 0)], braco_e:[-.55, 0, .45], antebraco_e:[-1.0]})};
    if (gesto === 'aponta') alvo = {...base, ...partes({torax:[.2, -.3], cabeca:[baixa, .22], braco_d:[-1.15, 0, .05], antebraco_d:[-.25], coxa_e:[-.35], canela_e:[.3], coxa_d:[.25], canela_d:[.2]})};
    if (gesto === 'trata' || gesto === 'recebe' && conversa.com.estado === 'ferido'){
      const mexe = gesto === 'trata' ? Math.sin(t * 8) * .18 : 0;
      alvo = {...base, ...partes({torax:[.5], cabeca:[.15], coxa_d:[-.35, 0, -.1], canela_d:[1.95], coxa_e:[-1.6, 0, .12], canela_e:[1.75], pe_d:[.5],
        braco_d:[-1.05 + mexe, 0, .12], antebraco_d:[-.65 - mexe], braco_e:[gesto === 'recebe' ? -1.45 : -1.05 - mexe, 0, -.12], antebraco_e:[gesto === 'recebe' ? -.3 : -.65 + mexe]})};
    } else if (gesto === 'recebe') alvo = {...base, ...partes({torax:[.14], braco_e:[-1.25, 0, -.05], antebraco_e:[-.35]})};
    if (gesto === 'executa') alvo = Terceira.aplicarGolpe(base, 'pesado', Math.min(1, (conversa.cena?.t || 0) / 1.25), null);
    const k = 1 - Math.exp(-(gesto === 'executa' ? 24 : 8) * dt);
    misturada = misturada ? Animacao.misturar(misturada, alvo, k) : alvo;
    return misturada;
  }
  function camera(){
    if (!conversa) return null;
    const jog = eu(), n = conversa.com, dx = n.x - jog.x, dz = n.z - jog.z, k = Math.hypot(dx, dz) || 1, s = conversa.lado, emPe = n.estado !== 'ferido';
    /* a caixa de conversa ocupa a parte de baixo: a câmera mira mais baixo para os dois subirem na tela */
    const meio = [(jog.x + n.x) / 2, emPe ? 1.05 : .85, (jog.z + n.z) / 2];
    const olho = [meio[0] - dz / k * 2.9 * s - dx / k * .5, 1.7, meio[2] + dx / k * 2.9 * s - dz / k * .5];
    const dir = [meio[0] - olho[0], meio[1] - .55 - olho[1], meio[2] - olho[2]], t = Math.hypot(...dir) || 1;
    return {olho, dir:dir.map(v => v / t)};
  }

  /* ---------------------------------------------------------------- a tela */
  let caixa = null, faixa = null, ficha = null, tirarFicha = 0, opcoes = [];
  function montarTela(){
    const tela = document.querySelector('.tela');
    caixa = document.createElement('div'); caixa.id = 'conversa'; caixa.hidden = true; caixa.innerHTML = '<b></b><span class="humor"></span><p></p><div></div>';
    faixa = document.createElement('button'); faixa.type = 'button'; faixa.id = 'avisoEvento'; faixa.hidden = true;
    faixa.addEventListener('click', () => { faixa.blur(); if (aoAlcance()){ ev.adiar = 0; comecarConversa(); } });
    ficha = document.createElement('div'); ficha.id = 'cartaoBrasao'; ficha.hidden = true;
    for (const el of [caixa, faixa, ficha]){ for (const t of ['pointerdown', 'mousedown', 'click']) el.addEventListener(t, e => e.stopPropagation()); tela.append(el); }
  }
  function falar(quem, texto_, botoes){
    if (!caixa) return;
    caixa.hidden = !quem; opcoes = botoes || []; document.body.classList.toggle('conversando', !!conversa);
    if (!quem) return;
    caixa.querySelector('b').textContent = quem; caixa.querySelector('p').textContent = texto_;
    /* o carisma e o humor de quem ouve (nas conversas que dependem disso) */
    const faixa_ = !conversa ? null : conversa.papo?.faixa ? conversa.papo.faixa() : car() ? car().estado(conversa.com) : null, linha = caixa.querySelector('.humor');
    linha.hidden = !faixa_; if (faixa_){ linha.textContent = faixa_.texto + (faixa_.dica ? ' · ' + faixa_.dica : ''); linha.dataset.degrau = faixa_.degrau; }
    caixa.querySelector('div').replaceChildren(...opcoes.map(o => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = o.rotulo; if (o.tipo) b.className = o.tipo;
      if (o.chance !== undefined){ const s = document.createElement('small'); s.textContent = o.chance + '%'; s.className = o.chance >= 65 ? 'boa' : o.chance >= 40 ? 'media' : 'ruim'; b.append(' ', s); }
      b.addEventListener('click', () => { b.blur(); o.faz(); }); return b;
    }));
    caixa.scrollTop = 0;
  }
  function aviso(a){
    if (!faixa) return;
    faixa.hidden = !a; if (!a) return;
    const t = a.seta + '  ' + a.texto; if (faixa.textContent !== t) faixa.textContent = t;
    faixa.classList.toggle('perto', a.perto);
  }
  function cartao(fac, titulo, corpo, comEmblema){
    ficha.innerHTML = '<div><b></b><p></p></div>'; ficha.querySelector('b').textContent = titulo; ficha.querySelector('p').textContent = NPCs.nomeDaFaccao(fac) + ' — ' + corpo;
    const e = emblema(fac, 5); if (!comEmblema) e.style.opacity = .4; ficha.prepend(e); ficha.hidden = false; clearTimeout(tirarFicha); tirarFicha = setTimeout(() => { ficha.hidden = true; }, 7500);
  }
  for (const tipo of ['keydown', 'keyup']) addEventListener(tipo, e => {
    if (e.target?.matches?.('input[type=number], input[type=text], textarea')) return;
    if (!conversa){ if (tipo === 'keydown' && e.key.toLowerCase() === 'e' && aoAlcance()){ e.stopImmediatePropagation(); ev.adiar = 0; comecarConversa(); } return; }
    e.stopImmediatePropagation();
    if (tipo === 'keydown' && !e.repeat){ const o = opcoes[Number(e.key) - 1]; if (o) o.faz(); }
  }, true);

  const estilo = document.createElement('style');
  estilo.textContent = `#conversa{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);width:min(660px,calc(100% - 16px));background:rgba(17,17,20,.93);color:#f5f5ef;border-top:4px solid var(--laranja);padding:10px 12px;z-index:6;font:14px Inter,system-ui,sans-serif;max-height:60%;overflow:auto}
    #conversa b{display:block;color:var(--laranja);font-size:12px;text-transform:uppercase;letter-spacing:.04em}#conversa p{margin:4px 0 7px;font-size:14.5px;line-height:1.34}
    #conversa div{display:grid;grid-template-columns:1fr 1fr;gap:4px}@media(max-width:560px){#conversa div{grid-template-columns:1fr}}
    #conversa .humor{display:block;font-size:11.5px;color:#b9d9ff;margin-top:2px}#conversa .humor[data-degrau="1"]{color:#ffd35c}#conversa .humor[data-degrau="2"],#conversa .humor[data-degrau="3"]{color:#ff8a7e;font-weight:800}#conversa .humor[hidden]{display:none}
    #conversa button small{display:inline-block;font-size:10.5px;font-weight:800;padding:0 4px;color:#101114}#conversa button small.boa{background:#7fd69b}#conversa button small.media{background:#ffd35c}#conversa button small.ruim{background:#ff8a7e}
    #conversa div button{width:100%;text-align:left;background:#2a2a30;color:#fff;border:1px solid rgba(255,255,255,.22);padding:5px 8px;font:700 12px/1.25 Inter,system-ui,sans-serif;cursor:pointer}
    #conversa div button:hover{background:var(--laranja);color:#17171a}#conversa div button.ajuda{border-color:#35c768}#conversa div button.perigo{border-color:#e0453a;color:#ffb3ab}#conversa div button.perigo:hover{background:#c8332a;color:#fff}
    #avisoEvento{position:absolute;left:50%;top:104px;transform:translateX(-50%);z-index:3;background:rgba(23,23,26,.88);color:#fff;border:1px solid #e8b81e;padding:7px 13px;font:800 13px Inter,system-ui,sans-serif;white-space:nowrap;cursor:default}
    #avisoEvento.perto{background:var(--laranja);color:#17171a;cursor:pointer}
    #cartaoBrasao{position:absolute;right:10px;top:100px;z-index:7;display:flex;gap:11px;align-items:center;max-width:min(380px,82%);background:rgba(17,17,20,.94);color:#fff;border-left:5px solid var(--laranja);padding:10px 13px;font:13px Inter,system-ui,sans-serif}
    #cartaoBrasao p{margin:3px 0 0;font-size:12.5px;line-height:1.35}
    body.conversando #barras,body.conversando #canto,body.conversando #leituraCena,body.conversando .npcRotulo,body.conversando #toque,body.conversando #sanduiche,body.conversando #ativarSom{visibility:hidden}
    .brasao{display:flex;gap:10px;align-items:center;margin-bottom:9px}.brasao p{margin:0;font-size:12.5px;line-height:1.35}.brasao canvas{flex:none}
    .campoEvento{display:grid;grid-template-columns:1fr 96px;gap:8px;align-items:center;margin-bottom:8px;font-size:13px}.campoEvento input{font:inherit;background:var(--grafite);color:inherit;border:1px solid var(--linha);padding:7px;width:100%}
    #evtRelogio{font-weight:800;margin:2px 0 10px}
    #conversa[hidden],#avisoEvento[hidden],#cartaoBrasao[hidden]{display:none}`;
  document.head.append(estilo);

  function montarPainel(){
    const liga = (id, chave) => {
      const el = $(id); if (!el) return;
      if (el.type === 'checkbox') el.checked = CFG[chave]; else el.value = CFG[chave];
      el.addEventListener('change', () => {
        if (el.type === 'checkbox') CFG[chave] = el.checked;
        else if (el.type === 'number'){ const [a, b] = LIMITE[chave]; CFG[chave] = preso(Math.round(Number(el.value) || CFG[chave]), a, b); el.value = CFG[chave]; }
        else CFG[chave] = el.value;
        salvarCfg(); mostrado = -1;
        if (chave === 'intervalo' || chave === 'auto') relogio = CFG.intervalo;
        if (chave === 'tarefas'){ aplicarBrasoes(); mostrarBrasoes(); }
        relogioNaTela(); el.blur();
      });
    };
    const tipos = $('evtTipo');
    if (tipos && typeof SITUACOES === 'object'){
      const grupos = new Map();
      for (const M of SITUACOES){ const g_ = M.recruta ? 'Recrutar' : M.fac ? NPCs.nomeDaFaccao(M.fac) : 'Qualquer facção'; (grupos.get(g_) || grupos.set(g_, []).get(g_)).push(M); }
      for (const [titulo, itens_] of grupos){ const g_ = document.createElement('optgroup'); g_.label = titulo; for (const M of itens_) g_.append(new Option((M.cap ? 'Cap. ' + M.cap + ' · ' : '') + M.titulo, M.id)); tipos.append(g_); }
      if (CFG.tipo !== 'acaso' && !porId[CFG.tipo]) CFG.tipo = 'acaso';
    }
    liga('evtAuto', 'auto'); liga('evtIntervalo', 'intervalo'); liga('evtSumir', 'sumir'); liga('evtTarefas', 'tarefas'); liga('evtTraicao', 'traicao'); liga('evtTipo', 'tipo');
    $('evtCompanhia')?.addEventListener('change', () => $('evtCompanhia').blur());
    $('evtAgora')?.addEventListener('click', () => {
      $('evtAgora').blur();
      if (typeof Multijogador === 'object' && Multijogador.estado().eu !== null){ f().api.aviso('Os eventos ainda não entram no multiplayer', 2); return; }
      Arena.liberarJogo(); if (!criarEvento()) f().api.aviso('Não achei lugar para o evento: ande um pouco e tente de novo', 2);
    });
    $('evtZerar')?.addEventListener('click', () => { tarefas = {}; guardar(); mostrarBrasoes(); $('evtZerar').blur(); f().api.aviso('Tarefas e brasões apagados (teste)', 1.4); });
    const t = $('evtChances'); if (t) t.textContent = 'Chance de traição sem opinar (discordar dobra, concordar reduz à metade): ' + NPCs.IDS.map(id => NPCs.nomeDaFaccao(id) + ' ' + Math.round(F.faccoes[id].chanceDeTraicao * 100) + '%').join(' · ') + '.';
    mostrarBrasoes(); relogioNaTela();
  }

  const gancho = {passo, poseDoJogador, camera, conversando:() => !!conversa,
    zerar(){ if (conversa) fecharConversa(); ev = null; aviso(null); relogio = CFG.intervalo; mostrado = -1; aplicarBrasoes(); }};
  montarTela(); montarPainel(); aplicarBrasoes();
  NPCCena.gancho.eventos = gancho;
  NPCCena.gancho.extras.push({desenhar:desenharMarcos});
  const ui = {abrirPapo, fechar:fecharConversa, mostrar:() => { if (conversa) mostrarNo(); }, dizer, irPara, recuar, cartao,
    jogador:gesto => { if (conversa){ conversa.jogador = gesto; conversa.t = 0; } }, atual:() => conversa};
  return {TODAS, disponivel, N, CFG, ui, aoAlcance, criarEvento, comecarConversa, chanceDeTraicao:(fac, postura) => { const guarda = ev; ev = {fac, postura, incomodo:0}; const c = chanceDeTraicao(); ev = guarda; return c; },
    estado:() => ({ev, conversa, tarefas:{...tarefas}, resultado:ultimoResultado, opcoes, relogio}), nivelDe, contarTarefa, aplicarBrasoes, definirRelogio:s => { relogio = s; }};
})();
