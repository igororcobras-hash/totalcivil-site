import mido, subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
from tempo import *
SR=48000; BPM=8*4*60/(B5+.6); beat=60/BPM; bar=4*beat   # 3,2 s por compasso
# música original: D  A/C#  Bm  G  D  A  G A  D(clímax em 25,6 = compasso 9)  G  D  D
ch=[(38,[62,66,69]),(37,[61,64,69]),(35,[62,66,71]),(31,[62,67,71]),(38,[62,66,69]),(33,[61,64,69]),(35,[62,66,71]),(31,[59,62,67]),
    (38,[62,66,69]),(33,[61,64,69]),(31,[59,62,67]),(38,[62,66,69])]
mel={2:[(0,78,2),(2,76,2)],3:[(0,74,3),(3,73,1)],4:[(0,74,2),(2,78,2)],5:[(0,76,3),(3,78,1)],6:[(0,78,2),(2,81,2)],7:[(0,79,2),(2,76,2)],
     8:[(0,81,2),(2,86,2)],9:[(0,85,3),(3,81,1)],10:[(0,83,2),(2,79,2)],11:[(0,81,4)]}
ev=[]
def n(c,t,p,v,d): ev.append((t,1,c,p,int(v))); ev.append((t+d,0,c,p,0))
rng=np.random.default_rng(7)
for i,(b,tr) in enumerate(ch):
    t=i*bar; f=[.62,.66,.72,.76,.82,.86,.84,.9,1.08,1.05,.95,.7][i]
    n(0,t,b,62*f,bar*.98); 
    if i>=2: n(0,t,b+12,46*f,bar*.98)
    arp=[tr[0]-0,tr[1],tr[2],tr[1]+12-0,tr[2],tr[1],tr[2],tr[1]] if i<11 else [tr[0]]
    if i==11:
        for k,p in enumerate([62,66,69,74,78]): n(0,t+k*.07,p,50,bar*1.8)
    else:
        for k,p in enumerate(arp): n(0,t+k*beat/2+rng.normal(0,.006),p,(50+6*(k%4==0)+rng.integers(-4,5))*f,beat*1.1)
    for (q,p,d) in mel.get(i,[]):
        n(0,t+q*beat+.01,p,72*f,d*beat*.97)
        if i>=8: n(1,t+q*beat,p-0,66,d*beat)
    if i>=1:                                    # cordas
        for p in [b+12]+tr: n(1,t,p,(26+i*5) if i<8 else 74-(i-8)*10,bar*1.04)
    if i>=8 and i<11: n(2,t,tr[0]-0,52,bar)     # trompa discreta
    if i in(4,5,6,7,8,9,10): n(3,t,b,40+ (i-4)*6 if i<9 else 50,bar*.95)  # contrabaixo
ev.sort(key=lambda e:(e[0],e[1]))
m=mido.MidiFile(ticks_per_beat=960); tk=mido.MidiTrack(); m.tracks.append(tk); tk.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(BPM)))
for c,p in((0,0),(1,48),(2,60),(3,43)): tk.append(mido.Message('program_change',channel=c,program=p)); tk.append(mido.Message('control_change',channel=c,control=91,value=70)); 
for c,v in((1,80),(2,62),(3,84),(0,108)): tk.append(mido.Message('control_change',channel=c,control=7,value=v))
T=0
for i in range(len(ch)): ev.append((i*bar+.03,1,'p',127,0)); ev.append(((i+1)*bar-.04,0,'p',0,0))
ev.sort(key=lambda e:(e[0],e[1]))
for t,on,c,p,v in ev:
    t=max(t,0); dt=int(round((t-T)/beat*960)); T+=dt*beat/960
    tk.append(mido.Message('control_change',channel=0,control=64,value=p,time=dt) if c=='p' else mido.Message('note_on' if on else 'note_off',channel=c,note=p,velocity=min(v,120),time=dt))
m.save('m.mid')
subprocess.run('fluidsynth -ni -q -g 0.6 -r 48000 -o synth.reverb.room-size=0.75 -o synth.reverb.level=0.7 -F m.wav /usr/share/sounds/sf2/FluidR3_GM.sf2 m.mid',shell=True,check=True)
def rd(f):
    a=wavfile.read(f)[1]; a=a.astype(np.float32)/(32768 if a.dtype==np.int16 else 1); return a if a.ndim==2 else np.stack([a,a],1)
