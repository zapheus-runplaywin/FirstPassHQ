// Engine: turns a part's list of shots into a timeline that follows the recorded voice.
const W=1920,HH=1080,im={},PARTS={},CUES=new Map();let NOW=0,SH0=0;
const part=(n,shots)=>PARTS[n]=shots;
const cue=(name,t,v=1)=>{const k=name+(SH0+t).toFixed(2);if(!CUES.has(k))CUES.set(k,[name,+(SH0+t).toFixed(3),v])}; // a sound, at shot time t
const cache={};function cached(k,w,h,f){if(!cache[k]){const c=document.createElement('canvas');c.width=w;c.height=h;const old=g;setG(c.getContext('2d'));f();setG(old);cache[k]=c}return cache[k]}
// shot: {l:['1','2.1'], pre, post, draw(t,s), mood, amb, iris}. s.a('2')=start of line 2 in this shot, s.e('2')=its end, s.D=length
function timeline(n){const lines=DATA.lines,shots=[],caps=[];let T=0;
 PARTS[n].forEach((sh,si)=>{let t=sh.pre??(si?.35:.9);const A={},E={};sh.l.forEach((q,qi)=>{const[ln,pc]=String(q).split('.');const ps=lines[ln-1].map((x,i)=>[x,i+1]).filter(x=>!pc||x[1]==pc);
   if(qi)t+=pc&&pc!=='1'?.2:.5;ps.forEach(([x,i],k)=>{if(k)t+=.2;const d=VO[x];A[ln+'.'+i]=t;if(!(ln in A))A[ln]=t;caps.push({t:T+t,d,x});t+=d;E[ln+'.'+i]=t;E[ln]=t})});
  const D=t+(sh.post??(si===PARTS[n].length-1?1.3:.45));shots.push({...sh,T,D,a:k=>A[k],e:k=>E[k]});T+=D});
 caps.forEach((c,i)=>c.end=Math.min(c.t+c.d+.45,caps[i+1]?caps[i+1].t-.06:1e9));return{shots,caps,DUR:Math.round(T*30)/30}}
let TLN=null;
function render(t){NOW=t;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle=C.navy;g.fillRect(0,0,W,HH);const q=TLN.shots;let i=q.findIndex(s=>t<s.T+s.D);if(i<0)i=q.length-1;const s=q[i];SH0=s.T;const u=t-s.T;
 g.save();s.draw(u,s);g.restore();g.globalAlpha=1;
 if(s.iris&&u<.55)iris(outq(u/.55),s.iris);const nx=q[i+1];if(nx&&nx.iris&&u>s.D-.42)iris(1-inq((u-s.D+.42)/.42),s.irisOut||[960,540]);
 if(s.iris)cue('swell',-.3);
 if(!s.nocap)capt(t,s.side);
 const f=Math.max(1-seg(t,0,.5),seg(t,TLN.DUR-.6,TLN.DUR-.05));if(f>0){g.fillStyle=`rgba(15,23,42,${f})`;g.fillRect(0,0,W,HH)}}
