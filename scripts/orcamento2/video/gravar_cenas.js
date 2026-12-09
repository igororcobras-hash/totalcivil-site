// Grava uma cena do vídeo do Orçamento de Obras V2: node record2.js <n>
const { launch, newCtx, abrir } = require('./boot');
const { CAP_CSS } = { CAP_CSS: `
#vcap{position:fixed;left:50%;bottom:46px;transform:translateX(-50%);z-index:2147483000;min-width:520px;max-width:1300px;padding:16px 36px 18px;border-radius:18px;
 background:rgba(18,32,46,.94);color:#fff;text-align:center;font-family:Inter,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;box-shadow:0 10px 36px rgba(0,0,0,.45);opacity:0;transition:opacity .45s}
#vcap.on{opacity:1}
#vcap b{display:block;font-size:34px;font-weight:700;letter-spacing:.2px;line-height:1.2}
#vcap span{display:block;margin-top:4px;font-size:23px;font-weight:400;color:#c9d6e2;line-height:1.25}` };
const fs = require('fs'), { execSync } = require('child_process');
const AUD = { 12: 29.928000, 1: 15.456, 2: 17.784, 3: 15.912, 4: 19.656, 5: 14.496, 6: 18.24, 7: 17.424, 8: 17.856, 9: 24.432, 10: 16.44, 11: 7.992 };
const LEAD = 0.4, TAIL = 0.9;
const CURSOR = `(() => { const ini = () => { if (document.getElementById('vcur')) return; const d = document.createElement('div'); d.id = 'vcur';
 d.style.cssText = 'position:fixed;left:-50px;top:-50px;width:30px;height:30px;z-index:2147483647;pointer-events:none;transition:left .03s linear,top .03s linear';
 d.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M3 2l7 19 2.6-7.4L20 11z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>'; document.body.appendChild(d);
 addEventListener('mousemove', e => { d.style.left = e.clientX - 3 + 'px'; d.style.top = e.clientY - 2 + 'px'; }, true); }; if (document.body) ini(); else addEventListener('DOMContentLoaded', ini); })()`;
const CARD_CSS = `
#vcard{position:fixed;inset:0;z-index:2147482000;background:radial-gradient(1200px 700px at 20% 15%,#17364f 0%,#0d1c2b 55%,#09131d 100%);color:#fff;
 font-family:Inter,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;display:flex;flex-direction:column;justify-content:center;padding:0 150px;opacity:1;transition:opacity .9s}
#vcard.off{opacity:0;pointer-events:none}
#vcard .k{font-size:22px;letter-spacing:.2em;font-weight:600;color:#cfd9e3;border-bottom:2px solid rgba(255,255,255,.25);display:inline-block;padding-bottom:6px;align-self:flex-start;margin-bottom:34px}
#vcard h1{margin:0;font-size:112px;line-height:1.02;font-weight:800;letter-spacing:-1px}
#vcard h1 em{font-style:normal;color:#f2894a}
#vcard p{margin:30px 0 0;font-size:34px;line-height:1.3;color:#d6e0ea;max-width:1100px}
#vcard small{display:block;margin-top:70px;font-size:22px;color:#9fb0c2;letter-spacing:.05em}
#vcard .url{position:absolute;right:150px;bottom:96px;background:#f2894a;color:#201108;font-weight:700;font-size:26px;padding:16px 34px;border-radius:14px}
#vcard ul{margin:34px 0 0;padding:0;list-style:none;font-size:34px;line-height:1.5;color:#e4ecf3}
#vcard li:before{content:'•';color:#f2894a;margin-right:18px}`;
const capa = `<div class="k">TOTAL CIVIL · PROGRAMAS DE ENGENHARIA</div><h1>Orçamento<br><em>de Obras V2</em></h1><p>Do modelo à proposta: bancos de preços, composições abertas, cotações, curvas A-B-C, desconto e exequibilidade.</p><small>EMOP · SINAPI · SCO-Rio</small><div class="url">totalcivil.com.br/orcamento2</div>`;
const fecho = `<div class="k">TOTAL CIVIL · ORÇAMENTO DE OBRAS V2</div><h1>Do modelo <em>à proposta</em></h1><ul><li>Modelos de obra prontos, com etapas e serviços usuais</li><li>Bancos EMOP, SINAPI e SCO-Rio, com e sem desoneração</li><li>Composições abertas até os insumos e cotações por quartis</li><li>Curvas A-B-C de serviços e de insumos</li><li>Desconto linear com exequibilidade e exportação em Excel, Word e P-D-F</li></ul><div class="url">totalcivil.com.br</div>`;

