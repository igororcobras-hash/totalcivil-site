/* ============================================================
   EMBARALHAR O CÓDIGO DOS PROGRAMAS NA PUBLICAÇÃO — Total Civil (PATCH PROT-01)
   Usado pelo montar-site.js antes de enviar cada programa ao Firestore.

   - Só o que vai para o servidor muda; os arquivos do repositório continuam legíveis.
   - Cada <script> sem src (clássico ou módulo) passa pelo terser: tira comentários,
     espaços e troca os nomes das variáveis INTERNAS das funções por letras.
     Os nomes de primeiro nível (funções e variáveis globais) NÃO mudam, porque os
     botões (onclick="...") e os PATCHs dos programas chamam as funções pelo nome.
   - Script de dados (JSON, application/ld+json, text/template...) e script muito
     grande (> 2 MB, em geral tabelas de preços) ficam como estão.
   - Se o terser não conseguir ler um script, ele fica como estava (nunca quebra).
   ============================================================ */
'use strict';
let terser = null;
try { terser = require('terser'); } catch (e) { terser = null; }

const MAX = 2 * 1024 * 1024;
const TIPOS_JS = /^(|text\/javascript|application\/javascript|module)$/i;

async function embaralharHTML(html, nome) {
  if (!terser) { console.log(`${nome}: terser não instalado, código enviado sem embaralhar.`); return { html, n: 0, falhas: 0 }; }
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  const partes = []; let ult = 0, m, n = 0, falhas = 0;
  while ((m = re.exec(html))) {
    const attrs = m[1], corpo = m[2];
    partes.push(html.slice(ult, m.index)); ult = re.lastIndex;
    const tipo = (/\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs) || [, ''])[1];
    if (/\bsrc\s*=/i.test(attrs) || !TIPOS_JS.test(tipo) || !corpo.trim() || corpo.length > MAX) { partes.push(m[0]); continue; }
    try {
      const r = await terser.minify(corpo, {
        module: /^module$/i.test(tipo),
        compress: false,
        mangle: { toplevel: false, keep_fnames: true, keep_classnames: true },
        format: { comments: false, ascii_only: false, inline_script: true }
      });
      if (!r || typeof r.code !== 'string' || !r.code.trim()) throw new Error('vazio');
      partes.push('<script' + attrs + '>' + r.code + '</script>'); n++;
    } catch (e) { partes.push(m[0]); falhas++; }
  }
  partes.push(html.slice(ult));
  return { html: partes.join(''), n, falhas };
}

module.exports = { embaralharHTML };

/* uso direto para teste: node embaralhar.js entrada.html saida.html */
if (require.main === module) {
  const fs = require('fs');
  embaralharHTML(fs.readFileSync(process.argv[2], 'utf8'), process.argv[2]).then(r => {
    fs.writeFileSync(process.argv[3], r.html);
    console.log(`${r.n} script(s) embaralhado(s), ${r.falhas} mantido(s) por erro de leitura`);
  });
}
