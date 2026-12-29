const effects={row:'Ветер по горизонтали',col:'Ветер по вертикали',boom:'Вспышка',rain:'Радуга',fly:'Светлячок'};
const goalName=(g,place)=>trials[g.id]?.[0]??(g.id==='ice'?place.shell.task:g.id==='bonus'?'Бонусы':g.id==='chain'?'Каскады':place.names[g.id]);
function countCascade(s){
 const g=s.goals.find(x=>x.id==='chain');
 if(g)g.n=Math.min(g.max,g.n+1)
}
const won=s=>s.goals.every(g=>g.n>=g.max);
function start(level,prev=[],r=Math.random,from){
 // Version 1 saves carry no shuffle seed. Give each resumed journey a fresh order.
 const priorSeed=from?.shape==='square'&&from.seed===0?undefined:from?.seed;
 const seed=priorSeed??Math.floor(r()*0x100000000);
 const shape=shapeAt(level,seed),mask=masks[shape];
 const colors=shuffle([0,1,2,3,4,5],r),pick=n=>Math.floor(n*r());
 const limit=level===1?6:Math.min(10,4+pick(4)+Math.floor(level/4));
 const locks={};
 const pos=level===1?[10,13,25,38,50,53]:shuffle(mask.filter(i=>!centre(i)),r);
 for(const i of pos){
   if(!near(i).some(j=>locks[j]))locks[i]=level>3&&pick(100)<Math.min(45,(level-3)*7)?2:1;
   if(Object.keys(locks).length===limit)break;
 }
 const count=Object.keys(locks).length;
 const goalType=level===3?'bonus':level===5?'chain':level<4?colors[1]:[colors[1],colors[1],'bonus','chain'][pick(4)];
 let g=level===1?[[0,12],[4,10],['ice',6]]:[[colors[0],10+pick(6)+Math.min(12,level)], [goalType,0],['ice',count]];
 if(level>1){
 if(prev.some(a=>a.id===g[0][0])&&prev.some(a=>a.id===g[1][0]))g[0][0]=colors[2];
 g[1][1]=goalType==='chain'?3+pick(3)+Math.min(3,Math.floor(level/9)):goalType==='bonus'?2+pick(2)+Math.min(3,Math.floor(level/7)):8+pick(5)+Math.min(level,10)
 }
 // A gentler opening and a slightly harder finale for later chapters.
 if(level>27){
   const offset=[-2,-1,0,1,0,-1,0,1,1,2][(level-1)%10];
   g[0][1]+=offset;
   if(typeof goalType==='number')g[1][1]+=offset;
   else if(Math.abs(offset)===2)g[1][1]+=Math.sign(offset);
 }
 const state={level,seed,shape,goals:g.map(([id,max])=>({id,max,n:0})),b:[]};
 resetBoard(state,r,locks);
 newTrial(state,r);
 travel(state,from);
 // Give new players an immediately playable fusion.
 if(level===1) {state.b[27].s='row';state.b[28].s='boom'}
 return state
}
// Every new silhouette has the same unlocked centre. A constructive shuffle
// reserves a swap that makes a wind and drops three equal pieces into a column.
// This makes colour, bonus and cascade goals reachable even on a dry board.
function plannedSwap(s,b,r){
 const needed=s.goals.filter(g=>typeof g.id==='number'&&g.n<g.max).map(g=>g.id);
 const colors=[...needed,...shuffle([0,1,2,3,4,5].filter(k=>!needed.includes(k)),r)];
 const [a,c,d,e,f]=colors;
 const plan=[[c,d,e,f],[c,d,e,f],[a,a,d,a],[c,f,a,e]];
 if(ids.some(i=>centre(i)&&b[i]))return false;
 for(const i of ids)if(centre(i))b[i]=tile(plan[row(i)-2][col(i)-2]);
 return true;
}
function resetBoard(state,r=Math.random,locks=state.b.map(t=>t.h)){
 const mask=masks[state.shape||'square'],initial=!state.b.length;
 if(initial)for(let n=0;n<40;n++){
   const b=fresh(locks,6,r,mask);
   if(moves(b).length>=4){state.b=b;return}
 }
 const pinned=initial?ids.map(i=>!mask.includes(i)?tile(-1):locks[i]?tile(0,locks[i]):null)
                     :state.b.map(t=>blocked(t)||t.s?t:null);
 const colors=[0,1,2,3,4,5];
 let best=null;
 for(let attempt=0;attempt<96;attempt++){
   const b=pinned.slice();
   if(attempt<48)plannedSwap(state,b,r);
   for(const i of mask){
     if(b[i])continue;
     const c=shuffle(colors,r).find(c=>!patterns[i].some(p=>p.every(j=>b[j]?.h===0&&b[j].c===c)));
     if(c===undefined)break;
     b[i]=tile(c);
   }
   if(b.includes(null)||formations(b).length)continue;
   const choices=moves(b).length;
   if(choices>=4){state.b=b;return}
   if(choices)best=b;
 }
 if(best&&!initial){state.b=best;return}
 if(!initial&&state.b.some(t=>t.s))return; // A pinned power is always directly playable.
 // A last-resort deterministic rescue for an unlucky fill, including old boards.
 const b=fresh(locks,6,rng(545),mask);
 const free=mask.filter(i=>!b[i].h);
 if(!initial)for(const i of mask)if(state.b[i].h)b[i]=state.b[i];
 for(const i of free){if(moves(b).length>=4)break;b[i].s='row'}
 state.b=b;
}
function chooseHint(state){
 const b=state.b;
 const duo=comboPair(b);
 if(duo)return duo;
 let best=null,rank=-1;
 for(const [i,j] of moves(b)){
 if(b[i].s||b[j].s)return b[i].s?[i,j]:[j,i];
 swap(b,i,j);
 let score=0;
 for(const g of formations(b)){
 score+=g.s?10:0;
 for(const k of g.cells){
 score+=near(k).filter(n=>b[n].h&&!state.trial?.seals.includes(n)).length*4;
 const t=state.trial;
 if(t?.spots.includes(k))score+=16;
 if(t?.kind==='cargo'&&t.spots.some(i=>col(k)===col(i)&&k>i))score+=24;
 if(t?.kind==='gates'&&[3,4].includes(col(k))&&row(k)>=4)score+=12;
 if(state.goals.some(a=>a.id===b[k].c&&a.n<a.max))score++
 }
 }
 swap(b,i,j);
 if(score>rank){rank=score;best=[i,j]}
 }
 return best
}
const bonusKind = s => s === 'col' ? 'row' : s;
const duoKey = (a,b) => [a,b].map(bonusKind).sort().join('-');
const combinations = {
  'boom-row': ['Ураган', 'Три ряда и три столбца через точку обмена.'],
  'row-row': ['Вихрь', 'Ряд и столбец через каждую из двух фишек.'],
  'boom-boom': ['Сверхновая', 'Большая вспышка в квадрате 5 × 5.'],
  'fly-fly': ['Рой', 'Пять светлячков летят к разным целям.'],
  'fly-row': ['Порыв', 'Светлячки очищают три разные линии.'],
  'boom-fly': ['Искры', 'Три светлячка создают вспышки у целей.'],
  'rain-row': ['Северное сияние', 'Фишки цвета ветра очищают линии.'],
  'boom-rain': ['Звездопад', 'Фишки цвета вспышки взрываются.'],
  'fly-rain': ['Млечный путь', 'Фишки цвета светлячка выпускают новых светлячков.'],
  'rain-rain': ['Природные чары', 'Очищают поле и снимают по одному слою со всех преград.']
};
function comboPair(b) {
  return pairs.find(([i,j]) => b[i].s && b[j].s && !b[i].h && !b[j].h);
}

