// The "why" panel: reasons, the threat, and engine lines you can point at, click or play.
import {$$,esc,fig,mvb,words} from './ui.js';import {line,play,describe} from './tactics.js';import {why,afterPass} from './why.js';import {think} from './engine.js';
const cap=s=>s[0].toUpperCase()+s.slice(1),memo=new Map();
// Resolves to null when a newer question came in.
export async function explain(fen,u){const k=fen+u;if(memo.has(k))return memo.get(k);const m=play(fen,u);if(!m)return null;const R=await think(m.after,13);if(!R)return null;const q=afterPass(m),P=q?await think(q,13):null;if(q&&!P)return null;const w=why(m,R,P);memo.set(k,w);return w}
export const score=(cp,mate)=>{const w=cp>=0?'White':'Black',a=Math.abs(cp)/100;if(mate)return`${mate>0?'White':'Black'} mates in ${Math.abs(mate)}`;if(a<.5)return'About equal';if(a>=8)return`${w} is winning`;const n=Math.round(a*2)/2;return`${w} is ${n===1?'a pawn':n<1?'half a pawn':String(n).replace('.5','½')+' pawns'} better`};
const caption=m=>{const d=describe(m);return`${cap(words(m))}${d?`: ${esc(d)}`:''}. <span class="code">Written ${esc(m.san)}</span>`};
const TIP=()=>matchMedia('(hover:hover)').matches?'Point at a move to see it on the board.':'Tap a move to see it on the board.';
export function whyPanel(box,B,{pick,tight}={}){let fen,e,W=null,ask='',run=0,last='',solo=null;box.classList.add('why');box.classList.toggle('tight',!!tight);B.names(box);
 function build(){const refs=[];const row=(ms,head)=>{if(!ms.length)return'';const at=refs.length;ms.forEach((m,i)=>refs.push({m,last:i?ms[i-1].from+ms[i-1].to:null,at,i}));return`<div class="ln"><div class="r sb"><span>${head}</span><button class="btn small" data-play="${at}" data-n="${ms.length}" aria-label="Play this line on the board">▶ Play</button></div><div class="chips">${ms.map((m,i)=>mvb(at+i,m,false,'chip')).join('')}</div></div>`};
  let h='';if(solo)h=row(solo.ms,`<b>${esc(solo.head)}</b>`);
  else if(e?.pv.length){const m=play(fen,e.pv[0]),ok=W?.m.from===m.from&&W.m.to===m.to,t=ok&&W.threat,b=refs.push({m})-1;
   h=`<div class="key2"><i class="n g">1</i><span><b>Best for ${m.color==='w'?'White':'Black'}:</b> ${mvb(b,m)}${ok&&W.text?`<br>It ${esc(W.text)}.`:''}</span>`;
   if(t)h+=`<i class="n bl">2</i><span><b>What it threatens:</b> ${mvb(refs.push({m:t.m,blue:true})-1,t.m)}${t.ring?'':`<br>It ${esc(t.text)}.`}</span>${t.ring?`<i class="n rd"></i><span><b>The target:</b> ${t.m.captured?"it":esc(words(t.m))} ${esc(t.text)}.</span>`:''}`;
   h+='</div>';if(ok&&!t&&!tight&&!e.mate)h+='<p class="mu sm">No direct threat behind it. The line shows where it leads.</p>';if(!ok&&!tight)h+='<p class="mu sm">Looking for the reason…</p>';
   h+=row(line(fen,e.pv,6),`<b>Best line.</b> ${score(e.cp,e.mate)}`);if(e.cp2!=null&&e.pv2?.length&&e.pv2[0]!==e.pv[0])h+=row(line(fen,e.pv2,6),`<b>Second best.</b> ${score(e.cp2,e.mate2)}`)}
  if(h)h+=`<p class="tip mu sm" data-tip>${TIP()}</p>`;return{h,refs}}
 const render=()=>B.later('why',()=>{const{h,refs}=build();if(h!==last){last=h;box.innerHTML=h}box.refs=refs});
 const tip=i=>{const t=box.querySelector('[data-tip]');if(t)t.innerHTML=i==null?TIP():caption(box.refs[i].m);$$('.chip',box).forEach(c=>c.classList.toggle('on',i!=null&&+c.dataset.mv===i))};
 const stop=()=>{run++};
 async function playLine(at,n){const me=++run,wait=()=>new Promise(r=>setTimeout(r,1100));for(let i=0;i<=n;i++){if(i<n){B.peek(box.refs[at+i]);tip(at+i)}else B.peek({...box.refs[at+n-1],done:true});await wait();if(me!==run||!B.peeking){if(me===run)tip(null);return}}B.unpeek();tip(null)}
 box.addEventListener('pointerover',x=>{const b=x.target.closest('[data-mv]');if(b&&x.pointerType==='mouse'){stop();tip(+b.dataset.mv)}});
 box.addEventListener('pointerout',x=>{if(x.target.closest('[data-mv]')&&x.pointerType==='mouse')tip(null)});
 box.addEventListener('click',x=>{const p=x.target.closest('[data-play]');if(p){x.stopPropagation();return playLine(+p.dataset.play,+p.dataset.n)}const b=x.target.closest('[data-mv]');if(!b)return;stop();
  if(x.pointerType==='mouse'){const r=box.refs[+b.dataset.mv];if(pick&&r.at!=null)pick(box.refs.slice(r.at,r.at+r.i+1).map(y=>y.m.from+y.m.to+(y.m.promotion||'')))}else tip(B.tapped?+b.dataset.mv:null)});
 return{clear(){stop();fen=e=W=solo=null;ask='';render()},
  // One known line, such as a puzzle's solution.
  line(f,pv,head){stop();e=W=null;solo={ms:line(f,pv,12),head};render()},
  set(f,x){if(f!==fen){stop();W=null;ask=''}solo=null;fen=f;e=x;render();const u=x?.pv[0];if(!u||x.depth<12&&x.depth!=null)return;const k=f+u;if(ask===k){if(W)B.point(u,W.threat);return}ask=k;
   explain(f,u).then(w=>{if(ask!==k)return;if(!w){ask='';return}W=w;B.point(u,w.threat);render()}).catch(()=>{})}}}
