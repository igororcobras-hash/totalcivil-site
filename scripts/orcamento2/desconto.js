/* ===== PATCH DESCONTO-LINEAR-01 =====
   Desconto linear da proposta (mesmo % em todos os preços unitários) e composições
   ajustadas para exequibilidade. Regras:
   - Preço unitário proposto = TRUNC(preço unitário c/ BDI × (1 − desconto); 2); total = TRUNC(qtd × unitário; 2).
   - O mesmo código tem SEMPRE o mesmo preço (na planilha e em todas as composições).
   - Mão de obra: preço de referência mantido, coeficiente (produtividade) ajustado.
   - Materiais/equipamentos/serviços: preço reduzido; o mesmo insumo tem o mesmo preço em todas as composições.
   - Custo da composição (4 casas) × (1 + BDI), truncado em 2 casas = preço unitário da planilha, sem centavo de diferença.
*/
(function(){
  'use strict';
  // ---------- aritmética decimal exata (BigInt, escala 1e10) ----------
  var SC = 10000000000n;
  function dec(x){
    var s = String(x === undefined || x === null ? '0' : x).trim().replace(',', '.');
    if(!s || s === '-' ) s = '0';
    if(/e/i.test(s)) s = Number(s).toFixed(12);
    var neg = s[0] === '-'; if(neg) s = s.slice(1);
    var p = s.split('.'); var ip = p[0] || '0'; var fp = (p[1] || '').padEnd(10, '0');
    var extra = fp.slice(10); fp = fp.slice(0, 10);
    var v = BigInt(ip) * SC + BigInt(fp || '0');
    if(extra && Number(extra[0]) >= 5) v += 1n;
    return neg ? -v : v;
  }
  function mul(a, b){ var r = a * b; var q = r / SC, rem = r % SC; if(rem * 2n >= SC) q += 1n; else if(rem * 2n <= -SC) q -= 1n; return q; }
  function div(a, b){ var r = a * SC; var q = r / b, rem = r % b; if(rem * 2n >= b) q += 1n; return q; }
  function pow10(n){ var p = 1n; for(var i = 0; i < n; i++) p *= 10n; return p; }
  function rnd(a, n){ var u = SC / pow10(n); var q = a / u, rem = a % u; if(rem * 2n >= u) q += 1n; else if(rem * 2n <= -u) q -= 1n; return q * u; }
  function trc(a, n){ var u = SC / pow10(n); return (a / u) * u; }
  function cei(a, n){ var u = SC / pow10(n); var q = a / u; if(a % u > 0n) q += 1n; return q * u; }
  function str(a, n){ var neg = a < 0n; if(neg) a = -a; var ip = a / SC, fp = (a % SC).toString().padStart(10, '0').slice(0, n); return (neg ? '-' : '') + ip.toString() + (n ? '.' + fp : ''); }
  function num(a){ return Number(str(a, 10)); }
  function br(a, n){ var s = str(rnd(a, n), n); var p = s.split('.'); var ip = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return ip + (n ? ',' + p[1] : ''); }
  var ONE = SC;

  function ehMO(descr){
    var d = String(descr || '').toUpperCase();
    return /^MA[OÕ][- ]DE[- ]OBRA/.test(d) || /^M[AÃ]O DE OBRA/.test(d) || d.indexOf('COM ENCARGOS COMPLEMENTARES') >= 0;
  }
  function descrIns(it){ try{ return (typeof getDescrInsumo === 'function') ? getDescrInsumo(it.codigo, it.descr) : it.descr; }catch(e){ return it.descr; } }
  function unidIns(it){ try{ return (typeof getUnidInsumo === 'function') ? getUnidInsumo(it.codigo, it.unid) : it.unid; }catch(e){ return it.unid; } }
  function precoIns(it){ try{ return (typeof precoEfetivoItem === 'function') ? precoEfetivoItem(it) : Number(it.preco); }catch(e){ return Number(it.preco); } }
  function bdiDe(l){ var b = (l.bdi !== undefined && l.bdi !== null && String(l.bdi).trim() !== '') ? l.bdi : (typeof bdi !== 'undefined' ? bdi : 0); return dec(b); }

  // ---------- 1) planilha com desconto ----------
  // forma: 'linear' (padrão) ou 'mercado' (PATCH DESC-FORMAS-01: item com preço de mercado menor que o orçado usa o mercado;
  // os demais recebem o fator 1 − desc). Nenhum preço fica acima do orçado.
  function montarPlanilha(desc, forma){
    var linhas = [], porCod = {}, erros = [];
    var merc = forma === 'mercado';
    var n = 0;
    (orc || []).forEach(function(l){
      if(l.tipo === 'TITULO'){ linhas.push({titulo: l.titulo}); return; }
      if(l.tipo !== 'ITEM') return;
      n++;
      var q = dec(l.qtd), c = dec(l.custo), b = bdiDe(l);
      var pu0 = trc(mul(c, ONE + div(b, dec(100))), 2);
      var pu = trc(mul(pu0, ONE - desc), 2), origem = 'fator';
      if(merc && Number(l.mercado) > 0 && dec(l.mercado) < c){
        var puM = trc(mul(dec(l.mercado), ONE + div(b, dec(100))), 2);
        if(puM < pu0){ pu = puM; origem = 'mercado'; }
      }
      if(pu > pu0) pu = pu0;
      var chave = String(l.codigo).trim();
      if(porCod[chave]){
        if(porCod[chave].pu0 !== pu0) erros.push('O código ' + chave + ' aparece com preços diferentes no orçamento (R$ ' + br(porCod[chave].pu0, 2) + ' e R$ ' + br(pu0, 2) + '). Corrija antes: o mesmo código não pode ter valores diferentes.');
        else if(porCod[chave].pu !== pu) erros.push('O código ' + chave + ' ficaria com dois preços na proposta (R$ ' + br(porCod[chave].pu, 2) + ' e R$ ' + br(pu, 2) + '): as linhas têm preços de mercado diferentes. Use o mesmo preço de mercado nas duas.');
      } else porCod[chave] = {pu0: pu0, pu: pu, b: b, l: l, itens: [], origem: origem};
      porCod[chave].itens.push(n);
      linhas.push({n: n, codigo: chave, descr: l.descr, unid: l.unid, q: q, c: c, b: b, pu0: pu0, pu: pu, t0: trc(mul(q, pu0), 2), t: trc(mul(q, pu), 2), origem: origem, loja: l.mercado_loja || '', link: l.mercado_link || ''});
    });
    var E = 0n, T = 0n;
    linhas.forEach(function(x){ if(x.n){ E += x.t0; T += x.t; } });
    return {linhas: linhas, porCod: porCod, E: E, T: T, erros: erros, forma: merc ? 'mercado' : 'linear'};
  }

  // ---------- 2) composições ajustadas ----------
  function ajustarComposicoes(pl, desc){
    var f0 = ONE - desc;
    var cods = Object.keys(pl.porCod);
    var PRECO = {}, TRAVA = {}, res = {}, problemas = [];
    function linhasDe(cod){
      var comp = (typeof COMP_MAP !== 'undefined') ? COMP_MAP[cod] : null;
      var info = pl.porCod[cod];
      if(comp && comp.itens && comp.itens.length){
        return {fonte: 'composição da base do programa', L: comp.itens.map(function(it){
          var d = descrIns(it), mo = ehMO(d);
          var perc = dec(String(it.perc === undefined || it.perc === null ? '' : it.perc).replace('%', '').trim() || '0');
          return {c: String(it.codigo), d: d, u: unidIns(it), mo: mo, q0: dec(it.qtd), p0: dec(precoIns(it)), k: ONE + div(perc, dec(100))};
        })};
      }
      // sem composição analítica na base: uma linha com o próprio item (preço de referência/cotação)
      return {fonte: 'item sem composição analítica na base (preço de referência)', L: [{c: cod, d: info.l.descr, u: info.l.unid, mo: false, q0: ONE, p0: dec(info.l.custo), k: ONE}]};
    }
    var ordem = cods.map(function(c){ return {c: c, L: linhasDe(c)}; }).sort(function(a, b){ return a.L.L.length - b.L.L.length || (a.c < b.c ? -1 : 1); });
    ordem.forEach(function(o){
      var cod = o.c, info = pl.porCod[cod], B = div(info.b, dec(100)), P = info.pu;
      var f = info.pu0 > 0n ? div(info.pu, info.pu0) : f0;
      var rows = o.L.L.map(function(r){
        return {c: r.c, d: r.d, u: r.u, mo: r.mo, q0: r.q0, p0: r.p0, k: r.k,
          q: r.mo ? rnd(mul(r.q0, f), 4) : r.q0,
          p: r.mo ? r.p0 : (PRECO[r.c] !== undefined ? PRECO[r.c] : rnd(mul(r.p0, f), 2))};
      });
      function tot(r){ return rnd(mul(mul(r.q, r.p), r.k), 4); }
      function custo(){ return rows.reduce(function(s, r){ return s + tot(r); }, 0n); }
      function ok(){ return trc(mul(custo(), ONE + B), 2) === P; }
      var lo = div(P, ONE + B), hi = div(P + dec('0.01'), ONE + B), mid = (lo + hi) / 2n;
      var livres = [];
      rows.forEach(function(r){ if(r.mo) livres.push([r, 'q']); else if(!TRAVA[r.c]) livres.push([r, 'p']); });
      if(!livres.length){ problemas.push(cod + ': todos os insumos já têm preço fixado por outras composições e não há mão de obra para ajustar.'); }
      else {
        var ft = livres.reduce(function(s, rk){ return s + tot(rk[0]); }, 0n);
        if(ft > 0n){
          var g = ONE + div(mid - custo(), ft);
          livres.forEach(function(rk){ rk[0][rk[1]] = rnd(mul(rk[0][rk[1]], g), rk[1] === 'q' ? 4 : 2); });
        }
        function walk(r, key, step){
          for(var i = 0; i < 200000; i++){
            if(ok()) return true;
            var s = custo(), old = r[key]; r[key] = old + (s < lo ? step : -step); var s2 = custo();
            if(r[key] <= 0n || (s < lo && s2 >= hi) || (s >= hi && s2 < lo)){ r[key] = old; return false; }
          }
          return false;
        }
        if(!ok()){
          var ord = livres.slice().sort(function(a, b){ var x = tot(b[0]) - tot(a[0]); return x > 0n ? 1 : x < 0n ? -1 : 0; });
          var feito = false;
          ord.some(function(rk){ feito = walk(rk[0], rk[1], dec(rk[1] === 'q' ? '0.0001' : '0.01')); return feito; });
          if(!feito) ord.some(function(rk){ feito = walk(rk[0], rk[1], dec(rk[1] === 'q' ? '0.00001' : '0.001')) || walk(rk[0], rk[1], dec(rk[1] === 'q' ? '0.000001' : '0.0001')); return feito; });
        }
      }
      if(!ok()) problemas.push(cod + ': não foi possível fechar o preço ' + br(P, 2) + '.');
      rows.forEach(function(r){ if(r.q <= 0n || r.p <= 0n) problemas.push(cod + ': insumo ' + r.c + ' com valor zero ou negativo.'); if(!r.mo){ PRECO[r.c] = r.p; TRAVA[r.c] = 1; } });
      res[cod] = {cod: cod, info: info, fonte: o.L.fonte, B: B, P: P, rows: rows, custo: custo(), tot: tot, ok: ok()};
    });
    // conferência final: mesmo código com o mesmo preço em todas as composições
    var vistos = {};
    Object.keys(res).forEach(function(cod){ res[cod].rows.forEach(function(r){ if(r.mo) return; if(vistos[r.c] !== undefined && vistos[r.c] !== r.p) problemas.push('Insumo ' + r.c + ' com preços diferentes entre composições.'); vistos[r.c] = r.p; }); });
    return {res: res, problemas: problemas};
  }

  // ---------- empresa (cabeçalho/rodapé) ----------
  var KEY = 'schueler_desconto_empresa_v1';
  function empresa(){ try{ return JSON.parse(localStorage.getItem(KEY) || '{}'); }catch(e){ return {}; } }
  function salvarEmpresa(e){ try{ localStorage.setItem(KEY, JSON.stringify(e)); }catch(err){} }
  function esc(t){ return String(t === undefined || t === null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  // ---------- modal ----------
  function css(){
    if(document.getElementById('dlCss')) return;
    var st = document.createElement('style'); st.id = 'dlCss';
    st.textContent = '#modalDescLin{position:fixed;inset:0;background:rgba(15,23,42,.6);display:none;align-items:center;justify-content:center;z-index:99999}'
      + '#modalDescLin .box{background:#fff;color:#0f172a;border-radius:10px;width:min(760px,96vw);max-height:94vh;overflow:auto;font-size:12px;box-shadow:0 20px 60px rgba(0,0,0,.4)}'
      + '#modalDescLin .hd{background:#14532d;color:#fff;padding:10px 14px;display:flex;justify-content:space-between;align-items:center}'
      + '#modalDescLin .bd{padding:12px 14px}#modalDescLin label{display:block;margin:6px 0 2px;font-weight:700}'
      + '#modalDescLin input[type=text]{width:100%;padding:6px;border:1px solid #94a3b8;border-radius:6px;font-size:13px;box-sizing:border-box}'
      + '#modalDescLin .row{display:flex;gap:10px;flex-wrap:wrap}#modalDescLin .row>div{flex:1;min-width:200px}'
      + '#modalDescLin table{border-collapse:collapse;width:100%;margin-top:8px}#modalDescLin td{border:1px solid #cbd5e1;padding:4px 6px}'
      + '#modalDescLin .ok{color:#166534;font-weight:800}#modalDescLin .alerta{color:#b91c1c;font-weight:700}'
      + '#modalDescLin button{cursor:pointer}';
    document.head.appendChild(st);
  }
  function modal(){
    css();
    var m = document.getElementById('modalDescLin');
    if(m) return m;
    m = document.createElement('div'); m.id = 'modalDescLin';
    m.onclick = function(e){ if(e.target === m) m.style.display = 'none'; };
    m.innerHTML = '<div class="box"><div class="hd"><div><b>🏷️ Desconto da proposta</b><div style="font-size:10px;opacity:.85">Linear (mesmo % em todos os itens) ou por pesquisa de mercado na região • composições ajustadas para exequibilidade</div></div><button class="btn btn-dark" onclick="document.getElementById(\'modalDescLin\').style.display=\'none\'">✕</button></div>'
      + '<div class="bd">'
      + '<label>Forma do desconto</label><div class="row" id="dlFormas">'
      + '<div><label style="font-weight:400"><input type="radio" name="dlForma" value="linear" checked> <b>Linear</b>: o mesmo percentual em todos os preços unitários (exigido na maioria dos editais).</label></div>'
      + '<div><label style="font-weight:400"><input type="radio" name="dlForma" value="mercado"> <b>Por pesquisa de mercado na região</b>: item com cotação de mercado menor que o orçado fica com o preço de mercado; os demais recebem o percentual abaixo. Só use se o edital não exigir desconto linear.</label></div></div>'
      + '<div id="dlMercBox" style="display:none;margin:6px 0;padding:8px;border:1px solid #f59e0b;border-radius:8px;background:#fffbeb">'
      + '<div id="dlMercInfo" style="margin-bottom:6px"></div>'
      + '<div class="row"><div><label>Região da pesquisa (cidade/UF)</label><input type="text" id="dlRegiao" placeholder="ex.: Rio das Ostras/RJ"></div></div>'
      + '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap"><button class="btn" style="background:#f59e0b;color:#0f172a;font-weight:800" type="button" id="dlPesquisar">🛒 Pesquisar preços de mercado (Gemini automático, ChatGPT, Grok, Meta AI, Perplexity, Copilot)</button></div>'
      + '<div style="font-size:10px;color:#92400e;margin-top:4px">A pesquisa usa várias IAs: o Gemini pesquisa sozinho no Google; nas outras o pedido abre pronto e você cola a resposta. Só entram ofertas com loja e link. Depois volte aqui e toque em Calcular.</div></div>'
      + '<div class="row"><div><label><input type="radio" name="dlModo" value="valor" checked> Valor total desejado (R$)</label><input type="text" id="dlValor" placeholder="ex.: 6.359.930,23"></div>'
      + '<div><label><input type="radio" name="dlModo" value="perc"> <span id="dlPercRot">Percentual de desconto (%)</span></label><input type="text" id="dlPerc" placeholder="ex.: 25,99"></div></div>'
      + '<details style="margin-top:8px"><summary style="cursor:pointer;font-weight:700">Dados da empresa (cabeçalho e rodapé dos documentos)</summary>'
      + '<div class="row"><div><label>Razão social</label><input type="text" id="dlEmp"></div><div><label>CNPJ</label><input type="text" id="dlCnpj"></div></div>'
      + '<label>Endereço</label><input type="text" id="dlEnd"><div class="row"><div><label>Telefone / e-mail</label><input type="text" id="dlCont"></div><div><label>Responsável legal (assinatura)</label><input type="text" id="dlResp"></div></div>'
      + '<label>Obra / licitação (título dos documentos)</label><input type="text" id="dlObra"><label>Logotipo (imagem)</label><input type="file" id="dlLogo" accept="image/*"></details>'
      + '<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary" onclick="descontoLinearCalcular()">🧮 Calcular</button>'
      + '<button class="btn" style="background:#0f766e;color:#fff" onclick="descontoLinearAbrir()">👁 Abrir planilha e composições com desconto</button>'
      + '<button class="btn btn-dark" onclick="descontoLinearXLSX()">📊 Exportar XLSX</button></div>'
      + '<div id="dlRes" style="margin-top:8px"></div></div></div>';
    document.body.appendChild(m);
    var e = empresa();
    [['dlEmp', 'emp'], ['dlCnpj', 'cnpj'], ['dlEnd', 'end'], ['dlCont', 'cont'], ['dlResp', 'resp'], ['dlObra', 'obra']].forEach(function(p){
      var el = document.getElementById(p[0]); el.value = e[p[1]] || ''; el.onchange = guardar;
    });
    function formaMuda(){
      var merc = forma() === 'mercado';
      document.getElementById('dlMercBox').style.display = merc ? '' : 'none';
      document.getElementById('dlPercRot').textContent = merc ? 'Percentual nos itens sem cotação de mercado (%)' : 'Percentual de desconto (%)';
      if(merc) infoMercado();
      ULT = null; document.getElementById('dlRes').innerHTML = '';
    }
    Array.prototype.forEach.call(m.querySelectorAll('input[name=dlForma]'), function(r){ r.onchange = formaMuda; });
    var lo = document.getElementById('localObra'), rg = document.getElementById('dlRegiao');
    rg.value = lo ? lo.value : '';
    rg.onchange = function(){ if(lo){ lo.value = rg.value; try{ lo.dispatchEvent(new Event('input', {bubbles: true})); lo.dispatchEvent(new Event('change', {bubbles: true})); }catch(e){} } };
    document.getElementById('dlPesquisar').onclick = function(){
      rg.onchange();
      if(typeof window.abrirCotacaoTodos !== 'function'){ alert('A pesquisa de mercado ainda não carregou. Tente de novo em alguns segundos.'); return; }
      m.style.display = 'none'; window.abrirCotacaoTodos();
    };
    document.getElementById('dlLogo').onchange = function(ev){
      var fl = ev.target.files && ev.target.files[0]; if(!fl) return;
      var rd = new FileReader(); rd.onload = function(){ var x = empresa(); x.logo = rd.result; salvarEmpresa(x); }; rd.readAsDataURL(fl);
    };
    return m;
  }
  function guardar(){
    var x = empresa();
    x.emp = document.getElementById('dlEmp').value; x.cnpj = document.getElementById('dlCnpj').value; x.end = document.getElementById('dlEnd').value;
    x.cont = document.getElementById('dlCont').value; x.resp = document.getElementById('dlResp').value; x.obra = document.getElementById('dlObra').value;
    salvarEmpresa(x);
  }

  function forma(){ return ((document.querySelector('input[name=dlForma]:checked') || {}).value) || 'linear'; }
  function infoMercado(){
    var its = (orc || []).filter(function(l){ return l.tipo === 'ITEM'; });
    var com = its.filter(function(l){ return Number(l.mercado) > 0; }), menor = com.filter(function(l){ return Number(l.mercado) < Number(l.custo); });
    var el = document.getElementById('dlMercInfo'); if(!el) return;
    el.innerHTML = '<b>' + com.length + ' de ' + its.length + '</b> itens já têm preço de mercado; <b>' + menor.length + '</b> deles abaixo do orçado (serão usados). '
      + (com.length ? '' : '<span class="alerta">Faça a pesquisa de mercado antes de calcular.</span>');
  }
  function lerDesconto(){
    var modo = (document.querySelector('input[name=dlModo]:checked') || {}).value, fm = forma();
    var base = montarPlanilha(0n);
    if(!base.E) throw new Error('O orçamento está vazio.');
    var d;
    if(modo === 'perc'){
      var p = String(document.getElementById('dlPerc').value).replace(/\./g, '').replace(',', '.').replace('%', '').trim();
      if(!p) throw new Error('Informe o percentual de desconto.');
      d = rnd(div(dec(p), dec(100)), 4);
    } else {
      var v = String(document.getElementById('dlValor').value).replace(/R\$|\s/g, '').replace(/\./g, '').replace(',', '.');
      if(!v) throw new Error('Informe o valor total desejado.');
      var V = dec(v), passo = dec('0.0001');
      if(V <= 0n) throw new Error('Informe um valor maior que zero.');
      if(fm === 'mercado'){
        // menor percentual (4 casas) nos itens sem cotação que deixa o total ≤ valor digitado
        if(montarPlanilha(0n, 'mercado').T <= V) d = 0n;
        else {
          var lo = 0n, hi = ONE - passo;
          if(montarPlanilha(hi, 'mercado').T > V) throw new Error('Mesmo com 99,99% nos itens sem cotação o total não chega a esse valor.');
          while(hi - lo > passo){ var md = ((lo + hi) / 2n / passo) * passo; if(md === lo) md = lo + passo; if(montarPlanilha(md, 'mercado').T <= V) hi = md; else lo = md; }
          d = hi;
        }
      } else {
        d = rnd(ONE - div(V, base.E), 4);
        // trava: o total nunca passa do valor digitado (sobe 0,01% de cada vez se o arredondamento deixou acima)
        for(var k = 0; k < 200 && montarPlanilha(d).T > V; k++) d += passo;
      }
      document.getElementById('dlPerc').value = br(d * 100n, 2);
    }
    if(fm === 'mercado' ? (d < 0n || d >= ONE) : (d <= 0n || d >= ONE)) throw new Error('O desconto precisa ficar entre 0% e 100%.');
    return {d: d, base: base, forma: fm, valor: modo === 'valor' ? dec(String(document.getElementById('dlValor').value).replace(/R\$|\s/g, '').replace(/\./g, '').replace(',', '.')) : null};
  }

  var ULT = null;
  window.descontoLinearCalcular = function(){
    var out = document.getElementById('dlRes');
    try{
      guardar();
      var x = lerDesconto(), pl = montarPlanilha(x.d, x.forma);
      if(pl.erros.length){ out.innerHTML = '<div class="alerta">' + pl.erros.map(esc).join('<br>') + '</div>'; ULT = null; return; }
      var aj = ajustarComposicoes(pl, x.d);
      ULT = {d: x.d, pl: pl, aj: aj, valor: x.valor, forma: x.forma};
      var pctE = div(pl.T, pl.E), nMerc = pl.linhas.filter(function(z){ return z.n && z.origem === 'mercado'; }).length;
      var h = '<table><tr><td>Valor estimado (preços c/ BDI, 2 casas truncadas)</td><td style="text-align:right"><b>R$ ' + br(pl.E, 2) + '</b></td></tr>'
        + (x.forma === 'mercado'
          ? '<tr><td>Itens com preço da pesquisa de mercado</td><td style="text-align:right"><b>' + nMerc + '</b></td></tr><tr><td>Percentual nos demais itens</td><td style="text-align:right"><b>' + br(x.d * 100n, 2) + '%</b></td></tr><tr><td>Desconto global (1 − proposta ÷ estimado)</td><td style="text-align:right"><b>' + br((ONE - pctE) * 100n, 2) + '%</b></td></tr>'
          : '<tr><td>Desconto linear (igual em todos os itens)</td><td style="text-align:right"><b>' + br(x.d * 100n, 2) + '%</b></td></tr>')
        + '<tr><td>Total da planilha com desconto</td><td style="text-align:right"><b>R$ ' + br(pl.T, 2) + '</b></td></tr>'
        + (x.valor ? '<tr><td>Diferença para o valor digitado (truncamento em 2 casas)</td><td style="text-align:right">R$ ' + br(pl.T - x.valor, 2) + '</td></tr>' : '')
        + '<tr><td>Proposta / estimado</td><td style="text-align:right">' + br(pctE * 100n, 2) + '%</td></tr>'
        + '<tr><td>Composições ajustadas</td><td style="text-align:right">' + Object.keys(aj.res).length + '</td></tr></table>';
      if(pctE < dec('0.75')) h += '<div class="alerta" style="margin-top:6px">⚠️ Abaixo de 75% do valor estimado: proposta sujeita a comprovação de exequibilidade (Lei 14.133/2021, art. 59, §4º, para obras e serviços de engenharia).</div>';
      else if(pctE < dec('0.85')) h += '<div class="alerta" style="margin-top:6px">⚠️ Abaixo de 85% do valor estimado: confira no edital a garantia adicional.</div>';
      if(x.valor && pl.T > x.valor) h += '<div class="alerta" style="margin-top:6px">⚠️ O total ficou acima do valor digitado. Aumente o percentual.</div>';
      if(x.forma === 'mercado') h += '<div class="alerta" style="margin-top:6px;color:#92400e">Desconto não linear: confira no edital se é aceito. Guarde as cotações (loja e link aparecem na planilha) para defender os preços.</div>';
      var semComp = Object.keys(aj.res).filter(function(k){ return /sem composição/.test(aj.res[k].fonte); });
      if(semComp.length) h += '<div style="margin-top:6px;color:#92400e">ℹ️ ' + semComp.length + ' item(ns) sem composição analítica na base (' + esc(semComp.slice(0, 8).join(', ')) + (semComp.length > 8 ? '…' : '') + '): a “composição” deles é uma linha com o próprio preço. Se forem itens de maior relevância, cole a composição do edital.</div>';
      var nOk = Object.keys(aj.res).filter(function(k){ return aj.res[k].ok; }).length;
      h += aj.problemas.length ? '<div class="alerta" style="margin-top:6px">' + aj.problemas.map(esc).join('<br>') + '</div>'
        : '<div class="ok" style="margin-top:6px">✔ ' + nOk + ' composições conferidas: custo × (1 + BDI), truncado em 2 casas, igual ao preço da planilha; o mesmo código com o mesmo preço em todas.</div>';
      out.innerHTML = h;
    }catch(err){ out.innerHTML = '<div class="alerta">' + esc(err.message || err) + '</div>'; ULT = null; }
  };

  function garantir(){ if(!ULT) window.descontoLinearCalcular(); if(!ULT) throw new Error('Calcule o desconto primeiro.'); return ULT; }

  // ---------- documento (HTML para ver/imprimir/salvar em PDF) ----------
  function cab(e, titulo){
    return '<div class="cab">' + (e.logo ? '<img src="' + e.logo + '">' : '') + '<div><div class="emp">' + esc(e.emp || '') + '</div><div class="sub">' + esc([e.cnpj ? 'CNPJ ' + e.cnpj : '', e.end, e.cont].filter(Boolean).join(' · ')) + '</div><div class="tit">' + esc(titulo) + '</div>' + (e.obra ? '<div class="obra">' + esc(e.obra) + '</div>' : '') + '</div></div>';
  }
  function tituloPl(U){ return U.forma === 'mercado' ? 'PLANILHA ORÇAMENTÁRIA – PROPOSTA (DESCONTO GLOBAL DE ' + br((ONE - div(U.pl.T, U.pl.E)) * 100n, 2) + '%, PREÇOS POR PESQUISA DE MERCADO NA REGIÃO)' : 'PLANILHA ORÇAMENTÁRIA COM DESCONTO LINEAR DE ' + br(U.d * 100n, 2) + '%'; }
  function descItem(U, x){
    if(U.forma !== 'mercado') return br(U.d * 100n, 2) + '%';
    var d = x.pu0 > 0n ? ONE - div(x.pu, x.pu0) : 0n;
    return br(d * 100n, 2) + '%' + (x.origem === 'mercado' ? '<br><span style="font-size:7px">mercado' + (x.link ? ' <a href="' + esc(x.link) + '">link</a>' : '') + '</span>' : '');
  }
  function rod(e){ return '<div class="ass"><p>Na data da assinatura digital.</p><p>_____________________________________________<br><b>' + esc(e.resp || '') + '</b><br>' + esc(e.emp || '') + (e.cnpj ? ' – CNPJ ' + esc(e.cnpj) : '') + '</p></div>'; }
  window.descontoLinearAbrir = function(){
    try{
      var U = garantir(), e = empresa(), pl = U.pl, aj = U.aj;
      var h = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Proposta com desconto linear</title><style>'
        + '*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Arial,sans-serif;font-size:10px;color:#111;margin:0}.pg{page-break-after:always;padding:14px 18px}'
        + '.cab{display:flex;gap:14px;align-items:center;border-bottom:2px solid #1f3864;padding-bottom:6px;margin-bottom:8px}.cab img{max-height:60px;max-width:150px}'
        + '.emp{font-size:15px;font-weight:800;color:#1f3864}.sub{font-size:9px}.tit{font-size:12px;font-weight:800;margin-top:3px}.obra{font-size:10px;font-weight:700}'
        + 'table{border-collapse:collapse;width:100%}th{background:#1f3864;color:#fff;font-size:9px;padding:3px}td{border:1px solid #999;padding:2px 4px;font-size:9px}'
        + '.r{text-align:right}.c{text-align:center}.t{background:#dce6f1;font-weight:700}.ass{text-align:center;margin-top:18px}.tela{background:#ecfdf5;padding:8px;border:1px solid #22c55e;margin:10px}'
        + '@media print{.tela{display:none}@page{size:A4 landscape;margin:10mm}}</style></head><body>'
        + '<div class="tela">Para salvar em PDF: Ctrl+P → "Salvar como PDF". ' + Object.keys(aj.res).length + ' composições • desconto ' + br(U.d * 100n, 2) + '% • total R$ ' + br(pl.T, 2) + (aj.problemas.length ? ' • <b style="color:#b91c1c">' + aj.problemas.length + ' problema(s)</b>' : ' • todas conferidas') + '</div>';
      // planilha
      h += '<div class="pg">' + cab(e, tituloPl(U)) + '<table><tr><th>Item</th><th>Código</th><th>Descrição</th><th>Unid.</th><th>Quant.</th><th>Unit. edital (R$)</th><th>Desconto</th><th>Unit. proposto (R$)</th><th>Total proposto (R$)</th></tr>';
      pl.linhas.forEach(function(x){
        if(x.titulo !== undefined){ h += '<tr class="t"><td colspan="9">' + esc(x.titulo) + '</td></tr>'; return; }
        h += '<tr><td class="c">' + x.n + '</td><td class="c">' + esc(x.codigo) + '</td><td>' + esc(x.descr) + '</td><td class="c">' + esc(x.unid) + '</td><td class="r">' + br(x.q, 2) + '</td><td class="r">' + br(x.pu0, 2) + '</td><td class="c">' + descItem(U, x) + '</td><td class="r">' + br(x.pu, 2) + '</td><td class="r">' + br(x.t, 2) + '</td></tr>';
      });
      h += '<tr class="t"><td colspan="8" class="r">TOTAL (R$)</td><td class="r">' + br(pl.T, 2) + '</td></tr></table>' + rod(e) + '</div>';
      // composições (na ordem da planilha)
      var feitos = {};
      pl.linhas.forEach(function(x){
        if(!x.n || feitos[x.codigo]) return; feitos[x.codigo] = 1;
        var r = aj.res[x.codigo]; if(!r) return;
        h += '<div class="pg">' + cab(e, 'COMPOSIÇÃO DE CUSTO UNITÁRIO – PROPOSTA')
          + '<div style="border:1px solid #999;padding:4px;margin-bottom:6px"><b>Serviço ' + esc(r.cod) + ' – ' + esc(r.info.l.descr) + '</b><br>Unidade: ' + esc(r.info.l.unid) + ' · Fonte: ' + esc(r.fonte) + ' · Preço de referência: R$ ' + br(r.info.pu0, 2) + ' · Itens da planilha: ' + r.info.itens.join(', ') + ' · Desconto linear: ' + br(U.d * 100n, 2) + '%</div>'
          + '<table><tr><th>Código</th><th>Insumo</th><th>Unid.</th><th>Tipo</th><th>Coeficiente</th><th>Fator</th><th>Preço unitário (R$)</th><th>Total (R$)</th></tr>';
        r.rows.forEach(function(w){
          h += '<tr><td class="c">' + esc(w.c) + '</td><td>' + esc(w.d) + '</td><td class="c">' + esc(w.u) + '</td><td class="c">' + (w.mo ? 'Mão de obra' : 'Material') + '</td><td class="r">' + str(w.q, 6).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',') + '</td><td class="c">' + br(w.k, 4) + '</td><td class="r">' + br(w.p, 4).replace(/0{1,2}$/, '') + '</td><td class="r">' + br(r.tot(w), 4) + '</td></tr>';
        });
        h += '<tr class="t"><td colspan="7" class="r">CUSTO UNITÁRIO (sem BDI)</td><td class="r">' + br(r.custo, 4) + '</td></tr>'
          + '<tr class="t"><td colspan="7" class="r">BDI</td><td class="r">' + br(r.B * 100n, 2) + '%</td></tr>'
          + '<tr class="t"><td colspan="7" class="r">PREÇO UNITÁRIO COM BDI (2 casas, truncado)</td><td class="r">' + br(trc(mul(r.custo, ONE + r.B), 2), 2) + '</td></tr>'
          + '<tr class="t"><td colspan="7" class="r">Preço unitário na planilha da proposta (desconto linear de ' + br(U.d * 100n, 2) + '%)</td><td class="r">' + br(r.P, 2) + '</td></tr></table>'
          + '<p style="font-size:8px">Critérios: desconto linear de ' + br(U.d * 100n, 2) + '%. Mão de obra com o preço de referência mantido e coeficientes (produtividade) ajustados; materiais, equipamentos e serviços com preço reduzido. Insumos com o mesmo código têm o mesmo preço em todas as composições. Fator = adicional sobre o insumo (ferramentas/perdas).</p>'
          + rod(e) + '</div>';
      });
      h += '</body></html>';
      var w = window.open('', '_blank');
      if(!w){ alert('O navegador bloqueou a janela. Permita pop-ups para este site.'); return; }
      w.document.open(); w.document.write(h); w.document.close();
    }catch(err){ alert(err.message || err); }
  };

  // ---------- XLSX (planilha + composições) ----------
  window.descontoLinearXLSX = function(){
    try{
      var U = garantir(), e = empresa(), pl = U.pl, aj = U.aj;
      var wb = XLSX.utils.book_new();
      var p = [[e.emp || ''], [e.cnpj ? 'CNPJ ' + e.cnpj : ''], [tituloPl(U)], [],
        ['Item', 'Código', 'Descrição', 'Unid.', 'Quantidade', 'Unit. referência', 'Desconto', 'Unit. proposto', 'Total proposto'].concat(U.forma === 'mercado' ? ['Origem do preço', 'Link da cotação'] : [])];
      pl.linhas.forEach(function(x){
        if(x.titulo !== undefined){ p.push(['', '', x.titulo]); return; }
        p.push([x.n, x.codigo, x.descr, x.unid, num(x.q), num(x.pu0), U.forma === 'mercado' ? (x.pu0 > 0n ? num(ONE - div(x.pu, x.pu0)) : 0) : num(U.d), num(x.pu), num(x.t)].concat(U.forma === 'mercado' ? [x.origem === 'mercado' ? 'Pesquisa de mercado' + (x.loja ? ' – ' + x.loja : '') : 'Percentual ' + br(U.d * 100n, 2) + '%', x.origem === 'mercado' ? x.link : ''] : []));
      });
      p.push(['', '', 'TOTAL', '', '', '', '', '', num(pl.T)]);
      var ws = XLSX.utils.aoa_to_sheet(p); ws['!cols'] = [{wch: 6}, {wch: 14}, {wch: 70}, {wch: 6}, {wch: 12}, {wch: 12}, {wch: 9}, {wch: 12}, {wch: 14}];
      XLSX.utils.book_append_sheet(wb, ws, 'Planilha com desconto');
      var c = [[e.emp || ''], ['COMPOSIÇÕES AJUSTADAS – DESCONTO LINEAR DE ' + br(U.d * 100n, 2) + '%'], []];
      var feitos = {};
      pl.linhas.forEach(function(x){
        if(!x.n || feitos[x.codigo]) return; feitos[x.codigo] = 1;
        var r = aj.res[x.codigo]; if(!r) return;
        c.push(['Serviço ' + r.cod + ' – ' + r.info.l.descr]);
        c.push(['Unidade: ' + r.info.l.unid + ' · Fonte: ' + r.fonte + ' · Itens: ' + r.info.itens.join(', ')]);
        c.push(['Código', 'Insumo', 'Unid.', 'Tipo', 'Coeficiente', 'Fator', 'Preço unitário', 'Total']);
        r.rows.forEach(function(w){ c.push([w.c, w.d, w.u, w.mo ? 'Mão de obra' : 'Material', num(w.q), num(w.k), num(w.p), num(r.tot(w))]); });
        c.push(['', '', '', '', '', '', 'CUSTO UNITÁRIO', num(r.custo)]);
        c.push(['', '', '', '', '', '', 'BDI', num(r.B)]);
        c.push(['', '', '', '', '', '', 'PREÇO C/ BDI', num(trc(mul(r.custo, ONE + r.B), 2))]);
        c.push(['', '', '', '', '', '', 'PREÇO NA PLANILHA', num(r.P)]);
        c.push([]);
      });
      var wc = XLSX.utils.aoa_to_sheet(c); wc['!cols'] = [{wch: 14}, {wch: 70}, {wch: 6}, {wch: 12}, {wch: 12}, {wch: 8}, {wch: 16}, {wch: 14}];
      XLSX.utils.book_append_sheet(wb, wc, 'Composições');
      XLSX.writeFile(wb, 'Proposta_desconto_linear_' + new Date().toISOString().slice(0, 10) + '.xlsx');
    }catch(err){ alert(err.message || err); }
  };

  window.abrirDescontoLinear = function(){ modal().style.display = 'flex'; };
  // exporta o núcleo para conferência automatizada
  window.__descontoLinear = {montarPlanilha: montarPlanilha, ajustarComposicoes: ajustarComposicoes, dec: dec, str: str, trc: trc, mul: mul, ONE: ONE};

  function instalar(){
    if(document.getElementById('btnDescLin')) return;
    var ref = document.querySelector('button[onclick="exportXLSX()"]'); if(!ref) return;
    var b = document.createElement('button');
    b.id = 'btnDescLin'; b.className = 'btn'; b.style.cssText = 'background:#15803d;color:#fff';
    b.textContent = '🏷️ Desconto';
    b.title = 'Proposta de preços: aplica o mesmo desconto em todos os preços unitários (por valor total ou percentual) e abre a planilha e as composições ajustadas para exequibilidade.';
    b.onclick = window.abrirDescontoLinear;
    ref.parentNode.insertBefore(b, ref);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(instalar, 500); }); else setTimeout(instalar, 500);
  setTimeout(instalar, 3000);
})();
/* ===== FIM PATCH DESCONTO-LINEAR-01 ===== */
