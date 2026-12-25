# python synth.py caps.json linesdir : speak every line with Kokoro (free, open-source, voice af_heart) and
# write vo.js with each line's spoken length. A line already spoken with the same words is kept.
import hashlib, json, os, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vo_extra import say
caps, linesdir = json.load(open(sys.argv[1])), sys.argv[2]
MODELS = os.environ.get('KOKORO_DIR', '/tmp/vo')
k = None
os.makedirs(linesdir, exist_ok=True)
durs = []
for i, c in enumerate(caps['timeline']):
    spoken = say(c['text']); h = hashlib.sha1(spoken.encode()).hexdigest()[:12]; f = f'{linesdir}/{h}.wav'
    if not os.path.exists(f):
        if k is None: k = Kokoro(f'{MODELS}/kokoro-v1.0.onnx', f'{MODELS}/voices-v1.0.bin')
        s, sr = k.create(spoken, voice='af_heart', speed=1.0, lang='en-us')
        nz = np.where(np.abs(s) > 0.01)[0]
        s = s[max(0, nz[0] - 600): nz[-1] + 2400] if len(nz) else s
        sf.write(f, s, sr)
    durs.append(round(sf.info(f).duration, 3))
    print(i, durs[-1], c['text'][:60], flush=True)
json.dump([hashlib.sha1(say(c['text']).encode()).hexdigest()[:12] for c in caps['timeline']], open(f'{linesdir}/order.json', 'w'))
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'vo.js'), 'w').write(f'window.VO_DUR = {json.dumps(durs)};\n')
print(len(durs), 'lines', round(sum(durs), 1), 's')
