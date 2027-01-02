import sys,time,torch,torchaudio as ta
from chatterbox.vc import ChatterboxVC
torch.set_num_threads(4)
t=time.time();m=ChatterboxVC.from_pretrained("cpu");print("charge",round(time.time()-t,1))
m.set_target_voice("cible.wav")
for a in sys.argv[1:]:
    t=time.time();w=m.generate(a);o="vc_"+a.split("/")[-1];ta.save(o,w,m.sr);print(o,round(w.shape[-1]/m.sr,2),"s en",round(time.time()-t,1))
