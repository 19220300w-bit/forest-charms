const $=id=>document.getElementById(id),icon=(id,cl='')=>'<svg class="'+cl+'" aria-hidden="true"><use href="#'+id+'"/></svg>';
const board=$('board'),guide=$('guide'),end=$('end'),key='forest.charms.v1';
const marks={row:'↔',col:'↕',fly:'✦',rain:'◉',boom:'✹'};
const sleep=n=>new Promise(res=>setTimeout(res,n));
const themeKey=key+'.theme';
try{
  const saved=localStorage.getItem(themeKey);
  if(themes.has(saved))activeTheme=saved;
}catch{}
const progress=new ProgressStore(key,()=>localStorage,()=>navigator.locks);
const initial=progress.load();
let resumed;
try{resumed=progress.resume(sessionStorage)}catch{}
window.addEventListener('pagehide',()=>{
 try{progress.stash(sessionStorage)}catch{}
});
let place,state=resumed?.state||initial||start(1),backup=progress.current?.backup,selected=-1,busy=false,drag=null,timer;
function toast(msg,duration=2200){
 clearTimeout(timer);$('toast').textContent=msg;$('toast').classList.toggle('show',!!msg);
 timer=setTimeout(()=>$('toast').classList.remove('show'),duration)
}
if(!document.fullscreenEnabled)$('fullscreen').style.display='none';
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Полный экран недоступен')}};
document.onfullscreenchange=()=>{const a=$('fullscreen');a.innerHTML=icon(document.fullscreenElement?'exit':'full');a.title=document.fullscreenElement?'Выйти из полноэкранного режима':'На весь экран';a.setAttribute('aria-label',a.title)};
const powerLabel={row:'Ветер',boom:'Вспышка',rain:'Радуга',fly:'Светлячок'};
function gem(type){return '<span aria-hidden="true" class="gem '+type+'">'+marks[type]+'</span>'}
function shellArt(location,layers=1){
  if(location===cats)return icon(layers===2?'doubleYarn':'singleYarn','shell yarn');
  if(location===holiday)return icon(layers===2?'twoRibbons':'oneRibbon','shell ribbon');
  if(location===pharmacy)return icon('blister','shell blister');
  return location.id==='ice'?icon('ice','shell ice'):'<i class="shell material" aria-hidden="true"></i>';
}
function goalArt(g,location){
  if(typeof g.id==='number')return '<i class="piece p'+g.id+'"></i>';
  if(g.id==='cargo')return cargoArt(location);
  if(trials[g.id])return icon(g.id);
  if(g.id==='ice')return shellArt(location);
  return icon(g.id==='bonus'?'spark':g.id);
}
$('recipes').innerHTML=Object.entries(combinations).map(([id,[name,description]])=>{
 const [a,b]=id.split('-');
 return '<div class="recipe" data-key="'+id+'"><div class="pair">'+gem(a)+' + '+gem(b)+'</div><div><strong>'+name+'</strong><small>'+powerLabel[a]+' + '+powerLabel[b]+'</small>'+description+'</div></div>';
}).join('');
function openGuide(combos){
 if(busy)return;
 $('basic').setAttribute('aria-pressed',!combos);
 $('combined').setAttribute('aria-pressed',combos);
 $('rules').hidden=combos;
 $('fusions').hidden=!combos;
 const available=new Set();
 for(const [i,j] of pairs){
   const a=state.b[i], b=state.b[j];
   if(a.s && b.s && !a.h && !b.h)available.add(duoKey(a.s,b.s));
 }
 for(const recipe of $('recipes').children){
   const active=available.has(recipe.dataset.key);
   recipe.style.order=active?-1:0;
   recipe.classList.toggle('available',active)
 }
 if(!guide.open)guide.showModal();
 guide.scrollTop=0;
}
// Keep keyboard order in sync with the menu.
const mainMenu=$('gameMenu'), menuButton=$('toggleMenu'), choices=$('choices');
const transfer=$('transfer'), picker=$('saveFile');
let pending=null, readId=0;
function setMenu(open) {
  choices.hidden=!open;
  menuButton.setAttribute('aria-expanded',String(open));
}
menuButton.onclick=()=>setMenu(choices.hidden);
document.addEventListener('pointerdown',e=>{
  if(!mainMenu.contains(e.target))setMenu(false);
});
document.addEventListener('focusin',e=>{
  if(!mainMenu.contains(e.target))setMenu(false);
});
mainMenu.addEventListener('keydown',e=>{
  if(e.key==='Escape') {setMenu(false);menuButton.focus()}
  if(e.key==='ArrowDown'||e.key==='ArrowUp') {
    e.preventDefault();
    setMenu(true);
    const items=Array.from(choices.children),step=e.key==='ArrowDown'?1:-1;
    const current=e.target===menuButton?(step===1?-1:0):items.indexOf(e.target);
    items[(current+step+items.length)%items.length].focus();
  }
});
function openChoice(open) {
  setMenu(false);
  menuButton.focus({preventScroll:true});
  if(busy || drag) {toast('Дождитесь конца хода');return}
  open();
}
$('help').onclick=()=>openChoice(()=>openGuide(false));

