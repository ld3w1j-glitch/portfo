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

  function entrar(){
    querCheia = true;
    if (!pede || cheia()) return mostrarVoltar();
    try { const p = pede.call(raiz, {navigationUI:'hide'}); p?.catch?.(() => mostrarVoltar()); } catch (e){ mostrarVoltar(); }
    setTimeout(mostrarVoltar, 1200);          /* há navegadores que nem respondem: o botão aparece do mesmo jeito */
  }
  function soltar(){
    querCheia = false; mostrarVoltar();
    if (!cheia()) return;
    try { const sai = document.exitFullscreen || document.webkitExitFullscreen; sai.call(document)?.catch?.(() => {}); } catch (e){}
  }
  /* saiu pelo gesto de voltar ou pela tecla Esc no meio da partida: um botão pequeno para voltar */
  function mostrarVoltar(){ const b = $('voltarCheia'); if (b) b.hidden = !(querCheia && pede && !cheia()); }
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
    addEventListener('click', ev => { if (ev.target.closest?.('#fimDeNovo, #salaCriar, #salaEntrar')) entrar(); }, true);
    document.addEventListener('fullscreenchange', mostrarVoltar); document.addEventListener('webkitfullscreenchange', mostrarVoltar);
    const volta = document.createElement('button'); volta.type = 'button'; volta.id = 'voltarCheia'; volta.hidden = true; volta.textContent = '⛶ Tela cheia';
    volta.addEventListener('click', () => { entrar(); volta.blur(); });
    document.querySelector('.tela').append(volta);
    const sair = document.createElement('button'); sair.type = 'button'; sair.id = 'sairPartida'; sair.className = 'larga'; sair.textContent = '⏏ Sair da partida';
    sair.addEventListener('click', () => { sair.blur(); sairDaPartida(); });
    $('recomecar')?.after(sair);
    const estilo = document.createElement('style');
    estilo.textContent = `#voltarCheia{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);z-index:5;background:rgba(23,23,26,.86);color:#fff;border:1px solid rgba(255,255,255,.6);padding:9px 14px;font:800 13px Inter,system-ui,sans-serif;cursor:pointer}
      body.editando #voltarCheia{display:none}
      :fullscreen body, html:fullscreen{background:#1a1a1a}`;
    document.head.append(estilo);
  }
  iniciar();

  return {entrar, soltar, sairDaPartida, cheia, pede:!!pede, querCheia:() => querCheia};
})();
