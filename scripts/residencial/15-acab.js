/* ═══════════════════════════════════════════════════════════════════
   ACABAMENTOS — pintura e revestimentos (áreas e lista estimada)
   As áreas saem da planta gerada; vãos de portas e janelas são
   descontados integralmente. Consumos de material = ESTIMATIVA
   (valores usuais de fabricantes) — confira na embalagem do produto.
   ═══════════════════════════════════════════════════════════════════ */
(function (G) {
'use strict';
const RES = G.RES || (typeof require !== 'undefined' ? require('./10-motor.js') : null);
const r2 = v => Math.round(v * 100) / 100;

RES.PISOS = {
  ceramica: { n: 'Cerâmica', rev: 1, arg: 5 },
  porcelanato: { n: 'Porcelanato', rev: 1, arg: 6, porc: 1 },
  vinilico: { n: 'Piso vinílico', cola: 0.35 },
  laminado: { n: 'Piso laminado (com manta)' },
  cimentado: { n: 'Cimentado liso / queimado' },
  nenhum: { n: '— sem piso —' }
};
RES.PAREDES = {
  acrilica: { n: 'Massa corrida + pintura acrílica', massa: 1, pint: 1 },
  pva: { n: 'Massa corrida + pintura látex PVA', massa: 1, pint: 1 },
  textura: { n: 'Textura acrílica', tex: 1 },
  acrilicaSem: { n: 'Pintura acrílica direto no reboco', pint: 1 },
  nenhum: { n: '— sem acabamento (só reboco) —' }
};
RES.AZULEJOS = { ceramica: { n: 'Cerâmica / azulejo', arg: 5 }, porcelanato: { n: 'Porcelanato', arg: 6 } };
RES.TETOS = {
  pintura: { n: 'Massa + pintura na laje', massa: 1, pint: 1 },
  gesso: { n: 'Forro de gesso + pintura', forro: 1, pint: 1 },
  pvc: { n: 'Forro de PVC', forro: 1 },
  madeira: { n: 'Forro de madeira', forro: 1 },
  nenhum: { n: '— sem forro / telha aparente —' }
};
RES.RODAPES = { ceramica: 'Rodapé cerâmico 7 cm', porcelanato: 'Rodapé de porcelanato 10 cm', madeira: 'Rodapé de madeira / MDF', poliestireno: 'Rodapé de poliestireno', nenhum: '— sem rodapé —' };
RES.FACHADAS = {
  textura: { n: 'Textura acrílica', tex: 1 },
  acrilica: { n: 'Pintura acrílica (2 demãos)', pint: 1 },
  ceramica: { n: 'Revestimento cerâmico (pastilha/placa)', rev: 1, arg: 6 },
  nenhum: { n: '— sem acabamento —' }
};

/* padrões por tipo de ambiente */
const MOLHADO = { piso: 'ceramica', parede: 'acrilica', azH: 2.20, azul: 'ceramica', teto: 'pvc', rodape: 'nenhum', corP: '#f3f1ea', corT: '#ffffff', corPiso: '#d9d4c7' };
const SECO = { piso: 'ceramica', parede: 'acrilica', azH: 0, azul: 'ceramica', teto: 'pintura', rodape: 'ceramica', corP: '#f1ece1', corT: '#ffffff', corPiso: '#cdbfa8' };
RES.ACAB_PADRAO = {
  sala: SECO, jantar: SECO, quarto: Object.assign({}, SECO, { piso: 'laminado', rodape: 'madeira', corPiso: '#b48a5a' }),
  suite: Object.assign({}, SECO, { piso: 'laminado', rodape: 'madeira', corPiso: '#b48a5a' }),
  escritorio: Object.assign({}, SECO, { piso: 'laminado', rodape: 'madeira', corPiso: '#b48a5a' }),
  closet: Object.assign({}, SECO, { piso: 'laminado', rodape: 'madeira', corPiso: '#b48a5a' }),
  circulacao: SECO, hall: Object.assign({}, SECO, { piso: 'porcelanato', rodape: 'porcelanato', corPiso: '#d8d6d0' }),
  escada: Object.assign({}, SECO, { piso: 'porcelanato', rodape: 'porcelanato', corPiso: '#d8d6d0' }),
  cozinha: Object.assign({}, MOLHADO, { azH: 1.50, teto: 'pintura' }), servico: Object.assign({}, MOLHADO, { azH: 1.50, teto: 'pintura' }),
  banheiro: MOLHADO, banhoSuite: MOLHADO, lavabo: Object.assign({}, MOLHADO, { azH: 1.10 }), wcLoja: MOLHADO,
  despensa: SECO, loja: Object.assign({}, SECO, { piso: 'porcelanato', rodape: 'porcelanato' }),
  varanda: { piso: 'ceramica', parede: 'nenhum', azH: 0, azul: 'ceramica', teto: 'pintura', rodape: 'ceramica', corP: '#f1ece1', corT: '#ffffff', corPiso: '#b9a88e' },
  garagem: { piso: 'cimentado', parede: 'nenhum', azH: 0, azul: 'ceramica', teto: 'nenhum', rodape: 'nenhum', corP: '#e7e3da', corT: '#ffffff', corPiso: '#a7a39b' },
  pilotis: { piso: 'cimentado', parede: 'nenhum', azH: 0, azul: 'ceramica', teto: 'pintura', rodape: 'nenhum', corP: '#e7e3da', corT: '#ffffff', corPiso: '#a7a39b' }
};
RES.ACAB_GERAL = { fachada: 'textura', corFach: '#e9dcc4', corDet: '#7a5a3a', reboco: true, eInt: 0.02, eExt: 0.025, demaos: 2, perda: 0.10 };

/* acabamento efetivo de um ambiente (padrão do tipo + o que o usuário mudou) */
RES.acabDe = function (P, r) {
  const A = P.acab || {};
  const base = RES.ACAB_PADRAO[r.t] || SECO;
  const porTipo = (A.tipo || {})[r.t] || {};
  const k = r.ref || r.id;
  const porAmb = (A.amb || {})[k] || {};
  return Object.assign({}, base, porTipo, porAmb);
};
RES.acabGeral = function (P) { return Object.assign({}, RES.ACAB_GERAL, (P.acab || {}).geral || {}); };

/* parte de um vão que fica abaixo da altura h (para o azulejo) */
function vaoAbaixo(a, h) { const p = a.peit || 0; return Math.max(0, Math.min(h, p + a.h) - p) * a.w; }

RES.acabamentos = function (P, R) {
  const AG = RES.acabGeral(P);
  const reps = {}; R.lista.forEach(l => reps[l.k] = (reps[l.k] || 0) + 1);
  const pdDe = {}; R.lista.forEach(l => pdDe[l.k] = l.pd);
  const eInt = +P.estr.eInt || 0.15;
  const linhas = [];
  const tot = { piso: {}, azul: {}, parede: {}, teto: {}, rodape: {}, fach: 0, fachVaos: 0, reboco: 0, rebocoExt: 0, chapisco: 0 };
  const soma = (o, k, v) => { o[k] = (o[k] || 0) + v; };
  Object.keys(R.pav).forEach(k => {
    const d = R.pav[k], n = reps[k] || 0; if (!n) return;
    const pd = pdDe[k] || 2.8;
    d.rooms.forEach(r => {
      if (r.t === 'poco' || r.t === 'elevador') return;
      const ac = RES.acabDe(P, r);
      const u = RES.util(r, { eInt });
      const per = 2 * (u.w + u.h);
      const vaos = d.ab.filter(a => a.r1 === r || a.r2 === r);
      /* paredes reais do ambiente (sem os lados integrados/abertos) */
      const lados = d.segs.filter(s => (s.P === r || s.N === r) && (s.tipo === 'int' || s.tipo === 'ext')).reduce((t, s) => t + s.L, 0);
      const perPar = r.aberto ? 0 : Math.min(per, lados);
      const Avao = vaos.reduce((t, a) => t + a.w * a.h, 0);
      const bruta = perPar * pd;
      const azH = Math.min(+ac.azH || 0, pd);
      const Aaz = azH > 0 ? Math.max(0, perPar * azH - vaos.reduce((t, a) => t + vaoAbaixo(a, azH), 0)) : 0;
      const Apar = Math.max(0, bruta - Avao - Aaz);
      const portas = vaos.filter(a => a.tipo !== 'janela').reduce((t, a) => t + a.w, 0);
      const rod = (ac.rodape !== 'nenhum' && !r.aberto) ? Math.max(0, perPar - portas) : (r.t === 'varanda' && ac.rodape !== 'nenhum' ? Math.max(0, lados - portas) : 0);
      const piso = ac.piso === 'nenhum' ? 0 : u.a;
      const teto = ac.teto === 'nenhum' ? 0 : (r.t === 'escada' ? u.a : u.a);
      const L = { pav: k, rep: n, r, nome: r.nome, t: r.t, ac, piso: r2(piso), az: r2(Aaz), par: r2(ac.parede === 'nenhum' ? 0 : Apar), teto: r2(teto), rod: r2(rod), vaos: r2(Avao), reb: r2(Math.max(0, bruta - Avao)) };
      linhas.push(L);
      if (piso) soma(tot.piso, ac.piso, piso * n);
      if (Aaz) soma(tot.azul, ac.azul || 'ceramica', Aaz * n);
      if (L.par) soma(tot.parede, ac.parede, L.par * n);
      if (teto) soma(tot.teto, ac.teto, teto * n);
      if (rod) soma(tot.rodape, ac.rodape, rod * n);
      tot.reboco += L.reb * n + (ac.teto === 'pintura' ? teto * n : 0);
    });
    /* fachada: paredes que dão para fora */
    const hPav = pd + (R.niv.laje || 0.12);
    const ext = d.segs.filter(s => s.tipo === 'ext' && (!s.P || !s.N || (s.P && s.P.aberto) || (s.N && s.N.aberto)));
    const Lext = ext.reduce((t, s) => t + s.L, 0);
    const vext = d.ab.filter(a => ext.some(s => s.i === a.s)).reduce((t, a) => t + a.w * a.h, 0);
    tot.fach += Lext * hPav * n; tot.fachVaos += vext * n;
  });
  /* platibanda / oitão aproximado */
  const plat = P.edif.cob === 'laje' ? (+P.edif.platibanda || 1) : 0.5;
  const perimTopo = 2 * ((R.W || 0) + (R.D || 0));
  tot.fach += perimTopo * plat;
  const fachLiq = Math.max(0, tot.fach - tot.fachVaos);
  tot.fachLiq = fachLiq;
  tot.rebocoExt = fachLiq;
  tot.chapisco = tot.reboco + fachLiq;

  /* ── lista de materiais (estimativa) ── */
  const perda = 1 + (+AG.perda || 0.10);
  const dem = +AG.demaos || 2;
  const mat = [];
  const add = (grupo, item, q, un, emb, obs) => { if (q > 0.0001) mat.push({ grupo, item, q: r2(q), un, emb: emb || '', obs: obs || '' }); };
  const pacote = (q, tam, nome) => Math.ceil(q / tam - 1e-9) + ' ' + nome + (Math.ceil(q / tam - 1e-9) > 1 ? 's' : '') + ' de ' + String(tam).replace('.', ',');
  /* revestimentos cerâmicos */
  let argKg = 0, rejKg = 0;
  Object.keys(tot.piso).forEach(k => {
    const A = tot.piso[k], T = RES.PISOS[k] || {};
    if (T.rev) { add('Pisos', T.n, A * perda, 'm²', '', '+' + Math.round((perda - 1) * 100) + ' % de perda/recorte'); argKg += A * T.arg; rejKg += A * 0.30; }
    else if (k === 'vinilico') { add('Pisos', T.n, A * perda, 'm²'); add('Pisos', 'Cola para piso vinílico', A * T.cola, 'kg', pacote(A * T.cola, 4, 'balde') + ' kg'); }
    else if (k === 'laminado') { add('Pisos', T.n, A * perda, 'm²'); add('Pisos', 'Manta para piso laminado', A * 1.05, 'm²'); }
    else if (k === 'cimentado') add('Pisos', T.n + ' (argamassa 3 cm)', A * 0.03, 'm³', '', A.toFixed(2).replace('.', ',') + ' m² × 3 cm');
  });
  Object.keys(tot.azul).forEach(k => {
    const A = tot.azul[k], T = RES.AZULEJOS[k] || RES.AZULEJOS.ceramica;
    add('Paredes', T.n + ' (parede)', A * perda, 'm²', '', '+' + Math.round((perda - 1) * 100) + ' %'); argKg += A * T.arg; rejKg += A * 0.25;
  });
  const FT = RES.FACHADAS[AG.fachada] || {};
  if (FT.rev) { add('Fachada', FT.n, fachLiq * perda, 'm²'); argKg += fachLiq * FT.arg; rejKg += fachLiq * 0.35; }
  if (argKg) add('Assentamento', 'Argamassa colante (AC-II/AC-III)', argKg, 'kg', pacote(argKg, 20, 'saco') + ' kg', '≈ 5 kg/m² (porcelanato 6 kg/m²)');
  if (rejKg) add('Assentamento', 'Rejunte', rejKg, 'kg', pacote(rejKg, 5, 'saco') + ' kg', '≈ 0,25–0,35 kg/m² (depende da junta)');
  /* rodapé */
  Object.keys(tot.rodape).forEach(k => add('Rodapé', RES.RODAPES[k] || k, tot.rodape[k] * perda, 'm'));
  /* forros */
  Object.keys(tot.teto).forEach(k => { const T = RES.TETOS[k] || {}; if (T.forro) add('Teto', T.n, tot.teto[k] * perda, 'm²'); });
  /* pintura interna */
  let massa = 0, pintA = 0, pvaA = 0, texA = 0, selA = 0;
  Object.keys(tot.parede).forEach(k => {
    const A = tot.parede[k], T = RES.PAREDES[k] || {};
    if (T.massa) massa += A; if (T.tex) texA += A;
    if (T.pint) { if (k === 'pva') pvaA += A; else pintA += A; }
    if (k !== 'nenhum') selA += A;
  });
  Object.keys(tot.teto).forEach(k => {
    const A = tot.teto[k], T = RES.TETOS[k] || {};
    if (T.massa) massa += A; if (T.pint) { pintA += A; selA += A; }
  });
  if (FT.tex) { texA += fachLiq; selA += fachLiq; }
  if (FT.pint) { pintA += fachLiq; selA += fachLiq; }
  if (selA) add('Pintura', 'Selador acrílico', selA * 0.10, 'L', pacote(selA * 0.10, 18, 'lata') + ' L', '≈ 0,10 L/m², 1 demão');
  if (massa) add('Pintura', 'Massa corrida / acrílica', massa * 0.5 * dem, 'kg', pacote(massa * 0.5 * dem, 25, 'barrica') + ' kg', '≈ 0,5 kg/m² por demão × ' + dem);
  if (pintA) add('Pintura', 'Tinta acrílica', pintA * dem / 10, 'L', pacote(pintA * dem / 10, 18, 'lata') + ' L', '≈ 10 m²/L por demão × ' + dem + ' demãos');
  if (pvaA) add('Pintura', 'Tinta látex PVA', pvaA * dem / 10, 'L', pacote(pvaA * dem / 10, 18, 'lata') + ' L', '≈ 10 m²/L por demão × ' + dem);
  if (texA) add('Pintura', 'Textura acrílica', texA * 1.5, 'kg', pacote(texA * 1.5, 25, 'balde') + ' kg', '≈ 1,5 kg/m²');
  /* argamassas de base */
  if (AG.reboco) {
    add('Base', 'Chapisco (área)', tot.chapisco, 'm²', '', 'paredes internas, tetos pintados e fachada');
    add('Base', 'Reboco / massa única interna', tot.reboco * (+AG.eInt || 0.02), 'm³', '', r2(tot.reboco).toFixed(2).replace('.', ',') + ' m² × ' + Math.round((+AG.eInt || 0.02) * 100) + ' cm');
    add('Base', 'Reboco externo (fachada)', fachLiq * (+AG.eExt || 0.025), 'm³', '', r2(fachLiq).toFixed(2).replace('.', ',') + ' m² × ' + ((+AG.eExt || 0.025) * 100).toFixed(1).replace('.', ',') + ' cm');
  }
  const fx = o => { const z = {}; Object.keys(o).forEach(k => z[k] = r2(o[k])); return z; };
  return { linhas, tot: { piso: fx(tot.piso), azul: fx(tot.azul), parede: fx(tot.parede), teto: fx(tot.teto), rodape: fx(tot.rodape), fach: r2(tot.fach), fachVaos: r2(tot.fachVaos), fachLiq: r2(fachLiq), reboco: r2(tot.reboco), chapisco: r2(tot.chapisco) }, mat, AG };
};

if (typeof module !== 'undefined') module.exports = RES;
})(typeof window !== 'undefined' ? window : globalThis);
