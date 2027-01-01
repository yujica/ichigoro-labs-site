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
 const p=project(),items=[],prompts=[],outputs=[],loose=[],imagePrompts=new Map(),unknown=new Set();
 const keysByAsset=new Map();
 const assetKey=k=>{if(!keysByAsset.has(k))keysByAsset.set(k,id());return keysByAsset.get(k)};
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
  check(s.characters.length<=200&&(s.characters.length||s.assets?.length||s.contents?.length||s.prompts?.length));
  native=s;const tags=new Map((s.tags||[]).map(t=>[t.id,textLimit(t.name,200)]));
  const assetFiles=new Map(m.files.map(x=>[x.assetId,x.original]));
  const assets=new Map((s.assets||[]).map(x=>[x.id,x])),images=new Map(),seen=new Set();
  async function readAsset(assetId){
    const a=assets.get(assetId),path=assetFiles.get(assetId);
    check(a&&typeof path==='string'&&Object.hasOwn(files,path),'画像ファイルが不足しています。');
    if(!images.has(assetId)){
     const bytes=files[path];check(['image/jpeg','image/png','image/webp'].includes(a.mimeType)&&bytes.length<=20*1024*1024,'未対応の画像形式または容量です。');
     if(bytes.length>=1050000)scaled++;
     images.set(assetId,await resizeImage(new File([bytes],'reference',{type:a.mimeType})))
    }
    return images.get(assetId)
  }
  async function readMaterial(assetId){
   const a=assets.get(assetId),path=assetFiles.get(assetId);
   check(a&&typeof path==='string'&&Object.hasOwn(files,path),'素材の画像ファイルが不足しています。');
   if(['image/jpeg','image/png','image/webp'].includes(a.mimeType))return {image:await readAsset(assetId)};
   const f=rawMaterial(path.split('/').pop(),files[path]);
   return {files:[f]}
  }
  const tagNames=row=>(row.tagIds||[]).map(k=>tags.get(k)).filter(Boolean).slice(0,200);
  for(const w of s.worlds||[]){
   check(typeof w.id==='string'&&w.id&&!catalog.has(w.id)&&typeof w.name==='string'&&w.name.trim()&&catalog.size<300);
   catalog.set(w.id,createRecord(textLimit(w.name,300),textLimit(w.memo)))
  }
  const unsupported=Object.keys(s).filter(k=>!['characters','character_settings','tags','assets','asset_links','app_settings','relationships','works','work_characters','relation_maps','worlds','character_variants','character_history','life_events','prompts','contents'].includes(k)&&Array.isArray(s[k])&&s[k].length);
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
    const a=assets.get(assetId),content=await readMaterial(assetId),image=content.image;
    const meta=createRecord(textLimit(a.name,300)||'人物素材','',{category:textLimit(a.category,100),memo:textLimit(a.memo),tags:tagNames(a),favorite:!!a.favorite,id:assetKey(assetId),_nativeAsset:assetId,_official:linked.some(x=>x.assetId===assetId&&x.official)});
    if(image&&assetId===row.mainAssetId){c.v2.refInfo.push(meta);c.refs.push(image)}
    else c.v2.materials.push({...meta,...content,characterId:c.id})
   }
   check(c.v2.materials.length<=200,'人物ごとの素材数が上限を超えています。');
   items.push(c)
  }
  const promptTypes=['基本キャラクター再現','イラスト生成','漫画生成','アニメーション生成','動画生成','3Dモデル生成','LINEスタンプ生成','グッズ制作','衣装変更','表情変更','ネガティブプロンプト'];
  const stamp=x=>Number.isFinite(new Date(x).getTime())?new Date(x).toISOString():'';
  const seenPrompts=new Set();
  check(Array.isArray(s.prompts||[])&&(s.prompts||[]).length<=1000,'プロンプトの形式か件数が上限外です。');
  for(const row of s.prompts||[]){
   const versions=row.versions||[],members=row.characterIds||[],f=record(row.fields);
   check(typeof row.id==='string'&&row.id&&!seenPrompts.has(row.id)&&typeof row.title==='string'&&row.title.trim()&&row.title.length<=300&&typeof row.body==='string'&&row.body.length<=30000&&Array.isArray(versions)&&versions.length<=100&&Array.isArray(members),'プロンプトの形式か文字数・版数が上限外です。');
   seenPrompts.add(row.id);
   const revisions=versions.slice().sort((a,b)=>a.no-b.no).map(v=>{
    check(typeof v.body==='string'&&v.body.length<=30000&&(!v.note||typeof v.note==='string'&&v.note.length<=300),'プロンプト履歴の形式または長さが上限外です。');
    return {text:v.body,note:v.note||'',created:stamp(v.savedAt)}
   });
   const pictures=[],links=(s.asset_links||[]).filter(x=>x.targetType==='prompt'&&x.targetId===row.id).sort((a,b)=>a.order-b.order);
   check(links.length<=30,'プロンプト画像の上限は30枚です。');
   for(const l of links){
    if(!['ref','result'].includes(l.role)){warnings++;continue}
    const image=await readAsset(l.assetId);
    pictures.push({materialId:assetKey(l.assetId),kind:l.role==='ref'?0:1,name:textLimit(assets.get(l.assetId).name,300),image})
   }
   const type=PROMPT_TYPES[promptTypes.indexOf(row.kind)]||textLimit(row.kind,100);
   warnings+=(row.variantIds||[]).length;
   const promptId=id();
   for(const l of links){if(!imagePrompts.has(l.assetId))imagePrompts.set(l.assetId,[]);imagePrompts.get(l.assetId).push(promptId)}
   prompts.push(createRecord(row.title,row.body,{id:promptId,type,links:[...new Set(members)],source:textLimit(f.service,300),model:textLimit(f.model,300),memo:textLimit(f.memo),created:stamp(row.createdAt)||when(),updated:stamp(row.updatedAt),rating:Math.round(clamp(Number(row.rating)||0,0,5)),pictures,revisions}))
  }
  const assigned=new Set([...s.characters.map(c=>c.mainAssetId),...(s.asset_links||[]).filter(x=>x.targetType==='character').map(x=>x.assetId)]);
  const usedFiles=new Set([...images.keys(),...[...assigned].filter(k=>assets.has(k))]);
  for(const [key,a] of assets){
   if(assigned.has(key))continue;
   const path=assetFiles.get(key);
   if(!['image/jpeg','image/png','image/webp'].includes(a.mimeType)&&!(/\.(pdf|txt|zip|clip|psd)$/i.test(path||'')))continue;
   const data=await readMaterial(key);
   loose.push(createRecord(textLimit(a.name,300)||'素材','',{...data,id:assetKey(key),links:[],category:textLimit(a.category,100),tags:tagNames(a),memo:textLimit(a.memo),created:stamp(a.createdAt)||when(),favorite:!!a.favorite,promptIds:imagePrompts.get(key)||[]}));
   usedFiles.add(key)
  }
  const seenContent=new Set(),fileCache=new Map();
  check(Array.isArray(s.contents||[])&&(s.contents||[]).length<=300,'成果物は300件までです。');
  for(const row of s.contents||[]){
   check(typeof row.id==='string'&&row.id&&!seenContent.has(row.id)&&typeof row.title==='string'&&row.title.trim()&&row.title.length<=300&&Array.isArray(row.characterIds||[]),'成果物の形式を確認してください。');
   seenContent.add(row.id);
   const f=record(row.fields),members=[...new Set(row.characterIds||[])];
   const links=(s.asset_links||[]).filter(x=>x.targetType==='content'&&x.targetId===row.id).sort((a,b)=>a.order-b.order);
   const ids=[...new Set([row.coverAssetId,...links.map(x=>x.assetId)].filter(Boolean))];
   check(ids.length<=100,'成果物の添付が100件を超えています。');
   const attached=[];let total=0;
   for(const key of ids){
    const a=assets.get(key),path=assetFiles.get(key);
    check(a&&typeof path==='string'&&Object.hasOwn(files,path),'成果物の添付ファイルが不足しています。');
    const bytes=files[path];total+=4*Math.ceil(bytes.length/3);
    check(bytes.length<=20*1024*1024&&total<=64000000,'成果物の添付は1件20MiB以内、合計約48MB以内です。');
    if(fileCache.has(key)){attached.push({...fileCache.get(key)});continue}
    const mime=['image/jpeg','image/png','image/webp'].includes(a.mimeType)?a.mimeType:'application/octet-stream';
    let name=fileName(textLimit(a.name,230)||'添付');
    if(mime!=='application/octet-stream'&&!/\.(png|jpe?g|webp)$/i.test(name))name+='.'+mime.split('/')[1];
    let raw='';for(let j=0;j<bytes.length;j+=16384)raw+=String.fromCharCode(...bytes.subarray(j,j+16384));
    const entry={name,mime,bytes:btoa(raw)};fileCache.set(key,entry);attached.push(entry);usedFiles.add(key)
   }
   outputs.push(createRecord(row.title,textLimit(f.memo),{files:attached,tags:members,type:textLimit(row.kind,100)||'その他',status:textLimit(row.status,50)||'未公開',memo:textLimit(f.url),from:p.id,date:textLimit(f.date,100),created:stamp(row.createdAt)||when(),updated:stamp(row.updatedAt)}));
   if(row.workId)warnings++
  }
  warnings+=assets.size-usedFiles.size
 }
 const usedNames=new Set(p.characters.map(c=>c.name));
 for(const c of items){
  const name=c.name;let n=1;
  while(usedNames.has(c.name))c.name=name.slice(0,130)+'（取込 '+n+++'）';
  usedNames.add(c.name);const oldId=c.id;c.id=id();for(const a of c.v2.materials)a.characterId=c.id;
  for(const a of [...(c.v2.refInfo||[]),...c.v2.materials]){
   if(!a)continue;
   for(const key of ['links','official'])if(a[key])a[key]=a[key].map(k=>k===oldId?c.id:k);
   if(a._official)a.official=[c.id];
   delete a._official
  }
  for(const key of Object.keys(c.v2.fields))if(!Object.values(FIELDS).flat().includes(key)&&!state.v2.customFields.some(x=>x.name===key))unknown.add(key)
 }
 const roster=new Map((native?.characters||[]).map((x,i)=>[x.id,items[i]]));
 for(let i=prompts.length-1;i>=0;i--){const a=prompts[i];
  const remapped=a.links.map(k=>roster.get(k)?.id).filter(Boolean);
  warnings+=a.links.length-remapped.length;
  if(a.links.length&&!remapped.length){prompts.splice(i,1);continue}
  a.links=remapped
 }
 for(let i=outputs.length-1;i>=0;i--){
  const a=outputs[i],tags=a.tags.map(x=>roster.get(x)?.id).filter(Boolean);
  warnings+=a.tags.length-tags.length;
  if(a.tags.length&&!tags.length)outputs.splice(i,1);
  else a.tags=tags
 }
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
 return {items,looseCount:loose.length,outputCount:outputs.length,promptCount:prompts.length,warnings,scaled,worldCount:catalog.size,works:works.size,edges:edges.length,maps:maps.length,apply(choices={}){
  check(project()===p,'作品が切り替わりました。');
  const chosen=items.filter((_,i)=>choices['row'+i]!=='skip');
  const extra=[...unknown].filter(key=>chosen.some(c=>Object.hasOwn(c.v2.fields,key)));
  check(p.characters.length+chosen.length<=200&&state.v2.customFields.length+extra.length<=100,'人物数または独自項目数の上限を超えます。');
  const keep=new Set(chosen.map(c=>c.id));
  const selectedOutputs=[];
  if(choices.includeOutputs==='yes')for(const a of outputs){
   const tags=a.tags.filter(k=>keep.has(k));
   if(a.tags.length&&!tags.length)continue;
   selectedOutputs.push({...a,tags})
  }
  check(p.v2.outputs.length+selectedOutputs.length<=300,'成果物が300件を超えます。');
  const selectedPrompts=[];
  if(choices.includePrompts==='yes')for(const a of prompts){
   const links=a.links.filter(k=>keep.has(k));
   if(a.links.length&&!links.length)continue;
   selectedPrompts.push({...a,links,characterId:links[0]||''})
  }
  check(p.v2.prompts.length+selectedPrompts.length<=1000,'プロンプトが1000件を超えます。');
  if(native)for(const c of chosen)for(const ev of c.v2.life)ev.tags=ev.tags.filter(k=>chosen.some(z=>z.id===k));
  const includedPrompts=new Set(selectedPrompts.map(a=>a.id));
  const additions=choices.includeLoose==='yes'?loose.map(x=>({...x,promptIds:x.promptIds.filter(k=>includedPrompts.has(k))})):[];
  if(!chosen.length&&!selectedOutputs.length&&!selectedPrompts.length&&!additions.length)return 0;
  check(p.v2.assets.length+additions.length<=400,'素材の上限は400件です。');
  p.v2.assets.push(...additions);
  if(!chosen.length){p.v2.outputs.push(...selectedOutputs);p.v2.prompts.push(...selectedPrompts);return additions.length+selectedOutputs.length+selectedPrompts.length}
  function mergeSharedImages(dest,cast){
   if(!native)return;
   const groups=new Map();
   for(const c of cast){
    const collect=(meta,image,ref)=>{
     if(!meta?._nativeAsset)return;
     const key=meta._nativeAsset;delete meta._nativeAsset;
     if(!groups.has(key))groups.set(key,[]);
     groups.get(key).push({c,meta,image,ref})
    };
    c.refs.forEach((image,i)=>collect(c.v2.refInfo[i],image,true));
    for(const a of c.v2.materials)collect(a,a.image,false)
   }
   const shared=[];
   for(const [key,rows] of groups){
    const promptIds=dest===p?(imagePrompts.get(key)||[]).filter(x=>includedPrompts.has(x)):[];
    if(promptIds.length)for(const r of rows)r.meta.promptIds=promptIds;
    if(rows.length<2)continue;
    const links=rows.map(r=>r.c.id),official=rows.filter(r=>r.meta.official?.includes(r.c.id)).map(r=>r.c.id);
    const first=rows[0],asset={...first.meta,characterId:'',image:first.image,links,official};
    shared.push(asset);
    for(const {c,meta,ref} of rows){
     if(ref)meta.sharedAsset=asset.id;
     else c.v2.materials=c.v2.materials.filter(m=>m!==meta)
    }
   }
   check(dest.v2.assets.length+shared.length<=400,'作品の共有素材が上限を超えます。');
   dest.v2.assets.push(...shared)
  }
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
    mergeSharedImages(dest,dest.characters);connect(dest,cast,key);added.push(dest)
   }
  }
  const shared=[...(state.v2.worldCatalog||[]),...catalog.values()];
  check(shared.length<=300,'共通の世界線の上限を超えます。');
  mergeSharedImages(p,chosen);connect(p,chosen);p.v2.outputs.push(...selectedOutputs);p.v2.prompts.push(...selectedPrompts);state.v2.worldCatalog=shared;state.projects.push(...added);
  state.v2.customFields.push(...extra.map(name=>({name,group:'profile'})));p.characters.push(...chosen);hydrate();return chosen.length
 }}
}
async function importCharacterArchive(packet){
 const [f]=packet?[]:await filePick('.zip');if(!packet&&!f)return;
 try{
  const plan=await prepareCharacterArchive(packet||await zipRead(f));
  const summary=plan.items.map((c,i)=>'<label class="field">'+esc(c.name)+' ・ 設定 '+Object.keys(c.v2.fields).length+' 件 ・ 派生 '+c.v2.variants.length+' 件 ・ 世界線の差分 '+c.v2.worlds.length+' 件 ・ 年表 '+c.v2.life.length+' 件 ・ 履歴 '+c.v2.history.length+' 件 ・ 画像 '+(c.refs.length+c.v2.materials.length)+' 枚<select name="row'+i+'"><option value="add">新しい人物として追加</option><option value="skip">取り込まない</option></select></label>').join('');
  const answer=await dialog(packet?'人物設定の取り込み':'人物ZIPの取り込み','<p>選んだ人物を現在の作品に追加します。同名の場合は別名を付けます。既存の人物は変更しません。</p>'+(plan.worldCount?'<p>共通の世界線 '+plan.worldCount+' 件を追加します。同名でも別の世界線になります。</p>':'')+(plan.looseCount?'<label class="field">人物未設定の素材 '+plan.looseCount+' 件<select name="includeLoose"><option value="yes">作品に追加</option><option value="no">追加しない</option></select></label>':'')+(plan.outputCount?'<label class="field">成果物 '+plan.outputCount+' 件<select name="includeOutputs"><option value="yes">選んだ人物に関連するものと人物未指定を追加</option><option value="no">追加しない</option></select></label>':'')+(plan.outputCount||plan.promptCount?'<small>取り込む記録の添付は、人物の選択にかかわらずすべて含みます。</small>':'')+(plan.promptCount?'<label class="field">プロンプト '+plan.promptCount+' 件<select name="includePrompts"><option value="yes">選んだ人物に関連するものと汎用を追加</option><option value="no">追加しない</option></select></label>':'')+(plan.works?'<label class="field">出演作品 '+plan.works+' 件<select name="includeWorks"><option value="no">出演メモのみ</option><option value="yes">独立した作品も作成（人物はコピー後に同期しません）</option></select></label>':'')+'<p>関係 '+plan.edges+' 件、相関図 '+plan.maps+' 件のうち選択した人物に該当する分を追加します。配置は再計算します。</p>'+summary+(plan.warnings?'<p>対象外の記録・素材が '+plan.warnings+' 件あります。対象外の履歴や関連素材などは移行されません。</p>':'')+(plan.scaled?'<p>大きな画像 '+plan.scaled+' 枚を端末用に圧縮します。</p>':''));
  if(!answer)return;
  if(await commitCastPlan(plan,answer)){cid=plan.items.find((_,i)=>answer['row'+i]!=='skip')?.id||cid;render();toast(packet?'人物設定を追加しました':'選択したデータを追加しました')}
 }catch(err){toast('取り込みを中止しました。'+err.message,5500)}
}

