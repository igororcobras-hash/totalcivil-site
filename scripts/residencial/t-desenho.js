global.window=globalThis;const RES=require('./10-motor.js');require('./15-acab.js');require('./25-legal.js');
const fs=require('fs');const src=fs.readFileSync(__dirname+'/20-desenho.js','utf8');
const f=new Function('RES',src+';return {plantaCena,corteCena,fachadaCena,situacaoCena,esgotoCena,coberturaCena,pranchas,svgDe,dxfDe};');
const D=f(RES);
for(const M of RES.MODELOS){const P=RES.padrao();M.f(P);const R=RES.calc(P);
 const PR=D.pranchas(P,R);let n=0;PR.forEach((p,i)=>{const s=D.svgDe(p.C);n+=p.C.E.length;fs.writeFileSync('/tmp/'+M.k+'_p'+(i+1)+'.svg',s);
 const bad=p.C.E.filter(o=>JSON.stringify(o).match(/NaN|null|undefined/));if(bad.length)console.log('BAD',M.k,i,bad.slice(0,3));});
 const dx=D.dxfDe(PR[1].C);console.log(M.k,'ents',n,'dxf',dx.length, /NaN/.test(dx));}
