// The coach's thinking, without any screen: what costs you games, and what to train today.
import {tactic,attackers,parse} from './tactics.js';
// Each weak spot: its name, the exercise that trains it, and one thing to do in the next game.
export const SKILLS={
 hang:{name:'Hanging pieces',type:'safe',tip:'Before you let go of a piece, ask: what can take it there? And what did it protect before it moved?'},
 tactic:{name:'Missed tactics',type:'puz',tip:'On every move, first look at the checks and captures. For both sides.'},
 opening:{name:'Openings',type:'line',tip:'When an opponent does something you did not learn, ask what it attacks before you go on with your plan.'},
 win:{name:'Letting wins slip',type:'win',tip:'When you are ahead, trade pieces and stop their threats first. You do not need anything brilliant.'},
 clock:{name:'Time trouble',type:'quick',tip:'Spend your time in the middle of the game, but keep a tenth of it for the end.'},
 other:{name:'Other mistakes',type:'due',tip:'Before each move, ask what your opponent wants to do next.'}};
export const low=(g,i)=>!!g.base&&g.clk?.[i]!=null&&g.clk[i]<Math.max(10,g.base*.1);
// Sorts each of your real mistakes under the weak spot it belongs to. mv: the game's moves, a: its review.
export function slips(g,a,mv){const out=[];a.J.forEach((j,i)=>{const m=mv[i];if(!m||m.color!==g.you||j.loss<10)return;const s=m.color==='w'?-1:1,F=a.evals[i+1],t=F?.pv.length?tactic(m.after,F.pv,s*(F.mate||0)):null;
  const k=low(g,i)?'clock':t?.type==='hanging'?'hang':j.missed||t?'tactic':j.p0>=80&&j.p1<70?'win':i<20?'opening':'other';out.push({i,k,loss:j.loss,theme:j.missed||t?.type||null})});return out}
// list: [{g,a,mv}] newest first.
export function diagnose(list){const zero=()=>Object.fromEntries(Object.keys(SKILLS).map(k=>[k,0])),d={n:list.length,loss:zero(),count:zero(),games:zero(),themes:{},hangAt:[],ahead:0,slipped:0,timed:0};
 for(const{g,a,mv}of list){const S=slips(g,a,mv);for(const s of S){d.loss[s.k]+=s.loss;d.count[s.k]++;if(s.k==='hang')d.hangAt.push((s.i>>1)+1);if(s.k==='tactic'&&s.theme)d.themes[s.theme]=(d.themes[s.theme]||0)+1}
  for(const k of new Set(S.map(s=>s.k)))d.games[k]++;if(g.clk?.length)d.timed++;
  if(a.J.some((j,i)=>mv[i]?.color===g.you&&j.p0>=85)){d.ahead++;if(g.result!==(g.you==='w'?'1-0':'0-1'))d.slipped++}}
 const all=Object.values(d.loss).reduce((x,y)=>x+y,0);d.share=Object.fromEntries(Object.entries(d.loss).map(([k,v])=>[k,all?v/all:0]));d.hangAt.sort((x,y)=>x-y);
 d.order=Object.keys(SKILLS).sort((x,y)=>(x==='other')-(y==='other')||d.loss[y]-d.loss[x]);d.top=all?d.order[0]:null;return d}
