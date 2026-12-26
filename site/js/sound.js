// Real wood knocks and chimes (Kenney, CC0). Every board change goes through moveSound.
import {cfg} from './store.js';import {Chess} from '../vendor/chess.js';
const FILES={move:['move1','move2','move3'],capture:['capture1','capture2'],check:['check'],end:['end'],right:['right'],wrong:['wrong'],notify:['notify'],done:['done']};
let ctx,out;const buf=new Map();
const load=n=>{if(!buf.has(n))buf.set(n,fetch(`sounds/${n}.wav`).then(r=>{if(!r.ok)throw Error(n);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).catch(()=>{buf.delete(n);return null}));return buf.get(n)};
// Browsers only allow sound after a first click or key press.
function wake(){if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ctx=new C();out=ctx.createGain();out.connect(ctx.destination);Object.values(FILES).flat().forEach(load)}if(ctx.state!=='running')ctx.resume().catch(()=>{})}
for(const e of['pointerdown','pointerup','touchend','keydown'])addEventListener(e,wake,{capture:true,passive:true});
export const played=[];
export async function sound(name,volume=cfg.volume,delay=0){if(!ctx||!(volume>0))return;const f=FILES[name],b=await load(f[Math.floor(Math.random()*f.length)]);if(!b)return;const s=ctx.createBufferSource();s.buffer=b;out.gain.value=Math.min(1,volume/100)**1.5;s.connect(out);s.start(ctx.currentTime+delay);played.push(name);if(played.length>50)played.shift()}
const same=(a,b)=>a.split(' ',2).join(' ')===b.split(' ',2).join(' ');
// One move forward gets its own sound; stepping back or jumping is a plain knock.
export function moveSound(from,to,last){let m=null;try{m=new Chess(from).move({from:last.slice(0,2),to:last.slice(2,4),promotion:last[4]})}catch{}
 if(!m||!same(m.after,to))return void sound('move');sound(m.captured?'capture':'move');if(m.san.startsWith('O-O'))sound('move',cfg.volume,.11);const g=new Chess(to);if(g.isGameOver())sound('end',cfg.volume,.12);else if(g.inCheck())sound('check',cfg.volume,.05)}
