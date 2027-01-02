// MUSIC_ALBUMS=1 node tests/ui-perf.cjs. Локальный каталог и тестовые нажатия без запуска музыки.
const assert=require('node:assert/strict');
const path=require('node:path');
module.exports=async function albums(page,{shot}){
  page.setDefaultTimeout(7500);
  await page.route('https://cdn-images.dzcdn.net/**',route=>route.fulfill({path:path.join(__dirname,'../icons/icon-512.png')}));
  await page.evaluate(()=>{
    const who={name:'Студия',id:111};
    const a={title:'Рассвет',id:222,cover_medium:'https://cdn-images.dzcdn.net/album.jpg',artist:who,release_date:'2026-03-01',nb_tracks:17};
    const tracks=Array.from({length:17},(_,i)=>({id:i+100,title:i===16?a.title:'Номер '+(i+1),artist:who,duration:190+i}));
    window.albumDemo={query:'Рассвет',release:a,items:17,artists:30};
    window.catalogFixture={
      '/search/album':{data:[{...a,id:223,nb_tracks:1},a]},
      '/search/artist':{data:[who]},
      '/search':{data:[{...tracks[16],album:a},{...tracks[0],album:a}]},
      '/album/222':{...a,tracks:{data:tracks}},
      '/artist/111/albums':{data:Array.from({length:30},(_,i)=>({...a,id:222+i,title:i?'Альбом '+i:a.title}))}
    };
    _hmSearch=async()=>[];
    _dzJsonp=async p=>catalogFixture[p.split('?')[0]]||{data:[]};
    window.actions=[];
    _mxCatalogShow=t=>actions.push(t.title);
    _mmPlay=(id,list)=>actions.push([id,list]);
    if(_compactUI)_dockTap('main','music');
    else{openMyProfilePanel();_spMusic();}
    _mxTab('search');
  });
  const info=await page.evaluate(()=>albumDemo);
  await page.locator('#mxQ').fill(info.query);
  const album=page.locator('.mxc-albums .mxc-feature').first();
  await album.waitFor();
  await page.locator('.mxc-title-track .mx-dz-song').waitFor();
  assert.equal(await album.locator('b').textContent(),info.release.title);
  assert.equal(await page.locator('[data-catalog-id="116"]').count(),1);
  await page.waitForTimeout(460);await shot(page,'results');
  await album.click();
  const top=page.locator('.sp-page').last();
  await top.locator('.mxc-track').first().waitFor();
  assert.equal(await top.locator('.mxc-track').count(),info.items);
  assert.equal(await top.locator('.mxc-hero h2').textContent(),info.release.title);
  await page.waitForTimeout(500);await shot(page,'album');
  if(await page.evaluate(()=>_compactUI))assert.equal(await page.locator('#sDock').getAttribute('data-p'),'music');
  await top.locator('.mxc-track').last().click();
  assert.deepEqual(await page.evaluate(()=>actions),[info.release.title]);
  await page.waitForTimeout(310);await shot(page,'tracks');
  await top.locator('.mxc-artist').click();
  await top.locator('.mxc-grid .mxc-tile').first().waitFor();
  assert.equal(await top.locator('.mxc-tile').count(),info.artists);
  await page.waitForTimeout(510);await shot(page,'artist');
  assert(await top.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
  await page.evaluate(()=>{_spPop(true);_spPop(true);});
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#mxQ').inputValue(),info.query);
  await page.evaluate(()=>{
    const rec=catalogFixture['/album/222'];
    _mm.list=rec.tracks.data.map((x,i)=>({id:'local'+i,title:x.title,artist:x.artist.name,dur:x.duration,album:rec.title}));
  });
  await album.click();await top.locator('.mxc-listen').waitFor();
  await top.locator('.mxc-track').nth(8).click();
  const picked=await page.evaluate(()=>actions.at(-1));
  assert.equal(picked[0],'local8');assert.equal(picked[1].length,17);
  await page.evaluate(()=>{_spPop(true);_mxS.q='Студия';return _mxSearchRun();});
  await page.locator('.mxc-artists .mxc-feature').click();
  await top.locator('.mxc-grid .mxc-tile').first().waitFor();
  assert.equal(await top.locator('.mxc-tile').count(),info.artists);
  console.log('OK',info.query,info.release.artist.name,info.items,'треков,',info.artists,'релизов');
};
