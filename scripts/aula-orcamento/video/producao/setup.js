// Monta o orçamento de exemplo da aula (praça com calçada) no V2 local
exports.ITENS=[
 ['T','1. SERVIÇOS PRELIMINARES'],
 ['SC-99059',120.00],
 ['ADM','ADMINISTRAÇÃO LOCAL DA OBRA','VB',1,18000],
 ['T','2. PAVIMENTAÇÃO E MEIO-FIO'],
 ['SC-102276',96.00],
 ['SC-92396',600.00],
 ['SC-94273',360.00],
 ['SC-101094',48.00],
 ['T','3. PAISAGISMO E ACABAMENTO'],
 ['SC-103946',520.00],
 ['SC-102498',360.00],
];
exports.abrir=async(c, opts={})=>{
 await c.route(/cdnjs|jsdelivr|googleapis|gstatic|firebase|google\.com/, r=>r.abort());
 const p=await c.newPage();
 await p.goto('http://localhost:8765/orcamento2/',{waitUntil:'load',timeout:90000});
 await p.waitForTimeout(2500);
 await p.evaluate(([IT,bdi,db])=>{
  const o=document.getElementById('authOverlay'); if(o) o.style.display='none';
  const t=document.getElementById('toast'); if(t) t.style.display='none';
  const cat=getFullCatalog(); orc.length=0; let n=0;
  IT.forEach(r=>{ n++;
   if(r[0]==='T'){ orc.push({id:n,tipo:'TITULO',titulo:r[1]}); return; }
   if(r[0]==='ADM'){ orc.push({id:n,tipo:'ITEM',codigo:'',descr:r[1],unid:r[2],qtd:r[3],custo:r[4],bdi:0}); return; }
   const it=cat.find(x=>x.CODIGO===r[0]);
   orc.push({id:n,tipo:'ITEM',codigo:it.CODIGO,descr:it.DESCR1,unid:it.UNID,qtd:r[1],custo:custoEfetivoItem(it),bdi:0});
  });
  document.getElementById('nomeOrcAtual').value='Praça do Bairro — Aula 1 (exemplo)';
  document.getElementById('localObra').value='Rio das Ostras/RJ';
  if(db) document.getElementById('dataBaseEMOP').value=db;
  const bp=document.getElementById('bdiPrincipal'); bp.value=bdi; bp.dispatchEvent(new Event('input',{bubbles:true})); bp.dispatchEvent(new Event('change',{bubbles:true}));
  if(typeof saveOrc==='function') saveOrc(); renderOrc();
 },[exports.ITENS, opts.bdi==null?30:opts.bdi, opts.db||'']);
 await p.waitForTimeout(800);
 return p;
};
