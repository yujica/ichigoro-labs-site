'use strict';
const X = (id)=>document.getElementById(id);
function xSelectChar(){return '<select id="xCharSelect" aria-label="対象キャラクター">'+charOptions(cid)+'</select>'}
function enhanceCast(){const target=$('.two-col>div:last-child');if(target){target.insertAdjacentHTML('afterbegin',section('制作プロフィール','<div class="actions">'+vb('70項目の詳細設定','go','data-route="details"','primary')+vb('素材一覧','go','data-route="assets"')+vb('制作資料を作る','go','data-route="dossier"')+'</div>'));}const list=$('.two-col>div:first-child .list');if(list)rosterTools(list)}
const rosterFilter={order:'updated',tag:'',favorite:false,layout:'list',work:''};
function rosterStamp(c){return Math.max(Date.parse(c.v2.updated)||0,Date.parse(c.v2.history[0]?.created)||0)}
function rosterEntry(c,home=false){
 const count=Object.values(c.v2.fields).filter(x=>x.value?.trim()).length;
 return '<button type="button" class="list-item '+(!home&&cid===c.id?'active':'')+'" '+(home?'data-v2="recentCast" '+xid(c.id):'data-action="selectChar" data-id="'+esc(c.id)+'"')+'>'+avatar(c)+'<span class="fill"><strong>'+esc(c.name)+'</strong><small>'+esc(c.role||'役割未設定')+'</small><small>'+(c.v2.favorite?'★ ':'')+count+'項目 '+esc(c.v2.tags.map(t=>'#'+t).join(' '))+'</small></span></button>'
}
function rosterTools(list){
 const p=project(),tags=[...new Set(p.characters.flatMap(c=>c.v2.tags))].sort();
 if(rosterFilter.work!==p.id){Object.assign(rosterFilter,{favorite:false,tag:'',work:p.id});filterText=''}
 if(!tags.includes(rosterFilter.tag))rosterFilter.tag='';
 list.insertAdjacentHTML('beforebegin','<div class="x-pad stack"><input type="search" id="castFilter" placeholder="名前・設定・タグで検索" aria-label="キャラクター検索"><details id="castTools"><summary style="padding:9px 0;cursor:pointer">絞り込み・並べ替え</summary><label class="field">並び順<select id="rosterOrder"><option value="updated">最近の更新順</option><option value="new">登録が新しい順</option><option value="name">名前順</option><option value="star">お気に入り優先</option></select></label><label class="field">タグ<select id="rosterTag"><option value="">すべて</option>'+outputOptions(tags,rosterFilter.tag)+'</select></label><label class="row output-choice"><input type="checkbox" id="rosterFav">お気に入りのみ</label><label class="field">表示<select id="rosterLayout"><option value="list">リスト</option><option value="cards">カード</option></select></label></details><small id="rosterCount"></small></div>');
 X('castFilter').value=filterText;X('rosterOrder').value=rosterFilter.order;X('rosterLayout').value=rosterFilter.layout;X('rosterFav').checked=rosterFilter.favorite;
 X('castTools').open=!!rosterFilter.tag||rosterFilter.favorite;
 const draw=()=>{
  filterText=X('castFilter').value;
  const order=X('rosterOrder').value,tag=X('rosterTag').value,layout=X('rosterLayout').value,favorite=X('rosterFav').checked;
  Object.assign(rosterFilter,{order,tag,layout,favorite});
  const rows=p.characters.filter(c=>(!favorite||c.v2.favorite)&&(!tag||c.v2.tags.includes(tag))&&(!filterText||matches(filterText,c.name,c.role,c.v2.tags,castFull(c))));
  if(order==='new')rows.reverse();
  else rows.sort((a,b)=>order==='name'?a.name.localeCompare(b.name,'ja'):(order==='star'?Number(b.v2.favorite)-Number(a.v2.favorite):0)||rosterStamp(b)-rosterStamp(a));
  X('rosterCount').textContent=rows.length+' / '+p.characters.length+'人';
  list.classList.toggle('cast-cards',layout==='cards');
  list.innerHTML=rows.map(c=>rosterEntry(c)).join('')||'<div class="empty">該当する人物はいません。</div>'
 };
 for(const k of ['castFilter','rosterOrder','rosterTag','rosterLayout','rosterFav'])X(k).oninput=draw;
 draw()
}
function recentCastPanel(){
 const p=project(),chars=[...p.characters].sort((a,b)=>rosterStamp(b)-rosterStamp(a)).slice(0,6);
 const images=materialRecords().filter(x=>x.image).sort((a,b)=>(Date.parse(b.created)||0)-(Date.parse(a.created)||0)).slice(0,6);
 const changes=p.characters.flatMap(c=>c.v2.history.slice(0,6).map(h=>({c,h}))).sort((a,b)=>Date.parse(b.h.created)-Date.parse(a.h.created)).slice(0,6);
 return (chars.length?section('最近編集した人物','<div id="recentRoster" class="list '+(rosterFilter.layout==='cards'?'cast-cards':'')+'">'+chars.map(c=>rosterEntry(c,true)).join('')+'</div>',vb('カード','rosterView','data-kind="cards"')+vb('リスト','rosterView','data-kind="list"')):'')+
 (images.length?section('最近追加した画像','<div class="recent-images">'+images.map(m=>'<button type="button" data-v2="viewAsset" data-owner="'+esc(m.owner)+'" '+xid(m.id)+'><img loading="lazy" alt="'+esc(m.title)+'" src="'+safeImage(m.image)+'"></button>').join('')+'</div>',vb('素材一覧','go','data-route="assets"')):'')+
 (changes.length?section('最近更新した設定','<div class="list">'+changes.map(({c,h})=>'<button type="button" class="list-item" data-v2="recentChange" '+xid(c.id)+'><span class="fill"><strong>'+esc(c.name+' ／ '+h.title)+'</strong><small>'+esc((h.memo||'').replace(/^変更後：/,'').slice(0,120))+'</small><small>'+esc(dateLabel(h.created))+'</small></span></button>').join('')+'</div>'):'')
}
function enhanceStory(){const t=$('.two-col>div:last-child');if(t)t.insertAdjacentHTML('afterbegin',section('現在のページの制作状況','<div class="row">'+Object.entries(VTYPE).map(([k,v])=>'<span class="pill '+(v2pg().adopted[k]?'on':'')+'">'+v+'：'+(v2pg().adopted[k]?'採用済':'未採用')+'</span>').join('')+'</div><div class="actions" style="margin-top:10px">'+vb('正式版・候補・履歴を管理','go','data-route="versions"','primary')+vb('AI案を取り込む','go','data-route="inbox"')+'</div>'))}
function renderExtra(rt){const p=project(),v=p.v2,c=character();switch(rt){
case'home':{const stats=[['登録人物',p.characters.length,'cast'],['ページ',p.chapters.reduce((n,c)=>n+c.pages.length,0),'story'],['素材',materialRecords().length,'assets'],['未整理AI案',v.inbox.filter(x=>x.status==='pending').length,'inbox']];xPage('cast',rt,'制作ダッシュボード','作品全体の進捗・素材・次の作業を把握します。',masterPanel()+'<div class="x-stats">'+stats.map(([name,val,route])=>'<a class="surface x-stat" href="#'+route+'"><span>'+name+'</span><strong>'+val+'</strong></a>').join('')+'</div><div class="split" style="margin-top:16px">'+section('次の作業',xfield('やること','project.next',v.next)+vb('作品設計へ','go','data-route="project"'))+section('制作の流れ','<div class="x-flow">'+[['人物設定','details'],['脚本・案','story'],['画像ネーム','board'],['作画指示','requests'],['完成原稿・採用','versions']].map(([n,r])=>'<a href="#'+r+'">'+n+'</a>').join('')+'</div>')+'</div>'+workShelf()+recentCastPanel()+masterMenu()+practiceMenu()+section('バックアップ','<p class="muted">最終保存：'+dateLabel(state.v2.backupAt)+'</p>'+vb('ZIPを保存','zipBackup','','primary')));return}
case'details':renderDetails();return;
case'outputs':showOutputs();return;
case'assets':renderAssets();return;
case'prompts':renderPrompts();return;
case'dossier':renderDossier();return;
case'graphs':renderGraphs();return;
case'project':renderProject();return;
case'versions':renderVersions();return;
case'inbox':renderInbox();return;
case'library':renderLibrary();return;
case'requests':renderRequests();return;
case'settings':renderSettings();return;
}}
function renderDetails(){const c=character();if(!c){xPage('cast','details','人物の詳細設定','人物を登録すると詳細設定を入力できます。',section('人物',vb('人物を登録','go','data-route="cast"','primary')));return}const v=c.v2;const groups=Object.keys(FNAME);let nav='<div class="x-pillnav">'+groups.map(k=>vb(FNAME[k],'detailTab','data-group="'+k+'"',routeDetail===k?'primary':'secondary')).join('')+'</div>';let content='';
 if(FIELDS[routeDetail]){let fields=[...FIELDS[routeDetail],...state.v2.customFields.filter(f=>f.group===routeDetail).map(x=>x.name)];const entered=fields.filter(k=>v.fields[k]?.value).length;content='<div class="labeled"><p class="muted">'+entered+' / '+fields.length+' 項目入力済み</p><label class="row"><input id="filledToggle" type="checkbox" '+(onlyFilled?'checked':'')+'> 入力済みだけ表示</label></div><div class="actions">'+vb('確定項目をロック','lockGroup')+vb('独自項目を追加','addField')+'</div><div class="x-fields">'+fields.filter(k=>!onlyFilled||v.fields[k]?.value).map(k=>{const f=v.fields[k]||{value:'',status:'draft'};return '<div class="x-field"><div class="labeled"><label>'+esc(k)+'</label><select aria-label="'+esc(k)+'の状態" data-field-status="'+esc(k)+'"><option value="draft" '+(f.status==='draft'?'selected':'')+'>仮</option><option value="confirmed" '+(f.status==='confirmed'?'selected':'')+'>確定</option><option value="locked" '+(f.status==='locked'?'selected':'')+'>固定</option></select></div>'+(k==='イメージカラー'?'<label class="row"><input id="castColorPicker" type="color" value="'+hex(f.value||c.color)+'" '+(f.status==='locked'?'disabled':'')+'> 色を選択（#RRGGBB）</label>':'')+'<textarea data-char-field="'+esc(k)+'" placeholder="未設定" '+(f.status==='locked'?'readonly':'')+'>'+esc(f.value)+'</textarea></div>'}).join('')+'</div>'}
 else if(routeDetail==='life'){
  const rows=v.life.map(ev=>{const names=project().characters.filter(x=>ev.tags?.includes(x.id)).map(x=>x.name);return {...ev,text:ev.text+(names.length?'　関連人物：'+names.join('、'):'')}});
  content=sectionRecords('人生の出来事',rows,'life')
 }
 else if(routeDetail==='history'){content='<div class="stack">'+(v.history.map(x=>cardRecord(x.source?{...x,title:x.source+' ／ '+x.title,text:(x.text||'未設定')+' → '+(x.memo||'未設定')+(x.category?' ／ '+x.category:''),date:''}:x,vb('この値に戻す','restoreField',xid(x.id)))).join('')||'<p class="muted">まだ変更履歴はありません。</p>')+'</div>'}
 else if(routeDetail==='relations'){const p=project(),selected=p.characters.map(x=>x.id);content=section('この人物の関係',p.relations.filter(r=>r.from===c.id||r.to===c.id).map(r=>relationCard(p,r)).join('')||'まだ登録されていません',vb('関係を追加','graphAddRel',xid(c.id)))}
 else if(routeDetail==='works'){content='<div class="stack">'+state.projects.filter(p=>p.characters.some(x=>x.id===c.id||x.name===c.name)).map(p=>'<article class="candidate"><h3>'+esc(p.name)+'</h3><p>'+esc(p.setting)+'</p></article>').join('')+'</div>'+sectionRecords('出演・役柄のメモ',v.appearances,'appearances')+vb('別作品へコピー','copyCharToProject')}
 else if(['worlds','variants'].includes(routeDetail)){content=''}
 else{content=sectionRecords(FNAME[routeDetail],v[routeDetail],routeDetail)}
 xPage('cast','details','人物の詳細設定','標準70項目・独自項目・確定／固定・派生デザイン・人物の人生を管理します。','<div class="surface x-pad"><div class="row">'+avatar(c)+'<div class="fill">'+xSelectChar()+'</div>'+vb(v.favorite?'★ お気に入り':'☆ お気に入り','favorite')+vb('タグを編集','tags')+vb('この人物をZIP保存','charZip')+'</div><div class="row" style="margin-top:10px">'+v.tags.map(t=>'<span class="pill">#'+esc(t)+'</span>').join('')+'</div></div><div class="surface x-pad" style="margin-top:16px">'+nav+content+'</div>');X('xCharSelect').onchange=e=>{cid=e.target.value;render()};if(X('filledToggle'))X('filledToggle').onchange=e=>{onlyFilled=e.target.checked;render()}}

function rawMaterial(name,bytes){
 if(!/\.(txt|pdf|zip|psd|clip)$/i.test(name)||bytes.length>20*1024*1024)throw Error('未対応の形式または容量です。');
 let raw='';for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));
 const ext=name.slice(name.lastIndexOf('.')).toLowerCase();
 return {name:fileName(name.slice(0,name.lastIndexOf('.')))+ext,mime:ext==='.txt'?'text/plain':'application/octet-stream',bytes:btoa(raw)}
}
function docLabel(a){
 const f=a.files?.[0];if(!f)return '画像なし';
 return '<strong>'+esc(f.name.split('.').pop().toUpperCase())+'</strong>　'+esc(f.name)+' ・ '+Math.ceil(f.bytes.length*.75/1024)+' KB'
}
async function addMaterials(){
 const p=project();
 const files=await filePick('image/png,image/jpeg,image/webp,.pdf,.zip,.txt,.psd,.clip',true);
 if(!files.length)return;
 if(files.length>30){toast('一度に30件までです');return}
 const r=await dialog('素材を追加','<small>'+files.length+'件 ・ PNG、JPEG、WebP、PDF、ZIP、TXT、PSD、CLIP（各20MiBまで）</small><label class="field">タイトル（空欄ならファイル名）<input name="title" maxlength="290"></label><label class="field">分類<select name="category">'+outputOptions(categoryOptions(),'その他')+'</select></label><label class="field">人物に関連づける<select name="owner"><option value="project">作品全体</option>'+charOptions('')+'</select></label><label class="field">メモ<textarea name="memo" maxlength="30000"></textarea></label>',prepareMerge);
 if(!r||project()!==p)return;
 const arr=r.owner==='project'?p.v2.assets:p.characters.find(c=>c.id===r.owner)?.v2.materials;
 if(!arr||arr.length+files.length>(r.owner==='project'?400:200)){toast('作品400件、人物200件までです');return}
 const added=[];
 try{
  for(const [i,f] of files.entries()){
   if(f.size>20*1024*1024)throw Error();
   const title=r.title.trim()?r.title.trim()+(files.length>1?' '+(i+1):''):f.name.replace(/\.[^.]+$/,'').slice(0,300)||f.name;
   const content=/\.(txt|pdf|zip|psd|clip)$/i.test(f.name)?{files:[rawMaterial(f.name,new Uint8Array(await f.arrayBuffer()))]}:{image:await resizeImage(f)};
   added.push(createRecord(title,'',{category:r.category,memo:r.memo,characterId:r.owner==='project'?'':r.owner,...content}))
  }
 }catch{toast('追加を中止しました。形式と容量をご確認ください。');return}
 if(project()!==p)return;
 arr.push(...added);
 if(!await flush()){for(const item of added){const i=arr.indexOf(item);if(i>=0)arr.splice(i,1)}render();toast('保存に失敗しました。追加を取り消しました。');return}
 render();toast(added.length+'件を追加しました')
}
const mediaFilter={tag:'',order:'new',favorite:false,free:false};
function materialRecords(){
 const p=project(),records=p.v2.assets.map(a=>({...a,owner:'project'}));
 const library=new Map(records.map(a=>[a.id,a]));
 for(const c of p.characters){
  for(const a of c.v2.materials)records.push({...a,owner:c.id});
  c.refs.forEach((image,i)=>{
   const shared=library.get(c.v2.refInfo?.[i]?.sharedAsset);
   if(shared&&shared.image===image){shared.profileImage=true;return}
   records.push({category:'参照画像',title:c.name+' 参照 '+(i+1),...c.v2.refInfo?.[i],image,materialId:c.v2.refInfo?.[i]?.id,id:'ref-'+i,owner:c.id,reference:true})})
 }
 const available=new Set(p.characters.map(c=>c.id));
 return records.map(a=>({...a,links:(a.links||[a.owner]).filter(x=>available.has(x))}))
}
function renderAssets(){
 const p=project(),all=materialRecords(),categories=[...new Set([...categoryOptions(),'参照画像',...all.map(x=>x.category).filter(Boolean)])],tags=[...new Set(all.flatMap(a=>a.tags||[]))].sort();
 if(!tags.includes(mediaFilter.tag))mediaFilter.tag='';
 const controls='<div class="surface x-pad"><div class="split"><label class="field">検索<input type="search" id="matQuery" value="'+esc(materialQuery)+'" placeholder="素材名・人物・タグ・メモ"></label><label class="field">カテゴリー<select id="matCategory"><option value="">すべて</option>'+outputOptions(categories,materialCategory)+'</select></label><label class="field">タグ<select id="matTag"><option value="">すべて</option>'+outputOptions(tags,mediaFilter.tag)+'</select></label><label class="field">並べ替え<select id="matOrder"><option value="new">新しい順</option><option value="old">古い順</option><option value="name">名前順</option></select></label></div><div class="actions"><label class="row output-choice"><input type="checkbox" id="matFav">お気に入り</label><label class="row output-choice"><input type="checkbox" id="matFree">キャラ未設定</label><small id="matCount"></small></div></div><div class="asset-grid" id="matGrid"></div>';
 xPage('cast','assets','素材ライブラリ','画像を開くと、登録情報と使用キャラを編集できます。',controls,vb('成果物','go','data-route="outputs"')+vb('＋ 素材追加','addAsset','','primary'));
 X('matOrder').value=mediaFilter.order;X('matFav').checked=mediaFilter.favorite;X('matFree').checked=mediaFilter.free;
 const draw=()=>{
  materialQuery=X('matQuery').value;materialCategory=X('matCategory').value;
  Object.assign(mediaFilter,{tag:X('matTag').value,order:X('matOrder').value,favorite:X('matFav').checked,free:X('matFree').checked});
  const names=a=>p.characters.filter(c=>a.links.includes(c.id)).map(c=>c.name);
  const list=all.filter(a=>(!materialCategory||a.category===materialCategory)&&(!mediaFilter.tag||a.tags?.includes(mediaFilter.tag))&&(!mediaFilter.favorite||a.favorite)&&(!mediaFilter.free||!a.links.length)&&matches(materialQuery,a.title,a.category,a.memo,a.tags,names(a)));
  list.sort((a,b)=>mediaFilter.order==='name'?a.title.localeCompare(b.title,'ja'):((Date.parse(a.created)||0)-(Date.parse(b.created)||0))*(mediaFilter.order==='new'?-1:1));
  X('matCount').textContent=list.length+'件';
  X('matGrid').innerHTML=list.map(a=>{
   const data='data-owner="'+esc(a.owner)+'" '+xid(a.id);
   return '<article class="surface asset-card"><button type="button" class="asset-image" data-v2="viewAsset" '+data+'>'+(a.image?'<img loading="lazy" src="'+safeImage(a.image)+'" alt="'+esc(a.title)+'">':docLabel(a))+'</button><div class="x-pad"><span class="pill">'+esc(a.category||'未分類')+'</span><h3>'+(a.favorite?'★ ':'')+esc(a.title)+'</h3><small>'+esc(names(a).join('、'))+'</small><p>'+esc((a.tags||[]).map(t=>'#'+t).join(' '))+'</p><p class="muted">'+esc(a.memo||'')+'</p><div class="actions">'+vb('保存','downloadAsset',data)+vb('編集','editAsset',data)+(!a.reference&&!a.profileImage?vb('ごみ箱','deleteAsset',data,'danger'):'')+'</div></div></article>'
  }).join('')||'<div class="empty">該当する素材はありません。</div>'
 };
 for(const key of ['matQuery','matCategory','matTag','matOrder','matFav','matFree'])X(key).oninput=draw;
 draw()
}


