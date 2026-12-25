import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import * as seed from './seed.js';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const dataDir = process.env.DATA_DIR || (process.env.VERCEL ? join(tmpdir(), 'clothes-showroom-data') : join(root, 'data'));
mkdirSync(join(dataDir, 'uploads'), { recursive: true });
export const db = new DatabaseSync(join(dataDir, 'catalogue.sqlite'));
db.exec(`
  PRAGMA foreign_keys=ON;
  PRAGMA journal_mode=WAL;
  CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
  CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, slug TEXT NOT NULL UNIQUE, description TEXT NOT NULL, cover TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS collections (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, slug TEXT NOT NULL UNIQUE, description TEXT NOT NULL, cover TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, code TEXT NOT NULL UNIQUE,
    category_id INTEGER NOT NULL REFERENCES categories(id), collection_id INTEGER NOT NULL REFERENCES collections(id),
    details TEXT NOT NULL, published INTEGER NOT NULL, featured INTEGER NOT NULL, is_new INTEGER NOT NULL,
    created TEXT NOT NULL, updated TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
`);
export const slugify = s => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'item';
const media = id => `/media/${id}.webp`;
if (!db.prepare("SELECT value FROM meta WHERE key='seeded'").get()) {
  db.exec('BEGIN');
  try {
    for (const table of ['categories','collections']) {
      seed[table].forEach(([name,description,id],i) => db.prepare(`INSERT INTO ${table} VALUES (?,?,?,?,?)`).run(i+1,name,slugify(name),description,media(id)));
    }
    seed.products.forEach(([name,cat,col,fabric,colour,occasion,img],i) => {
      const now = new Date().toISOString();
      const details = { description: `A fictional demonstration piece in ${colour.toLowerCase()} from the ${seed.categories[cat][0]} category. Photography is illustrative.`, fabric, colour, colours:[colour], sizes: ['XS','S','M','L','XL'], fit: '', care: '', occasion, availability: 'Available', demo:true, original_price:seed.demoPrices[i], discount_percent:i===28?32:28, showcase:i===28, images: [{url:media(img),alt:`${name} demonstration photograph`},{url:`/media/${img}-detail.webp`,alt:`Detail crop of ${name} demonstration photograph`}] };
      db.prepare('INSERT INTO products VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(i+1,name,slugify(name),`VS-DEMO-${String(i+1).padStart(3,'0')}`,cat+1,col+1,JSON.stringify(details),1,i===0?1:0,i<8?1:0,now,now);
    });
    db.prepare('INSERT INTO meta VALUES (?,?)').run('seeded','1');
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}
// Upgrade earlier demo catalogues without overwriting owner-entered prices.
if (!db.prepare("SELECT value FROM meta WHERE key='pricing-v1'").get()) {
  db.exec('BEGIN');
  try {
    seed.products.forEach(([name,cat,col,fabric,colour,occasion,img],i)=>{
      const code=`VS-DEMO-${String(i+1).padStart(3,'0')}`;
      let row=db.prepare('SELECT * FROM products WHERE code=?').get(code);
      if(!row && i===28) {
        const category=db.prepare("SELECT id FROM categories WHERE slug='lehengas'").get()
          || db.prepare('INSERT INTO categories (name,slug,description,cover) VALUES (?,?,?,?) RETURNING id').get('Lehengas','lehengas',seed.categories[6][1],media(img));
        // Created below using the catalogue's existing collection.
        const colRow=db.prepare('SELECT id FROM collections WHERE slug=?').get('wedding-guest');
        const now=new Date().toISOString();
        const details={description:'A fictional crimson occasion lehenga. Photography is illustrative.',fabric,colour,colours:[colour],sizes:['XS','S','M','L','XL'],occasion,availability:'Available',demo:true,original_price:89900,discount_percent:32,showcase:true,images:[{url:media(img),alt:'Illustrative crimson lehenga'},{url:`/media/${img}-detail.webp`,alt:'Crimson lehenga detail crop'}]};
        const categoryId=category?.id;
        if(categoryId&&colRow) db.prepare('INSERT INTO products (name,slug,code,category_id,collection_id,details,published,featured,is_new,created,updated) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(name,slugify(name),code,categoryId,colRow.id,JSON.stringify(details),1,0,1,now,now);
        row=db.prepare('SELECT * FROM products WHERE code=?').get(code);
      }
      if(row) {
        const details=JSON.parse(row.details);
        if(details.original_price==null && !details.price && (details.demo===true || row.code.startsWith('VS-DEMO-'))) {
          details.original_price=seed.demoPrices[i];details.discount_percent=i===28?32:28;details.demo=true;
          if(i===28)details.showcase=true;
          db.prepare('UPDATE products SET details=?,updated=? WHERE id=?').run(JSON.stringify(details),new Date().toISOString(),row.id);
        }
      }
    });
    db.prepare('INSERT INTO meta VALUES (?,?)').run('pricing-v1','1');db.exec('COMMIT');
  } catch(e) {db.exec('ROLLBACK');throw e;}
}
if(!db.prepare("SELECT value FROM meta WHERE key='couture-photo-v1'").get()) {
  db.exec('BEGIN');
  try {
    const row=db.prepare("SELECT * FROM products WHERE code='VS-DEMO-029' AND name='Ivory Couture Lehenga'").get();
    if(row) {
      const details=JSON.parse(row.details);
      if(details.demo&&details.images?.[0]?.url==='/media/8881954.webp') {
        Object.assign(details,{description:'A fictional demonstration piece in crimson from the Lehengas category. Photography is illustrative.',fabric:'Silk blend',colour:'Crimson',colours:['Crimson'],images:[{url:media(5814562),alt:'Crimson Bridal Couture Lehenga demonstration photograph'},{url:'/media/5814562-detail.webp',alt:'Detail crop of the demonstration lehenga'}]});
        db.prepare('UPDATE products SET name=?,slug=?,details=?,updated=? WHERE id=?').run('Crimson Bridal Couture Lehenga','crimson-bridal-couture-lehenga',JSON.stringify(details),new Date().toISOString(),row.id);
      }
    }
    db.prepare("UPDATE categories SET cover=? WHERE slug='lehengas' AND cover=?").run(media(5814562),media(8881954));
    db.prepare('INSERT INTO meta VALUES (?,?)').run('couture-photo-v1','1');
    db.exec('COMMIT');
  } catch(e){db.exec('ROLLBACK');throw e;}
}
export function unpack(row) {
  if (!row) return null;
  const { details, ...rest } = row;
  return { ...rest, ...JSON.parse(details), published:!!row.published, featured:!!row.featured, is_new:!!row.is_new };
}
export function catalogue(admin = false) {
  const categories = db.prepare('SELECT * FROM categories ORDER BY id').all();
  const collections = db.prepare('SELECT * FROM collections ORDER BY id').all();
  const products = db.prepare(`SELECT p.*, c.name category, k.name collection FROM products p JOIN categories c ON c.id=p.category_id JOIN collections k ON k.id=p.collection_id ${admin?'':'WHERE p.published=1'} ORDER BY p.id`).all().map(unpack);
  return { categories, collections, products };
}
