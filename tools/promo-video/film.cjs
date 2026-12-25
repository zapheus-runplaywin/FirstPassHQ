// node film.cjs still N t,t,... | node film.cjs time N | node film.cjs film N worker workers
const {chromium}=require('playwright'),fs=require('fs');const [,,mode,n,a,b]=process.argv,nn=String(n).padStart(2,'0');
(async()=>{const br=await chromium.launch(),p=await br.newPage();let bad=0;p.on('pageerror',e=>{bad=1;console.error('ERR',e.message)});p.on('console',m=>console.error(m.text()));
await p.exposeFunction('rd',q=>fs.readFileSync(`${__dirname}/shots/${q}.png`).toString('base64'));const src=fs.readFileSync(`${__dirname}/parts/${nn}.js`,'utf8');
const all=fs.readdirSync(__dirname+'/shots').filter(f=>f.endsWith('.png')).map(f=>f.slice(0,-4)).filter(q=>src.includes(`'${q}'`));await p.exposeFunction('names',()=>all);
await p.goto('file://'+__dirname+'/index.html');const D=JSON.parse(fs.readFileSync(__dirname+'/parts.json'))[n-1],vo=JSON.parse(fs.readFileSync(__dirname+'/vo.json'));
const DUR=await p.evaluate(([n,s,d,v])=>load(n,s,d,v),[+n,src,D,vo]);
const save=(f,s)=>fs.writeFileSync(f,Buffer.from(s.slice(23),'base64'));
if(mode==='still'){const L=a==='auto'?(await p.evaluate(()=>TLN.shots.flatMap(s=>s.stills?s.stills.map(k=>s.T+k*s.D):s.D>9?[s.T+s.D*.22,s.T+s.D*.55,s.T+s.D*.88]:s.D>4?[s.T+s.D*.35,s.T+s.D*.85]:[s.T+s.D*.7]))):a.split(',').map(Number);for(const t of L)save(`${__dirname}/out/s${nn}_${t.toFixed(2).padStart(6,'0')}.jpg`,await p.evaluate(t=>shot(t,.8),t))}
else if(mode==='time'){fs.writeFileSync(`${__dirname}/out/${nn}.json`,JSON.stringify(await p.evaluate(()=>dump())));console.log(nn,DUR)}
else{const N=Math.round(DUR*30);for(let f=+a;f<N;f+=+b)save(`${__dirname}/out/f${nn}/${String(f).padStart(5,'0')}.jpg`,await p.evaluate(t=>shot(t),f/30))}
await br.close();process.exit(bad)})()
