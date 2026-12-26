import fs from 'fs';import {tactic,play} from '../site/js/tactics.js';
for(const t of ['fork','pin','hanging','skewer','discovered','trapped']){const P=JSON.parse(fs.readFileSync(`site/data/puzzles-${t}.json`)).filter((_,i)=>i%4==0);const c={};
 for(const[,fen,mv]of P){const u=mv.split(' ');const a=play(fen,u[0]);let f=a.after,hit=new Set();for(let i=1;i<u.length;i+=2){const r=tactic(f,u.slice(i),0);if(r)hit.add(r.type);const x=play(f,u[i]);const y=u[i+1]&&play(x.after,u[i+1]);f=y?y.after:x.after}
  const k=hit.has(t)?'match':hit.size?'other:'+[...hit][0]:'none';c[k]=(c[k]||0)+1}
 console.log(t,P.length,JSON.stringify(c))}
