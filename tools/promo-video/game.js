// ---- poses
const GUARD=t=>({hy:-140+5*Math.sin(t*7),lean:.14,bend:4,fl:[44+4*Math.sin(t*3.5),0],fr:[-44,0],hl:[112,-262+9*Math.sin(t*6)],hr:[-84,-258+9*Math.cos(t*6)],el:1,er:-1,tw:4*Math.sin(t*3)});
const CHEST={hy:-150,lean:.06,bend:3,fl:[44,0],fr:[-38,0],hl:[64,-236],hr:[34,-232],el:1,er:1};
const WIND={hy:-140,lean:-.1,bend:-3,fl:[44,0],fr:[-42,0],hl:[44,-232],hr:[16,-228],el:1,er:1,head:.06};
const PUSH={hy:-146,lean:.32,bend:10,fl:[74,0],fr:[-46,0],tr:.5,hl:[156,-268],hr:[146,-258],el:1,er:1,head:-.1};
const FOLLOW={hy:-150,lean:.2,bend:6,fl:[70,0],fr:[-42,0],tr:.3,hl:[138,-222],hr:[118,-212],el:1,er:1};
// ---- shot A: the game in play
function shotA(t){const P1=1.35,C1=1.95,P2=2.95;cam(H(t,[[0,860],[1.4,930],[2.4,1130],[4.6,1290]]),655,lerp(1.06,1.14,t/4.5));bg();board(2010,250,.86,'43','41');
 const pass=u=>({p:K(u,[[0,CHEST],[.55,{...CHEST,lean:-.02,tw:-8,head:.1}],[1.12,WIND],[P1,PUSH],[P1+.3,FOLLOW],[2.3,{...STAND,hy:-160,fl:[36,0],fr:[-30,0]}]]),x:470,y:1000,s:1.42,face:{m:u<1?'closed':'yell',b:-.5,lx:1,blink:blink(u,.6)},handL:'hold',handR:'hold'});
 const V=430*1.3;const nia=u=>{const x0=1190-V*1.45;if(u<1.45)return{p:runP((u-1.45)/.62),x:x0+V*u,y:960,s:1.3,face:{m:'grin',lx:-1},handL:'fist',handR:'fist'};
   const k=u-1.45,drift=70*outq(k/.5),x=1190+drift;const r=runP(0);const p=K(u,[[1.45,{...r,hl:[20,-250],hr:[-40,-240]}],[1.72,{hy:-132,lean:-.12,bend:-4,fl:[36,0],fr:[2,0],hl:[-70,-262],hr:[-86,-250],el:1,er:1,head:.1}],[C1,{hy:-136,lean:-.02,bend:0,fl:[48,0],fr:[-10,0],hl:[-20,-236],hr:[-46,-232],el:1,er:1}],[2.4,{...CHEST,hl:[74,-250],hr:[40,-246]}],[2.72,WIND],[P2,{...PUSH,hl:[130,-320],hr:[116,-316],lean:.2}],[P2+.3,{...FOLLOW,hl:[126,-280],hr:[108,-276]}],[4.2,{...STAND,hy:-158}]]);
   p.fr=[(1190+48*1.3-14-x)/1.3,p.fr[1]];return{p,x,y:960,s:1.3,face:{m:u<C1+.1?'gasp':u<P2?'closed':'yell',lx:u<C1?-1:1,b:u>2.3?-.6:0,up:u<C1?.6:0},handL:'open',handR:'open'}};
 actor({...OPP2,bib:'GA'},u=>({p:GUARD(u),x:840+26*Math.sin(u*2.3),y:830,s:1.12,flip:1,face:{m:'effort',b:-.8,lx:1},handL:'open',handR:'open'}),t);
 actor(OPP,u=>({p:runP(u/.62+.3,{v:348}),x:1840+390*(u-2),y:850,s:1.12,face:{m:'effort',b:-.8,lx:1},handL:'fist',handR:'fist'}),t);
 actor(OLIVE,pass,t);actor(NIA,nia,t);
 actor(JORDAN,u=>({p:runP(u/.62+.1,{v:300}),x:1620+426*(u-2.0),y:1010,s:1.42,face:{m:'yell',b:-.3,lx:u>2.6?-1:1,up:.3},handL:'fist',handR:'open'}),t);
 const A=pass(P1),aw=handW(A,154,-268),n=nia(C1),cw=handW(n,-44,-246),d=nia(P2),dw=handW(d,128,-330);let b,sp=0;
 if(t<P1){const q=pass(t);b=handW(q,(q.p.hl[0]+q.p.hr[0])/2+6,(q.p.hl[1]+q.p.hr[1])/2-8)}else if(t<C1){b=arc(aw,cw,(t-P1)/(C1-P1),46);sp=t*9}else if(t<P2){const q=nia(t);b=handW(q,(q.p.hl[0]+q.p.hr[0])/2+4,(q.p.hl[1]+q.p.hr[1])/2-8)}else{b=arc(dw,[2260,430],(t-P2)/1.5,190);sp=t*9}
 ball(b[0],b[1],40,sp);}
