// ---- shots H and I: afterwards, on the same bench
const CSIT={hx:0,hy:-104,lean:.04,bend:4,head:.1,fl:[72,0],fr:[50,0],hl:[70,-146],hr:[56,-142],el:1,er:1};
const CX=1105;
function bagMate(ch,x0,v,T0,y,s,wave,t0){return u=>{const p=walkP(u/T0,v,T0);if(wave){p.hl=[58+16*Math.sin(u*13),-318];p.el=-1}else p.hl=[p.hl[0],p.hl[1]];return{p,x:x0+v*s*(u-t0),y,s,face:{m:'grin',lx:-.2,ly:.5},handL:wave?'open':'fist',handR:'fist',hold:(q,w)=>{if(w==='near'){const a=q.hr;}if(w==='lap'){const h=T(q,-8,-20);curve([T(q,17,-88),T(q,0,-60),T(q,-16,-28)],9,C.ink);curve([T(q,17,-88),T(q,0,-60),T(q,-16,-28)],4,'#f0f3f8');g.save();g.translate(...h);g.rotate(.1+Math.sin(u/T0*TAU*2)*.05);rr(-58,-20,86,52,14,C.orange,O*2);line([[-48,-4],[20,-4]],3,C.ink);g.restore()}}}}}
function caseyH(u,abs){const sit=1.2,A=u;return{p:K(A,[[0,{...STAND,hy:-160,lean:.1,fl:[40,0],fr:[14,0]}],[.55,{...STAND,hx:14,hy:-150,lean:.34,bend:8,fl:[60,0],fr:[36,0],hl:[70,-140],hr:[-40,-120],er:1}],[1.0,{...CSIT,hy:-101,lean:.12,bend:9,hl:[60,-126],hr:[-46,-100]}],[1.2,{...CSIT,hy:-108,lean:.02,bend:2,hl:[62,-124],hr:[-46,-104]}],[1.7,{...CSIT,hl:[60,-124],hr:[-40,-120]}],[2.35,{...CSIT,hl:[62,-124],hr:[-34,-126],head:.16,lean:.0}],[2.9,{...CSIT,hl:[68,-140],hr:[50,-156],head:.14}],[3.4,CSIT],[20,CSIT]]),x:CX,y:BY,s:BS,flip:1,shadow:0}}
const PHL=[60,-214]; // phone centre in Casey's space
const WX=()=>CX-PHL[0]*BS,WY=()=>BY+PHL[1]*BS;
function smallPhone(x,y,r,lit){g.save();g.translate(x,y);g.rotate(r);rr(-17,-33,34,66,7,'#1d2436',O*1.6);rr(-12,-27,24,54,3,lit?'#e9f2ff':'#33415c');if(lit){rr(-12,-27,24,10,0,C.orange);line([[-7,-8],[7,-8]],2.4,'#8fa3c4');line([[-7,0],[4,0]],2.4,'#8fa3c4')}g.restore()}
const PHX=1430,PHY=590,PHW=492;
function pairScene(abs,big){const u=abs-18.7;bench();
 actor(NIA,bagMate(NIA,560,120,1.05,850,1.12,1,.2),u);actor(PRIYA,bagMate(PRIYA,330,112,1.1,872,1.16,0,.2),u);
 benchTop();crate(180);
 const told=abs>31.7,k=ease(seg(abs,31.3,31.9)),buzz=abs>31.1&&abs<31.6?Math.sin(abs*90)*2.4:0;
 actor(JORDAN,w=>{const q=jordanBench(w,{look:{...PBEN,lean:-.06,head:.16,hl:[62,-206],hr:[40,-200],el:1,er:1},k:1});q.p=mix(mix(PBEN,{...PBEN,lean:-.2,head:-.06},.5+.5*Math.sin(w*1.5)),{...PBEN,lean:-.06,head:.16,hl:[62,-206],hr:[40,-200]},k);q.handL='hold';q.handR=abs>31.4?'hold':'fist';q.face=abs<31.2?{m:abs<22?'closed':'smile',b:.4,lx:.9,ly:.1,blink:blink(w,.5)}:{m:abs>32.6?'grin':'closed',b:.2,lx:.6,ly:.9,blink:blink(w,.5)};q.hold=(p,l)=>{if(l==='mid'&&k>.15)smallPhone(p.hr[0]+22,p.hr[1]-24,.18,1)};return q},u);
 if(buzz)0;icepack(ANK[0]-6,ANK[1]-18,.1,1.34);
 actor(CASEY,w=>{const q=caseyH(w,abs);const tap=big?Math.max(0,Math.sin(abs*9))*3:0;q.p={...q.p,hr:[q.p.hr[0],q.p.hr[1]-tap]};q.handL='hold';q.handR=w>2.5?'hold':'relax';q.face=w<1.3?{m:'smile',lx:.8}:w<2.2?{m:'smile',lx:1,ly:0,blink:blink(w,.4)}:{m:abs>30.4?'smile':'closed',lx:.6,ly:.9,b:.1,lid:.18,blink:blink(w,.4)};q.hold=(p,l)=>{if(l==='far'&&w>2.62){smallPhone(p.hr[0]+18,p.hr[1]-28,-.14,1)}};return q},u)}
