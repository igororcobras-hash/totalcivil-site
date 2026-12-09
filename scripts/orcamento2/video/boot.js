const { chromium } = require('/opt/npm-tools/node_modules/playwright');
exports.chromium=chromium;
exports.launch=()=>chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
exports.newCtx=async(b,rec)=>{
  const ctx=await b.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1,...(rec?{recordVideo:{dir:rec,size:{width:1920,height:1080}}}:{})});
  await ctx.route(/cdnjs|jsdelivr|googleapis|gstatic|tile|openstreetmap|firebase/, r=>r.abort());
  await ctx.addInitScript(()=>{ try{localStorage.setItem('orcadipr_current_v12', JSON.stringify({username:'demo',nome:'Demonstração',role:'ADMIN',uid:'x',email:'d@x.com',loginEm:new Date().toISOString()})); }catch(e){} });
  return ctx;
};
exports.abrir=async(p)=>{
  await p.goto('http://localhost:8765/orcamento2/',{waitUntil:'load'}); await p.waitForTimeout(5500);
  await p.evaluate(()=>{ document.getElementById('authOverlay').style.display='none'; try{aplicarUsuarioLogado()}catch(e){} });
  await p.waitForTimeout(1500); await p.evaluate(()=>{document.getElementById('authOverlay').style.display='none'}); await p.waitForTimeout(500); await p.evaluate(()=>{ initApp('desktop'); }); await p.waitForTimeout(5000);
};