// ---- shot B: Jordan runs, plants, leaps
const Bs=1.62,By=985,BV=430*Bs,BTO=1.18,BLD=2.2;
function jordanB(u){const T1=.88,xP=200+BV*T1,footW=xP+48*Bs;if(u<T1)return{p:runP((u-T1)/.62),x:200+BV*u,y:By,s:Bs,face:{m:'effort',lx:.8,ly:-.7,b:-.4,up:.5},handL:'fist',handR:'fist'};
 const x=u<BTO?xP+BV*.62*(u-T1)*1.0:xP+BV*.62*(BTO-T1)+270*(u-BTO);const f=clamp((u-BTO)/(BLD-BTO)),lift=u>BTO?-4*215*f*(1-f):0;
 const p=K(u,[[T1,{...runP(0),el:1,er:1}],[1.03,{hy:-124,lean:.24,bend:9,fl:[-6,-52],tl:.5,fr:[10,0],hl:[-4,-150],hr:[-62,-170],el:1,er:1,head:-.22}],[BTO,{hy:-166,lean:.02,bend:2,fl:[52,-66],tl:.2,fr:[-20,0],tr:.75,hl:[104,-262],hr:[66,-246],el:1,er:1,head:-.24}],[1.42,{hy:-172,lean:-.05,bend:-5,fl:[44,-62],tl:.5,fr:[-46,-6],tr:1.05,hl:[52,-384],hr:[10,-384],el:-1,er:1,head:-.3}],[1.72,{hy:-172,lean:-.02,bend:-3,fl:[30,-34],tl:.5,fr:[-54,-26],tr:1.1,hl:[44,-388],hr:[4,-388],el:-1,er:1,head:-.26}],[2.0,{hy:-170,lean:.1,bend:5,fl:[24,-8],tl:.3,fr:[-46,-36],tr:.9,hl:[84,-306],hr:[44,-300],el:1,er:1,head:-.02}],[BLD,{hy:-164,lean:.12,bend:4,fl:[20,0],tl:.2,fr:[-52,-34],tr:.8,hl:[96,-262],hr:[52,-256],el:1,er:1,head:.06}]]);
 if(u<BTO)p.fr=[(footW-x)/Bs,p.fr[1]];
 return{p,x,y:By,lift,s:Bs,shadow:1-.65*4*f*(1-f),face:u<1.66?{m:'yell',lx:.5,ly:-1,up:1}:u<1.95?{m:'grin',ly:-.5,lx:.6}:{m:'gasp',ly:1,lx:.7,up:.8},handL:'open',handR:'open'}}
function shotB(t){const q=jordanB(t);cam(H(t,[[0,620],[.9,820],[2.3,1120]]),H(t,[[0,690],[1.1,665],[1.7,510],[2.3,650]]),H(t,[[0,1.02],[1.7,1.1],[2.3,1.16]]));bg();
 actor(OPP,u=>{const a=clamp((u-1.3)/.7);return{p:K(u,[[0,GUARD(0)],[1.0,GUARD(1)],[1.18,{hy:-118,lean:.2,bend:6,fl:[34,0],fr:[-36,0],hl:[10,-140],hr:[-50,-150],er:1}],[1.32,{hy:-172,lean:.02,fl:[20,0],fr:[-22,0],tl:.7,tr:.7,hl:[60,-360],hr:[20,-360],el:-1,er:1,head:-.25}],[1.65,{hy:-170,fl:[24,-14],fr:[-40,-20],tl:.6,tr:.8,hl:[56,-372],hr:[8,-370],el:-1,er:1,head:-.25}],[2.0,{hy:-160,fl:[24,0],fr:[-26,0],hl:[70,-300],hr:[20,-300],el:-1,er:1,head:-.1}]]),x:1420-30*u,y:915,lift:-4*110*a*(1-a),s:1.36,flip:1,face:{m:'effort',ly:-1,lx:.6,b:-.6},handL:'open',handR:'open'}},t);
 const c=1.62,qc=jordanB(c),cw=handW(qc,26,-412);let b;if(t<c)b=arc([-260,420],cw,t/c,170);else{b=handW(q,(q.p.hl[0]+q.p.hr[0])/2+4,(q.p.hl[1]+q.p.hr[1])/2-22)}
 actor(JORDAN,jordanB,t);ball(b[0],b[1],44,t<c?t*8:c*8);actorArm(q)}
