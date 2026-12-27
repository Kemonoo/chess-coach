// Opening book: named lines from lichess-org/chess-openings (CC0, raw/*.tsv), what people really play from Lichess games
// (raw/counts.json, see count-games.mjs), the Cow, and a Stockfish score for each position.
import fs from 'fs';import {Chess} from '../site/vendor/chess.js';import {engine} from './engine-node.mjs';
const epd=f=>f.split(' ').slice(0,4).join(' '),START=new Chess().fen(),uci=m=>m.from+m.to+(m.promotion||'');
const pos=new Map(),names=[],nameId=new Map(),lines=[],zero=()=>[0,0,0,0];
const node=f=>{const k=epd(f);if(!pos.has(k))pos.set(k,{i:pos.size,k,n:-1,kids:new Map(),t:0,g:zero(),w:zero(),d:zero()});return pos.get(k)};
const kid=(cur,m)=>{const nx=node(m.after),u=uci(m);if(!cur.kids.has(u))cur.kids.set(u,{u,s:m.san,to:nx.i,w:0,g:zero()});return[cur.kids.get(u),nx]};
function named(eco,name,h,only,group){let cur=node(START);cur.t=1;for(const m of h){const[e,nx]=kid(cur,m);e.w++;nx.t=1;cur=nx}
 const full=eco+'\t'+name;if(!nameId.has(full)){nameId.set(full,names.length);names.push([eco,name])}if(cur.n<0)cur.n=nameId.get(full);lines.push([nameId.get(full),h.map(uci).join(' '),...(only?[only]:[]),...(group?[group]:[])])}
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
// Opponent pawn moves that hit a piece, or get ready to hit a knight on the b- or g-file from the edge.
const hit=(m,c)=>{if(m.piece!=='p')return null;const g=new Chess(m.after),r=+m.to[1]+(m.color==='w'?1:-1);for(const x of[-1,1]){const q=String.fromCharCode(m.to.charCodeAt(0)+x)+r,p=/^[a-h][1-8]$/.test(q)&&g.get(q);if(p&&p.color===c&&'nbrq'.includes(p.type))return{type:p.type,sq:q}}
 // A push into the middle that bites on one of your centre pawns.
 if(!m.captured&&'de'.includes(m.to[0])&&m.to[1]===(c==='w'?'4':'5'))for(const x of[-1,1]){const q=String.fromCharCode(m.to.charCodeAt(0)+x)+r,p=g.get(q);if(p&&p.color===c&&p.type==='p')return{type:'p',sq:q}}return null};
