/* 寸法比較用の参考配置。管選定ロジックや通線性判定から独立。座標単位 mm。 */
(function(root){
'use strict';
const LIMIT=80;
const COLORS=['#176f85','#b65b25','#5268ae','#27866d','#ac4771','#8a6c1e','#6c52a0','#487c38','#ad4c47','#3b7c9f','#82674d','#b070a2','#287b79','#9a713e','#486ab0','#af674e','#618b4c','#7c5983','#a04755','#697b89'];
const finitePositive=x=>Number.isFinite(x)&&x>0;
function groupsFrom(lines){
 const groups=[], map=new Map();
 for(const l of lines||[]){
  if(l.empty||l.invalid||!l.cable||!Number.isInteger(l.qty)||l.qty<=0)continue;
  const c=l.cable, key=String(c[8]);
  let g=map.get(key);
  if(!g){
   const width=c[9],height=c[10],d=c[30],flat=Math.abs(width-height)>1e-8;
   g={id:key,index:groups.length+1,name:[c[1],c[2],c[3]].filter(Boolean).join(' '),shape:flat?'flat':String(c[1]).startsWith('PF管')?'empty-pf':String(c[1]).includes('CVT')?'cvt':'round',width,height,diameter:d,qty:0,color:COLORS[groups.length%COLORS.length]};
   map.set(key,g);groups.push(g);
  }
  g.qty+=l.qty;
 }
 return groups;
}
function intersections(ax,ay,ar,bx,by,br){
 const dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy),eps=1e-9*Math.max(1,ar,br,d);
 if(d<=eps||d>ar+br+eps||d<Math.abs(ar-br)-eps)return [];
 const t=(ar*ar-br*br+d*d)/(2*d), h=Math.sqrt(Math.max(0,ar*ar-t*t)), px=ax+t*dx/d,py=ay+t*dy/d,ox=-dy*h/d,oy=dx*h/d;
 return [[px+ox,py+oy],[px-ox,py-oy]];
}
function legal(x,y,r,R,placed,eps){
 if(Math.hypot(x,y)+r>R+eps)return false;
 return placed.every(p=>Math.hypot(x-p.x,y-p.y)+eps>=r+p.r);
}
function tryPack(items,R,edge){
 const placed=[],missing=[],eps=1e-8*Math.max(1,R);
 for(const item of items){
  const r=item.r, a=R-r;
  if(a < -eps){missing.push(item);continue;}
  let best=null, bestScore=Infinity;
  function candidate(x,y){
   if(!Number.isFinite(x)||!Number.isFinite(y))return;
   const score=edge?-y+x*0.0001:(x*x+y*y)+y*1e-5+x*1e-6;
   if(score>=bestScore||!legal(x,y,r,R,placed,eps))return;
   best={...item,x,y};bestScore=score;
  }
  candidate(0,0);
  for(let k=0;k<48;k++){const angle=k*Math.PI/24;candidate(Math.max(0,a)*Math.cos(angle),Math.max(0,a)*Math.sin(angle));}
  for(let i=0;i<placed.length;i++){
   const p=placed[i],pr=p.r+r;
   for(const [x,y] of intersections(0,0,Math.max(0,a),p.x,p.y,pr))candidate(x,y);
   for(let k=0;k<16;k++){const ang=k*Math.PI/8;candidate(p.x+pr*Math.cos(ang),p.y+pr*Math.sin(ang));}
   for(let j=0;j<i;j++){
    const q=placed[j];
    for(const [x,y] of intersections(p.x,p.y,pr,q.x,q.y,q.r+r))candidate(x,y);
   }
  }
  if(best)placed.push(best);else missing.push(item);
 }
 return {placed,missing};
}
function createModel(result){
 const groups=groupsFrom(result?.lines), total=groups.reduce((a,g)=>a+g.qty,0), pipeD=result?.pipe?.[2];
 const model={groups,total,pipeD:finitePositive(pipeD)?pipeD:null,pipeName:result?.pipe?.[1]||null,placed:[],status:'unavailable'};
 if(!model.pipeD||!total)return model;
 if(groups.some(g=>!finitePositive(g.diameter)||!finitePositive(g.width)||!finitePositive(g.height)||(g.shape==='flat'&&Math.hypot(g.width,g.height)>g.diameter+1e-8))){model.status='invalidDimensions';return model;}
 if(total>LIMIT){model.status='limit';return model;}
 const items=groups.flatMap(g=>Array.from({length:g.qty},(_,i)=>({group:g,seq:i+1,r:g.diameter/2}))).sort((a,b)=>b.r-a.r||a.group.index-b.group.index||a.seq-b.seq);
 let p=tryPack(items,pipeD/2,false);
 if(p.missing.length){
  const alt=tryPack(items,pipeD/2,true);
  if(alt.placed.length>p.placed.length)p=alt;
 }
 model.placed=p.placed;model.status=p.missing.length?'partial':'complete';
 return model;
}
function draw(canvas,model){
 const ctx=canvas.getContext('2d');if(!ctx)return false;
 const W=canvas.width,H=canvas.height,cx=W/2,cy=H*0.445,R=W*0.375;
 ctx.clearRect(0,0,W,H);
 ctx.fillStyle='#f8fbfc';ctx.fillRect(0,0,W,H);
 if(!model.pipeD)return false;
 const scale=2*R/model.pipeD, fmt=n=>n.toLocaleString('ja-JP',{maximumFractionDigits:2});
 ctx.font='600 23px sans-serif';ctx.fillStyle='#234353';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(model.pipeName,cx,25);
 function circle(x,y,r){ctx.beginPath();ctx.arc(x,y,Math.max(0,r),0,Math.PI*2);}
 circle(cx,cy,R);ctx.fillStyle='#eef5f7';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#234353';ctx.stroke();
 for(const item of model.placed){
  const g=item.group,x=cx+item.x*scale,y=cy+item.y*scale,rad=item.r*scale;
  ctx.save();ctx.lineWidth=1.6;ctx.strokeStyle=g.color;ctx.fillStyle=g.color+'33';
  if(g.shape==='flat'){
   circle(x,y,rad);ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([]);
   const w=g.width*scale,h=g.height*scale;
   ctx.fillRect(x-w/2,y-h/2,w,h);ctx.strokeRect(x-w/2,y-h/2,w,h);
  }else{
   circle(x,y,rad);ctx.fill();
   if(g.shape==='empty-pf')ctx.setLineDash([6,4]);
   ctx.stroke();ctx.setLineDash([]);
  }
  const minHalf=g.shape==='flat'?Math.min(g.width,g.height)*scale/2:rad;
  if(minHalf>=12){ctx.fillStyle='#142f3d';ctx.font='700 '+Math.min(25,Math.max(15,minHalf*0.8))+'px sans-serif';ctx.fillText(String(g.index),x,y);}
  ctx.restore();
 }
 // Actual inner diameter of selected pipe. Dimension annotation is outside the section.
 const y=H*0.88,x1=cx-R,x2=cx+R;
 ctx.strokeStyle='#58707c';ctx.lineWidth=1.7;ctx.beginPath();
 ctx.moveTo(x1,cy);ctx.lineTo(x1,y+8);ctx.moveTo(x2,cy);ctx.lineTo(x2,y+8);ctx.moveTo(x1,y);ctx.lineTo(x2,y);ctx.stroke();
 for(const [x,dir] of [[x1,1],[x2,-1]]){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dir*10,y-5);ctx.lineTo(x+dir*10,y+5);ctx.closePath();ctx.fillStyle='#58707c';ctx.fill();}
 ctx.font='600 23px sans-serif';ctx.fillStyle='#234353';ctx.fillText('参考内径 '+fmt(model.pipeD)+' mm',cx,H*0.946);
 return true;
}
const api={LIMIT,createModel,draw,groupsFrom};
if(typeof module!=='undefined')module.exports=api;else root.ConduitSection=api;
})(typeof globalThis!=='undefined'?globalThis:this);
