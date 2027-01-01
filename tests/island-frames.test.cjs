// Проверка часов панели GNOME в Node, без оболочки, моста или медиаплеера.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const base='desktop-app/gnome-island/';
const extension=fs.readFileSync(base+'extension.js','utf8').replace(/^import .*$/gm,'').replace('export default class','class');
const logic=fs.readFileSync(base+'logic.js','utf8').replace(/\bexport function/g,'function');
let now=0;
const env={Clutter:{AnimationMode:{EASE_OUT_CUBIC:1}},GLib:{get_monotonic_time:()=>Math.round(now*1e6)},Extension:class{}};
vm.runInNewContext(logic+'\n'+extension+'\nthis.Island=SlonIsland;',env);
const island=new env.Island();
const actor=()=>({text:'',show(){},hide(){},remove_all_transitions(){},ease(){}});
let starts=0,stops=0,paints=0,active=false;
Object.assign(island,{
  _frames:{is_playing:()=>active,stop(){if(active)stops++;active=false;},start(){starts++;active=true;}},
  _alive:true,_button:{menu:{isOpen:true}},_prev:actor(),_next:actor(),_lyricBase:actor(),
  _lyricCanvas:{...actor(),queue_repaint(){paints++;}},
  _track:{status:'Playing',rate:1,duration:12},_lastPosition:0,_positionAt:0,
  _lines:[{time:0,text:'Первая строка'},{time:4,text:'Другая строка'},{time:7,text:'Последняя'}],_currentIndex:-2
});
island._syncFrames();
island._syncFrames();
assert.equal(starts,1);
for(const hz of [60,90,120,144]){
  let progress=-1;
  for(let i=0;i<hz;i++){
    now=i/hz;
    island._tick();
    assert(island._progress>progress,'position follows each display frame');
    progress=island._progress;
  }
}
assert.equal(paints,2+60+90+120+144);
island._track.status='Paused';
island._lastPosition=5;
island._syncFrames();
assert.equal(active,false);
assert.equal(island._currentIndex,1);
island._track.status='Playing';
island._lastPosition=0;
island._positionAt=now;
island._syncFrames();
assert.equal(island._currentIndex,0);
island._syncFrames(false);
assert.equal(active,false);assert.equal(stops,2);
island._lines=[];
island._syncFrames();
assert.equal(active,false);
const lines=[{time:1},{time:2},{time:2},{time:4}];
for(const t of [0,.9,1,1.99,2,2.1,3.98,4,5,7])assert.equal(env.lineAt(lines,t,7).index,lines.findLastIndex(l=>l.time<=t));
console.log('OK: frame cadence, pause, seek, menu visibility and duplicate timestamps');
