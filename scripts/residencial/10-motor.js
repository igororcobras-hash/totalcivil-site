/* ═══════════════════════════════════════════════════════════════════
   PROJETO RESIDENCIAL — MOTOR (puro, roda no Node para teste)
   Coordenadas em metros. x = ao longo da testada (esquerda → direita,
   olhando da rua). y = da frente (rua) para o fundo do lote.
   Os retângulos dos ambientes são pelos EIXOS das paredes.
   ═══════════════════════════════════════════════════════════════════ */
(function (G) {
'use strict';
const RES = {};
const r2 = v => Math.round(v * 100) / 100;
const r3 = v => Math.round(v * 1000) / 1000;
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = (() => { let n = 0; return p => (p || 'a') + (++n).toString(36) + Math.random().toString(36).slice(2, 5); })();
RES.r2 = r2; RES.uid = uid;

/* ── tipos de ambiente ──────────────────────────────────────────────
   min: [área mínima m², menor dimensão m] — valores USUAIS de códigos
   de obras municipais (referência; confira o Código de Obras local).
   il: fração da área do piso para iluminação (1/6 permanência, 1/8 demais). */
const TIPOS = {
  sala:      { n: 'Sala de estar', w: 3.60, d: 4.20, z: 'social', perm: 1, il: 1 / 6, min: [8.0, 2.40], ic: '🛋' },
  jantar:    { n: 'Sala de jantar', w: 3.00, d: 3.00, z: 'social', perm: 1, il: 1 / 6, min: [6.0, 2.20], ic: '🍽' },
  cozinha:   { n: 'Cozinha', w: 2.60, d: 3.20, z: 'social', il: 1 / 8, min: [4.0, 1.80], agua: 1, ic: '🍳' },
  servico:   { n: 'Área de serviço', w: 1.80, d: 2.00, z: 'social', il: 1 / 8, min: [2.0, 1.20], agua: 1, peq: 1, ic: '🧺' },
  lavabo:    { n: 'Lavabo', w: 1.20, d: 1.60, z: 'social', il: 1 / 8, min: [1.5, 0.90], agua: 1, peq: 1, wc: 1, ic: '🚽' },
  despensa:  { n: 'Despensa', w: 1.20, d: 1.50, z: 'social', min: [1.0, 0.90], peq: 1, ic: '📦' },
  quarto:    { n: 'Quarto', w: 3.00, d: 3.00, z: 'intima', perm: 1, il: 1 / 6, min: [7.5, 2.40], dorm: 1, ic: '🛏' },
  suite:     { n: 'Suíte', w: 3.30, d: 3.60, z: 'intima', perm: 1, il: 1 / 6, min: [9.0, 2.50], dorm: 1, ic: '🛏' },
  banheiro:  { n: 'Banheiro', w: 1.50, d: 2.40, z: 'intima', il: 1 / 8, min: [2.4, 1.20], agua: 1, peq: 1, wc: 1, ic: '🚿' },
  escritorio:{ n: 'Escritório', w: 2.60, d: 3.00, z: 'intima', perm: 1, il: 1 / 6, min: [6.0, 2.00], ic: '💻' },
  varanda:   { n: 'Varanda', w: 3.00, d: 1.80, z: 'frente', aberto: 1, ic: '🌿' },
  garagem:   { n: 'Garagem', w: 2.60, d: 5.00, z: 'frente', aberto: 1, ic: '🚗' },
  /* automáticos (o programa cria) */
  circulacao:{ n: 'Circulação', auto: 1, min: [0, 0.90] },
  closet:    { n: 'Closet', auto: 1 },
  banhoSuite:{ n: 'Banho suíte', auto: 1, il: 1 / 8, min: [2.4, 1.20], agua: 1, wc: 1 },
  escada:    { n: 'Escada', auto: 1 },
  hall:      { n: 'Hall', auto: 1 },
  elevador:  { n: 'Elevador', auto: 1 },
  pilotis:   { n: 'Pilotis / garagem', auto: 1, aberto: 1 },
  poco:      { n: 'Prisma de ventilação', auto: 1, aberto: 1 },
  loja:      { n: 'Loja', auto: 1, perm: 1, il: 1 / 8 },
  wcLoja:    { n: 'WC', auto: 1, agua: 1, wc: 1, il: 1 / 8 }
};
RES.TIPOS = TIPOS;
RES.ORDEM_PROG = ['sala', 'jantar', 'cozinha', 'servico', 'lavabo', 'despensa', 'quarto', 'suite', 'banheiro', 'escritorio', 'varanda', 'garagem'];

/* ── estrutura, cobertura, fundação (textos e espessuras) ── */
RES.SISTEMAS = {
  concreto: { n: 'Concreto armado (pilares, vigas e lajes) + alvenaria de vedação', eExt: 0.15, eInt: 0.15, vao: 5.0 },
  alvest: { n: 'Alvenaria estrutural (blocos de concreto)', eExt: 0.14, eInt: 0.14, vao: 4.5 },
  metalica: { n: 'Estrutura metálica + fechamento', eExt: 0.15, eInt: 0.10, vao: 7.0 },
  steel: { n: 'Light steel frame (painéis)', eExt: 0.15, eInt: 0.10, vao: 4.0 },
  madeira: { n: 'Madeira (wood frame)', eExt: 0.15, eInt: 0.10, vao: 4.0 }
};
RES.FUNDACOES = {
  baldrame: 'Viga baldrame sobre sapata corrida (casas térreas, solo firme raso)',
  sapata: 'Sapatas isoladas + vigas baldrame',
  radier: 'Radier (laje de fundação)',
  estaca: 'Estacas + blocos + vigas baldrame (solo fraco ou edifício)'
};
RES.COBERTURAS = {
  ceramica: { n: 'Telhado de telha cerâmica', inc: 0.30, laje: 0 },
  fibro: { n: 'Telhado de fibrocimento', inc: 0.15, laje: 0 },
  metalica: { n: 'Telhado de telha metálica / termoacústica', inc: 0.10, laje: 0 },
  laje: { n: 'Laje impermeabilizada com platibanda', inc: 0, laje: 1 }
};
RES.VEDACOES = { ceramico: 'Bloco cerâmico (tijolo furado)', concreto: 'Bloco de concreto', drywall: 'Drywall (interno)', macico: 'Tijolo maciço' };

/* ── projeto padrão ── */
RES.padrao = function () {
  return {
    v: 1, nome: 'Casa térrea 2 quartos', autor: '', resp: '', criado: new Date().toISOString(),
    terreno: {
      endereco: '', bairro: '', cidade: 'Rio das Ostras', uf: 'RJ', quadra: '', lote: '',
      testada: 12, prof: 30, rua: 'Rua A', largRua: 10, passeio: 2.0, esquina: false, ruaLat: '',
      recF: 3.0, recL: 1.5, recLD: 1.5, recFu: 3.0, to: 0.60, ca: 1.20, perm: 0.20,
      norte: 0, lat: null, lng: null, cotaRua: 0, declive: 0, pavExt: 0
    },
    edif: {
      tipo: 'casa', pav: 4, aptos: 2, terreo: 'garagem', cob: 'ceramica', pd: [2.80], pdTipo: 2.80, pdTerreo: 2.80,
      laje: 0.12, beiral: 0.60, platibanda: 1.00, caixa: true, larg: 0
    },
    amb: [],
    estr: { sis: 'concreto', fund: 'baldrame', ved: 'ceramico', eExt: 0.15, eInt: 0.15, pilar: 0.15, vao: 5.0 },
    esg: {
      destino: 'fossa', padrao: 'medio', pq: 2, extra: 0, temp: 3, limpeza: 1, forma: 'cil',
      filtro: true, solo: 'arenoso', ci: null, perc: null, lencol: 3.0, dSum: 1.50, prof: 0.60,
      redeProf: 1.20, cg: true
    },
    plantas: {},          /* ambientes editados à mão: { terreo:[], superior:[], tipo:[] } */
    vis: { cotas: true, moveis: true, nomes: true, corte: true }
  };
};

/* programa de ambientes inicial (casa 2 quartos) */
RES.ambPadrao = function (cfg) {
  cfg = Object.assign({ sala: 1, jantar: 0, cozinha: 1, servico: 1, lavabo: 0, despensa: 0, quarto: 2, suite: 0, banheiro: 1, escritorio: 0, varanda: 1, garagem: 1 }, cfg || {});
  const L = [];
  RES.ORDEM_PROG.forEach(t => { for (let i = 0; i < (cfg[t] || 0); i++) L.push(RES.novoAmb(t, L)); });
  return L;
};
RES.novoAmb = function (t, L) {
  const T = TIPOS[t];
  const n = (L || []).filter(a => a.t === t).length;
  const nome = (t === 'quarto' || t === 'suite' || t === 'banheiro') && n >= 0 ? T.n + ' ' + (n + 1) : (n ? T.n + ' ' + (n + 1) : T.n);
  return { id: uid(t[0]), t, nome, w: T.w, d: T.d, pav: (t === 'quarto' || t === 'suite' || t === 'banheiro' || t === 'escritorio') ? 'S' : 'T' };
};
RES.renomear = function (L) {
  const cont = {};
  const tot = {}; L.forEach(a => tot[a.t] = (tot[a.t] || 0) + 1);
  L.forEach(a => {
    cont[a.t] = (cont[a.t] || 0) + 1;
    if (a.nomeMan) return;
    const T = TIPOS[a.t];
    a.nome = tot[a.t] > 1 || a.t === 'quarto' || a.t === 'suite' ? T.n + ' ' + cont[a.t] : T.n;
  });
};

/* ── modelos prontos ── */
RES.MODELOS = [
  { k: 'casa2', n: 'Casa térrea — 2 quartos', d: '1 banheiro, sala, cozinha, serviço, varanda, 1 vaga', ic: '🏠',
    f: P => { P.edif.tipo = 'casa'; P.amb = RES.ambPadrao({ quarto: 2, banheiro: 1, garagem: 1 }); } },
  { k: 'casa3', n: 'Casa térrea — 3 quartos (1 suíte)', d: 'Sala de estar e jantar, cozinha, serviço, 2 vagas', ic: '🏡',
    f: P => { P.edif.tipo = 'casa'; P.terreno.testada = 15; P.amb = RES.ambPadrao({ quarto: 2, suite: 1, jantar: 1, banheiro: 1, garagem: 2 }); } },
  { k: 'sobrado', n: 'Sobrado — 3 quartos (1 suíte)', d: 'Térreo social + lavabo; superior íntimo', ic: '🏘',
    f: P => { P.edif.tipo = 'sobrado'; P.edif.pd = [2.80, 2.70]; P.terreno.testada = 10; P.terreno.recL = 1.5; P.terreno.recLD = 0;
      P.amb = RES.ambPadrao({ quarto: 2, suite: 1, jantar: 1, lavabo: 1, banheiro: 1, garagem: 2 }); } },
  { k: 'ed2', n: 'Edifício — 4 pavimentos, 2 apto/andar', d: 'Aptos de 2 quartos, térreo com garagem', ic: '🏢',
    f: P => { P.edif.tipo = 'edificio'; P.edif.pav = 4; P.edif.aptos = 2; P.edif.cob = 'laje'; P.estr.fund = 'estaca'; P.esg.destino = 'rede';
      P.terreno.testada = 20; P.terreno.prof = 35; P.terreno.recF = 5; P.terreno.recL = 2; P.terreno.recLD = 2; P.terreno.ca = 2.5;
      P.amb = RES.ambPadrao({ quarto: 2, banheiro: 1, varanda: 1, garagem: 0 }); } },
  { k: 'ed4', n: 'Edifício — 6 pavimentos, 4 apto/andar', d: 'Aptos de 2 quartos (1 suíte), elevador', ic: '🏙',
    f: P => { P.edif.tipo = 'edificio'; P.edif.pav = 6; P.edif.aptos = 4; P.edif.cob = 'laje'; P.estr.fund = 'estaca'; P.esg.destino = 'rede';
      P.terreno.testada = 30; P.terreno.prof = 40; P.terreno.recF = 5; P.terreno.recL = 3; P.terreno.recLD = 3; P.terreno.ca = 3.5; P.terreno.to = 0.5;
      P.amb = RES.ambPadrao({ quarto: 1, suite: 1, banheiro: 1, varanda: 1, garagem: 0 }); } }
];

/* ═════════════ ALTURAS ═════════════ */
RES.niveis = function (P) {
  const E = P.edif, L = [];
  const lj = +E.laje || 0.12;
  let z = 0;
  const add = (k, nome, pd) => { L.push({ k, nome, z: r3(z), pd: +pd }); z += +pd + lj; };
  if (E.tipo === 'casa') add('terreo', 'Térreo', E.pd[0] || 2.80);
  else if (E.tipo === 'sobrado') { add('terreo', 'Térreo', E.pd[0] || 2.80); add('superior', 'Pavimento superior', E.pd[1] || 2.70); }
  else {
    add('terreo', 'Térreo', E.pdTerreo || 3.00);
    const n = Math.max(1, (E.pav | 0) - 1);
    for (let i = 0; i < n; i++) add('tipo', (i + 1) + 'º pavimento (tipo)', E.pdTipo || 2.80);
  }
  return { L, topo: r3(z - lj), laje: lj };
};
RES.escadaDim = function (H, tipo) {
  const n = Math.max(2, Math.ceil(H / 0.185));
  const e = H / n, p = Math.min(0.30, Math.max(0.26, Math.round((0.64 - 2 * e) * 100) / 100));
  const blondel = 2 * e + p;
  if (tipo === 'U') {
    const l1 = Math.ceil(n / 2);
    return { n, e, p, blondel, larg: 2.60, comp: r2((l1 - 1) * p + 1.20 + 0.10), tipo: 'U' };
  }
  return { n, e, p, blondel, larg: 1.20, comp: r2((n - 1) * p + 0.40), tipo: 'reta' };
};

/* ═════════════ LAYOUT POR FAIXAS ═════════════
   Faixas da frente para o fundo; em cada faixa a profundidade é única e
   cada coluna recebe largura = área/profundidade. Ambientes pequenos
   (banheiro, lavabo, serviço, despensa) podem ser empilhados numa coluna. */
function amb(t, area, nome, extra) { return Object.assign({ t, area, nome: nome || TIPOS[t].n }, extra || {}); }
function minW(it) { const T = TIPOS[it.t] || {}; return it.minW || (((T.min && T.min[1]) || 0.9) + 0.15); }

function colunas(items, D, semPilha) {
  const cols = [];
  let buf = null;
  const fecha = () => { if (buf) { cols.push(buf); buf = null; } };
  items.forEach(it => {
    if (it.col) { fecha(); cols.push({ items: it.col }); return; }
    const T = TIPOS[it.t] || {};
    if (T.peq && D >= 2.6 && !semPilha && !it.solo) {
      if (!buf || buf.items.length >= Math.max(1, Math.floor(D / 1.30))) { fecha(); buf = { items: [] }; }
      buf.items.push(it); return;
    }
    fecha(); cols.push({ items: [it] });
  });
  fecha();
  cols.forEach(c => { c.A = c.items.reduce((s, i) => s + i.area, 0); c.min = Math.max.apply(null, c.items.map(minW)); });
  return cols;
}
function larguras(cols, D, W) {
  cols.forEach(c => c.w = Math.max(c.min, c.A / D));
  for (let k = 0; k < 30; k++) {
    const soma = cols.reduce((s, c) => s + c.w, 0);
    const dif = W - soma;
    if (Math.abs(dif) < 1e-6) break;
    const flex = cols.filter(c => dif > 0 || c.w > c.min + 1e-6);
    if (!flex.length) break;
    const sf = flex.reduce((s, c) => s + c.w, 0);
    flex.forEach(c => c.w = Math.max(c.min, c.w + dif * c.w / sf));
  }
  return cols.reduce((s, c) => s + c.w, 0);
}
function faixa(rooms, items, x0, y0, W, D, avisos, semPilha) {
  if (!items.length) return 0;
  const A = items.reduce((s, i) => s + i.area, 0);
  if (!D) D = A / W;
  const cols = colunas(items, D, semPilha);
  const tot = larguras(cols, D, W);
  if (tot > W + 0.05) avisos.push('Os ambientes de uma faixa precisam de ' + r2(tot) + ' m de largura, mas a construção tem ' + r2(W) + ' m: a planta ficou mais larga.');
  let x = x0;
  const k = tot > W ? 1 : W / tot;
  cols.forEach(c => {
    const w = c.w * k;
    let y = y0;
    const Ac = c.A || 1;
    let hs = c.items.map(i => c.items.length === 1 ? D : D * i.area / Ac);
    if (c.items.length > 1) {
      const mins = c.items.map(i => Math.max(1.2, minW(i)));
      for (let it2 = 0; it2 < 6; it2++) {
        const fix = hs.map((h, j) => h < mins[j] - 1e-6);
        if (!fix.some(Boolean)) break;
        hs = hs.map((h, j) => fix[j] ? mins[j] : h);
        const sobra = D - hs.reduce((a, b) => a + b, 0);
        const livres = hs.map((h, j) => !fix[j] && h > mins[j]);
        const sl = hs.reduce((a, h, j) => a + (livres[j] ? h : 0), 0);
        if (sl <= 0) { hs = c.items.map(() => D / c.items.length); break; }
        hs = hs.map((h, j) => livres[j] ? h + sobra * h / sl : h);
      }
    }
    c.items.forEach((it, j) => {
      rooms.push({ id: it.id || uid('r'), t: it.t, nome: it.nome, x: r3(x), y: r3(y), w: r3(w), h: r3(hs[j]), aberto: !!(TIPOS[it.t] || {}).aberto, ref: it.ref, de: it.de });
      y += hs[j];
    });
    x += w;
  });
  return D;
}

/* gera a planta de UMA unidade (casa térrea ou apartamento) ou de um
   pavimento de sobrado. op: {W, garagem, corredor, ordemSala:'inicio'} */
function planUnidade(ambs, op, avisos) {
  const W = op.W, rooms = [], modo = op.modo || 'simples';
  const A = t => ambs.filter(a => a.t === t);
  const area = a => (+a.w || 0) * (+a.d || 0);
  let y = 0;
  /* faixa 0: garagem + varanda (frente) */
  const gar = op.semGaragem ? [] : A('garagem'), var_ = A('varanda');
  if (gar.length || var_.length) {
    const gw = gar.reduce((s, g) => s + Math.max(2.5, +g.w || 2.6), 0);
    const gd = gar.length ? Math.max.apply(null, gar.map(g => Math.max(4.5, +g.d || 5))) : 0;
    const vd = var_.length ? Math.max.apply(null, var_.map(v => Math.max(1.2, +v.d || 1.8))) : 0;
    const D0 = Math.max(gd, vd);
    let x = 0;
    if (var_.length) {
      const vw = cl(W - gw, 1.5, W);
      const vAreaTot = var_.reduce((s, v) => s + area(v), 0);
      const vwUsa = Math.min(vw, Math.max(vAreaTot / vd, 2.0));
      var_.forEach((v, i) => {
        const w = vwUsa / var_.length;
        rooms.push({ id: v.id, t: 'varanda', nome: v.nome, x: r3(x), y: r3(D0 - vd), w: r3(w), h: r3(vd), aberto: true, ref: v.id });
        x += w;
      });
    }
    if (gar.length) {
      let xg = W - gw;
      if (xg < x - 1e-6) { avisos.push('A garagem não cabe ao lado da varanda; a largura da construção foi aumentada.'); xg = x; }
      gar.forEach(g => { const w = Math.max(2.5, +g.w || 2.6); rooms.push({ id: g.id, t: 'garagem', nome: g.nome, x: r3(xg), y: 0, w: r3(w), h: r3(gd), aberto: true, ref: g.id }); xg += w; });
    }
    y = D0;
  }
  /* MODO 'vertical': sala na frente na largura toda e uma circulação no sentido da
     profundidade, com os cômodos em duas colunas encostadas nela (todos com parede
     externa e porta para a circulação). Serve para terreno/apartamento estreito. */
  if (modo === 'vertical') return planVertical(ambs, op, avisos, rooms, y);
  /* faixa 1: social */
  const soc = [];
  const salaL = A('sala').concat(A('jantar'));
  const coz = A('cozinha'), serv = A('servico');
  salaL.forEach(a => soc.push(amb(a.t, area(a), a.nome, { id: a.id, ref: a.id, minW: Math.min(2.4, (TIPOS[a.t].min || [])[1] || 2.4) })));
  A('lavabo').concat(A('despensa')).forEach(a => soc.push(amb(a.t, area(a), a.nome, { id: a.id, ref: a.id })));
  /* cozinha + serviço numa coluna (serviço para o fundo, com parede externa) */
  if (coz.length) {
    const col = coz.map(a => amb('cozinha', area(a), a.nome, { id: a.id, ref: a.id })).concat(serv.map(a => amb('servico', area(a), a.nome, { id: a.id, ref: a.id })));
    soc.push({ col, t: 'cozinha', area: col.reduce((s, i) => s + i.area, 0) });
  } else serv.forEach(a => soc.push(amb('servico', area(a), a.nome, { id: a.id, ref: a.id })));
  const extraSoc = op.socExtra || [];
  extraSoc.forEach(e => soc.unshift(e));
  let socI = soc;
  if (op.sala === 'fim') socI = soc.slice().reverse();
  const As = socI.reduce((s, i) => s + i.area, 0);
  const D1 = socI.length ? Math.max(op.minD1 || 3.0, As / W, socI.some(i => i.col && i.col.length > 1) ? 3.5 : 0) : 0;
  /* coluna de cozinha: largura mínima 1,80 */
  socI.forEach(i => { if (i.col) i.col.forEach(c => c.minW = c.t === 'cozinha' ? 1.95 : 1.35); });
  /* faixa 2 e 3: corredor + íntimos */
  const intim = [];
  A('quarto').forEach(a => intim.push(amb('quarto', area(a), a.nome, { id: a.id, ref: a.id })));
  A('escritorio').forEach(a => intim.push(amb('escritorio', area(a), a.nome, { id: a.id, ref: a.id })));
  A('banheiro').forEach(a => intim.push(amb('banheiro', area(a), a.nome, { id: a.id, ref: a.id })));
  A('suite').forEach(a => {
    const Aq = area(a);
    intim.push(amb('suite', Aq, a.nome, { id: a.id, ref: a.id }));
    const ab = 3.2;
    intim.push({ col: [amb('closet', ab * 0.7, 'Closet', { minW: 1.45, de: a.id }), amb('banhoSuite', ab, 'Banho ' + a.nome.toLowerCase(), { minW: 1.45, de: a.id })], area: ab * 1.7 });
  });
  /* MODO 'duas': os íntimos que não cabem na faixa de baixo sobem para a faixa
     de cima (ao lado da sala), e a circulação fica entre as duas: todos encostam nela */
  let sobe = [];
  if (modo === 'duas' && intim.length) {
    const grupos = [];
    intim.forEach(i => { if (i.col && grupos.length && grupos[grupos.length - 1][0].t === 'suite') grupos[grupos.length - 1].push(i); else grupos.push([i]); });
    const larg = g => g.reduce((s, i) => s + (i.col ? 1.6 : Math.max(minW(i), i.area / 3.0)), 0);
    const fica = []; let usado = 0;
    grupos.forEach(g => { const l = larg(g); if (!fica.length || usado + l <= W + 0.01) { fica.push(g); usado += l; } else sobe.push(g); });
    intim.length = 0; fica.forEach(g => intim.push(...g));
    sobe = [].concat(...sobe).map(i => i.col ? i : Object.assign(i, { solo: 1 }));
  }
  const fixCol = socI.map(i => i.col ? { col: i.col } : i).concat(sobe);
  if (fixCol.length) {
    const Asb = sobe.reduce((s, i) => s + i.area, 0);
    const D1b = sobe.length ? Math.max(D1, (As + Asb) / W, 3.0) : D1;
    faixa(rooms, fixCol, 0, y, W, D1b, avisos, modo === 'duas'); y += D1b;
  }
  if (intim.length) {
    const nPortas = intim.filter(i => !i.col).length;
    if (nPortas >= 2 || op.corredor || modo === 'duas') {
      rooms.push({ id: uid('c'), t: 'circulacao', nome: 'Circulação', x: 0, y: r3(y), w: r3(W), h: 1.10, aberto: false });
      y += 1.10;
    }
    const Ai = intim.reduce((s, i) => s + i.area, 0);
    const D3 = Math.max(2.8, Ai / W);
    faixa(rooms, intim, 0, y, W, D3, avisos, modo !== 'simples');
    y += D3;
  }
  return { rooms, D: r3(y), W };
}

function planVertical(ambs, op, avisos, rooms, y) {
  const W = op.W, CW = 1.10, nuc = !!op.nucleo;
  const A = t => ambs.filter(a => a.t === t);
  const area = a => (+a.w || 0) * (+a.d || 0);
  /* frente: salas (no prédio também a sala de jantar), todas com janela na fachada */
  const frente = A('sala').concat(nuc ? A('jantar') : []);
  if (frente.length) {
    const As = frente.reduce((s, a) => s + area(a), 0);
    const Ds = Math.max(3.0, As / W);
    let x = 0;
    frente.forEach(a => { const w = W * area(a) / As; rooms.push({ id: a.id, t: a.t, nome: a.nome, x: r3(x), y: r3(y), w: r3(w), h: r3(Ds), aberto: false, ref: a.id }); x += w; });
    y += Ds;
  }
  const grupos = [];
  if (!nuc) A('jantar').forEach(a => grupos.push([[a, 'jantar']]));
  const coz = A('cozinha'), serv = A('servico');
  if (coz.length) grupos.push(coz.map(a => [a, 'cozinha']).concat(serv.map(a => [a, 'servico'])));
  else serv.forEach(a => grupos.push([[a, 'servico']]));
  A('lavabo').concat(A('despensa')).forEach(a => grupos.push([[a, a.t]]));
  A('escritorio').concat(A('quarto')).forEach(a => grupos.push([[a, a.t]]));
  A('banheiro').forEach(a => grupos.push([[a, 'banheiro']]));
  A('suite').forEach(a => grupos.push([[a, 'suite'], [{ id: uid('k'), w: 1.4, d: 1.6, nome: 'Closet', de: a.id }, 'closet'], [{ id: uid('b'), w: 1.5, d: 2.2, nome: 'Banho ' + a.nome.toLowerCase(), de: a.id }, 'banhoSuite']]));
  const gA = g => g.reduce((s, [a]) => s + area(a), 0);
  /* colunas: [0] junto da divisa esquerda (no prédio = junto do núcleo, sem janela), [1] à direita da circulação */
  let ws, xs, xc, cols2;
  if (nuc) {
    const interno = g => g.every(([, t]) => ['banheiro', 'lavabo', 'despensa'].indexOf(t) >= 0);
    const gi = grupos.filter(interno), ge = grupos.filter(g => !interno(g));
    const Ai = gi.reduce((s, g) => s + gA(g), 0), Ae = ge.reduce((s, g) => s + gA(g), 0);
    if (!gi.length) { ws = [0, W - CW]; xc = 0; xs = [0, CW]; }
    else {
      let wi = (W - CW) * Ai / (Ai + Ae); wi = cl(wi, 1.35, Math.max(1.35, W - CW - 2.6));
      ws = [wi, W - CW - wi]; xc = wi; xs = [0, wi + CW];
    }
    cols2 = [gi, ge];
  } else {
    const dois = (W - CW) / 2 >= 2.2;
    const w2 = dois ? (W - CW) / 2 : W - CW;
    ws = dois ? [w2, w2] : [0, w2]; xc = dois ? w2 : 0; xs = dois ? [0, w2 + CW] : [0, CW];
    cols2 = [[], []]; const alt = [0, 0];
    grupos.forEach(g => { const k = dois ? (alt[1] < alt[0] - 1e-6 ? 1 : 0) : 1; cols2[k].push(g); alt[k] += gA(g) / ws[k]; });
  }
  const cols = [[], []];
  cols2.forEach((gs, k) => gs.forEach(g => g.forEach(([a, t]) => {
    const T = TIPOS[t] || {};
    const mn = Math.max(1.2, (T.min && T.min[1]) ? T.min[1] + 0.15 : 1.2);
    cols[k].push({ id: a.id, t, nome: a.nome, x: r3(xs[k]), y: 0, w: r3(ws[k]), h: Math.max(mn, area(a) / ws[k]), aberto: !!T.aberto, ref: a.de ? undefined : a.id, de: a.de });
  })));
  const alt = cols.map(c => c.reduce((s, r) => s + r.h, 0));
  const L = Math.max(alt[0], alt[1]);
  cols.forEach((c, k) => {
    const gap = L - alt[k]; if (!c.length) return;
    if (gap > 1e-6) {
      let alvo = c.filter(r => (TIPOS[r.t] || {}).perm);
      if (!alvo.length) alvo = c.filter(r => !(TIPOS[r.t] || {}).wc && r.t !== 'closet');
      if (!alvo.length) alvo = c;
      const ah = alvo.reduce((s, r) => s + r.h, 0);
      alvo.forEach(r => r.h += gap * r.h / ah);
    }
    /* encadeia as cotas (sem frestas de arredondamento) */
    let yy = r3(y);
    c.forEach((r, i) => { r.y = yy; const fim = i === c.length - 1 ? r3(y + L) : r3(yy + r.h); r.h = r3(fim - yy); yy = fim; rooms.push(r); });
  });
  if (L > 1e-6) rooms.push({ id: uid('c'), t: 'circulacao', nome: 'Circulação', x: r3(xc), y: r3(y), w: CW, h: r3(L), aberto: false });
  return { rooms, D: r3(y + L), W };
}

/* encurta a circulação até a última porta que ela precisa atender */
function enxugaCirculacao(rooms) {
  rooms.filter(r => r.t === 'circulacao').forEach(c => {
    const viz = rooms.filter(r => r !== c && Math.abs(r.y - (c.y + c.h)) < 1e-3 && r.x < c.x + c.w - 1e-3 && r.x + r.w > c.x + 1e-3 && r.t !== 'closet' && r.t !== 'banhoSuite');
    if (!viz.length) return;
    let xmax = Math.max.apply(null, viz.map(r => Math.min(r.x + 1.2, r.x + r.w)));
    let xmin = Math.min.apply(null, viz.map(r => Math.max(r.x + r.w - 1.2, r.x)));
    xmin = Math.max(c.x, Math.min(xmin, c.x));
    if (xmax < c.x + c.w - 0.5) {
      /* sobra no fim do corredor: entrega ao ambiente de cima (social) mais próximo */
      const sobra = { x: r3(xmax), w: r3(c.x + c.w - xmax) };
      const acima = rooms.filter(r => Math.abs(r.y + r.h - c.y) < 1e-3 && r.x <= sobra.x + 1e-3 && r.x + r.w >= sobra.x + sobra.w - 1e-3)[0];
      const abaixo = rooms.filter(r => Math.abs(r.y - (c.y + c.h)) < 1e-3 && r.x <= sobra.x + 1e-3 && r.x + r.w >= sobra.x + sobra.w - 1e-3)[0];
      const alvo = abaixo || acima;
      if (alvo) {
        c.w = r3(xmax - c.x);
        if (alvo === acima) alvo.h = r3(alvo.h + c.h);
        else { alvo.y = r3(c.y); alvo.h = r3(alvo.h + c.h); }
        /* o alvo só cresce se ocupa exatamente a sobra; senão, desfaz */
        if (!(Math.abs(alvo.x - sobra.x) < 1e-3 && Math.abs(alvo.w - sobra.w) < 1e-3)) {
          if (alvo === acima) alvo.h = r3(alvo.h - c.h); else { alvo.y = r3(alvo.y + c.h); alvo.h = r3(alvo.h - c.h); }
          c.w = r3(c.w + sobra.w);
        }
      }
    }
  });
}

function mover(rooms, dx, dy) { rooms.forEach(r => { r.x = r3(r.x + dx); r.y = r3(r.y + dy); }); return rooms; }
function espelharX(rooms, W) { rooms.forEach(r => { r.x = r3(W - r.x - r.w); }); return rooms; }
function espelharY(rooms, D) { rooms.forEach(r => { r.y = r3(D - r.y - r.h); }); return rooms; }
function clonar(rooms, suf) { return rooms.map(r => Object.assign({}, r, { id: r.id + suf, apto: suf })); }
function esticaFundo(rooms, D) {
  const Dat = Math.max.apply(null, rooms.map(r => r.y + r.h));
  const dif = D - Dat;
  if (dif <= 1e-3) return;
  rooms.filter(r => Math.abs(r.y + r.h - Dat) < 1e-3).forEach(r => r.h = r3(r.h + dif));
}

/* ═════════════ PLANTAS DO PROJETO ═════════════ */
RES.areaUtilAlvo = function (ambs) {
  let s = 0;
  ambs.forEach(a => { s += (+a.w || 0) * (+a.d || 0); if (a.t === 'suite') s += 2.8 * 1.7; });
  return s;
};
RES.larguraDisp = function (P) {
  const T = P.terreno;
  return r2(T.testada - (+T.recL || 0) - (+T.recLD || 0));
};
RES.profDisp = function (P) {
  const T = P.terreno;
  return r2(T.prof - (+T.recF || 0) - (+T.recFu || 0));
};

/* largura mínima e nominal das faixas (para escolher a largura da construção) */
function largurasFaixas(ambs) {
  const soc = [], int = [];
  ambs.forEach(a => {
    const T = TIPOS[a.t]; if (!T) return;
    const mn = ((T.min && T.min[1]) || 0.9) + 0.15;
    const nom = Math.max(mn, +a.w || T.w);
    if (a.t === 'garagem' || a.t === 'varanda') return;
    if (T.z === 'social') soc.push({ t: a.t, mn, nom, peq: T.peq });
    else { int.push({ t: a.t, mn, nom, peq: T.peq }); if (a.t === 'suite') int.push({ t: 'cs', mn: 1.45, nom: 1.6 }); }
  });
  const soma = (L, k) => {
    let s = 0, peq = 0;
    L.forEach(i => { if (i.peq && i.t !== 'servico') peq++; else if (i.t !== 'servico') s += i[k]; });
    return s + Math.ceil(peq / 2) * (k === 'mn' ? 1.35 : 1.6);
  };
  return { minSoc: soma(soc, 'mn'), minInt: soma(int, 'mn'), nomSoc: soma(soc, 'nom'), nomInt: soma(int, 'nom') };
}
RES.largurasFaixas = largurasFaixas;

RES.gerarPlantas = function (P, ov) {
  ov = ov || {};
  const E = P.edif, avisos = [];
  const ambs = (P.amb || []).map(a => Object.assign({}, a));
  const Wd = RES.larguraDisp(P), Dd = RES.profDisp(P);
  const out = { pavs: {}, avisos, W: 0, D: 0 };
  const niv = RES.niveis(P);
  const larg = (+E.larg > 0) ? +E.larg : 0;
  if (E.tipo === 'casa') {
    const Au = RES.areaUtilAlvo(ambs.filter(a => a.t !== 'garagem' && a.t !== 'varanda'));
    const LF = largurasFaixas(ambs);
    let W = ov.W || larg || Math.min(Wd, Math.max(7, Math.sqrt(Au * 1.15), LF.minSoc + 0.3, LF.minInt + 0.3, 0.9 * Math.max(LF.nomSoc, LF.nomInt)));
    const gw = ambs.filter(a => a.t === 'garagem').length * 2.6;
    if (!larg && !ov.W && gw) W = Math.min(Wd, Math.max(W, gw + 2.5));
    const U = planUnidade(ambs, { W, modo: ov.modo }, avisos);
    enxugaCirculacao(U.rooms);
    out.pavs.terreo = U.rooms; out.W = U.W; out.D = U.D;
  } else if (E.tipo === 'sobrado') {
    const term = ambs.filter(a => a.pav !== 'S');
    const sup = ambs.filter(a => a.pav === 'S');
    const H = (niv.L[0] ? niv.L[0].pd : 2.8) + niv.laje;
    const esc = RES.escadaDim(H, 'reta');
    const Au = RES.areaUtilAlvo(term.filter(a => a.t !== 'garagem' && a.t !== 'varanda'));
    const Asup = RES.areaUtilAlvo(sup);
    const LF = largurasFaixas(term), LS = largurasFaixas(sup);
    let W = ov.W || larg || Math.min(Wd, Math.max(6.5, Math.sqrt(Math.max(Au, Asup) * 0.9) + 1.2, LF.minSoc * 0.6 + 1.5, LS.minInt * 0.55 + 1.5));
    const gw = term.filter(a => a.t === 'garagem').length * 2.6;
    if (!larg && !ov.W && gw) W = Math.min(Wd, Math.max(W, gw + 2.5));
    const Wi = W - 1.20;
    const A = t => term.filter(a => a.t === t);
    const area = a => (+a.w || 0) * (+a.d || 0);
    /* térreo: faixa 0 (garagem/varanda) na largura toda */
    const T0 = planUnidade(term.filter(a => a.t === 'garagem' || a.t === 'varanda'), { W }, avisos);
    const y1 = T0.rooms.length ? T0.D : 0;
    const terreo = T0.rooms.slice();
    /* faixa 1: salas; faixa 2: cozinha/serviço, lavabo, despensa, escritório do térreo */
    const f1 = A('sala').concat(A('jantar')).map(a => amb(a.t, area(a), a.nome, { id: a.id, ref: a.id }));
    const f2 = [];
    const coz = A('cozinha'), serv = A('servico');
    if (coz.length) {
      const col = coz.map(a => amb('cozinha', area(a), a.nome, { id: a.id, ref: a.id, minW: 1.95 })).concat(serv.map(a => amb('servico', area(a), a.nome, { id: a.id, ref: a.id, minW: 1.35 })));
      f2.push({ col, area: col.reduce((s, i) => s + i.area, 0) });
    } else serv.forEach(a => f2.push(amb('servico', area(a), a.nome, { id: a.id, ref: a.id })));
    A('lavabo').concat(A('despensa'), A('escritorio'), A('quarto'), A('suite'), A('banheiro')).forEach(a => f2.push(amb(a.t, area(a), a.nome, { id: a.id, ref: a.id })));
    const A1 = f1.reduce((s, i) => s + i.area, 0), A2 = f2.reduce((s, i) => s + i.area, 0);
    let D1 = f1.length ? Math.max(3.2, A1 / Wi) : 0;
    let D2 = f2.length ? Math.max(2.8, A2 / Wi, (coz.length && serv.length) ? 3.5 : 0) : 0;
    if (D1 + D2 < esc.comp + 1.2) D2 += esc.comp + 1.2 - D1 - D2;
    let y = y1;
    if (f1.length) { faixa(terreo, f1, 0, y, Wi, D1, avisos); y += D1; }
    if (f2.length) { faixa(terreo, f2, 0, y, Wi, D2, avisos); y += D2; }
    const Dt = y;
    /* superior */
    const S = t => sup.filter(a => a.t === t);
    const itens = [];
    S('suite').forEach(a => {
      itens.push(amb('suite', area(a), a.nome, { id: a.id, ref: a.id }));
      itens.push({ col: [amb('closet', 2.0, 'Closet', { minW: 1.45, de: a.id }), amb('banhoSuite', 2.8, 'Banho ' + a.nome.toLowerCase(), { minW: 1.45, de: a.id })], area: 4.8, suite: 1 });
    });
    S('quarto').concat(S('escritorio')).forEach(a => itens.push(amb(a.t, area(a), a.nome, { id: a.id, ref: a.id })));
    const banhos = S('banheiro').map(a => amb('banheiro', area(a), a.nome, { id: a.id, ref: a.id }));
    sup.filter(a => ['sala', 'jantar', 'varanda', 'cozinha', 'servico', 'lavabo', 'despensa', 'garagem'].indexOf(a.t) >= 0).forEach(a => {
      if (a.t === 'varanda') itens.push(amb('varanda', area(a), a.nome, { id: a.id, ref: a.id }));
      else if (a.t !== 'garagem') itens.push(amb(a.t, area(a), a.nome, { id: a.id, ref: a.id }));
    });
    const supR = [];
    let yS = 0, yc;
    const frenteW = y1 >= 2.8 ? W : Wi;
    const Df = y1 >= 2.8 ? y1 : 3.2;
    /* reparte: frente até caber nas larguras mínimas; o resto vai para o fundo (com os banheiros) */
    const fr = [], fu = banhos.slice();
    let wUsada = 0;
    itens.forEach(it => {
      const mn = it.col ? 1.45 : minW(it);
      const wDes = it.col ? 1.6 : Math.max(mn, it.area / Df);
      if (wUsada + wDes <= frenteW + 0.01 && !(it.t === 'varanda')) { fr.push(it); wUsada += wDes; }
      else fu.push(it);
    });
    /* suíte e o seu banho ficam juntos */
    for (let i = 0; i < fr.length; i++) if (fr[i].suite && (i === 0 || fr[i - 1].t !== 'suite')) { const c = fr.splice(i, 1)[0]; fu.push(c); }
    if (fr.length) { faixa(supR, fr, 0, 0, frenteW, Df, avisos); yS = Df; }
    else if (y1 >= 2.8) { supR.push({ id: uid('t'), t: 'varanda', nome: 'Terraço', x: 0, y: 0, w: r3(W), h: r3(y1), aberto: true, terraco: 1 }); yS = y1; }
    yc = Math.max(yS, y1);
    if (yc > yS) { /* faixa entre a frente e o corredor: estica a frente */ supR.forEach(r => { if (Math.abs(r.y + r.h - yS) < 1e-3) r.h = r3(r.h + yc - yS); }); }
    supR.push({ id: uid('c'), t: 'circulacao', nome: 'Circulação', x: 0, y: r3(yc), w: r3(Wi), h: 1.10, aberto: false });
    let Ds = yc + 1.10;
    if (fu.length && ov.modo === 'vertical') {
      /* fundo do superior com circulação no sentido da profundidade, saindo da circulação principal */
      const pseudo = fu.filter(i => !i.col && i.t !== 'varanda').map(i => ({ id: i.id, t: i.t, nome: i.nome, w: i.area, d: 1 }));
      const V = planVertical(pseudo, { W: Wi }, avisos, supR, Ds);
      Ds = V.D;
    } else if (fu.length) {
      const Au2 = fu.reduce((s, i) => s + i.area, 0);
      const Db = Math.max(2.8, Au2 / Wi);
      faixa(supR, fu.filter(i => i.t !== 'varanda'), 0, Ds, Wi, Db, avisos, (ov.modo || 'simples') !== 'simples');
      Ds += Db;
    }
    const D = Math.max(Dt, Ds);
    esticaFundo(terreo.filter(r => r.y >= y1 - 1e-3), D);
    esticaFundo(supR.filter(r => r.y >= yc - 1e-3), D);
    const colEsc = (dz) => {
      const L2 = [{ id: 'esc' + dz, t: 'escada', nome: 'Escada', x: r3(Wi), y: r3(y1), w: 1.2, h: r3(esc.comp), aberto: false, esc }];
      if (D - y1 - esc.comp > 0.5) L2.push({ id: 'hl' + dz, t: 'circulacao', nome: dz === 'T' ? 'Hall' : 'Circulação', x: r3(Wi), y: r3(y1 + esc.comp), w: 1.2, h: r3(D - y1 - esc.comp), aberto: false });
      else L2[0].h = r3(D - y1);
      return L2;
    };
    out.pavs.terreo = terreo.concat(colEsc('T'));
    out.pavs.superior = supR.concat(colEsc('S'));
    enxugaCirculacao(out.pavs.superior);
    out.W = r3(W); out.D = r3(D); out.esc = esc;
  } else {
    /* EDIFÍCIO */
    const nA = (+E.aptos === 4) ? 4 : (+E.aptos === 1 ? 1 : 2);
    const H = (E.pdTipo || 2.8) + niv.laje;
    const esc = RES.escadaDim(H, 'U');
    const elev = (+E.pav || 1) >= 5;
    const Wc = elev ? 4.40 : 2.80;
    const Au = RES.areaUtilAlvo(ambs.filter(a => a.t !== 'garagem'));
    const lados = nA === 1 ? 1 : 2;
    const filas = nA === 4 ? 2 : 1;
    let Wa = larg ? (larg - Wc) / lados : Math.min((Wd - Wc) / lados, Math.max(6.0, Math.sqrt(Au * 1.2)));
    if (ov.W) Wa = ov.W;
    Wa = Math.max(5.0, Wa);
    const U = planUnidade(ambs.filter(a => a.t !== 'garagem'), { W: Wa, sala: 'inicio', minD1: 3.2, modo: ov.modo, nucleo: true }, avisos);
    enxugaCirculacao(U.rooms);
    const Du = U.D;
    const tipo = [];
    /* núcleo de circulação */
    const nuc = (D, suf) => {
      const L = [];
      const xc = lados === 2 ? Wa : Wa;
      const yH = filas === 2 ? 0 : 0;
      const hallD = Math.min(Math.max(2.2, U.rooms.filter(r => r.t === 'sala').reduce((m, r) => Math.max(m, r.y + r.h), 0)), D * 0.45);
      if (filas === 1) {
        L.push({ id: 'hall' + suf, t: 'hall', nome: 'Hall', x: xc, y: 0, w: Wc, h: r3(hallD) });
        let y = hallD;
        if (elev) {
          L.push({ id: 'esc' + suf, t: 'escada', nome: 'Escada', x: xc, y: r3(y), w: 2.6, h: r3(Math.max(esc.comp, D - y)), esc });
          L.push({ id: 'elev' + suf, t: 'elevador', nome: 'Elevador', x: r3(xc + 2.6), y: r3(y), w: 1.8, h: 1.9 });
          if (D - y - 1.9 > 0.5) L.push({ id: 'shaft' + suf, t: 'circulacao', nome: 'Shaft / lixo', x: r3(xc + 2.6), y: r3(y + 1.9), w: 1.8, h: r3(D - y - 1.9) });
        } else {
          L.push({ id: 'esc' + suf, t: 'escada', nome: 'Escada', x: xc, y: r3(y), w: Wc, h: r3(Math.max(esc.comp, D - y)), esc });
        }
      } else {
        const hF = hallD, hT = hallD;
        const mid = D - hF - hT;
        L.push({ id: 'hallF' + suf, t: 'hall', nome: 'Hall', x: xc, y: 0, w: Wc, h: r3(hF) });
        L.push({ id: 'esc' + suf, t: 'escada', nome: 'Escada', x: xc, y: r3(hF), w: 2.6, h: r3(mid), esc });
        if (elev) {
          L.push({ id: 'elev' + suf, t: 'elevador', nome: 'Elevador', x: r3(xc + 2.6), y: r3(hF), w: 1.8, h: 1.9 });
          L.push({ id: 'circ' + suf, t: 'circulacao', nome: 'Circulação', x: r3(xc + 2.6), y: r3(hF + 1.9), w: 1.8, h: r3(mid - 1.9) });
        }
        L.push({ id: 'hallT' + suf, t: 'hall', nome: 'Hall', x: xc, y: r3(D - hT), w: Wc, h: r3(hT) });
      }
      return L;
    };
    const GP = filas === 2 ? 3.0 : 0; /* prisma de ventilação entre as duas filas */
    const Dtot = filas === 2 ? Math.max(2 * Du + GP, esc.comp + 2 * 2.2) : Math.max(Du, esc.comp + 2.2);
    const half = (Dtot - GP) / filas;
    const mk = (suf, flipX, flipY) => {
      let R = clonar(U.rooms, suf);
      esticaFundo(R, half);
      if (flipY) { espelharY(R, half); mover(R, 0, half + GP); }
      if (flipX) espelharX(R, Wa); else mover(R, Wa + Wc, 0);
      return R;
    };
    /* apto à esquerda é espelhado (sala junto ao núcleo) */
    if (lados === 1) { tipo.push.apply(tipo, mk('-A', true, false)); }
    else {
      tipo.push(...mk('-A', true, false), ...mk('-B', false, false));
      if (filas === 2) {
        tipo.push(...mk('-C', true, true), ...mk('-D', false, true));
        tipo.push({ id: 'poco1', t: 'poco', nome: 'Prisma de ventilação', x: 0, y: r3(half), w: r3(Wa), h: GP, aberto: true });
        tipo.push({ id: 'poco2', t: 'poco', nome: 'Prisma de ventilação', x: r3(Wa + Wc), y: r3(half), w: r3(Wa), h: GP, aberto: true });
        avisos.push('Prisma de ventilação de 3,00 m entre as duas filas de apartamentos: confira a dimensão mínima exigida pelo Código de Obras do município (costuma crescer com a altura do prédio).');
      }
    }
    if (lados === 2 && filas === 2) { /* mk empurra duas vezes; corrige abaixo */ }
    tipo.push.apply(tipo, nuc(Dtot, ''));
    const Wtot = lados * Wa + Wc;
    if (lados === 1) { /* núcleo à direita do apto único */ }
    out.pavs.tipo = tipo;
    /* térreo */
    const ter = [];
    if (E.terreo === 'apartamentos') ter.push.apply(ter, tipo.map(r => Object.assign({}, r, { id: r.id + '-T' })));
    else {
      nuc(Dtot, '-T').forEach(r => ter.push(r));
      const hall = ter.filter(r => r.t === 'hall')[0];
      const lj = E.terreo === 'comercial';
      [[0, Wa], [Wa + Wc, Wa]].slice(0, lados).forEach(([x0, w], i) => {
        if (lj) {
          ter.push({ id: 'loja' + i, t: 'loja', nome: 'Loja ' + (i + 1), x: r3(x0), y: 0, w: r3(w), h: r3(Dtot - 2.0) });
          ter.push({ id: 'wcl' + i, t: 'wcLoja', nome: 'WC loja ' + (i + 1), x: r3(i ? x0 + w - 1.6 : x0), y: r3(Dtot - 2.0), w: 1.6, h: 2.0 });
          ter.push({ id: 'dep' + i, t: 'pilotis', nome: 'Pátio', x: r3(i ? x0 : x0 + 1.6), y: r3(Dtot - 2.0), w: r3(w - 1.6), h: 2.0, aberto: true });
        } else ter.push({ id: 'pil' + i, t: 'pilotis', nome: 'Pilotis / garagem', x: r3(x0), y: 0, w: r3(w), h: r3(Dtot), aberto: true });
      });
      if (lados === 1) ter.forEach(r => { if (r.t === 'pilotis' || r.t === 'loja' || r.t === 'wcLoja') {} });
    }
    out.pavs.terreo = ter;
    out.W = r3(Wtot); out.D = r3(Dtot); out.esc = esc; out.elev = elev; out.Wa = Wa; out.nA = nA;
  }
  /* plantas editadas à mão prevalecem */
  Object.keys(P.plantas || {}).forEach(k => { if (P.plantas[k] && P.plantas[k].length && out.pavs[k]) out.pavs[k] = P.plantas[k].map(r => Object.assign({}, r)); });
  /* tamanho final */
  let W = 0, D = 0;
  Object.keys(out.pavs).forEach(k => out.pavs[k].forEach(r => { W = Math.max(W, r.x + r.w); D = Math.max(D, r.y + r.h); }));
  out.W = r3(W); out.D = r3(D);
  return out;
};

/* ═════════════ PAREDES ═════════════ */
const K = v => Math.round(v * 1000);
RES.paredes = function (rooms, eExt, eInt) {
  const segs = [];
  const linhas = { h: new Map(), v: new Map() };
  const add = (o, c, a, b, r, lado) => {
    const m = linhas[o]; const k = K(c);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push({ a, b, r, lado });
  };
  rooms.forEach(r => {
    add('h', r.y, r.x, r.x + r.w, r, +1);
    add('h', r.y + r.h, r.x, r.x + r.w, r, -1);
    add('v', r.x, r.y, r.y + r.h, r, +1);
    add('v', r.x + r.w, r.y, r.y + r.h, r, -1);
  });
  ['h', 'v'].forEach(o => {
    linhas[o].forEach((L, k) => {
      const c = k / 1000;
      const pts = [...new Set(L.flatMap(e => [K(e.a), K(e.b)]))].sort((p, q) => p - q);
      let cur = null;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i] / 1000, b = pts[i + 1] / 1000, m = (a + b) / 2;
        let P = null, N = null;
        L.forEach(e => { if (e.a < m && e.b > m) { if (e.lado > 0) P = e.r; else N = e.r; } });
        if (!P && !N) { cur = null; continue; }
        const abP = !P || P.aberto, abN = !N || N.aberto;
        let tipo;
        if (abP && abN) tipo = 'aberto';
        else if (P && N && ((P.t === 'sala' && N.t === 'jantar') || (P.t === 'jantar' && N.t === 'sala'))) tipo = 'integrado';
        else if (P && N && ((P.t === 'suite' && N.t === 'closet') || (P.t === 'closet' && N.t === 'suite'))) tipo = 'integrado';
        else if (P && N && P.t !== N.t && ['escada', 'circulacao', 'hall'].indexOf(P.t) >= 0 && ['escada', 'circulacao', 'hall'].indexOf(N.t) >= 0 && (P.t === 'escada' || N.t === 'escada') && P.apto === N.apto) tipo = 'integrado';
        else tipo = (!P || !N || P.aberto || N.aberto) ? 'ext' : 'int';
        const e = tipo === 'ext' ? eExt : eInt;
        if (cur && cur.tipo === tipo && cur.P === P && cur.N === N && Math.abs(cur.b - a) < 1e-6) cur.b = b;
        else { cur = { o, c, a, b, tipo, e, P, N }; segs.push(cur); }
      }
    });
  });
  segs.forEach((s, i) => { s.i = i; s.L = r3(s.b - s.a); s.ab = []; });
  return segs;
};
/* lado da parede em que fica o ambiente r: +1 se r está do lado + (y ou x maiores) */
function ladoDe(s, r) { return s.P === r ? 1 : (s.N === r ? -1 : 0); }
function outro(s, r) { return s.P === r ? s.N : s.P; }

