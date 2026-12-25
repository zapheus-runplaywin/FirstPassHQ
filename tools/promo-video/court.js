const rnd=i=>{const x=Math.sin(i*127.1+3.3)*43758.5;return x-Math.floor(x)};
const cam=(x,y,z,r=0)=>{g.translate(W/2,HH/2);g.rotate(r);g.scale(z,z);g.translate(-x,-y)};
const blink=(t,o=0)=>((t+o)%3.3)<.12?1:0;
const IB='#3a4a5e'; // softer ink for backgrounds
function fan(i,x,y,j=0){const sk=['#f6c9a3','#b9774c','#7d5138','#f2bf98','#94623f'][i%5],tp=[C.orange,'#2fb5a0',C.navy2,C.gold,'#dfe4ec',C.orange][i*7%6],h=['#2b2338','#7a4a2b','#d9692b','#9a9aa4'][i*3%4];y+=j;shape(()=>{g.moveTo(x-27,y+66);g.quadraticCurveTo(x-30,y+4,x,y+2);g.quadraticCurveTo(x+30,y+4,x+27,y+66);g.closePath()},tp,4,IB);shape(()=>g.ellipse(x,y-22,19,22,0,0,TAU),sk,4,IB);shape(()=>{g.moveTo(x-20,y-20);g.quadraticCurveTo(x-24,y-50,x+2,y-48);g.quadraticCurveTo(x+24,y-46,x+20,y-24);g.quadraticCurveTo(x+4,y-36,x-20,y-20)},h,4,IB);el(x+4,y-20,5.5,6.5,'#fff',2.4);el(x+14,y-20,4.5,6.5,'#fff',2.4);el(x+6,y-20,1.8,1.8,C.ink);el(x+15,y-20,1.8,1.8,C.ink);curve([[x+3,y-9],[x+9,y-7],[x+15,y-10]],2.4)}
const cloud=(x,y,k)=>shape(()=>{g.moveTo(x-90*k,y+22*k);g.bezierCurveTo(x-130*k,y-20*k,x-70*k,y-46*k,x-50*k,y-30*k);g.bezierCurveTo(x-30*k,y-78*k,x+40*k,y-70*k,x+42*k,y-32*k);g.bezierCurveTo(x+90*k,y-54*k,x+124*k,y-4*k,x+88*k,y+22*k);g.closePath()},'#fff',0);
function sky(){g.fillStyle='#8fd0f2';g.fillRect(-600,-500,4200,1300);cloud(300,90,1.25);cloud(1080,20,1);cloud(1750,130,.9);cloud(2300,40,1.2)}
function court(side=0){sky();
 // trees, club rooms, fence
 for(let i=0;i<26;i++){const x=-500+i*150,r=90+rnd(i)*50,y=440-rnd(i+9)*40;shape(()=>smooth([[x-r,y+120],[x-r*1.05,y+10],[x-r*.6,y-r*.7],[x,y-r],[x+r*.7,y-r*.65],[x+r*1.05,y+20],[x+r,y+120]]),i%2?'#58b368':'#4aa35c',4,'#2f6f45')}
 shape(()=>poly([[-40,560],[-40,310],[520,310],[520,560]]),'#d9835f',5,IB);shape(()=>poly([[-90,316],[-20,220],[500,220],[570,316]]),'#6d7f96',5,IB);rr(20,390,96,170,4,'#3f5c86',5,IB);rr(170,390,130,90,4,'#bfe4f5',5,IB);line([[235,390],[235,480]],5,IB);rr(340,390,130,90,4,'#bfe4f5',5,IB);line([[405,390],[405,480]],5,IB);
 rr(96,244,330,56,6,C.navy,5,IB);g.fillStyle='#fff';g.font='800 27px M';g.textAlign='center';g.textBaseline='middle';g.fillText('BAYSIDE BULLETS',262,273);
 g.fillStyle='#63bd6a';g.fillRect(-600,556,4200,120);line([[-600,556],[3600,556]],5,'#2f6f45');
 g.lineWidth=2;g.strokeStyle='rgba(74,90,110,.42)';for(let x=-600;x<3600;x+=30){g.beginPath();g.moveTo(x,420);g.lineTo(x+110,600);g.moveTo(x+110,420);g.lineTo(x,600);g.stroke()}
 for(let x=-560;x<3600;x+=220)line([[x,408],[x,606]],8,'#8796a8');line([[-600,414],[3600,414]],8,'#8796a8');
 // light tower
 line([[1960,560],[1960,40]],16,'#8796a8');rr(1890,10,140,54,8,'#e9edf3',5,IB);for(const x of[1912,1960,2008])el(x,37,15,15,'#fff6cf',4);
 if(side<2)for(let i=0;i<9;i++)fan(i,760+i*76,540);
 rr(700,606,730,20,5,'#b98552',5,IB);for(const x of[730,1060,1380])line([[x,628],[x,662]],10,IB);
 if(side){g.fillStyle='#63bd6a';g.fillRect(-600,664,4200,1300);g.fillStyle='#d9cfc0';g.fillRect(-600,790,4200,420);line([[-600,790],[3600,790]],5,'#8f8574');line([[-600,1210],[3600,1210]],5,'#8f8574');for(let x=-500;x<3600;x+=300)line([[x,792],[x-70,1208]],3.5,'#b9ae9c');for(let i=0;i<70;i++){const x=-560+rnd(i)*3900,y=690+rnd(i+90)*78;curve([[x-7,y-9],[x,y],[x+6,y-11]],3.5,'#459a50')}return}
 // court: green surround, blue court
 g.fillStyle='#3fae78';g.fillRect(-600,664,4200,1200);line([[-600,664],[3600,664]],5,'#23704a');
 shape(()=>poly([[-200,716],[2500,716],[3300,1900],[-1000,1900]]),'#2b8fcb',0);line([[-200,716],[2500,716]],9,'#fff');line([[720,716],[380,1900]],9,'#fff');line([[1600,716],[1940,1900]],9,'#fff');
 g.beginPath();g.ellipse(1160,960,190,56,0,0,TAU);g.lineWidth=9;g.strokeStyle='#fff';g.stroke();g.beginPath();g.ellipse(2440,930,560,170,0,Math.PI*.6,Math.PI*1.4);g.stroke()}
