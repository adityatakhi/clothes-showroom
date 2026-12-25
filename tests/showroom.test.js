import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { contact, layout } from '../src/views.js';
import { priceInfo } from '../src/pricing.js';
const root=process.env.TEST_APP_ROOT||fileURLToPath(new URL('../',import.meta.url));
test('Launch metadata identifies real products and keeps demo pieces out of search indexes',()=>{
  const previous=process.env.INDEX_SITE;
  process.env.INDEX_SITE='true';
  try {
    const args={b:{name:'Test Studio',tagline:'Fashion',demo:false},data:{collections:[]},path:'/products/test',title:'Test',body:'',origin:'https://example.test',product:{name:'Test',code:'REAL-1',description:'Test',original_price:10000,discount_percent:28,availability:'Available',images:[{url:'/media/test.webp'}]}};
    const html=layout(args),schema=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    assert.equal(schema.offers.price,7200);
    assert.ok(html.includes('rel="canonical"'));
    assert.ok(layout({...args,product:{...args.product,demo:true}}).includes('noindex,follow'));
  } finally {
    if(previous===undefined)delete process.env.INDEX_SITE;else process.env.INDEX_SITE=previous;
  }
});
test('Contact actions use only configured details',()=>{
  assert.deepEqual(contact({}),{call:'',whatsapp:'',maps:'',instagram:''});
  // Synthetic values are used only to inspect generated links, without contacting any service.
  const c=contact({phone:'+0000000000',whatsapp:'0000000000',maps:'https://example.test/map'},{name:'Test piece',code:'TEST',colour:'Blue',url:'https://example.test/products/test'},'M');
  assert.equal(c.call,'tel:+0000000000');
  const message=new URL(c.whatsapp).searchParams.get('text');
  for(const part of ['Test piece','TEST','M','Blue','https://example.test/products/test'])assert.ok(message.includes(part));
});
async function freePort(){const s=createServer();s.listen(0,'127.0.0.1');await once(s,'listening');const port=s.address().port;await new Promise(r=>s.close(r));return port;}
test('Vercel function adapter serves the site and catalogue API',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'vera-vercel-test-')),port=await freePort();
  const child=spawn(process.execPath,['--input-type=module','-e',`import {createServer} from 'node:http';import handler from './src/server.js';createServer(handler).listen(${port},'127.0.0.1',()=>console.log('ready'));`],{cwd:root,env:{...process.env,VERCEL:'1',DATA_DIR:dir,PORT:String(port),ADMIN_PASSWORD:'',SITE_URL:'https://showroom.example'},stdio:['ignore','pipe','pipe']});
  try{
    await new Promise((resolve,reject)=>{
      let output='';
      const timeout=setTimeout(()=>reject(Error('Vercel adapter did not start. '+output)),10000);
      child.stdout.on('data',chunk=>{output+=chunk;if(output.includes('ready')){clearTimeout(timeout);resolve();}});
      child.stderr.on('data',chunk=>output+=chunk);
      child.once('error',reject);
      child.once('exit',code=>reject(Error('Vercel adapter exited '+code+'. '+output)));
    });
    const home=await fetch('http://127.0.0.1:'+port+'/');
    assert.equal(home.status,200);
    assert.ok((await home.text()).includes('https://showroom.example/'));
    const catalogue=await fetch('http://127.0.0.1:'+port+'/api/catalogue');
    assert.equal(catalogue.status,200);
    assert.equal((await catalogue.json()).products.length,29);
  }finally{
    if(child.exitCode===null){child.kill();await once(child,'exit');}
    rmSync(dir,{recursive:true,force:true});
  }
});
test('Catalogue, owner workflow, images and persistence',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'vera-test-')),port=await freePort(),base='http://127.0.0.1:'+port;
  let child,cookie='';
  async function start(){
    child=spawn(process.execPath,[join(root,'src/server.js')],{env:{...process.env,PORT:String(port),HOST:'127.0.0.1',DATA_DIR:dir,ADMIN_PASSWORD:'test-only-owner',NODE_ENV:'production'},stdio:['ignore','pipe','pipe']});
    await new Promise((resolve,reject)=>{let log='';child.stdout.on('data',c=>{log+=c;if(log.includes('listening'))resolve();});child.stderr.on('data',c=>log+=c);child.on('exit',code=>reject(Error('Server exited '+code+' '+log)));});
  }
  async function stop(){if(child&&child.exitCode===null){child.kill();await once(child,'exit');}}
  async function request(path,method='GET',data,auth=true){
    const headers={};if(auth&&cookie)headers.Cookie=cookie;
    if(data!==undefined&&!Buffer.isBuffer(data))headers['Content-Type']='application/json';
    return fetch(base+path,{method,headers,body:data===undefined?undefined:Buffer.isBuffer(data)?data:JSON.stringify(data)});
  }
  async function call(path,method,data){const r=await request(path,method,data);assert.ok(r.ok,await r.clone().text());return r.json();}
  try{
    await start();
    const seed=await call('/api/catalogue');assert.equal(seed.products.length,29);
    const spotlight=seed.products.find(p=>p.showcase);
    assert.equal(spotlight.name,'Crimson Bridal Couture Lehenga');
    assert.deepEqual(priceInfo(spotlight),{original:89900,discount:32,sale:61132});
    for(const p of seed.products.filter(p=>!p.showcase))assert.equal(priceInfo(p).discount,28);
    const home=await (await request('/')).text();
    assert.ok(home.indexOf('couture-spotlight')>home.indexOf('class="hero"'));
    assert.ok(home.indexOf('couture-spotlight')<home.indexOf('Explore the Collections'));
    const nav=home.match(/<nav class="desktop-nav"[^>]*>(.*?)<\/nav>/s)[1];
    assert.equal((nav.match(/<a /g)||[]).length,5);
    const live=await call('/api/discover?scope=%2Fsearch&q=crimson+lehenga');
    assert.equal(live.count,1);assert.ok(live.html.includes('Crimson Bridal Couture Lehenga'));
    const scoped=await call('/api/discover?scope=%2Fcategories%2Fkurtis&q=lehenga');
    assert.equal(scoped.count,0);
    const detail=await (await request('/products/'+spotlight.slug)).text();
    assert.ok(detail.includes('32% off'));assert.ok(detail.includes('rel="canonical"'));
    for(const p of seed.products)for(const im of p.images)assert.ok(existsSync(join(root,'public',im.url.slice(1))),im.url);
    for(const path of ['/','/collections','/collections/ethnic-wear','/categories/kurtis','/new-arrivals','/search?q=cotton','/shop?size=M&colour=Ivory','/products/ivory-embroidered-kurti','/wishlist','/about','/visit','/sitemap.xml','/robots.txt'])assert.equal((await request(path)).status,200,path);
    assert.equal((await request('/products/not-a-piece')).status,404);
    assert.equal((await request('/api/admin/catalogue')).status,401);
    const login=await request('/api/login','POST',{password:'test-only-owner'});assert.equal(login.status,200);cookie=login.headers.get('set-cookie').split(';')[0];
    const cat=await call('/api/admin/categories','POST',{name:'Test category',description:'Test'});
    const col=await call('/api/admin/collections','POST',{name:'Test collection',description:'Test'});
    const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
    const upload=await call('/api/admin/upload','POST',png);assert.equal((await request(upload.url)).status,200);
    const item={name:'Test garment',code:'TEST-001',category_id:cat.id,collection_id:col.id,description:'Test record',colours:['Blue','Ivory'],sizes:['S','M'],availability:'Available',images:[{url:upload.url,alt:'Test image'}],original_price:10000,discount_percent:28,demo:true,published:false,is_new:true,featured:true};
    const {id}=await call('/api/admin/products','POST',item);
    assert.equal((await call('/api/catalogue')).products.some(p=>p.id===id),false);
    await call('/api/admin/products/'+id,'PUT',{...item,name:'Updated test garment',published:true});
    assert.equal((await call('/api/catalogue')).products.find(p=>p.id===id).name,'Updated test garment');
    assert.equal(priceInfo((await call('/api/catalogue')).products.find(p=>p.id===id)).sale,7200);
    assert.equal((await request('/api/admin/categories/'+cat.id,'DELETE')).status,400);
    await call('/api/admin/categories/'+cat.id,'PUT',{name:'Renamed category',cover:upload.url});
    await call('/api/admin/collections/'+col.id,'PUT',{name:'Renamed collection',cover:upload.url});
    await stop();await start();
    assert.equal((await call('/api/catalogue')).products.find(p=>p.id===id).category,'Renamed category');
    await call('/api/admin/products/'+id,'DELETE');
    await call('/api/admin/categories/'+cat.id,'DELETE');await call('/api/admin/collections/'+col.id,'DELETE');
    await call('/api/logout','POST',{});
  }finally{await stop();rmSync(dir,{recursive:true,force:true});}
});
