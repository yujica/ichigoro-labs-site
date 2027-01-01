const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const puppeteer=require(process.env.PUPPETEER_MODULE||'puppeteer-core'),root=path.resolve(__dirname,'..'),out=process.env.QA_OUTPUT||'/tmp/ichigoro-manga-v2-qa';fs.mkdirSync(out,{recursive:true});
const files=new Set(['index.html','style.css','app.js','studio-core.js','studio-features.js','studio-board.js','studio-parity.js','studio-v2.css']);const server=http.createServer((req,res)=>{const f=req.url==='/'?'index.html':req.url.slice(1);if(!files.has(f)){res.statusCode=404;return res.end()}res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(path.join(root,f)))});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await puppeteer.launch({executablePath:process.env.CHROME_HEADLESS_SHELL,headless:'shell',args:['--disable-background-networking','--disable-sync','--no-first-run','--mute-audio','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});
try{const p=await browser.newPage(),errors=[],external=[];await p.setViewport({width:1440,height:900});await p.setRequestInterception(true);p.on('request',r=>{const u=r.url();if(u.startsWith(origin+'/')||u.startsWith('data:')||u.startsWith('blob:'))r.continue();else{external.push(u);r.abort()}});p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE_ERROR',m.text().slice(0,250))});await p.goto(origin+'/');await p.waitForSelector('[data-action=addChar]');const click=async s=>{
 const modal=s==='dialog button[value=ok]';
 if(modal)await p.evaluate(()=>{window.lessonClosed=false;X('dialog').addEventListener('close',()=>window.lessonClosed=true,{once:true})});
 await p.click(s);
 if(modal)await p.waitForFunction(()=>window.lessonClosed,{timeout:5000});
 await delay(120)
},fill=async(s,v)=>{await p.$eval(s,(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},v);await delay(100)},confirm=async()=>{await click('dialog button[value=ok]');await p.waitForFunction(()=>!document.querySelector('dialog').open);await delay(250)},go=async r=>{await p.evaluate(x=>location.hash=x,r);await delay(230);await p.waitForFunction(x=>location.hash==='#'+x,{},r)};
await go('settings');
const old=await p.evaluate(()=>JSON.stringify(project().characters));
const native=process.env.CHAR_ZIP_ROOT;
async function chooseZip(file){
 const [chooser]=await Promise.all([p.waitForFileChooser(),p.click('[data-v2=importCharZip]')]);await chooser.accept([file]);
 await p.waitForSelector('dialog[open] [name=row0]',{timeout:5000})
}
if(native){
 const fileAt=dir=>{const folder=path.join(native,dir);return path.join(folder,fs.readdirSync(folder).find(x=>x.endsWith('.zip')))};
 await chooseZip(fileAt('char'));await click('dialog button[value=cancel]');
 assert.equal(await p.evaluate(()=>JSON.stringify(project().characters)),old);
 await chooseZip(fileAt('exchange/zip70'));await confirm();await p.waitForFunction(()=>project().characters.some(c=>c.name==='架空人物'));
 await p.reload();await p.waitForSelector('[data-v2=importCharZip]');
 const verify=await p.evaluate(async()=>{
 const list=project().characters.slice(-3),c=list.find(x=>x.name==='架空人物');
 const photos=list.flatMap(x=>x.refs);
 for(const src of photos){const im=new Image();im.src=src;await im.decode()}
 return [Object.values(FIELDS).flat().filter((key,i)=>c.v2.fields[key]?.value===(i===33?'#123456':'試験'+i)).length,c.color,c.v2.tags.length,c.v2.favorite,photos.length,new Set(photos).size,c.v2.palette[0].hex]
 });
 assert.deepEqual(verify,[70,'#123456',2,true,2,2,'#123456']);
 await chooseZip(fileAt('exchange/single'));await confirm();
 assert.ok(await p.evaluate(()=>{const list=project().characters,z=list.at(-1);return z.name.includes('取込')&&z.refs.length===1&&list.some(x=>x.id!==z.id&&x.refs[0]===z.refs[0])}));
 assert.equal(await p.evaluate(()=>JSON.stringify(project().characters.slice(0,-4))),old);
 console.log('PASS real native full, single and 70-field ZIP, two decodable images, tags, palette, cancel, duplicate isolation and reload');
 const dir=path.join(native,'exchange/links');
 await chooseZip(path.join(dir,fs.readdirSync(dir).filter(x=>x.endsWith('.zip')).sort().at(-1)));
 await p.select('dialog [name=includeWorks]','yes');await confirm();await p.reload();await p.waitForSelector('[data-v2=importCharZip]');
 assert.deepEqual(await p.evaluate(()=>{
  const w=state.projects.find(x=>x.name==='架空作品ABC'),r=w.relations[0],g=w.v2.graphs[0];
  return [w.setting,w.v2.theme,w.v2.synopsis,w.v2.phase,w.characters.length,w.characters.every(c=>c.role==='主人公'&&c.v2.appearances.some(x=>x.title===w.name)&&g.members.includes(c.id)),[r.from,r.to].every(k=>g.members.includes(k)),r.detail,project().relations.some(z=>z.from===r.from&&z.to===r.to)]
 }),['架空の世界','旅','架空のあらすじ','構想中',2,true,true,{like:1,trust:2,wary:3,respect:4,jealous:5,surface:'表の態度',honne:'秘密の本音',trigger:'発端',current:'現在',past:'過去'},true]);
 await go('graphs');await p.select('#graphSelect',await p.evaluate(()=>project().v2.graphs.at(-1).id));
 await click('[data-v2=graphReverse]');await fill('dialog [name=label]','恩人');await fill('dialog [name=trust]','5');await confirm();
 await click('[data-v2=graphEditRel]');await fill('dialog [name=event]','再会');await fill('dialog [name=like]','4');await confirm();
 await p.waitForFunction(()=>project().relations.at(-2).detail.like===4&&document.querySelector('#saveStatus').textContent==='端末内保存',{timeout:4000});
 await p.reload();await p.waitForSelector('#graphSelect');
 assert.ok(await p.evaluate(()=>{const [a,b]=project().relations.slice(-2);return a.from===b.to&&a.to===b.from&&a.detail.like===4&&a.history[0].title==='再会'&&b.label==='恩人'&&b.detail.trust===5&&state.projects.at(-1).relations[0].detail.like===1}));
 console.log('PASS native work, two roles, graph, five feelings and notes, reverse, edit history, isolation and reload');
 await go('settings');await chooseZip(fileAt('exchange/branches'));await confirm();
 await p.reload();await p.waitForSelector('[data-v2=importCharZip]');
 const ids=await p.evaluate(()=>{
  const pair=project().characters.slice(-2),first=pair.find(c=>c.v2.variants.length),other=pair.find(c=>c!==first);
  const b=first.v2.variants[0],w=branchRows(first,'worlds')[0];
  return [first.id,other.id,b.title,b.fields['読み方'].value,w.title,w.fields['読み方'].value,first.v2.fields['読み方']?.value||'',branchRows(other,'worlds')[0].id===w.id,branchRows(state.projects.at(-1).characters[0],'worlds')[0].id===w.id]
 });
 assert.deepEqual(ids.slice(2),['架空冬服','ふゆ','架空宇宙','そら','',true,true]);
 await go('details');await p.select('#xCharSelect',ids[1]);await click('[data-group=worlds][data-v2=detailTab]');
 await click('[data-v2=branchEdit]');await fill('dialog [name=field0]','うみ');await confirm();
 await p.waitForFunction(()=>document.querySelector('#saveStatus').textContent==='端末内保存');await p.reload();await p.waitForSelector('#xCharSelect');
 assert.deepEqual(await p.evaluate(ids=>ids.slice(0,2).map(id=>{
  const c=project().characters.find(x=>x.id===id),b=branchRows(c,'worlds')[0];
  return [b.fields['読み方'].value,Object.keys(b.fields).length,c.v2.fields['読み方']?.value||'']
 }),ids),[['そら',1,''],['うみ',1,'']]);
 await p.select('#xCharSelect',ids[1]);await click('[data-group=worlds][data-v2=detailTab]');await click('[data-v2=branchEdit]');
 await fill('dialog [name=field0]','');await confirm();
 assert.equal(await p.evaluate(()=>Object.keys(branchRows(character(),'worlds')[0].fields).length),0);
 console.log('PASS native variant, common world across projects, per-character sparse overrides, reset and persistence');
 await p.select('#xCharSelect',ids[0]);await click('[data-group=history][data-v2=detailTab]');
 assert.deepEqual(await p.evaluate(()=>character().v2.history.map(x=>x.memo).sort()),['そら','ふゆ'].sort());
 const histId=await p.evaluate(()=>character().v2.history.find(x=>x.type==='variants').id);
 await click('[data-v2=restoreField][data-xid="'+histId+'"]');await confirm();
 assert.ok(await p.evaluate(()=>{const c=character().v2;return !c.variants[0].fields['読み方']&&c.worlds[0].fields['読み方'].value==='そら'&&!c.fields['読み方']}));
 await click('[data-v2=restoreField]');await confirm();
 assert.equal(await p.evaluate(()=>character().v2.variants[0].fields['読み方'].value),'ふゆ');
 await go('settings');await chooseZip(fileAt('exchange/timeline'));await confirm();
 await p.reload();await p.waitForSelector('[data-v2=importCharZip]');
 const actor=await p.evaluate(()=>project().characters.slice(-2).find(c=>c.v2.life.length).id);
 await go('details');await p.select('#xCharSelect',actor);await click('[data-group=life][data-v2=detailTab]');
 assert.deepEqual(await p.evaluate(()=>{const ev=character().v2.life[0];return [ev.title,ev.date,ev.status,ev.text,project().characters.slice(-2).some(x=>x.id!==character().id&&ev.tags.includes(x.id))]}),['架空の転校','12歳の夏','出会い','友達との約束',true]);
 await click('[data-v2=editRecord][data-kind=life]');await fill('dialog [name=date]','冬休み');await click('dialog [data-life]:checked');await confirm();
 await p.waitForFunction(()=>document.querySelector('#saveStatus').textContent==='端末内保存');await p.reload();await p.waitForSelector('#xCharSelect');await p.select('#xCharSelect',actor);
 assert.deepEqual(await p.evaluate(()=>[character().v2.life[0].date,character().v2.life[0].tags]),['冬休み',[]]);
 console.log('PASS native history, scoped restore and undo, timeline links, edit and reload');
 await go('settings');
 const masterFile=fileAt('master'),openMaster=async()=>{
  const [fc]=await Promise.all([p.waitForFileChooser(),p.click('[data-v2=importMaster]')]);await fc.accept([masterFile]);await p.waitForSelector('dialog[open] [name=master0]',{timeout:6500})
 };
 const count=await p.evaluate(()=>state.projects.length);
 await openMaster();await click('dialog button[value=cancel]');assert.equal(await p.evaluate(()=>state.projects.length),count);
 await openMaster();await confirm();await p.reload();await p.waitForSelector('[data-v2=importMaster]');
 assert.deepEqual(await p.evaluate(async()=>{
  const w=state.projects.at(-1),ch=w.chapters[0],pg=ch.pages[0],v=pg.v2;
  const a=['text','image','final'].map(type=>v.versions.find(x=>x.id===v.adopted[type]&&x.type===type));
  for(const x of a.slice(1)){const im=new Image();im.src=x.image;await im.decode()}
  return [state.projects.length,w.chapters.length,ch.pages.length,ch.v2.plot.length,ch.v2.plot[0].id===ch.v2.adopted,v.versions.length,v.adoptions.length,a[0].text===pg.dialogue&&!!pg.dialogue,a[1].image!==a[2].image,pg.status]
 }),[count+1,1,1,1,true,3,4,true,true,'作画完了']);
 console.log('PASS MANGA MASTER BASE 16 ZIP, cancel, adopted story, text, image, final, history and reload');
 await go('versions');
 const pathIn=path.join(native,'exchange/board'),beforeBoard=await p.evaluate(()=>JSON.stringify([page().board,page().v2.adopted]));
 const [pick]=await Promise.all([p.waitForFileChooser(),p.click('[data-v2=receiveNames]')]);
 await pick.accept([path.join(pathIn,fs.readdirSync(pathIn).find(x=>x.endsWith('.json')))]);
 await p.waitForSelector('dialog[open] details',{timeout:5000});await confirm();await p.reload();await p.waitForSelector('[data-v2=sendNames]');
 assert.equal(await p.evaluate(()=>JSON.stringify([page().board,page().v2.adopted])),beforeBoard);
 assert.ok(await p.evaluate(async()=>{
  const v=page().v2.versions[0],im=new Image();im.src=v.image;await im.decode();
  return v.type==='image'&&v.text&&im.width>0
 }));
 const outbound=await p.evaluate(()=>makeNameReturn());fs.writeFileSync(path.join(out,'studio-return.json'),JSON.stringify(outbound));
 assert.ok(await p.evaluate(async()=>{
  const prev=pageId,ch=chapter(),old=ch.pages;
  try{
   ch.pages=[old[0],makePage('追加')];hydrate();ch.pages[1].board.panels[0].caption='different';
   const data=makeNameReturn(),result=await readNameReturn(data);
   if(result.length!==2||result[0].version.image===result[1].version.image||prev!==pageId)return false;
   data.pages[1].page=1;try{await readNameReturn(data);return false}catch{return true}
  }finally{ch.pages=old}
 }));
 const selectFile=async()=>{
  const [fc]=await Promise.all([p.waitForFileChooser(),p.click('[data-v2=receiveNames]')]);await fc.accept([path.join(out,'studio-return.json')]);await p.waitForSelector('dialog[open] [name=take2]',{timeout:4500})
 };
 await p.evaluate(()=>{chapter().pages=chapter().pages.slice(0,1);render()});
 await selectFile();assert.equal(await p.$eval('[name=take2]',e=>e.value),'skip');await p.select('[name=take1]','skip');await confirm();
 assert.equal(await p.evaluate(()=>chapter().pages.length),1);
 await selectFile();await p.select('[name=take1]','skip');await p.select('[name=take2]','yes');await confirm();
 assert.ok(await p.evaluate(()=>chapter().pages.length===2&&chapter().pages[1].v2.versions[0].type==='image'&&!chapter().pages[1].v2.adopted.image));
 console.log('PASS Blocking handoff, no official overwrite, preserved board, two-page return and duplicate rejection');
 await go('settings');
 const folder=path.join(native,'exchange/draft17'),input=path.join(folder,fs.readdirSync(folder).find(x=>x.endsWith('.json')));
 const [chooser17]=await Promise.all([p.waitForFileChooser(),p.click('[data-v2=openEditable]')]);await chooser17.accept([input]);
 await p.waitForSelector('#draftCounts',{timeout:5000});await confirm();await p.waitForSelector('#paper');
 const check17=()=>p.evaluate(()=>{
  const b=page().board,pn=b.panels[0],f=pn.figures[0],v=pn.v2;
  return [project().characters.length,b.panels.length,b.customRects[0][0]>b.customRects[1][0],pn.figures.length,f.pose,f.flipped,f.v2.outfit,f.v2.lookAt===pn.figures[1].characterId,v.camera,v.backdrop,v.bubbles[0].text,v.bubbles[0].speaker===f.characterId,v.effects[0].text,b.panels[1].v2.parts[0].kind,b.panels[2].figures[0].pose]
 });
 const expected=[2,3,true,2,'指さす',true,'青い上着',true,'high','focus','見て！',true,'キラ','目元','走る'];
 assert.deepEqual(await check17(),expected);await p.reload();await p.waitForSelector('#paper');assert.deepEqual(await check17(),expected);
 await p.evaluate(()=>{figureId=panel().figures[0].id;render()});
 await fill('[data-boardfield="figure.outfit"]','緑の上着');await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#paper');
 expected[6]='緑の上着';assert.deepEqual(await check17(),expected);
 const edited=await p.evaluate(()=>editableFile());
 fs.writeFileSync(path.join(out,'studio-editable.json'),JSON.stringify(edited));
 assert.ok(await p.evaluate(()=>{const r=editableFile(),z=readEditable(r);if(z.p.chapters[0].pages[0].board.panels[0].figures[0].v2.outfit!=='緑の上着')return false;r.project.pageOrder.push(r.project.pageOrder[0]);try{readEditable(r);return false}catch{return true}}));
 console.log('PASS editable draft: native import, right-to-left panels, pose, dialogue, speaker, SFX, parts, gaze, outfit, camera, export, reload and malformed file rejection');
const session28=await p.createCDPSession();
const show28=async()=>{await p.$eval('#paper',el=>window.scrollBy(0,el.getBoundingClientRect().top-180));await new Promise(r=>setTimeout(r,330))};
await show28();
const [x28,y28]=await p.evaluate(()=>{const r=X('paper').getBoundingClientRect();return [r.x+r.width*.52,r.y+r.height*.33]});
const state28=await p.evaluate(()=>JSON.stringify(page().board));
const scale28=async()=>p.evaluate(()=>paperView.z);
await session28.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:x28,y:y28,deltaX:0,deltaY:-80,modifiers:2});
await p.waitForFunction(()=>paperView.z>1.5,{timeout:3000});
await click('[data-v2=zoomAll]');assert.equal(await scale28(),1);
await click('[data-v2=zoomPanel]');assert.ok(await scale28()>1);
await click('[data-v2=zoomAll]');
await p.setViewport({width:390,height:844,hasTouch:true,isMobile:true});await p.waitForSelector('#paper');await show28();
const touch28=(type,coords)=>session28.send('Input.dispatchTouchEvent',{type,touchPoints:coords.map(([x,y],idx)=>({x,y,id:idx+1}))});
const [cx28,cy28]=await p.evaluate(()=>{const r=X('paper').getBoundingClientRect();return [r.x+r.width*.5,r.y+r.height*.30]});
await touch28('touchStart',[[cx28-25,cy28],[cx28+25,cy28]]);
await touch28('touchMove',[[cx28-68,cy28],[cx28+68,cy28]]);
await touch28('touchEnd',[]);await p.waitForFunction(()=>paperView.z>1.8,{timeout:3500});
assert.equal(await p.evaluate(()=>JSON.stringify(page().board)),state28);
assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
await p.$eval('[data-v2=zoomAll]',e=>e.scrollIntoView({block:'center'}));await delay(300);
await p.tap('[data-v2=zoomAll]');await delay(180);assert.equal(await scale28(),1);
await show28();
const [hx28,hy28,old28]=await p.evaluate(()=>{
 const f=panel().figures[0],z=clone(f);z.id=id();panel().figures.push(z);drawPaper(X('paper'),true);
 const r=rectFor(0),box=X('paper').getBoundingClientRect();
 return [box.x+(r.x+f.x*r.w)*box.width/PW,box.y+(r.y+f.y*r.h)*box.height/PH,f.id]
});
await touch28('touchStart',[[hx28,hy28]]);
await new Promise(r=>setTimeout(r,650));await touch28('touchEnd',[]);
await p.waitForSelector('dialog[open] [data-v2=layerPick]',{timeout:3000});
await p.evaluate(()=>[...document.querySelectorAll('[data-v2=layerPick]')].at(-1).click());
await p.waitForFunction(k=>figureId===k,{timeout:3000},old28);
assert.equal(await p.evaluate(()=>undoBoard.length),0);
console.log('PASS zoom Ctrl-wheel, panel fit, 390px pinch, long-press overlapping back selection, board unchanged');

await p.setViewport({width:1440,height:900,hasTouch:false,isMobile:false});await p.waitForSelector('#paper');await p.reload();await p.waitForSelector('#paper');

const move27=async overlay=>{
 await p.$eval('#paper',el=>window.scrollBy(0,el.getBoundingClientRect().top-180));await new Promise(r=>setTimeout(r,320));
 const [sx,sy,tx,ty]=await p.evaluate(overlay=>{
  const box=X('paper').getBoundingClientRect(),r=rectFor(0),obj=overlay?v2pn().bubbles[0]:panel().figures[0];
  const x=r.x+obj.x*r.w,y=r.y+obj.y*r.h;
  const target=[M+236.738629*(PW-2*M)/1000,M+574.067176*(PH-2*M)/1778];
  const toScreen=(u,v)=>[box.x+box.width*u/PW,box.y+box.height*v/PH];
  return [...toScreen(x,y),...toScreen(...target)]
 },overlay);
 assert.equal(await p.evaluate((x,y)=>document.elementFromPoint(x,y)?.id,sx,sy),'paper');
 await p.mouse.move(sx,sy);await p.mouse.down();await p.mouse.move(tx,ty,{steps:16});await p.mouse.up();await new Promise(r=>setTimeout(r,260))
};
const inspect27=async()=>p.evaluate(()=>{const z=editableFile().project,pg=z.pages[z.pageOrder[0]],f=z.figures[pg.layerOrder[0]],b=page().board,layer=objectLayers(b)[0],r=rectFor(layer.i);
 return {i:layer.i,owner:pg.panelIds.indexOf(f.panelId),locked:!!f.panelFixed,x:f.x,y:f.y,scale:f.scale,visual:layer.x.scale*Math.min(r.w,r.h),count:pg.layerOrder.length}
});
const before27=await inspect27();
await move27(false);
const verify27=async fixed=>{
 const o=await inspect27();
 assert.equal(o.i,1);assert.equal(o.owner,fixed?0:1);assert.equal(o.locked,fixed);assert.equal(o.count,6);
 assert.ok(Math.abs(o.x-236.738629)<6&&Math.abs(o.y-574.067176)<6,JSON.stringify(o));
 assert.ok(Math.abs(o.scale-before27.scale)<1e-6&&Math.abs(o.visual-before27.visual)<1e-6)
};
await verify27(false);

await click('[data-action=undoBoard]');assert.deepEqual(await inspect27(),before27);
await click('[data-v2=redoBoard]');await verify27(false);
await click('[data-action=undoBoard]');
await p.select('[data-owner=figure]','0');await click('[data-v2=setOwner][data-target=figure]');
await move27(false);await verify27(true);await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#paper');await verify27(true);
fs.writeFileSync(path.join(out,'studio-drag27.json'),JSON.stringify(await p.evaluate(()=>editableFile())));
await go('settings');
const [restore27]=await Promise.all([p.waitForFileChooser(),p.click('[data-v2=openEditable]')]);await restore27.accept([input]);await p.waitForSelector('#draftCounts',{timeout:6000});await confirm();await p.waitForSelector('#paper');
await click('[data-v2=boardTool][data-kind=objects]');await click('[data-v2=selectOverlay]');
await move27(true);
assert.deepEqual(await p.evaluate(()=>page().board.panels.map(p=>p.v2.bubbles.length)),[0,1,0]);
await click('[data-action=undoBoard]');assert.deepEqual(await p.evaluate(()=>page().board.panels.map(p=>p.v2.bubbles.length)),[1,0,0]);
console.log('PASS cross-panel mouse drag, automatic and fixed membership, visual scale, native scale, layer, undo redo reload and balloon');
 await click('[data-v2=boardTool][data-kind=objects]');
 await click('[data-v2=lockFigure]');
 assert.ok(await p.evaluate(()=>figure().v2.locked&&document.querySelector('[data-fig=x]').disabled&&document.querySelector('[data-action=deleteFigure]').disabled));
 const figure23=await p.evaluate(()=>JSON.stringify(figure()));
 await p.evaluate(()=>{const el=document.querySelector('[data-fig=x]');el.value='.12';el.dispatchEvent(new Event('input',{bubbles:true}))});
 assert.equal(await p.evaluate(()=>JSON.stringify(figure())),figure23);
 await p.evaluate(()=>document.querySelectorAll('[data-action=selectFigure]')[1].click());
 assert.ok(await p.evaluate(()=>!figure().v2.locked&&!document.querySelector('[data-fig=x]').disabled));
 await click('[data-action=flipFigure]');
 assert.equal(await p.evaluate(()=>JSON.stringify(panel().figures[0])),figure23);
 for(const group of ['bubbles','effects','parts']){
  const key=await p.evaluate(g=>{panelIndex=page().board.panels.findIndex(p=>p.v2[g].length);render();return panel().v2[g][0].id},group);
  await click('[data-v2=selectOverlay][data-xid="'+key+'"]');await click('[data-v2=lockOverlay]');
  assert.ok(await p.evaluate(()=>findOverlay().x.locked&&document.querySelector('[data-boardfield="object.x"]').disabled&&document.querySelector('[data-v2=deleteOverlay]').disabled));
 }
 await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#paper');
 const locks23=await p.evaluate(()=>{const file=editableFile(),b=readEditable(file).p.chapters[0].pages[0].board;
 return [file,b.panels.flatMap(p=>p.figures.map(f=>f.v2.locked)),...['parts','bubbles','effects'].map(k=>b.panels.flatMap(p=>p.v2[k].map(o=>o.locked)))]});
 assert.deepEqual(locks23.slice(1),[[true,false,false],[true],[true],[true]]);
 fs.writeFileSync(path.join(out,'studio-locks.json'),JSON.stringify(locks23[0]));
 await click('[data-v2=lockFigure]');assert.equal(await p.evaluate(()=>figure().v2.locked),false);
 await click('[data-action=undoBoard]');assert.equal(await p.evaluate(()=>figure().v2.locked),true);
 console.log('PASS four independent object locks, unaffected second figure, undo and exchange');
const part29=await p.evaluate(()=>{panelIndex=page().board.panels.findIndex(p=>p.v2.parts.length);boardPanelTab='objects';selectedOverlay=v2pn().parts[0].id;render();const x=findOverlay().x;return {id:x.id,kind:x.kind,locked:x.locked,flip:x.flip,c:project().characters.find(c=>c.id!==x.characterId)}});
if(part29.locked){assert.ok(await p.$eval('[data-boardfield="object.kind"]',e=>e.disabled));await click('[data-v2=lockOverlay]')}
const kind29=part29.kind==='手（指さす）'?'足（正面）':'手（指さす）';
await p.select('[data-boardfield="object.kind"]',kind29);
await p.select('[data-boardfield="object.characterId"]',part29.c.id);
await click('[data-action=undoBoard]');
assert.notEqual(await p.evaluate(()=>v2pn().parts[0].characterId),part29.c.id);
await click('[data-v2=redoBoard]');
await p.evaluate(()=>{selectedOverlay=v2pn().parts[0].id;render()});
await click('[data-v2=flipOverlay]');
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#paper');
const round29=await p.evaluate(()=>{const pg=readEditable(editableFile()).p.chapters[0].pages[0],x=pg.board.panels.flatMap(p=>p.v2.parts)[0],saved=page().board.panels.flatMap(p=>p.v2.parts)[0];return [x.kind,x.flip,saved.characterId,supplement().includes(saved.kind+'／'+project().characters.find(c=>c.id===saved.characterId)?.name),!!Object.values(editableFile().project.parts)[0].characterId]});
assert.deepEqual(round29,[kind29,!part29.flip,part29.c.id,true,true]);
console.log('PASS part type, attribution, undo, flip, supplement, reload and exchange');
assert.equal(await p.evaluate(()=>new Set(PARTS.slice(0,14).map(kind=>{const cv=document.createElement('canvas');cv.width=cv.height=400;drawPart(cv.getContext('2d'),makePart(kind,''),{x:0,y:0,w:400,h:400},false);return cv.toDataURL()})).size),14);
const source30=await p.evaluate(()=>[state.active,JSON.stringify(project())]);
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startParts]');
await click('[data-v2=startParts]');await p.waitForSelector('#practiceHint');
const progress30=async n=>assert.equal(await p.evaluate(()=>project().v2.lesson.step),n);
await progress30(0);await click('[data-v2=addPart]');await p.waitForSelector('dialog [name=kind]');
await p.select('dialog [name=kind]','手（握る）');await click('dialog button[value=ok]');await p.waitForFunction(()=>v2pn().parts.length===1,{timeout:3000});await progress30(1);
await click('[data-v2=pauseParts]');await p.select('[data-boardfield="object.kind"]','手（開く）');await progress30(1);
await click('[data-v2=resumeParts]');await p.select('[data-boardfield="object.kind"]','手（指さす）');await progress30(2);
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#practiceHint');await progress30(2);
await click('[data-v2=leaveParts]');assert.deepEqual(await p.evaluate(()=>[state.active,JSON.stringify(project())]),source30);
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=resumeParts]');await click('[data-v2=resumeParts]');
const adjust30=async n=>p.$eval('[data-boardfield="object.scale"]',(el,n)=>{el.value=n;for(const evt of ['input','change'])el.dispatchEvent(new Event(evt,{bubbles:true}))},n);
await adjust30(.5);await progress30(2);await p.$eval('#paper',e=>e.scrollIntoView({block:'center'}));await new Promise(r=>setTimeout(r,420));
const [hx31,hy31,dx31,dy31]=await p.evaluate(()=>{const r=rectFor(panelIndex),q=findOverlay().x,b=X('paper').getBoundingClientRect(),s=Math.min(r.w,r.h)*q.scale*.152;return [b.x+(r.x+q.x*r.w+s)*b.width/PW,b.y+(r.y+q.y*r.h+s)*b.height/PH,s*b.width/PW,s*b.height/PH]});
const drag31=async()=>{
 await p.mouse.move(hx31,hy31);await p.mouse.down();await p.mouse.move(hx31+dx31,hy31+dy31,{steps:9});await p.mouse.up()
};
await drag31();await progress30(3);
const [s31,x31,y31]=await p.evaluate(()=>{const q=findOverlay().x;return [q.scale,q.x,q.y]});
assert.ok(Math.abs(s31-1)<.09&&x31===.5&&y31===.5,JSON.stringify([s31,x31,y31]));
console.log('PASS part corner drag and fixed center');

