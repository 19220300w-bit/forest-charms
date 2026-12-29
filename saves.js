// File format stays independent of the display name and artwork.
const saveFormat = 'forest-charms';
const formatVersion = 2;
const maxFileBytes = 64 * 1024;

function invalidSave() {
  throw new Error('Файл повреждён или содержит неверные игровые данные.');
}

// Build new objects from allowed values only. File contents never become markup.
function validatedState(value) {
  const integer = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
  const isColor = c => integer(c, 0, 5);
  if (!value || !integer(value.level, 1, 999999999) ||
      !Array.isArray(value.b) || value.b.length !== size ||
      !Array.isArray(value.goals) || value.goals.length !== 3) invalidSave();

  const shape=value.shape??'square';
  if(!['square',...forms].includes(shape))invalidSave();
  const active=masks[shape];
  const b = value.b.map((t,i) => {
    if(!active.includes(i)){
      if(t?.c!==-1||t.h!==0||t.s!=='')invalidSave();
      return tile(-1);
    }
    if (!t || !isColor(t.c) || !integer(t.h, 0, 2) ||
        !['','row','col','rain','boom','fly'].includes(t.s) || (t.h && t.s)) invalidSave();
    return tile(t.c, t.h, t.s);
  });
  const goals = value.goals.map(g => {
    if (!g || !(isColor(g.id) || ['ice','bonus','chain',...challenges].includes(g.id)) ||
        !integer(g.max, 1, 100) || !integer(g.n, 0, g.max)) invalidSave();
    return {id:g.id, max:g.max, n:g.n};
  });
  const ice = goals.find(g => g.id === 'ice');
  if (!ice || ice.max > 10 || ice.max - ice.n !== b.filter(t => t.h).length ||
      !goals.some(g => isColor(g.id)) || new Set(goals.map(g => g.id)).size !== 3 ||
      pairs.some(([i,j]) => b[i].h && b[j].h) || formations(b).length) invalidSave();
  const level=value.level,seed=value.seed??0;
  if(!integer(seed,0,0xffffffff))invalidSave();
  const s={level,seed,shape,goals,b};
  const unique=(v,choices)=>{
    if(!Array.isArray(v)||v.length>choices.length||v.some(x=>!choices.includes(x))||new Set(v).size!==v.length)invalidSave();
    return v.slice();
  };
  if(shape!=='square'&&(shape!==shapeAt(level,seed)||b.some((t,i)=>t.h&&centre(i))))invalidSave();
  const kind=shape==='square'?null:challengeAt(level);
  const trialGoal=goals.find(g=>challenges.includes(g.id));
  if(kind){
    const t=value.trial,g=goals[1];
    if(!t||t.kind!==kind||trialGoal!==g||g.id!==kind||!isColor(goals[0].id))invalidSave();
    const spots=unique(t.spots,active),seals=unique(t.seals,active);
    const max={cargo:2,gems:7,paint:active.length,wings:5,keys:3,gates:10,ivy:g.max};
    if(g.max!==max[kind]||(kind==='ivy'&&!integer(g.max,4,7))||
       spots.length!==(kind==='gates'?0:g.max-g.n))invalidSave();
    if(kind==='cargo'&&(new Set(spots.map(col)).size!==spots.length||spots.some(i=>
        ![3,4].includes(col(i))||row(i)<2||!active.includes(i+8))))invalidSave();
    if(seals.length!==(kind==='keys'&&spots.length?3:0)||seals.some(i=>!b[i].h)||
       (kind!=='paint'&&spots.some(i=>b[i].h)))invalidSave();
    s.trial={kind,spots,seals};
  }else if(value.trial!=null||trialGoal)invalidSave();
  if(value.book===undefined&&value.shape===undefined)return travel(s);
  const {run,charge,book}=value;
  if(!run||typeof run.assisted!=='boolean'||typeof run.finished!=='boolean'||!integer(run.used,0,3)||
     (run.finished&&!won(s))||!Array.isArray(charge)||charge.length!==2||
     charge.some((n,i)=>!integer(n,0,costs[i]))||!book)invalidSave();
  s.book=newBook();
  s.charge=charge.slice();
  s.run={assisted:run.assisted,used:run.used,finished:run.finished};
  for(const [id,,,,,,,limit] of medals){
    if(typeof s.book[id]!=='number')continue;
    if(!integer(book[id],0,limit))invalidSave();
    s.book[id]=book[id];
  }
  s.book.shapes=unique(book.shapes,forms);
  s.book.trials=unique(book.trials,challenges);
  s.book.combos=unique(book.combos,Object.keys(combinations));
  if(book.equipped!==''&&!earned(s.book).some(m=>m[0]===book.equipped))invalidSave();
  s.book.equipped=book.equipped;
  return s;
}
function snapshot(boardState) {
  return {game:saveFormat, version:formatVersion, savedAt:new Date().toISOString(), state:validatedState(boardState)};
}
function checkedSnapshot(data) {
  if (data?.game !== saveFormat) throw new Error('Выберите JSON-файл, экспортированный из «Природных чар».');
  if (![1,formatVersion].includes(data.version)) throw new Error('Эта версия сохранения пока не поддерживается.');
  if (typeof data.savedAt !== 'string' || !Number.isFinite(Date.parse(data.savedAt))) invalidSave();
  return {game:saveFormat, version:formatVersion, savedAt:data.savedAt, state:validatedState(data.state)};
}
async function readSnapshot(file) {
  if (!file.size) throw new Error('Файл пуст. Выберите другое сохранение.');
  if (file.size > maxFileBytes) throw new Error('Файл слишком большой. Выберите сохранение до 64 КБ.');
  let data;
  try {
    data = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('Не удалось прочитать JSON. Проверьте файл и повторите попытку.');
  }
  return checkedSnapshot(data);
}
function downloadSnapshot(boardState) {
  const data = snapshot(boardState);
  const blob = new Blob([JSON.stringify(data)], {type:'application/json'});
  const a = document.createElement('a');
  const stamp = data.savedAt.slice(0,19).replace(/:/g,'-');
  a.href = URL.createObjectURL(blob);
  a.download = 'nature-charms-level-' + data.state.level + '-' + stamp + 'Z.json';
  a.hidden = true;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
