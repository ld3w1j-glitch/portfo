/* A GUERRA POR TERRITÓRIO (mapa do bairro). Regras pedidas pelo usuário:
   - as facções brigam o tempo todo; conquistar território é o motor do jogo, junto da história;
   - quanto mais território uma facção domina, mais forte é o chefe dela, inclusive na proteção que veste.
   Cada facção começa com dois pontos de bandeira. Longe de você, os confrontos se resolvem sozinhos (e viram notícia);
   perto, os dois lados aparecem de verdade e você pode ajudar, assistir ou aproveitar para tomar a bandeira.
   Fora do bairro não há território, mas o botão de teste ainda escolhe o nível do chefe.
   Cada modo (sobrevivência e criativo) guarda a própria guerra. Números provisórios. Carregado depois de fortes.js. */
const Guerra = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof Protecao !== 'object' || typeof Cena !== 'object' || !Cena.ativa) return null;
  const $ = id => document.getElementById(id);
  const el = (tag, classe, texto) => { const x = document.createElement(tag); if (classe) x.className = classe; if (texto !== undefined) x.textContent = texto; return x; };
  const ativa = typeof MapaBairro === 'object' && MapaBairro.ativo && Cena.nomeDoMapa === 'bairro';
  const FACS = NPCs.EM_GUERRA;
  const N = {
    perto:48, longe:70, naCara:8,                       /* a que distância um ponto ganha gente de verdade, e quando ela sai */
    primeira:12, nova:26, maximo:3,                     /* confrontos: o primeiro, o intervalo e quantos ao mesmo tempo */
    brigaPerto:30,                                      /* com um ponto montado perto de você e sem briga há tanto tempo, alguém ataca */
    longeDura:[35, 70], desiste:150,                    /* quanto leva um confronto longe de você, e quando o atacante de perto desiste */
    raio:6.5, tomar:9, hastear:3.5, alcance:2.4,        /* tomar o ponto: o atacante precisa ficar lá; você hasteia no mastro */
    guardas:2, atacantes:3, teto:14, descanso:150, semChefe:180,
    nivel:n => n >= 6 ? 4 : n >= 4 ? 3 : n >= 2 ? 2 : 1,
  };
  const NOMES = ['Campinho', 'Posto Velho', 'Mercadinho', 'Caixa-d’Água', 'Oficina', 'Pracinha', 'Quadra', 'Galpão Azul', 'Mirante', 'Feira', 'Garagem', 'Ponte Seca'];
  const f = () => NPCCena.ferramentas();
  const S = () => NPCCena.estado();
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const nomeDe = fac => fac === 'eu' ? 'Você' : NPCs.nomeDaFaccao(fac);
  const corDe = fac => fac === 'eu' ? '#4C7DFF' : FACCOES[fac]?.cores[2] || '#D9C27A';
  const fundoDe = fac => fac === 'eu' ? '#1B2F6B' : FACCOES[fac]?.cores[0] || '#333333';
  const comunidade = () => S().dono?.fac || null;
  /* concordância: algumas facções têm nome no plural */
  const verbo = (fac, um, varios) => ['tropeiros', 'asfalto', 'viralatas'].includes(fac) ? varios : um;
  const DE = {mandu:'da Guarda do Mandu', tropeiros:'dos Tropeiros', asfalto:'dos Donos do Asfalto', serra:'da Irmandade da Serra', safra:'da Safra Negra', viralatas:'dos Vira-Latas do Jardim'};
  const meuLado = () => comunidade() || 'eu';
  const meu = dono => dono === 'eu' || !!dono && dono === comunidade();

  /* ---------------------------------------------------------------- os pontos: dois em cada fatia do bairro */
  /* o acampamento cresce em volta do ponto (camas a 2,7 m): nada de casa nesse miolo */
  const semCasaEmVolta = (x, z) => !Cena.casaEm?.(x, z) && [2.2, 3.8].every(r => [0, 1, 2, 3, 4, 5, 6, 7].every(k => !Cena.casaEm?.(x + Math.sin(k * .7854) * r, z + Math.cos(k * .7854) * r)));
  function livreEmVolta(x, z){ return semCasaEmVolta(x, z) && [[0, 0], [1.8, 0], [-1.8, 0], [0, 1.8], [0, -1.8]].filter(([a, b]) => NPCCena.livre(x + a, z + b)).length >= 4 && NPCCena.livre(x, z); }
  const noForte = (x, z) => typeof FortesPlanta === 'object' && FortesPlanta.ativa && FortesPlanta.dentro(x, z, 5) || typeof TorretasPlanta === 'object' && TorretasPlanta.ativa && TorretasPlanta.dentro(x, z, 6);
  function montarZonas(){
    const zonas = [], saida = Cena.saida();
    MapaBairro.DONOS.forEach((fac, k) => {
      for (const [i, raio, torce] of [[0, .42, -.16], [1, .76, .16]]){
        const a = (k + .5) / 6 * Math.PI * 2 - Math.PI + torce, alvo = {x:Math.sin(a) * raio * MapaBairro.MEIO, z:Math.cos(a) * raio * MapaBairro.MEIO};
        const serve = q => livreEmVolta(q.x, q.z) && !noForte(q.x, q.z) && dist(q, saida) > 28 && zonas.every(o => dist(o, q) > 15) && Math.abs(q.x) < Cena.MEIO - 4 && Math.abs(q.z) < Cena.MEIO - 4;
        let q = MapaBairro.pontosDeRua.filter(p => Cena.territorioEm(p.x, p.z) === fac && serve(p)).sort((p, o) => dist(p, alvo) - dist(o, alvo))[0];
        if (!q || dist(q, alvo) > 22) for (let r = 0; r < 52 && !(q && dist(q, alvo) <= r); r += 1.5){
          for (let b = 0; b < 6.28; b += r ? 1.5 / r : 7){ const p = {x:alvo.x + Math.sin(b) * r, z:alvo.z + Math.cos(b) * r}; if (serve(p)){ q = p; break; } }
        }
        if (!q) continue;
        zonas.push({id:fac + ':' + i, de:fac, quartel:i === 1, x:q.x, z:q.z, nome:NOMES[(k * 2 + i) % NOMES.length]});
      }
    });
    return zonas;
  }
  const zonas = ativa ? montarZonas() : [];
  const zona = id => zonas.find(z => z.id === id);

  /* ---------------------------------------------------------------- o que fica guardado */
  const CHAVE = typeof Modo === 'object' ? Modo.chave('wo-guerra') : 'wo-guerra';
  const vazio = () => ({donos:Object.fromEntries(zonas.map(z => [z.id, z.de])), semChefe:{}, noticias:[], teste:1});
  let E = vazio();
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE));
    if (g){
      for (const z of zonas) if (g.donos?.[z.id] === 'eu' || FACS.includes(g.donos?.[z.id])) E.donos[z.id] = g.donos[z.id];
      for (const k of FACS) if (g.semChefe?.[k] > 0) E.semChefe[k] = Math.min(N.semChefe, g.semChefe[k]);
    }
  } catch (e){}
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify({donos:E.donos, semChefe:E.semChefe})); } catch (e){} };

  const contagem = fac => zonas.filter(z => E.donos[z.id] === fac || fac === comunidade() && E.donos[z.id] === 'eu').length;
  /* 1 a 4. Quem perdeu o chefe de área há pouco fica um nível abaixo. Fora do bairro vale o do botão de teste */
  const nivelDe = fac => !ativa ? E.teste : Math.max(1, N.nivel(contagem(fac)) - (E.semChefe[fac] > 0 ? 1 : 0));
  /* onde está o chefe de área: no quartel dela; sem o quartel, no ponto que sobrou */
  const quartelDe = fac => zonas.filter(z => E.donos[z.id] === fac).sort((a, b) => (b.de === fac) * 2 + b.quartel - ((a.de === fac) * 2 + a.quartel))[0] || null;

  /* ---------------------------------------------------------------- o chefe conforme o domínio */
  function fortalecerChefes(){
    for (const n of S().lista){
      if (n.forcaAplicada || n.civil || !NPCs.vivo(n) || !FACS.includes(n.fac) || !(n.papel === 'chefe' || n.elite)) continue;
      const tipo = n.chefao ? 'chefao' : n.papel === 'chefe' ? 'chefe' : 'elite';
      let nivel = nivelDe(n.fac); if (n.chefao) nivel = Math.max(2, nivel);
      const veste = tipo === 'elite' ? nivel - 1 : nivel;
      NPCs.fortalecer(n, nivel, tipo, veste >= 2 ? Protecao.PROTEGE[veste] : null);
      n.reforco = veste >= 2 ? veste : 0;
    }
  }

  /* ---------------------------------------------------------------- notícias */
  let noticia = null;
  function contar(texto, perto){
    E.noticias.unshift(texto); E.noticias.length = Math.min(8, E.noticias.length);
    noticia = {texto, t:9};
    if (perto) f().api.aviso(texto, 3.2);
  }

  /* ---------------------------------------------------------------- tomar um ponto */
  let disputas = [], relogio = N.primeira, montada = null, limpas = {}, hasteando = null, semBriga = 0;
  const disputaEm = id => disputas.find(d => d.zona === id);
  function conquistar(z, novo){
    const velho = E.donos[z.id]; if (velho === novo) return;
    const antes = Object.fromEntries(FACS.map(k => [k, nivelDe(k)]));
    E.donos[z.id] = novo;
    disputas = disputas.filter(d => d.zona !== z.id);
    for (const n of S().lista) if (n.zona === z.id){ n.invasor = false; if (n.fac !== novo) n.guardaDaZona = false; }
    const perto = dist(z, f().api.jog) < N.perto;
    contar('🚩 ' + (novo === 'eu' ? 'Você tomou' : nomeDe(novo) + verbo(novo, ' tomou', ' tomaram')) + ' ' + z.nome + (velho === 'eu' ? ' (era seu)' : ' (era: ' + nomeDe(velho) + ')'), perto || meu(velho) || meu(novo));
    if (meu(novo) && velho !== 'eu'){
      NPCs.virarHostil(S(), velho, 'territorio');
      if (typeof Progressao === 'object' && Progressao) Progressao.ganhar('territorio');
    }
    if (FACS.includes(velho) && !contagem(velho)) contar('💥 ' + nomeDe(velho) + verbo(velho, ' não tem', ' não têm') + ' mais nenhum ponto no bairro', true);
    for (const k of FACS){
      const agora = nivelDe(k); if (agora === antes[k]) continue;
      contar((agora > antes[k] ? '⬆ O chefe ' : '⬇ O chefe ') + DE[k] + (agora > antes[k] ? ' ficou mais forte' : ' enfraqueceu') + ' (nível ' + agora + ': ' + Protecao.DESCRICAO[agora] + ')', false);
    }
    if (zonas.every(o => meu(E.donos[o.id]))) contar('🏆 O bairro inteiro é seu!', true);
    salvar(); atualizarJanela();
  }

  /* ---------------------------------------------------------------- escolher quem ataca o quê */
  function candidatos(){
    const lista = [];
    for (const fac of FACS){
      if (fac === comunidade()) continue;                                       /* a sua comunidade só conquista com você */
      const base = zonas.filter(z => E.donos[z.id] === fac);
      const de = base.length ? base : zonas.filter(z => z.de === fac);          /* quem perdeu tudo volta a atacar a partir de onde veio */
      const perto = zonas.filter(z => E.donos[z.id] !== fac && !disputaEm(z.id)).sort((a, b) => Math.min(...de.map(o => dist(o, a))) - Math.min(...de.map(o => dist(o, b)))).slice(0, 3);
      /* quem tem pouco ataca mais: a guerra não acaba sozinha para um lado */
      for (const z of perto){
        const donoTem = FACS.includes(E.donos[z.id]) ? contagem(E.donos[z.id]) : 0;
        lista.push({zona:z.id, atacante:fac, peso:(1 / (1 + base.length) + .15) * (donoTem >= 4 ? 1 + (donoTem - 3) * .6 : 1)});
      }
    }
    return lista;
  }
  function sortear(lista){
    let a = Math.random() * lista.reduce((s, c) => s + c.peso, 0);
    for (const c of lista) if ((a -= c.peso) <= 0) return c;
    return lista[lista.length - 1] || null;
  }
  function iniciar(zonaId, atacante){
    if (disputaEm(zonaId)) return null;
    const z = zona(zonaId), dono = E.donos[zonaId];
    if (!z || dono === atacante) return null;
    const d = {zona:zonaId, atacante, t:0, tomando:0, chegou:false, dura:N.longeDura[0] + Math.random() * (N.longeDura[1] - N.longeDura[0])};
    disputas.push(d);
    contar('⚔ ' + nomeDe(atacante) + verbo(atacante, ' ataca ', ' atacam ') + z.nome + (meu(dono) ? ', que é SEU' : ' (' + nomeDe(dono) + ')'), meu(dono) || dist(z, f().api.jog) < N.perto);
    return d;
  }
  /* longe de você: a sorte decide, com vantagem para quem tem mais pontos e um pouco para quem defende */
  function resolverLonge(d){
    const z = zona(d.zona), dono = E.donos[d.zona];
    const forca = n => 1 + .12 * Math.min(n, 4) - .09 * Math.max(0, n - 4);      /* grande demais se espalha e enfraquece */
    const ataque = forca(contagem(d.atacante)), defesa = dono === 'eu' ? 1.25 : forca(contagem(dono)) + .12 + (contagem(dono) === 1 ? .45 : 0);
    if (Math.random() < ataque / (ataque + defesa)) conquistar(z, d.atacante);
    else { disputas = disputas.filter(o => o !== d); contar('🛡 ' + nomeDe(dono) + (dono === 'eu' ? ' segurou ' : verbo(dono, ' segurou ', ' seguraram ')) + z.nome + ' contra ' + nomeDe(d.atacante), false); }
  }

  /* ---------------------------------------------------------------- a gente de verdade */
  const daZona = id => S().lista.filter(n => n.zona === id);
  function tirarDaLista(lista){ const fora = new Set(lista); if (fora.size) S().lista = S().lista.filter(n => !fora.has(n)); }
  /* abre vaga tirando quem está longe e não é de forte, evento, reforço nem do ponto atual */
  function vagas(quantos){
    const jog = f().api.jog, vivos = S().lista.filter(NPCs.vivo);
    const sobra = vivos.length + quantos - N.teto;
    if (sobra > 0) tirarDaLista(vivos.filter(n => !n.forte && !n.apurado && !n.evento && !n.daComunidade && n.zona !== montada && dist(n, jog) > 36).sort((a, b) => dist(b, jog) - dist(a, jog)).slice(0, sobra));
    return Math.max(0, N.teto - S().lista.filter(NPCs.vivo).length);
  }
  function lugarPerto(x, z, raio = 3){
    for (let k = 0; k < 40; k++){
      const a = Math.random() * 6.28, r = Math.random() * raio, q = {x:x + Math.sin(a) * r, z:z + Math.cos(a) * r};
      if (NPCCena.livre(q.x, q.z) && !S().lista.some(n => NPCs.vivo(n) && dist(n, q) < .9)) return q;
    }
    return NPCCena.livre(x, z) ? {x, z} : null;
  }
  function por(z, fac, papel, q, mais){
    const n = NPCs.novo(S(), {fac, papel, x:q.x, z:q.z, rumo:Math.random() * 6.28, armas:mais.armas || 'perto', radio:'chefe', grupo:mais.grupo});
    Object.assign(n, {zona:z.id}, mais.extra);
    n.posto = {x:q.x, z:q.z, rumo:n.rumo}; n.quer = {x:q.x, z:q.z};
    return n;
  }
  function guarnecer(z){
    const dono = E.donos[z.id];
    if (dono === 'eu' || dono === comunidade() || (limpas[z.id] || 0) > 0) return;
    const chefeAqui = quartelDe(dono)?.id === z.id && !(E.semChefe[dono] > 0), nivel = nivelDe(dono);
    const quem = [...Array(N.guardas)].map((_, i) => ({papel:i ? 'olheiro' : 'frente'}));
    if (chefeAqui){ quem.unshift({papel:'chefe', armas:'padrao', extra:{chefeDeArea:true, titulo:'chefe de área'}}); if (nivel >= 3) quem.push({papel:'frente', extra:{elite:true, titulo:'escolta do chefe'}}); }
    const cabem = vagas(quem.length), grupo = ++S().grupo;
    for (const q of quem.slice(0, cabem)){
      const p = lugarPerto(z.x, z.z, 4.5); if (!p) continue;
      por(z, dono, q.papel, p, {armas:q.armas, grupo, extra:{guardaDaZona:true, ...q.extra}});
    }
  }
  /* por onde os atacantes entram: a uma boa corrida da bandeira, longe de você e de preferência escondidos */
  function entradaDe(z){
    const jog = f().api.jog; let melhor = null, nota = -1e9;
    for (const r of [24, 20, 17, 14]) for (let a = 0; a < 6.28; a += .35){
      const q = {x:z.x + Math.sin(a) * r, z:z.z + Math.cos(a) * r}; if (!NPCCena.livre(q.x, q.z)) continue;
      const d = dist(q, jog), v = Math.min(d, 30) + (NPCCena.ateOnde(jog, 1.6, q, 1.2) < 1 ? 14 : 0) + r * .3 - (d < 13 ? 60 : 0);
      if (v > nota){ nota = v; melhor = q; }
    }
    return melhor;
  }
  function atacar(d){
    const z = zona(d.zona), q = entradaDe(z); if (!q) return;
    const chefe = nivelDe(d.atacante) >= 3, quantos = Math.min(N.atacantes + (chefe ? 1 : 0), vagas(N.atacantes + (chefe ? 1 : 0)));
    if (quantos < 2) return;
    const grupo = ++S().grupo, contraMim = meu(E.donos[d.zona]);
    for (let i = 0; i < quantos; i++){
      const p = lugarPerto(q.x, q.z, 3.5); if (!p) continue;
      const n = por(z, d.atacante, i === 0 ? 'chefe' : i === 1 ? 'frente' : 'olheiro', p, {grupo, extra:{atacante:true, invasor:contraMim, titulo:i === 0 ? 'chefe do ataque' : undefined}});
      const a = i * 1.9, perto = lugarPerto(z.x + Math.sin(a) * 2.2, z.z + Math.cos(a) * 2.2, 1.5) || {x:z.x, z:z.z};
      n.posto = {x:perto.x, z:perto.z, rumo:Math.atan2(z.x - p.x, z.z - p.z)}; n.rumo = n.posto.rumo;
      n.ultimo = {x:perto.x, z:perto.z, t:S().tempo}; n.vaga = null; n.estado = 'avancando'; n.tempo = 0; n.suspeita = 70;
      if (contraMim) n.relacao = 'hostil';
    }
    d.chegou = true;
    if (dist(z, f().api.jog) < N.perto) f().api.aviso('⚔ ' + nomeDe(d.atacante) + ' está chegando em ' + z.nome, 3);
  }
  function desmontar(){
    if (!montada) return;
    const d = disputaEm(montada);
    if (d){ d.chegou = false; d.t = Math.min(d.t, d.dura * .5); }
    tirarDaLista(daZona(montada).filter(n => NPCs.vivo(n)));
    montada = null;
  }
  /* qual ponto tem gente de verdade: um só, o mais perto de você */
  function escolherMontada(){
    const jog = f().api.jog;
    if (montada){
      const z = zona(montada), ocupado = daZona(montada).some(n => NPCs.vivo(n) && NPCs.emAlerta(n) && dist(n, jog) < 30);
      const outra = zonas.filter(o => o.id !== montada && dist(o, jog) < N.perto - 14).sort((a, b) => dist(a, jog) - dist(b, jog))[0];
      if (dist(z, jog) > N.longe || outra && !ocupado && dist(outra, jog) + 14 < dist(z, jog)) desmontar();
      return;
    }
    if ($('npcPatrulhas')?.checked === false) return;
    const perto = zonas.filter(z => { const d = dist(z, jog); return d < N.perto && d > N.naCara; }).sort((a, b) => !!disputaEm(b.id) - !!disputaEm(a.id) || dist(a, jog) - dist(b, jog))[0];
    if (perto){ montada = perto.id; semBriga = N.brigaPerto * .6; guarnecer(perto); }
  }
  function passoDaMontada(dt){
    if (!montada) return;
    const z = zona(montada), gente = daZona(montada), vivos = gente.filter(NPCs.vivo);
    /* o chefe de área que cai deixa a facção enfraquecida por um tempo */
    for (const n of gente) if (n.chefeDeArea && !NPCs.vivo(n) && !n.contado){
      n.contado = true; E.semChefe[n.fac] = N.semChefe; salvar();
      contar('☠ O chefe de área de ' + nomeDe(n.fac) + ' caiu: a facção fica um nível abaixo por ' + Math.round(N.semChefe / 60) + ' minutos', true);
    }
    const guardas = vivos.filter(n => n.guardaDaZona && n.fac === E.donos[z.id]);
    if (gente.some(n => n.guardaDaZona) && !guardas.length) limpas[z.id] = N.descanso;
    const d = disputaEm(z.id);
    if (!d){
      if ((semBriga += dt) > N.brigaPerto && disputas.length <= N.maximo){
        const c = sortear(candidatos().filter(c => c.zona === z.id)) || sortear(FACS.filter(k => k !== E.donos[z.id] && k !== comunidade()).map(k => ({zona:z.id, atacante:k, peso:1})));
        if (c) iniciar(c.zona, c.atacante);
        semBriga = 0;
      }
      return;
    }
    semBriga = 0;
    if (!d.chegou){ atacar(d); return; }
    const atacantes = vivos.filter(n => n.atacante && n.fac === d.atacante);
    if (!atacantes.length){
      disputas = disputas.filter(o => o !== d);
      contar('🛡 O ataque de ' + nomeDe(d.atacante) + ' a ' + z.nome + ' foi derrotado', true);
      for (const n of vivos) if (n.fac === E.donos[z.id]) n.invasor = false;
      return;
    }
    const noPonto = atacantes.filter(n => dist(n, z) < N.raio);
    const segurando = vivos.some(n => n.fac === E.donos[z.id] && dist(n, z) < 14) || meu(E.donos[z.id]) && !f().mundo().jog.morto && dist(f().api.jog, z) < N.raio;
    if (noPonto.length && !segurando){
      d.tomando += dt;
      if (d.tomando >= N.tomar){
        conquistar(z, d.atacante);
        for (const n of atacantes){ n.atacante = false; n.guardaDaZona = true; }
      }
    } else d.tomando = Math.max(0, d.tomando - dt * .5);
    if (disputaEm(z.id) && d.t > N.desiste) resolverLonge(d);
  }
  /* corpos da guerra que ficaram longe saem de cena, para a lista não crescer sem parar */
  function limparCorpos(){
    const jog = f().api.jog, corpos = S().lista.filter(n => !NPCs.vivo(n) && !n.forte && !n.evento);
    const velhos = corpos.filter(n => n.zona && n.tempo > 45 && dist(n, jog) > 28);
    if (S().lista.length - velhos.length > 24) velhos.push(...corpos.filter(n => !velhos.includes(n) && dist(n, jog) > 14).sort((a, b) => b.tempo - a.tempo).slice(0, S().lista.length - velhos.length - 24));
    tirarDaLista(velhos);
  }

  /* ---------------------------------------------------------------- a sua bandeira */
  function motivoParaNaoHastear(z){
    if (S().lista.some(n => NPCs.vivo(n) && !n.civil && !meu(n.fac) && dist(n, z) < 14 && (n.fac === E.donos[z.id] || n.atacante && n.zona === z.id))) return 'derrube quem está disputando a bandeira';
    if (f().mundo().zumbis.some(o => Combate.vivo(o) && dist(o, z) < 4)) return 'há zumbi em cima do mastro';
    return null;
  }
  function oferta(corpo){
    if (!ativa) return null;
    const z = zonas.find(z => dist(corpo, z) < N.alcance);
    if (!z || meu(E.donos[z.id])) return null;
    const motivo = motivoParaNaoHastear(z);
    if (motivo) return {tipo:'extra', pode:false, texto:z.nome + ' (' + nomeDe(E.donos[z.id]) + '): ' + motivo, faz:() => f().api.aviso(motivo, 2)};
    if (hasteando) return {tipo:'extra', pode:true, texto:'Hasteando a bandeira…', faz:() => {}};
    return {tipo:'extra', pode:true, texto:'E: tomar ' + z.nome + ' (' + nomeDe(E.donos[z.id]) + ')', faz:() => { hasteando = {zona:z.id, t:0}; f().api.aviso('Hasteando a sua bandeira… fique perto do mastro', N.hastear); }};
  }
  const temAcao = () => { const jog = f().api.jog; return ativa && zonas.some(z => !meu(E.donos[z.id]) && dist(jog, z) < N.alcance); };
  function passoDaBandeira(dt){
    if (!hasteando) return;
    const z = zona(hasteando.zona), motivo = dist(f().api.jog, z) > N.alcance + .8 ? 'você largou a corda' : f().mundo().jog.morto ? 'você caiu' : motivoParaNaoHastear(z);
    if (motivo){ hasteando = null; f().api.aviso('A bandeira não subiu: ' + motivo, 2.2); return; }
    if ((hasteando.t += dt) >= N.hastear){ hasteando = null; conquistar(z, meuLado()); }
  }

  /* ---------------------------------------------------------------- a cada quadro */
  let tempoDaTela = 0, relogioDoDesenho = 0;
  const naSala = () => typeof Multijogador === 'object' && Multijogador.estado().eu !== null;
  function passo(dt){
    relogioDoDesenho += dt;
    if (naSala()) return;
    fortalecerChefes();
    if (!ativa) return;
    for (const k of FACS) if (E.semChefe[k] > 0 && (E.semChefe[k] -= dt) <= 0){ delete E.semChefe[k]; contar('👑 ' + nomeDe(k) + ' tem um novo chefe de área', false); salvar(); }
    for (const id in limpas) if (limpas[id] > 0) limpas[id] -= dt;
    escolherMontada();
    if ((relogio -= dt) <= 0){
      if (disputas.length < N.maximo){
        const todos = candidatos(), jog = f().api.jog;
        /* na maior parte das vezes, a briga estoura onde você pode ver */
        const perto = todos.filter(c => dist(zona(c.zona), jog) < N.longe);
        const c = sortear(perto.length && Math.random() < .55 ? perto : todos);
        if (c) iniciar(c.zona, c.atacante);
      }
      relogio = disputas.length ? N.nova : N.primeira;
    }
    for (const d of [...disputas]){
      d.t += dt;
      if (d.zona !== montada && d.t >= d.dura) resolverLonge(d);
    }
    passoDaMontada(dt); passoDaBandeira(dt); limparCorpos();
    if (noticia && (noticia.t -= dt) <= 0) noticia = null;
    if ((tempoDaTela -= dt) <= 0){ tempoDaTela = .3; atualizarQuadro(); if (aberta) desenharMapa(); }
  }
  function zerarPartida(){ disputas = []; relogio = N.primeira; montada = null; limpas = {}; hasteando = null; semBriga = 0; noticia = null; if (aberta) abrir(false); }
  function zerarGuerra(){
    desmontar(); zerarPartida(); E = {...vazio(), teste:E.teste}; salvar(); atualizarJanela(); atualizarQuadro();
    f().api.aviso('A guerra recomeçou: cada facção voltou aos seus dois pontos', 2.8);
  }

  /* ---------------------------------------------------------------- os mastros no mundo */
  function desenhar(){
    if (!ativa) return;
    const api = f().api, jog = api.jog, t = relogioDoDesenho;
    for (const z of zonas){
      if (dist(z, jog) > 90) continue;
      const dono = E.donos[z.id], d = disputaEm(z.id), alto = hasteando?.zona === z.id ? .35 + .65 * hasteando.t / N.hastear : 1;
      /* ponto de facção não tem bandeira: tem o acampamento dela (acampamento.js). O mastro só aparece quando você hasteia a sua */
      const semMastro = typeof Acampamento === 'object' && !!Acampamento?.esconde(z.id) && hasteando?.zona !== z.id;
      if (!semMastro){
      api.cubo([z.x, .12, z.z], null, [.55, .24, .55], '#6E6A63', 0);
      api.cubo([z.x, 2.35, z.z], null, [.1, 4.22, .1], '#9AA0A8', 0);
      api.cubo([z.x, 4.53, z.z], null, [.18, .14, .18], '#F2C230', 1);
      /* o pano em três tiras que balançam */
      const y = 1.4 + 2.75 * alto, cor = hasteando?.zona === z.id ? '#4C7DFF' : corDe(dono), fundo = hasteando?.zona === z.id ? '#1B2F6B' : fundoDe(dono);
      for (let k = 0; k < 3; k++){
        const x = z.x + .22 + k * .3, balanco = Math.sin(t * 5 - k * 1.1) * .05 * (k + 1);
        api.cubo([x, y + .2, z.z + balanco], null, [.3, .22, .05], fundo, 0);
        api.cubo([x, y, z.z + balanco], null, [.3, .17, .054], cor, 0);
        api.cubo([x, y - .2, z.z + balanco], null, [.3, .22, .05], fundo, 0);
      }
      }
      if (!d && hasteando?.zona !== z.id) continue;
      const alerta = hasteando?.zona === z.id ? '#35E06C' : Math.sin(t * 6) > 0 ? '#FF4A36' : '#FFD23A';
      for (let i = 0; i < 28; i += 2){
        const p = k => { const a = k / 28 * 6.2832; return [z.x + Math.sin(a) * N.raio, .06, z.z + Math.cos(a) * N.raio]; };
        api.risco(p(i), p(i + 1), .07, alerta, 1);
      }
      const andou = hasteando?.zona === z.id ? hasteando.t / N.hastear : d.tomando / N.tomar;
      if (andou > 0) api.cubo([z.x, 4.9, z.z], null, [1.4 * Math.min(1, andou), .12, .12], hasteando?.zona === z.id ? '#35E06C' : corDe(d.atacante), 1);
    }
  }

  /* ---------------------------------------------------------------- a tela: o quadro e o mapa */
  let quadro = null, janela = null, tela_ = null, aberta = false, textoDoQuadro = '';
  const seta = alvo => {
    const jog = f().api.jog, lado = Math.atan2(Math.sin(Math.atan2(alvo.x - jog.x, alvo.z - jog.z) - jog.rumo), Math.cos(Math.atan2(alvo.x - jog.x, alvo.z - jog.z) - jog.rumo));
    return Math.abs(lado) < .4 ? '▲' : Math.abs(lado) > 2.6 ? '▼' : lado > 0 ? '◀' : '▶';
  };
  function atualizarQuadro(){
    if (!quadro || !ativa) return;
    const jog = f().api.jog;
    const brigas = disputas.map(d => zona(d.zona)).sort((a, b) => dist(a, jog) - dist(b, jog));
    const z = brigas[0], d = z && disputaEm(z.id);
    const meus = zonas.filter(o => meu(E.donos[o.id])).length;
    const linhas = [
      '🗺 Território (J) · seus: ' + meus + ' de ' + zonas.length,
      z ? '⚔ ' + z.nome + ' · ' + nomeDe(d.atacante) + ' x ' + nomeDe(E.donos[z.id]) + ' · ' + seta(z) + ' ' + Math.round(dist(z, jog)) + ' m' + (brigas.length > 1 ? '  (+' + (brigas.length - 1) + ')' : '') : 'Sem confronto agora',
      noticia?.texto || '',
    ];
    const texto = linhas.join('|') + zonas.map(o => E.donos[o.id]).join();
    if (texto === textoDoQuadro) return; textoDoQuadro = texto;
    const barra = el('i');
    for (const o of [...zonas].sort((a, b) => String(E.donos[a.id]).localeCompare(E.donos[b.id]))){ const s = el('span'); s.style.background = corDe(E.donos[o.id]); s.title = nomeDe(E.donos[o.id]); barra.append(s); }
    quadro.hidden = false;
    quadro.replaceChildren(el('b', '', linhas[0]), barra, el('span', '', linhas[1]), ...(linhas[2] ? [el('small', '', linhas[2])] : []));
  }
  function desenharMapa(){
    const c = tela_; if (!c) return;
    const g = c.getContext('2d'), L = c.width, k = (L - 24) / (2 * MapaBairro.MEIO), P = (x, z) => [L / 2 + x * k, L / 2 - z * k];
    g.fillStyle = '#23262B'; g.fillRect(0, 0, L, L);
    g.fillStyle = '#4A4E55'; for (const q of MapaBairro.pontosDeRua){ const [x, y] = P(q.x, q.z); g.fillRect(x - 1, y - 1, 2.5, 2.5); }
    for (const z of zonas){
      const [x, y] = P(z.x, z.z), d = disputaEm(z.id);
      g.fillStyle = corDe(E.donos[z.id]); g.fillRect(x - 8, y - 8, 16, 16);
      g.fillStyle = fundoDe(E.donos[z.id]); g.fillRect(x - 4, y - 4, 8, 8);
      if (d){ g.strokeStyle = Math.sin(relogioDoDesenho * 7) > 0 ? '#FF4A36' : '#FFD23A'; g.lineWidth = 3; g.strokeRect(x - 13, y - 13, 26, 26); }
      if (quartelDe(E.donos[z.id])?.id === z.id){ g.fillStyle = '#FFFFFF'; g.font = '700 13px sans-serif'; g.textAlign = 'center'; g.fillText('♛', x, y - 12); }
      g.fillStyle = '#ECEEE8'; g.font = '700 10px Inter,sans-serif'; g.textAlign = 'center'; g.fillText(z.nome, Math.max(32, Math.min(L - 32, x)), y + 20);
    }
    const jog = f().api.jog, [x, y] = P(jog.x, jog.z), sx = Math.sin(jog.rumo), sz = -Math.cos(jog.rumo);
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(x + sx * 10, y + sz * 10); g.lineTo(x - sx * 6 - sz * 6, y - sz * 6 + sx * 6); g.lineTo(x - sx * 6 + sz * 6, y - sz * 6 - sx * 6); g.closePath(); g.fill();
  }
  function atualizarJanela(){
    if (!janela || !aberta) return;
    const corpo = janela.querySelector('.corpo'), rolagem = corpo.scrollTop;
    const mapa = el('div', 'mapa'); tela_ = el('canvas'); tela_.width = tela_.height = 360; mapa.append(tela_);
    const lista = el('div', 'faccoes');
    for (const fac of [...FACS].sort((a, b) => contagem(b) - contagem(a))){
      const nivel = nivelDe(fac), linha = el('div', 'linha'), cor = el('i'), texto = el('div');
      cor.style.background = fundoDe(fac); cor.style.borderColor = corDe(fac);
      texto.append(el('b', '', nomeDe(fac) + ' · ' + contagem(fac) + (contagem(fac) === 1 ? ' ponto' : ' pontos') + (fac === comunidade() ? ' · sua comunidade' : '')),
        el('span', '', 'Chefe nível ' + nivel + ': ' + (nivel > 1 ? Protecao.TIPOS[fac].nome + ' (' + Protecao.DESCRICAO[nivel] + ')' : Protecao.DESCRICAO[1]) + (E.semChefe[fac] > 0 ? ' · sem chefe de área' : '')));
      linha.append(cor, texto); lista.append(linha);
    }
    if (ativa && !comunidade()) lista.append(el('div', 'nota', 'Seus pontos: ' + zonas.filter(z => E.donos[z.id] === 'eu').length + '. Para tomar um, derrube quem guarda a bandeira e aperte E no mastro.'));
    const noticias = el('div', 'noticias'); noticias.append(el('h4', '', 'Últimas notícias'), ...(E.noticias.length ? E.noticias.map(t => el('p', '', t)) : [el('p', '', 'Nada por enquanto.')]));
    const testes = el('div', 'testes'), botao = (t, faz) => { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', () => { b.blur(); faz(); atualizarJanela(); atualizarQuadro(); }); return b; };
    const sel = el('select'); for (const fac of FACS) sel.add(new Option(nomeDe(fac), fac)); sel.value = escolhida; sel.addEventListener('change', () => { escolhida = sel.value; });
    testes.append(el('h4', '', 'Teste'),
      botao('Confronto perto de mim', () => forcarPerto()),
      sel, botao('Dar +2 pontos a ela', () => darPontos(escolhida, 2)), botao('Ir até o chefe dela', () => irAoChefe(escolhida)),
      botao('Zerar a guerra', zerarGuerra));
    corpo.replaceChildren(...(ativa ? [mapa, lista, testes, noticias] : [el('div', 'nota', 'O território fica no mapa do bairro. Escolha "Bairro, 180 m" no painel.'), lista]));
    corpo.scrollTop = rolagem;
    if (ativa) desenharMapa();
  }
  let escolhida = 'asfalto';
  function darPontos(fac, quantos){
    const base = quartelDe(fac) || zonas.find(z => z.de === fac);
    const alvos = zonas.filter(z => E.donos[z.id] !== fac && z.id !== montada).sort((a, b) => !!meu(E.donos[a.id]) - !!meu(E.donos[b.id]) || dist(a, base) - dist(b, base)).slice(0, quantos);
    for (const z of alvos) conquistar(z, fac);
  }
  function forcarPerto(){
    const jog = f().api.jog;
    let z = montada ? zona(montada) : zonas.filter(o => dist(o, jog) > N.naCara).sort((a, b) => dist(a, jog) - dist(b, jog))[0];
    if (!z) return;
    if (dist(z, jog) > N.perto - 6) irAte(z);
    if (disputaEm(z.id)) return;
    const c = sortear(FACS.filter(k => k !== E.donos[z.id] && k !== comunidade()).map(k => ({zona:z.id, atacante:k, peso:1})));
    if (c){ iniciar(c.zona, c.atacante); abrir(false); }
  }
  /* leva você para uma distância boa de ver: nem em cima, nem longe */
  function irAte(z){
    let q = null;
    for (const r of [20, 17, 23, 14, 26]){ for (let a = 0; a < 6.28 && !q; a += .3){ const p = {x:z.x + Math.sin(a) * r, z:z.z + Math.cos(a) * r}; if (NPCCena.livre(p.x, p.z) && Math.abs(p.x) < Cena.MEIO - 2 && Math.abs(p.z) < Cena.MEIO - 2 && NPCCena.ateOnde(p, 1.6, z, 2.5) >= 1) q = p; } if (q) break; }
    q = q || lugarPerto(z.x + 15, z.z, 4) || {x:z.x, z:z.z + 12};
    Arena.irPara(q.x, q.z, Math.atan2(z.x - q.x, z.z - q.z));
  }
  function irAoChefe(fac){
    const z = quartelDe(fac);
    if (!z){ f().api.aviso(nomeDe(fac) + ' não tem nenhum ponto agora', 2.4); return; }
    delete E.semChefe[fac]; delete limpas[z.id];
    if (montada) desmontar();
    abrir(false); irAte(z);
  }
  function abrir(sim){
    aberta = sim; janela.hidden = !sim; document.body.classList.toggle('guerraAberta', sim);
    if (sim){ f().api.parar(); Estande.soltarMouse?.(); atualizarJanela(); }
    else if (typeof Partida === 'object' && Partida?.cheia?.() && !f().mundo().jog.morto) Partida.travar();
  }
  function montarTela(){
    const tela = document.querySelector('.tela');
    quadro = el('button'); quadro.type = 'button'; quadro.id = 'quadroDaGuerra'; quadro.hidden = true;
    quadro.addEventListener('click', () => { quadro.blur(); Arena.liberarJogo(); abrir(!aberta); });
    janela = el('div'); janela.id = 'territorio'; janela.hidden = true;
    const cabeca = el('div', 'cabeca'), x = el('button', '', '✕'); x.type = 'button'; x.addEventListener('click', () => abrir(false));
    cabeca.append(el('b', '', '🗺 A guerra pelo bairro'), x);
    janela.append(cabeca, el('div', 'corpo'));
    for (const c of [quadro, janela]){ for (const t of ['pointerdown', 'mousedown', 'click', 'wheel']) c.addEventListener(t, ev => ev.stopPropagation()); tela.append(c); }
    const estilo = el('style');
    estilo.textContent = `#quadroDaGuerra{position:absolute;left:12px;top:132px;z-index:3;max-width:min(330px,60%);display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;background:rgba(17,17,20,.86);color:#fff;border:0;border-left:4px solid #4C7DFF;padding:6px 10px;font:700 12px/1.4 Inter,system-ui,sans-serif;cursor:pointer}
      #quadroDaGuerra i{display:flex;gap:2px}#quadroDaGuerra i span{width:12px;height:8px}#quadroDaGuerra small{color:#ffd23a;font-size:11px}
      body.celular #quadroDaGuerra{top:196px;max-width:46%;font-size:10.5px}
      #territorio{position:absolute;left:50%;top:4%;bottom:4%;transform:translateX(-50%);width:min(600px,calc(100% - 16px));z-index:20;display:flex;flex-direction:column;background:rgba(14,15,17,.97);color:#eceee8;border-top:4px solid #4C7DFF;font:13px Inter,system-ui,sans-serif}
      #territorio .cabeca{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;font-size:15px}#territorio .corpo{overflow:auto;padding:0 12px 12px}
      #territorio .mapa canvas{display:block;width:min(360px,100%);margin:0 auto 8px;border:1px solid rgba(255,255,255,.2)}
      #territorio .linha{display:flex;gap:8px;align-items:center;border-top:1px solid rgba(255,255,255,.12);padding:6px 0}#territorio .linha i{flex:none;width:12px;height:22px;border:4px solid}#territorio .linha b{display:block}#territorio .linha span{display:block;color:#c6c8c0;font-size:11.5px}
      #territorio h4{margin:12px 0 5px;color:#7ea2ff;font-size:12px;text-transform:uppercase;letter-spacing:.04em}#territorio p{margin:3px 0;color:#c6c8c0;font-size:12px}#territorio .nota{color:#b9b9be;margin:6px 0;font-size:12px}
      #territorio button,#territorio select{background:#2a2c31;color:#fff;border:1px solid rgba(255,255,255,.25);padding:5px 9px;margin:0 5px 5px 0;font:700 12px Inter,system-ui,sans-serif;cursor:pointer}#territorio button:hover{background:#4C7DFF}
      #quadroDaGuerra[hidden],#territorio[hidden]{display:none}body.mochilaAberta #quadroDaGuerra,body.conversando #quadroDaGuerra,body.drone-fpv #quadroDaGuerra,body.progressoAberto #quadroDaGuerra{display:none}`;
    document.head.append(estilo);
  }
  for (const tipo of ['keydown', 'keyup']) addEventListener(tipo, e => {
    if (e.target?.matches?.('input[type=text], input[type=number], textarea') || NPCCena.gancho.eventos?.conversando()) return;
    if (typeof DroneFPV === 'object' && DroneFPV?.ativo()) return;
    const k = e.key.toLowerCase(), aperta = tipo === 'keydown' && !e.repeat;
    if (k === 'j' && !e.ctrlKey){ e.stopImmediatePropagation(); if (aperta){ Arena.liberarJogo(); abrir(!aberta); } return; }
    if (aberta){ e.stopImmediatePropagation(); if (aperta && k === 'escape') abrir(false); }
  }, true);
  $('grdAbrir')?.addEventListener('click', () => { $('grdAbrir').blur(); Arena.liberarJogo(); abrir(true); });
  /* o nível de teste, para ver o chefe reforçado em qualquer mapa */
  $('grdNivel')?.addEventListener('change', () => { E.teste = Math.max(1, Math.min(4, Number($('grdNivel').value) || 1)); $('grdNivel').blur(); });
  $('grdChefe')?.addEventListener('click', () => {
    $('grdChefe').blur(); Arena.liberarJogo();
    if (!ativa) E.teste = Math.max(1, Math.min(4, Number($('grdNivel')?.value) || 1));
    const fac = FACS.includes($('npcFaccao')?.value) ? $('npcFaccao').value : 'viralatas', jog = f().api.jog;
    const q = lugarPerto(jog.x + Math.sin(jog.rumo) * 7, jog.z + Math.cos(jog.rumo) * 7, 2) || lugarPerto(jog.x, jog.z, 8);
    if (!q) return;
    S().relacao[fac] = 'desconfiada';
    const n = NPCs.novo(S(), {fac, papel:'chefe', x:q.x, z:q.z, rumo:Math.atan2(jog.x - q.x, jog.z - q.z), armas:'perto'});
    if (!ativa){ fortalecerChefes(); }
    n.relacao = 'desconfiada';
    NPCCena.atualizarPainel();
    f().api.aviso('Chefe de ' + nomeDe(fac) + ' · nível ' + nivelDe(fac) + ': ' + Protecao.DESCRICAO[nivelDe(fac)], 3);
  });

  montarTela(); atualizarQuadro();
  if (ativa) Cena.ofertasExtras.push(oferta);
  NPCCena.gancho.extras.push({passo, desenhar, zerar:zerarPartida});
  NPCCena.gancho.telas.push(() => aberta);
  return {ativa, N, zonas, estado:() => E, disputas:() => disputas, montada:() => montada, contagem, nivelDe, quartelDe, iniciar, conquistar, temAcao, abrir, darPontos, forcarPerto, irAoChefe, zerarGuerra, resolverLonge};
})();