const priorExtraCharacter=extraCharacter;
extraCharacter=function(c,raw=c.v2){const v=priorExtraCharacter(c,raw);v.palette=listLimit(raw?.palette,100).map(x=>({hex:hex(x.hex),name:textLimit(x.name,100)}));for(const group of ['variants','worlds'])for(const item of v[group]){
 const original=raw?.[group]?.find(x=>x.id===item.id);item.fields=Object.fromEntries(Object.entries(record(original?.fields)).filter(([k])=>!['__proto__','constructor','prototype'].includes(k)).slice(0,500).map(([k,x])=>[k.slice(0,120),{value:textLimit(x?.value),status:['draft','confirmed','locked'].includes(x?.status)?x.status:'draft'}]));
}return v};
const priorExtraChapter=extraChapter;
extraChapter=function(c,raw=c.v2){const v=priorExtraChapter(c,raw);v.adopted=v.plot.some(x=>x.id===raw?.adopted)?raw.adopted:'';return v};
const priorDetails=renderDetails;
renderDetails=function(){priorDetails();if(!character())return;const v=character().v2;const top=$('#xCharSelect')?.closest('.surface');if(top)top.insertAdjacentHTML('beforeend','<div class="actions" style="margin-top:10px">'+vb('人物ZIPを取り込む','importCharZip')+vb('CHARACTER BASE用に書き出す','nativePerson')+'</div>');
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
enhanceStory=function(){priorEnhanceStory();const ch=chapter(),v=ch.v2,t=$('.two-col>div:last-child');if(!t)return;t.insertAdjacentHTML('afterbegin',section('話の構成・公開状態','<p><strong>'+esc(ch.title)+'</strong> · '+(v.published?'公開済み':'制作中')+'</p><p class="muted">'+ch.pages.filter(p=>p.v2.adopted.final).length+' / '+ch.pages.length+' ページ完成原稿採用済み</p><div class="actions">'+vb('話のあらすじ・メモ','chapterInfo')+vb('構成案・正式版','chapterPlot')+vb('通し読み','chapterRead')+vb(v.published?'公開状態を解除':'話を公開済みにする','chapterPublish')+'</div>')+editionPanel(v,v.plot.find(x=>x.id===v.adopted)))};
let allWorks=true;

libraryIndex=function(){const rows=[];for(const p of state.projects){const v=p.v2;const push=(a,k)=>rows.push({...a,indexKind:k,work:p.name,workId:p.id});for(const k of ['library','decisions','memory','rules','foreshadow','timeline','inbox','prompts','requests'])for(const a of v[k])push(a,k);for(const c of p.characters)push({title:c.name,text:castFull(c)},'character');for(const ch of p.chapters){for(const a of ch.v2.plot)push({...a,title:ch.title+' / '+a.title},ch.v2.adopted===a.id?'official':'versions');for(const pg of ch.pages){push({title:ch.title+' / '+pg.title,text:pg.summary+'\n'+pg.dialogue},'page');for(const a of pg.v2.versions)push({...a,title:pg.title+' / '+a.title},pg.v2.adopted[a.type]===a.id?'official':'versions')}}}return rows};

let libWork='',libPage=0,libOrder='';
renderLibrary=function(){
 if(libWork&&libWork!=='_loose'&&!state.projects.some(p=>p.id===libWork))libWork='';
 const filters={official:'正式版',versions:'候補',library:'資料',inbox:'受信箱',decisions:'決定事項',memory:'制作メモ',rules:'制作ルール',foreshadow:'伏線',timeline:'時系列',character:'人物',page:'話・ページ',prompts:'プロンプト',requests:'制作依頼'};
 const options=(rows,key)=>rows.map(([id,text])=>'<option value="'+esc(id)+'" '+(id===key?'selected':'')+'>'+esc(text)+'</option>').join('');
 const work=allWorks?libWork:project().id;
 xPage('story','library','資料庫・横断検索','空白で区切ると全語を含む資料を検索します。ひらがな・カタカナは区別しません。','<div class="surface x-pad"><label class="field">検索<input type="search" id="libraryQuery" value="'+esc(libraryQuery)+'" placeholder="作品名・本文・タグ・依頼先"></label><div class="two-col"><label class="field">作品<select id="libraryWork">'+options([['','全作品'],['_loose','作品未定'],...state.projects.map(z=>[z.id,z.name])],work)+'</select></label><label class="field">種類<select id="libraryFilter">'+options([['','全種類'],...Object.entries(filters)],libraryFilter)+'</select></label></div><div class="actions" id="libraryOrder"></div></div><div id="libraryRows" class="stack"></div>',vb('＋ 資料を追加','libAdd',xkind(work||project().id),'primary')+vb('ファイルを選ぶ','libraryFiles'));

 const index=libraryIndex().concat(state.v2.looseDocs.map(a=>({...a,indexKind:'library',workId:'_loose',work:'作品未定'}))).filter(x=>!work||x.workId===work);
 function draw(){
  const found=index.filter(x=>(!libraryFilter||x.indexKind===libraryFilter)&&matches(libraryQuery,x.title,x.text,x.work,x.memo,x.tags,x.source));
  const docs=found.filter(x=>x.indexKind==='library'),sorted=docs.filter(x=>x.status==='整理済み');
  X('libraryOrder').innerHTML=[['','すべて',found.length],['todo','未整理の資料',docs.length-sorted.length],['done','整理済みの資料',sorted.length]].map(([key,title,n])=>'<button type="button" class="'+(libOrder===key?'primary':'secondary')+'" data-order="'+key+'">'+title+' '+n+'</button>').join('');
  const rows=!libOrder?found:libOrder==='done'?sorted:docs.filter(x=>x.status!=='整理済み');
  const count=Math.ceil(rows.length/50);libPage=Math.max(0,Math.min(libPage,count-1));
  const nav=()=>'<div class="actions"><span>'+(rows.length?(libPage*50+1)+'〜'+Math.min(rows.length,(libPage+1)*50)+' / ':'')+rows.length+'件</span>'+(libPage?'<button type="button" data-shift="-1">前の50件</button>':'')+(libPage+1<count?'<button type="button" data-shift="1">次の50件</button>':'')+'</div>';
  X('libraryRows').innerHTML=nav()+rows.slice(libPage*50,libPage*50+50).map(a=>cardRecord({...a,title:a.work+' / '+a.title},(a.indexKind==='library'?vb('開いて整理','libEdit',xkind(a.workId)+' '+xid(a.id))+vb(a.status==='整理済み'?'未整理に戻す':'整理済みにする','libSorted',xkind(a.workId)+' '+xid(a.id))+(a.workId===project().id?vb('ごみ箱','trashRecord',xkind('library')+' '+xid(a.id),'danger'):''):'')+

  (a.workId!==project().id&&a.workId!=='_loose'?vb('作品を開く','openWork',xid(a.workId)):''))).join('')+(rows.length>50?nav():'');
 }
 X('libraryQuery').oninput=X('libraryQuery').onchange=e=>{libraryQuery=e.target.value;libPage=0;draw()};
 X('libraryFilter').onchange=e=>{libraryFilter=e.target.value;libPage=0;libOrder='';draw()};
 X('libraryWork').onchange=e=>{libWork=e.target.value;libPage=0;render()};

 X('libraryRows').onclick=e=>{if(e.target.dataset.shift){libPage+=Number(e.target.dataset.shift);draw();X('libraryRows').scrollIntoView({block:'start'})}};
 X('libraryOrder').onclick=e=>{if(e.target.hasAttribute('data-order')){libOrder=e.target.dataset.order;libPage=0;draw()}};
 draw()
};
// Promote locally shared files before their original owner or reference disappears.
function retainShared(p,c,onlyIndex){
 const keep=[],refs=c.v2.refInfo,materials=c.v2.materials;
 function stage(m,image,i){
  if(!m||m.sharedAsset&&p.v2.assets.some(a=>a.id===m.sharedAsset&&a.image===image))return;
  const links=(m.links||[]).filter(k=>k!==c.id&&p.characters.some(x=>x.id===k));
  if(!links.length&&!p.v2.prompts.some(x=>m.promptIds?.includes(x.id)||x.pictures?.some(pic=>pic.materialId===m.id)))return;
  const asset={...m,id:m.id||id(),image,characterId:'',links,official:(m.official||[]).filter(k=>links.includes(k))};
  delete asset.sharedAsset;
  keep.push({m,asset,i})
 }
 c.refs.forEach((src,i)=>{if(onlyIndex==null||i===onlyIndex)stage(refs[i],src,i)});
 if(onlyIndex==null)for(const a of materials)stage(a,a.image);
 if(p.v2.assets.length+keep.length>400)return null;
 const promoted=[];
 for(const {m,asset,i} of keep){
  p.v2.assets.push(asset);
  if(i!=null)refs[i]={...m,sharedAsset:asset.id};
  else c.v2.materials=c.v2.materials.filter(x=>x!==m);
  if(m.links?.includes(c.id))promoted.push({id:asset.id,official:!!m.official?.includes(c.id)})
 }
 return promoted
}
const prevAct2=act;
act=async function(el){const a=el.dataset.action,p=project();if(a==='deleteProject'){if(!await confirmDelete(p.name+' をごみ箱へ移しますか？'))return;archive('project',p.name,p,p.id);state.projects=state.projects.filter(x=>x.id!==p.id);if(!state.projects.length)state.projects=[makeProject()];state.active=state.projects[0].id;cid='';chapterId='';pageId='';panelIndex=0;undoBoard=[];done();return}
if(a==='addChapter'&&p.chapters.some(t=>t.v2?.episodeNumber!=null))return xact({dataset:{v2:'episodeSize'}});
if(a==='editChapter'){const ch=p.chapters.find(x=>x.id===el.dataset.id);if(!ch)return;const r=await dialog('話を編集','<label class="field">タイトル<input name="title" required value="'+esc(ch.title)+'"></label>'+(p.chapters.length>1?'<label class="field">操作<select name="op"><option value="rename">名前を変更</option><option value="delete">ごみ箱へ移す</option></select></label>':''));if(!r)return;if(r.op==='delete'){if(!await confirmDelete(ch.title+' と全ページをごみ箱へ移しますか？'))return;archive('chapter',ch.title,ch,p.id,ch.id);p.chapters=p.chapters.filter(x=>x.id!==ch.id);chapterId='';pageId='';panelIndex=0}else if(r.title.trim())ch.title=r.title.trim();done();return}
if(a==='deleteChar'||a==='removeRef'){
 const c=character(),index=Number(el.dataset.index),remove=a==='removeRef';
 if(!c||remove&&!c.refs[index])return;
 if(!await confirmDelete(remove?'この参照画像を外しますか？ 他の人物が使う画像は素材庫に残ります。':c.name+' をごみ箱へ移しますか？ 共有している素材は残ります。'))return;
 if(project()!==p||character()!==c)return;
 const saved={assets:p.v2.assets.slice(),characters:p.characters,relations:p.relations,trash:state.v2.trash.slice(),refs:c.refs.slice(),info:c.v2.refInfo.slice(),materials:c.v2.materials};
 const promoted=retainShared(p,c,remove?index:null);
 if(!promoted)return toast('共有素材を残すための空きがありません。素材を整理してください');
 if(remove){
  c.refs.splice(index,1);c.v2.refInfo.splice(index,1)
 }else{
  const relations=p.relations.filter(r=>r.from===c.id||r.to===c.id);
  archive('character',c.name,{character:c,relations,promoted},p.id);
  p.characters=p.characters.filter(x=>x.id!==c.id);p.relations=p.relations.filter(r=>!relations.includes(r))
 }
 if(!await flush()){
  p.v2.assets=saved.assets;p.characters=saved.characters;p.relations=saved.relations;state.v2.trash=saved.trash;
  c.refs=saved.refs;c.v2.refInfo=saved.info;c.v2.materials=saved.materials;
  return toast('保存できず変更を取り消しました')
 }
 if(!remove)cid='';
 render();return
}return prevAct2(el)};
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
case'storyEdit':case'storyDiff':case'storyRestore':await updateEdition(ch,a,k);return;
case'chapterInfo':{const r=await dialog('話の情報','<label class="field">あらすじ<textarea name="synopsis">'+esc(v.synopsis)+'</textarea></label><label class="field">制作メモ<textarea name="notes">'+esc(v.notes)+'</textarea></label>');if(!r)return;Object.assign(v,r);break}
case'chapterPlot':{const r=await dialog('話の構成案・正式版','<div class="stack">'+v.plot.map(x=>cardRecord({...x,status:v.adopted===x.id?'正式版':'候補'},vb('正式採用','chapterAdopt',xid(x.id))+vb('改稿','chapterRevise',xid(x.id)))).join('')+'</div><label class="field">新規構成案の題名<input name="title"></label><label class="field">構成案<textarea name="text" rows="6"></textarea></label>');if(!r?.title.trim()||!r.text.trim())return;v.plot.push(createRecord(r.title,r.text));break}
case'chapterAdopt':if(!v.plot.some(x=>x.id===k))return;X('dialog')?.close('cancel');await new Promise(r=>setTimeout(r,30));if(v.adopted&&v.adopted!==k&&!await confirmDelete('正式版を更新しますか？'))return;
 if(v.adopted!==k){
  const item=v.plot.find(x=>x.id===k),log=ch.pages[0].v2.adoptions;
  if(log.length>=5000||editionRows(v).length>=5000)return toast('保存上限です');
  appendEdition(v,item,'adopt',k);
  log.unshift(createRecord('ストーリー採用',item.title,{type:'plot',from:v.adopted||'',to:k,source:item.source||''}));
  v.adopted=k
 }
 break;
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
case'openEditable':await openEditable();return;
case'inboxDraft':{const row=p.v2.inbox.find(x=>x.id===k);if(row)await openEditable(row.text);return}
case'pasteDraft':{const r=await dialog('コマ割りの設計メモ','<label class="field">AIの回答または下書きJSON<textarea rows="12" name="draft" placeholder="mmb-name-draft 形式1" required></textarea></label>');if(r)await openEditable(r.draft);return}
case'saveEditable':await saveEditable();return;
case'receiveNames':await receiveNames();return;
case'sendNames':{
 if(!await confirmDelete('この話の全ページを、編集中のコマ割りから画像と作画指示に変換します。人物設定を含むため共有前に内容を確認してください。'))return;
 try{download(fileName(ch.title)+'_画像ネーム.json',JSON.stringify(makeNameReturn()))}catch(e){toast(e.message)}
 return}
case'pickMasterSnapshot':await pickMasterSnapshot();return;
case'nativeMaster':{
 try{
  const z=project(),a=masterExchange(z);
  if(await dialog('原稿の交換用ZIP','<p>'+esc(z.name)+' ／ '+a.counts.episodes+'話・'+a.counts.chapters+'章・'+a.pages+'ページ</p><p>物語・文字ネーム・絵ネーム・完成画の候補 '+a.counts.candidates+'件、表紙・代表画像を含む画像 '+a.images+'枚、採用記録 '+a.counts.adoptions+'件、伏線 '+a.counts.foreshadows+'件、時系列 '+a.counts.timeline+'件、作品のルール '+a.counts.rules+'件を保存します。全作品共通のルールは含みません。候補にない編集中の台詞は未採用で追加します。</p><p>編集用のコマ、伏線の自由入力日付、独自の状態、その他の制作資料、解除・削除などの履歴（対象外 '+a.skipped+'件）は含みません。工房のバックアップも保存してください。</p><p>相手側でZIPを復元するときは、既存データの上書きに注意してください。</p>'+(z.v2.inbox.some(x=>['pending','registered'].includes(x.status))?'<label class="row"><input type="checkbox" id="includeInbox">受信箱の未振り分け・登録済み原文を含める（紐付け先がない原文は未振り分け）</label>':'')+(z.v2.library.length?'<label class="row"><input type="checkbox" id="includeLibrary">作品の資料 '+z.v2.library.length+'件（原文・作成者・メモ）を含める</label>':'')+(state.v2.looseDocs.length?'<label class="row"><input type="checkbox" id="includeLoose">作品未定の資料も全件含める（他作品に関する資料に注意） '+state.v2.looseDocs.length+'件</label>':'')+(z.v2.requests.some(r=>['story','textname','imagename','namedraft','free','check'].includes(r.type))?'<label class="row"><input type="checkbox" id="includeBriefs">制作依頼の指示・編集した全文・直近の受け渡し文も含める（人物情報や制作記憶に注意。整合性レビューや資料の選択状態は除外）</label>':'')+(z.characters.length?'<label class="row"><input type="checkbox" id="includeMasterCast">人物 '+z.characters.length+'人の名前・外見・過去の経験・先頭の参照画像・作品と話の役どころ・伏線と時系列の人物リンクも含める</label><label class="row"><input type="checkbox" id="includeSnapshot">全人物の標準設定・派生・世界線を画像なしの写しとして含める（別途取り込み用）</label>':'')))download(fileName(z.name)+'-master-base.zip',X('includeMasterCast')?.checked||X('includeSnapshot')?.checked||X('includeBriefs')?.checked||X('includeLibrary')?.checked||X('includeLoose')?.checked||X('includeInbox')?.checked?masterExchange(z,X('includeMasterCast')?.checked,X('includeSnapshot')?.checked,X('includeBriefs')?.checked,X('includeLibrary')?.checked,X('includeLoose')?.checked,X('includeInbox')?.checked).blob:a.blob)
 }catch(err){toast('書き出しを中止しました。'+err.message)}
 return
}
case'importMaster':await importMaster();return;
case'receiveCast':await receiveTransfer();return;
case'transferAll':case'transferOne':{
 const selected=a==='transferOne'?chosenDossier():p.characters;
 if(a==='transferOne'&&!X('dossierTarget')?.value){toast('対象から人物を選んでください');return}
 try{await copy(characterTransfer(selected))}catch(err){toast(err.message)}return
}
case'nativeProject':{
 if(!character()){toast('人物を登録してください');return}
 if(!await dialog('作品内の人物資料をまとめて書き出す','<p>現在の作品の人物設定・素材・関係・相関図のメンバー・プロンプト・成果物をCHARACTER BASE形式のZIPにまとめます。メモや画像、文書も含まれます。</p><p>原稿、ネーム、独自項目、相関図の位置などは含みません。工房のバックアップは別に保存してください。取り込み先では既存のデータを残す「追加」を選べます。</p>'))return;
 try{download(fileName(project().name)+'-character-base.zip',await nativePersonZip(character(),true))}catch(err){toast('書き出しを中止しました。'+err.message)}
 return
}
case'nativePerson':{
 const who=character();if(!who)return;
 if(!await dialog('人物の交換用ZIP','<p>'+esc(who.name)+' の標準設定・派生・世界線・年表・対応する履歴・関連素材と作品の基本情報を書き出します。</p><p>他の人物、独自項目、相関図、プロンプト、成果物は含みません。全データの保存には工房のバックアップを使ってください。</p>'))return;
 try{download(fileName(who.name)+'-character-base.zip',await nativePersonZip(who))}catch(err){toast('書き出しを中止しました。'+err.message)}
 return
}
case'importCharZip':await importCharacterArchive();return;
case'restoreTrash':{const t=state.v2.trash.find(x=>x.id===k);if(!t)return;if(!['project','chapter','character'].includes(t.kind))return priorXact(e);const dest=state.projects.find(x=>x.id===t.projectId);if(t.kind==='project'){const z=normalize({projects:[t.payload],active:t.payload.id}).projects[0];if(state.projects.some(x=>x.id===z.id)){toast('同じIDの作品が存在します');return}state.projects.push(z);state.active=z.id;cid='';chapterId='';pageId=''}else if(!dest){toast('先に元の作品を復元してください');return}else if(t.kind==='chapter'){const z=normalize({projects:[{...dest,chapters:[t.payload]}],active:dest.id}).projects[0].chapters[0];if(dest.chapters.some(x=>x.id===z.id)){toast('同じIDの話が存在します');return}dest.chapters.push(z)}else{const raw=t.payload.character||t.payload,z=normalize({projects:[{...dest,characters:[raw]}],active:dest.id}).projects[0].characters[0];if(dest.characters.some(x=>x.id===z.id)){toast('同じIDの人物が存在します');return}dest.characters.push(z);
 for(const item of Array.isArray(t.payload.promoted)?t.payload.promoted:[]){
  const asset=dest.v2.assets.find(a=>a.id===item?.id);
  if(!asset)continue;
  asset.links=[...new Set([...(asset.links||[]),z.id])];
  if(item.official)asset.official=[...new Set([...(asset.official||[]),z.id])]
 }
 const ids=new Set(dest.characters.map(x=>x.id));for(const r of t.payload.relations||[])if(ids.has(r.from)&&ids.has(r.to)&&!dest.relations.some(x=>x.id===r.id))dest.relations.push(r)}state.v2.trash=state.v2.trash.filter(x=>x.id!==k);break}
default:return priorXact(e)
}done()};
X('dialog').addEventListener('click',e=>{const el=e.target.closest('[data-v2]');if(el&&!el.disabled)xact(el).catch(err=>{console.error(err);toast('操作に失敗しました')})});
// Decode replacement artwork before exporting the canvas.
const priorMakeArtZip=makeArtZip;
makeArtZip=async function(){for(const pn of page().board.panels){const src=pn.v2.replacement;if(!src)continue;let img=imgCache.get(src);if(!img){img=new Image();img.src=src;imgCache.set(src,img)}try{await img.decode()}catch{}}return priorMakeArtZip()};
init().catch(e=>{$('#app').textContent='制作データを読み込めませんでした。ブラウザを再読み込みしてください。';console.error(e)});

