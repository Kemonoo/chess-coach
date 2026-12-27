// Opening book: names, sound moves, where you leave it, and lines to train.
import {Chess} from '../vendor/chess.js';import {play} from './tactics.js';
export const epd=f=>f.split(' ').slice(0,4).join(' ');
export const START=new Chess().fen();
const SOUND=60,BADLY=90,SLIP=120,sum=a=>a?a[0]+a[1]+a[2]+a[3]:0;
// Rating bands of the counted Lichess games.
export const BANDS=['under 1300','1300 to 1700','1700 to 2100','over 2100'];
// Chess.com ratings run lower than Lichess ones; the offsets are a rough estimate.
export const bandOf=(r,site)=>{const x=site==='chesscom'?r+(r<1200?350:r<1600?250:r<2000?150:50):r;return x<1300?0:x<1700?1:x<2100?2:3};
// Is `name` this opening or one of its variations?
export const is=(name,family)=>name===family||name.startsWith(family+':')||name.includes(':')===family.includes(':')&&family.includes(':')&&name.startsWith(family+',');
const short=(name,family)=>is(name,family)?name.slice(family.length+1).trim()||'Main line':name;
export class Book{constructor(d){this.d=d;this.at=new Map(d.pos.map((p,i)=>[p[0],i]))}
 node(fen){const i=this.at.get(epd(fen));if(i===undefined)return null;const p=this.d.pos[i];return{i,fen:p[0]+' 0 1',name:p[1]>=0?this.d.names[p[1]][1]:null,eco:p[1]>=0?this.d.names[p[1]][0]:null,cp:p[2],pv:p[4].split(' ').filter(Boolean),theory:!!p[5],games:p[6],won:p[7],drawn:p[8],kids:p[3].map(([uci,san,to,w,g])=>({uci,san,to,w,g,n:sum(g),cp:this.d.pos[to][2]}))}}
 // How often a move is played here in the band; falls back to all bands when there are few games.
 share(node,k,band){const t=node.kids.reduce((a,x)=>a+(x.g?.[band]||0),0);if(t>=60)return(k.g?.[band]||0)/t;const a=node.kids.reduce((s,x)=>s+x.n,0);return a?k.n/a:0}
 // Theory = part of a named opening. The rest of the book is only what people play.
 has=fen=>!!this.node(fen)?.theory;
 cost(node,kid,c){return Math.max(0,(c==='w'?1:-1)*(node.cp-kid.cp))}
 best(fen){const n=this.node(fen);if(!n)return null;const c=fen.split(' ')[1];const k=n.kids.filter(k=>this.cost(n,k,c)<=SOUND).sort((a,b)=>!!b.w-!!a.w||b.n-a.n||b.w-a.w)[0];if(k)return{uci:k.uci,san:k.san};const m=n.pv[0]&&play(n.fen,n.pv[0]);return m?{uci:n.pv[0],san:m.san}:null}
 // One walk per game: opening name and the first move where YOU left the book.
 walk(game){let fen=game.start||START,name=null,eco=null,leave=null,open=true;const g=new Chess(fen);
  for(let i=0;i<Math.min(game.moves.length,40);i++){const T=f=>{const x=this.node(f);return x?.theory?x:null},n=T(fen);if(!n&&!name&&i>8)break;const u=game.moves[i],m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}),nx=T(m.after);
   if(nx?.name){name=nx.name;eco=nx.eco}
   if(open&&n?.kids.length){const k=n.kids.find(k=>k.uci===u),bad=k&&this.cost(n,k,m.color)>BADLY;if(!nx||bad){open=false;if(m.color===game.you)leave={ply:i,fen,epd:epd(fen),san:m.san,uci:u}}}else if(!nx)open=false;
   if(!nx&&!open&&i>16)break;fen=m.after}
  return{name:name||'Unusual opening',eco,family:(name||'Unusual opening').split(':')[0],leave}}
 // prefix: moves (space-joined) to a position you keep getting wrong; its lines come first.
 // Groups: main = what you will meet, punish = the opponent goes wrong, named = other named variations. p = how often, among games with this opening.
 lines(family,c,prefix,band=1){const A=this.played(family,c,prefix,band),B=this.named(family,c,prefix),seen=new Set(A.map(l=>l.uci.join(' ')));return[...A.sort((a,b)=>b.p-a.p),...B.filter(l=>!seen.has(l.uci.join(' ')))]}
 played(family,c,prefix,band){const N=this.d.lines.filter(([n,,only])=>!only&&is(this.d.names[n][1],family)).sort((a,b)=>(this.d.names[b[0]][1]===family)-(this.d.names[a[0]][1]===family)||a[1].length-b[1].length)[0];if(!N)return[];
  const out=[],mine=f=>f.split(' ')[1]===c;
  const walk=(uci,fens,p,slip,after,vs)=>{const fen=fens.at(-1),n=this.node(fen),go=(k,q,s,v)=>walk([...uci,k.uci],[...fens,play(fen,k.uci).after],q,s,s?after+1:0,v);
   if(n&&uci.length<15&&after<6){if(mine(fen)){const K=n.kids.filter(k=>k.n>=30&&this.cost(n,k,c)<=(slip?25:SOUND)).map(k=>[k,this.share(n,k,band)*Math.exp(-this.cost(n,k,c)/40)]).sort((a,b)=>b[1]-a[1]);if(K.length&&!slip)return go(K[0][0],p,slip,vs);const u=n.pv[0],k=u&&play(fen,u)&&{uci:u};if(k&&slip&&this.node(play(fen,u).after))return go(k,p,slip,vs)}
    else{const o=c==='w'?'b':'w',K=n.kids.filter(k=>k.n>=30).map(k=>({k,s:this.share(n,k,band),x:this.cost(n,k,o)})).map(e=>({...e,bad:!slip&&e.x>=SLIP&&(c==='w'?1:-1)*e.k.cp>=80})).filter(e=>e.bad?e.s>=.03&&p*e.s>=.01:e.x<SLIP&&e.s>=.07&&p*e.s>=.02);
     if(K.length&&!slip){const many=K.length>1;for(const e of K)go(e.k,p*e.s,e.bad?{san:e.k.san,cost:e.x,share:e.s}:slip,many||e.bad?[...vs,`${fen.split(' ')[5]}${o==='w'?'.':'...'} ${e.k.san}`]:vs);return}}}
   const real=uci.length;uci=uci.slice();fens=fens.slice();let f=fen;for(const u of n?.pv||[]){if(uci.length>=(slip?real+6-after:11)&&(uci.length%2===1)===(c==='w'))break;const m=play(f,u);if(!m)break;uci.push(u);f=m.after;fens.push(f)}
   if((uci.length%2===1)!==(c==='w')){uci.pop();fens.pop()}if(uci.filter((_,i)=>(i%2===0)===(c==='w')).length<3)return;
   const name=fens.map(x=>this.node(x)?.name).filter(Boolean).at(-1)||family;out.push({id:`line:${c}:${uci.join('')}`,name,short:short(name,family),vs:vs.slice(-2).join(', '),uci,fens,named:Math.min(real,uci.length),p,group:slip?'punish':'main',slip})};
  const start=u=>{let f=START;const F=[f];for(const x of u){const m=play(f,x);if(!m)return;f=m.after;F.push(f)}walk(u,F,1,null,0,[])};if(prefix)start(prefix.split(' '));const own=out.length;start(N[1].split(' '));for(const l of out.slice(0,own))l.spot=true;
  const seen=new Set();return out.filter(l=>!seen.has(l.id)&&seen.add(l.id)).slice(0,60)}
 named(family,c,prefix){const L=this.d.lines.filter(l=>!l[2]||l[2]===c).map(([n,u,only,group])=>({only,part:group,name:this.d.names[n][1],eco:this.d.names[n][0],uci:u.split(' ')})).filter(l=>is(l.name,family)||prefix&&l.uci.join(' ').startsWith(prefix+' '));
  const keys=L.map(l=>l.uci.join(' '));const out=[];
  for(const[i,l]of L.entries()){if(keys.some((k,j)=>j!==i&&k.startsWith(keys[i]+' ')))continue;let fen=START,ok=true,w=0,worst=0,fens=[fen];
   for(const u of l.uci){const n=this.node(fen),k=n.kids.find(k=>k.uci===u);if(!l.only&&fen.split(' ')[1]===c&&this.cost(n,k,c)>SOUND){ok=false;break}const x=this.cost(n,k,fen.split(' ')[1]);if(fens.length<=8)w+=Math.log(1+k.w);if(fen.split(' ')[1]!==c){w-=x/50;worst=Math.max(worst,x)}fen=play(fen,u).after;fens.push(fen)}
   if(!ok)continue;const named=l.uci.length,uci=l.uci.slice();for(const u of this.node(fen).pv.slice(0,5)){if(uci.length>=10&&(uci.length%2===1)===(c==='w'))break;const m=play(fen,u);if(!m)break;uci.push(u);fen=m.after;fens.push(fen)}
   if((uci.length%2===1)!==(c==='w')){uci.pop();fens.pop()}
   if(uci.filter((_,i)=>(i%2===0)===(c==='w')).length<3)continue;
   out.push({group:l.part||(l.only?'main':worst>=SLIP?'punish':'named'),id:`line:${c}:${uci.join('')}`,name:l.name,short:short(l.name,family),eco:l.eco,uci,fens,named,w:w+(prefix&&uci.join(' ').startsWith(prefix+' ')?100:0)})}
  const seen=new Set();return out.filter(l=>!seen.has(l.id)&&seen.add(l.id)).sort((a,b)=>b.w-a.w)}}
