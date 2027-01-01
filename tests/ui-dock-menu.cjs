// Проверка маршрутизации ввода на настоящей вёрстке, с локальными данными.
const assert=require('node:assert/strict');

module.exports=async function dockMenu(page,{mobile,shot}){
  const read=fn=>page.evaluate(fn);
  const dock=mobile?'#sDock':'#sideDock';
  const selector=mobile?'#sDock .sdock-page[data-p=main] button':'#sideDock button';
  const controls=await page.locator(selector).elementHandles();
  const frames=await Promise.all(controls.map(c=>c.boundingBox()));
  assert.equal(controls.length,4);
  const click=async selector=>{
    const button=page.locator(selector).first();
    if(mobile)await button.tap({timeout:3000});
    else await button.click({timeout:3000});
    await page.waitForTimeout(330);
  };
  const topAt=async()=>{
    const r=frames[3];
    return page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id,{x:r.x+r.width/2,y:r.y+r.height/2});
  };
  const same=async()=>{
    for(let i=0;i<controls.length;i++){
      assert(await controls[i].evaluate(b=>b.isConnected),'navigation button swapped');
      const r=await controls[i].boundingBox();
      for(const k of ['x','y','width','height'])assert(Math.abs(r[k]-frames[i][k])<1,'moved button '+i);
    }
    assert(await page.locator(selector).first().evaluate(b=>b.classList.contains('on')),'wrong tab');
  };
  await click('.sb-hamburger');
  assert(await page.locator(dock).evaluate(d=>d.inert),'dock accepts input behind hamburger');
  assert.equal(await topAt(),'hbBackdrop');
  await same();
  await shot(page,'menu');
  const r=frames[3],pos=[r.x+r.width/2,r.y+r.height/2];
  if(mobile)await page.touchscreen.tap(...pos);
  else await page.mouse.click(...pos);
  await page.waitForTimeout(330);
  assert(await read(()=>$('hbMenu').inert&&!$('hbMenu').matches('.show')));
  await same();
  await click('.sb-hamburger');
  await read(()=>$('sbUpd').classList.add('on'));
  await page.waitForTimeout(490);
  assert(await read(()=>{
    const b=document.querySelector('.sb-hamburger').getBoundingClientRect();
    const m=$('hbMenu').getBoundingClientRect();
    return m.top>=b.bottom+2 && m.left>=0 && m.right<=innerWidth && m.bottom<=innerHeight;
  }),'menu does not follow search');
  await click('#hbThemeWrap');
  assert(await read(()=>{
    const f=$('hbFlyout').getBoundingClientRect();
    return $('hbFlyout').classList.contains('show')&&f.left>=0&&f.top>=0&&f.right<=innerWidth&&f.bottom<=innerHeight &&
           $('hbFlyout').contains(document.elementFromPoint(f.left+28,f.top+18));
  }),'theme submenu out of bounds');
  await click('#hbFlyout button');
  assert(await read(()=>$('themeOvBackdrop').matches('.show')&&$('hbMenu').inert));
  assert(await page.locator(dock).evaluate(d=>d.inert));
  await read(()=>{closeThemeOverlay();$('sbUpd').classList.remove('on');});
  await page.waitForTimeout(510);
  await click('.sb-hamburger');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(260);
  assert.equal(await read(()=>document.querySelector('.sb-hamburger').getAttribute('aria-expanded')),'false');
  await read(()=>showModal('<div>Проверка</div>'));
  await page.waitForTimeout(290);
  assert(await page.locator(dock).evaluate(d=>d.inert));
  assert(await page.evaluate(({x,y})=>$('modal').contains(document.elementFromPoint(x,y)),{x:pos[0],y:pos[1]}),
    'dock is above dialog');
  await read(()=>closeModal());
  await page.waitForTimeout(240);
  await same();
  assert(await page.locator(dock).evaluate(d=>!d.inert));
};
