const RES=require('./10-motor.js');require('./15-acab.js');require('./25-legal.js');
for(const M of RES.MODELOS){const P=RES.padrao();M.f(P);const R=RES.calc(P);
const E=RES.esquadrias(P,R);const Q=RES.quadroAreas(P,R);const D=RES.documentos(P,R);
console.log('==',M.n,'alt',Q.altura);E.forEach(e=>console.log('  ',e.cod,e.w,e.h,e.peit,e.qt,e.locais,'|',e.mat));
Q.linhas.forEach(l=>console.log('   ',l.join(' ')));Q.ind.forEach(i=>console.log('   ',i.n,i.fmt(i.v),i.ok));Q.recuos.forEach(i=>console.log('   ',i.n,i.v));
console.log('  docs',D.length,D.filter(d=>d.ok===false).length);}