const legenda = (p, titulo, sub) => p.evaluate(([t, s, css]) => {
  let st = document.getElementById('vcap-st'); if (!st) { st = document.createElement('style'); st.id = 'vcap-st'; st.textContent = css + '#toast{display:none!important}'; document.head.appendChild(st); }
  let d = document.getElementById('vcap'); if (!d) { d = document.createElement('div'); d.id = 'vcap'; document.body.appendChild(d); }
  if (!t) { d.classList.remove('on'); return; }
  d.innerHTML = '<b></b><span></span>'; d.firstChild.textContent = t; d.lastChild.textContent = s || ''; d.lastChild.style.display = s ? 'block' : 'none';
  requestAnimationFrame(() => d.classList.add('on'));
}, [titulo, sub, CAP_CSS]);
const card = (p, html, off, fade) => p.evaluate(([h, css, off, fade]) => {
  let st = document.getElementById('vcard-st'); if (!st) { st = document.createElement('style'); st.id = 'vcard-st'; st.textContent = css; document.head.appendChild(st); }
  let d = document.getElementById('vcard'); if (!d) { d = document.createElement('div'); d.id = 'vcard'; document.body.appendChild(d); }
  if (h) { d.className = fade ? 'off' : ''; d.innerHTML = h; if (fade) setTimeout(() => { d.className = ''; }, 60); } if (off) d.className = 'off'; }, [html, CARD_CSS, off, fade]);

// ---------- ações ----------
const T = (p, txt) => p.locator('#v2Fer .v2-t:visible', { hasText: txt }).first();
const aba = async (p, a) => { await p.click(`#v2Abas [data-aba="${a}"]`); await p.waitForTimeout(500); };
const ir = async (p, loc, passos = 25) => { const bb = await loc.boundingBox(); if (bb) await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: passos }); };
const clicar = async (p, loc) => { await ir(p, loc); await p.waitForTimeout(250); await loc.click(); };
const digitar = async (p, loc, txt) => { await ir(p, loc); await loc.click(); await p.keyboard.press('Control+A'); await p.keyboard.type(String(txt), { delay: 110 }); await p.keyboard.press('Tab'); };
const modelo = async (p, bdi) => {
  await T(p, 'Modelos de obra').click(); await p.waitForTimeout(900); await p.getByText('Usar este modelo').first().click(); await p.waitForTimeout(2300);
  await p.mouse.click(1378, 68); await p.waitForTimeout(500);
  if (bdi) { await p.fill('#bdi', String(bdi)); await p.keyboard.press('Tab'); await p.waitForTimeout(600); }
};
const rolarOrc = (p, dy) => p.mouse.wheel(0, dy);

