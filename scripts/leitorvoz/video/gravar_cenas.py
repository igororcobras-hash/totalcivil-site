import json, sys, threading, http.server, socketserver, functools, subprocess, os, shutil
from playwright.sync_api import sync_playwright
ROOT='/home/claude/totalcivil-site'; W='/home/claude/video-lv'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.TCPServer.allow_reuse_address=True
srv=socketserver.TCPServer(('127.0.0.1',8772),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
def dur(n): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'{W}/audio/cena{n:02d}.mp3']))
AUD={n:dur(n) for n in range(1,6)}
INIT="window.TC_LEITOR_SEM_LOGIN=true;localStorage.setItem('tc_lv_vel','1');(function(){const ss=window.speechSynthesis;const v=[{name:'Português Brasil',lang:'pt-BR',localService:true,default:true,voiceURI:'pt'}];ss.getVoices=()=>v;ss.speak=function(u){setTimeout(()=>{try{u.onend&&u.onend({})}catch(e){}},2600)};ss.cancel=function(){};ss.pause=function(){};ss.resume=function(){};window.SpeechSynthesisUtterance=function(t){this.text=t};})();"
CSS="""#vcap{position:fixed;left:50%;bottom:46px;transform:translateX(-50%);z-index:2147483000;min-width:520px;max-width:1300px;padding:16px 36px 18px;border-radius:18px;background:rgba(18,32,46,.94);color:#fff;text-align:center;font-family:Inter,system-ui,'Segoe UI',Arial,sans-serif;box-shadow:0 10px 36px rgba(0,0,0,.45);opacity:0;transition:opacity .45s}
#vcap.on{opacity:1}#vcap b{display:block;font-size:34px;font-weight:700;line-height:1.2}#vcap span{display:block;margin-top:4px;font-size:23px;color:#c9d6e2}
#toast,.toast{display:none!important}
#cur{position:fixed;z-index:2147483600;width:26px;height:26px;pointer-events:none;left:0;top:0;transition:left .5s,top .5s}
#cur:after{content:'';position:absolute;left:0;top:0;border-left:0 solid transparent;border-right:16px solid transparent;border-bottom:26px solid #f2894a;transform:rotate(-20deg);filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}"""
TEXTO=("Capítulo I\n\nO Leitor em Voz Alta lê para você qualquer documento. Basta abrir o arquivo e tocar em Ouvir, "
"enquanto você dirige, caminha ou descansa os olhos.\n\nA frase que está sendo lida fica destacada na tela. Você pode tocar em qualquer frase para continuar a partir dela. "
"Também dá para escolher outra voz e acelerar a leitura até três vezes.\n\nCapítulo II\n\nO programa lembra onde você parou em cada arquivo. Na próxima vez, a leitura continua do mesmo ponto. "
"É ideal para relatórios, normas, livros e artigos longos.\n\nSegundo parágrafo do capítulo, com mais algumas frases para a leitura continuar. Terceira frase de exemplo. Quarta frase de exemplo.")
def rota(r):
    u=r.request.url
    if '127.0.0.1' in u: return r.continue_()
    h={'access-control-allow-origin':'*'}
    if 'advancedsearch' in u:
        return r.fulfill(status=200,content_type='application/json',headers=h,body=json.dumps({'response':{'docs':[
          {'identifier':'fausto1','title':'Fausto','creator':'Goethe, Johann Wolfgang von','year':'1808'},
          {'identifier':'fausto2','title':'Fausto — Primeira parte','creator':'Goethe','year':'1912'},
          {'identifier':'fausto3','title':'Fausto (tradução comentada)','creator':'Goethe, J. W.','year':'1944'}]}}))
    if 'archive.org/metadata' in u:
        return r.fulfill(status=200,content_type='application/json',headers=h,body=json.dumps({'files':[{'name':'a_djvu.txt','format':'DjVuTXT','size':'4096'},{'name':'a.pdf','format':'Text PDF','size':'999'}]}))
    if 'gutendex' in u:
        return r.fulfill(status=200,content_type='application/json',headers=h,body=json.dumps({'results':[]}))
    return r.abort()
def cena(p,n,fn):
    d=AUD[n]+0.4+0.9
    ctx=p.new_context(viewport={'width':1920,'height':1080},record_video_dir=f'{W}/raw{n}',record_video_size={'width':1920,'height':1080})
    pg=ctx.new_page(); pg.add_init_script(INIT); pg.route('**/*',rota)
    fn(pg,d); pg.wait_for_timeout(600); ctx.close()
    v=[f for f in os.listdir(f'{W}/raw{n}') if f.endswith('.webm')][0]
    subprocess.check_call(['ffmpeg','-v','error','-y','-i',f'{W}/raw{n}/{v}','-ss','0.6','-t',f'{d:.2f}','-vf','fps=30,format=yuv420p','-c:v','libx264','-crf','18','-preset','veryfast',f'{W}/cenas/s{n:02d}.mp4'])
    shutil.rmtree(f'{W}/raw{n}')
