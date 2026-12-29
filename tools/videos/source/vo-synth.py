# python vo-synth.py caps.json linesdir vodir [voice] : speak every caption with Kokoro
# (free, open-source TTS) and write vodir/<v>.js with each line's spoken length.
import json, os, re, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
caps, linesdir, vodir = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
voice = sys.argv[4] if len(sys.argv) > 4 else 'af_heart'
MODELS = os.environ.get('KOKORO_DIR', '/tmp/vo')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vo_say import say  # the one pronunciation list: how each caption is said
from vo_pauses import close_up  # no pause where the script has no punctuation
k = Kokoro(f'{MODELS}/kokoro-v1.0.onnx', f'{MODELS}/voices-v1.0.bin')
lang = 'en-gb' if voice[0] == 'b' else 'en-us'
os.makedirs(vodir, exist_ok=True)
for v, x in caps.items():
    os.makedirs(f'{linesdir}/{v}', exist_ok=True)
    durs = []
    closed = 0
    for i, c in enumerate(x['timeline']):
        spoken = say(c['text'])
        s, sr = k.create(spoken, voice=voice, speed=1.0, lang=lang)
        nz = np.where(np.abs(s) > 0.01)[0]
        s = s[max(0, nz[0] - 600): nz[-1] + 2400] if len(nz) else s
        s, n = close_up(s, sr, spoken, lambda word: k.tokenizer.phonemize(word, lang))
        closed += n
        sf.write(f'{linesdir}/{v}/l{i:03}.wav', s, sr)
        durs.append(round(len(s) / sr, 3))
    open(f'{vodir}/{v}.js', 'w').write(f'window.VO_DUR = {json.dumps(durs)};\n')
    print(v, len(durs), 'lines', round(sum(durs), 1), 's', closed, 'stray pauses closed up', flush=True)
