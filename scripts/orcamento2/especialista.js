/* ==================== ESPECIALISTA EM ORÇAMENTO (ORC2-ESP-01) ====================
   Engenheiro de custos + advogado de licitações no Orçamento V2.
   - O /assistente.js (data-base="orcamento") busca os trechos da base engenharia/base/orcamento/
     e chama estas FERRAMENTAS, que fazem as contas com os dados do orçamento aberto (a IA só explica).
   - Valores da lei em 2026: Decreto 12.807/2025 (conferido em 13/12/2026). Ano novo: atualizar LEI abaixo.
   Fonte: scripts/orcamento2/especialista.js (colado pelo build.py). */
(function () {
  'use strict';
  var LEI = { ano: 2026, dispensaObras: 130984.20, norma: 'Decreto 12.807/2025' };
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
    if (reg.SEM && reg.COM) o.push('• ERRO — mistura de regimes EMOP: ' + reg.SEM + ' item(ns) sem desoneração e ' + reg.COM + ' com desoneração. Use um regime só, com o BDI coerente (CPRB só no desonerado).');
    if (Object.keys(db).length > 1) o.push('• Data-base diferente entre itens: ' + Object.keys(db).join(', ') + '. O orçamento tem uma data-base (ela vale para o reajuste).');
    if (zero.length) o.push('• ' + zero.length + ' item(ns) com BDI ZERO: justificar (ex.: item já com BDI na cotação).');
    if (!num(C.principal)) o.push('• BDI principal está 0 %: lançar o BDI e o demonstrativo das parcelas (aba 1).');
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
    return o.join('\n');
  }

  function limites() {
    var T = totais(); if (!T.n) return 'O orçamento aberto não tem itens.';
    var v = T.com, cv = Math.round(v * 100), i75 = Math.floor(cv * 75 / 100) / 100, g85 = Math.floor(cv * 85 / 100) / 100;
    var o = ['Valor orçado (total com BDI): ' + R(v) + '.',
      'Inexequível (Lei 14.133, art. 59, § 4º): proposta abaixo de 75 % = ' + R(i75) + ' (desconto acima de 25 %).',
      'Garantia adicional (art. 59, § 5º): proposta abaixo de 85 % = ' + R(g85) + ' (desconto acima de 15 %); a garantia adicional é a diferença entre o orçado e a proposta.'];
    if (v <= LEI.dispensaObras) o.push('O valor está dentro do limite de dispensa por valor para obras e serviços de engenharia em ' + LEI.ano + ' (' + R(LEI.dispensaObras) + ', art. 75, I; ' + LEI.norma + '), somando tudo o que o órgão contratar da mesma natureza no exercício (art. 75, § 1º).');
    else o.push('Acima do limite de dispensa por valor de obras em ' + LEI.ano + ' (' + R(LEI.dispensaObras) + ', ' + LEI.norma + '): precisa de licitação (salvo outra hipótese legal de contratação direta).');
    return o.join('\n');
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
    { id: 'limites', nome: 'Limites da proposta e da dispensa', botao: '📏 Limites da proposta', palavras: ['inexequ', '75', '85', 'garantia', 'desconto max', 'lance', 'dispensa', 'limite'], rodar: limites,
      pergunta: 'Explique os limites de inexequibilidade, a garantia adicional e se cabe dispensa para o valor do meu orçamento.' }
  ];
  window.TC_ASSIST_CONTEXTO = resumo;
  window.TC_ASSIST_PAPEIS =
    'VOCÊ É UMA DUPLA no programa Orçamento de Obras V2: ⚙ ENGENHEIRO de custos de obras públicas (SINAPI, EMOP, SCO, composições, BDI, encargos, quantitativos, cronograma) ' +
    'e ⚖ ADVOGADO de licitações e contratos (Lei 14.133/2021, decretos federais vigentes, Decreto municipal 3.884/2024 de Rio das Ostras, súmulas e acórdãos do TCU, TCE-RJ).\n' +
    '- Se a pergunta tiver qualquer aspecto legal (licitação, dispensa, contrato, aditivo, reajuste, BDI aceito, controle interno, PGM, TCU, limites, prazos), responda em DUAS partes com os títulos "⚙ Engenharia" e "⚖ Jurídico". Se for só técnica, só "⚙ Engenharia"; se for só legal, só "⚖ Jurídico".\n' +
    '- No Jurídico: cite a norma e o artigo que estão nos trechos, diga o que exigem na prática e o risco (o que o controle interno, a PGM ou o Tribunal de Contas apontaria). Não invente artigo, súmula ou acórdão; se não estiver nos trechos, diga que precisa conferir no texto vigente. Não é parecer: a análise de juridicidade do edital é da Procuradoria-Geral do Município.\n' +
    '- Regras do dono: sem erros de cálculo; entre onerado e desonerado vai à licitação o de menor preço; item parecido com outro é complementar ao de preço inferior antes de ser chamado de duplicado; documentos seguem os modelos da PGM.';
  window.TC_ASSIST_OLA = 'Olá! Somos o Especialista em Orçamento: ⚙ engenheiro de custos + ⚖ advogado de licitações (Lei 14.133/2021, decretos de 2026 e o regulamento de Rio das Ostras). Pergunte, ou use os atalhos acima: eles conferem o orçamento aberto com as contas feitas pelo programa.';
  window.TC_ASSIST_EXEMPLO = 'Ex.: posso usar EMOP com recurso federal? Meu BDI está bom?';
  window.orc2Especialista = { resumo: resumo, conferir: conferir, abc: abc, bdiTcu: bdiTcu, limites: limites, totais: totais, LEI: LEI };
})();
