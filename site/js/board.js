import {Chessground} from '../vendor/chessground.js';import {Chess} from '../vendor/chess.js';import {LABEL} from './judge.js';import {moveSound} from './sound.js';
export const COLOR={brilliant:'#19b5a5',great:'#4a86d8',best:'#4fa55a',good:'#86a886',tricky:'#a46be0',book:'#a88762',inaccuracy:'#dfa422',mistake:'#e5803a',miss:'#e0608a',blunder:'#d9463f'};
export const tag=(k,s=20)=>`<i class="tag" style="--s:${s}px;background:${COLOR[k]}" title="${LABEL[k][1]}: ${LABEL[k][2]}">${LABEL[k][0]}</i>`;
export const dests=fen=>{const o=new Map();for(const m of new Chess(fen).moves({verbose:true}))o.set(m.from,[...(o.get(m.from)||[]),m.to]);return o};
const badge=(sq,k)=>({orig:sq,customSvg:{html:`<g transform="translate(62 -14)"><circle cx="24" cy="24" r="23" fill="${COLOR[k]}" stroke="#0003"/><text x="24" y="33" text-anchor="middle" font-family="Arial" font-weight="800" font-size="25" fill="#fff">${LABEL[k][0]}</text></g>`}});
const brushes={green:{key:'g',color:'#1fa37a',opacity:.9,lineWidth:10},red:{key:'r',color:'#d9463f',opacity:.8,lineWidth:10},blue:{key:'b',color:'#4a86d8',opacity:.8,lineWidth:10},yellow:{key:'y',color:'#dfa422',opacity:.8,lineWidth:10}};
export const HINT=['Hint','Show where it goes'];
export class Board{constructor(el,{side='w',onMove,still}={}){el.classList.add('bd');this.el=el;// The page above can grow without a resize, so measure the board again at every touch.
 el.addEventListener('pointerdown',()=>this.g.state.dom.bounds.clear(),true);this.side=side;this.onMove=onMove;this.g=Chessground(el,{coordinates:!still,viewOnly:!!still,animation:{enabled:!matchMedia('(prefers-reduced-motion:reduce)').matches,duration:180},orientation:side==='w'?'white':'black',highlight:{lastMove:true,check:true},premovable:{enabled:false},drawable:{enabled:!still,brushes},movable:{free:false,color:undefined,events:{after:(a,b)=>this.moved(a,b)}}})}
 // can: may the side to move be played on the board?
 set(o){const{fen,last,side}=o;if(side)this.side=side;if(this.fen&&last&&fen!==this.fen)moveSound(this.fen,fen,last);const mine=this.fen===fen?this.g.state.drawable.shapes:[];this.fen=fen;this.now=o;this.peeking=false;this.paint(o,mine)}
 paint({fen,last,label,arrow,wrong,ask,hint,can=false},mine){const c=fen.split(' ')[1]==='w'?'white':'black';this.el.style.setProperty('--last',label?COLOR[label]:'#e8c33a');
  this.g.set({drawable:{shapes:mine},fen:fen.split(' ')[0],orientation:this.side==='w'?'white':'black',turnColor:c,lastMove:last?[last.slice(0,2),last.slice(2,4)]:undefined,highlight:{lastMove:true,check:true,custom:hint?new Map([[hint,'hint']]):new Map()},check:new Chess(fen).inCheck(),movable:{color:can?c:undefined,dests:can?dests(fen):new Map()}});
  this.marks({last,label,arrow,wrong,ask})}
 marks({last,label,arrow,wrong,ask}){const s=[];if(ask)s.push({orig:ask.slice(0,2),dest:ask.slice(2,4),brush:'yellow'});if(arrow)s.push({orig:arrow.slice(0,2),dest:arrow.slice(2,4),brush:'green'});if(wrong)s.push({orig:wrong.slice(0,2),dest:wrong.slice(2,4),brush:'red'});if(label&&last)s.push(badge(last.slice(2,4),label));this.g.setAutoShapes(s)}
 // New engine arrow only: leaves the pieces alone, so a drag in progress is not interrupted.
 point(arrow){this.now={...this.now,arrow};if(!this.peeking)this.marks(this.now)}
 // Show a move named in the text, then put the board back.
 peek({m,bad}){const mine=this.mine=this.peeking?this.mine:this.g.state.drawable.shapes,same=m.before===this.fen,u=m.from+m.to;this.peeking=true;this.paint({fen:m.before,last:same?this.now.last:null,can:same&&this.now.can,[bad?'wrong':'arrow']:u},same?mine:[])}
 unpeek(){if(this.peeking){this.peeking=false;this.paint(this.now,this.mine)}}
 names(box){let tapped=null;const at=e=>e.target.closest?.('[data-mv]'),show=b=>this.peek(box.refs[b.dataset.mv]);
  box.onpointerover=e=>{const b=at(e);if(b&&e.pointerType==='mouse')show(b)};box.onpointerout=e=>{if(at(e)&&e.pointerType==='mouse')this.unpeek()};
  box.addEventListener('focusin',e=>{const b=at(e);if(b?.matches(':focus-visible'))show(b)});box.addEventListener('focusout',()=>{tapped=null;this.unpeek()});
  box.onclick=e=>{const b=at(e);if(!b||e.pointerType==='mouse')return;if(tapped===b){tapped=null;this.unpeek()}else{tapped=b;show(b)}};
  this.off=e=>{if(!at(e)){tapped=null;this.unpeek()}};document.addEventListener('pointerdown',this.off,true)}
 async moved(a,b){const ms=new Chess(this.fen).moves({verbose:true}).filter(m=>m.from===a&&m.to===b);let pr='';if(ms[0]?.promotion){pr=await this.ask(ms[0].color);if(!pr){this.g.set({fen:this.fen.split(' ')[0],turnColor:ms[0].color==='w'?'white':'black',movable:{dests:dests(this.fen)}});return}}this.onMove?.(a+b+pr)}
 ask(c){return new Promise(r=>{const d=document.createElement('div');d.className='promo';d.innerHTML=[['q','queen'],['r','rook'],['b','bishop'],['n','knight']].map(([k,n])=>`<button value="${k}" aria-label="${n}"><piece class="${n} ${c==='w'?'white':'black'}"></piece></button>`).join('')+'<button value="">Cancel</button>';d.onclick=e=>{const b=e.target.closest('button');if(b){d.remove();r(b.value)}};this.el.parentElement.append(d);d.querySelector('button').focus()})}
 flip(){this.side=this.side==='w'?'b':'w';this.g.toggleOrientation()}destroy(){if(this.off)document.removeEventListener('pointerdown',this.off,true);this.g.destroy()}}
