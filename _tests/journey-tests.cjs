// Run with Node 22+. Exercise only actions available to a player.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const sources=['core','journey','game','saves'].map(f=>fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8'));
const names='forms,shapeAt,challenges,challengeAt,earned,medals,combinations,summon,ids,centre,blocked,hole,swap,formations,resetBoard,wave,drop,chooseHint,start,countCascade,finishTurn,recordVictory,recordWave,snapshot,checkedSnapshot,validatedState,restoreAwards,rng,moves,won';
const game=vm.runInThisContext('(()=>{'+sources.join('\n')+'\nreturn {'+names+'}})()');
const {forms,shapeAt,challenges,challengeAt,earned,medals,combinations,summon,ids,centre,blocked,hole,swap,formations,resetBoard,wave,drop,chooseHint,start,countCascade,finishTurn,recordVictory,recordWave,snapshot,checkedSnapshot,validatedState,restoreAwards,rng,moves,won}=game;
const random=rng(4865);
for(let seed=0;seed<100;seed++){
 let last='square';
 for(let round=0;round<50;round++){
   const seen=new Set();
   for(let i=0;i<5;i++){
     const shape=shapeAt(2+5*round+i,seed);
     assert.notEqual(shape,last);
     seen.add(shape);last=shape;
   }
   assert.equal(seen.size,5);
 }
}
function roundtrip(s){assert.deepEqual(checkedSnapshot(JSON.parse(JSON.stringify(snapshot(s)))).state,s)}
function act(s,action,helper,r){
 const before=s.goals[1].n;
 if(action.length)swap(s.b,...action);
 let groups=formations(s.b),depth=0;
 assert(helper||groups.length||action.some(i=>s.b[i].s));
 do{
   if(depth===1)countCascade(s);
   const hit=wave(s,groups,action.slice().reverse(),r,helper);
   for(const i of hit.clear)assert(!hole(s.b[i]));
   drop(s.b,r,s);depth++;
   groups=formations(s.b);action=[];helper=null;
   assert(depth<100);
 }while(groups.length);
 finishTurn(s,depth,before,r);
 return depth;
}
const seen=new Set(),n=Number(process.argv[2]||700);
let longest=0,helpers=0,shuffles=0;
for(let i=1;i<=n;i++){
 const level=10*i,s=start(level,[],random);
 const key=s.shape+'-'+s.trial.kind;
 seen.add(key);
 assert.equal(challengeAt(level),s.trial.kind);
 assert(!start(level+1,[],random).trial);
 assert.equal(formations(s.b).length,0);
 assert(moves(s.b).length>=4);
 assert(ids.filter(centre).every(j=>!blocked(s.b[j])));
 roundtrip(s);
 // A repeatable way forward exists with no initial powers or charges.
 resetBoard(s,random);
 assert(moves(s.b).some(([a,b])=>a===36&&b===44));
 const depth=act(s,[44,36],null,random);
 assert(depth>=2||s.trial.kind==='gates');
 assert(s.charge.every(Boolean));
 let turns=1;
 while(!won(s)&&turns<320){
   let helper=null;
   if(s.charge[1]===5)helper=summon(s,1,random);
   if(!helper&&s.charge[0]===4)helper=summon(s,0,random);
   let move=helper?[]:chooseHint(s);
   if(!move||(!helper&&turns%12===0)){
     resetBoard(s,random);move=chooseHint(s);shuffles++;
   }
   assert(move,key);
   if(helper)helpers++;
   act(s,move,helper,random);turns++;
   if(turns%7===0)roundtrip(s);
 }
 assert(won(s),key+' level '+level);
 longest=Math.max(longest,turns);
 recordVictory(s,'cats');recordVictory(s,'cats');
 assert.equal(s.book.wins,1);
 roundtrip(s);
 const next=start(level+1,s.goals,random,s);
 assert.deepEqual(next.charge,s.charge);
 assert.deepEqual(next.book,s.book);
 assert(!next.run.finished);
}
assert.equal(seen.size,forms.length*challenges.length);
console.log(n,'trials passed across',seen.size,'combinations of shape and trial. Max turns',longest,'helpers',helpers,'shuffles',shuffles);
const sample=start(50,[],random),bad=change=>{const s=structuredClone(sample);change(s);assert.throws(()=>validatedState(s))};
bad(s=>s.b[s.b.findIndex(hole)].c=2);
bad(s=>s.charge=[5,0]);
bad(s=>s.trial.spots[1]=s.trial.spots[0]);
bad(s=>s.trial.seals=[]);
bad(s=>s.book.equipped='fusion');
bad(s=>s.book.shapes=['heart','heart']);
bad(s=>s.run.finished=true);
const legacy=start(1,[],random);
const old={game:'forest-charms',savedAt:new Date().toISOString(),version:1,state:{level:12,goals:legacy.goals,b:legacy.b}};
const converted=checkedSnapshot(old).state;
assert.deepEqual(converted.b,old.state.b);assert.deepEqual(converted.goals,old.state.goals);
assert.equal(converted.shape,'square');roundtrip(converted);
for(const combo of Object.keys(combinations))recordWave(sample,combo,5);
assert.deepEqual(sample.charge,[4,5]);assert.equal(earned(sample.book).length,4);
sample.book.equipped='rainbow';
restoreAwards(converted,sample);restoreAwards(converted,sample);
assert.deepEqual(converted.book,sample.book);roundtrip(converted);
const seals=sample.trial.seals.slice(),layers=sample.b.map(t=>t.h);
const use=summon(sample,1,random);
assert(!summon(sample,1,random));
act(sample,[],use,random);
for(const i of ids)assert.equal(sample.b[i].h,seals.includes(i)?layers[i]:Math.max(0,layers[i]-1));
roundtrip(sample);
const locked=start(10,[],random);
locked.b.forEach(t=>t.h=0);
locked.b[35].h=2;
wave(locked,[],[],random,{hits:[43,51],lines:[]});
assert.equal(locked.trial.spots[0],19);
const gates=start(60,[],random),above=gates.b[28];
gates.b[35]=null;drop(gates.b,random,gates);
assert.equal(gates.b[35],above);assert.equal(gates.goals[1].n,1);
console.log('Charges, locked gates, delivery, album, legacy import and invalid save checks passed');
