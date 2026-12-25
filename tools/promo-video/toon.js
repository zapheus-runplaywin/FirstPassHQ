// Hand-drawn style cartoon library: ink outlines, sitcom faces, weighty motion. Everything is a pure function of time.
const C={navy:'#0F172A',navy2:'#25365f',orange:'#F75C03',gold:'#F1C40F',blue:'#2274A5',light:'#F8FAFC',ink:'#15131c'};
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t);return t*t*(3-2*t)},outq=t=>1-Math.pow(1-clamp(t),3),inq=t=>clamp(t)**2,seg=(t,a,b)=>clamp((t-a)/(b-a));
const over=t=>{t=clamp(t);return 1-Math.exp(-6*t)*Math.cos(9*t)*(1-t)};
let g;const setG=x=>g=x;const O=3.1; // ink half-width in character units
// ---- motion: spline through key poses, so the body flows through a pose instead of stopping at each one
function H(t,ks){const n=ks.length;if(t<=ks[0][0])return ks[0][1];if(t>=ks[n-1][0])return ks[n-1][1];let i=0;while(t>=ks[i+1][0])i++;
 const d=j=>j<0||j>=n-1?null:(ks[j+1][1]-ks[j][1])/(ks[j+1][0]-ks[j][0]);
 const m=j=>{const a=d(j-1),b=d(j);if(a==null||b==null||a*b<=0)return 0;const v=(a+b)/2,l=3*Math.min(Math.abs(a),Math.abs(b));return Math.sign(v)*Math.min(Math.abs(v),l)};
 const h=ks[i+1][0]-ks[i][0],u=(t-ks[i][0])/h,u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*ks[i][1]+(u3-2*u2+u)*h*m(i)+(3*u2-2*u3)*ks[i+1][1]+(u3-u2)*h*m(i+1)}
const STAND={hx:0,hy:-168,lean:0,bend:0,tw:0,head:0,hl:[36,-142],hr:[-30,-142],fl:[18,0],fr:[-16,0],el:1,er:1,kl:-1,kr:-1,tl:0,tr:0,sq:1};
function K(t,ks){const o={},ps=ks.map(k=>({...STAND,...k[1]}));for(const k in ps[0]){const v=ps[0][k];o[k]=Array.isArray(v)?v.map((_,i)=>H(t,ks.map((q,j)=>[q[0],ps[j][k][i]]))):H(t,ks.map((q,j)=>[q[0],ps[j][k]]))}return o}
const mix=(a,b,u)=>K(u,[[0,a],[1,b]]);
function ik(a,b,l1,l2,bend){let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;const m=l1+l2-1;if(d>m){dx*=m/d;dy*=m/d;d=m;b=[a[0]+dx,a[1]+dy]}d=Math.max(d,Math.abs(l1-l2)+4);
 const A=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),th=Math.atan2(dy,dx)+A*bend;return[[a[0]+l1*Math.cos(th),a[1]+l1*Math.sin(th)],b]}
const T=(p,x,y)=>{const c=Math.cos(p.lean),n=Math.sin(p.lean),q=p.sq||1;y*=q;return[p.hx+x*c-y*n,p.hy+x*n+y*c]};
const NEARSH=p=>T(p,-19+p.tw+p.bend*.7,-84),FARSH=p=>T(p,20-p.tw+p.bend*.7,-85);
// running: the planted foot moves back at exactly the speed the body moves forward
function runP(cy,o={}){const sf=.36,L=(o.v||430)*sf*(o.T||.62),leg=ph=>{ph=((ph%1)+1)%1;if(ph<sf){const u=ph/sf;return[L*.5-L*u,0,u<.25?-.3*(1-u*4):u>.6?(u-.6)*1.5:0]}const u=(ph-sf)/(1-sf);return[-L/2+L*(u*u*(3-2*u))*1.0+Math.sin(u*Math.PI)*4,-62*Math.sin(Math.PI*Math.pow(u,.72)),.95*(1-u)*(1-u*.2)-.3*u]};
 const a=leg(cy),b=leg(cy+.5),hy=-146+8*Math.cos(TAU*2*(cy-sf/2)),p={...STAND,hy,lean:o.lean??.2,bend:3,head:-(o.lean??.2)*.7,tw:9*Math.cos(TAU*cy),fr:[a[0],a[1]],tr:a[2],fl:[b[0],b[1]],tl:b[2],el:1,er:1};
 const arm=(s,w)=>{const u=w*.95,f=u-1.55;return[s[0]+62*Math.sin(-u)*-1,s[1]+62*Math.cos(u)].map((v,i)=>v+(i?56*Math.cos(u+1.5):56*Math.sin(u+1.5)))};
 p.hr=arm(NEARSH(p),-Math.cos(TAU*cy));p.hl=arm(FARSH(p),Math.cos(TAU*cy));return p}
