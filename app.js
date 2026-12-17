'use strict';
const $=id=>document.getElementById(id), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]), fmt=(n,d=2)=>n==null?'—':Number(n).toLocaleString('ja-JP',{maximumFractionDigits:d}), blank=()=>({id:'',qty:''}), types=[...new Set(DATA.cables.rows.map(c=>c[1]))], pipeTypes=[...new Set(DATA.pipes.rows.map(p=>p[0]))], key='cable-conduit-v1';
let state=structuredClone(DATA.initial), storageOK=true, targetRow=0, result, pendingInstall;
try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&Array.isArray(saved.rows)&&saved.rows.length<=20&&saved.rows.every(r=>r&&typeof r==='object'))state={...state,...saved};}catch{storageOK=false;}
if(!state.rows.length)state.rows=[blank()];
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{storageOK=false;}$('storage').textContent=storageOK?'端末内に自動保存':'自動保存できません';}
function options(el,values,empty){el.innerHTML=(empty?'<option value="">'+esc(empty)+'</option>':'')+values.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('');}
function normalize(v){return String(v??'').normalize('NFKC').toLowerCase();}
function matches(c,query,type){const hay=normalize(c.slice(0,9).concat(c[13],c[27]).join(' '));return (!type||c[1]===type)&&normalize(query).trim().split(/\s+/).every(t=>hay.includes(t));}
function name(c){return [c[1],c[2],c[3]].filter(Boolean).join(' ');}
function cableBy(id){return DATA.cables.rows.find(c=>String(c[8])===String(id));}
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').hidden=true,2300);}
for(const id of ['masterType','pickType'])options($(id),types,'全種類');
options($('pipe'),pipeTypes);
options($('pipeFilter'),pipeTypes,'全管種');
for(const id of ['pipe','rate','factor','high']){$(id).value=state[id];$(id).addEventListener('input',e=>{state[id]=e.target.value;update();});}
function modeUI(){let high=state.mode==='high';document.querySelectorAll('[data-mode]').forEach(b=>{let active=b.dataset.mode===state.mode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});$('rateWrap').hidden=high;$('factorWrap').hidden=high;$('highWrap').hidden=!high;$('modeNote').textContent=high?'指定占積率・倍率1.0で比較。実配置・通線性は未確認。':'初期条件：占積率32%、標準倍率1.5倍。適用条件を確認してください。';}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{state.mode=b.dataset.mode;modeUI();update();});
function renderRows(){ $('rows').innerHTML=state.rows.map((r,i)=>{let c=cableBy(r.id);return '<div class="line" data-row="'+i+'"><div class="line-main"><div><label>種類・サイズ</label><button class="choose" data-pick="'+i+'"><strong>'+esc(c?name(c):'ケーブルを選択')+'</strong><small>'+esc(c?'ID '+c[8]+' / '+c[4]+' mm':'種類・サイズから検索')+'</small></button></div><label>本数<input type="number" inputmode="numeric" min="1" max="999" step="1" data-qty="'+i+'" value="'+esc(r.qty)+'"></label><button class="remove" data-remove="'+i+'" aria-label="'+(i+1)+'行目を削除">×</button></div><div class="line-details" id="lineInfo'+i+'"></div></div>';}).join('');
 $('rowCount').textContent=state.rows.length+' / 20 行';$('add').disabled=state.rows.length>=20;
}
$('rows').addEventListener('input',e=>{if(e.target.matches('[data-qty]')){state.rows[+e.target.dataset.qty].qty=e.target.value;update();}});
$('rows').addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.pick!=null){targetRow=+b.dataset.pick;$('pickSearch').value='';$('pickType').value='';renderPicker();$('picker').showModal();}if(b.dataset.remove!=null){state.rows.splice(+b.dataset.remove,1);if(!state.rows.length)state.rows=[blank()];renderRows();update();}if(b.dataset.detail!=null)showCable(b.dataset.detail);});
$('add').onclick=()=>{if(state.rows.length>=20)return;state.rows.push(blank());renderRows();update();$('rows').lastElementChild.querySelector('.choose').focus();};
$('reset').onclick=()=>{if(!confirm('ケーブル・空管・本数をすべて消去します。計算条件は保持します。'))return;state.rows=[blank()];renderRows();update();toast('入力をリセットしました');};
function rowButton(c){return '<button class="master-item" data-id="'+esc(c[8])+'"><span><strong>'+esc(name(c))+'</strong><small>ID '+esc(c[8])+' / '+esc(c[5])+'</small></span><span class="size">'+esc(c[4])+' mm</span></button>';}
function renderPicker(){let list=DATA.cables.rows.filter(c=>matches(c,$('pickSearch').value,$('pickType').value));$('pickCount').textContent=list.length+' 件';$('pickList').innerHTML=list.map(rowButton).join('')||'<p>該当するケーブルがありません。</p>';}
$('pickSearch').oninput=renderPicker;$('pickType').onchange=renderPicker;
$('pickList').onclick=e=>{let b=e.target.closest('[data-id]');if(!b)return;state.rows[targetRow].id=Number(b.dataset.id);if(state.rows[targetRow].qty==='')state.rows[targetRow].qty='1';$('picker').close();renderRows();update();};
document.querySelectorAll('dialog .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
function spec(headers,row){return '<dl class="specs">'+headers.map((h,i)=>{let v=row[i];if(v==null||v==='')return '';let text=esc(v);if(/^https?:\/\/[^\s]+$/.test(String(v)))text='<a target="_blank" rel="noopener noreferrer" href="'+esc(v)+'">'+esc(v)+'</a>';return '<div><dt>'+esc(h)+'</dt><dd>'+text+'</dd></div>';}).join('')+'</dl>';}
function showCable(id){let c=cableBy(id);if(!c)return;$('detailTitle').textContent=name(c);$('detailBody').innerHTML=spec(DATA.cables.headers,c);$('detail').showModal();}
function renderMaster(){let list=DATA.cables.rows.filter(c=>matches(c,$('masterSearch').value,$('masterType').value));$('masterCount').textContent=list.length+' / '+DATA.cables.rows.length+' 件';$('masterList').innerHTML=list.map(rowButton).join('')||'<p>該当するケーブルがありません。</p>';}
$('masterSearch').oninput=renderMaster;$('masterType').onchange=renderMaster;$('masterList').onclick=e=>{let b=e.target.closest('[data-id]');if(b)showCable(b.dataset.id);};
function renderPipes(){let filter=$('pipeFilter').value;$('pipeList').innerHTML=DATA.pipes.rows.map((p,i)=>!filter||p[0]===filter?'<button class="master-item" data-pipe-id="'+i+'"><span><strong>'+esc(p[1])+'</strong><small>'+esc(p[0])+'</small></span><span class="size">内径 '+fmt(p[2])+' mm</span></button>':'').join('');}
$('pipeFilter').onchange=renderPipes;$('pipeList').onclick=e=>{let b=e.target.closest('[data-pipe-id]');if(!b)return;let p=DATA.pipes.rows[+b.dataset.pipeId];$('detailTitle').textContent=p[1];$('detailBody').innerHTML=spec(DATA.pipes.headers,p);$('detail').showModal();};
$('notesList').innerHTML=DATA.notes.slice(1).map(n=>'<li>'+esc(n)+'</li>').join('');
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(t=>{t.classList.toggle('active',t===b);t.setAttribute('aria-pressed',String(t===b));$(t.dataset.tab).hidden=t!==b;});if(b.dataset.tab==='cables')renderMaster();if(b.dataset.tab==='pipes')renderPipes();window.scrollTo(0,0);});
const metric=(label,value)=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>';
function renderSection(){
 if(!$('sectionView').open||!result)return;
 const m=ConduitSection.createModel(result), canvas=$('sectionCanvas'), status=$('sectionStatus');
 const shown=m.status==='complete'||m.status==='partial';
 canvas.hidden=!m.pipeD;
 if(m.pipeD)ConduitSection.draw(canvas,m);
 else canvas.getContext('2d')?.clearRect(0,0,canvas.width,canvas.height);
 canvas.setAttribute('aria-label',m.pipeName?m.pipeName+' 参考内径 '+fmt(m.pipeD)+' mm、外形の参考配置 '+m.placed.length+' / '+m.total+' 条':'選定管なし');
 const messages={unavailable:'管が選定されていません。入力・計算条件を確認してください。',invalidDimensions:'マスタ寸法に不足または不整合があるため配置できません。',limit:'本数が'+ConduitSection.LIMIT+'条を超えるため、管内径と凡例のみ表示します。',complete:'参考配置 '+m.placed.length+' / '+m.total+' 条（通線性未確認）',partial:'参考配置 '+m.placed.length+' / '+m.total+' 条。未配置 '+(m.total-m.placed.length)+' 条。配置不可を意味するものではありません。'};
 status.textContent=messages[m.status]+(m.pipeName?' / '+m.pipeName:'');
 status.classList.toggle('section-caution',m.status!=='complete');
 const drawn=new Map();for(const p of m.placed)drawn.set(p.group.id,(drawn.get(p.group.id)||0)+1);
 $('sectionLegend').innerHTML=m.groups.map(g=>{
  const shape=g.shape==='flat'?fmt(g.width)+' × '+fmt(g.height)+' mm（外接円 φ'+fmt(g.diameter)+'）':'φ'+fmt(g.diameter)+' mm'+(g.shape==='cvt'?'（外接円相当）':g.shape==='empty-pf'?'（空管外径）':'');
  return '<div class="section-key"><span class="section-swatch" style="--swatch:'+g.color+'">'+g.index+'</span><span><strong>'+esc(g.name)+'</strong><small>'+esc(shape)+'</small></span><span class="section-count">'+(shown?(drawn.get(g.id)||0)+' / ':'')+g.qty+' 条</span></div>';
 }).join('');
}
$('sectionView').addEventListener('toggle',renderSection);
function update(){result=calculate(state,DATA);let r=result;
 r.lines.forEach((l,i)=>{let el=$('lineInfo'+i);el.parentElement.classList.toggle('invalid',!!l.invalid);if(l.empty){el.innerHTML='';return;}let c=l.cable;el.innerHTML=(l.invalid?'<strong style="color:#a34635">種類・本数を確認</strong>':('<span>1条 '+fmt(c[11])+' mm²</span><span>合計 '+fmt(l.area)+' mm²</span>'))+(c?'<span>外接円径 '+fmt(c[30])+' mm</span><button data-detail="'+esc(c[8])+'">仕様</button>':'');});
 $('outputLabel').textContent=r.high||state.pipe==='VU'?'計算上の管呼び':'推奨管呼び（参考）';
 $('pipeResult').textContent=r.pipe?r.pipe[1]:r.required!=null?'該当サイズなし':'—';$('pipeResult').classList.toggle('small',!r.pipe&&r.required!=null);
 $('status').textContent=r.status;$('status').classList.toggle('warn',r.status!=='参考条件内');
 $('bar').style.width=(r.fill==null?0:Math.min(100,r.fill*100))+'%';$('limit').style.left=(r.configOK?Math.min(99.5,r.rate*100):0)+'%';$('limit').hidden=!r.configOK;
 $('fill').textContent='選定管占積率 '+(r.fill==null?'—':fmt(r.fill*100)+'%');$('rateResult').textContent='上限 '+(r.configOK?fmt(r.rate*100)+'%':'—');
 const mm=n=>n==null?'—':fmt(n)+' mm';
 $('metrics').innerHTML=metric('総収容断面積',fmt(r.total)+' mm²')+metric('必要内径（占積率）',mm(r.areaDia))+metric(r.high?'必要内径（単条外接円）':'必要内径（最大寸法）',mm(r.dimDia))+(r.high?metric('外接円モデルの下限',mm(r.geo)):'')+metric('必要内径（採用値）',mm(r.required))+metric('選定管参考内径',mm(r.pipe?.[2]))+metric('適用占積率／倍率',r.configOK?fmt(r.rate*100)+'% ／ '+fmt(r.factor)+'倍':'設定を確認');
 $('warning').textContent=(r.high?'高充填は寸法比較のみ。外径公差、実配置・曲がり・通線性は未確認です。':state.pipe==='VU'?'VUは排水・通気用製品の参考内径。電線管用途への適合判定ではありません。':'概略選定用です。採用品の最小内径、施工条件、束の外接径、曲げ・延長・通線性を別途確認してください。')+(state.pipe==='VU'&&r.high?' VUの電線管用途適合も未確認です。':'');
 $('formula').innerHTML='<p>必要内径（占積率）＝ √(4 × 総収容面積 ÷ (π × 占積率))</p><p>標準：最大寸法 × 標準倍率と占積率から求めた径の大きい方。</p><p>高充填：面積径・単条外接円径・最大2径の和・3番目の径×(1＋2/√3) の最大値。数量を考慮します。</p><p>元Excelのマスタ順で、必要内径以上の最初の管を採用。</p>';
 $('pipeDetail').innerHTML=r.pipe?spec(DATA.pipes.headers,r.pipe):'<p>選定後に表示します。</p>';
 $('copy').disabled=r.required==null;save();renderSection();
}
$('copy').onclick=async()=>{let lines=['ケーブル配管サイズ算出（概略）','計算モード：'+(result.high?'高充填（検討用）':'標準'),'管種：'+state.pipe,...result.lines.filter(l=>l.cable&&!l.invalid).map(l=>name(l.cable)+' × '+l.qty),'管呼び：'+(result.pipe?.[1]||'該当サイズなし'),'必要内径：'+fmt(result.required)+' mm','選定管占積率：'+(result.fill==null?'—':fmt(result.fill*100)+'%'),'判定：'+result.status,$('warning').textContent];try{await navigator.clipboard.writeText(lines.join('\n'));toast('算出結果をコピーしました');}catch{let x=document.createElement('textarea');x.value=lines.join('\n');document.body.append(x);x.select();let ok=document.execCommand('copy');x.remove();toast(ok?'算出結果をコピーしました':'コピーできませんでした');}};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pendingInstall=e;$('install').hidden=false;});$('install').onclick=async()=>{if(pendingInstall){await pendingInstall.prompt();pendingInstall=null;$('install').hidden=true;}};window.addEventListener('appinstalled',()=>{$('install').hidden=true;});
if('serviceWorker' in navigator && location.protocol!=='file:'){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('offline').textContent='オフライン対応 • v0.2').catch(()=>$('offline').textContent='オフライン準備失敗');}else $('offline').textContent='ローカル試用 • v0.2';
modeUI();renderRows();update();
