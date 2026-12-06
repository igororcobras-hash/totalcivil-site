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
