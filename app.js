const editor=document.getElementById('editor');
const title=document.getElementById('title');
editor.value=localStorage.getItem('mw_text')||'';
title.value=localStorage.getItem('mw_title')||'';

function update(){
  localStorage.setItem('mw_text',editor.value);
  localStorage.setItem('mw_title',title.value);
  const words=editor.value.trim().split(/\s+/).filter(Boolean).length;
  document.getElementById('count').textContent=words+' words | '+Math.ceil(words/130)+' min read';
  document.getElementById('saved').textContent='Saved '+new Date().toLocaleTimeString();
}
editor.oninput=update; title.oninput=update; update();

function newDoc(){ if(confirm('Start new?')){editor.value='';title.value='';update();} }
function toggleFocus(){document.body.classList.toggle('focus')}
function exportTxt(){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([title.value+'\n\n'+editor.value],{type:'text/plain'}));
  a.download=(title.value||'writing')+'.txt'; a.click();
}
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
let deferred;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;document.getElementById('installBtn').hidden=false;});
document.getElementById('installBtn').onclick=()=>deferred.prompt();