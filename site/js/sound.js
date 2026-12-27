// Real chess pieces on a wooden board (Freesound, CC0), built by tools/build-sounds.py. Every board change goes through moveSound.
import {cfg} from './store.js';import {Chess} from '../vendor/chess.js';
const FILES={move:['move1','move2','move3','move4'],capture:['capture1','capture2','capture3'],castle:['castle'],promote:['promote'],check:['check'],end:['end'],right:['right'],wrong:['wrong'],notify:['notify'],done:['done']};
// Answer sounds are knocks too, so they wait until the move has landed (`free`).
const ANSWER=['right','wrong','notify','done'],LAST={};let ctx,out,free=0;const buf=new Map();
const load=n=>{if(!buf.has(n))buf.set(n,fetch(`sounds/${n}.wav`).then(r=>{if(!r.ok)throw Error(n);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).catch(()=>{buf.delete(n);return null}));return buf.get(n)};
// Browsers only allow sound after a first click or key press.
function wake(){if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ctx=new C();out=ctx.createGain();out.connect(ctx.destination);Object.values(FILES).flat().forEach(load)}if(ctx.state!=='running')ctx.resume().catch(()=>{})}
for(const e of['pointerdown','pointerup','touchend','keydown'])addEventListener(e,wake,{capture:true,passive:true});
export const played=[];
export async function sound(name,volume=cfg.volume,delay=0){if(!ctx||!(volume>0))return;if(ANSWER.includes(name))await new Promise(r=>setTimeout(r,20));const f=FILES[name].filter(n=>FILES[name].length<2||n!==LAST[name]),n=LAST[name]=f[Math.floor(Math.random()*f.length)],b=await load(n);if(!b)return;const s=ctx.createBufferSource();s.buffer=b;out.gain.value=Math.min(1,volume/100)**1.5;s.connect(out);s.start(ANSWER.includes(name)?Math.max(ctx.currentTime+delay,free):ctx.currentTime+delay);played.push(name);if(played.length>50)played.shift()}
const same=(a,b)=>a.split(' ',2).join(' ')===b.split(' ',2).join(' ');
// One move forward gets its own sound; stepping back or jumping is a plain knock.
export function moveSound(from,to,last){let m=null;try{m=new Chess(from).move({from:last.slice(0,2),to:last.slice(2,4),promotion:last[4]})}catch{}
 const hold=t=>{if(ctx)free=ctx.currentTime+t};hold(.2);
 if(!m||!same(m.after,to))return void sound('move');const two=m.san.startsWith('O-O'),d=two?.17:0;sound(m.promotion?'promote':two?'castle':m.captured?'capture':'move');if(two)hold(.38);if(m.promotion)hold(.5);const g=new Chess(to);if(g.isGameOver()){sound('end',cfg.volume,.2+d);hold(.95+d)}else if(g.inCheck()){sound('check',cfg.volume,.13+d);hold(.45+d)}}
