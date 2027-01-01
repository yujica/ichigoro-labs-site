'use strict';
// Independent workflow extensions. Existing workspace records remain the source of truth.
const emotions={like:'好意',trust:'信頼',wary:'警戒',respect:'尊敬',jealous:'嫉妬'},feelings={surface:'表の態度',honne:'本音',trigger:'発端',current:'現在',past:'過去'};
const emotionColors={like:'#ba245b',trust:'#126342',wary:'#bd5300',respect:'#1657ba',jealous:'#813cca'};
function emotionLegend(){return Object.entries(emotions).map(([k,title])=>'<span style="color:'+emotionColors[k]+'">● '+title+'</span>').join('　')}
function relationFields(raw){
 const d=record(raw);
 return Object.fromEntries([...Object.keys(emotions).map(k=>[k,Math.round(clamp(d[k]??0,0,5))]),...Object.keys(feelings).map(k=>[k,textLimit(d[k])])])
}
function relationCard(p,r){return cardRecord({title:(p.characters.find(c=>c.id===r.from)?.name||'?')+' → '+(p.characters.find(c=>c.id===r.to)?.name||'?'),text:relationInfo(r)},vb('編集','graphEditRel',xid(r.id))+vb('逆方向を追加','graphReverse',xid(r.id))+vb('履歴 '+(r.history?.length||0),'relationHistory',xid(r.id))+vb('削除','graphDeleteRel',xid(r.id),'danger'))}
function graphArrow(ctx,a,b,label,reverse,d={}){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
 const gap=reverse?14:0,x0=a[0]-uy*gap,y0=a[1]+ux*gap,x1=b[0]-uy*gap-ux*29,y1=b[1]+ux*gap-uy*29;
 ctx.save();ctx.lineWidth=2;const key=Object.keys(emotions).sort((a,b)=>(d[b]||0)-(d[a]||0))[0];ctx.strokeStyle=ctx.fillStyle=d[key]?emotionColors[key]:'#526888';
 ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
 ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x1-ux*13+uy*6,y1-uy*13-ux*6);ctx.lineTo(x1-ux*13-uy*6,y1-uy*13+ux*6);ctx.fill();
 const x=x0+dx*.5,y=y0+dy*.5,w=ctx.measureText(label).width+16;
 ctx.fillStyle='#f8fafc';ctx.fillRect(x-w/2,y-12,w,24);ctx.fillStyle='#172133';ctx.fillText(label,x,y+6);ctx.restore()
}
function relationInfo(r){
 const d=r.detail||{};
 return [r.label,...Object.entries(emotions).map(([key,title])=>title+' '+(d[key]||0)),...Object.entries(feelings).filter(([k])=>d[k]).map(([k,title])=>title+'：'+d[k])].join(' ／ ')
}
async function editDirection(old,reverse=false,source){
 const p=project(),d=reverse?{}:old?.detail||{};
 if(p.characters.length<2){toast('2人以上の人物を登録してください');return}
 const form='<label class="field">視点人物<select name="from">'+charOptions((reverse?old?.to:old?.from)||p.characters.find(x=>x.id===source)?.id||p.characters[0].id)+'</select></label><label class="field">相手<select name="to">'+charOptions((reverse?old?.from:old?.to)||(source===p.characters[1].id?p.characters[0]:p.characters[1]).id)+'</select></label><label class="field">関係<input name="label" value="'+esc(reverse?'':old?.label||'')+'" required maxlength="120"></label>'+
 Object.entries(emotions).map(([k,title])=>'<label class="field">'+title+'<input name="'+k+'" type="number" min="0" max="5" value="'+esc(d[k]||0)+'"></label>').join('')+
 Object.entries(feelings).map(([k,title])=>'<label class="field">'+title+'<textarea name="'+k+'" maxlength="30000">'+esc(d[k]||'')+'</textarea></label>').join('')+
 '<label class="field">変化のきっかけ・記録<input name="event" maxlength="300"></label>';
 const r=await dialog('一方向の人物関係',form);if(!r)return;
 if(r.from===r.to||!r.label.trim()){toast('異なる人物と関係名が必要です');return}
 if((!old||reverse)&&p.relations.length>=1000){toast('関係数の上限です');return}
 const z=old&&!reverse?clone(old):{id:id(),history:[]};z.history=z.history||[];
 if(z.label||r.event)z.history.unshift(createRecord(r.event||'関係を更新',z.label?relationInfo(z):r.label));
 Object.assign(z,{from:r.from,to:r.to,label:r.label,detail:relationFields(r)});
 const original=p.relations;
 p.relations=old&&!reverse?original.map(x=>x===old?z:x):[...original,z];
 const busy=X('dialog');X('dialogContent').textContent='関係を保存しています…';
 const controls=[...busy.querySelectorAll('button')];controls.forEach(b=>b.disabled=true);
 const prevent=e=>e.preventDefault();busy.addEventListener('cancel',prevent);busy.showModal();
 try{
  if(!await flush()){p.relations=original;toast('関係を保存できませんでした');return}
  render()
 }finally{busy.removeEventListener('cancel',prevent);controls.forEach(b=>b.disabled=false);busy.close('cancel')}
}