function post(x,y,k,net=0){el(x,y+4,54*k,13*k,'rgba(12,20,40,.3)');line([[x,y],[x,y-560*k]],22*k,C.ink);line([[x,y],[x,y-560*k]],13*k,'#eef1f5');rr(x-44*k,y-12*k,88*k,18*k,8*k,'#5b6b80',5*k);const rx=x-62*k,ry=y-545*k;line([[x,ry],[rx+30*k,ry]],16*k,C.ink);line([[x,ry],[rx+30*k,ry]],7*k,C.orange);
 g.beginPath();g.ellipse(rx,ry,34*k,10*k,0,Math.PI,TAU);g.lineWidth=11*k;g.strokeStyle=C.ink;g.stroke();g.lineWidth=5*k;g.strokeStyle=C.orange;g.stroke();
 return()=>{g.lineWidth=3*k;g.strokeStyle='#fff';for(let i=0;i<=7;i++){const u=i/7*2-1;g.beginPath();g.moveTo(rx+u*33*k,ry+5*k);g.quadraticCurveTo(rx+u*(26+net*8)*k,ry+34*k,rx+u*(20-net*6)*k,ry+(66+net*18)*k);g.stroke()}for(const h of[24,44])line([[rx-(29-h*.14)*k,ry+h*k],[rx+(29-h*.14)*k,ry+h*k]],2.6*k,'#fff');g.beginPath();g.ellipse(rx,ry,34*k,10*k,0,0,Math.PI);g.lineWidth=11*k;g.strokeStyle=C.ink;g.stroke();g.lineWidth=5*k;g.strokeStyle=C.orange;g.stroke()}}
function board(x,y,k,a,b,top='LAST QUARTER',hot=0){g.save();g.translate(x,y);g.scale(k,k);line([[-120,180],[-120,460]],26,C.ink);line([[120,180],[120,460]],26,C.ink);line([[-120,180],[-120,460]],16,'#7b8aa0');line([[120,180],[120,460]],16,'#7b8aa0');rr(-215,-10,430,210,14,C.navy,9);rr(-215,-10,430,58,[14,14,0,0],hot?C.gold:C.orange,7);g.fillStyle=hot?C.navy:'#fff';g.textAlign='center';g.textBaseline='middle';g.font='800 31px M';g.fillText(top,0,21);g.font='800 25px M';g.fillStyle='#cdd6e4';g.fillText('BULLETS',-105,76);g.fillText('UNICORNS',105,76);g.font='800 84px M';g.fillStyle=C.gold;g.fillText(a,-105,143);g.fillText(b,105,143);g.restore()}
const PAD=[-560,-460,3900,2100];
function bg(side=0){g.drawImage(cached('court'+side,PAD[2],PAD[3],()=>{g.translate(-PAD[0],-PAD[1]);court(side)}),PAD[0],PAD[1])}
const arc=(a,b,u,h)=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u)-4*h*u*(1-u)];
const handW=(q,x,y)=>[q.x+x*(q.s||1)*(q.flip?-1:1),q.y+(q.lift||0)+y*(q.s||1)];
// ---- poses
