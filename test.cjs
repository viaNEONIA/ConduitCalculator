const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const DATA=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'data.js'),'utf8')+'\nDATA');
const {calculate}=require('./calc.js');
const initial=()=>JSON.parse(JSON.stringify(DATA.initial));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),a+' ≠ '+b);
let s=initial(),r=calculate(s,DATA);
assert.equal(DATA.cables.rows.length,352);assert.equal(DATA.pipes.rows.length,67);
assert.equal(new Set(DATA.cables.rows.map(c=>c[8])).size,352);
assert.equal(r.pipe[1],'FEP150');close(r.total,3960.7629380133303);close(r.areaDia,125.53634931763784);close(r.dimDia,61.5);close(r.required,125.53634931763784);close(r.fill,.22413333333333324);assert.equal(r.status,'参考条件内');
s.mode='high';r=calculate(s,DATA);close(r.geo,(1+2/Math.sqrt(3))*41);assert.equal(r.pipe[1],'FEP100');assert.equal(r.status,'配置未確認');
s.rows[0].qty='2';r=calculate(s,DATA);close(r.geo,82);
s.rows[0].qty='1';r=calculate(s,DATA);close(r.geo,41);
s.rows=[{id:39,qty:'1'},{id:39,qty:'2'}];close(calculate(s,DATA).geo,(1+2/Math.sqrt(3))*41);
const flat=DATA.cables.rows.find(c=>c[9]!==c[10]);s.rows=[{id:flat[8],qty:'1'}];r=calculate(s,DATA);close(r.dimDia,flat[30]);
for(const qty of ['0','1000','1.5','','-1','abc']){s=initial();s.rows[0].qty=qty;r=calculate(s,DATA);assert.equal(r.status,'入力を確認');assert.equal(r.pipe,undefined);}
for(const rate of ['0','101','','-1','abc']){s=initial();s.rate=rate;assert.equal(calculate(s,DATA).status,'設定を確認');}
s=initial();s.factor='0.9';assert.equal(calculate(s,DATA).status,'設定を確認');
s=initial();s.mode='high';s.rate='0';s.factor='0';assert.equal(calculate(s,DATA).status,'配置未確認');
s.high='';assert.equal(calculate(s,DATA).status,'設定を確認');
s=initial();s.pipe='VU';assert.equal(calculate(s,DATA).status,'用途適合は別途確認');
s=initial();s.pipe='PF';assert.equal(calculate(s,DATA).pipe,undefined);assert.equal(calculate(s,DATA).status,'管種・条件を見直し');
s.rows=[{id:'',qty:''}];assert.equal(calculate(s,DATA).status,'ケーブル・空管を入力');
s.rows=[{id:'',qty:'1'}];assert.equal(calculate(s,DATA).status,'入力を確認');
s.rows=[{id:99999,qty:'1'}];assert.equal(calculate(s,DATA).status,'入力を確認');
// 全マスタを単条および3条、高充填と標準、8管種で試す。
let cases=0;
for(const cable of DATA.cables.rows)for(const qty of ['1','3'])for(const mode of ['standard','high'])for(const pipe of new Set(DATA.pipes.rows.map(p=>p[0]))){
 s={...initial(),mode,pipe,rows:[{id:cable[8],qty}]};r=calculate(s,DATA);
 assert.ok(Number.isFinite(r.required)&&r.required>0);
 close(r.total,cable[11]*Number(qty));
 const expected=DATA.pipes.rows.filter(p=>p[0]===pipe&&p[2]>=r.required)[0];
 assert.equal(r.pipe?.[1],expected?.[1]);
 if(mode==='high'&&r.pipe)assert.equal(r.status,'配置未確認');
 cases++;
}
console.log('Excel保存値・計算条件・境界・全ケーブル×8管種：'+cases+'ケース PASS');
