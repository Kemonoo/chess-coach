// Move labels, accuracy and coach comments.
import {VAL,NAME,other,sacrifice,tactic,threat,describe,play,parse,see} from './tactics.js';
export const LABEL={brilliant:['!!','Brilliant','A sound sacrifice'],great:['!','Great','The only good move'],best:['★','Best','The engine\'s choice'],good:['✓','Good','Costs almost nothing'],tricky:['!?','Tricky','Not best, but sets a real problem'],book:['B','Book','A known opening move'],inaccuracy:['?!','Inaccuracy','Costs a little'],mistake:['?','Mistake','Costs a lot'],miss:['×','Miss','Lets the opponent\'s error go'],blunder:['??','Blunder','Costs the game or close to it']};
export const BAD=['inaccuracy','mistake','miss','blunder'];
export const win=cp=>100/(1+Math.exp(-0.00368208*Math.max(-1500,Math.min(1500,cp))));
export const fmt=e=>e.mate?(e.mate>0?'M':'-M')+Math.abs(e.mate):Math.abs(e.cp)>=9999?(e.cp>0?'1-0':'0-1'):(e.cp>0?'+':e.cp<0?'-':'')+(Math.abs(e.cp)/100).toFixed(1);
const uci=m=>m.from+m.to+(m.promotion||'');
// moves: chess.js verbose moves. evals: one per position, moves.length+1. isBook(fen) says if a position is in the book.
export function judge(moves,evals,isBook=()=>false){
 let inBook=true;const out=[];
 moves.forEach((m,i)=>{const w=m.color==='w',s=w?1:-1,E=evals[i],F=evals[i+1],pov=c=>w?win(c):100-win(c);
  const p0=pov(E.cp),p1=pov(F.cp),isBest=E.pv[0]===uci(m),only=E.cp2===null,p2=only?null:pov(E.cp2);
  const loss=isBest?0:Math.max(0,p0-p1),prev=out[i-1];inBook=inBook&&isBook(m.after);
  const recapture=i>0&&m.captured&&moves[i-1].captured&&moves[i-1].to===m.to;
  let k,sac=null,thr=null;
  if(inBook&&loss<10)k='book';
  else{
   k=isBest?'best':loss<5?'good':loss<10?'inaccuracy':loss<20?'mistake':'blunder';
   if(loss>=10&&prev&&prev.loss>=10&&p1>=40)k='miss';
   if(loss<2&&!only&&p1>=45&&p2<90&&(sac=sacrifice(m)))k='brilliant';
   else if(isBest&&!only&&p0-p2>=20&&p1>=30&&!recapture&&!(m.captured&&VAL[m.captured]>=3&&!see(parse(m.after),(m.to.charCodeAt(0)-97)+8*(m.to[1]-1),other(m.color))&&VAL[m.captured]>=VAL[m.piece]))k='great';
   else if(!isBest&&loss>=2&&loss<10&&p1>=30&&!recapture){const bm=play(m.before,E.pv[0]||'');sac=sacrifice(m);thr=threat(m);
    if((sac||thr)&&!(bm&&(sacrifice(bm)||threat(bm))))k='tricky';else sac=thr=null}}
  const mine=s*E.mate,after=s*F.mate;let missed=null;
  const lostMate=mine>0&&mine<=5&&!(after>0)&&!m.san.endsWith('#');
  if(lostMate)missed='mate';else if(loss>=10&&!isBest)missed=tactic(m.before,E.pv,mine)?.type||null;
  out.push({i,k,loss,p0,p1,missed,sac:sac&&{piece:sac.piece,sq:sac.sq,san:sac.reply.san},thr:thr?.text||null,acc:Math.max(0,Math.min(100,103.1668*Math.exp(-0.04354*loss)-3.1669))})});
 return out}
// Game accuracy the way Lichess describes it: moves in sharp moments weigh more.
export function accuracy(J,evals,color){const n=J.length;if(n<2)return null;const W=evals.map(e=>win(e.cp)),size=Math.max(2,Math.min(8,Math.floor(n/10)));
 let a=0,b=0,h=0,c=0;J.forEach((j,i)=>{if((i%2?'b':'w')!==color)return;const st=Math.max(0,Math.min(i+1-size+1,W.length-size)),x=W.slice(st,st+size),mu=x.reduce((p,q)=>p+q,0)/x.length;
  const wt=Math.max(.5,Math.min(12,Math.sqrt(x.reduce((p,q)=>p+(q-mu)**2,0)/x.length)));a+=wt*j.acc;b+=wt;h+=1/Math.max(1,j.acc);c++});
 return c?(a/b+c/h)/2:null}
