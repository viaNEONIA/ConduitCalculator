/* Phase 1: independent transcription of Excel B3/B4/B6 and J8:J16/J25.
 * This is not an Excel runtime. Compare all output fields, including no-selection and invalid conditions.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname,'..');
const data = vm.runInNewContext(fs.readFileSync(path.join(root,'data.js'),'utf8')+'\nDATA');
const {calculate}=require('../calc.js');
const pipes=Array.from(new Set(data.pipes.rows.map(p=>p[0])));
const byId=new Map(data.cables.rows.map(c=>[c[8],c]));
const fmt=(v)=>v==null?null:v;
function oracle(s) {
 const high=s.mode==='high', rate=Number(high?s.high:s.rate)/100, factor=high?1:Number(s.factor);
 const validNum=x=>x!==null&&x!==''&&typeof x!=='boolean'&&Number.isFinite(Number(x));
 let invalid=false;
 const rows=Array.from({length:20},(_,i)=>{
  const a=s.rows[i]||{id:'',qty:''}, c=byId.get(Number(a.id));
  if(!a.id&&(a.qty===''||a.qty==null))return {d:0,q:0,area:0,dim:0};
  if(!c||!validNum(a.qty)||Number(a.qty)%1!==0||Number(a.qty)<1||Number(a.qty)>999){invalid=true;return {d:0,q:0,area:0,dim:0};}
  return {d:c[30],q:Number(a.qty),area:c[11]*Number(a.qty),dim:c[12]};
 });
 const total=rows.reduce((a,b)=>a+b.area,0);
 const configOK=['standard','high'].includes(s.mode)&&pipes.includes(s.pipe)&&validNum(high?s.high:s.rate)&&rate>0&&rate<=1&&(high||validNum(s.factor)&&factor>=1);
 let o={total,rate,factor,configOK,high,status:null,areaDia:null,dimDia:null,geo:null,required:null,pipe:null,fill:null};
 if(invalid||!configOK||total===0){o.status=invalid?'入力を確認':!configOK?'設定を確認':'ケーブル・空管を入力';return o;}
 const sorted=rows.map(x=>x.d).sort((a,b)=>b-a), large=n=>sorted[n-1]||0;
 const b3=Math.max(...sorted);
 const sumIf=predicate=>rows.filter(predicate).reduce((sum,x)=>sum+x.q,0);
 const b4=sumIf(x=>x.d===b3)>=2?b3:large(2);
 const b6=b4===0?0:sumIf(x=>x.d>=b4)>=3?b4:large(rows.filter(x=>x.d>=b4).length+1);
 o.areaDia=Math.sqrt(4*total/(Math.PI*rate));
 o.dimDia=high?b3:Math.max(...rows.map(x=>x.dim))*factor;
 o.geo=high?Math.max(b3+b4,(1+2/Math.sqrt(3))*b6):null;
 o.required=high?Math.max(o.areaDia,o.dimDia,o.geo):Math.max(o.areaDia,o.dimDia);
 const p=data.pipes.rows.find(p=>p[0]===s.pipe&&p[2]>=o.required);
 o.pipe=p?p[1]:null;
 o.fill=p?total/(Math.PI*p[2]**2/4):null;
 o.status=!p?'管種・条件を見直し':high?'配置未確認':s.pipe==='VU'?'用途適合は別途確認':o.fill<=rate&&p[2]>=o.dimDia?'参考条件内':'要再検討';
 return o;
}
function check(s){
 const a=calculate(s,data), b=oracle(s);
 for(const k of ['total','areaDia','dimDia','geo','required','fill']){
  const x=fmt(a[k]), y=b[k]; if(y===null)assert.equal(x,null,k);else assert.ok(x!==null&&Math.abs(x-y)<=1e-9*Math.max(1,Math.abs(y)),JSON.stringify({key:k,s,x,y}));
 }
 assert.equal(a.pipe?.[1]||null,b.pipe);
 assert.equal(a.status,b.status);
 return a;
}
const base={pipe:'FEP',mode:'standard',rate:32,factor:1.5,high:98,rows:[]};
function scenario(name,rows,options={}){return {name,...base,...options,rows:rows.map(([id,qty])=>({id,qty:String(qty)}))};}
const cases=[
 scenario('元Excel例',[[39,3]]),
 scenario('異種混在',[[39,1],[101,3],[3,2]]),
 scenario('平形ケーブル',[[1,3],[4,2]],{pipe:'VE'}),
 scenario('ケーブル＋空PF管',[[39,1],[340,2]]),
 scenario('高充填混在',[[40,1],[101,4],[340,1]],{mode:'high'}),
 scenario('高充填同径分割',[[39,1],[39,2]],{mode:'high'}),
 scenario('高充填2条',[[39,2]],{mode:'high'}),
 scenario('高充填単条',[[1,1]],{mode:'high',pipe:'PF'}),
 scenario('VU用途確認',[[39,3]],{pipe:'VU'}),
 scenario('該当サイズなし',[[39,999]],{pipe:'PF'}),
 scenario('空行',[]),
 scenario('不正本数',[[39,0]]),
 scenario('高充填異径3条',[[40,1],[39,1],[38,1]],{mode:'high'}),
 scenario('48%比較',[[39,3]],{rate:48}),
 scenario('最大20行',Array.from({length:20},()=>[101,1]),{pipe:'G'}),
 scenario('不正占積率',[[39,3]],{rate:0}),
];
for(const s of cases)check(s);
let seed=0x5eedd;
function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);}
for(let i=0;i<5000;i++){
 const mode=i%2?'high':'standard',n=1+rand(20);
 const ids=Array.from({length:1+rand(5)},()=>data.cables.rows[rand(data.cables.rows.length)][8]);
 const rows=Array.from({length:n},()=>[ids[rand(ids.length)],1+rand(i%5===0?999:5)]);
 check(scenario('seeded-'+i,rows,{mode,pipe:pipes[rand(pipes.length)],rate:[20,32,48,75,100][rand(5)],factor:[1,1.25,1.5,2][rand(4)],high:[90,95,98,99,100][rand(5)]}));
}
console.log('Phase 1: 16代表条件 + 5000混在条件（Excel数式独立実装比較） PASS');
for(const s of cases){const a=check(s);console.log(JSON.stringify({name:s.name,total:a.total,required:a.required??null,pipe:a.pipe?.[1]??null,fill:a.fill??null,status:a.status}));}
// Reference values from the original worksheet formulas recalculated in LibreOffice
// with formula caches removed. Microsoft Excel itself was not used.
const fixtures = JSON.parse(fs.readFileSync(path.join(__dirname,'workbook-fixtures.json'),'utf8'));
for(const f of fixtures){
 const a=check(f.state);const x=f.excelCells;
 for(const [k,got] of [['8',a.total],['9',a.areaDia],['10',a.dimDia],['11',a.required],['13',a.pipe?.[2]],['14',a.fill],['25',a.geo]]){
  const v=x[k];if(v==null||v==='')assert.equal(got??null,null,k);else assert.ok(typeof v==='number'&&Number.isFinite(got)&&Math.abs(v-got)<1e-9*Math.max(1,Math.abs(v)),JSON.stringify({name:f.state.name,k,v,got}));
 }
 assert.equal(a.pipe?.[1]??null,x['12']==='該当サイズなし'||x['12']===''?null:x['12']);
 assert.equal(a.status,x['15']);
}
console.log('元ワークブック再計算（LibreOffice）比較: '+fixtures.length+'ケース PASS');
