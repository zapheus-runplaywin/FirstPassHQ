"""How a caption is said: the one pronunciation list for every HQ how-to video.

Captions stay as members read them on screen ("to-dos", "WWC", "KPIs"). `say(text)` gives the
words the voice is handed, where reading the caption out as written sounds wrong:

- abbreviations and symbols the voice can't say ("WWC" is said "Working with Children",
  "to-dos" is said "to do's", a ✕ is "a cross");
- words spelt one way and said two ways, by how they are used in the sentence
  ("record a step" against "the record", "use it" against "of use", "has read" against "can
  read", "close a question" against "how close", "live stats" against "they live in WA").

Each fix was checked against the phonemes the voice (Kokoro, through espeak) speaks, not by
ear: `python phonemes.py "some words"` prints them. Add a rule here when a new word is read out wrongly,
and a line to scripts/test-video-scripts.py so it stays fixed.
"""
import re

_N = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']

# A spelling the voice reads the way the word is meant here. Each is a made-up spelling, so it
# can never be confused with the caption's own words.
RECORD_VERB = 'rekord'      # re-CORD, to write something down (the noun stays "record")
USE_VERB = 'yooz'           # "use it", with a z (the noun stays "use")
CLOSE_VERB = 'cloze'        # "close a question", with a z (near stays "close")
LIVE_ADJ = 'lyve'           # "live stats", rhymes with five (to live somewhere stays "live")
READ_PAST = 'red'           # "has read"
READ_NOW = 'reed'           # "can read", "read only"
DUPLICATE_NOUN = 'duplikit'  # "a duplicate" (to duplicate stays as written)

_WORD = re.compile(r"[A-Za-z][A-Za-z']*")


def _bare(word):
    return word.lower().strip("'")


def _neighbours(text, start, end):
    """The word before and the word after text[start:end] in the same clause, in lower case.
    A full stop, colon, question mark or comma between them means there is no neighbour."""
    before = text[:start]
    after = text[end:]
    prev = ''
    m = re.search(r"([A-Za-z][A-Za-z']*)(\s+)$", before)
    if m:
        prev = _bare(m.group(1))
    nxt = ''
    m = re.match(r"(\s+)([A-Za-z][A-Za-z']*)", after)
    if m:
        nxt = _bare(m.group(2))
    return prev, nxt


def _keep_case(original, spoken):
    return spoken.capitalize() if original[:1].isupper() else spoken


_RECORD_NOUN_BEFORE = {
    'a', 'the', 'this', 'that', 'these', 'those', 'own', 'injury', 'full', 'on', 'old', 'some', 'their', 'his',
    'her', 'your', 'my', 'our', 'its', 'of', 'attendance', 'medical', 'health', 'private', 'check', 'keeps',
    'removes', 'no', 'any', 'each', 'safeguarding', 'club', 'member', 'whole', 'same', 'one', 'paper',
    'permanent', 'kept', 'written', 'training', 'for',
}
_RECORD_NOUN_AFTER = {'keeping', 'views', 'view', 'of', 'is', 'are', 'was', 'were', 'stay', 'stays', 'shows', 'holds'}
_USE_NOUN_BEFORE = {'the', 'of', 'no', 'in', 'its', 'any', 'for'}
_CLOSE_NEAR_BEFORE = {'how', 'so', 'too', 'very', 'as', 'is', 'are', 'stay', 'stays', 'keep', 'keeps', 'that', 'this'}
_CLOSE_NEAR_AFTER = {'to', 'by', 'call', 'each', 'enough'}
_LIVE_VERB_BEFORE = {'i', 'you', 'we', 'they', 'who', 'to', "don't", "doesn't", 'normally', 'people', 'families'}
_READ_PAST_BEFORE = {
    'has', 'have', 'had', "hasn't", "haven't", "hadn't", 'was', 'were', 'been', 'be', 'is', "you've", "they've",
    "we've", "i've", "who's", 'not', 'as', 'all', 'hide', 'already', 'marked', 'get', 'gets', 'got', 'being',
    'once', 'who',
}
_READ_NOW_BEFORE_NOT = {'do', 'does', 'did', 'can', 'could', 'should', 'must', 'may', 'will', 'would'}
_DUPLICATE_NOUN_BEFORE = {'a', 'the', 'another', 'any', 'no'}