function actorArm(){}
// ---- shot C: the ankle, close
function shotC(t){g.fillStyle='#2b8fcb';g.fillRect(0,0,W,HH);const hit=.2,k=t<hit?0:over((t-hit)/.34),roll=lerp(-.08,1.02,clamp(k*1.0,0,1.12)),y=t<hit?-520*(1-(t/hit)**1.6):0;const sh=t>hit?Math.sin(t*95)*16*Math.exp(-(t-hit)*9):0;g.save();g.translate(0,sh);
 if(t>=hit){g.save();g.translate(960,860);for(let i=0;i<20;i++){const a=i*TAU/20+.1;poly2([[Math.cos(a-.075)*240,Math.sin(a-.075)*130],[Math.cos(a)*1700,Math.sin(a)*1100],[Math.cos(a+.075)*240,Math.sin(a+.075)*130]],i%2?'#ffd23e':'#ff9a3c')}g.restore()}
 g.fillStyle='#2b8fcb';path(()=>g.ellipse(960,1190,1500,330,0,0,TAU));g.fill();line([[-20,1010],[1940,930]],22,'#fff');
 el(960,930,250,34,'rgba(12,20,40,.32)');
 g.translate(960+k*26,926+y);const L=[[0,0]];
 // the shoe pivots on its outside edge, the shin is driven down over it
 g.save();const piv=118;g.translate(piv,0);g.rotate(roll*.92);g.translate(-piv,0);
 const w=15;shape(()=>{g.moveTo(-118,-8);g.bezierCurveTo(-140,-120,-96,-196,0,-198);g.bezierCurveTo(96,-196,140,-120,118,-8);g.closePath()},C.orange,w);shape(()=>{g.moveTo(-78,-60);g.bezierCurveTo(-76,-140,-40,-166,0,-166);g.bezierCurveTo(40,-166,76,-140,78,-60);g.quadraticCurveTo(0,-36,-78,-60)},'#ff8b3d',10);for(let i=0;i<3;i++){line([[-36+i*4,-150+i*30],[36-i*4,-138+i*30]],15,C.ink);line([[-36+i*4,-150+i*30],[36-i*4,-138+i*30]],8,'#fff')}rr(-128,-26,256,34,15,'#fff',w);g.restore();
 // sock and shin
 const c=Math.cos(roll*.92),n=Math.sin(roll*.92),ax=piv+(0-piv)*c-(-176)*n,ay=(0-piv)*n+(-176)*c;const sk=JORDAN.skin,p=limb([ax-20-k*150,ay-900],[ax-10-k*40,ay-250],[ax,ay+18],30,.4);tube(p,[120,104,86,70,62],C.ink,8);tube(p,[120,104,86,70,62],sk,0);tube(p,[80,80,80,78,66],C.ink,8,.8,1);tube(p,[80,80,80,78,66],'#fff',0,.8,1);cut(p,[80,80,80,78,66],.8,13);
 if(t>hit){for(let i=0;i<3;i++){const d=(t-hit)*2.4;g.globalAlpha=clamp(1.3-d);curve([[ax+110+i*34+d*30,ay-70+i*10],[ax+140+i*36+d*30,ay-20+i*8],[ax+132+i*38+d*30,ay+40+i*4]],13)}g.globalAlpha=1}
 g.restore()}
