/* EQUIPE-01 (26/12/2026) — "👥 Equipe confere": orçamento, planilha, projeto, relatório ou memória de cálculo.
   Tudo é lido NO APARELHO, sem IA e sem enviar o arquivo. Cada especialista olha a sua parte:
   Orçamento (contas) · Jurídico (leis e jurisprudência) · Normas técnicas · Conferente (coerência do documento).
   Corrige o que é conta exata (cópia corrigida do .xlsx); o que é decisão vira apontamento com a sugestão.
   window.TCEquipe: conferirTexto(txt) · conferirTabela(linhas) · ler(File) · corrigirXlsx(lido, ach) · extenso(centavos) */
(function () {
  'use strict';
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  /* número em português ("1.234,56") ou da planilha (1234.56); null se não for número */
  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    var s = String(v == null ? '' : v).replace(/R\$|\s|\u00a0/g, ''); if (!/^-?[\d.,]+%?$/.test(s) || !/\d/.test(s)) return null;
    s = s.replace('%', '');
    if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    var n = Number(s); return isFinite(n) ? n : null;
  }
  function br(n, c) { return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: c == null ? 2 : c, maximumFractionDigits: c == null ? 2 : c }); }
  function rs(n) { return 'R$ ' + br(n); }
  /* centavos sem erro de ponto flutuante */
  function trunc2(x) { return Math.floor(Number((x * 100).toFixed(6))) / 100; }
  function arr2(x) { return Math.round(Number((x * 100).toFixed(6))) / 100; }
  function igual(a, b) { return Math.abs(a - b) < 0.00501; }

  /* ───────── valor por extenso ───────── */
  var U = ['', 'um', 'dois', 'tres', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'],
    D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'],
    C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  function cem(n) { if (n === 100) return 'cem'; var o = []; if (n >= 100) { o.push(C[Math.floor(n / 100)]); n %= 100; } if (n >= 20) { o.push(D[Math.floor(n / 10)]); n %= 10; } if (n) o.push(U[n]); return o.join(' e '); }
  function extenso(cent) {
    var r = Math.floor(cent / 100), c = cent % 100, o = [], mi = Math.floor(r / 1e6), m = Math.floor(r / 1000) % 1000, u = r % 1000;
    if (mi) o.push(cem(mi) + (mi === 1 ? ' milhao' : ' milhoes')); if (m) o.push((m === 1 ? '' : cem(m) + ' ') + 'mil'); if (u) o.push((o.length && (u < 100 || u % 100 === 0) ? 'e ' : '') + cem(u));
    var t = r ? o.join(' ') + (mi && !m && !u ? ' de' : '') + (r === 1 ? ' real' : ' reais') : '';
    return t + (c ? (t ? ' e ' : '') + cem(c) + (c === 1 ? ' centavo' : ' centavos') : '');
  }
  /* compara só as palavras de número: "Um mil, duzentos e…" = "mil duzentos e…" */
  function chaveExt(t) { return norm(t).replace(/catorze/g, 'quatorze').replace(/cincoenta/g, 'cinquenta').replace(/[^a-z ]/g, ' ').replace(/\b(e|de|reais|real|um(?= mil\b))\b/g, ' ').replace(/centavos?/g, 'cent').replace(/\s+/g, ' ').trim(); }

  /* ───────── tabela de orçamento ───────── */
  var COL = { item: /^item|^n[ºo°.]?$/, cod: /cod|refer/, desc: /descri|discrimina|especifica|servico/, un: /^un(id)?\b|^un$|unidade/, qtd: /quant|^qtd|^qde/, unit: /unit|preco|custo|valor/, total: /total|parcial|subtotal/ };
  function letra(i) { var s = ''; i++; while (i) { s = String.fromCharCode(65 + (i - 1) % 26) + s; i = Math.floor((i - 1) / 26); } return s; }
  function achaTabela(L) {
    for (var i = 0; i < Math.min(L.length, 80); i++) {
      var h = (L[i] || []).map(function (x) { return norm(x).replace(/\s+/g, ' ').trim(); }), de = -1, qt = -1, un = -1, it = -1, cod = -1;
      h.forEach(function (t, j) { if (!t || t.length > 60) return;
        if (qt < 0 && COL.qtd.test(t)) qt = j; else if (de < 0 && COL.desc.test(t)) de = j; else if (un < 0 && COL.un.test(t) && !/preco|custo|valor/.test(t)) un = j; else if (it < 0 && COL.item.test(t)) it = j; else if (cod < 0 && COL.cod.test(t)) cod = j; });
      if (qt < 0 || de < 0) continue;
      var nums = [], prox = (L[i + 1] || []).map(norm);
      for (var k = qt + 1; k < Math.max(h.length, prox.length); k++) { var t2 = (h[k] || '') + ' ' + (prox[k] || ''); if (COL.unit.test(t2) || COL.total.test(t2)) nums.push(k); }
      if (nums.length >= 2) return { lin: i, item: it, cod: cod, desc: de, un: un, qtd: qt, nums: nums, tit: h };
    }
    return null;
  }
  /* L = linhas (matriz). aba = nome da aba. Devolve { ach:[…], T, itens } */
  function conferirTabela(L, aba) {
    var T = achaTabela(L), ach = []; if (!T) return { ach: ach, T: null, itens: [] };
    var itens = [], tit = [], fim = [], bdi = [];
    for (var i = T.lin + 1; i < L.length; i++) {
      var r = L[i] || [], q = num(r[T.qtd]), txt = r.map(function (x) { return x == null ? '' : String(x); }).join(' ');
      var vals = T.nums.map(function (c) { return num(r[c]); });
      if (q != null && vals.filter(function (v) { return v != null; }).length >= 2) itens.push({ i: i, r: r, q: q });
      else if (/\bbdi\b/.test(norm(txt)) && !/\btotal\b/.test(norm(txt))) bdi.push(r.map(num).filter(function (v) { return v != null; }));
      else if (/\btotal\b/.test(norm(txt))) fim.push({ i: i, r: r, txt: txt });
      else if (T.item >= 0 && /^\d+(\.\d+)*\.?$/.test(String(r[T.item] == null ? '' : r[T.item]).trim()) && vals.some(function (v) { return v != null; })) tit.push({ i: i, r: r });
    }
    if (!itens.length) return { ach: ach, T: T, itens: itens };
    /* par (unitário, total) que mais fecha a conta: a planilha pode ter preço sem e com BDI */
    var pares = []; T.nums.forEach(function (a) { T.nums.forEach(function (b) { if (b > a) pares.push([a, b]); }); });
    pares = pares.map(function (p) {
      var ok = 0, tr = 0, ar = 0, n = 0;
      itens.forEach(function (x) { var u = num(x.r[p[0]]), t = num(x.r[p[1]]); if (u == null || t == null) return; n++; var a = igual(trunc2(x.q * u), t), b = igual(arr2(x.q * u), t); if (a || b) ok++; if (a && !b) tr++; if (b && !a) ar++; });
      return { u: p[0], t: p[1], ok: ok, n: n, tr: tr, ar: ar };
    }).filter(function (p) { return p.n && p.ok >= Math.max(1, p.n * 0.5); }).sort(function (a, b) { return b.ok - a.ok; });
    /* cada coluna de total entra uma vez, com o seu melhor unitário */
    var usados = {}; pares = pares.filter(function (p) { if (usados[p.t]) return false; usados[p.t] = 1; return true; });
    if (!pares.length) { ach.push({ area: 'orc', st: 'aviso', t: 'Não achei colunas em que quantidade × unitário = total', d: 'Confira se a planilha tem quantidade, preço unitário e total no mesmo quadro' + (aba ? ' (aba ' + aba + ')' : '') + '.' }); return { ach: ach, T: T, itens: itens }; }
    function on(i, c) { return (aba ? aba + '!' : '') + letra(c) + (i + 1); }
    function nome(x) { return [T.item >= 0 ? x.r[T.item] : '', String(x.r[T.desc] || '').slice(0, 60)].filter(String).join(' — '); }
    pares.forEach(function (p) {
      var f = p.tr >= p.ar ? trunc2 : arr2, ss = 0;
      itens.forEach(function (x) {
        var u = num(x.r[p.u]), t = num(x.r[p.t]); if (u == null || t == null) return;
        var c = igual(trunc2(x.q * u), t) || igual(arr2(x.q * u), t);
        if (!c) { var v = f(x.q * u); ach.push({ area: 'orc', st: 'erro', t: 'Total do item errado: ' + nome(x), d: br(x.q, 4).replace(/0+$/, '').replace(/,$/, '') + ' × ' + br(u) + ' = ' + rs(v) + ', mas está ' + rs(t) + ' (diferença ' + rs(t - v) + ')', on: on(x.i, p.t), fix: { aba: aba, i: x.i, c: p.t, de: t, para: v } }); ss += Math.round(v * 100); }
        else ss += Math.round(t * 100);
      });
      var soma = ss / 100;
      /* totais do rodapé: soma, soma com BDI ou só um valor sem relação */
      fim.forEach(function (x) {
        var t = num(x.r[p.t]); if (t == null) return; var n = norm(x.txt);
        if (/\b(sub ?total|total d[oe]s? (item|etapa|grupo))\b/.test(n) || igual(t, soma)) return;
        if (/bdi|acumulad|%/.test(n)) return;
        /* BDI somado no rodapé: total = soma + BDI (valor ou percentual) */
        if (bdi.some(function (vs) { return vs.some(function (v) { return igual(soma + v, t) || Math.abs(soma * (1 + v / 100) - t) < 0.02 || Math.abs(soma * (1 + v) - t) < 0.02; }); })) return;
        if (bdi.length || Math.abs(t - soma) > 0.2 * soma) { ach.push({ area: 'orc', st: 'aviso', t: 'Confira o total da linha ' + (x.i + 1), d: 'Soma dos ' + itens.length + ' itens = ' + rs(soma) + '; na linha está ' + rs(t) + '. Pode ser outro quadro ou BDI à parte; por isso não corrijo sozinho.', on: on(x.i, p.t) }); return; }
        ach.push({ area: 'orc', st: 'erro', t: 'Total geral não fecha com a soma dos itens', d: 'Soma dos ' + itens.length + ' itens = ' + rs(soma) + '; na linha está ' + rs(t) + ' (diferença ' + rs(t - soma) + ')', on: on(x.i, p.t), fix: { aba: aba, i: x.i, c: p.t, de: t, para: soma, geral: 1 } });
      });
      /* títulos de etapa: soma dos itens que começam com o mesmo número */
      if (T.item >= 0) tit.forEach(function (x) {
        var t = num(x.r[p.t]), k = String(x.r[T.item]).trim().replace(/\.$/, ''); if (t == null) return;
        var fs = itens.filter(function (y) { return String(y.r[T.item] || '').trim().indexOf(k + '.') === 0; }); if (!fs.length) return;
        var s = fs.reduce(function (a, y) { var u = num(y.r[p.u]), v = num(y.r[p.t]); if (v == null) return a; return a + Math.round((u != null && !igual(trunc2(y.q * u), v) && !igual(arr2(y.q * u), v) ? f(y.q * u) : v) * 100); }, 0) / 100;
        if (!igual(s, t)) ach.push({ area: 'orc', st: 'erro', t: 'Subtotal da etapa ' + k + ' errado', d: 'Soma dos itens = ' + rs(s) + '; está ' + rs(t), on: on(x.i, p.t), fix: { aba: aba, i: x.i, c: p.t, de: t, para: s } });
      });
    });
    var cods = {};
    itens.forEach(function (x) {
      var un = T.un >= 0 ? norm(x.r[T.un]).replace(/[^a-z0-9]/g, '') : '', u = num(x.r[pares[0].u]), cod = T.cod >= 0 ? String(x.r[T.cod] || '').trim() : '';
      if (/^(un|und|unid|unidade|pc|cj)$/.test(un) && Math.abs(x.q - Math.round(x.q)) > 1e-9) ach.push({ area: 'orc', st: 'aviso', t: 'Quantidade quebrada em item por unidade: ' + nome(x), d: 'Está ' + br(x.q, 2) + ' ' + String(x.r[T.un]) + '. Item em unidade pede número inteiro.', on: on(x.i, T.qtd) });
      if (/^(vb|verba|gl|global|vbgl)$/.test(un)) ach.push({ area: 'jur', st: 'aviso', t: 'Item em verba ou global: ' + nome(x), d: 'A Súmula TCU 258 exige a composição do custo e não aceita unidade genérica. Detalhe o item.', on: on(x.i, T.un), q: 'Súmula 258 verba composição de custos' });
      if (x.q === 0) ach.push({ area: 'orc', st: 'aviso', t: 'Quantidade zero: ' + nome(x), d: 'Preencha ou retire o item.', on: on(x.i, T.qtd) });
      if (!u) ach.push({ area: 'orc', st: 'aviso', t: 'Item sem preço unitário: ' + nome(x), d: 'Confira o código e o banco de preços.', on: on(x.i, pares[0].u) });
      if (cod && u) { if (!cods[cod]) cods[cod] = { u: u, x: x }; else if (!igual(cods[cod].u, u)) ach.push({ area: 'orc', st: 'erro', t: 'Mesmo código com preços diferentes: ' + cod, d: rs(cods[cod].u) + ' na linha ' + (cods[cod].x.i + 1) + ' e ' + rs(u) + ' na linha ' + (x.i + 1) + '.', on: on(x.i, pares[0].u) }); }
    });
    return { ach: ach, T: T, itens: itens, pares: pares };
  }

  /* ───────── contas escritas no texto (memória de cálculo) ───────── */
  function avalia(e) {   /* + − × ÷ e parênteses, sem eval */
    var t = e.match(/\d[\d.,]*|[()+\-*/]/g) || [], p = 0;
    function fator() { var x = t[p++]; if (x === '(') { var v = soma(); if (t[p++] !== ')') throw 0; return v; } if (x === '-') return -fator(); var n = num(String(x).replace(/[.,]$/, '')); if (n == null) throw 0; return n; }
    function mult() { var v = fator(); while (t[p] === '*' || t[p] === '/') { var o = t[p++], w = fator(); v = o === '*' ? v * w : v / w; } return v; }
    function soma() { var v = mult(); while (t[p] === '+' || t[p] === '-') { var o = t[p++], w = mult(); v = o === '+' ? v + w : v - w; } return v; }
    var r = soma(); if (p !== t.length || !isFinite(r)) throw 0; return r;
  }
  var N1 = '\\d[\\d.,]*', UNI = '(?:\\s?(?:m²|m³|m2|m3|cm|mm|km|kg|kn|mpa|t|un|m|l|h|dias?|meses|%))?';
  var RE_CONTA = new RegExp('((?:\\(\\s*)*' + N1 + UNI + '(?:\\s*\\)?\\s*(?:[x×*÷/+\\-–])\\s*\\(?\\s*' + N1 + UNI + '\\s*\\)?)+)\\s*=\\s*(?:R\\$\\s*)?(' + N1 + ')', 'gi');
  function contas(txt) {
    var ach = [], m, n = 0; RE_CONTA.lastIndex = 0;
    txt = txt.replace(/R\$\s*/g, '');
    while ((m = RE_CONTA.exec(txt))) {
      var bruto = m[1], alvo = m[2].replace(/[.,]$/, '');
      if (/%|\d\s*(cm|mm|km)\b/i.test(bruto) || /\d\/\d{4}\b|\d{1,2}\/\d{1,2}\/\d/.test(bruto)) continue;   /* unidade misturada, porcentagem ou data */
      var e = bruto.replace(/(\d)\s?(m²|m³|m2|m3|kg|kn|mpa|un|dias?|meses|[tmlh])(?![a-zà-ú\d])/gi, '$1').replace(/[x×]/gi, '*').replace(/÷/g, '/').replace(/–/g, '-');
      var v; try { v = avalia(e); } catch (x) { continue; }
      var a = num(alvo); if (a == null) continue; n++;
      var casas = (alvo.split(',')[1] || '').length, tol = Math.pow(10, -casas) * 1.01;   /* aceita arredondado ou truncado */
      if (Math.abs(v - a) > tol) ach.push({ area: 'orc', st: 'erro', t: 'Conta errada na memória', d: bruto.trim() + ' = ' + br(v, Math.max(2, casas)) + ', mas está ' + alvo, on: trecho(txt, m.index, m[0].length) });
    }
    return { ach: ach, n: n };
  }
  function trecho(t, i, n) { return '“…' + t.slice(Math.max(0, i - 40), i + n + 25).replace(/\s+/g, ' ').trim() + '…”'; }

  /* ───────── leis, jurisprudência e normas ───────── */
  /* limite de dispensa de obras por ano (art. 75, I); ano novo: acrescentar aqui e em DISPENSA (scripts/orcamento2/especialista.js) */
  var LIM = { 2026: ['130.984,20', 'Decreto 12.807/2025'] };
  var ANO = Math.max(2026, new Date().getFullYear()), VIG = LIM[ANO];
  var DISP = { '119.812,02': '2024 (Decreto 11.871/2023)', '125.451,15': '2025 (Decreto 12.343/2024)', '100.000,00': '2021 (texto original da lei)' };
  Object.keys(LIM).forEach(function (a) { if (Number(a) !== ANO && (VIG || Number(a) < 2027)) DISP[LIM[a][0]] = a + ' (' + LIM[a][1] + ')'; });
  var LEIS = [
    { re: /lei\s*(?:federal\s*)?(?:n[.ºo°]*\s*)?8\.?666/gi, t: 'Lei 8.666/1993 está revogada', d: 'Revogada em 30/12/2023 pelo art. 193 da Lei 14.133/2021. Só vale para contrato assinado ou licitação aberta sob ela (arts. 190 e 191). Processo novo: Lei 14.133/2021.', q: 'Lei 14.133 obras' },
    { re: /lei\s*(?:federal\s*)?(?:n[.ºo°]*\s*)?10\.?520/gi, t: 'Lei 10.520/2002 (pregão) está revogada', d: 'Revogada em 30/12/2023 pelo art. 193 da Lei 14.133/2021. Processo novo cita a Lei 14.133/2021.', q: 'Lei 14.133 obras' },
    { re: /lei\s*(?:federal\s*)?(?:n[.ºo°]*\s*)?12\.?462/gi, t: 'RDC (Lei 12.462/2011, arts. 1º a 47-A) está revogado', d: 'Revogado em 30/12/2023 pelo art. 193 da Lei 14.133/2021.', q: 'Lei 14.133 obras' }
  ];
  var NORMAS = [
    { re: /NBR\s*(?:NM\s*)?6118[:/\s-]*(1978|2003|2007|2014|2023)?/gi, ok: /2026/, t: 'NBR 6118: cite a edição atual', d: 'A Emenda 1 de 11/03/2026 atualizou a edição de 2023 (as duas juntas valem como NBR 6118:2026).' },
    { re: /NBR\s*9781(?!-)[:/\s-]*(1987|2013)?/gi, ok: /2026/, t: 'NBR 9781 agora tem duas partes', d: 'Desde janeiro de 2026: 9781-1 (requisitos) e 9781-2 (ensaios).' },
    { re: /NBR\s*15953[:/\s-]*(2011)?/gi, ok: /2026/, t: 'NBR 15953 tem edição nova', d: 'Edição de maio de 2026, com execução e manutenção.' }
  ];
  function conferirTexto(txt) {
    txt = String(txt || ''); var ach = [], m;
    LEIS.forEach(function (l) { l.re.lastIndex = 0; m = l.re.exec(txt); if (m) { var n = (txt.match(l.re) || []).length; ach.push({ area: 'jur', st: 'erro', t: l.t, d: l.d + ' Aparece ' + n + ' vez(es).', on: trecho(txt, m.index, m[0].length), q: l.q }); } });
    NORMAS.forEach(function (l) { l.re.lastIndex = 0; while ((m = l.re.exec(txt))) { var viz = txt.slice(m.index, m.index + m[0].length + 8); if (l.ok.test(viz)) continue; ach.push({ area: 'nor', st: 'aviso', t: l.t, d: l.d + (m[1] ? ' O documento cita a de ' + m[1] + '.' : ' O documento não diz a edição.'), on: trecho(txt, m.index, m[0].length), q: l.t }); break; } });
    Object.keys(DISP).forEach(function (v) { var i = txt.indexOf(v); if (i < 0 || !/dispensa|art\.?\s*75/i.test(txt.slice(Math.max(0, i - 250), i + 250))) return; ach.push({ area: 'jur', st: 'erro', t: 'Limite de dispensa de outro ano: R$ ' + v, d: 'Esse valor é de ' + DISP[v] + '. ' + (VIG ? 'Para obras em ' + ANO + ' o limite é R$ ' + VIG[0] + ' (' + VIG[1] + ').' : 'Confira o limite de ' + ANO + ' na portaria do Ministério da Gestão.') + ' Processo do ano anterior segue o limite daquele ano.', on: trecho(txt, i, v.length), q: 'dispensa obras valor' }); });
    if (/\bverba\b/i.test(txt) && /or[çc]amento|planilha|composi/i.test(txt)) { m = /\bverba\b/i.exec(txt); ach.push({ area: 'jur', st: 'aviso', t: 'O texto fala em "verba"', d: 'Se for unidade de item do orçamento, a Súmula TCU 258 exige composição do custo.', on: trecho(txt, m.index, 5), q: 'Súmula 258 verba' }); }
    var k = contas(txt); ach = ach.concat(k.ach);
    /* valor × extenso */
    var re = /R\$\s*([\d.]+,\d{2})\s*\(([^)]{5,220})\)/g, ne = 0;
    while ((m = re.exec(txt))) { if (!/rea(l|is)|centavo/i.test(m[2])) continue; ne++; var c = Math.round(num(m[1]) * 100), e = extenso(c); if (chaveExt(e) !== chaveExt(m[2])) ach.push({ area: 'con', st: 'erro', t: 'Valor por extenso não confere com o número', d: 'R$ ' + m[1] + ' por extenso é: ' + acento(e) + '.', on: trecho(txt, m.index, m[0].length) }); }
    /* valores globais diferentes no mesmo documento */
    var vg = {}; re = /valor\s+(?:total|global|estimado|m[áa]ximo)(?:\s+(?:da|do|de|estimado|global|total|contrata[çc][ãa]o|obra|contrato|proposta|or[çc]amento|m[áa]ximo|é|[ée]\s+de))*\s*[:=]?\s*(?:é\s*de\s*)?R\$\s*([\d.]+,\d{2})/gi;
    while ((m = re.exec(txt))) if (num(m[1]) >= 1000) vg[m[1]] = (vg[m[1]] || 0) + 1; var vs = Object.keys(vg);
    if (vs.length > 1) ach.push({ area: 'con', st: 'aviso', t: 'O documento traz valores globais diferentes', d: vs.map(function (v) { return 'R$ ' + v + ' (' + vg[v] + '×)'; }).join('; ') + '. Confira qual vale, ou se são coisas diferentes.' });
    /* campos esquecidos */
    var es = [[/\[\[[^\]]*\]\]/, 'campo destacado sem preencher'], [/_{6,}/, 'linha em branco para preencher'], [/\bX{3,}\b/, '“XXX” no texto'], [/#(REF|VALOR|DIV\/0|NOME|N\/D|NAME|VALUE)[!?]?/, 'erro de fórmula da planilha'], [/Erro! (Indicador|Fonte|Refer)[^.]*/, 'referência quebrada do Word'], [/lorem ipsum/i, 'texto de exemplo']];
    es.forEach(function (x) { var q = x[0].exec(txt); if (q) ach.push({ area: 'con', st: 'erro', t: 'Ficou no documento: ' + x[1], d: 'Preencha ou retire.', on: trecho(txt, q.index, q[0].length) }); });
    return { ach: ach, contas: k.n, extensos: ne };
  }
  function acento(t) { return t.replace(/milhao/g, 'milhão').replace(/milhoes/g, 'milhões').replace(/\btres\b/g, 'três'); }

  /* ───────── ZIP (xlsx/docx) sem biblioteca ───────── */
  function infla(u8) { return new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function lerZip(buf) {
    var d = new DataView(buf), u = new Uint8Array(buf), e = u.length - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('arquivo não é .xlsx nem .docx válido');
    var n = d.getUint16(e + 10, true), p = d.getUint32(e + 16, true), l = [];
    for (var i = 0; i < n; i++) { var nl = d.getUint16(p + 28, true); l.push({ nome: new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)), met: d.getUint16(p + 10, true), tc: d.getUint32(p + 20, true), off: d.getUint32(p + 42, true) }); p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true); }
    return Promise.all(l.map(function (f) { var a = f.off + 30 + d.getUint16(f.off + 26, true) + d.getUint16(f.off + 28, true), b = u.subarray(a, a + f.tc); return (f.met === 0 ? Promise.resolve(b.slice()) : infla(b)).then(function (x) { f.dados = x; return f; }); }));
  }
  var CRC = null; function crc(u) { if (!CRC) { CRC = []; for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[i] = c >>> 0; } } var r = 0xFFFFFFFF; for (var j = 0; j < u.length; j++) r = CRC[(r ^ u[j]) & 255] ^ (r >>> 8); return (r ^ 0xFFFFFFFF) >>> 0; }
  function fazZip(fs) {
    var P = [], cd = [], o = 0; fs.forEach(function (f) {
      var nm = new TextEncoder().encode(f.nome), c = crc(f.dados), h = new DataView(new ArrayBuffer(30)), z = new DataView(new ArrayBuffer(46)), n = f.dados.length;
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 0x21, true); h.setUint32(14, c, true); h.setUint32(18, n, true); h.setUint32(22, n, true); h.setUint16(26, nm.length, true);
      z.setUint32(0, 0x02014b50, true); z.setUint16(4, 20, true); z.setUint16(6, 20, true); z.setUint16(8, 0x800, true); z.setUint16(14, 0x21, true); z.setUint32(16, c, true); z.setUint32(20, n, true); z.setUint32(24, n, true); z.setUint16(28, nm.length, true); z.setUint32(42, o, true);
      P.push(h.buffer, nm, f.dados); cd.push(z.buffer, nm); o += 30 + nm.length + n; });
    var t = cd.reduce(function (s, x) { return s + (x.byteLength || x.length); }, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, fs.length, true); e.setUint16(10, fs.length, true); e.setUint32(12, t, true); e.setUint32(16, o, true);
    return new Blob(P.concat(cd, [e.buffer]));
  }
  function xml(f) { return new DOMParser().parseFromString(new TextDecoder().decode(f.dados), 'application/xml'); }
  function tags(d, n) { return [].slice.call(d.getElementsByTagNameNS('*', n)); }
  function colN(r) { var s = r.replace(/\d+/, ''), n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + s.charCodeAt(i) - 64; return n - 1; }
  function lerXlsx(fs) {
    var por = {}; fs.forEach(function (f) { por[f.nome] = f; });
    var ss = por['xl/sharedStrings.xml'] ? tags(xml(por['xl/sharedStrings.xml']), 'si').map(function (s) { return tags(s, 't').filter(function (t) { return t.parentNode.localName !== 'rPh'; }).map(function (t) { return t.textContent; }).join(''); }) : [];
    var rel = {}; tags(xml(por['xl/_rels/workbook.xml.rels']), 'Relationship').forEach(function (r) { var t = r.getAttribute('Target'); rel[r.getAttribute('Id')] = t[0] === '/' ? t.slice(1) : 'xl/' + t; });
    return tags(xml(por['xl/workbook.xml']), 'sheet').map(function (s) {
      var id = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'), arq = rel[id], L = [], F = {};
      if (!por[arq] || !/worksheets/.test(arq)) return null;
      tags(xml(por[arq]), 'c').forEach(function (c) {
        var r = c.getAttribute('r'); if (!r) return; var i = +r.replace(/\D+/, '') - 1, j = colN(r), t = c.getAttribute('t'), v = tags(c, 'v')[0], x = v ? v.textContent : '';
        if (tags(c, 'f').length) F[r] = 1;
        if (t === 's') x = ss[+x] || ''; else if (t === 'inlineStr') x = tags(c, 't').map(function (y) { return y.textContent; }).join(''); else if (t !== 'str' && t !== 'e' && t !== 'b' && x !== '') x = Number(x);
        (L[i] = L[i] || [])[j] = x;
      });
      for (var q = 0; q < L.length; q++) { L[q] = L[q] || []; for (var w = 0; w < L[q].length; w++) if (L[q][w] === undefined) L[q][w] = ''; }
      return { nome: s.getAttribute('name'), arq: arq, L: L, F: F, oculta: !!s.getAttribute('state') };
    }).filter(Boolean);
  }
  /* cópia corrigida: troca só o número da célula, sem mexer em formato, fórmula ou outra aba */
  function corrigirXlsx(lido, ach) {
    var ab = {}, n = 0, pul = 0; lido.abas.forEach(function (a) { ab[a.nome] = a; });
    var fs = lido.zip.map(function (f) { return { nome: f.nome, dados: f.dados }; });
    ach.forEach(function (x) {
      if (!x.fix) return; var a = ab[x.fix.aba], ref = letra(x.fix.c) + (x.fix.i + 1); if (!a) return; if (a.F[ref]) { pul++; return; }
      var f = fs.filter(function (y) { return y.nome === a.arq; })[0], s = new TextDecoder().decode(f.dados);
      var t = s.replace(new RegExp('(<c [^>]*r="' + ref + '"[^>]*>)([\\s\\S]*?)(</c>)'), function (tudo, ini, meio, fimT) { n++; return ini.replace(/ t="[^"]*"/, '') + '<v>' + x.fix.para.toFixed(2) + '</v>' + fimT; });
      f.dados = new TextEncoder().encode(t);
    });
    var wb = fs.filter(function (y) { return y.nome === 'xl/workbook.xml'; })[0], w = new TextDecoder().decode(wb.dados);   /* o Excel refaz as fórmulas ao abrir */
    w = /<calcPr[^>]*>/.test(w) ? w.replace(/<calcPr([^>]*?)\/?>/, function (m, a) { return '<calcPr' + a.replace(/ fullCalcOnLoad="[^"]*"/, '') + ' fullCalcOnLoad="1"' + (/\/>$/.test(m) ? '/>' : '>'); }) : w.replace(/<\/workbook>/, '<calcPr fullCalcOnLoad="1"/></workbook>');
    wb.dados = new TextEncoder().encode(w);
    return { blob: fazZip(fs), n: n, comFormula: pul };
  }
  function txtDocx(fs) {
    return fs.filter(function (f) { return /^word\/(document|header\d*|footer\d*|footnotes)\.xml$/.test(f.nome); }).map(function (f) {
      return tags(xml(f), 'p').map(function (p) { return tags(p, '*').filter(function (n) { return /^(t|tab|br)$/.test(n.localName) && fonte(n) === p; }).map(function (n) { return n.localName === 't' ? n.textContent : ' '; }).join(''); }).join('\n'); }).join('\n');
  }
  function fonte(n) { while (n && n.localName !== 'p') n = n.parentNode; return n; }
  function carga(u) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = function () { no(new Error('sem internet para abrir o leitor de PDF')); }; document.head.appendChild(s); }); }
  function txtPdf(buf) {
    var B = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
    return (window.pdfjsLib ? Promise.resolve() : carga(B + 'pdf.min.js')).then(function () {
      if (!window.pdfjsLib.GlobalWorkerOptions.workerSrc) window.pdfjsLib.GlobalWorkerOptions.workerSrc = B + 'pdf.worker.min.js';
      return window.pdfjsLib.getDocument({ data: buf }).promise;
    }).then(function (d) {
      var o = []; function pg(i) { if (i > d.numPages) return o.join('\n'); return d.getPage(i).then(function (p) { return p.getTextContent(); }).then(function (c) {
        var y = null, l = ''; c.items.forEach(function (t) { var k = Math.round(t.transform[5]); if (y !== null && Math.abs(k - y) > 3) l += '\n'; else if (l && !/\s$/.test(l)) l += ' '; y = k; l += t.str; }); o.push(l); return pg(i + 1); }); } return pg(1);
    });
  }
  /* File → { tipo, nome, abas|txt, zip } */
  function ler(file) {
    var n = file.name || '', ext = (n.match(/\.(\w+)$/) || [])[1]; ext = String(ext || '').toLowerCase();
    if (file.size > 40e6) return Promise.reject(new Error('arquivo maior que 40 MB'));
    if (/^(txt|csv|md)$/.test(ext)) return file.text().then(function (t) {
      if (ext !== 'csv') return { tipo: 'texto', nome: n, txt: t };
      var sep = (t.split('\n')[0].match(/;/g) || []).length ? ';' : ','; return { tipo: 'csv', nome: n, abas: [{ nome: '', L: t.split(/\r?\n/).map(function (l) { return l.split(sep).map(function (c) { return c.replace(/^"|"$/g, ''); }); }), F: {} }] }; });
    if (ext === 'pdf') return file.arrayBuffer().then(txtPdf).then(function (t) { if (t.replace(/\s/g, '').length < 40) throw new Error('este PDF é imagem (escaneado). Passe antes pelo Leitor de Texto (OCR)'); return { tipo: 'pdf', nome: n, txt: t }; });
    if (/^(xlsx|xlsm|docx)$/.test(ext)) return file.arrayBuffer().then(lerZip).then(function (z) { return ext === 'docx' ? { tipo: 'docx', nome: n, txt: txtDocx(z) } : { tipo: 'xlsx', nome: n, zip: z, abas: lerXlsx(z) }; });
    return Promise.reject(new Error('formato .' + ext + ' não é lido aqui. Use .xlsx, .xlsm, .csv, .docx, .pdf ou .txt' + (/^(xls|doc)$/.test(ext) ? ' (no Office: Salvar como, formato novo)' : '')));
  }
  function conferir(l) {
    var ach = [], n = 0, ct = 0, tab = 0;
    if (l.abas) l.abas.forEach(function (a) {
      var r = conferirTabela(a.L, a.nome); if (r.T && r.itens.length) { tab++; n += r.itens.length; } ach = ach.concat(r.ach);
      var t = a.L.map(function (x) { return x.filter(function (c) { return typeof c === 'string' && c; }).join(' | '); }).join('\n'), k = conferirTexto(t); ct += k.contas;
      ach = ach.concat(k.ach.filter(function (x) { return !/fala em "verba"/.test(x.t) && !/linha em branco/.test(x.t); }).map(function (x) { x.on = (a.nome ? a.nome + ': ' : '') + (x.on || ''); return x; }));
    });
    else { var k2 = conferirTexto(l.txt); ach = k2.ach; ct = k2.contas; }
    var vis = {}; ach = ach.filter(function (x) { var k = x.t + x.d + (x.fix ? x.on : ''); if (vis[k]) return false; vis[k] = 1; return true; });
    return { ach: ach, itens: n, tabelas: tab, contas: ct };
  }
  window.TCEquipe = { conferir: conferir, conferirTexto: conferirTexto, conferirTabela: conferirTabela, ler: ler, corrigirXlsx: corrigirXlsx, extenso: extenso, num: num };
})();