def _homographs(text):
    """Respell the words that are said two ways, each by the words around it."""
    out = []
    last = 0
    for m in _WORD.finditer(text):
        word = m.group(0)
        low = _bare(word)
        spoken = None
        prev, nxt = _neighbours(text, m.start(), m.end())
        possessive_before = bool(re.search(r"(?:'s|s')\s+$", text[:m.start()]))
        if low in ('record', 'records'):
            noun = prev in _RECORD_NOUN_BEFORE or nxt in _RECORD_NOUN_AFTER or possessive_before
            if not noun:
                spoken = RECORD_VERB + ('s' if low.endswith('s') else '')
        elif low in ('use', 'uses'):
            if prev not in _USE_NOUN_BEFORE:
                spoken = USE_VERB + ('es' if low == 'uses' else '')
        elif low == 'close':
            if prev not in _CLOSE_NEAR_BEFORE and nxt not in _CLOSE_NEAR_AFTER:
                spoken = CLOSE_VERB
        elif low == 'live':
            if prev not in _LIVE_VERB_BEFORE:
                spoken = LIVE_ADJ
        elif low == 'read':
            before2 = re.search(r"([A-Za-z][A-Za-z']*)\s+[A-Za-z][A-Za-z']*\s+$", text[:m.start()])
            prev2 = _bare(before2.group(1)) if before2 else ''
            if nxt == 'only':
                spoken = READ_NOW
            elif prev == 'not' and prev2 in _READ_NOW_BEFORE_NOT:
                spoken = READ_NOW
            elif prev == 'who' and nxt not in ('it', 'what', 'them', 'this', 'that'):
                spoken = READ_NOW
            elif prev in _READ_PAST_BEFORE or nxt == 'by':
                spoken = READ_PAST
            else:
                spoken = READ_NOW
        elif low == 'duplicate':
            if prev in _DUPLICATE_NOUN_BEFORE:
                spoken = DUPLICATE_NOUN
        if spoken:
            out.append(text[last:m.start()])
            out.append(_keep_case(word, spoken))
            last = m.end()
    out.append(text[last:])
    return ''.join(out)


# Words that belong to the label before them ("the To do card", "a One choice question"), or
# carry straight on from it, so no pause goes between.
_NO_PAUSE_BEFORE = {
    'group', 'groups', 'card', 'cards', 'question', 'questions', 'report', 'line', 'videos', 'video', 'message',
    'messages', 'details', 'dates', 'tab', 'tabs', 'page', 'pages', 'screen', 'button', 'list', 'row', 'rows',
    'section', 'switch', 'box', 'tile', 'step', 'steps', 'link', 'field', 'filter', 'heading', 'mark', 'title',
    'role', 'post', 'setting', 'settings', 'option', 'the', 'a', 'an', 'your', 'their', 'of', 'as', 'too',
    'right', 'off', 'you', 'such', 'again', 'once', 'twice',
}


def _label_pause(match):
    """A button's or screen's name of two or more words gets a short pause after it when the
    sentence carries on, so "Tap Mark the rest present to finish" isn't heard as one run."""
    label, gap, word = match.group(1), match.group(2), match.group(3)
    ended = label.rstrip().endswith(('?', '.', '!', ':', ','))
    if len(label.split()) >= 2 and not ended and word not in _NO_PAUSE_BEFORE:
        return f'{label},{gap}{word}'
    return f'{label}{gap}{word}'


