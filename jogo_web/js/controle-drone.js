/* Controle do operador: lê o mesmo .vox que pode ser editado no MagicaVoxel. */
const ControleDrone = (() => {
  const nome = (b, i) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
  const hexadecimal = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');

  function ler(buffer){
    const b = new Uint8Array(buffer), v = new DataView(buffer);
    if (b.length < 20 || nome(b, 0) !== 'VOX ' || nome(b, 8) !== 'MAIN') throw new Error('Controle de drone: arquivo .vox inválido');
    const fim = Math.min(b.length, 20 + v.getUint32(16, true));
    let tamanho = null, voxels = null, paleta = null;
    for (let i = 20; i + 12 <= fim;){
      const tipo = nome(b, i), bytes = v.getUint32(i + 4, true), filhos = v.getUint32(i + 8, true), inicio = i + 12;
      if (inicio + bytes + filhos > fim) throw new Error('Controle de drone: bloco .vox incompleto');
      if (tipo === 'SIZE') tamanho = [v.getUint32(inicio, true), v.getUint32(inicio + 4, true), v.getUint32(inicio + 8, true)];
      if (tipo === 'XYZI'){
        const n = v.getUint32(inicio, true);
        if (bytes < 4 + n * 4) throw new Error('Controle de drone: voxels incompletos');
        voxels = [];
        for (let k = 0; k < n; k++) voxels.push([b[inicio + 4 + k * 4], b[inicio + 5 + k * 4], b[inicio + 6 + k * 4], b[inicio + 7 + k * 4]]);
      }
      if (tipo === 'RGBA'){
        if (bytes < 1024) throw new Error('Controle de drone: paleta incompleta');
        paleta = [null];
        for (let k = 0; k < 255; k++) paleta.push(hexadecimal(b[inicio + k * 4], b[inicio + k * 4 + 1], b[inicio + k * 4 + 2]));
      }
      i = inicio + bytes + filhos;
    }
    if (!tamanho || !voxels || !paleta) throw new Error('Controle de drone: faltam tamanho, voxels ou paleta');
    return {tamanho, voxels, paleta};
  }

  /* os cantos de cada face de uma caixa: 0 = o lado de menor valor, 1 = o de maior */
  const FACES = {
    '0,1,0':[[0,1,0],[1,1,0],[1,1,1],[0,1,1]], '0,-1,0':[[0,0,0],[0,0,1],[1,0,1],[1,0,0]], '0,0,-1':[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],
    '0,0,1':[[1,0,1],[0,0,1],[0,1,1],[1,1,1]], '-1,0,0':[[0,0,1],[0,0,0],[0,1,0],[0,1,1]], '1,0,0':[[1,0,0],[1,0,1],[1,1,1],[1,1,0]],
  };
  /* escala = o lado do cubinho em metros (.01 = 1 cm). As faces vizinhas da mesma cor viram um retângulo só */
  function montar(api, {tamanho, voxels, paleta}, escala = .01){
    const [sx, sy, sz] = tamanho, quads = [], grade = new Uint8Array(sx * sy * sz), passo = [1, sx, sx * sy];
    for (const [x, y, z, cor] of voxels) grade[x + sx * (y + sy * z)] = cor;
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]){
      const b = (a + 1) % 3, c = (a + 2) % 3, nb = tamanho[b], nc = tamanho[c], mascara = new Uint8Array(nb * nc);
      // MagicaVoxel usa Z para cima; o jogo usa Y para cima.
      const n = a === 0 ? [s, 0, 0] : a === 1 ? [0, 0, s] : [0, s, 0], cantos = FACES[n.join(',')];
      for (let i = 0; i < tamanho[a]; i++){
        let algum = false;
        const fora = i + s < 0 || i + s >= tamanho[a];
        for (let k = 0; k < nc; k++) for (let j = 0; j < nb; j++){
          const x = i * passo[a] + j * passo[b] + k * passo[c], cor = grade[x];
          if ((mascara[j + k * nb] = cor && (fora || !grade[x + s * passo[a]]) ? cor : 0)) algum = true;
        }
        if (!algum) continue;
        for (let k = 0; k < nc; k++) for (let j = 0; j < nb; j++){
          const cor = mascara[j + k * nb]; if (!cor) continue;
          let w = 1; while (j + w < nb && mascara[j + w + k * nb] === cor) w++;
          let h = 1; cresce: for (; k + h < nc; h++) for (let q = 0; q < w; q++) if (mascara[j + q + (k + h) * nb] !== cor) break cresce;
          for (let r = 0; r < h; r++) mascara.fill(0, j + (k + r) * nb, j + (k + r) * nb + w);
          const de = [0, 0, 0], ate = [0, 0, 0];
          de[a] = ate[a] = s > 0 ? i + 1 : i; de[b] = j; ate[b] = j + w; de[c] = k; ate[c] = k + h;
          const menor = [(de[0] - sx / 2) * escala, (de[2] - sz / 2) * escala, (de[1] - sy / 2) * escala];
          const maior = [(ate[0] - sx / 2) * escala, (ate[2] - sz / 2) * escala, (ate[1] - sy / 2) * escala];
          quads.push({v:cantos.map(p => [p[0] ? maior[0] : menor[0], p[1] ? maior[1] : menor[1], p[2] ? maior[2] : menor[2]]), n, cor:paleta[cor]});
        }
      }
    }
    return api.malha(quads);
  }

  /* ---------------------------------------------------------------- segurar o controle
     O controle fica preso ao tórax; os braços são calculados para o centro de cada mão cair na empunhadura do .vox.
     Medidas em metros, no controle já na ESCALA (x = largura; +x é o lado esquerdo de quem segura; z = para a frente) */
  const SEGURAR = {
    escala:.8,                                  /* 0,32 m de largura: cabe entre as mãos do personagem */
    noTorax:[0, .075, .35],                     /* onde fica o meio do controle, a partir do tórax */
    inclina:-.55,                               /* a tela virada para os olhos de quem pilota */
    mao:[.158, -.062, -.028],                   /* o centro de cada mão: por fora e por baixo da empunhadura */
    pulso:{x:-1.38, z:.38},                     /* dedos para a frente, palma virada para dentro */
  };
  const vezesQ = (p, o) => [p[3]*o[0] + p[0]*o[3] + p[1]*o[2] - p[2]*o[1], p[3]*o[1] - p[0]*o[2] + p[1]*o[3] + p[2]*o[0],
    p[3]*o[2] + p[0]*o[1] - p[1]*o[0] + p[2]*o[3], p[3]*o[3] - p[0]*o[0] - p[1]*o[1] - p[2]*o[2]];
  const eixoQ = (n, t) => { const r = [0, 0, 0, Math.cos(t / 2)]; r[n] = Math.sin(t / 2); return r; };
  const inverso = q => [-q[0], -q[1], -q[2], q[3]];

  /* rot = a pose de baixo (as pernas continuam as dela). Devolve {rot, ctrl}; ctrl = o controle no referencial do tórax */
  function pose(rot, {tempo = 0, rola = 0, inclina = 0} = {}){
    const base = {};
    for (const nome of Object.keys(PAI)) base[nome] = rot?.[nome] ? Array.from(rot[nome]) : [0, 0, 0, 1];
    const olhaPara = Math.sin(tempo * .8) * .08;
    Object.assign(base, {torax:eixoQ(0, .1), cabeca:vezesQ(eixoQ(1, olhaPara), eixoQ(0, .34 + Math.sin(tempo * 1.7) * .03))});
    const e = Animacao.esqueleto(base), T = e.G.torax;
    /* o controle acompanha o comando: inclina de leve ao virar e ao acelerar, e as mãos vão junto */
    const noControle = vezesQ(eixoQ(0, SEGURAR.inclina + inclina * .18), eixoQ(2, -rola * .22)), qControle = vezesQ(T, noControle);
    const centro = girar(T, SEGURAR.noTorax).map((v, i) => v + e.pos.torax[i]);
    const final = {...base};
    for (const [lado, s] of [['d', -1], ['e', 1]]){
      const alvo = girar(qControle, [s * SEGURAR.mao[0], SEGURAR.mao[1], SEGURAR.mao[2]]).map((v, i) => v + centro[i]);
      /* os dedos mexem os manches: um tiquinho de giro no pulso, sem a mão sair do lugar */
      const dedo = Math.sin(tempo * 7.3 + s) * .05 + Math.sin(tempo * 3.1) * .025;
      const maoQ = vezesQ(T, vezesQ(eixoQ(2, s * SEGURAR.pulso.z + dedo), eixoQ(0, SEGURAR.pulso.x)));
      const centroDaMao = Animacao.pontoDaPeca('mao_' + lado, ESTRUTURA['mao_' + lado].tam.map(v => v / 2));
      Object.assign(final, Animacao.braco(lado, e.pos['braco_' + lado], Animacao.punhoPara(alvo, maoQ, centroDaMao), [s * .75, -1, -.4], maoQ, T));
    }
    return {rot:final, ctrl:{c:SEGURAR.noTorax.slice(), q:noControle}};
  }

  /* onde o controle está no mundo, a partir da peça do tórax já posada */
  let corrDoTorax = null;
  function noMundo(api, partes, ctrl){
    const torax = ctrl && partes?.find(p => p.peca.nome === 'torax'); if (!torax) return null;
    if (!corrDoTorax) corrDoTorax = Animacao.globais({}).torax.q.slice();     /* a peça desenhada tem um giro de ajuste próprio */
    const T = api.qm(torax.q, inverso(corrDoTorax));
    return {t:api.girar(T, ctrl.c).map((v, i) => v + torax.t[i]), q:api.qm(T, ctrl.q)};
  }

  /* desenha o modelo .vox; enquanto ele não carrega, um controle simples do mesmo tamanho */
  function desenhar(api, malha, partes, ctrl){
    const m = noMundo(api, partes, ctrl); if (!m) return;
    const k = SEGURAR.escala;
    if (malha){ api.desenha(malha, api.matriz(m.t, m.q, [k, k, k])); return; }
    api.cubo(m.t, m.q, [.38 * k, .1 * k, .2 * k], '#20262D', 0);
    api.cubo(api.girar(m.q, [0, .056 * k, .02 * k]).map((v, i) => v + m.t[i]), m.q, [.17 * k, .012 * k, .1 * k], '#28B8F2', 1);
  }

  async function carregar(api, url, escala){
    const resposta = await fetch(url);
    if (!resposta.ok) throw new Error('Controle de drone: não foi possível carregar o .vox');
    return montar(api, ler(await resposta.arrayBuffer()), escala);
  }
  return {ler, montar, carregar, pose, noMundo, desenhar, SEGURAR};
})();
