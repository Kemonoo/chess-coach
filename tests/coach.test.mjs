import test from 'node:test';import assert from 'node:assert/strict';import {Chess} from '../site/vendor/chess.js';import {slips,diagnose,plan,minutesOf,safeItems,winItems,outlook,compare,low,BASICS} from '../site/js/coach.js';import {judge} from '../site/js/judge.js';import {fromPgn} from '../site/js/sources.js';
const ev=(cp,pv='',mate=0)=>({cp,mate,pv:pv?pv.split(' '):[],cp2:cp-30,mate2:0,pv2:[]});
// 1. e4 e5 2. Qh5 Nc6 3. Qxe5+ Nxe5: White gives the queen for a pawn on move 3.
const g=fromPgn('[TimeControl "300+2"]\n\n1. e4 {[%clk 0:04:59]} e5 {[%clk 0:04:58]} 2. Qh5 {[%clk 0:04:50]} Nc6 {[%clk 0:04:50.4]} 3. Qxe5+ {[%clk 0:00:20]} Nxe5 {[%clk 0:04:40]} 0-1',{you:'w',id:'a'});
const mv=(()=>{const c=new Chess();return g.moves.map(u=>c.move({from:u.slice(0,2),to:u.slice(2,4)}))})(),evals=[ev(30,'e2e4'),ev(30,'e7e5'),ev(30,'g1f3'),ev(0,'b8c6'),ev(0,'f1c4'),ev(-800,'c6e5'),ev(-800,'d2d4')];
const a={evals,J:judge(mv,evals)};
test('clock times are read',()=>{assert.deepEqual(g.clk,[299,298,290,290,20,280]);assert.equal(g.base,300);assert.ok(low(g,4)&&!low(g,2));assert.deepEqual(fromPgn('1. e4 e5 *').clk,[])});
test('a dropped queen is a hanging piece, or time trouble when the clock was low',()=>{assert.equal(slips(g,a,mv)[0].k,'clock');const slow={...g,clk:[]};const s=slips(slow,a,mv);assert.equal(s.length,1);assert.equal(s[0].k,'hang');const d=diagnose([{g:slow,a,mv}]);assert.equal(d.top,'hang');assert.equal(d.share.hang,1)});
const have={due:9,safe:20,puz:99,quick:99,line:5,win:3},d=diagnose([{g:{...g,clk:[]},a,mv}]);
test('trainings fit the time and start with the weakest spot',()=>{for(const m of[5,10,20,40]){const P=plan(m,d,have,{},['fork','pin']),t=P.reduce((x,s)=>x+minutesOf(s),0);assert.ok(t<=m+.5&&t>=m*.6,`${m} min plan takes ${t}`);assert.equal(P[0].type,'due');assert.equal(P[1].type,'safe')}
 assert.deepEqual(plan(10,null,{puz:99,quick:99,line:3,win:3},{},['fork']).map(s=>s.type).includes('puz'),true);assert.ok(plan(10,d,{puz:99},{},['fork']).every(s=>s.type==='puz'))});
test('what was trained today steps back',()=>{const f=diagnose([]),A=plan(5,f,have,{hang:0,tactic:5}),B=plan(5,f,have,{hang:5,tactic:0});assert.equal(A[1].type,'puz');assert.equal(B[1].type,'safe')});
test('goals are honest',()=>{assert.equal(outlook(1140,1500,1).kind,'dream');assert.equal(outlook(1140,1500,1).likely,9);assert.equal(outlook(1140,1200,3).kind,'fine');assert.equal(outlook(1500,1400,1).need,0)});
test('exercise material',()=>{const s=safeItems([{g:{...g},a,mv:mv}]);assert.equal(s.bad.length,0);assert.equal(compare([{g,a,mv}]),null);assert.deepEqual(winItems([{g,a,mv}]),[]);for(const b of BASICS)assert.ok(new Chess(b.fen).moves().length)});
