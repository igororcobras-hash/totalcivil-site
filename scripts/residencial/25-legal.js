/* ═══════════════════════════════════════════════════════════════════
   LEGALIZAÇÃO E HABITE-SE — dados do processo, quadros (áreas e
   esquadrias), conferência dos índices e lista de documentos.
   ATENÇÃO: cada prefeitura tem o seu Código de Obras e a sua lista de
   documentos; aqui está a lista usual, que o usuário ajusta.
   ═══════════════════════════════════════════════════════════════════ */
(function (G) {
'use strict';
const RES = G.RES || (typeof require !== 'undefined' ? require('./10-motor.js') : null);
const r2 = v => Math.round(v * 100) / 100;
const f2 = v => (+v).toFixed(2).replace('.', ',');

RES.PROCESSOS = {
  aprovacao: 'Aprovação de projeto (licença para construir)',
  legalizacao: 'Legalização de obra já construída',
  acrescimo: 'Legalização / licença de acréscimo',
  habitese: 'Habite-se (obra concluída)'
};
RES.USOS = {
  unifamiliar: 'Residencial unifamiliar', multifamiliar: 'Residencial multifamiliar', misto: 'Uso misto (residencial + comercial)'
};
RES.legalPadrao = function () {
  return {
    proc: 'aprovacao', uso: '', proprietario: '', docProp: '', tel: '', email: '',
    inscricao: '', matricula: '', cartorio: '', zona: '', loteamento: '',
    resp: '', titulo: 'Engenheiro(a) Civil', conselho: 'CREA', registro: '', art: '',
    autor: '', autorReg: '', exist: 0, prancha: 'A1', data: '', modoPranchas: 'unica', formatoUnica: 'auto'
  };
};
RES.legal = function (P) {
  const L = Object.assign(RES.legalPadrao(), P.legal || {});
  if (!L.uso) L.uso = P.edif.tipo === 'edificio' ? (P.edif.terreo === 'comercial' ? 'misto' : 'multifamiliar') : 'unifamiliar';
  if (!L.resp && P.resp) L.resp = P.resp;
  return L;
};

/* ── quadro de esquadrias: mesmo tipo e medidas = mesmo código ── */
RES.esquadrias = function (P, R) {
  const reps = {}; R.lista.forEach(l => reps[l.k] = (reps[l.k] || 0) + 1);
  const mapa = new Map(), lista = [];
  const cont = { porta: 0, janela: 0, portajanela: 0 };
  const pre = { porta: 'P', janela: 'J', portajanela: 'PJ' };
  Object.keys(R.pav).forEach(k => R.pav[k].ab.forEach(a => {
    if (a.tipo === 'vao') { a.cod = ''; return; }
    const molh = a.r1 && (RES.TIPOS[a.r1.t] || {}).wc;
    const mat = a.r1 && a.r1.t === 'elevador' ? 'porta de pavimento do elevador (fornecida pelo fabricante)' : a.tipo === 'porta' ? (a.entrada || !a.r2 ? 'madeira maciça / alumínio (externa)' : (molh ? 'madeira semi-oca, resistente à umidade' : 'madeira semi-oca'))
      : (molh ? 'alumínio, basculante, vidro mini-boreal' : (a.tipo === 'portajanela' ? 'alumínio, de correr, vidro liso 6 mm' : 'alumínio, de correr, vidro liso 4 mm'));
    const ch = a.tipo + '|' + r2(a.w) + '|' + r2(a.h) + '|' + r2(a.peit || 0) + '|' + mat;
    let q = mapa.get(ch);
    if (!q) {
      cont[a.tipo]++;
      q = { cod: pre[a.tipo] + cont[a.tipo], tipo: a.tipo, w: r2(a.w), h: r2(a.h), peit: r2(a.peit || 0), mat, qt: 0, locais: new Set() };
      mapa.set(ch, q); lista.push(q);
    }
    q.qt += reps[k] || 0;
    if (a.r1) q.locais.add(a.r1.nome.replace(/ \d+$/, ''));
    a.cod = q.cod;
  }));
  lista.forEach(q => { q.locais = [...q.locais].join(', '); q.area = r2(q.w * q.h); });
  return lista;
};

/* ── quadro de áreas e índices urbanísticos ── */
RES.quadroAreas = function (P, R) {
  const A = R.areas, T = P.terreno, L = RES.legal(P);
  const linhas = [];
  linhas.push(['Área do terreno', A.At, 'm²']);
  const porK = {};
  A.pav.forEach(p => { porK[p.k] = porK[p.k] || { nome: p.nome, a: p.a, n: 0 }; porK[p.k].n++; });
  Object.keys(porK).forEach(k => { const p = porK[k]; linhas.push([(p.n > 1 ? p.n + ' × ' : '') + (k === 'tipo' ? 'Pavimento tipo' : p.nome), r2(p.a * p.n), 'm²']); });
  linhas.push(['Área total construída', A.tot, 'm²']);
  if (+L.exist > 0) { linhas.push(['  — área existente a legalizar', r2(Math.min(+L.exist, A.tot)), 'm²']); linhas.push(['  — área a construir', r2(Math.max(0, A.tot - +L.exist)), 'm²']); }
  linhas.push(['Área de projeção (maior pavimento)', A.proj, 'm²']);
  linhas.push(['Área útil (dos ambientes)', A.util, 'm²']);
  const perm = r2(A.TP * A.At);
  if (+T.pavExt > 0) linhas.push(['Pisos externos impermeáveis (calçadas, acessos)', r2(+T.pavExt), 'm²']);
  linhas.push(['Área permeável (terreno − projeção − pisos externos)', perm, 'm²']);
  const ind = [
    { n: 'Taxa de ocupação (TO)', v: A.TO, max: +T.to, tipo: 'max', fmt: RES.pct },
    { n: 'Coeficiente de aproveitamento (CA)', v: A.CA, max: +T.ca, tipo: 'max', fmt: v => f2(v) },
    { n: 'Taxa de permeabilidade', v: A.TP, max: +T.perm, tipo: 'min', fmt: RES.pct }
  ].map(i => Object.assign(i, { ok: i.tipo === 'max' ? i.v <= i.max + 1e-6 : i.v >= i.max - 1e-6 }));
  /* recuos conferidos */
  const recuos = [
    { n: 'Recuo de frente', v: +T.recF }, { n: 'Afastamento lateral esquerdo', v: +T.recL },
    { n: 'Afastamento lateral direito', v: r2((+T.testada || 0) - (+T.recL || 0) - R.G.W) }, { n: 'Afastamento de fundos', v: r2((+T.prof || 0) - (+T.recF || 0) - R.G.D) }
  ];
  const cob = RES.COBERTURAS[P.edif.cob] || RES.COBERTURAS.ceramica;
  const ztop = R.niv.topo + R.niv.laje;
  const alt = r2(ztop + (cob.laje ? (+P.edif.platibanda || 1) : (R.G.D / 2) * cob.inc));
  return { linhas, ind, recuos, altura: alt, nPav: R.niv.L.length, unidades: A.unidades, uso: RES.USOS[L.uso] || L.uso };
};

/* ── documentos para aprovação / legalização / habite-se ── */
RES.documentos = function (P, R) {
  const L = RES.legal(P), es = R.esg;
  const tem = v => !!(v && String(v).trim());
  const D = [];
  const add = (g, t, ok, obs, prog) => D.push({ g, t, ok: ok === null ? null : !!ok, obs: obs || '', prog: !!prog });
  const projeto = !R.avisos.some(a => a.n === 'erro');
  /* gerados pelo programa */
  add('Projeto (gerado aqui)', 'Planta de situação e locação com recuos, norte e rua', true, 'Prancha 01', 1);
  add('Projeto (gerado aqui)', 'Quadro de áreas e índices (TO, CA, permeabilidade)', true, 'Prancha 01', 1);
  add('Projeto (gerado aqui)', 'Plantas baixas cotadas de todos os pavimentos', true, 'Prancha 02', 1);
  add('Projeto (gerado aqui)', 'Planta de cobertura', true, 'Prancha 03', 1);
  add('Projeto (gerado aqui)', 'Cortes AA e BB (pés-direitos, níveis, cobertura)', true, 'Prancha 03', 1);
  add('Projeto (gerado aqui)', 'Fachada frontal', true, 'Prancha 03', 1);
  add('Projeto (gerado aqui)', 'Quadro de esquadrias', true, 'Prancha 02', 1);
  add('Projeto (gerado aqui)', es && es.destino === 'rede' ? 'Esquema de ligação à rede de esgoto' : 'Tanque séptico, filtro e sumidouro: detalhe e memorial de cálculo (NBR 7229 / 13969)', true, 'Prancha 04 + memorial', 1);
  add('Projeto (gerado aqui)', 'Memorial descritivo', true, 'Memorial (Word)', 1);
  add('Projeto (gerado aqui)', 'Projeto sem erros na verificação do programa', projeto, projeto ? '' : 'Corrija os erros na aba Verificação', 1);
  add('Carimbo e responsabilidade', 'Nome do proprietário', tem(L.proprietario));
  add('Carimbo e responsabilidade', 'CPF / CNPJ do proprietário', tem(L.docProp));
  add('Carimbo e responsabilidade', 'Responsável técnico e registro (' + L.conselho + ')', tem(L.resp) && tem(L.registro));
  add('Carimbo e responsabilidade', L.conselho === 'CAU' ? 'RRT de projeto' + (L.proc === 'aprovacao' ? ' e de execução' : '') : 'ART de projeto' + (L.proc === 'aprovacao' ? ' e de execução' : ''), tem(L.art), 'Emitir no site do ' + L.conselho);
  add('Carimbo e responsabilidade', 'Inscrição imobiliária (IPTU)', tem(L.inscricao));
  add('Carimbo e responsabilidade', 'Zona / uso do solo conforme a lei municipal', tem(L.zona), 'Confira TO, CA, gabarito e recuos da zona');
  /* documentos externos */
  add('Documentos do imóvel e do proprietário', 'Certidão de ônus reais / matrícula atualizada (RGI)', tem(L.matricula) ? null : false, tem(L.matricula) ? 'Matrícula ' + L.matricula + ' — anexar certidão recente' : 'Pedir no Cartório de Registro de Imóveis');
  add('Documentos do imóvel e do proprietário', 'Documento de identidade e CPF do proprietário (ou contrato social)', null);
  add('Documentos do imóvel e do proprietário', 'Comprovante de quitação do IPTU / certidão negativa de débitos municipais', null);
  add('Documentos do imóvel e do proprietário', 'Requerimento padrão da prefeitura assinado', null);
  add('Documentos do imóvel e do proprietário', 'Taxa de licença paga (guia da prefeitura)', null);
  if (L.proc === 'legalizacao' || L.proc === 'acrescimo') {
    add('Legalização', 'Laudo técnico de estabilidade / habitabilidade da construção existente (com ART/RRT)', null, 'Exigido na maioria das prefeituras para obra pronta');
    add('Legalização', 'Fotografias das fachadas e da obra', null);
    add('Legalização', 'Indicação em cores: a construir (vermelho), existente (preto/azul), a demolir (amarelo)', null, 'Convenção usual; confira a da sua prefeitura');
  }
  if (P.edif.tipo === 'edificio') {
    add('Edifício', 'Projeto de prevenção e combate a incêndio aprovado (Corpo de Bombeiros)', null);
    add('Edifício', 'Projetos complementares: estrutural, hidrossanitário, elétrico (com ART/RRT)', null);
    add('Edifício', 'Viabilidade / carta de ligação da concessionária de água e esgoto', null);
  } else if (es && es.destino === 'rede') add('Saneamento', 'Viabilidade de ligação à rede de esgoto (concessionária)', null);
  if (L.proc === 'habitese' || L.proc === 'legalizacao') {
    add('Habite-se', 'Obra concluída conforme o projeto aprovado (vistoria da prefeitura)', null);
    add('Habite-se', 'Tanque séptico / filtro / sumidouro executados ou ligação à rede feita', null, 'A fiscalização costuma vistoriar antes de enterrar');
    add('Habite-se', 'Calçada (passeio) executada e número oficial afixado', null);
    add('Habite-se', 'Certificado de aprovação do Corpo de Bombeiros (quando exigido)', null);
    add('Habite-se', 'Declaração / certidão de destinação de resíduos da obra (quando exigida)', null);
    add('Habite-se', 'Comprovante de recolhimento do ISS da obra e matrícula CNO (Receita Federal) para averbação', null, 'Necessário para averbar a construção no RGI');
  }
  return D;
};
RES.f2 = f2;
if (typeof module !== 'undefined') module.exports = RES;
})(typeof window !== 'undefined' ? window : globalThis);