function masterSnapshot(chars,stamp){
 const a=characterPacket(chars).stores;
 const variants=a.character_variants.map((x,order)=>({...x,order})),worlds=a.worlds,settings=a.character_settings;
 return {id:'cbsnap_'+id(),importedAt:stamp,exportedAt:stamp,appVersion:'ichigoro',formatVersion:2,kind:'all',fileName:'character-base.zip',
 counts:{characters:chars.length,variants:variants.length,worlds:worlds.length,works:a.works.length,settings:settings.length},
 characters:a.characters,variants,worlds,works:a.works.map(({id,title})=>({id,title})),workCharacters:a.work_characters,settings,customFieldLabels:{}}
}
async function pickMasterSnapshot(){
 const [file]=await filePick('.zip');if(!file)return;
 try{
  const files=await zipRead(file),m=JSON.parse(utf8d.decode(files['manifest.json'])),d=JSON.parse(utf8d.decode(files['data.json']));
  if(m.app!=='MANGA MASTER BASE'||m.formatVersion!==16||d.formatVersion!==16)throw Error('MANGA MASTER BASE 形式16の原稿ZIPを選んでください');
  const rows=listLimit(d.stores?.charSnapshots,200).filter(a=>a.formatVersion===2&&Array.isArray(a.characters)&&a.characters.length);
  if(!rows.length)throw Error('この原稿ZIPに人物設定の写しはありません');
  const r=await dialog('人物設定の写しを選択','<p>原稿や画像は読み込みません。このあと現在の作品に追加する人物を選べます。</p><label class="field">CHARACTER BASE の写し<select name="snapshot">'+rows.map((x,i)=>'<option value="'+i+'">'+esc(x.fileName||'名称なし')+' ・ '+x.characters.length+'人 ・ '+esc(x.exportedAt||'日時不明')+'</option>').join('')+'</select></label>');
  if(!r)return;
  const x=rows[+r.snapshot],stores={characters:x.characters,character_variants:x.variants||[],worlds:x.worlds||[],works:x.works||[],work_characters:x.workCharacters||[],character_settings:x.settings||[]};
  if(!Object.values(stores).every(a=>Array.isArray(a)&&a.length<=20000))throw Error('写しの形式または件数が未対応です');
  await importCharacterArchive({'manifest.json':utf8.encode(JSON.stringify({app:'CHARACTER BASE',formatVersion:2,files:[]})),'data.json':utf8.encode(JSON.stringify({formatVersion:2,stores}))})
 }catch(e){toast('取り込みを中止しました。'+e.message)}
}
function masterExchange(p,withCast=false,withSnapshot=false,withBriefs=false,withLibrary=false,withLoose=false,withInbox=false){
 const exportedAt=when(),v=extraProject(p),workId='work_'+p.id,dates={createdAt:exportedAt,updatedAt:exportedAt};
 const files={},s={works:[{id:workId,title:p.name,theme:v.theme,nextAction:v.next,direction:v.direction,longPlan:v.structure,drawingGuide:v.art,synopsis:v.synopsis,status:({'構想中':'planning','休止中':'paused','完結':'completed'})[v.phase]||'active',isSample:false,...dates}],chapters:[],episodes:[],manuscripts:[],sources:[],candidates:[],adoptions:[],decisions:[],memories:[],foreshadows:[],timeline:[],requests:[],rules:[],charSnapshots:[],ownChars:[],charRefs:[],pageRefs:[],aiPermissions:[],trash:[],meta:[{key:'formatVersion',value:16}]};
 let images=0,size=0,pages=0,skipped=0;
 function storePicture(image){
     const m=/^data:(image\/(?:png|webp|jpeg));base64,(.+)$/.exec(image);
     if(!m||++images>998)throw Error('画像の形式または枚数を確認してください');
     const key='files/'+String(images).padStart(5,'0'),data=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));
     if(data.length>20971520||(size+=data.length)>83886080)throw Error('画像が大きすぎます');
     files[key]=data;return {$image:key,type:m[1]}
    }
 if(v.finish==="color")s.works[0].artColor=true;
 if(v.cover)s.works[0].cover=storePicture(v.cover);
 for(const [i,ch] of p.chapters.entries()){
  const episodeId='ep_'+ch.id,official={},cv=ch.v2||extraChapter(ch);
  pages+=ch.pages.length;
  if(i>=200||ch.pages.length>300||pages>2000)throw Error('話数またはページ数が交換上限を超えます');
  s.episodes.push({id:episodeId,workId,title:ch.title==='第'+episodeNumber(ch,i)+'話'?'':ch.title,number:episodeNumber(ch,i),pageCount:ch.pages.length,...dates,official,chapterId:v.arcs.some(x=>x.id===cv.arcId)?"ch_"+cv.arcId:null,synopsis:cv.synopsis,climax:!!cv.climax,...(cv.outlineImage?{flowImage:storePicture(cv.outlineImage)}:{})});
  function group(kind,page,items,chosen,history,editions=[]){
   const latest=editions.findLast(x=>x.to===chosen),source=latest?latest.from:chosen;
   const derived=new Set(editions.filter(x=>x.from!==x.to).map(x=>x.to));
   for(const x of editions)derived.delete(x.from);
   for(const h of history)derived.delete(h.to);
   const base={workId,episodeId,kind,page},refs=new Map();
   for(const x of items){
    if(derived.has(x.id))continue;
    const adopted=x.id===source,createdAt=x.created||exportedAt;
    const r={...base,id:'prop_'+x.id,ai:x.source||'',content:x.text||'',memo:x.memo||'',status:adopted?'adopted':'pending',createdAt,updatedAt:createdAt};
    if(r.content.length>30000||refs.has(x.id))throw Error('原稿が長すぎるか候補が重複しています');
    if(x.image)r.image=storePicture(x.image);
    refs.set(x.id,r);s.candidates.push(r)
   }
   const current=refs.get(source);
   for(const h of [...history].reverse()){
    const to=refs.get(h.to),from=refs.get(h.from);
    if(!to){skipped++;continue}
    if(to===current)to.adoptedAt=h.created;
    s.adoptions.push({...base,id:'adopt_'+h.id,proposalId:to.id,previousId:from?.id||null,at:h.created||exportedAt})
   }
   if(editions.length){
    for(const x of editions){
     const id=x===latest?'ms_'+chosen:'ms_'+episodeId+'_'+page+'_'+x.no,createdAt=x.created||exportedAt;
     if(x===latest)official[kind+'|'+(page??'story')]=id;
     s.manuscripts.push({...base,id,no:x.no,content:x.text,reason:x.reason,sourceProposalId:refs.get(x.from)?.id||null,sourceAi:x.source||'',createdAt,updatedAt:createdAt,restoredFromNo:x.restoredFromNo})
    }
    return
   }
   if(!current)return;
   if(!current.adoptedAt){
    current.adoptedAt=current.createdAt;
    s.adoptions.push({...base,id:'adopt_'+chosen,proposalId:current.id,previousId:null,at:current.createdAt})
   }
   if(kind==='finalart')return;
   const ms='ms_'+chosen;
   official[kind+'|'+(page??'story')]=ms;
   s.manuscripts.push({...base,id:ms,no:1,content:current.content,reason:'adopt',sourceProposalId:current.id,sourceAi:current.ai,createdAt:current.adoptedAt,updatedAt:current.adoptedAt})
  }
  group('story',null,cv.plot,cv.adopted,ch.pages.flatMap(pg=>pg.v2?.adoptions?.filter(x=>x.type==='plot')||[]),cv.editions||[]);
  for(const [j,pg] of ch.pages.entries()){
   const pv=pg.v2||extraPage(pg);
   if(pv.finish)(s.episodes.at(-1).artColorPages||={})[j+1]=pv.finish==='color';
   for(const ref of pv.drawRefs||[])s.pageRefs.push({id:'pref_'+ref.id,workId,episodeId,page:j+1,memo:ref.text,image:storePicture(ref.image),createdAt:ref.created});
   for(const [type,kind] of [['text','textname'],['image','imagename'],['final','finalart']]){
    const items=pv.versions.filter(x=>x.type===type);
    if(type==='text'&&pg.dialogue?.trim()&&!items.some(x=>x.text===pg.dialogue))items.push({id:pg.id,text:pg.dialogue,source:'工房・編集中'});
    group(kind,j+1,items,pv.adopted[type],pv.adoptions.filter(x=>x.type===type),type==='text'?editionRows(pv):[])
   }
  }
 }
 const ep=k=>p.chapters.some(ch=>ch.id===k)?'ep_'+k:null;
 if(withLibrary||withLoose){
  const addDoc=(r,owner)=>s.sources.push({id:'inbox_'+r.id,origin:'inbox',raw:r.text,body:r.text,fileName:null,sourceAi:r.source||'',title:r.title,...(owner?{workId:owner}:{}),page:null,kind:'other',how:'manual',problems:[],declared:{},decisions:[],openQuestions:[],nextActions:[],rejectedList:[],status:'archived',filedProposalId:null,memo:r.memo||'',organized:r.status==='整理済み',createdAt:r.created,updatedAt:exportedAt});
  if(withLibrary)for(const r of v.library)addDoc(r,workId);
  if(withLoose)for(const r of state.v2.looseDocs)addDoc(r,null)
 }
 if(withInbox)for(const r of p.v2.inbox){
  if(!['pending','registered'].includes(r.status))continue;
  const pending=r.status==='pending',target=pending?routeAnswer(r):null;
  const ch=p.chapters.find(x=>x.id===r.chapterId),pg=ch?.pages.find(x=>x.id===r.pageId);
  const items=r.type==='plot'?ch?.v2.plot:pg?.v2.versions;
  const item=items?.find(a=>a.id===r.to||a.from===r.id);
  const ref=item&&s.candidates.find(a=>a.id==='prop_'+item.id);
  if(target&&target.p!==p)throw Error('別作品宛の回答があります。先に振り分けるか、受信箱を含めず保存してください');
  const episodeId=ref?.episodeId||(target?'ep_'+target.ch.id:null),page=ref?.page??(target?.pg?String(target.ch.pages.indexOf(target.pg)+1):null);
  const kind=ref?.kind||({plot:'story',text:'textname',image:'imagename'})[target?.type]||'other';
  const declared={schemaVersion:'1',workId,work:p.name,episodeId,page,kind,ai:r.source||''};
  if(target&&(r.from||routingHeader(r.text).data.baseVersionId))declared.baseVersionId=r.from?'ms_'+r.from:routingHeader(r.text).data.baseVersionId;
  s.sources.push({id:'inbox_'+r.id,origin:'inbox',raw:r.text,body:routingHeader(r.text).text,fileName:null,sourceAi:r.source||'',title:r.title,workId,episodeId,page,kind,how:episodeId?'id':'manual',problems:[],declared,decisions:[],openQuestions:[],nextActions:[],rejectedList:[],status:ref?'filed':'pending',filedProposalId:ref?.id||null,memo:r.memo||'',createdAt:r.created,updatedAt:exportedAt})
 }
 if(withBriefs)for(const r of v.requests){
  if(!['story','textname','imagename','namedraft','free','check'].includes(r.type))continue;
  const ch=p.chapters.find(x=>x.id===r.chapterId),page=ch?.pages.findIndex(x=>x.id===r.pageId)??-1;
  if(r.chapterId&&!ch||r.pageId&&page<0)throw Error('依頼の対象が見つかりません。対象を確認してください');
  const sent=r.sentText||null;
  s.requests.push({id:'req_'+r.id,workId,episodeId:ep(r.chapterId),page:page<0?null:String(page+1),purpose:r.type,ai:r.source||'',instruction:r.memo||'',sections:{},ruleChoice:{},editedText:r.text||null,status:sent?'sent':'draft',sentAt:sent?r.sentAt:null,sentText:sent,refVersions:[],createdAt:r.created,updatedAt:exportedAt})
 }
 if(withSnapshot&&p.characters.length)s.charSnapshots.push(masterSnapshot(p.characters,exportedAt));
 const cast=new Map();
 if(withCast)for(const c of p.characters){
  const characterId='own_'+c.id;
  cast.set(c.id,characterId);
  s.ownChars.push({id:characterId,name:c.name,look:c.appearance||'',memo:c.background||'',...(c.refs[0]?{image:storePicture(c.refs[0])}:{}),...dates});
  function link(ch,role){
   s.charRefs.push({id:'cref_'+(ch?ch.id+'_':'')+c.id,workId,episodeId:ch?'ep_'+ch.id:null,characterId,variantId:null,worldId:null,role:role||'',note:'',nameAtLink:c.name,snapshotExportedAt:exportedAt,...dates})
  }
  link(null,c.role);
  for(const ch of p.chapters)if(ch.v2?.characters?.includes(c.id))link(ch,ch.v2.roles?.find(r=>r.characterId===c.id)?.text)
 }
 const note=a=>({workId,title:a.title,detail:a.text,characterIds:storyLinks(a,'characterId').map(k=>cast.get(k)).filter(Boolean),createdAt:a.created,updatedAt:exportedAt});
 s.chapters=v.arcs.map((a,i)=>({id:'ch_'+a.id,workId,title:a.title,order:i+1,createdAt:a.created,updatedAt:exportedAt}));
 s.rules=v.rules.map(a=>({id:'rule_'+a.id,workId,title:a.title,text:a.text,purpose:a.purpose||'all',enabled:a.enabled!==false,createdAt:a.created,updatedAt:exportedAt}));
 s.foreshadows=v.foreshadow.map(a=>({...note(a),id:'fs_'+a.id,status:threadCode(a.status),plantedEpisodeId:ep(a.chapterId),plantedPage:a.plantedPage||null,resolveEpisodeId:ep(a.resolveChapterId),resolvePage:a.resolvePage||null}));
 s.timeline=v.timeline.map((a,i)=>({...note(a),id:'tl_'+a.id,order:i+1,when:a.date,episodeIds:storyLinks(a,'chapterId').map(ep).filter(Boolean)}));
 const counts=Object.fromEntries(Object.entries(s).map(([k,a])=>[k,a.length]));
 if(Object.values(counts).some(n=>n>20000))throw Error('記録数が上限を超えます');
 files['manifest.json']=JSON.stringify({app:'MANGA MASTER BASE',formatVersion:16,appVersion:'0.75.0',exportedAt,counts,files:images});
 files['data.json']=JSON.stringify({formatVersion:16,stores:s});
 const blob=zipStore(files);
 if(blob.size>83886080)throw Error('80MBを超えます');
 return {blob,counts,images,pages,skipped}
}
async function readMaster(files){
 const check=(ok,why='作品ZIPに不足・重複・範囲外の値があります')=>{if(!ok)throw Error(why)};
 const json=key=>{check(Object.hasOwn(files,key));return JSON.parse(utf8d.decode(files[key]))};
 const m=json('manifest.json'),d=json('data.json'),s=d.stores;
 check(m.app==='MANGA MASTER BASE'&&m.formatVersion===16&&d.formatVersion===16&&s,'MANGA MASTER BASE 形式16のバックアップを選択してください');
 const core=['works','episodes','manuscripts','candidates','adoptions'];
 for(const key of core)check(Array.isArray(s[key])&&s[key].length<=20000);
 check(s.works.length&&s.works.length<=100);
 let warnings=Object.entries(s).reduce((n,[k,list])=>n+(!core.includes(k)&&!['meta','foreshadows','timeline','rules','chapters','ownChars','charRefs','pageRefs','requests','sources'].includes(k)&&Array.isArray(list)?list.length:0),0);
 const works=new Map(),episodes=new Map(),versions=new Map(),images=new Map(),names=new Set(state.projects.map(x=>x.name));
 const kind=new Map([['story','plot'],['textname','text'],['imagename','image'],['finalart','final']]);
 let total=0;
 const put=(map,k,value)=>{check(typeof k==='string'&&k&&!map.has(k));map.set(k,value)};
 for(const w of s.works){
  const title=textLimit(w.title,150);check(title.trim());let name=title,i=1;
  while(names.has(name))name=title.slice(0,130)+'（取込 '+i+++'）';names.add(name);
  const p=makeProject(name);p.chapters=[];p.v2=extraProject(p,{phase:({active:'制作中',planning:'構想中',paused:'休止中',completed:'完結'})[w.status],theme:w.theme,next:w.nextAction,direction:w.direction,structure:w.longPlan??w.structure,finish:w.artColor===true?"color":"mono",art:w.drawingGuide,cover:await picture(w.cover),synopsis:w.synopsis});
  put(works,w.id,p)
 }
 const sections=s.chapters??[],arcs=new Map();check(Array.isArray(sections)&&sections.length<=20000);
 for(const row of [...sections].sort((a,b)=>a.order-b.order)){
  const p=works.get(row.workId);check(p&&p.v2.arcs.length<200);
  const arc=createRecord(textLimit(row.title,300)||'章','',{created:textLimit(row.createdAt,100)||when()});
  put(arcs,row.id,{arc,p});p.v2.arcs.push(arc)
 }
 for(const ep of [...s.episodes].sort((a,b)=>a.number-b.number)){
  const p=works.get(ep.workId);check(p&&p.chapters.length<200&&Number.isInteger(ep.pageCount)&&ep.pageCount>0&&ep.pageCount<=300);
  total+=ep.pageCount;check(total<=2000,'ページの合計が2000を超えます');
  const ch=makeChapter(textLimit(ep.title,200)||'第'+(Number.isSafeInteger(ep.number)&&ep.number>=0?ep.number:p.chapters.length+1)+'話');ch.v2=extraChapter(ch);
  ch.pages=Array.from({length:ep.pageCount},(_,i)=>{const pg=makePage((i+1)+'ページ');pg.v2=extraPage(pg);return pg});
  ch.pages.forEach((pg,i)=>{const b=ep.artColorPages?.[i+1];if(typeof b==='boolean')pg.v2.finish=b?'color':'mono'});
  ch.v2.episodeNumber=Number.isSafeInteger(ep.number)&&ep.number>=0?ep.number:null;ch.v2.synopsis=textLimit(ep.synopsis);ch.v2.climax=ep.climax===true;ch.v2.outlineImage=await picture(ep.flowImage);
  if(ep.chapterId){
   const group=arcs.get(ep.chapterId);if(group?.p===p)ch.v2.arcId=group.arc.id;else warnings++
  }
  p.chapters.push(ch);put(episodes,ep.id,{ep,ch})
 }
 for(const p of works.values())if(!p.chapters.length)p.chapters.push(makeChapter());
 check(!s.pageRefs||Array.isArray(s.pageRefs)&&s.pageRefs.length<=20000);
 for(const r of s.pageRefs||[]){
  const ref=episodes.get(r.episodeId),pg=ref?.ch.pages[r.page-1];check(pg&&ref.ep.workId===r.workId&&Number.isInteger(r.page)&&pg.v2.drawRefs.length<10);
  const image=await picture(r.image);check(image);pg.v2.drawRefs.push(createRecord('参考画像',textLimit(r.memo),{image}))
 }
 check(!s.requests||Array.isArray(s.requests)&&s.requests.length<=20000);
 for(const r of s.requests||[]){
  const p=works.get(r.workId),ref=episodes.get(r.episodeId),ch=ref?.ch,pg=r.page?ch?.pages[Number(r.page)-1]:null;
  if(!p||r.episodeId&&ref?.ep.workId!==r.workId||r.page&&!pg||!['story','textname','imagename','namedraft','free','check'].includes(r.purpose)){warnings++;continue}
  if(p.v2.requests.length>=300||[r.instruction,r.sentText,r.editedText].some(x=>x!=null&&(typeof x!=='string'||x.length>30000))){warnings++;continue}
  const text=r.editedText||r.sentText||r.instruction||'';
  const title=[briefTypes[r.purpose],ch?.title,pg&&r.page+'ページ'].filter(Boolean).join(' ・ ');
  p.v2.requests.push(createRecord(title,text,{type:r.purpose,memo:textLimit(r.instruction),chapterId:ch?.id||'',pageId:pg?.id||'',source:textLimit(r.ai,100),created:textLimit(r.createdAt,100)||when(),status:r.sentText?'受け渡し記録あり':r.editedText?'下書き':'指示のみ',...(r.sentText?{sentText:r.sentText,sentAt:textLimit(r.sentAt,100)}:{})}))
 }
 const own=new Map(),cast=new Map(),used=new Set();
 for(const key of ['ownChars','charRefs'])check(!s[key]||Array.isArray(s[key])&&s[key].length<=20000);
 for(const row of s.ownChars||[])put(own,row.id,row);
 for(const row of [...(s.charRefs||[])].sort((a,b)=>Number(!!a.episodeId)-Number(!!b.episodeId))){
  const p=works.get(row.workId),src=own.get(row.characterId),ep=episodes.get(row.episodeId);
  if(!p||!src||row.episodeId&&ep?.ep.workId!==row.workId){warnings++;continue}
  if(!cast.has(p))cast.set(p,new Map());
  const who=cast.get(p);
  let c=who.get(src.id);
  if(!c){
   check(p.characters.length<200);
   c=makeChar(textLimit(src.name,150)||'名前未設定',row.episodeId?'':textLimit(row.role,100));
   c.appearance=textLimit(src.look);c.background=textLimit(src.memo);c.v2=extraCharacter(c);
   if(src.image){c.refs.push(await picture(src.image));c.v2.refInfo.push(createRecord(c.name))}
   p.characters.push(c);who.set(src.id,c);used.add(src.id)
  }
  if(ep){
   const v=ep.ch.v2;
   if(!v.characters.includes(c.id)){
    v.characters.push(c.id);v.roles.push(createRecord(c.name,textLimit(row.role,300),{characterId:c.id}))
   }else warnings++
  }
  if(row.note||row.variantId||row.worldId)warnings++
 }
 warnings+=own.size-used.size;
 const rules=s.rules??[];check(Array.isArray(rules)&&rules.length<=20000);
 for(const a of [...rules].sort((x,y)=>String(x.createdAt).localeCompare(String(y.createdAt)))){
  const targets=a.workId===null?[...works.values()]:[works.get(a.workId)];
  for(const p of targets){
   check(p&&p.v2.rules.length<300);
   const known=Object.hasOwn(rulePurposes,a.purpose);if(!known)warnings++;
   p.v2.rules.push(createRecord(textLimit(a.title,300),textLimit(a.text),{purpose:known?a.purpose:'all',enabled:known&&a.enabled===true,created:textLimit(a.createdAt,100)||when()}))
  }
 }
 for(const key of ['foreshadows','timeline']){
  const rows=s[key]??[],f=key==='foreshadows';
  check(Array.isArray(rows)&&rows.length<=20000);
  for(const a of (f?rows:[...rows].sort((a,b)=>a.order-b.order))){
   const p=works.get(a.workId);check(p);
   const arr=f?p.v2.foreshadow:p.v2.timeline;check(arr.length<300);
   const ref=k=>{
    if(!k)return '';
    const t=episodes.get(k);
    if(!t||t.ep.workId!==a.workId){warnings++;return ''}
    return t.ch.id
   };
   const page=n=>{if(n==null)return null;check(Number.isInteger(n)&&n>0&&n<=300);return n};
   const raw=stringList(a.characterIds),characterIds=raw.map(id=>cast.get(p)?.get(id)?.id).filter(Boolean);
   warnings+=raw.length-characterIds.length;
   const created=textLimit(a.createdAt,100)||when(),ids=f?[]:stringList(a.episodeIds).map(ref).filter(Boolean);
   const data=f?{chapterId:ref(a.plantedEpisodeId),resolveChapterId:ref(a.resolveEpisodeId),plantedPage:page(a.plantedPage),resolvePage:page(a.resolvePage),status:Object.hasOwn(threadStates,a.status)?threadStates[a.status]:textLimit(a.status,50)}:{chapterId:ids[0]||'',chapterIds:ids,date:textLimit(a.when,100)};
   arr.push(createRecord(textLimit(a.title,300),textLimit(a.detail),{created,...data,characterIds,characterId:characterIds[0]||''}))
  }
 }
 function target(row){
  const e=episodes.get(row.episodeId),type=kind.get(row.kind);check(e&&e.ep.workId===row.workId);
  if(!type)return null;
  const pg=e.ch.pages[type==='plot'?0:Number(row.page)-1];check(pg);
  return {type,pg,ch:e.ch,arr:type==='plot'?e.ch.v2.plot:pg.v2.versions}
 }
 async function picture(ref){
  if(!ref)return '';
  const key=ref.$image;check(typeof key==='string'&&Object.hasOwn(files,key)&&['image/jpeg','image/png','image/webp'].includes(ref.type)&&files[key].length<=20*1024*1024,'原稿・表紙・代表画像・人物画像が不足しているか形式が未対応です');
  if(!images.has(key))images.set(key,await resizeImage(new File([files[key]],'art',{type:ref.type})));
  return images.get(key)
 }
 const manuscripts=new Set(s.manuscripts);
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
  if((type==='text'||type==='plot')&&manuscripts.has(row)){
   const rows=(type==='plot'?t.ch:pg).v2.editions??=[];
   check(rows.length<5000);
   const no=Number.isSafeInteger(row.no)&&row.no>0?row.no:rows.length+1;
   check(!rows.some(x=>x.no===no));
   rows.push({no,to:item.id,from:src?.item.id||'',text:row.content,source:textLimit(row.sourceAi||item.source,300),reason:textLimit(row.reason,50)||'adopt',created:textLimit(row.createdAt,100)||when(),restoredFromNo:Number.isSafeInteger(row.restoredFromNo)?row.restoredFromNo:undefined})
  }
  if(row.status==='adopted')type==='plot'?t.ch.v2.adopted=item.id:pg.v2.adopted[type]=item.id
 }
 for(const {ep,ch} of episodes.values()){
  ch.v2.editions?.sort((a,b)=>a.no-b.no);
  for(const [key,v] of Object.entries(record(ep.official))){
   if(!v)continue;
   const ref=versions.get(v);if(!ref){warnings++;continue}
   const [k,n]=key.split('|');check(ref.ch===ch&&ref.type===kind.get(k));
   if(ref.type==='plot')ch.v2.adopted=ref.item.id;
   else{check(ch.pages[Number(n)-1]===ref.pg);ref.pg.v2.adopted[ref.type]=ref.item.id}
  }
  for(const pg of ch.pages){
   pg.v2.editions?.sort((a,b)=>a.no-b.no);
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
 const looseDocs=[];
 check(!s.sources||Array.isArray(s.sources)&&s.sources.length<=20000);
 for(const row of s.sources||[]){
  const p=works.get(row.workId),text=row.raw??row.body,ref=versions.get(row.filedProposalId);
  if(row.workId&&!p||typeof text!=='string'||text.length>30000||typeof row.memo==='string'&&row.memo.length>30000){warnings++;continue}
  const doc=createRecord(textLimit(row.title,300)||text.split('\n')[0].slice(0,300)||'資料',text,{memo:textLimit(row.memo),source:textLimit(row.sourceAi,300),created:textLimit(row.createdAt,100)||when()});
  if(row.status==='archived'){
   const arr=p?p.v2.library:looseDocs;
   if(arr.length>=1000){warnings++;continue}
   doc.status=row.organized?'整理済み':'未整理';arr.push(doc)
  }else if(row.status==='pending'&&p&&p.v2.inbox.length<1000){
   const ch=episodes.get(row.episodeId)?.ch,type=kind.get(row.kind),pg=ch?.pages[Number(row.page)-1];
   const header=routingHeader(text).data,base=row.declared?.baseVersionId||header.baseVersionId,link=versions.get(base);
   const usable=p.chapters.includes(ch)&&['plot','text','image'].includes(type)&&(type==='plot'||pg&&/^[1-9]\d*$/.test(String(row.page)))&&!row.problems?.length&&(!base||link&&link.ch===ch&&link.type===type&&(type==='plot'||link.pg===pg));
   if(!usable)warnings++;
   Object.assign(doc,{status:'pending',type:usable?type:'',chapterId:usable?ch.id:'',pageId:usable&&type!=='plot'?pg.id:'',from:usable&&base?link.item.id:'',routeWork:p.id});
   p.v2.inbox.push(doc)
  }else if(row.status==='filed'&&p&&ref&&p.chapters.includes(ref.ch)&&p.v2.inbox.length<1000){
   Object.assign(doc,{status:'registered',to:ref.item.id,chapterId:ref.ch.id,pageId:ref.type==='plot'?'':ref.pg.id,type:ref.type});
   p.v2.inbox.push(doc);ref.item.from=doc.id
  }else warnings++
 }
 return {looseDocs,projects:[...works.values()],warnings,total,count:s.candidates.length,images:images.size}
}
async function importMaster(){
 const [file]=await filePick('.zip');if(!file)return;
 try{
  const plan=await readMaster(await zipRead(file));
  const r=await dialog('作品バックアップの取り込み','<p>新規作品として追加します。既存の作品は変更しません。大きな画像は圧縮します。</p><p>'+plan.total+' ページ ／ 候補 '+plan.count+' 件 ／ 画像 '+plan.images+' 枚</p><p>作品宛の未振り分け原文、作品の資料と候補に紐づく登録済みの原文、制作依頼（全文のない依頼は指示のみ）、作品、章、話、あらすじ、山場、候補、正式版、採用履歴、伏線、時系列、制作ルール、作品に紐づく自作人物と役どころが対象です。共通ルールは取り込む各作品内だけに追加します。人物設定の写しは設定から別途取り込めます。外部人物の参照など対象外の記録・参照 '+plan.warnings+' 件と未対応の設定は引き継ぎません。</p>'+(plan.looseDocs.length?'<label class="row"><input type="checkbox" id="takeLoose">作品未定の資料を追加 '+plan.looseDocs.length+'件</label>':'')+plan.projects.map((x,i)=>'<label class="field">'+esc(x.name)+'<select name="master'+i+'"><option value="add">追加</option><option value="skip">除外</option></select></label>').join(''));
  if(!r)return;
  const added=plan.projects.filter((_,i)=>r['master'+i]==='add'),loose=X('takeLoose')?.checked?plan.looseDocs:[],beforeDocs=state.v2.looseDocs;
  if(!added.length&&!loose.length)return;
  if(beforeDocs.length+loose.length>1000)throw Error('作品未定の資料が上限を超えます');
  if(storageBlocked||state.projects.length+added.length>100)throw Error('保存状態と作品数を確認してください');
  const previous=state.projects,busy=X('dialog'),buttons=[...busy.querySelectorAll('button')],prevent=e=>e.preventDefault();
  X('dialogContent').textContent='作品を保存しています…';buttons.forEach(b=>b.disabled=true);busy.addEventListener('cancel',prevent);busy.showModal();
  try{
   state.v2.looseDocs=beforeDocs.concat(loose);state.projects=previous.concat(added);hydrate();
   if(!await flush())throw Error('保存できないため追加を取り消しました')
  }catch(e){state.v2.looseDocs=beforeDocs;state.projects=previous;throw e}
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

const draftParts='face-front face-front3q face-side face-back3q face-back eyes mouth icon-face hand-open hand-fist hand-point hand-grab foot-side foot-front'.split(' ');
const draftViews={front:'正面',front3q:'斜め前',side:'横',back3q:'斜め後ろ',back:'後ろ'};
const draftPoses={stand:'立つ',walk:'歩く',run:'走る','sit-chair':'座る',wave:'手を振る',point:'指さす',squat:'しゃがむ'};
const draftBgs={blank:'white',gradient:'fade',beta:'black',speed:'focus',tone:'dots',silhouette:'shadow'};
function poseAngles(v){
 const add=(pt,len,deg)=>[pt[0]+len*Math.sin(deg*Math.PI/180),pt[1]+len*Math.cos(deg*Math.PI/180)];
 const a=k=>clamp(v[k]??0,-360,360),j=clone(defaultJoints);
 j.neck=add(j.hip,.51*clamp(v.torsoLen??1,.5,1.5),180-a('torso'));
 j.head=add(j.neck,.25,180-a('neck')-a('torso'));
 for(const [side,t] of [['L',-1],['R',1]]){
  const k=side.toLowerCase(),arm=t*a('shoulder'+side),leg=t*a('hip'+side);
  j[k+'s']=add(j.neck,.22,85*t-a('torso'));
  j[k+'e']=add(j[k+'s'],.32,arm);j[k+'h']=add(j[k+'e'],.30,arm+t*a('elbow'+side));
  j[k+'k']=add(j.hip,.46*clamp(v.thighLen??1,.6,1.4),leg);j[k+'k'][0]+=.1*t;
  j[k+'f']=add(j[k+'k'],.44,leg+t*a('knee'+side))
 }
 return j
}
function readEditable(raw){
 const check=x=>{if(!x)throw Error('編集用の作品・ページ・コマ・人物の情報を確認してください')};
 const z=raw?.project;
 check(z?.schemaVersion===2&&Array.isArray(z.characters)&&z.characters.length<=200&&Array.isArray(z.pageOrder)&&z.pageOrder.length&&z.pageOrder.length<=300);
 const p=makeProject(textLimit(z.name,150)||'コマ割り'),ch=p.chapters[0],cast=new Map(),members=new Set(),panelKeys=new Set();
 ch.pages=[];let warnings=0;
 const get=(obj,key)=>{check(typeof key==='string'&&obj&&Object.hasOwn(obj,key)&&obj[key]?.id===key);return obj[key]};
 for(const r of z.characters){
  check(typeof r.id==='string'&&r.id&&!cast.has(r.id));
  const c=makeChar(textLimit(r.name,150)||'人物 '+(cast.size+1),'',colors[cast.size%colors.length]);
  c.appearance=textLimit(r.look,20000);c.v2=extraCharacter(c);cast.set(r.id,c);p.characters.push(c)
 }
 const ref=k=>cast.get(k)?.id||'';
 const pages=new Set();
 for(const key of z.pageOrder){
  const src=get(z.pages,key),pg=makePage(String(Number(src.no)||ch.pages.length+1)+'ページ');
  check(!pages.has(key)&&Number.isFinite(src.width)&&src.width>0&&Number.isFinite(src.height)&&src.height>0&&Array.isArray(src.panelIds)&&src.panelIds.length&&src.panelIds.length<=40);pages.add(key);
  const layerIds=new Map(),b=pg.board;b.panels=[];b.customRects=[];pg.v2=extraPage(pg);pg.v2.nativeCanvas=true;b.templateCanvas=true;b.paper=paperSpec(src);pg.v2.notes='原稿サイズ '+src.width+' × '+src.height;
  const keys=new Map(),boxes=new Map(),byHome=new Map(),assigned=new Set();
  for(const pid of src.panelIds){
   const p=get(z.panels,pid);
   check(Array.isArray(p.memberIds)&&p.memberIds.length<=280&&Array.isArray(p.points)&&p.points.length>=3&&p.points.length<=64&&p.points.every(t=>t&&Number.isFinite(t.x)&&Number.isFinite(t.y)));
   const xs=p.points.map(t=>t.x),ys=p.points.map(t=>t.y);
   boxes.set(pid,[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]);
   keys.set(pid,id());byHome.set(pid,[])
  }
  const place=(mid,pid)=>{
   check(typeof mid==='string'&&!assigned.has(mid));assigned.add(mid);
   const g=['figures','parts','bubbles'].find(k=>Object.hasOwn(z[k]||{},mid));
   if(!g){warnings++;return}
   const o=get(z[g],mid);
   check(o.panelId===pid&&o.pageId===key&&Number.isFinite(o.x)&&Number.isFinite(o.y));
   let home=pid;
   if(o.panelFixed||pid===null){
    const cx=o.x+(o.w||0)/2,cy=o.y+(o.h||0)/2;
    let best=Infinity;
    for(const [k,[l,t,r,bottom]] of boxes){
     const gap=Math.hypot(Math.max(l-cx,0,cx-r),Math.max(t-cy,0,cy-bottom));
     if(gap<best||gap===best&&pid===k){home=k;best=gap}
    }
   }
   check(byHome.has(home));byHome.get(home).push(mid)
  };
  for(const pid of src.panelIds)for(const mid of z.panels[pid].memberIds)place(mid,pid);
  if(Array.isArray(src.layerOrder))for(const mid of src.layerOrder)if(!assigned.has(mid))place(mid,null);
  for(const pid of src.panelIds){
   const srcPanel=get(z.panels,pid),points=srcPanel.points,pn=makePanel();
   check(!panelKeys.has(pid)&&srcPanel.pageId===key&&Array.isArray(points)&&points.length>=3&&points.length<=64&&points.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)));
   panelKeys.add(pid);
   const xs=points.map(t=>t.x),ys=points.map(t=>t.y),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
   check(w>0&&h>0);
   const quad=points.map(q=>[clamp((q.x-x)/w,0,1),clamp((q.y-y)/h,0,1)]);
   check(validPolygon(quad));
   b.customRects.push(safeRect([x/src.width,y/src.height,w/src.width,h/src.height]));
   pn.scene=textLimit(srcPanel.textName,20000);
   const v=pn.v2=extraPanel(pn,{frameKey:keys.get(pid),backdrop:draftBgs[srcPanel.bg],overflow:srcPanel.allowOverflow,locked:srcPanel.locked,corners:quad,border:srcPanel.frame==='none'?0:3});
   v.camera=textLimit(srcPanel.camera,60);
   check(Array.isArray(srcPanel.memberIds)&&srcPanel.memberIds.length<=280);
   for(const mid of byHome.get(pid)){
    check(!members.has(mid));members.add(mid);
    const group=['figures','parts','bubbles'].find(k=>Object.hasOwn(z[k]||{},mid));if(!group){warnings++;continue}
    const o=get(z[group],mid),owner=o.panelId===null?'none':o.panelFixed?keys.get(o.panelId):'';
    const pos={x:clamp((o.x-x)/w,.01,.99),y:clamp((o.y-y)/h,.01,.99)};
    if(group==='figures'){
     const c=cast.get(o.characterId),f=makeFigure(c?.id||'',c?.color||colors[0]);
     f.pose=draftPoses[o.pose?.preset]||'立つ';f.joints=o.pose?.joints?poseAngles(o.pose.joints):clone(poseLibrary[f.pose]);
     Object.assign(f,{x:clamp((o.x-x)/w,-12,13),y:clamp((o.y-y)/h,-12,13),flipped:!!o.flipX,rotation:clamp(o.rotation??0,-180,180),scale:clamp((o.scale??1)*380/Math.min(w,h),.01,60)});
     f.v2=extraFigure(f,{owner,heads:o.body==="sd3"?3:o.body==="sd2"?2:0,locked:!!o.locked,facing:draftViews[o.view],outfit:o.outfit,lookAt:o.lookAt==='reader'?'reader':ref(o.lookAt),framing:o.framing,crop:o.crop});
     layerIds.set(mid,f.id);pn.figures.push(f)
    }else if(group==='parts'){
     const kind=PARTS[draftParts.indexOf(o.kind)];if(!kind){warnings++;continue}
     layerIds.set(mid,id());v.parts.push({...pos,id:layerIds.get(mid),owner,locked:!!o.locked,kind,characterId:ref(o.characterId),scale:clamp(o.scale??1,.1,3),rotation:clamp(o.rotation??0,-180,180),flip:!!o.flipX})
    }else{
     check(Number.isFinite(o.w)&&Number.isFinite(o.h));
     layerIds.set(mid,id());const at={id:layerIds.get(mid),owner,locked:!!o.locked,x:clamp(pos.x+.5*o.w/w,.02,.98),y:clamp(pos.y+.5*o.h/h,.02,.98),text:textLimit(o.dialogue||o.text,o.shape==='sfx'?200:1000)};
     if(o.shape==='sfx')v.effects.push({...at,size:28,rotation:0,style:Object.hasOwn(effectStyles,o.sfxStyle)?o.sfxStyle:'bold',vertical:false});
     else v.bubbles.push({...at,speaker:ref(o.speakerId),shape:Object.hasOwn(sourceShapes,o.shape)?sourceShapes[o.shape]:'round',voice:Object.hasOwn(voiceOptions,o.voice)?o.voice:'normal',offscreen:!!o.offscreen,overflow:!!o.overflow,w:clamp(o.w/w,.01,24),h:clamp(o.h/h,.01,24),size:16,vertical:o.h>o.w,flip:!!o.flipX,tail:o.tailType!=='none',tailStyle:o.tailType==='bubbles'?'bubbles':'normal',
      tx:Number.isFinite(o.tail?.x)&&o.w>0?(o.tail.x-x-at.x*w)/o.w:undefined,
      ty:Number.isFinite(o.tail?.y)&&o.h>0?(o.tail.y-y-at.y*h)/o.h:undefined})
    }
   }
   check(pn.figures.length<=20&&v.parts.length<=100&&v.effects.length<=80&&v.bubbles.length<=80);
   b.panels.push(pn)
  }
  if(Array.isArray(src.layerOrder))b.layerOrder=[...new Set(src.layerOrder.map(k=>layerIds.get(k)).filter(Boolean))];
  ch.pages.push(pg)
 }
 return {p,warnings}
}
function jointAngles(j){
 const angle=(a,b)=>Math.atan2(j[b][0]-j[a][0],j[b][1]-j[a][1])*180/Math.PI;
 const wrap=x=>Math.round(((x+540)%360-180)*100)/100;
 const torso=wrap(180-angle('hip','neck')),v={torso,neck:wrap(180-angle('neck','head')-torso),headTurn:0,torsoLen:Math.hypot(j.hip[0]-j.neck[0],j.hip[1]-j.neck[1])/.51,thighLen:1};
 for(const [k,t] of [['l',-1],['r',1]]){
  const side=k.toUpperCase(),arm=angle(k+'s',k+'e'),leg=angle('hip',k+'k');
  v['shoulder'+side]=wrap(t*arm);v['elbow'+side]=wrap(t*(angle(k+'e',k+'h')-arm));
  v['hip'+side]=wrap(t*leg);v['knee'+side]=wrap(t*(angle(k+'k',k+'f')-leg))
 }
 return v
}
function editableFile(p=project(),ch=chapter()){
 const time=Date.now(),uid=kind=>kind+'_'+id().replaceAll('-','').slice(0,16);
 const z={schemaVersion:2,id:uid('prj'),name:p.name.endsWith(' '+ch.title)?p.name:p.name+' '+ch.title,createdAt:time,updatedAt:time,characters:[],pages:{},pageOrder:[],panels:{},figures:{},parts:{},bubbles:{}};
 const refs=new Map(),reverse=(m,v)=>Object.keys(m).find(k=>m[k]===v);
 for(const [i,c] of p.characters.entries()){
  const key=uid('chr');refs.set(c.id,key);z.characters.push({id:key,label:(i>=26?String.fromCharCode(64+Math.floor(i/26)):'')+String.fromCharCode(65+i%26),name:c.name,look:c.appearance||''})
 }
 for(const [n,pg] of ch.pages.entries()){
  const fixed=[],layerKeys=new Map(),pageId=uid('pg'),q={id:pageId,...paperSpec(pg.board.paper),no:n+1,panelIds:[],layerOrder:[]};z.pages[pageId]=q;z.pageOrder.push(pageId);
  for(const [i,pn] of pg.board.panels.entries()){
   const r=rectFor(i,pg.board),margin=(pg.v2.nativeCanvas||pg.board.templateCanvas)?M:0;
   const vertices=panelCorners(pn,r);r.x-=margin;r.y-=margin;
   const sx=q.width/(PW-2*margin),sy=q.height/(PH-2*margin),point=(x,y)=>({x:+((r.x+x*r.w)*sx).toFixed(9),y:+((r.y+y*r.h)*sy).toFixed(9)});
   const panelId=uid('pnl'),v=pn.v2,o={id:panelId,pageId,points:vertices.map(([x,y])=>({x:+((x-margin)*sx).toFixed(6),y:+((y-margin)*sy).toFixed(6)})),memberIds:[],allowOverflow:v.overflow,locked:v.locked,textName:pn.scene||'',camera:v.camera||undefined,bg:reverse(draftBgs,v.backdrop),frame:v.border===0?'none':undefined};
   z.panels[panelId]=o;q.panelIds.push(panelId);
   function add(group,kind,source,item){const id=uid(kind);layerKeys.set(id,source);z[group][id]={id,pageId,panelId,locked:false,...item};if((source.v2||source).owner)fixed.push([z[group][id],assignedIndex(pg.board,source,i)]);else o.memberIds.push(id);q.layerOrder.push(id)}
   for(const f of pn.figures){
    add('figures','fig',f,{body:f.v2.heads?'sd'+f.v2.heads:undefined,locked:!!f.v2.locked,...point(f.x,f.y),characterId:refs.get(f.characterId)||null,scale:f.scale*(f.v2.exportFactor||1)*Math.min(r.w*sx,r.h*sy)/380,rotation:f.rotation,flipX:f.flipped,view:reverse(draftViews,f.v2.facing)||'front',framing:f.v2.framing||'full',crop:f.v2.crop||undefined,pose:{preset:reverse(draftPoses,f.pose)||'stand',joints:jointAngles(f.joints)},lookAt:f.v2.lookAt==='reader'?'reader':refs.get(f.v2.lookAt),outfit:f.v2.outfit||undefined})
   }
   for(const a of v.parts){
    const kind=draftParts[PARTS.indexOf(a.kind)];if(!kind)throw Error('対応外のパーツがあります。ページ設定JSONで保存してください。');
    add('parts','prt',a,{locked:!!a.locked,...point(a.x,a.y),characterId:refs.get(a.characterId)||null,kind,scale:a.scale*(a.exportFactor||1),rotation:a.rotation,flipX:a.flip})
   }
   function bubble(b,sound){
    const w=b.w||.24,h=b.h||.16;
    add('bubbles',sound?'sfx':'bub',b,{locked:!!b.locked,...point(b.x-w/2,b.y-h/2),w:w*r.w*sx,h:h*r.h*sy,tail:point(b.x+tailXY(b)[0]*w,b.y+tailXY(b)[1]*h),tailType:b.tail?(b.tailStyle||(b.shape==='thought'?'bubbles':'normal')):'none',shape:sound?'sfx':reverse(sourceShapes,b.shape)||'ellipse',voice:b.voice&&b.voice!=='normal'?b.voice:undefined,overflow:b.overflow||undefined,offscreen:b.offscreen||undefined,flipX:!!b.flip,speakerId:refs.get(b.speaker)||null,text:'',dialogue:b.text||'',sfxStyle:sound?(b.style||'bold'):undefined})
   }
   for(const a of v.bubbles)bubble(a,false);
   if(pn.bubble)bubble({x:pn.bubbleX,y:pn.bubbleY,text:pn.bubble,tail:true});
   for(const a of v.effects)bubble(a,true)
  }
  for(const [item,index] of fixed){
   item.panelFixed=true;item.panelId=q.panelIds[index]??null;
   if(item.panelId)z.panels[item.panelId].memberIds.push(item.id)
  }
  const ranks=new Map(objectLayers(pg.board).map(({x},k)=>[x,k]));
  q.layerOrder.sort((a,b)=>(ranks.get(layerKeys.get(a))??Infinity)-(ranks.get(layerKeys.get(b))??Infinity));
 }
 return {app:'manga-name-tool',appVersion:'1.37.0',exportedAt:when(),from:'ichigoro-manga-studio',project:z}
}
async function openEditable(rawText){
 const file=typeof rawText==='string'?new File([rawText],'draft.txt'):(await filePick('.json,.md,.txt,application/json,text/plain,text/markdown'))[0];if(!file)return;
 try{
  if(storageBlocked||file.size>30000000||state.projects.length>=100)throw Error('容量と作品数を確認してください');
  const {p,warnings}=readEditable(parseDraftInput(await file.text()));
  const pages=p.chapters[0].pages,panels=pages.flatMap(pg=>pg.board.panels);
  const name=p.name;let i=1;while(state.projects.some(x=>x.name===p.name))p.name=name.slice(0,130)+'（取込 '+i+++'）';
  if(!await dialog('コマ割りの下書き','<p>新しい作品「'+esc(p.name)+'」を開きます。</p><p id="draftCounts">'+pages.length+' ページ ／ '+panels.length+' コマ ／ 登場人物 '+p.characters.length+' 人 ／ 人形 '+panels.reduce((n,pn)=>n+pn.figures.length,0)+' 体</p><p>原稿は漫画工房の用紙比率になります。関節・吹き出し・重なり順は近似で、元の参照画像は移しません。未対応の形や部品は '+warnings+' 件です。</p>'))return;
  const old=state.projects,active=state.active,busy=X('dialog'),prevent=e=>e.preventDefault(),buttons=[...busy.querySelectorAll('button')];
  X('dialogContent').textContent='コマ割りを保存しています…';buttons.forEach(b=>b.disabled=true);busy.addEventListener('cancel',prevent);busy.showModal();
  try{state.projects=old.concat(p);state.active=p.id;hydrate();if(!await flush())throw Error('保存に失敗しました')}
  catch(e){state.projects=old;state.active=active;throw e}
  finally{busy.removeEventListener('cancel',prevent);buttons.forEach(b=>b.disabled=false);busy.close('cancel')}
  cid=chapterId=pageId=figureId=selectedOverlay='';panelIndex=0;undoBoard=[];redoStack=[];boardMode='normal';boardPanelTab='objects';location.hash='board';render()
 }catch(e){toast('取り込みを中止しました。'+e.message,6000)}
}
async function saveEditable(){
 if(!await confirmDelete('この話をページごとの用紙比率で編集用JSONに変換します。人物名・外見・セリフを含みます。関節や位置は近似で、画像・参照素材は含みません。原本は設定のZIPで保存してください。'))return;
 try{download(fileName(chapter().title)+'_コマ割り.json',JSON.stringify(editableFile()))}catch(e){toast(e.message,5000)}
}

// Local skeleton presets. Angles are relative to each limb's previous segment.
const actingPresets=[
 ['hands-hips','腰に手',52,-99,52,-99],
 ['arms-crossed','腕組み',10,-121,6,-116],
 ['raise-hand','挙手',9,3,162,14],
 ['look-back','振り返る',30,-50,16,10,-18,32],
 ['bow','お辞儀',24,-29,16,-13,49,10],
 ['pocket','ポケットに手',23,-58,28,-64],
 ['scratch-head','頭をかく',7,2,99,135,6,12],
 ['hand-mouth','口元に手',8,4,-16,-140],
 ['hands-together','手を合わせる',12,-133,12,-133],
 ['hands-behind','後ろで手を組む',-8,-32,-8,-32],
 ['lean-wall','壁にもたれる',80,58,23,-65,-14,5,15,-8,-9,20],
 ['stretch','伸び',150,18,150,18,-5,-8,12,0,12,0],
 ['jump','ジャンプ',125,25,145,11,5,0,46,-98,38,35],
 ['fall','転ぶ',108,-35,73,-22,62,-10,30,-60,-45,32],
 ['reach','手を伸ばす',20,5,113,-8,19,-10,20,0,12,0],
 ['sit-chair','椅子に座る',-20,-46,20,46,0,0,-87,89,87,-89],
 ['sit-cross','あぐら',17,-55,17,-55,0,0,78,-160,78,-160],
 ['sit-hug','体育座り',-36,-92,36,92,12,6,-132,106,132,-106],
 ['seiza','正座',-10,-28,10,28,0,0,-56,172,56,-172],
 ['chin-rest','頬杖',-24,-56,28,162,16,12,-80,80,80,-80],
 ['desk-work','机で作業',-30,-52,28,58,22,20,-87,90,88,-86],
 ['sit-legs-crossed','脚を組む',-20,-55,24,-48,-9,0,-92,65,107,-116],
 ['desk-slump','机に伏せる',-38,-80,40,74,69,26,-86,91,88,-88],
 ['side-sit','横座り',40,-16,16,-46,-14,13,94,-122,-48,115],
 ['lie-back','仰向け',-86,4,75,13,90,0,-91,0,86,1],
 ['lie-front','うつ伏せ',85,11,-83,-9,93,-16,-90,-4,92,3],
 ['lie-side','横向きに寝る',102,89,-46,-37,84,12,-67,-46,35,73],
 ['lie-phone','寝ながらスマホ',-5,-138,12,130,68,30,-92,-64,90,71],
 ['guts','ガッツポーズ',50,114,50,114,-6,-9],
 ['head-hold','頭を抱える',96,125,96,125,5,20],
 ['surprise','驚く',72,62,72,62,-10,-10,20,-12,20,-12],
 ['depressed','落ち込む',2,-6,2,-6,20,30],
 ['think','考え込む',16,-125,-12,-144,-5,16],
 ['phone','スマホを見る',10,-123,23,-142,8,24],
 ['phone-call','電話する',6,6,55,133,-5,5],
 ['drink','飲む',14,5,34,133,0,-24],
 ['eat','食べる',6,-98,2,-164,6,12],
 ['clap','拍手',-16,-93,-10,-105],
 ['cover-face','顔を覆う',12,-175,12,-175,3,17],
 ['open-arms','両手を広げる',92,-3,92,-3],
 ['point-self','自分を指さす',8,5,35,-174],
 ['show-phone','スマホを見せる',30,-64,86,70],
 ['peek','のぞく',-14,-58,46,64,32,-12],
 ['peace','ピース',8,12,77,94,0,13],
 ['ta-da','両手で示す',112,10,111,12,0,-15],
 ['scratch-cheek','頬をかく',9,4,38,154,0,14],
 ['wipe-tears','涙をぬぐう',6,-7,-38,-111,8,20],
 ['offer-hand','手を差し出す',11,4,60,21,7,-5]
];
for(const [key,title,shoulderL,elbowL,shoulderR,elbowR,torso=0,neck=0,hipL=7,kneeL=0,hipR=7,kneeR=0] of actingPresets){
 draftPoses[key]=title;
 poseLibrary[title]=poseAngles({shoulderL,elbowL,shoulderR,elbowR,torso,neck,hipL,kneeL,hipR,kneeR})
}
function parseDraftInput(text){
 const src=text.trim().replace(/^---\r?\n[\s\S]*?\r?\n---\s*/,'').replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i,'$1');
 const value=JSON.parse(src);
 if(value?.format!=='mmb-name-draft')return value;
 function requireValue(ok){if(!ok)throw Error('コマ割りのページ、人物、段、コマの指定を確認してください')}
 const arr=(a,n)=>{if(a==null)return [];requireValue(Array.isArray(a)&&a.length<=n&&a.every(x=>x&&typeof x==='object'));return a};
 const chars=arr(value.characters,200),pages=arr(value.pages,300),ids=new Map();
 requireValue(value.version===1&&pages.length);
 const z={schemaVersion:2,name:textLimit(value.title,150)||'コマ割りの下書き',characters:[],pageOrder:[],pages:{},panels:{},figures:{},bubbles:{},parts:{}};
 for(const c of chars){
  requireValue(typeof c.id==='string'&&c.id.length>0&&!ids.has(c.id));
  const key=id();ids.set(c.id,key);z.characters.push({id:key,name:textLimit(c.name,150)||c.id,look:textLimit(c.look)})
 }
 const nums=new Set(),weight=v=>{v=v??1;requireValue(Number.isFinite(v)&&v>0&&v<=100);return v};
 for(const pg of [...pages].sort((a,b)=>a.page-b.page)){
  requireValue(Number.isInteger(pg.page)&&pg.page>0&&pg.page<=300&&!nums.has(pg.page));nums.add(pg.page);
  const rows=arr(pg.rows,40);requireValue(rows.length);
  const pageId=id(),q={id:pageId,no:pg.page,...paperSpec({aspectId:pg.aspect||value.aspect}),panelIds:[]};z.pages[pageId]=q;z.pageOrder.push(pageId);
  const rh=rows.reduce((s,r)=>s+weight(r.height),0),gap=20;let y=70;
  for(const row of rows){
   const list=arr(row.panels,40);requireValue(list.length&&q.panelIds.length+list.length<=40);
   const h=(q.height-140-gap*(rows.length-1))*weight(row.height)/rh,rw=list.reduce((s,r)=>s+weight(r.width),0);
   let right=940;
   for(const a of list){
    const w=(880-gap*(list.length-1))*weight(a.width)/rw,x=right-w,panelId=id();
    requireValue(w>=40&&h>=72);
    const panel={id:panelId,pageId,textName:a.note,camera:a.camera,frame:a.frame,bg:a.bg,allowOverflow:!!a.overflow,memberIds:[],points:[{x,y},{x:right,y},{x:right,y:y+h},{x,y:y+h}]};
    z.panels[panelId]=panel;q.panelIds.push(panelId);
    function add(group,entry){const key=id();panel.memberIds.push(key);z[group][key]={id:key,pageId,panelId,...entry}}
    const pos=f=>({x:x+w*clamp(f.x??.5,0,1),y:y+h*clamp(f.y??.5,0,1)});
    const figures=arr(a.figures,20);
    for(const f of figures){
     const characterId=ids.get(f.who),target=f.lookAt?figures.find(r=>r.who===f.lookAt):null;
     if(f.shot==='eyes'||f.shot==='part'){add('parts',{...pos(f),characterId,kind:f.shot==='eyes'?'eyes':'hand-open',scale:1.1});continue}
     const size=clamp(f.size??1,.3,2)*({long:.65,knee:1.2,upper:1.4,bust:1.6,face:2,extreme:2.45}[f.shot]||1);
     const flipX=target?pos(target).x<pos(f).x:f.facing==='left';
     add('figures',{...pos(f),characterId,body:f.body,flipX,view:f.view,framing:f.shot,pose:{preset:f.pose||'stand'},scale:size*Math.min(w,h)/380,outfit:f.outfit,lookAt:f.lookAt==='reader'?'reader':ids.get(f.lookAt)})
    }
    for(const part of arr(a.parts,100))add('parts',{...pos(part),characterId:ids.get(part.who),kind:part.kind,scale:part.size??1});
    function balloon(b,fx){
     const point=pos(b),size=b.voice==='loud'||b.size==='l'?.38:b.voice==='small'||b.size==='s'?.2:.28;
     const bw=w*size,bh=h*(b.tall?.48:fx?.16:.26);
     add('bubbles',{x:point.x-bw/2,y:point.y-bh/2,w:bw,h:bh,shape:fx?'sfx':b.shape,dialogue:fx?b.word:b.line,speakerId:ids.get(b.who),tailType:b.who==='narration'||b.shape==='rect'||fx?'none':b.shape==='cloud'?'bubbles':'normal',sfxStyle:b.style,voice:b.voice,overflow:b.overflow,offscreen:b.offscreen})
    }
    for(const b of arr(a.bubbles,80))balloon(b,false);
    for(const b of arr(a.sfx,80))balloon(b,true);
    right=x-gap
   }
   y+=h+gap
  }
 }
 return {project:z}
}


