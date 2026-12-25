import { priceInfo, inr } from './pricing.js';
export const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths = {
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  heart:'<path d="M20.8 8.5c0 4.4-8.8 10-8.8 10s-8.8-5.6-8.8-10a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z"/>',
  menu:'<path d="M3 7h18M3 12h18M3 17h18"/>', close:'<path d="m5 5 14 14M19 5 5 19"/>',
  arrow:'<path d="M3 12h17m-6-6 6 6-6 6"/>', diagonal:'<path d="M5 19 19 5M8 5h11v11"/>',
  filter:'<path d="M3 6h18M6 12h12M9 18h6"/>', phone:'<path d="M6 3h4l2 5-3 2a14 14 0 0 0 5 5l2-3 5 2v4c0 2-2 3-4 2C9 18 5 14 3 7 2 5 4 3 6 3Z"/>',
  pin:'<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  chat:'<path d="M20 11a8 8 0 0 1-12 7l-5 2 2-5a8 8 0 1 1 15-4Z"/>'
};
export const icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[n]||''}</svg>`;
export const img = (url,alt,cls='',eager=false) => {
  if (!url) return `<div class="image-placeholder ${cls}">Image unavailable</div>`;
  const small = /^\/media\/\d+\.webp$/.test(url) ? url.replace('.webp','-small.webp') : '';
  return `<img class="${cls}" src="${esc(url)}" ${small?`srcset="${esc(small)} 480w, ${esc(url)} 1000w" sizes="(max-width: 600px) 50vw, 33vw"`:''} alt="${esc(alt)}" ${eager?'fetchpriority="high"':'loading="lazy"'} decoding="async">`;
};
export function contact(b,p=null,size='') {
  const phone = String(b.phone||'').replace(/[^+\d]/g,'');
  const wa = String(b.whatsapp||'').replace(/\D/g,'');
  const message = p ? `Hello, I’m interested in ${p.name} (${p.code}).${size?' Size: '+size+'.':''} Colour: ${p.colour||'Please advise'}. Please share availability and details. ${p.url||''}` : 'Hello, I would like to enquire about the showroom collection.';
  return { call:phone?`tel:${phone}`:'', whatsapp:wa?`https://wa.me/${wa}?text=${encodeURIComponent(message)}`:'', maps:/^https:\/\//.test(b.maps||'')?b.maps:'', instagram:/^https:\/\//.test(b.instagram||'')?b.instagram:'' };
}
function wordmark(b) {
  return b.logo ? `<img class="brand-logo" src="${esc(b.logo)}" alt="${esc(b.name)}">` : `<span class="brand-name">${esc(b.name)}</span><span class="brand-line">${esc(b.brandLine)}</span>`;
}
function header(b,path,data) {
  const col=s=>data.collections.some(c=>c.slug===s)?'/collections/'+s:'/collections';
  const nav = [['Home','/'],['Collections','/collections'],['New Arrivals','/new-arrivals'],['Our Story','/about'],['Contact Us','/visit']];
  const links=nav.map(([n,u])=>`<a class="${path===u||(u==='/collections'&&path.startsWith('/collections/'))?'active':''}" href="${u}">${n}</a>`).join('');
  const wa=contact(b).whatsapp;
  return `<header class="site-header"><div class="header-inner"><a href="/" class="brand" aria-label="${esc(b.name)} home">${wordmark(b)}</a>
    <nav class="desktop-nav" aria-label="Main navigation">${links}</nav>
    <div class="header-actions"><a class="icon-button" href="/search" aria-label="Search">${icon('search')}</a><a class="icon-button" href="/wishlist" aria-label="Wishlist">${icon('heart')}<span id="wish-count" class="wish-count" hidden></span></a>
    ${wa?`<a class="icon-button desktop-contact" href="${esc(wa)}" aria-label="WhatsApp enquiry">${icon('chat')}</a>`:''}
    <button class="icon-button menu-toggle" data-open="mobile-menu" aria-label="Open menu">${icon('menu')}</button></div></div></header>
    <dialog id="mobile-menu" class="drawer"><div class="drawer-head"><span class="brand-name">Menu</span><button class="icon-button" data-close aria-label="Close menu">${icon('close')}</button></div><nav aria-label="Mobile navigation">${links}</nav></dialog>`;
}
function footer(b,data) {
  const c=contact(b);
  return `<footer class="footer"><div class="footer-grid"><div><a class="brand footer-brand" href="/">${wordmark(b)}</a><p>${esc(b.tagline)}</p></div>
  <div><h3>Explore</h3><a href="/new-arrivals">New Arrivals</a><a href="/collections">All Collections</a><a href="/about">Our Story</a><a href="/visit">Visit Store</a></div>
  <div><h3>Collections</h3>${data.collections.slice(0,5).map(x=>`<a href="/collections/${esc(x.slug)}">${esc(x.name)}</a>`).join('')}</div>
  <div><h3>Get in touch</h3>${c.call?`<a href="${esc(c.call)}">Call showroom</a>`:''}${c.whatsapp?`<a href="${esc(c.whatsapp)}">WhatsApp</a>`:''}${c.instagram?`<a href="${esc(c.instagram)}">Instagram</a>`:''}<a href="/visit">Showroom information</a></div></div>
  <div class="footer-bottom"><span>© ${new Date().getFullYear()} ${esc(b.name)}</span>${b.demo?'<span>Demonstration catalogue</span>':''}<a href="/admin">Owner dashboard</a></div></footer>`;
}
export function layout({b,data,path,title,description,body,origin,admin=false,product=null}) {
  const url=origin+path;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} | ${esc(b.name)}</title><meta name="description" content="${esc(description||b.tagline)}">
  <meta property="og:title" content="${esc(title)} | ${esc(b.name)}"><meta property="og:description" content="${esc(description||b.tagline)}"><meta property="og:url" content="${esc(url)}"><meta property="og:type" content="${product?'product':'website'}">
  <meta name="twitter:card" content="summary_large_image">
  ${admin?'<meta name="robots" content="noindex,nofollow">':`${process.env.INDEX_SITE==='true'&&!b.demo&&!product?.demo&&!product?.code?.startsWith('VS-DEMO-')&&!['/search','/wishlist'].includes(path)?'':'<meta name="robots" content="noindex,follow">'}<link rel="canonical" href="${esc(url)}"><meta property="og:image" content="${esc(origin+ (product?.images?.[0]?.url || '/media/modern-edit.webp'))}">`}
  ${product&&!b.demo&&!product.demo&&!product.code.startsWith('VS-DEMO-')?`<script type="application/ld+json">${JSON.stringify({ '@context':'https://schema.org','@type':'Product',name:product.name,description:product.description,sku:product.code,url,image:product.images?.[0]?origin+product.images[0].url:undefined,...(priceInfo(product)?{offers:{'@type':'Offer',price:priceInfo(product).sale,priceCurrency:'INR',availability:'https://schema.org/'+(product.availability==='Available'?'InStock':product.availability==='Limited'?'LimitedAvailability':'OutOfStock')}}:{}) }).replace(/</g,'\\u003c')}</script>`:''}
  <link rel="stylesheet" href="/site.css"><script type="module" src="/site.js"></script>${admin?'<script type="module" src="/admin.js"></script>':''}</head>
  <body class="${admin?'admin-body':''}"><a class="skip" href="#main">Skip to content</a>${admin?'':header(b,path,data)}<main id="main">${body}</main>${admin?'':footer(b,data)}
  <div id="toast" role="status" aria-live="polite"></div></body></html>`;
}
export function priceMarkup(p) {
  const price=priceInfo(p);
  if(!price)return '';
  return `<div class="piece-price"><strong>${esc(inr(price.sale))}</strong>${price.discount?`<del>${esc(inr(price.original))}</del><span class="discount-badge">${price.discount}% off</span>`:''}</div>`;
}
export function card(p) {
  return `<article class="product-card"><div class="product-image"><a href="/products/${esc(p.slug)}" aria-label="View ${esc(p.name)}">${img(p.images?.[0]?.url,p.images?.[0]?.alt||p.name)}${p.images?.[1]?`<img class="hover-image" src="${esc(p.images[1].url)}" alt="" loading="lazy">`:''}</a>
  ${p.is_new?'<span class="new-tag">NEW</span>':''}<button class="save icon-button" data-save="${p.id}" aria-label="Save ${esc(p.name)} to wishlist">${icon('heart')}</button></div>
  <div class="product-meta"><span>${esc(p.category)}</span><span>${esc(p.colour)}</span></div><h3><a href="/products/${esc(p.slug)}">${esc(p.name)}</a></h3>
  ${p.demo||p.code.startsWith('VS-DEMO-')?'<p class="demo-note">Fictional demo piece</p>':''}
  ${priceMarkup(p)}</article>`;
}
const grid = ps => `<div class="product-grid">${ps.map(card).join('')}</div>`;
const label = t => `<div class="eyebrow"><span></span>${esc(t)}</div>`;
const action = (text,url,cls='text-link') => `<a class="${cls}" href="${esc(url)}">${esc(text)} ${icon('arrow')}</a>`;
function tile(name,url,photo,cls='') {
  return `<a class="editorial-tile ${cls}" href="${esc(url)}"><div class="tile-image">${img(photo,name+' fashion editorial')}</div><div class="tile-caption"><h3>${esc(name)}</h3>${icon('diagonal')}</div></a>`;
}
export function home(b,d) {
  const col = s=>d.collections.find(x=>x.slug===s);
  const cat = s=>d.categories.find(x=>x.slug===s);
  const featured=d.products.find(p=>p.featured);
  const showcase=d.products.find(p=>p.showcase);
  const tiles = [
    [col('ethnic-wear'),'Ethnic Wear','/collections/ethnic-wear','tile-tall'],
    [cat('suit-sets'),'Suit Sets','/categories/suit-sets',''],
    [cat('sarees'),'Sarees','/categories/sarees',''],
    [col('contemporary-edit'),'Contemporary Edit','/collections/contemporary-edit','tile-wide']
  ].filter(([x])=>x).map(([x,n,u,c])=>tile(x.name,u,x.cover,c)).join('');
  const collectionUrl=s=>col(s)?'/collections/'+s:'/collections';
  const categoryUrl=s=>cat(s)?'/categories/'+s:'/shop';
  const occasions=[['Everyday',28213774],['Festive',35399683],['Wedding Guest',8881954],['Workwear',22064212],['Celebrations',16803130]].filter(([n])=>d.products.some(p=>p.occasion===n));
  return `<section class="hero"><picture><source media="(max-width: 600px)" srcset="/media/20690511.webp"><img src="/media/modern-edit.webp" alt="Fashion editorial of a woman in an embroidered suit against a peach architectural backdrop" fetchpriority="high"></picture>
    <div class="hero-copy">${label('THE NEW COLLECTION')}<h1>The Modern<br> Edit</h1><p>Contemporary silhouettes.<br> Timeless Indian style.</p>
    <div class="hero-actions">${action('Explore Collection','/collections','button primary')}${action('View New Arrivals','/new-arrivals')}</div></div>
    <div class="hero-credit">${b.demo?'DEMO EDITORIAL':'CAMPAIGN EDITORIAL'} <span> / </span> CAMPAIGN 01</div></section>
  ${showcase?`<section class="couture-spotlight wrap" aria-labelledby="couture-title"><a class="couture-image" href="/products/${esc(showcase.slug)}">${img(showcase.images?.[0]?.url,showcase.name)}</a><div>${label(showcase.demo?'COUTURE SPOTLIGHT · DEMO':'COUTURE SPOTLIGHT')}<h2 id="couture-title">${esc(showcase.name)}</h2><p>${esc(showcase.description)}</p>${priceMarkup(showcase)}${action('View Details','/products/'+showcase.slug,'button primary')}</div></section>`:''}
  <section class="section wrap"><div class="section-heading"><div>${label('CURATED FOR YOU')}<h2>Explore the Collections</h2></div>${action('All collections','/collections')}</div>
    <div class="editorial-grid">${tiles}</div></section>
  <section class="section arrivals wrap"><div class="section-heading"><div>${label('FRESH IN STORE')}<h2>New Arrivals</h2></div>${action('View all','/new-arrivals')}</div>
    ${grid(d.products.filter(p=>p.is_new).slice(0,4))}</section>
  <section class="campaign"><div class="campaign-photo">${img('/media/35399683.webp','Colourful floral saree in a studio setting')}</div><div class="campaign-copy">${label('THE FESTIVE COLLECTION')}<h2>A Celebration<br> of Colour</h2><p>Festive silhouettes for unforgettable occasions.</p>${action('Explore Festive Wear',collectionUrl('festive-collection'),'button light')}</div></section>
  <section class="section wrap"><div class="section-heading"><div>${label('INDIAN SILHOUETTES')}<h2>The Ethnic Collection</h2><p>Indian silhouettes, reimagined for today.</p></div>${action('Explore Ethnic Wear',collectionUrl('ethnic-wear'))}</div>
    <div class="ethnic-grid">${[20788490,20382095,35212993].map((n,i)=>['kurtis','suit-sets','sarees'][i]).filter(s=>cat(s)).map(s=>tile(cat(s).name,categoryUrl(s),cat(s).cover)).join('')}</div></section>
  <section class="section occasion-section"><div class="wrap"><div class="section-heading"><div>${label('BY OCCASION')}<h2>Dress for the Moment</h2></div></div>
    <div class="occasion-grid">${occasions.map(([n,id])=>tile(n,`/shop?occasion=${encodeURIComponent(n)}`,`/media/${id}.webp`)).join('')}</div></div></section>
  ${featured?`<section class="section wrap"><div class="section-heading"><div>${label("EDITOR’S SELECTION")}<h2>The Featured Look</h2></div></div><div class="featured">
    <a href="/products/${esc(featured.slug)}">${img(featured.images?.[0]?.url,featured.name)}</a><div>${label(featured.category)}<h3>${esc(featured.name)}</h3><p>${esc(featured.description)}</p><p>Fabric · ${esc(featured.fabric||'Not specified')}</p><p>Colour · ${esc(featured.colour||'Not specified')}</p>${priceMarkup(featured)}${action('View Details',`/products/${featured.slug}`,'button primary')}</div></div></section>`:''}`;
}
export function collectionsPage(d) {
  return `<section class="wrap page-section">${label('CURATED FOR YOU')}<h1>Collections</h1><p class="intro">Explore the showroom’s editorial edits.</p><div class="collection-grid">${d.collections.map(c=>tile(c.name,`/collections/${c.slug}`,c.cover)).join('')}</div></section>`;
}
const option = (value,selected) => `<option value="${esc(value)}" ${value===selected?'selected':''}>${esc(value)}</option>`;
export function filterProducts(d,params,baseProducts=d.products) {
  let ps=baseProducts.slice();
  const words=(params.get('q')||'').toLowerCase().trim().split(/\s+/).filter(Boolean);
  if(words.length) ps=ps.filter(p=>{const text=[p.name,p.code,p.category,p.collection,p.fabric,p.occasion,p.availability,...(p.colours||[p.colour]),...(p.sizes||[])].join(' ').toLowerCase();return words.every(w=>text.includes(w));});
  for(const [key,fn] of Object.entries({category:p=>p.category,collection:p=>p.collection,size:p=>p.sizes||[],colour:p=>p.colours||[p.colour],fabric:p=>p.fabric,occasion:p=>p.occasion,availability:p=>p.availability})) {
    const v=params.get(key); if(v) ps=ps.filter(p=>Array.isArray(fn(p))?fn(p).includes(v):fn(p)===v);
  }
  const sort=params.get('sort')||'Featured';
  ps.sort(sort==='Name A–Z'?(a,b)=>a.name.localeCompare(b.name):sort==='New Arrivals'?(a,b)=>Number(b.is_new)-Number(a.is_new)||b.id-a.id:(a,b)=>Number(b.featured)-Number(a.featured)||a.id-b.id);
  return ps;
}
export function results(ps) {
  return `<p class="result-count">${ps.length} ${ps.length===1?'piece':'pieces'}</p>${ps.length?grid(ps):'<div class="empty"><h2>No matching pieces</h2><p>Try another search or reset your filters.</p></div>'}`;
}
export function listing(d,params,{title='All Pieces',description='Explore the demonstration catalogue.',cover='',baseProducts=d.products,search=false}={}) {
  const ps=filterProducts(d,params,baseProducts),q=params.get('q')||'';
  const sort=params.get('sort')||'Featured';
  const unique=k=>[...new Set(d.products.flatMap(p=>p[k]||[]))].filter(Boolean).sort();
  const fields={category:d.categories.map(c=>c.name),collection:d.collections.map(c=>c.name),size:unique('sizes'),colour:unique('colours'),fabric:unique('fabric'),occasion:unique('occasion'),availability:unique('availability')};
  const filters=Object.entries(fields).map(([k,vals])=>`<label>${k[0].toUpperCase()+k.slice(1)}<select name="${k}"><option value="">All</option>${vals.map(v=>option(v,params.get(k))).join('')}</select></label>`).join('');
  return `<section class="wrap page-section"><div class="listing-header ${cover?'with-cover':''}"><div>${label(search?'CATALOGUE SEARCH':'THE SHOWROOM EDIT')}<h1>${esc(title)}</h1><p class="intro">${esc(description)}</p></div>${cover?img(cover,title+' collection editorial'):''}</div>
  <form class="filter-form" method="get" data-live-catalogue><div class="search-row"><label class="search-field">${icon('search')}<input name="q" value="${esc(q)}" placeholder="Search pieces, reference, fabric…" aria-label="Search catalogue"></label><button class="button primary" type="submit">Search</button></div>
  <details class="filter-panel" ${Object.keys(fields).some(k=>params.get(k))?'open':''}><summary>${icon('filter')} Filters</summary><div class="filter-fields">${filters}</div></details>
  <div class="filter-actions"><label>Sort by <select name="sort">${['Featured','New Arrivals','Name A–Z'].map(v=>option(v,sort)).join('')}</select></label><button class="button primary" type="submit">Apply</button><a href="${search?'/search':esc(params.get('_path')||'')}">Reset</a></div></form>
  ${search?`<div class="suggestions"><span>Suggested categories</span>${d.categories.map(c=>`<a href="/categories/${esc(c.slug)}">${esc(c.name)}</a>`).join('')}</div>`:''}
  <div id="catalogue-results" aria-live="polite">${results(ps)}</div></section>`;
}
export function detail(p,d,b,origin) {
  const c=contact(b,{...p,url:origin+'/products/'+p.slug});
  const related=d.products.filter(x=>x.id!==p.id&&x.collection_id===p.collection_id).slice(0,4);
  return `<section class="wrap page-section"><div class="breadcrumbs"><a href="/">Home</a> / <a href="/categories/${esc(d.categories.find(x=>x.id===p.category_id)?.slug)}">${esc(p.category)}</a> / ${esc(p.name)}</div>
  <div class="detail-layout"><div class="gallery">${p.images?.[0]?`<button class="gallery-main" data-open="zoom" aria-label="Enlarge product image">${img(p.images[0].url,p.images[0].alt||p.name,'',true)}</button>`:'<div class="gallery-main image-placeholder">Image unavailable</div>'}
  <div class="thumbs">${(p.images||[]).map((im,i)=>`<button data-image="${esc(im.url)}" data-alt="${esc(im.alt)}" class="${i===0?'selected':''}" aria-label="View image ${i+1}">${img(im.url,im.alt)}</button>`).join('')}</div>
  <dialog id="zoom" class="zoom-dialog"><button data-close class="icon-button" aria-label="Close enlarged image">${icon('close')}</button><img src="${esc(p.images?.[0]?.url||'')}" alt="${esc(p.name)}"></dialog></div>
  <div class="detail-info">${label(p.category)}<h1>${esc(p.name)}</h1><p class="reference">${esc(p.code)}${p.demo||p.code.startsWith('VS-DEMO-')?' · Fictional demo piece':''}</p>${priceMarkup(p)}<p>${esc(p.description)}</p>
  <dl>${[['Fabric',p.fabric],['Colour',p.colour],['Fit',p.fit],['Care',p.care],['Availability',p.availability]].filter(([,v])=>v).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
  ${p.sizes?.length?`<fieldset class="sizes"><legend>Available sizes</legend>${p.sizes.map(s=>`<label><input type="radio" name="size" value="${esc(s)}"><span>${esc(s)}</span></label>`).join('')}</fieldset>`:''}
  ${p.sizeGuide?`<details><summary>Size guide</summary><p>${esc(p.sizeGuide)}</p></details>`:''}
  ${p.colours?.length>1?`<label class="colour-select">Colour <select name="selected-colour">${p.colours.map(x=>option(x,p.colour)).join('')}</select></label>`:''}
  <div class="detail-actions">${c.whatsapp?`<a class="button primary" data-enquire="${esc(JSON.stringify({name:p.name,code:p.code,colour:p.colour,url:origin+'/products/'+p.slug,number:b.whatsapp}))}" href="${esc(c.whatsapp)}">${icon('chat')} Enquire on WhatsApp</a>`:''}
  ${c.call?`<a class="button outline" href="${esc(c.call)}">${icon('phone')} Call Showroom</a>`:''}
  <button class="button outline" data-save="${p.id}">${icon('heart')} Save to Wishlist</button></div>
  ${!c.whatsapp&&!c.call?'<p class="muted">Showroom enquiries will be available when contact details are configured.</p>':''}</div></div>
  ${related.length?`<div class="section"><div class="section-heading"><h2>More from this Collection</h2></div>${grid(related)}</div>`:''}</section>`;
}
export function story(b,visit=false) {
  const c=contact(b);
  if(visit) return `<section class="wrap page-section">${label('SHOWROOM INFORMATION')}<h1>Contact Us</h1><div class="story-layout">
    ${b.showroomImage?img(b.showroomImage,'Showroom interior'):img('/media/20690511.webp','Fashion editorial in a studio setting')}
    <div><h2>${esc(b.name)}</h2><p>${esc([b.address,b.city].filter(Boolean).join(', ')||'Location details have not been configured for this demonstration.')}</p>
    ${b.hours?`<p>Opening hours · ${esc(b.hours)}</p>`:''}
    ${[['Get Directions',c.maps],['Call Showroom',c.call],['WhatsApp Enquiry',c.whatsapp],['Instagram',c.instagram]].filter(([,u])=>u).map(([n,u])=>action(n,u,'button primary')).join('')}</div></div></section>`;
  return `<section class="wrap page-section">${label('OUR STORY')}<h1>Our Fashion Story</h1><div class="story-layout">${img('/media/20690511.webp','Contemporary Indian suit in an architectural studio')}
    <div><h2>Indian style, in a modern frame.</h2><p>${esc(b.name)} ${b.demo?'is a demonstration showroom identity exploring':'brings together'} contemporary Indian fashion through colour, silhouette and texture.</p><p>From everyday kurtis to occasion-ready sarees, the edit brings together pieces for different moments in a modern wardrobe.</p><p>Explore the catalogue at your own pace and find the showroom information on the visit page.</p>${action('Visit the Showroom','/visit','button primary')}</div></div></section>`;
}
export const empty = (title,copy,url='/',cta='Back to Home') => `<section class="wrap page-section"><div class="empty"><h1>${esc(title)}</h1><p>${esc(copy)}</p>${action(cta,url,'button primary')}</div></section>`;
