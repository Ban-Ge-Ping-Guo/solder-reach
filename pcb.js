'use strict';
const PCB = (()=>{
  const all = (n,key)=>n.filter(item=>Array.isArray(item)&&item[0]===key);
  const one = (n,key)=>all(n,key)[0]||[];
  function parse(src) {
    const stack=[[]];
    const token=/\s+|\(|\)|"(?:\\.|[^"\\])*"|[^()\s"]+/gy;
    let at=0,count=0;
    while(at<src.length) {
      const match=token.exec(src);
      if(!match||++count>1800000||stack.length>128)throw Error('KiCad 文件过大或语法错误');
      const t=match[0];
      at=token.lastIndex;
      if(t==='(') {
        const next=[];
        stack.at(-1).push(next);
        stack.push(next);
      } else if(t===')') {
        if(stack.length<2)throw Error('括号不匹配');
        stack.pop();
      } else if(t.trim()) stack.at(-1).push(t.startsWith('"') ? t.slice(1,-1).replace(/\\(["\\])/g,'$1') : t);
    }
    if(stack.length!==1||stack[0].length!==1||stack[0][0][0]!=='kicad_pcb')throw Error('需要完整的 .kicad_pcb 板文件');
    return stack[0][0];
  }
  const xy=(n,key)=>one(n,key).slice(1,3).map(Number);
  return {all,one,parse,xy};
})();
if(typeof module!=='undefined')module.exports=PCB;
