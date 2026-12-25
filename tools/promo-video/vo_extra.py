"""How this video's lines are said: the HQ how-to videos' pronunciation list (tools/videos/source/vo_say.py),
plus the few words only this video has. Captions stay as written; only the spoken text changes."""
import os, re, sys
sys.path.insert(0, os.environ.get('HQ_VO', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../videos/source')))
from vo_say import say as hq_say

EXTRA = [
    (r'\b2 pm\b', 'two p m'),
    (r'\b1 of 5\b', 'one of five'), (r'\b2 of 9\b', 'two of nine'), (r'\b3 of 8\b', 'three of eight'), (r'\b6 of 10\b', 'six of ten'),
    (r'\b2 of the last 8\b', 'two of the last eight'), (r'\b15 of 38\b', 'fifteen of thirty-eight'), (r'\b18 of 20\b', 'eighteen of twenty'),
    (r'\b17 to 19\b', 'seventeen to nineteen'), (r'\b6 to 15\b', 'six to fifteen'), (r'\b27 to 18\b', 'twenty-seven to eighteen'),
    (r'\b17 from 24\b', 'seventeen from twenty-four'), (r'\b9 from 10\b', 'nine from ten'), (r'\b21 from 28\b', 'twenty-one from twenty-eight'),
    (r'\bHawks 20, Kestrels 23\b', 'Hawks twenty, Kestrels twenty-three'), (r'\bHawks 47, Kestrels 41\b', 'Hawks forty-seven, Kestrels forty-one'),
    (r'\b378 events\b', 'three hundred and seventy-eight events'), (r'\b32 key\b', 'thirty-two key'),
    (r'\bDaVinci\b', 'Da Vinchee'), (r'\bwifi\b', 'why-fye'),
]

def say(text):
    t = text.replace('’', "'")
    for a, b in EXTRA: t = re.sub(a, b, t)
    return hq_say(t)
