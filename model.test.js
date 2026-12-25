'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('./model');
const {parts,tool}=require('./example.json');
test('a tall connector blocks a neighbour and turning the board restores access',()=>{
  const item=M.review(parts,'J2',tool).find(r=>r.part==='R7'&&r.index===2);
  assert.ok(item.open>0);assert.equal(item.remain,0);assert.ok(item.rescue.includes(90));
  assert.ok(M.review(parts,'J2',{...tool,hand:'left'})[1].remain);
});
test('a far, low body clears the climbing shaft',()=>{
  const low={x:12,y:0,w:1,d:4,h:1};
  assert.equal(M.hits([0,0],1,0,low,tool),false);
  assert.equal(M.hits([0,0],1,0,{...low,h:12},tool),true);
  assert.equal(M.hits([0,0],-1,0,{...low,h:12},tool),false);
});
test('ordered assembly is reachable, earlier R7 precedes J2',()=>{
  const q=M.order(parts,tool);
  assert.deepEqual(q.stuck,[]);
  const ids=q.steps.map(x=>x.part);
  assert.ok(ids.indexOf('R7')<ids.indexOf('J2'));
  const fixed=parts.filter(p=>p.installed);
  for(const step of q.steps){
    const item=parts.find(p=>p.id===step.part);
    assert.ok(item.pads.every(a=>M.rays(a,fixed,tool).some(ray=>!ray.block)));
    fixed.push(item);
  }
});
test('mutual blockage never returns a partial plan',()=>{
  const p={x:1,y:1,w:3,d:3,h:2,pads:[[1,1]],installed:false};
  const pair=[{...p,id:'A'},{...p,id:'B'}];
  assert.deepEqual(M.order(pair,tool,true),{steps:[],stuck:['A','B']});
});
test('front-only board transform, fallback, missing heights',()=>{
  const b=M.fromPCB(`(kicad_pcb (version 20240108)
 (footprint "Self:R" (layer "F.Cu") (at 20 10 90)
   (property "Reference" "R9")
   (fp_rect (start -2 -1) (end 2 1) (layer "F.Fab"))
   (pad "1" smd rect (at -2 0 90) (layers "F.Cu" "F.Mask"))
   (pad "2" smd rect (at 2 0 90) (layers "F.Cu" "F.Mask")))
 (footprint "Self:Connector" (layer "F.Cu") (at 25 10)
   (fp_text reference "J1") (pad "1" thru_hole circle (at 0 0) (layers "*.Cu")))
 (footprint "Self:Back" (layer "B.Cu") (at 10 10))
)`);
  assert.equal(b.skipped,1);assert.equal(b.estimated,1);
  assert.deepEqual(b.parts[0].pads,[[20,12],[20,8]]);
  assert.equal(b.parts[0].w,2);assert.equal(b.parts[0].d,4);
  assert.throws(()=>M.order(b.parts,tool),/高度/);
});
test('invalid models are rejected',()=>{
  assert.throws(()=>M.fromPCB('(kicad_pcb'));
  assert.throws(()=>M.validate([...parts,parts[0]]));
  assert.throws(()=>M.checkTool({...tool,span:0}));
  assert.throws(()=>M.validate([{...parts[0],w:-3}]));
});