const poly2=(p,f)=>{path(()=>poly(p));g.fillStyle=f;g.fill()};
// ---- shot D: down, and the ball bounces away
const SIT={hx:-96,hy:-24,lean:.36,bend:9,head:.1,fl:[36,-2],tl:-.85,fr:[8,0],hl:[20,-34],hr:[4,-40],el:1,er:1};
function jordanD(u){return{p:K(u,[[0,{hx:4,hy:-118,lean:.22,bend:6,fl:[20,0],tl:.35,fr:[-50,-30],tr:.7,hl:[106,-226],hr:[-70,-226],el:-1,er:1,head:.16}],[.16,{hx:-8,hy:-98,lean:.1,bend:2,fl:[24,0],tl:.4,fr:[-34,-12],tr:.5,hl:[104,-232],hr:[-104,-190],el:-1,er:1,head:.14}],[.4,{hx:-84,hy:-34,lean:-.34,bend:-6,fl:[30,-3],tl:-.2,fr:[0,-22],tr:-.2,hl:[30,-200],hr:[-176,-20],el:-1,er:-1,head:.22}],[.5,{hx:-95,hy:-22,lean:-.42,bend:-8,fl:[36,-12],tl:-.6,fr:[6,-14],tr:-.3,hl:[20,-190],hr:[-186,-12],el:-1,er:-1,head:.32}],[.6,{hx:-96,hy:-31,lean:-.3,bend:-4,fl:[38,-26],tl:-.8,fr:[8,-4],tr:0,hl:[30,-150],hr:[-180,-14],el:1,er:-1,head:.12}],[.95,{...SIT,lean:.2,bend:6,hr:[-60,-60],head:-.1}],[1.25,{...SIT,lean:.46,bend:12,head:.2}],[1.6,{...SIT,lean:.3,bend:8,head:-.12}],[2.1,SIT]]),x:1080,y:By,s:Bs,face:u<.45?{m:'yell',up:1,wide:1.15,pup:.7}:{squint:1,m:'effort',b:1,sweat:u>.8},handL:'open',handR:u<.8?'open':'hold'}}
function shotD(t){const sh=t<.7&&t>.45?Math.sin(t*80)*7*(1-(t-.45)/.25):0;cam(H(t,[[0,1090],[.6,1060],[2,1060]]),H(t,[[0,745],[.55,800],[2,790]])+sh,H(t,[[0,1.2],[.6,1.26],[2,1.32]]));bg();
 actor(OPP,u=>({p:K(u,[[0,{...STAND,hy:-150,hl:[60,-250],hr:[-30,-250],el:-1}],[.4,{...STAND,hy:-166,lean:-.12,hl:[74,-262],hr:[-20,-250],el:-1,head:-.05}],[1,{...STAND,lean:.08,hl:[44,-268],hr:[14,-262],el:1,er:1,head:.1}]]),x:1400,y:905,s:1.36,flip:1,face:{m:'gasp',b:.9,ly:.8,lx:.6,up:.6,wide:1.1},handL:'open',handR:'open'}),t);
 // ball: gravity, bounces that lose height
 let x=1150,y=470,vy=-120,T0=0;const G=2300,fl=By-20-42;let u=t,sq=0;const bs=[];let yy=y,v=vy,tm=0;for(let i=0;i<7;i++){const dt=(-v+Math.sqrt(v*v+2*G*(fl-yy)))/G;if(u<tm+dt){const q=u-tm;y=yy+v*q+.5*G*q*q;sq=Math.max(0,1-Math.min(q,tm+dt-u)/.035);if(i===0&&q<.1)sq=0;break}tm+=dt;v=-(v+G*dt)*.66;yy=fl;y=fl}
 const bx=1150+330*t;el(bx,By-8,46*(1-(fl-y)/900),9,'rgba(12,20,40,.3)');actor(JORDAN,jordanD,t);ball(bx,y+sq*8,44,t*7,1+sq*.16,1-sq*.2);
 if(t>.5&&t<.95){const q=(t-.5)/.45;for(const d of[-1,1])for(let i=0;i<3;i++){const r=(18+i*4)*(1-q);el(920+d*(60+q*(90+i*30)),By-6-i*14*q,r,r*.8,'#eaf4fb',4)}}}
