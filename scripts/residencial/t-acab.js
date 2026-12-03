const RES=require('./10-motor.js');require('./15-acab.js');
for(const M of RES.MODELOS){const P=RES.padrao();M.f(P);const R=RES.calc(P);const A=RES.acabamentos(P,R);
console.log('==',M.n, JSON.stringify(A.tot));
A.mat.forEach(m=>console.log('  ',m.grupo,'|',m.item,m.q,m.un,m.emb,m.obs));
if(M.k==='casa2')A.linhas.forEach(l=>console.log('   L',l.nome,l.piso,l.az,l.par,l.teto,l.rod,l.vaos));}
