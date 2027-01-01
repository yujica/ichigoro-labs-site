'use strict';
// This worker handles only the standalone manga studio.
const scope=new URL(self.registration.scope),rev=new URL(self.location.href).searchParams.get('build');
if(scope.pathname!=='/manga-studio/'||!/^v2-[0-9a-f]{7,40}$/.test(rev))throw Error('Invalid studio build');
const prefix='ichigoro-manga-studio-shell-',cacheName=prefix+rev;
const home=scope.href,entry=new URL('index.html',home).href;
const assets=['app.js','style.css','studio-core.js','studio-board.js','studio-features.js','studio-parity.js','studio-v2.css','manifest.json','studio192.png','studio512.png'].map(f=>new URL(rev+'/'+f,home).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const shell=await fetch(home,{cache:'no-store',credentials:'omit',redirect:'error'});
 if(!shell.ok||!(await shell.clone().text()).includes('src="'+rev+'/app.js"'))throw Error('Studio update incomplete');
 const cache=await caches.open(cacheName);
 await cache.addAll(assets.map(url=>new Request(url,{cache:'reload',credentials:'omit',redirect:'error'})));
 await cache.put(home,shell);
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys();
 await Promise.all(names.filter(k=>k!==cacheName&&k.startsWith(prefix)).map(k=>caches.delete(k)));
 await self.clients.claim()
})()));
self.addEventListener('fetch',event=>{
 const r=event.request;
 if(r.method!=='GET'||r.headers.has('range'))return;
 const url=r.url.split('#')[0];
 if(r.mode==='navigate'&&(url===home||url===entry)){
  event.respondWith(fetch(r).catch(async()=>await caches.match(home,{cacheName})||Response.error()))
 }else if(assets.includes(r.url)){
  event.respondWith(caches.match(r,{cacheName}).then(res=>res||fetch(r)))
 }
});
