const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const puppeteer=require(process.env.PUPPETEER_MODULE||'puppeteer-core'),root=path.resolve(__dirname,'..'),out=process.env.QA_OUTPUT||'/tmp/ichigoro-manga-v2-qa';fs.mkdirSync(out,{recursive:true});
const files=new Set(['index.html','style.css','app.js','studio-core.js','studio-features.js','studio-board.js','studio-parity.js','studio-v2.css']);const server=http.createServer((req,res)=>{const f=req.url==='/'?'index.html':req.url.slice(1);if(!files.has(f)){res.statusCode=404;return res.end()}res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(path.join(root,f)))});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await puppeteer.launch({executablePath:process.env.CHROME_HEADLESS_SHELL,headless:'shell',args:['--disable-background-networking','--disable-sync','--no-first-run','--mute-audio','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});
try{const p=await browser.newPage(),errors=[],external=[];await p.setViewport({width:1440,height:900});await p.setRequestInterception(true);p.on('request',r=>{const u=r.url();if(u.startsWith(origin+'/')||u.startsWith('data:')||u.startsWith('blob:'))r.continue();else{external.push(u);r.abort()}});p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE_ERROR',m.text().slice(0,250))});await p.goto(origin+'/');await p.waitForSelector('[data-action=addChar]');const click=async s=>{await p.click(s);await delay(120)},fill=async(s,v)=>{await p.$eval(s,(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},v);await delay(100)},confirm=async()=>{await click('dialog button[value=ok]');await p.waitForFunction(()=>!document.querySelector('dialog').open);await delay(250)},go=async r=>{await p.evaluate(x=>location.hash=x,r);await delay(230);await p.waitForFunction(x=>location.hash==='#'+x,{},r)};
await go('details');await click('[data-v2=detailTab][data-group=appearance]');
await fill('#castColorPicker','#123456');assert.equal(await p.evaluate(()=>character().v2.fields['イメージカラー'].value),'#123456');
await fill('[data-field-status="イメージカラー"]','locked');assert.ok(await p.$eval('#castColorPicker',el=>el.disabled));
console.log('PASS color selection and lock');
await go('settings');
const baseline=await p.evaluate(()=>JSON.stringify(state.projects));
const fixture='ID,名前,タグ,お気に入り,ニックネーム,年齢,自由記述,企画メモ\r\nqa-one,訪問者,主人公,1,旅人,21,"一行,二行\n三行""引用""",古い時計';
async function pasteCast(text,cancel=false){
 await click('[data-v2=importCast]');await fill('dialog [name=text]',text);await click('dialog button[value=ok]');
 await p.waitForSelector('dialog[open] textarea[readonly]',{timeout:3000});
 if(cancel)await click('dialog button[value=cancel]');else await confirm()
}
await pasteCast(fixture,true);assert.equal(await p.evaluate(()=>JSON.stringify(state.projects)),baseline);
await pasteCast(fixture);
assert.ok(await p.evaluate(()=>{const c=project().characters.find(x=>x.id==='qa-one');return c.age==='21'&&c.v2.fields['愛称'].value==='旅人'&&c.v2.fields['自由メモ'].value==='一行,二行\n三行"引用"'&&c.v2.favorite&&state.v2.customFields.some(x=>x.name==='企画メモ')}));
await pasteCast('人物ID,名前,項目,値,状態\nqa-one,訪問者,年齢,22,locked');
await pasteCast('=== キャラクター ===\nID: qa-one\n名前: 訪問者\n年齢: 55\nニックネーム: \n職業: 旅人');
assert.ok(await p.evaluate(()=>{const c=project().characters.find(x=>x.id==='qa-one');return c.age==='22'&&c.v2.fields['年齢'].status==='locked'&&c.v2.fields['愛称'].value==='旅人'&&c.v2.fields['職業'].value==='旅人'&&!Object.hasOwn(character().v2.fields,'ID')}));
assert.ok(await p.evaluate(async()=>{
 const before=JSON.stringify(state),put=dbPut;
 try{dbPut=async()=>{throw Error('simulated quota')};await commitCastPlan(planCastExchange('名前: 訪問者\n職業: 失敗時の値\n固有検証: 新規項目'),{});return false}
 catch(e){return JSON.stringify(state)===before&&e.message.includes('取り消し')}
 finally{dbPut=put}
}));
await click('[data-v2=importCast]');await fill('dialog [name=text]','ID,名前,職業\nabc1,対象者,大工\nabc2,対象外,時計師');await click('dialog button[value=ok]');await p.waitForSelector('dialog[open] [name=row1]',{timeout:4000});await fill('dialog [name=row1]','skip');await confirm();
assert.ok(await p.evaluate(()=>project().characters.some(c=>c.id==='abc1')&&!project().characters.some(c=>c.id==='abc2')));
console.log('PASS simulated write failure rollback and per-person skip');
await go('dossier');await fill('#dossierTarget','qa-one');assert.ok(await p.evaluate(()=>csvParse(wideCastCsv()).length===2&&csvParse(csvChars()).slice(1).every(row=>row[0]==='qa-one')));
await p.evaluate(()=>flush());await p.reload();await p.waitForSelector('#dossierTarget');
assert.ok(await p.evaluate(()=>project().characters.find(c=>c.id==='qa-one').v2.fields['年齢'].status==='locked'));
console.log('PASS wide/long CSV, multi-line quoting, custom fields, scoped export, TXT, preview, cancellation and locked/blank protection');
if(process.env.EXCHANGE_DIR){
 const folder=process.env.EXCHANGE_DIR,read=ext=>fs.readFileSync(path.join(folder,fs.readdirSync(folder).find(f=>f.startsWith('キャラ設定_全キャラ_')&&f.endsWith(ext))),'utf8');
 const result=await p.evaluate((csv,txt)=>{
 const a=parseCastExchange(csv),b=parseCastExchange(txt);
 const source=csvParse(csv.replace(/^\ufeff/,''));
 const standard=state.v2.customFields;state.v2.customFields=[];
 const header=csvParse(wideCastCsv([]).replace(/^\ufeff/,''))[0];
 state.v2.customFields=standard;
 const plan=planCastExchange(csv);plan.apply();
 return [a.length,b.length,JSON.stringify(header)===JSON.stringify(source[0]),a.reduce((n,c)=>n+c.fields.size,0),a.every(x=>{const y=b.find(q=>q.id===x.id);return y&&x.name===y.name&&x.fields.size===y.fields.size&&[...x.fields].every(([k,v])=>v.value===y.fields.get(k)?.value)}),a.every(x=>project().characters.some(c=>c.id===x.id&&Object.keys(c.v2.fields).length===x.fields.size))];
 },read('.csv'),read('.txt'));console.log('NATIVE EXCHANGE',result);assert.deepEqual(result,[2,2,true,24,true,true]);
}
assert.ok(await p.evaluate(()=>{
 const c=makeChar('色テスト');c.v2=extraCharacter(c);Object.values(FIELDS).flat().forEach((k,i)=>c.v2.fields[k]={value:k==='イメージカラー'?'#123456':'試験'+i});
 const list=state.v2.customFields;state.v2.customFields=[];const txt=wideCastCsv([c]);state.v2.customFields=list;
 const rec=parseCastExchange(txt)[0];return rec.fields.size===70&&Object.keys(c.v2.fields).every(k=>rec.fields.get(k).value===c.v2.fields[k].value)
}));
console.log('PASS all 70 standard fields CSV round trip');
assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