await click('[data-v2=flipOverlay]');await progress30(4);
await p.select('[data-boardfield="object.characterId"]',await p.evaluate(()=>project().characters[1].id));await progress30(5);
assert.match(await p.$eval('#practiceHint',el=>el.innerText),/すべて完了/);
await click('[data-v2=startParts]');for(let i=0;i<5;i++)await click('[data-v2=skipPartTask]');
assert.match(await p.$eval('#practiceHint',el=>el.innerText),/スキップ 5/);await click('[data-v2=leaveParts]');
console.log('PASS part practice, 5 actual actions, pause, resume, reload, skip and isolation');
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startBubbles]');
await click('[data-v2=startBubbles]');await click('[data-v2=addBubble]');await click('dialog button[value=ok]');
const stage32=async n=>assert.equal(await p.evaluate(()=>project().v2.lesson.step),n);
await p.waitForFunction(()=>v2pn().bubbles.length===1,{timeout:3000});await stage32(1);
const move32=async tip=>{
 await p.$eval('#paper',e=>e.scrollIntoView({block:'center'}));await new Promise(r=>setTimeout(r,410));
 const [x,y,u,v]=await p.evaluate(tip=>{const q=findOverlay().x,r=rectFor(panelIndex),c=X('paper').getBoundingClientRect(),[tx,ty]=tailXY(q),px=x=>c.x+(r.x+r.w*x)*c.width/PW,py=y=>c.y+(r.y+r.h*y)*c.height/PH;
 return [px(q.x+(tip?tx*q.w:0)),py(q.y+(tip?ty*q.h:0)),px(tip?.79:.51),py(tip?.49:.29)]},tip);
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:10});await p.mouse.up();
};
await move32(false);await stage32(2);await move32(true);await stage32(3);
const check32=async()=>p.evaluate(()=>{const o=v2pn().bubbles[0],f=editableFile(),b=readEditable(f).p.chapters[0].pages[0].board.panels[0].v2.bubbles[0];return [o.x,o.y,o.tx,o.ty,b.tx,b.ty,b.tailStyle,b.text]});
const a32=await check32();assert.ok(Math.abs(a32[0]-.51)<.02&&Math.abs(a32[1]-.29)<.02&&a32[2]>.6,JSON.stringify(a32));
await p.select('[data-boardfield="object.shape"]','burst');await stage32(4);
await p.select('[data-boardfield="object.speaker"]',await p.evaluate(()=>project().characters[0].id));await stage32(5);
await click('[data-v2=flipOverlay]');await stage32(6);
await p.select('[data-boardfield="object.tailStyle"]','bubbles');
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#practiceHint');await stage32(6);
const b32=await check32();assert.ok(Math.abs(b32[2]+a32[2])<.001&&Math.abs(b32[4]-b32[2])<.001&&Math.abs(b32[5]-b32[3])<.001&&b32[6]==='bubbles'&&b32[7]==='',JSON.stringify(b32));
await click('[data-v2=leaveParts]');
console.log('PASS six balloon actions, empty text, independent tip, mirroring, style, reload and native exchange');
const dir33=path.join(native,'exchange');
const samples33=['measure33','frame-knee','frame-face','frame-upper','frame-bust','frame-lower','frame-full','frame-long'].map(folder=>{const base=dir33+'/'+folder;return JSON.parse(fs.readFileSync(base+'/'+fs.readdirSync(base).find(n=>n.endsWith('.json'))))});
const audit33=await p.evaluate(samples=>{
 const before=state.active,results=[];
 for(const data of samples){
  const a=Object.values(data.project.figures)[0],q=readEditable(data).p;
  state.projects.push(q);state.active=q.id;hydrate();syncSelection();
  const b=Object.values(editableFile().project.figures)[0],f=panel().figures[0],cv=document.createElement('canvas');cv.width=PW;cv.height=PH;
  const ctx=cv.getContext('2d'),r=rectFor(0),g=cropGeometry(f,r);
  paintBoardFigure(ctx,f,r,false,panel());const pixels=ctx.getImageData(0,0,PW,PH).data;
  let painted=0,bad=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]){painted++;const y=Math.floor(i/4/PW);if(g&&(y<g.y+g.min-1||y>g.y+g.max+1))bad++}
  results.push([a.framing===b.framing,JSON.stringify(a.crop)===JSON.stringify(b.crop),Math.hypot(a.x-b.x,a.y-b.y,a.scale-b.scale),painted,bad]);
  state.projects.pop();state.active=before;syncSelection()
 }
 return results
},samples33);
assert.ok(audit33.every(x=>x[0]&&x[1]&&x[2]<.001&&x[3]>0&&!x[4]),JSON.stringify(audit33));
console.log('PASS 8 native crop fixtures, coordinates, scale and clipped pixels');
await p.evaluate(()=>{panelIndex=0;figureId=panel().figures[0].id;selectedOverlay='';boardPanelTab='objects';render()});
if(await p.evaluate(()=>figure().v2.locked))await click('[data-v2=lockFigure]');
for(const k of ['long','full','knee','face','bust'])await click('[data-v2=fitFigure][data-kind='+k+']');
assert.deepEqual(await p.evaluate(()=>figure().v2.crop),{top:null,bottom:.52});
await click('[data-v2=figureRange][data-kind=lower]');assert.equal(await p.evaluate(()=>figure().v2.framing),'lower');
await click('[data-action=undoBoard]');assert.equal(await p.evaluate(()=>figure().v2.framing),'custom');
await p.$eval('[data-boardfield="figure.cropTop"]',el=>{el.value='1.31';for(const t of ['input','change'])el.dispatchEvent(new Event(t,{bubbles:true}))});
const prior33=await p.evaluate(()=>[figure().x,figure().y,figure().scale,figure().v2.crop]);
assert.equal(prior33[3].top,1.31);
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#paper');
assert.deepEqual(await p.evaluate(()=>[figure().x,figure().y,figure().scale,figure().v2.crop]),prior33);
console.log('PASS figure fit, crop, undo, manual crop and reload');
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startFigures]');
await click('[data-v2=startFigures]');await click('[data-action=addFigure]');
await p.select('dialog [name=char]',await p.evaluate(()=>project().characters[0].id));await click('dialog button[value=ok]');
const stage34=async n=>assert.equal(await p.evaluate(()=>project().v2.lesson.step),n);
await p.waitForFunction(()=>panel().figures.length===1,{timeout:3000});await stage34(1);
const move34=async kind=>{
 await p.$eval('#paper',e=>e.scrollIntoView({block:'center'}));await new Promise(r=>setTimeout(r,425));
 const [x,y,u,v]=await p.evaluate(k=>{
  const r=rectFor(panelIndex),f=figure(),c=X('paper').getBoundingClientRect(),[a,b]=k==='scale'?figureHandles(f,r).corners[2]:phys(f,r,k==='move'?[0,-.43]:f.joints.lh);
  const px=t=>c.x+t*c.width/PW,py=t=>c.y+t*c.height/PH;
  return [px(a),py(b),px(a+(k==='move'?-48:k==='scale'?16:60)),py(b+(k==='move'?30:k==='scale'?32:-65))]
 },kind);
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:10});await p.mouse.up();
};
await move34('move');await stage34(2);await move34('scale');await stage34(3);
await p.select('[data-fig=pose]','指さす');await stage34(4);await move34('joint');await stage34(5);
await click('[data-action=flipFigure]');await stage34(6);
await click('[data-v2=fitFigure][data-kind=bust]');await stage34(7);
await p.select('[data-fig=characterId]',await p.evaluate(()=>project().characters[1].id));await stage34(8);
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#practiceHint');await stage34(8);
await click('[data-v2=leaveParts]');console.log('PASS all eight figure actions and reload');
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startCommon]');await click('[data-v2=startCommon]');
const step35=async n=>await p.waitForFunction(n=>project().v2.lesson.step===n,{timeout:3000},n);
const wait35=ms=>new Promise(r=>setTimeout(r,ms));
const point35=async(i,x,y)=>{
 await p.$eval('#paper',(e,k)=>window.scrollBy(0,e.getBoundingClientRect().y+e.getBoundingClientRect().height*k-innerHeight/2),i===0?.25:.7);
 await wait35(320);
 return p.evaluate((i,x,y)=>{const r=rectFor(i),c=X('paper').getBoundingClientRect();return [c.x+(r.x+r.w*x)*c.width/PW,c.y+(r.y+r.h*y)*c.height/PH]},i,x,y)
};
const base35=await p.evaluate(()=>[panel().figures[0].id,page().board.panels[1].v2.bubbles[0].id]);
await click('[data-v2=zoomIn]');await step35(1);await click('[data-v2=zoomAll]');
await p.mouse.click(...await point35(0,.595,.46));await wait35(240);await step35(2);
await p.mouse.move(...await point35(0,.5,.46));await p.mouse.down();await wait35(700);await p.mouse.up();
await p.waitForSelector('dialog[open] [data-v2=layerPick][data-index="1"]',{timeout:3000});await click('[data-v2=layerPick][data-index="1"]');await step35(3);
assert.equal(await p.evaluate(()=>figureId),base35[0]);
await click('[data-v2=objectLayer][data-target=figure][data-kind=front]');await step35(4);
assert.equal(await p.evaluate(()=>page().board.layerOrder.at(-1)),base35[0]);
await p.mouse.click(...await point35(1,.57,.4));await wait35(240);
await click('[data-v2=deleteOverlay]');await step35(5);
await click('[data-action=undoBoard]');await step35(6);
assert.equal(await p.evaluate(()=>page().board.panels[1].v2.bubbles[0].id),base35[1]);
await click('[data-v2=leaveParts]');console.log('PASS common practice, six steps, rear selection, front order, delete and exact undo');
const dir36=path.join(native,'exchange');
const remap36=await p.evaluate(()=>{
 const pg=page(),old=pg.board,b=pg.board=makeBoard('two');hydrate();
 try{
  const pn=b.panels[1],f=makeFigure(),bubble=makeBubble('テスト','');f.v2=extraFigure(f);
  pn.figures.push(f);pn.v2.bubbles.push(bubble);pn.v2.parts.push(makePart(PARTS[0],''));
  const dump=()=>{const z=editableFile().project;return ['figures','bubbles','parts'].flatMap(g=>{const o=Object.values(z[g])[0];return [o.x,o.y,o.scale||o.w,o.h||0]})};
  const before=dump();pg.board=reframePage(pg,0);
  const after=dump();pg.board=reframePage(pg,1);
  return [Math.max(...before.map((v,i)=>Math.abs(v-after[i]))),pg.board.panels[1].figures[0].id===f.id,pg.board.panels[1].v2.bubbles[0].id===bubble.id]
 }finally{pg.board=old}
});assert.ok(remap36[0]<.001&&remap36[1]&&remap36[2],JSON.stringify(remap36));
console.log('PASS same positions, sizes, identity and reassignment on template reduction and expansion');
const cases36=['layout36','talltall36','square36'].map(folder=>{const base=dir36+'/'+folder;return JSON.parse(fs.readFileSync(base+'/'+fs.readdirSync(base).find(n=>n.endsWith('.json')))).project});
const count36=await p.evaluate(inputs=>{
 const prev=state.active;let count=0;
 try{
 for(const input of inputs){
  const dest=makeProject('コマ割りの検証');
  dest.chapters[0].pages=input.pageOrder.slice(1).map((key,i)=>{
   const pg=makePage();pg.board.paper=paperSpec(input.pages[key]);applyComposition(pg.board,i,false);return pg
  });state.projects.push(dest);state.active=dest.id;hydrate();syncSelection();
  const data=editableFile().project;
  for(const [i,key] of data.pageOrder.entries()){
   const orig=input.pages[input.pageOrder[i+1]],copy=data.pages[key];
   if(orig.panelIds.length!==copy.panelIds.length)throw Error('count '+i);
   for(const [j,k] of copy.panelIds.entries()){
    const a=input.panels[orig.panelIds[j]],b=data.panels[k];
    if(a.points.length!==b.points.length||a.points.some(({x,y},m)=>Math.hypot(x-b.points[m].x,y-b.points[m].y)>.001)||a.frame!==b.frame||a.bg!==b.bg||a.allowOverflow!==b.allowOverflow)throw Error('layout '+i+' '+j+' '+JSON.stringify([a,b]));
    count++
   }
  }
  state.projects.pop()
 }
 }finally{state.active=prev;syncSelection()}
 return count
},cases36);assert.equal(count36,417);
console.log('PASS all 108 original template pages, 417 panel polygons and frame/background/overflow');
const priorPage36=await p.evaluate(()=>page().id);
await click('[data-v2=boardTool][data-kind=page]');await click('[data-v2=addBoardPage]');
await p.select('dialog [name=ratio]','1:1');await p.select('dialog [name=composition]','22');
await click('[data-template="24"]');await click('dialog button[value=ok]');
await p.waitForFunction(prev=>page().id!==prev&&page().board.templateCanvas&&page().board.panels.length===3,{timeout:5000},priorPage36);
const verify36=async()=>p.evaluate(()=>[page().board.templateCanvas,page().board.paper.aspectId,panelCorners(page().board.panels[1],rectFor(1))]);
const saved36=await verify36();assert.equal(saved36[1],'1:1');assert.notEqual(saved36[2][1][0],saved36[2][2][0]);
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#paper');
await p.select('#boardPage',await p.evaluate(()=>chapter().id+'|'+chapter().pages.at(-1).id));assert.deepEqual(await verify36(),saved36);
await click('[data-v2=chooseComposition]');await click('[data-template="7"]');await click('dialog button[value=ok]');
await p.waitForFunction(()=>page().board.panels.length===4,{timeout:4000});
await click('[data-action=undoBoard]');assert.deepEqual(await verify36(),saved36);
console.log('PASS gallery creation, polygon reload, change and undo');
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPages]');await click('[data-v2=startPages]');
const step37=async n=>await p.waitForFunction(n=>project().v2.lesson?.step===n,{timeout:3500},n);
await click('[data-v2=addBoardPage]');await p.select('dialog [name=composition]','1');await click('dialog button[value=ok]');await step37(1);
await p.select('#paperChoice','1:1');await click('[data-v2=setPaper]');await step37(2);
await click('[data-v2=prevPage]');await step37(3);
await click('[data-v2=duplicateBoardPage]');await step37(4);
await click('[data-v2=movePageDown]');await step37(5);
const pages37=async()=>p.evaluate(()=>chapter().pages.map(pg=>pg.id)),expected37=await pages37();assert.equal(new Set(expected37).size,3);
await click('[data-v2=dropBoardPage]');await click('dialog button[value=cancel]');await step37(5);assert.deepEqual(await pages37(),expected37);
await click('[data-v2=dropBoardPage]');await click('dialog button[value=ok]');await step37(6);assert.equal((await pages37()).length,2);
await click('[data-v2=undoDropPage]');assert.deepEqual(await pages37(),expected37);
await click('[data-v2=chapterGuide]');await p.waitForSelector('#guideCount');await step37(7);await click('dialog button[value=cancel]');
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#practiceHint');await step37(7);assert.deepEqual(await pages37(),expected37);
await click('[data-v2=leaveParts]');console.log('PASS seven page tasks, cancel, deletion, immediate restoration to original index and reload');
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');
const step38=async n=>await p.waitForFunction(n=>project().v2.lesson?.step===n,{timeout:3500},n);
await click('[data-v2=chooseComposition]');await click('[data-template="1"]');await click('dialog button[value=ok]');await step38(1);
await p.$eval('#paper',e=>window.scrollBy(0,e.getBoundingClientRect().y-208));await new Promise(r=>setTimeout(r,390));
const [x38,y38]=await p.evaluate(()=>{const box=X('paper').getBoundingClientRect(),r=rectFor(0);return [box.x+r.x*box.width/PW,box.y+r.y*box.height/PH]});
await p.mouse.move(x38,y38);await p.mouse.down();await p.mouse.move(x38+34,y38+38,{steps:9});await p.mouse.up();await step38(2);
await click('[data-v2=addFreePanel]');await step38(3);await click('[data-v2=deletePanel]');await click('dialog button[value=ok]');await step38(4);
await click('[data-action=selectPanel][data-index="0"]');await click('[data-v2=zoomPanel]');await step38(5);
await p.select('[data-boardfield="panel.camera"]','high');await step38(6);await click('[data-v2=bleedSide][data-kind=top]');await step38(7);
await p.type('[data-panel=scene]','Aが窓を開ける');await step38(8);
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#practiceHint');await step38(8);
const check38=await p.evaluate(()=>{const q=Object.values(editableFile().project.panels)[0];return [q.points[0].y,q.points[1].y,q.camera,q.textName,supplement().includes('テキストネーム：Aが窓を開ける'),supplement().includes('カメラ：俯瞰')]});
assert.deepEqual(check38,[0,0,'high','Aが窓を開ける',true,true]);
await click('[data-v2=leaveParts]');console.log('PASS 8 panel tasks, actual shape drag, bleed coordinates, camera, notes and supplement after reload');
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startIntro]');
const step39=async n=>p.waitForFunction(n=>project().v2.lesson?.course==='intro'&&project().v2.lesson.step===n,{timeout:4000},n);
const ok39=()=>click('dialog button[value=ok]'),next39=()=>click('[data-v2=introNext]');
await click('[data-v2=startIntro]');await click('#introExample');await ok39();await step39(0);
assert.deepEqual(await p.evaluate(()=>[project().name,page().board.panels.length]),['練習・雨あがり',4]);
await next39();await step39(1);await click('[data-v2=introBack]');await step39(0);await next39();
await click('[data-v2=chooseComposition]');await click('[data-template="1"]');await ok39();await ok39();await step39(2);await next39();
const put39=async()=>{await click('[data-action=addFigure]');await p.select('dialog [name=char]',await p.evaluate(()=>project().characters[0].id));await ok39()};
await put39();await step39(4);
await click('[data-v2=fitFigure][data-kind=face]');await step39(5);
await click('[data-action=selectPanel][data-index="1"]');await put39();await step39(6);
const sid39=await p.evaluate(()=>state.active);await click('[data-v2=leaveParts]');await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#paper');await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=resumeParts]');
await click('[data-v2=resumeParts][data-xid="'+sid39+'"]');await step39(6);
assert.equal(await p.evaluate(()=>panelIndex),1);
await p.select('select[data-fig=pose]','挙手');await step39(7);
{
await p.$eval('#paper',e=>e.scrollIntoView({block:'center'}));await new Promise(r=>setTimeout(r,390));
const [x,y]=await p.evaluate(()=>{const r=rectFor(panelIndex),f=figure(),c=X('paper').getBoundingClientRect(),[a,b]=phys(f,r,[0,-.43]);return [c.x+a*c.width/PW,c.y+b*c.height/PH]});
assert.equal(await p.evaluate((x,y)=>document.elementFromPoint(x,y)?.id,x,y),'paper');
if(p.viewport().hasTouch){
 const session=await p.createCDPSession(),touch=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
 await touch('touchStart',x,y);for(let i=1;i<=8;i++)await touch('touchMove',x+i*4,y+i);await touch('touchEnd')
}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+36,y+12,{steps:10});await p.mouse.up()}
}
await step39(8);
await click('[data-action=undoBoard]');await step39(9);await next39();await step39(10);
await click('[data-v2=addBubble]');await click('#introLine');await ok39();await step39(11);
await next39();await step39(12);
await click('[data-v2=guideExport]');await p.waitForSelector('#saveGuides');
await p.evaluate(()=>{
 window.test39={files:[],text:''};
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>test39.text=t}});
 document.addEventListener('click',window.keep39=e=>{if(e.target.matches('a[download]')){e.preventDefault();test39.files.push(e.target.download)}},true)
});
await click('#saveGuides');await p.waitForFunction(()=>project().v2.lesson.step===13&&!X('saveGuides').disabled,{timeout:15000});
await click('#copyGuide');await step39(14);
assert.deepEqual(await p.evaluate(()=>{document.removeEventListener('click',keep39,true);delete navigator.clipboard;return [test39.files.length,test39.files.every(n=>test39.text.includes(n)),test39.text.includes('雨、やんだよ！'),!X('dialog').open]}),[3,true,true,true]);
const sim39=async key=>click('[data-v2=rehearse][data-kind='+key+']');
await sim39('switch');await step39(15);await sim39('attach');await step39(16);await sim39('choose');await step39(16);
for(let i=0;i<3;i++)await click('[data-rehearse="'+i+'"]');
await sim39('choose');await step39(17);await sim39('paste');await step39(18);
assert.match(await p.$eval('#practiceHint textarea',e=>e.value),/雨、やんだよ！/);
await sim39('send');await step39(19);
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#practiceHint');await step39(19);
await click('[data-v2=leaveParts]');console.log('PASS intro, 4 to 2 panels, focus, pose, resume, drag undo, speech, 3 filenames, clipboard payload, practice handoff and reload');
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');
const layout40=async i=>{
 const old=await p.$('[data-v2=chooseComposition]');
 await click('[data-v2=chooseComposition]');if(i>=22)await p.select('dialog [name=composition]',String(i));await click('[data-template="'+i+'"]');await click('dialog button[value=ok]');
 await p.waitForFunction((prev,i)=>!prev.isConnected&&!X('dialog').open&&page().board.panels.length===frameMetrics[i].length,{timeout:5000},old,i);await old.dispose();
 await click('[data-v2=boardTool][data-kind=page]');await p.waitForSelector('#gutter')
};
const gutter40=async n=>p.$eval('#gutter',(e,n)=>{e.value=n;for(const t of ['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))},n);
const pts40=()=>p.evaluate(()=>Object.values(editableFile().project.panels).map(q=>q.points.map(({x,y})=>[+x.toFixed(2),+y.toFixed(2)])));
const box40=(x,y,u,v)=>[[x,y],[u,y],[u,v],[x,v]];
await layout40(1);
for(const n of [40,100,0,40]){
 await gutter40(n);assert.deepEqual(await pts40(),[box40(60,70,940,889-n/2),box40(60,889+n/2,940,1708)])
}
await click('[data-action=undoBoard]');assert.equal((await pts40())[0][2][1],889);
await layout40(4);await gutter40(40);
assert.deepEqual(await pts40(),[box40(60,70,940,942.09),box40(60,982.09,480,1708),box40(520,982.09,940,1708)]);
await layout40(7);await gutter40(40);
assert.deepEqual(await pts40(),[box40(60,70,480,869),box40(520,70,940,869),box40(60,909,480,1708),box40(520,909,940,1708)]);
await layout40(22);await gutter40(40);
assert.deepEqual((await pts40())[2],[[60.96,1082.42],[533.76,989.23],[427.2,1706.54],[60,1708]]);
await layout40(25);await gutter40(40);
assert.deepEqual((await pts40())[2],[[59.47,333.86],[939.47,464.9],[939.29,1114.61],[59.29,1245.65]]);
await click('[data-action=addFigure]');await click('dialog button[value=ok]');
const actor40=()=>p.evaluate(()=>{const {x,y,scale}=Object.values(editableFile().project.figures)[0];return [x,y,+scale.toFixed(8)]});
await p.waitForFunction(()=>!X('dialog').open&&panel().figures.length===1,{timeout:5000});
const original40=await actor40();await click('[data-v2=boardTool][data-kind=page]');await gutter40(48);
assert.deepEqual(await actor40(),original40);
const after40=await pts40();await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#paper');
assert.deepEqual(await pts40(),after40);assert.deepEqual(await actor40(),original40);
await click('[data-v2=boardTool][data-kind=page]');assert.equal(await p.$eval('#gutter',e=>e.value),'48');
await click('[data-v2=leaveParts]');console.log('PASS gutter 0/40/100, undo, shared edges, tilted layouts, preserved actor scale and position, reload');
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=masterStart]');
const start41=await p.evaluate(()=>JSON.stringify(project()));
const stage41=async key=>p.waitForFunction(k=>X('masterStage')?.dataset.key===k,{timeout:4500},key);
const advance41=async key=>{await stage41(key);await click('[data-v2=masterAdvance][data-kind="'+key+'"]')};
const clip41=()=>p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async s=>window.copy41=s}})&&true);
const ask41=async type=>{if(type==='image'){
  await advance41('photo');await stage41('register');await click('[data-v2=masterBack]');await stage41('photo');
  const io41=require('node:fs'),testFile41=require('node:path').join(require('node:os').tmpdir(),'manga-lesson-'+require('node:crypto').randomUUID()+'.png');
  io41.writeFileSync(testFile41,Buffer.from(await p.evaluate(()=>practiceArt().split(',')[1]),'base64'),{flag:'wx'});
  const [chooser41]=await Promise.all([p.waitForFileChooser(),click('[data-v2=masterPhoto]')]);
  await chooser41.accept([testFile41]);await stage41('register');io41.unlinkSync(testFile41);assert.ok(await p.evaluate(()=>project().v2.training.photo.startsWith('data:image/')));
  await click('[data-v2=masterBack]');await advance41('photo');await p.select('#masterSource','M.BLOCKING');await p.type('#masterMemo','試作');await advance41('register');assert.deepEqual(await p.evaluate(()=>[page().v2.versions[0].source,page().v2.versions[0].memo]),['M.BLOCKING','試作']);await advance41('adopt');await advance41('next');return
 }

 await stage41('ask');await clip41();await p.select('#masterModel','ChatGPT');
 if(type==='text')assert.match(await p.$eval('#masterRequest',e=>e.value),/郵便局/);
 await advance41('ask');await stage41(type==='final'?'attach':'paste');assert.ok(await p.evaluate(()=>copy41===project().v2.training.request&&copy41.length>12));
 if(type==='final')await advance41('attach');for(const k of ['paste','send','reply','register'])await advance41(k);
 if(type!=='draft'){
  await stage41('adopt');assert.ok(await p.evaluate(t=>!page().v2.adopted[t],type));
  if(type==='text'){
   const opts=await p.$$eval('#masterChoice option',a=>a.map(x=>x.value));assert.equal(opts.length,2);await p.select('#masterChoice',opts[1]);
  }
  await advance41('adopt');if(type==='text')assert.match(await p.evaluate(()=>page().dialogue),/差出人/)
 }
 if(type!=='final')await advance41('next')
};
for(const course of ['first','exchange']){
 await click('[data-v2=masterStart][data-kind='+course+']');await p.waitForSelector('#masterExample');
 if(course==='first'){await click('#masterExample');await p.select('dialog [name=count]','4')}
 await click('dialog button[value=ok]');await p.waitForFunction(c=>project().v2.training?.course===c&&!X('dialog').open,{timeout:5000},course);
 if(course==='first'){
  await advance41('next');assert.equal(await p.evaluate(()=>chapter().pages.length),4);
  await click('[data-v2=masterBack]');await advance41('next');
  await ask41('plot');await ask41('text');await ask41('image')
 }else{
  await ask41('draft');await advance41('saveDraft');await advance41('openDraft');await advance41('next');await advance41('board');
  await p.waitForSelector('#paper');assert.equal(await p.evaluate(()=>page().board.panels.length),2);
  await click('[data-action=flipFigure]');await click('[data-v2=masterOpen]');
  await advance41('saveReturn');await stage41('next');
  const training41=await p.evaluate(()=>state.active);await click('[data-v2=masterLeave]');
  await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('[data-v2=masterStart]');
  await click('[data-v2=masterOpen][data-xid="'+training41+'"]');await advance41('next');await advance41('receive');await stage41('adopt');
  assert.ok(await p.evaluate(()=>!page().v2.adopted.image&&page().v2.versions[0].image.startsWith('data:image/')));
  await advance41('adopt');await advance41('next')
 }
 await ask41('final');await stage41('finish');await p.evaluate(()=>flush());await p.reload();await stage41('finish');
 assert.deepEqual(await p.evaluate(()=>Object.keys(page().v2.adopted).sort()),['final','image','plot','text']);
 assert.ok(await p.$eval('#masterStage img',async im=>{await im.decode();return im.naturalWidth===720&&im.naturalHeight===1024}));
 await click('[data-v2=masterLeave]');assert.equal(await p.evaluate(()=>JSON.stringify(project())),start41)
}
console.log('PASS both story courses, variant choice, original work unchanged, real draft and return, no silent adoption, reload and final sample');
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const v=page().v2,z=createRecord('初稿','朝\n駅\n夕',{type:'text'});
 v.versions.unshift(z,createRecord('案','朝\n雨\n駅\n夕\n\n夜',{type:'text'}));
 recordAdoption(page(),chapter(),'text',z.id,'試験');page().dialogue=z.text;save();location.hash='versions'
});
const type42='[data-v2=verType][data-kind=text]',ok42='dialog button[value=ok]';
await p.waitForSelector(type42);await click(type42);await click('[data-v2=compareLines]');
await click('#mergeAll');assert.equal(await p.$$eval('#mergeLines :checked',a=>a.length),2);
await p.select('#mergeBase','1');assert.equal(await p.$eval('#mergeOther',e=>e.value),'0');await p.select('#mergeBase','0');
await click('#mergeAll');await click('#mergeClear');await click('[data-merge-line="1"]');await click(ok42);await p.waitForSelector('#mergeBody');
assert.equal(await p.$eval('#mergeBody',e=>e.value),'朝\n雨\n駅\n夕');
await click('dialog button[value=cancel]');assert.equal(await p.evaluate(()=>page().dialogue),'朝\n駅\n夕');
await click('[data-v2=compareLines]');await click('[data-merge-line="1"]');await click(ok42);
await p.$eval('#mergeBody',e=>{e.focus();e.setSelectionRange(6,7)});
await click('[data-insert="1"]');assert.equal(await p.$eval('#mergeBody',e=>e.value),'朝\n雨\n駅\n夜');
await p.type('#mergeBody','空');assert.ok(await p.$eval('dialog',d=>d.scrollWidth<=d.clientWidth+1));
await click(ok42);await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(type42);await click(type42);
assert.deepEqual(await p.evaluate(()=>{const v=page().v2,[n,a,b]=v.versions;return [page().dialogue,n.text,v.adopted.text===n.id,a.text,b.status,v.adoptions[0].from===a.id]}),['朝\n雨\n駅\n夜空','朝\n雨\n駅\n夜空',true,'朝\n駅\n夕','一部採用',true]);
await click('[data-v2=composeLines]');await p.$eval('#mergeBody',e=>{e.value=' ';e.dispatchEvent(new Event('input'))});assert.ok(await p.$eval('dialog button[value=ok]',e=>e.disabled));await click('dialog button[value=cancel]');
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS text comparison, reset, cancellation, paragraph insertion, edit, adoption and history after reload')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const p=project(),ch=chapter(),pg=page(),v=pg.v2;ch.title='第１話 夜';
 p.v2.foreshadow.push(createRecord('橋','川辺',{chapterId:'gone',status:'回収済み'}));
 const z=makeChapter('第1話 朝');p.chapters.push(z);hydrate();z.v2.synopsis='別話の目印';
 pg.board.panels.forEach(x=>{x.figures=[];x.bubble='';x.scene=''});
 for(const type of ['text','image','final']){
  const a=createRecord(type,type+'見本',{type,image:type==='text'?'':practiceArt()});v.versions.push(a);recordAdoption(pg,ch,type,a.id,'検査')
 }
 save();location.hash='project'
});
const inspect43='[data-v2=consistency]',ok43='dialog button[value=ok]';
await p.waitForSelector(inspect43);await click(inspect43);await click('#checkAgain');
const scan43=()=>p.$eval('#workResults',e=>e.innerText);
assert.match(await scan43(),/話数の重複/);assert.match(await scan43(),/橋/);assert.doesNotMatch(await scan43(),/第１話 夜 .*画像ネーム未設定/);
const which43=await p.$$eval('[data-finding]',a=>a.find(x=>x.innerText.includes('橋')).dataset.finding);
await click('[data-finding="'+which43+'"]');await p.waitForSelector('dialog select[name=chapterId]');
await p.select('dialog select[name=chapterId]',await p.evaluate(()=>chapter().id));await click(ok43);
await click(inspect43);assert.doesNotMatch(await scan43(),/橋/);await click('#checkAll');await p.waitForSelector('#reviewBody');assert.match(await p.$eval('#reviewBody',e=>e.value),/別話の目印/);await click('dialog button[value=cancel]');
await p.evaluate(()=>location.hash='versions');await p.waitForSelector('[data-v2=reviewDraft]');
for(const [k,kind] of [['text','namecheck'],['image','imagecheck'],['final','artcheck']]){
 await click('[data-v2=reviewDraft][data-kind='+k+']');await p.waitForSelector('#reviewBody');
 await p.select('#reviewModel','Gemini');await p.type('#reviewKeep','演出');
 const value=await p.$eval('#reviewBody',e=>e.value);assert.ok(value.includes('kind: '+kind)&&value.includes('Gemini')&&value.includes('演出')&&value.includes('text見本')&&!value.includes('別話の目印'));
 if(k!=='text')assert.deepEqual(await p.evaluate(async()=>{let result;const prev=download;try{download=(n,b)=>result=b;X('reviewZip').click();const files=await zipRead(result);return [Object.keys(files).length,utf8d.decode(files['request.md'])===X('reviewBody').value,Object.values(files).some(f=>f[0]===137&&f[1]===80)]}finally{download=prev}}),[2,true,true]);
 await click(ok43)
}
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('[data-v2=reviewDraft][data-xid]');await click('[data-v2=reviewDraft][data-xid][data-kind=text]');assert.equal(await p.$eval('#reviewKeep',e=>e.value),'演出');await click('dialog button[value=cancel]');
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS work scan, broken link repair, three review types, official images, ZIP contents, reload')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const pg=page(),a=createRecord('初版','橋の上。\n小雨。\n傘。傘。',{type:'text'});
 pg.v2.versions.unshift(a);recordAdoption(pg,chapter(),'text',a.id,'試験');pg.dialogue=a.text;save();location.hash='versions'
});
const make44='[data-v2=reviewDraft][data-kind=text]',ok44='dialog button[value=ok]',open44='[data-v2=reviewOpen]';
await p.waitForSelector(make44);await click(make44);await click(ok44);
const raw44=await p.evaluate(()=>{
 const r=project().v2.requests[0],s=r.text.match(/---\nschemaVersion: 1[\s\S]+?\n---/)[0]+['小雨。','橋の上。','傘。'].map((src,i)=>'\n## 指摘'+(i+1)+'\n- 場所: 1ページ 左\n- 項目: 天候\n- 重さ: 要修正\n- 問題: 確認事項'+i+'\n- 修正前: '+src+'\n- 修正案: 大雨。').join('\n');
 if(linkedReview({text:s.replace('workId: ','workId: wrong')}))throw Error('wrong work');
 const result=linkedReview({text:s}),choices=[{state:'採用'}];
 const blocks=f=>{try{f();return false}catch{return true}};
 const stale={...result,request:{...r,refs:[]}};
 if(!blocks(()=>reviewPlan(stale,choices))||!blocks(()=>reviewPlan({...result,notes:[result.notes[0],result.notes[0]]},[...choices,...choices])))throw Error('unsafe change');
 location.hash='inbox';return s
});
await p.waitForSelector('[data-v2=inboxPaste]');await click('[data-v2=inboxPaste]');await p.$eval('dialog textarea[name=text]',(e,s)=>e.value=s,raw44);await click(ok44);
await p.waitForSelector(open44);await click(open44);
const decide44=(i,key)=>click('#note'+i+' [data-decision="'+key+'"]');
await decide44(0,'accept');await decide44(0,'reset');await decide44(0,'edit');
await p.$eval('#note0 textarea',e=>e.value='夕立。');await decide44(0,'edited');await decide44(1,'skip');await decide44(1,'わざと');await decide44(2,'accept');await click('#reviewApply');
assert.match(await p.$eval('#reviewResult',e=>e.innerText),/一意/);
await decide44(2,'reset');await decide44(2,'skip');await decide44(2,'後で直す');await click(ok44);
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(open44);
const initial44='橋の上。\n小雨。\n傘。傘。';
assert.equal(await p.evaluate(()=>page().dialogue),initial44);
await click(open44);await click('#reviewApply');await click('#cancelReview');assert.equal(await p.evaluate(()=>page().dialogue),initial44);
await click('#reviewApply');await click('#commitReview');await p.waitForFunction(()=>!X('dialog').open);
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('[data-v2=inboxFilter]');await p.evaluate(()=>location.hash='versions');await p.waitForSelector(make44);
assert.deepEqual(await p.evaluate(()=>{const pg=page(),v=pg.v2;return [pg.dialogue,v.versions[1].text,v.adopted.text===v.versions[0].id,project().v2.inbox[0].status]}),[initial44.replace('小雨','夕立'),initial44,true,'registered']);
await click(make44);assert.equal(await p.$eval('#reviewKeep',e=>e.value),'1ページ 左 確認事項1');await click('dialog button[value=cancel]');
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS review import, identity, stale, overlap, ambiguity, manual edit, exclusions, staged apply, version history and reload')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const pg=page();
 for(const type of ['text','image','final']){
  const a=createRecord(type,type+'見本',{type,image:type==='text'?'':practiceArt()});
  pg.v2.versions.unshift(a);recordAdoption(pg,chapter(),type,a.id,'試験')
 }
 pg.dialogue='text見本';save();location.hash='versions'
});
for(const kind of ['image','final']){
 const launch='[data-v2=reviewDraft][data-kind='+kind+']';
 await p.waitForSelector(launch);await click(launch);
 assert.match(await p.$eval('#reviewBody',e=>e.value),/直す資料/);
 await click('dialog button[value=ok]');await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(launch);
 await p.evaluate(kind=>{
  const r=project().v2.requests[0],raw=r.text.match(/---\nschemaVersion: 1[\s\S]+?\n---/)[0];
  const msg=raw+(kind==='image'?['テキストネーム','画像ネーム','BLOCKING']:['絵']).map((k,i)=>'\n## 指摘'+(i+1)+'\n- 場所: 1ページ 左\n- 項目: 演出\n- 重さ: 要修正\n- 直す資料: '+k+'\n- 問題: 確認\n- 修正前: '+(i?'image':'text')+'見本\n- 修正案: 変更'+i).join('\n');
  project().v2.inbox.unshift(createRecord('回答',msg,{status:'pending'}));save();render()
 },kind);
 const key45=await p.evaluate(()=>project().v2.inbox[0].id);await click('[data-v2=reviewOpen][data-xid="'+key45+'"]');await p.waitForSelector('#reviewNotes');
 if(kind==='image'){await click('#note0 [data-decision=accept]');await click('#note1 [data-decision=accept]')}
 const manual=kind==='image'?'#note2':'#note0';assert.equal(await p.$(manual+' [data-decision=accept]'),null);
 assert.equal(await p.$eval(manual+' [data-decision=seen]',e=>e.textContent),'直した');await click(manual+' [data-decision=seen]');
 if(kind==='image'){await click('#reviewApply');await click('#commitReview')}else await click('dialog button[value=ok]');
 await p.waitForFunction(()=>!X('dialog').open&&project().v2.inbox[0]?.choices?.at(-1)?.state==='修正済み',{timeout:5000});await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(launch);
 assert.deepEqual(await p.evaluate(()=>{const v=page().v2,a=k=>v.versions.find(x=>x.id===v.adopted[k]);return [page().dialogue,a('image').text,a('final').text,a('image').image===v.versions.find(x=>x.text==='image見本').image,v.versions.length,project().v2.inbox[0].choices.at(-1).state]}),['変更0','変更1','final見本',true,5,'修正済み'])
}
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS joint text and prompt adoption, preserved artwork, separate manual board and art decisions after reload')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const pr=project();pr.name='雨の橋';pr.characters=['青野澪','青野陸'].map((name,i)=>{const c=makeChar(name);c.v2=extraCharacter(c);c.v2.fields.一人称={value:i?'ぼく':'私',status:'locked'};c.v2.fields.髪型={value:i?'短髪':'三つ編み',status:'confirmed'};return c});
 cid=pr.characters[0].id;save();location.hash='dossier';
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>window.handoff46=t}})
});await p.waitForSelector('#dossierTarget');await click('[data-v2=transferAll]');
const all46=await p.evaluate(()=>window.handoff46);
await p.select('#dossierTarget',await p.evaluate(()=>project().characters[1].id));await click('[data-v2=transferOne]');const one46=await p.evaluate(()=>window.handoff46);
const parse46=t=>JSON.parse(t.split('\n')[2]).stores;
assert.deepEqual(parse46(all46).characters.map(c=>c.name),['青野澪','青野陸']);assert.deepEqual(parse46(one46).characters.map(c=>c.name),['青野陸']);assert.equal(parse46(one46).character_settings.length,2);
assert.equal(parse46(one46).character_settings.find(x=>x.fieldKey==='firstPerson').locked,true);assert.ok(!one46.includes('青野澪'));
const original46=fs.readFileSync((process.env.CHAR_ZIP_ROOT||'audit3')+'/exchange/char46/all.txt','utf8');
const accept46=async(t,ok=true)=>{
 await click('[data-v2=receiveCast]');await p.waitForSelector('#castTransfer');
 await p.$eval('#castTransfer',(e,s)=>e.value=s,t);await click('dialog button[value=ok]');await p.waitForSelector('dialog[open] [name=row0]');
 await click(ok?'dialog button[value=ok]':'dialog button[value=cancel]');await p.waitForFunction(()=>!X('dialog').open)
};
await accept46(original46,false);assert.equal(await p.evaluate(()=>project().characters.length),2);
await accept46(original46);await p.waitForFunction(()=>project().characters.length===4);
await accept46(one46);await p.waitForFunction(()=>project().characters.length===5);
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#dossierTarget');
assert.deepEqual(await p.evaluate(()=>{const cs=project().characters;return [cs.length,cs.slice(2,4).reduce((n,c)=>n+Object.keys(c.v2.fields).length,0),cs[4].name,cs[4].v2.fields.一人称.status,cs[1].id!==cs[4].id]}),[5,24,'青野陸（取込 1）','locked',true]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS native transfer, preview, cancellation, all and single, duplicate isolation, locked field and reload')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const pr=project();pr.characters=['蒼','蒼'].map((name,i)=>{
  const c=makeChar(name);c.v2=extraCharacter(c);c.refs=[practiceArt()];
  const f=value=>({value,status:'confirmed'});
  c.v2.fields={髪型:f('基本の髪'),年齢:{value:'九歳',status:'draft'},頭身:f('三頭身')};
  c.v2.variants=[createRecord('雨の日','',{fields:{髪型:f('雨の髪')}})];
  c.v2.worlds=[createRecord('別世界','',{fields:{頭身:f('八頭身')}})];
  pr.v2.prompts.push(createRecord('夕暮れ','光の指示'+i,{characterId:c.id}));return c
 });cid=pr.characters[0].id;save();location.hash='dossier'
});
await p.waitForSelector('#briefUse');
const matrix47=JSON.parse(fs.readFileSync((process.env.CHAR_ZIP_ROOT||'audit3')+'/exchange/char46/matrix.json','utf8'));
assert.equal(matrix47.length,28);
const mismatch47=await p.evaluate(rows=>{
 const errors=[];
 for(const {t,a,row} of rows){
  for(const [id,x] of [['briefUse',t],['briefAI',a]]){
   const el=X(id);el.value=[...el.options].find(o=>o.value.startsWith(x)).value;el.dispatchEvent(new Event('change',{bubbles:true}))
  }
  const here=[...buildBrief().chosen].map(i=>dossierSections[i]);
  if(here.join('/')!==row.slice(1).join('/'))errors.push([t,a,here,row.slice(1)])
 }
 return errors
},matrix47);assert.deepEqual(mismatch47,[]);
await p.select('#briefUse','イラスト制作');await p.select('#briefAI','指定しない');await p.select('#briefFormat','JSON');
assert.ok(!await p.$eval('#dossierPreview',e=>e.value.includes('九歳')));
await click('#briefOpt0');await click('#briefForm summary');
const [w47,v47]=await p.evaluate(()=>[project().characters[0].v2.worlds[0].id,project().characters[0].v2.variants[0].id]);
await p.select('#briefWorld',w47);await p.select('#briefVariant0',v47);await click('#briefImg1_0');
const parsed47=JSON.parse(await p.$eval('#dossierPreview',e=>e.value));assert.equal(parsed47.characters.length,2);
assert.match(JSON.stringify(parsed47.characters[0]),/雨の髪/);assert.match(JSON.stringify(parsed47.characters[0]),/八頭身/);assert.match(JSON.stringify(parsed47.characters[0]),/九歳/);
assert.equal(parsed47.characters[1].images.length,0);
assert.ok(await p.evaluate(async()=>{
 const z=await zipRead(briefBundle()),full=JSON.parse(utf8d.decode(z['全体_設定資料.json'])),single=JSON.parse(utf8d.decode(z['1_蒼/設定資料.json']));
 const raw=z[full.characters[0].images[0].file];
 return !!raw&&raw===z['1_蒼/'+single.characters[0].images[0].file]&&raw[0]===137&&z['2_蒼/設定資料.md']&&utf8d.decode(z['1_蒼/プロンプト.txt']).includes('光の指示0')&&Object.keys(z).filter(x=>x.endsWith('.png')).length===1
}));
await p.select('#briefFormat','テキスト');assert.match(await p.$eval('#dossierPreview',e=>e.value),/九歳（仮）/);await p.select('#briefFormat','Markdown');assert.match(await p.$eval('#dossierPreview',e=>e.value),/### 外見/);
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
await p.select('#dossierTarget','@subset');await click('#subset0');await click('#subset1');
await click('#briefPrompt1_0');await p.select('#briefFormat','JSON');
const subset47=JSON.parse(await p.$eval('#dossierPreview',e=>e.value));assert.equal(subset47.characters.length,2);assert.match(JSON.stringify(subset47),/光の指示0/);assert.doesNotMatch(JSON.stringify(subset47),/光の指示1/);
await click('#subset0');assert.doesNotMatch(await p.$eval('#dossierPreview',e=>e.value),/光の指示1/);assert.equal(JSON.parse(await p.$eval('#dossierPreview',e=>e.value)).characters.length,1);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS 28 dossier combinations, three formats, draft switch, world, variant, image exclusion, homonyms and zip paths')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{const z=project();z.name='雨の駅';z.characters=['夕','朝'].map(n=>{const c=makeChar(n);c.v2=extraCharacter(c);return c});z.v2.assets.push(createRecord('駅の絵','',{category:'背景',image:practiceArt()}));save();location.hash='assets'});
await p.waitForSelector('[data-route=outputs]');await click('[data-route=outputs]');await p.waitForSelector('#outList');
const add48='[data-v2=outputEdit]',ok48='dialog button[value=ok]',tr48='#outList [data-v2=outputTrash]';
await click(add48);await p.waitForSelector('#outFiles');
await p.type('dialog input[name=title]','青い傘');await p.type('dialog textarea[name=text]','夕焼け');await p.type('dialog input[name=memo]','https://example.org/film');
await p.select('dialog select[name=status]','制作中');await p.select('dialog select[name=type]','アニメーション');
await click('[data-outcast="0"]');await click('#outLibrary summary');await click('[data-outasset="0"]');
await p.evaluate(()=>{const dt=new DataTransfer();for(const s of ['夜','昼'])dt.items.add(new File([s],s+'.txt',{type:'text/plain'}));X('outFiles').files=dt.files});
await click(ok48);await p.waitForSelector(tr48,{timeout:7000});
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(tr48);
assert.deepEqual(await p.evaluate(()=>{const z=project().v2.outputs[0];return [z.title,z.status,z.type,z.tags[0]===project().characters[0].id,z.files.length,z.files[0].name,z.memo]}),['青い傘','制作中','アニメーション',true,3,'駅の絵.png','https://example.org/film']);
await p.select('#outStatus','未公開');assert.equal(await p.$(tr48),null);await p.select('#outStatus','制作中');await p.select('#outType','アニメーション');
await p.select('#outWho',await p.evaluate(()=>project().characters[1].id));assert.equal(await p.$(tr48),null);
await p.select('#outWho',await p.evaluate(()=>project().characters[0].id));await p.type('#outQuery','雨の駅');await p.waitForSelector(tr48);
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
await click('[data-v2=outputCover][data-kind="1"]');assert.equal(await p.evaluate(()=>project().v2.outputs[0].files[0].name),'夜.txt');
await click('#outList [data-v2=outputEdit]');await click('[data-keepfile="1"]');assert.deepEqual(await p.$$eval('[data-keepfile]',els=>els.map(e=>e.checked)),[true,false,true]);await p.select('dialog select[name=status]','公開済み');await click(ok48);
await p.waitForFunction(()=>project().v2.outputs[0]?.files.length===2);await click(tr48);await click(ok48);
await p.waitForFunction(()=>!project().v2.outputs.length);const trash48=await p.evaluate(()=>state.v2.trash[0].id);
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#outList');await p.evaluate(()=>location.hash='settings');
const rest48='[data-v2=restoreTrash][data-xid="'+trash48+'"]';await p.waitForSelector(rest48);await click(rest48);
assert.deepEqual(await p.evaluate(()=>{const v=project().v2,o=v.outputs[0];return [v.assets.length,o.status,o.files.map(f=>utf8d.decode(Uint8Array.from(atob(f.bytes),x=>x.charCodeAt(0))))]}),[1,'公開済み',['夜','昼']]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS output library, two files and library image, three filters, linked work, cover, unlink, trash and restore after reload')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{const z=project();z.characters=['夕','朝'].map(n=>{const c=makeChar(n);c.v2=extraCharacter(c);return c});z.characters[0].refs=[practiceArt()];z.v2.assets.push(createRecord('駅の絵','',{category:'背景',image:practiceArt()}));z.v2.prompts=[createRecord('光','雨')];save();location.hash='assets'});
const edit49='[data-v2=editAsset][data-xid="ref-0"]',ok49='dialog button[value=ok]';
await p.waitForSelector(edit49);await click(edit49);await p.waitForSelector('#matStar');
await p.waitForFunction(()=>X('matDetails').innerText.includes('px'));await click('#matZoom');assert.ok(await p.evaluate(()=>X('dialog').scrollWidth<=X('dialog').clientWidth+1));await click('#matZoom');
await click('#matStar');await p.type('dialog input[name=labels]','雨の日、夜');await p.type('dialog input[name=custom]','夜景');await p.type('dialog textarea[name=memo]','暗い空');
await click('#matOfficial1');await click('#matPrompt0');await click(ok49);
await p.waitForFunction(()=>project().characters[0].v2.refInfo[0]?.favorite,{timeout:4000});
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(edit49);
assert.deepEqual(await p.evaluate(()=>{const z=project(),[a,b]=z.characters,m=a.v2.refInfo[0];return [m.category,m.tags,m.promptIds[0]===z.v2.prompts[0].id,briefPictures(a)[0].isOfficial,briefPictures(b)[0]?.isOfficial,materialRecords().length]}),['夜景',['雨の日','夜'],true,false,true,2]);
await p.select('#matOrder','name');await click('#matFree');assert.equal(await p.$(edit49),null);await click('#matFree');await click('#matFav');await p.select('#matTag','雨の日');await p.type('#matQuery','暗い空 朝');await p.waitForSelector(edit49,{timeout:3000});assert.equal(await p.$$eval('#matGrid article',xs=>xs.length),1);
await click(edit49);await click('#matCast1');await click(ok49);await p.waitForFunction(()=>!briefPictures(project().characters[1]).length,{timeout:4000});
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(edit49);
assert.deepEqual(await p.evaluate(()=>project().characters.map(c=>briefPictures(c).length)),[1,0]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS shared asset, zoom, favorite, memo, tag, new category, prompt, official per cast, unlink after reload')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{const z=project();z.characters=['夕','朝'].map(n=>{const c=makeChar(n);c.v2=extraCharacter(c);return c});z.v2.prompts=[createRecord('A','雪',{characterId:z.characters[0].id,rating:5,type:'漫画'})];save();location.hash='prompts'});
const ok50='dialog button[value=ok]',titles50=()=>p.$$eval('#promptList h3',xs=>xs.map(x=>x.innerText));
await p.waitForSelector('#promptCast');await click('[data-v2=addPrompt]');await p.type('dialog input[name=title]','B');await p.type('dialog textarea[name=text]','夜の駅');await click('#promptWho0');await click('#promptWho1');await p.select('dialog select[name=rating]','4');await p.type('dialog input[name=source]','TestAI');await click(ok50);
await p.waitForFunction(()=>project().v2.prompts.length===2);await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#promptOrder');
assert.deepEqual(await titles50(),['B','A']);await p.select('#promptOrder','rating');assert.deepEqual(await titles50(),['A','B']);await p.select('#promptOrder','title');assert.deepEqual(await titles50(),['A','B']);
const [a50,b50]=await p.evaluate(()=>project().characters.map(c=>c.id));await p.select('#promptCast',a50);assert.deepEqual(await titles50(),['A','B']);await p.select('#promptCast',b50);assert.deepEqual(await titles50(),['B']);await p.select('#promptRate','5');assert.deepEqual(await titles50(),[]);await p.select('#promptRate','4');await p.type('#promptQuery','TestAI 夜');assert.deepEqual(await titles50(),['B']);
await click('#promptList [data-v2=editPrompt]');await click('#promptWho1');await click(ok50);await p.waitForFunction(()=>!X('promptList').querySelector('h3'),{timeout:4000});await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#promptOrder');assert.deepEqual(await p.evaluate(()=>project().v2.prompts.map(a=>promptMembers(a))),[[a50],[a50]]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS prompt multiple cast and legacy record, three orders, rating, model search, unlink and reload')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{project().v2.prompts=[];save();location.hash='prompts'});await p.waitForSelector('#promptList');
const ok51='dialog button[value=ok]',edit51='#promptList [data-v2=editPrompt]';
await click('[data-v2=addPrompt]');await p.type('dialog input[name=title]','夜の駅');await p.type('#prBody','雨が降る');await p.type('#prNote','保存版');await click('#prKeep');await p.type('#prBody','追加');await p.type('dialog input[name=model]','v7');
for(let i=0;i<2;i++){
 await p.evaluate(k=>{const f=X('prFile'+k),dt=new DataTransfer(),raw=atob(practiceArt().split(',')[1]);dt.items.add(new File([Uint8Array.from(raw,c=>c.charCodeAt(0))],k+'.png',{type:'image/png'}));f.files=dt.files;f.dispatchEvent(new Event('change'))},i);
 await p.waitForSelector('#prPics'+i+' img',{timeout:4500})
}
await click(ok51);await p.waitForSelector(edit51);await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(edit51);
assert.deepEqual(await p.evaluate(()=>{const a=project().v2.prompts[0];return [a.text,a.revisions[0].text,a.revisions[0].note,a.model,a.pictures.map(x=>x.kind)]}),['雨が降る追加','雨が降る','保存版','v7',[0,1]]);
await p.type('#promptQuery','v7');await click('#promptList [data-v2=clonePrompt]');await p.waitForFunction(()=>project().v2.prompts.length===2);
await click(edit51);await click('#prHistory summary');await click('[data-prrestore]');await click('[data-prrestore]');await click('#prPics1 button');await click(ok51);
await p.waitForFunction(()=>project().v2.prompts[1].pictures.length===1,{timeout:4000});await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(edit51);
assert.deepEqual(await p.evaluate(()=>project().v2.prompts.map(a=>[a.text,a.pictures.length,a.model])),[['雨が降る追加',2,'v7'],['雨が降る',1,'v7']]);
assert.equal(await p.evaluate(()=>project().v2.prompts[1].revisions[1].text),'雨が降る追加');
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS prompt checkpoint, image pair, model search, independent copy, restore text and reload')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{const v=project().v2;v.prompts=[createRecord('駅','本文',{revisions:[{text:'元',note:'朝',created:when()}]})];v.assets=['青','夕','夜'].map((s,i)=>createRecord(s,'',{image:practiceArt(),category:i?'風景':'人物'}));save();location.hash='prompts'});await p.waitForSelector('#promptList');
await click('#promptList [data-v2=freshPrompt]');await p.waitForFunction(()=>project().v2.prompts.length===2);await click('#promptList [data-v2=editPrompt]');
assert.equal(await p.$eval('dialog input[name=title]',e=>e.value),'駅（コピー）');assert.equal(await p.$('#prHistory summary'),null);
await click('#prLibrary0 summary');await p.type('#prLibrary0 input[type=search]','風景');
assert.equal(await p.$$eval('#prLibrary0 [data-prasset]',xs=>xs.filter(x=>x.offsetWidth).length),2);
await click('#prLibrary0 [data-prasset="1"]');await click('#prLibrary0 [data-prasset="2"]');await click('#prLibrary0 button');
await click('#prLibrary1 summary');await click('#prLibrary1 [data-prasset="0"]');await click('#prLibrary1 button');await click('dialog button[value=ok]');
await p.waitForFunction(()=>project().v2.prompts[1].pictures?.length===3,{timeout:4000});await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#promptList');
assert.deepEqual(await p.evaluate(()=>{const [a,b]=project().v2.prompts;return [a.revisions.length,b.revisions.length,b.pictures.map(x=>[x.kind,x.name]),project().v2.assets.length]}),[1,0,[[0,'夕'],[0,'夜'],[1,'青']],3]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS clean prompt copy, two filtered references, one generated result, source intact after reload')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{const z=project();z.characters=['C','A','B'].map((n,i)=>{const c=makeChar(n,'駅');c.v2=extraCharacter(c);c.v2.tags=i===1?['光']:['雨'];c.v2.favorite=i===2;c.v2.updated='2024-01-0'+(3-i)+'T12:00:00Z';return c});z.characters[0].refs=[practiceArt()];z.characters[0].v2.history.push(createRecord('年齢','十',{memo:'変更後：十一'}));save();location.hash='cast'});
const names53=()=>p.$$eval('.two-col .list [data-action=selectChar] strong',xs=>xs.map(x=>x.innerText));
await p.waitForSelector('#castTools');await click('#castTools summary');assert.deepEqual(await names53(),['C','A','B']);
await p.select('#rosterOrder','name');assert.deepEqual(await names53(),['A','B','C']);await p.select('#rosterOrder','new');assert.deepEqual(await names53(),['B','A','C']);await p.select('#rosterOrder','star');assert.deepEqual(await names53(),['B','C','A']);
await p.select('#rosterLayout','cards');await p.select('#rosterTag','雨');await click('#rosterFav');assert.deepEqual(await names53(),['B']);await click('#rosterFav');await p.type('#castFilter','B 駅');assert.deepEqual(await names53(),['B']);
await click('.cast-cards [data-action=selectChar]');await p.type('[data-field=role]','広場');await p.evaluate(()=>flush());await p.evaluate(()=>location.hash='home');await p.waitForSelector('#recentRoster');
assert.equal(await p.$eval('#recentRoster strong',e=>e.innerText),'B');await click('[data-v2=rosterView][data-kind=list]');assert.ok(!await p.$('#recentRoster.cast-cards'));
await p.reload();await p.waitForSelector('#recentRoster');assert.equal(await p.$eval('#recentRoster strong',e=>e.innerText),'B');
await click('.recent-images button');await p.waitForSelector('#matZoom');await click('dialog button[value=cancel]');await click('[data-v2=recentChange]');await p.waitForSelector('#xCharSelect');assert.deepEqual(await p.evaluate(()=>[character().name,routeDetail]),['C','history']);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS cast ordering, tag and favorite, multi-word search, card and list, recent edits and history navigation after reload')
}
if(native&&fs.existsSync(path.join(native,'exchange/char46/export54d'))){
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{const z=project();z.characters=[];z.v2.prompts=[];save();location.hash='settings'});
await p.waitForSelector('[data-v2=importCharZip]');
const dir54=path.resolve(native,'exchange/char46/export54d'),f54=path.join(dir54,fs.readdirSync(dir54).find(x=>x.endsWith('.zip')));
const dir54e=dir54.slice(0,-1)+'e',file54e=dir54e+'/'+fs.readdirSync(dir54e).find(x=>x.endsWith('.zip'));
assert.deepEqual(await p.evaluate(async b64=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(b64),x=>x.charCodeAt(0))])),plan=await prepareCharacterArchive(files);
 const z=project(),before=JSON.stringify(state),real=flush;let kinds=[];
 try{flush=async()=>{kinds=z.v2.prompts[0].pictures.map(x=>x.kind);return false};await commitCastPlan(plan,{includePrompts:'yes'})}
 catch(e){if(!e.message.includes('保存'))throw e}
 finally{flush=real}
 return [kinds,before===JSON.stringify(state)]
},fs.readFileSync(file54e).toString('base64')),[[1],true]);
async function load54(){
 const [ch]=await Promise.all([p.waitForFileChooser(),click('[data-v2=importCharZip]')]);await ch.accept([f54]);
 await p.waitForSelector('dialog[open] [name=includePrompts]',{timeout:6500});
}
assert.equal(await p.evaluate(async b64=>{
 const blob=new Blob([Uint8Array.from(atob(b64),x=>x.charCodeAt(0))]),files=await zipRead(blob),plan=await prepareCharacterArchive(files);
 const previous=JSON.stringify(state),real=flush;
 try{
  flush=async()=>false;
  await commitCastPlan(plan,{includePrompts:'yes'});return false
 }catch(e){return e.message.includes('保存')&&JSON.stringify(state)===previous}
 finally{flush=real}
},fs.readFileSync(f54).toString('base64')),true);
await load54();await click('dialog button[value=cancel]');assert.equal(await p.evaluate(()=>project().characters.length),0);
await load54();await p.select('dialog select[name=row1]','skip');await click('dialog button[value=ok]');
await p.waitForFunction(()=>project().v2.prompts.length===1&&!X('dialog').open,{timeout:5500});await p.reload();await p.waitForSelector('[data-v2=importCharZip]');
assert.deepEqual(await p.evaluate(()=>{const z=project(),a=z.v2.prompts[0];return [a.title,a.text,a.type,a.links.length,a.links[0]===z.characters[0].id,a.revisions.map(v=>v.text),a.revisions[0].note,a.pictures.map(x=>x.kind),a.pictures.every(x=>safeImage(x.image)&&x.image.length>500),a.memo,a.model,a.source]}),['夜の駅','雨が降る','イラスト',1,true,['雨が降る','追加雨が降る'],'保存版',[0,0],true,'雨','Model54','TestAIStudio54']);
assert.ok(await p.evaluate(()=>materialRecords().some(a=>a.promptIds?.includes(project().v2.prompts[0].id))));
await load54();await p.select('[name=includePrompts]','no');await click('dialog button[value=ok]');
await p.waitForFunction(()=>project().characters.length===3&&!X('dialog').open,{timeout:5500});assert.equal(await p.evaluate(()=>project().v2.prompts.length),1);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS native prompt ZIP, cancellation, filtered cast, history, pictures, reload and opt-out')
}
if(native&&fs.existsSync(path.join(native,'exchange/char46/export55b'))){
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{const z=project();z.characters=[];z.v2.outputs=[];save();location.hash='settings'});
await p.waitForSelector('[data-v2=importCharZip]');
const dir55=path.resolve(native,'exchange/char46/export55b'),f55=path.join(dir55,fs.readdirSync(dir55).find(x=>x.endsWith('.zip')));
async function load55(){
 const [ch]=await Promise.all([p.waitForFileChooser(),click('[data-v2=importCharZip]')]);await ch.accept([f55]);
 await p.waitForSelector('dialog[open] [name=includeOutputs]',{timeout:6500});
}
const packet55=fs.readFileSync(f55).toString('base64');
assert.ok(await p.evaluate(async data=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(data),x=>x.charCodeAt(0))])),plan=await prepareCharacterArchive(files);
 const before=JSON.stringify(state),real=flush;
 try{flush=async()=>false;await commitCastPlan(plan,{includeOutputs:'yes'});return false}
 catch(e){return e.message.includes('保存')&&before===JSON.stringify(state)}
 finally{flush=real}
},packet55));
await load55();await click('dialog button[value=ok]');await p.waitForFunction(()=>project().v2.outputs.length===1&&!X('dialog').open,{timeout:6000});await p.reload();await p.waitForSelector('[data-v2=importCharZip]');
assert.deepEqual(await p.evaluate(async b64=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(b64),x=>x.charCodeAt(0))])),read=k=>JSON.parse(utf8d.decode(files[k])),row=read('data.json').stores.contents[0],cover=files[read('manifest.json').files.find(x=>x.assetId===row.coverAssetId).original];
 const z=project(),a=z.v2.outputs[0],raw=atob(a.files[0].bytes);return [a.title,a.type,a.status,a.text,a.memo,a.tags[0]===z.characters[read('data.json').stores.characters.findIndex(x=>x.id===row.characterIds[0])].id,a.date===row.fields.date,a.files.length,raw.length===cover.length&&cover.every((x,i)=>raw.charCodeAt(i)===x)]
},packet55),['雨粒の記録','漫画','制作中','夜の場面','https://example.org/record',true,true,2,true]);
await load55();await p.select('[name=includeOutputs]','no');await click('dialog button[value=ok]');await p.waitForFunction(()=>project().characters.length===4&&!X('dialog').open,{timeout:5500});assert.equal(await p.evaluate(()=>project().v2.outputs.length),1);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS native outputs ZIP, second image as cover byte for byte, status, cast, rollback and opt-out')
}
if(native&&fs.existsSync(path.join(native,'exchange/char46/export56'))){
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{const z=project();z.characters=[];z.v2.assets=[];save();location.hash='settings'});
await p.waitForSelector('[data-v2=importCharZip]');
const dir56=path.resolve(native,'exchange/char46/export56'),f56=path.join(dir56,fs.readdirSync(dir56).find(x=>x.endsWith('.zip')));
async function load56(){
 const [ch]=await Promise.all([p.waitForFileChooser(),click('[data-v2=importCharZip]')]);await ch.accept([f56]);
 await p.waitForSelector('dialog[open] [name=row0]',{timeout:6500});
}
await load56();await click('dialog button[value=ok]');await p.waitForFunction(()=>project().characters.length===2&&!X('dialog').open,{timeout:6000});
await p.reload();await p.waitForSelector('[data-v2=importCharZip]');
const shared56=await p.evaluate(()=>{const a=materialRecords().find(x=>x.links.length===2);return [materialRecords().length,a?.favorite,a?.profileImage,project().characters.map(c=>c.refs.length),project().characters.map(c=>briefPictures(c).length),project().characters.map(c=>a?.official.includes(c.id)),a?.id]});
assert.deepEqual(shared56.slice(0,6),[2,true,true,[1,1],[1,2],[true,false]]);
await p.evaluate(()=>location.hash='assets');const target56='[data-v2=editAsset][data-xid="'+shared56[6]+'"]';await p.waitForSelector(target56);await click(target56);await click('#matOfficial1');await click('#matCast0');await click('dialog button[value=ok]');
await p.waitForFunction(()=>project().v2.assets[0].links.length===1);await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(target56);
assert.deepEqual(await p.evaluate(()=>[materialRecords().length,project().characters.map(c=>briefPictures(c).length),briefPictures(project().characters[1]).filter(x=>x.isOfficial).length]),[2,[0,2],1]);
await p.evaluate(()=>location.hash='settings');await p.waitForSelector('[data-v2=importCharZip]');await load56();await p.select('[name=row0]','skip');await click('dialog button[value=ok]');
await p.waitForFunction(()=>project().characters.length===3&&!X('dialog').open,{timeout:6500});
assert.deepEqual(await p.evaluate(()=>[materialRecords().length,briefPictures(project().characters[2]).length,project().v2.assets.length]),[4,2,1]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS shared native material ID, two separate profiles, independent official flags, unlink, partial import and reload')
}
if(native&&fs.existsSync(path.join(native,'exchange/char46/export57'))){
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{const z=project();z.characters=[];z.v2.assets=[];save();location.hash='settings'});
await p.waitForSelector('[data-v2=importCharZip]');
const dir57=path.resolve(native,'exchange/char46/export57'),f57=path.join(dir57,fs.readdirSync(dir57).find(x=>x.endsWith('.zip')));
async function load57(){
 const [ch]=await Promise.all([p.waitForFileChooser(),click('[data-v2=importCharZip]')]);await ch.accept([f57]);
 await p.waitForSelector('dialog[open] [name=includeLoose]',{timeout:6500});
}
await load57();for(const i of [0,1])await p.select('[name=row'+i+']','skip');await click('dialog button[value=ok]');await p.waitForFunction(()=>project().v2.assets.length===2&&!X('dialog').open,{timeout:6000});await p.reload();await p.waitForSelector('[data-v2=importCharZip]');
assert.deepEqual(await p.evaluate(()=>{const z=project(),a=z.v2.assets.find(x=>x.files?.length);return [z.characters.length,z.v2.assets.length,a.files[0].name,utf8d.decode(Uint8Array.from(atob(a.files[0].bytes),x=>x.charCodeAt(0))),z.v2.assets.some(x=>x.image.startsWith('data:image/png'))]}),[0,2,'notes.txt','雨の広場',true]);
await p.evaluate(()=>location.hash='assets');await p.waitForSelector('#matFree');await click('#matFree');await p.type('#matQuery','notes');await click('#matGrid [data-v2=editAsset]');await click('#matStar');await click('dialog button[value=ok]');await p.waitForFunction(()=>project().v2.assets.some(a=>a.files?.length&&a.favorite));
const file57=fs.mkdtempSync(process.env.QA_OUTPUT+'/material-')+'/test57.txt';fs.writeFileSync(file57,'雨の広場');
const [pick57]=await Promise.all([p.waitForFileChooser(),click('[data-v2=addAsset]')]);await pick57.accept([file57]);await p.waitForSelector('dialog[open] select[name=owner]');await click('dialog button[value=ok]');await p.waitForFunction(()=>project().v2.assets.length===3,{timeout:6000});
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#matGrid');
assert.equal(await p.evaluate(()=>project().v2.assets[2].title),'test57');
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS native loose PNG and TXT, all people skipped, byte check, document favorite, direct upload and reload')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{const z=project(),c=makeChar('検証の灯','案内人');z.name='雨の岬';z.setting='海辺';z.characters=[c,makeChar('非対象')];z.v2.assets=[];c.v2=extraCharacter(c);c.v2.fields['年齢']={value:'17歳',status:'locked'};c.v2.favorite=true;c.v2.tags=['星'];c.refs=[practiceArt()];c.v2.life=[createRecord('出会い','船の上',{date:'春',status:'出会い'})];c.v2.variants=[createRecord('冬服','冬',{fields:{'基本衣装':{value:'青い上着',status:'confirmed'}}})];cid=c.id;save();location.hash='details'});
await p.waitForSelector('[data-v2=nativePerson]');await click('[data-v2=nativePerson]');await click('dialog button[value=cancel]');
const session58=await p.createCDPSession(),folder58=fs.mkdtempSync(process.env.QA_OUTPUT+'/cb-out-');
await session58.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder58});
await click('[data-v2=nativePerson]');await click('dialog button[value=ok]');
for(let i=0;i<80&&!fs.readdirSync(folder58).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const name58=fs.readdirSync(folder58).find(x=>x.endsWith('.zip'));assert.ok(name58&&fs.statSync(folder58+'/'+name58).size>10000);
const exported58=await p.evaluate(async()=>{
 const zip=await nativePersonZip(character()),files=await zipRead(zip),s=JSON.parse(utf8d.decode(files['data.json'])).stores,plan=await prepareCharacterArchive(files),c=plan.items[0];
 if(s.characters.length!==1||s.assets.length!==1||s.assets[0].width!==720||c.v2.fields['年齢'].status!=='locked'||c.v2.tags[0]!=='星'||c.v2.variants[0].fields['基本衣装'].value!=='青い上着'||c.refs[0]!==character().refs[0]||c.v2.life[0].text!=='船の上')throw Error('native zip mismatch');
 return await new Promise(r=>{const reader=new FileReader();reader.onload=()=>r(reader.result.split(',')[1]);reader.readAsDataURL(zip)})
});
assert.ok(exported58.length>500);fs.writeFileSync(process.env.QA_OUTPUT+'/check-writer58.zip',Buffer.from(exported58,'base64'));
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS exchange ZIP, single scope, age lock, tag, variant, event and image bytes')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project(),v=z.v2;z.name='検証の灯台';z.characters=['星見','波音'].map(n=>{const c=makeChar(n);c.v2=extraCharacter(c);return c});const [a,b]=z.characters,links=[a.id,b.id],image=practiceArt();
 z.relations=[{id:id(),from:a.id,to:b.id,label:'友人',detail:{trust:4,surface:'親しい'}}];
 v.graphs=[{id:id(),title:'灯台組',members:links,positions:{}}];
 v.assets=[createRecord('灯台','',{image,category:'背景',links,official:[a.id]})];
 v.prompts=[createRecord('雨の線','夜の雨',{links,type:'イラスト',rating:4,model:'M59',source:'画材',revisions:[{text:'雨',note:'初稿',created:when()}],pictures:[{kind:0,name:'灯台',image}]})];
 v.outputs=[createRecord('灯台の絵','夜',{from:z.id,tags:links,status:'制作中',type:'漫画',date:'2026-01-02',memo:'https://example.org/book',files:[{name:'tower.png',mime:'image/png',bytes:image.split(',')[1]}]})];
 cid=a.id;save();location.hash='settings'
});
await p.waitForSelector('[data-v2=nativeProject]');
const session59=await p.createCDPSession(),folder59=fs.mkdtempSync(process.env.QA_OUTPUT+'/full-out-');
await session59.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder59});
await click('[data-v2=nativeProject]');await click('dialog button[value=ok]');
for(let i=0;i<80&&!fs.readdirSync(folder59).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const f59=folder59+'/'+fs.readdirSync(folder59).find(x=>x.endsWith('.zip'));
assert.deepEqual(await p.evaluate(async encoded=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))])),plan=await prepareCharacterArchive(files),s=JSON.parse(utf8d.decode(files['data.json'])).stores;
 return [plan.items.length,plan.edges,plan.maps,plan.promptCount,plan.outputCount,s.assets.length,s.asset_links.length,s.contents[0].coverAssetId===s.assets[0].id,s.prompts[0].versions[0].body]
},fs.readFileSync(f59).toString('base64')),[2,1,1,1,1,1,4,true,'雨']);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS whole project character ZIP, two people, graph, relationship, prompt and cover sharing one image',f59)
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.name='灯台の原稿';const ch=makeChapter('第一夜'),pg=ch.pages[0],q=makePage('2ページ');ch.pages.push(q);z.chapters=[ch];ch.v2=extraChapter(ch);pg.v2=extraPage(pg);q.v2=extraPage(q);q.dialogue='まだ下書き';
 const proposal=(type,t,image='')=>createRecord(t,t,{type,source:'検証',image});
 const story=proposal('plot','灯台が光る');ch.v2.plot=[story];ch.v2.adopted=story.id;
 const img=practiceArt();pg.v2.versions=[proposal('text','旧稿'),proposal('text','新稿'),proposal('image','絵',img),proposal('final','完成',img)];
 for(const a of pg.v2.versions)recordAdoption(pg,ch,a.type,a.id,'正式採用');
 pg.dialogue='新稿';save();location.hash='settings'
});
await p.waitForSelector('[data-v2=nativeMaster]');
const session60=await p.createCDPSession(),folder60=fs.mkdtempSync(process.env.QA_OUTPUT+'/master-out-');
await session60.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder60});
await click('[data-v2=nativeMaster]');await click('dialog button[value=ok]');
for(let i=0;i<80&&!fs.readdirSync(folder60).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const f60=folder60+'/'+fs.readdirSync(folder60).find(x=>x.endsWith('.zip'));
assert.deepEqual(await p.evaluate(async encoded=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))])),plan=await readMaster(files),ch=plan.projects[0].chapters[0],pg=ch.pages[0],s=JSON.parse(utf8d.decode(files['data.json'])).stores;
 return [plan.warnings,plan.total,plan.images,plan.count,pg.dialogue,ch.v2.plot[0].id===ch.v2.adopted,pg.status,ch.pages[1].dialogue,s.manuscripts.length,s.adoptions.length,s.adoptions.some(a=>a.previousId===s.candidates.find(x=>x.content==='旧稿').id)]
},fs.readFileSync(f60).toString('base64')),[0,2,2,6,'新稿',true,'作画完了','',4,5,true]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS master archive adoption switch, story, page draft and two images',f60)
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.name='灯台の原稿';const ch=makeChapter('第一夜'),pg=ch.pages[0],q=makePage('2ページ');ch.pages.push(q);z.chapters=[ch];ch.v2=extraChapter(ch);pg.v2=extraPage(pg);q.v2=extraPage(q);q.dialogue='まだ下書き';
 const proposal=(type,t,image='')=>createRecord(t,t,{type,source:'検証',image});
 const story=proposal('plot','灯台が光る');ch.v2.plot=[story];ch.v2.adopted=story.id;
 const img=practiceArt();pg.v2.versions=[proposal('text','旧稿'),proposal('text','新稿'),proposal('image','絵',img),proposal('final','完成',img)];
 for(const a of pg.v2.versions)recordAdoption(pg,ch,a.type,a.id,'正式採用');
  pg.dialogue='新稿';z.chapters.push(makeChapter('第二夜'));hydrate();z.v2.foreshadow=[createRecord('中止','',{status:'やめた'})];z.v2.timeline=[createRecord('朝','')];save();location.hash='project'
});
const add61=k=>'[data-v2=addRecord][data-kind='+k+']',ok61='dialog button[value=ok]';
await p.waitForSelector(add61('foreshadow'));await click(add61('foreshadow'));await p.type('dialog [name=title]','青い灯');
const ids61=await p.evaluate(()=>project().chapters.map(x=>x.id));
await p.select('dialog [name=status]','張った');await p.select('dialog [name=chapterId]',ids61[0]);await p.select('dialog [name=resolveChapterId]',ids61[1]);
await p.type('dialog [name=plantedPage]','2');await p.type('dialog [name=resolvePage]','1');await click(ok61);
await p.select('#threadFilter','open');assert.equal(await p.$$eval('[data-thread=dropped]',e=>e[0].hidden),true);
await click(add61('timeline'));await p.type('dialog [name=title]','港');await p.type('dialog [name=date]','夏');
for(const id of ids61)await click('dialog [data-storylink=chapterId][value="'+id+'"]');
await click(ok61);await click('[data-v2=timeEarlier]');await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#threadFilter');
assert.deepEqual(await p.evaluate(()=>{const v=project().v2;return [v.timeline[0].title,v.timeline[0].chapterIds.length,v.foreshadow[1].plantedPage,v.foreshadow[1].resolveChapterId===project().chapters[1].id]}),['港',2,2,true]);
await p.evaluate(()=>location.hash='settings');
await p.waitForSelector('[data-v2=nativeMaster]');
const session61=await p.createCDPSession(),folder61=fs.mkdtempSync(process.env.QA_OUTPUT+'/master-out-');
await session61.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder61});
await click('[data-v2=nativeMaster]');await click('dialog button[value=ok]');
for(let i=0;i<80&&!fs.readdirSync(folder61).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const f61=folder61+'/'+fs.readdirSync(folder61).find(x=>x.endsWith('.zip'));
assert.deepEqual(await p.evaluate(async encoded=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))])),plan=await readMaster(files),ch=plan.projects[0].chapters[0],pg=ch.pages[0],s=JSON.parse(utf8d.decode(files['data.json'])).stores;
 const v=plan.projects[0].v2,f=v.foreshadow[1];
 return [plan.warnings,s.foreshadows[0].status,f.status,f.plantedPage,f.resolvePage,f.resolveChapterId===plan.projects[0].chapters[1].id,v.timeline[0].date,v.timeline[0].chapterIds.length,v.timeline[1].title]
},fs.readFileSync(f61).toString('base64')),[0,'dropped','張った',2,1,true,'夏',2,'朝']);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS story notes, filters, two episode links and ordering',f61)
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.name='灯台の原稿';z.v2.rules=[];state.v2.sharedRules=[];save();location.hash='settings'
});
const write62=async(key,scope,name)=>{
 const sel='[data-v2=addRecord][data-kind='+key+']';await p.waitForSelector(sel);await click(sel);
 await p.select('dialog [name=purpose]',scope);await p.type('dialog [name=title]',name);await p.type('dialog [name=text]',name+'本文');await click('dialog button[value=ok]')
};
await write62('sharedRules','all','共通62');await p.evaluate(()=>location.hash='project');
await write62('rules','textname','文字62');await write62('rules','story','物語62');await write62('rules','imagename','画像62');
await click('[data-v2=switchRule][data-kind=rules]');await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('[data-v2=switchRule]');
assert.deepEqual(await p.evaluate(()=>['ストーリー案','テキストネーム','画像ネームのプロンプト'].map(k=>requestText(k,'').match(/..62本文/g))),[['共通62本文','物語62本文'],['共通62本文'],['共通62本文','画像62本文']]);
await p.evaluate(()=>location.hash='settings');
await p.waitForSelector('[data-v2=nativeMaster]');
const session62=await p.createCDPSession(),folder62=fs.mkdtempSync(process.env.QA_OUTPUT+'/master-out-');
await session62.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder62});
await click('[data-v2=nativeMaster]');await click('dialog button[value=ok]');
for(let i=0;i<80&&!fs.readdirSync(folder62).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const f62=folder62+'/'+fs.readdirSync(folder62).find(x=>x.endsWith('.zip'));
assert.deepEqual(await p.evaluate(async encoded=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))])),plan=await readMaster(files),ch=plan.projects[0].chapters[0],pg=ch.pages[0],s=JSON.parse(utf8d.decode(files['data.json'])).stores;
 s.rules.reverse();files['data.json']=utf8.encode(JSON.stringify({formatVersion:16,stores:s}));
 const rules=(await readMaster(files)).projects[0].v2.rules;return [plan.warnings,rules.length,rules[0].enabled,rules.map(x=>x.purpose)]
},fs.readFileSync(f62).toString('base64')),[0,3,false,['textname','story','imagename']]);
await p.evaluate(()=>{state.v2.sharedRules=[];save()});
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS scoped rules, disabled switch, shared text and archive isolation',f62)
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.name='灯台の原稿';const ch=makeChapter('第一夜'),pg=ch.pages[0],q=makePage('2ページ');ch.pages.push(q);z.chapters=[ch];ch.v2=extraChapter(ch);pg.v2=extraPage(pg);q.v2=extraPage(q);q.dialogue='まだ下書き';
 const proposal=(type,t,image='')=>createRecord(t,t,{type,source:'検証',image});
 const story=proposal('plot','灯台が光る');ch.v2.plot=[story];ch.v2.adopted=story.id;
 const img=practiceArt();pg.v2.versions=[proposal('text','旧稿'),proposal('text','新稿'),proposal('image','絵',img),proposal('final','完成',img)];
 for(const a of pg.v2.versions)recordAdoption(pg,ch,a.type,a.id,'正式採用');
  pg.dialogue='新稿';z.v2.arcs=[];save();location.hash='project'
});
const add63='[data-v2=arcEdit]:not([data-xid])',ok63='dialog button[value=ok]';
await p.waitForSelector(add63);
for(const name of ['波の章','港の章']){
 await click(add63);await p.type('dialog [name=title]',name);await click(ok63)
}
await click('[data-v2=arcUp]');await click('[data-v2=outlineEdit]');
const key63=await p.evaluate(()=>project().v2.arcs[0].id);
await p.select('dialog [name=arcId]',key63);await p.type('dialog [name=synopsis]','最初の灯り');await click('#episodePeak');await click(ok63);
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('[data-v2=outlineToggle]');await click('[data-v2=outlineToggle]');
await p.waitForSelector('[data-episode] img',{timeout:5000});
assert.deepEqual(await p.evaluate(()=>{const c=chapter();return [project().v2.arcs[0].title,c.v2.arcId,c.v2.synopsis,c.v2.climax]}),['港の章',key63,'最初の灯り',true]);
await p.evaluate(()=>location.hash='settings');
await p.waitForSelector('[data-v2=nativeMaster]');
const session63=await p.createCDPSession(),folder63=fs.mkdtempSync(process.env.QA_OUTPUT+'/master-out-');
await session63.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder63});
await click('[data-v2=nativeMaster]');await click('dialog button[value=ok]');
for(let i=0;i<80&&!fs.readdirSync(folder63).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const f63=folder63+'/'+fs.readdirSync(folder63).find(x=>x.endsWith('.zip'));
assert.deepEqual(await p.evaluate(async encoded=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))])),plan=await readMaster(files),ch=plan.projects[0].chapters[0],pg=ch.pages[0],s=JSON.parse(utf8d.decode(files['data.json'])).stores;
 const v=plan.projects[0].v2;return [plan.warnings,v.arcs.map(a=>a.title),v.arcs[0].id===ch.v2.arcId,ch.v2.climax,ch.v2.synopsis]
},fs.readFileSync(f63).toString('base64')),[0,['港の章','波の章'],true,true,'最初の灯り']);
await p.evaluate(()=>location.hash='project');await p.waitForSelector('[data-v2=arcRemove]');await click('[data-v2=arcRemove]');await click(ok63);
assert.deepEqual(await p.evaluate(()=>[chapter().v2.arcId,page().dialogue,page().v2.versions.filter(x=>x.image).length]),['','新稿',2]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS arc order, outline, climax, art and safe removal',f63)
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.name='灯台の原稿';const ch=makeChapter('第一夜'),pg=ch.pages[0],q=makePage('2ページ');ch.pages.push(q);z.chapters=[ch];ch.v2=extraChapter(ch);pg.v2=extraPage(pg);q.v2=extraPage(q);q.dialogue='まだ下書き';
 const proposal=(type,t,image='')=>createRecord(t,t,{type,source:'検証',image});
 const story=proposal('plot','灯台が光る');ch.v2.plot=[story];ch.v2.adopted=story.id;
 const img=practiceArt();pg.v2.versions=[proposal('text','旧稿'),proposal('text','新稿'),proposal('image','絵',img),proposal('final','完成',img)];
 for(const a of pg.v2.versions)recordAdoption(pg,ch,a.type,a.id,'正式採用');
  pg.dialogue='新稿';z.v2.arcs=[];save();location.hash='project'
});
const toggle64='[data-v2=outlineToggle]',art64='[data-v2=outlineUpload]';
await p.waitForSelector(toggle64);if(!await p.$(art64))await click(toggle64);const folder64=fs.mkdtempSync(process.env.QA_OUTPUT+'/picture-out-');
const png64=await p.evaluate(()=>practiceArt());
fs.writeFileSync(folder64+'/card.png',Buffer.from(png64.split(',')[1],'base64'));
const [choose64]=await Promise.all([p.waitForFileChooser(),click(art64)]);const dot64=await p.evaluate(()=>document.createElement('canvas').toDataURL());
fs.writeFileSync(folder64+'/first.png',Buffer.from(dot64.split(',')[1],'base64'));
await choose64.accept([folder64+'/first.png']);await p.waitForFunction(x=>chapter().v2.outlineImage===x,{timeout:6000},dot64);
const [change64]=await Promise.all([p.waitForFileChooser(),click(art64)]);await change64.accept([folder64+'/card.png']);await p.waitForFunction(x=>chapter().v2.outlineImage===x,{timeout:6000},png64);
await p.waitForSelector('[data-v2=outlineDetach]',{timeout:6000});await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(toggle64);
assert.equal(await p.evaluate(()=>chapter().v2.outlineImage),png64);assert.match(await p.$eval(toggle64,e=>e.innerText),/1\/1/);
await p.evaluate(()=>location.hash='settings');
await p.waitForSelector('[data-v2=nativeMaster]');
const session64=await p.createCDPSession();
await session64.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder64});
await click('[data-v2=nativeMaster]');await click('dialog button[value=ok]');
for(let i=0;i<80&&!fs.readdirSync(folder64).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const f64=folder64+'/'+fs.readdirSync(folder64).find(x=>x.endsWith('.zip'));
assert.deepEqual(await p.evaluate(async encoded=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))])),plan=await readMaster(files),ch=plan.projects[0].chapters[0],pg=ch.pages[0],s=JSON.parse(utf8d.decode(files['data.json'])).stores;
 return [plan.warnings,plan.images,ch.v2.outlineImage===ch.pages[0].v2.versions.find(x=>x.type==='final').image,!!ch.v2.outlineImage]
},fs.readFileSync(f64).toString('base64')),[0,3,true,true]);
await p.evaluate(()=>location.hash='project');await p.waitForSelector(toggle64);await click(toggle64);await click('[data-v2=outlineDetach]');await click('dialog button[value=ok]');
assert.deepEqual(await p.evaluate(()=>[chapter().v2.outlineImage,page().v2.versions.filter(x=>x.image).length]),['',2]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS episode picture upload, reload, archive and unlink',f64)
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.name='灯台の原稿';const ch=makeChapter('第一夜'),pg=ch.pages[0],q=makePage('2ページ');ch.pages.push(q);z.chapters=[ch];ch.v2=extraChapter(ch);pg.v2=extraPage(pg);q.v2=extraPage(q);q.dialogue='まだ下書き';
 const proposal=(type,t,image='')=>createRecord(t,t,{type,source:'検証',image});
 const story=proposal('plot','灯台が光る');ch.v2.plot=[story];ch.v2.adopted=story.id;
 const img=practiceArt();pg.v2.versions=[proposal('text','旧稿'),proposal('text','新稿'),proposal('image','絵',img),proposal('final','完成',img)];
 for(const a of pg.v2.versions)recordAdoption(pg,ch,a.type,a.id,'正式採用');
  pg.dialogue='新稿';z.v2.arcs=[];save();location.hash='project'
});
const toggle65='[data-v2=outlineToggle]',art65='[data-v2=outlineUpload]';
await p.waitForSelector(toggle65);if(!await p.$(art65))await click(toggle65);const folder65=fs.mkdtempSync(process.env.QA_OUTPUT+'/picture-out-');
const png65=await p.evaluate(()=>practiceArt());
fs.writeFileSync(folder65+'/card.png',Buffer.from(png65.split(',')[1],'base64'));
const [choose65]=await Promise.all([p.waitForFileChooser(),click(art65)]);const dot65=await p.evaluate(()=>document.createElement('canvas').toDataURL());
fs.writeFileSync(folder65+'/first.png',Buffer.from(dot65.split(',')[1],'base64'));
await choose65.accept([folder65+'/first.png']);await p.waitForFunction(x=>chapter().v2.outlineImage===x,{timeout:6000},dot65);
const [change65]=await Promise.all([p.waitForFileChooser(),click(art65)]);await change65.accept([folder65+'/card.png']);await p.waitForFunction(x=>chapter().v2.outlineImage===x,{timeout:6000},png65);
await p.waitForSelector('[data-v2=outlineDetach]',{timeout:6000});await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(toggle65);
assert.equal(await p.evaluate(()=>chapter().v2.outlineImage),png65);assert.match(await p.$eval('[data-episode]',e=>e.innerText),/灯台が光る/);
const view65='[data-v2=outlineView]',dlg65='#episodeViewer';
await click(view65);await p.waitForSelector(dlg65);await click('#episodeViewer [data-zoom]');
assert.equal(await p.$eval('#episodeViewer img',e=>e.style.width),'200%');
await click('#episodeViewer [data-zoom]');await click('#episodeViewer [data-v2=outlineOpen]');
await p.waitForSelector('.pages-list',{timeout:6000});assert.equal(await p.evaluate(()=>chapter().title),'第一夜');
await p.evaluate(()=>location.hash='project');await p.waitForSelector(toggle65);
assert.match(await p.$eval(toggle65,e=>e.innerText),/1\/1/);
await p.evaluate(()=>location.hash='settings');
await p.waitForSelector('[data-v2=nativeMaster]');
const session65=await p.createCDPSession();
await session65.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder65});
await click('[data-v2=nativeMaster]');await click('dialog button[value=ok]');
for(let i=0;i<80&&!fs.readdirSync(folder65).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const f65=folder65+'/'+fs.readdirSync(folder65).find(x=>x.endsWith('.zip'));
assert.deepEqual(await p.evaluate(async encoded=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))])),plan=await readMaster(files),ch=plan.projects[0].chapters[0],pg=ch.pages[0],s=JSON.parse(utf8d.decode(files['data.json'])).stores;
 return [plan.warnings,plan.images,ch.v2.outlineImage===ch.pages[0].v2.versions.find(x=>x.type==='final').image,!!ch.v2.outlineImage]
},fs.readFileSync(f65).toString('base64')),[0,3,true,true]);
await p.evaluate(()=>location.hash='project');await p.waitForSelector(toggle65);await click(view65);await click('#episodeViewer [data-v2=outlineDetach]');await click('dialog button[value=ok]');
assert.deepEqual(await p.evaluate(()=>[chapter().v2.outlineImage,page().v2.versions.filter(x=>x.image).length]),['',2]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS outline viewer, zoom, story fallback, navigation and detach',f65)
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.name='灯台の原稿';const c=makeChar('海','主人公');c.appearance='帽子';c.background='夜の番人';c.refs=[practiceArt()];c.v2=extraCharacter(c);z.characters=[c];z.v2.foreshadow=[createRecord('青い灯','合図',{characterIds:[c.id],characterId:c.id,status:'張った'})];save();location.hash='project'
});
const cast66='[data-v2=episodeCast]',ok66='dialog button[value=ok]';
await p.waitForSelector(cast66);await click(cast66);await click('#inCast0');await p.type('dialog input[name=role0]','案内人');await click(ok66);
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(cast66);assert.match(await p.$eval('[data-episode]',e=>e.innerText),/案内人/);
assert.deepEqual(await p.evaluate(()=>{const a=masterExchange(project());return [a.counts.ownChars,a.counts.charRefs]}),[0,0]);
await p.evaluate(()=>location.hash='settings');
await p.waitForSelector('[data-v2=nativeMaster]');
const session66=await p.createCDPSession(),folder66=fs.mkdtempSync(process.env.QA_OUTPUT+'/master-out-');
await session66.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder66});
await click('[data-v2=nativeMaster]');await click('#includeMasterCast');await click(ok66);
for(let i=0;i<80&&!fs.readdirSync(folder66).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const f66=folder66+'/'+fs.readdirSync(folder66).find(x=>x.endsWith('.zip'));
assert.deepEqual(await p.evaluate(async encoded=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))])),plan=await readMaster(files),ch=plan.projects[0].chapters[0],pg=ch.pages[0],s=JSON.parse(utf8d.decode(files['data.json'])).stores;
 const z=plan.projects[0],a=z.characters[0];
 return [plan.warnings,a.name,a.role,a.appearance,a.background,a.refs.length,ch.v2.roles[0].text,ch.v2.characters[0]===a.id,z.v2.foreshadow[0].characterId===a.id]
},fs.readFileSync(f66).toString('base64')),[0,'海','主人公','帽子','夜の番人',1,'案内人',true,true]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS local cast opt-in, portrait, dual roles and story links',f66)
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.name='灯台の原稿';const ch=makeChapter('第一夜'),pg=ch.pages[0],q=makePage('2ページ');ch.pages.push(q);z.chapters=[ch];ch.v2=extraChapter(ch);pg.v2=extraPage(pg);q.v2=extraPage(q);q.dialogue='まだ下書き';
 const proposal=(type,t,image='')=>createRecord(t,t,{type,source:'検証',image});
 const story=proposal('plot','灯台が光る');ch.v2.plot=[story];ch.v2.adopted=story.id;
 const img=practiceArt();pg.v2.versions=[proposal('text','旧稿'),proposal('text','新稿'),proposal('image','絵',img),proposal('final','完成',img)];
 for(const a of pg.v2.versions)recordAdoption(pg,ch,a.type,a.id,'正式採用');
  pg.dialogue='新稿';z.v2.arcs=[];save();location.hash='project'
});
const set67='[data-v2=episodeSize][data-xid]',add67='[data-v2=episodeSize]:not([data-xid])',ok67='dialog button[value=ok]',cancel67='dialog button[value=cancel]';
const fill67=(n,m)=>p.evaluate((a,b)=>{for(const [k,v] of [['number',a],['pages',b]]){const el=document.querySelector('dialog [name='+k+']');el.value=v;el.dispatchEvent(new Event('input'))}},n,m);
await p.waitForSelector(set67);await click(set67);await fill67(8,1);assert.equal(await p.$eval(ok67,b=>b.disabled),true);
await fill67(8,3);await click(ok67);await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(set67);assert.equal(await p.evaluate(()=>chapter().pages.length),3);
await click(set67);await fill67(8,2);assert.equal(await p.$eval('#episodeError',e=>e.textContent),'');await click(ok67);
await click(add67);await fill67(8,4);assert.match(await p.$eval('#episodeError',e=>e.textContent),/すでに/);await fill67(0,201);assert.equal(await p.$eval(ok67,e=>e.disabled),true);await fill67(0,4);await click(ok67);
assert.deepEqual(await p.evaluate(()=>project().chapters.map(c=>[c.v2.episodeNumber,c.pages.length])),[[0,4],[8,2]]);
await p.evaluate(()=>location.hash='settings');
await p.waitForSelector('[data-v2=nativeMaster]');
const session67=await p.createCDPSession(),folder67=fs.mkdtempSync(process.env.QA_OUTPUT+'/master-out-');
await session67.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder67});
await click('[data-v2=nativeMaster]');await click('dialog button[value=ok]');
for(let i=0;i<80&&!fs.readdirSync(folder67).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const f67=folder67+'/'+fs.readdirSync(folder67).find(x=>x.endsWith('.zip'));
assert.deepEqual(await p.evaluate(async encoded=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))])),plan=await readMaster(files),ch=plan.projects[0].chapters[0],pg=ch.pages[0],s=JSON.parse(utf8d.decode(files['data.json'])).stores;
 return plan.projects[0].chapters.map(c=>[c.v2.episodeNumber,c.pages.length,c.pages[0].dialogue])
},fs.readFileSync(f67).toString('base64')),[[0,4,''],[8,2,'新稿']]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS episode zero, duplicate guard and blank-only page reduction',f67)
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project(),c=makeChar('検証の灯','案内人');z.name='灯台の原稿';z.characters=[c];c.v2=extraCharacter(c);c.v2.fields['年齢']={value:'17歳',status:'locked'};
 c.v2.variants=[createRecord('冬服','',{fields:{'基本衣装':{value:'青い上着',status:'confirmed'}}})];
 c.v2.worlds=[createRecord('海の町','',{fields:{'年齢':{value:'18歳',status:'confirmed'}}})];cid=c.id;save();location.hash='settings'
});
const ok68='dialog button[value=ok]';
await p.waitForSelector('[data-v2=nativeMaster]');
const session68=await p.createCDPSession(),folder68=fs.mkdtempSync(process.env.QA_OUTPUT+'/master-out-');
await session68.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder68});
await click('[data-v2=nativeMaster]');await click('#includeSnapshot');await click(ok68);
for(let i=0;i<80&&!fs.readdirSync(folder68).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const f68=folder68+'/'+fs.readdirSync(folder68).find(x=>x.endsWith('.zip'));
const [choose68]=await Promise.all([p.waitForFileChooser(),click('[data-v2=pickMasterSnapshot]')]);await choose68.accept([f68]);
await p.waitForSelector('dialog [name=snapshot]',{timeout:5000});await click(ok68);
await p.waitForSelector('dialog [name=row0]',{timeout:5000});await click(ok68);
await p.waitForFunction(()=>project().characters.length===2,{timeout:6000});await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('[data-v2=pickMasterSnapshot]');
assert.deepEqual(await p.evaluate(()=>{const [a,b]=project().characters,v=b.v2;return [a.id!==b.id,v.fields['年齢'].status,v.variants[0].fields['基本衣装'].value,v.worlds[0].fields['年齢'].value,b.refs.length]}),[true,'locked','青い上着','18歳',0]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS snapshot ZIP, duplicate isolation, lock, variant and world',f68)
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.name='灯台の原稿';Object.assign(z.v2,{cover:practiceArt(),phase:'休止中',theme:'灯台の守り人',direction:'海の物語',structure:'全三話',art:'青色の線で作画',next:'灯りの確認'});save();location.hash='home'
});
const id69=await p.evaluate(()=>project().id),shelf69='[data-v2=shelfOpen][data-xid="'+id69+'"]';
await p.waitForSelector(shelf69);await p.waitForSelector(shelf69+' img');await click('[data-v2=shelfMode][data-kind=list]');assert.equal(await p.$(shelf69+' img'),null);
await click(shelf69);await p.waitForSelector('[data-v2=coverClear]');await p.evaluate(()=>location.hash='settings');
await p.waitForSelector('[data-v2=nativeMaster]');
const session69=await p.createCDPSession(),folder69=fs.mkdtempSync(process.env.QA_OUTPUT+'/master-out-');
await session69.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder69});
await click('[data-v2=nativeMaster]');await click('dialog button[value=ok]');
for(let i=0;i<80&&!fs.readdirSync(folder69).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const f69=folder69+'/'+fs.readdirSync(folder69).find(x=>x.endsWith('.zip'));
assert.deepEqual(await p.evaluate(async encoded=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))])),plan=await readMaster(files),ch=plan.projects[0].chapters[0],pg=ch.pages[0],s=JSON.parse(utf8d.decode(files['data.json'])).stores;
 const v=plan.projects[0].v2;return [v.structure,v.art,v.phase,v.cover===practiceArt(),s.works[0].longPlan,s.works[0].drawingGuide]
},fs.readFileSync(f69).toString('base64')),['全三話','青色の線で作画','休止中',true,'全三話','青色の線で作画']);
await p.evaluate(()=>location.hash='project');await p.waitForSelector('[data-v2=coverClear]');await click('[data-v2=coverClear]');await click('dialog button[value=ok]');assert.equal(await p.evaluate(()=>project().v2.cover),'');
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS project shelf, cover and native long plan and guide',f69)
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.name='灯台の原稿';const ch=makeChapter('第一夜'),pg=ch.pages[0],q=makePage('2ページ');ch.pages.push(q);z.chapters=[ch];ch.v2=extraChapter(ch);pg.v2=extraPage(pg);q.v2=extraPage(q);q.dialogue='まだ下書き';
 const proposal=(type,t,image='')=>createRecord(t,t,{type,source:'検証',image});
 const story=proposal('plot','灯台が光る');ch.v2.plot=[story];ch.v2.adopted=story.id;
 const img=practiceArt();pg.v2.versions=[proposal('text','旧稿'),proposal('text','新稿'),proposal('image','絵',img),proposal('final','完成',img)];
 for(const a of pg.v2.versions)recordAdoption(pg,ch,a.type,a.id,'正式採用');
 pg.dialogue='新稿';z.v2.art='予備指示';pg.v2.drawRefs=[createRecord('参考画像','背景の灯台',{image:img})];save();location.hash='versions'
});
await p.waitForSelector('[data-v2=verType][data-kind=final]');await click('[data-v2=verType][data-kind=final]');
await p.waitForSelector('[data-v2=drawScope]');await click('[data-v2=drawMode][data-kind=color]');await click('[data-v2=drawScope]');await click('[data-v2=drawMode][data-kind=mono]');await click('[data-v2=drawToggle][data-kind=text]');
assert.deepEqual(await p.evaluate(()=>{const d=drawingPacket();return [project().v2.finish,page().v2.finish,d.images.length,d.body.includes('新稿'),d.body.includes('背景の灯台'),d.body.includes('予備指示'),d.body.includes('白黒の漫画')]}),['color','mono',2,false,true,false,true]);
await click('[data-v2=drawToggle][data-kind=text]');
const session70=await p.createCDPSession(),folder70=fs.mkdtempSync(process.env.QA_OUTPUT+'/master-out-');
await session70.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder70});
await click('[data-v2=drawZip]');
for(let i=0;i<80&&!fs.readdirSync(folder70).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const zip70=folder70+'/'+fs.readdirSync(folder70).find(x=>x.endsWith('.zip'));
assert.deepEqual(await p.evaluate(async b=>{const z=await zipRead(new Blob([Uint8Array.from(atob(b),x=>x.charCodeAt(0))]));return [Object.keys(z).length,utf8d.decode(z['指示.txt'])===drawingPacket().body]},fs.readFileSync(zip70).toString('base64')),[3,true]);
await p.evaluate(()=>location.hash='settings');await p.waitForSelector('[data-v2=nativeMaster]');
const session71=await p.createCDPSession(),folder71=fs.mkdtempSync(process.env.QA_OUTPUT+'/master-out-');
await session71.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder71});
await click('[data-v2=nativeMaster]');await click('dialog button[value=ok]');
for(let i=0;i<80&&!fs.readdirSync(folder71).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const f71=folder71+'/'+fs.readdirSync(folder71).find(x=>x.endsWith('.zip'));
assert.deepEqual(await p.evaluate(async encoded=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))])),plan=await readMaster(files),ch=plan.projects[0].chapters[0],pg=ch.pages[0],s=JSON.parse(utf8d.decode(files['data.json'])).stores;
 return [plan.projects[0].v2.finish,pg.v2.finish,pg.v2.drawRefs[0].text,pg.v2.drawRefs[0].image===practiceArt(),ch.pages[1].v2.finish]
},fs.readFileSync(f71).toString('base64')),['color','mono','背景の灯台',true,'']);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS drawing packet, color override, omissions, image, reference and native ZIP',f71)
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.name='灯台の原稿';const ch=makeChapter('第一夜'),pg=ch.pages[0],q=makePage('2ページ');ch.pages.push(q);z.chapters=[ch];ch.v2=extraChapter(ch);pg.v2=extraPage(pg);q.v2=extraPage(q);q.dialogue='まだ下書き';
 const proposal=(type,t,image='')=>createRecord(t,t,{type,source:'検証',image});
 const story=proposal('plot','灯台が光る');ch.v2.plot=[story];ch.v2.adopted=story.id;
 const img=practiceArt();pg.v2.versions=[proposal('text','旧稿'),proposal('text','新稿'),proposal('image','絵',img),proposal('final','完成',img)];
 for(const a of pg.v2.versions)recordAdoption(pg,ch,a.type,a.id,'正式採用');
 pg.dialogue='編集中の台詞';z.v2.memory=[createRecord('未承認','非公開メモ')];save();location.hash='requests'
});
await p.waitForSelector('[data-v2=requestNew]');await click('[data-v2=requestNew]');await p.select('#briefType','textname');await p.select('dialog select[name=source]','ChatGPT');await click('dialog button[value=ok]');await p.waitForSelector('#briefBody');
assert.deepEqual(await p.$eval('#briefBody',x=>['新稿','灯台が光る','kind: textname','page: 1','sourceAI: ChatGPT','baseVersionId: ms_','非公開メモ','編集中の台詞','まだ下書き','旧稿'].map(t=>x.value.includes(t))),[true,true,true,true,true,true,false,false,false,false]);
await p.evaluate(()=>[...document.querySelectorAll('[data-brief]')].find(x=>x.parentElement.textContent.includes('ストーリー')).click());assert.equal(await p.$eval('#briefBody',x=>x.value.includes('灯台が光る')),false);
await p.$eval('#briefBody',x=>{x.value+='手動追記';x.dispatchEvent(new Event('input'))});await p.select('#briefModel','Claude');
assert.equal(await p.$eval('#briefBody',x=>x.value.endsWith('手動追記')),true);
await click('dialog button[value=ok]');await p.waitForSelector('[data-v2=briefEdit]');await p.reload();await p.waitForSelector('[data-v2=briefEdit]');await click('[data-v2=briefEdit]');
assert.equal(await p.$eval('#briefBody',x=>x.value.endsWith('手動追記')),true);await click('dialog button[value=ok]');
await click('[data-v2=requestNew]');await p.select('#briefType','namecheck');await p.select('dialog select[name=source]','Gemini');await click('dialog button[value=ok]');await p.waitForSelector('#reviewBody');assert.equal(await p.$eval('#reviewModel',x=>x.value),'Gemini');await click('dialog button[value=ok]');
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS request builder, adopted-only, exclusions, edit, reload and review')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.name='灯台の原稿';const ch=makeChapter('第一夜'),pg=ch.pages[0],q=makePage('2ページ');ch.pages.push(q);z.chapters=[ch];ch.v2=extraChapter(ch);pg.v2=extraPage(pg);q.v2=extraPage(q);q.dialogue='まだ下書き';
 const proposal=(type,t,image='')=>createRecord(t,t,{type,source:'検証',image});
 const story=proposal('plot','灯台が光る');ch.v2.plot=[story];ch.v2.adopted=story.id;
 const img=practiceArt();pg.v2.versions=[proposal('text','旧稿'),proposal('text','新稿'),proposal('image','絵',img),proposal('final','完成',img)];
 for(const a of pg.v2.versions)recordAdoption(pg,ch,a.type,a.id,'正式採用');
 pg.dialogue='編集中の台詞';z.v2.memory=[createRecord('未承認','非公開メモ')];save();location.hash='requests'
});
await p.waitForSelector('[data-v2=requestNew]');await click('[data-v2=requestNew]');await p.select('#briefType','textname');await p.select('dialog select[name=source]','ChatGPT');await click('dialog button[value=ok]');await p.waitForSelector('#briefBody');
assert.deepEqual(await p.$eval('#briefBody',x=>['新稿','灯台が光る','kind: textname','page: 1','sourceAI: ChatGPT','baseVersionId: ms_','非公開メモ','編集中の台詞','まだ下書き','旧稿'].map(t=>x.value.includes(t))),[true,true,true,true,true,true,false,false,false,false]);
await p.$eval('#briefBody',x=>{x.value='手動の第一稿';x.dispatchEvent(new Event('input'))});await click('dialog button[value=ok]');await p.waitForSelector('[data-v2=briefEdit]');
await p.evaluate(()=>{window.savedClipboard72=Object.getOwnPropertyDescriptor(navigator,'clipboard');Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async s=>window.fake72=s}})});
await click('[data-v2=copyRecord][data-kind=requests]');await p.waitForSelector('[data-v2=briefSent]');
await p.evaluate(()=>{if(window.savedClipboard72)Object.defineProperty(navigator,'clipboard',window.savedClipboard72);else delete navigator.clipboard});
await click('[data-v2=briefEdit]');await p.$eval('#briefBody',x=>{x.value='手動の第二稿';x.dispatchEvent(new Event('input'))});await click('dialog button[value=ok]');
assert.deepEqual(await p.evaluate(()=>[window.fake72,project().v2.requests[0].text,masterExchange(project()).counts.requests]),['手動の第一稿','手動の第二稿',0]);
await p.evaluate(()=>location.hash='settings');await p.waitForSelector('[data-v2=nativeMaster]');
const session72=await p.createCDPSession(),folder72=fs.mkdtempSync(process.env.QA_OUTPUT+'/master-out-');
await session72.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder72});
await click('[data-v2=nativeMaster]');await click('#includeBriefs');await click('dialog button[value=ok]');
for(let i=0;i<80&&!fs.readdirSync(folder72).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const f72=folder72+'/'+fs.readdirSync(folder72).find(x=>x.endsWith('.zip'));
assert.deepEqual(await p.evaluate(async encoded=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))])),plan=await readMaster(files),ch=plan.projects[0].chapters[0],pg=ch.pages[0],s=JSON.parse(utf8d.decode(files['data.json'])).stores;
 const r=plan.projects[0].v2.requests[0];return [r.text,r.sentText,r.pageId===pg.id,r.chapterId===ch.id,r.source]
},fs.readFileSync(f72).toString('base64')),['手動の第二稿','手動の第一稿',true,true,'ChatGPT']);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS brief exchange, opt-in, copied text and independent revision',f72)
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.name='灯台の原稿';const ch=makeChapter('第一夜'),pg=ch.pages[0],q=makePage('2ページ');ch.pages.push(q);z.chapters=[ch];ch.v2=extraChapter(ch);pg.v2=extraPage(pg);q.v2=extraPage(q);q.dialogue='まだ下書き';
 const proposal=(type,t,image='')=>createRecord(t,t,{type,source:'検証',image});
 const story=proposal('plot','灯台が光る');ch.v2.plot=[story];ch.v2.adopted=story.id;
 const img=practiceArt();pg.v2.versions=[proposal('text','旧稿'),proposal('text','新稿'),proposal('image','絵',img),proposal('final','完成',img)];
 for(const a of pg.v2.versions)recordAdoption(pg,ch,a.type,a.id,'正式採用');
 pg.dialogue='編集中の台詞';z.v2.memory=[createRecord('未承認','非公開メモ')];save();location.hash='requests'
});
await p.waitForSelector('[data-v2=requestNew]');await click('[data-v2=requestNew]');await p.select('#briefType','textname');await p.select('dialog select[name=source]','ChatGPT');await click('dialog button[value=ok]');await p.waitForSelector('#briefBody');
assert.deepEqual(await p.$eval('#briefBody',x=>['新稿','灯台が光る','kind: textname','page: 1','sourceAI: ChatGPT','baseVersionId: ms_','非公開メモ','編集中の台詞','まだ下書き','旧稿'].map(t=>x.value.includes(t))),[true,true,true,true,true,true,false,false,false,false]);
await click('dialog button[value=ok]');await p.waitForSelector('[data-v2=briefAnswer]');
const open73=async()=>{await click('[data-v2=briefAnswer]');await p.waitForSelector('#briefAnswer')};
const fill73=async s=>p.$eval('#briefAnswer',(x,t)=>{x.value=t;x.dispatchEvent(new Event('input'));return x.closest('dialog').querySelector('button[value=ok]').disabled},s);
const hdr73=await p.evaluate(()=>{const r=project().v2.requests[0];return briefHeader(project(),chapter(),page(),r.type,'Gemini',r.id)});
const msg73=hdr73+'\n候補Aの台詞\n'+hdr73.replace('page: 1','page: 2')+'\n候補Bの台詞';
await open73();assert.equal(await fill73(msg73.replace('workId: work_','workId: wrong_')),true);assert.equal(await fill73(msg73),false);await click('dialog button[value=ok]');await p.select('dialog select[name=route]','each');await click('dialog button[value=ok]');await click('dialog button[value=ok]');
await p.waitForFunction(()=>project().v2.requests[0].status==='回答あり');await p.reload();await p.waitForSelector('[data-v2=briefAnswer]');
assert.deepEqual(await p.evaluate(()=>[...chapter().pages.map(x=>x.v2.versions[0].text),page().v2.versions.find(x=>x.id===page().v2.adopted.text).text,project().v2.inbox[0].status]),['候補Aの台詞','候補Bの台詞','新稿','registered']);
await open73();assert.equal(await fill73(msg73),true);assert.equal(await fill73('見出しなしの案'),false);await click('dialog button[value=ok]');await click('dialog button[value=ok]');assert.equal(await p.evaluate(()=>page().v2.versions[0].text),'見出しなしの案');
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS reply routing, headers, duplicate, wrong work, split, plain, adoption unchanged')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.v2.library=Array.from({length:203},(_,i)=>createRecord('記録'+i,'トウダイ 海図'));chapter().v2.plot=[createRecord('章の下書き','試験小説')];save();location.hash='library'
});
await p.waitForSelector('#libraryWork');await p.select('#libraryWork',await p.evaluate(()=>project().id));
const query74=async s=>p.$eval('#libraryQuery',(x,t)=>{x.value=t;x.dispatchEvent(new Event('input'))},s);
await query74('試験小説');assert.equal(await p.$$eval('#libraryRows article',xs=>xs.length),1);
await query74('とうだい 海図');for(let i=0;i<4;i++)await click('[data-shift="1"]');
assert.equal(await p.$$eval('#libraryRows article',a=>a.length),3);
await click('[data-v2=libAdd]');await p.select('dialog select[name=owner]','_loose');await p.$eval('dialog textarea[name=text]',x=>x.value='海岸の覚書\n光の強さ');await click('dialog button[value=ok]');await p.waitForSelector('[data-v2=libSorted]');await click('[data-v2=libSorted]');await p.reload();await p.waitForSelector('#libraryWork');await p.select('#libraryWork','_loose');await click('[data-order=done]');assert.deepEqual(await p.evaluate(()=>[state.v2.looseDocs[0].title,state.v2.looseDocs[0].status]),['海岸の覚書','整理済み']);
await click('[data-v2=libEdit]');await p.select('dialog select[name=owner]',await p.evaluate(()=>project().id));await p.select('dialog select[name=status]','pending');await click('dialog button[value=ok]');await p.waitForSelector('[data-v2=inboxFilter]');
assert.deepEqual(await p.evaluate(()=>[state.v2.looseDocs.length,project().v2.inbox[0].text]),[0,'海岸の覚書\n光の強さ']);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS library scope, 203 matches, kana, unassigned, sort and inbox')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.name='灯台の原稿';z.v2.library=[createRecord('検証用の海辺','検証用の海辺\nとうだいの記録',{status:'整理済み',memo:'赤い灯台',source:'自分'})];state.v2.looseDocs=[createRecord('作品未定のメモ','海沿い',{status:'未整理',source:'自分'})];save();location.hash='settings'
});await p.waitForSelector('[data-v2=nativeMaster]');
assert.deepEqual(await p.evaluate(()=>[[false,false],[false,true],[true,false],[true,true]].map(flags=>masterExchange(project(),false,false,false,...flags).counts.sources)),[0,1,1,2]);
const session75=await p.createCDPSession(),folder75=fs.mkdtempSync(process.env.QA_OUTPUT+'/master-out-');
await session75.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder75});
await click('[data-v2=nativeMaster]');await click('#includeLibrary');await click('#includeLoose');await click('dialog button[value=ok]');
for(let i=0;i<80&&!fs.readdirSync(folder75).some(x=>x.endsWith('.zip'));i++)await new Promise(r=>setTimeout(r,100));
const f75=folder75+'/'+fs.readdirSync(folder75).find(x=>x.endsWith('.zip'));
assert.deepEqual(await p.evaluate(async encoded=>{
 const files=await zipRead(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))])),plan=await readMaster(files),ch=plan.projects[0].chapters[0],pg=ch.pages[0],s=JSON.parse(utf8d.decode(files['data.json'])).stores;
 const r=plan.projects[0].v2.library[0];return [r.title,r.memo,r.source,r.status,plan.looseDocs[0].text]
},fs.readFileSync(f75).toString('base64')),['検証用の海辺','赤い灯台','自分','整理済み','海沿い']);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS reference exchange, project and loose scopes, notes and status',f75)
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.name='灯台の原稿';const ch=makeChapter('第一夜'),pg=ch.pages[0],q=makePage('2ページ');ch.pages.push(q);z.chapters=[ch];ch.v2=extraChapter(ch);pg.v2=extraPage(pg);q.v2=extraPage(q);q.dialogue='まだ下書き';
 const proposal=(type,t,image='')=>createRecord(t,t,{type,source:'検証',image});
 const story=proposal('plot','灯台が光る');ch.v2.plot=[story];ch.v2.adopted=story.id;
 const img=practiceArt();pg.v2.versions=[proposal('text','旧稿'),proposal('text','新稿'),proposal('image','絵',img),proposal('final','完成',img)];
 for(const a of pg.v2.versions)recordAdoption(pg,ch,a.type,a.id,'正式採用');
 z.name='海辺の窓口76';save();location.hash='inbox'
});
await p.waitForSelector('[data-v2=inboxPaste]');await click('[data-v2=inboxPaste]');
const block76=(n,ai,body)=>['---','schemaVersion: 1','作品: 海辺の窓口76','話: 1','page: '+n,'kind: textname','sourceAI: '+ai,'---',body].join('\n'),input76=[block76(1,'Claude','別案の台詞'),block76(2,'Gemini','夜明けの台詞'),block76(99,'ChatGPT','範囲外')].join('\n\n');
await p.$eval('dialog textarea[name=text]',(x,t)=>x.value=t,input76);await click('dialog button[value=ok]');await p.waitForSelector('[data-v2=fileTargets]');
assert.deepEqual(await p.evaluate(()=>[project().v2.inbox.length,batchTargets().length]),[3,2]);
assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await click('[data-v2=fileTargets]');await click('dialog button[value=cancel]');assert.equal(await p.$eval('dialog',d=>d.open),false);assert.equal(await p.evaluate(()=>batchTargets().length),2);
await click('[data-v2=fileTargets]');await click('dialog button[value=ok]');await p.waitForFunction(()=>batchTargets().length===0);await p.reload();await p.waitForSelector('[data-v2=inboxPaste]');
assert.deepEqual(await p.evaluate(()=>[...chapter().pages.map(x=>[x.v2.versions[0].text,x.v2.versions[0].source]),project().v2.inbox.filter(x=>x.status==='pending').length,page().v2.versions.find(x=>x.id===page().v2.adopted.text).text]),[['別案の台詞','Claude'],['夜明けの台詞','Gemini'],1,'新稿']);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS bulk routing, cancel, unresolved, per-page sources and no adoption')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project(),c=makeChar('試験役');c.v2=extraCharacter(c);c.v2.tags=['赤','緋'];z.characters=[c];const other=makeProject('隔離用78');other.v2=extraProject(other);other.v2.assets=[createRecord('別の作品','',{tags:['赤']})];state.projects.push(other);z.v2.assets=[createRecord('試験用の絵','',{image:practiceArt(),tags:['赤','背景']})];save();location.hash='settings'
});
const tag78=(a,n)=>'[data-v2='+a+'][data-xid="'+n+'"]';
await p.waitForSelector(tag78('tagJump','赤'));await click(tag78('tagJump','赤'));await p.waitForSelector('#rosterTag');assert.equal(await p.$eval('#rosterTag',x=>x.value),'赤');
await p.evaluate(()=>location.hash='settings');await p.waitForSelector(tag78('tagRename','赤'));await click(tag78('tagRename','赤'));await p.$eval('dialog input[name=label]',x=>x.value='緋');await click('dialog button[value=ok]');await click('dialog button[value=ok]');
await p.waitForFunction(()=>!tagGroups(project()).has('赤'));await click(tag78('tagDrop','緋'));await click('dialog button[value=cancel]');assert.equal(await p.evaluate(()=>tagGroups(project()).get('緋').assets.length),1);
await click(tag78('tagDrop','緋'));await click('dialog button[value=ok]');await p.reload();await p.waitForSelector(tag78('tagJump','背景'));
assert.deepEqual(await p.evaluate(()=>[project().characters[0].v2.tags,project().v2.assets[0].tags,!!project().v2.assets[0].image,state.projects.at(-1).v2.assets[0].tags]),[[],['背景'],true,['赤']]);await click(tag78('tagJump','背景'));await p.waitForSelector('#matTag');assert.equal(await p.$eval('#matTag',x=>x.value),'背景');
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS tag jump, merge, cancellation, detach, retained images and cross-work isolation')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 project().v2.assets=[createRecord('試験素材','',{category:'三面図',image:practiceArt()})];save();location.hash='settings'
});
const cat79=(a,n)=>'[data-v2='+a+'][data-xid="'+n+'"]';
await p.waitForSelector('#categoryManager');await click('#categoryManager summary');assert.equal(await p.$(cat79('dropCategory','その他')),null);
await click(cat79('dropCategory','三面図'));await click('dialog button[value=cancel]');assert(await p.evaluate(()=>categoryOptions().includes('三面図')));
await click(cat79('dropCategory','三面図'));await click('dialog button[value=ok]');await p.waitForSelector(cat79('restoreCategory','三面図'));await p.reload();await p.waitForSelector('#categoryManager');
assert.deepEqual(await p.evaluate(()=>[categoryOptions().includes('三面図'),project().v2.assets[0].category,!!project().v2.assets[0].image]),[false,'三面図',true]);
await p.evaluate(()=>location.hash='assets');await p.waitForSelector('#matCategory');assert(await p.$eval('#matCategory',x=>Array.from(x.options).some(o=>o.value==='三面図')));await p.evaluate(()=>location.hash='settings');await p.waitForSelector('#categoryManager');await click('#categoryManager summary');await click(cat79('restoreCategory','三面図'));await p.waitForSelector(cat79('dropCategory','三面図'));
await click('[data-v2=addCategory]');await p.$eval('dialog input[name=value]',x=>x.value='校内');await click('dialog button[value=ok]');await p.waitForSelector(cat79('dropCategory','校内'));await click(cat79('dropCategory','校内'));await click('dialog button[value=ok]');await p.waitForFunction(()=>!categoryOptions().includes('校内')&&categoryOptions().includes('三面図'));
await p.evaluate(async()=>{const z=project(),c=makeChar('残す');c.v2=extraCharacter(c);z.characters=[c];Object.assign(z.v2.assets[0],{links:[c.id,'gone'],official:['gone'],promptIds:['lost']});z.v2.assets.push(createRecord('壊れた画像','',{image:'data:image/png;base64,AAAA'}));await flush()});
const scan79=async()=>{await click('[data-v2=inspectMedia]');await p.waitForSelector('#repairMedia');assert.match(await p.$eval('#dialogContent',x=>x.textContent),/リンク切れ 3項目 ／ 読めない画像 1件/)};
await scan79();await click('dialog button[value=ok]');await scan79();await click('#repairMedia');await click('dialog button[value=ok]');await click('dialog button[value=ok]');await p.waitForFunction(()=>project().v2.assets[0].links.length===1);await p.reload();await p.waitForSelector('#categoryManager');
assert.deepEqual(await p.evaluate(async()=>{const z=project(),r=await inspectMedia(z);return [r.changes.length,r.broken,z.v2.assets[0].links[0]===z.characters[0].id]}),[0,['壊れた画像'],true]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS categories hide, cancel, restore, custom removal and searchable retained labels plus opt-in link repair and corrupt image retention')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 project().name='灯台の原稿';save();location.hash='settings'
});
await p.waitForSelector('[data-v2=nativeMaster]');
const d80=(process.env.CHAR_ZIP_ROOT||'audit3')+'/exchange/char46/export76/',f80=d80+fs.readdirSync(d80).find(x=>x.endsWith('.zip'));
const [choose80]=await Promise.all([p.waitForFileChooser(),p.click('[data-v2=importMaster]')]);await choose80.accept([f80]);await p.waitForSelector('dialog select[name=master0]');await click('dialog button[value=ok]');await p.waitForFunction(()=>!document.querySelector('dialog[open]'));await p.reload();await p.waitForSelector('[data-v2=nativeMaster]');
const check80=await p.evaluate(async()=>{
 const z=state.projects.at(-1);if(!z)return 'missing';
 const route=z=>z.v2.inbox.filter(r=>r.status==='pending').map(r=>{const a=routeAnswer(r);return [a?.p===z,a?.text,r.source,a?.ch.pages.indexOf(a.pg)]}).sort((a,b)=>a[3]-b[3]);
 const first=route(z),off=masterExchange(z).counts.sources,out=masterExchange(z,false,false,false,false,false,true);
 const files=await zipRead(out.blob),plan=await readMaster(files),copy=plan.projects[0];state.projects.push(copy);
 const second=route(copy),filed=copy.v2.inbox.filter(r=>r.status==='registered').length;
 state.projects.pop();
 return [first,off,second,filed,copy.v2.inbox.every(x=>z.v2.inbox.some(y=>y.text===x.text))]
});
const wanted80=[[true,'別案の台詞','Claude',0],[true,'夜明けの台詞','Gemini',1]];
assert.deepEqual(check80,[wanted80,0,wanted80,2,true]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS pending inbox native, homonym, two pages, filed and pending round trip')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 project().v2.inbox=[];inboxFilter='pending';save();location.hash='inbox';
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:{readText:async()=>{throw Error('denied')}}})
});
await p.waitForSelector('[data-v2=inboxClipboard]');await click('[data-v2=inboxClipboard]');await p.waitForSelector('dialog textarea[name=text]');await click('dialog button[value=cancel]');assert.equal(await p.evaluate(()=>project().v2.inbox.length),0);
const txt81='見出し\n\n<試験>&原文\n'+'長い文章'.repeat(140);
await p.evaluate(t=>navigator.clipboard.readText=async()=>t,txt81);
await click('[data-v2=inboxClipboard]');await p.waitForSelector('[data-v2=inboxRead]');await click('[data-v2=inboxRead]');assert.equal(await p.$eval('#answerFull',x=>x.textContent),txt81);await click('dialog button[value=ok]');
const del81='[data-v2=inboxTrash][data-kind=inbox]';await click(del81);await click('dialog button[value=cancel]');await click(del81);await click('dialog button[value=ok]');await p.waitForFunction(()=>!project().v2.inbox.length);
await p.evaluate(()=>location.hash='settings');await p.waitForSelector('[data-v2=restoreTrash]');await p.evaluate(()=>window.restored81=state.v2.trash[0].id);await click('[data-v2=restoreTrash]');await p.waitForFunction(()=>project().v2.inbox.length===1&&!Array.from(document.querySelectorAll('[data-v2=restoreTrash]')).some(x=>x.dataset.xid===window.restored81));await p.reload();await p.waitForSelector('[data-v2=nativeMaster]');assert.deepEqual(await p.evaluate(()=>project().v2.inbox.map(x=>[x.status,x.text])),[['pending',txt81]]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS clipboard permission fallback, plain text, cancel, trash and restore')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=makeProject('同名の作品');project().name=z.name;z.chapters.push(makeChapter('二話目'));state.projects.push(z);hydrate();save();location.hash='home'
});
await p.waitForSelector('[data-v2=shelfOpen]');
const [first82,second82]=await p.evaluate(()=>[project().id,state.projects.at(-1).id]);
const task82=x=>'[data-v2=shelf'+x+'][data-xid="'+second82+'"]';
const open82=async()=>{const summary=task82('Open')+' + details summary';await p.waitForSelector(summary);if(!await p.$eval(summary,x=>x.closest('details').open))await click(summary)};
await open82();await click(task82('Rename'));await p.$eval('dialog input[name=value]',x=>x.value='二番の原稿');await click('dialog button[value=ok]');await p.waitForFunction(()=>state.projects.at(-1).name==='二番の原稿');
assert.deepEqual(await p.evaluate(()=>[project().id,project().name]),[first82,'同名の作品']);
const s82=await p.createCDPSession(),out82=fs.mkdtempSync(process.env.QA_OUTPUT+'/shelf-');
await s82.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:out82});await open82();await click(task82('Backup'));
for(let i=0;i<80&&!fs.readdirSync(out82).some(x=>x.endsWith('.json'));i++)await new Promise(r=>setTimeout(r,100));
assert.equal(JSON.parse(fs.readFileSync(out82+'/'+fs.readdirSync(out82).find(x=>x.endsWith('.json')))).project.id,second82);
await click(task82('Trash'));await click('dialog button[value=cancel]');await click(task82('Art'));await p.select('dialog select[name=chapter]','1');await click('dialog button[value=ok]');await p.waitForSelector('#guideLimit');assert.deepEqual(await p.evaluate(()=>[project().id,chapter().title]),[second82,'二話目']);await click('dialog button[value=cancel]');
await open82();await click(task82('Trash'));await click('dialog button[value=ok]');await p.waitForFunction(k=>!state.projects.some(z=>z.id===k),{},second82);await p.evaluate(()=>location.hash='settings');await p.waitForSelector('[data-v2=restoreTrash]');await click('[data-v2=restoreTrash]');await p.waitForFunction(k=>state.projects.some(z=>z.id===k),{},second82);assert(await p.evaluate(k=>state.projects.some(z=>z.id===k),first82));
await p.evaluate(k=>masterSelect(state.projects.find(z=>z.id===k)),first82);await p.waitForSelector('[data-v2=shelfOpen]');await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS shelf menu duplicate names, selected download, chapter export, trash and restore')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project();z.characters=['星','月'].map(n=>{const c=makeChar(n);c.v2=extraCharacter(c);return c});
 const [a,b]=z.characters;cid=a.id;z.v2.assets=[];
 a.refs=[practiceArt()];a.v2.refInfo=[createRecord('青空共有83','',{links:[a.id,b.id],official:[a.id]})];save();location.hash='cast'
});
await p.waitForSelector('[data-action=deleteChar]');await click('[data-action=deleteChar]');await click('dialog button[value=cancel]');assert.equal(await p.evaluate(()=>project().v2.assets.length),0);
await click('[data-action=deleteChar]');await click('dialog button[value=ok]');await p.waitForFunction(()=>project().characters.length===1);await p.reload();await p.waitForSelector('[data-action=deleteChar]');
assert.deepEqual(await p.evaluate(()=>[character().name,briefPictures(character()).length,materialRecords().length]),['月',1,1]);
await p.evaluate(()=>location.hash='settings');await p.waitForSelector('[data-v2=restoreTrash]');await click('[data-v2=restoreTrash]');await p.waitForFunction(()=>project().characters.length===2);await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('[data-v2=nativeProject]');
assert.deepEqual(await p.evaluate(async()=>{
 const z=project(),files=await zipRead(await nativePersonZip(z.characters[0],true)),s=JSON.parse(utf8d.decode(files['data.json'])).stores;
 return [materialRecords().length,s.assets.length,s.assets[0].name,s.asset_links.filter(x=>x.targetType==='character').length,z.characters.map(c=>[c.name,briefPictures(c)[0]?.isOfficial])]
}),[1,1,'青空共有83',2,[['月',false],['星',true]]]);
await p.evaluate(()=>{const z=project(),[b,a]=z.characters;cid=a.id;a.refs.push(practiceArt());a.v2.refInfo.push(createRecord('参照のみ外す','',{links:[a.id,b.id],official:[b.id]}));location.hash='cast'});
const remove83='[data-action=removeRef][data-index="1"]';
await p.waitForSelector(remove83);await click(remove83);await click('dialog button[value=ok]');await p.waitForFunction(()=>!document.querySelector('[data-action=removeRef][data-index="1"]'));await p.reload();await p.waitForSelector('[data-action=deleteChar]');
assert.deepEqual(await p.evaluate(()=>{const r=materialRecords().find(a=>a.title==='参照のみ外す'),b=project().characters[0];return [materialRecords().length,r.links.length,r.links[0]===b.id,r.official.includes(b.id)]}),[2,1,true,true]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS shared reference survives owner removal, cancellation, restore and native export')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
await p.evaluate(()=>{
 const z=project(),v=z.v2;z.characters=[makeChar('検証')];hydrate();const image=practiceArt();v.assets=['空一','空二'].map(title=>createRecord(title,'',{image,category:'背景',links:[z.characters[0].id]}));v.prompts=[createRecord('夜の駅','夜')];save();location.hash='prompts'
});
const edit85='#promptList [data-v2=editPrompt]',ok85='dialog button[value=ok]';
await p.waitForSelector(edit85);await click(edit85);await click('#prLibrary0 summary');await click('#prLibrary0 [data-prasset="1"]');await click('#prLibrary0 button');await click(ok85);await p.waitForFunction(()=>project().v2.prompts[0].pictures?.length===1);await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(edit85);
const id85=await p.evaluate(()=>project().v2.assets[1].id);
const asset85='[data-v2=editAsset][data-xid="'+id85+'"]';await p.evaluate(()=>location.hash='assets');await p.waitForSelector(asset85);await click(asset85);assert.equal(await p.$eval('#matPrompt0',el=>el.checked),true);assert.equal(await p.$eval('#matUse0',el=>el.value),'参考画像');
await p.$eval('dialog input[name=title]',el=>el.value='月明かり');await p.select('#matUse0','両方');await click(ok85);await p.waitForFunction(()=>project().v2.prompts[0].pictures.length===2);await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(asset85);
assert.deepEqual(await p.evaluate(async()=>{
 const z=project(),f=await zipRead(await nativePersonZip(z.characters[0],true)),s=JSON.parse(utf8d.decode(f['data.json'])).stores;
 const source=z.id,copy=makeProject('再読込');state.projects.push(copy);state.active=copy.id;hydrate();
 let restored;
 try{
  const plan=await prepareCharacterArchive(f);plan.apply({includePrompts:'yes'});
  const m=materialRecords().find(x=>x.title==='月明かり'),pics=copy.v2.prompts[0].pictures;
  restored=[pics.length,pics.every(x=>x.materialId===m.id),m.id!==z.v2.assets[1].id]
 }finally{state.projects.pop();state.active=source}
 const rows=s.asset_links.filter(a=>a.targetType==='prompt');
 return [restored,s.assets.length,rows.map(a=>[s.assets.find(x=>x.id===a.assetId).name,a.role]),z.v2.prompts[0].pictures.map(x=>x.name)]
}),[[2,true,true],2,[['月明かり','ref'],['月明かり','result']],['月明かり','月明かり']]);
await click(asset85);await click('#matPrompt0');await click(ok85);await p.waitForFunction(()=>!project().v2.prompts[0].pictures.length);assert.equal(await p.evaluate(()=>materialRecords().length),2);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS prompt material identity, rename, dual use, native roles and detach')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
const root86=(process.env.CHAR_ZIP_ROOT||'audit3')+'/exchange/char46/restored86/',f86=root86+fs.readdirSync(root86).find(x=>x.endsWith('.zip'));
await p.evaluate(async encoded=>{
 const plan=await readMaster(await zipRead(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))])));
 const z=project(),src=plan.projects[0];z.name=src.name;z.chapters=src.chapters;chapterId=z.chapters[0].id;pageId=chapter().pages[0].id;verType='text';save();location.hash='versions'
},fs.readFileSync(f86).toString('base64'));
const edit86='[data-v2=editOfficial]',restore86='[data-v2=restoreOfficial][data-xid="2"]',ok86='dialog button[value=ok]';
await p.waitForSelector(edit86);
assert.deepEqual(await p.evaluate(()=>[page().dialogue,page().v2.editions.map(x=>x.reason),page().v2.editions[2].restoredFromNo]),['新稿',['adopt','edit','restore'],1]);
await p.$eval(restore86,e=>e.closest('details').open=true);
await click('[data-v2=editionDiff][data-xid="2"]');assert.ok(await p.$eval('#dialogContent',e=>e.textContent.includes('港に立つ。')));await click(ok86);
await click(restore86);await p.keyboard.press('Escape');await p.waitForSelector('dialog[open]',{hidden:true});
assert.equal(await p.evaluate(()=>page().v2.editions.length),3);
await click(restore86);await click(ok86);await p.waitForFunction(()=>page().v2.editions.length===4);
await click(edit86);await p.$eval('textarea[name=officialText]',e=>{e.value+='\n波の音。';e.dispatchEvent(new Event('input'))});await click(ok86);
await p.waitForFunction(()=>page().v2.editions.length===5);await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(edit86);
assert.deepEqual(await p.evaluate(async()=>{
 const files=await zipRead(masterExchange(project()).blob),s=JSON.parse(utf8d.decode(files['data.json'])).stores,rows=s.manuscripts.filter(x=>x.kind==='textname'),back=(await readMaster(files)).projects[0].chapters[0].pages[0];
 return [rows.map(x=>[x.no,x.reason,x.restoredFromNo||0]),rows[1].content===rows[3].content,new Set(rows.map(x=>x.sourceProposalId)).size,s.episodes[0].official['textname|1']===rows[4].id,back.dialogue.endsWith('波の音。'),back.v2.editions.length,s.adoptions.filter(x=>x.kind==='textname').length,s.candidates.filter(x=>x.kind==='textname'&&x.page===1).length]
}),[[[1,'adopt',0],[2,'edit',0],[3,'restore',1],[4,'restore',2],[5,'edit',0]],true,1,true,true,5,2,2]);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS numbered text editions, compare, cancel, restore, edit and native exchange')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
const src87='1コマ目\n港に立つ。\nセリフ：出発だ。\n\n2コマ目\n鳥が飛ぶ。';
await p.evaluate(body=>{
 const pg=page(),v=pg.v2,a=createRecord('演出試験',body,{type:'text',source:'検証'});v.versions=[a];v.adopted={};v.editions=[];v.adoptions=[];recordAdoption(pg,chapter(),'text',a.id,'採用');pg.dialogue=body;verType='text';save();location.hash='versions'
},src87);
const edit87='[data-v2=editOfficial]',pick87='#addDirection',body87='textarea[name=officialText]';
await p.waitForSelector(edit87);await click(edit87);await p.$eval(body87,e=>e.setSelectionRange(6,6));await click(pick87);
for(const name of ['全身','顔アップ','俯瞰','集中線','大ゴマ','枠なし','雲吹き出し','点線吹き出し','小声','3頭身'])await click('[data-dir="'+name+'"]');
await p.type('#dirSound','ドン／バン');await p.type('#dirFree','無音');await click('#dirApply');
const expected87=src87.replace('\n\n','\n演出：顔アップ／俯瞰／集中線／大ゴマ／枠なし／点線吹き出し／小声／3頭身／無音\n擬音：ドン／バン\n\n');
assert.equal(await p.$eval(body87,e=>e.value),expected87);
await click(pick87);assert.deepEqual(await p.evaluate(()=>[$('#dirSound').value,$('#dirFree').value,$('#dirApply').textContent]),['ドン／バン','無音','この行に書きかえる']);
await click('#dirCancel');await p.$eval(body87,e=>e.setSelectionRange(e.value.length,e.value.length));await click(pick87);await click('[data-dir="あおり"]');await click('#dirApply');await click('dialog button[value=ok]');
await p.waitForFunction(()=>page().v2.editions.length===2);await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(edit87);
assert.deepEqual(await p.evaluate(()=>page().v2.editions.map(e=>e.text)),[src87,expected87+'\n演出：あおり']);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS panel directions, free text, sound, selection, reopen and two panel persistence')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
const src87='1コマ目\n港に立つ。\nセリフ（灯）「出発だ。」\n演出：顔アップ／俯瞰／集中線／枠なし／点線吹き出し／小声／3頭身／無音\n擬音：（S1）ドン／バン\n\n2コマ目\n鳥が飛ぶ。\n演出：あおり';
await p.evaluate(body=>{
 const pg=page(),v=pg.v2,a=createRecord('演出試験',body,{type:'text',source:'検証'});v.versions=[a];v.adopted={};v.editions=[];v.adoptions=[];recordAdoption(pg,chapter(),'text',a.id,'採用');pg.dialogue=body;verType='text';save();location.hash='versions'
},src87);
const local88='[data-v2=localBlocking]',ok88='dialog button[value=ok]';
await p.waitForSelector(local88);await click('[data-v2=askBlocking]');await p.waitForSelector('#briefBody');
assert.deepEqual(await p.$eval('#briefBody',e=>['コマ割りの決まり','顔アップ=face','点線吹き出し=dotted','kind: namedraft','出発だ。'].map(x=>e.value.includes(x))),[true,true,true,true,true]);
await p.keyboard.press('Escape');await p.waitForSelector('dialog[open]',{hidden:true});await click(local88);
await p.waitForSelector('#blockingPreview');
const raw88=await p.$eval('#blockingPreview',e=>e.value);
assert.deepEqual(await p.evaluate(raw=>{
 const a=readEditable(parseDraftInput(raw)),[x,y]=a.p.chapters[0].pages[0].board.panels;
 return [a.warnings,a.p.characters[0].name,x.v2.camera,x.v2.backdrop,x.v2.border,x.figures[0].v2.heads,x.v2.bubbles.map(b=>[b.shape,b.voice,b.text]),x.v2.effects.map(b=>b.text),y.v2.camera,blockingAdvice.reduce((n,g)=>n+g.length-1,0)]
},raw88),[0,'灯','high','focus',0,3,[['dotted','small','出発だ。']],['ドン','バン'],'low',48]);
await click(ok88);await p.waitForSelector('#draftCounts');await p.keyboard.press('Escape');await p.waitForSelector('dialog[open]',{hidden:true});
assert.equal(await p.evaluate(()=>page().dialogue),src87);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS official text to editable draft, directions, sound, model brief and cancel')
}
{
await p.evaluate(()=>location.hash='home');await p.waitForSelector('[data-v2=startPanels]');await click('[data-v2=startPanels]');await p.waitForSelector('#paper');
const root86=(process.env.CHAR_ZIP_ROOT||'audit3')+'/exchange/char46/storyEdit89/',f86=root86+fs.readdirSync(root86).find(x=>x.endsWith('.zip'));
await p.evaluate(async encoded=>{
 const plan=await readMaster(await zipRead(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))])));
 const z=project(),src=plan.projects[0];z.name=src.name;z.chapters=src.chapters;chapterId=z.chapters[0].id;pageId=chapter().pages[0].id;verType='text';save();location.hash='story'
},fs.readFileSync(f86).toString('base64'));
const edit89='[data-v2=storyEdit]',restore89='[data-v2=storyRestore][data-xid="2"]',ok89='dialog button[value=ok]';
await p.waitForSelector(edit89);
assert.deepEqual(await p.evaluate(()=>chapter().v2.editions.map(x=>[x.no,x.reason,x.restoredFromNo||0])),[[1,'adopt',0],[2,'edit',0],[3,'restore',1]]);
await p.$eval(restore89,e=>e.closest('details').open=true);
await click('[data-v2=storyDiff][data-xid="2"]');assert.ok(await p.$eval('#dialogContent',e=>e.textContent.includes('夜明けを待つ')));await click(ok89);
await click(restore89);await click(ok89);await p.waitForFunction(()=>chapter().v2.editions.length===4);
await click(edit89);await p.$eval('textarea[name=officialText]',e=>{e.value+='\n朝が来た。';e.dispatchEvent(new Event('input'))});await click(ok89);
await p.waitForFunction(()=>chapter().v2.editions.length===5);await p.evaluate(()=>flush());await p.reload();await p.waitForSelector(edit89);
assert.deepEqual(await p.evaluate(async()=>{
 const files=await zipRead(masterExchange(project()).blob),s=JSON.parse(utf8d.decode(files['data.json'])).stores,rows=s.manuscripts.filter(x=>x.kind==='story'),back=(await readMaster(files)).projects[0].chapters[0];
 return [rows.map(x=>[x.no,x.reason,x.restoredFromNo||0]),rows[1].content===rows[3].content,new Set(rows.map(x=>x.sourceProposalId)).size,s.episodes[0].official['story|story']===rows[4].id,back.v2.plot.find(x=>x.id===back.v2.adopted).text.endsWith('朝が来た。'),back.v2.editions.length,s.adoptions.filter(x=>x.kind==='story').length,back.pages[0].dialogue]
}),[[[1,'adopt',0],[2,'edit',0],[3,'restore',1],[4,'restore',2],[5,'edit',0]],true,1,true,true,5,1,'新稿']);
await p.evaluate(()=>location.hash='board');await p.waitForSelector('[data-v2=leaveParts]');await click('[data-v2=leaveParts]');
console.log('PASS numbered story manuscripts, compare, restore, edit, reload and native exchange')
}
 await go('settings');
 const d24=path.join(native,'exchange/mini24'),f24=path.join(d24,fs.readdirSync(d24).find(n=>n.startsWith('project-backup')));
 const [fc24]=await Promise.all([p.waitForFileChooser(),p.click('[data-v2=openEditable]')]);await fc24.accept([f24]);await p.waitForSelector('#draftCounts',{timeout:6000});await confirm();await p.waitForSelector('#paper');
 await p.reload();await p.waitForSelector('#paper');
 assert.deepEqual(await p.evaluate(()=>page().board.panels.flatMap(p=>p.figures.map(f=>f.v2.heads))),[3,2,0]);
 assert.ok(await p.evaluate(()=>supplement().includes('3頭身')&&supplement().includes('2頭身')));
 fs.writeFileSync(path.join(out,'studio-mini.json'),JSON.stringify(await p.evaluate(()=>editableFile())));
 await click('[data-v2=boardTool][data-kind=objects]');
 const mini24=()=>p.evaluate(()=>{
  const f=figure(),r=rectFor(panelIndex),cv=document.createElement('canvas');cv.width=PW;cv.height=PH;
  drawFigure(cv.getContext('2d'),f,r,false);
  for(const [k,j] of Object.entries(f.joints)){
   const xy=phys(f,r,j),back=invPhys(f,r,...xy,k);
   if(Math.hypot(back[0]-j[0],back[1]-j[1])>1e-6)throw Error('joint '+k)
  }
  return {bottom:Math.max(...['lf','rf'].map(k=>phys(f,r,f.joints[k])[1])),heads:f.v2.heads,joints:f.joints,image:cv.toDataURL(),x:f.x,y:f.y}
 });
 const first24=await mini24(),images24=new Set([first24.image]);
 for(const n of [2,0,3]){
  await click('[data-v2=setHeads][data-kind="'+n+'"]');
  const z=await mini24();images24.add(z.image);
  assert.equal(z.heads,n);assert.deepEqual(z.joints,first24.joints);assert.ok(Math.abs(z.bottom-first24.bottom)<.001);
 }
 assert.equal(images24.size,3);
 await click('[data-v2=lockFigure]');assert.ok(await p.$eval('[data-v2=setHeads]',b=>b.disabled));
 console.log('PASS native 3/2 heads, three renderings, foot anchor, joint transformations, reset, lock and supplement');
 await go('settings');
 const d25=path.join(native,'exchange/order25'),f25=path.join(d25,fs.readdirSync(d25).find(n=>n.startsWith('project-backup')));
 const [fc25]=await Promise.all([p.waitForFileChooser(),p.click('[data-v2=openEditable]')]);await fc25.accept([f25]);await p.waitForSelector('#draftCounts',{timeout:6000});await confirm();await p.waitForSelector('#paper');
 await p.reload();await p.waitForSelector('#paper');
 const signature25=z=>{const pg=z.project.pages[z.project.pageOrder[0]],members=pg.panelIds.flatMap(k=>z.project.panels[k].memberIds);return pg.layerOrder.map(id=>members.indexOf(id))};
 const order25=async()=>signature25(await p.evaluate(()=>editableFile()));
 const source25=signature25(JSON.parse(fs.readFileSync(f25)));
 assert.deepEqual(source25,[1,4,5,2,3,0]);assert.deepEqual(await order25(),source25);
 const shift25=async mode=>click('[data-v2=objectLayer][data-target=figure][data-kind='+mode+']');
 await shift25('down');assert.deepEqual(await order25(),[1,4,5,2,0,3]);
 await shift25('back');assert.deepEqual(await order25(),[0,1,4,5,2,3]);
 await shift25('up');assert.deepEqual(await order25(),[1,0,4,5,2,3]);
 await shift25('front');assert.deepEqual(await order25(),source25);
 await click('[data-v2=boardTool][data-kind=objects]');await click('[data-v2=selectOverlay]');
 await click('[data-v2=objectLayer][data-target=overlay][data-kind=front]');
 assert.deepEqual(await order25(),[1,4,5,3,0,2]);
 await click('[data-action=undoBoard]');assert.deepEqual(await order25(),source25);
 await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#paper');assert.deepEqual(await order25(),source25);
 fs.writeFileSync(path.join(out,'studio-order.json'),JSON.stringify(await p.evaluate(()=>editableFile())));
 assert.deepEqual(await p.evaluate(async()=>{
  const b=page().board,pn=b.panels[0],f=pn.figures[0],o=pn.v2.bubbles[0],r=rectFor(0,b),saved=clone(b);
  try{
   Object.assign(f,{x:.5,y:.5,scale:.7,rotation:0,joints:clone(defaultJoints)});
   Object.assign(o,{x:.5,y:.5,w:.9,h:.85,text:'',shape:'round',overflow:false});
   const frame=async()=>{const cv=document.createElement('canvas');cv.width=PW;cv.height=PH;drawPaper(cv,false);
    const im=await createImageBitmap(await renderGuide(0)),c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);im.close();
    return [cv.toDataURL(),c.toDataURL()]};
   const front=await frame();b.layerOrder.unshift(b.layerOrder.pop());const back=await frame();
   return front.map((v,i)=>v!==back[i])
  }finally{page().board=saved}
 }),[true,true]);
 console.log('PASS native page order across six objects, four moves, overlay, undo, reload and screen/guide overlap');
 const info26=z=>{
  const pg=z.pages[z.pageOrder[0]],f=z.figures[pg.layerOrder[0]];
  return [f.x.toFixed(6),f.y.toFixed(6),!!f.panelFixed,pg.panelIds.indexOf(f.panelId),pg.panelIds.map(k=>z.panels[k].memberIds.includes(f.id)),pg.layerOrder.length]
 };
 for(const dir of ['auto26','fixed26','none26']){
  await go('settings');
  const folder26=path.join(native,'exchange',dir),input26=path.join(folder26,fs.readdirSync(folder26).find(n=>n.startsWith('project-backup')));
  const [fc26]=await Promise.all([p.waitForFileChooser(),p.click('[data-v2=openEditable]')]);await fc26.accept([input26]);await p.waitForSelector('#draftCounts',{timeout:6000});await confirm();await p.waitForSelector('#paper');
  await p.reload();await p.waitForSelector('#paper');
  const file26=await p.evaluate(()=>editableFile());
  assert.deepEqual(info26(file26.project),info26(JSON.parse(fs.readFileSync(input26)).project));
  fs.writeFileSync(path.join(out,'studio-'+dir+'.json'),JSON.stringify(file26));
 }
 await p.evaluate(()=>{figureId=objectLayers(page().board)[0].x.id;render()});
 assert.equal(await p.$eval('[data-owner=figure]',e=>e.value),'none');
 const snap26=async()=>p.evaluate(()=>{const c=document.createElement('canvas');c.width=PW;c.height=PH;drawPaper(c,false);return c.toDataURL()});
 const img26=await snap26();
 const own26=async value=>{await p.select('[data-owner=figure]',value);await click('[data-v2=setOwner][data-target=figure]')};
 await own26('1');
 assert.equal(await snap26(),img26);
 const group26=()=>p.evaluate(()=>groupedPanels(page()).map(p=>p.figures.length));
 assert.deepEqual(await group26(),[1,1,1]);assert.ok(await p.evaluate(()=>supplement().split('コマ 2')[1].split('コマ 3')[0].includes('星野')));
 await own26('');assert.deepEqual(await group26(),[2,0,1]);
 await click('[data-action=undoBoard]');assert.deepEqual(await group26(),[1,1,1]);
 await own26('none');assert.deepEqual(await group26(),[1,0,1,1]);assert.equal(await snap26(),img26);
 await click('[data-v2=boardTool][data-kind=objects]');await click('[data-v2=selectOverlay]');
 await p.select('[data-owner=overlay]','2');await click('[data-v2=setOwner][data-target=overlay]');
 assert.equal(await p.evaluate(()=>groupedPanels(page())[2].v2.bubbles.length),1);
 console.log('PASS original auto/fixed/unassigned membership, stable coordinates, rendering, undo and overlay reassignment');
 await go('inbox');await click('[data-v2=pasteDraft]');await fill('dialog [name=draft]',fs.readFileSync(path.join(folder,'test.md'),'utf8'));
 await click('dialog button[value=ok]');await p.waitForSelector('#draftCounts',{timeout:5000});await confirm();await p.waitForSelector('#paper');
 expected[6]='青い上着';assert.deepEqual(await check17(),expected);
 await p.reload();await p.waitForSelector('#paper');assert.deepEqual(await check17(),expected);
 const totals=await p.evaluate(()=>{
  const poses=Object.keys(draftPoses),frames=new Set(),canvas=document.createElement('canvas');canvas.width=260;canvas.height=300;
  const ctx=canvas.getContext('2d');
  for(const pose of poses){
   const d={format:'mmb-name-draft',version:1,pages:[{page:1,rows:[{panels:[{figures:[{pose}]}]}]}]};
   const f=readEditable(parseDraftInput(JSON.stringify(d))).p.chapters[0].pages[0].board.panels[0].figures[0];
   if(f.pose!==draftPoses[pose]||!Object.values(f.joints).flat().every(Number.isFinite))throw Error(pose);
   ctx.clearRect(0,0,260,300);drawFigure(ctx,f,{x:0,y:0,w:260,h:300},false);frames.add(canvas.toDataURL())
  }
  return [poses.length,frames.size]
 });
 assert.deepEqual(totals,[54,54]);
 console.log('PASS native AI draft paste, native conversion comparison, reload and 54 distinct rendered poses');
 await go('settings');
 const f19=path.join(native,'exchange/draft19'),input19=path.join(f19,fs.readdirSync(f19).find(x=>x.endsWith('.json')));
 const [fc19]=await Promise.all([p.waitForFileChooser(),p.click('[data-v2=openEditable]')]);await fc19.accept([input19]);await p.waitForSelector('#draftCounts',{timeout:6000});await confirm();await p.waitForSelector('#paper');
 await p.reload();await p.waitForSelector('#paper');
 const actual=await p.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=260;canvas.height=300;
  const ctx=canvas.getContext('2d'),r={x:0,y:0,w:260,h:300};
  const shapes=new Set(),styles=new Set();
  for(const pn of page().board.panels){
   ctx.clearRect(0,0,260,300);drawBubble(ctx,{...pn.v2.bubbles[0],x:.5,y:.5,w:.62,h:.55,text:'',tail:false,voice:'normal'},r,false);shapes.add(canvas.toDataURL());
   if(pn.v2.effects.length){ctx.clearRect(0,0,260,300);drawEffect(ctx,{...pn.v2.effects[0],x:.5,y:.5,text:'ABC'},r,false);styles.add(canvas.toDataURL())}
  }
  return [shapes.size,styles.size,editableFile()]
 });
 assert.deepEqual(actual.slice(0,2),[11,5]);
 const signature=data=>Object.values(data.project.bubbles).map(x=>[x.dialogue,x.shape,x.voice,x.tailType,x.offscreen,x.overflow,x.sfxStyle]).sort((a,b)=>a[0].localeCompare(b[0]));
 assert.deepEqual(signature(actual[2]),signature(JSON.parse(fs.readFileSync(input19,'utf8'))));
 fs.writeFileSync(path.join(out,'studio-bubbles.json'),JSON.stringify(actual[2]));
 await click('[data-v2=selectOverlay]');await p.select('[data-boardfield="object.voice"]','small');await click('[data-v2=toggleOutside]');await click('[data-v2=toggleOverflow]');
 await p.select('[data-boardfield="object.shape"]','wavy');await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#paper');
 assert.ok(await p.evaluate(()=>{const b=panel().v2.bubbles[0];return b.voice==='small'&&b.offscreen&&b.overflow&&b.shape==='wavy'}));
 console.log('PASS native 11 bubble outlines, five SFX styles, voice, tails, overflow, offscreen, metadata roundtrip and UI persistence');
 await p.evaluate(()=>{
  const old=URL.createObjectURL;window.guideDownloads=[];
  URL.createObjectURL=function(b){window.guideDownloads.push(b);return old.call(URL,b)};
  const cv=document.createElement('canvas');cv.width=5;cv.height=5;project().characters[0].refs=[cv.toDataURL()]
 });
 await click('[data-v2=boardTool][data-kind=review]');await click('[data-v2=guideExport]');
 const picked=()=>p.evaluate(()=>document.querySelectorAll('[data-pick]:checked').length);
 assert.equal(await picked(),10);await p.select('#guideLimit','14');assert.equal(await picked(),13);
 await p.select('#guideLimit','10');
 await p.evaluate(()=>{const more=document.querySelector('[data-pick]:not(:checked)');more.click()});
 assert.ok(await p.$eval('dialog [value=ok]',b=>b.disabled));
 await click('#autoGuide');await p.evaluate(()=>{for(const el of document.querySelectorAll('[data-pick]'))if(+el.dataset.pick>1&&el.checked)el.click()});
 assert.equal(await picked(),2);
 await click('dialog [value=ok]');await p.waitForFunction(()=>window.guideDownloads.some(b=>b.type==='application/zip'),{timeout:15000});
 const sizes=await p.evaluate(async()=>{
  const data=await zipRead(window.guideDownloads.find(b=>b.type==='application/zip')),png=Object.keys(data).filter(n=>n.endsWith('.png')),out=[];
  if(!data['作画指示.txt']||!data['補助情報.md'])throw Error('missing guide text');
  for(const f of png){
   const img=await createImageBitmap(new Blob([data[f]],{type:'image/png'})),cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;
   const ctx=cv.getContext('2d');ctx.drawImage(img,0,0);const a=ctx.getImageData(0,0,img.width,img.height).data;
   let dark=0;for(let i=0;i<a.length;i+=4){if(a[i]!==a[i+1]||a[i]!==a[i+2]||a[i+3]!==255)throw Error('not opaque grayscale');if(a[i]<140)dark++}
   out.push([img.width,img.height,dark>100]);img.close()
  }
  return out
 });
 assert.deepEqual(sizes,[[1152,2048,true],[1514,2048,true]]);
 console.log('PASS selectable guide ZIP, 10/14 selection, limit enforcement and opaque gray full/panel PNG dimensions');
 await go('settings');
 const d21=path.join(native,'exchange/poly21'),f21=path.join(d21,fs.readdirSync(d21).find(n=>n.startsWith('project-backup')));
 const [fc21]=await Promise.all([p.waitForFileChooser(),p.click('[data-v2=openEditable]')]);await fc21.accept([f21]);await p.waitForSelector('#draftCounts',{timeout:6000});await confirm();await p.waitForSelector('#paper');
 await p.reload();await p.waitForSelector('#paper');
 const coords=z=>Object.values(z.project.panels).map(x=>x.points);
 const file21=await p.evaluate(()=>editableFile());
 assert.deepEqual(coords(file21),coords(JSON.parse(fs.readFileSync(f21))));
 fs.writeFileSync(path.join(out,'studio-poly.json'),JSON.stringify(file21));
 assert.deepEqual(await p.evaluate(()=>{const pn=page().board.panels[1],r=rectFor(1);return [inPanel(pn,r,r.x+.9*r.w,r.y+.5*r.h),inPanel(pn,r,r.x+.1*r.w,r.y+.5*r.h),validPolygon([[0,0],[1,1],[1,0],[0,1]]),shapeHandles(pn,r).length]}),[false,true,false,10]);
 await click('[data-v2=boardTool][data-kind=panels]');await click('[data-v2=insertPoint]');
 assert.equal(await p.evaluate(()=>v2pn().corners.length),4);
 await p.select('#vertexIndex','1');await click('[data-v2=removePoint]');
 assert.deepEqual(await p.evaluate(()=>v2pn().corners),[[0,0],[1,0],[0,1]]);
 console.log('PASS native polygon coordinates, concavity, rejection of crossing, insertion and removal');
 await go('settings');
 const d22=path.join(native,'exchange/ratio22'),f22=path.join(d22,fs.readdirSync(d22).find(n=>n.startsWith('project-backup')));
 const [fc22]=await Promise.all([p.waitForFileChooser(),p.click('[data-v2=openEditable]')]);await fc22.accept([f22]);await p.waitForSelector('#draftCounts',{timeout:6000});await confirm();await p.waitForSelector('#paper');
 await p.reload();await p.waitForSelector('#paper');
 const dims22=z=>z.project.pageOrder.map(id=>{const a=z.project.pages[id];return [a.aspectId,a.width,a.height]});
 const file22=await p.evaluate(()=>editableFile());
 assert.deepEqual(dims22(file22),dims22(JSON.parse(fs.readFileSync(f22))));
 fs.writeFileSync(path.join(out,'studio-ratios.json'),JSON.stringify(file22));
 await p.evaluate(()=>{window.guideDownloads=[];const old=URL.createObjectURL;URL.createObjectURL=function(b){window.guideDownloads.push(b);return old.call(URL,b)}});
 await click('[data-v2=boardTool][data-kind=review]');await click('[data-v2=chapterGuide]');
 assert.equal(await picked(),9);
 await click('dialog [value=ok]');await p.waitForFunction(()=>window.guideDownloads.some(b=>b.type==='application/zip'),{timeout:25000});
 const actual22=await p.evaluate(async()=>{
  const data=await zipRead(window.guideDownloads.find(b=>b.type==='application/zip')),out=[];
  for(const f of Object.keys(data).filter(n=>n.endsWith('.png')).sort()){
   const im=await createImageBitmap(new Blob([data[f]],{type:'image/png'}));out.push([im.width,im.height]);im.close()
  }
  return out
 });
 assert.deepEqual(actual22,fs.readdirSync(d22).filter(n=>n.endsWith('.png')).sort().map(n=>{const buf=fs.readFileSync(path.join(d22,n));return [buf.readUInt32BE(16),buf.readUInt32BE(20)]}));
 await click('[data-v2=boardTool][data-kind=page]');await p.select('#paperChoice','1:1');await click('[data-v2=setPaper]');assert.equal(await p.evaluate(()=>page().board.paper.aspectId),'1:1');await p.waitForFunction(()=>document.querySelector('#saveStatus').textContent==='端末内保存',{timeout:4000});await p.reload();await p.waitForSelector('#paper');
 assert.equal(await p.evaluate(()=>page().board.paper.aspectId),'1:1');
 console.log('PASS three native paper sizes, chapter ZIP, nine PNG dimensions and paper change');
}
assert.ok(await p.evaluate(async()=>{
 const before=JSON.stringify(state);
 const person=makeChar('ZIPテスト');person.v2=extraCharacter(person);
 const own=await prepareCharacterArchive(await zipRead(zipStore({'character.json':JSON.stringify(person)})));
 if(own.items.length!==1||own.items[0].name!==person.name||own.items[0].id===person.id)return false;
 const files={'manifest.json':utf8.encode(JSON.stringify({app:'CHARACTER BASE',formatVersion:2,files:[]})),'data.json':utf8.encode(JSON.stringify({formatVersion:2,stores:{characters:[{id:'new',name:'試験',mainAssetId:'missing'}]}}))};
 try{await prepareCharacterArchive(files);return false}catch(e){return JSON.stringify(state)===before&&e.message.includes('画像')}
}));
console.log('PASS own character ZIP and missing image rejection without mutation');
assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
