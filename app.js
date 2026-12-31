const pad=document.getElementById('pad');
const menu=document.getElementById('menu');
pad.innerHTML=localStorage.getItem('groundpad-html')||'';
pad.addEventListener('input',()=>localStorage.setItem('groundpad-html',pad.innerHTML));
pad.focus();

function exec(cmd,value=null){ pad.focus(); document.execCommand(cmd,false,value); }
document.querySelectorAll('#toolbar button[data-cmd]').forEach(b=>{
  b.addEventListener('mousedown',e=>{ e.preventDefault(); exec(b.dataset.cmd); });
});
document.getElementById('fontName').onchange=e=>exec('fontName',e.target.value);
document.getElementById('fontSize').onchange=e=>exec('fontSize',e.target.value);
document.getElementById('textColor').oninput=e=>exec('foreColor',e.target.value);
document.getElementById('highlight').oninput=e=>exec('hiliteColor',e.target.value);

async function saveText(){
  const html='<!DOCTYPE html><html><body style="font-family:Arial;line-height:1.6">'+pad.innerHTML+'</body></html>';
  try{
    const handle=await window.showSaveFilePicker({
      suggestedName:'groundpad.html',
      types:[{description:'HTML file',accept:{'text/html':['.html']}}]
    });
    const w=await handle.createWritable(); await w.write(html); await w.close();
  }catch(e){
    if(e.name==='AbortError') return;
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));
    a.download='groundpad.html'; a.click();
  }
}
document.getElementById('saveBtn').onclick=saveText;
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){ e.preventDefault(); saveText(); }
});

pad.addEventListener('contextmenu',e=>{
  e.preventDefault(); menu.hidden=false;
  menu.style.left=Math.min(e.clientX,innerWidth-190)+'px';
  menu.style.top=Math.min(e.clientY,innerHeight-320)+'px';
});
document.addEventListener('click',()=>menu.hidden=true);
menu.addEventListener('mousedown',async e=>{
  const cmd=e.target.closest('[data-cmd]')?.dataset.cmd;
  if(!cmd) return;
  e.preventDefault(); menu.hidden=true; pad.focus();
  if(cmd==='paste'){
    try{ document.execCommand('insertText',false,await navigator.clipboard.readText()); }
    catch(_){ document.execCommand('paste'); }
  }else document.execCommand(cmd);
});


// --- Music library ---
let ideas=JSON.parse(localStorage.getItem('groundpad-ideas')||'[]')
  .filter(i=>i.type==='music');
const ideasPanel=document.getElementById('ideas');
const ideaList=document.getElementById('ideaList');
const ideaInput=document.getElementById('ideaInput');
const player=document.getElementById('player');
const nowPlaying=document.getElementById('nowPlaying');
let currentUrl=null, currentSong=null;
const musicSearch=document.getElementById('musicSearch');
const playMode=document.getElementById('playMode');

// IndexedDB stores actual audio files
function db(){return new Promise((res,rej)=>{
  const r=indexedDB.open('groundpad-music',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('songs');
  r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);
});}
async function dbPut(id,file){const d=await db();return new Promise((res,rej)=>{
  const tx=d.transaction('songs','readwrite');
  tx.objectStore('songs').put(file,id);
  tx.oncomplete=res; tx.onerror=()=>rej(tx.error);
});}
async function dbGet(id){const d=await db();return new Promise((res,rej)=>{
  const q=d.transaction('songs').objectStore('songs').get(id);
  q.onsuccess=()=>res(q.result); q.onerror=()=>rej(q.error);
});}
async function dbDel(id){const d=await db();
  d.transaction('songs','readwrite').objectStore('songs').delete(id);}

document.getElementById('ideasBtn').onclick=()=>{
  ideasPanel.hidden=!ideasPanel.hidden;
  if(!ideasPanel.hidden) ideaInput.focus(); else pad.focus();
};
function saveIdeas(){localStorage.setItem('groundpad-ideas',JSON.stringify(ideas));renderIdeas();}

