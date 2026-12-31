// GLASS_CHECK=1 WIDTH=390 node tests/ui-perf.cjs (также WIDTH=1280, WEBKIT=1).
// Только локальные экраны. Ни звонков, ни авторизации, ни проигрывания.
const assert=require('node:assert/strict');

module.exports=async function checkGlass(page,{shot,mobile}){
  const read=fn=>page.evaluate(fn);
  const settle=()=>page.waitForTimeout(550);
  const check=async (...selectors)=>{
    await settle();
    if(!process.env.WEBKIT)await page.waitForFunction(keys=>keys.every(k=>
      document.querySelector(k)?.style.getPropertyValue('--lens').includes('slonLens')),selectors,{timeout:3000});
    const data=await page.evaluate(keys=>keys.map(k=>{
      const el=document.querySelector(k);
      if(!el||!el.offsetWidth)return [k];
      const s=getComputedStyle(el);
      return [k,s.backdropFilter||s.webkitBackdropFilter,s.backgroundImage,s.boxShadow];
    }),selectors);
    for(const [k,filter,fill,rim] of data){
      assert(filter,k+' missing');
      assert.match(filter,process.env.WEBKIT?/blur\(/:/slonLens/,k+' filter: '+filter);
      assert.match(fill,/radial-gradient/,k+' sheen');
      assert.match(rim,/inset/,k+' rim');
    }
    return data;
  };
  await read(()=>_glassSet('max'));
  await check(mobile?'.sdock-glass':'#sidebar','.sb-search-wrap','#fabBtn');
  await read(()=>{$('usernameOverlay').classList.add('show');});
  await check('#authLogin .auth-glass','#authLogin .auth-field');
  await shot(page,'login');
  await read(()=>{
    $('usernameOverlay').classList.remove('show');
    $('callScreen').classList.add('show');
    $('muteBtn').classList.add('active-off');
  });
  const buttons=await check('#muteBtn','#camBtn','.cs-x-btn','.cs-type-pill');
  assert.equal(buttons[0][1],buttons[1][1],'equal buttons should share a lens');
  assert(await read(()=>getComputedStyle($('muteBtn'),'::after').content!=='none'));
  assert.equal(await read(()=>getComputedStyle(document.querySelector('.cbtn.end')).backdropFilter),'none');
  await shot(page,'call');
  await read(()=>{
    $('callScreen').classList.remove('show');
    const c=document.createElement('canvas');
    c.width=90;c.height=160;
    const ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,90,160);
    g.addColorStop(0,'#093b69');g.addColorStop(.5,'#88e5ff');g.addColorStop(1,'#442660');
    ctx.fillStyle=g;ctx.fillRect(0,0,90,160);
    c.toBlob(blob=>_stEdOpen(blob));
  });
  await page.waitForSelector('#stEd',{timeout:3500});
  await check('.st-ed-top .st-ib','#stCap');
  if(mobile)assert(await read(()=>$('sDock').inert));
  await shot(page,'story');
  await read(()=>{_stEdClose(true);slonConfirm({title:'Оформление',text:'Применить тему?'});});
  await check('.slcf-box');
  await read(()=>document.querySelector('.slcf-btn').click());
  await read(()=>{
    _mmUserLoaded=myUsername;_mm.loaded=true;
    _apiToken=()=>'';
    _mmFamLoad=async()=>{};
    if(_compactUI)_dockTap('main','music');
    else{openMyProfilePanel();_spMusic();_mxToggleFullscreen(true);}
  });
  await check('.mx-page .sp-page-hdr',mobile?'.sdock-glass':'.mx-nav');
  await shot(page,'music');
  assert(await read(()=>{
    const r=document.querySelector(_compactUI?'#sDock':'.mx-nav').getBoundingClientRect();
    return r.bottom<=innerHeight&&Math.abs(r.left+r.width/2-innerWidth/2)<2;
  }),'music dock must be centered and fully visible');
  await read(()=>{
    _mm.list=[{id:'demo',local:true,artist:'SLON',title:'Стекло'}];
    _islTr={..._mm.list[0],mm:'demo',cover:'icons/icon-192.png'};
    _fpOpen();
  });
  await check('.fp-hd .fp-ib','.fp-cap.fp-ctl2','.fp-cap.fp-row2','#fpLyB');
  await shot(page,'player');
  await read(()=>_glassSet('lite'));
  await settle();
  assert.equal(await page.locator('filter[id^="slonLens"]').count(),0);
  assert.match(await read(()=>getComputedStyle(document.querySelector('.fp-cap')).backdropFilter),/blur\(4px\)/);
  await read(()=>_glassSet('off'));
  await settle();
  assert.equal(await read(()=>getComputedStyle(document.querySelector('.fp-cap')).backdropFilter),'none');
  await read(()=>_glassSet('max'));
  await check('.fp-cap');
  await read(()=>_fpClose());
  await settle();
  assert.deepEqual(await read(()=>{
    const live=new Set(Array.from(document.querySelectorAll('[style*="--lens"]'),el=>el.style.getPropertyValue('--lens').match(/slonLens\d+/)?.[0]));
    return [...document.querySelectorAll('filter[id^="slonLens"]')].filter(f=>!live.has(f.id)).map(f=>f.id);
  }),[],'orphaned filters');
};
