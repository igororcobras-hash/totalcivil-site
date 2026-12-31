import cv2, numpy as np, sys, subprocess
from PIL import Image, ImageDraw, ImageFont
from tempo import *
W,H,FPS=1080,1920,30; F=S='../fotos/'
P={n:cv2.imread(F+n+'_x4.png')[:2376].astype(np.float32)/255 for n in('noite','obra','cafe')}   # corta a linha preta do rodapé
IT='/usr/share/fonts/opentype/inter/Inter-%s.otf'
def ft(s,w='Bold'): return ImageFont.truetype(IT%w,s)
ez=lambda x:(lambda x:x*x*(3-2*x))(np.clip(x,0,1))
def cam(im,cx,cy,larg):            # recorte com centro (cx,cy) e largura em px da foto -> quadro; subpixel
    k=W/larg; h,w=im.shape[:2]; hh=H/k
    cx=np.clip(cx,larg/2,w-larg/2); cy=np.clip(cy,hh/2,h-hh/2)
    M=np.float32([[k,0,W/2-k*cx],[0,k,H/2-k*cy]]); return cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT),M
def over(img,rgba,a=1.):
    m=rgba[...,3:]*a; return img*(1-m)+rgba[...,:3]*m
def camada(fn):
    i=Image.new('RGBA',(W,H),(0,0,0,0)); fn(ImageDraw.Draw(i),i); a=np.array(i).astype(np.float32)/255; a=a[...,[2,1,0,3]]; return a
def sombra(t,r,a):                 # sombra suave atrás do texto
    m=cv2.GaussianBlur(t[...,3],(0,0),r)[...,None]*a; o=t.copy(); al=t[...,3:]; o[...,3:]=al+np.clip(m,0,1)*(1-al); o[...,:3]=t[...,:3]*al/np.maximum(o[...,3:],1e-4); return o
def cent(d,y,t,f,c,sp=0):
    if sp:
        w=sum(d.textlength(ch,font=f)+sp for ch in t)-sp; x=(W-w)/2
        for ch in t: d.text((x,y),ch,font=f,fill=c); x+=d.textlength(ch,font=f)+sp
    else: d.text(((W-d.textlength(t,font=f))/2,y),t,font=f,fill=c)
# ---- legendas
LEG=[['Toda obra começa\ndo mesmo jeito:','com alguém que\ndecide construir.'],
     ['E hoje começam 365 dias','para construir.'],
     ['Que em 2027 os seus projetos\nsaiam do papel,','as contas fechem\nde primeira,','e cada obra termine\nno prazo.'],
     ['E que não falte saúde,','segurança no canteiro','e um bom café.'],
     ['Feliz Ano Novo!','É o que deseja\no Total Civil.'],[]]
FAL=[[33,31],[52,15],[62,31,32],[23,22,17],[15,33],[]]   # letras faladas, para o tempo
caps=[]
for i,L in enumerate(LEG):
    t=VO[i]; tot=sum(FAL[i]) or 1
    for s,n in zip(L,FAL[i]):
        d=VD[i]*n/tot
        def fn(dr,im,s=s):
            f=ft(62); ls=s.split('\n'); y=1435-len(ls)*39
            for l in ls: cent(dr,y,l,f,(255,255,255,255)); y+=78
        caps.append((t-.08,t+d-.06,sombra(camada(fn),9,1.5))); t+=d
    if L: a,b,c=caps[-1]; caps[-1]=(a,b+.12,c)