function walkP(cy,v,T0,o={}){const sf=.6,L=v*sf*T0,leg=ph=>{ph=((ph%1)+1)%1;if(ph<sf){const u=ph/sf;return[L/2-L*u,0,u<.2?-.3*(1-u*5):u>.7?(u-.7)*1.8:0]}const u=(ph-sf)/(1-sf);return[-L/2+L*ease(u),-24*Math.sin(Math.PI*Math.pow(u,.8)),.54*(1-u)*(1-u)-.3*u]};
 const a=leg(cy),b=leg(cy+.5),p={...STAND,hy:-163+4*Math.cos(TAU*2*cy),lean:o.lean??.05,bend:2,tw:4*Math.cos(TAU*cy),fr:[a[0]-4,a[1]],tr:a[2],fl:[b[0]+4,b[1]],tl:b[2]};
 const arm=(h,w)=>{const u=w*.5;return[h[0]+62*Math.sin(u)+56*Math.sin(u+.35),h[1]+62*Math.cos(u)+56*Math.cos(u+.35)]};p.hr=arm(NEARSH(p),-Math.cos(TAU*cy));p.hl=arm(FARSH(p),Math.cos(TAU*cy));return p}
function hopP(cy,v,T0){const sf=.52,L=v*T0,ph=((cy%1)+1)%1;let f,lift=0,toe=0,hy;if(ph<sf){const u=ph/sf;f=[L*(.5*sf)-L*sf*u,0];toe=u>.7?(u-.7)*1.4:0;hy=-164+15*Math.sin(Math.PI*u)}else{const u=(ph-sf)/(1-sf);f=[-L*sf/2+L*sf*ease(u),-20*Math.sin(Math.PI*u)];toe=.42*(1-u);hy=-164-16*Math.sin(Math.PI*u)}
 return{...STAND,hy,lean:.12,bend:4,head:.05+.05*Math.sin(TAU*cy),fr:f,tr:toe,fl:[34+4*Math.sin(TAU*cy),-46+(hy+164)*.8],tl:-.1+.1*Math.sin(TAU*cy+1)}}
