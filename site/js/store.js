// Everything stays in this browser: IndexedDB for games and analysis, localStorage for settings.
let db;const open=()=>db??=new Promise((r,j)=>{const q=indexedDB.open('chess-coach',1);q.onupgradeneeded=()=>{for(const s of['games','analysis','cards'])q.result.createObjectStore(s,{keyPath:'id'})};q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const tx=async(s,mode,f)=>{const d=await open();return new Promise((r,j)=>{const t=d.transaction(s,mode),q=f(t.objectStore(s));t.oncomplete=()=>r(q?.result);t.onerror=()=>j(t.error)})};
export const all=s=>tx(s,'readonly',o=>o.getAll());
export const get=(s,id)=>tx(s,'readonly',o=>o.get(id));
// Anyone who keeps a copy elsewhere (file.js) hears about every change.
const subs=new Set();export const onChange=f=>subs.add(f);const told=()=>subs.forEach(f=>f());
export const put=async(s,...v)=>{const r=await tx(s,'readwrite',o=>{for(const x of v)o.put(x)});told();return r};
export const clear=s=>tx(s,'readwrite',o=>o.clear());
const DEF={site:'chesscom',user:'',keep:100,review:15,depth:14,engines:Math.max(1,Math.min(6,Math.floor((navigator.hardwareConcurrency||2)/2))),theme:'auto',token:'',volume:80,band:'auto',puzzle:0,paused:false,done:{},goal:null,minutes:10,log:[]};
export const cfg={...DEF,...JSON.parse(localStorage.getItem('cc')||'{}')};
export const save=(o={})=>{Object.assign(cfg,o);localStorage.setItem('cc',JSON.stringify(cfg));told()};
export async function backup(){const{token,...rest}=cfg;return JSON.stringify({app:'chess-coach',cfg:rest,games:await all('games'),analysis:await all('analysis'),cards:await all('cards')})}
export async function restore(text){const o=JSON.parse(text);if(o.app!=='chess-coach'||!Array.isArray(o.games))throw Error('That file is not a Chess Coach backup.');await merge(o);save(Object.fromEntries(Object.entries(o.cfg||{}).filter(([k])=>k in DEF&&!['goal','log'].includes(k))))}
// Adds what another copy knows without losing what this browser knows. Returns the cards that changed.
export async function merge(o){const have=new Map((await all('games')).map(g=>[g.id,g])),done=new Set((await all('analysis')).map(a=>a.id)),mine=new Map((await all('cards')).map(c=>[c.id,c]));
 const G=(o.games||[]).filter(g=>!have.has(g.id)||g.clk&&!have.get(g.id).clk),A=(o.analysis||[]).filter(a=>!done.has(a.id)),C=(o.cards||[]).filter(c=>{const m=mine.get(c.id);return!m||(c.seen||0)>(m.seen||0)});
 if(G.length)await put('games',...G);if(A.length)await put('analysis',...A);if(C.length)await put('cards',...C);
 const L=new Map(cfg.log.map(x=>[x.d,x]));for(const x of o.cfg?.log||[]){const m=L.get(x.d);if(!m||total(x)>total(m))L.set(x.d,x)}const c={log:[...L.values()].sort((a,b)=>a.d<b.d?-1:1)};
 if(o.cfg?.goal&&o.cfg.goal.at>(cfg.goal?.at||0))c.goal=o.cfg.goal;if(!cfg.user&&o.cfg?.user){c.user=o.cfg.user;c.site=o.cfg.site}if(!cfg.puzzle&&o.cfg?.puzzle)c.puzzle=o.cfg.puzzle;
 if(JSON.stringify(c.log)!==JSON.stringify(cfg.log)||Object.keys(c).length>1)save(c);return{games:G.length,analysis:A.length,cards:C}}
const total=x=>Object.values(x.s||{}).reduce((a,s)=>a+s[1],0);
// One line per day: how many exercises of each kind, and how many were right at the first try.
export function logDay(kind,ok,known){const d=today(),L=cfg.log.slice(-400),x=L.at(-1)?.d===d?L.pop():{d,s:{}};const s=x.s[kind]||[0,0];save({log:[...L,{...x,s:{...x.s,[kind]:[s[0]+(ok?1:0),s[1]+1]},known}]})}
// Spaced repetition: a miss comes back tomorrow, a success waits longer each time.
const WAIT=[1,3,7,16,35,90],DAY=864e5;
export const today=()=>new Date().toLocaleDateString('en-CA');
export function grade(card,ok,now=Date.now()){const box=ok?Math.min((card?.box??-1)+1,5):-1;return{...card,box,seen:(card?.seen||0)+1,due:now+DAY*(ok?WAIT[box]:1)-DAY/3}}
