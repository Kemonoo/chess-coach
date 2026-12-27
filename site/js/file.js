// Optional: a file on your computer that updates itself. In a Google Drive or OneDrive folder it is a backup that follows you to other computers.
import {$,esc,when} from './ui.js';import {backup,merge,onChange} from './store.js';
export const can='showSaveFilePicker'in window;
const db=()=>new Promise((r,j)=>{const q=indexedDB.open('chess-coach-file',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const kv=async(mode,f)=>{const d=await db();try{return await new Promise((r,j)=>{const t=d.transaction('kv',mode),q=f(t.objectStore('kv'));t.oncomplete=()=>r(q.result);t.onerror=()=>j(t.error)})}finally{d.close()}};
export const st={h:null,ok:false,at:0,err:''};const subs=new Set(),tell=()=>subs.forEach(f=>f());let heard=()=>{},tm,busy=null,again=false,seen=0;
export const onMerge=f=>heard=f;
const me=()=>{let d=localStorage.getItem('cc-device');if(!d){d=Math.random().toString(36).slice(2);localStorage.setItem('cc-device',d)}return d};
// Another computer may have written the file since: take its news in before writing ours.
async function pull(){const t=await(await st.h.getFile()).text();if(!t.trim())return;let o;try{o=JSON.parse(t)}catch{throw Error('The file is damaged or half copied, so it was left alone.')}if(o.app!=='chess-coach')throw Error('That file is not a Chess Coach file, so it was left alone.');
 if(o.device!==me()&&o.saved>seen){seen=o.saved;const r=await merge(o);heard(r.cards);return r}}
async function push(){const o=JSON.parse(await backup());const w=await st.h.createWritable();await w.write(JSON.stringify({...o,device:me(),saved:Date.now()}));await w.close();st.at=Date.now()}
export async function sync(){clearTimeout(tm);tm=0;if(!st.ok)return;if(busy){again=true;return busy}busy=(async()=>{try{await pull();await push();st.err=''}catch(e){console.error(e);st.err=e.name==='NotFoundError'?'The file was moved or deleted.':e.name==='NotAllowedError'?'The browser no longer allows writing to the file.':e.message;if(e.name==='NotAllowedError')st.ok=false}finally{clearTimeout(tm);tm=0;busy=null;tell();if(again){again=false;later()}}})();return busy}
const later=()=>{if(st.ok&&!tm&&!busy)tm=setTimeout(sync,8000)};onChange(later);
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&tm)sync()});
export async function start(){if(!can)return;try{st.h=await kv('readonly',o=>o.get('h'))||null;if(st.h&&await st.h.queryPermission({mode:'readwrite'})==='granted'){st.ok=true;await pull();later()}}catch(e){console.error(e);st.err=e.message}}
export async function link(existing){const types=[{description:'Chess Coach file',accept:{'application/json':['.json']}}];let h;try{h=existing?(await showOpenFilePicker({types}))[0]:await showSaveFilePicker({suggestedName:'chess-coach.json',types})}catch(e){if(e.name==='AbortError')return;throw e}
 if(existing&&await h.requestPermission({mode:'readwrite'})!=='granted')return;st.h=h;st.err='';seen=0;st.ok=true;await sync();if(st.err){const e=st.err;st.h=null;st.ok=false;st.err=e;return tell()}await kv('readwrite',o=>o.put(h,'h'));tell();if(existing)location.reload()}
export async function resume(){if(st.h&&await st.h.requestPermission({mode:'readwrite'})==='granted'){st.ok=true;await sync()}}
export async function forget(){clearTimeout(tm);tm=0;st.h=null;st.ok=false;st.at=0;st.err='';if(can)await kv('readwrite',o=>o.delete('h'));tell()}
// One plain line about where the progress is.
export const where=()=>st.ok&&!st.err?`Saved in this browser and in ${st.h.name}.`:st.h?`Saved in this browser. ${st.h.name} is not being updated.`:'Saved in this browser.';
export function fileBox(el){const draw=()=>{if(!el.isConnected){subs.delete(draw);return}
 el.innerHTML=!can?'<p class="mu">A file that updates itself only works in Chrome and Edge on a computer. Here, save a copy now and then.</p>':st.h?`<p><b>${esc(st.h.name)}</b> ${st.ok&&!st.err?`updates itself${st.at?`, last ${when(st.at)} at ${new Date(st.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}`:''}.`:'is paused. The browser asks again after a restart.'}</p><div class="r wrap">${st.ok?'<button type="button" class="btn small" data-f="now">Update now</button>':'<button type="button" class="btn small go" data-f="on">Turn it back on</button>'}<button type="button" class="btn small" data-f="off">Stop using this file</button></div>`:'<p class="mu">Keep a file that updates itself. Put it in your Google Drive or OneDrive folder and use the same file on your other computers.</p><div class="r wrap"><button type="button" class="btn small" data-f="new">Create the file</button><button type="button" class="btn small" data-f="old">Use a file I already have</button></div>';
 if(st.err)el.insertAdjacentHTML('beforeend',`<p class="err">${esc(st.err)}</p>`)};
 el.onclick=async e=>{const f=e.target.dataset.f;if(!f)return;e.target.disabled=true;try{await({now:sync,on:resume,off:forget,new:()=>link(false),old:()=>link(true)})[f]()}catch(x){st.err=x.message}draw()};subs.add(draw);draw()}
