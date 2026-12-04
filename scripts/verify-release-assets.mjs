import {readdirSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const references=new Set();
function scan(dir){for(const item of readdirSync(dir,{withFileTypes:true})){const path=join(dir,item.name);if(item.isDirectory())scan(path);else if(/\.(jsx?|css)$/.test(item.name)){for(const match of readFileSync(path,'utf8').matchAll(/\/(?:awards\/|album\/|escudo-circular)[^\s"'<>`)]*\.(?:png|webp|jpg)/g))references.add(match[0]);}}}
scan('src');
const missing=[...references].filter(path=>!existsSync('public'+path));
assert.deepEqual(missing,[],`Faltan imágenes de publicación: ${missing.join(', ')}`);
console.log(`${references.size} recursos de álbum, escudo y premios comprobados.`);