// ---- ink drawing
function path(f){g.beginPath();f()}
function shape(f,fill,w=O*2,ink=C.ink){path(f);if(fill){g.fillStyle=fill;g.fill()}if(w){g.lineWidth=w;g.lineJoin=g.lineCap='round';g.strokeStyle=ink;g.stroke()}}
function smooth(p,closed=1){const n=p.length;g.moveTo(...p[0]);for(let i=0;i<(closed?n:n-1);i++){const a=closed?p[(i-1+n)%n]:p[Math.max(0,i-1)],b=p[i],c=p[(i+1)%n],d=closed?p[(i+2)%n]:p[Math.min(n-1,i+2)];g.bezierCurveTo(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,c[0],c[1])}if(closed)g.closePath()}
const poly=p=>{p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath()};
function line(p,w,c){g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.lineWidth=w;g.strokeStyle=c;g.lineCap=g.lineJoin='round';g.stroke()}
function curve(p,w=O*1.7,c=C.ink){g.beginPath();smooth(p,0);g.lineWidth=w;g.strokeStyle=c;g.lineCap=g.lineJoin='round';g.stroke()}
function el(x,y,a,b,f,w=0,r=0){g.beginPath();g.ellipse(x,y,a,b,r,0,TAU);if(f){g.fillStyle=f;g.fill()}if(w){g.lineWidth=w;g.strokeStyle=C.ink;g.stroke()}}
function rr(x,y,w,h,r,f,o=0,ink=C.ink){g.beginPath();g.roundRect(x,y,w,h,r);if(f){g.fillStyle=f;g.fill()}if(o){g.lineWidth=o;g.strokeStyle=ink;g.lineJoin='round';g.stroke()}}
const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16),f=v=>Math.round(clamp(v*k,0,255));return'#'+[n>>16,n>>8&255,n&255].map(v=>f(v).toString(16).padStart(2,'0')).join('')};
function limb(a,b,c,n=26,r=.34){const p=[],m=(u,v,t)=>[lerp(u[0],v[0],t),lerp(u[1],v[1],t)],q1=m(b,a,r),q2=m(b,c,r);for(let i=0;i<=n;i++){const t=i/n;if(t<.35)p.push(m(a,q1,t/.35));else if(t>.65)p.push(m(q2,c,(t-.65)/.35));else{const u=(t-.35)/.3;p.push(m(m(q1,b,u),m(b,q2,u),u))}}return p}
const wAt=(ws,t)=>{const x=t*(ws.length-1),i=Math.min(ws.length-2,Math.floor(x)),u=ease(x-i);return lerp(ws[i],ws[i+1],u)};
function tube(p,ws,col,o,a=0,b=1){const n=p.length-1,i0=Math.round(a*n),i1=Math.round(b*n);g.strokeStyle=col;g.lineCap='round';for(let i=i0;i<i1;i++){g.beginPath();g.moveTo(...p[i]);g.lineTo(...p[i+1]);g.lineWidth=2*(wAt(ws,(i+.5)/n)+o);g.stroke()}}
function cut(p,ws,t,w=O*1.5){const n=p.length-1,i=clamp(Math.round(t*n),1,n-1),dx=p[i+1][0]-p[i-1][0],dy=p[i+1][1]-p[i-1][1],l=Math.hypot(dx,dy)||1,r=wAt(ws,t),nx=-dy/l*r,ny=dx/l*r,bx=dx/l*3.5,by=dy/l*3.5;g.beginPath();g.moveTo(p[i][0]+nx,p[i][1]+ny);g.quadraticCurveTo(p[i][0]+bx,p[i][1]+by,p[i][0]-nx,p[i][1]-ny);g.lineWidth=w;g.strokeStyle=C.ink;g.stroke()}
// four-fingered hands. kind: relax, fist, open, hold, point
const HAND={relax:[[[2,-5],[13,-4],[20,1]],[[2,0],[15,2],[21,7]],[[1,5],[12,8],[17,12]],[[-1,-6],[6,-12],[12,-11]]],fist:[[[4,-6],[11,-6],[10,-2]],[[4,-1],[12,-1],[10,3]],[[3,5],[10,5],[8,8]],[[0,-7],[7,-10],[12,-6]]],open:[[[3,-6],[14,-10],[24,-14]],[[3,-1],[16,-2],[27,-3]],[[2,5],[14,8],[23,11]],[[-2,-7],[0,-15],[5,-22]]],hold:[[[3,-6],[13,-7],[17,-3]],[[3,-1],[14,-1],[18,3]],[[2,5],[12,5],[15,8]],[[-1,-7],[3,-15],[9,-18]]],point:[[[3,-6],[16,-7],[27,-7]],[[4,-1],[12,0],[10,4]],[[3,5],[10,6],[8,9]],[[0,-7],[7,-11],[13,-8]]]};
function hand(kind,col,pass){const f=HAND[kind]||HAND.relax;if(pass===0)el(0,0,10.5+O,10+O,C.ink);else el(0,0,10.5,10,col);
 for(const q of f){g.beginPath();g.moveTo(...q[0]);g.quadraticCurveTo(q[1][0],q[1][1],...q[2]);g.lineCap='round';g.lineWidth=pass===0?8.4+O*2:8.4;g.strokeStyle=pass===0?C.ink:col;g.stroke()}
 if(pass===1){for(const i of[0,1]){const a=f[i],b=f[i+1];curve([[(a[0][0]+b[0][0])/2+3,(a[0][1]+b[0][1])/2],[(a[1][0]+b[1][0])/2,(a[1][1]+b[1][1])/2]],1.8)}}}
function arm(ch,s,h,bend,kind,far,rot=0,flip=1){const[k,e]=ik(s,h,62,57,bend),p=limb(s,k,e),ws=[12.5,11,10,9.5,7.5],sk=ch.skin,top=ch.top;const a=Math.atan2(e[1]-k[1],e[0]-k[0])+rot,sl=ch.sleeve?.9:.24,sw=ch.sleeve?[15,14,13.5,13,13]:[15,14.5,14,14,14];
 const H1=ps=>{g.save();g.translate(e[0]+Math.cos(a)*5,e[1]+Math.sin(a)*5);g.rotate(a);g.scale(1,flip);hand(kind,sk,ps);g.restore()};
 tube(p,ws,C.ink,O);H1(0);tube(p,ws,sk,0);H1(1);
 if(!ch.noSl){tube(p,sw,C.ink,O,0,sl);tube(p,sw,top,0,0,sl);cut(p,sw,sl)}if(!ch.sleeve&&bend)0;return e}
