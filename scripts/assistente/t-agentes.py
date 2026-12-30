#!/usr/bin/env python3
"""Robô de teste dos agentes do Total Civil (MAESTRO-01). Precisa: pip install playwright && playwright install chromium

python3 scripts/assistente/t-agentes.py                 abre cada programa (computador e celular), pergunta e confere o Maestro (IA simulada)
python3 scripts/assistente/t-agentes.py --residencial DIR   inclui o Projeto Residencial montado em DIR/index.html
python3 scripts/assistente/t-agentes.py --ao-vivo       confere o site publicado e a IA gratuita de verdade (precisa de internet livre)
"""
import functools, http.server, json, pathlib, sys, threading
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[2]
ARG = sys.argv[1:]
PROGS = {'drenagem': 'Agente de Drenagem', 'drenagem2': 'Agente de Drenagem V2', 'esgoto': 'Agente de Esgoto', 'pavimento': 'Agente de Pavimento Flexível',
         'intertravado': 'Agente de Intertravado', 'concreto': 'Agente de Estruturas', 'orcamento': 'Especialista em Orçamento', 'orcamento2': 'Especialista em Orçamento',
         'googleearth': 'Agente de Georreferenciamento', 'manutencao': 'Agente de Serviços Públicos', 'ocorrencias': 'Agente de Ocorrências', 'visitas': 'Agente de Vistoria',
         'residencial': 'Agente Residencial', 'leitor-ocr': 'Agente do Leitor de Texto', 'leitorvoz': 'Agente do Leitor em Voz Alta', 'ponte-solidaria': 'Guia da Ponte Solidária'}
# pergunta -> agente que o Maestro tem de chamar quando ela é feita dentro do Leitor em Voz Alta (None = nenhum)
ROTAS = [('Como dimensiono uma galeria de água de chuva?', 'drenagem2'), ('A tensão trativa não atende', 'esgoto'), ('Qual a espessura do asfalto com CBR 5?', 'pavimento'),
         ('Que areia de assentamento uso no paver?', 'intertravado'), ('A punção da sapata não passou', 'concreto'), ('Meu BDI está bom para a licitação?', 'orcamento2'),
         ('Como gero o KMZ das fotos?', 'googleearth'), ('Quantas toneladas para tapar buraco?', 'manutencao'), ('Como escrevo uma não conformidade no diário de obra?', 'visitas'),
         ('Onde pode ficar a fossa da casa?', 'residencial'), ('Tenho um PDF escaneado e quero o texto editável', 'leitor-ocr'), ('Por que não sai som?', None), ('Bom dia', None)]
# (programa aberto, pergunta, esperado): pergunta do próprio programa não pode sair dele; famílias não se chamam
DENTRO = [('drenagem', 'Por que a sarjeta está alagando?', None), ('orcamento', 'Meu BDI está bom?', None), ('drenagem', 'Quanto custa essa galeria no SINAPI?', 'orcamento2'), ('esgoto', 'Como evito alagamento por água de chuva?', 'drenagem2')]
falhas = []


def erro(onde, msg):
    falhas.append(f'{onde}: {msg}'); print(f'  ✗ {onde}: {msg}', flush=True)


# resposta simulada no formato da conversa entre agentes (CONVERSA-01)
EQUIPE = 'CONVERSA:\nAgente de Esgoto: a rede define as quantidades [1].\n**Especialista em Orçamento**: o BDI segue o tipo de obra [4].\n- Agente de Esgoto: concordo.\n**RESPOSTA ÚNICA:**\nFINAL-DA-EQUIPE do teste, com o BDI de redes [4].'


