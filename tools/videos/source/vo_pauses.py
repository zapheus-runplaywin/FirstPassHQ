"""Where the voice may pause: only where the script has punctuation (Matt, 29 December 2026).

Kokoro sometimes stops for breath in the middle of a phrase ("the coaches ... and selectors").
vo-synth.py finds every silence inside a spoken line, works out which word it follows, and
closes up any that no comma, full stop or other mark asks for. No numpy in the parts the tests
use, so scripts/test-video-scripts.py can check them.
"""
import re

SHORTEST = 0.13   # seconds: anything shorter is the gap inside a word or sound, not a pause
CLOSED_TO = 0.05  # what is left of a pause that shouldn't be there
QUIET = 0.006     # how loud (RMS) a silence can be
REACH = 2         # a pause may be timed this many words either side of its mark

_MARK = re.compile(r'[,.:;?!]["\')]*$')


def unwanted(gaps, seconds, words, sizes):
    """The gaps [(start, end), ...] with no punctuation to explain them. `sizes` is how many
    sounds each word has: a word's place in the line is judged by the sounds before it. Each
    mark explains one pause, the longest one near it."""
    speech = seconds - sum(b - a for a, b in gaps)
    total = sum(sizes)
    ends, so_far = [], 0
    for size in sizes:
        so_far += size
        ends.append(so_far / total)
    marks = {i for i, word in enumerate(words[:-1]) if _MARK.search(word)}
    left = []
    for a, b in sorted(gaps, key=lambda gap: gap[0] - gap[1]):
        spoken = (a - sum(y - x for x, y in gaps if x < a)) / speech
        at = min(range(len(ends)), key=lambda i: abs(ends[i] - spoken))
        near = [i for i in marks if abs(i - at) <= REACH]
        if near:
            marks.remove(min(near, key=lambda i: abs(ends[i] - spoken)))
        else:
            left.append((a, b))
    return sorted(left)


def silences(samples, rate):
    """Every silence of SHORTEST or more inside the line, as (start, end) in seconds."""
    import numpy as np
    step = int(rate * 0.01)
    quiet = [float(np.sqrt(np.mean(samples[i:i + step] ** 2))) < QUIET for i in range(0, len(samples) - step, step)]
    out, start = [], None
    for i, q in enumerate(quiet + [False]):
        if q and start is None:
            start = i
        elif not q and start is not None:
            if start and (i - start) * 0.01 >= SHORTEST and i < len(quiet):
                out.append((start * 0.01, i * 0.01))
            start = None
    return out


def close_up(samples, rate, spoken, sounds):
    """The line without the pauses its punctuation doesn't ask for, and how many there were.
    `sounds(word)` gives a word's phonemes."""
    import numpy as np
    words = spoken.split()
    sizes = [len(re.sub(r'[ˈˌː ]', '', sounds(word))) or 1 for word in words]
    bad = unwanted(silences(samples, rate), len(samples) / rate, words, sizes)
    for a, b in reversed(bad):
        keep = CLOSED_TO / 2
        fade = int(rate * 0.005)
        head, tail = samples[:int((a + keep) * rate)].copy(), samples[int((b - keep) * rate):].copy()
        ramp = np.linspace(0, 1, fade, dtype=samples.dtype)
        head[-fade:] *= ramp[::-1]
        tail[:fade] *= ramp
        samples = np.concatenate([head, tail])
    return samples, len(bad)