N=int(SR*DUR); fit=lambda a:np.pad(a[:N],((0,max(0,N-len(a))),(0,0)))
mus=fit(rd('m.wav')); mus/=np.abs(mus).max()
vz=np.zeros((N,2),np.float32)
for i,t in enumerate(VO):
    a=rd(f'v{i+1}.wav'); s=int(t*SR); vz[s:s+len(a)]+=a[:N-s]
# sala curta e bem baixa: tira o som "seco" da voz sintética
L=int(.32*SR); e=np.exp(-np.arange(L)/SR/.06); hp=butter(2,[250,5200],'band',fs=SR,output='sos')
ir=np.stack([sosfilt(hp,rng.normal(size=L)*e) for _ in range(2)],1); ir/=np.sqrt((ir**2).sum(0))
rev=np.stack([fftconvolve(vz[:,k],ir[:,k])[:N] for k in range(2)],1); vz=vz+rev*.055
# música abaixa quando há voz
env=np.zeros(N); 
for i,t in enumerate(VO):
    d=len(rd(f'v{i+1}.wav')); s=int(t*SR); env[max(0,s-int(.25*SR)):s+d+int(.15*SR)]=1
k=int(.35*SR); env=np.convolve(env,np.hanning(k)/np.hanning(k).sum(),'same'); g=.62*(1-env)+.235*env
# fogos: estampido grave + crepitar, longe e abafados
fx=np.zeros((N,2),np.float32); FG=[t-25+B5 for t in(25.6,26.35,27.5,28.3,29.2,30.0,30.7,31.4)]
lp=butter(3,900,'low',fs=SR,output='sos'); bp=butter(2,[2200,7500],'band',fs=SR,output='sos')
for j,t in enumerate(FG):
    q=int(1.9*SR); x=np.arange(q)/SR
    b=sosfilt(lp,rng.normal(size=q))*np.exp(-x/.22)*2.6+np.sin(2*np.pi*(58*x+30*(1-np.exp(-x/.05))*.05))*np.exp(-x/.16)*.8
    cr=(rng.random(q)<.0022*np.exp(-((x-.55)/.4)**2))*rng.random(q)*9; cr=sosfilt(bp,np.convolve(cr,np.exp(-np.arange(300)/50),'same'))*.35
    y=b*.16+cr*.5; pan=.5+.32*(-1)**j; s=int((t+.18)*SR); e_=min(N,s+q)
    fx[s:e_,0]+=(y*(1-pan))[:e_-s]; fx[s:e_,1]+=(y*pan)[:e_-s]
fx=fx+np.stack([fftconvolve(fx[:,k],np.repeat(ir[:,k],1))[:N] for k in range(2)],1)*.35
fx/=np.abs(fx).max(); 
wh=np.zeros((N,2),np.float32)              # sopro suave nas passagens de cena
for t,d,p in((B2,.8,.5),(TA,.5,.35),(B4,.95,.35),(B5,1.,.6)):
    q=int(d*SR); x=np.linspace(0,1,q); z=rng.normal(size=q); lo=sosfilt(butter(2,[220,900],'band',fs=SR,output='sos'),z); hi=sosfilt(butter(2,[900,3800],'band',fs=SR,output='sos'),z)
    y=(lo*(1-x)+hi*x*.6)*np.sin(np.pi*x)**2.2; s=int((t-d*.55)*SR); wh[s:s+q,0]+=y*(p+(1-2*p)*x); wh[s:s+q,1]+=y*(1-p-(1-2*p)*x)
wh/=np.abs(wh).max(); mix=wh*.085+vz*1.0+mus*g[:,None]+fx*(.30*(1-env)+.13*env)[:,None]
fo=np.ones(N); z=int(1.5*SR); fo[-z:]=np.cos(np.linspace(0,np.pi/2,z))**1.3; mix*=fo[:,None]
wavfile.write('mix.wav',SR,(mix/np.abs(mix).max()*.95).astype(np.float32))
for nm,a in(('voz',vz),('mus',mus*g[:,None])):
    sel=env>.95; print(nm,'rms sob voz dB',round(20*np.log10(np.sqrt((a[sel]**2).mean())),1))
