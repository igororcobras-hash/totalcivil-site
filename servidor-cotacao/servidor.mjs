/* Conferidor de preços do Orçamento (Total Civil): abre cada link no obscura e lê o preço publicado na página.
   PRIVADO: só atende login do Total Civil com o Orçamento liberado no painel Usuários (ou administrador).
   O obscura NÃO fica exposto: é chamado aqui dentro, uma página por vez, sem modo disfarçado e respeitando robots.txt. */
import http from 'node:http';
import { execFile } from 'node:child_process';
import dns from 'node:dns/promises';
import net from 'node:net';
import { pathToFileURL } from 'node:url';

const PROJETO = 'calculadora-dnit';
const ADMINS = ['igororcobras@gmail.com', 'wfajardoeng@gmail.com'];
const ORIGENS = ['https://totalcivil.com.br', 'https://www.totalcivil.com.br'];
const MAX_LINKS = 10, LIMITE_DIA = 300, LIMITE_ADMIN = 3000, PARALELO = 3, FILA_MAX = 60;

/* roda DENTRO da página: preço em dados estruturados (JSON-LD, meta, itemprop); não adivinha preço no texto */
export const LER_PRECO = `(() => {
  const n = v => { let s = String(v == null ? '' : v).replace(/[^0-9.,]/g, ''); if (s.includes(',')) s = s.replace(/\\./g, '').replace(',', '.'); const x = parseFloat(s); return x > 0 ? x : 0; };
  let p = 0, nome = '';
  const anda = o => { if (!o || p) return; if (Array.isArray(o)) return o.forEach(anda); if (typeof o !== 'object') return;
    if (/Product/.test(String(o['@type']))) { const f = [].concat(o.offers || [])[0] || {}; const v = n(f.price != null ? f.price : f.lowPrice); if (v && (!f.priceCurrency || f.priceCurrency === 'BRL')) { p = v; nome = o.name || ''; return; } }
    if (o['@graph']) anda(o['@graph']); };
  document.querySelectorAll('script[type="application/ld+json"]').forEach(s => { try { anda(JSON.parse(s.textContent)); } catch (e) {} });
  if (!p) { const m = document.querySelector('meta[property="product:price:amount"],meta[property="og:price:amount"],meta[itemprop="price"]'); if (m) p = n(m.getAttribute('content')); }
  if (!p) { const i = document.querySelector('[itemprop="price"]'); if (i) p = n(i.getAttribute('content') || i.textContent); }
  return { preco: p, produto: String(nome || document.title || '').slice(0, 140) };
})()`;

export function ipPublico(ip) {
  if (net.isIPv4(ip)) { const [a, b] = ip.split('.').map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && (b === 168 || b === 0)) || (a === 198 && (b === 18 || b === 19))); }
  return /^[23]/.test(ip) && !/^2002:|^2001:0{0,4}:|^2001:db8/i.test(ip);   // só IPv6 global
}
export async function linkSeguro(u, resolver = h => dns.lookup(h, { all: true })) {
  let x; try { x = new URL(String(u)); } catch { return ''; }
  if (x.protocol !== 'https:' || x.port || x.username || x.password || x.href.length > 1500) return '';
  const h = x.hostname; if (net.isIP(h) || h.startsWith('[') || !h.includes('.') || /\.(local|internal|localhost)$/i.test(h)) return '';
  try { const ips = await resolver(h); return ips.length && ips.every(i => ipPublico(i.address)) ? x.href : ''; } catch { return ''; }
}
function obscura(url) {
  return new Promise(ok => execFile(process.env.OBSCURA || 'obscura', ['fetch', url, '--obey-robots', '--quiet', '--timeout', '20', '--eval', LER_PRECO],
    { timeout: 30000, killSignal: 'SIGKILL', maxBuffer: 1 << 20, env: { PATH: process.env.PATH, HOME: '/tmp' } },
    (e, out) => { if (e) return ok({ preco: 0, motivo: 'página não abriu' });
      try { const j = JSON.parse(String(out).trim()), r = typeof j === 'string' ? JSON.parse(j) : j, p = Number(r.preco) || 0; ok(p > 0 ? { preco: p, produto: String(r.produto || '') } : { preco: 0, motivo: 'preço não publicado na página' }); }
      catch { ok({ preco: 0, motivo: 'resposta ilegível' }); } }));
}
function carga(tok) { try { return JSON.parse(Buffer.from(tok.split('.')[1], 'base64url').toString()); } catch { return null; } }

