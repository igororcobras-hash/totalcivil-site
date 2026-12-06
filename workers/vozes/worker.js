/* Vozes do Leitor em Voz Alta (Total Civil) — Cloudflare Worker (plano gratuito) + Azure AI Speech (oficial).
   As vozes Francisca, Antonio e Thalita (as mesmas dos vídeos) em QUALQUER navegador e no celular.
   O navegador manda o texto com o token do login do Firebase; o Worker confere no Firestore, com o próprio
   token da pessoa, que o cadastro existe e não está recusado, e pede o áudio MP3 ao Azure.
   A chave do Azure fica só no Cloudflare (segredos AZURE_SPEECH_KEY e AZURE_SPEECH_REGION), nunca no site.
   Plano gratuito do Azure (F0): 500 mil caracteres por mês; ao acabar, o Azure recusa (não cobra) e o
   leitor volta às vozes do aparelho. */
const PROJETO = 'calculadora-dnit';
const ORIGENS = ['https://totalcivil.com.br', 'https://www.totalcivil.com.br', 'http://localhost:8000', 'http://127.0.0.1:8000'];
const VOZES = {
  Francisca: 'pt-BR-FranciscaNeural',
  Antonio: 'pt-BR-AntonioNeural',
  Thalita: 'pt-BR-ThalitaMultilingualNeural'
};
const MAX = 1200;   // caracteres por pedido (o leitor manda de 3 a 6 frases)

function cab(req, tipo) {
  const o = req.headers.get('Origin') || '', h = { 'Content-Type': tipo || 'application/json; charset=utf-8', Vary: 'Origin',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
  if (ORIGENS.includes(o)) h['Access-Control-Allow-Origin'] = o;
  return h;
}
const resp = (req, st, obj) => new Response(JSON.stringify(obj), { status: st, headers: cab(req) });
function payload(tok) {
  try { const p = tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(decodeURIComponent(escape(atob(p + '==='.slice((p.length + 3) % 4))))); } catch (e) { return null; }
}
const xml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]))
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ');

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cab(req) });
    if (req.method !== 'POST') return resp(req, 405, { erro: 'use POST' });
    let b; try { b = await req.json(); } catch (e) { return resp(req, 400, { erro: 'pedido inválido' }); }
    if (b.ping) return resp(req, 200, { ok: true, ativo: !!(env.AZURE_SPEECH_KEY && env.AZURE_SPEECH_REGION), vozes: Object.keys(VOZES) });

    const tok = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const pl = tok && payload(tok);
    if (!pl || !pl.user_id || pl.aud !== PROJETO || (pl.exp || 0) * 1000 < Date.now()) return resp(req, 401, { erro: 'Entre com o seu login (ou atualize a página).' });
    const voz = VOZES[b.voz]; if (!voz) return resp(req, 400, { erro: 'Voz desconhecida.' });
    const texto = String(b.texto || '').replace(/\s+/g, ' ').trim().slice(0, MAX);
    if (!texto) return resp(req, 400, { erro: 'Texto vazio.' });

    /* o Firestore confere a assinatura do token: token falso = 401. Grátis para quem tem cadastro não recusado. */
    const r0 = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJETO}/databases/(default)/documents/usuarios/${pl.user_id}`, { headers: { Authorization: 'Bearer ' + tok } });
    if (r0.status === 401 || r0.status === 403) return resp(req, 401, { erro: 'Login não confirmado. Atualize a página.' });
    const f = r0.ok ? ((await r0.json()).fields || {}) : null;
    if (!f) return resp(req, 403, { erro: 'Termine o seu cadastro na página principal do Total Civil.' });
    if (f.recusado && f.recusado.booleanValue === true) return resp(req, 403, { erro: 'Acesso recusado pelo administrador.' });

    const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="pt-BR"><voice name="${voz}">${xml(texto)}</voice></speak>`;
    const r = await fetch(`https://${env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: { 'Ocp-Apim-Subscription-Key': env.AZURE_SPEECH_KEY, 'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'totalcivil-leitor' },
      body: ssml
    });
    if (!r.ok) {
      const st = r.status;
      const msg = st === 429 ? 'Muitos pedidos ao mesmo tempo. Tentando de novo…' :
        (st === 401 || st === 403) ? 'Cota gratuita das vozes do mês acabou ou a chave do Azure está errada.' : 'Serviço de vozes indisponível (' + st + ').';
      return resp(req, st === 429 ? 429 : 503, { erro: msg, azure: st });
    }
    return new Response(r.body, { status: 200, headers: Object.assign(cab(req, 'audio/mpeg'), { 'Cache-Control': 'private, max-age=86400' }) });
  }
};