// ---- shot E: helped off
function shotE(t){const v=118,T1=.72,X=560+v*1.5*t;cam(X+230,690,1.2);bg();board(2010,250,.86,'43','41');
 for(let i=0;i<2;i++)actor([NIA,PRIYA][i],u=>({p:{...STAND,hy:-167+1.5*Math.sin(u*3+i),hl:[40,-250],hr:[10,-240],er:1,el:1,lean:.05},x:470+i*150-60,y:850,s:1.12,face:{m:'wobble',b:.9,lx:1,blink:blink(u,i)},handL:'open',handR:'fist'}),t);
 const pr=u=>{const p=hopP(u/T1,v,T1);return{p:{...p,lean:.16,hl:[112,-262],hr:[-16,-180],el:-1,er:1},x:560+v*1.5*u,y:985,s:1.5,face:{m:'effort',b:1,lx:.4,ly:.6,squint:(u/T1)%1>.0&&(u/T1)%1<.35,sweat:1},handR:'fist',handL:'relax'}};
 const ca=u=>{const w=walkP(u/T1/1.4+.1,v,T1*1.4);return{p:{...w,lean:.02,hr:[-62,-168],er:1,hl:[60,-188],el:1,head:-.06},x:560+v*1.5*u+118,y:962,s:1.5,face:{m:'closed',b:.9,lx:-1,ly:.5,blink:blink(u,1)},handL:'fist'}};
 actor(CASEY,ca,t);actor(JORDAN,pr,t)}
// ---- the bench: a set used three times
const BY=985,BS=1.42,BT=BY-84*BS;
function bench(){const L=[[330,1290]];rr(330,BT-92,1000,30,8,'#c98f58',7);rr(330,BT-46,1000,30,8,'#c98f58',7);line([[430,BT-110],[430,BY-10]],20,C.ink);line([[430,BT-110],[430,BY-10]],10,'#6b7a90');line([[1240,BT-110],[1240,BY-10]],20,C.ink);line([[1240,BT-110],[1240,BY-10]],10,'#6b7a90')}
function benchTop(){for(const x of[430,1240]){line([[x+26,BT+20],[x+26,BY]],20,C.ink);line([[x+26,BT+20],[x+26,BY]],10,'#6b7a90')}rr(320,BT,1020,30,8,'#dba468',7);line([[340,BT+14],[1310,BT+14]],2.5,'#a9743f')}
const PBEN={hx:-8,hy:-108,lean:-.14,bend:2,head:.04,fl:[146,-94],tl:-1.25,fr:[56,0],hl:[56,-122],hr:[-60,-100],el:1,er:1};
function crate(x){rr(x,BY-86,120,86,8,'#3f6fb0',7);line([[x+8,BY-56],[x+112,BY-56]],4,C.ink);ball(x+34,BY-100,32,.4);ball(x+86,BY-104,32,1.4);rr(x,BY-86,120,40,8,'#4b80c6',7)}
const jordanBench=(u,o={})=>({p:mix(mix(PBEN,{...PBEN,lean:-.2,head:-.08,bend:-2},.5+.5*Math.sin(u*1.7)),o.look||PBEN,o.look?o.k:0),x:660,y:BY,s:BS,shadow:0,face:o.face||{m:'wobble',b:.9,lx:.8,ly:.6,blink:blink(u,.3)},handL:o.handL||'fist',handR:'fist'});
const ANK=[660+(150)*BS,BY-122*BS];
function shotF(t){cam(860,lerp(700,720,t/3.4),lerp(1.24,1.34,t/3.4));bg(1);bench();benchTop();crate(180);
 const calm=ease(seg(t,1.0,1.9));const f=t<.62?{m:'wobble',b:1,lx:.8,ly:.7,sweat:1}:t<1.15?{squint:1,m:'effort',b:1,sweat:1}:{m:calm>.8?'closed':'wobble',b:.7,lx:.9,ly:.3,blink:blink(t,.2)};
 actor(JORDAN,u=>{const q=jordanBench(u);const j=u>.6&&u<1.3?Math.exp(-(u-.6)*5):0;q.p={...q.p,hy:q.p.hy-9*j,lean:q.p.lean-.16*j,head:q.p.head-.2*j,hr:[-60,-100]};q.face=f;return q},t);
 const place=.62;const cp=u=>({p:K(u,[[0,{hx:-6,hy:-110,lean:.22,bend:8,fl:[52,0],fr:[-66,-4],tr:1.0,hl:[96,-170],hr:[40,-190],el:1,er:1,head:.1}],[.35,{hx:-6,hy:-106,lean:.2,bend:7,fl:[52,0],fr:[-66,-4],tr:1.0,hl:[80,-176],hr:[66,-206],el:1,er:1,head:.06}],[place,{hx:0,hy:-98,lean:.36,bend:12,fl:[52,0],fr:[-66,-4],tr:1.0,hl:[108,-108],hr:[104,-136],el:1,er:1,head:.12}],[1.5,{hx:0,hy:-99,lean:.32,bend:10,fl:[52,0],fr:[-66,-4],tr:1.0,hl:[108,-108],hr:[104,-138],el:1,er:1,head:-.05}],[3.4,{hx:0,hy:-100,lean:.28,bend:8,fl:[52,0],fr:[-66,-4],tr:1.0,hl:[108,-108],hr:[104,-138],el:1,er:1,head:-.12}]]),x:1052,y:BY+38,s:BS*1.02,flip:1,face:{m:t>1.3?'smile':'closed',b:.7,lx:t>1.3?1:.6,ly:t>1.3?-.1:.8,blink:blink(u,1.1)},handL:'hold',handR:'hold',hold:(p,w)=>{if(w==='mid'&&t<place)icepack(p.hr[0]+10,p.hr[1]+16,.1,.95)}});
 if(t>=place)icepack(ANK[0]-6,ANK[1]-22+4*Math.exp(-(t-place)*8)*Math.sin(t*40),.1,1.34);actor(CASEY,cp,t)}
