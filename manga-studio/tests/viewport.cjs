const puppeteer=require(process.env.PUPPETEER_MODULE||'puppeteer-core'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await puppeteer.launch({executablePath:process.env.CHROME_HEADLESS_SHELL,headless:'shell',args:['--disable-sync','--mute-audio','--disable-background-networking']});try{
const path=require('node:path'),base=path.resolve(__dirname,'..');
const server=require('http').createServer((req,res)=>{const f=req.url.slice(1)||'index.html';if(!/^[a-z0-9.-]+\.(js|css|html|png|json)$/.test(f)||!fs.existsSync(path.join(base,f))){res.writeHead(404);return res.end()}res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'})[path.extname(f)]||'text/html');res.end(fs.readFileSync(path.join(base,f)))});await new Promise(r=>server.listen(0,'127.0.0.1',r));server.unref();const url='http://127.0.0.1:'+server.address().port+'/';const p=await b.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.setViewport({width:320,height:844,hasTouch:true,isMobile:true});await p.setRequestInterception(true);p.on('request',r=>r.url().startsWith(url)&&r.method()==='GET'?r.continue():r.abort());
await p.goto(url+'#settings');await p.waitForSelector('[data-v2=openEditable]',{timeout:10000});
const click=async selector=>{await p.$eval(selector,e=>e.scrollIntoView({block:'center'}));await new Promise(r=>setTimeout(r,180));await p.tap(selector);await new Promise(r=>setTimeout(r,240))};
await p.evaluate(()=>location.hash='requests');await p.waitForSelector('[data-v2=requestLegacy]');
for(const s of ['requestNew','requestLegacy']){
 const sel='[data-v2='+s+']';
 assert(await p.$eval(sel,e=>e.getBoundingClientRect().right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth));
 await click(sel);await p.waitForSelector('dialog[open]');await click('dialog button[value=cancel]');
}
console.log('PASS request dialogs',await p.evaluate(()=>innerWidth));
const routes=await p.evaluate(()=>[...Object.keys(X_ROUTES),'cast','story','board']);
for(const width of [320,375,390,430,768,1024,1280]){
 await p.setViewport({width,height:850,isMobile:width<600,hasTouch:width<600});await new Promise(r=>setTimeout(r,280));
 let pass=0;
 for(const rt of routes){
  await p.evaluate(rt=>{location.hash=rt},rt);await p.waitForFunction(rt=>location.hash==='#'+rt&&tab===rt,{timeout:5000},rt);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const m=await p.evaluate(w=>{
   const max=document.documentElement.scrollWidth;
   const xs=[...document.querySelectorAll('body *')].filter(x=>x.getBoundingClientRect().right>w+1&&x.clientWidth>0&&!x.closest('.tool-tabs')).slice(-5).map(x=>[x.tagName,x.className?.baseVal||x.className,Math.ceil(x.getBoundingClientRect().right),(x.textContent||'').slice(0,22)]);
   return [max,document.getElementById('app').innerText.length,xs]
  },width);
  if(m[0]>width+1||m[1]<5)console.log('ISSUE',width,rt,JSON.stringify(m));else pass++
 }
 assert.equal(pass,routes.length,'Overflow or blank route at '+width+'px');console.log('WIDTH',width,pass,routes.length)
}

assert.deepEqual(errors,[]);console.log('PASS all studio routes at seven viewport widths');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