yy=np.linspace(0,1,H,dtype=np.float32)[:,None,None]
GR=1-.62*ez((yy-.58)/.24)*(1-.25*ez((yy-.86)/.14))       # escurece embaixo, para a legenda
vx,vy=np.meshgrid(np.linspace(-1,1,W),np.linspace(-1,1,H)); VIG=(1-.24*np.clip((vx**2*.8+vy**2*.7),0,1.5)**1.5).astype(np.float32)[...,None]
# ---- cena 2: planta azul que vira obra
ob=P['obra']; g=cv2.cvtColor(ob,cv2.COLOR_BGR2GRAY); 
e=np.zeros_like(g)
for s,k in((1.2,3.2),(2.6,2.4)):
    b=cv2.GaussianBlur(g,(0,0),s); gx=cv2.Sobel(b,cv2.CV_32F,1,0);gy=cv2.Sobel(b,cv2.CV_32F,0,1); e=np.maximum(e,np.clip(np.hypot(gx,gy)*k*.55-.10,0,1))
gridm=np.zeros_like(g); 
for q in range(0,1340,67): gridm[:,q:q+1]=.16
for q in range(0,2376,67): gridm[q:q+1]=.16
hh,ww=g.shape
azul=np.zeros_like(ob); azul[:]=np.array([.36,.17,.05]); azul*=(1.12-.35*np.linspace(0,1,hh)[:,None,None]).astype(np.float32)
lin=np.maximum(e,gridm)[...,None]; BLUE=azul*(1-lin)+np.float32([1,.95,.86])*lin
rng=np.random.default_rng(3); no=cv2.GaussianBlur(cv2.resize(rng.random((60,34)).astype(np.float32),(ww,hh),interpolation=cv2.INTER_CUBIC),(0,0),14); no=(no-no.mean())/no.std()
FR=(1-np.linspace(0,1,hh,dtype=np.float32)[:,None])+no*.006          # 0 embaixo, 1 em cima
def contador(n):
    def fn(d,i):
        cent(d,250,f'{n}',ft(230),(255,255,255,255)); cent(d,500,'dia' if n==1 else 'dias',ft(64,'SemiBold'),(255,255,255,255))
    return sombra(camada(fn),14,1.1)
# ---- vapor do café
def ruido(seed,n=4):
    r=np.random.default_rng(seed).random((n*24,n*8)).astype(np.float32); return cv2.resize(np.tile(r,(2,1)),(420,2400),interpolation=cv2.INTER_CUBIC)
N1,N2=ruido(1,1),ruido(2,2)
def vapor(t,h=620,w=420):
    a=np.roll(N1,-int(t*95),0)[600:600+h,:w]; b=np.roll(N2,-int(t*150),0)[600:600+h,:w]
    m=np.clip((a*.6+b*.4)-.47,0,1)*3.0; y=np.linspace(0,1,h)[:,None]; x=np.linspace(-1,1,w)[None]
    c=.10*np.sin(y*7+t*1.5)*(1-y); m*=np.exp(-((x-c)/(.18+.24*(1-y)))**2)*np.sin(np.pi*np.clip(y*1.02,0,1))**.8*(y**.5); return cv2.GaussianBlur(m.astype(np.float32),(0,0),7)
# ---- fogos (coordenadas da foto "noite")
no_=P['noite']; lum=no_.max(2)
MASK=np.zeros(lum.shape,np.float32); MASK[0:900,62:1288]=1; MASK=np.where((np.arange(MASK.shape[0])[:,None]>640)&(lum<.10),0,MASK)
MASK[640:,:720]*=0; MASK=cv2.GaussianBlur(MASK,(0,0),4)
FOG=[(25.6,690,330,1.25,(.35,.72,1.)),(26.35,330,470,.8,(.55,.85,1.)),(27.5,1010,300,1.05,(.95,.85,.75)),(28.3,560,520,.9,(.30,.62,1.)),(29.2,850,440,1.1,(.45,.80,1.)),(30.0,400,300,1.0,(1.,.88,.78)),(30.7,1050,520,.85,(.35,.70,1.)),(31.4,680,300,1.2,(.4,.78,1.)),(32.3,350,420,.9,(.6,.85,1.)),(33.4,990,330,1.,(.35,.7,1.)),(34.6,620,380,1.,(.8,.85,.95)),(35.8,300,300,.8,(.35,.7,1.))]
FOG=[(a-25.0+B5,*z) for a,*z in FOG]; SP=[]
for j,(t0,x,y,s,c) in enumerate(FOG):
    r=np.random.default_rng(50+j); n=230; u=r.normal(size=(n,3)); u/=np.linalg.norm(u,axis=1)[:,None]; v=u[:,:2]*(r.uniform(.82,1.05,n)*s*620)[:,None]
    SP.append((t0,x,y,s,np.float32(c),v,r.uniform(1.3,2.3,n),r.uniform(0,6.28,n)))
