#!/usr/bin/env node
/* Grava um projeto (.json do Pavimento Flexível) na nuvem do usuário, coleção `projetos`,
   no MESMO formato do botão "Salvar na nuvem" do programa (Nuvem.salvarProjeto em pavimento/index.html):
   {uid, usuario, nome, dados: JSON em texto, criadoEm, atualizadoEm}.
   Se o usuário já tem um projeto com o mesmo nome, ATUALIZA esse (não duplica).
   Uso: FIREBASE_SERVICE_ACCOUNT='{...}' node scripts/nuvem/salvar-projeto-pavimento.js <email> <arquivo.json> "<nome na nuvem>"
   Roda pela rotina .github/workflows/nuvem-projeto.yml (ramo próprio; não publica o site). */
'use strict';
const fs = require('fs');
const [email, arq, nome] = process.argv.slice(2);
if (!email || !arq || !nome) { console.error('Uso: node salvar-projeto-pavimento.js <email> <arquivo.json> "<nome>"'); process.exit(2); }
const dados = JSON.parse(fs.readFileSync(arq, 'utf8'));
if (!dados || !dados.topo || !Array.isArray(dados.topo.rows)) throw new Error('O arquivo não parece um projeto do Pavimento Flexível (falta topo.rows).');
const texto = JSON.stringify(dados);
if (texto.length > 900000) throw new Error('Projeto grande demais para um documento (' + texto.length + ' caracteres).');
const conta = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!conta) throw new Error('Falta o segredo FIREBASE_SERVICE_ACCOUNT.');
const admin = require('firebase-admin');
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(conta)) });
const db = admin.firestore();
(async () => {
  const us = await db.collection('usuarios').where('email', '==', email).limit(2).get();
  if (us.empty) throw new Error('Nenhum cadastro com o e-mail ' + email);
  if (us.size > 1) throw new Error('Mais de um cadastro com o e-mail ' + email + ' — não gravei.');
  const uid = us.docs[0].id, usuario = String(email).split('@')[0];
  const agora = admin.firestore.FieldValue.serverTimestamp();
  const corpo = { uid, usuario, nome: String(nome).slice(0, 120), dados: texto, atualizadoEm: agora };
  const ja = await db.collection('projetos').where('uid', '==', uid).where('nome', '==', corpo.nome).limit(1).get();
  let id;
  if (!ja.empty) { id = ja.docs[0].id; await db.collection('projetos').doc(id).update(corpo); console.log('Atualizado o projeto existente', id); }
  else { corpo.criadoEm = agora; id = (await db.collection('projetos').add(corpo)).id; console.log('Criado o projeto', id); }
  const conf = await db.collection('projetos').doc(id).get();
  const d2 = JSON.parse(conf.data().dados);
  console.log('Conferido na nuvem:', conf.data().nome, '·', d2.topo.rows.length, 'estacas ·', (d2.planta3d && d2.planta3d.eixo || []).length, 'pontos do traçado');
})().catch(e => { console.error('ERRO:', e.message); process.exit(1); });
