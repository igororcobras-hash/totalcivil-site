/* Leitor em Voz Alta — PATCH LV-05: vozes Dora e Alex geradas NO PRÓPRIO APARELHO (sem conta, sem servidor).
   Modelo Kokoro-82M (Apache-2.0, versão q8), vozes pf_dora e pm_alex (Apache-2.0), fonemas do português
   pelo espeak-ng (piper-phonemize em WebAssembly) e onnxruntime-web. Tudo vem do jsDelivr (npm) na 1ª vez
   (~125 MB) e fica guardado no navegador. Roda num Worker para a tela não travar.
   PATCH LV-09: instalação que vai até o fim — cada arquivo é baixado com novas tentativas (rede caiu, ficou parado
   sem receber nada), guardado no navegador assim que termina (recarregar a página continua de onde parou),
   conferido pela soma SHA-256 e, no fim, a voz é testada de verdade antes de dizer "instalada". */
'use strict';
/* PATCH LV-10: os arquivos ficam no PRÓPRIO SITE (pasta /leitorvoz/vozes/); o jsDelivr é só reserva se o site não responder */
const LOCAL = new URL('vozes/', self.location.href).href;
const CDN = self.TC_LV_CDN || 'https://cdn.jsdelivr.net/npm/';
const ORT = LOCAL + 'motor/';
const PIPER = LOCAL + 'portugues/';
const MODELO = LOCAL + 'modelo/kokoro-q8.part';
const VOZES = LOCAL + 'estilos/';
const RESERVA = [[ORT, CDN + 'onnxruntime-web@1.31.1/dist/'], [PIPER, CDN + '@diffusionstudio/piper-wasm@1.0.0/build/'],
  [LOCAL + 'modelo/', CDN + 'kokoro-q8-shards@1.0.0/'], [VOZES, CDN + 'kokoro-js@1.2.1/voices/']];
