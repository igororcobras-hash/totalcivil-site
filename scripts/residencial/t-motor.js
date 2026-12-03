const RES=require('./10-motor.js');
for(const M of RES.MODELOS){
  const P=RES.padrao(); M.f(P); RES.renomear(P.amb);
  const R=RES.calc(P);
  console.log('\n==',M.n,'W',R.W,'D',R.D,'areas',JSON.stringify(R.areas.pav), 'TO',R.areas.TO.toFixed(2),'CA',R.areas.CA.toFixed(2));
  for(const k in R.pav){const d=R.pav[k];console.log(' pav',k,'rooms',d.rooms.length,'segs',d.segs.length,'ab',d.ab.length);
    d.rooms.forEach(r=>console.log('   ',r.t.padEnd(11),r.nome.padEnd(22),r.x,r.y,r.w,r.h, (r.w*r.h).toFixed(1)));}
  R.avisos.forEach(a=>console.log('  !',a.n,a.pav||'',a.t));
  console.log(' esg',JSON.stringify({N:R.esg.N,Cd:R.esg.Cd,fossa:R.esg.fossa&&R.esg.fossa.dim,filtro:R.esg.filtro&&R.esg.filtro.dim,sum:R.esg.sum&&R.esg.sum.dim}));
}