/* ═════════════ PORTAS E JANELAS ═════════════ */
const PREF = {
  quarto: ['circulacao', 'hall', 'sala', 'jantar'], suite: ['circulacao', 'hall', 'sala', 'jantar'],
  escritorio: ['circulacao', 'hall', 'sala', 'jantar'], banheiro: ['circulacao', 'hall', 'sala', 'jantar', 'cozinha'],
  lavabo: ['circulacao', 'hall', 'sala', 'jantar', 'cozinha'], cozinha: ['jantar', 'sala', 'circulacao', 'hall'],
  servico: ['cozinha', 'circulacao', 'hall'], despensa: ['cozinha', 'servico', 'circulacao'],
  banhoSuite: ['closet', 'suite'], closet: ['suite'], circulacao: ['sala', 'jantar', 'hall', 'circulacao', 'cozinha'],
  escada: ['hall', 'circulacao', 'sala', 'jantar'], elevador: ['hall', 'circulacao'], wcLoja: ['loja'], loja: [],
  jantar: [], sala: [], hall: []
};
function cabe(s, w) {
  const livre = s.L - 0.20;
  const ocup = s.ab.reduce((t, a) => t + a.w + 0.15, 0);
  return livre - ocup >= w;
}
function poe(s, ab, onde) {
  /* procura um lugar livre: perto do início, do fim ou no centro */
  const m = 0.10 + s.e / 2;
  const ocup = s.ab.map(a => [a.c - a.w / 2 - 0.10, a.c + a.w / 2 + 0.10]).sort((p, q) => p[0] - q[0]);
  const livres = []; let x = s.a + m;
  ocup.forEach(o => { if (o[0] - x > 0) livres.push([x, o[0]]); x = Math.max(x, o[1]); });
  if (s.b - m - x > 0) livres.push([x, s.b - m]);
  const ok = livres.filter(l => l[1] - l[0] >= ab.w - 1e-6);
  if (!ok.length) return false;
  let c;
  if (onde === 'fim') { const l = ok[ok.length - 1]; c = l[1] - ab.w / 2; }
  else if (onde === 'inicio') { const l = ok[0]; c = l[0] + ab.w / 2; }
  else { const l = ok.sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0]; c = (l[0] + l[1]) / 2; }
  ab.c = r3(c); ab.s = s.i; s.ab.push(ab);
  return true;
}
RES.aberturas = function (rooms, segs, op) {
  op = op || {};
  const avisos = [], ab = [];
  const segsDe = r => segs.filter(s => (s.P === r || s.N === r) && (s.tipo === 'int' || s.tipo === 'ext'));
  const novo = (s, d) => { const a = Object.assign({ id: 'ab' + ab.length }, d); if (poe(s, a, d.onde)) { ab.push(a); return a; } return null; };
  /* 1. portas internas */
  rooms.forEach(r => {
    if (r.aberto) return;
    const pref = PREF[r.t];
    if (!pref || !pref.length) return;
    const larg = (r.t === 'banheiro' || r.t === 'lavabo' || r.t === 'banhoSuite' || r.t === 'wcLoja' || r.t === 'despensa') ? 0.70 : (r.t === 'elevador' ? 0.90 : 0.80);
    const cand = [];
    segsDe(r).forEach(s => {
      const o = outro(s, r); if (!o || o.aberto) return;
      const p = pref.indexOf(o.t); if (p < 0) return;
      if (r.apto && o.apto && r.apto !== o.apto) return;
      cand.push({ s, o, p });
    });
    cand.sort((A, B) => A.p - B.p || B.s.L - A.s.L);
    /* já tem passagem para este vizinho? */
    let feito = segs.some(s => s.tipo === 'integrado' && (s.P === r || s.N === r) && (() => { const o = outro(s, r); return o && (pref.indexOf(o.t) >= 0 || ['circulacao', 'hall', 'sala'].indexOf(o.t) >= 0); })());
    for (const c of (feito ? [] : cand)) {
      if (ab.some(a => a.tipo !== 'janela' && ((a.r1 === r && a.r2 === c.o) || (a.r1 === c.o && a.r2 === r)))) { feito = true; break; }
      if (!cabe(c.s, larg)) continue;
      const vao = (r.t === 'circulacao' && (c.o.t === 'sala' || c.o.t === 'jantar' || c.o.t === 'circulacao')) || r.t === 'escada' || (r.t === 'closet');
      const tipo = vao ? 'vao' : 'porta';
      const w = r.t === 'escada' ? Math.min(c.s.L - 0.3, 1.2) : (r.t === 'closet' ? Math.min(c.s.L - 0.3, 0.9) : (vao ? Math.min(c.s.L - 0.3, 1.0) : larg));
      const a = novo(c.s, { tipo, w: r2(w), h: 2.10, peit: 0, r1: r, r2: c.o, abre: r, onde: 'inicio' });
      if (a) { feito = true; break; }
    }
    if (!feito && r.t !== 'circulacao' && r.t !== 'closet') avisos.push({ n: 'erro', t: r.nome + ': sem acesso (não encosta em circulação, sala ou hall). Ajuste a planta.' , r });
  });
  /* 2. entrada */
  const salas = rooms.filter(r => r.t === 'sala');
  salas.forEach(s0 => {
    const apto = s0.apto;
    const sv = segsDe(s0);
    let entrou = false;
    if (op.edificio) {
      const h = sv.filter(s => { const o = outro(s, s0); return o && o.t === 'hall'; }).sort((a, b) => b.L - a.L)[0];
      if (h && novo(h, { tipo: 'porta', w: 0.90, h: 2.10, peit: 0, r1: s0, r2: outro(h, s0), abre: s0, entrada: 1, onde: 'centro' })) entrou = true;
      if (!entrou) avisos.push({ n: 'erro', t: 'Apartamento ' + (apto || '') + ': a sala não encosta no hall — sem porta de entrada.', r: s0 });
    }
    const vs = sv.filter(s => { const o = outro(s, s0); return o && o.t === 'varanda'; }).sort((a, b) => b.L - a.L)[0];
    if (vs) {
      const wpj = Math.min(2.0, vs.L - 0.4);
      if (!op.edificio && vs.L >= 3.1) { novo(vs, { tipo: 'porta', w: 0.90, h: 2.10, peit: 0, r1: s0, r2: outro(vs, s0), abre: s0, entrada: 1, onde: 'inicio' }); entrou = true; }
      if (wpj >= 1.2) novo(vs, { tipo: 'portajanela', w: r2(wpj), h: 2.10, peit: 0, r1: s0, r2: outro(vs, s0), onde: 'centro', il: 1, entrada: (!entrou && !op.edificio) ? 1 : 0 });
      if (!op.edificio) entrou = true;
    }
    if (!entrou && !op.edificio) {
      const ext = sv.filter(s => s.tipo === 'ext' && !outro(s, s0)).sort((a, b) => b.L - a.L)[0];
      if (ext && novo(ext, { tipo: 'porta', w: 0.90, h: 2.10, peit: 0, r1: s0, r2: null, abre: s0, entrada: 1, onde: 'inicio' })) entrou = true;
    }
  });
  /* hall do térreo do edifício: porta de entrada na fachada */
  rooms.filter(r => r.t === 'hall' && op.terreo).forEach(h => {
    const ext = segsDe(h).filter(s => !outro(s, h) || outro(s, h).aberto).sort((a, b) => a.c - b.c)[0];
    if (ext) novo(ext, { tipo: 'porta', w: 1.20, h: 2.10, peit: 0, r1: h, r2: null, abre: h, entrada: 1, onde: 'centro' });
  });
  /* serviço: porta para fora */
  if (!op.edificio) rooms.filter(r => r.t === 'servico').forEach(r => {
    const ext = segsDe(r).filter(s => !outro(s, r)).sort((a, b) => b.L - a.L)[0];
    if (ext && ext.L >= 2.4 && !ab.some(a => a.r1 === r && !a.r2)) novo(ext, { tipo: 'porta', w: 0.80, h: 2.10, peit: 0, r1: r, r2: null, abre: r, onde: 'fim' });
  });
  /* 3. janelas (ambientes integrados contam juntos: sala + jantar, suíte + closet) */
  const grupo = r => {
    const G = [r], fila = [r];
    while (fila.length) { const x = fila.shift(); segs.forEach(s => { if (s.tipo !== 'integrado' || (s.P !== x && s.N !== x)) return; const o = outro(s, x); if (o && G.indexOf(o) < 0 && !o.aberto && ['escada', 'circulacao', 'hall'].indexOf(o.t) < 0) { G.push(o); fila.push(o); } }); }
    return G;
  };
  const feitos = new Set();
  rooms.forEach(r0 => {
    let r = r0;
    if (r.aberto || feitos.has(r)) return;
    const T = TIPOS[r.t] || {};
    if (!T.il || r.t === 'circulacao') return;
    const G = grupo(r).filter(x => (TIPOS[x.t] || {}).il);
    G.forEach(x => feitos.add(x));
    const Areq = G.reduce((t, x) => t + RES.util(x, op).a * (TIPOS[x.t] || {}).il, 0);
    let tem = ab.filter(a => a.il && (G.indexOf(a.r1) >= 0 || G.indexOf(a.r2) >= 0)).reduce((s, a) => s + a.w * a.h * 0.8, 0);
    if (tem >= Areq) return;
    const molhado = T.wc;
    const h = molhado ? 0.60 : (r.t === 'cozinha' || r.t === 'servico' ? 1.00 : 1.20);
    const peit = molhado ? 1.50 : (r.t === 'cozinha' || r.t === 'servico' ? 1.10 : 1.00);
    const ext = [].concat(...G.map(x => segsDe(x).filter(s => !outro(s, x) || (outro(s, x).aberto && outro(s, x).t !== 'garagem' && outro(s, x).t !== 'pilotis')).map(s => (s._dono = x, s)))).sort((a, b) => (a._dono === r ? 0 : 1) - (b._dono === r ? 0 : 1) || b.L - a.L);
    if (G.length > 1) r = G.find(x => x.t === 'sala' || x.t === 'suite') || r;
    if (!ext.length) {
      avisos.push({ n: molhado ? 'alerta' : 'erro', t: r.nome + ': sem parede para o lado de fora — ' + (molhado ? 'precisa de ventilação por duto/poço (confira o Código de Obras).' : 'sem janela! Reposicione o ambiente.'), r });
      return;
    }
    for (const s of ext) {
      const falta = Areq - tem;
      if (falta <= 1e-6) break;
      let w = Math.ceil((falta / h) / 0.10 - 1e-6) * 0.10;
      w = Math.max(molhado ? 0.60 : 1.00, w);
      const maxW = s.L - 0.40 - s.ab.reduce((t, a) => t + a.w + 0.15, 0);
      if (maxW < 0.5) continue;
      w = r2(Math.min(w, maxW, molhado ? 1.5 : 4.0));
      const dono = s._dono || r;
      if (novo(s, { tipo: 'janela', w, h, peit, r1: dono, r2: outro(s, dono) || null, il: 1, onde: 'centro' })) tem += w * h;
    }
    if (tem < Areq - 0.01) avisos.push({ n: 'alerta', t: r.nome + ': janela com ' + r2(tem) + ' m² — o mínimo usual é ' + r2(Areq) + ' m² (' + (T.il < 0.15 ? '1/8' : '1/6') + ' da área do piso).', r });
  });
  return { ab, avisos };
};

