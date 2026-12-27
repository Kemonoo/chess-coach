import {$,$$,esc,secs} from './ui.js';import {cfg,save,all,put} from './store.js';import {loadBook,summary} from './book.js';import {chesscom,lichess} from './sources.js';import * as Q from './queue.js';import {hush} from './engine.js';
import {gamesView,startView} from './view-games.js';import {reviewView} from './view-review.js';import {openingsView,lineView,exploreView} from './view-openings.js';import {browseView} from './view-browse.js';import {mistakesView,puzzleView} from './view-training.js';import {homeView,goalView,todayView} from './view-coach.js';import * as F from './file.js';import {settingsView} from './view-settings.js';
export const S={games:[],walks:new Map(),book:null,cards:new Map(),sync:'',err:''};
let leave=null;const V=[[/^\/game\/([^/]+)(?:\/(\d+))?$/,reviewView,0],[/^\/games(?:\/(.+))?$/,gamesView,0],[/^\/openings(?:\/(.+))?$/,openingsView,1],[/^\/browse(?:\/(.+))?$/,browseView,1],[/^\/line\/([^/]+)\/([wb])(?:\/(.+))?$/,lineView,1],[/^\/explore(?:\/(.+))?$/,exploreView,1],[/^\/training$/,homeView,2],[/^\/goal$/,goalView,2],[/^\/today$/,todayView,2],[/^\/mistakes(?:\/(.+))?$/,mistakesView,2],[/^\/puzzles\/(\w+)$/,puzzleView,2],[/^\/settings$/,settingsView,3]];
export function route(){leave?.();leave=null;hush();const p=location.hash.slice(1)||'/games',el=$('#app');el.innerHTML='';const need=!cfg.user&&!S.games.length&&!/^\/(settings|explore|browse|line|puzzles|training|goal|today|game\/)/.test(p);
 for(const[re,view,n]of V){const m=p.match(re);if(!m)continue;$$('nav a').forEach((a,i)=>{a.classList.toggle('on',i===n);i===n?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});$('.who').classList.toggle('on',n===3);
  const box=document.createElement('div');el.append(box);if(need)return void(leave=startView(box));leave=view(box,...m.slice(1).map(x=>x&&decodeURIComponent(x)));return}location.hash='#/games'}
// Views that show lists listen for this and redraw.
const hear=new Set();export const onData=f=>{hear.add(f);return()=>hear.delete(f)};const tell=()=>hear.forEach(f=>f());
export function index(){S.games.sort((a,b)=>b.time-a.time);for(const g of S.games)if(!S.walks.has(g.id))S.walks.set(g.id,S.book.walk(g))}
export const own=g=>g.source===cfg.site&&g.user===cfg.user.toLowerCase();
export const mine=()=>S.games.filter(g=>g.you&&own(g)).slice(0,cfg.keep);
export const groups=()=>summary(mine(),S.walks);
export const reviewed=()=>mine().filter(g=>Q.done.has(g.id)).slice(0,Math.max(cfg.review,30));
export const enqueue=()=>Q.add(mine().slice(0,cfg.review));
export async function addGames(G){const h=new Map(S.games.map(g=>[g.id,g])),n=G.filter(g=>!h.has(g.id));
 // Games loaded before clock times were kept get them now.
 const late=G.filter(g=>g.clk&&h.has(g.id)&&!h.get(g.id).clk).map(g=>Object.assign(h.get(g.id),{clk:g.clk,base:g.base}));if(late.length)await put('games',...late);if(n.length){await put('games',...n);S.games.push(...n);index()}return n.length}
let syncing=null;export function sync(){if(!cfg.user)return;return syncing??=(async()=>{S.err='';S.sync='Checking for new games';tell();try{const known=new Set(S.games.filter(g=>g.clk).map(g=>g.id)),f=cfg.site==='lichess'?lichess:chesscom;
  const G=await f(cfg.user,cfg.keep,known,n=>{S.sync=`Loading games, ${n} so far`;tell()});await addGames(G);enqueue()}catch(e){S.err=e.message;console.error(e)}finally{S.sync='';syncing=null;tell()}})()}
export const setCard=c=>{S.cards.set(c.id,c);put('cards',c)};
function strip(s){const el=$('#queue'),on=!!(s.job||s.wait||s.err);el.classList.toggle('on',on);if(!on)return;const j=s.job;
 el.innerHTML=s.err?`<span class="err">${esc(s.err)}</span><button class="btn small" data-a="retry">Try again</button>`:`<span>${s.paused&&!j?`Analysis paused, ${s.wait} to go`:`Analysing your games, ${s.wait+(j?1:0)} to go${s.left!=null?', '+secs(s.left):''}`}</span><div class="track"><i style="width:${j?j.at/j.total*100:0}%"></i></div><button class="btn small" data-a="${s.paused?'go':'pause'}">${s.paused?'Resume':'Pause'}</button>`}
$('#queue').onclick=e=>{const a=e.target.dataset.a;if(a==='retry')Q.retry();else if(a)Q.pauseAll(a==='pause')};
let last=0,tm;Q.onQueue(s=>{clearTimeout(tm);const go=()=>{last=Date.now();strip(Q.state())};Date.now()-last>250?go():tm=setTimeout(go,260);if(s.finished)tell()});
export const setTheme=()=>{cfg.theme==='auto'?delete document.documentElement.dataset.theme:document.documentElement.dataset.theme=cfg.theme};
addEventListener('hashchange',()=>{route();scrollTo(0,0)});
F.onMerge(C=>{for(const c of C)S.cards.set(c.id,c);tell()});
(async()=>{$('#app').innerHTML='<p class="mu">Loading your games…</p>';try{await F.start();const[b,g,a,c]=await Promise.all([loadBook(),all('games'),all('analysis'),all('cards')]);S.book=b;S.games=g;S.cards=new Map(c.map(x=>[x.id,x]));index();
  const by=new Map(g.map(x=>[x.id,x]));for(const x of a)if(by.has(x.id)){const r=await Q.revive(x,by.get(x.id));Q.done.set(x.id,r);if(r!==x)put('analysis',r)}
  route();enqueue();sync();setInterval(()=>document.visibilityState==='visible'&&sync(),3e5)}catch(e){console.error(e);$('#app').innerHTML=`<p class="err">Chess Coach could not start: ${esc(e.message)}</p><p>Reload the page to try again.</p>`}})();
