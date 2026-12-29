// Run with Playwright, sharp and a local Chrome or Playwright WebKit.
const {chromium,webkit}=require('playwright');
const sharp=require('sharp');
const assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const args=process.argv.slice(2);
const live=args.includes('--live'),safari=args.includes('--webkit');
const errors=[];
let skyUnavailable=true;
const host=http.createServer((req,res)=>{
  const name=req.url.split('?')[0].replace(/^\/forest-charms\//,'')||'index.html';
  if(name==='sky-icons.webp'&&skyUnavailable){res.writeHead(503,{'Cache-Control':'no-store'}).end();return}
  if(!/^[\w.-]+$/.test(name)||!fs.existsSync(path.join(__dirname,'..',name))){res.writeHead(404).end();return}
  const type={js:'text/javascript',css:'text/css',html:'text/html',webmanifest:'application/manifest+json',webp:'image/webp',png:'image/png',json:'application/json'};
  res.setHeader('Content-Type',type[name.split('.').pop()]||'text/plain');
  res.end(fs.readFileSync(path.join(__dirname,'..',name)));
});
(async()=>{
 if(!live)await new Promise(r=>host.listen(0,'127.0.0.1',r));
 const base=live?'https://19220300w-bit.github.io/forest-charms/':'http://127.0.0.1:'+host.address().port+'/forest-charms/';
 const browser=safari?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
  const ctx=await browser.newContext({viewport:{width:440,height:956},screen:{width:440,height:956},hasTouch:true,isMobile:true,deviceScaleFactor:3,acceptDownloads:true});
  ctx.setDefaultTimeout(live?25000:10000);
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(String(e))));
  const p=await ctx.newPage(),run=e=>p.evaluate(e);
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,'standalone',{value:true,configurable:true});
    Object.defineProperty(window,'innerHeight',{value:894,configurable:true});
  });
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.goto(base);
  await p.waitForFunction('window.navigator.serviceWorker.controller && typeof progress!=="undefined"');
  await run('progress.queue');
  await run("state=start(22,[],rng(531));init()");
  await p.addStyleTag({content:':root{--top:62px;--bottom:34px}'});
  await p.waitForFunction("caches.match('./ocean.webp').then(Boolean)");
  await p.waitForLoadState('networkidle');
  await run(`(async()=>{
    const img=new Image();img.src='./ocean.webp';await img.decode();
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  })()`);
  const view=await run(`({
    screen:screen.height, app:getComputedStyle(document.documentElement).getPropertyValue('--app-height'),
    height:document.body.scrollHeight,buttons:$('mix').getBoundingClientRect().bottom,
    top:$('toggleMenu').getBoundingClientRect().top,
    scene:getComputedStyle(document.documentElement).backgroundImage.includes('ocean.webp'),
    motes:$('weather').childElementCount
  })`);
  console.log(safari?'WebKit':'Chrome',view);
  assert.equal(view.app,'956px');assert(view.scene&&view.height<=957&&view.top>=62&&view.buttons<922&&view.motes===16);
  const image=await p.screenshot({path:args.includes('--preview')?'ocean-22.png':undefined});
  const meta=await sharp(image).metadata();
  const bottom=await sharp(image).extract({left:0,top:meta.height-150,width:meta.width,height:150}).raw().toBuffer();
  const colors=new Set();
  for(let i=0;i<bottom.length;i+=30)colors.add(bottom.readUIntBE(i,3));
  assert(colors.size>200,'Solid strip below scene');
  console.log('Bottom edge',meta.width+'x'+meta.height,colors.size,'sample colours');
  const changed=await run(`(()=>{
    const old=cells.map(el=>el.firstChild);
    const [a,b]=moves(state.b)[0];swap(state.b,a,b);draw([a,b]);
    const diff=old.filter((el,i)=>cells[i].firstChild!==el).length;
    swap(state.b,a,b);draw([a,b]);return diff;
  })()`);
  assert.equal(changed,2);
  const stable=await run(`(async()=>{
    const old=cells.map(el=>el.firstChild);
    const tokens=state.b.slice(),values=state.b.map(t=>JSON.stringify(t));
    const pair=moves(state.b)[0];await play(...pair);
    return cells.flatMap((el,i)=>{
      const t=state.b[i],unchanged=!pair.includes(i)&&tokens[i]===t&&values[i]===JSON.stringify(t);
      if(hole(t))return el.disabled&&!el.firstChild&&el.classList.contains('hole')?[]:[{i,hole:true}];
      const valid=!el.disabled&&el.querySelector('.p'+t.c)&&el.classList.contains('frozen')===!!t.h&&
        el.dataset.power===t.s&&(!unchanged||old[i]===el.firstChild);
      return valid?[]:[{i,unchanged,t,css:el.innerHTML.slice(0,120)}];
    });
  })()`);
  assert.deepEqual(stable,[]);
  console.log('Two cells updated during a swap, colours, powers and obstacles valid after drop');
  const switchTo=async id=>{
    await p.click('#toggleMenu');await p.click('#themeMenu');
    assert.equal(await p.locator('.themePieces .piece').count(),24);
    await p.click('[data-choice="'+id+'"]');
    await p.waitForSelector('#appearance',{state:'hidden'});
  };
  const current=()=>run('JSON.stringify([state,localStorage.getItem(key),localStorage.getItem(key+".previous")])');
  const original=await current();
  await switchTo('cats');
  assert.equal(await current(),original);
  await p.waitForFunction("document.querySelector('#kitties').width>300");
  assert(await run(`place===cats && activeTheme==='cats' &&
    board.querySelectorAll('.yarn').length===state.b.filter(t=>t.h).length &&
    board.querySelectorAll('.yarn use[href="#doubleYarn"]').length===state.b.filter(t=>t.h===2).length &&
    $('kitties').getBoundingClientRect().top>=$('mix').getBoundingClientRect().bottom &&
    getComputedStyle($('kitties')).pointerEvents==='none'`));
  await p.waitForFunction("Promise.all(['cats.webp','cats-icons.webp'].map(f=>caches.match('./'+f))).then(images=>images.every(Boolean))");
  await p.reload();
  assert.equal(await current(),original);
  assert(await run("place===cats && activeTheme==='cats'"));
  await p.waitForFunction("$('kitties').width>300");
  const still=await run("$('kitties').toDataURL()");
  await p.waitForTimeout(180);
  assert(await p.evaluate(frame=>document.getElementById('kitties').toDataURL()!==frame,still));
  await switchTo('holiday');
  await p.waitForSelector('#kitties',{state:'hidden'});
  assert.equal(await current(),original);
  assert(await run("place===holiday&&board.querySelectorAll('.ribbon').length===state.b.filter(t=>t.h).length"));
  await p.waitForFunction("Promise.all(['holiday.webp','holiday-icons.webp'].map(f=>caches.match('./'+f))).then(images=>images.every(Boolean))");
  await p.reload();
  assert(await run("place===holiday&&activeTheme==='holiday'"));
  assert.equal(await current(),original);
  await switchTo('pharmacy');
  assert.equal(await current(),original);
  assert(await run(`place===pharmacy&&$('location').textContent===place.title&&
    $('board').querySelectorAll('.blister').length===state.b.filter(t=>t.h).length&&
    $('shellSample').querySelector('.blister')!==null&&getComputedStyle(document.querySelector('.pulseLine')).display==='block'`));
  await p.waitForFunction("Promise.all(['pharmacy.webp','pharmacy-icons.webp'].map(f=>caches.match('./'+f))).then(images=>images.every(Boolean))");
  await p.reload();
  assert.equal(await current(),original);
  assert(await run("activeTheme==='pharmacy'&&place===pharmacy"));
  await p.click('#toggleMenu');await p.click('#saves');
  assert(await run("$('currentCard').dataset.biome==='pharmacy'"));
  await p.click('#transfer .close');
  const motion=[];
  for(const mode of ['reduce','no-preference']){
    await p.emulateMedia({reducedMotion:mode});
    await p.reload();
    const result=await run(`(async()=>{
      state=start(22,[],rng(531));await init();
      const savedRandom=Math.random,original=Element.prototype.animate;
      const calls=[];
      try{
        Math.random=rng(543);
        Element.prototype.animate=function(frames,options){
          if(board.contains(this)||$('fx').contains(this))calls.push([options.duration,frames[0].translate||frames[0].transform||'']);
          return original.call(this,frames,options);
        };
        await play(...moves(state.b)[0]);
        return {
          calls,weather:$('weather').getAnimations({subtree:true}).length,
          reduce:matchMedia('(prefers-reduced-motion: reduce)').matches
        }
      }finally{Element.prototype.animate=original;Math.random=savedRandom}
    })()`);
    assert.equal(result.reduce,mode==='reduce');
    assert(result.weather>0&&result.calls.some(([n])=>n===145)&&result.calls.some(([n])=>n===200)&&
      result.calls.some(([n])=>n===380)&&result.calls.some(([,t])=>t.startsWith('0 -')));
    motion.push(result.calls);
  }
  assert.deepEqual(motion[0],motion[1]);
  await p.emulateMedia({reducedMotion:'reduce'});
  await run("state=start(30,[],rng(77));state.b=fresh({},6,rng(99),masks[state.shape]);state.trial.spots=[];state.goals.forEach(g=>g.n=g.max);init()");
  assert(await run("arrival.open&&arrival.dataset.biome==='pharmacy'&&arrival.getAnimations({subtree:true}).length>0"));
  await p.click('#arrival .primary');await run('progress.queue');
  assert(await run("state.level===31&&place===pharmacy"));
  const after=await current();
  await switchTo('biomes');
  assert.equal(await current(),after);
  assert(await run("place.id==='ice'&&board.querySelectorAll('.ice').length>0"));
  await p.reload();assert(await run("activeTheme==='biomes'&&place.id==='ice'"));
  console.log('Pharmacy, reload, chapter 31, return to ice and identical animation timings in both OS modes',motion[0].length);
  await switchTo('cats');
  for(const level of [19,20]){
    await p.evaluate(n=>{
      state=start(n,[],rng(111));state.b=fresh({},6,rng(99),masks[state.shape]);if(state.trial)state.trial.spots=[];state.goals.forEach(g=>g.n=g.max);init(false);
    },level);
    const id=level===20?'#arrival':'#end';
    assert.equal(await p.locator(id+' .pawBurst svg').count(),18);
    await p.click(id+' .primary');await run('progress.queue');
    assert.equal(await run('state.level'),level+1);
    if(level===19){
      assert(await run('detail.open&&state.trial.kind==="gems"'));
      await p.click('#detail .primary');
    }
    await p.waitForSelector('.pawBurst',{state:'detached'});
  }
  await switchTo('biomes');
  console.log('Cats, thread layers, persistent appearance, motion, victory and chapter paws OK');
  const other=await ctx.newPage();
  await other.goto(base);
  await run("state=start(47,[],rng(633));state.goals[0].n=7;init()");
  await other.waitForSelector('#storageHelp[open]');
  await other.click('#closeProblem');await other.click('#mix');
  await other.waitForFunction('!busy');await other.evaluate('progress.queue');
  assert.equal(await other.evaluate("progress.save(state,{replace:true})"),'conflict');
  await other.click('#saveWarning');
  assert.equal(await other.evaluate('JSON.parse(localStorage.getItem(key)).state.level'),47);
  await other.click('#retrySave');
  await other.waitForFunction('typeof state!=="undefined"&&state.level===47&&state.goals[0].n===7');
  await other.close();
  console.log('Two tabs, stale import blocked and newer level loaded');
  await run("state=start(48,[],rng(123));init()");
  await run("localStorage.setItem(key,'{')");
  await p.reload();
  assert.equal(await run('state.level'),47);
  assert.equal(await run('localStorage.getItem(key)'),'{');
  assert.equal(await run('saveProblem'),'recovered');
  await p.click('#retrySave');
  await p.waitForSelector('#storageHelp',{state:'hidden'});
  assert.equal(await run('JSON.parse(localStorage.getItem(key)).state.goals[0].n'),7);
  await run(`localStorage.removeItem(key+'.previous');
   localStorage.setItem(key,JSON.stringify({state:{},backup:snapshot(start(19,[],rng(33)))}))`);
  await p.reload();
  assert.equal(await run('state.level'),19);
  await p.click('#retrySave');await p.waitForSelector('#storageHelp',{state:'hidden'});
  await run(`window.write=Storage.prototype.setItem;
   Storage.prototype.setItem=function(){throw new DOMException('Storage full','QuotaExceededError')};
   state=start(20,[],rng(4));state.b=fresh({},6,rng(99),masks[state.shape]);state.trial.spots=[];state.goals.forEach(g=>g.n=g.max);init()`);
  await p.waitForSelector('#arrival #saveWarning');
  assert.equal(await run("storageHelp.open"),false);
  await p.click('#saveWarning');
  await p.waitForSelector('#storageHelp[open]');
  assert.equal(await run("arrival.open&&JSON.parse(localStorage.getItem(key)).state.level===19"),true);
  const [download]=await Promise.all([p.waitForEvent('download'),p.click('#exportLocal')]);
  assert.equal(JSON.parse(fs.readFileSync(await download.path())).state.level,20);
  await p.click('#closeProblem');
  assert(await p.isVisible('#arrival #saveWarning'));
  await p.click('#saveWarning');
  await run('Storage.prototype.setItem=window.write');
  await p.click('#retrySave');await p.waitForSelector('#storageHelp',{state:'hidden'});
  await p.click('#arrival .primary');await run('progress.queue');
  assert.equal(await run('progress.history[0].state.level'),21);
  await run('state=start(25,[],rng(454));init()');
  await p.click('#toggleMenu');await p.click('#saves');await p.click('#history summary');
  await p.click('#chapters button');await p.click('#confirmLoad');
  await p.waitForFunction("state.level===21&&!transfer.open&&backup.state.level===25");
  console.log('Corrupt saves, previous board, older backup, full storage, JSON, retry at victory and checkpoint verified');
  if(!live){
    const sprite=async()=>run(`(async()=>{let img=new Image();img.src='./sky-icons.webp?test='+Math.random();await img.decode();return img.naturalWidth})()`);
    await run('state=start(92,[],rng(52));init()');
    assert.equal(await sprite(),216);
    assert.equal(await run("caches.match('./sky-icons.webp').then(Boolean)"),false);
    skyUnavailable=false;
    await run("window.dispatchEvent(new Event('online'))");
    await p.waitForFunction("caches.match('./sky-icons.webp').then(Boolean)");
    assert.equal(await sprite(),528);
    console.log('503 on sky-icons during installation and level 92, preview replaced by full image');
  }
  // Play a real fusion, wear its reward, and resume after the browser reloads.
  await run('state=start(1,[],rng(24));init()');
  await p.click('[data-index="27"]');await p.click('[data-index="28"]');
  await p.waitForFunction('!busy && state.book.fusion===1');
  await p.click('#toggleMenu');await p.click('#medalsMenu');
  assert.equal(await p.locator('.honour').count(),12);
  await p.click('.honour.earned:first-child');await p.click('#detail .primary');await p.click('#album .close');
  await run('progress.queue');await p.reload();
  assert(await run("state.book.equipped==='fusion'&&document.querySelector('.frame').classList.contains('decorated')"));
  await run('state=start(10,[],rng(35),state);state.charge=costs.slice();init()');
  await p.click('#location');
  assert((await p.textContent('#detailTitle')).includes('Доставка'));
  await p.click('#detail .primary');
  for(const n of [1,0]){
    await p.click('#helper'+n);
    await p.click('#detail .primary');
    await p.waitForFunction('!busy');
  }
  await run('progress.queue');
  const latest=await run('state');
  await p.reload();
  assert.deepEqual(await run('state'),latest);
  assert(await run('state.run.used===3 && state.book.duet===1 && !saveProblem'));
  console.log('Fusion, album, equipped medal, trial rules, both helpers and reload OK');
  // Keep the actual hit area, both clipping layers and the visible rim in sync.
  const contours=await p.evaluate(()=>{
    const seen=[],issues=[],frame=document.querySelector('.frame');
    const oldSize=board.getBoundingClientRect().width;
    for(let level=1;level<=6;level++){
      state=start(level,[],rng(410));
      state.book.fusion=1;state.book.equipped=level%2?'':'fusion';init(false);
      const shape=state.shape,box=board.getBoundingClientRect();
      seen.push(shape);
      if(box.width!==oldSize||box.height!==box.width||frame.dataset.shape!==shape||
        frame.classList.contains('decorated')!==!!state.book.equipped)issues.push([shape,'layout']);
      const path=$('rimGuide').getAttribute('d');
      if(!path||path!==document.querySelector('#playable path').getAttribute('d')||
        getComputedStyle(board).clipPath==='none'||getComputedStyle(board).clipPath!==getComputedStyle($('fx')).clipPath)
        issues.push([shape,'clip']);
      for(const i of ids){
        const x=box.x+box.width*(col(i)+.5)/8,y=box.y+box.height*(row(i)+.5)/8;
        const target=document.elementFromPoint(x,y);
        if(hole(state.b[i])?target?.closest('#board'):target?.closest('.cell')!==cells[i])issues.push([shape,i]);
      }
    }
    return [new Set(seen).size,issues];
  });
  assert.deepEqual(contours,[6,[]]);
  console.log('Playable cells, cutouts, frame size and medals verified on all six outlines');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>host.close());
