// Изолированный профиль из ui-perf. Сеть и внешние скрипты отключены.
// LOOKS=1 WIDTH=390 APK=1 LOCAL_ART=1 node tests/ui-perf.cjs
const assert=require('node:assert/strict');

module.exports=async function testLooks(page,{shot,width}){
  page.setDefaultTimeout(4800);
  const read=fn=>page.evaluate(fn);
  const tab=async t=>{
    await page.locator('.look-page.in [data-tab="'+t+'"]').click();
    await page.waitForTimeout(300);
    assert.equal(await read(()=>_lk.tab),t);
  };
  const pick=async id=>page.locator('.look-page.in [data-pick="'+id+'"]').click();
  const tap=selector=>page.locator('.look-page.in '+selector).click();
  const stat=await read(()=>{
    _fbMode=false;myPremium=false;myNick='Соня';
    window.lookTest={writes:0,music:0,files:[]};
    api=async(path,data)=>{if(path==='/pmusic/delete')window.lookTest.files.push(data.id);return {};};
    _plPush=()=>window.lookTest.music++;
    _publishMyProfile=()=>window.lookTest.writes++;
    _broadcastHello=()=>window.lookTest.writes++;
    const p=_pxMe();
    p.playlist=[{id:'unchanged',src:'file',title:'Тестовая запись'}];p.track=p.playlist[0];
    // Раньше эти настройки автоматически возвращали иллюстрации на весь экран.
    myProfileWallpaper='souls';
    localStorage.setItem('sl_u_demo_chatWall',JSON.stringify('souls'));
    openChat('peer0');openMyProfilePanel();_spCustomize();
    return {
      frames:AV_FRAMES.length-1,fx:PROFILE_FX.length-1,
      tabs:LOOK_TABS.map(t=>t[0]),names:NAME_STYLES.length-1,
      retired:document.querySelectorAll('.look-plate,.look-wall,.look-chat,#lkTry,.lk-image,[data-lens-src=photo],#spCurrentPaper').length,
      patterns:new Set(PREMIUM_BG_PATTERNS.map(p=>p.id)).size,fit:AV_FRAMES.slice(1).every(p=>!!LOOK_FIT[p.id]),
      old:_avFrameParse('shark|#000|hw_leaves|hw_mist'),noFrame:_avFrameParse('|||frost'),
      legacy:_lookPatternId('pat_elephant'),unknown:_avFrameParse('missing|||missing'),
      builtIn:new URL(_lookFrame('souls'),document.baseURI).pathname,
      preview:[_lk.tab,!!$('lkAvatar').querySelector('.avf'),!!$('spCustPrev').querySelector('.look-fx'),_lkHasChanged()],
      common:!_pxDraft.playlist
    };
  });
  assert.deepEqual(stat.tabs,['frame','fx','name','theme','pattern','color','profile']);
  assert.equal(stat.retired,0);
  assert.equal(stat.frames,32);
  assert.equal(stat.fx,29);
  assert.equal(stat.names,58);
  assert.equal(stat.patterns,87);
  assert.ok(stat.fit&&stat.common);
  assert.deepEqual(stat.preview,['frame',false,false,false]);
  assert.deepEqual(stat.old,{id:'jaws',color:'',fx:'fox'});
  assert.deepEqual(stat.noFrame,{id:'',color:'',fx:''});
  assert.equal(stat.legacy,'weave_grove_orbit');
  assert.equal(stat.unknown.id+stat.unknown.fx,'');
  assert.equal(stat.builtIn,(process.env.APK&&!process.env.LOCAL_ART?'/site/':'/')+'img/styles/souls-frame.webp');
  await page.waitForTimeout(500);
  await shot(page,'frames');
  const layout=async()=>{await page.waitForFunction(()=>!_lk.page._slide||_lk.page._slide.playState==='finished');return read(()=>{
    const box=id=>$(id).getBoundingClientRect();
    const save=box('custSave'),stage=box('lkStage'),dock=$('sDock')?box('sDock'):{height:0};
    return [document.querySelectorAll('#custSave').length===1,
      save.y>=(window.innerWidth>640?0:26),save.right<=window.innerWidth,
      stage.y>=save.bottom-1,stage.left>=0,stage.right<=window.innerWidth,
      $('lkScroll').clientWidth>230,$('lkScroll').scrollWidth<=$('lkScroll').clientWidth+1,
      window.innerWidth>640||!dock.height||dock.y>save.bottom,
      !!document.elementFromPoint(save.x+save.width/2,save.y+save.height/2)?.closest('#custSave')];
  });};
  assert.deepEqual(await layout(),Array(10).fill(true));
  await tap('#lkExpand');
  assert.ok(await read(()=>$('lkTabs').scrollWidth<=$('lkTabs').clientWidth+1&&$('lkTabs').offsetHeight>68));
  await tap('#lkExpand');
  await tab('fx');
  await pick('souls');
  assert.deepEqual(await read(()=>[_spDraft.avFrame,myAvFrame,_lkLocked()]),['||souls','',false]);
  await page.waitForFunction(()=>$('spCustPrev').querySelector('.look-fx.look-live'));
  const motion=await read(()=>$('spCustPrev').getAnimations({subtree:true}).map(a=>a.animationName));
  assert.ok(motion.includes('soulPress')&&motion.includes('soulCry'));
  await pick('boom');
  await tab('frame');
  assert.equal(await read(()=>_spDraft.avFrame),'||boom');
  await pick('boom');
  await page.waitForFunction(()=>$('lkAvatar').querySelector('.avf-boom.look-live'));
  const boom=await read(()=>$('spCustPrev').getAnimations({subtree:true}).map(a=>a.animationName));
  assert.ok(boom.includes('boomRing')&&boom.includes('boomStream')&&boom.includes('boomCoin'));
  assert.deepEqual(await read(()=>[_spDraft.avFrame,_lkLocked()]),['boom||boom',false]);
  await tap('[data-view="row"]');
  assert.equal(await page.locator('#lkRow .avf-boom .look-print').count(),1);
  assert.equal(await page.locator('#lkRow .look-plate,#lkRow .look-fx').count(),0);
  await shot(page,'row');
  await tap('[data-view="profile"]');
  await pick('doom');
  assert.equal(await read(()=>_lkLocked()),true);
  await tap('#custSave');
  assert.deepEqual(await read(()=>[_lk.tab,myAvFrame,window.lookTest.files.length]),['frame','',0]);
  await tap('#lkUndo');
  assert.equal(await read(()=>_lkHasChanged()),false);
  await tap('[data-fav="tabby"]');
  await tap('[data-filter="fav"]');
  assert.equal(await page.locator('#lkGrid [data-pick]').count(),1);
  await tap('[data-filter="all"]');
  await pick('tabby');
  await page.waitForFunction(()=>$('lkAvatar').querySelector('.avf.look-live'));
  await page.waitForTimeout(280);
  const poses=await read(async()=>{
    const av=$('lkAvatar');
    await Promise.all([...av.querySelectorAll('img.look-print')].map(img=>img.decode()));
    const anim=av.getAnimations({subtree:true}).filter(a=>a.animationName?.startsWith('tabby'));
    anim.forEach(a=>a.pause());
    return [.12,.51,.54,.60,.65,.71,.75,.78,.9].map(p=>{
      for(const a of anim)a.currentTime=p*a.effect.getTiming().duration;
      return [...av.querySelectorAll('.look-print')].map(im=>Number(getComputedStyle(im).opacity));
    });
  });
  assert.deepEqual(poses.map(p=>p.indexOf(1)),[0,1,2,3,2,3,2,1,0]);
  assert.ok(poses.every(p=>p.reduce((x,y)=>x+y,0)===1));
  assert.equal(await read(()=>getComputedStyle(document.querySelector('[data-id="tabby"] .look-print')).opacity),'1');
  await shot(page,'tabby');
  await pick('iron');
  await page.waitForFunction(()=>!!$('lkAvatar').querySelector('.avf-iron')?._ironWait);
  await tap('#lkReplay');
  await page.waitForFunction(()=>$('lkAvatar').querySelector('.iron-cycle'));
  const helmet=await read(()=>{
    const root=$('lkAvatar'),visor=root.querySelector('.iron-visor');
    const motion=visor.getAnimations().find(a=>a.animationName==='ironLift');
    const points=[0,.5,.999].map(f=>{
      for(const a of root.getAnimations({subtree:true}).filter(a=>a.animationName?.startsWith('iron'))){
        a.pause();a.currentTime=f*a.effect.getTiming().duration;
      }
      return new DOMMatrix(getComputedStyle(visor).transform).m22;
    });
    const n=motion.effect.getTiming().iterations;
    for(const a of root.getAnimations({subtree:true}))a.finish();
    return {points,n};
  });
  assert.equal(helmet.n,1);
  assert.ok(helmet.points[0]>.98&&helmet.points[1]<.3&&helmet.points[2]>.98);
  await page.waitForFunction(()=>!!$('lkAvatar').querySelector('.avf-iron')?._ironWait);
  await read(()=>{window.oldHelmet=$('lkAvatar').querySelector('.avf-iron');});
  await pick('jaws');
  assert.equal(await read(()=>window.oldHelmet._ironWait),0);
  await page.waitForFunction(()=>$('lkAvatar').querySelector('.avf-jaws.look-live'));
  assert.ok(await read(()=>$('lkAvatar').getAnimations({subtree:true}).some(a=>a.animationName==='jawBite')));
  await shot(page,'jaws');
  if(width===390){
    const saved=page.viewportSize();
    for(const [w,h] of [[480,320],[560,344],[640,360]]){
      await page.setViewportSize({width:w,height:h});
      await page.waitForTimeout(300);
      const landscape=await read(()=>{
        const bounds=el=>el.getBoundingClientRect();
        const stage=bounds($('lkStage')),grid=bounds($('lkScroll')),dock=bounds($('sDock'));
        const first=$('lkGrid').querySelector('article');
        return [stage.right<=grid.left,stage.bottom<=dock.top,grid.bottom<=dock.top,
          bounds(first.querySelector('.lk-label')).bottom<=grid.bottom+1,
          bounds(first.querySelector('.lk-label')).bottom<=bounds(first).bottom+1];
      });
      assert.deepEqual(landscape,[true,true,true,true,true],'Каталог в альбомной ориентации '+w);
    }
    await page.setViewportSize(saved);
    await page.waitForTimeout(250);
  }
  await tab('fx');await pick('souls');
  await tab('theme');await pick('koi');
  await tab('name');await pick('g:#bbc3cc,#767985,#bbc3cc');
  await tab('profile');
  assert.equal(await page.locator('#pxMusic .px-pl-row').count(),1);
  await read(()=>{_pxMe().playlist.push({id:'another-device',src:'file',title:'Другая запись'});});
  await tab('frame');
  assert.ok(await read(()=>!_lkLocked()));
  await tap('#custSave');
  await page.waitForTimeout(340);
  const result=await read(()=>({
    saved:myAvFrame,shown:$('spAv').dataset.avframe,marker:$('profAvEl').querySelector('.avf')?.className,
    bg:myProfileWallpaper,theme:myProfileTheme,chat:$('msgs').classList.contains('look-chat'),
    hello:_myHelloFor('peer1').avFrame,px:_pxMe().name,files:_pxMe().playlist.map(x=>x.id),
    released:!_lk&&!_spDraft&&!_pxDraft,api:window.lookTest
  }));
  assert.deepEqual(result,{saved:'jaws||souls',shown:'jaws',marker:'avf avf-jaws',bg:'',
    theme:'koi',chat:false,hello:'jaws||souls',px:'g:#bbc3cc,#767985,#bbc3cc',files:['unchanged','another-device'],
    released:true,api:{writes:0,music:0,files:[]}});
  await shot(page,'saved');
  await read(()=>{_spCustomize('pattern');});
  await page.waitForTimeout(330);
  await tap('[data-layout="dust"]');
  await pick('weave_souls_dust');
  assert.equal(await read(()=>getComputedStyle($('lkBg')).backgroundImage.includes('data:image/svg+xml')),true);
  assert.equal(await read(()=>!!$('spCustPrev').querySelector('.look-wall')),false);
  await tab('color');await pick('koi');
  assert.equal(await read(()=>_spDraft.color),'#f8845c|#083347');
  await tab('profile');
  await read(()=>{_pxDel(0);_spPop();_spCustomize('frame');});
  await page.waitForTimeout(370);
  const second=await layout();
  if(second.includes(false)){
    console.log(width,second,await read(()=>{
      const debug=[];
      for(let node=$('lkStage');node;node=node.parentElement){
        const cs=getComputedStyle(node);
        debug.push([node.id||node.className||node.tagName,node.scrollLeft,Math.round(node.getBoundingClientRect().left),cs.transform,cs.overflowX]);
      }
      return debug;
    }));
    await shot(page,'failure');
  }
  assert.deepEqual(second,Array(10).fill(true));
  assert.deepEqual(await read(()=>[myAvFrame,_pxMe().playlist.length,window.lookTest.files.length]),['jaws||souls',2,0]);
  assert.equal(await page.locator('#lkGrid [data-fav="tabby"]').getAttribute('aria-pressed'),'true');
  await read(()=>{myPremium=true;_lkTab('frame');_lkPick('leopard');});
  assert.equal(await read(()=>_lkLocked()),false);
  await page.emulateMedia({reducedMotion:'reduce'});
  await read(()=>{_lkTab('frame');_lkPick('iron');});
  await page.waitForTimeout(100);
  assert.ok(await read(()=>!$('lkAvatar').querySelector('.avf-iron')._ironWait&&
    new DOMMatrix(getComputedStyle($('lkAvatar').querySelector('.iron-visor')).transform).m22<.3));
  await read(()=>{_lkTab('frame');_lkPick('tabby');});
  await page.waitForTimeout(150);
  assert.deepEqual(await read(()=>[...$('lkAvatar').querySelectorAll('img.look-print')].map(i=>getComputedStyle(i).opacity)),['1','0','0','0']);
  assert.ok(await read(()=>$('spCustPrev').getAnimations({subtree:true}).every(a=>!a.animationName?.startsWith('tabby'))));
  await page.emulateMedia({reducedMotion:'no-preference'});
  const audit=await read(async()=>{
    const files=[LOOK_DIR+'souls.webp',
      ...AV_FRAMES.slice(1).map(p=>_lookFrame(p.id)),...['tabby2','tabby3','tabby4'].map(_lookFrame)];
    const bad=[],out=[];
    for(let i=0;i<files.length;i+=6)await Promise.all(files.slice(i,i+6).map(async url=>{
      const img=new Image();img.src=url;
      try{await img.decode();if(img.naturalWidth<280||img.naturalWidth!==img.naturalHeight)bad.push(url);}catch(e){bad.push(url);}
    }));
    for(const p of AV_FRAMES.slice(1)){
      _lkPick(p.id);
      const rect=e=>e.getBoundingClientRect();
      const host=rect($('lkAvatar')),box=rect($('lkAvatar').querySelector('.look-fit')),stage=rect($('lkStage'));
      const [x,y]=LOOK_FIT[p.id];
      const err=Math.hypot(box.x+box.width*x/354-(host.x+host.width/2),box.y+box.height*y/354-(host.y+host.height/2));
      if(err>1.5||box.top<stage.top-4||box.left<stage.left-4||box.right>stage.right+4||box.bottom>stage.bottom+4)out.push([p.id,Math.round(err*100)/100,Math.round(box.top-stage.top),Math.round(box.left-stage.left)]);
    }
    const grid=$('lkScroll');
    grid.scrollTo({top:grid.scrollHeight,behavior:'instant'});
    return {n:files.length,bad,out};
  });
  assert.equal(audit.n,36);
  assert.deepEqual(audit.bad,[]);
  assert.deepEqual(audit.out,[]);
  await page.waitForTimeout(100);
  if(width<=640)assert.ok(await read(()=>document.querySelector('#lkGrid article:last-child').getBoundingClientRect().bottom<$('sDock').getBoundingClientRect().top));
  const theme=await read(()=>{
    _spPop();myPremium=false;_spGeneral();_spAppearanceThemes();
    const grid=$('profThemeGrid'),body=document.body;
    body.classList.add('perf-noanim');
    const choose=id=>grid.querySelector('[data-palette="'+id+'"]').click();
    choose('skin_doom');
    const locked=!body.dataset.skin;
    choose('skin_boom');
    const picked=[body.dataset.skin,grid.querySelector('[aria-pressed=true]')?.dataset.palette,$('spCurrentTheme').textContent];
    choose('liketg');
    body.classList.remove('perf-noanim');
    return [grid.querySelectorAll('[data-palette]').length,grid.querySelectorAll('img').length,
      !!$('spCurrentPaper'),locked,...picked,body.dataset.theme,!body.dataset.skin];
  });
  assert.deepEqual(theme,[32,0,false,true,'boom','skin_boom','Доктор Бум','liketg',true]);
  await read(()=>{closeMyProfilePanel();});
  await page.waitForTimeout(370);
  await read(()=>{
    peerAvFrames.peer1='tabby||souls|souls';peerProfileWallpapers.peer1='souls';peerProfileThemes.peer1='koi';
    updateSbName('peer1');updateSbName('peer1');
    _ppRender('peer1');$('peerProfBackdrop').classList.add('show');$('peerProfOverlay').classList.add('show');
  });
  await page.waitForTimeout(610);
  const peer=await read(()=>{
    const r=e=>e.getBoundingClientRect();
    const host=$('peerProfAv');
    return [document.querySelectorAll('#si-peer1>.look-plate').length,
      !!document.querySelector('#si-peer1.np-host,#peerProfHero .look-wall,#peerProfHero.pp-custom'),host.dataset.avframe,
      r(host.querySelector('.look-fit')).bottom<r($('peerProfName')).top,
      $('peerProfOverlay').dataset.lookTheme,$('peerProfHero').dataset.lookFx];
  });
  assert.deepEqual(peer,[0,false,'tabby',true,'koi','souls']);
  const compact=await read(()=>{
    const host=$('si-peer1'),av=host.querySelector('.sb-av');
    const result=[av.dataset.avframe,av.querySelectorAll('.avf>.look-fit img').length,
      av.getAnimations({subtree:true}).length,getComputedStyle($('dot-peer1')).zIndex];
    peerAvFrames.peer1='boom||souls|raven';updateSbName('peer1');
    result.push(av.dataset.avframe,host.querySelectorAll('.avf').length);
    return result;
  });
  assert.deepEqual(compact,['tabby',1,0,'3','boom',1]);
  await shot(page,'peer');
  const removed=await read(()=>{
    peerAvFrames.peer1='';peerProfileWallpapers.peer1='';peerProfileThemes.peer1='';
    updateSbName('peer1');_ppRender('peer1');
    return document.querySelectorAll('#si-peer1>.look-plate,#si-peer1 .avf,#peerProfHero .avf,#peerProfHero .look-wall,#peerProfHero .look-fx').length;
  });
  assert.equal(removed,0);
  console.log('Оформление',width,'— 32 рамки, 29 отдельных эффектов, без наборов и обоев, анимация, Premium, черновик, палитры, сохранение, карточка собеседника и офлайн-пути в порядке');
};