function shotHI(abs){const u=abs-18.7,pull=ease(seg(abs,24.35,25.4)),z=lerp(lerp(1.2,1.42,ease(seg(u,.8,5))),1.3,pull),cx=lerp(lerp(850,900,ease(seg(u,.8,5))),1235,pull),cy=lerp(lerp(690,720,ease(seg(u,.8,5))),700,pull);g.save();cam(cx,cy,z);bg(2);pairScene(abs,abs>24.35);g.restore();
 g.fillStyle='rgba(255,160,70,.13)';g.fillRect(0,0,W,HH);
 if(abs>24.35){g.fillStyle=`rgba(10,16,32,${.3*pull})`;g.fillRect(0,0,W,HH);const wx=CX-(56+18)*BS,wy=BY+(-142-28)*BS,sx=W/2+(wx-cx)*z,sy=HH/2+(wy-cy)*z;const k=over(seg(abs,24.35,25.55)),e=lerp(pull,k,.35);phone(lerp(sx,PHX,e),lerp(sy,PHY,e)-Math.sin(clamp(e)*Math.PI)*70,lerp(24*BS*z,PHW,e),lerp(.14,0,e),()=>logScreens(abs))}}
const img=n=>g.drawImage(im[n],0,0,390,im[n].height/2);
function tap(x,y,t,at){const q=t-at;if(q<-.35||q>.45)return;const d=q<0?1:1+q*1.6;g.globalAlpha=q<0?seg(q,-.35,-.1)*.85:.85*(1-q/.45);el(x,y,20*d,20*d,'rgba(255,255,255,.55)');g.lineWidth=3;g.strokeStyle='#fff';g.beginPath();g.arc(x,y,24*d,0,TAU);g.stroke();g.globalAlpha=1}
function ring(x,y,w,h,a){if(a<=0)return;g.globalAlpha=a;rr(x,y,w,h,14,null,4,C.gold);g.globalAlpha=1}
const TL={who:26.35,area:[26.95,27.5],what:[27.8,28.9],log:30.15};
const scrollAt=t=>ease(seg(t,29.1,29.9))*292;
function form(t){const sc=scrollAt(t);g.save();g.translate(0,-sc);if(t<29.05)img(t<TL.who?'log0':'log1');else img('log2');
 if(t<29.05){const part=(fx,fy,fw,fh,cx,cy,cw,ch)=>{};const a=seg(t,...TL.area);if(a>0){g.fillStyle=C.navy;g.fillRect(28,208,250,40);g.drawImage(im.log2,28*2,208*2,Math.max(1,a*230),80,28,208,Math.max(.5,a*115),40)}const b=seg(t,...TL.what);if(b>0){g.fillStyle=C.navy;g.fillRect(28,310,334,130);for(let l=0;l<2;l++){const q=clamp(b*2-l);if(q>0)g.drawImage(im.log2,28*2,(320+l*20)*2,Math.max(1,q*330*2),40,28,320+l*20,Math.max(.5,q*330),20)}}}
 ring(18,196,354,62,seg(t,26.7,26.9)*(1-seg(t,27.55,27.75)));ring(18,296,354,160,seg(t,27.65,27.85)*(1-seg(t,29,29.15)));g.restore();tap(77,133,t,TL.who)}
