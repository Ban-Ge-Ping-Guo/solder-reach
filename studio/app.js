const sample={"parts":[{"id":"R7","x":11,"y":13,"w":3,"d":2,"h":1.2,"installed":false,"pads":[[9.2,13],[12.8,13]]},{"id":"J2","x":18,"y":13,"w":3,"d":16,"h":12,"installed":false,"pads":[[18,7],[18,10],[18,13],[18,16],[18,19]]},{"id":"U1","x":9,"y":4,"w":9,"d":4,"h":2.5,"installed":true,"pads":[[5,6],[7,6],[9,6],[11,6],[13,6]]},{"id":"C4","x":22,"y":21,"w":2,"d":3,"h":3,"installed":false,"pads":[[22,19],[22,23]]},{"id":"J1","x":6,"y":22,"w":9,"d":3,"h":10,"installed":true,"pads":[[3,22],[6,22],[9,22]]}],"target":"J2","tool":{"hand":"right","rotation":0,"radius":0.9,"elevation":28,"span":100,"length":26}},fresh=()=>({...structuredClone(sample),select:'J2',probe:'R7:1',after:true,bw:29,bd:26});let s=fresh(),topView=false,zoom=1,pan=[0,0],q,rows,active,probe,tip,toolEnd
const obj=id=>s.parts.find(p=>p.id===id),rad=Math.PI/180,idx=p=>s.parts.indexOf(p)
function current(){
 active=obj(s.select)||s.parts[0]
 if(obj(s.target)?.installed||!obj(s.target))s.target=''
 rows=Reach.review(s.parts,s.target,s.tool)
 probe=rows.find(r=>r.part+':'+r.index===s.probe)||rows[0]
 if(probe)s.probe=probe.part+':'+probe.index
}
const nickel=['#e1e4e5','#9ca5b0','#69717b'],matte=['#414a54','#252c38','#0f1824'],gold=['#ffdf97','#d69739','#986129'],red=['#ff8b52','#e34b27','#a92b16']
function picture(rotation=s.tool.rotation,mini=false){
 const {parts,bw,bd,tool:t}=s, flat=topView||mini, scale=Math.min(30,flat?880/bw:921/(.85*bw+.526*bd),flat?550/bd:568/(.50*bw+.57*bd))*(mini?1:zoom)
 const u=scale*(flat?1:.85),v=scale*(flat?0:.526),twist=flat?1:.58
 const cam=iso(475-(u*bw-v*bd)*.5+(mini?0:pan[0]),(flat?322-bd*scale/2:346-twist*(v*bw+u*bd)*.5)+(mini?0:pan[1]),u,v,twist),Q=cam.p
 if(!mini)q=cam
 const face=[[0,0],[bw,0],[bw,bd],[0,bd]]
 let m=area(face.map(a=>Q(...a,-29)),'#332b1d41','none').replace('polygon','polygon filter="url(#blur)"')+block(cam,0,0,bw,bd,flat?0:17,flat?0:-17,['#eeebdf','#d5d1c1','#a39c8c'],'#766d5c')
 let silk=rep(4,i=>pt(i%2?bw-1.6:1.6,i<2?1.6:bd-1.6,.79,'url(#brass)')+pt(i%2?bw-1.6:1.6,i<2?1.6:bd-1.6,.47,'#625c52'))
 silk+=rep(Math.max(0,Math.min(120,Math.floor(bw)-5)),i=>line(`M${3+i} ${bd-.45}v${i%5?-.25:-.55}`,'#917e60',.065))+rep(Math.max(0,Math.min(120,Math.floor(bd)-5)),i=>line(`M.4 ${3+i}h${i%5?.25:.55}`,'#917e60',.065))
 silk+=text(bw-3,1.9,'SR / 05','#6e6861',.8,'end')
 for(const p of parts){
   const {x,y,w,d,pads}=p
   const edge=p===active?'#ba4914':'#7d7569'
   silk+=`<g data-part="${idx(p)}">`+rect(x-w/2-.23,y-d/2-.23,w+.46,d+.46,p===active?'#f1c2834a':'#0000',.22,`stroke="${edge}" stroke-width="${p===active?.14:.07}"`)+text(x,y+d/2+1.24,esc(p.id),edge,.84)+'<\/g>'
   pads.forEach(([a,b],j)=>{
    silk+=`<g data-pad="${idx(p)}:${j}">`+rect(a-.66,b-.69,1.32,1.38,'url(#brass)',.12,'stroke="#8d622a" stroke-width=".06"')+pt(a,b,.27,'#7e572a')+'</g>'
   })
 }
 m+=groupAt(cam.tr(),silk)
 for(const p of [...parts].sort((a,b)=>Q(a.x,a.y)[1]-Q(b.x,b.y)[1])){
   if(!(p.installed||p.id===s.target&&s.after))continue
   const {x,y,d,w,pads}=p,X=x-w/2,Y=y-d/2,h=flat?0:p.h*scale*.57
   const header=p.id[0]==='J'&&p.id!=='J1',pins=p.id==='J1'
   let c=block(cam,X,Y,w,d,pins?h*.61:h,0,p.id===s.target?red:matte,p.id===s.target?'#752310':'#192333')
   if(header||pins){
    for(const [a,b] of pads)c+=pins?block(cam,a-.44,b-.44,.88,.88,h*.39,h*.61,gold):
      groupAt(cam.tr(h),rect(a-.96,b-.96,1.92,1.92,'#752719',.22)+rect(a-.68,b-.68,1.36,1.36,'#302421',.14)+rect(a-.53,b-.65,1.06,.30,'url(#brass)'))
   } else {
    for(const [a,b] of pads)c+=block(cam,a-.31,b-.24,.62,.93,Math.min(h,scale*.72),0,nickel)
    c+=groupAt(cam.tr(h),pt(X+.75,Y+.58,.27,'#f3ebd7')+text(x,y+.3,esc(p.id),'white',Math.min(1,w/(p.id.length+.2))))
   }
   m+=`<g data-part="${idx(p)}">${c}</g>`
 }
 if(probe){
  const pad=probe.pad,P=Q(...pad),boxes=parts.filter(p=>p.installed||p.id===s.target&&s.after),rays=Reach.rays(pad,boxes,{...t,rotation})
  const k=Math.cos(t.elevation*rad),z=Math.sin(t.elevation*rad)*scale*.57,mid=(t.hand==='right'?0:180)-rotation
  const to=(dx,dy,l)=>Q(pad[0]+dx*k*l,pad[1]+dy*k*l,flat?0:z*l)
  let d=''
  for(const r of rays)d+=curve([P,to(r.dx,r.dy,Math.min(t.length,12))],r.block?'#da3a14':'#1264b3',mini?3.6:1.25,'opacity=".58"')
  m+=groupAt('',d,'pointer-events="none"')
  const D=to(Math.cos(mid*rad),Math.sin(mid*rad),t.length)
   const len=Math.hypot(P[0]-D[0],P[1]-D[1]),angle=Math.atan2(D[1]-P[1],D[0]-P[0])*180/Math.PI
 const tool=area([[0,0],[50,-11],[146,-11],[146,11],[50,11]],'url(#steel)','#575c62',1.3)+
 rect(119,-14,50,28,'url(#steel)',3,'stroke="#393e46"')+rep(6,i=>line('M'+(124+i*7)+' -13v26','#484747',1.3))+
 rect(168,-12,149,24,'url(#steel)',2,'stroke="#3e444b"')+rep(4,i=>rect(184+i*22,-7,13,4,'#404348',2))+
 rect(304,-29,29,58,'#383b42',9,'stroke="#171b20"')+rect(332,-24,100,48,'#e36a32',6,'stroke="#9c3613"')+
 rep(7,i=>line('M'+(341+i*5)+' -20v40','#9e3418',2))+rect(422,-25,26,50,'#45444b',6)

  if(!mini){
    tip=P
    const r=Math.max(.075,Math.min(len/448,.88,...[0,1].map(j=>Math.abs((([950,644][j]*(D[j]>P[j]?1:0))-P[j])/(D[j]-P[j]+.001))*len/470)))
    m+=groupAt(`translate(${P}) rotate(${angle}) scale(${r} ${Math.min(1.25,.60+t.radius*.26)})`,tool,'data-drag="iron"')
  }
  m+=pt(...P,mini?18:7,'#e94b17','stroke="white" stroke-width="3" pointer-events="none"')+pt(...P,mini?29:15,'none','stroke="#b43a15" stroke-width="2" pointer-events="none"')
  if(!mini){
   const side=P[0]<220?1:-1
   m+=groupAt('',curve([P,[P[0]+side*70,P[1]-90],[P[0]+side*125,P[1]-90]],'#4c4d51',1.4)+text(P[0]+side*131,P[1]-84,esc(probe.part)+'.'+probe.index,'#273142',18,side===1?'start':'end'),'pointer-events="none"')
  }
 }
 if(!mini&&active){
   const a=active,H=flat||!(a.installed||a.id===s.target&&s.after)?0:a.h*scale*.57
   let [x,y]=Q(a.x+a.w*.5,a.y-a.d*.32,H)
   const dir=x>737?-1:1,base=clamp(y-68,30,604)
   m+=groupAt('',curve([[x,y],[x+dir*49,base],[x+dir*95,base]],'#ad4318',1.4)+pt(x,y,4,'#aa3e12')+text(x+dir*102,base+5,esc(a.id)+' · '+a.h+' mm','#923508',17,dir===1?'start':'end'),'pointer-events="none"')
 }
 return m
}
function options(values,selected){return values.map(([id,title])=>`<option value="${esc(id)}" ${selected===id?'selected':''}>${esc(title)}</option>`).join('')}
function render(){
 current()
 const a=active,t=s.tool,z=probe,free=z?(s.after?z.remain:z.open):0,all=Math.ceil(t.span/2)+1,locked=rows.filter(r=>!(s.after?r.remain:r.open)).length
 const overlap=s.parts.find(p=>p!==a&&Math.abs(a.x-p.x)<(a.w+p.w)/2-.001&&Math.abs(a.y-p.y)<(a.d+p.d)/2-.001)
 $('#art').innerHTML=defs+picture()
 $('#catalog').innerHTML=Object.entries({J:['▪▪▪','排母'],U:['≡','芯片'],R:['−','电阻'],C:['Ⅱ','电容']}).map(([k,[m,n]])=>button(`<span class="icon">${m}</span>+ ${n}`,'add:'+k)).join('')
 $('#camera').innerHTML=`<div class="group">${button('立体','iso',!topView)+button('俯视','top',topView)}</div>`+button('−','zoomout','','aria-label="缩小图纸"')+button(Math.round(zoom*100)+'%','center','','title="恢复比例"')+button('＋','zoomin','','aria-label="放大图纸"')
 $('#history').innerHTML=button('↶ 撤销','undo')+button('重做','redo')+button('恢复示例','reset')
 $('#legend').innerHTML=(s.unknown?'<i>未知高度按 2 mm 示意，需核实。 </i>':'')+'<span class="ok">━━ 可进针</span><span class="alerts">━━ 受阻</span><span>'+s.bw+' × '+s.bd+' mm</span>'
 $('#ins').innerHTML=`<section>
 <div class="row apart"><h2>${s.target?'试装 '+esc(s.target):'当前安装状态'}</h2>${s.target?'<div class="group">'+button('安装前','before',!s.after)+button('安装后','after',s.after)+'</div>':''}</div>
 <div class="row apart"><div class="measure ${free?'ok':'alerts'}">${z?free:'—'}<small> / ${z?all:0} 个方向</small></div>
 <select aria-label="检查焊盘" data-dd="probe" style="max-width:112px">${options(rows.map(r=>[r.part+':'+r.index,r.part+' · '+r.index]),s.probe)||'<option>无待测点</option>'}</select></div>
 <p class="tip">${!z?'没有待测点，选择元件取消安装或退出试装。':`${esc(z.part)}.${z.index}　试装前 ${z.open} → 试装后 ${z.remain}。${locked?'<i>'+locked+' 个焊点受阻</i>':'所有待测点可达'}`}</p></section>
 <section><div class="row"><strong>元件</strong><select data-dd="part" aria-label="选中元件">${options(s.parts.map(p=>[p.id,p.id+' · '+(p.installed?'已装':p.id===s.target?'试装':'待装')]),a.id)}</select>${button('转 90°','spin')+button('删除','delete')}</div>
 <div class="fields">${['x','y','h','w','d'].map((v,i)=>num(['中心 X','中心 Y','高度','宽度','深度'][i],v,a[v],.5)).join('')}<label>焊点<button style="width:100%;margin-top:3px;padding:4px" data-do="pads">编辑 ${a.pads.length} 点</button></label></div>
 <div class="row">${button(a.installed?'取消安装':'标为已装','install')+(!a.installed?button(s.target===a.id?'退出试装':'试装此件','try'):'')+button('复制','copy')}</div>${overlap?'<p class="alerts">外形与 '+esc(overlap.id)+' 重叠，请移开后复查。</p>':''}</section>
 <section><div class="row apart"><strong>进针工具</strong><div class="group">${button('右手','right',t.hand==='right')+button('左手','left',t.hand==='left')}</div></div>
 <div class="row">${[0,90,180,270].map(i=>button(i+'°','rot:'+i,t.rotation===i)).join('')}<small>板角</small></div>
 <div class="fields">${['rotation','elevation','span','length','radius'].map((v,i)=>num(['板角 °','仰角 °','扇区 °','杆长','杆半径'][i],'t'+v,t[v],i===4?.05:1)).join('')}<label>检查<button data-do="find" style="margin-top:3px;padding:4px;width:100%">找可达角</button></label></div></section>`
}

