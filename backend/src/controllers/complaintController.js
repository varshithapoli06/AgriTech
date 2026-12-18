import { Complaint } from "../models.js";
import { pick, find, userFields } from "../utils/apiHelpers.js";

export const submitComplaint = async(req,res)=>res.status(201).json(await Complaint.create({...pick(req.body,['subject','message']),user:req.user._id}));

export const getComplaints = async(req,res)=>res.json(await Complaint.find(req.user.role==='admin'?{}:{user:req.user._id}).populate('user',userFields).sort('-createdAt'));

export const updateComplaint = async(req,res)=>{const c=await find(Complaint,req.params.id);Object.assign(c,pick(req.body,['status','response']));await c.save();res.json(c);};
