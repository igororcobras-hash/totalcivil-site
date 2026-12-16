// Grava as cenas da Aula 1 (Orçamento de Obras V2). Uso: node record.js [n1 n2 ...]
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const S = require('./setup.js');
const DIR = '/home/claude/video';
const durAudio = n => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `${DIR}/audio/cena${String(n).padStart(2, '0')}.mp3`]).toString());

const CSS = `
#vcap{position:fixed;left:50%;bottom:46px;transform:translateX(-50%);z-index:2147483000;min-width:520px;max-width:1300px;padding:16px 36px 18px;border-radius:18px;
 background:rgba(18,32,46,.95);color:#fff;text-align:center;font-family:Inter,system-ui,'Segoe UI',Roboto,Arial,sans-serif;box-shadow:0 10px 36px rgba(0,0,0,.45);opacity:0;transition:opacity .25s}
#vcap.on{opacity:1}
#vcap b{display:block;font-size:34px;font-weight:700;line-height:1.2}
#vcap span{display:block;margin-top:4px;font-size:23px;color:#c9d6e2;line-height:1.25}
#vcur{position:fixed;left:0;top:0;width:30px;height:30px;z-index:2147483600;pointer-events:none;transform:translate(-3px,-2px);transition:none}
#vcur.clk::after{content:'';position:absolute;left:-14px;top:-14px;width:30px;height:30px;border-radius:50%;border:3px solid #f2894a;animation:vclk .45s ease-out}
@keyframes vclk{from{transform:scale(.3);opacity:1}to{transform:scale(1.4);opacity:0}}
#vesp{position:fixed;left:14px;top:372px;width:830px;max-height:500px;overflow:hidden;z-index:2147482000;background:#0f1b2a;color:#e6eef6;border-radius:14px;
 box-shadow:0 12px 40px rgba(0,0,0,.5);font-family:Inter,system-ui,'Segoe UI',Arial,sans-serif;opacity:0;transition:opacity .3s}
#vesp.on{opacity:1}
#vesp h4{margin:0;padding:12px 18px;background:#f2894a;color:#14181b;font-size:19px;border-radius:14px 14px 0 0}
#vesp pre{margin:0;padding:14px 18px;white-space:pre-wrap;font:15.5px/1.45 Inter,system-ui,Arial,sans-serif}
#vesp mark{background:#7f1d1d;color:#fff;padding:0 3px;border-radius:3px}
#vesp em{font-style:normal;background:#14532d;color:#fff;padding:0 3px;border-radius:3px}
#toast{display:none!important}`;

async function prep(p) {
  await p.evaluate(css => {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const c = document.createElement('div'); c.id = 'vcur';
    c.innerHTML = '<svg width="30" height="30" viewBox="0 0 24 24"><path d="M3 2l7 19 2.6-7.4L20 11z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    document.body.appendChild(c);
    document.addEventListener('mousemove', e => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    document.addEventListener('mousedown', () => { c.classList.remove('clk'); void c.offsetWidth; c.classList.add('clk'); }, true);
  }, CSS);
  await p.mouse.move(1380, 560);
}
const legenda = (p, t, s) => p.evaluate(([t, s]) => {
  let d = document.getElementById('vcap'); if (!d) { d = document.createElement('div'); d.id = 'vcap'; document.body.appendChild(d); }
  d.innerHTML = '<b></b><span></span>'; d.firstChild.textContent = t; d.lastChild.textContent = s || ''; d.classList.add('on');
}, [t, s]);
// painel com a saída real das conferências do Especialista do V2 (window.orc2Especialista)
const painel = (p, fn, titulo, linhasMax) => p.evaluate(([fn, titulo, lm]) => {
  let d = document.getElementById('vesp'); if (!d) { d = document.createElement('div'); d.id = 'vesp'; d.innerHTML = '<h4></h4><pre></pre>'; document.body.appendChild(d); }
  if (!fn) { d.classList.remove('on'); return; }
  let txt = window.orc2Especialista[fn]();
  txt = txt.split('\n').slice(0, lm || 99).join('\n');
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  let h = esc(txt).replace(/(FORA de todas as faixas[^.]*|ERRO[^:]*|Data-base do orçamento não informada|abaixo de 75 %[^)]*\)|abaixo de 85 %[^)]*\))/g, '<mark>$1</mark>')
    .replace(/(dentro da faixa de [^.]*|conferido linha a linha[^.]*\.\d\d)/g, '<em>$1</em>');
  d.querySelector('h4').textContent = titulo || 'Especialista em Orçamento · conferência automática';
  d.querySelector('pre').innerHTML = h; d.classList.add('on');
}, [fn, titulo, linhasMax]);