function leg(ch,h,f,bend,toe,far){const[k,e0]=ik(h,[f[0],f[1]-15],80,77,bend),p=limb(h,k,e0,30,.3),ws=ch.legs==='pants'?[19,17,15.5,14.5,14.5]:[17,15.5,12.5,12.5,9];const col=ch.legs==='pants'?ch.legc:ch.skin;
 tube(p,ws,C.ink,O);tube(p,ws,col,0);if(ch.legs==='pants')cut(p,ws,.96);
 else{const s=[10,10,10.5,11,10.5];tube(p,s,C.ink,O,.84,1);tube(p,s,'#fff',0,.84,1);cut(p,s,.84)}
 if(ch.legs==='shorts'){const s=[21,20,20,20,20];tube(p,s,C.ink,O,0,.3);tube(p,s,ch.legc,0,0,.3);cut(p,s,.3)}shoe(ch,e0,toe);return p}
function shoe(ch,e,toe){g.save();g.translate(...e);g.rotate(toe);shape(()=>{g.moveTo(-12,-6);g.quadraticCurveTo(-18,4,-15,12);g.lineTo(36,12);g.quadraticCurveTo(40,2,26,-1);g.quadraticCurveTo(15,-3,11,-9);g.closePath()},ch.shoe||C.orange);rr(-16,9,54,7,3.5,'#fff',O*1.5);line([[13,-3],[17,-8]],2.4,'#fff');line([[19,-1],[22,-6]],2.4,'#fff');g.restore()}
const headXY=p=>T(p,6+p.bend*1.3,-128);
function person(ch,p,o={}){p={...STAND,...p};const s=o.s||1,F=o.flip?-1:1;const f=o.face||{};
 // hair that swings: simulated in the scene from the actor's own path
 g.save();g.translate(o.x||0,o.y||0);
 if(o.shadow!==0){const k=o.shadow??1;el(p.hx*s*F+(o.shx||0),6,72*s*(.55+.45*k),11*s*(.55+.45*k),`rgba(12,20,40,${.3*k})`)}
 g.translate(0,o.lift||0);g.scale(s*F,s);
 if(o.tail){const c=o.tail;g.save();const q=c.map(z=>[z[0]*1,z[1]]);const n=[];for(let i=0;i<q.length-1;i++)for(let j=0;j<5;j++)n.push([lerp(q[i][0],q[i+1][0],j/5),lerp(q[i][1],q[i+1][1],j/5)]);n.push(q[q.length-1]);const w=[7,14,16,12,2.5];tube(n,w,C.ink,O);tube(n,w,ch.hair,0);g.restore()}
 const nh=T(p,-11,0),fh=T(p,12,0),ns=NEARSH(p),fs=FARSH(p);
 arm(ch,fs,p.hl,p.el,o.handL||'relax',1,o.rl||0,o.fl||1);
 if(o.hold)o.hold(p,'far');
 const L1=leg(ch,fh,p.fl,p.kl,p.tl,1),L2=leg(ch,nh,p.fr,p.kr,p.tr,0);
 const spine=[T(p,0,2),T(p,p.bend*.25,-24),T(p,p.bend*.7,-52),T(p,p.bend*.85,-78),T(p,p.bend,-92)],sp=[];for(let i=0;i<spine.length-1;i++)for(let j=0;j<6;j++)sp.push([lerp(spine[i][0],spine[i+1][0],j/6),lerp(spine[i][1],spine[i+1][1],j/6)]);sp.push(spine[4]);
 const bw=ch.body||[25,22,26,28,19];
 const nk=[T(p,p.bend+2,-88),T(p,p.bend+5,-108),headXY(p)];tube(nk,[10.5,9.5,9.5],C.ink,O);tube(nk,[10.5,9.5,9.5],shade(ch.skin,.9),0);
 tube(sp,bw,C.ink,O);tube(sp,bw,ch.top,0);
 let sk=null;if(ch.legs==='skirt'){const a=L2[Math.round(30*.27)],b=L1[Math.round(30*.27)],w1=T(p,-24.5,-13),w2=T(p,25,-13),fl=(o.flut||[0,0]);const c=[(a[0]+b[0])/2,(a[1]+b[1])/2],dx=c[0]-p.hx,dy=c[1]-p.hy,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;const pr=v=>(v[0]-c[0])*nx+(v[1]-c[1])*ny;const hi=Math.max(pr(a),pr(b))+25,lo=Math.min(pr(a),pr(b))-25;const A=[c[0]+nx*hi+fl[0],c[1]+ny*hi+fl[1]],B=[c[0]+nx*lo+fl[0]*.7,c[1]+ny*lo+fl[1]*.7];const M=[(A[0]+B[0])/2+dx/l*7,(A[1]+B[1])/2+dy/l*7];
  sk=()=>{g.moveTo(...w1);g.quadraticCurveTo((w1[0]+A[0])/2+nx*3,(w1[1]+A[1])/2+ny*3,...A);g.quadraticCurveTo(...M,...B);g.quadraticCurveTo((w2[0]+B[0])/2-nx*3,(w2[1]+B[1])/2-ny*3,...w2);g.closePath()};shape(sk,ch.legc);curve([[lerp(A[0],B[0],.36)+dx/l*2,lerp(A[1],B[1],.36)+dy/l*2],[lerp(p.hx,lerp(A[0],B[0],.4),.5),lerp(p.hy,lerp(A[1],B[1],.4),.5)]],2);curve([[lerp(A[0],B[0],.68)+dx/l*2,lerp(A[1],B[1],.68)+dy/l*2],[lerp(p.hx,lerp(A[0],B[0],.62),.55),lerp(p.hy,lerp(A[1],B[1],.62),.55)]],2)}
 g.save();g.translate(...T(p,p.bend*.75,-50));g.rotate(p.lean+p.bend*.006);
 if(ch.sleeve){line([[7,-38],[8,52]],2.4,C.ink);curve([[-4,-42],[8,-30],[20,-42]],O*1.6);if(ch.trim)rr(-22,46,46,7,3,ch.trim,2.2)}
 else{curve([[-9,-42],[4,-31],[17,-42]],O*1.5);}
 if(ch.bib){rr(-18,-24,42,42,5,'#fff',O*1.4);g.fillStyle=ch.trim;g.font=`800 ${ch.bib.length>1?20:25}px M`;g.textAlign='center';g.textBaseline='middle';g.save();g.translate(3,-2);if(o.flip)g.scale(-1,1);g.fillText(ch.bib,0,0);g.restore()}
 if(ch.lanyard){curve([[-8,-42],[2,-12],[8,2]],2.6,C.gold);curve([[17,-42],[13,-12],[8,2]],2.6,C.gold);rr(3,0,13,9,4,'#d7dbe3',2)}
 g.restore();
 if(o.hold)o.hold(p,'lap');
 g.save();g.translate(...headXY(p));g.rotate(p.lean*.55+p.head);head(ch,f,o);g.restore();
 if(o.hold)o.hold(p,'mid');
 arm(ch,ns,p.hr,p.er,o.handR||'relax',0,o.rr||0,o.fr||1);
 if(o.hold)o.hold(p,'near');g.restore()}
