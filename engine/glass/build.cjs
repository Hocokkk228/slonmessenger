// Обычная сборка сайта и APK уже содержит модуль. Этот скрипт нужен
// только при изменении lens.cpp. Пример: ZIG=/path/to/zig node engine/glass/build.cjs
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const target = path.resolve(__dirname, '../../js/glass.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slon-lens-'));
try {
  const wasm = path.join(dir, 'lens.wasm');
  execFileSync(process.env.ZIG || 'zig', [
    'c++','-target','wasm32-freestanding','-std=c++17','-O3','-nostdlib',
    '-fno-exceptions','-fno-rtti','-mbulk-memory','-Wl,--no-entry',
    '-Wl,--export=render','-Wl,--export=curve','-Wl,--export-memory','-Wl,--strip-all',
    '-Wl,-z,stack-size=4096','-Wl,--initial-memory=327680','-Wl,--max-memory=327680',
    path.join(__dirname,'lens.cpp'),'-o',wasm
  ],{stdio:'inherit'});
  const binary = fs.readFileSync(wasm);
  const mod = new WebAssembly.Module(binary);
  if (WebAssembly.Module.imports(mod).length) throw Error('Unexpected Wasm imports');
  const source = fs.readFileSync(target,'utf8');
  const pattern = /const lensWasm='[A-Za-z0-9+/=]*';/g;
  if (source.match(pattern)?.length !== 1) throw Error('Missing Wasm marker');
  const result = source.replace(pattern,"const lensWasm='"+binary.toString('base64')+"';");
  if (process.argv.includes('--check')) {
    if (result !== source) throw Error('Rebuild js/glass.js with Zig 0.14.1');
  } else if (result !== source) fs.writeFileSync(target,result);
  console.log('lens.cpp → js/glass.js',binary.length,'bytes');
} finally {
  fs.rmSync(dir,{force:true,recursive:true});
}
