// WINTER_GIFT=1 node tests/ui-perf.cjs. Локальный кошелёк без запросов к серверу.
const assert=require('node:assert/strict');

module.exports=async function winterGift(page,{shot,mobile}){
  page.setDefaultTimeout(6400);
  const read=fn=>page.evaluate(fn);
  const settle=()=>page.waitForTimeout(420);
  const capture=async name=>{await settle();await shot(page,'winter-'+name);};
  const frame=async kind=>page.waitForFunction(kind=>{
    const img=document.querySelector('#giftSheet slon-winter-plush img');
    return img?.complete&&img.naturalWidth&&img.src.endsWith(kind);
  },kind);

  await read(()=>{
    _hubUser=_hubStarted=myUsername;_hubWs={readyState:1,send(){}};_hubUp=true;_apiToken=()=>true;updateReconBanner();
    _glassSet('max');
    const gifts={plush:{price:50,title:'Плюшевый слоник'}};
    for(const id of Object.keys(GIFT_IMG).filter(k=>k.startsWith('hw_')))gifts[id]={price:70,title:'Ранее полученный слоник'};
    const state=window.winterTest={gifts,posted:[],sent:[],balance:180};
    api=async(path,data)=>{
      if(path==='/wallet')return {gifts,bal:state.balance,log:[]};
      if(path==='/gift/send'){
        const g=gifts[data.gift];
        if(!g)throw new Error('unknown gift');
        state.balance-=g.price;
        const id='test'+state.sent.length;
        state.sent.push({...data,text:data.text.slice(0,200),from:myUsername,id,ts:Date.now(),price:g.price});
        return {price:g.price,bal:state.balance,id};
      }
      if(path==='/gifts?u=peer1')return {gifts:[...state.sent,
        {gift:'hw_slon_ghost',from:'peer3',ts:Date.now()-400000,id:'lastyear',price:70}]};
      return {};
    };
    _mlPost=(pid,data)=>state.posted.push(data);
    _wallLoad=()=>{};
    _wal.gifts=gifts;
    openChat('peer1');
  });
  await settle();
  assert(await read(()=>{
    LS.set(_rxRecentKey(),['h:ghost','h:candy','🎃','e:smile']);
    _rxOpenPicker($('chatHdr'),'react');
    const box=$('rxBox');_rxFullRest(box);
    const ok=_rxRecent().join()==='e:smile'&&!box.querySelector('[data-s=halloween],[data-e^="h:"],.cx-hw,.hws')&&
      !!box.querySelector('[data-e="e:smile"]')&&!box.textContent.includes('🎃')&&!_esHtml('h:ghost')&&
      !rxHtml('h:pumpkin')&&!_rxValid('h:hat')&&!_rxValid('🎃');
    const s=box.querySelector('.rx-q-inp');
    s.value='🎃';s.dispatchEvent(new Event('input'));
    const searchOk=!box.querySelector('.rx-res [data-e="🎃"]');
    _rxClose(true);
    _toggleEmojiPanel();
    const sheet=$('emojiPanel');
    const pickerOk=!sheet.querySelector('.ep-hw,.hws')&&!sheet.textContent.includes('🎃')&&!!sheet.querySelector('.ep-el');
    _toggleEmojiPanel();
    return ok&&searchOk&&pickerOk;
  }),'retired emoji absent in recent, reactions, search, statuses and message picker');
  assert(await read(()=>{
    const msg={text:':h-ghost:Привет :h-hat:',id:'old'};
    updatePreview('peer1',msg.text);
    return $('sbp-peer1').textContent==='Привет'&&linkify(msg.text)==='Привет'&&
      !_replyHtml(msg).includes(':h-')&&!linkify(':h-sugar:').includes(':h-')&&
      msg.text.startsWith(':h-ghost:')&&linkify('кот :h-other:').includes(':h-other:');
  }),'old messages are presented without markup and stay intact');
  const avif='**/img/gifts/ny-plush-*.avif';
  await page.route(avif,route=>route.abort());
  await read(()=>_giftPicker('peer1'));
  await frame('loop.webp');
  await page.unroute(avif);
  await page.emulateMedia({reducedMotion:'reduce'});await frame('still.webp');
  await page.emulateMedia({reducedMotion:'no-preference'});await frame('small.avif');
  assert.deepEqual(await read(()=>[...document.querySelectorAll('.gift-cell')].map(e=>e.dataset.item)),['ny_plush','plush']);
  await capture('picker');
  assert(await read(()=>{
    const buttons=[...document.querySelectorAll('.gift-cell')],rects=buttons.map(b=>b.getBoundingClientRect());
    return rects[0].right<rects[1].left&&rects[1].right<=innerWidth&&rects[0].left>=0&&buttons.every((e,i)=>{
      const r=rects[i];return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    });
  }),'both gifts are accessible');
  await page.locator('[data-item="ny_plush"]').click();
  await frame('full.avif');
  await page.locator('#giftMsg').fill('С Новым годом!');
  await capture('confirm');
  assert(await read(()=>_giftRecord('ny_plush','Я'.repeat($('giftMsg').maxLength)).text.length===200));
  await read(()=>{$('giftSend').click();$('giftSend')?.click();});
  await page.waitForSelector('.gift-done');
  await capture('done');
  assert.deepEqual(await read(()=>[winterTest.sent.length,winterTest.posted.length,winterTest.sent[0].gift,winterTest.balance]),[1,1,'plush',130]);
  await page.locator('.gift-done .gift-send').click();
  await settle();
  const bubble=page.locator('#msgs .gift-bub').last();
  await bubble.scrollIntoViewIfNeeded();
  await capture('chat');
  assert.equal(await bubble.locator('.gift-bub-m').textContent(),'С Новым годом!');
  assert.equal(await bubble.locator('.gift-bub-t').textContent(),'Новогодний слоник');
  assert.match(await bubble.locator('.gift-bub-s').textContent(),/^Получатель · /);
  assert(await read(async()=>{
    const data=await _mlMaterialize('fixture',{...winterTest.posted[0],chat:'peer1',out:false});
    const box=document.createElement('div');appendMsg(data,box);
    return !!box.querySelector('slon-winter-plush')&&box.querySelector('.gift-bub-m').textContent==='С Новым годом!';
  }),'gift received from sync');
  await bubble.click();
  await frame('full.avif');
  assert.equal(await page.locator('.gift-tbl-m').textContent(),'С Новым годом!');
  await capture('view');
  assert((await bubble.locator('slon-winter-plush img').getAttribute('src')).endsWith('still.webp'),
    'the covered message animation is paused');
  await page.emulateMedia({reducedMotion:'reduce'});await frame('still.webp');
  await page.emulateMedia({reducedMotion:'no-preference'});await frame('full.avif');
  await read(()=>{myPerf.ui=false;_perfApply();});await frame('still.webp');
  await read(()=>{myPerf.ui=true;_perfApply();_giftClose();});
  await settle();
  assert((await bubble.locator('slon-winter-plush img').getAttribute('src')).endsWith('small.avif'),
    'the visible message animation resumes');
  assert(await read(async()=>{
    const box=document.createElement('div');
    box.innerHTML=_pxGiftsBlock('peer1');document.body.appendChild(box);
    await _giftsFill('peer1');
    const ok=!!box.querySelector('slon-winter-plush')&&!!box.querySelector('image[href$="hw_slon_ghost.png"]');
    box.querySelector('.gift-pcell').click();box.remove();
    return ok;
  }),'previously received gifts and new style both remain on the profile');
  await frame('full.avif');
  assert.equal(await page.locator('.gift-tbl-m').textContent(),'С Новым годом!');
  assert(await read(()=>{
    const plain=_giftRecord('plush','Новогодний слоник');
    const gift=_giftDisplay(_giftRecord('ny_plush',''));
    return _giftDisplay(plain)===plain&&gift.gift==='ny_plush'&&gift.text===''&&
      _giftDisplay({gift:'plush',text:'Зима'}).gift==='plush';
  }));
  console.log('Winter gifts, seasonal emoji, motion and profile OK',mobile?'mobile':'desktop');
};
