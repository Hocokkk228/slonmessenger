// GLASS_CHECK=1 WIDTH=390 node tests/ui-perf.cjs (также WIDTH=1280, WEBKIT=1).
// Только локальные экраны. Ни звонков, ни авторизации, ни проигрывания.
const assert=require('node:assert/strict');

module.exports=async function checkGlass(page,{shot,mobile}){
  const read=fn=>page.evaluate(fn);
  const settle=()=>page.waitForTimeout(550);
  const checkDock=async music=>{
    const cells=await page.evaluate(({mobile,music})=>{
      const bar=document.querySelector(mobile?'#sDock .sdock-page:not([inert])':music?'.mx-nav':'#sideDock');
      const center=r=>r.left+r.width/2;
      const ind=mobile?document.querySelector('#sDock .sdock-ind').getBoundingClientRect():null;
      const pseudo=mobile?null:getComputedStyle(bar,'::before');
      // Для ::before вычисленные значения указаны до zoom боковой панели.
      const bounds=bar.getBoundingClientRect();
      const scale=bounds.width/parseFloat(getComputedStyle(bar).width);
      const selectedX=ind?center(ind):bounds.x+scale*(bar.clientLeft+
        parseFloat(pseudo.left)+new DOMMatrix(pseudo.transform).m41+parseFloat(pseudo.width)/2);
      return Array.from(bar.querySelectorAll(':scope > button'),button=>{
        const cell=button.getBoundingClientRect();
        const artwork=button.querySelector('svg,img');
        const icon=artwork.getBoundingClientRect();
        // Заполненные ноты и активное облачко оставляем, а контуры и отверстия — прозрачными.
        const outlines=[...artwork.querySelectorAll('path,circle,rect')].filter(shape=>
          !shape.matches('.sdk-solid')||!button.matches('.on'));
        const clear=!artwork.matches('svg[fill="none"]')||(
          getComputedStyle(artwork).fill==='none'&&outlines.every(shape=>
            getComputedStyle(shape).fill==='none'&&getComputedStyle(shape).stroke!=='none'));
        const text=button.querySelector(mobile?'.sdk-lbl':'span');
        const label=text.getBoundingClientRect();
        // В WebKit при zoom ширина прокрутки и clientWidth округляются по-разному.
        const letters=document.createRange();letters.selectNodeContents(text);
        const clipped=letters.getBoundingClientRect().width>label.width+.5||text.scrollWidth>text.clientWidth+1;
        return {name:button.textContent.trim(),clear,clipped,size:icon.height,dx:Math.abs(center(icon)-center(label)),
          x:Math.abs(center(icon)-center(cell)),y:Math.abs((icon.top+label.bottom-cell.top-cell.bottom)/2),
          gap:label.top-icon.bottom,lens:button.classList.contains('on')?Math.abs(center(cell)-selectedX):0};
      });
    },{mobile,music});
    assert.equal(cells.length,music?3:4);
    for(const c of cells){
      assert(c.clear,'dock outline filled: '+c.name);
      assert(!c.clipped,'dock label clipped: '+c.name);
      assert(c.size>0 && c.dx<1 && c.x<1 && c.y<2 && c.gap>=0 && c.lens<1.5,
        'dock alignment '+JSON.stringify(c));
    }
  };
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
  await checkDock(false);
  // При стандартной тонировке док поверх живого списка пропускает около 70%
  // фона. Набор кнопок плеера не должен менять это значение в светлой теме.
  const dockStyle=await page.evaluate(mobile=>{
    const bar=document.querySelector(mobile?'.sdock-glass':'#sideDock');
    const list=document.getElementById(mobile?'sbScroll':'sbList');
    const c=document.createElement('canvas');c.width=c.height=1;
    const ctx=c.getContext('2d');
    ctx.fillStyle=getComputedStyle(bar).backgroundColor;
    ctx.fillRect(0,0,1,1);
    return [getComputedStyle(list).maskImage,ctx.getImageData(0,0,1,1).data[3]];
  },mobile);
  if(mobile)assert.equal(dockStyle[0],'none','mobile list is masked under the dock');
  else assert.match(dockStyle[0],/0\.33\d*/, 'desktop list fades to one-third at the bottom');
  assert(Math.abs(dockStyle[1]-76)<=2,'dock tint '+dockStyle[1]);
  await require('./ui-dock-menu.cjs')(page,{mobile,shot});
  if(!mobile) {
    await check('#sideDock');
    // Один док в пределах боковой панели. Последняя строка не закрыта.
    assert(await read(()=>{
      const sb=$('sidebar').getBoundingClientRect(),d=$('sideDock').getBoundingClientRect();
      const list=$('sbList');list.scrollTo({top:list.scrollHeight,behavior:'instant'});
      return d.left>=sb.left && d.right<=sb.right && d.bottom<=sb.bottom &&
        list.lastElementChild.getBoundingClientRect().bottom<=d.top;
    }),'sidebar dock covers last chat');
    await read(()=>$('sbList').scrollTo({top:0,behavior:'instant'}));
    const dock=page.locator('#sideDock');
    for(const k of ['contacts','settings','chats']){
      await dock.locator('[data-k="'+k+'"]').click({timeout:3000});
      await settle();
      assert.equal(await dock.locator('button.on').getAttribute('data-k'),k);
      await checkDock(false);
      const offset=await dock.evaluate(el=>{
        const s=getComputedStyle(el,'::before'),b=el.querySelector('button.on');
        return Math.abs(parseFloat(s.left)+new DOMMatrix(s.transform).m41-b.offsetLeft)+Math.abs(parseFloat(s.width)-b.offsetWidth);
      });
      assert(offset<2,'offset at '+k+': '+offset);
    }
  }
  await read(()=>{$('usernameOverlay').classList.add('show');});
  await check('#authTabs','#authLogin .auth-field');
  await shot(page,'login');
  assert(await read(()=>{
    const s=getComputedStyle(document.querySelector('.auth-glass'));
    const sample=document.createElement('i');
    document.body.append(sample);
    sample.style.background='var(--g-selected)';
    const ref=getComputedStyle(sample).backgroundImage;
    sample.remove();
    return ref.includes('radial-gradient')&&s.backgroundImage.startsWith(ref);
  }),'glass uses the dock droplet highlight');
  const account=page.locator('#authTabs');
  const start=await account.boundingBox();
  await account.locator('button').last().click();
  await settle();
  assert(await page.locator('#authRegister').isVisible());
  assert.equal(await account.locator('button.on').getAttribute('aria-controls'),'authRegister');
  const changed=await account.boundingBox();
  assert(Math.abs(changed.y-start.y)<1,'registration jumps '+(changed.y-start.y));
  await account.locator('button').first().click();
  await settle();
  assert(await page.locator('#authLogin').isVisible());
  await read(()=>_authGo('authRecover'));
  await settle();
  assert(!await account.isVisible(),'registration should not cover recovery');
  await read(()=>_authGo('authLogin'));
  await settle();
  assert(await account.isVisible());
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
  await checkDock(true);
  await shot(page,'music');
  assert(await read(()=>{
    const r=document.querySelector(_compactUI?'#sDock':'.mx-nav').getBoundingClientRect();
    return r.bottom<=innerHeight&&Math.abs(r.left+r.width/2-innerWidth/2)<2;
  }),'music dock must be centered and fully visible');
  if(!mobile){
    const box=await page.locator('.mx-nav button').first().boundingBox();
    const target=await page.locator('.mx-nav button').last().boundingBox();
    const y=box.y+box.height/2;
    await page.mouse.move(box.x+box.width/2,y);
    await page.mouse.down();
    await page.mouse.move(target.x+target.width/2,y,{steps:5});
    await page.waitForTimeout(85);
    assert(await read(()=>document.querySelector('.mx-nav .drop-over')?.dataset.t==='lib'&&_mxS.tab==='home'));
    await page.mouse.up();
    await settle();
    assert(await read(()=>_mxS.tab==='lib'&&!document.querySelector('.drop-drag')));
    await checkDock(true);
    await shot(page,'library');
  }
  await read(()=>{
    _mm.list=[{id:'demo',local:true,artist:'SLON',title:'Стекло'}];
    _islTr={..._mm.list[0],mm:'demo',cover:'icons/icon-192.png'};
    _fpOpen();
  });
  await check('.fp-hd .fp-ib');
  assert(await read(()=>getComputedStyle(document.querySelector('.fp-deck')).backdropFilter==='none'));
  await shot(page,'player');
  await read(()=>_glassSet('lite'));
  await settle();
  assert.equal(await page.locator('filter[id^="slonLens"]').count(),0);
  assert.match(await read(()=>getComputedStyle(document.querySelector('.fp-hd .fp-ib')).backdropFilter),/blur\(4px\)/);
  await read(()=>_glassSet('off'));
  await settle();
  assert.equal(await read(()=>getComputedStyle(document.querySelector('.fp-hd .fp-ib')).backdropFilter),'none');
  await read(()=>_glassSet('max'));
  await check('.fp-hd .fp-ib');
  await read(()=>_fpClose());
  await settle();
  await read(()=>{
    const bar=document.createElement('div');
    bar.id='testTabs';bar.className='px-tabs';
    bar.style.cssText='position:fixed;inset:50% 10px auto;z-index:99999';
    bar.innerHTML='<button class="px-tab sel">Стена</button><button class="px-tab" hidden>Подарки</button><button class="px-tab">Публикации</button>';
    bar.onclick=({target})=>{for(const b of bar.children)b.classList.toggle('sel',b===target);};
    document.body.append(bar);
  });
  await page.locator('#testTabs button').last().click();
  for(const hidden of [true,false]){
    await page.evaluate(v=>document.querySelector('#testTabs').children[1].hidden=v,hidden);
    await settle();
    const delta=await read(()=>{
      const bar=$('testTabs'),active=bar.querySelector('.sel'),d=getComputedStyle(bar,'::before');
      return Math.abs(parseFloat(d.left)+new DOMMatrix(d.transform).m41-active.offsetLeft)+Math.abs(parseFloat(d.width)-active.offsetWidth);
    });
    assert(delta<2,'misaligned droplet with '+(hidden?'two':'three')+' visible tabs: '+delta);
  }
  await read(()=>$('testTabs').remove());
  await read(()=>{if(!_compactUI)_mxToggleFullscreen(false);_tabGo('chats');});
  await settle();
  // Шапка чата и открытый профиль. Настоящие кнопки остаются поверх линз.
  await read(()=>{
    _hubUser=_hubStarted=myUsername;_hubWs={readyState:1,send(){}};_hubUp=true;
    openChat('peer0');
    $('pinnedBar').classList.remove('show');$('reconBanner').classList.remove('show');
  });
  const panels=mobile?['#chatHdr .ch-back','#chatHdr .ch-pill','#chActs']:['#chatHdr'];
  await check(...panels);
  async function hit(keys){
    for(const key of keys){
      assert(await page.locator(key).first().evaluate(el=>{
        const r=el.getBoundingClientRect();
        return r.height>=32&&r.width>=30&&r.left>=0&&r.right<=innerWidth+.5&&
          el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
      }),key+' covered or offscreen');
    }
  }
  await hit(['#chAv','#chCallBtn','#chMoreBtn',mobile?'#chatHdr .ch-back':'#chSearchBtn']);
  await page.locator('#chAv').click({timeout:2600});
  await check('#peerProfOverlay .pp-hdr','#peerProfActions');
  await hit(['#peerProfMoreBtn','#peerProfOverlay .pp-hdr .sp-tb-btn','#peerProfActions button:nth-child(1)',
    '#peerProfActions button:nth-child(2)','#peerProfActions button:nth-child(3)','#peerProfActions button:nth-child(4)']);
  assert(await read(()=>{
    const actions=$('peerProfActions'),header=$('peerProfOverlay').querySelector('.pp-hdr').getBoundingClientRect();
    const avatar=$('peerProfAv').getBoundingClientRect();
    return header.bottom<=avatar.top&&avatar.bottom<=actions.getBoundingClientRect().top&&
      [...actions.querySelectorAll('span')].every(label=>label.scrollWidth<=label.clientWidth+1);
  }),'profile header overlaps avatar or actions are clipped');
  if(process.env.WEBKIT){
    for(const key of [...panels,'#peerProfOverlay .pp-hdr','#peerProfActions']){
      assert(await page.locator(key).first().evaluate(el=>el.dataset.lensSrc==='coat'&&
        getComputedStyle(el,'::before').filter.includes('slonLens')),key+' has no WebKit reflection');
    }
  }
  await shot(page,'profile');
  await page.locator('#peerProfOverlay .pp-hdr .sp-tb-btn').first().click();
  await settle();
  assert.equal(await page.locator('#peerProfOverlay.show').count(),0);
  assert.deepEqual(await read(()=>{
    const live=new Set(Array.from(document.querySelectorAll('[style*="--lens"],[data-lens-src]'),el=>(el.style.getPropertyValue('--lens')||el.style.getPropertyValue('--proj-filter')).match(/slonLens\d+/)?.[0]));
    return [...document.querySelectorAll('filter[id^="slonLens"]')].filter(f=>!live.has(f.id)).map(f=>f.id);
  }),[],'orphaned filters');
};