async function playSong(song){
  if(!song.fileId){nowPlaying.textContent='No file for: '+song.name;return;}
  const file=await dbGet(song.fileId);
  if(!file){nowPlaying.textContent='File missing: '+song.name;return;}
  if(currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl=URL.createObjectURL(file);
  currentSong=song; player.src=currentUrl; player.play();
  nowPlaying.textContent='▶ '+song.name;
}
function renderIdeas(){
  ideaList.innerHTML='';
  const q=(musicSearch.value||'').toLowerCase();
  ideas.filter(s=>s.name.toLowerCase().includes(q)).forEach(song=>{
    const li=document.createElement('li');
    if(song.done) li.className='done';
    li.innerHTML='🎵<span></span>';
    li.querySelector('span').textContent=song.name;
    const playBtn=document.createElement('button');
    playBtn.textContent=song.fileId?'▶':'—'; playBtn.title='Play';
    playBtn.onclick=()=>playSong(song);
    const doneBtn=document.createElement('button');
    doneBtn.textContent=song.done?'↩':'✔'; doneBtn.title='Listened';
    doneBtn.onclick=()=>{song.done=!song.done;saveIdeas();};
    const delBtn=document.createElement('button');
    delBtn.textContent='🗑'; delBtn.title='Delete';
    delBtn.onclick=async()=>{if(song.fileId)await dbDel(song.fileId);
      ideas=ideas.filter(x=>x!==song);saveIdeas();};
    li.append(playBtn,doneBtn,delBtn); ideaList.append(li);
  });
  if(!ideaList.children.length)
    ideaList.innerHTML='<li><span style="color:#999">No songs found.</span></li>';
}
function addIdea(){
  const name=ideaInput.value.trim(); if(!name) return;
  ideas.unshift({name,type:'music',done:false});
  ideaInput.value=''; saveIdeas(); ideaInput.focus();
}
document.getElementById('ideaAdd').onclick=addIdea;
ideaInput.addEventListener('keydown',e=>{if(e.key==='Enter')addIdea();});

const fileInput=document.getElementById('musicFiles');
document.getElementById('musicFilesBtn').onclick=()=>fileInput.click();
fileInput.onchange=async()=>{
  for(const file of fileInput.files){
    const id='song-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);
    await dbPut(id,file);
    ideas.unshift({name:file.name.replace(/\.[^.]+$/,''),type:'music',done:false,fileId:id});
  }
  fileInput.value=''; saveIdeas();
};
function playable(){
  const q=(musicSearch.value||'').toLowerCase();
  return ideas.filter(i=>i.fileId&&i.name.toLowerCase().includes(q));
}
function pickSong(){
  const pool=playable().filter(i=>!i.done);
  const list=pool.length?pool:playable();
  if(!list.length){
    document.getElementById('ideaPicked').textContent='No playable songs found 🙂';
    return null;
  }
  if(playMode.value==='loopOne'&&currentSong&&list.includes(currentSong))
    return currentSong;
  if(playMode.value==='loopAll'){
    const idx=list.indexOf(currentSong);
    return list[(idx+1)%list.length];
  }
  // shuffle / play once: random, avoid repeating current if possible
  let song=list[Math.floor(Math.random()*list.length)];
  if(list.length>1){while(song===currentSong)
    song=list[Math.floor(Math.random()*list.length)];}
  return song;
}
document.getElementById('ideaPick').onclick=()=>{
  const song=pickSong(); if(!song) return;
  document.getElementById('ideaPicked').textContent='👉 '+song.name;
  playSong(song);
};
player.onended=()=>{
  if(playMode.value==='off') return;
  if(playMode.value==='loopOne'&&currentSong){playSong(currentSong);return;}
  const song=pickSong(); if(song) playSong(song);
};
musicSearch.addEventListener('input',renderIdeas);
renderIdeas();


// --- Fetch lyrics online (LRCLIB) ---
document.getElementById('lyricsFetchBtn').onclick=async()=>{
  if(!currentSong){alert('Play/select a song first');return;}
  let guess=currentSong.name.replace(/\(.*?\)|\[.*?\]/g,'').trim();
  let artist='',title=guess;
  if(guess.includes(' - ')){
    [artist,title]=guess.split(' - ').map(s=>s.trim());
  }
  artist=prompt('Artist name:',artist); if(artist===null) return;
  title=prompt('Song title:',title); if(!title) return;
  lyricsNow.textContent='🌐 Searching lyrics...';
  try{
    const q=encodeURIComponent((artist+' '+title).trim());
    const res=await fetch('https://lrclib.net/api/search?q='+q);
    if(!res.ok) throw new Error('HTTP '+res.status);
    const results=await res.json();
    const hit=results.find(r=>r.syncedLyrics)||results.find(r=>r.plainLyrics);
    if(!hit){
      lyricsNow.textContent='No lyrics found for "'+title+'". Try exact artist/title, or 📝 import file.';
      return;
    }
    lyricsStore[currentSong.name]=hit.syncedLyrics||hit.plainLyrics;
    localStorage.setItem('groundpad-lyrics',JSON.stringify(lyricsStore));
    loadLyricsFor(currentSong);
    lyricsNow.textContent=(hit.syncedLyrics?'✅ Synced lyrics: ':'✅ Lyrics (approx timing): ')
      +hit.artistName+' - '+hit.trackName;
  }catch(err){
    lyricsNow.textContent='Fetch failed: '+err.message+'. Check internet, try again.';
  }
};

// --- Online song + lyrics ---
const onlinePanel=document.getElementById('onlinePanel');
onlinePanel.hidden=false;
const onlineBtn=document.createElement('button');
onlineBtn.textContent='🌐 Online';
document.getElementById('ideasBtn').after(onlineBtn);
onlineBtn.onclick=()=>{
  document.getElementById('ideas').hidden=false;
  onlinePanel.hidden=!onlinePanel.hidden;
};
const onlineQ=document.getElementById('onlineQ');
onlineQ.placeholder='Artist - Song, or paste YouTube link';
const onlineResults=document.getElementById('onlineResults');
const onlineLyric=document.getElementById('onlineLyric');
const oldAudio=document.getElementById('onlinePlayer');
if(oldAudio) oldAudio.outerHTML='<div id="ytWrap"></div>';
let ytPlayer=null, onlineLines=[], onlineLast=-1, ytTimer=null;
const s=document.createElement('script');
s.src='https://www.youtube.com/iframe_api';
document.head.appendChild(s);
function ytId(x){
  const m=x.match(/(?:watch\?v=|shorts\/|embed\/|youtu\.be\/)([\w-]{11})/);
  return m?m[1]:(/^[\w-]{11}$/.test(x.trim())?x.trim():null);
}
document.getElementById('onlineSearch').onclick=async()=>{
  const q=onlineQ.value.trim(); if(!q) return;
  const id=ytId(q);
  if(id){playYT(id,'');return;}
  onlineResults.textContent='Searching YouTube...';
  try{
    const ctrl=new AbortController();
    setTimeout(()=>ctrl.abort(),8000);
    const r=await fetch('/ytsearch?q='+encodeURIComponent(q+' official audio'),{signal:ctrl.signal});
    if(!r.ok) throw new Error('HTTP '+r.status);
    const d=await r.json();
    const found=[];
    (function walk(o){
      if(!o||typeof o!=='object'||found.length>=8) return;
      if(o.videoRenderer&&o.videoRenderer.videoId){
        const v=o.videoRenderer;
        found.push({id:v.videoId,
          title:v.title.runs.map(x=>x.text).join('')});
      }
      Object.values(o).forEach(walk);
    })(d);
    onlineResults.innerHTML='';
    if(!found.length) throw new Error('no results parsed');
    found.forEach(it=>{
      const b=document.createElement('button');
      b.textContent='▶ '+it.title; b.style.display='block';
      b.onclick=()=>playYT(it.id,it.title);
      onlineResults.appendChild(b);
    });
  }catch(e){
    onlineResults.textContent='Search failed: '+e.message
      +'. Paste YouTube link above.';
  }
};
let currentYTId=null;
function playYT(id,title){ currentYTId=id;
  document.getElementById('ytWrap').innerHTML='<div id="ytPlayer"></div>';
  const make=()=>{ ytPlayer=new YT.Player('ytPlayer',{
    width:'100%',height:'200',videoId:id,playerVars:{autoplay:1,rel:0},
    events:{onReady:e=>{e.target.playVideo();syncLyrics();}}});};
  if(window.YT&&YT.Player) make(); else window.onYouTubeIframeAPIReady=make;
  fetchLyrics(title);
}
async function fetchLyrics(title){
  onlineLines=[];onlineLast=-1;
  let clean=(title||'').replace(/\(.*?\)|\[.*?\]/g,'')
    .replace(/official (video|audio|music video)|lyrics/gi,'').trim();
  if(clean.length<3) clean=prompt('Artist - Song title for lyrics:','')||'';
  if(!clean) return;
  onlineLyric.textContent='Fetching lyrics: '+clean;
  try{
    const r=await fetch('https://lrclib.net/api/search?q='+encodeURIComponent(clean));
    const res=await r.json();
    const hit=res.find(x=>x.syncedLyrics)||res.find(x=>x.plainLyrics);
    if(!hit){fetchCaptions();return;}
    const raw=hit.syncedLyrics||hit.plainLyrics, timed=[];
    raw.split(/\r?\n/).forEach(l=>{
      const m=l.match(/\[(\d+):(\d+(?:\.\d+)?)\](.*)/);
      if(m) timed.push({time:+m[1]*60+ +m[2],text:m[3].trim()});
    });
    onlineLines=timed.length?timed
      :raw.split(/\r?\n/).filter(Boolean).map((text,i)=>({time:i*4,text}));
    onlineLyric.textContent='✅ Synced: '+hit.artistName+' - '+hit.trackName;
  }catch(e){onlineLyric.textContent='Lyrics failed: '+e.message;}
}
function syncLyrics(){
  clearInterval(ytTimer);
  ytTimer=setInterval(()=>{
    if(!ytPlayer?.getCurrentTime||!onlineLines.length) return;
    const now=ytPlayer.getCurrentTime(); let idx=-1;
    onlineLines.forEach((l,i)=>{if(now>=l.time)idx=i;});
    if(idx<0||idx===onlineLast) return;
    onlineLast=idx;
    const line=onlineLines[idx].text;
    onlineLyric.textContent=line||'🎵';
    if(document.getElementById('onlineToPad').checked&&line){
      const d=document.createElement('div');d.textContent=line;
      pad.appendChild(d);pad.dispatchEvent(new Event('input'));
      pad.scrollTop=pad.scrollHeight;
    }
  },300);
}

async function fetchCaptions(){
  onlineLyric.textContent='No lyrics database hit, trying YouTube captions...';
  try{
    const r=await fetch('/ytplayer?id='+currentYTId);
    const d=await r.json();
    const tracks=d.captions?.playerCaptionsTracklistRenderer?.captionTracks||[];
    if(!tracks.length) throw new Error('no captions on this video');
    const track=tracks.find(x=>x.languageCode==='en')||tracks[0];
    const cr=await fetch('/ytcap?url='+encodeURIComponent(track.baseUrl+'&fmt=json3'));
    const cap=await cr.json();
    onlineLines=(cap.events||[]).filter(e=>e.segs).map(e=>({
      time:e.tStartMs/1000,
      text:e.segs.map(s=>s.utf8).join('').replace(/\n/g,' ').trim()
    })).filter(l=>l.text);
    onlineLast=-1;
    onlineLyric.textContent=onlineLines.length
      ?'✅ Using YouTube captions ('+track.languageCode+'), synced'
      :'Captions empty on this video';
  }catch(e){
    onlineLyric.textContent='No lyrics, no captions: '+e.message
      +'. Try another upload of same song, often has captions.';
  }
}

