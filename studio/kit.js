'use strict';
const $=s=>document.querySelector(s), clamp=(x,m,n)=>Math.max(m,Math.min(x,n)),round=x=>+x.toFixed(2),rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const esc=s=>String(s).replace(/[<>&"']/g,a=>'&#'+a.charCodeAt(0)+';')
const button=(label,cmd,active='',other='')=>`<button type="button" data-do="${cmd}" class="${active===true?'on':active||''}" ${other}>${label}</button>`
const num=(label,k,v,step=1)=>`<label>${label}<input aria-label="${label}" type="number" data-edit="${k}" value="${round(v)}" step="${step}"></label>`
const save=(name,obj)=>{const a=document.createElement('a');a.href=URL.createObjectURL(obj instanceof Blob?obj:new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
let undo=[],redo=[],drag=null,toastID
function note(s){$('#toast').textContent=s;clearTimeout(toastID);toastID=setTimeout(()=>$('#toast').textContent='',3600)}
function remember(){undo.push(structuredClone(s));if(undo.length>80)undo.shift();redo=[]}
function revert(back=true){const a=back?undo:redo,b=back?redo:undo;if(!a.length)return note(back?'已在起点':'暂无可重做的操作');b.push(structuredClone(s));s=a.pop();render()}
const pos=(e,svg=$('#art'))=>{let p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return [p.x,p.y]}
const inView=(x,y,q)=>{let mat=new DOMMatrix(q.tr().slice(7,-1).split(' ').map(Number)),p=new DOMPoint(x,y).matrixTransform(mat.inverse());return [p.x,p.y]}
function hook(){
 document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(!b)return;let [k,n,j]=b.dataset.do.split(':');if(k==='undo'||k==='redo')revert(k==='undo');else if(k==='close')$('dialog').close();else action(k,n,j)})
 document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||$('dialog').open)return;if(e.ctrlKey||e.metaKey){if(['z','y'].includes(e.key.toLowerCase())){e.preventDefault();revert(!e.shiftKey&&e.key==='z')}}})
 const a=$('#art');a.onpointerdown=e=>{if(e.button!==0||drag)return;down(e);if(drag)a.setPointerCapture(e.pointerId)}
 a.onpointermove=e=>{if(drag)move(e)}
 a.onpointerup=a.onpointercancel=e=>{if(drag){if(typeof up==='function')up(e);drag=null;render()}}
 render()
}
const dial=content=>{$('dialog').innerHTML='<div class="row end">'+button('关闭 ×','close')+'</div>'+content;$('dialog').showModal()}
const text=(x,y,t,c='currentColor',size=16,anchor='middle',attrs='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="${anchor}" ${attrs}>${t}</text>`
const line=(d,c='currentColor',w=2,attr='')=>`<path fill="none" d="${d}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${attr}/>`
const pt=(x,y,r,f='currentColor',a='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${a}/>`
const rect=(x,y,w,h,c,rx=0,a='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}" ${a}/>`
const defs=`<defs>
<pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="1.15" fill="currentColor" opacity=".28"/></pattern>
<pattern id="stripe" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V6" stroke="currentColor" opacity=".18" stroke-width="1"/></pattern>
<filter id="blur" x="-80%" y="-150%" width="280%" height="420%"><feGaussianBlur stdDeviation="13"/></filter>
<linearGradient id="steel" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="#5a6671"/><stop offset=".23" stop-color="#fafaf7"/><stop offset=".6" stop-color="#b2b6b6"/><stop offset=".92" stop-color="#444a52"/><stop offset="1" stop-color="#6e747e"/></linearGradient>
<linearGradient id="brass" x1="0" y1="0" x2=".85" y2=".4"><stop stop-color="#98611e"/><stop offset=".39" stop-color="#ffe4a0"/><stop offset=".72" stop-color="#dc9f3b"/><stop offset="1" stop-color="#784622"/></linearGradient>
</defs>`
const svg=(w,h,body,extra='')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" ${extra}>${defs}${body}</svg>`
const groupAt=(transform,t,a='')=>`<g transform="${transform}" ${a}>${t}</g>`
const area=(points,c,stroke='#25292e',w=1)=>`<polygon points="${points.join(' ')}" fill="${c}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`
const curve=(points,c,w=2,attr='')=>line('M'+points.join('L'),c,w,attr)
const iso=(ox,oy,dx,dy,twist=.52)=>({p:(x,y,z=0)=>[ox+dx*x-dy*y,oy+twist*(dy*x+dx*y)-z],tr:(z=0)=>`matrix(${dx} ${dy*twist} ${-dy} ${dx*twist} ${ox} ${oy-z})`})
function block(q,x,y,w,d,h,z=0,col=['#fafafa','#b8c1cb','#7c889a'],edge='#263241'){
 const face=(z)=>[[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(([a,b])=>q.p(a,b,z))
 const a=face(z),b=face(z+h)
 return area([a[1],a[2],b[2],b[1]],col[2],edge)+area([a[2],a[3],b[3],b[2]],col[1],edge)+area(b,col[0],edge)
}

