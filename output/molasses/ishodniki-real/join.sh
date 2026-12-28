# bash join.sh : part 1 (opening) + 30 pieces of part 2 -> one film with one sound track
cd $(dirname $0); set -e
rm -f list.txt; for f in part0 part1 part2; do echo "file $f.mp4" >> list.txt; done; for i in $(seq 0 29); do echo "file q$i.mp4" >> list.txt; done
python3 - <<'P'
import sys,subprocess,numpy as np
sys.path.insert(0,'audio2')
from dsp import *
from scipy.ndimage import minimum_filter1d,uniform_filter1d
fr=lambda f:int(subprocess.check_output(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=nb_frames','-of','csv=p=0',f]).split()[0].strip(b','))
n1=sum(fr(f'part{i}.mp4') for i in range(3));n2=sum(fr(f'q{i}.mp4') for i in range(30));print('frames',n1,n2)
def rd(p):
    x=read_wav(p);x=x[0] if isinstance(x,tuple) else x;return st(np.asarray(x))
a=rd('../molasses/audio/mix.wav');b=rd('audio2/mix2.wav');L1=n1*2000;L2=n2*2000
fit=lambda x,L:np.pad(x[:,:L],((0,0),(0,max(0,L-x.shape[1]))))
a=norm_to(a,-14.5,'integrated');b=norm_to(b,-14.5,'integrated');y=np.concatenate([fit(a,L1),fit(b,L2)],1)
pk=10**(-1.8/20);g=np.minimum(1,pk/np.maximum(np.abs(y).max(0),1e-6));g=uniform_filter1d(minimum_filter1d(g,481),481);y=y*g
write_wav('final.wav',y);print('LUFS',integrated(y),'TP',true_peak(y),y.shape[1]/SR)
P
