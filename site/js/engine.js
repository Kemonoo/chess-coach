// Stockfish in web workers: a pool for whole games, plus one engine for the position on screen.
import {readLines} from './uci.js';import {Chess} from '../vendor/chess.js';
const JS='vendor/stockfish-19-lite-single.js';
class Engine{constructor(){this.w=new Worker(JS);this.cb=null;this.w.onmessage=e=>{for(const l of String(e.data).split('\n'))this.cb?.(l)};this.dead=new Promise((_,j)=>this.w.onerror=e=>j(Error('The chess engine could not start in this browser.')));this.dead.catch(()=>{});
  this.ready=this.until('uci','uciok').then(()=>{this.w.postMessage('setoption name MultiPV value 2');return this.until('isready','readyok')})}
 until(cmd,end,info){return Promise.race([this.dead,new Promise(r=>{const L=[];this.cb=l=>{L.push(l);info?.(L);if(l.startsWith(end)){this.cb=null;r(L)}};this.w.postMessage(cmd)})])}
 async eval(fen,depth,info){await this.ready;this.w.postMessage('position fen '+fen);let seen=0;const L=await this.until('go depth '+depth,'bestmove',info&&(L=>{const l=L.at(-1);const d=+(l.match(/ depth (\d+)/)?.[1]||0);if(d>seen&&l.includes('multipv 1')&&l.includes(' pv ')&&d>7){seen=d;info(readLines(L,fen))}}));return readLines(L,fen)}
 stop(){this.w.postMessage('stop')}quit(){this.w.terminate()}}
export function finished(fen){const g=new Chess(fen);const end=cp=>({cp,mate:0,pv:[],cp2:null,mate2:0,pv2:[],depth:99});if(g.isCheckmate())return end(g.turn()==='w'?-10000:10000);return g.isStalemate()||g.isInsufficientMaterial()?end(0):null}
let pool=[];
// Fills `evals` in place, so a stopped game can carry on later. Resolves to false if it was stopped.
export async function analyse(fens,evals,{depth,engines,job,onStep}){while(pool.length>engines)pool.pop().quit();while(pool.length<engines)pool.push(new Engine());
 let i=0;try{await Promise.all(pool.map(async e=>{while(i<fens.length&&!job.stop){const n=i++;if(evals[n])continue;evals[n]=finished(fens[n])||await e.eval(fens[n],depth);onStep?.()}}))}catch(err){pool.forEach(e=>e.quit());pool=[];throw err}
 return !fens.some((_,n)=>!evals[n])}
// One engine that only cares about its newest request; older ones are stopped and resolve to null.
function lane(){let live,turn=0,busy=Promise.resolve();
 async function look(fen,depth=18,info){const me=++turn;const f=finished(fen);live?.stop();await busy;if(me!==turn)return null;if(f){info?.(f);return f}live??=new Engine();
 const p=live.eval(fen,depth,info&&(e=>me===turn&&info(e)));busy=p.catch(()=>{live=null});const r=await p;return me===turn?r:null}
 return{look,hush:()=>{turn++;live?.stop()}}}
// `look` scores the position on screen, `think` works out the reasons next to it.
const A=lane(),C=lane();export const look=A.look,think=C.look,hush=()=>{A.hush();C.hush()};
