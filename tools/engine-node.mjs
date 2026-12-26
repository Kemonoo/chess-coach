import {spawn} from 'child_process';import {fileURLToPath} from 'url';import path from 'path';
const J=path.join(path.dirname(fileURLToPath(import.meta.url)),'../site/vendor/stockfish-19-lite-single.js');
export function engine(multipv=1){const p=spawn(process.execPath,[J],{stdio:['pipe','pipe','ignore']});let buf='',cb=null;
 p.stdout.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).trim();buf=buf.slice(i+1);cb&&cb(l)}});
 const say=s=>p.stdin.write(s+'\n');
 const until=(cmd,end)=>new Promise(r=>{const L=[];cb=l=>{L.push(l);if(l.startsWith(end)){cb=null;r(L)}};say(cmd)});
 return{init:async()=>{await until('uci','uciok');say('setoption name MultiPV value '+multipv);await until('isready','readyok')},opt:(n,v)=>say(`setoption name ${n} value ${v}`),
 lines:async(fen,depth)=>{say('position fen '+fen);return until('go depth '+depth,'bestmove')},quit:()=>p.kill()}}
