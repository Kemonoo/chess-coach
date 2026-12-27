// Why a move is good: what it does now, and what it threatens if the other side does nothing.
import {Chess} from '../vendor/chess.js';import {VAL,NAME,parse,play,line,pass,attacksFrom,tactic,describe,lineGain,other} from './tactics.js';import {win} from './judge.js';
const sqi=s=>s.charCodeAt(0)-97+8*(s[1]-1),sqn=i=>'abcdefgh'[i&7]+((i>>3)+1);
const list=a=>a.length<2?a[0]||'':a.slice(0,-1).join(', ')+' and '+a.at(-1);
// Squares a piece slides over from a to b, b included.
const path=(a,b)=>{const i=sqi(a),j=sqi(b),dx=(j&7)-(i&7),dy=(j>>3)-(i>>3),n=Math.max(Math.abs(dx),Math.abs(dy));if(dx&&dy&&Math.abs(dx)!==Math.abs(dy))return[b];return Array.from({length:n},(_,k)=>sqn(i+(k+1)*(Math.sign(dx)+8*Math.sign(dy))))};
// A piece attacked by the piece on `to` that hides something worth more behind it, and that the line really wins.
function pin(m,ms){const A=parse(m.after),to=sqi(m.to),op=other(m.color);if(m.captured||!'brq'.includes(A[to].t))return null;
 for(const j of attacksFrom(A,to)){const p=A[j];if(p?.c!==op||p.t==='k'||p.t==='p'||!ms.some((x,i)=>i&&i%2===0&&x.to===sqn(j)))continue;
  const dx=Math.sign((j&7)-(to&7)),dy=Math.sign((j>>3)-(to>>3));let f=(j&7)+dx,r=(j>>3)+dy;while(f>=0&&f<8&&r>=0&&r<8&&!A[r*8+f]){f+=dx;r+=dy}
  const k=f>=0&&f<8&&r>=0&&r<8?A[r*8+f]:null;if(k?.c===op&&VAL[k.t]>VAL[p.t])return{ring:sqn(j),beam:[m.to,sqn(r*8+f)],text:`pins the ${NAME[p.t]} to the ${NAME[k.t]}`}}
 return null}
// R: the position after the move. P: the same position with the other side's turn skipped (null after a check). Both scored from White's side.
export function why(m,R,P){const s=m.color==='w'?1:-1,q=pass(m.after),pov=c=>s>0?win(c):100-win(c),out={m,threat:null,text:''};
 if(q&&P?.pv.length){const mate=s*P.mate>0&&!(s*R.mate>0)?s*P.mate:0,ms=line(q,P.pv,7),T=ms[0];
  if(T&&(mate||!(s*R.mate>0)&&s*(P.cp-R.cp)>=150&&pov(P.cp)-pov(R.cp)>=6)){// Only something concrete counts: T takes it, or T attacks it and the next move takes it.
   const n=ms[2],A=parse(T.after),hit=T.captured?T:n?.captured&&attacksFrom(A,sqi(T.to)).includes(sqi(n.to))?n:null,king=mate?new Chess(T.after).findPiece({type:'k',color:other(m.color)})[0]:null;
   const t=mate?{ring:king,text:mate===1?'is checkmate':`forces mate in ${mate}`}:pin(T,ms)||hit&&lineGain(ms)>=1&&{ring:hit.to,text:tactic(q,P.pv,0)?.text||describe(T)||'makes the position much better'};
   if(t)out.threat={m:T,u:T.from+T.to,ring:t.ring||null,beam:t.beam||null,text:t.text,ghost:{sq:m.to,role:NAME[m.promotion||m.piece],color:m.color==='w'?'white':'black'}}}}
 const T=out.threat?.m,r=[];if(new Chess(m.before).inCheck())r.push('gets out of check');
 if(T&&T.from!==m.to&&T.piece!=='n'&&path(T.from,T.to).includes(m.from))r.push(`clears ${m.from} for the ${NAME[T.piece]}`);
 const d=describe(m);if(d&&r.length<2)r.push(d);out.text=list(r);return out}
export const afterPass=m=>pass(m.after);
