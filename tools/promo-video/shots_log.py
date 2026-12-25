# python3 shots_log.py : retakes the Log an injury screens (log0 to log3) for part 13; log2 is the tall one
import json,os,subprocess,datetime as D,sys
sh=str((D.datetime(2026,8,15,4,20)-D.datetime.utcnow()).total_seconds()/3600)
ren=[('Alex Nguyen','Jordan Reid'),('Mia Chen','Tess Doyle'),('Priya Shah','Max Chen'),('Lena Ortiz','Leo Ortiz'),('Mixed Open Squad','20 & Under Squad'),('Cam Roberts','Casey Miller')]
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.environ.get('OUT',HERE+'/shots')
f=[['For example, left ankle','Left ankle'],['What happened, where and when, and what first aid was given','Landed badly in the last quarter. Ice pack, off the court.']]
b=dict(path='/injuries/log',wait=2500)
S=[dict(b,name='log0'),dict(b,name='log1',click=['Jordan Reid']),dict(b,name='log2',click=['Jordan Reid'],fill=f,height=1300),dict(b,name='log3',click=['Jordan Reid'],fill=f,then=dict(click=['Log injury']))]
e=dict(os.environ,FIX='injuries.mjs',MODE='coach',SHOTS=json.dumps(S),REN=json.dumps(ren),SETOBJ='{}',CLOCK_SHIFT_HOURS=sh,KEEP_GOING='1')
r=subprocess.run(['node','shoot.mjs',HERE+'/cap.mjs',OUT],cwd=HERE+'/../screenshots',env=e,capture_output=True,text=True,timeout=100);print((r.stdout+r.stderr)[-900:])
