require('dotenv').config();
const express=require('express');
const cors=require('cors');
const helmet=require('helmet');
const rateLimit=require('express-rate-limit');
const bcrypt=require('bcryptjs');
const jwt=require('jsonwebtoken');
const crypto=require('crypto');
const db=require('./db');
const {auth,adminOnly,wrap,ok,fail}=require('./middleware');
const aiRoutes=require('./routes/ai.routes');
const duplicateRoutes=require('./routes/duplicate.routes');
const app=express();
app.use(helmet());
app.use(cors({origin:(process.env.FRONTEND_ORIGIN||'http://localhost:5173').split(',').map(s=>s.trim()),credentials:true}));
app.use(express.json({limit:'1mb'}));

// Fitur rekomendasi dan deteksi pesanan dipisahkan dari server utama.
app.use('/api/ai', aiRoutes);
app.use('/api/admin/orders/duplicates', duplicateRoutes);
app.use('/api/admin/login',rateLimit({windowMs:15*60*1000,limit:8,standardHeaders:true,legacyHeaders:false,handler:(req,res)=>fail(res,429,'Terlalu banyak percobaan login. Tunggu 15 menit sebelum mencoba kembali. Pastikan akun admin sudah dibuat melalui npm run admin:create.')}));
const validStatus=['Baru','Diproses','Selesai','Dibatalkan'];
const phoneNorm=v=>String(v||'').replace(/\D/g,'').replace(/^62/,'0');
const asyncWrap=wrap;
const routeId=(v)=>/^\d+$/.test(String(v));
// Base endpoint: helpful when opening http://localhost:5000/api in a browser.
app.get('/api', (req,res)=>ok(res,{
  service:'Just Friends API',
  endpoints:{health:'/api/health',products:'/api/products',adminLogin:'POST /api/admin/login'}
}));
app.get('/api/health',asyncWrap(async(req,res)=>{
  await db.query('SELECT 1');
  ok(res,{service:'Just Friends API',status:'running',database:'connected'});
}));
app.get('/api/products',asyncWrap(async(req,res)=>{
 const r=await db.query(`SELECT id,name,description,price,image_url AS img,tags,badge,accent_color AS accent,is_best AS best,is_available AS available,sort_order FROM products ORDER BY sort_order,id`);
 ok(res,{products:r.rows});
}));
app.get('/api/settings',asyncWrap(async(req,res)=>{
 const r=await db.query('SELECT bulk_min_text AS "bulkMin",delivery_area AS area,preorder_schedule AS schedule FROM store_settings WHERE id=true');
 ok(res,r.rows[0]||{bulkMin:'Minimal 20 botol',area:'',schedule:''});
}));
app.get('/api/booth',asyncWrap(async(req,res)=>{
 const b=await db.query(`SELECT is_open AS open,name,address,lat,lng,maps_url AS "mapsUrl",open_time AS "openTime",close_time AS "closeTime",note,updated_at AS "updatedAt" FROM booth_status WHERE id=true`);
 const s=await db.query('SELECT id,event_date AS "eventDate",name,address,time_text AS "timeText" FROM booth_schedules WHERE event_date>=CURRENT_DATE ORDER BY event_date');
 ok(res,{booth:b.rows[0]||{},schedule:s.rows});
}));
app.post('/api/orders',rateLimit({windowMs:10*60*1000,limit:20,standardHeaders:true,legacyHeaders:false}),asyncWrap(async(req,res)=>{
 const b=req.body||{};
 const name=String(b.name||b.customerName||'').trim(),phone=phoneNorm(b.phone),date=b.date||b.deliveryDate,purpose=String(b.purpose||'').trim();
 const address=String(b.address||'').trim(),addressNote=String(b.addressNote||'').trim(),mapUrl=String(b.mapUrl||'').trim()||null,note=String(b.note||'').trim();
 const items=b.items||{};
 if(name.length<2) return fail(res,400,'Nama pelanggan minimal 2 karakter');
 if(!/^08\d{8,12}$/.test(phone)) return fail(res,400,'Nomor WhatsApp tidak valid');
 if(!date||!purpose) return fail(res,400,'Tanggal pesanan dan kegiatan wajib diisi');
 if(address.length<5&&!mapUrl) return fail(res,400,'Alamat atau link lokasi Google Maps wajib diisi');
 if(mapUrl&&!/^https:\/\/(maps\.app\.goo\.gl|www\.google\.com\/maps|maps\.google\.com)\//i.test(mapUrl)) return fail(res,400,'Link lokasi Google Maps tidak valid');
 const entries=Object.entries(items).filter(([,q])=>Number(q)>0);
 if(!entries.length) return fail(res,400,'Pilih minimal satu varian jus');
 if(entries.some(([,q])=>!Number.isInteger(Number(q))||Number(q)<1||Number(q)>999)) return fail(res,400,'Jumlah tiap varian harus 1 sampai 999');
 const client=await db.connect();
 try{
  await client.query('BEGIN');
  const ids=entries.map(([id])=>id);
  const products=await client.query('SELECT id,name,price,is_available FROM products WHERE id=ANY($1::text[]) FOR SHARE',[ids]);
  if(products.rows.length!==ids.length) throw Object.assign(new Error('Ada varian jus yang tidak ditemukan'),{status:400});
  if(products.rows.some(p=>!p.is_available)) throw Object.assign(new Error('Ada varian jus yang sedang tidak tersedia'),{status:409});
  const map=new Map(products.rows.map(p=>[p.id,p]));
  const total=entries.reduce((sum,[id,q])=>sum+map.get(id).price*Number(q),0);
  const token=crypto.randomUUID();
  const o=await client.query(`INSERT INTO orders(public_token,customer_name,phone,delivery_date,purpose,address,address_note,map_url,note,total_amount)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id,code,public_token,created_at,total_amount,status`,
    [token,name,phone,date,purpose,address,addressNote,mapUrl,note,total]);
  const order=o.rows[0];
  for(const [id,q] of entries){const p=map.get(id);await client.query(`INSERT INTO order_items(order_id,product_id,product_name,unit_price,quantity) VALUES($1,$2,$3,$4,$5)`,[order.id,id,p.name,p.price,Number(q)]);}
  await client.query('COMMIT');
  ok(res,{...order,items:Object.fromEntries(entries.map(([id,q])=>[id,Number(q)])),confirmationUrl:`/api/orders/${order.public_token}`},201);
 }catch(e){await client.query('ROLLBACK');if(e.status)return fail(res,e.status,e.message);throw e;}finally{client.release();}
}));
app.get('/api/orders/:publicToken',asyncWrap(async(req,res)=>{
 const o=await db.query(`SELECT id,code,customer_name AS name,delivery_date AS date,purpose,total_amount AS total,status,created_at FROM orders WHERE public_token=$1`,[req.params.publicToken]);
 if(!o.rowCount)return fail(res,404,'Pesanan tidak ditemukan');
 const items=await db.query('SELECT product_id,product_name,unit_price,quantity,line_total FROM order_items WHERE order_id=$1',[o.rows[0].id]);
 ok(res,{order:o.rows[0],items:items.rows});
}));
app.post('/api/admin/login',asyncWrap(async(req,res)=>{
 const {username,password}=req.body||{};
 if(!username||!password)return fail(res,400,'Username dan password wajib diisi');
 const r=await db.query('SELECT id,username,password_hash FROM admin_users WHERE username=$1',[String(username)]);
 if(!r.rowCount||!await bcrypt.compare(String(password),r.rows[0].password_hash))return fail(res,401,'Username atau password salah');
 const token=jwt.sign({id:r.rows[0].id,username:r.rows[0].username,role:'admin'},process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN||'8h'});
 ok(res,{token,admin:{id:r.rows[0].id,username:r.rows[0].username}});
}));
app.get('/api/admin/me',auth,adminOnly,(req,res)=>ok(res,{admin:req.admin}));
app.post('/api/admin/logout',auth,adminOnly,(req,res)=>ok(res,{message:'Logout berhasil. Hapus token dari client.'}));
app.get('/api/admin/orders',auth,adminOnly,asyncWrap(async(req,res)=>{
 const {status='',q='',from='',to=''}=req.query;const args=[],where=[];
 if(status){args.push(status);where.push(`o.status=$${args.length}`)}
 if(from){args.push(from);where.push(`o.created_at >= $${args.length}::date`)}
 if(to){args.push(to);where.push(`o.created_at < ($${args.length}::date + interval '1 day')`)}
 if(q){args.push(`%${q}%`);where.push(`(o.code ILIKE $${args.length} OR o.customer_name ILIKE $${args.length} OR o.phone ILIKE $${args.length})`)}
 const sql=`SELECT o.id,o.code,o.customer_name AS name,o.phone,o.delivery_date AS date,o.purpose,o.address,o.address_note AS "addressNote",o.map_url AS "mapUrl",o.note,o.total_amount AS total,o.status,o.flag_dismissed AS dismissed,o.created_at AS "createdAt",
 COALESCE(json_object_agg(i.product_id,i.quantity) FILTER(WHERE i.product_id IS NOT NULL),'{}') AS items
 FROM orders o LEFT JOIN order_items i ON i.order_id=o.id ${where.length?'WHERE '+where.join(' AND '):''}
 GROUP BY o.id ORDER BY o.created_at DESC`;
 const r=await db.query(sql,args);ok(res,{orders:r.rows});
}));
app.patch('/api/admin/orders/:id',auth,adminOnly,asyncWrap(async(req,res)=>{
 if(!routeId(req.params.id))return fail(res,404,'Pesanan tidak ditemukan');
 const {status,flagDismissed}=req.body||{};
 if(status!==undefined&&!validStatus.includes(status))return fail(res,400,'Status pesanan tidak valid');
 if(status===undefined&&flagDismissed===undefined)return fail(res,400,'Tidak ada perubahan');
 const sets=[],args=[];
 if(status!==undefined){args.push(status);sets.push(`status=$${args.length}`)}
 if(flagDismissed!==undefined){args.push(Boolean(flagDismissed));sets.push(`flag_dismissed=$${args.length}`)}
 args.push(req.params.id);
 const r=await db.query(`UPDATE orders SET ${sets.join(',')} WHERE id=$${args.length} RETURNING id,code,status,flag_dismissed AS "flagDismissed"`,args);
 if(!r.rowCount)return fail(res,404,'Pesanan tidak ditemukan');ok(res,r.rows[0]);
}));
app.get('/api/admin/summary',auth,adminOnly,asyncWrap(async(req,res)=>{
 const r=await db.query(`SELECT COUNT(*)::int AS total_orders,COALESCE(SUM((SELECT COALESCE(SUM(quantity),0) FROM order_items i WHERE i.order_id=o.id)),0)::int AS bottles_sold,COALESCE(SUM(total_amount),0)::int AS revenue FROM orders o WHERE status<>'Dibatalkan'`);
 const recent=await db.query(`SELECT code,customer_name AS name,total_amount AS total,status,created_at AS "createdAt" FROM orders WHERE status<>'Dibatalkan' ORDER BY created_at DESC LIMIT 8`);
 const top=await db.query(`SELECT product_name AS name,SUM(quantity)::int AS bottles FROM order_items i JOIN orders o ON o.id=i.order_id WHERE o.status<>'Dibatalkan' GROUP BY product_name ORDER BY bottles DESC LIMIT 1`);
 ok(res,{...r.rows[0],topVariant:top.rows[0]||null,recentOrders:recent.rows});
}));
app.get('/api/admin/reports/monthly',auth,adminOnly,asyncWrap(async(req,res)=>{
 const year=Number(req.query.year)||new Date().getFullYear();
 const r=await db.query(`SELECT EXTRACT(MONTH FROM o.created_at AT TIME ZONE 'Asia/Jakarta')::int AS month,
 COALESCE(SUM(i.quantity),0)::int AS bottles,COALESCE(SUM(i.line_total),0)::int AS revenue,COUNT(DISTINCT o.id)::int AS orders
 FROM orders o JOIN order_items i ON i.order_id=o.id WHERE o.status<>'Dibatalkan' AND EXTRACT(YEAR FROM o.created_at AT TIME ZONE 'Asia/Jakarta')=$1 GROUP BY 1 ORDER BY 1`,[year]);
 ok(res,{year,months:r.rows});
}));
app.get('/api/admin/products',auth,adminOnly,asyncWrap(async(req,res)=>{const r=await db.query('SELECT * FROM products ORDER BY sort_order');ok(res,{products:r.rows})}));
app.patch('/api/admin/products/:id',auth,adminOnly,asyncWrap(async(req,res)=>{
 const {price,is_available}=req.body||{};if(price===undefined&&is_available===undefined)return fail(res,400,'Harga atau ketersediaan wajib diisi');
 if(price!==undefined&&(!Number.isInteger(Number(price))||Number(price)<0))return fail(res,400,'Harga tidak valid');
 const args=[],sets=[];if(price!==undefined){args.push(Number(price));sets.push(`price=$${args.length}`)}if(is_available!==undefined){args.push(Boolean(is_available));sets.push(`is_available=$${args.length}`)}args.push(req.params.id);
 const r=await db.query(`UPDATE products SET ${sets.join(',')} WHERE id=$${args.length} RETURNING id,name,price,is_available`,args);if(!r.rowCount)return fail(res,404,'Produk tidak ditemukan');ok(res,r.rows[0]);
}));
app.put('/api/admin/booth',auth,adminOnly,asyncWrap(async(req,res)=>{
 const b=req.body||{};const r=await db.query(`UPDATE booth_status SET is_open=$1,name=$2,address=$3,lat=$4,lng=$5,maps_url=$6,open_time=$7,close_time=$8,note=$9 WHERE id=true RETURNING *`,
 [Boolean(b.open),b.name||'',b.address||'',b.lat??null,b.lng??null,b.mapsUrl||null,b.openTime||null,b.closeTime||null,b.note||'']);ok(res,r.rows[0]);
}));
app.put('/api/admin/settings',auth,adminOnly,asyncWrap(async(req,res)=>{
 const b=req.body||{};const r=await db.query(`UPDATE store_settings SET bulk_min_text=$1,delivery_area=$2,preorder_schedule=$3 WHERE id=true RETURNING bulk_min_text AS "bulkMin",delivery_area AS area,preorder_schedule AS schedule`,
 [b.bulkMin||'',b.area||'',b.schedule||'']);ok(res,r.rows[0]);
}));
app.get('/api/admin/schedules',auth,adminOnly,asyncWrap(async(req,res)=>{
 const r=await db.query('SELECT id,event_date AS "eventDate",name,address,time_text AS "timeText" FROM booth_schedules ORDER BY event_date DESC,id DESC');
 ok(res,{schedule:r.rows});
}));
app.post('/api/admin/schedules',auth,adminOnly,asyncWrap(async(req,res)=>{
 const b=req.body||{};if(!b.eventDate||!b.name)return fail(res,400,'Tanggal dan nama jadwal wajib diisi');
 const r=await db.query('INSERT INTO booth_schedules(event_date,name,address,time_text) VALUES($1,$2,$3,$4) RETURNING id,event_date AS "eventDate",name,address,time_text AS "timeText"',[b.eventDate,b.name,b.address||'',b.timeText||'']);ok(res,r.rows[0],201);
}));
app.delete('/api/admin/schedules/:id',auth,adminOnly,asyncWrap(async(req,res)=>{
 if(!routeId(req.params.id))return fail(res,404,'Jadwal tidak ditemukan');const r=await db.query('DELETE FROM booth_schedules WHERE id=$1 RETURNING id',[req.params.id]);if(!r.rowCount)return fail(res,404,'Jadwal tidak ditemukan');ok(res,{deleted:true});
}));
app.use((req,res)=>fail(res,404,'Endpoint tidak ditemukan'));
app.use((err,req,res,next)=>{console.error(err);res.status(err.status||500).json({status:'failed',message:process.env.NODE_ENV==='production'?'Terjadi kesalahan server':err.message||'Internal server error'});});
const port=Number(process.env.PORT||5000);
app.listen(port,()=>console.log(`Just Friends API listening on http://localhost:${port}`));
