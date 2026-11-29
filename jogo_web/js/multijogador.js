/* Multiplayer, etapa 1: salas com código (até 4), cada um vê os outros se mexendo com o próprio personagem, e fogo amigo.
   O servidor (pasta servidor-jogo) só repassa as mensagens. Cada computador cuida do próprio sobrevivente:
   quem apanha é quem desconta a própria vida. Zumbis, portas, madeira e armadilhas AINDA são de cada um.
   Só na cena única. Carregado depois de estande.js e antes de celular.js. */
const Multijogador = (() => {
  const $ = id => document.getElementById(id);
  const ativo = typeof Cena === 'object' && Cena.ativa && typeof Arena === 'object';
  /* endereço do servidor na internet (serviço "servidor-jogo" no Railway) */
  const SERVIDOR_NA_INTERNET = 'wss://servidor-jogo-production-bb1e4c04.up.railway.app';
  const PORTA_LOCAL = 8765;
  const POR_SEGUNDO = 15;
  const CORES = ['#f16a32', '#3aa0ff', '#2fbf55', '#e8b81e'];

  const deCasa = h => h === 'localhost' || h === '127.0.0.1' || /^(192\.168\.|10\.)/.test(h);
  const endereco = () => location.protocol === 'file:' ? 'ws://localhost:' + PORTA_LOCAL : deCasa(location.hostname) ? 'ws://' + location.hostname + ':' + PORTA_LOCAL : SERVIDOR_NA_INTERNET;

  let ws = null, eu = null, codigo = null, vagaMinha = 0, relogio = 0, avisoDaSala = '';
  const colegas = new Map();                       /* id -> {id, nome, vaga, boneco, modelos, antes, agora, ...} */

  /* ---------------------------------------------------------------- o que chega de fora é conferido antes de usar */
  const num = (v, limite = 200) => typeof v === 'number' && isFinite(v) && Math.abs(v) <= limite;
  const vetor = (v, n, limite) => Array.isArray(v) && v.length === n && v.every(x => num(x, limite));
  const nomeSeguro = n => String(n || '').replace(/[<>&"'`]/g, '').slice(0, 16) || 'Sobrevivente';
  const armaSegura = a => a === 'nenhum' || Object.hasOwn(ARMAS, a) ? a : 'nenhum';
  function lerEstado(d){
    if (!Array.isArray(d.p) || d.p.length > 24) return null;
    const [arma, jeito, semPente] = String(d.m || '').split(':');
    const pecas = d.p.filter(x => Array.isArray(x) && typeof x[0] === 'string' && Object.hasOwn(ESTRUTURA, x[0]) && x.length === 8 && x.slice(1).every(v => num(v)))
      .map(x => ({nome:x[0], t:x.slice(1, 4), q:x.slice(4, 8)}));
    if (!pecas.length) return null;
    let haste = null, corda = null;
    const h = d.h, k = d.c;
    if (h && Object.hasOwn(ARMAS, h.id) && vetor(h.atras, 3) && vetor(h.dir, 3, 2) && num(h.pronto, 2)) haste = {id:h.id, atras:h.atras, dir:h.dir, pronto:h.pronto};
    if (k && (k.tipo === 'arco' || k.tipo === 'estilingue') && ['segura', 'puxa', 'f', 'cima'].every(n => vetor(k[n], 3))) corda = {tipo:k.tipo, segura:k.segura, puxa:k.puxa, f:k.f, cima:k.cima, naCorda:!!k.naCorda, naMao:!!k.naMao, apontar:num(k.apontar, 2) ? k.apontar : 0, vibra:num(k.vibra, 2) ? k.vibra : 0};
    const j = d.j, pos = Array.isArray(j) && j.length === 7 && j.every(v => num(v)) ? {x:j[0], z:j[1], rumo:j[2], y:j[3], correndo:!!j[4], andando:!!j[5], jogando:!!j[6]} : null;
    return {pos, arma:armaSegura(arma), jeito:['andando', 'mirando', 'mirando_uma'].includes(jeito) ? jeito : 'andando', semPente:semPente === 'sem-pente', pecas, haste, corda,
      vida:num(d.v, 100) ? d.v : 100, morto:!!d.x};
  }

  /* ---------------------------------------------------------------- mandar */
  const mandar = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
  const evento = (d, para) => { if (eu !== null) mandar(para === undefined ? {t:'evento', d} : {t:'evento', para, d}); };
  const arred = v => Math.round(v * 1000) / 1000;
  function mandarEstado(){
    const r = Arena.retrato(); if (!r) return;
    const lista = o => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.map(arred) : typeof v === 'number' ? arred(v) : v]));
    mandar({t:'estado', d:{m:r.chave, p:r.pecas.map(p => [p.nome, ...p.t.map(arred), ...p.q.map(arred)]), h:lista(r.haste), c:lista(r.corda), v:Math.round(r.vida), x:r.morto ? 1 : 0, j:r.pos.map(arred)}});
  }
  function meuPerfil(para){ evento({tipo:'perfil', boneco:Arena.meuBoneco()}, para); }

  /* ---------------------------------------------------------------- receber */
  function novoColega(j){
    let c = colegas.get(j.id);
    if (!c){ c = {id:j.id, nome:'', vaga:0, boneco:null, modelos:{}, antes:null, agora:null, chegou:0, intervalo:1000 / POR_SEGUNDO, pecas:[], ultimoDano:0, vidaVista:100}; colegas.set(j.id, c); }
    c.nome = nomeSeguro(j.nome); c.vaga = num(j.vaga, 3) ? j.vaga : 0;
    return c;
  }
  function receber(m){
    if (m.t === 'sala'){
      /* o terreno tem de ser o mesmo: se o meu for outro, abre o da sala e entra de novo */
      if (m.semente !== Cena.SEMENTE){
        try { sessionStorage.setItem('wo-entrar', JSON.stringify({codigo:m.codigo, nome:nomeAtual()})); } catch (e){}
        desligar(); location.search = '?cena&semente=' + (m.semente | 0); return;
      }
      eu = m.eu; codigo = String(m.codigo).slice(0, 8); colegas.clear();
      for (const j of m.jogadores) if (j.id !== eu) novoColega(j); else vagaMinha = j.vaga | 0;
      Arena.liberarJogo(); gancho.mundo?.entreiNaSala(m.jogadores.length === 1); irParaMinhaVaga(); meuPerfil(); avisoDaSala = ''; mostrar();
      Arena.avisoNaTela('Você está na sala ' + codigo, 2.5);
    } else if (m.t === 'entrou'){
      for (const j of m.jogadores) if (j.id !== eu) novoColega(j);
      meuPerfil(m.id); gancho.mundo?.chegou(m.id); Arena.avisoNaTela(nomeSeguro(m.jogadores.find(j => j.id === m.id)?.nome) + ' entrou', 2); mostrar();
    } else if (m.t === 'saiu'){
      const c = colegas.get(m.id); if (c){ Arena.avisoNaTela(c.nome + ' saiu', 2); c.rotulo?.remove(); colegas.delete(m.id); gancho.mundo?.saiu(m.id); } mostrar();
    } else if (m.t === 'erro'){
      avisoDaSala = nomeSeguro(m.motivo).length ? String(m.motivo).slice(0, 90) : 'Não deu certo'; desligar(); mostrar();
    } else if (m.t === 'estado'){
      const c = colegas.get(m.de); if (!c || !m.d) return;
      const s = lerEstado(m.d); if (!s) return;
      const agora = performance.now();
      c.antes = c.agora || s; c.agora = s; c.intervalo = Math.max(30, Math.min(250, c.chegou ? agora - c.chegou : c.intervalo)); c.chegou = agora;
    } else if (m.t === 'evento') doColega(colegas.get(m.de), m.d);
  }
  function doColega(c, d){
    if (!c || !d || typeof d.tipo !== 'string') return;
    if (gancho.mundo?.doColega(c, d)) return;
    if (d.tipo === 'perfil'){ try { c.boneco = validar(d.boneco); c.boneco.lapis.usa = false; c.modelos = {}; } catch (e){} }
    else if (d.tipo === 'dano'){
      const agora = performance.now();
      if (!num(d.dano, 150) || d.dano <= 0 || !vetor(d.de, 2) || agora - c.ultimoDano < 90) return;
      c.ultimoDano = agora;
      Arena.levarDeColega({dano:d.dano, deTiro:!!d.tiro, de:{x:d.de[0], z:d.de[1]}, nome:c.nome});
    } else if (d.tipo === 'tiro'){
      if (!Object.hasOwn(ARMAS, d.a) || !vetor(d.o, 3) || !vetor(d.ate, 3)) return;
      Arena.tiroDeColega(d.a, d.o, d.ate);
    }
  }

  /* ---------------------------------------------------------------- o que o jogo pergunta e avisa */
  const misturaQ = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => v + (b[i] * s - v) * t), n = Math.hypot(...q) || 1; return q.map(v => v / n); };
  /* as posições chegam algumas vezes por segundo: entre uma e outra, o corpo vai deslizando */
  function colegasAgora(){
    const saida = [], agora = performance.now();
    for (const c of colegas.values()){
      if (!c.agora || !c.boneco) continue;
      const t = Math.max(0, Math.min(1, (agora - c.chegou) / c.intervalo)), antes = new Map(c.antes.pecas.map(p => [p.nome, p]));
      c.pecas = c.agora.pecas.map(p => { const a = antes.get(p.nome) || p, longe = Math.hypot(p.t[0] - a.t[0], p.t[2] - a.t[2]) > 1.5; return longe ? p : {nome:p.nome, t:a.t.map((v, i) => v + (p.t[i] - v) * t), q:misturaQ(a.q, p.q, t)}; });
      saida.push(c);
    }
    return saida;
  }
  const gancho = {
    mundo:null,                                    /* multi-mundo.js */
    colegas:colegasAgora,
    quadro(dt){
      if (eu === null) return;
      relogio -= dt; if (relogio <= 0){ relogio = 1 / POR_SEGUNDO; mandarEstado(); }
      rotulos();
    },
    comecou(){ if (eu !== null) irParaMinhaVaga(); },
    /* meu golpe ou tiro pegou num colega: aviso a ele, que desconta a própria vida */
    acertei(c, dano, zona, deTiro, de){
      const k = zona === 'cabeca' ? 1.6 : zona === 'tronco' ? .7 : .4;
      evento({tipo:'dano', dano:Math.round(Math.max(1, Math.min(150, dano * k))), tiro:deTiro ? 1 : 0, de:[arred(de.x), arred(de.z)]}, c.id);
    },
    atirei(arma, de, ate){ evento({tipo:'tiro', a:arma, o:de.map(arred), ate:ate.map(arred)}); },
  };
  /* cada um começa num lugar, lado a lado */
  function irParaMinhaVaga(){ Arena.irPara([0, 1.4, -1.4, 2.8][vagaMinha] || 0, 0, 0); }

  /* o nome e a vida em cima da cabeça de cada colega */
  function rotulos(){
    const tela = document.querySelector('.tela');
    for (const c of colegas.values()){
      if (!c.rotulo){ c.rotulo = document.createElement('div'); c.rotulo.className = 'colegaRotulo'; c.rotulo.innerHTML = '<b></b><i><span></span></i>'; tela.append(c.rotulo); }
      const cabeca = c.pecas.find(p => p.nome === 'cabeca');
      const ponto = cabeca && Estande.naTelaDoMundo([cabeca.t[0], cabeca.t[1] + .55, cabeca.t[2]]);
      c.rotulo.hidden = !ponto || ponto.longe > 40;
      if (c.rotulo.hidden) continue;
      c.rotulo.style.left = ponto.x + 'px'; c.rotulo.style.top = ponto.y + 'px';
      const b = c.rotulo.firstChild; if (b.textContent !== c.nome) b.textContent = c.nome;
      b.style.borderBottomColor = CORES[c.vaga] || CORES[0];
      const vida = c.agora?.morto ? 0 : c.agora?.vida ?? 100;
      c.rotulo.querySelector('span').style.width = vida + '%';
    }
  }

  /* ---------------------------------------------------------------- ligar e desligar */
  const nomeAtual = () => nomeSeguro($('salaNome')?.value.trim());
  function desligar(){
    const velho = ws; ws = null; eu = null; codigo = null;
    for (const c of colegas.values()) c.rotulo?.remove();
    colegas.clear();
    if (velho){ velho.onclose = velho.onmessage = velho.onerror = null; try { velho.close(); } catch (e){} }
  }
  function conectar(pedido){
    const url = endereco();
    if (!url){ avisoDaSala = 'O servidor da internet ainda não foi ligado.'; mostrar(); return; }
    desligar(); avisoDaSala = 'Conectando…'; mostrar();
    try { ws = new WebSocket(url); } catch (e){ avisoDaSala = 'Não consegui conectar.'; mostrar(); return; }
    const meu = ws;
    meu.onopen = () => mandar(pedido);
    meu.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x){ return; } if (m && typeof m === 'object') receber(m); };
    meu.onclose = () => { if (ws !== meu) return; const estava = eu !== null; desligar(); avisoDaSala = estava ? 'A conexão caiu.' : 'Não consegui falar com o servidor. Ele está ligado?'; mostrar(); };
  }
  const guardarNome = () => { try { localStorage.setItem('wo-nome', nomeAtual()); } catch (e){} };
  const semSala = () => { if (Cena.nomeDoMapa !== 'bairro') return false; avisoDaSala = 'No mapa do bairro ainda não há multiplayer: volte para a área de teste.'; mostrar(); return true; };
  function criar(){ if (semSala()) return; guardarNome(); conectar({t:'criar', nome:nomeAtual(), semente:Cena.SEMENTE}); }
  function entrar(c){
    if (semSala()) return;
    const cod = String(c || $('salaCodigo').value).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    if (cod.length !== 5){ avisoDaSala = 'O código tem 5 letras ou números.'; mostrar(); return; }
    guardarNome(); conectar({t:'entrar', codigo:cod, nome:nomeAtual()});
  }
  function sair(){ mandar({t:'sair'}); desligar(); avisoDaSala = ''; mostrar(); }
  const convite = () => location.origin + location.pathname + '?cena&semente=' + Cena.SEMENTE + '&sala=' + codigo;

  function mostrar(){
    if (!$('blocoSala')) return;
    const dentro = eu !== null;
    $('salaFora').hidden = dentro; $('salaDentro').hidden = !dentro;
    $('salaAviso').textContent = avisoDaSala;
    if (dentro){
      $('salaMostra').textContent = codigo;
      $('salaGente').replaceChildren(...[{nome:nomeAtual() + ' (você)', vaga:vagaMinha}, ...colegas.values()].map(j => { const li = document.createElement('li'); li.textContent = j.nome; li.style.borderLeftColor = CORES[j.vaga] || CORES[0]; return li; }));
    }
  }

  function montarTela(){
    const bloco = document.createElement('div'); bloco.id = 'blocoSala'; bloco.className = 'so-cena';
    bloco.innerHTML = `<span class="rotulo">Multiplayer (cooperativo com fogo amigo, até 4)</span>
      <div id="salaFora">
        <label class="rotulo" for="salaNome">Seu nome no jogo</label><input id="salaNome" type="text" maxlength="16" autocomplete="off" placeholder="Sobrevivente">
        <button type="button" class="larga" id="salaCriar">Criar sala</button>
        <label class="rotulo" for="salaCodigo">Ou entre com o código</label>
        <div class="botoes"><input id="salaCodigo" type="text" maxlength="5" autocomplete="off" autocapitalize="characters" placeholder="CÓDIGO"><button type="button" id="salaEntrar">Entrar</button></div>
      </div>
      <div id="salaDentro" hidden>
        <p>Código da sala: <b id="salaMostra"></b></p>
        <ul id="salaGente"></ul>
        <div class="botoes"><button type="button" id="salaCopiar">Copiar convite</button><button type="button" id="salaSair">Sair da sala</button></div>
      </div>
      <p class="nota" id="salaAviso" role="status"></p>
      <p class="nota">Vocês dividem os zumbis, as portas, as janelas, a madeira dos montes e as armadilhas; <b>golpes, tiros e a lata de pregos também ferem os colegas</b>. Quem criou a sala calcula os zumbis: se essa pessoa minimizar a janela, eles param.</p>`;
    const antes = $('outraCena'); antes.parentElement.insertBefore(bloco, antes.parentElement.firstChild);
    const estilo = document.createElement('style');
    estilo.textContent = `#blocoSala{border:1px solid var(--linha);padding:12px;margin-bottom:18px}
      #blocoSala input[type=text]{width:100%;box-sizing:border-box;font:700 15px Inter,system-ui,sans-serif;background:var(--grafite);color:inherit;border:1px solid var(--linha);padding:11px 8px;margin-bottom:10px}
      #blocoSala .botoes{margin-bottom:8px}#blocoSala .botoes input[type=text]{margin:0;text-transform:uppercase}
      #salaMostra{font-size:24px;letter-spacing:4px;color:#f16a32}#salaGente{list-style:none;padding:0;margin:8px 0 10px}#salaGente li{border-left:5px solid;padding:4px 8px;margin-bottom:4px}
      .colegaRotulo{position:absolute;transform:translate(-50%,-100%);pointer-events:none;text-align:center;z-index:2;font:800 12px Inter,system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000;white-space:nowrap}
      .colegaRotulo b{display:block;border-bottom:3px solid;padding:0 4px 1px}.colegaRotulo i{display:block;width:46px;height:5px;background:rgba(0,0,0,.55);margin:2px auto 0}.colegaRotulo i span{display:block;height:100%;background:#d94a3a}`;
    document.head.append(estilo);
    try { $('salaNome').value = localStorage.getItem('wo-nome') || ''; } catch (e){}
    $('salaCriar').addEventListener('click', () => { criar(); $('salaCriar').blur(); });
    $('salaEntrar').addEventListener('click', () => { entrar(); $('salaEntrar').blur(); });
    $('salaSair').addEventListener('click', () => { sair(); $('salaSair').blur(); });
    $('salaCopiar').addEventListener('click', () => { const texto = convite(); (navigator.clipboard?.writeText(texto) || Promise.reject()).then(() => { avisoDaSala = 'Convite copiado.'; mostrar(); }, () => { avisoDaSala = 'Copie o endereço: ' + texto; mostrar(); }); $('salaCopiar').blur(); });
    /* digitando o nome ou o código, as letras não podem mexer o personagem */
    for (const id of ['salaNome', 'salaCodigo']) for (const tipo of ['keydown', 'keyup']) $(id).addEventListener(tipo, e => { e.stopImmediatePropagation(); if (tipo === 'keydown' && e.key === 'Enter') id === 'salaCodigo' ? entrar() : criar(); });
    mostrar();
  }

  if (ativo){
    Arena.ligarColegas(gancho); montarTela();
    /* veio pelo convite, ou voltou depois de trocar o terreno */
    let volta = null; try { volta = JSON.parse(sessionStorage.getItem('wo-entrar') || 'null'); sessionStorage.removeItem('wo-entrar'); } catch (e){}
    const doEndereco = (location.search.match(/[?&]sala=([A-Za-z0-9]{5})/) || [])[1];
    if (volta){ $('salaNome').value = volta.nome; entrar(volta.codigo); }
    else if (doEndereco){ $('salaCodigo').value = doEndereco.toUpperCase(); avisoDaSala = 'Convite recebido: escreva seu nome e toque em Entrar.'; mostrar(); }
  }

  const ligarMundo = m => { gancho.mundo = m; };
  return {evento, ligarMundo, criar, entrar, sair, estado:() => ({eu, codigo, colegas, aviso:avisoDaSala}), endereco, lerEstado};
})();
