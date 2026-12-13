require('dotenv').config();
const express = require('express');
const path = require('path');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
if (!process.env.DATABASE_URL || !process.env.JWT_SECRET || !process.env.ADMIN_KEY) {
  console.error('Missing DATABASE_URL, JWT_SECRET or ADMIN_KEY. Copy .env.example to .env and configure it.');
  process.exit(1);
}
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined });
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: '30kb' }));
app.use(express.urlencoded({ extended: false, limit: '30kb' }));
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 250, standardHeaders: 'draft-7', legacyHeaders: false }));
app.use(express.static(path.join(__dirname)));
const asyncRoute = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);
const clean = v => typeof v === 'string' ? v.trim() : '';
const publicNGO = row => ({ id: row.id, name: row.name, registrationNumber: row.registration_number, contactPerson: row.contact_person, email: row.email, phone: row.phone, district: row.district, address: row.address, serviceType: row.service_type, status: row.status, createdAt: row.created_at });
function auth(req,res,next) {
  try { const token = (req.headers.authorization || '').replace(/^Bearer\s+/i,''); if (!token) return res.status(401).json({error:'Please login first.'}); req.user = jwt.verify(token, process.env.JWT_SECRET); next(); }
  catch { return res.status(401).json({error:'Your session has expired. Please login again.'}); }
}
function admin(req,res,next) { if (req.headers['x-admin-key'] !== process.env.ADMIN_KEY) return res.status(401).json({error:'Admin key is invalid.'}); next(); }
app.get('/api/health', asyncRoute(async (_req,res) => { await pool.query('SELECT 1'); res.json({status:'ok',database:'connected'}); }));

app.post('/api/ngos/register', asyncRoute(async (req,res) => {
  const d=req.body||{}; const fields=['name','registrationNumber','contactPerson','email','password','phone','district','address','serviceType'];
  for (const f of fields) if (!clean(d[f])) return res.status(400).json({error:`${f} is required.`});
  if (!/^\S+@\S+\.\S+$/.test(clean(d.email))) return res.status(400).json({error:'Enter a valid email address.'});
  if (String(d.password).length < 8) return res.status(400).json({error:'Password must contain at least 8 characters.'});
  if (!/^\d{10}$/.test(clean(d.phone))) return res.status(400).json({error:'Enter a valid 10-digit phone number.'});
  const hash=await bcrypt.hash(d.password,12);
  try {
    const q=await pool.query(`INSERT INTO ngos(name,registration_number,contact_person,email,password_hash,phone,district,address,service_type) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,[clean(d.name),clean(d.registrationNumber),clean(d.contactPerson),clean(d.email).toLowerCase(),hash,clean(d.phone),clean(d.district),clean(d.address),clean(d.serviceType)]);
    res.status(201).json({message:'Registration submitted. Your account is pending admin verification.',ngo:publicNGO(q.rows[0])});
  } catch(e) { if(e.code==='23505') return res.status(409).json({error:'That email or registration number is already registered.'}); throw e; }
}));
app.post('/api/ngos/login', asyncRoute(async(req,res)=>{
  const email=clean(req.body.email).toLowerCase(), password=String(req.body.password||'');
  const q=await pool.query('SELECT * FROM ngos WHERE email=$1',[email]); const ngo=q.rows[0];
  if(!ngo || !(await bcrypt.compare(password,ngo.password_hash))) return res.status(401).json({error:'Incorrect email or password.'});
  if(ngo.status==='Rejected') return res.status(403).json({error:'This NGO registration was rejected. Please contact the administrator.'});
  const token=jwt.sign({id:ngo.id,email:ngo.email,role:'ngo'},process.env.JWT_SECRET,{expiresIn:'12h'});
  res.json({message:'Login successful.',token,ngo:publicNGO(ngo)});
}));
app.get('/api/ngos/me',auth,asyncRoute(async(req,res)=>{const q=await pool.query('SELECT * FROM ngos WHERE id=$1',[req.user.id]); if(!q.rowCount)return res.status(404).json({error:'NGO account not found.'}); res.json({ngo:publicNGO(q.rows[0])});}));
app.get('/api/ngos/public',asyncRoute(async(_req,res)=>{const q=await pool.query("SELECT id,name,district,service_type,status,created_at FROM ngos WHERE status='Verified' ORDER BY name");res.json({ngos:q.rows});}));
app.get('/api/admin/ngos',admin,asyncRoute(async(_req,res)=>{const q=await pool.query('SELECT * FROM ngos ORDER BY created_at DESC');res.json({ngos:q.rows.map(publicNGO)});}));
app.patch('/api/admin/ngos/:id/status',admin,asyncRoute(async(req,res)=>{const status=req.body.status;if(!['Verified','Rejected','Pending Verification'].includes(status))return res.status(400).json({error:'Invalid status.'});const q=await pool.query('UPDATE ngos SET status=$1 WHERE id=$2 RETURNING *',[status,req.params.id]);if(!q.rowCount)return res.status(404).json({error:'NGO not found.'});res.json({ngo:publicNGO(q.rows[0])});}));

app.post('/api/donations',asyncRoute(async(req,res)=>{
 const d=req.body||{}; for(const f of ['donor','food','quantity','contact','prepared','deadline','district','address']) if(d[f]===undefined||d[f]==='')return res.status(400).json({error:`${f} is required.`});
 const prepared=new Date(d.prepared),deadline=new Date(d.deadline),now=new Date(); if(Number.isNaN(+prepared)||Number.isNaN(+deadline)||prepared>now||deadline<=now||deadline<=prepared)return res.status(400).json({error:'Check preparation time and future collection deadline.'});
 if(!(Number(d.quantity)>0))return res.status(400).json({error:'Quantity must be greater than zero.'}); if(d.safetyConfirmed!==true)return res.status(400).json({error:'Please confirm the food safety declaration.'});
 const q=await pool.query(`INSERT INTO donations(donor,provider_type,food,food_category,quantity,quantity_unit,contact,prepared_at,deadline,district,address,details) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,[clean(d.donor),clean(d.providerType),clean(d.food),clean(d.foodCategory),Number(d.quantity),clean(d.quantityUnit),clean(d.contact),prepared,deadline,clean(d.district),clean(d.address),clean(d.details)]);
 res.status(201).json({message:'Donation published successfully.',donation:q.rows[0]});
}));
app.get('/api/donations',asyncRoute(async(_req,res)=>{await pool.query("UPDATE donations SET status='Expired' WHERE status='Available' AND deadline<=NOW()");const q=await pool.query("SELECT * FROM donations WHERE status='Available' ORDER BY created_at DESC");res.json({donations:q.rows});}));
app.post('/api/contact',asyncRoute(async(req,res)=>{const {name,email,message}=req.body||{};if(!clean(name)||!clean(email)||!clean(message))return res.status(400).json({error:'Please complete all fields.'});await pool.query('INSERT INTO contact_messages(name,email,message) VALUES($1,$2,$3)',[clean(name),clean(email),clean(message)]);res.status(201).json({message:'Thank you. Your message has been received.'});}));
app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'index.html')));
app.use((err,_req,res,_next)=>{console.error(err);res.status(500).json({error:'Something went wrong on the server. Please try again.'});});
async function start(){const schema=fs.readFileSync(path.join(__dirname,'db','schema.sql'),'utf8');await pool.query(schema);app.listen(PORT,()=>console.log(`FoodShare Karnataka running at http://localhost:${PORT}`));}
start().catch(e=>{console.error('Startup/database error:',e.message);process.exit(1);});
