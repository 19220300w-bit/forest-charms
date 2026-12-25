const effects={row:'Ветер по горизонтали',col:'Ветер по вертикали',boom:'Вспышка',rain:'Радуга',fly:'Светлячок'};
const goalName=(g,place)=>g.id==='ice'?place.shell.task:g.id==='bonus'?'Бонусы':g.id==='chain'?'Каскады':place.names[g.id];
function countCascade(s){
 const g=s.goals.find(x=>x.id==='chain');
 if(g)g.n=Math.min(g.max,g.n+1)
}
const won=s=>s.goals.every(g=>g.n>=g.max);
function start(level,prev=[],r=Math.random){
 const colors=shuffle([0,1,2,3,4,5],r),pick=n=>Math.floor(n*r());
 const count=level===1?6:Math.min(10,4+pick(4)+Math.floor(level/4));
 const locks={};
 // Keep the ice spread out so every shell has an exposed side.
 let pos=level===1?[10,13,25,38,50,53]:shuffle(ids.slice(),r);
 for(const i of pos){
 if(!near(i).some(j=>locks[j]))locks[i]=level>3&&pick(100)<Math.min(45,(level-3)*7)?2:1;
 if(Object.keys(locks).length===count)break
 }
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
 const state={level,goals:g.map(([id,max])=>({id,max,n:0})),b:[]};
 resetBoard(state,r,locks);
 // Give new players an immediately playable fusion.
 if(level===1) {state.b[27].s='row';state.b[28].s='boom'}
 return state
}
function resetBoard(state,r=Math.random,locks=state.b.map(t=>t.h)){
 if(!state.b.length){
   do{state.b=fresh(locks,6,r)}while(moves(state.b).length<4);
   return;
 }
 // Pin whole tokens first so future neighbours take part in match checks.
 const pinned=state.b.map(t=>t.h||t.s?t:null);
 const free=ids.filter(i=>!pinned[i]);
 const colors=[0,1,2,3,4,5];
 for(let attempt=0;attempt<128;attempt++){
   const b=pinned.slice();
   for(const i of free){
     const c=shuffle(colors,r).find(c=>!patterns[i].some(p=>p.every(j=>b[j]?.h===0&&b[j].c===c)));
     if(c===undefined)break;
     b[i]=tile(c);
   }
   if(!b.includes(null)&&moves(b).length>=4){
     state.b=b;
     return;
   }
 }
 // Keep the valid original intact if an unusually constrained board cannot be filled.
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
 score+=near(k).filter(n=>b[n].h).length*4;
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
function wave(state, groups, action=[], r=Math.random) {
  const b=state.b, clear=new Set(), damage=new Set(), born=new Map(), triggers=[];
  const [center, source]=action;
  const combo=center!==source && b[center]?.s && b[source]?.s
    ? duoKey(b[center].s, b[source].s) : '';
  function inc(id) {
    for(const g of state.goals) if(g.id===id) g.n=Math.min(g.n+1,g.max);
  }
  function hit(i) {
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
    const pool=shuffle(ids.filter(j=>!damage.has(j)&&!clear.has(j)&&filter(j)),r);
    const target=pool.find(j=>b[j].h)
      ??pool.find(j=>state.goals.some(g=>g.id===b[j].c && g.n<g.max))
      ??pool[0];
    if(target!==undefined) {
      triggers.push({s:'fly',i,target});
      hit(target);
    }
    return target;
  }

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
    for(const j of near(i)) if(b[j].h) damage.add(j);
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
  for(const i of damage) if(--b[i].h===0) inc('ice');
  for(const i of clear) {
    inc(b[i].c);
    if(born.has(i)) { b[i].s=born.get(i); inc('bonus'); }
    else b[i]=null;
  }
  return {clear,damage,born,triggers,combo};
}
function drop(b,r=Math.random){
 const distance={};
 for(let x=0;x<8;x++){
 let dest=56+x;
 for(let i=dest;i>=x-8;i-=8){
 if(i<0||b[i]?.h){
 const d=(dest-i)/8;
 while(dest>i){b[dest]=tile(Math.floor(r()*6));distance[dest]=d;dest-=8}
 dest=i-8
 }else if(b[i]){
 if(i!==dest){b[dest]=b[i];b[i]=null;distance[dest]=(dest-i)/8}
 dest-=8
 }
 }
 }
 return distance
}