function pictureRoles(prompt,a){
 const key=a.materialId||a.id;
 return (prompt.pictures||[]).filter(x=>x.materialId===key&&x.image===a.image)
}
function promptConnections(a,p){
 return p.v2.prompts.map((x,i)=>{
  const rows=pictureRoles(x,a),ref=rows.some(x=>!x.kind),result=rows.some(x=>x.kind);
  const checked=rows.length||a.promptIds?.includes(x.id);
  return '<div class="split"><label class="row output-choice"><input type="checkbox" id="matPrompt'+i+'" '+(checked?'checked':'')+'>'+esc(x.title)+'</label>'+(a.image?'<label class="field">用途<select id="matUse'+i+'">'+outputOptions(['参考画像','生成結果','両方'],ref&&result?'両方':ref||!result&&checked?'参考画像':'生成結果')+'</select></label>':'')+'</div>'
 }).join('')
}
function updatePictureLinks(a,p,data,key){
 if(!a.image)return true;
 const edits=[];
 for(const [i,x] of p.v2.prompts.entries()){
  const current=pictureRoles(x,a);
  if(!data.promptIds.includes(x.id)&&!current.length)continue;
  const use=X('matUse'+i).value;
  const kinds=!data.promptIds.includes(x.id)?[]:use==='両方'?[0,1]:[Number(use==='生成結果')];
  const keep=(x.pictures||[]).filter(pic=>!current.includes(pic)||kinds.includes(pic.kind));
  for(const kind of kinds)if(!current.some(pic=>pic.kind===kind))keep.push({kind,image:a.image,name:data.title,materialId:key});
  if(keep.length>30){toast('「'+x.title+'」の画像は30枚までです');return false}
  edits.push([x,keep.map(pic=>current.includes(pic)?{...pic,name:data.title,materialId:key}:pic)])
 }
 for(const [x,pictures] of edits)x.pictures=pictures;
 return true
}
function savePictureLinks(z,r,old){
 const keys=new Set((old?.pictures||[]).map(pic=>pic.materialId).filter(Boolean));
 const included=new Set();
 for(const pic of r.pictures){
  if(pic.pendingRef){
   const [owner,i]=pic.pendingRef,c=z.characters.find(c=>c.id===owner);
   if(c?.refs[i]===pic.image){
    const meta=c.v2.refInfo[i]??=createRecord(pic.name,'',{category:'参照画像'});
    pic.materialId=meta.id
   }
   delete pic.pendingRef
  }
  if(pic.materialId)included.add(pic.materialId)
 }
 if(!old)return;
 for(const a of [...z.v2.assets,...z.characters.flatMap(c=>[...c.v2.materials,...c.v2.refInfo])]){
  if(!a||!keys.has(a.id)||included.has(a.id))continue;
  if(a.promptIds)a.promptIds=a.promptIds.filter(k=>k!==old.id)
 }
}
async function editMaterial(a){
 if(!a)return;
 const p=project(),owner=p.characters.find(x=>x.id===a.owner);
 const categories=[...new Set([...categoryOptions(),a.category].filter(Boolean))];
 const html=(a.image?'<button type="button" id="matZoom" style="display:block;width:100%;min-width:0;overflow:auto;max-height:48vh;padding:0"><img id="matPhoto" style="max-width:100%" src="'+safeImage(a.image)+'" alt="'+esc(a.title)+'"></button><small id="matDetails"></small>':'<div>'+docLabel(a)+'</div>')+'<label class="row output-choice"><input type="checkbox" id="matStar" '+(a.favorite?'checked':'')+'>お気に入り</label><label class="field">素材名<input required name="title" maxlength="300" value="'+esc(a.title)+'"></label><label class="field">カテゴリー<select name="category">'+outputOptions(categories,a.category)+'</select></label><label class="field">新しいカテゴリー名（入力時に優先）<input name="custom" maxlength="80"></label><label class="field">タグ（カンマ区切り）<input name="labels" value="'+esc((a.tags||[]).join('、'))+'"></label><label class="field">メモ<textarea name="memo" rows="3" maxlength="30000">'+esc(a.memo||'')+'</textarea></label><fieldset><legend>使用キャラ</legend>'+p.characters.map((c,i)=>'<div class="split"><label class="row output-choice"><input type="checkbox" id="matCast'+i+'" '+(a.links.includes(c.id)?'checked':'')+'>'+esc(c.name)+'</label><label class="row output-choice"><input type="checkbox" id="matOfficial'+i+'" '+(a.official?.includes(c.id)?'checked':'')+'>公式デザイン</label></div>').join('')+'</fieldset><fieldset><legend>関連プロンプト</legend>'+promptConnections(a,p)+'</fieldset>';
 const r=await dialog('素材の詳細',html,d=>{
  prepareMerge(d);
  const image=X('matPhoto');if(image){
  image.onload=()=>{if(!image.isConnected||!image.naturalWidth)return;X('matDetails').textContent=image.naturalWidth+' × '+image.naturalHeight+' px ・ '+Math.ceil(a.image.split(',')[1].length*.75/1024)+' KB ・ タップで原寸表示'};
  if(image.complete)image.onload();
  X('matZoom').onclick=()=>image.style.maxWidth=image.style.maxWidth==='none'?'100%':'none'}
  p.characters.forEach((c,i)=>{
   const link=X('matCast'+i),official=X('matOfficial'+i);
   link.onchange=()=>{if(!link.checked)official.checked=false};
   official.onchange=()=>{if(official.checked)link.checked=true}
  })
 });
 if(!r?.title.trim())return;
 const tags=[...new Set(r.labels.split(/[,、，\n]/).map(x=>x.trim().replace(/^#/,'')).filter(Boolean))];
 if(tags.length>200||tags.some(x=>x.length>200)){toast('タグは200字以内、200件までです');return}
 const category=r.custom.trim()||r.category;
 if(!categories.includes(category)&&!registerCategory(category))return;
 const ids=key=>p.characters.filter((c,i)=>X(key+i).checked).map(c=>c.id);
 const data={title:r.title.trim(),memo:r.memo,category,tags,favorite:X('matStar').checked,links:ids('matCast'),official:ids('matOfficial'),promptIds:p.v2.prompts.filter((x,i)=>X('matPrompt'+i).checked).map(x=>x.id)};
 if(a.reference){
  const i=Number(a.id.slice(4));owner.v2.refInfo??=[];
  const key=owner.v2.refInfo[i]?.id||id();if(!updatePictureLinks(a,p,data,key))return;data.id=key;
  owner.v2.refInfo[i]={...createRecord(),...owner.v2.refInfo[i],...data}
 }else{
  const arr=owner?owner.v2.materials:p.v2.assets,target=arr.find(x=>x.id===a.id);
  if(!target)return;
  if(!updatePictureLinks(a,p,data,target.id))return;
  Object.assign(target,data);
  if(a.profileImage)for(const c of p.characters)for(const m of c.v2.refInfo||[]){
   if(m?.sharedAsset===a.id)Object.assign(m,data,{links:data.links.filter(k=>k===c.id),official:data.official.filter(k=>k===c.id)})
  }
  if(owner&&!data.links.includes(owner.id)&&p.v2.assets.length<400){
   arr.splice(arr.indexOf(target),1);target.characterId='';p.v2.assets.push(target)
  }
 }
 done('素材を保存しました')
}

let promptCast='',promptOrder='new';
function promptMembers(a){return a.links||[a.characterId].filter(Boolean)}
function renderPrompts(){
 const p=project(),v=v2p();
 if(!p.characters.some(c=>c.id===promptCast))promptCast='';
 const controls='<div class="surface x-pad"><div class="split"><label class="field">検索<input type="search" id="promptQuery" placeholder="タイトル・本文・AI・メモ" value="'+esc(promptQuery)+'"></label><label class="field">生成用途<select id="promptFilter"><option value="">すべて</option>'+outputOptions(PROMPT_TYPES,promptType)+'</select></label><label class="field">関連人物<select id="promptCast"><option value="">全員</option>'+charOptions(promptCast)+'</select></label><label class="field">評価<select id="promptRate">'+[0,3,4,5].map(n=>'<option value="'+n+'" '+(String(n)===promptRate?'selected':'')+'>'+(n?'★'+n+' 以上':'すべて')+'</option>').join('')+'</select></label><label class="field">表示順<select id="promptOrder"><option value="new">更新順</option><option value="rating">評価の高い順</option><option value="title">タイトル順</option></select></label></div><small id="promptCount"></small></div><div id="promptList" class="stack" style="margin-top:14px"></div>';
 xPage('cast','prompts','プロンプト管理','作品の中で指示と生成結果を整理します。',controls,vb('＋ 新規プロンプト','addPrompt','','primary'));
 X('promptOrder').value=promptOrder;
 const draw=()=>{
  promptQuery=X('promptQuery').value;promptType=X('promptFilter').value;promptCast=X('promptCast').value;promptRate=X('promptRate').value;promptOrder=X('promptOrder').value;
  const names=a=>p.characters.filter(c=>promptMembers(a).includes(c.id)).map(c=>c.name).join('、');
  const list=v.prompts.filter(a=>(!promptType||a.type===promptType)&&(!promptCast||promptMembers(a).includes(promptCast))&&(a.rating||0)>=Number(promptRate)&&matches(promptQuery,a.title,a.text,a.memo,a.source,a.model,names(a)));
  list.sort((a,b)=>promptOrder==='title'?a.title.localeCompare(b.title,'ja'):((promptOrder==='rating'?(b.rating||0)-(a.rating||0):0)||String(b.updated||b.created).localeCompare(a.updated||a.created)));
  X('promptCount').textContent=list.length+'件';
  X('promptList').innerHTML=list.map(a=>cardRecord({...a,created:a.updated||a.created,status:['★'.repeat(a.rating||0),a.type,a.source,a.model,names(a)].filter(Boolean).join(' ・ ')},vb('コピー','copyRecord',xkind('prompts')+' '+xid(a.id),'primary')+vb('編集','editPrompt',xid(a.id))+vb('版1から複製','freshPrompt',xid(a.id))+vb('履歴付き複製','clonePrompt',xid(a.id))+vb('ごみ箱','trashRecord',xkind('prompts')+' '+xid(a.id),'danger'))).join('')||'<div class="empty">該当するプロンプトはありません。</div>'
 };
 for(const key of ['promptQuery','promptFilter','promptRate','promptCast','promptOrder'])X(key).oninput=draw;
 draw()
}

function renderDossier(){xPage('cast','dossier','制作資料の出力','キャラクター設定と参照画像をまとめて、作画AIへ渡します。',section('出力対象','<label class="field">対象<select id="dossierTarget"><option value="">全員</option>'+charOptions(cid)+'</select></label><h3>人物設定の受け渡し</h3><p class="muted">この作品の人物と標準設定、派生、世界線、作品情報をコピーします。画像と独自項目は含みません。MANGA MASTER BASE はキャラの写しが入れ替わるので、全員分を使ってください。</p><div class="actions">'+vb('全員をコピー（2アプリ共通）','transferAll')+vb('選択した人物をコピー（BLOCKING）','transferOne')+vb('設定を貼り付けて受け取る','receiveCast')+'</div><h3>制作資料</h3>'+dossierSettings()+'<textarea id="dossierPreview"  class="promptbox" style="min-height:360px" readonly>'+esc(formatDossier())+'</textarea><div class="actions">'+vb('コピー','copyDossier','','primary')+vb('表示中の形式で保存','mdDossier')+vb('選択した資料をZIP保存','zipDossier')+vb('縦型CSV','csvCast')+vb('横型CSV','wideCsv')+'</div>'));X('dossierTarget').value='';dossierSetup()}
function chosenDossier(){const k=X('dossierTarget')?.value;if(k==='@subset')return project().characters.filter((c,i)=>X('subset'+i)?.checked);return k?project().characters.filter(c=>c.id===k):project().characters}
function renderGraphs(){const p=project(),gs=p.v2.graphs;if(!gs.length)gs.push({id:id(),title:'作品全体の相関図',members:[],positions:{}});let g=gs.find(x=>x.id===activeGraph)||gs[0];activeGraph=g.id;const selected=g.members.length?g.members:p.characters.map(c=>c.id);xPage('cast','graphs','人物相関図','複数の相関図を作り、登場人物を選んで配置を調整します。',section('表示する図','<div class="row"><select id="graphSelect">'+gs.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===g.id?'selected':'')+'>'+esc(x.title)+'</option>').join('')+'</select>'+vb('図を追加','addGraph')+vb('図名・人物を編集','editGraph')+vb('PNG','graphPNG')+'</div><div class="graph-wrap" style="margin-top:14px"><canvas id="xGraph" width="900" height="560" aria-label="ドラッグで人物を配置"></canvas></div><p class="muted">人物ノードをドラッグで動かせます。矢印は視点人物から相手へ向かいます。線の色は最も強い感情を示します。</p>'+emotionLegend()+'<p></p><div class="stack">'+p.relations.filter(r=>selected.includes(r.from)&&selected.includes(r.to)).map(r=>relationCard(p,r)).join('')+'</div>',vb('＋ 関係','graphAddRel','','primary')));X('graphSelect').onchange=e=>{activeGraph=e.target.value;render()};drawXGraph(g,selected)}
function drawXGraph(g,selected){const cv=X('xGraph'),ctx=cv.getContext('2d'),W=cv.width,H=cv.height,p=project(),chars=p.characters.filter(c=>selected.includes(c.id));const pos={};chars.forEach((c,i)=>{let a=2*Math.PI*i/Math.max(1,chars.length)-Math.PI/2;pos[c.id]=g.positions[c.id]||[.5+Math.cos(a)*.34,.5+Math.sin(a)*.32]});function draw(){ctx.fillStyle='#f8fafc';ctx.fillRect(0,0,W,H);ctx.lineWidth=2;ctx.textAlign='center';ctx.font='16px system-ui';p.relations.forEach(r=>{let a=pos[r.from],b=pos[r.to];if(!a||!b)return;graphArrow(ctx,[a[0]*W,a[1]*H],[b[0]*W,b[1]*H],r.label,p.relations.some(x=>x.from===r.to&&x.to===r.from),r.detail)});for(const c of chars){let [x,y]=pos[c.id];x*=W;y*=H;ctx.fillStyle=hex(c.color);ctx.beginPath();ctx.arc(x,y,28,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 22px system-ui';ctx.fillText(c.name.slice(0,1),x,y+8);ctx.fillStyle='#172133';ctx.font='bold 16px system-ui';ctx.fillText(c.name,x,y+49)}}draw();let active='';const point=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};cv.onpointerdown=e=>{const [x,y]=point(e);active=chars.find(c=>Math.hypot((pos[c.id][0]-x)*W,(pos[c.id][1]-y)*H)<36)?.id||'';if(active)cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(!active)return;let [x,y]=point(e);pos[active]=g.positions[active]=[clamp(x,.06,.94),clamp(y,.08,.90)];draw()};cv.onpointerup=()=>{if(active){active='';save()}}}
const threadStates={planned:'予定',planted:'張った',resolved:'回収済み',dropped:'やめた'};
const threadCode=s=>s==='完了'?'resolved':Object.keys(threadStates).find(k=>threadStates[k]===s)||'planned';
function storyLinks(a,key){
 return [...new Set([a[key],...(a[key+'s']||[])].filter(Boolean))]
}
async function editStoryNote(kind,a={}){
 const p=project(),f=kind==='foreshadow';
 const field=(key,label)=>'<label class="field">'+label+'<input name="'+key+'" value="'+esc(a[key]||'')+'"></label>';
 const slot=(key,page,title)=>'<label class="field">'+title+'話<select name="'+key+'"><option value="">未定</option>'+p.chapters.map((c,i)=>'<option value="'+esc(c.id)+'" '+(a[key]===c.id?'selected':'')+'>'+(i+1)+' · '+esc(c.title)+'</option>').join('')+'</select></label><label class="field">'+title+'ページ<input type="number" min="1" max="300" placeholder="未定" name="'+page+'" value="'+esc(String(a[page]||''))+'"></label>';
 const checks=(key,arr,label)=>'<fieldset><legend>'+label+'</legend>'+arr.map((c,i)=>'<label class="row"><input type="checkbox" data-storylink="'+key+'" value="'+esc(c.id)+'" '+(storyLinks(a,key).includes(c.id)?'checked':'')+'>'+esc(key==='chapterId'?(i+1)+' · '+c.title:c.name)+'</label>').join('')+'</fieldset>';
 const r=await dialog((f?'伏線':'出来事')+(a.id?'を編集':'を追加'),
 '<label class="field">タイトル<input required maxlength="300" name="title" value="'+esc(a.title||'')+'"></label><label class="field">内容<textarea name="text" maxlength="30000">'+esc(a.text||'')+'</textarea></label>'+field('date','作中の時期')+
 (f?'<label class="field">状態<select name="status">'+[...new Set([...Object.values(threadStates),a.status].filter(Boolean))].map(s=>'<option '+(s===a.status?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>'+slot('chapterId','plantedPage','張る')+slot('resolveChapterId','resolvePage','回収する'):field('status','状態')+checks('chapterId',p.chapters,'描かれる話'))+
 checks('characterId',p.characters,'関係する人物'));
 if(!r)return;
 for(const key of f?['characterId']:['chapterId','characterId']){
  const ids=[...document.querySelectorAll('dialog [data-storylink="'+key+'"]:checked')].map(x=>x.value);
  r[key]=ids[0]||'';r[key+'s']=ids
 }
 if(f)for(const key of ['plantedPage','resolvePage'])r[key]=Number(r[key])||null;
 return r
}
function storySection(title,arr,kind){
 const f=kind==='foreshadow',p=project();
 const where=(k,n)=>{
  const i=p.chapters.findIndex(c=>c.id===k);
  return (i<0?(k?'参照切れ':'未定'):'第'+episodeNumber(p.chapters[i],i)+'話')+(n?' '+n+'p'+(i>=0&&p.chapters[i].pages.length<n?'（範囲外）':''):'')
 };
 const filter=f?'<label class="field">表示する伏線<select id="threadFilter"><option value="all">すべて</option><option value="open">未回収</option><option value="resolved">回収済み</option><option value="dropped">やめた</option></select></label>':'';
 return section(title,filter+'<div class="stack">'+(arr.map((a,i)=>{
  const args=xkind(kind)+' '+xid(a.id),code=threadCode(a.status);
  const who=storyLinks(a,'characterId').map(k=>p.characters.find(x=>x.id===k)?.name||'参照切れ').join('・');
  const line=f?'張る '+where(a.chapterId,a.plantedPage)+' → 回収 '+where(a.resolveChapterId,a.resolvePage)+(code==='resolved'&&!a.resolveChapterId?' ⚠ 回収した話が未設定':'')+(['resolved','planted'].includes(code)&&!a.chapterId?' ⚠ 張った話が未設定':''):storyLinks(a,'chapterId').map(k=>where(k)).join('、');
  const moves=f?'':(i?vb('↑ 前へ','timeEarlier',args):'')+(i<arr.length-1?vb('↓ 後へ','timeLater',args):'');
  return '<div data-thread="'+(f?(['resolved','dropped'].includes(code)?code:'open'):'event')+'">'+cardRecord({...a,date:[a.date,line,who].filter(Boolean).join(' ／ ')},moves+vb('編集','editRecord',args)+vb('ごみ箱','trashRecord',args,'danger'))+'</div>'
 }).join('')||'<div class="empty">まだ登録されていません。</div>')+'</div>',vb('＋ 追加','addRecord',xkind(kind),'primary'))
}
document.addEventListener('change',e=>{
 if(e.target.id==='threadFilter')for(const el of document.querySelectorAll('[data-thread]:not([data-thread="event"])'))el.hidden=e.target.value!=='all'&&e.target.value!==el.dataset.thread
});
let outlineArt=false;
function showEpisodePicture(c){
 const viewer=document.createElement('dialog');
 viewer.id='episodeViewer';viewer.setAttribute('aria-label',c.title+'の代表画像');
 viewer.style.cssText='width:min(96vw,1050px);max-width:96vw;padding:14px';
 viewer.innerHTML='<div class="stack"><div class="labeled"><h3>'+esc(c.title)+'</h3><button type="button" class="secondary" data-close>閉じる</button></div><div style="overflow:auto;max-height:64dvh"><img alt="話の代表画像" src="'+safeImage(c.v2.outlineImage)+'" style="display:block;margin:auto;width:100%;height:62dvh;object-fit:contain"></div><div class="actions"><button class="secondary" type="button" data-zoom>拡大</button>'+vb('この話を開く','outlineOpen',xid(c.id))+vb('画像を変更','outlineUpload',xid(c.id))+vb('画像を外す','outlineDetach',xid(c.id),'danger')+'</div></div>';
 viewer.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  if(button.hasAttribute('data-zoom')){
   const image=viewer.querySelector('img'),large=button.textContent==='拡大';
   image.style.width=large?'200%':'100%';image.style.maxWidth='none';image.style.height=large?'auto':'62dvh';image.style.maxHeight='none';
   button.textContent=large?'全体表示':'拡大';return
  }
  viewer.close();
  if(button.dataset.v2)xact(button).catch(()=>toast('操作に失敗しました'))
 });
 viewer.addEventListener('close',()=>viewer.remove(),{once:true});document.body.append(viewer);viewer.showModal()
}
function episodeNumber(ch,index){return ch.v2?.episodeNumber??index+1}
function blankEpisodePage(pg,index){
 if(!['新しいページ',(index+1)+'ページ'].includes(pg.title))return false;
 const empty=makePage(pg.title);
 empty.v2=extraPage(empty);
 for(const pn of empty.board.panels)pn.v2=extraPanel(pn);
 const comparable=x=>JSON.stringify({...x,id:''},(k,v)=>k==='frameKey'?undefined:v);
 return comparable(pg)===comparable(empty)
}
function blockedReduction(p,ch,count){
 const end=ch.pages.slice(count);
 for(const [i,pg] of end.entries()){
  if(!blankEpisodePage(pg,i+count)||[...p.v2.inbox,...p.v2.requests,...p.v2.library].some(r=>r.pageId===pg.id))return (i+count+1)+'ページに原稿・候補・編集内容または関連記録があります。'
 }
 if(p.v2.foreshadow.some(a=>a.chapterId===ch.id&&a.plantedPage>count||a.resolveChapterId===ch.id&&a.resolvePage>count))return 'ページを参照する伏線があります。'
 return ''
}
function outlineSection(p){
 const arcs=p.v2.arcs,eps=p.chapters;
 const left=p.v2.foreshadow.filter(a=>!['dropped','resolved'].includes(threadCode(a.status))).length;
 const counts='全'+eps.length+'話 ・ あらすじ '+eps.filter(c=>c.v2.synopsis).length+'件 ・ 山場 '+eps.filter(c=>c.v2.climax).length+'件 ・ 未回収の伏線 '+left+'件';
 const rows=[...arcs,null].map((arc,i)=>{
  const key=arc?xid(arc.id):'',buttons=arc?'<div class="actions">'+vb('章名を編集','arcEdit',key)+(i?vb('↑','arcUp',key+' aria-label="前の章へ"'):'')+(i+1<arcs.length?vb('↓','arcDown',key+' aria-label="次の章へ"'):'')+vb('章を削除','arcRemove',key,'danger')+'</div>':'';
  const list=eps.map((c,j)=>{
   const v=c.v2;
   if(arc?v.arcId!==arc.id:arcs.some(a=>a.id===v.arcId))return '';
   const cast=v.characters.map(id=>{const c=p.characters.find(x=>x.id===id);return c?[c.name,v.roles?.find(x=>x.characterId===id)?.text].filter(Boolean).join(' ・ '):'参照切れ'}).join(' ／ ');
   const number=episodeNumber(c,j),prefix='第'+number+'話';
   const start=v.plot.find(x=>x.id===v.adopted)?.text?.trim()||'';
   const summary=v.synopsis?.trim()||(start?'物語の冒頭：'+start.slice(0,140)+(start.length>140?'…':''):'あらすじ未入力');
   const cover=v.outlineImage?vb('<img class="asset-preview" loading="lazy" style="width:100%;max-height:'+(outlineArt?'380':'135')+'px;object-fit:contain" alt="第'+number+'話の代表画像" src="'+safeImage(v.outlineImage)+'">','outlineView',xid(c.id)+' aria-label="第'+number+'話の代表画像を拡大" style="width:100%;height:auto"'):'';
   const artActions=outlineArt?vb(v.outlineImage?'画像を変更':'代表画像を追加','outlineUpload',xid(c.id))+(v.outlineImage?vb('画像を外す','outlineDetach',xid(c.id)):''):'';
   const panels=outlineArt&&!cover?c.pages.map((pg,n)=>{
    const a=pg.v2.adopted,item=['final','image'].map(t=>pg.v2.versions.find(x=>x.id===a[t]&&x.image)).find(Boolean);
    return item?'<img class="asset-preview" loading="lazy" alt="'+(n+1)+'ページ" src="'+safeImage(item.image)+'">':''
   }).join(''):'';
   return '<article class="candidate" data-episode="'+esc(c.id)+'"><h4>'+prefix+(c.title===prefix?'':'　'+esc(c.title))+(v.climax?' ◆ 山場':'')+'</h4><small>'+c.pages.length+'ページ ・ 物語 '+(v.adopted?'採用済み':'未採用')+'</small><p>'+esc(summary)+'</p><p>'+esc(cast)+'</p>'+(outlineArt?cover||(panels?'<small>代表画像なし ・ 採用原稿のプレビュー</small>'+panels:'<p>代表画像なし</p>'):cover)+'<div class="actions">'+artActions+vb('話の設定','episodeSize',xid(c.id))+vb('登場人物（'+v.characters.length+'）','episodeCast',xid(c.id))+vb('話を開く','outlineOpen',xid(c.id))+vb('章・あらすじ・山場','outlineEdit',xid(c.id))+'</div></article>'
  }).join('');
  return !arc&&!list?'':'<div class="stack" data-arc="'+esc(arc?.id||'')+'"><h3>'+esc(arc?.title||'章なし')+'</h3>'+buttons+(list||'<p>まだ話がありません</p>')+'</div>'
 }).join('');
 return section('章とあらすじ','<p>'+counts+'</p><div class="stack">'+rows+'</div>','<div class="actions">'+vb('＋ 話','episodeSize')+vb('＋ 章','arcEdit')+vb(outlineArt?'文字で見る':'絵で見る（'+eps.filter(c=>c.v2.outlineImage).length+'/'+eps.length+'）','outlineToggle')+'</div>')
}
let workView='image';
function shelfOptions(z){
 const attrs=xid(z.id);
 return '<details style="margin-top:6px"><summary style="cursor:pointer;padding:8px">作品メニュー</summary><div class="stack">'+
 vb('作画AI用に書き出す','shelfArt',attrs)+vb('作品を保存（JSON）','shelfBackup',attrs)+vb('作品名を変更','shelfRename',attrs)+vb('ごみ箱へ','shelfTrash',attrs,'danger')+'</div></details>'
}
function workShelf(){
 const images=workView==='image';
 const items=state.projects.map(z=>{
  const v=z.v2,pages=z.chapters.reduce((n,c)=>n+c.pages.length,0);
  const art=images?(v.cover?'<img style="width:100%;height:170px;object-fit:contain" loading="lazy" src="'+safeImage(v.cover)+'" alt="表紙">':'<span style="display:grid;place-items:center;height:170px;font-size:3rem;background:var(--soft,#8881)">'+esc(Array.from(z.name)[0]||'本')+'</span>'):'';
  return '<div style="display:grid;align-content:start;min-width:0">'+vb(art+'<strong style="overflow-wrap:anywhere">'+esc(z.name)+'</strong><small>'+esc(v.phase)+' ・ '+z.chapters.length+'話 ・ '+pages+'ページ</small>'+(v.next?'<small style="overflow-wrap:anywhere">次の作業　'+esc(v.next.slice(0,90))+'</small>':''),'shelfOpen',xid(z.id)+' style="display:grid;text-align:left;white-space:normal;gap:6px;height:auto;min-width:0;justify-content:stretch"')+shelfOptions(z)+'</div>'
 }).join('');
 return section('作品一覧','<div style="display:grid;gap:12px;grid-template-columns:'+(images?'repeat(auto-fill,minmax(min(100%,170px),1fr))':'minmax(0,1fr)')+'">'+items+'</div>','<div class="actions">'+vb('画像','shelfMode',xkind('image'),images?'primary':'secondary')+vb('リスト','shelfMode',xkind('list'),images?'secondary':'primary')+'</div>')
}
function renderProject(){const p=project(),v=p.v2;const design='<div class="stack">'+xfield('作品名','project.name',p.name,false)+xselect('制作状態','project.phase',v.phase,['構想中','制作中','休止中','完結'])+xfield('次の作業','project.next',v.next)+xfield('あらすじ','project.synopsis',v.synopsis)+xfield('伝えたいテーマ','project.theme',v.theme)+xfield('作品の方向性','project.direction',v.direction)+xfield('全体構成','project.structure',v.structure)+xfield('共通作画指示','project.art',v.art)+'</div>';const characterList=p.characters.map(c=>'<div class="row">'+avatar(c)+'<span>'+esc(c.name)+'</span></div>').join('');
xPage('story','project','作品設計','伏線、時系列、制作方針、決定事項と話の構成を一元管理。','<div class="two-col"><div class="stack">'+section('登場人物',characterList||'<p class="muted">未登録</p>',vb('人物を追加','go','data-route="cast"'))+section('表紙',v.cover?'<img class="asset-preview" src="'+safeImage(v.cover)+'" alt="表紙">':'<div class="empty">表紙画像なし</div>',vb(v.cover?'表紙を変更':'表紙を登録','coverUpload')+(v.cover?vb('表紙を外す','coverClear'):''))+section('作品データ','<div class="actions">'+vb('この作品をファイル保存','projectExport')+vb('作品を受け取る','projectImport')+vb('整合性チェック','consistency','', 'primary')+'</div>')+'</div><div class="stack">'+section('作品基本設定',design)+outlineSection(p)+ruleSection(v.rules,'rules')+storySection('伏線',v.foreshadow,'foreshadow')+storySection('時系列',v.timeline,'timeline')+sectionRecords('決定事項',v.decisions,'decisions')+sectionRecords('制作メモ',v.memory,'memory')+'</div></div>')}
function pagePicker(){return '<select id="xPageSelect" aria-label="対象ページ">'+project().chapters.map(ch=>'<optgroup label="'+esc(ch.title)+'">'+ch.pages.map(pg=>'<option value="'+esc(ch.id+'|'+pg.id)+'" '+(pg.id===pageId?'selected':'')+'>'+esc(pg.title)+'</option>').join('')+'</optgroup>').join('')+'</select>'}
function bindPagePicker(){const p=X('xPageSelect');if(p)p.onchange=e=>{[chapterId,pageId]=e.target.value.split('|');panelIndex=0;figureId='';undoBoard=[];render()}}
const directionGroups=[
 ['ショット','ロング','全身','膝上','バストアップ','顔アップ','目だけ','部分'],
 ['アングル','俯瞰','あおり','斜め視点','横から','背後から','肩越し','主観'],
 ['背景','白場','グラデ','ベタ','集中線','柄トーン','シルエット'],
 ['コマ','大ゴマ','ぶち抜き','枠なし'],
 ['吹き出し','ギザギザ','雲','点線','波線','二重線','稲妻','縦長','画面外の声'],
 ['声','小声','大声'],
 ['ミニキャラ','3頭身','2頭身','顔アイコン']
];
function directionRegion(text,pos){
 const heads=[...text.matchAll(/^[ \t　]*(?:#+[ \t　]*|[■◆●・])?[ \t　]*[【［\[]?[ \t　]*(?:コマ[ \t　]*([0-9０-９]+)|([0-9０-９]+)[ \t　]*コマ目?)/gmu)];
 const i=heads.findLastIndex(h=>h.index<=pos);
 const start=i<0?0:heads[i].index,end=heads[i+1]?.index??text.length;
 const block=text.slice(start,end),match=/^[ \t　]*演出[：:].*$/mu.exec(block);
 return {start,end,block,match,no:i<0?1:Number((heads[i][1]||heads[i][2]).normalize('NFKC'))}
}
function directionValue(group,name){return group==='吹き出し'&&name!=='画面外の声'?name+'吹き出し':name}
function directionPicker(d,t){
 const host=d.querySelector('#directions'),open=d.querySelector('#addDirection'),ok=d.querySelector('button[value=ok]');
 open.onclick=()=>{
  const src=t.value,r=directionRegion(src,t.selectionStart);
  const words=(r.match?.[0]||'').replace(/^[^：:]*[：:]/u,'').split('／').map(x=>x.trim()).filter(Boolean);
  const options=directionGroups.map(([group,...names],i)=>'<fieldset style="min-width:0;border:0;padding:4px"><legend>'+group+'</legend><div class="actions">'+names.map(name=>{
   const value=directionValue(group,name),idx=words.indexOf(value);
   if(idx>=0)words.splice(idx,1);
   return '<button type="button" data-dir="'+value+'" data-group="'+i+'" aria-pressed="'+(idx>=0)+'" class="'+(idx>=0?'primary':'secondary')+'">'+name+'</button>'
  }).join('')+'</div></fieldset>').join('');
  host.innerHTML='<h3>'+r.no+'コマ目の演出</h3>'+options+'<label class="field">擬音<input id="dirSound" placeholder="ドン／バン"></label><label class="field">そのほか<input id="dirFree"></label><p id="dirPreview" style="overflow-wrap:anywhere"></p><div class="actions"><button type="button" id="dirApply" class="primary">この行を入れる</button><button type="button" id="dirCancel">やめる</button></div>';
  const q=s=>host.querySelector(s),buttons=[...host.querySelectorAll('[data-dir]')],sound=q('#dirSound'),free=q('#dirFree'),apply=q('#dirApply');
  const selected=b=>b.getAttribute('aria-pressed')==='true';
  function toggle(b,on){b.setAttribute('aria-pressed',String(on));b.className=on?'primary':'secondary'}
  const sfx=/^[ \t　]*擬音[：:](.*)$/mu.exec(r.block);
  sound.value=sfx?.[1].trim()||'';free.value=words.join('／');
  function lines(){
   const dirs=buttons.filter(selected).map(b=>b.dataset.dir);
   if(free.value.trim())dirs.push(free.value.trim());
   return [dirs.length?'演出：'+dirs.join('／'):'',sound.value.trim()?'擬音：'+sound.value.trim():''].filter(Boolean).join('\n')
  }
  function preview(){
   const value=lines();
   q('#dirPreview').textContent=value||'選択なし';
   apply.disabled=!value&&!r.match&&!sfx;
   apply.textContent=!value?'この行を消す':r.match||sfx?'この行に書きかえる':'この行を入れる'
  }
  for(const b of buttons)b.onclick=()=>{
   const on=!selected(b);
   if(b.dataset.group!=='3')for(const a of buttons)if(a.dataset.group===b.dataset.group)toggle(a,false);
   toggle(b,on);preview()
  };
  function close(){
   host.hidden=true;open.hidden=false;t.readOnly=false;t.oninput();t.focus()
  }
  apply.onclick=()=>{
   const value=lines(),rows=r.block.split('\n');
   for(const pattern of [/^[ \t　]*演出[：:]/u,/^[ \t　]*擬音[：:]/u]){
    const i=rows.findIndex(line=>pattern.test(line));if(i>=0)rows.splice(i,1)
   }
   let i=rows.length;while(i&& !rows[i-1].trim())i--;
   if(value)rows.splice(i,0,value);
   const block=rows.join('\n'),next=src.slice(0,r.start)+block+src.slice(r.end);
   if(next.length>t.maxLength){toast('本文が長すぎます');return}
   t.value=next;const pos=r.start+block.trimEnd().length;t.setSelectionRange(pos,pos);close()
  };
  sound.oninput=free.oninput=preview;q('#dirCancel').onclick=close;
  host.hidden=false;open.hidden=true;ok.disabled=true;t.readOnly=true;preview();host.scrollIntoView({block:'start'})
 }
}
function editionRows(v){
 const rows=v.editions||[];
 if(rows.length)return rows;
 if(v.plot){
  const a=v.plot.find(x=>x.id===v.adopted);
  return a?[{no:1,to:a.id,from:a.id,reason:'adopt',text:a.text,created:a.created,source:a.source}]:[]
 }
 const legacy=[];
 for(const h of [...(v.adoptions||[])].reverse()){
  if(h.type!=='text'||!h.to)continue;
  const a=v.versions.find(x=>x.id===h.to&&x.type==='text');
  if(a)legacy.push({no:legacy.length+1,to:a.id,from:a.id,reason:'adopt',text:a.text,created:h.created,source:a.source})
 }
 const a=v.versions.find(x=>x.id===v.adopted.text&&x.type==='text');
 if(a&&legacy.at(-1)?.to!==a.id)legacy.push({no:legacy.length+1,to:a.id,from:a.id,reason:'adopt',text:a.text,created:a.created,source:a.source});
 return legacy
}
function appendEdition(v,item,reason,from,restoredFromNo){
 const list=editionRows(v);
 if(list.length>=5000)throw Error('正式版が5000件に達しています');
 v.editions=list.concat({no:(list.at(-1)?.no||0)+1,to:item.id,from,reason,restoredFromNo,text:item.text,created:when(),source:item.source||''})
}

function editionPanel(v,current){
 const story=!!v.plot,rows=editionRows(v),active=rows.findLast(x=>x.to===current?.id);
 if(!rows.length)return '';
 return section(story?'ストーリーの版の履歴':'正式版の履歴',(current?'<div class="actions">'+vb('手直し',story?'storyEdit':'editOfficial',xid(current.id),'primary')+(story?'':vb('正式版からコマ割りを作る','localBlocking')+vb('このページのコマ割りを頼む','askBlocking'))+'</div>':'')+[...rows].reverse().map(x=>{
  const label=x.reason==='edit'?'手直し':x.reason==='restore'?'第'+x.restoredFromNo+'版から復元':'採用';
  return '<details class="surface x-pad"><summary>第'+x.no+'版 ・ '+label+(active===x?'（現在）':'')+'　'+esc(dateLabel(x.created))+'</summary><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(x.text)+'</p>'+(active===x?'':'<div class="actions">'+(current?vb('いまとの違い',story?'storyDiff':'editionDiff',xid(x.no)):'')+vb('この版に戻す',story?'storyRestore':'restoreOfficial',xid(x.no))+'</div>')+'</details>'
 }).join(''))
}
async function updateEdition(pg,action,key){
 const v=pg.v2,story=!!v.plot,rows=editionRows(v),items=story?v.plot:v.versions;
 const current=items.find(x=>x.id===(story?v.adopted:v.adopted.text)),editing=action==='editOfficial'||action==='storyEdit';
 const label=story?'ストーリー':'テキストネーム';
 const row=editing?rows.findLast(x=>x.to===key):rows.find(x=>x.no===Number(key));
 if(!row)return;
 if(action==='editionDiff'||action==='storyDiff'){
  if(!current)return;
  const a=row.text.split('\n'),b=current.text.split('\n');
  let start=0,end=0;
  while(start<a.length&&a[start]===b[start])start++;
  while(end<Math.min(a.length,b.length)-start&&a.at(-1-end)===b.at(-1-end))end++;
  const part=lines=>'<p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(lines.slice(start,lines.length-end).join('\n')||'（空）')+'</p>';
  await dialog('第'+row.no+'版と現在の違い',row.text===current.text?'本文は同じです。':'変更範囲 ・ '+(start+1)+'行目から<h3>第'+row.no+'版</h3>'+part(a)+'<h3>現在</h3>'+part(b),prepareMerge);return
 }
 if(items.length>=(story?300:1000)||rows.length>=5000)return toast('版の保存件数が上限です');
 let body=row.text;
 if(editing){
  const r=await dialog('正式版を手直し','<label class="field">'+label+'<textarea name="officialText" rows="12" maxlength="30000">'+esc(body)+'</textarea></label>'+(story?'':'<button type="button" class="secondary" id="addDirection">＋ 演出を入れる</button><div hidden id="directions"></div>'),d=>{
   prepareMerge(d);const t=d.querySelector('textarea'),ok=d.querySelector('button[value=ok]');
   if(!story)directionPicker(d,t);ok.textContent='新しい版に保存';t.oninput=()=>ok.disabled=!t.value.trim()||t.value===body||t.value.length>30000;t.oninput()
  });
  if(!r||!r.officialText.trim()||r.officialText===body)return;
  body=r.officialText
 }else if(!await dialog('第'+row.no+'版に戻す','以前の版を残し、新しい正式版として保存します。',prepareMerge))return;
 if(pg!==(story?chapter():page())||v!==pg.v2)return;
 const item=createRecord(label+' 第'+(rows.at(-1).no+1)+'版',body,{type:story?'plot':'text',source:row.source});
 const before=v.editions,old=pg.dialogue;
 appendEdition(v,item,editing?'edit':'restore',row.from,editing?undefined:row.no);
 items.unshift(item);
 if(story)v.adopted=item.id;
 else{v.adopted.text=item.id;pg.dialogue=textLimit(body,20000)}
 if(!await flush()){
  v.editions=before;items.splice(items.indexOf(item),1);
  if(story)v.adopted=current?.id||'';
  else{if(current)v.adopted.text=current.id;else delete v.adopted.text;pg.dialogue=old}
  return
 }
 if(story)render();else renderVersions()
}
function recordAdoption(pg,ch,type,next,reason){
 const v=pg.v2,old=v.adopted[type]||'';
 if(old===next)return;
 if(type==='text'&&next){
  const item=v.versions.find(x=>x.id===next);
  if(item)appendEdition(v,item,'adopt',item.id)
 }
 const title=k=>v.versions.find(x=>x.id===k)?.title||'未採用';
 const entry=createRecord(reason,title(old)+' → '+title(next),{type,from:old,to:next,source:v.versions.find(x=>x.id===next)?.source||''});
 (v.adoptions??=[]).unshift(entry);
 if(next)v.adopted[type]=next;
 else delete v.adopted[type];
 if(type==='final'){v.publish=false;ch.v2.published=false}
}

function drawingPacket(){
 const v=page().v2,skip=v.drawSkip||[],label='第'+episodeNumber(chapter(),project().chapters.indexOf(chapter()))+'話 '+(chapter().pages.indexOf(page())+1)+'ページ',work=project().v2,get=k=>v.versions.find(x=>x.type===k&&x.id===v.adopted[k]);
 const img=get('image'),script=get('text')?.text||'',mode=v.finish||work.finish||'mono';
 const guide=img?.text?.trim()||work.art?.trim()||'画像ネームの構図と人物配置を守り、テキストネームの台詞を正確に入れてください。';
 const instruction=guide+'\n\n参照したキャラクターの顔・体形・描線と画風を統一してください。\n'+(mode==='color'?'フルカラーで仕上げます。白黒の指定よりカラーを優先し、吹き出しは白地に黒文字。ベタは暗色、トーンや網点は陰影や模様、グラデーションは色の濃淡に置き換え、シルエットは黒にします。':'白黒の漫画原稿に仕上げます。カラー資料もペン線、黒ベタ、スクリーントーンで表現してください。');
 const refs=v.drawRefs||[],images=[...(img?.image&&!skip.includes('image')?[{title:'画像ネーム',image:img.image}]:[]),...refs.map((r,i)=>({id:r.id,text:r.text,title:'参考画像'+(i+1),image:r.image}))];
 return {instruction,script,mode,images,refs,label,body:[!skip.includes('guide')&&instruction,!skip.includes('text')&&script&&'【テキストネーム】'+label+'\n'+script,img?.image&&!skip.includes('image')&&'添付した画像ネームに沿ってコマ割りと人物の位置を維持してください。',...refs.map((r,i)=>r.text&&'参考画像'+(i+1)+'：'+r.text)].filter(Boolean).join('\n\n')}
}

function drawingPanel(){
 const d=drawingPacket(),v=page().v2;
 return section('作画用に書き出す','<p>'+d.label+' ・ '+(v.finish?'このページだけ':'作品共通')+'</p><div class="actions">'+['mono','color'].map((a,i)=>vb(i?'カラー':'モノクロ','drawMode',xkind(a),a===d.mode?'primary':'secondary')).join('')+vb(v.finish?'作品共通に戻す':'このページだけ変更','drawScope')+'</div><p>含める項目を選んでください。採用中の内容は変わりません。</p><div class="actions">'+['guide','text','image'].map((a,i)=>vb(((v.drawSkip||[]).includes(a)?'＋ ':'✓ ')+['作画指示','テキストネーム','画像ネーム'][i],'drawToggle',xkind(a))).join('')+'</div><textarea rows="7" readonly aria-label="作画用の文章">'+esc(d.body)+'</textarea><div class="actions">'+vb('文章をコピー','drawCopy','','primary')+vb('画像と文章をZIP保存','drawZip')+vb('画像を共有','drawShare')+'</div><p>キャラ設定画は別途添付してください。</p>'+

 d.images.map((x,i)=>'<div class="row"><img width="78" alt="'+x.title+'" src="'+esc(x.image)+'">'+vb(x.title+'を保存','drawSave',xkind(i))+(x.id?esc(x.text)+vb('メモ','drawMemo',xid(x.id))+vb('外す','drawRemove',xid(x.id)):'')+'</div>').join('')+vb('参考画像を追加（'+d.refs.length+'/10）','drawAdd'))
}
function drawingFiles(d){
 return d.images.map(x=>new File([Uint8Array.from(atob(x.image.split(',')[1]),c=>c.charCodeAt(0))],x.title+'.'+imageExt(x.image),{type:x.image.slice(5,x.image.indexOf(';'))}))
}
function renderVersions(){const pg=page(),v=pg.v2;const list=v.versions.filter(x=>x.type===verType);const current=list.find(x=>x.id===v.adopted[verType]);xPage('story','versions','正式版・制作履歴','候補を追加し、比較して採用します。採用しても以前の版は残ります。','<div class="surface x-pad"><div class="row">'+pagePicker()+'</div><div class="actions">'+vb('編集用コマ割りを開く','openEditable')+vb('MANGA BLOCKINGの画像ネームを追加','receiveNames')+vb('全ページをMMB用JSONに保存','sendNames')+'</div><div class="x-pillnav">'+Object.entries(VTYPE).map(([k,n])=>vb(n+(v.adopted[k]?' ✓':''),'verType','data-kind="'+k+'"',k===verType?'primary':'secondary')).join('')+'</div></div><div class="stack" style="margin-top:15px">'+(verType==='final'?drawingPanel():'')+reviewButtons()+comparisonTools(list)+section('現在の正式版',current?cardRecord(current,vb('採用を解除','unadopt',xid(current.id))+vb('コピー','copyVersion',xid(current.id))+vb('書き出し','exportVersion',xid(current.id))):'<div class="empty">採用された版はありません。</div>')+section('候補・版の履歴',list.map(a=>cardRecord({...a,status:v.adopted[verType]===a.id?'採用中':a.status==='一部採用'?'一部採用':a.source||'候補'},vb('この版を採用','adoptVersion',xid(a.id),'primary')+vb('新しい修正版','revVersion',xid(a.id))+vb('コピー','copyVersion',xid(a.id))+vb('メモ','versionMemo',xid(a.id))+vb('削除','deleteVersion',xid(a.id),'danger'))).join('')||'<div class="empty">案や画像を追加してください。</div>',vb('＋ 候補を追加','addVersion','','primary'))+(verType==='text'?editionPanel(v,current):'')+section('採用の履歴',(v.adoptions||[]).filter(x=>x.type===verType).map(x=>cardRecord({...x,status:x.source||'',date:dateLabel(x.created)})).join('')||'<p>記録はありません。旧版の採用日時は不明です。</p>')+section('ページ検収',xfield('検収メモ','page.notes',v.notes)+'<div class="actions">'+vb('脚本から候補にする','scriptVersion')+vb('現在のネームを画像候補に','boardVersion')+vb(v.publish?'公開済みを解除':'公開済みにする','publishPage')+'</div>')+'</div>');bindPagePicker()}

function routingHeader(raw){
 const h=raw.match(/^\s*---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/),data=Object.create(null);
 if(!h)return {data,text:raw};
 for(const row of h[1].split(/\r?\n/)){
  const n=row.search(/[:：]/),k=row.slice(0,n).trim();
  if(n<1||Object.hasOwn(data,k))return {data:Object.create(null),text:raw};
  data[k]=row.slice(n+1).trim()
 }
 return {data,text:raw.slice(h[0].length).trim()}
}
function receiveBlocks(raw,title,source){
 const blocks=raw.split(/\r?\n(?=---[ \t]*\r?\n(?:schemaVersion|workId|作品|requestId)[:：])/);
 if(blocks.length>1000||blocks.some(x=>x.length>30000))return [];
 return blocks.filter(x=>x.trim()).map(x=>{
  const {data,text}=routingHeader(x);
  return createRecord(textLimit(title||text.split(/\r?\n/)[0]||'AIの回答',300),x,{source:textLimit(data.sourceAI||source,100),status:'pending'})
 })
}
function routeAnswer(x){
 if(x.status!=='pending')return;
 const {data:d,text}=routingHeader(x.text);
 if(x.routeWork){
  const work=state.projects.find(p=>p.id===x.routeWork&&p.v2.inbox.includes(x)),ch=work?.chapters.find(c=>c.id===x.chapterId);
  if(!ch||!['text','image','plot'].includes(x.type))return;
  d.workId=work.id;d.episodeId=ch.id;d.page=String(ch.pages.findIndex(pg=>pg.id===x.pageId)+1);
  d.kind=({plot:'story',text:'textname',image:'imagename'})[x.type];d.baseVersionId=x.from?'ms_'+x.from:''
 }
 const type=new Map([['textname','text'],['imagename','image'],['story','plot']]).get(d.kind);
 if(!type||!text||d.schemaVersion&&d.schemaVersion!=='1')return;
 const works=state.projects.filter(p=>d.workId?d.workId==='work_'+p.id||d.workId===p.id:d.作品===p.name);
 if(works.length!==1)return;
 const p=works[0],chs=p.chapters.filter((ch,i)=>d.episodeId?d.episodeId==='ep_'+ch.id||d.episodeId===ch.id:String(episodeNumber(ch,i))===d.話);

 if(chs.length!==1)return;
 const ch=chs[0],pg=type==='plot'?null:ch.pages[Number(d.page)-1];
 if(type!=='plot'&&(!pg||!/^[1-9]\d*$/.test(d.page)))return;
 const list=pg?pg.v2.versions:ch.v2.plot;
 if(list.some(a=>a.text===text&&(!pg||a.type===type)))return;
 const base=pg?pg.v2.adopted[type]:ch.v2.adopted;
 if(d.baseVersionId&&d.baseVersionId!=='ms_'+base)return;
 return {x,p,ch,pg,type,text,list,label:p.name+' / '+ch.title+(pg?' / '+d.page+'ページ':'')+' / '+VTYPE[type]}
}
function batchTargets(){
 const rows=[],seen=new Map();
 for(const x of project().v2.inbox){
  const a=routeAnswer(x);if(!a)continue;
  if(!seen.has(a.list))seen.set(a.list,new Set());
  const keys=seen.get(a.list),key=a.type+'\n'+a.text;
  if(keys.has(key)||keys.size+a.list.length>=(a.pg?1000:300))continue;
  keys.add(key);rows.push(a)
 }
 return rows
}
async function fileTargets(id){
 const rows=batchTargets().filter(a=>!id||a.x.id===id);
 if(!rows.length)return toast('重複や登録先を確認してください');
 if(!await dialog(rows.length+'件を候補として登録','<p>採用内容は変わりません。原文はこの受信箱に残ります。</p>'+rows.map(a=>'<article class="candidate"><strong>'+esc(a.label)+'</strong><p>'+esc(a.x.source)+'</p><p>'+esc(a.text)+'</p></article>').join(''),prepareMerge))return;

 const changes=[];
 for(const {x,ch,pg,list,text,type} of rows){
  const item=createRecord(x.title,text,{source:x.source,type,from:x.id});
  changes.push({x,before:{...x},list,item});list.unshift(item);Object.assign(x,{status:'registered',chapterId:ch.id,pageId:pg?.id||'',type,to:item.id})
 }
 if(!await flush()){for(const {x,before,list,item} of changes){const i=list.indexOf(item);if(i>=0)list.splice(i,1);Object.assign(x,before)}return toast('保存できないため取り消しました')}
 render();toast(rows.length+'件を候補に登録しました')
}
function renderInbox(){const ready=new Map(batchTargets().map(a=>[a.x.id,a.label])),v=v2p(),arr=v.inbox.filter(x=>x.status===inboxFilter);xPage('story','inbox','AI案の受信箱','AI回答を原文のまま取り込み、作品や話・ページへ仕分けます。正式版は自動で変更しません。','<div class="surface x-pad"><div class="x-pillnav">'+[['pending','確認待ち'],['registered','登録済み'],['reference','資料'],['archived','片付け']].map(([k,n])=>vb(n+' '+v.inbox.filter(x=>x.status===k).length,'inboxFilter','data-kind="'+k+'"',inboxFilter===k?'primary':'secondary')).join('')+'</div><div class="actions">'+(ready.size&&inboxFilter==='pending'?vb('振り分け可能な'+ready.size+'件をまとめて登録','fileTargets','','primary'):'')+vb('コピーした回答を取り込む','inboxClipboard','','primary')+vb('貼り付けて取り込む','inboxPaste')+vb('ファイルを選ぶ','inboxFiles')+vb('コマ割りを貼り付ける','pasteDraft')+vb('編集用下書きを開く','openEditable')+vb('AI回答テンプレート','inboxTemplate')+'</div></div><div class="stack" style="margin-top:14px">'+(arr.map(a=>cardRecord(a,vb('全文を読む','inboxRead',xid(a.id))+(ready.has(a.id)?vb(esc(ready.get(a.id))+' に登録','fileTargets',xid(a.id)):'')+answerButton(a)+(a.text?.includes('mmb-name-draft')?vb('コマ割りに変換','inboxDraft',xid(a.id)):'')+vb('候補へ振り分け','inboxAssign',xid(a.id),'primary')+vb('資料へ','inboxReference',xid(a.id))+vb(a.status==='archived'?'確認待ちに戻す':'片付け','inboxArchive',xid(a.id))+vb('原文コピー','copyRecord',xkind('inbox')+' '+xid(a.id))+vb('ごみ箱へ','inboxTrash',xkind('inbox')+' '+xid(a.id)))).join('')||'<div class="empty">現在この分類には項目がありません。</div>')+'</div>')}
function libraryIndex(){let p=project(),v=p.v2,rows=[];for(const k of ['library','decisions','memory','rules','foreshadow','timeline','inbox','prompts'])for(const a of v[k])rows.push({...a,indexKind:k});for(const c of p.characters)rows.push({title:c.name,text:castFull(c),indexKind:'character'});for(const ch of p.chapters)for(const pg of ch.pages){rows.push({title:ch.title+' / '+pg.title,text:pg.summary+'\n'+pg.dialogue,indexKind:'page'});for(const a of pg.v2.versions)rows.push({...a,indexKind:pg.v2.adopted[a.type]===a.id?'official':'versions',title:pg.title+' / '+a.title})}return rows}
function renderLibrary(){let rows=libraryIndex().filter(x=>(!libraryFilter||x.indexKind===libraryFilter)&&matches(libraryQuery,x.title,x.text,x.memo,x.tags));xPage('story','library','資料庫・横断検索','正式版・AI案・キャラクター・ルール・制作記録・伏線をまとめて検索します。','<div class="surface x-pad"><div class="split"><label class="field">キーワード<input id="libraryQuery" value="'+esc(libraryQuery)+'" placeholder="複数語で検索"></label><label class="field">種類<select id="libraryFilter"><option value="">全種類</option>'+[['official','正式版'],['versions','候補'],['library','資料'],['inbox','受信箱'],['decisions','決定事項'],['memory','制作メモ'],['rules','制作ルール'],['foreshadow','伏線'],['timeline','時系列'],['character','人物'],['page','話・ページ'],['prompts','プロンプト']].map(([k,n])=>'<option value="'+k+'" '+(libraryFilter===k?'selected':'')+'>'+n+'</option>').join('')+'</select></label></div></div><div class="stack" style="margin-top:14px">'+rows.slice(0,200).map(a=>cardRecord(a,(a.indexKind==='library'?vb('編集','editRecord',xkind('library')+' '+xid(a.id))+vb('ごみ箱','trashRecord',xkind('library')+' '+xid(a.id),'danger'):''))).join('')+'</div>',vb('＋ 資料を追加','addRecord',xkind('library'),'primary')+vb('ファイルを選ぶ','libraryFiles'));X('libraryQuery').onchange=e=>{libraryQuery=e.target.value;render()};X('libraryFilter').onchange=e=>{libraryFilter=e.target.value;render()}}
const rulePurposes={all:'すべての依頼',story:'ストーリー案',textname:'テキストネーム',imagename:'画像ネームのプロンプト'};
function applicableRules(v,kind){
 const purpose=Object.keys(rulePurposes).find(x=>rulePurposes[x]===kind)||'all';
 return [...state.v2.sharedRules,...v.rules].filter(a=>a.enabled!==false&&(!a.purpose||a.purpose==='all'||a.purpose===purpose))
}
function ruleSection(rows,key){
 const shared=key==='sharedRules';
 return section(shared?'全作品共通のルール':'作品の制作ルール','<div class="stack">'+(rows.map(a=>{
  const attrs=xkind(key)+' '+xid(a.id);
  return cardRecord({...a,status:(a.enabled===false?'停止中 ・ ':'')+(rulePurposes[a.purpose]||rulePurposes.all)},vb('編集','editRecord',attrs)+vb(a.enabled===false?'有効にする':'停止する','switchRule',attrs)+vb('ごみ箱','trashRecord',attrs,'danger'))
 }).join('')||'<div class="empty">まだ登録されていません。</div>')+'</div>',vb('＋ 追加','addRecord',xkind(key),'primary'))
}
async function editRule(a={},shared){
 return dialog(shared?'全作品共通のルール':'この作品のルール','<label class="field">適用する依頼<select name="purpose">'+Object.entries(rulePurposes).map(([k,t])=>'<option value="'+k+'" '+(a.purpose===k?'selected':'')+'>'+t+'</option>').join('')+'</select></label><label class="field">項目名<input required name="title" maxlength="300" value="'+esc(a.title||'')+'"></label><label class="field">内容<textarea name="text" rows="5" required maxlength="30000">'+esc(a.text||'')+'</textarea></label>')
}
function requestText(kind,task){const p=project(),v=p.v2,pg=page();let official=Object.entries(pg.v2.adopted).map(([k,x])=>{let a=pg.v2.versions.find(a=>a.id===x);return a?VTYPE[k]+'：'+a.text:''}).filter(Boolean);return '# 制作依頼：'+kind+'\n\n'+task+'\n\n'+formatDossier()+'\n\n## 作品設計\n'+[v.synopsis,v.theme,v.direction,v.structure,v.art].filter(Boolean).join('\n')+'\n\n## 制作ルール\n'+state.v2.commonRules+'\n'+applicableRules(v,kind).map(x=>x.title+'：'+x.text).join('\n')+'\n\n## 伏線・時系列・決定事項・制作記憶\n'+[...v.foreshadow,...v.timeline,...v.decisions,...v.memory].map(x=>x.title+'：'+x.text).join('\n')+'\n\n## 正式版\n'+official.join('\n')+'\n\n## ページ指示\n'+buildPrompt()}

const briefTypes={...rulePurposes, namedraft:'コマ割り案',free:'そのほか・相談',check:'整合性の確認',namecheck:'整合性チェック（テキストネーム）',imagecheck:'整合性チェック（画像ネーム）',artcheck:'整合性チェック（完成原稿）',art:'作画依頼',fix:'修正指示'};
delete briefTypes.all;
const blockingAdvice=[
 ['ページ設計','ページの終わりで何が判明するか決める','最大の見せ場を先に確保する','場面転換には場所を特定できる絵を入れる'],
 ['役割','各コマに一つ焦点を作る','無言でも状況を伝える','誰をどこからどう見せるか指定する','連続動作は見せたい瞬間に分ける','反復する絵には変化をつける'],
 ['形','読む時間に応じた面積にする','大きく描く理由を確認する','細かな動きは寄る','左右の隔たりには横長を使う','高さや落差には縦長を使う','均等割りはテンポを意識する','同じ段で大小を使い分ける','余った場所は隣と再配分する'],
 ['読順','右上から左下へ導く','段をまたぐ余白を確保する','めくった先に答えを置く','見開きの反対側へ視線が飛ばないようにする'],
 ['間','沈黙の意味を決める','即答は近く熟考は離す','時間経過は明暗や道具で示す','日常の間には枠内の空間も使う','斜線は動きに沿わせる','裁ち切りには画面外の広がりを持たせる'],
 ['視点','伝える情報から画角を選ぶ','文字の場所を先に空ける','顔の連続に手元や視線の先を挟む','正面の静止画には意図を持たせる','目の高さで力関係を示す','肩越しでは距離感を描く','背景の線を主役に重ねない','元絵は比率を守り必要な部分を残す'],
 ['芝居','動作の始まりと終わりを区別する','体重移動でも心情を描く','画面外の動作を姿勢に反映する','関係の変化を立ち位置に出す','目線の対象を明示する','左右を入れ替える前に引きで示す','ページをまたぐ表情をつなぐ','服と持ち物を前後で照合する'],
 ['台詞','声だけで会話を追えるようにする','最初の発話を右側に置く','話者にしっぽを向ける','吹き出し同士を交差させない','表情と重要な手元を隠さない'],
 ['修正','狙いに必要な部分だけを変更する']
];
function blockingAdviceText(){return blockingAdvice.map(([title,...items])=>title+'\n'+items.map(s=>'・'+s).join('\n')).join('\n')}
const directionCodes={
 shot:['long','full','knee','bust','face','eyes','part'],
 camera:['high','low','dutch','side','back','over-shoulder',null],
 bg:['blank','gradient','beta','speed','tone','silhouette'],
 frame:['height','overflow','none'],
 shape:['jagged','cloud','dotted','wavy','double','electric','tall','offscreen'],
 voice:['small','loud'],body:['sd3','sd2','icon-face']
};
function blockingFormat(pageNumber){
 const map=Object.entries(directionCodes).map(([field,values],i)=>{
  const [group,...names]=directionGroups[i];
  return field+'　'+names.map((name,j)=>directionValue(group,name)+'='+ (values[j]||'noteに主観と明記')).join('、')
 });
 return ['回答は指定ヘッダーに続けて mmb-name-draft の JSON を1つ。次の例を対象ページの内容に置き換えてください。',
  JSON.stringify({format:'mmb-name-draft',version:1,aspect:'9:16',characters:[{id:'A',name:'人物名',look:'外見'}],pages:[{page:pageNumber,rows:[{height:1,panels:[{width:1,note:'場面',figures:[{who:'A',pose:'stand',view:'front',x:.5,y:.57,shot:'full'}],bubbles:[{who:'A',line:'台詞',shape:'ellipse',x:.8,y:.2}],parts:[],sfx:[]}]}]}]}),
  'rows は上から、panels は右から。height と width は比率。x,y は左上を原点とする0〜1の座標。台詞を変えず、話者は人物ID、地の文は narration としてください。',
  '各コマの演出を下の対応で反映。figures に shot と body、コマに camera と bg、bubbles に shape と voice を設定し、自由記述は note に残してください。',...map,
  '大ゴマは段の height を増やし、枠なしは frame="none"。overflow、tall、offscreen は true のときだけ指定。顔アイコンは人物の代わりに parts の kind="icon-face"。擬音は番号を除いて sfx に1音ずつ {"word":"音","x":0.2,"y":0.5} の形で入れてください。'
 ].join('\n')
}
function localBlockingDraft(p,ch,pg){
 const body=pg.v2.versions.find(x=>x.type==='text'&&x.id===pg.v2.adopted.text)?.text;
 if(!body?.trim())throw Error('テキストネームを採用してください');
 const blocks=[];
 let pos=0;
 while(pos<body.length){
  const r=directionRegion(body,pos);
  if(r.end<=pos||blocks.length>=40)throw Error('1ページ40コマ以内で作成してください');
  if(r.block.trim())blocks.push(r.block.trim());
  pos=r.end
 }
 if(blocks.length>1&&directionRegion(body,0).end===body.indexOf(blocks[1])&&directionRegion(body,0).start===0&&!/(?:コマ\s*\d|\d\s*コマ)/u.test(blocks[0].normalize('NFKC')))blocks.splice(0,2,blocks[0]+'\n'+blocks[1]);
 const cast=new Map(),rows=[];
 const panels=blocks.map(note=>{
  const dirs=[...note.matchAll(/^[ \t　]*演出[：:](.*)$/gmu)].flatMap(x=>x[1].split(/[／/]/).map(y=>y.trim()));
  const [shot,camera,bg,,shape,voice,body]=directionGroups.map(([group,...labels],i)=>Object.values(directionCodes)[i][labels.findIndex(x=>dirs.includes(directionValue(group,x)))]);
  const panel={note,camera,bg,overflow:dirs.includes('ぶち抜き'),frame:dirs.includes('枠なし')?'none':undefined,width:dirs.includes('大ゴマ')?1.6:1,figures:[],bubbles:[],parts:[],sfx:[]};
  for(const m of note.matchAll(/^[ \t　]*擬音[：:](.*)$/gmu))for(const s of m[1].split(/[／/]/)){
   const word=s.trim().replace(/^[（(]S\d+[）)]\s*/i,'');
   if(word)panel.sfx.push({word,x:.18+.32*(panel.sfx.length%3),y:.68+.12*(Math.floor(panel.sfx.length/3)%3),style:'bold'})
  }
  const people=new Set();
  for(const raw of note.split('\n')){
   const m=/^(セリフ|台詞|ナレーション)(?:[（(]([^）)]+)[）)])?[ \t　]*[：:]?[ \t　]*(.+)$/u.exec(raw.trim());
   if(!m)continue;
   const name=m[2]?.trim(),narration=m[1]==='ナレーション'||name==='ナレーション';
   if(name&&!narration&&!cast.has(name))cast.set(name,{id:'C'+(cast.size+1),name});
   const who=narration?'narration':cast.get(name)?.id||null;
   if(!narration&&shape!=='offscreen')people.add(who);
   const n=panel.bubbles.length;
   panel.bubbles.push({line:m[3].replace(/^「(.*)」$/u,'$1'),who,shape:narration?'rect':['tall','offscreen'].includes(shape)?'ellipse':shape||'ellipse',tall:shape==='tall',offscreen:shape==='offscreen',voice,x:.8-(n%3)*.3,y:.2+.23*(Math.floor(n/3)%4)})
  }
  if(!people.size&&(body||shot)&&shape!=='offscreen')people.add(null);
  let i=0;
  for(const who of people){
   const point={who,x:1-(++i)/(people.size+1),y:.55};
   if(body==='icon-face')panel.parts.push({...point,kind:body});
   else panel.figures.push({...point,pose:'stand',view:'front',shot:shot||'full',body})
  }
  return panel
 });
 const columns=Math.ceil(panels.length/8);
 for(let i=0;i<panels.length;i+=columns){
  const group=panels.slice(i,i+columns);
  rows.push({height:Math.max(...group.map(x=>x.width)),panels:group})
 }
 return {format:'mmb-name-draft',version:1,title:p.name+' ・ コマ割り',aspect:'9:16',characters:[...cast.values()],pages:[{page:ch.pages.indexOf(pg)+1,rows}]}
}
async function startBlockingDraft(p,ch,pg){
 try{
  const draft=localBlockingDraft(p,ch,pg),raw=JSON.stringify(draft,null,2);
  const converted=readEditable(parseDraftInput(raw)).p;
  const result=await dialog('正式版からコマ割りを作る','<p>演出と擬音を反映した仮配置です。場面の解釈や話者の推定は行いません。元の作品はそのまま残ります。</p><label class="field">編集用JSON<textarea id="blockingPreview" rows="8" readonly>'+esc(raw)+'</textarea></label><button type="button" id="saveBlockingDraft" class="secondary">MANGA BLOCKING用JSONを保存</button>',d=>{
   prepareMerge(d);d.querySelector('button[value=ok]').textContent='工房で開く';
   X('saveBlockingDraft').onclick=()=>download(fileName(draft.title)+'.json',JSON.stringify(editableFile(converted,converted.chapters[0])),'application/json')
  });
  if(result)await openEditable(raw)
 }catch(e){toast(e.message,5000)}
}
function briefParts(p,ch,pg,kind){
 const v=p.v2,story=ch?.v2.plot.find(x=>x.id===ch.v2.adopted);
 const current=pg?.v2.versions.filter(x=>['text','image'].includes(x.type)&&pg.v2.adopted[x.type]===x.id&&!(['textname','namedraft'].includes(kind)&&x.type==='image'))||[];
 const lines=rows=>rows.map(x=>[x.title,x.status,x.text].filter(Boolean).join(' ・ ')).join('\n');
 return Object.entries({'コマ割りの決まり':kind==='namedraft'?blockingAdviceText():'','作品設計':[p.setting,v.synopsis,v.theme,v.direction,v.structure,v.art].filter(Boolean).join('\n'),'ストーリー':story?.text,'対象ページ':current.map(x=>VTYPE[x.type]+'\n'+x.text).join('\n'),'登場人物':p.characters.map(c=>c.name+'\n'+castFull(c)).join('\n'),'制作ルール':[state.v2.commonRules,lines(applicableRules(v,briefTypes[kind]))].filter(Boolean).join('\n'),'伏線':lines(v.foreshadow),'時系列':lines(v.timeline),'制作記憶':lines(v.memory),'決定事項':lines(v.decisions)}).filter(x=>x[1])
}
function briefHeader(p,ch,pg,kind,model,key){
 const base=kind==='story'?ch?.v2.adopted:pg?.v2.adopted[({textname:'text',imagename:'image'})[kind]];

 return ['---','schemaVersion: 1','requestId: req_'+key,'workId: work_'+p.id,'作品: '+p.name.replace(/[\r\n]/g,' '),...(ch?['episodeId: ep_'+ch.id,'話: '+episodeNumber(ch,p.chapters.indexOf(ch))]:[]),...(pg?['page: '+(ch.pages.indexOf(pg)+1)]:[]),'kind: '+kind,...(base?['baseVersionId: ms_'+base]:[]),'sourceAI: '+(model||'回答者名'),'---'].join('\n')
}
async function composeBrief(old,direct=false){
 const opts=(rows,active)=>rows.map(([k,t])=>'<option value="'+esc(k)+'" '+(active===k?'selected':'')+'>'+esc(t)+'</option>').join('');
 const modelOpts=opts(['','ChatGPT','Claude','Gemini','Codex','Claude Code'].map(k=>[k,k||'未定']),old?.source);
 let p=project(),ch,pg,kind,source;
 if(old){
  ch=p.chapters.find(c=>c.id===old.chapterId);pg=ch?.pages.find(x=>x.id===old.pageId);kind=old.type;source=old.source
 }else if(direct){ch=chapter();pg=page();kind='namedraft'}else{
 const pick=await dialog('制作依頼の対象','<label class="field">作品<select id="briefWork" name="work">'+opts(state.projects.map(x=>[x.id,x.name]),p.id)+'</select></label><label class="field">内容<select name="kind" id="briefType">'+opts(Object.entries(briefTypes),'story')+'</select></label><label class="field">話<select id="briefCh" name="ch"></select></label><label class="field">ページ<select id="briefPg" name="pg"></select></label><label class="field">依頼先<select name="source">'+modelOpts+'</select></label>',d=>{
  prepareMerge(d);
  const a=X('briefWork'),b=X('briefCh'),c=X('briefPg'),t=X('briefType'),ok=d.querySelector('button[value=ok]');

  const check=()=>{const review=['namecheck','imagecheck','artcheck'].includes(t.value);c.disabled=!b.value||review;ok.disabled=review?!b.value:['textname','imagename','namedraft'].includes(t.value)&&!c.value;ok.textContent=ok.disabled?'対象を選んでください':'依頼文を作る'};
  b.onchange=()=>{ch=p.chapters.find(x=>x.id===b.value);c.innerHTML=opts([['','指定なし'],...(ch?.pages||[]).map((x,i)=>[x.id,(i+1)+'ページ'])],ch===chapter()?page().id:'');check()};
  a.onchange=()=>{p=state.projects.find(z=>z.id===a.value);b.innerHTML=opts([['','指定なし'],...p.chapters.map((x,i)=>[x.id,'第'+episodeNumber(x,i)+'話 '+x.title])],p===project()?chapter().id:'');b.onchange()};
  t.onchange=c.onchange=check;a.onchange()
 });
 if(!pick)return;
 kind=pick.kind;source=pick.source;pg=ch?.pages.find(x=>x.id===pick.pg);
 const review=Object.keys(reviewKinds).find(k=>reviewKinds[k]===kind);
 if(review)return reviewDraft(review,null,{p,ch,source})
 }
 const key=old?.id||id(),parts=briefParts(p,ch,pg,kind),title=[briefTypes[kind],ch&&'第'+episodeNumber(ch,p.chapters.indexOf(ch))+'話',pg&&(ch.pages.indexOf(pg)+1)+'ページ'].filter(Boolean).join(' ・ ');
 const reply=kind==='namedraft'?blockingFormat(pg?ch.pages.indexOf(pg)+1:1):'回答の先頭に以下を付けてください。';

 const r=await dialog(title,'<strong>'+esc(p.name)+'</strong><label class="field">依頼先<select id="briefModel" name="source">'+modelOpts+'</select></label><label class="field">頼みたいこと<textarea id="briefTask" name="memo" maxlength="30000">'+esc(old?.memo||title+'について具体案を提案してください。')+'</textarea></label><div class="actions">'+parts.map(([t],i)=>'<label><input style="width:auto" type="checkbox" data-brief="'+i+'" '+(old?old.tags?.includes(t)?'checked':'':t==='制作記憶'?'':'checked')+'> '+t+'</label>').join('')+'</div><label class="field">全文を編集<textarea rows="12" id="briefBody" name="text"></textarea></label><small id="briefCount"></small><div class="actions"><button type="button" id="briefBuild">全文を再作成</button><button type="button" id="briefCopy">全文をコピー</button><button type="button" id="briefMD">Markdown保存</button></div><input name="tags" type="hidden" id="briefTags">',d=>{
  prepareMerge(d);
  const model=X('briefModel'),task=X('briefTask'),body=X('briefBody'),ok=d.querySelector('button[value=ok]'),boxes=[...d.querySelectorAll('[data-brief]')];model.value=source||'';ok.textContent='依頼を保存';
  let manual=!!old;
  function size(){ok.disabled=!body.value.trim()||body.value.length>30000;X('briefCount').textContent=body.value.length+' / 30,000字'+(manual?' ・ 編集済み。条件を反映するには再作成してください。':'');X('briefTags').value=parts.filter((a,i)=>boxes[i].checked).map(x=>x[0]).join(',')}

  function build(){manual=false;body.value=['# '+p.name+' / '+title,task.value,...parts.filter((a,i)=>boxes[i].checked).map(([t,x])=>'## '+t+'\n'+x),reply,briefHeader(p,ch,pg,kind,model.value,key)].join('\n\n');size()}
  body.oninput=()=>{manual=true;size()};for(const a of [task,model,...boxes])a.oninput=()=>manual?size():build();
  X('briefBuild').onclick=()=>{if(!manual||confirm('全文の編集を破棄して組み立て直しますか？'))build()};
  X('briefCopy').onclick=()=>copy(body.value);X('briefMD').onclick=()=>download(fileName(title)+'.md',body.value,'text/markdown');
  if(old){body.value=old.text;size()}else build()
 });
 if(!r)return;
 r.tags=r.tags.split(',').filter(Boolean);
 if(old)Object.assign(old,r);
 else p.v2.requests.unshift(createRecord(title,r.text,{...r,id:key,type:kind,chapterId:ch?.id||'',pageId:pg?.id||'',status:'下書き'}));
 if(await flush()){render();toast(p.name+'に依頼を保存しました')}else render()
}

function parseBriefAnswers(p,r,raw,source,force=false){
 const ch=p.chapters.find(x=>x.id===r.chapterId),type=({story:'plot',textname:'text',imagename:'image'})[r.type];
 if(!type||!ch)throw Error('対象の話を確認してください');
 const input=raw.trim().replace(/\r\n?/g,'\n'),out=[];
 if(!input||input.length>30000)throw Error('回答は1〜30,000字で入力してください');
 const blocks=input.split(/\n(?=---[ \t]*\n(?:schemaVersion|requestId|workId):)/);
 for(const block of blocks){
  let text=block.trim(),meta=Object.create(null);
  if(text.startsWith('---')){
   const h=text.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
   if(!h)throw Error('回答の見出しが不完全です');
   for(const line of h[1].split('\n')){
    const n=line.indexOf(':'),key=line.slice(0,n).trim();
    if(n<1||Object.hasOwn(meta,key))throw Error('見出しの項目を確認してください');
    meta[key]=line.slice(n+1).trim()
   }
   if(meta.schemaVersion!=='1'||meta.requestId!=='req_'+r.id||meta.workId!=='work_'+p.id||meta.episodeId!=='ep_'+ch.id||meta.kind!==r.type)throw Error('依頼・作品・話・種類が一致しません。受信箱で確認してください');
   text=text.slice(h[0].length).trim()
  }

  const pg=type==='plot'?null:!force&&meta.page!==undefined?ch.pages[Number(meta.page)-1]:ch.pages.find(x=>x.id===r.pageId);
  if(type!=='plot'&&(!pg||meta.page!==undefined&&!/^[1-9]\d*$/.test(meta.page)))throw Error('対象ページが見つかりません');
  if(!text||/^---[ \t]*\n(?:schemaVersion|requestId|workId):/m.test(text))throw Error('回答の本文と見出しを確認してください');
  const list=pg?pg.v2.versions:ch.v2.plot,current=pg?pg.v2.adopted[type]:ch.v2.adopted;
  if(list.some(x=>x.text===text&&(!pg||x.type===type))||out.some(x=>x.list===list&&x.text===text))throw Error('同じ候補があるため追加を中止しました');
  if(list.length+out.filter(x=>x.list===list).length>=(pg?1000:300))throw Error('候補の上限に達しています');
  const author=textLimit(meta.sourceAI||source||r.source||'その他',100);
  const target=ch.title+(pg?' / '+(ch.pages.indexOf(pg)+1)+'ページ':'')+' / '+VTYPE[type];
  out.push({list,pg,text,type,target,author,base:current,changed:!!meta.baseVersionId&&meta.baseVersionId!=='ms_'+current,other:!!pg&&r.pageId!==pg.id})
 }
 return out
}

async function answerBrief(r){
 if(!r)return;
 const p=project(),ch=p.chapters.find(x=>x.id===r.chapterId);
 const r1=await dialog('回答を候補にする','<p>'+esc(r.title)+'</p><label class="field">回答元<input name="source" maxlength="100" value="'+esc(r.source)+'" list="briefSources"></label><datalist id="briefSources">'+['ChatGPT','Gemini','Claude','Codex','Claude Code','その他'].map(m=>'<option value="'+m+'"></option>').join('')+'</datalist><label class="field">回答を貼り付け<textarea id="briefAnswer" name="text" rows="10" required maxlength="30000"></textarea></label><p>見出しのない回答は依頼した場所に追加します。複数ページの場合はページごとに見出しを付けてください。</p><small id="answerError" role="alert"></small>',d=>{
  prepareMerge(d);const ok=d.querySelector('button[value=ok]'),body=X('briefAnswer');
  ok.textContent='追加先を確認';
  body.oninput=()=>{try{parseBriefAnswers(p,r,body.value,'');ok.disabled=false;X('answerError').textContent=''}catch(e){ok.disabled=true;X('answerError').textContent=e.message}};ok.disabled=true
 });
 if(!r1)return;
 let rows=parseBriefAnswers(p,r,r1.text,r1.source);
 if(rows.some(x=>x.other)&&ch.pages.some(x=>x.id===r.pageId)){
  const where=await dialog('複数の追加先','<p>回答のページ指定が依頼先と異なります。</p><label class="field">追加する場所<select name="route"><option value="target">すべて依頼したページの候補にする</option><option value="each">回答に書かれたページごとに分ける</option></select></label>',prepareMerge);
  if(!where)return;
  if(where.route==='target')try{rows=parseBriefAnswers(p,r,r1.text,r1.source,true)}catch(e){return toast(e.message)}
 }

 if(p.v2.inbox.length>=1000)return toast('受信箱の上限に達しています');
 if(!await dialog('候補を追加（'+rows.length+'件）','<p>正式版は変わりません。</p>'+rows.map(z=>'<article class="candidate"><strong>'+esc(z.target)+' ・ '+esc(z.author)+'</strong>'+(z.other?'<p>依頼したページとは別のページです。</p>':'')+(z.changed?'<p>現在の採用版と参照版が違います。</p>':'')+'<p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(z.text)+'</p></article>').join(''),prepareMerge))return;
 const record=createRecord(r.title,r1.text,{source:r1.source,chapterId:ch.id,pageId:r.pageId,status:'registered',from:r.id});
 for(const z of rows)z.list.unshift(createRecord(z.target,z.text,{source:z.author,type:z.type,from:record.id}));
 p.v2.inbox.unshift(record);const prior=r.status;r.status='回答あり';
 if(!await flush()){r.status=prior;p.v2.inbox=p.v2.inbox.filter(z=>z!==record);for(const z of rows){const i=z.list.findIndex(x=>x.from===record.id);if(i>=0)z.list.splice(i,1)}return toast('保存できなかったため取り消しました')}
 render();toast(rows.length+'件の候補を登録しました')
}
function renderRequests(){let a=v2p().requests;xPage('story','requests','AI制作依頼','正式版・人物設定・制作ルール・伏線・決定事項をまとめた依頼資料を準備します。',section('依頼の履歴','<div class="stack">'+(a.map(x=>cardRecord(x,(['story','textname','imagename'].includes(x.type)&&x.chapterId?vb('回答を登録','briefAnswer',xid(x.id)):'')+(x.sentText?vb('前回の受け渡し文','briefSent',xid(x.id)):'')+(Object.hasOwn(briefTypes,x.type)&&!Object.values(reviewKinds).includes(x.type)?vb('依頼を編集','briefEdit',xid(x.id)):'')+vb('全文をコピー','copyRecord',xkind('requests')+' '+xid(x.id),'primary')+vb('Markdownで保存','requestMD',xid(x.id))+vb('ごみ箱','trashRecord',xkind('requests')+' '+xid(x.id),'danger'))).join('')||'<div class="empty">まだ依頼はありません。</div>')+'</div>',vb('＋ 新しい依頼','requestNew','','primary')+vb('現在の編集内容で依頼','requestLegacy')))}

function tagGroups(p){
 const groups=new Map();
 function add(item,person){
  if(!item?.tags)return;
  for(const label of new Set(item.tags)){
   if(!groups.has(label))groups.set(label,{people:[],assets:[]});
   groups.get(label)[person?'people':'assets'].push(item)
  }
 }
 for(const a of p.v2.assets)add(a);
 for(const c of p.characters){
  add(c.v2,true);
  for(const a of [...c.v2.materials,...c.v2.refInfo])add(a)
 }
 return groups
}
async function inspectMedia(p){
 const people=new Set(p.characters.map(c=>c.id)),prompts=new Set(p.v2.prompts.map(x=>x.id)),assets=new Set(p.v2.assets.map(x=>x.id));
 const changes=[],broken=[],seen=new Map();
 async function picture(src,title){
  if(!src)return;
  if(!seen.has(src)){
   let ok=false;
   if(safeImage(src)){
    const img=new Image();img.src=src;
    try{await img.decode();ok=img.naturalWidth>0}catch{}
   }
   seen.set(src,ok)
  }
  if(!seen.get(src))broken.push(title)
 }
 function check(a,title){
  if(!a)return;
  const patch=(key,value)=>changes.push({a,key,old:a[key],value,title});
  for(const key of ['links','official','promptIds']){
   if(!Array.isArray(a[key]))continue;
   const valid=a[key].filter(id=>(key==='promptIds'?prompts:people).has(id));
   if(valid.length!==a[key].length)patch(key,valid)
  }
  if(a.characterId&&!people.has(a.characterId))patch('characterId','');
  if(a.sharedAsset&&!assets.has(a.sharedAsset))patch('sharedAsset','')
 }
 for(const a of p.v2.assets){check(a,a.title);await picture(a.image,a.title)}
 for(const c of p.characters){
  for(const a of c.v2.materials){check(a,a.title);await picture(a.image,a.title)}
  for(const [i,src] of c.refs.entries()){
   const title=c.name+' 参照 '+(i+1);check(c.v2.refInfo[i],title);await picture(src,title)
  }
 }
 return {changes,broken,count:seen.size}
}
function categoryOptions(){
 return [...new Set([...CATEGORY,...state.v2.customCategories])].filter(x=>x==='その他'||!state.v2.hiddenCategories.includes(x))
}
function categoryManager(){
 const row=(x,hidden=false)=>'<div class="row" style="flex-wrap:wrap;overflow-wrap:anywhere"><span style="flex:1;min-width:8em">'+esc(x)+'</span>'+(x==='その他'?'<small>固定</small>':vb(hidden?'戻す':'一覧から外す',hidden?'restoreCategory':'dropCategory',xid(x)))+'</div>';
 const hidden=state.v2.hiddenCategories.filter(x=>CATEGORY.includes(x)&&x!=='その他');
 return '<details id="categoryManager"><summary>素材カテゴリーの管理</summary><p>全作品で使う選択肢です。外しても登録済みの素材と分類名は残ります。</p><div class="stack">'+categoryOptions().map(x=>row(x)).join('')+(hidden.length?'<strong>外した標準カテゴリー</strong>'+hidden.map(x=>row(x,true)).join(''):'')+'</div></details>'
}
function registerCategory(x){
 const v=state.v2;
 if(x.length>100){toast('分類名は100字以内で入力してください');return false}
 if(CATEGORY.includes(x))v.hiddenCategories=v.hiddenCategories.filter(s=>s!==x);
 else if(!v.customCategories.includes(x)){
  if(v.customCategories.length>=200){toast('カテゴリーの上限です');return false}
  v.customCategories.push(x)
 }
 return true
}
function tagManager(){
 const rows=[...tagGroups(project())].sort(([a],[b])=>a.localeCompare(b,'ja'));
 return section('タグの管理','<p>この作品の人物と素材が対象です。</p>'+rows.map(([label,g])=>{
  const attr=xid(label)+' style="white-space:normal;overflow-wrap:anywhere;max-width:100%"';
  return '<div class="actions" style="margin-block:10px">'+vb('#'+esc(label),'tagJump',attr)+'<small>人物 '+g.people.length+' ・ 素材 '+g.assets.length+'</small>'+vb('名前を変更','tagRename',attr)+vb('タグを外す','tagDrop',attr,'danger')+'</div>'
 }).join('')+(rows.length?'':'<p>タグがありません。</p>'))
}
function renderSettings(){const v=state.v2;xPage('cast','settings','設定・バックアップ','作品データは端末内に保存します。ZIPで画像・版・履歴をまとめて保管してください。','<div class="stack">'+section('データの保護','<p>最終バックアップ：'+dateLabel(v.backupAt)+'</p><div class="actions">'+vb('画像込みZIPを保存','zipBackup','','primary')+vb('ZIP／JSONから復元','zipRestore')+vb('保存領域を点検','storageCheck')+vb('素材と参照画像を点検','inspectMedia')+vb('永続保存を依頼','persistStorage')+'</div>')+section('設定データの交換','<div class="actions">'+vb('横型CSV（1人1行）','wideCsv')+vb('縦型CSV（状態付き）','csvCast')+vb('人物設定をテキスト出力','textCast')+vb('CSV/TXTを取り込む','importCast')+vb('人物ZIPを追加（CHARACTER BASE対応）','importCharZip')+vb('作品の人物資料をCHARACTER BASE用に書き出す','nativeProject')+vb('コマ割りJSONを開く（MANGA BLOCKING対応）','openEditable')+vb('作品ZIPを追加（MANGA MASTER BASE対応）','importMaster')+vb('原稿ZIPから人物設定の写しを追加','pickMasterSnapshot')+vb('原稿ZIPを書き出す（MANGA MASTER BASE対応）','nativeMaster')+vb('作品単位の保存','projectExport')+vb('作品を受け取る','projectImport')+'</div>')+section('表示・制作ルール','<div class="stack">'+xselect('配色','settings.theme',v.theme,['system','light','dark'])+xfield('全作品共通の制作ルール','settings.commonRules',v.commonRules)+'</div>')+ruleSection(v.sharedRules,'sharedRules')+section('カテゴリー・独自項目','<div class="actions">'+vb('素材カテゴリーを追加','addCategory')+vb('独自項目を追加','addField')+'</div>'+categoryManager())+tagManager()+section('ごみ箱・一時保管','<div class="stack">'+(v.trash.map(x=>cardRecord({title:x.title,text:x.kind,created:x.created},vb('元に戻す','restoreTrash',xid(x.id),'primary')+vb('完全に削除','deleteTrash',xid(x.id),'danger'))).join('')||'<div class="empty">一時保管は空です。</div>')+'</div>')+section('使い方','<div class="x-guide"><ol><li>キャラクター：詳細設定と参照資料を登録。</li><li>ストーリー：AI案を取り込み、候補を比較して正式版を採用。</li><li>ネーム：コマ・人物・セリフ・擬音を配置し、作画用ZIPを出力。</li><li>外部の作画AIへ渡した後は、完成原稿を候補として読み込み検収・採用。</li></ol></div>'+vb('サンプル作品を追加','addSample'))+'</div>')}
function getRecords(kind){if(kind==='sharedRules')return state.v2.sharedRules;if(['life','variants','worlds','history','appearances'].includes(kind))return character()?.v2[kind];return v2p()[kind]}
function findMat(el){const own=el.dataset.owner,k=el.dataset.xid;return materialRecords().find(a=>a.owner===own&&a.id===k)}
function csvChars(){let rows=[['人物ID','名前','項目','値','状態']];for(const c of castSelection())for(const [k,v]of Object.entries(c.v2.fields))if(v.value)rows.push([c.id,c.name,k,v.value,v.status]);return '\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n')}
// CSV interoperability. Field labels are mapped explicitly, independent of column position.
const nativeLabels={
 '愛称':'ニックネーム','紹介文':'キャラクター紹介文','住まい':'居住地','家族':'家族構成','自由メモ':'自由記述',
 '衣装差分':'服装のバリエーション','身体特徴':'動物耳・尻尾・角など','シルエット':'シルエットの特徴','維持する特徴':'作画時に必ず維持する特徴','禁止する特徴':'描いてはいけない特徴',
 '目標':'人生の目標','感情表現':'感情表現の傾向','ストレス反応':'ストレスへの反応','内面的矛盾':'内面的な矛盾','成長と変化':'成長や変化',
 '基本の話し方':'基本的な話し方','語尾':'特徴的な語尾','喜びのセリフ':'喜んだときのセリフ','怒りのセリフ':'怒ったときのセリフ','悲しみのセリフ':'悲しんだときのセリフ','他者の呼び方':'他のキャラクターに対する呼び方','セリフ集':'セリフのサンプル集'
};
const nativeKeys=new Map(Object.entries(nativeLabels).map(([a,b])=>[b,a]));
const profileLinks=new Map(Object.entries({'年齢':'age','紹介文':'role','身体特徴':'appearance','基本衣装':'outfit','性格':'personality','過去の経験':'background','維持する特徴':'prompt'}));
function castSelection(){return X('dossierTarget')?chosenDossier():project().characters}
function wideCastCsv(chars=castSelection()){
 const standard=Object.values(FIELDS).flat();
 [standard[2],standard[3]]=[standard[3],standard[2]];
 const keys=[...new Set([...standard,...state.v2.customFields.map(x=>x.name),...chars.flatMap(c=>Object.keys(c.v2.fields))])];
 const header=['ID','名前','タグ','お気に入り',...keys.map(k=>Object.hasOwn(nativeLabels,k)?nativeLabels[k]:k)];
 if(new Set(header).size!==header.length)throw Error('独自項目の名前が重複しています。縦型CSVをお使いください。');
 const rows=chars.map(c=>[c.id,c.name,c.v2.tags.join(', '),c.v2.favorite?'はい':'',...keys.map(k=>c.v2.fields[k]?.value??'')]);
 return '\ufeff'+[header,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n')
}

function parseCastExchange(src,defaultName=''){
 const records=[],grouped=new Map();
 function add(id,name){
  const c={id:String(id||'').trim(),name:String(name||'').trim(),fields:new Map()};
  records.push(c);return c
 }
 function field(c,key,value,status='',native=true){
  key=key.trim();if(native)key=nativeKeys.get(key)||key;
  if(!value?.trim()||!key)return;
  if(key in Object.prototype||key.length>80||value.length>30000)throw Error('対応できない項目名か文字数です。');
  if(c.fields.has(key))throw Error('項目が重複しています。'+key);
  c.fields.set(key,{value,status:['draft','confirmed','locked'].includes(status)?status:''})
 }
 src=src.replace(/^\ufeff/,'');
 const head=csvParse(src.split(/\r?\n/,1)[0])[0]||[];
 if(head.includes('名前')&&(head.includes('ID')||head.includes('人物ID'))){
  const [cols,...rows]=csvParse(src),long=cols.includes('人物ID')&&cols.includes('値')&&cols.includes('項目');
  if(new Set(cols).size!==cols.length)throw Error('CSVの列名が重複しています。');
  for(const row of rows){
   if(!row.some(x=>x.trim()))continue;
   if(row.length!==cols.length)throw Error('CSVの列数が一致しません。');
   const get=k=>row[cols.indexOf(k)]||'',id=get(long?'人物ID':'ID'),name=get('名前');
   if(long){const uid=JSON.stringify([id,name]);if(!grouped.has(uid))grouped.set(uid,add(id,name));
    field(grouped.get(uid),get('項目'),get('値'),get('状態'),false)
   }else{
    const c=add(id,name);c.tags=get('タグ');c.favorite=get('お気に入り');
    cols.forEach((key,i)=>{if(!['名前','ID','タグ','お気に入り'].includes(key))field(c,key,row[i])})
   }
  }
 }else{
  let current=null,last='';
  for(const line of src.split(/\r?\n/)){
   if(/^===.*===$/.test(line)){current=add('','');last='';continue}
   if(!line.trim()||/^---.*---$/.test(line)||/^# CHARACTER BASE/.test(line)){last='';continue}
   if(/^\s/.test(line)&&last){current.fields.get(last).value+='\n'+line.trimStart();continue}
   const m=line.match(/^([^:：]+)[:：]\s?(.*)$/);
   if(!m){if(last)current.fields.get(last).value+='\n'+line;continue}
   const k=m[1].trim(),v=m[2];last='';
   if(k==='ID'){if(!current||current.name)current=add('','');current.id=v.trim();continue}
   if(['名前','人物名'].includes(k)){if(!current||current.name)current=add('','');current.name=v.trim();continue}
   if(!current)current=add('',defaultName);
   if(k==='タグ')current.tags=v;
   else if(k==='お気に入り')current.favorite=v;
   else{field(current,k,v);if(v.trim())last=nativeKeys.get(k)||k}
  }
 }
 return records
}
function planCastExchange(src){
 const rows=parseCastExchange(src,character()?.name),p=project(),allKeys=new Set([...Object.values(FIELDS).flat(),...state.v2.customFields.map(x=>x.name)]);
 const additions=new Set(),used=new Set(),plan=[],lines=[];
 for(const r of rows){
  if(!r.name||r.name.length>150||r.id.length>80)throw Error('名前またはIDを確認してください。');
  const sameName=p.characters.filter(c=>c.name===r.name),exact=r.id&&p.characters.find(c=>c.id===r.id);
  if(!exact&&sameName.length>1)throw Error('同名の人物が複数います。人物IDを指定してください。');
  const old=exact||sameName[0];
  if(exact&&exact.name!==r.name)throw Error('IDと名前が一致しません。'+r.name);
  const uid=old?.id||r.id||r.name;
  if(used.has(uid))throw Error('同じ人物が複数行にあります。'+r.name);used.add(uid);
  const c=old?{...old,v2:{...old.v2,fields:{...old.v2.fields},history:old.v2.history.slice()}}:makeChar(r.name);
  if(!old){if(/^[a-zA-Z0-9_-]{1,80}$/.test(r.id)&&!(r.id in Object.prototype))c.id=r.id;c.v2=extraCharacter(c);lines.push('新規人物　'+r.name)}
  for(const [key,x] of r.fields){
   const before=c.v2.fields[key],link=profileLinks.get(key);
   if(x.value.length>30000)throw Error('設定が長すぎます。'+key);
   if(before?.status==='locked'){lines.push('固定のため維持　'+c.name+' / '+key);continue}
   const status=x.status||before?.status||'draft';
   if(!allKeys.has(key))additions.add(key);
   if(before?.value===x.value&&before.status===status)continue;
   lines.push(c.name+' / '+key+'　'+(before?.value||'（空欄）')+' → '+x.value+' ['+status+']');
   if(before)c.v2.history.unshift(createRecord(key,before.value,{memo:'設定取込前'}));
   c.v2.fields[key]={value:x.value,status};
   if(link&&x.value.length<=(link==='role'?100:20000))c[link]=x.value
  }
  if(r.tags?.trim()){const tags=[...new Set(r.tags.split(/[,、|]/).map(t=>t.trim()).filter(Boolean))];
   if(tags.length>200||tags.some(t=>t.length>200))throw Error('タグの上限を超えています。');
   if(JSON.stringify(tags)!==JSON.stringify(c.v2.tags)){lines.push(c.name+' / タグ　'+c.v2.tags.join('、')+' → '+tags.join('、'));c.v2.tags=tags}}
  if(r.favorite?.trim()){const fav=!/^(0|false|いいえ|なし|☆)$/i.test(r.favorite.trim());if(fav!==c.v2.favorite){c.v2.favorite=fav;lines.push(c.name+' / お気に入り　'+(fav?'追加':'解除'))}}
  if(Object.keys(c.v2.fields).length>500)throw Error('設定が500件を超えます。');
  plan.push({old,c})
 }
 if(state.v2.customFields.length+additions.size>100||p.characters.length+plan.filter(x=>!x.old).length>200)throw Error('人物数または独自項目数が上限を超えます。');
 return {lines,plan,apply(choices={}){
  if(project()!==p)throw Error('作品が変更されました。');
  const chosen=plan.filter((x,i)=>choices['row'+i]!=='skip');
  for(const name of additions)if(chosen.some(x=>Object.hasOwn(x.c.v2.fields,name)))state.v2.customFields.push({name,group:'profile'});
  for(const {old,c} of chosen){if(old)Object.assign(old,c);else p.characters.push(c)}
  return chosen.length
 }}
}
async function commitCastPlan(plan,choices){
 if(storageBlocked)throw Error('保存できないため取り込みを中止しました。');
 const p=project(),original=p.characters.slice(),custom=state.v2.customFields.slice();
 const worldsBefore=state.v2.worldCatalog,projectsBefore=state.projects.slice(),relationsBefore=p.relations.slice(),graphsBefore=p.v2.graphs.slice(),promptsBefore=p.v2.prompts.slice(),outputsBefore=p.v2.outputs.slice(),assetsBefore=p.v2.assets.slice();
 const oldValues=original.map(c=>({...c}));
 const busy=X('dialog');X('dialogContent').textContent='人物設定を保存しています…';
 const buttons=[...busy.querySelectorAll('button')];
 buttons.forEach(b=>b.disabled=true);
 const prevent=e=>e.preventDefault();busy.addEventListener('cancel',prevent);busy.showModal();
 try{
  if(!plan.apply(choices))return false;
  if(!await flush())throw Error('保存できなかったため変更を取り消しました。');
  return true
 }catch(e){
  original.forEach((c,i)=>Object.assign(c,oldValues[i]));p.characters=original;state.v2.customFields=custom;state.v2.worldCatalog=worldsBefore;state.projects=projectsBefore;p.relations=relationsBefore;p.v2.graphs=graphsBefore;p.v2.prompts=promptsBefore;p.v2.outputs=outputsBefore;p.v2.assets=assetsBefore;
  throw e
 }finally{
  busy.removeEventListener('cancel',prevent);buttons.forEach(b=>b.disabled=false);busy.close('cancel')
 }
}
async function importCharacters(){
 const r=await dialog('人物設定の取り込み','<p>横型CSV（1人1行）、縦型CSV、人物設定TXTに対応。IDを優先し、見つからない場合は同名の人物に反映します。空欄と固定項目は維持します。</p><label class="field">貼り付け<textarea name="text" rows="8"></textarea></label><label class="field">方法<select name="method"><option value="paste">貼り付け</option><option value="file">ファイルを選択</option></select></label>');
 if(!r)return;let src=r.text;
 if(r.method==='file'){const [f]=await filePick('.txt,.csv,text/plain,text/csv');if(!f)return;src=await f.text()}
 try{
  const plan=planCastExchange(src);
  if(!plan.lines.length){toast('反映する変更はありません');return}
  const options=plan.plan.map(({old,c},i)=>'<label class="field">'+esc(c.name)+'<select name="row'+i+'"><option value="include">'+(old?'既存の人物を更新':'新規人物として追加')+'</option><option value="skip">取り込まない</option></select></label>').join('');
  const ok=await dialog('取り込み内容を確認',options+'<p>取り込む人物の変更点を確認してください。</p><textarea readonly rows="12">'+esc(plan.lines.join('\n'))+'</textarea>');
  if(!ok)return;
  if(await commitCastPlan(plan,ok)){render();toast('人物設定を取り込みました')}
 }catch(e){toast(e.message,5000)}
}
async function importProjectFile(){const [f]=await filePick('.json,application/json');if(!f)return;try{const raw=JSON.parse(await f.text());if(raw.format!=='ichigoro-manga-project')throw Error('format');let s=normalize({projects:[raw.project],active:raw.project.id});let p=s.projects[0];if(state.projects.some(x=>x.id===p.id)){if(!await confirmDelete('同じIDの作品があります。別作品として追加しますか？'))return;p.id=id();p.name+='（取り込み）'}state.projects.push(p);state.active=p.id;cid='';chapterId='';pageId='';done('作品を読み込みました')}catch{toast('作品ファイルの形式が正しくありません')}}
async function promptForm(a={}){
 const revisions=clone(a.revisions||[]),pictures=clone(a.pictures||[]),cast=project().characters;
 const html='<label class="field">タイトル<input name="title" maxlength="300" required value="'+esc(a.title||'')+'"></label><div class="split"><label class="field">用途<select name="type">'+outputOptions(PROMPT_TYPES,a.type)+'</select></label><label class="field">評価<select name="rating">'+[0,1,2,3,4,5].map(k=>'<option '+(Number(a.rating||0)===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label></div>'+
 '<label class="field">プロンプト<textarea id="prBody" name="text" maxlength="30000" rows="7">'+esc(a.text||'')+'</textarea></label><div class="actions"><small id="prCount"></small><button type="button" id="prCopy">全文コピー</button></div>'+
 '<label class="field">版のメモ（任意）<input id="prNote" maxlength="300"></label><button type="button" id="prKeep">本文を版として残す</button><small>版と画像は「確定」でまとめて保存します。戻した本文は確定前に確認できます。</small><div class="stack" id="prHistory"></div>'+
 '<div class="split"><label class="field">AI・サービス<input name="source" maxlength="300" value="'+esc(a.source||'')+'"></label><label class="field">モデル<input name="model" maxlength="300" value="'+esc(a.model||'')+'"></label></div>'+
 '<fieldset><legend>関連人物</legend>'+cast.map((c,i)=>'<label class="row output-choice"><input type="checkbox" id="promptWho'+i+'" '+(promptMembers(a).includes(c.id)?'checked':'')+'>'+esc(c.name)+'</label>').join('')+'</fieldset>'+
 ['参考画像','生成結果'].map((label,k)=>'<fieldset><legend>'+label+'</legend><input type="file" id="prFile'+k+'" multiple accept="image/jpeg,image/png,image/webp"><div class="asset-grid" id="prPics'+k+'"></div></fieldset>').join('')+
 '<small id="prMessage" role="status"></small><label class="field">成功条件・メモ<textarea name="memo" maxlength="30000">'+esc(a.memo||'')+'</textarea></label>';
 const r=await dialog(a.id?'プロンプトを編集':'新規プロンプト',html,d=>{
  prepareMerge(d);
  const body=X('prBody'),history=X('prHistory'),msg=X('prMessage'),ok=d.querySelector('button[value=ok]');
  const count=()=>X('prCount').textContent='版'+(revisions.length+1)+' ・ '+Array.from(body.value).length+'文字';
  body.oninput=count;X('prCopy').onclick=()=>copy(body.value);
  const draw=()=>{
   count();
   history.innerHTML=revisions.map((v,i)=>'<details><summary style="padding:12px">版'+(i+1)+'　'+esc(v.note||dateLabel(v.created))+'</summary><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(v.text)+'</p><div class="actions"><button type="button" data-prcopy="'+i+'">コピー</button><button type="button" data-prrestore="'+i+'">本文に戻す</button></div></details>').reverse().join('');
   for(const e of history.querySelectorAll('[data-prcopy]'))e.onclick=()=>copy(revisions[e.dataset.prcopy].text);
   for(const e of history.querySelectorAll('[data-prrestore]'))e.onclick=()=>{const prior=revisions[e.dataset.prrestore];if(revisions.length>=100){e.textContent='100版に達したため復元できません';return}if(!e.dataset.ready){e.dataset.ready='1';e.textContent='現在の本文を版として残して戻す';return}revisions.push({text:body.value,note:'復元前の本文',created:when()});body.value=prior.text;draw();body.focus()}
  };
  X('prKeep').onclick=()=>{
   if(revisions.length>=100||!body.value.trim()){X('prCount').textContent='本文を入力してください。上限は100版です';return}
   revisions.push({text:body.value,note:X('prNote').value,created:when()});X('prNote').value='';draw()
  };draw();
  const files=[X('prFile0'),X('prFile1')],grids=[X('prPics0'),X('prPics1')];
  const show=()=>grids.forEach((grid,k)=>{
   grid.innerHTML=pictures.map((x,i)=>x.kind===k?'<div><img class="asset-preview" src="'+safeImage(x.image)+'" alt="'+esc(x.name)+'"><button type="button" data-prremove="'+i+'">外す</button></div>':'').join('');
   for(const e of grid.querySelectorAll('[data-prremove]'))e.onclick=()=>{pictures.splice(+e.dataset.prremove,1);show()}
  });show();
  const materials=materialRecords().filter(x=>x.image);
  grids.forEach((grid,kind)=>{
   const picker=document.createElement('details');
   picker.id='prLibrary'+kind;
   picker.innerHTML='<summary style="padding:12px 0;cursor:pointer">素材ライブラリから選ぶ</summary><input type="search" placeholder="素材名・カテゴリー" aria-label="素材を検索"><div style="max-height:35vh;overflow:auto">'+(materials.map((x,i)=>'<label class="row output-choice"><input type="checkbox" data-prasset="'+i+'"><img loading="lazy" style="object-fit:contain" width="44" height="52" src="'+safeImage(x.image)+'" alt="">'+esc(x.title+' ・ '+(x.category||'未分類'))+'</label>').join('')||'素材がありません')+'</div><button type="button" disabled>0件を追加</button><small role="status"></small>';
   grid.before(picker);
   const submit=picker.querySelector('button'),query=picker.querySelector('input'),boxes=[...picker.querySelectorAll('[data-prasset]')],status=picker.querySelector('small');
   const selected=()=>boxes.filter(e=>e.checked).map(e=>materials[+e.dataset.prasset]);
   picker.oninput=()=>{
    for(const box of boxes)box.parentElement.style.display=matches(query.value,box.parentElement.textContent)?'':'none';
    const n=selected().length;submit.disabled=!n;submit.textContent=n+'件を追加';status.textContent=''
   };
   submit.onclick=()=>{
    const group=selected();
    if(files.some(f=>f.disabled)){status.textContent='読み込み中です';return}if(group.length+pictures.length>30){status.textContent='画像は合計30枚までです';return}
    for(const m of group)pictures.push({kind,name:m.title,image:m.image,...(m.reference&&!m.materialId?{pendingRef:[m.owner,Number(m.id.slice(4))]}:{materialId:m.materialId||m.id})});
    for(const box of boxes)box.checked=false;
    query.value='';picker.oninput();picker.open=false;show()
   }
  });
  files.forEach((f,kind)=>f.onchange=async()=>{
   const selected=[...f.files];f.value='';
   if(pictures.length+selected.length>30){msg.textContent='画像は合計30枚までです';return}
   ok.disabled=true;files.forEach(el=>el.disabled=true);msg.textContent='読み込み中…';
   try{
    const added=[];
    for(const file of selected)added.push({kind,name:file.name.slice(0,300),image:await resizeImage(file)});
    pictures.push(...added);show();msg.textContent=''
   }catch{msg.textContent='追加できません。20MB以下のPNG、JPEG、WebPを選択してください。'}
   finally{if(f.isConnected&&d.open){ok.disabled=false;files.forEach(el=>el.disabled=false)}}
  })
 });
 return r?{...r,revisions,pictures}:null
}

async function versionForm(type,a={}){const r=await dialog('制作候補を登録','<label class="field">タイトル<input name="title" value="'+esc(a.title||VTYPE[type]+' 案')+'" required></label><label class="field">生成元・担当<input name="source" value="'+esc(a.source||'')+'" placeholder="ChatGPT・Claude・手作業など"></label><label class="field">テキスト・作画指示<textarea name="text" rows="7">'+esc(a.text||'')+'</textarea></label><label class="field">画像を'+(a.image?'更新':'添付')+'しますか<select name="attach"><option value="no">しない</option><option value="yes">画像を選ぶ</option></select></label>');if(!r)return null;let image=a.image||'';if(r.attach==='yes'){const [f]=await filePick('image/jpeg,image/png,image/webp');if(f)image=await resizeImage(f)}return createRecord(r.title||VTYPE[type],r.text,{source:r.source,type,image,memo:a.memo||''})}
async function xact(e){if(e.dataset.v2.startsWith('master'))return masterAction(e);const a=e.dataset.v2,k=e.dataset.xid,kind=e.dataset.kind,p=project(),v=p.v2,c=character(),ch=chapter(),pg=page(),pv=pg.v2,fv=c?.v2;
switch(a){
case'rosterView':rosterFilter.layout=kind;X('recentRoster').classList.toggle('cast-cards',kind==='cards');return;
case'recentCast':case'recentChange':if(!p.characters.some(c=>c.id===k))return;cid=k;routeDetail=a==='recentChange'?'history':'profile';setTab('details');return;
case'go':setTab(e.dataset.route);return;
case'detailTab':routeDetail=e.dataset.group;render();return;
case'favorite':if(fv){fv.favorite=!fv.favorite;fv.updated=when()}break;
case'tagJump':case'tagRename':case'tagDrop':{
 const tags=tagGroups(p),g=tags.get(k);if(!g)return;
 if(a==='tagJump'){
  if(g.people.length){Object.assign(rosterFilter,{tag:k,work:p.id,favorite:false});filterText='';location.hash='cast'}
  else{materialQuery=materialCategory='';Object.assign(mediaFilter,{tag:k,favorite:false,free:false});location.hash='assets'}
  return
 }
 let dest='';
 if(a==='tagRename'){
  const r=await dialog('タグ名の変更','<label class="field">新しいタグ名<input name="label" value="'+esc(k)+'" maxlength="200" required></label>',prepareMerge);
  if(!r)return;
  dest=r.label.trim().replace(/^#/,'').trim();
  if(!dest||/[,、，\n]/.test(dest))return toast('区切り文字を使わず1件ずつ入力してください');
  if(dest===k)return
 }
 const msg='「'+p.name+'」の人物 '+g.people.length+'件、素材 '+g.assets.length+'件のタグ「'+k+'」を'+(dest?'「'+dest+'」に'+(tags.has(dest)?'統合':'変更')+'しますか？':'外しますか？ 人物と素材は残ります。');
 if(!await confirmDelete(msg))return;
 const before=new Map([...g.people,...g.assets].map(x=>[x,x.tags]));
 for(const [x,labels] of before)x.tags=[...new Set(labels.map(t=>t===k?dest:t).filter(Boolean))];
 if(!await flush()){for(const [x,labels] of before)x.tags=labels;return toast('保存できず変更を取り消しました')}
 if(rosterFilter.work===p.id&&rosterFilter.tag===k)rosterFilter.tag=dest;
 render();return
}
case'tags':{const r=await ask('タグを編集','タグ（カンマ区切り）',fv.tags.join(', '));if(r!==null)fv.updated=when();if(r!==null)fv.tags=[...new Set(r.split(/[,、]/).map(s=>s.trim()).filter(Boolean))];else return;break}
case'lockGroup':if(!fv)return;for(const f of [...FIELDS[routeDetail],...state.v2.customFields.filter(x=>x.group===routeDetail).map(x=>x.name)])if(fv.fields[f]?.status==='confirmed')fv.fields[f].status='locked';break;
case'addField':{let r=await dialog('独自の設定項目','<label class="field">分類<select name="group">'+Object.keys(FIELDS).map(k=>'<option value="'+k+'" '+(routeDetail===k?'selected':'')+'>'+FNAME[k]+'</option>').join('')+'</select></label><label class="field">項目名<input name="name" required maxlength="80"></label>');if(!r||!r.name.trim()||['__proto__','constructor','prototype'].includes(r.name.trim()))return;if(!state.v2.customFields.some(x=>x.name===r.name.trim())&&!Object.values(FIELDS).flat().includes(r.name.trim()))state.v2.customFields.push({group:r.group,name:r.name.trim()});else toast('同名の項目があります');break}
case'restoreField':{
 const h=fv.history.find(x=>x.id===k);if(!h||['__proto__','constructor','prototype'].includes(h.title))return;
 const scoped=['variants','worlds'].includes(h.type),branch=scoped?fv[h.type].find(x=>x.id===h.from):null;
 if(scoped&&!branch){toast('元の派生設定が見つかりません');return}
 const fields=scoped?branch.fields:fv.fields,key=h.title;
 if(fields[key]?.status==='locked'){toast('固定を解除してから戻してください');return}
 if(!await confirmDelete((branch?.title||'基本設定')+' の「'+key+'」を以前の状態へ戻しますか？'))return;
 fv.history.unshift(createRecord(key,fields[key]?.value||'',{type:scoped?h.type:'base',source:branch?.title||'基本設定',from:branch?.id||'',memo:h.text}));
 if(scoped&&!h.text)delete fields[key];else fields[key]={value:h.text,status:'draft'};
 if(!scoped){const link=profileLinks.get(key);if(link)c[link]=h.text.slice(0,link==='role'?100:20000)}
 break}
case'copyCharToProject':{let targets=state.projects.filter(x=>x.id!==p.id);if(!targets.length){toast('先に別作品を作成してください');return}let r=await dialog('別作品へ人物をコピー','<label class="field">コピー先<select name="target">'+targets.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+'</option>').join('')+'</select></label>');if(!r)return;const target=state.projects.find(x=>x.id===r.target);const z=clone(c);z.id=id();target.characters.push(z);toast('別作品にコピーしました');break}
case'charZip':download(fileName(c.name)+'.zip',zipStore({'character.json':JSON.stringify(c),'character.md':castFull(c)}),'application/zip');return;
case'arcEdit':{
 const arc=v.arcs.find(x=>x.id===k);
 if(!arc&&v.arcs.length>=200){toast('章の上限です');return}
 const r=await dialog(arc?'章名を編集':'章を追加','<label class="field">章の名前<input required maxlength="300" name="title" value="'+esc(arc?.title||'')+'"></label>');
 if(!r?.title.trim())return;
 if(arc)arc.title=r.title.trim();else v.arcs.push(createRecord(r.title.trim()));break
}
case'arcRemove':{
 const i=v.arcs.findIndex(x=>x.id===k);
 if(i<0||!await confirmDelete('章「'+v.arcs[i].title+'」を削除しますか？ 話と原稿は残り、章なしに移ります。'))return;
 v.arcs.splice(i,1);for(const t of p.chapters)if(t.v2.arcId===k)t.v2.arcId='';break
}
case'arcUp':case'arcDown':{
 const i=v.arcs.findIndex(x=>x.id===k),j=i+(a==='arcUp'?-1:1);
 if(i<0||!v.arcs[j])return;
 [v.arcs[i],v.arcs[j]]=[v.arcs[j],v.arcs[i]];break
}
case'episodeSize':{
 const t=p.chapters.find(x=>x.id===k),i=p.chapters.indexOf(t);
 if(!t&&p.chapters.length>=200){toast('話数の上限です');return}
 const num=t?episodeNumber(t,i):Math.max(0,...p.chapters.map(episodeNumber))+1;
 const max=Math.max(200,t?.pages.length||0);
 const r=await dialog(t?'話の設定':'話を追加','<label class="field">第何話<input name="number" type="number" min="0" step="1" required value="'+num+'"></label><label class="field">タイトル<input name="title" maxlength="200" value="'+esc(t?.title||'')+'"></label><label class="field">ページ数<input name="pages" type="number" min="1" max="'+max+'" step="1" required value="'+(t?.pages.length||4)+'"></label><div class="actions">'+[4,6,8].map(n=>'<button type="button" class="secondary" data-pages="'+n+'">'+n+'ページ</button>').join('')+'</div><p>減らせるのは末尾の白紙のみです。</p><p id="episodeError" role="alert"></p>',d=>{
  const number=d.querySelector('[name=number]'),pages=d.querySelector('[name=pages]'),ok=d.querySelector('button[value=ok]');
  const validate=()=>{
   const n=number.valueAsNumber,count=pages.valueAsNumber;
   const msg=!Number.isSafeInteger(n)||n<0?'話数は0以上の整数です。':p.chapters.some((c,j)=>t!==c&&episodeNumber(c,j)===n)?'第'+n+'話はすでにあります。':!Number.isInteger(count)||count<1||count>max?'ページ数は1〜'+max+'です。':t&&count<t.pages.length?blockedReduction(p,t,count):'';
   X('episodeError').textContent=msg;ok.disabled=!!msg
  };
  number.oninput=pages.oninput=validate;
  for(const b of d.querySelectorAll('[data-pages]'))b.onclick=()=>{pages.value=b.dataset.pages;validate()};
  d.addEventListener('close',()=>{ok.disabled=false},{once:true});validate()
 });
 if(!r)return;
 const n=Number(r.number),count=Number(r.pages);
 if(!Number.isSafeInteger(n)||n<0||!Number.isInteger(count)||count<1||count>max||p.chapters.some((c,j)=>t!==c&&episodeNumber(c,j)===n))return;
 if(t&&count<t.pages.length&&blockedReduction(p,t,count))return;
 const item=t||makeChapter();
 p.chapters.forEach((c,j)=>c.v2.episodeNumber=episodeNumber(c,j));
 if(!t){item.v2=extraChapter(item);p.chapters.push(item)}
 item.v2.episodeNumber=n;
 item.title=!r.title.trim()||r.title.trim()==='第'+num+'話'?'第'+n+'話':r.title.trim();
 if(count!==item.pages.length)item.v2.published=false;
 if(count<item.pages.length)item.pages.splice(count);
 while(item.pages.length<count)item.pages.push(makePage((item.pages.length+1)+'ページ'));
 hydrate();p.chapters.sort((a,b)=>a.v2.episodeNumber-b.v2.episodeNumber);
 if(!t||chapterId===item.id&&!item.pages.some(pg=>pg.id===pageId)){
  chapterId=item.id;pageId=item.pages[0].id;panelIndex=0;figureId='';undoBoard=[]
 }
 break
}
case'episodeCast':{
 const t=p.chapters.find(x=>x.id===k);if(!t)return;
 if(!p.characters.length){toast('先に人物を登録してください');return}
 const v=t.v2;
 const r=await dialog(t.title+'の登場人物','<p>出演する人物を選びます。役どころはこの話だけに適用します。</p>'+p.characters.map((c,i)=>'<div class="candidate"><label class="row"><input type="checkbox" id="inCast'+i+'" '+(v.characters.includes(c.id)?'checked':'')+'>'+esc(c.name)+'</label><label class="field">この話の役どころ<input name="role'+i+'" maxlength="300" value="'+esc(v.roles?.find(x=>x.characterId===c.id)?.text||'')+'" placeholder="'+esc(c.role||'任意')+'"></label></div>').join(''));
 if(!r)return;
 v.roles=p.characters.flatMap((c,i)=>X('inCast'+i).checked?[createRecord(c.name,r['role'+i],{characterId:c.id})]:[]);
 v.characters=v.roles.map(x=>x.characterId);break
}
case'outlineView':{
 const item=p.chapters.find(t=>t.id===k);
 if(item?.v2.outlineImage)showEpisodePicture(item);
 return
}
case'outlineUpload':case'outlineDetach':{
 const target=p.chapters.find(t=>t.id===k);if(!target)return;
 const z=target.v2;
 if(a==='outlineDetach'){
  if(!await confirmDelete('この話の代表画像を外しますか？ 原稿の画像は残ります。'))return;
  z.outlineImage=''
 }else{
  const [f]=await filePick('image/png,image/jpeg,image/webp');if(!f)return;
  try{z.outlineImage=await resizeImage(f)}catch{toast('20MB以内のPNG・JPEG・WebPを選んでください');return}
 }
 break
}
case'outlineToggle':outlineArt=!outlineArt;render();return;
case'outlineOpen':case'outlineEdit':{
 const target=p.chapters.find(t=>t.id===k);if(!target)return;
 if(a==='outlineOpen'){
  chapterId=k;pageId=target.pages[0].id;panelIndex=0;figureId='';undoBoard=[];location.hash='story';return
 }
 const z=target.v2,r=await dialog(target.title,'<label class="field">章<select name="arcId"><option value="">章なし</option>'+v.arcs.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===z.arcId?'selected':'')+'>'+esc(x.title)+'</option>').join('')+'</select></label><label class="field">あらすじ<textarea maxlength="30000" name="synopsis">'+esc(z.synopsis)+'</textarea></label><label class="row"><input type="checkbox" id="episodePeak" '+(z.climax?'checked':'')+'>この話は山場</label>');
 if(!r)return;
 Object.assign(z,r,{climax:X('episodePeak').checked});break
}
case'switchRule':{
 if(!['rules','sharedRules'].includes(kind))return;
 const rule=getRecords(kind).find(x=>x.id===k);if(!rule)return;
 rule.enabled=rule.enabled===false;break
}
case'timeEarlier':case'timeLater':{
 const rows=v.timeline,i=rows.findIndex(z=>z.id===k),j=i+(a==='timeEarlier'?-1:1);
 if(i<0||!rows[j])return;
 [rows[i],rows[j]]=[rows[j],rows[i]];break
}
case'addRecord':case'editRecord':{let arr=getRecords(kind);if(!arr)return;let old=arr.find(x=>x.id===k);
 if(['rules','sharedRules'].includes(kind)){
  if(!old&&arr.length>=300){toast('登録上限です');return}
  const r=await editRule(old,kind==='sharedRules');if(!r||!r.title.trim()||!r.text.trim())return;
  if(old)Object.assign(old,r);else arr.push(createRecord(r.title,r.text,r));break
 }
 if(kind==='life'){
  const others=p.characters.filter(x=>x.id!==c.id);
  const types=['幼少期','学生時代','家族との出来事','出会い','別れ','挫折','成功体験','人格形成','現在の生活','将来の予定','その他'];
  const r=await dialog('人生の出来事','<label class="field">出来事<input name="title" maxlength="300" required value="'+esc(old?.title||'')+'"></label><label class="field">時期<input name="date" maxlength="100" value="'+esc(old?.date||'')+'"></label><label class="field">種類<input name="status" maxlength="50" list="lifeTypes" value="'+esc(old?.status||'')+'"></label><datalist id="lifeTypes">'+types.map(x=>'<option value="'+x+'"></option>').join('')+'</datalist><label class="field">内容<textarea name="text" maxlength="30000">'+esc(old?.text||'')+'</textarea></label><fieldset><legend>関連人物</legend>'+others.map((x,i)=>'<label class="row"><input type="checkbox" data-life="'+i+'" '+(old?.tags?.includes(x.id)?'checked':'')+'>'+esc(x.name)+'</label>').join('')+'</fieldset>');
  if(!r?.title.trim())return;
  r.tags=[...document.querySelectorAll('dialog [data-life]:checked')].map(el=>others[+el.dataset.life].id);
  if(old)Object.assign(old,r);else if(arr.length<300)arr.push(createRecord(r.title,r.text,r));else toast('年表の登録上限です');break
 }
 if(!old&&['foreshadow','timeline'].includes(kind)&&arr.length>=300){toast('登録上限です');return}
 let r=['foreshadow','timeline'].includes(kind)?await editStoryNote(kind,old):await recordDialog(old?'記録を編集':'記録を追加',old||{},true,['foreshadow','timeline'].includes(kind));if(!r||!r.title.trim())return;if(old)Object.assign(old,r);else arr.push(createRecord(r.title,r.text,r));break}
case'inboxTrash':{
 const row=v.inbox.find(x=>x.id===k);
 if(!row||!await confirmDelete('この回答をごみ箱へ移しますか？ 登録済みの候補は残ります。'))return;
 const before=state.v2.trash.slice(),items=v.inbox;
 archive('record:inbox',row.title,{record:row});v.inbox=items.filter(x=>x!==row);
 if(!await flush()){state.v2.trash=before;v.inbox=items;return toast('ごみ箱への移動を取り消しました')}
 render();return
}
case'trashRecord':{const arr=getRecords(kind),x=arr?.find(r=>r.id===k);if(!x||!await confirmDelete(x.title+' をごみ箱へ移しますか？'))return;archive('record:'+kind,x.title,{record:x,characterId:c?.id||''});arr.splice(arr.indexOf(x),1);break}
case'copyRecord':{const x=getRecords(kind)?.find(r=>r.id===k);if(x&&await copy(x.text)&&kind==='requests'&&Object.hasOwn(briefTypes,x.type)&&!Object.values(reviewKinds).includes(x.type)){x.sentText=x.text;x.sentAt=when();x.status='コピー済み';await flush();render()}return}
case'outputBack':setTab('assets');return;
case'outputEdit':try{await editOutput(v.outputs.find(x=>x.id===k))}catch(err){toast('添付の読み込みに失敗しました')}return;
case'outputFile':case'outputCover':case'outputTrash':{
 const item=v.outputs.find(x=>x.id===k);if(!item)return;
 if(a==='outputTrash'){
  if(!await confirmDelete('成果物をごみ箱に移しますか？ 素材庫の画像は残ります。'))return;
  archive('record:outputs',item.title,{record:item});v.outputs.splice(v.outputs.indexOf(item),1);break
 }
 const f=item.files[+kind];if(!f)return;
 if(a==='outputCover'){item.files.splice(+kind,1);item.files.unshift(f);break}
 download(f.name.replace(/[\\/:*?"<>|]/g,'_'),new Blob([Uint8Array.from(atob(f.bytes),c=>c.charCodeAt(0))],{type:'application/octet-stream'}));return
}
case'addAsset':await addMaterials();return;
case'viewAsset':case'editAsset':await editMaterial(findMat(e));return;
case'downloadAsset':{let a=findMat(e);if(a?.files?.length){const f=a.files[0];download(fileName(f.name.replace(/\.[^.]+$/,''))+(/\.(txt|pdf|zip|psd|clip)$/i.exec(f.name)?.[0]||'.bin'),new Blob([Uint8Array.from(atob(f.bytes),x=>x.charCodeAt(0))],{type:'application/octet-stream'}));return}if(a?.image){const raw=a.image.split(',')[1];if(raw)download(fileName(a.title)+'.'+imageExt(a.image),new Blob([Uint8Array.from(atob(raw),x=>x.charCodeAt(0))],{type:a.image.split(';')[0].slice(5)}))}return}

case'deleteAsset':{let a=findMat(e);if(!a||!await confirmDelete('素材をごみ箱へ移しますか？'))return;const arr=e.dataset.owner==='project'?v.assets:p.characters.find(c=>c.id===e.dataset.owner)?.v2.materials;let target=arr?.find(x=>x.id===a.id);if(target){archive('record:'+(e.dataset.owner==='project'?'assets':'materials'),a.title,{record:target,characterId:e.dataset.owner});arr.splice(arr.indexOf(target),1)}break}
case'freshPrompt':case'clonePrompt':{
 const src=v.prompts.find(x=>x.id===k);if(!src)return;
 if(v.prompts.length>=1000){toast('プロンプトは1000件までです');return}
 const stamp=when(),fresh=e.dataset.v2==='freshPrompt';
 v.prompts.push({...clone(src),...(fresh?{revisions:[]}:{}),id:id(),created:stamp,updated:stamp,title:src.title.slice(0,290)+(fresh?'（コピー）':'（複製）')});break}
case'addPrompt':case'editPrompt':{let old=v.prompts.find(x=>x.id===k),r=await promptForm(old||{});if(!r||!r.title.trim())return;if(!old&&v.prompts.length>=1000){toast('プロンプトは1000件までです');return}
savePictureLinks(p,r,old);r.links=p.characters.filter((c,i)=>X('promptWho'+i).checked).map(c=>c.id);r.characterId=r.links[0]||'';r.updated=when();r.rating=Number(r.rating);if(old)Object.assign(old,r);else v.prompts.push(createRecord(r.title,r.text,r));break}
case'copyDossier':await copy(X('dossierPreview').value);return;
case'mdDossier':{const i=X('briefFormat').selectedIndex;download(fileName(p.name)+'_制作資料.'+['md','txt','json'][i],X('dossierPreview').value,['text/markdown','text/plain','application/json'][i])};return;
case'zipDossier':download(fileName(p.name)+'_制作資料.zip',briefBundle(),'application/zip');return;
case'wideCsv':try{
 const badColors=castSelection().filter(c=>{const val=c.v2.fields['イメージカラー']?.value;return val&&!/^#[0-9a-f]{6}$/i.test(val)});
 if(badColors.length&&!await dialog('イメージカラーの確認','<p>'+esc(badColors.map(c=>c.name).join('、'))+' の色は6桁のカラーコードではありません。元の文字列で出力しますが、読み込み先で空欄になる場合があります。続けますか？</p>'))return;
 download(fileName(p.name)+'_人物一覧.csv',wideCastCsv(),'text/csv')}catch(err){toast(err.message)}return;
case'csvCast':download(fileName(p.name)+'_人物.csv',csvChars(),'text/csv');return;
case'textCast':download(fileName(p.name)+'_人物.txt',p.characters.map(c=>'人物名：'+c.name+'\n'+Object.entries(c.v2.fields).filter(([,x])=>x.value).map(([k,x])=>k+'：'+x.value).join('\n')).join('\n\n'),'text/plain');return;
case'importCast':await importCharacters();return;
case'addGraph':case'editGraph':{let g=v.graphs.find(x=>x.id===activeGraph);let r=await dialog(a==='addGraph'?'新しい相関図':'相関図を編集','<label class="field">図名<input name="title" value="'+esc(a==='editGraph'?g?.title||'':'')+'" required></label><p class="muted">表示する人物（全員にする場合は全て選択）</p>'+p.characters.map(c=>'<label class="row"><input type="checkbox" data-graph-member="'+esc(c.id)+'" '+(a==='addGraph'||!g?.members.length||g.members.includes(c.id)?'checked':'')+'> '+esc(c.name)+'</label>').join(''),d=>{d.addEventListener('close',()=>{}, {once:true})});if(!r)return;const members=[...$('#dialog').querySelectorAll('[data-graph-member]:checked')].map(x=>x.dataset.graphMember);if(!members.length&&p.characters.length){toast('人物を1人以上選択してください');return}if(a==='addGraph'){let z={id:id(),title:r.title,members,positions:{}};v.graphs.push(z);activeGraph=z.id}else{g.title=r.title;g.members=members}break}
case'graphPNG':X('xGraph')?.toBlob(b=>{if(b)download(fileName(p.name)+'_人物相関図.png',b,'image/png')});return;
case'graphAddRel':case'graphEditRel':case'graphReverse':await editDirection(p.relations.find(r=>r.id===k),a==='graphReverse',k);return;
case'relationHistory':{const h=p.relations.find(x=>x.id===k)?.history||[];await dialog('関係の履歴',h.map(x=>cardRecord(x)).join('')||'<p>履歴はまだありません。</p>');return}
case'graphDeleteRel':p.relations=p.relations.filter(x=>x.id!==k);break;
case'shelfBackup':case'shelfRename':case'shelfArt':case'shelfTrash':{
 const z=state.projects.find(x=>x.id===k);if(!z)return;
 if(a==='shelfBackup')return download(fileName(z.name)+'.json',JSON.stringify(projectPack(z)),'application/json');
 if(a==='shelfRename'){
  const old=z.name,n=await ask('作品名を変更','作品名',old);
  if(!n||n===old)return;
  if(n.length>150)return toast('作品名は150字以内で入力してください');
  z.name=n;
  if(!await flush()){z.name=old;return toast('保存できず変更を取り消しました')}
  render();return
 }
 if(a==='shelfArt'){
  const r=await dialog('作画用に書き出す','<p>「'+esc(z.name)+'」の選んだ話を開いて画像を選択します。</p><label class="field">話<select name="chapter">'+z.chapters.map((ch,i)=>'<option value="'+i+'">'+esc(ch.title)+'（'+ch.pages.length+'ページ）</option>').join('')+'</select></label>');
  if(!r)return;
  const target=z.chapters[+r.chapter];if(!target)return;
  if(target.pages.length>40)return toast('一括書き出しは40ページまでです。ページごとに保存してください。');
  masterSelect(z);chapterId=target.id;pageId=target.pages[0].id;syncSelection();render();return guideExport(true)
 }
 if(!await confirmDelete('「'+z.name+'」とその全ページをごみ箱へ移しますか？'))return;
 const projects=state.projects,active=state.active,trash=state.v2.trash.slice();
 archive('project',z.name,z,z.id);
 state.projects=projects.filter(x=>x!==z);
 if(!state.projects.length){const blank=makeProject();blank.v2=extraProject(blank);state.projects=[blank];hydrate()}
 if(active===k)state.active=state.projects[0].id;
 if(!await flush()){Object.assign(state,{projects,active});state.v2.trash=trash;return toast('ごみ箱への移動を取り消しました')}
 if(active===k)masterSelect(project());else render();
 return
}
case'shelfMode':workView=kind;render();return;
case'shelfOpen':{
 const z=state.projects.find(t=>t.id===k);if(!z)return;
 masterSelect(z);location.hash='project';return
}
case'coverClear':if(!await confirmDelete('作品の表紙を外しますか？ 原稿の画像は残ります。'))return;v.cover='';break;
case'coverUpload':{let [f]=await filePick('image/png,image/jpeg,image/webp');if(!f)return;v.cover=await resizeImage(f);break}
case'projectExport':download(fileName(p.name)+'.json',JSON.stringify(projectPack(p)),'application/json');return;
case'projectImport':await importProjectFile();return;
case'consistency':await inspectWork();return;
case'reviewDraft':await reviewDraft(kind,k);return;

case'drawMode':if(pv.finish)pv.finish=kind;else v.finish=kind;break;
case'drawScope':pv.finish=pv.finish?'':v.finish||'mono';break;
case'drawToggle':{const s=new Set(pv.drawSkip);if(!s.delete(kind))s.add(kind);pv.drawSkip=[...s];break}
case'drawAdd':{const refs=pv.drawRefs||=[];if(refs.length>=10)return toast('参考画像は10枚までです');const fs=await filePick('image/png,image/jpeg,image/webp',true);if(!fs.length)return;if(refs.length+fs.length>10)return toast('参考画像は合計10枚までです');const added=[];for(const f of fs)added.push(createRecord('参考画像','',{image:await resizeImage(f)}));refs.push(...added);break}
case'drawMemo':{const r=pv.drawRefs.find(x=>x.id===k),q=await dialog('参考画像のメモ','<textarea name="memo" maxlength="1000">'+esc(r.text)+'</textarea>');if(!q)return;r.text=q.memo;break}
case'drawRemove':if(!await confirmDelete('この参考画像とメモを外しますか？'))return;pv.drawRefs=pv.drawRefs.filter(x=>x.id!==k);break;
case'drawCopy':{const body=drawingPacket().body;return body?copy(body):toast('文章がありません')}
case'drawShare':case'drawSave':case'drawZip':{
 const d=drawingPacket(),files=drawingFiles(d);
 if(a==='drawSave'){const f=files[+kind];return download(f.name,f)}
 if(a==='drawShare'){
  if(!files.length)return toast('画像がありません');
  if(!navigator.canShare?.({files}))return toast('この端末では画像保存かZIP保存をご利用ください');
  try{await navigator.share({files})}catch(e){if(e.name!=='AbortError')toast('画像を共有できませんでした')}return
 }
 if(!files.length&&!d.body)return toast('書き出す項目を選んでください');
 const pack={};if(d.body)pack['指示.txt']=utf8.encode(d.body);
 for(const f of files)pack[f.name]=new Uint8Array(await f.arrayBuffer());
 return download(fileName(p.name+'_'+d.label)+'_作画.zip',zipStore(pack),'application/zip')
}
case'verType':verType=kind;render();return;
case'compareLines':case'composeLines':await composeScript(a==='composeLines');return;
case'localBlocking':await startBlockingDraft(p,ch,pg);return;
case'askBlocking':await composeBrief(null,true);return;
case'editOfficial':case'restoreOfficial':case'editionDiff':await updateEdition(pg,a,k);return;
case'addVersion':case'revVersion':{const old=pv.versions.find(x=>x.id===k);let z=await versionForm(verType,old||{});if(!z)return;pv.versions.unshift(z);break}
case'adoptVersion':{const z=pv.versions.find(x=>x.id===k);if(!z)return;if(pv.adopted[z.type]&&pv.adopted[z.type]!==z.id&&!await confirmDelete('正式版をこの候補に更新しますか？ 以前の版は履歴に残ります。'))return;recordAdoption(pg,ch,z.type,z.id,'正式採用');if(z.type==='text')pg.dialogue=z.text;if(z.type==='plot')pg.summary=z.text;break}
case'unadopt':recordAdoption(pg,ch,verType,'','採用解除');break;
case'copyVersion':{let z=pv.versions.find(x=>x.id===k);if(z)copy(z.text);return}
case'exportVersion':{let z=pv.versions.find(x=>x.id===k);if(z){if(z.image)download(fileName(z.title)+'.'+imageExt(z.image),new Blob([Uint8Array.from(atob(z.image.split(',')[1]),x=>x.charCodeAt(0))],{type:z.image.split(';')[0].slice(5)}));else download(fileName(z.title)+'.md',z.text,'text/markdown')}return}
case'versionMemo':{let z=pv.versions.find(x=>x.id===k);if(!z)return;let r=await dialog('版のメモ','<label class="field">メモ<textarea name="memo">'+esc(z.memo||'')+'</textarea></label>');if(!r)return;z.memo=r.memo;break}
case'deleteVersion':{let x=pv.versions.find(x=>x.id===k);if(!x||!await confirmDelete('版をごみ箱へ移しますか？'))return;archive('version',x.title,{record:x,pageId:pg.id},p.id,ch.id);if(pv.adopted[x.type]===k)recordAdoption(pg,ch,x.type,'','採用版を削除');pv.versions=pv.versions.filter(x=>x.id!==k);break}
case'scriptVersion':pv.versions.unshift(createRecord(pg.title+' 脚本',pg.dialogue,{type:'text',source:'現在の脚本'}));verType='text';break;
case'boardVersion':{const cv=document.createElement('canvas');cv.width=PW;cv.height=PH;drawPaper(cv,false);pv.versions.unshift(createRecord(pg.title+' ネーム',buildPrompt(),{type:'image',source:'ネーム工房',image:cv.toDataURL('image/jpeg',.85)}));verType='image';break}
case'publishPage':if(!pv.publish&&!pv.adopted.final){toast('完成原稿を採用してから公開済みにしてください');return}pv.publish=!pv.publish;break;
case'inboxFilter':inboxFilter=kind;render();return;
case'reviewOpen':await showReview(v.inbox.find(z=>z.id===k));return;
case'fileTargets':return fileTargets(k);
case'inboxRead':{
 const row=v.inbox.find(r=>r.id===k);if(!row)return;
 await dialog('回答の全文','<small>'+esc(row.source||'貼り付け')+' ・ '+esc(dateLabel(row.created))+'</small><div id="answerFull" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:58vh;overflow:auto;user-select:text">'+esc(row.text)+'</div>',prepareMerge);return
}
case'inboxClipboard':case'inboxPaste':{
 let r,warning='';
 if(a==='inboxClipboard'){
  e.disabled=true;
  try{
   const text=await navigator.clipboard.readText();
   if(text.trim())r={text,title:'',source:''};else warning='コピーした文字がありません。'
  }catch{warning='コピーした内容を読み取れません。原文欄に貼り付けてください。'}
  finally{e.disabled=false}
  if(!e.isConnected||project()!==p)return
 }
 if(!r)r=await dialog('AIの回答を受信',(warning?'<p>'+warning+'</p>':'')+'<label class="field">タイトル<input name="title" placeholder="AIの回答"></label><label class="field">生成AI・モデル<input name="source"></label><label class="field">原文<textarea name="text" rows="10" required></textarea></label>');
 if(!r||!r.text.trim()||project()!==p)return;
 const rows=receiveBlocks(r.text,r.title,r.source);
 if(!rows.length||rows.length+v.inbox.length>1000)return toast('1件3万字、合計1000件までです');
 v.inbox.unshift(...rows);
 if(!await flush()){v.inbox=v.inbox.filter(x=>!rows.includes(x));return toast('保存できず受信を取り消しました')}
 inboxFilter='pending';render();toast(rows.length+'件を確認待ちに追加しました');return
}
case'inboxFiles':case'libraryFiles':{const fs=await filePick('.md,.txt,.json,text/plain,text/markdown,application/json',true);let arr=a==='inboxFiles'?v.inbox:libWork==='_loose'?state.v2.looseDocs:libWork?state.projects.find(x=>x.id===libWork)?.v2.library:v.library;
 if(!arr||!fs.length)return;
 if(fs.length>100||arr.length+fs.length>1000)return toast('一度に100件、保存先に合計1000件までです');
 const incoming=[];
 for(const f of fs){
  if(f.size>2*1024*1024)return toast('2MBを超えるファイルがあるため取り込みを中止しました');
  const body=await f.text();
  if(body.length>30000)return toast('3万字を超えるファイルがあります。分割して取り込んでください');
  if(a==='inboxFiles'){const rows=receiveBlocks(body,f.name,'ファイル');if(!rows.length||arr.length+incoming.length+rows.length>1000)return toast('原文の件数を確認してください');incoming.push(...rows)}else incoming.push(createRecord(f.name,body,{status:'未整理',source:'ファイル'}))
 }
 arr.unshift(...incoming);if(a==='libraryFiles'){libPage=0;libOrder=libraryQuery=libraryFilter=''}break}
case'inboxTemplate':await copy('以下の作品・話・ページの案を提示してください。\n作品：'+p.name+'\n話：'+ch.title+'\nページ：'+pg.title+'\n種類：ストーリー／テキストネーム／画像ネーム構成／完成原稿\n案は候補として扱い、正式版を自動更新しない。');return;
case'inboxAssign':{let x=v.inbox.find(x=>x.id===k);if(!x)return;let r=await dialog('候補へ振り分け','<label class="field">対象ページ<select name="pageId">'+p.chapters.flatMap(ch=>ch.pages.map(pg=>'<option value="'+esc(pg.id)+'" '+(pg.id===pageId?'selected':'')+'>'+esc(ch.title+' / '+pg.title)+'</option>')).join('')+'</select></label><label class="field">種類<select name="type">'+Object.entries(VTYPE).map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'</select></label>');if(!r)return;let t=p.chapters.flatMap(ch=>ch.pages).find(pg=>pg.id===r.pageId);if(!t)return;const parent=p.chapters.find(z=>z.pages.includes(t)),list=r.type==='plot'?parent.v2.plot:t.v2.versions,body=routingHeader(x.text).text||x.text;if(list.length>=(r.type==='plot'?300:1000)||list.some(y=>y.type===r.type&&y.text===body))return toast('候補の重複や上限を確認してください');const item=createRecord(x.title,body,{source:x.source,type:r.type,from:x.id});list.unshift(item);x.status='registered';x.type=r.type;x.pageId=r.type==='plot'?'':t.id;x.chapterId=parent.id;x.to=item.id;break}
case'libAdd':case'libEdit':case'libSorted':{
 const listFor=key=>key==='_loose'?state.v2.looseDocs:state.projects.find(x=>x.id===key)?.v2.library;
 const arr=listFor(kind),old=arr?.find(x=>x.id===k);if(!arr||a!=='libAdd'&&!old)return;
 if(a==='libSorted'){old.status=old.status==='整理済み'?'未整理':'整理済み';await flush();render();return}
 const result=await dialog('資料を整理','<label class="field">題名（省略時は本文の先頭行）<input name="title" maxlength="300" value="'+esc(old?.title)+'"></label><label class="field">作品<select name="owner">'+[{id:'_loose',name:'作品未定'},...state.projects].map(x=>'<option value="'+esc(x.id)+'" '+(kind===x.id?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label><label class="field">作成者・AI名<input name="source" maxlength="300" value="'+esc(old?.source)+'"></label><label class="field">本文<textarea required name="text" maxlength="30000" rows="7">'+esc(old?.text)+'</textarea></label><label class="field">メモ<textarea name="memo" maxlength="30000">'+esc(old?.memo)+'</textarea></label>'+
 '<label class="field">保存先<select name="status"><option>未整理</option><option '+(old?.status==='整理済み'?'selected':'')+'>整理済み</option><option value="pending">選択した作品の受信箱に戻す</option></select></label>',prepareMerge);
 if(!result||!result.text.trim())return;
 const {owner,...fields}=result,target=state.projects.find(x=>x.id===owner);
 const inbox=fields.status==='pending',dest=inbox?target?.v2.inbox:listFor(owner);
 if(!dest)return toast('受信箱に入れる作品を選択してください');
 const existing=inbox&&old?.from&&dest.find(x=>x.id===old.from);
 if(dest!==arr&&!existing&&dest.length>=1000||!old&&dest.length>=1000)return toast('保存先が上限です');
 fields.title=fields.title.trim()||fields.text.trim().split(/\r?\n/)[0].slice(0,300);
 const doc=old||createRecord();Object.assign(doc,fields);
 if(old&&arr!==dest)arr.splice(arr.indexOf(doc),1);
 if(existing)Object.assign(existing,fields);
 else if(!old||arr!==dest)dest.unshift(doc);
 libWork=owner;libOrder='';libPage=0;libraryFilter='';libraryQuery='';
 if(await flush()){if(inbox&&target===project()){inboxFilter='pending';location.hash='inbox'}render();toast(inbox?'受信箱に移しました':'資料を保存しました')}else render();return
}
case'inboxReference':{let x=v.inbox.find(x=>x.id===k);if(!x)return;if(v.library.some(y=>y.from===x.id))return toast('資料に登録済みです');if(v.library.length>=1000)return toast('資料の上限です');v.library.unshift(createRecord(x.title,x.text,{source:x.source,status:'未整理',from:x.id}));x.status='reference';break}
case'inboxArchive':{let x=v.inbox.find(x=>x.id===k);if(x)x.status=x.status==='archived'?'pending':'archived';break}
case'requestNew':return composeBrief();
case'briefAnswer':return answerBrief(v.requests.find(x=>x.id===k));
case'briefSent':{const r=v.requests.find(x=>x.id===k);if(r?.sentText)await dialog('前回の受け渡し文','<p>'+esc(dateLabel(r.sentAt))+' ・ 外部への送信を示すものではありません。</p><textarea readonly rows="14">'+esc(r.sentText)+'</textarea>');return}
case'briefEdit':{const old=v.requests.find(x=>x.id===k);if(old&&Object.hasOwn(briefTypes,old.type))return composeBrief(old);return}
case'requestLegacy':{let r=await dialog('新規AI制作依頼','<label class="field">依頼内容<select name="kind"><option>ストーリー案</option><option>テキストネーム</option><option>画像ネームのプロンプト</option><option>コマ割り案</option><option>作画依頼</option><option>整合性レビュー</option><option>修正指示</option></select></label><label class="field">追加の指示<textarea name="task" rows="5"></textarea></label>');if(!r)return;const body=requestText(r.kind,r.task);const ok=await dialog('依頼の全文を確認','<textarea readonly rows="14">'+esc(body)+'</textarea>');if(!ok)return;v.requests.unshift(createRecord(r.kind,body,{type:r.kind,status:'作成済み'}));break}
case'requestMD':{let x=v.requests.find(x=>x.id===k);if(x)download(fileName(x.title)+'.md',x.text,'text/markdown');return}
case'zipBackup':saveZip();return;
case'zipRestore':{let [f]=await filePick('.zip,.json');if(!f)return;try{let next=await readBackup(f);if(!await confirmDelete(next.projects.length+'作品で端末データを置き換えますか？ 現在のZIPバックアップを推奨します。'))return;storageBlocked=false;state=next;cid='';chapterId='';pageId='';panelIndex=0;figureId='';undoBoard=[];await flush();render();toast('バックアップを復元しました')}catch(err){toast('復元に失敗しました。当工房のバックアップ形式を選んでください。')}return}
case'inspectMedia':{
 e.disabled=true;let result;
 try{result=await inspectMedia(p)}finally{e.disabled=false}
 if(p!==project()||!e.isConnected)return;
 const {changes,broken,count}=result;
 const labels=list=>list.slice(0,20).map(x=>'<li>'+esc(x)+'</li>').join('')+(list.length>20?'<li>ほか '+(list.length-20)+'件</li>':'');
 const r=await dialog('素材と参照画像の点検','<p>'+esc(p.name)+' ・ 画像 '+count+'種類</p><p>リンク切れ '+changes.length+'項目 ／ 読めない画像 '+broken.length+'件</p>'+(broken.length?'<p>画像は削除しません。元画像を再登録してください。</p><ul>'+labels(broken)+'</ul>':'')+(changes.length?'<ul>'+labels(changes.map(x=>x.title+'（'+({links:'関連人物',official:'公式資料',promptIds:'プロンプト',characterId:'人物',sharedAsset:'共有素材'})[x.key]+'）'))+'</ul><label><input type="checkbox" id="repairMedia"> 消えたリンク先への関連付けだけを外す。ごみ箱から戻す場合は先に復元してください。</label>':broken.length?'':'<p>問題は見つかりませんでした。</p>'));
 if(!r||!changes.length||!X('repairMedia').checked||!await confirmDelete('無効な関連付けを外しますか？ 素材と画像はすべて残ります。'))return;
 if(project()!==p||changes.some(x=>x.a[x.key]!==x.old))return toast('もう一度点検してください');
 for(const x of changes)x.a[x.key]=x.value;
 if(!await flush()){for(const x of changes)x.a[x.key]=x.old;return toast('保存できず変更を取り消しました')}
 render();toast('関連付けを修復しました');return
}
case'storageCheck':{let n=new Blob([JSON.stringify(state)]).size;let est=await navigator.storage?.estimate?.();await dialog('保存領域の点検','<p>作品データ：約 '+(n/1024/1024).toFixed(2)+' MB</p><p>ブラウザの使用量：'+(est?.usage!==undefined?(est.usage/1024/1024).toFixed(2)+' MB':'不明')+'</p><p>作品：'+state.projects.length+' 件</p><p>保存形式：'+(db?'IndexedDB':'localStorage')+'</p>');return}
case'persistStorage':{let ok=await navigator.storage?.persist?.();toast(ok?'永続保存が許可されました':'ブラウザから永続保存が許可されませんでした。ZIPで保管してください。');return}
case'addCategory':case'dropCategory':case'restoreCategory':{
 const n=a==='addCategory'?await ask('素材分類を追加','分類名'):k;
 if(!n||n==='その他')return;
 const v=state.v2,old=[v.hiddenCategories.slice(),v.customCategories.slice()];
 if(a==='dropCategory'){
  if(!categoryOptions().includes(n)||!await confirmDelete('「'+n+'」を全作品の選択肢から外しますか？ 素材と分類名は残ります。'))return;
  if(CATEGORY.includes(n))v.hiddenCategories.push(n);
  v.customCategories=v.customCategories.filter(x=>x!==n)
 }else if(!registerCategory(n))return;
 if(!await flush()){[v.hiddenCategories,v.customCategories]=old;return toast('保存できず変更を取り消しました')}
 render();X('categoryManager').open=true;return
}
case'deleteTrash':if(!await confirmDelete('この項目を完全削除しますか？'))return;state.v2.trash=state.v2.trash.filter(x=>x.id!==k);break;
case'restoreTrash':{const t=state.v2.trash.find(x=>x.id===k);if(!t)return;const dest=state.projects.find(x=>x.id===t.projectId);if(!dest){toast('元の作品が見つかりません');return}if(t.kind==='record:inbox'){
 const [row]=simpleRecords([t.payload.record]),items=dest.v2.inbox,before=state.v2.trash;
 if(!row||items.length>=1000||items.some(x=>x.id===row.id))return toast('回答の重複や受信箱の空きを確認してください');
 dest.v2.inbox=[row,...items];state.v2.trash=before.filter(x=>x!==t);
 if(!await flush()){dest.v2.inbox=items;state.v2.trash=before;return toast('復元を取り消しました')}
 render();return
}
let ok=false;if(t.kind==='character'){let z=normalize({projects:[{...dest,characters:[t.payload]}],active:dest.id}).projects[0].characters[0];if(dest.characters.some(c=>c.id===z.id))z.id=id();dest.characters.push(z);ok=true}else if(t.kind==='page'){let ch2=dest.chapters.find(x=>x.id===t.chapterId);if(ch2){let z=normalize({projects:[{...dest,chapters:[{...ch2,pages:[t.payload]}]}],active:dest.id}).projects[0].chapters[0].pages[0];if(ch2.pages.some(x=>x.id===z.id))z.id=id();ch2.pages.push(z);ok=true}}else if(t.kind==='version'){let pg2=dest.chapters.flatMap(x=>x.pages).find(x=>x.id===t.payload.pageId);if(pg2){pg2.v2.versions.push(...simpleRecords([t.payload.record]));ok=true}}else if(t.kind.startsWith('record:')){let key=t.kind.slice(7);if(key==='inbox'&&dest.v2.inbox.length>=1000)return toast('受信箱に空きがありません');let ar=key==="sharedRules"?state.v2.sharedRules:dest.v2[key]||dest.characters.find(c=>c.id===t.payload.characterId)?.v2[key];if(Array.isArray(ar)){if(['variants','worlds'].includes(key))ar.push(...extraCharacter({}, {[key]:[t.payload.record]})[key]);else ar.push(...simpleRecords([t.payload.record]));ok=true}}if(!ok){toast('復元先がありません');return}state.v2.trash=state.v2.trash.filter(x=>x.id!==k);break}
case'addSample':{const z=sample();z.name='練習用：'+z.name;state.projects.push(z);state.active=z.id;cid='';chapterId='';pageId='';break}
default:if(typeof boardAction==='function'){const result=await boardAction(e);if(!result)return;break}return
}
done()
}
$('#app').addEventListener('click',e=>{const el=e.target.closest('[data-v2]');if(el&&!el.disabled)xact(el).catch(err=>{console.error(err);toast('操作に失敗しました。')})});
$('#app').addEventListener('input',e=>{const el=e.target,key=el.dataset.xfield;if(key){const [scope,k]=key.split('.');if(scope==='project'){if(k==='name')project().name=el.value;else v2p()[k]=el.value}else if(scope==='page')v2pg()[k]=el.value;else if(scope==='settings')state.v2[k]=el.value;if(key==='settings.theme')applyTheme();save()}if(el.dataset.charField){const k=el.dataset.charField,c=character(),f=c.v2.fields[k]||(c.v2.fields[k]={value:'',status:'draft'});if(f.status==='locked')return;if(!el.dataset.orig)el.dataset.orig=JSON.stringify(f.value);f.value=el.value;c.v2.updated=when();save()}});
$('#app').addEventListener('change',e=>{const el=e.target,k=el.dataset.charField;if(k){const f=character().v2.fields[k],old=el.dataset.orig?JSON.parse(el.dataset.orig):'';if(f.value!==old){character().v2.history.unshift(createRecord(k,old,{memo:'変更後：'+f.value}));if(character().v2.history.length>400)character().v2.history.pop();delete el.dataset.orig;save()}}if(el.dataset.fieldStatus){const k=el.dataset.fieldStatus,f=character().v2.fields[k]||(character().v2.fields[k]={value:'',status:'draft'});f.status=el.value;done()}});

$('#app').addEventListener('input',e=>{
 if(e.target.id==='castColorPicker'){
  const field=$('[data-char-field="イメージカラー"]');
  if(!field||field.readOnly)return;
  field.value=e.target.value;field.dispatchEvent(new Event('input',{bubbles:true}));
 }else if(e.target.dataset.charField==='イメージカラー'&&/^#[0-9a-f]{6}$/i.test(e.target.value)&&X('castColorPicker'))X('castColorPicker').value=e.target.value;
});
$('#app').addEventListener('change',e=>{
 if(e.target.id==='castColorPicker')$('[data-char-field="イメージカラー"]')?.dispatchEvent(new Event('change',{bubbles:true}))
});

// One-page studio practice. Drafts and replies pass through the public file readers.
const practicePlot='雨がやんだ海辺の郵便局で、ミナは待ち続けた手紙を見つける。';
const practiceLines='1コマ目　雨粒の残る窓。ミナ「雨、やんだね」\n2コマ目　手紙を掲げるミナ「届いてる！」';
function practiceDraft(name){
 const frame=(note,pose,line)=>({panels:[{note,figures:[{who:'A',pose,x:.44,y:.56}],bubbles:[{who:'A',line,x:.78,y:.24}]}]});
 return {format:'mmb-name-draft',version:1,title:name,characters:[{id:'A',name:'ミナ',look:'短い黒髪に白いヘアピン'}],pages:[{page:1,aspect:'9:16',rows:[frame('雨粒の残る窓','stand','雨、やんだね'),frame('手紙を掲げる','raise-hand','届いてる！')]}]}
}
function masterMenu(){
 const saved=state.projects.filter(p=>p.v2.training);
 return section('1ページを作る練習','<p>専用の作品を作ります。AIの返答と作画は練習用の見本です。</p><div class="actions">'+vb('最初の1ページ','masterStart',xkind('first'),'primary')+vb('下書きを送り、ネームを受け取る','masterStart',xkind('exchange'))+saved.map(p=>vb(esc(p.name)+' を開く','masterOpen',xid(p.id))).join('')+'</div>')
}

function practiceArt(){
 const c=document.createElement('canvas');c.width=720;c.height=1024;
 const g=c.getContext('2d'),ink='#182534',gold='#ffe17b',teal='#68b2bb',skin='#ffe3cd';
 function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function oval(x,y,w,h,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()}
 function line(x,y,X,Y,w=4,color=ink){g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
 function portrait(x,y,s,joy){
  g.save();g.translate(x,y);g.scale(s,s);g.rotate(joy?-.1:.13);
  oval(0,211,138,104,ink);oval(0,211,129,99,teal);oval(0,117,33,35,skin);
  oval(0,0,144,151,ink);box(-144,0,288,84,ink);oval(0,11,119,119,skin);
  for(let a=-2;a<3;a++)oval(48*a,-89+8*a*a,36,49,ink);
  for(const d of [-1,1]){
   const u=52*d;oval(u,8,22,32,'white');oval(u+4,5,16,28,ink);oval(u+10,-7,6,8,'white');
   oval(72*d,48,25,9,'#f7b8a0');line(u-20,-25,u+20,-28,6)
  }
  line(-130,-46,-97,-61,9,gold);line(-131,-30,-97,-45,8,gold);
  g.beginPath();g.arc(0,58,joy?27:12,0,Math.PI);g.fillStyle=joy?'#a7484e':ink;g.fill();g.restore()
 }
 box(0,0,720,1024,'white');
 for(const [top,h,joy] of [[34,420,false],[476,514,true]]){
  box(30,top,660,h,ink);g.save();g.beginPath();g.rect(36,top+6,648,h-12);g.clip();
  box(36,top,648,h,joy?gold:'#c9e8e7');
  if(joy){
   for(let i=0;i<65;i++){const a=i*Math.PI/32.5;line(292+181*Math.cos(a),737+181*Math.sin(a),292+580*Math.cos(a),737+580*Math.sin(a),6,'white')}
   portrait(275,732,1.25,true);g.save();g.translate(440,870);g.rotate(-.34);box(-130,-80,260,160,ink);box(-124,-74,248,148,'white');line(-124,-74,0,14);line(124,-74,0,14);oval(0,16,20,20,'#cf5152');g.restore();oval(558,861,23,35,skin)
  }else{
   for(let x=18;x<780;x+=38)line(x,top,x-180,top+h,3,'#fff');
   for(let i=0;i<9;i++)box(36+i*80,340-i%3*20,74,170,teal);
   box(36,308,648,12,ink);box(418,top,13,h,ink);portrait(224,303,1.35,false)
  }
  const cy=top+151;oval(563,cy,100,127,ink);oval(563,cy,95,122,'white');g.fillStyle=ink;g.font='bold 30px sans-serif';g.textAlign='center';
  [...(joy?'届いてる！':'雨、やんだね')].forEach((s,i)=>g.fillText(s,563,cy-70+i*33));g.restore()
 }
 return c.toDataURL('image/png')
}

const masterNames={first:['作品をつくる','お話を決める','文字にする','ネームを入れる','絵にする'],exchange:['下書きを頼む','ネーム工房へ送る','仕上げて書き出す','ネームを受け取る','絵にする']};
const masterModels=['ChatGPT','Claude','Gemini','Codex','Claude Code','その他'];
function masterPath(course){
 const ask=(n,type)=>['ask',...(type==='final'?['attach']:[]),'paste','send','reply','register',...(type==='draft'?[]:['adopt'])].map(key=>[n,key,type]);
 const story=[[1,'next'],...ask(2,'plot'),[2,'next'],...ask(3,'text'),[3,'next'],[4,'photo','image'],[4,'register','image'],[4,'adopt','image'],[4,'next']];
 const transfer=[...ask(1,'draft'),[1,'next'],[2,'saveDraft'],[2,'openDraft'],[2,'next'],[3,'board'],[3,'saveReturn'],[3,'next'],[4,'receive'],[4,'adopt','image'],[4,'next']];
 return [...(course==='first'?story:transfer),...ask(5,'final'),[5,'finish']]
}
function trainingState(raw){
 if(!['first','exchange'].includes(raw?.course))return null;
 return {course:raw.course,origin:textLimit(raw.origin,100),step:Math.floor(clamp(raw.step??0,0,masterPath(raw.course).length-1)),model:masterModels.includes(raw.model)?raw.model:'',request:textLimit(raw.request,25000),candidate:textLimit(raw.candidate,100),draft:textLimit(raw.draft,30000),photo:safeImage(raw.photo),art:safeImage(raw.art),sent:textLimit(raw.sent,1600000),pg:textLimit(raw.pg,100),ch:textLimit(raw.ch,100)}
}
function masterSelect(z){
 state.active=z.id;cid=figureId=selectedOverlay='';chapterId=z.v2.training?.ch||'';pageId=z.v2.training?.pg||'';panelIndex=0;undoBoard=[];redoStack=[];boardMode='normal';boardPanelTab='objects';
 hydrate();syncSelection();location.hash='home';done();window.scrollTo(0,0)
}

function masterAdd(pg,ch,type,text,image='',adopt=false){
 const z=createRecord(VTYPE[type]+' ・ 練習',text,{type,image,source:'練習用サンプル'});
 pg.v2.versions.unshift(z);if(adopt)recordAdoption(pg,ch,type,z.id,'練習用の正式版');
 return z.id
}
async function startMaster(course){
 if(!Object.hasOwn(masterNames,course)||state.projects.length>=100){toast('作品数の上限を確認してください');return}
 const fresh=course==='first';
 const r=await dialog(fresh?'最初の1ページ':'下書きの受け渡し','<p>'+(fresh?'作品名を決め、1ページ目を完成させます。':'物語とセリフを採用済みの練習作品から始めます。')+'</p><label class="field">作品名<input name="work" required maxlength="120" value="'+(fresh?'':'受け渡しの練習')+'"></label><button type="button" id="masterExample">お手本を入れる</button><label class="field">第1話のページ数<select name="count">'+(fresh?[1,4,8,16,'ほかの数']:[1]).map(n=>'<option>'+n+'</option>').join('')+'</select></label><input aria-label="ページ数を入力" type="number" name="custom" min="1" max="300" value="1" hidden>',d=>{
  X('masterExample').onclick=()=>{d.querySelector('[name=work]').value='雨上がりの郵便局'};
  d.querySelector('[name=count]').onchange=e=>d.querySelector('[name=custom]').hidden=e.target.value!=='ほかの数'
 });
 if(!r||!r.work.trim())return;
 const n=Number(r.count==='ほかの数'?r.custom:r.count);
 if(!Number.isInteger(n)||n<1||n>300)return;
 const p=makeProject('練習・'+r.work.trim()),ch=p.chapters[0];
 ch.pages=Array.from({length:n},(_,i)=>makePage('P'+(i+1)));const pg=ch.pages[0];
 p.v2=extraProject(p);pg.v2=extraPage(pg);ch.v2=extraChapter(ch);
 p.v2.training=trainingState({course,pg:pg.id,ch:ch.id,origin:project().v2.training?.origin||project().id});
 if(!fresh){
  masterAdd(pg,ch,'plot',pg.summary=practicePlot,'',true);masterAdd(pg,ch,'text',pg.dialogue=practiceLines,'',true)
 }
 state.projects.push(p);masterSelect(p)
}

function masterPrompt(type,p,pg){
 return [p.name+' 第1話 P1',type==='draft'?'次のページを編集用の mmb-name-draft v1 JSON にしてください。人物はcharacters、コマはpages[].rows[].panelsに入れてください。':VTYPE[type]+'を作ってください。',...['plot','text','image'].map(k=>pg.v2.versions.find(v=>v.id===pg.v2.adopted[k])?.text||'')].filter(Boolean).join('\n\n')
}
function masterPanel(){
 const p=project(),t=p.v2.training;if(!t)return '';
 const ch=p.chapters.find(x=>x.id===t.ch),pg=ch?.pages.find(x=>x.id===t.pg);
 const leave=vb('元の作品へ','masterLeave');
 if(!pg)return section('練習ページが見つかりません','ごみ箱から元のページを復元してください。'+leave);
 if(pg!==page())return section('練習を再開',vb('練習ページへ','masterOpen',xid(p.id))+leave);
 const path=masterPath(t.course),[n,key,type]=path[t.step],titles=masterNames[t.course];
 const label={photo:'見本のネームを選ぶ',attach:'＋ 画像ネームを添付',next:'つづける',ask:'依頼文をコピー',paste:'練習画面に貼り付ける',send:'送信を練習',reply:'答えを入れる',register:'案に入れる',adopt:'採用する',saveDraft:'下書きを保存',openDraft:'コマ割りの下書き.json を開く',board:'ネーム工房で仕上げる',saveReturn:'渡すファイルを作る',receive:'ネームを受け取る',finish:'完成原稿を見る'};
 const z=pg.v2.versions.find(v=>v.id===(key==='finish'?pg.v2.adopted.final:t.candidate));
 const answer={plot:practicePlot,text:practiceLines,draft:JSON.stringify(practiceDraft(p.name),null,2),image:'雨上がりの窓と手紙を描く2段の画像ネーム',final:'完成見本 ・ 雨上がりの郵便局'}[type];
 const texts={next:'この工程を終えました。次は「'+titles[n]+'」です。',saveDraft:'下書きを練習用ファイルにまとめます。端末への保存は任意です。',openDraft:'下書きを読み込み、人物と吹き出しを編集できるページにします。',board:'人物を動かしてみましょう。原稿上の「受け渡しの練習に戻る」で、ここへ戻れます。',saveReturn:'編集したページと作画指示文を1件のJSONにします。',receive:'画像と文章を確認し、1ページ分を候補として取り込みます。',paste:'練習用の入力欄に依頼文を貼り付けます。',finish:'1ページ完成しました。正式版の履歴から画像を保存できます。'};
 let form='';
 if(key==='ask')form='<label class="field">依頼先<select id="masterModel"><option value="">選択してください</option>'+masterModels.map(m=>'<option '+(m===t.model?'selected':'')+'>'+m+'</option>').join('')+'</select></label><label class="field">依頼文を確認・編集<textarea id="masterRequest" rows="5">'+esc(masterPrompt(type,p,pg))+'</textarea></label>';
 if(key==='send')form='<label class="field">'+esc(t.model)+' への依頼（練習用）<textarea readonly rows="5">'+esc(t.request)+'</textarea></label>';
 if(key==='reply'||key==='register')form='<label class="field">お手本の回答<textarea id="masterReply" rows="5" '+(key==='reply'?'readonly':'')+'>'+esc(answer)+'</textarea></label>';
 if(key==='register'&&(type==='image'||type==='final')){
  const options=[...(type==='image'?['M.BLOCKING','いちごろ漫画工房']:[]),...masterModels,'自分'];
  form+='<label class="field">制作元<select id="masterSource">'+options.map(x=>'<option '+((type==='image'?'いちごろ漫画工房':t.model)===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label class="field">ひとことメモ（任意）<input id="masterMemo" maxlength="500"></label>'
 }
 if(key==='adopt'||key==='finish')form=z?cardRecord(z):'<p>候補がないため、前の操作からやり直してください。</p>';
 if(key==='adopt'&&type==='text'){
  const list=pg.v2.versions.filter(q=>q.type==='text').slice(0,2);
  form='<div style="display:grid;grid-auto-flow:column;grid-auto-columns:max(48%, min(270px,90%));gap:12px;overflow-x:auto;scroll-snap-type:x mandatory">'+list.map((x,i)=>'<div style="scroll-snap-align:start;white-space:pre-wrap"><strong>案 '+(i+1)+'</strong><p>'+esc(x.text)+'</p></div>').join('')+'</div><label class="field">採用する案<select id="masterChoice">'+list.map((q,i)=>'<option value="'+esc(q.id)+'">案 '+(i+1)+'</option>').join('')+'</select></label>'
 }
 if(key==='reply'&&type==='final')form+=vb('完成画像を選ぶ','masterPhoto');
 if(key==='photo')form='<p>写真からネームを選ぶか、練習用の見本を使えます。</p>'+vb('画像を選ぶ','masterPhoto');
 if(type==='final'&&['attach','paste','send'].includes(key))form=lessonPicture(masterPreview(t,type),key==='attach'?'採用したネーム':'添付済み ・ 1枚')+form;
 if(key==='reply'&&type==='final')form=lessonPicture(practiceArt(),'作画結果の見本')+form;
 if(key==='register'&&type==='final')form=lessonPicture(t.art||practiceArt(),'選んだ完成原稿')+form;
 if(key==='register'&&type==='image')form=lessonPicture(t.photo,'選んだ画像ネーム')+form;
 if(key==='receive'&&trainingReturn(t)){const q=trainingReturn(t);form='<img class="asset-preview" alt="受け取る画像ネーム" src="'+safeImage(q.image)+'"><details><summary>作画指示文</summary><p>'+esc(q.text)+'</p></details>'}
 if(key==='openDraft'||key==='receive')form+=vb('JSONを端末にも保存','masterDownload',xkind(key));
 const body='<div class="stack" id="masterStage" data-key="'+key+'"><progress style="width:100%" max="'+(path.length-1)+'" value="'+t.step+'"></progress><small>練習専用 ・ 外部に送信しません</small><p>'+esc(texts[key]||'')+'</p>'+form+
 '<div class="actions">'+vb(label[key],'masterAdvance',xkind(key),'primary')+(t.step?vb('ひとつ前へ','masterBack'):'')+leave+'</div></div>';
 return section('練習 '+n+' / 5　'+titles[n-1],body)
}
function installTrainingBoard(p,pg,draft){
 const {p:z}=readEditable(parseDraftInput(draft));
 if(z.chapters[0].pages.length!==1||z.characters.length!==1)throw Error('練習用の下書きは1ページ・1名です');
 const item=z.chapters[0].pages[0];
 const actor=p.characters[0]||z.characters[0];if(!p.characters.length)p.characters.push(actor);
 for(const {x} of objectLayers(item.board)){
  if(x.characterId)x.characterId=actor.id;if(x.speaker)x.speaker=actor.id
 }
 pg.board=item.board;pg.v2.nativeCanvas=true;panelIndex=0;undoBoard=[];redoStack=[];figureId=selectedOverlay=''
}

function masterPacket(p,pg){
 const mode=boardMode,canvas=document.createElement('canvas');canvas.width=PW;canvas.height=PH;
 try{boardMode='normal';drawPaper(canvas,false)}finally{boardMode=mode}
 return JSON.stringify({format:'mmb-name-return',version:1,app:'いちごろ練習',appVersion:'2',exportedAt:when(),project:{id:chapter().id,name:p.name},pages:[{page:1,image:canvas.toDataURL('image/png'),text:buildPrompt()+'\n\n'+supplement(pg)}]})
}
async function masterAction(e){
 const {v2:a,kind,xid:k}=e.dataset,p=project(),t=p.v2.training,pg=page(),ch=chapter();
 if(a==='masterStart')return startMaster(kind);
 if(a==='masterOpen'||a==='masterLeave'){
  const z=state.projects.find(x=>x.id===(a==='masterOpen'?k:t?.origin));if(z)masterSelect(z);else{location.hash='home';toast('元の作品がありません')}return
 }
 if(!t||pg.id!==t.pg||ch.id!==t.ch)return;
 const [n,key,type]=masterPath(t.course)[t.step];
 if(a==='masterBack'){t.step=Math.max(0,t.step-1);done();return}
 if((key==='photo'||key==='reply'&&type==='final')&&a==='masterPhoto'){
   const [file]=await filePick('image/png,image/jpeg,image/webp');if(!file)return;
   try{const src=await resizeImage(file);if(p!==project()||page()!==pg||masterPath(t.course)[t.step][1]!==key)return;
   if(type==='final')t.art=src;else t.photo=src;t.step++;done()}catch{toast('画像を確認してください')}return
  }
 if(key!==kind)return;
 if(a==='masterDownload'){const d=key==='openDraft';download(d?'コマ割りの下書き.json':'画像ネーム.json',d?t.draft:t.sent);return}
 if(a!=='masterAdvance'||e.disabled)return;
 e.disabled=true;
 try{
  if(key==='ask'){
   const model=X('masterModel').value,request=X('masterRequest').value.trim();
   if(!model||!request){toast('依頼先と依頼文を確認してください');return}
   t.model=model;t.request=request.slice(0,25000);
   p.v2.requests.unshift(createRecord(VTYPE[type]||'コマ割りの下書き',t.request,{source:model}));
   await copy(t.request)
  }
  if(key==='reply'&&type==='final')t.art='';
  if(key==='photo'){
   if(!pg.v2.nativeCanvas)installTrainingBoard(p,pg,JSON.stringify(practiceDraft(p.name)));
   t.photo=JSON.parse(masterPacket(p,pg)).pages[0].image
  }
  if(key==='attach'&&!masterPreview(t,type))throw Error('画像ネームを採用してください');
  if(key==='register'){
   const text=X('masterReply').value.trim();if(!text){toast('回答を入力してください');return}
   if(type==='draft'){
    if(text.length>30000)throw Error('練習用の下書きは3万文字以内です');
    const {p:z}=readEditable(parseDraftInput(text));
    if(z.characters.length!==1||z.chapters[0].pages.length!==1)throw Error('1ページ・人物1名の下書きを入力してください');
    t.draft=text;p.v2.inbox.unshift(createRecord('コマ割りの下書き',text,{source:t.model,status:'registered'}))
   }else{
    let image='';
    if(type==='image'){
     image=t.photo;if(!image)throw Error('画像ネームを選び直してください')
    }
    if(type==='text')masterAdd(pg,ch,type,'1コマ目　窓に残ったしずく。「晴れた！」\n2コマ目　封筒の差出人に気づく。「あの人からだ」');
    if(type==='final')image=t.art||practiceArt();
    t.candidate=masterAdd(pg,ch,type,text,image);
    const saved=pg.v2.versions[0];saved.source=X('masterSource')?.value||t.model||'練習';saved.memo=X('masterMemo')?.value||''
   }
  }
  if(key==='openDraft'){
   if(!pg.v2.nativeCanvas)installTrainingBoard(p,pg,t.draft)
  }
  if(key==='board'){t.step++;location.hash='board';done();window.scrollTo(0,0);return}
  if(key==='saveReturn'){
   const packet=masterPacket(p,pg);
   if(packet.length>1600000)throw Error('練習用の受け渡し容量を超えました');
   t.sent=packet
  }
  if(key==='receive'){
   if(!trainingReturn(t))throw Error('渡すファイルを作り直してください');const [row]=await readNameReturn(JSON.parse(t.sent));
   if(p!==project()||pg!==page())return;
   pg.v2.versions.unshift(row.version);t.candidate=row.version.id
  }
  if(key==='adopt'){
   const z=pg.v2.versions.find(v=>v.id===(X('masterChoice')?.value||t.candidate)&&v.type===type);
   if(!z)throw Error('候補がありません。前の手順で登録してください');
   recordAdoption(pg,ch,type,z.id,'練習で採用');
   if(type==='plot')pg.summary=z.text;
   if(type==='text')pg.dialogue=z.text;
   if(type==='image')pg.status='ネーム完成';
   if(type==='final')pg.status='作画完了'
  }
  if(key==='finish'){verType='final';location.hash='versions';return}
  if(p!==project()||page()!==pg)return;
  t.step++;done();X('masterStage')?.scrollIntoView({block:'nearest'})
 }catch(err){toast(err.message||'入力を確認してください')}finally{e.disabled=false}
}
function trainingReturn(t){
 try{
  const data=JSON.parse(t.sent),q=data.pages?.[0];
  if(data.format==='mmb-name-return'&&data.version===1&&data.pages.length===1&&q.page===1&&safeImage(q.image)&&typeof q.text==='string')return q
 }catch{}
 return null
}
function masterPreview(t,type){
 const pg=page(),image=pg.v2.versions.find(x=>x.id===pg.v2.adopted.image)?.image;
 if(type==='final')return image||'';
 return practiceArt()
}
function lessonPicture(src,name){
 return '<figure style="margin:0;text-align:center"><img style="max-width:100%;height:auto;max-height:45vh" src="'+safeImage(src)+'" alt="'+esc(name)+'"><figcaption>'+esc(name)+'</figcaption></figure>'
}


// Match complete lines. Bound memory for large scripts and never drop unmatched lines.
function scriptRows(base,other){
 const a=base.replace(/\r\n?/g,'\n').split('\n'),b=other.replace(/\r\n?/g,'\n').split('\n');
 const rows=[];let i=0,j=0;
 const left=()=>rows.push({left:i++}),right=()=>rows.push({right:j++}),same=()=>rows.push({left:i++,right:j++});
 if((a.length+1)*(b.length+1)<=2000000){
  const width=b.length+1,match=new Uint16Array((a.length+1)*width);
  for(let u=a.length-1;u>=0;u--)for(let v=b.length-1;v>=0;v--){
   const k=u*width+v;
   match[k]=a[u]===b[v]?1+match[k+width+1]:Math.max(match[k+width],match[k+1])
  }
  while(i<a.length&&j<b.length){
   if(a[i]===b[j])same();
   else if(match[(i+1)*width+j]>=match[i*width+j+1])left();else right()
  }
 }else{
  const locations=new Map();
  for(const [k,line] of b.entries()){
   if(!locations.has(line))locations.set(line,{arr:[],pos:0});
   locations.get(line).arr.push(k)
  }
  while(i<a.length&&j<b.length){
   const loc=locations.get(a[i]);
   if(!loc){left();continue}
   while(loc.arr[loc.pos]<j)loc.pos++;
   if(loc.pos===loc.arr.length){left();continue}
   while(j<loc.arr[loc.pos])right();
   same()
  }
 }
 while(i<a.length)left();while(j<b.length)right();
 return {rows,a,b}
}

function comparisonTools(list){
 if(!['plot','text'].includes(verType)||!list.length)return '';
 return '<div class="actions">'+(list.length>1?vb('比べる・部分採用','compareLines'):'')+vb('まとめ直す','composeLines')+'</div>'
}
async function composeScript(direct){
 const pg=page(),ch=chapter(),v=pg.v2,type=verType;
 const pool=v.versions.filter(z=>z.type===type);
 if(!['plot','text'].includes(type)||!pool.length)return;
 const current=v.adopted[type],initial=pool.find(z=>z.id===current)||pool[0];
 const caption=z=>(z.id===current?'正式版 ・ ':'')+z.title+(z.source?' / '+z.source:'');
 const options=(selected,except)=>pool.map((z,i)=>z===except?'':'<option value="'+i+'" '+(z===selected?'selected':'')+'>'+esc(caption(z))+'</option>').join('');
 let base=initial,other=pool.find(z=>z!==base),diff,chosen=new Set(),offset=0;
 if(!direct&&other){
  const result=await dialog('比べる・部分採用','<div class="merge-pair"><label class="field">基準の文<select id="mergeBase">'+options(base)+'</select></label><label class="field">比べる相手<select id="mergeOther"></select></label></div><small>− は基準だけの行です。＋ の行を選ぶと、基準の文に追加できます。</small><div class="actions"><button type="button" class="secondary" id="mergeAll">相手の行を全部選ぶ</button><button type="button" class="secondary" id="mergeClear">選択を解除</button></div><div id="mergeLines"></div><div id="mergePaging" class="actions"></div>',d=>{
   const box=X('mergeLines'),ok=d.querySelector('button[value=ok]'),pager=X('mergePaging'),limit=160;
   const count=()=>{ok.textContent=chosen.size?'選んだ'+chosen.size+'行でまとめ直す':'基準のまままとめ直す'};
   const renderRows=()=>{
    box.innerHTML=diff.rows.slice(offset,offset+limit).map(({left,right})=>{
     if(left!=null)return '<div class="merge-line '+(right==null?'removed':'')+'"><span>'+(right==null?'−':'＝')+'</span><span>'+esc(diff.a[left]||'　')+'</span></div>';
     if(!diff.b[right].trim())return '<div class="merge-line">　</div>';
     return '<label class="merge-line added"><input type="checkbox" data-merge-line="'+right+'" '+(chosen.has(right)?'checked':'')+'><span>＋ '+esc(diff.b[right])+'</span></label>'
    }).join('');
    pager.innerHTML=diff.rows.length<=limit?'':'<button type="button" data-shift="-1" '+(!offset?'disabled':'')+'>前へ</button>'+(offset+1)+'〜'+Math.min(offset+limit,diff.rows.length)+' / '+diff.rows.length+'<button type="button" data-shift="1" '+(offset+limit>=diff.rows.length?'disabled':'')+'>次へ</button>';
    box.scrollTop=0;count()
   };
   const reset=()=>{diff=scriptRows(base.text,other.text);chosen.clear();offset=0;renderRows()};
   X('mergeBase').onchange=e=>{
    base=pool[+e.target.value];if(other===base)other=pool.find(z=>z!==base);
    X('mergeOther').innerHTML=options(other,base);reset()
   };
   X('mergeOther').onchange=e=>{other=pool[+e.target.value];reset()};

   pager.onclick=e=>{if(e.target.dataset.shift){offset+=limit*Number(e.target.dataset.shift);renderRows()}};
   box.onchange=e=>{const i=+e.target.dataset.mergeLine;if(e.target.checked)chosen.add(i);else chosen.delete(i);count()};
   X('mergeAll').onclick=()=>{for(const {left,right} of diff.rows)if(left==null&&diff.b[right].trim())chosen.add(right);renderRows()};
   X('mergeClear').onclick=()=>{chosen.clear();renderRows()};
   prepareMerge(d);X('mergeBase').onchange({target:X('mergeBase')})
  });
  if(!result)return
 }
 const draft=chosen.size?diff.rows.flatMap(({left,right})=>left!=null?[diff.a[left]]:chosen.has(right)?[diff.b[right]]:[]).join('\n'):base.text;
 const used=new Set(chosen.size?[other]:[]);
 const edit=await dialog('まとめ直す','<label class="field">新しい正式版<textarea id="mergeBody" name="body" rows="9"></textarea></label><small id="mergeSize"></small><label class="field">段落を取り込む版<select id="paragraphSource">'+options(other||base)+'</select></label><div id="mergeParagraphs"></div>',d=>{
  prepareMerge(d);
  const area=X('mergeBody'),source=X('paragraphSource'),box=X('mergeParagraphs'),ok=d.querySelector('button[value=ok]');
  ok.textContent='保存して正式版にする';area.value=draft;
  const check=()=>{X('mergeSize').textContent=area.value.length+' / 30,000字 ・ 元の版も残ります';ok.disabled=!area.value.trim()||area.value.length>30000};
  area.oninput=check;check();
  source.onchange=()=>{
   const z=pool[+source.value],parts=z.text.split(/\r?\n[ \t]*\r?\n+/).filter(s=>s.trim());
   box.innerHTML=parts.map((s,i)=>'<div class="merge-line"><button type="button" class="secondary" data-insert="'+i+'">＋ 入れる</button><span>'+esc(s)+'</span></div>').join('');
   box.onclick=e=>{
    if(e.target.dataset.insert==null)return;
    const start=area.selectionStart,end=area.selectionEnd,chunk=parts[+e.target.dataset.insert];
    const prefix=start&&!area.value.slice(0,start).endsWith('\n')?'\n\n':'',suffix=end<area.value.length&&area.value[end]!=='\n'?'\n\n':'';
    area.setRangeText(prefix+chunk+suffix,start,end,'end');area.focus();used.add(z);check()
   }
  };source.onchange()
 });
 if(!edit||!edit.body.trim()||edit.body.length>30000)return;
 used.delete(base);
 const reason=used.size?'部分採用':'まとめ直し';
 const z=createRecord(reason+' ・ '+base.title.slice(0,260),edit.body,{type,source:reason,from:base.id,to:[...used][0]?.id||'',memo:'基準：'+base.title+[...used].map(x=>'\n参照：'+x.title).join('')});
 for(const x of used)if(x.id!==current)x.status='一部採用';
 v.versions.unshift(z);recordAdoption(pg,ch,type,z.id,reason);
 pg[type==='plot'?'summary':'dialogue']=z.text;done('新しい正式版を保存しました')
}
function prepareMerge(d){
 const ok=d.querySelector('button[value=ok]');
 d.returnValue='cancel';d.classList.add('merge-dialog');
 d.addEventListener('close',()=>{d.classList.remove('merge-dialog');ok.textContent='確定';ok.disabled=false},{once:true})
}

function workFindings(p){
 const out=[],people=new Set(p.characters.map(c=>c.id)),chapters=new Set(p.chapters.map(c=>c.id)),numbers=new Map();
 const add=(message,route='project',ch,pg,kind='',row='',pending=false)=>out.push({message,route,ch,pg,kind,row,pending});
 for(const ch of p.chapters){
  const n=ch.title.normalize('NFKC').match(/^\s*第\s*(\d+)\s*話/);
  if(n){const k=Number(n[1]);if(numbers.has(k))add('話数の重複：'+numbers.get(k)+' / '+ch.title,'story',ch);else numbers.set(k,ch.title)}
  if(ch.v2.adopted&&ch.v2.plot.filter(x=>x.id===ch.v2.adopted).length!==1)add(ch.title+'：話の正式版の参照を確認','story',ch);
  if(ch.v2.characters.some(k=>!people.has(k)))add(ch.title+'：登場人物の参照切れ','story',ch);
  for(const pg of ch.pages){
   const v=pg.v2,label=ch.title+' / '+pg.title+'：';
   const check=(s,type,pending=false)=>add(label+s,'versions',ch,pg,type,'',pending);
   for(const [type,key] of Object.entries(v.adopted)){
    const count=v.versions.filter(x=>x.type===type&&x.id===key).length;
    if(count!==1)check(VTYPE[type]+(count?'の採用先が重複':'の正式版の参照切れ'),type)
   }
   if(!pg.summary&&!v.adopted.plot&&!ch.v2.adopted)check('ストーリーなし','plot',true);
   if(!pg.dialogue&&!v.adopted.text)check('テキスト未設定','text',true);
   if(!v.adopted.image&&!pg.board.panels.some(x=>x.figures.length||x.scene||x.bubble))check('画像ネーム未設定','image',true);
   if((v.publish||ch.v2.published)&&!v.adopted.final)check('完成原稿がないまま公開済み','final');
   if(pg.board.panels.some(pn=>pn.figures.some(f=>f.characterId&&!people.has(f.characterId))))add(label+'コマ内の人物の参照切れ','board',ch,pg)
  }
 }
 for(const [key,title] of [['foreshadow','伏線'],['timeline','時系列']])for(const z of p.v2[key]){
  if(z.chapterId&&!chapters.has(z.chapterId))add(title+'「'+z.title+'」の話がありません','project',null,null,key,z.id);
  if(z.characterId&&!people.has(z.characterId))add(title+'「'+z.title+'」の人物がいません','project',null,null,key,z.id);
  if(key==='foreshadow'&&!['回収済み','完了','やめた'].includes(z.status))add('未回収の伏線：'+z.title,'project',null,null,key,z.id,true)
 }
 for(const g of p.v2.graphs)if(g.members.some(k=>!people.has(k)))add('相関図「'+g.title+'」の人物の参照切れ','graphs',null,null,'',g.id);
 return out
}

async function inspectWork(){
 const p=project();let action;
 await dialog('作品の整合性チェック','<p>検査だけでは原稿は変わりません。指摘を押すと該当箇所が開きます。</p><div class="actions"><button type="button" id="checkAgain">再検査</button><button type="button" id="checkAll">全話の確認資料を作る</button></div><div id="workResults"></div>',d=>{
  prepareMerge(d);d.querySelector('button[value=ok]').textContent='閉じる';
  const leave=x=>{action=x;d.close('cancel')};
  X('checkAll').onclick=()=>leave({all:true});
  const run=()=>{
   const issues=workFindings(p);
   X('workResults').innerHTML=[false,true].map(pending=>{
    const rows=issues.map((z,i)=>z.pending===pending?'<button type="button" class="secondary" style="text-align:left;white-space:normal;overflow-wrap:anywhere" data-finding="'+i+'">'+esc(z.message)+' ›</button>':'').filter(Boolean);
    return '<h3>'+(pending?'制作途中':'要確認')+'（'+rows.length+'）</h3><div class="stack">'+(rows.join('')||'該当なし')+'</div>'
   }).join('');
   X('workResults').onclick=e=>{const z=issues[e.target.dataset.finding];if(z)leave(z)}
  };X('checkAgain').onclick=run;run()
 });
 if(!action)return;
 if(action.all)return reviewDraft('work');
 const {ch,pg,route,kind,row}=action;
 if(ch){chapterId=ch.id;pageId=(pg||ch.pages[0]).id;panelIndex=0;figureId=selectedOverlay='';undoBoard=[];redoStack=[]}
 if(route==='versions')verType=kind;
 if(route==='graphs')activeGraph=row;
 if(route==='project'&&row){
  const el=[...document.querySelectorAll('[data-v2=editRecord]')].find(b=>b.dataset.xid===row&&b.dataset.kind===kind);
  if(el){el.scrollIntoView({block:'center'});el.click();return}
 }
 setTab(route)
}

const reviewKinds={text:'namecheck',image:'imagecheck',final:'artcheck',work:'workcheck'};
function reviewButtons(){
 const ch=chapter();
 return section('この話の整合性チェック','<div class="stack">'+['text','image','final'].map(k=>{
  const x=project().v2.requests.find(x=>x.chapterId===ch.id&&x.type===reviewKinds[k]);
  const row=x&&project().v2.inbox.find(a=>linkedReview(a)?.request===x);return '<div class="actions"><strong>'+VTYPE[k]+'</strong>'+vb('依頼を作る','reviewDraft',xkind(k))+(x?vb('依頼を開く','reviewDraft',xkind(k)+' '+xid(x.id))+(row?answerButton(row):'')+'<small>'+esc(row&&x.status==='下書き'?'回答あり':x.status)+'</small>':'<small>未依頼</small>')+'</div>'
 }).join('')+'</div>')
}
function reviewMaterial(p,chs,k){
 const v=p.v2,files={},official=[];
 for(const ch of chs){
  const story=ch.v2.plot.find(x=>x.id===ch.v2.adopted);
  official.push('### '+ch.title,story?.text||ch.v2.synopsis||'話の正式版なし');
  for(const [i,pg] of ch.pages.entries()){
   const items=pg.v2.versions.filter(x=>x.id===pg.v2.adopted[x.type]);
   for(const x of items){
    if(k==='text'&&!['plot','text'].includes(x.type))continue;
    official.push((i+1)+'ページ '+VTYPE[x.type]+' / '+x.title+'\n'+x.text);
    if(x.type===k&&x.image&&['image','final'].includes(k)){
     files['p'+String(i+1).padStart(3,'0')+'.'+imageExt(x.image)]=x.image
    }
   }
  }
 }
 const lines=rows=>rows.map(x=>[x.date,x.title,x.status,x.text].filter(Boolean).join(' ・ ')).join('\n');
 const sections={'作品設計':[p.setting,v.synopsis,v.theme,v.direction,v.structure,v.art].filter(Boolean).join('\n'),'正式版':official.join('\n'),'登場人物':p.characters.map(c=>c.name+'\n'+castFull(c)).join('\n'),'制作ルール':[state.v2.commonRules,lines(applicableRules(v,'整合性レビュー'))].filter(Boolean).join('\n'),'伏線':lines(v.foreshadow),'時系列':lines(v.timeline),'制作メモ':lines(v.memory),'決定事項':lines(v.decisions)};
 return {files,sections:Object.entries(sections).filter(x=>x[1])}
}
async function reviewDraft(k,key,target){
 const p=target?.p||project(),v=p.v2,ch=target?.ch||chapter(),work=k==='work',type=reviewKinds[k];
 if(!type)return;
 const old=v.requests.find(x=>x.id===key&&x.type===type),requestId=old?.id||id();
 const {files,sections}=reviewMaterial(p,work?p.chapters:[ch],k);
 const title=(work?p.name:ch.title)+' ・ '+(VTYPE[k]||'全話')+'の整合性チェック';
 const pics=Object.entries(files),models=['ChatGPT','Claude','Gemini','Codex','Claude Code'];
 const result=await dialog(title,'<label class="field">依頼先<select id="reviewModel" name="source">'+models.map(m=>'<option '+(m===(old?.source||target?.source||'Claude')?'selected':'')+'>'+m+'</option>').join('')+'</select></label><label class="field">依頼内容<textarea id="reviewTask" rows="3">人物の口調・衣装・持ち物、場面と時間のつながり、伏線と決定事項に矛盾がないか確認してください。</textarea></label><label class="field">意図した表現（指摘から除く）<textarea id="reviewKeep" name="memo" rows="2"></textarea></label><div class="actions">'+sections.map(([name],i)=>'<label><input type="checkbox" style="width:auto" data-material="'+i+'" '+(name==='制作メモ'?'':'checked')+'> '+name+'</label>').join('')+'</div><button type="button" id="reviewBuild">条件から全文を作り直す</button><label class="field">送付用の全文（編集可）<textarea id="reviewBody" name="text" rows="10"></textarea></label><small id="reviewLength"></small><div class="actions"><button type="button" id="reviewCopy">全文コピー</button><button type="button" id="reviewSave">.md 保存</button>'+(pics.length?'<button type="button" id="reviewZip">画像と依頼文のZIP（'+pics.length+'枚）</button><button type="button" id="reviewShare">画像を共有</button>':'')+'</div><small>外部へ自動送信しません。画像は現在採用中の版から作ります。</small>',d=>{
  prepareMerge(d);
  const area=X('reviewBody'),ok=d.querySelector('button[value=ok]'),model=X('reviewModel'),keep=X('reviewKeep');
  keep.value=old?old.memo||'':reviewExceptions(ch,type);ok.textContent='依頼を保存';
  let manual=!!old;
  const size=()=>{ok.disabled=!area.value.trim()||area.value.length>30000||keep.value.length>30000;X('reviewLength').textContent=area.value.length+' / 30,000字'+(manual?' ・ 手編集を保持中。条件の反映には全文の作り直しが必要です。':'')};
  function build(){
   const refs=sections.filter((a,i)=>d.querySelector('[data-material="'+i+'"]').checked).map(([name,t])=>'## '+name+'\n'+t);
   const header=['---','schemaVersion: 1','requestId: '+requestId,'workId: '+p.id,...(work?[]:['episodeId: '+ch.id]),'kind: '+type,'sourceAI: '+model.value,'---'].join('\n');
   area.value=['# '+p.name+' / '+title,X('reviewTask').value,keep.value?'## 意図した表現\n'+keep.value:'',...refs,'## 返信形式\n次のヘッダーから回答を開始してください。\n'+header,work?'未決事項は「## 未決」の下に箇条書きにしてください。':'指摘ごとに「## 指摘1」のように連番で見出しを作り、場所（ページ番号から）、項目、重さ、'+(['image','final'].includes(k)?'直す資料（テキストネーム・画像ネーム・'+(k==='image'?'BLOCKING':'絵')+'から1つ）、':'')+'問題、修正前、修正案を各行「- 項目名: 内容」で記載してください。修正前は原文と完全に一致させ、確認だけのときは修正案を省いてください。'].filter(Boolean).join('\n\n');manual=false;size()
  }
  if(old){area.value=old.text;size()}else build();
  area.oninput=()=>{manual=true;size()};
  for(const el of [model,keep,X('reviewTask'),...d.querySelectorAll('[data-material]')])el.oninput=()=>manual?size():build();
  X('reviewBuild').onclick=()=>{if(!manual||confirm('手編集した全文を現在の条件で置き換えますか？'))build()};
  X('reviewCopy').onclick=()=>copy(area.value);
  X('reviewSave').onclick=()=>download(fileName(title)+'.md',area.value,'text/markdown');
  if(pics.length){
   const bytes=s=>Uint8Array.from(atob(s.split(',')[1]),c=>c.charCodeAt(0));
   X('reviewZip').onclick=()=>download(fileName(title)+'.zip',zipStore({'request.md':area.value,...Object.fromEntries(pics.map(([n,s])=>[n,bytes(s)]))}),'application/zip');
   X('reviewShare').onclick=async()=>{try{const files=pics.map(([n,s])=>new File([bytes(s)],n,{type:s.slice(5,s.indexOf(';'))}));if(!navigator.canShare?.({files}))return X('reviewZip').click();await navigator.share({files})}catch(e){if(e.name!=='AbortError')X('reviewZip').click()}}
  }
 });
 if(!result)return;
 if(old)Object.assign(old,result);
 else v.requests.unshift(createRecord(title,result.text,{...result,id:requestId,type,...(!work?{refs:ch.pages.map(pg=>({page:pg.id,version:pg.v2.adopted.text||'',image:pg.v2.adopted.image||''}))}:{}),chapterId:work?'':ch.id,status:'下書き'}));
 if(await flush()){render();toast('依頼を保存しました')}else render()
}

function readReview(raw){
 const m=raw.replace(/^\uFEFF/,'').trim().replace(/\r\n?/g,'\n').match(/^---\n([\s\S]{1,4096}?)\n---\n([\s\S]+)$/);
 if(!m)return null;
 const meta=Object.create(null);
 for(const line of m[1].split('\n')){
  const pair=line.match(/^([a-zA-Z]+)\s*[:：]\s*(.+)$/);
  if(pair){if(Object.hasOwn(meta,pair[1]))return null;meta[pair[1]]=pair[2].trim()}
 }
 if(meta.schemaVersion!=='1'||!Object.values(reviewKinds).includes(meta.kind)||!meta.requestId||!meta.workId)return null;
 const notes=[];
 for(const part of m[2].split(/^##\s*指摘[ \t]*[0-9０-９]+[^\n]*$/m).slice(1)){
  const z=Object.create(null);let field='';
  for(const line of part.trim().split('\n')){
   if(/^##/.test(line))break;
   const f=line.match(/^[ \t]*[-*・]?[ \t]*(場所|項目|重さ|直す資料|問題|修正前|修正案)[ \t]*[:：][ \t]?(.*)$/);
   if(f){field=f[1];z[field]=f[2]}else if(field)z[field]+='\n'+line
  }
  if(z.場所&&z.問題)notes.push(z)
 }
 const unresolved=m[2].match(/^##[ \t]*未決[^\n]*\n([\s\S]*?)(?=^##|(?![\s\S]))/m);
 return {meta,notes,open:unresolved?unresolved[1].split('\n').filter(line=>/^\s*[-*・]/.test(line)).map(line=>line.replace(/^\s*[-*・]\s*/,'')):[]}
}


function linkedReview(row){
 if(!row||!/^---/m.test(row.text))return;
 const r=readReview(row.text);if(!r)return;
 const p=project(),m=r.meta,request=p.v2.requests.find(z=>z.id===m.requestId&&z.type===m.kind);
 if(!request||m.workId!==p.id||(request.chapterId||'')!==(m.episodeId||''))return;
 const ch=p.chapters.find(z=>z.id===m.episodeId);
 if(!ch&&m.kind!=='workcheck')return;
 return {...r,request,ch}
}
function answerButton(row){
 const r=linkedReview(row);if(!r)return '';
 return vb('結果を見る（'+(r.notes.length+r.open.length)+'件）','reviewOpen',xid(row.id),'primary')
}


function reviewTarget(r,n){
 if(r.meta.kind==='namecheck')return 'text';
 if(!['imagecheck','artcheck'].includes(r.meta.kind))return '';
 return n.直す資料==='テキストネーム'?'text':n.直す資料==='画像ネーム'?'image':''
}

function reviewPlan(r,choices){
 const changes=new Map();
 for(const [i,n] of r.notes.entries()){
  const choice=choices[i];if(choice?.state!=='採用')continue;
  const pos=Number(n.場所.normalize('NFKC').match(/^\s*(\d+)\s*(?:ページ|[pP])/i)?.[1])-1;
  const type=reviewTarget(r,n),pg=r.ch?.pages[pos],old=pg?.v2.versions.find(x=>type&&x.type===type&&x.id===pg.v2.adopted[type]);
  const src=n.修正前,dst=choice.edit??n.修正案;
  const stop=s=>{throw Error('指摘'+(i+1)+'：'+s)};
  if(!old||!src||!dst?.trim())stop('対象の正式版または修正文がありません');
  if(r.request.refs&&(pg.id!==r.request.refs[pos]?.page||old.id!==r.request.refs[pos]?.[type==='text'?'version':'image']))stop('依頼後にページまたは正式版が変わりました。再度チェックを依頼してください');
  if(type==='text'&&pg.dialogue&&pg.dialogue!==old.text)stop('編集中の本文と正式版が異なります');
  const start=old.text.indexOf(src),end=start+src.length;
  if(start<0||old.text.lastIndexOf(src)!==start)stop('修正前の文が一意に見つかりません');
  if(!changes.has(old))changes.set(old,{pg,type,old,edits:[]});
  const {edits}=changes.get(old);
  if(edits.some(e=>e.start<end&&e.end>start))stop('ほかの修正と範囲が重なります');
  edits.push({start,end,dst})
 }
 for(const c of changes.values()){
  const pg=c.pg;
  c.text=c.old.text;
  for(const e of c.edits.sort((a,b)=>b.start-a.start))c.text=c.text.slice(0,e.start)+e.dst+c.text.slice(e.end);
  if(c.text.length>30000||pg.v2.versions.length+[...changes.values()].filter(x=>x.pg===pg).length>1000)throw Error('文字数または版数の上限を超えます')
 }
 return changes
}

function reviewExceptions(ch,type){
 const keep=new Set();
 for(const row of project().v2.inbox){
  if(!row.choices?.length)continue;
  const r=linkedReview(row);if(!r||r.ch!==ch||r.meta.kind!==type)continue;
  r.notes.forEach((n,i)=>{if(row.choices[i]?.state==='わざと')keep.add(n.場所+' '+n.問題)})
 }
 return [...keep].join('\n')
}
async function showReview(row){
 const r=linkedReview(row);if(!r)return;
 const p=project(),{ch,meta,notes,request}=r;
 const text=meta.kind==='namecheck',choices=notes.map((_,i)=>({...row.choices?.[i]}));
 let next=false,applied=false;
 const answer=await dialog('整合性チェックの結果','<strong>'+esc(request.title)+'</strong><div id="reviewCounts"></div><div id="reviewNotes" class="stack"></div><div id="reviewDecisions"></div><div id="reviewResult" role="status"></div><div class="actions"><button type="button" id="reviewApply" class="primary"></button><button type="button" id="reviewRetry">もう一度依頼する</button></div>',d=>{
  prepareMerge(d);
  const ok=d.querySelector('button[value=ok]'),apply=X('reviewApply'),box=X('reviewNotes'),msg=X('reviewResult');
  ok.textContent='判断を保存';
  X('reviewCounts').textContent=['要修正','注意','確認'].map(t=>t+' '+notes.filter(n=>n.重さ===t).length).join('　');
  const action=(key,label)=>'<button type="button" class="secondary" data-decision="'+key+'">'+label+'</button>';
  const renderNote=i=>{
   const n=notes[i],c=choices[i],el=X('note'+i);
   el.innerHTML='<strong>'+esc((i+1)+' ・ '+(n.重さ||'確認')+' ・ '+n.場所)+'</strong><p>'+esc(n.項目||'')+(n.直す資料?' ・ 直す所：'+esc(n.直す資料):'')+'</p><p>'+esc(n.問題)+'</p>'+
    (n.修正前?'<small>修正前</small><p>'+esc(n.修正前)+'</p>':'')+
    (c.edit||n.修正案?'<small>修正案</small><p>'+esc(c.edit||n.修正案)+'</p>':'')+
    '<div class="actions">'+(c.state?esc(c.state==='採用'?'採用 ・ 未反映':c.state)+(c.state==='反映済み'?'':action('reset','決め直す')):
    (reviewTarget(r,n)&&n.修正前?action('edit','手で直す')+(n.修正案?action('accept','採用'):''):action('seen',!text&&['BLOCKING','絵'].includes(n.直す資料)?'直した':'確認済みにする'))+action('skip','見送る'))+'</div>'
  };
  const update=()=>{
   const count=choices.filter(c=>c.state==='採用').length;
   apply.hidden=!count;apply.style.display=count?'':'none';apply.textContent='採用した'+count+'件を反映'
  };
  box.innerHTML=notes.map((_,i)=>'<article class="candidate" data-note="'+i+'" id="note'+i+'"></article>').join('');
  notes.forEach((_,i)=>renderNote(i));update();
  box.onclick=e=>{
   const key=e.target.dataset.decision;if(!key)return;
   const el=e.target.closest('[data-note]'),i=+el.dataset.note,c=choices[i];
   msg.textContent='';
   if(key==='edit'){
    el.querySelector('.actions').innerHTML='<label class="field">修正後の文章<textarea rows="4"></textarea></label>'+action('edited','この文を採用')+action('reset','やめる');
    el.querySelector('textarea').value=notes[i].修正案||notes[i].修正前;return
   }
   if(key==='skip'){el.querySelector('.actions').innerHTML='見送る理由'+['わざと','後で直す','その他'].map(s=>action(s,s)).join('')+action('reset','やめる');return}
   if(key==='edited'){
    const edit=el.querySelector('textarea').value;
    if(!edit.trim()||edit.length>30000){msg.textContent='修正後の文章は1〜30,000字で入力してください';return}
    c.edit=edit
   }
   if(key==='reset')choices[i]={};
   else c.state=key==='accept'||key==='edited'?'採用':key==='seen'?(e.target.textContent==='直した'?'修正済み':'確認済み'):key;
   renderNote(i);update()
  };
  X('reviewDecisions').innerHTML=r.open.length?'<h3>未決事項</h3>'+r.open.map((s,i)=>'<label class="row"><input type="checkbox" style="width:auto" data-open="'+i+'">'+esc(s)+' を決定事項に登録</label>').join(''):'';
  X('reviewRetry').onclick=()=>{next=true;ok.click()};
  apply.onclick=()=>{
   try{
    const changes=reviewPlan(r,choices);
    if(!changes.size)return;
    msg.innerHTML='<p>'+[...changes.values()].map(({pg,type})=>esc(pg.title)+' '+(type==='image'?'画像ネームの指示文（絵は維持）':'テキストネーム')).join('、')+' を新しい正式版にします。旧版も残ります。</p><button type="button" id="commitReview" class="primary">反映する</button> <button type="button" id="cancelReview">やめる</button>';
    X('cancelReview').onclick=()=>msg.replaceChildren();
    X('commitReview').onclick=()=>{
     if(applied)return;
     applied=true;
     for(const z of changes.values()){const {pg,type}=z;
      const a=createRecord('整合性修正 ・ '+z.old.title.slice(0,265),z.text,{type,image:z.old.image||'',from:z.old.id,source:meta.sourceAI||'整合性チェック',memo:request.title});
      pg.v2.versions.unshift(a);recordAdoption(pg,ch,type,a.id,'整合性修正');if(type==='text')pg.dialogue=a.text
     }
     for(const c of choices)if(c.state==='採用')c.state='反映済み';
     saveChoices();ok.click()
    };
    msg.scrollIntoView({block:'nearest'})
   }catch(e){msg.textContent=e.message;msg.scrollIntoView({block:'nearest'})}
  }
 });
 if(!answer)return;
 function saveChoices(){
 row.choices=choices;
 const complete=!!(choices.length||r.open.length)&&choices.every(c=>c.state&&c.state!=='採用');
 request.status=complete?'チェック済み':'回答あり';
 if(complete)row.status='registered';
 save()
 }
 if(!applied)saveChoices();
 for(const el of document.querySelectorAll('dialog [data-open]:checked')){
  const s=r.open[+el.dataset.open];
  if(p.v2.decisions.length<300&&!p.v2.decisions.some(x=>x.text===s&&x.from===row.id))p.v2.decisions.unshift(createRecord(s.slice(0,70),s,{from:row.id,source:request.title}))
 }
 done(applied?'新しい正式版に反映しました':'判断を保存しました');
 if(next){if(ch&&chapter()!==ch){chapterId=ch.id;pageId=ch.pages[0].id;panelIndex=0;figureId=selectedOverlay='';undoBoard=[];redoStack=[]}await reviewDraft(Object.keys(reviewKinds).find(k=>reviewKinds[k]===meta.kind))}
}


const dossierSections=['基本プロフィール','好み・特技・能力','外見','イメージカラー','作画ルール','声・動き','人格・内面','口調・セリフ','人生の出来事','人間関係','出演作品','参考画像','プロンプト'];
const dossierPurposes=['漫画制作','イラスト制作','アニメ制作','ゲーム制作','LINEスタンプ','グッズ制作','キャラクター紹介'];
const dossierAIs=['指定しない','Claude','Nano Banana 3','ChatGPT Image 2.6'];
const dossierDefaults=[[0,2,3,4,6,7,9,10],[0,2,3,4,11,12],[0,2,3,4,5,6,7,11],[0,1,6,7,11],[2,3,4,7,11,12],[0,2,3,4,11],[0,1,6,10]];
function dossierSettings(){
 const menu=(key,name,arr)=>'<label class="field">'+name+'<select id="'+key+'">'+arr.map(x=>'<option>'+x+'</option>').join('')+'</select></label>';
 return '<div id="briefForm" class="stack"><div class="split">'+menu('briefUse','用途',dossierPurposes)+menu('briefAI','依頼先',dossierAIs)+'</div><details><summary>細かい設定</summary><div id="briefScopes"></div><div class="actions">'+dossierSections.map((x,i)=>'<label><input type="checkbox" style="width:auto" data-section47="'+i+'"> '+x+'</label>').join('')+'</div><button id="briefReset" type="button" class="secondary">おすすめに戻す</button></details><div class="actions">'+['仮設定も含める','前置き文を付ける','作品情報を付ける'].map((x,i)=>'<label><input style="width:auto" type="checkbox" id="briefOpt'+i+'" '+(i===1?'checked':'')+'> '+x+'</label>').join('')+'</div>'+menu('briefFormat','形式',['Markdown','テキスト','JSON'])+'<small id="briefCount"></small></div>'
}
function dossierSetup(){
 const form=X('briefForm'),target=X('dossierTarget');
 target.add(new Option('複数の人物を選ぶ','@subset'));
 target.closest('label').insertAdjacentHTML('afterend','<div id="subsetList" class="actions" style="display:none">'+project().characters.map((c,i)=>'<label><input type="checkbox" style="width:auto" id="subset'+i+'"> '+esc(c.name)+'</label>').join('')+'</div>');
 X('subsetList').onchange=()=>{scopes();redraw()};
 X('briefUse').value='イラスト制作';
 const redraw=()=>{
  const z=buildBrief();
  X('dossierPreview').value=z.preview;
  X('briefCount').textContent=z.data.characters.length+'人 ・ '+z.preview.length+'文字 ・ 画像 '+z.media.length+'枚';
  X('briefPrompts').style.display=chosenDossier().length&&z.chosen.has(12)?'':'none';
  X('briefImages').hidden=!z.chosen.has(11);
  X('briefImages').style.display=z.chosen.has(11)?'':'none'
 };
 const reset=()=>{
  const a=X('briefAI').selectedIndex,checked=a===1?[0,6,7,8,9,10]:a?[0,2,3,4,11]:dossierDefaults[X('briefUse').selectedIndex];
  for(const el of form.querySelectorAll('[data-section47]'))el.checked=checked.includes(+el.dataset.section47);
  redraw()
 };
 const picks=new Map();let previous=[],worldId='';
 const remember=(chars,restore)=>{
  chars.forEach((c,i)=>{
   const item=picks.get(c.id)||{};
   const field=(key,el)=>{
    if(!el)return;
    const attr=el.type==='checkbox'?'checked':'value';
    if(!restore)item[key]=el[attr];else if(Object.hasOwn(item,key))el[attr]=item[key]
   };
   field('variant',X('briefVariant'+i));
   briefPictures(c).forEach((a,j)=>field('img'+j,X('briefImg'+i+'_'+j)));
   project().v2.prompts.filter(a=>promptMembers(a).includes(c.id)).forEach((a,j)=>field('prompt'+j,X('briefPrompt'+i+'_'+j)));
   picks.set(c.id,item)
  })
 };
 const scopes=()=>{
  remember(previous,false);
  X('subsetList').style.display=target.value==='@subset'?'':'none';
  const chars=chosenDossier(),worlds=new Map(chars.flatMap(c=>branchRows(c,'worlds').map(w=>[w.id,w.title])));
  const opts=list=>'<option value="">基本設定</option>'+list.map(([k,t])=>'<option value="'+esc(k)+'">'+esc(t)+'</option>').join('');
  X('briefScopes').innerHTML='<label class="field">世界線<select id="briefWorld">'+opts([...worlds])+'</select></label>'+chars.map((c,i)=>c.v2.variants.length?'<label class="field">'+esc(c.name)+' の派生デザイン<select id="briefVariant'+i+'">'+opts(c.v2.variants.map(v=>[v.id,v.title]))+'</select></label>':'').join('')+'<div id="briefImages" class="actions">'+chars.map((c,i)=>briefPictures(c).map((a,j)=>'<label><input type="checkbox" style="width:auto" id="briefImg'+i+'_'+j+'" checked> '+esc(c.name+' / '+a.title)+'</label>').join('')).join('')+'</div>';
  X('briefScopes').insertAdjacentHTML('beforeend','<div id="briefPrompts" class="actions">'+chars.map((c,i)=>project().v2.prompts.filter(x=>promptMembers(x).includes(c.id)).map((x,j)=>'<label><input style="width:auto" type="checkbox" id="briefPrompt'+i+'_'+j+'" checked> '+esc(c.name+' / '+x.title)+'</label>').join('')).join('')+'</div>');
  if(worlds.has(worldId))X('briefWorld').value=worldId;
  X('briefWorld').onchange=e=>worldId=e.target.value;
  remember(chars,true);previous=chars;
 };
 form.onchange=e=>['briefUse','briefAI'].includes(e.target.id)?reset():redraw();
 X('briefReset').onclick=reset;target.onchange=()=>{scopes();redraw()};scopes();reset()
}
function briefPictures(c){return materialRecords().filter(a=>a.image&&a.links.includes(c.id)).sort((a,b)=>Number(b.reference||0)-Number(a.reference||0)).map(a=>({...a,isOfficial:!!a.official?.includes(c.id)}))}

function buildBrief(){
 const p=project(),chosen=new Set([...X('briefForm').querySelectorAll('[data-section47]:checked')].map(e=>+e.dataset.section47)),purpose=X('briefUse').value,ai=X('briefAI').value;
 const media=[],data={app:'いちごろ漫画工房',purpose,ai,characters:[]};
 if(X('briefOpt1').checked)data.preamble=purpose+'のための人物資料です。'+(ai==='Claude'?'登場人物ごとの話し方や関係を保ってください。':ai==='指定しない'?'設定に沿って制作してください。':'参考画像と作画ルールに沿い、顔立ちや衣装の一貫性を保ってください。')+'不明点は確認してください。';
 if(X('briefOpt2').checked)data.work={name:p.name,setting:p.setting,synopsis:p.v2.synopsis};
 const app=FIELDS.appearance,groups=[[...FIELDS.profile.slice(0,14),'自由メモ'],FIELDS.profile.slice(14,19),[...app.slice(0,13),'シルエット'],['イメージカラー'],app.slice(15,17),app.slice(17),FIELDS.personality,FIELDS.speech];
 const standard=new Set(groups.flat());
 for(const [i,c] of chosenDossier().entries()){
  const v=c.v2,world=branchRows(c,'worlds').find(w=>w.id===X('briefWorld').value),variant=v.variants.find(x=>x.id===X('briefVariant'+i)?.value);
  const fields={...v.fields,...world?.fields,...variant?.fields},person={name:c.name,tags:v.tags,sections:[],images:[]};
  if(world)person.world=world.title;if(variant)person.variant=variant.title;
  const add=(k,items)=>{if(chosen.has(k)&&items.length)person.sections.push({title:dossierSections[k],items})};
  groups.forEach((names,k)=>{
   const items=[];
   for(const key of k?names:[...names,...Object.keys(fields).filter(s=>!standard.has(s))]){
    const f=fields[key],draft=f?.status==='draft';
    if(!f?.value||draft&&!X('briefOpt0').checked)continue;
    const palette=k===3&&!world?.fields?.[key]&&!variant?.fields?.[key]&&v.palette?.length?v.palette.map(t=>[t.name,t.hex].filter(Boolean).join(' ')).join(' / '):'';
    items.push({label:nativeLabels[key]||key,value:palette||f.value,draft})
   }
   add(k,items)
  });
  const entry=(label,value)=>({label,value,draft:false});
  add(8,v.life.map(x=>entry([x.date,x.title].filter(Boolean).join(' '),x.text)));
  add(9,p.relations.filter(r=>r.from===c.id||r.to===c.id).map(r=>entry([r.from,r.to].map(k=>p.characters.find(z=>z.id===k)?.name||'?').join(' → '),relationInfo(r))));
  add(10,v.appearances.map(x=>entry(x.title,x.text)));
  if(chosen.has(11))briefPictures(c).forEach((a,j)=>{
   if(!X('briefImg'+i+'_'+j)?.checked)return;
   const file=(i+1)+'_'+fileName(c.name)+'/参考画像/'+(j+1)+'_'+fileName(a.title)+'.'+imageExt(a.image);
   person.images.push({name:a.title,category:a.category,file,official:a.isOfficial});
   media.push({i,file,src:a.image})
  });
  add(12,p.v2.prompts.filter(x=>promptMembers(x).includes(c.id)).filter((x,j)=>X('briefPrompt'+i+'_'+j)?.checked).map(x=>entry(x.title,x.text)));
  data.characters.push(person)
 }
 const format=X('briefFormat').value;
 return {data,chosen,media,preview:briefText(data,format)}
}
function briefText(data,format='Markdown'){
 if(format==='JSON')return JSON.stringify(data,null,2);
 const md=format==='Markdown',lines=[(md?'# ':'■ ')+data.purpose+' ・ '+data.ai];
 if(data.preamble)lines.push('',data.preamble);
 if(data.work)lines.push('',data.work.name,data.work.setting,data.work.synopsis);
 for(const c of data.characters){
  lines.push('',(md?'## ':'◆ ')+[c.name,c.world,c.variant].filter(Boolean).join(' ・ '));
  if(c.tags.length)lines.push('タグ：'+c.tags.join('、'));
  for(const s of c.sections){
   lines.push('',(md?'### ':'【')+s.title+(md?'':'】'));
   for(const a of s.items)lines.push((md?'- **'+a.label+'**':'・'+a.label)+'：'+a.value+(a.draft?'（仮）':''))
  }
  if(c.images.length)lines.push('',md?'### 参考画像':'【参考画像】',...c.images.map(a=>'- '+a.file))
 }
 return lines.join('\n')
}
function briefBundle(){
 const {data,media}=buildBrief(),files={'00_はじめにお読みください.md':'# いちごろ漫画工房\n\n全体の設定資料と、人物別のフォルダがあります。画像のパスは各資料を起点にしています。外部に渡す前に、選択内容を確認してください。','全体_設定資料.md':briefText(data),'全体_設定資料.json':briefText(data,'JSON')};
 data.characters.forEach((c,i)=>{
  const root=(i+1)+'_'+fileName(c.name)+'/',one={...data,characters:[{...c,images:c.images.map(x=>({...x,file:x.file.slice(root.length)}))}]};
  files[root+'設定資料.md']=briefText(one);files[root+'設定資料.json']=briefText(one,'JSON');
  const prompts=c.sections.find(s=>s.title==='プロンプト');
  if(prompts)files[root+'プロンプト.txt']=prompts.items.map(x=>x.label+'\n'+x.value).join('\n\n');
  for(const a of media.filter(x=>x.i===i))files[a.file]=Uint8Array.from(atob(a.src.split(',')[1]),ch=>ch.charCodeAt(0))
 });
 return zipStore(files)
}

const outputTypes=['漫画','アニメーション','動画','イラスト','LINEスタンプ','アクリルスタンド','ポスター','BOOTHグッズ','SNS投稿','ゲーム素材','その他'];
const outputStates=['未公開','制作中','公開済み'];
function outputOptions(keys,current){return keys.map(x=>'<option '+(current===x?'selected':'')+'>'+esc(x)+'</option>').join('')}
function outputFiles(a){
 return listLimit(a,100).filter(f=>typeof f.bytes==='string'&&f.bytes.length<28000000&&/^[A-Za-z0-9+/]*={0,2}$/.test(f.bytes)&&f.bytes.length%4===0).map(f=>({name:textLimit(f.name,250),mime:textLimit(f.mime,120),bytes:f.bytes}))
}
function outputPreview(f){
 const src=['image/png','image/jpeg','image/webp'].includes(f.mime)?'data:'+f.mime+';base64,'+f.bytes:'';
 return (src?'<img class="asset-preview" alt="" loading="lazy" style="max-height:150px" src="'+src+'">':'')+esc(f.name)
}
function showOutputs(){
 const p=project(),rows=p.v2.outputs;
 xPage('cast','outputs','成果物','この作品で制作したものを記録します。公開状況を変えても外部には送信されません。',section('絞り込み','<div class="split"><label class="field">タイトル・メモ・作品名<input id="outQuery" type="search"></label><label class="field">公開状況<select id="outStatus"><option value="">すべて</option>'+outputOptions(outputStates)+'</select></label><label class="field">種類<select id="outType"><option value="">すべて</option>'+outputOptions(outputTypes)+'</select></label><label class="field">使用キャラ<select id="outWho"><option value="">全員</option>'+charOptions('')+'</select></label></div>',vb('素材に戻る','outputBack')+vb('成果物を登録','outputEdit','','primary'))+'<div class="stack" id="outList" style="margin-top:14px;overflow-wrap:anywhere"></div>');
 function draw(){
  const list=rows.filter(x=>(!X('outStatus').value||x.status===X('outStatus').value)&&(!X('outType').value||x.type===X('outType').value)&&(!X('outWho').value||x.tags.includes(X('outWho').value))&&matches(X('outQuery').value,x.title,x.text,state.projects.find(z=>z.id===x.from)?.name));
  X('outList').innerHTML='<p>'+list.length+'件</p>'+list.map(x=>{
   const work=state.projects.find(z=>z.id===x.from);
   const link=/^https?:\/\/[^\s]+$/i.test(x.memo)?'<a href="'+esc(x.memo)+'" rel="noopener noreferrer" target="_blank">公開先を開く</a>':'';
   return '<article class="candidate"><h3>'+esc(x.title)+'</h3><small>'+esc([x.status,x.type,x.date,work?.name].filter(Boolean).join(' ・ '))+'</small><p>'+esc(p.characters.filter(c=>x.tags.includes(c.id)).map(c=>c.name).join('、'))+'</p><p>'+esc(x.text)+'</p>'+link+'<div class="actions">'+x.files.map((f,i)=>vb((!i?'表紙 ・ ':'')+outputPreview(f),'outputFile',xid(x.id)+' '+xkind(i))+(i?vb('表紙にする','outputCover',xid(x.id)+' '+xkind(i)):'')).join('')+'</div><div class="actions">'+vb('編集','outputEdit',xid(x.id))+vb('ごみ箱へ','outputTrash',xid(x.id),'danger')+'</div></article>'
  }).join('')
 }
 for(const key of ['outQuery','outStatus','outType','outWho'])X(key).oninput=draw;
 draw()
}

async function editOutput(old){
 const p=project(),assets=materialRecords().filter(a=>a.image||a.files?.length);
 const today=new Date();today.setMinutes(today.getMinutes()-today.getTimezoneOffset());
 const a=old||{title:'',date:today.toISOString().slice(0,10),type:'漫画',status:'未公開',tags:[],text:'',memo:'',from:p.id,files:[]};
 const form='<label class="field">タイトル<input name="title" required maxlength="300" value="'+esc(a.title)+'"></label><div class="split"><label class="field">種類<select name="type">'+outputOptions(outputTypes,a.type)+'</select></label><label class="field">公開状況<select name="status">'+outputOptions(outputStates,a.status)+'</select></label></div><label class="field">制作日<input name="date" type="date" value="'+esc(a.date)+'"></label><label class="field">関連作品<select name="from"><option value="">なし</option>'+state.projects.map(z=>'<option value="'+esc(z.id)+'" '+(z.id===a.from?'selected':'')+'>'+esc(z.name)+'</option>').join('')+'</select></label><fieldset><legend>使用キャラ</legend>'+p.characters.map((c,i)=>'<label class="row output-choice"><input type="checkbox" data-outcast="'+i+'" '+(a.tags.includes(c.id)?'checked':'')+'>'+esc(c.name)+'</label>').join('')+'</fieldset><label class="field">公開URL<input type="url" name="memo" pattern="https?://.+" maxlength="3000" value="'+esc(a.memo)+'" placeholder="https://"></label><label class="field">メモ<textarea name="text" maxlength="30000">'+esc(a.text)+'</textarea></label><label class="field">ファイルを追加（複数可）<input type="file" id="outFiles" multiple></label>'+
 a.files.map((f,i)=>'<label class="row output-choice"><input type="checkbox" checked data-keepfile="'+i+'">残す '+esc(f.name)+'</label>').join('')+
 '<details id="outLibrary"><summary>ライブラリから追加</summary><input id="outFilter" placeholder="素材名・カテゴリー">'+assets.map((m,i)=>'<label class="row output-choice"><input type="checkbox" data-outasset="'+i+'">'+esc(m.title+' ・ '+m.category)+'</label>').join('')+'</details>';
 const result=await dialog(old?'成果物を編集':'成果物を登録',form,d=>{
  prepareMerge(d);
  X('outFilter').oninput=e=>{for(const el of d.querySelectorAll('[data-outasset]'))el.parentElement.style.display=matches(e.target.value,el.parentElement.textContent)?'':'none'}
 });
 if(!result||!result.title.trim())return;
 const tags=[...document.querySelectorAll('dialog [data-outcast]:checked')].map(e=>p.characters[+e.dataset.outcast].id);
 const files=a.files.filter((_,i)=>document.querySelector('[data-keepfile="'+i+'"]').checked);
 for(const el of document.querySelectorAll('dialog [data-outasset]:checked')){
  const m=assets[+el.dataset.outasset];if(!m.image){files.push({...m.files[0]});continue}files.push({name:fileName(m.title)+'.'+imageExt(m.image),bytes:m.image.split(',')[1],mime:m.image.slice(5,m.image.indexOf(';'))})
 }
 const selected=[...X('outFiles').files];
 if(files.length+selected.length>100||selected.some(f=>f.size>20*1024*1024)||files.reduce((n,f)=>n+f.bytes.length,0)+selected.reduce((n,f)=>n+4*Math.ceil(f.size/3),0)>64000000){toast('添付は100件まで、1件20MiB以内、合計約48MB以内です');return}
 for(const f of selected){
  const data=await new Promise((resolve,reject)=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.onerror=()=>reject(fr.error);fr.readAsDataURL(f)});
  files.push({name:f.name.slice(0,250),mime:f.type,bytes:data.slice(data.indexOf(',')+1)})
 }
 const before=p.v2.outputs;
 if(!old&&before.length>=300){toast('登録上限です');return}
 const item={...createRecord(),...a,...result,tags,files};
 p.v2.outputs=old?before.map(x=>x===old?item:x):[item,...before];
 if(!await flush()){p.v2.outputs=before;toast('保存領域が不足しています。登録を取り消しました');return}
 showOutputs()
}
