/* Leitor em Voz Alta — PATCH LV-05: vozes Dora e Alex geradas NO PRÓPRIO APARELHO (sem conta, sem servidor).
   Modelo Kokoro-82M (Apache-2.0, versão q8), vozes pf_dora e pm_alex (Apache-2.0), fonemas do português
   pelo espeak-ng (piper-phonemize em WebAssembly) e onnxruntime-web. Tudo vem do jsDelivr (npm) na 1ª vez
   (~125 MB) e fica guardado no navegador. Roda num Worker para a tela não travar. */
'use strict';
const CDN = self.TC_LV_CDN || 'https://cdn.jsdelivr.net/npm/';
const ORT = CDN + 'onnxruntime-web@1.31.1/dist/';
const PIPER = CDN + '@diffusionstudio/piper-wasm@1.0.0/build/';
const MODELO = CDN + 'kokoro-q8-shards@1.0.0/kokoro-q8.part';
const VOZES = CDN + 'kokoro-js@1.2.1/voices/';
const ARQ_VOZ = {Dora: 'pf_dora', Alex: 'pm_alex'};
const CAIXA = 'tc-lv-kokoro-v1';
/* vocabulário do Kokoro-82M v1.0 (config.json do modelo) */
const VOCAB = {";":1,":":2,",":3,".":4,"!":5,"?":6,"—":9,"…":10,"\"":11,"(":12,")":13,"“":14,"”":15," ":16,"̃":17,"ʣ":18,"ʥ":19,"ʦ":20,"ʨ":21,"ᵝ":22,"ꭧ":23,"A":24,"I":25,"O":31,"Q":33,"S":35,"T":36,"W":39,"Y":41,"ᵊ":42,"a":43,"b":44,"c":45,"d":46,"e":47,"f":48,"h":50,"i":51,"j":52,"k":53,"l":54,"m":55,"n":56,"o":57,"p":58,"q":59,"r":60,"s":61,"t":62,"u":63,"v":64,"w":65,"x":66,"y":67,"z":68,"ɑ":69,"ɐ":70,"ɒ":71,"æ":72,"β":75,"ɔ":76,"ɕ":77,"ç":78,"ɖ":80,"ð":81,"ʤ":82,"ə":83,"ɚ":85,"ɛ":86,"ɜ":87,"ɟ":90,"ɡ":92,"ɥ":99,"ɨ":101,"ɪ":102,"ʝ":103,"ɯ":110,"ɰ":111,"ŋ":112,"ɳ":113,"ɲ":114,"ɴ":115,"ø":116,"ɸ":118,"θ":119,"œ":120,"ɹ":123,"ɾ":125,"ɻ":126,"ʁ":128,"ɽ":129,"ʂ":130,"ʃ":131,"ʈ":132,"ʧ":133,"ʊ":135,"ʋ":136,"ʌ":138,"ɣ":139,"ɤ":140,"χ":142,"ʎ":143,"ʒ":147,"ʔ":148,"ˈ":156,"ˌ":157,"ː":158,"ʰ":162,"ʲ":164,"↓":169,"→":171,"↗":172,"↘":173,"ᵻ":177};
/* ditongos e africadas como no treino do Kokoro (misaki EspeakG2P) */
const E2M = [['eɪ', 'A'], ['aɪ', 'I'], ['aʊ', 'W'], ['oʊ', 'O'], ['ɔɪ', 'Y'], ['dʒ', 'ʤ'], ['tʃ', 'ʧ']];

let sessao = null, fon = null, saida = [], pronto = null;
const estilos = {};
const avisa = (fase, feito, total) => postMessage({t: 'prog', fase, feito, total});

async function baixar(url, rotulo, base, total){
  let cx = null;
  try{ cx = await caches.open(CAIXA); const r = await cx.match(url); if(r) return await r.arrayBuffer(); }catch(e){}
  const r = await fetch(url);
  if(!r.ok) throw new Error('não consegui baixar ' + rotulo + ' (' + r.status + ')');
  const tam = +r.headers.get('content-length') || 0;
  let buf;
  if(r.body && r.body.getReader && tam){
    const rd = r.body.getReader(), partes = []; let n = 0;
    for(;;){ const {done, value} = await rd.read(); if(done) break; partes.push(value); n += value.length; avisa(rotulo, base + n, total); }
    const u = new Uint8Array(n); let p = 0; for(const c of partes){ u.set(c, p); p += c.length; }
    buf = u.buffer;
  } else buf = await r.arrayBuffer();
  try{ if(cx) await cx.put(url, new Response(buf.slice(0), {headers: {'Content-Type': 'application/octet-stream'}})); }catch(e){}
  return buf;
}