let book;export const loadBook=()=>book??=fetch('data/book.json?v=3').then(r=>r.json()).then(d=>new Book(d));
export function summary(games,walks){const G=new Map();for(const g of games){if(!g.you||g.start)continue;const w=walks.get(g.id),k=g.you+'|'+w.family;let o=G.get(k);if(!o)G.set(k,o={key:k,family:w.family,color:g.you,games:[],w:0,d:0,l:0,left:0,spots:new Map()});
  o.games.push(g);const r=g.result==='1/2-1/2'?'d':(g.result==='1-0')===(g.you==='w')?'w':'l';if(g.result!=='*')o[r]++;
  if(w.leave){o.left++;const s=o.spots.get(w.leave.epd)||{fen:w.leave.fen,ply:w.leave.ply,prefix:g.moves.slice(0,w.leave.ply).join(' '),n:0,moves:{},games:[]};s.n++;s.moves[w.leave.uci]=(s.moves[w.leave.uci]||0)+1;s.games.push(g.id);o.spots.set(w.leave.epd,s)}}
 return[...G.values()].map(o=>({...o,spot:[...o.spots.values()].sort((a,b)=>b.n-a.n||a.ply-b.ply)[0]||null})).sort((a,b)=>b.left-a.left||b.games.length-a.games.length)}
