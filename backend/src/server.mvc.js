import productRoutes from "./routes/productRoutes.js";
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
r.use('/products', productRoutes);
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
    !password
  ) {
    throw fail(400, "All required fields must be filled.");
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!emailOK(normalizedEmail)) {
    throw fail(400, "Enter a valid email address.");
  }

  if (
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw fail(400, "Password must be 8–72 bytes long.");
  }

  const allowedRoles = [
    "farmer",
    "customer",
    "landowner",
    "business"
  ];

  if (!allowedRoles.includes(role)) {
    throw fail(400, "Please select a valid role.");
  }

  const existingUser = await User.findOne({
    email: normalizedEmail
  });

  if (existingUser) {
    throw fail(409, "This email is already registered.");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role,
    location: typeof location === "string"
      ? location.trim()
      : "",
    active: true
  });

  res.status(201).json({
    token: tokenFor(user),
    user: publicUser(user)
  });
});
endpoint("post", "/auth/login", async (req, res) => {
  const { email, password, role } = req.body;

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password ||
    !role
  ) {
    throw fail(400, "Enter email, password and select a role.");
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (
    !emailOK(normalizedEmail) ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw fail(400, "Invalid login details.");
  }

  const allowedRoles = [
    "farmer",
    "customer",
    "admin",
    "landowner",
    "business"
  ];

  if (!allowedRoles.includes(role)) {
    throw fail(400, "Invalid login role.");
  }

  // Search for an existing account with the selected role.
  const user = await User.findOne({
    email: normalizedEmail,
    role: role,
    active: true
  }).select("+password");

  if (!user) {
    throw fail(401, "Invalid email, password or selected role.");
  }

  const validPassword = await bcrypt.compare(
    password,
    user.password
  );

  if (!validPassword) {
    throw fail(401, "Invalid email, password or selected role.");
  }

  res.status(200).json({
    token: tokenFor(user),
    user: publicUser(user)
  });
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
//endpoint('get','/products',async(req,res)=>{const ids=await User.find({active:true,role:'farmer'}).distinct('_id');res.json(await Product.find({available:true,hidden:false,quantity:{$gt:0},farmer:{$in:ids}}).populate('farmer',userFields).sort('-createdAt'));});
endpoint('get','/products/mine',auth,roles('farmer'),async(req,res)=>res.json(await Product.find({farmer:req.user._id}).sort('-createdAt')));
endpoint('post','/products',auth,roles('farmer'),async(req,res)=>{const p=new Product({farmer:req.user._id});applyProduct(p,req.body);await p.save();res.status(201).json(p);});
endpoint('patch','/products/:id',auth,roles('farmer'),async(req,res)=>{const p=await find(Product,req.params.id);owner(p,'farmer',req.user);const before=p.quantity;if('quantity' in req.body && req.body.expectedQuantity!==undefined && req.body.expectedQuantity!==before)throw fail(409,'Stock changed since you opened the form. Close it, refresh the page and edit again.');applyProduct(p,req.body);await p.validate();const update=p.getChanges();const updated=await Product.findOneAndUpdate({_id:p._id,quantity:before},update,{new:true,runValidators:true});if(!updated)throw fail(409,'Stock changed. Refresh and try again.');res.json(updated);});
endpoint('delete','/products/:id',auth,roles('farmer'),async(req,res)=>{const p=await find(Product,req.params.id);owner(p,'farmer',req.user);p.available=false;await p.save();res.json(p);});
endpoint(
  "post",
  "/orders",
  auth,
  roles("customer", "business"),
  async (req, res) => {

    const { product, quantity, address } = req.body;

    const qty = amount(quantity, "quantity", 0.001);

    if (
      typeof address !== "string" ||
      !address.trim() ||
      address.length > 500
    ) {
      throw fail(400, "Enter a valid delivery address.");
    }

    const p = await find(Product, product);

    if (!p.available || p.hidden) {
      throw fail(400, "Product is not available.");
    }

    const farmer = await User.findById(p.farmer);

    if (!farmer || !farmer.active || farmer.role !== "farmer") {
      throw fail(400, "Farmer is not available.");
    }

    if (p.quantity < qty) {
      throw fail(400, "Insufficient product stock.");
    }

    const unitPrice = price(p);

    const order = new Order({
      buyer: req.user._id,
      farmer: p.farmer,
      product: p._id,
      productName: p.name,
      unit: p.unit,
      quantity: qty,
      unitPrice,
      total: Math.round(qty * unitPrice * 100) / 100,
      address: address.trim(),

      // Every order starts as a request.
      status: "pending"
    });

    await order.validate();

    // Reserve available stock.
    const reserved = await Product.findOneAndUpdate(
      {
        _id: p._id,
        available: true,
        hidden: false,
        quantity: { $gte: qty },
        price: p.price,
        deal: p.deal,
        dealPrice: p.dealPrice ?? null,
        dealEnds: p.dealEnds ?? null
      },
      {
        $inc: { quantity: -qty }
      },
      {
        new: true
      }
    );

    if (!reserved) {
      throw fail(
        409,
        "Stock or price changed. Please refresh and try again."
      );
    }

    try {
      await order.save();
    } catch (error) {

      // Restore stock if saving the request fails.
      await Product.updateOne(
        { _id: p._id },
        { $inc: { quantity: qty } }
      );

      throw error;
    }

    res.status(201).json({
      message: "Order request sent to farmer.",
      order
    });
  }
);
const orderQuery=q=>Order.find(q).populate('buyer farmer',userFields).sort('-createdAt');
endpoint('get','/orders',auth,async(req,res)=>res.json(await orderQuery(req.user.role==='admin'?{}:req.user.role==='farmer'?{farmer:req.user._id}:{buyer:req.user._id})));
endpoint(
  "patch",
  "/orders/:id",
  auth,
  async (req, res) => {

    const order = await find(Order, req.params.id);
    const newStatus = req.body.status;

    const isFarmer =
      req.user.role === "farmer" &&
      same(order.farmer, req.user._id);

    const isCustomer =
      ["customer", "business"].includes(req.user.role) &&
      same(order.buyer, req.user._id);

    const isAdmin = req.user.role === "admin";

    let allowed = false;

    // Only the assigned farmer can approve or reject.
    if (
      order.status === "pending" &&
      isFarmer &&
      ["confirmed", "rejected"].includes(newStatus)
    ) {
      allowed = true;
    }

    // Customer can withdraw a pending request.
    if (
      order.status === "pending" &&
      isCustomer &&
      newStatus === "cancelled"
    ) {
      allowed = true;
    }

    // Farmer or admin can manage confirmed orders.
    if (
      order.status === "confirmed" &&
      (isFarmer || isAdmin) &&
      ["shipped", "cancelled"].includes(newStatus)
    ) {
      allowed = true;
    }

    // Complete delivery.
    if (
      order.status === "shipped" &&
      (isFarmer || isAdmin) &&
      newStatus === "delivered"
    ) {
      allowed = true;
    }

    if (!allowed) {
      throw fail(
        403,
        "You cannot perform this order action."
      );
    }

    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        status: order.status
      },
      {
        $set: { status: newStatus }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedOrder) {
      throw fail(
        409,
        "Order status changed. Please refresh."
      );
    }

    // Release reserved stock for cancelled or rejected orders.
    if (
      newStatus === "rejected" ||
      newStatus === "cancelled"
    ) {
      await Product.updateOne(
        { _id: order.product },
        {
          $inc: {
            quantity: order.quantity
          }
        }
      );
    }

    res.json({
      message: `Order ${newStatus} successfully.`,
      order: updatedOrder
    });
  }
);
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
app.use((e, req, res, next) => {

  if (e.code === 11000) {
    console.error("MongoDB duplicate key:", {
      route: req.originalUrl,
      keyPattern: e.keyPattern
    });

    if (
      req.path.includes("/auth/register") &&
      e.keyPattern?.email
    ) {
      return res.status(409).json({
        message: "This email is already registered."
      });
    }

    if (
      req.path.includes("/leases") &&
      e.keyPattern?.land &&
      e.keyPattern?.farmer
    ) {
      return res.status(409).json({
        message: "A pending lease request already exists."
      });
    }

    return res.status(409).json({
      message: "A database uniqueness conflict occurred. Check the backend terminal."
    });
  }

  if (
    e.name === "ValidationError" ||
    e.name === "CastError"
  ) {
    return res.status(400).json({
      message: e.message
    });
  }

  const status = e.status || 500;

  if (status >= 500) {
    console.error(e);
  }

  res.status(status).json({
    message:
      status >= 500
        ? "Internal server error."
        : e.message
  });
});
try{if(!process.env.MONGO_URI||!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32||process.env.JWT_SECRET.startsWith('replace-with'))throw Error('Set MONGO_URI and a new JWT_SECRET (32+ characters) in backend/.env.');await mongoose.connect(process.env.MONGO_URI);await Promise.all([User.init(),Lease.init()]);app.listen(process.env.PORT||5000,()=>console.log('AgriTech API running on port',process.env.PORT||5000));}catch(e){console.error(e.message);process.exit(1);
  
}