/* área útil (descontando metade das paredes) */
RES.util = function (r, op) {
  const e = (op && op.eInt) || 0.15;
  const w = Math.max(0, r.w - e), h = Math.max(0, r.h - e);
  return { w: r2(w), h: r2(h), a: r2(w * h) };
};

/* ═════════════ CÁLCULO COMPLETO ═════════════ */
function calc0(P, ov) {
  const S = P.estr, E = P.edif;
  const eExt = +S.eExt || 0.15, eInt = +S.eInt || 0.15;
  const G = RES.gerarPlantas(P, ov);
  const niv = RES.niveis(P);
  const R = { G, niv, pav: {}, avisos: [], W: G.W, D: G.D };
  G.avisos.forEach(t => R.avisos.push({ n: 'alerta', t }));
  Object.keys(G.pavs).forEach(k => {
    const rooms = G.pavs[k];
    const segs = RES.paredes(rooms, eExt, eInt);
    const A = RES.aberturas(rooms, segs, { eInt, edificio: E.tipo === 'edificio', terreo: k === 'terreo' });
    R.pav[k] = { k, rooms, segs, ab: A.ab };
    A.avisos.forEach(a => { a.pav = k; R.avisos.push(a); });
    /* dimensões mínimas */
    rooms.forEach(r => {
      const T = TIPOS[r.t] || {};
      if (!T.min || r.aberto) return;
      const u = RES.util(r, { eInt });
      const md = Math.min(u.w, u.h);
      if (T.min[0] && u.a < T.min[0] - 0.01) R.avisos.push({ n: 'alerta', pav: k, r, t: r.nome + ': ' + u.a.toFixed(2).replace('.', ',') + ' m² (mínimo usual ' + T.min[0].toFixed(2).replace('.', ',') + ' m²).' });
      if (T.min[1] && md < T.min[1] - 0.01) R.avisos.push({ n: 'alerta', pav: k, r, t: r.nome + ': menor lado ' + md.toFixed(2).replace('.', ',') + ' m (mínimo usual ' + T.min[1].toFixed(2).replace('.', ',') + ' m).' });
    });
  });
  /* pavimentos repetidos */
  R.lista = [];
  niv.L.forEach((n, i) => R.lista.push({ k: n.k, nome: n.nome, z: n.z, pd: n.pd, i, d: R.pav[n.k] }));
  R.areas = RES.areas(P, R);
  R.esg = RES.esgoto(P, R);
  R.esg.avisos.forEach(a => R.avisos.push(a));
  /* terreno */
  const T = P.terreno;
  R.pos = { x: +T.recL || 0, y: +T.recF || 0 };
  const Wd = RES.larguraDisp(P), Dd = RES.profDisp(P);
  if (G.W > Wd + 0.01) R.avisos.push({ n: 'erro', t: 'A construção tem ' + r2(G.W) + ' m de largura e cabe ' + r2(Wd) + ' m entre os recuos laterais.' });
  if (G.D > Dd + 0.01) R.avisos.push({ n: 'erro', t: 'A construção tem ' + r2(G.D) + ' m de profundidade e cabe ' + r2(Dd) + ' m entre os recuos de frente e de fundos.' });
  if (R.areas.TO > (+T.to || 1) + 1e-6) R.avisos.push({ n: 'erro', t: 'Taxa de ocupação ' + pct(R.areas.TO) + ' acima do máximo ' + pct(+T.to) + '.' });
  if (R.areas.CA > (+T.ca || 99) + 1e-6) R.avisos.push({ n: 'erro', t: 'Coeficiente de aproveitamento ' + R.areas.CA.toFixed(2).replace('.', ',') + ' acima do máximo ' + (+T.ca).toFixed(2).replace('.', ',') + '.' });
  if (R.areas.TP < (+T.perm || 0) - 1e-6) R.avisos.push({ n: 'alerta', t: 'Área permeável ' + pct(R.areas.TP) + ' abaixo do mínimo ' + pct(+T.perm) + ' (terreno − projeção − pisos externos).' });
  /* escadas */
  if (G.esc) {
    const e = G.esc;
    if (e.blondel < 0.63 - 1e-3 || e.blondel > 0.65 + 1e-3) R.avisos.push({ n: 'alerta', t: 'Escada: 2e + p = ' + e.blondel.toFixed(3).replace('.', ',') + ' m (Blondel: 0,63 a 0,65).' });
  }
  if (E.tipo === 'edificio' && (+E.pav || 0) >= 5 && !G.elev) R.avisos.push({ n: 'alerta', t: 'Edifício com 5 ou mais pavimentos: elevador obrigatório pela maioria dos códigos.' });
  return R;
}
/* ═════════════ CORREÇÃO AUTOMÁTICA DA PLANTA ═════════════
   A cada cálculo (cômodo inserido, medida mudada, terreno mudado) o programa
   testa outras larguras da construção/apartamento e outros arranjos
   ('simples', 'semPilha' = banheiros lado a lado, 'duas' = quartos dos dois lados
   da circulação) e fica com o de MENOS erros, depois menos alertas. Desliga com
   P.edif.autoCorrige = false; não age em planta ajustada à mão nem com largura digitada. */
