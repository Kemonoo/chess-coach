// Counts what people really play: reads the start of a Lichess monthly game file (CC0) from stdin.
// curl -s -r 0-450000000 https://database.lichess.org/standard/lichess_db_standard_rated_2026-10.pgn.zst | zstd -dc | node tools/count-games.mjs
import fs from 'fs';
export const BANDS=[0,1300,1700,2100];const PLY=20,MIN=30;
const root={n:[0,0,0,0],w:[0,0,0,0],d:[0,0,0,0],k:new Map()};const mk=()=>({n:[0,0,0,0],w:[0,0,0,0],d:[0,0,0,0],k:null});
let games=0,seen=0,we=0,be=0,res='',skip=false,rest='';const t0=Date.now();
function add(text){const band=BANDS.findLastIndex(b=>(we+be)/2>=b),r=res==='1-0'?1:res==='0-1'?0:2;if(res==='*')return;games++;let node=root,p=0;const hit=n=>{n.n[band]++;if(r===1)n.w[band]++;else if(r===2)n.d[band]++};hit(root);
 const t=text.replace(/\{[^}]*\}/g,'').split(/\s+/);
 for(let s of t){if(!s||s[0]>='0'&&s[0]<='9'||s==='*'){continue}s=s.replace(/[?!]+$/,'');if(p++>=PLY)break;
  // Only follow a branch once its start has been seen a few times, to keep memory small.
  if(!node.k){if(node.n[0]+node.n[1]+node.n[2]+node.n[3]<8)break;node.k=new Map()}let c=node.k.get(s);if(!c)node.k.set(s,c=mk());hit(c);node=c}}
function line(l){if(l[0]==='['){if(l.startsWith('[Event ')){skip=/bullet/i.test(l);seen++}else if(l.startsWith('[WhiteElo '))we=+l.slice(11,-2)||0;else if(l.startsWith('[BlackElo '))be=+l.slice(11,-2)||0;else if(l.startsWith('[Result '))res=l.slice(9,-2)}else if(l[0]==='1'&&!skip&&we&&be)add(l)}
const z=process.stdin;z.setEncoding('latin1');z.on('data',c=>{const L=(rest+c).split('\n');rest=L.pop();for(const l of L)line(l)});
let over=false;const end=()=>{if(over)return;over=true;const sum=a=>a[0]+a[1]+a[2]+a[3],out=[];const walk=(n,path)=>{if(path.length)out.push([path.join(' '),n.n,n.w,n.d]);if(n.k)for(const[s,c]of n.k)if(sum(c.n)>=MIN)walk(c,[...path,s])};walk(root,[]);
 fs.writeFileSync('raw/counts.json',JSON.stringify({games:root.n,rows:out}));console.log({seen,games,bands:root.n,rows:out.length,secs:Math.round((Date.now()-t0)/1000)});process.exit()};
z.on('end',end);z.on('error',end);
