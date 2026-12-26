// Board reading: exchanges, tactics, and what a move does, in words.
import {Chess} from '../vendor/chess.js';
export const VAL={p:1,n:3,b:3,r:5,q:9,k:100};
export const NAME={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const sqi=s=>s.charCodeAt(0)-97+8*(s[1]-1), sqn=i=>'abcdefgh'[i&7]+((i>>3)+1);
export const other=c=>c==='w'?'b':'w';
export function parse(fen){const b=Array(64).fill(null);let r=7,f=0;for(const c of fen.split(' ')[0]){if(c==='/'){r--;f=0}else if(c>='1'&&c<='8')f+=+c;else{b[r*8+f]={c:c<'a'?'w':'b',t:c.toLowerCase()};f++}}return b}
const N=[[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]],D=[[1,1],[1,-1],[-1,1],[-1,-1]],O=[[1,0],[-1,0],[0,1],[0,-1]];
const DIR={b:D,r:O,q:[...D,...O]};
const step=(i,[x,y])=>{const f=(i&7)+x,r=(i>>3)+y;return f<0||f>7||r<0||r>7?-1:r*8+f};
export function attacksFrom(b,i){const p=b[i],o=[];if(!p)return o;
 if(p.t==='p'){for(const x of[-1,1]){const j=step(i,[x,p.c==='w'?1:-1]);if(j>=0)o.push(j)}}
 else if(p.t==='n'||p.t==='k'){for(const d of p.t==='n'?N:DIR.q){const j=step(i,d);if(j>=0)o.push(j)}}
 else for(const d of DIR[p.t]){let j=step(i,d);while(j>=0){o.push(j);if(b[j])break;j=step(j,d)}}
 return o}
export function attackers(b,sq,c){const o=[];for(let i=0;i<64;i++)if(b[i]?.c===c&&attacksFrom(b,i).includes(sq))o.push(i);return o}
// What `side` wins by capturing on sq, both sides recapturing with the cheapest piece.
export function see(b,sq,side){const a=attackers(b,sq,side).sort((x,y)=>VAL[b[x].t]-VAL[b[y].t]);if(!a.length||!b[sq])return 0;
 const n=b.slice();n[sq]=b[a[0]];n[a[0]]=null;if(b[a[0]].t==='k'&&attackers(n,sq,other(side)).length)return 0;
 return Math.max(0,VAL[b[sq].t]-see(n,sq,other(side)))}
// Legal captures for the side to move, with their net gain.
export function captures(fen){const g=new Chess(fen);return g.moves({verbose:true}).filter(m=>m.captured).map(m=>({m,cap:VAL[m.captured],gain:VAL[m.captured]-see(parse(m.after),sqi(m.to),other(m.color))}))}
// The same position with the other side to move (null if that is not possible).
export function pass(fen){const p=fen.split(' ');p[1]=other(p[1]);p[3]='-';try{const g=new Chess(p.join(' '));const k=g.findPiece?g.findPiece({type:'k',color:other(p[1])})[0]:null;if(k&&g.isAttacked(k,p[1]))return null;return p.join(' ')}catch{return null}}
// A piece (not a pawn) offered for clearly less than it is worth.
export function sacrifice(m){if(m.promotion)return null;const q=pass(m.before),old=new Set(q?captures(q).filter(x=>x.gain>=2).map(x=>x.m.to):[]);const got=m.captured?VAL[m.captured]:0;
 const c=captures(m.after).filter(x=>x.cap>=3&&x.gain>=2&&x.cap-got>=2&&(x.m.to===m.to||!old.has(x.m.to))).sort((a,b)=>b.cap-a.cap)[0];
 return c?{piece:NAME[c.m.captured],sq:c.m.to,reply:c.m}:null}
// Is the piece on j pinned to its king or a more valuable piece? Returns what stands behind it.
function pinned(b,j){const p=b[j];if(!p||p.t==='k')return null;for(const d of DIR.q){let i=step(j,d);while(i>=0&&!b[i])i=step(i,d);if(i<0||b[i].c===p.c||!DIR[b[i].t]?.some(x=>x[0]===-d[0]&&x[1]===-d[1]))continue;
 let k=step(j,[-d[0],-d[1]]);while(k>=0&&!b[k])k=step(k,[-d[0],-d[1]]);if(k>=0&&b[k].c===p.c&&(b[k].t==='k'||VAL[b[k].t]>VAL[p.t]&&VAL[b[k].t]>VAL[b[i].t]))return b[k].t}return null}
const loose=(b,j,own)=>{const t=b[j];return t.t==='k'||VAL[t.t]>own||(VAL[t.t]>=3&&!attackers(b,j,t.c).length)};
const list=a=>a.length<2?a[0]:a.slice(0,-1).join(', ')+' and '+a.at(-1);
export function motif(m){
 const me=m.color,op=other(me),B=parse(m.before),A=parse(m.after),to=sqi(m.to),from=sqi(m.from),own=VAL[A[to].t];
 const reply=captures(m.after).filter(x=>x.m.to===m.to).reduce((a,x)=>Math.max(a,x.gain),0);
 const stuck=reply===0?attackers(A,to,op).find(j=>pinned(A,j)==='k'):undefined;if(stuck!==undefined)return{type:'pin',text:`uses the pin: the ${NAME[A[stuck].t]} cannot take back`};
 if(m.captured&&VAL[m.captured]-reply>=2){const free=!attackers(A,to,op).length;return{type:'hanging',text:free?`takes the undefended ${NAME[m.captured]}`:`wins the ${NAME[m.captured]}`}}
 const safe=reply-(m.captured?VAL[m.captured]:0)<2;
 if(safe){const t=attacksFrom(A,to).filter(j=>A[j]?.c===op&&A[j].t!=='p'&&loose(A,j,own));
  if(t.length>1)return{type:'fork',text:`forks the ${list(t.sort((x,y)=>VAL[A[y].t]-VAL[A[x].t]).map(j=>NAME[A[j].t]))}`}}
 if(safe){const j=attacksFrom(A,to).find(j=>A[j]?.c===op&&'nbrq'.includes(A[j].t)&&!attacksFrom(B,from).includes(j)&&pinned(A,j)&&pinned(B,j)&&see(A,j,me)>=2);if(j!==undefined)return{type:'pin',text:`attacks the pinned ${NAME[A[j].t]}`}}
 for(let i=0;i<64;i++)if(i!==to&&A[i]?.c===me&&'brq'.includes(A[i].t)){const was=B[i]?attacksFrom(B,i):[];
  const j=attacksFrom(A,i).find(j=>A[j]?.c===op&&A[j].t!=='p'&&!was.includes(j)&&loose(A,j,VAL[A[i].t])&&was.includes(from));
  if(j!==undefined)return{type:'discovered',text:`uncovers an attack on the ${NAME[A[j].t]}`}}
 if(safe&&'brq'.includes(A[to].t))for(const d of DIR[A[to].t]){let j=step(to,d);while(j>=0&&!A[j])j=step(j,d);if(j<0||A[j].c!==op)continue;let k=step(j,d);while(k>=0&&!A[k])k=step(k,d);if(k<0||A[k].c!==op)continue;
  const a=VAL[A[j].t],c=VAL[A[k].t];
  if(a>=3&&c>a&&c>own)return{type:'pin',text:`pins the ${NAME[A[j].t]} to the ${NAME[A[k].t]}`};
  if(a>c&&c>=3&&a>own)return{type:'skewer',text:`attacks the ${NAME[A[j].t]} with the ${NAME[A[k].t]} behind it`}}
 const g=new Chess(m.after);if(!g.inCheck()){const before=pass(m.before)?new Set(captures(m.before).filter(x=>x.gain>=2).map(x=>x.m.to)):new Set();
  for(let j=0;j<64;j++){const p=A[j];if(p?.c!==op||p.t==='k'||p.t==='p'||before.has(sqn(j))||see(A,j,me)<2)continue;
   const mv=g.moves({verbose:true,square:sqn(j)});
   if(mv.every(x=>see(parse(x.after),sqi(x.to),me)-(x.captured?VAL[x.captured]:0)>=2))return{type:'trapped',text:`traps the ${NAME[p.t]}`}}}
 return null}
export function play(fen,uci){const g=new Chess(fen);try{return g.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]})}catch{return null}}
export function line(fen,pv,n=6){const o=[];for(const u of pv.slice(0,n)){const m=play(fen,u);if(!m)break;o.push(m);fen=m.after}return o}
// Material the mover is up after its line, measured after an opponent's move.
export function lineGain(ms){let d=0,at=0;ms.forEach((m,i)=>{const v=(m.captured?VAL[m.captured]:0)+(m.promotion?VAL[m.promotion]-1:0);d+=i%2?-v:v;if(i%2||i===ms.length-1)at=d});return at}
// The tactic behind an engine line, or null when it does not win anything.
export function tactic(fen,pv,mate){const ms=line(fen,pv);if(!ms.length)return null;
 if(mate>0)return{type:'mate',text:mate===1?'is checkmate':`forces mate in ${mate}`};
 const t=motif(ms[0]);if(!t)return null;return t.type==='hanging'||lineGain(ms)>=2?t:null}