def local():
    dres = ARG[ARG.index('--residencial') + 1] if '--residencial' in ARG else None

    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(RAIZ)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{srv.server_port}'
    with sync_playwright() as p:
        b = p.chromium.launch()
        for prog, nome in PROGS.items():
            if prog == 'residencial' and not dres:
                print('- residencial: pulado (código em outro repositório; use --residencial DIR)'); continue
            for tela, tam in (('computador', (1280, 800)), ('celular', (390, 844))):
                pg = b.new_page(viewport={'width': tam[0], 'height': tam[1]}); errs, ped, ia = [], [], {'fora': False}
                pg.on('pageerror', lambda e: errs.append(str(e)[:160]))

                def rota(r):
                    u = r.request.url
                    if 'pollinations' in u:
                        ped.append(r.request.post_data or '')
                        if ia['fora']: return r.abort()
                        return r.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'choices': [{'message': {'content': EQUIPE if 'COMO RESPONDER' in ped[-1] else 'RESPOSTA-TESTE do agente [1].'}}]}))
                    if '/acesso-programa.js' in u: return r.fulfill(body='', content_type='text/javascript')
                    if prog == 'residencial' and u.split('?')[0].endswith('/residencial/index.html'): return r.fulfill(path=str(pathlib.Path(dres) / 'index.html'), content_type='text/html')
                    return r.continue_() if u.startswith(base) else r.abort()
                pg.route('**/*', rota)
                pg.add_init_script("window.__tcaEspera=1;try{localStorage.setItem('tc_amb','pc');localStorage.setItem('ps_mode','read')}catch(e){}" + ('window.TC_OFFLINE_APP=1;' if prog == 'ocorrencias' else ''))
                onde = f'{prog} ({tela})'
                try:
                    pg.goto(f"{base}/{'manutencao' if prog == 'ocorrencias' else prog}/index.html", timeout=120000, wait_until='domcontentloaded')
                    pg.wait_for_timeout(1500)
                    # telas de abertura e login: no site elas saem com o clique ou o login da pessoa
                    pg.evaluate("document.querySelectorAll('#login,#amb,#splash,#porta,#ambiente,#aviso-inicial,#authOverlay').forEach(e=>e.remove());document.dispatchEvent(new Event('tc-orc-pronto'))")
                    pg.wait_for_function('!!window.TCAssist', timeout=20000)
                    if prog == 'ponte-solidaria': pg.evaluate("document.documentElement.lang='pt-BR'")
                    if nome not in pg.inner_text('#tca-bt', timeout=5000) and pg.get_attribute('#tca-bt', 'aria-label') != nome: erro(onde, 'nome do botão errado')
                    # a página pode ter janela própria por cima (login simulado): clique direto no botão
                    if not pg.is_visible('#tca-bt'): erro(onde, 'botão não aparece')
                    pg.evaluate("document.getElementById('tca-bt').click()")

                    # abertura: texto curto, perguntas prontas e situação das atualizações
                    ab = pg.locator('.tca-abre').inner_text()
                    if 'Toque numa pergunta' not in ab or pg.locator('.tca-sug button').count() < 2: erro(onde, 'abertura sem perguntas prontas')
                    if prog != 'ponte-solidaria':
                        pg.evaluate("document.querySelector('[data-nov]').click()"); pg.wait_for_timeout(700)
                        u = pg.locator('.tca-ia').last.inner_text()
                        if 'Base do agente' not in u or (prog.startswith('orcamento') and 'SINAPI RJ' not in u): erro(onde, 'atualizações: ' + u[:90])

                    # BANCOS-04: só o administrador vê os botões de trazer o mês pelo navegador
                    if prog in ('orcamento2', 'esgoto'):
                        if pg.locator('.tca-tz').count(): erro(onde, 'usuário comum viu os botões de trazer banco')
                        pg.evaluate("window.TC_USUARIO={admin:true};document.querySelector('[data-nov]').click()"); pg.wait_for_timeout(700)
                        falta = pg.locator('.tca-ia').last.inner_text().count('ainda não entrou'); L = pg.locator('.tca-tz a').evaluate_all('e=>e.map(x=>x.href)')
                        if len(L) != 2 * falta or any(not (x.startswith('https://www.caixa.gov.br/Downloads/') or x.startswith('https://controladoria.prefeitura.rio/') or '/upload/main/bancos-entrada/' in x or '/orcamento/?sinapi=zip' in x or (prog.startswith('orcamento') and x.endswith('#'))) for x in L): erro(onde, f'botões de trazer banco: {falta} em falta, {L}')
                        pg.evaluate("window.TC_USUARIO={admin:false}")

                    def pergunta(q):
                        n = pg.locator('.tca-ia').count()
                        pg.evaluate('q=>TCAssist.perguntar(q)', q)
                        pg.wait_for_function("n=>{var e=document.querySelectorAll('.tca-ia');return e.length>n&&!/^(Pensando|Conferindo|Aguardando|Tentando)/.test(e[e.length-1].innerText)&&!/Conferindo com outra/.test(e[e.length-1].innerText)}", arg=n, timeout=30000)
                        pg.wait_for_timeout(150)
                        return pg.locator('.tca-ia').last.inner_text()
                    if prog == 'ponte-solidaria':
                        t = pergunta('Como faço uma doação?')
                        if 'Pix' not in t: erro(onde, 'não respondeu sobre doação')
                        if ped: erro(onde, 'enviou pergunta para fora do aparelho')
                    else:
                        t = pergunta('Como uso este programa?')
                        if 'RESPOSTA-TESTE' not in t: erro(onde, 'IA não respondeu: ' + t[:90])
                        if 'Trechos consultados' not in t: erro(onde, 'base não carregou')
                        ia['fora'] = True
                        t = pergunta('Como calculo a vazão pelo método racional?')
                        if 'Nenhuma IA respondeu' not in t or 'o que a base diz' not in t.lower(): erro(onde, 'sem IA não mostrou a base: ' + t[:90])
                        if 'método racional' not in t: erro(onde, 'não ofereceu o cálculo do método racional')
                        ia['fora'] = False
                        if tela == 'computador':
                            for a, q, esp in [(prog, q, e) for q, e in ROTAS] if prog == 'leitorvoz' else [x for x in DENTRO if x[0] == prog]:
                                r = pg.evaluate('q=>TCAssist.rota(q)', q); r = r and r['prog']
                                if r != esp: erro(onde, f'Maestro: "{q}" foi para {r}, esperado {esp}')
                            if prog == 'leitorvoz':
                                t = pergunta('A tensão trativa não atende')
                                if 'Agente de Esgoto' not in t: erro(onde, 'Maestro não chamou o Agente de Esgoto')
                                if 'trativa' not in ped[-1].lower().split('pergunta:')[0]: erro(onde, 'base do esgoto não foi junto')
                            if prog == 'esgoto':
                                n0 = len(ped); t = pergunta('Qual o BDI para orçar esta rede coletora de esgoto?')
                                u = ped[n0]
                                for x in ['COMO RESPONDER', 'do Agente de Esgoto:', 'do Especialista em Orçamento:']:
                                    if x not in u: erro(onde, 'conversa: faltou no pedido "' + x + '"')
                                for x in ['Resposta única da equipe', 'FINAL-DA-EQUIPE', 'Conversa da equipe (3)']:
                                    if x not in t: erro(onde, 'conversa: faltou na tela "' + x + '"')
                                if len(ped) - n0 > 2: erro(onde, 'conversa gastou mais de 2 chamadas de IA')
                                t = pergunta('Qual a melhor declividade para o coletor?')
                                pg.evaluate("()=>{var b=document.querySelectorAll('.tca-op');if(b.length)b[b.length-1].click()}")
                                ia['fora'] = True; t = pergunta('Devo usar tubo de PVC ou de concreto no orçamento do coletor de esgoto?')
                                if 'Nenhuma IA respondeu' not in t: erro(onde, 'conversa sem IA: ' + t[:90])
                                ia['fora'] = False
                    if errs: erro(onde, 'erro de página: ' + '; '.join(errs[:3]))
                except Exception as e:
                    erro(onde, str(e).split('\n')[0][:200])
                print(('✓ ' if not any(f.startswith(onde) for f in falhas) else '✗ ') + onde, flush=True)
                pg.close()
        b.close()
    srv.shutdown()


