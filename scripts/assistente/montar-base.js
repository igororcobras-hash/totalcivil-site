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

function montar() {
  if (!fs.existsSync(BASE)) return [];
  fs.mkdirSync(SAIDA, { recursive: true });
  const feitos = [];
  for (const prog of fs.readdirSync(BASE)) {
    const dir = path.join(BASE, prog);
    if (!fs.statSync(dir).isDirectory()) continue;
    const arqs = fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort();
    let trechos = [];
    for (const a of arqs) trechos = trechos.concat(trechosDe(a, fs.readFileSync(path.join(dir, a), 'utf8')));
    const dados = { gerado: new Date().toISOString().slice(0, 10), trechos };
    const js = '/* Gerado por scripts/assistente/montar-base.js a partir de engenharia/base/' + prog + '/ — não edite aqui. */\n' +
      'window.TC_BASE = window.TC_BASE || {};\nwindow.TC_BASE[' + JSON.stringify(prog) + '] = ' + JSON.stringify(dados).replace(/</g, '\\u003c') + ';\n';
    fs.writeFileSync(path.join(SAIDA, prog + '.js'), js);
    feitos.push({ prog, trechos: trechos.length, bytes: js.length });
  }
  return feitos;
}
module.exports = montar;
if (require.main === module) console.log(montar());
