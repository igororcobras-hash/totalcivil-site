// ORC-SINAPI-NUVEM (30/12/2026): leva para a pasta de entrada os bancos que o Orçamento mandou à nuvem
// (Firestore bancosEntrada/sinapi-AAAA-MM, estado "completo", partes em base64 do .json.gz pronto) e,
// depois da conferência, marca cada um como gravado ou recusado.
//   node nuvem-entrada.cjs baixar <pasta>          grava <pasta>/sinapi/SINAPI-AAAA-MM-RJ-pronto.json.gz; escreve os ids em <pasta>/.ids.txt (o ponto deixa o arquivo fora da conferência)
//   node nuvem-entrada.cjs marcar <pasta> gravado|recusado [arquivo-de-log]
// Precisa de FIREBASE_SERVICE_ACCOUNT e do pacote firebase-admin (procurado também em FA_DIR).
const fs = require('fs'), path = require('path');
function adminSdk(){
  const caminhos = [process.env.FA_DIR, __dirname, process.cwd()].filter(Boolean);
  return require(require.resolve('firebase-admin', { paths: caminhos }));
}
function banco(){
  const conta = process.env.FIREBASE_SERVICE_ACCOUNT;
  if(!conta) throw new Error('Falta o segredo FIREBASE_SERVICE_ACCOUNT.');
  const admin = adminSdk();
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(conta)) });
  return admin.firestore();
}
async function baixar(pasta){
  const db = banco();
  const snap = await db.collection('bancosEntrada').where('estado', '==', 'completo').get();
  const ids = [];
  fs.mkdirSync(path.join(pasta, 'sinapi'), { recursive: true });
  for(const doc of snap.docs){
    const d = doc.data();
    if((d.tipo !== 'sinapi' && d.tipo !== 'sco') || !/^20\d{2}-(0[1-9]|1[0-2])$/.test(d.ref || '')){ console.log('ignorado (formato):', doc.id); continue; }
    const partes = await doc.ref.collection('partes').get();
    const lista = partes.docs.map(p => p.data()).sort((a, b) => a.i - b.i);
    if(lista.length !== d.partes){ console.log(doc.id + ': faltam partes (' + lista.length + ' de ' + d.partes + '), fica para a próxima.'); continue; }
    const txt = lista.map(p => p.dados).join('');
    const buf = Buffer.from(txt, 'base64');
    if(buf[0] !== 0x1f || buf[1] !== 0x8b){ console.log(doc.id + ': conteúdo não é .gz'); continue; }
    if(d.tipo === 'sco'){
      // ORC-BANCOS-MESES: SCO = arquivos originais que o administrador importou no Orçamento -> sco/AAAA-MM/<nome>
      const pac = JSON.parse(require('zlib').gunzipSync(buf).toString('utf8'));
      const dir = path.join(pasta, 'sco', d.ref);
      fs.mkdirSync(dir, { recursive: true });
      for(const a of (pac.arquivos || [])){
        const nome = path.basename(String(a.nome || '')).replace(/[^\w.\- ()À-ú]/g, '_');
        if(!nome || !/\.(xlsx?|pdf|txt|zip)$/i.test(nome)) continue;
        fs.writeFileSync(path.join(dir, nome), Buffer.from(a.b64, 'base64'));
      }
    } else fs.writeFileSync(path.join(pasta, 'sinapi', 'SINAPI-' + d.ref + '-RJ-pronto.json.gz'), buf);
    ids.push(doc.id);
    console.log(doc.id + ': ' + (buf.length / 1048576).toFixed(1) + ' MB, enviado por ' + (d.enviadoPor || '?') + ' em ' + (d.enviadoEm || '?'));
  }
  fs.writeFileSync(path.join(pasta, '.ids.txt'), ids.join('\n'));
  console.log('bancos na fila: ' + ids.length);
}
async function marcar(pasta, estado, log){
  const ids = fs.readFileSync(path.join(pasta, '.ids.txt'), 'utf8').split('\n').filter(Boolean);
  if(!ids.length) return;
  const db = banco();
  const motivo = log && fs.existsSync(log) ? fs.readFileSync(log, 'utf8').slice(-1500) : '';
  for(const id of ids){
    await db.collection('bancosEntrada').doc(id).set({ estado, conferidoEm: new Date().toISOString(), motivo }, { merge: true });
    console.log(id + ' → ' + estado);
  }
}
const [cmd, pasta, estado, log] = process.argv.slice(2);
(cmd === 'baixar' ? baixar(pasta) : cmd === 'marcar' ? marcar(pasta, estado, log) : Promise.reject(new Error('uso: baixar|marcar')))
  .catch(e => { console.error(e.message || e); process.exit(1); });