export function keyMoments(J,n=5){const sc=j=>j.k==='brilliant'?200:j.k==='great'?45+(j.p0>90?-25:0):BAD.includes(j.k)&&j.loss>=5?j.loss*2:j.k==='tricky'?12:0;
 return J.map(j=>[sc(j),j.i]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]).slice(0,n).map(x=>x[1]).sort((a,b)=>a-b)}
const band=p=>p>=85?'winning':p>=62?'better':p>38?'even':p>15?'worse':'losing';
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
// Coach comment. you: 'w', 'b' or null.
export function comment(moves,evals,J,i,you,openingName){
 const m=moves[i],j=J[i],E=evals[i],F=evals[i+1],s=m.color==='w'?1:-1,mine=m.color===you,side=m.color==='w'?'White':'Black',opp=you?(mine?'your opponent':'you'):(m.color==='w'?'Black':'White');
 const bm=E.pv[0]&&play(m.before,E.pv[0]),second=E.pv2[0]&&play(m.before,E.pv2[0]),own=describe(m),L=LABEL[j.k];
 const does=own?`It ${own}.`:'',prev=moves[i-1],back=m.captured&&prev?.captured&&prev.to===m.to,tac=back?null:tactic(m.before,E.pv,s*E.mate);
 const pov=e=>fmt({cp:e.cp,mate:e.mate});
 const secondSays=second?`The next best move, ${second.san}, gives ${pov({cp:E.cp2,mate:E.mate2})}.`:'';
 let title=`${m.san} is ${({brilliant:'brilliant',great:'a great move',best:'the best move',good:'good',tricky:'tricky',book:'a book move',inaccuracy:'an inaccuracy',mistake:'a mistake',miss:'a miss',blunder:'a blunder'})[j.k]}`,t=[];
 if(m.san.endsWith('#')){return{title:`${m.san} is checkmate`,text:'The game ends here.'}}
 if(j.k==='book')t=[openingName?openingName+'.':'',does];
 else if(j.k==='brilliant'){const r=F.pv[0]&&play(m.after,F.pv[0]),n=r&&F.pv[1]&&play(r.after,F.pv[1]);
  t=[`It offers the ${j.sac.piece} on ${j.sac.sq}.`,r&&r.to===j.sac.sq&&r.captured?(n?`After ${r.san}, ${n.san} ${describe(n)||'keeps the attack going'}.`:''):r?`The engine would not even take it and plays ${r.san}.`:'',secondSays]}
 else if(j.k==='great')t=[does,'It is the only move that keeps the position this good.',secondSays];
 else if(j.k==='best')t=[E.cp2===null?'It was the only legal move.':tac?`It ${tac.text}.`:does];
 else if(j.k==='good')t=[does,bm&&j.loss>=2?`${bm.san} was slightly better.`:''];
 else if(j.k==='tricky')t=[`The engine prefers ${bm?.san}, but this ${j.sac?`offers the ${j.sac.piece} on ${j.sac.sq}`:j.thr}.`,`It is easy for ${opp} to go wrong here.`];
 else{const reply=F.pv[0]&&play(m.after,F.pv[0]),rt=reply&&tactic(m.after,F.pv,-s*F.mate),bt=bm&&tactic(m.before,E.pv,s*E.mate),again=m.captured&&reply?.to===m.to&&reply.captured&&!(s*F.mate<0),price=again?VAL[m.piece]-VAL[m.captured]:0;
  if(j.k==='miss')t.push(`${cap(opp==='you'?'your':opp==='your opponent'?"your opponent's":opp+"'s")} last move was an error, and this lets it go.`);
  if(price>=2)t.push(`It gives up the ${NAME[m.piece]} for a ${NAME[m.captured]}: ${reply.san} takes back.`);
  else if(rt&&!again)t.push(`It allows ${reply.san}, which ${rt.text}.`);
  else if(band(j.p0)!==band(j.p1))t.push(`The position goes from ${band(j.p0)} to ${band(j.p1)} for ${mine?'you':side}.`);
  else t.push(`It costs about ${Math.abs((E.cp-F.cp)/100).toFixed(1)} pawns.`);
  if(bm){const d=bt?.text||describe(bm);t.push(`Better was ${bm.san}${d?`: it ${d}`:''}.`)}}
 return{title,text:[...new Set(t.filter(Boolean))].join(' ')}}