const reserva = u => { for(const [a, b] of RESERVA) if(u.startsWith(a)) return b + u.slice(a.length); return null; };
const ARQ_VOZ = {Dora: 'pf_dora', Alex: 'pm_alex', Santa: 'pm_santa'};
const CAIXA = 'tc-lv-kokoro-v1';
const CONFERIDO = 'https://tc-lv.invalid/instalacao-conferida-v1';
/* tudo o que a instalação baixa: endereço, tamanho exato e soma SHA-256 (conferidos nos pacotes do npm) */
const ARQS = [
  {u: VOZES + 'pf_dora.bin', n: 522240, h: '3da7b5b2d91847ebf5646f57631af6ececae3c29a89cd300f06edf9aa6cfe9ee', r: 'voz Dora'},
  {u: VOZES + 'pm_alex.bin', n: 522240, h: '0175c753f59c54e7fd5a995bedef0c5ff2fb67e0043dd3dcb2ae74ec2acbeb2a', r: 'voz Alex'},
  {u: VOZES + 'pm_santa.bin', n: 522240, h: '8b012db3185778afe2e45a62cbad69db73021774fe68dda634bcc748a982eede', r: 'voz Santa'},
  {u: PIPER + 'piper_phonemize.wasm', n: 635212, h: 'b777cd107a91d2bcc6a1ea46f2c26a662a7407394fe84589198aeaa83dd7a9d6', r: 'leitor de português'},
  {u: PIPER + 'piper_phonemize.data', n: 18077249, h: '29f1025eb23a5b5c192cd14a6efbce4509402ff265405072ee6f7d1a09b78f8c', r: 'dicionário de português'},
  {u: ORT + 'ort-wasm-simd-threaded.wasm', n: 14848852, h: '4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d', r: 'motor da voz'},
  {u: MODELO + '0.bin', n: 17825792, h: 'a5579cd072fe7b9744888494d19db7ac3b38a1ddf75321891dec17077f62853f', r: 'modelo da voz (parte 1 de 6)'},
  {u: MODELO + '1.bin', n: 17825792, h: 'a8b547ebb95c310e4a9f80d933e8f512a987e2f0af9dfee1ab9f2d3a8c53a07f', r: 'modelo da voz (parte 2 de 6)'},
  {u: MODELO + '2.bin', n: 17825792, h: 'a13c29cca7ae59d0ee25ec4feba5cd8fe0bbcd5ac13ce6889e1f18d80128da59', r: 'modelo da voz (parte 3 de 6)'},
  {u: MODELO + '3.bin', n: 17825792, h: '7fe410ff7341ef8d2ab09cf2ed53abbfdc65dd803846eb48f90ba60e5fd7485b', r: 'modelo da voz (parte 4 de 6)'},
  {u: MODELO + '4.bin', n: 17825792, h: '31e91976b4dd4c99a789356391eccc5bf78eb02393b8f194e9199807ff683585', r: 'modelo da voz (parte 5 de 6)'},
  {u: MODELO + '5.bin', n: 3232156, h: '897ad16a0b1ad0067852b3f67992b6cb874f96c4944ae688f45253db0d86d9df', r: 'modelo da voz (parte 6 de 6)'}
];
const TOTAL = ARQS.reduce((s, a) => s + a.n, 0);
const ESPERAS = [2, 4, 8, 15, 30, 30, 30, 60];   /* segundos entre as tentativas de um mesmo arquivo */
const PARADO = 40000;                             /* sem receber nada por 40 s = conexão travada: tenta de novo */
/* vocabulário do Kokoro-82M v1.0 (config.json do modelo) */
const VOCAB = {";":1,":":2,",":3,".":4,"!":5,"?":6,"—":9,"…":10,"\"":11,"(":12,")":13,"“":14,"”":15," ":16,"̃":17,"ʣ":18,"ʥ":19,"ʦ":20,"ʨ":21,"ᵝ":22,"ꭧ":23,"A":24,"I":25,"O":31,"Q":33,"S":35,"T":36,"W":39,"Y":41,"ᵊ":42,"a":43,"b":44,"c":45,"d":46,"e":47,"f":48,"h":50,"i":51,"j":52,"k":53,"l":54,"m":55,"n":56,"o":57,"p":58,"q":59,"r":60,"s":61,"t":62,"u":63,"v":64,"w":65,"x":66,"y":67,"z":68,"ɑ":69,"ɐ":70,"ɒ":71,"æ":72,"β":75,"ɔ":76,"ɕ":77,"ç":78,"ɖ":80,"ð":81,"ʤ":82,"ə":83,"ɚ":85,"ɛ":86,"ɜ":87,"ɟ":90,"ɡ":92,"ɥ":99,"ɨ":101,"ɪ":102,"ʝ":103,"ɯ":110,"ɰ":111,"ŋ":112,"ɳ":113,"ɲ":114,"ɴ":115,"ø":116,"ɸ":118,"θ":119,"œ":120,"ɹ":123,"ɾ":125,"ɻ":126,"ʁ":128,"ɽ":129,"ʂ":130,"ʃ":131,"ʈ":132,"ʧ":133,"ʊ":135,"ʋ":136,"ʌ":138,"ɣ":139,"ɤ":140,"χ":142,"ʎ":143,"ʒ":147,"ʔ":148,"ˈ":156,"ˌ":157,"ː":158,"ʰ":162,"ʲ":164,"↓":169,"→":171,"↗":172,"↘":173,"ᵻ":177};
/* ditongos e africadas como no treino do Kokoro (misaki EspeakG2P) */
const E2M = [['eɪ', 'A'], ['aɪ', 'I'], ['aʊ', 'W'], ['oʊ', 'O'], ['ɔɪ', 'Y'], ['dʒ', 'ʤ'], ['tʃ', 'ʧ']];

let sessao = null, fon = null, saida = [], pronto = null;
const estilos = {};
const avisa = m => postMessage(Object.assign({t: 'prog'}, m));
const dorme = s => new Promise(r => setTimeout(r, s * 1000));
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function caixa(){ try{ return await caches.open(CAIXA); }catch(e){ return null; } }

/* arquivo guardado e com o tamanho certo? (o que veio pela metade é apagado) */
async function guardado(cx, a){
  if(!cx) return null;
  try{
    const r = await cx.match(a.u); if(!r) return null;
    const b = await r.blob();
    if(b.size === a.n) return b;
    await cx.delete(a.u);
  }catch(e){}
  return null;
}

/* quanto já está guardado (para a barra começar do ponto certo) e o que falta baixar */
async function situacao(){
  const cx = await caixa(); let feito = 0; const faltam = [];
  for(const a of ARQS){ if(await guardado(cx, a)) feito += a.n; else faltam.push({u: a.u, n: a.n}); }
  return {feito, total: TOTAL, faltam};
}

