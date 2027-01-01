// TYPING=1 WIDTH=390 node tests/ui-perf.cjs
// Ввод на автономной странице. Данные не отправляются.
const assert=require('node:assert/strict');

module.exports=async function typingTest(page,{mobile}){
  page.setDefaultTimeout(4000);
  const wait=ms=>page.waitForTimeout(ms);
  const read=fn=>page.evaluate(fn);
  const idle=async()=>{
    await wait(265);
    assert(await read(()=>!document.querySelector('[data-letter-motion],.type-preview:not([hidden])')),'no stale mirror');
  };
  const insert=async (id,ch,expected=true)=>{
    await page.locator('#'+id).focus();
    await page.keyboard.insertText(ch);
    const result=await page.evaluate(async id=>{
      await new Promise(r=>requestAnimationFrame(r));
      const el=$(id);
      return [el.hasAttribute('data-letter-motion'),getComputedStyle(el).clipPath.startsWith('path('),
        !!document.querySelector('.type-preview:not([hidden])'),el===document.activeElement];
    },id);
    assert.deepEqual(result,[expected,expected,expected,true],id+' '+JSON.stringify(result));
  };
  await read(()=>{_hubUser=_hubStarted=myUsername;_hubWs={readyState:1,send(){}};_hubUp=true;updateReconBanner();});
  const sb=page.locator('#sbSearchInp');
  await insert('sbSearchInp','М');
  await insert('sbSearchInp','а');
  await insert('sbSearchInp','ш');
  await insert('sbSearchInp','а');
  await idle();
  assert.equal(await sb.inputValue(),'Маша');
  await sb.fill('');
  await sb.blur();
  await wait(370);
  await read(()=>{openChat('peer0');$('pinnedBar').classList.remove('show');$('reconBanner').classList.remove('show');});
  await wait(500);
  assert.equal(await page.locator('.msg-reveal').count(),0);
  const msg=page.locator('#msgInp');
  await msg.fill('Моя первя строка\nВторая строка');
  await msg.evaluate(el=>el.setSelectionRange(8,8));
  await insert('msgInp','а');
  assert.equal(await msg.inputValue(),'Моя первая строка\nВторая строка');
  assert.equal(await msg.evaluate(el=>el.selectionStart),9);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('[data-letter-motion]').count(),0);
  await msg.fill('');
  await insert('msgInp','Д');
  await page.keyboard.press('Backspace');
  assert.equal(await msg.inputValue(),'');
  await insert('msgInp','э');
  await msg.blur();
  assert.equal(await page.locator('[data-letter-motion]').count(),0);
  await msg.fill('');
  await insert('msgInp','вставка из буфера',false);
  await read(()=>{
    const el=$('msgInp');el.focus();
    for(const inputType of ['insertFromPaste','historyUndo','deleteContentBackward','insertCompositionText']){
      el.dispatchEvent(new InputEvent('input',{inputType,bubbles:true,data:'а',isComposing:inputType==='insertCompositionText'}));
    }
  });
  assert.equal(await page.locator('[data-letter-motion]').count(),0);
  await msg.fill('');
  await read(()=>document.body.classList.add('perf-noanim'));
  await insert('msgInp','А',false);
  await read(()=>document.body.classList.remove('perf-noanim'));
  await page.emulateMedia({reducedMotion:'reduce'});
  await insert('msgInp','Б',false);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await msg.fill('');
  await insert('msgInp','В');
  await idle();
  const live=await read(()=>{
    const text='Читаем https://example.com и <текст>';
    appendMsg({id:'sim-1',sender:'inc',text,ts:Date.now(),time:'16:00'});
    const el=document.querySelector('[data-msg-id="sim-1"] .msg-reveal');
    return [!!el,el?.textContent===text,!!el?.querySelector('a[href]'),el?.getAnimations()[0]?.animationName];
  });
  assert.deepEqual(live,[true,true,true,'msgReveal']);
  await wait(410);
  assert.equal(await read(()=>document.querySelector('.msg-reveal')?.getAnimations().length),0);
  await read(()=>{
    const holder=document.createElement('div');
    holder.id='typeDemo';holder.style='position:fixed;z-index:200001;top:50px;left:8px;width:210px';
    holder.innerHTML='<input id="passDemo" type="password"><input id="otpDemo" autocomplete="one-time-code"><input id="plainDemo" type="search">';
    document.body.append(holder);
  });
  await insert('passDemo','x',false);
  await insert('otpDemo','1',false);
  await insert('plainDemo','a');
  await read(()=>$('typeDemo').remove());
  await idle();
  await read(()=>{_mmUserLoaded=myUsername;_mm.loaded=true;_mmCloudAt=Date.now();_mmFamLoad=async()=>{};});
  if(mobile)await read(()=>_mobileShowList());
  await read(()=>_dockTap('main','music'));
  await wait(550);
  await read(()=>_mxTab('search'));
  await wait(400);
  await insert('mxQ','С');
  await idle();
  assert.equal(await page.locator('#mxQ').inputValue(),'С');
  assert.equal(await page.locator('.type-preview').count(),1);
  console.log('OK: typing, search, editing, composition, protected inputs, reduced motion and live messages');
};
