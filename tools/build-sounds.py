# Heavy wood chess sounds cut from real CC0 recordings (Freesound). Usage: build-sounds.py <folder with 733927.wav and 733932.wav, mono 44100 Hz> <out>
import numpy as np,wave,os,sys
R=44100;SRC={}
def rec(i):
    if i not in SRC:
        w=wave.open(f'{sys.argv[1]}/{i}.wav');SRC[i]=np.frombuffer(w.readframes(-1),'<i2')/32768
    return SRC[i]
def eq(x,lo=1,mid=1,hi=1,cut=60):  # gains below 300, 300-1500, above 1500 Hz
    n=len(x)+4096;X=np.fft.rfft(x,n);q=np.fft.rfftfreq(n,1/R)+1e-9;a=1/(1+(q/300)**3);c=1/(1+(1500/q)**3);b=np.clip(1-a-c,0,1)
    return np.fft.irfft(X*(a*lo+b*mid+c*hi)/np.sqrt(1+(cut/q)**6),n)[:len(x)]
def cut(k,dur=.24,pitch=1.,**e):  # k=(recording,seconds); starts right at the hit, level evened by loudness
    i,t=k;x=rec(i)[int((t-.004)*R):int((t+dur*pitch+.02)*R)].copy();p=abs(x).max();s=max(0,np.argmax(abs(x)>.12*p)-60);x=x[s:]
    n=int(dur*R);x=np.interp(np.arange(n)*pitch,np.arange(len(x)),x,right=0);x=eq(x,**e);x[:20]*=np.linspace(0,1,20);m=int(n*.45);x[-m:]*=np.cos(np.linspace(0,np.pi/2,m))**2
    r=np.sqrt((x[:int(.05*R)]**2).mean());return x/r*.2
def mix(parts,dur):
    o=np.zeros(int(dur*R))
    for at,g,x in parts:
        i=int(at*R);k=min(len(x),len(o)-i);o[i:i+k]+=g*x[:k]
    return o
def out(x,rms,ceil=.86):  # set loudness, then a gentle ceiling so nothing distorts
    f=int(.05*R);e=np.sqrt(np.convolve(x**2,np.ones(f)/f)).max();x=x*rms/e;p=abs(x).max()
    return x*ceil/p if p>ceil else x
C,F='733927','733932'   # chess pieces recorded close and far
tap=[(C,24.410),(F,25.083),(F,19.496),(C,30.127)];hit=[(F,14.363),(C,30.127),(F,25.083)]
M={'2a':(lambda i,p:cut(tap[i%4],pitch=p*.94,lo=1.5),lambda i,p:cut(hit[i%3],pitch=p*.92,lo=1.6))} # the approved set: soft and hard landings
def build(k):
    s,h=M[k];o={}
    for i in range(4):o[f'move{i+1}']=(mix([(0,1,s(i,1))],.3),.155)
    for i in range(3):o[f'capture{i+1}']=(mix([(0,.55,s(i+1,1.22)),(.062+.007*i,1,h(i,1))],.4),.225)
    o['castle']=(mix([(0,.9,s(0,1)),(.15,1,s(2,.94))],.45),.165)
    o['promote']=(mix([(0,1,h(0,1)),(.17,.6,s(1,1.18)),(.29,.7,s(1,1.42))],.6),.19)
    o['check']=(mix([(0,1,h(1,1.18)),(.105,.8,h(1,1.18))],.42),.19)
    o['end']=(mix([(0,.7,h(0,1.1)),(.2,.8,h(1,1)),(.44,1.1,h(2,.8))],.85),.215)
    o['right']=(mix([(0,.75,s(0,1.2)),(.11,1,s(0,1.5))],.4),.15)
    o['wrong']=(mix([(0,.9,s(3,.78)),(.14,1,s(3,.66))],.5),.165)
    o['notify']=(mix([(0,1,s(1,1.35))],.3),.11)
    o['done']=(mix([(0,.7,s(0,1)),(.11,.75,s(0,1.19)),(.22,.8,s(0,1.5)),(.4,1,h(0,1))],.8),.19)
    return o
for k in M:
    d=sys.argv[2];os.makedirs(d,exist_ok=True)
    for n,(x,r) in build(k).items():
        w=wave.open(f'{d}/{n}.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((out(x,r)*32767).astype('<i2').tobytes());w.close()
