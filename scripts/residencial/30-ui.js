/* ═══════════════════════════════════════════════════════════════════
   30-ui.js — telas do programa (passo a passo), salvar, desfazer
   ═══════════════════════════════════════════════════════════════════ */
const LSK = 'tc_res_db', LSC = 'tc_res_cfg';
let DB = { cur: null, proj: {} };
let P = null, R = null, ABA = 0, PRAN = null, PRAN_P = '';
const UNDO = [];
let selPav = null, selRoom = null;

/* ── utilidades ── */
const $ = s => document.querySelector(s);
const h = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n2 = (v, d) => (v == null || v === '' || isNaN(+v)) ? '—' : (+v).toLocaleString('pt-BR', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d });
function toast(t, ms) { const el = $('#toast'); el.innerHTML = t; el.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), ms || 2600); }
function getK(o, k) { return k.split('.').reduce((a, p) => a == null ? a : a[p], o); }
function setK(o, k, v) { const ps = k.split('.'); let a = o; ps.slice(0, -1).forEach(p => { if (a[p] == null) a[p] = {}; a = a[p]; }); a[ps[ps.length - 1]] = v; }
function baixar(nome, conteudo, tipo) {
  const b = conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipo || 'application/octet-stream' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function nomeArq(ext) { return (P.nome || 'projeto').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 _-]+/g, '').trim().replace(/\s+/g, '_') + ext; }

/* ── armazenamento ── */
function lerDB() { try { const d = JSON.parse(localStorage.getItem(LSK) || 'null'); if (d && d.proj) DB = d; } catch (e) { } }
function gravarDB() {
  try { localStorage.setItem(LSK, JSON.stringify(DB)); return true; }
  catch (e) { toast('⚠ Não foi possível salvar neste aparelho (memória cheia). Use Exportar › Arquivo do projeto (.json).', 5000); return false; }
}
let _tSalva = null;
function salvarAuto() { clearTimeout(_tSalva); _tSalva = setTimeout(salvar, 600); }
function salvar(aviso) {
  if (!P) return;
  P.atualizado = new Date().toISOString();
  DB.proj[P.id] = P; DB.cur = P.id;
  if (gravarDB() && aviso) toast('💾 Projeto salvo neste aparelho.');
}
function completar(p) {
  const base = RES.padrao();
  const mesclar = (a, b) => { Object.keys(b).forEach(k => { if (a[k] == null) a[k] = b[k]; else if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && typeof a[k] === 'object') mesclar(a[k], b[k]); }); };
  mesclar(p, base);
  if (!p.id) p.id = 'p' + Date.now().toString(36);
  if (!p.legal) p.legal = {};
  if (!p.acab) p.acab = {};
  return p;
}
function abrirProjeto(p) {
  P = completar(p); UNDO.length = 0; selRoom = null; selPav = null;
  recalc(); salvar(); render();
}

/* ── cálculo ── */
function recalc() {
  R = RES.calc(P);
  try { RES.esquadrias(P, R); } catch (e) { console.warn(e); }
  PRAN = null;
}
function pranchasAtuais() {
  const k = JSON.stringify(P);
  if (!PRAN || PRAN_P !== k) {
    const L = RES.legal(P);
    PRAN = L.modoPranchas === 'separadas' ? pranchas(P, R) : [pranchaUnica(P, R, L.formatoUnica || 'auto')];
    PRAN_P = k;
  }
  return PRAN;
}
function editar(fn, semRender) {
  UNDO.push(JSON.stringify(P)); if (UNDO.length > 40) UNDO.shift();
  fn();
  recalc(); salvarAuto();
  if (!semRender) render(); else status();
}
function desfazer() {
  if (!UNDO.length) return toast('Nada para desfazer.');
  P = JSON.parse(UNDO.pop()); recalc(); salvarAuto(); render(); toast('↶ Desfeito.');
}

/* ── campos ── */
function fld(k, lab, o) {
  o = o || {};
  const v = getK(P, k);
  const t = o.t || (o.op ? 'sel' : (typeof v === 'number' || o.num ? 'num' : (typeof v === 'boolean' ? 'chk' : 'txt')));
  let inp;
  const dk = `data-k="${k}" data-t="${t}"`;
  if (t === 'sel') {
    const ops = Array.isArray(o.op) ? o.op.map(x => Array.isArray(x) ? x : [x, x]) : Object.keys(o.op).map(x => [x, typeof o.op[x] === 'string' ? o.op[x] : o.op[x].n]);
    inp = `<select ${dk}>${ops.map(([a, b]) => `<option value="${h(a)}"${String(a) === String(v) ? ' selected' : ''}>${h(b)}</option>`).join('')}</select>`;
  } else if (t === 'chk') {
    inp = `<label style="display:flex;gap:8px;align-items:center;font-weight:600;color:var(--ink);font-size:.86rem"><input type="checkbox" ${dk}${v ? ' checked' : ''} style="width:auto"> ${h(o.cx || 'Sim')}</label>`;
  } else if (t === 'cor') {
    inp = `<input type="color" ${dk} value="${h(v || '#ffffff')}">`;
  } else if (t === 'num') {
    inp = `<input type="number" inputmode="decimal" ${dk} value="${v == null ? '' : v}" step="${o.step || 'any'}"${o.min != null ? ` min="${o.min}"` : ''}${o.max != null ? ` max="${o.max}"` : ''}>`;
  } else if (t === 'data') {
    inp = `<input type="date" ${dk} value="${h(v || '')}">`;
  } else {
    inp = `<input type="text" ${dk} value="${h(v)}" placeholder="${h(o.ph || '')}">`;
  }
  return `<div class="f${o.lg ? ' lg' : ''}"><label>${h(lab)}</label>${inp}${o.aj ? `<div class="aj">${o.aj}</div>` : ''}</div>`;
}
function lerCampo(el) {
  const t = el.dataset.t;
  if (t === 'chk') return el.checked;
  if (t === 'num') { const s = String(el.value).replace(',', '.'); return s === '' ? null : +s; }
  if (t === 'sel') { const v = el.value; return /^-?\d+(\.\d+)?$/.test(v) && typeof getK(P, el.dataset.k) === 'number' ? +v : v; }
  return el.value;
}

