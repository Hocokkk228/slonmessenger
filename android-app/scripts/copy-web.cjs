// Копирует веб-версию SLON (корень репозитория) в www/ — она встраивается в APK.
// Так приложение запускается мгновенно и работает с тем же кодом, что и сайт.
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..','..'),www=path.resolve(__dirname,'..','www');
fs.rmSync(www,{recursive:true,force:true});fs.mkdirSync(www,{recursive:true});
const copy=(rel)=>{const src=path.join(root,rel),dst=path.join(www,rel);
  if(fs.statSync(src).isDirectory()){fs.mkdirSync(dst,{recursive:true});for(const f of fs.readdirSync(src))copy(path.join(rel,f));}
  else fs.copyFileSync(src,dst);};
for(const f of ['index.html','style.css','manifest.json','sw.js','privacy.html','terms.html','js','icons','img'])copy(f);
// index.html приложения — загрузчик: свежий интерфейс с сайта, встроенная копия (app.html) — если сети нет
fs.renameSync(path.join(www,'index.html'),path.join(www,'app.html'));
fs.copyFileSync(path.join(__dirname,'loader.html'),path.join(www,'index.html'));
// версия сборки — приложение сравнивает её с version.json на сайте и предлагает обновиться
const ver=require('../package.json').version;
const store=process.env.SLON_STORE||'';   // rustore — сборка для RuStore: без предложений скачать APK с сайта
fs.writeFileSync(path.join(www,'app-version.json'),JSON.stringify({version:ver,build:Date.now(),store}));
console.log('www готов, версия',ver);
// большие ресурсы внутрь APK: расшифровка голосовых, шрифты
require('child_process').execFileSync(process.execPath,[require('path').join(__dirname,'fetch-assets.cjs')],{stdio:'inherit'});
