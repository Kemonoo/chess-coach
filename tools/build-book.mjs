// Opening book: every named line from lichess-org/chess-openings (CC0) + a Stockfish score for each position.
import fs from 'fs';import {Chess} from '../site/vendor/chess.js';import {engine} from './engine-node.mjs';
const epd=f=>f.split(' ').slice(0,4).join(' ');
const pos=new Map(),names=[],nameId=new Map(),lines=[];
const node=(f)=>{const k=epd(f);if(!pos.has(k))pos.set(k,{i:pos.size,k,n:-1,cp:null,pv:'',kids:new Map(),ply:99});return pos.get(k)};
for(const l of 'abcde')for(const row of fs.readFileSync(`raw/${l}.tsv`,'utf8').trim().split(/\r?\n/).slice(1)){
 const[eco,name,pgn]=row.split('\t');const g=new Chess();g.loadPgn(pgn);const h=g.history({verbose:true});
 let cur=node(new Chess().fen()),path=[cur.i];cur.ply=0;
 for(const m of h){const nx=node(m.after);nx.ply=Math.min(nx.ply,cur.ply+1);const u=m.from+m.to+(m.promotion||'');const e=cur.kids.get(u)||{u,s:m.san,to:nx.i,w:0};e.w++;cur.kids.set(u,e);cur=nx;path.push(nx.i)}
 const full=eco+'\t'+name;if(!nameId.has(full)){nameId.set(full,names.length);names.push([eco,name])}
 cur.n=nameId.get(full);lines.push([cur.n,h.map(m=>m.from+m.to+(m.promotion||'')).join(' ')])}
const all=[...pos.values()];console.log('positions',all.length,'lines',lines.length);
const cacheF='raw/evals.json';const cache=fs.existsSync(cacheF)?JSON.parse(fs.readFileSync(cacheF)):{};
const todo=all.filter(p=>!cache[p.k]);let i=0,done=0;const t0=Date.now();
await Promise.all(Array.from({length:7},async()=>{const e=engine();await e.init();while(i<todo.length){const p=todo[i++];const L=await e.lines(p.k+' 0 1',14);
 const l=L.filter(x=>x.includes(' pv ')).at(-1);const m=l?.match(/score (cp|mate) (-?\d+)/);const s=p.k.split(' ')[1]==='w'?1:-1;
 cache[p.k]=[m?(m[1]==='cp'?s*m[2]:s*Math.sign(m[2]||-1)*10000):0,l?l.split(' pv ')[1].split(' ').slice(0,6).join(' '):''];
 if(++done%500==0){fs.writeFileSync(cacheF,JSON.stringify(cache));const el=(Date.now()-t0)/1000;console.log(done,'/',todo.length,Math.round(el)+'s, left',Math.round(el/done*(todo.length-done))+'s')}}e.quit()}));
fs.writeFileSync(cacheF,JSON.stringify(cache));
const out={names,pos:all.map(p=>[p.k,p.n,cache[p.k][0],[...p.kids.values()].sort((a,b)=>b.w-a.w).map(e=>[e.u,e.s,e.to,e.w]),cache[p.k][1]]),lines};
fs.writeFileSync('site/data/book.json',JSON.stringify(out));console.log('done',fs.statSync('site/data/book.json').size);