def fogos(t):
    L=np.zeros((hh,ww,3),np.float32); fl=np.zeros(3,np.float32)
    for t0,x,y,s,c,v,life,ph in SP:
        a=t-t0
        if -.75<a<0:                                          # subida
            p=1+a/.75; yy_=1000+(y-1000)*(1-(1-p)**2); 
            for k in range(14): q=max(0,p-k*.014); yq=1000+(y-1000)*(1-(1-q)**2); cv2.circle(L,(int((x+4*np.sin(q*20))*8),int(yq*8)),int(16*(1-k/14)),tuple(map(float,c*(1-k/14)*.9)),-1,cv2.LINE_AA,3)
        if 0<=a<2.6:
            fl+=c*s*np.exp(-a/.35)
            pos=lambda b:(np.stack([x+v[:,0]*(1-np.exp(-1.9*b))/1.9, y+v[:,1]*(1-np.exp(-1.9*b))/1.9+62*b*b],1))
            for k in range(7):                                # rastro
                b=a-k*.035
                if b<0: break
                q0=pos(b); q1=pos(max(0,b-.035)); br=np.clip(1-a/life,0,1)**.8*(1-k/7)**1.3*min(1,.25+a*2.2)
                br=br*np.where(a>.9,.65+.5*np.sin(ph+a*38),1)
                for i in np.nonzero(br>.03)[0]:
                    cc=c*(1-min(1,a*1.6)*.0)+np.exp(-a*5)*.4; cv2.line(L,tuple((q1[i]*8).astype(int).tolist()),tuple((q0[i]*8).astype(int).tolist()),tuple((cc*br[i]).tolist()),3 if k<2 else 2,cv2.LINE_AA,3)
            if a<.12: cv2.circle(L,(x,y),int(10+60*a),tuple(map(float,(c+.4)*(1-a/.12))),-1,cv2.LINE_AA)
    sm=cv2.resize(L,(ww//4,hh//4),interpolation=cv2.INTER_AREA); gl=cv2.GaussianBlur(sm,(0,0),5)*np.float32(1.0)+cv2.GaussianBlur(sm,(0,0),22)*np.float32(.9)
    G_=cv2.resize(gl,(ww,hh)); X=L*1.15+G_; return X/(1+.28*X)*1.12*MASK[...,None], fl
ilum=cv2.GaussianBlur(np.clip(lum,0,1),(0,0),3)[...,None]*(np.linspace(0,1,hh)[:,None,None]>.3)
MAR=np.zeros((hh,ww),np.float32); cv2.fillPoly(MAR,[np.int32([[560,1060],[1290,1040],[1290,1420],[1000,1350],[760,1240]])],1); MAR=cv2.GaussianBlur(MAR,(0,0),14)[...,None]
def noite(t):
    f,fl=fogos(t); im=no_*(1+ilum*fl*.10)+no_*fl*.10+MAR*fl*(.028+.02*no_); return im+f
# ---- título e fecho
def tit(d,i):
    cent(d,300,'Feliz',ft(150,'SemiBold'),(255,255,255,255)); 
def tit2(d,i): cent(d,430,'2027',ft(330),(255,214,140,255))
TT1=sombra(camada(tit),18,1.2); TT2=sombra(camada(tit2),22,1.2)
gr=np.linspace(1.12,.80,H)[:,None]; TT2[...,1]*=gr; TT2[...,0]*=gr; TT2=np.clip(TT2,0,1)
def fecho(d,i):
    x,y,k=300,560,1.75
    l=int(84*k); d.rounded_rectangle((W/2-l/2,430,W/2+l/2,430+l),32,fill='#C2410C'); ox=W/2-l/2
    P_=lambda p,w:d.line([(ox+a*k,430+b*k) for a,b in p],fill='white',width=int(w*k),joint='curve')
    P_([(16,43),(42,18),(68,43)],7);P_([(24,38),(24,66)],6);P_([(60,38),(60,66)],6);P_([(14,67),(70,67)],6); d.rectangle((ox+37*k,430+48*k,ox+47*k,430+66*k),fill='white')
    f=ft(92); sp=12; w=sum(d.textlength(c,font=f)+sp for c in 'TOTAL CIVIL')-sp; x=(W-w)/2
    for q,c in enumerate('TOTAL CIVIL'): d.text((x,630),c,font=f,fill='#FFFFFF' if q<5 else '#FB923C'); x+=d.textlength(c,font=f)+sp
    cent(d,768,'Programas de engenharia civil',ft(48,'Medium'),(255,255,255,255)); cent(d,828,'direto no navegador',ft(48,'Medium'),(255,255,255,255))
    d.rounded_rectangle((130,980,950,1120),60,fill='#C2410C'); cent(d,1009,'totalcivil.com.br',ft(68),(255,255,255,255))
def marca(d,i):                     # fixo em todos os quadros: logotipo no canto e contato no rodapé
    x,y,k=48,112,.95; f=ft(41); sp=5; w=sum(d.textlength(c,font=f)+sp for c in 'TOTAL CIVIL')
    d.rounded_rectangle((x-16,y-16,x+84*k+22+w+18,y+84*k+16),26,fill=(8,14,24,165)); d.rounded_rectangle((x,y,x+84*k,y+84*k),17,fill='#C2410C')
    P_=lambda p,l:d.line([(x+a*k,y+b*k) for a,b in p],fill='white',width=round(l*k),joint='curve')
    P_([(16,43),(42,18),(68,43)],7);P_([(24,38),(24,66)],6);P_([(60,38),(60,66)],6);P_([(14,67),(70,67)],6); d.rectangle((x+37*k,y+48*k,x+47*k,y+66*k),fill='white')
    q=x+84*k+22
    for n,c in enumerate('TOTAL CIVIL'): d.text((q,y+15),c,font=f,fill='#FFFFFF' if n<5 else '#FB923C'); q+=d.textlength(c,font=f)+sp
    d.rectangle((0,1548,W,H),fill=(8,14,24,222)); d.rectangle((0,1548,W,1553),fill='#C2410C')
    cent(d,1570,'totalcivil.com.br  ·  (22) 98134-3392',ft(46),(255,255,255,255)); cent(d,1636,'programastotalcivil@gmail.com',ft(38,'SemiBold'),(255,214,140,255))
MA=camada(marca)
FE=sombra(camada(fecho),10,.8)
# ---- tela do programa (cena 3)
def tela(arq,box,y,larg=1000):
    i=Image.open('../semana/'+arq).convert('RGB').crop(box); h=round(i.height*larg/i.width); i=i.resize((larg,h),Image.LANCZOS)
    m=Image.new('L',i.size,0); ImageDraw.Draw(m).rounded_rectangle((0,0,larg-1,h-1),26,fill=255); c=Image.new('RGBA',(W,H),(0,0,0,0)); c.paste(i,(40,y),m); return sombra(np.array(c).astype(np.float32)[...,[2,1,0,3]]/255,26,1.0)
def junta(a,b):
    o=a.copy(); o[...,:3]=a[...,:3]*(1-b[...,3:])+b[...,:3]*b[...,3:]; o[...,3:]=np.maximum(a[...,3:],b[...,3:]); return o
T_A,T_B=tela('es126.png',(215,225,1640,925),260),tela('es120.png',(190,225,1640,935),800)
mola=lambda x:0. if x<=0 else 1-np.exp(-6.5*x)*np.cos(7*x)
def desloca(c,dx,dy): return cv2.warpAffine(c,np.float32([[1,0,dx],[0,1,dy]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0))
def c1(t): p=t/B2; im=P['noite']; x=ez(p); return cam(im*1.04,560+90*x,1960-360*x,760+330*x)[0]        # sai da planta e abre a cidade
def c2(t):
    a=t-B2; z=1230-60*(a/13); pr=ez((a-.45)/(B3-B2-.55))*1.25-.12
    m=ez((pr-FR)/.03+.5)[...,None]; edge=np.exp(-((pr-FR)/.006)**2)[...,None]; im=BLUE*(1-m)+ob*m+edge*np.float32([.45,.75,1.])*.8*(pr<1.1)
    f=cam(im,690,1170,z)[0]; n=int(round(1+364*ez((a-.45)/(B3-B2-.55)))); return over(f,contador(n),ez((a-.35)/.4)*(1-ez((t-(B3+.1))/.5)))
def c3(t):
    a=t-B2; f=cam(ob,690+(40*ez((t-TB)/4)),1170-150*ez((t-TB)/4),1230-60*(a/13)-230*ez((t-TB)/4))[0]
    k=ez((t-TA+.25)/.35)*(1-ez((t-TB)/.45))
    if k>0:
        b=cv2.resize(cv2.GaussianBlur(cv2.resize(f,(270,480)),(0,0),7),(W,H))*.62; f=f*(1-k)+b*k; 
        for n,c in enumerate((T_A,T_B)):
            x=t-TA+.12-n*.14; o=ez((t-TB+.04-n*.05)/.38); f=over(f,desloca(c,(1-mola(x))*(620 if n else -620),-900*o*o),float(ez(x/.2)*(1-o)))
    if t<B3+.6: f=over(f,contador(365),1-ez((t-(B3+.1))/.5))
    return f
def c4(t):
    a=(t-B4)/(B5-B4+.7); f,M=cam(P['cafe'],640-60*a,1330-40*a,1240-150*a); v=vapor(t)
    q=M@np.float32([510,1390,1]); k=M[0,0]*.62; v=cv2.resize(v,None,fx=k,fy=k); h,w=v.shape; x=int(q[0]-w/2); y=int(q[1]-h); Z=np.zeros((H,W),np.float32); y0=max(0,y); Z[y0:y+h,x:x+w]=v[y0-y:]
    return f+(1-f)*Z[...,None]*.42
def c5(t):
    a=t-B5; f=cam(noite(t),670,1010-40*ez(a/4),1200+100*ez(a/6))[0]
    k=ez((t-B5-.95)/.45); f=over(f,np.roll(TT1,int(30*(1-k)),0),k); k=ez((t-B5-1.25)/.5); return over(f,np.roll(TT2,int(40*(1-k)),0),k)
def c6(t):
    f=cam(noite(t),670,970,1300)[0]; k=ez((t-B6)/.7); b=cv2.resize(cv2.GaussianBlur(cv2.resize(f,(270,480)),(0,0),5),(W,H))*.50
    f=f*(1-k)+b*k; o=1-ez((t-B6)/.4)
    if o>0: f=over(over(f,TT1,o),TT2,o)
    k=ez((t-B6-.35)/.6); return over(f,np.roll(FE,int(30*(1-k)),0),k)
CN=[(0,c1),(B2,c2),(B3,c3),(B4,c4),(B5,c5),(B6,c6)]
# ---- transições
XX=np.linspace(0,1,W,dtype=np.float32)[None,:,None]; YY=np.linspace(0,1,H,dtype=np.float32)[:,None,None]
def zoom(f,k,fx,fy,borr):              # aproxima no ponto (fx,fy) com borrão radial de movimento
    n=(5 if borr<.05 else 15 if borr<.2 else 27) if borr>.004 else 1; o=0
    for i in range(n):
        z=k*(1+borr*(i/(n-1)-.5 if n>1 else 0)); o=o+cv2.warpAffine(f,np.float32([[z,0,fx*(1-z)],[0,z,fy*(1-z)]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    return o/n
def tz(A,B,q):                         # atravessa o prédio iluminado e sai no desenho azul do prédio
    m=ez((q-.38)/.24); v=np.sin(np.pi*q); o=0
    if m<1: o=o+zoom(A,1+1.5*q**2.4,330,820,.55*q**1.6)*(1-m)
    if m>0: u=(1-q)/.62; o=o+zoom(B,1+.55*u**2.2,610,1130,.38*u**1.8)*m
    return o+np.float32([1.,.80,.52])*(.20*v**3)
def tl(A,B,q):                         # o sol varre a tela e leva da obra para o café
    c=-.35+1.7*q; d=XX+.18*(YY-.5); m=ez((c-d)/.42+.5); g=np.exp(-((d-c)/.26)**2)
    a=zoom(A,1+.10*q*q,120,900,.02*q); b=zoom(B,1+.08*(1-q)**2,300,420,.02*(1-q)); f=a*(1-m)+b*m; L=g*np.sin(np.pi*q)**.6*np.float32([.38,.72,1.])*.95
    return 1-(1-np.clip(f,0,1))*(1-np.clip(L,0,1))
def tn(A,B,q):                         # anoitece: esfria, escurece e a noite desce do céu
    u=ez(q/.62); g=A.mean(2,keepdims=True); dusk=(A*.55+g*.45)*np.float32([.62,.34,.24]); a=A*(1-u)+dusk*u; a=a*(1-.35*u)
    m=ez(((-.25+1.6*ez((q-.2)/.8))-YY)/.45+.5); return a*(1-m)+zoom(B,1+.07*(1-q)**2,540,500,0)*m
TR={B2:(.8,tz),B4:(.95,tl),B5:(1.1,tn)}
CORTE={k:v[0] for k,v in TR.items()}
def quadro(t):
    i=max(k for k,(b,_) in enumerate(CN) if t>=b-(CORTE.get(b,0)/2)); b=CN[i][0]; f=CN[i][1](t); d=CORTE.get(b,0)
    if d and t<b+d/2: f=TR[b][1](CN[i-1][1](t).astype(np.float32),f.astype(np.float32),float((t-b)/d+.5))
    s=1-ez((t-B6)/.5); f=f*(GR*s+1-s)*VIG
    for a,e_,c in caps:
        k=min(ez((t-a)/.18),1-ez((t-e_+.14)/.14))
        if k>0: f=over(f,c,float(k))
    f=f*(.3+.7*ez(t/.8))*(1-ez((t-(DUR-.6))/.6)); f=over(f,MA); f=f+np.random.default_rng(int(t*FPS)).normal(0,.008,(H//1,W,1)).astype(np.float32)
    return (np.clip(f,0,1)*255+.5).astype(np.uint8)
if __name__=='__main__':
    if sys.argv[1]=='ver':
        ts=[float(x) for x in sys.argv[2:]]; ims=[cv2.resize(quadro(t),(432,768),interpolation=cv2.INTER_AREA) for t in ts]
        r=[np.hstack(ims[i:i+5]) for i in range(0,len(ims),5)]; cv2.imwrite('ver.png',np.vstack([x if x.shape[1]==2160 else np.pad(x,((0,0),(0,2160-x.shape[1]),(0,0))) for x in r]))
    else:
        a,b=int(sys.argv[2]),int(sys.argv[3]); n=int(DUR*FPS); a0,b0=n*a//b,n*(a+1)//b
        p=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r {FPS} -i - -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p -g 30 p{a}.mp4',shell=True,stdin=subprocess.PIPE)
        for k in range(a0,b0): p.stdin.write(quadro(k/FPS).tobytes())
        p.stdin.close(); p.wait()
