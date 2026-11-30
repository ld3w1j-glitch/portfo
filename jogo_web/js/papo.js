/* PUXAR CONVERSA com quem não é inimigo, fora dos eventos: cumprimentar, perguntar da área, pedir passagem,
   pedir água ou comida, provocar. E responder ao guarda desconfiado ("Parado! Quem é você?"), que antes só dava
   para evitar. O resultado depende do carisma (carisma.js). Usa a caixa e a câmera das conversas dos eventos.
   Números PROVISÓRIOS. Carregado depois de progressao.js. */
const Papo = (() => {
  if (typeof Carisma !== 'object' || !Carisma || typeof Eventos !== 'object' || !Eventos?.ui) return null;
  const K = Carisma, CF = CARISMA_FALAS, UI = Eventos.ui;
  const N = {alcance:2.6, guarda:6.5, frente:1.0, zumbi:5, pertoDaArea:25};
  const PODE = ['rotina', 'folga', 'curioso', 'voltando', 'investigando', 'estranhando', 'desconfiado'];
  const DA = {mandu:{tipo:'agua', n:1}, tropeiros:{tipo:'lata', n:1}, asfalto:{tipo:'refri', n:1}, serra:{tipo:'pao', n:1}, safra:{tipo:'fruta', n:1}, viralatas:{tipo:'biscoito', n:1}, mantiqueira:{tipo:'agua', n:1}};
  const TONS_DO = {saudar:['amistoso', 'direto'], area:['amistoso', 'direto'], passar:['amistoso', 'direto', 'esperto'], pedir:['amistoso', 'esperto', 'duro'], abordagem:['amistoso', 'direto', 'duro']};
  const S = () => NPCCena.estado();
  const f = () => NPCCena.ferramentas();
  const eu = () => f().api.jog;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const nomeDoItem = t => (typeof Itens === 'object' && Itens.CAT[t]?.nome || t).toLowerCase();

  /* como ele te trata agora. Disfarçado e sem ter sido descoberto, ele pensa que você é do grupo */
  const comoMeVe = n => NPCs.enganado(S(), n) ? 'disfarce' : NPCs.relacaoDe(S(), n);
  function candidato(){
    const j = eu(), m = f().mundo();
    if (m.jog.morto || m.jog.agarrado || UI.atual() || Eventos.aoAlcance()) return null;
    if (typeof Multijogador === 'object' && Multijogador.estado().eu !== null) return null;
    if (m.zumbis.some(z => Combate.vivo(z) && dist(z, j) < N.zumbi)) return null;
    let melhor = null, menor = 1e9;
    for (const n of S().lista){
      if (!NPCs.vivo(n) || n.evento || n.briga || n.traidor || n.rendido || n.dormindo || !PODE.includes(n.estado) || comoMeVe(n) === 'hostil') continue;
      const d = dist(n, j), guarda = n.estado === 'desconfiado';
      if (d > (guarda ? N.guarda : N.alcance) || d >= menor) continue;
      const lado = Math.abs(Math.atan2(Math.sin(Math.atan2(n.x - j.x, n.z - j.z) - j.rumo), Math.cos(Math.atan2(n.x - j.x, n.z - j.z) - j.rumo)));
      if (!guarda && lado > N.frente || NPCCena.ateOnde(n, 1.5, {x:j.x, z:j.z}, 1.4) < 1) continue;
      melhor = n; menor = d;
    }
    return melhor;
  }

  /* ---------------------------------------------------------------- a conversa */
  let atual = null;
  function abrir(n){
    if (!n || atual) return false;
    const guarda = n.estado === 'desconfiado', antes = n.estado;
    const c = {n, guarda, antes, resolvido:false, rompeu:false, feito:new Set(), assunto:guarda ? 'abordagem' : null};
    Object.assign(n, {estado:'cliente', tempo:0, emPapo:true, reacaoE:'fala', balao:null});
    n.fazendo = null;
    const amiga = comoMeVe(n) !== 'desconfiada';
    const papo = {
      inicio:guarda ? (n.rancor ? K.falaDe(n, 'rancor') : 'Parado! Quem é você?') : amiga ? K.falaDe(n, 'saudacao') : 'Hm. O que você quer?',
      montar:(botao, no) => montar(c, botao, no),
      fim:() => fim(c),
    };
    atual = c;
    if (!UI.abrirPapo(n, papo)){ fim(c); return false; }
    return true;
  }
  /* ao fechar: ele volta ao que fazia. O guarda que não se convenceu continua desconfiado, e você ganha uns passos */
  function fim(c){
    if (atual === c) atual = null;
    const n = c.n; n.emPapo = false;
    if (c.rompeu || !NPCs.vivo(n)) return;
    const defendendo = n.estado !== 'cliente';
    n.voltaAoEvento = false; n.reacaoE = null;
    if (defendendo) return;
    const aindaDesconfia = !n.rancor && !c.resolvido && comoMeVe(n) === 'desconfiada';
    if (aindaDesconfia){
      Object.assign(n, {estado:'desconfiado', tempo:0, paciencia:NPCs.N.desconfia, avisouSaia:false, alvo:'eu'});
      UI.recuar(n, 4.2);
    } else {
      if (!n.posto) n.posto = {x:n.x, z:n.z, rumo:n.rumo};
      Object.assign(n, {estado:'voltando', tempo:0, alvo:null, ultimo:null});
    }
    n.percep.delete('eu');
  }
  /* a paciência acabou */
  function romper(c, como){
    const n = c.n; c.rompeu = true; n.emPapo = false;
    UI.fechar();
    if (como === 'ataca'){
      K.brigar(n);
      UI.cartao(n.fac, 'A conversa virou briga', 'Só quem está ali partiu para cima. Dá para fugir, e eles se acalmam; se você matar alguém, a facção vira hostil.', false);
    } else {
      Object.assign(n, {estado:'voltando', tempo:0, reacaoE:null, voltaAoEvento:false});
      if (!n.posto) n.posto = {x:n.x, z:n.z, rumo:n.rumo};
      K.expulsar(n); n.percep.delete('eu'); UI.recuar(n, 4.2);
      UI.cartao(n.fac, 'Mandaram você embora', 'Se ficar por perto, a paciência acaba de vez.', false);
    }
  }
  function caiu(c, degrau){
    K.gesto(c.n, K.GESTO_DO_DEGRAU[degrau]);
    if (degrau < 3) return false;
    romper(c, K.desfecho(c.n)); return true;
  }
  const irPara = no => UI.irPara(no);
  const responder = (t, gesto = 'escuta') => { UI.jogador(gesto); UI.dizer(t); UI.mostrar(); };

  /* quem libera a passagem libera os dele que estão ali, por um tempo */
  function liberar(n){
    for (const o of S().lista) if (o.fac === n.fac && NPCs.vivo(o) && !o.briga && dist(o, n) < K.N.testemunhas + 2){
      o.relacao = 'amiga'; o.passe = S().tempo + K.N.passe; o.reparo = 0;
      if (o !== n && ['desconfiado', 'estranhando'].includes(o.estado)) Object.assign(o, {estado:'voltando', tempo:0});
    }
  }
  /* o que ele conta sobre a área sai do que está mesmo no jogo agora */
  function dicaDaArea(n){
    const j = eu(), m = f().mundo();
    const rumo = o => { const a = Math.atan2(Math.sin(Math.atan2(o.x - j.x, o.z - j.z) - j.rumo), Math.cos(Math.atan2(o.x - j.x, o.z - j.z) - j.rumo)); return Math.abs(a) < .8 ? 'pra lá, na sua frente' : Math.abs(a) > 2.4 ? 'atrás de você' : a > 0 ? 'à sua esquerda' : 'à sua direita'; };
    const maisPerto = l => l.sort((a, b) => dist(a, n) - dist(b, n))[0];
    const zs = m.zumbis.filter(z => Combate.vivo(z) && dist(z, n) < N.pertoDaArea);
    if (zs.length){ const z = maisPerto(zs); return 'Tem ' + zs.length + (zs.length > 1 ? ' infectados' : ' infectado') + ' rondando. O mais perto está a uns ' + Math.round(dist(z, j)) + ' m, ' + rumo(z) + '.'; }
    const outros = S().lista.filter(o => NPCs.vivo(o) && o.fac !== n.fac && !o.civil && dist(o, n) < N.pertoDaArea * 1.6);
    if (outros.length){ const o = maisPerto(outros); return 'Vi gente ' + 'de ' + NPCs.nomeDaFaccao(o.fac) + ' a uns ' + Math.round(dist(o, j)) + ' m, ' + rumo(o) + '. Cuidado.'; }
    const arms = (Cena.armadilhas()?.itens || []).filter(i => i.estado === 'pronta' && dist(i, n) < N.pertoDaArea);
    if (arms.length){ const a = maisPerto(arms); return 'Olha onde pisa: tem armadilha armada ' + rumo(a) + '.'; }
    return 'Por enquanto está quieto. Quieto até demais.';
  }

  function tentar(c, assunto, tom){
    const n = c.n, A = CF.assuntos[assunto];
    UI.jogador(tom === 'duro' ? 'nega' : 'escuta');
    UI.atual().no = assunto === 'abordagem' ? 'abordagem' : 'inicio';
    const r = K.tentar(n, assunto, tom);
    if (!r.ok){
      if (assunto !== 'abordagem') c.feito.add(assunto);
      const d = K.irritar(n, {tom}); if (caiu(c, d)) return;
      return responder(K.falaDe(n, d === 2 ? 'limite' : 'ruim') + ' ' + (A.nao || ''), 'escuta');
    }
    c.feito.add(assunto); K.gesto(n, null);
    if (assunto === 'abordagem'){
      c.resolvido = true; c.guarda = false; UI.atual().no = 'inicio'; liberar(n);
      return responder(A.deu, 'acena');
    }
    if (assunto === 'saudar'){
      if (!n.saudado){ n.saudado = true; K.acalmar(n, 1); if (r.gosto > 0) K.gesto(n, 'rir'); }
      return responder(K.falaDe(n, r.gosto > 0 || r.carisma >= 7 ? 'gosta' : 'saudacao'), 'acena');
    }
    if (assunto === 'area') return responder(dicaDaArea(n), 'escuta');
    if (assunto === 'passar'){ c.resolvido = true; liberar(n); return responder(A.deu, 'acena'); }
    if (assunto === 'pedir'){
      const item = DA[n.fac] || DA.mandu;
      if (typeof Inventario === 'object' && Inventario){
        const motivo = Inventario.porQueNaoCabe({tipo:item.tipo});
        if (motivo) return responder('Eu até dava, mas você não tem onde guardar.', 'nega');
        n.jaDeu = true; Inventario.receber({...item}); f().api.aviso('Você recebeu: ' + item.n + '× ' + nomeDoItem(item.tipo), 2.6);
      }
      return responder(A.deu, 'recebe');
    }
  }
  function provocar(c){
    const n = c.n;
    UI.jogador('nega');
    const d = K.irritar(n, {tom:'duro', peso:1, direto:true}); if (caiu(c, d)) return;
    responder(K.falaDe(n, d === 2 ? 'limite' : 'ruim'));
  }
  function desculpar(c){
    const n = c.n, A = CF.assuntos.desculpa;
    n.desculpou = true; UI.jogador('acena');
    if (K.tentar(n, 'desculpa', 'amistoso').ok){ K.acalmar(n, 1); K.gesto(n, null); return responder(A.deu, 'acena'); }
    if (K.nivel(n.civil ? null : n.fac) <= 2 && caiu(c, K.irritar(n))) return;
    responder(A.nao);
  }

  function montar(c, botao, no){
    const n = c.n, car = K.nivel(n.civil ? null : n.fac);
    const chance = (assunto, tom) => K.chance(assunto, tom, K.ctxDe(n));
    const frase = (assunto, tom) => K.dito(CF.assuntos[assunto][tom], car);
    const desculpa = () => { if (K.degrau(n) > 0 && !n.desculpou) botao('🙏 ' + K.dito(CF.assuntos.desculpa.abre, car), () => desculpar(c), 'ajuda', chance('desculpa', 'amistoso')); };
    const tons = assunto => { for (const tom of TONS_DO[assunto]) botao(K.TONS[tom] + ': “' + frase(assunto, tom) + '”', () => tentar(c, assunto, tom), tom === 'duro' ? 'perigo' : 'ajuda', chance(assunto, tom)); };
    if (c.guarda){
      tons('abordagem'); desculpa();
      botao('Sacar a arma.', () => romper(c, K.chanceDeAtaque(n) > 0 ? 'ataca' : 'expulsa'), 'perigo');
      botao('Recuar devagar.', () => UI.fechar());
      return;
    }
    if (no === 'tom'){ tons(c.assunto); botao('↩ Voltar', () => irPara('inicio')); return; }
    const escolher = (assunto, rotulo) => botao(rotulo, () => { c.assunto = assunto; irPara('tom'); });
    if (!c.feito.has('saudar') && !n.saudado) escolher('saudar', '👋 Cumprimentar…');
    if (!c.feito.has('area')) escolher('area', K.dito(CF.assuntos.area.abre, car) + '…');
    if (comoMeVe(n) === 'desconfiada' && !c.feito.has('passar')) escolher('passar', K.dito(CF.assuntos.passar.abre, car) + '…');
    if (!c.feito.has('pedir') && !n.jaDeu && !n.civil) escolher('pedir', K.dito(CF.assuntos.pedir.abre, car) + '…');
    botao('“' + K.dito(CF.provocar, car) + '” (provocar: vai irritar)',() => provocar(c), 'perigo');
    desculpa();
    botao('Ir embora.', () => UI.fechar());
  }

  /* ---------------------------------------------------------------- o botão "conversar" e a tecla de usar */
  let botaoTela = null, alvo = null, relogio = 0;
  const ocupadoComOutraCoisa = () => typeof Fortes === 'object' && Fortes?.temAcao() || typeof Guerra === 'object' && Guerra?.temAcao() || typeof Baus === 'object' && Baus?.temAcao()
    || typeof Inventario === 'object' && Inventario && (Inventario.corpoPerto() || Inventario.estado().aberto || Inventario.estado().dormindo);
  function passo(dt){
    if ((relogio -= dt) > 0 || !botaoTela) return;
    relogio = .15;
    alvo = ocupadoComOutraCoisa() || NPCCena.estado().lista.some(o => o.estado === 'cobrando') ? null : candidato();
    botaoTela.hidden = !alvo; if (!alvo) return;
    const tecla = typeof Controles === 'object' ? Controles.tecla('usar') : 'E';
    const t = '💬 ' + tecla + ': ' + (alvo.estado === 'desconfiado' ? 'responder · ' : 'conversar · ') + (alvo.civil ? 'sobrevivente' : NPCs.nomeDaFaccao(alvo.fac) + ' (' + NPCs.NOME_PAPEL[alvo.papel] + ')');
    if (botaoTela.textContent !== t) botaoTela.textContent = t;
    botaoTela.classList.toggle('guarda', alvo.estado === 'desconfiado');
  }
  function puxar(){
    const n = candidato(); if (!n || ocupadoComOutraCoisa()) return false;
    Arena.liberarJogo(); botaoTela.hidden = true; return abrir(n);
  }
  addEventListener('keydown', e => {
    if (e.repeat || e.key.toLowerCase() !== 'e' || e.target?.matches?.('input[type=text], input[type=number], textarea')) return;
    if (UI.atual() || document.body.classList.contains('mochilaAberta') || document.body.classList.contains('progressoAberto')) return;
    if (alvo && puxar()) e.stopImmediatePropagation();
  }, true);

  function montarTela(){
    const tela = document.querySelector('.tela');
    botaoTela = document.createElement('button'); botaoTela.type = 'button'; botaoTela.id = 'puxarConversa'; botaoTela.hidden = true;
    botaoTela.addEventListener('click', () => { botaoTela.blur(); puxar(); });
    for (const t of ['pointerdown', 'mousedown', 'click']) botaoTela.addEventListener(t, e => e.stopPropagation());
    tela.append(botaoTela);
    const estilo = document.createElement('style');
    estilo.textContent = `#puxarConversa{position:absolute;left:50%;top:176px;transform:translateX(-50%);z-index:4;background:rgba(23,23,26,.9);color:#fff;border:1px solid #7fd69b;padding:8px 14px;font:800 13px Inter,system-ui,sans-serif;white-space:nowrap;max-width:calc(100% - 16px);overflow:hidden;text-overflow:ellipsis;cursor:pointer}
      #puxarConversa.guarda{border-color:#ff8a7e;background:rgba(80,20,16,.94)}
      body.conversando #puxarConversa,body.mochilaAberta #puxarConversa,body.progressoAberto #puxarConversa,body.drone-fpv #puxarConversa,body.menu-aberto #puxarConversa,body.editando #puxarConversa,body.lab-observando #puxarConversa,#puxarConversa[hidden]{display:none}`;
    document.head.append(estilo);
  }
  montarTela();
  NPCCena.gancho.extras.push({passo, zerar(){ atual = null; alvo = null; if (botaoTela) botaoTela.hidden = true; }});

  return {N, candidato, abrir, puxar, dicaDaArea};
})();