function iniciar(){
  if(pronto) return pronto;
  pronto = (async () => {
    importScripts(ORT + 'ort.wasm.min.js');
    ort.env.wasm.wasmPaths = ORT;
    ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
    importScripts(PIPER + 'piper_phonemize.js');
    avisa('leitor de português', 0, 1);
    fon = await createPiperPhonemize({print: d => saida.push(d), printErr: () => {}, locateFile: f => PIPER + f});
    const TOT = 92362450, partes = []; let feito = 0;
    for(let i = 0; i < 6; i++){
      const b = await baixar(MODELO + i + '.bin', 'voz (parte ' + (i + 1) + ' de 6)', feito, TOT);
      partes.push(new Uint8Array(b)); feito += b.byteLength; avisa('voz', feito, TOT);
    }
    const tudo = new Uint8Array(feito); let p = 0; for(const c of partes){ tudo.set(c, p); p += c.length; }
    avisa('preparando', 1, 1);
    sessao = await ort.InferenceSession.create(tudo, {executionProviders: ['wasm'], graphOptimizationLevel: 'all'});
  })();
  pronto.catch(() => { pronto = null; });
  return pronto;
}

async function estilo(voz){
  if(!estilos[voz]){
    const arq = ARQ_VOZ[voz]; if(!arq) throw new Error('voz desconhecida: ' + voz);
    estilos[voz] = new Float32Array(await baixar(VOZES + arq + '.bin', 'voz ' + voz, 0, 522240));
  }
  return estilos[voz];
}

function fonemas(texto){
  saida = [];
  fon.callMain(['-l', 'pt-br', '--input', JSON.stringify([{text: texto}]), '--espeak_data', '/espeak-ng-data']);
  let ps = saida.map(l => { try{ return JSON.parse(l).phonemes.join(''); }catch(e){ return ''; } }).join(' ');
  ps = ps.replace(/([.,;:!?…])(?=[^\s.,;:!?…])/g, '$1 ');
  for(const [a, b] of E2M) ps = ps.split(a).join(b);
  return [...ps].filter(c => c in VOCAB).join('').replace(/\s+/g, ' ').trim();
}

/* pedaços de até ~220 letras, cortados em fim de frase ou vírgula (o modelo aceita até 510 fonemas) */
function pedacos(t){
  const r = []; t = t.replace(/\s+/g, ' ').trim();
  while(t.length > 220){
    let c = Math.max(t.lastIndexOf('. ', 220), t.lastIndexOf('! ', 220), t.lastIndexOf('? ', 220));
    if(c < 60) c = t.lastIndexOf(', ', 220);
    if(c < 60) c = t.lastIndexOf(' ', 220);
    if(c < 1) c = 219;
    r.push(t.slice(0, c + 1).trim()); t = t.slice(c + 1).trim();
  }
  if(t) r.push(t);
  return r;
}

async function falar(voz, texto, spd){
  spd = Math.max(0.5, Math.min(2, +spd || 1));
  await iniciar();
  const st = await estilo(voz);
  const ondas = [];
  for(const pd of pedacos(texto)){
    let ps = fonemas(pd);
    if(!ps) continue;
    let ids = [...ps].map(c => VOCAB[c]);
    if(ids.length > 508) ids = ids.slice(0, 508);
    ids = [0, ...ids, 0];
    const n = Math.min(ids.length - 2, 509);
    const r = await sessao.run({
      input_ids: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
      style: new ort.Tensor('float32', st.slice(n * 256, n * 256 + 256), [1, 256]),
      speed: new ort.Tensor('float32', [spd], [1])
    });
    ondas.push(r.waveform.data);
  }
  return wav(ondas, 24000);
}

function wav(ondas, sr){
  const n = ondas.reduce((s, w) => s + w.length, 0);
  const b = new ArrayBuffer(44 + n * 2), d = new DataView(b);
  const str = (o, s) => { for(let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); d.setUint32(16, 16, true);
  d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true);
  d.setUint16(32, 2, true); d.setUint16(34, 16, true); str(36, 'data'); d.setUint32(40, n * 2, true);
  let o = 44;
  for(const w of ondas) for(let i = 0; i < w.length; i++){ d.setInt16(o, Math.max(-32767, Math.min(32767, w[i] * 32767)), true); o += 2; }
  return b;
}

/* fila: um texto de cada vez (o modelo não roda duas vezes ao mesmo tempo) */
let fila = Promise.resolve();
onmessage = e => {
  const m = e.data || {};
  if(m.t === 'iniciar'){ iniciar().then(() => postMessage({t: 'ok'}), err => postMessage({t: 'falhou', msg: String(err && err.message || err)})); return; }
  if(m.t === 'falar'){
    fila = fila.then(() => falar(m.voz, m.texto, m.spd)).then(
      b => postMessage({t: 'audio', id: m.id, wav: b}, [b]),
      err => postMessage({t: 'erro', id: m.id, msg: String(err && err.message || err)}));
  }
};
