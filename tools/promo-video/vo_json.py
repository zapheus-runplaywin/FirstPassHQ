# python3 vo_json.py : lengths of every spoken line, from lines/ -> vo.json
import json,soundfile as sf
c=json.load(open('caps.json'))['timeline'];o=json.load(open('lines/order.json'))
json.dump({x['text']:round(sf.info(f'lines/{h}.wav').duration,3) for x,h in zip(c,o)},open('vo.json','w'),ensure_ascii=False)
