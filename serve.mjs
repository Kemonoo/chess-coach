import http from 'http';import fs from 'fs';import path from 'path';
const root=path.resolve(process.argv[2]||'site');const t={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
r.writeHead(200,{'content-type':t[path.extname(f)]||'text/plain','cache-control':'no-cache'});fs.createReadStream(f).pipe(r)}).listen(+process.argv[3]||5177,'127.0.0.1',()=>console.log('ready'));
