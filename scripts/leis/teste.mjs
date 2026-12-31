import http from 'node:http'; import fs from 'node:fs'; import assert from 'node:assert';
const d = (id, ementa, data = '10/12/2026') => ({ id: String(id), normaNome: 'Decreto nº ' + id, ementa, dataassinatura: data });
let modo = 'ok', mgi = 'ok';
const s = http.createServer((q, r) => {
  if (modo === 'erro') { r.statusCode = 500; return r.end(); }
  const u = new URL(q.url, 'http://x'); let l = [];
  if (u.pathname === '/mgi/2025') { r.statusCode = 404; return r.end(); }
  if (u.pathname === '/mgi/2026') { if (mgi === 'erro') { r.statusCode = 403; return r.end(); }
    const p = (n, dt, e) => '<p><a class="external-link" href="https://www.in.gov.br/web/dou/-/portaria-mgi-n-' + n + '" target="_blank"><strong>PORTARIA MGI N&ordm; ' + n + ', DE ' + dt + '</strong></a></p>\n<p>&nbsp;</p><p>' + e + '</p>';
    return r.end('<h2>Gabinete</h2>' + p('10.379-753657504', '30 DE DEZEMBRO DE 2026', 'Atualiza os valores estabelecidos na Lei n&ordm; 14.133, de 1&ordm; de abril de 2021.') + p('10.268-752639295', '23 DE DEZEMBRO DE 2026', 'Autorizar a aliena&ccedil;&atilde;o de im&oacute;vel, precedida de licita&ccedil;&atilde;o, nos termos da Lei n&ordm; 14.133, de 1&ordm; de abril de 2021.')); }
  if (u.searchParams.get('tipo') === 'DEC' && u.searchParams.get('ano') === '2026') { l = Array.from({ length: modo === 'vazio' ? 3 : 60 }, (_, i) => d(100 + i, 'Institui a Medalha nº ' + i));
    l.push(d(1, 'Atualiza os valores estabelecidos na Lei nº 14.133, de 1º de abril de 2021.'), d(2, 'Abre aos Orçamentos da União crédito suplementar para obras públicas'), d(3, 'Altera o Decreto nº 7.983, de 2013', '01/01/2025'), d(4, 'Regulamenta a prestação de serviços de saneamento básico')); if (modo === 'nova') l.push(d(5, 'Dispõe sobre a desoneração da folha', '20/12/2026')); }
  r.end(JSON.stringify({ ListaDocumento: { documentos: { documento: l } } }));
}).listen(0, async () => {
  process.env.LEIS_API = 'http://127.0.0.1:' + s.address().port + '/l'; process.env.LEIS_MGI = 'http://127.0.0.1:' + s.address().port + '/mgi/{ano}'; process.env.LEIS_ARQ = '/tmp/leis-t.json'; fs.rmSync('/tmp/leis-t.json', { force: true });
  const { executar } = await import('./vigiar.mjs'), H = new Date('2026-12-26T12:00:00Z'), J = () => JSON.parse(fs.readFileSync('/tmp/leis-t.json'));
  assert.equal(await executar(H), true); assert.deepEqual(J().normas.map(x => x.id).sort(), ['1', '4', 'mgi-753657504']);
  const m0 = J().normas[0]; assert.equal(m0.data, '2026-12-30'); assert.equal(m0.nome, 'PORTARIA MGI Nº 10.379-753657504, DE 30 DE DEZEMBRO DE 2026'); assert.equal(m0.ementa, 'Atualiza os valores estabelecidos na Lei nº 14.133, de 1º de abril de 2021.');
  mgi = 'erro'; assert.equal(await executar(H), false, 'página do MGI fora do ar não apaga a portaria');
  assert.equal(await executar(H), false, 'sem mudança não grava');
  modo = 'nova'; assert.equal(await executar(H), true); assert.equal(J().normas[1].id, '5'); assert.equal(J().normas.length, 4);
  const a = fs.readFileSync('/tmp/leis-t.json', 'utf8');
  for (const m of ['vazio', 'erro']) { modo = m; await assert.rejects(executar(H)); assert.equal(fs.readFileSync('/tmp/leis-t.json', 'utf8'), a, 'falha não apaga'); }
  console.log('teste do robô de leis: OK'); s.close();
});