RES.contaAvisos = R => { const e = R.avisos.filter(a => a.n === 'erro').length; return { e, a: R.avisos.length - e }; };
const nota = R => { const c = RES.contaAvisos(R); return c.e * 1000 + c.a * 10 + R.G.W * R.G.D * 0.002; };
RES.calc = function (P) {
  const base = calc0(P, {});
  const E = P.edif;
  const manual = Object.keys(P.plantas || {}).some(k => (P.plantas[k] || []).length);
  const cb = RES.contaAvisos(base);
  base.auto = { ligado: E.autoCorrige !== false, mudou: false, antes: cb, depois: cb };
  if (E.autoCorrige === false || manual || (cb.e === 0 && cb.a === 0)) return base;
  const Wd = RES.larguraDisp(P);
  const larg = +E.larg > 0;
  let Ws = [];
  if (!larg) {
    if (E.tipo === 'edificio') {
      const nA = (+E.aptos === 4) ? 4 : (+E.aptos === 1 ? 1 : 2), lados = nA === 1 ? 1 : 2;
      const Wc = (+E.pav || 1) >= 5 ? 4.40 : 2.80, Wmax = (Wd - Wc) / lados;
      for (let w = 5.0; w <= Wmax + 1e-6; w += 0.4) Ws.push(r2(w));
      if (Wmax >= 5.0) Ws.push(r2(Wmax));
    } else {
      const w0 = E.tipo === 'sobrado' ? 6.0 : 6.0;
      for (let w = w0; w <= Wd + 1e-6; w += 0.5) Ws.push(r2(w));
      Ws.push(r2(Wd));
    }
  }
  Ws = [null].concat([...new Set(Ws)]);
  let best = base, bn = nota(base), bov = null;
  ['simples', 'semPilha', 'duas', 'vertical'].forEach(modo => Ws.forEach(W => {
    if (modo === 'simples' && W == null) return;
    const ov = { modo }; if (W != null) ov.W = W;
    let R; try { R = calc0(P, ov); } catch (e) { return; }
    const n = nota(R);
    if (n < bn - 1e-9) { best = R; bn = n; bov = ov; }
  }));
  const cd = RES.contaAvisos(best);
  best.auto = { ligado: true, mudou: !!bov, antes: cb, depois: cd, modo: bov ? bov.modo : 'simples', W: bov && bov.W, Wantes: E.tipo === 'edificio' ? base.G.Wa : base.G.W, Wdepois: E.tipo === 'edificio' ? best.G.Wa : best.G.W };
  return best;
};