export function criar({ abrir = obscura, buscar = fetch, resolver, agora = Date.now } = {}) {
  const uso = new Map(); let ativos = 0; const fila = [];
  const vez = async f => { if (ativos >= PARALELO) await new Promise(r => fila.push(r)); ativos++; try { return await f(); } finally { ativos--; const p = fila.shift(); if (p) p(); } };
  async function quem(tok) {
    const pl = tok && carga(tok);
    if (!pl || !/^[\w-]{1,128}$/.test(pl.user_id || '') || pl.aud !== PROJETO || (pl.exp || 0) * 1000 < agora()) return { st: 401, erro: 'Entre com o seu login (ou atualize a página).' };
    /* o Firestore confere a assinatura do login: falso = 401 */
    const r = await buscar(`https://firestore.googleapis.com/v1/projects/${PROJETO}/databases/(default)/documents/usuarios/${pl.user_id}`, { headers: { Authorization: 'Bearer ' + tok }, signal: AbortSignal.timeout(10000) });
    if (r.status === 401 || r.status === 403) return { st: 401, erro: 'Login não confirmado. Atualize a página.' };
    if (!r.ok && r.status !== 404) return { st: 503, erro: 'Não consegui confirmar o login agora. Tente de novo.' };
    const f = r.ok ? ((await r.json()).fields || {}) : {}, b = k => !!(f[k] && f[k].booleanValue === true);
    const adm = ADMINS.includes(String(pl.email || '').toLowerCase()) && pl.email_verified !== false || b('admin');
    const v = f.validade && (f.validade.timestampValue || f.validade.stringValue);
    if (!adm && !(b('orcamentoAtivo') && !b('recusado') && !(v && new Date(v).getTime() < agora()))) return { st: 403, erro: 'Orçamento não liberado para o seu login.' };
    return { id: pl.user_id, adm };
  }
  return http.createServer(async (req, res) => {
    const o = req.headers.origin || '', fim = (st, obj) => { if (res.headersSent) return; res.writeHead(st, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin',
      ...(ORIGENS.includes(o) ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' } : {}) }); res.end(obj ? JSON.stringify(obj) : ''); };
    try {
      if (req.method === 'OPTIONS') return fim(204);
      if (req.method !== 'POST') return fim(405, { erro: 'use POST' });
      const q = await quem((req.headers.authorization || '').replace(/^Bearer\s+/i, '')); if (q.erro) return fim(q.st, { erro: q.erro });
      let txt = '', tam = 0; for await (const c of req) { tam += c.length; if (tam > 5e6) return req.destroy(); if (tam <= 20000) txt += c; }
      if (tam > 20000) return fim(413, { erro: 'pedido grande demais' });
      let links; try { links = JSON.parse(txt).links; } catch { return fim(400, { erro: 'pedido inválido' }); }
      if (!Array.isArray(links) || !links.length || links.length > MAX_LINKS) return fim(400, { erro: `mande de 1 a ${MAX_LINKS} links` });
      const dia = new Date(agora()).toISOString().slice(0, 10); for (const k of uso.keys()) if (!k.startsWith(dia)) uso.delete(k);
      const k = dia + q.id, n = (uso.get(k) || 0) + links.length;
      if (n > (q.adm ? LIMITE_ADMIN : LIMITE_DIA)) return fim(429, { erro: 'Limite de conferências de hoje atingido.' });
      if (fila.length > FILA_MAX) return fim(503, { erro: 'Muitas cotações ao mesmo tempo. Tente em instantes.' });
      uso.set(k, n);
      fim(200, { resultados: await Promise.all(links.map(u => vez(async () => { const s = await linkSeguro(u, resolver); return s ? abrir(s) : { preco: 0, motivo: 'link não permitido' }; }))) });
    } catch (e) { console.error(e); fim(500, { erro: 'erro interno' }); }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) criar().listen(process.env.PORT || 8080, () => console.log('conferidor de preços no ar'));
