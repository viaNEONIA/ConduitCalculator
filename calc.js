/* Excel 配管サイズ算出セル B2, B3, B4, B6, J8:J16, J25 の移植 */
function calculate(state, data) {
 const high=state.mode==='high', num=v=>v!==''&&v!==null&&typeof v!=='boolean'&&Number.isFinite(Number(v));
 const rate=Number(high?state.high:state.rate)/100, factor=high?1:Number(state.factor);
 const configOK=['standard','high'].includes(state.mode)&&data.pipes.rows.some(p=>p[0]===state.pipe)&&num(high?state.high:state.rate)&&rate>0&&rate<=1&&(high||(num(state.factor)&&factor>=1));
 let total=0, maxDim=0, diameters=[], invalid=false;
 const lines=state.rows.map(row=>{
  const cable=data.cables.rows.find(c=>String(c[8])===String(row.id));
  if(!row.id&&(row.qty===''||row.qty==null))return {empty:true};
  const qty=Number(row.qty);
  if(!cable||!num(row.qty)||!Number.isInteger(qty)||qty<1||qty>999){invalid=true;return {cable,invalid:true};}
  const area=cable[11]*qty;total+=area;maxDim=Math.max(maxDim,cable[12]);
  for(let i=0;i<Math.min(qty,3);i++)diameters.push(cable[30]);
  return {cable,qty,area};
 });
 const result={lines,total,rate,factor,configOK,high};
 if(invalid||!configOK||!total)return {...result,status:invalid?'入力を確認':!configOK?'設定を確認':'ケーブル・空管を入力'};
 diameters.sort((a,b)=>b-a);
 const [d1=0,d2=0,d3=0]=diameters;
 const areaDia=Math.sqrt(4*total/(Math.PI*rate));
 const dimDia=high?d1:maxDim*factor;
 const geo=high?Math.max(d1+d2,(1+2/Math.sqrt(3))*d3):null;
 const required=Math.max(areaDia,dimDia,geo||0);
 const pipe=data.pipes.rows.find(p=>p[0]===state.pipe&&p[2]>=required);
 const fill=pipe?total/(Math.PI*pipe[2]**2/4):null;
 return {...result,areaDia,dimDia,geo,required,pipe,fill,status:!pipe?'管種・条件を見直し':high?'配置未確認':state.pipe==='VU'?'用途適合は別途確認':fill<=rate&&pipe[2]>=dimDia?'参考条件内':'要再検討'};
}
if(typeof module!=='undefined')module.exports={calculate};
