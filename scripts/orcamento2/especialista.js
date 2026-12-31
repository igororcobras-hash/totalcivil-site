/* ==================== ESPECIALISTA EM ORÇAMENTO (ORC2-ESP-01) ====================
   Engenheiro de custos + advogado de licitações no Orçamento V2.
   - O /assistente.js (data-base="orcamento") busca os trechos da base engenharia/base/orcamento/
     e chama estas FERRAMENTAS, que fazem as contas com os dados do orçamento aberto (a IA só explica).
   - Valores da lei por ano: tabela DISPENSA abaixo (2026 = Decreto 12.807/2025, conferido em 13/12/2026). Ano novo: acrescentar a linha.
   Fonte: scripts/orcamento2/especialista.js (colado pelo build.py). */
(function () {
  'use strict';
  /* ORC2-ESP-04 (18/12/2026): valores por ANO.
     DISPENSA (art. 75, I): ANO NOVO = acrescentar a linha da portaria do MGI (art. 182; Decreto 12.807/2025, art. 3º; divulgada no DOU e no PNCP).
     Enquanto o ano corrente não tiver linha, o programa usa o último ano cadastrado e AVISA.
     CPRB das obras (Lei 14.973/2024, reoneração gradual): 3,60 % em 2025, 2,70 % em 2026, 1,80 % em 2027, extinta em 2028. */
  var DISPENSA = {
    2026: { v: 130984.20, norma: 'Decreto 12.807/2025' }
  };
  var CPRB = { 2025: 3.60, 2026: 2.70, 2027: 1.80 };
  function anoAtual() { return new Date().getFullYear(); }
  function anoDataBase() { var m = /(\d{4})\s*$/.exec(val('dataBaseEMOP')); return m ? Number(m[1]) : anoAtual(); }
  function lei(ano) {
    var anos = Object.keys(DISPENSA).map(Number).sort(function (a, b) { return a - b; });
    var a = ano; while (a > anos[0] && !DISPENSA[a]) a--;
    if (!DISPENSA[a]) a = anos[0];
    return { ano: a, anoPedido: ano, dispensaObras: DISPENSA[a].v, norma: DISPENSA[a].norma, oficial: a === ano };
  }
  function cprbAno(a) { return a >= 2028 ? 0 : (CPRB[a] != null ? CPRB[a] : 4.50); }
  var LEI = lei(anoAtual());
  /* faixas do Acórdão TCU 2622/2013 (1º quartil, médio, 3º quartil) — TCU 2014, p. 88 */
  var TCU = [
    ['Construção de edifícios', 20.34, 22.12, 25.00],
    ['Rodovias e ferrovias', 19.60, 20.97, 24.23],
    ['Redes de água, esgoto e correlatas', 20.76, 24.18, 26.44],
    ['Fornecimento de materiais e equipamentos', 11.10, 14.02, 16.80]
  ];
  function el(id) { return document.getElementById(id); }
  function itens() { try { /* eslint-disable-next-line no-undef */ return (typeof orc !== 'undefined' && Array.isArray(orc)) ? orc : []; } catch (e) { return []; } }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; }
  function t2(v) { return typeof window.truncar2 === 'function' ? window.truncar2(v) : Math.floor(Number(v || 0) * 100 + 1e-7) / 100; }
  function bdiDe(l) { return typeof window.getBdiValor === 'function' ? num(window.getBdiValor(l)) : num(l.bdi); }
  function R(v) { return 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function P(v, c) { return Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: c == null ? 2 : c, maximumFractionDigits: c == null ? 2 : c }) + ' %'; }
  function val(id) { var x = el(id); return x ? String(x.value || '').trim() : ''; }
  function cfg() { return window.bdiConfig || { principal: 0, bdi1: 0, bdi2: 0, bdi3: 0 }; }
  /* EMOP: código com sufixo -0..4 = sem desoneração, -A..D = com (regra do programa) */
  function regimeEmop(cod) { var m = /-([0-9A-Za-z])$/.exec(String(cod || '').trim()); if (!m) return null; var c = m[1].toUpperCase(); return '01234'.indexOf(c) >= 0 ? 'SEM' : ('ABCD'.indexOf(c) >= 0 ? 'COM' : null); }

  /* regime do orçamento: EMOP pelo sufixo; SINAPI/SCO (mesmo código, dois preços) pelo preço igual ao do banco */
  function regimeOrc() {
    var cat = {}; try { (window.getFullCatalog ? window.getFullCatalog() : []).forEach(function (it) { if (it && !cat[it.CODIGO]) cat[it.CODIGO] = it; }); } catch (e) {}
    var r = { SEM: 0, COM: 0 };
    itens().filter(function (x) { return x.tipo === 'ITEM'; }).forEach(function (l) {
      var g = regimeEmop(l.codigo);
      if (!g) {
        if (l.onera === 'SEM' || l.onera === 'COM') g = l.onera;
        else {
          var it = cat[l.codigo];
          if (it && (it.FONTE === 'SINAPI' || it.FONTE === 'SCO') && it.CUSTO_COM != null && it.CUSTO_COM !== '') {
            var c = num(l.custo), s = Math.abs(c - num(it.CUSTO)) < 0.005, k = Math.abs(c - num(it.CUSTO_COM)) < 0.005;
            if (s && !k) g = 'SEM'; else if (k && !s) g = 'COM';
          }
        }
      }
      if (g) r[g]++;
    });
    return r;
  }

  /* totais pela MESMA regra do rodapé, mas somados em centavos inteiros (conta independente) */
  function totais() {
    var L = itens().filter(function (x) { return x.tipo === 'ITEM'; });
    var cSem = 0, cCom = 0;
    L.forEach(function (l) {
      var q = num(l.qtd), c = num(l.custo), b = bdiDe(l);
      cSem += Math.round(t2(q * c) * 100);
      cCom += Math.round(t2(q * t2(c * (1 + b / 100))) * 100);
    });
    return { n: L.length, sem: cSem / 100, com: cCom / 100, L: L };
  }
  function rodapeTotal() {
    var x = el('kTot'); if (!x) return null;
    var s = String(x.textContent || '').replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
    var n = parseFloat(s); return isFinite(n) ? n : null;
  }

  function resumo() {
    var T = totais(), C = cfg(), tit = itens().filter(function (x) { return x.tipo === 'TITULO'; }).length;
    var reg = { SEM: 0, COM: 0 }; T.L.forEach(function (l) { var r = regimeEmop(l.codigo); if (r) reg[r]++; });
    var db = {}; T.L.forEach(function (l) { if (l.data_base) db[l.data_base] = (db[l.data_base] || 0) + 1; });
    var tipos = {}; T.L.forEach(function (l) { var k = l.bdiTipo || 'PRINCIPAL'; tipos[k] = (tipos[k] || 0) + 1; });
    var o = [];
    o.push('Obra: ' + (val('nomeOrcAtual') || '(sem nome)') + (val('localObra') ? ' — ' + val('localObra') : ''));
    o.push('Data-base informada: ' + (val('dataBaseEMOP') || '(não informada)') + (Object.keys(db).length ? ' · nos itens: ' + Object.keys(db).map(function (k) { return k + ' (' + db[k] + ')'; }).join(', ') : ''));
    o.push('Itens: ' + T.n + ' · títulos (etapas): ' + tit);
    o.push('Subtotal sem BDI: ' + R(T.sem) + ' · Total com BDI: ' + R(T.com));
    o.push('BDI principal ' + P(num(C.principal)) + (num(C.bdi1) || num(C.bdi2) || num(C.bdi3) ? ' · BDI1 ' + P(num(C.bdi1)) + ' · BDI2 ' + P(num(C.bdi2)) + ' · BDI3 ' + P(num(C.bdi3)) : '') +
      ' · linhas por BDI: ' + Object.keys(tipos).map(function (k) { return k + ' ' + tipos[k]; }).join(', '));
    if (reg.SEM || reg.COM) o.push('Códigos EMOP: ' + reg.SEM + ' sem desoneração, ' + reg.COM + ' com desoneração');
    var cc = window.calcConfig || {}; o.push('Regra de cálculo: ' + (cc.modo === 'arredondar' ? 'arredondar' : 'truncar') + ' em ' + (cc.casas >= 0 ? cc.casas : 2) + ' casas');
    return o.join('\n');
  }

  function conferir() {
    var T = totais(), o = [], ok = [], C = cfg();
    if (!T.n) return 'O orçamento aberto não tem itens.';
    function lin(l) { return (l.codigo || '(sem código)') + ' — ' + String(l.descr || '').slice(0, 60); }
    var semPreco = T.L.filter(function (l) { return num(l.custo) <= 0; });
    var semQtd = T.L.filter(function (l) { return num(l.qtd) <= 0; });
    var semCod = T.L.filter(function (l) { return !String(l.codigo || '').trim(); });
    var semUn = T.L.filter(function (l) { return !String(l.unid || '').trim(); });
    var verba = T.L.filter(function (l) { return /^(vb|verba|gl|glob|global|cj|conj)\.?$/i.test(String(l.unid || '').trim()); });
    var rep = {}; T.L.forEach(function (l) { var c = String(l.codigo || '').trim(); if (c) (rep[c] = rep[c] || []).push(l); });
    var dup = Object.keys(rep).filter(function (k) { return rep[k].length > 1; });
    var reg = { SEM: 0, COM: 0 }; T.L.forEach(function (l) { var r = regimeEmop(l.codigo); if (r) reg[r]++; });
    var db = {}; T.L.forEach(function (l) { if (l.data_base) db[l.data_base] = 1; });
    var zero = T.L.filter(function (l) { return l.bdiTipo === 'ZERO' || l.bdiTipo === '0'; });
    function bloco(titulo, arr, f) { if (arr.length) o.push('• ' + titulo + ' (' + arr.length + '): ' + arr.slice(0, 8).map(f || lin).join('; ') + (arr.length > 8 ? '; …' : '')); }
    bloco('ERRO — item sem preço unitário', semPreco);
    bloco('ERRO — item com quantidade zero ou vazia', semQtd);
    bloco('Item sem código (precisa de composição própria ou cotação anexa)', semCod);
    bloco('Item sem unidade', semUn);
    bloco('Unidade genérica (verba/global): o TCU não aceita (Súmula 258) — detalhe em unidade mensurável', verba);
    if (dup.length) o.push('• Código repetido em ' + dup.length + ' caso(s): ' + dup.slice(0, 8).map(function (k) { return k + ' (' + rep[k].length + ' linhas)'; }).join('; ') + ' — confira se é complementar (por trecho/quadro) antes de apontar duplicidade.');
    /* ORC2-ESP-05 (22/12/2026): UN inteira; mesmo código com preço ou unidade diferente; título sem item */
    bloco('ERRO — quantidade quebrada em item medido por unidade (UN tem de ser inteiro)', T.L.filter(function (l) { var q = num(l.qtd); return /^(un|und|unid|unidade|pç|pc|peça)\.?$/i.test(String(l.unid || '').trim()) && q > 0 && Math.abs(q - Math.round(q)) > 1e-9; }),
      function (l) { return lin(l) + ' = ' + String(num(l.qtd)).replace('.', ','); });
    var difP = dup.filter(function (k) { return rep[k].some(function (l) { return Math.abs(num(l.custo) - num(rep[k][0].custo)) >= 0.005; }); });
    if (difP.length) o.push('• ERRO — mesmo código com preços unitários diferentes: ' + difP.slice(0, 8).map(function (k) { return k + ' (' + rep[k].map(function (l) { return R(num(l.custo)); }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(' e ') + ')'; }).join('; ') + '. Confira data-base, regime e banco.');
    var difU = dup.filter(function (k) { return rep[k].some(function (l) { return String(l.unid || '').trim().toUpperCase() !== String(rep[k][0].unid || '').trim().toUpperCase(); }); });
    if (difU.length) o.push('• ERRO — mesmo código com unidades diferentes: ' + difU.slice(0, 8).join('; ') + '.');
    var tv = [], A0 = itens(); A0.forEach(function (x, i) { if (x.tipo === 'TITULO' && i === A0.length - 1) tv.push(x); });
    if (tv.length) o.push('• Título no fim da planilha sem nenhum item: ' + String(tv[0].titulo || tv[0].descr || '').slice(0, 60) + '.');
    if (reg.SEM && reg.COM) o.push('• ERRO — mistura de regimes EMOP: ' + reg.SEM + ' item(ns) sem desoneração e ' + reg.COM + ' com desoneração. Use um regime só, com o BDI coerente (CPRB só no desonerado).');
    if (Object.keys(db).length > 1) o.push('• Data-base diferente entre itens: ' + Object.keys(db).join(', ') + '. O orçamento tem uma data-base (ela vale para o reajuste).');
    if (zero.length) o.push('• ' + zero.length + ' item(ns) com BDI ZERO: justificar (ex.: item já com BDI na cotação).');
    if (!num(C.principal)) o.push('• BDI principal está 0 %: lançar o BDI e o demonstrativo das parcelas.');
    if (!val('dataBaseEMOP')) o.push('• Data-base do orçamento não informada (linha da obra).');
    var rod = rodapeTotal();
    if (rod != null && Math.abs(rod - T.com) >= 0.01) o.push('• ERRO DE CÁLCULO — rodapé mostra ' + R(rod) + ' e a conta refeita linha a linha dá ' + R(T.com) + ' (diferença ' + R(rod - T.com) + ').');
    else if (rod != null) ok.push('Total com BDI conferido linha a linha (centavos inteiros): ' + R(T.com) + ' = rodapé.');
    if (!semPreco.length && !semQtd.length) ok.push('Todos os ' + T.n + ' itens têm preço e quantidade.');
    return (o.length ? 'Apontamentos:\n' + o.join('\n') : 'Nenhum apontamento nas conferências automáticas.') + (ok.length ? '\n\nConferido:\n• ' + ok.join('\n• ') : '') +
      '\n\nNão conferido pelo programa: memória de cálculo de cada item, comparação com o banco oficial da data-base, cronograma e demais peças do processo.';
  }

  function abc() {
    var T = totais(); if (!T.n) return 'O orçamento aberto não tem itens.';
    var mapa = {};
    T.L.forEach(function (l) {
      var k = String(l.codigo || '') || '(sem código) ' + String(l.descr || '').slice(0, 30);
      var tot = Math.round(t2(num(l.qtd) * t2(num(l.custo) * (1 + bdiDe(l) / 100))) * 100);
      if (!mapa[k]) mapa[k] = { cod: k, d: String(l.descr || ''), c: 0 }; mapa[k].c += tot;
    });
    var lista = Object.keys(mapa).map(function (k) { return mapa[k]; }).sort(function (a, b) { return b.c - a.c; });
    var tot = lista.reduce(function (s, x) { return s + x.c; }, 0) || 1, ac = 0, nA = 0, nB = 0;
    lista.forEach(function (x) { ac += x.c; x.ac = ac / tot * 100; x.f = x.ac <= 80 ? 'A' : (x.ac <= 95 ? 'B' : 'C'); if (x.f === 'A') nA++; else if (x.f === 'B') nB++; });
    var o = ['Curva ABC de serviços (com BDI; A até 80 %, B até 95 %, C o resto): ' + nA + ' A, ' + nB + ' B, ' + (lista.length - nA - nB) + ' C, total ' + R(tot / 100) + '.'];
    lista.slice(0, Math.max(5, Math.min(nA, 12))).forEach(function (x, i) {
      o.push((i + 1) + '. [' + x.f + '] ' + x.cod + ' — ' + x.d.slice(0, 55) + ' · ' + R(x.c / 100) + ' · ' + P(x.c / tot * 100, 1) + ' (acum. ' + P(x.ac, 1) + ')');
    });
    o.push('Confira primeiro preço, quantidade e composição dos itens A.');
    return o.join('\n');
  }

  function bdiTcu() {
    var C = cfg(), o = [], vs = [['principal', num(C.principal)], ['BDI1', num(C.bdi1)], ['BDI2', num(C.bdi2)], ['BDI3', num(C.bdi3)]].filter(function (v, i) { return i === 0 || v[1] > 0; });
    vs.forEach(function (v) {
      var dentro = TCU.filter(function (f) { return v[1] >= f[1] && v[1] <= f[3]; }).map(function (f) { return f[0]; });
      o.push('BDI ' + v[0] + ' = ' + P(v[1]) + ': ' + (v[1] <= 0 ? 'não informado.' : (dentro.length ? 'dentro da faixa de ' + dentro.join('; ') + '.' : 'FORA de todas as faixas do Acórdão TCU 2622/2013 — precisa de justificativa no processo.')));
    });
    o.push('Faixas (1º quartil / médio / 3º quartil): ' + TCU.map(function (f) { return f[0] + ' ' + P(f[1]) + ' / ' + P(f[2]) + ' / ' + P(f[3]); }).join('; ') + '.');
    o.push('O BDI deve vir com o demonstrativo das parcelas (AC, S, R, G, DF, L, I); IRPJ e CSLL não entram (Súmula TCU 254).');
    var rg = regimeOrc(), ano = anoDataBase(), cp = cprbAno(ano);
    var tab = 'CPRB das obras pela Lei 14.973/2024: 3,60 % em 2025, 2,70 % em 2026, 1,80 % em 2027 e extinta em 2028.';
    var qual = val('dataBaseEMOP') ? 'ano da data-base ' + val('dataBaseEMOP') : 'ano atual (data-base não informada)';
    if (rg.COM > rg.SEM) {
      if (cp > 0) o.push('Orçamento DESONERADO (' + rg.COM + ' item(ns)): a parcela I do BDI leva a CPRB de ' + ano + ' = ' + P(cp) + ' (' + qual + '), e os encargos sociais saem sem os 20 % de INSS. ' + tab + ' Usar 4,50 % hoje infla o preço. As faixas do Acórdão 2622/2013 não contam a CPRB: no desonerado, compare o BDI sem a CPRB e registre a diferença no demonstrativo.');
      else o.push('Orçamento DESONERADO (' + rg.COM + ' item(ns)) com ' + qual + ': a CPRB das obras acabou em 2028 (Lei 14.973/2024). O regime desonerado deixa de existir; refaça o orçamento no onerado.');
    } else if (rg.SEM > 0) {
      o.push('Orçamento ONERADO (' + rg.SEM + ' item(ns)): sem CPRB no BDI (o INSS de 20 % fica nos encargos sociais). ' + (cp > 0 ? 'No desonerado, a CPRB de ' + ano + ' seria ' + P(cp) + '; use "Comparar Onerado x Desonerado" e leve à licitação o menor preço global. ' : '') + tab);
    } else {
      o.push('Regime (onerado/desonerado) não identificado nos itens. ' + tab + ' CPRB de ' + ano + ' (' + qual + '): ' + P(cp) + ', só no BDI desonerado.');
    }
    return o.join('\n');
  }

  function limites() {
    var T = totais(); if (!T.n) return 'O orçamento aberto não tem itens.';
    var v = T.com, cv = Math.round(v * 100), i75 = Math.floor(cv * 75 / 100) / 100, g85 = Math.floor(cv * 85 / 100) / 100;
    var o = ['Valor orçado (total com BDI): ' + R(v) + '.',
      'Inexequível (Lei 14.133, art. 59, § 4º): proposta abaixo de 75 % = ' + R(i75) + ' (desconto acima de 25 %).',
      'Garantia adicional (art. 59, § 5º): proposta abaixo de 85 % = ' + R(g85) + ' (desconto acima de 15 %); a garantia adicional é a diferença entre o orçado e a proposta.'];
    LEI = lei(anoAtual());
    if (!LEI.oficial) o.push('ATENÇÃO — o valor de dispensa de ' + LEI.anoPedido + ' ainda não está cadastrado no programa (a atualização sai na virada do ano, por portaria do Ministério da Gestão, e é divulgada no PNCP, art. 182). Abaixo vai o valor de ' + LEI.ano + '; confira o valor oficial de ' + LEI.anoPedido + ' antes de enquadrar uma dispensa.');
    if (v <= LEI.dispensaObras) o.push('O valor está dentro do limite de dispensa por valor para obras e serviços de engenharia em ' + LEI.ano + ' (' + R(LEI.dispensaObras) + ', art. 75, I; ' + LEI.norma + '), somando tudo o que o órgão contratar da mesma natureza no exercício (art. 75, § 1º).');
    else o.push('Acima do limite de dispensa por valor de obras em ' + LEI.ano + ' (' + R(LEI.dispensaObras) + ', ' + LEI.norma + '): precisa de licitação (salvo outra hipótese legal de contratação direta).');
    return o.join('\n');
  }

  /* ORC2-ESP-05: desconto linear — mesmo % em todos os unitários, truncado em 2 casas, somado em centavos */
  function comDesconto(d) {
    var c = 0; totais().L.forEach(function (l) {
      var pu = t2(num(l.custo) * (1 + bdiDe(l) / 100)); c += Math.round(t2(num(l.qtd) * t2(pu * (1 - d / 100))) * 100);
    });
    return c / 100;
  }
  function desconto(q) {
    var T = totais(); if (!T.n) return 'O orçamento aberto não tem itens.'; if (!T.com) return 'O orçamento está com total zero: preencha preço e quantidade.';
    var m = /(\d{1,2}(?:[.,]\d+)?)\s*(?:%|por\s*cento)/i.exec(String(q || '')), pedido = m ? parseFloat(m[1].replace(',', '.')) : null;
    var ps = pedido != null && pedido > 0 && pedido < 100 ? [pedido] : [5, 10, 15, 20, 25];
    var o = ['Orçado (com BDI): ' + R(T.com) + '. Desconto linear em todos os preços unitários, truncando em 2 casas:'];
    ps.forEach(function (d) {
      var v = comDesconto(d), real = (1 - v / T.com) * 100;
      o.push('• ' + P(d) + ' → ' + R(v) + ' (redução de ' + R(T.com - v) + '; desconto real ' + P(real, 4) + ')' +
        (Math.round(v * 100) * 100 < Math.round(T.com * 100) * 75 ? ' — ABAIXO de 75 % do orçado: em obra, a Lei 14.133 (art. 59, § 4º) trata como inexequível.' : (Math.round(v * 100) * 100 < Math.round(T.com * 100) * 85 ? ' — abaixo de 85 %: exige garantia adicional (art. 59, § 5º).' : '')));
    });
    o.push('Confira no edital se o desconto é linear, a regra de arredondamento e se há preço máximo por item. Esta simulação não altera o orçamento.');
    return o.join('\n');
  }

  /* ORC2-ESP-06: desconto depois do aditivo (Lei 14.133, art. 128), em centavos inteiros */
  function descontoAditivo(r0, c0, r1, c1) {
    var a = [r0, c0, r1, c1].map(function (x) { return Math.round(Number(x) * 100); });
    if (a.some(function (x) { return !(x > 0); })) throw new Error('Os quatro valores precisam ser maiores que zero.');
    var max = Number(BigInt(a[2]) * BigInt(a[1]) / BigInt(a[0]));
    return { antes: (1 - a[1] / a[0]) * 100, depois: (1 - a[3] / a[2]) * 100, max: max / 100, excesso: Math.max(0, a[3] - max) / 100, variacao: (a[3] / a[1] - 1) * 100 };
  }
  function aditivo(q) {
    var m = String(q || '').match(/\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+,\d{2}/g) || [], T = totais();
    if (m.length !== 4) return 'Desconto depois do aditivo (Lei 14.133, art. 128): o desconto do contrato não pode diminuir a favor da empresa.\n' +
      'Preciso de quatro valores totais, com BDI e na mesma data-base (sem reajuste):\n1. Referência antes do aditivo (orçamento da Administração)\n2. Contrato antes do aditivo\n3. Referência depois do aditivo (as quantidades novas com os preços da Administração)\n4. Contrato depois do aditivo\n' +
      (T.com ? 'O orçamento aberto soma ' + R(T.com) + ' com BDI: veja qual dos quatro ele é.\n' : '') +
      'Escreva a pergunta com os quatro valores nesta ordem. Exemplo: "Confira o desconto do aditivo: 200.000,00; 176.000,00; 240.000,00; 220.000,00". Ou use a 🧮 Calculadora › Desconto depois do aditivo.';
    var v = m.map(function (x) { return parseFloat(x.replace(/\./g, '').replace(',', '.')); }), d = descontoAditivo(v[0], v[1], v[2], v[3]);
    return ['Desconto depois do aditivo (Lei 14.133, art. 128):',
      '• Antes: referência ' + R(v[0]) + ', contrato ' + R(v[1]) + ' → desconto ' + P(d.antes, 4),
      '• Depois: referência ' + R(v[2]) + ', contrato ' + R(v[3]) + ' → desconto ' + P(d.depois, 4),
      '• Contrato máximo para manter o desconto: ' + R(d.max),
      d.excesso > 0 ? '• NÃO ATENDE: passa ' + R(d.excesso) + ' do máximo. Reduza preços ou quantidades do aditivo até o contrato ficar em ' + R(d.max) + '.' : '• ATENDE: o desconto não diminuiu.',
      '• Variação líquida do contrato: ' + P(d.variacao) + '. O limite de 25 % ou 50 % (art. 125) é conferido à parte: some os acréscimos e as supressões separados, sobre o valor inicial atualizado.'].join('\n');
  }

  /* ===== Administração local (ORC2-ESP-03): TCU 2622/2013 (% no custo direto) + EMOP 05.100.0900 até 5 % ===== */
  var TCU_AL = [
    ['Construção de edifícios', 3.49, 6.23, 8.87],
    ['Rodovias e ferrovias', 1.98, 6.99, 10.68],
    ['Redes de água, esgoto e correlatas', 4.13, 7.64, 10.89],
    ['Estações e redes de energia elétrica', 1.85, 5.05, 7.45],
    ['Obras portuárias, marítimas e fluviais', 6.23, 7.48, 9.09]
  ];
  var RE_AL = /ADMINISTRA[CÇ][AÃ]O\s+LOCAL|\bADM\.?\s+LOCAL/i;
  var RE_EQ = /ENGENHEIR|MESTRE\s+DE\s+OBRA|ENCARREGADO|ALMOXARIF|APONTADOR|\bVIGIA|T[EÉ]CNICO\s+(DE\s+)?(EDIFICA|SEGURAN|N[IÍ]VEL)/i;
  function ehUR(l) { return /05\.100\.0900/.test(String(l.codigo || '')) || /UNID(ADE)?\.?\s*REF.*COMPL.*ADM/i.test(String(l.descr || '')); }
  function cents(l) { return Math.round(t2(num(l.qtd) * num(l.custo)) * 100); }
  function adminLocal() {
    var A = itens(); if (!A.some(function (x) { return x.tipo === 'ITEM'; })) return 'O orçamento aberto não tem itens.';
    var grupo = [], dentro = false, titulos = [];
    A.forEach(function (x) {
      if (x.tipo === 'TITULO') { dentro = RE_AL.test(String(x.titulo || x.descr || '')); if (dentro) titulos.push(String(x.titulo || x.descr)); return; }
      if (x.tipo !== 'ITEM') return;
      if (dentro || RE_AL.test(String(x.descr || ''))) grupo.push(x);
    });
    var T = totais(), o = [], ok = [];
    function lin(l) { return (l.codigo || '(sem código)') + ' — ' + String(l.descr || '').slice(0, 55); }
    var equipeFora = T.L.filter(function (l) { return grupo.indexOf(l) < 0 && RE_EQ.test(String(l.descr || '')); });
    if (!grupo.length) {
      o.push('• Não achei grupo de ADMINISTRAÇÃO LOCAL (título ou item com esse nome). A administração local é custo direto e deve estar na planilha com equipe e meios dimensionados (Acórdão TCU 2622/2013); se ela foi posta no BDI, retire do BDI e orce como itens.');
      if (equipeFora.length) o.push('• Há equipe técnica fora de um grupo de administração local (' + equipeFora.length + '): ' + equipeFora.slice(0, 6).map(lin).join('; ') + '. Junte num título "ADMINISTRAÇÃO LOCAL".');
      return 'Administração local:\n' + o.join('\n');
    }
    var cAL = grupo.reduce(function (s, l) { return s + cents(l); }, 0);
    var cTot = Math.round(T.sem * 100);
    var pct = cTot ? cAL / cTot * 100 : 0;
    o.push('Grupo de administração local: ' + grupo.length + ' item(ns)' + (titulos.length ? ' (título: ' + titulos.slice(0, 2).join('; ') + ')' : '') + ' = ' + R(cAL / 100) + ' sem BDI, ' + P(pct) + ' do custo direto total (' + R(cTot / 100) + ').');
    var dentroF = TCU_AL.filter(function (f) { return pct >= f[1] && pct <= f[3]; }).map(function (f) { return f[0]; });
    o.push(dentroF.length ? '• Dentro da faixa do TCU (1º–3º quartil) para: ' + dentroF.join('; ') + '. Confira se é o tipo da sua obra.' :
      '• FORA de todas as faixas do TCU para administração local no custo direto — justifique no processo (porte, prazo, local, obra dispersa) ou revise a equipe.');
    o.push('  Faixas TCU (1º quartil / médio / 3º quartil): ' + TCU_AL.map(function (f) { return f[0] + ' ' + P(f[1]) + ' / ' + P(f[2]) + ' / ' + P(f[3]); }).join('; ') + '. São referência de conferência, não percentual para calcular.');
    /* unidade genérica / percentual */
    var gen = grupo.filter(function (l) { return /^(vb|verba|gl|glob|global|cj|conj|%)\.?$/i.test(String(l.unid || '').trim()); });
    if (gen.length) o.push('• ERRO — administração local em verba/global/% sem composição (' + gen.length + '): ' + gen.map(lin).join('; ') + '. Súmula TCU 258: detalhe a equipe e os meios por mês ou hora.');
    /* equipe */
    var eq = grupo.filter(function (l) { return RE_EQ.test(String(l.descr || '')); });
    var eng = eq.filter(function (l) { return /ENGENHEIR/i.test(String(l.descr || '')); });
    var mest = eq.filter(function (l) { return /MESTRE|ENCARREGADO/i.test(String(l.descr || '')); });
    if (!eq.length) o.push('• Nenhum profissional de equipe técnica no grupo (engenheiro, mestre/encarregado…). Confira se a administração local está dimensionada.');
    else {
      ok.push('Equipe no grupo: ' + eq.map(function (l) { return String(l.descr || '').slice(0, 40) + ' (' + String(num(l.qtd)).replace('.', ',') + ' ' + (l.unid || '') + ')'; }).join('; ') + '.');
      if (!eng.length) o.push('• Sem engenheiro na administração local: a obra precisa de responsável técnico; avalie engenheiro parcial (fração do mês).');
      if (!mest.length) o.push('• Sem mestre de obras ou encarregado geral: é o profissional de tempo integral usual no canteiro.');
      var horaMes = {}; eq.forEach(function (l) { var k = String(l.descr || '').replace(/\(.*?\)/g, '').replace(/COM ENCARGOS.*$/i, '').trim().slice(0, 30); var u = String(l.unid || '').toLowerCase(); (horaMes[k] = horaMes[k] || {})[/^h/.test(u) ? 'h' : (/m[eê]s/.test(u) ? 'mes' : 'outro')] = 1; });
      var mix = Object.keys(horaMes).filter(function (k) { return horaMes[k].h && horaMes[k].mes; });
      if (mix.length) o.push('• Mesmo profissional por hora E por mês: ' + mix.join('; ') + '. Confira se não está pago duas vezes.');
    }
    if (equipeFora.length) o.push('• Equipe técnica fora do grupo de administração local (' + equipeFora.length + '): ' + equipeFora.slice(0, 6).map(lin).join('; ') + '. Se for da administração da obra, mova para o grupo.');
    /* EMOP 05.100.0900 (UR) até 5 % dos itens listados */
    var ur = grupo.filter(ehUR), urFora = T.L.filter(function (l) { return ehUR(l) && grupo.indexOf(l) < 0; });
    if (urFora.length) o.push('• Item 05.100.0900 (UR) fora do grupo de administração local: ' + urFora.map(lin).join('; ') + '.');
    var todosUR = ur.concat(urFora);
    if (todosUR.length) {
      var cListados = grupo.filter(function (l) { return !ehUR(l); }).reduce(function (s, l) { return s + cents(l); }, 0);
      var cUR = todosUR.reduce(function (s, l) { return s + cents(l); }, 0);
      var lim = Math.floor(cListados * 5 / 100);
      var pUR = cListados ? cUR / cListados * 100 : 0;
      var precoUR = num(todosUR[0].custo);
      var qMax = precoUR > 0 ? Math.floor(lim / 100 / precoUR * 100) / 100 : 0;
      var txt = 'EMOP 05.100.0900 (UR, despesas de consumo do canteiro): ' + R(cUR / 100) + ' = ' + P(pUR) + ' dos itens listados da administração local (' + R(cListados / 100) + '). Limite de 5 % = ' + R(lim / 100) + (precoUR > 0 ? ' → no máximo ' + String(qMax).replace('.', ',') + ' UR a ' + R(precoUR) : '') + '.';
      if (cUR > lim) o.push('• ACIMA DO LIMITE — ' + txt + ' Acima de 5 % a EMOP exige comprovação; reduza a quantidade de UR ou junte a comprovação. Lembre: a base é só a mão de obra e os veículos listados, não o total da obra.');
      else ok.push(txt + ' Dentro do limite: não precisa detalhar a composição dessas despesas.');
      if (todosUR.some(function (l) { return /^(vb|verba|%)\.?$/i.test(String(l.unid || '').trim()); })) o.push('• A UR deve estar em "UR" (unidade de referência), não em verba ou %.');
    } else if (T.L.some(function (l) { return regimeEmop(l.codigo); })) {
      o.push('• Orçamento com EMOP e sem o item 05.100.0900 (UR): as despesas de consumo do canteiro (água, energia, telefone, ART, uniformes…) ficam sem preço. Pode incluir até 5 % dos itens listados da administração local.');
    }
    o.push('• Medição: no edital, pagar a administração local proporcional à execução financeira da obra, não valor mensal fixo (Acórdão TCU 2622/2013, 9.3.2.2; Acórdão 1125/2025: mensal fixo só com equipe permanente exigida).');
    return 'Administração local — apontamentos:\n' + o.join('\n') + (ok.length ? '\n\nConferido:\n• ' + ok.join('\n• ') : '') +
      '\n\nNão conferido pelo programa: meses de equipe × prazo do cronograma, tabela de percentuais da EMOP por tipo de obra, dedicação (parcial/integral) de cada profissional.';
  }

  window.TC_ASSIST_FERRAMENTAS = [
    { id: 'resumo', nome: 'Resumo do orçamento aberto', botao: '📋 Resumo', sempre: true, rodar: resumo },
    { id: 'conferir', nome: 'Conferência automática do orçamento', botao: '✅ Conferir orçamento', dica: 'Preço, quantidade, unidade, códigos repetidos, regime, data-base e total refeito linha a linha',
      palavras: ['confer', 'erro', 'revis', 'audit', 'controle interno', 'controladoria', 'duplic', 'repetid', 'sem preco', 'problema', 'verba', 'devolv', 'esta certo', 'esta correto'], rodar: conferir,
      pergunta: 'Explique os apontamentos da conferência automática do meu orçamento: o que é erro certo, o que só precisa confirmar e como corrigir no programa. Diga também o risco no controle interno.' },
    { id: 'abc', nome: 'Curva ABC de serviços', botao: '📊 Curva ABC', palavras: ['abc', 'mais caro', 'maior peso', 'relevan', 'pareto'], rodar: abc,
      pergunta: 'Olhando a curva ABC do meu orçamento, o que devo conferir nos itens A e quais podem ser parcela de maior relevância?' },
    { id: 'bdi', nome: 'BDI × faixas do TCU', botao: '⚖ BDI × TCU', palavras: ['bdi', 'tcu', '2622', 'faixa', 'quartil'], rodar: bdiTcu,
      pergunta: 'O BDI do meu orçamento está adequado pelo Acórdão TCU 2622/2013? O que preciso juntar ao processo?' },
    { id: 'admlocal', nome: 'Administração local (TCU e EMOP 5 %)', botao: '🏗 Administração local', dica: 'Percentual no custo direto × TCU, equipe técnica, UR 05.100.0900 até 5 %, verba e critério de medição',
      palavras: ['administracao local', 'adm local', 'equipe tecnica', 'engenheiro', 'mestre', 'encarregado', '05.100', 'ur ', 'unidade de referencia', 'canteiro', 'complementar'], rodar: adminLocal,
      pergunta: 'Confira a administração local do meu orçamento: percentual pelo TCU, equipe técnica, item complementar 05.100.0900 até 5 % e como medir no edital. Cite a jurisprudência.' },
    { id: 'desconto', nome: 'Simulação de desconto linear', botao: '🏷️ Simular desconto', dica: 'Total refeito item a item com 5 a 25 % (ou o % que você perguntar)',
      palavras: ['desconto', 'abatimento', 'quanto fica', 'proposta com', 'lance de'], rodar: desconto,
      pergunta: 'Explique a simulação de desconto do meu orçamento: até onde posso ir com segurança e o que preciso para provar a exequibilidade.' },
    { id: 'aditivo', nome: 'Desconto depois do aditivo (art. 128)', botao: '📐 Desconto no aditivo', dica: 'Confere se o aditivo reduziu o desconto do contrato (jogo de planilha)',
      palavras: ['aditivo', 'aditamento', 'art 128', 'art. 128', 'jogo de planilha'], rodar: aditivo,
      pergunta: 'Explique a conferência do desconto depois do aditivo (art. 128), de onde tiro cada valor e o que fazer se não atender.' },
    { id: 'limites', nome: 'Limites da proposta e da dispensa', botao: '📏 Limites da proposta', palavras: ['inexequ', '75', '85', 'garantia', 'desconto max', 'lance', 'dispensa', 'limite'], rodar: limites,
      pergunta: 'Explique os limites de inexequibilidade, a garantia adicional e se cabe dispensa para o valor do meu orçamento.' }
  ];
  window.TC_ASSIST_CONTEXTO = resumo;
  window.TC_ASSIST_PAPEIS =
    'VOCÊ É UMA DUPLA no programa de Orçamento de Obras do Total Civil: ⚙ ENGENHEIRO de custos de obras públicas (SINAPI, EMOP, SCO, composições, BDI, encargos, quantitativos, cronograma) ' +
    'e ⚖ ADVOGADO de licitações e contratos (Lei 14.133/2021, decretos federais vigentes, súmulas e acórdãos do TCU).\n' +
    '- Se a pergunta tiver qualquer aspecto legal (licitação, dispensa, contrato, aditivo, reajuste, BDI aceito, controle interno, procuradoria, TCU, limites, prazos), responda em DUAS partes com os títulos "⚙ Engenharia" e "⚖ Jurídico". Se for só técnica, só "⚙ Engenharia"; se for só legal, só "⚖ Jurídico".\n' +
    '- No Jurídico: cite a norma e o artigo que estão nos trechos, diga o que exigem na prática e o risco (o que o controle interno, a procuradoria ou o Tribunal de Contas apontaria). Não invente artigo, súmula ou acórdão; se não estiver nos trechos, diga que precisa conferir no texto vigente. Não é parecer: a análise de juridicidade do edital é da procuradoria ou assessoria jurídica do órgão.\n' +
    '- Quando a lei não for clara ou o usuário precisar DEFENDER um ponto (impugnação, recurso, resposta ao controle interno), fundamente nesta ordem: lei → súmula do TCU → acórdão do TCU → critério do banco de preços (EMOP, SINAPI, SCO), dizendo se é entendimento consolidado (súmula) ou de um caso (acórdão).\n' +
    '- Administração local: é custo direto (não BDI); os percentuais do TCU são para conferir, não para calcular; na EMOP o item 05.100.0900 (UR) vai até 5 % dos itens listados sem detalhar a composição; pagamento proporcional à execução financeira.\n' +
    '- Conta de total, desconto, ABC ou BDI: use só os RESULTADOS DO PROGRAMA. Outras fórmulas: explique as variáveis e unidades e indique o botão 🧮 Calculadora.\n' +
    '- Regras do programa: sem erros de cálculo; entre onerado e desonerado vai à licitação o de menor preço; item parecido com outro é complementar ao de preço inferior antes de ser chamado de duplicado; documentos seguem os modelos do órgão do usuário.';
  window.TC_ASSIST_EXEMPLO = 'Ex.: posso usar EMOP com recurso federal? Meu BDI está bom?';
  window.orc2Especialista = { resumo: resumo, conferir: conferir, abc: abc, bdiTcu: bdiTcu, limites: limites, adminLocal: adminLocal, desconto: desconto, comDesconto: comDesconto, aditivo: aditivo, descontoAditivo: descontoAditivo, lei: lei, totais: totais, LEI: LEI };
})();
