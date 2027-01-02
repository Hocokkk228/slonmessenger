// node tests/ui-perf.cjs  (нужен playwright и установленный Chrome).
// Синтетическая переписка, новый профиль браузера, без сети и Firebase.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const url = 'https://slon.invalid/';
const out = process.env.SHOTS;
const width = Number(process.env.WIDTH || 390);
const mobile = width <= 640;
const count = 1500;
const shot = async (page, name) => {
  if (!out) return;
  fs.mkdirSync(out, { recursive:true });
  await page.screenshot({path:path.join(out, name + '.png'), scale:'css'});
};
async function setup(ctx) {
  await ctx.routeWebSocket('**/*', ws => ws.close());
  await ctx.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith('blob:'+url)) return route.continue();
    if (!u.startsWith(url)) return route.abort();
    const file = new URL(u).pathname.slice(1).replace(/^site\//,'');
    if (!file) {
      const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
        .replace(/<script src="(?:https:|js\/vendor\/|js\/ai\.js)[^"]*"><\/script>/g, '')
        .replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="connect-src \'none\'; frame-src \'none\'; worker-src \'none\'">');
      const testHTML=process.env.CIRCLES?html.replace("connect-src 'none'","connect-src blob:"):html;
      const localArt=process.env.LOCAL_ART?'<meta name="slon-art" content="1">':'';
      return route.fulfill({ contentType:'text/html', body:process.env.APK ? testHTML.replace('<head>', '<head><base href="/site/">'+localArt):testHTML });
    }
    if (!/^(?:js\/[\w-]+\.js|style\.css|(?:icons|img)\/[\w/-]+\.(?:png|webp|avif|svg))$/.test(file)) return route.abort();
    const local = path.join(root, file);
    return fs.existsSync(local) ? route.fulfill({path:local}) : route.abort();
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.stack));
  page.on('console', m => { if (m.type()==='error' && m.text().includes('[openChat]')) errors.push(m.text()); });
  await page.addInitScript(({count, glass}) => {
    // Только окно SLON. Запрещённые CSP внешние плееры не получают тестовую сессию.
    if(window.top!==window)return;
    const names = {}, chats = {ai:[]};
    const words = ['Встретимся после семи?', 'Скинь потом фотографии с прогулки', 'Сейчас дослушаю альбом и приду', 'На связи', 'Уже здесь!', 'Где собираемся сегодня?'];
    const nick = ['Маша','Алексей','Даша','Стас','Катя','Андрей','Настя','Полина','Даня','Дима','Аня','Артём','Миша','Олег','Саша','Игорь','Тимур'];
    for (let i=0; i<200; i++) {
      const pid='peer'+i;
      names[pid]=nick[i%nick.length]+(i<17?'':' '+i);
      chats[pid]=Array.from({ length:i ? 10 : count }, (_,j)=>({
        sender:j%3?'inc':'me',senderId:pid,name:names[pid],id:pid+'_'+j,
        text:words[(j+i)%words.length],ts:Date.now()-((i?10:count)-j)*300000,
        time:'13:45',readSent:true,status:'read',pinned:!i && j===10
      }));
    }
    localStorage.setItem('sl_username',JSON.stringify('demo'));
    localStorage.setItem('sl_u_demo_names',JSON.stringify(names));
    localStorage.setItem('sl_u_demo_chats',JSON.stringify(chats));
    localStorage.setItem('sl_glass',glass);
    localStorage.setItem('sl_winter','on');
    window.tasks=[];
    new PerformanceObserver(l => tasks.push(...l.getEntries().map(e=>[Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask'});
  },{count,glass:process.env.GLASS||'auto'});
  await page.goto(url);
  await page.evaluate(theme => {
    document.getElementById('usernameOverlay').classList.remove('show');
    localStorage.setItem(_lgKey(),LEGAL_V);
    document.body.dataset.theme=theme;
    document.documentElement.style.setProperty('--safe-area-inset-top','28px');
    document.documentElement.style.setProperty('--safe-area-inset-bottom','12px');
    for(let i=0;i<200;i++){
      if(i%4===0) addUnread('peer'+i);
      if(i%5===1){peerAvFrames['peer'+i]='tabby|||hw_mist';updateSbName('peer'+i);}
    }
    if(window.innerWidth<=640) _mobileShowList();
  }, process.env.THEME||'dark');
  await page.waitForTimeout(1450);
  assert.equal(await page.locator('#lgGate').count(),0);
  if(errors.length)console.log(errors.slice(0,3));
  return {page,errors};
}
async function bench(page) {
  const session=await page.context().newCDPSession(page);
  await session.send('Performance.enable');
  await session.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.CPU||2)});
  const metrics=async()=>Object.fromEntries((await session.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  async function measure(name,run){
    const before=await metrics();
    const detail=await run();
    const after=await metrics();
    const delta=k=>Math.round((after[k]-before[k])*(k.endsWith('Duration')?1000:1));
    console.log(name, JSON.stringify({mainMs:delta('TaskDuration'),scriptMs:delta('ScriptDuration'),layoutMs:delta('LayoutDuration'),styleMs:delta('RecalcStyleDuration'),layouts:delta('LayoutCount'),...detail}));
  }
  const scroll = selector => page.evaluate(async selector=>{
    const box=document.querySelector(selector);
    const s=box.scrollTop, t=performance.now(),frames=[];
    let prev=t,offset=0;
    await new Promise(resolve=>requestAnimationFrame(function tick(now){
      frames.push(now-prev);prev=now;
      const f=Math.min(1,(now-t)/1500);
      const target=(s>0?-1:1)*950*Math.sin(f*Math.PI);
      box.scrollBy({top:target-offset,behavior:'instant'});offset=target;
      if(f<1)requestAnimationFrame(tick);else resolve();
    }));
    return {frames:frames.length,p95:Math.round(frames.sort((a,b)=>a-b)[Math.floor(frames.length*.95)])};
  },selector);
  await shot(page,'list');
  await measure('list',()=>scroll(mobile?'#sbScroll':'#sbList'));
  await measure('filter',()=>page.evaluate(()=>{
    filterSb('нет совпадений'); filterSb(''); void document.body.offsetHeight;
  }));
  await page.waitForTimeout(4600);
  await measure('chat',async()=>{
    const start=await page.evaluate(()=>{tasks.length=0;const t=performance.now();openChat('peer0');return performance.now()-t;});
    await page.waitForTimeout(2400);
    return page.evaluate(start=>({openMs:Math.round(start),rows:document.querySelectorAll('#msgs .msg').length,longTasks:tasks.map(a=>a[1])}),start);
  });
  await shot(page,'chat');
  await measure('history',()=>scroll('#msgs'));
  await measure('idle',async()=>{await page.waitForTimeout(2000);return page.evaluate(()=>({animations:document.getAnimations().filter(a=>a.playState==='running').length,dom:document.querySelectorAll('*').length}));});
}
async function verify(page){
  const read=fn=>page.evaluate(fn);
  const tick=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  await page.waitForTimeout(100);
  if(mobile){
    const dock=page.locator('#sDock');
    assert(await dock.isVisible());
    assert.equal(await dock.locator('.sdk-badge').textContent(),'50');
    const box=await dock.boundingBox();
    const cx=i=>box.x+6+(i+.5)*(box.width-12)/4;
    const cy=box.y+box.height/2;
    const pen=await page.context().newCDPSession(page);
    const touch=(type,x,y)=>pen.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
    await touch('touchStart',cx(0),cy);
    await page.waitForTimeout(215);
    await touch('touchMove',cx(1)+15,cy);
    await tick();
    const droplet=await dock.locator('.sdock-ind').boundingBox();
    assert(Math.abs(droplet.x+droplet.width/2-cx(1)-15)<2,'lens tracks finger');
    await shot(page,'drag');
    await touch('touchMove',cx(3),cy);
    await touch('touchEnd');
    await page.waitForTimeout(530);
    assert(await read(()=>$('spPanel').classList.contains('open')),'open settings via drag');
    await read(()=>_spGeneral());await page.waitForTimeout(520);
    assert(await page.locator('.glass-tone').count());
    await read(()=>document.querySelector('.winter-pick [data-mode=off]').click());
    assert.equal(await page.locator('.winter-air').count(),0);
    await read(()=>document.querySelector('.winter-pick [data-mode=on]').click());
    await read(()=>_glassSet('off'));
    await tick();
    assert.equal(await read(()=>getComputedStyle(document.querySelector('.sdock-glass')).backdropFilter),'none');
    await read(()=>{_glassSet('max');closeMyProfilePanel();});
    await page.waitForTimeout(500);
    await touch('touchStart',cx(0),box.y-4);
    await touch('touchMove',cx(3),box.y-4);
    await touch('touchEnd');
    await page.waitForTimeout(580);
    assert(await read(()=>+document.querySelector('.snow-dock mask g rect')?.getAttribute('width')>265),'snow wipes');
    assert.equal(await read(()=>document.querySelector('.sdock-page[data-p=main] button.on')?.dataset.k),'chats');
    await shot(page,'wiped');
    await page.touchscreen.tap(cx(2),cy);
    await page.waitForTimeout(720);
    await shot(page,'music');
    assert.equal(await dock.getAttribute('data-p'),'music');
    await touch('touchStart',cx(1),cy);
    await touch('touchMove',cx(2),cy);
    await touch('touchEnd');
    await page.waitForTimeout(600);
    assert.equal(await dock.getAttribute('data-p'),'main');
  }
  await read(()=>openChat('peer0'));
  await page.waitForTimeout(470);
  assert(await read(()=>{const b=$('msgs');return b.scrollHeight-b.clientHeight-b.scrollTop<3;}));
  assert.equal(await page.locator('#msgs .msg').count(),40);
  const overlap=await read(()=>{
    const r=$('reconBanner');
    r.classList.add('show');
    const p=$('pinnedBar').getBoundingClientRect(),b=r.getBoundingClientRect();
    return p.bottom>b.top||b.right>innerWidth;
  });
  assert(!overlap,'reconnect button is behind the pin or off screen');
  if(mobile)assert(!await page.locator('#sDock').isVisible());
  const anchorError=await read(()=>{
    const box=$('msgs');
    box.scrollTo({top:200,behavior:'instant'});
    const el=box.querySelector('.msg:nth-of-type(8)');
    const y=el.getBoundingClientRect().y;
    _rcOnScroll();
    return Math.abs(el.getBoundingClientRect().y-y);
  });
  assert(anchorError<2,'scroll anchor moved '+anchorError);
  const check=await read(()=>{
    const box=$('msgs'),rows=()=>Array.from(box.querySelectorAll('.msg'),m=>Number(m.dataset.msgId.split('_')[1]));
    let max=0;
    for(const dir of [true,false]){
      for(let j=0;j<70;j++){
        const ids=rows();max=Math.max(max,ids.length);
        if(!ids.every((x,i)=>i===0||x===ids[i-1]+1))throw Error('missing or duplicate rows');
        if(dir?!_rcView.older:!_rcView.newer)break;
        box.scrollTo({top:dir?0:box.scrollHeight,behavior:'instant'});_rcOnScroll();
      }
      if(dir&&rows()[0]!==0)throw Error('missing start');
    }
    return {max,end:rows().at(-1)};
  });
  assert(check.max<=168);assert.equal(check.end,count-1);
  const delta=await read(async()=>{
    const box=$('msgs');
    box.scrollTo({top:box.scrollHeight-box.clientHeight-550,behavior:'instant'});
    const before=box.querySelector('[data-msg-id="peer0_1475"]');
    const y=before.getBoundingClientRect().y;
    for(let i=0;i<20;i++){
      chatHist.peer0.splice(1471,0,{sender:'inc',senderId:'peer0',id:'late'+i,text:'раньше',ts:chatHist.peer0[1471].ts});
      _rcRefresh('peer0');
    }
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const after=box.querySelector('[data-msg-id="peer0_1475"]');
    return after?Math.abs(after.getBoundingClientRect().y-y):1e5;
  });
  assert(delta<2,'late messages changed scroll position '+delta);
  await read(()=>scrollToPinned());await page.waitForTimeout(600);
  assert(await page.locator('[data-msg-id="peer0_10"]').count());
  await read(()=>{
    const m={sender:'inc',senderId:'peer0',id:'inc',text:'incoming',ts:Date.now()};
    chatHist.peer0.push(m);appendMsg(m);scrollDown();
  });
  assert.equal(await page.locator('[data-msg-id=inc]').count(),0);
  await page.locator('#scrollDownBtn').click({timeout:3000});await tick();
  assert.equal(await page.locator('[data-msg-id=inc]').count(),1);
  await read(()=>{
    chatHist.peer1=[{sender:'inc',senderId:'peer1',text:'Контакт: Настя\n@demo\n⁣SLON_CONTACT',id:'con',ts:Date.now()},{sender:'me',id:'gift',gift:{id:'plush'}}];
    openChat('peer1');
  });
  assert.equal(await page.locator('#msgs .contact-card').count(),1);
  assert.equal(await page.locator('#msgs .gift-bub').count(),1);
  const writes=await read(async()=>{
    const orig=_idb.put;
    let n=0;
    _idb.put=async()=>++n>1;
    try{
      const m={id:'fixture'},src='data:image/gif;base64,AAAA';
      for(let j=0;j<4;j++){
        _storeAttachment(m,'photo',src);
        _storeAttachment(m,'photo',src);
        await new Promise(r=>setTimeout(r,5));
      }
      _storeAttachment(m,'photo',src+'AAAA');
    }finally{_idb.put=orig;}
    return n;
  });
  assert.equal(writes,3,'failed write retried, saved bytes reused, changed attachment stored');
  await read(()=>{
    window.videoReads=0;window.originalIdb=_idb.get;
    _idb.get=async function(id){
      if(!id.startsWith('circle'))return originalIdb.apply(this,arguments);
      videoReads++;return new Blob(['fixture'],{type:'video/webm'});
    };
    chatHist.peer2=Array.from({length:40},(_,i)=>({id:'circle'+i,sender:'inc',senderId:'peer2',
      slonData:'idb:circle'+i+':slon',slonDur:5,ts:Date.now()-40000+i*1000}));
    openChat('peer2');
  });
  await page.waitForTimeout(440);
  const visibleVideos=await read(()=>videoReads);
  assert(visibleVideos>0&&visibleVideos<12,'unexpected video loads '+visibleVideos);
  await read(()=>{
    _idb.get=originalIdb;
    groups.g_test={name:'Группа',members:['peer0','demo']};
    grpHist.g_test=[{id:'m1',sender:'inc',senderId:'peer0',name:'Маша',text:'Привет!',ts:Date.now()}];
    openChat('g_test');
  });
  assert.equal(await page.locator('#msgs .msg-who').textContent(),'Маша');
  assert.equal(await read(()=>_bubbleMedia.size),0);
  const lyrics=await read(()=>{
    const box=document.createElement('div');
    const lines=Array.from({length:500},(_,i)=>({t:i*4,text:'раз два три'}));
    box.innerHTML=lines.map((l,i)=>'<div class="fp-kl" data-i="'+i+'">'+_fpWords(l.text)+'</div>').join('');
    let index=-2;
    for(const t of [0,0.2,12.5,1244.1,1996.4,8.5,0.25,4,0]){
      index=_lyricFrame(box,lines,t,index,'.fp-kl',false,.36,false);
      if(index!==Math.floor(t/4)||box.querySelectorAll('.cur').length!==1||
         box.querySelectorAll('.past').length!==index||Number(box.querySelector('.cur').dataset.i)!==index)return false;
    }
    return box.querySelector('.cur .kw').style.getPropertyValue('--wp')==='0%';
  });
  assert(lyrics,'lyrics on seek');
  if(mobile){
    await page.setViewportSize({width:860,height:420});await tick();
    assert.equal(await page.locator('#sbScroll').count(),0);
    await page.setViewportSize({width,height:844});await tick();
    assert.equal(await page.locator('#sbScroll #sbList').count(),1);
    await read(()=>{backToList();_tabGo('settings');_spGeneral();_tabGo('chats');_tabGo('music');});
    await page.waitForTimeout(540);
    assert.equal(await page.locator('#sDock').getAttribute('data-p'),'music');
    assert.equal(await page.locator('#mxRoot').count(),1);
    await read(()=>_tabGo('contacts'));await tick();
    assert.equal(await page.locator('#sDock .sdock-page[data-p=main] button.on').getAttribute('data-k'),'contacts');
  }
  console.log('UI OK',width,check,{visibleVideos});
}

async function optics(page){
  await page.evaluate(()=>_glassSet('max'));
  await page.waitForTimeout(330);
  const surfaces=async selectors=>page.evaluate(keys=>keys.map(k=>{
    const el=document.querySelector(k);
    return [k,el&&getComputedStyle(el).backdropFilter,el&&el.offsetWidth];
  }),selectors);
  function check(rows){
    for(const [k,filter,w] of rows){
      assert(w>0,k+' missing');
      assert.match(filter,/slonLens/,k+' missing refraction');
    }
  }
  check(await surfaces(['.sb-search-wrap','.sb-hamburger','#sbStoryBtn']));
  if(mobile){
    await page.evaluate(()=>{
      const sample=document.createElement('div');
      sample.id='testStripe';
      sample.style.cssText='position:fixed;inset:auto 0 0;height:125px;background:repeating-linear-gradient(40deg,#f38372 10px,#a2245a 34px,#1e2551 44px,#4e689f 68px,#7aeaff 87px,#d2e3ff 92px,#473574 114px);z-index:9450';
      document.body.appendChild(sample);
    });
    await page.waitForTimeout(420);
    const bar=page.locator('#sDock'),glass=bar.locator('.sdock-glass');
    const filter=await glass.evaluate(el=>getComputedStyle(el).backdropFilter);
    console.log(filter);
    assert.match(filter,/slonLens/);
    const snap=name=>bar.screenshot({path:out&&path.join(out,name+'.png'),scale:'css'});
    if(out)fs.mkdirSync(out,{recursive:true});
    const image=await snap('optics');
    await glass.evaluate(el=>el.style.setProperty('--lens','blur(4px) saturate(1.25)'));
    const plain=await snap('blur');
    assert(!image.equals(plain),'refraction did not alter the background');
    await page.evaluate(()=>document.querySelector('#testStripe').remove());
  }else{
    check(await surfaces(['#sidebar']));
  }
  await page.evaluate(()=>openChat('peer0'));
  await page.waitForTimeout(550);
  const panels=['#inpWrap .inp-row',...(mobile?['.ch-back','.ch-pill','#chActs']:['#chatHdr','#sidebar'])];
  check(await surfaces(panels));
  await page.evaluate(()=>{
    _hubUser=_hubStarted=myUsername;_hubWs={readyState:1,send(){}};_hubUp=true;
    _apiToken=()=>true;updateReconBanner();
  });
  await page.waitForTimeout(140);
  assert.equal(await page.locator('#reconBanner.show').count(),0);
  await shot(page,'chat');
  if(!mobile){
    const rects=await page.evaluate(()=>['#sidebar','.snow-side','#inpWrap .inp-row','.snow-input'].map(k=>{
      const {x,y,width,height}=document.querySelector(k).getBoundingClientRect();
      return [k,...[x,y,width,height,x+width/2].map(Math.round)];
    }));
    console.log(rects);
    for(const i of [0,2])assert(Math.abs(rects[i][5]-rects[i+1][5])<2,'snow misaligned');
  }
  await page.locator('#chMoreBtn').click({timeout:3000});
  await page.waitForTimeout(450);
  check(await surfaces(['#chDropdown']));
  await shot(page,'menu');
  await page.evaluate(()=>{
    _e2eOn=true;_e2eUser=myUsername;
    _e2eSafetyCode=async()=>Array(12).fill('12345').join(' ');
    _e2eVerifyReg=async()=>{};
    _e2eNotifyReady=()=>{};
  });
  await page.locator('#chDropdown').getByText('Шифрование',{exact:true}).click({timeout:3000});
  await page.waitForTimeout(500);
  check(await surfaces(['#pxSheet .px-sheet-card']));
  assert.equal(await page.locator('#keyState').textContent(),'Код для сверки');
  await shot(page,'key');
  await page.locator('#keyRetry').click({timeout:3000});
  await page.waitForFunction(()=>!document.getElementById('keyRetry').disabled);
  assert.equal(await page.locator('#keyCode').textContent(),Array(12).fill('12345').join(' '));
  await page.evaluate(()=>{_pxSheetClose();_hubUp=false;_hubWs=null;_apiToken=()=>'';_hubStarted='';_e2eOn=false;});
  await page.evaluate(()=>_glassSet('off'));
  await page.waitForTimeout(340);
  for(const [k,filter] of await surfaces(panels))assert.equal(filter,'none',k+' filter left on');
}
async function timings(page){
  const session=await page.context().newCDPSession(page);
  await session.send('Emulation.setCPUThrottlingRate',{rate:2});
  const result=await page.evaluate(async ()=>{
    const trace={};
    const log=(k,v)=>(trace[k]||=[]).push(Math.round(v*10)/10);
    for(const k of ['openChat','_rcShow','_updatePinnedBar','renderChat','updateChatHeader','_sendRead','_updateWindowTitle','_gcRenderBar','_syncInpState','closeSidebar','_afBanner','showChatElements','_buildChatDropdown','updateReconBanner']){
      if(typeof window[k]!=='function')continue;
      const prev=window[k];
      window[k]=function(...args){
        let t=performance.now();
        const r=prev.apply(this,args);log(k,performance.now()-t);
        return r;
      }
    }
    const wait=n=>new Promise(r=>setTimeout(r,n));
    for(let i=0;i<5;i++){
      let t=performance.now();openChat('peer0');log('sync',performance.now()-t);
      await new Promise(r=>requestAnimationFrame(r));log('frame',performance.now()-t);
      await new Promise(r=>requestAnimationFrame(r));log('paint',performance.now()-t);
      await wait(500);backToList();await wait(550);
    }
    return trace;
  });
  console.log(result);
}
async function profile(page){
  const session=await page.context().newCDPSession(page);
  await page.evaluate(()=>openChat('peer0'));
  await page.waitForTimeout(2000);
  console.log(await page.evaluate(()=>({
    anim:document.getAnimations().filter(a=>a.playState==='running').map(a=>[a.animationName,a.effect.target?.outerHTML.slice(0,95)]),
    filters:[...document.querySelectorAll('body *')].filter(a=>getComputedStyle(a).backdropFilter!=='none'&&a.offsetHeight).map(a=>a.id||a.className),
    box:[$('msgs').scrollHeight,$('msgs').clientHeight,$('msgs').scrollTop],
    glass:document.body.className
  })));
  const events=[];
  session.on('Tracing.dataCollected',data=>events.push(...data.value));
  await session.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing,disabled-by-default-devtools.timeline',transferMode:'ReportEvents'});
  await page.waitForTimeout(1200);
  const done=new Promise(r=>session.once('Tracing.tracingComplete',r));
  await session.send('Tracing.end');
  await done;
  const byName={},byPaint={};
  for(const e of events){
    if(e.dur) byName[e.name]=(byName[e.name]||0)+e.dur;
    if(e.name==='Paint')byPaint[e.args.data.nodeName]=(byPaint[e.args.data.nodeName]||0)+1;
  }
  for(const info of [byName,byPaint])console.log(Object.entries(info).sort((a,b)=>b[1]-a[1]).slice(0,13));
}
(async()=>{
  const options={
    viewport:{width, height:Number(process.env.HEIGHT||844)}, deviceScaleFactor: mobile ? 2 : 1,
    isMobile:mobile, hasTouch:mobile, serviceWorkers:'block'
  };
  // Изолированный временный профиль. В приватном WebKit нельзя сохранить
  // Blob в IndexedDB для проверки крупной обложки из локального файла.
  const musicStorage=process.env.WEBKIT&&process.env.MUSIC_GLASS;
  const webkit=require('playwright').webkit;
  const browser=musicStorage?null:(process.env.WEBKIT?await webkit.launch()
    :await chromium.launch({channel:process.env.PW_CHANNEL==='bundled'?undefined:'chrome',headless:true}));
  let ctx;
  try{
    ctx=musicStorage?await webkit.launchPersistentContext('',options):await browser.newContext(options);
    const {page,errors}=await setup(ctx);
    if(process.env.DOCK_MENU)await require('./ui-dock-menu.cjs')(page,{shot,mobile});
    else if(process.env.TYPING)await require('./ui-typing.cjs')(page,{shot,mobile});
    else if(process.env.ISLAND_MOTION)await require('./ui-island-motion.cjs')(page,{shot,mobile});
    else if(process.env.WINTER_GIFT)await require('./ui-winter-gift.cjs')(page,{shot,mobile});
    else if(process.env.MUSIC_ALBUMS)await require('./ui-albums.cjs')(page,{shot,mobile});
    else if(process.env.CIRCLES)await require('./ui-circles.cjs')(page,{shot,mobile});
    else if(process.env.MUSIC_SEARCH)await require('./ui-music-search.cjs')(page,{shot,mobile});
    else if(process.env.MUSIC_GLASS)await require('./ui-music-glass.cjs')(page,{shot,mobile});
    else if(process.env.GLASS_CHECK)await require('./ui-glass.cjs')(page,{shot,mobile});
    else if(process.env.LOOKS)await require('./ui-looks.cjs')(page,{shot,width});
    else if(process.env.NAV_CHECK)await require('./ui-navigation.cjs')(page);
    else if(process.env.TRANSITIONS)await require('./ui-transitions.cjs')(page);
    else if(process.env.OPTICS)await optics(page);
    else if(process.env.VERIFY)await verify(page);
    else if(process.env.TIMINGS)await timings(page);
    else if(process.env.PROFILE)await profile(page);
    else await bench(page);
    assert.deepEqual(errors,[]);
  }finally{if(browser)await browser.close();else await ctx?.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
