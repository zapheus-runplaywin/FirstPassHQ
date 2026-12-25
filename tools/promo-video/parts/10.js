// Part 10. Everyone: if something doesn't feel right?
const JOB=t=>{cam(1000,600,1.25);meeting()};
const lone=(t,o={})=>{bench();benchTop();act(o.ch||PRIYA,{x:o.x||640,y:985,s:1.42,do:o.do||[[0,'sitsad']],face:o.face||[[0,'sad']],shadow:0},t)};
part(10,[
 {l:['1'],mood:'calm',amb:'night',draw(t,s){cam(lerp(960,900,ease(t/s.D)),lerp(640,660,ease(t/s.D)),lerp(1,1.12,ease(t/s.D)));eve(1);lone(t);[NIA,LEO].forEach((c,i)=>act(c,{x:1250+i*200,y:870,s:1.15,go:[[.2,5.5,2150+i*200]],face:[[0,'grin']],seed:i},t));g.restore();g.save();qcard(9,1400,300,760,t,{at:s.a('1.2')-.1,h:.56})}},
 {l:['2'],mood:'calm',amb:'night',draw(t,s){g.fillStyle=C.navy;g.fillRect(0,0,W,HH);const k=ease(seg(t,0,.8));g.globalAlpha=k;wrapText('If something doesn’t feel right, who do I tell?',960,420+6*Math.sin(t*.8),84,1300,108,'#fff');g.globalAlpha=1;line([[960-260*k,620],[960+260*k,620]],8,C.orange)}},
 {l:['3'],mood:'calm',amb:'night',side:'l',draw(t,s){const a=s.a('3.1'),b=s.a('3.2');appShot(EVE(1,1050,620,1.22),PRIYA,s=>[{at:0,s:'t-priya',r:[[a+.8,204,14,170,46]],tap:[[b-.35,290,38]]},{at:b-.1,s:'rc1',r:[[b+.5,22,372,346,172]],tap:[[b+2.2,195,806]]},{at:b+2.4,s:'rc3',r:[[b+2.7,16,360,356,50]],tap:[[b+3.5,252,387]]}],{act:{do:[[0,'phone']]},face:s=>[[0,'downworry'],[b+3.2,'down']]})(t,s)}},
 {l:['4'],mood:'calm',amb:'room',side:'l',draw:appShot(JOB,JO,s=>[{at:0,s:'jo-today',r:[[1,22,164,346,132],[s.a('4.1')+2.4,22,298,346,122]]}],{face:s=>[[0,'down'],[1.2,'downworry']],extra:(t,s)=>nameTag('Jo','Child Safety Officer',60,60,t,.8)})},
 {l:['5'],mood:'calm',amb:'room',side:'l',draw:appShot(JOB,JO,s=>[{at:0,s:'concern',r:[[s.a('5')+.7,16,82,358,126],[s.a('5')+4.4,16,770,358,122]]}],{static:1,in:0,face:s=>[[0,'down']]})},
 {l:['6'],mood:'calm',amb:'room',side:'l',draw:appShot(JOB,JO,s=>[{at:0,s:'concern',r:[[s.a('6.2')-.3,16,566,358,204]]},{at:s.a('6.3')-.1,s:'jo-today',r:[[s.a('6.3')+.4,22,420,346,122]]},{at:s.a('6.3')+2.4,s:'escalation',r:[[s.a('6.3')+2.7,16,586,358,264]]}],{static:1,in:0,face:s=>[[0,'down']]})},
 {l:['7'],mood:'warm',amb:'night',iris:1,post:2,draw(t,s){cam(900,660,1.14);eve(1);bench();benchTop();act(PRIYA,{x:640,y:985,s:1.42,do:[[0,'sitsad'],[3.4,'sit'],[5,'sittalk']],face:[[0,'sad'],[3.4,'calm'],[5,'happy']],shadow:0},t);
   act(JO,{x:1560,y:985,s:1.45,flip:1,go:[[0,1.7,960]],do:[[0,'idle'],[1.8,'sit'],[4,'sittalk'],[5.2,'sit']],face:[[0,'calm'],[2,'happy']],shadow:0,seed:2},t);g.restore();g.save();nameTag('Jo','Child Safety Officer',90,90,t,1.2);qcard(9,1530,210,580,t,{at:.6,tick:s.a('7.2')+.8,h:.56})}},
]);
