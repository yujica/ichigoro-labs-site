'use strict';
let redoStack=[],boardMode='normal',selectedOverlay='',overlayDrag=null,boardPanelTab='objects';
const PARTS=['顔（正面）','顔（斜め前）','顔（横）','顔（斜め後ろ）','顔（後ろ）','目元','口元','顔アイコン','手（開く）','手（握る）','手（指さす）','手（つかむ）','足（横）','足（正面）','スマートフォン','本','机','椅子','カップ','かばん'];
const SHAPES={round:'楕円',soft:'角丸',dotted:'点線',wavy:'波線',flash:'閃光',uni:'ウニ',double:'二重線',electric:'稲妻',rect:'四角',thought:'心の声',burst:'ギザギザ',none:'枠なし'};
const oldRect=rectFor;
function unbledRect(i,b=page().board){if(b.customRects?.[i]){const[x,y,w,h]=b.customRects[i];return {x:M+x*(PW-2*M),y:M+y*(PH-2*M),w:w*(PW-2*M),h:h*(PH-2*M)}}return oldRect(i,b)};
const sides={top:'上',left:'左',right:'右',bottom:'下'};
rectFor=function(i,b=page().board){
 const m=b.templateCanvas?M:0,r=unbledRect(i,b),edges=b.panels[i]?.v2?.bleed||[];
 if(edges.includes('left')){r.w+=r.x-m;r.x=m}
 if(edges.includes('top')){r.h+=r.y-m;r.y=m}
 if(edges.includes('right'))r.w=PW-m-r.x;
 if(edges.includes('bottom'))r.h=PH-m-r.y;
 return r;
};
function bleedTools(v){
 return '<div><strong>断ち切り</strong><p class="muted">選んだ辺をページ端まで伸ばします。もう一度押すと戻ります。</p><div class="actions">'+Object.entries(sides).map(([k,n])=>vb(n,'bleedSide',xkind(k)+' aria-pressed="'+v.bleed.includes(k)+'" '+(v.locked?'disabled':''),v.bleed.includes(k)?'primary':'secondary')).join('')+'</div></div>';
}
function stackIndices(b){
 return b.panels.map((_,i)=>i).sort((i,j)=>(b.panels[i].v2?.depth??0)-(b.panels[j].v2?.depth??0)||i-j);
}
function frontPanel(b,x,y){
 return stackIndices(b).reverse().find(i=>inPanel(b.panels[i],rectFor(i,b),x,y))??-1;
}
function movePanelLayer(b,i,mode){
 const order=stackIndices(b),at=order.indexOf(i),top=order.length-1;
 const to=clamp(({front:top,up:at+1,down:at-1,back:0})[mode],0,top);
 if(to===at)return false;
 pushUndo();order.splice(at,1);order.splice(to,0,i);
 order.forEach((index,n)=>b.panels[index].v2.depth=n);
 return true;
}
function panelStackTools(){
 const b=page().board,at=stackIndices(b).indexOf(panelIndex),last=b.panels.length-1;
 return '<div><strong>コマの重なり順</strong><p class="muted">奥から '+(at+1)+' / '+(last+1)+' 枚目</p><div class="actions">'+[['back','最背面'],['down','一つ奥へ'],['up','一つ手前へ'],['front','最前面']].map(([k,title])=>vb(title,'panelLayer',xkind(k)+((['down','back'].includes(k)?at===0:at===last)?' disabled':''))).join('')+'</div></div>';
}
const compositionGroups=[
 ['基本',['1コマ','上下2段','左右2列','3段','上1・下2','上2・下1','縦4段','2列×2段','1・2・1','2・1・2','1・2・2','1・2・1・1','2列×3段','3・1・2']],
 ['導入',['風景から始める','寄りの連続','大枠に小窓','左の縦長と右2段']],
 ['会話',['4段の対話','全景とアップ','左2段と右の縦長','余白でひと呼吸']],
 ['動き',['斜めの大枠','斜線と特大枠','横長と斜め2列','傾いた主役枠']],
 ['見せ場',['縦のぶち抜き','枠を越える人物','集中線','大きなアップ','終わりの黒ベタ']],
 ['間・情報',['枠を抜く','白と黒の対比','解説と縦長','重ねた小窓','背景でつなぐ']]
];
const compositions=compositionGroups.flatMap(([group,labels])=>labels.map(label=>({group,label})));
function gallery36(){
 return '<label class="field">コマ割り<select name="composition">'+compositionGroups.map(([g])=>'<optgroup label="'+g+'">'+compositions.map(({label,group},i)=>group===g?'<option value="'+i+'">'+label+'</option>':'').join('')+'</optgroup>').join('')+'</select></label><div class="composition-grid"></div>'
}
// Coordinates at square size, plus the measured change over 778 units of extra height.
const frameMetrics=[[["",60,70,940,70,940,[930,778],60,[930,778]]],[["",60,70,940,70,940,[485,389],60,[485,389]],["",60,[515,389],940,[515,389],940,[930,778],60,[930,778]]],[["",60,70,490,70,490,[930,778],60,[930,778]],["",510,70,940,70,940,[930,778],510,[930,778]]],[["",60,70,940,70,940,[336.6667,259.3333],60,[336.6667,259.3333]],["",60,[366.6667,259.3333],940,[366.6667,259.3333],940,[633.3333,518.6667],60,[633.3333,518.6667]],["",60,[663.3333,518.6667],940,[663.3333,518.6667],940,[930,778],60,[930,778]]],[["",60,70,940,70,940,[522.7273,424.3636],60,[522.7273,424.3636]],["",60,[552.7273,424.3636],490,[552.7273,424.3636],490,[930,778],60,[930,778]],["",510,[552.7273,424.3636],940,[552.7273,424.3636],940,[930,778],510,[930,778]]],[["",60,70,490,70,490,[447.2727,353.6364],60,[447.2727,353.6364]],["",510,70,940,70,940,[447.2727,353.6364],510,[447.2727,353.6364]],["",60,[477.2727,353.6364],940,[477.2727,353.6364],940,[930,778],60,[930,778]]],[["",60,70,940,70,940,[262.5,194.5],60,[262.5,194.5]],["",60,[292.5,194.5],940,[292.5,194.5],940,[485,389],60,[485,389]],["",60,[515,389],940,[515,389],940,[707.5,583.5],60,[707.5,583.5]],["",60,[737.5,583.5],940,[737.5,583.5],940,[930,778],60,[930,778]]],[["",60,70,490,70,490,[485,389],60,[485,389]],["",510,70,940,70,940,[485,389],510,[485,389]],["",60,[515,389],490,[515,389],490,[930,778],60,[930,778]],["",510,[515,389],940,[515,389],940,[930,778],510,[930,778]]],[["",60,70,940,70,940,[336.6667,259.3333],60,[336.6667,259.3333]],["",60,[366.6667,259.3333],490,[366.6667,259.3333],490,[633.3333,518.6667],60,[633.3333,518.6667]],["",510,[366.6667,259.3333],940,[366.6667,259.3333],940,[633.3333,518.6667],510,[633.3333,518.6667]],["",60,[663.3333,518.6667],940,[663.3333,518.6667],940,[930,778],60,[930,778]]],[["",60,70,450.9091,70,450.9091,[345.8621,268.27579999999995],60,[345.8621,268.27579999999995]],["",470.9091,70,940,70,940,[345.8621,268.27579999999995],470.9091,[345.8621,268.27579999999995]],["",60,[375.8621,268.27579999999995],940,[375.8621,268.27579999999995],940,[624.1379,509.7242000000001],60,[624.1379,509.7242000000001]],["",60,[654.1379,509.7242000000001],529.0909,[654.1379,509.7242000000001],529.0909,[930,778],60,[930,778]],["",549.0909,[654.1379,509.7242000000001],940,[654.1379,509.7242000000001],940,[930,778],549.0909,[930,778]]],[["",60,70,940,70,940,[336.6667,259.3333],60,[336.6667,259.3333]],["",60,[366.6667,259.3333],490,[366.6667,259.3333],490,[633.3333,518.6667],60,[633.3333,518.6667]],["",510,[366.6667,259.3333],940,[366.6667,259.3333],940,[633.3333,518.6667],510,[633.3333,518.6667]],["",60,[663.3333,518.6667],490,[663.3333,518.6667],490,[930,778],60,[930,778]],["",510,[663.3333,518.6667],940,[663.3333,518.6667],940,[930,778],510,[930,778]]],[["",60,70,940,70,940,[268.9888,201.05609999999996],60,[268.9888,201.05609999999996]],["",60,[298.9888,201.05609999999996],490,[298.9888,201.05609999999996],490,[472.0225,375.8876000000001],60,[472.0225,375.8876000000001]],["",510,[298.9888,201.05609999999996],940,[298.9888,201.05609999999996],940,[472.0225,375.8876000000001],510,[472.0225,375.8876000000001]],["",60,[502.0225,375.8876000000001],940,[502.0225,375.8876000000001],940,[735.618,611.9100999999999],60,[735.618,611.9100999999999]],["",60,[765.618,611.9100999999999],940,[765.618,611.9100999999999],940,[930,778],60,[930,778]]],[["",60,70,490,70,490,[336.6667,259.3333],60,[336.6667,259.3333]],["",510,70,940,70,940,[336.6667,259.3333],510,[336.6667,259.3333]],["",60,[366.6667,259.3333],490,[366.6667,259.3333],490,[633.3333,518.6667],60,[633.3333,518.6667]],["",510,[366.6667,259.3333],940,[366.6667,259.3333],940,[633.3333,518.6667],510,[633.3333,518.6667]],["",60,[663.3333,518.6667],490,[663.3333,518.6667],490,[930,778],60,[930,778]],["",510,[663.3333,518.6667],940,[663.3333,518.6667],940,[930,778],510,[930,778]]],[["",60,70,340,70,340,[328.0645,250.96779999999995],60,[328.0645,250.96779999999995]],["",360,70,640,70,640,[328.0645,250.96779999999995],360,[328.0645,250.96779999999995]],["",660,70,940,70,940,[328.0645,250.96779999999995],660,[328.0645,250.96779999999995]],["",60,[358.0645,250.96779999999995],940,[358.0645,250.96779999999995],940,[641.9355,527.0321999999999],60,[641.9355,527.0321999999999]],["",60,[671.9355,527.0321999999999],490,[671.9355,527.0321999999999],490,[930,778],60,[930,778]],["",510,[671.9355,527.0321999999999],940,[671.9355,527.0321999999999],940,[930,778],510,[930,778]]],[["",60,70,940,70,940,[580.7692,478.76930000000016],60,[580.7692,478.76930000000016]],["",60,[610.7692,478.76930000000016],490,[610.7692,478.76930000000016],490,[930,778],60,[930,778]],["",510,[610.7692,478.76930000000016],940,[610.7692,478.76930000000016],940,[930,778],510,[930,778]]],[["",60,70,940,70,940,[402,311.20000000000005],60,[402,311.20000000000005]],["",60,[432,311.20000000000005],340,[432,311.20000000000005],340,[930,778],60,[930,778]],["",360,[432,311.20000000000005],640,[432,311.20000000000005],640,[930,778],360,[930,778]],["",660,[432,311.20000000000005],940,[432,311.20000000000005],940,[930,778],660,[930,778]]],[["",60,70,940,70,940,[640.625,534.875],60,[640.625,534.875]],["",60,[670.625,534.875],340,[670.625,534.875],340,[930,778],60,[930,778]],["",360,[670.625,534.875],640,[670.625,534.875],640,[930,778],360,[930,778]],["",660,[670.625,534.875],940,[670.625,534.875],940,[930,778],660,[930,778]],["",640.8,[95.8,23.340000000000003],904.8,[95.8,23.340000000000003],904.8,[285,194.5],640.8,[285,194.5]]],[["",60,70,546.087,70,546.087,[930,778],60,[930,778]],["",566.087,70,940,70,940,[485,389],566.087,[485,389]],["",566.087,[515,389],940,[515,389],940,[930,778],566.087,[930,778]]],[["",60,70,940,70,940,[262.5,194.5],60,[262.5,194.5]],["",60,[292.5,194.5],940,[292.5,194.5],940,[485,389],60,[485,389]],["",60,[515,389],490,[515,389],490,[707.5,583.5],60,[707.5,583.5]],["",510,[515,389],940,[515,389],940,[707.5,583.5],510,[707.5,583.5]],["",60,[737.5,583.5],490,[737.5,583.5],490,[930,778],60,[930,778]],["",510,[737.5,583.5],940,[737.5,583.5],940,[930,778],510,[930,778]]],[["",60,70,940,70,940,[276.4516,200.7742],60,[276.4516,200.7742]],["",60,[306.4516,200.7742],433.913,[306.4516,200.7742],433.913,[564.5161,451.74199999999996],60,[564.5161,451.74199999999996]],["",453.913,[306.4516,200.7742],940,[306.4516,200.7742],940,[564.5161,451.74199999999996],453.913,[564.5161,451.74199999999996]],["",60,[594.5161,451.74199999999996],940,[594.5161,451.74199999999996],940,[930,778],60,[930,778]]],[["",60,70,546.087,70,546.087,[485,389],60,[485,389]],["",60,[515,389],546.087,[515,389],546.087,[930,778],60,[930,778]],["",566.087,70,940,70,940,[930,778],566.087,[930,778]]],[["",60,70,490,70,490,[390,311.20000000000005],60,[390,311.20000000000005]],["",510,70,940,70,940,[390,311.20000000000005],510,[390,311.20000000000005]],["none",60,[420,311.20000000000005],940,[420,311.20000000000005],940,[580,466.79999999999995],60,[580,466.79999999999995]],["",60,[610,466.79999999999995],490,[610,466.79999999999995],490,[930,778],60,[930,778]],["",510,[610,466.79999999999995],940,[610,466.79999999999995],940,[930,778],510,[930,778]]],[["",60,70,940,70,940,[250.6452,175.67740000000003],60,[250.6452,175.67740000000003]],["",60,[280.6452,175.67740000000003],940,[280.6452,175.67740000000003],940,[495.7097,387.7451],60,[581.7097,465.54509999999993]],["",60,[611.7097,465.54509999999993],542.8,[563.5497,421.97709999999995],437.2,[930,778],60,[930,778]],["",562.8,[563.5497,421.97709999999995],940,[525.7097,387.7451],940,[930,778],457.2,[930,778]]],[["",60,70,551.6,70,428.4,[329.375,243.125],60,[329.375,243.125]],["",571.6,70,940,70,940,[329.375,243.125],448.4,[329.375,243.125]],["",60,[359.375,243.125],940,[359.375,243.125],940,[930,778],60,[930,778]]],[["",60,70,940,70,940,[346.6667,259.3333],60,[346.6667,259.3333]],["",60,[376.6667,259.3333],765.5385,[376.6667,259.3333],677.5385,[930,778],60,[930,778]],["",785.5385,[376.6667,259.3333],940,[376.6667,259.3333],940,[930,778],697.5385,[930,778]]],[["",60,70,721.5385,70,721.5385,[238.1021,162.2511],60,[185.6,114.75500000000002]],["",741.5385,70,940,70,940,[254.4,176.99499999999998],741.5385,[238.1021,162.2511]],["",60,[215.6,114.75500000000002],940,[284.4,176.995],940,[615.6,503.755],60,[684.4,565.995]],["",60,[714.4,565.995],534,[676.56,531.7630000000001],446,[930,778],60,[930,778]],["",554,[676.56,531.7630000000001],940,[645.6,503.755],940,[930,778],466,[930,778]]],[["",60,70,537.7778,70,537.7778,[336.6667,259.3333],60,[336.6667,259.3333]],["",60,[366.6667,259.3333],537.7778,[366.6667,259.3333],537.7778,[633.3333,518.6667],60,[633.3333,518.6667]],["",60,[663.3333,518.6667],537.7778,[663.3333,518.6667],537.7778,[930,778],60,[930,778]],["out",557.7778,70,940,70,940,[930,778],557.7778,[930,778]]],[["out",60,70,940,70,940,[580.7692,478.76930000000016],60,[580.7692,478.76930000000016]],["",60,[610.7692,478.76930000000016],418.3333,[610.7692,478.76930000000016],418.3333,[930,778],60,[930,778]],["",438.3333,[610.7692,478.76930000000016],940,[610.7692,478.76930000000016],940,[930,778],438.3333,[930,778]]],[["",60,70,940,70,940,[307.1429,222.28569999999996],60,[307.1429,222.28569999999996]],["speed",60,[337.1429,222.28569999999996],940,[337.1429,222.28569999999996],940,[930,778],60,[930,778]]],[["",60,70,546.087,70,546.087,[263.6667,181.5333],60,[263.6667,181.5333]],["",566.087,70,940,70,940,[263.6667,181.5333],566.087,[263.6667,181.5333]],["",60,[293.6667,181.5333],940,[293.6667,181.5333],940,[930,778],60,[930,778]]],[["",60,70,940,70,940,[623.3333,518.6667],60,[623.3333,518.6667]],["beta",60,[653.3333,518.6667],940,[653.3333,518.6667],940,[930,778],60,[930,778]]],[["",60,70,940,70,940,[355.7143,277.85710000000006],60,[355.7143,277.85710000000006]],["none",60,[385.7143,277.85710000000006],940,[385.7143,277.85710000000006],940,[614.2857,500.14289999999994],60,[614.2857,500.14289999999994]],["",60,[644.2857,500.14289999999994],940,[644.2857,500.14289999999994],940,[930,778],60,[930,778]]],[["",60,70,685.4545,70,685.4545,[336.6667,259.3333],60,[336.6667,259.3333]],["",705.4545,70,940,70,940,[336.6667,259.3333],705.4545,[336.6667,259.3333]],["blank",60,[366.6667,259.3333],940,[366.6667,259.3333],940,[580,466.79999999999995],60,[580,466.79999999999995]],["beta",60,[610,466.79999999999995],228,[610,466.79999999999995],228,[930,778],60,[930,778]],["",248,[610,466.79999999999995],584,[610,466.79999999999995],584,[930,778],248,[930,778]],["",604,[610,466.79999999999995],940,[610,466.79999999999995],940,[930,778],604,[930,778]]],[["",60,70,546.087,70,546.087,[275.7143,200.05710000000005],60,[275.7143,200.05710000000005]],["",566.087,70,940,70,940,[275.7143,200.05710000000005],566.087,[275.7143,200.05710000000005]],["",60,[305.7143,200.05710000000005],940,[305.7143,200.05710000000005],940,[534.2857,422.3429],60,[534.2857,422.3429]],["",60,[564.2857,422.3429],712.4138,[564.2857,422.3429],712.4138,[930,778],60,[930,778]],["",732.4138,[564.2857,422.3429],940,[564.2857,422.3429],940,[930,778],732.4138,[930,778]]],[["",60,70,940,70,940,[320,243.125],60,[320,243.125]],["",60,[350,243.125],940,[350,243.125],940,[550,437.625],60,[550,437.625]],["",60,[580,437.625],534,[580,437.625],446,[930,778],60,[930,778]],["",554,[580,437.625],940,[580,437.625],940,[930,778],466,[930,778]],["",95.2,[113,38.900000000000006],288.8,[113,38.900000000000006],288.8,[267.8,178.94],95.2,[267.8,178.94]],["",658.4,[362.4,264.52],869.6,[362.4,264.52],869.6,[474.2,365.66],658.4,[474.2,365.66]]],[["blank",60,70,940,70,940,[270,194.5],60,[270,194.5]],["",60,[300,194.5],940,[300,194.5],940,[500,389],60,[500,389]],["",60,[530,389],490,[530,389],490,[930,778],60,[930,778]],["",510,[530,389],940,[530,389],940,[930,778],510,[930,778]]]];
function compositionAt(index,ratio){
 const {height}=paperSpec({aspectId:ratio});
 return frameMetrics[index].map(([style,...numbers])=>{
  const pts=[];for(let k=0;k<numbers.length;k+=2){
   const at=n=>Array.isArray(n)?n[0]+n[1]*(height-1000)/778:n;
   pts.push([at(numbers[k]),at(numbers[k+1])])
  }
  return {style,pts}
 })
}
function galleryEvents(d){
 const select=d.querySelector('[name=composition]'),paper=d.querySelector('[name=ratio]'),grid=d.querySelector('.composition-grid');
 const refresh=()=>{
  const ratio=paper?.value||paperSpec(page().board.paper).aspectId,h=paperSpec({aspectId:ratio}).height;
  grid.innerHTML=compositions.map(({group,label},i)=>{
   if(group!==compositions[+select.value].group)return '';
   const polys=compositionAt(i,ratio).map(({style,pts})=>'<polygon points="'+pts.join(' ')+'" fill="'+(style==='beta'?'#162338':style==='speed'?'#b9cdf7':'white')+'" stroke="'+(style==='none'?'#aaa':'#263349')+'" stroke-width="14" '+(style==='none'?'stroke-dasharray="30 30"':'')+'/>').join('');
   return '<button type="button" data-template="'+i+'" aria-pressed="'+(+select.value===i)+'"><svg aria-hidden="true" viewBox="0 0 1000 '+h+'">'+polys+'</svg>'+label+'</button>'
  }).join('')
 };
 grid.onclick=e=>{const b=e.target.closest('[data-template]');if(b){select.value=b.dataset.template;refresh();grid.querySelector('[aria-pressed=true]').focus({preventScroll:true})}};
 select.onchange=refresh;if(paper)paper.onchange=refresh;refresh()
}
function applyComposition(b,index,keep=true){
 const spec=paperSpec(b.paper),cells=compositionAt(index,spec.aspectId),prior=keep?b.panels:[];
 const rectangles=[],panels=[];
 for(const [i,{style,pts}] of cells.entries()){
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
  const r=[x/1000,y/spec.height,w/1000,h/spec.height];
  const pn=prior[i]||makePanel(),v=pn.v2||extraPanel(pn);
  const corners=pts.map(([a,b])=>[(a-x)/w,(b-y)/h]);
  if(!validPolygon(corners))throw Error('コマの形状を確認できません');
  rectangles.push(r);panels.push({...pn,v2:{...v,corners,bleed:[],depth:i,overflow:style==='out',border:style==='none'?0:3,backdrop:({speed:'focus',beta:'black',blank:'white'})[style]||'auto'}})
 }
 delete b.gutter;Object.assign(b,{layout:'single',templateCanvas:true,customRects:rectangles,panels});
 if(b.layerOrder)b.layerOrder=objectLayers(b).map(o=>o.x.id)
}
function reframePage(pg,index){
 const b=pg.board,src=objectLayers(b),next=clone(b),paper=paperSpec(b.paper);
 applyComposition(next,index);
 for(const pn of next.panels){pn.figures=[];pn.v2.parts=[];pn.v2.bubbles=[];pn.v2.effects=[]}
 const m=pg.v2.nativeCanvas||b.templateCanvas?M:0,sw=PW-2*m,sh=PH-2*m;
 const nw=PW-2*M,nh=PH-2*M;
 for(const {kind,x:o,i} of src){
  const r=rectFor(i,b),x=M+(r.x+r.w*o.x-m)*nw/sw,y=M+(r.y+r.h*o.y-m)*nh/sh;
  const at=frontPanel(next,x,y),home=at>=0?at:next.panels.map((_,j)=>{
   const q=rectFor(j,next);return [j,Math.hypot(Math.max(q.x-x,0,x-q.x-q.w),Math.max(q.y-y,0,y-q.y-q.h))]
  }).sort((a,b)=>a[1]-b[1])[0][0];
  const q=rectFor(home,next),key=kind+'s',bucket=dragStore(next,home,key);
  if(bucket.length>=({figures:20,parts:100,bubbles:80,effects:80})[key])return null;
  const item=clone(o),v=item.v2||item;
  item.x=(x-q.x)/q.w;item.y=(y-q.y)/q.h;v.owner=at<0?'none':'';
  if(kind==='figure'||kind==='part'){
   const size=Math.min(r.w*nw/sw,r.h*nh/sh)/Math.min(q.w,q.h);
   item.scale=clamp(o.scale*size,.01,60);
   const ratio=kind==='figure'?Math.min(r.w/sw*paper.width,r.h/sh*paper.height)/Math.min(q.w/nw*paper.width,q.h/nh*paper.height):1;
   v.exportFactor=(v.exportFactor||1)*o.scale*ratio/item.scale
  }else if(kind==='bubble'){
   item.w=o.w*r.w*nw/sw/q.w;item.h=o.h*r.h*nh/sh/q.h
  }
  bucket.push(item)
 }
 next.layerOrder=src.map(t=>t.x.id);
 return next
}
// Work in the same page units as the editable export, independent of viewport zoom.
function gutterPlan(b){
 const paper=paperSpec(b.paper),m=b.templateCanvas?M:0,sx=paper.width/(PW-2*m),sy=paper.height/(PH-2*m);
 const frames=b.panels.map((p,i)=>{
  const r=rectFor(i,b);
  if(p.v2.locked||p.v2.bleed.length||p.v2.corners&&!validQuad(p.v2.corners))return null;
  return panelCorners(p,r).map(([x,y])=>[(x-m)*sx,(y-m)*sy])
 });
 const pairs=[];
 for(let i=0;i<frames.length;i++)for(let j=i+1;j<frames.length;j++){
  const a=frames[i],d=frames[j];if(!a||!d)continue;
  for(let left=0;left<4;left++){
   const right=(left+2)%4,p=a[left],q=a[(left+1)%4],u=d[right],v=d[(right+1)%4];
   const dx=q[0]-p[0],dy=q[1]-p[1],length=Math.hypot(dx,dy),nx=dy/length,ny=-dx/length;
   const gap=(u[0]-p[0])*nx+(u[1]-p[1])*ny;
   const axis=left%2?0:1,cross=1-axis;
   const overlap=Math.min(Math.max(p[cross],q[cross]),Math.max(u[cross],v[cross]))-Math.max(Math.min(p[cross],q[cross]),Math.min(u[cross],v[cross]));
   if(overlap<1||gap<-.001||gap>100.001||Math.abs((v[0]-u[0])*nx+(v[1]-u[1])*ny)>.12*Math.hypot(v[0]-u[0],v[1]-u[1]))continue;
   pairs.push({i,j,axis,left,right,gap,nx,ny})
  }
 }
 return {frames,pairs,sx,sy,m}
}
function withGutter(b,size){
 const {frames,pairs,sx,sy,m}=gutterPlan(b),points=clone(frames),changed=new Set();
 if(!pairs.length)return null;
 const shifts=new Map();
 for(const {i,j,left,right,gap,nx,ny} of pairs){
  for(const [n,k,sign] of [[i,left,-1],[j,right,1]]){
   const id=n*4+k,move=shifts.get(id)||{n,k,x:0,y:0,count:0};
   move.x+=sign*nx*(size-gap)/2;move.y+=sign*ny*(size-gap)/2;move.count++;
   shifts.set(id,move)
  }
 }
 for(const {n,k,x,y,count} of shifts.values()){
  changed.add(n);
  for(const v of [k,(k+1)%4]){points[n][v][0]+=x/count;points[n][v][1]+=y/count}
 }
 const next=clone(b);next.customRects=clone(b.customRects||layouts[b.layout]);
 for(const n of changed){
  const pts=points[n].map(([x,y])=>[(x/sx+m-M)/(PW-2*M),(y/sy+m-M)/(PH-2*M)]);
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
  const corners=pts.map(([a,d])=>[clamp((a-x)/w,0,1),clamp((d-y)/h,0,1)]);
  if(x<-.000001||y<-.000001||x+w>1.000001||y+h>1.000001||w<.04||h<.04||x>.95||y>.95||!validQuad(corners))return null;
  next.customRects[n]=[x,y,w,h];next.panels[n].v2.corners=corners
 }
 for(const {i,x:o,kind} of objectLayers(next)){
  if(!changed.has(i))continue;
  const r=rectFor(i,b),q=rectFor(i,next);
  o.x=(r.x+o.x*r.w-q.x)/q.w;o.y=(r.y+o.y*r.h-q.y)/q.h;
  if(kind==='bubble'){o.w*=r.w/q.w;o.h*=r.h/q.h}
  if(kind==='figure'||kind==='part'){
   const scale=Math.min(r.w,r.h)/Math.min(q.w,q.h),v=o.v2||o;
   o.scale*=scale;
   if(kind==='part')v.exportFactor=(v.exportFactor||1)/scale;else v.exportFactor=(v.exportFactor||1)*Math.min(r.w*sx,r.h*sy)/Math.min(q.w*sx,q.h*sy)/scale
  }
 }
 next.gutter=size;return next
}
function gutterControl(b){
 const {pairs}=gutterPlan(b);
 const value=b.gutter??Math.round(pairs.find(p=>p.axis===1)?.gap??pairs[0]?.gap??30);
 return '<label class="range-row"><span>コマの間隔</span><input type="range" min="0" max="100" step="1" id="gutter" value="'+value+'" '+(pairs.length?'':'disabled')+'><output>'+value+'</output></label><small id="gutterHint">'+(pairs.length?'外側の余白を保ち、向かい合う辺の間隔をそろえます。':'調整できる向かい合った辺がありません。')+'</small>'
}
function bindGutter(){
 const slider=X('gutter');if(!slider)return;
 let base=null,prior=slider.value;
 const hint=X('gutterHint'),info=hint.textContent;
 slider.oninput=()=>{
  const pg=page(),next=withGutter(base||pg.board,+slider.value);
  if(!next){slider.value=prior;hint.textContent='コマが小さくなるため、この間隔には変更できません。';return}
  if(!base){base=pg.board;pushUndo()}
  pg.board=next;prior=slider.value;slider.nextElementSibling.textContent=prior;
  hint.textContent=info;drawPaper(X('paper'),boardMode==='normal');save()
 };
 slider.onchange=slider.onblur=()=>{base=null}
}
function boardRects(){return clone(page().board.customRects||layouts[page().board.layout])}
function setRects(rects){page().board.customRects=rects}
const oldUndo=pushUndo;
pushUndo=function(){redoStack=[];oldUndo()};
const oldRoute=routeRender;
routeRender=function(){redoStack=[];selectedOverlay='';boardMode='normal';oldRoute()};
const prevAct=act;act=async function(el){if(el.dataset.action==='undoBoard'&&undoBoard.length)redoStack.push(clone(page().board));if(el.dataset.action==='selectPanel'||el.dataset.action==='layout')selectedOverlay='';return prevAct(el)};
const baseFigure=drawFigure,basePhys=phys,baseInvPhys=invPhys;
function projectedWidth(f){const v=f.v2||extraFigure(f);return (v.facing==='横'?.5:['斜め前','斜め後ろ'].includes(v.facing)?.76:1)*v.body}
function figureRatios(f){
 const heads=f.v2?.heads;
 if(heads!==2&&heads!==3)return {body:1,head:.2,offset:0};
 const body=heads===2 ? .34 : .57,head=heads===2 ? .32 : .28;
 return {body,head,offset:.25*body-head};
}
phys=function(f,r,j){
 const {body,offset}=figureRatios(f);
 return basePhys(f,r,[j[0]*projectedWidth(f)*body,j[1]*body+(j===f.joints.head?offset:0)])
};
invPhys=function(f,r,x,y,key){
 const {body,offset}=figureRatios(f),j=baseInvPhys(f,r,x,y);
 return [clamp(j[0]/projectedWidth(f)/body,-2,2),clamp((j[1]-(key==='head'?offset:0))/body,-2,2)]
};
function changeHeads(f,heads,r){
 const feet=()=>[f.joints.lf,f.joints.rf].map(j=>phys(f,r,j));
 const before=feet();
 f.v2.heads=heads;
 const after=feet();
 const center=pair=>(pair[0][0]+pair[1][0])/2,bottom=pair=>Math.max(pair[0][1],pair[1][1]);
 f.x=clamp(f.x+(center(before)-center(after))/r.w,.01,.99);
 f.y=clamp(f.y+(bottom(before)-bottom(after))/r.h,.01,.99)
}
function figureHandles(f,r){
 const pts=Object.values(f.joints).map(j=>phys(f,r,j)),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
 const s=Math.min(r.w,r.h)*.37*f.scale,hr=s*figureRatios(f).head;
 const [hx,hy]=phys(f,r,f.joints.head),gap=Math.max(9,.1*s);
 const left=Math.min(...xs,hx-hr*.8)-gap,right=Math.max(...xs,hx+hr*.8)+gap;
 let top=Math.min(...ys,hy-hr)-gap,bottom=Math.max(...ys)+gap;
 const g=cropGeometry(f,r);
 if(g&&Math.abs(g.a)<.001){top=Math.max(top,g.y+g.min);bottom=Math.min(bottom,g.y+g.max)}
 const cx=r.x+f.x*r.w,cy=r.y+f.y*r.h;
 return {cx,cy,corners:[[left,top],[right,top],[right,bottom],[left,bottom]]}
}
function showFigureHandles(ctx,f,r){
 if(f.v2?.locked||selectedOverlay||boardMode!=='normal'||boardPanelTab!=='objects')return;
 const {corners}=figureHandles(f,r),d=clamp(10*PW/(ctx.canvas.getBoundingClientRect?.().width||PW),6,27);
 ctx.save();ctx.strokeStyle='#2856d9';ctx.lineWidth=1.6;ctx.fillStyle='white';ctx.setLineDash([6,6]);
 const [[x,y],,[u,v]]=corners;ctx.strokeRect(x,y,u-x,v-y);ctx.setLineDash([]);
 for(const [a,b] of corners){ctx.fillRect(a-d/2,b-d/2,d,d);ctx.strokeRect(a-d/2,b-d/2,d,d)}
 ctx.restore()
}
function cleanFigureCrop(c){
 if(!c||typeof c!=='object')return null;
 const cut=x=>Number.isFinite(x)?clamp(x,-10,10):null;
 const top=cut(c.top),bottom=cut(c.bottom);
 if(top===null&&bottom===null||top!==null&&bottom!==null&&top<=bottom)return null;
 return {top,bottom}
}
const figureRanges={full:'全身',upper:'上半身',bust:'バストアップ',lower:'下半身',custom:'手動'};
const frameCuts={knee:-.62,bust:.52,face:.78};
function figureCut(f){
 const v=f.v2||{},type=v.framing;
 if(type==='custom')return v.crop;
 if(type==='lower')return {top:.12,bottom:null};
 if(type==='upper')return {top:null,bottom:.02};
 if(Object.hasOwn(frameCuts,type))return {top:null,bottom:frameCuts[type]};
 return null
}
function cropGeometry(f,r){
 const c=figureCut(f);if(!c)return null;
 const size=Math.min(r.w,r.h)*f.scale*92/380*figureRatios(f).body;
 return {x:r.x+r.w*f.x,y:r.y+r.h*f.y,a:f.rotation*Math.PI/180,
  min:c.top==null?-1e5:-size*c.top,max:c.bottom==null?1e5:-size*c.bottom}
}
function clipFigure(ctx,f,r){
 const g=cropGeometry(f,r);if(!g)return;
 const matrix=ctx.getTransform();ctx.translate(g.x,g.y);ctx.rotate(g.a);ctx.beginPath();
 ctx.rect(-1e5,g.min,2e5,g.max-g.min);ctx.clip();ctx.setTransform(matrix)
}
function inFigureCrop(f,r,x,y){
 const g=cropGeometry(f,r);if(!g)return true;
 const h=(y-g.y)*Math.cos(g.a)-(x-g.x)*Math.sin(g.a);
 return h>=g.min&&h<=g.max
}
function frameControls(f){
 const v=f.v2,cut=figureCut(f)||{},attr=v.locked?' disabled':'';
 const buttons=(opts,action)=>Object.entries(opts).map(([key,text])=>vb(text,action,'data-kind="'+key+'"'+attr,action==='figureRange'&&(v.framing||'full')===key?'primary':'secondary')).join('');
 return '<div class="stack"><span>構図に合わせる</span><div class="actions">'+buttons({long:'ロング',full:'全身',knee:'膝上',bust:'バスト',face:'顔'},'fitFigure')+'</div><span>表示範囲</span><div class="actions">'+buttons(figureRanges,'figureRange')+'</div>'+
 (v.framing==='custom'?xRange('上の切り口','figure.cropTop',cut.top??2,-2,2,.01)+xRange('下の切り口','figure.cropBottom',cut.bottom??-2,-2,2,.01):'')+'</div>'
}
function fitFigure(f,r,key){
 const v=f.v2,custom=Object.hasOwn(frameCuts,key);
 v.framing=custom?'custom':'full';v.crop=custom?{top:null,bottom:frameCuts[key]}:null;
 const {body,head,offset}=figureRatios(f),j=f.joints;
 const top=.37*(j.head[1]*body+offset-head);
 const bottom=custom?-frameCuts[key]*92/380*body:.37*(Math.max(j.lf[1],j.rf[1])*body+.06);
 const height=Math.max(.08,bottom-top),fraction=key==='long'?.39:(custom?.97:.87);
 const size=Math.min(r.h*fraction/height,r.w/(head*.79));
 f.scale=clamp(size/Math.min(r.w,r.h),.01,60);
 f.x=clamp(.5-.37*j.head[0]*body*size*(f.flipped?-1:1)/r.w,-12,13);
 f.y=clamp((key==='long'?.69:.5)-(top+bottom)*.5*size/r.h,-12,13)
}
function headChoices(f){
 return '<div class="stack"><span>人物の頭身</span><div class="actions">'+[0,3,2].map(n=>vb(n?n+'頭身':'ふつう','setHeads','data-kind="'+n+'" aria-pressed="'+(f.v2.heads===n)+'"'+(f.v2.locked?' disabled':''),f.v2.heads===n?'primary':'secondary')).join('')+'</div></div>'
}
drawFigure=function(ctx,f,r,editing){const v=f.v2||extraFigure(f);baseFigure(ctx,f,r,editing);if(boardMode==='normal'&&v.facing!=='正面'){const [x,y]=phys(f,r,f.joints.head);ctx.fillStyle='rgba(255,255,255,.96)';ctx.font='13px system-ui';ctx.textAlign='center';ctx.fillRect(x-34,y-28,68,16);ctx.fillStyle='#37445a';ctx.fillText(v.facing,x,y-17)}};
function panelCorners(pn,r){
 const edges=pn.v2.bleed||[];
 return (pn.v2.corners||[[0,0],[1,0],[1,1],[0,1]]).map(([u,v],i)=>{
 if(pn.v2.corners&&!validQuad(pn.v2.corners))return [r.x+u*r.w,r.y+v*r.h];
 const left=i===0||i===3,top=i<2;
 return [r.x+(edges.includes(left?'left':'right')?(left?0:1):u)*r.w,r.y+(edges.includes(top?'top':'bottom')?(top?0:1):v)*r.h]});
}
function validQuad(q){
 return Array.isArray(q)&&q.length===4&&q.every(a=>Array.isArray(a)&&a.length===2&&a.every(x=>Number.isFinite(x)&&x>=0&&x<=1))&&q.every(([x,y],i)=>{
 const [u,v]=q[(i+1)%4],[w,h]=q[(i+2)%4];return (u-x)*(h-y)-(v-y)*(w-x)>.015});
}
function validPolygon(q){
 if(validQuad(q))return true;
 if(!Array.isArray(q)||q.length<3||q.length>64||!q.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)))return false;
 const n=q.length,turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 let area=0;
 for(let i=0;i<n;i++){
  const a=q[i],b=q[(i+1)%n],prev=q[(i+n-1)%n];
  if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6)return false;
  if(Math.abs(turn(prev,a,b))<1e-10&&(prev[0]-a[0])*(b[0]-a[0])+(prev[1]-a[1])*(b[1]-a[1])>0)return false;
  area+=a[0]*b[1]-a[1]*b[0];
  for(let j=i+2;j<n;j++){
   if(!i&&j===n-1)continue;
   const c=q[j],d=q[(j+1)%n];
   if([0,1].some(k=>Math.max(a[k],b[k])<Math.min(c[k],d[k])||Math.min(a[k],b[k])>Math.max(c[k],d[k])))continue;
   if(turn(a,b,c)*turn(a,b,d)<=0&&turn(c,d,a)*turn(c,d,b)<=0)return false
  }
 }
 return Math.abs(area)>1e-6
}
function panelPath(ctx,pn,r){
 ctx.beginPath();panelCorners(pn,r).forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](x,y));ctx.closePath();
}
function inPanel(pn,r,x,y){
 const pts=panelCorners(pn,r);let inside=false;
 for(let i=0;i<pts.length;i++){
  const [a,b]=pts[i],[c,d]=pts[(i+1)%pts.length];
  if(Math.abs((c-a)*(y-b)-(d-b)*(x-a))<1e-7&&x>=Math.min(a,c)&&x<=Math.max(a,c)&&y>=Math.min(b,d)&&y<=Math.max(b,d))return true;
  if((b>y)!==(d>y)&&x<a+(c-a)*(y-b)/(d-b))inside=!inside
 }
 return inside;
}
function shapeHandles(pn,r){
 const q=panelCorners(pn,r);return q.concat(q.map(([x,y],i)=>[(x+q[(i+1)%q.length][0])/2,(y+q[(i+1)%q.length][1])/2]));
}
let linkPanels=true;
function neighborLinks(b,index,handle){
 if(!linkPanels||b.panels[index].v2.bleed.length)return [];
 const points=panelCorners(b.panels[index],rectFor(index,b)),out=[];
 if(b.panels[index].v2.corners&&!validQuad(b.panels[index].v2.corners))return [];
 const sides=handle<4?[handle,(handle+3)%4]:[handle-4];
 for(const i of sides){
  const a=points[i],d=points[(i+1)%4],axis=i%2,normal=1-axis,sign=i===0||i===3?-1:1;
  if(Math.abs(d[axis]-a[axis])<5)continue;
  b.panels.forEach((pn,j)=>{
   if(j===index||(pn.v2.corners&&!validQuad(pn.v2.corners))||pn.v2.locked||pn.v2.bleed.length)return;
   const pts=panelCorners(pn,rectFor(j,b)),opposite=(i+2)%4;
   const weights=[];
   for(const k of [opposite,(opposite+1)%4]){
    const t=(pts[k][axis]-a[axis])/(d[axis]-a[axis]);
    const gap=sign*(pts[k][normal]-a[normal]-t*(d[normal]-a[normal]));
    if(t<-.025||t>1.025||gap<-.01||gap>(normal===1?PH:PW)*.026)return;
    weights.push([k,handle>=4?1:handle===i?1-t:t])
   }
   out.push({j,pts,weights,normal})
  })
 }
 return out;
}
function linkedUpdate(links,q,start,r,handle){
 const changes=[];
 for(const {j,pts,weights,normal} of links){
  const ix=handle%4,delta=(q[ix][normal]-start[ix][normal])*(normal?r.h:r.w);
  const next=clone(pts);
  for(const [k,w] of weights)next[k][normal]+=w*delta;
  const xs=next.map(p=>p[0]),ys=next.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
  if(w<.04*(PW-2*M)||h<.04*(PH-2*M)||x<M-.001||y<M-.001||x+w>PW-M+.001||y+h>PH-M+.001)return null;
  const corners=next.map(([u,v])=>[clamp((u-x)/w,0,1),clamp((v-y)/h,0,1)]);
  if(!validQuad(corners))return null;
  changes.push({j,corners,rect:[(x-M)/(PW-2*M),(y-M)/(PH-2*M),w/(PW-2*M),h/(PH-2*M)]})
 }
 return changes;
}
function attachShape(cv){
 let moving=null;
 cv.abortShape=()=>{if(moving?.changed)page().board=undoBoard.pop();moving=null};
 cv.addEventListener('pointerdown',e=>{
 if(boardPanelTab!=='panels'||boardMode!=='normal'||v2pn().locked)return;
 const r=rectFor(panelIndex),box=cv.getBoundingClientRect(),x=(e.clientX-box.left)*PW/box.width,y=(e.clientY-box.top)*PH/box.height;
 const ix=shapeHandles(panel(),r).findIndex(([u,v])=>Math.hypot(x-u,y-v)<14*PW/box.width);
 if(ix<0)return;
 e.preventDefault();e.stopImmediatePropagation();cv.setPointerCapture(e.pointerId);
 moving={links:neighborLinks(page().board,panelIndex,ix),id:e.pointerId,ix,r,x:e.clientX,y:e.clientY,box,start:clone(v2pn().corners||[[0,0],[1,0],[1,1],[0,1]])};
 },true);
 cv.addEventListener('pointermove',e=>{
 if(!moving||e.pointerId!==moving.id)return;
 const {ix,r,x,y,box,start}=moving,q=clone(start);
 for(const i of ix<start.length?[ix]:[ix-start.length,(ix+1)%start.length]){
 q[i]=[clamp(start[i][0]+(e.clientX-x)*PW/box.width/r.w,0,1),clamp(start[i][1]+(e.clientY-y)*PH/box.height/r.h,0,1)]}
 if(validPolygon(q)){
 const changes=linkedUpdate(moving.links,q,start,r,ix);
 if(!changes)return;
 if(!moving.changed){pushUndo();moving.changed=true}
 if(changes.length){const rects=boardRects();for(const {j,corners,rect} of changes){rects[j]=rect;page().board.panels[j].v2.corners=corners}setRects(rects)}
 v2pn().corners=q;drawPaper(cv,true)}
 },true);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(name,e=>{if(moving&&e.pointerId===moving.id){
 e.stopImmediatePropagation();
 if(name==='pointercancel'){cv.abortShape();done();return}
 if(moving.changed&&JSON.stringify(moving.start)!==JSON.stringify(v2pn().corners))panelStep('reshape');
 moving=null;done()}},true);
}
const backdrops={auto:'おまかせ',white:'白',fade:'グラデーション',black:'黒ベタ',focus:'集中線',dots:'ドットトーン',shadow:'シルエット'};
function paintBackdrop(ctx,r,v){
 const key=v.backdrop;
 ctx.fillStyle=key==='white'?'#fff':key==='black'?'#111':key==='shadow'?'#c5d1de':v.background||'#f7f8fa';
 if(key==='fade'){const g=ctx.createLinearGradient(0,r.y,0,r.y+r.h);g.addColorStop(0,'#43546b');g.addColorStop(1,'#fff');ctx.fillStyle=g}
 ctx.fillRect(r.x,r.y,r.w,r.h);
 if(key==='dots'){ctx.fillStyle='#738397';ctx.beginPath();for(let y=4;y<r.h;y+=9)for(let x=4;x<r.w;x+=9){ctx.moveTo(x+r.x+1.6,y+r.y);ctx.arc(x+r.x,y+r.y,1.6,0,Math.PI*2)}ctx.fill()}
 if(key==='focus'){ctx.save();ctx.translate(r.x+r.w/2,r.y+r.h/2);ctx.scale(r.w,r.h);ctx.fillStyle='#18212e';for(let i=0;i<120;i++){ctx.rotate(Math.PI/60);ctx.beginPath();ctx.moveTo(.18+(i*13%19)*.009,0);ctx.lineTo(.8,-.007);ctx.lineTo(.8,.007);ctx.fill()}ctx.restore()}
}
function splitContent(first,second,axis,source,targets){
 second.v2=extraPanel(second);
 const edges=first.v2.bleed||[];
 first.v2.bleed=edges.filter(x=>x!==(axis==='x'?'left':'bottom'));
 second.v2.bleed=edges.filter(x=>x!==(axis==='x'?'right':'top'));
 const dim=axis==='x'?0:1,span=dim+2;
 const projectPoint=q=>{const pos=source[dim]+q*source[span],idx=axis==='x'?Number(q<.5):Number(q>=.5);return [idx,clamp((pos-targets[idx][dim])/targets[idx][span],.02,.98)]};
 const scale=i=>Math.min(source[2]*(PW-2*M),source[3]*(PH-2*M))/Math.min(targets[i][2]*(PW-2*M),targets[i][3]*(PH-2*M));
 for(const key of ['figures','bubbles','parts','effects']){
  const a=key==='figures'?first:first.v2,b=key==='figures'?second:second.v2,items=a[key];a[key]=[];
  for(const o of items){const [i,q]=projectPoint(o[axis]);o[axis]=q;
   if(key==='figures')o.scale=clamp(o.scale*scale(i),.2,2.5);
   if(key==='parts')o.scale=clamp(o.scale*scale(i),.1,3);
   if(key==='bubbles'){const k=axis==='x'?'w':'h';o[k]=Math.min(axis==='x'?.96:.93,o[k]*source[span]/targets[i][span])}
   (i?b:a)[key].push(o)}
 }
 if(first.bubble){const key=axis==='x'?'bubbleX':'bubbleY',[i,q]=projectPoint(first[key]);const target=i?second:first;target.bubble=first.bubble;target.bubbleX=first.bubbleX;target.bubbleY=first.bubbleY;target[key]=clamp(q,axis==='x'?.12:.1,axis==='x'?.88:.9);if(i)first.bubble=''}
 for(const k of ['backdrop','background','border','overflow','depth'])second.v2[k]=first.v2[k];
}
const basePaper=drawPaper;
const sourceShapes={ellipse:'round',round:'soft',rect:'rect',jagged:'burst',cloud:'thought',dotted:'dotted',wavy:'wavy',flash:'flash',uni:'uni',double:'double',electric:'electric'};
const effectStyles={bold:'太字',thin:'細字',slant:'斜体',faded:'かすれ',outline:'白抜き'};
const voiceOptions={normal:'通常',small:'小声',loud:'大声'};
function bubbleOutline(ctx,b,cx,cy,w,h){
 const shape=b.shape;
 if(shape==='none')return;
 ctx.save();ctx.translate(cx,cy);ctx.beginPath();
 ctx.lineWidth=b.voice==='loud'?3:b.voice==='small'?1.2:2;
 if(shape==='rect')ctx.rect(-w/2,-h/2,w,h);
 else if(shape==='soft')ctx.roundRect(-w/2,-h/2,w,h,Math.min(w,h)*.18);
 else if(['thought','wavy','electric','burst','flash','uni'].includes(shape)){
  const n={thought:12,wavy:9,electric:13,burst:23,flash:17,uni:44}[shape];
  const steps=shape==='thought'||shape==='wavy'?n*22:n*2;
  for(let i=0;i<steps;i++){
   const a=i*Math.PI*2/steps;
   let k=i%2?.8:1,offset=0;
   if(shape==='thought')k=.81+.19*Math.pow(Math.abs(Math.sin(n*a/2)),.55);
   if(shape==='wavy')k=.94+.06*Math.sin(n*a);
   if(shape==='electric'){k=i%2?.73:.95+.05*Math.cos(i*1.9);offset=i%2?-.19:0}
   if(shape==='flash')k=i%2?.71:.86+.14*Math.cos(i*2.4);
   if(shape==='uni')k=i%2?.87:1;
   const x=Math.cos(a+offset)*w*k/2,y=Math.sin(a+offset)*h*k/2;
   if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)
  }
  ctx.closePath()
 }else ctx.ellipse(0,0,w/2,h/2,0,0,Math.PI*2);
 if(shape==='dotted'){ctx.lineCap='round';ctx.setLineDash([1,5])}
 ctx.fill();ctx.stroke();ctx.setLineDash([]);
 if(shape==='double'){ctx.beginPath();ctx.ellipse(0,0,w*.44,h*.44,0,0,Math.PI*2);ctx.stroke()}
 ctx.restore()
}
function tailXY(b){
 return [b.tx??(b.flip?.45:-.45),b.ty??.7]
}
function paintTail(ctx,b,cx,cy,w,h,editing){
 if(!b.tail||b.shape==='none')return;
 const [dx,dy]=tailXY(b),theta=Math.atan2(dy,dx),tx=cx+w*dx,ty=cy+h*dy;
 const edge=a=>[cx+w*.48*Math.cos(a),cy+h*.48*Math.sin(a)];
 if(Math.hypot(dx,dy)>.49){
  if((b.tailStyle|| (b.shape==='thought'?'bubbles':'normal'))==='bubbles'){
   const [x,y]=edge(theta);
   for(let i=1;i<=3;i++){ctx.beginPath();ctx.arc(x+(tx-x)*i/3,y+(ty-y)*i/3,Math.max(1,Math.min(w,h)*(.078-.016*i)),0,2*Math.PI);ctx.fill();ctx.stroke()}
  }else{
   ctx.beginPath();ctx.moveTo(...edge(theta-.19));ctx.lineTo(tx,ty);ctx.lineTo(...edge(theta+.19));ctx.fill();ctx.stroke()
  }
 }
 if(editing&&!b.locked&&boardMode==='normal'){
  ctx.save();ctx.beginPath();ctx.arc(tx,ty,clamp(7*PW/(ctx.canvas.getBoundingClientRect?.().width||PW),5,23),0,2*Math.PI);ctx.fillStyle='#fff';ctx.strokeStyle='#2856d9';ctx.fill();ctx.stroke();ctx.restore()
 }
}
function drawBubble(ctx,b,r,editing){const cx=r.x+b.x*r.w,cy=r.y+b.y*r.h,w=b.w*r.w,h=b.h*r.h,x=cx-w/2,y=cy-h/2;ctx.save();ctx.fillStyle='#fff';ctx.strokeStyle='#253041';ctx.lineWidth=2;bubbleOutline(ctx,b,cx,cy,w,h);paintTail(ctx,b,cx,cy,w,h,editing);if(boardMode==='guide'){ctx.restore();return}
 ctx.fillStyle='#172133';ctx.textAlign='center';ctx.font=b.size+'px system-ui';if(b.vertical){const lines=[],colCount=Math.max(1,Math.floor((h-14)/(b.size+3)));let chars=[...b.text.replace(/\n/g,'')];while(chars.length)lines.push(chars.splice(0,colCount));const cols=lines.slice(0,Math.max(1,Math.floor(w/(b.size+5))));cols.forEach((line,i)=>line.forEach((ch,j)=>ctx.fillText(ch,cx+(cols.length-1)*(b.size+5)/2-i*(b.size+5),cy-h/2+12+b.size+j*(b.size+3))))}else{const lines=textLines(ctx,b.text,Math.max(20,w-16),Math.max(1,Math.floor(h/(b.size+4))));lines.forEach((line,i)=>ctx.fillText(line,cx,cy-(lines.length-1)*(b.size+4)/2+i*(b.size+4)+b.size*.34))}
 if(editing){ctx.strokeStyle='#2856d9';ctx.setLineDash([4,4]);ctx.strokeRect(x,y,w,h);ctx.setLineDash([]);let name=project().characters.find(c=>c.id===b.speaker)?.name||'語り';ctx.font='bold 12px system-ui';ctx.fillStyle='#2856d9';ctx.fillText(name,cx,y-4)}ctx.restore()}
