/* Monta a base de conhecimento do especialista de cada programa (busca local, sem IA).
   node scripts/assistente/montar-base.js
   Lê engenharia/base/<programa>/*.md (cada seção "## Título" vira um trecho; a linha
   "Palavras: ..." ajuda a busca) e grava /assistente-base/<programa>.js com
   window.TC_BASE[<programa>] = {gerado, trechos:[{id, grupo, titulo, texto, palavras}]}.
   Roda sozinho no scripts/publicar/montar-site.js a cada publicação. */
'use strict';
const fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '..', '..');
const BASE = path.join(RAIZ, 'engenharia', 'base');
const SAIDA = path.join(RAIZ, 'assistente-base');

function trechosDe(arq, texto) {
  const linhas = texto.replace(/\r/g, '').split('\n');
  const h1 = (linhas.find(l => /^# /.test(l)) || '').replace(/^# /, '').trim();
  const out = []; let cur = null;
  function fecha() {
    if (!cur) return;
    const corpo = cur.linhas.filter(l => !/^Palavras:/i.test(l.trim())).join('\n').trim();
    const pal = (cur.linhas.find(l => /^Palavras:/i.test(l.trim())) || '').replace(/^\s*Palavras:\s*/i, '').trim();
    if (corpo) out.push({ id: path.basename(arq, '.md') + '#' + (out.length + 1), grupo: h1, titulo: cur.titulo, texto: corpo, palavras: pal });
    cur = null;
  }
  for (const l of linhas) {
    if (/^## /.test(l)) { fecha(); cur = { titulo: l.replace(/^## /, '').trim(), linhas: [] }; }
    else if (cur) cur.linhas.push(l);
  }
  fecha();
  return out;
}

/* AGENTES-01: além de engenharia/base/<programa>/, cada agente leva o especialista técnico (.claude/agents, só seções
   que servem ao cliente) e as soluções resolvidas; formulas.js = formulário comum a todos (engenharia/formulas). */
const ESPEC = { orcamento: ['eng-orcamento'], concreto: ['eng-calculista'], drenagem: ['eng-drenagem'], drenagem2: ['eng-drenagem'], esgoto: ['eng-sanitarista'],
  pavimento: ['eng-solos-flexivel'], intertravado: ['eng-intertravado', 'eng-solos-flexivel'], googleearth: ['eng-geo-topografia'],
  manutencao: ['eng-solos-flexivel'], ocorrencias: ['eng-solos-flexivel'], residencial: ['eng-calculista', 'eng-sanitarista'] };
const HERDA = { ocorrencias: ['manutencao'] };
const TIRA = /^(Programas e arquivos|Regras de trabalho|Conversa com os outros|Índice de formação|Pontos a investigar|Recebe e entrega|Entrega para|Como marcar|Conhecimentos aprofundados|Critérios)/;
function doEspecialista(nome) {
  const f = path.join(RAIZ, '.claude', 'agents', nome + '.md'); if (!fs.existsSync(f)) return [];
  const t = fs.readFileSync(f, 'utf8').replace(/^---[\s\S]*?---\s*/, '');
  let r = trechosDe(nome + '.md', '# Material técnico — ' + nome.replace('eng-', '') + '\n' + t).filter(x => !TIRA.test(x.titulo));
  const sol = path.join(RAIZ, 'engenharia', 'solucoes', nome + '.md');
  if (fs.existsSync(sol)) r = r.concat(trechosDe(nome + '-solucoes.md', fs.readFileSync(sol, 'utf8')));
  /* linguagem de cliente: sem recados internos */
  const limpa = x => x.replace(/ ?\(todas pagas: só o exemplar do dono\)/g, '').replace(/ \(exemplar do dono\)| — exemplar do dono/g, '').replace(/ — peça ao dono[^\n]*?(?=\n|$)/g, '')
    .replace(/decisão do dono/g, 'padrão do programa').replace(/^.*\b(peça|pergunte) ao dono.*$/gmi, '').replace(/^- Soluções reais de redimensionamento.*$/gm, '').trim();
  return r.map(x => Object.assign(x, { titulo: limpa(x.titulo), texto: limpa(x.texto) })).filter(x => x.texto);
}
function dePasta(dir) {
  let t = [];
  for (const a of fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort()) t = t.concat(trechosDe(a, fs.readFileSync(path.join(dir, a), 'utf8')));
  return t;
}
function gravar(prog, trechos, origem) {
  /* o cliente lê isto: nada de "dono" */
  const cl = x => String(x || '').replace(/informadas? pelo dono/g, 'do programa').replace(/regra da skill de conferência do dono/g, 'regra do programa').replace(/regra de conferência da skill de controle interno do dono/g, 'regra do programa').replace(/Regras internas do dono/g, 'Regras de conferência').replace(/\bdo dono\b/g, 'do programa').replace(/\bo dono\b/g, 'o responsável');
  /* PEDIDO DO DONO (22/12/2026): os agentes não falam de cidade específica. Regra local fica em engenharia/interno (não vai ao site).
     Trava: frase que citar o município sai da base e aparece no log. */
  const CID = /rio das ostras|riodasostras|3\.884\/2024|decreto RO\b|\bPGM\b|jardim campomar/i;
  const semCid = x => String(x || '').split('\n').map(l => !CID.test(l) ? l : l.split(/(?<=[.;])\s+(?=[A-ZÀ-Ú\[•-])/).filter(f => { if (CID.test(f)) { console.log('base ' + prog + ': frase com município retirada: ' + f.slice(0, 80)); return false; } return true; }).join(' ')).filter((l, i, v) => l || v[i - 1]).join('\n');
  trechos = trechos.map(t => Object.assign({}, t, { titulo: semCid(t.titulo), texto: semCid(t.texto), palavras: CID.test(t.palavras) ? String(t.palavras).split(',').filter(k => !CID.test(k)).join(',') : t.palavras })).filter(t => t.titulo && t.texto);
  trechos = trechos.map(t => Object.assign({}, t, { titulo: cl(t.titulo), texto: cl(t.texto), palavras: cl(t.palavras) }));
  const dados = { gerado: new Date().toISOString().slice(0, 10), trechos };
  const js = '/* Gerado por scripts/assistente/montar-base.js a partir de ' + origem + ' — não edite aqui. */\n' +
    'window.TC_BASE = window.TC_BASE || {};\nwindow.TC_BASE[' + JSON.stringify(prog) + '] = ' + JSON.stringify(dados).replace(/</g, '\\u003c') + ';\n';
  fs.writeFileSync(path.join(SAIDA, prog + '.js'), js);
  return { prog, trechos: trechos.length, bytes: js.length };
}

function montar() {
  if (!fs.existsSync(BASE)) return [];
  fs.mkdirSync(SAIDA, { recursive: true });
  const feitos = [];
  for (const prog of fs.readdirSync(BASE)) {
    const dir = path.join(BASE, prog);
    if (!fs.statSync(dir).isDirectory()) continue;
    let trechos = dePasta(dir);
    for (const h of HERDA[prog] || []) trechos = trechos.concat(dePasta(path.join(BASE, h)));
    for (const e of ESPEC[prog] || []) trechos = trechos.concat(doEspecialista(e));
    feitos.push(gravar(prog, trechos, 'engenharia/base/' + prog + '/'));
  }
  const form = path.join(RAIZ, 'engenharia', 'formulas');
  if (fs.existsSync(form)) feitos.push(gravar('formulas', dePasta(form), 'engenharia/formulas/'));
  return feitos;
}
module.exports = montar;
if (require.main === module) console.log(montar());
