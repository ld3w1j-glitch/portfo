/* LAÇOS ENTRE OS NPCs (pedido do usuário): quem é ajudado fica em dívida e precisa buscar suprimento para devolver o
   gesto; e quando um morre, os outros reagem, cada um conforme o laço que tinha com ele.
   - dividir água, comida ou remédio cria a dívida; socorrer um ferido cria uma dívida de vida (paga com comida);
   - quem deve, estando bem, leva de volta; se não tem de sobra, vai procurar;
   - na morte: o grito na hora; depois, quem era próximo vai até o corpo, se despede, guarda as coisas dele e deixa uma
     marca no chão. Quem era muito próximo vai atrás de quem fez aquilo.
   Números e falas PROVISÓRIOS. Carregado depois de acampamento.js. */
const Lacos = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof Sobrevivencia !== 'object' || !Sobrevivencia) return null;
  const SOB = Sobrevivencia;
  const S = () => NPCCena.estado();
  const f = () => NPCCena.ferramentas();
  const um = l => l[Math.floor(Math.random() * l.length)];
  const sorte = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const nome = n => NPCs.nomeDaFaccao(n.fac);

  const N = {alcance:28, enlutados:3, luto:8, deNovo:25, abalado:120, vinganca:3, entrega:2.5, covas:12};
  const COISA = {agua:'água', comida:'comida', remedio:'remédio', vida:'a vida'};
  const FALAS = {
    devo:['Valeu. Fico te devendo.', 'Anota aí: te devo uma.', 'Depois eu devolvo, pode deixar.'],
    devoVida:['Você me salvou. Te devo a vida.', 'Não vou esquecer disso. Te devo uma das grandes.'],
    pagando:['Tô te pagando aquela.', 'Lembra do que você fez? Toma.', 'Aqui. Não gosto de ficar devendo.'],
    quite:['Tamo quite.', 'Nem precisava… mas valeu.', 'Palavra cumprida, hein.'],
    grito:{devia:['Não! Eu ainda te devia uma!', 'Não, não… eu ia te pagar!'], credor:['Aguenta! Ei!… Não.', 'Não! Foi você que sempre pedia… volta!'], perto:['Não! Um dos nossos caiu!', 'Não…!', 'Perdemos um!'], longe:['Menos um…', 'Droga.']},
    noCorpo:{devia:['Eu te devia uma… e agora não tenho como pagar.', 'Fiquei te devendo. Isso não vai sair da minha cabeça.'], credor:['Não precisava me devolver nada, parceiro.', 'A gente tava quite. Sempre esteve.'], amigo:['Descansa. A gente segue daqui.', 'Você segurava a gente. E agora?', 'Dorme. Ninguém mais te acorda pra vigia.']},
    guarda:'Vou guardar as coisas dele. Não vão se perder.',
    vinga:'Quem fez isso vai pagar!',
  };

  let covas = [], relogio = 0, vistos = new WeakSet(), esperando = [];
  const daqui = id => S().lista.find(n => n.id === id);
  const falar = (n, t, dura = 2.6) => { n.balao = {texto:t, t:dura}; };
  const laco = (a, b, q) => { (a.lacos ||= {})[b.id] = (a.lacos[b.id] || 0) + q; (b.lacos ||= {})[a.id] = (b.lacos[a.id] || 0) + q; };

  /* ---------------------------------------------------------------- dívidas */
  function dever(devedor, credor, coisa){
    (devedor.dividas ||= []).push({a:credor.id, coisa, desde:S().tempo});
    if (devedor.dividas.length > 4) devedor.dividas.shift();
  }
  /* um dividiu com o outro (sobrevivencia.js) */
  function emprestou(de, para, coisa){
    laco(de, para, 1); dever(para, de, coisa);
    esperando.push({t:1.7, faz:() => { if (NPCs.vivo(para)) falar(para, um(FALAS.devo)); }});
    SOB.contar(nome(para) + ': um ficou devendo ' + COISA[coisa] + ' a um companheiro');
  }
  /* um socorreu o outro (o resgate do ferido) */
  function curou(quem, ferido){
    laco(quem, ferido, 2); dever(ferido, quem, 'vida');
    esperando.push({t:2.4, faz:() => { if (NPCs.vivo(ferido) && ferido.estado !== 'caido') falar(ferido, um(FALAS.devoVida), 3); }});
    SOB.contar(nome(ferido) + ': quem foi socorrido ficou devendo a vida');
  }
  function pagar(n){
    const d = n.dividas?.[0]; if (!d || !n.bolsa) return false;
    const credor = daqui(d.a);
    if (!credor || !NPCs.vivo(credor)){ n.dividas.shift(); return false; }
    if (credor.estado === 'caido' || dist(n, credor) > N.alcance + 10) return false;
    const coisa = d.coisa === 'vida' ? 'comida' : d.coisa, sobra = coisa === 'remedio' ? 1 : 2;
    if (n.bolsa[coisa] >= sobra){
      SOB.comecar(n, 'tarefa', {nome:'devolvendo o favor', onde:credor, chega:1.4, dura:N.entrega, fim:m => {
        if (!NPCs.vivo(credor) || dist(m, credor) > 2.6 || !(m.bolsa[coisa] > 0)) return;
        m.bolsa[coisa]--; (credor.bolsa ||= {comida:0, agua:0, remedio:0})[coisa]++;
        const k = m.dividas.indexOf(d); if (k >= 0) m.dividas.splice(k, 1);
        laco(m, credor, 1); falar(m, um(FALAS.pagando));
        esperando.push({t:1.8, faz:() => { if (NPCs.vivo(credor)) falar(credor, um(FALAS.quite)); }});
        SOB.contar(nome(m) + ': uma dívida foi paga com ' + COISA[coisa]);
      }});
      return true;
    }
    /* não tem de sobra: vai buscar para poder devolver */
    if (d.tentou !== undefined && S().tempo - d.tentou < N.deNovo) return false;
    d.tentou = S().tempo;
    return SOB.buscar(n, coisa, 'buscando para pagar o que deve');
  }

  /* ---------------------------------------------------------------- luto */
  function morreu(x){
    const perto = S().lista.filter(o => o !== x && NPCs.vivo(o) && o.fac === x.fac && !o.civil && o.estado !== 'caido' && dist(o, x) < N.alcance)
      .map(o => {
        const devia = !!o.dividas?.some(d => d.a === x.id), credor = !!x.dividas?.some(d => d.a === o.id);
        return {o, devia, credor, peso:(o.lacos?.[x.id] || 0) + (devia ? 2 : 0) + (credor ? 1 : 0) + (o.campo && o.campo === x.campo ? 1 : 0)};
      }).filter(p => p.peso > 0 || dist(p.o, x) < 10).sort((a, b) => b.peso - a.peso || dist(a.o, x) - dist(b.o, x));
    perto.slice(0, N.enlutados).forEach((p, i) => {
      const tipo = p.devia ? 'devia' : p.credor ? 'credor' : p.peso > 0 || dist(p.o, x) < 10 ? 'perto' : 'longe';
      esperando.push({t:sorte(.3, 1.1) + i * .9, faz:() => { if (NPCs.vivo(p.o)) falar(p.o, um(FALAS.grito[tipo]), 2.4); }});
      if (p.peso >= 1 || p.devia) p.o.luto = {x, tipo:p.devia ? 'devia' : p.credor ? 'credor' : 'amigo', peso:p.peso, desde:S().tempo, de:x.baque?.de || x.feridoDe || null};
    });
    /* o que se devia a ele não tem mais como pagar (mas quem devia lembra, no luto) */
    for (const o of S().lista) if (o.dividas) o.dividas = o.dividas.filter(d => d.a !== x.id);
    if (perto.length) SOB.contar(nome(x) + ': a morte de um deles abalou ' + Math.min(perto.length, N.enlutados) + (perto.length > 1 ? ' companheiros' : ' companheiro'));
  }
  /* quando der, vai até o corpo se despedir */
  function despedir(o){
    const L = o.luto, x = L.x;
    if (!S().lista.includes(x) || dist(o, x) > N.alcance + 12 || S().tempo - L.desde > 240){ o.luto = null; return false; }
    if (x.cuidador || x.puxado) return false;                                       /* alguém está mexendo no corpo: espera */
    const d = dist(o, x) || 1, onde = {x:x.x + (o.x - x.x) / d * .85, z:x.z + (o.z - x.z) / d * .85};
    if (!NPCCena.livre(onde.x, onde.z)){ o.luto = null; return false; }
    o.luto = null;
    SOB.comecar(o, 'tarefa', {nome:'se despedindo de um companheiro', onde, chega:.5, dura:N.luto, rumo:Math.atan2(x.x - onde.x, x.z - onde.z), gesto:L.peso >= N.vinganca ? 'chorar' : 'luto_joelho',
      fim:m => {
        const tem = x.bolsa && (x.bolsa.comida || x.bolsa.agua || x.bolsa.remedio);
        if (tem && m.bolsa){ for (const k of ['comida', 'agua', 'remedio']){ m.bolsa[k] += x.bolsa[k] || 0; x.bolsa[k] = 0; } }
        falar(m, tem && Math.random() < .5 ? FALAS.guarda : um(FALAS.noCorpo[L.tipo]), 3.4);
        covas.push({x:x.x + .75, z:x.z, fac:x.fac, rot:Math.random() * .5 - .25}); if (covas.length > N.covas) covas.shift();
        m.abalado = S().tempo + N.abalado;
        SOB.contar(nome(m) + ': um se despediu do companheiro' + (tem ? ' e guardou as coisas dele' : ''));
        /* muito próximo, e foi gente que fez: vai atrás */
        if (L.peso >= N.vinganca && x.mortoPor !== 'zumbi' && !x.sangrou && L.de){
          SOB.parar(m, false); Object.assign(m, {estado:'procurando', tempo:0, ordem:null, gesto:null, ultimo:{x:L.de.x, z:L.de.z, t:S().tempo}, busca:null, suspeita:60});
          falar(m, FALAS.vinga, 3);
          SOB.contar(nome(m) + ': um saiu atrás de quem matou o companheiro');
        }
      }});
    return true;
  }

  function passo(dt){
    if (typeof Multijogador === 'object' && Multijogador.estado().eu !== null) return;
    for (let k = esperando.length - 1; k >= 0; k--) if ((esperando[k].t -= dt) <= 0){ const e = esperando.splice(k, 1)[0]; e.faz(); }
    for (const n of S().lista) if (!NPCs.vivo(n) && !vistos.has(n)){ vistos.add(n); if (!n.civil && !n.bicho) morreu(n); }
    if ((relogio -= dt) > 0) return;
    relogio = 1.3;
    for (const n of S().lista){
      if (!NPCs.vivo(n) || !SOB.livreParaCuidar(n) || n.carga) continue;
      if (n.luto){ despedir(n); continue; }
      if (n.dividas?.length && !(SOB.vale('necessidades') && n.nec && SOB.necessidades(n).length) && S().tempo - n.dividas[0].desde > 8) pagar(n);
    }
  }
  /* a marca de quem se foi: umas pedras e dois paus cruzados */
  function desenhar(){
    const api = f().api, j = api.jog;
    for (const c of covas){
      if (dist(c, j) > 45) continue;
      const q = api.qy(c.rot), cores = typeof FACCOES === 'object' && FACCOES[c.fac]?.cores || ['#2C3036', '#4A4E55', '#D9C27A'];
      for (const [dx, dz, w] of [[0, .16, .22], [-.16, .06, .16], [.15, .08, .17], [.02, .34, .15]]) api.cubo([c.x + dx, w * .22, c.z + dz], q, [w, w * .44, w * .8], '#827E76', 0);
      api.cubo([c.x, .42, c.z], q, [.07, .84, .05], '#5E442F', 0); api.cubo([c.x, .62, c.z + .004], q, [.42, .07, .056], '#674B34', 0);
      api.cubo([c.x, .62, c.z + .008], q, [.11, .12, .07], cores[0], 0);
    }
  }

  const resumo = n => (n.dividas || []).map(d => 'deve ' + COISA[d.coisa]).join(', ');
  const limpar = () => { covas = []; esperando = []; vistos = new WeakSet(); };
  NPCCena.gancho.lacos = {curou};
  NPCCena.gancho.extras.push({passo, desenhar, zerar(){ covas = []; esperando = []; vistos = new WeakSet(); }});

  return {N, emprestou, curou, morreu, pagar, laco, resumo, limpar, covas:() => covas};
})();
