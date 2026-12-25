import json,os,subprocess,sys,datetime as D
from concurrent.futures import ThreadPoolExecutor
now=D.datetime.utcnow()
def sh(y,m,d,h,mi): return str((D.datetime(y,m,d,h,mi)-now).total_seconds()/3600)
THU=(2026,8,13,17,40);S10=(2026,9,10,18,30);FRI=(2026,8,14,17,30);THU2=(2026,8,20,17,45);SEP=(2026,9,4,16,30)
C=[('Cam Roberts','Casey Miller'),('Kim Walsh','Morgan Ellis'),('Jess Patel','Sam Rivera'),('Ria Kaur','Finley Hart'),('Casey Nguyen','Robin Shaw'),('Perry Lakes Reserve','Bayside Courts'),('Perry Lakes','Bayside Courts'),('HBF Arena','Bayside Courts'),('State Netball Centre','Bayside Netball Centre'),('200 Selby Street','Beach Road'),('200 Selby St','Beach Rd'),('Mixed Open Squad','20 & Under Squad'),('Mixed Open','20 & Under'),('Lena Ortiz','Leo Ortiz'),('Mia Chen','Max Chen'),('Mia%20Chen','Max%20Chen')]
TR=('Committee meeting','Thursday training');TR2=('Clubrooms, 12 Beach Rd','Bayside Courts, Court 3')
JO=[('Alex Nguyen','Tess Doyle'),('Jordan Kim','Nia Cole'),('Mixed Open Squad','20 & Under Squad'),('Mixed Open','20 & Under'),('17 & Under A','20 & Under'),('17 & Under Squad','20 & Under Squad')]
FAM=[('Alex Morgan','Logan Doyle'),('Riley Morgan','Tess Doyle'),('Riley%20Morgan','Tess%20Doyle'),('Jordan Ellis','Casey Miller'),('Sam Patel','Finley Hart'),('Matt (Admin)','Dana Price (Admin)'),('Jesse Morgan','Ruby Doyle')]
DA=[('"Matt"','"Dana Price"'),('by Matt','by Dana Price')]
MSG=[('Training moves to Lords Oval tonight, 6:30 start. Bring a light and dark top, and plenty of water. Discs are in the shed if you need one.','Training moves to Court 3 tonight, still 6:00. Bring your bib and plenty of water.')]
OPEN=[('Open Squad','20 & Under Squad'),('Open A','20 & Under')]
KP=[('Mia Chen','Alex Tran'),('Mia%20Chen','Alex%20Tran'),('Sam Rivera','Casey Miller'),('17 & Under Squad','20 & Under Squad'),('17 & Under','20 & Under'),('Jess Okafor','Alex Tran'),
 ('Become a reliable goal shooter','Plan and run a session alone'),('Ready for the 20 & Under team at the state carnival.','Ready to take a team next season.'),('Shooting percentage at training','Session plans written'),('Extra shooting sessions','Sessions run alone'),('Turnovers in the circle a game','Coaching courses finished'),
 ('"target":75,"unit":"%"','"target":8,"unit":"plans"'),('"baseline":55,"current_value":68','"baseline":null,"current_value":5'),('"target":12,"unit":"sessions"','"target":4,"unit":"sessions"'),('"current_value":7','"current_value":2'),('"target":2,"unit":null,"lower_is_better":true,"baseline":5,"current_value":3','"target":2,"unit":"courses","lower_is_better":false,"baseline":null,"current_value":1'),
 ('Great work on shooting: up from 55% to 68%. Keep the extra sessions going and work on holding space in the circle.','Your sessions are clear and the players trust you. Next, run a whole Thursday on your own.'),
 ('"team_role":"athlete","coach_title":null','"team_role":"coach","coach_title":"assistant_coach"'),('"role":"athlete"','"role":"coach","x":0')]
