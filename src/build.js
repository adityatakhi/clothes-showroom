import { cpSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root,'dist');
mkdirSync(dist,{recursive:true});
for (const path of ['src','public','business.json','package.json']) cpSync(join(root,path),join(dist,path),{recursive:true});
console.log('Production application built in dist/. Configure environment and persistent storage before starting.');