function drawPart(ctx,o,r,editing){const x=r.x+o.x*r.w,y=r.y+o.y*r.h,s=Math.min(r.w,r.h)*.19*o.scale;ctx.save();ctx.translate(x,y);ctx.rotate(o.rotation*Math.PI/180);if(o.flip)ctx.scale(-1,1);ctx.fillStyle='#e9edf3';ctx.strokeStyle='#343f50';ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.lineCap='round';const kind=o.kind;
 if(kind.startsWith('顔')||kind==='目元'||kind==='口元'){ctx.beginPath();ctx.ellipse(0,0,s*.55,s*.68,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.lineWidth=1.5;ctx.beginPath();if(kind==='顔アイコン'){ctx.arc(0,0,s*.42,0,Math.PI*2)}else if(kind.includes('斜め')){const dx=kind.includes('後ろ')?-.38:.24;ctx.moveTo(0,-s*.65);ctx.quadraticCurveTo(s*dx*2,0,0,s*.65)}else if(kind.includes('横')){ctx.moveTo(s*.28,-s*.6);ctx.lineTo(s*.28,s*.6)}else if(!kind.includes('後ろ')){ctx.moveTo(0,-s*.65);ctx.lineTo(0,s*.65)}if(!kind.includes('後ろ')){ctx.moveTo(-s*.48,-s*.08);ctx.quadraticCurveTo(0,s*.16,s*.48,-s*.08)}ctx.stroke();if(kind==='目元'){ctx.fillStyle='#343f50';ctx.fillRect(-s*.25,-s*.12,s*.12,s*.08);ctx.fillRect(s*.14,-s*.12,s*.12,s*.08)}if(kind==='口元'){ctx.beginPath();ctx.arc(0,s*.27,s*.16,0,Math.PI);ctx.stroke()}}
 else if(kind==='手（つかむ）'){
 ctx.beginPath();ctx.moveTo(-s*.3,s*.52);ctx.lineTo(-s*.38,-s*.15);ctx.quadraticCurveTo(-s*.33,-s*.69,s*.31,-s*.51);
 ctx.lineTo(s*.39,-s*.29);ctx.quadraticCurveTo(-s*.2,-s*.4,-s*.04,s*.04);
 ctx.lineTo(s*.31,-s*.06);ctx.quadraticCurveTo(s*.48,-s*.03,s*.38,s*.13);ctx.lineTo(s*.13,s*.52);ctx.closePath();ctx.fill();ctx.stroke()
 }
 else if(kind.startsWith('手')){let grip=kind.includes('握る')||kind.includes('つかむ');ctx.beginPath();ctx.roundRect(-s*.27,-s*.1,s*.54,s*.62,s*.12);ctx.fill();ctx.stroke();if(!grip){for(let i=0;i<4;i++){const xx=(-.24+i*.16)*s,yy=kind.includes('指さす')&&i!==1?-s*.33:-s*(.65-Math.abs(i-1.5)*.09);ctx.beginPath();ctx.roundRect(xx,yy,s*.14,-yy+s*.11,s*.07);ctx.fill();ctx.stroke()}ctx.beginPath();ctx.ellipse(-s*.34,s*.05,s*.11,s*.23,-.6,0,2*Math.PI);ctx.fill();ctx.stroke()}else{for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(-s*.2,s*(.04+i*.13));ctx.lineTo(s*.22,s*(.04+i*.13));ctx.stroke()}}}
 else if(kind==='足（正面）'){
 ctx.beginPath();ctx.roundRect(-s*.21,-s*.56,s*.42,s*.72,s*.1);ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.ellipse(0,s*.18,s*.29,s*.25,0,0,2*Math.PI);ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.moveTo(-s*.24,s*.26);ctx.quadraticCurveTo(0,s*.33,s*.24,s*.26);ctx.stroke()
 }
 else if(kind.startsWith('足')){ctx.beginPath();ctx.roundRect(-s*.34,-s*.56,s*.43,s*.70,s*.08);ctx.fill();ctx.stroke();ctx.beginPath();ctx.roundRect(-s*.34,s*.07,s*.77,s*.25,s*.12);ctx.fill();ctx.stroke()}
 else if(kind==='スマートフォン'||kind==='本'){ctx.beginPath();ctx.roundRect(-s*.36,-s*.55,s*.72,s*1.1,s*.06);ctx.fill();ctx.stroke();ctx.strokeRect(-s*.29,-s*.45,s*.58,s*.82);if(kind==='本'){ctx.beginPath();ctx.moveTo(0,-s*.5);ctx.lineTo(0,s*.5);ctx.stroke()}}
 else if(kind==='机'||kind==='椅子'){ctx.fillRect(-s*.65,-s*.15,s*1.3,s*.18);ctx.strokeRect(-s*.65,-s*.15,s*1.3,s*.18);ctx.strokeRect(-s*.5,0,s*.1,s*.75);ctx.strokeRect(s*.4,0,s*.1,s*.75);if(kind==='椅子')ctx.strokeRect(-s*.5,-s*.65,s*1.0,s*.48)}
 else {ctx.beginPath();ctx.roundRect(-s*.4,-s*.4,s*.8,s*.8,s*.1);ctx.fill();ctx.stroke();ctx.font=Math.max(9,s*.22)+'px system-ui';ctx.fillStyle='#38475b';ctx.textAlign='center';if(boardMode!=='guide')ctx.fillText(kind,0,3)}
 if(editing){ctx.strokeStyle='#2856d9';ctx.setLineDash([4,3]);ctx.strokeRect(-s*.8,-s*.8,s*1.6,s*1.6);
 if(!o.locked){
  ctx.setLineDash([]);ctx.fillStyle='#fff';const d=clamp(11*PW/(ctx.canvas.getBoundingClientRect?.().width||PW),6,s*.5);
  for(const dx of [-.8,.8])for(const dy of [-.8,.8]){
   ctx.fillRect(dx*s-d/2,dy*s-d/2,d,d);ctx.strokeRect(dx*s-d/2,dy*s-d/2,d,d)
  }
 }}ctx.restore()}
