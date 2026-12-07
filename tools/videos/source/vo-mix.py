# python vo-mix.py meta.json linesdir out.wav : lay each spoken line 0.12 s after its caption appears.
import json, sys, numpy as np, soundfile as sf
meta, lines, out = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
sr = sf.info(f"{lines}/l000.wav").samplerate
track = np.zeros(int((meta['total'] + 1) * sr), dtype=np.float32)
for i, c in enumerate(meta['timeline']):
    s, _ = sf.read(f'{lines}/l{i:03}.wav', dtype='float32')
    a = int((c['start'] + 0.12) * sr)
    track[a:a + len(s)] += s[: len(track) - a]
peak = np.abs(track).max()
track *= 0.89 / peak
sf.write(out, track[: int(meta['total'] * sr)], sr)
