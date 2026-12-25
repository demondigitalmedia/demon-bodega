/* A tiny static server for local use and for the tests. Run: npm start */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), port=+process.env.PORT||4173;
const TYPE={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.m4a':'audio/mp4','.ogg':'audio/ogg','.wav':'audio/wav','.mp4':'video/mp4','.webm':'video/webm','.glb':'model/gltf-binary'};
http.createServer((q,s)=>{
  let p=path.normalize(path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname)));
  if(p!==root&&!p.startsWith(root+path.sep)){ s.writeHead(403).end(); return; }
  if(fs.existsSync(p)&&fs.statSync(p).isDirectory()) p=path.join(p,'index.html');
  fs.readFile(p,(e,b)=>{ if(e){ s.writeHead(404).end('not found'); return; } s.writeHead(200,{'content-type':(TYPE[path.extname(p)]||'application/octet-stream')+'; charset=utf-8','cache-control':'no-store'}).end(b); });
}).listen(port,'127.0.0.1',()=>console.log(`http://localhost:${port}`));