// A wave handles a simultaneous group of hits. Sets keep hits on ice and
// collected pieces unique even when several overlapping effects reach them.
function wave(state, groups, action=[], r=Math.random, helper=null) {
  const b=state.b, clear=new Set(), damage=new Set(), born=new Map(), triggers=[];
  const [center, source]=action;
  const combo=center!==source && b[center]?.s && b[source]?.s
    ? duoKey(b[center].s, b[source].s) : '';
  function inc(id) {
    for(const g of state.goals) if(g.id===id) g.n=Math.min(g.n+1,g.max);
  }
  const sealed=i=>state.trial?.seals.includes(i);
  function hit(i) {
    if(hole(b[i])||sealed(i))return;
    if(b[i].h) damage.add(i);
    else clear.add(i);
  }
  function line(n) {
    if(n<0 || n>=16) return;
    lines[n].forEach(hit);
    triggers.push({s:n<8?'row':'col',i:lines[n][3]});
  }
  function cross(i,width) {
    for(let k=-width;k<=width;k++) {
      if(row(i)+k>=0 && row(i)+k<N) line(row(i)+k);
      if(col(i)+k>=0 && col(i)+k<N) line(N+col(i)+k);
    }
  }
  function blast(i,radius=1) {
    for(const j of ids)
      if(Math.abs(row(i)-row(j))<=radius && Math.abs(col(i)-col(j))<=radius) hit(j);
    triggers.push({s:'boom',i,radius});
  }
  function fly(i, filter=()=>true) {
    const pool=shuffle(ids.filter(j=>!hole(b[j])&&!sealed(j)&&!damage.has(j)&&!clear.has(j)&&filter(j)),r);
    const target=pool.find(j=>b[j].h)
      ??pool.find(j=>state.goals.some(g=>g.id===b[j].c && g.n<g.max))
      ??pool[0];
    if(target!==undefined) {
      triggers.push({s:'fly',i,target});
      hit(target);
    }
    return target;
  }

  if(helper){helper.lines.forEach(line);helper.hits.forEach(hit)}
  for(const i of action) if(b[i].s) hit(i);
  for(const g of groups) {
    for(const i of g.cells) hit(i);
    if(g.s) {
      const place=[...action,g.center,...g.cells].find(i=>g.cells.has(i)&&!b[i].s);
      if(place!=null) born.set(place,g.s);
    }
  }

  // Only a direct swap fuses two powers. Both inputs are consumed once.
  if(combo) {
    switch(combo) {
      case 'row-row': cross(center,0); cross(source,0); break;
      case 'boom-row': cross(center,1); break;
      case 'boom-boom': blast(center,2); break;
      case 'fly-fly':
        for(let k=0;k<5;k++) fly(center);
        break;
      case 'boom-fly':
        for(let k=0;k<3;k++) {
          const dest=fly(center);
          if(dest!=null) blast(dest);
        }
        break;
      case 'fly-row': {
        const horizontal=action.some(i=>b[i].s==='row');
        const axis=horizontal?row:col;
        const used=new Set();
        for(let k=0;k<3;k++) {
          const dest=fly(center,j=>!used.has(axis(j)));
          if(dest==null) break;
          used.add(axis(dest));
          line((horizontal?0:N)+axis(dest));
        }
        break;
      }
      case 'rain-rain':
        ids.forEach(hit);
        triggers.push({s:'aurora',i:center});
        break;
      default: {
        const partner=b[action.find(i=>b[i].s!=='rain')];
        const copies=ids.filter(i=>b[i].c===partner.c && !action.includes(i));
        copies.forEach(hit);
        const open=[...copies.filter(i=>!b[i].h),action.find(i=>b[i]===partner)];
        for(const [k,i] of open.entries()) {
          if(partner.s==='boom') blast(i);
          else if(partner.s==='fly') fly(i);
          else line((k%2===0)===(partner.s==='row')?row(i):N+col(i));
        }
      }
    }
  }

  // Iteration visits bonuses reached by earlier effects in the same wave.
  for(const i of clear) {
    const t=b[i];
    for(const j of near(i)) if(b[j].h&&!sealed(j)) damage.add(j);
    if(!t.s || (combo && action.includes(i))) continue;
    if(t.s==='row') line(row(i));
    if(t.s==='col') line(N+col(i));
    if(t.s==='boom') blast(i);
    if(t.s==='rain') {
      const other=action.find(j=>j!==i);
      const color=action.includes(i)&&other!=null?b[other].c:t.c;
      ids.filter(j=>b[j].c===color).forEach(hit);
      triggers.push({i,s:t.s});
    }
    if(t.s==='fly') fly(i);
  }
  trialHits(state,clear);
  recordWave(state,combo,born.size);
  for(const i of damage) if(--b[i].h===0) inc('ice');
  for(const i of clear) {
    inc(b[i].c);
    if(born.has(i)) { b[i].s=born.get(i); inc('bonus'); }
    else b[i]=null;
  }
  return {clear,damage,born,triggers,combo};
}
function crossedGate(i,d){
 return (col(i)===3||col(i)===4)&&row(i)>=4&&row(i)-d<4;
}
function drop(b,r=Math.random,state){
 const distance={},portal=state?.trial?.kind==='gates';
 for(let x=0;x<N;x++){
   const lane=portal?gateLanes[x]:lines[N+x];
   let dest=N-1;
   for(let n=dest;n>=-1;n--){
     const token=b[lane[n]];
     if(n<0||(token&&blocked(token))){
       const d=dest-n;
       while(dest>n){
         const index=lane[dest--];
         b[index]=tile(Math.floor(r()*6));distance[index]=d;
       }
       dest=n-1;
     }else if(token){
       if(n!==dest){b[lane[dest]]=token;b[lane[n]]=null;distance[lane[dest]]=dest-n}
       dest--;
     }
   }
 }
 if(portal){
   const goal=state.goals[1];
   for(const [index,d] of Object.entries(distance))if(crossedGate(+index,d))goal.n=Math.min(goal.max,goal.n+1);
 }
 return distance;
}
