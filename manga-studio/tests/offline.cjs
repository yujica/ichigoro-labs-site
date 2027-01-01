const fs=require('node:fs'),pup=require(process.env.PUPPETEER_MODULE||'puppeteer-core'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dir='/manga-studio/',assets=['style.css','app.js','studio-board.js','studio-core.js','studio-features.js','studio-parity.js','studio-v2.css','manifest.json','studio192.png','studio512.png'];
let build='v2-abc1234',down=false,incomplete=false;
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost'),file=u.pathname.split('/').at(-1)||'index.html';
 if(down){req.socket.destroy();return}
 if(![dir,dir+'index.html',dir+'studio-sw.js',...assets.map(x=>dir+build+'/'+x)].includes(u.pathname)||incomplete&&file==='studio-board.js'){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({'js':'text/javascript','html':'text/html','css':'text/css','json':'application/manifest+json','png':'image/png'})[file.split('.').at(-1)]);
 res.setHeader('Cache-Control','no-store');
 let data=fs.readFileSync(path.join(root,file));
 if(file==='index.html')for(const f of assets)data=data.toString().replace('"'+f+'"','"'+build+'/'+f+'"');
 res.end(data)
});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+dir;
 const b=await pup.launch({executablePath:process.env.CHROME_HEADLESS_SHELL,headless:'shell',args:['--disable-background-networking','--mute-audio','--disable-sync']});
 try{
 let p=await b.newPage();

 const load=async()=>{p.on('pageerror',e=>console.error(e.message));p.on('console',v=>{if(v.type()==='error')console.log(v.text().slice(0,165))});await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});await p.goto(base+'#settings',{waitUntil:'domcontentloaded'});await p.waitForSelector('[data-v2=openEditable]',{timeout:5500})};
 const ready=async()=>p.waitForFunction(rev=>navigator.serviceWorker.controller?.scriptURL.endsWith('?build='+rev),{timeout:7000},build);
 await load();await ready();
 assert.equal(await p.evaluate(async()=>{project().name='接続なしの原稿';return flush()}),true);
 const check=async()=>{assert.equal(await p.evaluate(()=>project().name),'接続なしの原稿');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)};
 down=true;await p.close();p=await b.newPage();await load();await check();
 assert.equal(await p.evaluate(async()=>{const keys=await caches.keys(),c=await caches.open(keys[0]);return (await c.keys()).length}),11);
 console.log('PASS close and restart without server, offline IndexedDB recovery, 11 static entries');
 down=false;build='v2-abc1235';await p.reload();await ready();await p.waitForSelector('[data-v2=openEditable]');await check();
 incomplete=true;assert.equal(await p.evaluate(async()=>{const r=await navigator.serviceWorker.register('./studio-sw.js?build=v2-abc1236');const w=r.installing;return new Promise(resolve=>{if(!w||w.state==='redundant')resolve(true);else w.onstatechange=()=>{if(w.state==='redundant')resolve(true);if(w.state==='activated')resolve(false)}})}),true);
 down=true;await p.reload();await p.waitForSelector('[data-v2=openEditable]');await ready();await check();console.log('PASS update and rejected mismatched install, offline fallback')
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
