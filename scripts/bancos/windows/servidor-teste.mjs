// finge Caixa, Prefeitura e site: modo na URL (/ok ou /neg)
import http from 'node:http';
const zip = Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), Buffer.alloc(3000, 7)]), P = 8099, n = {};
http.createServer((q, r) => { const u = q.url; n[u] = (n[u] || 0) + 1;
  if (u === '/conta') r.setHeader('content-type', 'application/json'); if (u === '/conta') return r.end(JSON.stringify(n));
  if (u === '/indice') { r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify({ sinapi: [{ ref: '2026-10' }, { ref: '2026-09' }], sco: [{ ref: '2026-09' }] })); }
  if (u.startsWith('/neg')) { r.statusCode = 403; return r.end('negado'); }
  if (u === '/ok/SINAPI-2026-11-formato-xlsx.zip') return r.end(zip);
  if (u === '/ok/sco') { const b = 'http://127.0.0.1:' + P + '/wp-content/uploads/sites/29/2026/'; r.setHeader('content-type', 'text/html'); return r.end(['11/X-COMPOSICOES-O-EXCEL', '11/X-COMPOSICOES-D-EXCEL', '10/V-COMPOSICOES-O-EXCEL', '10/V-COMPOSICOES-D-EXCEL', '12/F-COMPOSICOES-O-EXCEL'].map(x => '<a href="' + b + x + '.zip">x</a>').join('')); }
  if (u.includes('/uploads/')) return r.end(zip);
  r.statusCode = 404; r.end(); }).listen(P);