GD=[('Comets','Unicorns'),('Every player gets a shot on goal','Everyone calls for the ball'),('Alex Nguyen','Tess Doyle'),('2026-11-24','2026-08-15'),('20261124','20260815'),('20261126','20260820'),('20261128','20260822'),('black and gold','navy and orange'),('Win 80% of our centre passes','Win the third quarter'),('A big last quarter. Centre passes were the difference.','A big third quarter. That was the difference.')]
GOAL=JO+[('Swan Districts','Unicorns'),('Round 6','Round 9')]
PLAY=JO+[('Hawks','Unicorns'),('Round 5','Round 9'),('Keep them under 40 goals','Win the third quarter'),('Held them to 38. Great pressure through the mid-court.','14 to 9. Fresh legs, and everyone talking.'),('Shoot at 80% or better','Receive three centre passes every quarter'),('Started well (9 from 10) but rushed my shots in the last quarter, 14 from 20 overall.','Got there in three quarters. The last one got away from me.')]
INJ=[('Lena Ortiz','Kai Thompson'),('Alex Nguyen','Jordan Reid'),('Priya Shah','Leo Ortiz'),('Ria Kaur','Finley Hart'),('Rolled it landing a layout at Sunday training. Swollen, saw the physio on Monday.','Landed badly in the last quarter against the Unicorns.'),('Rolled it landing a layout at Sunday training.','Landed badly in the last quarter against the Unicorns.'),('Light jumping only, no layouts','No jumping yet'),('Mixed Open Squad','20 & Under Squad')]
ANS=[('Chloe Martin','Caleb Martin'),('Emily Clarke','Ethan Clarke'),('Isla Brown','Isaac Brown'),('Ruby Singh','Ravi Singh'),('Lily Evans','Luke Evans')]
u=lambda n:f'00000000-0000-0000-0000-{n:012d}'
P=dict
PN=[('Bee stings (anaphylaxis)','Peanuts (anaphylaxis)'),('Bee sting: EpiPen','Allergic reaction: EpiPen')]
S=[
('signin','club-code.mjs','',THU,[('Hawks','Bayside'),('hawks','bayside')],P(like='sign-in-hawks')),
('join-request','date-of-birth.mjs','request',THU,[('Riley Lee','Tess Doyle'),('riley@','tess@'),('sam.lee@','logan@'),('17 & Under Squad','20 & Under Squad'),('2013-03-14','2010-03-14'),('2026-10-12','2026-08-12'),('Mixed Open Squad','Seniors Squad')],P(like='join-request')),
('t-admin','committee-wwcc.mjs','todos',THU,DA,P(path='/')),
('t-admin2','committee-wwcc.mjs','todos',THU,DA,P(path='/',scroll=360)),
('t-clear','committee-wwcc.mjs','todos',THU2,DA+[('"wwcc_missing":3,"wwcc_expiring":1,"wwcc_to_validate":2,"wwcc_to_link":3,"wwcc_people":6,"minors_without_guardian":2,"turning_18":1','"wwcc_missing":0,"wwcc_expiring":0,"wwcc_to_validate":0,"wwcc_to_link":0,"wwcc_people":0,"minors_without_guardian":0,"turning_18":0')],P(path='/')),
('plan','session-plans.mjs','',THU,JO,P(path='/')),
('t-coach','user-guide.mjs','coach',THU,JO+[('Priya Shah','Leo Ortiz')],P(path='/',wait=3500)),
('t-manager','user-guide.mjs','manager',THU,JO+[TR,TR2],P(path='/',wait=3500)),
('t-athlete','session.mjs','athlete',THU,JO,P(path='/',wait=3500)),
('t-athlete2','user-guide.mjs','athlete',THU,JO+[TR,TR2],P(path='/',wait=3500)),
('t-priya','user-guide.mjs','athlete',THU,[('Alex Nguyen','Priya Shah')]+JO[1:]+[TR,TR2],P(path='/',wait=3500)),
('t-guardian','guardian-card.mjs','home',THU,FAM,P(path='/')),
('t-committee','preferred-name.mjs','committee',THU,[('Kimberley Walsh','Morgan Ellis'),('"preferred_name":"Kim"','"preferred_name":"Morgan"'),('Secretary','President')],P(path='/')),
('t-physio','user-guide.mjs','physio',THU2,JO+[TR,TR2],P(path='/',wait=3500)),
('family','guardian-card.mjs','home',THU,FAM,P(path='/family')),
('wwcc','reports.mjs','admin',THU,DA,P(like='report-wwcc')),
('wwcc-expiring','reports.mjs','admin',THU,[('Dana Lowe','Robin Vale'),('Priya Shah','Kit Marsh')],P(path='/admin/reports/wwcc',click=['Expire within 60 days'])),
('role-paused','kpis.mjs','athlete',THU,[('Mia Chen','Robin Vale'),('"role":"athlete"','"role":"coach"'),('17 & Under Squad','20 & Under Squad')],P(path='/')),
('members','user-guide.mjs','members',THU,JO+DA,P(path='/admin')),
('team-admin','captains.mjs','admin',THU,JO+[('Alex Nguyen','Tess Doyle')],P(path='/team/'+u(111))),
('fixtures','playhq-check.mjs','admin',THU,[('Australian Championships · Summer 2025/26','State League · Winter 2026'),('WA Open','State League'),('Mixed Open A','20 & Under')],P(like='2-refresh-check',click=[])),
('c-reports','reports.mjs','committee',THU,[],P(like='committee-reports')),
('integrity','reports.mjs','admin',THU,[],P(like='report-integrity')),
('attendance','reports.mjs','admin',THU,[],P(like='report-attendance')),
('checkins','check-ins.mjs','coach',THU,JO+[('Priya Shah','Leo Ortiz'),('Hamstring still tight, slept badly','Up late with an assignment')]+OPEN,P(like='5-coach-board')),
('register0','attendance.mjs','coach',THU,JO,P(path='/attendance/new')),
('register','attendance.mjs','coach',THU,JO,P(like='2-take-attendance')),
('register2','attendance.mjs','coach',THU,JO,P(path='/attendance/new',click=['Mark rest present'])),
('med-team','medical.mjs','team',THU,OPEN+[('Taylor Brooks','Priya Shah')],P(like='medical-team')),
('med-coach','medical.mjs','coach',THU,[('Taylor Brooks','Priya Shah'),('Brooks','Shah')]+PN,P(like='medical-coach',height=1300)),
('med-viewed','medical.mjs','athlete',THU,[('Taylor Brooks','Priya Shah'),('Brooks','Shah'),('Jordan Ellis','Casey Miller'),('Sam Patel','Finley Hart')]+PN,P(like='medical-details',height=1700)),
('receipts','messages.mjs','coach',THU,[('Cam Roberts','Sam Rivera')]+JO+MSG,P(like='5-read-receipts')),
('msg-new','message-questions.mjs','coach',THU,[('17 & Under Squad','20 & Under Squad'),('Extra session this Friday, 5:30 at Lords Oval, to work on our zone defence before the semi. Can you make it?','Extra game this Sunday, 10:00 at Bayside Courts. Can you play?')],P(like='message-question-new')),
('msg-answers','message-questions.mjs','answers',THU,ANS+[('Cam Roberts','Sam Rivera'),('17 & Under Squad','20 & Under Squad'),('Extra session this Friday, 5:30 at Lords Oval, to work on our zone defence before the semi. Can you make it?','Extra game this Sunday, 10:00 at Bayside Courts. Can you play?')],P(like='message-question-answers',height=1300)),
]+[(f'ci{i}','check-ins.mjs','athlete',THU,JO+OPEN,P(path='/',click=['Do your daily check-in'],**({'then':{'press':a}} if a else {}))) for i,a in enumerate([[],['Well'],['Well','A little sore'],['Well','A little sore','Relaxed']])]+[
('ci4','check-ins.mjs','athlete',THU,JO+OPEN,P(path='/',click=['Do your daily check-in'],then={'press':['Well','A little sore','Relaxed','Good']})),
('absence','family-attendance.mjs','',THU,[('Riley Morgan','Tess Doyle'),('Riley%20Morgan','Tess%20Doyle'),('West Coast Fever','Study'),('State League final','Finals'),('National team','Family event')],P(like='report-absence',click=['Caring duties'],fill={})),
('hours-log','community-hours.mjs','log',THU,[],P(like='community-hours-log')),
('hours-approve','community-hours.mjs','approve',THU,[('Mia Chen','Tess Doyle')],P(like='community-hours-approve')),
('hours','community-hours.mjs','athlete',THU,[('AUSTEAM','for squad'),('Mia Chen','Tess Doyle')],P(like='community-hours-athlete')),
('locked','link-codes.mjs','locked',THU,[('Riley Lee','Tess Doyle'),('Sam Lee','Logan Doyle'),('2013-03-14','2010-03-14')],P(path='/')),
('g-messages','messages.mjs','guardian',THU,DA+[('"Matt"','"Dana Price"')]+MSG+[('Jordan Nguyen and Riley Nguyen','Tess Doyle'),('Jordan Nguyen','Tess Doyle'),('Riley Nguyen','Ruby Doyle'),('Alex Nguyen','Logan Doyle'),('15 & Under Squad','20 & Under Squad')],P(path='/messages')),
('consent','consents.mjs','consent',THU,FAM,P(like='consent')),
('records','record-access.mjs','guardian',THU,FAM+DA,P(like='records-guardian')),
('rc1','concerns.mjs','raise',THU,[],P(like='raise-concern')),
('rc2','concerns.mjs','raise',THU,[('A parent on the sideline was shouting at the 15s after the game','An adult was shouting at the juniors after the game')],P(like='raise-concern-form')),
('rc3','concerns.mjs','raise',THU,[],P(like='raise-concern-name')),
('jo-today','concerns.mjs','clocks',THU,[],P(path='/')),
('cn-urgent','concerns.mjs','lights',THU,[('"Matt"','"Jo Bennett"')],P(path='/')),
('concern','concerns.mjs','concern',THU,[('A parent on the sideline was shouting at the 15s and grabbed one girl by the arm after the game. She looked upset and left with her mum.','An adult was shouting at the juniors after the game. One of them left upset.'),('A parent at the Saturday game','An adult at the Saturday game'),('2026-10-11','2026-08-08'),('2026-10-12','2026-08-09'),('2026-11-02','2026-08-12'),('2026-11-09','2026-08-13')],P(path='/concerns/'+u(501),height=2400)),
('escalation','concerns.mjs','escalation',THU,[('A parent on the sideline was shouting at the 15s and grabbed one girl by the arm after the game. She looked upset and left with her mum.','An adult was shouting at the juniors after the game. One of them left upset.'),('A parent at the Saturday game','An adult at the Saturday game'),('2026-10-11','2026-08-08'),('2026-10-12','2026-08-09'),('2026-11-02','2026-08-12'),('2026-11-09','2026-08-13')],P(like='concern-escalation',height=2400)),
('goals-todo','goals.mjs','athlete',THU,GOAL,P(path='/')),
('goals-team','goals.mjs','coach',THU,GOAL,P(like='12-team-goals-open')),
('goals-set','goals.mjs','athlete',THU,GOAL+[('Win at least 3 centre pass receives each quarter','Receive three centre passes every quarter')],P(like='3-set-goals')),
('gd-before','game-day-card.mjs','before',None,GD,P(like='game-day-card')),
('gd-after','game-day-card.mjs','after',None,GD,P(like='game-day-card-after')),
('reflect','goals.mjs','athlete',THU2,PLAY,P(like='4-reflect',to='Personal goals')),
('reflected','goals.mjs','reflect',THU2,PLAY,P(like='6-reflected',to='Personal goals')),
('team-review','goals.mjs','coach',THU2,PLAY,P(like='13-team-goals-review')),
('kpi-add','kpis.mjs','add',THU,KP,P(like='kpis-add')),
('kpi-sheet','kpis.mjs','athlete',THU,KP[:-1]+[('"role":"athlete"','"role":"coach"'),('"wwcc_expires_on":null','"wwcc_expires_on":"2028-03-01"'),('"wwcc_number":null','"wwcc_number":"WWC0100009"')],P(like='kpis-athlete',height=2400)),
('kpi-review','kpis.mjs','review',THU,KP[:-1],P(like='kpis-review',height=2400)),
('kpi-committee','kpis.mjs','committee',THU,[('Sam Rivera','Casey Miller'),('Jess Okafor','Alex Tran'),('Priya Shah','Sam Rivera'),('17 & Under Squad','20 & Under Squad')],P(like='kpis-committee')),
('inj-confirm0','injuries.mjs','physio',THU2,[('Priya Shah','Tess Doyle'),('Lena Ortiz','Jordan Reid'),('Right shoulder','Left ankle'),('No layouts or overhead throws','No jumping yet'),('2026-08-14','2026-08-15'),('Sore after a layout bid.','Landed badly in the last quarter against the Unicorns.')],P(like='physio-injury-open')),
('inj-confirm','injuries.mjs','physio',THU2,[('Priya Shah','Tess Doyle'),('Lena Ortiz','Jordan Reid'),('Right shoulder','Left ankle'),('No layouts or overhead throws','No jumping yet'),('2026-08-14','2026-08-15'),('Sore after a layout bid.','Landed badly in the last quarter against the Unicorns.'),('Seen at training: AC joint sprain, full range, sore overhead. Ice after sessions.','Seen at training: mild sprain, still swollen. Ice and gentle movement.')],P(like='injury-confirm',height=1300)),
('inj-coach','injuries.mjs','coach',THU2,INJ+[('2026-08-25','2026-09-03'),('2026-08-04','2026-08-15')],P(path='/injuries')),
('inj-ask','injuries.mjs','athlete',S10,INJ+[('2026-08-25T','2026-08-20T'),('2026-08-25','2026-08-15'),('2026-09-15','2026-09-03'),('Jo Mitchell','Kerry Mitchell')],P(like='4-ask-for-clearance',height=1500)),
('inj-endorse','injuries.mjs','coach',S10,[('Priya Shah','Jordan Reid'),('Right hamstring','Left ankle'),('Strain during sprints.','Landed badly in the last quarter.'),('No sprinting','No jumping yet'),('2026-08-16','2026-08-15'),('2026-09-10"','2026-09-03"')],P(like='6-coach-endorse')),
('inj-accept','injuries.mjs','committee',S10,[('Priya Shah','Leo Shaw'),('Tom Becker','Jordan Reid'),('Concussion','Left ankle'),('Return-to-play protocol stage 4','None'),('2026-08-21','2026-08-15'),('2026-09-12"','2026-09-03"'),('Collision going for a disc.','Landed badly in the last quarter against the Unicorns.')],P(like='8-committee-accept')),
('inj-cleared','injuries.mjs','coach',S10,[('Priya Shah','Leo Shaw'),('Sam Lee','Jordan Reid'),('Left knee','Left ankle'),('2026-07-02','2026-08-15'),('2026-06-11T','2026-09-10T'),('2026-06-10T','2026-09-10T'),('2026-06-08T','2026-09-09T'),('2026-05-13T','2026-08-15T'),('2026-08-11','2026-09-03'),('"document_removed_at"','"x_removed"'),('"author_name":"Jordan Reid","kind":"reported"','"author_name":"Casey Miller","kind":"reported"'),('Twisted it cutting.','Landed badly in the last quarter against the Unicorns.')],P(path='/injuries/'+u(805),height=1500)),
('inj-conc','injuries.mjs','concussion',THU2,[('Alex Nguyen','Quinn Harris')],P(like='injury-concussion')),
]
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.environ.get('OUT',HERE+'/shots');os.makedirs(OUT,exist_ok=True);only=set(sys.argv[1:])
def run(t):
    n,fx,mode,clk,ren,s=t
    env=dict(os.environ,FIX=fx,SHOTS=json.dumps([dict(name=n,**s)]),REN=json.dumps(ren+C))
    OK={'wwcc_number':'WWC0100001','wwcc_expires_on':'2028-03-01','wwcc_verified_at':'2026-05-01T00:00:00Z','wwcc_validated_at':'2026-05-01T00:00:00Z','wwcc_validated_on':'2026-05-01','wwcc_registered_at':'2026-05-01T00:00:00Z','wwcc_registered_on':'2026-05-01','wwcc_org_registered_at':'2026-05-01T00:00:00Z'}
    env['SETOBJ']=json.dumps({x:OK for x in('Dana Price','Casey Miller','Morgan Ellis')})
    if clk:env['CLOCK_SHIFT_HOURS']=sh(*clk)
    if fx=='game-day-card.mjs':env['PHASE']=mode
    elif mode:env['MODE']=mode
    r=subprocess.run(['node','shoot.mjs',HERE+'/cap.mjs',OUT],cwd=HERE+'/../screenshots',env=env,capture_output=True,text=True)
    e=[l for l in (r.stdout+r.stderr).splitlines() if 'PAGEERROR' in l or 'Error' in l[:60]]
    return n,os.path.exists(f'{OUT}/{n}.png'),e[:1]
if __name__=='__main__':
    todo=[t for t in S if not only or t[0] in only]
    for t in todo:
        try:os.remove(f'{OUT}/{t[0]}.png')
        except OSError:pass
    with ThreadPoolExecutor(6) as ex:
        for n,ok,e in ex.map(run,todo):
            if not ok or e:print(n,ok,e)
    print('done',len(todo))
