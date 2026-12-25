const app=document.querySelector('#admin-app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const titles={products:'Products',categories:'Categories',collections:'Collections'};
let data={products:[],categories:[],collections:[]},tab='products',query='',status='all',images=[],cover='',editing=null;
async function api(path,method='GET',payload){
  const opts={method,headers:{}};
  if(payload instanceof File){opts.body=payload;opts.headers['Content-Type']=payload.type||'application/octet-stream';}
  else if(payload!==undefined){opts.body=JSON.stringify(payload);opts.headers['Content-Type']='application/json';}
  const r=await fetch('/api/'+path,opts);const result=await r.json();
  if(!r.ok)throw Error(result.error||'The change could not be saved.');return result;
}
function notice(msg,bad=false){const t=document.querySelector('#toast');t.textContent=msg;t.classList.toggle('error',bad);t.classList.add('visible');clearTimeout(notice.timer);notice.timer=setTimeout(()=>t.classList.remove('visible'),3200);}
function login(){
  app.innerHTML=`<div class="login-box"><a href="/" class="admin-brand">${esc(app.dataset.brand)}</a><h1>Owner sign in</h1><p>Access your catalogue workspace.</p>
  <form id="login-form" class="stack"><label>Owner password<input type="password" name="password" required autocomplete="current-password"></label><p class="form-error" role="alert"></p><button class="button primary">Sign in</button></form><a href="/" class="text-link">Back to showroom</a></div>`;
  app.querySelector('form').onsubmit=async e=>{e.preventDefault();try{await api('login','POST',{password:new FormData(e.target).get('password')});await load();}catch(err){e.target.querySelector('.form-error').textContent=err.message;}};
}
async function load(){data=await api('admin/catalogue');dashboard();}
function dashboard(){
  const ps=data.products;
  app.innerHTML=`<div class="admin-shell"><header class="admin-header"><a href="/admin" class="admin-brand">${esc(app.dataset.brand)} <small>OWNER WORKSPACE</small></a><div><a class="button outline" href="/">View showroom</a><button class="button outline" id="logout">Sign out</button></div></header>
  <div class="admin-content"><div class="admin-title"><div class="eyebrow"><span></span>CATALOGUE MANAGEMENT</div><h1>Owner dashboard</h1></div>
  <div class="stats">${[['Total products',ps.length],['Published',ps.filter(p=>p.published).length],['Hidden',ps.filter(p=>!p.published).length],['Categories',data.categories.length],['New arrivals',ps.filter(p=>p.is_new).length],['Featured',ps.filter(p=>p.featured).length]].map(([n,v])=>`<div><span>${n}</span><strong>${v}</strong></div>`).join('')}</div>
  <nav class="admin-tabs" aria-label="Catalogue management">${Object.entries(titles).map(([k,v])=>`<button data-tab="${k}" class="${tab===k?'current':''}">${v}</button>`).join('')}</nav>
  <div class="admin-list-head"><h2>${titles[tab]}</h2><button class="button primary" id="add">Add ${tab==='categories'?'category':tab==='collections'?'collection':'product'}</button></div>
  <div class="admin-filters"><input id="admin-search" aria-label="Search records" placeholder="Search records…" value="${esc(query)}">
  ${tab==='products'?`<select id="admin-status" aria-label="Publication status">${['all','published','hidden'].map(s=>`<option ${s===status?'selected':''} value="${s}">${s[0].toUpperCase()+s.slice(1)}</option>`).join('')}</select>`:''}</div>
  <div id="admin-list"></div></div></div>`;
  app.querySelector('#logout').onclick=async()=>{try{await api('logout','POST',{});login();}catch(e){notice(e.message,true);}};
  app.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;query='';status='all';dashboard();});
  app.querySelector('#add').onclick=()=>editor();
  app.querySelector('#admin-search').oninput=e=>{query=e.target.value;list();};
  const st=app.querySelector('#admin-status');if(st)st.onchange=e=>{status=e.target.value;list();};
  list();
}
function list(){
  const rows=data[tab].filter(p=>[p.name,p.code,p.category,p.collection].join(' ').toLowerCase().includes(query.toLowerCase())&&(tab!=='products'||status==='all'||(status==='published')===p.published));
  const list=document.querySelector('#admin-list');
  list.innerHTML=rows.length?`<div class="record-list">${rows.map(p=>`<article class="record">
    ${(p.images?.[0]?.url||p.cover)?`<img src="${esc(p.images?.[0]?.url||p.cover)}" alt="">`:'<div class="record-placeholder"></div>'}
    <div class="record-info"><h3>${esc(p.name)}</h3><p>${tab==='products'?`${esc(p.code)} · ${esc(p.category)} · ${esc(p.availability)}`:esc(p.description)}</p>
    ${tab==='products'?`<span class="status ${p.published?'published':''}">${p.published?'Published':'Hidden'}</span>`:''}</div>
    <div class="record-actions"><button data-edit="${p.id}">Edit</button>${tab==='products'?`<button data-duplicate="${p.id}">Duplicate</button><a href="/admin/preview/${p.id}">Preview</a><button data-toggle="${p.id}">${p.published?'Hide':'Publish'}</button>`:''}<button data-delete="${p.id}">Remove</button></div>
  </article>`).join('')}</div>`:'<div class="empty"><p>No matching records.</p></div>';
  list.querySelectorAll('button').forEach(b=>b.onclick=async()=>{
    const [action,id]=Object.entries(b.dataset)[0],p=data[tab].find(x=>x.id===Number(id));
    if(action==='edit')return editor(p);
    if(action==='duplicate')return editor({...p,id:0,name:p.name+' Copy',code:p.code+'-COPY',published:false,featured:false,showcase:false});
    try{
      if(action==='delete'){if(!confirm('Remove '+p.name+'? This cannot be undone.'))return;await api('admin/'+tab+'/'+id,'DELETE');}
      if(action==='toggle')await api('admin/products/'+id,'PUT',{...p,published:!p.published});
      await load();notice(action==='delete'?'Record removed':'Publication updated');
    }catch(e){notice(e.message,true);}
  });
}
const field=(name,label,value='',type='text',required=false)=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${required?'required':''}></label>`;
const area=(name,label,value='')=>`<label>${label}<textarea name="${name}">${esc(value)}</textarea></label>`;
const select=(name,label,options,value)=>`<label>${label}<select name="${name}" required>${options.map(([v,n])=>`<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`;
function editor(p={}){
  editing=p;images=(p.images||[]).map(i=>({...i}));cover=p.cover||'';
  const product=tab==='products',dialog=document.createElement('dialog');dialog.className='editor-dialog';
  dialog.innerHTML=`<div class="editor-head"><h2>${p.id?'Edit':'Add'} ${product?'product':tab==='categories'?'category':'collection'}</h2><button type="button" class="button outline" data-cancel>Close</button></div>
  <form id="editor-form" class="stack"><div class="form-grid">
  ${field('name','Name',p.name,'text',true)}
  ${product?field('code','Reference code',p.code,'text',true):''}
  ${product?select('category_id','Category',data.categories.map(c=>[c.id,c.name]),p.category_id):''}
  ${product?select('collection_id','Collection',data.collections.map(c=>[c.id,c.name]),p.collection_id):''}
  ${product?field('fabric','Fabric',p.fabric):''}${product?field('colours','Colours, separated by commas',(p.colours||[p.colour||'']).join(', ')):''}
  ${product?field('sizes','Sizes, separated by commas',(p.sizes||[]).join(', ')):''}
  ${product?field('occasion','Occasion',p.occasion):''}
  ${product?select('availability','Availability',['Available','Limited','Unavailable'].map(x=>[x,x]),p.availability||'Available'):''}
  ${product?`<label>Original price (INR)<input name="original_price" type="number" min="0" max="999999999" step="0.01" required value="${esc(p.original_price??'')}"></label>
  <label>Discount (%)<input name="discount_percent" type="number" min="0" max="100" step="1" required value="${esc(p.discount_percent??28)}"></label>`:''}
  </div>${area('description','Description',p.description)}
  ${product?`${field('fit','Fit (optional)',p.fit)}${area('care','Care instructions (optional)',p.care)}${area('sizeGuide','Size guide supplied by owner (optional)',p.sizeGuide)}
  <div class="checks">${[['published','Published'],['is_new','New arrival'],['featured','Featured'],['showcase','Homepage couture spotlight'],['demo','Fictional demo piece']].map(([k,n])=>`<label><input type="checkbox" name="${k}" ${p[k]?'checked':''}> ${n}</label>`).join('')}</div>`:''}
  <div><h3>${product?'Product photographs':'Cover photograph'}</h3><p class="muted">JPEG, PNG or WebP, up to 8 MB each.</p>
  <label class="upload-label">Upload ${product?'images':'cover'}<input id="image-upload" type="file" accept="image/jpeg,image/png,image/webp" ${product?'multiple':''}></label><div id="image-list"></div></div>
  <p class="form-error" role="alert"></p><div class="editor-actions"><button class="button primary" type="submit">Save changes</button>
  ${product?`<button type="button" class="button outline" id="live-preview">Preview</button>${p.id?`<a class="button outline" href="/admin/preview/${p.id}" target="_blank">Saved preview</a>`:''}`:''}
  <button type="button" class="button outline" data-cancel>Cancel</button></div></form>`;
  document.body.append(dialog);dialog.showModal();
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelectorAll('[data-cancel]').forEach(b=>b.onclick=()=>dialog.close());
  const form=dialog.querySelector('form'),err=form.querySelector('.form-error');
  function imageList(){
    const el=dialog.querySelector('#image-list');
    const items=product?images:(cover?[{url:cover}]:[]);
    el.innerHTML=items.map((im,i)=>`<div class="image-edit"><img src="${esc(im.url)}" alt=""><div>
    ${product?`<p>${i===0?'Primary image':'Image '+(i+1)}</p><label>Image description<input data-alt="${i}" value="${esc(im.alt)}"></label>`:''}
    ${product&&i>0?`<button type="button" data-first="${i}">Make primary</button><button type="button" data-up="${i}">Move up</button>`:''}
    <button type="button" data-remove="${i}">Remove</button></div></div>`).join('');
    el.querySelectorAll('[data-alt]').forEach(x=>x.oninput=()=>images[Number(x.dataset.alt)].alt=x.value);
    el.querySelectorAll('button').forEach(b=>b.onclick=()=>{const [a,raw]=Object.entries(b.dataset)[0],i=Number(raw);
      if(a==='remove'){if(product)images.splice(i,1);else cover='';}
      if(a==='first')images.unshift(...images.splice(i,1));
      if(a==='up')[images[i-1],images[i]]=[images[i],images[i-1]];
      imageList();});
  }
  imageList();
  dialog.querySelector('#image-upload').onchange=async e=>{
    const files=[...e.target.files];err.textContent='';form.querySelector('[type=submit]').disabled=true;
    try{for(const file of files){if(file.size>8*1024*1024)throw Error('Image exceeds 8 MB.');if(product&&images.length>=12)throw Error('Maximum 12 product images.');
      const result=await api('admin/upload','POST',file);if(product)images.push({url:result.url,alt:''});else cover=result.url;}
      imageList();
    }catch(e){err.textContent=e.message;imageList();}finally{form.querySelector('[type=submit]').disabled=false;e.target.value='';}
  };
  function values(){const f=new FormData(form),o=Object.fromEntries(f.entries());delete o[''];delete o['image-upload'];
    if(product){o.sizes=String(o.sizes||'').split(',').map(s=>s.trim()).filter(Boolean);o.colours=String(o.colours||'').split(',').map(s=>s.trim()).filter(Boolean);o.colour=o.colours[0]||'';o.images=images;
      for(const k of ['published','is_new','featured','showcase','demo'])o[k]=f.has(k);}
    else o.cover=cover;return o;}
  const preview=dialog.querySelector('#live-preview');if(preview)preview.onclick=()=>{
    const o=values(),pop=document.createElement('dialog');pop.className='preview-dialog';
    pop.innerHTML=`<button class="button outline" data-x>Close preview</button><h2>${esc(o.name||'Untitled product')}</h2>
    ${images[0]?`<img src="${esc(images[0].url)}" alt="">`:''}<p>${esc(o.description)}</p><p>${esc(o.fabric)} · ${esc(o.colour)}</p><p>${esc(o.sizes.join(', '))}</p>
    ${o.original_price!==''?`<p>${esc(new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(Number(o.original_price)*(100-Number(o.discount_percent))/100))} · ${esc(o.discount_percent)}% off</p>`:''}`;
    document.body.append(pop);pop.showModal();pop.querySelector('[data-x]').onclick=()=>pop.close();pop.onclose=()=>pop.remove();
  };
  form.onsubmit=async e=>{e.preventDefault();err.textContent='';const button=form.querySelector('[type=submit]');button.disabled=true;
    try{await api('admin/'+tab+(p.id?'/'+p.id:''),p.id?'PUT':'POST',values());dialog.close();await load();notice('Changes saved');}
    catch(e){err.textContent=e.message;}finally{button.disabled=false;}
  };
}
if(app?.dataset.auth==='yes')load().catch(e=>{notice(e.message,true);login();});else if(app)login();