async function mover(p, alvo, ms = 900) {
  const box = typeof alvo === 'string' ? await (await p.$(alvo)).boundingBox() : alvo;
  const x = box.x + (box.width || 0) / 2, y = box.y + (box.height || 0) / 2;
  await p.mouse.move(x, y, { steps: Math.max(8, Math.round(ms / 25)) });
  return { x, y };
}
async function clicar(p, alvo, ms) { const c = await mover(p, alvo, ms); await p.waitForTimeout(200); await p.mouse.click(c.x, c.y); }
async function digitar(p, alvo, txt, limpar = true) {
  await clicar(p, alvo);
  if (limpar) { await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace'); }
  await p.keyboard.type(txt, { delay: 70 });
}
const linha = (p, i) => p.$(`#tbodyOrc tr[data-orc-idx="${i}"]`);
const ate = async (p, t0, s) => { const w = t0 + s * 1000 - Date.now(); if (w > 0) await p.waitForTimeout(w); };

const BDI = async (p, v) => p.evaluate(v => { const b = document.getElementById('bdiPrincipal'); b.value = v; b.dispatchEvent(new Event('input', { bubbles: true })); b.dispatchEvent(new Event('change', { bubbles: true })); }, String(v));

const CENAS = {
  1: { opts: {}, run: async (p, T) => {
    await legenda(p, 'Os 10 erros que mais reprovam orçamentos de obras', 'Fiscobras 2025 · TCU: indício de irregularidade grave em 15 de 25 obras');
    await ate(p, T, 2); await mover(p, { x: 1200, y: 420 }, 1500);
    await ate(p, T, 6); await mover(p, { x: 1500, y: 620 }, 2500);
    await ate(p, T, 11); await mover(p, { x: 1640, y: 1028 }, 2000);
  } },
  2: { opts: {}, run: async (p, T) => {
    await legenda(p, 'Erro 1 — Quantidade sem memória de cálculo', 'TCU: quantitativos errados no hospital de Queimados/RJ = mais de R$ 9 milhões de sobrepreço');
    const tr = await linha(p, 6); const b = await tr.$('.mc-btn');
    await ate(p, T, 3); await mover(p, await (await tr.$('input.qty')).boundingBox(), 1400);
    await ate(p, T, 11.5); await clicar(p, await b.boundingBox(), 700);
    await ate(p, T, 15); const chip = await p.$('text=Linear: C'); if (chip) await clicar(p, await chip.boundingBox(), 900);
    await p.waitForTimeout(700); const vv = await p.evaluate(() => { const a = document.activeElement; return a && a.tagName === 'INPUT'; }); if (vv) { await p.keyboard.press('Control+A'); await p.keyboard.type('360', { delay: 120 }); }
  } },
  3: { opts: {}, run: async (p, T) => {
    await legenda(p, 'Erro 2 — Projeto básico deficiente', 'É o 1º achado do Fiscobras · confira levantamento, sondagem e pranchas na mesma revisão');
    await ate(p, T, 3); await mover(p, { x: 1300, y: 600 }, 1500);
    await ate(p, T, 10.5); await clicar(p, '#localObra'); await p.keyboard.press('End');
    await p.keyboard.type(' · Projeto rev. 03 (pranchas 01 a 12, sondagem SP-01 a SP-04)', { delay: 55 });
  } },
  4: { opts: {}, run: async (p, T) => {
    await legenda(p, 'Erro 3 — Preço acima da referência', 'Lei 14.133, art. 23: custo ≤ mediana do SINAPI · tabela própria (EMOP, SCO) só sem recurso federal (§ 3º)');
    await ate(p, T, 9); await mover(p, '#btnFonteSinapi', 1200);
    await ate(p, T, 11); await mover(p, '#btnFonteEmop', 600); await mover(p, '#btnFonteSco', 900);
    await ate(p, T, 13.5); const f = await p.$('input[placeholder="Contém na Descrição"]'); await digitar(p, await f.boundingBox(), 'passeio em piso intertravado');
    await p.keyboard.press('Enter');
    await ate(p, T, 18.5); await mover(p, { x: 100, y: 445 }, 1200);
  } },
  5: { opts: { bdi: 30 }, run: async (p, T) => {
    await legenda(p, 'Erro 4 — BDI fora da faixa do TCU', 'Acórdão 2.622/2013 · IRPJ e CSLL não entram (Súmula TCU 254)');
    await ate(p, T, 2); await mover(p, '#bdiPrincipal', 1200); await painel(p, 'bdiTcu');
    await ate(p, T, 14); await digitar(p, '#bdiPrincipal', '22.88');
    await BDI(p, '22.88'); await p.waitForTimeout(300); await painel(p, 'bdiTcu');
  } },
  6: { opts: {}, run: async (p, T) => {
    await legenda(p, 'Erro 5 — Administração local no BDI ou em verba', 'Vai na planilha, com composição, e é medida pela execução financeira');
    const tr = await linha(p, 2);
    await ate(p, T, 3); await mover(p, await tr.boundingBox(), 1500);
    await ate(p, T, 9); await painel(p, 'adminLocal', null, 9);
    await ate(p, T, 17); await mover(p, { x: 430, y: 690 }, 1500);
  } },
  7: { opts: {}, run: async (p, T) => {
    await legenda(p, 'Erro 6 — Misturar onerado e desonerado', 'CPRB no BDI desonerado: 2,70 % em 2026 · 1,80 % em 2027 · fim em 2028');
    await ate(p, T, 4); await mover(p, { x: 1700, y: 28 }, 1500);
    await ate(p, T, 14); await clicar(p, '#btnFiltroSem', 1200);
    await ate(p, T, 16.5); await clicar(p, '#btnFiltroCom', 800);
    await ate(p, T, 19.5); await mover(p, '#btnCompararOnera', 1000);
  } },
  8: { opts: {}, run: async (p, T) => {
    await legenda(p, 'Erro 7 — Pesquisa de mercado com uma cotação só', 'Cotação Quartis: 4 a 8 preços, outliers fora, média ou mediana pelo coeficiente de variação');
    await ate(p, T, 2.5); await clicar(p, 'text=📈 Cotação Quartis', 900);
    await p.waitForTimeout(500);
    const ins = await p.$$('#modalQuartil input[placeholder="R$ 0,00"]');
    const vals = ['80,00', '85,00', '88,00', '90,00', '210,00'];
    for (let i = 0; i < Math.min(5, ins.length); i++) { await digitar(p, await ins[i].boundingBox(), vals[i]); }
    await ate(p, T, 12.5); const calc = await p.$('#modalQuartil >> text=Calcular Cotação'); if (calc) await clicar(p, await calc.boundingBox(), 900);
    await ate(p, T, 15); await mover(p, { x: 960, y: 760 }, 1500);
  } },
  9: { opts: { db: '' }, run: async (p, T) => {
    await legenda(p, 'Erro 8 — Data-base misturada ou sem data-base', 'Lei 14.133, art. 25, § 7º: o reajuste conta da data-base do orçamento');
    await painel(p, 'conferir', null, 4);
    await ate(p, T, 6.5); await digitar(p, '#dataBaseEMOP', '10/2026');
    await ate(p, T, 9.5); await painel(p, 'conferir', null, 9);
  } },
  10: { opts: {}, run: async (p, T) => {
    await legenda(p, 'Erro 9 — Erro de conta e arredondamento', 'Um critério só, do início ao fim: truncar em 2 casas');
    await ate(p, T, 3); await mover(p, '#calcModo', 1200);
    await ate(p, T, 6); await mover(p, '#calcCasas', 700);
    await ate(p, T, 8); await painel(p, 'conferir', null, 9);
    await ate(p, T, 10); await mover(p, { x: 1640, y: 1028 }, 1800);
  } },
  11: { opts: {}, run: async (p, T) => {
    await legenda(p, 'Erro 10 — Jogo de planilha e proposta abaixo de 75 %', 'Confira primeiro os itens A da Curva ABC · art. 59, §§ 4º e 5º');
    await ate(p, T, 6); await clicar(p, 'text=📊 ABC Códigos', 1000);
    await ate(p, T, 13); await p.evaluate(() => { try { fecharABC(); } catch (e) {} });
    await painel(p, 'limites', null, 3);
    await ate(p, T, 15); await mover(p, { x: 420, y: 520 }, 1500);
  } },
  12: { opts: {}, run: async (p, T) => {
    await legenda(p, 'Aula 1 — apostila com regras, exemplos e checklist', 'Orçamento de Obras V2 · totalcivil.com.br');
    await ate(p, T, 2); await mover(p, { x: 1300, y: 560 }, 2500);
  } },
};

(async () => {
  const lista = process.argv.slice(2).map(Number); const ns = lista.length ? lista : Object.keys(CENAS).map(Number);
  fs.mkdirSync(`${DIR}/cenas`, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const n of ns) {
    const nn = String(n).padStart(2, '0'); const dur = durAudio(n) + 1.3;
    const rec = `${DIR}/rec/${nn}`; fs.rmSync(rec, { recursive: true, force: true });
    const t0 = Date.now();
    const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: rec, size: { width: 1920, height: 1080 } } });
    const p = await S.abrir(c, { bdi: 22.88, db: '10/2026', ...CENAS[n].opts });
    p.on('dialog', d => d.dismiss());
    await prep(p);
    if (CENAS[n].opts.bdi != null) await BDI(p, CENAS[n].opts.bdi);
    await p.waitForTimeout(300);
    const ini = (Date.now() - t0) / 1000; const T = Date.now();
    await CENAS[n].run(p, T);
    await ate(p, T, dur + 0.6);
    await p.screenshot({ path: `${DIR}/cenas/fim${nn}.png` });
    const vpath = await p.video().path(); await c.close();
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', ini.toFixed(2), '-i', vpath, '-t', dur.toFixed(2), '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-an', `${DIR}/cenas/s${nn}.mp4`]);
    console.log('cena', nn, 'dur', dur.toFixed(2), 'ini', ini.toFixed(2));
  }
  await b.close();
})();