/* baixa UM arquivo até o fim: várias tentativas, conexão travada é refeita, confere tamanho e soma */
async function baixarArq(cx, a, base, tent){
  const ctl = new AbortController(); let ult = Date.now(), n = 0;
  const vigia = setInterval(() => { if(Date.now() - ult > PARADO) ctl.abort(); }, 2000);
  try{
    const url = (tent % 2 === 1 && reserva(a.u)) || a.u;   /* tenta o site; se falhar, alterna com o jsDelivr */
    const r = await fetch(url, {signal: ctl.signal, cache: 'no-store'});
    if(!r.ok) throw new Error('servidor respondeu ' + r.status);
    let buf;
    if(r.body && r.body.getReader){
      const rd = r.body.getReader(), partes = [];
      for(;;){
        const {done, value} = await rd.read(); if(done) break;
        ult = Date.now(); partes.push(value); n += value.length;
        avisa({fase: 'baixando', arq: a.r, feito: base + n, total: TOTAL, tent});
      }
      buf = await new Blob(partes).arrayBuffer();
    } else buf = await r.arrayBuffer();
    if(buf.byteLength !== a.n) throw new Error('chegou incompleto (' + buf.byteLength + ' de ' + a.n + ' bytes)');
    if(crypto.subtle && hex(await crypto.subtle.digest('SHA-256', buf)) !== a.h) throw new Error('chegou com defeito (soma de conferência diferente)');
    const bl = new Blob([buf]); buf = null;   /* Blob: o navegador pode guardar em disco = menos memória no celular */
    if(cx){ try{ await cx.put(a.u, new Response(bl, {headers: {'Content-Type': 'application/octet-stream', 'Content-Length': String(a.n)}})); const g = await guardado(cx, a); if(g) return g; }catch(e){} }
    return bl;
  } finally { clearInterval(vigia); }
}
async function baixar(cx, a, base){
  for(let t = 0; ; t++){
    try{ return await baixarArq(cx, a, base, t); }
    catch(e){
      if(t >= ESPERAS.length) throw new Error('não consegui baixar ' + a.r + ': ' + (e && e.message || e));
      const s = ESPERAS[t];
      avisa({fase: 'esperando', arq: a.r, feito: base, total: TOTAL, espera: s, motivo: String(e && e.name === 'AbortError' ? 'a conexão parou de responder' : (e && e.message || e))});
      await dorme(s);
    }
  }
}

/* importScripts com novas tentativas (rede instável) */
async function importar(u){
  for(let t = 0; ; t++){
    try{ importScripts(t % 2 === 1 && reserva(u) || u); return; }
    catch(e){ if(t >= 5) throw new Error('não consegui carregar ' + u.split('/').pop()); await dorme(ESPERAS[t]); }
  }
}

