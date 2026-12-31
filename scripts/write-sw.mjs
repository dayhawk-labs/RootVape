import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
async function list(dir) { const out = []; for (const e of await readdir(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) out.push(...await list(p)); else if (e.name !== 'sw.js') out.push(p); } return out; }
const files = (await list('dist')).sort();
const hash = createHash('sha256'); for (const p of files) hash.update(await readFile(p));
const cache = 'rootvape-' + hash.digest('hex').slice(0, 12), paths = files.map((p) => './' + relative('dist', p).replaceAll('\\', '/'));
await writeFile('dist/sw.js', `const CACHE=${JSON.stringify(cache)},FILES=${JSON.stringify(paths)};
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rootvape-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match(new URL('./index.html',self.registration.scope))));}else{e.respondWith(caches.match(e.request).then(cached=>cached||fetch(e.request)));}});
`);
console.log('Offline cache generated for ' + files.length + ' app assets.');