def ao_vivo():
    site = 'https://totalcivil.com.br'
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page()
        pg.goto(site + '/robots.txt', timeout=60000)
        for a in ['assistente.js', 'assistente-calculos.js', 'assistente-especialistas.js'] + [f'assistente-base/{x.stem}.js' for x in (RAIZ / 'assistente-base').glob('*.js')]:
            st = pg.evaluate("u=>fetch(u,{cache:'no-store'}).then(r=>r.status,e=>String(e))", '/' + a)
            print(a, st); st == 200 or erro('site no ar', f'{a} = {st}')
        # a mesma chamada que o agente faz, saindo do domínio do site (confere também o CORS)
        r = None
        for _ in range(3):
            r = pg.evaluate("""()=>fetch('https://text.pollinations.ai/openai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'openai',messages:[{role:'user',content:'Quanto é 12 x 12? Responda só o número. '+Date.now()}]})}).then(r=>r.text().then(t=>r.status+' '+t.slice(0,3000)),e=>'falhou '+e)""")
            if r.startswith('200'): break
            pg.wait_for_timeout(35000)
        print('IA gratuita:', r[:200]); (r.startswith('200') and '144' in r) or erro('IA gratuita', r[:160] + ' — os agentes seguem respondendo só com a base')
        b.close()


ao_vivo() if '--ao-vivo' in ARG else local()
print(f'\n{len(falhas)} falha(s)'); [print(' -', f) for f in falhas]
sys.exit(1 if falhas else 0)
