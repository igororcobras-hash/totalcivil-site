import http from 'node:http'; import fs from 'node:fs'; import assert from 'node:assert';
const d = (id, ementa, data = '10/12/2026') => ({ id: String(id), normaNome: 'Decreto nº ' + id, ementa, dataassinatura: data });
let modo = 'ok';
const s = http.createServer((q, r) => {
  if (modo === 'erro') { r.statusCode = 500; return r.end(); }
  const u = new URL(q.url, 'http://x'); let l = [];
  if (u.searchParams.get('tipo') === 'DEC' && u.searchParams.get('ano') === '2026') { l = Array.from({ length: modo === 'vazio' ? 3 : 60 }, (_, i) => d(100 + i, 'Institui a Medalha nº ' + i));
    l.push(d(1, 'Atualiza os valores estabelecidos na Lei nº 14.133, de 1º de abril de 2021.'), d(2, 'Abre aos Orçamentos da União crédito suplementar para obras públicas'), d(3, 'Altera o Decreto nº 7.983, de 2013', '01/01/2025'), d(4, 'Regulamenta a prestação de serviços de saneamento básico')); if (modo === 'nova') l.push(d(5, 'Dispõe sobre a desoneração da folha', '20/12/2026')); }
  r.end(JSON.stringify({ ListaDocumento: { documentos: { documento: l } } }));
}).listen(0, async () => {
  process.env.LEIS_API = 'http://127.0.0.1:' + s.address().port + '/l'; process.env.LEIS_ARQ = '/tmp/leis-t.json'; fs.rmSync('/tmp/leis-t.json', { force: true });
  const { executar } = await import('./vigiar.mjs'), H = new Date('2026-12-26T12:00:00Z'), J = () => JSON.parse(fs.readFileSync('/tmp/leis-t.json'));
  assert.equal(await executar(H), true); assert.deepEqual(J().normas.map(x => x.id).sort(), ['1', '4']);
  assert.equal(await executar(H), false, 'sem mudança não grava');
  modo = 'nova'; assert.equal(await executar(H), true); assert.equal(J().normas[0].id, '5');
  const a = fs.readFileSync('/tmp/leis-t.json', 'utf8');
  for (const m of ['vazio', 'erro']) { modo = m; await assert.rejects(executar(H)); assert.equal(fs.readFileSync('/tmp/leis-t.json', 'utf8'), a, 'falha não apaga'); }
  console.log('teste do robô de leis: OK'); s.close();
});