function drawEffect(ctx,o,r,editing){
 const x=r.x+o.x*r.w,y=r.y+o.y*r.h,style=o.style||'bold';
 ctx.save();ctx.translate(x,y);ctx.rotate(o.rotation*Math.PI/180);
 if(boardMode==='guide'){ctx.setLineDash([4,4]);ctx.strokeStyle='#343434';ctx.lineWidth=1.6;const w=Math.min(r.w*.75,Math.max(24,o.size*[...o.text].length));ctx.strokeRect(-w/2,-o.size*.5,w,o.size);ctx.restore();return}
 if(style==='slant')ctx.transform(1,0,-.28,1,0,0);
 ctx.font=(style==='thin'?'300 ':'900 ')+o.size+'px system-ui';ctx.textAlign='center';
 ctx.lineWidth=style==='thin'?2:4;ctx.strokeStyle=style==='outline'?'#202733':'#fff';ctx.fillStyle=style==='outline'?'#fff':'#283041';
 const draw=()=>{if(o.vertical){[...o.text].slice(0,24).forEach((t,i)=>{ctx.strokeText(t,0,i*o.size);ctx.fillText(t,0,i*o.size)})}else{ctx.strokeText(o.text,0,0);ctx.fillText(o.text,0,0)}};
 const w=o.vertical?o.size:ctx.measureText(o.text).width,h=o.vertical?Math.max(1,[...o.text].slice(0,24).length)*o.size:o.size;
 if(style==='faded'){
  ctx.save();ctx.globalAlpha=.62;ctx.beginPath();
  for(let i=0;i<h+12;i+=3)ctx.rect(-w/2-5,i-o.size-4,w+10,2.2+Math.cos(i*.5)*.75);
  ctx.clip();draw();ctx.restore()
 }else draw();
 if(editing){ctx.strokeStyle='#2856d9';ctx.lineWidth=1;ctx.strokeRect(-w/2,-o.size,w,h+5)}
 ctx.restore()
}
function optionMenu(label,key,value,map){
 return '<label class="field">'+label+'<select data-boardfield="object.'+key+'">'+Object.entries(map).map(([k,t])=>'<option value="'+k+'" '+(value===k?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
}
const imgCache=new Map();
function replacementImage(src,canvas,editing){let img=imgCache.get(src);if(!img){img=new Image();img.src=src;img.onload=()=>{if(canvas.isConnected)drawPaper(canvas,editing)};imgCache.set(src,img)}return img.complete&&img.naturalWidth?img:null}
drawPaper=function(canvas,editing=false){if(!canvas)return;const b=page().board;let remembered=[];for(const pn of b.panels){if(boardMode==='text'||boardMode==='art'){remembered.push([pn,pn.figures,pn.scene,pn.caption,pn.bubble]);if(boardMode==='text'){pn.figures=[];pn.scene=''}else{pn.bubble='';pn.caption=''}}}try{basePaper(canvas,editing&&boardMode==='normal')}finally{for(const [pn,figs,s,c,b]of remembered){pn.figures=figs;pn.scene=s;pn.caption=c;pn.bubble=b}}
 if(editing&&boardMode==='normal'&&boardPanelTab==='panels'&&!v2pn().locked){
 const ctx=canvas.getContext('2d');ctx.save();ctx.lineWidth=3;ctx.strokeStyle='#2454dc';ctx.fillStyle='#fff';
 shapeHandles(panel(),rectFor(panelIndex)).forEach(([x,y],i)=>{ctx.beginPath();if(i<(v2pn().corners?.length||4))ctx.arc(x,y,10,0,2*Math.PI);else ctx.rect(x-7,y-7,14,14);ctx.fill();ctx.stroke()});ctx.restore()}
};
function objectLayers(b){
 const items=[];
 for(const i of stackIndices(b)){
  const pn=b.panels[i],v=pn.v2;
  for(const [kind,objects] of [['figure',pn.figures],['part',v.parts],['effect',v.effects],['bubble',v.bubbles]]){
   for(const x of objects)items.push({kind,x,i})
  }
 }
 const ranks=new Map((b.layerOrder||[]).map((id,k)=>[id,k]));
 return items.sort((a,b)=>(ranks.get(a.x.id)??Infinity)-(ranks.get(b.x.id)??Infinity))
}
function assignedIndex(b,item,home){
 const key=(item.v2||item).owner;
 if(key==='none')return -1;
 if(!key)return home;
 const index=b.panels.findIndex(p=>p.v2.frameKey===key);
 return index<0?home:index
}
function ownerTools(item,type){
 const b=page().board,owner=(item.v2||item).owner;
 return '<label class="field">所属コマ<select data-owner="'+type+'"><option value="">自動（配置したコマ）</option>'+
 b.panels.map((p,i)=>'<option value="'+i+'" '+(p.v2.frameKey===owner?'selected':'')+'>コマ '+(i+1)+' に固定</option>').join('')+
 '<option value="none" '+(owner==='none'?'selected':'')+'>どのコマにも属さない</option></select></label>'+
 vb('所属を変更','setOwner','data-target="'+type+'"')+'<p class="muted">位置は変わりません。配置したコマで引き続き編集できます。</p>'
}
function groupedPanels(pg){
 const b=pg.board,groups=b.panels.map(p=>({...p,figures:[],v2:{...p.v2,parts:[],effects:[],bubbles:[]}}));
 const free={figures:[],v2:{parts:[],effects:[],bubbles:[]}};
 for(const {x,i,kind} of objectLayers(b)){
  const to=groups[assignedIndex(b,x,i)]||free;
  if(kind==='figure')to.figures.push(x);else to.v2[kind+'s'].push(x)
 }
 if(free.figures.length||free.v2.parts.length||free.v2.effects.length||free.v2.bubbles.length)groups.push(free);
 return groups
}
function objectLayerControls(x,type){
 const list=objectLayers(page().board),at=list.findIndex(entry=>entry.x===x);
 if(at<0)return '';
 const last=list.length-1;
 return ownerTools(x,type)+'<div class="stack"><span class="muted">ページの重なり順　背面から '+(at+1)+' / '+list.length+'</span><div class="actions">'+
 [['front','最前面'],['up','前面へ'],['down','背面へ'],['back','最背面']].map(([mode,label],i)=>vb(label,'objectLayer','data-target="'+type+'" data-kind="'+mode+'" '+((i<2?at===last:!at)?'disabled':''))).join('')+'</div></div>'
}
function moveObjectLayer(b,x,kind){
 const list=objectLayers(b),at=list.findIndex(o=>o.x===x);
 const to=({back:0,down:at-1,up:at+1,front:list.length-1})[kind];
 if(at<0||!Number.isInteger(to)||to<0||to>=list.length||to===at)return false;
 pushUndo();list.splice(to,0,list.splice(at,1)[0]);b.layerOrder=list.map(o=>o.x.id);if(kind==='front')commonStep('front',x);return true
}
function paintObjectLayers(ctx,b,indices,editing){
 const visible=new Map(indices.map((i,k)=>[i,k]));
 for(const {kind,x,i} of objectLayers(b)){
  if(!visible.has(i)||boardMode==='art'&&kind==='bubble'||boardMode==='text'&&kind!=='bubble')continue;
  const pn=b.panels[i],v=pn.v2,r=rectFor(i,b);
  if(v.replacement&&kind==='figure'&&boardMode!=='text')continue;
  const outside=kind==='bubble'&&x.overflow;
  ctx.save();
  if(!outside&&!v.overflow){panelPath(ctx,pn,r);ctx.clip()}
  if(!outside)for(let n=visible.get(i)+1;n<indices.length;n++){
   const j=indices[n],top=rectFor(j,b);
   if(!v.overflow&&(r.x+r.w<top.x||top.x+top.w<r.x||r.y+r.h<top.y||top.y+top.h<r.y))continue;
   panelPath(ctx,b.panels[j],top);ctx.rect(-PW,-PH,3*PW,3*PH);ctx.clip('evenodd')
  }
  const selected=editing&&i===panelIndex;
  if(kind==='figure')paintBoardFigure(ctx,x,r,selected&&figureId===x.id,pn);
  else ({bubble:drawBubble,part:drawPart,effect:drawEffect})[kind](ctx,x,r,selected&&selectedOverlay===x.id);
  ctx.restore()
 }
}
function drawPanelExtras(ctx,pn,i,r,canvas,editing,ordered){
 const v=pn.v2||extraPanel(pn);
 if(v.replacement&&boardMode!=='text'){let im=replacementImage(v.replacement,canvas,editing);if(im){ctx.fillStyle='#fff';ctx.fillRect(r.x,r.y,r.w,r.h);const q=Math.max(r.w/im.width,r.h/im.height);ctx.drawImage(im,r.x+(r.w-im.width*q)/2,r.y+(r.h-im.height*q)/2,im.width*q,im.height*q)}}if(ordered)return;if(boardMode!=='text'){for(const o of v.parts)drawPart(ctx,o,r,editing&&i===panelIndex&&selectedOverlay===o.id);for(const o of v.effects)drawEffect(ctx,o,r,editing&&i===panelIndex&&selectedOverlay===o.id)}if(boardMode!=='art')for(const o of v.bubbles)if(!o.overflow)drawBubble(ctx,o,r,editing&&i===panelIndex&&selectedOverlay===o.id);
}
function xRange(label,key,value,min,max,step=.01){return '<label class="range-row"><span>'+esc(label)+'</span><input type="range" data-boardfield="'+esc(key)+'" value="'+value+'" min="'+min+'" max="'+max+'" step="'+step+'"><output>'+Number(value).toFixed(step===1?0:2)+'</output></label>'}
function boardObjects(){const v=v2pn();return [...v.bubbles.map(x=>({...x,kind:'bubble',label:x.text||'吹き出し'})),...v.parts.map(x=>({...x,kind:'part',label:x.kind})),...v.effects.map(x=>({...x,kind:'effect',label:x.text}))]}
function findOverlay(){const pn=v2pn();for(const [kind,ar]of [['bubble',pn.bubbles],['part',pn.parts],['effect',pn.effects]]){const x=ar.find(x=>x.id===selectedOverlay);if(x)return {kind,x,ar}}return null}
function objectInspector(){const found=findOverlay();if(!found)return '<p class="muted">配置した要素を選択すると調整できます。</p>';const{kind,x}=found;let extra='';
if(kind==='bubble'){extra=optionMenu('しっぽの形','tailStyle',x.tailStyle||(x.shape==='thought'?'bubbles':'normal'),{normal:'通常',bubbles:'泡'})+optionMenu('声量','voice',x.voice,voiceOptions)+'<label class="field">文章<textarea data-boardfield="object.text">'+esc(x.text)+'</textarea></label><label class="field">話者<select data-boardfield="object.speaker"><option value="">ナレーション</option>'+charOptions(x.speaker)+'</select></label><label class="field">形<select data-boardfield="object.shape">'+Object.entries(SHAPES).map(([k,n])=>'<option value="'+k+'" '+(x.shape===k?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+xRange('幅','object.w',x.w,.12,.96)+xRange('高さ','object.h',x.h,.08,.93)+xRange('文字','object.size',x.size,8,44,1)+'<div class="actions">'+vb(x.vertical?'横書き':'縦書き','toggleVertical')+vb(x.tail?'しっぽなし':'しっぽあり','toggleTail')+vb('反転','flipOverlay')+vb(x.offscreen?'画面外の声':'画面内の声','toggleOutside','aria-pressed="'+!!x.offscreen+'"')+vb(x.overflow?'コマ外にはみ出す':'コマ内に収める','toggleOverflow','aria-pressed="'+!!x.overflow+'"')+'</div>'}
else if(kind==='part')extra='<label class="field">パーツの種類<select data-boardfield="object.kind">'+PARTS.map(n=>'<option '+(x.kind===n?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label><label class="field">対象人物<select data-boardfield="object.characterId">'+charOptions(x.characterId,true)+'</select></label>'+xRange('大きさ','object.scale',x.scale,.1,3,.05)+xRange('回転','object.rotation',x.rotation,-180,180,1)+vb('左右反転','flipOverlay');
else extra=optionMenu('描き文字の表現','style',x.style,effectStyles)+'<label class="field">描き文字<input data-boardfield="object.text" value="'+esc(x.text)+'"></label>'+xRange('文字','object.size',x.size,10,80,1)+xRange('回転','object.rotation',x.rotation,-180,180,1)+vb(x.vertical?'横書き':'縦書き','toggleVertical');
return '<div class="stack">'+objectLayerControls(x,'overlay')+vb(x.locked?'要素の固定を解除':'この要素を固定','lockOverlay','aria-pressed="'+!!x.locked+'"')+extra+xRange('左右','object.x',x.x,.02,.98)+xRange('上下','object.y',x.y,.02,.98)+'<div class="actions">'+vb('複製','duplicateOverlay')+vb('削除','deleteOverlay','','danger')+'</div></div>'}
let paperView={page:null,z:1,u:0,v:0,pan:false};
function paperHits(cv,e){
 const rect=cv.getBoundingClientRect(),px=(e.clientX-rect.x)*PW/rect.width,py=(e.clientY-rect.y)*PH/rect.height,b=page().board;
 return objectLayers(b).reverse().filter(({kind,x,i})=>{
  const r=rectFor(i,b);
  if(!(x.overflow||b.panels[i].v2.overflow||inPanel(b.panels[i],r,px,py)))return false;
  if(kind==='figure'){
   if(!inFigureCrop(x,r,px,py))return false;
   const pts=Object.values(x.joints).map(j=>phys(x,r,j)),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
   return px>=Math.min(...xs)-20&&px<=Math.max(...xs)+20&&py>=Math.min(...ys)-25&&py<=Math.max(...ys)+25
  }
  const s=Math.min(r.w,r.h)*.12*(x.scale||1);
  return Math.abs(px-r.x-x.x*r.w)<(x.w?r.w*x.w/2:s)&&Math.abs(py-r.y-x.y*r.h)<(x.h?r.h*x.h/2:s)
 })
}
function chooseLayer({kind,x,i}){
 panelIndex=i;selectedOverlay=kind==='figure'?'':x.id;
 if(kind==='figure'){figureId=x.id;commonStep('select',x)}
 boardPanelTab='objects';render()
}
function layerPicker(list){
 if(!list.length||X('dialog').open)return;
 const labels=list.map(({kind,x,i},j)=>{
  const label=kind==='figure'?(project().characters.find(c=>c.id===x.characterId)?.name||'人物')+'・'+x.pose:kind==='part'?x.kind:(kind==='effect'?'擬音':'吹き出し')+'・'+x.text.slice(0,32);
  return vb((j===0?'手前　':'')+'コマ '+(i+1)+'　'+esc(label)+((x.v2||x).locked?'（固定中）':''),'layerPick','data-index="'+j+'"')
 });
 dialog('重なった要素を選択',labels.join(''),d=>{
  const ok=d.querySelector('[value=ok]');ok.hidden=true;
  let selected;
  d.addEventListener('close',()=>{ok.hidden=false;if(selected){chooseLayer(selected);if(list.indexOf(selected)>0&&selected.kind==='figure')commonStep('pick',selected.x)}},{once:true});
  for(const button of d.querySelectorAll('[data-v2=layerPick]'))button.onclick=()=>{selected=list[+button.dataset.index];d.close('cancel')}
 })
}
function attachPaperView(cv){
 if(paperView.page!==page())paperView={page:page(),z:1,u:0,v:0,pan:false};
 const view=paperView,box=document.createElement('div'),bar=document.createElement('div');
 box.className='paper-window';bar.className='paper-controls';
 bar.innerHTML=vb('−','zoomOut','aria-label="縮小"')+'<output id="paperScale"></output>'+vb('＋','zoomIn','aria-label="拡大"')+vb('全体','zoomAll')+vb('コマに合わせる','zoomPanel')+vb('移動','panView','aria-label="原稿を移動"');
 cv.before(bar,box);box.append(cv);box.tabIndex=0;box.setAttribute('aria-label','原稿。2本指またはCtrlとスクロールで拡大縮小。長押しで重なりを選択');
 function apply(){
  const {z}=view;
  view.u=clamp(view.u,Math.min(.08-z,0),.92);view.v=clamp(view.v,Math.min(.08-z,0),.92);
  cv.style.transform='translate('+view.u*100+'%,'+view.v*100+'%) scale('+z+')';
  cv.style.cursor=view.pan?'grab':'';
  X('paperScale').textContent=Math.round(z*100)+'%';
  bar.querySelector('[data-v2=panView]').setAttribute('aria-pressed',String(view.pan))
 }
 const point=e=>{const r=box.getBoundingClientRect();return [(e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height]};
 const at=(z,[x,y]=[.5,.5],target=[x,y])=>{
  const k=paperSpec(page().board.paper).width/Math.max(box.clientWidth,1);
  z=clamp(z,Math.min(.05*k,1),Math.max(8*k,1));const t=z/view.z;
  view.u=target[0]-(x-view.u)*t;view.v=target[1]-(y-view.v)*t;view.z=z;apply();if(z>1.05)commonStep('zoom')
 };
 function action(key){
  if(key==='zoomAll')Object.assign(view,{u:0,v:0,z:1,pan:false});
  if(key==='panView')view.pan=!view.pan;
  if(key==='zoomIn'||key==='zoomOut')at(view.z*(key==='zoomIn'?1.3:1/1.3));
  if(key==='zoomPanel'){panelStep('focus');
   const r=rectFor(panelIndex),x=(r.x+r.w/2)/PW,y=(r.y+r.h/2)/PH;
   at(.95*Math.min(PW/r.w,PH/r.h),[view.u+x*view.z,view.v+y*view.z],[.5,.5])
  }
  apply()
 }
 bar.onclick=e=>{e.stopPropagation();action(e.target.dataset.v2)};
 box.onkeydown=e=>{const cmd={'+':'zoomIn','=':'zoomIn','-':'zoomOut','0':'zoomAll'}[e.key];if(cmd){e.preventDefault();action(cmd)}};
 box.addEventListener('wheel',e=>{
  if(!(e.ctrlKey||e.metaKey))return;
  e.preventDefault();at(view.z*Math.exp(-.01*e.deltaY*(e.deltaMode===1?16:1)),point(e))
 },{passive:false});
 apply();
 const touches=new Map();
 let pinch=null,first=null,timer=null,replay=false;
 const stop=e=>{e.preventDefault();e.stopImmediatePropagation()};
 const pair=()=>{
  const [a,b]=[...touches.values()],mid=point({clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2});
  return {mid,dist:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
 };
 box.addEventListener('contextmenu',e=>e.preventDefault());
 box.addEventListener('pointerdown',e=>{
  if(replay||e.button!==0)return;
  if(e.pointerType==='touch')touches.set(e.pointerId,e);
  if(touches.size>=2){
   stop(e);clearTimeout(timer);
   if(first?.sent){
    if(drag||overlayDrag){cancelTransfer(drag||overlayDrag);drag=overlayDrag=null}
    cv.abortShape?.();
    undoBoard=first.undo;redoStack=first.redo;
    panelIndex=first.panel;figureId=first.figure;selectedOverlay=first.overlay;drawPaper(cv,true)
   }
   first=null;pinch=pair();cv.setPointerCapture(e.pointerId);return
  }
  const hits=boardPanelTab==='objects'&&boardMode==='normal'?paperHits(cv,e):[];
  if(!view.pan&&e.pointerType!=='touch'&&hits.length<2&&e.target===cv){
   if(project().v2.lesson?.course==='common'&&hits.length===1&&hits[0].kind!=='figure'&&hits[0].x.id!==selectedOverlay&&!selectedOverlay){stop(e);chooseLayer(hits[0])}
   return
  }
  stop(e);cv.setPointerCapture(e.pointerId);
  first={e,hits,pan:view.pan||e.target!==cv,start:point(e),u:view.u,v:view.v,undo:undoBoard.slice(),redo:redoStack.slice(),panel:panelIndex,figure:figureId,overlay:selectedOverlay};
  if(!first.pan&&hits.length>1)timer=setTimeout(()=>{if(first&&!first.sent&&cv.isConnected){first.held=true;layerPicker(hits)}},520)
 },true);
 box.addEventListener('pointermove',e=>{
  if(touches.has(e.pointerId))touches.set(e.pointerId,e);
  if(pinch){
   stop(e);if(touches.size<2)return;
   const next=pair();at(view.z*next.dist/pinch.dist,pinch.mid,next.mid);pinch=next;return
  }
  if(!first||first.e.pointerId!==e.pointerId||first.sent)return;
  const down=first.e;
  if(first.held||Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<4){stop(e);return}
  clearTimeout(timer);
  if(first.pan){
   stop(e);const [x,y]=point(e);
   view.u=first.u+x-first.start[0];view.v=first.v+y-first.start[1];apply();return
  }
  first.sent=true;replay=true;
  try{cv.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerType:down.pointerType,pointerId:down.pointerId,clientX:down.clientX,clientY:down.clientY,button:0,buttons:1}))}finally{replay=false}
 },true);
 for(const name of ['pointerup','pointercancel'])box.addEventListener(name,e=>{
  clearTimeout(timer);touches.delete(e.pointerId);
  if(pinch){stop(e);if(!touches.size)pinch=null;return}
  if(!first||first.e.pointerId!==e.pointerId)return;
  const f=first;first=null;
  if(f.sent)return;
  stop(e);if(f.pan||f.held||name==='pointercancel')return;
  if(f.hits.length)chooseLayer(f.hits[0]);
  else{const r=cv.getBoundingClientRect(),i=frontPanel(page().board,(e.clientX-r.x)*PW/r.width,(e.clientY-r.y)*PH/r.height);
   if(i>=0){panelIndex=i;figureId='';selectedOverlay='';render()}}
 },true)
}
const partTasks=[
 '「＋ パーツ」で手を一つ置きます。人物は後で設定できます。',
 '「パーツの種類」で今とは別の形を選びます。',
 '四隅の□を外に引くか、「大きさ」を右へ動かします。',
 '「左右反転」で向きを変えます。',
 '「対象人物」でこのパーツの持ち主を選びます。'
];
const bubbleTasks=[
 '「＋ 吹き出し」で楕円を置きます。セリフは空欄で進められます。',
 '吹き出しの中央を引いて、人物の近くへ移動します。',
 'しっぽの先の丸を引いて、話す人物の方へ向けます。',
 '「形」から「ギザギザ」を選びます。',
 '「話者」で話す人物を指定します。',
 '「反転」でしっぽを反対側へ移します。'
];
const figureTasks=[
 '「＋ 人物」で登場人物を選んで配置します。',
 '胴体の中央を引いて人物を移動します。',
 '四隅の□を引いて人物の大きさを変えます。',
 '「ポーズ」で別の姿勢を選びます。',
 '手や足、ひじ、ひざの丸を引いて動かします。',
 '人物を左右反転します。',
 '構図の「バスト」か表示範囲の「バストアップ」を選びます。',
 '「登場人物」で別の人物に変更します。'
];
const commonTasks=[
 '指2本で広げるか、Ctrl＋スクロールや「＋」で原稿を拡大します。',
 '人物をタップします。必要なら「全体」で戻せます。',
 '人物が重なるところを長押しして、奥の人物を選びます。',
 '選んだ人物を「最前面」に移します。',
 '下のコマの吹き出しを選んで「削除」を押します。',
 '「取り消し」で同じ吹き出しを復元します。'
];
function commonStep(action,x){
 const l=project().v2.lesson;
 if(l?.course!=='common'||l.paused||['zoom','select','pick','front','delete','undo'][l.step]!==action)return;
 if(action==='pick'||action==='delete')l.target=x.id;
 if((action==='front'||action==='undo')&&x?.id!==l.target&&l.target)return;
 l.step++;save();const box=X('practiceHint');if(box)box.innerHTML=partHint()
}
const pageTasks=[
 '「ページ追加」で用紙とコマ割りを選びます。',
 '今の用紙と別の比率を選んで「用紙を適用」を押します。',
 '前後どちらかのページに移動します。',
 '「ページ複製」でコピーを作ります。',
 '「前へ移動」または「後へ移動」で順番を変えます。',
 '「ページを削除」を選んで確認します。ごみ箱から戻せます。',
 '「作画用の書き出し」を開いて画像を確認します。'
];
function pageStep(action){
 const l=project().v2.lesson;
 if(l?.course!=='pages'||l.paused||['add','ratio','move','duplicate','order','delete','export'][l.step]!==action)return;
 l.step++;l.target=pageId;save();if(X('practiceHint'))X('practiceHint').innerHTML=partHint()
}
let lastRemovedPage=null;
function pageActions(){
 const restore=lastRemovedPage&&lastRemovedPage.chapter===chapter().id&&state.v2.trash.some(t=>t.id===lastRemovedPage.id);
 return vb('ページを削除','dropBoardPage',chapter().pages.length<2?'disabled':'','danger')+(restore?vb('ページ削除を取り消す','undoDropPage'):'')+vb('作画用の書き出し','chapterGuide')
}
function switchBoardPage(id){
 pageId=id;panelIndex=0;figureId=selectedOverlay='';undoBoard=[];redoStack=[];
}
const panelTasks=[
 '「コマ割りを選ぶ」で2段などの構図を選びます。',
 '原稿上の角の丸を内側へ引いて形を変えます。',
 '「コマを追加」で重なるコマを追加します。',
 '今のコマを削除してみましょう。',
 '原稿の上の「コマに合わせる」で拡大します。',
 '「カメラ」で視点を指定します。',
 '「断ち切り」でページ端まで伸ばす辺を選びます。',
 '「演出・セリフ」の「場面・背景」にメモを書きます。'
];
function panelStep(action){
 const l=project().v2.lesson;
 if(l?.course!=='panels'||l.paused||['template','reshape','add','delete','focus','camera','bleed','memo'][l.step]!==action)return;
 l.step++;l.target=v2pn().frameKey;save();if(X('practiceHint'))X('practiceHint').innerHTML=partHint()
}
const rehearsalSteps=[
 ['switch','ChatGPTに切り替える','画像と文章を用意できました。作画アプリに移る練習をします。'],
 ['attach','＋ 画像を添付','入力欄のそばにある「＋」から画像を選びます。'],
 ['choose','画像を追加','ページと上下のコマを選んで追加します。'],
 ['paste','文章を貼り付ける','コピーした作画指示文を入力欄に貼り付けます。'],
 ['send','送信を練習','添付した画像とセリフを確認し、練習用の送信ボタンを押します。']
];
function rehearsalItems(){
 const items=chapterGuides([page()]);
 const chosen=guideChoice(items,10);return items.filter((x,i)=>chosen.includes(i))
}
function rehearsalCard(key){
 const i=rehearsalSteps.findIndex(a=>a[0]===key);
 if(i<0)return '';
 const files=i>=2?rehearsalItems():[];
 const list=files.map((x,j)=>i===2?'<label class="row"><input type="checkbox" data-rehearse="'+j+'">'+esc(x.label)+'</label>':'<span>'+esc(x.name)+'</span>').join('');
 return '<section class="stack"><strong>作画アプリの操作体験</strong><small>練習画面です。外部への送信やクリップボードの読み取りはありません。</small>'+list+
 (i>0?'<textarea aria-label="作画依頼の練習" rows="4" readonly placeholder="作画の指示">'+(i>=4?esc(guideInstructions(files)):'')+'</textarea>':'')+
 vb(rehearsalSteps[i][1],'rehearse', 'data-kind="'+key+'"','primary')+'</section>'
}
const introTitles=['作品をつくる','2段に割る','人物を配置する','セリフを書く','作画を依頼する'];
const introTasks=[
 [1,'next','1ページ目を開きました。次はコマ割りです。'],
 [2,'two','「コマ割りを選ぶ」で「2段」を選び、確定します。'],
 [2,'next','上下にコマができました。人物を入れましょう。'],
 [3,'first','上段で「＋ 人物」を押して、ミナを選びます。'],
 [3,'face','ミナを選び、「構図に合わせる」で「顔」を押します。'],
 [3,'second','下段で「＋ 人物」を押して、同じミナを選びます。'],
 [3,'pose','下段の人物の「ポーズ」を「挙手」などに変えます。'],
 [3,'move','下段の人物の胴体を指で引いて、位置を変えます。'],
 [3,'undo','「元に戻す」で今の移動を取り消します。'],
 [3,'next','人物の配置ができました。'],
 [4,'line2','下段の「＋ 吹き出し」でセリフを入れます。'],
 [4,'next','セリフが入りました。作画資料を用意しましょう。'],
 [5,'export','「作画用画像を選ぶ・保存」を開き、画像を保存します。'],
 [5,'copy','「作画用画像を選ぶ・保存」で「文章をコピー」を押します。'],
 ...rehearsalSteps.map(([key,,text])=>[5,key,text])
];
function introFocus(){
 const act=introAction();
 boardPanelTab=['export','copy'].includes(act)?'review':'objects';
 panelIndex=['second','pose','move','undo','line2'].includes(act)&&page().board.panels.length>1?1:0;
 selectedOverlay='';figureId=panel().figures.at(-1)?.id||''
}
function introAction(){const l=project().v2.lesson;return l?.course==='intro'&&!l.paused?introTasks[l.step]?.[1]:''}
function introAdvance(action){
 if(introAction()!==action)return;
 const l=project().v2.lesson;l.step++;save();
 if(X('practiceHint'))X('practiceHint').innerHTML=partHint()
}
function introHint(l){
 if(introTasks[l.step]?.[1]==='undo'&&!undoBoard.length)l.step--;
 const row=introTasks[l.step],stage=row?.[0]||5;
 const buttons=(!row?vb('もう一度','startIntro'):l.paused?vb('再開','resumeParts',xid(project().id)):((row[1]==='next'?vb('つづける','introNext','','primary'):'')+(l.step?vb('ひとつ前へ','introBack'):'')+vb('ここで休む','leaveParts')))+(!row||l.paused?vb('元の作品へ','leaveParts'):'');
 return '<div class="stack" role="status"><strong>入門 '+stage+' / 5　'+introTitles[stage-1]+'</strong><progress style="width:100%" max="'+introTasks.length+'" value="'+l.step+'"></progress><span>'+(row?row[2]:'入門を完了しました。作画アプリに保存した画像を添付し、文章を貼り付けてください。送信はご自身で行います。')+'</span>'+(l.paused?'':rehearsalCard(row?.[1]))+'<div class="actions">'+buttons+'</div></div>'
}
const courses={
 intro:['入門','startIntro',introTasks],
 common:['共通操作','startCommon',commonTasks],
 figures:['人物','startFigures',figureTasks],
 parts:['パーツ','startParts',partTasks],
 bubbles:['吹き出し','startBubbles',bubbleTasks],
 panels:['コマ','startPanels',panelTasks],
 pages:['ページ','startPages',pageTasks]
};
const tasksFor=l=>courses[l.course][2];
function practiceMenu(){
 const active=state.projects.filter(p=>p.v2?.lesson&&p.v2.lesson.step<tasksFor(p.v2.lesson).length);
 return section('画像ネームの練習','<p>入門で最初の1ページを仕上げるか、6つのコースで操作を練習できます。</p><div class="actions">'+active.map(p=>vb(esc(p.name)+' を再開（'+(p.v2.lesson.step+1)+'/'+tasksFor(p.v2.lesson).length+'）','resumeParts',xid(p.id))).join('')+vb('はじめてのコマ割り','startIntro','','primary')+Object.values(courses).filter(c=>c[1]!=='startIntro').map(([title,action])=>vb(title+'を練習',action)).join('')+'</div>')
}
function openPractice(z){
 state.active=z.id;cid=chapterId=pageId=figureId=selectedOverlay='';panelIndex=0;undoBoard=[];redoStack=[];boardMode='normal';boardPanelTab='objects';
 hydrate();syncSelection();
 const l=z.v2.lesson;
 if(l?.course==='intro'){l.paused=false;introFocus()}else if(l?.course==='panels'){
  l.paused=false;boardPanelTab='panels';panelIndex=Math.max(0,page().board.panels.findIndex(p=>p.v2.frameKey===l.target))
 }else if(l?.course==='pages'){
  l.paused=false;boardPanelTab='page';
  if(chapter().pages.some(pg=>pg.id===l.target))pageId=l.target
 }else if(l){l.paused=false;const i=page().board.panels.findIndex(p=>(l.course==='figures'||l.course==='common'?p.figures:p.v2[l.course]).some(o=>o.id===l.target));if(i>=0){panelIndex=i;if(l.course==='figures'||l.course==='common')figureId=l.target;else selectedOverlay=l.target}}
 location.hash='board';done();window.scrollTo(0,0)
}
function partHint(){
 const l=project().v2.lesson;if(!l)return '';
 if(l.course==='intro')return introHint(l);
 const tasks=tasksFor(l),n=tasks.length,over=l.step===n;
 const msg=over?(l.skips?'最後まで進みました。スキップ '+l.skips+' 件':n+'つの操作をすべて完了しました。'):tasks[l.step];
 return '<div role="status" class="stack"><strong>'+courses[l.course][0]+'練習 '+Math.min(l.step+1,n)+' / '+n+'</strong><progress style="width:100%" max="'+n+'" value="'+l.step+'"></progress><span>'+msg+'</span><div class="actions">'+
 (over?vb('もう一度練習',courses[l.course][1]):l.paused?vb('再開','resumeParts',xid(project().id)):vb('スキップ','skipPartTask')+vb('中断','pauseParts'))+vb('元の作品へ','leaveParts')+'</div></div>'
}
function stepPart(action,o,old,course='parts'){
 const l=project().v2.lesson;if(!l||l.paused||l.step>=tasksFor(l).length||(action!=='skip'&&course!==l.course))return;
 if(action==='place')l.target=o.id;
 if(action==='skip'){l.skips++}
 else if(!o||o.id!==l.target||!(course==='figures'?['place','move','scale','pose','joint','flip','bust','characterId'].map(k=>action===k):course==='bubbles'?[action==='place',action==='move',action==='tip',action==='shape'&&o.shape==='burst',action==='speaker'&&!!o.speaker,action==='flip']:[
 action==='place',action==='kind'&&old!==o.kind,action==='scale'&&o.scale>old,
 action==='flip',action==='characterId'&&!!o.characterId&&old!==o.characterId
 ])[l.step])return;
 l.step++;save();const box=X('practiceHint');if(box)box.innerHTML=partHint()
}
function enhanceBoard(){const a=$('.board-grid .inspector'),f=figure(),rects=boardRects(),r=rects[panelIndex],pn=v2pn(),pg=page();if(!a||!pn)return;
 if(pg.board.paper&&X('paper')){
  const spec=paperSpec(pg.board.paper);
  X('paper').style.aspectRatio=spec.width+' / '+spec.height
 }
 a.querySelector('.layout-options')?.insertAdjacentHTML('beforebegin',vb('コマ割りを選ぶ（36種）','chooseComposition'));
 const tool=(project().v2.training?vb('受け渡しの練習に戻る','masterOpen',xid(project().id),'primary'):'')+(project().v2.lesson?'<div id="practiceHint">'+partHint()+'</div>':'')+section('ネーム制作ツール','<div class="x-pillnav">'+[['objects','要素'],['panels','コマ'],['page','ページ'],['review','検品・出力']].map(([k,n])=>vb(n,'boardTool','data-kind="'+k+'"',boardPanelTab===k?'primary':'secondary')).join('')+'</div>'+(
boardPanelTab==='objects'?'<div class="stack"><div class="actions">'+vb('＋ 吹き出し','addBubble','','primary')+vb('＋ パーツ','addPart')+vb('＋ 擬音','addEffect')+'</div><div class="figure-list">'+boardObjects().map(o=>vb((o.locked?'固定中・':'')+esc(o.label.slice(0,12)),'selectOverlay',xid(o.id),selectedOverlay===o.id?'primary':'secondary')).join('')+'</div>'+objectInspector()+(f?'<div class="hr"></div>'+headChoices(f)+frameControls(f)+'<h3>人物の向き</h3><label class="field">向き<select data-boardfield="figure.facing">'+['正面','斜め前','横','斜め後ろ','後ろ'].map(k=>'<option '+(k===f.v2.facing?'selected':'')+'>'+k+'</option>').join('')+'</select></label>'+xRange('体幅','figure.body',f.v2.body,.6,1.7,.05)+'<label class="field">このコマの服装<input maxlength="500" data-boardfield="figure.outfit" value="'+esc(f.v2.outfit||'')+'"></label><label class="field">視線<select data-boardfield="figure.lookAt"><option value="">指定なし</option><option value="reader" '+(f.v2.lookAt==='reader'?'selected':'')+'>読者</option>'+charOptions(f.v2.lookAt)+'</select></label>':'')+'</div>':
boardPanelTab==='panels'?'<div class="stack"><p class="muted">丸で頂点、四角で辺を動かします。隣との連動は凸四角形のみです。</p>'+vb(linkPanels?'隣の辺と連動中':'隣の辺と連動する','linkPanels','aria-pressed="'+linkPanels+'"',linkPanels?'primary':'secondary')+polygonTools(pn)+panelStackTools()+bleedTools(pn)+'<label class="field">カメラ<select data-boardfield="panel.camera">'+Object.entries(cameraOptions).map(([k,t])=>'<option value="'+k+'" '+(k===pn.camera?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'+'<label class="field">コマの背景<select data-boardfield="panel.backdrop">'+Object.entries(backdrops).map(([k,n])=>'<option value="'+k+'" '+(pn.backdrop===k?'selected':'')+'>'+n+'</option>').join('')+'</select></label><div class="actions">'+vb('長方形に戻す','resetQuad',pn.locked?'disabled':'')+vb(pn.locked?'固定解除':'コマ位置を固定','lockPanel')+vb(pn.overflow?'枠内に収める':'枠外表示を許可','overflowPanel')+vb(pn.border?'枠を消す':'枠を表示','borderPanel')+'</div><div class="actions">'+vb('横に分割','splitHorizontal')+vb('縦に分割','splitVertical')+vb('コマを追加','addFreePanel')+vb('削除','deletePanel','','danger')+vb('統合','mergePanel')+'</div>'+xRange('X位置','rect.0',r[0],0,.95)+xRange('Y位置','rect.1',r[1],0,.95)+xRange('幅','rect.2',r[2],.04,1)+xRange('高さ','rect.3',r[3],.04,1)+xRange('枠線','panel.border',pn.border,0,15,1)+'<div class="actions">'+vb('画像でコマを貼替','replacePanel')+vb('貼替解除','clearPanel')+'</div></div>':
boardPanelTab==='page'?'<div class="stack">'+gutterControl(pg.board)+'<label class="field">このページの用紙<select id="paperChoice">'+paperOptions(paperSpec(pg.board.paper).aspectId)+'</select></label>'+vb('用紙を適用','setPaper')+'<div class="actions">'+vb('前のページ','prevPage')+vb('次のページ','nextPage')+vb('ページ追加','addBoardPage')+vb('ページ複製','duplicateBoardPage')+vb('前へ移動','movePageUp')+vb('後へ移動','movePageDown')+pageActions()+'</div><p class="muted">'+esc(pg.title)+'</p>'+vb('編集用コマ割りを開く','openEditable')+vb('MANGA BLOCKING用に保存','saveEditable')+vb('ページの設定JSON','pageBoardExport')+vb('ページ設定の取込','pageBoardImport')+'</div>':
'<div class="stack"><div class="actions">'+[['normal','通常'],['text','セリフだけ'],['art','絵だけ']].map(([k,n])=>vb(n,'reviewMode','data-kind="'+k+'"',boardMode===k?'primary':'secondary')).join('')+'</div>'+vb('縮小ページ一覧','thumbnailReview')+vb('構造チェック','reviewChecks')+vb('テキストネーム雛形','copyNameTemplate')+vb('作画用画像を選ぶ・保存','guideExport','','primary')+vb('この話の作画用画像をまとめて選ぶ','chapterGuide')+vb('作画用ZIP出力','artZip')+vb('採用候補へ登録','sendBoardVersion')+'</div>'),'');a.insertAdjacentHTML('afterbegin',tool);const toolbar=$('.board-toolbar .actions');toolbar?.insertAdjacentHTML('beforeend',vb('やり直し','redoBoard',redoStack.length?'':'disabled'));if(boardMode!=='normal')drawPaper(X('paper'),false);attachPaperView(X('paper'));attachShape(X('paper'));attachOverlay();if(pn.locked)for(const input of a.querySelectorAll('[data-boardfield^="rect."]'))input.disabled=true;
if(f?.v2?.locked)for(const el of a.querySelectorAll('[data-fig],[data-boardfield^="figure."],[data-action="deleteFigure"],[data-action="flipFigure"],[data-action="resetPose"]'))el.disabled=true;
if(findOverlay()?.x.locked)for(const el of a.querySelectorAll('[data-boardfield^="object."],[data-v2="deleteOverlay"],[data-v2="flipOverlay"],[data-v2="toggleVertical"],[data-v2="toggleTail"],[data-v2="toggleOutside"],[data-v2="toggleOverflow"]'))el.disabled=true;
if(pg.board.panels.some(x=>x.v2.locked))for(const button of a.querySelectorAll('[data-action="layout"]'))button.disabled=true;
bindGutter();const bg=a.querySelector('[data-boardfield="panel.backdrop"]');if(bg)bg.addEventListener('input',pushUndo)}
function dragStore(b,i,key){
 const pn=b.panels[i];return key==='figures'?pn.figures:pn.v2[key]
}
function dragStart(item,key,r,x,y,pointer){
 const b=page().board,origin=panelIndex;
 return {item,key,r,pointer,origin,current:origin,start:clone(item),dx:r.x+item.x*r.w-x,dy:r.y+item.y*r.h-y,
  order:objectLayers(b).map(o=>o.x.id),previous:b.layerOrder,slot:dragStore(b,origin,key).indexOf(item)}
}
function dragAcross(d,x,y){
 const b=page().board,px=x+d.dx,py=y+d.dy,hit=frontPanel(b,px,py);
 let next=hit<0?d.current:hit;
 const {item,key,start,r}=d,margin=key==='figures' ? .01 : .02;
 if(next!==d.current&&dragStore(b,next,key).length>=({figures:20,parts:100,effects:80,bubbles:80})[key]){
  if(d.blocked!==next)toast('移動先のコマにこれ以上配置できません');
  d.blocked=next;return
 }
 const target=rectFor(next,b);
 if(next!==d.current){
  const from=dragStore(b,d.current,key),to=dragStore(b,next,key),slot=from.indexOf(item);
  if(slot<0)return;
  from.splice(slot,1);
  if(next===d.origin)to.splice(d.slot,0,item);else to.push(item);
  b.layerOrder=next===d.origin?d.previous:d.order;
  d.current=panelIndex=next;
  const factor=Math.min(r.w,r.h)/Math.min(target.w,target.h);
  if(key==='figures'||key==='parts'){
   item.scale=clamp(start.scale*factor,.01,60);
   const spec=paperSpec(b.paper),m=(page().v2.nativeCanvas||b.templateCanvas)?M:0;
   const extent=q=>key==='parts'?1:Math.min(q.w*spec.width/(PW-2*m),q.h*spec.height/(PH-2*m));
   (item.v2||item).exportFactor=(start.v2||start).exportFactor||1;
   if(next!==d.origin)(item.v2||item).exportFactor*=start.scale*extent(r)/(item.scale*extent(target))
  }else if(key==='bubbles'){
   item.w=clamp(start.w*r.w/target.w,.01,24);item.h=clamp(start.h*r.h/target.h,.01,24)
  }
 }
 if(key==='figures'&&(figureCut(item)||start.x<0||start.x>1||start.y<0||start.y>1)){
  item.x=clamp((px-target.x)/target.w,-12,13);item.y=clamp((py-target.y)/target.h,-12,13);return
 }
 item.x=clamp((px-target.x)/target.w,margin,1-margin);
 item.y=clamp((py-target.y)/target.h,margin,1-margin)
}
function cancelTransfer(d){
 const b=undoBoard.pop();
 if(b)page().board=b;
 panelIndex=d.origin
}
function restoreDragSelection(b){
 const moved=objectLayers(b).find(o=>o.x.id===(selectedOverlay||figureId));
 panelIndex=moved?.i??clamp(panelIndex,0,b.panels.length-1)
}
function attachOverlay(){const cv=X('paper');if(!cv)return;const point=e=>{let r=cv.getBoundingClientRect();return[(e.clientX-r.left)*PW/r.width,(e.clientY-r.top)*PH/r.height]};
cv.addEventListener('pointerdown',e=>{if(boardMode!=='normal')return;let [x,y]=point(e),b=page().board,i=frontPanel(b,x,y);
 const active=findOverlay()?.x;
 if(active?.tail&&!active.locked&&active.shape!=='none'&&boardPanelTab==='objects'){
  const box=rectFor(panelIndex,b),[dx,dy]=tailXY(active);
  const tx=box.x+(active.x+dx*active.w)*box.w,ty=box.y+(active.y+dy*active.h)*box.h;
  if(Math.hypot(x-tx,y-ty)<Math.min(18*PW/cv.getBoundingClientRect().width,Math.max(9,.44*Math.hypot(dx*active.w*box.w,dy*active.h*box.h)))){
   e.stopImmediatePropagation();e.preventDefault();pushUndo();
   overlayDrag=dragStart(active,'bubbles',box,x,y,e.pointerId);
   overlayDrag.tip={dx:tx-x,dy:ty-y};cv.setPointerCapture(e.pointerId);return
  }
 }
 if(active&&!active.locked&&v2pn().parts.includes(active)&&boardPanelTab==='objects'&&i===panelIndex){
  const box=rectFor(panelIndex,b),cx=box.x+active.x*box.w,cy=box.y+active.y*box.h;
  const angle=-active.rotation*Math.PI/180,c=Math.cos(angle),sn=Math.sin(angle);
  const u=Math.abs((x-cx)*c-(y-cy)*sn),v=Math.abs((x-cx)*sn+(y-cy)*c);
  const half=.152*Math.min(box.w,box.h)*active.scale,hit=Math.min(.6*half,17*PW/cv.getBoundingClientRect().width);
  if(Math.max(Math.abs(u-half),Math.abs(v-half))<=hit){
   e.stopImmediatePropagation();e.preventDefault();pushUndo();
   overlayDrag=dragStart(active,'parts',box,x,y,e.pointerId);
   overlayDrag.resize={cx,cy,start:Math.hypot(u,v)};cv.setPointerCapture(e.pointerId);return
  }
 }
 if(active?.overflow){const box=rectFor(panelIndex,b);if(Math.abs((x-box.x)/box.w-active.x)<active.w/2&&Math.abs((y-box.y)/box.h-active.y)<active.h/2)i=panelIndex}
 if(i<0)return;const pn=b.panels[i].v2,r=rectFor(i,b);if(!pn)return;let ox=(x-r.x)/r.w,oy=(y-r.y)/r.h;let found=[...pn.bubbles,...pn.parts,...pn.effects].reverse().find(o=>o.id===selectedOverlay&&Math.abs(o.x-ox)<(o.w?o.w*.5:.08)&&Math.abs(o.y-oy)<(o.h?o.h*.5:.10));if(!found||selectedOverlay!==found.id)return;e.stopImmediatePropagation();e.preventDefault();panelIndex=i;if(found.locked)return;pushUndo();overlayDrag=dragStart(found,pn.parts.includes(found)?'parts':pn.effects.includes(found)?'effects':'bubbles',r,x,y,e.pointerId);cv.setPointerCapture(e.pointerId)},true);
cv.addEventListener('pointermove',e=>{if(!overlayDrag||e.pointerId!==overlayDrag.pointer)return;e.stopImmediatePropagation();let[x,y]=point(e),d=overlayDrag;
 if(d.tip){
  const {r,item:o,tip}=d;
  o.tx=clamp(((x+tip.dx-r.x)/r.w-o.x)/o.w,-100,100);
  o.ty=clamp(((y+tip.dy-r.y)/r.h-o.y)/o.h,-100,100)
 }else if(d.resize){
  const {cx,cy,start}=d.resize;
  d.item.scale=clamp(d.start.scale*Math.hypot(x-cx,y-cy)/start,Math.min(.1,d.start.scale),Math.max(3,d.start.scale))
 }else dragAcross(d,x,y);drawPaper(cv,true)},true);
for(const type of ['pointerup','pointercancel'])cv.addEventListener(type,e=>{if(!overlayDrag||overlayDrag.pointer!==e.pointerId)return;e.stopImmediatePropagation();if(type==='pointercancel')cancelTransfer(overlayDrag);else if(overlayDrag.resize)stepPart('scale',overlayDrag.item,overlayDrag.start.scale);
 else if(overlayDrag.key==='bubbles'){
  const {item:o,start:t,tip}=overlayDrag;
  if(tip&&Math.hypot(...tailXY(o).map((v,i)=>v-tailXY(t)[i]))>.005)stepPart('tip',o,t,'bubbles');
  else if(!tip&&Math.hypot(o.x-t.x,o.y-t.y)>.002)stepPart('move',o,t,'bubbles')
 }
 overlayDrag=null;done()},true)}
function makeBubble(text,speaker,shape='round'){return{id:id(),text,speaker,shape,voice:'normal',x:.65,y:.24,w:.36,h:.28,size:16,vertical:true,flip:false,tail:shape==='round'}}
function makePart(kind,characterId){return{id:id(),kind,characterId,x:.5,y:.5,scale:.8,rotation:0,flip:false}}
function templateName(pg=page()){return '# '+pg.title+'\n場所・時間：\n\n'+groupedPanels(pg).map((pn,i)=>'## '+(pn.scene===undefined?'所属なし':'コマ '+(i+1))+'\n状況：'+(pn.scene||'')+'\n表情・しぐさ・目線：\n'+(pn.bubble?'セリフ：'+pn.bubble+'\n':'')+(pn.v2?.bubbles||[]).map(b=>'セリフ（'+(project().characters.find(c=>c.id===b.speaker)?.name||'ナレーション')+'）「'+b.text+'」').join('\n')+'\n小道具・音・演出：'+(pn.v2?.effects||[]).map(o=>o.text).join('、')).join('\n\n')}
const cameraOptions={'':'指定なし',high:'俯瞰',low:'あおり',dutch:'斜め視点',side:'横から',back:'背後から','over-shoulder':'肩越し'};
function figureNote(f){
 const name=k=>project().characters.find(x=>x.id===k)?.name||'未設定';
 return [name(f.characterId)+(f.v2?.heads?'のミニキャラ（'+f.v2.heads+'頭身）':''),figureCut(f)&&'表示範囲：'+(figureRanges[f.v2.framing]||'部分'),f.v2?.outfit&&'服装：'+f.v2.outfit,f.v2?.lookAt&&'視線：'+(f.v2.lookAt==='reader'?'読者':name(f.v2.lookAt))].filter(Boolean).join('／')
}
function supplement(pg=page()){const p=project();return '# 画像ネーム補助資料\n\nキャラクターID\n'+p.characters.map((c,i)=>String.fromCharCode(65+i%26)+' '+c.name+'：'+(c.v2.fields['維持する特徴']?.value||c.appearance)).join('\n')+'\n\n'+groupedPanels(pg).map((pn,i)=>(pn.scene===undefined?'所属なし':'コマ '+(i+1))+'\nテキストネーム：'+(pn.scene||'')+'\n背景：'+backdrops[pn.v2?.backdrop||'auto']+'／'+(pn.v2?.border===0?'枠なし':'枠あり')+'\n人物：'+pn.figures.map(figureNote).join('、')+'\nカメラ：'+(cameraOptions[pn.v2?.camera]||'指定なし')+'\n擬音：'+(pn.v2?.effects||[]).map(x=>x.text+'（'+(effectStyles[x.style]||'太字')+'）').join('、')+'\n吹き出し：'+(pn.v2?.bubbles||[]).map(b=>(p.characters.find(c=>c.id===b.speaker)?.name||'語り')+'／'+(SHAPES[b.shape]||'楕円')+'／'+(voiceOptions[b.voice]||'通常')+(b.offscreen?'・画面外':'')+(b.overflow?'・枠外可':'')+'／位置 '+Math.round(b.x*100)+','+Math.round(b.y*100)+'／'+b.text).join('\n')+'\nパーツ：'+(pn.v2?.parts||[]).map(x=>x.kind+'／'+(p.characters.find(c=>c.id===x.characterId)?.name||'汎用人物')+(x.flip?'・左右反転':'')+'／位置 '+Math.round(x.x*100)+','+Math.round(x.y*100)).join('、')).join('\n\n')}
async function makeArtZip(){const old=boardMode;boardMode='normal';const canvas=document.createElement('canvas');canvas.width=PW;canvas.height=PH;drawPaper(canvas,false);const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));boardMode=old;if(!blob){toast('画像書き出しに失敗しました');return}const files={'画像ネーム.png':new Uint8Array(await blob.arrayBuffer()),'テキストネーム.md':templateName(),'補助情報.md':supplement(),'作画指示.md':buildPrompt()+'\n\n'+supplement(),'ページデータ.json':JSON.stringify({format:'ichigoro-board-page',page:page()})};for(const c of project().characters){for(const [i,img]of c.refs.entries()){const raw=img.split(',')[1];if(raw)files['参照_'+fileName(c.name)+'_'+(i+1)+'.'+imageExt(img)]=Uint8Array.from(atob(raw),x=>x.charCodeAt(0))}}download(fileName(project().name)+'_'+fileName(page().title)+'_作画資料.zip',zipStore(files),'application/zip');toast('作画資料ZIPを保存しました')}
function polygonTools(pn){
 const n=pn.corners?.length||4;
 return '<label class="field">頂点・辺（始点から順）<select id="vertexIndex">'+Array.from({length:n},(_,i)=>'<option value="'+i+'">頂点 '+(i+1)+' → '+((i+1)%n+1)+'</option>').join('')+'</select></label><div class="actions">'+vb('辺の中央に頂点を追加','insertPoint',pn.locked||n>=64?'disabled':'')+vb('始点を削除','removePoint',pn.locked||n<=3?'disabled':'')+'</div>'
}
async function boardAction(e){const a=e.dataset.v2,kind=e.dataset.kind,k=e.dataset.xid,pg=page(),b=pg.board,pn=v2pn(),v=pg.v2,found=findOverlay();
if(found?.x.locked&&['toggleOutside','toggleOverflow','toggleVertical','toggleTail','flipOverlay','deleteOverlay'].includes(a))return false;
if(['splitHorizontal','splitVertical','deletePanel','mergePanel'].includes(a)&&pn.locked){toast('先にコマの固定を解除してください');return false}
switch(a){
case'rehearse':{
 if(introAction()!==kind||!rehearsalSteps.some(([key])=>key===kind))return false;
 if(kind==='choose'&&document.querySelector('[data-rehearse]:not(:checked)')){toast('お手本の画像をすべて選んでください');return false}
 introAdvance(kind);return false
}
case'introBack':{
 const l=project().v2.lesson;if(l?.course!=='intro'||!l.step)return false;
 l.step--;introFocus();break}
case'introNext':introAdvance('next');introFocus();break;
case'startIntro':case'startPanels':case'startPages':case'startCommon':case'startFigures':case'startBubbles':case'startParts':{
 if(state.projects.length>=100){toast('作品数が上限に達しました');return false}
 const course=Object.keys(courses).find(k=>courses[k][1]===a);const z=makeProject('練習・'+courses[course][0]+' '+(state.projects.filter(p=>p.v2.lesson).length+1));
 z.characters=[makeChar('ミナ'),makeChar('蓮','',colors[2])];z.chapters[0].pages[0].board=makeBoard('single');
 if(course==='intro'){
  const result=await dialog('入門 1 / 5　作品をつくる','<p>4コマを2段に変え、人物とセリフを入れて、作画用の資料を作ります。練習用の作品は端末に残ります。</p><label class="field">作品名<input maxlength="140" name="introTitle" placeholder="例　雨あがり"></label><button type="button" id="introExample">お手本を入れる</button>',d=>{
    const input=d.querySelector('[name=introTitle]');X('introExample').onclick=()=>{input.value='雨あがり';input.focus()}
  });
  if(!result)return false;
  z.name='練習・'+(result.introTitle.trim()||'雨あがり');
  const b=z.chapters[0].pages[0].board;b.paper=paperSpec({aspectId:'9:16'});applyComposition(b,6,false)
 }
 if(course==='pages')z.chapters[0].pages[0].board.paper=paperSpec({aspectId:'manuscript'});
 if(course==='common'){
  const board=z.chapters[0].pages[0].board=makeBoard('two');
  board.panels[0].figures=z.characters.map((c,i)=>({...makeFigure(c.id,c.color),x:i?.55:.45,y:.57,scale:1}));
  const pn2=board.panels[1];pn2.v2=extraPanel(pn2);pn2.v2.bubbles.push({...makeBubble('こんにちは',''),x:.57,y:.4})
 }
 if(course==='bubbles')z.chapters[0].pages[0].board.panels[0].figures=z.characters.map((c,i)=>({...makeFigure(c.id,c.color),x:i?.75:.25,y:.67,scale:.64}));
 z.v2=extraProject(z);z.v2.lesson={course,step:0,target:'',paused:false,skips:0,origin:project().v2.lesson?.origin||project().id};
 state.projects.push(z);openPractice(z);return false
}
case'resumeParts':{const z=state.projects.find(p=>p.id===k&&p.v2.lesson);if(z)openPractice(z);return false}
case'skipPartTask':stepPart('skip');return false;
case'pauseParts':if(project().v2.lesson)project().v2.lesson.paused=true;break;
case'leaveParts':{const l=project().v2.lesson;if(!l)return false;l.paused=true;
 const z=state.projects.find(p=>p.id===l.origin);if(z)openPractice(z);else{location.hash='home';save()}return false}
case'linkPanels':linkPanels=!linkPanels;render();return false;
case'bleedSide':{
 if(pn.locked||!Object.hasOwn(sides,kind))return false;
 pushUndo();pn.bleed=pn.bleed.includes(kind)?pn.bleed.filter(k=>k!==kind):[...pn.bleed,kind];if(pn.bleed.includes(kind))panelStep('bleed');break}
case'panelLayer':return movePanelLayer(b,panelIndex,kind);
case'insertPoint':case'removePoint':{
 if(pn.locked)return false;
 const q=clone(pn.corners||[[0,0],[1,0],[1,1],[0,1]]),i=Number(X('vertexIndex')?.value);
 if(!q[i])return false;
 if(a==='removePoint')q.splice(i,1);
 else q.splice(i+1,0,q[i].map((v,k)=>(v+q[(i+1)%q.length][k])/2));
 if(!validPolygon(q)){toast('辺が交差するか、面積が小さすぎます');return false}
 pushUndo();pn.corners=q;break}
case'resetQuad':if(pn.locked)return false;pushUndo();pn.corners=null;break;
case'fitFigure':case'figureRange':{
 const f=figure();if(!f||f.v2.locked)return false;
 pushUndo();
 if(kind==='bust')stepPart('bust',f,null,'figures');if(a==='fitFigure'){fitFigure(f,rectFor(panelIndex),kind);if(kind==='face'&&panelIndex===0)introAdvance('face')}
 else{
  f.v2.crop=kind==='custom'?(figureCut(f)||{top:null,bottom:null}):null;
  f.v2.framing=kind
 }
 break}
case'setHeads':{
 const f=figure(),n=Number(kind);
 if(!f||f.v2.locked||![0,2,3].includes(n)||n===f.v2.heads)return false;
 pushUndo();changeHeads(f,n,rectFor(panelIndex));break}
case'setOwner':{
 const type=e.dataset.target,x=type==='figure'?figure():found?.x;
 if(!x||!['figure','overlay'].includes(type))return false;
 const choice=document.querySelector('[data-owner="'+type+'"]').value;
 const owner=choice===''||choice==='none'?choice:b.panels[Number(choice)]?.v2.frameKey;
 if(owner===undefined)return false;
 const v=x.v2||x;if((v.owner||'')===owner)return false;
 pushUndo();v.owner=owner;break}
case'objectLayer':return moveObjectLayer(b,e.dataset.target==='figure'?figure():found?.x,kind);
case'lockFigure':{
 const f=figure();if(!f)return false;
 pushUndo();f.v2.locked=!f.v2.locked;break}
case'lockOverlay':if(!found)return false;pushUndo();found.x.locked=!found.x.locked;break;
case'lockPanel':pushUndo();pn.locked=!pn.locked;break;
case'overflowPanel':pushUndo();pn.overflow=!pn.overflow;break;
case'borderPanel':pushUndo();pn.border=pn.border?0:3;break;
case'boardTool':boardPanelTab=kind;render();return false;
case'reviewMode':boardMode=kind;render();return false;
case'addBubble':{const sample=introAction()==='line2'&&panelIndex===1;const r=await dialog('吹き出しを配置',(sample?'<button type="button" id="introLine">お手本を入れる</button>':'')+'<label class="field">文字（後で入力できます）<textarea name="text"></textarea></label><label class="field">話者<select name="speaker"><option value="">語り</option>'+charOptions('')+'</select></label><label class="field">形<select name="shape">'+Object.entries(SHAPES).map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'</select></label>',d=>{if(sample)X('introLine').onclick=()=>{d.querySelector('[name=text]').value='雨、やんだよ！'}});if(!r)return false;pushUndo();const x=makeBubble(r.text,r.speaker,r.shape);pn.bubbles.push(x);selectedOverlay=x.id;if(panelIndex===1&&x.text.trim())introAdvance('line2');stepPart('place',x,null,'bubbles');break}
case'addPart':{const r=await dialog('パーツを配置','<label class="field">パーツ<select name="kind">'+PARTS.map(t=>'<option>'+esc(t)+'</option>').join('')+'</select></label><label class="field">対象人物<select name="characterId">'+charOptions('',true)+'</select></label>');if(!r)return false;pushUndo();const x=makePart(r.kind,r.characterId);pn.parts.push(x);selectedOverlay=x.id;stepPart('place',x);break}
case'addEffect':{const r=await ask('描き文字を追加','擬音・効果音','ドン');if(!r)return false;pushUndo();const x={id:id(),text:r,x:.45,y:.4,size:34,rotation:0,vertical:false};pn.effects.push(x);selectedOverlay=x.id;break}
case'selectOverlay':selectedOverlay=k;render();return false;
case'toggleOutside':case'toggleOverflow':{if(found?.kind!=='bubble')return false;pushUndo();const key=a==='toggleOutside'?'offscreen':'overflow';found.x[key]=!found.x[key];break}
case'toggleVertical':case'toggleTail':case'flipOverlay':if(!found)return false;pushUndo();const prop=a==='toggleVertical'?'vertical':a==='toggleTail'?'tail':'flip';if(found.kind==='bubble'&&prop==='flip')found.x.tx=-tailXY(found.x)[0];found.x[prop]=!found.x[prop];if(prop==='flip')stepPart('flip',found.x,null,found.kind==='part'?'parts':'bubbles');break;
case'duplicateOverlay':if(!found)return false;pushUndo();let z=clone(found.x);z.id=id();z.locked=false;z.x=clamp(z.x+.08,.02,.98);found.ar.push(z);selectedOverlay=z.id;break;
case'deleteOverlay':if(!found)return false;pushUndo();found.ar.splice(found.ar.indexOf(found.x),1);if(found.kind==='bubble')commonStep('delete',found.x);selectedOverlay='';break;
case'splitHorizontal':case'splitVertical':{let rs=boardRects(),r=rs[panelIndex];if(rs.length>=40)return false;const horizontal=a==='splitHorizontal';if((horizontal?r[2]:r[3])<.13){toast('分割にはコマが小さすぎます');return false}pushUndo();let a1=r.slice(),b1=r.slice();if(horizontal){a1[2]=(r[2]-.012)/2;b1[0]=r[0]+a1[2]+.012;b1[2]=a1[2]}else{a1[3]=(r[3]-.012)/2;b1[1]=r[1]+a1[3]+.012;b1[3]=a1[3]}rs.splice(panelIndex,1,...(horizontal?[b1,a1]:[a1,b1]));const next=makePanel();splitContent(b.panels[panelIndex],next,horizontal?'x':'y',r,rs.slice(panelIndex,panelIndex+2));b.panels.splice(panelIndex+1,0,next);setRects(rs);selectedOverlay='';break}
case'addFreePanel':{let rs=boardRects();if(rs.length>=40)return false;pushUndo();rs.push([.10,.10,.36,.30]);const added=makePanel();added.v2=extraPanel(added);added.v2.depth=1+Math.max(...b.panels.map(x=>x.v2.depth));b.panels.push(added);setRects(rs);panelIndex=rs.length-1;selectedOverlay='';panelStep('add');break}
case'deletePanel':{if(b.panels.length<2)return false;if(!await confirmDelete('コマを削除しますか？'))return false;pushUndo();let rs=boardRects();rs.splice(panelIndex,1);b.panels.splice(panelIndex,1);setRects(rs);panelIndex=clamp(panelIndex,0,rs.length-1);panelStep('delete');break}
case'mergePanel':{if(b.panels.length<2)return false;let rs=boardRects(),i=panelIndex,j=i+1<rs.length?i+1:i-1;if(b.panels[j].v2.locked){toast('隣のコマが固定されています');return false}if(!await confirmDelete('隣のコマと統合しますか？ 取り消しできます。'))return false;pushUndo();const aa=rs[i],bb=rs[j],x=Math.min(aa[0],bb[0]),y=Math.min(aa[1],bb[1]),rr=Math.max(aa[0]+aa[2],bb[0]+bb[2]),bot=Math.max(aa[1]+aa[3],bb[1]+bb[3]);const pa=b.panels[i],pb=b.panels[j];pa.figures.push(...pb.figures);pa.scene=[pa.scene,pb.scene].filter(Boolean).join(' / ');for(const key of ['bubbles','parts','effects'])pa.v2[key].push(...pb.v2[key]);rs[i]=[x,y,rr-x,bot-y];rs.splice(j,1);b.panels.splice(j,1);setRects(rs);panelIndex=i>j?i-1:i;break}
case'replacePanel':{const [f]=await filePick('image/jpeg,image/png,image/webp');if(!f)return false;pushUndo();pn.replacement=await resizeImage(f);break}
case'clearPanel':pushUndo();pn.replacement='';break;
case'redoBoard':if(!redoStack.length)return false;undoBoard.push(clone(b));pg.board=redoStack.pop();restoreDragSelection(pg.board);figureId=figure()?.id||'';if(!findOverlay())selectedOverlay='';break;
case'dropBoardPage':{
 const ch=chapter(),i=ch.pages.indexOf(pg);
 if(i<0||ch.pages.length<2||!await confirmDelete(pg.title+' をごみ箱へ移しますか？'))return false;
 archive('page',pg.title,pg,project().id,ch.id);
 lastRemovedPage={chapter:ch.id,index:i,id:state.v2.trash[0].id};
 ch.pages.splice(i,1);switchBoardPage(ch.pages[Math.min(i,ch.pages.length-1)].id);pageStep('delete');break}
case'undoDropPage':{
 const ch=chapter(),last=lastRemovedPage,t=state.v2.trash.find(x=>x.id===last?.id&&x.chapterId===ch.id&&x.projectId===project().id&&x.kind==='page');
 if(!t||ch.pages.some(x=>x.id===t.payload.id))return false;
 ch.pages.splice(last.index,0,t.payload);switchBoardPage(t.payload.id);state.v2.trash.splice(state.v2.trash.indexOf(t),1);lastRemovedPage=null;break}
case'prevPage':case'nextPage':{const all=project().chapters.flatMap(ch=>ch.pages.map(pg=>[ch.id,pg.id])),i=all.findIndex(x=>x[1]===pageId),t=all[i+(a==='prevPage'?-1:1)];if(!t){toast('これ以上ページがありません');return false}chapterId=t[0];switchBoardPage(t[1]);pageStep('move');break}
case'setPaper':{
 const aspectId=X('paperChoice')?.value;if(!Object.hasOwn(paperTypes,aspectId))return false;
 pushUndo();const prevRatio=paperSpec(b.paper).aspectId;b.paper=paperSpec({aspectId});if(prevRatio!==aspectId)pageStep('ratio');save();render();await flush();return false}
case'chooseComposition':{
 if(b.panels.some(p=>p.v2.locked)){toast('固定されたコマがあります');return false}
 const res=await dialog('コマ割りを変更',gallery36()+'<p class="muted">人物・吹き出しは原稿上の位置を保ち、新しいコマに割り当てます。背景・枠線・重なり順は選んだ構図に合わせます。</p>',galleryEvents);
 if(!res)return false;
 const index=+res.composition;
 if(frameMetrics[index].length<b.panels.length&&!await confirmDelete('後ろのコマのメモと差し替え画像が外れます。配置した人物や吹き出しは残ります。変更しますか？'))return false;
 const next=reframePage(pg,index);
 if(!next){toast('1コマの配置上限を超えるため変更できません');return false}
 pushUndo();pg.board=next;panelIndex=0;selectedOverlay=figureId='';panelStep('template');if(index===1)introAdvance('two');break}
case'addBoardPage':{
 const result=await dialog('ページ追加','<label class="field">タイトル<input name="title" required maxlength="150" value="ページ '+(chapter().pages.length+1)+'"></label><label class="field">用紙<select name="ratio">'+paperOptions(paperSpec(b.paper).aspectId)+'</select></label>'+gallery36(),galleryEvents);
 if(!result?.title.trim())return false;
 const t=makePage(result.title.trim());t.board.paper=paperSpec({aspectId:result.ratio});applyComposition(t.board,+result.composition,false);chapter().pages.push(t);switchBoardPage(t.id);pageStep('add');break}
case'duplicateBoardPage':{const t=clone(pg);t.id=id();t.title+='（複製）';chapter().pages.splice(chapter().pages.findIndex(x=>x.id===pageId)+1,0,t);switchBoardPage(t.id);pageStep('duplicate');break}
case'movePageUp':case'movePageDown':{const pages=chapter().pages,i=pages.findIndex(x=>x.id===pageId),j=i+(a==='movePageUp'?-1:1);if(j<0||j>=pages.length)return false;[pages[i],pages[j]]=[pages[j],pages[i]];pageStep('order');break}
case'pageBoardExport':download(fileName(pg.title)+'_ネーム.json',JSON.stringify({format:'ichigoro-board-page',page:pg}),'application/json');return false;
case'pageBoardImport':{let [f]=await filePick('.json');if(!f)return false;try{const z=JSON.parse(await f.text());if(z.format!=='ichigoro-board-page')throw Error();const temp=normalize({projects:[{...project(),chapters:[{...chapter(),pages:[z.page]}]}],active:project().id}).projects[0].chapters[0].pages[0];if(!await confirmDelete('現在のページのネームを置き換えますか？'))return false;pushUndo();pg.board=temp.board;panelIndex=0}catch{toast('当工房のネームJSONを選択してください');return false}break}
case'thumbnailReview':{const previous=[chapterId,pageId,panelIndex,boardMode];let html='<div class="asset-grid">';boardMode='normal';for(const ch of project().chapters)for(const p of ch.pages.slice(0,100)){chapterId=ch.id;pageId=p.id;panelIndex=0;let cv=document.createElement('canvas');cv.width=PW;cv.height=PH;drawPaper(cv,false);html+='<div><img class="asset-preview" src="'+cv.toDataURL('image/jpeg',.5)+'" alt="'+esc(p.title)+'"><p>'+esc(p.title)+'</p></div>'}html+='</div>';[chapterId,pageId,panelIndex,boardMode]=previous;await dialog('縮小ページ一覧',html);return false}
case'reviewChecks':{let checks=[];for(const [i,pn]of b.panels.entries()){if(!pn.scene&&!pn.figures.length&&!pn.v2.parts.length&&!pn.v2.bubbles.length&&!pn.bubble)checks.push('コマ '+(i+1)+' が空');for(const x of pn.v2.bubbles)if(x.text.length>80)checks.push('コマ '+(i+1)+'：長いセリフ');for(const x of pn.figures)if(!x.characterId)checks.push('コマ '+(i+1)+'：人物ID未指定')}await dialog('ネーム検品','<p>'+checks.length+'件の確認候補</p><textarea readonly rows="8">'+esc(checks.join('\n')||'構造上の警告はありません')+'</textarea>');return false}
case'copyNameTemplate':await copy(templateName());return false;
case'chapterGuide':await guideExport(true);return false;
case'guideExport':await guideExport();return false;
case'artZip':await makeArtZip();return false;
case'sendBoardVersion':{const old=boardMode;boardMode='normal';let cv=document.createElement('canvas');cv.width=PW;cv.height=PH;drawPaper(cv,false);boardMode=old;v.versions.unshift(createRecord(pg.title+' 画像ネーム',templateName()+'\n\n'+supplement(),{type:'image',source:'ネーム工房',image:cv.toDataURL('image/jpeg',.8)}));verType='image';toast('正式版管理の候補に登録しました');break}
default:return false
}return true}
let boardInputUndo=null;
$('#app').addEventListener('pointerdown',e=>{if(e.target.matches('input[type=range][data-boardfield]')){pushUndo();boardInputUndo=e.target}});
$('#app').addEventListener('input',e=>{let el=e.target,key=el.dataset.boardfield;if(!key||el.disabled)return;let[scope,k]=key.split('.'),value=el.type==='range'?+el.value:el.value;if(el.type==='range'&&boardInputUndo!==el){pushUndo();boardInputUndo=el}if(scope==='object'){let f=findOverlay();if(f&&!f.x.locked){if(el.tagName==='SELECT'&&f.x[k]!==value)pushUndo();const old=f.x[k];f.x[k]=value;if(f.kind==='bubble'&&k==='text'&&value.trim()&&panelIndex===1)introAdvance('line2');if(f.kind==='part')stepPart(k,f.x,old);else if(f.kind==='bubble'&&old!==value)stepPart(k,f.x,old,'bubbles')}}else if(scope==='figure'&&figure()){const v=figure().v2;
 if(k==='cropTop'||k==='cropBottom'){
  const c=v.crop||{top:null,bottom:null};
  if(k==='cropTop')c.top=value===2?null:Math.max(value,(c.bottom??-2)+.01);
  else c.bottom=value===-2?null:Math.min(value,(c.top??2)-.01);
  v.crop=c;value=k==='cropTop'?c.top??2:c.bottom??-2;el.value=value
 }else v[k]=value}else if(scope==='panel'){
 if(k==='camera'&&v2pn()[k]!==value){pushUndo();if(value)panelStep('camera')}
 v2pn()[k]=value
 }else if(scope==='rect'){let rs=boardRects();rs[panelIndex][Number(k)]=value;rs[panelIndex]=safeRect(rs[panelIndex]);setRects(rs)}if(el.nextElementSibling?.tagName==='OUTPUT')el.nextElementSibling.textContent=Number(value).toFixed(el.step==='1'?0:2);drawPaper(X('paper'),boardMode==='normal');save()});
$('#app').addEventListener('change',e=>{if(e.target.dataset.boardfield){boardInputUndo=null;save();if(e.target.dataset.boardfield==='object.kind')render()}});

async function renderGuide(index=-1,aspect,pg=page()){
 const b=pg.board;aspect=aspect||paperSpec(b.paper).aspectId;
 const indices=index===-1?stackIndices(b):[index];
 for(const i of indices){
  const src=b.panels[i].v2.replacement;
  if(src){replacementImage(src,{},false);await imgCache.get(src).decode()}
 }
 if(!chapter().pages.includes(pg))throw Error('ページが切り替わりました');
 const full=pg.v2.nativeCanvas||pg.board.templateCanvas?{x:M,y:M,w:PW-2*M,h:PH-2*M}:{x:0,y:0,w:PW,h:PH};
 const rect=index===-1?full:rectFor(index,b);
 const ratio=aspect==='9:16'?9/16:aspect==='manuscript'?1/Math.SQRT2:aspect==='1:1'?1:aspect==='2:3'?2/3:PW/PH;
 const spec=paperSpec(b.paper);
 const k=(index>=0&&aspect===spec.aspectId?spec.width/spec.height:ratio)*full.h/full.w;
 const pad=index<0?0:.03*Math.max(rect.w*k,rect.h);
 const area={x:rect.x-pad/k,y:rect.y-pad,w:rect.w+2*pad/k,h:rect.h+2*pad};
 const base=Math.max(area.w*k,area.h);
 const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(2048*area.w*k/base));cv.height=Math.max(1,Math.round(2048*area.h/base));
 const ctx=cv.getContext('2d',{willReadFrequently:true});
 ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
 ctx.scale(cv.width/area.w,cv.height/area.h);ctx.translate(-area.x,-area.y);
 const mode=boardMode;
 try{boardMode='guide';basePaper(cv,false,indices,b)}finally{boardMode=mode}
 const pixels=ctx.getImageData(0,0,cv.width,cv.height),a=pixels.data;
 for(let i=0;i<a.length;i+=4)a[i]=a[i+1]=a[i+2]=(54*a[i]+183*a[i+1]+19*a[i+2]+128)>>8;
 ctx.putImageData(pixels,0,0);
 const out=await new Promise(resolve=>cv.toBlob(resolve,'image/png'));cv.width=cv.height=1;
 if(!out)throw Error('画像を作成できませんでした');return out
}
function guideList(pg=page()){
 const ch=chapter(),n=String(ch.pages.indexOf(pg)+1).padStart(3,'0');
 const prefix='page-'+n+'-',list=[{label:'ページ全体',index:-1,name:prefix+'full.png'}],ids=new Set();
 pg.board.panels.forEach((pn,i)=>{
  for(const x of [...pn.figures,...pn.v2.parts,...pn.v2.bubbles])if(!x.offscreen)ids.add(x.characterId||x.speaker);
  const r=rectFor(i,pg.board);list.push({index:i,area:r.w*r.h,label:'コマ '+(i+1)+'　'+pn.scene.slice(0,28),name:prefix+'panel-'+String(i+1).padStart(2,'0')+'.png'})
 });
 for(const [i,c] of project().characters.entries()){
  for(const [j,img] of c.refs.entries())list.push({label:c.name+'　参照 '+(j+1),ref:img,priority:ids.has(c.id)&&j===0,name:'ref-'+(i+1)+'-'+(j+1)+'.'+imageExt(img)})
 }
 return list
}
function chapterGuides(pages){
 const list=[],refs=new Map();
 for(const pg of pages){
  const num=chapter().pages.indexOf(pg)+1;
  for(const item of guideList(pg)){
   if(item.ref){
    if(!refs.has(item.name)||item.priority)refs.set(item.name,item)
   }else list.push({...item,pg,label:(pages.length>1?'P'+num+'　':'')+item.label})
  }
 }
 return list.concat([...refs.values()])
}
function guideText(items,fn){
 return items.filter(x=>x.index===-1).map(item=>item.name+'\n'+fn(item.pg)).join('\n\n')
}
function guideChoice(items,limit){
 const picks=items.flatMap((x,i)=>x.index===-1?[i]:[]);
 for(const match of [x=>x.priority,x=>x.index>=0]){
  const indices=items.map((_,i)=>i).filter(i=>match(items[i])).sort((a,b)=>items[a].area-items[b].area);
  for(const i of indices)if(picks.length<limit)picks.push(i)
 }
 return picks
}
async function guideBlob(item,aspect){
 if(item.ref)return new Blob([Uint8Array.from(atob(item.ref.split(',')[1]),x=>x.charCodeAt(0))],{type:item.ref.slice(5,item.ref.indexOf(';'))});
 return renderGuide(item.index,aspect,item.pg)
}
function guideInstructions(items){
 return ['添付ファイル',...items.map(x=>x.name+'　'+x.label),'ページ全体のコマ順と位置を基準にしてください。個別のコマ画像は詳細を確認するためのものです。空の吹き出しと点線の擬音枠には補助資料の文言を使用してください。',guideText(items,buildPrompt),guideText(items,supplement),guideText(items,templateName)].join('\n\n')
}
function guideHandoff(d,items,boxes){
 const button=X('saveGuides'),note=X('handoffNote'),ok=d.querySelector('[value=ok]');
 const update=()=>note.textContent=introAction()==='copy'?'次に「文章をコピー」を押します。':introAction()==='export'?'まず画像を保存します。複数ファイルが許可されていない場合は各行の「保存」を使えます。':'画像を添付し、コピーした文章を作画アプリに貼り付けてください。';
 update();
 const saved=new Set();
 function mark(indices){
  for(const i of indices)saved.add(i);
  if(boxes.every((b,i)=>!b.checked||saved.has(i))){introAdvance('export');update()}
 }
 button.onclick=async()=>{
  if(ok.disabled||button.disabled)return;
  const selected=items.flatMap((item,i)=>boxes[i].checked?[i]:[]);
  const controls=[...d.querySelectorAll('button,input,select')],prev=controls.map(e=>e.disabled);
  controls.forEach(e=>e.disabled=true);
  try{
   for(const [n,i] of selected.entries()){
    note.textContent=(n+1)+' / '+selected.length+' 枚を準備中';
    const blob=await guideBlob(items[i],X('guideRatio').value);
    if(!d.open||!note.isConnected)return;
    download(items[i].name,blob);await new Promise(r=>setTimeout(r,230))
   }
   mark(selected);note.textContent=selected.length+' 枚の保存を開始しました。ダウンロード一覧で枚数を確認してください。'+(introAction()==='copy'?' 次に「文章をコピー」を押します。':'')
  }catch(e){note.textContent=e.message}
  finally{controls.forEach((e,i)=>e.disabled=prev[i])}
 };
 X('copyGuide').onclick=async()=>{
  const area=X('guideText');
  let copied=false;
  try{await navigator.clipboard.writeText(area.value);copied=true}catch{
   area.closest('details').open=true;area.focus();area.select();
   try{copied=document.execCommand('copy')}catch{}
  }
  if(!copied){note.textContent='文章を選択しました。端末のコピー操作を使ってください。';return}
  if(!note.isConnected)return;
  const finish=introAction()==='copy';introAdvance('copy');
  note.textContent='コピーしました。作画アプリで画像を添付し、文章を貼り付けてください。';
  if(finish&&d.open)d.close('copied')
 };
 return mark
}
async function guideExport(all=false){
 const pg=page(),pages=all?chapter().pages:[pg],names=fileName(all?chapter().title:pg.title);
 if(pages.length>40){toast('一括書き出しは40ページまでです。ページごとに保存してください。');return}
 const items=chapterGuides(pages);
 const rows=items.map((x,i)=>'<div class="row"><label class="row fill"><input type="checkbox" data-pick="'+i+'" '+(x.index===-1?'checked disabled':'')+'>'+esc(x.label)+'</label><button type="button" class="secondary" data-single="'+i+'">保存</button></div>').join('');
 const result=await dialog('作画用の画像を選ぶ','<div class="row"><label class="field">添付枚数の目安<select id="guideLimit"><option value="10">ChatGPT ・ 10枚</option><option value="14">Gemini ・ 14枚</option><option value="40">まとめて ・ 40枚</option></select></label><label class="field">用紙<select id="guideRatio">'+(all?'<option value="">各ページの設定</option>':'')+paperOptions(all?'':paperSpec(page().board.paper).aspectId,true)+'</select></label></div><p>ネームは長辺2048pxの白黒PNGです。人物名とセリフは作画指示文に入ります。参照画像は元の色で保存します。</p><div class="row"><button class="secondary" type="button" id="autoGuide">おまかせ選択</button><strong id="guideCount" aria-live="polite"></strong></div><div class="stack">'+rows+'</div><div class="actions"><button type="button" class="primary" id="saveGuides">選択した画像を保存</button><button type="button" id="copyGuide">文章をコピー</button></div><p role="status" id="handoffNote"></p><details><summary>作画指示文を確認</summary><textarea rows="8" id="guideText" readonly></textarea></details><p id="guideNotice" role="status">確定すると選んだ画像と作画指示文をZIPに保存します。</p>',d=>{
  pageStep('export');const boxes=[...d.querySelectorAll('[data-pick]')],ok=d.querySelector('[value=ok]'),limit=X('guideLimit'),notice=X('guideNotice');
  let active=false;
  const update=()=>{
   const chosen=items.filter((_,i)=>boxes[i].checked);
   X('guideCount').textContent=chosen.length+' / '+limit.value+' 枚';
   X('guideText').value=guideInstructions(chosen);
   ok.disabled=active||chosen.length>+limit.value;X('saveGuides').disabled=ok.disabled;
   notice.textContent=chosen.length>+limit.value?'選んだ枚数が目安を超えています。枚数を減らすか上限を変更してください。':'確定すると画像と作画指示文をZIPに保存します。'
  };
  const select=()=>{const picks=guideChoice(items,+limit.value);boxes.forEach((x,i)=>x.checked=picks.includes(i));update()};
  for(const box of boxes)box.onchange=update;
  X('autoGuide').onclick=select;limit.onchange=select;select();
  const markSaved=guideHandoff(d,items,boxes);
  for(const btn of d.querySelectorAll('[data-single]'))btn.onclick=async()=>{
   if(active)return;active=true;ok.disabled=true;
   const item=items[Number(btn.dataset.single)];
   try{const blob=await guideBlob(item,X('guideRatio').value);if(d.open&&notice.isConnected){download(item.name,blob);markSaved([+btn.dataset.single])}}
   catch(e){toast(e.message)}finally{active=false;if(notice.isConnected)update()}
  }
 });
 if(!result)return;
 const chosen=items.filter((_,i)=>document.querySelector('[data-pick="'+i+'"]').checked),aspect=X('guideRatio').value;
 const busy=X('dialog'),buttons=[...busy.querySelectorAll('button')],prevent=e=>e.preventDefault();
 busy.addEventListener('cancel',prevent);buttons.forEach(b=>b.disabled=true);busy.showModal();
 try{
  const files={'作画指示.txt':guideInstructions(chosen),'テキストネーム.md':guideText(chosen,templateName),'補助情報.md':guideText(chosen,supplement)};
  let total=0;
  for(const [i,item] of chosen.entries()){
   X('dialogContent').textContent='画像を作成中　'+(i+1)+' / '+chosen.length;
   const blob=await guideBlob(item,aspect);total+=blob.size;
   if(total>76000000)throw Error('選択した画像の合計容量を減らしてください');
   files[item.name]=new Uint8Array(await blob.arrayBuffer())
  }
  download(names+'_作画用.zip',zipStore(files),'application/zip');toast(chosen.length+' 枚と作画指示を保存しました')
 }catch(e){toast(e.message,4500)}
 finally{busy.removeEventListener('cancel',prevent);buttons.forEach(b=>b.disabled=false);busy.close('cancel')}
}
