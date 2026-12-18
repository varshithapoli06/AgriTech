import { User, Land, Lease } from "../models.js";
import { fail, owner } from "../middleware/authMiddleware.js";
import { find, same, userFields } from "../utils/apiHelpers.js";

export const requestLease = async(req,res)=>{const l=await find(Land,req.body.land);const landlord=await User.findById(l.owner);if(!l.available||l.hidden||l.leased||!landlord?.active||same(l.owner,req.user._id))throw fail(409,'Land unavailable.');res.status(201).json(await Lease.create({land:l._id,owner:l.owner,farmer:req.user._id,months:req.body.months,message:req.body.message}));};

export const getLeases = async(req,res)=>res.json(await Lease.find(req.user.role==='admin'?{}:{$or:[{farmer:req.user._id},{owner:req.user._id}]}).populate('land','title location rent').populate('farmer owner',userFields).sort('-createdAt'));

export const updateLeaseStatus = async(req,res)=>{
 const l=await find(Lease,req.params.id);const next=req.body.status;if(l.status!=='pending')throw fail(409,'Request already decided.');
 if(!(next==='withdrawn'&&same(l.farmer,req.user._id))&&!((req.user.role==='admin'||same(l.owner,req.user._id))&&['approved','rejected'].includes(next)))throw fail(403,'Not allowed.');
 if(next==='approved'){const lock=await Land.findOneAndUpdate({_id:l.land,leased:false,available:true,hidden:false},{$set:{leased:true}});if(!lock)throw fail(409,'Land no longer available.');}
 let changed;try{changed=await Lease.findOneAndUpdate({_id:l._id,status:'pending'},{$set:{status:next}},{new:true});if(!changed)throw fail(409,'Request status changed.');}catch(e){if(next==='approved')await Land.updateOne({_id:l.land},{$set:{leased:false}});throw e;}
 if(next==='approved')await Lease.updateMany({land:l.land,status:'pending'},{$set:{status:'rejected'}});res.json(changed);
};
