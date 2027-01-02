/* Confere se todos os .js e os <script> das páginas têm sintaxe válida. Não executa nada.
   node scripts/publicar/conferir-sintaxe.js   (sai com erro se achar problema) */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const {execFileSync} = require('child_process');
const RAIZ = path.resolve(__dirname, '..', '..');
const PULA = new Set(['.git', 'node_modules', '_site', '_privados', 'ocr', 'vozes', 'lib']);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sint-'));
let n = 0; const erros = [];
function modulo(codigo, nome){
  const f = path.join(tmp, 'm' + n + '.mjs'); fs.writeFileSync(f, codigo);
  try{ execFileSync(process.execPath, ['--check', f], {stdio: 'pipe'}); }
  catch(e){ erros.push(nome + ': ' + String(e.stderr).split('\n').find(l => /Error/.test(l))); }
}
function classico(codigo, nome, linha){
  try{ new vm.Script(codigo, {filename: nome, lineOffset: linha}); }
  catch(e){ erros.push(nome + ': ' + e.message + ' (' + String(e.stack).split('\n')[0] + ')'); }
}
const ehModulo = c => /^\s*(import[\s{*'"]|export\s)/m.test(c);
(function andar(dir){
  for(const nome of fs.readdirSync(dir)){
    if(PULA.has(nome)) continue;
    const a = path.join(dir, nome), r = path.relative(RAIZ, a);
    if(fs.statSync(a).isDirectory()){ andar(a); continue; }
    if(/\.min\.js$/.test(nome)) continue;
    if(/\.(js|mjs|cjs)$/.test(nome)){
      const c = fs.readFileSync(a, 'utf8'); n++;
      if(nome.endsWith('.mjs') || (!nome.endsWith('.cjs') && ehModulo(c))) modulo(c, r);
      /* pedaços que só formam um programa depois de juntados (scripts/<x>/NN-nome.js) ficam de fora */
      else if(!/^\d\d-/.test(nome)) classico(c.replace(/^#!.*/, ''), r, 0);
    }else if(nome.endsWith('.html') && !r.startsWith('scripts' + path.sep)){
      const h = fs.readFileSync(a, 'utf8');
      const re = /<!--[\s\S]*?-->|<script\b([^>]*)>([\s\S]*?)<\/script>/gi; let m;
      while((m = re.exec(h))){
        if(m[1] === undefined || /\bsrc\s*=/i.test(m[1]) || !m[2].trim()) continue;
        const tipo = (m[1].match(/\btype\s*=\s*["']?([^"'\s>]+)/i) || [])[1] || '';
        const linha = h.slice(0, m.index).split('\n').length - 1; n++;
        if(tipo === 'module') modulo(m[2], r + ' (linha ' + (linha + 1) + ')');
        else if(!tipo || /javascript/i.test(tipo)) classico(m[2], r, linha);
      }
    }
  }
})(RAIZ);
fs.rmSync(tmp, {recursive: true, force: true});
if(erros.length){ console.error('ERRO DE SINTAXE:\n' + erros.join('\n')); process.exit(1); }
console.log('Sintaxe conferida: ' + n + ' scripts, sem erros.');
