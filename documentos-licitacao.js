/* =====================================================================
   PATCH DOC-01 (14/12/2026) — Documentos da licitação (Lei 14.133/2021)
   Pavimento Flexível: DFD, ETP, Matriz de Riscos, Termo de Referência,
   Memorial/Especificações, Edital, Minuta de Contrato, Planilha com
   cronograma (.xlsx) e a Conferência interna (pendências e checklist).
   - Quantidades e espessuras: do projeto aberto. Valores: do orçamento do
     programa (TCORC) OU de uma planilha revisada (.xlsx) escolhida na tela.
   - Dado que o programa não sabe sai em AMARELO para preencher.
   - São MINUTAS: passam por controle interno e parecer jurídico.
   ===================================================================== */
(function () {
  'use strict';
  if (window.DocLic) return;
  var KEY = 'tc_doclic_v1';
  var doc_ = document;
  var $ = function (id) { return doc_.getElementById(id); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var xml = function (t) { return esc(String(t == null ? '' : t).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')); };
  var nf = function (v, d) { if (d == null) d = 2; return (isFinite(v) ? v : 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var R$ = function (c) { return 'R$ ' + nf(c / 100, 2); };   /* valores sempre em CENTAVOS inteiros */
  var cents = function (v) { return Math.round((+v || 0) * 100); };
  var lsGet = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  var lsSet = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var norm = function (t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim(); };

  /* ---------- valor por extenso ---------- */
  function ate999(n) {
    var U = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
    var D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
    var C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
    if (n === 100) return 'cem';
    var p = [], c = Math.floor(n / 100), r = n % 100;
    if (c) p.push(C[c]);
    if (r) p.push(r < 20 ? U[r] : D[Math.floor(r / 10)] + (r % 10 ? ' e ' + U[r % 10] : ''));
    return p.join(' e ');
  }
  function inteiroExtenso(n) {
    if (!n) return 'zero';
    var g = [Math.floor(n / 1e9), Math.floor(n / 1e6) % 1000, Math.floor(n / 1000) % 1000, n % 1000], p = [];
    var nomes = [['bilhão', 'bilhões'], ['milhão', 'milhões'], ['mil', 'mil'], ['', '']];
    g.forEach(function (v, i) {
      if (!v) return;
      var t = (i === 2 && v === 1) ? 'mil' : ate999(v) + (nomes[i][0] ? ' ' + nomes[i][v > 1 ? 1 : 0] : '');
      p.push({ t: t, v: v });
    });
    var out = '';
    p.forEach(function (x, i) {
      if (!i) out = x.t;
      else out += (i === p.length - 1 && (x.v < 100 || x.v % 100 === 0) ? ' e ' : ', ') + x.t;
    });
    return out;
  }
  function extenso(c) {
    var r = Math.floor(c / 100), ct = c % 100, p = [];
    if (r) p.push(inteiroExtenso(r) + (r >= 1e6 && r % 1e6 === 0 ? ' de' : '') + (r === 1 ? ' real' : ' reais'));
    if (ct) p.push(inteiroExtenso(ct) + (ct === 1 ? ' centavo' : ' centavos'));
    return p.join(' e ') || 'zero real';
  }

  /* ---------- dados do projeto aberto ---------- */
  var sv = function (id) { var e = $(id); return e ? String(e.value || '').trim() : ''; };
  function ruasDoProjeto() {
    var rs = typeof window.__pvRuas === 'function' ? window.__pvRuas() : null;
    if (rs) return rs;
    return [{ nome: sv('logradouro') || 'Via', rows: typeof getTopoData === 'function' ? getTopoData() : [] }];
  }
  function rampas() {
    var max = 0, a15 = 0, a8 = 0, semGr = 0;
    ruasDoProjeto().forEach(function (r) {
      var l = (r.rows || []).filter(function (x) { return x.gr !== '' && x.gr != null && x.est !== '' && x.est != null; }).map(function (x) { return { e: +x.est, g: +x.gr }; }).sort(function (a, b) { return a.e - b.e; });
      if (l.length < 2) semGr++;
      for (var i = 1; i < l.length; i++) {
        var d = l[i].e - l[i - 1].e; if (d < 0.5) continue;
        var i_ = Math.abs(l[i].g - l[i - 1].g) / d * 100;
        if (i_ > max) max = i_; if (i_ > 15) a15 += d; if (i_ > 8) a8 += d;
      }
    });
    return { max: max, acima15: a15, acima8: a8, semGreide: semGr };
  }
  var MAT = {
    base: { macadame: 'macadame seco', bgs: 'brita graduada simples', bgtc: 'brita graduada tratada com cimento' },
    sb: { sem: 'solo estabilizado granulometricamente sem mistura', mist: 'solo estabilizado granulometricamente com mistura', bgs: 'brita graduada simples' },
    ref: { sem: 'solo estabilizado sem mistura', mist: 'solo estabilizado com mistura' }
  };
  var SOLS = {
    eco: { nome: 'Econômica', base: 'macadame', sb: 'sem', ref: 'sem', binder: false },
    rec: { nome: 'Recomendada', base: 'bgs', sb: 'mist', ref: 'sem', binder: false },
    dur: { nome: 'Maior durabilidade', base: 'bgtc', sb: 'bgs', ref: 'mist', binder: true }
  };
  function projeto() {
    if (typeof _R === 'undefined' || !_R.e_total) { try { calc(); } catch (e) {} }
    if (typeof _R === 'undefined' || !_R.e_total) return { erro: 'Faça o dimensionamento (aba Dimensionamento) antes de gerar os documentos.' };
    try { if (!_R._topo) calcTopo(); } catch (e) {}
    var T = _R._topo;
    if (!T || !(T.areaPavInc > 0)) return { erro: 'Preencha a aba Topografia (estacas, larguras e cotas): sem área calculada não há quantitativos.' };
    var area = T.areaPavInc, eR = _R.e_ref || 0, eB = _R.e_base || 0, eS = _R.e_sb || 0, eF = _R.e_r || 0;
    if (T.nVaria) { eR = T.volCBUQc / area * 100; eB = T.volBasec / area * 100; eS = T.volSBc / area * 100; eF = T.volRefc / area * 100; }
    var dn = typeof dadosNumN === 'function' ? dadosNumN() : {};
    var mf = typeof _mf !== 'undefined' && _mf.tipo && _mf.tipo !== 'nenhum' ? _mf.tipo : '';
    return {
      logradouro: sv('logradouro'), trecho: sv('trecho'), responsavel: sv('responsavel'),
      area: area, ext: T.extensao, corte: T.totVc || 0, aterro: (T.totVa || 0) + (T.totVre || 0),
      eR: eR, eB: eB, eS: eS, eF: eF, rev: _R.tipo_rev || 'CBUQ', nVaria: !!T.nVaria,
      N: _R.N || _R.n || 0, cbr: sv('cbr_sub'), cbrRef: sv('cbr_ref'), cbrSb: sv('cbr_sb'), cbrBase: sv('cbr_base'),
      mf: mf, mfm: mf ? 2 * T.extensao : 0, nRuas: ruasDoProjeto().length,
      ruas: ruasDoProjeto().map(function (r) { return r.nome; }), rampa: rampas(), numN: dn
    };
  }

  /* ---------- orçamento (em centavos; preço com BDI e totais TRUNCADOS) ---------- */
  function trDiv(num, den) { return Math.floor(num / den); }
  function montarOrc(grupos, bdi) {
    var bdiC = Math.round((+bdi || 0) * 100), total = 0, semPreco = 0, linhas = [];
    var gs = grupos.map(function (g, gi) {
      var sub = 0, ls = g.linhas.map(function (x, j) {
        var qc = Math.round((+x.q || 0) * 100), pc = x.preco != null && x.preco !== '' ? cents(x.preco) : null;
        var pb = pc != null ? trDiv(pc * (10000 + bdiC), 10000) : null;
        var t = pb != null ? trDiv(qc * pb, 100) : null;
        if (pc == null) semPreco++; else sub += t;
        var o = { item: (gi + 1) + '.' + (j + 1), cod: x.cod || '', descr: x.descr || x.nome, nome: x.nome || x.descr, un: x.un, q: qc / 100, custo: pc, unit: pb, total: t, memo: x.memo || '', fonte: x.fonte || '', grupo: g.g };
        linhas.push(o); return o;
      });
      total += sub;
      return { n: gi + 1, g: g.g, linhas: ls, total: sub };
    });
    return { grupos: gs, linhas: linhas, total: total, semPreco: semPreco, bdi: bdiC / 100 };
  }
  function cronograma(orc, prazo) {
    var etapas = orc.grupos.map(function (g) { return { nome: g.g, valor: g.total / 100 }; });
    var salvo = lsGet('tcorc_crono_pavimento', null), pct = null;
    if (window.TC_CRONO) {
      var est = { prazo: prazo, pct: {} };
      if (salvo && +salvo.prazo === prazo && salvo.pct) Object.keys(salvo.pct).forEach(function (k) { est.pct[k] = salvo.pct[k]; });
      TC_CRONO.ajustar(est, etapas); pct = est.pct;
    }
    var mens = [], i; for (i = 0; i < prazo; i++) mens.push(0);
    var linhas = orc.grupos.map(function (g) {
      var p = (pct && pct[g.g]) || mens.map(function () { return 100 / prazo; });
      var v = p.map(function (x) { return Math.floor(g.total * x / 100 + 1e-6); });
      var k = v.length - 1; while (k > 0 && !(p[k] > 0)) k--;
      v[k] += g.total - v.reduce(function (a, b) { return a + b; }, 0);
      v.forEach(function (x, m) { mens[m] += x; });
      return { g: g.g, total: g.total, v: v };
    });
    return { prazo: prazo, linhas: linhas, mens: mens };
  }
  async function orcPrograma(cf) {
    var r = await TCORC.calcular('pavimento', cf.sol, cf.banco);
    if (r.erro) return r;
    var s = r.sec, o = montarOrc(s.grupos, cf.bdi);
    o.origem = 'programa'; o.banco = s.banco; o.ref = s.bancoRef; o.regime = s.regime === 'D' ? 'desonerado' : 'não desonerado';
    o.avisos = r.avisos; return o;
  }

  /* ---------- planilha revisada escolhida pelo usuário ---------- */
  function numero(v) {
    if (typeof v === 'number') return v;
    var t = String(v == null ? '' : v).replace(/R\$|\s/g, '');
    if (!t) return NaN;
    if (/,\d*$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
    return Number(t);
  }
  function lerPlanilhas(wb) {
    var op = [];
    wb.SheetNames.forEach(function (nome) {
      var a = XLSX.utils.sheet_to_json(wb.Sheets[nome], { header: 1, defval: '', raw: true });
      var h = -1;
      for (var i = 0; i < Math.min(a.length, 30); i++) {
        var H = a[i].map(norm);
        if (H.some(function (x) { return /^ITEM$/.test(x); }) && H.some(function (x) { return /^QUANT|^QTD/.test(x); }) && H.some(function (x) { return /TOTAL/.test(x); })) { h = i; break; }
      }
      if (h < 0) return;
      var H2 = a[h].map(norm), col = function (re, nao) { return H2.findIndex(function (x) { return re.test(x) && !(nao && nao.test(x)); }); };
      var ci = col(/^ITEM$/), cd = col(/DESCRI|DISCRIMIN/), cq = col(/^QUANT|^QTD/), cu = col(/^UN(\.|ID|D)?\.?$/), cc = col(/CODIGO/), cf = col(/^FONTE/);
      var totais = []; H2.forEach(function (x, k) { if (/TOTAL/.test(x)) totais.push(k); });
      if (cd < 0) return;
      var comBdi = totais.filter(function (k) { return /(C\/|COM) ?BDI/.test(H2[k]); });
      if (comBdi.length) totais = comBdi;
      totais.forEach(function (ct) {
        /* preço unitário = a coluna de preço/valor imediatamente antes do total */
        var cp = -1; for (var k = ct - 1; k > cq; k--) if (/UNIT|PRECO|VALOR/.test(H2[k])) { cp = k; break; }
        var grupos = [], g = null, soma = 0, ruins = 0, geral = null;
        for (var r = h + 1; r < a.length; r++) {
          var L = a[r], it = String(L[ci]).trim(), rot = norm(L.join(' '));
          if (/TOTAL GERAL/.test(rot)) { var tg = numero(L[ct]); if (isFinite(tg)) geral = cents(tg); continue; }
          if (/^\d+(\.0+)?$/.test(it) && String(L[cd]).trim() && !(numero(L[cq]) > 0)) { g = { g: String(L[cd]).trim(), linhas: [] }; grupos.push(g); continue; }
          if (!/^\d+(\.\d+)+$/.test(it)) continue;
          var t = numero(L[ct]), q = numero(L[cq]);
          if (!isFinite(t) || !isFinite(q)) { ruins++; continue; }
          if (!g) { g = { g: 'SERVIÇOS', linhas: [] }; grupos.push(g); }
          var u = cp >= 0 ? numero(L[cp]) : NaN;
          g.linhas.push({ item: it, cod: cc >= 0 ? String(L[cc]) : '', descr: String(L[cd]), nome: String(L[cd]), un: cu >= 0 ? String(L[cu]) : '', q: q, unit: isFinite(u) ? cents(u) : null, total: cents(t), fonte: cf >= 0 ? String(L[cf]) : '', memo: '' });
          soma += cents(t);
        }
        grupos = grupos.filter(function (x) { return x.linhas.length; });
        if (!grupos.length) return;
        var cabec = norm(a.slice(0, h).map(function (l) { return l.join(' '); }).join(' ')), onde = norm(nome) + ' ' + cabec;
        var banco = /EMOP/.test(norm(nome)) ? 'EMOP' : /SINAPI/.test(norm(nome)) ? 'SINAPI RJ' : /SCO/.test(norm(nome)) ? 'SCO-Rio' : /\bEMOP\b/.test(onde) ? 'EMOP' : /\bSINAPI\b/.test(onde) ? 'SINAPI RJ' : /\bSCO\b/.test(onde) ? 'SCO-Rio' : '';
        var alvo = /ONERADO/.test(H2[ct]) ? H2[ct] : cabec;
        var regime = /NAO DESONERADO|NAO-DESONERADO/.test(alvo) ? 'não desonerado' : /DESONERADO/.test(alvo) && !/\bONERADO/.test(alvo) ? 'desonerado' : /\bONERADO/.test(alvo) && !/DESONERADO/.test(alvo) ? 'onerado' : '';
        /* BDI declarado no cabeçalho da aba (o do mesmo regime, se houver dois) */
        var bdi = null;
        a.slice(0, h).forEach(function (l) {
          l.forEach(function (x, k) {
            var t = norm(x); if (!/BDI/.test(t)) return;
            var outro = (regime === 'onerado' && /DESONERADO/.test(t)) || (regime === 'desonerado' && !/DESONERADO/.test(t) && /ONERADO/.test(t));
            if (outro) return;
            var m = t.match(/BDI[^0-9%]*?(\d+(?:[.,]\d+)?) ?%/), v = m ? numero(m[1].replace('.', ',')) : NaN;
            for (var j = k + 1; !isFinite(v) && j < k + 3 && j < l.length; j++) if (l[j] !== '') v = numero(l[j]);
            if (isFinite(v) && v > 0 && bdi == null) bdi = Math.round((v < 1 ? v * 100 : v) * 100) / 100;
          });
        });
        op.push({ bdi: bdi, rot: nome + (totais.length > 1 ? ' — coluna “' + a[h][ct] + '”' : ''), aba: nome, grupos: grupos, soma: soma, geral: geral, ruins: ruins, banco: banco, regime: regime });
      });
    });
    return op;
  }
  /* cronogramas da planilha: aba com “Etapa” e colunas em R$ por mês (formato do programa de Orçamento ou do TC_CRONO) */
  function lerCronogramas(wb) {
    var out = [];
    wb.SheetNames.forEach(function (nome) {
      if (!/CRONOGRAMA/.test(norm(nome))) return;
      var a = XLSX.utils.sheet_to_json(wb.Sheets[nome], { header: 1, defval: '', raw: true });
      var h = a.findIndex(function (l) { return l.some(function (x) { return /^ETAPA/.test(norm(x)); }); });
      if (h < 0) return;
      var H = a[h].map(norm), ce = H.findIndex(function (x) { return /^ETAPA/.test(x); });
      var meses = []; H.forEach(function (x, k) { if (/^MES \d+.*R\$/.test(x)) meses.push(k); });
      var marcaR = !meses.length;               /* TC_CRONO: linha de % seguida de linha “R$” */
      if (marcaR) H.forEach(function (x, k) { if (/^MES \d+/.test(x)) meses.push(k); });
      if (!meses.length) return;
      var linhas = [], etapa = '';
      for (var r = h + 1; r < a.length; r++) {
        var L = a[r], nm = String(L[ce] || '').trim();
        if (/^TOTAL/.test(norm(nm))) break;
        if (nm) etapa = nm;
        if (marcaR && !L.some(function (x) { return String(x).trim() === 'R$'; })) continue;
        if (!marcaR && !nm) continue;
        var v = meses.map(function (k) { var n = numero(L[k]); return isFinite(n) ? cents(n) : 0; });
        linhas.push({ g: etapa, v: v, total: v.reduce(function (x, y) { return x + y; }, 0) });
      }
      if (linhas.length) out.push({ aba: nome, linhas: linhas, prazo: meses.length, total: linhas.reduce(function (x, l) { return x + l.total; }, 0) });
    });
    return out;
  }
  function orcArquivo(op, nomeArq, bdi) {
    var linhas = [], total = 0;
    var gs = op.grupos.map(function (g, i) {
      var t = 0;
      var ls = g.linhas.map(function (x) { var o = Object.assign({ grupo: g.g, custo: null }, x); linhas.push(o); t += o.total; return o; });
      total += t;
      return { n: i + 1, g: g.g, linhas: ls, total: t };
    });
    return { cronogramas: op.cronogramas || [], grupos: gs, linhas: linhas, total: total, semPreco: 0, bdi: bdi !== '' && bdi != null && isFinite(+bdi) ? +bdi : null, origem: 'arquivo', arquivo: nomeArq, aba: op.rot, banco: op.banco || '[[base de preços]]', ref: '', regime: op.regime || '[[onerado ou desonerado]]', geral: op.geral, ruins: op.ruins, avisos: [] };
  }

  /* ---------- gerador de .docx ---------- */
  var XH = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  function runs(t, rp) {
    return String(t).split(/(\*\*[^*]+\*\*|\[\[[^\]]*\]\])/).filter(Boolean).map(function (p) {
      var b = '', txt = p;
      if (p.slice(0, 2) === '**') { b = '<w:b/>'; txt = p.slice(2, -2); }
      else if (p.slice(0, 2) === '[[') { b = '<w:highlight w:val="yellow"/>'; txt = '[' + (p.slice(2, -2).trim() || 'preencher') + ']'; }
      var pr = (rp || '') + b;
      return '<w:r>' + (pr ? '<w:rPr>' + pr + '</w:rPr>' : '') + '<w:t xml:space="preserve">' + xml(txt) + '</w:t></w:r>';
    }).join('');
  }
  function para(t, pPr, rp) { return '<w:p>' + (pPr ? '<w:pPr>' + pPr + '</w:pPr>' : '') + runs(t, rp) + '</w:p>'; }
  var P = function (t) { return para(t); };
  var H = function (t) { return para(t, '<w:pStyle w:val="Titulo1"/>'); };
  var TIT = function (t, sub) { return para(t, '<w:pStyle w:val="Titulo"/>') + (sub ? para(sub, '<w:jc w:val="center"/>', '<w:sz w:val="20"/>') : ''); };
  var B = function (t) { return para('• ' + t, '<w:ind w:left="567" w:hanging="227"/><w:spacing w:after="60"/>'); };
  function TAB(head, rows, larg, dir) {
    dir = dir || [];
    var borda = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (n) { return '<w:' + n + ' w:val="single" w:sz="4" w:color="999999"/>'; }).join('');
    var cel = function (t, i, cab, neg) {
      return '<w:tc><w:tcPr><w:tcW w:w="' + larg[i] + '" w:type="dxa"/>' + (cab ? '<w:shd w:val="clear" w:color="auto" w:fill="D9E2F3"/>' : '') + '</w:tcPr>' +
        para(String(t), '<w:spacing w:after="0"/><w:jc w:val="' + (cab ? 'center' : dir.indexOf(i) >= 0 ? 'right' : 'left') + '"/>', '<w:sz w:val="17"/>' + (cab || neg ? '<w:b/>' : '')) + '</w:tc>';
    };
    var tr = function (l, cab) { var neg = !cab && /^TOTAL/.test(String(l[0]) || String(l[1])); return '<w:tr><w:trPr><w:cantSplit/>' + (cab ? '<w:tblHeader/>' : '') + '</w:trPr>' + l.map(function (c, i) { return cel(c, i, cab, neg); }).join('') + '</w:tr>'; };
    return '<w:tbl><w:tblPr><w:tblW w:w="' + larg.reduce(function (a, b) { return a + b; }, 0) + '" w:type="dxa"/><w:tblBorders>' + borda + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      larg.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>' + tr(head, true) + rows.map(function (l) { return tr(l); }).join('') + '</w:tbl>' + para('', '<w:spacing w:after="60"/>');
  }
  function docx(C, titulo, corpo) {
    var hdr = XH + '<w:hdr ' + NS + '>' + para(C.cab1, '<w:spacing w:after="0"/><w:jc w:val="center"/>', '<w:b/><w:sz w:val="22"/>') + para(C.cab2, '<w:spacing w:after="0"/><w:jc w:val="center"/>', '<w:sz w:val="18"/>') +
      para(titulo, '<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="4" w:color="1F3864"/></w:pBdr><w:jc w:val="center"/>', '<w:color w:val="555555"/><w:sz w:val="16"/>') + '</w:hdr>';
    var campo = function (f) { return '<w:fldSimple w:instr=" ' + f + ' "><w:r><w:t>1</w:t></w:r></w:fldSimple>'; };
    var ftr = XH + '<w:ftr ' + NS + '><w:p><w:pPr><w:jc w:val="center"/></w:pPr>' + runs('Processo administrativo nº ' + C.proc + ' — Página ', '<w:sz w:val="16"/>') + campo('PAGE') + runs(' de ', '<w:sz w:val="16"/>') + campo('NUMPAGES') + '</w:p></w:ftr>';
    var document = XH + '<w:document ' + NS + '><w:body>' + corpo + '<w:sectPr><w:headerReference w:type="default" r:id="rH"/><w:footerReference w:type="default" r:id="rF"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>';
    var est = function (id, nome, p, r) { return '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + nome + '"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr>' + p + '</w:pPr><w:rPr>' + r + '</w:rPr></w:style>'; };
    var styles = XH + '<w:styles ' + NS + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="21"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:spacing w:after="120" w:line="264" w:lineRule="auto"/><w:jc w:val="both"/></w:pPr></w:style>' +
      est('Titulo', 'Title', '<w:spacing w:before="120" w:after="120"/><w:jc w:val="center"/>', '<w:b/><w:sz w:val="28"/>') +
      est('Titulo1', 'heading 1', '<w:keepNext/><w:spacing w:before="220" w:after="100"/><w:jc w:val="left"/><w:outlineLvl w:val="0"/>', '<w:b/><w:color w:val="1F3864"/><w:sz w:val="23"/>') + '</w:styles>';
    var R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', CT = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
    return _zip([
      { nome: '[Content_Types].xml', texto: XH + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="' + CT + '.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="' + CT + '.styles+xml"/><Override PartName="/word/header1.xml" ContentType="' + CT + '.header+xml"/><Override PartName="/word/footer1.xml" ContentType="' + CT + '.footer+xml"/></Types>' },
      { nome: '_rels/.rels', texto: XH + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="word/document.xml"/></Relationships>' },
      { nome: 'word/_rels/document.xml.rels', texto: XH + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rS" Type="' + R + '/styles" Target="styles.xml"/><Relationship Id="rH" Type="' + R + '/header" Target="header1.xml"/><Relationship Id="rF" Type="' + R + '/footer" Target="footer1.xml"/></Relationships>' },
      { nome: 'word/document.xml', texto: document }, { nome: 'word/styles.xml', texto: styles },
      { nome: 'word/header1.xml', texto: hdr }, { nome: 'word/footer1.xml', texto: ftr }
    ], CT + '.document');
  }

  /* ---------- contexto comum ---------- */
  var ou = function (v, rot) { return v ? String(v) : '[[' + rot + ']]'; };
  function contexto(cf, pj, orc) {
    var prazo = +cf.prazo, C = { cf: cf, pj: pj, orc: orc, prazo: prazo };
    C.mun = ou(cf.municipio, 'município'); C.uf = ou(cf.uf, 'UF');
    C.sec = ou(cf.secretaria, 'secretaria requisitante');
    C.cab1 = 'PREFEITURA MUNICIPAL DE ' + (cf.municipio ? cf.municipio.toUpperCase() : '[[MUNICÍPIO]]'); C.cab2 = C.sec;
    C.proc = ou(cf.processo, '____/____');
    C.local = (pj.logradouro || '[[logradouro]]') + (pj.trecho ? ', ' + pj.trecho : '') + (cf.municipio && norm(pj.trecho).indexOf(norm(cf.municipio)) >= 0 ? '' : ', ' + C.mun + '/' + C.uf);
    C.rev = { CBUQ: 'concreto asfáltico usinado a quente (CBUQ)', TS: 'tratamento superficial', PMF: 'pré-misturado a frio', PEN: 'revestimento betuminoso por penetração' }[pj.rev] || pj.rev;
    C.sol = SOLS[cf.sol] || SOLS.rec;
    C.temBase = pj.eB > 0; C.temSb = pj.eS > 0; C.temRef = pj.eF > 0;
    C.obj = ou(cf.objeto, 'objeto') ;
    C.val = R$(orc.total); C.vext = extenso(orc.total);
    /* cronograma da própria planilha, só se o total e o prazo conferirem */
    var cr = (orc.cronogramas || []).filter(function (c) { return c.total === orc.total && c.prazo === prazo; })[0];
    C.crono = cr ? { prazo: prazo, linhas: cr.linhas, mens: cr.linhas[0].v.map(function (x, m) { return cr.linhas.reduce(function (a, l) { return a + l.v[m]; }, 0); }) } : cronograma(orc, prazo);
    C.cronoDaPlanilha = !!cr;
    C.regimePreco = orc.regime; C.base = orc.banco + (orc.ref ? ' ' + orc.ref : '');
    C.fontePreco = C.base + (orc.origem === 'arquivo' ? ' (' + ou(cf.database, 'mês/ano da base') + ')' : '') + ', regime ' + orc.regime + ', BDI de ' + (orc.bdi == null ? '[[BDI]]' : nf(orc.bdi)) + ' %';
    C.greide = pj.rampa.max > 15 ? '[[CONDICIONANTE: o perfil do projeto tem rampa máxima de ' + nf(pj.rampa.max, 1) + ' %, com cerca de ' + nf(pj.rampa.acima15, 0) + ' m acima de 15 %. Rever o projeto geométrico e a solução de revestimento antes de publicar o edital]]' : '';
    /* parcelas de maior relevância: serviços com 4 % ou mais do total (art. 67, § 1º) */
    var fora = /^(ADMINISTRA|TRANSPORTE|CARGA|DESCARGA|MOBILIZ|ALUGUEL|PLACA|LOCACAO|MAO.?DE.?OBRA|ENCARREGADO|ENGENHEIRO)/, foraG = /ADMINISTRA|PRELIMINAR|CANTEIRO/;
    var curto = function (t) { t = String(t); if (t.length <= 90) return t; return t.slice(0, 90).replace(/[\s,;]+\S*$/, '') + '…'; };
    var candid = orc.linhas.filter(function (x) { return x.total > 0 && !fora.test(norm(x.descr)) && !foraG.test(norm(x.grupo)); });
    C.parcelas = candid.filter(function (x) { return x.total * 100 >= orc.total * 4; }).sort(function (a, b) { return b.total - a.total; }).slice(0, 3)
      .map(function (x) { return { nome: curto(x.nome), un: x.un, q: x.q, pct: x.total * 100 / orc.total, min: Math.floor(x.q * 0.5) }; });
    C.candid = candid; C.curto = curto;
    C.ext = numero(cf.extensao) > 0 ? numero(cf.extensao) : pj.ext; C.area = numero(cf.area) > 0 ? numero(cf.area) : pj.area;
    C.lim75 = Math.floor(orc.total * 75 / 100); C.lim85 = Math.floor(orc.total * 85 / 100);
    C.indice = ou(cf.indice, 'índice de reajuste: INCC-DI/FGV ou índice setorial'); C.database = ou(cf.database, 'data-base do orçamento, mês/ano');
    C.gar = ou(cf.garantia, '5'); C.pag = ou(cf.pagamento, '30'); C.vig = ou(cf.vigencia, String(prazo + 4));
    C.dot = ou(cf.dotacao, 'programa de trabalho, natureza da despesa e fonte');
    C.fonte = { proprio: 'recursos próprios do Município', estadual: 'recursos estaduais', federal: 'recursos da União' }[cf.fonte] || '[[fonte de recursos]]';
    return C;
  }
  function assinatura(C, nome, cargo) {
    return para(C.mun + '/' + C.uf + ', na data da assinatura digital.', '<w:keepNext/><w:spacing w:before="360"/><w:jc w:val="center"/>') +
      para('________________________________________', '<w:keepNext/><w:spacing w:before="480" w:after="0"/><w:jc w:val="center"/>') +
      para(nome, '<w:keepNext/><w:spacing w:after="0"/><w:jc w:val="center"/>', '<w:b/>') + para(cargo, '<w:jc w:val="center"/>');
  }
  var sigTec = function (C) { return assinatura(C, ou(C.cf.tecnico || C.pj.responsavel, 'nome do responsável técnico'), ou(C.cf.cargo, 'cargo / matrícula / CREA')); };
  var sigAut = function (C) { return assinatura(C, ou(C.cf.autoridade, 'nome da autoridade competente'), ou(C.cf.cargoAut, 'cargo / matrícula')); };
  function quantRows(C) {
    var j = C.pj, r = [['Extensão a pavimentar' + (j.nRuas > 1 ? ' (' + j.nRuas + ' ruas)' : ''), nf(j.ext) + ' m'], ['Área pavimentada', nf(j.area) + ' m²'], ['Corte de material', nf(j.corte) + ' m³'], ['Aterro e reaterro', nf(j.aterro) + ' m³']];
    if (C.temRef) r.push(['Reforço do subleito, e = ' + nf(j.eF, 0) + ' cm', nf(j.area * j.eF / 100) + ' m³']);
    if (C.temSb) r.push(['Sub-base (' + MAT.sb[C.sol.sb] + '), e = ' + nf(j.eS, 0) + ' cm', nf(j.area * j.eS / 100) + ' m³']);
    if (C.temBase) r.push(['Base de ' + MAT.base[C.sol.base] + ', e = ' + nf(j.eB, 0) + ' cm', nf(j.area * j.eB / 100) + ' m³']);
    if (j.eR > 0) r.push(['Revestimento em ' + C.rev + ', e = ' + nf(j.eR, 1) + ' cm', nf(j.area) + ' m²']);
    if (j.mf) r.push(['Meio-fio' + (j.mf === 'simples' ? '' : ' e sarjeta conjugados'), nf(j.mfm) + ' m']);
    return r;
  }
  var tabQuant = function (C) {
    if (C.orc.origem === 'arquivo') return TAB(['Serviço (planilha orçamentária)', 'Quantidade'], C.candid.filter(function (x) { return x.total * 100 >= C.orc.total; }).map(function (x) { return [C.curto(x.descr), nf(x.q) + ' ' + x.un]; }), [7338, 2300], [1]) + para('Serviços com 1 % ou mais do valor; a relação completa e as quantidades para medição e pagamento estão na planilha orçamentária.', '', '<w:sz w:val="17"/>');
    return TAB(['Serviço', 'Quantidade'], quantRows(C), [6638, 3000], [1]) + para('Áreas e volumes calculados no projeto de pavimentação; para medição e pagamento valem as quantidades da planilha orçamentária.', '', '<w:sz w:val="17"/>');
  };
  function tabCrono(C) {
    var pz = C.prazo, mostra = pz <= 6;
    var meses = []; for (var i = 0; i < pz; i++) meses.push('Mês ' + (i + 1) + ' (R$)');
    if (!mostra) return TAB(['Mês', 'Valor (R$)', 'Acumulado (R$)'], (function () { var a = 0; return C.crono.mens.map(function (v, m) { a += v; return [String(m + 1), nf(v / 100), nf(a / 100)]; }); })(), [2638, 3500, 3500], [1, 2]);
    var w = Math.floor(5800 / (pz + 1));
    return TAB(['Etapa', 'Valor (R$)'].concat(meses), C.crono.linhas.map(function (l) { return [l.g, nf(l.total / 100)].concat(l.v.map(function (v) { return nf(v / 100); })); })
      .concat([['TOTAL', nf(C.orc.total / 100)].concat(C.crono.mens.map(function (v) { return nf(v / 100); }))]), [3838, w].concat(meses.map(function () { return w; })), meses.map(function (x, i) { return i + 2; }).concat([1]));
  }
  function tabParcelas(C) {
    if (!C.parcelas.length) return P('[[definir as parcelas de maior relevância (4 % ou mais do valor estimado)]]');
    return TAB(['Parcela de maior relevância', '% do total', 'Quantidade do projeto', 'Mínimo exigido (50 %)'], C.parcelas.map(function (x) { return [x.nome, nf(x.pct) + ' %', nf(x.q) + ' ' + x.un, nf(x.min, 0) + ' ' + x.un]; }), [4638, 1300, 1900, 1800], [1, 2, 3]);
  }

  /* ---------- documentos ---------- */
  function dDFD(C) {
    return TIT('DOCUMENTO DE FORMALIZAÇÃO DE DEMANDA') +
      H('1. Área requisitante') + P(C.sec + '. Responsável pela demanda: ' + ou(C.cf.autoridade, 'nome, cargo e matrícula') + '.') +
      H('2. Objeto') + P(C.obj + '.') +
      H('3. Justificativa da necessidade') + P(ou(C.cf.justificativa, 'descrever a situação atual da via, os problemas causados, a população atendida; juntar registros e fotos')) +
      H('4. Quantidades') + tabQuant(C) +
      H('5. Estimativa preliminar de valor') + P('**' + C.val + '** (' + C.vext + '), ' + C.fontePreco + '.') +
      H('6. Prazo e prioridade') + P('Execução em ' + C.prazo + (C.prazo > 1 ? ' meses' : ' mês') + ' a partir da ordem de início. Contratação pretendida em [[mês/ano]]. Prioridade: [[alta / média / baixa]].') +
      H('7. Plano de contratações e orçamento') + P('Previsão no Plano de Contratações Anual: ' + ou(C.cf.pca, 'item do PCA ou justificativa da ausência') + '. Recursos: ' + C.fonte + '. Dotação: ' + C.dot + '.') +
      H('8. Equipe de planejamento') + P('[[indicar os servidores designados (art. 7º da Lei nº 14.133/2021)]]') +
      H('9. Despacho da autoridade competente') + P('(   ) Autorizo o prosseguimento, com a elaboração do Estudo Técnico Preliminar.   (   ) Não autorizo.') + sigAut(C);
  }
  function dETP(C, comp) {
    var j = C.pj;
    return TIT('ESTUDO TÉCNICO PRELIMINAR', 'Art. 18, § 1º, da Lei nº 14.133/2021') +
      H('I — Descrição da necessidade') + P(ou(C.cf.justificativa, 'descrever o problema a resolver sob a perspectiva do interesse público')) + P('Local: ' + C.local + '.') + (C.greide ? P(C.greide) : '') +
      H('II — Previsão no plano de contratações anual') + P(ou(C.cf.pca, 'item do PCA ou justificativa da ausência')) +
      H('III — Requisitos da contratação') + B('Empresa registrada no CREA ou CAU, com responsável técnico habilitado e atestados das parcelas de maior relevância.') + B('Especificações do DNIT, normas da ABNT e resoluções do CONTRAN.') + B('Controle tecnológico das camadas a cargo da contratada.') + B('Resíduos destinados a local licenciado; solo e brita de fontes licenciadas.') +
      H('IV — Estimativa das quantidades') + P('Quantidades obtidas do projeto de pavimentação (dimensionamento pelo método do DNIT, IPR-719' + (j.N ? ', N = ' + Number(j.N).toExponential(2).replace('.', ',').replace('e+', ' × 10^') : '') + (j.cbr ? ', CBR do subleito de ' + j.cbr + ' %' : '') + ').') + tabQuant(C) +
      H('V — Levantamento de mercado e alternativas') + TAB(['Solução', 'Avaliação'], [['Concreto asfáltico sobre base granular', 'Execução rápida, mercado amplo e manutenção simples. A vibroacabadora tem limitação em rampas fortes.'], ['Pavimento intertravado de concreto', 'Permite manutenção pontual. Em rampas fortes exige travamento transversal.'], ['Pavimento rígido', 'Indicado para rampas fortes e tráfego lento. Maior custo inicial e prazo de cura.'], ['Tratamento superficial', 'Menor custo inicial, menor durabilidade e pouca resistência a frenagem e arranque.']], [3200, 6438]) +
      P('Solução proposta: ' + C.rev + (C.temBase ? ' sobre base de ' + MAT.base[C.sol.base] : '') + '. ' + ou(C.cf.escolha, 'justificar a escolha técnica e econômica')) +
      P('O CBR adotado deve ser comprovado por sondagem e ensaios do subleito e das jazidas. [[anexar o relatório]]') +
      H('VI — Estimativa do valor') + (comp.length ? P('Comparativo calculado para a mesma estrutura, um orçamento por base de preços (sem misturar regimes):') + TAB(['Base de preços', 'Total (R$)', 'Itens sem preço'], comp, [5638, 2500, 1500], [1, 2]) : '') +
      P('Valor estimado adotado: **' + C.val + '** (' + C.vext + '), ' + C.fontePreco + '.') +
      P('Nas obras, o art. 23, § 2º, indica o SINAPI como primeiro parâmetro; o § 3º admite outro sistema de custos quando não há recursos da União. Fonte desta contratação: ' + C.fonte + '.') +
      H('VII — Descrição da solução como um todo') + P('Serviços preliminares; terraplenagem; regularização' + (C.temRef ? ' e reforço' : '') + ' do subleito' + (C.temSb ? '; sub-base' : '') + (C.temBase ? '; base' : '') + '; imprimação; revestimento' + (j.mf ? '; meio-fio' : '') + '; sinalização. A vida útil depende do controle na execução e da manutenção da drenagem.') +
      H('VIII — Parcelamento') + P('Não se recomenda o parcelamento: as camadas são interdependentes e a garantia do pavimento deve ser de um único executor. [[confirmar]]') +
      H('IX — Resultados pretendidos') + P('Trafegabilidade em qualquer época do ano, redução da manutenção corretiva e maior segurança viária.') +
      H('X — Providências prévias') + B('Concluir o projeto básico/executivo com ART ou RRT.') + B('Definir a drenagem pluvial necessária.') + B('Fazer sondagem e ensaios; confirmar jazida, usina, bota-fora e distâncias de transporte.') + B('Verificar interferências, titularidade da via e acessibilidade das calçadas (ABNT NBR 9050).') + B('Designar gestor e fiscal do contrato.') +
      H('XI — Contratações correlatas ou interdependentes') + P('[[informar, por exemplo drenagem pluvial, ou declarar que não há]]') +
      H('XII — Impactos ambientais e mitigação') + P('Poeira, ruído, carreamento de solo e resíduos. Medidas: umectação, proteção contra erosão, horário diurno e destinação conforme a Resolução CONAMA nº 307/2002. [[confirmar licença ou dispensa ambiental]]') +
      H('XIII — Conclusão sobre a viabilidade') + P('A contratação é necessária e adequada, **desde que** atendidas as providências do item X' + (C.greide ? ' e a revisão do greide' : '') + '. [[conclusão do responsável]]') + sigTec(C);
  }
  function riscos(C) {
    var r = [];
    if (C.pj.rampa.max > 15) r.push(['Projeto geométrico inadequado (rampas fortes)', 'A', 'A', 'Contratante', 'Revisar o greide antes da licitação']);
    return r.concat([
      ['Falta ou insuficiência de drenagem', 'M', 'A', 'Contratante', 'Definir a drenagem antes da licitação'],
      ['Solo do subleito ou da jazida diferente do previsto', 'M', 'A', 'Contratante', 'Ensaios; aditivo mediante comprovação'],
      ['Mudança de jazida, usina ou bota-fora licenciado', 'M', 'M', 'Contratante', 'Medir a distância real aprovada pela fiscalização'],
      ['Variação ordinária de preços de insumos', 'M', 'M', 'Contratada', 'Reajuste anual pelo índice do contrato'],
      ['Variação extraordinária de insumos asfálticos', 'B', 'A', 'Compartilhado', 'Reequilíbrio (art. 124, II, “d”), com prova'],
      ['Chuvas dentro da média histórica', 'A', 'M', 'Contratada', 'Prever no plano de trabalho'],
      ['Chuvas excepcionais ou força maior', 'B', 'A', 'Contratante', 'Prorrogação justificada'],
      ['Interferência com redes e postes não cadastrados', 'M', 'M', 'Contratante', 'Acionar concessionárias; ajustar prazo'],
      ['Falha de execução ou de controle tecnológico', 'M', 'A', 'Contratada', 'Refazer sem ônus; ensaios e garantia'],
      ['Acidente de trabalho ou com terceiros', 'B', 'A', 'Contratada', 'Sinalização, EPI e seguro'],
      ['Atraso de medição ou de pagamento', 'B', 'M', 'Contratante', 'Cumprir os prazos contratuais']]);
  }
  var tabRiscos = function (C) { return P('P = probabilidade; I = impacto (B baixo, M médio, A alto).') + TAB(['Risco', 'P', 'I', 'Alocação', 'Tratamento'], riscos(C), [3738, 400, 400, 1600, 3500]); };
  function dMatriz(C) { return TIT('MATRIZ DE ALOCAÇÃO DE RISCOS', C.obj) + tabRiscos(C) + P('Os riscos alocados à contratada estão considerados no preço e não geram reequilíbrio econômico-financeiro (art. 103, § 5º).') + sigTec(C); }
  function blocoQualificacao(C) {
    return B('Registro da empresa e do responsável técnico no CREA ou CAU.') + B('Atestado técnico-profissional do responsável, com CAT, para as parcelas de maior relevância.') + B('Atestado técnico-operacional com as quantidades mínimas abaixo, não superiores a 50 % (art. 67, §§ 1º e 2º):') + tabParcelas(C);
  }
  function blocoAceit(C) {
    return B('Serão desclassificadas propostas com preço global ou unitário acima do orçamento estimado.') + B('Proposta inferior a 75 % do valor orçado (' + R$(C.lim75) + ') é considerada inexequível (art. 59, § 4º).') + B('Proposta inferior a 85 % do valor orçado (' + R$(C.lim85) + ') exige garantia adicional equivalente à diferença entre o valor orçado pela Administração e o valor da proposta (art. 59, § 5º).');
  }
  function dTR(C) {
    return TIT('TERMO DE REFERÊNCIA', 'Obra de engenharia — Concorrência — Menor preço') +
      H('1. Definição do objeto') + P('É objeto deste Termo: ' + C.obj + ', conforme o projeto, a planilha orçamentária, o cronograma e o Memorial Descritivo.') + P('Regime de execução: empreitada por preço unitário (art. 46, I). Prazo de execução: ' + C.prazo + (C.prazo > 1 ? ' meses' : ' mês') + ' a partir da ordem de início. Vigência: ' + C.vig + ' meses a partir da assinatura, prorrogável na forma da lei.') + tabQuant(C) +
      H('2. Fundamentação') + P('A necessidade e a escolha da solução constam do Estudo Técnico Preliminar.') +
      H('3. Descrição da solução') + P('Pavimento flexível com revestimento em ' + C.rev + (C.temBase ? ', base de ' + MAT.base[C.sol.base] : '') + (C.temSb ? ', sub-base de ' + MAT.sb[C.sol.sb] : '') + (C.temRef ? ' e reforço do subleito' : '') + '.') + (C.greide ? P(C.greide) : '') +
      H('4. Requisitos da contratação') + B('Cumprir o Memorial Descritivo, as especificações DNIT, as normas ABNT e a legislação de segurança do trabalho.') + B('Apresentar ART ou RRT de execução antes do início.') + B('Subcontratação apenas de sinalização e transporte, com autorização prévia; vedada nas parcelas de maior relevância.') + B('Visita técnica facultativa, substituível por declaração de pleno conhecimento do local (art. 63, § 3º).') +
      H('5. Modelo de execução') + B('Reunião inicial e plano de trabalho em até 5 dias úteis da ordem de início.') + B('Canteiro, placa de obra e sinalização de segurança durante toda a execução.') + B('Diário de obras atualizado e disponível à fiscalização.') + B('Liberação de cada camada pela fiscalização, com ensaios, antes da seguinte.') + B('Limpeza final, relatório fotográfico e cadastro do executado.') + P('**Cronograma físico-financeiro**') + tabCrono(C) +
      H('6. Modelo de gestão') + P('Gestor: ' + ou(C.cf.gestor, 'nome e matrícula') + '. Fiscal: ' + ou(C.cf.fiscal, 'nome, matrícula e CREA') + ' (art. 117). A contratada manterá preposto aceito pela Administração; comunicações por escrito.') +
      H('7. Medição e pagamento') + P('Medições mensais das quantidades executadas e aceitas, aos preços unitários contratados, com memória de cálculo, diário de obras, fotos e ensaios. A administração local é medida na proporção da execução financeira (Acórdão TCU nº 2622/2013-Plenário). Pagamento em até ' + C.pag + ' dias após a liquidação, com regularidade fiscal e trabalhista.') + P('Reajuste anual, com data-base em ' + C.database + ', pelo ' + C.indice + ' (art. 25, § 7º).') + P('Recebimento provisório em até 15 dias da comunicação de término e definitivo em até 90 dias, corrigidas as pendências (art. 140, I).') +
      H('8. Seleção do fornecedor') + P('Concorrência, preferencialmente eletrônica, menor preço, modo de disputa aberto. O vencedor reapresentará a planilha ajustada ao lance, com BDI e encargos sociais (art. 56, § 5º).') + P('**Aceitabilidade das propostas**') + blocoAceit(C) + P('**Qualificação técnica**') + blocoQualificacao(C) + P('Habilitação jurídica, fiscal, social, trabalhista e econômico-financeira conforme os arts. 62 a 69 e o edital.') +
      H('9. Estimativa do valor') + P('**' + C.val + '** (' + C.vext + '), ' + C.fontePreco + '.') +
      H('10. Adequação orçamentária') + P('Recursos: ' + C.fonte + '. ' + C.dot + '.') +
      H('11. Garantias') + P('Garantia de execução de ' + C.gar + ' % do valor inicial do contrato (arts. 96 e 98). Responsabilidade mínima de 5 anos pela solidez e segurança da obra (art. 140, § 6º).') +
      H('12. Obrigações da contratada') + B('Executar o objeto com pessoal, equipamentos e materiais adequados e refazer, sem ônus, o que for rejeitado.') + B('Cumprir as obrigações trabalhistas, previdenciárias, fiscais e de segurança e manter as condições de habilitação.') + B('Responder por danos causados à Administração ou a terceiros.') +
      H('13. Obrigações do contratante') + B('Entregar o local desimpedido e os projetos.') + B('Fiscalizar, medir, receber e pagar nos prazos.') + B('Decidir sobre os pedidos e comunicar irregularidades por escrito.') +
      H('14. Sanções') + P('Arts. 155 a 163 da Lei nº 14.133/2021, com as multas do edital e do contrato.') + sigTec(C);
  }
  function dMemorial(C) {
    var j = C.pj, n = 2, o = '';
    var sec = function (t, txt) { o += H((n++) + '. ' + t) + P(txt); };
    o = TIT('MEMORIAL DESCRITIVO E ESPECIFICAÇÕES TÉCNICAS', C.obj) + H('1. Características do trecho') +
      P((j.nRuas > 1 ? j.nRuas + ' ruas (' + j.ruas.join('; ') + '), com ' : 'Extensão de ') + nf(C.ext) + ' m' + (j.nRuas > 1 ? ' no total' : '') + ' e área pavimentada de ' + nf(C.area) + ' m². Local: ' + C.local + '.') + (C.greide ? P(C.greide) : '');
    sec('Serviços preliminares', 'Placa de obra, sinalização de advertência, canteiro, locação e nivelamento topográfico.');
    sec('Terraplenagem', 'Escavação mecanizada' + (C.orc.origem === 'arquivo' ? ' e aterro compactado, nas quantidades da planilha orçamentária,' : ' (corte de ' + nf(j.corte) + ' m³) e aterro compactado (' + nf(j.aterro) + ' m³),') + ' com bota-fora do material excedente em local licenciado. Referência: DNIT 106/2009-ES. Material de categoria diferente da prevista deve ser comunicado à fiscalização.');
    sec('Regularização do subleito', 'Regularização e compactação em toda a área pavimentada (DNIT 137/2010-ES).');
    if (C.temRef) sec('Reforço do subleito', nf(j.eF, 0) + ' cm de ' + MAT.ref[C.sol.ref] + ', em camadas de até 20 cm compactadas (DNIT 138/2010-ES).' + (j.cbrRef ? ' CBR mínimo de ' + j.cbrRef + ' %.' : ''));
    if (C.temSb) sec('Sub-base', nf(j.eS, 0) + ' cm de ' + MAT.sb[C.sol.sb] + (C.sol.sb === 'bgs' ? ' ([[especificação DNIT aplicável]]).' : ' (DNIT 139/2010-ES).') + (j.cbrSb ? ' CBR mínimo de ' + j.cbrSb + ' %.' : ''));
    if (C.temBase) sec('Base', nf(j.eB, 0) + ' cm de ' + MAT.base[C.sol.base] + (C.sol.base === 'bgs' ? ' (DNIT 141/2022-ES).' : ' ([[especificação DNIT aplicável]]).') + (j.cbrBase ? ' CBR mínimo de ' + j.cbrBase + ' %.' : ''));
    sec('Imprimação', 'Imprimação da base limpa com emulsão asfáltica própria para esse fim, na taxa definida em ensaio (DNIT 144/2014-ES).');
    if (j.rev === 'CBUQ') sec('Revestimento', 'CBUQ com ' + nf(j.eR, 1) + ' cm compactados, usinado, transportado em caminhão coberto, espalhado com vibroacabadora e compactado com rolos (DNIT 031/2006-ES). ' + (C.sol.binder && j.eR > 5 ? 'Em duas camadas (ligação e rolamento), com pintura de ligação entre elas. ' : 'Camada única sobre a imprimação íntegra. ') + 'Não aplicar em superfície molhada ou com temperatura ambiente abaixo de 10 °C.');
    else sec('Revestimento', C.rev + ', conforme [[especificação DNIT aplicável]].');
    if (j.mf) sec('Meio-fio' + (j.mf === 'simples' ? '' : ' e sarjeta'), 'De concreto' + (j.mf === 'simples' ? '' : ', conjugados, moldados no local com extrusora') + (C.orc.origem === 'arquivo' ? '' : ', ' + nf(j.mfm) + ' m') + ', com juntas e cura (DNIT 020/2006-ES).');
    sec('Sinalização', 'Sinalização horizontal e vertical conforme os manuais do CONTRAN. [[detalhar no projeto de sinalização]]');
    sec('Controle tecnológico e aceitação', 'Ensaios de compactação, CBR, expansão, granulometria, teor de ligante, temperatura, espessura e grau de compactação, na frequência das especificações citadas. Camada não conforme será refeita sem ônus.');
    sec('Segurança, meio ambiente e entrega', 'Sinalização de obra, EPI, umectação contra poeira, proteção contra carreamento de solo, limpeza final e cadastro do executado.');
    return o + P('[[conferir o número e o ano vigentes de cada norma DNIT citada]]') + sigTec(C);
  }
  function dEdital(C) {
    var cf = C.cf, n = 0, o;
    var cl = function (t) { o += H((++n) + '. ' + t); };
    var it = function (lista) { lista.forEach(function (t, i) { o += P(n + '.' + (i + 1) + '. ' + t); }); };
    o = TIT('MINUTA DE EDITAL — CONCORRÊNCIA ELETRÔNICA Nº ' + ou(cf.edital, '___/____'), 'Lei nº 14.133/2021 — Processo administrativo nº ' + C.proc) +
      P('O MUNICÍPIO DE ' + (cf.municipio ? cf.municipio.toUpperCase() : '[[MUNICÍPIO]]') + '/' + C.uf + ', por meio de ' + C.sec + ', torna público que realizará licitação na modalidade **concorrência**, na forma **eletrônica**, critério de julgamento **menor preço global**, modo de disputa **aberto**, regime de execução **empreitada por preço unitário**, regida pela Lei nº 14.133/2021, pela Lei Complementar nº 123/2006 e por este edital.') +
      TAB(['Informação', 'Dado'], [['Sistema eletrônico', '[[portal e endereço]]'], ['Recebimento de propostas', '[[data e hora de início e fim]]'], ['Abertura da sessão', '[[data e hora]]'], ['Agente de contratação / comissão', '[[nome e ato de designação]]'], ['Informações e esclarecimentos', '[[e-mail e telefone]]']], [3800, 5838]);
    cl('OBJETO'); it(['Constitui objeto: ' + C.obj + ', conforme o Termo de Referência, o projeto, o Memorial Descritivo, a planilha e o cronograma anexos.', 'Prazo de execução de ' + C.prazo + (C.prazo > 1 ? ' meses' : ' mês') + ' contado da ordem de início; vigência do contrato de ' + C.vig + ' meses.']);
    cl('VALOR ESTIMADO E RECURSOS'); it(['Valor estimado: **' + C.val + '** (' + C.vext + '), ' + C.fontePreco + '.', 'Recursos: ' + C.fonte + '. Dotação: ' + C.dot + '.']);
    cl('CONDIÇÕES DE PARTICIPAÇÃO'); it(['Podem participar empresas do ramo, registradas no CREA ou CAU e credenciadas no sistema eletrônico.', 'Não podem participar, direta ou indiretamente, os impedidos pelo art. 14 da Lei nº 14.133/2021.', 'Consórcio: [[admitido, nas condições do art. 15 / vedado, com justificativa no processo]].', 'As microempresas e empresas de pequeno porte têm o tratamento dos arts. 42 a 49 da LC nº 123/2006, observados os limites do art. 4º da Lei nº 14.133/2021.']);
    cl('PROPOSTA'); it(['A proposta será enviada exclusivamente pelo sistema até a abertura da sessão, com validade mínima de 60 dias.', 'A licitante declarará que cumpre os requisitos de habilitação, que sua proposta compreende a integralidade dos custos trabalhistas (art. 63, § 1º) e que cumpre a reserva de cargos prevista em lei.', 'Os preços incluem todos os custos diretos, BDI, tributos e encargos.']);
    cl('DISPUTA E JULGAMENTO'); it(['A disputa será em modo aberto, com lances públicos e sucessivos; intervalo mínimo entre lances: [[valor ou percentual]].', 'Empates serão resolvidos pelos critérios do art. 60.', 'O primeiro colocado enviará, em [[2]] horas da convocação, a planilha ajustada ao lance, com BDI, encargos sociais e cronograma (art. 56, § 5º).']);
    cl('ACEITABILIDADE DAS PROPOSTAS'); o += blocoAceit(C); it(['Havendo indício de inexequibilidade, será dada à licitante a oportunidade de demonstrar a exequibilidade (art. 59, § 2º).', 'Serão desclassificadas as propostas com vício insanável ou em desconformidade com o edital (art. 59, I e II).']);
    cl('HABILITAÇÃO'); it(['Jurídica: ato constitutivo em vigor e documentos dos representantes (art. 66).', 'Fiscal, social e trabalhista: CNPJ; inscrição estadual ou municipal; regularidade federal, estadual e municipal; FGTS; CNDT (art. 68).', 'Econômico-financeira: balanço patrimonial e demonstrações dos 2 últimos exercícios, índices [[LG, SG e LC maiores que 1 ou outros justificados]] e certidão negativa de falência (art. 69).', 'Declaração de que não emprega menor, na forma do art. 7º, XXXIII, da Constituição.']); o += P('**Qualificação técnica (art. 67)**') + blocoQualificacao(C);
    cl('IMPUGNAÇÕES, ESCLARECIMENTOS E RECURSOS'); it(['Impugnações e pedidos de esclarecimento até 3 dias úteis antes da abertura, respondidos em até 3 dias úteis, limitado ao último dia útil anterior à abertura (art. 164).', 'A intenção de recorrer é manifestada imediatamente no sistema, sob pena de preclusão; razões em 3 dias úteis e contrarrazões em igual prazo (art. 165).']);
    cl('ADJUDICAÇÃO, HOMOLOGAÇÃO E CONTRATAÇÃO'); it(['Encerradas as fases, o processo segue à autoridade superior para adjudicação e homologação (art. 71).', 'O adjudicatário assinará o contrato em [[5]] dias úteis da convocação, sob pena de decair do direito e sofrer as sanções (art. 90).', 'Garantia de execução de ' + C.gar + ' % do valor inicial, nas modalidades do art. 96, § 1º, sem prejuízo da garantia adicional do art. 59, § 5º.']);
    cl('EXECUÇÃO, MEDIÇÃO, PAGAMENTO E REAJUSTE'); it(['Seguem o Termo de Referência e a minuta de contrato.', 'Reajuste anual, data-base ' + C.database + ', índice ' + C.indice + '.']);
    cl('SANÇÕES'); it(['O licitante ou contratado que cometer as infrações do art. 155 fica sujeito a advertência, multa, impedimento de licitar e contratar e declaração de inidoneidade (art. 156), assegurada a defesa.', 'A multa será de 0,5 % a 30 % do valor do contrato (art. 156, § 3º): [[percentual por infração]].']);
    cl('DISPOSIÇÕES GERAIS'); it(['O edital e os anexos serão divulgados no Portal Nacional de Contratações Públicas (art. 54) e no sítio do Município, com prazo mínimo de 10 dias úteis para as propostas (art. 55, II, “a”). [[confirmar o prazo se a obra não for classificada como comum]]', 'A autoridade poderá revogar ou anular a licitação na forma do art. 71.', 'Foro da Comarca de ' + C.mun + '/' + C.uf + '.']);
    cl('ANEXOS'); ['Termo de Referência', 'Projeto e Memorial Descritivo', 'Planilha orçamentária, composição do BDI e encargos sociais', 'Cronograma físico-financeiro', 'Matriz de riscos', 'Minuta de contrato', 'Modelos de proposta e declarações'].forEach(function (t, i) { o += B('Anexo ' + ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i] + ' — ' + t); });
    return o + sigAut(C);
  }
  function dContrato(C) {
    var n = 0, o;
    var cl = function (t, itens) { var N = ++n; o += H('CLÁUSULA ' + N + 'ª — ' + t); itens.forEach(function (x, i) { o += P(N + '.' + (i + 1) + '. ' + x); }); };
    o = TIT('MINUTA DE CONTRATO Nº [[___/____]]', 'Processo administrativo nº ' + C.proc + ' — Concorrência nº ' + ou(C.cf.edital, '___/____')) +
      P('O **MUNICÍPIO DE ' + (C.cf.municipio ? C.cf.municipio.toUpperCase() : '[[MUNICÍPIO]]') + '**, CNPJ [[nº]], com sede em [[endereço]], representado por ' + ou(C.cf.autoridade, 'nome e cargo') + ', doravante CONTRATANTE, e [[razão social]], CNPJ [[nº]], com sede em [[endereço]], representada por [[nome, cargo e CPF]], doravante CONTRATADA, celebram este contrato, regido pela Lei nº 14.133/2021, mediante as cláusulas seguintes.');
    cl('OBJETO', ['Execução de: ' + C.obj + '.', 'Regime de execução: empreitada por preço unitário.']);
    cl('VINCULAÇÃO E LEGISLAÇÃO', ['Este contrato vincula-se ao edital e anexos e à proposta vencedora.', 'Aplicam-se a Lei nº 14.133/2021 e, nos casos omissos, os preceitos de direito público e, supletivamente, a teoria geral dos contratos.']);
    cl('PRAZOS E VIGÊNCIA', ['Vigência de ' + C.vig + ' meses a contar da assinatura.', 'Execução em ' + C.prazo + (C.prazo > 1 ? ' meses' : ' mês') + ' a contar da ordem de início, conforme o cronograma anexo.', 'Prorrogações somente por escrito e justificadas, na forma dos arts. 111 e 115.']);
    cl('VALOR E DOTAÇÃO', ['Valor do contrato: R$ [[valor da proposta vencedora]] ([[por extenso]]). Valor estimado na licitação: ' + C.val + '.', 'Despesa à conta de: ' + C.dot + ' — ' + C.fonte + '. Nota de empenho nº [[nº]].']);
    cl('MEDIÇÃO E PAGAMENTO', ['Medições mensais das quantidades executadas e aceitas, aos preços unitários contratados.', 'A administração local será medida na proporção da execução financeira.', 'Pagamento em até ' + C.pag + ' dias da liquidação, mediante nota fiscal, medição atestada, comprovação de regularidade fiscal, FGTS, CNDT e recolhimentos da mão de obra da obra.', 'Atraso imputável ao CONTRATANTE gera atualização monetária do valor devido pelo índice [[índice]].']);
    cl('REAJUSTE E REEQUILÍBRIO', ['Reajuste anual, data-base ' + C.database + ', índice ' + C.indice + ' (art. 92, § 3º).', 'O reequilíbrio econômico-financeiro observará o art. 124, II, “d”, e a matriz de riscos; o pedido será respondido em até [[60]] dias e deve ser feito durante a vigência.']);
    cl('MATRIZ DE RISCOS', ['Os riscos são alocados conforme a matriz anexa; os atribuídos à CONTRATADA não geram reequilíbrio.']); o += tabRiscos(C);
    cl('GARANTIAS', ['Garantia de execução de ' + C.gar + ' % do valor inicial, nas modalidades do art. 96, § 1º, atualizada nos aditivos e liberada após a execução fiel do contrato (art. 100).', 'Garantia adicional quando a proposta for inferior a 85 % do valor orçado (art. 59, § 5º).', 'Garantia da obra: responsabilidade mínima de 5 anos pela solidez e segurança, a contar do recebimento definitivo (art. 140, § 6º).']);
    cl('OBRIGAÇÕES DA CONTRATADA', ['Executar o objeto conforme projeto, memorial, planilha e normas técnicas, mantendo responsável técnico com ART ou RRT.', 'Manter preposto, diário de obras, sinalização de segurança e controle tecnológico.', 'Reparar, corrigir ou refazer, às suas expensas, o que apresentar vícios ou defeitos (art. 119).', 'Responder pelos danos causados à Administração ou a terceiros (art. 120) e pelos encargos trabalhistas, previdenciários, fiscais e comerciais (art. 121).', 'Manter durante o contrato as condições de habilitação e cumprir a reserva de cargos para pessoas com deficiência, reabilitados e aprendizes (art. 116).']);
    cl('OBRIGAÇÕES DO CONTRATANTE', ['Entregar o local desimpedido e os projetos; emitir a ordem de início.', 'Fiscalizar, medir, receber e pagar nos prazos; decidir as solicitações em até [[30]] dias (art. 123).']);
    cl('GESTÃO E FISCALIZAÇÃO', ['Gestor: ' + ou(C.cf.gestor, 'nome e matrícula') + '. Fiscal: ' + ou(C.cf.fiscal, 'nome, matrícula e CREA') + ' (art. 117). A fiscalização não reduz a responsabilidade da CONTRATADA.']);
    cl('SUBCONTRATAÇÃO', ['Admitida apenas para sinalização e transporte, com autorização prévia e por escrito (art. 122); vedada nas parcelas de maior relevância.']);
    cl('ALTERAÇÕES', ['Regidas pelos arts. 124 a 136. A CONTRATADA aceitará acréscimos ou supressões de até 25 % do valor inicial atualizado (art. 125).']);
    cl('RECEBIMENTO DO OBJETO', ['Provisório pelo fiscal, em até 15 dias da comunicação de término; definitivo por servidor ou comissão designada, em até 90 dias, após corrigidas as pendências (art. 140, I).']);
    cl('INFRAÇÕES E SANÇÕES', ['Aplicam-se os arts. 155 a 163, assegurados o contraditório e a ampla defesa.', 'Multa de mora de [[percentual]] % ao dia sobre o valor da parcela em atraso, até [[limite]] % (art. 162).', 'Multa compensatória de [[percentual]] % do valor do contrato, entre 0,5 % e 30 % (art. 156, § 3º).']);
    cl('EXTINÇÃO', ['O contrato se extingue nas hipóteses e formas dos arts. 137 a 139, com os direitos e as providências ali previstos.']);
    cl('PROTEÇÃO DE DADOS E INTEGRIDADE', ['As partes cumprirão a Lei nº 13.709/2018 (LGPD) e a Lei nº 12.846/2013.']);
    cl('PUBLICIDADE', ['O CONTRATANTE divulgará o contrato no Portal Nacional de Contratações Públicas nos prazos do art. 94 e publicará o extrato no veículo oficial.']);
    cl('FORO', ['Fica eleito o foro da Comarca de ' + C.mun + '/' + C.uf + ' (art. 92, § 1º).']);
    return o + P('E, por estarem de acordo, assinam as partes e duas testemunhas.') + assinatura(C, ou(C.cf.autoridade, 'nome'), 'CONTRATANTE') + P('CONTRATADA: ______________________________') + P('Testemunha 1 (nome e CPF): ______________________________') + P('Testemunha 2 (nome e CPF): ______________________________');
  }
  function pendencias(C) {
    var p = [], o = C.orc, j = C.pj, tudo = norm(o.linhas.map(function (x) { return x.descr; }).join(' | '));
    var falta = function (re, t) { if (!re.test(tudo)) p.push([t, 'Não há item com essa descrição no orçamento.', 'Incluir na planilha ou justificar.']); };
    if (o.semPreco) p.push(['Itens sem preço', o.semPreco + ' item(ns) sem preço: o valor total está INCOMPLETO.', 'Completar os preços antes de usar qualquer valor.']);
    if (o.origem === 'programa') p.push(['Orçamento preliminar', 'Valor calculado pelo programa de pavimento, sem administração local, mobilização nem drenagem completas.', 'Revisar no programa de Orçamento e gerar os documentos com a planilha revisada.']);
    if (o.origem === 'arquivo' && o.geral != null && Math.abs(o.geral - o.total) > 0) p.push(['Total da planilha', 'Total geral lido ' + R$(o.geral) + ' e soma dos itens ' + R$(o.total) + '.', 'Conferir a planilha.']);
    if (o.origem === 'arquivo' && !C.cronoDaPlanilha) p.push(['Cronograma', 'Não achei na planilha um cronograma de ' + C.prazo + ' mês(es) com o mesmo total; os documentos usam uma distribuição automática.', 'Conferir ou ajustar o cronograma e o prazo.']);
    if (o.origem === 'arquivo' && o.ruins) p.push(['Linhas não lidas', o.ruins + ' linha(s) sem quantidade ou total numérico.', 'Conferir a planilha.']);
    if (j.rampa.max > 15) p.push(['Greide', 'Rampa máxima ' + nf(j.rampa.max, 1) + ' %; ' + nf(j.rampa.acima15, 0) + ' m acima de 15 %.', 'Rever o projeto geométrico antes de publicar.']);
    if (j.rampa.semGreide) p.push(['Greide', j.rampa.semGreide + ' rua(s) sem cotas de greide: rampas não conferidas.', 'Lançar as cotas na Topografia.']);
    falta(/DRENA|TUBO|BOCA DE LOBO|GALERIA/, 'Drenagem'); falta(/ADMINISTRA|ENGENHEIRO|ENCARREGADO/, 'Administração local'); falta(/MOBILIZ|TRANSPORTE DE EQUIP|CARRETA|CONTAINER/, 'Mobilização e canteiro'); falta(/SINALIZA/, 'Sinalização viária');
    if (o.origem === 'arquivo') {
      var imp = o.linhas.filter(function (x) { return /^IMPRIMA/.test(norm(x.descr)); })[0];
      if (imp && Math.abs(imp.q - C.area) > C.area * 0.005) p.push(['Projeto x planilha', 'Área do projeto/informada ' + nf(C.area) + ' m²; imprimação na planilha ' + nf(imp.q) + ' m².', 'Atualizar o projeto ou preencher extensão e área totais na tela.']);
    }
    if (C.cf.fonte === 'federal' && !/SINAPI|SICRO/.test(norm(o.banco))) p.push(['Base de preços', 'Recurso federal com orçamento ' + o.banco + '.', 'Usar SINAPI/SICRO (art. 23, § 2º).']);
    if (!C.parcelas.length) p.push(['Qualificação técnica', 'Nenhum serviço atingiu 4 % do valor.', 'Definir as parcelas.']);
    return p;
  }
  function dPend(C) {
    return TIT('CONFERÊNCIA ANTES DE ENVIAR AO CONTROLE INTERNO', 'Uso interno — não juntar ao processo') +
      H('1. Pontos encontrados pelo programa') + (pendencias(C).length ? TAB(['Ponto', 'Evidência', 'O que fazer'], pendencias(C), [2200, 3938, 3500]) : P('O programa não encontrou pontos automáticos. Isso não substitui a conferência.')) +
      H('2. Sequência da fase preparatória') + TAB(['Peça', 'Situação'], [['DFD com autorização da autoridade', 'Minuta gerada — preencher e assinar'], ['Estudo Técnico Preliminar', 'Minuta gerada'], ['Matriz de riscos', 'Minuta gerada'], ['Projeto básico/executivo (desenhos, levantamentos, sondagem, licenciamento, PGRCC)', 'FALTA anexar'], ['Termo de Referência e Memorial', 'Minutas geradas'], ['Planilha, memória de cálculo, BDI, encargos sociais e cronograma', C.orc.origem === 'arquivo' ? 'Usar a planilha revisada; anexar BDI, encargos e memória' : 'Planilha preliminar; faltam BDI, encargos e memória'], ['ART/RRT do projeto e do orçamento', 'FALTA'], ['Declaração de disponibilidade orçamentária', 'FALTA'], ['Minuta de edital e de contrato', 'Minutas geradas'], ['Controle interno e parecer jurídico (art. 53)', 'A enviar'], ['Publicação no PNCP (art. 54)', 'Depois da aprovação']], [6138, 3500]) +
      H('3. Aviso') + P('As peças são minutas geradas automaticamente. Conferir com os modelos e checklists da Procuradoria e do Controle Interno do Município, que prevalecem.');
  }

  /* ---------- planilha .xlsx com fórmulas e valores ---------- */
  function planilha(C) {
    var o = C.orc, arq = o.origem === 'arquivo';
    var aoa = [['PLANILHA ORÇAMENTÁRIA — ' + C.obj.replace(/\[\[|\]\]/g, '')], [C.base.replace(/\[\[|\]\]/g, '') + ' · ' + C.regimePreco.replace(/\[\[|\]\]/g, '')], ['BDI (%)', o.bdi == null ? '' : o.bdi], [], ['ITEM', 'CÓDIGO', 'DESCRIÇÃO', 'UNID.', 'QUANT.', 'CUSTO UNIT. (sem BDI)', 'PREÇO UNIT. (com BDI)', 'TOTAL', 'FONTE']];
    var f = {}, subs = [];
    o.grupos.forEach(function (g) {
      aoa.push([String(g.n), '', g.g]); var ini = aoa.length + 1;
      g.linhas.forEach(function (x) {
        aoa.push([x.item, x.cod, x.descr, x.un, x.q, x.custo != null ? x.custo / 100 : '', x.unit != null ? x.unit / 100 : '', x.total != null ? x.total / 100 : '', x.fonte]);
        var r = aoa.length;
        if (!arq && x.custo != null) { f['G' + r] = 'ROUNDDOWN(F' + r + '*(1+$B$3/100),2)'; f['H' + r] = 'ROUNDDOWN(E' + r + '*G' + r + ',2)'; }
      });
      aoa.push(['', '', 'SUBTOTAL ' + g.n, '', '', '', '', g.total / 100]);
      f['H' + aoa.length] = 'SUM(H' + ini + ':H' + (aoa.length - 1) + ')'; subs.push('H' + aoa.length);
    });
    aoa.push([], ['', '', 'TOTAL GERAL (com BDI)', '', '', '', '', o.total / 100]); f['H' + aoa.length] = subs.join('+');
    var ws = XLSX.utils.aoa_to_sheet(aoa);
    Object.keys(f).forEach(function (k) { if (ws[k]) ws[k].f = f[k]; });
    Object.keys(ws).forEach(function (k) { if (/^[FGH]\d+$/.test(k) && ws[k].t === 'n') ws[k].z = '#,##0.00'; if (/^E\d+$/.test(k) && ws[k].t === 'n') ws[k].z = '#,##0.00'; });
    ws['!cols'] = [{ wch: 7 }, { wch: 18 }, { wch: 80 }, { wch: 8 }, { wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 16 }, { wch: 22 }];
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Orçamento');
    var cr = [['CRONOGRAMA FÍSICO-FINANCEIRO'], [], ['ETAPA', 'VALOR (R$)'].concat(C.crono.mens.map(function (x, i) { return 'Mês ' + (i + 1); }))];
    C.crono.linhas.forEach(function (l) { cr.push([l.g, l.total / 100].concat(l.v.map(function (v) { return v / 100; }))); });
    cr.push(['TOTAL', o.total / 100].concat(C.crono.mens.map(function (v) { return v / 100; })));
    var wc = XLSX.utils.aoa_to_sheet(cr), ult = cr.length;
    for (var c = 1; c <= C.prazo + 1; c++) { var L = XLSX.utils.encode_col(c); if (wc[L + ult]) wc[L + ult].f = 'SUM(' + L + '4:' + L + (ult - 1) + ')'; }
    Object.keys(wc).forEach(function (k) { if (wc[k] && wc[k].t === 'n') wc[k].z = '#,##0.00'; });
    wc['!cols'] = [{ wch: 48 }].concat(Array(C.prazo + 1).fill({ wch: 16 }));
    XLSX.utils.book_append_sheet(wb, wc, 'Cronograma');
    return new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  /* ---------- geração ---------- */
  async function carregarXlsx() {
    if (window.XLSX) return;
    await new Promise(function (ok, ko) { var s = doc_.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = ok; s.onerror = function () { ko(new Error('sem internet para carregar o Excel')); }; doc_.head.appendChild(s); });
  }
  async function comparativo(cf) {
    var out = [], bancos = [['sinapi', 'SINAPI RJ'], ['sco', 'SCO-Rio'], ['emop', 'EMOP']];
    for (var i = 0; i < bancos.length; i++) {
      var r = await TCORC.calcular('pavimento', cf.sol, bancos[i][0]);
      if (r.erro || (bancos[i][0] === 'emop' && !r.temEmop)) continue;
      var o = montarOrc(r.sec.grupos, cf.bdi);
      out.push([bancos[i][1] + ' ' + (r.sec.bancoRef || '') + ' (preliminar do programa)', nf(o.total / 100), String(o.semPreco)]);
    }
    return out;
  }
  async function gerar(cf, arquivo) {
    var pj = projeto(); if (pj.erro) return pj;
    if (!(+cf.prazo >= 1 && +cf.prazo <= 36)) return { erro: 'Informe o prazo de execução em meses (1 a 36).' };
    await carregarXlsx();
    var orc = arquivo ? orcArquivo(arquivo.op, arquivo.nome, cf.bdi) : await orcPrograma(cf);
    if (orc.erro) return orc;
    if (!(orc.total > 0)) return { erro: 'O orçamento ficou sem valor (itens sem preço). Confira o banco escolhido ou use a planilha revisada.' };
    var comp = arquivo ? [] : await comparativo(cf);
    var C = contexto(cf, pj, orc);
    var lista = [
      ['00_Conferencia_interna.docx', 'Conferência interna', docx(C, 'Conferência interna', dPend(C))],
      ['01_DFD.docx', 'DFD', docx(C, 'Documento de Formalização de Demanda', dDFD(C))],
      ['02_ETP.docx', 'ETP', docx(C, 'Estudo Técnico Preliminar', dETP(C, comp))],
      ['03_Matriz_de_Riscos.docx', 'Matriz de riscos', docx(C, 'Matriz de Riscos', dMatriz(C))],
      ['04_Termo_de_Referencia.docx', 'Termo de Referência', docx(C, 'Termo de Referência', dTR(C))],
      ['05_Memorial_e_Especificacoes.docx', 'Memorial e especificações', docx(C, 'Memorial Descritivo', dMemorial(C))],
      ['06_Planilha_e_Cronograma.xlsx', 'Planilha e cronograma', planilha(C)],
      ['07_Minuta_de_Edital.docx', 'Minuta de edital', docx(C, 'Minuta de Edital', dEdital(C))],
      ['08_Minuta_de_Contrato.docx', 'Minuta de contrato', docx(C, 'Minuta de Contrato', dContrato(C))]
    ];
    var arqs = [];
    for (var i = 0; i < lista.length; i++) arqs.push({ nome: lista[i][0], rot: lista[i][1], blob: lista[i][2], bytes: new Uint8Array(await lista[i][2].arrayBuffer()) });
    var nome = 'Licitacao_' + (norm(pj.logradouro || 'pavimentacao').replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'PAVIMENTACAO') + '.zip';
    return { arqs: arqs, zip: _zip(arqs.map(function (a) { return { nome: a.nome, bytes: a.bytes }; }), 'application/zip'), nomeZip: nome, pend: pendencias(C), total: orc.total };
  }

  /* ---------- tela ---------- */
  var CAMPOS = [
    ['municipio', 'Município', 'text'], ['uf', 'UF', 'text'], ['secretaria', 'Secretaria', 'text'], ['processo', 'Processo administrativo nº', 'text'], ['edital', 'Concorrência nº', 'text'],
    ['objeto', 'Objeto (texto completo)', 'area'], ['extensao', 'Extensão total (m), se diferente do projeto', 'text'], ['area', 'Área total (m²), se diferente do projeto', 'text'], ['justificativa', 'Justificativa da necessidade', 'area'],
    ['autoridade', 'Autoridade competente (nome)', 'text'], ['cargoAut', 'Cargo da autoridade', 'text'], ['tecnico', 'Responsável técnico', 'text'], ['cargo', 'Cargo / CREA', 'text'], ['gestor', 'Gestor do contrato', 'text'], ['fiscal', 'Fiscal do contrato', 'text'],
    ['fonte', 'Fonte dos recursos', 'sel', [['', 'escolher…'], ['proprio', 'Próprios do Município'], ['estadual', 'Estaduais'], ['federal', 'Federais (União)']]],
    ['dotacao', 'Dotação orçamentária', 'text'], ['pca', 'Item do Plano de Contratações', 'text'],
    ['prazo', 'Prazo de execução (meses) *', 'number'], ['vigencia', 'Vigência do contrato (meses)', 'number'], ['database', 'Data-base (mês/ano)', 'text'], ['indice', 'Índice de reajuste', 'text'], ['garantia', 'Garantia de execução (%)', 'number'], ['pagamento', 'Prazo de pagamento (dias)', 'number']
  ];
  var ARQ = null;
  function padrao() {
    var o = lsGet(KEY, {}), c = window.TCORC ? TCORC.cfg() : {}, l = sv('logradouro'), t = sv('trecho');
    var chave = norm(l + '|' + t), porObra = (o.obras || {})[chave] || {};
    var d = Object.assign({ uf: 'RJ' }, o.geral || {}, porObra, { sol: porObra.sol || 'rec', banco: c.banco || 'sinapi', regime: c.regime || 'O', bdi: c.bdi != null ? c.bdi : 25 });
    if (!d.objeto) d.objeto = 'contratação de empresa de engenharia para a execução da pavimentação asfáltica de ' + (l || '[[logradouro]]') + (t ? ', ' + t : '') + (d.municipio && norm(t).indexOf(norm(d.municipio)) < 0 ? ', ' + d.municipio + '/' + d.uf : '');
    if (!d.tecnico) d.tecnico = sv('responsavel');
    return d;
  }
  function guardar(cf) {
    var o = lsGet(KEY, {}), chave = norm(sv('logradouro') + '|' + sv('trecho'));
    var geral = {}; ['municipio', 'uf', 'secretaria', 'autoridade', 'cargoAut', 'tecnico', 'cargo'].forEach(function (k) { geral[k] = cf[k]; });
    o.geral = geral; o.obras = o.obras || {}; o.obras[chave] = cf; lsSet(KEY, o);
  }
  function lerTela() {
    var cf = {}; doc_.querySelectorAll('#dl-ov [data-dl]').forEach(function (e) { cf[e.dataset.dl] = e.value.trim(); });
    return cf;
  }
  function baixar(blob, nome) { var a = doc_.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; doc_.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }
  function msg(t, ruim) { var m = $('dl-msg'); if (!m) return; m.innerHTML = t; m.className = 'dl-msg' + (ruim ? ' ruim' : ''); m.style.display = t ? '' : 'none'; }
  var CSS = '#dl-ov{position:fixed;inset:0;background:rgba(10,15,30,.6);z-index:9500;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:14px}' +
    '#dl-cx{background:#fff;color:#1c2434;border-radius:10px;max-width:860px;width:100%;padding:16px;font-size:13px}#dl-cx h3{margin:0 0 6px;font-size:16px}#dl-cx h4{margin:14px 0 6px;font-size:13px}' +
    '.dl-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px}.dl-g label{display:flex;flex-direction:column;gap:2px;font-size:11.5px;font-weight:600}.dl-g label.larga{grid-column:1/-1}' +
    '#dl-cx input,#dl-cx select,#dl-cx textarea{font:inherit;padding:5px 7px;border:1px solid #aab3c5;border-radius:5px;background:#fff;color:#1c2434;width:100%;box-sizing:border-box}' +
    '#dl-cx button{font:inherit;font-weight:700;padding:7px 12px;border-radius:6px;border:1px solid #17365d;background:#eef2f8;color:#17365d;cursor:pointer;margin:3px 4px 3px 0}#dl-cx button.p{background:#17365d;color:#fff}' +
    '.dl-msg{padding:8px 10px;border-radius:6px;background:#eaf4ff;border:1px solid #2563eb;margin-top:10px}.dl-msg.ruim{background:#fff4e0;border-color:#d97706}';
  function abrir() {
    var pj = projeto(); if (pj.erro) { alert(pj.erro); return; }
    if (!window.TCORC) { alert('Módulo de orçamento não carregado.'); return; }
    fechar(); ARQ = null;
    if (!$('dl-css')) { var st = doc_.createElement('style'); st.id = 'dl-css'; st.textContent = CSS; doc_.head.appendChild(st); }
    var d = padrao();
    var campo = function (c) {
      var k = c[0], v = d[k] != null ? d[k] : '';
      var el = c[2] === 'area' ? '<textarea rows="2" data-dl="' + k + '">' + esc(v) + '</textarea>' : c[2] === 'sel' ? sel(k, c[3], v) : '<input type="' + c[2] + '" data-dl="' + k + '" value="' + esc(v) + '">';
      return '<label class="' + (c[2] === 'area' ? 'larga' : '') + '">' + c[1] + el + '</label>';
    };
    var sel = function (k, ops, v) { return '<select data-dl="' + k + '">' + ops.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
    var ov = doc_.createElement('div'); ov.id = 'dl-ov';
    ov.innerHTML = '<div id="dl-cx" role="dialog" aria-label="Documentos da licitação"><h3>📑 Documentos da licitação (Lei 14.133/2021)</h3>' +
      '<div>Gera DFD, ETP, matriz de riscos, termo de referência, memorial, planilha com cronograma, <b>edital</b>, <b>minuta de contrato</b> e uma conferência interna. O que ficar em branco sai em <mark>amarelo</mark>.</div>' +
      '<h4>1. Orçamento</h4><div class="dl-g"><label>Estrutura/materiais' + sel('sol', [['eco', 'Econômica'], ['rec', 'Recomendada'], ['dur', 'Maior durabilidade']], d.sol) + '</label><label>Banco de preços' + sel('banco', [['sinapi', 'SINAPI RJ'], ['sco', 'SCO-Rio'], ['emop', 'EMOP (importada neste aparelho)']], d.banco) + '</label><label>Regime' + sel('regime', [['O', 'Não desonerado'], ['D', 'Desonerado']], d.regime) + '</label><label>BDI (%)<input type="number" step="0.01" data-dl="bdi" value="' + esc(d.bdi) + '"></label></div>' +
      '<p style="margin:8px 0 4px"><b>Tem a planilha revisada (.xlsx)?</b> Escolha-a aqui e os valores dos documentos saem dela (recomendado). Sem ela, sai o orçamento preliminar do programa.</p><input type="file" id="dl-xlsx" accept=".xlsx,.xlsm"><div id="dl-abas"></div>' +
      '<h4>2. Dados do processo</h4><div class="dl-g">' + CAMPOS.map(campo).join('') + '</div>' +
      '<div style="margin-top:12px"><button type="button" class="p" id="dl-gerar">Gerar documentos</button><button type="button" id="dl-fechar">Fechar</button></div><div id="dl-msg" class="dl-msg" style="display:none"></div><div id="dl-saida"></div></div>';
    doc_.body.appendChild(ov);
    $('dl-fechar').onclick = fechar;
    $('dl-xlsx').onchange = async function (ev) {
      ARQ = null; $('dl-abas').innerHTML = '';
      var f = ev.target.files[0]; if (!f) return;
      try {
        await carregarXlsx();
        var wbA = XLSX.read(await f.arrayBuffer(), { type: 'array' });
        var ops = lerPlanilhas(wbA), crs = lerCronogramas(wbA);
        ops.forEach(function (o) { o.cronogramas = crs; });
        if (!ops.length) { msg('Não achei nesta planilha uma aba com as colunas ITEM, DESCRIÇÃO, QUANT. e TOTAL.', true); return; }
        $('dl-abas').innerHTML = '<label style="display:block;margin-top:6px;font-weight:600">Qual aba e coluna de total usar?<select id="dl-aba">' + ops.map(function (o, i) { return '<option value="' + i + '">' + esc(o.rot) + ' — ' + R$(o.soma) + '</option>'; }).join('') + '</select></label><div style="font-size:11.5px">Confira o valor acima e o BDI (preenchido pela planilha quando ela informa).</div>';
        ARQ = { nome: f.name, ops: ops }; msg('');
        var poeBdi = function () { var o = ops[+$('dl-aba').value || 0]; doc_.querySelector('#dl-ov [data-dl=bdi]').value = o.bdi == null ? '' : o.bdi; };
        $('dl-aba').onchange = poeBdi; poeBdi();
      } catch (e) { msg('Não consegui ler a planilha: ' + esc(e.message), true); }
    };
    $('dl-gerar').onclick = async function () {
      var bt = this; bt.disabled = true; msg('Gerando…'); $('dl-saida').innerHTML = '';
      try {
        var cf = lerTela();
        /* com planilha revisada, o BDI dela não altera a configuração do orçamento do programa */
        if (!ARQ) { TCORC.cfgSet('regime', cf.regime); TCORC.cfgSet('bdi', +cf.bdi || 0); TCORC.cfgSet('banco', cf.banco); }
        guardar(cf);
        var r = await gerar(cf, ARQ ? { nome: ARQ.nome, op: ARQ.ops[+($('dl-aba') || {}).value || 0] } : null);
        if (r.erro) msg(esc(r.erro), true);
        else {
          msg('Pronto. Valor nos documentos: <b>' + R$(r.total) + '</b>.' + (r.pend.length ? '<br><b>Atenção, ' + r.pend.length + ' ponto(s) para conferir:</b> ' + r.pend.map(function (p) { return esc(p[0]); }).join('; ') + '. Veja o arquivo 00_Conferencia_interna.' : ''), r.pend.length);
          var s = $('dl-saida');
          var novo = function (t, cls, fn) { var b = doc_.createElement('button'); b.type = 'button'; b.textContent = t; if (cls) b.className = cls; b.onclick = fn; s.appendChild(b); };
          novo('⬇ Baixar tudo (.zip)', 'p', function () { baixar(r.zip, r.nomeZip); });
          r.arqs.forEach(function (a) { novo(a.rot, '', function () { baixar(a.blob, a.nome); }); });
        }
      } catch (e) { console.error(e); msg('Erro ao gerar: ' + esc(e.message), true); }
      bt.disabled = false;
    };
  }
  function fechar() { var o = $('dl-ov'); if (o) o.remove(); }

  function botoes() {
    var add = function (ref, id, cls) {
      if (!ref || $(id)) return;
      var b = doc_.createElement('button'); b.type = 'button'; b.id = id; b.className = cls; b.textContent = '📑 Documentos da licitação'; b.onclick = abrir;
      b.title = 'DFD, ETP, matriz de riscos, TR, memorial, planilha, edital e minuta de contrato (Lei 14.133/2021)';
      ref.parentNode.insertBefore(b, ref.nextSibling);
    };
    add($('btn-importar-tudo'), 'btn-doclic', 'tb-btn tb-btn-save');
    var orc = $('tco-res-orc'); if (orc) add(orc, 'btn-doclic-orc', 'tb-btn');
  }
  botoes(); setTimeout(botoes, 1800);
  window.DocLic = { abrir: abrir, gerar: gerar, extenso: extenso, lerPlanilhas: lerPlanilhas, lerCronogramas: lerCronogramas, montarOrc: montarOrc, projeto: projeto, versao: 1 };
})();
