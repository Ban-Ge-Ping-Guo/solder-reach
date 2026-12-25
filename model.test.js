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

// Synthetic parser cases. No board files or embedded media are needed.
const PCB=require('./pcb');
test('only the adjacent malformed teardrop ratio is repaired in memory',()=>{
  const raw='(kicad_pcb (pad (teardrops (curved_edges no)filter_ratio 0.35) (enabled yes))) (zone (id 4)))';
  const good=raw.replace('filter_ratio','(filter_ratio');
  const actual=PCB.read(raw);
  assert.equal(actual.repairs,1);
  assert.equal(PCB.read(good).repairs,0);
  assert.deepEqual(actual.board,PCB.parse(good));
  assert.equal(PCB.one(PCB.one(actual.board,'zone'),'id')[1],'4');
});
test('quoted lookalikes, other parents and invalid ratios keep strict parsing',()=>{
  const quoted='(kicad_pcb (note "(curved_edges no)filter_ratio 0.35)"))';
  assert.equal(PCB.read(quoted).repairs,0);
  for(const expr of [
    '(zone (curved_edges no)filter_ratio 0.5))',
    '(teardrops (curved_edges no)filter_ratio bad))',
    '(teardrops (curved_edges no) filter_ratio 0.1))',
    '(teardrops (other yes)filter_ratio 0.1))'
  ])assert.throws(()=>PCB.read('(kicad_pcb '+expr+')'));
});
test('front importer reports repairs without losing following pads',()=>{
  const sample='(kicad_pcb (footprint "Self" (at 0 0) (layer "F.Cu") (property "Reference" "R1") '+
    '(pad "1" smd rect (at 1 2) (layers "F.Cu") (teardrops (curved_edges yes)filter_ratio 0.5))) '+
    '(pad "2" smd rect (at 3 4) (layers "F.Cu"))))';
  const result=M.fromPCB(sample);
  assert.equal(result.repairs,1);
  assert.deepEqual(result.parts[0].pads,[[1,2],[3,4]]);
});
