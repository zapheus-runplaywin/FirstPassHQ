// NODE_PATH=$(npm root -g) node thumb.cjs : the YouTube thumbnail -> out/thumb.jpg (1920x1080)
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const br=await chromium.launch(),p=await br.newPage();p.on('pageerror',e=>console.error('ERR',e.message));
await p.exposeFunction('rd',q=>fs.readFileSync(`${__dirname}/shots/${q}.png`).toString('base64'));await p.exposeFunction('names',()=>['t-admin']);await p.goto('file://'+__dirname+'/index.html');
const D=JSON.parse(fs.readFileSync(__dirname+'/parts.json'))[13],vo=JSON.parse(fs.readFileSync(__dirname+'/vo.json'));
await p.evaluate(([s,d,v])=>load(14,s,d,v),[fs.readFileSync(__dirname+'/parts/14.js','utf8'),D,vo]);
const u=await p.evaluate(()=>{const t=2;g.save();cam(960,600,1.15);bg(0);g.restore();g.save();g.fillStyle='rgba(15,23,42,.35)';g.fillRect(0,0,W,HH);g.fillStyle=C.navy;g.beginPath();g.moveTo(0,0);g.lineTo(1080,0);g.lineTo(890,HH);g.lineTo(0,HH);g.fill();g.fillStyle=C.orange;g.beginPath();g.moveTo(1080,0);g.lineTo(1108,0);g.lineTo(918,HH);g.lineTo(890,HH);g.fill();
act(CASEY,{x:1200,y:1290,s:2.7,do:[[0,'think']],face:[[0,'worry']],shadow:0},t);act(JORDAN,{x:1790,y:1290,s:2.6,flip:1,do:[[0,'shrug']],face:[[0,'worry']],shadow:0,seed:3},t);act(DANA,{x:1490,y:1420,s:2.9,do:[[0,'heads']],face:[[0,'wobble']],shadow:0,seed:1},t);
[[1180,130,170,-.2],[1490,250,190,.05],[1780,130,170,.22]].forEach(([x,y,z,r])=>{g.save();g.translate(x,y);g.rotate(r);text('?',0,0,z,C.gold,{out:26});g.restore()});
text('12 questions',70,250,124,C.gold,{a:'left'});text('your club',70,420,124,'#fff',{a:'left'});text('must answer',70,590,124,'#fff',{a:'left'});
g.font='800 84px M';g.textAlign='left';let x=70;for(const[w,c]of[['First','#fff'],['Pass',C.orange],[' HQ',C.gold]]){g.fillStyle=c;g.fillText(w,x,900);x+=g.measureText(w).width}g.restore();return c.toDataURL('image/jpeg',.95)});
fs.writeFileSync(__dirname+'/out/thumb.jpg',Buffer.from(u.slice(23),'base64'));await br.close()})()
