import { readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { createServer } from 'node:http';
import { randomBytes, randomUUID, timingSafeEqual, createHash } from 'node:crypto';
import * as V from './views.js';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
if(existsSync(join(root,'.env'))) process.loadEnvFile(join(root,'.env'));
const {db,dataDir,catalogue,unpack,slugify}=await import('./store.js');
const business=JSON.parse(readFileSync(join(root,'business.json'),'utf8'));
const port=Number(process.env.PORT||3000);
const password=process.env.ADMIN_PASSWORD||'';
const production=process.env.NODE_ENV==='production';
const hash=s=>createHash('sha256').update(s).digest();
const equal=(a,b)=>timingSafeEqual(hash(a),hash(b));
const tokenOf=req=>(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('vera_session='))?.slice(13)||'';
const logged=req=>{const t=tokenOf(req);return !!t&&!!db.prepare('SELECT token FROM sessions WHERE token=? AND expires>?').get(hash(t).toString('hex'),Date.now());};
const types={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.ttf':'font/ttf'};
function send(res,status,body,type='text/html; charset=utf-8',headers={}) {res.writeHead(status,{'Content-Type':type,'X-Content-Type-Options':'nosniff',...headers});res.end(body);}
const json=(res,status,obj)=>send(res,status,JSON.stringify(obj),'application/json; charset=utf-8',{'Cache-Control':'no-store'});
function readBody(req,max=1024*1024) {
  return new Promise((resolve,reject)=>{let n=0;const parts=[];req.on('data',c=>{n+=c.length;if(n>max){reject(Object.assign(new Error('File or request is too large.'),{status:413}));return;}parts.push(c);});req.on('end',()=>resolve(Buffer.concat(parts)));req.on('error',reject);});
}
async function body(req) {try{return JSON.parse((await readBody(req)).toString());}catch(e){if(e.status)throw e;throw Object.assign(new Error('Invalid request.'),{status:400});}}
function fail(message,status=400){throw Object.assign(new Error(message),{status});}
function clean(v,max=500) {return typeof v==='string'?v.trim().slice(0,max):'';}
function imageUrl(v) {return typeof v==='string'&&/^\/(media|uploads)\/[a-zA-Z0-9_-]+\.(webp|jpg|jpeg|png)$/.test(v)?v:'';}
function uniqueSlug(table,name,id=0) {
  const base=slugify(name);let s=base,i=2;
  while(db.prepare(`SELECT id FROM ${table} WHERE slug=? AND id<>?`).get(s,id)) s=base+'-'+i++;
  return s;
}
function productValues(o,id=0) {
  const name=clean(o.name,120),code=clean(o.code,60);
  if(!name||!code) fail('Name and reference code are required.');
  if(db.prepare('SELECT id FROM products WHERE code=? AND id<>?').get(code,id)) fail('This reference code is already in use.');
  const cat=Number(o.category_id),col=Number(o.collection_id);
  if(!db.prepare('SELECT id FROM categories WHERE id=?').get(cat)||!db.prepare('SELECT id FROM collections WHERE id=?').get(col)) fail('Choose an existing category and collection.');
  const images=Array.isArray(o.images)?o.images.slice(0,12).map(i=>({url:imageUrl(i.url),alt:clean(i.alt,180)||name})).filter(i=>i.url):[];
  const colours=Array.isArray(o.colours)?[...new Set(o.colours.map(x=>clean(x,100)).filter(Boolean))].slice(0,20):[clean(o.colour,100)].filter(Boolean);
  const original_price=o.original_price==null||o.original_price===''?null:Number(o.original_price);
  const discount_percent=Number(o.discount_percent??28);
  if(original_price===null||!Number.isFinite(original_price)||original_price<0||original_price>999999999)fail('Enter a valid list price.');
  if(!Number.isInteger(discount_percent)||discount_percent<0||discount_percent>100)fail('Enter a discount between 0 and 100.');
  const details={description:clean(o.description,4000),fabric:clean(o.fabric,100),colour:colours[0]||'',colours,fit:clean(o.fit,300),care:clean(o.care,500),occasion:clean(o.occasion,100),availability:['Available','Limited','Unavailable'].includes(o.availability)?o.availability:'Available',sizes:Array.isArray(o.sizes)?[...new Set(o.sizes.map(x=>clean(x,20)).filter(Boolean))].slice(0,20):[],original_price,discount_percent,demo:!!o.demo,showcase:!!o.showcase,sizeGuide:clean(o.sizeGuide,2000),images};
  return {name,code,cat,col,details:JSON.stringify(details),published:o.published?1:0,featured:o.featured?1:0,is_new:o.is_new?1:0};
}
function saveProduct(o,id=0) {
  const v=productValues(o,id),now=new Date().toISOString();
  if(id) {
    if(!db.prepare('SELECT id FROM products WHERE id=?').get(id)) fail('Product not found.',404);
    db.prepare('UPDATE products SET name=?,code=?,category_id=?,collection_id=?,details=?,published=?,featured=?,is_new=?,updated=? WHERE id=?').run(v.name,v.code,v.cat,v.col,v.details,v.published,v.featured,v.is_new,now,id);
  } else {
    id=Number(db.prepare('INSERT INTO products (name,slug,code,category_id,collection_id,details,published,featured,is_new,created,updated) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(v.name,uniqueSlug('products',v.name),v.code,v.cat,v.col,v.details,v.published,v.featured,v.is_new,now,now).lastInsertRowid);
  }
  if(o.showcase) {
    for(const row of db.prepare('SELECT id,details FROM products WHERE id<>?').all(id)) {
      const details=JSON.parse(row.details);
      if(details.showcase){details.showcase=false;db.prepare('UPDATE products SET details=?,updated=? WHERE id=?').run(JSON.stringify(details),now,row.id);}
    }
  }
  return id;
}
function saveTax(table,o,id=0) {
  const name=clean(o.name,100);if(!name)fail('A name is required.');
  if(db.prepare(`SELECT id FROM ${table} WHERE name=? AND id<>?`).get(name,id))fail('This name is already in use.');
  const description=clean(o.description,2000),cover=imageUrl(o.cover);
  if(id){if(!db.prepare(`SELECT id FROM ${table} WHERE id=?`).get(id))fail('Record not found.',404);
    db.prepare(`UPDATE ${table} SET name=?,description=?,cover=? WHERE id=?`).run(name,description,cover,id);
  }else id=Number(db.prepare(`INSERT INTO ${table} (name,slug,description,cover) VALUES (?,?,?,?)`).run(name,uniqueSlug(table,name),description,cover).lastInsertRowid);
  return id;
}
function serveFile(res,path,cache=false) {
  if(!existsSync(path)||!statSync(path).isFile())return false;
  const type=types[extname(path).toLowerCase()];if(!type)return false;
  send(res,200,readFileSync(path),type,cache?{'Cache-Control':'public,max-age=86400'}:{});return true;
}
function originFor(req) {
  if(/^https?:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(process.env.SITE_URL||'')) return process.env.SITE_URL.replace(/\/$/,'');
  const protocol=(req.headers['x-forwarded-proto']||'http').split(',')[0].trim();
  return `${protocol==='https'?'https':'http'}://${req.headers.host||'localhost:'+port}`;
}
function discoveryScope(d,path) {
  if(['/shop','/search'].includes(path))return {};
  if(path==='/new-arrivals')return {title:'New Arrivals',description:'Fresh pieces from the showroom edit.',baseProducts:d.products.filter(p=>p.is_new)};
  const m=path.match(/^\/(categories|collections)\/([^/]+)$/);
  if(!m)return null;
  const t=d[m[1]].find(x=>x.slug===m[2]);
  if(!t)return null;
  return {title:t.name,description:t.description,cover:t.cover,baseProducts:d.products.filter(p=>p[m[1]==='categories'?'category_id':'collection_id']===t.id)};
}
const server=createServer(async(req,res)=>{
  try {
    const origin=originFor(req),url=new URL(req.url,origin),path=decodeURIComponent(url.pathname).replace(/\/$/,'')||'/';
    if(path.startsWith('/media/')||path.startsWith('/uploads/')) {
      const file=basename(path);
      if(!/^[a-zA-Z0-9_-]+\.(webp|jpg|jpeg|png)$/.test(file))return send(res,404,'Not found','text/plain');
      const dir=path.startsWith('/media/')?join(root,'public','media'):join(dataDir,'uploads');
      if(serveFile(res,join(dir,file),true))return;
      return send(res,404,'Image not found','text/plain');
    }
      if(['/site.css','/site.js','/admin.js','/manrope.ttf'].includes(path)&&serveFile(res,join(root,'public',path.slice(1))))return;
    if(path==='/robots.txt')return send(res,200,`User-agent: *\nDisallow: /admin\nDisallow: /api/admin\nSitemap: ${origin}/sitemap.xml\n`,'text/plain');
    if(path==='/sitemap.xml') {
      const d=catalogue(),paths=['/','/collections','/shop','/new-arrivals','/about','/visit',...d.categories.map(c=>'/categories/'+c.slug),...d.collections.map(c=>'/collections/'+c.slug),...d.products.filter(p=>!p.demo&&!p.code.startsWith('VS-DEMO-')).map(p=>'/products/'+p.slug)];
      return send(res,200,`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map(p=>`<url><loc>${V.esc(origin+p)}</loc></url>`).join('')}</urlset>`,'application/xml');
    }
    if(path.startsWith('/api/')) {
      if(req.method==='GET'&&path==='/api/catalogue')return json(res,200,catalogue());
      if(req.method==='GET'&&path==='/api/discover') {
        const d=catalogue(),scope=discoveryScope(d,url.searchParams.get('scope')||'/search');
        if(!scope)fail('Catalogue page not found.',404);
        const ps=V.filterProducts(d,url.searchParams,scope.baseProducts);
        return json(res,200,{count:ps.length,html:V.results(ps)});
      }
      if(req.method!=='GET') {
        const supplied=req.headers.origin;
        if(supplied&&supplied!==origin)fail('Request origin does not match.',403);
      }
      if(path==='/api/login'&&req.method==='POST') {
        if(!password)fail('Owner access is not configured. Run the setup command.',503);
        const o=await body(req);if(!equal(String(o.password||''),password))fail('Incorrect password.',401);
        const token=randomBytes(32).toString('hex');
        db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
        db.prepare('INSERT INTO sessions VALUES (?,?)').run(hash(token).toString('hex'),Date.now()+12*3600*1000);
        res.setHeader('Set-Cookie',`vera_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200${production?'; Secure':''}`);
        return json(res,200,{ok:true});
      }
      if(!logged(req))return json(res,401,{error:'Please sign in to manage the catalogue.'});
      if(path==='/api/logout'&&req.method==='POST') {
        db.prepare('DELETE FROM sessions WHERE token=?').run(hash(tokenOf(req)).toString('hex'));
        res.setHeader('Set-Cookie','vera_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');return json(res,200,{ok:true});
      }
      if(path==='/api/admin/catalogue'&&req.method==='GET')return json(res,200,catalogue(true));
      if(path==='/api/admin/upload'&&req.method==='POST') {
        const bytes=await readBody(req,8*1024*1024);
        const ext=bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff?'jpg':bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'png':bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'webp':'';
        if(!ext)fail('Upload a JPEG, PNG or WebP image.');
        const file=randomUUID()+'.'+ext;writeFileSync(join(dataDir,'uploads',file),bytes);
        return json(res,201,{url:'/uploads/'+file});
      }
      const m=path.match(/^\/api\/admin\/(products|categories|collections)(?:\/(\d+))?$/);
      if(m) {
        const [,table,raw]=m,id=Number(raw||0);
        if(req.method==='POST'&&!id||req.method==='PUT'&&id) {
          const o=await body(req);const saved=table==='products'?saveProduct(o,id):saveTax(table,o,id);
          return json(res,200,{id:saved});
        }
        if(req.method==='DELETE'&&id) {
          try {const result=db.prepare(`DELETE FROM ${table} WHERE id=?`).run(id);if(!result.changes)fail('Record not found.',404);}
          catch(e){if(String(e.message).includes('FOREIGN KEY'))fail('Move assigned products before removing this record.');throw e;}
          return json(res,200,{ok:true});
        }
      }
      return json(res,404,{error:'Action not found.'});
    }
    const admin=path==='/admin'||path.startsWith('/admin/'),d=catalogue();
    const render=(title,body,description='',status=200,isAdmin=false,product=null)=>send(res,status,V.layout({b:business,data:d,path,title,description,body,origin,admin:isAdmin,product}),'text/html; charset=utf-8',isAdmin?{'Cache-Control':'no-store'}:{});
    if(admin) {
      const preview=path.match(/^\/admin\/preview\/(\d+)$/);
      if(preview&&logged(req)) {
        const all=catalogue(true),p=all.products.find(x=>x.id===Number(preview[1]));
        if(!p)return render('Not found',V.empty('Product not found','This product is unavailable.','/admin','Dashboard'),' ',404,true);
        return render('Product preview',`<div class="preview-bar"><a href="/admin">← Owner dashboard</a> · Preview</div>`+V.detail(p,all,business,origin),'',200,true);
      }
      if(path!=='/admin')return render('Not found',V.empty('Page not found','This page is unavailable.'),'',404,true);
      return render('Owner dashboard',`<div id="admin-app" data-brand="${V.esc(business.name)}" data-auth="${logged(req)?'yes':'no'}"><p class="admin-loading">Loading owner dashboard…</p></div>`,'Catalogue management',200,true);
    }
    if(path==='/')return render('The Modern Edit',V.home(business,d));
    if(path==='/collections')return render('Collections',V.collectionsPage(d));
    if(path==='/about'||path==='/visit')return render(path==='/about'?'Our Fashion Story':'Contact Us',V.story(business,path==='/visit'));
    if(path==='/wishlist')return render('Wishlist',`<section class="wrap page-section"><div class="eyebrow"><span></span>YOUR SAVED PIECES</div><h1>Wishlist</h1><div id="wishlist-content"></div></section>`);
    const pMatch=path.match(/^\/products\/([^/]+)$/);
    if(pMatch) {
      const p=d.products.find(x=>x.slug===pMatch[1]);
      return p?render(p.name,V.detail(p,d,business,origin),p.description,200,false,p):render('Product unavailable',V.empty('Product unavailable','This piece may have been removed or hidden.','/shop','Browse catalogue'),'',404);
    }
    let opts=discoveryScope(d,path);
    if(!opts)return render('Page not found',V.empty('Page not found','The page you requested is unavailable.'),'',404);
    if(path==='/search')opts={title:'Search the Catalogue',description:'Find a piece by name, reference, fabric or colour.',search:true};
    url.searchParams.set('_path',path);
    return render(opts.title||'All Pieces',V.listing(d,url.searchParams,opts),opts.description);
  }catch(e) {
    if(!e.status)console.error(e);
    if(!res.headersSent) {
      if(req.url.startsWith('/api/'))return json(res,e.status||500,{error:e.status?e.message:'The update could not be completed.'});
      send(res,e.status||500,'The page could not be loaded. Please try again.','text/plain; charset=utf-8');
    }
  }
});
export const handler=(req,res)=>server.emit('request',req,res);
export default handler;
if(!process.env.VERCEL)server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log(`VÉRA STUDIO listening on http://localhost:${port}`));
