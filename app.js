'use strict';
const demo=[{"id":"R7","x":11,"y":13,"w":3,"d":2,"h":1.2,"installed":false,"pads":[[9.2,13],[12.8,13]]},{"id":"J2","x":18,"y":13,"w":3,"d":16,"h":12,"installed":false,"pads":[[18,7],[18,10],[18,13],[18,16],[18,19]]},{"id":"U1","x":9,"y":4,"w":9,"d":4,"h":2.5,"installed":true,"pads":[[5,6],[7,6],[9,6],[11,6],[13,6]]},{"id":"C4","x":22,"y":21,"w":2,"d":3,"h":3,"installed":false,"pads":[[22,19],[22,23]]},{"id":"J1","x":6,"y":22,"w":9,"d":3,"h":10,"installed":true,"pads":[[3,22],[6,22],[9,22]]}];
let parts,tool,target,point=0,after=true,report;
function load(data){
  Reach.validate(data.parts);
  Reach.checkTool(data.tool||Reach.settings);
  parts=structuredClone(data.parts);
  tool={...(data.tool||Reach.settings)};
  target=data.target??'J2';point=0;after=true;
  by('summary').textContent=data.note||'核对每颗元件的外形与高度。下表会同步更新手工编辑区。';
  by('settings').innerHTML='<label>惯用手<select id="hand">'+options([['right','右手'],['left','左手']],tool.hand)+'</select></label>'+
    field('rotation','板顺转 °',tool.rotation)+field('radius','杆半径 mm',tool.radius)+field('elevation','仰角 °',tool.elevation)+
    field('span','扇区角度 °',tool.span)+field('length','杆长 mm',tool.length);
  refresh();
}
function refresh(){
  by('parts').value=JSON.stringify(parts,null,2);
  by('list').innerHTML=parts.map((p,i)=>'<tr><td><input aria-label="安装 '+esc(p.id)+'" type="checkbox" data-i="'+i+'" data-k="installed" '+(p.installed?'checked':'')+'></td><td>'+esc(p.id)+'</td><td>'+esc(p.outline||'手填')+'</td>'+
    ['w','d','h'].map(k=>'<td><input style="min-width:78px" aria-label="'+esc(p.id)+' '+k+'" type="number" step="any" data-i="'+i+'" data-k="'+k+'" value="'+(p[k]??'')+'" placeholder="待测"></td>').join('')+'</tr>').join('');
  const pending=parts.filter(p=>!p.installed);
  if(target!==''&&!pending.some(p=>p.id===target))target=pending.length>1?pending[0].id:'';
  by('target').innerHTML=options([['','不试装 · 检查当前状态'],...pending.map(p=>[p.id,p.id])],target);
  by('install').disabled=!target;
  update();
}
function draw(current,unknown){
  const edges=parts.flatMap(b=>[[b.x-b.w/2,b.y-b.d/2],[b.x+b.w/2,b.y+b.d/2],...b.pads]);
  const xs=edges.map(a=>a[0]),ys=edges.map(a=>a[1]);
  const x0=Math.min(...xs),y0=Math.min(...ys);
  const w=Math.max(1,Math.max(...xs)-x0),h=Math.max(1,Math.max(...ys)-y0);
  const s=Math.min(630/w,314/h);
  const X=x=>375+(x-x0-w/2)*s,Y=y=>210+(y-y0-h/2)*s;
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 750 420" font-family="system-ui"><rect width="750" height="420" fill="#102930"/><rect x="'+(X(x0)-30)+'" y="'+(Y(y0)-30)+'" width="'+(w*s+60)+'" height="'+(h*s+60)+'" fill="#164540" stroke="#568e83" rx="12"/>';
  const boxes=parts.filter(p=>p.installed||after&&p.id===target);
  for(const b of parts){
    const added=after&&b.id===target,solid=added||b.installed;
    const color=added?'#ffd17c':solid?'#8fb3b4':'#65daba';
    svg+='<rect x="'+X(b.x-b.w/2)+'" y="'+Y(b.y-b.d/2)+'" width="'+b.w*s+'" height="'+b.d*s+'" rx="3" stroke-width="2" stroke="'+color+'" fill="'+color+'" fill-opacity="'+(solid ? .43 : .06)+'" '+(solid?'':'stroke-dasharray="6 5"')+'/>';
    svg+='<text x="'+X(b.x)+'" y="'+(Y(b.y-b.d/2)-6)+'" text-anchor="middle" fill="white" font-size="16">'+esc(b.id)+'</text>';
  }
  const paths=!current||unknown?[]:Reach.rays(current.pad,boxes,tool);
  for(const ray of paths){
    const [x,y]=current.pad.map((n,i)=>i?Y(n):X(n));
    const k=Math.min(240,tool.length*s*Math.cos(tool.elevation*Math.PI/180));
    svg+='<line x1="'+x+'" y1="'+y+'" x2="'+(x+ray.dx*k)+'" y2="'+(y+ray.dy*k)+'" stroke-width="2" stroke-opacity=".58" stroke="'+(ray.block?'#ff8854':'#75ffd3')+'"><title>'+esc(ray.block?'遮挡候选 '+ray.block:'该方向可达')+'</title></line>';
  }
  let idx=0;
  for(const p of parts)for(const [i,[x,y]] of p.pads.entries()){
    const selectable=!p.installed&&p.id!==target;
    const active=selectable&&idx===point;
    svg+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="'+(active?9:5)+'" fill="'+(active?'white':'#f8c177')+'" stroke="#122e35" stroke-width="2" '+(selectable?'data-hit="'+idx+++'"':'')+'><title>'+esc(p.id)+' · '+(i+1)+'</title></circle>';
  }
  by('view').innerHTML=svg+'</svg>';
  by('count').textContent=paths.length?'当前可达 '+paths.filter(r=>!r.block).length+' / '+paths.length+' 个方向':'';
}
function update(){
  const unknown=parts.some(p=>p.h===null);
  const rows=unknown?[]:Reach.review(parts,target,tool);
  if(!rows[point])point=0;
  const current=rows[point],name=r=>r.part+' · '+r.index;
  by('point').innerHTML=options(rows.map((r,i)=>[i,name(r)]),point);
  by('before').setAttribute('aria-pressed',!after);
  by('after').setAttribute('aria-pressed',after);
  by('heading').textContent=current?name(current)+'　/　'+(target?target+(after?' 安装后':' 安装前'):'当前状态'):'正面元件分布';
  draw(current,unknown);
  const lost=rows.filter(r=>r.open&&!r.remain);
  by('result').className='notice'+(!unknown&&!lost.length?' ok':'');
  by('result').textContent=unknown?'请在装配清单补齐未知高度，当前只显示位置。':lost.length?
    '先处理 '+lost.map(name).join('、')+'。装上 '+target+' 后，这些焊点将失去当前方向的全部路径。':
    '本次试装没有新增完全遮挡的焊点。已被挡住的点仍需检查。';
  by('rows').innerHTML=rows.map((r,i)=>'<tr><td><button data-hit="'+i+'">'+esc(name(r))+'</button></td><td>'+r.open+'</td><td class="'+(!r.remain?'hot':'good')+'">'+r.remain+'</td><td>'+(r.remain?'—':r.rescue.length?r.rescue.join('° / ')+'°':'未找到')+'</td></tr>').join('');
  function plan(turn){
    if(unknown)return '待补齐高度';
    try {
      const q=Reach.order(parts,tool,turn);
      return q.stuck.length?'当前采样无完整顺序，检查 '+q.stuck.join('、'):q.steps.map(z=>z.part+' ('+z.rotation+'°)').join(' → ')||'全部已装';
    } catch(e){return e.message}
  }
  const fixed=plan(false),rotate=plan(true);
  by('fixed').textContent='固定板角 · '+fixed;
  by('rotate').textContent='允许转板 · '+rotate;
  report={parts,tool,target,rows,fixed,rotate,scope:'Front only. Sampled directions, target body excluded.'};
  by('report').disabled=unknown;
}
by('list').onchange=guard(e=>{
  const f=e.target,k=f.dataset.k;
  if(!k)return;
  const trial=structuredClone(parts);
  trial[f.dataset.i][k]=k==='installed'?f.checked:f.value===''&&k==='h'?null:f.valueAsNumber;
  try{Reach.validate(trial);parts=trial}finally{refresh()}
});
by('settings').onchange=guard(e=>{
  const f=e.target;
  const trial={...tool,[f.id]:f.id==='hand'?f.value:f.valueAsNumber};
  try{Reach.checkTool(trial);tool=trial;update()}catch(err){f.value=tool[f.id];throw err}
});
by('angleBar').innerHTML=[0,90,180,270].map(n=>'<button data-r="'+n+'">'+n+'°</button>').join('');
by('angleBar').onclick=e=>{
  if(e.target.dataset.r){by('rotation').value=tool.rotation=+e.target.dataset.r;update()}
};
by('point').onchange=e=>{point=+e.target.value;update()};
by('view').onclick=by('rows').onclick=e=>{
  if(e.target.dataset.hit){point=+e.target.dataset.hit;update()}
};
by('install').onclick=()=>{parts.find(p=>p.id===target).installed=true;refresh()};
by('target').onchange=e=>{target=e.target.value;point=0;refresh()};
by('before').onclick=()=>{after=false;update()};
by('after').onclick=()=>{after=true;update()};
by('apply').onclick=guard(()=>load({parts:JSON.parse(by('parts').value),tool,target}));
by('reset').onclick=guard(()=>load({parts:demo}));
by('save').onclick=()=>jsonFile('assembly',{parts,tool,target});
by('report').onclick=()=>jsonFile('reach-report',report);
by('snapshot').onclick=()=>save('reach.svg',by('view').firstElementChild.outerHTML);
loadFile((text,name)=>{
  if(/\.json$/i.test(name))load(JSON.parse(text));
  else {
    const b=Reach.fromPCB(text);
    load({parts:b.parts,note:'导入 '+b.parts.length+' 颗，略过 '+b.skipped+' 颗。'+b.estimated+' 颗仅由焊点估算。请核对所有外形并填入高度。'+
      (b.repairs?'仅解析时补齐 '+b.repairs+' 处泪滴设置缺失的左括号，原文件未改。':'')});
  }
});
load({parts:demo});
