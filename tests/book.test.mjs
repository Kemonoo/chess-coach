import test from 'node:test';import assert from 'node:assert/strict';import fs from 'fs';import {Book,START,summary} from '../site/js/book.js';import {fromPgn} from '../site/js/sources.js';
const b=new Book(JSON.parse(fs.readFileSync('site/data/book.json')));
const G=(p,o={})=>fromPgn(p,{you:'b',id:p,...o});
test('book',()=>{assert.equal(b.best('rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2').san,'Nc6');console.log('first moves',b.node(START).kids.slice(0,4).map(k=>k.san+k.w))});
test('leaving the book',()=>{const g=G('1. e4 e5 2. Nf3 h6 3. d4 *'),w=b.walk(g);console.log(w);assert.equal(w.leave.san,'h6');assert.equal(b.walk({...g,you:'w'}).leave,null);const s=summary([g],new Map([[g.id,w]]));assert.equal(s[0].spot.n,1)});
for(const[f,c]of[['Italian Game','w'],["King's Indian Attack",'w'],['Slav Defense','b'],['Caro-Kann Defense','b'],["King's Knight Opening",'b'],['Sicilian Defense','b']])test('lines '+f,()=>{const t=Date.now(),L=b.lines(f,c);console.log(f,L.length,Date.now()-t+'ms',L.slice(0,2).map(l=>l.short+' '+l.uci.length));assert.ok(L.every(l=>l.uci.length%2===(c==='w'?1:0)))});
test('lines from real play',()=>{for(const[f,c]of[['Italian Game','w'],['Italian Game','b'],['Sicilian Defense','b'],['Caro-Kann Defense','w'],["Queen's Gambit Declined",'w']])for(const band of[0,1,2,3]){const L=b.lines(f,c,null,band),M=L.filter(l=>l.group==='main'),P=L.filter(l=>l.group==='punish'&&l.slip);assert.ok(M.length>=3,f+c+band+' '+M.length);
 // In "main" lines the opponent never makes a real mistake in the counted part; in "punish" lines exactly there you end up better.
 for(const l of M)for(let i=0;i<l.named;i++)if((i%2===0)!==(c==='w')){const n=b.node(l.fens[i]),k=n.kids.find(k=>k.uci===l.uci[i]);assert.ok(b.cost(n,k,c==='w'?'b':'w')<120,l.id)}
 for(const l of P)assert.ok(l.slip.share>=.03&&l.slip.cost>=120);
 if(band===1)console.log(f,c,M.length,P.length,L.length,M.slice(0,3).map(l=>l.short+' ['+l.vs+'] '+l.p.toFixed(2)),P.slice(0,3).map(l=>l.vs+' '+l.p.toFixed(2)))}});
test('the Cow',()=>{for(const c of'wb'){const L=b.lines('The Cow',c);assert.ok(L.filter(l=>l.group==='main').length>=3&&L.filter(l=>l.group==='attack').length>=12&&L.every(l=>['main','attack'].includes(l.group)&&l.uci.length%2===(c==='w'?1:0)),c+L.length)}});