# Said as written -> said like this. In order: earlier rules run first.
SAY = [
    # A label in bold, then the rest of the sentence.
    (r'\*\*(\d)\.\*\*', lambda m: _N[int(m[1])].capitalize() + ','),
    (r'\*\*([^*]+)\*\*(\s+)([a-z]+)', _label_pause),
    (r'\*\*', ''),
    (r'[’‘]', "'"), (r'[“”]', '"'), (r'…', ', '),
    (r'Way (\d):', lambda m: 'Way ' + _N[int(m[1])] + '.'),
    (r'&', 'and'),
    # Symbols the voice skips.
    (r'\b([Aa]|[Tt]he) ✕', r'\1 cross'), (r'✕', 'the cross'),
    (r'\b([Aa]) !(?=\s)', lambda m: m[1] + 'n exclamation mark'),
    (r'\bwith !(?=\s)', 'with an exclamation mark'),
    (r'(?<=\s)!(?=\s)', 'exclamation mark'),
    (r'📎\s*', ''), (r'✓\s*', ''), (r'\+ (?=Add)', ''),
    # Names of things.
    (r'firstpass-vision\.expo\.app', 'first pass vision, dot expo, dot app'),
    (r'playhq\.com', 'Play HQ dot com'),
    (r'FirstPass', 'First Pass'), (r'PlayHQ', 'Play HQ'),
    (r'\bTo-dos\b', "To do's"), (r'\bto-dos\b', "to do's"),
    (r'\bTo-do\b', 'To do'), (r'\bto-do\b', 'to do'),
    (r'\bWWCC\b', 'Working with Children Check'),
    (r'\bWWC\b', 'Working with Children'),
    (r'\bCSO\b', 'Child Safety Officer'),
    (r'\(physio\)', 'physio'),
    # Numbers.
    (r'1800 55 1800', 'one eight hundred, five five, one eight hundred'),
    (r'(?<![\d,])\b000\b', 'triple zero'),
    (r'\b([CR])-00(\d)(\d)\b', lambda m: m[1] + ', zero zero ' + _N[int(m[2])] + ' ' + _N[int(m[3])]),
    (r'\b5-4-3-2-1\b', 'five, four, three, two, one'),
    (r'\b3-2-1\b', 'three, two, one'),
    (r'1½', 'one and a half'),
    (r'\b(\d{1,2}):00 ?(am|pm)\b', r'\1 \2'),
    (r'\b(\d{1,2}):(\d\d) ?(am|pm)\b', r'\1 \2 \3'),
    (r'\b(\d+) MB\b', r'\1 megabytes'),
    (r'\b1 km\b', 'one kilometre'), (r'\b(\d+) km\b', r'\1 kilometre'),
    # A time in minutes and seconds, such as a Bronco of 4:58.
    (r'\b(\d{1,2}):(\d\d)\b', r'\1 \2'),
    (r"\b18s'", "eighteens'"), (r"\b18's", "eighteen's"), (r'\b18s\b', 'eighteens'),
    (r"\b13s\b", 'thirteens'),
    # Initials, spelt out so each letter is said, with the plural kept.
    (r'\bKPIs\b', "K P I's"), (r'\bKPI\b', 'K P I'),
    (r'\bOKRs\b', "O K R's"), (r'\bOKR\b', 'O K R'),
    (r'\bPDFs\b', "P D F's"), (r'\bPDF\b', 'P D F'),
    (r'\bIDs\b', "I D's"), (r'\bID\b', 'I D'),
    (r'\bMVP\b', 'M V P'), (r'\bCSV\b', 'C S V'), (r'\bBBQ\b', 'barbecue'), (r'\bAUSTEAM\b', 'Aus team'),
    (r'\bOK\b', 'okay'), (r'\bSA\b', 'S A'), (r'\bWA\b', 'W A'), (r'\bQR\b', 'Q R'), (r'\bTV\b', 'T V'), (r'\bPIN\b', 'pin'),
    (r'\bRPE\b', 'R P E'), (r'\bAI-ready\b', 'A-I ready'), (r'\bAI\b', 'A-I'), (r'\bAGM\b', 'A G M'), (r'\bGST\b', 'G S T'),
    # People.
    (r'\bPriya\b', 'Preeya'),
]

# Initials left as written because the voice already says them letter by letter.
SAID_AS_WRITTEN = {'HQ'}


def say(text):
    """The words handed to the voice for one caption."""
    for pattern, spoken in SAY:
        text = re.sub(pattern, spoken, text)
    text = _homographs(text)
    return re.sub(r'\s+', ' ', text).strip()


def unknown_initials(text):
    """Capital-letter initials in a caption that no rule covers, so the voice would guess."""
    spoken = say(text)
    return sorted({w for w in re.findall(r'\b[A-Z]{2,}s?\b', spoken) if w not in SAID_AS_WRITTEN})


if __name__ == '__main__':
    import sys
    for line in sys.argv[1:] or sys.stdin.read().splitlines():
        print(say(line))
