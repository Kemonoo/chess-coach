// Everything stays in this browser: IndexedDB for games and analysis, localStorage for settings.
let db;const open=()=>db??=new Promise((r,j)=>{const q=indexedDB.open('chess-coach',1);q.onupgradeneeded=()=>{for(const s of['games','analysis','cards'])q.result.createObjectStore(s,{keyPath:'id'})};q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const tx=async(s,mode,f)=>{const d=await open();return new Promise((r,j)=>{const t=d.transaction(s,mode),q=f(t.objectStore(s));t.oncomplete=()=>r(q?.result);t.onerror=()=>j(t.error)})};
export const all=s=>tx(s,'readonly',o=>o.getAll());
export const get=(s,id)=>tx(s,'readonly',o=>o.get(id));
export const put=(s,...v)=>tx(s,'readwrite',o=>{for(const x of v)o.put(x)});
export const clear=s=>tx(s,'readwrite',o=>o.clear());
const DEF={site:'chesscom',user:'',keep:100,review:15,depth:14,engines:Math.max(1,Math.min(6,Math.floor((navigator.hardwareConcurrency||2)/2))),theme:'auto',token:'',volume:80,band:'auto',puzzle:0,paused:false,done:{}};
export const cfg={...DEF,...JSON.parse(localStorage.getItem('cc')||'{}')};
export const save=(o={})=>{Object.assign(cfg,o);localStorage.setItem('cc',JSON.stringify(cfg))};
export async function backup(){const{token,...rest}=cfg;return JSON.stringify({app:'chess-coach',cfg:rest,games:await all('games'),analysis:await all('analysis'),cards:await all('cards')})}
export async function restore(text){const o=JSON.parse(text);if(o.app!=='chess-coach'||!Array.isArray(o.games))throw Error('That file is not a Chess Coach backup.');for(const s of['games','analysis','cards'])await put(s,...(o[s]||[]));save(Object.fromEntries(Object.entries(o.cfg||{}).filter(([k])=>k in DEF)))}
// Spaced repetition: a miss comes back tomorrow, a success waits longer each time.
const WAIT=[1,3,7,16,35,90],DAY=864e5;
export const today=()=>new Date().toLocaleDateString('en-CA');
export function grade(card,ok,now=Date.now()){const box=ok?Math.min((card?.box??-1)+1,5):-1;return{...card,box,seen:(card?.seen||0)+1,due:now+DAY*(ok?WAIT[box]:1)-DAY/3}}
