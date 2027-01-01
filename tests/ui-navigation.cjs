// Тесты через полностью изолированный стенд NAV_CHECK=1 node tests/ui-perf.cjs.
const assert=require('node:assert/strict');

module.exports=async function checkNavigation(page){
  const read=fn=>page.evaluate(fn);
  const mobile=await read(()=>_compactUI);
  const wait=fn=>page.waitForFunction(fn,null,{timeout:3500});
  await read(()=>{
    _mmUserLoaded=myUsername;_mm.loaded=true;
    _mm.list=Array.from({length:1200},(_,i)=>({id:'s'+i,cid:'cloud'+i,
      artist:i<610?'Первый':"Артист "+i,album:'Альбом '+i%180,title:'track_'+i,local:true}));
    _apiToken=()=>'';
    _mmFamLoad=async()=>{};
    _mmLoad=async()=>{throw new Error('В памяти уже есть библиотека');};
    const sp=_spRender;window.profileCount=0;
    _spRender=function(){profileCount++;return sp.apply(this,arguments);};
    window.played=null;
    _mmPlay=(id,ids)=>{played=[id,ids.length,ids[0],ids.at(-1),_mm.src];};
    window.enterMusic=()=>{
      if(_compactUI)_dockTap('main','music');
      else {openMyProfilePanel();_spMusic();}
    };
    enterMusic();
  });
  assert.equal(await read(()=>$('mxBody').querySelectorAll('.mx-hi').length),1);
  if(mobile){
    assert.equal(await read(()=>profileCount),0);
    assert.equal(await read(()=>$('sDock').dataset.p),'music');
  }
  await wait(()=>document.querySelectorAll('#mxBody .mx-sq.art').length===12);
  assert.equal(await read(()=>document.querySelector('#mxBody .mx-sq.art b').textContent),'Первый');
  assert(await read(()=>!document.querySelector('.mx-pending-art,template.mx-tail')));
  await read(()=>{_mxTab('lib');_mxChipGo('tracks');});
  const rows='#mmList .mm-tr';
  assert(await page.locator(rows).count()<80);
  const toEnd=()=>read(()=>{const b=$('mxBody');b.scrollTop=b.scrollHeight;});
  await toEnd();
  await wait(()=>!!document.querySelector('#mmList [data-mm="s1199"]'));
  assert(await page.locator(rows).count()<80);
  await read(()=>document.querySelector('#mmList [data-mm="s1199"]').click());
  assert.deepEqual(await read(()=>played),['s1199',1200,'s0','s1199','lib']);
  await read(()=>{_mm.q='track_418';_mmPaint();});
  assert.equal(await page.locator(rows).count(),1);
  await read(()=>{_mm.q='';_mmPaint();_mxChipGo('art');});
  assert(await page.locator('.mx-groups .mx-card').count()<75);
  await toEnd();
  await wait(()=>document.querySelector('.mx-groups')?.textContent.includes('Артист 999'));
  await read(()=>_mxOpenGroup('artist','Первый'));
  await read(()=>document.querySelector('#mxArtMoreBtn').click());
  await read(()=>{const b=$('mxGroup').closest('.sp-page-body');b.scrollTo({top:b.scrollHeight,behavior:'instant'});});
  await wait(()=>!!document.querySelector('#mxArtMoreWrap [data-mm="s609"]'));
  await read(()=>document.querySelector('#mxArtMoreWrap [data-mm="s609"]').click());
  assert.deepEqual(await read(()=>played),['s609',610,'s0','s609','artist:Первый']);
  await read(()=>_mxOpenAllArtists());
  assert(await read(()=>_spTopPage().classList.contains('mx-page')&&_mxS.tab==='lib'&&_mxS.chip==='art'));
  await read(()=>{
    const box=document.createElement('div');box.id='demoList';
    _spPush('Тест','<div id="navList"></div>');$('navList').append(box);
    _mxListPage(box,{title:'Список',items:_mm.list,src:'pl:demo'});
    const b=box.closest('.sp-page-body');b.scrollTo({top:b.scrollHeight,behavior:'instant'});
  });
  await wait(()=>!!document.querySelector('#demoList [data-mm="s1199"]'));
  assert(await read(()=>$('demoList').innerHTML.length<150000));
  await read(()=>document.querySelector('#demoList [data-mm="s1199"]').click());
  assert.deepEqual(await read(()=>played),['s1199',1200,'s0','s1199','pl:demo']);
  await read(()=>{_mxTab('home');_mxTab('search');_mxTab('lib');_mxChipGo('alb');});
  await wait(()=>document.querySelectorAll('.mx-groups .mx-card').length>0);
  assert(await read(()=>document.querySelectorAll('#mxRoot').length===1));
  assert(await read(()=>{
    const a=_mxGroups('artist');_mm.list[3].artist='Новое имя';
    const b=_mxGroups('artist');return a!==b&&b.some(g=>g.name==='Новое имя')&&b===_mxGroups('artist');
  }));
  if(mobile){
    await read(()=>_spPop());
    assert(await read(()=>!$('spPanel').classList.contains('open')));
    await read(()=>{enterMusic();_tabGo('chats');enterMusic();});
    await page.waitForTimeout(360);
    assert(await read(()=>document.querySelectorAll('#mxRoot').length===1&&_spStack.length===1));
    await read(()=>{_tabGo('contacts');_tabGo('settings');_tabGo('contacts');});
    await wait(()=>$('sDock').querySelector('[data-k="contacts"]').classList.contains('on'));
    await read(()=>{const b=$('contactsPanelBody');b.scrollTop=b.scrollHeight;});
    await wait(()=>$('contactsPanelBody').textContent.includes('199'));
    await read(()=>{_tabGo('chats');openChat('peer0');});
    await page.waitForTimeout(370);
    await read(()=>{const b=$('msgs');b.scrollTo({top:b.scrollHeight-1250,behavior:'instant'});});
    await page.waitForTimeout(120);
    const y=await read(()=>$('msgs').scrollTop);
    await read(()=>{backToList();backToList();openChat('peer0');});
    await page.waitForTimeout(350);
    assert(Math.abs(y-await read(()=>$('msgs').scrollTop))<3,'повторный вход сбросил позицию');
    await page.emulateMedia({reducedMotion:'reduce'});
    await read(()=>{backToList();enterMusic();_mxTab('lib');_mxChipGo('tracks');});
    assert.equal(await read(()=>$('mxBody').getAnimations().length),0);
    assert.equal(await read(()=>document.querySelector('.mx-list-view').getAnimations().length),0);
  }
  console.log('Navigation OK',page.viewportSize().width,'1200 tracks, 591 artists, queues, search, back, repeated taps');
};