const appearance=$('appearance');
$('themeMenu').onclick=()=>openChoice(()=>{
  for(const option of appearance.querySelectorAll('[data-choice]')){
    const id=option.dataset.choice;
    const sample=themes.get(id)(state.level);
    decorate(option,sample,true);
    option.setAttribute('aria-pressed',String(id===activeTheme));
    if(!option.querySelector('.themePieces').childElementCount){
      for(let i=0;i<6;i++){
        const slot=document.createElement('span');
        slot.innerHTML=goalArt({id:i},sample);
        option.querySelector('.themePieces').append(slot);
      }
    }
  }
  appearance.showModal();
  appearance.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  appearance.scrollTop=0;
});
appearance.querySelector('.close').onclick=()=>appearance.close();
appearance.addEventListener('click',event=>{
  const option=event.target.closest('[data-choice]');
  if(!option||busy)return;
  appearance.close();
  const next=option.dataset.choice;
  if(next===activeTheme||!themes.has(next))return;
  activeTheme=next;
  // Redraw the existing state without creating a move or rotating backups.
  renderLevel();
  try{localStorage.setItem(themeKey,activeTheme)}
  catch{toast('Тема включена до закрытия игры',3200)}
});

function saveCard(card, game, time) {
  const heading=document.createElement('strong');
  const destination=appearanceFor(game.level);
  decorate(card,destination,false);
  heading.textContent='Уровень '+game.level+' · '+destination.title;
  const caption=document.createElement('small');
  caption.textContent=time ? new Date(time).toLocaleString('ru-RU',{dateStyle:'medium',timeStyle:'short'}) : 'Текущая партия';
  const goalsList=document.createElement('div');
  goalsList.className='saveGoals';
  for(const g of game.goals) {
    const item=document.createElement('span');
    const img=document.createElement('span');
    img.className='gicon';
    img.innerHTML=goalArt(g,destination);
    item.append(img,document.createTextNode(g.n+' / '+g.max));
    item.setAttribute('aria-label',goalName(g,destination)+' '+g.n+' из '+g.max);
    goalsList.append(item);
  }
  card.replaceChildren(heading,caption,goalsList);
}
function notice(message='',error=false) {
  const node=$('transferNotice');
  node.textContent=message;
  node.classList.toggle('error',error);
  if(message) node.scrollIntoView({block:'nearest'});
}
function showFiles() {
  pending=null;
  readId++;
  picker.value='';
  $('filesPane').hidden=false;
  $('previewPane').hidden=true;
  $('transferTitle').textContent='Сохранения';
  $('undoImport').hidden=!backup;
  if(backup) $('undoImport').textContent='Вернуть предыдущую партию · Уровень '+backup.state.level;
  $('history').hidden=!progress.history.length;
  $('history').open=false;
  $('chapters').replaceChildren();
  for(const saved of progress.history){
    const button=document.createElement('button');
    button.textContent='Уровень '+saved.state.level+' · '+appearanceFor(saved.state.level).title;
    button.onclick=()=>{readId++;preview(saved,true)};
    $('chapters').append(button);
  }
  saveCard($('currentCard'),state);
  notice();
  transfer.scrollTop=0;
}
$('saves').onclick=()=>openChoice(()=>{
  clearChoice();
  showFiles();
  transfer.showModal();
});
transfer.querySelector('.close').onclick=()=>transfer.close();
transfer.addEventListener('close',()=>{readId++;pending=null;picker.value=''});
$('exportSave').onclick=()=>{
  try { downloadSnapshot(state);notice('Файл подготовлен. Передайте его на другое устройство.') }
  catch { notice('Не удалось скачать файл. Попробуйте ещё раз.',true) }
};
$('importSave').onclick=()=>{
  notice();
  picker.value='';
  picker.click();
};
function preview(data,returning=false) {
  pending=data;
  $('transferTitle').textContent=returning?'Вернуть партию?':'Загрузить партию?';
  $('changeNote').textContent='Сейчас открыт уровень '+state.level+'. '+(returning?'Выбранная партия':'Партия из файла')+' заменит текущую.';
  saveCard($('incomingCard'),data.state,data.savedAt);
  $('filesPane').hidden=true;
  $('previewPane').hidden=false;
  $('confirmLoad').textContent=returning?'Вернуть':'Загрузить';
  notice();
  $('cancelLoad').focus({preventScroll:true});
  transfer.scrollTop=0;
}
picker.onchange=async()=>{
  const file=picker.files[0];
  if(!file)return;
  const id=++readId;
  try {
    const data=await readSnapshot(file);
    if(transfer.open&&readId===id)preview(data);
  } catch(error) {
    if(transfer.open&&readId===id)notice(error.message,true);
  }
};
$('undoImport').onclick=()=>{if(backup){readId++;preview(backup,true)}};
$('cancelLoad').onclick=()=>{showFiles();$('importSave').focus({preventScroll:true})};
$('confirmLoad').onclick=async()=>{
  if(!pending || busy)return;
  const next=validatedState(pending.state);
  restoreAwards(next,state);
  busy=true;
  $('confirmLoad').disabled=true;
  const result=await progress.save(next,{backup:snapshot(state),replace:true});
  busy=false;
  $('confirmLoad').disabled=false;
  if(result!=='ok'){
    notice('Не удалось сохранить резервную копию в браузере. Текущая партия не изменена.',true);
    reportSave(result);
    return;
  }
  backup=progress.current.backup;
  state=next;
  transfer.close();
  reportSave('ok');
  init(false);
  if(!end.open&&!arrival.open)toast('Загружен уровень '+state.level);
};

