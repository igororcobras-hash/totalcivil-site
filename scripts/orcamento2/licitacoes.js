/* ===== PATCH ORC2-LIC-01 — Buscar licitações (PNCP) =====
   Busca licitações na API pública e gratuita do PNCP (Portal Nacional de Contratações Públicas, Lei 14.133/2021),
   sem chave e sem IA: só aparecem licitações publicadas de verdade.
   - "Recebendo propostas"  -> GET /api/consulta/v1/contratacoes/proposta  (dataFinal obrigatória)
   - "Publicadas no período" -> GET /api/consulta/v1/contratacoes/publicacao (dataInicial, dataFinal e modalidade obrigatórias)
   Filtros no servidor: UF, município (código IBGE, lista do IBGE), modalidade. Filtros na tela: tipo de objeto,
   palavras-chave, valor estimado. Se o navegador não puder ler a API direto (CORS), tenta intermediários públicos
   (dados públicos) e, por fim, oferece o link da busca no próprio portal do PNCP.
   Global: window.orc2BuscarLicitacoes(). Preferências: localStorage tc_orc2_lic. Acompanhadas: tc_orc2_lic_fav.
*/
(function(){
  'use strict';
  var API = 'https://pncp.gov.br/api/consulta/v1/contratacoes/';
  var PROXIES = [
    function(u){ return 'https://corsproxy.io/?url=' + encodeURIComponent(u); },
    function(u){ return 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u); },
    function(u){ return 'https://api.codetabs.com/v1/proxy/?quest=' + encodeURIComponent(u); }
  ];
  var MODS = [[6, 'Pregão - Eletrônico'], [4, 'Concorrência - Eletrônica'], [5, 'Concorrência - Presencial'], [7, 'Pregão - Presencial'],
    [8, 'Dispensa de Licitação'], [9, 'Inexigibilidade'], [12, 'Credenciamento'], [3, 'Concurso'], [2, 'Diálogo Competitivo'],
    [11, 'Pré-qualificação'], [10, 'Manifestação de Interesse'], [1, 'Leilão - Eletrônico'], [13, 'Leilão - Presencial']];
  var UFS = ['AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO'];
  var REGIOES = {'Sudeste': ['RJ','SP','MG','ES'], 'Sul': ['PR','SC','RS'], 'Centro-Oeste': ['DF','GO','MS','MT'],
    'Nordeste': ['AL','BA','CE','MA','PB','PE','PI','RN','SE'], 'Norte': ['AC','AM','AP','PA','RO','RR','TO']};
  var TIPOS = {
    obras: {nome: 'Obras e serviços de engenharia', p: ['obra', 'engenharia', 'pavimenta', 'recapea', 'asfalt', 'drenagem', 'reforma', 'construc', 'constru', 'ampliac',
      'edificac', 'saneamento', 'esgot', 'meio-fio', 'meio fio', 'calcada', 'intertravad', 'paralelep', 'terraplen', 'contencao', 'muro', 'ponte', 'galeria',
      'manutencao predial', 'manutencao de vias', 'tapa-buraco', 'tapa buraco', 'urbaniza', 'praca', 'quadra', 'iluminacao publica', 'sinalizacao viaria', 'estrada', 'rodovia', 'escola', 'unidade de saude']},
    pav: {nome: 'Pavimentação e vias', p: ['pavimenta', 'recapea', 'asfalt', 'cbuq', 'tapa-buraco', 'tapa buraco', 'meio-fio', 'meio fio', 'intertravad', 'paralelep', 'estrada', 'rodovia', 'vias', 'calcamento']},
    dren: {nome: 'Drenagem e saneamento', p: ['drenagem', 'galeria', 'saneamento', 'esgot', 'agua pluvial', 'aguas pluviais', 'bueiro', 'rede de agua', 'canal', 'dragagem']},
    edif: {nome: 'Edificações e reformas', p: ['reforma', 'construcao', 'ampliacao', 'edificac', 'predial', 'escola', 'creche', 'unidade de saude', 'ubs', 'quadra', 'ginasio', 'cobertura']},
    proj: {nome: 'Projetos, fiscalização e consultoria', p: ['projeto', 'fiscalizac', 'gerenciamento', 'consultoria', 'topograf', 'levantamento', 'sondagem', 'estudo']},
    todos: {nome: 'Todos os objetos', p: []}
  };
  var EST = {res: [], filtrados: [], parar: false, ibge: {}};
  function $(id){ return document.getElementById(id); }
  function esc(t){ return String(t === undefined || t === null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function sem(t){ return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function hoje(){ var d = new Date(); d.setHours(12, 0, 0, 0); return d; }
  function ymd(d){ return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); }
  function iso(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function deIso(s){ var p = String(s || '').split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2], 12) : null; }
  function dataBr(s){ if(!s) return ''; var d = new Date(s); if(isNaN(d)) return esc(s); return d.toLocaleDateString('pt-BR') + (String(s).indexOf('T') > 0 ? ' ' + d.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'}) : ''); }
  function moeda(v){ v = Number(v); return isFinite(v) && v > 0 ? v.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'}) : '—'; }
  function numBr(s){ s = String(s || '').replace(/R\$|\s/g, ''); if(!s) return null; if(s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.'); var n = Number(s); return isFinite(n) ? n : null; }
  function pref(){ try{ return JSON.parse(localStorage.getItem('tc_orc2_lic') || '{}'); }catch(e){ return {}; } }
  function salvarPref(p){ try{ localStorage.setItem('tc_orc2_lic', JSON.stringify(p)); }catch(e){} }
  function favs(){ try{ return JSON.parse(localStorage.getItem('tc_orc2_lic_fav') || '{}'); }catch(e){ return {}; } }
  function salvarFavs(f){ try{ localStorage.setItem('tc_orc2_lic_fav', JSON.stringify(f)); }catch(e){} }
  function espera(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }

  /* ---------- leitura da API (direto → intermediários públicos) ---------- */
  var VIA = null; // -1 = direto; 0..n = intermediário que funcionou
  function getJson(url){
    var ordem = [-1, 0, 1, 2];
    if(VIA !== null) ordem = [VIA].concat(ordem.filter(function(x){ return x !== VIA; }));
    var erros = [];
    function tenta(i){
      if(i >= ordem.length) return Promise.reject(new Error('Não foi possível ler o PNCP (' + erros.join('; ') + ').'));
      var k = ordem[i], u = k < 0 ? url : PROXIES[k](url);
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var t = setTimeout(function(){ if(ctrl) ctrl.abort(); }, 30000);
      return fetch(u, ctrl ? {signal: ctrl.signal, headers: {'Accept': 'application/json'}} : {}).then(function(r){
        clearTimeout(t);
        if(r.status === 204) return {data: [], totalRegistros: 0, totalPaginas: 0, paginasRestantes: 0};
        if(!r.ok) throw new Error('HTTP ' + r.status);
        return r.text().then(function(tx){
          if(!tx || !tx.trim()) return {data: [], totalRegistros: 0, totalPaginas: 0, paginasRestantes: 0};
          var j = JSON.parse(tx); VIA = k; return j;
        });
      }).catch(function(e){ clearTimeout(t); erros.push((k < 0 ? 'direto' : 'intermediário ' + (k + 1)) + ': ' + (e.name === 'AbortError' ? 'tempo esgotado' : e.message)); return tenta(i + 1); });
    }
    return tenta(0);
  }

  /* ---------- municípios (IBGE, gratuito) ---------- */
  function municipios(uf){
    if(EST.ibge[uf]) return Promise.resolve(EST.ibge[uf]);
    return fetch('https://servicodados.ibge.gov.br/api/v1/localidades/estados/' + uf + '/municipios?orderBy=nome').then(function(r){ if(!r.ok) throw 0; return r.json(); })
      .then(function(l){ EST.ibge[uf] = l.map(function(m){ return {id: String(m.id), nome: m.nome}; }); return EST.ibge[uf]; })
      .catch(function(){ return []; });
  }

  /* ---------- janela ---------- */
  function css(){
    if($('licCss')) return;
    var st = document.createElement('style'); st.id = 'licCss';
    st.textContent = '#modalLic{position:fixed;inset:0;background:rgba(15,23,42,.6);display:none;align-items:flex-start;justify-content:center;z-index:99990;overflow:auto;padding:16px 6px}'
      + '#modalLic .box{background:#fff;color:#0f172a;border-radius:10px;width:min(1180px,98vw);font-size:12px;box-shadow:0 20px 60px rgba(0,0,0,.4)}'
      + '#modalLic .hd{background:#1f3864;color:#fff;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;border-radius:10px 10px 0 0}'
      + '#modalLic .bd{padding:10px 14px}#modalLic .f{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}'
      + '#modalLic label{display:block;font-weight:700;margin-bottom:2px}#modalLic input,#modalLic select{width:100%;box-sizing:border-box;padding:6px;border:1px solid #94a3b8;border-radius:6px;font-size:12px;background:#fff;color:#0f172a}'
      + '#modalLic .ufs{display:flex;flex-wrap:wrap;gap:3px}#modalLic .ufs label{font-weight:400;display:inline-flex;align-items:center;gap:2px;border:1px solid #cbd5e1;border-radius:5px;padding:1px 4px;cursor:pointer}'
      + '#modalLic .ufs input{width:auto}#modalLic .bt{cursor:pointer;border:0;border-radius:6px;padding:7px 12px;font-weight:700;font-size:12px}'
      + '#modalLic .az{background:#ea580c;color:#fff}#modalLic .cz{background:#e2e8f0;color:#0f172a}#modalLic .vd{background:#15803d;color:#fff}'
      + '#modalLic table{border-collapse:collapse;width:100%;margin-top:8px}#modalLic th{background:#1f3864;color:#fff;font-size:11px;padding:4px;position:sticky;top:0;cursor:pointer}'
      + '#modalLic td{border-bottom:1px solid #e2e8f0;padding:4px;vertical-align:top;font-size:11.5px}#modalLic tr:hover td{background:#f8fafc}'
      + '#modalLic .obj{max-width:440px}#modalLic .tag{display:inline-block;font-size:10px;border-radius:4px;padding:0 4px;margin:1px 2px 0 0;background:#e0e7ff;color:#1e3a8a}'
      + '#modalLic .urg{background:#fee2e2;color:#991b1b}#modalLic .st{margin-top:8px;padding:6px 8px;border-radius:6px;background:#f1f5f9}'
      + '#modalLic .lnk a{display:block;color:#1d4ed8;white-space:nowrap}#modalLic .fav{cursor:pointer;font-size:16px;background:none;border:0}'
      + '#modalLic .res{max-height:58vh;overflow:auto}#modalLic .ajuda{font-size:11px;color:#475569}'
      + '@media(max-width:700px){#modalLic .obj{max-width:none}#modalLic .esc{display:none}}';
    document.head.appendChild(st);
  }
  function opt(v, t, sel){ return '<option value="' + esc(v) + '"' + (sel ? ' selected' : '') + '>' + esc(t) + '</option>'; }
  function montar(){
    css();
    var m = $('modalLic'); if(m) return m;
    var p = pref(), d = hoje();
    var ate = new Date(d); ate.setDate(ate.getDate() + 60);
    var de = new Date(d); de.setDate(de.getDate() - 15);
    var ufSel = p.ufs || ['RJ'];
    m = document.createElement('div'); m.id = 'modalLic';
    m.onclick = function(e){ if(e.target === m) fechar(); };
    m.innerHTML = '<div class="box"><div class="hd"><div><b>🔎 Buscar licitações</b><div style="font-size:10px;opacity:.85">Portal Nacional de Contratações Públicas (PNCP) — dados oficiais, gratuitos, sem chave e sem IA (nada inventado)</div></div>'
      + '<button class="bt cz" type="button" id="licFechar">✕</button></div><div class="bd">'
      + '<div class="f">'
      + '<div><label>O que buscar</label><select id="licModo">' + opt('proposta', 'Recebendo propostas (abertas)', p.modo !== 'publicacao') + opt('publicacao', 'Publicadas no período', p.modo === 'publicacao') + '</select></div>'
      + '<div id="licDeW"><label>Publicadas de</label><input type="date" id="licDe" value="' + iso(de) + '"></div>'
      + '<div><label id="licAteR">Propostas até</label><input type="date" id="licAte" value="' + iso(ate) + '"></div>'
      + '<div><label>Modalidade</label><select id="licMod">' + opt('', 'Todas', !p.mod) + MODS.map(function(x){ return opt(x[0], x[1], String(p.mod) === String(x[0])); }).join('') + '</select></div>'
      + '<div><label>Tipo de objeto</label><select id="licTipo">' + Object.keys(TIPOS).map(function(k){ return opt(k, TIPOS[k].nome, (p.tipo || 'obras') === k); }).join('') + '</select></div>'
      + '<div><label>Palavras-chave (vírgula = qualquer uma)</label><input type="text" id="licPal" value="' + esc(p.pal || '') + '" placeholder="ex.: asfalto, drenagem"></div>'
      + '<div><label>Valor estimado mínimo (R$)</label><input type="text" id="licVmin" value="' + esc(p.vmin || '') + '" placeholder="ex.: 100.000"></div>'
      + '<div><label>Valor estimado máximo (R$)</label><input type="text" id="licVmax" value="' + esc(p.vmax || '') + '"></div>'
      + '</div>'
      + '<div style="margin-top:8px"><label>Estados (região: <span id="licReg">' + Object.keys(REGIOES).map(function(r){ return '<a href="#" data-reg="' + r + '">' + r + '</a>'; }).join(' · ') + ' · <a href="#" data-reg="nenhum">limpar</a></span>)</label>'
      + '<div class="ufs" id="licUfs">' + UFS.map(function(u){ return '<label><input type="checkbox" value="' + u + '"' + (ufSel.indexOf(u) >= 0 ? ' checked' : '') + '>' + u + '</label>'; }).join('') + '</div></div>'
      + '<div class="f" style="margin-top:8px"><div><label>Município (só com 1 estado marcado)</label><select id="licMun"><option value="">Todos os municípios</option></select></div>'
      + '<div><label>Ou municípios pelo nome (vírgula)</label><input type="text" id="licMunTx" value="' + esc(p.munTx || '') + '" placeholder="ex.: Macaé, Rio das Ostras, Cabo Frio"></div>'
      + '<div><label>Órgão (nome ou CNPJ, opcional)</label><input type="text" id="licOrg" value="' + esc(p.org || '') + '"></div>'
      + '<div><label>Mostrar</label><select id="licVer">' + opt('todas', 'Todas as encontradas', true) + opt('fav', 'Só as que estou acompanhando (⭐)') + '</select></div></div>'
      + '<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap;align-items:center"><button class="bt az" type="button" id="licBuscar">🔎 Buscar</button>'
      + '<button class="bt cz" type="button" id="licParar" disabled>⏹ Parar</button>'
      + '<button class="bt vd" type="button" id="licXlsx" disabled>📊 Exportar Excel</button>'
      + '<a class="bt cz" id="licPortal" target="_blank" rel="noopener" style="text-decoration:none">Abrir a busca no portal do PNCP ↗</a>'
      + '<span class="ajuda">Dica: com “Todos os municípios” e vários estados a busca pode levar alguns minutos (o PNCP entrega 50 por página).</span></div>'
      + '<div class="st" id="licSt">Escolha os filtros e toque em Buscar.</div>'
      + '<div class="res" id="licRes"></div></div></div>';
    document.body.appendChild(m);
    $('licFechar').onclick = fechar;
    $('licModo').onchange = ajustarModo;
    $('licBuscar').onclick = buscar;
    $('licParar').onclick = function(){ EST.parar = true; };
    $('licXlsx').onclick = exportar;
    $('licVer').onchange = filtrarMostrar;
    ['licTipo', 'licPal', 'licVmin', 'licVmax', 'licMunTx', 'licOrg'].forEach(function(id){ $(id).addEventListener('change', function(){ guardar(); if(EST.res.length) filtrarMostrar(); }); });
    $('licUfs').addEventListener('change', function(){ guardar(); carregarMun(); });
    $('licReg').onclick = function(e){
      var a = e.target.closest('a'); if(!a) return; e.preventDefault();
      var r = a.getAttribute('data-reg'), l = REGIOES[r] || [];
      Array.prototype.forEach.call($('licUfs').querySelectorAll('input'), function(i){ i.checked = l.indexOf(i.value) >= 0; });
      guardar(); carregarMun();
    };
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && m.style.display === 'flex') fechar(); });
    ajustarModo(); carregarMun(p.mun);
    return m;
  }
  function fechar(){ var m = $('modalLic'); if(m) m.style.display = 'none'; }
  function ufsMarcadas(){ return Array.prototype.filter.call($('licUfs').querySelectorAll('input'), function(i){ return i.checked; }).map(function(i){ return i.value; }); }
  function ajustarModo(){
    var pub = $('licModo').value === 'publicacao';
    $('licDeW').style.display = pub ? '' : 'none';
    $('licAteR').textContent = pub ? 'Publicadas até' : 'Propostas até';
    var ate = deIso($('licAte').value), h = hoje();
    if(pub && ate && ate > h) $('licAte').value = iso(h);
    if(!pub && ate && ate <= h){ var a = new Date(h); a.setDate(a.getDate() + 60); $('licAte').value = iso(a); }
    guardar(); linkPortal();
  }
  function carregarMun(sel){
    var u = ufsMarcadas(), s = $('licMun');
    if(u.length !== 1){ s.innerHTML = '<option value="">' + (u.length ? 'Todos (vários estados marcados)' : 'Marque um estado') + '</option>'; s.disabled = u.length !== 1; linkPortal(); return; }
    s.disabled = false; s.innerHTML = '<option value="">Carregando municípios…</option>';
    municipios(u[0]).then(function(l){
      if(ufsMarcadas().join() !== u.join()) return;
      s.innerHTML = '<option value="">Todos os municípios de ' + u[0] + '</option>' + l.map(function(m){ return opt(m.id, m.nome, sel && String(sel) === m.id); }).join('');
      if(!l.length) s.innerHTML = '<option value="">Todos (lista do IBGE indisponível: use o campo pelo nome)</option>';
      s.onchange = function(){ guardar(); linkPortal(); };
      linkPortal();
    });
  }
  function guardar(){
    if(!$('licModo')) return;
    salvarPref({modo: $('licModo').value, mod: $('licMod').value, tipo: $('licTipo').value, pal: $('licPal').value, vmin: $('licVmin').value, vmax: $('licVmax').value,
      ufs: ufsMarcadas(), mun: $('licMun').value, munTx: $('licMunTx').value, org: $('licOrg').value});
  }
  function linkPortal(){
    var a = $('licPortal'); if(!a) return;
    var q = ['status=' + ($('licModo').value === 'publicacao' ? 'todos' : 'recebendo_proposta'), 'pagina=1', 'tipos_documento=edital'];
    var u = ufsMarcadas(); if(u.length) q.push('ufs=' + u.join('|'));
    var pal = $('licPal').value.trim(); if(pal) q.push('q=' + encodeURIComponent(pal.split(',')[0].trim()));
    a.href = 'https://pncp.gov.br/app/editais?' + q.join('&');
  }

  /* ---------- busca ---------- */
  function urlPagina(modo, ufs1, mun, mod, pag){
    var p = [];
    if(modo === 'publicacao'){ p.push('dataInicial=' + ymd(deIso($('licDe').value))); }
    p.push('dataFinal=' + ymd(deIso($('licAte').value)));
    if(mod) p.push('codigoModalidadeContratacao=' + mod);
    if(ufs1) p.push('uf=' + ufs1);
    if(mun) p.push('codigoMunicipioIbge=' + mun);
    p.push('pagina=' + pag, 'tamanhoPagina=50');
    return API + modo + '?' + p.join('&');
  }
  function chave(x){ return x.numeroControlePNCP || ((x.orgaoEntidade || {}).cnpj + '-' + x.anoCompra + '-' + x.sequencialCompra); }
  function buscar(){
    guardar();
    var modo = $('licModo').value, ufs = ufsMarcadas(), mun = $('licMun').disabled ? '' : $('licMun').value, mod = $('licMod').value;
    var ate = deIso($('licAte').value), de = deIso($('licDe').value), h = hoje();
    if(!ate){ st('Informe a data.', 1); return; }
    if(modo === 'publicacao'){
      if(!de || de > ate){ st('A data inicial precisa ser antes da final.', 1); return; }
      if((ate - de) / 864e5 > 365){ st('No modo “Publicadas”, use no máximo 1 ano de período.', 1); return; }
    } else if(ate <= h){ st('“Propostas até” precisa ser uma data futura.', 1); return; }
    var mods = mod ? [mod] : (modo === 'publicacao' ? [6, 4, 5, 7, 8] : [null]);
    var lotes = [];
    (ufs.length ? ufs : [null]).forEach(function(u){ mods.forEach(function(md){ lotes.push({uf: u, mod: md}); }); });
    EST.res = []; EST.parar = false;
    var vistos = {}, paginas = 0, total = 0, MAXPAG = 120;
    $('licBuscar').disabled = true; $('licParar').disabled = false; $('licXlsx').disabled = true; $('licRes').innerHTML = '';
    if(modo === 'publicacao' && !mod) st('No modo “Publicadas” o PNCP exige a modalidade: vou buscar Pregão e Concorrência (eletrônicos e presenciais) e Dispensa.');
    var i = 0;
    function proximoLote(){
      if(EST.parar || i >= lotes.length || paginas >= MAXPAG) return Promise.resolve();
      var L = lotes[i++];
      function pagina(n){
        if(EST.parar || paginas >= MAXPAG) return Promise.resolve();
        st('Buscando no PNCP… ' + (L.uf || 'Brasil') + (L.mod ? ' · ' + nomeMod(L.mod) : '') + ' · página ' + n + ' · ' + EST.res.length + ' licitações lidas');
        paginas++;
        return getJson(urlPagina(modo, L.uf, mun, L.mod, n)).then(function(j){
          var data = (j && (j.data || j.content)) || [];
          total += data.length;
          data.forEach(function(x){ var k = chave(x); if(!vistos[k]){ vistos[k] = 1; EST.res.push(x); } });
          filtrarMostrar(true);
          var rest = j && (j.paginasRestantes !== undefined ? j.paginasRestantes : ((j.totalPaginas || 0) - n));
          if(rest > 0 && data.length) return espera(250).then(function(){ return pagina(n + 1); });
        });
      }
      return pagina(1).then(proximoLote);
    }
    proximoLote().then(function(){
      fim();
      var msg = EST.res.length + ' licitação(ões) lida(s) do PNCP; ' + EST.filtrados.length + ' com os seus filtros.';
      if(EST.parar) msg += ' Busca interrompida.';
      if(paginas >= MAXPAG) msg += ' Parei em ' + MAXPAG + ' páginas: escolha um município, uma modalidade ou menos estados para ver tudo.';
      if(VIA !== null && VIA >= 0) msg += ' (lido por um intermediário público, porque o navegador não deixou ler o PNCP direto)';
      st(msg);
    }).catch(function(e){
      fim();
      st('⚠️ ' + e.message + ' Verifique a internet ou use o botão “Abrir a busca no portal do PNCP”.' + (EST.res.length ? ' Mostrando o que já foi lido.' : ''), 1);
    });
  }
  function fim(){ $('licBuscar').disabled = false; $('licParar').disabled = true; $('licXlsx').disabled = !EST.filtrados.length; }
  function st(t, erro){ var s = $('licSt'); s.textContent = t; s.style.background = erro ? '#fee2e2' : '#f1f5f9'; s.style.color = erro ? '#991b1b' : ''; }
  function nomeMod(c){ var x = MODS.filter(function(m){ return String(m[0]) === String(c); })[0]; return x ? x[1] : ''; }

  /* ---------- filtros na tela ---------- */
  function texto(x){ return sem([x.objetoCompra, x.informacaoComplementar, x.processo].join(' ')); }
  function filtrar(){
    var tipo = TIPOS[$('licTipo').value] || TIPOS.todos;
    var pal = $('licPal').value.split(',').map(function(s){ return sem(s.trim()); }).filter(Boolean);
    var vmin = numBr($('licVmin').value), vmax = numBr($('licVmax').value);
    var munTx = $('licMunTx').value.split(',').map(function(s){ return sem(s.trim()); }).filter(Boolean);
    var org = sem($('licOrg').value.trim()), orgNum = org.replace(/\D/g, '');
    var f = favs(), soFav = $('licVer').value === 'fav';
    return EST.res.filter(function(x){
      if(soFav && !f[chave(x)]) return false;
      var t = texto(x);
      if(tipo.p.length && !tipo.p.some(function(p){ return t.indexOf(p) >= 0; })) return false;
      if(pal.length && !pal.some(function(p){ return t.indexOf(p) >= 0; })) return false;
      var v = Number(x.valorTotalEstimado) || 0;
      if(vmin !== null && v < vmin) return false;
      if(vmax !== null && vmax > 0 && v > vmax) return false;
      var un = x.unidadeOrgao || {}, oe = x.orgaoEntidade || {};
      if(munTx.length && !munTx.some(function(m){ return sem(un.municipioNome) === m || sem(un.municipioNome).indexOf(m) === 0; })) return false;
      if(org && !(sem(oe.razaoSocial).indexOf(org) >= 0 || sem(un.nomeUnidade).indexOf(org) >= 0 || (orgNum.length >= 8 && String(oe.cnpj || '').indexOf(orgNum) === 0))) return false;
      return true;
    });
  }
  var ORD = {k: 'enc', dir: 1};
  function ordenar(l){
    var k = ORD.k, d = ORD.dir;
    function val(x){
      if(k === 'enc') return x.dataEncerramentoProposta || '9999';
      if(k === 'ab') return x.dataAberturaProposta || '9999';
      if(k === 'pub') return x.dataPublicacaoPncp || '';
      if(k === 'val') return Number(x.valorTotalEstimado) || 0;
      if(k === 'mun') return sem((x.unidadeOrgao || {}).municipioNome);
      if(k === 'org') return sem((x.orgaoEntidade || {}).razaoSocial);
      return '';
    }
    return l.slice().sort(function(a, b){ var x = val(a), y = val(b); return (x > y ? 1 : x < y ? -1 : 0) * d; });
  }
  function linkPncp(x){
    var oe = x.orgaoEntidade || {};
    return oe.cnpj && x.anoCompra && x.sequencialCompra ? 'https://pncp.gov.br/app/editais/' + oe.cnpj + '/' + x.anoCompra + '/' + x.sequencialCompra : '';
  }
  function filtrarMostrar(andando){
    EST.filtrados = ordenar(filtrar());
    var f = favs(), h = Date.now();
    var cab = [['', '⭐'], ['org', 'Órgão / município'], ['', 'Modalidade'], ['', 'Objeto'], ['val', 'Valor estimado'], ['ab', 'Abertura das propostas'], ['enc', 'Encerramento'], ['', 'Links']];
    var max = 400, l = EST.filtrados.slice(0, max);
    var html = '<table><tr>' + cab.map(function(c){ return '<th' + (c[0] ? ' data-ord="' + c[0] + '" title="Ordenar"' : '') + (c[1] === 'Modalidade' ? ' class="esc"' : '') + '>' + c[1] + (ORD.k === c[0] ? (ORD.dir > 0 ? ' ▲' : ' ▼') : '') + '</th>'; }).join('') + '</tr>';
    l.forEach(function(x){
      var oe = x.orgaoEntidade || {}, un = x.unidadeOrgao || {}, k = chave(x), lk = linkPncp(x);
      var enc = x.dataEncerramentoProposta ? new Date(x.dataEncerramentoProposta).getTime() : 0, dias = enc ? Math.ceil((enc - h) / 864e5) : null;
      html += '<tr><td><button class="fav" type="button" data-fav="' + esc(k) + '" title="Acompanhar">' + (f[k] ? '⭐' : '☆') + '</button></td>'
        + '<td><b>' + esc(oe.razaoSocial) + '</b><br>' + esc(un.nomeUnidade && un.nomeUnidade !== oe.razaoSocial ? un.nomeUnidade + ' · ' : '') + esc(un.municipioNome) + '/' + esc(un.ufSigla) + '</td>'
        + '<td class="esc">' + esc(x.modalidadeNome) + (x.srp ? '<br><span class="tag">Registro de preços</span>' : '') + '<br><span style="color:#64748b">' + esc(x.numeroCompra ? 'Nº ' + x.numeroCompra + '/' + x.anoCompra : '') + '</span></td>'
        + '<td class="obj">' + esc(x.objetoCompra) + (x.situacaoCompraNome ? '<br><span class="tag">' + esc(x.situacaoCompraNome) + '</span>' : '') + (x.modoDisputaNome ? '<span class="tag">' + esc(x.modoDisputaNome) + '</span>' : '') + '</td>'
        + '<td style="text-align:right;white-space:nowrap">' + moeda(x.valorTotalEstimado) + '</td>'
        + '<td style="white-space:nowrap">' + dataBr(x.dataAberturaProposta) + '</td>'
        + '<td style="white-space:nowrap">' + dataBr(x.dataEncerramentoProposta) + (dias !== null && dias >= 0 ? '<br><span class="tag' + (dias <= 5 ? ' urg' : '') + '">' + (dias === 0 ? 'hoje' : 'faltam ' + dias + ' dia(s)') + '</span>' : '') + '</td>'
        + '<td class="lnk">' + (lk ? '<a href="' + esc(lk) + '" target="_blank" rel="noopener">Edital no PNCP ↗</a>' : '') + (x.linkSistemaOrigem ? '<a href="' + esc(x.linkSistemaOrigem) + '" target="_blank" rel="noopener">Sistema do órgão ↗</a>' : '') + '</td></tr>';
    });
    html += '</table>';
    if(EST.filtrados.length > max) html += '<div class="ajuda">Mostrando ' + max + ' de ' + EST.filtrados.length + '. Refine os filtros ou exporte para o Excel para ver todas.</div>';
    if(!EST.filtrados.length) html = andando ? '' : '<div class="st">Nenhuma licitação com esses filtros entre as ' + EST.res.length + ' lidas. Experimente “Todos os objetos”, outras palavras-chave ou um prazo maior.</div>';
    $('licRes').innerHTML = html;
    Array.prototype.forEach.call($('licRes').querySelectorAll('th[data-ord]'), function(th){
      th.onclick = function(){ var k = th.getAttribute('data-ord'); ORD.dir = ORD.k === k ? -ORD.dir : 1; ORD.k = k; filtrarMostrar(); };
    });
    Array.prototype.forEach.call($('licRes').querySelectorAll('button[data-fav]'), function(b){
      b.onclick = function(){
        var k = b.getAttribute('data-fav'), f = favs();
        if(f[k]) delete f[k]; else { var x = EST.res.filter(function(r){ return chave(r) === k; })[0]; f[k] = {em: new Date().toISOString(), objeto: x ? x.objetoCompra : ''}; }
        salvarFavs(f); b.textContent = f[k] ? '⭐' : '☆';
      };
    });
    if(!andando) $('licXlsx').disabled = !EST.filtrados.length;
  }

  /* ---------- Excel ---------- */
  function exportar(){
    if(typeof XLSX === 'undefined'){ alert('A biblioteca do Excel ainda não carregou. Tente de novo em alguns segundos.'); return; }
    var l = [['Órgão', 'CNPJ', 'Unidade', 'Município', 'UF', 'Modalidade', 'Número', 'Processo', 'Objeto', 'Valor estimado (R$)', 'Situação', 'Abertura das propostas', 'Encerramento das propostas', 'Publicação no PNCP', 'Registro de preços', 'Edital no PNCP', 'Sistema do órgão', 'Nº de controle PNCP']];
    EST.filtrados.forEach(function(x){
      var oe = x.orgaoEntidade || {}, un = x.unidadeOrgao || {};
      l.push([oe.razaoSocial || '', oe.cnpj || '', un.nomeUnidade || '', un.municipioNome || '', un.ufSigla || '', x.modalidadeNome || '', x.numeroCompra ? x.numeroCompra + '/' + x.anoCompra : '', x.processo || '',
        x.objetoCompra || '', Number(x.valorTotalEstimado) || 0, x.situacaoCompraNome || '', dataBr(x.dataAberturaProposta), dataBr(x.dataEncerramentoProposta), dataBr(x.dataPublicacaoPncp),
        x.srp ? 'Sim' : 'Não', linkPncp(x), x.linkSistemaOrigem || '', x.numeroControlePNCP || '']);
    });
    var ws = XLSX.utils.aoa_to_sheet(l);
    ws['!cols'] = [{wch: 40}, {wch: 16}, {wch: 30}, {wch: 18}, {wch: 4}, {wch: 22}, {wch: 12}, {wch: 18}, {wch: 80}, {wch: 16}, {wch: 16}, {wch: 18}, {wch: 18}, {wch: 18}, {wch: 8}, {wch: 50}, {wch: 50}, {wch: 30}];
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Licitações');
    XLSX.writeFile(wb, 'Licitacoes_PNCP_' + iso(hoje()) + '.xlsx');
  }

  window.orc2BuscarLicitacoes = function(){ var m = montar(); m.style.display = 'flex'; linkPortal(); };
  window.__orc2Lic = {filtrar: filtrar, urlPagina: urlPagina, TIPOS: TIPOS, MODS: MODS, est: EST};
})();
/* ===== FIM PATCH ORC2-LIC-01 ===== */