const SKULL=[[-6,-60],[22,-55],[37,-36],[37,-14],[38,6],[41,20],[35,38],[18,47],[-4,42],[-22,28],[-36,12],[-44,-14],[-36,-44]];
function head(ch,f,o){const sk=ch.skin,h=ch.hair;
 g.translate(0,-10);
 hairBack(ch);
 shape(()=>smooth(SKULL),sk);
 // ear
 shape(()=>{g.ellipse(-24,4,10,12.5,-.2,0,TAU)},sk);curve([[-28,2],[-22,-2],[-20,5],[-25,8]],2.4);
 hairTop(ch);
 // eyes
 const lx=(f.lx||0)*6.5,ly=(f.ly||0)*6.5,lid=clamp(f.blink?1:(f.lid||0)),bw=f.b||0; // b>0 worried, <0 determined
 const wide=f.wide||1;
 const eye=(x,y,rx,ry,px,side)=>{g.save();g.beginPath();g.ellipse(x,y,rx,ry*wide,0,0,TAU);g.fillStyle='#fff';g.fill();g.save();g.clip();if(!f.squint){el(px+lx,y+ly+1,3.9*(f.pup||1),4.6*(f.pup||1),C.ink)}
   const L=y-ry*wide+lid*ry*wide*2,sl=-bw*side*4.5;if(lid>0||bw){g.beginPath();g.moveTo(x-rx-3,y-40);g.lineTo(x+rx+3,y-40);const base=lid>0?L:y-ry*wide+(bw?5:0);g.lineTo(x+rx+3,base+sl);g.lineTo(x-rx-3,base-sl);g.closePath();g.fillStyle=shade(sk,.93);g.fill();g.lineWidth=3;g.strokeStyle=C.ink;g.stroke()}
   g.restore();g.beginPath();g.ellipse(x,y,rx,ry*wide,0,0,TAU);g.lineWidth=O*1.6;g.strokeStyle=C.ink;if(!f.squint)g.stroke();
   if(f.squint){g.beginPath();g.ellipse(x,y,rx,ry*wide,0,0,TAU);g.fillStyle=sk;g.fill();curve(side<0?[[x-9,y-7],[x+7,y],[x-9,y+7]]:[[x+8,y-7],[x-7,y],[x+8,y+7]],O*1.5)}g.restore()};
 eye(33,-13,11.5,15.5,35,-1);eye(9,-12,15,16.5,13,1);
 const by=-36-(f.up||0)*6;const bc=shade(h,.75);curve([[-4,by+3+bw*3.5],[8,by-2],[19,by+1-bw*4.5]],ch.brow||5.2,bc);curve([[28,by+1-bw*4.5],[36,by-2],[43,by+3+bw*3.5]],ch.brow||5.2,bc);
 if(ch.glasses){for(const[x,y,r]of[[33,-12,15],[9,-11,17.5]]){g.beginPath();g.arc(x,y,r,0,TAU);g.lineWidth=4;g.strokeStyle=ch.glasses;g.stroke()}line([[-9,-13],[-26,-8]],4,ch.glasses)}
 if(ch.beard)shape(()=>{g.moveTo(-26,16);g.bezierCurveTo(-20,54,10,62,30,54);g.quadraticCurveTo(44,46,42,16);g.quadraticCurveTo(32,10,22,13);g.quadraticCurveTo(2,14,-8,8);g.closePath()},ch.beard,4);
 // nose
 shape(()=>{g.moveTo(21,-1);g.bezierCurveTo(30,-7,43,-3,42,5);g.bezierCurveTo(41,12,30,12,23,9)},sk,0);curve([[24,-3],[34,-4],[42,3],[36,10],[25,9]],O*1.6);
 mouth(f.m||'smile',sk);
 if(f.sweat){for(const[x,y]of[[-20,-40],[-34,-22]])shape(()=>{g.moveTo(x,y);g.quadraticCurveTo(x-7,y+10,x,y+12);g.quadraticCurveTo(x+6,y+10,x,y)},'#8fd3f7',2)}
}
function mouth(m,sk){const W='#fff',R='#8c2230';
 if(m==='smile'){curve([[2,22],[14,30],[28,29],[38,20]],O*1.6);curve([[-1,20],[3,24]],2.6);}
 if(m==='closed'){curve([[8,26],[20,27],[34,24]],O*1.6)}
 if(m==='frown'){curve([[8,31],[20,25],[34,29]],O*1.6)}
 if(m==='wobble'){curve([[5,28],[12,24],[19,29],[26,24],[34,28]],O*1.6)}
 if(m==='grin'){const s=()=>{g.moveTo(0,18);g.quadraticCurveTo(20,25,39,16);g.quadraticCurveTo(37,40,18,40);g.quadraticCurveTo(3,38,0,18)};shape(s,R);g.save();path(s);g.clip();rr(-4,12,48,14,0,W);el(20,43,13,8,'#e8606b');line([[-2,25],[42,24]],2,C.ink);g.restore();path(s);g.lineWidth=O*1.6;g.strokeStyle=C.ink;g.stroke()}
 if(m==='gasp'){shape(()=>g.ellipse(23,31,8,10,0,0,TAU),R,O*1.6)}
 if(m==='effort'){const s=()=>{g.moveTo(4,20);g.quadraticCurveTo(20,16,37,20);g.quadraticCurveTo(38,34,20,35);g.quadraticCurveTo(4,34,4,20)};shape(s,W,O*1.6);line([[5,27],[37,27]],2,C.ink);for(const x of[13,21,29])line([[x,20],[x,34]],1.7,C.ink)}
 if(m==='yell'){const s=()=>{g.moveTo(3,17);g.quadraticCurveTo(20,11,37,17);g.quadraticCurveTo(40,46,20,46);g.quadraticCurveTo(2,44,3,17)};shape(s,R);g.save();path(s);g.clip();rr(0,8,44,13,0,W);el(20,47,12,10,'#e8606b');g.restore();path(s);g.lineWidth=O*1.6;g.strokeStyle=C.ink;g.stroke()}}