// A new threat: what the mover would win if the opponent passed.
export function threat(m){const p=pass(m.after);if(!p)return null;const g=new Chess(p);
 const mate=g.moves({verbose:true}).find(x=>x.san.endsWith('#'));if(mate)return{type:'mate',text:`threatens mate with ${mate.san}`};
 const t=motif(m);return t&&t.type!=='hanging'?t:null}
const CENTRE=['d4','e4','d5','e5'];
// Plain-words purpose of a move, at most two reasons.
export function describe(m){const o=[],me=m.color,op=other(me),B=parse(m.before),A=parse(m.after),to=sqi(m.to),own=VAL[A[to].t];
 if(m.san.endsWith('#'))return'is checkmate';
 if(m.san.startsWith('O-O'))return'castles: the king gets safe and a rook joins in';
 if(m.promotion)o.push(`promotes to a ${NAME[m.promotion]}`);
 if(m.captured)o.push(`takes the ${NAME[m.captured]}`);
 if(m.san.endsWith('+'))o.push('gives check');
 const t=attacksFrom(A,to),hit=t.filter(j=>A[j]?.c===op&&A[j].t!=='k'&&(VAL[A[j].t]>own||!attackers(A,j,op).length)).sort((x,y)=>VAL[A[y].t]-VAL[A[x].t])[0];
 if(hit!==undefined)o.push(`attacks the ${VAL[A[hit].t]>own?'':'undefended '}${NAME[A[hit].t]} on ${sqn(hit)}`);
 const save=t.find(j=>A[j]?.c===me&&A[j].t!=='k'&&see(B,j,op)>0&&see(A,j,op)<=0);if(save!==undefined)o.push(`defends the ${NAME[A[save].t]} on ${sqn(save)}`);
 if(m.piece==='p'){if(CENTRE.includes(m.to))o.push('takes space in the centre');else if(t.some(j=>CENTRE.includes(sqn(j))&&A[j]?.c===op))o.push('challenges the centre');
  if((m.from==='g2'||m.from==='g7'||m.from==='b2'||m.from==='b7')&&!m.captured&&Math.abs(m.to[1]-m.from[1])===1)o.push('makes room for a bishop on the long diagonal');
  else if(!o.length&&/^[de][27]$/.test(m.from))o.push('opens a path for a bishop')}
 else if((m.piece==='n'||m.piece==='b')&&m.from[1]===(me==='w'?'1':'8'))o.push(`brings a ${NAME[m.piece]} out`);
 else if(m.piece==='r'){let open=true;for(let r=0;r<8;r++)if(A[(to&7)+8*r]?.t==='p')open=false;if(open)o.push('puts the rook on an open file')}
 return list(o.slice(0,2))||''}