function characterPacket(chars){
 if(!chars.length)throw Error('渡す人物を選んでください');
 const p=project(),now=Date.now(),keys=new Map([...archiveKeys].map(([a,b])=>[b,a]));
 const stores={characters:[],character_variants:[],worlds:[],works:[{id:p.id,title:p.name,fields:{world:p.setting,synopsis:p.v2.synopsis,theme:p.v2.theme,status:p.v2.phase}}],work_characters:[],character_settings:[],app_settings:[]};
 const worlds=new Set();
 for(const c of chars){
  stores.characters.push({id:c.id,name:c.name,favorite:!!c.v2.favorite,isSample:false,updatedAt:now});
  stores.work_characters.push({id:p.id+'_'+c.id,workId:p.id,characterId:c.id,role:c.role||''});
  function settings(fields,variantId=null,worldId=null){
   for(const [key,f] of Object.entries(fields)){
    const fieldKey=keys.get(key);if(!fieldKey||!f.value)continue;
    let value=f.value;
    if(fieldKey==='imageColors'){
     const palette=!variantId&&!worldId&&c.v2.palette?.length?c.v2.palette:/^#[0-9a-f]{6}$/i.test(value)?[{hex:value,name:''}]:[];
     if(!palette.length)continue;value=JSON.stringify(palette)
    }
    stores.character_settings.push({id:[c.id,variantId||'',worldId||'',fieldKey].join('_'),characterId:c.id,variantId,worldId,fieldKey,value,status:f.status==='draft'?'draft':'confirmed',locked:f.status==='locked'})
   }
  }
  settings(c.v2.fields);
  for(const a of c.v2.variants){stores.character_variants.push({id:a.id,characterId:c.id,name:a.title,memo:a.text,prompt:a.memo||''});settings(a.fields||{},a.id)}
  for(const a of c.v2.worlds){
   if(!worlds.has(a.id)){worlds.add(a.id);stores.worlds.push({id:a.id,name:a.title,memo:a.text})}
   settings(a.fields||{},null,a.id)
  }
 }
 const packet={app:'CHARACTER BASE',kind:'handoff',handoffVersion:1,formatVersion:2,appVersion:'ichigoro',exportedAt:now,stores};
 return packet
}
function characterTransfer(chars){
 const packet=characterPacket(chars);
 return 'いちごろ漫画工房 ・ 人物設定 '+chars.length+'人\n<<<CHARACTER-BASE-HANDOFF v1>>>\n'+JSON.stringify(packet)+'\n<<<END CHARACTER-BASE-HANDOFF>>>\n'
}