$('basic').onclick=()=>openGuide(false);
$('combined').onclick=()=>openGuide(true);
guide.querySelectorAll('.close,.ok').forEach(el=>el.onclick=()=>guide.close());
guide.onclick=e=>{if(e.target===guide&&e.offsetX<0)guide.close()};
$('patterns').innerHTML=[
 ['111','3 в ряд','Фишки исчезают, сверху падают новые.'],
 ['1111','4 в ряд · Ветер ↔ ↕','Очищает ряд или столбец вдоль собранной линии.'],
 ['11111','5 и больше · Радуга ◉','Собирает фишки одного цвета.'],
 ['100100111','Угол, Т или крест · Вспышка ✹','Очищает квадрат 3 × 3 вокруг себя.'],
 ['1111','Квадрат 2 × 2 · Светлячок ✦','Сначала ищет преграду, затем нужную для цели фишку.']
].map(([shape,title,body],k)=>'<div class="how"><div class="pattern" style="grid-template-columns:repeat('+[3,4,5,3,2][k]+',9px)">'+[...shape].map(c=>'<i style="opacity:'+c+'"></i>').join('')+'</div><div><strong>'+title+'</strong>'+body+'</div></div>').join('');
const cells=ids.map(i=>{
 const el=document.createElement('button');el.className='cell'+((col(i)+row(i))%2?' dark':'');el.dataset.index=i;
 el.tabIndex=i===0?0:-1;board.append(el);return el
});
const painted=[];
function draw(indices=ids){
 for(const i of indices){
 const t=state.b[i],old=painted[i],mark=markCell(i);
 // Check identity too. A new falling piece can have the same colour as the one clearing.
 if(old && old.token===t && old.c===t.c && old.h===t.h && old.s===t.s && old.place===place&&old.mark===mark)continue;
 painted[i]={token:t,c:t.c,h:t.h,s:t.s,place,mark};
 const empty=hole(t);
 cells[i].classList.toggle('hole',empty);cells[i].disabled=empty;
 cells[i].dataset.mark=mark;
 if(empty){
   cells[i].replaceChildren();cells[i].removeAttribute('aria-label');
   cells[i].dataset.power='';cells[i].classList.remove('bonus','frozen');
   continue;
 }
 const a=cells[i];a.classList.toggle('frozen',!!t.h);a.classList.toggle('bonus',!!t.s);
 a.dataset.power=t.s;
 a.setAttribute('aria-label',(row(i)+1)+', '+(col(i)+1)+'. '+place.labels[t.c]+(mark?', '+(trials[mark]?.[0]||({painted:'Закрашено',seal:'Замок',exitPoint:'Выход'}[mark]||'Портал')):'')+(t.h?', '+place.shell.name.toLowerCase()+', слоёв '+t.h:'')+(t.s?', '+effects[t.s]:''));
 const piece='<i class="piece p'+t.c+'"></i>';
 // The first child moves as one unit, including the bonus border and badge.
 const token=t.s?'<span class="bonus-token">'+piece+gem(t.s)+'</span>':piece;
 a.innerHTML=token+(t.h?shellArt(place,t.h)+(t.h>1?'<span class="depth">2</span>':''):'')+markerArt(mark)
 }
}
function goals(init=false){
 if(init){
 $('level').textContent='Уровень '+state.level;
 $('shellSample').innerHTML='<i class="piece p3"></i>'+shellArt(place);
 $('shellTask').textContent=place.shell.task;
 $('goals').innerHTML=state.goals.map(g=>{
   const label=g.id==='ice'?place.shell.name:goalName(g,place);
   return '<div class="goal"><div class="gicon">'+goalArt(g,place)+'</div><div class="detail"><div class="desc"><span>'+label+'</span><span></span></div><div class="track"><i></i></div></div></div>';
 }).join('')
 }
 state.goals.forEach((g,i)=>{
 const el=$('goals').children[i],done=g.n===g.max;
 const key=g.n+'/'+g.max;
 if(!init&&el.dataset.count===key)return;
 el.dataset.count=key;
 if(init){
 const help=g.id==='chain'?'Каскад — новая комбинация после падения фишек. За ход засчитывается один каскад.':g.id==='bonus'?'Создавайте бонусы из четырёх и более фишек':g.id==='ice'?'Соберите комбинацию рядом '+place.shell.nearby+' или используйте бонус':'Соберите фишки «'+place.names[g.id]+'»';
 el.title=trials[g.id]?.[1]||help;el.onclick=trials[g.id]?showChallenge:()=>toast(help,3300);
 }
 el.classList.toggle('done',done);el.setAttribute('aria-label',goalName(g,place)+' '+g.n+' из '+g.max);
 el.querySelector('.desc span:last-child').textContent=done?'✓ '+g.max:g.n+' / '+g.max;
 el.querySelector('.track i').style.width=100*g.n/g.max+'%'
 })
}
function animate(el,frames,ms,curve='ease-out'){
 if(el)el.animate(frames,{duration:ms,easing:curve})
}
function clearChoice(){
 selected=-1;board.querySelectorAll('.chosen,.hinted,.partner').forEach(el=>el.classList.remove('chosen','hinted','partner'));toast('')
}
const arrival=$('arrival');
function celebrateCats(dialog){
 const layer=document.createElement('div');
 layer.className='pawBurst';
 layer.setAttribute('aria-hidden','true');
 const bounds=board.getBoundingClientRect();
 const x=dialog===arrival?innerWidth/2:bounds.left+bounds.width/2;
 const y=dialog===arrival?innerHeight/2:bounds.top+bounds.height/2;
 dialog.append(layer);
 for(let i=0;i<18;i++){
   const angle=i*Math.PI/9, dx=Math.cos(angle), dy=Math.sin(angle);
   const distance=Math.min(innerWidth,innerHeight)*(.43+(i%4)*.04);
   const paw=document.createElementNS('http://www.w3.org/2000/svg','svg');
   paw.innerHTML='<use href="#paw"/>';
   paw.style.left=x+'px';
   paw.style.top=y+'px';
   layer.append(paw);
   const step=(radius,fall,zoom,opacity)=>({
     opacity,transform:'translate('+dx*radius+'px,'+(dy*radius+fall)+'px) rotate('+(angle+1.57)+'rad) scale('+zoom+')'
   });
   paw.animate([step(0,0,.2,0),step(distance*.6,0,1,1),step(distance,20,.91,.87),step(distance*1.12,92,.62,0)],
     {duration:1450,delay:(i%3)*120,easing:'ease-out',fill:'both'});
 }
 const clear=()=>layer.remove();
 dialog.addEventListener('close',clear,{once:true});
 Promise.allSettled(layer.getAnimations({subtree:true}).map(a=>a.finished)).then(clear);
}
function showDialog(victory){
 const reveal=victory&&state.level%10===0;
 const dialog=reveal?arrival:end;
 if(reveal)revealPlace(dialog,state.level);
 else{
   end.querySelector('h1').textContent=victory?'Уровень '+state.level+' пройден!':'Ходов больше нет';
   end.querySelector('p').textContent=victory?'Все цели выполнены.':'Обновите поле, чтобы продолжить. Ваш прогресс сохранится.';
   end.querySelector('button').textContent=victory?'Уровень '+(state.level+1)+'  →':'Перемешать';
 }
 dialog.oncancel=e=>e.preventDefault();
 dialog.querySelector('button').onclick=()=>{
   dialog.close();
   if(reveal)dialog.querySelector('.motes').replaceChildren();
   if(!victory)return mix();
   state=start(state.level+1,state.goals,Math.random,state);
   init(true,reveal);
   if(state.trial)showChallenge();
   else if(typeof state.goals[1].id==='string')$('goals').children[1].click()
 };
 setMenu(false);
 dialog.showModal();
 if(victory&&place===cats)celebrateCats(dialog);
}
const warning=$('saveWarning'),storageHelp=$('storageHelp');
let saveProblem='';
function placeWarning(){
 const host=arrival.open?arrival.querySelector('.announcement'):end.open?end:document.body;
 if(warning.parentNode!==host)host.append(warning);
 warning.hidden=!saveProblem;
}
function showProblem(){
 if(!saveProblem||busy)return;
 const conflict=saveProblem==='conflict',damaged=saveProblem==='damaged',recover=saveProblem==='recovered';
 const stamp=progress.current?.savedAt;
 const when=stamp?' от '+new Date(stamp).toLocaleString('ru-RU',{dateStyle:'medium',timeStyle:'short'}):'';
 $('storageTitle').textContent=conflict?'Партия изменилась':recover?'Восстановить партию?':damaged?'Сохранение повреждено':'Прогресс не сохранён';
 $('storageText').textContent=conflict
   ? 'В другой вкладке уже есть изменения. Чтобы оставить копию этой партии, сначала скачайте её в JSON. При загрузке актуальной партии это поле будет заменено.'
   : recover?'Основное сохранение повреждено. Открыта копия'+when+' (уровень '+progress.current.state.level+'). Заменить повреждённую запись текущей партией?'
   : damaged?'Восстановить партию не удалось. Можно импортировать JSON через меню или заменить повреждённое сохранение текущей партией.'
   : 'Браузер не смог записать прогресс. Освободите место или разрешите хранение данных, затем повторите попытку. Пока можно скачать партию в JSON.';
 $('retrySave').textContent=conflict?'Загрузить актуальную партию':recover?'Восстановить и сохранить':damaged?'Заменить повреждённое сохранение':'Повторить сохранение';
 $('problemNotice').textContent='';
 if(!storageHelp.open)storageHelp.showModal();
}
function reportSave(result){
 const before=saveProblem;
 saveProblem=result==='ok'?'':result;
 warning.textContent=result==='conflict'?'Изменения в другой вкладке · Открыть':'Прогресс не сохранён · Подробнее';
 placeWarning();
 if(!saveProblem){
   storageHelp.close();
   if(before)toast('Прогресс сохранён');
 }else if(saveProblem!==before&&result!=='error')showProblem();
}
warning.onclick=showProblem;
$('closeProblem').onclick=()=>storageHelp.close();
$('exportLocal').onclick=()=>{
 try{downloadSnapshot(state);$('problemNotice').textContent='Файл подготовлен.'}
 catch{$('problemNotice').textContent='Не удалось скачать файл.'}
};
$('retrySave').onclick=async()=>{
 if(busy)return;
 if(saveProblem==='conflict'){location.reload();return}
 busy=true;
 const result=await progress.save(state,{replace:['damaged','recovered'].includes(saveProblem)});
 busy=false;
 reportSave(result);
 if(result!=='ok'){
   showProblem();
   $('problemNotice').textContent='Партия пока не записана.';
 }
};
function checkExternal(){
 if(!busy && progress.changed())reportSave('conflict');
}
window.addEventListener('storage',event=>{
 if(event.key===key||event.key===null)checkExternal();
});
window.addEventListener('pageshow',checkExternal);
function save(checkpoint=false){
 return progress.save(state,{checkpoint}).then(result=>{
   reportSave(result);
   return result;
 });
}
function check(persist=true,checkpoint=false){
 busy=false;
 if(won(state)){
   recordVictory(state,activeTheme);
   showDialog(true);
 }
 else if(!moves(state.b).length&&!state.b.some(t=>t.s))showDialog(false);
 if(saveProblem)placeWarning();
 if(persist)return save(checkpoint);
}
function renderLevel(){
 clearChoice();place=enterPlace(state.level);fitFrame(state.shape);draw();goals(true);journeyHeader();
 const first=state.b.findIndex(t=>!blocked(t));
 for(const i of ids)cells[i].tabIndex=i===first?0:-1;
}
function init(persist=true,checkpoint=false){
 renderLevel();
 return check(persist,checkpoint);
}
const particlePool=[];
function burst(i,fragment=false,count=5){
 for(let n=0;n<count;n++){
 const a=particlePool.pop()||document.createElement('i'),angle=Math.random()*6.283,r=16+Math.random()*38;
 a.style.left=(col(i)+.5)*12.5+'%';a.style.top=(row(i)+.5)*12.5+'%';
 a.className=fragment?'fragment':'';
 $('fx').append(a);
 a.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'translate('+r*Math.cos(angle)+'px,'+r*Math.sin(angle)+'px) scale(.3)'}],{duration:380,easing:'ease-out'}).onfinish=()=>{a.remove();particlePool.push(a)}
 }
}
let cellSize=0;
if('ResizeObserver' in window)new ResizeObserver(([entry])=>{
 cellSize=entry.contentRect.width/N;
}).observe(board);
const stepSize=()=>cellSize||board.getBoundingClientRect().width/N;
function moving(i,j,step){
 const delta=(col(j)-col(i))*step+'px '+(row(j)-row(i))*step+'px';
 animate(cells[i].firstElementChild,[{translate:'0 0'},{translate:delta}],145,'ease-in-out')
}
async function useHelper(who){
 if(busy||drag||document.querySelector('dialog[open]'))return;
 const before=earned(state.book);
 const helper=summon(state,who);
 if(!helper)return;
 clearChoice();busy=true;drawHelpers();
 if(who===0){
   await traceLines(helper.lines);
 }else{
   const fx=document.createElement('i');
   fx.className='portrait helperFlight white';
   document.querySelector('.frame').append(fx);
   fx.animate([{transform:'translate(-80%,30%) scale(.5)',opacity:0},{offset:.45,transform:'translate(0,-65%) scale(1.12)',opacity:1},{transform:'translate(90%,20%) scale(.6)',opacity:0}],600).onfinish=()=>fx.remove();
   await sleep(320);
 }
 return resolveTurn([],[],before,helper);
}
async function play(i,j){
 if(busy||!state.b[i]||!state.b[j]||blocked(state.b[i])||blocked(state.b[j])||
    (i!==j&&!near(i).includes(j))||(i===j&&!state.b[i].s))return;
 clearChoice();busy=true;
 const b=state.b;
 const step=stepSize();
 if(i!==j){
 cells[i].style.zIndex=3;cells[j].style.zIndex=2;
 moving(i,j,step);moving(j,i,step);
 await sleep(140);swap(b,i,j);draw([i,j]);cells[i].style.zIndex='';cells[j].style.zIndex=''
 }
 const matches=formations(b);
 if(!matches.length&&!b[i].s&&!b[j].s){
 moving(i,j,step);moving(j,i,step);await sleep(140);swap(b,i,j);draw([i,j]);busy=false;checkExternal();return
 }
 return resolveTurn(matches,[j,i],earned(state.book));
}
async function resolveTurn(matches,action,before,helper=null){
 const b=state.b,previous=state.goals[1].n;
 let depth=0;
 do{
 if(depth===1)countCascade(state);
 const cargo=state.trial?.kind==='cargo'?state.trial.spots:null;
 const {clear,damage,born,triggers,combo}=wave(state,matches,action,Math.random,helper);
 helper=null;
 drawHelpers();
 if(combo){
   const label=combinations[combo][0];
   toast(label+'!',1050);
   for(const n of action)animate(cells[n],[{filter:'brightness(1)'},{filter:'brightness(2.5)'},{filter:'brightness(1)'}],230);
   await sleep(135);
 }
 for(const t of triggers){
 if(['row','col','boom','aurora'].includes(t.s)){
 const ring=document.createElement('span');ring.className='flash '+t.s;$('fx').append(ring);
 ring.style.left=((col(t.i)+.5)*12.5)+'%';ring.style.top=((row(t.i)+.5)*12.5)+'%';
 if(t.radius===2)ring.style.width=ring.style.height='65%';
 ring.animate([{transform:'translate(-50%,-50%) scale(.05)',opacity:1},{transform:'translate(-50%,-50%) scale(1)',opacity:0}],{duration:330,easing:'ease-out'}).onfinish=()=>ring.remove()
 }
 if(t.target!=null){
 const d=document.createElement('i');$('fx').append(d);
 const point=k=>({left:(col(k)+.5)*12.5+'%',top:(row(k)+.5)*12.5+'%',transform:'scale(2)'});
 d.animate([point(t.i),point(t.target)],{duration:200}).onfinish=()=>d.remove()
 }
 }
 for(const k of clear){
 burst(k,false,clear.size>15?2:5);animate(cells[k].firstChild,[{transform:'scale(1)'},{transform:'scale(1.14)',offset:.28},{transform:'scale(0)',opacity:0}],200)
 }
 for(const k of damage){
   burst(k,true);
   const hit=place===holiday&&!b[k].h
     ? [{transform:'scale(1)'},{transform:'scale(1.08) rotate(-6deg)',offset:.32},{transform:'translateY(-26%) scale(1.2) rotate(13deg)',opacity:0}]
     : b[k].h
     ? [{transform:'scale(1)'},{transform:'scale(.85) rotate(-6deg)',offset:.45},{transform:'scale(1)'}]
     : [{transform:'scale(1)'},{transform:'scale(1.14)',offset:.3},{opacity:0,transform:'scale(.75) rotate(9deg)'}];
   animate(cells[k].querySelector('.shell'),hit,200)
 }
 goals();await sleep(194);
 // A new bonus may land several rows below the cell that created it.
 const created=Array.from(born.keys(),i=>b[i]);
 const distances=drop(b,Math.random,state);
 draw(state.trial?ids:new Set([...clear,...damage,...Object.keys(distances).map(Number)]));
 const step=stepSize();
 if(cargo)moveCargo(cargo,step);
 let ms=150;
 for(const [k,d] of Object.entries(distances)){
 const len=145+Math.sqrt(d)*55;ms=Math.max(ms,len);
 const portal=state.trial?.kind==='gates'&&crossedGate(+k,d);
 const dx=portal?step*(7-2*col(k)):0;
 const fall=[{translate:(dx?dx+'px':'0')+' -'+step*d+'px',opacity:b[k].s?1:.15}];
 if(portal){
   const crossing=(3.5-row(k)+d)/d;
   fall.push({offset:crossing*.8,translate:dx+'px '+step*(3.5-row(k))+'px',opacity:0},
             {offset:crossing*.8+.025,translate:'0 '+step*(3.5-row(k))+'px',opacity:0});
 }
 fall.push({translate:'0 3px',offset:.84,opacity:1},{translate:'0 0',opacity:1});
 animate(cells[k].firstElementChild,fall,len,'ease-out')
 }
 for(const token of created)animate(cells[b.indexOf(token)].firstElementChild,[{transform:'scale(.2)'},{transform:'scale(1.2)'},{transform:'scale(1)'}],280);
 depth++;await sleep(ms);matches=formations(b);action=[]
 }while(matches.length);
 const wings=state.trial?.kind==='wings'?state.trial.spots:null;
 finishTurn(state,depth,previous);
 if(state.trial)draw();
 if(wings)animateWings(wings);
 goals();drawHelpers();
 const saving=check();
 announceAwards(before);
 return saving;
}
function select(i){
 if(busy||hole(state.b[i])||document.querySelector('dialog[open]'))return;
 const t=state.b[i];
 if(t.h){clearChoice();toast(state.trial?.seals.includes(i)?'Сначала соберите ключи':'Соберите комбинацию рядом '+place.shell.nearby);animate(cells[i],[{translate:'-4px'},{translate:'4px'},{translate:'0'}],160);return}
 if(selected===i){if(t.s)play(i,i);else clearChoice();return}
 if(selected>=0&&near(selected).includes(i)){play(selected,i);return}
 clearChoice();selected=i;cells[i].classList.add('chosen');
 if(t.s){
   const partners=near(i).filter(j=>state.b[j].s);
   if(partners.length){
     for(const j of partners)cells[j].classList.add('partner');
   }else toast(effects[t.s]+' · Нажмите ещё раз')
 }
}
board.onpointerdown=e=>{
 const a=e.target.closest('.cell');if(!a||busy||e.button!==0||drag||!e.isPrimary)return;
 drag={x:e.clientX,y:e.clientY,i:+a.dataset.index,id:e.pointerId};board.setPointerCapture(e.pointerId);
};
function swipe(e,up){
 if(!drag||e.pointerId!==drag.id)return;
 const {x,y,i}=drag,dx=e.clientX-x,dy=e.clientY-y;
 if(Math.max(Math.abs(dx),Math.abs(dy))>cells[i].offsetWidth*.32){
 drag=null;
 const j=i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*8);
 if(!near(i).includes(j)||hole(state.b[j]))return;
 if(state.b[i].h||state.b[j].h)select(state.b[i].h?i:j);
 else play(i,j)
 }else if(up){drag=null;select(i)}
}
board.onpointermove=e=>swipe(e,false);
board.onpointerup=e=>swipe(e,true);
board.onlostpointercapture=board.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null};
 window.addEventListener('orientationchange',()=>{drag=null});