// Minutes one item takes, and the fewest and most that make sense in one go. These are estimates.
export const COST={due:.6,safe:.4,puz:.7,quick:.4,line:2.5,win:3};const MIN={safe:3,puz:2,quick:4,line:1,win:1},MAX={safe:10,puz:10,quick:12,line:1,win:1};
const START={hang:.3,tactic:.3,opening:.2,win:.12,clock:.08};
// Builds one training. have: how many of each exercise there is material for; rest: days since each weak spot was trained.
export function plan(minutes,d,have,rest={},themes=[]){let left=minutes;const steps=[],nd=Math.min(have.due||0,minutes>=20?4:minutes>=10?2:1);if(nd){steps.push({type:'due',n:nd});left-=nd*COST.due}
 const W=Object.keys(START).map(k=>({k,type:SKILLS[k].type,w:(.7*(d?.share[k]||0)+.3*START[k])*(1+.3*Math.min(5,rest[k]??5))})).filter(x=>(have[x.type]||0)>=1).sort((a,b)=>b.w-a.w);
 // Long trainings get a second theme and a second line, not ever longer blocks.
 if(minutes>=20)for(const[t,f]of[['puz',.6],['line',.5]]){const x=W.find(x=>x.type===t);if(x&&(t!=='line'||have.line>1)&&(t!=='puz'||themes.length>1))W.push({...x,w:x.w*f,second:true})}
 const pick=[];for(const x of W){const n=Math.min(MIN[x.type],have[x.type]),c=n*COST[x.type];if(c<=left+.3){pick.push({...x,n});left-=c}}
 // Hand out what is left, one item at a time, to whoever is furthest below their share.
 for(;;){const x=pick.filter(x=>x.n<Math.min(MAX[x.type],have[x.type])&&COST[x.type]<=left+.1).sort((a,b)=>a.n*COST[a.type]/a.w-b.n*COST[b.type]/b.w)[0];if(!x)break;x.n++;left-=COST[x.type]}
 for(const x of pick)steps.push({type:x.type,n:x.n,...(x.type==='puz'?{theme:themes[x.second?1:0]||'fork'}:{})});return steps}
export const minutesOf=s=>(s.n-(s.res?.length||0))*COST[s.type];
// Positions for "Is it safe?": moves that dropped a piece, and moves that look risky but are fine. Both players' moves count.
export function safeItems(list){const bad=[],good=[];for(const{g,a,mv}of list)a.J.forEach((j,i)=>{const m=mv[i],F=a.evals[i+1];if(!m||i<6||m.san.includes('#'))return;const mine=m.color===g.you,at={id:'safe:'+m.before.split(' ').slice(0,4).join(' ')+m.from+m.to,g,i,m,mine,e:a.evals[i],next:F};
  if(j.loss>=12&&F?.pv.length&&tactic(m.after,F.pv,(m.color==='w'?-1:1)*(F.mate||0))?.type==='hanging')bad.push({...at,safe:false});
  else if(j.loss<3&&m.piece!=='p'&&m.piece!=='k'&&!m.captured&&attackers(parse(m.after),m.to.charCodeAt(0)-97+8*(m.to[1]-1),m.color==='w'?'b':'w').length)good.push({...at,safe:true})});
 return{bad,good}}
// Won positions you did not win, or let slip on the way.
export function winItems(list){const o=[];for(const{g,a,mv}of list){const won=g.result===(g.you==='w'?'1-0':'0-1');let best=null;a.J.forEach((j,i)=>{const m=mv[i];if(!m||m.color!==g.you||j.p0<85||Math.abs(a.evals[i].cp)>=9000)return;if(j.loss>=15&&(!best||j.loss>best.loss)||!best&&!won)best={id:'win:'+m.before.split(' ').slice(0,4).join(' '),fen:m.before,c:g.you,g,i,loss:j.loss,p:j.p0}});if(best)o.push(best)}return o}
export const BASICS=[['Two rooks against a bare king','4k3/8/8/8/8/8/8/R3K2R w - - 0 1'],['Queen against a bare king','8/8/8/4k3/8/8/8/3QK3 w - - 0 1'],['Rook against a bare king','8/8/8/4k3/8/8/8/R3K3 w - - 0 1']].map(([name,fen])=>({id:'win:'+name,name,fen,c:'w'}));
// How fast ratings move. Guesses from what players report, not a study.
export const PACE={likely:40,ambitious:90},MONTH=30.44*864e5;
export function outlook(now,target,months){const need=Math.max(0,target-now),a=need/Math.max(.25,months);return{need,month:a,week:a/4.35,kind:a<=PACE.likely*1.15?'fine':a<=PACE.ambitious*1.1?'hard':'dream',likely:Math.max(1,Math.ceil(need/PACE.likely)),ambitious:Math.max(1,Math.ceil(need/PACE.ambitious))}}
// The newer half of the reviewed games against the older half.
export function compare(list){const h=Math.floor(list.length/2);if(h<6)return null;const a=diagnose(list.slice(0,h)),b=diagnose(list.slice(h,2*h));return{h,now:a,was:b}}