function relocate(a,x,y){
 const dx=round(clamp(x,a.w/2,s.bw-a.w/2)-a.x),dy=round(clamp(y,a.d/2,s.bd-a.d/2)-a.y)
 a.x=round(a.x+dx);a.y=round(a.y+dy)
 a.pads=a.pads.map(([u,v])=>[round(u+dx),round(v+dy)])
}
function down(e){
 const el=e.target.closest('[data-part],[data-pad],[data-drag]')
 if(!el){drag={kind:'pan',origin:pos(e),base:[...pan]};return}
 const {part,pad,drag:kind}=el.dataset
 if(pad){
  const [i,j]=pad.split(':').map(Number),a=s.parts[i]
  if(a.installed||a.id===s.target){s.select=a.id;note('已选中 '+a.id+'，取消安装或退出试装后可检查其焊点。')}
  else s.probe=a.id+':'+(j+1)
  render();return
 }
 if(part!=null)s.select=s.parts[part].id
 const [x,y]=inView(...pos(e),q)
 drag={kind,x,y,X:obj(s.select).x,Y:obj(s.select).y,old:structuredClone(s)}
 render()
}
function move(e){
 let [x,y]=pos(e),p=obj(s.select)
 if(drag.kind==='pan'){pan=[clamp(x-drag.origin[0]+drag.base[0],-420,420),clamp(y-drag.origin[1]+drag.base[1],-320,320)]}
 else if(drag.kind==='iron'&&probe){
   const t=s.tool,[u,v]=probe.pad,[px,py]=q.p(u,v),bearing=Math.atan2(y-py,x-px),scale=Math.hypot(...[q.p(1,0)[0]-q.p(0,0)[0],q.p(0,0)[0]-q.p(0,1)[0]])
   let best=-Infinity
   for(let a=0;a<360;a++){
    const [gx,gy]=q.p(u+Math.cos(rad*a),v+Math.sin(rad*a),topView?0:.57*scale*Math.tan(t.elevation*rad)),score=Math.cos(Math.atan2(gy-py,gx-px)-bearing)
    if(score>best){best=score;t.rotation=((t.hand==='right'?0:180)-a+360)%360}
   }
 }else{
   let [a,b]=inView(x,y,q)
   relocate(p,Math.round((drag.X+a-drag.x)*10)/10,Math.round((drag.Y+b-drag.y)*10)/10)
 }
 render()
}
function up(){
 if(drag.kind==='pan')return
 if(JSON.stringify(drag.old)!==JSON.stringify(s)){undo.push(drag.old);redo=[]}
}
function compare(){
 const counts=Object.fromEntries([0,90,180,270].map(r=>[r,Reach.review(s.parts,s.target,{...s.tool,rotation:r})]))
 dial('<h2>同一焊盘，四个板角</h2><p>选择一张俯视图应用对应板角。数字为所选焊点可进针的方向数。</p><div class="grid4">'+[0,90,180,270].map(r=>{
  const a=counts[r].find(x=>x.part+':'+x.index===s.probe)
  return button(svg(950,644,picture(r,true))+`<b>${r}°　${a?s.after?a.remain:a.open:'—'} / ${Math.ceil(s.tool.span/2)+1}</b>`,'choose:'+r)
 }).join('')+'</div><p>各焊点方向数</p><table><tr><th>待装焊盘</th><th>0°</th><th>90°</th><th>180°</th><th>270°</th></tr>'+rows.map((row,i)=>'<tr><td>'+esc(row.part)+'.'+row.index+'</td>'+[0,90,180,270].map(r=>{
  const a=counts[r][i]
  return '<td>'+(s.after?a.remain:a.open)+'</td>'
 }).join('')+'</tr>').join('')+'</table>')
}
function plan(){
 let info='<h2>从已装状态排顺序</h2><p>试装件仍计入待装。每个元件的所有焊点必须在同一板角可达。</p>'
 for(const turn of [false,true]){
   const r=Reach.order(s.parts,s.tool,turn)
   info+='<h3>'+(turn?'允许逐件转板':'保持板角 '+s.tool.rotation+'°')+'</h3><p>'+(r.stuck.length?'无法排完 · '+r.stuck.map(esc).join('、'):r.steps.length?r.steps.map((x,j)=>`${j+1}. ${esc(x.part)} (${x.rotation}°)`).join('　→　')+'　'+button('装第一件','pick:'+idx(obj(r.steps[0].part))+':'+r.steps[0].rotation):'已全部安装。')+'</p>'
 }
 dial(info)
}
function action(k,n,j){
 const a=active,t=s.tool
 if(k==='zoomin'||k==='zoomout'){zoom=clamp(zoom*(k==='zoomin'?1.2:1/1.2),.55,3);return render()}
 if(k==='compare')return compare()
 if(k==='plan')return plan()
 if(k==='save')return save('reach.json',s)
 if(k==='load')return $('input[type=file]').click()
 if(k==='iso'||k==='top'||k==='center'){if(k!=='center')topView=k==='top';zoom=1;pan=[0,0];return render()}
 if(k==='pads')return dial('<h2>'+esc(a.id)+' 的焊盘坐标</h2><p>每行填写一对绝对坐标 x y，单位 mm。</p><textarea style="width:100%" rows="8">'+a.pads.map(p=>p.join(' ')).join('\n')+'</textarea><p id="err"></p>'+button('应用坐标','applypads','main'))
 if(k==='applypads'){
   const ps=$('textarea').value.trim().split(/\n/).map(x=>x.trim().split(/[,，\s]+/).map(Number))
   if(ps.length>24||ps.some(r=>r.length!==2||r.some((x,i)=>!Number.isFinite(x)||x<0||x>(i?s.bd:s.bw))))return $('#err').textContent='最多 24 个点，坐标必须在板面内'
   remember();a.pads=ps;$('dialog').close();return render()
 }
 remember()
 if(k==='reset'){s=fresh();zoom=1;pan=[0,0];topView=false}
 if(k==='before'||k==='after')s.after=k==='after'
 if(k==='right'||k==='left')t.hand=k
 if(k==='rot'||k==='choose'){t.rotation=+n;$('dialog').close()}
 if(k==='find'){
  if(!probe)return note('请先选择待测焊盘')
  let best=0,rot=t.rotation
  const boxes=s.parts.filter(p=>p.installed||p.id===s.target&&s.after)
  for(let r=0;r<360;r++){
    const free=Reach.rays(probe.pad,boxes,{...t,rotation:r}).filter(x=>!x.block).length
    if(free>best){best=free;rot=r}
  }
  t.rotation=rot;note(best?'每隔 1° 搜索板角，当前焊点最多 '+best+' 个可达方向':'未找到可达板角，可尝试增大仰角。')
 }
 if(k==='install'){a.installed=!a.installed;if(a.installed&&s.target===a.id)s.target=''}
 if(k==='pick'){s.parts[n].installed=true;t.rotation=+j;$('dialog').close();note('已安装 '+s.parts[n].id+'，可再次查看余下步骤。')}
 if(k==='try'){s.target=s.target===a.id?'':a.id;s.after=true}
 if(k==='delete'){if(s.parts.length===1)return note('至少保留一个元件');s.parts.splice(idx(a),1);s.select=s.parts[0].id}
 if(k==='spin'){
  if(a.w>s.bd||a.d>s.bw)return note('转动后超出板面')
  a.pads=a.pads.map(([x,y])=>[round(a.x-y+a.y),round(a.y+x-a.x)])
  ;[a.w,a.d]=[a.d,a.w];relocate(a,a.x,a.y)
 }
 if(k==='add'||k==='copy'){
  if(s.parts.length>=30)return note('局部试装限制为 30 个元件')
  let p
  if(k==='copy'){p=structuredClone(a);n=a.id[0]}
  else{
   const [w,d,h,count]={J:[3,10,9,3],U:[7,4,3,4],C:[2,3,3,2],R:[3,2,1,2]}[n]
   p={x:5,y:5,w,d,h,pads:Array.from({length:count},(_,i)=>n==='J'?[5,2+i*3]:n==='U'?[2+i*2,7]:n==='R'?[3.2+3.6*i,5]:[5,3+4*i])}
  }
  let i=1;while(obj(n+i))i++
  p.id=n+i;p.installed=false
  for(let x=s.bw-p.w/2-2,ok=false;x>=p.w/2&&!ok;x-=2)for(let y=2+p.d/2;y<=s.bd-p.d/2;y+=2){
   if(!s.parts.some(b=>Math.abs(x-b.x)<(p.w+b.w)/2+.5&&Math.abs(y-b.y)<(p.d+b.d)/2+.5)){relocate(p,x,y);ok=true;break}
  }
  s.parts.push(p);s.select=p.id;s.target=p.id;s.after=true
 }
 render()
}
$('#ins').onchange=e=>{
 const el=e.target,k=el.dataset.edit,a=active,v=+el.value
 if(el.dataset.dd){if(el.dataset.dd==='part')s.select=el.value;else s.probe=el.value;return render()}
 if(!k||!el.value.trim()||!Number.isFinite(v))return render()
 remember()
 if(k[0]==='t'){
  const t={...s.tool,[k.slice(1)]:v}
  try{Reach.checkTool(t);s.tool=t}catch(e){note(e.message)}
 }else if(k==='x'||k==='y')relocate(a,k==='x'?v:a.x,k==='y'?v:a.y)
 else{a[k]=clamp(v,k==='h'?0:.1,k==='w'?s.bw:k==='d'?s.bd:45);relocate(a,a.x,a.y)}
 render()
}
$('input[type=file]').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{
  if(file.size>8388608)throw Error('文件超过 8 MiB')
  const str=await file.text(),pcb=/\.kicad_pcb$/i.test(file.name),data=pcb?Reach.fromPCB(str):JSON.parse(str)
  Reach.validate(data.parts)
  const parts=data.parts
  if(parts.length>30||parts.reduce((n,p)=>n+p.pads.length,0)>240)throw Error('请选择局部，最多 30 个元件、240 个焊点')
  const tool=Object.fromEntries(Object.keys(Reach.settings).map(k=>[k,data.tool?.[k]??Reach.settings[k]]));Reach.checkTool(tool)
  const a=Math.min(0,...parts.map(p=>p.x-p.w/2-1)),b=Math.min(0,...parts.map(p=>p.y-p.d/2-1))
  const dx=pcb?Math.min(...parts.map(p=>p.x-p.w/2-2)):a,dy=pcb?Math.min(...parts.map(p=>p.y-p.d/2-2)):b
  const unknown=parts.some(p=>p.h===null)
  for(const p of parts){p.x=round(p.x-dx);p.y=round(p.y-dy);p.pads=p.pads.map(([x,y])=>[round(x-dx),round(y-dy)]);p.h??=2}
  const bw=Math.max(Number(data.bw)||29,...parts.map(p=>Math.ceil(p.x+p.w/2+1))),bd=Math.max(Number(data.bd)||26,...parts.map(p=>Math.ceil(p.y+p.d/2+1)))
  if(!isFinite(bw+bd))throw Error('外形超出范围')
  remember();s={parts,tool,target:data.target||'',select:parts.find(p=>p.id===data.select||p.id===data.target)?.id||parts[0].id,probe:data.probe||'',after:data.after!==false,bw,bd,unknown:unknown||!!data.unknown}
  zoom=1;render()
  if(unknown)note('未知高度暂按 2 mm 示意，请逐件核实。')
 }catch(err){note(err.message)}finally{e.target.value=''}
}
$('#art').onwheel=e=>{e.preventDefault();zoom=clamp(zoom*(e.deltaY>0?.9:1.11),.55,2);render()}
hook()