async function nativePersonZip(c,whole=false){
 if(!c)throw Error('人物を選択してください');
 const p=project(),t=Date.now(),chars=whole?p.characters:[c],stores=characterPacket(chars).stores,byId=new Map(chars.map((x,i)=>[x.id,{person:x,info:stores.characters[i]}]));
 const files={},manifest=[],tags=new Map(),keys=new Map([...archiveKeys].map(([k,v])=>[v,k]));
 const stamp={createdAt:t,updatedAt:t,isSample:false};
 Object.assign(stores,{assets:[],asset_links:[],tags:[],life_events:[],character_history:[],world_overrides:[],relationships:[],relationship_history:[],prompts:[],contents:[]});
 const tagIds=list=>(list||[]).map(name=>{
  if(!tags.has(name)){const row={name,id:id(),createdAt:t};tags.set(name,row.id);stores.tags.push(row)}
  return tags.get(name)
 });

 for(const row of stores.character_settings){row.id=id();row.updatedAt=t}
 for(const [i,row] of stores.character_variants.entries())Object.assign(row,stamp,{order:i});
 for(const row of [...stores.works,...stores.worlds])Object.assign(row,stamp);
 for(const row of stores.work_characters)row.id=id();
 for(const {person:c,info} of byId.values()){
 Object.assign(info,stamp,{tagIds:tagIds(c.v2.tags)});
 for(const [i,x] of c.v2.life.entries())stores.life_events.push({...stamp,id:x.id,characterId:c.id,title:x.title,when:x.date||'',body:x.text||'',kind:x.status||'その他',relatedIds:(x.tags||[]).filter(k=>byId.has(k)),sortKey:i});
 for(const h of c.v2.history){
  const fieldKey=keys.get(h.title);if(!fieldKey||fieldKey==='imageColors')continue;
  const variantId=h.type==='variants'?h.from:null,worldId=h.type==='worlds'?h.from:null;
  if(variantId&&!stores.character_variants.some(v=>v.id===variantId)||worldId&&!stores.worlds.some(w=>w.id===worldId))continue;
  stores.character_history.push({id:h.id,characterId:c.id,variantId,worldId,fieldKey,before:h.text||'',after:(h.memo||'').replace(/^変更後：/,''),afterStatus:h.status||'draft',reason:h.category||'',relatedNote:h.date||'',changedAt:Date.parse(h.created)||t})
 }
 }
 let total=0;
 const pictures=materialRecords().filter(x=>(whole||x.links.includes(c.id))&&(x.image||x.files?.length));
 if(whole){
  stores.relation_maps=p.v2.graphs.map(g=>({...stamp,id:g.id,name:g.title,workId:p.id,autoCast:false,memberIds:g.members.filter(k=>byId.has(k)),excludedIds:[],worldId:null,positions:{}}));
  for(const r of p.relations)if(byId.has(r.from)&&byId.has(r.to))stores.relationships.push({...stamp,id:r.id||id(),fromId:r.from,toId:r.to,kind:r.label,worldId:null,fields:relationFields(r.detail)});
  const known=new Map();
  for(const a of pictures)if(a.image&&!known.has(a.image))known.set(a.image,a);
  function link(a,type,targetId,order,role){
   let asset=a.materialId?pictures.find(x=>(x.materialId||x.id)===a.materialId&&x.image===a.image):known.get(a.image);
   if(!asset){asset=a;pictures.push(asset);if(a.image)known.set(a.image,asset)}
   (asset.related??=[]).push({targetType:type,targetId,order,...(role?{role}:{})})
  }
  const types=['基本キャラクター再現','イラスト生成','漫画生成','アニメーション生成','動画生成','3Dモデル生成','LINEスタンプ生成','グッズ制作','衣装変更','表情変更','ネガティブプロンプト'];
  for(const a of p.v2.prompts){
   const versions=(a.revisions||[]).map((r,i)=>({no:i+1,body:r.text,note:r.note,savedAt:Date.parse(r.created)||t}));
   stores.prompts.push({...stamp,id:a.id,title:a.title,body:a.text,kind:types[PROMPT_TYPES.indexOf(a.type)]||a.type||types[0],fields:{service:a.source||'',model:a.model||'',memo:a.memo||''},characterIds:promptMembers(a).filter(k=>byId.has(k)),variantIds:[],rating:a.rating||0,version:versions.length+1,versions,createdAt:Date.parse(a.created)||t,updatedAt:Date.parse(a.updated)||t});
   for(const [i,x] of (a.pictures||[]).entries())link({title:x.name||a.title,image:x.image,materialId:x.materialId},'prompt',a.id,i,x.kind?'result':'ref')
  }
  for(const a of p.v2.outputs){
   const row={...stamp,id:a.id,title:a.title,kind:a.type,status:a.status,fields:{date:a.date,memo:a.text,url:a.memo},characterIds:a.tags.filter(k=>byId.has(k)),createdAt:Date.parse(a.created)||t};
   if(a.from===p.id)row.workId=p.id;
   stores.contents.push(row);
   for(const [i,f] of a.files.entries()){
    const image=['image/png','image/jpeg','image/webp'].includes(f.mime)?'data:'+f.mime+';base64,'+f.bytes:'';
    link({title:f.name||a.title,image,files:[f]},'content',a.id,i)
   }
  }
  for(const a of pictures)for(const k of a.promptIds||[]){
   if(!a.image||!stores.prompts.some(x=>x.id===k)||a.related?.some(x=>x.targetType==='prompt'&&x.targetId===k))continue;
   (a.related??=[]).push({targetType:'prompt',targetId:k,order:0,role:'ref'})
  }
 }
 for(const [order,a] of pictures.entries()){
  const assetId=id(),f=a.files?.[0],mimeType=a.image?a.image.split(';')[0].slice(5):f.mime;
  const data=atob(a.image?a.image.split(',')[1]:f.bytes),size=data.length;
  if((total+=size)>76*1024*1024||order>=490)throw Error('画像とファイルの合計が書き出し上限を超えています');
  const ext=a.image?imageExt(a.image):/\.(pdf|psd|clip|txt|zip)$/i.exec(f.name)?.[1];
  if(!ext)throw Error('未対応のファイル形式です');
  const row={assetId,original:'images/'+assetId+'/asset.'+ext};
  files[row.original]=Uint8Array.from(data,x=>x.charCodeAt(0));
  let width=0,height=0;
  if(a.image){
   const img=new Image();img.src=a.image;await img.decode();width=img.naturalWidth;height=img.naturalHeight;
   const canvas=document.createElement('canvas'),scale=Math.min(1,360/Math.max(width,height));
   canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
   const thumb=await new Promise(r=>canvas.toBlob(r,'image/webp',.85));
   if(thumb){row.thumb='thumbs/'+assetId+(thumb.type==='image/webp'?'.webp':'.png');files[row.thumb]=new Uint8Array(await thumb.arrayBuffer())}

  }
  manifest.push(row);
  stores.assets.push({id:assetId,name:a.title,category:a.category||'その他',mimeType,size,width,height,tagIds:tagIds(a.tags),favorite:!!a.favorite,memo:a.memo||'',createdAt:Date.parse(a.created)||t,updatedAt:t});
  for(const k of a.links||[]){
   const entry=byId.get(k);if(!entry)continue;
   if(a.image&&!entry.info.mainAssetId&&a.image===entry.person.refs[0])entry.info.mainAssetId=assetId;
   stores.asset_links.push({id:id(),assetId,targetType:'character',targetId:k,official:!!a.official?.includes(k),order,createdAt:t})
  }
  for(const l of a.related||[]){
   stores.asset_links.push({id:id(),assetId,...l,official:false,createdAt:t});
   if(l.targetType==='content'&&!l.order)stores.contents.find(x=>x.id===l.targetId).coverAssetId=assetId
  }
 }
 const counts=Object.fromEntries(Object.entries(stores).map(([k,v])=>[k,v.length]));
 files['manifest.json']=JSON.stringify({app:'CHARACTER BASE',kind:whole?'full':'character',formatVersion:2,appVersion:'ichigoro',exportedAt:t,title:whole?p.name:c.name,counts,files:manifest});
 files['data.json']=JSON.stringify({formatVersion:2,stores});
 const blob=zipStore(files);
 if(blob.size>80*1024*1024)throw Error('ZIPの容量が80MiBを超えています');
 return blob
}
async function receiveTransfer(){
 const input=await dialog('人物設定の受け取り','<label class="field">CHARACTER BASE のコピーを貼り付け<textarea name="packet" id="castTransfer" rows="9" required maxlength="16000000"></textarea></label>');
 if(!input)return;
 try{
  const lines=input.packet.trim().split(/\r?\n/),start=lines.indexOf('<<<CHARACTER-BASE-HANDOFF v1>>>');
  if(start<0||lines.at(-1)!=='<<<END CHARACTER-BASE-HANDOFF>>>')throw Error('人物設定の開始・終了行を確認してください');
  const data=JSON.parse(lines.slice(start+1,-1).join('\n')),s=data.stores;
  if(data.app!=='CHARACTER BASE'||data.kind!=='handoff'||data.handoffVersion!==1||data.formatVersion!==2||!s||!Array.isArray(s.characters)||!Array.isArray(s.character_settings)||s.character_settings.length>50000)throw Error('対応する人物設定ではありません');
  const manifest={app:data.app,formatVersion:2,files:[]};
  await importCharacterArchive({'manifest.json':utf8.encode(JSON.stringify(manifest)),'data.json':utf8.encode(JSON.stringify(data))})
 }catch(e){toast('受け取りを中止しました。'+e.message)}
}
