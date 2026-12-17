const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const data=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../data.js'),'utf8')+'\nDATA');
const {calculate}=require('../calc.js'),{createModel,draw,LIMIT}=require('../section.js');
const base={mode:'standard',pipe:'FEP',rate:32,factor:1.5,high:100};
const cable=id=>data.cables.rows.find(c=>c[8]===id);
const calc=(rows,s={})=>calculate({...base,...s,rows:rows.map(([id,qty])=>({id,qty}))},data);
function validate(m){
 const counts=new Map();
 for(const [i,p] of m.placed.entries()){
  assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y));assert.ok(Math.hypot(p.x,p.y)+p.r<=m.pipeD/2+1e-5);
  assert.equal(p.r,p.group.diameter/2);
  for(const q of m.placed.slice(0,i))assert.ok(Math.hypot(p.x-q.x,p.y-q.y)+1e-5>=p.r+q.r);
  counts.set(p.group.id,(counts.get(p.group.id)||0)+1);
 }
 for(const g of m.groups)assert.ok((counts.get(g.id)||0)<=g.qty);
 assert.equal(m.total,m.groups.reduce((n,g)=>n+g.qty,0));
 if(m.status==='complete')assert.equal(m.placed.length,m.total);
 if(m.status==='partial')assert.ok(m.placed.length<m.total);
}
function check(result,status){const before=JSON.stringify(result),m=createModel(result);assert.equal(JSON.stringify(result),before);validate(m);if(status)assert.equal(m.status,status);return m}
for(const [mode,name] of [['standard','FEP150'],['high','FEP100']]){
 const r=calc([[39,3]],{mode});const m=check(r,'complete');assert.equal(m.pipeName,name);assert.equal(m.placed.length,3);assert.deepEqual(createModel(r),m);
}
const iv=data.cables.rows.find(c=>String(c[1]).includes('IV'));
const mix=check(calc([[1,2],[iv[8],2],[338,1],[1,1]]),'complete');assert.equal(mix.groups.length,3);assert.equal(mix.groups[0].qty,3);assert.equal(mix.groups[0].shape,'flat');assert.equal(mix.groups[2].shape,'empty-pf');
check(calc([]),'unavailable');check(calc([[39,0]]),'unavailable');check(calc([[39,1]],{rate:0}),'unavailable');check(calc([[39,999]]),'unavailable');
const fake=(diameter,lines)=>({pipe:['FEP','test',diameter],lines:lines.map(([id,qty])=>({cable:cable(id),qty}))});
check(fake(10,[[39,1]]),'partial');check(fake(20,[[39,1],[1,1]]),'partial');
const bad=cable(1).slice();bad[30]=NaN;check({pipe:['FEP','test',20],lines:[{cable:bad,qty:1}]},'invalidDimensions');
check(fake(200,[[iv[8],LIMIT+1]]),'limit');const start=Date.now();check(fake(200,[[iv[8],LIMIT]]),'complete');console.log('80条配置処理時間: '+(Date.now()-start)+' ms');
let seed=117;const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
for(let n=0;n<200;n++){const rows=Array.from({length:1+rand(4)},()=>[data.cables.rows[rand(data.cables.rows.length)][8],1+rand(6)]);check(calc(rows,{mode:rand(2)?'high':'standard',pipe:data.pipes.rows[rand(data.pipes.rows.length)][0]}));}
const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});assert.equal(draw({width:640,height:640,getContext:()=>ctx},mix),true);assert.equal(draw({width:640,height:640,getContext:()=>ctx},createModel(calc([]))),false);
console.log('断面配置: 200混在条件＋代表・境界ケース、座標・本数・衝突・描画呼出し PASS');
