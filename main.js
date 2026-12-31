const {app,BrowserWindow,session,desktopCapturer}=require('electron');
const http=require('http'), https=require('https'), fs=require('fs'), path=require('path');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css',
  '.json':'application/json','.png':'image/png'};
const server=http.createServer((req,res)=>{

  if(req.url.startsWith('/ytsearch')){
    const q=new URL(req.url,'http://x').searchParams.get('q')||'';
    const body=JSON.stringify({context:{client:
      {clientName:'WEB',clientVersion:'2.20250101.00.00'}},query:q});
    const up=https.request({hostname:'www.youtube.com',
      path:'/youtubei/v1/search?prettyPrint=false',method:'POST',
      headers:{'Content-Type':'application/json',
        'Content-Length':Buffer.byteLength(body)}},r=>{
      let data='';r.on('data',c=>data+=c);
      r.on('end',()=>{res.writeHead(r.statusCode,
        {'Content-Type':'application/json'});res.end(data);});
    });
    up.on('error',e=>{res.writeHead(502);res.end(e.message);});
    up.end(body); return;
  }

  if(req.url.startsWith('/ytplayer')||req.url.startsWith('/ytcap')){
    const u=new URL(req.url,'http://x');
    if(req.url.startsWith('/ytcap')){
      https.get(u.searchParams.get('url'),r=>{
        let d='';r.on('data',c=>d+=c);
        r.on('end',()=>{res.writeHead(200,
          {'Content-Type':'application/json'});res.end(d);});
      }).on('error',e=>{res.writeHead(502);res.end(e.message);});
      return;
    }
    const body=JSON.stringify({context:{client:
      {clientName:'WEB',clientVersion:'2.20250101.00.00'}},
      videoId:u.searchParams.get('id')});
    const up=https.request({hostname:'www.youtube.com',
      path:'/youtubei/v1/player?prettyPrint=false',method:'POST',
      headers:{'Content-Type':'application/json',
        'Content-Length':Buffer.byteLength(body)}},r=>{
      let d='';r.on('data',c=>d+=c);
      r.on('end',()=>{res.writeHead(200,
        {'Content-Type':'application/json'});res.end(d);});
    });
    up.on('error',e=>{res.writeHead(502);res.end(e.message);});
    up.end(body); return;
  }
  let f=req.url==='/'?'index.html':req.url.slice(1).split('?')[0];
  const file=path.join(__dirname,f);
  fs.readFile(file,(e,data)=>{
    if(e){res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'text/plain'});
    res.end(data);
  });
});
app.whenReady().then(()=>{
  session.defaultSession.setDisplayMediaRequestHandler((req,cb)=>{
    desktopCapturer.getSources({types:['window','screen']}).then(sources=>{
      console.log('capture sources:',sources.map(s=>s.name));
      const src=sources.find(s=>s.name==='Groundpad')
        ||sources[0];
      cb({video:src,audio:'loopback'});
    });
  });
  server.listen(8123,()=>{
    const win=new BrowserWindow({title:'Groundpad',width:1100,height:800,
      webPreferences:{preload:path.join(__dirname,'preload.js')}});
    win.loadURL('http://localhost:8123');
  });
});
