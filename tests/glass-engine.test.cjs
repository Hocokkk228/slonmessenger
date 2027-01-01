// node tests/glass-engine.test.cjs. Только расчёт карт, без DOM и сети.
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../js/glass.js'),'utf8');
const part=source.slice(source.indexOf('  const neutral='),source.indexOf('  async function encode('));
const engine=WebAssembly=>Function('WebAssembly',part+'\nreturn {loadKernel,renderMap}')(WebAssembly);
const shapes=[
  [40,40,20],[45,45,22.5],[92,48,24],[314,52,24],[352,67,31],
  [390,55,27.5],[660,56,26],[1024,64,32],[851,61,27],[64,1024,11.5],
  [256,256,128],[201,301,80.5],[178,325,9.125],[531,121,45.11247250762275],[31,235,0.45],[1,1,0.5]
];
let seed=73;
const rand=n=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>8)%n;
for(let i=0;i<180;i++){
  const w=24+rand(1900),h=24+rand(880),radius=Math.min(8+rand(43),w/2,h/2);
  const scale=Math.min(1,Math.sqrt(64000/(w*h)),1024/Math.max(w,h));
  const W=Math.round(w*scale),H=Math.round(h*scale);
  shapes.push([W,H,Math.min(radius*scale,W/2,H/2)]);
}
(async()=>{
  const {loadKernel,renderMap}=engine(WebAssembly);
  const api=await loadKernel();
  assert.ok(api,'the bundled WebAssembly module must instantiate');
  assert.equal(await engine(undefined).loadKernel(),null);
  assert.equal(await engine({async instantiate(){throw Error('blocked')}}).loadKernel(),null);
  const buffer=api.memory.buffer;
  for(const args of [[1024,1024,20,2],[0,1,1,1],[1,1,0.51,0.5],[32,32,16,17],
      [32,32,NaN,1],[32,32,16,0],[-1,40,10,1],[1025,6,3,1]]){
    assert.equal(api.render(...args),0,'reject '+args);
  }
  let pixels=0;
  for (const [w,h,r] of shapes){
    const args=[w,h,r,Math.min(23,r*.62)];
    const wasm=renderMap(api,...args);
    assert.equal(wasm.buffer,buffer,'no fallback or memory growth: '+args);
    const js=renderMap(null,...args);
    assert.equal(wasm.length,w*h*4);
    pixels+=w*h;
    for(let i=0;i<wasm.length;i++){
      if(wasm[i]!==js[i])assert.fail('different pixel for '+args+' at byte '+i+' ('+wasm[i]+' vs '+js[i]+')');
    }
  }
  console.log('OK:',shapes.length,'maps,',pixels,'pixels, identical RGBA');
  if(process.env.BENCH){
    // Обработка одного набора. Кэш изображений, PNG и компоновка не входят.
    const jobs=shapes.slice(0,10).map(([w,h,r])=>[w,h,r,Math.min(23,r*.62)]);
    const run=api=>{let sum=0;
      for(let i=0;i<30;i++)for(const j of jobs)sum+=renderMap(api,...j)[0];return sum;
    };
    assert.equal(run(api),run(null));
    const samples=[[],[]];
    for(let round=0;round<13;round++)for(const idx of round%2?[0,1]:[1,0]){
      const start=performance.now();run(idx?api:null);
      samples[idx].push((performance.now()-start)/30);
    }
    const [js,wasm]=samples.map(s=>s.sort((a,b)=>a-b)[6]);
    console.log('Median per 10 uncached maps (ms)',{js,wasm,speedup:js/wasm});
  }
})().catch(err=>{console.error(err);process.exitCode=1;});