board.onclick=e=>{const el=e.target.closest('.cell');if(el&&e.detail===0)select(+el.dataset.index)};
board.oncontextmenu=e=>e.preventDefault();
board.onkeydown=e=>{
 const i=+e.target.dataset.index;
 if(e.key==='Escape')clearChoice();
 const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-8,ArrowDown:8}[e.key];
 if(step){e.preventDefault();if(near(i).includes(i+step)&&!hole(state.b[i+step])){cells[i].tabIndex=-1;cells[i+step].tabIndex=0;cells[i+step].focus()}}
};
$('tip').onclick=()=>{
 if(busy||drag)return;
 clearChoice();let a=chooseHint(state);
 if(!state.run.assisted){state.run.assisted=true;save()}
 if(!a){const k=state.b.findIndex(t=>t.s);if(k===-1)return showDialog(false);a=[k];toast('Нажмите на бонус дважды')}
 for(const i of a)cells[i].classList.add('hinted');
 if(a.length===2&&a.every(i=>state.b[i].s))toast('Поменяйте подсвеченные бонусы местами');
};
async function mix(){
 if(busy||drag)return;busy=true;state.run.assisted=true;clearChoice();
 for(const i of ids)if(!blocked(state.b[i])&&!state.b[i].s)animate(cells[i].firstChild,[{transform:'scale(1)'},{transform:'scale(.08) rotate(90deg)'}],145);
 await sleep(138);resetBoard(state);draw();
 for(const i of ids)if(!blocked(state.b[i])&&!state.b[i].s)animate(cells[i].firstChild,[{transform:'scale(.08) rotate(-90deg)'},{transform:'scale(1)'}],230);
 await sleep(220);return check()
}
$('mix').onclick=mix;
wireJourney();
init(!!resumed || (!initial&&!progress.status),resumed?.checkpoint);
if(progress.status)reportSave(progress.status);
