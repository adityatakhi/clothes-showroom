const escapeHtml = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const heart='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 8.5c0 4.4-8.8 10-8.8 10s-8.8-5.6-8.8-10a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z"/></svg>';
const key='vera-studio-wishlist';
function priceMarkup(p){
  if(p.original_price==null||p.original_price==='')return '';
  const original=Number(p.original_price),discount=Number(p.discount_percent);
  if(!Number.isFinite(original)||!Number.isInteger(discount))return '';
  const fmt=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2,minimumFractionDigits:n%1?2:0}).format(n);
  return `<div class="piece-price"><strong>${escapeHtml(fmt(Math.round(original*(100-discount))/100))}</strong>${discount?`<del>${escapeHtml(fmt(original))}</del><span class="discount-badge">${discount}% off</span>`:''}</div>`;
}
const discoveryForm=document.querySelector('[data-live-catalogue]');
if(discoveryForm){
  const target=document.querySelector('#catalogue-results');
  let delay,controller;
  async function refresh(push=false){
    controller?.abort();controller=new AbortController();
    const params=new URLSearchParams(new FormData(discoveryForm));
    for(const [k,v] of [...params])if(!v)params.delete(k);
    const url=location.pathname+(params.size?'?'+params:'');
    if(url!==location.pathname+location.search)history[push?'pushState':'replaceState']({},'',url);
    const request=new URLSearchParams(params);request.set('scope',location.pathname);
    target.setAttribute('aria-busy','true');
    try{
      const r=await fetch('/api/discover?'+request,{signal:controller.signal});
      if(!r.ok)throw Error();
      const result=await r.json();target.innerHTML=result.html;update();
    }catch(e){if(e.name!=='AbortError')toast('Search could not update. Please try again.');}
    finally{if(!controller.signal.aborted)target.removeAttribute('aria-busy');}
  }
  discoveryForm.querySelector('[name=q]').addEventListener('input',()=>{
    controller?.abort();clearTimeout(delay);delay=setTimeout(()=>refresh(),250);
  });
  discoveryForm.addEventListener('change',e=>{if(e.target.tagName==='SELECT'){clearTimeout(delay);refresh(true);}});
  discoveryForm.addEventListener('submit',e=>{e.preventDefault();clearTimeout(delay);refresh(true);});
  window.addEventListener('popstate',()=>location.reload());
}
function readWish(){try{const v=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(v)?v.filter(Number.isInteger):[];}catch{return [];}}
let wishes=readWish(),timer;
function toast(message){const el=document.querySelector('#toast');if(!el)return;el.textContent=message;el.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('visible'),2200);}
function update(){
  const count=document.querySelector('#wish-count');if(count){count.textContent=wishes.length;count.hidden=!wishes.length;}
  document.querySelectorAll('[data-save]').forEach(b=>{
    const saved=wishes.includes(Number(b.dataset.save));b.setAttribute('aria-pressed',String(saved));
    if(b.classList.contains('save'))b.setAttribute('aria-label',saved?'Remove from wishlist':'Save to wishlist');
    else b.innerHTML=heart+(saved?' Remove from Wishlist':' Save to Wishlist');
  });
}
async function renderWishlist(){
  const target=document.querySelector('#wishlist-content');if(!target)return;
  if(!wishes.length){target.innerHTML='<div class="empty"><h2>Your wishlist is empty.</h2><p>Discover pieces you love and save them here.</p><a class="button primary" href="/collections">Explore Collections</a></div>';return;}
  target.innerHTML='<p class="intro">Loading saved pieces…</p>';
  try {
    const r=await fetch('/api/catalogue');if(!r.ok)throw Error();const {products}=await r.json();
    const ps=wishes.map(id=>products.find(p=>p.id===id)).filter(Boolean);
    if(!ps.length){target.innerHTML='<div class="empty"><h2>Saved pieces are unavailable</h2><p>These pieces may have been removed.</p><a class="button primary" href="/collections">Explore Collections</a></div>';return;}
    target.innerHTML='<div class="product-grid">'+ps.map(p=>`<article class="product-card"><div class="product-image"><a href="/products/${escapeHtml(p.slug)}">${p.images?.[0]? `<img loading="lazy" src="${escapeHtml(p.images[0].url)}" alt="${escapeHtml(p.images[0].alt||p.name)}">`:'<div class="image-placeholder">Image unavailable</div>'}</a><button class="save icon-button" data-save="${p.id}" aria-label="Remove from wishlist">${heart}</button></div><div class="product-meta">${escapeHtml(p.category)}</div><h3><a href="/products/${escapeHtml(p.slug)}">${escapeHtml(p.name)}</a></h3>${priceMarkup(p)}<p><a class="text-link" href="/products/${escapeHtml(p.slug)}">View &amp; enquire</a></p></article>`).join('')+'</div>';
    update();
  }catch{target.innerHTML='<div class="empty"><h2>Unable to load saved pieces</h2><p>Please refresh to try again.</p></div>';}
}
document.addEventListener('click',e=>{
  const save=e.target.closest('[data-save]');
  if(save){const id=Number(save.dataset.save),exists=wishes.includes(id);wishes=exists?wishes.filter(x=>x!==id):[...wishes,id];
    try{localStorage.setItem(key,JSON.stringify(wishes));}catch{toast('Device storage is unavailable.');}
    update();toast(exists?'Removed from wishlist':'Saved to wishlist');renderWishlist();return;}
  const open=e.target.closest('[data-open]');if(open){document.getElementById(open.dataset.open)?.showModal();return;}
  const close=e.target.closest('[data-close]');if(close){close.closest('dialog')?.close();return;}
  const thumb=e.target.closest('[data-image]');if(thumb){
    const main=document.querySelector('.gallery-main img'),zoom=document.querySelector('#zoom img');
    if(main){main.removeAttribute('srcset');main.src=thumb.dataset.image;main.alt=thumb.dataset.alt||'';}
    if(zoom){zoom.src=thumb.dataset.image;zoom.alt=thumb.dataset.alt||'';}
    document.querySelectorAll('[data-image]').forEach(b=>b.classList.toggle('selected',b===thumb));
  }
  const enquire=e.target.closest('[data-enquire]');
  if(enquire){
    try{const p=JSON.parse(enquire.dataset.enquire),size=document.querySelector('input[name=size]:checked')?.value;
      const colour=document.querySelector('[name=selected-colour]')?.value||p.colour;
      const message=`Hello, I’m interested in ${p.name} (${p.code}).${size?' Size: '+size+'.':''}${colour?' Colour: '+colour+'.':''} Please share availability and details. ${p.url}`;
      enquire.href='https://wa.me/'+p.number.replace(/\D/g,'')+'?text='+encodeURIComponent(message);
    }catch{}
  }
});
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
window.addEventListener('storage',()=>{wishes=readWish();update();renderWishlist();});
update();renderWishlist();