const archiveKeys=new Map('reading nickname intro catchcopy age birthday gender species height weight job affiliation residence family hobby skill ability likes dislikes free hairStyle hairColor bangs eyeShape eyeColor face skin bodyType headRatio outfit outfitVariations accessory extra imageColors silhouette mustKeep mustNot voice motion personality strengths weaknessTrait weakPoint complex values belief desire fear dream lifeGoal principle emotion stress treatOthers past trauma contradiction growth firstPerson secondPerson speechStyle catchphrase ending oftenWords neverWords lineHappy lineAngry lineSad callOthers lineSamples'.split(' ').map((key,i)=>[key,Object.values(FIELDS).flat()[i]]));
async function prepareCharacterArchive(files){
 const p=project(),items=[],unknown=new Set();
 const catalog=new Map();let native=null,warnings=0,scaled=0;
 const check=(test,reason='人物ZIPの構成が正しくありません')=>{if(!test)throw Error(reason)};
 const readJson=name=>{check(Object.hasOwn(files,name));return JSON.parse(utf8d.decode(files[name]))};
 if(files['character.json']){
  const raw=readJson('character.json');check(typeof raw?.name==='string'&&raw.name.trim());
  const person=normalize({projects:[{id:p.id,characters:[raw]}],active:p.id}).projects[0].characters[0];
  items.push(person)
 }else{
  const m=readJson('manifest.json'),data=readJson('data.json'),s=data.stores;
  check(m.app==='CHARACTER BASE'&&m.formatVersion===2&&data.formatVersion===2&&Array.isArray(s?.characters)&&Array.isArray(m.files),'CHARACTER BASE形式2の人物ZIPを選んでください。');
  check(s.characters.length&&s.characters.length<=200);
  native=s;const tags=new Map((s.tags||[]).map(t=>[t.id,textLimit(t.name,200)]));
  const assetFiles=new Map(m.files.map(x=>[x.assetId,x.original]));
  const assets=new Map((s.assets||[]).map(x=>[x.id,x])),images=new Map(),seen=new Set();
  const tagNames=row=>(row.tagIds||[]).map(k=>tags.get(k)).filter(Boolean).slice(0,200);
  for(const w of s.worlds||[]){
   check(typeof w.id==='string'&&w.id&&!catalog.has(w.id)&&typeof w.name==='string'&&w.name.trim()&&catalog.size<300);
   catalog.set(w.id,createRecord(textLimit(w.name,300),textLimit(w.memo)))
  }
  const unsupported=Object.keys(s).filter(k=>!['characters','character_settings','tags','assets','asset_links','app_settings','relationships','works','work_characters','relation_maps','worlds','character_variants','character_history','life_events'].includes(k)&&Array.isArray(s[k])&&s[k].length);
  warnings+=unsupported.reduce((n,k)=>n+s[k].length,0);
  for(const row of s.characters){
   check(typeof row.name==='string'&&row.name.trim()&&row.name.length<=150&&typeof row.id==='string'&&row.id&&!seen.has(row.id));seen.add(row.id);
   const c=makeChar(row.name);c.v2=extraCharacter(c);c.v2.favorite=!!row.favorite;c.v2.tags=tagNames(row);
   const variants=new Map(),worlds=new Map();
   for(const v of s.character_variants||[]){
    if(v.characterId!==row.id)continue;
    check(typeof v.id==='string'&&v.id&&!variants.has(v.id)&&typeof v.name==='string'&&v.name.trim()&&variants.size<300);
    const item=createRecord(textLimit(v.name,300),textLimit(v.memo),{memo:textLimit(v.prompt),fields:{}});
    variants.set(v.id,item);c.v2.variants.push(item)
   }
   for(const x of s.character_settings||[]){
    if(x.characterId!==row.id)continue;
    if(x.variantId&&x.worldId){warnings++;continue}
    if(x.worldId&&catalog.has(x.worldId)&&!worlds.has(x.worldId)){
     const item={...catalog.get(x.worldId),fields:{}};worlds.set(x.worldId,item);c.v2.worlds.push(item)
    }
    const target=x.variantId?variants.get(x.variantId):x.worldId?worlds.get(x.worldId):c.v2;
    if(!target){warnings++;continue}
    const key=archiveKeys.get(x.fieldKey);
    if(!key){warnings++;continue}
    check(typeof x.value==='string'&&x.value.length<=30000&&!Object.hasOwn(target.fields,key),'設定の重複または未対応の値があります。');
    if(x.fieldKey==='imageColors'&&x.value){
     const palette=JSON.parse(x.value);check(Array.isArray(palette)&&palette.length<=100&&palette.every(x=>/^#[0-9a-f]{6}$/i.test(x.hex)),'未対応のカラーパレットです。');
     if(target===c.v2)c.v2.palette=palette.map(x=>({hex:x.hex,name:textLimit(x.name,100)}));x.value=palette[0]?.hex||''
    }
    target.fields[key]={value:x.value,status:x.locked?'locked':x.status==='confirmed'?'confirmed':'draft'};
    if(target!==c.v2)continue;
    const link=profileLinks.get(key);if(link)c[link]=x.value.slice(0,link==='role'?100:20000);
    if(key==='イメージカラー'&&/^#[0-9a-f]{6}$/i.test(x.value))c.color=x.value
   }
   for(const h of s.character_history||[]){
    if(h.characterId!==row.id)continue;
    const title=archiveKeys.get(h.fieldKey),scope=h.worldId?catalog.get(h.worldId):h.variantId?variants.get(h.variantId):null;
    if(!title||h.fieldKey==='imageColors'||((h.worldId||h.variantId)&&!scope)||c.v2.history.length>=400){warnings++;continue}
    const stamp=new Date(h.changedAt);
    c.v2.history.push(createRecord(title,textLimit(h.before),{created:isNaN(stamp.getTime())?when():stamp.toISOString(),type:h.worldId?'worlds':h.variantId?'variants':'base',source:scope?.title||'基本設定',from:scope?.id||'',memo:textLimit(h.after),status:textLimit(h.afterStatus,50),category:textLimit(h.reason,100),date:textLimit(h.relatedNote,100)}))
   }
   const linked=(s.asset_links||[]).filter(x=>x.targetType==='character'&&x.targetId===row.id).sort((a,b)=>a.order-b.order);
   const ids=new Set([row.mainAssetId,...linked.map(a=>a.assetId)].filter(Boolean));
   for(const assetId of ids){
    const a=assets.get(assetId),path=assetFiles.get(assetId);
    check(a&&typeof path==='string'&&Object.hasOwn(files,path),'画像ファイルが不足しています。');
    if(!images.has(assetId)){
     const bytes=files[path];check(['image/jpeg','image/png','image/webp'].includes(a.mimeType)&&bytes.length<=20*1024*1024,'未対応の画像形式または容量です。');
     if(bytes.length>=1050000)scaled++;
     images.set(assetId,await resizeImage(new File([bytes],'reference',{type:a.mimeType})))
    }
    const image=images.get(assetId);
    if(assetId===row.mainAssetId)c.refs.push(image);
    else c.v2.materials.push(createRecord(textLimit(a.name,300)||'人物素材','',{image,category:textLimit(a.category,100),memo:textLimit(a.memo),tags:tagNames(a),characterId:c.id}))
   }
   check(c.v2.materials.length<=200,'人物ごとの素材数が上限を超えています。');
   items.push(c)
  }
  warnings+=assets.size-images.size
 }
 const usedNames=new Set(p.characters.map(c=>c.name));
 for(const c of items){
  const name=c.name;let n=1;
  while(usedNames.has(c.name))c.name=name.slice(0,130)+'（取込 '+n+++'）';
  usedNames.add(c.name);c.id=id();for(const a of c.v2.materials)a.characterId=c.id;
  for(const key of Object.keys(c.v2.fields))if(!Object.values(FIELDS).flat().includes(key)&&!state.v2.customFields.some(x=>x.name===key))unknown.add(key)
 }
 const roster=new Map((native?.characters||[]).map((x,i)=>[x.id,items[i]]));
 for(const ev of [...(native?.life_events||[])].sort((a,b)=>a.sortKey-b.sortKey)){
  const c=roster.get(ev.characterId);
  if(!c||ev.worldId||ev.variantId){warnings++;continue}
  check(c.v2.life.length<300&&typeof ev.title==='string'&&ev.title.length<=300&&typeof ev.body==='string'&&ev.body.length<=30000&&Array.isArray(ev.relatedIds||[]),'年表の形式または件数を確認してください。');
  const tags=(ev.relatedIds||[]).map(x=>roster.get(x)?.id).filter(Boolean);
  warnings+=(ev.relatedIds||[]).length-tags.length;
  c.v2.life.push(createRecord(ev.title,ev.body,{date:textLimit(ev.when,100),status:textLimit(ev.kind,50),tags}))
 }
 const works=new Map(),edges=[],maps=[];
 for(const w of native?.works||[]){
  check(typeof w.id==='string'&&!works.has(w.id)&&typeof w.title==='string'&&w.title.trim());
  works.set(w.id,{title:w.title.slice(0,150),fields:record(w.fields),cast:new Map()})
 }
 for(const l of native?.work_characters||[]){
  const w=works.get(l.workId),c=roster.get(l.characterId);
  if(!w||!c){warnings++;continue}
  w.cast.set(c.id,textLimit(l.role,100));c.v2.appearances.push(createRecord(w.title,textLimit(l.role,100)))
 }
 for(const r of native?.relationships||[]){
  const from=roster.get(r.fromId)?.id,to=roster.get(r.toId)?.id;
  if(!from||!to||from===to||r.worldId){warnings++;continue}
  edges.push({id:id(),from,to,label:textLimit(r.kind,120)||'関係',detail:relationFields(r.fields),history:[]})
 }
 for(const g of native?.relation_maps||[]){
  if(g.worldId){warnings++;continue}
  const w=works.get(g.workId),members=new Set(g.autoCast&&w?w.cast.keys():[]);
  for(const key of g.memberIds||[])if(roster.has(key))members.add(roster.get(key).id);
  for(const key of g.excludedIds||[])members.delete(roster.get(key)?.id);
  if(Object.keys(record(g.positions)).length)warnings++;
  if(!members.size){warnings++;continue}
  maps.push({work:g.workId,title:(textLimit(g.name,100)||w?.title||'人物相関図').slice(0,100),members:[...members]})
 }
 return {items,warnings,scaled,worldCount:catalog.size,works:works.size,edges:edges.length,maps:maps.length,apply(choices={}){
  check(project()===p,'作品が切り替わりました。');
  const chosen=items.filter((_,i)=>choices['row'+i]!=='skip');
  const extra=[...unknown].filter(key=>chosen.some(c=>Object.hasOwn(c.v2.fields,key)));
  check(p.characters.length+chosen.length<=200&&state.v2.customFields.length+extra.length<=100,'人物数または独自項目数の上限を超えます。');
  if(!chosen.length)return 0;
  if(native)for(const c of chosen)for(const ev of c.v2.life)ev.tags=ev.tags.filter(k=>chosen.some(z=>z.id===k));
  function connect(dest,cast,workId){
   const keys=new Set(cast.map(c=>c.id));
   const links=edges.filter(r=>keys.has(r.from)&&keys.has(r.to));
   const graphs=maps.filter(g=>!workId||g.work===workId).map(g=>({id:id(),title:g.title,members:g.members.filter(k=>keys.has(k)),positions:{}})).filter(g=>g.members.length);
   check(dest.relations.length+links.length<=1000&&dest.v2.graphs.length+graphs.length<=100,'関係または相関図が上限を超えます。');
   dest.relations.push(...clone(links));dest.v2.graphs.push(...graphs)
  }
  const added=[],names=new Set(state.projects.map(x=>x.name));
  if(choices.includeWorks==='yes'){
   check(state.projects.length+works.size<=100,'作品数が上限を超えます。');
   let copies=0;
   for(const [key,w] of works){
    const f=w.fields,cast=chosen.filter(c=>w.cast.has(c.id));
    copies+=cast.length;check(copies<=400,'出演者の複製数が上限を超えます。');
    let name=w.title,n=1;while(names.has(name))name=w.title.slice(0,130)+'（取込 '+n+++'）';names.add(name);
    const dest=makeProject(name);dest.setting=textLimit(f.world);
    dest.v2=extraProject(dest,{synopsis:f.synopsis,phase:f.status,theme:f.theme,memory:[createRecord('作品メモ',textLimit(f.memo)),createRecord('形式',textLimit(f.format))]});
    dest.characters=clone(cast);for(const c of dest.characters){c.role=w.cast.get(c.id)||c.role;for(const ev of c.v2.life)ev.tags=ev.tags.filter(k=>w.cast.has(k))}
    connect(dest,cast,key);added.push(dest)
   }
  }
  const shared=[...(state.v2.worldCatalog||[]),...catalog.values()];
  check(shared.length<=300,'共通の世界線の上限を超えます。');
  connect(p,chosen);state.v2.worldCatalog=shared;state.projects.push(...added);
  state.v2.customFields.push(...extra.map(name=>({name,group:'profile'})));p.characters.push(...chosen);hydrate();return chosen.length
 }}
}
async function importCharacterArchive(){
 const [f]=await filePick('.zip');if(!f)return;
 try{
  const plan=await prepareCharacterArchive(await zipRead(f));
  const summary=plan.items.map((c,i)=>'<label class="field">'+esc(c.name)+' ・ 設定 '+Object.keys(c.v2.fields).length+' 件 ・ 派生 '+c.v2.variants.length+' 件 ・ 世界線の差分 '+c.v2.worlds.length+' 件 ・ 年表 '+c.v2.life.length+' 件 ・ 履歴 '+c.v2.history.length+' 件 ・ 画像 '+(c.refs.length+c.v2.materials.length)+' 枚<select name="row'+i+'"><option value="add">新しい人物として追加</option><option value="skip">取り込まない</option></select></label>').join('');
  const answer=await dialog('人物ZIPの取り込み','<p>選んだ人物を現在の作品に追加します。同名の場合は別名を付けます。既存の人物は変更しません。</p>'+(plan.worldCount?'<p>共通の世界線 '+plan.worldCount+' 件を追加します。同名でも別の世界線になります。</p>':'')+(plan.works?'<label class="field">出演作品 '+plan.works+' 件<select name="includeWorks"><option value="no">出演メモのみ</option><option value="yes">独立した作品も作成（人物はコピー後に同期しません）</option></select></label>':'')+'<p>関係 '+plan.edges+' 件、相関図 '+plan.maps+' 件のうち選択した人物に該当する分を追加します。配置は再計算します。</p>'+summary+(plan.warnings?'<p>対象外の記録・素材が '+plan.warnings+' 件あります。対象外の履歴や関連素材などは移行されません。</p>':'')+(plan.scaled?'<p>大きな画像 '+plan.scaled+' 枚を端末用に圧縮します。</p>':''));
  if(!answer)return;
  if(await commitCastPlan(plan,answer)){cid=plan.items.find((_,i)=>answer['row'+i]!=='skip').id;render();toast('人物と画像を追加しました')}
 }catch(err){toast('取り込みを中止しました。'+err.message,5500)}
}

const priorExtraCharacter=extraCharacter;
extraCharacter=function(c,raw=c.v2){const v=priorExtraCharacter(c,raw);v.palette=listLimit(raw?.palette,100).map(x=>({hex:hex(x.hex),name:textLimit(x.name,100)}));for(const group of ['variants','worlds'])for(const item of v[group]){
 const original=raw?.[group]?.find(x=>x.id===item.id);item.fields=Object.fromEntries(Object.entries(record(original?.fields)).filter(([k])=>!['__proto__','constructor','prototype'].includes(k)).slice(0,500).map(([k,x])=>[k.slice(0,120),{value:textLimit(x?.value),status:['draft','confirmed','locked'].includes(x?.status)?x.status:'draft'}]));
}return v};
const priorExtraChapter=extraChapter;
extraChapter=function(c,raw=c.v2){const v=priorExtraChapter(c,raw);v.adopted=v.plot.some(x=>x.id===raw?.adopted)?raw.adopted:'';return v};
const priorDetails=renderDetails;
renderDetails=function(){priorDetails();if(!character())return;const v=character().v2;const top=$('#xCharSelect')?.closest('.surface');if(top)top.insertAdjacentHTML('beforeend','<div class="actions" style="margin-top:10px">'+vb('人物ZIPを取り込む','importCharZip')+'</div>');
if(X('castColorPicker')){
 const colors=v.palette||[];
 X('castColorPicker').closest('label').insertAdjacentHTML('afterend','<div class="actions">'+colors.map((x,i)=>vb('<span style="display:inline-block;width:14px;height:14px;background:'+hex(x.hex)+'"></span> '+esc(x.name||x.hex),'setSwatch','data-index="'+i+'" '+(v.fields['イメージカラー']?.status==='locked'?'disabled':''))).join('')+vb('配色を編集','editPalette',v.fields['イメージカラー']?.status==='locked'?'disabled':'')+'</div>')
}
if(['variants','worlds'].includes(routeDetail)){
 const shared=routeDetail==='worlds';
 const cards=branchRows(character(),routeDetail).map(a=>cardRecord({...a,status:Object.values(a.fields||{}).filter(x=>x.value).length+' 項目変更'},vb('詳細設定を編集','branchEdit',xid(a.id),'primary')+vb('名前・メモ','branchMeta',xid(a.id))+vb('基準と比較','branchCompare',xid(a.id))+vb('基準に反映','branchApply',xid(a.id))+vb('削除','branchRemove',xid(a.id),'danger'))).join('');
 $('#app').insertAdjacentHTML('beforeend',section(shared?'世界線':'派生デザイン','<p class="muted">'+(shared?'新しい世界線は全作品で共有します。変更した項目は人物ごとに保存されます。従来の個別の世界線も残ります。':'この人物だけの別デザインです。')+' 空欄の項目には現在の基本設定が使われます。</p><div class="stack">'+cards+'</div>',vb(shared?'共通の世界線を追加':'派生デザインを追加','branchNew','','primary')))
}
};
const priorEnhanceStory=enhanceStory;
enhanceStory=function(){priorEnhanceStory();const ch=chapter(),v=ch.v2,t=$('.two-col>div:last-child');if(!t)return;t.insertAdjacentHTML('afterbegin',section('話の構成・公開状態','<p><strong>'+esc(ch.title)+'</strong> · '+(v.published?'公開済み':'制作中')+'</p><p class="muted">'+ch.pages.filter(p=>p.v2.adopted.final).length+' / '+ch.pages.length+' ページ完成原稿採用済み</p><div class="actions">'+vb('話のあらすじ・メモ','chapterInfo')+vb('構成案・正式版','chapterPlot')+vb('通し読み','chapterRead')+vb(v.published?'公開状態を解除':'話を公開済みにする','chapterPublish')+'</div>'))};
let allWorks=true;
const priorLibraryIndex=libraryIndex;
libraryIndex=function(){if(!allWorks)return priorLibraryIndex().map(x=>({...x,work:project().name,workId:project().id}));const rows=[];for(const p of state.projects){const v=p.v2;const push=(a,k)=>rows.push({...a,indexKind:k,work:p.name,workId:p.id});for(const k of ['library','decisions','memory','rules','foreshadow','timeline','inbox','prompts'])for(const a of v[k])push(a,k);for(const c of p.characters)push({title:c.name,text:castFull(c)},'character');for(const ch of p.chapters){for(const a of ch.v2.plot)push({...a,title:ch.title+' / '+a.title},ch.v2.adopted===a.id?'official':'versions');for(const pg of ch.pages){push({title:ch.title+' / '+pg.title,text:pg.summary+'\n'+pg.dialogue},'page');for(const a of pg.v2.versions)push({...a,title:pg.title+' / '+a.title},pg.v2.adopted[a.type]===a.id?'official':'versions')}}}return rows};
const priorRenderLibrary=renderLibrary;
renderLibrary=function(){priorRenderLibrary();const t=X('libraryQuery')?.closest('.surface');if(t)t.insertAdjacentHTML('beforeend','<label class="row" style="margin-top:10px"><input id="allWorks" type="checkbox" '+(allWorks?'checked':'')+'> 全作品を検索</label>');X('allWorks').onchange=e=>{allWorks=e.target.checked;render()};const rows=libraryIndex().filter(x=>(!libraryFilter||x.indexKind===libraryFilter)&&matches(libraryQuery,x.title,x.text,x.memo,x.tags));const cards=$('#app .stack');if(cards)cards.innerHTML=rows.slice(0,200).map(a=>cardRecord({...a,title:a.work+' / '+a.title},(a.workId===project().id&&a.indexKind==='library'?vb('編集','editRecord',xkind('library')+' '+xid(a.id))+vb('ごみ箱','trashRecord',xkind('library')+' '+xid(a.id),'danger'):'')+(a.workId!==project().id?vb('作品を開く','openWork',xid(a.workId)):''))).join('')||'<p class="muted">該当する項目はありません。</p>'};
const prevAct2=act;
act=async function(el){const a=el.dataset.action,p=project();if(a==='deleteProject'){if(!await confirmDelete(p.name+' をごみ箱へ移しますか？'))return;archive('project',p.name,p,p.id);state.projects=state.projects.filter(x=>x.id!==p.id);if(!state.projects.length)state.projects=[makeProject()];state.active=state.projects[0].id;cid='';chapterId='';pageId='';panelIndex=0;undoBoard=[];done();return}
if(a==='editChapter'){const ch=p.chapters.find(x=>x.id===el.dataset.id);if(!ch)return;const r=await dialog('話を編集','<label class="field">タイトル<input name="title" required value="'+esc(ch.title)+'"></label>'+(p.chapters.length>1?'<label class="field">操作<select name="op"><option value="rename">名前を変更</option><option value="delete">ごみ箱へ移す</option></select></label>':''));if(!r)return;if(r.op==='delete'){if(!await confirmDelete(ch.title+' と全ページをごみ箱へ移しますか？'))return;archive('chapter',ch.title,ch,p.id,ch.id);p.chapters=p.chapters.filter(x=>x.id!==ch.id);chapterId='';pageId='';panelIndex=0}else if(r.title.trim())ch.title=r.title.trim();done();return}
if(a==='deleteChar'){const c=character();if(!c||!await confirmDelete(c.name+' をごみ箱へ移しますか？'))return;const relations=p.relations.filter(r=>r.from===c.id||r.to===c.id);archive('character',c.name,{character:c,relations},p.id);p.characters=p.characters.filter(x=>x.id!==c.id);p.relations=p.relations.filter(r=>!relations.includes(r));cid='';done();return}return prevAct2(el)};
function branchRows(c,kind){
 const rows=c.v2[kind]||[];
 if(kind!=='worlds')return rows;
 const shared=state.v2.worldCatalog||[];
 return [...shared.map(w=>({...w,fields:rows.find(r=>r.id===w.id)?.fields||{}})),...rows.filter(r=>!shared.some(w=>w.id===r.id))]
}
async function editOverride(c,b,world){
 const fields=[...new Set([...Object.values(FIELDS).flat(),...state.v2.customFields.map(x=>x.name),...Object.keys(b.fields||{})])];
 const html='<p>空欄は最新の基本設定を使います。入力した項目だけがこの版に保存されます。</p><label class="row"><input type="checkbox" id="diffOnly">変更した項目だけ表示</label>'+
 fields.map((f,i)=>'<label class="field" data-diff="'+(b.fields?.[f]?.value?'yes':'no')+'">'+esc(f)+'<span class="muted">基本：'+esc(c.v2.fields[f]?.value||'未設定')+'</span><textarea maxlength="30000" name="field'+i+'" '+(b.fields?.[f]?.status==='locked'?'readonly':'')+'>'+esc(b.fields?.[f]?.value||'')+'</textarea></label>').join('');
 const r=await dialog(b.title+' の差分',html,d=>{X('diffOnly').onchange=e=>d.querySelectorAll('[data-diff]').forEach(x=>x.style.display=e.target.checked&&!x.querySelector('textarea').value?'none':'')});
 if(!r)return false;
 const updates={};
 for(const [i,f]of fields.entries()){
  if(['__proto__','prototype','constructor'].includes(f))continue;
  const old=b.fields?.[f],value=r['field'+i];
  if(old?.status==='locked')updates[f]=old;
  else if(value)updates[f]={value,status:value===old?.value?old.status:'draft'}
 }
 const rows=world?c.v2.worlds:c.v2.variants;
 let item=rows.find(x=>x.id===b.id);
 if(!item){if(rows.length>=300){toast('人物ごとの世界線の上限です');return false}item={...b};rows.push(item)}
 for(const key of new Set([...Object.keys(item.fields||{}),...Object.keys(updates)])){
  const old=item.fields?.[key]?.value||'',value=updates[key]?.value||'';
  if(old!==value)c.v2.history.unshift(createRecord(key,old,{type:world?'worlds':'variants',source:b.title,from:b.id,memo:value}))
 }
 c.v2.history.length=Math.min(400,c.v2.history.length);
 item.fields=updates;return true
}
const priorXact=xact;
xact=async function(e){const a=e.dataset.v2,k=e.dataset.xid,p=project(),ch=chapter(),v=ch.v2,c=character(),world=routeDetail==='worlds',branch=c&&(world||routeDetail==='variants')?branchRows(c,routeDetail).find(x=>x.id===k):null,shared=world&&state.v2.worldCatalog?.find(w=>w.id===k);switch(a){
case'openWork':if(state.projects.some(x=>x.id===k)){state.active=k;cid='';chapterId='';pageId='';panelIndex=0;figureId='';undoBoard=[];redoStack=[];done()}return;
case'chapterInfo':{const r=await dialog('話の情報','<label class="field">あらすじ<textarea name="synopsis">'+esc(v.synopsis)+'</textarea></label><label class="field">制作メモ<textarea name="notes">'+esc(v.notes)+'</textarea></label>');if(!r)return;Object.assign(v,r);break}
case'chapterPlot':{const r=await dialog('話の構成案・正式版','<div class="stack">'+v.plot.map(x=>cardRecord({...x,status:v.adopted===x.id?'正式版':'候補'},vb('正式採用','chapterAdopt',xid(x.id))+vb('改稿','chapterRevise',xid(x.id)))).join('')+'</div><label class="field">新規構成案の題名<input name="title"></label><label class="field">構成案<textarea name="text" rows="6"></textarea></label>');if(!r?.title.trim()||!r.text.trim())return;v.plot.push(createRecord(r.title,r.text));break}
case'chapterAdopt':if(!v.plot.some(x=>x.id===k))return;X('dialog')?.close('cancel');await new Promise(r=>setTimeout(r,30));if(v.adopted&&v.adopted!==k&&!await confirmDelete('正式版を更新しますか？'))return;v.adopted=k;break;
case'chapterRevise':{const x=v.plot.find(x=>x.id===k);if(!x)return;X('dialog').close('cancel');await new Promise(r=>setTimeout(r,30));const r=await dialog('構成案を改稿（旧版を保持）','<label class="field">題名<input name="title" value="'+esc(x.title)+' 改稿"></label><label class="field">構成案<textarea name="text">'+esc(x.text)+'</textarea></label>');if(!r?.title.trim()||!r.text.trim())return;v.plot.push(createRecord(r.title,r.text));break}
case'chapterPublish':if(!v.published&&ch.pages.some(x=>!x.v2.adopted.final)){toast('全ページの完成原稿を採用してください');return}v.published=!v.published;break;
case'chapterRead':await dialog(ch.title+' · 通し読み','<div class="stack">'+ch.pages.map(pg=>{const final=pg.v2.versions.find(x=>x.id===pg.v2.adopted.final);return '<article class="candidate"><h3>'+esc(pg.title)+'</h3>'+(final?.image?'<img class="asset-preview" src="'+safeImage(final.image)+'" alt="'+esc(pg.title)+'">':'<p class="muted">完成画像未採用</p>')+'<pre style="white-space:pre-wrap">'+esc(final?.text||pg.dialogue||pg.summary)+'</pre></article>'}).join('')+'</div>');return;
case'branchNew':{
 if(!c||!['variants','worlds'].includes(routeDetail))return;
 const rows=world?(state.v2.worldCatalog??=[]):c.v2.variants;
 if(rows.length>=300){toast('登録上限です');return}
 const title=(await ask(world?'全人物で共有する世界線':'派生デザインを作る','名前'))?.trim().slice(0,300);
 if(!title)return;
 rows.push(createRecord(title,'',{fields:{}}));break}
case'branchEdit':if(!branch||!await editOverride(c,branch,world))return;break;
case'branchMeta':{
 if(!branch)return;
 const r=await dialog(shared?'世界線を編集（全人物共通）':'名前とメモ','<label class="field">名前<input maxlength="300" required name="title" value="'+esc(branch.title)+'"></label><label class="field">メモ<textarea maxlength="30000" name="text">'+esc(branch.text||'')+'</textarea></label>'+(world?'':'<label class="field">生成プロンプト<textarea maxlength="30000" name="memo">'+esc(branch.memo||'')+'</textarea></label>'));
 if(!r?.title.trim())return;
 Object.assign(shared||branch,r);
 if(shared)for(const p of state.projects)for(const z of p.characters){const item=z.v2.worlds.find(x=>x.id===k);if(item)Object.assign(item,r)}
 break}
case'branchRemove':{
 if(!branch)return;
 if(shared){
 if(!await confirmDelete('全作品から世界線「'+branch.title+'」と各人物の差分を削除します。元に戻せません。'))return;
 state.v2.worldCatalog=state.v2.worldCatalog.filter(x=>x.id!==k);
 for(const p of state.projects)for(const z of p.characters)z.v2.worlds=z.v2.worlds.filter(x=>x.id!==k)
 }else{if(!await confirmDelete(branch.title+' をごみ箱へ移しますか？'))return;archive('record:'+routeDetail,branch.title,{record:branch,characterId:c.id});c.v2[routeDetail]=c.v2[routeDetail].filter(x=>x.id!==k)}
 break}
case'branchCompare':if(branch)await dialog('基準と派生の差分','<pre style="white-space:pre-wrap">'+esc(Object.keys(branch.fields||{}).filter(f=>branch.fields[f].value&&(c.v2.fields[f]?.value||'')!==(branch.fields?.[f]?.value||'')).map(f=>f+'\n基準：'+(c.v2.fields[f]?.value||'未設定')+'\n派生：'+(branch.fields?.[f]?.value||'未設定')).join('\n\n')||'差分なし')+'</pre>');return;
case'branchApply':if(!branch||!await confirmDelete('固定済み項目を保護し、派生の値を基準プロフィールに反映しますか？'))return;for(const [f,x]of Object.entries(branch.fields||{}))if(x.value&&c.v2.fields[f]?.status!=='locked'&&x.value!==c.v2.fields[f]?.value){c.v2.history.unshift(createRecord(f,c.v2.fields[f]?.value||'',{memo:'派生から反映：'+branch.title}));c.v2.fields[f]={value:x.value,status:'draft'};const link=profileLinks.get(f);if(link)c[link]=x.value.slice(0,link==='role'?100:20000);if(f==='イメージカラー'&&/^#[0-9a-f]{6}$/i.test(x.value))c.color=x.value}break;
case'setSwatch':{const sw=c.v2.palette?.[Number(e.dataset.index)],picker=X('castColorPicker');if(!sw||!picker||picker.disabled)return;picker.value=sw.hex;for(const type of ['input','change'])picker.dispatchEvent(new Event(type,{bubbles:true}));return}
case'editPalette':{
 if(!c||c.v2.fields['イメージカラー']?.status==='locked')return;
 const r=await dialog('人物の配色','<label class="field">1行ごとにカラーコードと色名を入力<textarea name="colors" rows="8" placeholder="#123456 夜空">'+esc((c.v2.palette||[]).map(x=>x.hex+' '+x.name).join('\n'))+'</textarea></label>');
 if(!r)return;const rows=r.colors.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(rows.length>100||rows.some(x=>!/^#[a-f0-9]{6}(?:\s.{0,100})?$/i.test(x))){toast('6桁のカラーコードと任意の色名を100行以内で入力してください');return}
 c.v2.palette=rows.map(x=>({hex:x.slice(0,7),name:x.slice(7).trim()}));break}
case'receiveNames':await receiveNames();return;
case'sendNames':{
 if(!await confirmDelete('この話の全ページを、編集中のコマ割りから画像と作画指示に変換します。人物設定を含むため共有前に内容を確認してください。'))return;
 try{download(fileName(ch.title)+'_画像ネーム.json',JSON.stringify(makeNameReturn()))}catch(e){toast(e.message)}
 return}
case'importMaster':await importMaster();return;
case'importCharZip':await importCharacterArchive();return;
case'restoreTrash':{const t=state.v2.trash.find(x=>x.id===k);if(!t)return;if(!['project','chapter','character'].includes(t.kind))return priorXact(e);const dest=state.projects.find(x=>x.id===t.projectId);if(t.kind==='project'){const z=normalize({projects:[t.payload],active:t.payload.id}).projects[0];if(state.projects.some(x=>x.id===z.id)){toast('同じIDの作品が存在します');return}state.projects.push(z);state.active=z.id;cid='';chapterId='';pageId=''}else if(!dest){toast('先に元の作品を復元してください');return}else if(t.kind==='chapter'){const z=normalize({projects:[{...dest,chapters:[t.payload]}],active:dest.id}).projects[0].chapters[0];if(dest.chapters.some(x=>x.id===z.id)){toast('同じIDの話が存在します');return}dest.chapters.push(z)}else{const raw=t.payload.character||t.payload,z=normalize({projects:[{...dest,characters:[raw]}],active:dest.id}).projects[0].characters[0];if(dest.characters.some(x=>x.id===z.id)){toast('同じIDの人物が存在します');return}dest.characters.push(z);const ids=new Set(dest.characters.map(x=>x.id));for(const r of t.payload.relations||[])if(ids.has(r.from)&&ids.has(r.to)&&!dest.relations.some(x=>x.id===r.id))dest.relations.push(r)}state.v2.trash=state.v2.trash.filter(x=>x.id!==k);break}
default:return priorXact(e)
}done()};
X('dialog').addEventListener('click',e=>{const el=e.target.closest('[data-v2]');if(el&&!el.disabled)xact(el).catch(err=>{console.error(err);toast('操作に失敗しました')})});
// Decode replacement artwork before exporting the canvas.
const priorMakeArtZip=makeArtZip;
makeArtZip=async function(){for(const pn of page().board.panels){const src=pn.v2.replacement;if(!src)continue;let img=imgCache.get(src);if(!img){img=new Image();img.src=src;imgCache.set(src,img)}try{await img.decode()}catch{}}return priorMakeArtZip()};
init().catch(e=>{$('#app').textContent='制作データを読み込めませんでした。ブラウザを再読み込みしてください。';console.error(e)});

async function readMaster(files){
 const check=(ok,why='作品ZIPに不足・重複・範囲外の値があります')=>{if(!ok)throw Error(why)};
 const json=key=>{check(Object.hasOwn(files,key));return JSON.parse(utf8d.decode(files[key]))};
 const m=json('manifest.json'),d=json('data.json'),s=d.stores;
 check(m.app==='MANGA MASTER BASE'&&m.formatVersion===16&&d.formatVersion===16&&s,'MANGA MASTER BASE 形式16のバックアップを選択してください');
 const core=['works','episodes','manuscripts','candidates','adoptions'];
 for(const key of core)check(Array.isArray(s[key])&&s[key].length<=20000);
 check(s.works.length&&s.works.length<=100);
 let warnings=Object.entries(s).reduce((n,[k,list])=>n+(!core.includes(k)&&k!=='meta'&&Array.isArray(list)?list.length:0),0);
 const works=new Map(),episodes=new Map(),versions=new Map(),images=new Map(),names=new Set(state.projects.map(x=>x.name));
 const kind=new Map([['story','plot'],['textname','text'],['imagename','image'],['finalart','final']]);
 let total=0;
 const put=(map,k,value)=>{check(typeof k==='string'&&k&&!map.has(k));map.set(k,value)};
 for(const w of s.works){
  const title=textLimit(w.title,150);check(title.trim());let name=title,i=1;
  while(names.has(name))name=title.slice(0,130)+'（取込 '+i+++'）';names.add(name);
  const p=makeProject(name);p.chapters=[];p.v2=extraProject(p,{phase:({active:'制作中',planning:'構想中',paused:'休止中',completed:'完結'})[w.status],theme:w.theme,next:w.nextAction,direction:w.direction,structure:w.structure,synopsis:w.synopsis});
  put(works,w.id,p)
 }
 for(const ep of [...s.episodes].sort((a,b)=>a.number-b.number)){
  const p=works.get(ep.workId);check(p&&p.chapters.length<200&&Number.isInteger(ep.pageCount)&&ep.pageCount>0&&ep.pageCount<=300);
  total+=ep.pageCount;check(total<=2000,'ページの合計が2000を超えます');
  const ch=makeChapter(textLimit(ep.title,200)||'第'+(p.chapters.length+1)+'話');ch.v2=extraChapter(ch);
  ch.pages=Array.from({length:ep.pageCount},(_,i)=>{const pg=makePage((i+1)+'ページ');pg.v2=extraPage(pg);return pg});
  p.chapters.push(ch);put(episodes,ep.id,{ep,ch})
 }
 for(const p of works.values())if(!p.chapters.length)p.chapters.push(makeChapter());
 function target(row){
  const e=episodes.get(row.episodeId),type=kind.get(row.kind);check(e&&e.ep.workId===row.workId);
  if(!type)return null;
  const pg=e.ch.pages[type==='plot'?0:Number(row.page)-1];check(pg);
  return {type,pg,ch:e.ch,arr:type==='plot'?e.ch.v2.plot:pg.v2.versions}
 }
 async function picture(ref){
  if(!ref)return '';
  const key=ref.$image;check(typeof key==='string'&&Object.hasOwn(files,key)&&['image/jpeg','image/png','image/webp'].includes(ref.type)&&files[key].length<=20*1024*1024,'候補の画像が不足しているか形式が未対応です');
  if(!images.has(key))images.set(key,await resizeImage(new File([files[key]],'art',{type:ref.type})));
  return images.get(key)
 }
 for(const row of [...s.candidates,...s.manuscripts]){
  const t=target(row);if(!t){warnings++;continue}
  const {type,arr,pg}=t,src=versions.get(row.sourceProposalId);
  check(typeof row.content==='string'&&row.content.length<=30000);
  if(src)check(src.arr===arr&&src.type===type);
  let item=src?.item;
  if(!item||item.text!==row.content||row.image){
   check(arr.length<(type==='plot'?300:1000));
   item=createRecord(VTYPE[type]+' '+(arr.length+1),row.content,{type,image:await picture(row.image)||src?.item.image||'',source:textLimit(row.ai||row.sourceAi,300),memo:textLimit(row.memo),created:textLimit(row.createdAt,100)||when(),status:textLimit(row.status,50)});
   arr.push(item)
  }
  put(versions,row.id,{...t,item});
  if(row.status==='adopted')type==='plot'?t.ch.v2.adopted=item.id:pg.v2.adopted[type]=item.id
 }
 for(const {ep,ch} of episodes.values()){
  for(const [key,v] of Object.entries(record(ep.official))){
   if(!v)continue;
   const ref=versions.get(v);if(!ref){warnings++;continue}
   const [k,n]=key.split('|');check(ref.ch===ch&&ref.type===kind.get(k));
   if(ref.type==='plot')ch.v2.adopted=ref.item.id;
   else{check(ch.pages[Number(n)-1]===ref.pg);ref.pg.v2.adopted[ref.type]=ref.item.id}
  }
  for(const pg of ch.pages){
   const a=pg.v2.adopted;
   pg.dialogue=textLimit(pg.v2.versions.find(x=>x.id===a.text)?.text,20000);
   pg.status=a.final?'作画完了':a.image?'ネーム完成':a.text?'脚本':'構想'
  }
 }
 for(const row of [...s.adoptions].sort((a,b)=>String(b.at).localeCompare(String(a.at)))){
  const t=target(row),to=versions.get(row.proposalId),from=versions.get(row.previousId);
  if(!t||!to||to.arr!==t.arr||to.type!==t.type||from&&from.arr!==t.arr){warnings++;continue}
  check(t.pg.v2.adoptions.length<5000);
  t.pg.v2.adoptions.push(createRecord(VTYPE[t.type]+'の採用',(from?.item.title||'未採用')+' → '+to.item.title,{type:t.type,from:from?.item.id||'',to:to.item.id,source:to.item.source,created:textLimit(row.at,100)||when()}))
 }
 return {projects:[...works.values()],warnings,total,count:s.candidates.length,images:images.size}
}
async function importMaster(){
 const [file]=await filePick('.zip');if(!file)return;
 try{
  const plan=await readMaster(await zipRead(file));
  const r=await dialog('作品バックアップの取り込み','<p>新規作品として追加します。既存の作品は変更しません。大きな画像は圧縮します。</p><p>'+plan.total+' ページ ／ 候補 '+plan.count+' 件 ／ 画像 '+plan.images+' 枚</p><p>作品、話、候補、正式版、採用履歴が対象です。その他の記録 '+plan.warnings+' 件と未対応の設定は引き継ぎません。</p>'+plan.projects.map((x,i)=>'<label class="field">'+esc(x.name)+'<select name="master'+i+'"><option value="add">追加</option><option value="skip">除外</option></select></label>').join(''));
  if(!r)return;
  const added=plan.projects.filter((_,i)=>r['master'+i]==='add');if(!added.length)return;
  if(storageBlocked||state.projects.length+added.length>100)throw Error('保存状態と作品数を確認してください');
  const previous=state.projects,busy=X('dialog'),buttons=[...busy.querySelectorAll('button')],prevent=e=>e.preventDefault();
  X('dialogContent').textContent='作品を保存しています…';buttons.forEach(b=>b.disabled=true);busy.addEventListener('cancel',prevent);busy.showModal();
  try{
   state.projects=previous.concat(added);hydrate();
   if(!await flush())throw Error('保存できないため追加を取り消しました')
  }catch(e){state.projects=previous;throw e}
  finally{busy.removeEventListener('cancel',prevent);buttons.forEach(b=>b.disabled=false);busy.close('cancel')}
  render();toast(added.length+' 作品を追加しました。上部の作品一覧から選べます。')
 }catch(e){toast('作品の取り込みを中止しました。'+e.message,6000)}
}

function makeNameReturn(){
 const ch=chapter(),saved=pageId,mode=boardMode,pages=[];
 const canvas=document.createElement('canvas');canvas.width=PW;canvas.height=PH;
 let size=0;
 try{
  boardMode='normal';
  for(const [i,pg] of ch.pages.entries()){
   pageId=pg.id;drawPaper(canvas,false);
   const image=canvas.toDataURL('image/png'),text=buildPrompt()+'\n\n'+supplement(pg);
   size+=image.length+text.length*3;
   if(size>79000000||text.length>30000||image.length>16000000)throw Error('画像または作画指示が大きすぎます');
   pages.push({page:i+1,image,text})
  }
 }finally{pageId=saved;boardMode=mode}
 return {format:'mmb-name-return',version:1,app:'ichigoro-manga-studio',appVersion:'2',exportedAt:when(),project:{id:ch.id,name:project().name+' '+ch.title},pages}
}
async function readNameReturn(raw){
 const check=x=>{if(!x)throw Error('ページ番号、画像、文章またはファイルの形式が正しくありません')};
 check(raw?.format==='mmb-name-return'&&raw.version===1&&Array.isArray(raw.pages)&&raw.pages.length>0&&raw.pages.length<=300);
 const seen=new Set(),rows=[];
 for(const x of raw.pages){
  check(Number.isInteger(x.page)&&x.page>=1&&x.page<=300&&!seen.has(x.page)&&typeof x.text==='string'&&x.text.length<=30000);
  seen.add(x.page);
  check(typeof x.image==='string'&&x.image.length<=16000000&&/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(x.image));
  const bytes=Uint8Array.from(atob(x.image.split(',')[1]),c=>c.charCodeAt(0));
  const image=await resizeImage(new File([bytes],'board',{type:x.image.slice(5,x.image.indexOf(';'))}));
  rows.push({n:x.page,version:createRecord('画像ネーム '+x.page+'ページ',x.text,{type:'image',image,source:textLimit(raw.app,200)||'画像ネーム'})})
 }
 return rows
}
async function receiveNames(){
 const [f]=await filePick('.json,application/json');if(!f)return;
 try{
  if(f.size>80000000||storageBlocked)throw Error('容量と保存状態を確認してください');
  const raw=JSON.parse(await f.text()),all=await readNameReturn(raw),ch=chapter();

  const ans=await dialog('画像ネームを受け取る','<p>'+esc(textLimit(raw.project?.name,300))+' から「'+esc(ch.title)+'」へ '+all.length+' 件の画像と作画指示を追加します。現在の正式版と編集用のコマは変わりません。</p><p>現在の話は '+ch.pages.length+' ページです。範囲外のページを選ぶと、その番号まで空白ページを補います。画像は端末用に圧縮することがあります。</p><div class="stack">'+all.map(x=>'<label class="field">'+x.n+' ページ目<select name="take'+x.n+'">'+(x.n<=ch.pages.length?'<option value="yes">候補に追加</option><option value="skip">除外</option>':'<option value="skip">対象外（除外）</option><option value="yes">ページを増やして追加</option>')+'</select></label><details><summary>画像と作画指示の確認</summary><img class="asset-preview" src="'+x.version.image+'" alt="画像ネーム"><p>'+esc(x.version.text)+'</p></details>').join('')+'</div>');
  if(!ans)return;
  const rows=all.filter(x=>ans['take'+x.n]==='yes');if(!rows.length){toast('追加対象はありません');return}
  const end=Math.max(...rows.map(x=>x.n));
  const original=ch.pages,next=ch.pages.slice();
  while(next.length<end){const pg=makePage((next.length+1)+'ページ');pg.v2=extraPage(pg);next.push(pg)}
  for(const {n,version} of rows){
   const pg=next[n-1];if(pg.v2.versions.length>=1000)throw Error('候補の上限です');
   next[n-1]={...pg,v2:{...pg.v2,versions:[version,...pg.v2.versions]}}
  }
  const busy=X('dialog'),prevent=e=>e.preventDefault(),buttons=[...busy.querySelectorAll('button')];
  X('dialogContent').textContent='画像ネームを保存しています…';buttons.forEach(b=>b.disabled=true);busy.addEventListener('cancel',prevent);busy.showModal();
  try{ch.pages=next;hydrate();if(!await flush())throw Error('保存に失敗しました')}
  catch(e){ch.pages=original;throw e}
  finally{busy.removeEventListener('cancel',prevent);buttons.forEach(b=>b.disabled=false);busy.close('cancel')}
  pageId=next[rows[0].n-1].id;verType='image';location.hash='versions';render();toast('画像ネームの候補に追加しました')
 }catch(e){toast('取り込み中止　'+e.message,5500)}
}