const ready=(m,c)=>{if(m.piece!=='p'||!'ah'.includes(m.to[0]))return false;const p=new Chess(m.after).get((m.to[0]==='a'?'b':'g')+(c==='w'?3:6));return m.to[1]===(c==='w'?'5':'4')&&p&&p.color===c&&p.type==='n'};
const PIECE={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen'},kept=new Map(),been=new Set(),found=[];
const gap=async(fen,m)=>{const a=await score(E0,epd(fen)),b=await score(E0,epd(m.after));return(m.color==='w'?1:-1)*(a[0]-b[0])};
async function cow(c,setup,fen,h,done,att=null,prep=''){const g=new Chess(fen),mine=g.turn()===c;if(g.isGameOver())return;
 const all=setup.every(s=>done.has(s));if(!mine&&(att?h.length-att.at>=8:h.length>=22||all&&h.length>=16)){if(!prep||att)found.push({c,h,att});return}
 if(mine){if(att&&h.length===att.at+1){const k=c+epd(fen);if(been.has(k))return;been.add(k)}let pick=null;const lim=att&&h.length-att.at<=1?45:75;for(const s of setup){if(done.has(s))continue;let m;try{m=new Chess(fen).move(s)}catch{continue}if(await gap(fen,m)<=lim){pick=m;break}}
  if(!pick)pick=g.move((await score(E0,epd(fen)))[1].split(' ')[0]);
  // The edge pawn that wanted to chase the knight can simply be taken.
  if(prep&&!att&&pick.to===prep)att={at:h.length-1,san:h.at(-1).san,free:true};
  if(att&&h.length===att.at+1){const k=c+att.san+'>'+pick.san,n=kept.get(k)||0;if(n>=2)return;kept.set(k,n+1)}
  return cow(c,setup,pick.after,[...h,pick],new Set([...done,pick.san.replace(/[+#]/,'')]),att,prep)}
 const M=g.moves({verbose:true});
 if(att){const m=new Chess(fen).move((await score(E0,epd(fen)))[1].split(' ')[0]);return cow(c,setup,m.after,[...h,m],done,att)}
 if(prep){const m=M.find(m=>m.from===prep&&!m.captured&&hit(m,c));if(m&&await gap(fen,m)<=120)return cow(c,setup,m.after,[...h,m],done,{at:h.length,san:m.san,...hit(m,c)})}
 else if(h.length>=4)for(const m of M){const x=hit(m,c),y=!x&&ready(m,c);if((x||y)&&await gap(fen,m)<=100)await cow(c,setup,m.after,[...h,m],done,x?{at:h.length,san:m.san,...x}:null,y?m.to:'')}
 const n=pos.get(epd(fen)),K=[...(n?.kids.values()||[])].map(k=>[k.s,k.g.reduce((a,b)=>a+b)]).filter(k=>k[1]>=30).sort((a,b)=>b[1]-a[1]),tot=K.reduce((a,k)=>a+k[1],0),many=h.length<2?4:h.length<4?3:1;let R=K.filter(k=>k[1]/tot>=.08).slice(0,many).map(k=>k[0]);if(!R.length)R=[await calm(fen)];
 for(const s of R){const m=new Chess(fen).move(s);await cow(c,setup,m.after,[...h,m],done,null,prep)}}
await cow('w',['e3','d3','Ne2','Nd2','Ng3','Nb3','Be2','O-O'],START,[],new Set());
await cow('b',['e6','d6','Ne7','Nd7','Ng6','Nb6','Be7','O-O'],START,[],new Set());
// Quiet lines first, then the attacks, each named after what the opponent does.
const ends=new Set(),used=new Set();for(const{c,h,att}of[...found.filter(f=>!f.att),...found.filter(f=>f.att)]){const e=c+epd(h.at(-1).after);if(ends.has(e))continue;ends.add(e);
 const opp=h.filter(m=>m.color!==c).map(m=>m.san),head=!att?'against ':att.free?`${att.san} gives away a pawn, after `:`${att.san} hits your ${PIECE[att.type]} on ${att.sq}, after `;let n=3;while(n<opp.length&&used.has(c+head+opp.slice(0,n).join(', ')))n++;const t=head+opp.slice(0,n).join(', ');used.add(c+t);named('A00','The Cow: '+t,h,c,att?'attack':'main')}
fs.writeFileSync(cacheF,JSON.stringify(cache));E0.quit();E5.quit();
console.log('cow lines',lines.filter(l=>l[2]).length);
const all=[...pos.values()],todo=all.filter(p=>!cache[p.k]);console.log('positions',all.length,'lines',lines.length,'to score',todo.length);if(process.env.DRY){for(const l of lines.filter(l=>l[2]))console.log(names[l[0]][1],l[2],l[1]);process.exit()}
let i=0,done=0;const t0=Date.now();
await Promise.all(Array.from({length:8},async()=>{const e=engine();await e.init();while(i<todo.length){await score(e,todo[i++].k);
 if(++done%500===0){fs.writeFileSync(cacheF,JSON.stringify(cache));const el=(Date.now()-t0)/1000;console.log(done,'/',todo.length,Math.round(el)+'s, left',Math.round(el/done*(todo.length-done))+'s')}}e.quit()}));
fs.writeFileSync(cacheF,JSON.stringify(cache));
const sum=a=>a.reduce((x,y)=>x+y),out={games:C.games,names,pos:all.map(p=>[p.k,p.n,cache[p.k][0],[...p.kids.values()].sort((a,b)=>sum(b.g)-sum(a.g)||b.w-a.w).map(e=>[e.u,e.s,e.to,e.w,...(sum(e.g)?[e.g]:[])]),cache[p.k][1],p.t,...(sum(p.g)?[p.g,p.w,p.d]:[])]),lines};
fs.writeFileSync('site/data/book.json',JSON.stringify(out));console.log('done',fs.statSync('site/data/book.json').size);
