// Works through games one at a time; an opened game jumps the line.
import {analyse} from './engine.js';import {judge} from './judge.js';import {loadBook} from './book.js';import {cfg,save,put,get} from './store.js';import {play} from './tactics.js';import {START} from './book.js';
export const VER=1;
export const expand=g=>{let f=g.start||START;const o=[];for(const u of g.moves){const m=play(f,u);o.push(m);f=m.after}return o};
export const fensOf=(g,mv)=>[g.start||START,...mv.map(m=>m.after)];
const wait=[],part=new Map(),subs=new Set();let job=null,msPer=0,err='';
export const done=new Map();// id -> {id,evals,J,depth}
export const onQueue=f=>{subs.add(f);return()=>subs.delete(f)};const say=x=>subs.forEach(f=>f(x));
export async function revive(a,g){if(a.v===VER)return a;const b=await loadBook(),mv=expand(g);return{...a,v:VER,J:judge(mv,a.evals,b.has)}}
export const state=()=>({job,wait:wait.length,paused:cfg.paused,err,left:msPer?Math.ceil(((job?job.total-job.at:0)+wait.reduce((a,g)=>a+g.moves.length+1,0))*msPer/1000):null});
export function add(games){for(const g of games)if(!done.has(g.id)&&job?.game.id!==g.id&&!wait.some(x=>x.id===g.id))wait.push(g);run()}
export function first(g){if(done.has(g.id)||job?.game.id===g.id&&!job.stop)return;const i=wait.findIndex(x=>x.id===g.id);if(i>=0)wait.splice(i,1);if(job&&!job.stop){wait.unshift(job.game);job.stop=true}wait.unshift(g);g.now=true;run()}
export function pauseAll(p){save({paused:p});if(p&&job)job.stop=true,wait.unshift(job.game);err='';run();say(state())}
export const retry=()=>{err='';run()};
export function drop(){wait.length=0;if(job)job.stop=true;part.clear();done.clear()}
let running=false;async function run(){if(running)return;running=true;try{while(wait.length&&(!cfg.paused||wait[0].now)){const g=wait.shift();if(done.has(g.id))continue;const mv=expand(g),F=fensOf(g,mv),ev=part.get(g.id)||[];part.set(g.id,ev);
  job={game:g,stop:false,at:ev.filter(Boolean).length,total:F.length};const me=job,t0=performance.now(),at0=job.at;say(state());
  const ok=await analyse(F,ev,{depth:cfg.depth,engines:cfg.engines,job,onStep:()=>{me.at++;const m=(performance.now()-t0)/(me.at-at0);msPer=msPer?msPer*.9+m*.1:m;say(state())}});
  if(ok){const b=await loadBook(),a={id:g.id,v:VER,depth:cfg.depth,evals:ev,J:judge(mv,ev,b.has)};done.set(g.id,a);part.delete(g.id);delete g.now;await put('analysis',a);job=null;say({...state(),finished:g.id})}job=null}}
 catch(e){err=e.message;console.error(e)}finally{running=false;job=null;say(state())}}
