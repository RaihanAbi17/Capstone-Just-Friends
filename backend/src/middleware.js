const jwt = require('jsonwebtoken');
function auth(req,res,next){
  const h=req.headers.authorization||'';
  if(!h.startsWith('Bearer ')) return res.status(401).json({status:'failed',message:'Token admin diperlukan'});
  try { req.admin=jwt.verify(h.slice(7),process.env.JWT_SECRET); return next(); }
  catch { return res.status(401).json({status:'failed',message:'Token tidak valid atau kedaluwarsa'}); }
}
function adminOnly(req,res,next){ if(req.admin?.role!=='admin') return res.status(403).json({status:'failed',message:'Akses admin ditolak'}); next(); }
const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const ok=(res,data,status=200)=>res.status(status).json({status:'success',data});
const fail=(res,status,message)=>res.status(status).json({status:'failed',message});
module.exports={auth,adminOnly,wrap,ok,fail};