function iris(k,at){const c=Array.isArray(at)?at:[960,540],r=k*1700;path(()=>{g.rect(0,0,W,HH);g.moveTo(c[0]+r,c[1]);g.arc(c[0],c[1],r,0,TAU,true)});g.fillStyle=C.navy;g.fill()}
// captions: two lines at most; a long sentence turns the page part way through, in step with the voice
function wrap(x,mx){const L=[''];for(const w of x.split(' ')){const s=(L[L.length-1]+' '+w).trim();if(g.measureText(s).width>mx)L.push(w);else L[L.length-1]=s}return L}
function capt(t,side){const c=TLN.caps.find(c=>t>=c.t-.08&&t<c.end);if(!c)return;const mx=side?830:1430,cx=side==='l'?530:side==='r'?1390:960;g.font='800 40px M';let P=[c.x];
 const full=wrap(c.x,mx).length;if(full>2){let n=Math.ceil(full/2);const ws=c.x.split(' ');for(;;n++){P=[];let i0=0;for(let k=n;k>1;k--){const rest=ws.slice(i0).join(' ').length,goal=rest/k;let best=-1,bs=1e9,len=0;for(let i=i0;i<ws.length-1;i++){len+=ws[i].length+1;let sc=Math.abs(len-goal)/goal;if(/[.?!:;]$/.test(ws[i]))sc-=.42;else if(/,$/.test(ws[i]))sc-=.32;else if(/^(and|who|to|until|because|whether|so|or|with|from|for|such|then|when|like|before|what)$/i.test(ws[i+1]))sc-=.16;if(sc<bs){bs=sc;best=i}}P.push(ws.slice(i0,best+1).join(' '));i0=best+1}P.push(ws.slice(i0).join(' '));if(n>5||P.every(p=>wrap(p,mx).length<=2))break}}
 let a=c.t,x=P[P.length-1];const tot=P.join('').length;for(const p of P){const d=c.d*p.length/tot;if(t<a+d){x=p;break}a+=d}
 let L=wrap(x,mx);if(L.length>=2){const w0=g.measureText(x).width;for(let m=w0/L.length;m<mx;m+=20){const q=wrap(x,m);if(q.length<=L.length){L=q;break}}}
 const w=Math.max(...L.map(s=>g.measureText(s).width))+72,h=L.length*54+30,y=1050-h;rr(cx-w/2,y,w,h,18,'rgba(15,23,42,.93)');g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';L.forEach((s,k)=>g.fillText(s,cx,y+43+k*54))}
function text(x,X,Y,size,col='#fff',o={}){g.font=`${o.w||800} ${size}px M`;g.textAlign=o.a||'center';g.textBaseline='middle';if(o.out){g.lineWidth=o.out;g.lineJoin='round';g.strokeStyle=o.oc||C.ink;g.strokeText(x,X,Y)}g.fillStyle=col;g.fillText(x,X,Y)}
function wrapText(x,X,Y,size,mx,lh,col,a='center'){g.font=`800 ${size}px M`;let L=wrap(x,mx);if(L.length>1){const n=L.length;for(let m=g.measureText(x).width/n;m<mx;m+=mx*.02){const q=wrap(x,m);if(q.length<=n){L=q;break}}}L.forEach((s,i)=>text(s,X,Y+(i-(L.length-1)/2)*lh,size,col,{a}));return L.length}
// ---- people: modes are poses that move with time; act() blends from one to the next and walks when the place changes
const br=(t,o=0)=>Math.sin(t*2.1+o);
const M={
 idle:t=>({hy:-167+1.4*br(t),lean:.02+.012*br(t,.8),bend:1+br(t)*.6,hl:[38,-142+br(t)*2],hr:[-32,-142+br(t)*2],head:.02*Math.sin(t*.9)}),
 phone:t=>({hy:-167+br(t),lean:.03,bend:3,hl:[64,-206+br(t)],hr:[46,-200+br(t)-Math.max(0,Math.sin(t*3.1))*3],head:.2+.03*Math.sin(t*.8)}),
 folded:t=>({hy:-167+br(t),lean:-.02,bend:0,hl:[-8,-190],hr:[30,-198],el:1,er:1,head:.03*Math.sin(t)}),
 hips:t=>({hy:-167+br(t),hl:[34,-172],hr:[-24,-170],el:-1,er:1,lean:-.02,head:.03*Math.sin(t)}),
 shrug:t=>({hy:-167+br(t),hl:[92,-212+4*Math.sin(t*5)],hr:[-66,-212+4*Math.sin(t*5)],el:1,er:-1,head:.1,bend:2}),
 think:t=>({hy:-167+br(t),lean:-.03,hl:[6,-186],hr:[36,-246],el:1,er:1,head:-.08+.03*Math.sin(t*.8)}),
 talk:t=>({hy:-167+br(t),lean:.04,hl:[78+10*Math.sin(t*3.4),-212+12*Math.sin(t*4.6)],hr:[-34,-144],el:1,head:.05*Math.sin(t*2.6)}),
 wave:t=>({hy:-168+br(t),lean:-.02,hl:[70+18*Math.sin(t*11),-318],hr:[-32,-142],el:1,head:-.05}),
 point:t=>({hy:-167+br(t),lean:.05,hl:[128,-236+3*Math.sin(t*2)],hr:[-32,-142],head:0}),
 cheer:t=>({hy:-168+4*br(t*3),hl:[62,-330+8*Math.sin(t*9)],hr:[-66,-324+8*Math.sin(t*9+1)],el:1,er:-1,head:-.1}),
 thumb:t=>({hy:-167+br(t),lean:.02,hl:[84,-228+2*Math.sin(t*3)],hr:[-32,-142],head:.04}),
 heads:t=>({hy:-160+br(t),lean:.06,bend:6,hl:[44,-300],hr:[-34,-296],el:1,er:-1,head:.12+.03*Math.sin(t*3)}),
 sit:t=>({hx:0,hy:-104+br(t)*.8,lean:.04+.01*br(t),bend:4,head:.05,fl:[72,0],fr:[50,0],hl:[70,-140],hr:[52,-138]}),
 sitphone:t=>({hx:0,hy:-104+br(t)*.8,lean:.03,bend:4,head:.18+.02*Math.sin(t),fl:[72,0],fr:[50,0],hl:[68,-150],hr:[50,-160-Math.max(0,Math.sin(t*3.3))*3]}),
 sitsad:t=>({hx:0,hy:-104+br(t)*.8,lean:.3,bend:12,head:.34+.02*Math.sin(t),fl:[72,0],fr:[48,0],hl:[66,-118],hr:[56,-114]}),
 sittalk:t=>({hx:0,hy:-104+br(t)*.8,lean:.08,bend:5,head:.04*Math.sin(t*2.3),fl:[72,0],fr:[50,0],hl:[92+8*Math.sin(t*3),-172+8*Math.sin(t*4.1)],hr:[50,-136]}),
 desk:t=>({hx:0,hy:-104+br(t)*.7,lean:.1,bend:7,head:.12,fl:[72,0],fr:[50,0],hl:[96,-148+2.5*Math.sin(t*13)],hr:[74,-146+2.5*Math.sin(t*13+2)]}),
 deskhead:t=>({hx:0,hy:-104+br(t)*.7,lean:.14,bend:8,head:.22,fl:[72,0],fr:[50,0],hl:[62,-232],hr:[40,-222],el:1,er:1}),
 crouch:t=>({hx:-4,hy:-106+br(t)*.7,lean:.2,bend:8,fl:[52,0],fr:[-66,-4],tr:1,hl:[84,-150+3*Math.sin(t*3)],hr:[30,-130],head:0}),
 carry:t=>({hy:-166+br(t),lean:-.04,bend:-1,hl:[62,-176],hr:[30,-172],head:.05}),
 guard:t=>({hy:-140+5*Math.sin(t*7),lean:.14,bend:4,fl:[44+4*Math.sin(t*3.5),0],fr:[-44,0],hl:[112,-262+9*Math.sin(t*6)],hr:[-84,-258+9*Math.cos(t*6)],el:1,er:-1}),
};
const F={calm:{m:'closed'},happy:{m:'smile'},grin:{m:'grin',up:.4},worry:{m:'frown',b:.9},wobble:{m:'wobble',b:1},sad:{m:'frown',b:1,ly:.7,lid:.3},think:{m:'closed',b:.4,ly:-.7,lx:.5},down:{m:'closed',ly:.8,lx:.5,lid:.15},downhappy:{m:'smile',ly:.8,lx:.5,lid:.12},gasp:{m:'gasp',up:.7,wide:1.1,b:.5},firm:{m:'closed',b:-.5},yell:{m:'yell',up:.6},tired:{m:'frown',b:.5,lid:.45,ly:.3},downworry:{m:'frown',b:.9,ly:.7,lx:.5}};
const at=(ks,t)=>{let v=ks[0];for(const k of ks)if(t>=k[0])v=k;return v};
// act(ch,{x,y,s,flip,go:[[t0,t1,x1],...],do:[[t,mode],...],face:[[t,name],...],hold,handL,handR,shadow,seed}, t)
function act(ch,o,t){const s=o.s||1.5,sd=o.seed||0,dos=o.do||[[0,'idle']],fcs=o.face||[[0,'happy']];
 const md=(m,u)=>({...STAND,...(typeof m==='function'?m(u):typeof m==='string'?M[m](u+sd):m)});
 const pos=u=>{let x=o.x||0,v=0,ds=0,on=0,dir=0;for(const[t0,t1,x1]of o.go||[]){if(u<=t0)break;const k=clamp((u-t0)/(t1-t0)),V=(x1-x)/(t1-t0);if(u<t1){v=Math.abs(V);ds=v*(u-t0);on=Math.min(1,(u-t0)/.2,(t1-u)/.22);dir=Math.sign(V);x+=(x1-x)*k;break}x=x1;dir=Math.sign(V)}return{x,v,ds,on,dir}};
 const fn=u=>{let i=0;while(i<dos.length-1&&u>=dos[i+1][0])i++;let p=md(dos[i][1],u);if(i&&u<dos[i][0]+.4){p=mix(md(dos[i-1][1],u),p,ease((u-dos[i][0])/.4))}const w=pos(u);let flip=o.flip||0;if(w.dir)flip=w.dir<0?1:0;if(o.turn)for(const[a,f]of o.turn)if(u>=a)flip=f;
  if(w.v){const st=clamp(w.v/s*.72,95,205),T0=st/(w.v/s),q=walkP(w.ds/s/st,w.v/s,T0);if(o.carryw){const c=md(dos[i][1],u);q.hl=c.hl;q.hr=c.hr;q.el=c.el;q.er=c.er}p=mix(p,q,ease(w.on))}
  if(o.mod)p=o.mod(p,u)||p;const f=typeof fcs[0][1]==='string'?F[at(fcs,u)[1]]:at(fcs,u)[1];const m=at(dos,u)[1];
  const defL=m==='wave'?'open':m==='point'?'point':m==='phone'||m==='sitphone'?'hold':m==='cheer'?'fist':m==='thumb'?'fist':m==='shrug'||m==='talk'||m==='sittalk'?'open':'relax';
  return{p,x:w.x,y:o.y||985,lift:o.lift?o.lift(u):0,s,flip,face:{...f,...(o.look?{lx:o.look[0],ly:o.look[1]}:{}),blink:f.lid>.3?0:blink(u,sd*1.7)},handL:o.handL||defL,handR:o.handR||(m==='phone'||m==='sitphone'?'hold':m==='cheer'?'fist':m==='shrug'?'open':'relax'),shadow:o.shadow,shx:o.shx,hold:(q,l)=>{if((m==='phone'||m==='sitphone')&&l==='mid'&&!o.nophone)smallPhone(q.hr[0]+20,q.hr[1]-26,.14,1);if(m==='thumb'&&l==='near'){}if(o.hold)o.hold(q,l,u)}}};
 actor(ch,fn,t);return fn(t)}
// ---- the app on a big phone. items:[{at,s:'screen',r:[[t,x,y,w,h],...],tap:[[t,x,y],...]}], places in app points (390 wide)
const HEADS=['t-','role-paused','jo-today','cn-urgent','goals-todo','gd-','ci'];
function screen(n,sc=0){const m=im[n];if(!m)throw new Error('no screen '+n);const h=m.height*390/m.width;g.drawImage(m,0,-sc,390,h);if(sc>0&&h>900){g.save();g.beginPath();g.rect(0,0,390,62);g.clip();g.drawImage(m,0,0,390,h);g.restore()}
 if(n==='locked'){g.fillStyle=C.navy;g.fillRect(225,30-sc,160,115);crest(312,92-sc,1.02)}else if(n==='signin'){g.fillStyle=C.navy;g.fillRect(80,235,235,175);crest(195,322,1.6)}
 else if(HEADS.some(q=>n.startsWith(q))){const dim=/^ci[0-3]/.test(n);g.fillStyle=dim?dimCol(m):C.navy;g.fillRect(20,20,45,34);g.globalAlpha=dim?.4:1;crest(44,37,.31);g.globalAlpha=1}}
const dimCol=m=>{if(!m._d){const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.drawImage(m,8,8,1,1,0,0,1,1);const d=x.getImageData(0,0,1,1).data;m._d=`rgb(${d[0]},${d[1]},${d[2]})`}return m._d};
function crest(x,y,k){g.save();g.translate(x,y);g.scale(k,k);const sh=()=>{g.moveTo(-42,-44);g.quadraticCurveTo(0,-56,42,-44);g.lineTo(42,2);g.quadraticCurveTo(38,38,0,56);g.quadraticCurveTo(-38,38,-42,2);g.closePath()};shape(sh,C.orange,7,'#fff');g.save();path(sh);g.clip();g.fillStyle=C.navy2;g.fillRect(-60,14,120,60);g.lineWidth=5;g.strokeStyle='#fff';g.beginPath();g.moveTo(-60,16);g.quadraticCurveTo(-30,4,0,16);g.quadraticCurveTo(30,28,60,16);g.stroke();g.restore();path(sh);g.lineWidth=5;g.strokeStyle='#fff';g.stroke();el(0,-12,21,21,'#fff1da',4);g.save();g.beginPath();g.arc(0,-12,19,0,TAU);g.clip();g.lineWidth=4;g.strokeStyle=C.orange;for(const q of[-1,1]){g.beginPath();g.arc(q*24,-12,19,0,TAU);g.stroke()}line([[-20,-12],[20,-12]],4,C.orange);g.restore();g.restore()}
function app(t,items,o={}){const w=o.w||600,k=w/390,h=844*k,x=o.x||1430,t0=o.in??.3;if(t<t0-.02)return;const top=44+h/2,low=Math.min(top,1036-h/2);
 // where the phone sits, so that what is being shown is always on screen
 const keys=[];for(const it of items)for(const r of it.r&&it.r.length?it.r:[[it.at,0,0,1,1,1]]){const s=im[it.s],full=s.height*390/s.width,mx=Math.max(0,full-844);const c=r[2]+r[4]/2,sc=r[2]+r[4]>790?clamp(c-470,0,mx):0;keys.push([Math.max(r[0],it.at),clamp(500+h/2-(c-sc)*k,low,top),sc,it])}
 let cy=keys[0][1];for(const q of keys.slice(1))cy=lerp(cy,q[1],ease(seg(t,q[0]-.15,q[0]+.45)));
 let i=0;while(i<items.length-1&&t>=items[i+1].at)i++;
 const sc=it=>{let v=null;for(const q of keys)if(q[3]===it)v=v===null?q[2]:lerp(v,q[2],ease(seg(t,q[0]-.15,q[0]+.45)));return v||0};
 const e=o.static?1:over(seg(t,t0,t0+1.1)),e2=ease(seg(t,t0,t0+.7)),fr=o.from||[520,640];if(!o.static)cue('whoosh',t0);const kk=o.static?1:lerp(e2,e,.35);
 phone(lerp(fr[0],x,kk),lerp(fr[1],cy,kk),lerp(30,w,Math.max(.01,kk)),lerp(.14,o.rot||0,kk),()=>{const draw=(it,dx)=>{const s=sc(it);g.save();g.translate(dx,0);g.fillStyle=C.navy;g.fillRect(0,0,390,844);screen(it.s,s);
   (it.r||[]).forEach((r,j)=>{const nx=it.r[j+1],a=seg(t,r[0],r[0]+.25)*(1-seg(t,nx?nx[0]-.1:1e8,nx?nx[0]+.1:1e9));if(r[3]>1)ring(r[1],r[2]-s,r[3],r[4],a)});
   (it.tap||[]).forEach(q=>{tap(q[1],q[2]-s,t,q[0]);cue('tick',q[0])});g.restore()};
  const it=items[i],u=i&&!it.cut?ease(seg(t,it.at,it.at+.36)):1;if(u<1){draw(items[i-1],-u*120);g.fillStyle=`rgba(0,0,0,${.35*u})`;g.fillRect(0,0,390,844)}draw(it,(1-u)*390)})}
const dimBg=(a=.34)=>{g.fillStyle=`rgba(10,16,32,${a})`;g.fillRect(0,0,W,HH)};
// the person using it, large on the left, with their own place behind them
function appShot(bgf,ch,items,o={}){return(t,s)=>{const it=typeof items==='function'?items(s):items;g.save();bgf(t);g.restore();const a=ease(seg(t,(o.in??.3),(o.in??.3)+.5));dimBg(.36*(o.static?1:a));
 act(ch,{x:o.cx||430,y:o.cy||1230,s:o.cs||2.75,do:o.do||[[0,'phone']],face:o.face?o.face(s):[[0,'down']],shadow:0,seed:o.seed||1,...(o.act||{})},t);if(o.extra)o.extra(t,s);app(t,it,o)}}
// ---- question cards
const Q=['','Is everyone who works with our children properly checked?','Could we prove we’re doing the right thing?','Who’s coming tonight, and how are they feeling?','If a player has an allergic reaction, what do we do, and who do we call?','Did everyone get the message?','What’s on, and what do I need to do?','Have I done my community hours?','Who can contact my child, and who sees their information?','If something doesn’t feel right, who do I tell?','Are we getting better?','Who’s helping me become a better coach?','When can I play again, and who decides?'];
const WHO=['','Dana, admin','Morgan, president','Casey, head coach','Casey, head coach','Sam, team manager','Tess, athlete','Tess, athlete','Logan, parent','Everyone','The whole team','Alex, assistant coach','Jordan, athlete'];
function tickMark(x,y,k,t0,t){if(t<t0)return;cue('stamp',t0);const u=over(seg(t,t0,t0+.5)),z=lerp(2.2,1,clamp(u,0,1.2));g.save();g.translate(x,y);g.rotate(-.1);g.scale(k*z,k*z);g.globalAlpha=clamp((t-t0)/.1);el(0,0,62,62,'#1fa35b',9);g.beginPath();g.moveTo(-28,2);g.lineTo(-8,24);g.lineTo(32,-22);g.lineWidth=17;g.lineCap=g.lineJoin='round';g.strokeStyle='#fff';g.stroke();g.restore();g.globalAlpha=1}
function qcard(n,x,y,w,t,o={}){const k=o.k??over(seg(t,o.at||0,(o.at||0)+.55));if(o.k===undefined)cue('pop',o.at||0);if(k<=0)return;const h=w*(o.h||.56);g.save();g.translate(x,y);g.rotate((o.rot??-.02)+.004*Math.sin(t*1.3));g.scale(k,k);
 g.fillStyle='rgba(10,16,32,.35)';g.beginPath();g.roundRect(-w/2+14,-h/2+18,w,h,w*.035);g.fill();rr(-w/2,-h/2,w,h,w*.035,'#fffaf0',w*.011);rr(-w/2,-h/2,w,h*.2,[w*.035,w*.035,0,0],C.navy,w*.011);
 g.save();g.translate(-w/2+h*.17,-h/2+h*.14);el(0,0,h*.16,h*.16,C.orange,w*.009);text(String(n),0,h*.01,h*(n>9?.15:.18));g.restore();text(WHO[n],-w/2+h*.4,-h/2+h*.103,h*.092,'#fff',{a:'left'});
 {let fs=o.fs||.079;g.font=`800 ${w*fs}px M`;if(wrap(Q[n],w*.88).length>3)fs=Math.min(fs,.066);wrapText(Q[n],0,h*.105,w*fs,w*.88,w*fs*1.24,C.navy)};g.restore();if(o.tick!==undefined)tickMark(x+w*.44,y-h*.4,w/520,o.tick,t)}
// the board with all twelve. shown:{n:time}, ticked:{n:time}
function qboard(t,x,y,w,o={}){const h=w*.6,cw=w/4.35,ch=h/3.45;g.save();g.translate(x,y);rr(-w/2-16,-h/2-16,w+32,h+32,14,'#8a5a34',9,HI);rr(-w/2,-h/2,w,h,6,'#d9aa6c',5,HI);
 for(let i=0;i<60;i++)el(-w/2+rnd(i)*w,-h/2+rnd(i+70)*h,3,3,'rgba(120,75,30,.35)');
 for(let n=1;n<=12;n++){const cx=-w/2+w*.125+((n-1)%4)*w*.25,cy=-h/2+h*.17+Math.floor((n-1)/4)*h*.33,at=o.shown===true?-9:o.shown&&o.shown[n];const rot=(rnd(n+3)-.5)*.07;
  if(at===undefined||t<at){if(o.empty){g.save();g.translate(cx,cy);g.setLineDash([14,12]);rr(-cw/2,-ch/2,cw,ch,8,null,4,n===o.hot?'#fff':'rgba(90,55,25,.6)');g.setLineDash([]);if(n===o.hot){const p=.6+.4*Math.sin(t*5);g.globalAlpha=p;rr(-cw/2,-ch/2,cw,ch,8,'rgba(255,255,255,.25)');g.globalAlpha=1;text('?',0,4,ch*.6,'#fff')}g.restore()}continue}
  const u=at<0?1:over(seg(t,at,at+.5));if(at>=0)cue('pop',at);g.save();g.translate(cx,lerp(cy-140,cy,clamp(u,0,1.1)));g.rotate(rot);g.globalAlpha=clamp(u*3);rr(-cw/2+6,-ch/2+8,cw,ch,7,'rgba(70,40,15,.35)');rr(-cw/2,-ch/2,cw,ch,7,'#fffaf0',4);el(0,-ch/2+4,9,9,C.orange,3.5);
  text(String(n),-cw/2+22,-ch/2+24,w*.021,C.orange);wrapText(Q[n].replace('If a player has an allergic reaction, what do we do, and who do we call?','Allergic reaction: what do we do, who do we call?').replace('Is everyone who works with our children properly checked?','Is everyone with our children properly checked?'),0,8,w*.0205,cw*.84,w*.0245,C.navy);text(WHO[n].split(',')[0],0,ch/2-15,w*.0145,'#6b7690');g.restore();g.globalAlpha=1;
  if(o.ticked){const tt=o.ticked===true?-9:o.ticked[n];if(tt!==undefined&&t>=tt){g.save();if(tt<0){g.translate(cx+cw*.4,cy-ch*.34);g.scale(w/2600,w/2600);el(0,0,62,62,'#1fa35b',9);g.beginPath();g.moveTo(-28,2);g.lineTo(-8,24);g.lineTo(32,-22);g.lineWidth=17;g.lineCap=g.lineJoin='round';g.strokeStyle='#fff';g.stroke()}else tickMark(cx+cw*.4,cy-ch*.34,w/2600,tt,t);g.restore()}}}
 g.restore()}
