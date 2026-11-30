/* O que os NPCs fazem quando você aponta uma arma (pedido do usuário):
   - inimigo que vê a arma apontada para ele tenta sair da mira: um passo para o lado ou se abaixando;
   - amigo ou desconfiado que vê você apontando para ele (ou para um dos dele) manda abaixar. Se você não
     abaixar, ele corre, derruba e dá socos. Você se solta clicando, como no agarrão do zumbi. Depois que você
     levanta, ele manda nunca mais fazer isso;
   - se acontecer de novo, ele derruba outra vez e, quando você levanta, parte para a briga.
   As regras de cada estado ficam aqui; npcs.js só chama. Todos os números são PROVISÓRIOS.
   Carregado depois de npc-cena.js. */
const MiraNPC = (() => {
  const N = {
    alcance:26, raio:.42,                                    /* até onde a mira "pega" em alguém, e a folga em volta do corpo */
    desvio:{reage:[.2, .42], dura:.56, passo:1.15, pausa:[1.6, 2.8], abaixa:.22, folego:9},
    baixar:{reage:.45, prazo:4.2, segundoAviso:2.1, prazoDeNovo:1.1, soltou:.6, anda:6, desiste:20, perto:18},
    investida:{velocidade:4.6, pega:1.15, desiste:18, maximo:7},
    surra:{socos:[5, 6], entre:.82, golpe:.36, dano:[5, 8], vidaMinima:12, comeca:.22, esvazia:.55, solta:1},
    bronca:3,
    /* a cena no chão, em segundos: o salto dele, a sua queda e o tempo a mais deitado antes de levantar */
    cena:{salto:.46, queda:.52, chute:.36, parado:.3, saiCamera:.6},
    /* onde ele fica em cima, em metros a partir de você (positivo = para a frente). De fora, sobre o peito do seu corpo
       deitado; em 1ª pessoa, um pouco à frente dos olhos */
    monta:{deFora:-.22, deDentro:1.08},
    tropeco:{dura:1.1, passa:1.25, tempo:.45},
    ofego:{abaixo:35, depois:2.6},
  };
  const ESTADOS = ['desviando', 'mandando_baixar', 'investida', 'surrando', 'saindo', 'bronca'];
  const PODE_DESVIAR = ['rotina', 'folga', 'curioso', 'voltando', 'investigando', 'avancando', 'procurando', 'combate', 'mirando', 'recuperando', 'preparando', 'avisando', 'abrigado', 'desconfiado'];
  const PODE_COBRAR = ['rotina', 'folga', 'curioso', 'voltando', 'investigando', 'desconfiado', 'estranhando', 'procurando', 'avancando', 'manobra'];

  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = x => { const t = preso(x, 0, 1); return t * t * (3 - 2 * t); };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const angulo = a => Math.atan2(Math.sin(a), Math.cos(a));
  const rumoAte = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  const entre = ([a, b]) => a + Math.random() * (b - a);
  const um = lista => lista[Math.floor(Math.random() * lista.length)];

  /* ---------------------------------------------------------------- para onde você está apontando */
  let leitura = {apontando:false, sob:new Set(), O:null, D:null};
  const ferramentas = () => typeof NPCCena === 'object' && NPCCena ? NPCCena.ferramentas() : null;
  function ler(dt){
    passoDaCena(dt || 0);
    const t = ferramentas(), S = t && NPCCena.estado();
    leitura = {apontando:false, sob:new Set(), O:null, D:leitura.D};
    if (!S || !S.lista.length) return;
    const m = t.mundo(), j = m.jog, est = t.api.estado();
    if (!est || est.f.tipo !== 'tiro' || est.id === 'nenhum' || j.agarrado || j.morto || j.levantando > 0 || t.apontando() < .6) return;
    const D = t.api.direcao(), camera = t.miraDaCamera(), O = camera ? camera.origem : t.api.olho();
    leitura = {apontando:true, sob:new Set(), O:[...O], D:[...D]};
    for (const n of S.lista){
      if (!NPCs.vivo(n) || !n.cabeca || !n.centro) continue;
      const pontos = [[n.x, .75 + (n.alto || 0), n.z], n.centro, [(n.centro[0] + n.cabeca[0]) / 2, (n.centro[1] + n.cabeca[1]) / 2, (n.centro[2] + n.cabeca[2]) / 2], n.cabeca];
      let menor = 9, longe = 0;
      for (const P of pontos){
        const v = [P[0] - O[0], P[1] - O[1], P[2] - O[2]], k = v[0] * D[0] + v[1] * D[1] + v[2] * D[2];
        if (k < 0) continue;
        const d = Math.hypot(v[0] - D[0] * k, v[1] - D[1] * k, v[2] - D[2] * k);
        if (d < menor){ menor = d; longe = k; }
      }
      if (menor < N.raio && longe < N.alcance && NPCCena.ateOnde({x:O[0], z:O[2]}, O[1], n, 1.3) >= 1) leitura.sob.add(n.id);
    }
  }
  /* ele está vendo você? Precisa estar de frente (ou quase), dentro do alcance e sem parede no meio */
  function meVe(n, w){
    if (n.dormindo) return false;
    const j = w.jogador, d = dist(n, j);
    if (d > Math.min(N.alcance, NPCs.alcanceDe(n, w.noite))) return false;
    if (d > 1.6 && Math.abs(angulo(rumoAte(n, j) - n.rumo)) > 1.5) return false;
    return w.visao(n, j, (j.y || 0) + (j.agachado ? .95 : 1.45));
  }
  const hostil = (S, n) => n.briga || !NPCs.enganado(S, n) && NPCs.relacaoDe(S, n) === 'hostil';
  /* apontando para ele ou para alguém do grupo dele que está por perto */
  const nosMeus = (S, n) => leitura.apontando && (leitura.sob.has(n.id) || S.lista.some(o => o !== n && leitura.sob.has(o.id) && o.fac === n.fac && !hostil(S, o) && dist(o, n) < N.baixar.perto));

  /* ---------------------------------------------------------------- a decisão, a cada quadro */
  function reagir(S, n, dt, w){
    if (ESTADOS.includes(n.estado) || n.rendido) return;
    const j = w.jogador;
    if (!leitura.apontando || j.morto || !j.ativo){ n.miraT = Math.max(0, (n.miraT || 0) - dt * 2); return; }
    if (hostil(S, n)){
      if (!leitura.sob.has(n.id) || !PODE_DESVIAR.includes(n.estado) || S.tempo < (n.desvioEm || 0) || n.lento > 0 || n.fazendo?.deitado || !meVe(n, w)){ n.miraT = Math.max(0, (n.miraT || 0) - dt); return; }
      n.reflexo = n.reflexo || entre(N.desvio.reage) * (n.apurado || n.papel === 'chefe' ? .75 : 1) * (['combate', 'mirando', 'avancando'].includes(n.estado) ? 1 : 1.35);
      if ((n.miraT = (n.miraT || 0) + dt) >= n.reflexo) desviar(S, n, w);
      return;
    }
    if (!PODE_COBRAR.includes(n.estado) || S.tempo < (n.miraPausa || 0) || !nosMeus(S, n) || !meVe(n, w)){ n.miraT = Math.max(0, (n.miraT || 0) - dt); return; }
    if ((n.miraT = (n.miraT || 0) + dt) < N.baixar.reage) return;
    n.miraT = 0;
    /* morador não parte para cima: reclama e pede */
    if (n.civil){ n.miraPausa = S.tempo + 4; NPCs.fala(S, n, um(['Ei, abaixa isso! Sou só morador!', 'Calma! Não aponta isso pra mim!']), 2.4, 'voz'); return; }
    mandar(S, n, w);
  }

  /* ---------------------------------------------------------------- inimigo: sair da mira */
  function desviar(S, n, w){
    const D = leitura.D, O = leitura.O, V = N.desvio, k = Math.hypot(D[0], D[2]) || 1, px = D[2] / k, pz = -D[0] / k;
    const meuLado = Math.sign((n.x - O[0]) * px + (n.z - O[2]) * pz) || (Math.random() < .5 ? 1 : -1);
    let sinal = 0;
    for (const s of [meuLado, -meuLado]){
      const q = {x:n.x + px * s * V.passo, z:n.z + pz * s * V.passo};
      if (w.livre(q.x, q.z) && (!w.passaReto || w.passaReto(n, q))){ sinal = s; break; }
    }
    const abaixa = !sinal || Math.random() < V.abaixa;
    const dx = abaixa ? 0 : px * sinal * V.passo, dz = abaixa ? 0 : pz * sinal * V.passo;
    /* qual é o lado do corpo dele (virado para você): +1 = esquerda */
    const r = rumoAte(n, w.jogador), lado = abaixa ? 0 : Math.sign(dx * Math.cos(r) - dz * Math.sin(r)) || 1;
    const desvio = {volta:n.estado, abaixa, dx, dz, feito:0, lado};
    n.miraT = 0; n.reflexo = 0; n.desvioEm = S.tempo + V.dura + entre(V.pausa);
    NPCs.muda(n, 'desviando', V.dura); if (n.estado !== 'desviando') return;
    n.desvio = desvio;
    if (!n.balao && Math.random() < .3) NPCs.fala(S, n, um(['Opa!', 'Cuidado!', 'Sai da mira!']), 1, 'voz');
    NPCs.cansar(S, n, V.folego);
  }

  /* ---------------------------------------------------------------- amigo ou desconfiado: mandar abaixar */
  function mandar(S, n, w){
    const deNovo = !!n.jaDerrubou, volta = n.estado;
    NPCs.muda(n, 'mandando_baixar'); if (n.estado !== 'mandando_baixar') return;
    n.cobranca = {volta, t:0, fora:0, avisou:false, deNovo}; n.balao = null;
    NPCs.fala(S, n, deNovo ? 'DE NOVO?! Abaixa isso!' : um(['Ei! Abaixa essa arma!', 'Opa, opa! Abaixa isso aí!', 'Tá apontando pra quem? Abaixa isso!']), 2.2, 'voz');
  }
  function voltar(S, n, volta){
    n.cobranca = null; n.surra = null; n.saida = null; n.miraPausa = S.tempo + 1.2;
    if (volta === 'desconfiado'){ n.paciencia = NPCs.N.desconfia; NPCs.muda(n, 'desconfiado'); }
    else NPCs.muda(n, 'voltando');
  }

  /* o que ele faz em cada um dos estados novos (chamado de dentro de npcs.js) */
  function pensar(S, n, dt, w){
    const j = w.jogador;
    if (n.estado === 'desviando'){
      const d = n.desvio; if (!d){ NPCs.muda(n, 'combate'); return; }
      const u = suave(n.tempo / n.dura), passo = u - d.feito; d.feito = u;
      const q = {x:n.x + d.dx * passo, z:n.z + d.dz * passo};
      if (w.livre(q.x, q.z)){ n.x = q.x; n.z = q.z; }
      NPCs.girar(n, rumoAte(n, j), 7, dt);
      if (n.tempo >= n.dura){ n.desvio = null; NPCs.saber(S, n, j); NPCs.muda(n, d.volta === 'abrigado' ? 'abrigado' : 'combate'); }
      return;
    }
    if (n.estado === 'mandando_baixar'){
      const R = n.cobranca; if (!R){ NPCs.muda(n, 'voltando'); return; }
      if (j.morto || hostil(S, n)){ n.cobranca = null; NPCs.muda(n, 'combate'); return; }
      const d = dist(n, j), B = N.baixar;
      NPCs.girar(n, rumoAte(n, j), 7, dt);
      if (d > B.anda) NPCs.andar(S, n, j, NPCs.N.andar * .6, dt, w, rumoAte(n, j));
      if (d > B.desiste){ voltar(S, n, R.volta); return; }
      if (nosMeus(S, n)){ R.fora = 0; R.t += dt; }
      else if ((R.fora += dt) >= B.soltou){
        NPCs.fala(S, n, R.deNovo ? 'É bom mesmo. Não repete.' : um(['Isso. Não aponta isso pra gente.', 'Assim tá melhor. Guarda isso.']), 2.4, 'voz');
        voltar(S, n, R.volta); return;
      }
      if (!R.deNovo && !R.avisou && R.t >= B.segundoAviso){ R.avisou = true; NPCs.fala(S, n, 'Tô falando sério. Abaixa isso agora!', 2, 'voz'); }
      if (R.t >= (R.deNovo ? B.prazoDeNovo : B.prazo) && !S.lista.some(o => o !== n && NPCs.vivo(o) && (o.estado === 'investida' || o.estado === 'surrando'))){
        const volta = R.volta;
        NPCs.muda(n, 'investida'); n.cobranca = {volta, tropeco:0};
        NPCs.fala(S, n, R.deNovo ? 'Eu avisei você!' : 'Eu mandei abaixar!', 1.6, 'voz');
      }
      return;
    }
    if (n.estado === 'investida'){
      const R = n.cobranca; if (!R){ NPCs.muda(n, 'voltando'); return; }
      if (j.morto){ voltar(S, n, R.volta); return; }
      const d = dist(n, j), I = N.investida;
      if (R.tropeco > 0){
        /* passou direto: o embalo leva ele adiante, tropeçando, e só então ele vira para você */
        const T = N.tropeco, passou = T.dura - (R.tropeco -= dt), u = suave(passou / T.tempo), anda = (u - R.andado) * T.passa; R.andado = u;
        const q = {x:n.x + Math.sin(R.embalo) * anda, z:n.z + Math.cos(R.embalo) * anda};
        if (w.livre(q.x, q.z)){ n.x = q.x; n.z = q.z; }
        n.vel = 0; n.querVel = 0;
        if (passou > T.tempo) NPCs.girar(n, rumoAte(n, j), 5, dt);
        return;
      }
      if (d > I.desiste || n.tempo > I.maximo){ NPCs.fala(S, n, 'Some daqui com isso!', 2.2, 'voz'); voltar(S, n, R.volta); return; }
      n.correndo = true; NPCs.andar(S, n, j, I.velocidade, dt, w);
      if (d <= I.pega) agarrar(S, n, w, R);
      return;
    }
    if (n.estado === 'surrando'){ surra(S, n, dt, w); return; }
    if (n.estado === 'saindo'){
      const R = n.saida; if (!R){ NPCs.muda(n, 'voltando'); return; }
      const u = suave(n.tempo / .6), passo = u - R.feito; R.feito = u;
      const q = {x:n.x + R.dx * passo, z:n.z + R.dz * passo};
      if (w.livre(q.x, q.z)){ n.x = q.x; n.z = q.z; }
      n.alto = R.empurrado && n.tempo < .38 ? Math.sin(Math.PI * n.tempo / .38) * .2 : 0;        /* o chute levanta ele do chão */
      n.vel = 0; NPCs.girar(n, rumoAte(n, j), 7, dt);
      const t = ferramentas(), deitado = t && t.mundo().jog.levantando > 0;
      if (n.tempo < n.dura || deitado) return;
      n.saida = null;
      if (R.deNovo){                                            /* da segunda vez, quando você levanta, ele parte para cima */
        NPCs.provocar(S, n, j, .8); NPCs.fala(S, n, 'Eu avisei! Agora vai ser na mão!', 2.2, 'voz');
      } else { n.jaDerrubou = true; NPCs.muda(n, 'bronca', N.bronca); n.voltaDaBronca = R.volta; n.balao = null; NPCs.fala(S, n, 'Nunca mais aponta arma pra mim. Entendeu?', 2.8, 'voz'); }
      return;
    }
    if (n.estado === 'bronca'){
      NPCs.girar(n, rumoAte(n, j), 5, dt);
      if (n.tempo >= n.dura) voltar(S, n, n.voltaDaBronca);
    }
  }

  /* o bote: com esquiva ou defesa na hora, ele passa direto, tropeça e tenta de novo */
  function agarrar(S, n, w, R){
    const t = ferramentas(); if (!t) return;
    const m = t.mundo(), j = m.jog;
    if (j.agarrado || j.morto || j.levantando > 0) return;
    if (j.esquiva > 0 || j.defendendo && j.tDefesa < Combate.J.defesaNaHora){ R.tropeco = N.tropeco.dura; R.andado = 0; R.embalo = n.rumo; n.vel = 0; t.api.aviso('Você escapou do bote', 1.1); return; }
    const volta = R.volta, deNovo = !!n.jaDerrubou;
    NPCs.muda(n, 'surrando'); if (n.estado !== 'surrando') return;
    n.cobranca = null; n.surra = {volta, deNovo, socos:0, espera:N.cena.salto + .45, soco:null, bateu:true, de:{x:n.x, z:n.z}};
    abrirCena(n);
    j.agarrado = {z:n, gente:segurando, condicao:Combate.condicao(m).id, etapa:4, t:0, total:0, forca:N.surra.comeca, cliques:0, puxao:0, mordendo:0, noChao:true, mordidas:0, cercado:0};
    t.tratarEventos([{tipo:'derrubou', z:n}]);
  }
  /* a barra do agarrão enquanto quem segura é uma pessoa (chamado por combate.js) */
  function segurando(m, p, g, dt, c){
    const S = NPCCena.estado();
    if (!S.lista.includes(g.z) || g.z.estado !== 'surrando'){ m.jog.agarrado = null; m.jog.levantando = Combate.G.levantar; return; }
    g.total += dt; g.puxao = Math.max(0, g.puxao - dt * 6);
    if (!g.z.surra?.socos) g.forca = Math.min(g.forca, .9);          /* o primeiro soco ele sempre consegue dar */
    else if (g.forca >= N.surra.solta) return;                       /* barra cheia: não esvazia antes de ele ver que você se soltou */
    g.forca = Math.max(0, g.forca - c.cai * N.surra.esvazia * dt);
  }
  function surra(S, n, dt, w){
    const t = ferramentas(), R = n.surra; if (!t || !R){ NPCs.muda(n, 'voltando'); return; }
    const m = t.mundo(), j = m.jog, g = j.agarrado, eu = t.api.jog, U = N.surra;
    n.vel = 0; n.querVel = 0;
    if (!g || g.z !== n){ levantarDeCima(S, n, w, false); return; }
    /* ele salta e cai em cima: fica sobre o seu peito, virado para o seu rosto */
    const F = [Math.sin(eu.rumo), Math.cos(eu.rumo)], onde = t.terceira() ? N.monta.deFora : N.monta.deDentro, alvoX = eu.x + F[0] * onde, alvoZ = eu.z + F[1] * onde;
    if (n.tempo < N.cena.salto){
      const u = preso(n.tempo / N.cena.salto, 0, 1), k = 1 - (1 - u) * (1 - u);
      n.x = R.de.x + (alvoX - R.de.x) * k; n.z = R.de.z + (alvoZ - R.de.z) * k; n.alto = Math.sin(Math.PI * u) * .34;
    } else {
      const k = 1 - Math.exp(-14 * dt);
      n.alto = 0; n.x += (alvoX - n.x) * k; n.z += (alvoZ - n.z) * k;
    }
    NPCs.girar(n, eu.rumo + Math.PI, 12, dt);
    if (g.forca >= U.solta && R.socos){ t.api.tocar('empurrao'); t.api.aviso('Você se soltou!', 1.4); levantarDeCima(S, n, w, true); return; }
    if (m.zumbis.some(z => Combate.vivo(z) && dist(z, eu) < 3)){ NPCs.fala(S, n, 'Zumbi! Levanta!', 1.4, 'voz'); levantarDeCima(S, n, w, false); return; }
    if (R.soco === null){
      if (R.socos >= U.socos[R.deNovo ? 1 : 0]){ if ((R.espera -= dt) <= 0) levantarDeCima(S, n, w, false); return; }
      if ((R.espera -= dt) <= 0){ R.soco = 0; R.bateu = false; R.mao = R.socos % 3 === 2 ? 'e' : 'd'; }
      return;
    }
    R.soco += dt;
    if (!R.bateu && R.soco >= U.golpe){
      R.bateu = true; R.socos++;
      if (CENA){ CENA.baque = 0; CENA.baqueMao = R.mao; }
      const dano = Math.min(U.dano[R.deNovo ? 1 : 0], j.vida - U.vidaMinima);          /* a surra machuca, mas não mata */
      g.forca = Math.max(0, g.forca - .05);
      t.api.tocar('carne', [eu.x, .35, eu.z], {arma:'nenhum', cabeca:false, forte:false});
      if (dano > 0){ m.eventos.length = 0; Combate.ferir(m, dano, n, {x:eu.x, z:eu.z, rumo:eu.rumo}, 'golpe'); t.tratarEventos(m.eventos); }
      if (R.socos === 2 && !R.deNovo && !n.balao) NPCs.fala(S, n, 'Aprende a respeitar!', 1.6, 'voz');
    }
    if (R.soco >= U.golpe + .26){ R.soco = null; R.espera = U.entre - U.golpe - .26 + (R.socos >= U.socos[R.deNovo ? 1 : 0] ? .25 : 0); }
  }
  /* sai de cima: empurrado por você, vai mais longe e cambaleando */
  function levantarDeCima(S, n, w, empurrado){
    const t = ferramentas(), m = t.mundo(), j = m.jog, eu = t.api.jog, R = n.surra;
    if (j.agarrado?.z === n) j.agarrado = null;
    soltarCena(empurrado);
    n.alto = 0;
    const F = [Math.sin(eu.rumo), Math.cos(eu.rumo)];
    let ate = null;
    for (const d of empurrado ? [2, 1.6, 1.3] : [1.55, 1.3]) for (const a of [0, .8, -.8, 1.6, -1.6]){
      if (ate) break;
      const r = eu.rumo + a, q = {x:eu.x + Math.sin(r) * d, z:eu.z + Math.cos(r) * d};
      if (w.livre(q.x, q.z)) ate = q;
    }
    ate = ate || {x:eu.x + F[0] * 1.2, z:eu.z + F[1] * 1.2};
    const volta = R?.volta, deNovo = !!R?.deNovo, dx = ate.x - n.x, dz = ate.z - n.z;
    NPCs.muda(n, 'saindo', empurrado ? 1.2 : 1); n.surra = null;
    n.saida = {volta, deNovo, empurrado, dx, dz, feito:0};
  }

  /* ---------------------------------------------------------------- a cena no chão, vista de fora e de dentro
     Quem joga em 3ª pessoa vê os dois corpos, com a câmera de lado. Quem joga em 1ª continua em 1ª: vê pelos próprios
     olhos, com a visão balançando a cada soco e as mãos em guarda */
  let CENA = null;
  function abrirCena(n){
    const t = ferramentas(), eu = t.api.jog;
    CENA = {n, t:0, solto:null, porMim:false, fim:0, baque:9, baqueMao:'d', lado:null, x:eu.x, z:eu.z, rumo:eu.rumo};
  }
  /* você fica mais um instante no chão (o chute, ou a guarda ainda levantada) e só então começa a levantar */
  function soltarCena(porMim){
    const t = ferramentas(); if (!t) return;
    const j = t.mundo().jog;
    if (CENA && CENA.solto !== null) return;
    if (!j.morto) j.levantando = Combate.G.levantar + (porMim ? N.cena.chute : N.cena.parado);
    if (CENA){ CENA.solto = 0; CENA.porMim = !!porMim; }
  }
  function passoDaCena(dt){
    const C = CENA; if (!C) return;
    const t = ferramentas(); if (!t){ CENA = null; return; }
    const j = t.mundo().jog;
    if (j.morto){ CENA = null; return; }
    C.t += dt; C.baque += dt;
    if (C.solto === null){ if (j.agarrado?.z !== C.n){ if (j.agarrado) CENA = null; else soltarCena(false); } return; }
    C.solto += dt;
    if (!(j.levantando > 0) && (C.fim += dt) >= N.cena.saiCamera) CENA = null;
  }
  /* o tranco do último soco: 0 → 1 → 0 */
  const trancoDoSoco = C => C.baque < .36 ? Math.sin(Math.PI * Math.pow(C.baque / .36, .6)) : 0;
  const guardaAgora = C => { const s = C.n.surra?.soco; return s === null || s === undefined || s >= N.surra.golpe ? 0 : suave(s / (N.surra.golpe * .8)); };
  /* o seu corpo, em 3ª pessoa. base e tombo = o que ele faria sem a cena. Devolve null fora dela */
  function poseDoJogador(base, tombo){
    const C = CENA, t = ferramentas(); if (!C || !t) return null;
    const em = NPCCena.em, g = t.mundo().jog.agarrado;
    if (C.solto === null){
      if (!g || g.z !== C.n) return null;
      const T = C.t, Q = N.cena.queda;
      /* a pancada do bote: o tronco é jogado para trás, os braços abrem e as pernas saem do chão */
      let rot = em(base, {torax:[-.44, .16, .06], cabeca:[.38, 0, 0], braco_d:[-1.9, 0, -.95], antebraco_d:[-.55], braco_e:[-2.15, 0, .9], antebraco_e:[-.4],
        coxa_d:[-1.05, 0, -.18], canela_d:[1.05], coxa_e:[-.38, 0, .18], canela_e:[.6]}, suave(T / .12));
      /* cai como corpo que cai: devagar no começo, depressa no fim, com um quique no chão */
      const cai = T < Q ? -1.5 * Math.pow(preso((T - .06) / (Q - .06), 0, 1), 1.7) : -1.5 + Math.sin(Math.PI * preso((T - Q) / .2, 0, 1)) * .14;
      const noChao = suave((T - Q + .04) / .3);
      if (noChao > 0){
        const vem = guardaAgora(C), bate = trancoDoSoco(C), aperto = g.puxao || 0, empurra = aperto * (1 - vem), vira = C.baqueMao === 'd' ? -1 : 1;
        const luta = Math.sin(C.t * 13) * .05, chuta = Math.sin(C.t * 8.5);
        const mistura = (mao, guarda, forca) => mao.map((v, i) => { const a = v + (guarda[i] - v) * vem; return a + (forca[i] - a) * empurra; });
        const atingido = vira < 0 ? 'e' : 'd';          /* o soco da direita dele pega o seu lado esquerdo */
        const o = {
          torax:[.02 - bate * .14 + empurra * .08, vira * bate * .26 + luta, vira * bate * .14],
          cabeca:[.2 - bate * .34 + vem * .12, vira * bate * .95 + luta * 1.5, vira * bate * .34],
          braco_d:mistura([-.95 + luta, 0, -.24], [-1.78, 0, .34], [-1.42, 0, -.08]), antebraco_d:mistura([-1.55], [-1.98], [-.3]),
          braco_e:mistura([-.95 - luta, 0, .24], [-1.78, 0, -.34], [-1.42, 0, .08]), antebraco_e:mistura([-1.55], [-1.98], [-.3]),
          coxa_d:[-.42 - Math.max(0, chuta) * .42 - bate * .32, 0, -.1], canela_d:[.82 + Math.max(0, chuta) * .48 + bate * .2],
          coxa_e:[-.34 - Math.max(0, -chuta) * .42 - bate * .26, 0, .1], canela_e:[.74 + Math.max(0, -chuta) * .48 + bate * .2]};
        if (bate > .05){ const sinal = atingido === 'e' ? 1 : -1; o['braco_' + atingido] = [o['braco_' + atingido][0] + bate * .35, 0, o['braco_' + atingido][2] + sinal * bate * .85]; }
        rot = em(rot, o, noChao);
      }
      return {rot, tombo:cai};
    }
    /* soltou: o chute que joga ele para longe; ou, se ele parou sozinho, a guarda abaixando */
    const K = C.solto, dura = C.porMim ? N.cena.chute : N.cena.parado, peso = 1 - suave((K - dura + .06) / .26);
    if (peso <= 0) return null;
    const estica = C.porMim ? suave(K / .13) : 0;
    const o = C.porMim ? {torax:[.34 * estica, 0, 0], cabeca:[.3, 0, 0], braco_d:[-1.52, 0, -.1], antebraco_d:[-.14], braco_e:[-1.52, 0, .1], antebraco_e:[-.14],
        coxa_d:[-.9 - estica * .95, 0, -.06], canela_d:[1.5 - estica * 1.35], coxa_e:[-.62, 0, .1], canela_e:[1.15]}
      : {torax:[.06, 0, 0], cabeca:[.1, .3, 0], braco_d:[-1.35, 0, .12], antebraco_d:[-1.75], braco_e:[-1.35, 0, -.12], antebraco_e:[-1.75], coxa_d:[-.55, 0, -.1], canela_d:[1.0], coxa_e:[-.25, 0, .1], canela_e:[.55]};
    return {rot:em(base, o, peso), tombo:tombo + (-1.5 - tombo) * peso};
  }
  /* a câmera da cena, só para quem joga em 3ª pessoa. v = {olho, dir} da câmera de sempre */
  function cameraDeFora(v){
    const C = CENA, t = ferramentas(); if (!C || !t) return v;
    const F = [Math.sin(C.rumo), Math.cos(C.rumo)], de = C.solto === null ? 0 : suave((C.solto - .2) / 1.1);
    const alvo = [C.x - F[0] * .12 + F[0] * .35 * de, .46 + .44 * de, C.z - F[1] * .12 + F[1] * .35 * de];
    const onde = (lado, raio) => { const a = C.rumo + lado * (Math.PI / 2 + .28) + lado * Math.min(C.t, 7) * .045; return [alvo[0] + Math.sin(a) * raio, 1.5, alvo[2] + Math.cos(a) * raio]; };
    const livre = olho => NPCCena.ateOnde({x:alvo[0], z:alvo[2]}, .9, {x:olho[0], z:olho[2]}, olho[1]);
    if (C.lado === null) C.lado = livre(onde(1, 2.9)) >= livre(onde(-1, 2.9)) ? 1 : -1;
    let olho = onde(C.lado, 2.9);
    const ate = livre(olho);
    if (ate < .98) olho = olho.map((x, i) => alvo[i] + (x - alvo[i]) * Math.max(.35, ate - .06));
    const peso = suave(C.t / .45) * (1 - suave(C.fim / N.cena.saiCamera));
    const ponto = v.olho.map((x, i) => x + v.dir[i] * 2.6);
    const E = v.olho.map((x, i) => x + (olho[i] - x) * peso), P = ponto.map((x, i) => x + (alvo[i] - x) * peso);
    const d = P.map((x, i) => x - E[i]), k = Math.hypot(...d) || 1;
    return {olho:E, dir:d.map(x => x / k)};
  }
  /* em 1ª pessoa: para onde a cabeça olha, quanto ela tomba e o que as mãos fazem */
  function deDentro(altura){
    const C = CENA, t = ferramentas(); if (!C || !t || C.solto !== null) return null;
    const eu = t.api.jog, g = t.mundo().jog.agarrado, n = C.n; if (!g || g.z !== n) return null;
    const cabeca = n.cabeca || [n.x, 1, n.z], plano = Math.max(.22, Math.hypot(cabeca[0] - eu.x, cabeca[2] - eu.z));
    const bate = trancoDoSoco(C), vira = C.baqueMao === 'd' ? -1 : 1, cai = C.t < .7 ? Math.sin(Math.PI * C.t / .7) : 0;
    /* o ponto da cabeça fica na base do pescoço: o rosto está um pouco acima */
    return {olha:preso(Math.atan2(cabeca[1] + .1 - altura, plano), -.15, .85) + cai * .22 - bate * .1, rola:vira * bate * .34 + cai * .24,
      guarda:guardaAgora(C), baque:bate, vira, queda:cai, empurra:g.puxao || 0};
  }

  /* o empurrão com que você joga ele para longe: de 0 (mãos recolhidas) a 1 (esticadas). null fora dele */
  function chuteFinal(){
    const C = CENA; if (!C || C.solto === null || !C.porMim || C.solto > .46) return null;
    return {k:suave(C.solto / .11), some:suave((C.solto - .32) / .14)};
  }

  /* sem fôlego, ou logo depois de levantar do tombo de cansaço: curvado, as mãos perto dos joelhos, ofegando */
  const PODE_OFEGAR = ['combate', 'recuperando', 'procurando', 'rotina', 'desconfiado', 'voltando', 'curioso', 'avancando', 'investigando', 'abrigado'];
  function ofego(n, rot, b){
    const agora = NPCCena.estado().tempo, cansado = n.ofegaAte > agora || (n.folego ?? 100) < N.ofego.abaixo;
    const quer = cansado && PODE_OFEGAR.includes(n.estado) && b.mexe < .35 && !n.fazendo ? 1 : 0;
    const dt = preso(agora - (n.ofegoEm ?? agora), 0, .1); n.ofegoEm = agora;
    n.ofegoPeso = (n.ofegoPeso || 0) + (quer - (n.ofegoPeso || 0)) * (1 - Math.exp(-5 * dt));
    if (n.ofegoPeso < .02) return rot;
    const ar = Math.sin(agora * 7.2);
    return b.em(rot, {torax:[.5 + ar * .08, 0, 0], cabeca:[-.16 - ar * .05, 0], braco_d:[-.62, 0, -.12], antebraco_d:[-.3], braco_e:[-.62, 0, .12], antebraco_e:[-.3]}, n.ofegoPeso);
  }

  /* ---------------------------------------------------------------- as animações dele */
  /* b = {rot, parado, mexe, em, suave}: a pose do movimento que ele já estava fazendo; os gestos entram por cima dela */
  function pose(n, b){
    const e = n.estado, t = n.tempo;
    if (e === 'desviando'){
      const d = n.desvio; if (!d) return null;
      const u = preso(t / Math.max(.01, n.dura), 0, 1), k = Math.sin(Math.PI * Math.pow(u, .75));
      let o;
      if (d.abaixa) o = {torax:[.74, 0, 0], cabeca:[-.46, 0], coxa_d:[-1.1, 0, -.16], canela_d:[1.75], coxa_e:[-.82, 0, .16], canela_e:[1.6], braco_e:[-1.95, 0, .2], antebraco_e:[-1.55], braco_d:[-.75, 0, -.3], antebraco_d:[-1.2]};
      else {
        const l = d.lado, lider = l > 0 ? 'e' : 'd', apoio = l > 0 ? 'd' : 'e', fora = n_ => n_ === 'e' ? 1 : -1;
        o = {torax:[.34, -.14 * l, -.36 * l], cabeca:[-.18, .1 * l, .22 * l],
          ['coxa_' + lider]:[-.62, 0, .56 * fora(lider)], ['canela_' + lider]:[.85],
          ['coxa_' + apoio]:[-.12, 0, -.34 * fora(apoio)], ['canela_' + apoio]:[.32],
          ['braco_' + lider]:[-.45, 0, .85 * fora(lider)], ['antebraco_' + lider]:[-.75],
          ['braco_' + apoio]:[-.75, 0, .22 * fora(apoio)], ['antebraco_' + apoio]:[-1.15]};
      }
      return {rot:b.em(b.rot, o, k), jeito:'andando', pressa:26};
    }
    if (e === 'mandando_baixar'){
      /* as duas mãos abertas, empurrando o ar para baixo: "abaixa isso" */
      const pressa_ = n.cobranca?.avisou || n.cobranca?.deNovo, v = Math.sin(t * (pressa_ ? 9 : 5.5)) * (pressa_ ? .22 : .15);
      return {rot:b.em(b.rot, {torax:[.06, 0], cabeca:[.04, Math.sin(t * 2.4) * .05], braco_d:[-1.08 + v, 0, -.24], antebraco_d:[-.55 - v * .5], mao_d:[-.9], braco_e:[-1.08 + v, 0, .24], antebraco_e:[-.55 - v * .5], mao_e:[-.9]}, b.suave(t / .3)), jeito:'andando', pressa:14, semArma:true};
    }
    if (e === 'investida'){
      const resta = n.cobranca?.tropeco || 0;
      if (resta > 0){
        /* errou o bote: o tronco vai à frente, os braços giram para não cair e as pernas correm atrás */
        const foi = N.tropeco.dura - resta, k = b.suave(foi / .1) * (1 - b.suave((foi - .62) / .45)), roda = Math.sin(foi * 19), passo = Math.sin(foi * 17);
        return {rot:b.em(b.parado, {torax:[.88, .18 * roda, .1 * roda], cabeca:[-.42, 0], braco_d:[-1.6 + roda * .95, 0, -.75], antebraco_d:[-.45], braco_e:[-1.6 - roda * .95, 0, .75], antebraco_e:[-.45],
          coxa_d:[-.55 - passo * .6, 0, -.08], canela_d:[.75 + passo * .45], coxa_e:[-.55 + passo * .6, 0, .08], canela_e:[.75 - passo * .45]}, k), jeito:'andando', pressa:22, semArma:true};
      }
      return {rot:b.em(b.rot, {torax:[.46, 0], cabeca:[-.34, 0], braco_d:[-1.35, 0, -.3], antebraco_d:[-.4], braco_e:[-1.35, 0, .3], antebraco_e:[-.4]}, b.suave(t / .2)), jeito:'andando', pressa:20, semArma:true};
    }
    if (e === 'surrando'){
      /* de joelhos por cima: uma mão segura a gola, a outra arma o soco e desce */
      const R = n.surra || {}, golpe = N.surra.golpe, s = R.soco ?? null, mao = R.mao === 'e' ? 'e' : 'd', outra = mao === 'e' ? 'd' : 'e', sinal = mao === 'e' ? 1 : -1;
      const arma = s === null ? 0 : s < golpe * .72 ? b.suave(s / (golpe * .72)) : 1 - b.suave((s - golpe * .72) / (golpe * .28));
      const bate = s === null || s < golpe * .72 ? 0 : s < golpe ? b.suave((s - golpe * .72) / (golpe * .28)) : 1 - b.suave((s - golpe) / .26);
      const mistura = (descanso, alto, baixo) => descanso.map((v, i) => v + (alto[i] - v) * arma + (baixo[i] - v) * bate);
      /* visto pelos seus olhos, o punho desce na direção do rosto (mais alto e esticado) */
      const dentro = ferramentas() && !ferramentas().terceira();
      const o = {torax:mistura([.5, 0, 0], [.22, .34 * sinal, 0], [dentro ? .7 : .82, -.28 * sinal, 0]), cabeca:[.28 - bate * .1, 0],
        coxa_d:[-1.08, 0, -.44], canela_d:[2.08], coxa_e:[-1.08, 0, .44], canela_e:[2.08],
        ['braco_' + mao]:mistura([-1.15, 0, .28 * sinal], [-2.4, 0, .5 * sinal], dentro ? [-1.62, 0, -.22 * sinal] : [-.72, 0, -.06 * sinal]), ['antebraco_' + mao]:mistura([-1.55], [-2.05], dentro ? [-.08] : [-.2]),
        ['braco_' + outra]:[-.98, 0, .12 * sinal], ['antebraco_' + outra]:[-.42]};
      /* o salto: mergulha com os braços abertos para te agarrar, e já cai de joelhos por cima */
      const salto = N.cena.salto, voa = b.suave(t / .12), assenta = b.suave((t - salto + .14) / .24);
      const mergulho = b.em(b.parado, {torax:[1.0, 0, 0], cabeca:[-.6, 0], braco_d:[-2.05, 0, -.42], antebraco_d:[-.35], braco_e:[-2.05, 0, .42], antebraco_e:[-.35],
        coxa_d:[.42, 0, -.22], canela_d:[1.05], coxa_e:[-.52, 0, .22], canela_e:[1.25]}, voa);
      return {rot:b.em(mergulho, o, assenta), jeito:'andando', pressa:30, apoio:t > salto - .05 ? 'joelho' : undefined, semArma:true};
    }
    if (e === 'saindo'){
      let rot;
      if (n.saida?.empurrado){
        /* jogado para trás: os braços abrem no ar, depois dois passos para não cair */
        const voa = b.suave(t / .1) * (1 - b.suave((t - .34) / .24)), tonto = b.suave((t - .3) / .15) * (1 - b.suave((t - .8) / .35)), passo = Math.sin((t - .3) * 12);
        rot = b.em(b.rot, {torax:[-.62, .2, .08], cabeca:[-.42, 0], braco_d:[-1.5, 0, -1.15], antebraco_d:[-.5], braco_e:[-1.75, 0, 1.15], antebraco_e:[-.4], coxa_d:[-.95, 0, -.14], canela_d:[1.1], coxa_e:[-.2, 0, .14], canela_e:[.45]}, voa);
        rot = b.em(rot, {torax:[-.2 + passo * .12, passo * .2, passo * .12], cabeca:[-.1, 0], braco_d:[-.55 + passo * .35, 0, -.6], antebraco_d:[-.75], braco_e:[-.55 - passo * .35, 0, .6], antebraco_e:[-.75],
          coxa_d:[.35 * passo - .15, 0, -.1], canela_d:[.55 + Math.max(0, -passo) * .45], coxa_e:[-.35 * passo - .15, 0, .1], canela_e:[.55 + Math.max(0, passo) * .45]}, tonto);
      } else {
        rot = b.em(b.rot, {torax:[.62, 0], cabeca:[-.25, 0], coxa_d:[-1.15, 0, -.2], canela_d:[1.85], coxa_e:[-.6, 0, .15], canela_e:[1.5], braco_d:[-.6, 0, -.2], antebraco_d:[-.8], braco_e:[-.7, 0, .2], antebraco_e:[-.7]}, 1 - b.suave(t / .8));
      }
      /* da segunda vez, ele espera você levantar de punhos erguidos */
      if (n.saida?.deNovo){
        const pronto = b.suave((t - .85) / .3), ginga = Math.sin(t * 8);
        rot = b.em(rot, {torax:[.2 + ginga * .04, -.26, 0], cabeca:[-.08, .22], braco_d:[-1.05, 0, -.22], antebraco_d:[-1.95], braco_e:[-1.32 + ginga * .06, 0, .2], antebraco_e:[-1.78],
          coxa_e:[-.38, 0, .08], canela_e:[.42 + ginga * .06], coxa_d:[.24, 0, -.08], canela_d:[.3 + ginga * .06]}, pronto);
      }
      return {rot, jeito:'andando', pressa:20, semArma:true};
    }
    if (e === 'bronca'){
      /* o dedo na sua cara */
      return {rot:b.em(b.rot, {torax:[.14, -.14], cabeca:[.1, Math.sin(t * 7) * .06], braco_d:[-1.38, 0, .06], antebraco_d:[-.18 - Math.abs(Math.sin(t * 6)) * .26], braco_e:[-.12, 0, .22], antebraco_e:[-.55]}, b.suave(t / .3)), jeito:'andando', pressa:15, semArma:true};
    }
    return null;
  }

  if (typeof NPCCena === 'object' && NPCCena) NPCCena.gancho.extras.push({passo:ler, zerar(){ leitura = {apontando:false, sob:new Set(), O:null, D:null}; CENA = null; }});
  return {N, ESTADOS, reagir, pensar, pose, ofego, ler, leitura:() => leitura, cena:() => CENA, poseDoJogador, cameraDeFora, deDentro, chuteFinal};
})();