const cenas = {
  1: { setup: async p => { await abrir(p); await card(p, capa); },
    passos: [[7.0, p => card(p, '', true)], [8.5, p => legenda(p, 'Tudo em uma única tela', 'Bancos, modelos, cotações, composições, curvas A-B-C e desconto')],
      [11.5, async p => { for (const a of ['obra', 'bancos', 'planilha', 'cotar', 'crono']) { await ir(p, p.locator(`#v2Abas [data-aba="${a}"]`), 12); await p.waitForTimeout(350); } }],
      [15.5, p => legenda(p, '')]] },
  2: { setup: async p => { await abrir(p); },
    passos: [[0.4, async p => { await legenda(p, 'Bancos de preços', 'EMOP, SINAPI e SCO-Rio, juntos ou separados'); await ir(p, p.locator('#v2Abas [data-aba="bancos"]'), 20); await p.locator('#v2Abas [data-aba="bancos"]').click(); }],
      [3.2, async p => { await ir(p, p.locator('#btnFonteSinapi'), 20); await p.waitForTimeout(500); await ir(p, p.locator('#btnFonteSco'), 12); }],
      [6.0, async p => { await legenda(p, 'Sem ou com desoneração', 'Filtre o catálogo pelo tipo de preço'); await clicar(p, p.getByRole('button', { name: 'Com Desoneração' }).first()); await p.waitForTimeout(900); await clicar(p, p.getByRole('button', { name: 'Sem Desoneração' }).first()); }],
      [9.5, async p => { await legenda(p, 'Pesquisa por código ou descrição', 'Digite e o catálogo filtra na hora'); await digitar(p, p.locator('input[placeholder="Contém na Descrição"]'), 'alvenaria'); }],
      [14.0, async p => { await legenda(p, 'Um clique no +', 'O serviço entra na planilha'); await clicar(p, p.locator('#tbodyCat tr').first().locator('button').first()); }]] },
  3: { setup: async p => { await abrir(p); },
    passos: [[0.4, async p => { await legenda(p, 'Obra e BDI', 'Nome, local e data-base do orçamento'); await ir(p, p.locator('#v2Abas [data-aba="obra"]'), 20); await p.locator('#v2Abas [data-aba="obra"]').click(); }],
      [2.2, async p => { await clicar(p, p.locator('input[placeholder^="Nome da obra"]')); await p.keyboard.type('Casa popular - Rua das Acácias', { delay: 70 }); }],
      [5.5, async p => { await clicar(p, p.locator('input[placeholder^="Endereco"]')); await p.keyboard.type('Rua das Acácias, 120 - Rio das Ostras/RJ', { delay: 55 }); }],
      [9.2, async p => { await clicar(p, p.locator('input[placeholder^="Data Base"]')); await p.keyboard.type('10/2026', { delay: 90 }); }],
      [11.2, async p => { await legenda(p, 'BDI principal', 'E até três BDIs diferentes, escolhidos linha a linha'); await digitar(p, p.locator('#bdi'), '25'); }]] },
  4: { setup: async p => { await abrir(p); },
    passos: [[0.4, async p => { await legenda(p, 'Modelos de obra', 'Casas, prédios, escolas, pavimentação, drenagem e mais'); await clicar(p, T(p, 'Modelos de obra')); }],
      [4.5, async p => { await clicar(p, p.getByRole('button', { name: /Pavimentação/ }).first()); }],
      [7.5, async p => { await clicar(p, p.getByRole('button', { name: /Escolas/ }).first()); }],
      [10.5, async p => { await clicar(p, p.getByRole('button', { name: /Residencial/ }).first()); await legenda(p, 'Escolha o porte e use o modelo', 'As etapas e os serviços usuais já vêm na planilha'); }],
      [13.2, async p => { await clicar(p, p.getByText('Usar este modelo').first()); }],
      [16.5, async p => { await p.mouse.click(1378, 68); await legenda(p, 'Modelo inserido', 'Agora é só preencher as quantidades'); }]] },
  5: { setup: async p => { await abrir(p); await modelo(p, 25); },
    passos: [[0.4, p => legenda(p, 'Quantidades e total', 'O total é recalculado na hora')],
      [1.5, async p => { const q = p.locator('#tbodyOrc input.qty'); await digitar(p, q.nth(0), '6'); }],
      [4.5, async p => { const q = p.locator('#tbodyOrc input.qty'); await digitar(p, q.nth(1), '180'); }],
      [7.5, async p => { const q = p.locator('#tbodyOrc input.qty'); await digitar(p, q.nth(2), '42'); }],
      [10.2, async p => { await legenda(p, 'Título, composição própria e posição', 'Insira em qualquer linha e misture insumos de bancos diferentes'); await ir(p, T(p, 'Criar composição'), 30); }],
      [13.2, async p => { await ir(p, p.locator('#v2cTot'), 30); }]] },
  6: { setup: async p => { await abrir(p); await modelo(p, 25); },
    passos: [[0.4, async p => { await legenda(p, 'Exibir todas as composições', 'Insumos, coeficientes e preços de cada item'); await clicar(p, T(p, 'Exibir todas')); }],
      [4.0, async p => { await p.mouse.move(1380, 700, { steps: 15 }); await rolarOrc(p, 320); }],
      [7.0, async p => { await legenda(p, 'Abrir todos os níveis até os insumos', 'Composições auxiliares também ficam abertas'); await clicar(p, p.getByText('Abrir todos os níveis até os insumos').first()); }],
      [11.0, async p => { await p.mouse.move(1380, 700, { steps: 10 }); await rolarOrc(p, 420); }],
      [15.0, p => legenda(p, 'Nada de caixa-preta', 'Cada preço pode ser conferido')]] },
  7: { setup: async p => { await abrir(p); await modelo(p, 25); await aba(p, 'cotar'); },
    passos: [[0.4, async p => { await legenda(p, 'Cotação por quartis', 'Saneamento da pesquisa de preços, com quartis ou Manual do STJ'); await clicar(p, T(p, 'Cotação por quartis')); }],
      [3.5, async p => { const pr = ['118,50', '124,90', '121,00', '131,40', '119,80']; const fo = ['Casa A Materiais', 'Ata 012/2026', 'Loja Central', 'Distribuidora Sul', 'Contrato 044/2025'];
        for (let i = 0; i < 5; i++) { await clicar(p, p.locator('input[placeholder="R$ 0,00"]').nth(i)); await p.keyboard.type(pr[i], { delay: 60 }); await p.keyboard.press('Tab'); await p.keyboard.type(fo[i], { delay: 18 }); } }],
      [11.5, async p => { await legenda(p, 'Preço de referência', 'Média saneada, mediana e menor preço válido'); await clicar(p, p.getByText('Calcular Cotação')); }],
      [15.5, async p => { await p.mouse.move(960, 640, { steps: 20 }); }]] },
  8: { setup: async p => { await abrir(p); await modelo(p, 25); await aba(p, 'cotar'); },
    passos: [[0.4, async p => { await legenda(p, 'Curva A-B-C de serviços', 'Classes A, B e C com percentual e acumulado'); await clicar(p, T(p, 'ABC de serviços')); }],
      [5.0, async p => { await p.mouse.move(960, 600, { steps: 20 }); await p.mouse.wheel(0, 350); }],
      [8.0, async p => { await legenda(p, 'Sem BDI ou com BDI', 'Os valores da curva acompanham a sua escolha'); await clicar(p, p.locator('#btnAbcComBdi')); await p.waitForTimeout(700); }],
      [10.5, async p => { await legenda(p, 'Curva A-B-C de insumos', 'Os insumos das composições, do mais ao menos relevante'); await clicar(p, p.locator('#tabInsumos')); }],
      [14.5, async p => { await p.mouse.move(960, 600, { steps: 15 }); await p.mouse.wheel(0, 350); }]] },
  9: { setup: async p => { await abrir(p); await modelo(p, 25); await aba(p, 'mais');
      await p.evaluate(() => { const st = document.createElement('style'); st.textContent = '#dlRes .alerta{display:none!important}'; document.head.appendChild(st); }); },
    passos: [[0.4, async p => { await legenda(p, 'Desconto Linear', 'Valor total desejado ou percentual de desconto'); await clicar(p, T(p, 'Desconto Linear')); }],
      [4.0, async p => { await clicar(p, p.getByText('Percentual de desconto (%)').first()); await clicar(p, p.locator('#dlPerc')); await p.keyboard.type('8', { delay: 150 }); }],
      [7.0, async p => { await clicar(p, p.getByText('🧮 Calcular').first()); }],
      [11.0, async p => { await legenda(p, 'Exequibilidade das composições', 'Mão de obra mantém o preço e muda a produtividade; insumos com preço único'); await p.mouse.move(960, 640, { steps: 15 }); }],
      [16.0, async p => { await clicar(p, p.getByText('👁 Abrir planilha e composições com desconto').first()); }],
      [20.0, async p => { await legenda(p, 'Sem diferença de centavos', 'Valores truncados em duas casas, igual na planilha e nas composições'); }]] },
  10: { setup: async p => { await abrir(p); await modelo(p, 25); await aba(p, 'crono'); },
    passos: [[0.4, async p => { await legenda(p, 'Cronograma físico-financeiro', 'Gerado a partir do orçamento'); await clicar(p, T(p, 'Cronograma físico-financeiro')); }],
      [4.5, async p => { await p.mouse.move(960, 600, { steps: 20 }); }],
      [8.0, async p => { await p.getByRole('button', { name: /Fechar/ }).last().click(); await p.waitForTimeout(500); await aba(p, 'exportar'); await legenda(p, 'Excel, Word e P-D-F', 'Com ou sem composições, e com o cabeçalho da empresa'); await ir(p, p.locator('#v2Fer .v2-t:visible').nth(0), 20); }],
      [11.0, async p => { await ir(p, p.locator('#v2Fer .v2-t:visible').nth(1), 15); await p.waitForTimeout(500); await ir(p, p.locator('#v2Fer .v2-t:visible').nth(2), 10); }],
      [13.5, async p => { await legenda(p, 'Histórico de versões e backup', 'O orçamento fica protegido'); await aba(p, 'obra'); await ir(p, p.locator('#v2Fer .v2-t:visible').nth(1), 20); }]] },
  12: { setup: async p => { await abrir(p); },
    passos: [[0.4, async p => { await legenda(p, 'Bancos sempre atualizados', 'Sinapi e S-C-O mensais já vêm no programa'); await ir(p, p.locator('#v2Abas [data-aba="bancos"]'), 20); await p.locator('#v2Abas [data-aba="bancos"]').click(); }],
      [4.0, async p => { await ir(p, p.locator('#selMesSinapi'), 30); await p.waitForTimeout(500); await ir(p, p.locator('#selMesSco'), 20); }],
      [9.0, async p => { await legenda(p, 'Importar o arquivo oficial', 'Sinapi (XLSX mensal) e SCO (onerado ou desonerado)'); await ir(p, p.getByText('Atualizar SINAPI (XLSX oficial mensal)').first(), 25); await p.waitForTimeout(900); await ir(p, p.getByText('Atualizar SCO (mensal)').first(), 25); }],
      [15.5, async p => { await legenda(p, 'EMOP: importe a sua assinatura', 'Arquivos DBF ou XLSX do mês, usados no lugar dos embutidos'); await ir(p, p.getByText('Atualizar EMOP (XLSX ou DBF)').first(), 30); }],
      [22.0, async p => { await ir(p, p.getByText('Usar SINAPI embutido').first(), 25); }]] },
  11: { setup: async p => { await abrir(p); await card(p, fecho); }, passos: [[0.3, async p => { await p.mouse.move(960, 800); }]] },
};
module.exports = { cenas, AUD };
if (require.main === module) (async () => {
  const n = +process.argv[2], dur = +(process.argv[3] || (AUD[n] + LEAD + TAIL)); const cena = cenas[n];
  const rec = `/home/claude/video/rec/s${String(n).padStart(2, '0')}`; fs.rmSync(rec, { recursive: true, force: true }); fs.mkdirSync(rec, { recursive: true });
  const b = await launch(); const c = await newCtx(b, rec); const p = await c.newPage(); p.setDefaultTimeout(20000); const tp = Date.now();
  p.on('pageerror', e => console.log('ERR', e.message.slice(0, 120))); p.on('dialog', d => d.accept().catch(() => {}));
  await p.addInitScript(CURSOR);
  await p.addInitScript(() => addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '#toast{display:none!important}'; document.head.appendChild(st); }));
  await cena.setup(p); await p.mouse.move(960, 900);
  const T0 = Date.now(); const off = (T0 - tp) / 1000;
  for (const [t, fn] of cena.passos) { const w = T0 + t * 1000 - Date.now(); if (w > 0) await p.waitForTimeout(w); await fn(p).catch(e => console.log('passo falhou', t, e.message.split('\n')[0].slice(0, 110))); }
  const w = T0 + dur * 1000 + 600 - Date.now(); if (w > 0) await p.waitForTimeout(w);
  const vp = await p.video().path(); await c.close(); await b.close();
  const out = `/home/claude/video/cenas/s${String(n).padStart(2, '0')}`; fs.mkdirSync('/home/claude/video/cenas', { recursive: true });
  execSync(`ffmpeg -v error -y -ss ${off.toFixed(2)} -i ${vp} -t ${dur.toFixed(3)} -vf "fps=30,format=yuv420p" -c:v libx264 -crf 18 -preset veryfast -pix_fmt yuv420p ${out}.tmp.mp4 && mv ${out}.tmp.mp4 ${out}.mp4`);
  console.log('cena', n, 'ok', dur.toFixed(1), 'off', off.toFixed(1));
})();
