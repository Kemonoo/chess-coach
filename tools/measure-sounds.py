import wave,glob,sys,numpy as np
for f in sorted(glob.glob(sys.argv[1]+'/*.wav')):
    w=wave.open(f);r=w.getframerate();x=np.frombuffer(w.readframes(-1),'<i2').astype(float)/32768
    p=abs(x).max();a=np.where(abs(x)>p*.05)[0];s=abs(np.fft.rfft(x));q=np.fft.rfftfreq(len(x),1/r)
    print(f.replace('\\','/').split('/')[-1].split('.')[0].ljust(24),'len%.2f'%(len(x)/r),'audible%.2f'%((a[-1]-a[0])/r),'start%.3f'%(a[0]/r),'peak%.2f'%p,'centre%d'%((s*q).sum()/s.sum()),'top%d'%q[s.argmax()])
