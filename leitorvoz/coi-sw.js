/* Leitor em Voz Alta — PATCH LV-07: deixa a página /leitorvoz/ "isolada" (COOP same-origin + COEP credentialless)
   para as vozes Dora e Alex usarem vários núcleos do processador (WebAssembly com threads). Só age nesta pasta.
   Recursos de outros sites (pdf.js, Firebase, jsDelivr) continuam carregando: "credentialless" só tira os cookies deles. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if(r.cache === 'only-if-cached' && r.mode !== 'same-origin') return;
  if(new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(fetch(r).then(res => {
    if(!res || res.status === 0 || res.type === 'opaqueredirect') return res;
    const h = new Headers(res.headers);
    h.set('Cross-Origin-Embedder-Policy', 'credentialless');
    h.set('Cross-Origin-Opener-Policy', 'same-origin');
    return new Response(res.body, {status: res.status, statusText: res.statusText, headers: h});
  }).catch(() => fetch(r)));
});

/* PATCH LV-09: download das vozes Dora e Alex em segundo plano (Background Fetch do Chrome/Edge): continua com o navegador
   minimizado ou com a tela do celular apagada (aparece como download na barra de notificações). Ao terminar, guarda os
   arquivos na mesma caixa que o vozes-aparelho.js usa e avisa a página. */
const CAIXA_KK = 'tc-lv-kokoro-v1';
async function bgGuarda(e, ok){
  const cx = await caches.open(CAIXA_KK); let n = 0;
  for(const rec of await e.registration.matchAll()){
    try{ const res = await rec.responseReady; if(res && res.ok){ await cx.put(rec.request.url, res); n++; } }catch(err){}
  }
  for(const c of await self.clients.matchAll({includeUncontrolled: true, type: 'window'})) c.postMessage({t: 'kk-bg', ok: ok, n: n});
  return n;
}
self.addEventListener('backgroundfetchsuccess', e => e.waitUntil(bgGuarda(e, true).then(() => e.updateUI({title: 'Vozes Dora e Alex baixadas'}).catch(() => {}))));
self.addEventListener('backgroundfetchfail', e => e.waitUntil(bgGuarda(e, false)));
self.addEventListener('backgroundfetchabort', e => e.waitUntil(self.clients.matchAll({includeUncontrolled: true, type: 'window'}).then(cs => cs.forEach(c => c.postMessage({t: 'kk-bg', ok: false, n: 0})))));
self.addEventListener('backgroundfetchclick', e => e.waitUntil(self.clients.openWindow('/leitorvoz/')));