function pct(v) { return (v * 100).toFixed(1).replace('.', ',') + ' %'; }
RES.pct = pct;

/* ═════════════ ÁREAS ═════════════ */
RES.areas = function (P, R) {
  const T = P.terreno, E = P.edif;
  const At = (+T.testada || 0) * (+T.prof || 0);
  const pav = [];
  let tot = 0, proj = 0, util = 0, unidades = 1;
  R.lista.forEach(l => {
    const d = l.d; if (!d) return;
    const eExt = +P.estr.eExt || 0.15, eInt = +P.estr.eInt || 0.15;
    let a = 0, au = 0, aa = 0;
    d.rooms.forEach(r => { a += r.w * r.h; if (!r.aberto || r.t === 'varanda' || r.t === 'garagem' || r.t === 'pilotis') { /* coberta */ } if (!r.aberto) au += RES.util(r, { eInt }).a; else aa += r.w * r.h; });
    /* meia parede externa em volta */
    const per = d.segs.filter(s => s.tipo === 'ext' || s.tipo === 'aberto').filter(s => !s.P || !s.N).reduce((s, x) => s + x.L, 0);
    a += per * eExt / 2;
    const descob = l.k === 'superior' ? d.rooms.filter(r => r.t === 'varanda' && /terra/i.test(r.nome)).reduce((s, r) => s + r.w * r.h, 0) : 0;
    a -= descob;
    pav.push({ nome: l.nome, k: l.k, a: r2(a), util: r2(au), aberta: r2(aa) });
    tot += a; util += au;
    if (l.i === 0) proj = a;
  });
  /* projeção = maior pavimento */
  proj = Math.max.apply(null, pav.map(p => p.a).concat([0]));
  if (E.tipo === 'edificio') unidades = Math.max(1, ((+E.pav || 1) - 1)) * (R.G.nA || 2) + (E.terreo === 'apartamentos' ? (R.G.nA || 2) : 0);
  const livre = At - proj - (+T.pavExt || 0);
  return { At: r2(At), pav, tot: r2(tot), proj: r2(proj), util: r2(util), TO: At ? proj / At : 0, CA: At ? tot / At : 0, TP: At ? Math.max(0, livre - 0.0) / At : 0, unidades };
};

