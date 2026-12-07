# /tmp/vo/venv/bin/python phonemes.py "a caption" ...: how the voice will say each caption.
# Prints the words it is handed (vo_say.say) and the sounds it makes of them (espeak phonemes,
# US English), so a pronunciation can be checked without listening: "to do's" is t@ d'u:z.
import os, sys
from kokoro_onnx import Kokoro
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vo_say import say
MODELS = os.environ.get('KOKORO_DIR', '/tmp/vo')
k = Kokoro(f'{MODELS}/kokoro-v1.0.onnx', f'{MODELS}/voices-v1.0.bin')
for text in sys.argv[1:]:
    spoken = say(text)
    print(text, '\n  said as:', spoken, '\n  sounds: ', k.tokenizer.phonemize(spoken, 'en-us'))
