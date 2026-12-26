#!/usr/bin/env python3
"""EQUIPE-01: testa a conferência da equipe com arquivos feitos aqui, com erros plantados. Uso: python3 scripts/assistente/t-equipe.py"""
import http.server, threading, functools, pathlib, sys, tempfile, openpyxl
from decimal import Decimal as D, ROUND_DOWN
from playwright.sync_api import sync_playwright
RAIZ = pathlib.Path(__file__).resolve().parents[2]; T = pathlib.Path(tempfile.mkdtemp()); falhas = []
def ok(c, t): print(('✓ ' if c else '✗ ') + t); c or falhas.append(t)

def planilha(nome, erros, formulas=False):
    wb = openpyxl.Workbook(); w = wb.active; w.title = 'Orçamento'
    w.append(['PREFEITURA', None]); w.append(['ITEM', 'CÓDIGO', 'DESCRIÇÃO DOS SERVIÇOS', 'UN', 'QUANT.', 'PREÇO UNIT. S/ BDI', 'PREÇO UNIT. C/ BDI', 'TOTAL S/ BDI', 'TOTAL C/ BDI'])
    its = [('1', None, 'SERVIÇOS PRELIMINARES'), ('1.1', 'A1', 'Placa de obra', 'M2', '6', '412.37'), ('1.2', 'A2', 'Barracão', 'M2', '12.5', '689.91'),
           ('2', None, 'PAVIMENTAÇÃO'), ('2.1', 'B1', 'CBUQ', 'T', '183.75', '587.33'), ('2.2', 'B2', 'Imprimação', 'M2', '1531.27', '8.49'), ('2.3', 'B3', 'Tampão', 'UN', '4', '655.10')]
    q2 = lambda x: x.quantize(D('0.01'), ROUND_DOWN); soma = [D(0), D(0)]; etapas = {}; lin = 3; cel = {}
    for t in its:
        if t[1] is None: w.append([t[0], None, t[2]]); etapas[t[0]] = [lin, D(0), D(0)]; lin += 1; continue
        q, u = D(t[4]), D(t[5]); b = q2(u * D('1.2288')); s1, s2 = q2(q * u), q2(q * b)
        w.append([t[0], t[1], t[2], t[3], float(q), float(u), float(b), f'=TRUNC(E{lin}*F{lin},2)' if formulas else float(s1), float(s2)])
        soma[0] += s1; soma[1] += s2; e = etapas[t[0][0]]; e[1] += s1; e[2] += s2; cel[t[0]] = (lin, s1, s2); lin += 1
    for l, a, b in etapas.values(): w.cell(l, 8, float(a)); w.cell(l, 9, float(b))
    w.append([None, None, 'TOTAL GERAL', None, None, None, None, float(soma[0]), float(soma[1])]); cel['T'] = (lin, soma[0], soma[1])
    if erros:
        w.cell(cel['2.1'][0], 9, float(cel['2.1'][2] + D('100'))); w.cell(cel['T'][0], 9, float(soma[1] + D('0.07'))); w.cell(cel['2.3'][0], 5, 4.5); w.cell(cel['2.3'][0], 8, 2947.95)
        w.cell(cel['2.3'][0], 9, float(q2(D('4.5') * D(str(w.cell(cel['2.3'][0], 7).value))))); w.cell(cel['1.1'][0], 4, 'VB')
    w['A1'].font = openpyxl.styles.Font(bold=True, color='FF0000'); wb.save(T / nome); return cel, soma

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
sv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(RAIZ))); threading.Thread(target=sv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 780}, accept_downloads=True); fora = []
    pg.on('request', lambda r: '127.0.0.1' in r.url or r.url.startswith(('blob:', 'data:')) or fora.append(r.url))
    pg.route('**/zz.html', lambda r: r.fulfill(content_type='text/html', body='<!doctype html><meta charset=utf-8><body><script src="/assistente.js" data-programa="orcamento2" data-base="orcamento" data-evento="tela"></script>'))
    pg.goto(f'http://127.0.0.1:{sv.server_port}/zz.html'); pg.wait_for_function('!!window.TCAssist'); pg.evaluate('TCAssist.abrir()')
    def manda(arq):
        pg.evaluate("document.querySelector('[data-eq]').click()"); pg.locator('.tca-ia input[type=file]').last.set_input_files(str(arq)); pg.wait_for_function("/Conferência da equipe|⚠ Não/.test([].slice.call(document.querySelectorAll('.tca-ia')).pop().innerText)", timeout=20000)
        return pg.locator('.tca-ia').last.inner_text()
    planilha('certa.xlsx', False); t = manda(T / 'certa.xlsx'); ok('Nenhum erro encontrado' in t and '5 itens' in t, 'planilha certa: nada apontado'); 'Nenhum' in t or print(t)
    cel, soma = planilha('errada.xlsx', True); t = manda(T / 'errada.xlsx'); print(t[:1800])
    ok('Total do item errado: 2.1' in t and 'diferença R$ 100,00' in t, 'acha total de item errado'); ok('Total geral não fecha' in t, 'acha total geral errado')
    ok('Quantidade quebrada' in t, 'acha UN quebrada'); ok('Súmula TCU 258' in t, 'acha verba com a súmula')
    with pg.expect_download() as d: pg.locator('[data-r=x]').last.click()
    d.value.save_as(T / 'c.xlsx'); w = openpyxl.load_workbook(T / 'c.xlsx').active
    ok(abs(w.cell(cel['2.1'][0], 9).value - float(cel['2.1'][2])) < 1e-6, 'cópia corrigida: item 2.1 certo'); ok(w['A1'].font.b and w['A1'].font.color.rgb == 'FFFF0000' or w['A1'].font.color.rgb == '00FF0000', 'cópia corrigida: formatação mantida')
    s = sum(D(str(w.cell(l, 9).value)) for k, (l, *_ ) in cel.items() if k != 'T'); ok(D(str(w.cell(cel['T'][0], 9).value)) == s, f'cópia corrigida: total = soma ({s})')
    ok('Nenhum' in manda(T / 'c.xlsx') or 'Total' not in pg.locator('.tca-ia').last.inner_text().replace('Total do', 'Total do'), 'cópia corrigida: conferida de novo sem erro de conta')
    with pg.expect_download() as d: pg.locator('[data-r=h]').last.click()
    d.value.save_as(T / 'r.html'); ok('Relatório de conferência' in (T / 'r.html').read_text('utf8'), 'relatório baixado')
    import docx; dx = docx.Document()
    for l in ['Nos termos da Lei nº 8.666/93, a dispensa do art. 75 tem limite de R$ 125.451,15 para obras.', 'Área: 2,00 x 3,50 = 7,00 m². Volume: 7,00 x 0,15 = 1,50 m³. Perímetro: 2 x (2,00 + 3,50) = 11,00 m.',
              'Valor global de R$ 528.340,20 (quinhentos e vinte e oito mil, trezentos e quarenta reais e vinte centavos).', 'Sinal de R$ 1.234,56 (um mil, duzentos e trinta e quatro reais e cinquenta e cinco centavos).', 'O valor total da obra é de R$ 528.430,20.', 'Concreto conforme NBR 6118:2014.', 'Responsável: [[nome]]']: dx.add_paragraph(l)
    dx.save(T / 'memo.docx'); t = manda(T / 'memo.docx'); print(t)
    for x, n in [('Lei 8.666/1993 está revogada', 'lei revogada'), ('Limite de dispensa de outro ano', 'limite de dispensa antigo'), ('7,00 x 0,15 = 1,05, mas está 1,50', 'conta errada da memória'), ('cinquenta e seis centavos', 'extenso errado'), ('valores globais diferentes', 'valores diferentes'), ('cita a de 2014', 'norma antiga'), ('campo destacado', 'campo sem preencher')]: ok(x in t, 'documento: ' + n)
    ok('3 contas' in t and t.count('Conta errada') == 1 and t.count('por extenso não') == 1, 'documento: não acusa o que está certo')
    ok(not [u for u in fora if 'gstatic' not in u], 'nada enviado para fora do aparelho ' + str(fora[:2]))
    ex = pg.evaluate("[100,1,210000,100000000,150000000,100100,123456789,200000].map(TCEquipe.extenso)"); print(ex)
    pg.evaluate("document.querySelector('[data-eq]').click()"); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/eq/a.png'); manda(T / 'errada.xlsx'); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/eq/b.png')
    b.close()
print(f'\n{len(falhas)} falha(s)'); sys.exit(1 if falhas else 0)
