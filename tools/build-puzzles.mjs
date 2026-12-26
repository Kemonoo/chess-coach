// A slice of the Lichess puzzle database (CC0). Streams only the first part; rows are in random order.
import fs from 'fs';import zlib from 'zlib';import readline from 'readline';import {Readable} from 'stream';
const TH={fork:'fork',pin:'pin',hangingPiece:'hanging',skewer:'skewer',discoveredAttack:'discovered',trappedPiece:'trapped',mateIn1:'mate',mateIn2:'mate',mateIn3:'mate'};
const PER=60,out={};for(const t of new Set(Object.values(TH)))out[t]={};
const LIMIT=45e6;const r=await fetch('https://database.lichess.org/lichess_db_puzzle.csv.zst',{headers:{range:`bytes=0-${LIMIT-1}`}});
// The file is a chain of [skippable header holding the next frame's size][frame].
const B=Buffer.from(await r.arrayBuffer()),parts=[];for(let o=0;o+12<B.length&&B.readUInt32LE(o)===0x184D2A50;){const n=B.readUInt32LE(o+8);if(o+12+n>B.length)break;parts.push(zlib.zstdDecompressSync(B.subarray(o+12,o+12+n)));o+=12+n}
let n=0;
for(const l of Buffer.concat(parts).toString().split('\n')){if(!n++||!l)continue;const[id,fen,moves,rating,,pop,plays,themes]=l.split(',');if(+pop<88||+plays<400||!themes)continue;const b=Math.floor(rating/200)*200;if(b<400||b>2400)continue;
 const len=moves.split(' ').length;if(len>8)continue;
 for(const t of new Set(themes.split(' ').map(x=>TH[x]).filter(Boolean))){const a=out[t][b]??=[];if(a.length<PER)a.push([id,fen,moves,+rating])}}
console.log('rows read',n);
for(const t in out){const f=`site/data/puzzles-${t}.json`;fs.writeFileSync(f,JSON.stringify(Object.values(out[t]).flat()));console.log(t,fs.statSync(f).size,Object.entries(out[t]).map(([k,v])=>k+':'+v.length).join(' '))}