/* ── abas ── */
const ABAS = [
  { k: 'terreno', n: 'Terreno', ic: '📍', f: vTerreno },
  { k: 'edif', n: 'Edificação', ic: '🏠', f: vEdif },
  { k: 'amb', n: 'Ambientes', ic: '🛏', f: vAmb },
  { k: 'estr', n: 'Estrutura e cobertura', ic: '🧱', f: vEstr },
  { k: 'acab', n: 'Pintura e revestimentos', ic: '🎨', f: vAcab },
  { k: 'esg', n: 'Esgoto', ic: '🚽', f: vEsg },
  { k: 'legal', n: 'Legalização', ic: '📋', f: vLegal },
  { k: 'planta', n: 'Planta baixa', ic: '📐', f: vPlanta },
  { k: 'cortes', n: 'Cortes e fachada', ic: '🏗', f: vCortes },
  { k: 'sit', n: 'Situação', ic: '🗺', f: vSit },
  { k: 't3', n: '3D', ic: '🧊', f: vTresD },
  { k: 'pran', n: 'Pranchas', ic: '🗂', f: vPran },
  { k: 'memo', n: 'Memorial e verificação', ic: '✅', f: vMemo }
];
function render() {
  if (!P) return;
  $('#pj-nome').value = P.nome || '';
  $('#abas').innerHTML = ABAS.map((a, i) => `<button class="tab-btn${i === ABA ? ' active' : ''}" data-aba="${i}"><i>${a.ic}</i> ${i + 1}. ${h(a.n)}</button>`).join('');
  if (window.t3Parar && ABAS[ABA].k !== 't3') window.t3Parar();
  const A = ABAS[ABA];
  let corpo = '';
  try { corpo = A.f(); } catch (e) { console.error(e); corpo = `<div class="card"><div class="av erro">Erro ao montar esta tela: ${h(e.message)}</div></div>`; }
  $('#main').innerHTML = `<section class="pane">${corpo}${navBtns()}</section>`;
  if (A.depois) A.depois();
  if (A.k === 't3' && window.t3Abrir) window.t3Abrir($('#t3'));
  if (A.k === 'planta') ligaEditor();
  status();
  const ab = $('#abas .active'); if (ab && ab.scrollIntoView) ab.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function navBtns() {
  return `<div class="nav noprint">${ABA > 0 ? `<button class="bt" data-ir="${ABA - 1}">← ${h(ABAS[ABA - 1].n)}</button>` : '<span></span>'}${ABA < ABAS.length - 1 ? `<button class="bt pri" data-ir="${ABA + 1}">Próximo: ${h(ABAS[ABA + 1].n)} →</button>` : ''}</div>`;
}
function status() {
  if (!R) return;
  const A = R.areas, erros = R.avisos.filter(a => a.n === 'erro').length + (R.esg.avisos || []).filter(a => /erro/i.test(a.n || '')).length;
  const al = R.avisos.length - erros;
  const T = P.terreno;
  $('#status').innerHTML = [
    `<span class="chip">Área construída <b>&nbsp;${n2(A.tot)} m²</b></span>`,
    `<span class="chip ${A.TO > (+T.to || 1) ? 'err' : 'ok'}">TO ${n2(A.TO * 100, 1)} %</span>`,
    `<span class="chip ${A.CA > (+T.ca || 99) ? 'err' : 'ok'}">CA ${n2(A.CA, 2)}</span>`,
    `<span class="chip ${A.TP < (+T.perm || 0) ? 'err' : 'ok'}">Permeável ${n2(A.TP * 100, 1)} %</span>`,
    `<span class="chip">${R.G.pavs ? Object.keys(R.pav).length : 1} planta(s) · ${R.niv.L.length} pav.</span>`,
    (R.auto && R.auto.mudou && R.auto.depois.e < R.auto.antes.e) ? `<span class="chip ok" title="A planta foi rearrumada sozinha">🛠 corrigida: ${R.auto.antes.e} → ${R.auto.depois.e} erro(s)</span>` : '',
    erros ? `<span class="chip err cl" data-ir="${ABAS.length - 1}">⛔ ${erros} erro(s)</span>` : '',
    al ? `<span class="chip warn cl" data-ir="${ABAS.length - 1}">⚠ ${al} alerta(s)</span>` : (erros ? '' : '<span class="chip ok">✔ sem erros</span>')
  ].join(' ');
}
const MODO_TXT = { simples: 'arranjo em faixas', semPilha: 'faixas sem cômodos empilhados', duas: 'cômodos íntimos também ao lado da faixa social', vertical: 'circulação no sentido da profundidade, cômodos dos dois lados' };
function autoHTML() {
  const a = R && R.auto; if (!a) return '';
  const lig = a.ligado;
  const btn = `<button class="bt peq" data-act="autoTroca">${lig ? '⏸ Desligar a correção automática' : '🛠 Ligar a correção automática'}</button>`;
  if (!lig) return `<div class="av alerta" style="margin-bottom:10px">⏸ Correção automática desligada: a planta usa só as larguras e o arranjo padrão. ${btn}</div>`;
  const melhorou = a.mudou && (a.depois.e < a.antes.e || (a.depois.e === a.antes.e && a.depois.a < a.antes.a));
  if (!melhorou) return `<div class="aj" style="margin:0 0 8px">🛠 Correção automática ligada: ao pôr ou tirar cômodos o programa rearruma a planta para não dar erro. ${btn}</div>`;
  const larg = a.Wdepois && Math.abs(a.Wdepois - a.Wantes) > 0.01 ? `; largura ${P.edif.tipo === 'edificio' ? 'do apartamento' : 'da construção'} ${n2(a.Wantes)} → ${n2(a.Wdepois)} m` : '';
  return `<div class="av" style="background:var(--ok-bg);color:var(--ok-ink);margin-bottom:10px">🛠 <b>Correção automática:</b> ${a.antes.e} erro(s) e ${a.antes.a} alerta(s) → <b>${a.depois.e} erro(s) e ${a.depois.a} alerta(s)</b>. Arranjo: ${h(MODO_TXT[a.modo] || a.modo)}${larg}. ${btn}</div>`;
}
function card(tit, corpo, dica) { return `<div class="card">${tit ? `<h2>${tit}</h2>` : ''}${dica ? `<p class="dica">${dica}</p>` : ''}${corpo}</div>`; }
function grade(c) { return `<div class="fg">${c}</div>`; }
function avisosHTML(L) {
  if (!L || !L.length) return '<div class="av" style="background:var(--ok-bg);color:var(--ok-ink)">✔ Nenhum problema encontrado.</div>';
  return `<div class="avs">${L.map(a => `<div class="av ${a.n === 'erro' ? 'erro' : 'alerta'}">${a.n === 'erro' ? '⛔' : '⚠'} ${h(a.t)}</div>`).join('')}</div>`;
}

/* ── 1. TERRENO ── */
function vTerreno() {
  const T = P.terreno;
  return card('1. Terreno e localização', grade(
    fld('terreno.endereco', 'Endereço (rua e número)', { lg: 1, ph: 'Ex.: Rua das Flores, 120' }) +
    fld('terreno.bairro', 'Bairro') + fld('terreno.cidade', 'Cidade') + fld('terreno.uf', 'UF') +
    fld('terreno.quadra', 'Quadra') + fld('terreno.lote', 'Lote') +
    fld('terreno.rua', 'Nome da rua (desenho)') +
    fld('terreno.testada', 'Testada — frente do lote (m)', { num: 1, step: 0.01 }) +
    fld('terreno.prof', 'Profundidade do lote (m)', { num: 1, step: 0.01 }) +
    fld('terreno.largRua', 'Largura da rua (m)', { num: 1 }) +
    fld('terreno.passeio', 'Largura do passeio (m)', { num: 1 }) +
    fld('terreno.esquina', 'Lote de esquina', { t: 'chk', cx: 'Sim, faz esquina' }) +
    (T.esquina ? fld('terreno.ruaLat', 'Nome da rua lateral') : '') +
    fld('terreno.norte', 'Norte (graus, 0 = para cima no desenho)', { num: 1, step: 1 }) +
    fld('terreno.lat', 'Latitude (opcional)', { num: 1, ph: '-22,5' }) +
    fld('terreno.lng', 'Longitude (opcional)', { num: 1 }) +
    fld('terreno.declive', 'Declive do terreno para o fundo (%)', { num: 1, aj: 'Positivo = o fundo é mais baixo que a rua.' })
  ), 'Digite as medidas do lote como estão na escritura ou no espelho do IPTU. Os recuos e índices vêm da Lei de Uso e Ocupação do Solo (zoneamento) do município.') +
  card('Recuos e índices urbanísticos', grade(
    fld('terreno.recF', 'Recuo frontal (m)', { num: 1 }) +
    fld('terreno.recL', 'Afastamento lateral esquerdo (m)', { num: 1 }) +
    fld('terreno.recLD', 'Afastamento lateral direito (m)', { num: 1 }) +
    fld('terreno.recFu', 'Afastamento de fundos (m)', { num: 1 }) +
    fld('terreno.to', 'Taxa de ocupação máxima (0 a 1)', { num: 1, step: 0.01, aj: 'Ex.: 0,60 = 60 % do terreno.' }) +
    fld('terreno.ca', 'Coeficiente de aproveitamento máx.', { num: 1, step: 0.01 }) +
    fld('terreno.perm', 'Taxa de permeabilidade mínima (0 a 1)', { num: 1, step: 0.01 }) +
    fld('terreno.pavExt', 'Pisos externos impermeáveis (m²)', { num: 1, aj: 'Calçadas, rampas e pátios cimentados dentro do lote (reduzem a área permeável).' })
  ) + kpisIndices());
}
function kpisIndices() {
  const A = R.areas, T = P.terreno;
  const k = (v, l, ok) => `<div class="kpi ${ok ? 'ok' : 'err'}"><b>${v}</b><span>${l}</span></div>`;
  return `<div class="kpis" style="margin-top:12px">
    <div class="kpi"><b>${n2(A.At)} m²</b><span>Área do terreno</span></div>
    ${k(n2(A.TO * 100, 1) + ' %', 'Taxa de ocupação (máx. ' + n2((+T.to || 0) * 100, 0) + ' %)', A.TO <= (+T.to || 1) + 1e-9)}
    ${k(n2(A.CA, 2), 'Coef. aproveitamento (máx. ' + n2(T.ca, 2) + ')', A.CA <= (+T.ca || 99) + 1e-9)}
    ${k(n2(A.TP * 100, 1) + ' %', 'Permeável (mín. ' + n2((+T.perm || 0) * 100, 0) + ' %)', A.TP + 1e-9 >= (+T.perm || 0))}
  </div>`;
}

/* ── 2. EDIFICAÇÃO ── */
function vEdif() {
  const E = P.edif;
  const tipos = `<div class="mods" style="margin-bottom:12px">${[['casa', '🏠', 'Casa térrea', '1 pavimento'], ['sobrado', '🏘', 'Sobrado', 'Térreo + superior'], ['edificio', '🏢', 'Edifício', 'Apartamentos tipo repetidos']].map(([k, ic, n, d]) =>
    `<button class="mod${E.tipo === k ? ' on' : ''}" data-tipo="${k}" style="${E.tipo === k ? 'border-color:var(--accent);box-shadow:var(--shadow)' : ''}"><span class="ic">${ic}</span><b>${n}</b><small>${d}</small></button>`).join('')}</div>`;
  let pds = '';
  if (E.tipo === 'casa') pds = fld('edif.pd.0', 'Pé-direito do térreo (m)', { num: 1, step: 0.05, aj: 'Mínimo usual 2,60 m (salas e quartos) — confira o Código de Obras.' });
  else if (E.tipo === 'sobrado') pds = fld('edif.pd.0', 'Pé-direito do térreo (m)', { num: 1, step: 0.05 }) + fld('edif.pd.1', 'Pé-direito do pavimento superior (m)', { num: 1, step: 0.05 });
  else pds = fld('edif.pav', 'Número de pavimentos (com o térreo)', { num: 1, step: 1, min: 2 }) +
    fld('edif.aptos', 'Apartamentos por andar', { op: [[1, '1'], [2, '2'], [4, '4']], num: 1 }) +
    fld('edif.terreo', 'Uso do térreo', { op: { garagem: 'Pilotis / garagem', apartamentos: 'Apartamentos (igual ao tipo)', comercial: 'Lojas (uso misto)' } }) +
    fld('edif.pdTerreo', 'Pé-direito do térreo (m)', { num: 1, step: 0.05 }) +
    fld('edif.pdTipo', 'Pé-direito do pavimento tipo (m)', { num: 1, step: 0.05 });
  const niv = R.niv.L.map(l => `<tr><td>${h(l.nome)}</td><td class="n">${n2(l.z)}</td><td class="n">${n2(l.pd)}</td></tr>`).join('');
  return card('2. Tipo de edificação e pés-direitos', tipos + grade(pds +
    fld('edif.laje', 'Espessura da laje (m)', { num: 1, step: 0.01 }) +
    fld('edif.caixa', 'Caixa d’água sobre a cobertura', { t: 'chk', cx: 'Sim' })) +
    `<h3 style="margin-top:14px">Níveis calculados</h3><div class="tw"><table class="t"><thead><tr><th>Pavimento</th><th class="n">Nível do piso (m)</th><th class="n">Pé-direito (m)</th></tr></thead><tbody>${niv}</tbody><tfoot><tr><td>Altura até o topo da última laje</td><td class="n">${n2(R.niv.topo)}</td><td></td></tr></tfoot></table></div>`,
    'Escolha o tipo. No edifício, você descreve UM apartamento na aba Ambientes e o programa repete nos andares.');
}

/* ── 3. AMBIENTES ── */
function vAmb() {
  const cont = {}; P.amb.forEach(a => cont[a.t] = (cont[a.t] || 0) + 1);
  const cnts = RES.ORDEM_PROG.map(t => { const T = RES.TIPOS[t]; return `<div class="cnt"><span class="ic">${T.ic || '▫'}</span><span class="nm">${h(T.n)}</span><button data-menos="${t}" title="Tirar">−</button><b>${cont[t] || 0}</b><button data-mais="${t}" title="Pôr mais um">+</button></div>`; }).join('');
  const sob = P.edif.tipo === 'sobrado';
  const linhas = P.amb.map(a => `<tr>
    <td>${RES.TIPOS[a.t].ic || ''}</td>
    <td><input data-a="${a.id}:nome" value="${h(a.nome)}"></td>
    <td><input type="number" step="0.05" data-a="${a.id}:w" value="${a.w}"></td>
    <td><input type="number" step="0.05" data-a="${a.id}:d" value="${a.d}"></td>
    <td class="n">${n2(a.w * a.d)}</td>
    ${sob ? `<td><select data-a="${a.id}:pav"><option value="T"${a.pav !== 'S' ? ' selected' : ''}>Térreo</option><option value="S"${a.pav === 'S' ? ' selected' : ''}>Superior</option></select></td>` : ''}
    <td><button class="bt peq perigo" data-del="${a.id}" title="Excluir">🗑</button></td></tr>`).join('');
  const tot = P.amb.reduce((s, a) => s + a.w * a.d, 0);
  const manual = Object.keys(P.plantas || {}).some(k => (P.plantas[k] || []).length);
  return card('3. Ambientes' + (P.edif.tipo === 'edificio' ? ' de UM apartamento tipo' : ''),
    autoHTML() + (manual ? `<div class="av alerta" style="margin-bottom:10px">⚠ Você ajustou a planta à mão. Mudanças aqui só aparecem na planta se voltar ao automático. <button class="bt peq" data-act="plantaAuto">↺ Voltar a planta ao automático</button></div>` : '') +
    `<div class="prog">${cnts}</div>`,
    'Toque em + e − para dizer quantos cômodos quer. Circulação, hall, escada, closet e banho da suíte o programa cria sozinho.') +
    card('Medidas de cada ambiente (desejadas)', `<div class="tw"><table class="t"><thead><tr><th></th><th>Nome</th><th>Largura (m)</th><th>Comprimento (m)</th><th class="n">Área (m²)</th>${sob ? '<th>Pavimento</th>' : ''}<th></th></tr></thead><tbody>${linhas}</tbody><tfoot><tr><td></td><td>Total desejado</td><td></td><td></td><td class="n">${n2(tot)}</td>${sob ? '<td></td>' : ''}<td></td></tr></tfoot></table></div>`,
    'As medidas são o ponto de partida: o programa encaixa tudo no terreno e pode ajustar um pouco cada cômodo. Confira na aba Planta baixa.') +
    card('Resultado', kpisAreas() + `<h3 style="margin-top:12px">Conferência</h3>` + avisosHTML(R.avisos));
}
function kpisAreas() {
  const A = R.areas;
  return `<div class="kpis">${A.pav.map(p => `<div class="kpi"><b>${n2(p.a)} m²</b><span>${h(p.nome)}</span></div>`).join('')}
    <div class="kpi"><b>${n2(A.tot)} m²</b><span>Área total construída</span></div>
    <div class="kpi"><b>${n2(A.util)} m²</b><span>Área útil</span></div>
    <div class="kpi"><b>${n2(R.G.W)} × ${n2(R.G.D)} m</b><span>Projeção (largura × fundo)</span></div>
    ${A.unidades > 1 ? `<div class="kpi"><b>${A.unidades}</b><span>Unidades</span></div>` : ''}</div>`;
}

/* ── 4. ESTRUTURA ── */
function vEstr() {
  const S = P.estr, E = P.edif;
  const cob = RES.COBERTURAS[E.cob] || {};
  return card('4. Sistema estrutural e paredes', grade(
    fld('estr.sis', 'Sistema construtivo', { op: RES.SISTEMAS, lg: 1 }) +
    fld('estr.fund', 'Fundação', { op: RES.FUNDACOES, lg: 1, aj: 'A fundação definitiva depende da sondagem do solo e do cálculo estrutural (NBR 6122).' }) +
    fld('estr.ved', 'Vedação (paredes)', { op: RES.VEDACOES }) +
    fld('estr.eExt', 'Espessura das paredes externas (m)', { num: 1, step: 0.01 }) +
    fld('estr.eInt', 'Espessura das paredes internas (m)', { num: 1, step: 0.01 }) +
    fld('estr.pilar', 'Lado do pilar (m)', { num: 1, step: 0.01 }) +
    fld('estr.vao', 'Vão máximo entre pilares (m)', { num: 1, step: 0.1 })
  ), 'Isto define o desenho (espessura das paredes, pilares nos cortes) e o memorial. O cálculo da estrutura é feito à parte pelo engenheiro (programa Concreto Armado do Total Civil).') +
  card('Cobertura', grade(
    fld('edif.cob', 'Tipo de cobertura', { op: RES.COBERTURAS, lg: 1 }) +
    (cob.laje ? fld('edif.platibanda', 'Altura da platibanda (m)', { num: 1, step: 0.05 }) : fld('edif.beiral', 'Beiral (m)', { num: 1, step: 0.05 }))
  ) + `<p class="aj" style="margin-top:8px">Inclinação usada no desenho: <b>${n2((cob.inc || 0) * 100, 0)} %</b>. Telha cerâmica ≥ 30 %, fibrocimento ≥ 15 %, metálica ≥ 10 % (confira o catálogo do fabricante).</p>`);
}

/* ── 5. ACABAMENTOS ── */
const CAMPOS_AC = [['piso', 'Piso', RES.PISOS], ['parede', 'Parede', RES.PAREDES], ['azH', 'Azulejo até (m)', null], ['azul', 'Azulejo', RES.AZULEJOS], ['teto', 'Teto', RES.TETOS], ['rodape', 'Rodapé', RES.RODAPES]];
function vAcab() {
  const G = RES.acabGeral(P);
  const tipos = []; R.lista.forEach(l => l.d.rooms.forEach(r => { if (tipos.indexOf(r.t) < 0 && r.t !== 'poco' && r.t !== 'escada') tipos.push(r.t); }));
  const opSel = (t, c, op, v) => `<select data-ac="${t}:${c}">${Object.keys(op).map(k => `<option value="${k}"${k === v ? ' selected' : ''}>${h(typeof op[k] === 'string' ? op[k] : op[k].n)}</option>`).join('')}</select>`;
  const linhas = tipos.map(t => {
    const ac = RES.acabDe(P, { t });
    const T = RES.TIPOS[t] || { n: t };
    return `<tr><td><b>${h(T.n)}</b></td>${CAMPOS_AC.map(([c, , op]) => `<td>${op ? opSel(t, c, op, ac[c]) : `<input type="number" step="0.1" min="0" data-ac="${t}:${c}" value="${ac[c] || 0}" style="width:70px">`}</td>`).join('')}
      <td><input type="color" data-ac="${t}:corP" value="${ac.corP}" title="Cor da parede"></td><td><input type="color" data-ac="${t}:corPiso" value="${ac.corPiso}" title="Cor do piso"></td><td><input type="color" data-ac="${t}:corT" value="${ac.corT || '#ffffff'}" title="Cor do teto"></td></tr>`;
  }).join('');
  const AC = RES.acabamentos(P, R);
  const mat = AC.mat.map(m => `<tr><td>${h(m.grupo)}</td><td>${h(m.item)}</td><td class="n">${n2(m.q)}</td><td>${h(m.un)}</td><td>${h(m.emb || '')}</td><td>${h(m.obs || '')}</td></tr>`).join('');
  const porAmb = AC.linhas.map(l => `<tr><td>${h(l.nome)}${l.rep > 1 ? ` <small>(×${l.rep})</small>` : ''}</td><td><span class="cor" style="background:${l.ac.corPiso}"></span> ${n2(l.piso)}</td><td><span class="cor" style="background:${l.ac.corP}"></span> ${n2(l.par)}</td><td class="n">${n2(l.az)}</td><td class="n">${n2(l.teto)}</td><td class="n">${n2(l.rod)}</td><td class="n">${n2(l.vaos)}</td></tr>`).join('');
  return card('5. Pintura e revestimentos — por tipo de ambiente', `<div class="tw"><table class="t"><thead><tr><th>Ambiente</th>${CAMPOS_AC.map(c => `<th>${c[1]}</th>`).join('')}<th>Cor parede</th><th>Cor piso</th><th>Cor teto</th></tr></thead><tbody>${linhas}</tbody></table></div>`,
    'Escolha o acabamento de cada tipo de cômodo. As cores aparecem na planta e no 3D. As áreas de parede já descontam portas e janelas.') +
    card('Fachada e parâmetros', grade(
      fld('acab.geral.fachada', 'Acabamento da fachada', { op: RES.FACHADAS }) +
      fld('acab.geral.corFach', 'Cor da fachada', { t: 'cor' }) +
      fld('acab.geral.corDet', 'Cor dos detalhes (esquadrias, faixas)', { t: 'cor' }) +
      fld('acab.geral.reboco', 'Paredes com chapisco + reboco', { t: 'chk' }) +
      fld('acab.geral.demaos', 'Demãos de tinta', { num: 1, step: 1 }) +
      fld('acab.geral.perda', 'Perda / recorte (0 a 1)', { num: 1, step: 0.01 })
    ) + `<p class="aj">Valores atuais: fachada ${h((RES.FACHADAS[G.fachada] || {}).n || G.fachada)}, ${G.demaos} demãos, ${n2(G.perda * 100, 0)} % de perda.</p>`) +
    card('Áreas por ambiente (m²)', `<div class="tw"><table class="t"><thead><tr><th>Ambiente</th><th>Piso</th><th>Pintura parede</th><th class="n">Azulejo</th><th class="n">Teto</th><th class="n">Rodapé (m)</th><th class="n">Vãos descontados</th></tr></thead><tbody>${porAmb}</tbody></table></div>`) +
    card('Lista de materiais', `<div class="tw"><table class="t"><thead><tr><th>Grupo</th><th>Material</th><th class="n">Quantidade</th><th>Un.</th><th>Embalagem</th><th>Observação</th></tr></thead><tbody>${mat}</tbody></table></div>`,
      'Quantidades estimadas para compra (com perda). Confira o consumo no catálogo do fabricante escolhido.');
}

/* ── 6. ESGOTO ── */
function vEsg() {
  const S = P.esg, E = R.esg;
  const rede = S.destino === 'rede';
  let res = `<div class="kpis"><div class="kpi"><b>${E.N}</b><span>Contribuintes (pessoas)</span></div><div class="kpi"><b>${n2(E.C, 0)} L</b><span>por pessoa/dia</span></div><div class="kpi"><b>${n2(E.Cd, 0)} L/dia</b><span>Contribuição diária</span></div><div class="kpi"><b>${h(E.cg.tipo)}</b><span>Caixa de gordura (NBR 8160)</span></div></div>`;
  if (rede) res += `<p style="margin-top:10px">${h(E.texto)}</p>`;
  else {
    res += `<div class="tw" style="margin-top:12px"><table class="t"><thead><tr><th>Unidade</th><th>Cálculo</th><th>Resultado</th></tr></thead><tbody>
      <tr><td><b>Tanque séptico</b> (NBR 7229)</td><td>V = 1000 + N·(C·T + K·Lf) = 1000 + ${E.N}·(${E.C}·${n2(E.fossa.T)} + ${E.fossa.K}·${E.Lf}) = ${n2(E.fossa.V, 0)} L</td><td>${h(E.fossa.dim)}</td></tr>
      ${E.filtro ? `<tr><td><b>Filtro anaeróbio</b> (NBR 13969)</td><td>Vu = 1,6·N·C·T = 1,6·${E.N}·${E.C}·${n2(E.filtro.T)} → adotado ${n2(E.filtro.V, 0)} L (mín. 1.000 L)</td><td>${h(E.filtro.dim)}</td></tr>` : ''}
      <tr><td><b>Sumidouro</b> (NBR 13969)</td><td>A = N·C / Ci = ${n2(E.Cd, 0)} / ${n2(E.sum.Ci, 0)} = ${n2(E.sum.A)} m²</td><td>${h(E.sum.dim)}; distância entre eles ≥ ${n2(E.sum.dist)} m</td></tr>
    </tbody></table></div>`;
  }
  return card('6. Destino do esgoto', grade(
    fld('esg.destino', 'Para onde vai o esgoto', { op: { fossa: 'Fossa séptica + filtro + sumidouro (sem rede)', rede: 'Ligação à rede pública de esgoto' }, lg: 1 }) +
    fld('esg.padrao', 'Padrão da residência', { op: RES.CONTRIB }) +
    fld('esg.pq', 'Pessoas por quarto', { num: 1, step: 1, aj: 'NBR 7229: 2 pessoas por dormitório.' }) +
    fld('esg.extra', 'Pessoas a mais (empregada etc.)', { num: 1, step: 1 }) +
    fld('esg.cg', 'Caixa de gordura', { t: 'chk' }) +
    (rede ? fld('esg.redeProf', 'Profundidade da rede na rua (m)', { num: 1, step: 0.05 }) :
      fld('esg.temp', 'Temperatura média do mês mais frio', { op: [[1, 'Abaixo de 15 °C'], [2, '15 a 25 °C'], [3, 'Acima de 25 °C']], num: 1 }) +
      fld('esg.limpeza', 'Intervalo de limpeza (anos)', { op: [[1, '1 ano'], [2, '2 anos'], [3, '3 anos'], [4, '4 anos'], [5, '5 anos']], num: 1 }) +
      fld('esg.forma', 'Forma do tanque', { op: { cil: 'Cilíndrico (anéis)', ret: 'Retangular (alvenaria)' } }) +
      fld('esg.filtro', 'Filtro anaeróbio', { t: 'chk', cx: 'Usar filtro antes do sumidouro' }) +
      fld('esg.solo', 'Tipo de solo', { op: RES.SOLOS, lg: 1 }) +
      fld('esg.ci', 'Ci medido no ensaio (L/m²·dia)', { num: 1, aj: 'Vazio = valor do tipo de solo. O ideal é o ensaio de infiltração (NBR 13969 anexo A).' }) +
      fld('esg.lencol', 'Profundidade do lençol freático (m)', { num: 1, step: 0.1 }) +
      fld('esg.dSum', 'Diâmetro do sumidouro (m)', { num: 1, step: 0.1 }) +
      fld('esg.prof', 'Altura útil máxima do sumidouro (m)', { num: 1, step: 0.1 }))
  ), 'Se a rua tem rede de esgoto, a ligação é obrigatória. Sem rede, o programa dimensiona o tanque séptico, o filtro e o sumidouro pelas normas.') +
    card('Dimensionamento', res + `<h3 style="margin-top:12px">Conferência</h3>` + avisosHTML((E.avisos || []).map(a => typeof a === 'string' ? { n: 'alerta', t: a } : a))) +
    card('Desenho do sistema', `<div class="desenho">${svgDe(esgotoCena(P, R))}</div>`);
}

/* ── 7. LEGALIZAÇÃO ── */
function vLegal() {
  const L = RES.legal(P);
  if (!P.legal) P.legal = {};
  const Q = RES.quadroAreas(P, R);
  const docs = RES.documentos(P, R);
  const grupos = {}; docs.forEach(d => (grupos[d.g] = grupos[d.g] || []).push(d));
  const ic = ok => ok === true ? '<span class="ok-ic">✔</span>' : (ok === false ? '<span class="err-ic">✖</span>' : '☐');
  const lista = Object.keys(grupos).map(g => `<h3 style="margin-top:12px">${h(g)}</h3><div class="tw"><table class="t"><tbody>${grupos[g].map(d => `<tr><td style="width:28px;text-align:center">${ic(d.ok)}</td><td>${h(d.t)}</td><td><small>${h(d.obs || '')}</small></td></tr>`).join('')}</tbody></table></div>`).join('');
  const ind = Q.ind.map(i => `<tr><td>${h(i.n)}</td><td class="n">${h(i.fmt(i.v))}</td><td class="n">${i.tipo === 'max' ? 'máx. ' : 'mín. '}${h(i.fmt(i.max))}</td><td>${i.ok ? '<span class="ok-ic">✔ atende</span>' : '<span class="err-ic">✖ não atende</span>'}</td></tr>`).join('');
  const lin = Q.linhas.map(l => `<tr${/total constru/i.test(l[0]) ? ' style="font-weight:800"' : ''}><td>${h(l[0])}</td><td class="n">${n2(l[1])}</td></tr>`).join('');
  void L;
  return card('7. Dados para a prefeitura (carimbo)', grade(
    fld('legal.proc', 'Tipo de processo', { op: RES.PROCESSOS, lg: 1 }) +
    fld('legal.uso', 'Uso', { op: Object.assign({ '': '(automático)' }, RES.USOS) }) +
    fld('legal.proprietario', 'Proprietário(a)', { lg: 1 }) +
    fld('legal.docProp', 'CPF / CNPJ') + fld('legal.tel', 'Telefone') + fld('legal.email', 'E-mail') +
    fld('legal.inscricao', 'Inscrição imobiliária (IPTU)') + fld('legal.matricula', 'Matrícula do imóvel (RGI)') + fld('legal.cartorio', 'Cartório (Ofício)') +
    fld('legal.zona', 'Zona (zoneamento)') + fld('legal.loteamento', 'Loteamento') +
    fld('legal.resp', 'Responsável técnico', { lg: 1 }) + fld('legal.titulo', 'Título profissional') +
    fld('legal.conselho', 'Conselho', { op: ['CREA', 'CAU', 'CFT'] }) + fld('legal.registro', 'Nº do registro') +
    fld('legal.art', 'ART / RRT / TRT nº') +
    fld('legal.autor', 'Autor do projeto (se outro)') + fld('legal.autorReg', 'Registro do autor') +
    fld('legal.exist', 'Área já existente / a legalizar (m²)', { num: 1, aj: 'Para legalização ou acréscimo: área que já está construída.' }) +
    fld('legal.prancha', 'Formato da prancha', { op: ['A0', 'A1', 'A2', 'A3'] }) +
    fld('legal.data', 'Data das pranchas', { t: 'data' })
  ), 'Esses dados vão no carimbo das 4 pranchas, no memorial e no requerimento. Campos vazios aparecem como “—”.') +
    card('Quadro de áreas e índices', `<div class="cols"><div class="tw"><table class="t"><thead><tr><th>Descrição</th><th class="n">Área (m²)</th></tr></thead><tbody>${lin}</tbody></table></div><div class="tw"><table class="t"><thead><tr><th>Índice</th><th class="n">Projeto</th><th class="n">Permitido</th><th></th></tr></thead><tbody>${ind}</tbody></table></div></div>`) +
    card('Lista de documentos — aprovação, legalização e habite-se', lista,
      '✔ = já sai pronto do programa · ✖ = falta preencher acima · ☐ = providenciar fora do programa. A lista é a usual; cada prefeitura pode pedir mais — confira no setor de licenciamento.');
}

/* ── 8. PLANTA BAIXA (editor) ── */
function vPlanta() {
  const ks = Object.keys(R.pav);
  if (!selPav || !R.pav[selPav]) selPav = ks[0];
  const nomes = {}; R.lista.forEach(l => { if (!nomes[l.k]) nomes[l.k] = l.nome.replace(/\s*\(.*\)$/, '').replace(/^\d+º pavimento/, 'Pavimento tipo'); });
  const manual = (P.plantas[selPav] || []).length > 0;
  const rooms = R.pav[selPav].rooms;
  const rs = rooms.find(r => r.id === selRoom);
  const side = rs ? `<div class="card" style="margin:0"><h3>${h(rs.nome)}</h3>${grade(
    ['x', 'y', 'w', 'h'].map(c => `<div class="f"><label>${{ x: 'Posição X (m)', y: 'Posição Y (m)', w: 'Largura (m)', h: 'Comprimento (m)' }[c]}</label><input type="number" step="0.05" data-rm="${c}" value="${(+rs[c]).toFixed(2)}"></div>`).join(''))}
    <p class="aj">Área: <b>${n2(rs.w * rs.h)} m²</b>. Arraste o cômodo no desenho ou use as setas:</p>
    <div style="display:grid;grid-template-columns:repeat(3,40px);gap:4px;justify-content:center"><span></span><button class="bt peq" data-mv="0,0.1">↑</button><span></span><button class="bt peq" data-mv="-0.1,0">←</button><span></span><button class="bt peq" data-mv="0.1,0">→</button><span></span><button class="bt peq" data-mv="0,-0.1">↓</button><span></span></div>
    <p class="aj">Passo de 10 cm. Shift + arrastar = livre (sem encaixe).</p></div>` : `<div class="card" style="margin:0"><p class="aj">Toque num cômodo do desenho para ver as medidas, mover ou mudar o tamanho.</p></div>`;
  const av = R.avisos.filter(a => !a.pav || a.pav === selPav);
  return card('8. Planta baixa', autoHTML() + `<div class="dbar">${ks.map(k => `<button class="bt peq${k === selPav ? ' on' : ''}" data-pav="${k}">${h(nomes[k] || k)}</button>`).join('')}<span class="sep"></span>
      ${fldVis('cotas', 'Cotas')}${fldVis('moveis', 'Móveis')}${fldVis('corte', 'Linhas de corte')}<span class="sep"></span>
      ${manual ? '<span class="chip warn">ajustada à mão</span> <button class="bt peq" data-act="plantaAuto">↺ Automático</button>' : '<span class="chip">automática</span>'}
      <button class="bt peq" data-act="svgPlanta">⬇ SVG</button></div>
    <div class="ed-side"><div class="desenho" id="ed-planta">${svgDe(plantaCena(P, R, selPav), { attr: 'id="svg-planta"' })}</div><div>${side}<h3 style="margin-top:12px">Conferência deste pavimento</h3>${avisosHTML(av)}</div></div>`,
    'Ao mover um cômodo, a planta deste pavimento passa a ser “ajustada à mão”. Portas, janelas e paredes são refeitas sozinhas. Para recomeçar, use ↺ Automático.');
}
function fldVis(k, n) { const on = (P.vis || {})[k] !== false; return `<button class="bt peq${on ? ' on' : ''}" data-vis="${k}">${on ? '☑' : '☐'} ${n}</button>`; }
function salaManual() {
  if (!(P.plantas[selPav] || []).length) P.plantas[selPav] = R.pav[selPav].rooms.map(r => { const o = Object.assign({}, r); return o; });
  return P.plantas[selPav];
}
function moverRoom(id, dx, dy, dw, dh) {
  editar(() => {
    const L = salaManual(); const r = L.find(x => x.id === id); if (!r) return;
    r.x = Math.round((r.x + dx) * 1000) / 1000; r.y = Math.round((r.y + dy) * 1000) / 1000;
    if (dw) r.w = Math.max(0.6, Math.round((r.w + dw) * 1000) / 1000);
    if (dh) r.h = Math.max(0.6, Math.round((r.h + dh) * 1000) / 1000);
  });
}
function ligaEditor() {
  const svg = $('#svg-planta'); if (!svg) return;
  if (selRoom) { const el = svg.querySelector(`[data-id="r:${CSS.escape(selRoom)}"]`); if (el) { el.setAttribute('stroke', '#e8590c'); el.setAttribute('stroke-width', '6'); el.setAttribute('stroke-dasharray', ''); } }
  const s = +svg.dataset.s;
  let drag = null;
  const pt = ev => { const m = svg.getScreenCTM(); if (!m) return [0, 0]; const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const q = p.matrixTransform(m.inverse()); return [q.x / s, -q.y / s]; };
  svg.addEventListener('pointerdown', ev => {
    const el = ev.target.closest('[data-id^="r:"]');
    let id = el ? el.dataset.id.slice(2) : null;
    if (!id) { /* toque em parede/texto: procura o cômodo pelo ponto */
      const [mx, my] = pt(ev); const x0 = +svg.dataset.x0, y1 = +svg.dataset.y1; const X = mx + x0, Y = my + y1;
      const r = R.pav[selPav].rooms.find(r => X >= r.x && X <= r.x + r.w && Y >= r.y && Y <= r.y + r.h); id = r ? r.id : null;
    }
    if (!id) return;
    selRoom = id; drag = { id, p0: pt(ev), mov: false }; svg.setPointerCapture(ev.pointerId);
  });
  svg.addEventListener('pointermove', ev => {
    if (!drag) return; const p = pt(ev); const dx = p[0] - drag.p0[0], dy = p[1] - drag.p0[1];
    if (Math.hypot(dx, dy) > 0.08) drag.mov = true;
    if (drag.mov) { const el = svg.querySelector(`[data-id="r:${CSS.escape(drag.id)}"]`); if (el) el.setAttribute('transform', `translate(${dx * s},${-dy * s})`); }
  });
  svg.addEventListener('pointerup', ev => {
    if (!drag) return; const d = drag; drag = null;
    const p = pt(ev); let dx = p[0] - d.p0[0], dy = p[1] - d.p0[1];
    if (!d.mov) { render(); return; }
    if (!ev.shiftKey) { dx = Math.round(dx * 20) / 20; dy = Math.round(dy * 20) / 20; }
    moverRoom(d.id, dx, dy);
  });
}

/* ── 9. CORTES E FACHADA ── */
function vCortes() {
  return card('9. Cortes, fachada e cobertura',
    corteLinhas(R).lista.map(c => `<h3 style="margin-top:14px">Corte ${c.id}</h3><div class="desenho">${svgDe(corteCena(P, R, c.id))}</div>`).join('') + `
     <h3 style="margin-top:14px">Fachada frontal</h3><div class="desenho">${svgDe(fachadaCena(P, R))}</div>
     <h3 style="margin-top:14px">Planta de cobertura</h3><div class="desenho">${svgDe(coberturaCena(P, R))}</div>`,
    'Os cortes passam pelas linhas A–A e B–B marcadas na planta. Mostram pés-direitos, lajes, fundação e cobertura.');
}
/* ── 10. SITUAÇÃO ── */
function vSit() {
  return card('10. Planta de situação e locação', `<div class="desenho">${svgDe(situacaoCena(P, R).C)}</div>` + kpisIndices(),
    'Posição da construção no lote, recuos, rua, passeio, norte e o sistema de esgoto. Os recuos mudam na aba Terreno.');
}
/* ── 11. 3D ── */
function vTresD() {
  return card('11. Visualização 3D', `<div id="t3"><div id="t3-msg">Carregando o 3D…</div></div>`,
    'Arraste para girar, botão direito (ou 2 dedos) para mover, roda (ou pinça) para aproximar. Os botões escolhem o pavimento e o que aparece.');
}
/* ── 12. PRANCHAS ── */
function vPran() {
  const L = RES.legal(P), PR = pranchasAtuais(), U = PR[0].unica ? PR[0] : null;
  const info = U ? `<div class="av ${U.cabe ? '' : 'erro'}" style="${U.cabe ? 'background:var(--ok-bg);color:var(--ok-ink)' : ''}">${U.cabe ? '✔' : '⛔'} Folha <b>${U.fmt}</b> (${PAPEL[U.fmt][0]} × ${PAPEL[U.fmt][1]} mm), desenhos na escala <b>${U.esc}</b>; cobertura 1:100 e situação 1:200.${U.aviso ? ' ' + h(U.aviso) : ''}</div>` : '';
  const cl = corteLinhas(R).lista.map(c => `<b>${c.id}</b> (${c.tipos.length ? c.tipos.map(t => (RES.TIPOS[t] || {}).n || t).join(', ') : 'sem janela'})`).join(' · ');
  return card('12. Pranchas para a prefeitura', grade(
    fld('legal.modoPranchas', 'Como montar', { op: { unica: 'Prancha única de legalização (tudo numa folha)', separadas: '4 pranchas separadas' }, lg: 1 }) +
    (L.modoPranchas === 'separadas' ? fld('legal.prancha', 'Formato das 4 pranchas', { op: ['A0', 'A1', 'A2', 'A3'] }) :
      fld('legal.formatoUnica', 'Formato da folha', { op: { auto: 'Automático (A1 ou A0, a menor que couber em 1:50)', A1: 'A1 (841 × 594 mm)', A0: 'A0 (1189 × 841 mm)' } }))
  ) + `<p class="aj">Cortes passando por: ${cl}. As linhas de corte aparecem na planta baixa com as letras e setas; nos cortes ficam cotados o peitoril, a altura de cada janela e a verga até o teto.</p>` + info +
    `<div class="dbar"><button class="bt pri" data-exp="dwg">📐 Baixar DWG</button><button class="bt" data-exp="dxf">📐 Baixar DXF</button><button class="bt" data-exp="pdf">🖨 Imprimir / PDF</button><button class="bt" data-exp="svg">⬇ SVG</button></div>` +
    PR.map((p, i) => `<h3 style="margin-top:14px">${PR.length > 1 ? 'Prancha ' + String(i + 1).padStart(2, '0') + '/' + String(PR.length).padStart(2, '0') + ' — ' : ''}${h(p.n)}</h3><div class="desenho">${svgDe(p.C, { pad: 0.3 })}</div>`).join(''),
    'Para a prefeitura: planta baixa, cortes AA e BB (pelas janelas de banheiro e cozinha), fachada, cobertura, situação, quadros de áreas e esquadrias, esgoto, notas e carimbo. Preencha a aba Legalização para completar o carimbo.');
}
/* ── 13. MEMORIAL ── */
function vMemo() {
  const err = R.avisos.filter(a => a.n === 'erro');
  return card('Verificação do projeto', avisosHTML(R.avisos.concat((R.esg.avisos || []).map(a => typeof a === 'string' ? { n: 'alerta', t: a } : a))) +
    (err.length ? '<p class="aj" style="margin-top:8px">Corrija os erros antes de levar à prefeitura.</p>' : '')) +
    card('Memorial descritivo', `<div class="dbar"><button class="bt pri" data-exp="doc">📄 Baixar memorial (Word)</button><button class="bt" data-exp="xlsx">📊 Quantitativos (Excel)</button></div><div class="memo">${memorialHTML()}</div>`);
}

/* ═════════ MEMORIAL (usado na tela, no Word e no PDF) ═════════ */
function memorialHTML() {
  const T = P.terreno, E = P.edif, S = P.estr, L = RES.legal(P), A = R.areas, Q = RES.quadroAreas(P, R), ES = R.esg;
  const tipoN = { casa: 'casa térrea', sobrado: 'sobrado (2 pavimentos)', edificio: 'edifício residencial de ' + E.pav + ' pavimentos' }[E.tipo];
  const cob = RES.COBERTURAS[E.cob] || {};
  const amb = R.lista.map(l => `<tr><td>${h(l.nome)}</td><td>${l.d.rooms.filter(r => r.t !== 'poco').map(r => h(r.nome) + ' (' + n2(r.w * r.h) + ' m²)').join(', ')}</td></tr>`).join('');
  const esq = RES.esquadrias(P, R).map(e => `<tr><td>${e.cod}</td><td>${h(e.tipo)}</td><td class="n">${n2(e.w)} × ${n2(e.h)}</td><td class="n">${e.peit ? n2(e.peit) : '—'}</td><td class="n">${e.qt}</td><td>${h(e.mat)}</td></tr>`).join('');
  const ac = RES.acabamentos(P, R);
  const tiposAc = {}; ac.linhas.forEach(l => { tiposAc[l.t] = l.ac; });
  const acL = Object.keys(tiposAc).map(t => { const a = tiposAc[t]; return `<tr><td>${h((RES.TIPOS[t] || {}).n || t)}</td><td>${h((RES.PISOS[a.piso] || {}).n || '')}</td><td>${h((RES.PAREDES[a.parede] || {}).n || '')}${a.azH ? ' + ' + h((RES.AZULEJOS[a.azul] || {}).n) + ' até ' + n2(a.azH) + ' m' : ''}</td><td>${h((RES.TETOS[a.teto] || {}).n || '')}</td></tr>`; }).join('');
  const G = RES.acabGeral(P);
  let esgT;
  if (ES.destino === 'rede') esgT = `<p>${h(ES.texto)}</p>`;
  else esgT = `<p>Não havendo rede pública coletora, o esgoto será tratado no lote por <b>tanque séptico${ES.filtro ? ', filtro anaeróbio' : ''} e sumidouro</b>, conforme NBR 7229/1993 e NBR 13969/1997, com caixa de gordura (NBR 8160) para a cozinha.</p>
    <table class="t"><tbody>
    <tr><td>Contribuintes</td><td>N = ${ES.N} pessoas (${ES.dorm} dormitório(s) × ${P.esg.pq}${P.esg.extra ? ' + ' + P.esg.extra : ''})</td></tr>
    <tr><td>Contribuição de esgoto</td><td>C = ${ES.C} L/pessoa·dia → N·C = ${n2(ES.Cd, 0)} L/dia</td></tr>
    <tr><td>Tanque séptico</td><td>V = 1000 + N·(C·T + K·Lf) = 1000 + ${ES.N}·(${ES.C}·${n2(ES.fossa.T)} + ${ES.fossa.K}·${ES.Lf}) = <b>${n2(ES.fossa.V, 0)} L</b> → ${h(ES.fossa.dim)}</td></tr>
    ${ES.filtro ? `<tr><td>Filtro anaeróbio</td><td>Vu = 1,6·N·C·T → <b>${n2(ES.filtro.V, 0)} L</b> (mínimo 1.000 L) → ${h(ES.filtro.dim)}</td></tr>` : ''}
    <tr><td>Sumidouro</td><td>Ci = ${n2(ES.sum.Ci, 0)} L/m²·dia; A = N·C/Ci = <b>${n2(ES.sum.A)} m²</b> → ${h(ES.sum.dim)}; distância mínima entre sumidouros ${n2(ES.sum.dist)} m; fundo a no mínimo 1,50 m acima do lençol freático.</td></tr>
    <tr><td>Caixa de gordura</td><td>${h(ES.cg.tipo)}</td></tr>
    </tbody></table>`;
  return `
  <h2>1. Identificação</h2>
  <p><b>Obra:</b> ${h(P.nome)} — ${h(tipoN)}, uso ${h(String(Q.uso || '').toLowerCase())}.</p>
  <p><b>Endereço:</b> ${h([T.endereco || T.rua, T.bairro, (T.cidade || '') + (T.uf ? '/' + T.uf : '')].filter(Boolean).join(', '))}${T.quadra || T.lote ? ` — Quadra ${h(T.quadra || '—')}, Lote ${h(T.lote || '—')}` : ''}${L.inscricao ? ` — Inscrição ${h(L.inscricao)}` : ''}${L.matricula ? ` — Matrícula ${h(L.matricula)}${L.cartorio ? ' (' + h(L.cartorio) + ')' : ''}` : ''}.</p>
  <p><b>Proprietário(a):</b> ${h(L.proprietario || '—')}${L.docProp ? ', ' + h(L.docProp) : ''}. <b>Responsável técnico:</b> ${h(L.resp || '—')}${L.registro ? ', ' + h(L.conselho) + ' ' + h(L.registro) : ''}${L.art ? ', ART/RRT ' + h(L.art) : ''}.</p>
  <p><b>Processo:</b> ${h(RES.PROCESSOS[L.proc] || '')}.</p>
  <h2>2. Terreno e implantação</h2>
  <p>Terreno de ${n2(T.testada)} m de testada por ${n2(T.prof)} m de profundidade (${n2(A.At)} m²)${T.esquina ? ', de esquina' + (T.ruaLat ? ' com a ' + h(T.ruaLat) : '') : ''}. Recuo frontal ${n2(T.recF)} m, afastamentos laterais ${n2(T.recL)} m e ${n2(T.recLD)} m, fundos ${n2(T.recFu)} m.</p>
  <table class="t"><thead><tr><th>Índice</th><th>Projeto</th><th>Permitido</th><th></th></tr></thead><tbody>${Q.ind.map(i => `<tr><td>${h(i.n)}</td><td>${h(i.fmt(i.v))}</td><td>${i.tipo === 'max' ? 'máx. ' : 'mín. '}${h(i.fmt(i.max))}</td><td>${i.ok ? 'atende' : 'NÃO atende'}</td></tr>`).join('')}</tbody></table>
  <h2>3. Áreas</h2>
  <table class="t"><tbody>${Q.linhas.map(l => `<tr><td>${h(l[0])}</td><td class="n">${n2(l[1])} m²</td></tr>`).join('')}<tr><td>Recuos / afastamentos adotados</td><td class="n">${Q.recuos.map(r => h(r.n) + ': ' + n2(r.v) + ' m').join(' · ')}</td></tr></tbody></table>
  <h2>4. Programa (ambientes)</h2>
  <table class="t"><tbody>${amb}</tbody></table>
  <p>Pés-direitos: ${R.niv.L.map(l => h(l.nome) + ' ' + n2(l.pd) + ' m').join('; ')}. Altura total até o topo da última laje: ${n2(R.niv.topo)} m.</p>
  <h2>5. Sistema construtivo</h2>
  <p><b>Fundação:</b> ${h(RES.FUNDACOES[S.fund] || '')}. A fundação definitiva será confirmada pela sondagem do solo e pelo projeto estrutural (NBR 6122).</p>
  <p><b>Estrutura:</b> ${h((RES.SISTEMAS[S.sis] || {}).n || '')}, conforme NBR 6118 e projeto estrutural próprio. <b>Vedações:</b> ${h(RES.VEDACOES[S.ved] || '')}, paredes externas de ${n2(S.eExt * 100, 0)} cm e internas de ${n2(S.eInt * 100, 0)} cm (acabadas).</p>
  <p><b>Cobertura:</b> ${h(cob.n || '')}${cob.inc ? ', inclinação de ' + n2(cob.inc * 100, 0) + ' %, beiral de ' + n2(E.beiral) + ' m' : ', com platibanda de ' + n2(E.platibanda) + ' m'}${E.caixa ? '; caixa d’água sobre a laje' : ''}. Águas pluviais por calhas e condutores ligados à drenagem da via (sem lançamento na rede de esgoto).</p>
  ${E.tipo !== 'casa' ? `<p><b>Escada:</b> espelho e piso conforme a fórmula de Blondel (2e + p entre 0,63 e 0,65 m), corrimão dos dois lados (NBR 9077 / NBR 9050).</p>` : ''}
  <h2>6. Esquadrias</h2>
  <table class="t"><thead><tr><th>Cód.</th><th>Tipo</th><th>L × A (m)</th><th>Peitoril</th><th>Qt.</th><th>Material</th></tr></thead><tbody>${esq}</tbody></table>
  <p>Iluminação e ventilação: vãos de no mínimo 1/6 da área do piso nos cômodos de permanência prolongada e 1/8 nos demais (confira o Código de Obras do município).</p>
  <h2>7. Revestimentos e pintura</h2>
  <table class="t"><thead><tr><th>Ambiente</th><th>Piso</th><th>Paredes</th><th>Teto</th></tr></thead><tbody>${acL}</tbody></table>
  <p>Fachada: ${h((RES.FACHADAS[G.fachada] || {}).n || '')}${G.reboco ? ', sobre chapisco e reboco' : ''}. Pintura em ${G.demaos} demãos.</p>
  <h2>8. Instalações hidrossanitárias</h2>
  <p>Água fria pela concessionária, com reservatório superior${E.caixa ? '' : ' (a definir)'} (NBR 5626). Esgoto conforme NBR 8160, ramal de saída em PVC DN ${ES.ramal.dn} com declividade mínima de ${n2(ES.ramal.i * 100, 0)} %.</p>
  ${esgT}
  <h2>9. Instalações elétricas</h2>
  <p>Conforme NBR 5410 e normas da concessionária, com quadro de distribuição, disjuntores e dispositivo DR nas áreas molhadas.</p>
  <h2>10. Observações</h2>
  <p>Os desenhos e cálculos deste memorial foram gerados pelo programa Projeto Residencial do Total Civil a partir dos dados informados e devem ser conferidos e assinados pelo responsável técnico. Os parâmetros urbanísticos (recuos, TO, CA, permeabilidade, vagas e dimensões mínimas) devem ser confirmados na legislação do município.</p>`;
}

/* ═════════ MODAIS ═════════ */
function modal(html) { $('#mbox').innerHTML = html; $('#modal').hidden = false; }
function fechaModal() { $('#modal').hidden = true; }
function modalNovo(primeira) {
  modal(`<h2>${primeira ? 'Bem-vindo! Comece por um modelo' : 'Novo projeto'} <button class="bt peq" data-act="fecha">✕</button></h2>
    <p class="dica">Escolha o que mais parece com a sua obra. Depois você muda tudo: terreno, quantos quartos, medidas, pés-direitos e acabamentos.</p>
    <div class="mods">${RES.MODELOS.map((M, i) => `<button class="mod" data-modelo="${i}"><span class="ic">${M.ic}</span><b>${h(M.n)}</b><small>${h(M.d)}</small></button>`).join('')}
      <button class="mod" data-exp="importar"><span class="ic">📥</span><b>Importar DWG / DXF</b><small>Planta ou lote já desenhados no AutoCAD</small></button></div>`);
}
function novoDeModelo(i) {
  const M = RES.MODELOS[i]; const p = RES.padrao(); M.f(p); p.nome = M.n; p.id = 'p' + Date.now().toString(36);
  fechaModal(); ABA = 0; abrirProjeto(p); toast('✨ Projeto criado: ' + h(M.n));
}
function modalProjetos() {
  const L = Object.values(DB.proj).sort((a, b) => String(b.atualizado || '').localeCompare(String(a.atualizado || '')));
  modal(`<h2>Meus projetos <button class="bt peq" data-act="fecha">✕</button></h2>
    <p class="dica">Os projetos ficam guardados neste navegador. Para levar a outro aparelho: Exportar › Arquivo do projeto (.json).</p>
    <div class="tw"><table class="t"><thead><tr><th>Projeto</th><th>Alterado</th><th></th></tr></thead><tbody>${L.map(p => `<tr${p.id === P.id ? ' style="background:var(--accent-soft)"' : ''}><td><b>${h(p.nome)}</b><br><small>${h((p.terreno || {}).endereco || '')}</small></td><td><small>${p.atualizado ? new Date(p.atualizado).toLocaleString('pt-BR') : ''}</small></td>
      <td style="white-space:nowrap"><button class="bt peq pri" data-abrirp="${p.id}">Abrir</button> <button class="bt peq" data-dupp="${p.id}" title="Duplicar">⧉</button> <button class="bt peq perigo" data-delp="${p.id}" title="Excluir">🗑</button></td></tr>`).join('')}</tbody></table></div>
    <div class="nav"><button class="bt" data-act="abrirArq">📂 Abrir arquivo .json</button><button class="bt pri" data-act="novo">✨ Novo projeto</button></div>`);
}

/* ═════════ EVENTOS ═════════ */
function ligarEventos() {
  document.addEventListener('click', ev => {
    const b = ev.target.closest('button,[data-ir],[data-aba]'); if (!b) {
      if (!ev.target.closest('#menu-exp') && !ev.target.closest('#b-exp')) $('#menu-exp').hidden = true;
      if (ev.target === $('#modal')) fechaModal();
      return;
    }
    const d = b.dataset;
    if (b.id !== 'b-exp' && !b.closest('#menu-exp')) $('#menu-exp').hidden = true;
    if (d.aba != null) { ABA = +d.aba; render(); window.scrollTo(0, 0); return; }
    if (d.ir != null) { ABA = +d.ir; render(); window.scrollTo(0, 0); return; }
    if (d.modelo != null) return novoDeModelo(+d.modelo);
    if (d.tipo) return editar(() => {
      P.edif.tipo = d.tipo; P.plantas = {};
      if (d.tipo === 'sobrado' && P.edif.pd.length < 2) P.edif.pd = [P.edif.pd[0] || 2.8, 2.7];
      if (d.tipo === 'edificio') { P.esg.destino = P.esg.destino || 'rede'; if (P.estr.fund === 'baldrame') P.estr.fund = 'estaca'; }
    });
    if (d.mais) return editar(() => { P.amb.push(RES.novoAmb(d.mais, P.amb)); RES.renomear(P.amb); });
    if (d.menos) return editar(() => { for (let i = P.amb.length - 1; i >= 0; i--) if (P.amb[i].t === d.menos) { P.amb.splice(i, 1); break; } RES.renomear(P.amb); });
    if (d.del) return editar(() => { P.amb = P.amb.filter(a => a.id !== d.del); RES.renomear(P.amb); });
    if (d.pav) { selPav = d.pav; selRoom = null; return render(); }
    if (d.vis) return editar(() => { P.vis = P.vis || {}; P.vis[d.vis] = P.vis[d.vis] === false; });
    if (d.mv) { const [dx, dy] = d.mv.split(',').map(Number); return moverRoom(selRoom, dx, dy); }
    if (d.exp) { $('#menu-exp').hidden = true; if (d.exp === 'importar') fechaModal(); return window.exportar ? window.exportar(d.exp) : toast('Exportação indisponível.'); }
    if (d.abrirp) { fechaModal(); ABA = 0; return abrirProjeto(JSON.parse(JSON.stringify(DB.proj[d.abrirp]))); }
    if (d.dupp) { const c = JSON.parse(JSON.stringify(DB.proj[d.dupp])); c.id = 'p' + Date.now().toString(36); c.nome += ' (cópia)'; DB.proj[c.id] = c; gravarDB(); return modalProjetos(); }
    if (d.delp) {
      if (d.delp === P.id) return toast('Este é o projeto aberto: abra outro antes de excluir.');
      if (!confirm('Excluir o projeto “' + DB.proj[d.delp].nome + '”? Não dá para desfazer.')) return;
      delete DB.proj[d.delp]; gravarDB(); return modalProjetos();
    }
    switch (d.act || b.id) {
      case 'fecha': return fechaModal();
      case 'novo': case 'b-novo': return modalNovo();
      case 'b-proj': salvar(); return modalProjetos();
      case 'b-salvar': return salvar(true);
      case 'b-undo': return desfazer();
      case 'b-tema': { const r = document.documentElement; const t = r.dataset.theme === 'dark' ? 'light' : 'dark'; r.dataset.theme = t; try { localStorage.setItem(LSC, JSON.stringify({ tema: t })); } catch (e) { } return; }
      case 'b-exp': { const m = $('#menu-exp'); m.hidden = !m.hidden; return; }
      case 'abrirArq': fechaModal(); return $('#f-abrir').click();
      case 'autoTroca': return editar(() => { P.edif.autoCorrige = P.edif.autoCorrige === false; });
      case 'plantaAuto': if (!confirm('Voltar a planta ao automático? Os ajustes feitos à mão serão perdidos.')) return; return editar(() => { P.plantas = {}; selRoom = null; });
      case 'svgPlanta': return baixar(nomeArq('_planta_' + selPav + '.svg'), svgDe(plantaCena(P, R, selPav)), 'image/svg+xml');
    }
  });
  document.addEventListener('change', ev => {
    const el = ev.target, d = el.dataset;
    if (d.k) { const v = lerCampo(el); return editar(() => setK(P, d.k, v)); }
    if (d.a) { const [id, c] = d.a.split(':'); const a = P.amb.find(x => x.id === id); if (!a) return; const v = c === 'w' || c === 'd' ? Math.max(0.6, +String(el.value).replace(',', '.') || 0) : el.value; return editar(() => { a[c] = v; if (c === 'nome') a.nomeMan = 1; }); }
    if (d.ac) { const [t, c] = d.ac.split(':'); const v = el.type === 'number' ? +el.value || 0 : el.value; return editar(() => { P.acab = P.acab || {}; P.acab.tipo = P.acab.tipo || {}; (P.acab.tipo[t] = P.acab.tipo[t] || {})[c] = v; }); }
    if (d.rm && selRoom) { const v = +String(el.value).replace(',', '.'); if (isNaN(v)) return; return editar(() => { const r = salaManual().find(x => x.id === selRoom); if (r) r[d.rm] = d.rm === 'w' || d.rm === 'h' ? Math.max(0.6, v) : v; }); }
  });
  $('#pj-nome').addEventListener('change', ev => editar(() => { P.nome = ev.target.value.trim() || 'Projeto'; }, true));
  $('#f-abrir').addEventListener('change', async ev => {
    const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    try {
      const p = JSON.parse(await f.text());
      if (!p || !p.terreno || !p.edif) throw new Error('não é um projeto do Projeto Residencial');
      p.id = 'p' + Date.now().toString(36); ABA = 0; abrirProjeto(p); toast('📂 Projeto aberto: ' + h(p.nome));
    } catch (e) { toast('⚠ Arquivo inválido: ' + h(e.message), 5000); }
  });
  document.addEventListener('keydown', ev => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') { ev.preventDefault(); salvar(true); }
    else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { ev.preventDefault(); desfazer(); }
    else if (ev.key === 'Escape') { fechaModal(); $('#menu-exp').hidden = true; }
    else if (ABAS[ABA].k === 'planta' && selRoom && /^Arrow/.test(ev.key) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      ev.preventDefault(); const st = ev.shiftKey ? 0.01 : 0.1;
      moverRoom(selRoom, ev.key === 'ArrowLeft' ? -st : ev.key === 'ArrowRight' ? st : 0, ev.key === 'ArrowUp' ? st : ev.key === 'ArrowDown' ? -st : 0);
    }
  });
  window.addEventListener('beforeunload', () => salvar());
}

/* ═════════ INÍCIO ═════════ */
function iniciar() {
  try { const c = JSON.parse(localStorage.getItem(LSC) || '{}'); if (c.tema) document.documentElement.dataset.theme = c.tema; } catch (e) { }
  lerDB(); ligarEventos();
  const cur = DB.cur && DB.proj[DB.cur];
  if (cur) { abrirProjeto(JSON.parse(JSON.stringify(cur))); }
  else { const p = RES.padrao(); RES.MODELOS[0].f(p); p.nome = RES.MODELOS[0].n; abrirProjeto(p); modalNovo(true); }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
