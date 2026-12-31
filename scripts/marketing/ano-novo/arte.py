import sys; sys.argv=['x']
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
W,H=1080,1350; ft=lambda s,w='Bold':ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf',s)
a=cv2.imread('../fotos/noite_x4.png')[215:1890]; a=cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
y=np.linspace(0,1,H)[:,None,None]; e=lambda x:(lambda x:x*x*(3-2*x))(np.clip(x,0,1))
a=a*1.08*(1-.84*e((y-.74)/.15))*(1-.35*e((.12-y)/.12))
def lay(fn,r,k):
    global a
    i=Image.new('RGBA',(W,H),(0,0,0,0)); fn(ImageDraw.Draw(i)); t=np.array(i).astype(np.float32)[...,[2,1,0,3]]/255
    m=np.clip(cv2.GaussianBlur(t[...,3],(0,0),r)*k,0,1)[...,None]; a=a*(1-m*.75); a=a*(1-t[...,3:])+t[...,:3]*t[...,3:]
def c(d,y,t,f,col): d.text(((W-d.textlength(t,font=f))/2,y),t,font=f,fill=col)
def esp(d,x,y,t,f,col,sp):
    for ch in t: d.text((x,y),ch,font=f,fill=col); x+=d.textlength(ch,font=f)+sp
    return x
def logo(d,x,y,k):
    d.rounded_rectangle((x,y,x+84*k,y+84*k),18*k,fill='#C2410C'); L=lambda p,w:d.line([(x+q*k,y+b*k) for q,b in p],fill='white',width=round(w*k),joint='curve')
    L([(16,43),(42,18),(68,43)],7);L([(24,38),(24,66)],6);L([(60,38),(60,66)],6);L([(14,67),(70,67)],6);d.rectangle((x+37*k,y+48*k,x+47*k,y+66*k),fill='white')
    e_=esp(d,x+104*k,y+20*k,'TOTAL ',ft(round(42*k)),'white',5*k); esp(d,e_,y+20*k,'CIVIL',ft(round(42*k)),'#FB923C',5*k)
lay(lambda d:c(d,70,'Feliz',ft(104,'SemiBold'),'white'),14,1.1)
lay(lambda d:c(d,150,'2027',ft(318),'#FFD68C'),18,1.1)
def t3(d):
    c(d,1078,'Que os projetos saiam do papel',ft(50),'white'); c(d,1140,'e a obra ande no prazo.',ft(50),'white')
    logo(d,60,1240,.82)
    for t,y,s,col in(('totalcivil.com.br  ·  (22) 98134-3392',1240,29,'white'),('programastotalcivil@gmail.com',1282,27,'#FFD68C')): d.text((1020-d.textlength(t,font=ft(s,'SemiBold')),y),t,font=ft(s,'SemiBold'),fill=col)
lay(t3,10,1.2)
cv2.imwrite('3-ano-novo.jpg',(np.clip(a,0,1)*255+.5).astype(np.uint8),[1,94])
