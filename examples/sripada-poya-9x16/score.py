import numpy as np, scipy.signal as ss, wave, sys
SR=48000; DUR=60.0; N=int(SR*DUR); t=np.arange(N)/SR
rng=np.random.default_rng(7)
L=np.zeros(N); R=np.zeros(N)
def env(t0,a,s,r,dur):
    e=np.zeros(N); i0=int(t0*SR); n=int((a+dur+r)*SR); i1=min(N,i0+n); tt=np.arange(i1-i0)/SR
    v=np.where(tt<a, tt/a, np.where(tt<a+dur, 1.0, np.maximum(0,1-(tt-a-dur)/r)))
    e[i0:i1]=v*s; return e
def mtof(m): return 440*2**((m-69)/12)
def add(sig,pan=0.0,g=1.0):
    global L,R; L+=sig*g*np.cos((pan+1)*np.pi/4); R+=sig*g*np.sin((pan+1)*np.pi/4)
def lp(x,fc,order=2): b,a=ss.butter(order,fc/(SR/2)); return ss.lfilter(b,a,x)
def hp(x,fc,order=2): b,a=ss.butter(order,fc/(SR/2),'high'); return ss.lfilter(b,a,x)
def bp(x,lo,hi): b,a=ss.butter(2,[lo/(SR/2),hi/(SR/2)],'band'); return ss.lfilter(b,a,x)
# --- pad: detuned saws, low-passed, chord per section
def pad(notes,t0,t1,a=2.5,r=2.5,g=0.06,bright=1400):
    seg=np.zeros(N); i0=int(t0*SR); i1=min(N,int((t1+r)*SR)); tt=t[i0:i1]
    s=np.zeros(i1-i0)
    for m in notes:
        for d in (-0.07,0.0,0.06):
            f=mtof(m+d); ph=rng.random()
            s+=2*((tt*f+ph)%1)-1
    s/=len(notes)*3
    e=np.clip((tt-t0)/a,0,1)*np.clip((t1+r-tt)/r,0,1); e=e*e*(3-2*e)
    seg[i0:i1]=s*e
    return lp(seg,bright,2)*g
chords=[(0,12,[50,57,62,65],900),(12,20,[50,57,62,65],1100),(20,24,[46,53,58,62],1100),(24,28,[41,53,57,60],1200),(28,31.5,[48,55,60,64],1200),
        (31.5,35.5,[50,57,62,65],1000),(35.5,43,[43,55,58,62],900),(43,57.5,[50,57,62,66,69],1800)]
for a0,a1,n,br in chords:
    p=pad(n,a0,a1,a=2.0 if a0 else 3.5,r=2.0,g=0.075 if a0<43 else 0.09,bright=br)
    add(p,-0.2,1); add(np.roll(p,int(0.013*SR)),0.25,0.9)
# --- drone D2/A2
dr=(np.sin(2*np.pi*mtof(38)*t)+0.5*np.sin(2*np.pi*mtof(45)*t)+0.25*np.sin(2*np.pi*mtof(26)*t))*0.05
dr*=np.clip(t/4,0,1)*np.clip((59.5-t)/2.5,0,1)*(1+0.25*np.sin(2*np.pi*t/9))
add(dr,0,1)
# --- bells / music box (FM)
def bell(t0,m,g=0.08,pan=0.0,dec=2.6,ratio=3.5):
    i0=int(t0*SR); n=int((dec*2)*SR); i1=min(N,i0+n); tt=np.arange(i1-i0)/SR; f=mtof(m)
    mod=np.sin(2*np.pi*f*ratio*tt)*2.2*np.exp(-tt*3)
    s=np.sin(2*np.pi*f*tt+mod)*np.exp(-tt/dec*1.6)*(1-np.exp(-tt*400))
    seg=np.zeros(N); seg[i0:i1]=s; add(seg,pan,g)
beat=60/64
mel={ (2,12):[74,72,69,72], (12,35):[69,74,77,76,74,72,74,69], (45,56):[74,78,81,78,76,74,73,74] }
for (a0,a1),ns in mel.items():
    k=0; x=a0
    while x<a1-0.5:
        bell(x,ns[k%len(ns)],g=0.05 if a0<45 else 0.06,pan=((k%3)-1)*0.4); x+=beat*2; k+=1
# --- crickets (night, path section)
cr=hp(rng.standard_normal(N),5200,4)*(0.5+0.5*np.sign(np.sin(2*np.pi*22*t)))*(0.5+0.5*np.sin(2*np.pi*0.7*t)>0.35)
cr*=np.clip((t-9)/3,0,1)*np.clip((35.5-t)/2,0,1)*0.012
add(cr,0.5,1); add(np.roll(cr,7000),-0.5,0.8)
# --- wind (summit)
wn=lp(rng.standard_normal(N),700,2)*(0.6+0.4*np.sin(2*np.pi*t/5.3))*np.clip((t-34)/3,0,1)*np.clip((59.5-t)/3,0,1)*0.05
add(wn,-0.3,1); add(np.roll(wn,9000),0.3,1)
# --- air swells on the two chapter transitions
for tc in (12.0,35.0):
    sw=bp(rng.standard_normal(N),300,2400)*np.exp(-((t-tc+0.3)/0.9)**2)*0.07
    add(sw,0,1)
# --- temple drum roll as the sun comes up (42.5 -> 45), then a bell
for k in range(40):
    u=k/39; tk=42.2+2.8*(1-(1-u)**1.6)
    i0=int(tk*SR); n=int(0.35*SR); tt=np.arange(n)/SR
    f=82*(1+0.6*np.exp(-tt*30)); s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*9)+0.3*rng.standard_normal(n)*np.exp(-tt*40)
    seg=np.zeros(N); seg[i0:i0+n]=s; add(lp(seg,1800),((k%2)*2-1)*0.25,0.06+0.10*u)
bell(45.0,62,g=0.14,pan=0,dec=4.5,ratio=2.76); bell(45.0,50,g=0.10,pan=0,dec=5,ratio=2.76)
bell(56.0,74,g=0.09,dec=3.5); bell(56.0,81,g=0.06,dec=3)
m=np.stack([L,R],1); m/=np.max(np.abs(m))*1.12
fade=np.clip((60-t)/1.4,0,1)[:,None]; m*=fade
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((m*32767).astype('<i2').tobytes()); w.close()