// ---- shot G: the game finishes
function shotG(t){const ft=2.0;cam(1500,H(t,[[0,470],[ft,470],[2.7,560],[3.4,570]]),1.12);bg();const n=t<.75?43:t<1.05?44:t<1.35?45:t<1.6?46:t<1.8?47:48;const pop=t>ft?over((t-ft)/.4):0;board(1330,170,1.35+.14*pop,String(n),'41',t>ft?'FULL TIME':'LAST QUARTER',t>ft);
 const D=.62,net=t>D&&t<1.2?Math.sin((t-D)*16)*Math.exp(-(t-D)*4):0;const front=post(2010,905,1.05,net);
 if(t<1.45){let b;const ring=[2010-62*1.05,905-545*1.05];if(t<D-.06)b=arc([1230,760],[ring[0],ring[1]-20],t/(D-.06),330);else{const q=t-(D-.06),vy=230;b=[ring[0]+10*q,ring[1]-20+vy*q+1100*q*q]}ball(b[0],b[1],38,-t*7)}front();
 const J=[[PRIYA,1010,0,1.5],[NIA,1300,.16,1.55],[LEO,1620,.08,1.48]];
 J.forEach(([ch,x,d,s],i)=>{if(t<ft-.15)return;actor(ch,u=>{const a=u-ft-d,per=.62,c=((a%per)+per)%per/per,air=a>0&&c>.3?(c-.3)/.7:0,l=-4*78*air*(1-air),sq=a>0&&c<=.3?Math.sin(c/.3*Math.PI):0;const up=ease((u-ft+.1)/.25);return{p:{...STAND,hy:lerp(-166,-128,sq),lean:.06*Math.sin(u*6+i),bend:2-6*air,fl:[22,air?10:0],fr:[-20,air?-26*Math.sin(air*3.1):0],tl:air?.5:0,tr:air?.9:0,hl:[66+10*Math.sin(u*9),-330+50*sq],hr:[-72-10*Math.sin(u*9),-322+50*sq],el:1,er:-1,head:-.1},x,y:1085+300*(1-up),lift:l*s/1.4,s,shadow:0,flip:i===2,face:{m:'yell',up:.8,b:0,ly:-.2,lx:.4},handL:'fist',handR:'open'}},t)});
 if(t>ft)for(let i=0;i<46;i++){const a=t-ft,x=980+rnd(i)*1080,v=-(700+rnd(i+50)*700),y=1000+v*a+520*a*a+rnd(i+7)*60;g.save();g.translate(x+Math.sin(a*5+i)*22,y);g.rotate(a*7+i);g.scale(1,Math.cos(a*9+i));rr(-9,-6,18,12,2,[C.orange,C.gold,'#fff',C.navy2][i%4],2.5);g.restore()}}
// ---- shots H and I: afterwards, on the same bench
