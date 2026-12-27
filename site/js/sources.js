// Loads finished games from Chess.com, Lichess or pasted PGN into one shape.
import {Chess} from '../vendor/chess.js';
const uci=m=>m.from+m.to+(m.promotion||'');
const tidy=pgn=>pgn.replace(/\{[^}]*\}/g,' ').replace(/\$\d+/g,' ');
// Seconds left after each move, when the site sends clock times. An empty list means there are none.
function clocks(pgn,n){const c=[...pgn.matchAll(/\[%clk (\d+):(\d+):([\d.]+)\]/g)].map(m=>Math.round(m[1]*3600+m[2]*60+ +m[3]));return c.length===n?c:[]}
export function fromPgn(pgn,extra={}){const g=new Chess();g.loadPgn(tidy(pgn));const H=g.getHeaders(),h=g.history({verbose:true});if(!h.length)return null;
 const start=h[0].before;const name=x=>x&&x!=='?'?x:null;
 return{id:'pgn-'+hash(h.map(uci).join('')+(H.Date||'')+(H.White||'')),source:'pgn',white:{name:name(H.White)||'White',rating:+H.WhiteElo||null},black:{name:name(H.Black)||'Black',rating:+H.BlackElo||null},result:['1-0','0-1','1/2-1/2'].includes(H.Result)?H.Result:g.isCheckmate()?(g.turn()==='w'?'0-1':'1-0'):'*',
  time:Date.now(),tc:'',url:'',you:null,start:start===new Chess().fen()?null:start,moves:h.map(uci),clk:clocks(pgn,h.length),base:/^\d+(\+\d+)?$/.test(H.TimeControl||'')?parseInt(H.TimeControl):0,...extra}}
function hash(s){let a=5381;for(const c of s)a=(a*33^c.charCodeAt(0))>>>0;return a.toString(36)}
class Oops extends Error{}
const pull=async(u,opt)=>{let r;try{r=await fetch(u,opt)}catch{throw new Oops('Could not reach the chess site. Check your connection and try again.')}
 if(r.status===404)throw new Oops('No player with that name was found.');if(r.status===429)throw new Oops('The chess site asked us to slow down. Try again in a minute.');if(!r.ok)throw new Oops(`The chess site answered with an error (${r.status}).`);return r};
const pause=()=>new Promise(r=>setTimeout(r));
export async function chesscom(user,want,known,tell=()=>{}){const u=user.trim().toLowerCase();const A=(await(await pull(`https://api.chess.com/pub/player/${encodeURIComponent(u)}/games/archives`)).json()).archives.reverse();
 const out=[];let seen=0;for(const a of A.slice(0,24)){const G=(await(await pull(a,{cache:'no-cache'})).json()).games.filter(g=>g.rules==='chess'&&g.pgn&&!g.initial_setup?.replace(/^rnbqkbnr\/pppppppp\/8\/8\/8\/8\/PPPPPPPP\/RNBQKBNR w KQkq - 0 1$/,'')).reverse();
  for(const g of G){if(seen++>=want)break;const id='cc-'+g.uuid;if(known.has(id))continue;const you=g.white.username.toLowerCase()===u?'w':'b';
   try{const x=fromPgn(g.pgn,{id,source:'chesscom',user:u,url:g.url,time:g.end_time*1000,tc:g.time_class,you,white:{name:g.white.username,rating:g.white.rating},black:{name:g.black.username,rating:g.black.rating}});if(x)out.push(x)}catch(e){console.warn('Skipped a game',e)}
   if(out.length%5===0){tell(Math.min(seen,want));await pause()}}
  if(seen>=want)break}
 return out}
export async function lichess(user,want,known,tell=()=>{}){const u=user.trim();const r=await pull(`https://lichess.org/api/games/user/${encodeURIComponent(u)}?max=${want}&perfType=bullet,blitz,rapid,classical,correspondence&pgnInJson=true&clocks=true`,{headers:{Accept:'application/x-ndjson'}});
 const out=[];for(const l of(await r.text()).split('\n').filter(Boolean)){const g=JSON.parse(l),id='li-'+g.id;if(known.has(id)||g.variant!=='standard')continue;const P=c=>({name:g.players[c].user?.name||'Anonymous',rating:g.players[c].rating||null});
  try{const x=fromPgn(g.pgn,{id,source:'lichess',user:u.toLowerCase(),url:'https://lichess.org/'+g.id,time:g.lastMoveAt,tc:g.speed,you:g.players.white.user?.name.toLowerCase()===u.toLowerCase()?'w':'b',white:P('white'),black:P('black')});if(x)out.push(x)}catch(e){console.warn('Skipped a game',e)}
  if(out.length%5===0){tell(out.length);await pause()}}
 return out}
export const outcome=g=>g.result==='1/2-1/2'?'d':g.result==='*'||!g.you?null:(g.result==='1-0')===(g.you==='w')?'w':'l';