function hairBack(ch){const h=ch.hair;if(ch.style==='bob')shape(()=>smooth([[-10,-64],[-40,-52],[-54,-16],[-52,24],[-40,40],[-20,36],[-8,10],[0,-30]]),h);
 if(ch.style==='bun'){shape(()=>g.ellipse(-26,-66,19,18,0,0,TAU),h);curve([[-34,-72],[-24,-64],[-16,-72]],2.2)}
 if(ch.style==='curly'){const c=[[-46,-8,17],[-48,-32,18],[-34,-54,19],[-10,-66,20],[16,-64,18],[33,-52,14],[-40,14,14]];for(const[x,y,r]of c)el(x,y,r+O,r+O,C.ink);for(const[x,y,r]of c)el(x,y,r,r,h)}
 if(ch.style==='pony'){el(-40,-34,8,9,C.orange,O*1.6)}}
function hairTop(ch){const h=ch.hair;
 if(ch.style==='curly'){const c=[[-34,-26,14],[-26,-44,16],[-6,-52,16],[14,-52,13],[28,-46,10]];g.save();for(const[x,y,r]of c)el(x,y,r,r,h);g.restore();curve([[-34,-12],[-22,-18],[-16,-30],[0,-38],[14,-41],[26,-38],[36,-41]],O*1.6);curve([[-30,-40],[-22,-48],[-14,-42]],2);curve([[4,-54],[12,-60],[20,-54]],2)}
 else if(ch.style==='quiff'&&!ch.cap){shape(()=>{g.moveTo(-27,-2);g.bezierCurveTo(-31,8,-42,4,-45,-14);g.bezierCurveTo(-49,-46,-32,-68,-8,-70);g.bezierCurveTo(8,-86,44,-84,48,-60);g.bezierCurveTo(48,-48,38,-42,28,-44);g.bezierCurveTo(16,-46,8,-46,2,-44);g.bezierCurveTo(-8,-36,-18,-30,-20,-14);g.quadraticCurveTo(-22,-6,-27,-2)},h);curve([[-34,-34],[-22,-50],[-4,-56]],2.2,shade(h,1.7));curve([[4,-62],[20,-70],[36,-64]],2.2,shade(h,1.7))}
 else if(ch.style==='crop'){const c=[[-37,-34,10],[-29,-50,11],[-15,-61,12],[2,-66,12],[18,-63,11],[31,-53,10]];for(const[x,y,r]of c)el(x,y,r+O,r+O,C.ink);shape(()=>{g.moveTo(-27,-2);g.bezierCurveTo(-31,8,-42,2,-44,-14);g.bezierCurveTo(-47,-44,-28,-62,-2,-62);g.bezierCurveTo(20,-62,36,-52,38,-38);g.bezierCurveTo(24,-45,10,-45,2,-43);g.bezierCurveTo(-8,-36,-18,-30,-20,-14);g.quadraticCurveTo(-22,-6,-27,-2)},h);for(const[x,y,r]of c)el(x,y,r,r,h);for(const[x,y]of[[-28,-48],[-10,-58],[10,-60],[24,-52]])curve([[x-5,y+2],[x,y-4],[x+5,y+1]],2,shade(h,1.7))}
 else{shape(()=>{g.moveTo(-27,-8);g.bezierCurveTo(-30,14,-46,8,-46,-14);g.bezierCurveTo(-48,-48,-24,-65,-2,-64);g.bezierCurveTo(22,-64,38,-50,38,-33);g.bezierCurveTo(26,-46,14,-42,6,-46);g.bezierCurveTo(0,-34,-16,-28,-20,-14);g.quadraticCurveTo(-22,-10,-27,-8)},h);curve([[-36,-30],[-26,-46],[-8,-54]],2.2,shade(h,1.7))}
 if(ch.cap){shape(()=>{g.moveTo(-46,-26);g.bezierCurveTo(-48,-76,34,-82,39,-38);g.quadraticCurveTo(0,-32,-46,-26)},ch.cap);shape(()=>{g.moveTo(14,-39);g.quadraticCurveTo(44,-52,70,-38);g.quadraticCurveTo(66,-31,38,-34);g.quadraticCurveTo(26,-34,14,-39)},shade(ch.cap,1.5));shape(()=>{g.moveTo(4,-66);g.lineTo(18,-64);g.lineTo(18,-54);g.lineTo(11,-48);g.lineTo(4,-54);g.closePath()},C.orange,2.4)}}
