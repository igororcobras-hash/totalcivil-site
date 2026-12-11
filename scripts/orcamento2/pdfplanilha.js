/* ===== PATCH ORC2-PDF-01 — Planilha em PDF → Excel, orçamento ou desconto =====
   Lê a planilha orçamentária de um PDF (edital, proposta, medição) com o pdf.js que o programa já carrega:
   cada texto tem posição (x, y); as linhas são agrupadas pela altura e as colunas pelos "corredores" vazios
   comuns às linhas da tabela. Números no padrão brasileiro viram número. Cabeçalho e rodapé repetidos em
   todas as páginas saem; descrição quebrada em várias linhas é juntada na linha do item.
   Saídas: (1) baixar Excel; (2) levar para a planilha do orçamento (importador "Planilha por colunas",
   que agora aceita PDF direto); (3) aplicar desconto linear no próprio PDF e baixar o Excel da proposta
   (unitário = TRUNC(unitário × (1 − desconto); 2), total = TRUNC(qtd × unitário; 2), com fórmulas).
   PDF escaneado (imagem) não tem texto: o programa avisa.
   Globais: window.orc2PdfPlanilha(), window.__orc2Pdf.pdfParaMatriz(arrayBuffer).
*/
(function(){
  'use strict';
  function $(id){ return document.getElementById(id); }
  function esc(t){ return String(t === undefined || t === null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function sem(t){ return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  function pdfjs(){
    if(!window.pdfjsLib) throw new Error('A biblioteca de leitura de PDF (pdf.js) não carregou. Verifique a internet e recarregue a página.');
    if(!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
    return pdfjsLib;
  }
  // "1.234,56" / "1234,5" / "12,3456" / "R$ 10,00" / "25,99%" → número; senão null
  function numBr(s){
    var t = String(s).replace(/R\$\s*/i, '').replace(/\s/g, '').trim();
    if(!/^-?(\d{1,3}(\.\d{3})+|\d+)(,\d+)?%?$/.test(t)) return null;
    var pct = /%$/.test(t); t = t.replace('%', '').replace(/\./g, '').replace(',', '.');
    var n = Number(t); return isFinite(n) ? (pct ? n / 100 : n) : null;
  }

  /* ---------- PDF → linhas de células ---------- */
  async function lerItens(buf, progresso){
    var lib = pdfjs(), pdf = await lib.getDocument({data: buf}).promise, pags = [];
    for(var p = 1; p <= pdf.numPages; p++){
      if(progresso) progresso(p, pdf.numPages);
      var page = await pdf.getPage(p), tc = await page.getTextContent(), vp = page.getViewport({scale: 1});
      var its = [];
      tc.items.forEach(function(it){
        var s = String(it.str || ''); if(!s.trim()) return;
        var tr = it.transform, x = tr[4], y = vp.height - tr[5], h = Math.abs(tr[3]) || Math.abs(tr[0]) || 8;
        var w = it.width || s.length * h * 0.5;
        its.push({s: s, x: x, y: y, w: w, h: h});
      });
      pags.push({n: p, w: vp.width, H: vp.height, its: its});
    }
    return pags;
  }
  function linhasDaPagina(pg){
    var its = pg.its.slice().sort(function(a, b){ return a.y - b.y || a.x - b.x; }), L = [];
    its.forEach(function(it){
      var l = L.length ? L[L.length - 1] : null;
      if(l && Math.abs(l.y - it.y) <= Math.max(2.2, Math.min(l.h, it.h) * 0.45)) { l.its.push(it); l.h = Math.max(l.h, it.h); }
      else L.push({y: it.y, h: it.h, its: [it], pag: pg.n, borda: it.y < pg.H * 0.2 || it.y > pg.H * 0.86});
    });
    // junta pedaços de texto próximos numa célula (espaço pequeno = mesma célula)
    L.forEach(function(l){
      l.its.sort(function(a, b){ return a.x - b.x; });
      var cel = [];
      l.its.forEach(function(it){
        var c = cel.length ? cel[cel.length - 1] : null, gap = c ? it.x - (c.x + c.w) : 99;
        var ehNum = function(t){ return /^(R\$\s*)?-?[\d.]+(,\d+)?%?$/.test(String(t).trim()); };
        if(c && gap < Math.max(1.2, it.h * 0.3) && !(ehNum(c.s) && ehNum(it.s))){ c.s += (gap > it.h * 0.12 && !/\s$/.test(c.s) && !/^\s/.test(it.s) ? ' ' : '') + it.s; c.w = it.x + it.w - c.x; }
        else cel.push({s: it.s, x: it.x, w: it.w, h: it.h});
      });
      cel.forEach(function(c){ c.s = c.s.replace(/\s+/g, ' ').trim(); });
      l.cel = cel.filter(function(c){ return c.s; });
    });
    return L.filter(function(l){ return l.cel.length; });
  }
  // colunas = corredores vazios comuns às linhas com 3+ células (linhas da tabela)
  function colunas(L, largura){
    // linhas de item (as com mais células); títulos de etapa atravessam colunas e não entram na conta
    var ns = L.map(function(l){ return l.cel.length; }).filter(function(n){ return n >= 3; }).sort(function(a, b){ return a - b; });
    var p75 = ns.length ? ns[Math.floor(ns.length * 0.75)] : 3, minC = Math.max(3, Math.ceil(p75 * 0.7));
    var tab = L.filter(function(l){ return l.cel.length >= minC; });
    if(tab.length < 2) tab = L.filter(function(l){ return l.cel.length >= 3; });
    if(tab.length < 2) tab = L;
    var W = Math.ceil(largura || 900), cob = new Array(W + 2).fill(0);
    tab.forEach(function(l){ l.cel.forEach(function(c){ for(var x = Math.max(0, Math.floor(c.x)); x <= Math.min(W, Math.ceil(c.x + c.w)); x++) cob[x]++; }); });
    var lim = Math.max(1, Math.floor(tab.length * 0.06)), cortes = [], dentro = false, ini = 0;
    for(var x = 0; x <= W; x++){
      var vazio = cob[x] <= lim;
      if(vazio && !dentro){ dentro = true; ini = x; }
      if((!vazio || x === W) && dentro){ dentro = false; if(x - ini >= 1 && ini > 0) cortes.push((ini + x) / 2); }
    }
    return cortes;
  }
  function celulaColuna(c, cortes){
    // número alinha pela direita; texto pela esquerda (título que atravessa colunas fica na coluna onde começa)
    var ref = numBr(c.s) !== null ? c.x + c.w - 0.5 : c.x + 0.5, k = 0;
    while(k < cortes.length && ref > cortes[k]) k++;
    return k;
  }

  async function pdfParaMatriz(buf, progresso){
    var pags = await lerItens(buf, progresso);
    var total = pags.reduce(function(s, p){ return s + p.its.length; }, 0);
    if(!total) throw new Error('Este PDF não tem texto (é imagem escaneada). Use um PDF gerado pelo programa de orçamento do órgão, ou passe por OCR antes.');
    var L = [];
    pags.forEach(function(p){ L = L.concat(linhasDaPagina(p)); });
    // cabeçalho/rodapé repetido: mesma linha de texto em 50%+ das páginas → fica só a 1ª vez
    var nPag = pags.length, freq = {};
    L.forEach(function(l){ var k = sem(l.cel.map(function(c){ return c.s; }).join('|')).replace(/\d+/g, '#'); l.k = k; (freq[k] = freq[k] || {})[l.pag] = 1; });
    var visto = {};
    L = L.filter(function(l){
      var n = Object.keys(freq[l.k]).length;
      if(nPag >= 2 && l.borda && n >= Math.max(2, Math.ceil(nPag * 0.5))){ if(visto[l.k]) return false; visto[l.k] = 1; if(/pagina|página|folha|^#$|^# de #$/.test(l.k)) return false; }
      return true;
    });
    var largura = Math.max.apply(null, pags.map(function(p){ return p.w; }));
    var cortes = colunas(L, largura), nc = cortes.length + 1;
    var M = L.map(function(l){
      var r = new Array(nc).fill('');
      l.cel.forEach(function(c){ var k = celulaColuna(c, cortes); r[k] = r[k] ? r[k] + ' ' + c.s : c.s; });
      return r;
    });
    // coluna da descrição = a de texto mais longo; linha só com texto nessa coluna = continuação da anterior
    var comp = new Array(nc).fill(0);
    M.forEach(function(r){ r.forEach(function(v, k){ if(numBr(v) === null) comp[k] += String(v).length; }); });
    var cd = comp.indexOf(Math.max.apply(null, comp)), out = [];
    var nNum = function(r){ return r.filter(function(v){ return numBr(v) !== null; }).length; };
    var cont = M.map(function(r, i){
      var cheias = r.filter(function(v){ return String(v).trim(); }).length;
      return cheias === 1 && r[cd] && numBr(r[cd]) === null && !/^(total|subtotal|bdi|valor|pre[cç]o|item)/i.test(r[cd]) && /[a-z]/i.test(r[cd]);
    });
    // linhas de continuação da descrição: cada trecho entre dois itens é dividido no maior espaço entre as linhas
    // (serve para descrição alinhada em cima e para descrição centralizada na célula)
    var item = M.map(function(r){ return nNum(r) >= 3; });
    var idxItem = item.map(function(v, i){ return v ? i : -1; }).filter(function(i){ return i >= 0; });
    var alvo = M.map(function(){ return -1; });
    var i = 0;
    while(i < M.length){
      if(!cont[i]){ i++; continue; }
      var a = i; while(i < M.length && cont[i] && L[i].pag === L[a].pag) i++;
      var bloco = []; for(var t = a; t < i; t++) bloco.push(t);
      var A = a - 1 >= 0 && item[a - 1] && L[a - 1].pag === L[a].pag ? a - 1 : -1;
      var B = i < M.length && item[i] && L[i].pag === L[a].pag ? i : -1;
      if(A >= 0 && B >= 0){
        // divide no maior espaço da sequência [item de cima, linhas…, item de baixo]
        var ys = [L[A].y].concat(bloco.map(function(t){ return L[t].y; }), [L[B].y]), cut = bloco.length, maior = -1;
        for(var q = 1; q < ys.length; q++){ var g = ys[q] - ys[q - 1]; if(g > maior + 0.5){ maior = g; cut = q - 1; } }
        bloco.forEach(function(t, q){ alvo[t] = q < cut ? A : B; });
      } else if(A >= 0) bloco.forEach(function(t){ alvo[t] = A; });
      else if(B >= 0) bloco.forEach(function(t){ alvo[t] = B; });
    }
    var antes = {}, depois = {};
    alvo.forEach(function(j, i){ if(j < 0) return; (i < j ? antes : depois)[j] = ((i < j ? antes : depois)[j] || []).concat([M[i][cd]]); });
    M.forEach(function(r, i){
      if(alvo[i] >= 0) return;
      if(antes[i] || depois[i]) r[cd] = [].concat(antes[i] || [], [r[cd]], depois[i] || []).filter(function(t){ return String(t).trim(); }).join(' ');
      out.push(r);
    });
    // código no começo da descrição (ex.: "08.020.0008-0 EMOP PAVIMENTACAO…") vira coluna própria
    var reCod = /^((?:[A-Z]{2,5}[-\s]?)?\d[\d.\-\/]{4,}\d(?:-\d)?)\s+(?:(EMOP|SINAPI|SCO|SICRO|ORSE|SEINFRA|SETOP|CPOS|PROPRIA|PRÓPRIA|COMPOSI[CÇ][AÃ]O\s+PR[OÓ]PRIA|COTA[CÇ][AÃ]O)\s+)?(.+)$/i;
    var comCod = out.filter(function(r){ return typeof r[cd] === 'string' && reCod.test(r[cd]); }).length;
    if(comCod >= 3 && comCod >= out.filter(function(r){ return nNum(r) >= 2; }).length * 0.5){
      out = out.map(function(r){
        var m = typeof r[cd] === 'string' ? reCod.exec(r[cd]) : null, n = r.slice();
        if(m) n.splice(cd, 1, m[1], m[2] || '', m[3]); else n.splice(cd, 1, '', '', r[cd]);
        return n;
      });
    }
    // números brasileiros → número (exceto códigos com pontos como 08.020.0008-0, que não casam)
    out = out.map(function(r){ return r.map(function(v){ var n = numBr(v); return n === null ? v : n; }); });
    // tira colunas totalmente vazias
    var usa = new Array(nc).fill(false);
    out.forEach(function(r){ r.forEach(function(v, k){ if(v !== '' && v !== null) usa[k] = true; }); });
    out = out.map(function(r){ return r.filter(function(v, k){ return usa[k]; }); });
    return {matriz: out, paginas: nPag};
  }

  /* ---------- leitura no importador do orçamento (aceita PDF direto) ---------- */
  function matrizParaXlsxFile(M, nome){
    var ws = XLSX.utils.aoa_to_sheet(M), wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Planilha do PDF');
    var out = XLSX.write(wb, {bookType: 'xlsx', type: 'array'});
    return new File([out], String(nome || 'planilha').replace(/\.pdf$/i, '') + '.xlsx', {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  }
  function instalarImportador(){
    var orig = window.processarArquivoImportLista;
    if(typeof orig !== 'function' || orig.__pdf) return false;
    var novo = async function(file){
      if(file && /\.pdf$/i.test(file.name || '')){
        var st = $('importListaStatus'); if(st) st.textContent = 'Lendo a planilha do PDF…';
        try{
          var r = await pdfParaMatriz(await file.arrayBuffer(), function(p, n){ if(st) st.textContent = 'Lendo a planilha do PDF… página ' + p + ' de ' + n; });
          return orig(matrizParaXlsxFile(r.matriz, file.name));
        }catch(e){ if(st) st.textContent = '⚠️ ' + (e.message || e); return; }
      }
      return orig(file);
    };
    novo.__pdf = true; window.processarArquivoImportLista = novo;
    var inp = $('fileImportListaModal'); if(inp && inp.accept.indexOf('.pdf') < 0) inp.accept += ',.pdf';
    return true;
  }
  var tent = 0; (function liga(){ if(!instalarImportador() && tent++ < 40) setTimeout(liga, 500); })();
  document.addEventListener('click', function(){ var inp = $('fileImportListaModal'); if(inp && inp.accept.indexOf('.pdf') < 0) inp.accept += ',.pdf'; }, true);

  /* ---------- janela PDF → Excel / orçamento / desconto ---------- */
  var EST = {M: null, nome: '', hdr: 0};
  function css(){
    if($('pdfPlCss')) return;
    var st = document.createElement('style'); st.id = 'pdfPlCss';
    st.textContent = '#modalPdfPl{position:fixed;inset:0;background:rgba(15,23,42,.6);display:none;align-items:flex-start;justify-content:center;z-index:99990;overflow:auto;padding:16px 6px}'
      + '#modalPdfPl .box{background:#fff;color:#0f172a;border-radius:10px;width:min(1180px,98vw);font-size:12px;box-shadow:0 20px 60px rgba(0,0,0,.4)}'
      + '#modalPdfPl .hd{background:#1f3864;color:#fff;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;border-radius:10px 10px 0 0}'
      + '#modalPdfPl .bd{padding:10px 14px}#modalPdfPl .bt{cursor:pointer;border:0;border-radius:6px;padding:7px 12px;font-weight:700;font-size:12px}'
      + '#modalPdfPl .az{background:#ea580c;color:#fff}#modalPdfPl .cz{background:#e2e8f0;color:#0f172a}#modalPdfPl .vd{background:#15803d;color:#fff}#modalPdfPl .ve{background:#0f766e;color:#fff}'
      + '#modalPdfPl .prev{max-height:46vh;overflow:auto;border:1px solid #cbd5e1;margin-top:8px}#modalPdfPl table{border-collapse:collapse;font-size:11px}'
      + '#modalPdfPl td,#modalPdfPl th{border:1px solid #e2e8f0;padding:2px 4px;vertical-align:top}#modalPdfPl th{background:#f1f5f9;position:sticky;top:0}'
      + '#modalPdfPl tr.hdr td{background:#dbeafe;font-weight:700}#modalPdfPl .st{margin-top:8px;padding:6px 8px;border-radius:6px;background:#f1f5f9}'
      + '#modalPdfPl select,#modalPdfPl input[type=text]{padding:5px;border:1px solid #94a3b8;border-radius:6px;font-size:12px}'
      + '#modalPdfPl .g{display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-top:8px}#modalPdfPl .g label{font-weight:700;display:block}'
      + '#modalPdfPl td[contenteditable]{outline:none}#modalPdfPl td[contenteditable]:focus{background:#fef9c3}';
    document.head.appendChild(st);
  }
  function montar(){
    css(); var m = $('modalPdfPl'); if(m) return m;
    m = document.createElement('div'); m.id = 'modalPdfPl';
    m.onclick = function(e){ if(e.target === m) m.style.display = 'none'; };
    m.innerHTML = '<div class="box"><div class="hd"><div><b>📄 Planilha em PDF → Excel, orçamento ou desconto</b><div style="font-size:10px;opacity:.85">Lê a tabela do PDF (edital, proposta, medição). PDF escaneado precisa de OCR antes.</div></div><button class="bt cz" type="button" id="pdfPlX">✕</button></div><div class="bd">'
      + '<label class="bt az" style="display:inline-block">📂 Escolher o PDF<input type="file" id="pdfPlArq" accept=".pdf" style="display:none"></label>'
      + '<div class="st" id="pdfPlSt">Escolha o PDF da planilha orçamentária.</div>'
      + '<div id="pdfPlAreas" style="display:none">'
      + '<div class="g"><div><label>Linha dos títulos das colunas</label><select id="pdfPlHdr"></select></div>'
      + '<button class="bt vd" type="button" id="pdfPlXlsx">⬇ Baixar Excel</button>'
      + '<button class="bt ve" type="button" id="pdfPlOrc">➡ Levar para a planilha do orçamento (editar e dar desconto no programa)</button></div>'
      + '<div style="font-size:10.5px;color:#475569;margin-top:4px">Confira a prévia: dá para corrigir qualquer célula clicando nela antes de baixar ou levar.</div>'
      + '<div class="prev" id="pdfPlPrev"></div>'
      + '<fieldset style="margin-top:10px;border:1px solid #f59e0b;border-radius:8px"><legend style="font-weight:800">🏷️ Desconto linear direto no PDF (proposta em Excel)</legend>'
      + '<div class="g"><div><label>Coluna da quantidade</label><select id="pdfPlCq"></select></div><div><label>Coluna do preço unitário</label><select id="pdfPlCu"></select></div>'
      + '<div><label>Desconto (%)</label><input type="text" id="pdfPlPerc" placeholder="ex.: 26,08" size="8"></div><div><label>ou valor total desejado (R$)</label><input type="text" id="pdfPlVal" placeholder="ex.: 77.500,00" size="12"></div>'
      + '<button class="bt az" type="button" id="pdfPlDesc">⬇ Excel da proposta com desconto</button></div>'
      + '<div style="font-size:10.5px;color:#475569;margin-top:4px">Unitário = TRUNC(unitário do PDF × (1 − desconto); 2) e total = TRUNC(quantidade × unitário; 2), com as fórmulas na planilha. Pelo valor desejado, o percentual (4 casas) é o menor que deixa o total igual ou abaixo do valor.</div>'
      + '<div id="pdfPlDescSt"></div></fieldset></div></div></div>';
    document.body.appendChild(m);
    $('pdfPlX').onclick = function(){ m.style.display = 'none'; };
    $('pdfPlArq').onchange = function(e){ var f = e.target.files && e.target.files[0]; if(f) ler(f); e.target.value = ''; };
    $('pdfPlHdr').onchange = function(){ EST.hdr = +this.value; prev(); colSel(); };
    $('pdfPlXlsx').onclick = baixar;
    $('pdfPlOrc').onclick = levar;
    $('pdfPlDesc').onclick = desconto;
    return m;
  }
  function st(t, erro){ var s = $('pdfPlSt'); s.innerHTML = t; s.style.background = erro ? '#fee2e2' : '#f1f5f9'; }
  async function ler(f){
    EST.nome = f.name; $('pdfPlAreas').style.display = 'none';
    try{
      var r = await pdfParaMatriz(await f.arrayBuffer(), function(p, n){ st('Lendo… página ' + p + ' de ' + n); });
      EST.M = r.matriz; EST.hdr = acharHdr(EST.M);
      var nc = Math.max.apply(null, EST.M.map(function(x){ return x.length; }));
      st('✔ ' + esc(f.name) + ': ' + r.paginas + ' página(s), ' + EST.M.length + ' linhas, ' + nc + ' colunas.');
      $('pdfPlHdr').innerHTML = EST.M.slice(0, 40).map(function(x, i){ return '<option value="' + i + '"' + (i === EST.hdr ? ' selected' : '') + '>Linha ' + (i + 1) + ': ' + esc(x.filter(function(v){ return v !== ''; }).join(' | ').slice(0, 70)) + '</option>'; }).join('');
      $('pdfPlAreas').style.display = ''; prev(); colSel();
    }catch(e){ st('⚠️ ' + esc(e.message || e), 1); }
  }
  function acharHdr(M){
    var melhor = 0, pts = -1;
    M.slice(0, 40).forEach(function(r, i){
      var t = sem(r.join(' ')), p = 0;
      ['item', 'codigo', 'descri', 'unid', 'quant', 'qtd', 'preco', 'unit', 'total', 'valor'].forEach(function(k){ if(t.indexOf(k) >= 0) p++; });
      if(p > pts){ pts = p; melhor = i; }
    });
    return melhor;
  }
  function prev(){
    var M = EST.M, nc = Math.max.apply(null, M.map(function(x){ return x.length; })), lim = Math.min(M.length, 300);
    var h = '<table><tr><th>#</th>' + Array.apply(null, Array(nc)).map(function(_, k){ return '<th>' + String.fromCharCode(65 + (k % 26)) + (k >= 26 ? Math.floor(k / 26) : '') + '</th>'; }).join('') + '</tr>';
    for(var i = 0; i < lim; i++){
      h += '<tr' + (i === EST.hdr ? ' class="hdr"' : '') + '><th>' + (i + 1) + '</th>';
      for(var k = 0; k < nc; k++){ var v = M[i][k]; h += '<td contenteditable="true" data-i="' + i + '" data-k="' + k + '"' + (typeof v === 'number' ? ' style="text-align:right"' : '') + '>' + esc(typeof v === 'number' ? v.toLocaleString('pt-BR', {maximumFractionDigits: 6}) : (v === undefined ? '' : v)) + '</td>'; }
      h += '</tr>';
    }
    h += '</table>' + (M.length > lim ? '<div style="padding:4px">… mais ' + (M.length - lim) + ' linhas (vão inteiras no Excel).</div>' : '');
    $('pdfPlPrev').innerHTML = h;
    Array.prototype.forEach.call($('pdfPlPrev').querySelectorAll('td[contenteditable]'), function(td){
      td.onblur = function(){ var i = +td.dataset.i, k = +td.dataset.k, t = td.textContent.trim(), n = numBr(t); while(EST.M[i].length <= k) EST.M[i].push(''); EST.M[i][k] = n === null ? t : n; };
    });
  }
  function colSel(){
    var nc = Math.max.apply(null, EST.M.map(function(x){ return x.length; })), r = EST.M[EST.hdr] || [];
    // título de cada coluna = textos das linhas em volta do cabeçalho (títulos em 2 ou 3 linhas: "PREÇO UNIT." / "COM BDI R$")
    var tit = [];
    for(var k = 0; k < nc; k++){
      var t = [];
      for(var i = Math.max(0, EST.hdr - 2); i <= Math.min(EST.M.length - 1, EST.hdr + 2); i++){ var v = (EST.M[i] || [])[k]; if(typeof v === 'string' && v.trim() && v.length < 40) t.push(v); }
      tit.push(t.join(' '));
    }
    var achar = function(testes){ for(var q = 0; q < testes.length; q++){ for(var k = 0; k < nc; k++){ if(testes[q](sem(tit[k]))) return k; } } return -1; };
    var cq = achar([function(t){ return /\bquant|\bqtd|\bqtde/.test(t); }]);
    var cu = achar([function(t){ return /unit/.test(t) && /com bdi|c\/ ?bdi/.test(t); }, function(t){ return /unit/.test(t) && !/sem bdi|s\/ ?bdi|total/.test(t); }, function(t){ return /unit/.test(t) && !/total/.test(t); }]);
    // melhor ainda: pelos números — quantidade × unitário = total na maioria das linhas
    var pelaConta = acharPelaConta(nc);
    if(pelaConta){ cq = pelaConta.q; cu = pelaConta.u; }
    var opts = function(sel){ return Array.apply(null, Array(nc)).map(function(_, k){ return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + String.fromCharCode(65 + (k % 26)) + ' – ' + esc(String(tit[k] || r[k] || '').slice(0, 34)) + '</option>'; }).join(''); };
    $('pdfPlCq').innerHTML = opts(cq); $('pdfPlCu').innerHTML = opts(cu);
  }
  function acharPelaConta(nc){
    var L = EST.M.slice(EST.hdr + 1), cand = [];
    for(var k = 0; k < nc; k++){ var n = L.filter(function(r){ return typeof r[k] === 'number'; }).length; if(n >= Math.max(2, L.length * 0.15)) cand.push(k); }
    var melhor = null;
    cand.forEach(function(q){ cand.forEach(function(u){ if(u === q) return; cand.forEach(function(t){ if(t === q || t === u) return;
      var ok = 0; L.forEach(function(r){ var Q = r[q], U = r[u], T = r[t]; if(typeof Q === 'number' && typeof U === 'number' && typeof T === 'number' && T > 0 && Math.abs(Q * U - T) <= 0.011 * Math.max(1, Q) + 0.0001 * T) ok++; });
      if(ok >= 2 && (!melhor || ok > melhor.ok || (ok === melhor.ok && t > melhor.t))) melhor = {q: q, u: u, t: t, ok: ok};
    }); }); });
    return melhor;
  }
  function nomeBase(){ return String(EST.nome || 'planilha').replace(/\.pdf$/i, '').replace(/[^\w\- ]+/g, '_'); }
  function baixar(){
    if(typeof XLSX === 'undefined'){ alert('A biblioteca do Excel ainda não carregou.'); return; }
    var ws = XLSX.utils.aoa_to_sheet(EST.M), wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Planilha do PDF');
    XLSX.writeFile(wb, nomeBase() + '.xlsx');
  }
  function levar(){
    if(typeof window.abrirModalImportLista !== 'function' || typeof window.processarArquivoImportLista !== 'function'){ alert('O importador de planilha ainda não carregou.'); return; }
    var M = EST.M.slice(EST.hdr);
    $('modalPdfPl').style.display = 'none';
    window.abrirModalImportLista();
    window.processarArquivoImportLista(matrizParaXlsxFile(M, EST.nome));
  }
  // desconto linear exato em centavos (inteiros)
  function cent(v){ return Math.round(Number(v) * 100); }
  function desconto(){
    var cq = +$('pdfPlCq').value, cu = +$('pdfPlCu').value, out = $('pdfPlDescSt');
    if(cq === cu || isNaN(cq) || isNaN(cu)){ out.innerHTML = '<div class="st" style="background:#fee2e2">Escolha colunas diferentes para quantidade e preço unitário.</div>'; return; }
    var linhas = [];
    EST.M.forEach(function(r, i){ if(i > EST.hdr && typeof r[cq] === 'number' && typeof r[cu] === 'number' && r[cq] > 0 && r[cu] > 0) linhas.push(i); });
    if(!linhas.length){ out.innerHTML = '<div class="st" style="background:#fee2e2">Nenhuma linha com quantidade e preço numéricos nessas colunas.</div>'; return; }
    // d em décimos de milésimo (4 casas do percentual: 2599 = 25,99%)... trabalhamos com d4 = desconto × 10000 (0,2599 → 2599)
    function unit(pu, d4){ return Math.floor(cent(pu) * (10000 - d4) / 10000); }            // centavos, truncado
    function tot(q, pu, d4){ return Number(BigInt(Math.round(q * 1e6)) * BigInt(unit(pu, d4)) / 1000000n); } // centavos, TRUNC(qtd × unit; 2)
    function total(d4){ return linhas.reduce(function(s, i){ return s + tot(EST.M[i][cq], EST.M[i][cu], d4); }, 0); }
    var E = total(0), d4;
    var p = numBr($('pdfPlPerc').value), v = numBr($('pdfPlVal').value);
    if(v !== null && v > 0){
      var V = cent(v); if(V >= E){ out.innerHTML = '<div class="st" style="background:#fee2e2">O valor desejado precisa ser menor que o total do PDF (R$ ' + (E / 100).toLocaleString('pt-BR', {minimumFractionDigits: 2}) + ').</div>'; return; }
      d4 = Math.max(0, Math.floor((1 - V / E) * 10000) - 2);
      while(d4 < 9999 && total(d4) > V) d4++;
      $('pdfPlPerc').value = (d4 / 100).toLocaleString('pt-BR', {minimumFractionDigits: 2});
    } else if(p !== null && p > 0){ d4 = Math.round((p > 1 ? p / 100 : p) * 10000); }
    else { out.innerHTML = '<div class="st" style="background:#fee2e2">Informe o desconto (%) ou o valor total desejado.</div>'; return; }
    if(typeof XLSX === 'undefined'){ alert('A biblioteca do Excel ainda não carregou.'); return; }
    // planilha: colunas do PDF + unitário proposto e total proposto, com fórmulas
    var M = EST.M, nc = Math.max.apply(null, M.map(function(x){ return x.length; })), ws = {}, ref = XLSX.utils.encode_cell;
    var col = function(k){ return XLSX.utils.encode_col(k); };
    ws[ref({r: 0, c: 0})] = {t: 's', v: 'Desconto linear'}; ws[ref({r: 0, c: 1})] = {t: 'n', v: d4 / 10000, z: '0.00%'};
    var off = 2, rowsOut = M.slice(EST.hdr);
    rowsOut.forEach(function(r, j){
      var R = j + off;
      for(var k = 0; k < nc; k++){ var x = r[k]; if(x === '' || x === undefined) continue; ws[ref({r: R, c: k})] = typeof x === 'number' ? {t: 'n', v: x} : {t: 's', v: String(x)}; }
      var i = j + EST.hdr;
      if(j === 0){ ws[ref({r: R, c: nc})] = {t: 's', v: 'Unit. proposto (R$)'}; ws[ref({r: R, c: nc + 1})] = {t: 's', v: 'Total proposto (R$)'}; return; }
      if(linhas.indexOf(i) < 0) return;
      var uc = unit(r[cu], d4), tc = tot(r[cq], r[cu], d4);
      ws[ref({r: R, c: nc})] = {t: 'n', v: uc / 100, f: 'TRUNC(' + col(cu) + (R + 1) + '*(1-$B$1),2)', z: '#,##0.00'};
      ws[ref({r: R, c: nc + 1})] = {t: 'n', v: tc / 100, f: 'TRUNC(' + col(cq) + (R + 1) + '*' + col(nc) + (R + 1) + ',2)', z: '#,##0.00'};
    });
    var ult = rowsOut.length + off, T = total(d4);
    ws[ref({r: ult, c: nc})] = {t: 's', v: 'TOTAL'};
    ws[ref({r: ult, c: nc + 1})] = {t: 'n', v: T / 100, f: 'SUM(' + col(nc + 1) + (off + 2) + ':' + col(nc + 1) + ult + ')', z: '#,##0.00'};
    ws['!ref'] = XLSX.utils.encode_range({s: {r: 0, c: 0}, e: {r: ult, c: nc + 1}});
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Proposta');
    XLSX.writeFile(wb, nomeBase() + '_proposta_desconto.xlsx');
    var r2 = function(c){ return (c / 100).toLocaleString('pt-BR', {minimumFractionDigits: 2}); };
    out.innerHTML = '<div class="st">✔ ' + linhas.length + ' itens · total do PDF (recalculado) R$ ' + r2(E) + ' · desconto ' + (d4 / 100).toLocaleString('pt-BR', {minimumFractionDigits: 2}) + '% · total da proposta <b>R$ ' + r2(T) + '</b>'
      + (T / E < 0.75 ? ' · <b style="color:#b91c1c">abaixo de 75% do estimado: comprovar exequibilidade (Lei 14.133, art. 59, §4º)</b>' : (T / E < 0.85 ? ' · <b style="color:#b45309">abaixo de 85%: conferir garantia adicional</b>' : '')) + '</div>';
  }

  window.orc2PdfPlanilha = function(){ var m = montar(); m.style.display = 'flex'; };
  window.__orc2Pdf = {pdfParaMatriz: pdfParaMatriz, numBr: numBr};
})();
/* ===== FIM PATCH ORC2-PDF-01 ===== */
