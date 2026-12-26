// Turns Stockfish output into {cp,mate,pv,cp2,pv2}, always from White's side.
export function readLines(L,fen){const s=fen.split(' ')[1]==='w'?1:-1,o={cp:0,mate:0,pv:[],cp2:null,mate2:0,pv2:[],depth:0};
 for(const l of L){if(!l.startsWith('info')||!l.includes(' score '))continue;if(/(lower|upper)bound/.test(l))continue;
  const k=+(l.match(/ multipv (\d+)/)?.[1]||1),m=l.match(/score (cp|mate) (-?\d+)/),pv=l.includes(' pv ')?l.split(' pv ')[1].trim().split(' ').slice(0,8):[];
  const mate=m[1]==='mate'?s*m[2]:0,cp=m[1]==='cp'?s*m[2]:+m[2]===0?-s*10000:Math.sign(m[2])*s*(10000-Math.abs(m[2]));
  if(k===1){o.cp=cp;o.mate=mate;o.pv=pv;o.depth=+(l.match(/ depth (\d+)/)?.[1]||0)}else if(k===2){o.cp2=cp;o.mate2=mate;o.pv2=pv}}
 return o}
