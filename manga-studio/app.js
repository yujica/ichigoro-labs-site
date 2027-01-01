'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const clone=x=>JSON.parse(JSON.stringify(x));
const colors=['#527ba9','#be6d65','#51957b','#9570b6','#b28b42','#517988'];
const hex=s=>/^#[0-9a-f]{6}$/i.test(s)?s:colors[0];
const str=(x,max=20000)=>typeof x==='string'?x.slice(0,max):'';
const clamp=(n,a,b)=>Math.min(b,Math.max(a,Number.isFinite(+n)?+n:a));
const layouts={
  single:[[0,0,1,1]],
  two:[[0,0,1,.49],[0,.51,1,.49]],
  three:[[0,0,1,.42],[.51,.44,.49,.56],[0,.44,.49,.56]],
  four:[[.51,0,.49,.49],[0,0,.49,.49],[.51,.51,.49,.49],[0,.51,.49,.49]],
  dramatic:[[.51,0,.49,.32],[0,0,.49,.32],[0,.34,1,.66]]
};
const layoutNames={single:'1コマ',two:'2段',three:'3コマ',four:'4コマ',dramatic:'大ゴマ'};
const defaultJoints={head:[0,-.94],neck:[0,-.69],ls:[-.22,-.66],rs:[.22,-.66],le:[-.32,-.34],re:[.32,-.34],lh:[-.34,-.04],rh:[.34,-.04],hip:[0,-.18],lk:[-.16,.28],rk:[.16,.28],lf:[-.18,.72],rf:[.18,.72]};
const poseLibrary={
  '立つ':defaultJoints,
  '歩く':{...defaultJoints,le:[-.34,-.45],lh:[-.55,-.5],re:[.35,-.29],rh:[.40,-.05],lk:[-.28,.17],lf:[-.53,.66],rk:[.22,.29],rf:[.46,.68]},
  '走る':{...defaultJoints,head:[.13,-.93],neck:[.08,-.68],ls:[-.13,-.65],rs:[.29,-.65],le:[-.40,-.36],lh:[-.14,-.12],re:[.46,-.48],rh:[.68,-.77],lk:[-.45,.1],lf:[-.72,.43],rk:[.4,.11],rf:[.18,.55]},
  '座る':{...defaultJoints,hip:[0,-.18],le:[-.30,-.4],lh:[-.08,-.11],re:[.30,-.40],rh:[.18,-.09],lk:[-.46,.02],lf:[-.45,.54],rk:[.46,.02],rf:[.45,.54]},
  '手を振る':{...defaultJoints,re:[.47,-.83],rh:[.42,-1.2]},
  '指さす':{...defaultJoints,re:[.50,-.67],rh:[.84,-.71]},
  'しゃがむ':{...defaultJoints,head:[0,-.62],neck:[0,-.39],ls:[-.23,-.37],rs:[.23,-.37],le:[-.39,-.08],re:[.39,-.08],lh:[-.39,.19],rh:[.39,.19],hip:[0,.07],lk:[-.40,.30],rk:[.40,.30],lf:[-.20,.62],rf:[.20,.62]}
};
const makeChar=(name='新しいキャラクター',role='',color=colors[0])=>({id:id(),name,role,age:'',appearance:'',outfit:'',personality:'',background:'',prompt:'',color,refs:[]});
const makePanel=()=>({scene:'',shot:'ミディアム',caption:'',bubble:'',bubbleX:.65,bubbleY:.12,figures:[]});
const makeBoard=(layout='three')=>({layout,panels:layouts[layout].map(()=>makePanel())});
const makePage=(title='新しいページ')=>({id:id(),title,summary:'',dialogue:'',status:'構想',alternatives:[],chosen:'',board:makeBoard()});
const makeChapter=(title='第1話')=>({id:id(),title,pages:[makePage()]});
const makeProject=(name='新しい作品')=>({id:id(),name,setting:'',characters:[],relations:[],chapters:[makeChapter()]});
const makeFigure=(characterId='',color=colors[0])=>({id:id(),characterId,color,pose:'立つ',joints:clone(defaultJoints),x:.5,y:.53,scale:1,rotation:0,flipped:false});
function sample(){
  const p=makeProject('雨上がりの郵便局');
  p.setting='海辺の小さな町。雨上がりの午後、届かなかった手紙が二人の距離を変える。日常・青春、やさしいモノクロ漫画。';
  const a=makeChar('ミナ','主人公',colors[0]),b=makeChar('蓮','幼なじみ',colors[2]),c=makeChar('ソラ','郵便局員',colors[1]);
  Object.assign(a,{age:'17歳',appearance:'短い黒髪、丸い瞳、左にヘアピン',outfit:'紺のセーラー服、黄色い傘',personality:'慎重だが、困っている人を放っておけない',prompt:'丸い顔立ち、ショートボブ、柔らかな表情、モノクロ線画'});
  Object.assign(b,{age:'17歳',appearance:'くせのある髪、背が高い',outfit:'白シャツ、紺のブレザー',personality:'口数は少ないが親切'});
  Object.assign(c,{age:'29歳',appearance:'眼鏡、明るい笑顔',outfit:'郵便局の制服、帽子',personality:'町の人々をよく知っている'});
  p.characters=[a,b,c];p.relations=[{id:id(),from:a.id,to:b.id,label:'幼なじみ'},{id:id(),from:a.id,to:c.id,label:'相談相手'}];
  const ch=p.chapters[0];ch.title='第1話　宛先のない手紙';let pg=ch.pages[0];Object.assign(pg,{title:'雨の上がった午後',summary:'郵便局の前でミナが古い手紙を見つける。',dialogue:'ミナ「これ、誰の手紙だろう？」',status:'脚本'});
  let alt1={id:id(),title:'静かな導入',text:'外観の引き絵から始める。雨粒と郵便局、足を止めたミナの表情。'},alt2={id:id(),title:'手紙のアップ',text:'手紙についた水滴のアップから、ミナの驚きへ切り替える。'};
  pg.alternatives=[alt1,alt2];pg.chosen=alt1.id;pg.board.panels[0].scene='雨上がりの郵便局の前';pg.board.panels[0].shot='ロング';pg.board.panels[0].figures=[makeFigure(a.id,a.color)];pg.board.panels[0].figures[0].scale=.75;pg.board.panels[1].scene='封筒を見つめるミナ';pg.board.panels[1].shot='アップ';pg.board.panels[1].bubble='これ、誰の手紙だろう？';pg.board.panels[1].figures=[makeFigure(a.id,a.color)];ch.pages.push(makePage('手紙を渡す'));return p;
}
const KEY='ichigoro-manga-studio-v1';
let state,db,tab='cast',cid='',chapterId='',pageId='',panelIndex=0,figureId='',saveTimer,saveChain=Promise.resolve(),toastTimer;
let undoBoard=[],drag=null;
function safeImage(src){return typeof src==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src)&&src.length<1500000?src:''}
function normalize(input){
  if(!input||typeof input!=='object'||!Array.isArray(input.projects)||!input.projects.length||input.projects.length>100) throw Error('作品バックアップ形式が正しくありません。');
  const projects=input.projects.map(raw=>{
    const p=makeProject(str(raw.name,150)||'無題の作品');p.id=str(raw.id,80)||p.id;p.setting=str(raw.setting);
    const seen=new Set();p.characters=(Array.isArray(raw.characters)?raw.characters:[]).slice(0,200).map(r=>{
      const c=makeChar(str(r.name,150)||'無題',str(r.role,100),hex(r.color));if(str(r.id,80)&&!seen.has(r.id))c.id=r.id;seen.add(c.id);
      for(const k of ['age','appearance','outfit','personality','background','prompt'])c[k]=str(r[k]);
      c.refs=(Array.isArray(r.refs)?r.refs:[]).slice(0,8).map(safeImage).filter(Boolean);return c;
    });
    p.relations=(Array.isArray(raw.relations)?raw.relations:[]).slice(0,1000).filter(r=>seen.has(r.from)&&seen.has(r.to)&&r.from!==r.to).map(r=>({id:str(r.id,80)||id(),from:r.from,to:r.to,label:str(r.label,120),detail:relationFields(r.detail),history:simpleRecords(r.history)}));
    p.chapters=(Array.isArray(raw.chapters)?raw.chapters:[]).slice(0,200).map(ch=>({
      id:str(ch.id,80)||id(),title:str(ch.title,200)||'無題の話',pages:(Array.isArray(ch.pages)?ch.pages:[]).slice(0,300).map(r=>{
        const pg=makePage(str(r.title,200)||'無題のページ');pg.id=str(r.id,80)||pg.id;pg.summary=str(r.summary,30000);pg.dialogue=str(r.dialogue,30000);pg.status=['構想','脚本','ネーム完成','作画完了'].includes(r.status)?r.status:'構想';
        pg.alternatives=(Array.isArray(r.alternatives)?r.alternatives:[]).slice(0,100).map(a=>({id:str(a.id,80)||id(),title:str(a.title,200)||'案',text:str(a.text)}));pg.chosen=pg.alternatives.some(a=>a.id===r.chosen)?r.chosen:'';
        const l=Object.hasOwn(layouts,r.board?.layout)?r.board.layout:'three';pg.board=makeBoard(l);
        for(let i=0;i<pg.board.panels.length;i++){const x=r.board?.panels?.[i];if(!x)continue;const pn=pg.board.panels[i];for(const k of ['scene','shot','caption','bubble'])pn[k]=str(x[k]);pn.bubbleX=clamp(x.bubbleX??.65,.12,.88);pn.bubbleY=clamp(x.bubbleY??.12,.1,.9);pn.figures=(Array.isArray(x.figures)?x.figures:[]).slice(0,20).map(f=>{let z=makeFigure(seen.has(f.characterId)?f.characterId:'',hex(f.color));z.id=str(f.id,80)||z.id;z.pose=Object.hasOwn(poseLibrary,f.pose)?f.pose:'立つ';z.x=clamp(f.x,-12,13);z.y=clamp(f.y,-12,13);z.scale=clamp(f.scale,.01,60);z.rotation=clamp(f.rotation,-180,180);z.flipped=!!f.flipped;for(const k in defaultJoints){if(Array.isArray(f.joints?.[k]))z.joints[k]=[clamp(f.joints[k][0],-2,2),clamp(f.joints[k][1],-2,2)]}return z})}
        return pg
      })
    }));
    if(!p.chapters.length)p.chapters=[makeChapter()];for(const ch of p.chapters)if(!ch.pages.length)ch.pages=[makePage()];return p
  });
  return {version:1,active:projects.some(p=>p.id===input.active)?input.active:projects[0].id,projects}
}
function openDB(){return new Promise((res,rej)=>{if(!globalThis.indexedDB)return rej(Error('IndexedDB unavailable'));let req=indexedDB.open(KEY,1);req.onupgradeneeded=()=>{req.result.createObjectStore('data')};req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error)})}
function dbGet(){return new Promise((res,rej)=>{let t=db.transaction('data','readonly'),r=t.objectStore('data').get('workspace');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function dbPut(x){return new Promise((res,rej)=>{let t=db.transaction('data','readwrite');t.objectStore('data').put(x,'workspace');t.oncomplete=res;t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
async function init(){try{db=await openDB()}catch(e){db=null}let saved=null,readFailed=false;try{saved=db?await dbGet():JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){readFailed=true}
  if(saved){try{state=normalize(saved)}catch(e){readFailed=true}}
  if(!state){let p=sample();state={version:1,active:p.id,projects:[p]}}
  if(readFailed){storageBlocked=true;toast('保存データの読み込みに失敗しました。上書きせずに表示しています。バックアップを復元してください。',6000)}
  else if(!saved)save();
  render();$('#saveStatus').textContent=storageBlocked?'復元が必要':'端末内保存';
}
let storageBlocked=false;
function save(){if(storageBlocked){$('#saveStatus').textContent='復元が必要';return}clearTimeout(saveTimer);$('#saveStatus').textContent='保存中…';saveTimer=setTimeout(flush,180)}
function flush(){clearTimeout(saveTimer);if(storageBlocked)return Promise.resolve(false);const copy=clone(state);saveChain=saveChain.catch(()=>{}).then(async()=>{try{if(db)await dbPut(copy);else localStorage.setItem(KEY,JSON.stringify(copy));$('#saveStatus').textContent='端末内保存';return true}catch(e){$('#saveStatus').textContent='保存エラー';toast('端末の保存容量を確認し、バックアップを保存してください。',4500);return false}});return saveChain}
function toast(text,ms=2400){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),ms)}
function project(){return state.projects.find(p=>p.id===state.active)||state.projects[0]}
function character(){return project().characters.find(c=>c.id===cid)||project().characters[0]}
function chapter(){return project().chapters.find(ch=>ch.id===chapterId)||project().chapters[0]}
function page(){return chapter()?.pages.find(p=>p.id===pageId)||chapter()?.pages[0]}
function panel(){return page()?.board.panels[panelIndex]||page()?.board.panels[0]}
function figure(){return panel()?.figures.find(f=>f.id===figureId)||panel()?.figures[0]}
function setTab(v){location.hash=v}
function syncSelection(){const c=character();cid=c?.id||'';const ch=chapter();chapterId=ch?.id||'';pageId=page()?.id||'';panelIndex=clamp(panelIndex,0,(page()?.board.panels.length||1)-1);figureId=figure()?.id||''}
const field=(label,name,val,wide=false,placeholder='')=>'<label class="field">'+esc(label)+(wide?'<textarea data-field="'+esc(name)+'" placeholder="'+esc(placeholder)+'">'+esc(val)+'</textarea>':'<input data-field="'+esc(name)+'" value="'+esc(val)+'" placeholder="'+esc(placeholder)+'">')+'</label>';
const head=(eyebrow,title,desc,actions='')=>'<section class="pagehead"><div><div class="eyebrow">'+eyebrow+'</div><h1>'+title+'</h1><p class="subtitle">'+desc+'</p></div><div class="actions">'+actions+'</div></section>';
const section=(title,content,actions='')=>'<section class="surface"><div class="surface-head"><h2>'+title+'</h2>'+actions+'</div><div class="surface-body">'+content+'</div></section>';
const btn=(label,fn,kind='secondary',extra='')=>'<button type="button" class="'+kind+'" data-action="'+fn+'" '+extra+'>'+label+'</button>';
function render(){if(!state)return;syncSelection();tab=['cast','story','board'].includes(location.hash.slice(1))?location.hash.slice(1):'cast';
  $$('.sidebar nav a').forEach(a=>{a.classList.toggle('active',a.dataset.tab===tab);a.setAttribute('aria-current',a.dataset.tab===tab?'page':'false')});
  $('#projectSelect').innerHTML=state.projects.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===state.active?'selected':'')+'>'+esc(p.name)+'</option>').join('');
  if(tab==='cast')renderCast();else if(tab==='story')renderStory();else renderBoard()
}
function routeRender(){if(drag)drag=null;undoBoard=[];render();window.scrollTo(0,0)}
function download(filename,data,type='application/json'){const blob=data instanceof Blob?data:new Blob([data],{type});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function fileName(s){return s.replace(/[\\/:*?"<>|]/g,'_').slice(0,80)||'manga'}
async function copy(text){try{await navigator.clipboard.writeText(text);toast('コピーしました');return true}catch(e){const el=document.createElement('textarea');el.value=text;document.body.append(el);el.select();try{const ok=document.execCommand('copy');toast(ok?'コピーしました':'コピーできませんでした');return ok}catch{toast('コピーできませんでした');return false}finally{el.remove()}}}
async function dialog(title,html,onOpen){const d=$('#dialog');$('#dialogContent').innerHTML='<h2>'+esc(title)+'</h2><div class="stack" style="margin-top:16px">'+html+'</div>';return new Promise(resolve=>{d.addEventListener('close',()=>{const ok=d.returnValue==='ok';resolve(ok?Object.fromEntries([...d.querySelectorAll('[name]')].map(e=>[e.name,e.value])):null)},{once:true});d.showModal();onOpen?.(d)})}
async function ask(title,label,value=''){const r=await dialog(title,'<label class="field">'+esc(label)+'<input name="value" value="'+esc(value)+'" autofocus required maxlength="200"></label>');return r?.value?.trim()||null}
async function confirmDelete(msg){return !!(await dialog('確認','<p style="margin:0;line-height:1.7">'+esc(msg)+'</p>'))}
function avatar(c){return '<span class="avatar" style="background:'+hex(c.color)+'">'+(c.refs[0]?'<img alt="" src="'+safeImage(c.refs[0])+'">':esc(c.name.slice(0,1)||'?'))+'</span>'}
function charOptions(v,allowBlank=false){return (allowBlank?'<option value="">汎用人物</option>':'')+project().characters.map(c=>'<option value="'+esc(c.id)+'" '+(v===c.id?'selected':'')+'>'+esc(c.name)+'</option>').join('')}
function renderCast(){
  const p=project(),c=character();
  const list='<section class="surface"><div class="surface-head"><h2>登場人物 <span class="pill">'+p.characters.length+'</span></h2>'+btn('＋','addChar','primary iconbutton')+'</div><div class="list">'+(p.characters.map(x=>'<button class="list-item '+(x.id===cid?'active':'')+'" data-action="selectChar" data-id="'+esc(x.id)+'">'+avatar(x)+'<span class="fill"><strong>'+esc(x.id===cid?c.name:x.name)+'</strong><small>'+esc(x.role||'役割未設定')+'</small></span></button>').join('')||'<div class="empty">キャラクターを追加してください。</div>')+'</div></section>';
  const setting=section('作品設定',field('世界観・ジャンル・作画方針','setting',p.setting,true,'作品全体の共通設定'));
  let detail=c?section('キャラクター設定', '<div class="stack"><div class="split">'+field('名前','name',c.name)+field('物語での役割','role',c.role)+field('年齢・属性','age',c.age)+'<label class="field">識別カラー<input type="color" data-field="color" value="'+hex(c.color)+'"></label></div><div class="split">'+field('容姿・特徴','appearance',c.appearance,true)+field('服装・小物','outfit',c.outfit,true)+field('性格・動機','personality',c.personality,true)+field('背景・経歴','background',c.background,true)+'</div>'+field('作画プロンプト・固定したい特徴','prompt',c.prompt,true,'画像生成時に繰り返し使う特徴')+'</div>','<div class="actions">'+btn('複製','duplicateChar')+btn('削除','deleteChar','danger')+'</div>'):'<section class="surface"><div class="surface-body"><div class="empty">左の「＋」から新しい登場人物を登録できます。<div style="margin-top:12px">'+btn('人物を追加','addChar','primary')+'</div></div></div></section>';
  const refs=c?section('参照画像', '<p class="muted">正面、横顔、表情、衣装などを保存できます。小さな画像は元形式のまま、高容量画像は端末用に縮小保存します。</p><div class="references">'+c.refs.map((img,i)=>'<div class="ref-tile"><img alt="参照画像 '+(i+1)+'" src="'+safeImage(img)+'">'+btn('×','removeRef','', 'data-index="'+i+'" aria-label="参照画像を削除"')+'</div>').join('')+(c.refs.length<8?'<button class="ref-tile add" type="button" data-action="uploadRef">＋ 画像を追加</button>':'')+'</div><input type="file" id="refFile" accept="image/png,image/jpeg,image/webp" multiple hidden>','<span class="pill">'+c.refs.length+' / 8</span>'):'';
  const graph=section('人物相関図','<div class="graph-wrap"><canvas id="relationCanvas" width="900" height="430" aria-label="登録された人物と関係"></canvas></div><div class="stack" style="margin-top:13px">'+(p.relations.map(r=>'<div class="rel-row"><div><strong>'+esc(p.characters.find(c=>c.id===r.from)?.name)+'</strong><div class="muted">'+esc(r.label)+'</div></div><span>→</span><strong>'+esc(p.characters.find(c=>c.id===r.to)?.name)+'</strong>'+btn('削除','deleteRel','danger','data-id="'+esc(r.id)+'"')+'</div>').join('')||'<p class="muted">関係を登録するとここに表示されます。</p>')+'</div>',btn('＋ 関係を追加','addRel','secondary',p.characters.length<2?'disabled':''));
  $('#app').innerHTML=head('CHARACTER FILE','キャラクター','登場人物の一貫性を保つため、設定と資料をまとめます。',btn('人物資料をコピー','copyCast')+btn('新規人物','addChar','primary'))+'<div class="two-col"><div class="stack">'+list+setting+'</div><div class="stack">'+detail+refs+graph+'</div></div>';
  drawGraph();const input=$('#refFile');if(input)input.onchange=async()=>{const who=character();for(const f of [...input.files].slice(0,8-who.refs.length)){try{who.refs.push(await resizeImage(f));who.v2.updated=when();who.v2.refInfo[who.refs.length-1]=createRecord(who.name+' 参照 '+who.refs.length,'',{category:'参照画像'})}catch(e){toast('画像を読み込めませんでした。PNG、JPEG、WebPをご利用ください。')}}save();render()};
}
function imageExt(src){return src.startsWith('data:image/png;')?'png':src.startsWith('data:image/webp;')?'webp':'jpg'}
async function resizeImage(file){if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('image');const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();if(file.size<1050000){const bytes=new Uint8Array(await file.arrayBuffer());let b64='';for(let i=0;i<bytes.length;i+=16384)b64+=String.fromCharCode(...bytes.subarray(i,i+16384));const src='data:'+file.type+';base64,'+btoa(b64);if(safeImage(src))return src}let rat=Math.min(1,2400/Math.max(img.width,img.height));const canvas=document.createElement('canvas');for(let step=0;step<10;step++){canvas.width=Math.max(1,Math.round(img.width*rat));canvas.height=Math.max(1,Math.round(img.height*rat));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);const src=canvas.toDataURL('image/jpeg',.9);if(safeImage(src))return src;rat*=.76}throw Error('image size')}finally{URL.revokeObjectURL(url)}}
function drawGraph(){const cv=$('#relationCanvas');if(!cv)return;const ctx=cv.getContext('2d'),W=cv.width,H=cv.height,p=project(),cs=p.characters.slice(0,25);ctx.clearRect(0,0,W,H);if(!cs.length){ctx.fillStyle='#69778c';ctx.font='22px system-ui';ctx.textAlign='center';ctx.fillText('人物を追加してください',W/2,H/2);return}
  const pos={};const n=cs.length;cs.forEach((c,i)=>{const a=2*Math.PI*i/n-Math.PI/2;pos[c.id]=n===1?[W/2,H/2]:[W/2+Math.cos(a)*Math.min(310,80+n*40),H/2+Math.sin(a)*155]});ctx.lineWidth=2;ctx.font='16px system-ui';ctx.textAlign='center';
  p.relations.forEach(r=>{const a=pos[r.from],b=pos[r.to];if(!a||!b)return;ctx.strokeStyle='#93a2bd';ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;const t=r.label.slice(0,15),w=ctx.measureText(t).width+14;ctx.fillStyle='#fff';ctx.fillRect(x-w/2,y-12,w,24);ctx.fillStyle='#42516a';ctx.fillText(t,x,y+6)});
  cs.forEach(c=>{const [x,y]=pos[c.id];ctx.fillStyle=hex(c.color);ctx.beginPath();ctx.arc(x,y,28,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 24px system-ui';ctx.fillText(c.name.slice(0,1),x,y+8);ctx.fillStyle='#18243b';ctx.font='bold 18px system-ui';ctx.fillText(c.name.slice(0,12),x,y+49)});
}
function renderStory(){
 const p=project(),ch=chapter(),pg=page();
 const list='<section class="surface"><div class="surface-head"><h2>話・ページ</h2>'+btn('＋ 話','addChapter','primary')+'</div><div class="list pages-list">'+p.chapters.map((c,idx)=>'<div class="chapter-title"><span>'+esc(c.title)+'</span><div class="actions">'+btn('＋','addPage','quiet iconbutton','data-id="'+esc(c.id)+'" aria-label="ページ追加"')+btn('⋯','editChapter','quiet iconbutton','data-id="'+esc(c.id)+'" aria-label="話を編集"')+'</div></div>'+c.pages.map((x,i)=>'<button class="list-item page-list-item '+(x.id===pg?.id?'active':'')+'" data-action="selectPage" data-chapter="'+esc(c.id)+'" data-id="'+esc(x.id)+'"><span class="pill">'+String(i+1).padStart(2,'0')+'</span><span class="fill"><strong>'+esc(x.title)+'</strong><small>'+esc(x.status)+'</small></span></button>').join('')).join('')+'</div></section>';
 const detail=section('ページの脚本','<div class="stack"><div class="split">'+field('ページタイトル','title',pg.title)+'<label class="field">制作ステータス<select data-field="status">'+['構想','脚本','ネーム完成','作画完了'].map(s=>'<option '+(pg.status===s?'selected':'')+'>'+s+'</option>').join('')+'</select></label></div>'+field('ページの展開・演出','summary',pg.summary,true,'このページで起きること')+field('セリフ・ナレーション','dialogue',pg.dialogue,true,'人物名「セリフ」')+'</div>','<div class="actions">'+btn('複製','duplicatePage')+btn('削除','deletePage','danger',ch.pages.length===1?'disabled':'')+'</div>');
 const candidates=section('アイデアの比較・採用','<div class="stack">'+(pg.alternatives.map(a=>'<article class="candidate '+(pg.chosen===a.id?'selected':'')+'"><div class="labeled"><h3>'+esc(a.title)+'</h3>'+(pg.chosen===a.id?'<span class="pill on">採用中</span>':'<span class="pill">候補</span>')+'</div><p>'+esc(a.text)+'</p><div class="actions">'+btn(pg.chosen===a.id?'採用を解除':'この案を採用','chooseAlt',pg.chosen===a.id?'secondary':'primary','data-id="'+esc(a.id)+'"')+btn('編集','editAlt','secondary','data-id="'+esc(a.id)+'"')+btn('削除','deleteAlt','danger','data-id="'+esc(a.id)+'"')+'</div></article>').join('')||'<div class="empty">AIに提案された案、別の展開、修正版などを登録できます。</div>')+'</div>',btn('＋ 案を追加','addAlt','primary'));
 const prompt=section('作画AIへの指示','<p class="muted">作品設定・登場人物・採用案・コマの演出を統合したテキストプロンプトを生成します。</p><textarea class="promptbox" id="storyPrompt" readonly>'+esc(buildPrompt())+'</textarea><div class="actions" style="margin-top:10px">'+btn('テキストをコピー','copyPrompt','primary')+btn('ネーム工房を開く','goBoard')+'</div>');
 $('#app').innerHTML=head('STORY DESK','ストーリー','作品の展開を話数・ページ単位で整理し、採用する案を決定します。',btn('ページを追加','addPage','primary','data-id="'+esc(ch.id)+'"'))+'<div class="two-col"><div class="stack">'+list+section('作品設定',field('世界観・ジャンル・作画方針','setting',p.setting,true))+'</div><div class="stack">'+detail+candidates+prompt+'</div></div>'
}
function characterText(c){return [c.name+(c.role?'（'+c.role+'）':''),c.age?'属性: '+c.age:'',c.appearance?'容姿: '+c.appearance:'',c.outfit?'服装: '+c.outfit:'',c.personality?'性格: '+c.personality:'',c.background?'背景: '+c.background:'',c.prompt?'作画特徴: '+c.prompt:''].filter(Boolean).join('\n')}
function buildPrompt(pg=page()){
  const p=project(),ch=chapter(),adopted=pg.alternatives.find(a=>a.id===pg.chosen);
  return ['漫画作画指示：'+p.name,'話数：'+ch.title+' ／ '+pg.title,'作品の共通設定：'+p.setting,'【登場人物】\n'+p.characters.map(characterText).join('\n\n'),'【ページの展開】\n'+pg.summary,'【セリフ】\n'+pg.dialogue,adopted?'【採用案】\n'+adopted.title+'\n'+adopted.text:'','【コマ構成】\n右から左、上から下の順に読みます。\n'+groupedPanels(pg).map((pn,i)=>(pn.scene===undefined?'所属なし':'コマ'+(i+1))+'：'+[pn.shot,pn.scene,pn.caption,pn.bubble?'セリフ「'+pn.bubble+'」':'',pn.figures.map(f=>{let c=p.characters.find(c=>c.id===f.characterId);return (c?.name||'人物')+'・'+f.pose+'（位置 '+Math.round(f.x*100)+'%, '+Math.round(f.y*100)+'%、倍率 '+f.scale.toFixed(2)+'、向き '+(f.flipped?'左':'右')+'）'}).join(' / ')].filter(Boolean).join(' ／ ')).join('\n'),'添付する画像ネームの構図・人物の位置・ポーズ・読み順を維持する。キャラクター参照画像を別途添付し、顔、髪型、衣装の一貫性を保つ。'].filter(Boolean).join('\n\n')
}
const PW=800,PH=1120,M=28;
function rectFor(i,b=page().board){const [x,y,w,h]=layouts[b.layout][i],a=PW-2*M,z=PH-2*M;return {x:M+x*a,y:M+y*z,w:w*a,h:h*z}}
function miniLayout(k){return '<span class="mini-page">'+layouts[k].map(([x,y,w,h])=>'<i style="left:'+x*100+'%;top:'+y*100+'%;width:'+w*100+'%;height:'+h*100+'%"></i>').join('')+'</span>'}
function range(label,key,v,min,max,step){return '<label class="range-row"><span>'+label+'</span><input type="range" data-fig="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"><output data-out="'+key+'">'+(+v).toFixed(step<1?2:0)+'</output></label>'}
function renderBoard(){
 const pg=page(),b=pg.board,pn=panel(),f=figure(),p=project();
 const pageSelect='<select id="boardPage" aria-label="編集するページ">'+p.chapters.map(ch=>'<optgroup label="'+esc(ch.title)+'">'+ch.pages.map(x=>'<option value="'+esc(ch.id+'|'+x.id)+'" '+(x.id===pg.id?'selected':'')+'>'+esc(x.title)+'</option>').join('')+'</optgroup>').join('')+'</select>';
 const tools='<div class="board-toolbar">'+pageSelect+'<div class="actions">'+btn('元に戻す','undoBoard','secondary',undoBoard.length?'':'disabled')+btn('PNGを保存','exportPNG','primary')+'</div></div><div class="board-stage"><canvas id="paper" width="'+PW+'" height="'+PH+'" aria-label="コマ割りエディタ。コマと人物を選択してドラッグできます。"></canvas><p class="helptext" style="margin:0">2本指またはCtrl＋スクロールで拡大・縮小。重なりは長押しで選択。青い関節を動かすとポーズを調整できます。</p></div>';
 const layout=section('コマ割り','<div class="layout-options">'+Object.keys(layouts).map(k=>'<button title="'+layoutNames[k]+'" aria-label="'+layoutNames[k]+'" class="layout-choice '+(b.layout===k?'active':'')+'" data-action="layout" data-id="'+k+'">'+miniLayout(k)+'</button>').join('')+'</div><div class="hr"></div><div class="panelbar">'+b.panels.map((_,i)=>btn('コマ '+(i+1),'selectPanel',i===panelIndex?'primary active':'secondary','data-index="'+i+'"')).join('')+'</div><p class="helptext">右上から左下へ読む日本の漫画形式です。</p>');
 const camera=section('演出・セリフ','<div class="stack"><label class="field">カメラサイズ<select data-panel="shot">'+['ロング','フルショット','ミディアム','バストアップ','アップ','極端なアップ'].map(x=>'<option '+(x===pn.shot?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+fieldPanel('場面・背景','scene',pn.scene,true)+fieldPanel('セリフ（吹き出し）','bubble',pn.bubble,true)+fieldPanel('キャプション','caption',pn.caption,false)+'<div class="split"><label class="field">吹き出し横位置<input type="range" data-panel="bubbleX" min=".12" max=".88" step=".01" value="'+pn.bubbleX+'"></label><label class="field">縦位置<input type="range" data-panel="bubbleY" min=".1" max=".9" step=".01" value="'+pn.bubbleY+'"></label></div></div>');
 const figChips=pn.figures.map(x=>{const ch=p.characters.find(c=>c.id===x.characterId);return '<button class="figure-chip '+(x.id===figureId?'active':'')+'" data-action="selectFigure" data-id="'+esc(x.id)+'"><span class="dot" style="background:'+hex(x.color)+'"></span>'+(x.v2?.locked?'固定中・':'')+esc(ch?.name||'人物')+'</button>'}).join('');
 const edit=f?'<div class="stack">'+objectLayerControls(f,'figure')+vb(f.v2?.locked?'人物の固定を解除':'この人物を固定','lockFigure','aria-pressed="'+!!f.v2?.locked+'"')+'<label class="field">登場人物<select data-fig="characterId">'+charOptions(f.characterId,true)+'</select></label><label class="field">ポーズ<select data-fig="pose">'+Object.keys(poseLibrary).map(x=>'<option '+(x===f.pose?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+range('左右位置','x',f.x,Math.min(.01,f.x),Math.max(.99,f.x),.01)+range('上下位置','y',f.y,Math.min(.01,f.y),Math.max(.99,f.y),.01)+range('大きさ','scale',f.scale,Math.min(.2,f.scale),Math.max(2.5,f.scale),.05)+range('回転','rotation',f.rotation,-180,180,1)+'<div class="actions">'+btn('左右反転','flipFigure')+btn('ポーズをリセット','resetPose')+btn('削除','deleteFigure','danger')+'</div></div>':'<div class="empty">人物を置いて構図を作ります。</div>';
 const figs=section('人物配置','<div class="stack"><div class="figure-list">'+figChips+'</div>'+edit+'</div>',btn('＋ 人物','addFigure','primary'));
 const copybox=section('AI作画用データ','<p class="muted">PNGの画像ネームと、登場人物・演出のテキストを作画AIに渡せます。</p><div class="actions">'+btn('指示をコピー','copyPrompt','primary')+btn('脚本へ戻る','goStory')+'</div>');
 $('#app').innerHTML=head('PANEL ATELIER','ネーム工房','構図・人物のポーズ・セリフを、画像ネームとして作成します。',btn('指示をコピー','copyPrompt'))+'<div class="board-grid"><div class="surface"><div class="surface-body">'+tools+'</div></div><div class="stack inspector">'+layout+figs+camera+copybox+'</div></div>';
 $('#boardPage').onchange=e=>{const [ch,pg]=e.target.value.split('|');chapterId=ch;pageId=pg;panelIndex=0;figureId='';undoBoard=[];render()};
 drawPaper($('#paper'),true);attachCanvas();
}
function fieldPanel(label,name,value,wide){return '<label class="field">'+label+(wide?'<textarea data-panel="'+name+'">'+esc(value)+'</textarea>':'<input data-panel="'+name+'" value="'+esc(value)+'">')+'</label>'}
function rounded(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function textLines(ctx,text,maxW,maxLines=4){let list=[],s='';for(const char of String(text)){if(char==='\n'||ctx.measureText(s+char).width>maxW){list.push(s);s=char==='\n'?'':char;if(list.length>=maxLines)return list} else s+=char}if(s)list.push(s);return list.slice(0,maxLines)}
function phys(f,r,j){const size=Math.min(r.w,r.h)*.37*f.scale,theta=f.rotation*Math.PI/180;const x=j[0]*(f.flipped?-1:1)*size,y=j[1]*size;return [r.x+f.x*r.w+x*Math.cos(theta)-y*Math.sin(theta),r.y+f.y*r.h+x*Math.sin(theta)+y*Math.cos(theta)]}
function invPhys(f,r,x,y){const size=Math.min(r.w,r.h)*.37*f.scale,theta=f.rotation*Math.PI/180;const tx=x-r.x-f.x*r.w,ty=y-r.y-f.y*r.h;return [clamp((tx*Math.cos(theta)+ty*Math.sin(theta))/size*(f.flipped?-1:1),-2,2),clamp((-tx*Math.sin(theta)+ty*Math.cos(theta))/size,-2,2)]}
function drawFigure(ctx,f,r,editing){const pp={};for(const k in f.joints)pp[k]=phys(f,r,f.joints[k]);let size=Math.min(r.w,r.h)*.37*f.scale;const ratios=figureRatios(f),hr=size*ratios.head;size*=ratios.body;const w=Math.max(f.v2?.heads?3:5,size*.12);const tone=hex(f.color);
 const stroke=(a,b,thick,c)=>{ctx.lineWidth=thick;ctx.strokeStyle=c;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(...pp[a]);ctx.lineTo(...pp[b]);ctx.stroke()};
 const segments=[['neck','ls'],['neck','rs'],['ls','le'],['le','lh'],['rs','re'],['re','rh'],['hip','lk'],['lk','lf'],['hip','rk'],['rk','rf']];
 segments.forEach(([a,b])=>{stroke(a,b,w+2,'#47515e');stroke(a,b,w,'#c5cbd4')});
 ctx.fillStyle='#b8c4d4';ctx.strokeStyle='#465361';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(...pp.ls);ctx.lineTo(...pp.rs);ctx.lineTo(...pp.hip);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle='#aab7c8';ctx.beginPath();ctx.ellipse(...pp.hip,size*.20,size*.11,f.rotation*Math.PI/180,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.fillStyle='#e3e7ed';ctx.beginPath();ctx.ellipse(...pp.head,hr*(f.v2?.heads ? .88 : .75),hr,f.rotation*Math.PI/180,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.strokeStyle='#9aa5b2';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(pp.head[0]-hr*.50,pp.head[1]);ctx.lineTo(pp.head[0]+hr*.50,pp.head[1]);ctx.stroke();
 ctx.fillStyle=tone;ctx.beginPath();ctx.arc(...pp.neck,Math.max(3,size*.045),0,2*Math.PI);ctx.fill();if(editing){ctx.strokeStyle='#2461df';ctx.fillStyle='#fff';ctx.lineWidth=2;for(const k of Object.keys(pp)){ctx.beginPath();ctx.arc(...pp[k],Math.max(5,Math.min(9,size*.043)),0,Math.PI*2);ctx.fill();ctx.stroke()}}
 const name=project().characters.find(c=>c.id===f.characterId)?.name;if(name&&boardMode!=='guide'){ctx.font='bold '+Math.max(10,Math.min(17,size*.12))+'px system-ui';ctx.textAlign='center';const lx=pp.hip[0],ly=pp.hip[1]+size*.17;const tw=ctx.measureText(name).width+10;ctx.fillStyle='rgba(255,255,255,.92)';rounded(ctx,lx-tw/2,ly-12,tw,18,5);ctx.fill();ctx.fillStyle='#28384a';ctx.fillText(name,lx,ly+1)}
}
function paintBoardFigure(ctx,f,r,selected,pn){
 ctx.save();clipFigure(ctx,f,r);paintVisibleFigure(ctx,f,r,selected,pn);ctx.restore();if(selected)showFigureHandles(ctx,f,r)
}
function paintVisibleFigure(ctx,f,r,selected,pn){drawFigure(ctx,f,r,selected);
 if(pn.v2.backdrop==='shadow'){ctx.save();ctx.strokeStyle='#111';ctx.lineWidth=Math.min(r.w,r.h)*.065*f.scale;ctx.lineCap='round';for(const limb of [['lh','le','ls','neck','rs','re','rh'],['lf','lk','hip','rk','rf'],['neck','hip']]){ctx.beginPath();limb.forEach((k,j)=>ctx[j?'lineTo':'moveTo'](...phys(f,r,f.joints[k])));ctx.stroke()}ctx.fillStyle='#111';ctx.beginPath();ctx.ellipse(...phys(f,r,f.joints.head),ctx.lineWidth,ctx.lineWidth*1.25,f.rotation*Math.PI/180,0,2*Math.PI);ctx.fill();ctx.restore()}}
function drawPaper(canvas,editing=false,indices=stackIndices(page().board),b=page().board){
 if(!canvas)return;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,PW,PH);ctx.fillStyle='#fff';ctx.fillRect(0,0,PW,PH);
 const ordered=!!b.layerOrder?.length;
 indices.forEach(i=>{const pn=b.panels[i],r=rectFor(i,b);ctx.save();ctx.beginPath();panelPath(ctx,pn,r);ctx.clip();paintBackdrop(ctx,r,pn.v2);
 // Faint perspective horizon and camera composition guide, omitted from clean export.
 if(editing){ctx.strokeStyle='#e0e5ec';ctx.lineWidth=1;ctx.setLineDash([4,6]);for(let k=1;k<3;k++){ctx.beginPath();ctx.moveTo(r.x+r.w*k/3,r.y);ctx.lineTo(r.x+r.w*k/3,r.y+r.h);ctx.stroke();ctx.beginPath();ctx.moveTo(r.x,r.y+r.h*k/3);ctx.lineTo(r.x+r.w,r.y+r.h*k/3);ctx.stroke()}ctx.setLineDash([])}
 if(pn.v2.overflow){ctx.restore();ctx.save()}
 if(!ordered)for(const f of pn.figures)paintBoardFigure(ctx,f,r,editing&&i===panelIndex&&f.id===figureId,pn);
 if(pn.scene&&boardMode!=='guide'){ctx.font='15px system-ui';ctx.textAlign='left';ctx.fillStyle='#526073';const lines=textLines(ctx,pn.scene,r.w-22,2);let y=r.y+r.h-15-lines.length*16;ctx.fillStyle='rgba(255,255,255,.86)';ctx.fillRect(r.x+5,y-15,r.w-10,lines.length*18+8);ctx.fillStyle='#526073';lines.forEach((l,j)=>ctx.fillText(l,r.x+11,y+j*18))}
 if(pn.caption&&boardMode!=='guide'){ctx.font='bold 15px system-ui';ctx.textAlign='left';const lines=textLines(ctx,pn.caption,r.w*.7-16,2);const width=Math.min(r.w*.7,Math.max(...lines.map(l=>ctx.measureText(l).width))+18);const height=lines.length*19+12;ctx.fillStyle='#fff';ctx.strokeStyle='#252d36';ctx.lineWidth=1.5;ctx.fillRect(r.x+9,r.y+9,width,height);ctx.strokeRect(r.x+9,r.y+9,width,height);ctx.fillStyle='#252d36';lines.forEach((l,j)=>ctx.fillText(l,r.x+17,r.y+28+j*19))}
 if(pn.bubble&&boardMode==='guide')drawBubble(ctx,{...makeBubble('','','round'),x:pn.bubbleX,y:pn.bubbleY},r,false);
 if(pn.bubble&&boardMode!=='guide'){const fs=Math.max(12,Math.min(18,r.w*.055));ctx.font=fs+'px system-ui';ctx.textAlign='center';const max=Math.max(55,r.w*.50),lines=textLines(ctx,pn.bubble,max-10,6),ww=Math.min(max+24,Math.max(60,...lines.map(l=>ctx.measureText(l).width))+28),hh=lines.length*(fs+5)+24;
 const x=clamp(r.x+pn.bubbleX*r.w-ww/2,r.x+4,r.x+r.w-ww-4),y=clamp(r.y+pn.bubbleY*r.h-hh/2,r.y+4,r.y+r.h-hh-10);ctx.fillStyle='#fff';ctx.strokeStyle='#242b35';ctx.lineWidth=2;rounded(ctx,x,y,ww,hh,Math.min(22,hh*.35));ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(x+ww*.32,y+hh-1);ctx.lineTo(x+ww*.24,y+hh+13);ctx.lineTo(x+ww*.45,y+hh-1);ctx.fill();ctx.stroke();ctx.fillStyle='#222';lines.forEach((l,j)=>ctx.fillText(l,x+ww/2,y+21+j*(fs+5)))}
 ctx.restore();ctx.save();if(!pn.v2.overflow||pn.v2.replacement){ctx.beginPath();panelPath(ctx,pn,r);ctx.clip()}
 drawPanelExtras(ctx,pn,i,r,canvas,editing,ordered);ctx.restore();
 if(pn.v2.border||editing){ctx.save();ctx.strokeStyle=editing&&i===panelIndex?'#2856d9':'#1c232d';ctx.lineWidth=editing&&i===panelIndex?5:pn.v2.border||1;if(!pn.v2.border){ctx.setLineDash([5,6]);ctx.globalAlpha=.55}panelPath(ctx,pn,r);ctx.stroke();ctx.restore()}
 if(editing){ctx.fillStyle=i===panelIndex?'#2856d9':'#1d293e';ctx.fillRect(r.x+3,r.y+3,27,23);ctx.fillStyle='#fff';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.fillText(i+1,r.x+16,r.y+19);
 if(pn.v2.camera&&Object.hasOwn(cameraOptions,pn.v2.camera)){const label=cameraOptions[pn.v2.camera];ctx.fillStyle='#1d293e';ctx.fillRect(r.x+32,r.y+3,ctx.measureText(label).width+12,23);ctx.fillStyle='#fff';ctx.textAlign='left';ctx.fillText(label,r.x+38,r.y+19)}}
 });
 if(ordered)paintObjectLayers(ctx,b,indices,editing);
 else if(boardMode!=='art')for(const i of indices)for(const o of b.panels[i].v2.bubbles)if(o.overflow)drawBubble(ctx,o,rectFor(i,b),editing&&i===panelIndex&&selectedOverlay===o.id)
}
function pushUndo(){undoBoard.push(clone(page().board));if(undoBoard.length>35)undoBoard.shift();let e=$('[data-action="undoBoard"]');if(e)e.disabled=false}
function attachCanvas(){const cv=$('#paper');const coords=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*PW/r.width,(e.clientY-r.top)*PH/r.height]};
 cv.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();const [x,y]=coords(e),b=page().board;const i=frontPanel(b,x,y);if(i<0)return;panelIndex=i;const pn=b.panels[i],r=rectFor(i,b);let selected=pn.figures.find(f=>f.id===figureId),joint='';
 if(selected&&!selected.v2.locked&&!selectedOverlay&&boardMode==='normal'&&boardPanelTab==='objects'){
  const {cx,cy,corners}=figureHandles(selected,r);
  const hit=Math.min(34,16*PW/cv.getBoundingClientRect().width);
  if(corners.some(([u,v])=>Math.hypot(x-u,y-v)<hit)){
   pushUndo();drag={...dragStart(selected,'figures',r,x,y,e.pointerId),f:selected,resize:{cx,cy,d:Math.max(1,Math.hypot(x-cx,y-cy))}};
   cv.setPointerCapture(e.pointerId);return
  }
 }
 if(selected&&inFigureCrop(selected,r,x,y)){let best=17;for(const [k,j] of Object.entries(selected.joints)){let q=phys(selected,r,j),d=Math.hypot(x-q[0],y-q[1]);if(d<best){best=d;joint=k}}}
 if(!joint){selected=objectLayers(b).filter(t=>t.i===i&&t.kind==="figure").map(t=>t.x).reverse().find(f=>{if(!inFigureCrop(f,r,x,y))return false;const ps=Object.values(f.joints).map(j=>phys(f,r,j));const xx=ps.map(p=>p[0]),yy=ps.map(p=>p[1]);return x>Math.min(...xx)-20&&x<Math.max(...xx)+20&&y>Math.min(...yy)-25&&y<Math.max(...yy)+25})}
 if(!selected){figureId=pn.figures[0]?.id||'';render();return}
 figureId=selected.id;selectedOverlay='';commonStep('select',selected);if(selected.v2?.locked){render();return}pushUndo();drag={...dragStart(selected,'figures',r,x,y,e.pointerId),f:selected,joint};cv.setPointerCapture(e.pointerId);drawPaper(cv,true)
 });
 cv.addEventListener('pointermove',e=>{if(!drag||drag.pointer!==e.pointerId)return;const [x,y]=coords(e),d=drag;if(d.resize){
  const {cx,cy,d:dist}=d.resize;
  d.f.scale=clamp(d.start.scale*Math.hypot(x-cx,y-cy)/dist,.01,60)
 }else if(d.joint)d.f.joints[d.joint]=invPhys(d.f,d.r,x,y,d.joint);else dragAcross(d,x,y);drawPaper(cv,true)});
 const stop=e=>{if(!drag||drag.pointer!==e.pointerId)return;if(e.type==="pointercancel")cancelTransfer(drag);
 else{
  const {f,start,joint,resize}=drag;
  if(resize&&Math.abs(f.scale-start.scale)>.003)stepPart('scale',f,null,'figures');
  if(joint&&/^[lr][ehkf]$/.test(joint)&&Math.hypot(...f.joints[joint].map((n,i)=>n-start.joints[joint][i]))>.01)stepPart('joint',f,null,'figures');
  if(!joint&&!resize&&Math.hypot(f.x-start.x,f.y-start.y)>.003){stepPart('move',f,null,'figures');if(panelIndex===1)introAdvance('move')}
 }
 drag=null;save();render()};
 cv.addEventListener('pointerup',stop);cv.addEventListener('pointercancel',stop);
}
async function act(el){const a=el.dataset.action,k=el.dataset.id,idx=Number(el.dataset.index),p=project(),c=character(),ch=chapter(),pg=page(),pn=panel(),f=figure();
 switch(a){
 case 'addChar':{const name=await ask('新規キャラクター','名前','');if(!name)return;const n=makeChar(name,'',colors[p.characters.length%colors.length]);n.v2=extraCharacter(n);n.v2.updated=when();p.characters.push(n);cid=n.id;break}
 case 'selectChar':cid=k;render();return;
 case 'duplicateChar':{const n=clone(c);n.id=id();n.name=c.name+'（複製）';n.v2=extraCharacter(n);n.v2.updated=when();p.characters.push(n);cid=n.id;break}
 case 'deleteChar':if(!await confirmDelete(c.name+' を削除しますか？ 相関図とネーム内の人物リンクも解除します。'))return;p.characters=p.characters.filter(x=>x.id!==c.id);p.relations=p.relations.filter(r=>r.from!==c.id&&r.to!==c.id);for(const cp of p.chapters)for(const pa of cp.pages)for(const pa2 of pa.board.panels)for(const fx of pa2.figures)if(fx.characterId===c.id)fx.characterId='';cid='';break;
 case 'copyCast':await copy(p.name+'\n'+p.setting+'\n\n'+p.characters.map(characterText).join('\n\n'));return;
 case 'uploadRef':$('#refFile').click();return;
 case 'removeRef':if(!await confirmDelete('参照画像を削除しますか？'))return;c.refs.splice(idx,1);c.v2.refInfo?.splice(idx,1);break;
 case 'addRel':{const r=await dialog('人物の関係を追加','<label class="field">人物 A<select name="from">'+charOptions(p.characters[0]?.id)+'</select></label><label class="field">人物 B<select name="to">'+charOptions(p.characters[1]?.id)+'</select></label><label class="field">関係性<input name="label" placeholder="例：友人、家族、ライバル" required maxlength="120"></label>');if(!r)return;if(r.from===r.to||!r.label.trim()){toast('異なる人物と関係性を入力してください');return}p.relations.push({id:id(),from:r.from,to:r.to,label:r.label.trim()});break}
 case 'deleteRel':p.relations=p.relations.filter(r=>r.id!==k);break;
 case 'addChapter':{const name=await ask('話を追加','話のタイトル','第'+(p.chapters.length+1)+'話');if(!name)return;const z=makeChapter(name);p.chapters.push(z);chapterId=z.id;pageId=z.pages[0].id;panelIndex=0;break}
 case 'addPage':{const chapter=p.chapters.find(x=>x.id===k)||ch,name=await ask('新規ページ','タイトル','ページ '+(chapter.pages.length+1));if(!name)return;const z=makePage(name);chapter.pages.push(z);chapterId=chapter.id;pageId=z.id;panelIndex=0;break}
 case 'editChapter':{const z=p.chapters.find(x=>x.id===k);const r=await dialog('話の編集','<label class="field">話のタイトル<input name="title" value="'+esc(z.title)+'" required></label>'+(p.chapters.length>1?'<label class="field">操作<select name="operation"><option value="rename">タイトル変更</option><option value="delete">話とページを削除</option></select></label>':''));if(!r)return;if(r.operation==='delete'){if(!await confirmDelete(z.title+' と全ページを削除しますか？'))return;p.chapters=p.chapters.filter(x=>x.id!==z.id);chapterId='';pageId='';panelIndex=0}else if(r.title.trim())z.title=r.title.trim();break}
 case 'selectPage':chapterId=el.dataset.chapter;pageId=k;panelIndex=0;figureId='';undoBoard=[];render();return;
 case 'duplicatePage':{const z=clone(pg);z.id=id();z.title+='（複製）';ch.pages.splice(ch.pages.findIndex(x=>x.id===pg.id)+1,0,z);pageId=z.id;panelIndex=0;figureId='';break}
 case 'deletePage':if(ch.pages.length<2)return;if(!await confirmDelete(pg.title+' を削除しますか？'))return;ch.pages=ch.pages.filter(x=>x.id!==pg.id);pageId='';panelIndex=0;figureId='';break;
 case 'addAlt':case 'editAlt':{const old=pg.alternatives.find(x=>x.id===k);const r=await dialog(old?'案を編集':'アイデア案を追加','<label class="field">案の名前<input name="title" value="'+esc(old?.title||'')+'" required></label><label class="field">内容<textarea name="text" rows="5">'+esc(old?.text||'')+'</textarea></label>');if(!r||!r.title.trim())return;if(old){old.title=r.title.trim();old.text=r.text}else pg.alternatives.push({id:id(),title:r.title.trim(),text:r.text});break}
 case 'chooseAlt':pg.chosen=pg.chosen===k?'':k;break;
 case 'deleteAlt':if(!await confirmDelete('この案を削除しますか？'))return;pg.alternatives=pg.alternatives.filter(x=>x.id!==k);if(pg.chosen===k)pg.chosen='';break;
 case 'copyPrompt':await copy(buildPrompt());return;
 case 'goBoard':setTab('board');return;
 case 'goStory':setTab('story');return;
 case 'selectPanel':panelIndex=idx;figureId='';render();return;
 case 'selectFigure':figureId=k;render();return;
 case 'layout':{if(!layouts[k]||k===pg.board.layout)return;const old=pg.board.panels,n=layouts[k].length;if(n<old.length&&old.slice(n).some(x=>x.figures.length||x.scene||x.caption||x.bubble)){if(!await confirmDelete('コマ数を減らすと後半の内容が消えます。元に戻すことはできます。変更しますか？'))return}pushUndo();pg.board={paper:pg.board.paper,layout:k,panels:layouts[k].map((_,i)=>old[i]||makePanel())};if(k==='two')introAdvance('two');panelIndex=0;figureId='';break}
 case 'addFigure':{if(pn.figures.length>=20){toast('1コマの人物は20人までです。');return}const r=await dialog('人物を配置','<label class="field">登場人物<select name="char">'+charOptions('',true)+'</select></label><label class="field">ポーズ<select name="pose">'+Object.keys(poseLibrary).map(x=>'<option>'+x+'</option>').join('')+'</select></label>');if(!r)return;pushUndo();const ca=p.characters.find(c=>c.id===r.char),z=makeFigure(r.char,ca?.color||colors[pn.figures.length%colors.length]);z.pose=r.pose;z.joints=clone(poseLibrary[r.pose]);z.x=pn.figures.length?clamp(.5+(pn.figures.length%2?-1:1)*.2,.15,.85):.5;pn.figures.push(z);figureId=z.id;selectedOverlay='';stepPart('place',z,null,'figures');if(panelIndex<2)introAdvance(panelIndex?'second':'first');break}
 case 'flipFigure':if(!f||f.v2?.locked)return;pushUndo();f.flipped=!f.flipped;stepPart('flip',f,null,'figures');break;
 case 'resetPose':if(!f||f.v2?.locked)return;pushUndo();f.joints=clone(poseLibrary[f.pose]);break;
 case 'deleteFigure':if(!f||f.v2?.locked)return;pushUndo();pn.figures=pn.figures.filter(x=>x.id!==f.id);figureId='';break;
 case 'undoBoard':if(!undoBoard.length)return;pg.board=undoBoard.pop();restoreDragSelection(pg.board);introAdvance('undo');if(p.v2.lesson?.course==='common'){const restored=pg.board.panels.flatMap(x=>x.v2.bubbles).find(o=>o.id===p.v2.lesson.target);if(restored)commonStep('undo',restored)}figureId=figure()?.id||'';break;
 case 'exportPNG':{const canvas=document.createElement('canvas');canvas.width=PW;canvas.height=PH;drawPaper(canvas,false);canvas.toBlob(blob=>{if(blob)download(fileName(p.name+'_'+pg.title)+'.png',blob,'image/png');else toast('PNGの生成に失敗しました')},'image/png');return}
 case 'renameProject':{const name=await ask('作品名を変更','作品名',p.name);if(!name)return;p.name=name;break}
 case 'deleteProject':if(!await confirmDelete(p.name+' を削除しますか？ バックアップを推奨します。'))return;state.projects=state.projects.filter(x=>x.id!==p.id);if(!state.projects.length)state.projects=[makeProject()];state.active=state.projects[0].id;cid='';chapterId='';pageId='';undoBoard=[];break;
 default:return
 }
 save();render()
}
function updateField(el){const k=el.dataset.field,v=el.value;
 if(k==='setting')project().setting=v;
 else if(tab==='cast'&&character()&&['name','role','age','color','appearance','outfit','personality','background','prompt'].includes(k)){character().v2.updated=when();character()[k]=k==='color'?hex(v):v;if(k==='name'||k==='role'){const li=$('.list-item.active');const target=li?.querySelector(k==='name'?'strong':'small');if(target)target.textContent=v||'未設定'}if(k==='name'||k==='color')drawGraph()}
 else if(tab==='story'&&['title','status','summary','dialogue'].includes(k)){page()[k]=v;if(k==='title'||k==='status'){const li=$('.list-item.active');const target=li?.querySelector(k==='title'?'strong':'small');if(target)target.textContent=v||'未設定'}}
 const pr=$('#storyPrompt');if(pr)pr.value=buildPrompt();save()
}
let rangeUndo=null;
$('#app').addEventListener('click',e=>{const el=e.target.closest('[data-action]');if(el&&!el.disabled){act(el).catch(err=>{console.error(err);toast('処理に失敗しました。')})}});
$('#app').addEventListener('pointerdown',e=>{if(e.target.matches('input[type=range][data-fig],input[type=range][data-panel]')){pushUndo();rangeUndo=e.target}});
$('#app').addEventListener('input',e=>{const el=e.target;if(el.matches('[data-field]'))updateField(el);
 else if(el.matches('[data-panel]')){const k=el.dataset.panel;if(el.type==='range'){panel()[k]=+el.value;drawPaper($('#paper'),true);save()}else{panel()[k]=el.value;if(k==='scene'&&el.value.trim())panelStep('memo');drawPaper($('#paper'),true);save()}}
 else if(el.matches('input[type=range][data-fig]')&&figure()&&!figure().v2?.locked){let k=el.dataset.fig;if(rangeUndo!==el){pushUndo();rangeUndo=el}if(k==='scale'&&figure().scale!==+el.value)stepPart('scale',figure(),null,'figures');figure()[k]=+el.value;const out=$('[data-out="'+k+'"]');if(out)out.textContent=(+el.value).toFixed(k==='rotation'?0:2);drawPaper($('#paper'),true);save()}
});
$('#app').addEventListener('change',e=>{const el=e.target;if(el.matches('select[data-fig]')&&figure()&&!figure().v2?.locked){const k=el.dataset.fig;pushUndo();const f=figure();if(f[k]!==el.value&&el.value)stepPart(k,f,null,'figures');if(k==='characterId'){f.characterId=el.value;f.color=project().characters.find(c=>c.id===el.value)?.color||colors[0]}else if(k==='pose'){if(panelIndex===1&&el.value!==f.pose)introAdvance('pose');f.pose=el.value;f.joints=clone(poseLibrary[f.pose])}save();render()}else if(el.matches('input[type=range]'))rangeUndo=null;else if(el.matches('select[data-panel]')){panel()[el.dataset.panel]=el.value;save()}});
$('#projectSelect').onchange=e=>{state.active=e.target.value;cid='';chapterId='';pageId='';panelIndex=0;figureId='';undoBoard=[];save();render()};
$('#newProject').onclick=async()=>{const r=await dialog('作品を管理','<label class="field">操作<select name="op"><option value="new">新しい作品を作る</option><option value="rename">現在の作品名を変更</option><option value="delete">現在の作品を削除</option></select></label><label class="field">作品名<input name="name" value="" placeholder="新規・変更時に入力"></label>');if(!r)return;if(r.op==='delete'){if(!await confirmDelete(project().name+' を削除しますか？ バックアップを推奨します。'))return;state.projects=state.projects.filter(p=>p.id!==state.active);if(!state.projects.length)state.projects.push(makeProject());state.active=state.projects[0].id}else if(r.name.trim()){if(r.op==='rename')project().name=r.name.trim();else{const p=makeProject(r.name.trim());state.projects.push(p);state.active=p.id}}else{toast('作品名を入力してください');return}cid='';chapterId='';pageId='';panelIndex=0;figureId='';undoBoard=[];save();render()};
$('#backup').onclick=()=>{download('ichigoro-manga-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(state,null,2));toast('バックアップを保存しました')};
$('#restore').onclick=()=>$('#restoreFile').click();
$('#restoreFile').onchange=async(e)=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{if(file.size>60*1024*1024)throw Error('size');const next=normalize(JSON.parse(await file.text()));if(!await confirmDelete('バックアップの '+next.projects.length+' 作品で現在の端末データを置き換えますか？ 先に現在のバックアップを保存してください。'))return;storageBlocked=false;state=next;cid='';chapterId='';pageId='';panelIndex=0;figureId='';undoBoard=[];await flush();render();toast('バックアップを読み込みました')}catch(err){toast('有効な作品バックアップを選択してください。',3000)}};
window.addEventListener('hashchange',routeRender);window.addEventListener('pagehide',()=>{if(state&&!storageBlocked)flush()});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&state&&!storageBlocked)flush()});
// V2 modules call init after migration and rendering hooks are installed.

(function enableOfflineStudio(){
 if(!['/manga-studio/','/manga-studio/index.html'].includes(location.pathname)||!window.isSecureContext||!('serviceWorker' in navigator))return;
 const build=new URL(document.currentScript.src).pathname.split('/').at(-2);
 if(!/^v2-[0-9a-f]{7,40}$/.test(build))return;
 const note=document.createElement('small');note.id='offlineStatus';note.setAttribute('role','status');
 document.querySelector('.sidebar')?.append(note);
 const update=()=>{
  const ready=navigator.serviceWorker.controller?.scriptURL.endsWith('?build='+build);
  note.textContent=ready?(navigator.onLine?'オフライン利用可能':'オフライン ・ 端末に保存'):'オフライン準備中'
 };
 update();navigator.serviceWorker.addEventListener('controllerchange',update);
 for(const k of ['online','offline'])window.addEventListener(k,update);
 navigator.serviceWorker.register('./studio-sw.js?build='+build,{scope:'./',updateViaCache:'none'}).then(reg=>{
  const check=()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='redundant'&&!navigator.serviceWorker.controller)note.textContent='オフライン準備未完了'})};
  reg.addEventListener('updatefound',check);check();update()
 }).catch(()=>{if(!navigator.serviceWorker.controller)note.textContent='オフライン準備未完了'})
})();
