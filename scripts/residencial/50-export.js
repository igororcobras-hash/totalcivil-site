/* ═══════════════════════════════════════════════════════════════════
   50-export.js — exportar (DWG, DXF, SVG, PNG, PDF, Word, Excel, JSON)
   e IMPORTAR DWG/DXF (do próprio programa = projeto inteiro; de outro
   autor = lote e cômodos pelas polilinhas fechadas com o nome dentro).
   ═══════════════════════════════════════════════════════════════════ */
const MARCA_DWG = 'TCRES1';
LAY.DADOS = [8, '#ffffff', 0];

/* projeto embutido no DWG/DXF: textos minúsculos na camada RES-DADOS, longe do desenho */
function b64DeTexto(t) { const b = new TextEncoder().encode(t); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
function textoDeB64(b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new TextDecoder().decode(u); }
function cenaComDados(C) {
  const D = cena(1); D.E.push(...C.E);
  const b = C.bbox(), x = b.x0, y = b.y0 - 6;
  const dados = b64DeTexto(JSON.stringify(P)), N = 180, n = Math.ceil(dados.length / N);
  for (let i = 0; i < n; i++) D.E.push({ t: 'T', x, y: y - i * 0.02, txt: MARCA_DWG + ':' + i + '/' + n + ':' + dados.slice(i * N, (i + 1) * N), h: 0.01, l: 'DADOS', ang: 0, al: 's' });
  return D;
}
function folhaUnica() {
  const L = pranchasAtuais();
  if (L.length === 1) return L[0].C;
  /* 4 pranchas lado a lado num desenho só */
  const F = cena(1); let x = 0;
  L.forEach(p => { const b = p.C.bbox(); const c = cena(1); c.E.push(...JSON.parse(JSON.stringify(p.C.E))); c.mover(x - b.x0, -b.y1); F.E.push(...c.E); x += (b.x1 - b.x0) + 4; });
  return F;
}

window.exportar = async function (k) {
  try {
    if (k === 'json') return baixar(nomeArq('.json'), JSON.stringify(P, null, 1), 'application/json');
    if (k === 'abrir') return $('#f-abrir').click();
    if (k === 'importar') return $('#f-dwg').click();
    if (k === 'svg') { const kk = selPav && R.pav[selPav] ? selPav : Object.keys(R.pav)[0]; return baixar(nomeArq('_planta.svg'), svgDe(plantaCena(P, R, kk)), 'image/svg+xml'); }
    if (k === 'png3d') { if (ABAS[ABA].k !== 't3') { ABA = ABAS.findIndex(a => a.k === 't3'); render(); toast('Abrindo o 3D… toque de novo em ⬇ PNG.'); return; } return t3PNG(); }
    if (k === 'dxf') { const C = cenaComDados(folhaUnica()); baixar(nomeArq('_pranchas.dxf'), dxfDe(C), 'application/dxf'); return toast('📐 DXF baixado (metros; plotar com 1 unidade = 20 mm, isto é, 1:50).', 5000); }
    if (k === 'dwg') {
      toast('Gerando DWG…');
      const C = cenaComDados(folhaUnica());
      try { const buf = await dwgDe(C); baixar(nomeArq('_pranchas.dwg'), new Blob([buf], { type: 'application/acad' })); toast('📐 DWG (AutoCAD 2000) baixado. Plotar com 1 unidade = 20 mm (1:50).', 5000); }
      catch (e) { console.warn(e); baixar(nomeArq('_pranchas.dxf'), dxfDe(C), 'application/dxf'); toast('⚠ Não foi possível gerar o DWG (' + h(e.message) + '). Baixei o DXF, que o AutoCAD também abre.', 6000); }
      return;
    }
    if (k === 'pdf') return imprimir();
    if (k === 'doc') return baixar(nomeArq('_memorial.doc'), docWord(), 'application/msword');
    if (k === 'xlsx') return planilha();
  } catch (e) { console.error(e); toast('⚠ Erro ao exportar: ' + h(e.message), 6000); }
};

/* ── Word (HTML que o Word abre) ── */
function docWord() {
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${h(P.nome)}</title>
<style>body{font-family:Arial;font-size:11pt}h1{font-size:16pt}h2{font-size:13pt;color:#12263f;margin-top:14pt}table{border-collapse:collapse;width:100%;margin:6pt 0}td,th{border:1px solid #999;padding:3pt 5pt;font-size:9.5pt;text-align:left}.n{text-align:right}</style></head>
<body><h1>MEMORIAL DESCRITIVO — ${h((P.nome || '').toUpperCase())}</h1>${memorialHTML()}
<p style="margin-top:40pt">_______________________________<br>${h(RES.legal(P).resp || 'Responsável técnico')}${RES.legal(P).registro ? '<br>' + h(RES.legal(P).conselho + ' ' + RES.legal(P).registro) : ''}</p></body></html>`;
}

/* ── PDF: impressão do navegador, uma folha por prancha no tamanho do papel + memorial em A4 ── */
function imprimir() {
  const L = pranchasAtuais(), lg = RES.legal(P);
  const w = window.open('', '_blank'); if (!w) return toast('O navegador bloqueou a janela de impressão. Permita pop-ups para este site.', 6000);
  const pags = L.map((p, i) => {
    const fmt = p.fmt || lg.prancha || 'A1', pp = PAPEL[fmt] || PAPEL.A1;
    return `<section class="folha f${i}" style="page:f${i}"><div style="width:${pp[0]}mm;height:${pp[1]}mm">${svgDe(p.C, { pad: p.unica ? 0 : 0.6, attr: 'preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%"' })}</div></section>
      <style>@page f${i}{size:${pp[0]}mm ${pp[1]}mm;margin:0}</style>`;
  }).join('');
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${h(P.nome)} — pranchas e memorial</title>
<style>body{margin:0;font-family:Arial,sans-serif}.folha{break-after:page}@page memo{size:A4;margin:18mm}.memo{page:memo;font-size:10.5pt}.memo table{border-collapse:collapse;width:100%}.memo td,.memo th{border:1px solid #999;padding:3px 5px;font-size:9pt;text-align:left}.memo h2{font-size:12.5pt;color:#12263f}
.aviso{font:14px Arial;background:#fff3cd;padding:10px}@media print{.aviso{display:none}}</style></head><body>
<div class="aviso">Na janela de impressão escolha <b>Salvar como PDF</b>, margens <b>Nenhuma</b> e escala <b>100 %</b>. Cada prancha sai no tamanho real da folha (${L.map(p => p.fmt || lg.prancha || 'A1').join(', ')}), o memorial em A4.</div>
${pags}<section class="memo"><h1>Memorial descritivo — ${h(P.nome)}</h1>${memorialHTML()}</section>
<script>setTimeout(()=>print(),600)<\/script></body></html>`);
  w.document.close();
}

/* ── Excel ── */
async function planilha() {
  const A = R.areas, Q = RES.quadroAreas(P, R), ES = RES.esquadrias(P, R), AC = RES.acabamentos(P, R), E = R.esg;
  const abas = {
    'Áreas': [['Descrição', 'Área (m²)']].concat(Q.linhas.map(l => [l[0], +(+l[1]).toFixed(2)])).concat([[], ['Índice', 'Projeto', 'Permitido', 'Situação']]).concat(Q.ind.map(i => [i.n, i.fmt(i.v), (i.tipo === 'max' ? 'máx. ' : 'mín. ') + i.fmt(i.max), i.ok ? 'atende' : 'NÃO atende'])),
    'Ambientes': [['Pavimento', 'Ambiente', 'Largura (m)', 'Comprimento (m)', 'Área (m²)']].concat([].concat(...R.lista.map(l => l.d.rooms.filter(r => r.t !== 'poco').map(r => [l.nome, r.nome, +r.w.toFixed(2), +r.h.toFixed(2), +(r.w * r.h).toFixed(2)])))),
    'Esquadrias': [['Código', 'Tipo', 'Largura (m)', 'Altura (m)', 'Peitoril (m)', 'Quantidade', 'Área unit. (m²)', 'Locais', 'Material']].concat(ES.map(e => [e.cod, e.tipo, e.w, e.h, e.peit || 0, e.qt, +(e.w * e.h).toFixed(2), e.locais, e.mat])),
    'Acabamentos por ambiente': [['Ambiente', 'Repetições', 'Piso (m²)', 'Pintura de parede (m²)', 'Azulejo (m²)', 'Teto (m²)', 'Rodapé (m)', 'Vãos descontados (m²)']].concat(AC.linhas.map(l => [l.nome, l.rep || 1, +(+l.piso).toFixed(2), +(+l.par).toFixed(2), +(+l.az).toFixed(2), +(+l.teto).toFixed(2), +(+l.rod).toFixed(2), +(+l.vaos).toFixed(2)])),
    'Materiais': [['Grupo', 'Material', 'Quantidade', 'Unidade', 'Embalagem', 'Observação']].concat(AC.mat.map(m => [m.grupo, m.item, +(+m.q).toFixed(2), m.un, m.emb || '', m.obs || ''])),
    'Esgoto': [['Parâmetro', 'Valor'], ['Destino', E.destino === 'rede' ? 'Rede pública' : 'Tanque séptico + ' + (E.filtro ? 'filtro + ' : '') + 'sumidouro'], ['Contribuintes N', E.N], ['C (L/pessoa·dia)', E.C], ['N·C (L/dia)', E.Cd], ['Caixa de gordura', E.cg.tipo]]
      .concat(E.fossa ? [['Tanque séptico V (L)', +E.fossa.V.toFixed(0)], ['Tanque séptico', E.fossa.dim]] : [])
      .concat(E.filtro ? [['Filtro V (L)', +E.filtro.V.toFixed(0)], ['Filtro', E.filtro.dim]] : [])
      .concat(E.sum ? [['Ci (L/m²·dia)', E.sum.Ci], ['Área de infiltração (m²)', +E.sum.A.toFixed(2)], ['Sumidouro(s)', E.sum.dim]] : [])
  };
  void A;
  try {
    if (!window.XLSX) await carregarScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
    const wb = XLSX.utils.book_new();
    Object.keys(abas).forEach(n => { const ws = XLSX.utils.aoa_to_sheet(abas[n]); ws['!cols'] = abas[n][0].map((_, j) => ({ wch: j ? 16 : 34 })); XLSX.utils.book_append_sheet(wb, ws, n.slice(0, 31)); });
    XLSX.writeFile(wb, nomeArq('_quantitativos.xlsx'));
  } catch (e) {
    const csv = Object.keys(abas).map(n => n + '\n' + abas[n].map(l => l.map(v => typeof v === 'number' ? String(v).replace('.', ',') : '"' + String(v).replace(/"/g, '""') + '"').join(';')).join('\n')).join('\n\n');
    baixar(nomeArq('_quantitativos.csv'), '﻿' + csv, 'text/csv');
    toast('Sem acesso à biblioteca do Excel: baixei em CSV (abre no Excel).', 5000);
  }
}

/* ═════════ IMPORTAR DWG / DXF ═════════ */
function lerDXF(txt) {
  /* leitor DXF ASCII simples: LINE, LWPOLYLINE, POLYLINE/VERTEX, CIRCLE, TEXT, MTEXT; INSUNITS */
  const L = txt.split(/\r?\n/), out = { camadas: {}, linhas: [], textos: [], unidades: null };
  let i = 0, sec = null;
  const par = () => { const c = +L[i], v = (L[i + 1] || '').trim(); i += 2; return [c, v]; };
  let ent = null;
  const fecha = () => {
    if (!ent) return; const e = ent; ent = null;
    const cm = e[8] || '0'; out.camadas[cm] = out.camadas[cm] || { nome: cm, total: 0 }; out.camadas[cm].total++;
    if (e.t === 'LINE') out.linhas.push({ camada: cm, pts: [[+e[10], +e[20]], [+e[11], +e[21]]], fechada: false });
    else if (e.t === 'LWPOLYLINE') { if (e.pts.length >= 2) out.linhas.push({ camada: cm, pts: e.pts, fechada: !!(+e[70] & 1) }); }
    else if (e.t === 'TEXT' || e.t === 'MTEXT') out.textos.push({ camada: cm, txt: (e.txt || '').replace(/\\P/g, ' ').replace(/\\[A-Za-z][^;]*;/g, '').replace(/[{}]/g, ''), x: +e[10], y: +e[20] });
  };
  let poly = null;
  while (i < L.length - 1) {
    const [c, v] = par();
    if (c === 0) {
      if (v === 'SECTION') { const [, n] = par(); sec = n; continue; }
      if (v === 'ENDSEC') { fecha(); sec = null; continue; }
      if (sec === 'HEADER') continue;
      if (sec !== 'ENTITIES' && sec !== 'BLOCKS') continue;
      if (sec === 'BLOCKS') { fecha(); continue; }
      if (v === 'VERTEX' && poly) { fecha(); ent = { t: 'VERTEX' }; continue; }
      if (v === 'SEQEND' && poly) { if (ent && ent.t === 'VERTEX' && ent[10] != null) poly.pts.push([+ent[10], +ent[20]]); ent = null; const cm = poly[8] || '0'; out.camadas[cm] = out.camadas[cm] || { nome: cm, total: 0 }; out.camadas[cm].total++; if (poly.pts.length >= 2) out.linhas.push({ camada: cm, pts: poly.pts, fechada: !!(+poly[70] & 1) }); poly = null; continue; }
      if (ent && ent.t === 'VERTEX' && poly) { if (ent[10] != null) poly.pts.push([+ent[10], +ent[20]]); ent = null; }
      fecha();
      if (v === 'POLYLINE') { poly = { pts: [] }; ent = null; continue; }
      ent = { t: v, pts: [] };
      continue;
    }
    if (sec === 'HEADER' && v === '$INSUNITS') { const [, u] = par(); out.unidades = +u; continue; }
    const alvo = poly && (!ent || ent.t !== 'VERTEX') ? poly : ent;
    if (!alvo) continue;
    if (alvo.t === 'LWPOLYLINE' && c === 10) { alvo.pts.push([+v, NaN]); continue; }
    if (alvo.t === 'LWPOLYLINE' && c === 20) { alvo.pts[alvo.pts.length - 1][1] = +v; continue; }
    if (c === 1 || c === 3) { alvo.txt = (alvo.txt || '') + v; continue; }
    if (alvo[c] == null) alvo[c] = v;
  }
  fecha();
  return out;
}
const TIPO_POR_NOME = [
  [/su[ií]te/i, 'suite'], [/quarto|dorm/i, 'quarto'], [/lavabo/i, 'lavabo'], [/banh|wc|sanit|^i\.?s\.?$/i, 'banheiro'],
  [/cozinha|copa/i, 'cozinha'], [/servi[cç]o|lavand|^a\.?\s?s\.?$/i, 'servico'], [/jantar/i, 'jantar'], [/sala|estar|living/i, 'sala'],
  [/varanda|sacada|terra[cç]o|alpendre/i, 'varanda'], [/garagem|abrigo|vaga/i, 'garagem'], [/escrit|home|estudo/i, 'escritorio'],
  [/despensa|dep[oó]sito/i, 'despensa'], [/circula|corredor|hall/i, 'circulacao'], [/escada/i, 'escada'], [/closet/i, 'closet']
];
function tipoDoNome(t) { const s = String(t || '').trim(); for (const [re, k] of TIPO_POR_NOME) if (re.test(s)) return k; return null; }
function areaPol(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return Math.abs(a / 2); }
function dentro(pt, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { if ((p[i][1] > pt[1]) !== (p[j][1] > pt[1]) && pt[0] < (p[j][0] - p[i][0]) * (pt[1] - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; } return c; }
function bboxPts(p) { let x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18; p.forEach(q => { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }); return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; }

/* projeto embutido (DWG/DXF exportado por este programa) */
function projetoEmbutido(textos) {
  const pd = textos.filter(t => String(t.txt).indexOf(MARCA_DWG + ':') === 0).map(t => { const m = String(t.txt).match(/^TCRES1:(\d+)\/(\d+):(.*)$/); return m ? { i: +m[1], n: +m[2], s: m[3] } : null; }).filter(Boolean);
  if (!pd.length) return null;
  const n = pd[0].n, ps = []; pd.forEach(p => { ps[p.i] = p.s; });
  for (let i = 0; i < n; i++) if (ps[i] == null) throw new Error('dados do projeto incompletos no desenho (' + pd.length + ' de ' + n + ' partes)');
  return JSON.parse(textoDeB64(ps.join('')));
}

/* desenho de outro autor: lote + cômodos */
function analisaDesenho(D, camadasOn) {
  const lin = D.linhas.filter(l => l.fechada && l.pts.length >= 3 && (!camadasOn || camadasOn.has(l.camada)));
  const txt = D.textos.filter(t => !camadasOn || camadasOn.has(t.camada) || true);
  /* unidade: INSUNITS (4 mm, 5 cm, 6 m) ou pelo tamanho */
  const ext = bboxPts([].concat(...lin.map(l => l.pts)));
  let f = 1, un = 'metros';
  if (D.unidades === 4) { f = 0.001; un = 'milímetros'; } else if (D.unidades === 5) { f = 0.01; un = 'centímetros'; }
  else if (Math.max(ext.w, ext.h) > 400) { f = 0.001; un = 'milímetros (pelo tamanho)'; } else if (Math.max(ext.w, ext.h) > 90) { f = 0.01; un = 'centímetros (pelo tamanho)'; }
  const pols = lin.map(l => { const pts = l.pts.map(q => [q[0] * f, q[1] * f]); return { camada: l.camada, pts, a: areaPol(pts), bb: bboxPts(pts) }; }).filter(p => p.a > 0.8);
  /* cômodo = polilinha fechada que tem dentro um texto com nome de ambiente; fica a MENOR que contém o texto */
  const coms = [], usados = new Set();
  txt.forEach(t => {
    const tp = tipoDoNome(t.txt); if (!tp) return;
    const pt = [t.x * f, t.y * f];
    const cand = pols.filter(p => p.a < 120 && dentro(pt, p.pts)).sort((a, b) => a.a - b.a)[0];
    if (!cand || usados.has(cand)) return;
    usados.add(cand);
    const ret = Math.abs(cand.a - cand.bb.w * cand.bb.h) / (cand.bb.w * cand.bb.h) < 0.06;
    coms.push({ t: tp, nome: String(t.txt).trim().replace(/\s+/g, ' ').slice(0, 40), bb: cand.bb, a: cand.a, ret, camada: cand.camada });
  });
  /* lote = maior polilinha fechada que contém todos os cômodos (ou a maior) */
  let lote = null;
  if (coms.length) {
    const B = bboxPts([].concat(...coms.map(c => [[c.bb.x0, c.bb.y0], [c.bb.x1, c.bb.y1]])));
    lote = pols.filter(p => p.bb.x0 <= B.x0 + 0.01 && p.bb.y0 <= B.y0 + 0.01 && p.bb.x1 >= B.x1 - 0.01 && p.bb.y1 >= B.y1 - 0.01 && p.a > B.w * B.h * 1.3).sort((a, b) => b.a - a.a)[0] || null;
  }
  return { un, f, coms, lote, nPol: pols.length, nTxt: txt.length };
}

let IMP = null;
async function lerArquivoCAD(file) {
  const nome = file.name.toLowerCase();
  if (nome.endsWith('.dxf')) {
    const D = lerDXF(await file.text());
    return { D, tipo: 'DXF' };
  }
  if (!window.TCDWG) await carregarScript(location.origin + '/tc-dwg.min.js');
  if (!window.DwgLeitor) await carregarScript(location.origin + '/dwg-leitor.js');
  const ab = await file.arrayBuffer();
  const head = new TextDecoder().decode(new Uint8Array(ab.slice(0, 6)));
  const ver = { AC1015: '2000', AC1018: '2004', AC1021: '2007', AC1024: '2010', AC1027: '2013', AC1032: '2018' }[head];
  if (!ver) throw new Error('versão de DWG ' + head + ' não suportada (use AutoCAD 2000 ou mais novo, ou salve em DXF)');
  const N = DwgLeitor.lerBuffer(window.TCDWG, ab);
  /* textos: o leitor guarda os numéricos à parte; para os cômodos e os dados basta o resto */
  return { D: { camadas: N.camadas, linhas: N.linhas, textos: N.textos, unidades: N.unidades }, tipo: 'DWG ' + ver };
}
async function importarCAD(file) {
  toast('Lendo ' + h(file.name) + '…', 8000);
  let r;
  try { r = await lerArquivoCAD(file); } catch (e) { console.error(e); return toast('⚠ Não foi possível ler o desenho: ' + h(e.message), 7000); }
  let emb = null;
  try { emb = projetoEmbutido(r.D.textos); } catch (e) { return toast('⚠ ' + h(e.message), 6000); }
  if (emb && emb.terreno && emb.edif) {
    if (!confirm('Este ' + r.tipo + ' foi gerado pelo Projeto Residencial: “' + (emb.nome || 'projeto') + '”. Abrir o projeto completo (como novo projeto)?')) return;
    emb.id = 'p' + Date.now().toString(36); ABA = 0; abrirProjeto(emb); return toast('📂 Projeto aberto do ' + r.tipo + '.');
  }
  IMP = { r, file: file.name, cam: new Set(Object.keys(r.D.camadas)) };
  modalImport();
}
function modalImport() {
  const r = IMP.r, A = analisaDesenho(r.D, IMP.cam);
  IMP.A = A;
  const cams = Object.keys(r.D.camadas).sort();
  const B = A.coms.length ? bboxPts([].concat(...A.coms.map(c => [[c.bb.x0, c.bb.y0], [c.bb.x1, c.bb.y1]]))) : null;
  let prev = '';
  if (B) {
    const PC = cena(1), ox = A.lote ? A.lote.bb.x0 : B.x0, oy = A.lote ? A.lote.bb.y0 : B.y0;
    if (A.lote) PC.P(A.lote.pts.map(q => [q[0] - ox, q[1] - oy]), 1, 'TERRENO', { sw: 1.2, fill: '#eef6ea' });
    A.coms.forEach(c => { PC.R(c.bb.x0 - ox, c.bb.y0 - oy, c.bb.w, c.bb.h, 'PAREDE', { fill: c.ret ? '#f3e9d8' : '#ffd6d6' }); PC.T(c.bb.x0 - ox + c.bb.w / 2, c.bb.y0 - oy + c.bb.h / 2, c.nome.toUpperCase(), 0.22, 'TEXTO', { b: 1, vm: 1 }); });
    prev = `<div class="desenho" style="max-height:320px">${svgDe(PC)}</div>`;
  }
  const L = A.lote ? A.lote.bb : null;
  modal(`<h2>Importar ${h(r.tipo)}: ${h(IMP.file)} <button class="bt peq" data-act="fecha">✕</button></h2>
    <p class="dica">Desenho de outro autor: o programa procura as <b>polilinhas fechadas</b> de cada cômodo com o <b>nome escrito dentro</b> (Quarto, Sala, Cozinha, Banheiro…) e o <b>contorno do lote</b>. A frente do lote é a parte de baixo do desenho. Desmarque camadas que atrapalham (mobiliário, cotas, hachuras).</p>
    <details><summary><b>Camadas</b> (${cams.length}) — unidades: ${h(A.un)}</summary><div class="cols" style="max-height:180px;overflow:auto">${cams.map(c => `<label style="display:flex;gap:6px;font-size:.84rem"><input type="checkbox" data-impcam="${h(c)}"${IMP.cam.has(c) ? ' checked' : ''} style="width:auto"> ${h(c)} <small>(${r.D.camadas[c].total || 0})</small></label>`).join('')}</div></details>
    <div class="kpis" style="margin:10px 0"><div class="kpi"><b>${A.coms.length}</b><span>cômodos reconhecidos</span></div><div class="kpi"><b>${L ? n2(L.w) + ' × ' + n2(L.h) + ' m' : '—'}</b><span>lote (testada × fundo)</span></div><div class="kpi"><b>${A.nPol}</b><span>polilinhas fechadas</span></div></div>
    ${prev}
    ${A.coms.length ? `<div class="tw"><table class="t"><thead><tr><th>Nome no desenho</th><th>Tipo</th><th class="n">L × C (m)</th><th class="n">Área (m²)</th><th></th></tr></thead><tbody>${A.coms.map((c, i) => `<tr><td>${h(c.nome)}</td><td><select data-imptipo="${i}">${RES.ORDEM_PROG.concat(['circulacao', 'escada']).map(t => `<option value="${t}"${t === c.t ? ' selected' : ''}>${h((RES.TIPOS[t] || {}).n || t)}</option>`).join('')}</select></td><td class="n">${n2(c.bb.w)} × ${n2(c.bb.h)}</td><td class="n">${n2(c.a)}</td><td>${c.ret ? '' : '<small class="err-ic">não retangular: usa o retângulo envolvente</small>'}</td></tr>`).join('')}</tbody></table></div>` :
      '<div class="av alerta">⚠ Nenhum cômodo reconhecido. Confira se os ambientes são polilinhas FECHADAS e se o nome (texto) está dentro de cada um. Se o desenho tem só linhas soltas, desenhe os cômodos no programa.</div>'}
    <div class="nav"><button class="bt" data-act="fecha">Cancelar</button>${A.coms.length ? '<button class="bt pri" data-act="impAplica">✔ Criar projeto com estes cômodos</button>' : ''}${L && !A.coms.length ? '<button class="bt pri" data-act="impLote">✔ Usar só o lote</button>' : ''}</div>`);
}
function aplicaImport(soLote) {
  const A = IMP.A, p = RES.padrao();
  RES.MODELOS[0].f(p);
  p.nome = IMP.file.replace(/\.(dwg|dxf)$/i, '');
  p.id = 'p' + Date.now().toString(36);
  if (A.lote) { p.terreno.testada = +A.lote.bb.w.toFixed(2); p.terreno.prof = +A.lote.bb.h.toFixed(2); }
  if (!soLote && A.coms.length) {
    const B = bboxPts([].concat(...A.coms.map(c => [[c.bb.x0, c.bb.y0], [c.bb.x1, c.bb.y1]])));
    if (A.lote) {
      const l = A.lote.bb;
      p.terreno.recL = +(B.x0 - l.x0).toFixed(2); p.terreno.recLD = +(l.x1 - B.x1).toFixed(2);
      p.terreno.recF = +(B.y0 - l.y0).toFixed(2); p.terreno.recFu = +(l.y1 - B.y1).toFixed(2);
    }
    const rnd = () => Math.random().toString(36).slice(2, 7);
    p.amb = []; const rooms = [];
    A.coms.forEach(c => {
      const id = rnd(), T = RES.TIPOS[c.t] || {};
      if (!T.auto) p.amb.push({ id, t: c.t, nome: c.nome, w: +c.bb.w.toFixed(2), d: +c.bb.h.toFixed(2), pav: 'T', nomeMan: 1 });
      rooms.push({ id, t: c.t, nome: c.nome, x: +(c.bb.x0 - B.x0).toFixed(3), y: +(c.bb.y0 - B.y0).toFixed(3), w: +c.bb.w.toFixed(3), h: +c.bb.h.toFixed(3), aberto: !!T.aberto, ref: id });
    });
    p.edif.tipo = 'casa'; p.plantas = { terreo: rooms };
  }
  fechaModal(); ABA = soLote ? 0 : ABAS.findIndex(a => a.k === 'planta'); abrirProjeto(p);
  toast('📥 Projeto criado a partir do desenho. Confira medidas, paredes e janelas.', 6000);
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === 'impAplica') aplicaImport(false);
  if (b.dataset.act === 'impLote') aplicaImport(true);
});
document.addEventListener('change', ev => {
  const el = ev.target;
  if (el.dataset.impcam != null && IMP) { if (el.checked) IMP.cam.add(el.dataset.impcam); else IMP.cam.delete(el.dataset.impcam); modalImport(); }
  if (el.dataset.imptipo != null && IMP && IMP.A) IMP.A.coms[+el.dataset.imptipo].t = el.value;
  if (el.id === 'f-dwg') { const f = el.files[0]; el.value = ''; if (f) importarCAD(f); }
});
