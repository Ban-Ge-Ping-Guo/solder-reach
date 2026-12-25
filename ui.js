'use strict';
const by = id => document.getElementById(id);
const esc = text => String(text).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const num = id => by(id).valueAsNumber;
const fmt = value => Number(value.toPrecision(6)).toString();
function save(name, data) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}));
  a.download = name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function jsonFile(name, data) { save(name+'.json', JSON.stringify(data,null,2)); }
function statusLine(error) {
  by('error').textContent = error ? error.message : '';
  if(error) by('error').scrollIntoView({block:'nearest'});
}
function guard(fn) {
  return (...args)=>{
    try { statusLine();return fn(...args); }
    catch(e){statusLine(e)}
  };
}
function loadFile(fn) {
  by('upload').onchange = async e=>{
    const file=e.target.files[0];
    if(!file)return;
    e.target.value='';
    try {
      statusLine();
      if(file.size>8*1024*1024)throw Error('请使用小于 8 MiB 的文件。');
      fn(await file.text(),file.name);
    } catch(err){statusLine(err)}
  };
}
function options(items,value){
  return items.map(([id,label])=>'<option value="'+esc(id)+'" '+(String(value)===String(id)?'selected':'')+'>'+esc(label)+'</option>').join('');
}
function field(id,title,value,step='any'){
  return '<label>'+esc(title)+'<input type="number" id="'+id+'" value="'+value+'" step="'+step+'"></label>';
}