function iniciar(){
  if(pronto) return pronto;
  pronto = (async () => {
    const cx = await caixa();
    const conferido = cx ? !!(await cx.match(CONFERIDO)) : false;
    /* 1) baixa o que falta (cada arquivo fica guardado assim que chega inteiro e conferido) */
    const buf = {}; let feito = 0;
    for(const a of ARQS){
      const g = await guardado(cx, a);
      if(g){ buf[a.u] = g; feito += a.n; continue; }
      buf[a.u] = await baixar(cx, a, feito); buf[a.u].__novo = true; feito += a.n;
      avisa({fase: 'baixando', arq: a.r, feito, total: TOTAL});
    }
    const ab = async a => await buf[a.u].arrayBuffer();
    /* 2) confere de novo o que já estava guardado (só na 1ª vez depois de instalar) */
    if(!conferido && crypto.subtle){
      avisa({fase: 'conferindo', feito: TOTAL, total: TOTAL});
      for(const a of ARQS){
        if(buf[a.u].__novo) continue;
        const b = await ab(a);
        if(hex(await crypto.subtle.digest('SHA-256', b)) !== a.h){
          if(cx) await cx.delete(a.u);
          throw new Error(a.r + ' guardado com defeito: será baixado de novo');
        }
      }
    }
    /* 3) monta o leitor de português e o modelo, com os arquivos já baixados */
    avisa({fase: 'preparando', feito: TOTAL, total: TOTAL});
    await importar(ORT + 'ort.wasm.min.js');
    ort.env.wasm.wasmPaths = ORT;
    ort.env.wasm.wasmBinary = await ab(ARQS[5]);
    ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
    await importar(PIPER + 'piper_phonemize.js');
    const dadosPt = await ab(ARQS[4]), wasmPt = await ab(ARQS[3]);
    fon = await createPiperPhonemize({print: d => saida.push(d), printErr: () => {}, locateFile: f => PIPER + f,
      wasmBinary: wasmPt, getPreloadedPackage: () => dadosPt});
    const tudo = new Uint8Array(ARQS.slice(6).reduce((s, a) => s + a.n, 0)); let p = 0;
    for(const a of ARQS.slice(6)){ tudo.set(new Uint8Array(await ab(a)), p); p += a.n; }
    estilos.Dora = new Float32Array(await ab(ARQS[0])); estilos.Alex = new Float32Array(await ab(ARQS[1])); estilos.Santa = new Float32Array(await ab(ARQS[2]));
    /* PATCH LV-20: vozes CRIADAS misturando os estilos das três vozes (técnica de mistura do Kokoro: média ponderada dos vetores de estilo). Clara = 80 % Dora + 20 % Alex; Davi = 50 % Alex + 50 % Santa. */
    const mix = (x, px, y, py) => { const r = new Float32Array(x.length); for(let i = 0; i < r.length; i++) r[i] = x[i] * px + y[i] * py; return r; };
    estilos.Clara = mix(estilos.Dora, 0.8, estilos.Alex, 0.2); estilos.Davi = mix(estilos.Alex, 0.5, estilos.Santa, 0.5);
    sessao = await ort.InferenceSession.create(tudo, {executionProviders: ['wasm'], graphOptimizationLevel: 'all'});
    /* 4) teste de verdade: as duas vozes falam uma palavra; som vazio ou com defeito = instalação com problema */
    avisa({fase: 'testando', feito: TOTAL, total: TOTAL});
    for(const v of ['Dora', 'Alex', 'Santa', 'Clara', 'Davi']){
      const w = await gerar(v, 'Teste.', 1);
      const amostras = w.reduce((s, x) => s + x.length, 0);
      let pico = 0, ruim = false;
      for(const x of w) for(let i = 0; i < x.length; i++){ const y = x[i]; if(!Number.isFinite(y)){ ruim = true; break; } if(Math.abs(y) > pico) pico = Math.abs(y); }
      if(ruim || amostras < 2400 || pico < 0.01){
        if(cx){ await cx.delete(CONFERIDO); for(const a of ARQS.slice(6)) await cx.delete(a.u); }
        throw new Error('o teste da voz ' + v + ' saiu sem som: o modelo será baixado de novo');
      }
    }
    if(cx && !conferido) try{ await cx.put(CONFERIDO, new Response('ok')); }catch(e){}
    return {conferido: true};
  })();
  pronto.catch(() => { pronto = null; sessao = null; });
  return pronto;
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

async function gerar(voz, texto, spd){
  const st = estilos[voz]; if(!st) throw new Error('voz desconhecida: ' + voz);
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
  return ondas;
}
async function falar(voz, texto, spd){
  spd = Math.max(0.5, Math.min(2, +spd || 1));
  await iniciar();
  return wav(await gerar(voz, texto, spd), 24000);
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
  if(m.t === 'situacao'){ situacao().then(s => postMessage(Object.assign({t: 'situacao', k: m.k}, s)), () => postMessage({t: 'situacao', k: m.k, feito: 0, total: TOTAL, faltam: ARQS.map(a => ({u: a.u, n: a.n}))})); return; }
  if(m.t === 'iniciar'){ iniciar().then(r => postMessage(Object.assign({t: 'ok'}, r)), err => postMessage({t: 'falhou', msg: String(err && err.message || err)})); return; }
  if(m.t === 'falar'){
    fila = fila.then(() => falar(m.voz, m.texto, m.spd)).then(
      b => postMessage({t: 'audio', id: m.id, wav: b}, [b]),
      err => postMessage({t: 'erro', id: m.id, msg: String(err && err.message || err)}));
  }
};
