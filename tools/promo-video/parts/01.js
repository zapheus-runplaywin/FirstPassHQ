// Part 1. The club
const kidsPlay=(t,y,x0)=>{for(let i=0;i<3;i++)act(KID(i),{x:x0+i*150,y:y+i*14,s:1,flip:i===2,do:[[0,i===1?'cheer':'guard']],face:[[0,'grin']],seed:i,lift:u=>i===1?jump(u,.3,34,.8):0},t)};
part(1,[
 {l:['1'],pre:1.5,post:.5,mood:'warm',amb:'night',draw(t,s){cam(lerp(1080,960,ease(t/7)),lerp(560,600,ease(t/7)),lerp(1.24,1.04,ease(t/7)));eve(0);kidsPlay(t,800,1150);
   act(SAM,{x:300,y:900,s:1.3,go:[[0,3.4,640]],do:[[0,'carry']],carryw:1,face:[[0,'happy']],hold:(p,l)=>{if(l==='mid')ballBag(p.hl[0]+6,p.hl[1]+50)}},t);
   act(DANA,{x:1700,y:960,s:1.45,flip:1,do:[[0,'phone'],[4.2,'wave']],face:[[0,'downworry'],[4.2,'happy']],nophone:t>4.2},t);
   g.restore();g.save();const a=s.a('1.1'),k=over(seg(t,a-.9,a-.2));if(k>0){g.save();g.translate(960,235);g.scale(k,k);rr(-470,-125,940,250,28,C.navy,8);crest(-330,0,1.75);text('Bayside Bullets',-205,-38,70,'#fff',{a:'left'});text('Netball Club',-203,48,54,C.gold,{a:'left'});g.restore();cue('pop',a-.9)}
   const b=over(seg(t,s.a('1.2')+.3,s.a('1.2')+.9));if(b>0){g.save();g.translate(960,425);g.scale(b,b);rr(-350,-40,700,80,18,C.orange,6);text('A made-up club. Real problems.',0,2,39);g.restore()}}},
 {l:['2'],mood:'warm',amb:'night',draw(t,s){const g2=s.a('2.2');cam(lerp(900,1000,t/s.D),650,1.12);eve(0);
   const row=[[0,980,1],[1,1080,1],[2,1180,1]];row.forEach(([i,x])=>act(KID(i),{x:x-560,y:800,s:.95,do:[[0,i%2?'wave':'idle']],face:[[0,'grin']],seed:i,lift:u=>jump(u,.4+i*.12,20,.9)},t));
   [NIA,TESS,PRIYA,JORDAN].forEach((c,i)=>act(c,{x:800+i*165,y:905+(i%2)*26,s:1.35,flip:i>1,do:[[0,'idle'],[1+i*.2,i%2?'hips':'thumb']],face:[[0,'happy'],[1.2,'grin']],seed:i+3},t));
   [LEO,MAX].forEach((c,i)=>act(c,{x:1500+i*170,y:850+i*20,s:1.35,flip:1,do:[[0,'folded']],face:[[0,'happy']],seed:i+9},t));
   g.restore();g.save();[['Juniors',330,s.a('2.1')+.3],['20 & Under',930,s.a('2.1')+.8],['Seniors',1560,s.a('2.1')+1.25]].forEach(([x,X,a])=>{const k=over(seg(t,a,a+.5));if(k<=0||t>g2-.25)return;cue('pop',a);g.save();g.translate(X,130);g.scale(k,k);rr(-165,-44,330,88,20,'#fffaf0',6);text(x,0,3,44,C.navy);g.restore()});
   const D=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],k=over(seg(t,g2-.2,g2+.4));if(k>0){g.save();g.translate(960,130);g.scale(k,k);rr(-700,-92,1400,184,22,C.navy,7);D.forEach((d,i)=>{const on=i===3&&t>g2+.5||i===5&&t>g2+1.7,x=-600+i*200;rr(x-88,-72,176,144,14,on?(i===3?C.orange:C.gold):'#25365f',5);text(d,x,on?-34:0,40,on&&i===5?C.navy:'#fff');if(on){cue('pop',i===3?g2+.5:g2+1.7);text(i===3?'Training':'Game',x,28,32,i===5?C.navy:'#fff')}});g.restore()}}},
 {l:['3'],mood:'warm',amb:'night',draw(t,s){cam(lerp(960,1000,t/s.D),610,1.14);eve(1);const P=[[DANA,'Dana','Admin'],[CASEY,'Casey','Coach'],[SAM,'Sam','Manager'],[LOGAN,'Logan','Parent']];
   P.forEach(([c,n,r],i)=>{const a=s.a('3.1')+.7+i*.55,x=400+i*375;act(c,{x:x+(i%2?700:-700),y:1010,s:1.5,go:[[a-1.0,a,x]],do:[[0,'idle'],[a+.2,['wave','folded','thumb','hips'][i]],[a+2,'idle'],[s.a('3.2')+.4+i*.3,['talk','thumb','talk','wave'][i]]],face:[[0,'happy'],[s.a('3.2')+.3,'grin']],flip:i>1,seed:i*2},t)});g.restore();g.save();
   P.forEach(([c,n,r],i)=>nameTag(n,r,[190,610,1040,1500][i]-20,40,t,s.a('3.1')+.8+i*.55))}},
 {l:['4'],mood:'calm',draw(t,s){g.fillStyle='#2b4a7d';g.fillRect(0,0,W,HH);for(let i=0;i<40;i++)el(rnd(i)*W,rnd(i+50)*HH,4,4,'rgba(255,255,255,.12)');fourCorners(t,[s.a('4.2'),s.a('4.3'),s.a('4.4'),s.a('4.5')],0);
   act(DANA,{x:960,y:905,s:1.75,shadow:1,do:[[0,'idle'],[s.a('4.2'),'think'],[s.a('4.3')+.2,'shrug'],[s.a('4.4')+.2,'heads']],face:[[0,'calm'],[s.a('4.2'),'worry'],[s.a('4.4'),'wobble']],turn:[[0,1],[s.a('4.3'),0],[s.a('4.4'),1],[s.a('4.5'),0]]},t)}},
 {l:['5'],mood:'calm',post:1.6,draw(t,s){g.fillStyle='#2b4a7d';g.fillRect(0,0,W,HH);for(let i=0;i<40;i++)el(rnd(i)*W,rnd(i+50)*HH,4,4,'rgba(255,255,255,.12)');const k=ease(seg(t,.3,2.6));fourCorners(t+9,[0,0,0,0],k);
   act(DANA,{x:960,y:905,s:1.75,do:[[0,'heads'],[2.2,'shrug'],[s.a('5.2'),'idle']],face:[[0,'wobble'],[2.2,'worry'],[s.a('5.2')+.3,'firm']]},t);if(t>.2){cue('low',.3);const q=over(seg(t,.4,1));for(let i=0;i<4;i++){const an=t*1.1+i*TAU/4;text('?',960+[-330,-210,210,330][i]*q,360-Math.sin(t*3+i)*22,96,C.orange,{out:14})}}}},
]);