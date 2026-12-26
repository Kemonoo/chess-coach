import {tag} from './board.js';import {parse} from './tactics.js';import {LABEL,win,fmt} from './judge.js';
export const $=(s,e=document)=>e.querySelector(s);export const $$=(s,e=document)=>[...e.querySelectorAll(s)];
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const FULL={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
export function mini(fen,side='w',hi=[],color='#e8c33a88'){const b=parse(fen);let h='';for(let y=0;y<8;y++)for(let x=0;x<8;x++){const i=side==='w'?(7-y)*8+x:y*8+7-x,p=b[i],n='abcdefgh'[i&7]+((i>>3)+1);h+=`<i${hi.includes(n)?` class="hi" style="--h:${color}"`:''}>${p?`<piece class="${FULL[p.t]} ${p.c==='w'?'white':'black'}"></piece>`:''}</i>`}return`<div class="mini cg-wrap" aria-hidden="true">${h}</div>`}
export const legend=()=>`<div class="key">${Object.entries(LABEL).map(([k,v])=>`<span title="${v[2]}">${tag(k,16)}${v[1]}</span>`).join('')}</div>`;
export const wdl=o=>{const n=o.w+o.d+o.l||1;return`<div class="wdl" role="img" aria-label="${o.w} won, ${o.d} drawn, ${o.l} lost"><i style="width:${o.w/n*100}%;background:var(--won)"></i><i style="width:${o.d/n*100}%;background:var(--draw)"></i><i style="width:${o.l/n*100}%;background:var(--lost)"></i></div>`};
export const wdlKey=`<div class="key"><span><i class="sw" style="background:var(--won)"></i>won</span><span><i class="sw" style="background:var(--draw)"></i>drawn</span><span><i class="sw" style="background:var(--lost)"></i>lost</span></div>`;
export const bar=()=>`<div class="bar" role="img" aria-label="Evaluation"><i></i><b></b></div>`;
export function setBar(el,e,side){if(!el)return;const w=win(e.cp);el.classList.toggle('flip',side==='b');$('i',el).style.height=100-w+'%';const b=$('b',el),light=e.cp>=0;b.textContent=fmt(e);b.style.color=light?'#1b2b24':'#f3f2e6';const low=(light)===(side!=='b');b.style.top=low?'auto':0;b.style.bottom=low?0:'auto';el.setAttribute('aria-label','Evaluation '+fmt(e))}
export const when=t=>{const d=(Date.now()-t)/864e5;return d<1&&new Date(t).getDate()===new Date().getDate()?'today':d<2?'yesterday':d<7?Math.floor(d)+' days ago':new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short',year:d>300?'numeric':undefined})};
export const secs=s=>s==null?'':s<60?`${s} s left`:`${Math.ceil(s/60)} min left`;
export const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
const PIECE={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
// A move in plain words: "rook takes the bishop on b4".
export const words=m=>m.san.startsWith('O-O')?`castles ${m.san.startsWith('O-O-O')?'queenside':'kingside'}`:`${PIECE[m.piece]} ${m.captured?`takes the ${PIECE[m.captured]} on`:'to'} ${m.to}${m.promotion?` and becomes a ${PIECE[m.promotion]}`:''}`;
// Coach text where each named move in refs ({m, bad}) can be hovered or tapped to see it on the board (Board.names).
export function coach(box,t,x,refs=[],before=''){let h=esc(t),p=esc(x);refs.forEach((r,i)=>{const re=new RegExp('(?<![\\w-])'+r.m.san.replace(/[+*]/g,'\\$&')+'(?![\\w+#=-])'),put=`\u0001${i}\u0001`;if(re.test(h))h=h.replace(re,put);if(re.test(p))p=p.replace(re,put)});
 const show=s=>s.replace(/\u0001(\d+)\u0001/g,(_,i)=>{const{m,bad}=refs[i];return`<button type="button" class="mv${bad?' bad':''}" data-mv="${i}" aria-label="${m.san}, ${words(m)}. Show on the board" title="${words(m)}">${m.san}</button>`});
 box.refs=refs;box.innerHTML=`${before}<div><h2>${show(h)}</h2><p>${show(p)}</p></div>`}
