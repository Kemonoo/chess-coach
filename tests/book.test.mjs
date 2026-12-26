import test from 'node:test';import assert from 'node:assert/strict';import fs from 'fs';import {Book,START,summary} from '../site/js/book.js';import {fromPgn} from '../site/js/sources.js';
const b=new Book(JSON.parse(fs.readFileSync('site/data/book.json')));
const G=(p,o={})=>fromPgn(p,{you:'b',id:p,...o});
test('book',()=>{assert.equal(b.best('rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2').san,'Nc6');console.log('first moves',b.node(START).kids.slice(0,4).map(k=>k.san+k.w))});
test('leaving the book',()=>{const g=G('1. e4 e5 2. Nf3 h6 3. d4 *'),w=b.walk(g);console.log(w);assert.equal(w.leave.san,'h6');assert.equal(b.walk({...g,you:'w'}).leave,null);const s=summary([g],new Map([[g.id,w]]));assert.equal(s[0].spot.n,1)});
for(const[f,c]of[['Italian Game','w'],["King's Indian Attack",'w'],['Slav Defense','b'],['Caro-Kann Defense','b'],["King's Knight Opening",'b'],['Sicilian Defense','b']])test('lines '+f,()=>{const t=Date.now(),L=b.lines(f,c);console.log(f,L.length,Date.now()-t+'ms',L.slice(0,2).map(l=>l.short+' '+l.uci.length));assert.ok(L.every(l=>l.uci.length%2===(c==='w'?1:0)))});