function ball(x,y,r,a,sx=1,sy=1){g.save();g.translate(x,y);g.scale(sx,sy);g.rotate(a);el(0,0,r,r,'#fff1da');g.save();g.beginPath();g.arc(0,0,r,0,TAU);g.clip();g.lineWidth=r*.17;g.strokeStyle=C.orange;for(const q of[-1,1]){g.beginPath();g.arc(q*r*1.25,0,r,0,TAU);g.stroke()}g.beginPath();g.moveTo(-r,0);g.lineTo(r,0);g.stroke();g.restore();g.rotate(-a);g.beginPath();g.arc(0,0,r,0,TAU);g.lineWidth=5;g.strokeStyle=C.ink;g.stroke();g.restore()}
function icepack(x,y,a=0,s=1){g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);shape(()=>smooth([[-25,-12],[-8,-15],[10,-13],[26,-13],[30,2],[24,16],[4,18],[-20,16],[-30,4]]),'#c4ebff');shape(()=>smooth([[-9,-15],[-12,-25],[0,-28],[12,-25],[9,-14]]),'#3b8fd0');for(const[i,j]of[[-14,2],[1,5],[14,1]])rr(i-6,j-5,11,10,2.5,'#fff',1.8,'#5aa9d6');g.restore()}
// ponytail: small rope simulation following the head
function tail(fn,t,o){const dt=1/60,n=6,L=13.5,t0=t-1.3,N=78;let pts=null,pv=null;const st=u=>{const a=fn(u),p={...STAND,...a.p},s=a.s||1,F=a.flip?-1:1,q=headXY(p),r=p.lean*.55+p.head,c=Math.cos(r),d=Math.sin(r),x=-46,y=-46;const lx=q[0]+x*c-y*d,ly=q[1]+x*d+y*c;return{a,s,F,w:[(a.x||0)+lx*s*F,(a.y||0)+(a.lift||0)+ly*s]}};
 let e;for(let i=0;i<=N;i++){e=st(t0+i*dt);const w=e.w,s=e.s;if(!pts){pts=[...Array(n)].map((_,k)=>[w[0]-e.F*k*4*s,w[1]+k*L*s]);pv=pts.map(q=>[...q])}else{for(let k=1;k<n;k++){const vx=(pts[k][0]-pv[k][0])*.955,vy=(pts[k][1]-pv[k][1])*.955;pv[k]=[...pts[k]];pts[k][0]+=vx-e.F*.05*s;pts[k][1]+=vy+1500*s*dt*dt}}
  pts[0]=[...w];for(let z=0;z<6;z++)for(let k=1;k<n;k++){const a=pts[k-1],b=pts[k],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,f=(d-L*s)/d;if(k===1){b[0]-=dx*f;b[1]-=dy*f}else{a[0]+=dx*f/2;a[1]+=dy*f/2;b[0]-=dx*f/2;b[1]-=dy*f/2}if(k===1){pts[0]=[...w];}}
  for(let k=1;k<n;k++){const lim=w[0]-e.F*(6+k*2)*s;if((pts[k][0]-lim)*e.F>0)pts[k][0]=lerp(pts[k][0],lim,.6)}}
 return pts.map(q=>[(q[0]-(e.a.x||0))/(e.s*e.F),(q[1]-(e.a.y||0)-(e.a.lift||0))/e.s])}