/* ═════════════ ESGOTO — NBR 7229 / NBR 13969 / NBR 8160 ═════════════ */
RES.CONTRIB = { alto: { n: 'Padrão alto', c: 160 }, medio: { n: 'Padrão médio', c: 130 }, baixo: { n: 'Padrão baixo', c: 100 } };
RES.SOLOS = {
  areia: { n: 'Areia grossa / cascalho (infiltra muito)', ci: 90 },
  arenoso: { n: 'Areia fina / solo arenoso', ci: 60 },
  silte: { n: 'Silte / areia argilosa', ci: 40 },
  argiloso: { n: 'Argila arenosa / silte argiloso', ci: 25 },
  argila: { n: 'Argila compacta (infiltra pouco)', ci: 12 }
};
/* T — período de detenção (dias), NBR 7229 tab. 2 */
function tDet(Cd) {
  const T = [[1500, 1.00], [3000, 0.92], [4500, 0.83], [6000, 0.75], [7500, 0.67], [9000, 0.58]];
  for (const [l, t] of T) if (Cd <= l) return t;
  return 0.50;
}
/* K — taxa de acumulação de lodo (dias), NBR 7229 tab. 3: [limpeza anos][faixa temp] */
const KTAB = { 1: [94, 65, 57], 2: [134, 105, 97], 3: [174, 145, 137], 4: [214, 185, 177], 5: [254, 225, 217] };
/* TDH do filtro anaeróbio (dias), NBR 13969 tab. 4: faixas de vazão × temperatura (<15, 15–25, >25 °C) */
function tFiltro(Cd, faixa) {
  const T = [[1500, [1.17, 1.00, 0.92]], [3000, [1.08, 0.92, 0.83]], [4500, [1.00, 0.83, 0.75]], [6000, [0.92, 0.75, 0.67]], [7500, [0.83, 0.67, 0.58]], [9000, [0.75, 0.58, 0.50]]];
  for (const [l, t] of T) if (Cd <= l) return t[faixa];
  return [0.75, 0.50, 0.50][faixa];
}
RES.esgoto = function (P, R) {
  const S = P.esg, avisos = [];
  /* contribuintes */
  let dorm = 0, wc = 0, coz = 0;
  const reps = {};
  R.lista.forEach(l => reps[l.k] = (reps[l.k] || 0) + 1);
  Object.keys(R.pav).forEach(k => {
    const rep = reps[k] || 0;
    R.pav[k].rooms.forEach(r => {
      if (r.t === 'quarto' || r.t === 'suite') dorm += rep;
      if ((TIPOS[r.t] || {}).wc) wc += rep;
      if (r.t === 'cozinha') coz += rep;
    });
  });
  const N = Math.max(1, dorm * (+S.pq || 2) + (+S.extra || 0));
  const C = (RES.CONTRIB[S.padrao] || RES.CONTRIB.medio).c, Lf = 1;
  const Cd = N * C;
  const out = { N, dorm, wc, coz, C, Lf, Cd, avisos, destino: S.destino };
  /* caixa de gordura (NBR 8160) */
  if (coz <= 1) out.cg = { tipo: 'CGP — pequena (1 cozinha)', d: 0.30, v: 18 };
  else if (coz <= 2) out.cg = { tipo: 'CGS — simples (até 2 cozinhas)', d: 0.40, v: 31 };
  else if (coz <= 12) out.cg = { tipo: 'CGD — dupla (até 12 cozinhas)', d: 0.60, v: 120 };
  else out.cg = { tipo: 'CGE — especial (> 12 cozinhas)', d: null, v: 2 * coz + 20 };
  out.ramal = { dn: wc > 0 ? 100 : 75, i: 0.01 };
  if (S.destino === 'rede') {
    out.texto = 'Ligação à rede pública coletora: caixas de inspeção (60 × 60 cm) nas mudanças de direção e a no máximo 25 m entre si, ramal predial PVC DN 100 com declividade mínima de 1 %, ligado à rede na testada do lote.';
    return out;
  }
  const faixaT = cl((+S.temp || 3) - 1, 0, 2);
  const lim = cl(+S.limpeza || 1, 1, 5);
  const Tt = tDet(Cd);
  const Kk = KTAB[lim][faixaT];
  const V = 1000 + N * (C * Tt + Kk * Lf);
  out.fossa = { T: Tt, K: Kk, V: r2(V), Vm3: r3(V / 1000) };
  const Vm3 = V / 1000;
  let hMin = 1.20, hMax = 2.20;
  if (Vm3 > 6) { hMin = 1.50; hMax = 2.50; }
  if (Vm3 > 10) { hMin = 1.80; hMax = 2.80; }
  let h = cl(hMin + 0.2, hMin, hMax);
  if (S.forma === 'cil') {
    let D = Math.max(1.10, Math.sqrt(4 * Vm3 / (Math.PI * h)));
    D = Math.ceil(D * 10) / 10;
    h = Math.max(hMin, Vm3 / (Math.PI * D * D / 4));
    if (h > hMax) { D = Math.ceil(Math.sqrt(4 * Vm3 / (Math.PI * hMax)) * 10) / 10; h = Vm3 / (Math.PI * D * D / 4); }
    h = Math.max(hMin, Math.ceil(h * 100) / 100);
    out.fossa.forma = 'cilíndrico'; out.fossa.D = r2(D); out.fossa.h = r2(h);
    out.fossa.dim = 'Ø ' + D.toFixed(2).replace('.', ',') + ' m × h útil ' + h.toFixed(2).replace('.', ',') + ' m';
    out.fossa.planta = { tipo: 'c', d: D + 0.2 };
  } else {
    let Wf = Math.max(0.80, Math.sqrt(Vm3 / (h * 2)));
    Wf = Math.ceil(Wf * 10) / 10;
    let Lc = Math.ceil(Vm3 / (h * Wf) * 10) / 10;
    if (Lc < 2 * Wf) Lc = 2 * Wf;
    if (Lc > 4 * Wf) { Wf = Math.ceil(Math.sqrt(Vm3 / (h * 4)) * 10) / 10; Lc = Math.ceil(Vm3 / (h * Wf) * 10) / 10; }
    h = Math.max(hMin, Math.ceil(Vm3 / (Wf * Lc) * 100) / 100);
    out.fossa.forma = 'prismático retangular'; out.fossa.W = r2(Wf); out.fossa.L = r2(Lc); out.fossa.h = r2(h);
    out.fossa.dim = r2(Lc).toFixed(2).replace('.', ',') + ' × ' + r2(Wf).toFixed(2).replace('.', ',') + ' m × h útil ' + h.toFixed(2).replace('.', ',') + ' m';
    out.fossa.planta = { tipo: 'r', w: Lc + 0.3, h: Wf + 0.3 };
  }
  out.fossa.hMin = hMin; out.fossa.hMax = hMax;
  /* filtro anaeróbio */
  if (S.filtro) {
    const tf = tFiltro(Cd, faixaT);
    const Vu = Math.max(1000, 1.6 * N * C * tf);
    const hl = 1.20;
    const A = Vu / 1000 / hl;
    let D = Math.max(0.95, Math.sqrt(4 * A / Math.PI));
    D = Math.ceil(D * 10) / 10;
    out.filtro = { T: tf, V: r2(Vu), Vm3: r3(Vu / 1000), hl, A: r2(A), D: r2(D), htot: r2(hl + 0.30 + 0.30), dim: 'Ø ' + D.toFixed(2).replace('.', ',') + ' m, leito 1,20 m (com fundo falso), altura total ≈ ' + (hl + 0.6).toFixed(2).replace('.', ',') + ' m' };
  }
  /* sumidouro */
  let Ci;
  if (+S.perc > 0) Ci = 490 / (+S.perc + 2.5);
  else if (+S.ci > 0) Ci = +S.ci;
  else Ci = (RES.SOLOS[S.solo] || RES.SOLOS.arenoso).ci;
  const Ainf = Cd / Ci;
  const D = cl(+S.dSum || 1.5, 1.0, 3.0);
  const hmaxSol = (+S.lencol || 3) - 1.50 - (+S.prof || 0.6);
  let n = 1, hs;
  for (n = 1; n <= 12; n++) {
    hs = (Ainf / n - Math.PI * D * D / 4) / (Math.PI * D);
    if (hs <= Math.max(0.5, Math.min(4.0, hmaxSol))) break;
  }
  hs = Math.max(0.50, Math.ceil(hs * 10) / 10);
  out.sum = { Ci: r2(Ci), A: r2(Ainf), D: r2(D), h: r2(hs), n, hmaxSol: r2(hmaxSol), dist: r2(Math.max(3 * D, 1.5)), dim: n + ' × Ø ' + D.toFixed(2).replace('.', ',') + ' m × h útil ' + hs.toFixed(2).replace('.', ',') + ' m' };
  if (hmaxSol < 0.5) avisos.push({ n: 'erro', t: 'Sumidouro: o lençol freático está raso demais (' + (+S.lencol).toFixed(2).replace('.', ',') + ' m). O fundo precisa ficar ≥ 1,50 m acima do lençol — use vala de infiltração ou ligação à rede.' });
  if (n > 3) avisos.push({ n: 'alerta', t: 'São necessários ' + n + ' sumidouros: considere vala de infiltração ou ligação à rede.' });
  if (Cd > 9000) avisos.push({ n: 'alerta', t: 'Contribuição de ' + Cd + ' L/dia: sistema grande. Para edifícios, prefira a ligação à rede ou estação compacta.' });
  return out;
};

G.RES = RES;
if (typeof module !== 'undefined') module.exports = RES;
})(typeof window !== 'undefined' ? window : globalThis);
