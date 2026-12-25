'use strict';
const PCB = (()=>{
  const all = (n,key)=>n.filter(item=>Array.isArray(item)&&item[0]===key);
  const one = (n,key)=>all(n,key)[0]||[];
  function read(src) {
    const stack=[[]];
    const token=/\s+|\(|\)|"(?:\\.|[^"\\])*"|[^()\s"]+/gy;
    let at=0,count=0,repairs=0;
    while(at<src.length) {
      const match=token.exec(src);
      if(!match||++count>1800000||stack.length>128)throw Error('KiCad 文件过大或语法错误');
      const t=match[0];
      at=token.lastIndex;
      // Some exported teardrop settings omit the opening delimiter before
      // filter_ratio. Accept only this exact token boundary, parent, previous
      // field and numeric tail. Quoted strings are lexed before this branch.
      const parent=stack.at(-1),previous=parent.at(-1);
      if(t==='filter_ratio'&&src[at-t.length-1]===')'&&parent[0]==='teardrops'&&
        Array.isArray(previous)&&previous.length===2&&previous[0]==='curved_edges'&&
        (previous[1]==='no'||previous[1]==='yes')&&
        /^\s+(?:\d+(?:\.\d*)?|\.\d+)\s*\)/.test(src.slice(at,at+64))){
        const ratio=[t];
        parent.push(ratio);
        stack.push(ratio);
        repairs++;
      } else if(t==='(') {
        const next=[];
        stack.at(-1).push(next);
        stack.push(next);
      } else if(t===')') {
        if(stack.length<2)throw Error('括号不匹配');
        stack.pop();
      } else if(t.trim()) stack.at(-1).push(t.startsWith('"') ? t.slice(1,-1).replace(/\\(["\\])/g,'$1') : t);
    }
    if(stack.length!==1||stack[0].length!==1||stack[0][0][0]!=='kicad_pcb')throw Error('需要完整的 .kicad_pcb 板文件');
    return {board:stack[0][0],repairs};
  }
  const xy=(n,key)=>one(n,key).slice(1,3).map(Number);
  return {all,one,read,parse:src=>read(src).board,xy};
})();
if(typeof module!=='undefined')module.exports=PCB;
