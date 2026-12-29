// No packages needed. The scripts run together just as they do on the page.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const scripts=['core.js','journey.js','game.js','saves.js','progress.js'];
const {ids,row,col,tile,rng,near,pairs,formations,wave,drop,finishTurn,start,resetBoard,chooseHint,moves,won,
  swap,countCascade,combinations,snapshot,checkedSnapshot,validatedState,ProgressStore}
  =vm.runInThisContext('(()=>{'+scripts.map(read).join('\n')+
  '\nreturn {ids,row,col,tile,rng,near,pairs,formations,wave,drop,finishTurn,start,resetBoard,chooseHint,moves,won,'+
  'swap,countCascade,combinations,snapshot,checkedSnapshot,validatedState,ProgressStore}})()');
const assert=require('node:assert/strict');
function stable(s){
 const b=s.b;assert.equal(b.length,64);
 assert(b.every(t=>t&&Number.isInteger(t.c)&&t.c>=-1&&t.c<=5&&t.h>=0&&t.h<=2));
 assert.equal(formations(b).length,0)
}
for(let [s,spots] of [['',[1,2,3]],['row',[0,1,2,3]],['col',[0,8,16,24]],['rain',[2,3,4,5,6]],['fly',[0,1,8,9]],['boom',[0,8,16,17,18]],['boom',[2,3,4,11,19]],['boom',[1,8,9,10,17]]]){
 const b=ids.map(i=>tile(spots.includes(i)?0:1+i));
 const groups=formations(b);assert.equal(groups.length,1);assert.equal(groups[0].s,s);
 let obj=wave({b,goals:[]},groups);assert.equal(obj.clear.size,spots.length);
 if(s)assert.equal(obj.born.size,1);
}
const b0=ids.map(i=>tile(i));b0[0].h=2;b0[1].s='row';b0[3].s='boom';b0[11].s='col';
let iceS={b:b0,goals:[{id:'ice',n:0,max:1}]};
const res=wave(iceS,[],[1,1]);
assert.equal(res.triggers.length,3);assert.equal(b0[0].h,1);assert.equal(iceS.goals[0].n,0);drop(b0);
b0[1].s='row';wave(iceS,[],[1,1]);assert.equal(b0[0].h,0);assert.equal(iceS.goals[0].n,1);
const r=rng(9401);let stages=[],prev=[],resets=0;
for(let n=1;n<=300;n++){
 const s=start(n,prev,r),b=s.b;stable(s);assert(moves(b).length>=4);prev=s.goals;let turns=0;
 while(!won(s)&&turns<300){
 let a=chooseHint(s);
 if(!a){const k=b.findIndex(t=>t.s);if(k>=0)a=[k,k];else{resetBoard(s,r);resets++;b.splice(0,64,...s.b);s.b=b;continue}}
 let [i,j]=a;
 assert(!b[i].h&&!b[j].h);swap(b,i,j);
 const before=s.goals[1].n;let groups=formations(b),action=[j,i];
 assert(groups.length||b[i].s||b[j].s);let depth=0;
 do{
 wave(s,groups,action,r);drop(b,r,s);depth++;
 action=[];groups=formations(b);
 if(depth===2)countCascade(s);
 }while(groups.length);
 finishTurn(s,depth,before,r);stable(s);turns++
 }
 assert(won(s),'level '+n);stages.push(turns);
}
console.log('300 levels, first 20',stages.slice(0,20),'mean',stages.reduce((a,b)=>a+b)/stages.length,'max',Math.max(...stages),'resets',resets);

{
const assert=require('node:assert/strict');
let tested=new Set(), total=0;
for(const a of ['row','col','rain','boom','fly'])for(const b of ['row','col','rain','boom','fly']){
 for(const [i,j] of [[27,28],[28,27],[0,1],[8,0],[55,63],[63,62],[32,40]]) {
   const board=ids.map(k=>tile((row(k)+col(k))%6));
   board[i].s=a;board[j].s=b;
   const state={b:board,goals:[{id:'ice',n:0,max:10}]};
   const partnerColor=b==='rain'?board[i].c:board[j].c;
   const targets=ids.filter(k=>board[k].c===partnerColor);
   assert.deepEqual(chooseHint(state),[i,j].sort((a,b)=>a-b));
   swap(board,i,j);
   const {clear,combo,triggers}=wave(state,[],[j,i],rng(521));
   assert(combinations[combo]);tested.add(combo);total++;
   assert(clear.has(i)&&clear.has(j));
   if(combo==='boom-boom')assert.deepEqual(clear,new Set(ids.filter(k=>Math.abs(row(k)-row(j))<=2&&Math.abs(col(k)-col(j))<=2)));
   if(combo==='row-row')assert.equal(clear.size,22);
   if(combo==='boom-row')assert.deepEqual(clear,new Set(ids.filter(k=>Math.abs(row(k)-row(j))<=1||Math.abs(col(k)-col(j))<=1)));
   if(combo==='fly-fly')assert.equal(clear.size,7);
   if(combo==='fly-row'||combo==='boom-fly')assert.equal(triggers.filter(t=>t.s==='fly').length,3);
   if(combo==='fly-row')assert(clear.size>=24);
   if(combo==='rain-rain')assert.equal(clear.size,64);
   if(combo.includes('rain'))for(const t of targets)assert(clear.has(t));
 }
}
assert.equal(tested.size,10);
const icy=ids.map(i=>tile(i%6));
icy[10].s=icy[11].s='rain';icy[0].h=2;icy[40].h=1;icy[4].s='boom';
const s={b:icy,goals:[{id:'ice',n:0,max:2}]};
const hit=wave(s,[],[11,10]);
assert.equal(hit.damage.size,2);assert.equal(hit.clear.size,62);
assert.equal(icy[0].h,1);assert.equal(icy[40].h,0);assert.equal(s.goals[0].n,1);
assert.equal(hit.triggers.filter(v=>v.s==='boom').length,1);
const single=ids.map(k=>tile(k%6));
single[2].s='boom';single[3].s='fly';
const chained=wave({b:single,goals:[]},[],[2,2]);
assert(!chained.combo);assert(chained.triggers.some(t=>t.s==='fly'));
console.log(total,'fusion tests,',tested.size,'combinations, ice and chain reaction OK');
}

