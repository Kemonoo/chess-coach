// Opening book: named lines from lichess-org/chess-openings (CC0, raw/*.tsv), what people really play from Lichess games
// (raw/counts.json, see count-games.mjs), the Cow, and a Stockfish score for each position.
import fs from 'fs';import {Chess} from '../site/vendor/chess.js';import {engine} from './engine-node.mjs';
const epd=f=>f.split(' ').slice(0,4).join(' '),START=new Chess().fen(),uci=m=>m.from+m.to+(m.promotion||'');
const pos=new Map(),names=[],nameId=new Map(),lines=[],zero=()=>[0,0,0,0];
const node=f=>{const k=epd(f);if(!pos.has(k))pos.set(k,{i:pos.size,k,n:-1,kids:new Map(),t:0,g:zero(),w:zero(),d:zero()});return pos.get(k)};
const kid=(cur,m)=>{const nx=node(m.after),u=uci(m);if(!cur.kids.has(u))cur.kids.set(u,{u,s:m.san,to:nx.i,w:0,g:zero()});return[cur.kids.get(u),nx]};
function named(eco,name,h,only){let cur=node(START);cur.t=1;for(const m of h){const[e,nx]=kid(cur,m);e.w++;nx.t=1;cur=nx}
 const full=eco+'\t'+name;if(!nameId.has(full)){nameId.set(full,names.length);names.push([eco,name])}if(cur.n<0)cur.n=nameId.get(full);lines.push([nameId.get(full),h.map(uci).join(' '),...(only?[only]:[])])}
for(const l of 'abcde')for(const row of fs.readFileSync(`raw/${l}.tsv`,'utf8').trim().split(/\r?\n/).slice(1)){const[eco,name,pgn]=row.split('\t'),g=new Chess();g.loadPgn(pgn);named(eco,name,g.history({verbose:true}))}
// Real games: rows are [moves, games, White wins, draws] with four rating bands each.
const C=JSON.parse(fs.readFileSync('raw/counts.json')),fens=new Map([['',START]]),add=(a,b)=>b.forEach((x,i)=>a[i]+=x);add(node(START).g,C.games);
for(const[p,n,w,d]of C.rows){const c=p.lastIndexOf(' '),par=c<0?'':p.slice(0,c),f=fens.get(par);if(!f)continue;const m=new Chess(f).move(p.slice(c+1)),[e,nx]=kid(node(f),m);fens.set(p,m.after);add(e.g,n);add(nx.g,n);add(nx.w,w);add(nx.d,d)}
const cacheF='raw/evals.json',cache=fs.existsSync(cacheF)?JSON.parse(fs.readFileSync(cacheF)):{};
async function score(e,k){if(cache[k])return cache[k];const L=await e.lines(k+' 0 1',14),l=L.filter(x=>x.includes(' pv ')).at(-1),m=l?.match(/score (cp|mate) (-?\d+)/),s=k.split(' ')[1]==='w'?1:-1;
 return cache[k]=[m?(m[1]==='cp'?s*m[2]:s*Math.sign(m[2]||-1)*10000):0,l?l.split(' pv ')[1].split(' ').slice(0,6).join(' '):'']}
// The Cow is a setup, so the move order bends: play the next setup move that does not lose material, whatever the opponent does.
const E0=engine();await E0.init();
// Past the counted games: the best developing move among those about as good as Stockfish's first choice, not a rook-pawn storm.
const E5=engine(6);await E5.init();
async function calm(fen){const key='calm '+epd(fen);if(cache[key])return cache[key];const L=(await E5.lines(fen,13)).filter(l=>/ depth 13 /.test(l)&&l.includes(' pv ')),o=[];for(const l of L){const k=+l.match(/multipv (\d+)/)[1];o[k-1]={u:l.split(' pv ')[1].split(' ')[0],cp:/score cp/.test(l)?+l.match(/score cp (-?\d+)/)[1]:-9999}}
 const ok=o.filter(Boolean).filter(x=>o[0].cp-x.cp<=45),g=new Chess(fen),type=x=>g.get(x.u.slice(0,2)).type,dev=ok.find(x=>'nb'.includes(type(x))&&'18'.includes(x.u[1])||['e1g1','e8g8'].includes(x.u))||ok.find(x=>!'ah'.includes(x.u[0]));return cache[key]=(dev||o[0]).u}
async function cow(c,setup,fen,h,done){const mine=(h.length%2===0)===(c==='w');if(setup.every(s=>done.has(s))&&!mine||h.length>=16){const opp=h.filter((_,i)=>(i%2===0)!==(c==='w')).map(m=>m.san);named('A00',`The Cow: against ${opp.slice(0,3).join(', ')}`,h,c);return}
 const g=new Chess(fen),sc=await score(E0,epd(fen));
 if(mine){let pick=null;for(const s of setup){if(done.has(s))continue;let m;try{m=new Chess(fen).move(s)}catch{continue}const a=await score(E0,epd(m.after));if((c==='w'?1:-1)*(sc[0]-a[0])<=90){pick=m;break}}
  if(!pick)pick=g.move(sc[1].split(' ')[0]);return cow(c,setup,pick.after,[...h,pick],new Set([...done,pick.san.replace(/[+#]/,'')]))}
 const n=pos.get(epd(fen)),K=[...(n?.kids.values()||[])].map(k=>[k.s,k.g.reduce((a,b)=>a+b)]).filter(k=>k[1]>=30).sort((a,b)=>b[1]-a[1]),tot=K.reduce((a,k)=>a+k[1],0),many=h.length<2?3:h.length<4?2:1;let R=K.filter(k=>k[1]/tot>=.12).slice(0,many).map(k=>k[0]);if(!R.length)R=[await calm(fen)];
 for(const s of R){const m=new Chess(fen).move(s);await cow(c,setup,m.after,[...h,m],done)}}
await cow('w',['e3','d3','Ne2','Nd2','Ng3','Nb3','Be2','O-O'],START,[],new Set());
await cow('b',['e6','d6','Ne7','Nd7','Ng6','Nb6','Be7','O-O'],START,[],new Set());E0.quit();E5.quit();
console.log('cow lines',lines.filter(l=>l[2]).length);
const all=[...pos.values()],todo=all.filter(p=>!cache[p.k]);console.log('positions',all.length,'lines',lines.length,'to score',todo.length);if(process.env.DRY){for(const l of lines.filter(l=>l[2]))console.log(names[l[0]][1],l[2],l[1]);process.exit()}
let i=0,done=0;const t0=Date.now();
await Promise.all(Array.from({length:8},async()=>{const e=engine();await e.init();while(i<todo.length){await score(e,todo[i++].k);
 if(++done%500===0){fs.writeFileSync(cacheF,JSON.stringify(cache));const el=(Date.now()-t0)/1000;console.log(done,'/',todo.length,Math.round(el)+'s, left',Math.round(el/done*(todo.length-done))+'s')}}e.quit()}));
fs.writeFileSync(cacheF,JSON.stringify(cache));
const sum=a=>a.reduce((x,y)=>x+y),out={games:C.games,names,pos:all.map(p=>[p.k,p.n,cache[p.k][0],[...p.kids.values()].sort((a,b)=>sum(b.g)-sum(a.g)||b.w-a.w).map(e=>[e.u,e.s,e.to,e.w,...(sum(e.g)?[e.g]:[])]),cache[p.k][1],p.t,...(sum(p.g)?[p.g,p.w,p.d]:[])]),lines};
fs.writeFileSync('site/data/book.json',JSON.stringify(out));console.log('done',fs.statSync('site/data/book.json').size);