// an actor is a function of time giving pose + place; hair and skirt follow its motion
function actor(ch,fn,t,o={}){const a=fn(t),b=fn(t-.07),s=a.s||1,F=a.flip?-1:1;const hip=q=>[(q.x||0)+({...STAND,...q.p}).hx*(q.s||1)*F,(q.y||0)+(q.lift||0)+({...STAND,...q.p}).hy*(q.s||1)];const A=hip(a),B=hip(b);const fl=[clamp(-(A[0]-B[0])*F*.32/s,-16,16),clamp(-(A[1]-B[1])*.45/s,-30,8)];
 person(ch,a.p,{...a,...o,flut:fl,tail:ch.style==='pony'?tail(fn,t,o):null})}
function phone(cx,cy,w,rot,draw){const k=w/390,h=844*k,b=Math.max(2.5,13*k);g.save();g.translate(cx,cy);g.rotate(rot);rr(-w/2-b,-h/2-b,w+2*b,h+2*b,52*k+b,'#1d2436',Math.max(3,12*k));rr(-w/2,-h/2,w,h,42*k);g.save();g.clip();g.fillStyle=C.navy;g.fillRect(-w/2,-h/2,w,h);g.translate(-w/2,-h/2);g.scale(k,k);draw(k);g.restore();g.restore()}