function logScreens(t){if(t<TL.log+.12){form(t);tap(195,1056-scrollAt(t),t,TL.log);return}const u=ease(seg(t,TL.log+.12,TL.log+.45));if(u<1){g.save();g.translate(-u*120,0);form(t);g.restore()}g.save();g.translate((1-u)*390,0);g.fillStyle=C.navy;g.fillRect(0,0,390,844);img('log3');ring(14,78,362,158,seg(t,31,31.4)*(1-seg(t,33.9,34.2)));g.restore()}
// ---- home, that night
const HM=[-600,-300,3400,1800],HI='#1a1f3d';
function home(){g.fillStyle='#4b5a9a';g.fillRect(-600,-300,3400,1800);g.fillStyle='#5667ab';for(let x=-600;x<2800;x+=120)g.fillRect(x,-300,58,1200);
 path(()=>{g.moveTo(1420,430);g.lineTo(1110,870);g.lineTo(2110,870);g.lineTo(1740,430);g.closePath()});g.fillStyle='rgba(255,224,150,.28)';g.fill();path(()=>{g.moveTo(1470,310);g.lineTo(1300,-300);g.lineTo(1880,-300);g.lineTo(1690,310);g.closePath()});g.fill();
 g.fillStyle='#8a5f4d';g.fillRect(-600,872,3400,700);line([[-600,872],[2800,872]],26,'#e6e0ee');line([[-600,858],[2800,858]],5,HI);line([[-600,886],[2800,886]],5,HI);for(const y of[960,1060,1180])line([[-600,y],[2800,y]],4,'#6f4a3c');
 rr(170,120,420,470,8,'#f2eee6',8,HI);rr(196,146,368,418,4,'#18204a',6,HI);path(()=>{g.arc(470,260,54,0,TAU)});g.fillStyle='#ffefb0';g.fill();el(449,246,47,48,'#18204a');for(let i=0;i<13;i++){const x=220+rnd(i)*320,y=180+rnd(i+20)*340,r=3+rnd(i)*4;line([[x-r,y],[x+r,y]],2.4,'#fff');line([[x,y-r],[x,y+r]],2.4,'#fff')}line([[380,146],[380,564]],13,'#f2eee6');line([[196,356],[564,356]],13,'#f2eee6');
 const cu=(a,b)=>shape(()=>{g.moveTo(a,92);g.lineTo(b,92);g.quadraticCurveTo((a+b)/2+(a<380?-10:10),380,a<380?a+58:a-58,640);g.lineTo(a,640);g.closePath()},C.orange,7,HI);cu(128,262);cu(632,498);line([[96,92],[664,92]],18,HI);line([[96,92],[664,92]],9,'#e9c46a');
 rr(1010,190,190,230,4,'#f7f4ec',8,HI);rr(1034,214,142,182,2,'#2b8fcb',4,HI);g.save();ball(1105,290,46,.4);g.restore();g.fillStyle='#fff';g.font='800 21px M';g.textAlign='center';g.fillText('BAYSIDE',1105,368);
 line([[1580,868],[1580,430]],20,HI);line([[1580,868],[1580,430]],9,'#d9a441');rr(1510,862,140,20,9,'#d9a441',6,HI);shape(()=>poly([[1500,300],[1660,300],[1720,452],[1440,452]]),'#ffe08a',7,HI);
 shape(()=>g.ellipse(960,1010,800,74,0,0,TAU),'#c65b7c',6,HI);shape(()=>g.ellipse(960,1010,690,56,0,0,TAU),'#d9789a',4,HI)}
function couch(){const f='#3aa0a8',d='#2d868e';shape(()=>smooth([[470,900],[466,620],[520,560],[860,548],[1190,560],[1236,620],[1232,900]]),f,8,HI);line([[850,560],[850,780]],5,HI);shape(()=>poly([[520,770],[1180,770],[1190,930],[510,930]]),d,8,HI);rr(516,752,334,66,26,f,8,HI);rr(850,752,334,66,26,f,8,HI);shape(()=>smooth([[430,930],[420,760],[450,700],[510,696],[548,740],[552,930]]),f,8,HI)}
const HS=1.5,HX=770,HY=1010;
const PCO={hx:0,hy:-172,lean:-.4,bend:-4,head:.3,fl:[196,-150],tl:-1.15,fr:[128,0],hl:[70,-196],hr:[56,-214],el:1,er:1};
