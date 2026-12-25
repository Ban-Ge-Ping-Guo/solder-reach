'use strict';
const Reach = (()=>{
  const pcb=typeof module==='undefined'?PCB:require('./pcb');
  const rad=Math.PI/180;
  const settings={hand:'right',rotation:0,radius:0.9,elevation:28,span:100,length:26};
  function validate(parts) {
    if(!Array.isArray(parts)||parts.length<1||parts.length>150)throw Error('请提供 1–150 个正面元件，可先截取局部。');
    const ids=new Set();
    const pos=n=>Number.isFinite(n)&&Math.abs(n)<=10000;
    let count=0;
    for(const p of parts){
      if(!p||typeof p.id!=='string'||!p.id.trim()||p.id.length>48||ids.has(p.id))throw Error('元件编号必须唯一，最长 48 字符。');
      ids.add(p.id);
      if(![p.x,p.y,p.w,p.d].every(pos)||p.w<=0||p.d<=0||
         !(p.h===null||pos(p.h)&&p.h>=0)||typeof p.installed!=='boolean')throw Error(p.id+' 的包围盒、安装状态或高度无效。');
      if(!Array.isArray(p.pads)||!p.pads.length||p.pads.some(a=>!Array.isArray(a)||a.length!==2||!a.every(pos)))
        throw Error(p.id+' 需要至少一个焊点 [x,y]。');
      count+=p.pads.length;
    }
    if(count>1500)throw Error('请限制在 1500 个焊盘内。');
  }
  function checkTool(t) {
    for(const [key,lo,hi] of [['elevation',5,85],['span',10,180],['length',1,150],['radius',0.05,10],['rotation',0,360]]) {
      if(!Number.isFinite(t[key])||t[key]<lo||t[key]>hi)throw Error(key+' 可用范围 '+lo+'–'+hi);
    }
    if(!['right','left'].includes(t.hand))throw Error('请选择手侧。');
  }
  // Distance along the board projection of the rod. Box expansion includes a
  // vertical radius too. Corner padding deliberately overestimates the rod.
  function hits([x,y],dx,dy,b,t) {
    let enter=0;
    let leave=Math.min(t.length*Math.cos(t.elevation*rad),(b.h+t.radius)/Math.tan(t.elevation*rad));
    for(const [offset,v,r] of [[b.x-x,dx,b.w/2+t.radius],[b.y-y,dy,b.d/2+t.radius]]){
      if(Math.abs(v)<1e-12){
        if(Math.abs(offset)>r)return false;
      } else {
        const a=(offset-r)/v,c=(offset+r)/v;
        enter=Math.max(enter,Math.min(a,c));
        leave=Math.min(leave,Math.max(a,c));
      }
    }
    return leave>=enter-1e-10;
  }
  function rays(pad,boxes,t){
    const mid=(t.hand==='right'?0:180)-t.rotation;
    const n=Math.ceil(t.span/2);
    return Array.from({length:n+1},(_,i)=>{
      const a=(mid-t.span/2+i*t.span/n)*rad;
      const dx=Math.cos(a),dy=Math.sin(a);
      const block=boxes.find(b=>hits(pad,dx,dy,b,t));
      return {dx,dy,block:block?.id};
    });
  }
  function available(pad,boxes,t){return rays(pad,boxes,t).filter(r=>!r.block).length}
  const rotations=[0,90,180,270];
  function review(parts,target,t){
    validate(parts);checkTool(t);
    if(parts.some(p=>p.h===null))throw Error('存在未知高度，请核对包围盒并补齐后分析。');
    const added=parts.find(p=>p.id===target&&!p.installed);
    const before=parts.filter(p=>p.installed);
    const after=added?[...before,added]:before;
    const rows=[];
    for(const p of parts) {
      if(p.installed||p===added)continue;
      p.pads.forEach((pad,i)=>{
        const open=available(pad,before,t),remain=available(pad,after,t);
        const rescue=remain?[]:rotations.filter(rotation=>available(pad,after,{...t,rotation}));
        rows.push({part:p.id,index:i+1,pad,open,remain,rescue});
      });
    }
    return rows;
  }
  // Reverse elimination is exact for this monotone model. A feasible last
  // part can always move to the end without blocking any earlier operation.
  function order(parts,t,allowTurn=false) {
    validate(parts);checkTool(t);
    if(parts.some(p=>p.h===null))throw Error('高度未补齐。');
    if(parts.length>50||parts.reduce((n,p)=>n+p.pads.length,0)>320)throw Error('顺序规划限 50 个元件、320 个焊点。');
    const candidates=allowTurn?[...new Set([t.rotation,...rotations])]:[t.rotation];
    const pending=parts.filter(p=>!p.installed);
    const fixed=parts.filter(p=>p.installed),steps=[];
    while(pending.length) {
      let ok=false;
      for(const p of pending){
        const boxes=fixed.concat(pending.filter(q=>q!==p));
        const rotation=candidates.find(rotation=>p.pads.every(pad=>available(pad,boxes,{...t,rotation})>0));
        if(rotation!==undefined){
          steps.unshift({part:p.id,rotation});
          pending.splice(pending.indexOf(p),1);
          ok=true;
          break;
        }
      }
      if(!ok)return {steps:[],stuck:pending.map(p=>p.id)};
    }
    return {steps,stuck:[]};
  }
  function fromPCB(text){
    const {all,one,xy}=pcb;
    const {board,repairs}=pcb.read(text),parts=[];
    let skipped=0,estimated=0;
    for(const fp of all(board,'footprint')){
      const at=one(fp,'at');
      if(one(fp,'layer')[1]!=='F.Cu'){skipped++;continue}
      const angle=-(+at[3]||0)*rad;
      const map=([x,y])=>[+at[1]+x*Math.cos(angle)-y*Math.sin(angle),+at[2]+x*Math.sin(angle)+y*Math.cos(angle)].map(v=>+v.toFixed(5));
      const pads=all(fp,'pad').filter(p=>p[2]!=='np_thru_hole'&&one(p,'layers').some(x=>x==='F.Cu'||x==='*.Cu')).map(p=>map(xy(p,'at')));
      if(!pads.length){skipped++;continue}
      const id=all(fp,'property').find(p=>p[1]==='Reference')?.[2]||all(fp,'fp_text').find(p=>p[1]==='reference')?.[2];
      let outline=[];
      for(const line of [...all(fp,'fp_rect'),...all(fp,'fp_line')]){
        if(one(line,'layer')[1]!=='F.Fab')continue;
        const [x,y]=xy(line,'start'),[x2,y2]=xy(line,'end');
        outline.push(map([x,y]),map([x2,y2]));
        if(line[0]==='fp_rect')outline.push(map([x,y2]),map([x2,y]));
      }
      const fallback=outline.length<2;
      if(fallback){outline=pads;estimated++}
      const xs=outline.map(a=>a[0]),ys=outline.map(a=>a[1]);
      const a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys);
      parts.push({id,x:(a+b)/2,y:(c+d)/2,w:Math.max(.1,b-a+(fallback?1:0)),d:Math.max(.1,d-c+(fallback?1:0)),h:null,installed:false,pads,outline:fallback?'pads':'F.Fab'});
    }
    validate(parts);
    return {parts,skipped,estimated,repairs};
  }
  return {settings,validate,checkTool,hits,rays,review,order,fromPCB};
})();
if(typeof module!=='undefined')module.exports=Reach;
