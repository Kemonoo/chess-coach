// Opening book: names, sound moves, where you leave it, and lines to train.
import {Chess} from '../vendor/chess.js';import {play} from './tactics.js';
export const epd=f=>f.split(' ').slice(0,4).join(' ');
export const START=new Chess().fen();
const SOUND=60,BADLY=90;
export class Book{constructor(d){this.d=d;this.at=new Map(d.pos.map((p,i)=>[p[0],i]))}
 node(fen){const i=this.at.get(epd(fen));if(i===undefined)return null;const p=this.d.pos[i];return{i,fen:p[0]+' 0 1',name:p[1]>=0?this.d.names[p[1]][1]:null,eco:p[1]>=0?this.d.names[p[1]][0]:null,cp:p[2],pv:p[4].split(' ').filter(Boolean),kids:p[3].map(([uci,san,to,w])=>({uci,san,to,w,cp:this.d.pos[to][2]}))}}
 has=fen=>this.at.has(epd(fen));
 cost(node,kid,c){return Math.max(0,(c==='w'?1:-1)*(node.cp-kid.cp))}
 best(fen){const n=this.node(fen);if(!n)return null;const c=fen.split(' ')[1];const k=n.kids.filter(k=>this.cost(n,k,c)<=SOUND).sort((a,b)=>b.w-a.w)[0];if(k)return{uci:k.uci,san:k.san};const m=n.pv[0]&&play(n.fen,n.pv[0]);return m?{uci:n.pv[0],san:m.san}:null}
 // One walk per game: opening name and the first move where YOU left the book.
 walk(game){let fen=game.start||START,name=null,eco=null,leave=null,open=true;const g=new Chess(fen);
  for(let i=0;i<Math.min(game.moves.length,40);i++){const n=this.node(fen);if(!n&&!name&&i>8)break;const u=game.moves[i],m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}),nx=this.node(m.after);
   if(nx?.name){name=nx.name;eco=nx.eco}
   if(open&&n?.kids.length){const k=n.kids.find(k=>k.uci===u),bad=k&&this.cost(n,k,m.color)>BADLY;if(!nx||bad){open=false;if(m.color===game.you)leave={ply:i,fen,epd:epd(fen),san:m.san,uci:u}}}else if(!nx)open=false;
   if(!nx&&!open&&i>16)break;fen=m.after}
  return{name:name||'Unusual opening',eco,family:(name||'Unusual opening').split(':')[0],leave}}
 // prefix: moves (space-joined) to a position you keep getting wrong; its lines come first.
 lines(family,c,prefix){const L=this.d.lines.map(([n,u])=>({name:this.d.names[n][1],eco:this.d.names[n][0],uci:u.split(' ')})).filter(l=>l.name.split(':')[0]===family||prefix&&l.uci.join(' ').startsWith(prefix+' '));
  const keys=L.map(l=>l.uci.join(' '));const out=[];
  for(const[i,l]of L.entries()){if(keys.some((k,j)=>j!==i&&k.startsWith(keys[i]+' ')))continue;let fen=START,ok=true,w=0,fens=[fen];
   for(const u of l.uci){const n=this.node(fen),k=n.kids.find(k=>k.uci===u);if(fen.split(' ')[1]===c&&this.cost(n,k,c)>SOUND){ok=false;break}const x=this.cost(n,k,fen.split(' ')[1]);if(fens.length<=8)w+=Math.log(1+k.w);if(fen.split(' ')[1]!==c)w-=x/50;fen=play(fen,u).after;fens.push(fen)}
   if(!ok)continue;const named=l.uci.length,uci=l.uci.slice();for(const u of this.node(fen).pv.slice(0,5)){if(uci.length>=10&&(uci.length%2===1)===(c==='w'))break;const m=play(fen,u);if(!m)break;uci.push(u);fen=m.after;fens.push(fen)}
   if((uci.length%2===1)!==(c==='w')){uci.pop();fens.pop()}
   if(uci.filter((_,i)=>(i%2===0)===(c==='w')).length<3)continue;
   out.push({id:`line:${c}:${uci.join('')}`,name:l.name,short:l.name.includes(':')?l.name.split(': ').slice(1).join(': '):'Main line',eco:l.eco,uci,fens,named,w:w+(prefix&&uci.join(' ').startsWith(prefix+' ')?100:0)})}
  const seen=new Set();return out.filter(l=>!seen.has(l.id)&&seen.add(l.id)).sort((a,b)=>b.w-a.w)}}
let book;export const loadBook=()=>book??=fetch('data/book.json').then(r=>r.json()).then(d=>new Book(d));
export function summary(games,walks){const G=new Map();for(const g of games){if(!g.you||g.start)continue;const w=walks.get(g.id),k=g.you+'|'+w.family;let o=G.get(k);if(!o)G.set(k,o={key:k,family:w.family,color:g.you,games:[],w:0,d:0,l:0,left:0,spots:new Map()});
  o.games.push(g);const r=g.result==='1/2-1/2'?'d':(g.result==='1-0')===(g.you==='w')?'w':'l';if(g.result!=='*')o[r]++;
  if(w.leave){o.left++;const s=o.spots.get(w.leave.epd)||{fen:w.leave.fen,ply:w.leave.ply,prefix:g.moves.slice(0,w.leave.ply).join(' '),n:0,moves:{},games:[]};s.n++;s.moves[w.leave.uci]=(s.moves[w.leave.uci]||0)+1;s.games.push(g.id);o.spots.set(w.leave.epd,s)}}
 return[...G.values()].map(o=>({...o,spot:[...o.spots.values()].sort((a,b)=>b.n-a.n||a.ply-b.ply)[0]||null})).sort((a,b)=>b.left-a.left||b.games.length-a.games.length)}
