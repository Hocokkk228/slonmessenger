// MUSIC_GLASS=1 WIDTH=390 APK=1 node tests/ui-perf.cjs
// Без подключения к сервисам. Пиксели считываются с локального тестового окна.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
module.exports=async function musicGlass(page,{shot,mobile}){
  page.setDefaultTimeout(4800);
  const read=fn=>page.evaluate(fn);
  const settle=(ms=520)=>page.waitForTimeout(ms);
  const lens=async selector=>{
    await page.waitForFunction(([selector,webkit])=>{
      const el=document.querySelector(selector);
      return webkit?el?.dataset.lensSrc==='coat'&&getComputedStyle(el,'::before').filter.includes('slonLens')
        :getComputedStyle(el).backdropFilter.includes('slonLens');
    },[selector,!!process.env.WEBKIT],{timeout:3200});
  };
  const button=async (selector,playing)=>{
    const el=page.locator(selector);
    await settle(320);
    assert.equal(await el.getAttribute('aria-label'),playing?'Пауза':'Играть',selector);
    const png=await el.screenshot({scale:'css',timeout:3300});
    const result=await page.evaluate(async data=>{
      const image=new Image();
      image.src='data:image/png;base64,'+data;
      await image.decode();
      const cv=document.createElement('canvas'),s=cv.width=image.width;
      cv.height=s;
      const ctx=cv.getContext('2d');
      ctx.drawImage(image,0,0,s,s);
      const pixels=ctx.getImageData(0,0,s,s).data;
      let ink=0,light=0,n=0;
      // Только центр круга, без падающей тени и фона вокруг него.
      for(let y=0;y<s;y++)for(let x=0;x<s;x++){
        if(Math.hypot(x-s/2,y-s/2)>s*.39)continue;
        const i=(y*s+x)*4;
        const l=(.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2])/255;
        n++;if(l<.24)ink++;if(l>.60)light++;
      }
      return {ink:ink/n,light:light/n};
    },png.toString('base64'));
    const island=selector==='.isl-pp';
    const mark=island?result.light:result.ink,base=island?result.ink:result.light;
    assert(mark>.065&&mark<.61&&base>.25,selector+' '+JSON.stringify(result));
  };
  await read(()=>{_glassSet('max');_hubUser=_hubStarted=myUsername;_hubWs={readyState:1,send(){}};_hubUp=true;updateReconBanner();});
  await read(fs.readFileSync(path.join(__dirname,'fixtures/music-page.js'),'utf8'));
  if(mobile){
    await settle();
    await lens('#mmMini');
    await page.locator('.sb-hamburger').click();
    await page.waitForFunction(()=>$('mmMini').inert&&$('sDock').inert);
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>!$('mmMini').inert&&!$('sDock').inert);
    await button('.mm-mini-pp',true);
    await page.locator('.mm-mini-pp').click();
    await button('.mm-mini-pp',false);
    assert(await read(()=>$('mmMini').getBoundingClientRect().bottom<=$('sDock').getBoundingClientRect().top&&!$('mmFp')));
    await shot(page,'mini-paused');
    await page.locator('.mm-mini-pp').click();
  }
  await read(()=>{conns.peer0={open:true,send(){}};openChat('peer0');_isl();});
  await settle(640);
  await lens('#slIsl');
  assert(await read(()=>{
    const r=$('slIsl').getBoundingClientRect(),h=$('chatHdr').getBoundingClientRect();
    const cx=(_compactUI?innerWidth:h.width)/2+(_compactUI?0:h.x);
    return r.bottom<=h.top && (!_compactUI||r.top>=28) && Math.abs(r.x+r.width/2-cx)<3&&!$('mmMini');
  }),'island in free space above the chat header');
  const stats=await read(async()=>{
    const el=$('slIsl'),frame=()=>new Promise(r=>requestAnimationFrame(r));
    let layouts=0,entries=0,minAlpha=1;
    const observer=new ResizeObserver(()=>layouts++);observer.observe(el);
    const entered=e=>{if(e.target===el&&e.animationName==='islIn')entries++;};
    el.addEventListener('animationstart',entered);
    const morph=async action=>{
      action();
      const flight=el._morph;
      if(!flight)throw Error('missing island transition');
      const until=performance.now()+1600;
      do{
        await frame();
        minAlpha=Math.min(minAlpha,Number(getComputedStyle(el).opacity));
      }while(el._morph&&performance.now()<until);
      await frame();await frame();
      minAlpha=Math.min(minAlpha,Number(getComputedStyle(el).opacity));
      return !el._morph&&!el.classList.contains('isl-morph')&&flight.playState==='finished';
    };
    await frame();await frame();layouts=0;
    const opened=await morph(()=>el.click())&&el.classList.contains('open');
    const closed=await morph(()=>_islCollapse())&&!el.classList.contains('open');
    observer.disconnect();el.removeEventListener('animationstart',entered);
    return {layouts,opened,closed,entries,minAlpha};
  });
  assert(stats.opened&&stats.closed&&stats.layouts<=4,'only the final size of each island layout is measured: '+JSON.stringify(stats));
  assert(stats.minAlpha>=.98&&!stats.entries,'island stays visible through both transitions: '+JSON.stringify(stats));
  await shot(page,'island');
  await page.locator('#slIsl').click();
  await settle();
  await lens('#slIsl');
  const range=await page.waitForSelector('#islR');
  await button('.isl-pp',true);
  assert(await read(async()=>{
    const ink=document.querySelector('.isl-progress-ink');
    const animation=ink._clock;
    if(!animation)return false;
    await animation.ready;
    const t=animation.currentTime;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    return animation.currentTime>t;
  }),'progress advances between timeupdate events');
  assert(await read(()=>{
    const ink=document.querySelector('.isl-progress-ink');
    const before=ink._clock;
    _pxAudio.readyState=2;_islProg();
    const stalled=before.playState==='idle'&&!ink._clock;
    _pxAudio.readyState=4;_pxAudio.playbackRate=1.5;_islProg();
    const fast=ink._clock?.playbackRate===1.5;
    _pxAudio.playbackRate=1;_islSeek(500);
    const seek=Math.abs(ink._clock.currentTime-_pxAudio.duration*500)<2;
    _pxAudio.currentTime=82;_islProg();
    return stalled&&fast&&seek;
  }),'buffering, playback speed change and seek');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>!document.querySelector('.isl-progress-ink')._clock);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(()=>!!document.querySelector('.isl-progress-ink')._clock);
  await page.locator('.isl-pp').click();
  await button('.isl-pp',false);
  assert(await read(()=>!document.querySelector('.isl-progress-ink')._clock),'progress is parked on pause');
  assert(await range.evaluate(el=>el===document.querySelector('#islR')),'same control after pause');
  await read(()=>{_islSeek(0);_isl();});
  assert(await read(()=>_pxAudio.paused&&!!$('slIsl')&&!$('slIsl').classList.contains('bye')));
  await read(()=>{_islSeek(370);_islCollapse();$('slIsl').click();_islCollapse();});
  await settle();
  assert(await read(()=>$('slIsl').offsetHeight<=44&&!$('slIsl').classList.contains('open')));
  await page.locator('#slIsl').press('Enter');
  await settle();
  await page.locator('.isl-pp').click();
  await button('.isl-pp',true);
  assert(await read(()=>!document.querySelector('.remix-chip,.isl-remix')&&$('islD').textContent.startsWith('−') &&
    document.querySelectorAll('.isl-eq i').length===9));
  await shot(page,'island-open');
  await page.locator('.isl-expand').click();
  await settle(680);
  assert(await read(()=>{
    const panel=document.querySelector('.fp-deck'),bar=getComputedStyle(panel);
    const pp=$('fpPP'),style=getComputedStyle(pp);
    if(bar.backgroundImage!=='none'||bar.boxShadow!=='none'||bar.backdropFilter!=='none'||
       bar.backgroundColor!=='rgba(0, 0, 0, 0)'||bar.borderWidth!=='0px'||panel.dataset.lensSrc||
       style.backgroundImage!=='none'||style.boxShadow!=='none'||
       getComputedStyle(pp,'::before').content!=='none')return false;
    const c=document.createElement('canvas');c.width=c.height=1;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    function luminance(value){
      ctx.fillStyle=value;ctx.fillRect(0,0,1,1);
      const [r,g,b]=Array.from(ctx.getImageData(0,0,1,1).data,x=>x/255)
        .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
      return r*.2126+g*.7152+b*.0722;
    }
    const ink=luminance(style.color);
    for(let hue=0;hue<360;hue+=15)for(let s=50;s<=90;s++){
      if((luminance(_coverButton(hue,s))+.05)/(ink+.05)<7)return false;
    }
    return (luminance(style.backgroundColor)+.05)/(ink+.05)>=7;
  }),'solid play button has at least 7:1 contrast for all cover hues and no glass frame');
  assert(await read(async()=>{
    const w=$('mmFp'),cover=_islTr.cover;
    const {tone,fill}=await _covPalette(cover);
    const color=k=>w.style.getPropertyValue('--play-'+k);
    if(!tone||!fill||color('tone')!==tone||color('fill')!==fill)return false;
    const before=_fpLines;
    _islTr.cover=_mm.list[3].cover;_fpPaint();
    _islTr.cover=null;_fpPaint();
    await _covPalette(_mm.list[3].cover);
    if(color('tone')||color('fill')||$('fpCover').querySelector('img'))return false;
    _islTr.cover=cover;_fpPaint();
    await Promise.resolve();
    return color('tone')===tone&&color('fill')===fill&&_fpLines===before;
  }),'an old cover cannot repaint the current track');
  const fits=()=>read(()=>{
    const r=document.querySelector('.fp-deck').getBoundingClientRect(),art=$('fpCover').firstElementChild.getBoundingClientRect();
    const buttons=[...document.querySelectorAll('.fp-deck button,#fpR')].filter(b=>getComputedStyle(b).visibility!=='hidden');
    const boxes=buttons.map(b=>b.getBoundingClientRect());
    const hit=boxes.every((box,i)=>box.width>34&&box.height>32&&box.x>=r.x-1&&box.right<=r.right+1&&
      box.top>=r.top-1&&box.bottom<=r.bottom+1&&buttons[i].contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)));
    const play=$('fpPP').getBoundingClientRect();
    return {hit,centered:Math.abs(play.left+play.width/2-r.left-r.width/2)<1,
      separate:art.bottom<=r.top+1||art.right<=r.left+1,
      visible:r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1};
  });
  const expected={hit:true,centered:true,separate:true,visible:true};
  assert.deepEqual(await fits(),expected);
  await button('#fpPP',true);
  await page.locator('#fpPP').click();
  await button('#fpPP',false);
  await shot(page,'player-paused');
  const seek=await page.locator('#fpR').boundingBox();
  await page.mouse.move(seek.x+seek.width*.33,seek.y+seek.height*.75);
  await page.mouse.down();
  await page.mouse.move(seek.x+seek.width*.72,seek.y+seek.height*.75,{steps:5});
  assert(await read(()=>parseFloat($('fpR').style.getPropertyValue('--p'))>64),'progress follows pointer before release');
  await page.mouse.up();
  assert(await read(()=>Math.abs(_pxAudio.currentTime/_pxAudio.duration-.72)<.06));
  await page.locator('#fpPP').click();
  await button('#fpPP',true);
  // Собственная обложка в ID3 с синтетическим рисунком, без аудиоданных.
  if(page.viewportSize().width>=655)await read(async()=>{
    const image=$('fpCover').querySelector('img');
    await image.decode();
    const cv=document.createElement('canvas');
    cv.width=cv.height=980;
    cv.getContext('2d').drawImage(image,0,0,980,980);
    const art=await new Promise(r=>cv.toBlob(r,'image/jpeg'));
    const number=n=>new Uint8Array([n>>21&127,n>>14&127,n>>7&127,n&127]);
    const data=new Blob(['\x00image/jpeg\x00\x03\x00',art]);
    const tag=new Blob(['APIC',number(data.size),'\x00\x00',data]);
    await _mmPutRec({id:_islTr.mm,audio:new Blob(['ID3\x04\x00\x00',number(tag.size),tag])});
    await _fpFullArt(_islTr,image);
  });
  await read(()=>{
    _islTr.src='file';_pxAudio.currentTime=82;
    const lines=['Первый снег','Белые крыши','Ветер стихает','В окнах горит свет','Вечер в городе','Иней на стекле','Лёд на реке','Тихо за окном'];
    _lrcFind=async()=>({syncedLyrics:lines.map((l,i)=>'[01:'+String(i*5).padStart(2,'0')+'.00]'+l).join('\n')});
  });
  await page.locator('#fpLyB').click();
  await settle(640);
  const layout=await read(()=>{
    const stage=document.querySelector('.fp-stage').getBoundingClientRect();
    const img=$('fpCover').querySelector('img'),art=img.getBoundingClientRect();
    const cur=$('fpLy').querySelector('.cur'),ly=$('fpLy').getBoundingClientRect();
    const side=stage.width>=610&&stage.height>=175;

    return {
      opacity:getComputedStyle($('fpCover')).opacity===String(Number(side)),
      column:!side||art.right<ly.left&&art.width>=146&&Math.abs(art.width-art.height)<.1&&parseFloat(getComputedStyle(img).borderRadius)>=16,
      large:!side||parseFloat(getComputedStyle(cur).fontSize)>=28,
      inView:cur?.textContent==='Вечер в городе'&&cur.getBoundingClientRect().top>=ly.top-1&&cur.getBoundingClientRect().top<ly.bottom,
      resolution:innerWidth<655||img.naturalWidth===980
    };
  });
  assert.deepEqual(layout,{opacity:true,column:true,large:true,inView:true,resolution:true});
  await shot(page,'lyrics');
  await read(async()=>{_lrcFind=async()=>({plainLyrics:'Текст без времени\nВторая строка'});await _fpLyLoad();});
  assert(await read(()=>$('fpLy').querySelectorAll('.fp-kl.plain').length===2));
  await page.locator('#fpLyB').click();
  await settle(560);
  await read(()=>{
    $('fpTitle').textContent='Очень длинное название альбома и трека '.repeat(5);
    $('fpArtist').textContent='Имена исполнителей '.repeat(12);
    $('fpBg').style.background='white';
  });
  await settle(360);
  assert.deepEqual(await fits(),expected);
  await button('#fpPP',true);
  await read(()=>{$('fpBg').style.background='black';});
  await page.locator('#fpPP').click();
  await button('#fpPP',false);
  await read(()=>{_fpClose();});
  await settle(650);
  await read(()=>{if(_compactUI)_mobileShowList();_dockTap('main','music');});
  await settle();
  await read(()=>_mxTab('search'));
  await settle();
  await lens('.mx-sbox');
  await read(()=>_mxTab('lib'));
  await settle();
  await read(()=>{_islClose();});
  await settle();
  assert(await read(()=>!$('mmFp')&&!$('slIsl')&&!$('chatPane').classList.contains('has-island')&&!$('mmMini')&&!document.querySelector('.mx-sbox')&&!document.body.classList.contains('mm-mini-on')));
  console.log('OK: music lens, pause/play pixels, safe areas, dragging, long names and cleanup');
};
