/* GERADOR DE CONSTRUÇÕES: casas, prédios e abrigos de uma comunidade, tudo em blocos. Cada pedido com outra semente
   sai com outra planta: os cômodos são divididos na hora, ganham portas entre si, janelas para fora e os móveis do que
   se faz ali. Só dados (sem tela): quem desenha, bate e dá vida são os outros módulos.
   No lugar da construção: x = largura, z = fundo, a FRENTE é -z. Devolve:
     blocos  [x0, x1, y0, y1, z0, z1, cor, camada]   o que se vê ('base' = térreo, 'cima' = 2º andar, 'teto')
     solidos {x0, x1, y0, y1, z0, z1, motivo}        o que segura corpo e tiro
     vaos    portas e janelas (viram peças que abrem e quebram, no abrigo.js)
     pontos  onde alguém faz alguma coisa (dormir, comer, cozinhar…)      baus  o que dá para vasculhar
   Números de jogo. Nada aqui é projeto de obra de verdade. */
const Construcoes = (() => {
  const T = .18, t = .12;                       /* parede de fora e parede de dentro */
  const ALT = 2.6, PISO2 = 2.78, ALT2 = 2.4;

  function sorteador(semente){ let n = (Math.imul(semente | 0, 2654435761) ^ 0x5bd1e995) >>> 0 || 1; const r = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296; r(); r(); return r; }

  /* ---------------------------------------------------------------- os jeitos de construir */
  const ESTILOS = {
    reboco_creme:{parede:'#C9BC9B', base:'#8C7E62', relevo:'nada', teto:'duasAguas', telha:'#9C4B33', telha2:'#7E3A28'},
    reboco_azul:{parede:'#8FA6AE', base:'#566A72', relevo:'nada', teto:'laje', telha:'#6E7378', telha2:'#55595E'},
    reboco_ocre:{parede:'#B98A4E', base:'#7C5A31', relevo:'nada', teto:'duasAguas', telha:'#6B3A2A', telha2:'#55301F'},
    tijolo:{parede:'#9B5440', base:'#6E3B2C', relevo:'tijolo', rejunte:'#C0AFA0', teto:'zinco', telha:'#7C858C', telha2:'#666E75'},
    madeira:{parede:'#8A6136', base:'#5E442F', relevo:'madeira', rejunte:'#6E4C2A', teto:'duasAguas', telha:'#4B3B2E', telha2:'#3B2E23'},
    chapa:{parede:'#737A80', base:'#4D5258', relevo:'chapa', rejunte:'#8D949A', teto:'zinco', telha:'#8A4A24', telha2:'#6E3A1C'},
    bloco:{parede:'#9A988F', base:'#6E6C65', relevo:'tijolo', rejunte:'#7F7D75', teto:'laje', telha:'#55565A', telha2:'#43444A'},
    conteiner:{parede:'#3F5A6E', base:'#2C3F4E', relevo:'chapa', rejunte:'#527186', teto:'laje', telha:'#2C3F4E', telha2:'#223240'},
  };

  /* ---------------------------------------------------------------- os tipos */
  const TIPOS = {
    casa:{nome:'Casa', w:[6.4, 8.8], d:[5.4, 7], comodos:['sala', 'quarto', 'cozinha', 'banheiro', 'quarto'], estilos:['reboco_creme', 'reboco_azul', 'reboco_ocre', 'tijolo', 'madeira']},
    alojamento:{nome:'Alojamento', w:[7.4, 10], d:[5.6, 7], comodos:['dormitorio', 'dormitorio', 'banheiro', 'deposito'], estilos:['madeira', 'bloco', 'chapa', 'reboco_creme', 'conteiner']},
    cozinha:{nome:'Cozinha e refeitório', w:[7.2, 9.4], d:[5.4, 6.8], comodos:['refeitorio', 'cozinha', 'despensa'], estilos:['reboco_ocre', 'tijolo', 'madeira', 'reboco_creme']},
    enfermaria:{nome:'Enfermaria', w:[6.4, 8.4], d:[5.2, 6.4], comodos:['enfermaria', 'deposito_remedio', 'banheiro'], estilos:['reboco_azul', 'reboco_creme', 'bloco']},
    armas:{nome:'Casa de armas', w:[7, 8.6], d:[6, 7.2], comodos:['balcao', 'arsenal', 'armeiro'], estilos:['bloco', 'conteiner', 'chapa']},
    oficina:{nome:'Oficina', w:[7, 9.2], d:[5.4, 7], comodos:['oficina', 'deposito'], estilos:['chapa', 'tijolo', 'bloco', 'conteiner']},
    comando:{nome:'Casa do chefe', w:[11.6, 13], d:[8.4, 9.2], andares:2, comodos:['salao', 'guarda', 'cozinha', 'banheiro'], cima:['quarto_chefe', 'guarda'], estilos:['bloco', 'tijolo', 'reboco_ocre']},
    sobrado:{nome:'Sobrado', w:[7, 8.4], d:[6.2, 7.4], andares:2, comodos:['sala', 'cozinha', 'banheiro'], cima:['dormitorio', 'mirante'], estilos:['reboco_creme', 'reboco_azul', 'reboco_ocre', 'tijolo']},
    predio:{nome:'Prédio de dois andares', w:[8.4, 10.4], d:[6.4, 8], andares:2, comodos:['loja', 'deposito', 'banheiro'], cima:['dormitorio', 'dormitorio'], estilos:['bloco', 'tijolo', 'reboco_azul']},
    abandonada:{nome:'Casa tomada', w:[6.2, 8.6], d:[5.4, 7], comodos:['sala', 'quarto', 'cozinha', 'banheiro'], estilos:['reboco_creme', 'tijolo', 'reboco_ocre', 'madeira'], estragada:true},
    tenda:{nome:'Tenda de descanso', w:[4.4, 5], d:[3.4, 3.8], especial:'tenda', estilos:['madeira']},
    banheiro:{nome:'Banheiro químico', w:[1.5, 1.5], d:[1.7, 1.7], especial:'banheiro', estilos:['conteiner']},
  };

  const COMODOS = {
    sala:{peso:1.4, min:2.4, piso:'#9C7A52'}, salao:{peso:2.6, min:3.6, piso:'#6E4A34'}, quarto:{peso:1.1, min:2.3, piso:'#8E7457'},
    quarto_chefe:{peso:1.6, min:2.8, piso:'#5E3B2E'}, dormitorio:{peso:1.5, min:2.4, piso:'#8A7A62'}, cozinha:{peso:1, min:2.2, piso:'#B9B2A2', xadrez:'#9A9384'},
    refeitorio:{peso:1.7, min:2.8, piso:'#9C7A52'}, banheiro:{peso:.5, min:1.6, piso:'#A9C4C9', xadrez:'#8FADB3'}, despensa:{peso:.6, min:1.7, piso:'#7F776A'},
    deposito:{peso:.65, min:1.8, piso:'#77726A'}, deposito_remedio:{peso:.6, min:1.8, piso:'#A8ADA8'}, enfermaria:{peso:1.8, min:3, piso:'#B7BDB6'},
    balcao:{peso:1.15, min:2.4, piso:'#6C6F73'}, arsenal:{peso:1.2, min:2.4, piso:'#55585C'}, armeiro:{peso:.85, min:2, piso:'#66605A'},
    oficina:{peso:1.9, min:3, piso:'#6E6C66'}, loja:{peso:1.5, min:2.6, piso:'#8E8A7E'}, guarda:{peso:.9, min:2.2, piso:'#6E6256'}, mirante:{peso:1.1, min:2.2, piso:'#7A6A50'},
  };

  /* ---------------------------------------------------------------- os móveis
     cada um é desenhado em (u = ao longo da parede, v = afastando dela, y). b(u0,u1,v0,v1,y0,y1,cor).
     firme = [u0,u1,v0,v1,altura] o que segura o corpo · usa = onde se fica para usar · deita / senta = onde o corpo fica */
  const LATAS = ['#B8352C', '#C9A23A', '#2E5C99', '#7E838A', '#4B7A3A'];
  const MOVEIS = {
    cama:{l:1.95, p:.95, desenhar(b, r){ const colcha = ['#6E2F2A', '#2F4E6E', '#4B5340', '#7A5A2E'][r() * 4 | 0]; b(0, 1.95, 0, .95, .12, .3, '#5E442F'); for (const u of [.02, 1.83]) for (const v of [.02, .83]) b(u, u + .1, v, v + .1, 0, .12, '#4C3626'); b(.04, 1.91, .04, .91, .3, .42, '#D6D0BE'); b(.62, 1.93, .02, .93, .42, .47, colcha); b(.1, .5, .14, .81, .42, .52, '#EDE9DD'); b(0, .05, 0, .95, .3, .78, '#5E442F'); },
      firme:[[0, 1.95, 0, .95, .5]], usa:{tipo:'dormir', u:1.05, v:1.4}, deita:{u:1.83, v:.48, y:.5, para:'u+'}},
    beliche:{l:1.95, p:.95, desenhar(b){ for (const u of [0, 1.87]) for (const v of [0, .87]) b(u, u + .08, v, v + .08, 0, 1.72, '#4D5661'); for (const y of [.22, 1.28]){ b(.08, 1.87, .04, .91, y, y + .1, '#5E442F'); b(.1, 1.85, .08, .87, y + .1, y + .2, '#B7AF98'); b(.14, .5, .18, .77, y + .2, y + .28, '#E9E4D4'); b(.7, 1.84, .06, .89, y + .2, y + .24, '#4B5340'); } for (const y of [.5, .8, 1.1]) b(1.9, 1.95, .3, .62, y, y + .04, '#9AA0A8'); },
      firme:[[0, 1.95, 0, .95, 1.5]], usa:{tipo:'dormir', u:1.05, v:1.4}, deita:{u:1.8, v:.48, y:.42, para:'u+'}},
    maca:{l:1.9, p:.8, desenhar(b){ for (const u of [.08, 1.74]) for (const v of [.08, .64]) b(u, u + .08, v, v + .08, 0, .46, '#9AA0A8'); b(.02, 1.88, .02, .78, .46, .55, '#DDE3E6'); b(.1, .48, .14, .66, .55, .62, '#F1F1EC'); b(1.2, 1.5, .02, .79, .55, .57, '#B8352C'); },
      firme:[[0, 1.9, 0, .8, .56]], usa:{tipo:'curar', u:1, v:1.25}, deita:{u:1.76, v:.4, y:.62, para:'u+'}},
    armario:{l:1, p:.5, alto:1.95, desenhar(b){ b(0, 1, 0, .46, 0, 1.95, '#6E4B2C'); for (const [a, c] of [[.03, .485], [.515, .97]]) b(a, c, .46, .49, .08, 1.88, '#8A6136'); for (const u of [.42, .54]) b(u, u + .04, .49, .52, .9, 1.1, '#C9A23A'); }, firme:[[0, 1, 0, .5, 1.95]], usa:{tipo:'arrumar', u:.5, v:.95}},
    prateleira:{l:1.2, p:.4, alto:1.85, desenhar(b, r){ for (const u of [0, 1.14]) b(u, u + .06, 0, .38, 0, 1.85, '#4D5661'); for (const y of [.3, .85, 1.4]){ b(.06, 1.14, 0, .38, y, y + .05, '#6C7078'); for (let u = .12; u < 1.0; u += .22) if (r() < .72){ const a = .12 + r() * .18; b(u, u + .15, .08, .28, y + .05, y + .05 + a, LATAS[r() * LATAS.length | 0]); } } }, firme:[[0, 1.2, 0, .4, 1.85]], usa:{tipo:'arrumar', u:.6, v:.85}},
    /* a estante de armas é cenário: blocos escuros que lembram armas, sem copiar nenhuma */
    estante_armas:{l:1.5, p:.36, alto:1.8, desenhar(b, r){ b(0, 1.5, 0, .07, .1, 1.8, '#4C3626'); b(0, 1.5, .07, .3, .28, .38, '#5E442F'); b(0, 1.5, .07, .2, 1.35, 1.43, '#5E442F'); for (let u = .12; u < 1.38; u += .22){ if (r() < .35) continue; const cabo = r() < .5 ? '#6E4B2C' : '#2B2D31'; b(u, u + .09, .1, .18, .38, .72, cabo); b(u + .015, u + .075, .1, .17, .72, 1.5 + r() * .12, '#26282D'); b(u + .01, u + .08, .17, .23, .84, .92, '#3A3D45'); } }, firme:[[0, 1.5, 0, .36, 1.8]], usa:{tipo:'arrumar', u:.75, v:.85}},
    cofre:{l:.8, p:.55, desenhar(b){ b(0, .8, 0, .52, .04, .72, '#2F3A2A'); b(.06, .74, .52, .545, .1, .66, '#3F4A2E'); b(.34, .46, .545, .58, .34, .46, '#C9A23A'); for (const u of [.02, .7]) b(u, u + .08, .02, .5, 0, .04, '#17171A'); b(0, .8, .12, .2, .72, .74, '#F2C230'); }, firme:[[0, .8, 0, .55, .74]], bau:true},
    bau:{l:.85, p:.5, desenhar(b){ b(0, .85, 0, .48, 0, .4, '#8A6136'); b(-.01, .86, -.0, .5, .4, .52, '#6E4B2C'); b(.37, .48, .48, .53, .26, .44, '#C9A23A'); for (const u of [.12, .68]) b(u, u + .05, .48, .492, 0, .4, '#4D5661'); }, firme:[[0, .85, 0, .5, .52]], bau:true},
    fogao:{l:.85, p:.65, desenhar(b){ b(0, .85, 0, .62, 0, .84, '#DDE3E6'); b(.06, .79, .62, .64, .12, .6, '#26262A'); b(.14, .71, .64, .66, .6, .64, '#9AA0A8'); for (const u of [.12, .52]) for (const v of [.08, .36]) b(u, u + .21, v, v + .2, .84, .87, '#26262A'); b(.5, .74, .06, .3, .87, 1.04, '#6C7078'); b(.48, .76, .04, .32, 1.04, 1.07, '#8E9297'); }, firme:[[0, .85, 0, .65, .86]], usa:{tipo:'cozinhar', u:.45, v:1.05}},
    pia:{l:1, p:.6, desenhar(b){ b(0, 1, 0, .56, 0, .82, '#8E8A7E'); b(-.01, 1.01, 0, .6, .82, .9, '#C9C5B8'); b(.2, .72, .12, .46, .9, .905, '#6C7078'); b(.44, .5, .02, .08, .9, 1.1, '#B9BCC0'); b(.44, .5, .08, .22, 1.06, 1.1, '#B9BCC0'); for (const u of [.06, .54]) b(u, u + .4, .56, .575, .08, .74, '#7A766A'); }, firme:[[0, 1, 0, .6, .9]], usa:{tipo:'lavar', u:.5, v:1.0}},
    geladeira:{l:.75, p:.7, alto:1.75, desenhar(b){ b(0, .75, 0, .66, 0, 1.72, '#E9E7DD'); b(.02, .73, .66, .685, .06, 1.1, '#F5F3EC'); b(.02, .73, .66, .685, 1.15, 1.68, '#F5F3EC'); for (const y of [.8, 1.3]) b(.62, .66, .685, .72, y, y + .24, '#9AA0A8'); }, firme:[[0, .75, 0, .7, 1.75]], usa:{tipo:'arrumar', u:.38, v:1.1}},
    sofa:{l:1.9, p:.85, desenhar(b, r){ const c = ['#6E2F2A', '#4B5340', '#2F4E6E', '#6B4A33'][r() * 4 | 0]; b(0, 1.9, 0, .8, .08, .42, c); b(0, 1.9, 0, .22, .42, .86, c); for (const u of [0, 1.68]) b(u, u + .22, .22, .8, .42, .62, c); b(.26, .93, .24, .8, .42, .47, '#8E8272'); b(.97, 1.64, .24, .8, .42, .47, '#8E8272'); }, senta:[{u:.6, v:.55}, {u:1.3, v:.55}]},
    privada:{l:.6, p:.72, desenhar(b){ b(.08, .52, 0, .2, .3, .86, '#E9E7DD'); b(.14, .46, .18, .62, 0, .34, '#DDE3E6'); b(.1, .5, .18, .68, .34, .42, '#F1F1EC'); b(.18, .42, .3, .56, .42, .425, '#8FADB3'); }, firme:[[.1, .5, 0, .3, .86]], usa:{tipo:'privada', u:.3, v:.52, sentado:true}},
    lavatorio:{l:.6, p:.45, desenhar(b){ b(.24, .36, .04, .24, 0, .72, '#DDE3E6'); b(.04, .56, 0, .4, .72, .84, '#F1F1EC'); b(.12, .48, .1, .32, .84, .845, '#8FADB3'); b(.06, .54, 0, .02, 1.15, 1.65, '#A9C4C9'); }, firme:[[0, .6, 0, .42, .84]], usa:{tipo:'lavar', u:.3, v:.85}},
    bancada:{l:1.85, p:.66, desenhar(b, r){ for (const u of [.04, 1.72]) b(u, u + .09, .06, .58, 0, .82, '#4D5661'); b(0, 1.85, 0, .64, .82, .92, '#8A6136'); b(.1, 1.75, .06, .5, .24, .3, '#6C7078'); b(0, 1.85, 0, .05, .92, 1.7, '#5E442F'); for (let u = .14; u < 1.6; u += .27){ const y = 1.1 + r() * .35; b(u, u + .05, .05, .09, y, y + .26, '#9AA0A8'); b(u - .03, u + .08, .05, .1, y + .26, y + .32, '#B8352C'); } b(.3, .62, .18, .46, .92, 1.04, '#8A4A24'); b(1.2, 1.4, .2, .42, .92, 1.1, '#4D5661'); }, firme:[[0, 1.85, 0, .66, .94]], usa:{tipo:'trabalhar', u:.9, v:1.08}},
    balcao:{l:1.9, p:.6, desenhar(b){ b(0, 1.9, .02, .54, 0, .98, '#4C3626'); b(-.02, 1.92, 0, .6, .98, 1.06, '#8A6136'); for (let u = .1; u < 1.7; u += .45) b(u, u + .34, .54, .56, .12, .86, '#5E442F'); b(.2, .5, .18, .42, 1.06, 1.1, '#E9E4D4'); }, firme:[[0, 1.9, 0, .6, 1.06]], usa:{tipo:'atender', u:.95, v:1.0}},
    pneus:{l:.8, p:.8, desenhar(b, r){ const n = 3 + (r() * 3 | 0); for (let j = 0; j < n; j++){ b(.04, .76, .04, .76, j * .22, j * .22 + .19, '#1B1C1F'); b(.26, .54, .26, .54, j * .22 + .19, j * .22 + .205, '#8B9097'); } }, firme:[[0, .8, 0, .8, .95]]},
    caixotes:{l:1, p:.7, desenhar(b, r){ b(0, .55, .04, .6, 0, .5, '#8A6136'); b(.6, .98, .1, .52, 0, .38, '#AD8150'); b(.08, .48, .12, .5, .5, .86, '#6E4B2C'); if (r() < .6) b(.64, .92, .16, .46, .38, .62, '#8A6136'); }, firme:[[0, 1, 0, .7, .86]]},
    tambor:{l:.62, p:.62, desenhar(b, r){ const c = ['#2F4E6E', '#8A4A24', '#26262A', '#4B7A3A'][r() * 4 | 0]; b(.05, .57, .05, .57, 0, .88, c); for (const y of [.2, .6]) b(.035, .585, .035, .585, y, y + .06, '#9AA0A8'); b(.2, .42, .2, .42, .88, .9, '#17171A'); }, firme:[[0, .62, 0, .62, .9]]},
    remedios:{l:.85, p:.4, alto:1.75, desenhar(b, r){ b(0, .85, 0, .36, .6, 1.75, '#E9E7DD'); b(.34, .51, .36, .38, .98, 1.42, '#B8352C'); b(.22, .63, .36, .382, 1.12, 1.28, '#B8352C'); for (let u = .08; u < .7; u += .16) b(u, u + .09, .1, .24, 1.75, 1.85 + r() * .08, r() < .5 ? '#8A5A24' : '#3FBF75'); b(.06, .12, 0, .3, 0, .6, '#9AA0A8'); b(.73, .79, 0, .3, 0, .6, '#9AA0A8'); }, firme:[[0, .85, 0, .4, 1.75]], usa:{tipo:'arrumar', u:.42, v:.85}},
    posto:{l:.9, p:.6, desenhar(b){ b(.2, .7, .1, .45, 0, .42, '#4C3626'); b(.18, .72, .08, .47, .42, .48, '#6E4B2C'); b(0, .9, 0, .04, 1.2, 1.8, '#2B3038'); b(.1, .8, .04, .05, 1.28, 1.72, '#8FADB3'); }, usa:{tipo:'vigiar', u:.45, v:.95, deCostas:true}},
    radio_mesa:{l:1.1, p:.6, desenhar(b){ for (const u of [.04, .98]) b(u, u + .08, .06, .52, 0, .72, '#4C3626'); b(0, 1.1, 0, .58, .72, .8, '#8A6136'); b(.2, .72, .1, .36, .8, 1.08, '#2F3A2A'); b(.28, .46, .36, .375, .9, 1.0, '#8FD06A'); b(.62, .66, .14, .18, 1.08, 1.5, '#9AA0A8'); }, firme:[[0, 1.1, 0, .6, .8]], usa:{tipo:'radio', u:.55, v:1.0}},
  };
  /* peças que ficam no meio do cômodo: mesa com bancos, mesa do mapa e a cadeira do chefe */
  const CENTRAIS = {
    mesa:{l:1.7, p:1.7, montar(b, senta){ for (const x of [.14, 1.46]) for (const z of [.62, .98]) b(x, x + .1, z, z + .1, 0, .7, '#4C3626'); b(.05, 1.65, .52, 1.18, .7, .78, '#8A6136'); for (const z of [.08, 1.38]){ b(.12, 1.58, z, z + .24, .38, .45, '#6E4B2C'); for (const x of [.2, 1.4]) b(x, x + .08, z + .06, z + .18, 0, .38, '#4C3626'); }
        for (const [x, z, c] of [[.4, .66, '#DDE3E6'], [1.0, .86, '#C9A23A'], [1.3, .62, '#B8352C']]) b(x, x + .16, z, z + .16, .78, .83, c);
        senta(.55, .2, 0, 'comer'); senta(1.15, .2, 0, 'comer'); senta(.55, 1.5, Math.PI, 'comer'); senta(1.15, 1.5, Math.PI, 'comer'); }, firme:[.05, 1.65, .52, 1.18, .78]},
    mesa_mapa:{l:1.8, p:1.8, montar(b, senta, usa){ for (const x of [.2, 1.5]) for (const z of [.55, 1.15]) b(x, x + .1, z, z + .1, 0, .8, '#4C3626'); b(.1, 1.7, .45, 1.35, .8, .9, '#5E3A22'); b(.28, 1.52, .56, 1.24, .9, .906, '#DCCB9C'); b(.5, .8, .72, .76, .906, .912, '#B8352C'); b(1.0, 1.05, .7, 1.1, .906, .912, '#3A6EA5'); for (const [x, z] of [[.62, .96], [1.2, .78], [.9, 1.1]]) b(x, x + .07, z, z + .07, .912, 1.0, '#F2C230'); usa(.9, .08, 0, 'planejar'); usa(.9, 1.72, Math.PI, 'planejar'); }, firme:[.1, 1.7, .45, 1.35, .9]},
    trono:{l:1.6, p:1.4, montar(b, senta){ b(.05, 1.55, .05, 1.35, 0, .1, '#5E442F'); b(.45, 1.15, .4, 1.0, .1, .52, '#6E2F2A'); b(.4, 1.2, 1.0, 1.18, .1, 1.5, '#4C1F1C'); b(.55, 1.05, .995, 1.0, .75, 1.3, '#F2C230'); for (const x of [.34, 1.15]) b(x, x + .11, .42, 1.0, .52, .7, '#4C1F1C'); senta(.8, .55, Math.PI, 'comandar'); }, firme:null},
  };

  /* o que vai em cada cômodo: nas paredes (na ordem de importância) e no meio */
  const MOBILIA = {
    sala:{paredes:['sofa', 'prateleira', 'caixotes', 'radio_mesa'], meio:'mesa'},
    salao:{paredes:['posto', 'sofa', 'estante_armas', 'radio_mesa', 'tambor', 'posto'], meio:['trono', 'mesa_mapa']},
    quarto:{paredes:['cama', 'armario', 'bau', 'caixotes'], bau:'roupa'},
    quarto_chefe:{paredes:['cama', 'armario', 'cofre', 'sofa', 'radio_mesa'], bau:'chefe'},
    dormitorio:{paredes:['beliche', 'cama', 'beliche', 'cama', 'armario', 'bau'], bau:'roupa'},
    cozinha:{paredes:['fogao', 'pia', 'geladeira', 'prateleira', 'tambor'], bau:null},
    refeitorio:{paredes:['prateleira', 'tambor', 'caixotes'], meio:['mesa', 'mesa']},
    banheiro:{paredes:['privada', 'lavatorio']},
    despensa:{paredes:['prateleira', 'bau', 'prateleira', 'tambor', 'caixotes'], bau:'comida'},
    deposito:{paredes:['bau', 'caixotes', 'prateleira', 'tambor', 'pneus'], bau:'ferramentas'},
    deposito_remedio:{paredes:['remedios', 'bau', 'prateleira'], bau:'remedio'},
    enfermaria:{paredes:['maca', 'maca', 'remedios', 'lavatorio', 'maca', 'armario']},
    balcao:{paredes:['balcao', 'posto', 'prateleira', 'tambor']},
    arsenal:{paredes:['cofre', 'estante_armas', 'estante_armas', 'cofre', 'caixotes'], bau:'armas'},
    armeiro:{paredes:['bancada', 'estante_armas', 'prateleira']},
    oficina:{paredes:['bancada', 'pneus', 'bancada', 'tambor', 'bau', 'prateleira', 'pneus'], bau:'ferramentas'},
    loja:{paredes:['balcao', 'prateleira', 'prateleira', 'caixotes'], meio:null},
    guarda:{paredes:['beliche', 'posto', 'estante_armas', 'tambor', 'bau'], bau:'ferramentas'},
    mirante:{paredes:['posto', 'posto', 'caixotes', 'radio_mesa', 'bau'], bau:'ferramentas'},
  };

  /* ---------------------------------------------------------------- a construção em branco */
  function nova(tipo, w, d, estilo){
    return {tipo, nome:TIPOS[tipo].nome, w, d, estilo, andares:TIPOS[tipo].andares || 1, salas:[], blocos:[], solidos:[], vaos:[], pontos:[], baus:[]};
  }
  /* um móvel com desenho detalhado (moveis-detalhados.js): o desenho simples roda sem pintar, só para gastar os mesmos
     sorteios (a mesma semente continua dando a mesma planta), e o detalhe usa um sorteio próprio, preso ao lugar */
  const pintarMovel = (m, b, r, x, y, z) => {
    if (!m.detalhar) return m.desenhar(b, r);
    m.desenhar(() => {}, r);
    let h = (Math.round(x * 97) * 73856093 ^ Math.round(y * 97) * 19349663 ^ Math.round(z * 97) * 83492791) >>> 0 || 7;
    m.detalhar(b, () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; });
  };
  const bloco = (B, x0, x1, y0, y1, z0, z1, cor, camada = 'base') => { if (x1 - x0 > .002 && y1 - y0 > .002 && z1 - z0 > .002) B.blocos.push([x0, x1, y0, y1, z0, z1, cor, camada]); };
  const firme = (B, x0, x1, y0, y1, z0, z1, motivo = 'é parede') => B.solidos.push({x0, x1, y0, y1, z0, z1, motivo});

  /* ---------------------------------------------------------------- uma parede com os vãos
     eixo 'x' = corre ao longo de X, na posição z = linha. vaos = [{tipo, c, l, sill, h}] */
  function parede(B, o){
    const {eixo, linha, a, b, y0, alt, esp, vaos = [], fora = 0, camada = 'base', cor, estilo} = o;
    const caixa = (p, q, ya, yb, mot) => {
      const [x0, x1, z0, z1] = eixo === 'x' ? [p, q, linha - esp / 2, linha + esp / 2] : [linha - esp / 2, linha + esp / 2, p, q];
      bloco(B, x0, x1, ya, yb, z0, z1, cor, camada); firme(B, x0, x1, ya, yb, z0, z1, mot);
    };
    /* o acabamento do lado de fora: um fio mais saliente que a parede, nunca no mesmo plano */
    const enfeite = (p, q, ya, yb, c, sai) => {
      if (!fora) return;
      const f0 = linha + fora * esp / 2, f1 = f0 + fora * sai, [m0, m1] = f0 < f1 ? [f0, f1] : [f1, f0];
      if (eixo === 'x') bloco(B, p, q, ya, yb, m0, m1, c, camada); else bloco(B, m0, m1, ya, yb, p, q, c, camada);
    };
    const acabamento = (p, q, ya, yb) => {
      if (!fora || !estilo || q - p < .12) return;
      if (ya < y0 + .05) enfeite(p, q, ya, Math.min(yb, ya + .32), estilo.base, .022);
      if (estilo.relevo === 'tijolo') for (let y = y0 + .52; y < yb - .02; y += .26){ if (y > ya + .02) enfeite(p, q, y, y + .022, estilo.rejunte, .008); }
      if (estilo.relevo === 'madeira') for (let u = p + .26; u < q - .05; u += .34) enfeite(u, u + .03, Math.max(ya, y0 + .34), yb, estilo.rejunte, .012);
      if (estilo.relevo === 'chapa') for (let u = p + .14; u < q - .1; u += .42) enfeite(u, u + .1, Math.max(ya, y0 + .34), yb, estilo.rejunte, .016);
    };
    let ponto = a;
    for (const v of [...vaos].sort((p, q) => p.c - q.c)){
      const p = v.c - v.l / 2, q = v.c + v.l / 2;
      if (p - ponto > .01){ caixa(ponto, p, y0, y0 + alt); acabamento(ponto, p, y0, y0 + alt); }
      const sill = v.tipo === 'porta' ? 0 : v.sill, topo = v.tipo === 'porta' ? 2.2 : v.sill + v.h;
      if (sill > .01){ caixa(p, q, y0, y0 + sill, 'é uma janela'); acabamento(p, q, y0, y0 + sill); }
      if (alt - topo > .01) caixa(p, q, y0 + topo, y0 + alt);
      /* a estrutura: nas janelas de fora, grade ou veneziana; nas portas, o degrau, a verga e a luminária */
      if (fora && v.tipo === 'janela' && v.l > .5){
        const hy = y0 + sill, alto = topo - sill, tipo = Math.abs(Math.round((linha + v.c) * 7)) % 3;
        if (tipo === 2){ for (const s of [-1, 1]){ const a = s < 0 ? p - .06 - v.l * .42 : q + .06, z_ = a + v.l * .42;
            if (a > ponto + .02 || s > 0){ if (a >= o.a + .02 && z_ <= b - .02){ enfeite(a, z_, hy + .02, hy + alto - .02, '#5E442F', .034); for (let y = hy + .1; y < hy + alto - .08; y += .12) enfeite(a + .04, z_ - .04, y, y + .035, '#8A6136', .05); } } } }
        else { const n = Math.max(2, Math.round(v.l / .22));
          for (let i = 1; i < n; i++){ const a = p + v.l * i / n; enfeite(a - .012, a + .012, hy + .01, hy + alto - .01, '#3A3D45', .052); }
          for (const y of tipo ? [hy + alto * .5] : [hy + .12, hy + alto - .14]) enfeite(p + .004, q - .004, y, y + .024, '#2B2D31', .06); }
        enfeite(p - .1, q + .1, y0 + topo + .06, y0 + topo + .11, '#BDB6A2', .1);                                  /* a pingadeira */
      }
      if (fora && v.tipo === 'porta' && y0 < .05){
        enfeite(p - .16, q + .16, y0, y0 + .05, '#8C887C', .36); enfeite(p - .08, q + .08, y0 + .05, y0 + .09, '#A29D90', .2);        /* o degrau em dois níveis */
        enfeite(p - .2, q + .2, y0 + topo + .12, y0 + topo + .17, '#5E442F', .42);                                              /* o beiral da porta */
        const luz_ = q + .14; if (luz_ + .1 < b){ enfeite(luz_, luz_ + .09, y0 + 1.82, y0 + 2.02, '#2B2D31', .05); enfeite(luz_ + .015, luz_ + .075, y0 + 1.85, y0 + 1.98, '#E8C14A', .07); }
        const caixa_ = p - .42; if (caixa_ > o.a + .05){ enfeite(caixa_, caixa_ + .24, y0 + 1.15, y0 + 1.46, '#9AA0A8', .06); enfeite(caixa_ + .05, caixa_ + .19, y0 + 1.22, y0 + 1.38, '#26262A', .072); }   /* o quadro de luz */
      }
      /* a moldura do vão */
      if (fora){ enfeite(p - .06, p, y0 + sill, y0 + topo + .06, '#E3DCC8', .03); enfeite(q, q + .06, y0 + sill, y0 + topo + .06, '#E3DCC8', .03); enfeite(p, q, y0 + topo, y0 + topo + .06, '#E3DCC8', .03); if (v.tipo === 'janela') enfeite(p - .06, q + .06, y0 + sill - .07, y0 + sill, '#E3DCC8', .075); }
      B.vaos.push({tipo:v.tipo, eixo, linha, c:v.c, l:v.l, sill, h:v.tipo === 'porta' ? 2.14 : v.h, y:y0, esp, nx:eixo === 'z' ? fora || -1 : 0, nz:eixo === 'x' ? fora || -1 : 0, externo:!!fora, inicio:v.inicio || null});
      ponto = q;
    }
    if (b - ponto > .01){ caixa(ponto, b, y0, y0 + alt); acabamento(ponto, b, y0, y0 + alt); }
  }

  /* ---------------------------------------------------------------- dividir em cômodos */
  const cruza = (r, R, folga = 0) => r.x0 < R.x1 + folga && r.x1 > R.x0 - folga && r.z0 < R.z1 + folga && r.z1 > R.z0 - folga;
  /* divide o retângulo entre os cômodos pedidos. fixos = áreas que nenhuma parede pode atravessar (a escada) */
  function dividir(r, area, comodos, fixos, salas, paredes){
    if (comodos.length === 1){ salas.push({...area, tipo:comodos[0]}); return; }
    const pesos = comodos.map(c => COMODOS[c].peso), total = pesos.reduce((s, v) => s + v, 0);
    /* separa em dois grupos de peso parecido */
    let k = 1, soma = pesos[0];
    while (k < comodos.length - 1 && soma + pesos[k] / 2 < total / 2) soma += pesos[k++];
    const A = comodos.slice(0, k), C = comodos.slice(k), minA = Math.max(...A.map(c => COMODOS[c].min)), minC = Math.max(...C.map(c => COMODOS[c].min));
    const lx = area.x1 - area.x0, lz = area.z1 - area.z0, ordem = lx >= lz ? ['x', 'z'] : ['z', 'x'];
    for (const eixo of ordem){
      const ini = area[eixo + '0'], fim = area[eixo + '1'], vai = r() < .5;
      const [g1, g2, m1, m2, s1] = vai ? [A, C, minA, minC, soma] : [C, A, minC, minA, total - soma];
      if (fim - ini < m1 + m2 + t) continue;
      const ideal = ini + (fim - ini) * s1 / total + (r() - .5) * .7;
      const tentativas = [ideal, ...[.25, -.25, .55, -.55, .9, -.9, 1.3, -1.3].map(v => ideal + v)];
      for (let s of tentativas){
        s = Math.min(Math.max(s, ini + m1 + t / 2), fim - m2 - t / 2);
        if (fixos.some(F => s > F[eixo + '0'] - .75 && s < F[eixo + '1'] + .75 && cruza(F, area))) continue;
        const um = {...area, [eixo + '1']:s - t / 2}, dois = {...area, [eixo + '0']:s + t / 2};
        /* a parede: corre no outro eixo */
        paredes.push({eixo:eixo === 'x' ? 'z' : 'x', linha:s, a:eixo === 'x' ? area.z0 : area.x0, b:eixo === 'x' ? area.z1 : area.x1});
        dividir(r, um, g1, fixos, salas, paredes); dividir(r, dois, g2, fixos, salas, paredes);
        return;
      }
    }
    /* não coube: fica um cômodo a menos */
    dividir(r, area, comodos.slice(0, -1), fixos, salas, paredes);
  }
  /* uma porta em cada parede de dentro, num trecho em que nenhuma outra parede encosta */
  function portasDeDentro(r, paredes, fixos){
    for (const p of paredes){
      const encostam = paredes.filter(q => q !== p && q.eixo !== p.eixo && q.linha > p.a - .01 && q.linha < p.b + .01 && (Math.abs(q.a - p.linha) < t && q.b > p.linha || Math.abs(q.b - p.linha) < t && q.a < p.linha)).map(q => q.linha).sort((a, b) => a - b);
      const cortes = [p.a, ...encostam, p.b];
      let trechos = [];
      for (let i = 0; i + 1 < cortes.length; i++) trechos.push([cortes[i] + (i ? t / 2 : 0), cortes[i + 1] - (i + 2 < cortes.length ? t / 2 : 0)]);
      /* não abre porta de frente para a escada */
      const livres = trechos.filter(([a, b]) => b - a >= 1.14 && !fixos.some(F => { const ret = p.eixo === 'x' ? {x0:a, x1:b, z0:p.linha - .8, z1:p.linha + .8} : {x0:p.linha - .8, x1:p.linha + .8, z0:a, z1:b}; return cruza(ret, F) && b - a < 2.4; }));
      const maior = lista => [...lista].sort((a, b) => b[1] - b[0] - (a[1] - a[0]))[0];
      const escolha = maior(livres) || maior(trechos.filter(([a, b]) => b - a >= 1.02)) || maior(trechos.filter(([a, b]) => b - a >= .84));
      if (!escolha) continue;
      const [a, b] = escolha, l = Math.min(1, b - a - .04), c = a + l / 2 + .02 + r() * Math.max(0, b - a - l - .04);
      p.vaos = [{tipo:'porta', c, l, inicio:{aberta:r() < .35}}];
    }
  }

  /* ---------------------------------------------------------------- as paredes de fora: porta da frente e janelas */
  const PRIMEIRA = ['sala', 'salao', 'refeitorio', 'balcao', 'enfermaria', 'oficina', 'loja', 'dormitorio', 'quarto', 'guarda', 'cozinha'];
  const LADOS = {
    frente:{eixo:'x', fora:-1, de:(B) => [-B.w / 2, B.w / 2], linha:B => -B.d / 2 + T / 2, toca:(s, I) => s.z0 < I.z0 + .02, vao:s => [s.x0, s.x1]},
    fundo:{eixo:'x', fora:1, de:(B) => [-B.w / 2, B.w / 2], linha:B => B.d / 2 - T / 2, toca:(s, I) => s.z1 > I.z1 - .02, vao:s => [s.x0, s.x1]},
    esquerda:{eixo:'z', fora:-1, de:(B) => [-B.d / 2 + T, B.d / 2 - T], linha:B => -B.w / 2 + T / 2, toca:(s, I) => s.x0 < I.x0 + .02, vao:s => [s.z0, s.z1]},
    direita:{eixo:'z', fora:1, de:(B) => [-B.d / 2 + T, B.d / 2 - T], linha:B => B.w / 2 - T / 2, toca:(s, I) => s.x1 > I.x1 - .02, vao:s => [s.z0, s.z1]},
  };
  function paredesDeFora(B, r, I, salas, y0, alt, camada, terreo, fixos){
    const est = ESTILOS[B.estilo], porLado = {frente:[], fundo:[], esquerda:[], direita:[]};
    if (terreo){
      const naFrente = salas.filter(s => LADOS.frente.toca(s, I) && s.x1 - s.x0 >= 1.3);
      const s = naFrente.sort((a, b) => (PRIMEIRA.indexOf(a.tipo) + 1 || 99) - (PRIMEIRA.indexOf(b.tipo) + 1 || 99))[0] || salas[0];
      const l = B.tipo === 'oficina' || B.tipo === 'comando' ? 1.3 : 1.05, folga = Math.max(0, s.x1 - s.x0 - l - .3);
      porLado.frente.push({tipo:'porta', c:s.x0 + .15 + l / 2 + r() * folga, l, inicio:{aberta:r() < .3}});
      /* casa grande tem saída nos fundos */
      if ((B.tipo === 'comando' || B.tipo === 'predio' || B.tipo === 'cozinha') || r() < .25){
        const atras = salas.filter(o => o !== s && LADOS.fundo.toca(o, I) && o.x1 - o.x0 >= 1.4 && o.tipo !== 'banheiro' && o.tipo !== 'arsenal' && !fixos.some(F => cruza({...o, z0:o.z1 - 1}, F)))[0];
        if (atras && B.tipo !== 'armas') porLado.fundo.push({tipo:'porta', c:(atras.x0 + atras.x1) / 2, l:1, inicio:{}});
      }
    }
    for (const [nome, L] of Object.entries(LADOS)){
      for (const s of salas.filter(s => L.toca(s, I))){
        const [a, b] = L.vao(s), pequena = s.tipo === 'banheiro' || s.tipo === 'arsenal' || s.tipo === 'despensa' || s.tipo === 'deposito' || s.tipo === 'deposito_remedio';
        if (b - a < 1.4) continue;
        /* a casa de armas tem poucas janelas; o arsenal, só uma fresta no alto */
        if (s.tipo === 'arsenal' && r() < .5) continue;
        if (B.tipo === 'armas' && nome !== 'frente' && r() < .6) continue;
        const quantas = pequena ? 1 : Math.max(1, Math.floor((b - a) / 2.5));
        for (let i = 0; i < quantas; i++){
          if (r() < (nome === 'frente' ? .05 : .22)) continue;
          const parte = (b - a) / quantas, l = pequena ? .6 : Math.min(parte - .45, r() < .3 ? 1.35 : .95), c = a + parte * (i + .5);
          if (l < .55 || porLado[nome].some(v => Math.abs(v.c - c) < (v.l + l) / 2 + .2)) continue;
          if (fixos.some(F => nome === 'fundo' && c > F.x0 - .3 && c < F.x1 + .3 && B.d / 2 - T - .1 < F.z1 && terreo)) continue;
          porLado[nome].push({tipo:'janela', c, l, sill:pequena ? 1.55 : .9, h:pequena ? .45 : 1.05, inicio:{}});
        }
      }
      parede(B, {eixo:L.eixo, linha:L.linha(B), a:L.de(B)[0], b:L.de(B)[1], y0, alt, esp:T, vaos:porLado[nome], fora:L.fora, camada, cor:est.parede, estilo:est});
    }
  }

  /* ---------------------------------------------------------------- mobiliar */
  const PAREDES_DO_COMODO = {
    N:(s, u, v) => [s.x1 - u, s.z1 - v], S:(s, u, v) => [s.x0 + u, s.z0 + v],
    L:(s, u, v) => [s.x1 - v, s.z0 + u], O:(s, u, v) => [s.x0 + v, s.z1 - u],
  };
  /* para que lado fica a parede, visto de quem usa o móvel (rumo 0 = +z) */
  const OLHAR = {N:0, S:Math.PI, L:Math.PI / 2, O:-Math.PI / 2};
  const retDe = (s, lado, u0, u1, v0, v1) => { const f = PAREDES_DO_COMODO[lado], [ax, az] = f(s, u0, v0), [bx, bz] = f(s, u1, v1); return {x0:Math.min(ax, bx), x1:Math.max(ax, bx), z0:Math.min(az, bz), z1:Math.max(az, bz)}; };
  /* o que não pode ser tampado: a passagem na frente de cada porta, dos dois lados */
  function passagens(B, y0){
    return B.vaos.filter(v => v.tipo === 'porta' && Math.abs(v.y - y0) < .1).map(v => v.eixo === 'x' ? {x0:v.c - v.l / 2 - .05, x1:v.c + v.l / 2 + .05, z0:v.linha - 1.05, z1:v.linha + 1.05} : {x0:v.linha - 1.05, x1:v.linha + 1.05, z0:v.c - v.l / 2 - .05, z1:v.c + v.l / 2 + .05});
  }
  const janelaNaParede = (B, s, lado, a, c, y0) => B.vaos.some(v => v.tipo === 'janela' && Math.abs(v.y - y0) < .1 && (() => { const ret = retDe(s, lado, a, c, -T - .05, .05); return v.eixo === 'x' ? v.linha > ret.z0 - .02 && v.linha < ret.z1 + .02 && v.c + v.l / 2 > ret.x0 && v.c - v.l / 2 < ret.x1 : v.linha > ret.x0 - .02 && v.linha < ret.x1 + .02 && v.c + v.l / 2 > ret.z0 && v.c - v.l / 2 < ret.z1; })());

  /* dá para ir de todas as portas do cômodo a todos os lugares de uso? firmes = [{x0,x1,z0,z1}] já postos */
  function passagemLivre(B, s, y0, firmes, alvos){
    const G = .1, F = .29, nx = Math.max(1, Math.floor((s.x1 - s.x0) / G)), nz = Math.max(1, Math.floor((s.z1 - s.z0) / G));
    const cheio = new Uint8Array(nx * nz);
    for (const k of firmes){
      const i0 = Math.max(0, Math.ceil((k.x0 - F - s.x0) / G - .5)), i1 = Math.min(nx - 1, Math.floor((k.x1 + F - s.x0) / G - .5));
      const j0 = Math.max(0, Math.ceil((k.z0 - F - s.z0) / G - .5)), j1 = Math.min(nz - 1, Math.floor((k.z1 + F - s.z0) / G - .5));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) cheio[j * nx + i] = 1;
    }
    /* rente à parede ninguém passa */
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++){ const x = (i + .5) * G, z = (j + .5) * G; if (x < .22 || z < .22 || x > s.x1 - s.x0 - .22 || z > s.z1 - s.z0 - .22) cheio[j * nx + i] = 1; }
    const celula = (x, z) => Math.min(nz - 1, Math.max(0, Math.floor((z - s.z0) / G))) * nx + Math.min(nx - 1, Math.max(0, Math.floor((x - s.x0) / G)));
    const perto = (x, z) => { const lista = []; for (let a = -.3; a <= .31; a += .1) for (let b = -.3; b <= .31; b += .1){ const px = x + a, pz = z + b; if (px > s.x0 && px < s.x1 && pz > s.z0 && pz < s.z1){ const c = celula(px, pz); if (!cheio[c]) lista.push(c); } } return lista; };
    const pontos = [];
    for (const v of B.vaos){
      if (v.tipo !== 'porta' || Math.abs(v.y - y0) > .1) continue;
      const a = v.eixo === 'x' ? s.x0 : s.z0, b = v.eixo === 'x' ? s.x1 : s.z1, p = v.eixo === 'x' ? s.z0 : s.x0, q = v.eixo === 'x' ? s.z1 : s.x1;
      if (v.c < a || v.c > b) continue;
      const lado = Math.abs(v.linha - p) < .2 ? 1 : Math.abs(v.linha - q) < .2 ? -1 : 0; if (!lado) continue;
      const dentro = (lado > 0 ? p : q) + lado * .32;
      pontos.push(v.eixo === 'x' ? [v.c, dentro] : [dentro, v.c]);
    }
    pontos.push(...alvos);
    if (pontos.length < 2) return true;
    const grupos = pontos.map(([x, z]) => perto(x, z));
    if (grupos.some(g => !g.length)) return false;
    const visto = new Uint8Array(nx * nz), fila = [grupos[0][0]]; visto[grupos[0][0]] = 1;
    while (fila.length){
      const i = fila.pop(), x = i % nx, z = (i / nx) | 0;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const p = x + a, q = z + b; if (p < 0 || q < 0 || p >= nx || q >= nz) continue; const j = q * nx + p; if (!visto[j] && !cheio[j]){ visto[j] = 1; fila.push(j); } }
    }
    return grupos.every(g => g.some(c => visto[c]));
  }

  function mobiliar(B, r, s, y0, camada, ocupados, bloqueios){
    const M = MOBILIA[s.tipo]; if (!M) return;
    const proibido = [...passagens(B, y0), ...bloqueios];
    const serve = ret => ret.x0 >= s.x0 - .005 && ret.x1 <= s.x1 + .005 && ret.z0 >= s.z0 - .005 && ret.z1 <= s.z1 + .005 && !proibido.some(p => cruza(ret, p)) && !ocupados.some(p => cruza(ret, p.ret, -.001));
    const ponto = (tipo, x, z, rumo, mais = {}) => B.pontos.push({tipo, x, z, y:y0, rumo, sala:s.tipo, ...mais});
    /* o que já segura o corpo neste cômodo (a escada) e os lugares que precisam continuar alcançáveis */
    const firmes = B.solidos.filter(k => k.y0 < y0 + 1.2 && k.y1 > y0 + .45 && cruza(k, s) && k.motivo === 'é a escada').map(k => ({x0:k.x0, x1:k.x1, z0:k.z0, z1:k.z1})), alvos = [];
    /* o que fica no meio vem antes: precisa do espaço livre em volta */
    const centrais = (Array.isArray(M.meio) ? M.meio : [M.meio]).filter(Boolean);
    centrais.forEach((nome, i) => {
      const C = CENTRAIS[nome], lx = s.x1 - s.x0, lz = s.z1 - s.z0;
      const cx = s.x0 + lx * (centrais.length > 1 && lx >= lz ? (i + .5) / centrais.length : .5), cz = s.z0 + lz * (centrais.length > 1 && lz > lx ? (i + .5) / centrais.length : nome === 'trono' ? .72 : .5);
      for (const [dx, dz] of [[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5], [.9, .5], [-.9, -.5]]){
        const ret = {x0:cx + dx - C.l / 2, x1:cx + dx + C.l / 2, z0:cz + dz - C.p / 2, z1:cz + dz + C.p / 2};
        if (!serve(ret)) continue;
        const caixaDela = C.firme ? {x0:ret.x0 + C.firme[0], x1:ret.x0 + C.firme[1], z0:ret.z0 + C.firme[2], z1:ret.z0 + C.firme[3]} : null;
        if (caixaDela){ if (!passagemLivre(B, s, y0, [...firmes, caixaDela], alvos)) continue; firmes.push(caixaDela); }
        const b = (u0, u1, v0, v1, ya, yb, cor) => bloco(B, ret.x0 + u0, ret.x0 + u1, y0 + ya, y0 + yb, ret.z0 + v0, ret.z0 + v1, cor, camada);
        C.montar(b, (u, v, rumo, tipo) => ponto(tipo, ret.x0 + u, ret.z0 + v, rumo, {sentado:true, chega:{x:ret.x0 + u, z:ret.z0 + v}}), (u, v, rumo, tipo) => ponto(tipo, ret.x0 + u, ret.z0 + v, rumo));
        if (C.firme){ const [u0, u1, v0, v1, h] = C.firme; firme(B, ret.x0 + u0, ret.x0 + u1, y0, y0 + h, ret.z0 + v0, ret.z0 + v1, 'é uma mesa'); }
        ocupados.push({ret});
        return;
      }
    });
    let usados = 0;
    for (const nome of M.paredes){
      const m = MOVEIS[nome];
      if (usados >= 6) break;
      const lados = ['N', 'S', 'L', 'O'].map(l => [l, r()]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
      let posto = false;
      for (const lado of lados){
        if (posto) break;
        const comp = lado === 'N' || lado === 'S' ? s.x1 - s.x0 : s.z1 - s.z0, folga = comp - m.l;
        if (folga < -.001) continue;
        const passos = Math.max(1, Math.ceil(folga / .3)), comeco = r() < .5 ? 0 : passos;
        for (let i = 0; i <= passos && !posto; i++){
          const u = Math.min(folga, Math.max(0, folga * ((comeco ? passos - i : i) / passos)));
          const ret = retDe(s, lado, u, u + m.l, 0, m.p);
          if (!serve(ret)) continue;
          if ((m.alto || 0) > 1.3 && janelaNaParede(B, s, lado, u, u + m.l, y0)) continue;
          /* precisa sobrar lugar para alguém ficar na frente */
          let frente = null;
          if (m.usa && !m.usa.sentado){
            frente = retDe(s, lado, m.usa.u - .28, m.usa.u + .28, m.usa.v - .28, m.usa.v + .28);
            if (frente.x0 < s.x0 - .02 || frente.x1 > s.x1 + .02 || frente.z0 < s.z0 - .02 || frente.z1 > s.z1 + .02 || ocupados.some(p => !p.frente && cruza(frente, p.ret, -.02))) continue;
          }
          if (ocupados.some(p => p.frente && cruza(ret, p.ret, -.02))) continue;
          const novas = (m.firme || []).filter(f => f[4] > .45).map(([u0, u1, v0, v1]) => retDe(s, lado, u + u0, u + u1, v0, v1));
          const novosAlvos = [];
          if (m.usa){ const [x, z] = PAREDES_DO_COMODO[lado](s, u + m.usa.u, m.usa.sentado ? m.p + .25 : m.usa.v); novosAlvos.push([x, z]); }
          if (m.bau){ const [x, z] = PAREDES_DO_COMODO[lado](s, u + m.l / 2, m.p + .3); novosAlvos.push([x, z]); }
          for (const a of m.senta || []){ const [x, z] = PAREDES_DO_COMODO[lado](s, u + a.u, m.p + .35); novosAlvos.push([x, z]); }
          if (!passagemLivre(B, s, y0, [...firmes, ...novas], [...alvos, ...novosAlvos])) continue;
          firmes.push(...novas); alvos.push(...novosAlvos);
          const b = (u0, u1, v0, v1, ya, yb, cor) => { const q = retDe(s, lado, u + u0, u + u1, v0, v1); bloco(B, q.x0, q.x1, y0 + ya, y0 + yb, q.z0, q.z1, cor, camada); };
          { const q = retDe(s, lado, u, u + m.l, 0, m.p); pintarMovel(m, b, r, q.x0, y0, q.z0); }
          for (const [u0, u1, v0, v1, h] of m.firme || []){ const q = retDe(s, lado, u + u0, u + u1, v0, v1); firme(B, q.x0, q.x1, y0, y0 + h, q.z0, q.z1, 'é um móvel'); }
          const em = (du, dv) => PAREDES_DO_COMODO[lado](s, u + du, dv);
          if (m.usa){
            const [x, z] = em(m.usa.u, m.usa.v), mais = {};
            if (m.deita){
              const [dx, dz] = em(m.deita.u, m.deita.v), [px, pz] = em(m.deita.u - 1, m.deita.v);
              mais.deita = {x:dx, z:dz, y:y0 + m.deita.y, rumo:Math.atan2(dx - px, dz - pz)};     /* os pés aqui, a cabeça para o travesseiro */
            }
            if (m.usa.sentado){ mais.sentado = true; const [cx_, cz_] = em(m.usa.u, m.p + .25); mais.chega = {x:cx_, z:cz_}; }
            ponto(m.usa.tipo, x, z, OLHAR[lado] + (m.usa.deCostas || m.usa.sentado ? Math.PI : 0), mais);
          }
          for (const a of m.senta || []){ const [x, z] = em(a.u, a.v), [fx, fz] = em(a.u, m.p + .5); ponto('descansar', x, z, OLHAR[lado] + Math.PI, {sentado:true, chega:{x:fx, z:fz}}); }
          if (m.bau){ const [x, z] = em(m.l / 2, m.p / 2); B.baus.push({tipo:M.bau || 'ferramentas', x, z, y:y0}); }
          ocupados.push({ret}); if (frente) ocupados.push({ret:frente, frente:true});
          posto = true; usados++;
        }
      }
    }
  }

  /* ---------------------------------------------------------------- o telhado */
  function telhado(B, y){
    const e = ESTILOS[B.estilo], hw = B.w / 2, hd = B.d / 2;
    if (e.teto === 'laje'){
      bloco(B, -hw - .12, hw + .12, y, y + .14, -hd - .12, hd + .12, e.telha, 'teto');
      for (const [x0, x1, z0, z1] of [[-hw - .12, hw + .12, -hd - .12, -hd + .08], [-hw - .12, hw + .12, hd - .08, hd + .12], [-hw - .12, -hw + .08, -hd + .08, hd - .08], [hw - .08, hw + .12, -hd + .08, hd - .08]]) bloco(B, x0, x1, y + .14, y + .42, z0, z1, e.telha2, 'teto');
      bloco(B, hw * .25, hw * .25 + .8, y + .26, y + .9, hd * .2, hd * .2 + .8, '#2F4E6E', 'teto');               /* a caixa d'água, sobre pés */
      for (const [a, z] of [[0, 0], [.72, 0], [0, .72], [.72, .72]]) bloco(B, hw * .25 + a, hw * .25 + a + .08, y + .14, y + .26, hd * .2 + z, hd * .2 + z + .08, '#8C887C', 'teto');
      bloco(B, hw * .25 - .04, hw * .25 + .84, y + .9, y + .96, hd * .2 - .04, hd * .2 + .84, '#26415C', 'teto'); bloco(B, hw * .25 + .3, hw * .25 + .5, y + .96, y + 1.01, hd * .2 + .3, hd * .2 + .5, '#1B2F44', 'teto');
      for (const k_ of [.42, .66]) bloco(B, hw * .25 - .012, hw * .25 + .812, y + k_, y + k_ + .035, hd * .2 - .012, hd * .2 + .812, '#26415C', 'teto');
      bloco(B, -hw * .6, -hw * .6 + .05, y + .14, y + 1.25, -hd * .5, -hd * .5 + .05, '#9AA0A8', 'teto'); for (const [alt, larg] of [[1.22, .34], [1.04, .26], [.88, .18]]) bloco(B, -hw * .6 - larg, -hw * .6 + .05 + larg, y + alt, y + alt + .025, -hd * .5 + .01, -hd * .5 + .04, '#9AA0A8', 'teto');
      for (let x = -hw + .3; x < hw - .3; x += 1.3) bloco(B, x, x + .5, y + .14, y + .19, -hd + .2, -hd + .55, '#8C887C', 'teto');
    } else if (e.teto === 'duasAguas'){
      const aoLongoDeX = B.w >= B.d, meio = (aoLongoDeX ? hd : hw) + .3, n = 6;
      for (let i = 0; i < n; i++){
        const k = meio * (1 - i / n), ya = y + i * .2, cor = i % 2 ? e.telha2 : e.telha;
        if (aoLongoDeX) bloco(B, -hw - .18, hw + .18, ya, ya + .2, -k, k, cor, 'teto'); else bloco(B, -k, k, ya, ya + .2, -hd - .18, hd + .18, cor, 'teto');
        /* as fileiras de telha: filetes na beirada de cada degrau */
        const passo_ = .34, comp = aoLongoDeX ? hw + .18 : hd + .18;
        for (let u = -comp + .06; u < comp - .1; u += passo_) for (const s of [-1, 1]){
          const f0 = s * k, f1 = s * (k + .035), [m0, m1] = f0 < f1 ? [f0, f1] : [f1, f0];
          if (aoLongoDeX) bloco(B, u, u + .16, ya + .06, ya + .185, m0, m1, i % 2 ? e.telha : e.telha2, 'teto'); else bloco(B, m0, m1, ya + .06, ya + .185, u, u + .16, i % 2 ? e.telha : e.telha2, 'teto');
        }
      }
      /* a tábua do beiral, a cumeeira, a calha e o cano que desce */
      const topoY = y + n * .2, comp = aoLongoDeX ? hw : hd;
      for (const s of [-1, 1]){
        if (aoLongoDeX){ bloco(B, -hw - .2, hw + .2, y - .07, y - .002, ...[s * (meio - .06), s * (meio + .01)].sort((p, q) => p - q), '#5E442F', 'teto'); bloco(B, -hw - .2, hw + .2, y - .13, y - .072, ...[s * (meio - .01), s * (meio + .08)].sort((p, q) => p - q), '#6C7078', 'teto');
          bloco(B, s * (hw + .14) - .03, s * (hw + .14) + .03, .05, y - .13, ...[s * (meio + .01), s * (meio + .07)].sort((p, q) => p - q), '#6C7078', 'teto'); }
        else { bloco(B, ...[s * (meio - .06), s * (meio + .01)].sort((p, q) => p - q), y - .07, y - .002, -hd - .2, hd + .2, '#5E442F', 'teto'); bloco(B, ...[s * (meio - .01), s * (meio + .08)].sort((p, q) => p - q), y - .13, y - .072, -hd - .2, hd + .2, '#6C7078', 'teto'); }
      }
      if (aoLongoDeX) for (let u = -comp - .18; u < comp + .1; u += .3) bloco(B, u, u + .26, topoY, topoY + .07, -.09, .09, e.telha2, 'teto'); else for (let u = -comp - .18; u < comp + .1; u += .3) bloco(B, -.09, .09, topoY, topoY + .07, u, u + .26, e.telha2, 'teto');
      /* a chaminé e a antena improvisada */
      const cx_ = aoLongoDeX ? hw * .45 : 0, cz_ = aoLongoDeX ? 0 : hd * .45;
      bloco(B, cx_ - .2, cx_ + .2, topoY - .35, topoY + .42, cz_ - .2, cz_ + .2, '#8E4A34', 'teto'); for (let k_ = 0; k_ < 4; k_++) bloco(B, cx_ - .21, cx_ + .21, topoY - .2 + k_ * .16, topoY - .185 + k_ * .16, cz_ - .21, cz_ + .21, '#C9BBA6', 'teto'); bloco(B, cx_ - .25, cx_ + .25, topoY + .42, topoY + .49, cz_ - .25, cz_ + .25, '#6C7078', 'teto');
      bloco(B, -cx_ - .015, -cx_ + .015, topoY, topoY + .9, -cz_ - .015, -cz_ + .015, '#9AA0A8', 'teto'); for (const [alt, larg] of [[.88, .34], [.72, .26], [.58, .18]]) bloco(B, -cx_ - larg, -cx_ + larg, topoY + alt, topoY + alt + .02, -cz_ - .012, -cz_ + .012, '#9AA0A8', 'teto');
    } else {
      const n = Math.max(4, Math.round((B.d + .5) / .9)), fundo = (B.d + .5) / n;
      for (let i = 0; i < n; i++){
        const z0 = -hd - .25 + i * fundo, ya = y + i * (.5 / n);
        bloco(B, -hw - .2, hw + .2, ya, ya + .09, z0, z0 + fundo, i % 2 ? e.telha : e.telha2, 'teto');
        for (let x = -hw; x < hw; x += .8) bloco(B, x, x + .09, ya + .09, ya + .13, z0 + .02, z0 + fundo - .02, e.telha, 'teto');
      }
    }
  }

  /* ---------------------------------------------------------------- tenda e banheiro químico */
  function tenda(B, r){
    const hw = B.w / 2, hd = B.d / 2, lona = ['#6A6F52', '#7A6A4A', '#5C6670', '#74584A'][r() * 4 | 0], lona2 = '#4F5340';
    const pano = (x0, x1, y1, z0, z1) => { bloco(B, x0, x1, 0, y1, z0, z1, lona); firme(B, x0, x1, 0, y1, z0, z1, 'é a lona da tenda'); };
    pano(-hw, hw, 1.75, hd - .08, hd); pano(-hw, -hw + .08, 1.45, -hd + .3, hd - .08); pano(hw - .08, hw, 1.45, -hd + .3, hd - .08);
    for (const x of [-hw, hw - .1]){ bloco(B, x, x + .1, 0, 1.9, -hd, -hd + .1, '#6E4B2C'); firme(B, x, x + .1, 0, 1.9, -hd, -hd + .1, 'é o esteio da tenda'); }
    for (let i = 0; i < 4; i++){ const k = (hw + .15) * (1 - i * .22); bloco(B, -k, k, 1.9 + i * .18, 2.08 + i * .18, -hd - .15 + i * .03, hd + .15 - i * .03, i % 2 ? lona2 : lona, 'teto'); }
    bloco(B, -hw + .1, hw - .1, 0, .025, -hd + .15, hd - .1, '#6B5A3E');
    B.salas.push({tipo:'dormitorio', x0:-hw + .08, x1:hw - .08, z0:-hd + .12, z1:hd - .08, andar:0});
    const s = B.salas[0], b = (lado, u) => (u0, u1, v0, v1, ya, yb, cor) => { const q = retDe(s, lado, u + u0, u + u1, v0, v1); bloco(B, q.x0, q.x1, ya, yb, q.z0, q.z1, cor); };
    for (const lado of ['O', 'L']){
      const comp = s.z1 - s.z0, u = lado === 'O' ? .06 : comp - 2.01, m = MOVEIS.cama;
      const q = retDe(s, lado, u, u + m.l, 0, m.p); pintarMovel(m, b(lado, u), r, q.x0, 0, q.z0); firme(B, q.x0, q.x1, 0, .5, q.z0, q.z1, 'é uma cama');
      const em = (du, dv) => PAREDES_DO_COMODO[lado](s, u + du, dv), [x, z] = em(1.05, 1.32), [dx, dz] = em(1.83, .48), [px, pz] = em(.83, .48);
      B.pontos.push({tipo:'dormir', x, z, y:0, rumo:OLHAR[lado], sala:'dormitorio', deita:{x:dx, z:dz, y:.5, rumo:Math.atan2(dx - px, dz - pz)}});
    }
    if (hw * 2 > 4.6) B.baus.push({tipo:'roupa', x:0, z:s.z1 - .35, y:0}), bloco(B, -.4, .4, 0, .42, s.z1 - .5, s.z1 - .05, '#8A6136'), firme(B, -.4, .4, 0, .42, s.z1 - .5, s.z1 - .05, 'é um baú');
  }
  function banheiroQuimico(B, r){
    const hw = B.w / 2, hd = B.d / 2, cor = ['#2E6FA8', '#2F7A5E', '#6C7078'][r() * 3 | 0];
    const est = {parede:cor, base:'#26323C', relevo:'chapa', rejunte:'#9AB8CC'};
    parede(B, {eixo:'x', linha:-hd + .05, a:-hw, b:hw, y0:0, alt:2.3, esp:.1, vaos:[{tipo:'porta', c:0, l:.9, inicio:{}}], fora:-1, cor, estilo:{...est, relevo:'nada'}});
    parede(B, {eixo:'x', linha:hd - .05, a:-hw, b:hw, y0:0, alt:2.3, esp:.1, fora:1, cor, estilo:est});
    for (const [x, f] of [[-hw + .05, -1], [hw - .05, 1]]) parede(B, {eixo:'z', linha:x, a:-hd + .1, b:hd - .1, y0:0, alt:2.3, esp:.1, fora:f, cor, estilo:est});
    bloco(B, -hw - .06, hw + .06, 2.3, 2.42, -hd - .06, hd + .06, '#E9E7DD', 'teto'); bloco(B, hw - .4, hw - .22, 2.42, 2.85, hd - .4, hd - .22, '#26262A', 'teto');
    const s = {tipo:'banheiro', x0:-hw + .1, x1:hw - .1, z0:-hd + .1, z1:hd - .1, andar:0}; B.salas.push(s);
    pintarMovel(MOVEIS.privada, (u0, u1, v0, v1, ya, yb, c) => { const q = retDe(s, 'N', .35 + u0, .35 + u1, v0, v1); bloco(B, q.x0, q.x1, ya, yb, q.z0, q.z1, c); }, r, s.x0, 0, s.z0);
    B.pontos.push({tipo:'privada', x:0, z:s.z1 - .5, y:0, rumo:Math.PI, sala:'banheiro', sentado:true, chega:{x:0, z:s.z0 + .45}});
  }

  /* ---------------------------------------------------------------- a conferência da construção inteira, andar por andar:
     devolve os cômodos aonde não se chega e os lugares de uso sem caminho */
  function conferir(B){
    const G = .1, nx = Math.ceil(B.w / G), nz = Math.ceil(B.d / G), idx = (x, z) => Math.floor((z + B.d / 2) / G) * nx + Math.floor((x + B.w / 2) / G);
    const isolados = [], ruins = new Set();
    for (let andar = 0; andar < B.andares; andar++){
      const y = andar ? PISO2 : 0, salas = B.salas.filter(s => s.andar === andar); if (!salas.length) continue;
      const cheio = new Uint8Array(nx * nz);
      const marca = (x0, x1, z0, z1, v) => { for (let j = Math.max(0, Math.floor((z0 + B.d / 2) / G)); j < nz; j++){ const z = -B.d / 2 + (j + .5) * G; if (z < z0) continue; if (z > z1) break; for (let i = Math.max(0, Math.floor((x0 + B.w / 2) / G)); i < nx; i++){ const x = -B.w / 2 + (i + .5) * G; if (x > x1) break; if (x >= x0) cheio[j * nx + i] = v; } } };
      for (const k of B.solidos) if (k.y0 < y + 1.2 && k.y1 > y + .45) marca(k.x0 - .28, k.x1 + .28, k.z0 - .28, k.z1 + .28, 1);
      if (!andar && B.andares === 2) marca(-B.w / 2, -B.w / 2 + 3.3, B.d / 2 - 1.25, B.d / 2, 1);
      for (const v of B.vaos) if (v.tipo === 'porta' && Math.abs(v.y - y) < .1){ const a = Math.max(.12, v.l / 2 - .26); if (v.eixo === 'x') marca(v.c - a, v.c + a, v.linha - .42, v.linha + .42, 0); else marca(v.linha - .42, v.linha + .42, v.c - a, v.c + a, 0); }
      const livres = r => { const lista = []; for (let x = r.x0 + .25; x < r.x1 - .2; x += .1) for (let z = r.z0 + .25; z < r.z1 - .2; z += .1){ const i = idx(x, z); if (!cheio[i]) lista.push(i); } return lista; };
      /* o chão por onde se anda é o maior pedaço ligado: um cantinho fechado atrás de um móvel não conta */
      const parte = new Int16Array(nx * nz), tamanhos = [0];
      for (const s of salas) for (const comeco of livres(s)){
        if (parte[comeco]) continue;
        const n = tamanhos.length, fila = [comeco]; parte[comeco] = n; let conta = 0;
        while (fila.length){ const i = fila.pop(), x = i % nx, z = (i / nx) | 0; conta++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const p = x + a, q = z + b; if (p < 0 || q < 0 || p >= nx || q >= nz) continue; const j = q * nx + p; if (!parte[j] && !cheio[j]){ parte[j] = n; fila.push(j); } } }
        tamanhos.push(conta);
      }
      if (tamanhos.length < 2){ isolados.push(...salas); continue; }
      const principal = tamanhos.indexOf(Math.max(...tamanhos)), visto = new Uint8Array(nx * nz);
      for (let i = 0; i < parte.length; i++) if (parte[i] === principal) visto[i] = 1;
      for (const s of salas) if (!livres(s).some(i => visto[i])) isolados.push(s);
      for (const p of B.pontos){
        if (Math.abs(p.y - y) > .1) continue;
        const a = p.chega || p; let ok = null;
        for (let r = 0; r <= .301 && !ok; r += .1) for (let dx = -r; dx <= r + .001 && !ok; dx += .1) for (let dz = -r; dz <= r + .001; dz += .1){ const x = a.x + dx, z = a.z + dz; if (Math.abs(x) < B.w / 2 - .05 && Math.abs(z) < B.d / 2 - .05 && visto[idx(x, z)]){ ok = {x, z}; break; } }
        if (!ok) ruins.add(p); else p.entra = ok;                        /* o ponto exato aonde se chega andando */
      }
    }
    return {isolados, ruins};
  }

  /* ---------------------------------------------------------------- gerar */
  function gerar(tipo, opcoes = {}){
    const semente = opcoes.semente ?? 1;
    let melhor = null, nota = 1e9;
    for (let volta = 0; volta < 8; volta++){
      const B = tentar(tipo, {...opcoes, semente:semente + volta * 1009}); if (!B) return null;
      if (TIPOS[tipo].especial) return B;
      const c = conferir(B), n = c.isolados.length * 100 + c.ruins.size;
      if (n < nota){ nota = n; melhor = B; melhor.pontos = B.pontos.filter(p => !c.ruins.has(p)); }
      if (!c.isolados.length && c.ruins.size <= 1) break;
    }
    melhor.semente = semente;
    return melhor;
  }
  function tentar(tipo, {semente = 1, estilo = null, w = null, d = null, maxW = 99, maxD = 99} = {}){
    const D = TIPOS[tipo]; if (!D) return null;
    const r = sorteador(semente * 31 + Object.keys(TIPOS).indexOf(tipo) * 7919);
    const entre = ([a, b]) => Math.round((a + r() * (b - a)) * 5) / 5;
    const W = Math.min(maxW, w ?? entre(D.w)), P = Math.min(maxD, d ?? entre(D.d)), esc = D.estilos[r() * D.estilos.length | 0];
    const B = nova(tipo, W, P, estilo && ESTILOS[estilo] ? estilo : esc);
    B.semente = semente;
    if (D.especial === 'tenda'){ tenda(B, r); return B; }
    if (D.especial === 'banheiro'){ banheiroQuimico(B, r); return B; }
    if (D.montar){ D.montar(B, r); return B; }                       /* as construções de cidade (cidade-predios.js) */
    const I = {x0:-W / 2 + T, x1:W / 2 - T, z0:-P / 2 + T, z1:P / 2 - T}, dois = B.andares === 2;
    /* a escada: encostada nos fundos, subindo da esquerda para a direita, 10 degraus */
    const E = dois ? {x0:I.x0, x1:I.x0 + 3.1, z0:I.z1 - 1.05, z1:I.z1} : null, fixos = E ? [E] : [];
    const quantos = tipo === 'casa' ? (W * P > 52 ? 5 : W * P > 40 ? 4 : 3) : D.comodos.length;
    const salas = [], internas = [];
    dividir(r, I, D.comodos.slice(0, quantos), fixos, salas, internas);
    portasDeDentro(r, internas, fixos);
    const alt = dois ? 2.62 : ALT, est = ESTILOS[B.estilo];
    for (const p of internas) parede(B, {eixo:p.eixo, linha:p.linha, a:p.a, b:p.b, y0:0, alt, esp:t, vaos:p.vaos || [], cor:'#B9B09C'});
    paredesDeFora(B, r, I, salas, 0, alt, 'base', true, fixos);
    for (const s of salas){
      B.salas.push({...s, andar:0});
      const c = COMODOS[s.tipo];
      bloco(B, s.x0, s.x1, 0, .022, s.z0, s.z1, c.piso);
      if (c.xadrez) for (let x = s.x0, i = 0; x < s.x1 - .1; x += .5, i++) for (let z = s.z0 + (i % 2) * .5; z < s.z1 - .1; z += 1) bloco(B, x, Math.min(s.x1, x + .5), .022, .026, z, Math.min(s.z1, z + .5), c.xadrez);
    }
    const escada = E ? [E, {x0:E.x0, x1:E.x1 + .7, z0:E.z0 - .75, z1:E.z0}, {x0:E.x0, x1:E.x0 + .8, z0:E.z0 - 1.2, z1:E.z0}] : [];
    for (const s of salas) mobiliar(B, r, s, 0, 'base', [], escada);
    if (dois){
      for (let i = 0; i < 10; i++){
        const x0 = E.x0 + i * .3, alto = PISO2 * (i + 1) / 10;
        bloco(B, x0, x0 + (i === 9 ? .4 : .3), 0, alto, E.z0, E.z1, i % 2 ? '#7A5A3A' : '#8A6A46'); firme(B, x0, x0 + (i === 9 ? .4 : .3), 0, alto, E.z0, E.z1, 'é a escada');
      }
      /* a laje do 2º andar, em pedaços, deixando o buraco da escada */
      const laje = (x0, x1, z0, z1) => { bloco(B, x0, x1, 2.62, PISO2, z0, z1, '#8E8374', 'cima'); firme(B, x0, x1, 2.62, PISO2, z0, z1, 'é o piso de cima'); };
      laje(I.x0, I.x1, I.z0, E.z0); laje(E.x1, I.x1, E.z0, I.z1);
      for (const [x0, x1, z0, z1] of [[-W / 2, W / 2, -P / 2, -P / 2 + T], [-W / 2, W / 2, P / 2 - T, P / 2], [-W / 2, -W / 2 + T, I.z0, I.z1], [W / 2 - T, W / 2, I.z0, I.z1]]){ bloco(B, x0 - .004, x1 + .004, 2.62, PISO2, z0 - .004, z1 + .004, est.base, 'cima'); firme(B, x0, x1, 2.62, PISO2, z0, z1); }
      const salasCima = [], internasCima = [], buraco = {x0:E.x0, x1:E.x1 + .55, z0:E.z0 - .1, z1:E.z1};
      dividir(r, I, D.cima, [buraco], salasCima, internasCima);
      portasDeDentro(r, internasCima, [buraco]);
      for (const p of internasCima) parede(B, {eixo:p.eixo, linha:p.linha, a:p.a, b:p.b, y0:PISO2, alt:ALT2, esp:t, vaos:p.vaos || [], camada:'cima', cor:'#B9B09C'});
      paredesDeFora(B, r, I, salasCima, PISO2, ALT2, 'cima', false, [buraco]);
      /* o guarda-corpo em volta do buraco (o lado da chegada fica aberto) */
      bloco(B, E.x0, E.x1 - .35, PISO2 + .82, PISO2 + .92, E.z0 - .1, E.z0 - .02, '#6E4B2C', 'cima');
      for (let x = E.x0 + .05; x < E.x1 - .4; x += .45) bloco(B, x, x + .07, PISO2, PISO2 + .82, E.z0 - .095, E.z0 - .025, '#6E4B2C', 'cima');
      firme(B, E.x0, E.x1 - .35, PISO2, PISO2 + .92, E.z0 - .1, E.z0 - .02, 'é o guarda-corpo');
      for (const s of salasCima){ B.salas.push({...s, andar:1}); mobiliar(B, r, s, PISO2, 'cima', [], [buraco, {x0:E.x1 - .4, x1:E.x1 + .9, z0:E.z0 - .8, z1:E.z1}]); }
    }
    telhado(B, dois ? PISO2 + ALT2 : alt);
    if (D.estragada) estragar(B, r);
    return B;
  }
  /* casa tomada: vidro quebrado, porta arrombada, janelas pregadas com tábua e entulho pelo chão */
  function estragar(B, r){
    for (const v of B.vaos){
      const a = r();
      if (v.tipo === 'janela') v.inicio = a < .45 ? {vidro:0} : a < .72 ? {tabuas:20} : {};
      else v.inicio = a < .22 ? {quebrada:true} : v.externo ? {} : {aberta:a < .6};
    }
    for (const s of B.salas) for (let i = 0; i < 5; i++){
      const x = s.x0 + .2 + r() * (s.x1 - s.x0 - .5), z = s.z0 + .2 + r() * (s.z1 - s.z0 - .5), h = .03 + r() * .06;
      bloco(B, x, x + .1 + r() * .2, .026, .026 + h, z, z + .06 + r() * .14, ['#8E8374', '#6E3B2C', '#5E442F', '#4D5258'][r() * 4 | 0]);
    }
  }

  /* ---------------------------------------------------------------- pôr no mundo: gira em quartos de volta e desloca */
  const GIRO = [(x, z) => [x, z], (x, z) => [z, -x], (x, z) => [-x, -z], (x, z) => [-z, x]];
  const ANGULO = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  function colocar(B, cx, cz, k = 0){
    const g = GIRO[k], ponto = (x, z) => { const [a, b] = g(x, z); return {x:cx + a, z:cz + b}; };
    const ret = (x0, x1, z0, z1) => { const p = ponto(x0, z0), q = ponto(x1, z1); return [Math.min(p.x, q.x), Math.max(p.x, q.x), Math.min(p.z, q.z), Math.max(p.z, q.z)]; };
    const gira = r => r + ANGULO[k];
    const [fx0, fx1, fz0, fz1] = ret(-B.w / 2, B.w / 2, -B.d / 2, B.d / 2);
    return {...B, x:cx, z:cz, k, x0:fx0, x1:fx1, z0:fz0, z1:fz1,
      blocos:B.blocos.map(([x0, x1, y0, y1, z0, z1, cor, camada]) => { const [a, b, c, d] = ret(x0, x1, z0, z1); return [a, b, y0, y1, c, d, cor, camada]; }),
      solidos:B.solidos.map(s => { const [x0, x1, z0, z1] = ret(s.x0, s.x1, s.z0, s.z1); return {...s, x0, x1, z0, z1}; }),
      vaos:B.vaos.map(v => {
        const meio = v.eixo === 'x' ? ponto(v.c, v.linha) : ponto(v.linha, v.c), eixo = k % 2 ? (v.eixo === 'x' ? 'z' : 'x') : v.eixo, [nx, nz] = g(v.nx, v.nz);
        return {...v, eixo, c:eixo === 'x' ? meio.x : meio.z, linha:eixo === 'x' ? meio.z : meio.x, nx:nx || 0, nz:nz || 0};
      }),
      salas:B.salas.map(s => { const [x0, x1, z0, z1] = ret(s.x0, s.x1, s.z0, s.z1); return {...s, x0, x1, z0, z1}; }),
      pontos:B.pontos.map(p => ({...p, ...ponto(p.x, p.z), rumo:gira(p.rumo), ...(p.deita ? {deita:{...ponto(p.deita.x, p.deita.z), y:p.deita.y, rumo:gira(p.deita.rumo)}} : {}), ...(p.chega ? {chega:ponto(p.chega.x, p.chega.z)} : {}), ...(p.entra ? {entra:ponto(p.entra.x, p.entra.z)} : {})})),
      baus:B.baus.map(b => ({...b, ...ponto(b.x, b.z)})),
    };
  }

  const NOME_DO_COMODO = {sala:'sala', salao:'salão', quarto:'quarto', quarto_chefe:'quarto do chefe', dormitorio:'dormitório', cozinha:'cozinha', refeitorio:'refeitório', banheiro:'banheiro', despensa:'despensa',
    deposito:'depósito', deposito_remedio:'remédios', enfermaria:'enfermaria', balcao:'balcão', arsenal:'arsenal', armeiro:'bancada do armeiro', oficina:'oficina', loja:'loja', guarda:'sala da guarda', mirante:'mirante'};

  /* as peças de montar, para os outros arquivos de construção */
  const interno = {bloco, firme, parede, dividir, portasDeDentro, mobiliar, pintarMovel, MOBILIA, T, t};
  return {TIPOS, ESTILOS, COMODOS, NOME_DO_COMODO, ALT, PISO2, MOVEIS, CENTRAIS, interno, gerar, colocar};
})();
