require('dotenv').config();
const bcrypt=require('bcryptjs');
const db=require('./db');
(async()=>{
 const username=process.env.ADMIN_USERNAME, password=process.env.ADMIN_PASSWORD;
 if(!username||!password||password.length<10) throw new Error('Isi ADMIN_USERNAME dan ADMIN_PASSWORD minimal 10 karakter di .env');
 const hash=await bcrypt.hash(password,12);
 await db.query(`INSERT INTO admin_users(username,password_hash) VALUES($1,$2)
 ON CONFLICT(username) DO UPDATE SET password_hash=EXCLUDED.password_hash`,[username,hash]);
 console.log(`Admin "${username}" dibuat/diperbarui.`);
 await db.end();
})().catch(async e=>{console.error(e.message);await db.end();process.exit(1)});
