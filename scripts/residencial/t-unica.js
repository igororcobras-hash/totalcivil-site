global.window=globalThis;const RES=require('./10-motor.js');require('./15-acab.js');require('./25-legal.js');
const fs=require('fs');const src=fs.readFileSync(__dirname+'/20-desenho.js','utf8');
const f=new Function('RES',src+';return {pranchaUnica,corteLinhas,corteCena,svgDe,dxfDe,pranchas};');
const D=f(RES);
for(const M of RES.MODELOS){const P=RES.padrao();M.f(P);const R=RES.calc(P);
 const U=D.pranchaUnica(P,R);const cl=D.corteLinhas(R);
 const bad=U.C.E.filter(o=>JSON.stringify(o).match(/NaN|null|undefined/));
 fs.writeFileSync('/tmp/'+M.k+'_unica.svg',D.svgDe(U.C));
 console.log(M.k,U.fmt,U.den,U.cabe,'A:',cl.yA,cl.tiposA.join(','),'B:',cl.xB,cl.tiposB.join(','),'bad',bad.length,U.aviso||'');
 D.pranchas(P,R);}
