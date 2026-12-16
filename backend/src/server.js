import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import {User,Product,Order,Land,Lease,Complaint,Message} from './models.js';
import {auth,roles,wrap,fail,tokenFor,owner} from './auth.js';
const app=express();
app.use(cors({origin:process.env.CLIENT_URL||'http://localhost:5173'}));
app.use(express.json({limit:'4mb'}));
const r=express.Router();app.use('/api',r);
const endpoint=(method,path,...handlers)=>r[method](path,...handlers.map((h,i)=>i===handlers.length-1?wrap(h):h));
const pick=(body,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(body,k)).map(k=>[k,body[k]]));
const find=async(Model,id)=>{if(!mongoose.isValidObjectId(id))throw fail(400,'Invalid record ID.');const doc=await Model.findById(id);if(!doc)throw fail(404,'Record not found.');return doc;};
const same=(a,b)=>String(a)===String(b);
const publicUser=u=>({id:u._id,name:u.name,email:u.email,role:u.role,phone:u.phone,location:u.location,farmName:u.farmName,bio:u.bio});
const userFields='name location farmName role';
const emailOK=e=>typeof e==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)&&e.length<=200;
const imageOK=v=>!v||typeof v==='string'&&v.length<=2800000&&(/^https?:\/\//i.test(v)||/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v));
const amount=(v,label,min=0)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>1e9)throw fail(400,`Invalid ${label}.`);return v;};
const bools=(b,keys)=>{for(const k of keys)if(k in b&&typeof b[k]!=='boolean')throw fail(400,`${k} must be true or false.`);};
const price=p=>p.deal!=='none'&&p.dealEnds>Date.now()&&p.dealPrice>0?p.dealPrice:p.price;
endpoint('get','/health',async(req,res)=>res.json({status:'ok'}));
endpoint("post", "/auth/register", async (req, res) => {
  const { name, email, password, role, location } = req.body;

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !password ||
    !role
  ) {
    throw fail(400, "Please fill in all required fields.");
  }

  const normalizedEmail = email.trim().toLowerCase();

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (
    !emailPattern.test(normalizedEmail) ||
    normalizedEmail.length > 200
  ) {
    throw fail(400, "Please enter a valid email address.");
  }

  if (
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw fail(
      400,
      "Password must contain at least 8 characters and no more than 72 bytes."
    );
  }

  const validRoles = [
    "farmer",
    "customer",
    "business",
    "landowner",
  ];

  if (!validRoles.includes(role)) {
    throw fail(400, "Please select a valid role.");
  }

  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    throw fail(409, "This email is already registered.");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role: role,
    location: typeof location === "string" ? location.trim() : "",
    active: true,
  });

  res.status(201).json({
    token: tokenFor(user),
    user: publicUser(user),
  });
});
endpoint('post','/auth/login',async(req,res)=>{
 const {email,password}=req.body;if(!emailOK(email)||typeof password!=='string')throw fail(400,'Email and password required.');
 const u=await User.findOne({email:email.trim().toLowerCase()}).select('+password');
 if(!u?.active||!await bcrypt.compare(password,u.password))throw fail(401,'Invalid email or password.');
 res.json({token:tokenFor(u),user:publicUser(u)});
});
endpoint('get','/auth/me',auth,async(req,res)=>res.json(publicUser(req.user)));
endpoint('patch','/auth/me',auth,async(req,res)=>{Object.assign(req.user,pick(req.body,['name','phone','location','farmName','bio']));await req.user.save();res.json(publicUser(req.user));});
const productKeys=['name','category','description','image','price','quantity','unit','surplus','available','deal','dealPrice'];
function applyProduct(p,b){
 const fields=pick(b,productKeys);bools(fields,['surplus','available']);
 if('image'in fields&&!imageOK(fields.image))throw fail(400,'Use an HTTP(S) image URL or supported image under 2 MB.');
 if('price'in fields)amount(fields.price,'price',0.01);if('quantity'in fields)amount(fields.quantity,'quantity');
 const oldDeal=p.deal;Object.assign(p,fields);
 if(p.deal==='none'){p.dealPrice=undefined;p.dealEnds=undefined;}
 else{if(!['daily','weekly'].includes(p.deal))throw fail(400,'Invalid deal.');amount(p.dealPrice,'deal price',0.01);if(p.dealPrice>=p.price)throw fail(400,'Deal price must be below normal price.');if(oldDeal!==p.deal||!p.dealEnds||('dealPrice'in fields&&b.renewDeal===true))p.dealEnds=new Date(Date.now()+(p.deal==='daily'?1:7)*86400000);}
}
endpoint('get','/products',async(req,res)=>{const ids=await User.find({active:true,role:'farmer'}).distinct('_id');res.json(await Product.find({available:true,hidden:false,quantity:{$gt:0},farmer:{$in:ids}}).populate('farmer',userFields).sort('-createdAt'));});
endpoint('get','/products/mine',auth,roles('farmer'),async(req,res)=>res.json(await Product.find({farmer:req.user._id}).sort('-createdAt')));
endpoint('post','/products',auth,roles('farmer'),async(req,res)=>{const p=new Product({farmer:req.user._id});applyProduct(p,req.body);await p.save();res.status(201).json(p);});
endpoint('patch','/products/:id',auth,roles('farmer'),async(req,res)=>{const p=await find(Product,req.params.id);owner(p,'farmer',req.user);const before=p.quantity;if('quantity' in req.body && req.body.expectedQuantity!==undefined && req.body.expectedQuantity!==before)throw fail(409,'Stock changed since you opened the form. Close it, refresh the page and edit again.');applyProduct(p,req.body);await p.validate();const update=p.getChanges();const updated=await Product.findOneAndUpdate({_id:p._id,quantity:before},update,{new:true,runValidators:true});if(!updated)throw fail(409,'Stock changed. Refresh and try again.');res.json(updated);});
endpoint('delete','/products/:id',auth,roles('farmer'),async(req,res)=>{const p=await find(Product,req.params.id);owner(p,'farmer',req.user);p.available=false;await p.save();res.json(p);});
endpoint('post','/orders',auth,roles('customer','business'),async(req,res)=>{
 const qty=amount(req.body.quantity,'quantity',0.001);const p=await find(Product,req.body.product);const farmer=await User.findById(p.farmer);if(!farmer?.active)throw fail(409,'Seller unavailable.');
 const unitPrice=price(p);const order=new Order({buyer:req.user._id,farmer:p.farmer,product:p._id,productName:p.name,unit:p.unit,quantity:qty,unitPrice,total:Math.round(qty*unitPrice*100)/100,address:req.body.address});await order.validate();
 const stock=await Product.findOneAndUpdate({_id:p._id,available:true,hidden:false,quantity:{$gte:qty},price:p.price,deal:p.deal,dealPrice:p.dealPrice??null,dealEnds:p.dealEnds??null},{$inc:{quantity:-qty}});
 if(!stock)throw fail(409,'Stock or pricing changed. Refresh and try again.');
 try{await order.save();}catch(e){await Product.updateOne({_id:p._id},{$inc:{quantity:qty}});throw e;}
 res.status(201).json(order);
});
const orderQuery=q=>Order.find(q).populate('buyer farmer',userFields).sort('-createdAt');
endpoint('get','/orders',auth,async(req,res)=>res.json(await orderQuery(req.user.role==='admin'?{}:req.user.role==='farmer'?{farmer:req.user._id}:{buyer:req.user._id})));
endpoint('patch','/orders/:id',auth,async(req,res)=>{
 const o=await find(Order,req.params.id);const next=req.body.status;const admin=req.user.role==='admin';const seller=same(o.farmer,req.user._id);const buyer=same(o.buyer,req.user._id);
 const transitions={pending:['confirmed','cancelled'],confirmed:['shipped','cancelled'],shipped:['delivered'],delivered:[],cancelled:[]};
 if(!(admin||seller||(buyer&&o.status==='pending'&&next==='cancelled')))throw fail(403,'Not allowed.');
 if(!transitions[o.status].includes(next))throw fail(400,'Invalid order status transition.');
 const changed=await Order.findOneAndUpdate({_id:o._id,status:o.status},{$set:{status:next}},{new:true});if(!changed)throw fail(409,'Order status changed.');
 if(next==='cancelled')await Product.updateOne({_id:o.product},{$inc:{quantity:o.quantity}});res.json(changed);
});
const landKeys=['title','location','acres','rent','description','image','available'];
function landFields(b){const f=pick(b,landKeys);bools(f,['available']);if('image'in f&&!imageOK(f.image))throw fail(400,'Invalid image.');if('acres'in f)amount(f.acres,'acres',0.01);if('rent'in f)amount(f.rent,'rent',0.01);return f;}
endpoint('get','/lands',async(req,res)=>{const ids=await User.find({active:true,role:{$in:['landowner','farmer']}}).distinct('_id');res.json(await Land.find({available:true,hidden:false,leased:false,owner:{$in:ids}}).populate('owner',userFields).sort('-createdAt'));});
endpoint('get','/lands/mine',auth,roles('landowner','farmer'),async(req,res)=>res.json(await Land.find({owner:req.user._id}).sort('-createdAt')));
endpoint('post','/lands',auth,roles('landowner','farmer'),async(req,res)=>res.status(201).json(await Land.create({...landFields(req.body),owner:req.user._id})));
endpoint('patch','/lands/:id',auth,roles('landowner','farmer'),async(req,res)=>{const l=await find(Land,req.params.id);owner(l,'owner',req.user);Object.assign(l,landFields(req.body));await l.save();res.json(l);});
endpoint('delete','/lands/:id',auth,roles('landowner','farmer'),async(req,res)=>{const l=await find(Land,req.params.id);owner(l,'owner',req.user);l.available=false;await l.save();res.json(l);});
endpoint('post','/leases',auth,roles('farmer'),async(req,res)=>{const l=await find(Land,req.body.land);const landlord=await User.findById(l.owner);if(!l.available||l.hidden||l.leased||!landlord?.active||same(l.owner,req.user._id))throw fail(409,'Land unavailable.');res.status(201).json(await Lease.create({land:l._id,owner:l.owner,farmer:req.user._id,months:req.body.months,message:req.body.message}));});
endpoint('get','/leases',auth,async(req,res)=>res.json(await Lease.find(req.user.role==='admin'?{}:{$or:[{farmer:req.user._id},{owner:req.user._id}]}).populate('land','title location rent').populate('farmer owner',userFields).sort('-createdAt')));
endpoint('patch','/leases/:id',auth,async(req,res)=>{
 const l=await find(Lease,req.params.id);const next=req.body.status;if(l.status!=='pending')throw fail(409,'Request already decided.');
 if(!(next==='withdrawn'&&same(l.farmer,req.user._id))&&!((req.user.role==='admin'||same(l.owner,req.user._id))&&['approved','rejected'].includes(next)))throw fail(403,'Not allowed.');
 if(next==='approved'){const lock=await Land.findOneAndUpdate({_id:l.land,leased:false,available:true,hidden:false},{$set:{leased:true}});if(!lock)throw fail(409,'Land no longer available.');}
 let changed;try{changed=await Lease.findOneAndUpdate({_id:l._id,status:'pending'},{$set:{status:next}},{new:true});if(!changed)throw fail(409,'Request status changed.');}catch(e){if(next==='approved')await Land.updateOne({_id:l.land},{$set:{leased:false}});throw e;}
 if(next==='approved')await Lease.updateMany({land:l.land,status:'pending'},{$set:{status:'rejected'}});res.json(changed);
});
endpoint('get','/messages',auth,async(req,res)=>res.json(await Message.find({$or:[{sender:req.user._id},{recipient:req.user._id}]}).populate('sender recipient',userFields).sort('-createdAt')));
endpoint('post','/messages',auth,async(req,res)=>{const recipient=await find(User,req.body.recipient);if(!recipient.active||same(recipient._id,req.user._id))throw fail(400,'Invalid recipient.');res.status(201).json(await Message.create({sender:req.user._id,recipient:recipient._id,body:req.body.body}));});
endpoint('get','/contacts',auth,async(req,res)=>res.json(await User.find({active:true,_id:{$ne:req.user._id}}).select(userFields).sort('name')));
endpoint('post','/complaints',auth,async(req,res)=>res.status(201).json(await Complaint.create({...pick(req.body,['subject','message']),user:req.user._id})));
endpoint('get','/complaints',auth,async(req,res)=>res.json(await Complaint.find(req.user.role==='admin'?{}:{user:req.user._id}).populate('user',userFields).sort('-createdAt')));
endpoint('patch','/complaints/:id',auth,roles('admin'),async(req,res)=>{const c=await find(Complaint,req.params.id);Object.assign(c,pick(req.body,['status','response']));await c.save();res.json(c);});
endpoint('get','/admin/users',auth,roles('admin'),async(req,res)=>res.json(await User.find().sort('-createdAt')));
endpoint('patch','/admin/users/:id',auth,roles('admin'),async(req,res)=>{const u=await find(User,req.params.id);if(u.role==='admin')throw fail(403,'Admin accounts cannot be changed here.');if(typeof req.body.active!=='boolean')throw fail(400,'active must be boolean.');u.active=req.body.active;await u.save();res.json(publicUser(u));});
for(const [path,Model,field] of [['products',Product,'farmer'],['lands',Land,'owner']]){
 endpoint('get',`/admin/${path}`,auth,roles('admin'),async(req,res)=>res.json(await Model.find().populate(field,userFields).sort('-createdAt')));
 endpoint('patch',`/admin/${path}/:id`,auth,roles('admin'),async(req,res)=>{const d=await find(Model,req.params.id);if(typeof req.body.hidden!=='boolean')throw fail(400,'hidden must be boolean.');d.hidden=req.body.hidden;await d.save();res.json(d);});
}
app.use((req,res)=>res.status(404).json({message:'API route not found.'}));
app.use((e,req,res,next)=>{const status=e.status||(e.code===11000?409:['ValidationError','CastError'].includes(e.name)?400:500);if(status>=500)console.error(e);res.status(status).json({message:status>=500?'Internal server error.':e.code===11000?'Duplicate email or pending lease request.':e.message});});
try{if(!process.env.MONGO_URI||!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32||process.env.JWT_SECRET.startsWith('replace-with'))throw Error('Set MONGO_URI and a new JWT_SECRET (32+ characters) in backend/.env.');await mongoose.connect(process.env.MONGO_URI);await Promise.all([User.init(),Lease.init()]);app.listen(process.env.PORT||5000,()=>console.log('AgriTech API running on port',process.env.PORT||5000));}catch(e){console.error(e.message);process.exit(1);}