def leg(pg,t,s=''):
    pg.evaluate("""([t,s,c])=>{let st=document.getElementById('vcap-st');if(!st){st=document.createElement('style');st.id='vcap-st';st.textContent=c;document.head.appendChild(st)}
    let d=document.getElementById('vcap');if(!d){d=document.createElement('div');d.id='vcap';document.body.appendChild(d)}d.innerHTML='<b></b><span></span>';d.firstChild.textContent=t;d.lastChild.textContent=s;requestAnimationFrame(()=>d.classList.add('on'))}""",[t,s,CSS])
def abre(pg):
    pg.goto('http://127.0.0.1:8772/leitorvoz/index.html'); pg.wait_for_timeout(1200)
    pg.evaluate("document.getElementById('rec-ov')&&document.getElementById('rec-ov').classList.remove('on')")
    pg.evaluate("(c)=>{const s=document.createElement('style');s.textContent=c;document.head.appendChild(s);const k=document.createElement('div');k.id='cur';document.body.appendChild(k)}",CSS)
def mover(pg,sel):
    b=pg.locator(sel).first.bounding_box(); pg.evaluate("([x,y])=>{const k=document.getElementById('cur');k.style.left=x+'px';k.style.top=y+'px'}",[b['x']+b['width']/2,b['y']+b['height']/2]); pg.wait_for_timeout(600)
def clica(pg,sel): mover(pg,sel); pg.click(sel); pg.wait_for_timeout(300)
CAPA="""<html><body style="margin:0;height:100vh;background:linear-gradient(135deg,#0b2236,#154a73);font-family:Inter,system-ui,Segoe UI,Arial;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
<div style="letter-spacing:6px;font-size:26px;color:#9fc3e0">TOTAL CIVIL · PROGRAMAS DE ENGENHARIA</div>
<div style="font-size:120px;font-weight:800;margin:30px 0 10px">Leitor em <span style="color:#f2894a">Voz Alta</span></div>
<div style="font-size:38px;color:#dbe8f3;max-width:1300px">Ouça PDFs, livros e documentos enquanto trabalha, dirige ou descansa</div>
<div style="margin-top:50px;background:#f2894a;color:#fff;font-size:34px;font-weight:700;padding:18px 48px;border-radius:50px">totalcivil.com.br/leitorvoz</div></body></html>"""
def c1(pg,d): pg.set_content(CAPA); pg.wait_for_timeout(int(d*1000))
def c2(pg,d):
    abre(pg); leg(pg,'Abra PDF ou Word, cole texto ou fotografe','A frase lida fica destacada na tela')
    clica(pg,'#b-colar'); pg.fill('#txt-colar',TEXTO); pg.wait_for_timeout(700); clica(pg,'#b-usar'); pg.wait_for_timeout(900)
    clica(pg,'#b-ouvir'); pg.wait_for_timeout(int((d-4.5)*1000))
def c3(pg,d):
    abre(pg); pg.evaluate("document.getElementById('txt-colar').value=arguments[0]" if False else "0")
    pg.click('#b-colar'); pg.fill('#txt-colar',TEXTO); pg.click('#b-usar'); pg.wait_for_timeout(800)
    leg(pg,'Escolha a voz e a velocidade','De 1x até 3x · toque numa frase para ouvir dela')
    vs=pg.locator('#vozes button'); 
    if vs.count()>1: clica(pg,'#vozes button:nth-child(2)')
    clica(pg,'#vel button[data-r="2"]'); pg.wait_for_timeout(800); clica(pg,'#vel button[data-r="3"]'); pg.wait_for_timeout(500)
    fr=pg.locator('#pagina .f, #pagina span[data-i]').nth(5)
    try: fr.scroll_into_view_if_needed(); mover(pg,'#pagina .f >> nth=5'); fr.click()
    except Exception: pass
    pg.wait_for_timeout(int(max(0.5,d-6)*1000))
def c4(pg,d):
    abre(pg); leg(pg,'Procure livros de domínio público','Título ou autor, até 5 palavras · ouça com um toque')
    clica(pg,'#b-livros'); pg.wait_for_timeout(500); mover(pg,'#liv-q'); pg.type('#liv-q','Fausto Goethe',delay=120); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    pg.wait_for_selector('#liv-res .li',timeout=8000); pg.wait_for_timeout(int(max(0.5,d-5)*1000))
def c5(pg,d):
    abre(pg); pg.click('#b-colar'); pg.fill('#txt-colar',TEXTO); pg.click('#b-usar'); pg.wait_for_timeout(600)
    leg(pg,'Tela cheia e continua de onde parou','Grátis para quem tem cadastro · totalcivil.com.br/leitorvoz')
    clica(pg,'#b-ouvir'); pg.wait_for_timeout(1000); clica(pg,'#tela-atalho'); pg.wait_for_timeout(int(max(0.5,d-5.5)*1000))
which=[int(x) for x in sys.argv[1:]] or [1,2,3,4,5]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for n,f in zip(range(1,6),[c1,c2,c3,c4,c5]):
        if n in which: cena(b,n,f); print('ok',n,round(AUD[n],1))
    b.close()
