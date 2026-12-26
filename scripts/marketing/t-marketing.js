/* MKT-01: node scripts/marketing/t-marketing.js — confere as contas do plano por outro caminho (BigInt) */
const fs = require('fs'), h = fs.readFileSync(__dirname + '/../../marketing/index.html', 'utf8'); const m = h.match(/<script>\n\/\* ─+ MOTOR[\s\S]*?<\/script>/)[0].replace(/<\/?script>/g, ''); const MK = new Function(m + ';return MK;')();
let n = 0, f = 0; const ok = (c, t) => { n++; if (!c) { f++; console.log('✗', t); } };
for (const obj of ['cadastro', 'orgao', 'marca']) for (let v = 50; v <= 12000; v += 37.13) {
  const e = { verba: Math.round(v * 100) / 100, meses: 3, obj, dolar: 5.5, cliente: 5, valor: 55 }, r = MK.plano(e), tot = Math.round(e.verba * 100);
  ok(r.linhas.reduce((s, x) => s + x.pago, 0) === tot, obj + ' ' + v + ' soma dos canais'); ok(r.total === tot * 3, 'total');
  r.linhas.forEach(x => { const li = x.k === 'insta' ? Number(BigInt(x.pago) * 8785n / 10000n) : x.pago; ok(li === x.liq, 'líquido ' + x.pago + ' ' + x.liq + ' ' + li); ok(x.cliques === Number(BigInt(li) / BigInt(Math.round(MK.CANAIS[x.k].cpc * 100))), 'cliques'); });
  const l = r.linhas.find(x => x.k === 'linkedin'); ok(!l || l.pago >= 165000, 'mínimo do LinkedIn');
}
ok(MK.avalia({ gasto: 100, cliques: 50, cad: 9 }, 1000).ok === 0, 'cedo'); ok(MK.avalia({ gasto: 100, cliques: 120, cad: 0 }, 1000).ok === -1, 'pausar'); ok(MK.avalia({ gasto: 100, cliques: 120, cad: 20 }, 1000).ok === 1, 'aumentar');
console.log(n + ' conferências, ' + f + ' erro(s)'); process.exit(f ? 1 : 0);