for(let n=1;n<=1000;n++){
  const state=start(n,[],r);
  const selectable=state.b.filter(t=>!t.h&&t.c>=0);
  for(const t of selectable.slice(0,n%selectable.length))t.s=['fly','rain','row','boom','col'][n%5];
  const original=structuredClone(state);
  resetBoard(state,r);
  assert.deepEqual(original.goals,state.goals);
  original.b.forEach((t,i)=>{if(t.c===-1||t.h||t.s)assert.deepEqual(state.b[i],t)});
  assert(moves(state.b).length>=4);
  assert.deepEqual(checkedSnapshot(snapshot(state)).state,state);
}
console.log('1000 shuffles including dense bonuses, goals, blockers, legal moves and JSON OK');
const atlas=JSON.parse(read('previews.json'));
for(const file of fs.readdirSync(path.join(__dirname,'..')).filter(f=>f.endsWith('.webp')&&!f.startsWith('piece-'))){
  const bytes=Buffer.from(atlas[file.slice(0,-5)],'base64');
  assert.equal(bytes.subarray(8,12).toString(),'WEBP',file);
}
for(const [,name] of read('index.html').matchAll(/<script src="\.\/([\w.-]+)"/g)){
  assert(read('sw.js').includes("'"+name+"'"));
  new vm.Script(read(name),{filename:name});
}
new vm.Script(read('sw.js'));
const sample=start(22,[],r);
for(const bad of [
  {...sample,b:sample.b.slice(1)}, {...sample,level:0}, {...sample,level:1.2},
  {...sample,b:sample.b.map(t=>({...t,s:'invalid'}))},
  {...sample,goals:sample.goals.map(g=>({...g,n:g.max+1}))},
  {...sample,goals:sample.goals.map(g=>({...g,id:'invalid'}))}
])assert.throws(()=>validatedState(bad));

(async()=>{
  const data=new Map(),key='game';
  let full=false;
  const storage={getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k),
    setItem(k,v){if(full)throw Error('quota');data.set(k,v)}};
  const open=()=>new ProgressStore(key,()=>storage);
  const a=open(),b=open();
  data.set(key,JSON.stringify({state:sample,backup:snapshot(start(19,[],r))}));
  assert.deepEqual(a.load(),sample);assert.deepEqual(b.load(),sample);
  for(const level of [31,41,51,61])assert.equal(await a.save(start(level,[],r),{checkpoint:true}),'ok');
  assert.deepEqual(a.history.map(s=>s.state.level),[61,51,41]);
  assert.equal(await b.save(sample,{replace:true}),'conflict');
  let raw=data.get(key);assert.equal(JSON.parse(raw).state.level,61);
  full=true;
  assert.equal(await a.save(sample,{backup:snapshot(sample),replace:true}),'error');
  assert.equal(data.get(key),raw);
  full=false;
  const next=start(62,[],r),write=a.save(next);
  a.stash(storage);
  assert.equal(a.resume(storage).state.level,62);
  next.b[1]=null;
  assert.equal(await write,'ok');
  assert.equal(open().load().level,62);
  data.set(key,'{');
  assert.equal(open().load().level,61);
  data.delete(key+'.previous');
  const broken=open();
  assert.equal(broken.load(),null);
  assert.equal(await broken.save(sample),'damaged');
  assert.equal(data.get(key),'{');
  data.set(key,JSON.stringify({state:{},backup:snapshot(start(19,[],r))}));
  assert.equal(open().load().level,19);
  const denied=new ProgressStore(key,()=>{throw Error('denied')});
  assert.equal(denied.load(),null);
  assert.equal(await denied.save(sample),'error');
  console.log('Legacy saves, concurrent tabs, checkpoints, storage failures, reload and recovery OK');
})().catch(error=>{console.error(error);process.exitCode=1});
