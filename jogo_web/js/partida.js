/* Entrar e sair da partida: ao começar, o navegador vai para a tela cheia (some a barra de endereço).
   Ela só volta quando o sobrevivente cai ou quando a pessoa escolhe "Sair da partida".
   O navegador só deixa entrar em tela cheia a partir de um toque ou clique, e o gesto de voltar (ou Esc) sempre sai.
   O Safari do iPhone não tem tela cheia para páginas. Carregado depois de celular.js. */
const Partida = (() => {
  const $ = id => document.getElementById(id);
  const raiz = document.documentElement;
  const pede = raiz.requestFullscreen || raiz.webkitRequestFullscreen;
  const cheia = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  let querCheia = false;                     /* está numa partida que pediu tela cheia */

  /* o mouse fica preso no jogo junto com a tela cheia (só no computador: no modo celular se joga no toque) */
  const comMouse = () => !(typeof Celular === 'object' && Celular.ligado()) && matchMedia('(pointer: fine)').matches;
  function travar(){ if (comMouse() && typeof Estande === 'object') Estande.travarMouse(); }
  function entrar(){
    querCheia = true;
    if (!pede || cheia()) return mostrarVoltar();
    try { const p = pede.call(raiz, {navigationUI:'hide'}); p?.catch?.(() => mostrarVoltar()); } catch (e){ mostrarVoltar(); }
    setTimeout(mostrarVoltar, 1200);          /* há navegadores que nem respondem: o botão aparece do mesmo jeito */
  }
  function soltar(){
    querCheia = false; mostrarVoltar();
    if (typeof Estande === 'object') Estande.soltarMouse();       /* caiu ou saiu: o cursor volta */
    if (!cheia()) return;
    try { const sai = document.exitFullscreen || document.webkitExitFullscreen; sai.call(document)?.catch?.(() => {}); } catch (e){}
  }
  /* saiu pelo gesto de voltar ou pela tecla Esc no meio da partida: um botão pequeno para voltar */
  function mostrarVoltar(){ const b = $('voltarCheia'); if (b) b.hidden = !(querCheia && pede && !cheia()); arrumarTela(); }

  /* em tela cheia o jogo ocupa tudo: o menu, o cabeçalho e o rodapé somem. No modo celular o menu ☰ já fica escondido */
  const celular = () => typeof Celular === 'object' && Celular.ligado();
  function arrumarTela(){
    const sim = cheia() && !celular();
    document.body.classList.toggle('modo-cheia', sim);
    if (!sim) document.body.classList.remove('menu-cheia');
    const barra = $('barraCheia'); if (barra) barra.hidden = !sim;
    rotularMenu();
  }
  const menuAberto = () => document.body.classList.contains('menu-cheia');
  function rotularMenu(){ const b = $('menuNaCheia'); if (b) b.textContent = menuAberto() ? '✕ Fechar menu (M)' : '☰ Menu (M)'; }
  /* com o menu aberto o cursor fica livre; ao fechar, volta a ficar preso no jogo */
  function abrirMenu(abrir){
    if (!document.body.classList.contains('modo-cheia')) return;
    document.body.classList.toggle('menu-cheia', abrir); rotularMenu();
    if (abrir){ if (typeof Estande === 'object') Estande.soltarMouse(); }
    else travar();
  }
  /* sai da tela cheia e continua na partida: aparece o botão para voltar quando quiser */
  function sairDaTelaCheia(){
    if (typeof Estande === 'object') Estande.soltarMouse();
    if (!cheia()) return;
    try { const sai = document.exitFullscreen || document.webkitExitFullscreen; sai.call(document)?.catch?.(() => {}); } catch (e){}
  }
  /* a pessoa escolheu sair */
  function sairDaPartida(){
    if (typeof Multijogador === 'object' && Multijogador.estado().eu !== null) Multijogador.sair();
    if (typeof Celular === 'object') Celular.menu(false);
    Arena.voltarAoInicio();
    soltar();
  }

  function iniciar(){
    if (typeof Arena !== 'object' || !Arena.ativa) return;
    /* estes botões começam (ou voltam para) a partida: o toque neles é o que o navegador exige */
    addEventListener('click', ev => { if (ev.target.closest?.('#fimDeNovo')) travar(); if (ev.target.closest?.('#fimDeNovo, #salaCriar, #salaEntrar')) entrar(); }, true);
    document.addEventListener('fullscreenchange', mostrarVoltar); document.addEventListener('webkitfullscreenchange', mostrarVoltar);
    const volta = document.createElement('button'); volta.type = 'button'; volta.id = 'voltarCheia'; volta.hidden = true; volta.textContent = '⛶ Tela cheia';
    volta.addEventListener('click', () => { volta.blur(); travar(); entrar(); });
    document.querySelector('.tela').append(volta);
    const barra = document.createElement('div'); barra.id = 'barraCheia'; barra.hidden = true;
    barra.innerHTML = '<button type="button" id="menuNaCheia">☰ Menu (M)</button><button type="button" id="sairDaCheia">✕ Sair da tela cheia (Esc)</button>';
    document.querySelector('.tela').append(barra);
    for (const t of ['pointerdown', 'mousedown']) barra.addEventListener(t, ev => ev.stopPropagation());
    $('menuNaCheia').addEventListener('click', () => { $('menuNaCheia').blur(); abrirMenu(!menuAberto()); });
    $('sairDaCheia').addEventListener('click', () => { $('sairDaCheia').blur(); sairDaTelaCheia(); });
    /* tocar no jogo fecha o menu */
    $('visao').addEventListener('pointerdown', () => { if (menuAberto()){ document.body.classList.remove('menu-cheia'); rotularMenu(); } }, true);
    addEventListener('keydown', ev => {
      if (ev.key.toLowerCase() !== 'm' || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || ev.target?.matches?.('input[type=text], input[type=number], textarea')) return;
      abrirMenu(!menuAberto());
    });
    const sair = document.createElement('button'); sair.type = 'button'; sair.id = 'sairPartida'; sair.className = 'larga'; sair.textContent = '⏏ Sair da partida';
    sair.addEventListener('click', () => { sair.blur(); sairDaPartida(); });
    $('recomecar')?.after(sair);
    const estilo = document.createElement('style');
    estilo.textContent = `#voltarCheia{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);z-index:5;background:rgba(23,23,26,.86);color:#fff;border:1px solid rgba(255,255,255,.6);padding:9px 14px;font:800 13px Inter,system-ui,sans-serif;cursor:pointer}
      body.editando #voltarCheia{display:none}
      :fullscreen body, html:fullscreen{background:#1a1a1a}
      body.modo-cheia .app{grid-template-columns:1fr;height:100vh;min-height:0}
      body.modo-cheia .palco{height:100vh;min-height:0;display:flex;flex-direction:column}
      body.modo-cheia .palco header,body.modo-cheia .palco footer{display:none}
      body.modo-cheia .tela{flex:1;height:100vh}
      body.modo-cheia .painel{display:none}
      body.modo-cheia.menu-cheia .painel{display:block;position:fixed;top:0;right:0;bottom:0;width:min(340px,92vw);overflow:auto;z-index:30;box-shadow:-8px 0 24px rgba(0,0,0,.45)}
      #barraCheia{position:absolute;left:50%;top:6px;transform:translateX(-50%);z-index:8;display:flex;gap:6px;white-space:nowrap}
      #barraCheia[hidden]{display:none}
      #barraCheia button{background:rgba(23,23,26,.7);color:#fff;border:1px solid rgba(255,255,255,.35);padding:6px 10px;font:800 12px Inter,system-ui,sans-serif;cursor:pointer;opacity:.8}
      #barraCheia button:hover{opacity:1;background:rgba(23,23,26,.95)}
      body.conversando #barraCheia{display:none}`;
    document.head.append(estilo);
  }
  iniciar();

  return {arrumarTela, abrirMenu, sairDaTelaCheia, travar, entrar, soltar, sairDaPartida, cheia, pede:!!pede, querCheia:() => querCheia};
})();
